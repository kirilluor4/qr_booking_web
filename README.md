# QR-Space — Сервис бронирования мест и пространств по QR-коду

Полноценное адаптивное веб-приложение (Mobile-first) для владельцев пространств (столов, переговорных, коворкинг-мест) и гостей, бронирующих время по QR-коду.

## Стек технологий
- **Frontend:** React 18, Vite, Tailwind CSS, `lucide-react`, `qrcode.react`
- **Backend & БД:** Node.js, Express, PostgreSQL (с поддержкой fallback/инструкцией по Supabase/PostgreSQL) и локальным/облачным хранилищем фото (`/uploads` или S3/Supabase Storage)

## Быстрый старт

### 1. База данных (PostgreSQL)
Создайте базу данных (например, `qr_booking`) и выполните SQL-схему из `server/schema.sql`:
```bash
createdb qr_booking
psql -d qr_booking -f server/schema.sql
```

### 2. Backend
```bash
cd server
cp .env.example .env
# Отредактируйте .env (DATABASE_URL, JWT_SECRET, PORT)
npm install
npm run dev
```

### 3. Frontend
```bash
cd client
cp .env.example .env
# Отредактируйте .env (VITE_API_URL=http://localhost:4000/api, VITE_PUBLIC_BASE_URL=http://localhost:5173)
npm install
npm run dev
```

## Архитектура и ключевые возможности
- **Авторизация владельцев:** регистрация и вход по email/паролю (`bcrypt` + JWT).
- **Личный кабинет (Dashboard):** создание и удаление мест, просмотр заявок на бронирование, отмена броней, генерация и скачивание QR-кода в PNG, копирование ссылки `/place/[id]`.
- **Публичная страница бронирования (`/place/[id]`):** работает без авторизации для гостей, отображает фото, описание, график работы, визуальную шкалу занятости на выбранную дату, проверяет пересечения интервалов и сохраняет бронь.
