// Страница подтверждения почты по ссылке из письма.
import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, AlertCircle, Loader2, ArrowLeft } from 'lucide-react';
import { apiRequest } from '../api';

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [state, setState] = useState('loading'); // 'loading' | 'success' | 'error'
  const [message, setMessage] = useState('');
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    async function verify() {
      if (!token) {
        setState('error');
        setMessage('В ссылке отсутствует токен подтверждения.');
        return;
      }
      try {
        await apiRequest('/auth/verify-email', {
          method: 'POST',
          body: JSON.stringify({ token }),
        });
        setState('success');
        window.dispatchEvent(new Event('auth-changed'));
      } catch (err) {
        setState('error');
        setMessage(err.message);
      }
    }
    verify();
  }, [token]);

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-md flex-col justify-center px-4 py-12">
      <div className="panel p-8 text-center">
        {state === 'loading' && (
          <>
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#d9a37a]" />
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-emerald-50">
              Подтверждаем почту...
            </h1>
          </>
        )}

        {state === 'success' && (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/25 bg-emerald-500/10 text-emerald-300">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-emerald-50">
              Почта подтверждена
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-emerald-100/55">
              Теперь вам доступно бронирование мест.
            </p>
          </>
        )}

        {state === 'error' && (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-400/25 bg-rose-500/10 text-rose-300">
              <AlertCircle className="h-7 w-7" />
            </div>
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-emerald-50">
              Не удалось подтвердить почту
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-emerald-100/55">
              {message || 'Ссылка недействительна или истекла.'}
            </p>
          </>
        )}

        <Link
          to="/"
          className="btn-bronze mt-6"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>На главную</span>
        </Link>
      </div>
    </div>
  );
}
