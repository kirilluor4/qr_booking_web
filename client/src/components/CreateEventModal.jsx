// Форма мероприятия для афиши: название, описание, возраст, цена или «Бесплатно»,
// адрес, фото, дата и время. Добавляет мероприятие через POST /api/events.
import React, { useState } from 'react';
import { X, Upload, Loader2, Ticket, MapPin, Wallet, Calendar, PartyPopper } from 'lucide-react';
import { apiRequest } from '../api';

const AGE_RATINGS = ['0+', '6+', '12+', '14+', '16+', '18+'];

export default function CreateEventModal({ onClose, onCreated }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [ageRating, setAgeRating] = useState('0+');
  const [isFree, setIsFree] = useState(false);
  const [price, setPrice] = useState('');
  const [address, setAddress] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventTime, setEventTime] = useState('');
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

  function validate() {
    if (!title.trim()) return 'Укажите название мероприятия';
    if (!address.trim()) return 'Укажите адрес проведения';
    if (!isFree && String(price).trim() === '') return 'Укажите цену или отметьте «Бесплатно»';
    if (!isFree && Number(String(price).replace(',', '.')) < 0) {
      return 'Цена не может быть отрицательной';
    }
    if (eventDate && eventDate < new Date().toISOString().slice(0, 10)) {
      return 'Дата мероприятия уже прошла';
    }
    return '';
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('age_rating', ageRating);
      formData.append('is_free', String(isFree));
      if (!isFree) formData.append('price', String(price).replace(',', '.'));
      formData.append('address', address.trim());
      if (eventDate) formData.append('event_date', eventDate);
      if (eventTime) formData.append('event_time', eventTime);
      if (imageFile) formData.append('image', imageFile);

      const data = await apiRequest('/events', {
        method: 'POST',
        body: formData,
      });

      onCreated(data.event);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-deep/65 p-4 backdrop-blur-sm">
      <div className="panel max-h-[90vh] w-full max-w-lg overflow-y-auto p-6 sm:p-8">
        <div className="mb-6 flex items-start justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#d9a37a]">
              Афиша
            </span>
            <h2 className="mt-1 flex items-center gap-2 text-2xl font-semibold tracking-tight text-ink">
              <PartyPopper className="h-5 w-5 text-[#d9a37a]" />
              <span>Новое мероприятие</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-faint/50 transition hover:bg-card/10 hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && <div className="alert-error mb-5">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="label">Название мероприятия *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Например: Концерт кавер-группы «Волна»"
              className="field"
            />
          </div>

          <div>
            <label className="label">Описание</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Расскажите гостям, что их ждёт..."
              className="field resize-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label flex items-center gap-1.5">
                <Ticket className="h-4 w-4 text-faint/40" />
                <span>Возрастное ограничение</span>
              </label>
              <select
                value={ageRating}
                onChange={(e) => setAgeRating(e.target.value)}
                className="field"
              >
                {AGE_RATINGS.map((age) => (
                  <option key={age} value={age} className="bg-sunken">
                    {age}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label flex items-center gap-1.5">
                <Wallet className="h-4 w-4 text-faint/40" />
                <span>Цена</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  inputMode="decimal"
                  disabled={isFree}
                  value={isFree ? '' : price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder={isFree ? 'Бесплатно' : 'Например: 500'}
                  className="field disabled:cursor-not-allowed disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => setIsFree((v) => !v)}
                  className={`shrink-0 rounded-xl border px-3.5 py-3 text-xs font-semibold transition ${
                    isFree
                      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                      : 'border-line/15 bg-card/[0.04] text-faint/60 hover:border-emerald-400/40'
                  }`}
                >
                  Бесплатно
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="label flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-faint/40" />
              <span>Адрес *</span>
            </label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Город, улица, дом — или название площадки"
              className="field"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-faint/40" />
                <span>Дата</span>
              </label>
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="field !py-2.5"
              />
            </div>
            <div>
              <label className="label flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-faint/40" />
                <span>Время</span>
              </label>
              <input
                type="time"
                value={eventTime}
                onChange={(e) => setEventTime(e.target.value)}
                className="field !py-2.5"
              />
            </div>
          </div>

          <div>
            <label className="label">Фото мероприятия</label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-line/15 bg-card/[0.03] p-5 text-center transition hover:border-[#d9a37a]/50 hover:bg-[#d9a37a]/5">
              {previewUrl ? (
                <div className="flex h-44 w-full items-center justify-center overflow-hidden rounded-xl bg-deep/25 p-1.5">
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
                  <span className="text-sm font-semibold text-ink">Нажмите для выбора фото</span>
                  <span className="mt-1 text-xs text-faint/45">PNG, JPG, WEBP до 5 МБ</span>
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

          <div className="divider flex items-center justify-end gap-3 pt-5">
            <button type="button" onClick={onClose} className="btn-outline">
              Отмена
            </button>
            <button type="submit" disabled={loading} className="btn-bronze">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Опубликовать в афише</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}