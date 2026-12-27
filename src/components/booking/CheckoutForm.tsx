import React, { useState } from 'react';
import { useStore } from '@nanostores/react';
import { reservationStore, parseSelectedIds, clearBookingSelection } from '../../store/reservationStore';
import { api } from '../../services/api';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

export const CheckoutForm: React.FC<{
  onSuccess?: (resCode: string, reservation?: any) => void;
}> = ({ onSuccess }) => {
  const state = useStore(reservationStore);
  const reduce = useReducedMotion();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [packageSlug, setPackageSlug] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!state.checkInDate || !state.checkOutDate) {
      setError('Selecciona primero tus fechas de llegada y salida para continuar.');
      return;
    }

    if (!acceptedTerms) {
      setError('Debes aceptar la Política de Privacidad y los Términos de cancelación para continuar.');
      return;
    }

    setLoading(true);

    try {
      const selectedIds = parseSelectedIds(state.selectedPropertyIds, state.selectedPropertyId);
      const res = await api.createReservation({
        ...(selectedIds.length > 1
          ? { propertyIds: selectedIds }
          : selectedIds.length === 1
            ? { propertyId: selectedIds[0] }
            : {}),
        ...(packageSlug.trim() ? { packageSlug: packageSlug.trim().toLowerCase() } : {}),
        checkInDate: state.checkInDate,
        checkOutDate: state.checkOutDate,
        guestsCount: Number(state.guestsCount || 2),
        guest: {
          name: state.guestName,
          email: state.guestEmail,
          phone: state.guestPhone,
        },
        notes: `Consentimiento Habeas Data y Términos aceptados el ${new Date().toISOString()}`,
      });

      const bookingRef = res.reservationCode || res.reservationId;
      if (res.success && bookingRef) {
        if (onSuccess) {
          onSuccess(bookingRef, res.reservation);
        } else {
          clearBookingSelection();
          window.location.href = `/reservar/mi-reserva?code=${encodeURIComponent(bookingRef)}`;
        }
      } else {
        setError(res.error || 'Hubo un error al procesar tu solicitud. Intenta de nuevo.');
        setLoading(false);
      }
    } catch (err: any) {
      setError(err?.message || 'Hubo un error al procesar tu solicitud. Intenta de nuevo.');
      setLoading(false);
    }
  };

  const updateField = (field: string, value: string) => {
    reservationStore.set({ ...state, [field]: value });
  };

  return (
    <div className="text-[#F6F3EC]">
      <div className="mb-5">
        <h2 className="font-display-serif text-3xl font-light text-[#F6F3EC]">
          Datos de contacto
        </h2>
        <p className="mt-1.5 text-sm text-[#F6F3EC]/65">
          Bloquearemos tu cabaña por 30 minutos para completar el pago.
        </p>
      </div>

      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, transform: reduce ? 'none' : 'translate3d(0,-6px,0)' }}
            animate={{ opacity: 1, transform: 'translate3d(0,0,0)' }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="bg-[#B85A3A]/15 border border-[#B85A3A]/40 text-[#F6F3EC] p-4 rounded-2xl mb-5 text-sm"
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label htmlFor="checkout-name" className="block text-sm text-[#F6F3EC]/80 mb-1.5">
            Nombre completo
          </label>
          <input
            id="checkout-name"
            type="text"
            required
            autoComplete="name"
            value={state.guestName || ''}
            onChange={(e) => updateField('guestName', e.target.value)}
            className="w-full bg-white/[0.06] border border-white/15 rounded-2xl px-4 py-3 text-base text-[#F6F3EC] placeholder:text-[#F6F3EC]/35 focus:border-[#D49A3A] focus:outline-none transition-colors"
            placeholder="Ej. Juan Pérez"
          />
        </div>

        <div>
          <label htmlFor="checkout-email" className="block text-sm text-[#F6F3EC]/80 mb-1.5">
            Correo electrónico
          </label>
          <input
            id="checkout-email"
            type="email"
            required
            autoComplete="email"
            value={state.guestEmail || ''}
            onChange={(e) => updateField('guestEmail', e.target.value)}
            className="w-full bg-white/[0.06] border border-white/15 rounded-2xl px-4 py-3 text-base text-[#F6F3EC] placeholder:text-[#F6F3EC]/35 focus:border-[#D49A3A] focus:outline-none transition-colors"
            placeholder="juan@ejemplo.com"
          />
        </div>

        <div>
          <label htmlFor="checkout-phone" className="block text-sm text-[#F6F3EC]/80 mb-1.5">
            WhatsApp o teléfono móvil
          </label>
          <input
            id="checkout-phone"
            type="tel"
            required
            autoComplete="tel"
            value={state.guestPhone || ''}
            onChange={(e) => updateField('guestPhone', e.target.value)}
            className="w-full bg-white/[0.06] border border-white/15 rounded-2xl px-4 py-3 text-base text-[#F6F3EC] placeholder:text-[#F6F3EC]/35 focus:border-[#D49A3A] focus:outline-none transition-colors"
            placeholder="+57 300 000 0000"
          />
        </div>

        <div>
          <label htmlFor="checkout-promo" className="block text-sm text-[#F6F3EC]/65 mb-1.5">
            Código promocional o paquete (opcional)
          </label>
          <input
            id="checkout-promo"
            type="text"
            value={packageSlug}
            onChange={(e) => setPackageSlug(e.target.value)}
            className="w-full bg-white/[0.04] border border-white/12 rounded-2xl px-4 py-2.5 text-base text-[#F6F3EC] placeholder:text-[#F6F3EC]/30 focus:border-[#D49A3A] focus:outline-none transition-colors"
            placeholder="Ej. plan-3x2-semana"
          />
        </div>

        <label className="flex items-start gap-3 pt-1 cursor-pointer text-xs leading-relaxed text-[#F6F3EC]/75">
          <input
            type="checkbox"
            checked={acceptedTerms}
            onChange={(e) => setAcceptedTerms(e.target.checked)}
            required
            className="mt-0.5 w-4 h-4 shrink-0 accent-[#D49A3A] cursor-pointer"
          />
          <span>
            Autorizo el tratamiento de mis datos personales según la{' '}
            <a href="/privacidad" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 text-[#F6F3EC] hover:text-[#D49A3A]">
              Política de Privacidad
            </a>{' '}
            y acepto los{' '}
            <a href="/terminos" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 text-[#F6F3EC] hover:text-[#D49A3A]">
              Términos y Política de Cancelación
            </a>.
          </span>
        </label>

        <div className="pt-2">
          <button
            type="submit"
            disabled={loading}
            className="btn-editorial w-full py-3.5 rounded-full bg-[#F6F3EC] hover:bg-white text-[#11221E] font-medium text-sm disabled:opacity-55 cursor-pointer flex items-center justify-center gap-2"
          >
            {loading ? (
              <span className="w-4 h-4 border-2 border-[#11221E]/30 border-t-[#11221E] rounded-full animate-spin" />
            ) : (
              'Apartar fechas y continuar al pago'
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
