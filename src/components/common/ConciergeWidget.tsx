import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  X,
  Send,
  Calendar,
  ArrowRight,
  Phone,
  CheckCircle2,
  MessageCircle,
  UserPlus,
} from 'lucide-react';
import { useStore } from '@nanostores/react';
import { isBookingModalOpen, isMobileMenuOpen, isHomeChromeVisible } from '../../store/uiStore';
import { reservationStore } from '../../store/reservationStore';
import { api, MOCK_PROPERTIES, type Property } from '../../services/api';
import { publicSettings } from '../../store/settingsStore';
import { buildWhatsAppUrl } from '../../utils/formatters';

const springGentle = { type: 'spring' as const, stiffness: 320, damping: 28, mass: 0.8 };

interface ChatCard {
  type: 'cabin' | 'package' | 'reservation';
  id: string;
  title: string;
  subtitle: string;
  pricePerNight?: number;
  imageUrl?: string;
  ctaLabel?: string;
}

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  quickReplies?: string[];
  cards?: ChatCard[];
  handoff?: { channel: 'whatsapp'; reason: string; summary: string } | null;
  action?: { type: 'OPEN_BOOKING' | 'OPEN_LOOKUP' | 'OPEN_LEAD_FORM'; payload?: Record<string, any> } | null;
  showLeadForm?: boolean;
  timestamp: string;
}

