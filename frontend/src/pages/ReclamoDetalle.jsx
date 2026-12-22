import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronDown, History, Paperclip, PencilLine, UserRound } from 'lucide-react';
import { hasRole } from '../auth/accessControl.js';
import Alert from '../components/common/Alert.jsx';
import Button from '../components/common/Button.jsx';
import Card from '../components/common/Card.jsx';
import Input from '../components/common/Input.jsx';
import Loader from '../components/common/Loader.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getApiErrorMessage } from '../services/apiClient.js';
import {
  createClaimEvent,
  downloadClaimAttachment,
  getClaim,
  saveClaimResolution,
  uploadClaimAttachment,
  verifyClaimPayment,
} from '../services/reclamosService.js';

const STATUS_LABELS = {
  RECIBIDO: 'Recibido', EN_REVISION: 'En revisión', ESPERANDO_INFORMACION: 'Esperando información',
  INVESTIGANDO: 'Investigando', PROPUESTA_ENVIADA: 'Solución propuesta',
  PAGO_POR_VERIFICAR: 'Pago por verificar', RESUELTO: 'Resuelto', NO_PROCEDE: 'No procede', CERRADO: 'Cerrado',
};
const NEXT_STATUSES = {
  RECIBIDO: ['EN_REVISION', 'CERRADO'],
  EN_REVISION: ['ESPERANDO_INFORMACION', 'INVESTIGANDO', 'NO_PROCEDE', 'CERRADO'],
  ESPERANDO_INFORMACION: ['EN_REVISION', 'INVESTIGANDO', 'CERRADO'],
  INVESTIGANDO: ['ESPERANDO_INFORMACION', 'NO_PROCEDE', 'CERRADO'],
  PROPUESTA_ENVIADA: ['EN_REVISION', 'CERRADO'],
  RESUELTO: ['CERRADO', 'INVESTIGANDO'],
  NO_PROCEDE: ['CERRADO', 'EN_REVISION'],
};
const HISTORY_STATUS_STYLES = {
  RECIBIDO: 'border-l-sky-500 bg-sky-50/70',
  EN_REVISION: 'border-l-amber-500 bg-amber-50/70',
  ESPERANDO_INFORMACION: 'border-l-orange-500 bg-orange-50/70',
  INVESTIGANDO: 'border-l-violet-500 bg-violet-50/70',
  PROPUESTA_ENVIADA: 'border-l-indigo-500 bg-indigo-50/70',
  PAGO_POR_VERIFICAR: 'border-l-orange-500 bg-orange-50/70',
  RESUELTO: 'border-l-emerald-500 bg-emerald-50/70',
  NO_PROCEDE: 'border-l-rose-500 bg-rose-50/70',
  CERRADO: 'border-l-slate-500 bg-slate-100',
};
function CaseSection({ icon: Icon, title, count, children }) {
  return (
    <details className="group rounded-xl border border-gray-200 bg-white">
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold text-brand-dark hover:bg-brand-surface focus-visible:outline-brand-dark">
        <Icon size={17} aria-hidden="true" />
        {title}
        {count != null && <span className="rounded-full bg-brand-lime/30 px-2 text-xs">{count}</span>}
        <ChevronDown size={17} className="ml-auto group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="border-t border-gray-100 p-4">{children}</div>
    </details>
  );
}

