// CRUD мест: публичный список/поиск для главной страницы, кабинет владельца, загрузка фото.
// Фото хранились на диске и пропадали после простоя/рестарта сервера,
// поэтому теперь сохраняются в БД как base64 (data URL).
const express = require('express');
const multer = require('multer');
const db = require('../db');
const { requireAuth, requireOwnerOrAdmin } = require('../middleware/auth');
const { isValidTimeFormat, timeToMinutes } = require('../utils/time');

const router = express.Router();

// Допустимые шаблоны мест
const TEMPLATES = ['standard', 'cinema', 'kids_room', 'aquapark'];

// Нормализация данных шаблона места, пришедших из формы (meta — JSON-строка из FormData)
function sanitizeMeta(template, rawMeta) {
  let parsed = {};
  if (rawMeta) {
    try {
      parsed = typeof rawMeta === 'string' ? JSON.parse(rawMeta) : rawMeta;
    } catch {
      parsed = {};
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) parsed = {};
  }

  if (template === 'cinema') {
    // Афиша: один фильм в день, сеансы, озвучка и субтитры.
    // films: [{ title, times: ['10:00', ...], voice, subtitles }]
    const films = Array.isArray(parsed.films)
      ? parsed.films
          .map((f) => ({
            title: String(f?.title || '').trim().slice(0, 160),
            times: Array.isArray(f?.times)
              ? f.times
                  .map((t) => String(t).trim())
                  .filter((t) => /^\d{2}:\d{2}$/.test(t))
                  .slice(0, 20)
              : [],
            voice: String(f?.voice || '').trim().slice(0, 80),
            subtitles: String(f?.subtitles || '').trim().slice(0, 80),
            date: /^\d{4}-\d{2}-\d{2}$/.test(String(f?.date || ''))
              ? String(f.date)
              : undefined,
          }))
          .filter((f) => f.title)
          .slice(0, 30)
      : [];
    return { films };
  }

  if (template === 'kids_room' || template === 'aquapark') {
    // rules: правила посещения (текст)
    return { rules: String(parsed.rules || '').trim().slice(0, 4000) };
  }

  return {};
}

// Фото хранятся в памяти и конвертируются в data URL для записи в БД
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith('image/')) {
      return cb(null, true);
    }
    return cb(new Error('Разрешены только изображения'));
  },
});

// Middleware: понятные ошибки загрузки (слишком большой файл / не изображение)
function handleUploadError(err, req, res, next) {
  if (!err) return next();
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'Файл слишком большой (максимум 5 МБ)' });
  }
  return res.status(400).json({ error: err.message || 'Ошибка при загрузке фото' });
}

// GET /api/places — публичный список мест с поиском по названию/описанию (для главной страницы)
router.get('/', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    const params = [];
    let where = '';
    if (q) {
      params.push(`%${q}%`, `%${q}%`);
      where = `WHERE (p.title ILIKE $1 OR p.description ILIKE $2)`;
    }

    const result = await db.query(
      `SELECT p.id, p.title, p.description, p.image_url, p.open_time, p.close_time,
              p.slot_duration_minutes, p.allow_multiple_bookings, p.max_bookings_per_slot,
              p.template, p.meta, p.created_at, u.name AS owner_name
       FROM places p
       JOIN users u ON u.id = p.owner_id
       ${where}
       ORDER BY p.created_at DESC
       LIMIT 50`,
      params
    );

    return res.json({ places: result.rows });
  } catch (err) {
    console.error('List places error:', err);
    return res.status(500).json({ error: 'Не удалось загрузить список мест' });
  }
});

