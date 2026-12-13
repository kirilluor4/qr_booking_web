// Админ-панель: блокировка аккаунтов, удаление чужих мест и чат поддержки с пользователями.
import React, { useCallback, useEffect, useState } from 'react';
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
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <button
          type="button"
          onClick={() => setActiveChat(null)}
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-fuchsia-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Назад к списку диалогов</span>
        </button>

        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="font-bold text-slate-900">Чат с {activeChat.name}</h2>
          </div>

          <div className="max-h-[50vh] space-y-3 overflow-y-auto p-5">
            {chatLoading ? (
              <div className="flex items-center justify-center py-10 text-slate-500">
                <Loader2 className="mr-2 h-5 w-5 animate-spin text-fuchsia-600" />
                <span>Загрузка переписки...</span>
              </div>
            ) : chatMessages.length === 0 ? (
              <p className="text-center text-sm text-slate-400">Сообщений пока нет</p>
            ) : (
              chatMessages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.sender_role === 'admin' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                      m.sender_role === 'admin'
                        ? 'bg-gradient-to-r from-fuchsia-600 to-pink-500 text-white'
                        : 'bg-slate-100 text-slate-800'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{m.message}</p>
                    <p
                      className={`mt-1 text-[11px] ${
                        m.sender_role === 'admin' ? 'text-fuchsia-100' : 'text-slate-400'
                      }`}
                    >
                      {new Date(m.created_at).toLocaleString('ru-RU')}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>

          <form onSubmit={sendReply} className="flex gap-2 border-t border-slate-100 p-4">
            <input
              type="text"
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder="Ответить пользователю..."
              className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-fuchsia-500 focus:ring-2 focus:ring-fuchsia-500/20"
            />
            <button
              type="submit"
              disabled={!chatText.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:from-fuchsia-700 hover:to-pink-600 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              <span>Отправить</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-fuchsia-50 text-fuchsia-600">
          <ShieldAlert className="h-6 w-6" />
        </span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Админ-панель</h1>
          <p className="text-sm text-slate-500">Управление пользователями, местами и поддержкой</p>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-3 rounded-xl bg-slate-100 p-1 text-sm font-medium">
        {[
          { key: 'users', label: 'Пользователи' },
          { key: 'places', label: 'Места' },
          { key: 'support', label: `Поддержка${dialogs.some((d) => d.unread > 0) ? ' ●' : ''}` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`rounded-lg py-2 transition ${
              tab === t.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-fuchsia-600" />
          <span>Загрузка...</span>
        </div>
      ) : tab === 'users' ? (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Имя</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Роль</th>
                <th className="px-4 py-3">Статус</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-slate-50 last:border-0">
                  <td className="px-4 py-3 font-medium text-slate-800">{u.name}</td>
                  <td className="px-4 py-3 text-slate-500">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {u.is_blocked ? (
                      <span className="rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700">
                        Заблокирован
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                        Активен
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {u.role !== 'admin' && (
                      <button
                        type="button"
                        onClick={() => toggleBlock(u)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                          u.is_blocked
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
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
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : tab === 'places' ? (
        <div className="space-y-3">
          {places.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              Мест пока нет
            </p>
          ) : (
            places.map((p) => (
              <div
                key={p.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center"
              >
                <div>
                  <div className="font-semibold text-slate-900">{p.title}</div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    Владелец: {p.owner_name} ({p.owner_email})
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deletePlace(p.id)}
                  className="inline-flex items-center gap-1.5 self-start rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100 sm:self-center"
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
            <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              Обращений в поддержку пока нет
            </p>
          ) : (
            dialogs.map((d) => (
              <button
                key={d.user_id}
                type="button"
                onClick={() => openChat(d)}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-fuchsia-300"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <MessageCircle className="h-4 w-4 shrink-0 text-fuchsia-600" />
                    <span className="font-semibold text-slate-900">{d.user_name}</span>
                    {d.unread > 0 && (
                      <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white">
                        {d.unread}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 truncate text-sm text-slate-500">{d.last_message}</p>
                </div>
                <span className="shrink-0 text-xs text-slate-400">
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