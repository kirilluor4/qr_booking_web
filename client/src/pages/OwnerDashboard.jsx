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
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Мои пространства
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Мест: <strong className="text-slate-800">{places.length}</strong> · Активных броней:{' '}
            <strong className="text-slate-800">{totalConfirmed}</strong>
          </p>
        </div>

        {(user?.role === 'owner' || user?.role === 'admin') && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-fuchsia-700 hover:to-pink-600"
          >
            <Plus className="h-4 w-4" />
            <span>Добавить место</span>
          </button>
        )}
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-slate-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-fuchsia-600" />
          <span>Загрузка пространств...</span>
        </div>
      ) : places.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-fuchsia-50 text-fuchsia-600">
            <MapPin className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900">У вас пока нет добавленных мест</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            Создайте первое место — система автоматически сгенерирует ссылку и QR-код для гостей.
          </p>
          {(user?.role === 'owner' || user?.role === 'admin') && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-pink-500 px-4 py-2.5 text-sm font-semibold text-white hover:from-fuchsia-700 hover:to-pink-600"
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
