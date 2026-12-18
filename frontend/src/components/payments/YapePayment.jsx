import React, { useId, useState } from 'react';
import { apiBaseURL } from '../../services/apiClient.js';
import { sanitizeDigits } from '../../utils/shipmentValidation.js';

import { paymentMessage, paymentStatus, readPaymentResponse } from './paymentResponse.js';

function validateYapePhone(value) {
  const phone = String(value || '').trim();
  if (!phone) return 'El celular asociado a Yape es obligatorio.';
  if (!/^\d+$/.test(phone)) return 'El celular solo debe contener números.';
  if (phone.length !== 9) return 'El celular asociado a Yape debe tener 9 dígitos.';
  return '';
}

export default function YapePayment({
  amount = 100,
  email = 'test@test.com',
  encomiendaId = null,
  usuario = '',
  onApproved,
  onPending,
  onRejected,
  onError,
}) {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [message, setMessage] = useState('');
  const phoneError = phoneNumber ? validateYapePhone(phoneNumber) : '';
  const fieldId = useId();

  const loadMercadoPagoSDK = () => {
    return new Promise((resolve, reject) => {
      if (window.MercadoPago) {
        resolve();
        return;
      }

      const existingScript = document.querySelector('script[src="https://sdk.mercadopago.com/js/v2"]');
      if (existingScript) {
        existingScript.onload = resolve;
        existingScript.onerror = reject;
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://sdk.mercadopago.com/js/v2';
      script.onload = resolve;
      script.onerror = reject;
      document.body.appendChild(script);
    });
  };

  const handleYapePayment = async () => {
    try {
      setLoading(true);
      setResultado(null);
      setMessage('');

      const nextPhoneError = validateYapePhone(phoneNumber);
      if (nextPhoneError) {
        setResultado('error');
        setMessage(nextPhoneError);
        return;
      }

      await loadMercadoPagoSDK();
      const keyResponse = await fetch(`${apiBaseURL}/payments/public-key`);
      const keyData = await readPaymentResponse(keyResponse, 'No pudimos iniciar el pago. Elige otro medio o inténtalo más tarde.');
      const mp = new window.MercadoPago(keyData.publicKey, { locale: 'es-PE' });
      const yape = mp.yape({ otp, phoneNumber });
      const yapeToken = await yape.create();

      const response = await fetch(`${apiBaseURL}/yape/process-payment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token: yapeToken.id,
          amount: Number(amount),
          email,
          phone_number: phoneNumber,
          otp,
          ...(usuario ? { usuario } : {}),
          ...(encomiendaId ? { encomienda_id: Number(encomiendaId) } : {}),
        }),
      });

      const data = await readPaymentResponse(response, 'No pudimos confirmar el pago. Revisa tus movimientos en Yape antes de volver a pagar.');

      const status = paymentStatus(data);

      if (status === 'approved') {
        setResultado('approved');
        setMessage(data.simulated ? 'Pago de prueba aprobado. No hubo cobro.' : 'Pago con Yape aprobado.');
        onApproved?.(data);
      } else if (status === 'pending') {
        setResultado('pending');
        setMessage(data.simulated ? 'Pago de prueba pendiente. No hubo cobro.' : 'Pago con Yape pendiente. Espera la confirmación antes de volver a pagar.');
        onPending?.(data);
      } else {
        setResultado('rejected');
        setMessage(data.simulated ? 'Pago de prueba rechazado. Revisa los datos de prueba.' : 'Pago con Yape rechazado. Revisa el celular y el código de aprobación.');
        onRejected?.(data);
      }
    } catch (error) {
      setResultado('error');
      setMessage(paymentMessage(error));
      onError?.(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[328px] rounded-md bg-white">
      <h2 className="mb-4 text-xl font-black text-brand-dark">Pagar con Yape</h2>

      <label htmlFor={`${fieldId}-phone`} className="mb-2 block text-sm font-bold text-brand-black">Celular asociado a Yape</label>
      <input
        id={`${fieldId}-phone`}
        aria-invalid={Boolean(phoneError)}
        aria-describedby={`${fieldId}-phone-error`}
        type="text"
        value={phoneNumber}
        onChange={(event) => setPhoneNumber(sanitizeDigits(event.target.value, 9))}
        placeholder="Ejemplo: 987654321"
        inputMode="numeric"
        maxLength={9}
        className={`min-h-11 w-full rounded-md border px-3 py-2 text-sm text-brand-black outline-none transition hover:border-brand-lime focus:border-brand-green focus:ring-2 focus:ring-brand-lime/50 ${
          phoneError ? 'border-red-300 bg-red-50/40' : 'border-gray-200'
        }`}
      />
      <p id={`${fieldId}-phone-error`} className={`mb-4 mt-1 min-h-4 text-xs font-semibold ${phoneError ? 'text-red-600' : 'text-transparent'}`}>
        {phoneError || ''}
      </p>

      <label htmlFor={`${fieldId}-otp`} className="mb-2 block text-sm font-bold text-brand-black">Código de aprobación</label>
      <input
        id={`${fieldId}-otp`}
        aria-describedby={`${fieldId}-otp-hint`}
        type="text"
        value={otp}
        onChange={(event) => setOtp(sanitizeDigits(event.target.value, 6))}
        placeholder="Ejemplo: 123456"
        inputMode="numeric"
        maxLength={6}
        className="mb-4 min-h-11 w-full rounded-md border border-gray-200 px-3 py-2 text-sm text-brand-black outline-none transition hover:border-brand-lime focus:border-brand-green focus:ring-2 focus:ring-brand-lime/50"
      />

      <p id={`${fieldId}-otp-hint`} className="mb-4 text-sm leading-6 text-brand-gray">
        Genera el código de aprobación en Yape e ingresa aquí los 6 dígitos.
      </p>

      <button
        type="button"
        onClick={handleYapePayment}
        disabled={loading || resultado === 'approved' || resultado === 'pending' || !phoneNumber || Boolean(phoneError) || otp.length !== 6}
        className="min-h-11 w-full rounded-md bg-brand-green px-4 py-2 text-sm font-black text-white transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? 'Procesando...' : 'Pagar con Yape'}
      </button>

      {resultado && (
        <div
          role="status" className={`mt-4 rounded-md p-4 text-center font-semibold ${
            resultado === 'approved'
              ? 'bg-brand-lime/25 text-brand-dark'
              : resultado === 'pending'
                ? 'bg-brand-surface text-brand-dark'
                : 'bg-white text-brand-black ring-1 ring-brand-dark/30'
          }`}
        >
          {message}
        </div>
      )}
    </div>
  );
}
