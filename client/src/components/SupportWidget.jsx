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
      <div className="mt-auto flex justify-center border-t border-white/10 bg-[#04120e]/70 px-4 py-6 backdrop-blur">
        <button
          type="button"
          onClick={() => {
            if (!user) {
              alert('Войдите в аккаунт, чтобы написать в поддержку');
              return;
            }
            setOpen(true);
          }}
          className="btn-outline !rounded-full !px-5 !py-2.5"
        >
          <LifeBuoy className="h-4 w-4 text-[#d9a37a]" />
          <span>Связаться с поддержкой</span>
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 p-4 backdrop-blur-sm sm:items-center">
          <div className="panel flex h-[70vh] w-full max-w-md flex-col overflow-hidden !rounded-[1.75rem]">
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-emerald-50">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#d9a37a]/15 text-[#e3b58e]">
                  <LifeBuoy className="h-5 w-5" />
                </span>
                Поддержка
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-xl p-2 text-emerald-100/50 transition hover:bg-white/10 hover:text-emerald-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto bg-black/20 p-5">
              {loading ? (
                <div className="flex items-center justify-center gap-2 py-10 text-sm font-medium text-emerald-100/55">
                  <Loader2 className="h-5 w-5 animate-spin text-[#d9a37a]" />
                  <span>Загрузка...</span>
                </div>
              ) : messages.length === 0 ? (
                <p className="py-8 text-center text-sm text-emerald-100/40">
                  Задайте вопрос — админ ответит в ближайшее время.
                </p>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.sender_role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-lg shadow-black/20 ${
                        m.sender_role === 'user'
                          ? 'bronze rounded-br-md text-[#24130a]'
                          : 'rounded-bl-md border border-white/10 bg-[#0b2a21] text-emerald-50'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{m.message}</p>
                      <p
                        className={`mt-1.5 text-[11px] ${
                          m.sender_role === 'user' ? 'text-[#24130a]/60' : 'text-emerald-100/40'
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

            <form onSubmit={handleSend} className="flex gap-2 border-t border-white/10 bg-[#04120e]/80 p-4">
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Ваш вопрос..."
                className="field flex-1 !py-2.5"
              />
              <button
                type="submit"
                disabled={sending || !text.trim()}
                className="btn-bronze !px-4 !py-2.5"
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