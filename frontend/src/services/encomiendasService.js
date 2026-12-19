import apiClient from './apiClient.js';

export async function createEncomienda(payload, agencyId) {
  const response = await apiClient.post(agencyId ? `/agencias/${agencyId}/encomiendas` : '/encomiendas', payload);
  return response.data;
}

export async function crearPreRegistro(payload) {
  const response = await apiClient.post('/encomiendas/pre-registro', payload);
  return response.data;
}

export async function updateEncomienda(id, payload) {
  const response = await apiClient.put(`/encomiendas/${id}`, payload);
  return response.data;
}

export async function deleteEncomienda(id) {
  const response = await apiClient.delete(`/encomiendas/${id}`);
  return response.data;
}

export async function eliminarPreRegistroVencido(id) {
  const response = await apiClient.delete(`/encomiendas/${id}/pre-registro-vencido`);
  return response.data;
}

export async function getEncomiendas({ paraEntrega = false } = {}) {
  const response = await apiClient.get(paraEntrega ? '/encomiendas/entregables' : '/encomiendas');
  return response.data;
}

export async function getEncomiendaById(id) {
  const response = await apiClient.get(`/encomiendas/${id}`);
  return response.data;
}

export async function getEncomiendaByCodigo(codigo) {
  const response = await apiClient.get(`/encomiendas/interno/codigo/${encodeURIComponent(codigo)}`);
  return response.data;
}

export async function getPublicShipmentStatus(codigo) {
  const response = await apiClient.get(`/encomiendas/codigo/${encodeURIComponent(codigo)}`);
  return response.data;
}

export async function confirmarPreRegistro(id, orientacionBase = null) {
  const body = orientacionBase ? { orientacion_base: orientacionBase } : undefined;
  const response = await apiClient.post(`/encomiendas/${id}/confirmar-registro`, body);
  return response.data;
}

export async function entregarEncomienda(id, payload) {
  const response = await apiClient.post(`/encomiendas/${id}/entregar`, payload);
  return response.data;
}

export async function getEtiquetaPdf(id) {
  const response = await apiClient.get(`/encomiendas/${id}/etiqueta/pdf`, {
    responseType: 'blob',
  });
  return response.data;
}

export async function confirmarRegistroPublico(id, orientation, registrationToken, documentToken) {
  const response = await apiClient.post(`/encomiendas/${id}/confirmar-publico`,
    orientation ? { orientacion_base: orientation } : undefined, {
      headers: { 'X-Registration-Token': registrationToken, 'X-Document-Token': documentToken },
    });
  return response.data;
}

export async function getDocumentoPublico(id, tipo, token) {
  try {
    const response = await apiClient.post(`/encomiendas/${id}/documentos/${tipo}/pdf`, null, {
      headers: { 'X-Document-Token': token },
      responseType: 'blob',
    });
    return response.data;
  } catch (error) {
    const data = error.response?.data;
    if (data instanceof Blob && data.type.includes('json')) {
      error.response.data = await data.text().then(JSON.parse).catch(() => ({}));
    }
    throw error;
  }
}

export async function exportarReporteEncomiendas(formato, filtros = {}) {
  const extension = formato === 'excel' ? 'xlsx' : 'pdf';
  const response = await apiClient.get(`/encomiendas/reportes/operativo.${extension}`, {
    params: {
      fecha: filtros.fecha || undefined,
      estado: filtros.estado || undefined,
      texto: filtros.texto?.trim() || undefined,
    },
    responseType: 'blob',
  });
  return response.data;
}

export const crearEncomienda = createEncomienda;
export const buscarPorCodigo = getEncomiendaByCodigo;

export const encomiendasService = {
  crearPreRegistro,
  crearEncomienda,
  buscarPorCodigo,
  createEncomienda,
  updateEncomienda,
  deleteEncomienda,
  eliminarPreRegistroVencido,
  getEncomiendas,
  getEncomiendaById,
  getEncomiendaByCodigo,
  confirmarPreRegistro,
  entregarEncomienda,
  getEtiquetaPdf,
  exportarReporteEncomiendas,
};
