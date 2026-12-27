import { useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { isBookingModalOpen } from '../../store/uiStore';

/**
 * Opening Scene — Calm Natural Split-Portal Hero
 * Soft architectural entrance + unhurried 1:1 scroll breathing:
 * - On load: quiet fade and gentle 16px settle (no aggressive slide-slam).
 * - On scroll: portal widens smoothly from the exact measured frame to full-bleed
 *   with a subtle inner exhale (`1.04 → 1.0`), while `Villa` and `MCJ` gently part
 *   vertically (`±28px`) and fade softly instead of flying sideways.
 */
export function Scene1Apertura() {
  const sectionRef = useRef<HTMLElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);
  const portalShadowRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const topWordRef = useRef<HTMLSpanElement>(null);
  const bottomWordRef = useRef<HTMLSpanElement>(null);
  const openerRef = useRef<HTMLDivElement>(null);
  const horizonRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const slot = slotRef.current;
    const portal = portalRef.current;
    const portalShadow = portalShadowRef.current;
    const img = imgRef.current;
    const topWord = topWordRef.current;
    const bottomWord = bottomWordRef.current;
    const opener = openerRef.current;
    const horizon = horizonRef.current;

    if (!section || !slot || !portal || !img || !topWord || !bottomWord || !opener || !horizon) {
      return;
    }

    let slotInset = { top: 190, right: 90, bottom: 200, left: 90 };
    const radiusBase = 24;

    const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
    const range = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));
    // Gentle sine/cubic-like smoothstep for calm, natural deceleration
    const smoothstep = (t: number) => t * t * (3 - 2 * t);

    const measureSlot = () => {
      const parent = portal.parentElement;
      if (!parent) return;
      const pRect = parent.getBoundingClientRect();
      const sRect = slot.getBoundingClientRect();
      slotInset = {
        top: Math.max(0, sRect.top - pRect.top),
        right: Math.max(0, pRect.right - sRect.right),
        bottom: Math.max(0, pRect.bottom - sRect.bottom),
        left: Math.max(0, sRect.left - pRect.left),
      };
      if (portalShadow) {
        portalShadow.style.top = `${slotInset.top}px`;
        portalShadow.style.right = `${slotInset.right}px`;
        portalShadow.style.bottom = `${slotInset.bottom}px`;
        portalShadow.style.left = `${slotInset.left}px`;
      }
      applyFrame();
    };

    let rafId = 0;

    const applyFrame = () => {
      const rect = section.getBoundingClientRect();
      const scrollable = Math.max(1, section.offsetHeight - window.innerHeight);
      const p = clamp01(-rect.top / scrollable);

      if (p > 0.004) {
        img.classList.remove('hero-portal-img-intro');
        topWord.classList.remove('hero-word-top');
        bottomWord.classList.remove('hero-word-bottom');
        opener.classList.remove('hero-footer-in');
      }

      // 1. Soft, unhurried portal expansion (0 → 0.72)
      const portalT = smoothstep(range(p, 0, 0.72));
      const inv = 1 - portalT;
      const top = slotInset.top * inv;
      const right = slotInset.right * inv;
      const bottom = slotInset.bottom * inv;
      const left = slotInset.left * inv;
      const r = radiusBase * inv;
      portal.style.clipPath = `inset(${top.toFixed(1)}px ${right.toFixed(1)}px ${bottom.toFixed(1)}px ${left.toFixed(1)}px round ${r.toFixed(1)}px)`;

      if (portalShadow) {
        portalShadow.style.opacity = Math.max(0, 1 - portalT * 1.2).toFixed(3);
      }

      // 2. Whisper-soft inner photo settle (1.04 → 1.0)
      const scale = 1.04 - 0.04 * portalT;
      if (!img.classList.contains('hero-portal-img-intro')) {
        img.style.transform = `scale(${scale.toFixed(4)})`;
      }

      // 3. Calm vertical exhale & soft fade on `Villa` / `MCJ` (no sideways flying)
      const wordT = smoothstep(range(p, 0, 0.46));
      const wordAlpha = 1 - smoothstep(range(p, 0, 0.42));
      if (!topWord.classList.contains('hero-word-top')) {
        topWord.style.transform = `translate3d(0, ${(-28 * wordT).toFixed(1)}px, 0)`;
        topWord.style.opacity = wordAlpha.toFixed(3);
      }
      if (!bottomWord.classList.contains('hero-word-bottom')) {
        bottomWord.style.transform = `translate3d(0, ${(28 * wordT).toFixed(1)}px, 0)`;
        bottomWord.style.opacity = wordAlpha.toFixed(3);
      }

      // 4. Strictly disjoint, calm handoff from opening row to horizon caption
      const openerT = smoothstep(range(p, 0, 0.28));
      const openerAlpha = 1 - openerT;
      if (!opener.classList.contains('hero-footer-in')) {
        opener.style.opacity = openerAlpha.toFixed(3);
        opener.style.transform = `translate3d(0, ${(10 * openerT).toFixed(1)}px, 0)`;
      }
      opener.style.pointerEvents = openerAlpha > 0.05 ? 'auto' : 'none';

      const horizonT = smoothstep(range(p, 0.68, 0.94));
      horizon.style.opacity = horizonT.toFixed(3);
      horizon.style.transform = `translate3d(0, ${(14 * (1 - horizonT)).toFixed(1)}px, 0)`;
      horizon.style.pointerEvents = horizonT > 0.2 ? 'auto' : 'none';
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(applyFrame);
    };

    const onAnimEnd = (e: AnimationEvent) => {
      const el = e.currentTarget as HTMLElement;
      el.classList.remove('hero-word-top', 'hero-word-bottom', 'hero-portal-img-intro', 'hero-footer-in');
      applyFrame();
    };
    const introEls = [topWord, bottomWord, img, opener];
    introEls.forEach((el) => el.addEventListener('animationend', onAnimEnd));

    const ro = new ResizeObserver(measureSlot);
    ro.observe(slot);
    if (portal.parentElement) ro.observe(portal.parentElement);

    measureSlot();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measureSlot, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      introEls.forEach((el) => el.removeEventListener('animationend', onAnimEnd));
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measureSlot);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="inicio"
      className="relative h-[170svh] w-full bg-[#F6F3EC]"
    >
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden flex flex-col justify-between bg-[#F6F3EC] px-4 sm:px-10 lg:px-16 pt-[clamp(64px,8.5vh,84px)] pb-[max(1.25rem,env(safe-area-inset-bottom,0px))]">

        <h1 className="sr-only">Villa MCJ — Cabañas privadas en Guamal, Meta</h1>

        {/* Row 1: Top Display Word */}
        <div
          aria-hidden="true"
          className="relative z-10 flex justify-center pointer-events-none select-none py-1 sm:py-2 shrink-0"
        >
          <span
            ref={topWordRef}
            className="hero-word-top block font-display-serif text-[clamp(3.4rem,9.2vw,8rem)] font-light leading-[0.86] tracking-[-0.045em] text-[#11221E] will-change-transform"
          >
            Villa
          </span>
        </div>

        {/* Row 2: Layout Spacer measured by ResizeObserver */}
        <div
          ref={slotRef}
          aria-hidden="true"
          className="relative z-0 flex-1 min-h-[240px] max-h-[540px] w-full max-w-[1220px] mx-auto my-3 sm:my-4"
        />

        {/* Row 3: Bottom Display Word + Single Quiet Action Row */}
        <div className="relative z-10 flex flex-col items-center shrink-0">
          <div
            aria-hidden="true"
            className="pointer-events-none select-none py-1 sm:py-2"
          >
            <span
              ref={bottomWordRef}
              className="hero-word-bottom block font-display-serif text-[clamp(3.4rem,9.2vw,8rem)] font-light leading-[0.86] tracking-[-0.045em] text-[#11221E] will-change-transform"
            >
              <span className="font-editorial-italic text-[#2A587D]">M</span>CJ
            </span>
          </div>

          <div
            ref={openerRef}
            className="hero-footer-in relative z-30 mt-3 sm:mt-4 w-full max-w-[1220px] flex flex-col sm:flex-row items-center justify-between gap-3 will-change-transform"
          >
            <p className="text-sm sm:text-base text-[#11221E]/85 font-normal text-center sm:text-left text-balance max-w-xs sm:max-w-none">
              Cabañas privadas para descansar sin afán en Guamal, Meta.
            </p>
            <button
              type="button"
              onClick={() => isBookingModalOpen.set(true)}
              className="btn-editorial inline-flex items-center gap-2.5 rounded-full bg-[#11221E] hover:bg-[#1B342E] px-6 py-3 text-sm font-medium text-[#F6F3EC] cursor-pointer shrink-0"
            >
              <span>Ver disponibilidad</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>

        {/* Soft architectural depth shadow anchored to the portal slot */}
        <div
          ref={portalShadowRef}
          aria-hidden="true"
          className="pointer-events-none absolute z-[15] rounded-[24px] shadow-[0_24px_64px_-20px_rgba(17,34,30,0.3)]"
        />

        {/* Calm Expanding Photo Portal */}
        <div
          ref={portalRef}
          style={{ clipPath: 'inset(24% 8% 28% 8% round 24px)' }}
          className="absolute inset-0 z-20 w-full h-full overflow-hidden bg-[#11221E] will-change-[clip-path]"
          data-cursor="Explorar"
        >
          <img
            ref={imgRef}
            src="/hero-cabanas.jpg"
            alt="Cabañas azules y amarillas de Villa MCJ con senderos de piedra y jardines cítricos en Guamal, Meta"
            className="hero-portal-img-intro w-full h-full object-cover object-center will-change-transform"
            loading="eager"
            fetchPriority="high"
            decoding="sync"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A110F]/68 via-transparent to-[#0A110F]/14" />

          {/* Horizon Statement */}
          <div
            ref={horizonRef}
            style={{ opacity: 0, pointerEvents: 'none' }}
            className="absolute bottom-16 sm:bottom-24 left-6 right-6 sm:left-12 sm:right-12 lg:left-16 lg:right-16 z-30 flex flex-col sm:flex-row sm:items-end justify-between gap-6 text-[#F6F3EC] will-change-transform"
          >
            <p className="font-display-serif text-[clamp(1.75rem,3.6vw,3.25rem)] font-light leading-[1.08] tracking-[-0.025em] max-w-2xl text-balance">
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
