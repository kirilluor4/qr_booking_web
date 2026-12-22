// Верхняя навигация сайта: главная, правила, «Мои места», админ-панель и выход.
// На мобильных устройствах меню сворачивается в бургер.
import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  LogOut,
  LayoutDashboard,
  ShieldAlert,
  Menu,
  X,
  Home,
  Scale,
  MapPin,
  Sun,
  Moon,
  UserRound,
  Ticket,
} from 'lucide-react';
import { apiRequest } from '../api';

// Переключение светлой/тёмной темы с сохранением выбора
function useTheme() {
  const [light, setLight] = useState(() => {
    try {
      return localStorage.getItem('theme') === 'light';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('theme-light', light);
    try {
      localStorage.setItem('theme', light ? 'light' : 'dark');
    } catch {
      // приватный режим — просто не сохраняем
    }
  }, [light]);

  return { light, toggle: () => setLight((v) => !v) };
}

const navLinkClass = ({ isActive }) =>
  `nav-pill ${
    isActive
      ? 'bronze font-semibold text-[#24130a] shadow-[0_10px_24px_-12px_rgba(217,163,122,0.7)]'
      : 'text-faint/70 hover:bg-card/[0.06] hover:text-ink'
  }`;

const mobileLinkClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
    isActive
      ? 'bronze text-[#24130a] shadow-[0_10px_24px_-12px_rgba(217,163,122,0.7)]'
      : 'text-faint/75 hover:bg-card/[0.06] hover:text-ink'
  }`;

export default function Navbar({ user, onLogout }) {
  const [supportUnread, setSupportUnread] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { light, toggle } = useTheme();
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
    <header className="sticky top-0 z-30 border-b border-line/10 bg-shell/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 font-semibold text-ink">
          <span className="bronze flex h-9 w-9 items-center justify-center rounded-xl text-[#24130a] shadow-[0_10px_24px_-10px_rgba(217,163,122,0.7)]">
            <MapPin className="h-5 w-5" />
          </span>
          <span className="hidden font-display text-lg font-semibold tracking-tight sm:inline">
            Лока<span className="bronze-text">ция</span>
          </span>
        </Link>

        {/* Навигация для десктопа */}
        <nav className="hidden items-center gap-1 md:flex">
          <NavLink to="/" end className={navLinkClass}>
            Главная
          </NavLink>
          <NavLink to="/afisha" className={navLinkClass}>
            Афиша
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
                  <span className="absolute -right-3 -top-2 inline-flex min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white shadow-sm ring-2 ring-shell">
                    {supportUnread > 99 ? '99+' : supportUnread}
                  </span>
                )}
              </span>
            </NavLink>
          )}
        </nav>

        {user ? (
          <div className="hidden items-center gap-3 md:flex">
            <Link
              to="/profile"
              className="hidden items-center gap-2 rounded-full border border-line/10 bg-card/[0.05] px-3.5 py-1.5 text-sm font-medium text-faint/80 transition hover:border-[#d9a37a]/40 hover:text-ink lg:flex"
              title="Открыть профиль"
            >
              <LayoutDashboard className="h-4 w-4 text-[#d9a37a]" />
              <span className="max-w-[160px] truncate">{user.name}</span>
            </Link>
            <button
              type="button"
              onClick={toggle}
              aria-label={light ? 'Включить тёмную тему' : 'Включить светлую тему'}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-line/10 bg-card/[0.05] text-faint/70 transition hover:border-[#d9a37a]/40 hover:text-ink"
            >
              {light ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="btn-outline !rounded-full !px-4 !py-2"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Выйти</span>
            </button>
          </div>
        ) : (
          <div className="hidden items-center gap-3 md:flex">
            <button
              type="button"
              onClick={toggle}
              aria-label={light ? 'Включить тёмную тему' : 'Включить светлую тему'}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-line/10 bg-card/[0.05] text-faint/70 transition hover:border-[#d9a37a]/40 hover:text-ink"
            >
              {light ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
            <span className="hidden text-sm font-medium text-faint/50 md:block">
              Бронирование и афиша
            </span>
          </div>
        )}

        {/* Кнопка бургер-меню на мобильных */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label={mobileOpen ? 'Закрыть меню' : 'Открыть меню'}
          aria-expanded={mobileOpen}
          className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-line/10 bg-card/[0.05] text-ink transition hover:bg-card/10 md:hidden"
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
            className="fixed inset-0 top-16 z-20 bg-deep/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute inset-x-0 top-16 z-30 max-h-[calc(100vh-4rem)] overflow-y-auto border-b border-line/10 bg-shell px-4 pb-6 pt-4 shadow-2xl shadow-black/50">
            <div className="-mx-1 space-y-1">
              <NavLink to="/" end className={mobileLinkClass}>
                <Home className="h-4 w-4" />
                <span>Главная</span>
              </NavLink>
              <NavLink to="/afisha" className={mobileLinkClass}>
                <Ticket className="h-4 w-4" />
                <span>Афиша</span>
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

            <div className="mt-4 border-t border-line/10 pt-4">
              {user ? (
                <div className="space-y-3">
                  <Link
                    to="/profile"
                    className="flex items-center gap-3 rounded-xl bg-card/[0.05] px-4 py-3 transition hover:bg-card/10"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#d9a37a]/15 text-[#e3b58e]">
                      <UserRound className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-ink">
                        {user.name}
                      </div>
                      <div className="truncate text-xs text-faint/50">{user.email}</div>
                    </div>
                    <span className="ml-auto text-xs font-semibold text-[#d9a37a]">Профиль</span>
                  </Link>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={toggle}
                      className="btn-outline flex-1 !py-3"
                    >
                      {light ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                      <span>{light ? 'Тёмная тема' : 'Светлая тема'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        onLogout();
                      }}
                      className="btn-outline flex-1 !py-3"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Выйти</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="px-1 text-sm font-medium text-faint/50">Бронирование и афиша</p>
                  <button type="button" onClick={toggle} className="btn-outline w-full !py-3">
                    {light ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                    <span>{light ? 'Тёмная тема' : 'Светлая тема'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
