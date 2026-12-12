import React from 'react';
import { Link } from 'react-router-dom';
import { QrCode, LogOut, LayoutDashboard } from 'lucide-react';

export default function Navbar({ user, onLogout }) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 font-semibold text-slate-900">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <QrCode className="h-5 w-5" />
          </span>
          <span className="text-lg tracking-tight">QR-Space</span>
        </Link>

        {user ? (
          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-sm text-slate-700 sm:flex">
              <LayoutDashboard className="h-4 w-4 text-indigo-600" />
              <span>{user.name}</span>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <LogOut className="h-4 w-4" />
              <span>Выйти</span>
            </button>
          </div>
        ) : (
          <span className="text-xs font-medium text-slate-500 sm:text-sm">
            Бронирование по QR
          </span>
        )}
      </div>
    </header>
  );
}
