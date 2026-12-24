# La sudestada en números

Simulador de juguete del Río de la Plata: se mueve el viento, la marea y la descarga de los ríos y se ve cómo sube el nivel
en Tigre, San Fernando, el Riachuelo y La Plata, y cuánta agua entra a una casa sobre pilotes como la de Martín, de la novela
[Sudestada](../../escritos/sudestada/). Pedido: https://github.com/fnguerrero/working-folder-auto/issues/17

**Ver:** https://fnguerrero.github.io/working-folder-auto/experimentos/sudestada-en-numeros/

**Estado:** terminado como juguete explicativo (2026-12-24). No pronostica: sin la altura medida río afuera queda corto (ver abajo).

**No sirve para decidir nada.** Ante una crecida valen los avisos del Servicio de Hidrografía Naval, el SMN y Prefectura.

## Qué hay

- Mapa esquemático animado, rosa de vientos, reloj y corte longitudinal.
- Curvas en los cuatro puntos, con viento y con marea sola.
- La casa sobre pilotes (1,80 m, de la novela; la altura del terreno es inventada).
- Cuatro casos históricos (1989, 2013, 2014, 2023) con el dato publicado al lado del modelo, y un cálculo inverso
  («cuánto viento haría falta»).
- `logica.js` (modelo, sin dependencias), `casos.js` (datos y fuentes), `era5.js` (viento del reanálisis), `observado.js` (alturas medidas de diciembre de 2023), `index.html` (interfaz). Abre también como archivo local.
- `validacion/`: `bajar.py` (baja y arma los datos), `eventos.json` (34 crecidas) y `validar.js` (la tabla de abajo).

## El modelo

Aguas poco profundas en una dimensión, 320 km de Punta Rasa a la cabecera, 80 tramos, paso de 120 s, esquema escalonado
adelante-atrás con fricción semi-implícita. No incluye la advección de cantidad de movimiento.

| Parámetro | Valor | De dónde sale |
|---|---|---|
| Largo y anchos | 320 km; 220 km en la boca a 12 km | Redondeo propio; largo y boca comparables con Wikipedia (325 km, 219 km) |
| Profundidades | 15 m a 4,5 m | Supuestas (Wikipedia da media 13 m, mínima 0,6 m, máxima 25 m) |
| Arrastre del viento | tipo Wu (1982), tope 0,0028 | Fórmula conocida, citada de memoria: no se abrió la publicación |
| Fricción de fondo | 0,0022 | Supuesta |
| Respuesta del océano en la boca | 0,8 m/Pa, 9 h de demora, máximo con viento de 150° | Supuesta por completo |
| Marea en la boca | 0,28 m semidiurna más 25 % diurna | Ajustada para una amplitud como la del rango habitual publicado (0,30 a 1,29 m, Es Nota) |
| Cero | 0,77 m más el efecto del caudal y la marea | Nivel medio medido en Buenos Aires, 2018-2026 (INA) |

Los parámetros de viento, océano y fricción se fijaron antes de comparar con los casos y no se retocaron para acercarlos.
La marea se ajustó con el rango habitual y el cero sale del promedio medido (ver «El cero»).

## Cuánto acierta (resumen)

**El simulador libre suele quedar corto en las crecidas reales**, y la causa principal está identificada: lo que llega
desde el mar. El canal de ahí para adentro funciona razonablemente.

34 crecidas medidas entre agosto de 2018 y abril de 2026 (todo pico de Buenos Aires de 2,80 m o más, regla fijada en
`validacion/bajar.py`), viento ERA5. Diferencia del pico, modelo menos medido, en metros (sesgo medio / error absoluto medio):

| Variante | La Plata (33) | Buenos Aires (34) | San Fernando (34) |
|---|---|---|---|
| Simulador libre (mar supuesto) | −1,15 / 1,15 | −0,90 / 0,90 | −0,78 / 0,78 |
| Borde medido en Oyarvide, con viento | −0,06 / 0,18 | +0,02 / 0,26 | +0,26 / 0,31 |
| Borde medido en Oyarvide, sin viento | −0,27 / 0,32 | −0,32 / 0,37 | −0,14 / 0,27 |
| Copiar Oyarvide tal cual (sin modelo) | −0,18 / 0,24 | −0,39 / 0,41 | −0,29 / 0,35 |

- Con la altura medida río afuera, el error baja a menos de la mitad. No se ajustó ningún parámetro contra estos eventos.
- El modelo aporta algo sobre copiar Oyarvide, pero no mucho: en buena parte la mejora es que Oyarvide ya trae la crecida.
- Con viento se pasa en San Fernando, probablemente porque no hay islas que se inunden (sin probar).
- El borde se puso en el km 155 por la distancia aproximada en el mapa; en el 130 o el 180 los errores cambian en 0,05 m o menos.
- Esta variante **no pronostica**: necesita el dato medido. El nivel de cada lugar se toma respecto de su promedio 2018-2026,
  porque cada mareógrafo tiene su cero.
- Se descartaron 16 horas de Buenos Aires con errores evidentes (más de 1 m de diferencia con los dos vecinos).

## El cero

Hasta el 24/12/2026 el nivel medio era 0,55 m, ajustado al «rango habitual» que daba una nota periodística (0,30 a 1,29 m).
El promedio medido en Buenos Aires entre 2018 y 2026 es 0,96 m, así que se corrigió (`cero` 0,77, más lo que suman el caudal y la marea).
Esto **sube 0,22 m todos los resultados**: acerca casi todos los casos, pero aleja 1989 con viento supuesto y Tigre 2014.

## Los cuatro casos publicados

