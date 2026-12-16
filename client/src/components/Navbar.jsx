// Верхняя навигация сайта: главная, правила, «Мои места», админ-панель и выход.
import React, { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { QrCode, LogOut, LayoutDashboard, ShieldAlert } from 'lucide-react';
import { apiRequest } from '../api';

const navLinkClass = ({ isActive }) =>
  `rounded-full px-4 py-2 text-sm font-medium transition ${
    isActive
      ? 'bg-slate-900 text-white shadow-sm'
      : 'text-slate-600 hover:bg-slate-900/5 hover:text-slate-900'
  }`;

export default function Navbar({ user, onLogout }) {
  const [supportUnread, setSupportUnread] = useState(0);

  useEffect(() => {
    if (user?.role !== 'admin') {
      setSupportUnread(0);
      return undefined;
    }

    let active = true;
    async function loadUnread() {
      try {
        const data = await apiRequest('/admin/support/unread');
        if (active) setSupportUnread(data.unread || 0);
      } catch {
        // тихо игнорируем сетевые ошибки опроса
      }
    }

    loadUnread();
    const timer = setInterval(loadUnread, 15000);
    const handleChanged = () => loadUnread();
    window.addEventListener('support-unread-changed', handleChanged);

    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener('support-unread-changed', handleChanged);
    };
  }, [user]);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/60 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 font-semibold text-slate-900">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 via-fuchsia-600 to-fuchsia-500 text-white shadow-lg shadow-fuchsia-600/25">
            <QrCode className="h-5 w-5" />
          </span>
          <span className="hidden text-lg font-bold tracking-tight sm:inline">
            QR<span className="text-violet-600">-Space</span>
          </span>
        </Link>

        <nav className="flex items-center gap-1">
          <NavLink to="/" end className={navLinkClass}>
            Главная
          </NavLink>
          <NavLink to="/rules" className={navLinkClass}>
            Правила
          </NavLink>
          <NavLink to="/my-places" className={navLinkClass}>
            Мои места
          </NavLink>
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={navLinkClass}>
              <span className="relative inline-flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4" />
                <span className="hidden sm:inline">Админ-панель</span>
                <span className="sm:hidden">Админ</span>
                {supportUnread > 0 && (
                  <span className="absolute -right-3 -top-2 inline-flex min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white shadow-sm ring-2 ring-white">
                    {supportUnread > 99 ? '99+' : supportUnread}
                  </span>
                )}
              </span>
            </NavLink>
          )}
        </nav>

        {user ? (
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-full border border-slate-200/80 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 shadow-sm lg:flex">
              <LayoutDashboard className="h-4 w-4 text-violet-600" />
              <span>{user.name}</span>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Выйти</span>
            </button>
          </div>
        ) : (
          <span className="hidden text-sm font-medium text-slate-500 sm:block">
            Бронирование по QR
          </span>
        )}
      </div>
    </header>
  );
}
