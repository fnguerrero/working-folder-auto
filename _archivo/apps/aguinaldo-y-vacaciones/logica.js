(function (root) {
  'use strict';
  var DIA = 86400000;

  function fecha(s) {
    if (s instanceof Date) return s;
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    if (!m) return null;
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return d.getUTCMonth() === +m[2] - 1 ? d : null;
  }
  function iso(d) { return d.toISOString().slice(0, 10); }
  function dias(a, b) { return Math.round((b - a) / DIA) + 1; } // inclusive
  function num(v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; }
  function redondear(n) { return Math.round(n * 100) / 100; }
  function sumarAnios(d, n) { return new Date(Date.UTC(d.getUTCFullYear() + n, d.getUTCMonth(), d.getUTCDate())); }

  // SAC (aguinaldo): 50% de la mejor remuneración mensual del semestre, proporcional a los días trabajados sobre 180.
  function aguinaldo(e) {
    var anio = Math.floor(num(e.anio)), sem = e.semestre === 2 || e.semestre === '2' ? 2 : 1;
    var ing = fecha(e.ingreso), egr = fecha(e.egreso);
    var ini = Date.UTC(anio, sem === 1 ? 0 : 6, 1), fin = Date.UTC(anio, sem === 1 ? 5 : 11, sem === 1 ? 30 : 31);
    var desde = ing && ing.getTime() > ini ? ing.getTime() : ini;
    var hasta = egr && egr.getTime() < fin ? egr.getTime() : fin;
    var trabajados = hasta >= desde ? dias(desde, hasta) : 0;
    var proporcion = Math.min(1, trabajados / 180);
    var mejor = num(e.mejorRemuneracion);
    return {
      semestre: sem, anio: anio, desde: iso(new Date(desde)), hasta: iso(new Date(hasta)),
      diasTrabajados: trabajados, proporcion: proporcion, completo: proporcion >= 1,
      mejorRemuneracion: mejor, aguinaldoCompleto: redondear(mejor / 2),
      monto: redondear(mejor / 2 * proporcion),
      fechaPago: iso(new Date(Date.UTC(anio, sem === 1 ? 5 : 11, sem === 1 ? 30 : 18)))
    };
  }

  // Art. 150 LCT: 14, 21, 28 o 35 días corridos según la antigüedad al 31 de diciembre ("excede" de 5, 10 y 20 años).
  function diasPorAntiguedad(ingreso, anio) {
    var ing = fecha(ingreso); if (!ing) return 0;
    var ref = new Date(Date.UTC(anio, 11, 31));
    if (ref < ing) return 0;
    if (ref > sumarAnios(ing, 20)) return 35;
    if (ref > sumarAnios(ing, 10)) return 28;
    if (ref > sumarAnios(ing, 5)) return 21;
    return 14;
  }

  function habiles(a, b) { // lunes a viernes entre a y b inclusive (sin feriados)
    var n = 0;
    for (var t = a.getTime(); t <= b.getTime(); t += DIA) { var w = new Date(t).getUTCDay(); if (w !== 0 && w !== 6) n++; }
    return n;
  }

  // Vacaciones del año: días según antigüedad; si trabajó menos de la mitad de los días hábiles del año
  // (art. 151), 1 día cada 20 trabajados. Pago (art. 155): sueldo mensual / 25 por día.
  function vacaciones(e) {
    var anio = Math.floor(num(e.anio)), ing = fecha(e.ingreso), sueldo = num(e.sueldo);
    var r = { anio: anio, sueldo: sueldo, valorDia: redondear(sueldo / 25), proporcionalPorMedioAnio: false };
    if (!ing) { r.dias = 0; r.pago = 0; return r; }
    var inicioAnio = new Date(Date.UTC(anio, 0, 1)), finAnio = new Date(Date.UTC(anio, 11, 31));
    var desde = ing > inicioAnio ? ing : inicioAnio;
    var habilesAnio = habiles(inicioAnio, finAnio), habilesTrab = desde > finAnio ? 0 : habiles(desde, finAnio);
    r.antiguedadDias = diasPorAntiguedad(e.ingreso, anio);
    if (habilesTrab * 2 < habilesAnio) {
      r.proporcionalPorMedioAnio = true;
      r.diasTrabajados = habilesTrab;
      r.dias = Math.floor(habilesTrab / 20);
    } else r.dias = r.antiguedadDias;
    r.pago = redondear(r.dias * r.valorDia);
    return r;
  }

  // Liquidación final básica (sin indemnización): días del mes, SAC proporcional del semestre,
  // vacaciones no gozadas proporcionales (art. 156) y el SAC sobre esas vacaciones (1/12).
  function liquidacionFinal(e) {
    var egr = fecha(e.egreso), ing = fecha(e.ingreso), sueldo = num(e.sueldo);
    if (!egr) return null;
    var anio = egr.getUTCFullYear(), sem = egr.getUTCMonth() < 6 ? 1 : 2;
    var diasMes = egr.getUTCDate();
    var mes = redondear(sueldo / 30 * Math.min(30, diasMes));
    var sac = aguinaldo({ anio: anio, semestre: sem, ingreso: e.ingreso, egreso: e.egreso, mejorRemuneracion: num(e.mejorRemuneracion) || sueldo });
    var inicioAnio = Date.UTC(anio, 0, 1);
    var desdeAnio = ing && ing.getTime() > inicioAnio ? ing.getTime() : inicioAnio;
    var diasAnio = dias(desdeAnio, egr.getTime());
    var corresponden = diasPorAntiguedad(e.ingreso, anio);
    var proporcionales = Math.max(0, redondear(corresponden * diasAnio / 365));
    var tomados = num(e.vacacionesTomadas);
    var noGozadas = Math.max(0, redondear(proporcionales - tomados));
    var vac = redondear(noGozadas * sueldo / 25);
    var sacVac = redondear(vac / 12);
    return {
      diasMes: Math.min(30, diasMes), mes: mes, sac: sac,
      diasAnio: diasAnio, vacacionesCorresponden: corresponden, vacacionesProporcionales: proporcionales,
      vacacionesTomadas: tomados, vacacionesNoGozadas: noGozadas, vacaciones: vac, sacSobreVacaciones: sacVac,
      excedeTomadas: tomados > proporcionales,
      total: redondear(mes + sac.monto + vac + sacVac)
    };
  }

  function pesos(n) {
    return '$' + n.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function fechaCorta(s) { var p = String(s).split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }

  var api = { fecha: fecha, aguinaldo: aguinaldo, diasPorAntiguedad: diasPorAntiguedad, vacaciones: vacaciones, liquidacionFinal: liquidacionFinal, pesos: pesos, fechaCorta: fechaCorta };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Haberes = api;
})(typeof self !== 'undefined' ? self : this);
