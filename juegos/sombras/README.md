# Sombras

Juego para chicos de 2 a 4 años: hay tres animales o juguetes y tres sombras, y se lleva cada uno hasta la suya. Sin
puntaje, sin derrota, sin menús ni botones que lo saquen del juego. Al completar las tres hay festejo y arranca solo una
ronda nueva con otros dibujos.

**Probar:** https://fnguerrero.github.io/working-folder-auto/juegos/sombras/

**Estado:** terminado.

## Cómo se juega

- **Arrastrando** con el dedo o el mouse. Alcanza con soltar cerca; si no es la sombra, la pieza vuelve sola.
- **Tocando** la pieza y después la sombra.
- **Con teclado:** Tab o flechas para moverse, Enter o espacio para elegir la pieza y después la sombra; Escape suelta.

Acepta varios dedos a la vez.

## Cómo funciona

Un `index.html` autocontenido: emojis como dibujos (la sombra es el mismo emoji pasado a negro con un filtro CSS), sonidos
sintetizados con WebAudio y la voz del navegador (`speechSynthesis`, en español). `?mudo` lo deja en silencio y
`?espera=1500` cambia los milisegundos de festejo antes de la ronda nueva.

## Verificación

    py -3 juegos/sombras/tests/e2e.py

Playwright de Python, headless, a 360×740 y 1280×800, en silencio: arrastre con mouse y con dedo, toque pieza y sombra,
teclado, dos dedos a la vez, sombra equivocada, ronda nueva sola, botones grandes sin scroll y que con `?mudo` no suene
nada. Si no está el Chromium de Playwright usa el Edge instalado. Deja `captura-360.png` y `captura-1280.png`.

## Lo que no se pudo probar

El sonido y la voz no se escucharon, y no se probó en un celular físico ni con un chico. Los dibujos cambian según el
dispositivo (cada sistema tiene sus emojis).
