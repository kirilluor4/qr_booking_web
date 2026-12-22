// Корневой компонент: маршруты страниц, проверка сессии и общий каркас (навигация + подвал).
import React, { useEffect, useState } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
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
import AfishaPage from './pages/AfishaPage';
import EmailVerificationBanner from './components/EmailVerificationBanner';

function OwnerArea({ user, setUser }) {
  return user ? (
    <OwnerDashboard user={user} />
  ) : (
    <AuthView onAuthSuccess={(loggedUser) => setUser(loggedUser)} />
  );
}

// Доступ к админ-панели: только администратор (роль проверяется и на сервере)
function AdminArea({ user, setUser }) {
  if (!user) {
    return <AuthView onAuthSuccess={(loggedUser) => setUser(loggedUser)} />;
  }
  if (user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="panel p-10">
          <span className="chip-danger">Доступ запрещён</span>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-ink">
            Раздел только для администраторов
          </h1>
          <p className="mt-2 text-sm text-faint/55">
            У вашего аккаунта нет прав для просмотра админ-панели.
          </p>
          <Link to="/" className="btn-bronze mt-6">
            На главную
          </Link>
        </div>
      </div>
    );
  }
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
        {/* Многослойный фон: сетка, цветные «сияния» и тёплые блики */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          <div className="app-grid absolute inset-0" />
          <div className="app-aurora absolute -top-48 left-[-10%] h-[560px] w-[720px] rounded-full bg-emerald-500/20 blur-3xl" />
          <div className="app-aurora-delayed absolute -right-32 top-10 h-[460px] w-[460px] rounded-full bg-[#f59e0b]/15 blur-3xl" />
          <div className="app-aurora-delayed absolute bottom-[-14%] left-[22%] h-[520px] w-[620px] rounded-full bg-sky-500/10 blur-3xl" />
          <div className="app-aurora absolute bottom-[-18%] right-[8%] h-[420px] w-[420px] rounded-full bg-rose-500/10 blur-3xl" />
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
              <Route path="/afisha" element={<AfishaPage user={user} />} />
              <Route path="/rules" element={<RulesPage />} />
              <Route path="/my-places" element={<OwnerArea user={user} setUser={setUser} />} />
              <Route path="/admin" element={<AdminArea user={user} setUser={setUser} />} />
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
