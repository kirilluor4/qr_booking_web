// Модальное окно создания места: шаг 1 — выбор шаблона, шаг 2 — заполнение данных под шаблон.
// Шаблоны: standard (обычное место), cinema (фильмы и сеансы), kids_room (правила посещения),
// aquapark (время работы и правила посещения).
import React, { useState } from 'react';
import {
  X,
  Upload,
  Clock,
  Loader2,
  Users,
  ArrowLeft,
  MapPin,
  Clapperboard,
  Blocks,
  Waves,
  Plus,
} from 'lucide-react';
import { apiRequest } from '../api';

const TEMPLATES = [
  {
    key: 'standard',
    title: 'Обычное место',
    description: 'Переговорная, стол, зал — стандартное бронирование по времени.',
    icon: MapPin,
  },
  {
    key: 'cinema',
    title: 'Кино',
    description: 'Добавьте фильмы и время сеансов для гостей.',
    icon: Clapperboard,
  },
  {
    key: 'kids_room',
    title: 'Детская комната',
    description: 'Укажите правила посещения комнаты.',
    icon: Blocks,
  },
  {
    key: 'aquapark',
    title: 'Аквапарк',
    description: 'Время работы и правила посещения.',
    icon: Waves,
  },
];

export default function CreatePlaceModal({ onClose, onCreated }) {
  const [step, setStep] = useState('template'); // 'template' | 'form'
  const [template, setTemplate] = useState('standard');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [openTime, setOpenTime] = useState('09:00');
  const [closeTime, setCloseTime] = useState('22:00');
  const [slotDuration, setSlotDuration] = useState('30');
  const [allowMultiple, setAllowMultiple] = useState(false);
  const [maxBookings, setMaxBookings] = useState('2');
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');

  // Данные шаблонов: кино — один фильм в день, озвучка, субтитры
  const [films, setFilms] = useState([{ title: '', times: [''], voice: '', subtitles: '' }]);
  const [rules, setRules] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  function updateFilm(index, patch) {
    setFilms((prev) => prev.map((f, i) => (i === index ? { ...f, ...patch } : f)));
  }

  function updateFilmTime(filmIndex, timeIndex, value) {
    setFilms((prev) =>
      prev.map((f, i) =>
        i === filmIndex
          ? { ...f, times: f.times.map((t, j) => (j === timeIndex ? value : t)) }
          : f
      )
    );
  }

  function buildMeta() {
    if (template === 'cinema') {
      return {
        films: films
          .map((f) => ({
            title: f.title.trim(),
            times: f.times.map((t) => t.trim()).filter(Boolean),
            voice: f.voice.trim(),
            subtitles: f.subtitles.trim(),
          }))
          .filter((f) => f.title),
      };
    }
    if (template === 'kids_room' || template === 'aquapark') {
      return { rules: rules.trim() };
    }
    return {};
  }

  function validate() {
    if (!title.trim()) return 'Укажите название места';
    if (template === 'cinema') {
      const valid = films.filter((f) => f.title.trim());
      if (valid.length === 0) return 'Добавьте название фильма';
      if (valid.some((f) => f.times.every((t) => !t.trim()))) {
        return 'Укажите время хотя бы одного сеанса';
      }
    }
    if ((template === 'kids_room' || template === 'aquapark') && !rules.trim()) {
      return 'Укажите правила посещения';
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
      formData.append('title', title);
      formData.append('description', description);
      formData.append('open_time', openTime);
      formData.append('close_time', closeTime);
      formData.append('slot_duration_minutes', slotDuration);
      formData.append('allow_multiple_bookings', String(allowMultiple));
      formData.append('max_bookings_per_slot', String(allowMultiple ? maxBookings : 1));
      formData.append('template', template);
      formData.append('meta', JSON.stringify(buildMeta()));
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-deep/65 p-4 backdrop-blur-sm">
      <div className="panel max-h-[90vh] w-full max-w-lg overflow-y-auto p-6 sm:p-8">
        <div className="mb-6 flex items-start justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#d9a37a]">
              {step === 'template' ? 'Новое пространство' : 'Детали места'}
            </span>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink">
              {step === 'template' ? 'Выберите шаблон' : 'Создание места'}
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

        {step === 'template' ? (
          <div className="space-y-3">
            {TEMPLATES.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setTemplate(t.key);
                  setStep('form');
                }}
                className="panel-soft flex w-full items-center gap-4 p-4 text-left transition-all hover:-translate-y-0.5 hover:border-[#d9a37a]/40 hover:bg-[#d9a37a]/5"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#d9a37a]/15 text-[#e3b58e]">
                  <t.icon className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold text-ink">{t.title}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-faint/50">
                    {t.description}
                  </span>
                </span>
              </button>
            ))}
          </div>
        ) : (
          <>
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
                  placeholder={
                    template === 'cinema'
                      ? 'Кинозал №1'
                      : template === 'kids_room'
                        ? 'Детская комната «Радуга»'
                        : template === 'aquapark'
                          ? 'Аквапарк «Волна»'
                          : 'Переговорная «Альфа» или Столик у окна №4'
                  }
                  className="field"
                />
              </div>

              <div>
                <label className="label">
                  Описание
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Короткое описание места для гостей..."
                  className="field resize-none"
                />
              </div>

              {/* Шаблон: кино — афиша, один фильм в день, озвучка, субтитры, сеансы */}
              {template === 'cinema' && (
                <div className="panel-soft p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <Clapperboard className="h-4 w-4 text-[#d9a37a]" />
                    <span className="text-sm font-semibold text-ink">Афиша кино</span>
                  </div>
                  <p className="mb-3 text-xs leading-relaxed text-faint/45">
                    Один фильм в день. Укажите озвучку, субтитры и время сеансов — гости смогут
                    отметить визит.
                  </p>
                  <div className="space-y-4">
                    {films.map((film, fi) => (
                      <div key={fi} className="rounded-xl border border-line/10 bg-deep/20 p-3">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={film.title}
                            onChange={(e) => updateFilm(fi, { title: e.target.value })}
                            placeholder="Название фильма"
                            className="field flex-1 !py-2"
                          />
                        </div>
                        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <input
                            type="text"
                            value={film.voice}
                            onChange={(e) => updateFilm(fi, { voice: e.target.value })}
                            placeholder="Озвучка (напр.: русская дублированная)"
                            className="field !py-2 !text-xs"
                          />
                          <input
                            type="text"
                            value={film.subtitles}
                            onChange={(e) => updateFilm(fi, { subtitles: e.target.value })}
                            placeholder="Субтитры (напр.: русские)"
                            className="field !py-2 !text-xs"
                          />
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          {film.times.map((t, ti) => (
                            <span key={ti} className="inline-flex items-center gap-1">
                              <input
                                type="time"
                                value={t}
                                onChange={(e) => updateFilmTime(fi, ti, e.target.value)}
                                className="field !w-[110px] !px-2 !py-1.5 !text-xs"
                              />
                              {film.times.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateFilm(fi, { times: film.times.filter((_, j) => j !== ti) })
                                  }
                                  className="text-faint/40 transition hover:text-rose-200"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </span>
                          ))}
                          <button
                            type="button"
                            onClick={() =>
                              updateFilm(fi, { times: [...film.times, ''] })
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-line/10 px-2 py-1.5 text-xs font-semibold text-faint/70 transition hover:border-[#d9a37a]/50 hover:text-[#f0c9a6]"
                          >
                            <Plus className="h-3 w-3" />
                            Сеанс
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Шаблон: детская комната — правила посещения */}
              {template === 'kids_room' && (
                <div className="panel-soft p-4">
                  <div className="mb-2 flex items-center gap-2">
                    <Blocks className="h-4 w-4 text-[#d9a37a]" />
                    <span className="text-sm font-semibold text-ink">Правила посещения</span>
                  </div>
                  <textarea
                    rows={4}
                    value={rules}
                    onChange={(e) => setRules(e.target.value)}
                    placeholder={'Например:\n— Вход только с сопровождающим взрослым\n— Сменная обувь обязательна\n— Не приносить еду без разрешения'}
                    className="field resize-none"
                  />
                </div>
              )}

              {/* Шаблон: аквапарк — время работы и правила */}
              {template === 'aquapark' && (
                <div className="panel-soft p-4">
                  <div className="mb-2 flex items-center gap-2">
                    <Waves className="h-4 w-4 text-[#d9a37a]" />
                    <span className="text-sm font-semibold text-ink">
                      Время работы и правила посещения
                    </span>
                  </div>
                  <p className="mb-3 text-xs leading-relaxed text-faint/45">
                    Время работы задаётся ниже в полях «Работает с» и «Работает до». Добавьте правила
                    посещения:
                  </p>
                  <textarea
                    rows={4}
                    value={rules}
                    onChange={(e) => setRules(e.target.value)}
                    placeholder={'Например:\n— Детям до 7 лет вход только с родителем\n— Прокат полотенец включён'}
                    className="field resize-none"
                  />
                </div>
              )}

              <div>
                <label className="label">
                  Фотография места
                </label>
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
                      <span className="text-sm font-semibold text-ink">
                        Нажмите для выбора фото
                      </span>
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

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-faint/40" />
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
                    <Clock className="h-4 w-4 text-faint/40" />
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
                  <option value="15" className="bg-sunken">15 минут</option>
                  <option value="30" className="bg-sunken">30 минут</option>
                  <option value="60" className="bg-sunken">1 час (60 минут)</option>
                  <option value="0" className="bg-sunken">Свободный выбор интервала (шаг 15 мин)</option>
                </select>
              </div>

              <div className="panel-soft p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#d9a37a]/15 text-[#e3b58e]">
                      <Users className="h-4 w-4" />
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-ink">
                        Разрешить несколько броней
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-faint/50">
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
                      allowMultiple ? 'bronze' : 'bg-card/15'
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

              <div className="divider flex items-center justify-between gap-3 pt-5">
                <button
                  type="button"
                  onClick={() => {
                    setStep('template');
                    setError('');
                  }}
                  className="btn-outline"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Назад
                </button>
                <div className="flex items-center gap-3">
                  <button type="button" onClick={onClose} className="btn-outline">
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
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}