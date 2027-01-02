# Heladería

Juego para los más chicos (1+): un osito heladero pide un helado de tres bochas y hay que armarlo en orden. Con tres
helados se ganan las tres estrellas. Sirve para reconocer colores. Sin derrota.

**Probar:** https://fnguerrero.github.io/working-folder-auto/juegos/heladeria/

**Estado:** terminado.

## Cómo se juega

- El globo del osito muestra **el helado que quiere**. La bocha que sigue late, y su botón también.
- **Tocás ese gusto** y cae en el cucurucho. Si tocás otro, el globo se mueve y no pasa nada más.
- Con las **tres bochas**, el osito se las come y ganás una estrella.
- Con **tres estrellas**, festejo y vuelta a empezar.
- **Con teclado:** 1 a 6, o Tab y Enter.

## Cómo funciona

Un `index.html` autocontenido: dibujos en canvas y SVG, sonidos con WebAudio y la voz del navegador
(`speechSynthesis`, en español). `?mudo` lo deja en silencio y `?espera=1500` cambia los tiempos.

## Verificación

    py -3 juegos/heladeria/tests/e2e.py

Playwright de Python, headless, a 360×740 y 1280×800, en silencio, hasta ganar una partida. Deja las capturas.

## Lo que no se pudo probar

El sonido y la voz no se escucharon, y no se probó en un celular físico ni con un chico.
