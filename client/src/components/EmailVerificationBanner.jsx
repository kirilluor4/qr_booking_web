// Баннер для пользователей с неподтверждённой почтой: повторная отправка письма.
import React, { useState } from 'react';
import { Mail, Send, ExternalLink } from 'lucide-react';
import { apiRequest } from '../api';

export default function EmailVerificationBanner({ user }) {
  const [loading, setLoading] = useState(false);
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [devUrl, setDevUrl] = useState('');

  async function handleResend() {
    setLoading(true);
    setInfo('');
    setError('');
    setDevUrl('');
    try {
      const data = await apiRequest('/auth/resend-verification', { method: 'POST' });
      setInfo(
        data.delivered
          ? 'Письмо отправлено — проверьте почту.'
          : 'Почта не настроена на сервере: используйте ссылку ниже для подтверждения.'
      );
      if (data.devVerifyUrl) setDevUrl(data.devVerifyUrl);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="border-b border-amber-200/70 bg-amber-50/90">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-start gap-3 text-sm text-amber-900">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
            <Mail className="h-4 w-4" />
          </span>
          <div>
            <div className="font-semibold">Подтвердите почту</div>
            <div className="text-xs text-amber-800 sm:text-sm">
              Мы отправили письмо на <strong>{user.email}</strong>. Бронирование станет доступно
              после подтверждения.
            </div>
            {info && <div className="mt-1 text-xs font-medium text-amber-800">{info}</div>}
            {error && <div className="mt-1 text-xs font-medium text-rose-700">{error}</div>}
            {devUrl && (
              <a
                href={devUrl}
                className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-violet-700 underline decoration-violet-300 underline-offset-2 hover:decoration-violet-700"
              >
                Подтвердить почту по ссылке
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={handleResend}
          disabled={loading}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border border-amber-300 bg-white px-4 py-2 text-xs font-semibold text-amber-900 shadow-sm transition hover:bg-amber-100 disabled:opacity-60"
        >
          <Send className="h-3.5 w-3.5" />
          <span>{loading ? 'Отправляем...' : 'Отправить ещё раз'}</span>
        </button>
      </div>
    </div>
  );
}
