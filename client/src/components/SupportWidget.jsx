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
      <div className="mt-auto flex justify-center border-t border-slate-200/70 bg-white/70 px-4 py-6 backdrop-blur">
        <button
          type="button"
          onClick={() => {
            if (!user) {
              alert('Войдите в аккаунт, чтобы написать в поддержку');
              return;
            }
            setOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-violet-300 hover:text-violet-700 hover:shadow-md"
        >
          <LifeBuoy className="h-4 w-4 text-violet-600" />
          <span>Связаться с поддержкой</span>
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-4 backdrop-blur-sm sm:items-center">
          <div className="flex h-[70vh] w-full max-w-md flex-col overflow-hidden rounded-[1.75rem] border border-slate-200/70 bg-white shadow-2xl shadow-slate-950/20">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
                  <LifeBuoy className="h-5 w-5" />
                </span>
                Поддержка
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/40 p-5">
              {loading ? (
                <div className="flex items-center justify-center gap-2 py-10 text-sm font-medium text-slate-500">
                  <Loader2 className="h-5 w-5 animate-spin text-violet-600" />
                  <span>Загрузка...</span>
                </div>
              ) : messages.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-400">
                  Задайте вопрос — админ ответит в ближайшее время.
                </p>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.sender_role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                        m.sender_role === 'user'
                          ? 'rounded-br-md bg-slate-900 text-white'
                          : 'rounded-bl-md border border-slate-200/70 bg-white text-slate-800'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{m.message}</p>
                      <p className="mt-1.5 text-[11px] text-slate-400">
                        {m.sender_role === 'admin' ? 'Админ: ' : ''}
                        {new Date(m.created_at).toLocaleString('ru-RU')}
                      </p>
                    </div>
                  </div>
                ))
              )}
              <div ref={bottomRef} />
            </div>

            <form onSubmit={handleSend} className="flex gap-2 border-t border-slate-100 bg-white p-4">
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Ваш вопрос..."
                className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-500/10"
              />
              <button
                type="submit"
                disabled={sending || !text.trim()}
                className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 text-white shadow-md shadow-slate-900/10 transition hover:bg-slate-800 disabled:opacity-40"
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