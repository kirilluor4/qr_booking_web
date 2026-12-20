// Корневой компонент: маршруты страниц, проверка сессии и общий каркас (навигация + подвал).
import React, { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { apiRequest, getToken, setToken } from './api';
import Navbar from './components/Navbar';
import AuthView from './components/AuthView';
import SupportWidget from './components/SupportWidget';
import HomePage from './pages/HomePage';
import RulesPage from './pages/RulesPage';
import OwnerDashboard from './pages/OwnerDashboard';
import AdminDashboard from './pages/AdminDashboard';
import PublicPlacePage from './pages/PublicPlacePage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import VerifyEmailPage from './pages/VerifyEmailPage';
import ProfilePage from './pages/ProfilePage';
import EmailVerificationBanner from './components/EmailVerificationBanner';

function OwnerArea({ user, setUser }) {
  return user ? (
    <OwnerDashboard user={user} />
  ) : (
    <AuthView onAuthSuccess={(loggedUser) => setUser(loggedUser)} />
  );
}

function AdminArea() {
  return <AdminDashboard />;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    async function checkSession() {
      const token = getToken();
      if (!token) {
        setCheckingAuth(false);
        return;
      }
      try {
        const data = await apiRequest('/auth/me');
        setUser(data.user);
      } catch {
        setToken(null);
        setUser(null);
      } finally {
        setCheckingAuth(false);
      }
    }
    checkSession();

    // Обновление данных пользователя после подтверждения почты в другой вкладке/окне
    const handleAuthChanged = () => checkSession();
    window.addEventListener('auth-changed', handleAuthChanged);
    return () => window.removeEventListener('auth-changed', handleAuthChanged);
  }, []);

  function handleLogout() {
    setToken(null);
    setUser(null);
  }

  return (
    <BrowserRouter>
      <div className="app-bg relative flex min-h-screen flex-col text-ink">
        {/* Мягкие фоновые свечения для глубины */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute -top-40 left-1/2 h-[520px] w-[860px] -translate-x-1/2 rounded-full bg-emerald-700/20 blur-3xl" />
          <div className="absolute -right-24 top-24 h-72 w-72 rounded-full bg-[#d9a37a]/10 blur-3xl" />
        </div>

        <Navbar user={user} onLogout={handleLogout} />

        {user && !user.email_verified && <EmailVerificationBanner user={user} />}

        <main className="flex-1">
          {checkingAuth ? (
            <div className="flex min-h-[60vh] items-center justify-center gap-2 text-sm font-medium text-faint/60">
              <Loader2 className="h-5 w-5 animate-spin text-[#d9a37a]" />
              <span>Проверка сессии...</span>
            </div>
          ) : (
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/rules" element={<RulesPage />} />
              <Route path="/my-places" element={<OwnerArea user={user} setUser={setUser} />} />
              <Route path="/admin" element={user?.role === 'admin' ? <AdminArea /> : <OwnerArea user={user} setUser={setUser} />} />
              <Route path="/place/:id" element={<PublicPlacePage user={user} />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />
              <Route
                path="/profile"
                element={
                  user ? (
                    <ProfilePage user={user} onUserUpdated={(u) => setUser(u)} />
                  ) : (
                    <AuthView onAuthSuccess={(loggedUser) => setUser(loggedUser)} />
                  )
                }
              />
            </Routes>
          )}
        </main>

        <SupportWidget user={user} />
      </div>
    </BrowserRouter>
  );
}
