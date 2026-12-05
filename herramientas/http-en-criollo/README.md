# HTTP en criollo

Referencia de códigos de estado HTTP pensada para quien escribe APIs en ASP.NET Core. Tiene tres partes:
**¿Qué código devuelvo?** (elegís una situación como «el email ya está registrado» y te dice 409 con el C#),
**todos los códigos** (37, con búsqueda por número o palabra, filtro por familia, cuándo devolverlo, el C# para copiar,
la trampa más común y si conviene reintentar) y **¿y uno que no está?** (te explica por su familia, como manda el RFC).

**Probar:** https://fnguerrero.github.io/working-folder-auto/herramientas/http-en-criollo/

**Estado:** terminado.

## Cómo funciona

`logica.js` tiene los datos y la búsqueda (sin acentos, sin dependencias, anda en navegador y en Node); `index.html`
solo dibuja. Sin CDNs ni assets externos.

## Verificación

- `node --test herramientas/http-en-criollo/tests/` → 6 tests (datos completos, sin repetidos, búsqueda, familias).
- `tests/e2e.js` (Playwright, Chromium headless) a 360 y 1280 px: sin scroll horizontal, situación → código → detalle,
  búsqueda, filtro y sin errores de consola. Con `CHROME=<ruta a chrome.exe>` usa un Chromium ya instalado.

## Lo que no se pudo probar

Los valores por defecto citados (como el límite de ~28,6 MB de Kestrel) pueden cambiar según la versión de .NET, y los
fragmentos de C# no se compilaron.
