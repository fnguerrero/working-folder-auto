const test = require('node:test');
const assert = require('node:assert');
const M = require('../logica.js');
const l = (fecha, valor) => ({ fecha, valor });

test('numero acepta coma y punto y rechaza basura', () => {
  assert.strictEqual(M.numero('1234,5'), 1234.5);
  assert.strictEqual(M.numero(' 12.3 '), 12.3);
  for (const s of ['', '-1', '1.234,5', 'abc']) assert.ok(Number.isNaN(M.numero(s)), s);
});
test('fechas inválidas', () => {
  assert.ok(Number.isNaN(M.dia('2027-02-30')));
  assert.strictEqual(M.dia('2027-03-01') - M.dia('2027-02-28'), 1);
});
test('validar no deja que el medidor vuelva para atrás', () => {
  const base = [l('2027-01-01', 100), l('2027-01-11', 200)];
  assert.match(M.validar(base, l('2027-01-15', 150)), /menor/);
  assert.match(M.validar(base, l('2027-01-05', 250)), /mayor/);
  assert.strictEqual(M.validar(base, l('2027-01-05', 150)), null);
  assert.strictEqual(M.validar(base, l('2027-01-11', 210)), null); // corrige la del mismo día
});
test('tramos ordena y calcula por día', () => {
  const t = M.tramos([l('2027-01-11', 200), l('2027-01-01', 100)]);
  assert.strictEqual(t.length, 1);
  assert.strictEqual(t[0].porDia, 10);
});
test('proyección desde el inicio del período', () => {
  const p = M.proyectar([l('2027-01-01', 100), l('2027-01-11', 200)], '2027-01-01', 30);
  assert.strictEqual(p.total, 300);
  assert.strictEqual(p.restan, 20);
  assert.strictEqual(p.cierre, '2027-01-31');
  assert.strictEqual(p.parcial, false);
});
test('interpola cuando el período empieza entre dos lecturas', () => {
  const p = M.proyectar([l('2027-01-01', 0), l('2027-01-11', 100), l('2027-01-21', 300)], '2027-01-06', 30);
  assert.strictEqual(p.consumido, 250);
  assert.strictEqual(p.dias, 15);
});
test('inicio anterior a la primera lectura se estima y se avisa', () => {
  const p = M.proyectar([l('2027-01-11', 100), l('2027-01-21', 200)], '2027-01-01', 30);
  assert.strictEqual(p.total, 300);
  assert.strictEqual(p.parcial, true);
});
test('período vencido no proyecta hacia atrás y sin datos devuelve null', () => {
  const p = M.proyectar([l('2027-01-01', 0), l('2027-02-10', 400)], '2027-01-01', 30);
  assert.strictEqual(p.vencido, true);
  assert.strictEqual(p.total, 400);
  assert.strictEqual(M.proyectar([l('2027-01-01', 0)], '2027-01-01', 30), null);
  assert.strictEqual(M.proyectar([l('2027-01-01', 0), l('2027-01-02', 1)], '2027-02-01', 30), null);
});
test('costo con fijo e impuestos', () => {
  assert.strictEqual(M.costo(100, 2, 50, 20), 300);
});
