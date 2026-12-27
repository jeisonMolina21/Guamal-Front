import React, { useState, useEffect } from 'react';
import { useStore } from '@nanostores/react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { isAuthModalOpen, setAuthSession, currentUser, clearAuthSession, type UserRole } from '../../store/authStore';
import { Lock, Mail, X, LogIn, AlertCircle, Eye, EyeOff, ShieldAlert, Shield, Users, ArrowLeft, ChevronRight } from 'lucide-react';
import { API_URL, api } from '../../services/api';
import { ROLE_META as BASE_ROLE_META, isStaffRole } from '../../utils/constants';

const ROLE_ICON: Record<UserRole, React.ReactNode> = {
  SUPERADMIN: <ShieldAlert size={18} className="text-[#D49A3A]" />,
  ADMINISTRADOR: <Shield size={18} className="text-[#8FB8A2]" />,
  RECEPCIONISTA: <Users size={18} className="text-[#A8C4D4]" />,
  USUARIO: <Users size={18} className="text-[#F6F3EC]/70" />,
};

export const AuthModal: React.FC = () => {
  const isOpen = useStore(isAuthModalOpen);
  const user = useStore(currentUser);
  const reduce = useReducedMotion();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Role selection step (when profile has multiple availableRoles)
  const [selectionToken, setSelectionToken] = useState<string | null>(null);
  const [availableRoles, setAvailableRoles] = useState<UserRole[]>([]);
  const [previewName, setPreviewName] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  const resetRoleSelection = () => {
    setSelectionToken(null);
    setAvailableRoles([]);
    setPreviewName('');
    setError('');
  };

  const handleClose = () => {
    isAuthModalOpen.set(false);
    setEmail('');
    setPassword('');
    setFullName('');
    setMode('login');
    resetRoleSelection();
  };

  const finishSession = (token: string, loggedUser: any) => {
    setAuthSession(token, loggedUser);
    isAuthModalOpen.set(false);
    setPassword('');
    resetRoleSelection();
    if (isStaffRole(loggedUser.role)) {
      window.location.href = '/admin';
    } else if (window.location.pathname.startsWith('/mi-cuenta')) {
      window.location.reload();
    } else {
      window.location.href = '/mi-cuenta';
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    const res = await api.register({
      name: fullName.trim(),
      email: email.trim(),
      password,
    });
    if (!res.success || !res.token || !res.user) {
      setError(res.error || 'No se pudo crear la cuenta.');
      setLoading(false);
      return;
    }
    finishSession(res.token, res.user);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || 'Credenciales inválidas. Verifica tu correo y contraseña.');
        setLoading(false);
        return;
      }

      if (data.requiresRoleSelection && data.selectionToken && Array.isArray(data.availableRoles)) {
        setSelectionToken(data.selectionToken);
        setAvailableRoles(data.availableRoles);
        setPreviewName(data.userPreview?.name || data.userPreview?.email || '');
        setLoading(false);
        return;
      }

      finishSession(data.token, data.user);
    } catch {
      setError('No fue posible conectar con el servidor de autenticación.');
      setLoading(false);
    }
  };

  const handleSelectRole = async (role: UserRole) => {
    if (!selectionToken) return;
    setLoading(true);
    setError('');
    const res = await api.selectRole(role, selectionToken);
    if (!res.success || !res.token || !res.user) {
      setError(res.error || 'No se pudo iniciar sesión con ese rol.');
      setLoading(false);
      return;
    }
    finishSession(res.token, res.user);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            onClick={handleClose}
            className="fixed inset-0 bg-[#0A110F]/80 backdrop-blur-xl"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Acceso a tu cuenta Villa MCJ"
            initial={{ opacity: 0, transform: reduce ? 'scale(1)' : 'scale(0.96) translate3d(0, 12px, 0)' }}
            animate={{ opacity: 1, transform: 'scale(1) translate3d(0, 0, 0)' }}
            exit={{ opacity: 0, transform: reduce ? 'scale(1)' : 'scale(0.97) translate3d(0, 8px, 0)' }}
            transition={{ type: 'spring', duration: 0.36, bounce: 0 }}
            className="relative w-full max-w-md bg-[#0A110F] text-[#F6F3EC] rounded-3xl border border-white/14 shadow-[0_28px_84px_rgba(0,0,0,0.65)] overflow-hidden z-10"
          >
            <div className="p-7 pb-5 border-b border-white/12 flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display-serif text-3xl font-light text-[#F6F3EC]">
                  {selectionToken ? 'Elige tu rol' : mode === 'register' ? 'Crear cuenta' : 'Ingresar'}
                </h2>
                <p className="mt-1 text-sm text-[#F6F3EC]/65">
                  {selectionToken
                    ? `Hola, ${previewName}. Selecciona con qué rol deseas ingresar.`
                    : mode === 'register'
                      ? 'Regístrate para ver y gestionar tus reservas en Villa MCJ'
                      : 'Acceso para huéspedes y equipo de Villa MCJ'}
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Cerrar"
                className="btn-editorial w-9 h-9 rounded-full border border-white/15 hover:bg-white/10 flex items-center justify-center text-[#F6F3EC] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-7">
              {user && !selectionToken ? (
                <div className="text-center space-y-5">
                  <div>
                    <h3 className="font-display-serif text-2xl font-light">{user.name}</h3>
                    <p className="text-sm text-[#F6F3EC]/65">{user.email}</p>
                    <p className="mt-2 text-xs uppercase tracking-[0.14em] text-[#D49A3A]">
                      Sesión activa: {BASE_ROLE_META[user.role]?.label || user.role}
                    </p>
                  </div>
                  <div className="flex flex-col gap-3">
                    {isStaffRole(user.role) && (
                      <a
                        href="/admin"
                        className="btn-editorial w-full py-3 rounded-full bg-[#F6F3EC] text-[#11221E] text-sm font-medium text-center"
                      >
                        Ir al panel administrativo
                      </a>
                    )}
                    <a
                      href="/mi-cuenta"
                      className="btn-editorial w-full py-3 rounded-full border border-white/25 text-[#F6F3EC] hover:bg-white/10 text-sm text-center"
                    >
                      Mi cuenta y reservas
                    </a>
                    <button
                      type="button"
                      onClick={() => clearAuthSession()}
                      className="btn-editorial w-full py-3 rounded-full border border-rose-400/35 text-rose-200 hover:bg-rose-500/15 text-sm cursor-pointer"
                    >
                      Cerrar sesión
                    </button>
                  </div>
                </div>
              ) : selectionToken ? (
                <div className="space-y-3">
                  {error && (
                    <div className="p-3.5 rounded-2xl bg-[#B85A3A]/15 border border-[#B85A3A]/40 text-[#F6F3EC] text-sm flex items-start gap-2.5">
                      <AlertCircle size={16} className="shrink-0 mt-0.5 text-[#D49A3A]" />
                      <span>{error}</span>
                    </div>
                  )}

                  {availableRoles.map((role) => {
                    const meta = BASE_ROLE_META[role] || BASE_ROLE_META.USUARIO;
                    return (
                      <button
                        key={role}
                        type="button"
                        disabled={loading}
                        onClick={() => handleSelectRole(role)}
                        className="btn-editorial w-full p-4 rounded-2xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/12 hover:border-[#D49A3A]/60 text-left flex items-center gap-3.5 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <div className="w-10 h-10 rounded-full bg-white/[0.06] flex items-center justify-center shrink-0">
                          {ROLE_ICON[role] || ROLE_ICON.USUARIO}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-[#F6F3EC]">{meta.label}</div>
                          <div className="text-xs text-[#F6F3EC]/60 leading-snug">{meta.desc}</div>
                        </div>
                        <ChevronRight size={16} className="text-[#F6F3EC]/45 shrink-0" />
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    disabled={loading}
                    onClick={resetRoleSelection}
                    className="btn-editorial w-full mt-2 py-2.5 rounded-full text-sm text-[#F6F3EC]/65 hover:text-[#F6F3EC] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft size={14} />
                    <span>Usar otra cuenta</span>
                  </button>
                </div>
              ) : (
                <form onSubmit={mode === 'register' ? handleRegister : handleLogin} className="space-y-4">
                  <div className="grid grid-cols-2 p-1 rounded-full bg-white/[0.06] border border-white/10">
                    <button
                      type="button"
                      onClick={() => { setMode('login'); setError(''); }}
                      className={`py-2 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                        mode === 'login' ? 'bg-[#F6F3EC] text-[#11221E]' : 'text-[#F6F3EC]/70 hover:text-[#F6F3EC]'
                      }`}
                    >
                      Iniciar sesión
                    </button>
                    <button
                      type="button"
                      onClick={() => { setMode('register'); setError(''); }}
                      className={`py-2 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                        mode === 'register' ? 'bg-[#F6F3EC] text-[#11221E]' : 'text-[#F6F3EC]/70 hover:text-[#F6F3EC]'
                      }`}
                    >
                      Crear cuenta
                    </button>
                  </div>

                  {error && (
                    <div className="p-3.5 rounded-2xl bg-[#B85A3A]/15 border border-[#B85A3A]/40 text-[#F6F3EC] text-sm flex items-start gap-2.5">
                      <AlertCircle size={16} className="shrink-0 mt-0.5 text-[#D49A3A]" />
                      <span>{error}</span>
                    </div>
                  )}

                  {mode === 'register' && (
                    <div>
                      <label htmlFor="auth-modal-name" className="block text-sm text-[#F6F3EC]/80 mb-1.5">
                        Nombre completo
                      </label>
                      <input
                        id="auth-modal-name"
                        type="text"
                        required
                        minLength={2}
                        autoComplete="name"
                        placeholder="Tu nombre"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full bg-white/[0.06] border border-white/15 rounded-2xl px-4 py-3 text-base text-[#F6F3EC] placeholder:text-[#F6F3EC]/35 focus:outline-none focus:border-[#D49A3A] transition-colors"
                      />
                    </div>
                  )}

                  <div>
                    <label htmlFor="auth-modal-email" className="block text-sm text-[#F6F3EC]/80 mb-1.5">
                      Correo electrónico
                    </label>
                    <div className="relative">
                      <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#F6F3EC]/45" />
                      <input
                        id="auth-modal-email"
                        type="email"
                        required
                        autoComplete="email"
                        placeholder="tu@correo.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-white/[0.06] border border-white/15 rounded-2xl pl-10 pr-4 py-3 text-base text-[#F6F3EC] placeholder:text-[#F6F3EC]/35 focus:outline-none focus:border-[#D49A3A] transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="auth-modal-password" className="block text-sm text-[#F6F3EC]/80 mb-1.5">
                      Contraseña
                    </label>
                    <div className="relative">
                      <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#F6F3EC]/45" />
                      <input
                        id="auth-modal-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                        minLength={mode === 'register' ? 8 : undefined}
                        placeholder={mode === 'register' ? 'Mínimo 8 caracteres' : '••••••••'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full bg-white/[0.06] border border-white/15 rounded-2xl pl-10 pr-11 py-3 text-base text-[#F6F3EC] placeholder:text-[#F6F3EC]/35 focus:outline-none focus:border-[#D49A3A] transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#F6F3EC]/55 hover:text-[#F6F3EC] p-1 cursor-pointer"
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-editorial w-full mt-2 py-3.5 rounded-full bg-[#F6F3EC] hover:bg-white text-[#11221E] font-medium text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {loading ? (
                      <span className="w-4 h-4 border-2 border-[#11221E]/30 border-t-[#11221E] rounded-full animate-spin" />
                    ) : (
                      <>
                        <LogIn size={16} />
                        <span>{mode === 'register' ? 'Crear cuenta' : 'Iniciar sesión'}</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
