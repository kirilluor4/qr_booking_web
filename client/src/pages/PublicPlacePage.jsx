// Публичная страница места: фото, график работы и бронирование кликом по свободному интервалу.
import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  Clock,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Loader2,
  User,
  Phone,
  LogIn,
  MailWarning,
} from 'lucide-react';
import { apiRequest, resolveImageUrl } from '../api';

function toMin(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function toHHMM(mins) {
  const h = String(Math.floor(mins / 60)).padStart(2, '0');
  const m = String(mins % 60).padStart(2, '0');
  return `${h}:${m}`;
}

function overlaps(startA, endA, startB, endB) {
  return toMin(startA) < toMin(endB) && toMin(startB) < toMin(endA);
}

function todayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function PublicPlacePage({ user }) {
  const { id } = useParams();
  const location = useLocation();
  const [place, setPlace] = useState(null);
  const [bookedSlots, setBookedSlots] = useState([]);
  const [selectedDate, setSelectedDate] = useState(todayStr());
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [guestName, setGuestName] = useState(user?.name || '');
  const [guestContact, setGuestContact] = useState(user?.email || '');

  const [loadingPlace, setLoadingPlace] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successBooking, setSuccessBooking] = useState(null);

  useEffect(() => {
    let active = true;
    async function fetchPlace() {
      setLoadingPlace(true);
      setError('');
      try {
        const data = await apiRequest(`/places/${id}?date=${selectedDate}`);
        if (!active) return;
        setPlace(data.place);
        setBookedSlots(data.bookedSlots || []);
      } catch (err) {
        if (!active) return;
        setError(err.message);
      } finally {
        if (active) setLoadingPlace(false);
      }
    }
    fetchPlace();
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!place) return;
    let active = true;
    async function fetchSlots() {
      setLoadingSlots(true);
      try {
        const data = await apiRequest(`/places/${id}?date=${selectedDate}`);
        if (!active) return;
        setBookedSlots(data.bookedSlots || []);
        setStartTime('');
        setEndTime('');
      } catch {
        // ignore
      } finally {
        if (active) setLoadingSlots(false);
      }
    }
    fetchSlots();
    return () => {
      active = false;
    };
  }, [id, selectedDate, place]);

  // Вместимость интервала: 1 бронь или N при включённой настройке владельца
  const capacity = useMemo(() => {
    if (!place) return 1;
    return place.allow_multiple_bookings
      ? Math.max(1, Number(place.max_bookings_per_slot) || 1)
      : 1;
  }, [place]);

  // Сегменты шкалы занятости (по шагу 30 мин для наглядности)
  const timelineSegments = useMemo(() => {
    if (!place) return [];
    const openM = toMin(place.open_time);
    const closeM = toMin(place.close_time);
    const segStep = 30;
    const segments = [];
    for (let m = openM; m + segStep <= closeM; m += segStep) {
      const s = toHHMM(m);
      const e = toHHMM(m + segStep);
      const taken = bookedSlots.filter((b) => overlaps(s, e, b.start_time, b.end_time)).length;
      segments.push({ start: s, end: e, taken, remaining: Math.max(0, capacity - taken), isBusy: taken >= capacity });
    }
    return segments;
  }, [place, bookedSlots, capacity]);

  const isRangeValidAndFree = useMemo(() => {
    if (!startTime || !endTime) return false;
    if (toMin(startTime) >= toMin(endTime)) return false;
    const overlappingCount = bookedSlots.filter((b) =>
      overlaps(startTime, endTime, b.start_time, b.end_time)
    ).length;
    return overlappingCount < capacity;
  }, [startTime, endTime, bookedSlots, capacity]);

  // Клик по свободному интервалу выбирает его как бронь (один интервал)
  function handleSegmentClick(seg) {
    if (seg.isBusy) return;
    setStartTime(seg.start);
    setEndTime(seg.end);
    setError('');
  }

  async function handleBook(e) {
    e.preventDefault();
    setError('');
    setSuccessBooking(null);

    if (!isRangeValidAndFree) {
      setError('Выбранный интервал некорректен или уже занят.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          place_id: place.id,
          guest_name: guestName,
          guest_contact: guestContact,
          booking_date: selectedDate,
          start_time: startTime,
          end_time: endTime,
        }),
      });
      setSuccessBooking(data.booking);
      setBookedSlots((prev) => [...prev, data.booking]);
      setStartTime('');
      setEndTime('');
      setGuestName('');
      setGuestContact('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loadingPlace) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-2 text-sm font-medium text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-violet-600" />
        <span>Загрузка пространства...</span>
      </div>
    );
  }

  if (!place) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50">
          <AlertCircle className="h-7 w-7 text-rose-500" />
        </div>
        <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-900">Место не найдено</h1>
        <p className="mt-2 text-sm text-slate-500">{error || 'Проверьте ссылку или QR-код.'}</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
      <div className="overflow-hidden rounded-[2rem] border border-slate-200/70 bg-white shadow-xl shadow-slate-900/5">
        {place.image_url && (
          <div className="flex items-center justify-center bg-slate-100/70 p-2">
            <img
              src={resolveImageUrl(place.image_url)}
              alt={place.title}
              className="max-h-96 w-full object-contain"
            />
          </div>
        )}

        <div className="p-6 sm:p-10">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
                <Clock className="h-3.5 w-3.5" />
                {place.open_time} — {place.close_time}
              </span>
              <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-4xl">
                {place.title}
              </h1>
            </div>
          </div>

          {place.description && (
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600">
              {place.description}
            </p>
          )}

          {/* Интерактивный модуль бронирования */}
          <div className="mt-10 border-t border-slate-100 pt-9">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">Забронировать время</h2>
            <p className="mt-1 text-sm text-slate-500">
              Выберите дату и свободный интервал — подтверждение мгновенное.
            </p>
            {place.allow_multiple_bookings && capacity > 1 && (
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/10">
                На интервал можно забронировать до {capacity} человек
              </span>
            )}

            {!user ? (
              <div className="mt-6 rounded-2xl border border-slate-200/70 bg-slate-50/70 p-8 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-violet-600 shadow-sm">
                  <LogIn className="h-7 w-7" />
                </div>
                <div className="mt-4 text-lg font-bold tracking-tight text-slate-900">
                  Войдите, чтобы забронировать
                </div>
                <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-slate-500">
                  Бронирование доступно после входа в аккаунт — так мы сможем связаться с вами и
                  подтвердить визит.
                </p>
                <Link
                  to={`/my-places?redirect=${encodeURIComponent(location.pathname)}`}
                  className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/15 transition hover:bg-slate-800"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Войти</span>
                </Link>
              </div>
            ) : !user.email_verified ? (
              <div className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800">
                <MailWarning className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div>
                  <div className="font-semibold">Подтвердите почту</div>
                  <div className="mt-1 leading-relaxed">
                    Чтобы бронировать места, подтвердите email. Письмо со ссылкой можно отправить
                    повторно кнопкой в баннере вверху страницы.
                  </div>
                </div>
              </div>
            ) : (
              <>
                {successBooking && (
              <div className="mt-6 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-800">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <div>
                  <div className="font-semibold">Бронирование подтверждено!</div>
                  <div className="mt-1 text-sm text-emerald-700">
                    {successBooking.guest_name}, ждём вас{' '}
                    <strong>{successBooking.booking_date}</strong> с{' '}
                    <strong>{successBooking.start_time}</strong> до{' '}
                    <strong>{successBooking.end_time}</strong>.
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm font-medium text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleBook} className="mt-7 space-y-7">
              <div>
                <label className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                  <Calendar className="h-4 w-4 text-violet-600" />
                  <span>Дата визита</span>
                </label>
                <input
                  type="date"
                  required
                  min={todayStr()}
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10 sm:max-w-xs"
                />
              </div>

              {/* Визуальная карта занятости: клик по свободному интервалу выбирает время */}
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-700">
                    Свободное время на {selectedDate}
                  </span>
                  <div className="flex items-center gap-3 text-xs font-medium text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-emerald-100 ring-1 ring-emerald-400" />
                      Свободно
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-rose-100 ring-1 ring-rose-400" />
                      Занято
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-gradient-to-r from-violet-600 to-fuchsia-500" />
                      Ваш выбор
                    </span>
                  </div>
                </div>

                {loadingSlots ? (
                  <div className="text-sm text-slate-400">Обновление расписания...</div>
                ) : (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                    {timelineSegments.map((seg) => {
                      const selected = startTime === seg.start && endTime === seg.end;
                      return (
                        <button
                          key={seg.start}
                          type="button"
                          disabled={seg.isBusy}
                          onClick={() => handleSegmentClick(seg)}
                          className={`rounded-xl border px-2 py-2.5 text-center text-xs font-semibold tabular-nums transition ${
                            seg.isBusy
                              ? 'cursor-not-allowed border-rose-100 bg-rose-50/70 text-rose-400 line-through'
                              : selected
                                ? 'border-transparent bg-gradient-to-r from-violet-600 to-fuchsia-500 text-white shadow-lg shadow-violet-600/25'
                                : 'border-emerald-200 bg-emerald-50/60 text-emerald-800 hover:-translate-y-0.5 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-800 hover:shadow-md'
                          }`}
                        >
                          <span>{seg.start}–{seg.end}</span>
                          {capacity > 1 && !seg.isBusy && (
                            <span
                              className={`mt-0.5 block text-[10px] font-semibold ${
                                selected ? 'text-violet-100' : 'text-emerald-600'
                              }`}
                            >
                              свободно: {seg.remaining}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Выбранный интервал */}
              {startTime && endTime && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-violet-200 bg-violet-50 px-5 py-4 text-sm text-violet-800">
                  <span>
                    Выбрано время:{' '}
                    <strong className="font-bold tabular-nums">
                      {startTime} – {endTime}
                    </strong>{' '}
                    на <strong>{selectedDate}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setStartTime('');
                      setEndTime('');
                    }}
                    className="font-semibold underline decoration-violet-300 underline-offset-2 transition hover:decoration-violet-600"
                  >
                    Сбросить
                  </button>
                </div>
              )}

              {/* Контакты гостя */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                    <User className="h-4 w-4 text-slate-400" />
                    <span>Ваше имя *</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Мария Иванова"
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10"
                  />
                </div>

                <div>
                  <label className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                    <Phone className="h-4 w-4 text-slate-400" />
                    <span>Телефон или @Telegram *</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={guestContact}
                    onChange={(e) => setGuestContact(e.target.value)}
                    placeholder="+7 999 123-45-67 или @maria"
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || !isRangeValidAndFree}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-slate-900/15 transition hover:bg-slate-800 hover:shadow-xl hover:shadow-slate-900/20 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Забронировать</span>
              </button>
            </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
