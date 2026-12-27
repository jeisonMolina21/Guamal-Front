import React, { useState, useEffect } from 'react';
import { useStore } from '@nanostores/react';
import { isBookingModalOpen } from '../../store/uiStore';
import { reservationStore, clearBookingSelection } from '../../store/reservationStore';
import { motion, AnimatePresence, useReducedMotion, MotionConfig } from 'framer-motion';
import { X, ArrowLeft, CheckCircle2, MessageSquare, CreditCard, Clock, ExternalLink } from 'lucide-react';
import { BookingSearch } from '../home/BookingSearch';
import { CheckoutForm } from './CheckoutForm';
import { BookingSummary } from './BookingSummary';
import { findBookingBundles, todayIsoLocal, type BookingBundle } from '../../utils/bookingEngine';
import { api, API_URL, MOCK_PROPERTIES } from '../../services/api';
import { publicSettings } from '../../store/settingsStore';
import { buildWhatsAppUrl, formatCOP, resolveAssetUrl } from '../../utils/formatters';

const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;

type ModalStep = 'SEARCH' | 'RESULTS' | 'CHECKOUT' | 'PAYMENT' | 'CONFIRMATION';

export const BookingModal: React.FC = () => {
  const isOpen = useStore(isBookingModalOpen);
  const resState = useStore(reservationStore);
  const liveSettings = useStore(publicSettings);
  const reduce = useReducedMotion();

  const [step, setStep] = useState<ModalStep>('SEARCH');
  const [confirmedId, setConfirmedId] = useState('');
  const [activeReservation, setActiveReservation] = useState<any | null>(null);
  const [bundles, setBundles] = useState<BookingBundle[]>([]);
  const [paymentOption, setPaymentOption] = useState<'DEPOSIT' | 'FULL'>('DEPOSIT');
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutResult, setCheckoutResult] = useState<any | null>(null);
  const [paymentError, setPaymentError] = useState('');
  const [secondsLeft, setSecondsLeft] = useState<number>(0);

  const selectedCabin =
    MOCK_PROPERTIES.find((p) => p.id === resState.selectedPropertyId) || MOCK_PROPERTIES[0];

  useEffect(() => {
    if (!isOpen) return;
    const today = todayIsoLocal();
    const hasValidFutureDates =
      Boolean(resState.checkInDate && resState.checkOutDate) &&
      resState.checkInDate >= today &&
      resState.checkOutDate > resState.checkInDate;
    setStep(hasValidFutureDates ? 'CHECKOUT' : 'SEARCH');
    setCheckoutResult(null);
    setPaymentError('');
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') isBookingModalOpen.set(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  // Live 30-min hold countdown on PAYMENT step
  useEffect(() => {
    if (step !== 'PAYMENT' || !activeReservation?.expiresAt) return;
    const updateTimer = () => {
      const diff = Math.max(
        0,
        Math.floor((new Date(activeReservation.expiresAt).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(diff);
    };
    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [step, activeReservation?.expiresAt]);

  const handleSearchComplete = async () => {
    const state = reservationStore.get();
    const guests = parseInt(state.guestsCount || '2', 10);
    const result = await findBookingBundles(guests, state.checkInDate || '', state.checkOutDate || '');
    setBundles(result);
    setStep('RESULTS');
  };

  const handleSelectBundle = (bundle: BookingBundle) => {
    const ids = bundle.properties.map((p) => p.id);
    reservationStore.set({
      ...reservationStore.get(),
      selectedPropertyId: ids[0] || '',
      selectedPropertyIds: ids.length > 1 ? JSON.stringify(ids) : '',
    });
    setStep('CHECKOUT');
  };

  const handleStartPayment = async () => {
    if (!activeReservation?.id) return;
    setCheckoutLoading(true);
    setPaymentError('');
    const result = await api.createCheckout(activeReservation.id, paymentOption);
    setCheckoutLoading(false);

    if (!result.success) {
      setPaymentError(result.error || 'No se pudo iniciar el pago.');
      return;
    }

    if (result.gateway === 'wompi' && result.checkoutUrl) {
      window.location.href = result.checkoutUrl;
      return;
    }

    setCheckoutResult(result);
  };

  const fmtCountdown = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const stepVariants = {
    initial: { opacity: 0, transform: reduce ? 'translate3d(0,0,0)' : 'translate3d(16px,0,0)' },
    animate: {
      opacity: 1,
      transform: 'translate3d(0,0,0)',
      transition: { duration: reduce ? 0.16 : 0.28, ease: EDITORIAL_EASE },
    },
    exit: {
      opacity: 0,
      transform: reduce ? 'translate3d(0,0,0)' : 'translate3d(-16px,0,0)',
      transition: { duration: 0.18, ease: EDITORIAL_EASE },
    },
  };

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
              onClick={() => isBookingModalOpen.set(false)}
              className="fixed inset-0 bg-[#0A110F]/82 backdrop-blur-xl"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Reservar en Villa MCJ"
              initial={{ opacity: 0, transform: reduce ? 'scale(1)' : 'scale(0.96) translate3d(0, 12px, 0)' }}
              animate={{ opacity: 1, transform: 'scale(1) translate3d(0, 0, 0)' }}
              exit={{ opacity: 0, transform: reduce ? 'scale(1)' : 'scale(0.97) translate3d(0, 8px, 0)' }}
              transition={{ type: 'spring', duration: 0.38, bounce: 0 }}
              className="relative w-full max-w-5xl bg-[#0A110F] text-[#F6F3EC] rounded-3xl border border-white/12 shadow-[0_32px_96px_rgba(0,0,0,0.65)] overflow-hidden flex flex-col md:flex-row max-h-[92dvh] z-10"
            >
              <button
                type="button"
                onClick={() => isBookingModalOpen.set(false)}
                aria-label="Cerrar reserva"
                className="btn-editorial absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-[#0A110F]/65 hover:bg-white/15 border border-white/15 text-[#F6F3EC] flex items-center justify-center cursor-pointer"
              >
                <X size={18} />
              </button>

              <div className="hidden md:block md:w-2/5 relative bg-[#11221E] overflow-hidden">
                <img
                  src={resolveAssetUrl(selectedCabin.imageUrl, API_URL)}
                  alt={selectedCabin.name}
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A110F] via-[#0A110F]/55 to-[#0A110F]/22 flex flex-col justify-end p-8">
                  <p className="text-sm text-[#F6F3EC]/70">Villa MCJ · {liveSettings.address}</p>
                  <h3 className="mt-1 font-display-serif text-3xl font-light text-[#F6F3EC]">
                    {selectedCabin.name}
                  </h3>
                  <p className="mt-2 text-sm font-light text-[#F6F3EC]/75 leading-relaxed">
                    {selectedCabin.description}
                  </p>
                  <div className="mt-5 pt-4 border-t border-white/15 flex items-baseline gap-2">
                    <span className="tabular-nums font-display-serif text-2xl font-light text-[#F6F3EC]">
                      ${selectedCabin.pricePerNight?.toLocaleString('es-CO')}
                    </span>
                    <span className="text-sm text-[#F6F3EC]/60">COP / noche</span>
                  </div>
                </div>
              </div>

              <div className="w-full md:w-3/5 p-6 sm:p-10 bg-[#0A110F] flex flex-col min-h-[420px] overflow-y-auto overscroll-contain">
                <AnimatePresence mode="wait">
                  {step === 'SEARCH' && (
                    <motion.div
                      key="search"
                      variants={stepVariants}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      className="flex flex-col justify-center h-full"
                    >
                      <h2 className="font-display-serif text-3xl font-light text-[#F6F3EC]">
                        Consulta tus fechas
                      </h2>
                      <p className="mt-2 text-sm text-[#F6F3EC]/70 mb-8">
                        Verifica en tiempo real el aforo y las tarifas para tu estancia.
                      </p>
                      <BookingSearch isModal={true} onSearchComplete={handleSearchComplete} />
                    </motion.div>
                  )}

                  {step === 'RESULTS' && (
                    <motion.div
                      key="results"
                      variants={stepVariants}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      className="flex flex-col h-full"
                    >
                      <button
                        type="button"
                        onClick={() => setStep('SEARCH')}
                        className="inline-flex items-center gap-2 text-sm text-[#F6F3EC]/70 hover:text-[#F6F3EC] mb-6 w-fit cursor-pointer"
                      >
                        <ArrowLeft size={15} />
                        <span>Modificar fechas</span>
                      </button>
                      <h2 className="font-display-serif text-3xl font-light text-[#F6F3EC]">
                        Opciones disponibles
                      </h2>
                      <p className="mt-1 text-sm text-[#F6F3EC]/65 mb-6 tabular-nums">
                        {resState.guestsCount} huéspedes · {resState.checkInDate} al {resState.checkOutDate}
                      </p>

                      <div className="divide-y divide-white/12 border-y border-white/12">
                        {bundles.map((bundle) => (
                          <div key={bundle.id} className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                              <h4 className="font-display-serif text-xl text-[#F6F3EC]">
                                {bundle.type === 'BUNDLE' ? 'Paquete grupal completo' : bundle.properties[0].name}
                              </h4>
                              <p className="mt-1 text-sm text-[#F6F3EC]/65">{bundle.description}</p>
                              <p className="mt-1 text-sm text-[#F6F3EC]/75 tabular-nums">
                                Capacidad: {bundle.totalCapacity} huéspedes
                              </p>
                            </div>
                            <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0">
                              <div className="sm:text-right">
                                <span className="tabular-nums font-display-serif text-2xl text-[#F6F3EC]">
                                  ${bundle.totalPrice.toLocaleString('es-CO')}
                                </span>
                                <span className="block text-sm text-[#F6F3EC]/55">por noche</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleSelectBundle(bundle)}
                                className="btn-editorial rounded-full bg-[#F6F3EC] hover:bg-white text-[#11221E] px-5 py-2.5 text-sm font-medium cursor-pointer"
                              >
                                Seleccionar
                              </button>
                            </div>
                          </div>
                        ))}

                        {bundles.length === 0 && (
                          <div className="py-10 text-center text-sm text-[#F6F3EC]/70">
                            No hay disponibilidad para el aforo completo en esas fechas. Prueba con otro rango o escríbenos por WhatsApp.
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}

                  {step === 'CHECKOUT' && (
                    <motion.div
                      key="checkout"
                      variants={stepVariants}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      className="flex flex-col h-full"
                    >
                      <button
                        type="button"
                        onClick={() => setStep('SEARCH')}
                        className="inline-flex items-center gap-2 text-sm text-[#F6F3EC]/70 hover:text-[#F6F3EC] mb-4 w-fit cursor-pointer"
                      >
                        <ArrowLeft size={15} />
                        <span>Cambiar fechas</span>
                      </button>
                      <BookingSummary compact={true} />
                      <CheckoutForm
                        onSuccess={(code, reservation) => {
                          setConfirmedId(code);
                          setActiveReservation(reservation || null);
                          clearBookingSelection();
                          setStep(reservation?.id ? 'PAYMENT' : 'CONFIRMATION');
                        }}
                      />
                    </motion.div>
                  )}

                  {step === 'PAYMENT' && activeReservation && (
                    <motion.div
                      key="payment"
                      variants={stepVariants}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      className="flex flex-col justify-center h-full space-y-5"
                    >
                      <div>
                        <h2 className="font-display-serif text-3xl font-light text-[#F6F3EC]">
                          Completa tu pago
                        </h2>
                        <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-[#F6F3EC]/70 tabular-nums">
                          <span>Código: <strong className="text-[#F6F3EC]">{confirmedId}</strong></span>
                          {activeReservation.expiresAt && (
                            <span className="inline-flex items-center gap-1.5 text-[#D49A3A]">
                              <Clock size={14} />
                              Hold activo: {fmtCountdown(secondsLeft)}
                            </span>
                          )}
                        </div>
                      </div>

                      {!checkoutResult ? (
                        <>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <button
                              type="button"
                              onClick={() => setPaymentOption('DEPOSIT')}
                              className={`text-left p-4 rounded-2xl border transition-colors cursor-pointer ${
                                paymentOption === 'DEPOSIT'
                                  ? 'border-[#D49A3A] bg-[#D49A3A]/10'
                                  : 'border-white/15 bg-white/[0.03] hover:border-white/30'
                              }`}
                            >
                              <span className="block text-sm text-[#F6F3EC]/70">Anticipo para confirmar</span>
                              <span className="block mt-1 font-display-serif text-2xl tabular-nums text-[#F6F3EC]">
                                ${Number(activeReservation.depositRequired || 0).toLocaleString('es-CO')}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => setPaymentOption('FULL')}
                              className={`text-left p-4 rounded-2xl border transition-colors cursor-pointer ${
                                paymentOption === 'FULL'
                                  ? 'border-[#D49A3A] bg-[#D49A3A]/10'
                                  : 'border-white/15 bg-white/[0.03] hover:border-white/30'
                              }`}
                            >
                              <span className="block text-sm text-[#F6F3EC]/70">Pago total de la estadía</span>
                              <span className="block mt-1 font-display-serif text-2xl tabular-nums text-[#F6F3EC]">
                                ${Number(activeReservation.totalPrice || 0).toLocaleString('es-CO')}
                              </span>
                            </button>
                          </div>

                          {paymentError && (
                            <div className="p-3.5 rounded-2xl bg-[#B85A3A]/15 border border-[#B85A3A]/40 text-sm text-[#F6F3EC]">
                              {paymentError}
                            </div>
                          )}

                          <button
                            type="button"
                            disabled={checkoutLoading || (Boolean(activeReservation?.expiresAt) && secondsLeft === 0)}
                            onClick={handleStartPayment}
                            className="btn-editorial w-full py-3.5 rounded-full bg-[#F6F3EC] hover:bg-white text-[#11221E] font-medium text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                          >
                            <CreditCard size={16} />
                            <span>
                              {checkoutLoading
                                ? 'Preparando pago...'
                                : activeReservation?.expiresAt && secondsLeft === 0
                                  ? 'Tiempo expirado'
                                  : 'Continuar al pago'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setStep('CONFIRMATION')}
                            className="w-full py-2 text-sm text-[#F6F3EC]/65 hover:text-[#F6F3EC] underline underline-offset-4 cursor-pointer"
                          >
                            Ver resumen y pagar después
                          </button>
                        </>
                      ) : (
                        <div className="space-y-4 p-5 rounded-2xl bg-white/[0.05] border border-white/12 text-sm">
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-[#F6F3EC]/70">Referencia de pago</span>
                            <strong className="tabular-nums text-[#D49A3A]">{checkoutResult.reference}</strong>
                          </div>
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-[#F6F3EC]/70">Monto a transferir</span>
                            <strong className="tabular-nums text-[#F6F3EC]">
                              {formatCOP(checkoutResult.amount)} COP
                            </strong>
                          </div>
                          {checkoutResult.bankTransfer?.bancolombia && (
                            <div className="pt-3 border-t border-white/10">
                              <span className="text-xs text-[#F6F3EC]/55 block mb-1">Bancolombia</span>
                              <p className="text-[#F6F3EC]/90 whitespace-pre-line">{checkoutResult.bankTransfer.bancolombia}</p>
                            </div>
                          )}
                          {checkoutResult.bankTransfer?.nequiDaviplata && (
                            <div className="pt-3 border-t border-white/10">
                              <span className="text-xs text-[#F6F3EC]/55 block mb-1">Nequi / Daviplata</span>
                              <p className="text-[#F6F3EC]/90 whitespace-pre-line">{checkoutResult.bankTransfer.nequiDaviplata}</p>
                            </div>
                          )}

                          <a
                            href={buildWhatsAppUrl(
                              liveSettings.whatsappDigits,
                              `Hola, envío comprobante de pago de la reserva ${confirmedId} (Ref: ${checkoutResult.reference}, Monto: ${formatCOP(checkoutResult.amount)} COP).`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-editorial w-full py-3 rounded-full bg-[#F6F3EC] hover:bg-white text-[#11221E] font-medium text-sm flex items-center justify-center gap-2"
                          >
                            <MessageSquare size={15} />
                            <span>Enviar comprobante por WhatsApp</span>
                            <ExternalLink size={14} />
                          </a>
                        </div>
                      )}
                    </motion.div>
                  )}

                  {step === 'CONFIRMATION' && (
                    <motion.div
                      key="confirmation"
                      variants={stepVariants}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      className="flex flex-col items-center justify-center h-full text-center py-8"
                    >
                      <div className="w-14 h-14 rounded-full bg-[#D49A3A]/18 text-[#D49A3A] border border-[#D49A3A]/35 flex items-center justify-center mb-6">
                        <CheckCircle2 size={28} />
                      </div>
                      <h2 className="font-display-serif text-3xl font-light text-[#F6F3EC]">
                        Solicitud registrada
                      </h2>
                      <p className="mt-2 text-sm text-[#F6F3EC]/75">
                        Código de seguimiento:{' '}
                        <strong className="tabular-nums text-[#F6F3EC] font-medium">{confirmedId}</strong>
                      </p>
                      <p className="mt-4 text-sm text-[#F6F3EC]/65 max-w-sm leading-relaxed">
                        Puedes consultar tu estado, pagar o gestionar tu reserva en{' '}
                        <a href={`/reservar/mi-reserva?code=${encodeURIComponent(confirmedId)}`} className="underline text-[#F6F3EC]">
                          Mi reserva
                        </a>.
                      </p>
                      <div className="mt-8 flex flex-col sm:flex-row gap-3 w-full max-w-sm">
                        <a
                          href={buildWhatsAppUrl(
                            liveSettings.whatsappDigits,
                            `Hola, acabo de reservar con el código ${confirmedId} en Villa MCJ`
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-editorial flex-1 py-3 rounded-full bg-[#F6F3EC] hover:bg-white text-[#11221E] text-sm font-medium inline-flex items-center justify-center gap-2"
                        >
                          <MessageSquare size={15} />
                          <span>Confirmar por WhatsApp</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            isBookingModalOpen.set(false);
                            setStep('SEARCH');
                          }}
                          className="btn-editorial py-3 px-6 rounded-full border border-white/25 hover:bg-white/10 text-[#F6F3EC] text-sm cursor-pointer"
                        >
                          Cerrar
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
};
