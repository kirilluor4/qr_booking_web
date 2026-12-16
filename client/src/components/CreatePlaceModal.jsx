// Модальное окно создания нового места: название, описание, фото, часы работы и шаг времени.
import React, { useState } from 'react';
import { X, Upload, Clock, Loader2, Users } from 'lucide-react';
import { apiRequest } from '../api';

export default function CreatePlaceModal({ onClose, onCreated }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [openTime, setOpenTime] = useState('09:00');
  const [closeTime, setCloseTime] = useState('22:00');
  const [slotDuration, setSlotDuration] = useState('30');
  const [allowMultiple, setAllowMultiple] = useState(false);
  const [maxBookings, setMaxBookings] = useState('2');
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('open_time', openTime);
      formData.append('close_time', closeTime);
      formData.append('slot_duration_minutes', slotDuration);
      formData.append('allow_multiple_bookings', String(allowMultiple));
      formData.append('max_bookings_per_slot', String(allowMultiple ? maxBookings : 1));
      if (imageFile) {
        formData.append('image', imageFile);
      }

      const data = await apiRequest('/places', {
        method: 'POST',
        body: formData,
      });

      onCreated(data.place);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
      <div className="panel max-h-[90vh] w-full max-w-lg overflow-y-auto p-6 sm:p-8">
        <div className="mb-6 flex items-start justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#d9a37a]">
              Новое пространство
            </span>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-emerald-50">
              Создание места
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-emerald-100/50 transition hover:bg-white/10 hover:text-emerald-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && <div className="alert-error mb-5">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="label">
              Название места *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Переговорная «Альфа» или Столик у окна №4"
              className="field"
            />
          </div>

          <div>
            <label className="label">
              Описание
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Вместимость до 6 человек, проектор, флипчарт, быстрый Wi-Fi..."
              className="field resize-none"
            />
          </div>

          <div>
            <label className="label">
              Фотография места
            </label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-white/15 bg-white/[0.03] p-5 text-center transition hover:border-[#d9a37a]/50 hover:bg-[#d9a37a]/5">
              {previewUrl ? (
                <div className="flex h-44 w-full items-center justify-center overflow-hidden rounded-xl bg-black/25 p-1.5">
                  <img
                    src={previewUrl}
                    alt="Предпросмотр"
                    className="h-full w-full object-contain"
                  />
                </div>
              ) : (
                <>
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#d9a37a]/15 text-[#e3b58e]">
                    <Upload className="h-5 w-5" />
                  </div>
                  <span className="text-sm font-semibold text-emerald-50">
                    Нажмите для выбора фото
                  </span>
                  <span className="mt-1 text-xs text-emerald-100/45">PNG, JPG, WEBP до 5 МБ</span>
                </>
              )}
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-emerald-100/40" />
                <span>Работает с</span>
              </label>
              <input
                type="time"
                required
                value={openTime}
                onChange={(e) => setOpenTime(e.target.value)}
                className="field !py-2.5"
              />
            </div>

            <div>
              <label className="label flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-emerald-100/40" />
                <span>Работает до</span>
              </label>
              <input
                type="time"
                required
                value={closeTime}
                onChange={(e) => setCloseTime(e.target.value)}
                className="field !py-2.5"
              />
            </div>
          </div>

          <div>
            <label className="label">
              Шаг выбора времени для гостей
            </label>
            <select
              value={slotDuration}
              onChange={(e) => setSlotDuration(e.target.value)}
              className="field"
            >
              <option value="15" className="bg-[#0b2a21]">15 минут</option>
              <option value="30" className="bg-[#0b2a21]">30 минут</option>
              <option value="60" className="bg-[#0b2a21]">1 час (60 минут)</option>
              <option value="0" className="bg-[#0b2a21]">Свободный выбор интервала (шаг 15 мин)</option>
            </select>
          </div>

          <div className="panel-soft p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#d9a37a]/15 text-[#e3b58e]">
                  <Users className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-sm font-semibold text-emerald-50">
                    Разрешить несколько броней
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-emerald-100/50">
                    Несколько гостей смогут забронировать один интервал времени.
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={allowMultiple}
                onClick={() => setAllowMultiple((v) => !v)}
                className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                  allowMultiple ? 'bronze' : 'bg-white/15'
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
                <label className="label !text-xs">
                  Количество разрешённых броней на интервал
                </label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={maxBookings}
                  onChange={(e) => setMaxBookings(e.target.value)}
                  className="field !w-32 !py-2"
                />
              </div>
            )}
          </div>

          <div className="divider flex items-center justify-end gap-3 pt-5">
            <button
              type="button"
              onClick={onClose}
              className="btn-outline"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={loading}
              className="btn-bronze"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Сохранить и создать QR</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
