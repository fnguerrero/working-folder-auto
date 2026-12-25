(function (raiz) {
  'use strict';
  const SIMPLES = ['GET', 'HEAD', 'POST'];
  const TIPOS_SIMPLES = ['application/x-www-form-urlencoded', 'multipart/form-data', 'text/plain'];
  const HEADERS_SEGUROS = ['accept', 'accept-language', 'content-language'];

  function origen(url) {
    try {
      const u = new URL(String(url).trim());
      return /^https?:$/.test(u.protocol) ? u.origin : null;
    } catch { return null; }
  }

  const lista = t => String(t || '').split(/[,\n]/).map(x => x.trim()).filter(Boolean);
  const nombres = t => lista(t).map(x => x.split(':')[0].trim()).filter(Boolean);

  // p: {front, api, metodo, headers, contentType, credenciales}
  function analizar(p) {
    const front = origen(p.front), api = origen(p.api);
    if (!front || !api) return { error: 'Poné URLs completas, con http:// o https://' };
    const metodo = (p.metodo || 'GET').toUpperCase();
    const cruzado = front !== api;
    const headers = nombres(p.headers).map(h => h.toLowerCase()).filter(h => h !== 'content-type');
    const tipo = String(p.contentType || '').split(';')[0].trim().toLowerCase();
    const motivos = [], pedidos = headers.filter(h => !HEADERS_SEGUROS.includes(h));
    if (!SIMPLES.includes(metodo)) motivos.push(`el método ${metodo} no es GET, HEAD ni POST`);
    if (tipo && !TIPOS_SIMPLES.includes(tipo)) { pedidos.push('content-type'); motivos.push(`Content-Type ${tipo} no es de los "simples"`); }
    for (const h of headers) if (!HEADERS_SEGUROS.includes(h)) motivos.push(`lleva el header ${h}`);
    const pedidosOrden = [...new Set(pedidos)].sort();
    const mixto = front.startsWith('https:') && api.startsWith('http:') && !/^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|$)/.test(api);
    return { front, api, metodo, cruzado, preflight: cruzado && motivos.length > 0, motivos, headers: pedidosOrden, credenciales: !!p.credenciales, mixto };
  }

  // s: {origenes, metodos, headers, credenciales, status}
  function simular(a, s) {
    if (a.error) return { pasa: false, problemas: [a.error] };
    if (!a.cruzado) return { pasa: true, problemas: [], nota: 'Mismo origen: CORS no interviene.' };
    const problemas = [];
    const origenes = lista(s.origenes), metodos = lista(s.metodos).map(m => m.toUpperCase()), hs = lista(s.headers).map(h => h.toLowerCase());
    if (a.mixto) problemas.push('Contenido mixto: una página https no puede llamar a una API http. Se bloquea antes de llegar a CORS.');
    const comodin = origenes.includes('*');
    if (!origenes.length) problemas.push('No hay orígenes permitidos: la respuesta sale sin Access-Control-Allow-Origin.');
    else if (comodin && a.credenciales) problemas.push('Con credenciales no sirve "*": hay que nombrar el origen. En ASP.NET Core, AllowAnyOrigin() con AllowCredentials() tira InvalidOperationException.');
    else if (!comodin && !origenes.includes(a.front)) {
      const casi = origenes.find(o => origen(o) === a.front);
      problemas.push(casi ? `El origen está mal escrito: "${casi}" no es igual a "${a.front}" (sobra la barra o la ruta, o cambian mayúsculas).` : `El origen ${a.front} no está en la lista.`);
    }
    if (a.credenciales && !s.credenciales) problemas.push('Falta Access-Control-Allow-Credentials: true (AllowCredentials()).');
    if (a.preflight) {
      if (s.status && (s.status < 200 || s.status > 299)) problemas.push(`El preflight OPTIONS responde ${s.status}: tiene que ser 2xx, sin redirección ni autenticación.`);
      const todoM = metodos.includes('*') && !a.credenciales;
      if (!SIMPLES.includes(a.metodo) && !todoM && !metodos.includes(a.metodo)) problemas.push(`El método ${a.metodo} no está permitido.`);
      const todoH = hs.includes('*') && !a.credenciales;
      for (const h of a.headers) if (!hs.includes(h) && !(todoH && h !== 'authorization'))
        problemas.push(`El header ${h} no está permitido.` + (h === 'authorization' && hs.includes('*') ? ' "*" nunca cubre Authorization.' : ''));
    }
    return { pasa: problemas.length === 0, problemas };
  }

  const cs = t => '"' + String(t).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';

  function codigo(a, exponer) {
    if (a.error || !a.cruzado) return '';
    const l = ['// Lo de CORS en tu Program.cs (el resto queda como lo tenés)',
      'builder.Services.AddCors(o => o.AddPolicy("front", p => p',
      `    .WithOrigins(${cs(a.front)})`,
      `    .WithMethods(${cs(a.metodo)})`];
    if (a.headers.length) l.push(`    .WithHeaders(${a.headers.map(cs).join(', ')})`);
    if (a.credenciales) l.push('    .AllowCredentials()');
    const exp = lista(exponer);
    if (exp.length) l.push(`    .WithExposedHeaders(${exp.map(cs).join(', ')})`);
    if (a.preflight) l.push('    .SetPreflightMaxAge(TimeSpan.FromMinutes(10))');
    l[l.length - 1] += '));';
    l.push('', 'var app = builder.Build();', '', 'app.UseRouting();', 'app.UseCors("front");      // antes de autenticación y autorización',
      'app.UseAuthentication();    // si usás autenticación', 'app.UseAuthorization();');
    return l.join('\n');
  }

  function fetchJs(a, url) {
    if (a.error) return '';
    const h = a.headers.map(x => `    ${JSON.stringify(x)}: '...'`);
    const o = [`  method: '${a.metodo}'`];
    if (a.credenciales) o.push("  credentials: 'include'");
    if (h.length) o.push('  headers: {\n' + h.join(',\n') + '\n  }');
    return `await fetch(${JSON.stringify(String(url).trim())}, {\n${o.join(',\n')}\n});`;
  }

  // Orden: lo más específico primero.
  const ERRORES = [
    [/mixed content/i, 'Contenido mixto (no es CORS)', 'La página está en https y la API en http.', 'Serví la API por https y cambiá la URL en el front.'],
    [/ERR_CERT|certificate/i, 'Certificado no confiable (no es CORS)', 'El navegador corta la conexión antes de leer ningún header.', 'En local: dotnet dev-certs https --trust, y reiniciá el navegador.'],
    [/ERR_CONNECTION_REFUSED|ERR_NAME_NOT_RESOLVED|CORS request did not succeed/i, 'La petición no llegó (casi nunca es CORS)', 'API apagada, puerto o host mal escrito, certificado, VPN o una extensión que bloquea.', 'Abrí la URL de la API en otra pestaña y revisá el puerto en launchSettings.json.'],
    [/protocol schemes|'file:\/\/|origin 'null'/i, 'La página no tiene un origen http', 'Abriste el HTML con doble clic (file://) o desde un iframe aislado: el origen es "null".', 'Levantá el front con un servidor local. No agregues "null" a los orígenes permitidos.'],
    [/redirect is not allowed|external redirect/i, 'El preflight recibe una redirección', 'Suele ser UseHttpsRedirection llamando por http, una barra final de más o un login que redirige.', 'Usá la URL https exacta de la API y no redirijas el OPTIONS.'],
    [/multiple (values|CORS header)/i, 'Access-Control-Allow-Origin repetido', 'Dos capas agregan el header: la app y además IIS, nginx o el API gateway.', 'Dejá CORS en un solo lugar.'],
    [/wildcard|not supported if the CORS header .Access-Control-Allow-Origin. is .\*/i, '"*" con credenciales', 'Si la petición manda cookies (credentials: include), no vale el comodín.', 'Usá WithOrigins("https://tu-front") con AllowCredentials(), o dejá de mandar credenciales.'],
    [/Access-Control-Allow-Credentials/i, 'Falta permitir credenciales', 'El front usa credentials: include (o withCredentials) y la API no responde Access-Control-Allow-Credentials: true.', 'Agregá AllowCredentials() a la política, o sacá credentials del fetch si usás un token Bearer.'],
    [/Access-Control-Allow-Headers/i, 'Header no permitido en el preflight', 'El front manda un header que la política no incluye (típico: authorization o content-type).', 'Agregalo en WithHeaders("authorization", "content-type").'],
    [/Access-Control-Allow-Methods/i, 'Método no permitido en el preflight', 'La política no incluye PUT, DELETE, PATCH o el que estés usando.', 'Agregalo en WithMethods("GET", "POST", "PUT", "DELETE").'],
    [/not have HTTP ok status|preflight response did not succeed/i, 'El preflight no devuelve 2xx', 'El OPTIONS da 401, 404, 405 o 500: autorización antes de CORS, IIS con autenticación de Windows, o un proxy que no lo deja pasar.', 'Poné UseCors antes de UseAuthentication/UseAuthorization y mirá el status del OPTIONS en Network.'],
    [/not equal to the supplied origin|does not match/i, 'El origen permitido no coincide', 'La API responde otro origen: cambia el puerto, http/https, localhost contra 127.0.0.1, o sobra una barra final.', 'Copiá el origen tal cual lo dice el error en WithOrigins, sin barra final.'],
    [/No 'Access-Control-Allow-Origin'|Allow-Origin' missing/i, 'La respuesta llega sin Access-Control-Allow-Origin', 'CORS no está configurado, el origen no está permitido, UseCors está mal ubicado, o el error real es un 500/502 cuya respuesta no trae el header.', 'Mirá el status en la pestaña Network. Si es 5xx, buscá la excepción en los logs; si es 200, revisá la política y UseCors.']
  ];

  function diagnosticar(texto) {
    const t = String(texto || '').replace(/[‘’]/g, "'");
    if (!t.trim()) return null;
    const e = ERRORES.find(x => x[0].test(t));
    return e ? { titulo: e[1], causa: e[2], arreglo: e[3] } : { titulo: 'No reconozco ese error', causa: 'Pegá el texto rojo completo de la consola (Chrome, Edge o Firefox).', arreglo: 'Mientras tanto, armá la petición abajo y revisá el OPTIONS en la pestaña Network.' };
  }

  const api = { origen, analizar, simular, codigo, fetchJs, diagnosticar };
  if (typeof module !== 'undefined') module.exports = api; else raiz.Cors = api;
})(this);
