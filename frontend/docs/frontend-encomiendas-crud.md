# Gestión interna de encomiendas

Inicia la [aplicación local](../README.md) y entra con una cuenta de prueba. Administración general puede consultar varias agencias. Para trabajar con una sola, abre su ficha en `/admin/agencias/:agencyId`.

## Consultar y registrar

| Acción | Ruta de la web | Solicitud a la API |
|---|---|---|
| Listar | `/admin/encomiendas` | `GET /api/v1/encomiendas` |
| Crear | `/admin/encomiendas/nueva` | `POST /api/v1/encomiendas` |
| Buscar por código | `/admin/encomiendas/buscar` | `GET /api/v1/encomiendas/interno/codigo/{codigo}` |
| Ver el detalle | `/admin/encomiendas/:id` | `GET /api/v1/encomiendas/{id}` |
| Guardar cambios | `/admin/encomiendas/:id/editar` | `PUT /api/v1/encomiendas/{id}` |
| Anular | Lista o detalle | `DELETE /api/v1/encomiendas/{id}` |

Para registrar desde una agencia, usa `POST /api/v1/agencias/{agencyId}/encomiendas`. Elige el origen que corresponde a la agencia. Al ingresar el DNI, revisa los datos del cliente y completa el nombre si RENIEC no responde.

Al guardar, la API asigna `codigo_encomienda`. El formulario interno solicita la cotización con `POST /api/v1/cotizaciones/calcular` y el identificador de la encomienda, por ejemplo `{"encomienda_id": 1}`. Revisa el importe antes de cobrar.

## Editar y anular

Al editar, conserva el código del envío. La actualización excluye `id`, `codigo_encomienda`, `created_at` y `updated_at`. Los envíos en tránsito o entregados no admiten edición.

Para anular una encomienda, pulsa **Anular** y confirma la acción. Comprueba que el estado cambia a `ANULADA` y que el registro sigue en la base de datos. Una encomienda anulada no admite cotizaciones ni boletas.

Consulta la [guía de comprobantes](frontend-sunat-encomiendas.md) para comprobar la emisión y la descarga del PDF.
