import { randomUUID } from 'node:crypto';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { clearMail, emailCode, newAccount } from '../integration/helpers';

const APPS = {
  merchant: 'http://localhost:3000',
  admin: 'http://localhost:3001',
  customer: 'http://localhost:3002',
  courier: 'http://localhost:3003',
};
const PASSWORD = 'RabitDemo2026!';
const photo = {
  name: 'documento.png',
  mimeType: 'image/png',
  buffer: Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64',
  ),
};
const digits = (n: number) => String(Math.floor(Math.random() * 10 ** n)).padStart(n, '0');
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name });

function validRuc() {
  const base = `20${digits(8)}`;
  const sum = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2].reduce((t, w, i) => t + w * Number(base[i]), 0);
  return `${base}${(11 - (sum % 11)) % 10}`;
}

async function signUp(page: Page) {
  const email = `e2e-${randomUUID()}@rabit.test`;
  await button(page, 'Crear una cuenta').click();
  await page.getByLabel('Nombre completo').fill('Persona de Prueba');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Celular').fill('987 654 321');
  await page.getByLabel('Contraseña').fill(PASSWORD);
  await button(page, 'Crear cuenta').click();
  await expect(page.getByLabel('Código')).toBeVisible();
  await page.getByLabel('Código').fill(await emailCode(email));
  await button(page, 'Confirmar').click();
  return email;
}

async function signIn(page: Page, email: string, password = PASSWORD) {
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña').fill(password);
  await button(page, 'Ingresar').click();
}

async function openAdmin(browser: Browser) {
  const page = await browser.newPage();
  await page.goto(APPS.admin);
  await signIn(page, 'admin@rabit.test');
  await expect(button(page, 'Repartidores')).toBeVisible();
  return page;
}

test('cliente: registro, dirección, sesión guardada y eliminación de cuenta', async ({ page }) => {
  await page.goto(`${APPS.customer}/profile`);
  await button(page, 'Crear una cuenta').click();
  await button(page, 'Crear cuenta').click();
  await expect(page.getByText('Ingresa un correo válido')).toBeVisible();
  await button(page, 'Ya tengo una cuenta').click();

  const email = await signUp(page);
  await expect(page.getByLabel('Nombre completo')).toHaveValue('Persona de Prueba');
  await expect(page.getByLabel('Celular')).toHaveValue('987654321');

  await button(page, 'Agregar dirección').click();
  await page.getByLabel('Dirección', { exact: true }).fill('Av. Demo 123');
  await page.getByLabel('Distrito').fill('Miraflores');
  await button(page, 'Usar mi ubicación actual').click();
  await expect(page.getByText('Ubicación marcada.')).toBeVisible();
  await button(page, 'Guardar dirección').click();
  await expect(page.getByText('Casa · Principal')).toBeVisible();

  await page.reload();
  await expect(page.getByText('Av. Demo 123, Miraflores')).toBeVisible();

  await button(page, 'Eliminar mi cuenta').click();
  await button(page, 'Sí, eliminar para siempre').click();
  await signIn(page, email);
  await expect(page.getByText('El correo o la contraseña no coinciden')).toBeVisible();
});

test('cliente: recupera su contraseña', async ({ page }) => {
  const { email } = await newAccount();
  await clearMail(email);
  await page.goto(`${APPS.customer}/profile`);
  await button(page, 'Olvidé mi contraseña').click();
  await page.getByLabel('Correo electrónico').fill(email);
  await button(page, 'Enviar código').click();
  await expect(page.getByLabel('Código')).toBeVisible();
  await page.getByLabel('Código').fill(await emailCode(email));
  await page.getByLabel('Contraseña').fill('OtraClave2026!');
  await button(page, 'Cambiar contraseña').click();
  await expect(page.getByText('Mis direcciones')).toBeVisible();
  await button(page, 'Cerrar sesión').click();
  await signIn(page, email, 'OtraClave2026!');
  await expect(page.getByText('Mis direcciones')).toBeVisible();
});

test('negocio: registro, documentos y aprobación desde Admin', async ({ page, browser }) => {
  const name = `Bodega ${digits(6)}`;
  await page.goto(APPS.merchant);
  await signUp(page);
  await button(page, 'Registrar negocio').click();
  await expect(page.getByText('El RUC tiene 11 dígitos')).toBeVisible();
  await page.getByLabel('Nombre comercial').fill(name);
  await page.getByLabel('Categoría').selectOption({ label: 'Minimarkets' });
  await page.getByLabel('Razón social').fill('Bodega Prueba S.A.C.');
  await page.getByLabel('RUC').fill(validRuc());
  await page.getByLabel('Celular de contacto').fill('987654321');
  await page.getByLabel('Distrito').fill('Lince');
  await page.getByLabel('Dirección del local').fill('Av. Demo 456');
  await button(page, 'Usar mi ubicación').click();
  await expect(page.getByLabel('Latitud')).toHaveValue('-12.120000');
  await button(page, 'Registrar negocio').click();
  await expect(page.getByRole('heading', { name })).toBeVisible();
  for (const label of ['Ficha RUC', 'Documento de identidad del titular']) {
    await page.getByLabel(`Subir ${label}`).setInputFiles(photo);
    await expect(page.getByRole('listitem').filter({ hasText: label })).toContainText('En revisión');
  }

  await page.getByLabel('Subir logo').setInputFiles(photo);
  await expect(page.getByAltText(`Logo de ${name}`)).toBeVisible();
  await page.getByLabel('Lunes', { exact: true }).check();
  await page.getByLabel('Lunes: cierra').fill('01:00');
  await expect(page.getByText('Cierra al día siguiente')).toBeVisible();
  await button(page, 'Guardar horario').click();
  await expect(page.getByText('Guardamos el horario.')).toBeVisible();

  const admin = await openAdmin(browser);
  const card = admin.getByRole('article').filter({ hasText: name });
  const popup = admin.waitForEvent('popup');
  await card.getByRole('button', { name: 'Ver Ficha RUC' }).click();
  await (await popup).waitForURL(/documents/);
  await card.getByRole('button', { name: 'Aprobar cuenta' }).click();
  await expect(card.getByText('Faltan documentos por aprobar')).toBeVisible();
  for (const label of ['Ficha RUC', 'Documento de identidad del titular']) {
    await card.getByRole('button', { name: `Aprobar ${label}` }).click();
    await expect(card.getByText(`${label} · Aprobado`)).toBeVisible();
  }
  await card.getByRole('button', { name: 'Aprobar cuenta' }).click();
  await expect(card).toHaveCount(0);
  await page.reload();
  await expect(page.getByText('Tu negocio está aprobado y visible')).toBeVisible();
  await expect(page.getByLabel('Lunes: cierra')).toHaveValue('01:00');
  await page.goto(APPS.customer);
  await expect(page.getByText(name)).toBeVisible();
});

