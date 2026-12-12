import React, { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { apiRequest, getToken, setToken } from './api';
import Navbar from './components/Navbar';
import AuthView from './components/AuthView';
import OwnerDashboard from './pages/OwnerDashboard';
import PublicPlacePage from './pages/PublicPlacePage';

function OwnerArea({ user, setUser }) {
  return user ? (
    <OwnerDashboard />
  ) : (
    <AuthView onAuthSuccess={(loggedUser) => setUser(loggedUser)} />
  );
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
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <Navbar user={user} onLogout={handleLogout} />

        {checkingAuth ? (
          <div className="flex min-h-[60vh] items-center justify-center text-slate-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-indigo-600" />
            <span>Проверка сессии...</span>
          </div>
        ) : (
          <Routes>
            <Route path="/" element={<OwnerArea user={user} setUser={setUser} />} />
            <Route path="/place/:id" element={<PublicPlacePage />} />
          </Routes>
        )}
      </div>
    </BrowserRouter>
  );
}
