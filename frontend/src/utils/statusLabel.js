const labels = {
  PRE_REGISTRADA: 'Pre-registro',
  EN_TRANSITO: 'En tránsito',
  EN_ALMACEN: 'En almacén',
  EN_REVISION: 'En revisión',
  ESPERANDO_INFORMACION: 'Esperando información',
  PROPUESTA_ENVIADA: 'Solución propuesta',
};

export function statusLabel(value) {
  const key = String(value || '').trim().toUpperCase();
  if (!key) return 'Sin estado';
  return labels[key] ?? key[0] + key.slice(1).replaceAll('_', ' ').toLowerCase();
}
