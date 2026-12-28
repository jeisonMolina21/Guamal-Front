import { DEFAULT_LOCATION } from '../utils/constants';
import { resolveAssetUrl } from '../utils/formatters';

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: 'USUARIO' | 'RECEPCIONISTA' | 'ADMINISTRADOR' | 'SUPERADMIN';
  availableRoles?: ('USUARIO' | 'RECEPCIONISTA' | 'ADMINISTRADOR' | 'SUPERADMIN')[];
  isActive: boolean;
  createdAt: string;
  lastLogin?: string;
}

export interface Property {
  id: string;
  name: string;
  description: string;
  pricePerNight: number;
  capacity: number;
  imageUrl: string;
  basePrice?: number;
  maxGuests?: number;
  bedrooms?: number;
  bathrooms?: number;
  status?: string;
}

export interface Inquiry {
  id?: string;
  fullName: string;
  phone: string;
  email?: string;
  channel?: string;
  datesOfInterest?: string;
  guestsCount?: number;
  message?: string;
  status?: string;
  notes?: string;
  createdAt?: string;
}

export interface SystemSetting {
  id?: string;
  key: string;
  value: string;
  category: string;
  label: string;
  description?: string;
  isPublic?: boolean;
}

export interface Package {
  id: string;
  title: string;
  slug: string;
  description: string;
  discountPercentage: number;
  fixedPrice?: number;
  minNights: number;
  minGuests: number;
  startDate?: string;
  endDate?: string;
  isActive: boolean;
  bannerImage?: string;
}

export const MOCK_PROPERTIES: Property[] = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    name: 'Casa Ceiba',
    description: 'Orientada estratégicamente para capturar las corrientes de aire fresco de la cordillera. Terraza privada con hamacas dobles frente al solárium y piscina.',
    pricePerNight: 180000,
    basePrice: 180000,
    capacity: 4,
    maxGuests: 4,
    bedrooms: 2,
    bathrooms: 1,
    imageUrl: '/hero-cabanas.jpg'
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    name: 'Casa Samán',
    description: 'Diseñada con ventilación bioclimática cruzada, sala abierta con vista al jardín autóctono y comedor exterior cubierto. Ideal para descanso profundo.',
    pricePerNight: 200000,
    basePrice: 200000,
    capacity: 5,
    maxGuests: 5,
    bedrooms: 2,
    bathrooms: 1,
    imageUrl: '/images/cabin-saman.jpg'
  },
  {
    id: '33333333-3333-3333-3333-333333333333',
    name: 'Casa Moriche',
    description: 'Nuestra cabaña insignia de mayor capacidad. Cuenta con su propio kiosco BBQ para asados privados a la leña, 3 habitaciones independientes y terraza mirador.',
    pricePerNight: 250000,
    basePrice: 250000,
    capacity: 6,
    maxGuests: 6,
    bedrooms: 3,
    bathrooms: 2,
    imageUrl: '/images/cabin-moriche.jpg'
  },
  {
    id: '44444444-4444-4444-4444-444444444444',
    name: 'Cabaña Guayacán',
    description: 'Rodeada de árboles nativos y palmas de moriche. Su diseño resalta la sombra natural y el canto de las aves al amanecer, con corredor perimetral y hamacas.',
    pricePerNight: 195000,
    basePrice: 195000,
    capacity: 4,
    maxGuests: 4,
    bedrooms: 2,
    bathrooms: 1,
    imageUrl: '/images/cabin-guayacan.jpg'
  },
  {
    id: '55555555-5555-5555-5555-555555555555',
    name: 'Suite Yarumo',
    description: 'Espacio boutique íntimo para escapadas en pareja. Cama king campestre, baño con acabados rústicos en piedra y solárium privado.',
    pricePerNight: 165000,
    basePrice: 165000,
    capacity: 2,
    maxGuests: 2,
    bedrooms: 1,
    bathrooms: 1,
    imageUrl: '/images/cabin-yarumo.jpg'
  },
  {
    id: '66666666-6666-6666-6666-666666666666',
    name: 'Refugio Palma Real',
    description: 'La estancia más amplia de Villa MCJ para encuentros familiares extendidos. Amplia zona social integrada, comedor campestre y senderos directos.',
    pricePerNight: 320000,
    basePrice: 320000,
    capacity: 8,
    maxGuests: 8,
    bedrooms: 4,
    bathrooms: 2,
    imageUrl: '/images/cabin-palma-real.jpg'
  }
];

