// Регистрация и вход пользователей, проверка сессии, подтверждение почты и сброс пароля.
// Поддерживаются роли: user, owner, admin.
const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');
const { sendEmail, isEmailConfigured } = require('../utils/email');

const router = express.Router();

const ALLOWED_ROLES = ['user', 'owner'];
const VERIFY_TTL_HOURS = 24;
const RESET_TTL_HOURS = 1;

function signToken(user) {
  return jwt.sign(
    { userId: user.id, email: user.email, name: user.name, role: user.role },
    process.env.JWT_SECRET || 'dev-secret',
    { expiresIn: '7d' }
  );
}

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function makeToken() {
  return crypto.randomBytes(32).toString('hex');
}

function buildClientUrl(path) {
  const base = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');
  return `${base}${path}`;
}

// Dev-ссылка возвращается только если SMTP намеренно не настроен (локальная разработка)
function devUrlFor(sent, url) {
  return sent.delivered || isEmailConfigured() ? undefined : url;
}

function publicUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    email_verified: row.email_verified,
    apartment: row.apartment ?? null,
    phone: row.phone ?? null,
    created_at: row.created_at,
  };
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, apartment, phone } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Укажите имя, email и пароль' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Пароль должен содержать минимум 6 символов' });
    }

    // Роль выбирает только между user и owner; admin регистрируется вручную через БД
    const finalRole = ALLOWED_ROLES.includes(role) ? role : 'user';

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await db.query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Пользователь с таким email уже зарегистрирован' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const verifyToken = makeToken();
    const verifyHash = hashToken(verifyToken);

    const result = await db.query(
      `INSERT INTO users (name, email, password_hash, role, apartment, phone, email_verified,
                          email_verification_token_hash, email_verification_expires)
       VALUES ($1, $2, $3, $4, $5, $6, FALSE, $7, NOW() + ($8 || ' hours')::interval)
       RETURNING id, name, email, role, apartment, phone, email_verified, created_at`,
      [
        String(name).trim(),
        normalizedEmail,
        passwordHash,
        finalRole,
        apartment ? String(apartment).trim() : null,
        phone ? String(phone).trim() : null,
        verifyHash,
        String(VERIFY_TTL_HOURS),
      ]
    );

    const user = result.rows[0];
    const verifyUrl = buildClientUrl(`/verify-email?token=${verifyToken}`);
    const sent = await sendEmail({
      to: user.email,
      subject: 'QR-Space — подтверждение почты',
      text: `Здравствуйте, ${user.name}!\n\nПодтвердите почту по ссылке (действует ${VERIFY_TTL_HOURS} ч.):\n${verifyUrl}`,
      html: `<p>Здравствуйте, ${user.name}!</p><p>Подтвердите почту по ссылке (действует ${VERIFY_TTL_HOURS} ч.):</p><p><a href="${verifyUrl}">${verifyUrl}</a></p>`,
    });

    const token = signToken(user);
    return res.status(201).json({
      token,
      user: publicUser(user),
      verification: {
        delivered: sent.delivered,
        devVerifyUrl: devUrlFor(sent, verifyUrl),
      },
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Ошибка при регистрации' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Введите email и пароль' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const result = await db.query(
      `SELECT id, name, email, password_hash, role, is_blocked, email_verified,
              apartment, phone, created_at
       FROM users WHERE email = $1`,
      [normalizedEmail]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Неверный email или пароль' });
    }

    const userRow = result.rows[0];
    const valid = await bcrypt.compare(String(password), userRow.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Неверный email или пароль' });
    }

    if (userRow.is_blocked) {
      return res.status(403).json({ error: 'Ваш аккаунт заблокирован администратором' });
    }

    await db.query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [userRow.id]);

    const user = publicUser(userRow);
    const token = signToken(user);
    return res.json({ token, user });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Ошибка при входе' });
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, name, email, role, is_blocked, email_verified, apartment, phone,
              last_login_at, created_at
       FROM users WHERE id = $1`,
      [req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }
    if (result.rows[0].is_blocked) {
      return res.status(403).json({ error: 'Ваш аккаунт заблокирован администратором' });
    }
    const { is_blocked, ...user } = result.rows[0];
    return res.json({ user });
  } catch (err) {
    console.error('Me error:', err);
    return res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// POST /api/auth/verify-email — подтверждение почты по токену из письма
router.post('/verify-email', async (req, res) => {
  try {
    const token = String(req.body.token || '').trim();
    if (!token) {
      return res.status(400).json({ error: 'Не указан токен подтверждения' });
    }

    const tokenHash = hashToken(token);
    const result = await db.query(
      `UPDATE users
       SET email_verified = TRUE,
           email_verification_token_hash = NULL,
           email_verification_expires = NULL
       WHERE email_verification_token_hash = $1
         AND email_verification_expires > NOW()
       RETURNING id, name, email, role, email_verified, created_at`,
      [tokenHash]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ error: 'Ссылка недействительна или истекла' });
    }

    return res.json({ ok: true, user: publicUser(result.rows[0]) });
  } catch (err) {
    console.error('Verify email error:', err);
    return res.status(500).json({ error: 'Ошибка при подтверждении почты' });
  }
});

// POST /api/auth/resend-verification — повторная отправка письма с подтверждением
router.post('/resend-verification', requireAuth, async (req, res) => {
  try {
    const result = await db.query(
      'SELECT id, name, email, email_verified FROM users WHERE id = $1',
      [req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }
    const user = result.rows[0];
    if (user.email_verified) {
      return res.status(400).json({ error: 'Почта уже подтверждена' });
    }

    const verifyToken = makeToken();
    const verifyHash = hashToken(verifyToken);
    await db.query(
      `UPDATE users
       SET email_verification_token_hash = $1,
           email_verification_expires = NOW() + ($2 || ' hours')::interval
       WHERE id = $3`,
      [verifyHash, String(VERIFY_TTL_HOURS), user.id]
    );

    const verifyUrl = buildClientUrl(`/verify-email?token=${verifyToken}`);
    const sent = await sendEmail({
      to: user.email,
      subject: 'QR-Space — подтверждение почты',
      text: `Здравствуйте, ${user.name}!\n\nПодтвердите почту по ссылке (действует ${VERIFY_TTL_HOURS} ч.):\n${verifyUrl}`,
      html: `<p>Здравствуйте, ${user.name}!</p><p>Подтвердите почту по ссылке (действует ${VERIFY_TTL_HOURS} ч.):</p><p><a href="${verifyUrl}">${verifyUrl}</a></p>`,
    });

    return res.json({
      ok: true,
      delivered: sent.delivered,
      devVerifyUrl: devUrlFor(sent, verifyUrl),
    });
  } catch (err) {
    console.error('Resend verification error:', err);
    return res.status(500).json({ error: 'Не удалось отправить письмо' });
  }
});

// POST /api/auth/forgot-password — запрос ссылки на сброс пароля
router.post('/forgot-password', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!email) {
      return res.status(400).json({ error: 'Укажите email' });
    }

    const result = await db.query(
      'SELECT id, name, email FROM users WHERE email = $1',
      [email]
    );

    const genericMessage = 'Если аккаунт с таким email существует, мы отправили ссылку для сброса пароля.';
    if (result.rows.length === 0) {
      return res.json({ ok: true, message: genericMessage, delivered: false });
    }

    const user = result.rows[0];
    const resetToken = makeToken();
    const resetHash = hashToken(resetToken);
    await db.query(
      `UPDATE users
       SET reset_token_hash = $1,
           reset_token_expires = NOW() + ($2 || ' hours')::interval
       WHERE id = $3`,
      [resetHash, String(RESET_TTL_HOURS), user.id]
    );

    const resetUrl = buildClientUrl(`/reset-password?token=${resetToken}`);
    const sent = await sendEmail({
      to: user.email,
      subject: 'QR-Space — восстановление пароля',
      text: `Здравствуйте, ${user.name}!\n\nДля сброса пароля перейдите по ссылке (действует ${RESET_TTL_HOURS} ч.):\n${resetUrl}\n\nЕсли вы не запрашивали сброс, проигнорируйте это письмо.`,
      html: `<p>Здравствуйте, ${user.name}!</p><p>Для сброса пароля перейдите по ссылке (действует ${RESET_TTL_HOURS} ч.):</p><p><a href="${resetUrl}">${resetUrl}</a></p><p>Если вы не запрашивали сброс, проигнорируйте это письмо.</p>`,
    });

    return res.json({
      ok: true,
      message: genericMessage,
      delivered: sent.delivered,
      devResetUrl: devUrlFor(sent, resetUrl),
    });
  } catch (err) {
    console.error('Forgot password error:', err);
    return res.status(500).json({ error: 'Ошибка при запросе сброса пароля' });
  }
});

// POST /api/auth/reset-password — установка нового пароля по токену
router.post('/reset-password', async (req, res) => {
  try {
    const token = String(req.body.token || '').trim();
    const password = String(req.body.password || '');
    if (!token) {
      return res.status(400).json({ error: 'Не указан токен сброса пароля' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Пароль должен содержать минимум 6 символов' });
    }

    const tokenHash = hashToken(token);
    const result = await db.query(
      `UPDATE users
       SET password_hash = $1,
           reset_token_hash = NULL,
           reset_token_expires = NULL
       WHERE reset_token_hash = $2
         AND reset_token_expires > NOW()
       RETURNING id, email`,
      [await bcrypt.hash(password, 10), tokenHash]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ error: 'Ссылка недействительна или истекла' });
    }

    return res.json({ ok: true });
  } catch (err) {
    console.error('Reset password error:', err);
    return res.status(500).json({ error: 'Ошибка при сбросе пароля' });
  }
});

// PATCH /api/auth/me — редактирование собственного профиля (имя, квартира, телефон)
router.patch('/me', requireAuth, async (req, res) => {
  try {
    const name = req.body.name !== undefined ? String(req.body.name).trim() : null;
    const apartment = req.body.apartment !== undefined ? String(req.body.apartment).trim() : null;
    const phone = req.body.phone !== undefined ? String(req.body.phone).trim() : null;

    if (name !== null && !name) {
      return res.status(400).json({ error: 'Имя не может быть пустым' });
    }

    const result = await db.query(
      `UPDATE users
       SET name = COALESCE($1, name),
           apartment = COALESCE($2, apartment),
           phone = COALESCE($3, phone)
       WHERE id = $4
       RETURNING id, name, email, role, email_verified, apartment, phone, created_at`,
      [name, apartment, phone, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    return res.json({ user: publicUser(result.rows[0]) });
  } catch (err) {
    console.error('Update profile error:', err);
    return res.status(500).json({ error: 'Ошибка при сохранении профиля' });
  }
});

module.exports = router;
