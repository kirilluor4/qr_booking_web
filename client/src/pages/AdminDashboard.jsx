// Админ-панель: блокировка аккаунтов, удаление чужих мест и чат поддержки с пользователями.
import React, { Fragment, useCallback, useEffect, useState } from 'react';
import {
  ShieldAlert,
  Trash2,
  Ban,
  Unlock,
  Loader2,
  MessageCircle,
  Send,
  ArrowLeft,
} from 'lucide-react';
import { apiRequest } from '../api';

function formatDateTime(value) {
  return value ? new Date(value).toLocaleString('ru-RU') : '—';
}

export default function AdminDashboard() {
  const [tab, setTab] = useState('users'); // 'users' | 'places' | 'support'
  const [users, setUsers] = useState([]);
  const [places, setPlaces] = useState([]);
  const [dialogs, setDialogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeChat, setActiveChat] = useState(null); // { userId, name }
  const [chatMessages, setChatMessages] = useState([]);
  const [chatText, setChatText] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [expandedUserId, setExpandedUserId] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [u, p, d] = await Promise.all([
        apiRequest('/admin/users'),
        apiRequest('/admin/places'),
        apiRequest('/admin/support'),
      ]);
      setUsers(u.users || []);
      setPlaces(p.places || []);
      setDialogs(d.dialogs || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Периодическое обновление диалогов поддержки, чтобы уведомления появлялись без перезагрузки
  useEffect(() => {
    let active = true;
    async function refreshDialogs() {
      try {
        const d = await apiRequest('/admin/support');
        if (active) setDialogs(d.dialogs || []);
      } catch {
        // тихо игнорируем ошибки опроса
      }
    }
    const timer = setInterval(refreshDialogs, 20000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  async function toggleBlock(user) {
    try {
      const data = await apiRequest(`/admin/users/${user.id}/block`, {
        method: 'PATCH',
        body: JSON.stringify({ blocked: !user.is_blocked }),
      });
      setUsers((prev) => prev.map((u) => (u.id === user.id ? data.user : u)));
    } catch (err) {
      alert(err.message);
    }
  }

  async function deletePlace(placeId) {
    if (!window.confirm('Удалить это место? Все его бронирования будут удалены.')) return;
    try {
      await apiRequest(`/admin/places/${placeId}`, { method: 'DELETE' });
      setPlaces((prev) => prev.filter((p) => p.id !== placeId));
    } catch (err) {
      alert(err.message);
    }
  }

  async function openChat(dialog) {
    setActiveChat({ userId: dialog.user_id, name: dialog.user_name });
    setChatMessages([]);
    setChatLoading(true);
    try {
      const data = await apiRequest(`/admin/support/${dialog.user_id}`);
      setChatMessages(data.messages || []);
      setDialogs((prev) => prev.map((d) => (d.user_id === dialog.user_id ? { ...d, unread: 0 } : d)));
      window.dispatchEvent(new Event('support-unread-changed'));
    } catch (err) {
      alert(err.message);
    } finally {
      setChatLoading(false);
    }
  }

  async function sendReply(e) {
    e.preventDefault();
    if (!chatText.trim() || !activeChat) return;
    try {
      const data = await apiRequest(`/admin/support/${activeChat.userId}`, {
        method: 'POST',
        body: JSON.stringify({ message: chatText }),
      });
      setChatMessages((prev) => [...prev, data.message]);
      setChatText('');
    } catch (err) {
      alert(err.message);
    }
  }

  if (activeChat) {
    return (
      <div className="mx-auto max-w-3xl px-4 pb-20 pt-10 sm:px-6 sm:pt-12">
        <button
          type="button"
          onClick={() => setActiveChat(null)}
          className="btn-outline mb-5 !rounded-full"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Назад к списку диалогов</span>
        </button>

        <div className="panel overflow-hidden !rounded-[1.75rem]">
          <div className="border-b border-white/10 bg-white/[0.03] px-6 py-5">
            <h2 className="text-lg font-bold tracking-tight text-emerald-50">
              Чат с {activeChat.name}
            </h2>
          </div>

          <div className="max-h-[50vh] space-y-4 overflow-y-auto bg-black/20 p-6">
            {chatLoading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-sm font-medium text-emerald-100/55">
                <Loader2 className="h-5 w-5 animate-spin text-[#d9a37a]" />
                <span>Загрузка переписки...</span>
              </div>
            ) : chatMessages.length === 0 ? (
              <p className="text-center text-sm text-emerald-100/40">Сообщений пока нет</p>
            ) : (
              chatMessages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.sender_role === 'admin' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-lg shadow-black/20 ${
                      m.sender_role === 'admin'
                        ? 'bronze rounded-br-md text-[#24130a]'
                        : 'rounded-bl-md border border-white/10 bg-[#0b2a21] text-emerald-50'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{m.message}</p>
                    <p
                      className={`mt-1.5 text-[11px] ${
                        m.sender_role === 'admin' ? 'text-[#24130a]/60' : 'text-emerald-100/40'
                      }`}
                    >
                      {new Date(m.created_at).toLocaleString('ru-RU')}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>

          <form onSubmit={sendReply} className="flex gap-2 border-t border-white/10 bg-[#04120e]/80 p-4">
            <input
              type="text"
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder="Ответить пользователю..."
              className="field flex-1 !py-2.5"
            />
            <button
              type="submit"
              disabled={!chatText.trim()}
              className="btn-bronze !px-5 !py-2.5"
            >
              <Send className="h-4 w-4" />
              <span>Отправить</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  const supportUnread = dialogs.reduce((sum, d) => sum + (d.unread || 0), 0);

  return (
    <div className="mx-auto max-w-5xl px-4 pb-20 pt-10 sm:px-6 sm:pt-12">
      <div className="mb-8 flex items-center gap-4">
        <span className="bronze flex h-14 w-14 items-center justify-center rounded-2xl text-[#24130a] shadow-[0_16px_34px_-18px_rgba(217,163,122,0.7)]">
          <ShieldAlert className="h-6 w-6" />
        </span>
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#d9a37a]">
            Модерация
          </span>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-emerald-50">
            Админ-панель
          </h1>
          <p className="mt-1 text-sm text-emerald-100/55">
            Управление пользователями, местами и поддержкой
          </p>
        </div>
      </div>

      <div className="mb-8 inline-grid grid-cols-3 gap-1 rounded-2xl border border-white/10 bg-white/[0.04] p-1.5 text-sm font-semibold">
        {[
          { key: 'users', label: 'Пользователи', badge: 0 },
          { key: 'places', label: 'Места', badge: 0 },
          { key: 'support', label: 'Поддержка', badge: supportUnread },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`relative rounded-xl px-5 py-2.5 transition ${
              tab === t.key
                ? 'bronze text-[#24130a] shadow-md shadow-black/30'
                : 'text-emerald-100/55 hover:bg-white/5 hover:text-emerald-50'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              {t.label}
              {t.badge > 0 && (
                <span className="inline-flex min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white shadow-sm">
                  {t.badge > 99 ? '99+' : t.badge}
                </span>
              )}
            </span>
          </button>
        ))}
      </div>

      {error && <div className="alert-error mb-6">{error}</div>}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-20 text-sm font-medium text-emerald-100/55">
          <Loader2 className="h-5 w-5 animate-spin text-[#d9a37a]" />
          <span>Загрузка...</span>
        </div>
      ) : tab === 'users' ? (
        <div className="panel overflow-x-auto !rounded-[1.75rem]">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-white/10 bg-white/[0.03] text-xs uppercase tracking-[0.16em] text-emerald-100/45">
              <tr>
                <th className="px-5 py-4 font-semibold">Пользователь</th>
                <th className="px-5 py-4 font-semibold">Роль</th>
                <th className="px-5 py-4 font-semibold">Почта</th>
                <th className="px-5 py-4 font-semibold">Регистрация</th>
                <th className="px-5 py-4 font-semibold">Статус</th>
                <th className="px-5 py-4" />
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const expanded = expandedUserId === u.id;
                return (
                  <Fragment key={u.id}>
                    <tr className="border-b border-white/5 transition-colors last:border-0 hover:bg-white/[0.03]">
                      <td className="px-5 py-4">
                        <button
                          type="button"
                          onClick={() => setExpandedUserId(expanded ? null : u.id)}
                          className="text-left"
                        >
                          <div className="font-semibold text-emerald-50">{u.name}</div>
                          <div className="mt-0.5 text-xs text-emerald-100/45">{u.email}</div>
                        </button>
                      </td>
                      <td className="px-5 py-4">
                        <span className="chip-muted">
                          {u.role}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        {u.email_verified ? (
                          <span className="chip-success">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                            Подтверждена
                          </span>
                        ) : (
                          <span className="chip-warn">
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
                            Не подтверждена
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-xs font-medium text-emerald-100/45">
                        {formatDateTime(u.created_at)}
                      </td>
                      <td className="px-5 py-4">
                        {u.is_blocked ? (
                          <span className="chip-danger">
                            <span className="h-1.5 w-1.5 rounded-full bg-rose-300" />
                            Заблокирован
                          </span>
                        ) : (
                          <span className="chip-success">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                            Активен
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setExpandedUserId(expanded ? null : u.id)}
                            className="rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-emerald-50 transition hover:bg-white/15"
                          >
                            {expanded ? 'Свернуть' : 'Подробнее'}
                          </button>
                          {u.role !== 'admin' && (
                            <button
                              type="button"
                              onClick={() => toggleBlock(u)}
                              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                                u.is_blocked
                                  ? 'bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                                  : 'bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                              }`}
                            >
                              {u.is_blocked ? (
                                <>
                                  <Unlock className="h-3.5 w-3.5" />
                                  <span>Разблокировать</span>
                                </>
                              ) : (
                                <>
                                  <Ban className="h-3.5 w-3.5" />
                                  <span>Заблокировать</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>

                    {expanded && (
                      <tr className="border-b border-white/5 bg-black/25">
                        <td colSpan={6} className="px-5 py-5">
                          <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                            <div>
                              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-100/40">ID</div>
                              <div className="mt-1 break-all font-medium text-emerald-50">{u.id}</div>
                            </div>
                            <div>
                              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-100/40">Email</div>
                              <div className="mt-1 font-medium text-emerald-50">{u.email}</div>
                            </div>
                            <div>
                              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-100/40">Роль</div>
                              <div className="mt-1 font-medium text-emerald-50">{u.role}</div>
                            </div>
                            <div>
                              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-100/40">Блок / квартира</div>
                              <div className="mt-1 font-medium text-emerald-50">{u.apartment || '—'}</div>
                            </div>
                            <div>
                              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-100/40">Телефон</div>
                              <div className="mt-1 font-medium text-emerald-50">{u.phone || '—'}</div>
                            </div>
                            <div>
                              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-100/40">Зарегистрирован</div>
                              <div className="mt-1 font-medium text-emerald-50">{formatDateTime(u.created_at)}</div>
                            </div>
                            <div>
                              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-100/40">Последний вход</div>
                              <div className="mt-1 font-medium text-emerald-50">{formatDateTime(u.last_login_at)}</div>
                            </div>
                            <div>
                              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-100/40">Почта</div>
                              <div className="mt-1 font-medium text-emerald-50">
                                {u.email_verified ? 'Подтверждена' : 'Не подтверждена'}
                              </div>
                            </div>
                            <div>
                              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-100/40">Создано мест</div>
                              <div className="mt-1 font-medium text-emerald-50">{u.places_count ?? 0}</div>
                            </div>
                            <div>
                              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-100/40">Бронирований</div>
                              <div className="mt-1 font-medium text-emerald-50">{u.bookings_count ?? 0}</div>
                            </div>
                            <div>
                              <div className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-100/40">Обращений в поддержку</div>
                              <div className="mt-1 font-medium text-emerald-50">{u.support_count ?? 0}</div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : tab === 'places' ? (
        <div className="space-y-3">
          {places.length === 0 ? (
            <p className="rounded-[1.75rem] border border-dashed border-white/15 bg-white/[0.03] p-12 text-center text-sm text-emerald-100/50">
              Мест пока нет
            </p>
          ) : (
            places.map((p) => (
              <div
                key={p.id}
                className="panel-soft flex flex-col justify-between gap-4 p-5 transition-shadow hover:border-[#d9a37a]/30 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="font-bold tracking-tight text-emerald-50">{p.title}</div>
                  <div className="mt-1 text-xs font-medium text-emerald-100/50">
                    Владелец: {p.owner_name} ({p.owner_email})
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deletePlace(p.id)}
                  className="inline-flex items-center gap-1.5 self-start rounded-lg bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25 sm:self-center"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Удалить</span>
                </button>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {dialogs.length === 0 ? (
            <p className="rounded-[1.75rem] border border-dashed border-white/15 bg-white/[0.03] p-12 text-center text-sm text-emerald-100/50">
              Обращений в поддержку пока нет
            </p>
          ) : (
            dialogs.map((d) => (
              <button
                key={d.user_id}
                type="button"
                onClick={() => openChat(d)}
                className={`panel-soft flex w-full items-center justify-between gap-4 p-5 text-left transition-all hover:-translate-y-0.5 hover:border-[#d9a37a]/40 ${
                  d.unread > 0 ? '!border-[#d9a37a]/45 bg-[#d9a37a]/[0.07]' : ''
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#d9a37a]/15 text-[#e3b58e]">
                      <MessageCircle className="h-4 w-4" />
                    </span>
                    <span className="font-bold tracking-tight text-emerald-50">{d.user_name}</span>
                    {d.unread > 0 && (
                      <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white shadow-sm">
                        {d.unread}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 truncate pl-11 text-sm text-emerald-100/55">{d.last_message}</p>
                </div>
                <span className="shrink-0 text-xs font-medium text-emerald-100/35">
                  {new Date(d.last_message_at).toLocaleString('ru-RU')}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}