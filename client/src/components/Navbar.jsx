// Верхняя навигация сайта: главная, правила, «Мои места», админ-панель и выход.
import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { QrCode, LogOut, LayoutDashboard, ShieldAlert } from 'lucide-react';

const navLinkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive
      ? 'bg-gradient-to-r from-fuchsia-100 to-pink-100 text-fuchsia-700'
      : 'text-slate-600 hover:bg-white/70 hover:text-slate-900'
  }`;

export default function Navbar({ user, onLogout }) {
  return (
    <header className="sticky top-0 z-30 border-b border-pink-200/70 bg-white/70 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 font-semibold text-slate-900">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-500 via-pink-500 to-orange-400 text-white shadow-md">
            <QrCode className="h-5 w-5" />
          </span>
          <span className="hidden bg-gradient-to-r from-fuchsia-600 to-orange-500 bg-clip-text text-lg tracking-tight text-transparent sm:inline">
            QR-Space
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
            <div className="hidden items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-sm text-slate-700 lg:flex">
              <LayoutDashboard className="h-4 w-4 text-fuchsia-600" />
              <span>{user.name}</span>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Выйти</span>
            </button>
          </div>
        ) : (
          <span className="hidden text-xs font-medium text-slate-500 sm:block sm:text-sm">
            Бронирование по QR
          </span>
        )}
      </div>
    </header>
  );
}
