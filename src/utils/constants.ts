export const ALL_USER_ROLES = ['USUARIO', 'RECEPCIONISTA', 'ADMINISTRADOR', 'SUPERADMIN'] as const;
export type UserRole = (typeof ALL_USER_ROLES)[number];

export const STAFF_ROLES = ['SUPERADMIN', 'ADMINISTRADOR', 'RECEPCIONISTA'] as const;
export const ADMIN_ROLES = ['SUPERADMIN', 'ADMINISTRADOR'] as const;

export const ROLE_PRIORITY: Record<UserRole, number> = {
  SUPERADMIN: 4,
  ADMINISTRADOR: 3,
  RECEPCIONISTA: 2,
  USUARIO: 1,
};

export function isStaffRole(role?: string | null): boolean {
  return Boolean(role && (STAFF_ROLES as readonly string[]).includes(role));
}

export function isAdminRole(role?: string | null): boolean {
  return Boolean(role && (ADMIN_ROLES as readonly string[]).includes(role));
}

export const ROLE_META: Record<
  UserRole,
  { label: string; desc: string; accent: string; badgeClass: string }
> = {
  SUPERADMIN: {
    label: 'Superadmin',
    desc: 'Control total de usuarios, sistema, tarifas y configuración.',
    accent: '#D49A3A',
    badgeClass: 'role-badge role-superadmin',
  },
  ADMINISTRADOR: {
    label: 'Administrador',
    desc: 'Gestión de casas, reservas, huéspedes, pagos y reportes.',
    accent: '#8FB8A2',
    badgeClass: 'role-badge role-admin',
  },
  RECEPCIONISTA: {
    label: 'Recepcionista',
    desc: 'Reservas, calendario, huéspedes y registro de pagos.',
    accent: '#A8C4D4',
    badgeClass: 'role-badge role-receptionist',
  },
  USUARIO: {
    label: 'Huésped',
    desc: 'Consulta y reserva en el sitio público.',
    accent: '#F6F3EC',
    badgeClass: 'role-badge role-user',
  },
};

export const ROLE_OPTIONS: { value: UserRole; label: string; desc: string }[] = [
  { value: 'SUPERADMIN', label: ROLE_META.SUPERADMIN.label, desc: ROLE_META.SUPERADMIN.desc },
  { value: 'ADMINISTRADOR', label: ROLE_META.ADMINISTRADOR.label, desc: ROLE_META.ADMINISTRADOR.desc },
  { value: 'RECEPCIONISTA', label: ROLE_META.RECEPCIONISTA.label, desc: ROLE_META.RECEPCIONISTA.desc },
  { value: 'USUARIO', label: ROLE_META.USUARIO.label, desc: ROLE_META.USUARIO.desc },
];

export const BOGOTA_TZ = 'America/Bogota';
export const DEFAULT_BRAND_NAME = 'Villa MCJ';
export const DEFAULT_LOCATION = 'Vereda Las Violetas, Guamal, Meta, Colombia';
export const DEFAULT_EMAIL = 'reservas@villamcj.com';

export const ALLOWED_STATUS_TRANSITIONS: Record<string, string[]> = {
  PENDIENTE: ['PENDIENTE', 'CONFIRMADA', 'CANCELADA'],
  CONFIRMADA: ['CONFIRMADA', 'CHECK_IN', 'CANCELADA'],
  CHECK_IN: ['CHECK_IN', 'COMPLETADA'],
  COMPLETADA: ['COMPLETADA'],
  CANCELADA: ['CANCELADA'],
};

export const RESERVATION_STATUS_LABELS: Record<string, string> = {
  PENDIENTE: 'Pendiente',
  CONFIRMADA: 'Confirmada',
  CHECK_IN: 'Check-in',
  COMPLETADA: 'Completada',
  CANCELADA: 'Cancelada',
};
