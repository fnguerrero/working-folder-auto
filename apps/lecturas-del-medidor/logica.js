(function (g) {
  'use strict';
  const DIA = 86400000;

  function dia(fecha) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha || '');
    if (!m) return NaN;
    const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    return new Date(t).toISOString().slice(0, 10) === fecha ? t / DIA : NaN;
  }
  const fechaDe = n => new Date(n * DIA).toISOString().slice(0, 10);

  // Acepta "1234,5" o "1234.5"; sin separador de miles (los medidores no lo usan).
  function numero(texto) {
    const s = String(texto).trim().replace(',', '.');
    return /^\d+(\.\d+)?$/.test(s) ? Number(s) : NaN;
  }

  const ordenar = l => [...l].sort((a, b) => dia(a.fecha) - dia(b.fecha));

  // Devuelve el motivo por el que no se puede sumar la lectura, o null.
  function validar(lecturas, nueva) {
    if (Number.isNaN(dia(nueva.fecha))) return 'Poné una fecha válida.';
    if (!Number.isFinite(nueva.valor) || nueva.valor < 0) return 'El número del medidor tiene que ser positivo.';
    const otras = ordenar(lecturas).filter(l => l.fecha !== nueva.fecha);
    const antes = otras.filter(l => dia(l.fecha) < dia(nueva.fecha)).pop();
    const despues = otras.find(l => dia(l.fecha) > dia(nueva.fecha));
    if (antes && nueva.valor < antes.valor) return `Es menor que la lectura del ${antes.fecha} (${antes.valor}). Revisá el número.`;
    if (despues && nueva.valor > despues.valor) return `Es mayor que la lectura del ${despues.fecha} (${despues.valor}). Revisá el número.`;
    return null;
  }

  function tramos(lecturas) {
    const l = ordenar(lecturas);
    return l.slice(1).map((b, i) => {
      const a = l[i], dias = dia(b.fecha) - dia(a.fecha), consumo = b.valor - a.valor;
      return { desde: a.fecha, hasta: b.fecha, dias, consumo, porDia: consumo / dias };
    });
  }

  // Valor del medidor en un día, repartiendo parejo entre las dos lecturas que lo rodean.
  function valorEn(l, n) {
    for (let i = 1; i < l.length; i++) {
      const a = dia(l[i - 1].fecha), b = dia(l[i].fecha);
      if (n >= a && n <= b) return l[i - 1].valor + (l[i].valor - l[i - 1].valor) * (n - a) / (b - a);
    }
    return null;
  }

  // inicio: fecha de la última lectura de la factura; diasPeriodo: cuánto dura el período.
  function proyectar(lecturas, inicio, diasPeriodo) {
    const l = ordenar(lecturas);
    if (l.length < 2 || Number.isNaN(dia(inicio)) || !(diasPeriodo > 0)) return null;
    const ultima = l[l.length - 1], fin = dia(ultima.fecha);
    const desde = Math.max(dia(inicio), dia(l[0].fecha));
    const dias = fin - desde;
    if (dias <= 0) return null;
    const consumido = ultima.valor - valorEn(l, desde);
    const porDia = consumido / dias;
    const cierre = dia(inicio) + diasPeriodo;
    const restan = Math.max(0, cierre - fin);
    // Lo anterior a la primera lectura también se estima con el mismo ritmo.
    const total = porDia * Math.max(diasPeriodo, fin - dia(inicio));
    return { porDia, dias, consumido, total, restan, cierre: fechaDe(cierre), vencido: fin > cierre,
      parcial: desde > dia(inicio) };
  }

  // Sin impuestos discriminados: porcentaje único sobre cargo fijo + consumo.
  function costo(consumo, precio, fijo, impuestos) {
    return (consumo * (precio || 0) + (fijo || 0)) * (1 + (impuestos || 0) / 100);
  }

  const api = { dia, fechaDe, numero, ordenar, validar, tramos, proyectar, costo };
  if (typeof module !== 'undefined') module.exports = api; else g.Medidor = api;
})(this);
