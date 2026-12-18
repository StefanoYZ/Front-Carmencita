# Carmencita Smart System - Frontend

Aplicación web de Carmencita Express Cargo. Incluye el portal de clientes, CarmiBot y las pantallas de secretaría, estiba y administración.

## Requisitos

- Node.js 20 (versión usada para ejecutar las pruebas locales)
- npm

## Instalación

```bash
npm install
```

## Ejecución local

```bash
npm run dev
```

Abre la dirección que muestra Vite en la terminal. Por defecto es `http://localhost:5173`.

## Variables de entorno

Copia `.env.example` a `.env` y configura la URL de la API:

```bash
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

En producción, la web consulta la API de Cloud Run.

## Guías y pruebas

- [Navegación y acceso por rol](docs/frontend-public-page.md)
- [Cotización, registro y rastreo](docs/frontend-public-flow.md)
- [Gestión interna de encomiendas](docs/frontend-encomiendas-crud.md)
- [Boletas y etiquetas](docs/frontend-sunat-encomiendas.md)

Desde `frontend`, ejecuta `npm test` para las pruebas unitarias, `npm run lint` para revisar el código y `npm run build` para compilar.

Para las pruebas de navegador, instala Chromium con `npx playwright install chromium`. Configura PostgreSQL en el `.env` del backend de pruebas y ejecuta `npm run test:e2e`. Playwright usa los puertos 4173 y 8000. Si ya hay una API en el puerto 8000, comprueba que use la base de pruebas antes de ejecutar el flujo público: crea pre-registros.

El servidor de pruebas usa `scripts.e2e_backend` y la base `carmencita_e2e`. Si guardaste el backend en otra carpeta, define `CARMENCITA_BACKEND_DIR` con la ruta absoluta del repositorio.

## Despliegue en Firebase Hosting

Cada push a `main` activa `.github/workflows/deploy.yml`. GitHub Actions ejecuta las pruebas, compila la aplicación y publica `frontend/dist` en Firebase Hosting. Usa credenciales temporales de Google Cloud mediante Workload Identity Federation.

Configura estas variables del repositorio en GitHub Actions:

- `BACKEND_API_BASE_URL`: URL pública completa de la API en Cloud Run, incluido `/api/v1`.
- `GCP_PROJECT_ID`: ID del proyecto que contiene Firebase Hosting.
- `GCP_WORKLOAD_IDENTITY_PROVIDER`: nombre completo del proveedor, por ejemplo `projects/123456789/locations/global/workloadIdentityPools/github-actions/providers/github`.
- `GCP_DEPLOY_SERVICE_ACCOUNT`: correo de la cuenta de servicio autorizada para desplegar Hosting.

Configura el proveedor para que confíe en este repositorio. Autoriza al proveedor a asumir la identidad de la cuenta de servicio y dale a esa cuenta permisos para publicar en Firebase Hosting. En la configuración CORS de la API, permite `https://<project-id>.web.app`, `https://<project-id>.firebaseapp.com` y los dominios personalizados que uses.

`firebase.json` define la carpeta de publicación, la caché de los recursos estáticos y la redirección interna de las rutas a `index.html`.

## Estructura

- `src/components`: formularios, chat y visor 3D.
- `src/pages`: pantallas públicas e internas.
- `src/services`: consultas a la API mediante Axios.
- `src/routes`: rutas de navegación.
- `src/auth`: sesión y permisos de acceso.
- `src/config/brand.js`: paleta compartida por Tailwind y el camión 3D.
