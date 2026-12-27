import React, { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '../../services/api';

interface DateRangeCalendarProps {
  checkIn: string;
  checkOut: string;
  onChange: (checkIn: string, checkOut: string) => void;
  propertyId?: string;
  monthsToShow?: 1 | 2;
}

const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const MONTHS_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

function toIsoDate(year: number, monthIdx: number, day: number): string {
  return `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function getTodayBogotaIso(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Bogota',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function getMonthKey(year: number, monthIdx: number): string {
  return `${year}-${String(monthIdx + 1).padStart(2, '0')}`;
}

function shiftMonth(year: number, monthIdx: number, delta: number): [number, number] {
  const total = year * 12 + monthIdx + delta;
  return [Math.floor(total / 12), ((total % 12) + 12) % 12];
}

function diffDays(a: string, b: string): number {
  const t1 = Date.parse(`${a}T00:00:00Z`);
  const t2 = Date.parse(`${b}T00:00:00Z`);
  return Math.round((t2 - t1) / 86400000);
}

export const DateRangeCalendar: React.FC<DateRangeCalendarProps> = ({
  checkIn,
  checkOut,
  onChange,
  propertyId,
  monthsToShow = 1,
}) => {
  const todayIso = useMemo(() => getTodayBogotaIso(), []);
  const [baseYear, setBaseYear] = useState<number>(() => Number(todayIso.slice(0, 4)));
  const [baseMonth, setBaseMonth] = useState<number>(() => Number(todayIso.slice(5, 7)) - 1);
  const [hoverDate, setHoverDate] = useState<string>('');
  const [awaitingCheckOut, setAwaitingCheckOut] = useState<boolean>(false);

  const [fullyBooked, setFullyBooked] = useState<Set<string>>(new Set());
  const [partialDates, setPartialDates] = useState<Record<string, number>>({});
  const [totalCabins, setTotalCabins] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);

  const monthKey = getMonthKey(baseYear, baseMonth);
  const minMonthKey = todayIso.slice(0, 7);
  const canGoPrev = monthKey > minMonthKey;

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getAvailabilityCalendar(monthKey, monthsToShow, propertyId)
      .then((data) => {
        if (!active || !data) return;
        const blocked = propertyId && Array.isArray(data.propertyBusyDates)
          ? data.propertyBusyDates
          : data.fullyBookedDates;
        setFullyBooked(new Set(blocked || []));
        setPartialDates(data.partialDates || {});
        setTotalCabins(data.totalActiveProperties || 0);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [monthKey, monthsToShow, propertyId]);

  const hasBlockedNightBetween = (startIso: string, endIso: string): boolean => {
    for (const date of fullyBooked) {
      if (date >= startIso && date < endIso) return true;
    }
    return false;
  };

  const handleDayClick = (iso: string) => {
    if (iso < todayIso) return;

    if (!awaitingCheckOut || !checkIn || iso <= checkIn) {
      if (fullyBooked.has(iso)) return;
      onChange(iso, '');
      setAwaitingCheckOut(true);
      setHoverDate('');
      return;
    }

    if (hasBlockedNightBetween(checkIn, iso)) {
      if (!fullyBooked.has(iso)) {
        onChange(iso, '');
        setAwaitingCheckOut(true);
      }
      return;
    }

    onChange(checkIn, iso);
    setAwaitingCheckOut(false);
    setHoverDate('');
  };

  const effectiveEnd = awaitingCheckOut && hoverDate && hoverDate > checkIn ? hoverDate : checkOut;
  const nights = checkIn && checkOut && checkOut > checkIn ? diffDays(checkIn, checkOut) : 0;

  const renderMonth = (offset: number) => {
    const [year, monthIdx] = shiftMonth(baseYear, baseMonth, offset);
    const firstDay = new Date(Date.UTC(year, monthIdx, 1)).getUTCDay();
    const startBlank = (firstDay + 6) % 7; // Monday first
    const daysInMonth = new Date(Date.UTC(year, monthIdx + 1, 0)).getUTCDate();

    const cells: (string | null)[] = [];
    for (let i = 0; i < startBlank; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(toIsoDate(year, monthIdx, d));

    return (
      <div key={`${year}-${monthIdx}`} className="flex-1 min-w-[260px]">
        <div className="text-center text-sm font-medium text-[#F6F3EC] mb-3 tracking-wide">
          {MONTHS_ES[monthIdx]} {year}
        </div>
        <div className="grid grid-cols-7 gap-1 mb-1">
          {WEEKDAYS.map((wd, idx) => (
            <div key={idx} className="text-center text-[11px] uppercase tracking-wider text-[#F6F3EC]/45 py-1">
              {wd}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((iso, idx) => {
            if (!iso) return <div key={`b-${idx}`} className="h-9" />;
            const isPast = iso < todayIso;
            const isBlockedNight = fullyBooked.has(iso);
            const isStart = iso === checkIn;
            const isEnd = Boolean(checkOut) && iso === checkOut;
            const inRange = Boolean(checkIn && effectiveEnd && iso > checkIn && iso < effectiveEnd);
            const isPartial = !isBlockedNight && Boolean(partialDates[iso]);

            // Allow clicking a blocked day ONLY if it's a valid checkout date directly after unblocked nights
            const allowAsCheckout =
              awaitingCheckOut && Boolean(checkIn) && iso > checkIn && !hasBlockedNightBetween(checkIn, iso);
            const disabled = isPast || (isBlockedNight && !allowAsCheckout);

            let cellClass = 'text-[#F6F3EC]/90 hover:bg-white/12';
            if (isPast) {
              cellClass = 'text-[#F6F3EC]/25 cursor-not-allowed';
            } else if (isBlockedNight && !allowAsCheckout) {
              cellClass = 'text-[#F6F3EC]/30 line-through decoration-[#B85A3A]/70 cursor-not-allowed';
            } else if (isStart || isEnd) {
              cellClass = 'bg-[#F6F3EC] text-[#11221E] font-semibold';
            } else if (inRange) {
              cellClass = 'bg-[#D49A3A]/25 text-[#F6F3EC]';
            }

            return (
              <button
                key={iso}
                type="button"
                disabled={disabled}
                onClick={() => handleDayClick(iso)}
                onMouseEnter={() => {
                  if (awaitingCheckOut && !disabled) setHoverDate(iso);
                }}
                onMouseLeave={() => setHoverDate('')}
                title={
                  isBlockedNight
                    ? 'Sin disponibilidad'
                    : isPartial && totalCabins > 0
                    ? `${totalCabins - partialDates[iso]} cabaña(s) disponible(s)`
                    : 'Disponible'
                }
                className={`relative h-9 rounded-full text-sm tabular-nums transition-colors duration-150 flex items-center justify-center ${cellClass} ${disabled ? '' : 'cursor-pointer active:scale-95'}`}
              >
                {Number(iso.slice(8, 10))}
                {isPartial && !isStart && !isEnd && !isPast && (
                  <span className="absolute bottom-1 w-1 h-1 rounded-full bg-[#D49A3A]" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="rounded-3xl bg-[#0A110F]/95 border border-white/15 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.55)] backdrop-blur-xl">
      <div className="flex items-center justify-between mb-4">
        <button
          type="button"
          disabled={!canGoPrev}
          onClick={() => {
            const [y, m] = shiftMonth(baseYear, baseMonth, -1);
            setBaseYear(y);
            setBaseMonth(m);
          }}
          aria-label="Mes anterior"
          className="w-8 h-8 rounded-full border border-white/15 flex items-center justify-center text-[#F6F3EC] hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronLeft size={16} />
        </button>

        <div className="text-xs text-[#F6F3EC]/65 tabular-nums">
          {loading
            ? 'Actualizando disponibilidad...'
            : awaitingCheckOut
            ? 'Elige la fecha de salida'
            : nights > 0
            ? `${nights} ${nights === 1 ? 'noche seleccionada' : 'noches seleccionadas'}`
            : 'Elige llegada y salida'}
        </div>

        <button
          type="button"
          onClick={() => {
            const [y, m] = shiftMonth(baseYear, baseMonth, 1);
            setBaseYear(y);
            setBaseMonth(m);
          }}
          aria-label="Mes siguiente"
          className="w-8 h-8 rounded-full border border-white/15 flex items-center justify-center text-[#F6F3EC] hover:bg-white/10 cursor-pointer"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      <div className={`flex flex-col ${monthsToShow === 2 ? 'md:flex-row gap-6' : ''}`}>
        {renderMonth(0)}
        {monthsToShow === 2 && renderMonth(1)}
      </div>

      <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-[#F6F3EC]/60">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#F6F3EC]" /> Seleccionada
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-[#D49A3A]" /> Ocupación parcial
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="line-through decoration-[#B85A3A]/70 text-[#F6F3EC]/45">12</span> Sin cupo
        </span>
      </div>
    </div>
  );
};