function getOrCreateSessionId(): string {
  if (typeof window === 'undefined') return 'vmcj_ssr';
  const key = 'vmcj_chat_session_v1';
  const existing = sessionStorage.getItem(key);
  if (existing && /^[a-zA-Z0-9_-]{6,80}$/.test(existing)) return existing;
  const fresh = `vmcj_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  sessionStorage.setItem(key, fresh);
  return fresh;
}

function nowTime(): string {
  return new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
}

const INITIAL_QUICK_REPLIES = ['Consultar fechas', 'Ver cabañas', 'Precios', 'Cómo llegar'];

export const ConciergeWidget: React.FC = () => {
  const menuOpen = useStore(isMobileMenuOpen);
  const chromeVisible = useStore(isHomeChromeVisible);
  const liveSettings = useStore(publicSettings);

  const [hydrated, setHydrated] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [chatSource, setChatSource] = useState<'n8n' | 'local'>('local');
  const [liveCabins, setLiveCabins] = useState<Property[]>([]);
  const [sessionId, setSessionId] = useState('vmcj_init');

  // Optional inline lead form (Ley 1581 consent)
  const [leadName, setLeadName] = useState('');
  const [leadPhone, setLeadPhone] = useState('');
  const [leadBusy, setLeadBusy] = useState(false);
  const [leadSent, setLeadSent] = useState(false);
  const [leadError, setLeadError] = useState('');

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'bot',
      text: '¡Hola! Soy tu Concierge de Villa MCJ. Pregúntame por fechas disponibles, precios reales, cómo llegar o te conecto por WhatsApp.',
      quickReplies: INITIAL_QUICK_REPLIES,
      timestamp: '',
    },
  ]);

  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setHydrated(true);
    setSessionId(getOrCreateSessionId());
    setMessages((prev) =>
      prev.map((m) => (m.id === 'welcome' && !m.timestamp ? { ...m, timestamp: nowTime() } : m))
    );
  }, []);

  // Load live active cabins once opened (used for instant offline fallback cards)
  useEffect(() => {
    if (!isOpen || liveCabins.length > 0) return;
    let alive = true;
    api
      .checkAvailability()
      .then((list) => {
        if (alive && list.length > 0) setLiveCabins(list);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [isOpen, liveCabins.length]);

  // Lock page scroll on narrow mobile screens while bottom-sheet is open + Escape close
  useEffect(() => {
    if (!isOpen) return;
    const isMobile = window.innerWidth < 640;
    const prevOverflow = document.body.style.overflow;
    if (isMobile) document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      if (isMobile) document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 80);
    }
  }, [messages, isTyping, isOpen]);

  const waDigits = liveSettings.whatsappDigits;

  const openWhatsApp = (text?: string) => {
    const url = buildWhatsAppUrl(waDigits, text || liveSettings.whatsappWelcomeMsg);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const openBookingWithContext = (payload?: Record<string, any>) => {
    if (payload?.propertyId) {
      reservationStore.setKey('selectedPropertyIds', '');
      reservationStore.setKey('selectedPropertyId', String(payload.propertyId));
    }
    if (payload?.checkIn) {
      reservationStore.setKey('checkInDate', String(payload.checkIn));
    }
    if (payload?.checkOut) {
      reservationStore.setKey('checkOutDate', String(payload.checkOut));
    }
    if (payload?.guests) {
      reservationStore.setKey('guestsCount', String(payload.guests));
    }
    setIsOpen(false);
    isBookingModalOpen.set(true);
  };

  const pushBotOfflineFallback = (queryText: string) => {
    const cabins = liveCabins.length > 0 ? liveCabins : MOCK_PROPERTIES.slice(0, 3);
    setMessages((prev) => [
      ...prev,
      {
        id: `${Date.now()}_bot`,
        sender: 'bot',
        text: 'En este momento el asistente está temporalmente sin conexión. Aquí tienes nuestras cabañas y acceso directo a WhatsApp:',
        cards: cabins.slice(0, 3).map((c) => ({
          type: 'cabin',
          id: c.id,
          title: c.name,
          subtitle: `Hasta ${c.capacity} personas`,
          pricePerNight: Number(c.pricePerNight || c.basePrice || 0),
          imageUrl: c.imageUrl,
          ctaLabel: 'Cotizar',
        })),
        quickReplies: ['Abrir calendario', 'Hablar por WhatsApp'],
        handoff: {
          channel: 'whatsapp',
          reason: 'fallback_offline',
          summary: `Hola Villa MCJ, quiero consultar: ${queryText.slice(0, 140)}`,
        },
        timestamp: nowTime(),
      },
    ]);
  };

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || isTyping) return;

    // Client-side instant UI shortcuts
    if (text === 'Hablar por WhatsApp') {
      openWhatsApp();
      return;
    }
    if (text === 'Abrir calendario') {
      openBookingWithContext();
      return;
    }
    if (text === 'Abrir Mi reserva') {
      setIsOpen(false);
      window.location.href = '/reservar/mi-reserva';
      return;
    }
    if (text === 'Dejar mis datos') {
      setLeadError('');
      setLeadSent(false);
      setMessages((prev) => [
        ...prev,
        { id: `${Date.now()}_u`, sender: 'user', text, timestamp: nowTime() },
        {
          id: `${Date.now()}_lead`,
          sender: 'bot',
          text: 'Déjanos tu nombre y teléfono. Solo lo usaremos para responder tu solicitud (Ley 1581).',
          showLeadForm: true,
          timestamp: nowTime(),
        },
      ]);
      return;
    }

    setInputValue('');
    setMessages((prev) => [
      ...prev,
      { id: `${Date.now()}_u`, sender: 'user', text, timestamp: nowTime() },
    ]);
    setIsTyping(true);

    const resState = reservationStore.get();
    const out = await api.sendChatMessage({
      sessionId,
      message: text,
      context: {
        page: typeof window !== 'undefined' ? window.location.pathname : '/',
        checkIn: resState.checkInDate || null,
        checkOut: resState.checkOutDate || null,
        guests: Number(resState.guestsCount || 0) || null,
      },
    });

    setIsTyping(false);

    if (!out.success || !out.reply) {
      pushBotOfflineFallback(text);
      return;
    }

    if (out.source) setChatSource(out.source);

    setMessages((prev) => [
      ...prev,
      {
        id: `${Date.now()}_bot`,
        sender: 'bot',
        text: out.reply!,
        quickReplies: out.quickReplies,
        cards: out.cards,
        action: out.action,
        handoff: out.handoff,
        timestamp: nowTime(),
      },
    ]);
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(inputValue);
  };

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLeadError('');
    if (leadName.trim().length < 2) {
      setLeadError('Ingresa tu nombre.');
      return;
    }
    setLeadBusy(true);
    const out = await api.createInquiry({
      fullName: leadName.trim(),
      phone: leadPhone.trim(),
      channel: 'CHATBOT_N8N',
      message: `Lead desde Concierge Web (sesión ${sessionId})`,
    });
    setLeadBusy(false);
    if (!out.success) {
      setLeadError('No pudimos guardar tus datos. Intenta por WhatsApp.');
      return;
    }
    setLeadSent(true);
    setLeadName('');
    setLeadPhone('');
  };

  if (menuOpen) return null;

  return (
    <>
      {/* Mobile backdrop dim for native bottom-sheet feel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="concierge-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 z-[80] bg-black/50 backdrop-blur-[2px] sm:bg-transparent sm:backdrop-blur-none sm:pointer-events-none"
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* Bottom-sheet (mobile <640px) / Corner popover (desktop >=640px) */}
      <AnimatePresence>
        {isOpen && (
          <motion.section
            key="concierge-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Concierge virtual Villa MCJ"
            initial={{ opacity: 0, transform: 'translate3d(0, 28px, 0)' }}
            animate={{ opacity: 1, transform: 'translate3d(0, 0, 0)' }}
            exit={{ opacity: 0, transform: 'translate3d(0, 24px, 0)' }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-0 bottom-0 h-[90dvh] rounded-t-3xl sm:inset-auto sm:bottom-24 sm:right-6 sm:w-[400px] sm:h-[580px] sm:max-h-[78dvh] sm:rounded-3xl z-[90] bg-[#11221E] text-[#F6F3EC] border-t sm:border border-white/15 shadow-[0_24px_70px_rgba(0,0,0,0.65)] flex flex-col overflow-hidden"
          >
            {/* Mobile grab indicator */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 bg-[#1A2E28]" aria-hidden="true">
              <span className="w-10 h-1 rounded-full bg-white/25" />
            </div>

            {/* Header */}
            <div className="bg-[#1A2E28] px-4 py-3 sm:py-3.5 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative shrink-0">
                  <div className="w-10 h-10 rounded-full bg-white/10 border border-white/20 flex items-center justify-center font-display-serif text-xs font-medium text-[#F6F3EC]">
                    MCJ
                  </div>
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-400 border border-[#1A2E28] rounded-full" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-display-serif text-base text-white leading-tight flex items-center gap-1.5 truncate">
                    <span>Concierge Villa MCJ</span>
                    <Sparkles size={12} className="text-[#D49A3A] shrink-0" />
                  </h4>
                  <p className="text-[11px] text-[#F6F3EC]/65 truncate">
                    {chatSource === 'n8n' ? 'Asistente IA · En línea' : 'Asistente en línea · Datos reales'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => openWhatsApp()}
                  aria-label="Abrir chat en WhatsApp"
                  className="w-11 h-11 rounded-full bg-white/5 hover:bg-emerald-500/20 flex items-center justify-center text-emerald-400 transition-colors cursor-pointer"
                >
                  <Phone size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Cerrar concierge"
                  className="w-11 h-11 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center text-white/80 hover:text-white transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Scrollable messages body (min-h-0 + overscroll-contain fixes iOS/Android scrolling) */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-3.5 bg-gradient-to-b from-[#0E1E1B] to-[#08110F] text-sm">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-3 leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-[#F6F3EC] text-[#11221E] font-medium rounded-tr-sm shadow-sm'
                        : 'bg-white/[0.08] text-[#F6F3EC] rounded-tl-sm border border-white/10'
                    }`}
                  >
                    <p className="whitespace-pre-line text-[13.5px]">{msg.text}</p>

                    {/* Structured cabin / package / reservation cards */}
                    {msg.cards && msg.cards.length > 0 && (
                      <div className="mt-3 space-y-2">
                        {msg.cards.map((card) => (
                          <div
                            key={`${card.type}-${card.id}`}
                            className="p-2.5 rounded-xl bg-black/25 border border-white/10 flex items-center gap-3"
                          >
                            {card.imageUrl && (
                              <img
                                src={card.imageUrl}
                                alt={card.title}
                                loading="lazy"
                                className="w-14 h-14 rounded-lg object-cover shrink-0 border border-white/10"
                              />
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="font-display-serif text-sm text-[#F6F3EC] leading-tight truncate">
                                {card.title}
                              </p>
                              <p className="text-[11px] text-[#F6F3EC]/65 leading-snug line-clamp-2 mt-0.5">
                                {card.subtitle}
                              </p>
                              {typeof card.pricePerNight === 'number' && card.pricePerNight > 0 && (
                                <p className="text-[11px] text-[#D49A3A] font-medium tabular-nums mt-0.5">
                                  ${card.pricePerNight.toLocaleString('es-CO')} / noche
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                if (card.type === 'reservation') {
                                  setIsOpen(false);
                                  window.location.href = `/reservar/mi-reserva?code=${encodeURIComponent(card.id)}`;
                                } else if (card.type === 'cabin') {
                                  openBookingWithContext({ propertyId: card.id });
                                } else {
                                  openBookingWithContext();
                                }
                              }}
                              className="shrink-0 px-3 py-2 rounded-lg bg-[#F6F3EC] text-[#11221E] text-[11px] font-semibold cursor-pointer active:scale-95 transition-transform"
                            >
                              {card.ctaLabel || 'Ver'}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Action CTA button */}
                    {msg.action?.type === 'OPEN_BOOKING' && (
                      <button
                        type="button"
                        onClick={() => openBookingWithContext(msg.action?.payload)}
                        className="mt-3 w-full py-2.5 px-3 rounded-xl bg-[#F6F3EC] hover:bg-white text-[#11221E] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] transition-transform"
                      >
                        <Calendar size={14} />
                        <span>Abrir calendario de fechas</span>
                        <ArrowRight size={13} />
                      </button>
                    )}

                    {msg.action?.type === 'OPEN_LOOKUP' && msg.action.payload?.code && (
                      <a
                        href={`/reservar/mi-reserva?code=${encodeURIComponent(String(msg.action.payload.code))}`}
                        className="mt-3 w-full py-2.5 px-3 rounded-xl bg-[#D49A3A] text-[#11221E] text-xs font-semibold flex items-center justify-center gap-1.5"
                      >
                        <span>Gestionar {String(msg.action.payload.code)}</span>
                        <ArrowRight size={13} />
                      </a>
                    )}

                    {/* WhatsApp human handoff */}
                    {msg.handoff && (
                      <button
                        type="button"
                        onClick={() => openWhatsApp(msg.handoff?.summary)}
                        className="mt-2.5 w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <MessageCircle size={14} />
                        <span>Continuar por WhatsApp</span>
                      </button>
                    )}

                    {/* Inline Lead Capture Form */}
                    {msg.showLeadForm && (
                      leadSent ? (
                        <div className="mt-3 p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-xs text-emerald-100 flex items-center gap-2">
                          <CheckCircle2 size={15} className="shrink-0" />
                          <span>¡Recibido! Un asesor de Villa MCJ te contactará pronto.</span>
                        </div>
                      ) : (
                        <form onSubmit={handleLeadSubmit} className="mt-3 space-y-2">
                          {leadError && <p className="text-[11px] text-rose-300">{leadError}</p>}
                          <input
                            type="text"
                            required
                            minLength={2}
                            placeholder="Tu nombre"
                            value={leadName}
                            onChange={(e) => setLeadName(e.target.value)}
                            className="w-full rounded-xl bg-black/30 border border-white/15 px-3 py-2 text-base sm:text-xs text-white placeholder-white/40 focus:outline-none focus:border-[#D49A3A]"
                          />
                          <input
                            type="tel"
                            placeholder="Teléfono / WhatsApp (opcional)"
                            value={leadPhone}
                            onChange={(e) => setLeadPhone(e.target.value)}
                            className="w-full rounded-xl bg-black/30 border border-white/15 px-3 py-2 text-base sm:text-xs text-white placeholder-white/40 focus:outline-none focus:border-[#D49A3A]"
                          />
                          <button
                            type="submit"
                            disabled={leadBusy}
                            className="w-full py-2.5 rounded-xl bg-[#D49A3A] text-[#11221E] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            <UserPlus size={13} />
                            <span>{leadBusy ? 'Enviando...' : 'Solicitar contacto'}</span>
                          </button>
                        </form>
                      )
                    )}

                    {/* Quick reply chips */}
                    {msg.quickReplies && msg.quickReplies.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {msg.quickReplies.map((qr) => (
                          <button
                            key={qr}
                            type="button"
                            disabled={isTyping}
                            onClick={() => sendMessage(qr)}
                            className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-[11.5px] text-[#F6F3EC] cursor-pointer active:scale-95 transition-all disabled:opacity-50"
                          >
                            {qr}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  {msg.timestamp && (
                    <span className="mt-1 px-1 text-[10px] text-[#F6F3EC]/40 tabular-nums">
                      {msg.timestamp}
                    </span>
                  )}
                </div>
              ))}

              {isTyping && (
                <div className="flex items-start">
                  <div className="rounded-2xl rounded-tl-sm bg-white/[0.08] border border-white/10 px-4 py-3 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D49A3A] animate-pulse" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D49A3A] animate-pulse [animation-delay:150ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D49A3A] animate-pulse [animation-delay:300ms]" />
                  </div>
                </div>
              )}

              <div ref={endRef} />
            </div>

            {/* Input Bar (16px font prevents iOS zoom, safe-area inset bottom for gesture bar) */}
            <form
              onSubmit={handleSubmitForm}
              style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom, 0px))' }}
              className="px-3 pt-3 bg-[#142723] border-t border-white/10 flex items-center gap-2 shrink-0"
            >
              <label htmlFor="concierge-input" className="sr-only">
                Escribe tu consulta para Villa MCJ
              </label>
              <input
                ref={inputRef}
                id="concierge-input"
                name="conciergeMessage"
                type="text"
                maxLength={500}
                autoComplete="off"
                enterKeyHint="send"
                placeholder="Pregunta por fechas, precios o código..."
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                className="flex-1 min-w-0 bg-white/[0.07] text-white placeholder-white/45 text-base sm:text-sm px-4 py-2.5 rounded-2xl border border-white/15 focus:outline-none focus:border-[#D49A3A] transition-colors"
              />
              <button
                type="submit"
                disabled={!inputValue.trim() || isTyping}
                aria-label="Enviar mensaje"
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                  inputValue.trim() && !isTyping
                    ? 'bg-[#F6F3EC] text-[#11221E] hover:bg-white'
                    : 'bg-white/5 text-white/30 cursor-not-allowed'
                }`}
              >
                <Send size={16} />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Floating Launcher Button (48x48px min touch target) */}
      <div
        style={{
          bottom: 'calc(1.25rem + env(safe-area-inset-bottom, 0px))',
          right: 'calc(1.25rem + env(safe-area-inset-right, 0px))',
        }}
        className={`fixed z-[85] ${hydrated && chromeVisible && !isOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}
      >
        <AnimatePresence>
          {hydrated && (chromeVisible || isOpen) && !isOpen && (
            <motion.button
              key="concierge-launcher"
              type="button"
              initial={{ opacity: 0, scale: 0.88, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.88, y: 12 }}
              onClick={() => setIsOpen(true)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.94 }}
              transition={springGentle}
              aria-label="Abrir concierge de Villa MCJ"
              title="Concierge IA y fechas"
              className="flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-[#12201C]/95 text-[#F6F3EC] shadow-[0_8px_28px_rgba(0,0,0,0.35)] cursor-pointer hover:bg-[#1A2E28]"
            >
              <Sparkles size={19} className="text-[#D49A3A]" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </>
  );
};
