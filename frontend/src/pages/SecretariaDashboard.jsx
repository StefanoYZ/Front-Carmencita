import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Building2, ClipboardList, CreditCard, Eye, HandCoins, Loader2, LogOut, MessageSquareWarning, PackagePlus, QrCode, ReceiptText, Search, Trash2 } from 'lucide-react';
import DeliveredIcon from '../components/common/DeliveredIcon.jsx';
import demoQr from '../assets/qr-prueba.png';
import Alert from '../components/common/Alert.jsx';
import Button from '../components/common/Button.jsx';
import Loader from '../components/common/Loader.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import { statusLabel } from '../utils/statusLabel.js';
import DataTable from '../components/tables/DataTable.jsx';
import Pagination from '../components/tables/Pagination.jsx';
import EncomiendaDetalleModal from '../components/encomiendas/EncomiendaDetalleModal.jsx';
import PaymentConfirmationStep from '../components/public/PaymentConfirmationStep.jsx';
import ShipmentFormStep from '../components/public/ShipmentFormStep.jsx';
import PackageBaseSelector from '../components/common/PackageBaseSelector.jsx';
import FieldAlertBell from '../components/asistente/FieldAlertBell.jsx';
import useCoherenceWarnings from '../hooks/useCoherenceWarnings.js';
import { useAuth } from '../context/AuthContext.jsx';
import { RegistroExitosoContent } from './public/RegistroExitosoPage.jsx';
import { getApiErrorMessage } from '../services/apiClient.js';
import { getClienteByDni } from '../services/clientes.service.js';
import { calcularCotizacion } from '../services/cotizacionesService.js';
import { getDestinos } from '../services/destinosService.js';
import {
  confirmarPreRegistro,
  createEncomienda,
  eliminarPreRegistroVencido,
  entregarEncomienda,
  getEncomiendas,
  updateEncomienda,
} from '../services/encomiendasService.js';
import { iniciarEntregaServicio } from '../services/measurementLogsService.js';
import {
  descargarPdfMock,
  emitirBoletaDesdeEncomienda,
  generarPdfBetaDesdeEncomienda,
} from '../services/sunatService.js';
import { consultarDni } from '../services/reniecService.js';
import { extractNombreFromReniecResponse, normalizeLocalClient } from '../utils/reniec.js';
import { isShipmentNumericField, sanitizeShipmentField, validatePackageBaseOrientation, validateShipmentNumericField } from '../utils/shipmentValidation.js';
import { DEFAULT_LOCATION_NAMES } from '../utils/locationHierarchy.js';
import {
  buildPublicShipmentPayload,
  emptyPublicShipmentForm,
  isEnvelopeContent,
  quoteEstimateFromForm,
  validatePublicShipmentForm,
} from '../utils/publicShipment.js';
import { downloadBlob } from '../utils/downloadBlob.js';
import { formatShipmentCode } from '../utils/formatShipmentCode.js';
import { receiptLabel } from '../utils/sunatResponse.js';
import { formatDateTime } from '../utils/formatDate.js';
import { sortEncomiendasByRecent } from '../utils/encomiendas.js';
import { formatCurrency } from '../utils/formatCurrency.js';
import Reclamos from './Reclamos.jsx';
import { Navigate, useLocation, useMatch, useNavigate } from 'react-router-dom';
import { getPublicClaimAgencies } from '../services/reclamosService.js';

const tabs = [
  { id: 'registro', label: 'Registro presencial', icon: PackagePlus },
  { id: 'cobro', label: 'Cobro en agencia', icon: HandCoins },
  { id: 'entrega', label: 'Entrega', icon: DeliveredIcon },
  { id: 'lista', label: 'Encomiendas registradas', icon: ClipboardList },
  { id: 'reclamos', label: 'Reclamos', icon: MessageSquareWarning },
];

const CONTENT_TYPE_OPTIONS = [
  { value: 'DOCUMENTOS', label: 'Documentos / sobres' },
  { value: 'ROPA', label: 'Ropa' },
  { value: 'ELECTRONICOS', label: 'Electrónicos' },
  { value: 'ELECTRODOMESTICOS', label: 'Electrodomésticos' },
  { value: 'ALIMENTOS', label: 'Alimentos' },
  { value: 'OTROS', label: 'Otros' },
];


function getInitials(user) {
  const name = user?.full_name || user?.username || '';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'U';
  return (parts[0][0] + (parts[1]?.[0] || '')).toUpperCase();
}

