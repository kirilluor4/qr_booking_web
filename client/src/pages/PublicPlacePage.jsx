import React, { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Clock,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Loader2,
  User,
  Phone,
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

export default function PublicPlacePage() {
  const { id } = useParams();
  const [place, setPlace] = useState(null);
  const [bookedSlots, setBookedSlots] = useState([]);
  const [selectedDate, setSelectedDate] = useState(todayStr());
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guestContact, setGuestContact] = useState('');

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

  // Генерация шагов времени в пределах графика места
  const timeOptions = useMemo(() => {
    if (!place) return [];
    const openM = toMin(place.open_time);
    const closeM = toMin(place.close_time);
    const step = place.slot_duration_minutes > 0 ? place.slot_duration_minutes : 15;
    const list = [];
    for (let m = openM; m <= closeM; m += step) {
      list.push(toHHMM(m));
    }
    if (list[list.length - 1] !== place.close_time && closeM > openM) {
      list.push(place.close_time);
    }
    return list;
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
      const isBusy = bookedSlots.some((b) => overlaps(s, e, b.start_time, b.end_time));
      segments.push({ start: s, end: e, isBusy });
    }
    return segments;
  }, [place, bookedSlots]);

  const isRangeValidAndFree = useMemo(() => {
    if (!startTime || !endTime) return false;
    if (toMin(startTime) >= toMin(endTime)) return false;
    return !bookedSlots.some((b) => overlaps(startTime, endTime, b.start_time, b.end_time));
  }, [startTime, endTime, bookedSlots]);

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
      <div className="flex min-h-[60vh] items-center justify-center text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-indigo-600" />
        <span>Загрузка пространства...</span>
      </div>
    );
  }

  if (!place) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
        <h1 className="mt-3 text-xl font-bold text-slate-900">Место не найдено</h1>
        <p className="mt-1 text-sm text-slate-500">{error || 'Проверьте ссылку или QR-код.'}</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {place.image_url && (
          <img
            src={resolveImageUrl(place.image_url)}
            alt={place.title}
            className="h-52 w-full object-cover sm:h-72"
          />
        )}

        <div className="p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {place.title}
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              <Clock className="h-3.5 w-3.5" />
              {place.open_time} — {place.close_time}
            </span>
          </div>

          {place.description && (
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              {place.description}
            </p>
          )}

          {/* Интерактивный модуль бронирования */}
          <div className="mt-7 border-t border-slate-100 pt-6">
            <h2 className="text-lg font-bold text-slate-900">Забронировать время</h2>

            {successBooking && (
              <div className="mt-4 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <div>
                  <div className="font-semibold">Бронирование подтверждено!</div>
                  <div className="mt-0.5 text-xs text-emerald-700">
                    {successBooking.guest_name}, ждём вас{' '}
                    <strong>{successBooking.booking_date}</strong> с{' '}
                    <strong>{successBooking.start_time}</strong> до{' '}
                    <strong>{successBooking.end_time}</strong>.
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleBook} className="mt-4 space-y-5">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700">
                  <Calendar className="h-4 w-4 text-indigo-600" />
                  <span>Дата визита</span>
                </label>
                <input
                  type="date"
                  required
                  min={todayStr()}
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 sm:max-w-xs"
                />
              </div>

              {/* Визуальная карта занятости на выбранную дату */}
              <div>
                <div className="mb-2 flex items-center justify-between text-xs font-medium text-slate-500">
                  <span>Занятость на {selectedDate}</span>
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-xs bg-emerald-100 ring-1 ring-emerald-400" />
                      Свободно
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2.5 w-2.5 rounded-xs bg-rose-100 ring-1 ring-rose-400" />
                      Занято
                    </span>
                  </div>
                </div>

                {loadingSlots ? (
                  <div className="text-xs text-slate-400">Обновление расписания...</div>
                ) : (
                  <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                    {timelineSegments.map((seg) => {
                      const selected =
                        startTime &&
                        endTime &&
                        toMin(seg.start) >= toMin(startTime) &&
                        toMin(seg.end) <= toMin(endTime);

                      return (
                        <div
                          key={seg.start}
                          className={`rounded-lg border px-2 py-1.5 text-center text-xs font-medium ${
                            seg.isBusy
                              ? 'border-rose-200 bg-rose-50 text-rose-700 line-through'
                              : selected
                                ? 'border-indigo-600 bg-indigo-600 text-white'
                                : 'border-emerald-200 bg-emerald-50/70 text-emerald-800'
                          }`}
                        >
                          {seg.start}–{seg.end}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Выбор интервала С и До */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Время «С»
                  </label>
                  <select
                    required
                    value={startTime}
                    onChange={(e) => {
                      setStartTime(e.target.value);
                      setError('');
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                  >
                    <option value="">Выберите начало</option>
                    {timeOptions.slice(0, -1).map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Время «До»
                  </label>
                  <select
                    required
                    value={endTime}
                    onChange={(e) => {
                      setEndTime(e.target.value);
                      setError('');
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                  >
                    <option value="">Выберите окончание</option>
                    {timeOptions
                      .filter((t) => (!startTime ? true : toMin(t) > toMin(startTime)))
                      .map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {startTime && endTime && !isRangeValidAndFree && (
                <p className="text-xs font-medium text-rose-600">
                  Этот интервал пересекается с существующей бронью или задан неверно.
                </p>
              )}

              {/* Контакты гостя */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700">
                    <User className="h-4 w-4 text-slate-400" />
                    <span>Ваше имя *</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Мария Иванова"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700">
                    <Phone className="h-4 w-4 text-slate-400" />
                    <span>Телефон или @Telegram *</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={guestContact}
                    onChange={(e) => setGuestContact(e.target.value)}
                    placeholder="+7 999 123-45-67 или @maria"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || !isRangeValidAndFree}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Забронировать</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