// GET /api/places/my — список мест текущего владельца с бронями
router.get('/my', requireAuth, async (req, res) => {
  try {
    const placesRes = await db.query(
      `SELECT id, owner_id, title, description, image_url, open_time, close_time,
              slot_duration_minutes, allow_multiple_bookings, max_bookings_per_slot,
              template, meta, created_at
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
              start_time, end_time, status, guests_count, created_at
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

// POST /api/places — создание нового места (только роли owner/admin)
router.post(
  '/',
  requireAuth,
  requireOwnerOrAdmin,
  (req, res, next) => upload.single('image')(req, res, (err) => handleUploadError(err, req, res, next)),
  async (req, res) => {
  try {
    const {
      title,
      description = '',
      open_time = '09:00',
      close_time = '22:00',
      slot_duration_minutes = 30,
      allow_multiple_bookings = false,
      max_bookings_per_slot = 1,
      template = 'standard',
      meta,
    } = req.body;

    const cleanTitle = String(title || '').trim();
    const cleanDescription = String(description || '').trim();
    if (!cleanTitle) {
      return res.status(400).json({ error: 'Название места обязательно' });
    }
    if (cleanTitle.length > 160) {
      return res.status(400).json({ error: 'Название места не должно превышать 160 символов' });
    }
    if (cleanDescription.length > 5000) {
      return res.status(400).json({ error: 'Описание не должно превышать 5000 символов' });
    }
    if (!isValidTimeFormat(open_time) || !isValidTimeFormat(close_time)) {
      return res.status(400).json({ error: 'Некорректный формат времени (ожидается ЧЧ:ММ)' });
    }
    if (timeToMinutes(open_time) >= timeToMinutes(close_time)) {
      return res.status(400).json({ error: 'Время открытия должно быть раньше времени закрытия' });
    }

    const finalTemplate = TEMPLATES.includes(template) ? template : 'standard';
    const finalMeta = sanitizeMeta(finalTemplate, meta);

    const slotDuration = Number(slot_duration_minutes);
    const allowedDurations = [0, 15, 30, 60, 120];
    const finalSlotDuration = allowedDurations.includes(slotDuration) ? slotDuration : 30;

    const allowMultiple = ['true', '1', 'on'].includes(String(allow_multiple_bookings).toLowerCase());
    const parsedMax = parseInt(max_bookings_per_slot, 10);
    const finalMax = allowMultiple ? Math.min(100, Math.max(1, Number.isNaN(parsedMax) ? 1 : parsedMax)) : 1;

    const imageUrl = req.file
      ? `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`
      : '';

    const result = await db.query(
      `INSERT INTO places (owner_id, title, description, image_url, open_time, close_time,
                           slot_duration_minutes, allow_multiple_bookings, max_bookings_per_slot,
                           template, meta)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb)
       RETURNING id, owner_id, title, description, image_url, open_time, close_time,
                 slot_duration_minutes, allow_multiple_bookings, max_bookings_per_slot,
                 template, meta, created_at`,
      [
        req.user.id,
        cleanTitle,
        cleanDescription,
        imageUrl,
        open_time,
        close_time,
        finalSlotDuration,
        allowMultiple,
        finalMax,
        finalTemplate,
        JSON.stringify(finalMeta),
      ]
    );

    return res.status(201).json({ place: { ...result.rows[0], bookings: [] } });
  } catch (err) {
    console.error('Create place error:', err);
    return res.status(500).json({ error: err.message || 'Ошибка при создании места' });
  }
  }
);

// GET /api/places/:id — публичная карточка места + занятые слоты на дату
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const date = req.query.date;

    const placeRes = await db.query(
      `SELECT id, title, description, image_url, open_time, close_time, slot_duration_minutes,
              allow_multiple_bookings, max_bookings_per_slot, template, meta, created_at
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

// PATCH /api/places/:id — настройки вместимости: несколько броней на один интервал
router.patch('/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const isAdmin = req.user.role === 'admin';

    const allowMultiple =
      req.body.allow_multiple_bookings === true ||
      ['true', '1', 'on'].includes(String(req.body.allow_multiple_bookings).toLowerCase());
    const parsedMax = parseInt(req.body.max_bookings_per_slot, 10);
    const finalMax = allowMultiple ? Math.min(100, Math.max(1, Number.isNaN(parsedMax) ? 1 : parsedMax)) : 1;

    const updated = await db.query(
      `UPDATE places
       SET allow_multiple_bookings = $1, max_bookings_per_slot = $2
       WHERE id = $3 AND (owner_id = $4 OR $5::boolean)
       RETURNING id, owner_id, title, description, image_url, open_time, close_time,
                 slot_duration_minutes, allow_multiple_bookings, max_bookings_per_slot,
                 template, meta, created_at`,
      [allowMultiple, finalMax, id, req.user.id, isAdmin]
    );

    if (updated.rows.length === 0) {
      return res.status(404).json({ error: 'Место не найдено или нет прав на изменение' });
    }

    return res.json({ place: updated.rows[0] });
  } catch (err) {
    console.error('Update place settings error:', err);
    return res.status(500).json({ error: 'Ошибка при сохранении настроек места' });
  }
});

// DELETE /api/places/:id — удаление места владельцем или админом
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const isAdmin = req.user.role === 'admin';
    const deleted = await db.query(
      'DELETE FROM places WHERE id = $1 AND (owner_id = $2 OR $3::boolean) RETURNING id, image_url',
      [id, req.user.id, isAdmin]
    );

    if (deleted.rows.length === 0) {
      return res.status(404).json({ error: 'Место не найдено или у вас нет прав на удаление' });
    }

    return res.json({ ok: true, id: deleted.rows[0].id });
  } catch (err) {
    console.error('Delete place error:', err);
    return res.status(500).json({ error: 'Ошибка при удалении места' });
  }
});

module.exports = router;
