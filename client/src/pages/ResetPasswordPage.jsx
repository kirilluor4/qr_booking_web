// Страница установки нового пароля по ссылке из письма.
import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Lock, Loader2, CheckCircle2, AlertCircle, ArrowLeft } from 'lucide-react';
import { apiRequest } from '../api';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (password !== confirm) {
      setError('Пароли не совпадают');
      return;
    }
    setLoading(true);
    try {
      await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      });
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md flex-col justify-center px-4 py-12">
      <div className="panel p-7 sm:p-9">
        <span className="chip-bronze uppercase tracking-[0.18em]">
          Безопасность
        </span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-emerald-50">
          Новый пароль
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-emerald-100/55">
          Придумайте новый пароль для входа в аккаунт.
        </p>

        {!token ? (
          <div className="alert-error mt-6">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Ссылка неполная: отсутствует токен сброса пароля.</span>
          </div>
        ) : done ? (
          <div className="mt-6">
            <div className="alert-success">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
              <div>
                <div className="font-semibold text-emerald-50">Пароль успешно изменён</div>
                <div className="mt-1 text-emerald-100/75">Теперь можно войти с новым паролем.</div>
              </div>
            </div>
            <Link
              to="/my-places"
              className="btn-bronze mt-5 w-full !py-3.5"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Перейти ко входу</span>
            </Link>
          </div>
        ) : (
          <>
            {error && <div className="alert-error mt-5">{error}</div>}
            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <label className="label">
                  Новый пароль
                </label>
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
              <div>
                <label className="label">
                  Повторите пароль
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-100/40" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder="Ещё раз"
                    className="field !pl-11"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="btn-bronze w-full !py-3.5"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Сохранить пароль</span>
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
