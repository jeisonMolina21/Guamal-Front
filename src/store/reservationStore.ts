import { persistentMap } from '@nanostores/persistent';

export type ReservationState = {
  checkInDate: string;
  checkOutDate: string;
  guestsCount: string;
  selectedPropertyId: string;
  selectedPropertyIds: string; // JSON array of UUIDs for multi-cabin bundles
  guestName: string;
  guestEmail: string;
  guestPhone: string;
};

export const reservationStore = persistentMap<ReservationState>(
  'reservationState:',
  {
    checkInDate: '',
    checkOutDate: '',
    guestsCount: '2',
    selectedPropertyId: '',
    selectedPropertyIds: '',
    guestName: '',
    guestEmail: '',
    guestPhone: '',
  }
);

export function parseSelectedIds(raw: string | undefined, fallbackId?: string): string[] {
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const clean = parsed.filter((id): id is string => typeof id === 'string' && id.trim().length > 0);
        if (clean.length > 0) return clean;
      }
    } catch {
      // ignore malformed JSON
    }
  }
  return fallbackId && fallbackId !== 'bundle' ? [fallbackId] : [];
}

export function clearBookingSelection(): void {
  reservationStore.set({
    ...reservationStore.get(),
    checkInDate: '',
    checkOutDate: '',
    selectedPropertyId: '',
    selectedPropertyIds: '',
  });
}
