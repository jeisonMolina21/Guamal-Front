import { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Clock, Navigation, ArrowUpRight } from 'lucide-react';
import { GUAMAL_DESTINATIONS, type DestinationSpot } from '../../data/destinations';

const CATEGORIES = [
  { label: 'Todos', value: 'TODOS' },
  { label: 'Ríos', value: 'Río & Balneario' },
  { label: 'Cascadas', value: 'Cascadas' },
  { label: 'Gastronomía', value: 'Gastronomía' },
  { label: 'Cultura', value: 'Cultura & Aventura' },
] as const;

const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;

export function DestinationExplorer() {
  const [activeCategory, setActiveCategory] = useState<string>('TODOS');
  const [selectedSpot, setSelectedSpot] = useState<DestinationSpot>(GUAMAL_DESTINATIONS[0]);
  const reduce = useReducedMotion();

  const filtered =
    activeCategory === 'TODOS'
      ? GUAMAL_DESTINATIONS
      : GUAMAL_DESTINATIONS.filter((d) => d.category === activeCategory);

  const activeSpot = filtered.some((d) => d.id === selectedSpot.id)
    ? selectedSpot
    : filtered[0] ?? GUAMAL_DESTINATIONS[0];

  return (
    <div className="w-full text-[#F6F3EC]" id="destinos-explorer">
      {/* Editorial header + clean segmented underline tabs */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-10 border-b border-white/14">
        <div className="max-w-2xl">
          <h2 className="font-display-serif text-[clamp(2.25rem,4.5vw,4rem)] font-light leading-[1.04] tracking-[-0.03em]">
            Los tesoros del piedemonte a minutos de tu cabaña
          </h2>
          <p className="mt-4 text-base font-light text-[#F6F3EC]/75 max-w-xl leading-relaxed">
            Balnearios de agua clara, rutas de cacao y sabores llaneros reales en Guamal, Meta.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filtrar destinos por categoría"
          className="flex flex-wrap items-center gap-1.5 border-b border-white/10 lg:border-b-0"
        >
          {CATEGORIES.map((cat) => {
            const active = activeCategory === cat.value;
            return (
              <button
                key={cat.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(cat.value)}
                className={`relative px-4 py-2 text-sm transition-colors duration-200 cursor-pointer ${
                  active ? 'text-[#0A110F] font-medium' : 'text-[#F6F3EC]/70 hover:text-[#F6F3EC]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="dest-active-pill"
                    transition={{ type: 'spring', duration: 0.38, bounce: 0.12 }}
                    className="absolute inset-0 rounded-full bg-[#F6F3EC]"
                  />
                )}
                <span className="relative z-10">{cat.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main stage: Large wiped photograph + hairline index */}
      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        <div className="lg:col-span-7">
          <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-[#11221E]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSpot.id}
                initial={
                  reduce
                    ? { opacity: 0 }
                    : { opacity: 0.4, clipPath: 'inset(0% 0% 0% 10%)', transform: 'scale(1.04)' }
                }
                animate={{ opacity: 1, clipPath: 'inset(0% 0% 0% 0%)', transform: 'scale(1)' }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, transform: 'scale(0.985)' }}
                transition={{ duration: reduce ? 0.18 : 0.44, ease: EDITORIAL_EASE }}
                className="absolute inset-0 will-change-[clip-path,transform,opacity]"
              >
                <img
                  src={activeSpot.imageUrl}
                  alt={activeSpot.name}
                  className="w-full h-full object-cover object-center"
                  loading="lazy"
                  decoding="async"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A110F]/80 via-transparent to-transparent" />
              </motion.div>
            </AnimatePresence>

            <div className="absolute bottom-5 left-6 right-6 z-10 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h3 className="font-display-serif text-2xl sm:text-4xl font-light text-[#F6F3EC] tracking-[-0.02em]">
                  {activeSpot.name}
                </h3>
                <p className="mt-1 text-sm text-[#F6F3EC]/80 tabular-nums flex items-center gap-1.5">
                  <Clock size={14} className="text-[#D49A3A]" />
                  <span>A {activeSpot.distanceMinutes} minutos de Villa MCJ</span>
                </p>
              </div>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`${activeSpot.id}-copy`}
              initial={reduce ? { opacity: 0 } : { opacity: 0, transform: 'translate3d(0, 8px, 0)' }}
              animate={{ opacity: 1, transform: 'translate3d(0, 0, 0)' }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
              className="mt-6 flex flex-col sm:flex-row sm:items-end justify-between gap-6"
            >
              <div className="max-w-xl">
                <p className="text-base font-light text-[#F6F3EC]/82 leading-relaxed">
                  {activeSpot.description}
                </p>
                <p className="mt-3 text-sm text-[#F6F3EC]/62">
                  Recomendación local: {activeSpot.tips}
                </p>
              </div>

              <a
                href={`https://www.google.com/maps/search/?api=1&query=${activeSpot.mapsQuery}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-editorial shrink-0 inline-flex items-center gap-2 rounded-full bg-[#F6F3EC] hover:bg-white text-[#11221E] px-6 py-3 text-sm font-medium"
              >
                <Navigation size={15} />
                <span>Ver ruta</span>
                <ArrowUpRight size={15} />
              </a>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Hairline accessible destination index */}
        <ul className="lg:col-span-5 divide-y divide-white/12 border-y border-white/12">
          {filtered.map((spot) => {
            const selected = activeSpot.id === spot.id;
            return (
              <li key={spot.id}>
                <button
                  type="button"
                  onClick={() => setSelectedSpot(spot)}
                  className={`btn-editorial w-full text-left py-4 px-2 flex items-center gap-4 transition-colors duration-200 cursor-pointer ${
                    selected ? 'bg-white/[0.06]' : 'hover:bg-white/[0.03]'
                  }`}
                >
                  <img
                    src={spot.imageUrl}
                    alt=""
                    className="w-16 h-16 rounded-xl object-cover shrink-0 bg-[#11221E]"
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-3">
                      <span
                        className={`font-display-serif text-lg truncate ${
                          selected ? 'text-[#F6F3EC]' : 'text-[#F6F3EC]/80'
                        }`}
                      >
                        {spot.name}
                      </span>
                      <span
                        className={`text-sm tabular-nums shrink-0 ${
                          selected ? 'text-[#D49A3A]' : 'text-[#F6F3EC]/55'
                        }`}
                      >
                        {spot.distanceMinutes} min
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm text-[#F6F3EC]/60 truncate">
                      {spot.highlight}
                    </p>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
