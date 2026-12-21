import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('no hay ids repetidos (rompen el formulario)', () => {
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const repetidos = ids.filter((id, i) => ids.indexOf(id) !== i);
  assert.deepEqual(repetidos, []);
});

test('cada campo del formulario tiene su etiqueta y el nombre que espera el servidor', () => {
  for (const nombre of ['nombre', 'negocio', 'contacto', 'mensaje']) {
    const m = html.match(new RegExp(`id="([^"]+)" name="${nombre}"`));
    assert.ok(m, `falta el campo ${nombre}`);
    assert.ok(html.includes(`for="${m[1]}"`), `falta la etiqueta de ${nombre}`);
  }
});
