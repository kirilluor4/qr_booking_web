// Страница профиля: просмотр и редактирование своих данных (имя, блок/квартира, телефон).
import React, { useState } from 'react';
import { UserRound, Mail, Building2, Phone, Save, Loader2, CheckCircle2, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../api';

export default function ProfilePage({ user, onUserUpdated }) {
  const [name, setName] = useState(user?.name || '');
  const [apartment, setApartment] = useState(user?.apartment || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaved(false);
    setSaving(true);
    try {
      const data = await apiRequest('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ name, apartment, phone }),
      });
      onUserUpdated?.(data.user);
      setSaved(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
      <div className="mb-8">
        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#d9a37a]">
          Аккаунт
        </span>
        <div className="mt-3 flex items-center gap-4">
          <span className="bronze flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-[#24130a] shadow-[0_16px_34px_-18px_rgba(217,163,122,0.7)]">
            <UserRound className="h-7 w-7" />
          </span>
          <div>
            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-ink">
              Мой профиль
            </h1>
            <p className="mt-1 text-sm text-faint/55">
              Здесь можно отредактировать свои данные
            </p>
          </div>
        </div>
      </div>

      <div className="panel p-6 sm:p-8">
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <span className="chip-bronze uppercase tracking-[0.16em]">
            {user.role === 'admin' ? 'Администратор' : user.role === 'owner' ? 'Владелец' : 'Пользователь'}
          </span>
          {user.email_verified ? (
            <span className="chip-success">
              <ShieldCheck className="h-3.5 w-3.5" />
              Почта подтверждена
            </span>
          ) : (
            <span className="chip-warn">Почта не подтверждена</span>
          )}
        </div>

        {error && <div className="alert-error mb-5">{error}</div>}
        {saved && (
          <div className="alert-success mb-5 !p-4">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
            <span className="font-semibold">Изменения сохранены</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="label flex items-center gap-1.5">
              <UserRound className="h-4 w-4 text-faint/40" />
              <span>Имя</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ваше имя"
              className="field"
            />
          </div>

          <div>
            <label className="label flex items-center gap-1.5">
              <Mail className="h-4 w-4 text-faint/40" />
              <span>Email</span>
            </label>
            <input
              type="email"
              value={user.email}
              disabled
              className="field cursor-not-allowed opacity-60"
            />
            <p className="mt-1.5 text-xs text-faint/40">Email изменить нельзя</p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label flex items-center gap-1.5">
                <Building2 className="h-4 w-4 text-faint/40" />
                <span>Блок / квартира</span>
              </label>
              <input
                type="text"
                value={apartment}
                onChange={(e) => setApartment(e.target.value)}
                placeholder="Напр.: 12 или кв. 45"
                className="field"
              />
            </div>
            <div>
              <label className="label flex items-center gap-1.5">
                <Phone className="h-4 w-4 text-faint/40" />
                <span>Телефон</span>
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+7 999 123-45-67"
                className="field"
              />
            </div>
          </div>

          <button type="submit" disabled={saving} className="btn-bronze w-full !py-3.5">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>Сохранить изменения</span>
          </button>
        </form>
      </div>
    </div>
  );
}