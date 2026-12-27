import React, { useState, useEffect } from 'react';
import { useStore } from '@nanostores/react';
import { CreditCard, Download, Plus, Search, X, Check, AlertCircle } from 'lucide-react';
import { api } from '../../services/api';
import { currentUser } from '../../store/authStore';
import { isAdminRole } from '../../utils/constants';
import { exportToCSV } from '../../utils/exportToExcel';
import './PaymentsTable.css';

export const PaymentsTable: React.FC = () => {
  const loggedUser = useStore(currentUser);
  const isAdmin = isAdminRole(loggedUser?.role);

  const [payments, setPayments] = useState<any[]>([]);
  const [reservations, setReservations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('TODOS');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [refundingId, setRefundingId] = useState<string | null>(null);
  const [modalError, setModalError] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    reservationId: '',
    amount: '',
    method: 'TRANSFERENCIA_BANCOLOMBIA',
    status: isAdmin ? 'APROBADO' : 'PENDIENTE',
    transactionId: '',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [payData, resData] = await Promise.all([api.getPayments(), api.getReservations()]);
      setPayments(payData);
      setReservations(resData.filter((r) => r.status !== 'CANCELADA'));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    setForm((prev) => ({ ...prev, status: isAdmin ? prev.status : 'PENDIENTE' }));
  }, [isAdmin]);

  useEffect(() => {
    if (!showModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) setShowModal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showModal, submitting]);

  const showNotification = (text: string, type: 'success' | 'error' = 'success') => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 4000);
  };

  const handleStatusChange = async (paymentId: string, newStatus: string) => {
    if (newStatus === 'RECHAZADO' && !confirm('¿Marcar este pago como RECHAZADO?')) return;
    const success = await api.updatePaymentStatus(paymentId, newStatus);
    if (success) {
      await loadData();
      showNotification(`Pago actualizado a ${newStatus} y saldo recalculado.`);
    } else {
      showNotification('No se pudo actualizar el estado del pago.', 'error');
    }
  };

  const handleCreatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.reservationId || !form.amount) return;
    setModalError('');
    setSubmitting(true);
    const result = await api.createPayment({
      reservationId: form.reservationId,
      amount: Number(form.amount),
      method: form.method,
      status: isAdmin ? form.status : 'PENDIENTE',
      transactionId: form.transactionId.trim() || undefined,
    });
    setSubmitting(false);

    if (result.success) {
      setShowModal(false);
      setModalError('');
      setForm({ reservationId: '', amount: '', method: 'TRANSFERENCIA_BANCOLOMBIA', status: isAdmin ? 'APROBADO' : 'PENDIENTE', transactionId: '' });
      await loadData();
      showNotification('Pago registrado y saldo de reserva actualizado.');
    } else {
      setModalError(result.error || 'Error al registrar el pago.');
    }
  };

  const handleExport = () => {
    const headers = [
      'ID Pago', 'Referencia', 'Código Reserva', 'Huésped', 'Teléfono',
      'Propiedad', 'Monto (COP)', 'Método', 'Estado', 'Fecha',
    ];
    const rows = filteredPayments.map((p) => {
      const guest = p.reservation?.guest;
      const guestName = guest ? guest.fullName || '' : 'Sin asignar';
      const resCode = p.reservation?.reservationCode || p.reservationId || 'N/A';
      const propName = p.reservation?.property?.name || 'Villa MCJ';
      const dateStr = p.createdAt ? new Date(p.createdAt).toLocaleDateString('es-CO') : '';
      return [
        p.id,
        p.transactionId || '',
        resCode,
        guestName,
        guest?.phone || '',
        propName,
        p.amount || 0,
        p.method || 'TRANSFERENCIA',
        p.status || 'PENDIENTE',
        dateStr,
      ];
    });

    exportToCSV('Libro_Pagos_Villa_MCJ', headers, rows);
    showNotification('Reporte de pagos descargado en Excel/CSV.');
  };

  const filteredPayments = payments.filter((p) => {
    const guest = p.reservation?.guest;
    const guestName = guest ? guest.fullName || '' : '';
    const query = searchTerm.toLowerCase();
    const matchesSearch =
      p.id?.toLowerCase().includes(query) ||
      p.transactionId?.toLowerCase().includes(query) ||
      p.reservation?.reservationCode?.toLowerCase().includes(query) ||
      guestName.toLowerCase().includes(query) ||
      p.method?.toLowerCase().includes(query);
    const matchesStatus = statusFilter === 'TODOS' || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalCollected = filteredPayments
    .filter((p) => p.status === 'APROBADO')
    .reduce((acc, curr) => acc + Number(curr.amount || 0), 0);

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
      {message && (
        <div
          className={`p-4 mx-6 mt-6 rounded-2xl flex items-center justify-between ${
            message.type === 'success'
              ? 'bg-green-50 text-green-800 border border-green-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          <div className="flex items-center gap-2 text-sm font-semibold">
            {message.type === 'success' ? <Check size={18} /> : <AlertCircle size={18} />}
            <span>{message.text}</span>
          </div>
          <button onClick={() => setMessage(null)} className="text-gray-400 hover:text-gray-700 cursor-pointer">
            <X size={16} />
          </button>
        </div>
      )}

      <div className="p-6 border-b border-gray-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-gray-50/50">
        <div>
          <h3 className="text-lg font-serif font-bold text-gray-800 flex items-center gap-2">
            <CreditCard size={20} className="text-guamal-green" />
            Registro de Pagos y Anticipos
          </h3>
          <p className="text-xs text-gray-500 tabular-nums">
            Total Aprobado en Vista: <span className="font-bold text-guamal-green">${totalCollected.toLocaleString('es-CO')} COP</span>
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => setShowModal(true)}
            className="bg-guamal-green hover:bg-guamal-green-light text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 cursor-pointer"
          >
            <Plus size={16} />
            Registrar pago
          </button>
          <button
            onClick={handleExport}
            className="bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <Download size={16} />
            Exportar Excel
          </button>
        </div>
      </div>

      <div className="p-4 border-b border-gray-100 flex flex-col sm:flex-row items-center gap-3 bg-white">
        <div className="relative flex-1 w-full">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por referencia, reserva o huésped..."
            className="w-full pl-10 pr-4 py-2 bg-gray-50/70 border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-guamal-green"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 text-xs sm:text-sm font-medium text-gray-700 focus:outline-none focus:border-guamal-green w-full sm:w-auto"
        >
          <option value="TODOS">Todos los estados</option>
          <option value="APROBADO">Aprobados</option>
          <option value="PENDIENTE">Pendientes</option>
          <option value="RECHAZADO">Rechazados</option>
          <option value="REEMBOLSADO">Reembolsados</option>
        </select>
      </div>

      {loading ? (
        <div className="p-12 text-center text-gray-400 text-sm">Cargando pagos desde la base de datos...</div>
      ) : filteredPayments.length === 0 ? (
        <div className="p-12 text-center text-gray-500">
          <CreditCard size={36} className="mx-auto text-gray-300 mb-2" />
          <p className="font-medium">No hay pagos registrados</p>
          <p className="text-xs text-gray-400 mt-1">Usa “Registrar pago” para ingresar abonos o transferencias reales.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white border-b border-gray-100 text-[11px] uppercase tracking-wider text-gray-500">
                <th className="p-4 font-semibold">Referencia</th>
                <th className="p-4 font-semibold">Reserva / Huésped</th>
                <th className="p-4 font-semibold">Monto</th>
                <th className="p-4 font-semibold">Método</th>
                <th className="p-4 font-semibold">Fecha</th>
                <th className="p-4 font-semibold text-center">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-sm">
              {filteredPayments.map((payment) => {
                const guestName = payment.reservation?.guest?.fullName || 'Huésped';
                const resCode = payment.reservation?.reservationCode || payment.reservationId;
                const dateStr = payment.createdAt ? new Date(payment.createdAt).toLocaleDateString('es-CO') : 'Reciente';
                const isApproved = payment.status === 'APROBADO';

                return (
                  <tr key={payment.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="p-4">
                      <span className="text-xs font-semibold text-gray-700 bg-gray-100 px-2 py-1 rounded-md tabular-nums">
                        {payment.transactionId || payment.id.slice(0, 8).toUpperCase()}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-semibold text-gray-900">{guestName}</span>
                        <span className="text-xs text-gray-400 tabular-nums">Res: {resCode}</span>
                      </div>
                    </td>
                    <td className="p-4 font-bold text-gray-900 text-sm tabular-nums">
                      ${Number(payment.amount).toLocaleString('es-CO')} COP
                    </td>
                    <td className="p-4">
                      <span className="text-xs font-semibold text-gray-700 bg-gray-100 px-2.5 py-1 rounded-lg">
                        {payment.method || 'TRANSFERENCIA'}
                      </span>
                    </td>
                    <td className="p-4 text-xs text-gray-600 tabular-nums">{dateStr}</td>
                    <td className="p-4 text-center">
                      <div className="inline-flex items-center gap-2">
                        {isAdmin ? (
                          <select
                            aria-label={`Estado del pago ${payment.transactionId || payment.id}`}
                            value={payment.status || 'PENDIENTE'}
                            disabled={payment.status === 'REEMBOLSADO' || payment.status === 'APROBADO'}
                            onChange={(e) => handleStatusChange(payment.id, e.target.value)}
                            className={`text-xs font-bold px-3 py-1.5 rounded-xl border focus:outline-none disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer ${
                              isApproved
                                ? 'bg-green-50 text-green-800 border-green-200'
                                : payment.status === 'RECHAZADO'
                                  ? 'bg-red-50 text-red-800 border-red-200'
                                  : payment.status === 'REEMBOLSADO'
                                    ? 'bg-purple-50 text-purple-800 border-purple-200'
                                    : 'bg-yellow-50 text-yellow-800 border-yellow-200'
                            }`}
                          >
                            <option value="PENDIENTE">PENDIENTE</option>
                            <option value="APROBADO">APROBADO</option>
                            <option value="RECHAZADO">RECHAZADO</option>
                            {payment.status === 'REEMBOLSADO' && (
                              <option value="REEMBOLSADO">REEMBOLSADO</option>
                            )}
                          </select>
                        ) : (
                          <span
                            className={`text-xs font-bold px-3 py-1.5 rounded-xl border ${
                              isApproved
                                ? 'bg-green-50 text-green-800 border-green-200'
                                : payment.status === 'RECHAZADO'
                                  ? 'bg-red-50 text-red-800 border-red-200'
                                  : payment.status === 'REEMBOLSADO'
                                    ? 'bg-purple-50 text-purple-800 border-purple-200'
                                    : 'bg-yellow-50 text-yellow-800 border-yellow-200'
                            }`}
                          >
                            {payment.status || 'PENDIENTE'}
                          </span>
                        )}
                        {isAdmin && isApproved && (
                          <button
                            type="button"
                            disabled={refundingId === payment.id}
                            onClick={async () => {
                              if (!confirm('¿Marcar este pago como reembolsado?')) return;
                              setRefundingId(payment.id);
                              const res = await api.refundPayment(payment.id, 'Reembolso administrativo');
                              setRefundingId(null);
                              if (res.success) {
                                await loadData();
                                showNotification('Pago reembolsado y saldo recalculado.');
                              } else {
                                showNotification(res.error || 'Error al reembolsar.', 'error');
                              }
                            }}
                            className="text-xs text-purple-700 hover:underline font-medium cursor-pointer disabled:opacity-50"
                          >
                            {refundingId === payment.id ? 'Procesando...' : 'Reembolsar'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-3xl max-w-md w-full p-7 shadow-2xl" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-serif font-bold text-xl text-gray-900">Registrar pago</h3>
              <button type="button" aria-label="Cerrar" onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-700 cursor-pointer">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreatePayment} className="space-y-4">
              {modalError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                  <AlertCircle size={14} className="shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Reserva</label>
                <select
                  required
                  value={form.reservationId}
                  onChange={(e) => {
                    const selected = reservations.find((r) => r.id === e.target.value);
                    const bal = selected ? Number(selected.balanceDue ?? selected.totalPrice) : 0;
                    const dep = selected ? Number(selected.depositRequired || bal) : 0;
                    const suggested = bal > 0 ? Math.min(dep || bal, bal) : '';
                    setForm({
                      ...form,
                      reservationId: e.target.value,
                      amount: String(suggested),
                    });
                  }}
                  className="w-full text-sm border border-gray-200 rounded-xl p-3 bg-gray-50"
                >
                  <option value="">Selecciona una reserva...</option>
                  {reservations
                    .filter((r) => r.status !== 'CANCELADA' && Number(r.balanceDue ?? r.totalPrice) > 0)
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.reservationCode} · {r.guest?.fullName || 'Huésped'} (Saldo ${Number(r.balanceDue ?? r.totalPrice).toLocaleString('es-CO')})
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Monto (COP)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    className="w-full text-sm border border-gray-200 rounded-xl p-3"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Estado</label>
                  <select
                    disabled={!isAdmin}
                    value={isAdmin ? form.status : 'PENDIENTE'}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full text-sm border border-gray-200 rounded-xl p-3 bg-gray-50 disabled:opacity-70"
                  >
                    <option value="PENDIENTE">Pendiente</option>
                    {isAdmin && <option value="APROBADO">Aprobado</option>}
                    {isAdmin && <option value="RECHAZADO">Rechazado</option>}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Método</label>
                <select
                  value={form.method}
                  onChange={(e) => setForm({ ...form, method: e.target.value })}
                  className="w-full text-sm border border-gray-200 rounded-xl p-3 bg-gray-50"
                >
                  <option value="TRANSFERENCIA_BANCOLOMBIA">Bancolombia</option>
                  <option value="NEQUI">Nequi</option>
                  <option value="DAVIPLATA">Daviplata</option>
                  <option value="EFECTIVO">Efectivo</option>
                  <option value="TARJETA">Tarjeta</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Número de comprobante (opcional)</label>
                <input
                  type="text"
                  placeholder="Ej. TR-983412"
                  value={form.transactionId}
                  onChange={(e) => setForm({ ...form, transactionId: e.target.value })}
                  className="w-full text-sm border border-gray-200 rounded-xl p-3"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 py-3 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-3 rounded-xl bg-guamal-green hover:bg-guamal-green-light text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Guardando...' : 'Guardar pago'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
