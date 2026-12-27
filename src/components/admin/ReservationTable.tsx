import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Search, Clock, Download } from 'lucide-react';
import { api, type Property } from '../../services/api';
import { exportToCSV } from '../../utils/exportToExcel';
import { parseLocalDate } from '../../utils/bookingEngine';
import { ALLOWED_STATUS_TRANSITIONS, RESERVATION_STATUS_LABELS } from '../../utils/constants';
import './ReservationTable.css';

function resolveCabinNames(res: any, propertyMap: Map<string, string>): string {
  if (res.assignedPropertyIds) {
    try {
      const ids = JSON.parse(res.assignedPropertyIds);
      if (Array.isArray(ids) && ids.length > 1) {
        return ids.map((id: string) => propertyMap.get(id) || 'Cabaña').join(' + ');
      }
    } catch {
      // ignore malformed JSON
    }
  }
  return res.property?.name || propertyMap.get(res.propertyId) || 'Villa MCJ';
}

export const ReservationTable: React.FC = () => {
  const [reservations, setReservations] = useState<any[]>([]);
  const [propertyMap, setPropertyMap] = useState<Map<string, string>>(new Map());
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('TODOS');

  const loadReservations = async () => {
    setLoading(true);
    try {
      const [resList, props] = await Promise.all([
        api.getReservations(),
        api.getAllProperties(),
      ]);
      setReservations(resList);
      setPropertyMap(new Map(props.map((p: Property) => [p.id, p.name])));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReservations();
  }, []);

  const handleStatusChange = async (id: string, newStatus: string) => {
    if (newStatus === 'CANCELADA' && !confirm('¿Seguro que deseas cancelar esta reserva? Se liberarán las fechas.')) {
      return;
    }
    const ok = await api.updateReservationStatus(id, newStatus);
    if (ok) {
      await loadReservations();
    } else {
      alert('No se pudo cambiar el estado de la reserva (verifica la transición o posibles conflictos).');
    }
  };

  const filtered = reservations.filter((r) => {
    const guestName = r.guest ? r.guest.fullName || `${r.guest.firstName || ''} ${r.guest.lastName || ''}` : '';
    const code = r.reservationCode || r.id || '';
    const matchesSearch =
      guestName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      code.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'TODOS' || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleExport = () => {
    const headers = [
      'Código Reserva', 'Huésped', 'Teléfono', 'Email',
      'Propiedad', 'Llegada (Check-In)', 'Salida (Check-Out)',
      'Aforo / Personas', 'Total (COP)', 'Anticipo Requerido',
      'Saldo Pendiente', 'Estado', 'Canal Origen', 'Fecha Reserva',
    ];
    const rows = filtered.map((r) => {
      const guestName = r.guest ? r.guest.fullName || `${r.guest.firstName || ''} ${r.guest.lastName || ''}` : '';
      return [
        r.reservationCode || r.id,
        guestName,
        r.guest?.phone || '',
        r.guest?.email || '',
        resolveCabinNames(r, propertyMap),
        r.checkIn,
        r.checkOut,
        r.guestsCount,
        r.totalPrice,
        r.depositRequired ?? Math.round(r.totalPrice * 0.5),
        r.balanceDue ?? r.totalPrice,
        r.status,
        r.source || 'WEB_DIRECT',
        r.createdAt ? new Date(r.createdAt).toLocaleDateString('es-CO') : '',
      ];
    });

    exportToCSV('Reservas_Villa_MCJ', headers, rows);
  };

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="p-6 border-b border-gray-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gray-50/50">
        <div className="relative w-full md:w-80">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por código o huésped..."
            className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-guamal-green"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto justify-end">
          <button
            onClick={handleExport}
            className="bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <Download size={15} />
            Exportar Excel
          </button>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-white px-4 py-2 border border-gray-200 rounded-xl text-xs sm:text-sm font-medium focus:outline-none focus:border-guamal-green"
          >
            <option value="TODOS">Todos los estados</option>
            <option value="PENDIENTE">Pendientes</option>
            <option value="CONFIRMADA">Confirmadas</option>
            <option value="CHECK_IN">Check-In</option>
            <option value="COMPLETADA">Completadas</option>
            <option value="CANCELADA">Canceladas</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-gray-400 text-sm">
          Cargando reservas desde la base de datos...
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-12 text-center text-gray-500">
          <Clock size={36} className="mx-auto text-gray-300 mb-2" />
          <p className="font-medium">No se encontraron reservas</p>
          <p className="text-xs text-gray-400">Las reservas creadas desde el portal web aparecerán aquí en tiempo real.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white text-[11px] font-bold text-gray-400 uppercase tracking-wider border-b border-gray-100">
                <th className="p-4">Código</th>
                <th className="p-4">Huésped</th>
                <th className="p-4">Cabaña(s)</th>
                <th className="p-4">Fechas (In / Out)</th>
                <th className="p-4 text-right">Total / Saldo</th>
                <th className="p-4 text-center">Estado</th>
              </tr>
            </thead>
            <tbody className="text-sm divide-y divide-gray-50">
              {filtered.map((res) => {
                const guestName = res.guest ? res.guest.fullName || `${res.guest.firstName || ''} ${res.guest.lastName || ''}` : 'Sin asignar';
                const propertyName = resolveCabinNames(res, propertyMap);
                const checkInDate = parseLocalDate(res.checkIn);
                const checkOutDate = parseLocalDate(res.checkOut);
                const isHoldExpired =
                  res.status === 'PENDIENTE' &&
                  res.expiresAt &&
                  new Date(res.expiresAt).getTime() < Date.now();

                return (
                  <tr key={res.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="p-4">
                      <span className="font-semibold text-guamal-green text-xs bg-guamal-green/10 px-2.5 py-1 rounded-lg tabular-nums">
                        {res.reservationCode || res.id.substring(0, 8).toUpperCase()}
                      </span>
                      {isHoldExpired && (
                        <span className="block text-[11px] text-red-600 mt-1">Hold vencido</span>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="font-semibold text-gray-900">{guestName}</div>
                      <div className="text-xs text-gray-500">{res.guest?.phone}</div>
                    </td>
                    <td className="p-4">
                      <span className="font-medium text-gray-800">{propertyName}</span>
                      <span className="text-xs text-gray-400 block tabular-nums">{res.guestsCount} personas</span>
                    </td>
                    <td className="p-4 text-xs text-gray-600 tabular-nums">
                      <div>Llegada: {checkInDate ? format(checkInDate, 'dd MMM yyyy', { locale: es }) : '—'}</div>
                      <div className="text-gray-400">Salida: {checkOutDate ? format(checkOutDate, 'dd MMM yyyy', { locale: es }) : '—'}</div>
                    </td>
                    <td className="p-4 text-right tabular-nums">
                      <div className="font-bold text-gray-900 text-sm">
                        ${Number(res.totalPrice).toLocaleString('es-CO')}
                      </div>
                      <div className="text-xs text-gray-500">
                        Saldo: ${Number(res.balanceDue ?? res.totalPrice).toLocaleString('es-CO')}
                      </div>
                    </td>
                    <td className="p-4 text-center">
                      <select
                        value={res.status}
                        disabled={res.status === 'COMPLETADA' || res.status === 'CANCELADA'}
                        onChange={(e) => handleStatusChange(res.id, e.target.value)}
                        className={`text-xs font-bold px-3 py-1.5 rounded-xl border focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${
                          res.status === 'CONFIRMADA' ? 'bg-green-50 text-green-800 border-green-200' :
                          res.status === 'PENDIENTE' ? 'bg-orange-50 text-orange-800 border-orange-200' :
                          res.status === 'CHECK_IN' ? 'bg-blue-50 text-blue-800 border-blue-200' :
                          res.status === 'COMPLETADA' ? 'bg-purple-50 text-purple-800 border-purple-200' :
                          'bg-red-50 text-red-800 border-red-200'
                        }`}
                      >
                        {(ALLOWED_STATUS_TRANSITIONS[res.status] || [res.status]).map((st) => (
                          <option key={st} value={st}>
                            {(RESERVATION_STATUS_LABELS[st] || st).toUpperCase()}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
