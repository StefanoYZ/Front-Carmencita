import Badge from './Badge.jsx';
import DeliveredIcon from './DeliveredIcon.jsx';
import { statusLabel } from '../../utils/statusLabel.js';

/**
 * Insignia de estado reutilizable. Mapea el estado del sistema a un color
 * semantico y muestra texto + punto (no depende solo del color).
 */
const TONE_BY_STATE = {
  // Encomiendas
  PRE_REGISTRADA: 'gray',
  REGISTRADA: 'gray',
  COTIZADA: 'gray',
  PENDIENTE: 'gray',
  PAGO_CONFIRMADO: 'green',
  BOLETA_EMITIDA: 'green',
  EN_ALMACEN: 'amber',
  EN_CARGA: 'amber',
  EN_TRANSITO: 'amber',
  EN_DESTINO: 'green',
  EN_RUTA: 'amber',
  ENTREGADA: 'green',
  ANULADA: 'red',
  RECIBIDO: 'gray',
  EN_REVISION: 'amber',
  ESPERANDO_INFORMACION: 'amber',
  INVESTIGANDO: 'amber',
  PROPUESTA_ENVIADA: 'green',
  PAGO_POR_VERIFICAR: 'amber',
  RESUELTO: 'green',
  NO_PROCEDE: 'red',
  CERRADO: 'gray',
  // Estado activo/inactivo (destinos, usuarios)
  ACTIVO: 'green',
  INACTIVO: 'gray',
};

export default function StatusBadge({ value, fallback = 'Sin estado', tone }) {
  const key = String(value || '').trim().toUpperCase();
  const label = key ? statusLabel(key) : fallback;
  const delivered = key === 'ENTREGADA';
  return (
    <Badge tone={tone ?? TONE_BY_STATE[key] ?? 'gray'} dot={!delivered}>
      {delivered && <DeliveredIcon size={15} />}
      {label}
    </Badge>
  );
}
