// Верхняя навигация сайта: главная, правила, «Мои места», админ-панель и выход.
// На мобильных устройствах меню сворачивается в бургер.
import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  QrCode,
  LogOut,
  LayoutDashboard,
  ShieldAlert,
  Menu,
  X,
  Home,
  Scale,
  MapPin,
} from 'lucide-react';
import { apiRequest } from '../api';

const navLinkClass = ({ isActive }) =>
  `rounded-full px-4 py-2 text-sm font-medium transition ${
    isActive
      ? 'bg-slate-900 text-white shadow-sm'
      : 'text-slate-600 hover:bg-slate-900/5 hover:text-slate-900'
  }`;

const mobileLinkClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
    isActive
      ? 'bg-slate-900 text-white shadow-md shadow-slate-900/15'
      : 'text-slate-700 hover:bg-slate-100'
  }`;

export default function Navbar({ user, onLogout }) {
  const [supportUnread, setSupportUnread] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  // Закрываем меню при переходе на другую страницу
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Блокируем скролл страницы, пока открыто мобильное меню
  useEffect(() => {
    if (!mobileOpen) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [mobileOpen]);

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

        {/* Навигация для десктопа */}
        <nav className="hidden items-center gap-1 md:flex">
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
          <div className="hidden items-center gap-3 md:flex">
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
          <span className="hidden text-sm font-medium text-slate-500 md:block">
            Бронирование по QR
          </span>
        )}

        {/* Кнопка бургер-меню на мобильных */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label={mobileOpen ? 'Закрыть меню' : 'Открыть меню'}
          aria-expanded={mobileOpen}
          className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          {supportUnread > 0 && !mobileOpen && (
            <span className="absolute -right-1 -top-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white shadow-sm">
              {supportUnread > 99 ? '99+' : supportUnread}
            </span>
          )}
        </button>
      </div>

      {/* Мобильное меню */}
      {mobileOpen && (
        <div className="md:hidden">
          <div
            className="fixed inset-0 top-16 z-20 bg-slate-950/40 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute inset-x-0 top-16 z-30 max-h-[calc(100vh-4rem)] overflow-y-auto border-b border-slate-200 bg-white px-4 pb-6 pt-4 shadow-2xl shadow-slate-900/10">
            <div className="-mx-1 space-y-1">
              <NavLink to="/" end className={mobileLinkClass}>
                <Home className="h-4 w-4" />
                <span>Главная</span>
              </NavLink>
              <NavLink to="/rules" className={mobileLinkClass}>
                <Scale className="h-4 w-4" />
                <span>Правила</span>
              </NavLink>
              <NavLink to="/my-places" className={mobileLinkClass}>
                <MapPin className="h-4 w-4" />
                <span>Мои места</span>
              </NavLink>
              {user?.role === 'admin' && (
                <NavLink to="/admin" className={mobileLinkClass}>
                  <span className="relative inline-flex w-full items-center gap-3">
                    <ShieldAlert className="h-4 w-4" />
                    <span>Админ-панель</span>
                    {supportUnread > 0 && (
                      <span className="ml-auto rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold leading-none text-white">
                        {supportUnread > 99 ? '99+' : supportUnread}
                      </span>
                    )}
                  </span>
                </NavLink>
              )}
            </div>

            <div className="mt-4 border-t border-slate-100 pt-4">
              {user ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-4 py-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-violet-600 shadow-sm">
                      <LayoutDashboard className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-slate-900">
                        {user.name}
                      </div>
                      <div className="truncate text-xs text-slate-500">{user.email}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onLogout();
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Выйти</span>
                  </button>
                </div>
              ) : (
                <p className="px-1 text-sm font-medium text-slate-500">Бронирование по QR</p>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
