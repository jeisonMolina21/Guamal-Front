import React, { useState, useEffect } from 'react';
import { useStore } from '@nanostores/react';
import { reservationStore } from '../../store/reservationStore';
import { getAvailableCapacity } from '../../utils/bookingEngine';
import { isBookingModalOpen } from '../../store/uiStore';
import { ArrowRight } from 'lucide-react';

export const BookingSearch: React.FC<{ isModal?: boolean; onSearchComplete?: () => void }> = ({
  isModal = false,
  onSearchComplete,
}) => {
  const state = useStore(reservationStore);

  const getTomorrowStr = (daysAhead = 1) => {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    return d.toISOString().split('T')[0];
  };

  const [checkIn, setCheckIn] = useState(state.checkInDate || getTomorrowStr(1));
  const [checkOut, setCheckOut] = useState(state.checkOutDate || getTomorrowStr(3));
  const [guests, setGuests] = useState(state.guestsCount || '2');
  const [maxCapacity, setMaxCapacity] = useState<number>(15);

  useEffect(() => {
    let isMounted = true;
    async function updateCapacity() {
      if (checkIn && checkOut) {
        const capacity = await getAvailableCapacity(checkIn, checkOut);
        if (isMounted) {
          const cap = capacity > 0 ? capacity : 15;
          setMaxCapacity(cap);
          if (parseInt(guests, 10) > cap && cap > 0) {
            setGuests(cap.toString());
          }
        }
      } else if (isMounted) {
        setMaxCapacity(15);
      }
    }
    updateCapacity();
    return () => {
      isMounted = false;
    };
  }, [checkIn, checkOut]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    reservationStore.set({
      ...state,
      checkInDate: checkIn || getTomorrowStr(1),
      checkOutDate: checkOut || getTomorrowStr(3),
      guestsCount: guests || '2',
    });

    if (onSearchComplete) {
      onSearchComplete();
    } else {
      isBookingModalOpen.set(true);
    }
  };

  const fieldClasses = isModal
    ? 'bg-white/[0.06] border border-white/15 focus-within:border-[#D49A3A] text-[#F6F3EC]'
    : 'bg-[#0A110F]/75 backdrop-blur-xl border border-white/20 focus-within:border-[#D49A3A] text-[#F6F3EC]';

  const labelClasses = 'block text-sm text-[#F6F3EC]/65 mb-1';
  const inputClasses =
    'w-full bg-transparent text-base font-normal text-[#F6F3EC] focus:outline-none [color-scheme:dark] tabular-nums';

  return (
    <div className={isModal ? 'w-full' : 'w-full max-w-4xl mx-auto'}>
      <form
        onSubmit={handleSearch}
        className={
          isModal
            ? 'flex flex-col gap-3.5'
            : 'grid grid-cols-1 md:grid-cols-12 gap-3 p-3 rounded-3xl bg-[#0A110F]/60 backdrop-blur-xl border border-white/15'
        }
      >
        <div
          className={`${isModal ? '' : 'md:col-span-3'} rounded-2xl px-4 py-3 transition-colors duration-180 ${fieldClasses}`}
        >
          <label htmlFor="bs-checkin" className={labelClasses}>
            Entrada
          </label>
          <input
            id="bs-checkin"
            type="date"
            value={checkIn}
            onChange={(e) => setCheckIn(e.target.value)}
            className={inputClasses}
            required
          />
        </div>

        <div
          className={`${isModal ? '' : 'md:col-span-3'} rounded-2xl px-4 py-3 transition-colors duration-180 ${fieldClasses}`}
        >
          <label htmlFor="bs-checkout" className={labelClasses}>
            Salida
          </label>
          <input
            id="bs-checkout"
            type="date"
            value={checkOut}
            onChange={(e) => setCheckOut(e.target.value)}
            className={inputClasses}
            required
          />
        </div>

        <div
          className={`${isModal ? '' : 'md:col-span-3'} rounded-2xl px-4 py-3 transition-colors duration-180 ${fieldClasses}`}
        >
          <label htmlFor="bs-guests" className={labelClasses}>
            Huéspedes
          </label>
          <select
            id="bs-guests"
            value={guests}
            onChange={(e) => setGuests(e.target.value)}
            disabled={maxCapacity === 0}
            className={inputClasses}
          >
            {maxCapacity > 0 ? (
              Array.from({ length: maxCapacity }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n} className="bg-[#0A110F] text-[#F6F3EC]">
                  {n} {n === 1 ? 'persona' : 'personas'}
                </option>
              ))
            ) : (
              <option value="1" className="bg-[#0A110F] text-[#F6F3EC]">
                -
              </option>
            )}
          </select>
        </div>

        <button
          type="submit"
          className={`btn-editorial ${isModal ? 'w-full mt-2 py-4' : 'md:col-span-3 py-4'} rounded-full bg-[#F6F3EC] hover:bg-white text-[#11221E] font-medium text-sm px-6 flex items-center justify-center gap-2 cursor-pointer`}
        >
          <span>Ver disponibilidad</span>
          <ArrowRight size={15} />
        </button>
      </form>
    </div>
  );
};