function ReclamoDetalle({ agencyIdOverride, modal = false, onUpdated }) {
  const { claimId, agencyId: routeAgencyId } = useParams();
  const agencyId = routeAgencyId || agencyIdOverride;
  const { user } = useAuth();
  const isGlobalAdmin = hasRole(user, ['ADMIN_GENERAL']);
  const canResolve = isGlobalAdmin || hasRole(user, ['AGENCY_ADMIN']);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [note, setNote] = useState('');
  const [nextStatus, setNextStatus] = useState('');
  const [customerVisible, setCustomerVisible] = useState(false);
  const [resolution, setResolution] = useState({ resolution_type: 'NO_MONETARIA', resolution_text: '', amount: '', payment_method: '', payment_reference: '' });
  const [proof, setProof] = useState(null);
  const [verificationNote, setVerificationNote] = useState('');

  const loadDetail = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      setDetail(await getClaim(claimId, agencyId));
    } catch (loadError) {
      setError(getApiErrorMessage(loadError, 'No se pudo cargar el reclamo.'));
    } finally {
      setLoading(false);
    }
  }, [claimId, agencyId]);

  useEffect(() => { void loadDetail(); }, [loadDetail]);

  async function addNote(event) {
    event.preventDefault();
    if (!note.trim()) return;
    try {
      setBusy(true);
      await createClaimEvent(claimId, agencyId, { event_type: nextStatus ? 'INVESTIGACION' : 'NOTA', note: note.trim(), visible_to_customer: customerVisible, to_status: nextStatus || null });
      setNote('');
      setNextStatus('');
      setCustomerVisible(false);
      setMessage('Actividad añadida al historial.');
      onUpdated?.();
      await loadDetail();
    } catch (saveError) {
      setError(getApiErrorMessage(saveError, 'No se pudo guardar la actualización.'));
    } finally {
      setBusy(false);
    }
  }

  async function submitResolution(event) {
    event.preventDefault();
    if (!canResolve) return;
    try {
      setBusy(true);
      setError('');
      let proofAttachmentId;
      if (resolution.resolution_type === 'MONETARIA') {
        if (!proof) throw new Error('Adjunta la imagen del comprobante antes de registrar el pago.');
        const attachment = await uploadClaimAttachment(claimId, agencyId, proof, 'COMPROBANTE_PAGO', true);
        proofAttachmentId = attachment.id;
      }
      await saveClaimResolution(claimId, agencyId, {
        resolution_type: resolution.resolution_type,
        resolution_text: resolution.resolution_text.trim(),
        ...(resolution.resolution_type === 'MONETARIA' ? {
          amount: Number(resolution.amount), currency: 'PEN', payment_method: resolution.payment_method,
          payment_reference: resolution.payment_reference || null, payment_proof_attachment_id: proofAttachmentId,
        } : {}),
      });
      setProof(null);
      setMessage(resolution.resolution_type === 'MONETARIA' ? 'Solución registrada. El administrador debe verificar el comprobante para cerrar el caso.' : 'Solución no monetaria registrada y reclamo resuelto.');
      await loadDetail();
    } catch (resolutionError) {
      setError(getApiErrorMessage(resolutionError, 'No se pudo registrar la solución.'));
    } finally {
      setBusy(false);
    }
  }

  async function handlePaymentVerification(verified) {
    if (!verified && !verificationNote.trim()) {
      setError('Indica por qué se observa el comprobante.');
      return;
    }
    try {
      setBusy(true);
      await verifyClaimPayment(claimId, agencyId, { verified, note: verificationNote.trim() });
      setVerificationNote('');
      setMessage(verified ? 'Comprobante verificado. Caso resuelto.' : 'Comprobante observado; caso devuelto a investigación.');
      await loadDetail();
    } catch (verifyError) {
      setError(getApiErrorMessage(verifyError, 'No se pudo verificar el pago.'));
    } finally {
      setBusy(false);
    }
  }

  async function openAttachment(attachment) {
    try {
      const blob = await downloadClaimAttachment(claimId, agencyId, attachment.id);
      const url = URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener,noreferrer');
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (downloadError) {
      setError(getApiErrorMessage(downloadError, 'No se pudo abrir la evidencia.'));
    }
  }

  if (!agencyId) return <Navigate to="/login" replace />;
  if (loading) return <Loader label="Cargando reclamo…" />;
  const backPath = hasRole(user, ['SECRETARIA'])
    ? '/secretaria/reclamos'
    : `/admin/agencias/${agencyId}/reclamos`;
  const back = <Link to={backPath} replace className="inline-flex items-center gap-2 py-1 text-sm font-bold text-brand-dark hover:underline"><ArrowLeft size={16} />Volver a reclamos</Link>;
  if (!detail) return <>{!modal && back}<Alert tone="error">{error || 'Reclamo no encontrado.'}</Alert></>;
  const { claim, events, attachments, shipment } = detail;
  const category = { DANO: 'Daño', PERDIDA: 'Pérdida', FALTANTE: 'Faltante', RETRASO: 'Retraso', ENTREGA: 'Entrega', COBRO: 'Cobro', ATENCION: 'Atención', OTRO: 'Otro' }[claim.category] || claim.category;
  const nextOptions = (NEXT_STATUSES[claim.status] || []).filter((status) => (
    canResolve || !['NO_PROCEDE', 'CERRADO', 'RESUELTO', 'PAGO_POR_VERIFICAR', 'PROPUESTA_ENVIADA'].includes(status)
  ));

  return (
    <div className="mx-auto max-w-4xl space-y-3 [overflow-wrap:anywhere]">
      {!modal && back}
      {error && <Alert tone="error">{error}</Alert>}{message && <Alert tone="success">{message}</Alert>}
      <section className={modal ? 'pb-1' : 'rounded-2xl bg-white p-5 shadow-sm'}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold tracking-wide text-brand-gray">{claim.case_code}</p>
            <h3 className="text-xl font-black">{category}</h3>
          </div>
          <StatusBadge value={claim.status} />
        </div>
        <div className="my-3 grid gap-3 rounded-xl bg-brand-surface p-3 text-sm sm:grid-cols-2">
          <div><p className="text-xs text-brand-gray">Solicitante</p><strong>{claim.claimant_name}</strong></div>
          <div><p className="text-xs text-brand-gray">Encomienda · {shipment.shipment_code}</p><strong>{shipment.origin} → {shipment.destination}</strong></div>
        </div>
        <div className="grid gap-3 text-sm leading-5">
          <div>
            <h3 className="font-black">Solicitud</h3>
            <p className="whitespace-pre-wrap">{claim.description}</p>
            {claim.requested_solution && <p><strong>Solicita:</strong> {claim.requested_solution}</p>}
          </div>
          {claim.resolution_text && <div className="rounded-xl border-l-4 border-brand-green bg-brand-lime/15 px-4 py-3 text-brand-dark">
            <h3 className="font-black">Solución</h3>
            <p className="whitespace-pre-wrap">{claim.resolution_text}</p>
            {claim.resolution_type === 'MONETARIA' && <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-brand-dark/10 pt-2">
              <span>{claim.payment_method || 'Pago'}{claim.payment_reference && ` · Ref. ${claim.payment_reference}`}</span>
              <strong className="text-base tabular-nums">S/ {claim.resolution_amount?.toFixed(2)}</strong>
            </div>}
          </div>}
        </div>
      </section>
      <CaseSection icon={UserRound} title="Contacto y responsables">
          <p className="text-sm">{claim.claimant_role === 'REMITENTE' ? 'Remitente' : 'Destinatario'} · {claim.contact_phone || claim.contact_email || 'Sin contacto'} · Canal: {claim.source}</p>
          {(claim.resolution_recorded_by_name || claim.resolved_by_name || claim.payment_verified_by_name) && <div className="mt-3 grid gap-1 text-xs text-brand-gray"><p>Solución ingresada por: <strong className="text-brand-dark">{claim.resolution_recorded_by_name || '—'}</strong></p><p>Resolución confirmada por: <strong className="text-brand-dark">{claim.resolved_by_name || '—'}</strong></p>{claim.payment_verified_by_name && <p>Pago verificado por: <strong className="text-brand-dark">{claim.payment_verified_by_name}</strong></p>}</div>}
      </CaseSection>
      <CaseSection icon={History} title="Historial de atención" count={events.length}>
        {!events.length && <p className="text-sm">Todavía no hay actualizaciones.</p>}
        <ol className="space-y-2">{[...events].sort((a,b) => Date.parse(b.created_at) - Date.parse(a.created_at)).map((event) => {
          const eventStatus = event.to_status || event.event_type;
          const style = HISTORY_STATUS_STYLES[eventStatus] || 'border-l-brand-green bg-brand-surface';
          const label = STATUS_LABELS[eventStatus] || eventStatus;
          return <li key={event.id} className={`rounded-lg border-l-2 p-3 ${style}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1"><span className="inline-flex rounded-full bg-white/80 px-2.5 py-1 text-xs font-black text-brand-dark ring-1 ring-black/5">{label}</span><p className="mt-2 whitespace-pre-wrap text-sm leading-5 text-brand-dark">{event.note}</p><p className="mt-2 text-xs text-brand-gray">Responsable: {event.actor_name || 'Sistema'} · {new Date(event.created_at).toLocaleString('es-PE')}</p></div>
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${event.visible_to_customer ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}>{event.visible_to_customer ? 'Visible al cliente' : 'Interno'}</span>
            </div>
          </li>;
        })}</ol>
      </CaseSection>
      {attachments.length > 0 && <CaseSection icon={Paperclip} title="Evidencias" count={attachments.length}>
        {attachments.length ? <ul className="mt-3 space-y-2">{attachments.map((attachment) => <li key={attachment.id} className="flex items-center justify-between gap-3 rounded-lg bg-brand-surface p-3 text-sm"><span>{attachment.file_name} · {attachment.attachment_kind} · {Math.ceil(attachment.file_size / 1024)} KB</span><button type="button" className="font-bold text-brand-green underline" onClick={() => void openAttachment(attachment)}>Abrir</button></li>)}</ul> : <p className="mt-2 text-sm text-brand-gray">Aún no se adjuntaron imágenes.</p>}
      </CaseSection>}
      <CaseSection icon={PencilLine} title="Añadir actualización">
        <form className="grid gap-3" onSubmit={addNote}>
          <textarea aria-label="Actualización" className="min-w-0 rounded-xl border p-3" rows={2} value={note} onChange={(event) => setNote(event.target.value)} required placeholder="Describe qué hiciste o qué acordaste con el cliente." />
          <div className="flex flex-wrap items-center gap-3">
            <select aria-label="Nuevo estado" className="min-h-10 max-w-full rounded-xl border px-3" value={nextStatus} onChange={(event) => setNextStatus(event.target.value)}>
              <option value="">Sin cambiar estado</option>
              {nextOptions.map((status) => <option key={status} value={status}>{STATUS_LABELS[status]}</option>)}
            </select>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={customerVisible} onChange={(event) => setCustomerVisible(event.target.checked)} />Visible para el cliente</label>
            <Button type="submit" disabled={busy || !note.trim()}>Guardar actualización</Button>
          </div>
        </form>
      </CaseSection>
      {canResolve && !['RESUELTO', 'NO_PROCEDE', 'CERRADO', 'PAGO_POR_VERIFICAR'].includes(claim.status) && <Card>
        <h3 className="text-lg font-black">Registrar solución</h3>
        <p className="mt-1 text-sm text-brand-gray">Si devuelves dinero o pagas una compensación, el administrador debe verificar el comprobante antes de cerrar el caso.</p>
        <form className="mt-4 grid gap-4" onSubmit={submitResolution}>
          <fieldset className="grid gap-3 sm:grid-cols-2"><legend className="mb-2 text-sm font-bold">Tipo de solución</legend>
            {[['NO_MONETARIA', 'Solución no monetaria', 'Reposición, reparación u otra medida.'], ['MONETARIA', 'Devolución o compensación', 'Requiere comprobante y verificación.']].map(([value, label, description]) => <label key={value} className={`flex cursor-pointer gap-3 rounded-xl border p-4 ${resolution.resolution_type === value ? 'border-brand-green bg-brand-lime/10 ring-2 ring-brand-green/20' : 'border-gray-200'}`}><input type="radio" name="resolution_type" value={value} checked={resolution.resolution_type === value} onChange={(event) => setResolution({ ...resolution, resolution_type: event.target.value })} className="mt-1 accent-green-700" /><span><strong className="block text-sm">{label}</strong><span className="mt-1 block text-xs font-normal text-brand-gray">{description}</span></span></label>)}
          </fieldset>
          <label className="grid gap-1.5 text-sm font-semibold">Descripción de la solución<textarea className="rounded-xl border border-gray-200 p-3 font-normal" rows={3} minLength={10} maxLength={4000} value={resolution.resolution_text} onChange={(event) => setResolution({ ...resolution, resolution_text: event.target.value })} required placeholder="Describe qué acordaste con el cliente." /></label>
          {resolution.resolution_type === 'MONETARIA' && <div className="grid gap-4 rounded-xl bg-brand-surface p-4 md:grid-cols-2">
            <Input label="Monto a devolver o compensar (S/)" type="number" min="0.01" step="0.01" value={resolution.amount} onChange={(event) => setResolution({ ...resolution, amount: event.target.value })} required />
            <label className="grid gap-1.5 text-sm font-semibold">Medio de pago<select className="min-h-11 rounded-xl border border-gray-200 bg-white px-3" value={resolution.payment_method} onChange={(event) => setResolution({ ...resolution, payment_method: event.target.value })} required><option value="">Selecciona un medio</option>{['TRANSFERENCIA', 'YAPE', 'PLIN', 'EFECTIVO', 'OTRO'].map((method) => <option key={method} value={method}>{method}</option>)}</select></label>
            <Input label="Referencia de pago (opcional)" value={resolution.payment_reference} onChange={(event) => setResolution({ ...resolution, payment_reference: event.target.value })} />
            <label className="grid gap-1.5 text-sm font-semibold">Comprobante de pago<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setProof(event.target.files?.[0] || null)} required className="rounded-xl border border-gray-200 bg-white p-2.5 text-sm font-normal" /><span className="text-xs font-normal text-brand-gray">Imagen JPG, PNG o WebP; máximo 5 MB.</span></label>
          </div>}
          <div><Button type="submit" disabled={busy}>{busy ? 'Guardando…' : 'Registrar solución'}</Button></div>
        </form>
      </Card>}
      {canResolve && claim.status === 'PAGO_POR_VERIFICAR' && <Card><h3 className="text-lg font-black">Verificación del pago</h3><p className="mt-2 text-sm text-brand-gray">La solución es de S/ {claim.resolution_amount?.toFixed(2)} por {claim.payment_method}. Revisa la evidencia adjunta y deja constancia de tu revisión.</p><label className="mt-4 grid gap-1.5 text-sm font-semibold">Nota de verificación<textarea className="rounded-xl border border-gray-200 p-3 font-normal" rows={3} value={verificationNote} onChange={(event) => setVerificationNote(event.target.value)} placeholder="Observaciones de la revisión" /></label><div className="mt-4 flex flex-wrap gap-3"><Button disabled={busy} onClick={() => void handlePaymentVerification(true)}>Verificar pago y resolver</Button><Button variant="secondary" disabled={busy || !verificationNote.trim()} onClick={() => void handlePaymentVerification(false)}>Observar comprobante</Button></div></Card>}
    </div>
  );
}

export default ReclamoDetalle;
