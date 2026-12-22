// Чат поддержки: пользователь задает вопрос, админ отвечает.
const express = require('express');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/support — история переписки текущего пользователя
router.get('/', requireAuth, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, sender_role, message, created_at
       FROM support_messages
       WHERE user_id = $1
       ORDER BY created_at ASC`,
      [req.user.id]
    );
    return res.json({ messages: result.rows });
  } catch (err) {
    console.error('Support history error:', err);
    return res.status(500).json({ error: 'Не удалось загрузить сообщения' });
  }
});

// POST /api/support — отправить вопрос в поддержку
router.post('/', requireAuth, async (req, res) => {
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
       VALUES ($1, 'user', $2)
       RETURNING id, sender_role, message, created_at`,
      [req.user.id, message]
    );
    return res.status(201).json({ message: result.rows[0] });
  } catch (err) {
    console.error('Support send error:', err);
    return res.status(500).json({ error: 'Ошибка при отправке сообщения' });
  }
});

module.exports = router;