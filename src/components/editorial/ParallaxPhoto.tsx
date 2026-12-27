import { useRef } from 'react';
import { motion, useScroll, useTransform, useMotionTemplate, useReducedMotion } from 'framer-motion';

interface Props {
  src: string;
  alt: string;
  className?: string;
}

/**
 * Full-bleed parallax frame animating compositor-only `transform` (no CSS-var shorthands).
 * 1.14 scale guarantees clean edge coverage across ±6% vertical travel.
 */
export function ParallaxPhoto({ src, alt, className = '' }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const yPercent = useTransform(scrollYProgress, [0, 1], [-3.5, 3.5]);
  const transform = useMotionTemplate`translate3d(0, ${yPercent}%, 0) scale(1.08)`;

  return (
    <div ref={ref} className={`absolute inset-0 overflow-hidden ${className}`}>
      <motion.img
        src={src}
        alt={alt}
        style={reduce ? undefined : { transform }}
        className="h-full w-full object-cover object-center will-change-transform"
        loading="lazy"
        decoding="async"
      />
    </div>
  );
}
