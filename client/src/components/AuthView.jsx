// Форма входа и регистрации с выбором типа аккаунта: пользователь или владелец места.
import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail, User, ArrowRight, Loader2, ArrowLeft, KeyRound } from 'lucide-react';
import { apiRequest, setToken } from '../api';

export default function AuthView({ onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
        mode === 'login' ? { email, password } : { name, email, password, role };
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
      <div className="rounded-[2rem] border border-slate-200/70 bg-white p-7 shadow-xl shadow-slate-900/5 sm:p-9">
        <div className="mb-7">
          <span className="inline-block rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-violet-700">
            Кабинет владельца
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900">
            {mode === 'login'
              ? 'Вход в систему'
              : mode === 'register'
                ? 'Создать аккаунт'
                : 'Восстановление пароля'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            {mode === 'login'
              ? 'Управляйте пространствами, QR-кодами и заявками гостей.'
              : mode === 'register'
                ? 'Зарегистрируйтесь, чтобы добавить места и получать брони.'
                : 'Укажите email, привязанный к аккаунту, и мы отправим ссылку для сброса пароля.'}
          </p>
        </div>

        {mode !== 'forgot' && (
          <div className="mb-7 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 text-sm font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`rounded-lg py-2.5 transition ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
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
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Регистрация
            </button>
          </div>
        )}

        {error && (
          <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

        {mode === 'forgot' ? (
          <div className="space-y-5">
            {forgotResult && (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-800">
                <div className="font-semibold">{forgotResult.message}</div>
                {forgotResult.devResetUrl && (
                  <a
                    href={forgotResult.devResetUrl}
                    className="mt-2 inline-flex items-center gap-1 font-semibold text-violet-700 underline decoration-violet-300 underline-offset-2 hover:decoration-violet-700"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    Открыть ссылку для сброса (dev-режим)
                  </a>
                )}
              </div>
            )}

            <form onSubmit={handleForgot} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">Email</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="owner@example.com"
                    className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={forgotLoading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-slate-900/15 transition hover:bg-slate-800 disabled:opacity-60"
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
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-violet-700 transition hover:text-violet-800"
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
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Ваше имя или название компании
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Алексей / Коворкинг Loft"
                      className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Тип аккаунта
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setRole('user')}
                      className={`rounded-xl border px-3.5 py-3 text-left text-sm transition ${
                        role === 'user'
                          ? 'border-violet-500 bg-violet-50 text-violet-900 ring-4 ring-violet-500/10'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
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
                          ? 'border-violet-500 bg-violet-50 text-violet-900 ring-4 ring-violet-500/10'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <div className="font-semibold">Владелец места</div>
                      <div className="mt-0.5 text-xs opacity-80">Создавать свои места</div>
                    </button>
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">Email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@example.com"
                  className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10"
                />
              </div>
            </div>

            {mode === 'login' && (
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="block text-sm font-semibold text-slate-700">Пароль</label>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setError('');
                      setForgotResult(null);
                    }}
                    className="text-sm font-semibold text-violet-700 transition hover:text-violet-800"
                  >
                    Забыли пароль?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Минимум 6 символов"
                    className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10"
                  />
                </div>
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">Пароль</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Минимум 6 символов"
                    className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3.5 text-sm font-semibold text-white shadow-lg shadow-slate-900/15 transition hover:bg-slate-800 disabled:opacity-60"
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
