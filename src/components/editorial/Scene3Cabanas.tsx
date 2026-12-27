import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence, useReducedMotion, MotionConfig } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { MOCK_PROPERTIES, type Property } from '../../services/api';
import { isBookingModalOpen } from '../../store/uiStore';
import { reservationStore } from '../../store/reservationStore';

const CABIN_COPY: Record<string, { essence: string; specs: string }> = {
  'casa ceiba': {
    essence: 'Frente al sendero de piedra y el jardín cítrico. Brisa constante de cordillera.',
    specs: '4 huéspedes · 2 alcobas · 1 baño',
  },
  'casa samán': {
    essence: 'Puertas corredizas abiertas al verde con ventilación cruzada y terraza en sombra.',
    specs: '5 huéspedes · 2 alcobas · 1 baño',
  },
  'casa moriche': {
    essence: 'Nuestra estancia insignia con pérgola BBQ privada y palmas de moriche al atardecer.',
    specs: '6 huéspedes · 3 alcobas · 2 baños',
  },
  'cabaña guayacán': {
    essence: 'Porche con hamacas de algodón entre guayacanes en flor y canto de aves al alba.',
    specs: '4 huéspedes · 2 alcobas · 1 baño',
  },
  'suite yarumo': {
    essence: 'Deck privado en madera frente a la neblina del piedemonte, ideal para parejas.',
    specs: '2 huéspedes · 1 suite king · 1 baño',
  },
  'refugio palma real': {
    essence: 'Doble terraza cubierta y comedor exterior para encuentros familiares amplios.',
    specs: '8 huéspedes · 4 alcobas · 2 baños',
  },
};

const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;

