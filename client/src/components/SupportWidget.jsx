// Кнопка связи с поддержкой внизу страницы и модальное окно чата с админом.
import React, { useEffect, useRef, useState } from 'react';
import { LifeBuoy, X, Send, Loader2 } from 'lucide-react';
import { apiRequest } from '../api';

export default function SupportWidget({ user }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const data = await apiRequest('/support');
        if (active) setMessages(data.messages || []);
      } catch {
        // ignore
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function handleSend(e) {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      const data = await apiRequest('/support', {
        method: 'POST',
        body: JSON.stringify({ message: text }),
      });
      setMessages((prev) => [...prev, data.message]);
      setText('');
    } catch (err) {
      alert(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      {/* Кнопка связи с админом внизу страницы */}
      <div className="mt-auto flex justify-center border-t border-slate-200 bg-white/70 px-4 py-5">
        <button
          type="button"
          onClick={() => {
            if (!user) {
              alert('Войдите в аккаунт, чтобы написать в поддержку');
              return;
            }
            setOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-fuchsia-700 hover:to-pink-600"
        >
          <LifeBuoy className="h-4 w-4" />
          <span>Связаться с поддержкой</span>
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-4 backdrop-blur-xs sm:items-center">
          <div className="flex h-[70vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="flex items-center gap-2 font-bold text-slate-900">
                <LifeBuoy className="h-5 w-5 text-fuchsia-600" />
                Поддержка
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {loading ? (
                <div className="flex items-center justify-center py-10 text-slate-500">
                  <Loader2 className="mr-2 h-5 w-5 animate-spin text-fuchsia-600" />
                  <span>Загрузка...</span>
                </div>
              ) : messages.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-400">
                  Задайте вопрос — админ ответит в ближайшее время.
                </p>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.sender_role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${
                        m.sender_role === 'user'
                          ? 'bg-gradient-to-r from-fuchsia-600 to-pink-500 text-white'
                          : 'bg-slate-100 text-slate-800'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{m.message}</p>
                      <p
                        className={`mt-1 text-[11px] ${
                          m.sender_role === 'user' ? 'text-fuchsia-100' : 'text-slate-400'
                        }`}
                      >
                        {m.sender_role === 'admin' ? 'Админ: ' : ''}
                        {new Date(m.created_at).toLocaleString('ru-RU')}
                      </p>
                    </div>
                  </div>
                ))
              )}
              <div ref={bottomRef} />
            </div>

            <form onSubmit={handleSend} className="flex gap-2 border-t border-slate-100 p-3">
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Ваш вопрос..."
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-fuchsia-500 focus:ring-2 focus:ring-fuchsia-500/20"
              />
              <button
                type="submit"
                disabled={sending || !text.trim()}
                className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-500 px-4 text-white transition hover:from-fuchsia-700 hover:to-pink-600 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}