import { getApiErrorMessage } from '../../services/apiClient.js';

// Solo mostramos los mensajes preparados para el cliente, no los errores internos del SDK.
export class PaymentMessage extends Error {}

export async function readPaymentResponse(response, fallback) {
  let data;
  try {
    data = JSON.parse(await response.text());
  } catch {
    throw new PaymentMessage(fallback);
  }
  if (!response.ok) {
    throw new PaymentMessage(getApiErrorMessage({ response: { status: response.status, data } }, fallback));
  }
  return response.headers?.get('X-Payment-Simulated') === 'true' ? { ...data, simulated: true } : data;
}

export function paymentStatus(data) {
  const status = data?.payment_status || data?.status || data?.response?.status || data?.data?.status;
  if (['pending', 'in_process', 'authorized'].includes(status)) return 'pending';
  if (status === 'approved' || status === 'rejected') return status;
  throw new PaymentMessage('No pudimos confirmar el pago. Revisa tus movimientos antes de volver a pagar.');
}

export function registrationFailure(payment, code) {
  if (payment?.simulated) return 'No pudimos confirmar el registro con el pago de prueba. No hubo cobro. Revisa el estado del envío.';
  const proof = code ? `tu comprobante y el código ${code}` : 'tu comprobante';
  return `Pago aprobado. No pudimos confirmar el registro del envío. No vuelvas a pagar. Muestra ${proof} en la agencia.`;
}

export function paymentMessage(error) {
  return error instanceof PaymentMessage
    ? error.message
    : 'No pudimos confirmar el pago. Revisa tus movimientos antes de volver a pagar.';
}
