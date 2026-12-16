// Главная страница: поиск мест, добавленных пользователями, и короткий список результатов.
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, Clock, Loader2 } from 'lucide-react';
import { apiRequest, resolveImageUrl } from '../api';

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
    <div className="mx-auto max-w-5xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-[2rem] bg-slate-950 px-6 py-16 text-center shadow-2xl shadow-slate-950/20 sm:px-12 sm:py-24">
        {/* Декоративные свечения */}
        <div className="pointer-events-none absolute -top-32 left-1/2 h-72 w-[36rem] -translate-x-1/2 rounded-full bg-violet-600/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-16 h-64 w-64 rounded-full bg-fuchsia-600/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-sky-500/20 blur-3xl" />

        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-violet-200 backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-fuchsia-400" />
            Платформа QR-Space
          </span>

          <h1 className="mx-auto mt-6 max-w-2xl text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl">
            Найдите место для{' '}
            <span className="bg-gradient-to-r from-violet-400 via-fuchsia-400 to-sky-400 bg-clip-text text-transparent">
              бронирования
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-slate-400 sm:text-lg">
            Поиск по местам, добавленным владельцами на платформу QR-Space. Бронируйте за пару
            кликов — как в отеле у моря.
          </p>
        </div>
      </div>

      {/* Поиск */}
      <div className="relative z-10 mx-auto -mt-8 max-w-xl px-2 sm:px-0">
        <Search className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Поиск по названию или описанию..."
          className="w-full rounded-2xl border border-slate-200 bg-white py-4 pl-12 pr-5 text-sm font-medium text-slate-900 shadow-xl shadow-slate-900/5 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10 sm:pl-14"
        />
      </div>

      {error && (
        <div className="mx-auto mt-8 max-w-xl rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* Результаты */}
      <div className="mt-14">
        {!loading && places.length > 0 && (
          <div className="mb-6 flex items-baseline justify-between">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">Доступные места</h2>
            <span className="text-sm font-medium text-slate-500">
              Найдено: <strong className="font-semibold text-slate-900">{places.length}</strong>
            </span>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-20 text-sm font-medium text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-violet-600" />
            <span>Загружаем места...</span>
          </div>
        ) : places.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white/60 p-14 text-center">
            <p className="text-base font-semibold text-slate-700">Ничего не найдено</p>
            <p className="mt-1.5 text-sm text-slate-500">Попробуйте изменить запрос.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {places.map((place) => (
              <Link
                key={place.id}
                to={`/place/${place.id}`}
                className="group overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-violet-200 hover:shadow-xl hover:shadow-violet-900/10"
              >
                {place.image_url ? (
                  <div className="flex h-48 w-full items-center justify-center overflow-hidden bg-slate-100 p-2">
                    <img
                      src={resolveImageUrl(place.image_url)}
                      alt={place.title}
                      className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                ) : (
                  <div className="flex h-48 w-full items-center justify-center bg-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Без фото
                  </div>
                )}
                <div className="p-5 sm:p-6">
                  <h3 className="text-lg font-bold tracking-tight text-slate-900 transition-colors group-hover:text-violet-700">
                    {place.title}
                  </h3>
                  {place.description && (
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-500">
                      {place.description}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-4 text-xs font-medium text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-violet-500" />
                      {place.open_time} — {place.close_time}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-violet-500" />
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