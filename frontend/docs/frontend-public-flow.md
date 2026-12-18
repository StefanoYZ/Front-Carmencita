# Cotización, registro y rastreo

Configura `VITE_API_BASE_URL` como indica el [README](../README.md). Las rutas de la API que aparecen aquí parten de `/api/v1`.

## Cotizar

En `/cotizar`, elige un origen y un destino distintos. Para un sobre, indica el peso. Para un paquete, añade las medidas, la fragilidad y la cara que servirá de base durante el traslado.

`PublicQuoteCard` calcula una estimación en el navegador con `quoteEstimateFromPublicQuote`. Al pulsar **Registrar este envío**, puedes revisar esos datos en el formulario. La cotización interna de una encomienda ya creada usa `POST /cotizaciones/calcular` con `encomienda_id`.

## Registrar

1. Abre `/registrar-envio`. Al entrar en un campo, revisa el aviso que devuelve `GET /encomiendas/aviso-privacidad`. Para continuar, confirma que lo leíste.
2. Completa los datos del remitente y del destinatario. Para un DNI, escribe 8 dígitos. Al salir del campo, el formulario consulta `GET /reniec/{dni}`. Si no obtiene el nombre, escríbelo.
3. Indica qué envías. Cada celular debe tener 9 dígitos y empezar con 9. Solo puedes repetir el celular o el correo si el remitente y el destinatario tienen el mismo DNI.
4. Revisa los datos y pulsa **Continuar**. Los sobres admiten hasta 1,5 kg. Para los paquetes, ingresa medidas positivas y elige una base que respete la orientación de los artículos frágiles.

`ShipmentFormStep` contiene los campos. `publicShipment.js` prepara los datos y `shipmentValidation.js` reúne las validaciones. `PaymentConfirmationStep` muestra el resumen y los medios de pago.

## Pagar

**En agencia.** Pulsa **Crear pre-registro**. `POST /encomiendas/pre-registro` devuelve un código y el estado `PRE_REGISTRADA`. Guarda el código para pagar en la agencia. El pre-registro por sí solo no habilita la impresión.

**En línea.** La web consulta `GET /payments/public-key`. Para una tarjeta usa `POST /payments/process-payment`; para Yape, `POST /yape/process-payment`. Un pago pendiente o rechazado no confirma el envío.

Tras la aprobación, el registro nuevo usa `POST /encomiendas/registro-publico` con `X-Document-Token`. Si ya existe un pre-registro, la web usa `POST /encomiendas/{id}/confirmar-publico` con `X-Registration-Token` y `X-Document-Token`. Si falla la confirmación después del cobro, no vuelvas a pagar. Muestra tu comprobante en la agencia.

En una simulación local, la respuesta del pago incluye `X-Payment-Simulated: true`. La pantalla indica que no hubo cobro.

## Rastrear y reclamar

En `/tracking`, escribe el código del envío, por ejemplo `D000000001`. `TrackingCard` consulta `GET /encomiendas/codigo/{codigo}`. `TrackingProgress` distingue el pago pendiente de la recepción, el tránsito, la llegada, la entrega y la anulación.

Para presentar un reclamo desde el resultado, pulsa **Presentar un reclamo**. Verifica el código y el DNI del remitente o destinatario. Guarda el número de caso para consultar la respuesta en `/reclamos`.
