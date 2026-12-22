// Страница «Афиша»: публичный список мероприятий, поиск и добавление мероприятия
// организатором (роль owner или admin).
import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  MapPin,
  Calendar,
  Clock,
  Loader2,
  Plus,
  Trash2,
  Wallet,
  Ticket,
  User,
  Sparkles,
} from 'lucide-react';
import { apiRequest, resolveImageUrl } from '../api';
import CreateEventModal from '../components/CreateEventModal';

function isPastEvent(event) {
  if (!event.event_date) return false;
  const [y, m, d] = event.event_date.split('-').map(Number);
  const [hh, mm] = String(event.event_time || '23:59').split(':').map(Number);
  const when = new Date(y, m - 1, d, hh, mm, 0, 0);
  return when.getTime() < Date.now();
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatPrice(event) {
  if (event.is_free || event.price === null || event.price === undefined) return 'Бесплатно';
  const value = Number(event.price);
  if (!Number.isFinite(value) || value === 0) return 'Бесплатно';
  return `${value.toLocaleString('ru-RU')} ₽`;
}

export default function AfishaPage({ user }) {
  const [query, setQuery] = useState('');
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const canCreate = user && ['owner', 'admin'].includes(user.role);

  useEffect(() => {
    let active = true;
    async function load(q) {
      setLoading(true);
      setError('');
      try {
        const data = await apiRequest(`/events${q ? `?q=${encodeURIComponent(q)}` : ''}`);
        if (active) setEvents(data.events || []);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    const timer = setTimeout(() => load(query.trim()), 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  function handleCreated(event) {
    setEvents((prev) => [event, ...prev]);
  }

  async function handleDelete(eventId) {
    if (!window.confirm('Удалить это мероприятие из афиши?')) return;
    try {
      await apiRequest(`/events/${eventId}`, { method: 'DELETE' });
      setEvents((prev) => prev.filter((e) => e.id !== eventId));
    } catch (err) {
      alert(err.message);
    }
  }

  const upcomingCount = useMemo(
    () => events.filter((e) => !isPastEvent(e)).length,
    [events]
  );

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
      {/* Hero афиши */}
      <div className="panel relative overflow-hidden px-6 py-12 sm:px-12 sm:py-16">
        <div className="pointer-events-none absolute -top-28 left-1/2 h-72 w-[34rem] -translate-x-1/2 rounded-full bg-rose-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 -left-16 h-72 w-72 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 top-10 h-64 w-64 rounded-full bg-sky-400/15 blur-3xl" />

        <div className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <span className="chip-bronze uppercase tracking-[0.2em]">
              <Sparkles className="h-3.5 w-3.5" />
              Афиша мероприятий
            </span>
            <h1 className="mt-5 text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-[2.5rem]">
              Куда сходить <span className="bronze-text">в городе</span>
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-faint/55">
              Концерты, спектакли, выставки и мастер-классы от организаторов «Локации».
              Смотрите афишу и планируйте вечер заранее.
            </p>
          </div>

          {canCreate && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="btn-bronze shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Добавить мероприятие</span>
            </button>
          )}
        </div>
      </div>

      {/* Поиск */}
      <div className="relative z-10 mx-auto -mt-6 max-w-xl px-2 sm:px-0">
        <Search className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#d9a37a]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Поиск по названию, описанию или адресу..."
          className="w-full rounded-2xl border border-line/10 bg-sunken/95 py-4 pl-12 pr-5 text-sm font-medium text-ink shadow-2xl shadow-black/40 outline-none transition placeholder:text-faint/35 focus:border-[#d9a37a]/60 focus:ring-4 focus:ring-[#d9a37a]/10 sm:pl-14"
        />
      </div>

      {error && <div className="alert-error mx-auto mt-8 max-w-xl">{error}</div>}

      {/* Список мероприятий */}
      <div className="mt-12">
        {!loading && events.length > 0 && (
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xl font-bold tracking-tight text-ink">События</h2>
            <span className="text-sm font-medium text-faint/50">
              Всего: <strong className="font-semibold text-[#e3b58e]">{events.length}</strong>
              {upcomingCount !== events.length && (
                <> · впереди: <strong className="font-semibold text-[#e3b58e]">{upcomingCount}</strong></>
              )}
            </span>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-20 text-sm font-medium text-faint/55">
            <Loader2 className="h-5 w-5 animate-spin text-[#d9a37a]" />
            <span>Загружаем афишу...</span>
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-line/15 bg-card/[0.03] p-14 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#d9a37a]/15 text-[#e3b58e]">
              <Ticket className="h-7 w-7" />
            </div>
            <p className="text-base font-semibold text-ink">Мероприятий пока нет</p>
            <p className="mt-1.5 text-sm text-faint/50">
              {canCreate
                ? 'Добавьте первое мероприятие — оно появится в афише для всех гостей.'
                : 'Загляните позже — организаторы скоро добавят события.'}
            </p>
            {canCreate && (
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="btn-bronze mt-6"
              >
                <Plus className="h-4 w-4" />
                <span>Добавить мероприятие</span>
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => {
              const past = isPastEvent(event);
              const canDelete =
                user && (user.role === 'admin' || event.owner_id === user.id);
              return (
                <article
                  key={event.id}
                  className={`panel group flex flex-col overflow-hidden !rounded-3xl transition-all duration-300 hover:-translate-y-1 hover:border-[#d9a37a]/40 hover:shadow-[0_28px_60px_-28px_rgba(217,163,122,0.35)] ${
                    past ? 'opacity-70' : ''
                  }`}
                >
                  <div className="relative">
                    {event.image_url ? (
                      <div className="h-52 w-full overflow-hidden bg-deep/25">
                        <img
                          src={resolveImageUrl(event.image_url)}
                          alt={event.title}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                    ) : (
                      <div className="flex h-52 w-full items-center justify-center bg-gradient-to-br from-[#d9a37a]/20 via-transparent to-emerald-500/10 text-faint/30">
                        <Ticket className="h-12 w-12" />
                      </div>
                    )}
                    <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                      <span className="chip-bronze !bg-deep/70 backdrop-blur">{event.age_rating}</span>
                      {past && <span className="chip-muted !bg-deep/70 backdrop-blur">Прошло</span>}
                    </div>
                    <span className="absolute right-4 top-4 chip-success !bg-deep/70 backdrop-blur">
                      {formatPrice(event)}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5 sm:p-6">
                    <h3 className="text-lg font-bold leading-snug tracking-tight text-ink transition-colors group-hover:text-[#f0c9a6]">
                      {event.title}
                    </h3>

                    {event.description && (
                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-faint/55">
                        {event.description}
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-line/10 pt-4 text-xs font-medium text-faint/60">
                      {(event.event_date || event.event_time) && (
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-[#d9a37a]" />
                          {formatDate(event.event_date)}
                          {event.event_time && (
                            <>
                              <Clock className="ml-1 h-3.5 w-3.5 text-[#d9a37a]" />
                              {event.event_time}
                            </>
                          )}
                        </span>
                      )}
                      <span className="inline-flex items-start gap-1.5">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#d9a37a]" />
                        {event.address}
                      </span>
                      {event.owner_name && (
                        <span className="inline-flex items-center gap-1.5">
                          <User className="h-3.5 w-3.5 text-[#d9a37a]" />
                          {event.owner_name}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5">
                        <Wallet className="h-3.5 w-3.5 text-[#d9a37a]" />
                        {formatPrice(event)}
                      </span>
                    </div>

                    {canDelete && (
                      <div className="mt-4 flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleDelete(event.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Удалить</span>
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {modalOpen && (
        <CreateEventModal onClose={() => setModalOpen(false)} onCreated={handleCreated} />
      )}
    </div>
  );
}