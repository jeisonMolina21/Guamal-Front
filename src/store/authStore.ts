import { atom } from 'nanostores';
import type { UserRole } from '../utils/constants';

export type { UserRole };

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  availableRoles?: UserRole[];
}

export const isAuthModalOpen = atom<boolean>(false);
export const currentUser = atom<AuthUser | null>(null);

if (typeof window !== 'undefined') {
  const savedUser = localStorage.getItem('guamal_user');
  const token = localStorage.getItem('guamal_token');
  if (savedUser && token) {
    try {
      currentUser.set(JSON.parse(savedUser));
    } catch {
      localStorage.removeItem('guamal_user');
      localStorage.removeItem('guamal_token');
    }
  }
}

export function setAuthSession(token: string, user: AuthUser) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('guamal_token', token);
    localStorage.setItem('guamal_user', JSON.stringify(user));
  }
  currentUser.set(user);
}

export function clearAuthSession(options: { redirectTo?: string; callApi?: boolean } = {}) {
  const { redirectTo = '/', callApi = true } = options;
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('guamal_token');
    if (callApi && token) {
      const apiBase = !['localhost', '127.0.0.1'].includes(window.location.hostname)
        ? import.meta.env.PUBLIC_API_URL || 'https://api-villamcj.markivo.site/api'
        : 'http://localhost:3000/api';
      // Best-effort server token revocation (tokenVersion++) before local wipe
      fetch(`${apiBase}/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    localStorage.removeItem('guamal_token');
    localStorage.removeItem('guamal_user');
  }
  currentUser.set(null);
  if (typeof window !== 'undefined' && redirectTo) {
    window.location.href = redirectTo;
  }
}