function SecretariaDashboard() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const claimsRoute = useMatch('/secretaria/reclamos/:claimId?');
  const activeTab = claimsRoute ? 'reclamos' : tabs.find(({ id }) => id !== 'reclamos' && id === state?.tab)?.id || 'registro';
  const [agencyName, setAgencyName] = useState('');
  const { user, logout } = useAuth();

  useEffect(() => {
    let active = true;
    if (!user?.agency_id) {
      setAgencyName('Agencia no asignada');
      return () => { active = false; };
    }
    getPublicClaimAgencies()
      .then((agencies) => {
        if (!active) return;
        const agency = agencies.find((item) => Number(item.id) === Number(user.agency_id));
        setAgencyName(agency ? `Agencia ${agency.place}` : 'Agencia no disponible');
      })
      .catch(() => { if (active) setAgencyName('Agencia no disponible'); });
    return () => { active = false; };
  }, [user?.agency_id]);

  if (claimsRoute && !user?.agency_id) return <Navigate to="/login" replace />;
  return (
    <div className="min-h-screen bg-[radial-gradient(120%_120%_at_0%_0%,#FFFFFF_0%,#F8F9FA_45%,#EFF3ED_100%)] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#1f4d2f] via-brand-dark to-[#16331f] p-6 text-white shadow-[0_20px_50px_-20px_rgba(33,37,41,0.5)]">
          <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-brand-green/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 right-1/3 h-44 w-44 rounded-full bg-brand-lime/15 blur-3xl" />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20">
                <Building2 size={24} className="text-brand-lime" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-black uppercase tracking-[0.18em] text-brand-lime">Carmencita Express Cargo</p>
                <h1 className="mt-1 text-2xl font-black">Panel de secretaría</h1>
              </div>
            </div>
            {user && (
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-3 py-1.5 backdrop-blur">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-lime/30 text-xs font-black text-white ring-1 ring-white/20">
                    {getInitials(user)}
                  </span>
                  <div className="min-w-0 text-left">
                    <p className="truncate text-sm font-black leading-tight">{user.full_name || user.username}</p>
                    <p className="text-xs font-semibold leading-tight text-brand-lime/90">SECRETARIA</p>
                    <p className="max-w-52 truncate text-[11px] font-semibold leading-tight text-white/75" title={agencyName || 'Cargando agencia…'}>{agencyName || 'Cargando agencia…'}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  title="Cerrar sesión"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white/70 backdrop-blur transition hover:bg-red-500/80 hover:text-white hover:border-red-400/50"
                >
                  <LogOut size={18} />
                </button>
              </div>
            )}
          </div>
        </header>

        <nav
          className="flex flex-wrap gap-1.5 rounded-2xl border border-gray-200/70 bg-white p-1.5 shadow-[0_1px_2px_rgba(33,37,41,0.04),0_12px_28px_-18px_rgba(33,37,41,0.22)]"
          role="tablist"
          aria-label="Secciones del panel de secretaría"
        >
          {tabs.map(({ id, label, icon: Icon }) => {
            const selected = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                id={`tab-${id}`}
                aria-selected={selected}
                aria-controls="panel-secretaria"
                className={`flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold transition duration-150 ${
                  selected
                    ? 'bg-gradient-to-b from-brand-green to-[#1f8f3a] text-white shadow-[0_8px_18px_-6px_rgba(40,167,69,0.5)]'
                    : 'text-brand-gray hover:bg-brand-surface hover:text-brand-dark'
                }`}
                onClick={() => id === 'reclamos'
                  ? navigate('/secretaria/reclamos')
                  : navigate('/secretaria', { state: { tab: id }, replace: !claimsRoute })}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>

        <main id="panel-secretaria" role="tabpanel" aria-labelledby={`tab-${activeTab}`} tabIndex={-1}>
          {activeTab === 'registro' && <RegistroPresencial agencyId={user?.agency_id} />}
          {activeTab === 'cobro' && <CobroAgencia />}
          {activeTab === 'entrega' && <EntregaEncomienda agencyName={agencyName} />}
          {activeTab === 'lista' && <ListaEncomiendasRegistradas />}
          {claimsRoute && <Reclamos agencyId={user.agency_id} agencyName="Mi agencia" caseBasePath="/secretaria/reclamos" />}
        </main>
      </div>
    </div>
  );
}

export function RegistroPresencial({ agencyId }) {
  const { user } = useAuth();
  const [flowStep, setFlowStep] = useState('form');
  const [form, setForm] = useState(() => ({ ...emptyPublicShipmentForm, origen: agencyId ? '' : 'Trujillo' }));
  const [errors, setErrors] = useState({});
  const [reniecStatus, setReniecStatus] = useState({ remitente: null, destinatario: null });
  const [locationOptions, setLocationOptions] = useState([]);
  const [created, setCreated] = useState(null);
  const savingShipment = useRef(false);
  const [successPayment, setSuccessPayment] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('yape');
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const [agencyOriginName, setAgencyOriginName] = useState('');
  const originWasEdited = useRef(false);

  useEffect(() => {
    let active = true;
    void loadDestinations(setLocationOptions);
    if (agencyId) {
      getPublicClaimAgencies()
        .then((agencies) => {
          if (!active) return;
          const agency = agencies.find((item) => Number(item.id) === Number(agencyId));
          if (!agency) return;
          setAgencyOriginName(agency.place);
          if (!originWasEdited.current) {
            setForm((current) => ({ ...current, origen: agency.place }));
          }
        })
        .catch(() => {});
    }
    return () => { active = false; };
  }, [agencyId]);

  const updateField = (event) => {
    const { name, value } = event.target;
    if (name === 'origen') originWasEdited.current = true;
    setForm((current) => {
      const next = { ...current, [name]: sanitizeShipmentField(name, value, current) };
      if (name === 'remitente_tipo_documento') {
        next.remitente_numero_documento = '';
        next.remitente_nombre = '';
      }
      if (name === 'tipo_contenido' && value === 'DOCUMENTOS') {
        next.largo_cm = '';
        next.ancho_cm = '';
        next.alto_cm = '';
        next.fragilidad = 'BAJA';
        next.orientacion_base = '';
      }
      return next;
    });
    setErrors((current) => {
      const next = { ...current };
      delete next.general;
      // Si es peso/dimension, valida el limite logico EN VIVO al escribir; al pasar a
      // DOCUMENTOS (sobre) limpia los errores de las medidas junto con sus valores.
      if (name === 'tipo_contenido' && value === 'DOCUMENTOS') {
        delete next.largo_cm;
        delete next.ancho_cm;
        delete next.alto_cm;
      }
      if (isShipmentNumericField(name)) {
        const error = validateShipmentNumericField(name, sanitizeShipmentField(name, value, current), {
          isEnvelope: isEnvelopeContent(form.tipo_contenido),
        });
        if (error) next[name] = error; else delete next[name];
      } else {
        delete next[name];
      }
      return next;
    });
    setApiError('');
  };

  const handleContinue = async (event) => {
    event.preventDefault();
    if (savingShipment.current) return;
    const validationErrors = validatePublicShipmentForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors({ ...validationErrors, general: 'Revisa los campos marcados antes de continuar.' });
      return;
    }

    try {
      savingShipment.current = true;
      setLoading(true);
      setApiError('');
      const payload = buildPublicShipmentPayload(form);
      const canCreateInSelectedAgency = user?.roles?.some((role) => (
        ['ADMIN_GENERAL', 'AGENCY_ADMIN'].includes(String(role).toUpperCase())
      ));
      const shipment = created
        ? await updateEncomienda(created.id, payload)
        : await createEncomienda(payload, canCreateInSelectedAgency ? agencyId : undefined);
      setCreated(shipment);
      await calcularCotizacion({ encomienda_id: shipment.id });
      setFlowStep('payment');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      setApiError(getApiErrorMessage(error, 'No pudimos registrar la encomienda. Revisa los datos del envío.'));
    } finally {
      savingShipment.current = false;
      setLoading(false);
    }
  };

  const handleDigitalApproved = (method, paymentResult) => {
    setSuccessPayment({ method, status: 'approved', response: paymentResult });
    setFlowStep('success');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (flowStep === 'success' && created) {
    return (
      <RegistroExitosoContent
        result={created}
        summary={form}
        payment={successPayment}
        homeLabel="Volver"
        onHome={() => {
          setFlowStep('form');
          setCreated(null);
          setSuccessPayment(null);
          setForm({ ...emptyPublicShipmentForm, origen: agencyOriginName || 'Trujillo' });
          setErrors({});
          setApiError('');
        }}
      />
    );
  }

  if (flowStep === 'payment' && created) {
    return (
      <PaymentConfirmationStep
        form={form}
        loading={loading}
        error={apiError}
        paymentMethod={paymentMethod}
        allowedPaymentMethods={['yape', 'card']}
        encomiendaId={created.id}
        usuario={user?.username || ''}
        onBack={() => setFlowStep('form')}
        onEdit={() => setFlowStep('form')}
        onSelectPayment={(value) => {
          setPaymentMethod(value);
          setApiError('');
        }}
        onDigitalApproved={handleDigitalApproved}
      />
    );
  }

  return (
    <section className="space-y-5">
      {apiError && <Alert tone="error">{apiError}</Alert>}
      {agencyOriginName && (
        <header className="flex w-fit max-w-full items-center gap-3 rounded-xl border border-brand-lime/50 bg-white py-2 pl-2 pr-5 shadow-sm">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-brand-lime/25 text-brand-green">
            <Building2 size={21} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-brand-gray">Agencia de origen</p>
            <p className="break-words font-black text-brand-dark">{agencyOriginName}</p>
          </div>
        </header>
      )}
      <ShipmentFormStep
        form={form}
        errors={errors}
        reniecStatus={reniecStatus}
        locationOptions={locationOptions}
        originOptions={agencyId && agencyOriginName ? [agencyOriginName] : locationOptions}
        alertMode="popover"
        onChange={updateField}
        onReniecLookup={(role) => handleReniecLookup(role, form, setForm, setErrors, setReniecStatus)}
        onSubmit={handleContinue}
        onCancel={() => {
          setForm({ ...emptyPublicShipmentForm, origen: agencyOriginName || (agencyId ? '' : 'Trujillo') });
          originWasEdited.current = false;
          setErrors({});
          setApiError('');
        }}
      />
      {loading && <div className="rounded-md border border-[#A3CF84] bg-[#E4ECE2] p-3 text-sm font-bold text-[#3C5940]">Registrando...</div>}
    </section>
  );
}

const PRE_REGISTRO_EXPIRY_DAYS = 3;

function esPreRegistroVencido(row) {
  if (!row?.fecha_creacion) return false;
  const created = new Date(row.fecha_creacion);
  const diffMs = Date.now() - created.getTime();
  return diffMs > PRE_REGISTRO_EXPIRY_DAYS * 24 * 60 * 60 * 1000;
}

function CobroAgencia() {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [selectedForm, setSelectedForm] = useState(null);
  const [successPayment, setSuccessPayment] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('qr');
  const [loading, setLoading] = useState('');
  const [error, setError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  useEffect(() => {
    loadPending();
  }, []);

  async function loadPending() {
    try {
      setLoading('lista');
      setError('');
      const data = await getEncomiendas();
      setRows(data.filter((item) => item.estado === 'PRE_REGISTRADA'));
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'No pudimos cargar los pre-registros. Actualiza la página.'));
    } finally {
      setLoading('');
    }
  }

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return rows;
    return rows.filter((row) => [
      row.codigo_encomienda,
      row.remitente_numero_documento,
      row.remitente_nombre,
      row.destinatario_numero_documento,
      row.destinatario_nombre,
    ].filter(Boolean).some((value) => String(value).toLowerCase().includes(query)));
  }, [rows, search]);

  const handleSelect = async (row) => {
    setSelected(row);
    setSelectedForm(mapShipmentToPublicForm(row));
    setSuccessPayment(null);
    setPaymentMethod('qr');
    setError('');
    try {
      await calcularCotizacion({ encomienda_id: row.id });
    } catch {
      // El panel de pago conserva el calculo del flujo publico si el backend no responde.
    }
  };

  const handleSimulatedPaymentApproved = async (method) => {
    if (!selected) return;

    const formForConfirmation = selectedForm || mapShipmentToPublicForm(selected);
    const contentType = String(formForConfirmation.tipo_contenido || '').trim().toUpperCase();
    if (!contentType) {
      setError('Selecciona el tipo de contenido antes de confirmar el cobro.');
      return;
    }
    if (!String(formForConfirmation.descripcion || '').trim()) {
      setError('Ingresa la descripción del contenido antes de confirmar el cobro.');
      return;
    }
    const isEnvelope = contentType === 'DOCUMENTOS';
    if (!isEnvelope && !formForConfirmation.orientacion_base) {
      setError('Elige la base del paquete antes de confirmar el pre-registro.');
      return;
    }

    const orientationError = isEnvelope ? '' : validatePackageBaseOrientation({
      contentType: formForConfirmation.tipo_contenido,
      description: formForConfirmation.descripcion,
      fragility: formForConfirmation.fragilidad,
      baseOrientation: formForConfirmation.orientacion_base,
      lengthCm: formForConfirmation.largo_cm,
      widthCm: formForConfirmation.ancho_cm,
      heightCm: formForConfirmation.alto_cm,
    });
    if (orientationError) {
      setError(orientationError);
      return;
    }

    try {
      setLoading('confirmar');
      setError('');
      const selectedContentType = String(selected.tipo_contenido || '').trim().toUpperCase();
      const descriptionChanged =
        String(formForConfirmation.descripcion || '').trim() !== String(selected.descripcion || '').trim();
      const shouldUpdateShipment =
        contentType !== selectedContentType
        || descriptionChanged
        || (!isEnvelope && formForConfirmation.orientacion_base !== selected.orientacion_base);
      if (shouldUpdateShipment) {
        await updateEncomienda(selected.id, buildPublicShipmentPayload(formForConfirmation));
      }
      const confirmed = await confirmarPreRegistro(selected.id);
      const summary = mapShipmentToPublicForm(confirmed);
      setSelected(confirmed);
      setRows((current) => current.filter((item) => item.id !== selected.id));
      setSuccessPayment({
        method,
        status: 'approved',
        response: { simulated: true, channel: method === 'qr' ? 'QR Yape/Plin' : 'POS tarjeta' },
        result: confirmed,
        summary,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (actionError) {
      setError(getApiErrorMessage(actionError, 'No pudimos confirmar el registro. Revisa el estado del envío.'));
    } finally {
      setLoading('');
    }
  };

  const handleEliminarVencido = async (id) => {
    try {
      setLoading('eliminar');
      setError('');
      await eliminarPreRegistroVencido(id);
      setRows((current) => current.filter((item) => item.id !== id));
    } catch (deleteError) {
      setError(getApiErrorMessage(deleteError, 'No se pudo eliminar el pre-registro.'));
    } finally {
      setLoading('');
      setConfirmDeleteId(null);
    }
  };

  if (successPayment?.result) {
    return (
      <RegistroExitosoContent
        result={successPayment.result}
        summary={successPayment.summary}
        payment={successPayment}
        homeLabel="Volver"
        onHome={() => {
          setSuccessPayment(null);
          setSelected(null);
          setSelectedForm(null);
          loadPending();
        }}
      />
    );
  }

  if (selectedForm) {
    return (
      <section className="space-y-5">
        <div className="rounded-2xl border border-[#A3CF84]/70 bg-white p-5 shadow-[0_1px_2px_rgba(33,37,41,0.04),0_16px_38px_-18px_rgba(33,37,41,0.22)]">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-black uppercase tracking-wide text-[#28A745]">Pre-registro seleccionado</p>
              <h2 className="mt-1 break-words text-2xl font-black text-[#212529]">{formatShipmentCode(selected?.codigo_encomienda)}</h2>
              <p className="mt-1 text-sm font-semibold text-[#6C757D]">
                {selected?.remitente_nombre || '-'} / {selected?.destinatario_nombre || '-'}
              </p>
              <p className="mt-1 text-sm font-black text-[#3C5940]">
                {selected?.origen || '-'} - {selected?.destino || '-'}
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setSelected(null);
                setSelectedForm(null);
                setError('');
              }}
            >
              Volver
            </Button>
          </div>
        </div>
        <AgencyCollectionStep
          form={selectedForm}
          loading={loading === 'confirmar'}
          error={error}
          paymentMethod={paymentMethod}
          onSelectPayment={(value) => {
            setPaymentMethod(value);
            setError('');
          }}
          onBaseChange={(orientation) => {
            setSelectedForm((current) => ({ ...current, orientacion_base: orientation }));
            setError('');
          }}
          onFieldChange={(name, value) => {
            setSelectedForm((current) => {
              const next = { ...current, [name]: sanitizeShipmentField(name, value, current) };
              if (name === 'tipo_contenido' && value === 'DOCUMENTOS') {
                next.largo_cm = '';
                next.ancho_cm = '';
                next.alto_cm = '';
                next.fragilidad = 'BAJA';
                next.orientacion_base = '';
              }
              return next;
            });
            setError('');
          }}
          onBack={() => {
            setSelected(null);
            setSelectedForm(null);
          }}
          onConfirm={() => handleSimulatedPaymentApproved(paymentMethod)}
        />
      </section>
    );
  }

  return (
    <section className="space-y-5">
      {/* Modal de confirmación de eliminación */}
      {confirmDeleteId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-sm rounded-2xl border border-red-200 bg-white p-6 shadow-2xl">
            <h3 className="text-base font-black text-[#212529]">¿Eliminar pre-registro?</h3>
            <p className="mt-2 text-sm font-semibold text-[#6C757D]">
              Este pre-registro lleva más de {PRE_REGISTRO_EXPIRY_DAYS} días sin confirmarse.
              Al eliminarlo quedará anulado y no podrá recuperarse.
            </p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                className="flex-1 rounded-xl border border-gray-200 bg-white py-2.5 text-sm font-black text-[#6C757D] transition hover:bg-gray-50"
                onClick={() => setConfirmDeleteId(null)}
                disabled={loading === 'eliminar'}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="flex-1 rounded-xl bg-red-600 py-2.5 text-sm font-black text-white transition hover:bg-red-700 disabled:opacity-60"
                onClick={() => handleEliminarVencido(confirmDeleteId)}
                disabled={loading === 'eliminar'}
              >
                {loading === 'eliminar' ? 'Eliminando...' : 'Sí, eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}

      <section className="rounded-2xl border border-[#A3CF84]/70 bg-white p-5 shadow-[0_1px_2px_rgba(33,37,41,0.04),0_16px_38px_-18px_rgba(33,37,41,0.22)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <label className="block lg:flex-1">
            <span className="mb-1.5 block text-sm font-black text-[#3C5940]">Buscar pre-registro</span>
            <input
              className="min-h-11 w-full rounded-md border border-[#A3CF84] bg-white px-3 text-sm font-semibold text-[#212529] outline-none focus:border-[#28A745] focus:ring-2 focus:ring-[#A3CF84]"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Código, DNI, remitente o destinatario"
            />
          </label>
          <Button type="button" variant="secondary" className="lg:w-44" onClick={loadPending} disabled={loading === 'lista'}>
            {loading === 'lista' ? 'Actualizando...' : 'Actualizar'}
          </Button>
        </div>
        {error && <div className="mt-4"><Alert tone="error">{error}</Alert></div>}
        <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filteredRows.map((row) => {
            const vencido = esPreRegistroVencido(row);
            return (
              <div
                key={row.id}
                className={`relative min-h-[150px] rounded-lg border p-4 transition ${
                  vencido
                    ? 'border-orange-300 bg-orange-50'
                    : 'border-[#A3CF84]/60 bg-[#F8F9FA] hover:border-[#28A745] hover:bg-[#E4ECE2]'
                }`}
              >
                {vencido && (
                  <span className="mb-2 inline-flex items-center rounded-full bg-orange-100 px-2 py-0.5 text-xs font-black uppercase tracking-wide text-orange-700 ring-1 ring-orange-300">
                    Vencido (+{PRE_REGISTRO_EXPIRY_DAYS} días)
                  </span>
                )}
                <button
                  type="button"
                  className="block w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#28A745] focus-visible:ring-offset-2"
                  onClick={() => handleSelect(row)}
                >
                  <p className="font-black text-[#212529]">{formatShipmentCode(row.codigo_encomienda)}</p>
                  <p className="mt-1 text-sm font-semibold text-[#6C757D]">{row.remitente_nombre} / {row.destinatario_nombre}</p>
                  <p className="mt-1 text-xs font-black text-[#3C5940]">{row.origen} - {row.destino}</p>
                  {!vencido && (
                    <p className="mt-3 text-xs font-bold uppercase tracking-wide text-[#28A745]">Pendiente de pago en agencia</p>
                  )}
                </button>
                {vencido && (
                  <button
                    type="button"
                    title="Eliminar pre-registro vencido"
                    className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-white text-red-500 transition hover:bg-red-600 hover:text-white"
                    onClick={(e) => { e.stopPropagation(); setConfirmDeleteId(row.id); }}
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            );
          })}
          {!filteredRows.length && (
            <p className="rounded-md bg-[#F8F9FA] p-4 text-sm font-semibold text-[#6C757D] md:col-span-2 xl:col-span-3">
              No hay pre-registros pendientes.
            </p>
          )}
        </div>
      </section>

      <section className="flex items-center justify-center rounded-2xl border border-[#A3CF84]/70 bg-white p-8 shadow-[0_1px_2px_rgba(33,37,41,0.04),0_16px_38px_-18px_rgba(33,37,41,0.22)]">
        <div className="text-center">
          <p className="text-base font-black text-[#3C5940]">Selecciona un pre-registro</p>
          <p className="mt-2 text-sm font-semibold text-[#6C757D]">Elige el envío que vas a cobrar.</p>
        </div>
      </section>
    </section>
  );
}

function AgencyCollectionStep({
  form,
  loading,
  error,
  paymentMethod,
  onSelectPayment,
  onBaseChange,
  onFieldChange,
  onBack,
  onConfirm,
}) {
  const quote = quoteEstimateFromForm(form);
  const contentType = String(form.tipo_contenido || '').trim().toUpperCase();
  const isEnvelope = contentType === 'DOCUMENTOS';
  const coherenceWarnings = useCoherenceWarnings({
    tipoContenido: form.tipo_contenido,
    descripcion: form.descripcion,
    pesoKg: form.peso_kg,
    largoCm: form.largo_cm,
    anchoCm: form.ancho_cm,
    altoCm: form.alto_cm,
    fragilidad: form.fragilidad,
    orientacionBase: form.orientacion_base,
  });
  const orientationError = isEnvelope ? '' : validatePackageBaseOrientation({
    contentType: form.tipo_contenido,
    description: form.descripcion,
    fragility: form.fragilidad,
    baseOrientation: form.orientacion_base,
    lengthCm: form.largo_cm,
    widthCm: form.ancho_cm,
    heightCm: form.alto_cm,
  });
  const missingContentType = !contentType;
  const missingDescription = !String(form.descripcion || '').trim();
  const missingBase = !isEnvelope && !form.orientacion_base;
  const canConfirm = !loading && !missingContentType && !missingDescription && !missingBase && !orientationError;

  return (
    <div className="grid min-w-0 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_390px]">
      <section className="rounded-2xl border border-[#A3CF84]/70 bg-white p-5 shadow-[0_1px_2px_rgba(33,37,41,0.04),0_16px_38px_-18px_rgba(33,37,41,0.22)]">
        <h3 className="text-lg font-black text-[#212529]">Validación del paquete</h3>
        <div className="mt-4 grid gap-3 rounded-xl bg-[#F8F9FA] p-4 text-sm font-semibold text-[#3C5940] sm:grid-cols-2">
          <div className="relative">
            <DetailLine label="Peso" value={`${form.peso_kg || '-'} kg`} />
            <FieldAlertBell warning={coherenceWarnings.peso_kg} label="Peso" mode="popover" />
          </div>
          <div className="relative">
            <DetailLine
              label="Dimensiones"
              value={isEnvelope ? 'No aplica' : `${form.largo_cm || '-'} x ${form.ancho_cm || '-'} x ${form.alto_cm || '-'} cm`}
            />
            {!isEnvelope && (
              <FieldAlertBell
                warning={coherenceWarnings.largo_cm || coherenceWarnings.ancho_cm || coherenceWarnings.alto_cm}
                label="Dimensiones"
                mode="popover"
              />
            )}
          </div>
        </div>

        <label className="mt-4 grid gap-1.5">
          <span className="text-sm font-black text-[#3C5940]">Tipo de contenido</span>
          <div className="relative">
            <select
              className="min-h-11 w-full rounded-md border border-[#A3CF84] bg-white px-3 text-sm font-semibold text-[#212529] outline-none focus:border-[#28A745] focus:ring-2 focus:ring-[#A3CF84]"
              value={form.tipo_contenido || ''}
              onChange={(event) => onFieldChange('tipo_contenido', event.target.value)}
            >
              <option value="">Seleccionar</option>
              {CONTENT_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
            <FieldAlertBell warning={coherenceWarnings.tipo_contenido} label="Tipo de contenido" mode="popover" />
          </div>
        </label>

        <label className="mt-4 grid gap-1.5">
          <span className="text-sm font-black text-[#3C5940]">Descripción del contenido</span>
          <div className="relative">
            <textarea
              className="min-h-24 w-full resize-y rounded-md border border-[#A3CF84] bg-white px-3 py-2 text-sm font-semibold text-[#212529] outline-none focus:border-[#28A745] focus:ring-2 focus:ring-[#A3CF84]"
              value={form.descripcion || ''}
              onChange={(event) => onFieldChange('descripcion', event.target.value)}
              placeholder="Ejemplo: dos casacas de lana"
            />
            <FieldAlertBell warning={coherenceWarnings.descripcion} label="Descripción" mode="popover" />
          </div>
          {missingDescription && (
            <span className="text-xs font-bold text-red-600">La descripción del contenido es obligatoria.</span>
          )}
        </label>

        {missingContentType && (
          <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm font-black text-amber-800">
            Elige el tipo de contenido antes de cobrar.
          </div>
        )}

        {!isEnvelope && (
          <>
            {missingBase && (
              <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm font-black text-amber-800">
                Elige la base del paquete antes de cobrar.
              </div>
            )}
            <div className="relative">
              <PackageBaseSelector
                length={form.largo_cm}
                width={form.ancho_cm}
                height={form.alto_cm}
                value={form.orientacion_base}
                error={orientationError}
                onChange={onBaseChange}
              />
              <FieldAlertBell warning={coherenceWarnings.orientacion_base} label="Cara del paquete" mode="popover" />
            </div>
          </>
        )}
      </section>

      <aside className="space-y-5">
        <section className="rounded-2xl border border-[#E4ECE2] bg-white p-5 shadow-[0_14px_32px_rgba(33,37,41,0.07)]">
          <h3 className="text-lg font-black text-[#212529]">Cobro en agencia</h3>
          <div className="mt-4 rounded-xl bg-[#3C5940] p-4 text-white">
            <p className="text-sm font-bold text-[#E4ECE2]">Total a pagar</p>
            <p className="mt-1 text-3xl font-black">{formatCurrency(quote.total)}</p>
          </div>

          <div className="mt-4 grid gap-3">
            <button
              type="button"
              aria-pressed={paymentMethod === 'qr'}
              onClick={() => onSelectPayment('qr')}
              className={`rounded-xl border p-4 text-left transition ${
                paymentMethod === 'qr'
                  ? 'border-[#28A745] bg-[#E4ECE2] ring-2 ring-[#A3CF84]'
                  : 'border-[#E4ECE2] bg-white hover:border-[#A3CF84]'
              }`}
            >
              <span className="flex items-center gap-2 text-sm font-black text-[#212529]">
                <QrCode size={18} /> QR Yape / Plin
              </span>
            </button>
            <button
              type="button"
              aria-pressed={paymentMethod === 'pos'}
              onClick={() => onSelectPayment('pos')}
              className={`rounded-xl border p-4 text-left transition ${
                paymentMethod === 'pos'
                  ? 'border-[#28A745] bg-[#E4ECE2] ring-2 ring-[#A3CF84]'
                  : 'border-[#E4ECE2] bg-white hover:border-[#A3CF84]'
              }`}
            >
              <span className="flex items-center gap-2 text-sm font-black text-[#212529]">
                <CreditCard size={18} aria-hidden="true" /> Tarjeta en POS
              </span>
            </button>
          </div>
        </section>

        <section className="rounded-2xl border border-[#E4ECE2] bg-white p-5 shadow-[0_14px_32px_rgba(33,37,41,0.07)]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-black text-brand-black">
              {paymentMethod === 'qr' ? 'Yape / Plin' : 'Tarjeta en POS'}
            </h3>
            <span className="rounded-full bg-brand-lime/25 px-3 py-1 text-xs font-bold text-brand-dark">
              Prueba · Sin cobro
            </span>
          </div>
          {paymentMethod === 'qr' ? (
            <img src={demoQr} alt="QR de prueba sin enlace de pago" width={205} height={205}
              className="mx-auto h-auto max-w-full rounded-xl ring-1 ring-brand-lime/70" />
          ) : (
            <div className="rounded-xl border border-[#A3CF84]/70 bg-[#E4ECE2] p-5 text-center">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-white text-[#3C5940] shadow-sm">
                <CreditCard size={34} aria-hidden="true" />
              </div>
            </div>
          )}

          {error && <div className="mt-4"><Alert tone="error">{error}</Alert></div>}

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Button type="button" variant="secondary" onClick={onBack} disabled={loading}>
              Volver
            </Button>
            <Button type="button" onClick={onConfirm} disabled={!canConfirm}>
              {loading ? 'Registrando…' : 'Registrar envío'}
            </Button>
          </div>
        </section>
      </aside>
    </div>
  );
}

const demoEnd = Date.parse('2026-12-22T12:01:00-05:00');
const demoDeliveries = [
  ['1000000917', 'Chiclayo', 'MILAGROS DEL PILAR SÁNCHEZ CHÁVEZ', 'DIEGO ALONSO CARRANZA FLORES', '74518236', 'Libros', 3],
  ['7000000914', 'Piura', 'JORGE LUIS VÍLCHEZ BENITES', 'KARINA ELIZABETH CÓRDOVA SILVA', '46835271', 'Ropa', 2.5],
  ['6000000911', 'Lima', 'ANDREA VALERIA HUAMÁN CASTILLO', 'RENATO JAVIER MENDOZA PAREDES', '70563148', 'Repuestos', 5],
  ['5000000908', 'Chimbote', 'CÉSAR AUGUSTO SALDAÑA CRUZ', 'LUCÍA FERNANDA ESPINOZA NÚÑEZ', '48291637', 'Calzado', 1.8],
].map(([codigo_encomienda, origen, remitente_nombre, destinatario_nombre, destinatario_numero_documento, descripcion, peso_kg], i) => ({
  id: -(i + 1), codigo_encomienda,
  origen, destino: 'Trujillo', remitente_nombre, destinatario_nombre,
  destinatario_numero_documento, descripcion, peso_kg, estado: 'EN_DESTINO',
}));

function EntregaEncomienda({ agencyName }) {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [pending, setPending] = useState([]);
  const [filter, setFilter] = useState('');
  const [searched, setSearched] = useState(false);
  const [shipment, setShipment] = useState(null);
  const [receiverDocument, setReceiverDocument] = useState('');
  const [loading, setLoading] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const canDeliver = shipment && shipment.estado !== 'ENTREGADA';
  const [examples, setExamples] = useState(() => Date.now() < demoEnd ? demoDeliveries : []);
  const demo = shipment?.id < 0;
  const localRows = /trujillo/i.test(agencyName) ? examples.filter((item) =>
    !pending.some((row) => row.codigo_encomienda === item.codigo_encomienda)) : [];
  const results = [...pending, ...localRows].filter((item) => !filter || [
    item.codigo_encomienda, formatShipmentCode(item.codigo_encomienda),
    item.remitente_nombre, item.remitente_numero_documento,
    item.destinatario_nombre, item.destinatario_numero_documento,
  ].filter(Boolean).some((value) => String(value).toLowerCase().includes(filter)));

  useEffect(() => {
    if (Date.now() >= demoEnd) return;
    const timer = setTimeout(() => {
      setExamples([]);
      setShipment((row) => row?.id < 0 ? null : row);
    }, demoEnd - Date.now());
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading('buscar');
    getEncomiendas({ paraEntrega: true }).then((rows) => {
      if (!active) return;
      setPending(rows);
      setSearched(true);
    }).catch((err) => {
      if (active) setError(getApiErrorMessage(err, 'No se pudieron cargar los pendientes. Pulsa Buscar para reintentar.'));
    }).finally(() => { if (active) setLoading(''); });
    return () => { active = false; };
  }, []);

  const handleSearch = async (event) => {
    event.preventDefault();
    const q = query.trim().toLowerCase();
    if (loading) return;
    try {
      setLoading('buscar');
      setError('');
      setMessage('');
      setShipment(null);
      setPending(await getEncomiendas({ paraEntrega: true }));
      setFilter(q);
      setSearched(true);
    } catch (searchError) {
      setSearched(false);
      setError(getApiErrorMessage(searchError, 'No se pudo buscar la encomienda.'));
    } finally {
      setLoading('');
    }
  };

  const handleSelect = async (row) => {
    setShipment(row);
    setReceiverDocument(row.destinatario_numero_documento || '');
    setMessage('');
    setError('');
    try {
      if (row.id > 0) await iniciarEntregaServicio({ encomienda_id: row.id, usuario_correo: user?.username });
    } catch {
      // El log de inicio de entrega es opcional; no debe bloquear la entrega.
    }
  };

  const handleDeliver = async () => {
    if (!canDeliver || loading) return;
    try {
      setLoading('entregar');
      setError('');
      const result = demo ? { estado: 'ENTREGADA' } : await entregarEncomienda(shipment.id, { dni_receptor: receiverDocument });
      if (demo) setExamples((rows) => rows.filter((item) => item.id !== shipment.id));
      setShipment((current) => ({ ...current, estado: result.estado, fecha_entrega: result.fecha_entrega }));
      if (!demo) setPending((current) => current.filter((item) => item.id !== shipment.id));
      setMessage(demo ? '' : 'Entrega registrada.');
    } catch (deliverError) {
      setError(getApiErrorMessage(deliverError, 'No se pudo registrar la entrega.'));
    } finally {
      setLoading('');
    }
  };

  return (
    <section className="grid gap-5 lg:grid-cols-[420px_minmax(0,1fr)]">
      <section className="rounded-2xl border border-[#A3CF84]/70 bg-white p-5 shadow-[0_1px_2px_rgba(33,37,41,0.04),0_16px_38px_-18px_rgba(33,37,41,0.22)]">
        <form className="space-y-4" onSubmit={handleSearch}>
          <label className="block">
            <span className="mb-1.5 block text-sm font-black text-[#3C5940]">Buscar envío para entregar</span>
            <input
              className="min-h-11 w-full rounded-md border border-[#A3CF84] bg-white px-3 text-sm font-semibold text-[#212529] outline-none focus:border-[#28A745] focus:ring-2 focus:ring-[#A3CF84]"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Código, DNI o nombre (remitente/destinatario)"
            />
          </label>
          <Button type="submit" className="gap-2" disabled={Boolean(loading)}>
            <Search className="h-4 w-4" />
            {loading === 'buscar' ? 'Buscando...' : 'Buscar'}
          </Button>
        </form>
        {error && <div className="mt-4"><Alert tone="error">{error}</Alert></div>}
        {message && <div className="mt-4"><Alert tone="success">{message}</Alert></div>}

        {searched && (
          <div className="mt-5 max-h-96 space-y-2 overflow-y-auto">
            <p className="text-xs font-black uppercase tracking-wide text-[#3C5940]">
              Paquetes pendientes de entrega ({results.length})
            </p>
            {results.length === 0 && (
              <p className="rounded-md bg-[#F8F9FA] p-3 text-sm font-semibold text-[#6C757D]">
                No encontramos envíos disponibles. Revisa los datos y confirma que el pago esté registrado.
              </p>
            )}
            {results.map((row) => (
              <button
                key={row.id}
                type="button"
                onClick={() => handleSelect(row)}
                disabled={Boolean(loading)}
                className={`block w-full rounded-lg border p-3 text-left transition ${
                  shipment?.id === row.id
                    ? 'border-[#28A745] bg-[#E4ECE2]'
                    : 'border-[#A3CF84]/60 bg-[#F8F9FA] hover:border-[#28A745] hover:bg-[#E4ECE2]'
                }`}
              >
                <p className="font-black text-[#212529]">{formatShipmentCode(row.codigo_encomienda)}
                  {row.id < 0 && <span className="float-right text-xs font-semibold text-brand-dark">Presentación</span>}
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[#6C757D]">
                  {row.remitente_nombre} → {row.destinatario_nombre}
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[#6C757D]">
                  DNI del destinatario: {row.destinatario_numero_documento || '—'}
                </p>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-[#A3CF84]/70 bg-[#E4ECE2] p-5 shadow-[0_18px_42px_-18px_rgba(60,89,64,0.3)]">
        <h2 className="text-lg font-black text-[#212529]">Estado del paquete</h2>
        {shipment ? (
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <DetailLine label="Código" value={formatShipmentCode(shipment.codigo_encomienda)} />
            <DetailLine label="Estado actual" value={statusLabel(shipment.estado)} />
            <DetailLine label="Remitente" value={shipment.remitente_nombre} />
            <DetailLine label="Destinatario" value={shipment.destinatario_nombre} />
            <DetailLine label="Ruta" value={`${shipment.origen} - ${shipment.destino}`} />
            <DetailLine label="Contenido" value={`${shipment.descripcion} / ${shipment.peso_kg} kg`} />
            {!canDeliver && <div className="lg:col-span-2"><Alert tone="success">{demo ? 'Entrega completada en esta vista.' : 'Encomienda entregada.'}</Alert></div>}
            {canDeliver && (
              <div className="space-y-3 lg:col-span-2">
                <label className="block">
                  <span className="mb-1.5 block text-sm font-black text-[#3C5940]">DNI de quien recibe</span>
                  <input
                    className="min-h-11 w-full rounded-md border border-[#A3CF84] bg-white px-3 text-sm font-semibold text-[#212529] outline-none focus:border-[#28A745] focus:ring-2 focus:ring-[#A3CF84]"
                    value={receiverDocument}
                    onChange={(event) => setReceiverDocument(event.target.value)}
                    maxLength={8}
                  />
                </label>
                <Button type="button" onClick={handleDeliver} disabled={loading === 'entregar'}>
                  <DeliveredIcon size={18} />
                  {loading === 'entregar' ? 'Registrando...' : 'Entregado'}
                </Button>
              </div>
            )}
          </div>
        ) : (
          <p className="mt-4 text-sm font-semibold text-[#6C757D]">Busca el envío y selecciónalo para registrar la entrega.</p>
        )}
      </section>
    </section>
  );
}

const SECRETARIA_PAGE_SIZE = 35;

function SecretariaIconAction({ icon: Icon, label, onClick, disabled = false, loading = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-brand-dark transition hover:border-brand-green hover:bg-brand-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-green focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {loading ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Icon size={16} aria-hidden="true" />}
    </button>
  );
}

function ListaEncomiendasRegistradas() {
  const [rows, setRows] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [emittingId, setEmittingId] = useState(null);

  useEffect(() => {
    loadRows();
  }, []);

  async function loadRows() {
    try {
      setLoading(true);
      setError('');
      const data = await getEncomiendas();
      setRows(data.filter((item) => item.estado !== 'PRE_REGISTRADA'));
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'No se pudo cargar la lista de encomiendas.'));
    } finally {
      setLoading(false);
    }
  }

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    const base = query
      ? rows.filter((row) => [
        row.codigo_encomienda,
        row.remitente_nombre,
        row.remitente_numero_documento,
        row.destinatario_nombre,
        row.destinatario_numero_documento,
        row.origen,
        row.destino,
        row.descripcion,
        row.estado,
        statusLabel(row.estado),
      ].filter(Boolean).some((value) => String(value).toLowerCase().includes(query)))
      : rows;
    return sortEncomiendasByRecent(base);
  }, [rows, search]);

  const pageCount = Math.max(1, Math.ceil(filteredRows.length / SECRETARIA_PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pagedRows = filteredRows.slice((currentPage - 1) * SECRETARIA_PAGE_SIZE, currentPage * SECRETARIA_PAGE_SIZE);
  const firstShown = filteredRows.length ? (currentPage - 1) * SECRETARIA_PAGE_SIZE + 1 : 0;
  const lastShown = Math.min(currentPage * SECRETARIA_PAGE_SIZE, filteredRows.length);

  const handleSearch = (event) => {
    setSearch(event.target.value);
    setPage(1);
  };

  const handleEmitir = async (row) => {
    try {
      setEmittingId(row.id);
      setError('');
      setMessage('');
      const receipt = await emitirBoletaDesdeEncomienda({ encomienda_id: row.id, confirmar_pago: true });
      if (!receipt.success) {
        setError('No pudimos confirmar la emisión de la boleta. Revisa el detalle del envío.');
        return;
      }
      await downloadReceiptPdf(receipt, row.id, row.codigo_encomienda);
      setMessage(`${receiptLabel(receipt)} para el envío ${formatShipmentCode(row.codigo_encomienda)}.`);
    } catch (actionError) {
      setError(getApiErrorMessage(actionError, 'No se pudo emitir la boleta.'));
    } finally {
      setEmittingId(null);
    }
  };

  const columns = [
    {
      header: 'Código',
      accessor: 'codigo_encomienda',
      cell: (row) => <span className="font-black text-[#212529]">{formatShipmentCode(row.codigo_encomienda)}</span>,
    },
    {
      header: 'Remitente / Destinatario',
      accessor: 'remitente_nombre',
      cell: (row) => (
        <div className="leading-tight">
          <p className="font-semibold text-[#212529]">{row.remitente_nombre || '-'}</p>
          <p className="mt-0.5 text-xs text-[#6C757D]">
            <span aria-hidden="true">&rarr; </span>{row.destinatario_nombre || '-'}
          </p>
        </div>
      ),
    },
    { header: 'Destino', accessor: 'destino', cell: (row) => <span className="font-medium text-[#212529]">{row.destino || '-'}</span> },
    {
      header: 'Descripción',
      accessor: 'descripcion',
      wrap: true,
      className: 'max-w-[220px]',
      cell: (row) => (
        <p className="line-clamp-2 text-sm text-[#6C757D]" title={row.descripcion || ''}>
          {row.descripcion || '-'}
        </p>
      ),
    },
    { header: 'Estado', accessor: 'estado', cell: (row) => <StatusBadge value={row.estado} /> },
    {
      header: 'Fecha',
      accessor: 'fecha_creacion',
      cell: (row) => {
        const value = row.fecha_creacion || row.created_at;
        return <span className="text-sm text-[#6C757D]">{value ? formatDateTime(value) : '-'}</span>;
      },
    },
    {
      header: 'Acciones',
      accessor: 'acciones',
      align: 'right',
      cell: (row) => (
        <div className="flex flex-nowrap items-center justify-end gap-1.5">
          <SecretariaIconAction icon={Eye} label="Ver detalle" onClick={() => setSelected(row)} />
          <SecretariaIconAction
            icon={ReceiptText}
            label="Emitir boleta"
            loading={emittingId === row.id}
            disabled={row.estado === 'ANULADA' || emittingId === row.id}
            onClick={() => handleEmitir(row)}
          />
        </div>
      ),
    },
  ];

  return (
    <section className="rounded-2xl border border-[#A3CF84]/70 bg-white p-5 shadow-[0_1px_2px_rgba(33,37,41,0.04),0_16px_38px_-18px_rgba(33,37,41,0.22)]">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <label className="block flex-1">
          <span className="mb-1.5 block text-sm font-black text-[#3C5940]">Buscar encomienda registrada</span>
          <input
            className="min-h-11 w-full rounded-md border border-[#A3CF84] bg-white px-3 text-sm font-semibold text-[#212529] outline-none focus:border-[#28A745] focus:ring-2 focus:ring-[#A3CF84]"
            value={search}
            onChange={handleSearch}
            placeholder="Código, DNI, remitente, destinatario, destino o estado"
          />
        </label>
        <Button type="button" variant="secondary" onClick={loadRows} disabled={loading}>
          {loading ? 'Actualizando...' : 'Actualizar'}
        </Button>
      </div>

      {message && <div className="mt-4"><Alert tone="success">{message}</Alert></div>}
      {error && <div className="mt-4"><Alert tone="error">{error}</Alert></div>}

      <div className="mt-5">
        {loading ? (
          <Loader label="Cargando encomiendas..." />
        ) : (
          <>
            <DataTable
              columns={columns}
              data={pagedRows}
              caption="Encomiendas registradas"
              emptyMessage="No hay encomiendas registradas para mostrar."
            />
            <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
              <p className="text-xs font-semibold text-[#6C757D]">
                {filteredRows.length > 0 ? `Mostrando ${firstShown}–${lastShown} de ${filteredRows.length}` : 'Sin resultados'}
              </p>
              <Pagination page={currentPage} pageCount={pageCount} onChange={setPage} label="Paginación de encomiendas" />
            </div>
          </>
        )}
      </div>

      <AnimatePresence>
        {selected && (
          <EncomiendaDetalleModal
            encomienda={selected}
            onClose={() => setSelected(null)}
            actions={
              <>
                <Button variant="secondary" onClick={() => setSelected(null)}>Cerrar</Button>
                <Button
                  onClick={() => handleEmitir(selected)}
                  disabled={selected.estado === 'ANULADA' || emittingId === selected.id}
                >
                  {emittingId === selected.id ? 'Emitiendo...' : 'Emitir boleta'}
                </Button>
              </>
            }
          />
        )}
      </AnimatePresence>
    </section>
  );
}

async function loadDestinations(setLocationOptions) {
  try {
    const destinos = await getDestinos();
    setLocationOptions(destinos.map((destino) => destino.nombre || destino.name).filter(Boolean));
  } catch {
    setLocationOptions(DEFAULT_LOCATION_NAMES);
  }
}

async function handleReniecLookup(role, form, setForm, setErrors, setReniecStatus) {
  const typeField = `${role}_tipo_documento`;
  const documentField = `${role}_numero_documento`;
  const dni = String(form[documentField] || '').trim();

  if (form[typeField] !== 'DNI' || !/^\d{8}$/.test(dni)) {
    return;
  }

  const updatePerson = (client) => {
    setForm((current) => current[typeField] === 'DNI' && current[documentField] === dni ? ({
      ...current,
      [`${role}_nombre`]: client.nombre || current[`${role}_nombre`],
      [`${role}_telefono`]: client.telefono || current[`${role}_telefono`],
      [`${role}_correo`]: client.correo || current[`${role}_correo`],
      [`${role}_direccion`]: client.direccion || current[`${role}_direccion`],
    }) : current);
    setErrors((current) => {
      const next = { ...current };
      delete next[`${role}_nombre`];
      delete next[`${role}_telefono`];
      delete next[`${role}_correo`];
      delete next[`${role}_direccion`];
      return next;
    });
  };

  try {
    setReniecStatus((current) => ({ ...current, [role]: { tone: 'info', message: 'Buscando cliente...' } }));
    try {
      const localClient = normalizeLocalClient(await getClienteByDni(dni));
      if (localClient.nombre || localClient.telefono || localClient.correo || localClient.direccion) {
        updatePerson(localClient);
        setReniecStatus((current) => ({ ...current, [role]: { tone: 'success', message: 'Encontramos los datos del cliente. Revísalos antes de continuar.' } }));
        return;
      }
    } catch (clientError) {
      if (clientError?.response?.status !== 404) throw clientError;
    }

    setReniecStatus((current) => ({ ...current, [role]: { tone: 'info', message: 'Consultando RENIEC...' } }));
    const data = await consultarDni(dni);
    const nombre = extractNombreFromReniecResponse(data);
    if (!nombre) {
      setReniecStatus((current) => ({ ...current, [role]: { tone: 'error', message: 'No encontramos ese DNI. Revisa el número o escribe el nombre.' } }));
      return;
    }
    updatePerson({ nombre });
    setReniecStatus((current) => ({ ...current, [role]: { tone: 'success', message: 'Nombre autocompletado.' } }));
  } catch {
    setReniecStatus((current) => ({ ...current, [role]: { tone: 'error', message: 'RENIEC no respondió. Verifica el DNI e inténtalo de nuevo.' } }));
  }
}

function mapShipmentToPublicForm(shipment) {
  return {
    ...emptyPublicShipmentForm,
    remitente_tipo_documento: shipment.remitente_tipo_documento || 'DNI',
    remitente_numero_documento: shipment.remitente_numero_documento || '',
    remitente_nombre: shipment.remitente_nombre || '',
    remitente_direccion: shipment.remitente_direccion || '',
    remitente_telefono: shipment.remitente_telefono || '',
    destinatario_tipo_documento: shipment.destinatario_tipo_documento || 'DNI',
    destinatario_numero_documento: shipment.destinatario_numero_documento || '',
    destinatario_nombre: shipment.destinatario_nombre || '',
    destinatario_direccion: shipment.destinatario_direccion || '',
    destinatario_telefono: shipment.destinatario_telefono || '',
    origen: shipment.origen || '',
    destino: shipment.destino || '',
    descripcion: shipment.descripcion || '',
    tipo_contenido: shipment.tipo_contenido || '',
    peso_kg: shipment.peso_kg || '',
    largo_cm: shipment.tipo_contenido === 'DOCUMENTOS' ? '' : shipment.largo_cm || '',
    ancho_cm: shipment.tipo_contenido === 'DOCUMENTOS' ? '' : shipment.ancho_cm || '',
    alto_cm: shipment.tipo_contenido === 'DOCUMENTOS' ? '' : shipment.alto_cm || '',
    fragilidad: normalizeFragilityForForm(shipment.fragilidad),
    orientacion_base: shipment.orientacion_base || '',
  };
}

function normalizeFragilityForForm(value) {
  const fragility = String(value || '').trim().toUpperCase();
  return ['BAJA', 'MEDIA', 'ALTA'].includes(fragility) ? fragility : 'BAJA';
}

async function downloadReceiptPdf(receipt, shipmentId, shipmentCode) {
  const formattedCode = formatShipmentCode(receipt?.codigo_encomienda || shipmentCode || shipmentId);
  if (receipt?.pdf_url) {
    const pdf = await descargarPdfMock(receipt.pdf_url, receipt.serie, receipt.numero);
    downloadBlob(pdf, `boleta_${receipt.serie}_${receipt.numero}_${formattedCode}.pdf`);
    return;
  }
  const pdf = await generarPdfBetaDesdeEncomienda({ encomienda_id: shipmentId, confirmar_pago: true });
  downloadBlob(pdf, `boleta_${formattedCode}.pdf`);
}

function DetailLine({ label, value }) {
  return (
    <div className="rounded-md bg-white p-3 shadow-sm">
      <p className="text-xs font-black uppercase text-[#6C757D]">{label}</p>
      <p className="mt-1 break-words text-sm font-bold text-[#212529]">{value || '-'}</p>
    </div>
  );
}

export default SecretariaDashboard;
