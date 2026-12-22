// HTTP-клиент: хранение JWT-токена, обёртка fetch для API и резолв URL изображений.
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
export const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:4000';
export const PUBLIC_BASE_URL = import.meta.env.VITE_PUBLIC_BASE_URL || window.location.origin;

const TOKEN_KEY = 'location_token';
const LEGACY_TOKEN_KEY = 'qr_space_token';

export function getToken() {
  // Поддерживаем старый ключ, чтобы сессии не слетали после переименования сайта
  return localStorage.getItem(TOKEN_KEY) || localStorage.getItem(LEGACY_TOKEN_KEY);
}

export function setToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.removeItem(LEGACY_TOKEN_KEY);
  } else {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(LEGACY_TOKEN_KEY);
  }
}

export async function apiRequest(path, options = {}) {
  const token = getToken();
  const headers = { ...(options.headers || {}) };

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));

  // Если сервер отозвал сессию (истёк токен, смена пароля, блокировка) —
  // сбрасываем локальный токен и уведомляем приложение
  if (res.status === 401 && token) {
    setToken(null);
    window.dispatchEvent(new Event('auth-changed'));
  }

  if (!res.ok) {
    const error = new Error(data.error || 'Ошибка запроса');
    error.status = res.status;
    error.code = data.code;
    throw error;
  }
  return data;
}

export function resolveImageUrl(imageUrl) {
  if (!imageUrl) return '';
  // Data URL (фото, сохранённое в БД как base64) — использовать как есть
  if (imageUrl.startsWith('data:')) return imageUrl;
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }
  return `${SERVER_URL}${imageUrl}`;
}