export const API_URL =
  typeof window !== 'undefined' &&
  !['localhost', '127.0.0.1'].includes(window.location.hostname)
    ? import.meta.env.PUBLIC_API_URL || 'https://api-villamcj.markivo.site/api'
    : 'http://localhost:3000/api';

function authHeaders(extra: Record<string, string> = {}, includeJson = true): Record<string, string> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('guamal_token') : null;
  return {
    ...(includeJson ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}

function authNoBodyHeaders(): Record<string, string> {
  return authHeaders({}, false);
}

async function parseJsonSafe(res: Response): Promise<any> {
  return res.json().catch(() => ({}));
}

function handleUnauthorized(res: Response) {
  if (res.status === 401 && typeof window !== 'undefined') {
    const hadToken = Boolean(localStorage.getItem('guamal_token'));
    localStorage.removeItem('guamal_token');
    localStorage.removeItem('guamal_user');
    if (hadToken && window.location.pathname.startsWith('/admin')) {
      window.location.replace('/login');
    }
  }
}

async function apiFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const hasBody = init.body !== undefined && init.body !== null;
  const headers = hasBody ? authHeaders(init.headers as Record<string, string>, true) : authNoBodyHeaders();
  const res = await fetch(url, { ...init, headers });
  handleUnauthorized(res);
  return res;
}

function normalizeProperty(p: any): Property {
  return {
    id: String(p.id),
    name: p.name || 'Casa en Guamal',
    description: p.description || 'Alojamiento confortable en Guamal, Meta.',
    pricePerNight: Number(p.pricePerNight || p.basePrice || 180000),
    basePrice: Number(p.pricePerNight || p.basePrice || 180000),
    capacity: Number(p.capacity || p.maxGuests || 4),
    maxGuests: Number(p.capacity || p.maxGuests || 4),
    bedrooms: Number(p.bedrooms || 2),
    bathrooms: Number(p.bathrooms || 1),
    status: p.status || 'ACTIVA',
    imageUrl: resolveAssetUrl(p.imageUrl, API_URL)
  };
}

