// Карточка места в кабинете владельца: инфо, список броней, QR-код и действия (удаление, отмена).
import React, { useRef, useState } from 'react';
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
} from 'lucide-react';
import { PUBLIC_BASE_URL, resolveImageUrl } from '../api';

// Подписи шаблонов места для карточки владельца
const TEMPLATE_LABELS = {
  standard: null,
  cinema: 'Кино',
  kids_room: 'Детская комната',
  aquapark: 'Аквапарк',
};

export default function PlaceCardOwner({ place, onDeletePlace, onCancelBooking }) {
  const qrCanvasRef = useRef(null);
  const [copied, setCopied] = useState(false);

  const publicUrl = `${PUBLIC_BASE_URL}/place/${place.id}`;
  const activeBookings = (place.bookings || []).filter((b) => b.status === 'confirmed');
  const allBookings = place.bookings || [];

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
    <div className="panel !rounded-[1.75rem] p-5 transition-shadow hover:shadow-[0_30px_60px_-30px_rgba(0,0,0,0.7)] sm:p-7">
      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12">
        {/* Информация о месте */}
        <div className="space-y-5 lg:col-span-7">
          <div className="flex flex-col gap-5 sm:flex-row">
            {place.image_url ? (
              <div className="w-full overflow-hidden rounded-2xl bg-deep/25 sm:w-44">
                <img
                  src={resolveImageUrl(place.image_url)}
                  alt={place.title}
                  className="block w-full object-contain"
                />
              </div>
            ) : (
              <div className="flex h-32 w-full items-center justify-center rounded-2xl bg-deep/20 text-xs font-semibold uppercase tracking-[0.2em] text-faint/30 sm:w-44">
                Без фото
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xl font-bold tracking-tight text-ink">{place.title}</h3>
                {TEMPLATE_LABELS[place.template] && (
                  <span className="chip-bronze">
                    {TEMPLATE_LABELS[place.template]}
                  </span>
                )}
                <span className="chip-success">
                  Активных броней: {activeBookings.length}
                </span>
              </div>

              {place.description && (
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-faint/60">
                  {place.description}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-faint/55">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-[#d9a37a]" />
                  {place.open_time} — {place.close_time}
                </span>
                <a
                  href={`/place/${place.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="link-copper inline-flex items-center gap-1 font-semibold"
                >
                  <span>Открыть страницу гостя</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* Список броней */}
          <div className="divider pt-5">
            <h4 className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-faint/50">
              <Calendar className="h-3.5 w-3.5 text-[#d9a37a]" />
              <span>Заявки на бронирование ({allBookings.length})</span>
            </h4>

            {allBookings.length === 0 ? (
              <p className="rounded-2xl bg-card/[0.04] px-4 py-4 text-sm leading-relaxed text-faint/50">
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
                          ? 'border-line/5 bg-card/[0.02] text-faint/35'
                          : 'border-line/10 bg-sunken text-ink'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`font-semibold ${isCancelled ? 'line-through' : ''}`}>
                            {b.guest_name}
                          </span>
                          <span className="text-xs text-faint/45">({b.guest_contact})</span>
                          {isCancelled && (
                            <span className="rounded-md bg-card/10 px-1.5 py-0.5 text-[11px] font-semibold text-faint/60">
                              Отменена
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-faint/50">
                          Дата: <strong className="font-semibold text-faint/85">{b.booking_date}</strong> ·
                          Время:{' '}
                          <strong className="font-semibold tabular-nums text-faint/85">
                            {b.start_time} – {b.end_time}
                          </strong>
                          {b.guests_count > 1 && (
                            <>
                              {' · '}Гостей:{' '}
                              <strong className="font-semibold text-faint/85">
                                {b.guests_count}
                              </strong>
                            </>
                          )}
                        </div>
                      </div>

                      {!isCancelled && (
                        <button
                          type="button"
                          onClick={() => onCancelBooking(b.id)}
                          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20 sm:self-center"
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
        <div className="panel-soft flex flex-col items-center justify-between p-5 text-center lg:col-span-5">
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-faint/50">
            QR-код для гостей
          </div>

          <div ref={qrCanvasRef} className="my-4 rounded-2xl bg-white p-3.5 shadow-xl shadow-black/40">
            <QRCodeCanvas value={publicUrl} size={156} level="M" />
          </div>

          <div className="w-full space-y-2.5">
            <div className="truncate rounded-xl border border-line/10 bg-deep/20 px-3 py-2 text-xs font-medium text-faint/65">
              {publicUrl}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopyLink}
                className="btn-outline !rounded-xl !px-3 !py-2.5 !text-xs"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-300" />
                    <span className="text-emerald-200">Скопировано</span>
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
                className="btn-bronze !rounded-xl !px-3 !py-2.5 !text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Скачать PNG</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => onDeletePlace(place.id)}
              className="mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/10"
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
