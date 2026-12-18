import axios from 'axios';
import { API_CONFIG } from '../config/api.config.js';
import { getStoredAuthToken } from '../auth/session.js';

export const apiBaseURL = API_CONFIG.baseURL.replace(/\/$/, '');

export function getBackendBaseURL() {
  return apiBaseURL.replace(/\/api\/v1$/, '');
}

export function getApiErrorMessage(error, fallback = 'No pudimos completar la operación.') {
  if (!error?.response) {
    const message = error?.message || '';
    if (error?.code === 'ECONNABORTED' || message.toLowerCase().includes('timeout')) {
      return 'La solicitud tardó demasiado. Vuelve a intentarlo en un momento.';
    }
    return 'No pudimos conectar con el servicio. Revisa tu conexión e inténtalo de nuevo.';
  }

  const status = error.response.status;
  const payload = error.response.data;
  if (status >= 500) return fallback;
  const raw = payload?.detail || payload?.message || payload?.mensaje;
  // FastAPI incluye el valor recibido y detalles internos junto al mensaje de validación.
  const messages = Array.isArray(raw)
    ? raw.filter((item) => item?.type === 'value_error').map((item) => item.msg)
    : [raw];
  const detail = [...new Set(messages
    .filter((msg) => typeof msg === 'string' && !/^\s*(?:<|Not Found$|Internal Server Error$)/i.test(msg))
    .map((msg) => msg.replace(/^Value error,\s*/i, '').trim()))].join(' ');

  if (status === 404) {
    return detail || 'No encontramos lo que buscas. Revisa los datos ingresados.';
  }

  if (status === 422) {
    return detail || 'Revisa los datos del formulario antes de continuar.';
  }

  return detail || fallback;
}

const apiClient = axios.create({
  baseURL: apiBaseURL,
  timeout: API_CONFIG.timeout,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = getStoredAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const headers = error?.config?.headers;
    const authorization = headers?.Authorization || headers?.authorization || headers?.get?.('Authorization');
    const requestUrl = String(error?.config?.url || '');
    const isLoginRequest = /(?:^|\/)auth\/login(?:[?#]|$)/.test(requestUrl);
    if (error?.response?.status === 401 && /^Bearer\s+\S+/i.test(String(authorization || '')) && !isLoginRequest) {
      window.dispatchEvent(new CustomEvent('carmencita:auth-expired'));
    }
    return Promise.reject(error);
  },
);

export default apiClient;
