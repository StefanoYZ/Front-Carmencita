import { expect } from '@playwright/test';

export const destinations = [
  'Trujillo', 'Shorey', 'Huaycatan', 'Santiago de Chuco', 'Chacomas',
  'Cachicadan', 'Santa Cruz', 'Cochapampa', 'Ugallama', 'Villacruz',
  'Las Manzanas', 'Angasmarca', 'Tambo Pampamarca Alta', 'Psicochaca',
  'Santa Clara de Tulpo', 'La Yeguada', 'Mollebamba', 'Cochamarca',
  'Orocullay',
];

export async function mockCommonApi(page) {
  await page.route('**/api/v1/encomiendas/aviso-privacidad', (route) => route.fulfill({
    json: { version: 'qa', text: 'Aviso de privacidad de prueba.' },
  }));
  await page.route('**/api/v1/destinos**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(destinations.map((nombre, index) => ({
        id: index + 1,
        nombre,
        activo: true,
      }))),
    });
  });
  await page.route('**/api/v1/clientes/*', (route) => route.fulfill({
    status: 404,
    contentType: 'application/json',
    body: JSON.stringify({ detail: 'Cliente no encontrado en base local.' }),
  }));
  await page.route('**/api/v1/reniec/*', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      nombres: 'TEST QA',
      apellidoPaterno: 'PERSONA',
      apellidoMaterno: 'PRUEBA',
    }),
  }));
}

// Perfiles de usuario por rol para login mockeado (misma forma que devuelve
// /api/v1/auth/login). Los permisos son los mínimos que getRoleHomePath()
// evalúa para decidir el panel de aterrizaje de cada rol.
export const roleUsers = {
  admin: {
    username: 'qa_admin',
    full_name: 'TEST QA ADMIN',
    roles: ['ADMIN_GENERAL'],
    permissions: ['agencias.read', 'agencias.write', 'users.read'],
  },
  secretaria: {
    username: 'qa_secretaria',
    full_name: 'TEST QA SECRETARIA',
    roles: ['SECRETARIA'],
    permissions: ['encomiendas.read', 'encomiendas.write', 'cotizaciones.read'],
  },
  estiba: {
    username: 'qa_estiba',
    full_name: 'TEST QA ESTIBA',
    roles: ['ESTIBA'],
    permissions: ['optimization.read', 'optimization.run'],
  },
};

// Intercepta /auth/login devolviendo el usuario indicado (sin tocar el backend).
export async function mockLoginResponse(page, user) {
  // El token de prueba solo sirve para el navegador. Simula las consultas de la pantalla inicial.
  if (user.roles.includes('ADMIN_GENERAL')) {
    await page.route('**/api/v1/agencias', (route) => route.fulfill({ json: [] }));
    await page.route('**/api/v1/destinos**', (route) => route.fulfill({
      json: destinations.map((nombre, index) => ({ id: index + 1, nombre, activo: true })),
    }));
  }
  if (user.roles.includes('ESTIBA')) {
    await page.route('**/api/v1/optimization/poc/scenario**', (route) => route.fulfill({
      json: { packages: [], trucks: [] },
    }));
  }
  await page.route('**/api/v1/auth/login', (route) => route.fulfill({
    status: 200,
    contentType: 'application/json',
    body: JSON.stringify({
      access_token: `TEST_TOKEN_${user.username}`,
      token_type: 'bearer',
      user,
    }),
  }));
}

// Login por la UI real (formulario de LoginPage). Usa selectores por name, que
// son estables aunque cambie el texto del label. Deja la sesión iniciada.
export async function loginAs(page, user, { submitWithEnter = false } = {}) {
  await mockLoginResponse(page, user);
  await page.goto('/login', { waitUntil: 'domcontentloaded' });
  await page.locator('input[name="username"]').fill(user.username);
  const password = page.locator('input[name="password"]');
  await password.fill('QaPassword123');
  if (submitWithEnter) {
    await password.press('Enter');
  } else {
    await page.getByRole('button', { name: 'Ingresar' }).click();
  }
  await expect(page).not.toHaveURL(/\/login(?:[?#]|$)/);
}

export async function acceptPrivacyNotice(page) {
  await page.getByLabel('Número de documento').first().focus();
  const dialog = page.getByRole('dialog', { name: 'Uso de datos personales' });
  await dialog.getByRole('checkbox').check();
  await dialog.getByRole('button', { name: 'He leído y continuar' }).click();
  await expect(dialog).toBeHidden();
}

export async function fillShipmentForm(page) {
  await acceptPrivacyNotice(page);
  const documentInputs = page.getByLabel('Número de documento');
  await documentInputs.nth(0).fill('70123456');
  await documentInputs.nth(0).blur();
  await documentInputs.nth(1).fill('70876543');
  await documentInputs.nth(1).blur();

  const names = page.getByLabel('Nombre completo');
  await names.nth(0).fill('TEST QA REMITENTE');
  await names.nth(1).fill('TEST QA DESTINATARIO');

  const phones = page.getByLabel('Teléfono');
  await phones.nth(0).fill('987654321');
  await phones.nth(1).fill('976543210');

  const emails = page.getByLabel('Correo electrónico');
  await emails.nth(0).fill('remitente.qa@test.local');
  await emails.nth(1).fill('destinatario.qa@test.local');

  const addresses = page.getByLabel('Dirección');
  await addresses.nth(0).fill('Av. Pruebas 100');
  await addresses.nth(1).fill('Jr. Destino 200');

  const origin = page.getByRole('group', { name: 'Origen' });
  await origin.getByLabel('Provincia').selectOption('Trujillo');
  await origin.getByLabel('Distrito').selectOption('Trujillo');

  const destination = page.getByRole('group', { name: 'Destino' });
  await destination.getByLabel('Provincia').selectOption('Santiago de Chuco');
  await destination.getByLabel('Distrito').selectOption('Angasmarca');

  await page.getByLabel('Tipo de contenido').selectOption('DOCUMENTOS');
  await page.getByLabel('Peso total (kg)').fill('1');
  await page.getByLabel('Descripción').fill('Documentos funcionales TEST QA');

  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByText('Detalle de pago')).toBeVisible();
}
