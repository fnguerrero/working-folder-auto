# Paginación con el cronómetro en la mano

OFFSET/FETCH contra keyset, el costo del `COUNT` total, índices (cubrientes, direcciones, filtro +
orden, el plan reusado), orden no determinista, altas y bajas entre páginas, exportaciones por lotes y
el código C# / EF Core recomendado. Para quien hace backend en .NET.

**Leer:** https://fnguerrero.github.io/working-folder-auto/escritos/paginacion-con-cronometro/

**Estado:** terminado.

## Cómo se midió

SQL Server 2022 Developer en un contenedor descartable (cuota de 4 CPU y 4 GB), un millón de pedidos,
.NET 10 y EF Core 10. El programa captura el SQL que genera EF, lo ejecuta con `SET STATISTICS XML ON`
y saca del plan real lecturas lógicas, filas leídas, tiempo y forma del plan. Todo queda en
`resultados.json`.

Ningún número de la página se escribe a mano: `generar.py` arma `index.html` con `plantilla.html`,
`resultados.json` y `experimento/Paginacion.cs`. Para cambiar el texto se edita la plantilla. Las
frases que interpretan resultados sí son texto: si se vuelve a medir, hay que releerlas.

## Repetir las mediciones

Contra un SQL Server **descartable** (el programa borra y crea la base `PaginacionCrono`):

```bash
export PAG_CONN="Server=127.0.0.1,<puerto>;User Id=sa;Password=<la tuya>;TrustServerCertificate=true"
dotnet run -c Release --project experimento -- "$PWD/resultados.json"
python generar.py
```

Tarda varios minutos.

## Cómo se prueba

Chromium headless a 360 px y 1280 px, claro y oscuro (sin scroll horizontal, índice, sección activa,
copiar, consola limpia) y que `index.html` coincida con los datos:

```bash
python tests/e2e.py   # pip install playwright && playwright install chromium
```

El propio experimento comprueba el código recomendado: recorre todas las páginas de un cliente y
compara con la consulta sin paginar, y prueba cursores inválidos.

## Qué no se pudo probar (o no se probó)

- Otros motores (PostgreSQL, MySQL, SQLite), datos que no entran en memoria y concurrencia.
- Columnstore, vistas indizadas o contadores mantenidos por la aplicación.
- La navegación hacia atrás con keyset y el endpoint de ejemplo.
- Un celular real: solo el ancho de 360 px en Chromium.

## Archivos

```
index.html       el escrito (generado)
plantilla.html   el texto
generar.py       arma index.html
resultados.json  lo que midió el servidor
experimento/     Program.cs (mediciones) y Paginacion.cs (código recomendado)
tests/           e2e.py
```
