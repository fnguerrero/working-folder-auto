# Working Folder Auto

Lo que arma el **Programador nocturno**, una rutina en la nube que corre todas las noches a las 3 AM (hora Argentina): juegos, apps, herramientas, escritos y experimentos.

**Vitrina:** https://fnguerrero.github.io/working-folder-auto/

## Cómo pedirle algo

Con `/noche <qué hacer>` desde Claude Code, o con un issue con la etiqueta `noche` (y `grande` si es de varias noches). Las ideas que deja él tienen la etiqueta `sugerencia`: para que haga una, ponele `noche`.

Trabaja directo sobre `main`. Si algo no te gusta, se mueve a `_archivo/`.

## Proyectos

| Proyecto | Categoría | Qué es | Estado | Probar |
|---|---|---|---|---|
| Simón dice | juegos | Cuatro colores con sonido y una secuencia que crece cada ronda. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/juegos/simon/) |
| Globos | juegos | Reventar globos con el dedo: modo tranqui y desafío de 60 segundos. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/juegos/globos/) |
| JSON a C# | herramientas | Pegás un JSON y salen las clases o records de C# con tipos inferidos; también TypeScript. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/herramientas/json-a-csharp/) |
| Cuotas en curso | apps | Cuánto tenés comprometido en cuotas por mes y cuándo te liberás. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/apps/cuotas-en-curso/) |
| Por qué explota el p99 | experimentos | Simulador de colas para backend: workers, carga y variabilidad contra Erlang C y Little, con diagnóstico. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/experimentos/colas-p99/) |
| Cron en criollo | herramientas | Explica expresiones cron (estándar y Quartz.NET) en castellano, con próximas ejecuciones en hora argentina y snippets de C#. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/herramientas/cron-en-criollo/) |
| Xilofón | juegos | Ocho láminas que suenan con los dedos, con bichos y canciones que se tocan solas. Para el peque. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/juegos/xilofon/) |
| PostgreSQL para los que vienen de SQL Server | escritos | Guía de 17 capítulos de T-SQL a PostgreSQL desde .NET, con todos los ejemplos ejecutados contra Postgres 16. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/escritos/postgres-desde-sqlserver/) |
| Lo que te corresponde | apps | Liquidación final, aguinaldo y vacaciones según la LCT, con la fórmula de cada concepto y su artículo. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/apps/lo-que-te-corresponde/) |
| GUID o identity | experimentos | Simulador de B+tree que mide qué le pasa al índice con claves int, GUID aleatorios, v7 y secuenciales. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/experimentos/guid-vs-identity/) |
| Plan en criollo | herramientas | Explica un plan de ejecución de SQL Server en castellano: qué pasa, dónde se va el tiempo y qué hacer, con planes reales de ejemplo. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/herramientas/plan-en-criollo/) |
| Índices con el cronómetro en la mano | escritos | Trece experimentos sobre índices de SQL Server, medidos en páginas leídas contra un servidor real, con chuleta y qué cambia en .NET. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/escritos/indices-con-cronometro/) |
| Pecera | juegos | Peces que vienen a comer cuando tocás el agua, con cangrejo, tortuga y burbujas. Para el peque. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/juegos/pecera/) |
| El thread pool en vivo | experimentos | Simulador del thread pool de .NET: inanición por .Result o I/O sincrónica contra async, contrastado contra un .NET 8 real, con diagnóstico y qué hacer. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/experimentos/thread-pool-en-vivo/) |
| Connection string en criollo | herramientas | Explica una cadena de conexión de SQL Server, PostgreSQL, MySQL o Redis: cada clave, qué es peligroso y dónde guardarla. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/herramientas/connection-string-en-criollo/) |
| Cuánto cuesta cada cosa en .NET 8 | escritos | 129 microbenchmarks de .NET 8 medidos con BenchmarkDotNet: strings, LINQ, excepciones, regex, JSON, async, lock, logging; con el código, la tabla y qué hacer. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/escritos/cuanto-cuesta-dotnet/) |
| Cuánto sale el viaje | apps | Cuánto cuesta de verdad un viaje en auto, por persona, y si conviene más que el micro o el tren. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/apps/cuanto-sale-el-viaje/) |
| Visor de logs | herramientas | Abrís logs de Serilog, NLog o ASP.NET, filtrás y seguís una petición de punta a punta, sin subir nada. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/herramientas/visor-de-logs/) |
| Stack trace en criollo | herramientas | Pegás una excepción de .NET y te dice qué pasó, dónde fue en tu código y qué suele significar. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/herramientas/stack-trace-en-criollo/) |
| Asado para cuántos | apps | Cuánto comprar para un asado, a qué hora prender, en qué orden poner los cortes y cuánto pone cada uno. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/apps/asado/) |
| Cohete | juegos | Tocás el cohete y despega hasta la Luna, que sonríe y canta, y vuelve en paracaídas; estrellas que suenan, planetas, ovnis y cometas. Para el peque. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/juegos/cohete/) |
| EF Core con el cronómetro en la mano | escritos | Trece experimentos sobre lo que EF Core manda al servidor y lo que trae, medidos contra SQL Server: N+1, Include, tracking, paginación, Contains, inserciones, ExecuteUpdate, varchar, planes, async. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/escritos/efcore-con-cronometro/) |
| ¿Cuotas o contado? | apps | Qué tasa esconden las cuotas, cuánto valen en plata de hoy y qué conviene según qué hacés con la plata: rendir, quieta o sueldo. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/apps/cuotas-o-contado/) |
| El GC en vivo | experimentos | Simulador del GC de .NET: generaciones, LOH, GC de fondo, server y DATAS, con cada pausa, el heap y el p99 de los pedidos; contrastado contra un .NET 8 real. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/experimentos/gc-en-vivo/) |
| Regex en criollo | herramientas | Explica una expresión regular de .NET en castellano, la prueba con la semántica de .NET, avisa de las trampas y da el C# con GeneratedRegex. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/herramientas/regex-en-criollo/) |
| JWT en criollo | herramientas | Decodifica un JWT, explica cada claim en castellano con hora argentina, avisa de las trampas, verifica la firma y da el C# de validación y emisión. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/herramientas/jwt-en-criollo/) |
| HTTP en criollo | herramientas | Qué significa cada código de estado HTTP, cuándo devolverlo y el C# de ASP.NET Core, con selector por situación. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/herramientas/http-en-criollo/) |
| JSON diff en criollo | herramientas | Compara dos JSON y lista lo agregado, quitado y cambiado por ruta, con avisos de tipo y de null. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/herramientas/json-diff-en-criollo/) |
| Codificaciones en criollo | herramientas | Base64, hex, URL, HTML y escapes de JSON: codifica, decodifica y adivina qué es lo que pegaste, con el C# de cada uno. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/herramientas/codificaciones-en-criollo/) |
| Cucú | juegos | Tocás un arbusto y aparece un animal con su sonido; para el peque, sin puntaje. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/juegos/cucu/) |
| Para pintar | apps | Cuánta pintura comprar y en qué latas según los ambientes, piso con pegamento y pastina, zócalos, accesorios, precios, tiempo y orden de trabajo. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/apps/pintar/) |
| El caché en vivo | experimentos | Simulador de caché con tráfico Zipf: siete políticas, hit rate contra la fórmula de Che, cuánto caché hace falta, TTL y la estampida cuando vence una clave caliente. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/experimentos/cache-en-vivo/) |
| El tren | juegos | Un tren que silba cuando lo tocás, con túnel, barrera, nubes que llueven, sol, vacas y flores. Para el peque. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/juegos/tren/) |
| Bloqueos con el cronómetro en la mano | escritos | Diez experimentos sobre bloqueos, aislamiento y deadlocks de SQL Server, medidos con sesiones concurrentes: la actualización perdida y sus remedios, el grafo del deadlock, timeouts, RCSI y la fila caliente. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/escritos/bloqueos-con-cronometro/) |
| Sudestada | escritos | Novela corta de suspenso psicológico en el Delta del Tigre: una perita calígrafa, un hermano que no aparece, una desconocida en la cocina y cuatro días de sudestada. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/escritos/sudestada/) |
| Diez segundos | experimentos | Un corto de diez segundos en WebGL puro: un hombre rema con un farol bajo la tormenta, con rayos, agua con reflejos y amanecer, en un shader y con sonido. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/experimentos/diez-segundos/) |
| Sudestada, el corto | experimentos | Una película animada a partir de la novela, con diálogos con voz, dibujada en WebGL puro con un shader por escena y sonido sintetizado. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/experimentos/sudestada-el-corto/) |
| Memotest de animales | juegos | Cartas con ocho animales que suenan al darse vuelta; los pares festejan y se quedan abiertos. Para el peque. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/juegos/memotest/) |
| Burbujas | juegos | Burbujas que suben y explotan al tocarlas; a veces trae un animal que saluda. Para el peque. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/juegos/burbujas/) |
| Dividir gastos | apps | Quién le debe cuánto a quién después de un asado o un viaje: saldos, la menor cantidad de transferencias y el resumen para WhatsApp. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/apps/dividir-gastos/) |
| Feriados y días hábiles | herramientas | Feriados nacionales de 2024 a 2027 con su norma, calculadora de plazos en días hábiles y la clase C# para pegar. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/herramientas/feriados-y-habiles/) |
| Datos de prueba argentinos | herramientas | Personas y empresas inventadas con DNI, CUIT/CUIL, CBU, alias y patente válidos, con semilla, en JSON, CSV, SQL o C#; y un validador. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/herramientas/datos-de-prueba/) |
| Fechas en criollo | herramientas | Pegás una fecha, un epoch o los ticks de .NET y ves la hora en UTC, Argentina y otras zonas. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/herramientas/fechas-en-criollo/) |
| La tormenta de reintentos | experimentos | Simulá reintentos, timeouts y circuit breaker contra un servicio que falla y mirá cuánta carga extra le cae. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/experimentos/tormenta-de-reintentos/) |
| Expensas en criollo | apps | Pegás la liquidación de expensas y ves en qué se va la plata, mes contra mes y contra la inflación. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/apps/expensas-en-criollo/) |
| Diario de precios | apps | Anotás el precio de lo que comprás siempre y ves tu inflación personal, mensual e interanual, al lado de la oficial. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/apps/diario-de-precios/) |
| Cuentos para el peque | escritos | Cinco cuentos cortos ilustrados para leer de a dos: tocás los dibujos para que suenen y el celular los puede leer en voz alta. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/escritos/cuentos-para-el-peque/) |
| Pintar con el dedo | juegos | Pizarra a pantalla completa para los más chicos: colores grandes, sellos con sonido y el dibujo se guarda como imagen. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/juegos/pintar-con-el-dedo/) |
| La sudestada en números | experimentos | Mové el viento, la marea y los ríos y mirá cómo sube el Río de la Plata hasta el Delta, con un modelo de juguete. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/experimentos/sudestada-en-numeros/) |
| De Newtonsoft.Json a System.Text.Json | escritos | Guía para migrar un backend .NET: qué cambia de comportamiento, equivalencias de atributos y converters, polimorfismo, source generators y checklist. | terminado | [abrir](https://github.com/fnguerrero/working-folder-auto/tree/main/escritos/newtonsoft-a-system-text-json) |
| Clementina y los que vinieron después | escritos | Historia de la computación en Argentina en siete capítulos cortos, con fuentes enlazadas y lo que no se pudo confirmar. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/escritos/historia-computacion-argentina/) |
| Plazo fijo, dólar o inflación | experimentos | Comparador histórico desde 2004: plazo fijo, dólar oficial, blue y pesos quietos contra la inflación, con gráfico y ventanas. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/experimentos/plazo-fijo-vs-dolar/) |
| Async con el cronómetro en la mano | escritos | Cuánto cuesta de verdad un await en .NET: Task contra ValueTask, ConfigureAwait, sync-over-async bajo carga y asignaciones, medido en .NET 8 y 10. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/escritos/async-con-cronometro/) |
| LINQ con el cronómetro en la mano | escritos | Qué cuesta cada operador de LINQ y cuándo un for le gana, medido en .NET 8, 9 y 10. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/escritos/linq-con-cronometro/) |
| Arbolito | juegos | Arbolito de Navidad para el peque: colgar adornos, encender la estrella, abrir regalos y hacer nevar. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/juegos/arbolito/) |
| Sombras | juegos | Unir cada animal o juguete con su sombra, arrastrando o tocando, para chicos de 2 a 4. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/juegos/sombras/) |
| Paginación con el cronómetro en la mano | escritos | OFFSET contra keyset, el costo del COUNT y el código EF Core, medido en SQL Server. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/escritos/paginacion-con-cronometro/) |
| CORS en criollo | herramientas | Pegás el error de CORS y ves la causa, si la petición pasa y la política de ASP.NET Core que hace falta. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/herramientas/cors-en-criollo/) |
| Lecturas del medidor | apps | Anotás la luz, el gas o el agua y ves cuánto vas a consumir y pagar antes de que llegue la factura. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/apps/lecturas-del-medidor/) |
| Heladería | juegos | Armar un helado tocando los gustos y que el osito lo pruebe, para los más chicos. | terminado | [abrir](https://fnguerrero.github.io/working-folder-auto/juegos/heladeria/) |

## La vitrina

`index.html` lee `proyectos.json` y arma el menú, los destacados y las cards. La barra de arriba muestra la última noche y qué salió, los contadores, cuánto falta para la próxima corrida (a las 3, hora de Argentina) y los pedidos en cola: ese último dato lo pide a la API pública de GitHub (`api.github.com`, sin token, 60 pedidos por hora por IP); si no responde, el ítem no se muestra y el resto sigue igual. Es la única llamada afuera de todo el sitio.

Se prueba con `NODE_PATH=/opt/node-tools/node_modules node tests/vitrina.e2e.js` (Playwright con Chromium, a 375 y 1280 px, con la API simulada, vacía, con 403 y caída).

Las convenciones de estructura y trabajo están en [CLAUDE.md](CLAUDE.md).
