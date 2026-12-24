"""Baja los niveles medidos (INA, a5) y el viento ERA5 (Open-Meteo) y arma eventos.json y ../observado.js.
Uso:  py -3 validacion/bajar.py   (tarda unos minutos; son datos públicos, sin clave)

Regla de selección de eventos, fijada de antemano: todo pico de Buenos Aires de 2,80 m o más desde 2018,
separado al menos 5 días del anterior elegido, con 80 % o más de horas medidas en Oyarvide y en Buenos Aires."""
import datetime as dt
import json
import pathlib
import time
import urllib.request

AQUI = pathlib.Path(__file__).resolve().parent
INA = 'https://alerta.ina.gob.ar/a5/obs/puntual/series/{}/observaciones?timestart={}-01-01&timeend={}-01-01'
METEO = ('https://archive-api.open-meteo.com/v1/archive?latitude=-35&longitude=-57&start_date={}&end_date={}'
         '&hourly=wind_speed_10m,wind_direction_10m&timezone=America%2FArgentina%2FBuenos_Aires')
SERIES = {'oyarvide': 3312, 'laplata': 3314, 'riachuelo': 85, 'sanfernando': 52}
AR = dt.timezone(dt.timedelta(hours=-3))


def bajar(url):
    return json.load(urllib.request.urlopen(url, timeout=120))


def horas(serie_id):
    d = {}
    for anio in range(2018, 2027):
        for x in bajar(INA.format(serie_id, anio, anio + 1)):
            if x.get('valor') is not None and -2 < float(x['valor']) < 6:
                t = dt.datetime.fromisoformat(x['timestart'].replace('Z', '+00:00'))
                d[round(t.timestamp() / 3600)] = float(x['valor'])
    return d


def viento(a, b):
    """Viento horario ERA5 entre las horas a y b (en horas desde 1970)."""
    d0 = dt.datetime.fromtimestamp(a * 3600, AR).date()
    d1 = dt.datetime.fromtimestamp(b * 3600, AR).date()
    w = bajar(METEO.format(d0, d1))['hourly']
    w0 = int(dt.datetime.fromisoformat(w['time'][0] + '-03:00').timestamp() // 3600)
    time.sleep(1)
    return [w['wind_speed_10m'][i - w0] for i in range(a, b)], [w['wind_direction_10m'][i - w0] for i in range(a, b)]


def main():
    s = {k: horas(v) for k, v in SERIES.items()}
    # Errores evidentes de Buenos Aires (p. ej. 5,40 m con San Fernando y La Plata en menos de 2 m):
    # se descarta la hora si difiere más de 1 m de los dos vecinos.
    ba = s['riachuelo']
    malas = [h for h, v in ba.items()
             if h in s['sanfernando'] and h in s['laplata']
             and abs(v - s['sanfernando'][h]) > 1 and abs(v - s['laplata'][h]) > 1]
    for h in malas:
        del ba[h]
    media = {k: round(sum(v.values()) / len(v), 3) for k, v in s.items()}

    picos = []
    for h, v in sorted(((h, v) for h, v in ba.items() if v >= 2.8), key=lambda p: -p[1]):
        if all(abs(h - p) > 120 for p in picos):
            picos.append(h)

    def tramo(k, a, b):
        return [round(s[k][i], 2) if i in s[k] else None for i in range(a, b)]

    eventos = []
    for h in sorted(picos):
        a, b = h - 120, h + 36
        if any(sum(i in s[k] for i in range(a + 48, b)) < 0.8 * (b - a - 48) for k in ('oyarvide', 'riachuelo')):
            continue
        vel, di = viento(a, b)
        eventos.append({'fecha': str(dt.datetime.fromtimestamp(h * 3600, AR).date()), 'vel': vel, 'dir': di,
                        'obs': {k: tramo(k, a, b) for k in s}})
        print(eventos[-1]['fecha'])
    (AQUI / 'eventos.json').write_text(json.dumps({'media': media, 'horasDescartadas': len(malas), 'eventos': eventos},
                                                  separators=(',', ':')), encoding='utf-8')

    # Diciembre de 2023, alineado con la serie ERA5 de era5.js (desde el 14/12 a las 0 h, 168 horas).
    a = int(dt.datetime(2023, 12, 14, tzinfo=AR).timestamp() // 3600)
    caso = {'desde': '2023-12-14', 'obs': {k: tramo(k, a, a + 168) for k in s}}
    (AQUI.parent / 'observado.js').write_text(
        '/* Alturas medidas (m sobre el cero de cada mareógrafo), una por hora en hora argentina, publicadas por el\n'
        '   INA: https://alerta.ina.gob.ar/ (series 3312 Torre Oyarvide, 3314 La Plata, 85 Buenos Aires, 52 San\n'
        '   Fernando). "media" es el promedio desde 2018. Archivo generado por validacion/bajar.py. */\n'
        '(function (raiz) {\n  \'use strict\';\n'
        f'  const api = {{ media: {json.dumps(media)},\n    casos: {{ \'2023\': {json.dumps(caso, separators=(",", ":"))} }} }};\n'
        '  if (typeof module !== \'undefined\' && module.exports) module.exports = api;\n'
        '  else raiz.SudestadaObservado = api;\n})(this);\n', encoding='utf-8')
    print(len(eventos), 'eventos; horas descartadas:', len(malas), media)


if __name__ == '__main__':
    main()
