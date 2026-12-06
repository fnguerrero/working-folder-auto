// JSON diff en criollo: compara dos JSON y lista las diferencias por ruta. Sin dependencias.
(function (root) {
  'use strict';

  function parsear(texto) {
    var t = String(texto == null ? '' : texto).replace(/^\uFEFF/, '').trim();
    if (!t) return { error: 'Está vacío.' };
    try { return { valor: JSON.parse(t) }; } catch (e) {
      var m = /position (\d+)/.exec(e.message), extra = '';
      if (m) {
        var pos = Number(m[1]), antes = t.slice(0, pos), linea = antes.split('\n').length, col = pos - antes.lastIndexOf('\n');
        extra = ' (línea ' + linea + ', columna ' + col + ')';
      }
      var pista = '';
      if (/,\s*[}\]]/.test(t)) pista = ' Pista: hay una coma de más antes de un cierre.';
      else if (/'[^']*'\s*:/.test(t)) pista = ' Pista: JSON pide comillas dobles, no simples.';
      else if (/\/\/|\/\*/.test(t)) pista = ' Pista: JSON no admite comentarios.';
      return { error: 'JSON inválido' + extra + '.' + pista };
    }
  }

  function tipoDe(v) {
    if (v === null) return 'null';
    if (Array.isArray(v)) return 'array';
    return typeof v; // object, string, number, boolean
  }

  var NOMBRE_TIPO = { 'null': 'null', array: 'lista', object: 'objeto', string: 'texto', number: 'número', boolean: 'booleano' };

  function ruta(base, clave) {
    if (typeof clave === 'number') return base + '[' + clave + ']';
    return /^[A-Za-z_$][\w$]*$/.test(clave) ? base + '.' + clave : base + '["' + clave.replace(/"/g, '\\"') + '"]';
  }

  function canon(v) {
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}';
    return JSON.stringify(v);
  }

  function iguales(a, b, o) { return canon(ordenar(a, o)) === canon(ordenar(b, o)); }

  // Con ignorarOrden las listas se comparan como conjuntos (se ordenan por su forma canónica).
  function ordenar(v, o) {
    if (!o || !o.ignorarOrden) return v;
    if (Array.isArray(v)) return v.map(function (x) { return ordenar(x, o); }).sort(function (x, y) { var a = canon(x), b = canon(y); return a < b ? -1 : a > b ? 1 : 0; });
    if (v && typeof v === 'object') { var r = {}; Object.keys(v).forEach(function (k) { r[k] = ordenar(v[k], o); }); return r; }
    return v;
  }

  // Devuelve [{ruta, tipo: 'agregado'|'quitado'|'cambiado'|'tipo', antes, despues, aviso?}]
  function diff(a, b, opciones) {
    var o = opciones || {}, out = [];
    a = ordenar(a, o); b = ordenar(b, o);
    (function rec(x, y, r) {
      var tx = tipoDe(x), ty = tipoDe(y);
      if (tx !== ty) {
        var d = { ruta: r, tipo: 'tipo', antes: x, despues: y };
        if ((tx === 'string' && ty === 'number' && String(Number(x)) === x) || (tx === 'number' && ty === 'string' && String(Number(y)) === y)) d.aviso = 'Es el mismo valor, pero uno viaja como texto y el otro como número.';
        else if (tx === 'null' || ty === 'null') d.aviso = 'Pasó de ' + (tx === 'null' ? 'null a un valor' : 'un valor a null') + ': ojo con los deserializadores que no esperan null.';
        out.push(d); return;
      }
      if (tx === 'object') {
        var ks = {}; Object.keys(x).forEach(function (k) { ks[k] = 1; }); Object.keys(y).forEach(function (k) { ks[k] = 1; });
        Object.keys(ks).forEach(function (k) {
          var ex = Object.prototype.hasOwnProperty.call(x, k), ey = Object.prototype.hasOwnProperty.call(y, k);
          if (ex && !ey) out.push({ ruta: ruta(r, k), tipo: 'quitado', antes: x[k] });
          else if (!ex && ey) out.push({ ruta: ruta(r, k), tipo: 'agregado', despues: y[k] });
          else rec(x[k], y[k], ruta(r, k));
        });
        return;
      }
      if (tx === 'array') {
        var n = Math.max(x.length, y.length);
        for (var i = 0; i < n; i++) {
          if (i >= x.length) out.push({ ruta: ruta(r, i), tipo: 'agregado', despues: y[i] });
          else if (i >= y.length) out.push({ ruta: ruta(r, i), tipo: 'quitado', antes: x[i] });
          else rec(x[i], y[i], ruta(r, i));
        }
        return;
      }
      if (x !== y && !(tx === 'number' && isNaN(x) && isNaN(y))) {
        var c = { ruta: r, tipo: 'cambiado', antes: x, despues: y };
        if (tx === 'string' && x.trim() === y.trim()) c.aviso = 'Solo cambian los espacios al principio o al final.';
        else if (tx === 'string' && x.toLowerCase() === y.toLowerCase()) c.aviso = 'Solo cambian las mayúsculas.';
        out.push(c);
      }
    })(a, b, '$');
    return out;
  }

  function resumen(difs) {
    var r = { agregado: 0, quitado: 0, cambiado: 0, tipo: 0, total: difs.length };
    difs.forEach(function (d) { r[d.tipo]++; });
    return r;
  }

  function mostrar(v) {
    var s = JSON.stringify(v);
    if (s === undefined) return '';
    return s.length > 120 ? s.slice(0, 117) + '…' : s;
  }

  var api = { parsear: parsear, diff: diff, resumen: resumen, mostrar: mostrar, tipoDe: tipoDe, NOMBRE_TIPO: NOMBRE_TIPO, iguales: iguales };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.JsonDiff = api;
})(typeof self !== 'undefined' ? self : this);
