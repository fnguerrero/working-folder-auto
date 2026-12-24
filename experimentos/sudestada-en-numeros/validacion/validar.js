/* Compara el modelo con lo medido en todos los eventos de eventos.json.  Uso: node validacion/validar.js */
'use strict';
const S = require('../logica.js');
const D = require('./eventos.json');
const PUNTOS = [['laplata', 230], ['riachuelo', 280], ['sanfernando', 306]];

const pico = (a, desde) => a.reduce((m, v, i) => (i >= desde && v !== null && v > m ? v : m), -Infinity);

/* Por evento y lugar: diferencia (modelo − medido) del pico, en cuatro variantes. */
function validar(km0) {
  const dif = {};
  const anotar = (punto, variante, v) => ((dif[punto] = dif[punto] || {})[variante] = dif[punto][variante] || []).push(v);
  for (const e of D.eventos) {
    const viento = S.vientoSerie(e.vel, e.dir);
    const horas = e.obs.oyarvide.length - 1;
    const puntos = PUNTOS.map(([id, km]) => ({ id, km }));
    const borde = { km: km0, nivel: S.serie(e.obs.oyarvide), media: D.media.oyarvide };
    const con = S.simular({ horas, previo: 0, cada: 1, sinPerfil: true, caudal: 0, viento, borde, puntos });
    const sin = S.simular({ horas, previo: 0, cada: 1, sinPerfil: true, caudal: 0, borde, puntos });
    for (const [id, km] of PUNTOS) {
      if (e.obs[id].slice(72).filter(v => v !== null).length < 60) continue;
      const medido = pico(e.obs[id], 72);
      const libre = S.rangoPorFase({ horas: horas - 48, previo: 48, viento: t => viento(t + 48) }, km, 4).medio;
      anotar(id, 'libre', libre - medido);
      anotar(id, 'borde', D.media[id] + pico(con.niveles[id], 72) - medido);
      anotar(id, 'sinViento', D.media[id] + pico(sin.niveles[id], 72) - medido);
      anotar(id, 'oyarvide', D.media[id] + pico(e.obs.oyarvide, 72) - D.media.oyarvide - medido);
    }
  }
  const res = {};
  for (const id in dif) {
    res[id] = {};
    for (const v in dif[id]) {
      const a = dif[id][v];
      res[id][v] = { n: a.length, sesgo: a.reduce((x, y) => x + y, 0) / a.length,
        errorAbs: a.reduce((x, y) => x + Math.abs(y), 0) / a.length };
    }
  }
  return res;
}

module.exports = { validar, eventos: D.eventos.length };

if (require.main === module) {
  console.log(D.eventos.length, 'eventos,', D.eventos[0].fecha, 'a', D.eventos[D.eventos.length - 1].fecha);
  for (const km of [130, 155, 180]) {
    console.log('\nBorde medido en el km', km);
    const r = validar(km);
    for (const id in r) {
      console.log(' ', id, Object.entries(r[id]).map(([v, x]) =>
        `${v}: n=${x.n} sesgo ${x.sesgo.toFixed(2)} error ${x.errorAbs.toFixed(2)}`).join(' | '));
    }
  }
}
