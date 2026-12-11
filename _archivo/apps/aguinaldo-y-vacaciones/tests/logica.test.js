const test = require('node:test'), assert = require('node:assert/strict');
const H = require('../logica.js');
const r2 = (n) => Math.round(n * 100) / 100;

test('aguinaldo completo: mitad de la mejor remuneración', () => {
  const r = H.aguinaldo({ anio: 2026, semestre: 2, ingreso: '2020-03-01', mejorRemuneracion: 1200000 });
  assert.equal(r.monto, 600000); assert.ok(r.completo); assert.equal(r.fechaPago, '2026-12-18');
  assert.equal(H.aguinaldo({ anio: 2026, semestre: 1, ingreso: '2020-03-01', mejorRemuneracion: 1 }).fechaPago, '2026-06-30');
});
test('aguinaldo proporcional: ingreso el 1/9 trabaja 122 días del 2.º semestre', () => {
  const r = H.aguinaldo({ anio: 2026, semestre: 2, ingreso: '2026-09-01', mejorRemuneracion: 900000 });
  assert.equal(r.diasTrabajados, 122);
  assert.equal(r.monto, r2(450000 * 122 / 180));
});
test('aguinaldo con egreso a mitad del semestre', () => {
  const r = H.aguinaldo({ anio: 2026, semestre: 1, ingreso: '2020-01-01', egreso: '2026-03-31', mejorRemuneracion: 360000 });
  assert.equal(r.diasTrabajados, 90); assert.equal(r.monto, 90000);
});
test('aguinaldo sin días en el semestre da 0', () => {
  assert.equal(H.aguinaldo({ anio: 2026, semestre: 1, ingreso: '2026-08-01', mejorRemuneracion: 100 }).monto, 0);
});
test('días de vacaciones por antigüedad: "excede" de 5, 10 y 20 años al 31/12', () => {
  assert.equal(H.diasPorAntiguedad('2022-06-01', 2026), 14);
  assert.equal(H.diasPorAntiguedad('2021-12-31', 2026), 14); // 5 años justos no exceden
  assert.equal(H.diasPorAntiguedad('2021-12-30', 2026), 21);
  assert.equal(H.diasPorAntiguedad('2016-01-01', 2026), 28);
  assert.equal(H.diasPorAntiguedad('2005-01-01', 2026), 35);
  assert.equal(H.diasPorAntiguedad('2027-01-01', 2026), 0);
});
test('vacaciones: pago = sueldo / 25 por día', () => {
  const r = H.vacaciones({ anio: 2026, ingreso: '2019-05-01', sueldo: 1000000 });
  assert.equal(r.dias, 21); assert.equal(r.valorDia, 40000); assert.equal(r.pago, 840000);
});
test('vacaciones: menos de medio año trabajado, 1 día cada 20 hábiles', () => {
  const r = H.vacaciones({ anio: 2026, ingreso: '2026-09-01', sueldo: 500000 });
  assert.ok(r.proporcionalPorMedioAnio);
  assert.equal(r.dias, Math.floor(r.diasTrabajados / 20));
  assert.ok(r.dias >= 4 && r.dias <= 5);
});
test('vacaciones: ingreso en el primer semestre da el año completo', () => {
  assert.equal(H.vacaciones({ anio: 2026, ingreso: '2026-03-02', sueldo: 250000 }).dias, 14);
});
test('liquidación final: todos los rubros a mano', () => {
  // egreso 15/05/2026, ingreso 2023-01-10 (14 días), sueldo 300.000
  const r = H.liquidacionFinal({ ingreso: '2023-01-10', egreso: '2026-05-15', sueldo: 300000, vacacionesTomadas: 0 });
  assert.equal(r.diasMes, 15); assert.equal(r.mes, 150000);
  assert.equal(r.sac.diasTrabajados, 135); assert.equal(r.sac.monto, 150000 * 135 / 180);
  assert.equal(r.diasAnio, 135); assert.equal(r.vacacionesProporcionales, r2(14 * 135 / 365));
  assert.equal(r.vacaciones, r2(r.vacacionesProporcionales * 12000));
  assert.equal(r.sacSobreVacaciones, r2(r.vacaciones / 12));
  assert.equal(r.total, r2(r.mes + r.sac.monto + r.vacaciones + r.sacSobreVacaciones));
});
test('liquidación final: vacaciones tomadas descuentan y nunca dan negativo', () => {
  const base = { ingreso: '2023-01-10', egreso: '2026-05-15', sueldo: 300000 };
  assert.equal(H.liquidacionFinal({ ...base, vacacionesTomadas: 14 }).vacaciones, 0);
  assert.ok(H.liquidacionFinal({ ...base, vacacionesTomadas: 14 }).excedeTomadas);
});
test('liquidación final sin egreso da null; fecha inválida no explota', () => {
  assert.equal(H.liquidacionFinal({ sueldo: 1 }), null);
  assert.equal(H.fecha('2026-02-31'), null);
});
test('pesos y fecha corta en formato es-AR', () => {
  assert.match(H.pesos(1234567.5), /^\$1\.234\.567,50$/);
  assert.equal(H.fechaCorta('2026-12-18'), '18/12/2026');
});
