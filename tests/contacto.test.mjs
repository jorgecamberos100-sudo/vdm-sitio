import { test } from 'node:test';
import assert from 'node:assert/strict';
import { revisarMensaje, rutaMensaje, textoCorreo, LIMITES } from '../api/_lib/contacto.js';

const bueno = { nombre: 'Ana', negocio: 'Tacos Ana', contacto: '664 123 4567', mensaje: 'Quiero una página' };
const ahora = new Date('2026-12-21T05:30:00.000Z');

test('acepta un mensaje completo con teléfono', () => {
  const r = revisarMensaje(bueno, ahora);
  assert.deepEqual(r.registro, { ...bueno, recibido: '2026-12-21T05:30:00.000Z' });
});

test('acepta correo como contacto', () => {
  assert.ok(revisarMensaje({ ...bueno, contacto: 'ana@tacos.mx' }).registro);
});

test('pide cada campo que falta', () => {
  const r = revisarMensaje({});
  assert.deepEqual(Object.keys(r.errores).sort(), ['contacto', 'mensaje', 'negocio', 'nombre']);
});

test('rechaza un contacto que no es teléfono ni correo', () => {
  assert.ok(revisarMensaje({ ...bueno, contacto: 'mañana' }).errores.contacto);
  assert.ok(revisarMensaje({ ...bueno, contacto: '12345' }).errores.contacto);
});

test('recorta espacios y caracteres de control', () => {
  const r = revisarMensaje({ ...bueno, nombre: '  Ana\u0007 ' });
  assert.equal(r.registro.nombre, 'Ana');
});

test('limita el largo', () => {
  const r = revisarMensaje({ ...bueno, mensaje: 'x'.repeat(LIMITES.mensaje + 1) });
  assert.ok(r.errores.mensaje);
});

test('detecta bots por el campo trampa', () => {
  assert.deepEqual(revisarMensaje({ ...bueno, sitio_web: 'http://spam' }), { bot: true });
});

test('tolera datos que no son objeto', () => {
  assert.ok(revisarMensaje(null).errores);
  assert.ok(revisarMensaje('hola').errores);
});

test('ruta ordenable por fecha y sin caracteres raros', () => {
  const { registro } = revisarMensaje(bueno, ahora);
  assert.equal(rutaMensaje(registro, 'abc123'), 'mensajes/2026-12-21T05-30-00-000Z-abc123.json');
});

test('texto del correo trae todo', () => {
  const { registro } = revisarMensaje(bueno, ahora);
  const t = textoCorreo(registro);
  for (const v of Object.values(bueno)) assert.ok(t.includes(v));
});
