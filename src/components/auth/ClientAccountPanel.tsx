import React, { useEffect, useState } from 'react';
import { useStore } from '@nanostores/react';
import {
  Calendar,
  CreditCard,
  LogOut,
  Shield,
  User as UserIcon,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  MessageCircle,
  Lock,
  Search,
} from 'lucide-react';
import {
  currentUser,
  clearAuthSession,
  isAuthModalOpen,
  setAuthSession,
  type UserRole,
} from '../../store/authStore';
import { publicSettings } from '../../store/settingsStore';
import { api } from '../../services/api';
import {
  ROLE_META,
  ROLE_PRIORITY,
  RESERVATION_STATUS_LABELS,
  isStaffRole,
} from '../../utils/constants';
import { buildWhatsAppUrl } from '../../utils/formatters';

interface PaymentItem {
  id: string;
  amount: number;
  method: string;
  status: string;
  transactionId?: string | null;
  createdAt?: string;
}

interface ReservationItem {
  id: string;
  reservationCode: string;
  property?: { id: string; name: string; imageUrl?: string } | null;
  assignedCabins?: { id: string; name: string; imageUrl?: string }[];
  checkIn: string;
  checkOut: string;
  guestsCount: number;
  totalPrice: number;
  depositRequired: number;
  balanceDue: number;
  status: string;
  expiresAt?: string | null;
  payments?: PaymentItem[];
}

const STATUS_BADGE: Record<string, string> = {
  PENDIENTE: 'bg-[#D49A3A]/15 text-[#8A5A10] border-[#D49A3A]/35',
  CONFIRMADA: 'bg-emerald-700/12 text-emerald-900 border-emerald-700/25',
  CHECK_IN: 'bg-sky-700/12 text-sky-900 border-sky-700/25',
  COMPLETADA: 'bg-[#11221E]/10 text-[#11221E] border-[#11221E]/20',
  CANCELADA: 'bg-rose-700/12 text-rose-900 border-rose-700/25',
};

const PAY_STATUS_BADGE: Record<string, string> = {
  APROBADO: 'text-emerald-800 bg-emerald-700/10',
  PENDIENTE: 'text-[#8A5A10] bg-[#D49A3A]/15',
  RECHAZADO: 'text-rose-800 bg-rose-700/10',
  REEMBOLSADO: 'text-sky-800 bg-sky-700/10',
};

