const test = require('node:test');
const assert = require('node:assert');
const L = require('../logica.js');

test('base64 con acentos y emoji, ida y vuelta', () => {
  for (const t of ['hola', 'Ñandú: ¿qué tal?', 'día 😀', '']) assert.strictEqual(L.deBase64(L.base64(t)).texto, t);
  assert.strictEqual(L.base64('hola'), 'aG9sYQ==');
});

test('base64url sin relleno ni + /', () => {
  const t = '???>>>'; // genera + y / en base64 común
  assert.match(L.base64(t), /[+/]/);
  assert.doesNotMatch(L.base64url(t), /[+/=]/);
  assert.strictEqual(L.deBase64(L.base64url(t)).texto, t);
});

test('deBase64: errores claros', () => {
  assert.match(L.deBase64('ab$d').error, /no son de base64/);
  assert.match(L.deBase64('abcde').error, /largo/);
  assert.match(L.deBase64('/9j/').error, /UTF-8/); // arranque de un JPEG
});

test('hex: ida y vuelta, separadores y 0x', () => {
  assert.strictEqual(L.hex('Hi'), '4869');
  assert.strictEqual(L.deHex('0x48 0x69').texto, 'Hi');
  assert.strictEqual(L.deHex('48:69').texto, 'Hi');
  assert.match(L.deHex('486').error, /de más/);
  assert.match(L.deHex('zz').error, /hexadecimales/);
});

test('url: espacio como %20, + como espacio al decodificar, % malformado', () => {
  assert.strictEqual(L.url('a b&c=ñ'), 'a%20b%26c%3D%C3%B1');
  assert.strictEqual(L.deUrl('a+b%20c').texto, 'a b c');
  assert.match(L.deUrl('%zz').error, /mal formado/);
});

test('html: escapar y des-escapar, incluidas numéricas', () => {
  assert.strictEqual(L.html('<a href="x">&</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;');
  assert.strictEqual(L.deHtml('&lt;b&gt; &#65; &#x42; &amp;amp; &nopeno;').texto, '<b> A B &amp; &nopeno;');
});

test('escape de JSON', () => {
  assert.strictEqual(L.jsonEscape('a"b\nc\\'), 'a\\"b\\nc\\\\');
  assert.strictEqual(L.deJsonEscape('a\\"b\\nc').texto, 'a"b\nc');
  assert.match(L.deJsonEscape('\\u12').error, /inválido/);
});

test('adivinar reconoce formatos', () => {
  assert.strictEqual(L.adivinar('aG9sYSBtdW5kbw==')[0].texto, 'hola mundo');
  assert.strictEqual(L.adivinar('686f6c61')[0].formato, 'hexadecimal');
  assert.strictEqual(L.adivinar('a%20b%C3%B1')[0].texto, 'a bñ');
  assert.strictEqual(L.adivinar('&lt;p&gt;')[0].texto, '<p>');
  assert.deepStrictEqual(L.adivinar('hola'), []);
  assert.deepStrictEqual(L.adivinar(''), []);
});

test('todos los formatos tienen su C# y codifican/decodifican', () => {
  for (const f of L.FORMATOS) { assert.ok(f.cs && f.csDe); const r = f.decod(f.codif('Año 2026: <ok> "sí"')); assert.strictEqual(r.texto, 'Año 2026: <ok> "sí"', f.id); }
});
