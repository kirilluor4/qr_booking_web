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
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#d9a37a]">
            Кабинет владельца
          </span>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-emerald-50 sm:text-4xl">
            Мои пространства
          </h1>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="chip-muted !px-3.5 !py-1.5 !text-sm">
              Мест: <strong className="font-bold text-emerald-50">{places.length}</strong>
            </span>
            <span className="chip-success !px-3.5 !py-1.5 !text-sm">
              Активных броней: <strong className="font-bold">{totalConfirmed}</strong>
            </span>
          </div>
        </div>

        {(user?.role === 'owner' || user?.role === 'admin') && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="btn-bronze"
          >
            <Plus className="h-4 w-4" />
            <span>Добавить место</span>
          </button>
        )}
      </div>

      {error && <div className="alert-error mb-6">{error}</div>}

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-24 text-sm font-medium text-emerald-100/55">
          <Loader2 className="h-5 w-5 animate-spin text-[#d9a37a]" />
          <span>Загрузка пространств...</span>
        </div>
      ) : places.length === 0 ? (
        <div className="rounded-[2rem] border border-dashed border-white/15 bg-white/[0.03] p-14 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#d9a37a]/15 text-[#e3b58e]">
            <MapPin className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-bold tracking-tight text-emerald-50">
            У вас пока нет добавленных мест
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-emerald-100/55">
            Создайте первое место — система автоматически сгенерирует ссылку и QR-код для гостей.
          </p>
          {(user?.role === 'owner' || user?.role === 'admin') && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="btn-bronze mt-6"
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
