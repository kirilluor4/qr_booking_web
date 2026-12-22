// Админ-панель: блокировка/разблокировка аккаунтов, удаление чужих мест, чат поддержки.
const express = require('express');
const path = require('path');
const fs = require('fs');
const db = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();
const uploadDir = path.join(__dirname, '../../uploads');

// GET /api/admin/users — список пользователей со всеми данными профиля и статистикой
router.get('/users', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const result = await db.query(
      `SELECT u.id, u.name, u.email, u.role, u.is_blocked, u.email_verified,
              u.apartment, u.phone,
              u.created_at, u.last_login_at,
              (SELECT COUNT(*)::int FROM places p WHERE p.owner_id = u.id) AS places_count,
              (SELECT COUNT(*)::int FROM bookings b WHERE b.user_id = u.id) AS bookings_count,
              (SELECT COUNT(*)::int FROM support_messages s WHERE s.user_id = u.id) AS support_count
       FROM users u
       ORDER BY u.created_at DESC`
    );
    return res.json({ users: result.rows });
  } catch (err) {
    console.error('Admin list users error:', err);
    return res.status(500).json({ error: 'Не удалось загрузить пользователей' });
  }
});

// PATCH /api/admin/users/:id/block — блокировка/разблокировка аккаунта
router.patch('/users/:id/block', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const blocked = Boolean(req.body.blocked);

    const target = await db.query('SELECT id, role FROM users WHERE id = $1', [id]);
    if (target.rows.length === 0) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }
    if (target.rows[0].role === 'admin') {
      return res.status(400).json({ error: 'Нельзя блокировать администратора' });
    }

    const updated = await db.query(
      `UPDATE users SET is_blocked = $1 WHERE id = $2
       RETURNING id, name, email, role, is_blocked, email_verified, apartment, phone,
                 created_at, last_login_at`,
      [blocked, id]
    );
    return res.json({ user: updated.rows[0] });
  } catch (err) {
    console.error('Admin block user error:', err);
    return res.status(500).json({ error: 'Ошибка при изменении статуса аккаунта' });
  }
});

// GET /api/admin/places — все места (для удаления чужих мест админом)
router.get('/places', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const result = await db.query(
      `SELECT p.id, p.title, p.description, p.image_url, p.open_time, p.close_time, p.created_at,
              u.name AS owner_name, u.email AS owner_email
       FROM places p
       JOIN users u ON u.id = p.owner_id
       ORDER BY p.created_at DESC`
    );
    return res.json({ places: result.rows });
  } catch (err) {
    console.error('Admin list places error:', err);
    return res.status(500).json({ error: 'Не удалось загрузить места' });
  }
});

// DELETE /api/admin/places/:id — удаление любого места
router.delete('/places/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await db.query(
      'DELETE FROM places WHERE id = $1 RETURNING id, image_url',
      [id]
    );
    if (deleted.rows.length === 0) {
      return res.status(404).json({ error: 'Место не найдено' });
    }

    const imgUrl = deleted.rows[0].image_url;
    if (imgUrl && imgUrl.startsWith('/uploads/')) {
      const filePath = path.join(uploadDir, path.basename(imgUrl));
      fs.unlink(filePath, () => {});
    }

    return res.json({ ok: true, id: deleted.rows[0].id });
  } catch (err) {
    console.error('Admin delete place error:', err);
    return res.status(500).json({ error: 'Ошибка при удалении места' });
  }
});

// GET /api/admin/support/unread — общее количество непрочитанных сообщений поддержки
router.get('/support/unread', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const result = await db.query(
      `SELECT COUNT(*)::int AS unread
       FROM support_messages
       WHERE sender_role = 'user' AND is_read = FALSE`
    );
    return res.json({ unread: result.rows[0]?.unread || 0 });
  } catch (err) {
    console.error('Admin support unread error:', err);
    return res.status(500).json({ error: 'Не удалось получить количество уведомлений' });
  }
});

// GET /api/admin/support — все диалоги поддержки (последнее сообщение каждого пользователя)
router.get('/support', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const result = await db.query(
      `SELECT u.id AS user_id, u.name AS user_name, u.email AS user_email,
              last_msg.message AS last_message, last_msg.sender_role AS last_sender,
              last_msg.created_at AS last_message_at,
              COALESCE(unread.cnt, 0) AS unread
       FROM users u
       JOIN LATERAL (
         SELECT message, sender_role, created_at
         FROM support_messages s
         WHERE s.user_id = u.id
         ORDER BY created_at DESC
         LIMIT 1
       ) last_msg ON TRUE
       LEFT JOIN LATERAL (
         SELECT COUNT(*)::int AS cnt
         FROM support_messages s
         WHERE s.user_id = u.id AND s.sender_role = 'user' AND s.is_read = FALSE
       ) unread ON TRUE
       ORDER BY last_msg.created_at DESC`
    );
    return res.json({ dialogs: result.rows });
  } catch (err) {
    console.error('Admin support list error:', err);
    return res.status(500).json({ error: 'Не удалось загрузить диалоги' });
  }
});

// GET /api/admin/support/:userId — переписка с пользователем
router.get('/support/:userId', requireAuth, requireAdmin, async (req, res) => {
  try {
    await db.query(
      `UPDATE support_messages SET is_read = TRUE
       WHERE user_id = $1 AND sender_role = 'user'`,
      [req.params.userId]
    );
    const result = await db.query(
      `SELECT id, sender_role, message, created_at
       FROM support_messages
       WHERE user_id = $1
       ORDER BY created_at ASC`,
      [req.params.userId]
    );
    return res.json({ messages: result.rows });
  } catch (err) {
    console.error('Admin support thread error:', err);
    return res.status(500).json({ error: 'Не удалось загрузить переписку' });
  }
});

// POST /api/admin/support/:userId — ответ админа пользователю
router.post('/support/:userId', requireAuth, requireAdmin, async (req, res) => {
  try {
    const message = String(req.body.message || '').trim();
    if (!message) {
      return res.status(400).json({ error: 'Сообщение не может быть пустым' });
    }
    if (message.length > 2000) {
      return res.status(400).json({ error: 'Сообщение слишком длинное (максимум 2000 символов)' });
    }
    const result = await db.query(
      `INSERT INTO support_messages (user_id, sender_role, message)
       VALUES ($1, 'admin', $2)
       RETURNING id, sender_role, message, created_at`,
      [req.params.userId, message]
    );
    return res.status(201).json({ message: result.rows[0] });
  } catch (err) {
    console.error('Admin support reply error:', err);
    return res.status(500).json({ error: 'Ошибка при отправке ответа' });
  }
});

module.exports = router;