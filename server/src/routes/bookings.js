// Бронирование: публичное создание брони гостем и отмена брони владельцем места.
const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { isValidTimeFormat, timeToMinutes, intervalsOverlap } = require('../utils/time');

const router = express.Router();

// POST /api/bookings — публичное бронирование гостем
router.post('/', async (req, res) => {
  try {
    const {
      place_id,
      guest_name,
      guest_contact,
      booking_date,
      start_time,
      end_time,
    } = req.body;

    if (!place_id || !guest_name || !guest_contact || !booking_date || !start_time || !end_time) {
      return res.status(400).json({ error: 'Заполните все обязательные поля бронирования' });
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(booking_date))) {
      return res.status(400).json({ error: 'Некорректная дата бронирования' });
    }

    if (!isValidTimeFormat(start_time) || !isValidTimeFormat(end_time)) {
      return res.status(400).json({ error: 'Некорректный формат времени' });
    }

    const startMin = timeToMinutes(start_time);
    const endMin = timeToMinutes(end_time);
    if (startMin >= endMin) {
      return res.status(400).json({ error: 'Время окончания должно быть позже времени начала' });
    }

    const placeRes = await db.query(
      'SELECT id, open_time, close_time FROM places WHERE id = $1',
      [place_id]
    );
    if (placeRes.rows.length === 0) {
      return res.status(404).json({ error: 'Место не найдено' });
    }

    const place = placeRes.rows[0];
    const openMin = timeToMinutes(place.open_time);
    const closeMin = timeToMinutes(place.close_time);

    if (startMin < openMin || endMin > closeMin) {
      return res.status(400).json({
        error: `Бронирование доступно только в часы работы места: с ${place.open_time} до ${place.close_time}`,
      });
    }

    // Проверка пересечений с активными бронями на эту дату
    const existingRes = await db.query(
      `SELECT id, start_time, end_time
       FROM bookings
       WHERE place_id = $1 AND booking_date = $2 AND status = 'confirmed'`,
      [place_id, booking_date]
    );

    const hasConflict = existingRes.rows.some((b) =>
      intervalsOverlap(start_time, end_time, b.start_time, b.end_time)
    );

    if (hasConflict) {
      return res.status(409).json({
        error: 'Выбранный интервал пересекается с уже существующей бронью',
      });
    }

    const insertRes = await db.query(
      `INSERT INTO bookings (place_id, guest_name, guest_contact, booking_date, start_time, end_time, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'confirmed')
       RETURNING id, place_id, guest_name, guest_contact, booking_date::text AS booking_date,
                 start_time, end_time, status, created_at`,
      [
        place_id,
        String(guest_name).trim(),
        String(guest_contact).trim(),
        booking_date,
        start_time,
        end_time,
      ]
    );

    return res.status(201).json({ booking: insertRes.rows[0] });
  } catch (err) {
    console.error('Create booking error:', err);
    return res.status(500).json({ error: 'Ошибка при создании бронирования' });
  }
});

// PATCH /api/bookings/:id/cancel — отмена брони владельцем места
router.patch('/:id/cancel', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;

    const checkRes = await db.query(
      `SELECT b.id, b.status, p.owner_id
       FROM bookings b
       JOIN places p ON p.id = b.place_id
       WHERE b.id = $1`,
      [id]
    );

    if (checkRes.rows.length === 0) {
      return res.status(404).json({ error: 'Бронирование не найдено' });
    }

    if (checkRes.rows[0].owner_id !== req.user.id) {
      return res.status(403).json({ error: 'Нет прав на отмену этой брони' });
    }

    const updated = await db.query(
      `UPDATE bookings
       SET status = 'cancelled'
       WHERE id = $1
       RETURNING id, place_id, guest_name, guest_contact, booking_date::text AS booking_date,
                 start_time, end_time, status, created_at`,
      [id]
    );

    return res.json({ booking: updated.rows[0] });
  } catch (err) {
    console.error('Cancel booking error:', err);
    return res.status(500).json({ error: 'Ошибка при отмене бронирования' });
  }
});

module.exports = router;