test('repartidor: registro, documento rechazado, corrección y aprobación', async ({ page, browser }) => {
  const dni = digits(8);
  await page.goto(`${APPS.courier}/profile`);
  await signUp(page);
  await page.getByLabel('Número de documento').fill(dni);
  await button(page, 'Guardar y continuar').click();
  await expect(page.getByText('Ingresa la placa')).toBeVisible();
  await page.getByRole('radio', { name: 'Bicicleta' }).click();
  await button(page, 'Guardar y continuar').click();
  await expect(page.getByText('Documento de identidad (frente)')).toBeVisible();

  const chooser = page.waitForEvent('filechooser');
  await button(page, 'Agregar foto de perfil').click();
  await (await chooser).setFiles(photo);
  await expect(page.getByLabel('Tu foto de perfil')).toBeVisible();

  await page.getByRole('radio', { name: 'Banco' }).click();
  await page.getByLabel('Banco', { exact: true }).last().fill('BCP');
  await page.getByLabel('CCI (20 dígitos)').fill('123');
  await page.getByLabel('Titular de la cuenta').fill('Persona de Prueba');
  await button(page, 'Guardar cuenta de cobro').click();
  await expect(page.getByText('El CCI tiene 20 dígitos')).toBeVisible();
  await page.getByLabel('CCI (20 dígitos)').fill('00219300123456789012');
  await button(page, 'Guardar cuenta de cobro').click();
  await expect(page.getByText('Guardamos tu cuenta de cobro.')).toBeVisible();

  const upload = async (index: number) => {
    const chooser = page.waitForEvent('filechooser');
    await button(page, /^Subir (otra )?foto$/).nth(index).click();
    await (await chooser).setFiles(photo);
  };
  await upload(0);
  await expect(page.getByText('En revisión')).toHaveCount(1);
  await upload(1);
  await expect(page.getByText('En revisión')).toHaveCount(2);

  const admin = await openAdmin(browser);
  await button(admin, 'Repartidores').click();
  const card = admin.getByRole('article').filter({ hasText: dni });
  await card.getByRole('button', { name: 'Aprobar Documento de identidad (reverso)' }).click();
  await expect(card.getByText('(reverso) · Aprobado')).toBeVisible();
  await card.getByRole('button', { name: 'Rechazar Documento de identidad (frente)' }).click();
  await expect(card.getByText('Indica el motivo del rechazo')).toBeVisible();
  await card.getByLabel(/^Motivo/).fill('Foto borrosa');
  await card.getByRole('button', { name: 'Rechazar Documento de identidad (frente)' }).click();
  await expect(card.getByText('(frente)')).toHaveCount(0);

  await page.reload();
  await expect(page.getByText('Rechazado: Foto borrosa')).toBeVisible();
  await upload(0);
  await expect(page.getByText('En revisión')).toHaveCount(1);
  await admin.reload();
  await button(admin, 'Repartidores').click();
  await card.getByRole('button', { name: 'Aprobar Documento de identidad (frente)' }).click();
  await expect(card.getByText('(frente) · Aprobado')).toBeVisible();
  await card.getByRole('button', { name: 'Aprobar cuenta' }).click();
  await expect(card).toHaveCount(0);
  await page.reload();
  await expect(page.getByText('Tu cuenta está aprobada.')).toBeVisible();
});

test('admin: roles, suspensión y acceso denegado a otras cuentas', async ({ page, browser }) => {
  const { email } = await newAccount();
  await page.goto(APPS.admin);
  await signIn(page, email);
  await expect(page.getByText('Esta cuenta no es administradora')).toBeVisible();
  await button(page, 'Cerrar sesión').click();

  const admin = await openAdmin(browser);
  await button(admin, 'Usuarios').click();
  await admin.getByLabel('Buscar por correo').fill(email);
  const row = admin.getByRole('listitem', { name: email });
  await row.getByLabel('Agregar rol').selectOption({ label: 'Soporte' });
  await expect(row.getByRole('button', { name: 'Quitar rol Soporte' })).toBeVisible();
  await row.getByRole('button', { name: 'Suspender' }).click();
  await expect(row.getByText('Cuenta: Suspendida')).toBeVisible();

  await signIn(page, email);
  await expect(page.getByText('Tu cuenta no está activa')).toBeVisible();
  await row.getByRole('button', { name: 'Reactivar' }).click();
  await expect(row.getByText('Cuenta: Activa')).toBeVisible();
});
