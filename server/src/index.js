// Точка входа сервера: настройка Express, CORS, подключение API-роутов и статических файлов.
const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const { securityHeaders, rateLimit } = require('./middleware/security');
const authRoutes = require('./routes/auth');
const placesRoutes = require('./routes/places');
const bookingsRoutes = require('./routes/bookings');
const eventsRoutes = require('./routes/events');
const adminRoutes = require('./routes/admin');
const supportRoutes = require('./routes/support');

const app = express();
const PORT = process.env.PORT || 4000;

app.disable('x-powered-by');
// Доверяем X-Forwarded-For только если Reverse Proxy включён явно
app.set('trust proxy', process.env.TRUST_PROXY === 'true' ? 1 : false);

app.use(securityHeaders);

const allowedOrigins = String(process.env.CLIENT_URL || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Запросы без Origin (curl, мобильные приложения) и разрешённые домены пропускаем
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin не разрешён политикой CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Ограничиваем размер JSON-тела, чтобы исключить перегрузку памяти
app.use(express.json({ limit: '1mb' }));

// Общий лимит запросов к API с одного IP
app.use('/api', rateLimit({ windowMs: 60 * 1000, max: 300 }));

app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/places', placesRoutes);
app.use('/api/bookings', bookingsRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/support', supportRoutes);

// Неизвестные API-маршруты
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Маршрут API не найден' });
});

app.use((err, _req, res, _next) => {
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Слишком большой запрос' });
  }
  if (err?.message === 'Origin не разрешён политикой CORS') {
    return res.status(403).json({ error: 'Доступ с этого домена запрещён' });
  }
  console.error('Unhandled error:', err);
  return res.status(err.status || 500).json({ error: err.message || 'Внутренняя ошибка сервера' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Локация API running on http://localhost:${PORT}`);
});