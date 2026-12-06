const test = require('node:test');
const assert = require('node:assert');
const L = require('../logica.js');
const d = (a, b, o) => L.diff(a, b, o);

test('iguales no da diferencias, sin importar el orden de las claves', () => {
  assert.deepStrictEqual(d({ a: 1, b: [1, 2] }, { b: [1, 2], a: 1 }), []);
});

test('agregado, quitado y cambiado con su ruta', () => {
  const r = d({ a: 1, b: 2, c: { x: 'hola' } }, { a: 1, c: { x: 'chau' }, z: true });
  assert.deepStrictEqual(r.map(x => [x.ruta, x.tipo]).sort(), [['$.b', 'quitado'], ['$.c.x', 'cambiado'], ['$.z', 'agregado']]);
});

test('rutas con índices y claves raras', () => {
  const r = d({ l: [{ id: 1 }], 'a-b': 1 }, { l: [{ id: 2 }], 'a-b': 2 });
  assert.deepStrictEqual(r.map(x => x.ruta).sort(), ['$.l[0].id', '$["a-b"]']);
});

test('listas de distinto largo', () => {
  const r = d([1, 2, 3], [1, 2]);
  assert.deepStrictEqual(r, [{ ruta: '$[2]', tipo: 'quitado', antes: 3 }]);
});

test('cambio de tipo y avisos útiles', () => {
  assert.match(d({ n: '5' }, { n: 5 })[0].aviso, /texto y el otro como número/);
  assert.match(d({ n: null }, { n: 3 })[0].aviso, /null a un valor/);
  assert.strictEqual(d({ n: 'a' }, { n: 1 })[0].aviso, undefined);
});

test('avisos de espacios y mayúsculas', () => {
  assert.match(d({ s: 'Hola' }, { s: 'hola' })[0].aviso, /mayúsculas/);
  assert.match(d({ s: 'x ' }, { s: 'x' })[0].aviso, /espacios/);
});

test('ignorar orden de las listas', () => {
  assert.strictEqual(d([1, 2, 3], [3, 1, 2]).length > 0, true);
  assert.deepStrictEqual(d([1, 2, 3], [3, 1, 2], { ignorarOrden: true }), []);
  assert.deepStrictEqual(d({ l: [{ a: 1 }, { b: 2 }] }, { l: [{ b: 2 }, { a: 1 }] }, { ignorarOrden: true }), []);
});

test('parsear: errores con posición y pistas', () => {
  assert.match(L.parsear('').error, /vacío/);
  assert.match(L.parsear('{"a":1,}').error, /coma de más/);
  assert.match(L.parsear("{'a':1}").error, /comillas dobles/);
  assert.match(L.parsear('{"a": 1 // x\n}').error, /comentarios/);
  assert.deepStrictEqual(L.parsear('\uFEFF {"a":1}').valor, { a: 1 });
});

test('resumen cuenta por tipo', () => {
  const r = L.resumen(d({ a: 1, b: 2 }, { a: 2, c: 3 }));
  assert.deepStrictEqual(r, { agregado: 1, quitado: 1, cambiado: 1, tipo: 0, total: 3 });
});

test('mostrar recorta valores largos', () => {
  assert.ok(L.mostrar('x'.repeat(500)).length <= 121);
});