export const api = {
  // --- PROPERTIES ---
  checkAvailability: async (checkIn?: string, checkOut?: string, guests?: number): Promise<Property[]> => {
    try {
      let url = `${API_URL}/properties`;
      const params = new URLSearchParams();
      if (checkIn) params.append('checkIn', checkIn);
      if (checkOut) params.append('checkOut', checkOut);
      if (guests) params.append('guests', String(guests));
      if (params.toString()) url += `?${params.toString()}`;

      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          return data.map(normalizeProperty);
        }
      }
      return [];
    } catch (e) {
      console.warn('Backend no disponible, usando casas predeterminadas.');
    }
    return MOCK_PROPERTIES.filter(p => (guests ? p.capacity >= guests : true));
  },

  getProperty: async (id: string): Promise<Property | undefined> => {
    try {
      const res = await fetch(`${API_URL}/properties/${id}`);
      if (res.ok) {
        const data = await res.json();
        if (data) return normalizeProperty(data);
      }
      if (res.status === 404) return undefined;
    } catch (e) {
      console.warn('Backend no disponible, buscando en datos locales.');
    }
    return MOCK_PROPERTIES.find(p => p.id === id);
  },

  // --- RESERVATIONS ---
  createReservation: async (data: any): Promise<{
    success: boolean;
    reservationId?: string;
    reservationCode?: string;
    assignedHouses?: string[];
    reservation?: any;
    error?: string;
    code?: string;
  }> => {
    try {
      const res = await fetch(`${API_URL}/reservations`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(data)
      });
      
      const resData = await res.json();
      if (!res.ok) {
        return {
          success: false,
          code: resData.code || 'RESERVATION_ERROR',
          error: resData.error || 'Error al procesar la reserva'
        };
      }

      return {
        success: true,
        reservationId: resData.reservationId,
        reservationCode: resData.reservationCode,
        assignedHouses: resData.assignedHouses,
        reservation: resData.reservation,
      };
    } catch (e: any) {
      return {
        success: false,
        code: 'NETWORK_ERROR',
        error: 'No fue posible conectar con el servidor de reservas. Verifica tu conexión e intenta nuevamente.'
      };
    }
  },

  getReservations: async (): Promise<any[]> => {
    try {
      const res = await apiFetch(`${API_URL}/reservations`);
      if (res.ok) return await parseJsonSafe(res);
    } catch (e) {
      console.error(e);
    }
    return [];
  },

  getMyReservations: async (): Promise<{ success: boolean; reservations: any[]; error?: string }> => {
    try {
      const res = await apiFetch(`${API_URL}/reservations/mine`);
      const json = await parseJsonSafe(res);
      if (!res.ok) return { success: false, reservations: [], error: json.error || 'No se pudieron cargar tus reservas.' };
      return { success: true, reservations: Array.isArray(json) ? json : [] };
    } catch (e: any) {
      return { success: false, reservations: [], error: e?.message || 'Error de conexión' };
    }
  },

  getReservationByCode: async (identifier: string): Promise<any | null> => {
    try {
      const res = await apiFetch(`${API_URL}/reservations/${encodeURIComponent(identifier.trim())}`);
      if (res.ok) return await parseJsonSafe(res);
    } catch (e) {
      console.error('Error looking up reservation:', e);
    }
    return null;
  },

  cancelReservation: async (
    id: string,
    reason?: string,
    guestEmail?: string
  ): Promise<{ success: boolean; policy?: any; reservation?: any; error?: string }> => {
    try {
      const res = await apiFetch(`${API_URL}/reservations/${encodeURIComponent(id)}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason, ...(guestEmail ? { guestEmail } : {}) }),
      });
      const json = await parseJsonSafe(res);
      if (!res.ok) return { success: false, error: json.error || 'No se pudo cancelar la reserva.' };
      return { success: true, policy: json.policy, reservation: json.reservation };
    } catch (e: any) {
      return { success: false, error: e?.message || 'Error de conexión' };
    }
  },

  // --- AVAILABILITY CALENDAR (PUBLIC, NO PII) ---
  getAvailabilityCalendar: async (
    month: string,
    months = 2,
    propertyId?: string
  ): Promise<{
    from: string;
    to: string;
    totalActiveProperties: number;
    fullyBookedDates: string[];
    partialDates: Record<string, number>;
    propertyBusyDates?: string[];
  } | null> => {
    try {
      const params = new URLSearchParams({ month, months: String(months) });
      if (propertyId) params.set('propertyId', propertyId);
      const res = await fetch(`${API_URL}/properties/availability-calendar?${params.toString()}`);
      if (res.ok) return await res.json();
    } catch (e) {
      console.error('Error fetching availability calendar:', e);
    }
    return null;
  },

  // --- AVAILABILITY BLOCKS ---
  getBlocks: async (propertyId?: string): Promise<any[]> => {
    try {
      const qs = propertyId ? `?propertyId=${encodeURIComponent(propertyId)}` : '';
      const res = await fetch(`${API_URL}/blocks${qs}`, { headers: authHeaders() });
      if (res.ok) return await res.json();
    } catch (e) {
      console.error('Error fetching blocks:', e);
    }
    return [];
  },

  createBlock: async (data: {
    propertyId: string;
    startDate: string;
    endDate: string;
    type: 'MANTENIMIENTO' | 'BLOQUEO_ADMIN' | 'EVENTO';
    reason?: string;
  }): Promise<{ success: boolean; block?: any; error?: string }> => {
    try {
      const res = await fetch(`${API_URL}/blocks`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) return { success: false, error: json.error || 'Error al bloquear fechas' };
      return { success: true, block: json };
    } catch (e: any) {
      return { success: false, error: e?.message || 'Error de conexión' };
    }
  },

  deleteBlock: async (id: string): Promise<boolean> => {
    try {
      const res = await fetch(`${API_URL}/blocks/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authNoBodyHeaders(),
      });
      handleUnauthorized(res);
      return res.ok;
    } catch {
      return false;
    }
  },

  getPaymentConfig: async (): Promise<{
    gateway: 'wompi' | 'manual';
    wompiEnv?: string | null;
    publicKey?: string | null;
    manualTransferEnabled?: boolean;
    bankTransfer?: { bancolombia?: string | null; nequiDaviplata?: string | null };
  }> => {
    try {
      const res = await apiFetch(`${API_URL}/payments/config`);
      if (res.ok) return await parseJsonSafe(res);
    } catch {
      // ignore offline
    }
    return { gateway: 'manual', bankTransfer: {} };
  },

  getAdminPaymentConfig: async (): Promise<{
    success: boolean;
    data?: {
      enabled: boolean;
      wompiEnv: 'sandbox' | 'production';
      publicKey: string;
      hasPrivateKey: boolean;
      privateKeyHint: string;
      hasIntegritySecret: boolean;
      integritySecretHint: string;
      hasEventsSecret: boolean;
      eventsSecretHint: string;
      isConfigured: boolean;
      gatewayActive: boolean;
      source: 'db' | 'env' | 'none';
      webhookUrl: string;
      bankTransfer: { bancolombia: string; nequiDaviplata: string };
    };
    error?: string;
  }> => {
    try {
      const res = await apiFetch(`${API_URL}/payments/admin/config`);
      const json = await parseJsonSafe(res);
      if (!res.ok) return { success: false, error: json.error || 'No autorizado.' };
      return { success: true, data: json };
    } catch (e: any) {
      return { success: false, error: e?.message || 'Error de conexión' };
    }
  },

  saveAdminPaymentConfig: async (payload: {
    enabled?: boolean;
    wompiEnv?: 'sandbox' | 'production';
    publicKey?: string;
    privateKey?: string;
    integritySecret?: string;
    eventsSecret?: string;
    clearSecrets?: ('privateKey' | 'integritySecret' | 'eventsSecret')[];
    bancolombia?: string;
    nequiDaviplata?: string;
  }): Promise<{ success: boolean; data?: any; error?: string }> => {
    try {
      const res = await apiFetch(`${API_URL}/payments/admin/config`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
      const json = await parseJsonSafe(res);
      if (!res.ok) return { success: false, error: json.error || 'No se pudo guardar.' };
      return { success: true, data: json };
    } catch (e: any) {
      return { success: false, error: e?.message || 'Error de conexión' };
    }
  },

  testWompiConnection: async (payload?: {
    wompiEnv?: 'sandbox' | 'production';
    publicKey?: string;
  }): Promise<{
    ok: boolean;
    wompiEnv?: string;
    merchantName?: string;
    acceptedPaymentMethods?: string[];
    error?: string;
  }> => {
    try {
      const res = await apiFetch(`${API_URL}/payments/admin/test`, {
        method: 'POST',
        body: JSON.stringify(payload || {}),
      });
      const json = await parseJsonSafe(res);
      if (!res.ok) return { ok: false, error: json.error || 'Error probando Wompi.' };
      return json;
    } catch (e: any) {
      return { ok: false, error: e?.message || 'Error de conexión' };
    }
  },

  createCheckout: async (
    reservationId: string,
    paymentOption: 'DEPOSIT' | 'FULL' = 'DEPOSIT',
    guestEmail?: string
  ): Promise<{
    success: boolean;
    gateway?: 'wompi' | 'manual';
    checkoutUrl?: string;
    reference?: string;
    amount?: number;
    bankTransfer?: { bancolombia?: string | null; nequiDaviplata?: string | null };
    error?: string;
  }> => {
    try {
      const res = await apiFetch(`${API_URL}/payments/checkout`, {
        method: 'POST',
        body: JSON.stringify({
          reservationId,
          paymentOption,
          ...(guestEmail ? { guestEmail } : {}),
        }),
      });
      const json = await parseJsonSafe(res);
      if (!res.ok) return { success: false, error: json.error || 'No se pudo iniciar el pago.' };
      return json;
    } catch (e: any) {
      return { success: false, error: e?.message || 'Error de conexión' };
    }
  },

  refundPayment: async (id: string, reason?: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(`${API_URL}/payments/${encodeURIComponent(id)}/refund`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ reason }),
      });
      const json = await res.json();
      if (!res.ok) return { success: false, error: json.error || 'No se pudo reembolsar el pago.' };
      return { success: true };
    } catch (e: any) {
      return { success: false, error: e?.message || 'Error de conexión' };
    }
  },

  updateReservationStatus: async (id: string, status: string, notes?: string): Promise<boolean> => {
    try {
      const res = await fetch(`${API_URL}/reservations/${id}/status`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ status, notes })
      });
      return res.ok;
    } catch (e) {
      console.error(e);
      return false;
    }
  },

  // --- INQUIRIES / LEADS (Prospectos y Consultas) ---
  createInquiry: async (inquiry: Inquiry): Promise<{ success: boolean; inquiry?: any }> => {
    try {
      const res = await fetch(`${API_URL}/inquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(inquiry)
      });
      if (res.ok) return await res.json();
    } catch (e) {
      console.warn('No se pudo guardar la consulta en el backend:', e);
    }
    return { success: false };
  },

  getInquiries: async (): Promise<Inquiry[]> => {
    try {
      const res = await fetch(`${API_URL}/inquiries`, { headers: authHeaders() });
      if (res.ok) return await res.json();
    } catch (e) {
      console.error(e);
    }
    return [];
  },

  updateInquiryStatus: async (id: string, status: string, notes?: string): Promise<boolean> => {
    try {
      const res = await fetch(`${API_URL}/inquiries/${id}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ status, notes })
      });
      return res.ok;
    } catch (e) {
      console.error(e);
      return false;
    }
  },

  // --- SETTINGS (Parámetros) ---
  getPublicSettings: async (): Promise<Record<string, string>> => {
    try {
      const res = await fetch(`${API_URL}/settings/public`);
      if (res.ok) return await res.json();
    } catch (e) {
      console.warn('Backend settings no disponible');
    }
    return {
      whatsapp_number: '+57 300 123 4567',
      whatsapp_welcome_msg: 'Hola, quisiera asesoría para reservar en Villa MCJ.',
      min_deposit_percentage: '50',
      check_in_time: '15:00',
      check_out_time: '13:00',
      hostal_address: DEFAULT_LOCATION
    };
  },

  getAllSettings: async (): Promise<SystemSetting[]> => {
    try {
      const res = await fetch(`${API_URL}/settings/`, { headers: authHeaders() });
      if (res.ok) return await res.json();
    } catch (e) {
      console.error(e);
    }
    return [];
  },

  updateSetting: async (key: string, value: string): Promise<boolean> => {
    try {
      const res = await fetch(`${API_URL}/settings/${encodeURIComponent(key)}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ value })
      });
      return res.ok;
    } catch (e) {
      console.error(e);
      return false;
    }
  },

  // --- PACKAGES & PROMOTIONS ---
  getPackages: async (all: boolean = false): Promise<Package[]> => {
    try {
      const res = await fetch(`${API_URL}/packages${all ? '?all=true' : ''}`, {
        headers: all ? authHeaders() : undefined,
      });
      if (res.ok) return await res.json();
    } catch (e) {
      console.error(e);
    }
    return [];
  },

  createPackage: async (data: Partial<Package>): Promise<{ success: boolean; package?: Package; error?: string }> => {
    try {
      const res = await fetch(`${API_URL}/packages`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(data)
      });
      const json = await res.json();
      if (!res.ok) return { success: false, error: json.error || 'Error al crear el paquete' };
      return { success: true, package: json };
    } catch (e: any) {
      return { success: false, error: e?.message || 'Error de conexión' };
    }
  },

  updatePackage: async (id: string, data: Partial<Package>): Promise<boolean> => {
    try {
      const res = await fetch(`${API_URL}/packages/${id}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(data)
      });
      return res.ok;
    } catch (e) {
      console.error(e);
      return false;
    }
  },

  // --- PROPERTIES (ADMIN & MANAGEMENT) ---
  getAllProperties: async (): Promise<Property[]> => {
    try {
      const res = await fetch(`${API_URL}/properties?all=true`, { headers: authNoBodyHeaders() });
      handleUnauthorized(res);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          return data.map(normalizeProperty);
        }
      }
      return [];
    } catch (e) {
      console.warn('Error fetching all properties:', e);
      return [];
    }
  },

  createProperty: async (data: Partial<Property>): Promise<{ success: boolean; property?: Property; error?: string }> => {
    try {
      const res = await fetch(`${API_URL}/properties`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(data)
      });
      if (res.ok) {
        const prop = await res.json();
        return { success: true, property: normalizeProperty(prop) };
      }
      const err = await res.json();
      return { success: false, error: err.error || 'Error al crear la cabaña' };
    } catch (e: any) {
      return { success: false, error: e.message || 'Error de conexión' };
    }
  },

  updateProperty: async (
    id: string,
    data: Partial<Property>
  ): Promise<{ success: boolean; property?: Property; error?: string }> => {
    try {
      const res = await fetch(`${API_URL}/properties/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(data),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, error: json.error || 'No se pudo actualizar la cabaña.' };
      }
      return { success: true, property: normalizeProperty(json) };
    } catch (e: any) {
      console.error('Error updating property:', e);
      return { success: false, error: e?.message || 'Error de conexión' };
    }
  },

  deleteProperty: async (id: string): Promise<boolean> => {
    try {
      const res = await fetch(`${API_URL}/properties/${id}`, {
        method: 'DELETE',
        headers: authNoBodyHeaders(),
      });
      handleUnauthorized(res);
      return res.ok;
    } catch (e) {
      console.error('Error deleting property:', e);
      return false;
    }
  },

  uploadImage: async (file: File, houseName: string): Promise<{ success: boolean; url?: string; error?: string }> => {
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const res = await fetch(`${API_URL}/upload`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          filename: file.name,
          data: base64,
          houseName
        })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        return { success: true, url: resolveAssetUrl(data.url, API_URL) };
      }
      return { success: false, error: data.error || 'Error al subir la imagen' };
    } catch (err: any) {
      return { success: false, error: err.message || 'Error de conexión' };
    }
  },

  // --- GUESTS ---
  getGuests: async (): Promise<any[]> => {
    try {
      const res = await apiFetch(`${API_URL}/guests`);
      if (res.ok) return await parseJsonSafe(res);
    } catch (e) {
      console.error(e);
    }
    return [];
  },

  createGuest: async (data: any): Promise<{ success: boolean; guest?: any; error?: string }> => {
    try {
      const res = await fetch(`${API_URL}/guests`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(data)
      });
      if (res.ok) {
        const guest = await res.json();
        return { success: true, guest };
      }
      const err = await res.json();
      return { success: false, error: err.error || 'Error al guardar el huésped' };
    } catch (e: any) {
      return { success: false, error: e.message || 'Error de conexión' };
    }
  },

  updateGuest: async (id: string, data: any): Promise<boolean> => {
    try {
      const res = await fetch(`${API_URL}/guests/${id}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(data)
      });
      return res.ok;
    } catch (e) {
      console.error('Error updating guest:', e);
      return false;
    }
  },

  deleteGuest: async (id: string): Promise<boolean> => {
    try {
      const res = await fetch(`${API_URL}/guests/${id}`, {
        method: 'DELETE',
        headers: authNoBodyHeaders(),
      });
      handleUnauthorized(res);
      return res.ok;
    } catch (e) {
      console.error('Error deleting guest:', e);
      return false;
    }
  },

  // --- PAYMENTS ---
  getPayments: async (): Promise<any[]> => {
    try {
      const res = await apiFetch(`${API_URL}/payments`);
      if (res.ok) return await parseJsonSafe(res);
    } catch (e) {
      console.error('Error fetching payments:', e);
    }
    return [];
  },

  createPayment: async (data: any): Promise<{ success: boolean; payment?: any; error?: string }> => {
    try {
      const res = await fetch(`${API_URL}/payments`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(data)
      });
      const json = await res.json();
      if (!res.ok) {
        return { success: false, error: json.error || 'Error al registrar el pago' };
      }
      return { success: true, payment: json };
    } catch (e: any) {
      console.error('Error creating payment:', e);
      return { success: false, error: e?.message || 'Error de conexión' };
    }
  },

  updatePaymentStatus: async (id: string, status: string): Promise<boolean> => {
    try {
      const res = await fetch(`${API_URL}/payments/${id}/status`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ status })
      });
      return res.ok;
    } catch (e) {
      console.error('Error updating payment status:', e);
      return false;
    }
  },

  // --- AI CONCIERGE CHAT (n8n proxy + grounded local DB fallback) ---
  sendChatMessage: async (payload: {
    sessionId: string;
    message: string;
    context?: { page?: string; checkIn?: string | null; checkOut?: string | null; guests?: number | null };
  }): Promise<{
    success: boolean;
    reply?: string;
    intent?: string;
    source?: 'n8n' | 'local';
    quickReplies?: string[];
    cards?: {
      type: 'cabin' | 'package' | 'reservation';
      id: string;
      title: string;
      subtitle: string;
      pricePerNight?: number;
      imageUrl?: string;
      ctaLabel?: string;
    }[];
    action?: { type: 'OPEN_BOOKING' | 'OPEN_LOOKUP' | 'OPEN_LEAD_FORM'; payload?: Record<string, any> } | null;
    handoff?: { channel: 'whatsapp'; reason: string; summary: string } | null;
    error?: string;
  }> => {
    try {
      const res = await fetch(`${API_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await parseJsonSafe(res);
      if (!res.ok || !json.reply) {
        return { success: false, error: json.error || 'No se pudo procesar tu consulta.' };
      }
      return { success: true, ...json };
    } catch (e: any) {
      return { success: false, error: e?.message || 'Error de conexión' };
    }
  },

  // --- ADMIN DASHBOARD ---
  getDashboardStats: async (): Promise<any | null> => {
    try {
      const res = await apiFetch(`${API_URL}/admin/dashboard`);
      if (res.ok) return await parseJsonSafe(res);
    } catch (e) {
      console.error(e);
    }
    return null;
  },

  // --- AUTH ---
  register: async (data: {
    name: string;
    email: string;
    password: string;
  }): Promise<{ success: boolean; token?: string; user?: any; error?: string }> => {
    try {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await parseJsonSafe(res);
      if (!res.ok || !json.success) {
        return { success: false, error: json.error || 'No se pudo crear la cuenta.' };
      }
      return { success: true, token: json.token, user: json.user };
    } catch (e: any) {
      return { success: false, error: e?.message || 'Error de conexión' };
    }
  },

  updateMe: async (data: {
    name?: string;
    email?: string;
    currentPassword?: string;
    newPassword?: string;
  }): Promise<{ success: boolean; token?: string; user?: any; error?: string }> => {
    try {
      const res = await apiFetch(`${API_URL}/auth/me`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      });
      const json = await parseJsonSafe(res);
      if (!res.ok || !json.success) {
        return { success: false, error: json.error || 'No se pudo actualizar el perfil.' };
      }
      return { success: true, token: json.token, user: json.user };
    } catch (e: any) {
      return { success: false, error: e?.message || 'Error de conexión' };
    }
  },

  selectRole: async (
    role: string,
    selectionToken?: string,
    password?: string
  ): Promise<{ success: boolean; token?: string; user?: any; code?: string; error?: string }> => {
    try {
      const headers: Record<string, string> = selectionToken
        ? { 'Content-Type': 'application/json' }
        : authHeaders();
      const body: Record<string, string> = { role };
      if (selectionToken) body.selectionToken = selectionToken;
      if (password) body.password = password;
      const res = await fetch(`${API_URL}/auth/select-role`, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
      });
      const json = await parseJsonSafe(res);
      if (!res.ok || !json.success) {
        return {
          success: false,
          code: json.code,
          error: json.error || 'No se pudo seleccionar el rol.',
        };
      }
      return { success: true, token: json.token, user: json.user };
    } catch (e: any) {
      return { success: false, error: e?.message || 'Error de conexión' };
    }
  },

  // --- STAFF & USER MANAGEMENT ---
  getUsers: async (): Promise<StaffUser[]> => {
    try {
      const res = await apiFetch(`${API_URL}/users`);
      if (res.ok) return await parseJsonSafe(res);
    } catch (e) {
      console.error('Error fetching users:', e);
    }
    return [];
  },

  createUser: async (data: {
    name: string;
    email: string;
    password: string;
    role?: string;
    availableRoles?: string[];
  }): Promise<{ success: boolean; user?: StaffUser; error?: string }> => {
    try {
      const res = await fetch(`${API_URL}/users`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) {
        return { success: false, error: json.error || 'Error al crear usuario' };
      }
      return { success: true, user: json.user };
    } catch (e: any) {
      console.error('Error creating user:', e);
      return { success: false, error: e.message || 'Error de conexión' };
    }
  },

  updateUser: async (
    id: string,
    data: {
      name?: string;
      email?: string;
      password?: string;
      role?: string;
      availableRoles?: string[];
    }
  ): Promise<{ success: boolean; user?: StaffUser; error?: string }> => {
    try {
      const res = await fetch(`${API_URL}/users/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) {
        return { success: false, error: json.error || 'Error al actualizar usuario' };
      }
      return { success: true, user: json.user };
    } catch (e: any) {
      return { success: false, error: e?.message || 'Error de conexión' };
    }
  },

  updateUserRole: async (
    id: string,
    role: string,
    availableRoles?: string[]
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(`${API_URL}/users/${encodeURIComponent(id)}/role`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ role, ...(availableRoles ? { availableRoles } : {}) }),
      });
      const json = await res.json();
      if (!res.ok) return { success: false, error: json.error || 'Error al actualizar rol' };
      return { success: true };
    } catch (e: any) {
      console.error('Error updating role:', e);
      return { success: false, error: e.message };
    }
  },

  updateUserStatus: async (id: string, isActive: boolean): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(`${API_URL}/users/${encodeURIComponent(id)}/status`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ isActive }),
      });
      const json = await res.json();
      if (!res.ok) return { success: false, error: json.error || 'Error al cambiar estado' };
      return { success: true };
    } catch (e: any) {
      console.error('Error updating user status:', e);
      return { success: false, error: e.message };
    }
  },

  deleteUser: async (id: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(`${API_URL}/users/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authNoBodyHeaders(),
      });
      handleUnauthorized(res);
      const json = await res.json();
      if (!res.ok) return { success: false, error: json.error || 'Error al eliminar usuario' };
      return { success: true };
    } catch (e: any) {
      console.error('Error deleting user:', e);
      return { success: false, error: e.message };
    }
  }
};

