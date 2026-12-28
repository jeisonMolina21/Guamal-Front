import React, { useState, useEffect } from 'react';
import { useStore } from '@nanostores/react';
import {
  Settings,
  Tag,
  Plus,
  Check,
  Save,
  CreditCard,
  ShieldCheck,
  Copy,
  RefreshCw,
  Trash2,
  Eye,
  EyeOff,
  Lock,
} from 'lucide-react';
import { api, type SystemSetting, type Package } from '../../services/api';
import { currentUser } from '../../store/authStore';
import './SettingsPanel.css';

type AdminGatewayConfig = {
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

const BANK_KEYS = ['payment_bancolombia', 'payment_nequi_daviplata'];
const DEFAULT_WEBHOOK_URL = 'https://api-villamcj.markivo.site/api/payments/wompi/webhook';

export const SettingsPanel: React.FC = () => {
  const user = useStore(currentUser);
  const [hydrated, setHydrated] = useState(false);
  const isSuperadmin = hydrated && user?.role === 'SUPERADMIN';

  const [activeTab, setActiveTab] = useState<'settings' | 'gateway' | 'packages'>('settings');
  const [settings, setSettings] = useState<SystemSetting[]>([]);
  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [savedSuccess, setSavedSuccess] = useState<string | null>(null);

  // Gateway (Wompi + manual bank transfer) state
  const [gwLoading, setGwLoading] = useState(false);
  const [gwSaving, setGwSaving] = useState(false);
  const [gwTesting, setGwTesting] = useState(false);
  const [gwError, setGwError] = useState<string | null>(null);
  const [gwNotice, setGwNotice] = useState<string | null>(null);
  const [gwTestResult, setGwTestResult] = useState<{
    ok: boolean;
    merchantName?: string;
    acceptedPaymentMethods?: string[];
    error?: string;
  } | null>(null);
  const [gwData, setGwData] = useState<AdminGatewayConfig | null>(null);
  const [publicGwInfo, setPublicGwInfo] = useState<{ gateway: 'wompi' | 'manual'; wompiEnv?: string | null } | null>(null);

  const [gwForm, setGwForm] = useState({
    enabled: false,
    wompiEnv: 'sandbox' as 'sandbox' | 'production',
    publicKey: '',
    privateKey: '',
    integritySecret: '',
    eventsSecret: '',
    bancolombia: '',
    nequiDaviplata: '',
  });
  const [clearSecrets, setClearSecrets] = useState<('privateKey' | 'integritySecret' | 'eventsSecret')[]>([]);
  const [showSecrets, setShowSecrets] = useState({
    privateKey: false,
    integritySecret: false,
    eventsSecret: false,
  });
  const [webhookCopied, setWebhookCopied] = useState(false);

  // New package form state
  const [newPkg, setNewPkg] = useState({
    title: '',
    slug: '',
    description: '',
    discountPercentage: 10,
    minNights: 2,
    minGuests: 2,
  });
  const [showNewPkgModal, setShowNewPkgModal] = useState(false);

  useEffect(() => {
    setHydrated(true);
    loadAll();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    loadGateway();
  }, [hydrated, isSuperadmin]);

  useEffect(() => {
    if (!showNewPkgModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowNewPkgModal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showNewPkgModal]);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [s, p] = await Promise.all([
        api.getAllSettings(),
        api.getPackages(true)
      ]);
      setSettings(s);
      setPackages(p);
      const bankMap = new Map(s.map((item) => [item.key, item.value]));
      setGwForm((prev) => ({
        ...prev,
        bancolombia: prev.bancolombia || bankMap.get('payment_bancolombia') || '',
        nequiDaviplata: prev.nequiDaviplata || bankMap.get('payment_nequi_daviplata') || '',
      }));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadGateway = async () => {
    setGwLoading(true);
    setGwError(null);
    try {
      if (isSuperadmin) {
        const res = await api.getAdminPaymentConfig();
        if (res.success && res.data) {
          setGwData(res.data);
          setPublicGwInfo({
            gateway: res.data.gatewayActive ? 'wompi' : 'manual',
            wompiEnv: res.data.wompiEnv,
          });
          setGwForm({
            enabled: res.data.enabled,
            wompiEnv: res.data.wompiEnv,
            publicKey: res.data.publicKey || '',
            privateKey: '',
            integritySecret: '',
            eventsSecret: '',
            bancolombia: res.data.bankTransfer.bancolombia || '',
            nequiDaviplata: res.data.bankTransfer.nequiDaviplata || '',
          });
          setClearSecrets([]);
        } else {
          setGwError(res.error || 'No se pudo cargar la configuración de la pasarela.');
        }
      } else {
        const pub = await api.getPaymentConfig();
        setPublicGwInfo({ gateway: pub.gateway, wompiEnv: pub.wompiEnv });
        setGwForm((prev) => ({
          ...prev,
          bancolombia: pub.bankTransfer?.bancolombia ?? prev.bancolombia,
          nequiDaviplata: pub.bankTransfer?.nequiDaviplata ?? prev.nequiDaviplata,
        }));
      }
    } catch (e) {
      console.error(e);
      setGwError('No se pudo cargar la configuración de la pasarela.');
    } finally {
      setGwLoading(false);
    }
  };

  const toggleClearSecret = (field: 'privateKey' | 'integritySecret' | 'eventsSecret') => {
    setClearSecrets((prev) =>
      prev.includes(field) ? prev.filter((item) => item !== field) : [...prev, field]
    );
    setGwForm((prev) => ({ ...prev, [field]: '' }));
  };

  const handleCopyWebhook = async () => {
    const url = gwData?.webhookUrl || DEFAULT_WEBHOOK_URL;
    try {
      await navigator.clipboard.writeText(url);
      setWebhookCopied(true);
      setTimeout(() => setWebhookCopied(false), 2500);
    } catch {
      setGwError(`Copia manualmente la URL del webhook: ${url}`);
    }
  };

  const handleSaveGateway = async (e: React.FormEvent) => {
    e.preventDefault();
    if (gwSaving) return;
    setGwSaving(true);
    setGwError(null);
    setGwNotice(null);

    if (!isSuperadmin) {
      const results = await Promise.all([
        api.updateSetting('payment_bancolombia', gwForm.bancolombia),
        api.updateSetting('payment_nequi_daviplata', gwForm.nequiDaviplata),
      ]);
      setGwSaving(false);
      if (results.every(Boolean)) {
        setSettings((prev) =>
          prev.map((s) => {
            if (s.key === 'payment_bancolombia') return { ...s, value: gwForm.bancolombia };
            if (s.key === 'payment_nequi_daviplata') return { ...s, value: gwForm.nequiDaviplata };
            return s;
          })
        );
        setGwNotice('Cuentas para transferencia manual actualizadas.');
      } else {
        setGwError('No se pudieron guardar las cuentas. Verifica que no estén vacías.');
      }
      return;
    }

    const res = await api.saveAdminPaymentConfig({
      enabled: gwForm.enabled,
      wompiEnv: gwForm.wompiEnv,
      publicKey: gwForm.publicKey.trim(),
      privateKey: gwForm.privateKey.trim() || undefined,
      integritySecret: gwForm.integritySecret.trim() || undefined,
      eventsSecret: gwForm.eventsSecret.trim() || undefined,
      clearSecrets: clearSecrets.length ? clearSecrets : undefined,
      bancolombia: gwForm.bancolombia.trim(),
      nequiDaviplata: gwForm.nequiDaviplata.trim(),
    });
    setGwSaving(false);

    if (!res.success) {
      setGwError(res.error || 'No se pudo guardar la configuración de Wompi.');
      return;
    }

    setGwNotice('Configuración guardada y cifrada correctamente.');
    setGwTestResult(null);
    await Promise.all([loadGateway(), loadAll()]);
  };

  const handleTestWompi = async () => {
    if (gwTesting || !isSuperadmin) return;
    setGwTesting(true);
    setGwError(null);
    setGwTestResult(null);
    const out = await api.testWompiConnection({
      wompiEnv: gwForm.wompiEnv,
      publicKey: gwForm.publicKey.trim() || undefined,
    });
    setGwTesting(false);
    setGwTestResult(out);
  };

  const handleSettingChange = (key: string, value: string) => {
    setSettings(prev => prev.map(s => s.key === key ? { ...s, value } : s));
  };

  const [pkgError, setPkgError] = useState<string | null>(null);
  const [settingError, setSettingError] = useState<string | null>(null);

  const handleSaveSetting = async (key: string, value: string) => {
    setSavingKey(key);
    setSettingError(null);
    const ok = await api.updateSetting(key, value);
    setSavingKey(null);
    if (ok) {
      setSavedSuccess(key);
      setTimeout(() => setSavedSuccess(null), 3000);
    } else {
      setSettingError(`No se pudo guardar "${key}". Verifica la conexión.`);
    }
  };

  const handleTogglePackage = async (pkg: Package) => {
    const updated = !pkg.isActive;
    const ok = await api.updatePackage(pkg.id, { isActive: updated });
    if (ok) {
      setPackages(prev => prev.map(p => p.id === pkg.id ? { ...p, isActive: updated } : p));
    } else {
      setPkgError(`No se pudo actualizar el paquete "${pkg.title}".`);
    }
  };

  const [pkgSubmitting, setPkgSubmitting] = useState(false);

  const handleCreatePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pkgSubmitting) return;
    setPkgError(null);
    setPkgSubmitting(true);
    const result = await api.createPackage({
      ...newPkg,
      title: newPkg.title.trim(),
      slug: newPkg.slug.trim().toLowerCase(),
      description: newPkg.description.trim(),
    });
    setPkgSubmitting(false);
    if (result.success) {
      setShowNewPkgModal(false);
      setNewPkg({ title: '', slug: '', description: '', discountPercentage: 10, minNights: 2, minGuests: 2 });
      loadAll();
    } else {
      setPkgError(result.error || 'No se pudo crear el paquete.');
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-3xl p-12 text-center text-gray-400 border border-gray-100 shadow-sm">
        Cargando parámetros y paquetes de configuración...
      </div>
    );
  }

  const visibleSettings = settings.filter((s) => !BANK_KEYS.includes(s.key));
  const sourceLabel =
    gwData?.source === 'db'
      ? 'Panel Admin (DB cifrada)'
      : gwData?.source === 'env'
        ? 'Variables .env'
        : 'Sin configurar';
  const gatewayActive = gwData ? gwData.gatewayActive : publicGwInfo?.gateway === 'wompi';
  const activeEnv = gwData?.wompiEnv || publicGwInfo?.wompiEnv || gwForm.wompiEnv;

  return (
    <div className="space-y-6">
      {/* Navigation tabs */}
      <div className="flex flex-wrap bg-gray-200/70 p-1.5 rounded-2xl w-fit gap-1">
        <button
          onClick={() => setActiveTab('settings')}
          className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'settings'
              ? 'bg-guamal-green text-white shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <Settings size={16} />
          Parámetros Globales ({visibleSettings.length})
        </button>
        <button
          onClick={() => setActiveTab('gateway')}
          className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'gateway'
              ? 'bg-guamal-green text-white shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <CreditCard size={16} />
          Pasarela de Pagos
        </button>
        <button
          onClick={() => setActiveTab('packages')}
          className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'packages'
              ? 'bg-guamal-green text-white shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <Tag size={16} />
          Paquetes y Ofertas ({packages.length})
        </button>
      </div>

      {settingError && (
        <div className="rounded-2xl bg-red-50 border border-red-200 text-red-800 px-4 py-3 text-sm">
          {settingError}
        </div>
      )}
      {pkgError && (
        <div className="rounded-2xl bg-red-50 border border-red-200 text-red-800 px-4 py-3 text-sm">
          {pkgError}
        </div>
      )}

      {activeTab === 'settings' ? (
        /* TAB 1: SYSTEM SETTINGS */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {visibleSettings.map((setting) => (
            <div 
              key={setting.key}
              className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 bg-gray-100 text-gray-600 rounded-md">
                    {setting.category}
                  </span>
                  {setting.isPublic ? (
                    <span className="text-[10px] text-green-700 font-bold bg-green-50 px-2 py-0.5 rounded">
                      Público en Web
                    </span>
                  ) : (
                    <span className="text-[10px] text-gray-500 font-medium bg-gray-50 px-2 py-0.5 rounded">
                      Privado Admin
                    </span>
                  )}
                </div>

                <h4 className="font-serif font-bold text-base text-gray-900 mb-1">
                  {setting.label}
                </h4>
                {setting.description && (
                  <p className="text-xs text-gray-400 mb-4 font-light">
                    {setting.description}
                  </p>
                )}

                <div className="mt-2">
                  {setting.key.includes('msg') || setting.key.includes('bancolombia') ? (
                    <textarea
                      rows={3}
                      value={setting.value}
                      onChange={(e) => handleSettingChange(setting.key, e.target.value)}
                      className="w-full text-sm bg-gray-50 border border-gray-200 rounded-xl p-3 text-gray-800 focus:bg-white focus:outline-none focus:border-guamal-green"
                    />
                  ) : (
                    <input
                      type="text"
                      value={setting.value}
                      onChange={(e) => handleSettingChange(setting.key, e.target.value)}
                      className="w-full text-sm bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-gray-800 focus:bg-white focus:outline-none focus:border-guamal-green"
                    />
                  )}
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-gray-50 flex items-center justify-between">
                <span className="text-[11px] font-mono text-gray-400">
                  clave: {setting.key}
                </span>

                <button
                  onClick={() => handleSaveSetting(setting.key, setting.value)}
                  disabled={savingKey === setting.key}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                    savedSuccess === setting.key
                      ? 'bg-green-600 text-white'
                      : 'bg-guamal-green hover:bg-guamal-green-light text-white'
                  }`}
                >
                  {savedSuccess === setting.key ? (
                    <>
                      <Check size={14} /> Guardado
                    </>
                  ) : savingKey === setting.key ? (
                    'Guardando...'
                  ) : (
                    <>
                      <Save size={14} /> Guardar
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : activeTab === 'gateway' ? (
        /* TAB 2: PAYMENT GATEWAY (WOMPI + MANUAL TRANSFER) */
        <form onSubmit={handleSaveGateway} className="space-y-6">
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full ${
                    gatewayActive
                      ? 'bg-green-100 text-green-800'
                      : 'bg-amber-100 text-amber-900'
                  }`}
                >
                  <ShieldCheck size={14} />
                  {gatewayActive
                    ? `Wompi Activo (${activeEnv === 'production' ? 'Producción' : 'Sandbox'})`
                    : 'Modo Transferencia Manual'}
                </span>
                {isSuperadmin && gwData && (
                  <span className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-gray-100 text-gray-600">
                    Origen: {sourceLabel}
                  </span>
                )}
              </div>
              <h3 className="font-serif font-bold text-lg text-gray-900 pt-1">
                Pasarela de Pagos Wompi Colombia &amp; Cuentas Bancarias
              </h3>
              <p className="text-xs text-gray-500">
                Las credenciales secretas se cifran con AES-256-GCM en la base de datos y nunca se exponen en la web pública.
              </p>
            </div>
            {isSuperadmin && (
              <button
                type="button"
                onClick={handleTestWompi}
                disabled={gwTesting || gwLoading}
                className="shrink-0 px-4 py-2.5 rounded-xl text-xs font-bold border border-guamal-green/30 text-guamal-green hover:bg-guamal-green/5 transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw size={14} className={gwTesting ? 'animate-spin' : ''} />
                {gwTesting ? 'Probando...' : 'Probar conexión Wompi'}
              </button>
            )}
          </div>

          {gwError && (
            <div className="rounded-2xl bg-red-50 border border-red-200 text-red-800 px-4 py-3 text-sm">
              {gwError}
            </div>
          )}
          {gwNotice && (
            <div className="rounded-2xl bg-green-50 border border-green-200 text-green-800 px-4 py-3 text-sm flex items-center gap-2">
              <Check size={16} />
              <span>{gwNotice}</span>
            </div>
          )}
          {gwTestResult && (
            <div
              className={`rounded-2xl border px-4 py-3 text-sm ${
                gwTestResult.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              {gwTestResult.ok ? (
                <div className="space-y-1">
                  <p className="font-bold">
                    Conexión exitosa con Wompi: {gwTestResult.merchantName || 'Comercio validado'}
                  </p>
                  {gwTestResult.acceptedPaymentMethods && gwTestResult.acceptedPaymentMethods.length > 0 && (
                    <p className="text-xs opacity-85">
                      Métodos aceptados: {gwTestResult.acceptedPaymentMethods.join(', ')}
                    </p>
                  )}
                </div>
              ) : (
                <p>No se pudo validar Wompi: {gwTestResult.error || 'Error desconocido'}</p>
              )}
            </div>
          )}

          {isSuperadmin ? (
            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
                <label className="flex items-center gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={gwForm.enabled}
                    onChange={(e) => setGwForm((prev) => ({ ...prev, enabled: e.target.checked }))}
                    className="w-5 h-5 accent-guamal-green rounded"
                  />
                  <div>
                    <span className="block text-sm font-bold text-gray-900">
                      Activar pasarela en línea (Wompi)
                    </span>
                    <span className="block text-xs text-gray-500">
                      Si se desactiva o faltan llaves, los clientes verán transferencia bancaria manual.
                    </span>
                  </div>
                </label>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-gray-500 uppercase">Entorno</span>
                  <select
                    value={gwForm.wompiEnv}
                    onChange={(e) =>
                      setGwForm((prev) => ({
                        ...prev,
                        wompiEnv: e.target.value as 'sandbox' | 'production',
                      }))
                    }
                    className="text-sm bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-800 focus:outline-none focus:border-guamal-green"
                  >
                    <option value="sandbox">Sandbox (Pruebas)</option>
                    <option value="production">Producción (Real)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">
                  Public Key (pub_test_... o pub_prod_...)
                </label>
                <input
                  type="text"
                  autoComplete="off"
                  placeholder="pub_test_..."
                  value={gwForm.publicKey}
                  onChange={(e) => setGwForm((prev) => ({ ...prev, publicKey: e.target.value }))}
                  className="w-full font-mono text-sm bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5 text-gray-800 focus:bg-white focus:outline-none focus:border-guamal-green"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(
                  [
                    {
                      field: 'privateKey' as const,
                      label: 'Private Key',
                      placeholder: 'prv_test_...',
                      has: gwData?.hasPrivateKey,
                      hint: gwData?.privateKeyHint,
                    },
                    {
                      field: 'integritySecret' as const,
                      label: 'Integrity Secret',
                      placeholder: 'test_integrity_...',
                      has: gwData?.hasIntegritySecret,
                      hint: gwData?.integritySecretHint,
                    },
                    {
                      field: 'eventsSecret' as const,
                      label: 'Events Secret',
                      placeholder: 'test_events_...',
                      has: gwData?.hasEventsSecret,
                      hint: gwData?.eventsSecretHint,
                    },
                  ]
                ).map(({ field, label, placeholder, has, hint }) => {
                  const markedForClear = clearSecrets.includes(field);
                  return (
                    <div key={field} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs font-bold text-gray-600 uppercase">{label}</label>
                        {has && (
                          <button
                            type="button"
                            onClick={() => toggleClearSecret(field)}
                            className={`text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                              markedForClear ? 'text-amber-700' : 'text-rose-600 hover:text-rose-700'
                            }`}
                          >
                            <Trash2 size={12} />
                            {markedForClear ? 'Se borrará' : 'Borrar'}
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          type={showSecrets[field] ? 'text' : 'password'}
                          autoComplete="new-password"
                          disabled={markedForClear}
                          placeholder={has ? `Guardada: ${hint || '••••'}` : placeholder}
                          value={gwForm[field]}
                          onChange={(e) => {
                            setClearSecrets((prev) => prev.filter((item) => item !== field));
                            setGwForm((prev) => ({ ...prev, [field]: e.target.value }));
                          }}
                          className="w-full font-mono text-xs bg-gray-50 border border-gray-200 rounded-xl pl-3 pr-9 py-2.5 text-gray-800 focus:bg-white focus:outline-none focus:border-guamal-green disabled:opacity-50"
                        />
                        <button
                          type="button"
                          aria-label={showSecrets[field] ? `Ocultar ${label}` : `Mostrar ${label}`}
                          onClick={() =>
                            setShowSecrets((prev) => ({ ...prev, [field]: !prev[field] }))
                          }
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                        >
                          {showSecrets[field] ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                      </div>
                      <p className="text-[11px] text-gray-400">
                        {markedForClear
                          ? 'Se eliminará al guardar.'
                          : has
                            ? 'Déjalo vacío para conservar la llave guardada.'
                            : 'Requerida para firma / webhook.'}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-2xl bg-gray-50 border border-gray-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] uppercase font-bold tracking-wider text-gray-500">
                    URL del Webhook (Eventos Wompi)
                  </p>
                  <p className="font-mono text-xs text-gray-800 break-all mt-1">
                    {gwData?.webhookUrl || DEFAULT_WEBHOOK_URL}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyWebhook}
                  className="shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold bg-white border border-gray-200 hover:border-guamal-green text-gray-700 flex items-center gap-1.5 cursor-pointer"
                >
                  {webhookCopied ? <Check size={14} className="text-green-600" /> : <Copy size={14} />}
                  {webhookCopied ? 'Copiada' : 'Copiar URL'}
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-3xl bg-amber-50/80 border border-amber-200 p-5 flex items-start gap-3 text-amber-900">
              <Lock size={18} className="shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-bold">Las llaves secretas de Wompi solo las gestiona Superadmin.</p>
                <p className="text-xs opacity-85 mt-1">
                  Puedes actualizar aquí los datos de las cuentas para transferencia bancaria manual.
                </p>
              </div>
            </div>
          )}

          {/* Manual Bank Transfer Accounts */}
          <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm space-y-4">
            <div>
              <h4 className="font-serif font-bold text-base text-gray-900">
                Cuentas para Transferencia Manual (respaldo)
              </h4>
              <p className="text-xs text-gray-500">
                Se muestran al huésped cuando Wompi está desactivado o elige consignación bancaria.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">
                  Cuenta Bancolombia
                </label>
                <textarea
                  rows={3}
                  placeholder="Ej. Ahorros 000-000000-00 • Titular: ... • NIT/CC: ..."
                  value={gwForm.bancolombia}
                  onChange={(e) => setGwForm((prev) => ({ ...prev, bancolombia: e.target.value }))}
                  className="w-full text-sm bg-gray-50 border border-gray-200 rounded-xl p-3 text-gray-800 focus:bg-white focus:outline-none focus:border-guamal-green"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">
                  Nequi / Daviplata
                </label>
                <textarea
                  rows={3}
                  placeholder="Ej. Nequi / Daviplata: 350 000 0000 • Titular: ..."
                  value={gwForm.nequiDaviplata}
                  onChange={(e) => setGwForm((prev) => ({ ...prev, nequiDaviplata: e.target.value }))}
                  className="w-full text-sm bg-gray-50 border border-gray-200 rounded-xl p-3 text-gray-800 focus:bg-white focus:outline-none focus:border-guamal-green"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={gwSaving || gwLoading}
              className="px-6 py-3 rounded-xl text-sm font-bold bg-guamal-green hover:bg-guamal-green-light text-white shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Save size={16} />
              {gwSaving ? 'Guardando...' : isSuperadmin ? 'Guardar Pasarela y Cuentas' : 'Guardar Cuentas Bancarias'}
            </button>
          </div>
        </form>
      ) : (
        /* TAB 3: PACKAGES & OFFERS */
        <div className="space-y-6">
          <div className="flex justify-between items-center bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
            <div>
              <h3 className="font-serif font-bold text-lg text-gray-900">Promociones y Paquetes de Alojamiento</h3>
              <p className="text-xs text-gray-500">Configura planes especiales para fines de semana, parejas, grupos o temporadas festivas.</p>
            </div>
            <button
              onClick={() => setShowNewPkgModal(true)}
              className="bg-guamal-green hover:bg-guamal-green-light text-white px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer shadow-sm"
            >
              <Plus size={16} /> Crear Paquete
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {packages.map((pkg) => (
              <div 
                key={pkg.id}
                className={`bg-white rounded-3xl p-6 border transition-all flex flex-col justify-between ${
                  pkg.isActive ? 'border-gray-200 shadow-sm' : 'border-gray-100 opacity-60 bg-gray-50/50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold bg-amber-100 text-amber-900 px-3 py-1 rounded-full">
                      {pkg.discountPercentage}% Descuento
                    </span>
                    <button
                      onClick={() => handleTogglePackage(pkg)}
                      className={`text-xs font-bold px-3 py-1 rounded-full transition-colors cursor-pointer ${
                        pkg.isActive 
                          ? 'bg-green-100 text-green-800 hover:bg-green-200' 
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      {pkg.isActive ? '● Activo en Web' : '○ Pausado'}
                    </button>
                  </div>

                  <h4 className="font-serif font-bold text-lg text-gray-900 mb-2">
                    {pkg.title}
                  </h4>
                  <p className="text-xs text-gray-600 mb-4 leading-relaxed">
                    {pkg.description}
                  </p>

                  <div className="flex flex-wrap gap-2 text-[11px] font-medium text-gray-500">
                    <span className="bg-gray-100 px-2.5 py-1 rounded-lg">Mín. {pkg.minNights} noches</span>
                    <span className="bg-gray-100 px-2.5 py-1 rounded-lg">Mín. {pkg.minGuests} huéspedes</span>
                    {pkg.fixedPrice && (
                      <span className="bg-guamal-green/10 text-guamal-green font-bold px-2.5 py-1 rounded-lg">
                        Tarifa fija: ${pkg.fixedPrice.toLocaleString('es-CO')}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-gray-400">
                  <span>Slug: /{pkg.slug}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Modal to create new package */}
          {showNewPkgModal && (
            <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowNewPkgModal(false)}>
              <div className="bg-white rounded-3xl max-w-lg w-full p-8 shadow-2xl" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
                <h3 className="font-serif font-bold text-xl text-gray-900 mb-2">Nuevo Paquete / Promoción</h3>
                <p className="text-xs text-gray-500 mb-4">Crea una oferta especial disponible para que los huéspedes reserven.</p>
                {pkgError && (
                  <div className="mb-4 rounded-xl bg-red-50 border border-red-200 text-red-800 px-3.5 py-2.5 text-xs">
                    {pkgError}
                  </div>
                )}

                <form onSubmit={handleCreatePackage} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Título de la Oferta</label>
                    <input
                      type="text"
                      required
                      placeholder="Ej. Plan Romántico Parejas"
                      value={newPkg.title}
                      onChange={(e) => {
                        const title = e.target.value;
                        const slug = title
                          .toLowerCase()
                          .normalize('NFD')
                          .replace(/[\u0300-\u036f]/g, '')
                          .replace(/[^a-z0-9]/g, '-')
                          .replace(/-+/g, '-')
                          .replace(/^-|-$/g, '');
                        setNewPkg({ ...newPkg, title, slug });
                      }}
                      className="w-full text-sm border border-gray-200 rounded-xl p-3 focus:outline-none focus:border-guamal-green"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Descripción</label>
                    <textarea
                      rows={3}
                      required
                      placeholder="Detalles de lo que incluye el paquete..."
                      value={newPkg.description}
                      onChange={(e) => setNewPkg({ ...newPkg, description: e.target.value })}
                      className="w-full text-sm border border-gray-200 rounded-xl p-3 focus:outline-none focus:border-guamal-green"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Descuento (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={newPkg.discountPercentage}
                        onChange={(e) => setNewPkg({ ...newPkg, discountPercentage: Number(e.target.value) })}
                        className="w-full text-sm border border-gray-200 rounded-xl p-2.5"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Mín. Noches</label>
                      <input
                        type="number"
                        min="1"
                        value={newPkg.minNights}
                        onChange={(e) => setNewPkg({ ...newPkg, minNights: Number(e.target.value) })}
                        className="w-full text-sm border border-gray-200 rounded-xl p-2.5"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Mín. Personas</label>
                      <input
                        type="number"
                        min="1"
                        value={newPkg.minGuests}
                        onChange={(e) => setNewPkg({ ...newPkg, minGuests: Number(e.target.value) })}
                        className="w-full text-sm border border-gray-200 rounded-xl p-2.5"
                      />
                    </div>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button
                      type="button"
                      onClick={() => setShowNewPkgModal(false)}
                      className="flex-1 py-3 border border-gray-200 rounded-xl text-sm font-bold text-gray-600 hover:bg-gray-50"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={pkgSubmitting}
                      className="flex-1 py-3 bg-guamal-green hover:bg-guamal-green-light rounded-xl text-sm font-bold text-white shadow-sm disabled:opacity-60 cursor-pointer"
                    >
                      {pkgSubmitting ? 'Creando...' : 'Crear Paquete'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
