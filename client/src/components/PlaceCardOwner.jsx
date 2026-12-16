// Карточка места в кабинете владельца: инфо, список броней, QR-код и действия (удаление, отмена).
import React, { useEffect, useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import {
  Copy,
  Check,
  Download,
  Clock,
  Calendar,
  ExternalLink,
  Trash2,
  XCircle,
  Users,
  Loader2,
} from 'lucide-react';
import { PUBLIC_BASE_URL, resolveImageUrl } from '../api';

export default function PlaceCardOwner({ place, onDeletePlace, onCancelBooking, onSaveSettings }) {
  const qrCanvasRef = useRef(null);
  const [copied, setCopied] = useState(false);

  const [allowMultiple, setAllowMultiple] = useState(Boolean(place.allow_multiple_bookings));
  const [maxBookings, setMaxBookings] = useState(
    String(place.max_bookings_per_slot ?? 1)
  );
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [settingsError, setSettingsError] = useState('');

  useEffect(() => {
    setAllowMultiple(Boolean(place.allow_multiple_bookings));
    setMaxBookings(String(place.max_bookings_per_slot ?? 1));
  }, [place.allow_multiple_bookings, place.max_bookings_per_slot]);

  const publicUrl = `${PUBLIC_BASE_URL}/place/${place.id}`;
  const activeBookings = (place.bookings || []).filter((b) => b.status === 'confirmed');
  const allBookings = place.bookings || [];

  async function handleSaveSettings() {
    if (!onSaveSettings) return;
    setSettingsError('');
    setSettingsSaved(false);
    setSavingSettings(true);
    try {
      const count = Math.min(100, Math.max(1, parseInt(maxBookings, 10) || 1));
      await onSaveSettings(place.id, {
        allow_multiple_bookings: allowMultiple,
        max_bookings_per_slot: allowMultiple ? count : 1,
      });
      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 2000);
    } catch (err) {
      setSettingsError(err.message);
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback
    }
  }

  function handleDownloadQr() {
    const canvas = qrCanvasRef.current?.querySelector('canvas');
    if (!canvas) return;
    const pngUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = `qr-${place.title.toLowerCase().replace(/[^a-zа-яё0-9]+/gi, '-')}.png`;
    link.click();
  }

  return (
    <div className="rounded-[1.75rem] border border-slate-200/70 bg-white p-5 shadow-sm transition-shadow hover:shadow-xl hover:shadow-slate-900/5 sm:p-7">
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
        {/* Информация о месте */}
        <div className="space-y-5 lg:col-span-7">
          <div className="flex flex-col gap-5 sm:flex-row">
            {place.image_url ? (
              <div className="flex h-32 w-full items-center justify-center overflow-hidden rounded-2xl bg-slate-100 p-1.5 sm:w-44">
                <img
                  src={resolveImageUrl(place.image_url)}
                  alt={place.title}
                  className="h-full w-full object-contain"
                />
              </div>
            ) : (
              <div className="flex h-32 w-full items-center justify-center rounded-2xl bg-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400 sm:w-44">
                Без фото
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xl font-bold tracking-tight text-slate-900">{place.title}</h3>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/10">
                  Активных броней: {activeBookings.length}
                </span>
                {allowMultiple && (
                  <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700 ring-1 ring-inset ring-violet-600/10">
                    До {Math.max(1, parseInt(maxBookings, 10) || 1)} на слот
                  </span>
                )}
              </div>

              {place.description && (
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">
                  {place.description}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-violet-600" />
                  {place.open_time} — {place.close_time}
                </span>
                <a
                  href={`/place/${place.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-violet-600 transition hover:text-violet-700 hover:underline"
                >
                  <span>Открыть страницу гостя</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* Настройки бронирования */}
          <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-violet-600 shadow-sm">
                  <Users className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    Разрешить несколько броней
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                    Если выключено — на один интервал времени может быть только одна бронь.
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={allowMultiple}
                onClick={() => {
                  setAllowMultiple((v) => !v);
                  setSettingsSaved(false);
                  setSettingsError('');
                }}
                className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                  allowMultiple ? 'bg-violet-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${
                    allowMultiple ? 'left-6' : 'left-1'
                  }`}
                />
              </button>
            </div>

            {allowMultiple && (
              <div className="mt-3">
                <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                  Количество разрешённых броней на интервал
                </label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={maxBookings}
                  onChange={(e) => {
                    setMaxBookings(e.target.value);
                    setSettingsSaved(false);
                    setSettingsError('');
                  }}
                  className="w-32 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10"
                />
              </div>
            )}

            <div className="mt-3 flex items-center gap-3">
              <button
                type="button"
                onClick={handleSaveSettings}
                disabled={savingSettings || !onSaveSettings}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-slate-900/10 transition hover:bg-slate-800 disabled:opacity-60"
              >
                {savingSettings ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Check className="h-3.5 w-3.5" />
                )}
                <span>Сохранить</span>
              </button>
              {settingsSaved && (
                <span className="text-xs font-semibold text-emerald-600">Настройки сохранены</span>
              )}
              {settingsError && (
                <span className="text-xs font-semibold text-rose-600">{settingsError}</span>
              )}
            </div>
          </div>

          {/* Список броней */}
          <div className="border-t border-slate-100 pt-5">
            <h4 className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-slate-500">
              <Calendar className="h-3.5 w-3.5 text-violet-500" />
              <span>Заявки на бронирование ({allBookings.length})</span>
            </h4>

            {allBookings.length === 0 ? (
              <p className="rounded-2xl bg-slate-50 px-4 py-4 text-sm leading-relaxed text-slate-500">
                Пока нет бронирований. Разместите QR-код на месте, чтобы гости могли записаться.
              </p>
            ) : (
              <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                {allBookings.map((b) => {
                  const isCancelled = b.status === 'cancelled';
                  return (
                    <div
                      key={b.id}
                      className={`flex flex-col justify-between gap-3 rounded-2xl border px-4 py-3 text-sm sm:flex-row sm:items-center ${
                        isCancelled
                          ? 'border-slate-100 bg-slate-50/70 text-slate-400'
                          : 'border-slate-200/80 bg-white text-slate-800 shadow-sm'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`font-semibold ${isCancelled ? 'line-through' : ''}`}>
                            {b.guest_name}
                          </span>
                          <span className="text-xs text-slate-500">({b.guest_contact})</span>
                          {isCancelled && (
                            <span className="rounded-md bg-slate-200/80 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">
                              Отменена
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500">
                          Дата: <strong className="font-semibold text-slate-700">{b.booking_date}</strong> ·
                          Время:{' '}
                          <strong className="font-semibold tabular-nums text-slate-700">
                            {b.start_time} – {b.end_time}
                          </strong>
                        </div>
                      </div>

                      {!isCancelled && (
                        <button
                          type="button"
                          onClick={() => onCancelBooking(b.id)}
                          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 sm:self-center"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>Отменить</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Блок QR-кода */}
        <div className="flex flex-col items-center justify-between rounded-2xl border border-slate-200/70 bg-slate-50/70 p-5 text-center lg:col-span-5">
          <div className="text-xs font-semibold uppercase tracking-widest text-slate-500">
            QR-код для гостей
          </div>

          <div ref={qrCanvasRef} className="my-4 rounded-2xl bg-white p-3.5 shadow-md shadow-slate-900/5">
            <QRCodeCanvas value={publicUrl} size={156} level="M" />
          </div>

          <div className="w-full space-y-2.5">
            <div className="truncate rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600">
              {publicUrl}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Скопировано</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Копировать</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadQr}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-semibold text-white shadow-md shadow-slate-900/10 transition hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Скачать PNG</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => onDeletePlace(place.id)}
              className="mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Удалить место</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
