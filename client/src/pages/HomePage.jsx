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
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-sky-300 via-fuchsia-300 to-orange-200 px-6 py-12 text-center shadow-lg sm:py-16">
        {/* Декоративное «закатное солнце» */}
        <div className="pointer-events-none absolute -bottom-16 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-gradient-to-t from-orange-300 to-yellow-100 opacity-70 blur-2xl" />
        <div className="pointer-events-none absolute right-8 top-6 h-20 w-20 rounded-full bg-yellow-100/80 blur-xl" />

        <div className="relative">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Найдите место для{' '}
            <span className="bg-gradient-to-r from-fuchsia-700 via-pink-600 to-orange-500 bg-clip-text text-transparent">
              бронирования
            </span>
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-700 sm:text-base">
            Поиск по местам, добавленным владельцами на платформу QR-Space. Бронируйте за пару
            кликов — как в отеле у моря.
          </p>
        </div>
      </div>

      <div className="relative mx-auto mt-8 max-w-xl">
        <Search className="pointer-events-none absolute left-4 top-3.5 h-5 w-5 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Поиск по названию или описанию..."
          className="w-full rounded-2xl border border-slate-300 bg-white py-3 pl-12 pr-4 text-sm shadow-sm outline-none transition focus:border-fuchsia-500 focus:ring-2 focus:ring-fuchsia-500/20"
        />
      </div>

      {error && (
        <div className="mx-auto mt-6 max-w-xl rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="mt-8">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-slate-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-fuchsia-600" />
            <span>Загружаем места...</span>
          </div>
        ) : places.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            Ничего не найдено. Попробуйте изменить запрос.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {places.map((place) => (
              <Link
                key={place.id}
                to={`/place/${place.id}`}
                className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-fuchsia-300 hover:shadow-md"
              >
                {place.image_url ? (
                  <img
                    src={resolveImageUrl(place.image_url)}
                    alt={place.title}
                    className="h-36 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-36 w-full items-center justify-center bg-slate-100 text-xs font-medium text-slate-400">
                    Без фото
                  </div>
                )}
                <div className="p-4">
                  <h2 className="font-bold text-slate-900 group-hover:text-fuchsia-700">
                    {place.title}
                  </h2>
                  {place.description && (
                    <p className="mt-1 line-clamp-2 text-sm text-slate-500">{place.description}</p>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs font-medium text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-fuchsia-600" />
                      {place.open_time} — {place.close_time}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-fuchsia-600" />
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