// Подключение к PostgreSQL (пул соединений) и автоприменение миграций схемы.
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle PostgreSQL client', err);
});

// Идемпотентные миграции для уже созданных баз данных
async function runMigrations() {
  const migrations = [
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'user'`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN NOT NULL DEFAULT FALSE`,
    `CREATE TABLE IF NOT EXISTS support_messages (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      sender_role VARCHAR(20) NOT NULL,
      message TEXT NOT NULL,
      is_read BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE INDEX IF NOT EXISTS idx_support_user ON support_messages(user_id, created_at)`,
    // Подтверждение почты, восстановление пароля и последний вход
    // По умолчанию почта НЕ подтверждена; подтверждённые старые аккаунты сохраняются
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT FALSE`,
    `ALTER TABLE users ALTER COLUMN email_verified SET DEFAULT FALSE`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_token_hash TEXT`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_token_expires TIMESTAMPTZ`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verification_token_hash TEXT`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verification_expires TIMESTAMPTZ`,
    // Настройки вместимости мест: несколько броней на один интервал
    `ALTER TABLE places ADD COLUMN IF NOT EXISTS allow_multiple_bookings BOOLEAN NOT NULL DEFAULT FALSE`,
    `ALTER TABLE places ADD COLUMN IF NOT EXISTS max_bookings_per_slot INT NOT NULL DEFAULT 1`,
    // Привязка брони к аккаунту пользователя
    `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE SET NULL`,
    `CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id)`,
    // Контакты пользователя: блок/квартира и телефон
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS apartment VARCHAR(120)`,
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(40)`,
    // Шаблоны мест: standard, cinema, kids_room, aquapark + произвольные данные шаблона
    `ALTER TABLE places ADD COLUMN IF NOT EXISTS template VARCHAR(30) NOT NULL DEFAULT 'standard'`,
    `ALTER TABLE places ADD COLUMN IF NOT EXISTS meta JSONB NOT NULL DEFAULT '{}'::jsonb`,
    // Заявка на сеанс кино: количество гостей (для шаблона cinema)
    `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS guests_count INT NOT NULL DEFAULT 1`,
    // Сеанс кино может иметь start_time == end_time (отметка визита на момент)
    `ALTER TABLE bookings DROP CONSTRAINT IF EXISTS chk_booking_time_order`,
    `ALTER TABLE bookings ADD CONSTRAINT chk_booking_time_order CHECK (start_time <= end_time)`,
    // Время смены пароля: отзывает ранее выданные JWT-токены
    `ALTER TABLE users ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMPTZ`,
    // Афиша мероприятий: организатор добавляет мероприятие с фото, ценой, возрастом и адресом
    `CREATE TABLE IF NOT EXISTS events (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title VARCHAR(160) NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      age_rating VARCHAR(5) NOT NULL DEFAULT '0+',
      price NUMERIC(10, 2),
      is_free BOOLEAN NOT NULL DEFAULT FALSE,
      address VARCHAR(255) NOT NULL DEFAULT '',
      image_url TEXT NOT NULL DEFAULT '',
      event_date DATE,
      event_time VARCHAR(5),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
    `CREATE INDEX IF NOT EXISTS idx_events_owner ON events(owner_id)`,
    `CREATE INDEX IF NOT EXISTS idx_events_date ON events(event_date)`,
  ];
  for (const sql of migrations) {
    try {
      await pool.query(sql);
    } catch (err) {
      console.error('Migration failed:', sql, err.message);
    }
  }
}

runMigrations().catch((err) => console.error('Migration startup error:', err));

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
};
