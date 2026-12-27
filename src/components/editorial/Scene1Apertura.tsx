import { useEffect, useRef } from 'react';
import { useStore } from '@nanostores/react';
import { ArrowRight } from 'lucide-react';
import { isBookingModalOpen } from '../../store/uiStore';
import { publicSettings } from '../../store/settingsStore';

/**
 * Opening Scene — Full-Bleed Architectural Hero ("Villa MCJ")
 * - On load (scrollY = 0): full-bleed photograph filling the viewport with
 *   a single unified `Villa MCJ` display wordmark, live location from Configuración,
 *   and one quiet CTA. Zero floating boxes or split-frame gaps.
 * - On scroll: calm 1:1 rAF choreography — `Villa MCJ` exhales upward and fades,
 *   the photograph gently settles (1.06 → 1.0), the horizon statement rises cleanly,
 *   and the frame eases softly into the rising linen sheet of Scene 2.
 */
export function Scene1Apertura() {
  const liveSettings = useStore(publicSettings);

  const sectionRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const titleWrapRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLDivElement>(null);
  const horizonRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const frame = frameRef.current;
    const img = imgRef.current;
    const titleWrap = titleWrapRef.current;
    const opener = openerRef.current;
    const horizon = horizonRef.current;

    if (!section || !frame || !img || !titleWrap || !opener || !horizon) {
      return;
    }

    const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const range = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));
    const smoothstep = (t: number) => t * t * (3 - 2 * t);

    let rafId = 0;

    const applyFrame = () => {
      const rect = section.getBoundingClientRect();
      const scrollable = Math.max(1, section.offsetHeight - window.innerHeight);
      const p = clamp01(-rect.top / scrollable);

      if (p > 0.004) {
        img.classList.remove('hero-portal-img-intro');
        titleWrap.classList.remove('hero-word-top');
        opener.classList.remove('hero-footer-in');
      }

      // 1. Gentle photo breathing (1.06 → 1.0) & subtle upward drift
      const imgT = smoothstep(range(p, 0, 0.92));
      const scale = 1.06 - 0.06 * imgT;
      const imgY = -18 * imgT;
      if (!img.classList.contains('hero-portal-img-intro')) {
        img.style.transform = `translate3d(0, ${imgY.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
      }

      // 2. Monumental `Villa MCJ` title lifts and dissolves softly on scroll
      const titleT = smoothstep(range(p, 0, 0.36));
      if (!titleWrap.classList.contains('hero-word-top')) {
        titleWrap.style.opacity = (1 - titleT).toFixed(3);
        titleWrap.style.transform = `translate3d(0, ${(-38 * titleT).toFixed(1)}px, 0)`;
      }

      // 3. Disjoint handoff: opening bottom row exits before horizon statement enters
      const openerT = smoothstep(range(p, 0, 0.24));
      const openerAlpha = 1 - openerT;
      if (!opener.classList.contains('hero-footer-in')) {
        opener.style.opacity = openerAlpha.toFixed(3);
        opener.style.transform = `translate3d(0, ${(12 * openerT).toFixed(1)}px, 0)`;
      }
      opener.style.pointerEvents = openerAlpha > 0.05 ? 'auto' : 'none';

      const horizonT = smoothstep(range(p, 0.34, 0.62));
      horizon.style.opacity = horizonT.toFixed(3);
      horizon.style.transform = `translate3d(0, ${(20 * (1 - horizonT)).toFixed(1)}px, 0)`;
      horizon.style.pointerEvents = horizonT > 0.2 ? 'auto' : 'none';

      // 4. Subtle frame softening ONLY near exit into Scene 2 cream linen
      const exitT = smoothstep(range(p, 0.70, 1.0));
      const sideInset = (exitT * 20).toFixed(1);
      const topInset = (exitT * 14).toFixed(1);
      const radius = (exitT * 28).toFixed(1);
      frame.style.clipPath = `inset(${topInset}px ${sideInset}px 0px ${sideInset}px round ${radius}px)`;
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(applyFrame);
    };

    const onAnimEnd = (e: AnimationEvent) => {
      const el = e.currentTarget as HTMLElement;
      el.classList.remove('hero-word-top', 'hero-portal-img-intro', 'hero-footer-in');
      applyFrame();
    };

    const introEls = [titleWrap, img, opener];
    introEls.forEach((el) => el.addEventListener('animationend', onAnimEnd));

    applyFrame();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', applyFrame, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      introEls.forEach((el) => el.removeEventListener('animationend', onAnimEnd));
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', applyFrame);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="inicio"
      className="relative h-[175svh] w-full bg-[#F6F3EC]"
    >
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden bg-[#F6F3EC]">
        {/* Full-bleed viewport photograph (only softens edges when scrolling out) */}
        <div
          ref={frameRef}
          style={{ clipPath: 'inset(0px 0px 0px 0px round 0px)' }}
          className="relative w-full h-full overflow-hidden bg-[#0A110F] will-change-[clip-path]"
          data-cursor="Explorar"
        >
          <img
            ref={imgRef}
            src="/hero-cabanas.jpg"
            alt="Cabañas campestres de Villa MCJ rodeadas de jardines cítricos en Vereda Las Violetas, Guamal, Meta"
            className="hero-portal-img-intro w-full h-full object-cover object-center will-change-transform"
            loading="eager"
            fetchPriority="high"
            decoding="sync"
          />

          {/* Balanced editorial scrim for effortless typography legibility */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0A110F]/46 via-[#0A110F]/18 to-[#0A110F]/84"
          />

          {/* Unified Monumental Opening Title */}
          <div
            ref={titleWrapRef}
            className="hero-word-top pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-6 text-center will-change-transform"
          >
            <h1 className="font-display-serif text-[clamp(4.2rem,12.5vw,10.5rem)] font-light leading-[0.9] tracking-[-0.04em] text-[#F6F3EC] drop-shadow-[0_12px_36px_rgba(10,17,15,0.42)] select-none">
              Villa <span className="font-editorial-italic text-[#E9DFC9]">M</span>CJ
            </h1>
            <p className="mt-4 text-sm sm:text-base font-light tracking-[0.02em] text-[#F6F3EC]/88 max-w-md text-balance">
              {liveSettings.address}
            </p>
          </div>

          {/* Initial Bottom Row (fades out cleanly before horizon caption enters) */}
          <div
            ref={openerRef}
            className="hero-footer-in absolute bottom-10 sm:bottom-14 left-6 right-6 sm:left-12 sm:right-12 lg:left-16 lg:right-16 z-30 flex flex-col sm:flex-row items-center justify-between gap-4 will-change-transform"
          >
            <p className="text-sm sm:text-base text-[#F6F3EC]/85 font-light text-center sm:text-left">
              Desliza para recorrer el refugio
            </p>
            <button
              type="button"
              onClick={() => isBookingModalOpen.set(true)}
              className="btn-editorial inline-flex items-center gap-2.5 rounded-full bg-[#F6F3EC] hover:bg-white px-7 py-3.5 text-sm font-medium text-[#11221E] cursor-pointer shrink-0"
            >
              <span>Ver disponibilidad</span>
              <ArrowRight size={15} />
            </button>
          </div>

          {/* Scroll-revealed Horizon Statement (disjoint from opening row) */}
          <div
            ref={horizonRef}
            style={{ opacity: 0, pointerEvents: 'none' }}
            className="absolute bottom-16 sm:bottom-24 left-6 right-6 sm:left-12 sm:right-12 lg:left-16 lg:right-16 z-30 flex flex-col sm:flex-row sm:items-end justify-between gap-6 text-[#F6F3EC] will-change-transform"
          >
            <p className="font-display-serif text-[clamp(1.85rem,3.8vw,3.4rem)] font-light leading-[1.08] tracking-[-0.025em] max-w-2xl text-balance">
              Arquitectura abierta al sol, rodeada de cítricos y la calma del río Humadea.
            </p>
            <button
              type="button"
              onClick={() => isBookingModalOpen.set(true)}
              className="btn-editorial shrink-0 inline-flex items-center gap-3 rounded-full bg-[#F6F3EC] hover:bg-white px-7 py-3.5 text-sm font-medium text-[#11221E] cursor-pointer w-fit"
            >
              <span>Ver disponibilidad</span>
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
