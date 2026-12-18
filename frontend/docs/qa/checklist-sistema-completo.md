# Pruebas del sistema completo

Fecha de revisión: 7 de julio de 2026. Consulta el [informe de esa fecha](reporte-ejecucion.md) para conocer el alcance y los bloqueos.

## Convenciones

- `APROBADA`: la prueba pasó en esta revisión o ya tenía cobertura automatizada.
- `PARCIAL`: falta verificar el caso con el proveedor o en el entorno real.
- `BLOQUEADA`: el entorno impidió ejecutar la prueba.
- `MANUAL`: requiere revisión humana, credenciales o un dispositivo físico.

## Frontend

| Área | Escenario | Evidencia | Estado |
|---|---|---|---|
| Portada | Menú y botón de registro | Playwright existente | APROBADA |
| Portada | Mapa y sección de contacto | Lista de comprobaciones | MANUAL |
| Cotización pública | Peso de 0 kg | `validacion-entradas.spec.js` | APROBADA |
| Cotización pública | Peso superior a 5470 kg | `validacion-entradas.spec.js` | APROBADA |
| Cotización pública | Origen y destino iguales | `validacion-entradas.spec.js` | APROBADA |
| Cotización pública | Sobres sin dimensiones ni base 3D | `validacion-entradas.spec.js` | APROBADA |
| Registro público | Peso de 0 kg | `validacion-entradas.spec.js` | APROBADA |
| Registro público | Peso superior a 5470 kg | `validacion-entradas.spec.js` | APROBADA |
| Registro público | Origen y destino iguales | `validacion-entradas.spec.js` | APROBADA |
| Registro público | La descripción no coincide con el contenido | `validacion-entradas.spec.js` + Vitest | APROBADA |
| Registro público | DNI, teléfono y correo | Vitest `shipmentValidation` | APROBADA |
| Registro público | Sobres con medidas y base de un paquete anterior | Vitest `publicShipment` | APROBADA |
| Registro público | Base obligatoria para paquetes | Vitest `publicShipment` | APROBADA |
| Registro público | Electrodoméstico con base insegura | Vitest `publicShipment` | APROBADA |
| Registro exitoso | Etiqueta PDF para encomienda formal | Vitest existente | APROBADA |
| Registro exitoso | Boleta Lycet para encomienda formal | Vitest existente | APROBADA |
| Registro exitoso | Pre-registro no imprime etiqueta | Vitest existente | APROBADA |
| Pagos | Mercado Pago Brick solo tarjeta | Vitest existente | APROBADA |
| Pagos | Tarjeta en el entorno de pruebas del proveedor | Requiere proveedor externo | PARCIAL |
| Yape | Flujo controlado aprobado/rechazado | Playwright/pytest existentes | PARCIAL |
| Administración y secretaría | Peso cero y peso máximo | `validacion-entradas.spec.js` | APROBADA |
| Roles | Administración, secretaría y estiba | Playwright existente | APROBADA |
| Optimización | Vista 3D y avance | Playwright existente | APROBADA |
| Diseño adaptable | Escritorio y móvil | Revisión completa pendiente | MANUAL |

## Backend

| Área | Escenario | Evidencia | Estado |
|---|---|---|---|
| Encomiendas | DNI, teléfono, correo, fragilidad y límites | pytest existente | APROBADA |
| Encomiendas | Rechazo de paquetes con una dimensión de 0 cm | Prueba nueva | BLOQUEADA por venv |
| Encomiendas | `orientacion_base` obligatoria en paquetes | Prueba nueva | BLOQUEADA por venv |
| Encomiendas | Normalización de `orientacion_base` en documentos | Prueba nueva | BLOQUEADA por venv |
| Encomiendas | Rechazo de bases inseguras para electrodomésticos | Prueba nueva | BLOQUEADA por venv |
| Clientes | Alta o actualización sin duplicados | pytest existente | BLOQUEADA por venv |
| Pagos | Registros de cobros aprobados y fallidos | pytest existente | BLOQUEADA por venv |
| SUNAT/Lycet | PDF/XML/CDR mock/beta | pytest existente + proveedor | PARCIAL |
| Asistente | Intenciones y conversaciones guiadas | pytest existente | BLOQUEADA por venv |
| Optimización | Restricciones para electrodomésticos | pytest existente | BLOQUEADA por venv |
| Accesos | 401/403 por rol | pytest existente | BLOQUEADA por venv |

## Resultados de la revisión

| Comando | Estado |
|---|---|
| `npm run test` | APROBADA, 65/65 |
| `npm run test:e2e -- validacion-entradas.spec.js` | APROBADA, 12/12 |
| `npm run test:e2e` | APROBADA, 30/30 |
| `npm run build` | APROBADA |
| `npm run lint` | APROBADA con 104 advertencias y 0 errores |
| `compileall` backend focalizado | APROBADA |
| `pytest` backend focalizado | BLOQUEADA por Python 3.11 no disponible en la venv |

## Comprobaciones manuales pendientes en esa fecha

- [ ] Crear un pre-registro como cliente y completar el pago en secretaría.
- [ ] Pagar con tarjeta en el entorno de pruebas del proveedor.
- [ ] Probar el pago con Yape en un entorno controlado.
- [ ] Emitir una boleta en Lycet beta con el servicio desplegado.
- [ ] Imprimir una etiqueta con QR.
- [ ] Imprimir una boleta.
- [ ] Registrar un electrodoméstico y elegir la base a mano.
- [ ] Ordenar la carga con los paquetes del día.
- [ ] Abrir la vista de estiba en pantalla completa.
- [ ] Iniciar y cerrar sesión con cada rol.
- [ ] Buscar una encomienda por DNI, nombre o código en secretaría.
- [ ] Verificar que solo puedas entregar encomiendas que llegaron a destino.
- [ ] Exportar reportes.
- [ ] Revisar la web en un móvil.
