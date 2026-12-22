// Базовая защита API: безопасные HTTP-заголовки и ограничение частоты запросов
// для чувствительных ручек (вход, регистрация, восстановление пароля, бронирование).
const buckets = new Map();

const CLEANUP_INTERVAL_MS = 60 * 1000;
let lastCleanup = Date.now();

function cleanup(now) {
  if (now - lastCleanup < CLEANUP_INTERVAL_MS) return;
  lastCleanup = now;
  for (const [key, bucket] of buckets.entries()) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

// Простейший счётчик запросов на ключ (IP) с окном сброса
function rateLimit({ windowMs = 60 * 1000, max = 20, message }) {
  return (req, res, next) => {
    const now = Date.now();
    cleanup(now);

    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const key = `${req.baseUrl}:${ip}`;
    const bucket = buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    bucket.count += 1;
    if (bucket.count > max) {
      const retryAfter = Math.ceil((bucket.resetAt - now) / 1000);
      res.set('Retry-After', String(retryAfter));
      return res.status(429).json({
        error: message || 'Слишком много запросов. Повторите позже.',
      });
    }

    return next();
  };
}

// Безопасные заголовки ответа
function securityHeaders(req, res, next) {
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('X-Frame-Options', 'DENY');
  res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.set('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  res.set('X-DNS-Prefetch-Control', 'off');
  res.set('Cross-Origin-Resource-Policy', 'same-site');
  res.removeHeader('X-Powered-By');
  return next();
}

module.exports = { rateLimit, securityHeaders };