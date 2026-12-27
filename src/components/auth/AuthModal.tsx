import React, { useState, useEffect } from 'react';
import { useStore } from '@nanostores/react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { isAuthModalOpen, setAuthSession, currentUser, clearAuthSession } from '../../store/authStore';
import { Lock, Mail, X, LogIn, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { API_URL } from '../../services/api';

export const AuthModal: React.FC = () => {
  const isOpen = useStore(isAuthModalOpen);
  const user = useStore(currentUser);
  const reduce = useReducedMotion();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  const handleClose = () => {
    isAuthModalOpen.set(false);
    setError('');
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

      setAuthSession(data.token, data.user);
      setLoading(false);
      isAuthModalOpen.set(false);

      if (['SUPERADMIN', 'ADMINISTRADOR', 'RECEPCIONISTA'].includes(data.user.role)) {
        window.location.href = '/admin';
      } else {
        window.location.reload();
      }
    } catch {
      setError('No fue posible conectar con el servidor de autenticación.');
      setLoading(false);
    }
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
            aria-label="Acceso administrativo Villa MCJ"
            initial={{ opacity: 0, transform: reduce ? 'scale(1)' : 'scale(0.96) translate3d(0, 12px, 0)' }}
            animate={{ opacity: 1, transform: 'scale(1) translate3d(0, 0, 0)' }}
            exit={{ opacity: 0, transform: reduce ? 'scale(1)' : 'scale(0.97) translate3d(0, 8px, 0)' }}
            transition={{ type: 'spring', duration: 0.36, bounce: 0 }}
            className="relative w-full max-w-md bg-[#0A110F] text-[#F6F3EC] rounded-3xl border border-white/14 shadow-[0_28px_84px_rgba(0,0,0,0.65)] overflow-hidden z-10"
          >
            <div className="p-7 pb-5 border-b border-white/12 flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display-serif text-3xl font-light text-[#F6F3EC]">
                  Ingresar
                </h2>
                <p className="mt-1 text-sm text-[#F6F3EC]/65">
                  Acceso al panel de gestión de Villa MCJ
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
              {user ? (
                <div className="text-center space-y-5">
                  <div>
                    <h3 className="font-display-serif text-2xl font-light">{user.name}</h3>
                    <p className="text-sm text-[#F6F3EC]/65">{user.email}</p>
                  </div>
                  <div className="flex flex-col gap-3">
                    {['SUPERADMIN', 'ADMINISTRADOR', 'RECEPCIONISTA'].includes(user.role) && (
                      <a
                        href="/admin"
                        className="btn-editorial w-full py-3 rounded-full bg-[#F6F3EC] text-[#11221E] text-sm font-medium text-center"
                      >
                        Ir al panel administrativo
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={clearAuthSession}
                      className="btn-editorial w-full py-3 rounded-full border border-white/20 text-[#F6F3EC]/85 hover:bg-white/10 text-sm cursor-pointer"
                    >
                      Cerrar sesión
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleLogin} className="space-y-4">
                  {error && (
                    <div className="p-3.5 rounded-2xl bg-[#B85A3A]/15 border border-[#B85A3A]/40 text-[#F6F3EC] text-sm flex items-start gap-2.5">
                      <AlertCircle size={16} className="shrink-0 mt-0.5 text-[#D49A3A]" />
                      <span>{error}</span>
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
                        autoComplete="current-password"
                        placeholder="••••••••"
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
                        <span>Iniciar sesión</span>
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
