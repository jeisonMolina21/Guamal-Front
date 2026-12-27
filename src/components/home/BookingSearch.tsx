import React, { useState, useEffect, useRef, useId } from 'react';
import { useStore } from '@nanostores/react';
import { reservationStore } from '../../store/reservationStore';
import { getAvailableCapacity } from '../../utils/bookingEngine';
import { isBookingModalOpen } from '../../store/uiStore';
import { ArrowRight, CalendarDays } from 'lucide-react';
import { DateRangeCalendar } from './../booking/DateRangeCalendar';
import { formatShortDateEs, getBogotaDateAhead } from '../../utils/formatters';

export const BookingSearch: React.FC<{
  isModal?: boolean;
  onSearchComplete?: () => void;
  propertyId?: string;
  redirectTo?: string;
}> = ({ isModal = false, onSearchComplete, propertyId, redirectTo }) => {
  const guestsSelectId = useId();
  const state = useStore(reservationStore);

  const [checkIn, setCheckIn] = useState(state.checkInDate || getBogotaDateAhead(1));
  const [checkOut, setCheckOut] = useState(state.checkOutDate || getBogotaDateAhead(3));
  const [guests, setGuests] = useState(state.guestsCount || '2');
  const [maxCapacity, setMaxCapacity] = useState<number>(15);
  const [calendarOpen, setCalendarOpen] = useState<boolean>(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let isMounted = true;
    async function updateCapacity() {
      if (checkIn && checkOut) {
        const capacity = await getAvailableCapacity(checkIn, checkOut);
        if (isMounted) {
          setMaxCapacity(capacity);
          if (capacity > 0 && parseInt(guests, 10) > capacity) {
            setGuests(capacity.toString());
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

  useEffect(() => {
    if (!calendarOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setCalendarOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCalendarOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [calendarOpen]);

  const handleRangeChange = (nextIn: string, nextOut: string) => {
    setCheckIn(nextIn);
    setCheckOut(nextOut);
    if (nextIn && nextOut && nextOut > nextIn) {
      setCalendarOpen(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const finalIn = checkIn || getBogotaDateAhead(1);
    const finalOut = checkOut && checkOut > finalIn ? checkOut : getBogotaDateAhead(3);

    reservationStore.set({
      ...state,
      checkInDate: finalIn,
      checkOutDate: finalOut,
      guestsCount: guests || '2',
    });

    if (onSearchComplete) {
      onSearchComplete();
    } else if (redirectTo) {
      window.location.href = redirectTo;
    } else {
      isBookingModalOpen.set(true);
    }
  };

  const fieldClasses = isModal
    ? 'bg-white/[0.06] border border-white/15 hover:border-white/30 focus-within:border-[#D49A3A] text-[#F6F3EC]'
    : 'bg-[#0A110F]/75 backdrop-blur-xl border border-white/20 hover:border-white/35 focus-within:border-[#D49A3A] text-[#F6F3EC]';

  const labelClasses = 'block text-xs text-[#F6F3EC]/60 mb-1';
  const inputClasses =
    'w-full bg-transparent text-base font-normal text-[#F6F3EC] focus:outline-none [color-scheme:dark] tabular-nums';

  return (
    <div ref={wrapRef} className={isModal ? 'w-full relative' : 'w-full max-w-4xl mx-auto relative'}>
      <form
        onSubmit={handleSearch}
        className={
          isModal
            ? 'flex flex-col gap-3.5'
            : 'grid grid-cols-1 md:grid-cols-12 gap-3 p-3 rounded-3xl bg-[#0A110F]/60 backdrop-blur-xl border border-white/15'
        }
      >
        <button
          type="button"
          onClick={() => setCalendarOpen((v) => !v)}
          className={`${isModal ? '' : 'md:col-span-3'} rounded-2xl px-4 py-3 text-left transition-colors duration-180 cursor-pointer ${fieldClasses}`}
          aria-expanded={calendarOpen}
        >
          <span className={labelClasses}>Entrada</span>
          <span className="flex items-center justify-between gap-2 text-base tabular-nums">
            <span>{formatShortDateEs(checkIn)}</span>
            <CalendarDays size={15} className="text-[#F6F3EC]/50 shrink-0" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => setCalendarOpen((v) => !v)}
          className={`${isModal ? '' : 'md:col-span-3'} rounded-2xl px-4 py-3 text-left transition-colors duration-180 cursor-pointer ${fieldClasses}`}
          aria-expanded={calendarOpen}
        >
          <span className={labelClasses}>Salida</span>
          <span className="flex items-center justify-between gap-2 text-base tabular-nums">
            <span>{formatShortDateEs(checkOut)}</span>
            <CalendarDays size={15} className="text-[#F6F3EC]/50 shrink-0" />
          </span>
        </button>

        <div
          className={`${isModal ? '' : 'md:col-span-3'} rounded-2xl px-4 py-3 transition-colors duration-180 ${fieldClasses}`}
        >
          <label htmlFor={guestsSelectId} className={labelClasses}>
            Huéspedes
          </label>
          <select
            id={guestsSelectId}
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
              <option value="0" className="bg-[#0A110F] text-[#F6F3EC]">
                Sin cupo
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

      {calendarOpen && (
        <div className={isModal ? 'mt-3 relative z-30' : 'mt-3 md:absolute md:left-0 md:right-auto md:w-[620px] z-40'}>
          <DateRangeCalendar
            checkIn={checkIn}
            checkOut={checkOut}
            onChange={handleRangeChange}
            propertyId={propertyId}
            monthsToShow={isModal ? 1 : 2}
          />
        </div>
      )}
    </div>
  );
};
