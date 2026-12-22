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
  Clapperboard,
  BookOpen,
  Ticket,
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

// Время уже прошло: прошедшая дата или время на сегодня <= текущего
function isPastSlot(dateStr, timeStr) {
  const now = new Date();
  const today = todayStr();
  if (dateStr < today) return true;
  if (dateStr > today) return false;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  return toMin(timeStr) <= nowMinutes;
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

  // Тик каждые 30 секунд, чтобы прошедшие интервалы блокировались без перезагрузки
  const [nowTick, setNowTick] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  // Сегменты шкалы (по шагу 30 мин). Занятость места больше не блокирует бронь —
  // ограничение действует на человека: не более двух активных броней.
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
      const past = isPastSlot(selectedDate, s);
      segments.push({ start: s, end: e, taken, past });
    }
    return segments;
    // nowTick нужен для пересчёта прошедших интервалов
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place, bookedSlots, selectedDate, nowTick]);

  const isRangeValidAndFree = useMemo(() => {
    if (!startTime || !endTime) return false;
    if (toMin(startTime) >= toMin(endTime)) return false;
    return !isPastSlot(selectedDate, startTime);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startTime, endTime, selectedDate, nowTick]);

  // Афиша кино: один фильм в день, сеансы, озвучка и субтитры
  const isCinema = place?.template === 'cinema';
  const cinemaFilms = isCinema && Array.isArray(place.meta?.films) ? place.meta.films : [];
  const [selectedTime, setSelectedTime] = useState('');
  const [guestsCount, setGuestsCount] = useState(1);

  // При смене даты сбрасываем выбранный сеанс
  useEffect(() => {
    setSelectedTime('');
  }, [selectedDate]);

  // На сеанс ограничений по количеству мест нет, но прошедшее время недоступно
  const isCinemaValid = useMemo(
    () => Boolean(selectedTime) && !isPastSlot(selectedDate, selectedTime),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedTime, selectedDate, nowTick]
  );

  // Клик по свободному интервалу выбирает его как бронь (один интервал)
  function handleSegmentClick(seg) {
    if (seg.past) return;
    setStartTime(seg.start);
    setEndTime(seg.end);
    setError('');
  }

  async function handleBook(e) {
    e.preventDefault();
    setError('');
    setSuccessBooking(null);

    if (isPastSlot(selectedDate, isCinema ? selectedTime : startTime)) {
      setError('Нельзя забронировать прошедшее время — выберите более поздний интервал.');
      return;
    }

    const valid = isCinema ? isCinemaValid : isRangeValidAndFree;
    if (!valid) {
      setError(
        isCinema
          ? 'Выберите сеанс из афиши.'
          : 'Выберите корректный интервал времени.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiRequest('/bookings', {
        method: 'POST',
        body: JSON.stringify(
          isCinema
            ? {
                place_id: place.id,
                guest_name: guestName,
                guest_contact: guestContact,
                booking_date: selectedDate,
                start_time: selectedTime,
                end_time: selectedTime,
                guests_count: guestsCount,
              }
            : {
                place_id: place.id,
                guest_name: guestName,
                guest_contact: guestContact,
                booking_date: selectedDate,
                start_time: startTime,
                end_time: endTime,
              }
        ),
      });
      setSuccessBooking(data.booking);
      setBookedSlots((prev) => [...prev, data.booking]);
      setStartTime('');
      setEndTime('');
      setGuestName('');
      setGuestContact('');
      setSelectedTime('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loadingPlace) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center gap-2 text-sm font-medium text-faint/55">
        <Loader2 className="h-5 w-5 animate-spin text-[#d9a37a]" />
        <span>Загрузка пространства...</span>
      </div>
    );
  }

  if (!place) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-400/25 bg-rose-500/10">
          <AlertCircle className="h-7 w-7 text-rose-300" />
        </div>
        <h1 className="mt-5 text-2xl font-bold tracking-tight text-ink">Место не найдено</h1>
        <p className="mt-2 text-sm text-faint/50">{error || 'Проверьте ссылку или QR-код.'}</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
      <div className="panel overflow-hidden">
        {place.image_url && (
          <div className="w-full bg-deep/25">
            <img
              src={resolveImageUrl(place.image_url)}
              alt={place.title}
              className="block w-full object-contain"
            />
          </div>
        )}

        <div className="p-6 sm:p-10">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="chip-bronze mb-3">
                <Clock className="h-3.5 w-3.5" />
                {place.open_time} — {place.close_time}
              </span>
              <h1 className="text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
                {place.title}
              </h1>
            </div>
          </div>

          {place.description && (
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-faint/65">
              {place.description}
            </p>
          )}

          {/* Афиша кино: один фильм в день, сеансы, озвучка и субтитры */}
          {isCinema && cinemaFilms.length > 0 && (
            <div className="panel-soft mt-6 p-5">
              <div className="mb-3 flex items-center gap-2">
                <Clapperboard className="h-4 w-4 text-[#d9a37a]" />
                <span className="text-sm font-bold uppercase tracking-[0.16em] text-ink">
                  Афиша
                </span>
              </div>
              {cinemaFilms.map((film, i) => (
                <div key={i} className="rounded-xl border border-line/10 bg-deep/20 p-4">
                  <div className="flex items-center gap-2 text-base font-semibold text-ink">
                    <Ticket className="h-4 w-4 shrink-0 text-[#d9a37a]" />
                    <span>{film.title}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5 pl-6">
                    {film.voice && (
                      <span className="chip-bronze !px-2.5 !py-0.5">
                        Озвучка: {film.voice}
                      </span>
                    )}
                    {film.subtitles && (
                      <span className="chip-bronze !px-2.5 !py-0.5">
                        Субтитры: {film.subtitles}
                      </span>
                    )}
                  </div>
                  {Array.isArray(film.times) && film.times.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5 pl-6">
                      {film.times.map((t, j) => (
                        <span key={j} className="chip-bronze !px-2.5 !py-0.5 tabular-nums">
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              <p className="mt-3 pl-1 text-xs leading-relaxed text-faint/45">
                На сеанс ограничений по количеству мест нет — отметьте, что придёте, и укажите
                количество гостей ниже.
              </p>
            </div>
          )}

          {(place.template === 'kids_room' || place.template === 'aquapark') && place.meta?.rules && (
            <div className="panel-soft mt-6 p-5">
              <div className="mb-2 flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[#d9a37a]" />
                <span className="text-sm font-bold uppercase tracking-[0.16em] text-ink">
                  Правила посещения
                </span>
              </div>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-faint/70">
                {place.meta.rules}
              </p>
            </div>
          )}

          {/* Интерактивный модуль бронирования */}
          <div className="divider mt-10 pt-9">
            <h2 className="text-xl font-bold tracking-tight text-ink">
              {isCinema ? 'Отметить визит' : 'Забронировать время'}
            </h2>
            <p className="mt-1 text-sm text-faint/50">
              {isCinema
                ? 'Посмотрите афишу, выберите дату и сеанс и отметьте, что придёте.'
                : 'Выберите дату и свободный интервал — подтверждение мгновенное.'}
            </p>
            <span className="chip-muted mt-3">
              Можно иметь не более двух активных броней одновременно
            </span>

            {!user ? (
              <div className="panel-soft mt-6 p-8 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#d9a37a]/15 text-[#e3b58e]">
                  <LogIn className="h-7 w-7" />
                </div>
                <div className="mt-4 text-lg font-bold tracking-tight text-ink">
                  Войдите, чтобы забронировать
                </div>
                <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-faint/55">
                  Бронирование доступно после входа в аккаунт — так мы сможем связаться с вами и
                  подтвердить визит.
                </p>
                <Link
                  to={`/my-places?redirect=${encodeURIComponent(location.pathname)}`}
                  className="btn-bronze mt-6"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Войти</span>
                </Link>
              </div>
            ) : !user.email_verified ? (
              <div className="alert-warn mt-6">
                <MailWarning className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
                <div>
                  <div className="font-semibold">Подтвердите почту</div>
                  <div className="mt-1 leading-relaxed text-amber-100/75">
                    Чтобы бронировать места, подтвердите email. Письмо со ссылкой можно отправить
                    повторно кнопкой в баннере вверху страницы.
                  </div>
                </div>
              </div>
            ) : (
              <>
                {successBooking && (
                  <div className="alert-success mt-6">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
                    <div>
                      <div className="font-semibold text-ink">
                        {isCinema ? 'Отметка о посещении принята!' : 'Бронирование подтверждено!'}
                      </div>
                      <div className="mt-1 text-sm text-faint/75">
                        {successBooking.guest_name}, ждём вас{' '}
                        <strong>{successBooking.booking_date}</strong>{' '}
                        {isCinema ? (
                          <>
                            на сеанс в <strong>{successBooking.start_time}</strong>, гостей:{' '}
                            <strong>{successBooking.guests_count || 1}</strong>.
                          </>
                        ) : (
                          <>
                            с <strong>{successBooking.start_time}</strong> до{' '}
                            <strong>{successBooking.end_time}</strong>.
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {error && (
                  <div className="alert-error mt-6">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleBook} className="mt-7 space-y-7">
                  <div>
                    <label className="label flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-[#d9a37a]" />
                      <span>Дата визита</span>
                    </label>
                    <input
                      type="date"
                      required
                      min={todayStr()}
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="field sm:max-w-xs"
                    />
                  </div>

                  {/* Кино: выбор сеанса из афиши и количество гостей */}
                  {isCinema ? (
                    <>
                      <div>
                        <span className="label flex items-center gap-1.5">
                          <Ticket className="h-4 w-4 text-[#d9a37a]" />
                          <span>Сеанс на {selectedDate}</span>
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {cinemaFilms.flatMap((film) =>
                            (film.times || []).map((t) => {
                              const past = isPastSlot(selectedDate, t);
                              return (
                                <button
                                  key={`${film.title}-${t}`}
                                  type="button"
                                  disabled={past}
                                  title={past ? 'Сеанс уже прошёл' : undefined}
                                  onClick={() => {
                                    if (past) return;
                                    setSelectedTime(t);
                                    setError('');
                                  }}
                                  className={`rounded-xl border px-4 py-2.5 text-sm font-semibold tabular-nums transition ${
                                    past
                                      ? 'cursor-not-allowed border-line/10 bg-card/[0.03] text-faint/30 line-through'
                                      : selectedTime === t
                                        ? 'bronze border-transparent text-[#24130a] shadow-[0_14px_28px_-14px_rgba(217,163,122,0.75)]'
                                        : 'border-line/15 bg-card/[0.05] text-faint hover:-translate-y-0.5 hover:border-[#d9a37a]/60 hover:text-[#f6dcc4]'
                                  }`}
                                >
                                  {t}
                                </button>
                              );
                            })
                          )}
                        </div>
                        {cinemaFilms.every((f) => !Array.isArray(f.times) || f.times.length === 0) && (
                          <p className="mt-2 text-xs text-faint/45">
                            На выбранную дату сеансы не запланированы.
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="label flex items-center gap-1.5">
                          <User className="h-4 w-4 text-faint/40" />
                          <span>Количество гостей</span>
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="20"
                          value={guestsCount}
                          onChange={(e) => setGuestsCount(e.target.value)}
                          className="field !w-32"
                        />
                      </div>
                    </>
                  ) : (
                  <>
                  {/* Визуальная карта занятости: клик по свободному интервалу выбирает время */}
                  <div>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-ink/80">
                        Свободное время на {selectedDate}
                      </span>
                      <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-faint/50">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400/25 ring-1 ring-emerald-300/70" />
                          Свободно
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-sm bg-amber-400/25 ring-1 ring-amber-300/70" />
                          Есть брони
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-sm bg-rose-400/20 ring-1 ring-rose-300/60" />
                          Прошло
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="bronze h-2.5 w-2.5 rounded-sm" />
                          Ваш выбор
                        </span>
                      </div>
                    </div>

                    {loadingSlots ? (
                      <div className="text-sm text-faint/40">Обновление расписания...</div>
                    ) : (
                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                        {timelineSegments.map((seg) => {
                          const selected = startTime === seg.start && endTime === seg.end;
                          return (
                            <button
                              key={seg.start}
                              type="button"
                              disabled={seg.past}
                              title={seg.past ? 'Это время уже прошло' : undefined}
                              onClick={() => handleSegmentClick(seg)}
                              className={`rounded-xl border px-2 py-2.5 text-center text-xs font-semibold tabular-nums transition ${
                                seg.past
                                  ? 'cursor-not-allowed border-rose-400/15 bg-rose-500/[0.06] text-rose-300/40 line-through'
                                  : selected
                                    ? 'bronze border-transparent text-[#24130a] shadow-[0_14px_28px_-14px_rgba(217,163,122,0.75)]'
                                    : seg.taken > 0
                                      ? 'border-amber-400/30 bg-amber-400/10 text-faint hover:-translate-y-0.5 hover:border-[#d9a37a]/60 hover:bg-[#d9a37a]/15 hover:text-[#f6dcc4]'
                                      : 'border-emerald-400/25 bg-emerald-400/10 text-faint hover:-translate-y-0.5 hover:border-[#d9a37a]/60 hover:bg-[#d9a37a]/15 hover:text-[#f6dcc4]'
                              }`}
                            >
                              <span>{seg.start}–{seg.end}</span>
                              {seg.past ? (
                                <span className="mt-0.5 block text-[10px] font-semibold opacity-70">
                                  прошло
                                </span>
                              ) : (
                                seg.taken > 0 && (
                                  <span
                                    className={`mt-0.5 block text-[10px] font-semibold ${
                                      selected ? 'text-[#24130a]/70' : 'text-faint/60'
                                    }`}
                                  >
                                    брони: {seg.taken}
                                  </span>
                                )
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Выбранный интервал */}
                  {startTime && endTime && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#d9a37a]/35 bg-[#d9a37a]/10 px-5 py-4 text-sm text-[#f3d3b3]">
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
                        className="font-semibold underline decoration-[#d9a37a]/40 underline-offset-2 transition hover:decoration-[#d9a37a]"
                      >
                        Сбросить
                      </button>
                    </div>
                  )}
                  </>
                  )}

                  {/* Контакты гостя */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="label flex items-center gap-1.5">
                        <User className="h-4 w-4 text-faint/40" />
                        <span>Ваше имя *</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        placeholder="Мария Иванова"
                        className="field"
                      />
                    </div>

                    <div>
                      <label className="label flex items-center gap-1.5">
                        <Phone className="h-4 w-4 text-faint/40" />
                        <span>Телефон или @Telegram *</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={guestContact}
                        onChange={(e) => setGuestContact(e.target.value)}
                        placeholder="+7 999 123-45-67 или @maria"
                        className="field"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || (isCinema ? !isCinemaValid : !isRangeValidAndFree)}
                    className="btn-bronze w-full !py-3.5"
                  >
                    {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>{isCinema ? 'Я приду' : 'Забронировать'}</span>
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
