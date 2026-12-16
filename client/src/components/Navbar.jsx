// Верхняя навигация сайта: главная, правила, «Мои места», админ-панель и выход.
import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { QrCode, LogOut, LayoutDashboard, ShieldAlert } from 'lucide-react';

const navLinkClass = ({ isActive }) =>
  `rounded-full px-4 py-2 text-sm font-medium transition ${
    isActive
      ? 'bg-slate-900 text-white shadow-sm'
      : 'text-slate-600 hover:bg-slate-900/5 hover:text-slate-900'
  }`;

export default function Navbar({ user, onLogout }) {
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
              <span className="inline-flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4" />
                <span className="hidden sm:inline">Админ-панель</span>
                <span className="sm:hidden">Админ</span>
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
