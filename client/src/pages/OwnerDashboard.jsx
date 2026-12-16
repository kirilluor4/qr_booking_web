// Кабинет «Мои места»: список мест владельца, создание мест, управление бронями.
import React, { useEffect, useState } from 'react';
import { Plus, Loader2, MapPin } from 'lucide-react';
import { apiRequest } from '../api';
import CreatePlaceModal from '../components/CreatePlaceModal';
import PlaceCardOwner from '../components/PlaceCardOwner';

export default function OwnerDashboard({ user }) {
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  async function loadPlaces() {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/places/my');
      setPlaces(data.places || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPlaces();
  }, []);

  function handleCreated(newPlace) {
    setPlaces((prev) => [newPlace, ...prev]);
  }

  async function handleDeletePlace(placeId) {
    if (!window.confirm('Удалить это место и все связанные с ним бронирования?')) return;
    try {
      await apiRequest(`/places/${placeId}`, { method: 'DELETE' });
      setPlaces((prev) => prev.filter((p) => p.id !== placeId));
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleSaveSettings(placeId, settings) {
    const data = await apiRequest(`/places/${placeId}`, {
      method: 'PATCH',
      body: JSON.stringify(settings),
    });
    setPlaces((prev) =>
      prev.map((p) =>
        p.id === placeId ? { ...p, ...data.place, bookings: p.bookings } : p
      )
    );
    return data.place;
  }

  async function handleCancelBooking(bookingId) {
    try {
      const data = await apiRequest(`/bookings/${bookingId}/cancel`, { method: 'PATCH' });
      setPlaces((prev) =>
        prev.map((place) => ({
          ...place,
          bookings: (place.bookings || []).map((b) =>
            b.id === bookingId ? { ...b, status: data.booking.status } : b
          ),
        }))
      );
    } catch (err) {
      alert(err.message);
    }
  }

  const totalConfirmed = places.reduce(
    (sum, p) => sum + (p.bookings || []).filter((b) => b.status === 'confirmed').length,
    0
  );

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pt-12">
      <div className="mb-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-violet-600">
            Кабинет владельца
          </span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Мои пространства
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-600 shadow-sm">
              Мест: <strong className="font-bold text-slate-900">{places.length}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-3.5 py-1.5 text-sm font-medium text-emerald-700">
              Активных броней: <strong className="font-bold">{totalConfirmed}</strong>
            </span>
          </div>
        </div>

        {(user?.role === 'owner' || user?.role === 'admin') && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/15 transition hover:bg-slate-800 hover:shadow-xl hover:shadow-slate-900/20"
          >
            <Plus className="h-4 w-4" />
            <span>Добавить место</span>
          </button>
        )}
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-24 text-sm font-medium text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-violet-600" />
          <span>Загрузка пространств...</span>
        </div>
      ) : places.length === 0 ? (
        <div className="rounded-[2rem] border border-dashed border-slate-300 bg-white/70 p-14 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
            <MapPin className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900">
            У вас пока нет добавленных мест
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">
            Создайте первое место — система автоматически сгенерирует ссылку и QR-код для гостей.
          </p>
          {(user?.role === 'owner' || user?.role === 'admin') && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/15 transition hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              <span>Создать первое место</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {places.map((place) => (
            <PlaceCardOwner
              key={place.id}
              place={place}
              onDeletePlace={handleDeletePlace}
              onCancelBooking={handleCancelBooking}
              onSaveSettings={handleSaveSettings}
            />
          ))}
        </div>
      )}

      {modalOpen && (
        <CreatePlaceModal onClose={() => setModalOpen(false)} onCreated={handleCreated} />
      )}
    </div>
  );
}
