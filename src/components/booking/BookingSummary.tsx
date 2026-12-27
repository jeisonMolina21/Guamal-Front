import React, { useEffect, useState } from 'react';
import { useStore } from '@nanostores/react';
import { reservationStore, parseSelectedIds } from '../../store/reservationStore';
import { api, type Property, MOCK_PROPERTIES } from '../../services/api';
import { calcNights } from '../../utils/bookingEngine';

export const BookingSummary: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const state = useStore(reservationStore);
  const [hydrated, setHydrated] = useState(false);
  const [properties, setProperties] = useState<Property[]>([]);
  const [depositPercent, setDepositPercent] = useState<number>(50);

  useEffect(() => {
    setHydrated(true);
  }, []);

  const selectedIds = parseSelectedIds(state.selectedPropertyIds, state.selectedPropertyId);

  useEffect(() => {
    let alive = true;

    api.getPublicSettings().then((s) => {
      if (!alive) return;
      const pct = Number(s.min_deposit_percentage);
      if (Number.isFinite(pct) && pct > 0 && pct <= 100) setDepositPercent(pct);
    });

    if (selectedIds.length === 0) {
      setProperties([MOCK_PROPERTIES[0]]);
      return () => {
        alive = false;
      };
    }

    Promise.all(
      selectedIds.map(async (id) => {
        const fetched = await api.getProperty(id);
        return fetched || MOCK_PROPERTIES.find((p) => p.id === id) || null;
      })
    ).then((list) => {
      if (!alive) return;
      const valid = list.filter((p): p is Property => p !== null);
      setProperties(valid.length > 0 ? valid : [MOCK_PROPERTIES[0]]);
    });

    return () => {
      alive = false;
    };
  }, [state.selectedPropertyIds, state.selectedPropertyId]);

  if (!hydrated || !state.checkInDate || !state.checkOutDate) return null;

  const nights = calcNights(state.checkInDate, state.checkOutDate);
  if (nights < 1) {
    return (
      <div className="p-4 rounded-2xl bg-[#B85A3A]/15 border border-[#B85A3A]/40 text-sm text-[#F6F3EC]">
        La fecha de salida debe ser posterior a la fecha de llegada.
      </div>
    );
  }

  const displayProps = properties.length > 0 ? properties : [MOCK_PROPERTIES[0]];
  const isBundle = displayProps.length > 1;
  const nightlyTotal = displayProps.reduce((sum, p) => sum + Number(p.pricePerNight || p.basePrice || 0), 0);
  const totalCapacity = displayProps.reduce((sum, p) => sum + Number(p.capacity || 0), 0);
  const totalPrice = Math.round(nightlyTotal * nights);
  const depositAmount = Math.round((totalPrice * depositPercent) / 100);
  const balanceAtCheckIn = Math.max(0, totalPrice - depositAmount);

  const title = isBundle
    ? `Paquete (${displayProps.map((p) => p.name).join(' + ')})`
    : displayProps[0].name;

  if (compact) {
    return (
      <div className="mb-5 p-4 rounded-2xl bg-white/[0.04] border border-white/12 text-sm text-[#F6F3EC] space-y-2.5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-display-serif text-lg text-[#F6F3EC] leading-tight">{title}</p>
            <p className="text-xs text-[#F6F3EC]/65 tabular-nums mt-0.5">
              {state.checkInDate} → {state.checkOutDate} · {nights} {nights === 1 ? 'noche' : 'noches'} · {state.guestsCount || 2} huéspedes
            </p>
          </div>
          <span className="tabular-nums font-medium text-[#F6F3EC] shrink-0">
            ${totalPrice.toLocaleString('es-CO')}
          </span>
        </div>
        <div className="pt-2.5 border-t border-white/10 flex items-center justify-between text-xs text-[#F6F3EC]/70 tabular-nums">
          <span>Anticipo ({depositPercent}%): <strong className="text-[#D49A3A]">${depositAmount.toLocaleString('es-CO')}</strong></span>
          <span>Saldo al llegar: ${balanceAtCheckIn.toLocaleString('es-CO')}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 sm:p-8 rounded-3xl bg-white/[0.04] border border-white/12 text-[#F6F3EC]">
      <div className="flex items-center justify-between border-b border-white/12 pb-4 mb-6">
        <h3 className="font-display-serif text-2xl font-light text-[#F6F3EC]">Resumen de estadía</h3>
        <span className="text-sm text-[#F6F3EC]/55">Villa MCJ</span>
      </div>

      <div className="flex gap-4 mb-6 pb-6 border-b border-white/12">
        <img
          src={displayProps[0].imageUrl || '/hero-cabanas.jpg'}
          alt={title}
          className="w-20 h-20 object-cover rounded-2xl border border-white/10 shrink-0"
        />
        <div className="flex flex-col justify-center min-w-0">
          <h4 className="font-display-serif text-lg text-[#F6F3EC] leading-snug">{title}</h4>
          <span className="text-sm text-[#F6F3EC]/65 tabular-nums">
            Hasta {totalCapacity} huéspedes
          </span>
          <span className="text-sm font-medium text-[#D49A3A] tabular-nums mt-0.5">
            ${nightlyTotal.toLocaleString('es-CO')} / noche
          </span>
        </div>
      </div>

      <div className="space-y-3 text-sm text-[#F6F3EC]/75 mb-6 tabular-nums">
        <div className="flex justify-between py-1.5 border-b border-white/8">
          <span className="text-[#F6F3EC]/55">Llegada</span>
          <strong className="text-[#F6F3EC] font-medium">{state.checkInDate}</strong>
        </div>
        <div className="flex justify-between py-1.5 border-b border-white/8">
          <span className="text-[#F6F3EC]/55">Salida</span>
          <strong className="text-[#F6F3EC] font-medium">{state.checkOutDate}</strong>
        </div>
        <div className="flex justify-between py-1.5 border-b border-white/8">
          <span className="text-[#F6F3EC]/55">Estadía</span>
          <strong className="text-[#F6F3EC] font-medium">
            {nights} {nights === 1 ? 'noche' : 'noches'}
          </strong>
        </div>
        <div className="flex justify-between py-1.5 border-b border-white/8">
          <span className="text-[#F6F3EC]/55">Huéspedes</span>
          <strong className="text-[#F6F3EC] font-medium">{state.guestsCount || 2} personas</strong>
        </div>
      </div>

      <div className="pt-4 border-t border-white/12 space-y-2 tabular-nums">
        <div className="flex justify-between text-sm text-[#F6F3EC]/70">
          <span>${nightlyTotal.toLocaleString('es-CO')} × {nights} {nights === 1 ? 'noche' : 'noches'}</span>
          <span>${totalPrice.toLocaleString('es-CO')}</span>
        </div>
        <div className="flex justify-between text-sm text-[#F6F3EC]/80">
          <span>Anticipo ({depositPercent}%)</span>
          <span className="text-[#D49A3A] font-medium">${depositAmount.toLocaleString('es-CO')}</span>
        </div>
        <div className="flex justify-between text-sm text-[#F6F3EC]/65">
          <span>Saldo al llegar</span>
          <span>${balanceAtCheckIn.toLocaleString('es-CO')}</span>
        </div>
        <div className="flex justify-between items-baseline pt-4 border-t border-white/12">
          <span className="text-sm text-[#F6F3EC]/70">Total estimado</span>
          <span className="font-display-serif text-3xl font-light text-[#F6F3EC]">
            ${totalPrice.toLocaleString('es-CO')}
          </span>
        </div>
        <p className="text-xs text-right text-[#F6F3EC]/50">COP · Tarifa directa sin comisiones ocultas</p>
      </div>
    </div>
  );
};