export function Scene3Cabanas() {
  const properties = MOCK_PROPERTIES;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [manualPause, setManualPause] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [inView, setInView] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);

  const sectionRef = useRef<HTMLElement>(null);
  const pointerStartRef = useRef<{ x: number; t: number } | null>(null);
  const reduce = useReducedMotion();

  const totalCabins = properties.length;
  const currentCabin: Property = properties[currentIndex];
  const copy = CABIN_COPY[currentCabin.name.trim().toLowerCase()] ?? {
    essence: currentCabin.description,
    specs: `${currentCabin.capacity} huéspedes`,
  };

  const running = !manualPause && !hovering && inView && tabVisible && !reduce;

  const go = useCallback(
    (delta: number) => {
      setDirection(delta >= 0 ? 1 : -1);
      setCurrentIndex((prev) => (prev + delta + totalCabins) % totalCabins);
    },
    [totalCabins]
  );

  const selectCabin = (index: number) => {
    if (index === currentIndex) return;
    setDirection(index > currentIndex ? 1 : -1);
    setCurrentIndex(index);
  };

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.3 }
    );
    io.observe(el);
    const onVis = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  // Preload neighbor cabin images so curtain wipes never flash blank
  useEffect(() => {
    if (totalCabins < 2) return;
    [(currentIndex + 1) % totalCabins, (currentIndex - 1 + totalCabins) % totalCabins].forEach((i) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = properties[i].imageUrl;
    });
  }, [currentIndex, properties, totalCabins]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button, a')) return;
    pointerStartRef.current = { x: e.clientX, t: Date.now() };
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    const start = pointerStartRef.current;
    pointerStartRef.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dt = Math.max(1, Date.now() - start.t);
    const velocity = Math.abs(dx) / dt;
    if (Math.abs(dx) > 56 || velocity > 0.32) {
      go(dx < 0 ? 1 : -1);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') go(1);
    if (e.key === 'ArrowLeft') go(-1);
  };

  const handleBookCabin = (id: string) => {
    reservationStore.set({
      ...reservationStore.get(),
      selectedPropertyId: id,
      selectedPropertyIds: '',
    });
    isBookingModalOpen.set(true);
  };

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      maximumFractionDigits: 0,
    }).format(price);

  const wipeVariants = {
    enter: (dir: number) => ({
      clipPath: reduce
        ? 'inset(0% 0% 0% 0%)'
        : dir > 0
          ? 'inset(0% 0% 0% 100%)'
          : 'inset(0% 100% 0% 0%)',
      transform: reduce ? 'scale(1)' : 'scale(1.06)',
      opacity: reduce ? 0 : 1,
      zIndex: 20,
    }),
    center: {
      clipPath: 'inset(0% 0% 0% 0%)',
      transform: 'scale(1)',
      opacity: 1,
      zIndex: 20,
      transition: {
        clipPath: { duration: reduce ? 0.2 : 0.62, ease: EDITORIAL_EASE },
        transform: { duration: reduce ? 0.2 : 0.72, ease: EDITORIAL_EASE },
        opacity: { duration: 0.25 },
      },
    },
    exit: () => ({
      transform: reduce ? 'scale(1)' : 'scale(0.97)',
      opacity: reduce ? 0 : 0.45,
      zIndex: 10,
      transition: { duration: reduce ? 0.18 : 0.5, ease: EDITORIAL_EASE },
    }),
  };

  const contentVariants = {
    initial: { opacity: 0, transform: reduce ? 'translate3d(0, 0, 0)' : 'translate3d(0, 14px, 0)' },
    animate: {
      opacity: 1,
      transform: 'translate3d(0, 0, 0)',
      transition: { duration: 0.36, delay: 0.08, ease: EDITORIAL_EASE },
    },
    exit: {
      opacity: 0,
      transform: reduce ? 'translate3d(0, 0, 0)' : 'translate3d(0, -10px, 0)',
      transition: { duration: 0.2, ease: EDITORIAL_EASE },
    },
  };

  return (
    <MotionConfig reducedMotion="user">
      <section
        id="alojamiento"
        ref={sectionRef}
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerEnter={(e) => e.pointerType === 'mouse' && setHovering(true)}
        onPointerLeave={() => setHovering(false)}
        aria-label="Cabañas de Villa MCJ"
        style={{ touchAction: 'pan-y' }}
        className="relative min-h-[680px] h-[min(92svh,880px)] w-full max-w-[1440px] mx-auto rounded-[28px] sm:rounded-[38px] overflow-hidden bg-[#0A110F] text-[#F6F3EC] outline-none shadow-[0_24px_70px_-30px_rgba(10,17,15,0.35)]"
      >
        {/* Full-bleed directional curtain wipe stage */}
        <div className="absolute inset-0" data-cursor="Desliza">
          <AnimatePresence custom={direction} initial={false}>
            <motion.div
              key={currentCabin.id}
              custom={direction}
              variants={wipeVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="absolute inset-0 will-change-[clip-path,transform]"
            >
              <img
                src={currentCabin.imageUrl}
                alt={currentCabin.name}
                draggable={false}
                className="w-full h-full object-cover object-center select-none"
                loading="eager"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A110F]/90 via-[#0A110F]/38 to-[#0A110F]/42" />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0A110F]/68 via-[#0A110F]/18 to-transparent" />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Clean architectural HUD */}
        <div className="relative z-30 h-full px-6 sm:px-12 lg:px-16 pt-10 sm:pt-12 pb-8 sm:pb-10 flex flex-col justify-between pointer-events-none">

          {/* Minimal top bar: count + pause control */}
          <div className="flex items-center justify-between text-sm text-[#F6F3EC]/85 pointer-events-auto">
            <span className="font-normal">Colección de cabañas</span>
            <div className="flex items-center gap-4">
              <span className="tabular-nums text-[#F6F3EC]/75">
                {currentIndex + 1} / {totalCabins}
              </span>
              <button
                type="button"
                onClick={() => setManualPause((p) => !p)}
                aria-label={manualPause ? 'Reanudar recorrido automático' : 'Pausar recorrido automático'}
                className="btn-editorial w-9 h-9 rounded-full border border-white/25 bg-[#0A110F]/45 hover:bg-white/15 flex items-center justify-center text-[#F6F3EC] cursor-pointer"
              >
                {manualPause ? <Play size={14} /> : <Pause size={14} />}
              </button>
            </div>
          </div>

          {/* Main cabin focal content */}
          <div className="mt-auto max-w-3xl pb-8 sm:pb-10">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentCabin.id}
                variants={contentVariants}
                initial="initial"
                animate="animate"
                exit="exit"
              >
                <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 text-base sm:text-lg text-[#F6F3EC]/85 mb-3">
                  <span className="tabular-nums font-medium text-[#F6F3EC]">
                    {formatPrice(currentCabin.pricePerNight)}
                    <span className="text-[#F6F3EC]/65 font-normal"> / noche</span>
                  </span>
                  <span className="text-[#F6F3EC]/65 text-sm">{copy.specs}</span>
                </div>

                <h2 className="font-display-serif text-[clamp(3rem,7.2vw,6.8rem)] font-light leading-[0.94] tracking-[-0.035em] text-[#F6F3EC]">
                  {currentCabin.name}
                </h2>

                <p className="mt-4 text-base sm:text-lg font-light text-[#F6F3EC]/85 max-w-xl leading-relaxed">
                  {copy.essence}
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-4 pointer-events-auto">
                  <button
                    type="button"
                    onClick={() => handleBookCabin(currentCabin.id)}
                    className="btn-editorial inline-flex items-center gap-3 rounded-full bg-[#F6F3EC] hover:bg-white px-7 py-3.5 text-sm font-medium text-[#11221E] cursor-pointer"
                  >
                    <span>Reservar {currentCabin.name}</span>
                    <ArrowRight size={16} />
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => go(-1)}
                      aria-label="Cabaña anterior"
                      className="btn-editorial w-11 h-11 rounded-full border border-white/25 bg-[#0A110F]/45 hover:bg-white/15 flex items-center justify-center text-[#F6F3EC] cursor-pointer"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <button
                      type="button"
                      onClick={() => go(1)}
                      aria-label="Cabaña siguiente"
                      className="btn-editorial w-11 h-11 rounded-full border border-white/25 bg-[#0A110F]/45 hover:bg-white/15 flex items-center justify-center text-[#F6F3EC] cursor-pointer"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Hairline bottom cabin switcher with progress line */}
          <div
            role="tablist"
            aria-label="Seleccionar cabaña"
            className="flex items-center gap-6 overflow-x-auto scrollbar-none border-t border-white/18 pt-4 pr-20 sm:pr-0 pointer-events-auto"
          >
            {properties.map((cabin, i) => {
              const selected = i === currentIndex;
              const shortName = cabin.name.replace(/^(Casa|Cabaña|Suite|Refugio)\s+/i, '');
              return (
                <button
                  key={cabin.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => selectCabin(i)}
                  className={`relative shrink-0 pb-2 text-sm transition-colors duration-200 cursor-pointer ${
                    selected ? 'text-[#F6F3EC] font-medium' : 'text-[#F6F3EC]/55 hover:text-[#F6F3EC]/85'
                  }`}
                >
                  <span>{shortName}</span>
                  <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-white/15 overflow-hidden">
                    {selected && (
                      <span
                        className="cabin-progress block h-full w-full bg-[#D49A3A]"
                        style={{ animationPlayState: running ? 'running' : 'paused' }}
                        onAnimationEnd={() => go(1)}
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
