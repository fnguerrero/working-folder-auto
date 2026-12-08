# Cucú

Juego para Valentín (alrededor de 1 año): cuatro «arbustos» grandes; al tocar uno aparece un animal que hace su ruido y
dice «¡Cucú!» con su nombre. A los pocos segundos se vuelve a esconder y la próxima vez sale otro. Sin puntaje, sin
derrota, sin menús ni botones que lo saquen del juego. Acepta varios dedos a la vez.

Hay ocho animales (perro, gato, vaca, sapo, pollito, chancho, oveja y león) y nunca hay dos iguales a la vista. Tocar un
animal que ya salió lo hace saltar y repetir el sonido.

**Probar:** https://fnguerrero.github.io/working-folder-auto/juegos/cucu/

**Estado:** terminado.

## Cómo funciona

Un `index.html` autocontenido: emojis como dibujos, sonidos sintetizados con WebAudio y la voz del navegador
(`speechSynthesis`, en español). `?mudo` lo deja en silencio y `?espera=900` cambia los milisegundos hasta que se esconde.

## Verificación

`tests/e2e.js` (Playwright, a 360 y 1280 px, en silencio): cuatro botones grandes dentro de la pantalla, animales sin
repetir, tocar de nuevo no cambia el animal y se vuelven a esconder. Con `CHROME=<ruta>` usa un Chrome o Edge instalado.

## Lo que no se pudo probar

El sonido y la voz no se escucharon, y no se probó en un celular físico ni con Valentín. Los emojis y la voz cambian según
el dispositivo.