Viento supuesto en 1989, 2014 y 2023 (el rango sale de mover la hora de la pleamar); en 2013, el medido en la costa de Bernal.
ERA5 en 35° S, 57° O. «Borde medido» solo existe para 2023: no hay serie horaria de Oyarvide para los otros.

| Caso y lugar | Publicado | Viento supuesto o de costa | Con ERA5 | Borde medido |
|---|---|---|---|---|
| 1989, Buenos Aires | 4,06 | 4,51 a 4,77 | 3,55 a 3,74 | — |
| 2013, Bernal | 2,91 | 1,33 | 2,83 a 2,94 | — |
| 2014, San Fernando | 3,40 | 2,98 a 3,18 | 3,14 a 3,31 | — |
| 2014, Aeroparque | 3,20 | 2,81 a 2,98 | 2,94 a 3,06 | — |
| 2014, Puerto de Tigre | 2,80 | 3,04 a 3,25 | 3,21 a 3,38 | — |
| 2023, Puerto de Buenos Aires | 3,62 | 3,19 a 3,34 | 2,45 a 2,58 | 3,36 |
| 2023, Puerto de San Fernando | 3,60 | 3,40 a 3,58 | 2,61 a 2,76 | 3,61 |
| 2023, La Plata | 3,50 | 2,65 a 2,79 | 2,06 a 2,16 | 3,08 |

- Con viento supuesto, la coincidencia **no valida** nada: 5 km/h cambian el pico cerca de medio metro.
- 2013 falla con el viento de la costa de Bernal (flojo, del sur y sudoeste) y da bien con ERA5: ese anemómetro no
  representa el viento que empuja el estuario.
- El punto de ERA5 se eligió en diciembre mirando los cuatro casos (se probaron tres): para ellos no es independiente.
- Con vientos muy fuertes sostenidos el modelo exagera (a 90 km/h pasa los 7 m).

## Qué se probó de la causa de 2023

- **El mar supuesto (confirmado):** con la altura de Oyarvide en el borde, Buenos Aires pasa de 2,5 m a 3,36 m (medido 3,62); San Fernando, a 3,61 (medido 3,60).
- **Viento flojo de ERA5 (no parece):** ERA5 daba unos 50 km/h del sudeste el 18/12; el METAR de Aeroparque, 20 a 26 km/h.
  Es una estación de costa, así que tampoco prueba que ERA5 esté bien.
- **Presión atmosférica:** no se probó.

## Fuentes abiertas y usadas

- D'Onofrio, Fiore y Pousa (2008), J. Coastal Research 24(1A): 1989, 4,06 m y temporal del sudeste.
  https://api.naturalis.fcnym.unlp.edu.ar/server/api/core/bitstreams/7d262cd0-f66a-4ed4-aa6a-45447d42f505/content
- Falco y otros, «Anticipando la crecida, segundo capítulo» (IFRH 2014): tabla de crecidas (1989: 4,07 m), nivel crítico de
  2,5 m, y gráficos de septiembre de 2013. https://www.ina.gob.ar/ifrh-2014/Eje3/3.36.pdf
- La Nación, 2/11/2014. https://www.lanacion.com.ar/buenos-aires/el-rio-de-la-plata-crecio-hasta-los-340-metros-por-una-sudestada-nid1740677/
- Infobae, 19/12/2023. https://www.infobae.com/america/medio-ambiente/2023/12/19/la-mayor-sudestada-en-los-ultimos-13-anos-provoco-que-el-rio-de-la-plata-llegara-a-los-362-metros/
- Es Nota, 19/12/2023. https://www.esnotadiario.com/2023/12/19/en-una-crecida-record-por-la-sudestada-el-rio-de-la-plata-llego-a-los-362-metros-de-altura/
- Santamaría-Aguilar y otros (2017), Frontiers in Marine Science 4:380 (contexto de marea y caudal).
  https://www.frontiersin.org/journals/marine-science/articles/10.3389/fmars.2017.00380/pdf
- INA, sistema de alerta (API a5), series 3312, 3314, 85 y 52: https://alerta.ina.gob.ar/
- ERA5 (ECMWF / Copernicus) vía [Open-Meteo](https://open-meteo.com/en/docs/historical-weather-api) (CC BY 4.0).
- METAR de Aeroparque vía Iowa Environmental Mesonet: https://mesonet.agron.iastate.edu/
- Wikipedia, Río de la Plata (dimensiones). https://es.wikipedia.org/wiki/R%C3%ADo_de_la_Plata

La serie de 2013 (nivel, intensidad y dirección) se leyó de los píxeles de la figura de Falco y otros: error estimado de unos
3 km/h y 0,05 m; la dirección es la de cada punto dibujado y es muy ruidosa. Los 3,0 m de Buenos Aires y los 3,1 m del alerta del
SHN se leyeron a ojo de otra figura del mismo trabajo. Las cifras de La Nación e Infobae se leyeron mediante una herramienta que
resume la página: conviene un cotejo a ojo.

## Cómo se prueba

```bash
node --test
node validacion/validar.js
```

desde esta carpeta (20 pruebas). La interfaz se revisó en Chromium headless a 360 px y 1366 px: sin errores de consola ni
desborde horizontal.

## Qué quedó afuera

- Un mar de verdad: para pronosticar haría falta modelar la plataforma (dos dimensiones, viento y presión en una grilla) o
  calibrar el borde con años de datos, separando los de calibración de los de prueba. Es el paso que sigue si se retoma.
- Duración e intensidad publicadas del viento en 1989, 2014 y 2023; 1940 (4,44 m) no se cargó por no tener viento.
- Partes de Prefectura y alertas originales del SHN: no se abrió ninguno directamente.
- Coriolis, Delta ramificado, lluvia y presión.
- Probar en un celular real (táctil) y revisar la geografía del mapa con alguien que conozca el río.
