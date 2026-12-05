const test = require('node:test');
const assert = require('node:assert');
const L = require('../logica.js');

test('no hay códigos repetidos y están ordenados', () => {
  const cs = L.CODIGOS.map(x => x.c);
  assert.strictEqual(new Set(cs).size, cs.length);
  assert.deepStrictEqual(cs, [...cs].sort((a, b) => a - b));
});

test('todos los códigos tienen los campos completos y familia válida', () => {
  for (const x of L.CODIGOS) {
    for (const k of ['n', 'd', 'u', 'cs', 't', 'r']) assert.ok(x[k] && x[k].length >= 2, x.c + ' sin ' + k);
    assert.ok(L.FAMILIAS[L.familia(x.c)], 'familia de ' + x.c);
  }
});

test('todas las situaciones apuntan a un código existente', () => {
  for (const s of L.SITUACIONES) assert.ok(L.porCodigo(s.c), s.s);
});

test('buscar por número, por nombre y sin acentos', () => {
  assert.deepStrictEqual(L.buscar('40').map(x => x.c).slice(0, 3), [400, 401, 403]);
  assert.strictEqual(L.buscar('404')[0].n, 'Not Found');
  assert.ok(L.buscar('autenticacion').some(x => x.c === 401));
  assert.ok(L.buscar('TIMEOUT').some(x => x.c === 504));
  assert.strictEqual(L.buscar('zzzz').length, 0);
});

test('filtrar por familia', () => {
  assert.ok(L.buscar('', 5).every(x => x.c >= 500));
  assert.strictEqual(L.buscar('', 2).length, L.CODIGOS.filter(x => x.c < 300 && x.c >= 200).length);
});

test('código desconocido se explica por su familia', () => {
  assert.match(L.explicarDesconocido(418), /culpa del cliente/i);
  assert.strictEqual(L.explicarDesconocido(99), null);
  assert.strictEqual(L.explicarDesconocido('abc'), null);
});
