import { test } from 'node:test';
import assert from 'node:assert/strict';
import { POST } from '../api/contacto.js';

const pedir = (cuerpo) => new Request('https://x/api/contacto', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo),
});
const bueno = { nombre: 'Ana', negocio: 'Tacos Ana', contacto: 'ana@tacos.mx', mensaje: 'Hola' };

test('faltan datos: 422 con los campos', async () => {
  const r = await POST(pedir({ nombre: 'Ana' }));
  assert.equal(r.status, 422);
  assert.ok((await r.json()).errores.contacto);
});

test('bot: responde ok sin guardar', async () => {
  const r = await POST(pedir({ ...bueno, sitio_web: 'x' }));
  assert.equal(r.status, 200);
});

test('sin almacenamiento ni correo: no dice que se recibió', async () => {
  delete process.env.BLOB_READ_WRITE_TOKEN; delete process.env.RESEND_API_KEY;
  const orig = console.error; console.error = () => {};
  const r = await POST(pedir(bueno));
  console.error = orig;
  assert.equal(r.status, 503);
  assert.equal((await r.json()).ok, false);
});

test('con correo configurado: manda el aviso y responde ok', async () => {
  process.env.RESEND_API_KEY = 'k'; process.env.VDM_CORREO = 'vdm@ejemplo.mx';
  const origFetch = globalThis.fetch; let enviado;
  globalThis.fetch = async (url, op) => { enviado = { url, body: JSON.parse(op.body) }; return new Response('{}', { status: 200 }); };
  const r = await POST(pedir(bueno));
  globalThis.fetch = origFetch; delete process.env.RESEND_API_KEY; delete process.env.VDM_CORREO;
  assert.equal(r.status, 200);
  assert.equal(enviado.url, 'https://api.resend.com/emails');
  assert.deepEqual(enviado.body.to, ['vdm@ejemplo.mx']);
});

test('formulario normal (sin JavaScript) también se lee', async () => {
  const fd = new URLSearchParams({ nombre: 'Ana' });
  const r = await POST(new Request('https://x/api/contacto', { method: 'POST', body: fd }));
  assert.equal(r.status, 422);
});
