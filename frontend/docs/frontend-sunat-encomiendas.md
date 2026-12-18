# Boletas y etiquetas de encomiendas

## Preparar la prueba

1. Configura `VITE_API_BASE_URL` en `frontend/.env`. Para la API local, usa `http://127.0.0.1:8000/api/v1`. Si cambias el puerto, actualiza la URL y reinicia Vite.
2. Consulta `GET /health` para verificar que la API responde y `GET /ready` para comprobar la conexión a PostgreSQL.
3. Registra una [encomienda de prueba](frontend-encomiendas-crud.md). Para un paquete de ropa, por ejemplo, usa `tipo_contenido: ROPA`, peso de 3,5 kg, medidas de 40 × 30 × 25 cm y `orientacion_base: LARGO_ANCHO`.
4. Confirma el pago en el entorno de prueba. Un pre-registro pendiente o una encomienda anulada no permiten emitir la boleta.

## Emitir desde el portal interno

En la lista o el detalle del envío, pulsa **Emitir boleta**. La web llama a `POST /api/v1/sunat/boletas/emitir-desde-encomienda`. Sustituye el identificador del ejemplo por el de tu envío:

```json
{
  "encomienda_id": 1,
  "confirmar_pago": true
}
```

El campo `confirmar_pago` no sustituye la verificación del cobro. Comprueba la serie, el número, el importe y el ambiente de la respuesta.

| Entorno | Qué comprobar |
|---|---|
| `mock` | La API genera un comprobante local sin valor tributario. El PDF indica «Simulación local». |
| `beta` | Con Lycet activo, la API usa el entorno de prueba de SUNAT. El PDF indica «SUNAT beta» y tampoco tiene valor tributario. Para obtener el XML, usa `POST /api/v1/sunat/boletas/beta/xml-desde-encomienda`. |

En ambos entornos, descarga el PDF desde `pdf_url`: `GET /api/v1/sunat/boletas/{serie}/{numero}/pdf`. Necesitas el permiso `sunat.download_pdf`. Comprueba el campo `ambiente` de la respuesta: aunque configures `SUNAT_ENV=beta`, si desactivas Lycet la API genera una boleta local para los envíos nuevos.

## Imprimir desde la web pública

Tras el pago, `RegistroExitosoPage` solicita la etiqueta o la boleta a `POST /api/v1/encomiendas/{id}/documentos/{tipo}/pdf` con `X-Document-Token`. Los tipos son `etiqueta` y `boleta`. Si la sesión perdió el acceso, pide los documentos en la agencia con el código del envío. No repitas el pago.

Si el navegador bloquea la impresión, permite ventanas emergentes para la web. Si Lycet no responde, revisa el servicio y `LYCET_API_URL` en el backend. Para errores de CORS, compara el origen de la web con los orígenes permitidos por la API.
