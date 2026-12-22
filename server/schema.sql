-- Схема базы данных PostgreSQL для сервиса «Локация»

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Пользователи (роли: user, owner, admin)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'owner', 'admin')),
  is_blocked BOOLEAN NOT NULL DEFAULT FALSE,
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  last_login_at TIMESTAMPTZ,
  reset_token_hash TEXT,
  reset_token_expires TIMESTAMPTZ,
  email_verification_token_hash TEXT,
  email_verification_expires TIMESTAMPTZ,
  password_changed_at TIMESTAMPTZ, -- время последней смены пароля (отзыв старых JWT)
  apartment VARCHAR(120), -- блок / номер квартиры
  phone VARCHAR(40), -- номер телефона
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Места / пространства
CREATE TABLE IF NOT EXISTS places (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(160) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  open_time VARCHAR(5) NOT NULL DEFAULT '09:00', -- формат HH:MM
  close_time VARCHAR(5) NOT NULL DEFAULT '22:00', -- формат HH:MM
  slot_duration_minutes INT NOT NULL DEFAULT 30, -- шаг слота/выбора (15, 30, 60 или 0 для свободного выбора с шагом 15 мин)
  allow_multiple_bookings BOOLEAN NOT NULL DEFAULT FALSE, -- разрешить несколько броней на один интервал
  max_bookings_per_slot INT NOT NULL DEFAULT 1, -- сколько броней допустимо на один интервал
  template VARCHAR(30) NOT NULL DEFAULT 'standard', -- шаблон места: standard, cinema, kids_room, aquapark
  meta JSONB NOT NULL DEFAULT '{}'::jsonb, -- данные шаблона (фильмы/сеансы, правила посещения и т.п.)
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_places_owner_id ON places(owner_id);

-- 3. Бронирования
CREATE TABLE IF NOT EXISTS bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  place_id UUID NOT NULL REFERENCES places(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  guest_name VARCHAR(120) NOT NULL,
  guest_contact VARCHAR(160) NOT NULL, -- телефон или @username в Telegram
  booking_date DATE NOT NULL, -- YYYY-MM-DD
  start_time VARCHAR(5) NOT NULL, -- HH:MM
  end_time VARCHAR(5) NOT NULL, -- HH:MM
  status VARCHAR(20) NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
  guests_count INT NOT NULL DEFAULT 1, -- количество гостей (для сеансов кино)
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_booking_time_order CHECK (start_time <= end_time)
);

CREATE INDEX IF NOT EXISTS idx_bookings_place_date ON bookings(place_id, booking_date);

-- 4. Сообщения чата поддержки (пользователь <-> админ)
CREATE TABLE IF NOT EXISTS support_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  sender_role VARCHAR(20) NOT NULL CHECK (sender_role IN ('user', 'admin')),
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_support_user ON support_messages(user_id, created_at);

-- 5. Афиша мероприятий (организатор добавляет мероприятие)
CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(160) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  age_rating VARCHAR(5) NOT NULL DEFAULT '0+' CHECK (age_rating IN ('0+', '6+', '12+', '14+', '16+', '18+')),
  price NUMERIC(10, 2), -- цена билета; NULL, если бесплатно
  is_free BOOLEAN NOT NULL DEFAULT FALSE,
  address VARCHAR(255) NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  event_date DATE,
  event_time VARCHAR(5), -- формат HH:MM
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_events_owner ON events(owner_id);
CREATE INDEX IF NOT EXISTS idx_events_date ON events(event_date);
