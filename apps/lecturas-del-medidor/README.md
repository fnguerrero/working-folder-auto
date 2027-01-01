# Lecturas del medidor

Anotás el número del medidor de luz, gas o agua y ves el consumo por día, cuánto va a dar el período y cuánto saldría la factura.

**Estado:** terminado.

## Cómo probar

- En línea: https://fnguerrero.github.io/working-folder-auto/apps/lecturas-del-medidor/
- Tests: `node --test apps/lecturas-del-medidor/tests/*.test.js`

## Cómo calcula

- El ritmo sale de lo consumido desde el inicio del período hasta la última lectura; si el inicio cae entre dos lecturas, se reparte parejo.
- La factura es (consumo × precio + cargo fijo) × (1 + impuestos). No contempla escalones, subsidios ni categorías: el precio lo cargás vos desde tu última factura.

## Qué no se pudo probar

- Un celular físico (se probó a 360 px en navegador).
- El importe contra una factura real.
