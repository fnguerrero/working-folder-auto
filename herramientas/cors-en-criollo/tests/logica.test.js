const test = require('node:test');
const assert = require('node:assert');
const C = require('../logica.js');
const base = { front: 'http://localhost:5173', api: 'https://localhost:7001/api/x', metodo: 'GET' };
const ok = { origenes: 'http://localhost:5173', metodos: 'PUT', headers: 'authorization, content-type', credenciales: true, status: 204 };

test('mismo origen: sin CORS; puerto distinto: cruzado', () => {
  assert.equal(C.analizar({ front: 'https://a.com', api: 'https://a.com:443/x' }).cruzado, false);
  assert.equal(C.analizar(base).cruzado, true);
});
test('GET simple y POST de formulario no hacen preflight', () => {
  assert.equal(C.analizar(base).preflight, false);
  assert.equal(C.analizar({ ...base, metodo: 'POST', contentType: 'text/plain;charset=utf-8' }).preflight, false);
});
test('JSON, Authorization y PUT hacen preflight', () => {
  const a = C.analizar({ ...base, metodo: 'PUT', contentType: 'application/json', headers: 'Authorization: Bearer x' });
  assert.equal(a.preflight, true);
  assert.deepEqual(a.headers, ['authorization', 'content-type']);
  assert.equal(C.simular(a, ok).pasa, true);
});
test('barra final en el origen', () => {
  const r = C.simular(C.analizar(base), { origenes: 'http://localhost:5173/' });
  assert.match(r.problemas[0], /mal escrito/);
});
test('"*" con credenciales falla y sin credenciales pasa', () => {
  assert.equal(C.simular(C.analizar({ ...base, credenciales: true }), { origenes: '*', credenciales: true }).pasa, false);
  assert.equal(C.simular(C.analizar(base), { origenes: '*' }).pasa, true);
});
test('el comodín de headers no cubre Authorization', () => {
  const a = C.analizar({ ...base, headers: 'authorization, x-a' });
  const r = C.simular(a, { origenes: '*', headers: '*', status: 204 });
  assert.equal(r.problemas.length, 1);
  assert.match(r.problemas[0], /nunca cubre/);
});
test('preflight 401 y contenido mixto', () => {
  const a = C.analizar({ ...base, metodo: 'DELETE' });
  assert.match(C.simular(a, { ...ok, metodos: 'DELETE', status: 401 }).problemas[0], /401/);
  assert.equal(C.analizar({ front: 'https://a.com', api: 'http://b.com' }).mixto, true);
  assert.equal(C.analizar({ front: 'https://a.com', api: 'http://localhost:5000' }).mixto, false);
});
test('código C# con la política', () => {
  const c = C.codigo(C.analizar({ ...base, metodo: 'PUT', credenciales: true }), 'X-Total');
  assert.match(c, /WithOrigins\("http:\/\/localhost:5173"\)/);
  assert.match(c, /AllowCredentials\(\)/);
  assert.match(c, /WithExposedHeaders\("X-Total"\)/);
  assert.match(c, /SetPreflightMaxAge\(.*\)\)\);/);
});
test('diagnóstico de mensajes reales', () => {
  const casos = [
    ["No 'Access-Control-Allow-Origin' header is present on the requested resource.", /sin Access/],
    ["Response to preflight request doesn't pass access control check: It does not have HTTP ok status.", /2xx/],
    ["Response to preflight request doesn't pass access control check: No 'Access-Control-Allow-Origin' header is present", /sin Access/],
    ["Request header field authorization is not allowed by Access-Control-Allow-Headers in preflight response.", /Header/],
    ["Method PUT is not allowed by Access-Control-Allow-Methods in preflight response.", /Método/],
    ["The value of the 'Access-Control-Allow-Origin' header in the response must not be the wildcard '*' when the request's credentials mode is 'include'.", /credenciales/],
    ["The 'Access-Control-Allow-Origin' header has a value 'http://a' that is not equal to the supplied origin.", /no coincide/],
    ["The 'Access-Control-Allow-Origin' header contains multiple values '*, *', but only one is allowed.", /repetido/],
    ["Response to preflight request doesn't pass access control check: Redirect is not allowed for preflight request.", /redirecci/],
    ["(Reason: CORS request did not succeed). Status code: (null).", /no llegó/]
  ];
  for (const [m, r] of casos) assert.match(C.diagnosticar(m).titulo, r, m);
  assert.equal(C.diagnosticar('  '), null);
});
