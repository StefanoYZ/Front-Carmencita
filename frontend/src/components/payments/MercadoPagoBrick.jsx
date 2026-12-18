import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { apiBaseURL } from '../../services/apiClient.js';

import { PaymentMessage, paymentMessage, paymentStatus, readPaymentResponse } from './paymentResponse.js';

export default function MercadoPagoBrick({
  amount = 100,
  payerEmail = 'test@test.com',
  payerName = 'Cliente',
  encomiendaId = null,
  usuario = '',
  onApproved,
  onPending,
  onRejected,
  onError,
}) {
  const [status, setStatus] = useState('');
  const [message, setMessage] = useState('');
  const callbacksRef = useRef({
    onApproved,
    onPending,
    onRejected,
    onError,
  });
  const reactId = useId();
  const containerId = useMemo(
    () => `paymentBrick_container_${reactId.replace(/[^a-zA-Z0-9_-]/g, '_')}`,
    [reactId],
  );

  useEffect(() => {
    callbacksRef.current = {
      onApproved,
      onPending,
      onRejected,
      onError,
    };
  }, [onApproved, onError, onPending, onRejected]);

  useEffect(() => {
    let brickController = null;
    let mounted = true;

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

    const updateStatus = (nextStatus, nextMessage) => {
      if (!mounted) return;
      setStatus(nextStatus);
      setMessage(nextMessage);
    };

    const loadBrick = async () => {
      try {
        const normalizedAmount = Number(amount);
        if (!Number.isFinite(normalizedAmount) || normalizedAmount <= 0) {
          throw new PaymentMessage('El monto del pago con tarjeta debe ser mayor a cero.');
        }

        const initialContainer = document.getElementById(containerId);
        if (!initialContainer) return;
        initialContainer.innerHTML = '';

        await loadMercadoPagoSDK();
        if (!mounted) return;

        const keyResponse = await fetch(`${apiBaseURL}/payments/public-key`);
        const keyData = await readPaymentResponse(keyResponse, 'No pudimos iniciar el pago. Elige otro medio o inténtalo más tarde.');
        if (!mounted) return;
        const isTestPublicKey = String(keyData.publicKey || '').startsWith('TEST-');
        const effectivePayerEmail = isTestPublicKey
          ? 'test@test.com'
          : String(payerEmail || '').trim();
        const mp = new window.MercadoPago(keyData.publicKey, {
          locale: 'es-PE',
        });

        const bricksBuilder = mp.bricks();
        const normalizedName = String(payerName || 'Cliente').trim();
        const [firstName, ...lastNameParts] = normalizedName.split(/\s+/);
        const activeContainer = document.getElementById(containerId);
        if (!mounted || !activeContainer) return;

        const controller = await bricksBuilder.create('payment', containerId, {
          initialization: {
            amount: normalizedAmount,
            payer: {
              email: effectivePayerEmail,
              firstName: firstName || 'Cliente',
              lastName: lastNameParts.join(' '),
            },
          },
          customization: {
            visual: {
              style: {
                theme: 'default',
              },
            },
            paymentMethods: {
              creditCard: 'all',
              debitCard: 'all',
              maxInstallments: 1,
            },
          },
          callbacks: {
            onReady: () => {
              updateStatus('', '');
            },

            onSubmit: async ({ formData }, additionalData = {}) => {
              try {
                updateStatus('processing', 'Procesando pago con tarjeta...');

                if (!formData?.token) {
                  throw new PaymentMessage('Mercado Pago no pudo validar la tarjeta. Revisa los datos.');
                }

                const paymentPayload = {
                  ...formData,
                  description: formData.description || 'Pago encomienda - Carmencita Express',
                  cardholder_name: additionalData.cardholderName || formData.cardholderName || '',
                  usuario: String(usuario || payerEmail || '').trim() || effectivePayerEmail,
                  ...(encomiendaId ? { encomienda_id: Number(encomiendaId) } : {}),
                  payer: { ...(formData.payer || {}), email: effectivePayerEmail || formData.payer?.email },
                };

                const response = await fetch(`${apiBaseURL}/payments/process-payment`, {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                  },
                  body: JSON.stringify(paymentPayload),
                });

                const data = await readPaymentResponse(response, 'No pudimos confirmar el pago con tarjeta. Revisa tus movimientos antes de volver a pagar.');

                const result = paymentStatus(data);

                if (result === 'approved') {
                  updateStatus('approved', data.simulated ? 'Pago de prueba aprobado. No hubo cobro.' : 'Pago con tarjeta aprobado.');
                  callbacksRef.current.onApproved?.(data);
                } else if (result === 'pending') {
                  updateStatus('pending', data.simulated ? 'Pago de prueba pendiente. No hubo cobro.' : 'Pago con tarjeta pendiente. Espera la confirmación antes de volver a pagar.');
                  callbacksRef.current.onPending?.(data);
                } else {
                  updateStatus('rejected', data.simulated ? 'Pago de prueba rechazado. Revisa los datos de prueba.' : 'Pago con tarjeta rechazado. Revisa los datos o elige otro medio de pago.');
                  callbacksRef.current.onRejected?.(data);
                }

                return data;
              } catch (error) {
                updateStatus('error', paymentMessage(error));
                callbacksRef.current.onError?.(error);
                throw error;
              }
            },

            onError: (error) => {
              if (!mounted || !document.getElementById(containerId)) return;
              updateStatus('error', 'No pudimos cargar el formulario de pago. Actualiza la página.');
              callbacksRef.current.onError?.(error);
            },
          },
        });

        if (!mounted) {
          Promise.resolve(controller.unmount()).catch(() => {});
          activeContainer.innerHTML = '';
          return;
        }

        brickController = controller;
      } catch (error) {
        if (!mounted || !document.getElementById(containerId)) return;
        updateStatus('error', error instanceof PaymentMessage ? error.message : 'No pudimos cargar Mercado Pago. Elige otro medio o inténtalo más tarde.');
        callbacksRef.current.onError?.(error);
      }
    };

    loadBrick();

    return () => {
      mounted = false;
      if (brickController) {
        Promise.resolve(brickController.unmount()).catch(() => {});
      }

      const container = document.getElementById(containerId);
      if (container) {
        container.innerHTML = '';
      }
    };
  }, [amount, containerId, encomiendaId, payerEmail, payerName, usuario]);

  return (
    <div className="min-h-[328px] rounded-md bg-white">
      <div id={containerId} hidden={status === 'approved' || status === 'pending'} className="min-h-[250px]" />

      {status && (
        <div
          role="status" className={`mt-4 rounded-md p-4 text-center font-semibold ${
            status === 'approved'
              ? 'bg-green-100 text-green-700'
              : status === 'pending' || status === 'processing'
                ? 'bg-amber-100 text-amber-800'
                : 'bg-red-100 text-red-700'
          }`}
        >
          {message}
        </div>
      )}
    </div>
  );
}
