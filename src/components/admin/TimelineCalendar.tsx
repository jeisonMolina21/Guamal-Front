import React, { useEffect, useState } from 'react';
import { addDays, format, startOfWeek, subDays } from 'date-fns';
import { es } from 'date-fns/locale';
import { Plus, Trash2, X } from 'lucide-react';
import { api, type Property } from '../../services/api';
import { calcNights, parseLocalDate, todayIsoLocal } from '../../utils/bookingEngine';
import './TimelineCalendar.css';

function parseAssignedIds(raw: string | null | undefined, primaryId: string): string[] {
  const ids = new Set<string>([primaryId]);
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        parsed.forEach((id) => typeof id === 'string' && id && ids.add(id));
      }
    } catch {
      // ignore malformed JSON
    }
  }
  return Array.from(ids);
}

const STATUS_STYLE: Record<string, string> = {
  CONFIRMADA: 'bg-guamal-green text-white',
  CHECK_IN: 'bg-[#2A587D] text-white',
  COMPLETADA: 'bg-gray-700 text-white',
  PENDIENTE: 'bg-amber-100 text-amber-900 border border-amber-300',
};

export const TimelineCalendar: React.FC = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [properties, setProperties] = useState<Property[]>([]);
  const [reservations, setReservations] = useState<any[]>([]);
  const [blocks, setBlocks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [showBlockModal, setShowBlockModal] = useState(false);
  const [blockError, setBlockError] = useState('');
  const [blockForm, setBlockForm] = useState({
    propertyId: '',
    startDate: todayIsoLocal(),
    endDate: format(addDays(new Date(), 2), 'yyyy-MM-dd'),
    type: 'MANTENIMIENTO' as 'MANTENIMIENTO' | 'BLOQUEO_ADMIN' | 'EVENTO',
    reason: '',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [props, res, blks] = await Promise.all([
        api.getAllProperties(),
        api.getReservations(),
        api.getBlocks(),
      ]);
      setProperties(props);
      setReservations(res.filter((r) => r.status !== 'CANCELADA'));
      setBlocks(blks);
      if (!blockForm.propertyId && props[0]?.id) {
        setBlockForm((f) => ({ ...f, propertyId: props[0].id }));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setBlockError('');
    const result = await api.createBlock(blockForm);
    if (result.success) {
      setShowBlockModal(false);
      setBlockForm((f) => ({ ...f, reason: '' }));
      await loadData();
    } else {
      setBlockError(result.error || 'No se pudo bloquear las fechas.');
    }
  };

  const handleDeleteBlock = async (id: string) => {
    if (!confirm('¿Eliminar este bloqueo de fechas?')) return;
    const ok = await api.deleteBlock(id);
    if (ok) {
      await loadData();
    } else {
      alert('No se pudo eliminar el bloqueo. Intenta nuevamente.');
    }
  };

  const startDate = startOfWeek(currentDate, { weekStartsOn: 1 });
  const days = Array.from({ length: 14 }).map((_, i) => addDays(startDate, i));
  const windowStartStr = format(days[0], 'yyyy-MM-dd');
  const windowEndStr = format(addDays(days[days.length - 1], 1), 'yyyy-MM-dd');
  const todayStr = format(new Date(), 'yyyy-MM-dd');

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center text-sm text-gray-500">
        Cargando ocupación real de las cabañas...
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="p-4 border-b border-gray-100 flex flex-wrap justify-between items-center gap-3 bg-gray-50/50">
        <div>
          <h3 className="font-bold text-lg text-gray-900 capitalize">
            {format(startDate, 'MMMM yyyy', { locale: es })}
          </h3>
          <p className="text-xs text-gray-500 tabular-nums">
            {properties.length} cabañas · {reservations.length} reservas activas · {blocks.length} bloqueos
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setShowBlockModal(true)}
            className="px-3.5 py-2 text-xs font-semibold bg-guamal-green hover:bg-guamal-green-light text-white rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus size={14} /> Bloquear fechas
          </button>
          <button
            type="button"
            onClick={() => setCurrentDate(subDays(currentDate, 7))}
            aria-label="Semana anterior"
            className="p-2 hover:bg-gray-200 rounded-lg transition-colors cursor-pointer"
          >
            <svg className="w-5 h-5 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => setCurrentDate(new Date())}
            className="px-4 py-2 text-sm font-medium bg-white border border-gray-200 hover:bg-gray-50 rounded-lg transition-colors cursor-pointer"
          >
            Hoy
          </button>
          <button
            type="button"
            onClick={() => setCurrentDate(addDays(currentDate, 7))}
            aria-label="Semana siguiente"
            className="p-2 hover:bg-gray-200 rounded-lg transition-colors cursor-pointer"
          >
            <svg className="w-5 h-5 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[840px]">
          <div className="grid grid-cols-[200px_repeat(14,1fr)] border-b border-gray-100">
            <div className="p-4 bg-white sticky left-0 z-10 border-r border-gray-100 flex items-end">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Cabaña</span>
            </div>
            {days.map((day, i) => {
              const dayStr = format(day, 'yyyy-MM-dd');
              const isToday = dayStr === todayStr;
              return (
                <div
                  key={i}
                  className={`p-2 border-r border-gray-50 flex flex-col items-center justify-center ${
                    isToday ? 'bg-emerald-50' : ''
                  }`}
                >
                  <span className={`text-xs ${isToday ? 'text-guamal-green font-bold' : 'text-gray-400 uppercase'}`}>
                    {format(day, 'EEE', { locale: es })}
                  </span>
                  <span className={`text-lg tabular-nums ${isToday ? 'text-guamal-green font-bold' : 'text-gray-700 font-medium'}`}>
                    {format(day, 'd')}
                  </span>
                </div>
              );
            })}
          </div>

          {properties.map((property) => {
            const propReservations = reservations.filter((r) => {
              const ids = parseAssignedIds(r.assignedPropertyIds, r.propertyId);
              return ids.includes(property.id) && r.checkIn < windowEndStr && r.checkOut > windowStartStr;
            });
            const propBlocks = blocks.filter(
              (b) => b.propertyId === property.id && b.startDate < windowEndStr && b.endDate > windowStartStr
            );

            return (
              <div
                key={property.id}
                className="grid grid-cols-[200px_repeat(14,1fr)] border-b border-gray-50 hover:bg-gray-50/40 transition-colors"
              >
                <div className="p-4 bg-white sticky left-0 z-10 border-r border-gray-100 flex flex-col justify-center">
                  <span className="font-medium text-gray-800 text-sm">{property.name}</span>
                  <span className="text-xs text-gray-400">
                    {property.capacity} huéspedes{property.status !== 'ACTIVA' ? ` · ${property.status}` : ''}
                  </span>
                </div>

                {days.map((day, i) => {
                  const dayStr = format(day, 'yyyy-MM-dd');
                  const startingRes = propReservations.filter((r) => {
                    const effectiveStart = r.checkIn < windowStartStr ? windowStartStr : r.checkIn;
                    return effectiveStart === dayStr;
                  });
                  const startingBlocks = propBlocks.filter((b) => {
                    const effectiveStart = b.startDate < windowStartStr ? windowStartStr : b.startDate;
                    return effectiveStart === dayStr;
                  });

                  return (
                    <div key={i} className="relative border-r border-gray-50 h-16 p-1">
                      {startingBlocks.map((b) => {
                        const effectiveStart = b.startDate < windowStartStr ? windowStartStr : b.startDate;
                        const effectiveEnd = b.endDate > windowEndStr ? windowEndStr : b.endDate;
                        const spanDays = Math.max(1, calcNights(effectiveStart, effectiveEnd));
                        return (
                          <div
                            key={b.id}
                            title={`Bloqueo (${b.type}): ${b.reason || 'Sin motivo'}`}
                            className="absolute top-2 bottom-2 left-1 rounded-lg bg-red-100 border border-red-300 text-red-900 flex items-center justify-between gap-1 px-2 z-[2]"
                            style={{ width: `calc(${spanDays} * 100% - 8px)` }}
                          >
                            <span className="text-[11px] font-semibold truncate">{b.reason || b.type}</span>
                            <button
                              type="button"
                              onClick={() => handleDeleteBlock(b.id)}
                              aria-label="Eliminar bloqueo"
                              className="text-red-700 hover:text-red-900 shrink-0 cursor-pointer"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        );
                      })}
                      {startingRes.map((r) => {
                        const effectiveStart = r.checkIn < windowStartStr ? windowStartStr : r.checkIn;
                        const effectiveEnd = r.checkOut > windowEndStr ? windowEndStr : r.checkOut;
                        const spanDays = Math.max(1, calcNights(effectiveStart, effectiveEnd));
                        const guestName = r.guest?.fullName || 'Huésped';
                        const cls = STATUS_STYLE[r.status] || 'bg-gray-200 text-gray-800';
                        const parsedIn = parseLocalDate(r.checkIn);
                        const parsedOut = parseLocalDate(r.checkOut);
                        const inLabel = parsedIn ? format(parsedIn, 'dd/MM') : '—';
                        const outLabel = parsedOut ? format(parsedOut, 'dd/MM') : '—';

                        return (
                          <div
                            key={r.id}
                            title={`${guestName} · ${r.reservationCode || ''} (${inLabel} - ${outLabel}) · ${r.status}`}
                            className={`absolute top-2 bottom-2 left-1 rounded-lg shadow-sm flex items-center px-2.5 z-[3] ${cls}`}
                            style={{ width: `calc(${spanDays} * 100% - 8px)` }}
                          >
                            <span className="text-xs font-semibold truncate">{guestName}</span>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      <div className="p-4 border-t border-gray-100 flex flex-wrap gap-4 text-xs text-gray-600 bg-gray-50/40">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-guamal-green inline-block" /> Confirmada
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-[#2A587D] inline-block" /> Check-in
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-amber-200 border border-amber-300 inline-block" /> Pendiente
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-red-100 border border-red-300 inline-block" /> Bloqueo / Mantenimiento
        </span>
      </div>

      {showBlockModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-7 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif font-bold text-xl text-gray-900">Bloquear fechas</h3>
              <button onClick={() => setShowBlockModal(false)} className="text-gray-400 hover:text-gray-700 cursor-pointer">
                <X size={20} />
              </button>
            </div>
            {blockError && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">{blockError}</div>
            )}
            <form onSubmit={handleCreateBlock} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Cabaña</label>
                <select
                  required
                  value={blockForm.propertyId}
                  onChange={(e) => setBlockForm({ ...blockForm, propertyId: e.target.value })}
                  className="w-full text-sm border border-gray-200 rounded-xl p-3 bg-gray-50"
                >
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Desde</label>
                  <input
                    type="date"
                    required
                    value={blockForm.startDate}
                    onChange={(e) => setBlockForm({ ...blockForm, startDate: e.target.value })}
                    className="w-full text-sm border border-gray-200 rounded-xl p-3"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Hasta</label>
                  <input
                    type="date"
                    required
                    value={blockForm.endDate}
                    onChange={(e) => setBlockForm({ ...blockForm, endDate: e.target.value })}
                    className="w-full text-sm border border-gray-200 rounded-xl p-3"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Tipo</label>
                <select
                  value={blockForm.type}
                  onChange={(e) => setBlockForm({ ...blockForm, type: e.target.value as any })}
                  className="w-full text-sm border border-gray-200 rounded-xl p-3 bg-gray-50"
                >
                  <option value="MANTENIMIENTO">Mantenimiento</option>
                  <option value="BLOQUEO_ADMIN">Uso administrativo / propietario</option>
                  <option value="EVENTO">Evento privado</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Motivo (opcional)</label>
                <input
                  type="text"
                  placeholder="Ej. Pintura de terraza"
                  value={blockForm.reason}
                  onChange={(e) => setBlockForm({ ...blockForm, reason: e.target.value })}
                  className="w-full text-sm border border-gray-200 rounded-xl p-3"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBlockModal(false)}
                  className="flex-1 py-3 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-xl bg-guamal-green hover:bg-guamal-green-light text-white text-sm font-semibold cursor-pointer"
                >
                  Guardar bloqueo
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
