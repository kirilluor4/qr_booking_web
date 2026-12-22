// Проверка JWT-токена и контроль ролей (user / owner / admin).
// Роль и статус аккаунта берутся из базы данных, а не из тела токена:
// заблокированный пользователь и пользователь с изменённой ролью теряют доступ
// сразу, не дожидаясь истечения срока действия токена.
const jwt = require('jsonwebtoken');
const db = require('../db');

const SESSION_TTL_DAYS = 7;

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret) return secret;
  // В продакшене без секретного ключа сервер не запускается
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET не задан: укажите секретный ключ в окружении');
  }
  return 'dev-secret';
}

function verifyToken(token) {
  return jwt.verify(token, getJwtSecret());
}

// Загружает актуальные данные пользователя из БД
async function loadAccount(userId) {
  const result = await db.query(
    `SELECT id, name, email, role, is_blocked, email_verified, password_changed_at
     FROM users WHERE id = $1`,
    [userId]
  );
  return result.rows[0] || null;
}

async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Требуется авторизация' });
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch (err) {
    return res.status(401).json({ error: 'Недействительный или истекший токен' });
  }

  try {
    const account = await loadAccount(payload.userId);
    if (!account) {
      return res.status(401).json({ error: 'Аккаунт не найден' });
    }
    if (account.is_blocked) {
      return res.status(403).json({ error: 'Ваш аккаунт заблокирован администратором' });
    }
    // Токены, выданные до смены пароля, считаются недействительными
    if (
      account.password_changed_at &&
      payload.iat * 1000 < new Date(account.password_changed_at).getTime()
    ) {
      return res.status(401).json({ error: 'Сессия устарела: войдите заново' });
    }
    req.user = {
      id: account.id,
      email: account.email,
      name: account.name,
      role: account.role,
      emailVerified: account.email_verified,
    };
    return next();
  } catch (err) {
    console.error('Auth middleware error:', err);
    return res.status(500).json({ error: 'Ошибка проверки авторизации' });
  }
}

// Доступ только для ролей owner и admin (создание мест и мероприятий)
function requireOwnerOrAdmin(req, res, next) {
  if (!req.user || !['owner', 'admin'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Добавлять места и мероприятия могут только организаторы' });
  }
  return next();
}

// Доступ только для админа
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Доступно только администратору' });
  }
  return next();
}

module.exports = { requireAuth, requireOwnerOrAdmin, requireAdmin, verifyToken, loadAccount, SESSION_TTL_DAYS };
