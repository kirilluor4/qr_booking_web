const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { isValidTimeFormat, timeToMinutes } = require('../utils/time');

const router = express.Router();

const uploadDir = path.join(__dirname, '../../uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
    const safeName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, safeName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith('image/')) {
      return cb(null, true);
    }
    return cb(new Error('Разрешены только изображения'));
  },
});

// GET /api/places/my — список мест текущего владельца с бронями
router.get('/my', requireAuth, async (req, res) => {
  try {
    const placesRes = await db.query(
      `SELECT id, owner_id, title, description, image_url, open_time, close_time, slot_duration_minutes, created_at
       FROM places
       WHERE owner_id = $1
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    const places = placesRes.rows;
    if (places.length === 0) {
      return res.json({ places: [] });
    }

    const placeIds = places.map((p) => p.id);
    const bookingsRes = await db.query(
      `SELECT id, place_id, guest_name, guest_contact, booking_date::text AS booking_date,
              start_time, end_time, status, created_at
       FROM bookings
       WHERE place_id = ANY($1::uuid[])
       ORDER BY booking_date ASC, start_time ASC`,
      [placeIds]
    );

    const bookingsByPlace = new Map();
    for (const b of bookingsRes.rows) {
      if (!bookingsByPlace.has(b.place_id)) {
        bookingsByPlace.set(b.place_id, []);
      }
      bookingsByPlace.get(b.place_id).push(b);
    }

    const enriched = places.map((p) => ({
      ...p,
      bookings: bookingsByPlace.get(p.id) || [],
    }));

    return res.json({ places: enriched });
  } catch (err) {
    console.error('Get my places error:', err);
    return res.status(500).json({ error: 'Не удалось загрузить список мест' });
  }
});

// POST /api/places — создание нового места
router.post('/', requireAuth, upload.single('image'), async (req, res) => {
  try {
    const {
      title,
      description = '',
      open_time = '09:00',
      close_time = '22:00',
      slot_duration_minutes = 30,
    } = req.body;

    if (!title || !String(title).trim()) {
      return res.status(400).json({ error: 'Название места обязательно' });
    }
    if (!isValidTimeFormat(open_time) || !isValidTimeFormat(close_time)) {
      return res.status(400).json({ error: 'Некорректный формат времени (ожидается ЧЧ:ММ)' });
    }
    if (timeToMinutes(open_time) >= timeToMinutes(close_time)) {
      return res.status(400).json({ error: 'Время открытия должно быть раньше времени закрытия' });
    }

    const slotDuration = Number(slot_duration_minutes);
    const allowedDurations = [0, 15, 30, 60, 120];
    const finalSlotDuration = allowedDurations.includes(slotDuration) ? slotDuration : 30;

    const imageUrl = req.file ? `/uploads/${req.file.filename}` : '';

    const result = await db.query(
      `INSERT INTO places (owner_id, title, description, image_url, open_time, close_time, slot_duration_minutes)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, owner_id, title, description, image_url, open_time, close_time, slot_duration_minutes, created_at`,
      [
        req.user.id,
        String(title).trim(),
        String(description).trim(),
        imageUrl,
        open_time,
        close_time,
        finalSlotDuration,
      ]
    );

    return res.status(201).json({ place: { ...result.rows[0], bookings: [] } });
  } catch (err) {
    console.error('Create place error:', err);
    return res.status(500).json({ error: err.message || 'Ошибка при создании места' });
  }
});

// GET /api/places/:id — публичная карточка места + занятые слоты на дату
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const date = req.query.date;

    const placeRes = await db.query(
      `SELECT id, title, description, image_url, open_time, close_time, slot_duration_minutes, created_at
       FROM places
       WHERE id = $1`,
      [id]
    );

    if (placeRes.rows.length === 0) {
      return res.status(404).json({ error: 'Место не найдено' });
    }

    const place = placeRes.rows[0];
    let bookedSlots = [];

    if (date && /^\d{4}-\d{2}-\d{2}$/.test(String(date))) {
      const bookingsRes = await db.query(
        `SELECT id, start_time, end_time, status
         FROM bookings
         WHERE place_id = $1 AND booking_date = $2 AND status = 'confirmed'
         ORDER BY start_time ASC`,
        [id, String(date)]
      );
      bookedSlots = bookingsRes.rows;
    }

    return res.json({ place, bookedSlots });
  } catch (err) {
    console.error('Get public place error:', err);
    return res.status(500).json({ error: 'Ошибка при загрузке места' });
  }
});

// DELETE /api/places/:id — удаление места владельцем
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await db.query(
      'DELETE FROM places WHERE id = $1 AND owner_id = $2 RETURNING id, image_url',
      [id, req.user.id]
    );

    if (deleted.rows.length === 0) {
      return res.status(404).json({ error: 'Место не найдено или у вас нет прав на удаление' });
    }

    const imgUrl = deleted.rows[0].image_url;
    if (imgUrl && imgUrl.startsWith('/uploads/')) {
      const filePath = path.join(uploadDir, path.basename(imgUrl));
      fs.unlink(filePath, () => {});
    }

    return res.json({ ok: true, id: deleted.rows[0].id });
  } catch (err) {
    console.error('Delete place error:', err);
    return res.status(500).json({ error: 'Ошибка при удалении места' });
  }
});

module.exports = router;
