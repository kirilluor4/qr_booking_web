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
    <div className="border-b border-amber-400/20 bg-amber-500/10">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-start gap-3 text-sm text-amber-100">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-400/15 text-amber-300">
            <Mail className="h-4 w-4" />
          </span>
          <div>
            <div className="font-semibold text-amber-50">Подтвердите почту</div>
            <div className="text-xs text-amber-100/75 sm:text-sm">
              Мы отправили письмо на <strong>{user.email}</strong>. Бронирование станет доступно
              после подтверждения.
            </div>
            {info && <div className="mt-1 text-xs font-medium text-amber-100/85">{info}</div>}
            {error && <div className="mt-1 text-xs font-medium text-rose-300">{error}</div>}
            {devUrl && (
              <a
                href={devUrl}
                className="link-copper mt-1 inline-flex items-center gap-1 text-xs underline decoration-[#E8C766]/40 underline-offset-2"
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
          className="btn-outline shrink-0 !rounded-full !px-4 !py-2 !text-xs"
        >
          <Send className="h-3.5 w-3.5" />
          <span>{loading ? 'Отправляем...' : 'Отправить ещё раз'}</span>
        </button>
      </div>
    </div>
  );
}
