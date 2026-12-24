# Arbolito

Juego navideño para Valentín (alrededor de 1 año): un arbolito grande con luces que titilan.

- Tocar el árbol cuelga un adorno donde se apoya el dedo, con una campanita.
- Tocar la estrella hace parpadear todo y suena «Jingle Bells» (de 1857, dominio público).
- Tocar un regalo lo abre y aparece un juguete; a los segundos se vuelve a cerrar.
- Tocar el cielo hace caer nieve.

Sin puntaje, sin derrota, sin menús ni botones que lo saquen del juego. Acepta varios dedos a la vez.

**Probar:** https://fnguerrero.github.io/working-folder-auto/juegos/arbolito/

**Estado:** terminado.

## Cómo funciona

Un `index.html` autocontenido: SVG, emojis para los adornos y juguetes, y sonidos sintetizados con WebAudio. `?mudo` lo deja
en silencio y `?espera=900` cambia los milisegundos hasta que se cierran los regalos. Hay un tope de 40 adornos: después se
van los más viejos.

## Verificación

`py -3 tests/e2e.py` (Playwright, a 360 y 1280 px, en silencio): adornos, nieve, estrella, los tres regalos, tope de
adornos y todo dentro de la pantalla.

## Lo que no se pudo probar

El sonido no se escuchó, y no se probó en un celular físico ni con Valentín. Los emojis cambian según el dispositivo.
