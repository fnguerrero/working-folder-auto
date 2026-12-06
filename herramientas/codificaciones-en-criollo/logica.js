// Codificaciones en criollo: base64, base64url, hex, URL, HTML y escapes de JSON. Sin dependencias.
(function (root) {
  'use strict';

  function bytes(texto) { return Array.from(new TextEncoder().encode(texto)); }
  function aTexto(b) { return new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(b)); }

  function base64(texto) {
    var b = bytes(texto), s = '';
    for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return btoa(s);
  }
  function base64url(texto) { return base64(texto).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }

  // Acepta base64 y base64url, con o sin relleno y con saltos de línea.
  function deBase64(t) {
    var s = String(t).replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(s)) return { error: 'Tiene caracteres que no son de base64.' };
    if (s.length % 4 === 1) return { error: 'El largo no es válido para base64 (sobra o falta algo).' };
    while (s.length % 4) s += '=';
    var bin; try { bin = atob(s); } catch (e) { return { error: 'No es base64 válido.' }; }
    var b = []; for (var i = 0; i < bin.length; i++) b.push(bin.charCodeAt(i));
    try { return { texto: aTexto(b), bytes: b }; } catch (e) { return { error: 'Es base64 válido, pero los bytes no forman texto UTF-8 (puede ser un archivo o contenido binario).', bytes: b }; }
  }

  function hex(texto) { return bytes(texto).map(function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join(''); }
  function deHex(t) {
    var s = String(t).replace(/0x/gi, '').replace(/[\s:,-]+/g, '');
    if (!/^[0-9a-fA-F]*$/.test(s)) return { error: 'Tiene caracteres que no son hexadecimales.' };
    if (s.length % 2) return { error: 'Tiene un dígito de más: el hexadecimal va de a dos por byte.' };
    var b = []; for (var i = 0; i < s.length; i += 2) b.push(parseInt(s.substr(i, 2), 16));
    try { return { texto: aTexto(b), bytes: b }; } catch (e) { return { error: 'Los bytes no forman texto UTF-8.', bytes: b }; }
  }

  function url(texto) { return encodeURIComponent(texto); }
  function deUrl(t) {
    try { return { texto: decodeURIComponent(String(t).replace(/\+/g, ' ')) }; } catch (e) { return { error: 'Hay un % mal formado (por ejemplo %zz o un %C3 suelto).' }; }
  }

  var ENT = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function html(texto) { return String(texto).replace(/[&<>"']/g, function (c) { return ENT[c]; }); }
  var INV = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
  function deHtml(t) {
    return { texto: String(t).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, function (m, e) {
      if (e[0] === '#') { var n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); try { return String.fromCodePoint(n); } catch (x) { return m; } }
      return Object.prototype.hasOwnProperty.call(INV, e.toLowerCase()) ? INV[e.toLowerCase()] : m;
    }) };
  }

  function jsonEscape(texto) { return JSON.stringify(String(texto)).slice(1, -1); }
  function deJsonEscape(t) { try { return { texto: JSON.parse('"' + String(t).replace(/\r?\n/g, '\\n').replace(/(^|[^\\])"/g, '$1\\"') + '"') }; } catch (e) { return { error: 'Hay un escape inválido (como \\u12 incompleto o una \\ suelta).' }; } }

  // Intenta adivinar qué viene pegado. Devuelve [{formato, texto}] de lo que decodifica bien.
  function adivinar(t) {
    t = String(t).trim(); var out = [];
    if (!t) return out;
    if (/^(?:0x)?(?:[0-9a-fA-F]{2}[\s:,-]?)+$/.test(t) && t.replace(/0x|[\s:,-]/gi, '').length >= 4) { var h = deHex(t); if (h.texto) out.push({ formato: 'hexadecimal', texto: h.texto }); }
    if (/^[A-Za-z0-9+/_-]{8,}={0,2}$/.test(t.replace(/\s+/g, ''))) { var b = deBase64(t); if (b.texto && /^[\x09\x0a\x0d\x20-\x7e\u00a0-\uffff]*$/.test(b.texto)) out.push({ formato: /[-_]/.test(t) ? 'base64url' : 'base64', texto: b.texto }); }
    if (/%[0-9a-fA-F]{2}/.test(t)) { var u = deUrl(t); if (u.texto && u.texto !== t) out.push({ formato: 'URL (porcentaje)', texto: u.texto }); }
    if (/&(#x?[0-9a-f]+|[a-z]+);/i.test(t)) { var e = deHtml(t); if (e.texto !== t) out.push({ formato: 'entidades HTML', texto: e.texto }); }
    if (/\\(u[0-9a-fA-F]{4}|[nrt"\\])/.test(t)) { var j = deJsonEscape(t); if (j.texto && j.texto !== t) out.push({ formato: 'escapes de JSON', texto: j.texto }); }
    return out;
  }

  var FORMATOS = [
    { id: 'base64', nombre: 'Base64', codif: base64, decod: deBase64, cs: 'Convert.ToBase64String(Encoding.UTF8.GetBytes(texto))', csDe: 'Encoding.UTF8.GetString(Convert.FromBase64String(texto))' },
    { id: 'base64url', nombre: 'Base64URL (JWT)', codif: base64url, decod: deBase64, cs: 'Base64UrlEncoder.Encode(texto)  // Microsoft.IdentityModel.Tokens', csDe: 'Base64UrlEncoder.Decode(texto)' },
    { id: 'hex', nombre: 'Hexadecimal', codif: hex, decod: deHex, cs: 'Convert.ToHexString(Encoding.UTF8.GetBytes(texto))', csDe: 'Encoding.UTF8.GetString(Convert.FromHexString(texto))' },
    { id: 'url', nombre: 'URL (porcentaje)', codif: url, decod: deUrl, cs: 'Uri.EscapeDataString(texto)', csDe: 'Uri.UnescapeDataString(texto)' },
    { id: 'html', nombre: 'Entidades HTML', codif: html, decod: deHtml, cs: 'WebUtility.HtmlEncode(texto)', csDe: 'WebUtility.HtmlDecode(texto)' },
    { id: 'json', nombre: 'Escape de JSON', codif: jsonEscape, decod: deJsonEscape, cs: 'JsonEncodedText.Encode(texto).ToString()', csDe: 'JsonSerializer.Deserialize<string>("\\"" + texto + "\\"")' }
  ];

  var api = { FORMATOS: FORMATOS, base64: base64, base64url: base64url, deBase64: deBase64, hex: hex, deHex: deHex, url: url, deUrl: deUrl, html: html, deHtml: deHtml, jsonEscape: jsonEscape, deJsonEscape: deJsonEscape, adivinar: adivinar, bytes: bytes };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Codif = api;
})(typeof self !== 'undefined' ? self : this);
