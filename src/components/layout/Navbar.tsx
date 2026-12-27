import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Menu, X, Calendar, User, ArrowUpRight, LogOut, Shield, ChevronDown } from 'lucide-react';
import { useStore } from '@nanostores/react';
import { isBookingModalOpen, isMobileMenuOpen, isHomeChromeVisible } from '../../store/uiStore';
import { currentUser, isAuthModalOpen, clearAuthSession, setAuthSession, type UserRole } from '../../store/authStore';
import { SITE } from '../../config/site';
import { publicSettings } from '../../store/settingsStore';
import { api } from '../../services/api';
import { isStaffRole, ROLE_META, ROLE_PRIORITY } from '../../utils/constants';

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
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [stepUpRole, setStepUpRole] = useState<UserRole | null>(null);
  const [stepUpPassword, setStepUpPassword] = useState('');
  const [stepUpError, setStepUpError] = useState('');
  const [stepUpBusy, setStepUpBusy] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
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
    if (!menuOpen && !userMenuOpen && !stepUpRole) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setUserMenuOpen(false);
        if (!stepUpBusy) setStepUpRole(null);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, [menuOpen, userMenuOpen, stepUpRole, stepUpBusy]);

  const handleSwitchRole = async (targetRole: UserRole, password?: string) => {
    if (!user || targetRole === user.role) return;
    const currentRank = ROLE_PRIORITY[user.role] ?? 1;
    const targetRank = ROLE_PRIORITY[targetRole] ?? 1;
    if (targetRank > currentRank && !password) {
      setStepUpRole(targetRole);
      setStepUpPassword('');
      setStepUpError('');
      setUserMenuOpen(false);
      return;
    }
    setStepUpBusy(true);
    setStepUpError('');
    const out = await api.selectRole(targetRole, undefined, password);
    setStepUpBusy(false);
    if (!out.success || !out.token || !out.user) {
      if (out.code === 'STEP_UP_REQUIRED') {
        setStepUpRole(targetRole);
        setStepUpError(out.error || 'Confirma tu contraseña.');
        return;
      }
      setStepUpError(out.error || 'No se pudo cambiar el rol.');
      return;
    }
    setAuthSession(out.token, out.user);
    setStepUpRole(null);
    setUserMenuOpen(false);
    window.location.href = isStaffRole(out.user.role) ? '/admin' : '/mi-cuenta';
  };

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
              <div ref={userMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((o) => !o)}
                  aria-haspopup="menu"
                  aria-expanded={userMenuOpen}
                  className={`btn-editorial inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-normal cursor-pointer ${subtleBtn}`}
                >
                  <User size={15} />
                  <span className="hidden sm:inline">{user.name.split(' ')[0]}</span>
                  <ChevronDown size={13} className="hidden sm:inline opacity-70" />
                </button>
                {userMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-60 rounded-2xl bg-[#0A110F] text-[#F6F3EC] border border-white/14 shadow-2xl p-2 z-[60]"
                  >
                    <div className="px-3 py-2 border-b border-white/10">
                      <p className="text-sm font-medium truncate">{user.name}</p>
                      <p className="text-[11px] uppercase tracking-[0.12em] text-[#D49A3A]">
                        {ROLE_META[user.role]?.label || user.role}
                      </p>
                    </div>
                    <div className="py-1 space-y-0.5">
                      {isStaffRole(user.role) && (
                        <a
                          href="/admin"
                          role="menuitem"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-[#F6F3EC]/90 hover:bg-white/10"
                        >
                          <Shield size={14} className="text-[#D49A3A]" />
                          <span>Panel administrativo</span>
                        </a>
                      )}
                      <a
                        href="/mi-cuenta"
                        role="menuitem"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-[#F6F3EC]/90 hover:bg-white/10"
                      >
                        <User size={14} />
                        <span>Mi cuenta y reservas</span>
                      </a>
                    </div>
                    {(user.availableRoles?.length || 0) > 1 && (
                      <div className="py-1.5 border-t border-white/10">
                        <p className="px-3 pb-1 text-[10px] uppercase tracking-[0.14em] text-[#F6F3EC]/45">
                          Cambiar rol
                        </p>
                        <div className="flex flex-wrap gap-1 px-2">
                          {(user.availableRoles || []).map((r) => (
                            <button
                              key={r}
                              type="button"
                              disabled={r === user.role}
                              onClick={() => handleSwitchRole(r)}
                              className={`px-2.5 py-1 rounded-full text-[11px] border cursor-pointer disabled:cursor-default ${
                                r === user.role
                                  ? 'bg-[#D49A3A]/20 border-[#D49A3A]/50 text-[#D49A3A]'
                                  : 'border-white/15 text-[#F6F3EC]/75 hover:bg-white/10'
                              }`}
                            >
                              {ROLE_META[r]?.label || r}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="pt-1 border-t border-white/10">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => clearAuthSession()}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-rose-300 hover:bg-rose-500/15 cursor-pointer"
                      >
                        <LogOut size={14} />
                        <span>Cerrar sesión</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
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
                  <div className="flex items-center gap-2">
                    {isStaffRole(user.role) && (
                      <a href="/admin" className="py-2.5 px-2.5 text-[#D49A3A] underline underline-offset-4">
                        Panel
                      </a>
                    )}
                    <a href="/mi-cuenta" className="py-2.5 px-2.5 text-[#F6F3EC] underline underline-offset-4">
                      Mi cuenta
                    </a>
                    <button
                      type="button"
                      onClick={() => clearAuthSession()}
                      className="py-2.5 px-2.5 text-rose-300 underline underline-offset-4 cursor-pointer"
                    >
                      Salir
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      isAuthModalOpen.set(true);
                    }}
                    className="py-2.5 px-3 text-[#F6F3EC] underline underline-offset-4 cursor-pointer"
                  >
                    Ingresar
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {stepUpRole && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-[#0A110F]/75 backdrop-blur-sm"
          onClick={() => !stepUpBusy && setStepUpRole(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Confirmar cambio de rol"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-[#0A110F] text-[#F6F3EC] border border-white/15 p-7 space-y-4 shadow-2xl"
          >
            <h3 className="font-display-serif text-2xl font-light">
              Cambiar a {ROLE_META[stepUpRole]?.label || stepUpRole}
            </h3>
            <p className="text-xs text-[#F6F3EC]/70">
              Confirma tu contraseña para activar un rol con mayores permisos.
            </p>
            {stepUpError && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/35 text-xs text-rose-100">
                {stepUpError}
              </div>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSwitchRole(stepUpRole, stepUpPassword);
              }}
              className="space-y-3"
            >
              <input
                type="password"
                required
                autoFocus
                value={stepUpPassword}
                onChange={(e) => setStepUpPassword(e.target.value)}
                placeholder="Tu contraseña"
                className="w-full rounded-2xl bg-white/[0.08] border border-white/20 px-4 py-2.5 text-base text-[#F6F3EC] focus:outline-none focus:border-[#D49A3A]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={stepUpBusy}
                  onClick={() => setStepUpRole(null)}
                  className="px-4 py-2 rounded-full border border-white/20 text-xs text-[#F6F3EC]/80 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={stepUpBusy}
                  className="px-5 py-2 rounded-full bg-[#F6F3EC] text-[#11221E] text-xs font-medium cursor-pointer disabled:opacity-50"
                >
                  {stepUpBusy ? 'Verificando...' : 'Confirmar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
