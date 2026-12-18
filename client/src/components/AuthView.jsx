// Форма входа и регистрации с выбором типа аккаунта: пользователь или владелец места.
import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail, User, ArrowRight, Loader2, ArrowLeft, KeyRound, Building2, Phone } from 'lucide-react';
import { apiRequest, setToken } from '../api';

export default function AuthView({ onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [apartment, setApartment] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('user'); // 'user' | 'owner'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotResult, setForgotResult] = useState(null);

  const navigate = useNavigate();
  const location = useLocation();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/auth/login' : '/auth/register';
      const payload =
        mode === 'login'
          ? { email, password }
          : { name, email, password, role, apartment, phone };
      const data = await apiRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setToken(data.token);
      onAuthSuccess(data.user);

      const params = new URLSearchParams(location.search);
      const redirect = params.get('redirect');
      if (redirect && redirect.startsWith('/') && !redirect.startsWith('//')) {
        navigate(redirect);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleForgot(e) {
    e.preventDefault();
    setError('');
    setForgotResult(null);
    setForgotLoading(true);
    try {
      const data = await apiRequest('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setForgotResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setForgotLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md flex-col justify-center px-4 py-12">
      <div className="panel p-7 sm:p-9">
        <div className="mb-7">
          <span className="chip-bronze uppercase tracking-[0.18em]">
            Кабинет владельца
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-emerald-50">
            {mode === 'login'
              ? 'Вход в систему'
              : mode === 'register'
                ? 'Создать аккаунт'
                : 'Восстановление пароля'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-emerald-100/55">
            {mode === 'login'
              ? 'Управляйте пространствами, QR-кодами и заявками гостей.'
              : mode === 'register'
                ? 'Зарегистрируйтесь, чтобы добавить места и получать брони.'
                : 'Укажите email, привязанный к аккаунту, и мы отправим ссылку для сброса пароля.'}
          </p>
        </div>

        {mode !== 'forgot' && (
          <div className="mb-7 grid grid-cols-2 gap-1 rounded-xl bg-black/25 p-1 text-sm font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`rounded-lg py-2.5 transition ${
                mode === 'login'
                  ? 'bronze text-[#24130a] shadow-md'
                  : 'text-emerald-100/55 hover:text-emerald-50'
              }`}
            >
              Вход
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`rounded-lg py-2.5 transition ${
                mode === 'register'
                  ? 'bronze text-[#24130a] shadow-md'
                  : 'text-emerald-100/55 hover:text-emerald-50'
              }`}
            >
              Регистрация
            </button>
          </div>
        )}

        {error && <div className="alert-error mb-5">{error}</div>}

        {mode === 'forgot' ? (
          <div className="space-y-5">
            {forgotResult && (
              <div className="alert-success">
                <div>
                  <div className="font-semibold text-emerald-50">{forgotResult.message}</div>
                  {forgotResult.devResetUrl && (
                    <a
                      href={forgotResult.devResetUrl}
                      className="link-copper mt-2 inline-flex items-center gap-1 underline decoration-[#d9a37a]/40 underline-offset-2"
                    >
                      <KeyRound className="h-3.5 w-3.5" />
                      Открыть ссылку для сброса (dev-режим)
                    </a>
                  )}
                </div>
              </div>
            )}

            <form onSubmit={handleForgot} className="space-y-5">
              <div>
                <label className="label">Email</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-100/40" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="owner@example.com"
                    className="field !pl-11"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={forgotLoading}
                className="btn-bronze w-full !py-3.5"
              >
                {forgotLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Отправить ссылку</span>
              </button>
            </form>

            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setForgotResult(null);
              }}
              className="link-copper inline-flex items-center gap-1.5 text-sm"
            >
              <ArrowLeft className="h-4 w-4" />
              Назад ко входу
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {mode === 'register' && (
              <>
                <div>
                  <label className="label">
                    Ваше имя или название компании
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-100/40" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Алексей / Коворкинг Loft"
                      className="field !pl-11"
                    />
                  </div>
                </div>

                <div>
                  <label className="label">
                    Тип аккаунта
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setRole('user')}
                      className={`rounded-xl border px-3.5 py-3 text-left text-sm transition ${
                        role === 'user'
                          ? 'border-[#d9a37a]/60 bg-[#d9a37a]/10 text-[#f3d3b3] ring-4 ring-[#d9a37a]/10'
                          : 'border-white/10 bg-white/[0.04] text-emerald-100/60 hover:border-white/20'
                      }`}
                    >
                      <div className="font-semibold">Пользователь</div>
                      <div className="mt-0.5 text-xs opacity-80">Бронировать места</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('owner')}
                      className={`rounded-xl border px-3.5 py-3 text-left text-sm transition ${
                        role === 'owner'
                          ? 'border-[#d9a37a]/60 bg-[#d9a37a]/10 text-[#f3d3b3] ring-4 ring-[#d9a37a]/10'
                          : 'border-white/10 bg-white/[0.04] text-emerald-100/60 hover:border-white/20'
                      }`}
                    >
                      <div className="font-semibold">Владелец места</div>
                      <div className="mt-0.5 text-xs opacity-80">Создавать свои места</div>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label">
                      Блок / квартира
                    </label>
                    <div className="relative">
                      <Building2 className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-100/40" />
                      <input
                        type="text"
                        value={apartment}
                        onChange={(e) => setApartment(e.target.value)}
                        placeholder="Напр.: 12 или кв. 45"
                        className="field !pl-11"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="label">
                      Номер телефона
                    </label>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-100/40" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+7 999 123-45-67"
                        className="field !pl-11"
                      />
                    </div>
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="label">Email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-100/40" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@example.com"
                  className="field !pl-11"
                />
              </div>
            </div>

            {mode === 'login' && (
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="block text-sm font-semibold text-emerald-50/80">Пароль</label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setError('');
                      setForgotResult(null);
                    }}
                    className="link-copper text-sm"
                  >
                    Забыли пароль?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-100/40" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Минимум 6 символов"
                    className="field !pl-11"
                  />
                </div>
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label className="label">Пароль</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-100/40" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Минимум 6 символов"
                    className="field !pl-11"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-bronze mt-2 w-full !py-3.5"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <span>{mode === 'login' ? 'Войти' : 'Зарегистрироваться'}</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
