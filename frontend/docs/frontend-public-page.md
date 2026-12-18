# Navegación de Carmencita Express

Para probar la web en tu equipo, sigue las [instrucciones de instalación](../README.md). Las rutas están en `src/routes/AppRoutes.jsx`.

## Portal de clientes

| Ruta | Qué puedes hacer |
|---|---|
| `/` | Consultar servicios, destinos, horarios y datos de contacto. |
| `/cotizar` | Estimar el precio de un envío y pasar los datos al registro. |
| `/registrar-envio` | Ingresar los datos de la encomienda y elegir cómo pagar. |
| `/pre-registro-exitoso` | Consultar el código y las opciones de pago del pre-registro. |
| `/registro-exitoso` | Consultar el envío registrado. La impresión requiere autorización. |
| `/tracking` o `/tracking/:codigo` | Rastrear un envío. La segunda ruta incluye el código en la dirección. |
| `/reclamos` | Presentar un reclamo o consultar un caso. |

`PublicLayout` reúne la cabecera, el contenido y el pie de página. Para cambiar la portada, revisa `HeroSection` y `HomeSections` en `src/components/public`. Los iconos están en `src/assets/icons`.

## Acceso del personal

Entra por `/login`. Si abres `/admin`, `getRoleHomePath` elige la pantalla inicial según tu cuenta. Consulta `src/auth/accessControl.js` para revisar la navegación por rol.

| Rol | Ruta de referencia |
|---|---|
| Administración general | `/admin/agencias`, `/admin/clientes`, `/admin/destinos`, `/admin/encomiendas` |
| Administración de agencia | `/admin/agencias/mia` |
| Secretaría | `/secretaria`, `/secretaria/reclamos` |
| Estiba | `/admin/optimizacion-carga` |
| Acceso técnico | `/admin/developer` |

Las direcciones antiguas, como `/encomiendas` y `/optimizacion-carga`, redirigen al portal interno. El acceso depende del rol y de los permisos de la cuenta.

## Comprobaciones

1. En escritorio, abre **Servicios** y comprueba que llegas a la sección correspondiente. En móvil, abre el menú antes de elegir la sección.
2. Recorre el [registro y el rastreo](frontend-public-flow.md) con el teclado. Comprueba que puedes cerrar el aviso de privacidad y volver al formulario.
3. Abre una ruta interna sin iniciar sesión. Después, entra con una cuenta de prueba y comprueba que solo puedes consultar las agencias permitidas.
