// Главная страница: поиск мест, добавленных пользователями, и короткий список результатов.
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, Clock, Loader2 } from 'lucide-react';
import { apiRequest, resolveImageUrl } from '../api';

// Подписи шаблонов места для карточек на главной
const TEMPLATE_LABELS = {
  standard: null,
  cinema: 'Кино',
  kids_room: 'Детская комната',
  aquapark: 'Аквапарк',
};

export default function HomePage() {
  const [query, setQuery] = useState('');
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load(q) {
      setLoading(true);
      setError('');
      try {
        const data = await apiRequest(`/places${q ? `?q=${encodeURIComponent(q)}` : ''}`);
        if (active) setPlaces(data.places || []);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    const timer = setTimeout(() => load(query), 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  return (
    <div className="mx-auto max-w-5xl px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
      {/* Hero */}
      <div className="panel relative overflow-hidden px-6 py-14 text-center sm:px-12 sm:py-20">
        {/* Декоративные свечения */}
        <div className="pointer-events-none absolute -top-32 left-1/2 h-72 w-[36rem] -translate-x-1/2 rounded-full bg-emerald-600/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 -right-16 h-72 w-72 rounded-full bg-[#d9a37a]/15 blur-3xl" />

        <div className="relative">
          <span className="chip-bronze uppercase tracking-[0.2em]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#e3b58e]" />
            Платформа QR-Space
          </span>

          <h1 className="mx-auto mt-6 max-w-2xl text-4xl font-extrabold leading-[1.08] tracking-tight text-emerald-50 sm:text-5xl">
            Найдите место для{' '}
            <span className="bronze-text">бронирования</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-emerald-100/55 sm:text-lg">
            Поиск по местам, добавленным владельцами на платформу QR-Space. Бронируйте за пару
            кликов — как в отеле у моря.
          </p>
        </div>
      </div>

      {/* Поиск */}
      <div className="relative z-10 mx-auto -mt-7 max-w-xl px-2 sm:px-0">
        <Search className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#d9a37a]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Поиск по названию или описанию..."
          className="w-full rounded-2xl border border-white/10 bg-[#0b2a21]/95 py-4 pl-12 pr-5 text-sm font-medium text-emerald-50 shadow-2xl shadow-black/40 outline-none transition placeholder:text-emerald-100/35 focus:border-[#d9a37a]/60 focus:ring-4 focus:ring-[#d9a37a]/10 sm:pl-14"
        />
      </div>

      {error && (
        <div className="alert-error mx-auto mt-8 max-w-xl">
          {error}
        </div>
      )}

      {/* Результаты */}
      <div className="mt-14">
        {!loading && places.length > 0 && (
          <div className="mb-6 flex items-baseline justify-between">
            <h2 className="text-xl font-bold tracking-tight text-emerald-50">Доступные места</h2>
            <span className="text-sm font-medium text-emerald-100/50">
              Найдено: <strong className="font-semibold text-[#e3b58e]">{places.length}</strong>
            </span>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-20 text-sm font-medium text-emerald-100/55">
            <Loader2 className="h-5 w-5 animate-spin text-[#d9a37a]" />
            <span>Загружаем места...</span>
          </div>
        ) : places.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-white/15 bg-white/[0.03] p-14 text-center">
            <p className="text-base font-semibold text-emerald-50">Ничего не найдено</p>
            <p className="mt-1.5 text-sm text-emerald-100/50">Попробуйте изменить запрос.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {places.map((place) => (
              <Link
                key={place.id}
                to={`/place/${place.id}`}
                className="group panel overflow-hidden !rounded-3xl transition-all duration-300 hover:-translate-y-1 hover:border-[#d9a37a]/40 hover:shadow-[0_28px_60px_-28px_rgba(217,163,122,0.35)]"
              >
                {place.image_url ? (
                  <div className="flex h-48 w-full items-center justify-center overflow-hidden bg-black/25 p-2">
                    <img
                      src={resolveImageUrl(place.image_url)}
                      alt={place.title}
                      className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                ) : (
                  <div className="flex h-48 w-full items-center justify-center bg-black/20 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-100/30">
                    Без фото
                  </div>
                )}
                <div className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-bold tracking-tight text-emerald-50 transition-colors group-hover:text-[#f0c9a6]">
                      {place.title}
                    </h3>
                    {TEMPLATE_LABELS[place.template] && (
                      <span className="chip-bronze">{TEMPLATE_LABELS[place.template]}</span>
                    )}
                  </div>
                  {place.description && (
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-emerald-100/55">
                      {place.description}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/10 pt-4 text-xs font-medium text-emerald-100/60">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-[#d9a37a]" />
                      {place.open_time} — {place.close_time}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#d9a37a]" />
                      {place.owner_name}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}