export const ClientAccountPanel: React.FC = () => {
  const user = useStore(currentUser);
  const settings = useStore(publicSettings);
  const [hydrated, setHydrated] = useState(false);
  const [tab, setTab] = useState<'reservas' | 'perfil'>('reservas');

  const [reservations, setReservations] = useState<ReservationItem[]>([]);
  const [loadingRes, setLoadingRes] = useState(false);
  const [resError, setResError] = useState('');

  // Per-reservation checkout / cancel feedback
  const [busyId, setBusyId] = useState<string | null>(null);
  const [manualTransferByRes, setManualTransferByRes] = useState<
    Record<string, { reference: string; amount: number; bancolombia?: string | null; nequiDaviplata?: string | null }>
  >({});
  const [cancelConfirmId, setCancelConfirmId] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Profile form state
  const [profileName, setProfileName] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileNotice, setProfileNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Multi-role live switch state (with step-up password modal when elevating)
  const [stepUpRole, setStepUpRole] = useState<UserRole | null>(null);
  const [stepUpPassword, setStepUpPassword] = useState('');
  const [stepUpBusy, setStepUpBusy] = useState(false);
  const [stepUpError, setStepUpError] = useState('');

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated || !user) return;
    setProfileName(user.name || '');
    setProfileEmail(user.email || '');
    loadMyReservations();
  }, [hydrated, user?.id]);

  async function loadMyReservations() {
    setLoadingRes(true);
    setResError('');
    const result = await api.getMyReservations();
    if (!result.success) {
      setResError(result.error || 'No se pudieron cargar tus reservas.');
    } else {
      setReservations(result.reservations);
    }
    setLoadingRes(false);
  }

  async function handlePay(res: ReservationItem, option: 'DEPOSIT' | 'FULL') {
    setActionNotice(null);
    setBusyId(res.id);
    const out = await api.createCheckout(res.reservationCode || res.id, option);
    setBusyId(null);
    if (!out.success) {
      setActionNotice({ type: 'err', text: out.error || 'No se pudo iniciar el pago.' });
      return;
    }
    if (out.gateway === 'wompi' && out.checkoutUrl) {
      window.location.href = out.checkoutUrl;
      return;
    }
    setManualTransferByRes((prev) => ({
      ...prev,
      [res.id]: {
        reference: out.reference || res.reservationCode,
        amount: Number(out.amount || 0),
        bancolombia: out.bankTransfer?.bancolombia,
        nequiDaviplata: out.bankTransfer?.nequiDaviplata,
      },
    }));
    await loadMyReservations();
  }

  async function handleCancel(res: ReservationItem) {
    setActionNotice(null);
    setBusyId(res.id);
    const out = await api.cancelReservation(res.id, 'Cancelada desde Mi cuenta');
    setBusyId(null);
    setCancelConfirmId(null);
    if (!out.success) {
      setActionNotice({ type: 'err', text: out.error || 'No se pudo cancelar la reserva.' });
      return;
    }
    const refund = Number(out.policy?.refundAmount || 0);
    const policyLabel = out.policy?.policyLabel || 'Cancelación procesada.';
    setActionNotice({
      type: 'ok',
      text: `Reserva ${res.reservationCode} cancelada. ${policyLabel}${
        refund > 0 ? ` Reembolso estimado: $${refund.toLocaleString('es-CO')} COP.` : ''
      }`,
    });
    await loadMyReservations();
  }

  async function handleProfileSubmit(e: React.FormEvent) {
    e.preventDefault();
    setProfileNotice(null);
    setProfileBusy(true);
    const payload: Record<string, string> = {};
    if (profileName.trim() !== user?.name) payload.name = profileName.trim();
    if (profileEmail.trim().toLowerCase() !== user?.email?.toLowerCase()) payload.email = profileEmail.trim();
    if (newPassword) payload.newPassword = newPassword;
    if (currentPassword) payload.currentPassword = currentPassword;

    if (Object.keys(payload).length === 0) {
      setProfileBusy(false);
      setProfileNotice({ type: 'ok', text: 'No hay cambios pendientes.' });
      return;
    }

    const res = await api.updateMe(payload);
    setProfileBusy(false);
    if (!res.success || !res.user) {
      setProfileNotice({ type: 'err', text: res.error || 'No se pudo actualizar el perfil.' });
      return;
    }

    const activeToken = res.token || localStorage.getItem('guamal_token') || '';
    if (activeToken) {
      setAuthSession(activeToken, res.user);
    }
    setCurrentPassword('');
    setNewPassword('');
    setProfileNotice({ type: 'ok', text: 'Perfil actualizado correctamente.' });
  }

  async function switchRole(targetRole: UserRole, password?: string) {
    if (!user || targetRole === user.role) return;
    const currentRank = ROLE_PRIORITY[user.role] ?? 1;
    const targetRank = ROLE_PRIORITY[targetRole] ?? 1;

    if (targetRank > currentRank && !password) {
      setStepUpRole(targetRole);
      setStepUpPassword('');
      setStepUpError('');
      return;
    }

    setStepUpBusy(true);
    setStepUpError('');
    const out = await api.selectRole(targetRole, undefined, password);
    setStepUpBusy(false);

    if (!out.success || !out.token || !out.user) {
      if (out.code === 'STEP_UP_REQUIRED') {
        setStepUpRole(targetRole);
        setStepUpError(out.error || 'Confirma tu contraseña para cambiar de rol.');
        return;
      }
      setStepUpError(out.error || 'No se pudo cambiar de rol.');
      setActionNotice({ type: 'err', text: out.error || 'No se pudo cambiar de rol.' });
      return;
    }

    setAuthSession(out.token, out.user);
    setStepUpRole(null);
    setStepUpPassword('');
    window.location.href = isStaffRole(out.user.role) ? '/admin' : '/mi-cuenta';
  }

  if (!hydrated) {
    return (
      <div className="max-w-5xl mx-auto px-5 sm:px-10 py-16 text-center text-sm text-[#445651]">
        Cargando tu cuenta...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-5 py-16">
        <div className="rounded-3xl bg-[#0A110F] text-[#F6F3EC] p-8 sm:p-10 text-center space-y-5 shadow-2xl border border-white/10">
          <div className="w-12 h-12 rounded-full bg-white/10 mx-auto flex items-center justify-center">
            <UserIcon size={20} />
          </div>
          <h1 className="font-display-serif text-3xl font-light">Mi cuenta</h1>
          <p className="text-sm text-[#F6F3EC]/70 leading-relaxed">
            Inicia sesión o crea una cuenta para ver todas tus reservas, pagos y actualizar tus datos.
            También puedes consultar una reserva puntual usando su código.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <button
              type="button"
              onClick={() => isAuthModalOpen.set(true)}
              className="btn-editorial px-6 py-3 rounded-full bg-[#F6F3EC] text-[#11221E] text-sm font-medium cursor-pointer"
            >
              Iniciar sesión
            </button>
            <a
              href="/reservar/mi-reserva"
              className="btn-editorial px-6 py-3 rounded-full border border-white/25 text-[#F6F3EC] hover:bg-white/10 text-sm inline-flex items-center justify-center gap-2"
            >
              <Search size={14} />
              <span>Buscar por código</span>
            </a>
          </div>
        </div>
      </div>
    );
  }

  const availableRoles = (user.availableRoles || [user.role]) as UserRole[];
  const roleLabel = ROLE_META[user.role]?.label || user.role;

  return (
    <div className="max-w-5xl mx-auto px-5 sm:px-10 space-y-8">
      {/* Header card */}
      <header className="rounded-3xl bg-[#0A110F] text-[#F6F3EC] p-7 sm:p-9 border border-white/10 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <p className="text-xs uppercase tracking-[0.18em] text-[#D49A3A]">
            Rol activo: {roleLabel}
          </p>
          <h1 className="font-display-serif text-3xl sm:text-4xl font-light tracking-[-0.02em]">
            Hola, {user.name}
          </h1>
          <p className="text-sm text-[#F6F3EC]/65">{user.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isStaffRole(user.role) && (
            <a
              href="/admin"
              className="btn-editorial px-5 py-2.5 rounded-full bg-[#F6F3EC] text-[#11221E] text-sm font-medium inline-flex items-center gap-2"
            >
              <Shield size={14} />
              <span>Ir al panel</span>
            </a>
          )}
          <a
            href="/reservar/mi-reserva"
            className="btn-editorial px-4 py-2.5 rounded-full border border-white/20 text-[#F6F3EC]/90 hover:bg-white/10 text-sm inline-flex items-center gap-2"
          >
            <Search size={14} />
            <span>Buscar código</span>
          </a>
          <button
            type="button"
            onClick={() => clearAuthSession()}
            className="btn-editorial px-4 py-2.5 rounded-full border border-rose-400/35 text-rose-200 hover:bg-rose-500/15 text-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <LogOut size={14} />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </header>

      {/* Multi-role switcher */}
      {availableRoles.length > 1 && (
        <section className="rounded-2xl bg-white border border-[#11221E]/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[#11221E]">Cambiar rol de sesión</p>
            <p className="text-xs text-[#445651]">
              Subir a un rol de mayor privilegio solicita confirmar tu contraseña.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {availableRoles.map((r) => {
              const active = r === user.role;
              return (
                <button
                  key={r}
                  type="button"
                  disabled={active || stepUpBusy}
                  onClick={() => switchRole(r)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer disabled:cursor-default ${
                    active
                      ? 'bg-[#11221E] text-[#F6F3EC] border-[#11221E]'
                      : 'bg-[#F6F3EC] text-[#11221E] border-[#11221E]/20 hover:border-[#11221E]'
                  }`}
                >
                  {ROLE_META[r]?.label || r}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#11221E]/12 pb-3">
        <button
          type="button"
          onClick={() => setTab('reservas')}
          className={`px-5 py-2 rounded-full text-sm font-medium cursor-pointer transition-colors ${
            tab === 'reservas'
              ? 'bg-[#11221E] text-[#F6F3EC]'
              : 'text-[#445651] hover:bg-[#11221E]/8'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <Calendar size={14} />
            Mis reservas ({reservations.length})
          </span>
        </button>
        <button
          type="button"
          onClick={() => setTab('perfil')}
          className={`px-5 py-2 rounded-full text-sm font-medium cursor-pointer transition-colors ${
            tab === 'perfil'
              ? 'bg-[#11221E] text-[#F6F3EC]'
              : 'text-[#445651] hover:bg-[#11221E]/8'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <UserIcon size={14} />
            Mi perfil
          </span>
        </button>
      </div>

      {actionNotice && (
        <div
          className={`p-4 rounded-2xl border text-sm flex items-start gap-2.5 ${
            actionNotice.type === 'ok'
              ? 'bg-emerald-700/10 border-emerald-700/25 text-emerald-950'
              : 'bg-rose-700/10 border-rose-700/25 text-rose-950'
          }`}
        >
          {actionNotice.type === 'ok' ? (
            <CheckCircle2 size={16} className="shrink-0 mt-0.5 text-emerald-700" />
          ) : (
            <AlertCircle size={16} className="shrink-0 mt-0.5 text-rose-700" />
          )}
          <span>{actionNotice.text}</span>
        </div>
      )}

      {/* TAB: MIS RESERVAS */}
      {tab === 'reservas' && (
        <section className="space-y-5">
          {loadingRes ? (
            <div className="rounded-3xl bg-white border border-[#11221E]/10 p-10 text-center text-sm text-[#445651]">
              Cargando tus reservas...
            </div>
          ) : resError ? (
            <div className="rounded-3xl bg-rose-50 border border-rose-200 p-6 text-sm text-rose-900 flex items-center justify-between gap-4">
              <span>{resError}</span>
              <button
                type="button"
                onClick={loadMyReservations}
                className="px-4 py-2 rounded-full bg-rose-900 text-white text-xs cursor-pointer"
              >
                Reintentar
              </button>
            </div>
          ) : reservations.length === 0 ? (
            <div className="rounded-3xl bg-white border border-[#11221E]/10 p-12 text-center space-y-4">
              <p className="font-display-serif text-2xl font-light text-[#11221E]">
                Aún no tienes reservas vinculadas
              </p>
              <p className="text-sm text-[#445651] max-w-md mx-auto">
                Cuando reserves con el correo <strong>{user.email}</strong> o con tu sesión abierta,
                tus estadías y pagos aparecerán aquí automáticamente.
              </p>
              <a
                href="/reservar"
                className="btn-editorial inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#11221E] text-[#F6F3EC] text-sm font-medium"
              >
                <span>Hacer una reserva</span>
                <ArrowRight size={14} />
              </a>
            </div>
          ) : (
            reservations.map((res) => {
              const cabinsLabel =
                res.assignedCabins && res.assignedCabins.length > 0
                  ? res.assignedCabins.map((c) => c.name).join(' + ')
                  : res.property?.name || 'Villa MCJ';
              const isExpired =
                res.status === 'PENDIENTE' &&
                res.expiresAt &&
                new Date(res.expiresAt).getTime() <= Date.now();
              const balanceDue = Number(res.balanceDue ?? res.totalPrice ?? 0);
              const depositReq = Number(res.depositRequired ?? 0);
              const canPayDeposit = res.status === 'PENDIENTE' && !isExpired && depositReq > 0 && depositReq < balanceDue;
              const canPayFull = (res.status === 'PENDIENTE' || res.status === 'CONFIRMADA') && !isExpired && balanceDue > 0;
              const canCancel = (res.status === 'PENDIENTE' || res.status === 'CONFIRMADA') && !isExpired;
              const manual = manualTransferByRes[res.id];
              const approvedSum = (res.payments || [])
                .filter((p) => p.status === 'APROBADO')
                .reduce((sum, p) => sum + Number(p.amount || 0), 0);

              return (
                <article
                  key={res.id}
                  className="rounded-3xl bg-white border border-[#11221E]/10 p-6 sm:p-7 shadow-sm space-y-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#11221E]/10 pb-4">
                    <div>
                      <p className="text-xs uppercase tracking-[0.14em] text-[#445651] tabular-nums">
                        Código: <strong className="text-[#11221E]">{res.reservationCode}</strong>
                      </p>
                      <h2 className="font-display-serif text-2xl font-light text-[#11221E] mt-1">
                        {cabinsLabel}
                      </h2>
                      <p className="text-sm text-[#445651] tabular-nums mt-0.5">
                        {res.checkIn} → {res.checkOut} · {res.guestsCount}{' '}
                        {res.guestsCount === 1 ? 'huésped' : 'huéspedes'}
                      </p>
                    </div>
                    <span
                      className={`px-3.5 py-1 rounded-full text-xs font-medium border ${
                        isExpired
                          ? 'bg-rose-700/10 text-rose-900 border-rose-700/25'
                          : STATUS_BADGE[res.status] || 'bg-stone-100 text-stone-800 border-stone-200'
                      }`}
                    >
                      {isExpired ? 'Expirada' : RESERVATION_STATUS_LABELS[res.status] || res.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm tabular-nums">
                    <div>
                      <span className="text-xs text-[#445651] block">Total</span>
                      <strong className="text-[#11221E]">${Number(res.totalPrice).toLocaleString('es-CO')} COP</strong>
                    </div>
                    <div>
                      <span className="text-xs text-[#445651] block">Pagado (aprobado)</span>
                      <strong className="text-emerald-800">${approvedSum.toLocaleString('es-CO')} COP</strong>
                    </div>
                    <div>
                      <span className="text-xs text-[#445651] block">Saldo pendiente</span>
                      <strong className={balanceDue > 0 ? 'text-[#8A5A10]' : 'text-emerald-800'}>
                        ${balanceDue.toLocaleString('es-CO')} COP
                      </strong>
                    </div>
                  </div>

                  {res.status === 'PENDIENTE' && res.expiresAt && !isExpired && (
                    <p className="text-xs text-[#8A5A10] bg-[#D49A3A]/10 border border-[#D49A3A]/25 rounded-xl px-3.5 py-2">
                      Tu bloqueo vence el {new Date(res.expiresAt).toLocaleString('es-CO')}. Completa el pago antes de esa hora para asegurar la cabaña.
                    </p>
                  )}

                  {/* Payment history */}
                  {res.payments && res.payments.length > 0 && (
                    <div className="rounded-2xl bg-[#F6F3EC] p-4 space-y-2">
                      <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#445651] inline-flex items-center gap-1.5">
                        <CreditCard size={13} />
                        Historial de pagos
                      </p>
                      <div className="divide-y divide-[#11221E]/8">
                        {res.payments.map((p) => (
                          <div key={p.id} className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                            <div>
                              <span className="font-medium text-[#11221E]">
                                ${Number(p.amount).toLocaleString('es-CO')} COP
                              </span>
                              <span className="text-[#445651] ml-2">
                                {p.method}{p.transactionId ? ` · Ref ${p.transactionId}` : ''}
                              </span>
                            </div>
                            <span className={`px-2.5 py-0.5 rounded-full font-medium ${PAY_STATUS_BADGE[p.status] || 'bg-stone-200 text-stone-700'}`}>
                              {p.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Manual transfer instructions after clicking Pay */}
                  {manual && (
                    <div className="rounded-2xl bg-[#11221E] text-[#F6F3EC] p-5 space-y-2.5 text-sm">
                      <p className="font-medium">Instrucciones de transferencia manual</p>
                      <p className="text-xs text-[#F6F3EC]/75 tabular-nums">
                        Referencia: <strong className="text-[#D49A3A]">{manual.reference}</strong> · Monto: <strong>${manual.amount.toLocaleString('es-CO')} COP</strong>
                      </p>
                      {manual.bancolombia && <p className="text-xs text-[#F6F3EC]/85">Bancolombia: {manual.bancolombia}</p>}
                      {manual.nequiDaviplata && <p className="text-xs text-[#F6F3EC]/85">Nequi / Daviplata: {manual.nequiDaviplata}</p>}
                      <a
                        href={buildWhatsAppUrl(
                          settings.whatsappDigits,
                          `Hola Villa MCJ, envío el comprobante de pago de mi reserva ${res.reservationCode} (Ref: ${manual.reference}) por $${manual.amount.toLocaleString('es-CO')} COP.`
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-editorial inline-flex items-center gap-2 mt-2 px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium"
                      >
                        <MessageCircle size={14} />
                        <span>Enviar comprobante por WhatsApp</span>
                      </a>
                    </div>
                  )}

                  {/* Inline cancel confirm */}
                  {cancelConfirmId === res.id && (
                    <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs text-rose-900">
                        ¿Seguro que deseas cancelar la reserva <strong>{res.reservationCode}</strong>? Se aplicará la política vigente según la fecha de check-in.
                      </p>
                      <div className="flex gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setCancelConfirmId(null)}
                          className="px-3.5 py-1.5 rounded-full border border-[#11221E]/20 text-xs text-[#11221E] cursor-pointer"
                        >
                          Volver
                        </button>
                        <button
                          type="button"
                          disabled={busyId === res.id}
                          onClick={() => handleCancel(res)}
                          className="px-3.5 py-1.5 rounded-full bg-rose-700 hover:bg-rose-800 text-white text-xs font-medium cursor-pointer disabled:opacity-50"
                        >
                          {busyId === res.id ? 'Cancelando...' : 'Sí, cancelar'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Actions row */}
                  <div className="flex flex-wrap items-center gap-2.5 pt-2">
                    {canPayDeposit && (
                      <button
                        type="button"
                        disabled={busyId === res.id}
                        onClick={() => handlePay(res, 'DEPOSIT')}
                        className="btn-editorial px-4 py-2 rounded-full bg-[#D49A3A] hover:bg-[#c28a2e] text-[#11221E] text-xs font-semibold cursor-pointer disabled:opacity-50 tabular-nums"
                      >
                        Pagar anticipo (${depositReq.toLocaleString('es-CO')})
                      </button>
                    )}
                    {canPayFull && (
                      <button
                        type="button"
                        disabled={busyId === res.id}
                        onClick={() => handlePay(res, 'FULL')}
                        className="btn-editorial px-4 py-2 rounded-full bg-[#11221E] hover:bg-[#1b342e] text-[#F6F3EC] text-xs font-medium cursor-pointer disabled:opacity-50 tabular-nums"
                      >
                        Pagar saldo (${balanceDue.toLocaleString('es-CO')})
                      </button>
                    )}
                    {canCancel && cancelConfirmId !== res.id && (
                      <button
                        type="button"
                        disabled={busyId === res.id}
                        onClick={() => setCancelConfirmId(res.id)}
                        className="btn-editorial px-4 py-2 rounded-full border border-rose-700/30 text-rose-800 hover:bg-rose-50 text-xs font-medium cursor-pointer"
                      >
                        Cancelar reserva
                      </button>
                    )}
                    <a
                      href={buildWhatsAppUrl(
                        settings.whatsappDigits,
                        `Hola Villa MCJ, tengo una consulta sobre mi reserva ${res.reservationCode}.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-editorial ml-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#11221E]/20 text-[#11221E] hover:bg-[#11221E]/5 text-xs"
                    >
                      <MessageCircle size={13} />
                      <span>Soporte WhatsApp</span>
                    </a>
                  </div>
                </article>
              );
            })
          )}
        </section>
      )}

      {/* TAB: MI PERFIL */}
      {tab === 'perfil' && (
        <section className="rounded-3xl bg-white border border-[#11221E]/10 p-6 sm:p-8 shadow-sm max-w-xl">
          <h2 className="font-display-serif text-2xl font-light text-[#11221E]">
            Datos de tu cuenta
          </h2>
          <p className="text-sm text-[#445651] mt-1 mb-6">
            Por seguridad, cambiar tu correo o tu contraseña requiere confirmar la contraseña actual.
          </p>

          {profileNotice && (
            <div
              className={`mb-5 p-3.5 rounded-2xl border text-sm flex items-start gap-2 ${
                profileNotice.type === 'ok'
                  ? 'bg-emerald-700/10 border-emerald-700/25 text-emerald-950'
                  : 'bg-rose-700/10 border-rose-700/25 text-rose-950'
              }`}
            >
              {profileNotice.type === 'ok' ? (
                <CheckCircle2 size={16} className="shrink-0 mt-0.5 text-emerald-700" />
              ) : (
                <AlertCircle size={16} className="shrink-0 mt-0.5 text-rose-700" />
              )}
              <span>{profileNotice.text}</span>
            </div>
          )}

          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <div>
              <label htmlFor="profile-name" className="block text-xs font-medium text-[#11221E] mb-1.5">
                Nombre completo
              </label>
              <input
                id="profile-name"
                type="text"
                minLength={2}
                required
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full rounded-2xl border border-[#11221E]/20 bg-[#F6F3EC]/50 px-4 py-2.5 text-base text-[#11221E] focus:outline-none focus:border-[#11221E]"
              />
            </div>

            <div>
              <label htmlFor="profile-email" className="block text-xs font-medium text-[#11221E] mb-1.5">
                Correo electrónico
              </label>
              <input
                id="profile-email"
                type="email"
                required
                value={profileEmail}
                onChange={(e) => setProfileEmail(e.target.value)}
                className="w-full rounded-2xl border border-[#11221E]/20 bg-[#F6F3EC]/50 px-4 py-2.5 text-base text-[#11221E] focus:outline-none focus:border-[#11221E]"
              />
            </div>

            <div className="pt-4 border-t border-[#11221E]/10 space-y-4">
              <p className="text-xs text-[#445651] inline-flex items-center gap-1.5">
                <Lock size={13} />
                Opcional: cambiar contraseña
              </p>
              <div>
                <label htmlFor="profile-current-pwd" className="block text-xs font-medium text-[#11221E] mb-1.5">
                  Contraseña actual
                </label>
                <input
                  id="profile-current-pwd"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Requerida para cambiar correo o contraseña"
                  className="w-full rounded-2xl border border-[#11221E]/20 bg-[#F6F3EC]/50 px-4 py-2.5 text-base text-[#11221E] focus:outline-none focus:border-[#11221E]"
                />
              </div>
              <div>
                <label htmlFor="profile-new-pwd" className="block text-xs font-medium text-[#11221E] mb-1.5">
                  Nueva contraseña (mínimo 8 caracteres)
                </label>
                <input
                  id="profile-new-pwd"
                  type="password"
                  minLength={8}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Déjala vacía si no deseas cambiarla"
                  className="w-full rounded-2xl border border-[#11221E]/20 bg-[#F6F3EC]/50 px-4 py-2.5 text-base text-[#11221E] focus:outline-none focus:border-[#11221E]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={profileBusy}
              className="btn-editorial px-6 py-3 rounded-full bg-[#11221E] hover:bg-[#1b342e] text-[#F6F3EC] text-sm font-medium cursor-pointer disabled:opacity-50"
            >
              {profileBusy ? 'Guardando...' : 'Guardar cambios'}
            </button>
          </form>
        </section>
      )}

      {/* Step-up password modal for switching UP to higher-privilege role */}
      {stepUpRole && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#0A110F]/75 backdrop-blur-sm"
          onClick={() => !stepUpBusy && setStepUpRole(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Confirmar cambio de rol"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-[#0A110F] text-[#F6F3EC] border border-white/15 p-7 space-y-4 shadow-2xl"
          >
            <h3 className="font-display-serif text-2xl font-light">
              Cambiar a {ROLE_META[stepUpRole]?.label || stepUpRole}
            </h3>
            <p className="text-xs text-[#F6F3EC]/70">
              Por seguridad, confirma tu contraseña para activar un rol con mayores permisos.
            </p>
            {stepUpError && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/35 text-xs text-rose-100">
                {stepUpError}
              </div>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                switchRole(stepUpRole, stepUpPassword);
              }}
              className="space-y-3"
            >
              <input
                type="password"
                required
                autoFocus
                value={stepUpPassword}
                onChange={(e) => setStepUpPassword(e.target.value)}
                placeholder="Tu contraseña"
                className="w-full rounded-2xl bg-white/[0.08] border border-white/20 px-4 py-2.5 text-base text-[#F6F3EC] focus:outline-none focus:border-[#D49A3A]"
              />
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={stepUpBusy}
                  onClick={() => setStepUpRole(null)}
                  className="px-4 py-2 rounded-full border border-white/20 text-xs text-[#F6F3EC]/80 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={stepUpBusy}
                  className="px-5 py-2 rounded-full bg-[#F6F3EC] text-[#11221E] text-xs font-medium cursor-pointer disabled:opacity-50"
                >
                  {stepUpBusy ? 'Verificando...' : 'Confirmar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
