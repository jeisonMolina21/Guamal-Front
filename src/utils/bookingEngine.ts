import { API_URL, MOCK_PROPERTIES, type Property } from '../services/api';

export interface BookingBundle {
  id: string;
  type: 'SINGLE' | 'BUNDLE';
  properties: Property[];
  totalCapacity: number;
  totalPrice: number;
  description: string;
}

/**
 * Fetches available properties from backend.
 * - Legitimate `200 []` (fully booked) returns `0` — NEVER fakes availability!
 * - Only falls back to canonical MOCK_PROPERTIES (real UUIDs) when backend is unreachable.
 */
export async function getAvailableCapacity(checkIn: string, checkOut: string): Promise<number> {
  if (!checkIn || !checkOut) return 0;

  try {
    const res = await fetch(
      `${API_URL}/properties?checkIn=${encodeURIComponent(checkIn)}&checkOut=${encodeURIComponent(checkOut)}`
    );
    if (res.ok) {
      const properties: Property[] = await res.json();
      if (Array.isArray(properties)) {
        return properties.reduce((acc, prop) => acc + (Number(prop.capacity) || 0), 0);
      }
    }
    return 0;
  } catch {
    return MOCK_PROPERTIES.reduce((acc, prop) => acc + prop.capacity, 0);
  }
}

/**
 * Finds single cabins and multi-cabin combinations for the requested guests & dates.
 * Returns `[]` cleanly when the backend confirms all cabins are booked.
 */
export async function findBookingBundles(
  guestsCount: number,
  checkIn: string,
  checkOut: string
): Promise<BookingBundle[]> {
  if (!checkIn || !checkOut || checkOut <= checkIn) return [];

  let availableProps: Property[] = [];
  let reachedBackend = false;

  try {
    const res = await fetch(
      `${API_URL}/properties?checkIn=${encodeURIComponent(checkIn)}&checkOut=${encodeURIComponent(checkOut)}`
    );
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) {
        reachedBackend = true;
        availableProps = data.map((p: any) => ({
          id: String(p.id),
          name: p.name,
          description: p.description || '',
          capacity: Number(p.capacity) || 0,
          pricePerNight: Number(p.pricePerNight || p.basePrice) || 0,
          imageUrl: p.imageUrl || '/hero-cabanas.jpg',
        }));
      }
    }
  } catch {
    reachedBackend = false;
  }

  if (!reachedBackend) {
    availableProps = MOCK_PROPERTIES;
  }

  if (availableProps.length === 0) return [];

  const bundles: BookingBundle[] = [];

  // 1. Single cabins fitting the entire group
  const singles = availableProps.filter((p) => p.capacity >= guestsCount);
  singles.forEach((p) => {
    bundles.push({
      id: p.id,
      type: 'SINGLE',
      properties: [p],
      totalCapacity: p.capacity,
      totalPrice: p.pricePerNight,
      description: 'Ideal para tu grupo en una sola cabaña.',
    });
  });

  // 2. Multi-cabin bundle if no single cabin fits (or large groups > 5)
  if ((singles.length === 0 || guestsCount > 5) && guestsCount > 0) {
    const sorted = [...availableProps].sort((a, b) => b.capacity - a.capacity);
    let currentCapacity = 0;
    let currentPrice = 0;
    const selected: Property[] = [];

    for (const prop of sorted) {
      if (currentCapacity < guestsCount) {
        selected.push(prop);
        currentCapacity += prop.capacity;
        currentPrice += prop.pricePerNight;
      }
    }

    if (currentCapacity >= guestsCount && selected.length > 1) {
      bundles.push({
        id: `bundle-${selected.map((s) => s.id.slice(0, 4)).join('-')}`,
        type: 'BUNDLE',
        properties: selected,
        totalCapacity: currentCapacity,
        totalPrice: currentPrice,
        description: `Combinación: ${selected.map((s) => s.name).join(' + ')}`,
      });
    }
  }

  return bundles;
}

/**
 * Local calendar helper: YYYY-MM-DD in Colombia time (America/Bogota, UTC-5).
 */
export function todayIsoLocal(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

/**
 * Integer nights between two YYYY-MM-DD strings without UTC-5 shift.
 */
export function calcNights(checkIn: string, checkOut: string): number {
  if (!checkIn || !checkOut) return 0;
  const [y1, m1, d1] = checkIn.split('-').map(Number);
  const [y2, m2, d2] = checkOut.split('-').map(Number);
  if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) return 0;
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / (1000 * 60 * 60 * 24));
}

/**
 * Parses a YYYY-MM-DD string as a local Date object (prevents -1 day UTC shift in Colombia).
 */
export function parseLocalDate(iso: string): Date {
  const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return new Date(iso);
  return new Date(y, m - 1, d);
}
