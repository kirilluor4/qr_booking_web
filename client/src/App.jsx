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
  }, []);

  function handleLogout() {
    setToken(null);
    setUser(null);
  }

  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col bg-gradient-to-b from-sky-100 via-pink-100 to-orange-50 text-slate-900">
        <Navbar user={user} onLogout={handleLogout} />

        <main className="flex-1">
          {checkingAuth ? (
            <div className="flex min-h-[60vh] items-center justify-center text-slate-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-fuchsia-600" />
              <span>Проверка сессии...</span>
            </div>
          ) : (
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/rules" element={<RulesPage />} />
              <Route path="/my-places" element={<OwnerArea user={user} setUser={setUser} />} />
              <Route path="/admin" element={user?.role === 'admin' ? <AdminArea /> : <OwnerArea user={user} setUser={setUser} />} />
              <Route path="/place/:id" element={<PublicPlacePage />} />
            </Routes>
          )}
        </main>

        <SupportWidget user={user} />
      </div>
    </BrowserRouter>
  );
}
