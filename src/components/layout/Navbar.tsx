import { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Menu, X, Calendar, User, ArrowUpRight } from 'lucide-react';
import { useStore } from '@nanostores/react';
import { isBookingModalOpen, isMobileMenuOpen, isHomeChromeVisible } from '../../store/uiStore';
import { currentUser, isAuthModalOpen } from '../../store/authStore';
import { SITE } from '../../config/site';
import { publicSettings } from '../../store/settingsStore';
import { isStaffRole } from '../../utils/constants';

const NAV_LINKS = [
  { label: 'Cabañas', href: '/alojamiento' },
  { label: 'Experiencias', href: '/experiencia' },
  { label: 'Destinos', href: '/guamal' },
  { label: 'Galería', href: '/galeria' },
  { label: 'Contacto', href: '/contacto' },
];

export function Navbar({
  tone = 'dark',
  hideUntilScene2 = false,
}: {
  tone?: 'dark' | 'light';
  hideUntilScene2?: boolean;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const menuOpen = useStore(isMobileMenuOpen);
  const chromeVisible = useStore(isHomeChromeVisible);
  const setMenuOpen = (open: boolean) => isMobileMenuOpen.set(open);
  const user = useStore(currentUser);
  const liveSettings = useStore(publicSettings);
  const reduce = useReducedMotion();

  useEffect(() => {
    const scene2 = document.getElementById('manifiesto');
    if (scene2) {
      isHomeChromeVisible.set(scene2.getBoundingClientRect().bottom <= 140);
    }
    setHydrated(true);
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const isNavVisible = !hideUntilScene2 || (hydrated && chromeVisible) || menuOpen;
  const onLight = tone === 'light' && !scrolled;
  const ink = onLight ? 'text-[#11221E]' : 'text-[#F6F3EC]';
  const subtleBtn = onLight
    ? 'text-[#11221E]/85 hover:text-[#11221E]'
    : 'text-[#F6F3EC]/85 hover:text-[#F6F3EC]';

  return (
    <>
      <header
        aria-hidden={!isNavVisible}
        style={{
          paddingTop: 'env(safe-area-inset-top, 0px)',
          visibility: isNavVisible ? 'visible' : 'hidden',
        }}
        className={`fixed top-0 left-0 right-0 z-50 transition-[opacity,transform,visibility,background-color,border-color,padding] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isNavVisible ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 -translate-y-4 pointer-events-none'
        } ${
          scrolled
            ? 'surface-glass-dark py-3'
            : onLight
              ? 'bg-transparent py-5 border-b border-transparent'
              : 'bg-gradient-to-b from-[#0A110F]/60 to-transparent py-5 border-b border-transparent'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-16 flex items-center justify-between gap-4">

          {/* Brand wordmark — stronger scale than nav links */}
          <a href="/" className={`font-display-serif text-2xl sm:text-[1.75rem] font-normal tracking-[-0.03em] leading-none whitespace-nowrap ${ink} transition-colors duration-200`}>
            Villa MCJ
          </a>

          {/* Single-line desktop links */}
          <nav aria-label="Navegación principal" className="hidden lg:flex items-center gap-8">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className={`text-sm font-normal whitespace-nowrap transition-colors duration-200 ${subtleBtn}`}
              >
                {link.label}
              </a>
            ))}
          </nav>

          {/* Compact actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {user ? (
              <a
                href={isStaffRole(user.role) ? '/admin' : '/reservar/mi-reserva'}
                className={`btn-editorial inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-normal ${subtleBtn}`}
                title={isStaffRole(user.role) ? `Panel de administración (${user.name})` : 'Mi reserva'}
              >
                <User size={15} />
                <span className="hidden sm:inline">{user.name.split(' ')[0]}</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => isAuthModalOpen.set(true)}
                aria-label="Ingresar al panel"
                className={`btn-editorial inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-normal cursor-pointer ${subtleBtn}`}
              >
                <User size={15} />
                <span className="hidden sm:inline">Ingresar</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => isBookingModalOpen.set(true)}
              className={`btn-editorial inline-flex items-center gap-2 rounded-full px-4 sm:px-5 py-2.5 text-sm font-medium cursor-pointer ${
                onLight
                  ? 'bg-[#11221E] text-[#F6F3EC] hover:bg-[#1B342E]'
                  : 'bg-[#F6F3EC] text-[#11221E] hover:bg-white'
              }`}
            >
              <Calendar size={14} />
              <span>Reservar</span>
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Abrir menú"
              aria-expanded={menuOpen}
              className={`btn-editorial lg:hidden w-10 h-10 rounded-full flex items-center justify-center cursor-pointer ${ink} border ${
                onLight ? 'border-[#11221E]/20' : 'border-white/25'
              }`}
            >
              <Menu size={18} />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile & Editorial Fullscreen Drawer */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0.15 : 0.28, ease: [0.23, 1, 0.32, 1] }}
            className="fixed inset-0 z-[70] bg-[#0A110F] text-[#F6F3EC] flex flex-col justify-between p-6 sm:p-12 overflow-y-auto"
            style={{
              paddingTop: 'calc(1.5rem + env(safe-area-inset-top, 0px))',
              paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom, 0px))',
            }}
          >
            <div className="flex items-center justify-between">
              <span className="font-display-serif text-2xl tracking-[-0.03em]">Villa MCJ</span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Cerrar menú"
                className="btn-editorial w-11 h-11 rounded-full border border-white/25 flex items-center justify-center cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <nav aria-label="Menú móvil" className="my-10 divide-y divide-white/12 border-y border-white/12">
              {NAV_LINKS.map((link, idx) => (
                <motion.a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMenuOpen(false)}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, transform: 'translate3d(0, 14px, 0)' }}
                  animate={{ opacity: 1, transform: 'translate3d(0, 0, 0)' }}
                  transition={{ delay: reduce ? 0 : idx * 0.045, duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                  className="flex items-center justify-between py-5 font-display-serif text-4xl sm:text-5xl font-light text-[#F6F3EC]/90 hover:text-white transition-colors"
                >
                  <span>{link.label}</span>
                  <ArrowUpRight size={24} className="opacity-50" />
                </motion.a>
              ))}
            </nav>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-sm text-[#F6F3EC]/70">
              <span>{liveSettings.address}</span>
              <div className="flex items-center gap-6">
                <a href={liveSettings.phoneHref || SITE.phoneHref} className="tabular-nums hover:text-white transition-colors">
                  {liveSettings.whatsappDisplay || SITE.phoneDisplay}
                </a>
                {user ? (
                  <a href={isStaffRole(user.role) ? '/admin' : '/reservar/mi-reserva'} className="text-[#F6F3EC] underline underline-offset-4">
                    {isStaffRole(user.role) ? 'Panel' : 'Mi reserva'}
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      isAuthModalOpen.set(true);
                    }}
                    className="text-[#F6F3EC] underline underline-offset-4 cursor-pointer"
                  >
                    Ingresar
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
