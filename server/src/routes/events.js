// Афиша мероприятий: публичный список, добавление и удаление мероприятий организатором.
// Фото, как и у мест, хранится в БД в виде base64 data URL.
const express = require('express');
const multer = require('multer');
const db = require('../db');
const { requireAuth, requireOwnerOrAdmin } = require('../middleware/auth');
const { rateLimit } = require('../middleware/security');

const router = express.Router();

const AGE_RATINGS = ['0+', '6+', '12+', '14+', '16+', '18+'];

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

function handleUploadError(err, req, res, next) {
  if (!err) return next();
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'Файл слишком большой (максимум 5 МБ)' });
  }
  return res.status(400).json({ error: err.message || 'Ошибка при загрузке фото' });
}

const EVENT_COLUMNS = `
  e.id, e.owner_id, e.title, e.description, e.age_rating, e.price, e.is_free,
  e.address, e.image_url, e.event_date::text AS event_date, e.event_time, e.created_at,
  u.name AS owner_name`;

// GET /api/events — публичная афиша с поиском по названию, описанию и адресу
router.get('/', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim().slice(0, 100);
    const params = [];
    let where = '';
    if (q) {
      params.push(`%${q}%`, `%${q}%`, `%${q}%`);
      where = 'WHERE (e.title ILIKE $1 OR e.description ILIKE $2 OR e.address ILIKE $3)';
    }

    const result = await db.query(
      `SELECT ${EVENT_COLUMNS}
       FROM events e
       JOIN users u ON u.id = e.owner_id
       ${where}
       ORDER BY (e.event_date IS NULL), e.event_date ASC, e.event_time ASC NULLS LAST, e.created_at DESC
       LIMIT 100`,
      params
    );

    return res.json({ events: result.rows });
  } catch (err) {
    console.error('List events error:', err);
    return res.status(500).json({ error: 'Не удалось загрузить афишу' });
  }
});

// POST /api/events — добавление мероприятия организатором (owner/admin)
router.post(
  '/',
  requireAuth,
  requireOwnerOrAdmin,
  rateLimit({ windowMs: 60 * 1000, max: 20, message: 'Слишком много запросов. Подождите минуту.' }),
  (req, res, next) => upload.single('image')(req, res, (err) => handleUploadError(err, req, res, next)),
  async (req, res) => {
    try {
      const {
        title,
        description = '',
        age_rating = '0+',
        price,
        is_free = false,
        address = '',
        event_date = '',
        event_time = '',
      } = req.body;

      const cleanTitle = String(title || '').trim();
      const cleanDescription = String(description || '').trim();
      const cleanAddress = String(address || '').trim();
      const cleanAge = String(age_rating || '0+').trim();
      const free = ['true', '1', 'on'].includes(String(is_free).toLowerCase());

      if (!cleanTitle) {
        return res.status(400).json({ error: 'Укажите название мероприятия' });
      }
      if (cleanTitle.length > 160) {
        return res.status(400).json({ error: 'Название не должно превышать 160 символов' });
      }
      if (cleanDescription.length > 5000) {
        return res.status(400).json({ error: 'Описание не должно превышать 5000 символов' });
      }
      if (!AGE_RATINGS.includes(cleanAge)) {
        return res.status(400).json({ error: 'Выберите возрастное ограничение из списка' });
      }
      if (!cleanAddress) {
        return res.status(400).json({ error: 'Укажите адрес мероприятия' });
      }
      if (cleanAddress.length > 255) {
        return res.status(400).json({ error: 'Адрес не должен превышать 255 символов' });
      }

      let finalPrice = null;
      if (!free) {
        const parsed = Number(String(price ?? '').replace(',', '.'));
        if (!Number.isFinite(parsed) || parsed < 0 || parsed > 10000000) {
          return res.status(400).json({ error: 'Укажите корректную цену или отметьте «Бесплатно»' });
        }
        finalPrice = Math.round(parsed * 100) / 100;
      }

      let finalDate = null;
      let finalTime = null;
      if (event_date) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(String(event_date))) {
          return res.status(400).json({ error: 'Некорректная дата мероприятия' });
        }
        finalDate = String(event_date);
      }
      if (event_time) {
        if (!/^\d{2}:\d{2}$/.test(String(event_time))) {
          return res.status(400).json({ error: 'Некорректное время мероприятия (ожидается ЧЧ:ММ)' });
        }
        finalTime = String(event_time);
      }

      const imageUrl = req.file
        ? `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`
        : '';

      const result = await db.query(
        `INSERT INTO events (owner_id, title, description, age_rating, price, is_free,
                             address, image_url, event_date, event_time)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING id, owner_id, title, description, age_rating, price, is_free,
                   address, image_url, event_date::text AS event_date, event_time, created_at`,
        [
          req.user.id,
          cleanTitle,
          cleanDescription,
          cleanAge,
          finalPrice,
          free || finalPrice === 0,
          cleanAddress,
          imageUrl,
          finalDate,
          finalTime,
        ]
      );

      const event = { ...result.rows[0], owner_name: req.user.name };
      return res.status(201).json({ event });
    } catch (err) {
      console.error('Create event error:', err);
      return res.status(500).json({ error: 'Ошибка при добавлении мероприятия' });
    }
  }
);

// DELETE /api/events/:id — удаление мероприятия организатором или админом
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const isAdmin = req.user.role === 'admin';
    const deleted = await db.query(
      'DELETE FROM events WHERE id = $1 AND (owner_id = $2 OR $3::boolean) RETURNING id',
      [id, req.user.id, isAdmin]
    );
    if (deleted.rows.length === 0) {
      return res.status(404).json({ error: 'Мероприятие не найдено или нет прав на удаление' });
    }
    return res.json({ ok: true, id: deleted.rows[0].id });
  } catch (err) {
    console.error('Delete event error:', err);
    return res.status(500).json({ error: 'Ошибка при удалении мероприятия' });
  }
});

module.exports = router;