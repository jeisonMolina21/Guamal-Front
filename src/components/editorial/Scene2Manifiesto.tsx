import { useRef } from 'react';
import { motion, useScroll, useTransform, useReducedMotion, type MotionValue } from 'framer-motion';

const WORDS = [
  'Arquitectura', 'serena,', 'brisa', 'que', 'baja', 'de', 'la', 'cordillera',
  'y', 'mañanas', 'sin', 'afán.', 'Un', 'rincón', 'privado', 'en', 'Guamal',
  'pensado', 'para', 'volver', 'a', 'lo', 'esencial.'
];

const HIGHLIGHTS = [
  { title: 'Seis cabañas independientes', detail: 'Para parejas, familias o toda la villa en privado.' },
  { title: 'Piscina y jardines cítricos', detail: 'Rodeada de piedra natural, hamacas y solárium.' },
  { title: 'Diez minutos al río Humadea', detail: 'Acceso pavimentado directo desde Villavicencio.' },
];

function IlluminatedWord({
  word,
  index,
  total,
  progress,
  reduce,
}: {
  word: string;
  index: number;
  total: number;
  progress: MotionValue<number>;
  reduce: boolean | null;
}) {
  const start = (index / total) * 0.72;
  const end = start + 0.16;
  const opacity = useTransform(progress, [start, end], [0.38, 1]);

  return (
    <>
      <motion.span
        style={reduce ? { opacity: 1 } : { opacity }}
        className="manifesto-word inline-block will-change-[opacity]"
      >
        {word}
      </motion.span>
      {index < total - 1 ? ' ' : null}
    </>
  );
}

export function Scene2Manifiesto() {
  const sectionRef = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 82%', 'center 42%'],
  });

  return (
    <section
      ref={sectionRef}
      id="manifiesto"
      className="relative w-full bg-transparent text-[#11221E] px-6 sm:px-12 lg:px-16 pt-20 pb-20 sm:pt-28 sm:pb-24"
      aria-label="Esencia de Villa MCJ"
    >
      <div className="max-w-[1440px] mx-auto">
        <p className="font-display-serif text-[clamp(2rem,4.4vw,4.15rem)] font-light leading-[1.12] tracking-[-0.03em] max-w-5xl text-balance">
          {WORDS.map((word, idx) => (
            <IlluminatedWord
              key={`${word}-${idx}`}
              word={word}
              index={idx}
              total={WORDS.length}
              progress={scrollYProgress}
              reduce={reduce}
            />
          ))}
        </p>

        <div className="mt-16 sm:mt-24 grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12 border-t border-[#11221E]/14 pt-10">
          {HIGHLIGHTS.map((item, i) => (
            <div key={item.title} data-reveal style={{ '--reveal-i': i } as React.CSSProperties}>
              <h2 className="font-sans text-base font-medium tracking-[-0.01em] text-[#11221E]">
                {item.title}
              </h2>
              <p className="mt-2 text-sm text-[#445651] leading-relaxed max-w-[34ch]">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
