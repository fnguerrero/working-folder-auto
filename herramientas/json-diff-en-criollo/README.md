# JSON diff en criollo

Pegás dos JSON (antes y después) y te dice qué se **agregó**, qué se **quitó**, qué **cambió** y qué **cambió de tipo**,
con la ruta de cada cosa (`$.direccion.piso`, `$.roles[1]`). Sirve para comparar la respuesta de un endpoint antes y
después de un cambio, o dos versiones de un `appsettings.json`.

Avisa de lo que suele esconder bugs: un número que pasó a viajar como texto (`"31"` → `31`), un valor que pasó a `null`,
o un cambio que son solo espacios o mayúsculas. Tiene la opción de **ignorar el orden de las listas**. Si el JSON está
mal, dice en qué línea y columna y da una pista (coma de más, comillas simples, comentarios).

**Probar:** https://fnguerrero.github.io/working-folder-auto/herramientas/json-diff-en-criollo/

**Estado:** terminado.

## Cómo funciona

`logica.js` compara en memoria (sin dependencias; anda en navegador y en Node). Las claves se comparan sin importar el
orden. Las listas se comparan por posición, salvo que se ignore el orden (ahí se ordenan por su forma canónica). Todo
ocurre en el navegador: no se sube nada.

## Verificación

- `node --test herramientas/json-diff-en-criollo/tests/`: 10 tests.
- `tests/e2e.js` (Playwright, Chromium headless) a 360 y 1280 px: ejemplo, avisos, orden, errores y sin scroll horizontal.

## Lo que no se pudo probar

JSON enormes (varios MB): no se midió el tiempo. Las listas de objetos se comparan por posición, no por una clave como
`id`.
