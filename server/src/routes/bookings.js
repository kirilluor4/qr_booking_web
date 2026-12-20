// Бронирование: публичное создание брони гостем и отмена брони владельцем места.
const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { isValidTimeFormat, timeToMinutes, intervalsOverlap } = require('../utils/time');

const router = express.Router();

// POST /api/bookings — бронирование только авторизованным пользователем с подтверждённой почтой
router.post('/', requireAuth, async (req, res) => {
  try {
    const {
      place_id,
      guest_name,
      guest_contact,
      booking_date,
      start_time,
      end_time,
      guests_count,
    } = req.body;

    const userRes = await db.query(
      'SELECT id, name, email, is_blocked, email_verified FROM users WHERE id = $1',
      [req.user.id]
    );
    if (userRes.rows.length === 0) {
      return res.status(401).json({ error: 'Пользователь не найден' });
    }
    const account = userRes.rows[0];
    if (account.is_blocked) {
      return res.status(403).json({ error: 'Ваш аккаунт заблокирован администратором' });
    }
    if (!account.email_verified) {
      return res.status(403).json({
        error: 'Подтвердите почту, чтобы бронировать места',
        code: 'EMAIL_NOT_VERIFIED',
      });
    }

    const finalGuestName = String(guest_name || account.name || '').trim();
    const finalGuestContact = String(guest_contact || account.email || '').trim();

    if (!place_id || !finalGuestName || !finalGuestContact || !booking_date || !start_time || !end_time) {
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
      `SELECT id, open_time, close_time, allow_multiple_bookings, max_bookings_per_slot, template, meta
       FROM places WHERE id = $1`,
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

    // Кино: афиша на день — один фильм с сеансами; на сеанс ограничений по местам нет
    if (place.template === 'cinema') {
      const films = Array.isArray(place.meta?.films) ? place.meta.films : [];
      const film = films.find((f) => Array.isArray(f.times) && f.times.includes(start_time));
      if (!film) {
        return res.status(400).json({
          error: 'Выберите сеанс из афиши — на эту дату фильм не запланирован',
        });
      }
      const count = Math.min(20, Math.max(1, parseInt(guests_count, 10) || 1));
      // Сеанс бронируется на момент начала (start_time == end_time)
      const insertRes = await db.query(
        `INSERT INTO bookings (place_id, user_id, guest_name, guest_contact, booking_date,
                               start_time, end_time, status, guests_count)
         VALUES ($1, $2, $3, $4, $5, $6, $6, 'confirmed', $7)
         RETURNING id, place_id, user_id, guest_name, guest_contact, booking_date::text AS booking_date,
                   start_time, end_time, status, guests_count, created_at`,
        [place_id, account.id, finalGuestName, finalGuestContact, booking_date, start_time, count]
      );
      return res.status(201).json({ booking: insertRes.rows[0] });
    }

    // Проверка пересечений с активными бронями на эту дату
    const existingRes = await db.query(
      `SELECT id, start_time, end_time
       FROM bookings
       WHERE place_id = $1 AND booking_date = $2 AND status = 'confirmed'`,
      [place_id, booking_date]
    );

    const capacity = place.allow_multiple_bookings
      ? Math.max(1, Number(place.max_bookings_per_slot) || 1)
      : 1;

    const overlappingCount = existingRes.rows.filter((b) =>
      intervalsOverlap(start_time, end_time, b.start_time, b.end_time)
    ).length;

    if (overlappingCount >= capacity) {
      return res.status(409).json({
        error:
          capacity > 1
            ? `На выбранное время уже достигнут лимит броней (${capacity})`
            : 'Выбранный интервал пересекается с уже существующей бронью',
      });
    }

    const insertRes = await db.query(
      `INSERT INTO bookings (place_id, user_id, guest_name, guest_contact, booking_date, start_time, end_time, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'confirmed')
       RETURNING id, place_id, user_id, guest_name, guest_contact, booking_date::text AS booking_date,
                 start_time, end_time, status, created_at`,
      [
        place_id,
        account.id,
        finalGuestName,
        finalGuestContact,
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
