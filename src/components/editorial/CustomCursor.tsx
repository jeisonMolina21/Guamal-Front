import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring, useReducedMotion } from 'framer-motion';

export function CustomCursor() {
  const [visible, setVisible] = useState(false);
  const [label, setLabel] = useState('');
  const [enabled, setEnabled] = useState(false);
  const visibleRef = useRef(false);
  const reduce = useReducedMotion();

  const rawX = useMotionValue(-100);
  const rawY = useMotionValue(-100);

  const smoothX = useSpring(rawX, { damping: 32, stiffness: 520, mass: 0.2 });
  const smoothY = useSpring(rawY, { damping: 32, stiffness: 520, mass: 0.2 });

  useEffect(() => {
    if (
      reduce ||
      !window.matchMedia('(hover: hover) and (pointer: fine)').matches
    ) {
      return;
    }
    setEnabled(true);

    const onMove = (e: MouseEvent) => {
      rawX.set(e.clientX);
      rawY.set(e.clientY);
      if (!visibleRef.current) {
        visibleRef.current = true;
        setVisible(true);
      }
    };

    const onOver = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest('[data-cursor]') as HTMLElement | null;
      setLabel(target?.getAttribute('data-cursor') || '');
    };

    const onLeave = () => {
      visibleRef.current = false;
      setVisible(false);
      setLabel('');
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseover', onOver, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    return () => {
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseover', onOver);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [reduce, rawX, rawY]);

  if (!enabled) return null;

  const isExpanded = Boolean(label);

  return (
    <motion.div
      aria-hidden="true"
      className="custom-cursor flex items-center justify-center rounded-full"
      style={{
        x: smoothX,
        y: smoothY,
        translateX: '-50%',
        translateY: '-50%',
        width: 88,
        height: 88,
      }}
      animate={{
        opacity: visible ? 1 : 0,
        scale: isExpanded ? 1 : 0.18,
      }}
      transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
    >
      <div
        className="w-full h-full rounded-full flex items-center justify-center bg-[#11221E]/90 text-[#F6F3EC] border border-white/15 shadow-xl"
      >
        <AnimatePresence mode="wait">
          {label && (
            <motion.span
              key={label}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
              className="text-[11px] font-medium tracking-wide whitespace-nowrap"
            >
              {label}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
