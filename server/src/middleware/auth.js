// Проверка JWT-токена и контроль ролей (user / owner / admin).
const jwt = require('jsonwebtoken');

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Требуется авторизация' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret');
    req.user = {
      id: payload.userId,
      email: payload.email,
      name: payload.name,
      role: payload.role || 'user',
    };
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Недействительный или истекший токен' });
  }
}

// Доступ только для ролей owner и admin (создание/удаление мест)
function requireOwnerOrAdmin(req, res, next) {
  if (!req.user || !['owner', 'admin'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Создавать места могут только владельцы' });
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

module.exports = { requireAuth, requireOwnerOrAdmin, requireAdmin };
