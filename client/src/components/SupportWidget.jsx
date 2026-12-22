// Кнопка связи с поддержкой внизу страницы и модальное окно чата с админом.
import React, { useEffect, useRef, useState } from 'react';
import { LifeBuoy, X, Send, Loader2, Github, Phone } from 'lucide-react';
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
      {/* Подвал: контакты и кнопка связи с админом */}
      <div className="mt-auto border-t border-line/10 bg-sunken/70 px-4 py-8 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-5">
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm">
            <a
              href="https://github.com/kirilluor4"
              target="_blank"
              rel="noreferrer"
              className="link-copper inline-flex items-center gap-2"
            >
              <Github className="h-4 w-4" />
              <span>GitHub</span>
            </a>
            <a
              href="https://t.me/OGKiryyyyyyyy"
              target="_blank"
              rel="noreferrer"
              className="link-copper inline-flex items-center gap-2"
            >
              <Send className="h-4 w-4" />
              <span>Telegram: @OGKiryyyyyyyy</span>
            </a>
            <a
              href="tel:+79850909018"
              className="link-copper inline-flex items-center gap-2"
            >
              <Phone className="h-4 w-4" />
              <span>+7 (985) 090-90-18</span>
            </a>
          </div>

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

          <p className="text-xs text-faint/40">
            Локация — бронирование мест и афиша мероприятий
          </p>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-deep/65 p-4 backdrop-blur-sm sm:items-center">
          <div className="panel flex h-[70vh] w-full max-w-md flex-col overflow-hidden !rounded-[1.75rem]">
            <div className="flex items-center justify-between border-b border-line/10 px-6 py-4">
              <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-ink">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#d9a37a]/15 text-[#e3b58e]">
                  <LifeBuoy className="h-5 w-5" />
                </span>
                Поддержка
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-xl p-2 text-faint/50 transition hover:bg-card/10 hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto bg-deep/20 p-5">
              {loading ? (
                <div className="flex items-center justify-center gap-2 py-10 text-sm font-medium text-faint/55">
                  <Loader2 className="h-5 w-5 animate-spin text-[#d9a37a]" />
                  <span>Загрузка...</span>
                </div>
              ) : messages.length === 0 ? (
                <p className="py-8 text-center text-sm text-faint/40">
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
                          : 'rounded-bl-md border border-line/10 bg-sunken text-ink'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{m.message}</p>
                      <p
                        className={`mt-1.5 text-[11px] ${
                          m.sender_role === 'user' ? 'text-[#24130a]/60' : 'text-faint/40'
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

            <form onSubmit={handleSend} className="flex gap-2 border-t border-line/10 bg-sunken/80 p-4">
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