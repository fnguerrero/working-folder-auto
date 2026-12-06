# Codificaciones en criollo

Una sola pantalla para Base64, Base64URL (el de los JWT), hexadecimal, URL (porcentaje), entidades HTML y escapes de
JSON. Dos modos:

- **Codificar:** escribís un texto y ves los seis resultados a la vez, cada uno con su botón de copiar y el C# que hace lo mismo
  (`Convert.ToBase64String`, `Uri.EscapeDataString`, `WebUtility.HtmlEncode`, etc.).
- **Decodificar:** pegás algo y la página adivina qué formato es («Parece base64») y además lo prueba con cada uno; si
  falla dice por qué (carácter inválido, largo que no cierra, `%` mal formado, bytes que no son texto UTF-8).

Sirve para esas veces que tenés un `aG9sYQ==` o un `%C3%B1` en un log y querés saber qué es sin abrir otra herramienta.
Todo ocurre en el navegador: no se sube nada.

**Probar:** https://fnguerrero.github.io/working-folder-auto/herramientas/codificaciones-en-criollo/

**Estado:** terminado.

## Cómo funciona

`logica.js` trabaja siempre sobre bytes UTF-8 (acentos y emoji andan), acepta base64 con o sin relleno y con saltos de línea, y
hexadecimal con `0x`, espacios o dos puntos. Sin dependencias.

## Verificación

- `node --test herramientas/codificaciones-en-criollo/tests/`: 9 tests.
- `tests/e2e.js` (Playwright, Chromium headless) a 360 y 1280 px: ambos modos, autodetección, error y sin scroll horizontal.

## Lo que no se pudo probar

Los fragmentos de C# no se compilaron. Contenido binario grande (archivos en base64): no se probó, y si los bytes no son
UTF-8 la página avisa pero no los muestra.
