# Heladería

Juego para los más chicos (1+): se arma un helado tocando los gustos y un osito lo va probando. Sin puntaje, sin
derrota y sin botones que lo saquen del juego.

**Probar:** https://fnguerrero.github.io/working-folder-auto/juegos/heladeria/

**Estado:** terminado.

## Cómo se juega

- **Tocando un gusto** cae una bocha sobre el cucurucho. Hay seis gustos, y además granas y cereza para la de arriba.
- **Tocando al osito o el helado** se come la bocha de arriba.
- Con **seis bochas** hay festejo, el osito se las come y arranca de nuevo solo.
- **Con teclado:** 1 a 6 los gustos, 7 granas, 8 cereza, flecha abajo para probar; o Tab y Enter.

## Cómo funciona

Un `index.html` autocontenido: dibujos en canvas y SVG, sonidos sintetizados con WebAudio y la voz del navegador
(`speechSynthesis`, en español). `?mudo` lo deja en silencio y `?espera=1500` cambia los milisegundos del festejo.

## Verificación

    py -3 juegos/heladeria/tests/e2e.py

Playwright de Python, headless, a 360×740 y 1280×800, en silencio: botones grandes y sin scroll, que entren seis bochas,
gustos con mouse, dedo y teclado, granas y cereza, el osito comiendo, festejo y vuelta a empezar, y que con `?mudo` no
se cree audio. Si no está el Chromium de Playwright usa el Edge instalado. Deja `captura-360.png` y `captura-1280.png`.

## Lo que no se pudo probar

El sonido y la voz no se escucharon, y no se probó en un celular físico ni con un chico.
