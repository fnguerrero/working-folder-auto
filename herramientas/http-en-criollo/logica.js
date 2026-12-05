// HTTP en criollo: datos y búsqueda. Sin dependencias; anda en el navegador y en Node.
(function (root) {
  'use strict';

  var FAMILIAS = {
    1: { nombre: 'Informativos', resumen: 'Todavía no terminó: seguí esperando.' },
    2: { nombre: 'Salió bien', resumen: 'El servidor hizo lo que le pediste.' },
    3: { nombre: 'Andá a otro lado', resumen: 'El recurso se movió o ya lo tenés en caché.' },
    4: { nombre: 'Culpa del cliente', resumen: 'El pedido está mal: reintentar igual no lo arregla.' },
    5: { nombre: 'Culpa del servidor', resumen: 'El pedido estaba bien pero el servidor falló: puede ser transitorio.' }
  };

  // c: código, n: nombre, d: qué significa, u: cuándo devolverlo, cs: cómo se escribe en ASP.NET, t: trampa, r: ¿reintentar?
  var CODIGOS = [
    { c: 100, n: 'Continue', d: 'Recibí los headers, mandá el body.', u: 'Casi nunca lo escribís vos: lo maneja Kestrel con Expect: 100-continue.', cs: '// lo resuelve el servidor', t: 'No lo devuelvas a mano desde un controller.', r: 'n/a' },
    { c: 101, n: 'Switching Protocols', d: 'Pasamos a otro protocolo (WebSocket, por ejemplo).', u: 'Al aceptar un WebSocket.', cs: 'await context.WebSockets.AcceptWebSocketAsync();', t: 'Lo pone el framework al aceptar el socket.', r: 'n/a' },
    { c: 200, n: 'OK', d: 'Anduvo y te devuelvo algo.', u: 'GET, PUT o PATCH exitosos con cuerpo.', cs: 'return Ok(resultado);', t: 'No lo uses para errores con un { "ok": false } adentro: los clientes, los monitores y los reintentos miran el código.', r: 'no hace falta' },
    { c: 201, n: 'Created', d: 'Creé el recurso nuevo.', u: 'POST que crea. Sumá el header Location con la URL del recurso.', cs: 'return CreatedAtAction(nameof(Obtener), new { id = x.Id }, x);', t: 'Devolver 200 al crear funciona, pero pierde el Location.', r: 'no hace falta' },
    { c: 202, n: 'Accepted', d: 'Lo recibí, lo voy a procesar después.', u: 'Trabajo asincrónico: devolvé dónde consultar el estado.', cs: 'return Accepted(urlEstado, new { id });', t: 'Tiene que haber un lugar donde ver el resultado, si no el cliente queda a ciegas.', r: 'no hace falta' },
    { c: 204, n: 'No Content', d: 'Anduvo y no tengo nada para devolverte.', u: 'DELETE, o PUT/PATCH que no devuelve el recurso.', cs: 'return NoContent();', t: 'No puede llevar body. Si devolvés null en un GET, ASP.NET ya responde 204 por defecto: puede sorprender.', r: 'no hace falta' },
    { c: 206, n: 'Partial Content', d: 'Te mando solo un pedazo (Range).', u: 'Descarga reanudable o streaming de video.', cs: 'return File(stream, "video/mp4", enableRangeProcessing: true);', t: 'Sin enableRangeProcessing ignora el header Range y manda todo.', r: 'no hace falta' },
    { c: 301, n: 'Moved Permanently', d: 'Se mudó para siempre.', u: 'Cambio definitivo de URL. Los buscadores y navegadores lo cachean mucho.', cs: 'return RedirectPermanent(url);', t: 'Si te equivocás queda en la caché del navegador y es difícil de deshacer. Convierte POST en GET: para conservar el método usá 308.', r: 'seguir la redirección' },
    { c: 302, n: 'Found', d: 'Está en otra URL por ahora.', u: 'Redirección temporal, típico después de un login.', cs: 'return Redirect(url);', t: 'Los clientes pueden cambiar el método a GET. Para conservarlo usá 307.', r: 'seguir la redirección' },
    { c: 303, n: 'See Other', d: 'Listo, ahora andá a mirar acá (con GET).', u: 'Después de un POST de formulario: patrón Post/Redirect/Get.', cs: 'return new RedirectResult(url) { /* 303 a mano */ };', t: 'Es el correcto para evitar que F5 reenvíe el formulario.', r: 'seguir la redirección' },
    { c: 304, n: 'Not Modified', d: 'Lo que tenés en caché sigue sirviendo.', u: 'Respuesta a If-None-Match / If-Modified-Since.', cs: 'return StatusCode(304);', t: 'Necesita ETag o Last-Modified en la respuesta anterior; sin eso nunca se dispara. No lleva body.', r: 'usar la caché' },
    { c: 307, n: 'Temporary Redirect', d: 'Temporal, y repetí el pedido con el mismo método.', u: 'Redirección temporal que conserva POST/PUT.', cs: 'return RedirectPreserveMethod(url);', t: 'Distinto de 302: acá el método y el body no cambian.', r: 'seguir la redirección' },
    { c: 308, n: 'Permanent Redirect', d: 'Definitivo, y repetí el pedido con el mismo método.', u: 'Mudanza permanente de una API que recibe POST.', cs: 'return RedirectPermanentPreserveMethod(url);', t: 'Es el 301 que no rompe los POST.', r: 'seguir la redirección' },
    { c: 400, n: 'Bad Request', d: 'No entiendo lo que me mandaste.', u: 'JSON roto, parámetro con formato inválido, validación fallida.', cs: 'return BadRequest(ModelState);  // o ValidationProblem()', t: 'Con [ApiController] la validación del modelo ya devuelve 400 sola. Para errores de reglas de negocio suele ir mejor 409 o 422.', r: 'no' },
    { c: 401, n: 'Unauthorized', d: 'No sé quién sos (falta o falló la autenticación).', u: 'Sin token, token vencido o inválido.', cs: 'return Unauthorized();  // o [Authorize] sin identidad', t: 'El nombre engaña: significa «no autenticado». Si sabés quién es pero no puede, es 403. Debería traer el header WWW-Authenticate.', r: 'no, salvo renovar el token' },
    { c: 403, n: 'Forbidden', d: 'Sé quién sos, pero no podés hacer esto.', u: 'Usuario autenticado sin el rol o permiso.', cs: 'return Forbid();', t: 'Reintentar con las mismas credenciales no cambia nada. A veces conviene 404 para no revelar que el recurso existe.', r: 'no' },
    { c: 404, n: 'Not Found', d: 'No encuentro eso.', u: 'El recurso no existe (o no querés admitir que existe).', cs: 'return NotFound();', t: 'No lo devuelvas para una lista vacía: eso es 200 con []. 404 es para un recurso puntual.', r: 'no' },
    { c: 405, n: 'Method Not Allowed', d: 'Esa URL existe, pero no con ese verbo.', u: 'POST a una ruta que solo acepta GET. Lo devuelve el routing solo.', cs: '// lo resuelve el routing; sumá el header Allow', t: 'Si te llega un 405 de la nada, mirá si el proxy o IIS bloquea PUT/DELETE (WebDAV).', r: 'no' },
    { c: 406, n: 'Not Acceptable', d: 'No puedo responder en el formato que pediste.', u: 'El Accept pide algo que no sabés producir.', cs: '// con ReturnHttpNotAcceptable = true', t: 'Por defecto ASP.NET ignora el Accept y devuelve JSON igual.', r: 'no' },
    { c: 408, n: 'Request Timeout', d: 'Tardaste demasiado en mandar el pedido.', u: 'Lo corta el servidor o el balanceador.', cs: '// lo resuelve Kestrel / el proxy', t: 'No confundir con 504: acá el lento es el cliente.', r: 'sí, con espera' },
    { c: 409, n: 'Conflict', d: 'Choca con el estado actual del recurso.', u: 'Duplicado (email ya registrado), edición sobre una versión vieja, regla de negocio.', cs: 'return Conflict(new { mensaje = "Ya existe" });', t: 'Es el que mejor calza con DbUpdateConcurrencyException y los índices únicos.', r: 'no, hay que resolver el conflicto' },
    { c: 410, n: 'Gone', d: 'Estuvo, pero se fue y no vuelve.', u: 'Recurso borrado a propósito y definitivo.', cs: 'return StatusCode(410);', t: 'Es más fuerte que 404: los buscadores lo sacan del índice.', r: 'no' },
    { c: 412, n: 'Precondition Failed', d: 'Tu condición (If-Match) ya no se cumple.', u: 'Control de concurrencia optimista con ETag.', cs: 'return StatusCode(412);', t: 'Es la forma «de manual» de avisar que alguien editó antes que vos.', r: 'no, releer y reintentar' },
    { c: 413, n: 'Content Too Large', d: 'El body es demasiado grande.', u: 'Archivo o JSON por encima del límite.', cs: '[RequestSizeLimit(10_000_000)]', t: 'El límite por defecto de Kestrel es ~28,6 MB; IIS tiene el suyo (maxAllowedContentLength).', r: 'no' },
    { c: 415, n: 'Unsupported Media Type', d: 'No acepto ese Content-Type.', u: 'Mandaste texto/plano a un endpoint que espera application/json.', cs: '// lo devuelve el binder de [FromBody]', t: 'Causa clásica: al hacer POST olvidaron el header Content-Type: application/json.', r: 'no' },
    { c: 422, n: 'Unprocessable Content', d: 'Está bien formado pero no tiene sentido.', u: 'JSON válido con datos que rompen reglas de negocio.', cs: 'return UnprocessableEntity(problema);', t: 'ASP.NET devuelve 400 para validación de modelo; 422 es una elección tuya.', r: 'no' },
    { c: 428, n: 'Precondition Required', d: 'Exijo que mandes If-Match.', u: 'Obligar a usar concurrencia optimista.', cs: 'return StatusCode(428);', t: 'Poco común, pero útil si no querés ediciones a ciegas.', r: 'no, agregar la condición' },
    { c: 429, n: 'Too Many Requests', d: 'Frená, me estás pidiendo demasiado.', u: 'Rate limiting. Sumá Retry-After.', cs: 'options.RejectionStatusCode = 429;  // AddRateLimiter', t: 'El cliente tiene que respetar Retry-After; reintentar al toque empeora todo.', r: 'sí, esperando Retry-After' },
    { c: 451, n: 'Unavailable For Legal Reasons', d: 'No puedo mostrártelo por una cuestión legal.', u: 'Bloqueos por orden judicial o regulación.', cs: 'return StatusCode(451);', t: 'Poco usado, pero existe.', r: 'no' },
    { c: 500, n: 'Internal Server Error', d: 'Se rompió algo de mi lado.', u: 'Excepción no controlada. No lo devuelvas a propósito.', cs: '// UseExceptionHandler + AddProblemDetails', t: 'Nunca devuelvas el stack trace al cliente. Guardalo en el log con un correlation id.', r: 'a veces, con cuidado' },
    { c: 501, n: 'Not Implemented', d: 'Todavía no sé hacer eso.', u: 'Endpoint reservado, aún sin implementar.', cs: 'return StatusCode(501);', t: 'Mejor que un 500 con NotImplementedException.', r: 'no' },
    { c: 502, n: 'Bad Gateway', d: 'El de atrás me contestó mal.', u: 'Lo pone el proxy / API gateway cuando tu API cae o responde basura.', cs: '// lo genera nginx, IIS ARR, YARP, etc.', t: 'Suele ser que la app crasheó o no arrancó: mirá los logs de la app, no los del proxy.', r: 'sí, con espera' },
    { c: 503, n: 'Service Unavailable', d: 'Ahora no puedo atender, volvé más tarde.', u: 'Mantenimiento, sobrecarga, dependencia caída. Sumá Retry-After.', cs: 'return StatusCode(503);  // + header Retry-After', t: 'Es el único 5xx que expresa «temporal» con claridad.', r: 'sí, con espera' },
    { c: 504, n: 'Gateway Timeout', d: 'El de atrás tardó demasiado.', u: 'Lo pone el proxy cuando tu API no responde a tiempo.', cs: '// lo genera el proxy; tu app lo ve como pedido cancelado', t: 'El pedido puede haberse ejecutado igual: reintentar un POST sin idempotencia duplica.', r: 'solo si es idempotente' }
  ];

  // Situaciones frecuentes → código recomendado
  var SITUACIONES = [
    { s: 'Creé un recurso nuevo con POST', c: 201 },
    { s: 'Borré algo con DELETE', c: 204 },
    { s: 'Actualicé con PUT y no devuelvo nada', c: 204 },
    { s: 'Pidieron una lista y no hay resultados', c: 200 },
    { s: 'Pidieron un recurso por id y no existe', c: 404 },
    { s: 'El JSON viene roto o con campos inválidos', c: 400 },
    { s: 'Falta el token o venció', c: 401 },
    { s: 'Tiene token válido pero sin el rol', c: 403 },
    { s: 'El email ya está registrado', c: 409 },
    { s: 'Dos usuarios editaron lo mismo a la vez', c: 409 },
    { s: 'El pedido es válido pero rompe una regla de negocio', c: 422 },
    { s: 'Se pasó el límite de pedidos por minuto', c: 429 },
    { s: 'Voy a procesarlo en segundo plano', c: 202 },
    { s: 'Cambié la URL de un endpoint para siempre', c: 308 },
    { s: 'Una dependencia (base, API externa) está caída', c: 503 },
    { s: 'Falló algo que no esperaba', c: 500 },
    { s: 'El archivo es muy grande', c: 413 },
    { s: 'Mandaron un Content-Type que no soporto', c: 415 }
  ];

  function norm(t) {
    return String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function familia(c) { return Math.floor(c / 100); }

  function porCodigo(c) {
    for (var i = 0; i < CODIGOS.length; i++) if (CODIGOS[i].c === Number(c)) return CODIGOS[i];
    return null;
  }

  // Busca por número («40»: todo lo que empiece así), nombre o palabra de la descripción.
  function buscar(texto, fam) {
    var q = norm(texto).trim();
    return CODIGOS.filter(function (x) {
      if (fam && familia(x.c) !== Number(fam)) return false;
      if (!q) return true;
      if (/^\d+$/.test(q)) return String(x.c).indexOf(q) === 0;
      return norm(x.n + ' ' + x.d + ' ' + x.u).indexOf(q) !== -1;
    });
  }

  // Si el código no está en la lista, igual dice a qué familia pertenece (regla del RFC: tratarlo como el x00).
  function explicarDesconocido(c) {
    c = Number(c);
    if (!(c >= 100 && c <= 599)) return null;
    var f = FAMILIAS[familia(c)];
    return 'El ' + c + ' no está en la lista, pero es ' + f.nombre.toLowerCase() + ': ' + f.resumen;
  }

  var api = { FAMILIAS: FAMILIAS, CODIGOS: CODIGOS, SITUACIONES: SITUACIONES, norm: norm, familia: familia, porCodigo: porCodigo, buscar: buscar, explicarDesconocido: explicarDesconocido };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.HttpCriollo = api;
})(typeof self !== 'undefined' ? self : this);
