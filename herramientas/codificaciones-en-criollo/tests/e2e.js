/* E2e en Chromium headless (Playwright) a 360×740 y 1280×800.   node herramientas/codificaciones-en-criollo/tests/e2e.js
   Con CHROME=<ruta a chrome.exe> usa un Chromium ya instalado. */
"use strict";
const http = require("node:http"); const fs = require("node:fs"); const path = require("node:path"); const assert = require("node:assert/strict");
let chromium; try { ({ chromium } = require("playwright")); } catch { console.error("Falta Playwright: npm i -D playwright && npx playwright install chromium"); process.exit(2); }
const RAIZ = path.join(__dirname, "..");
function servir() { return new Promise((res) => { const srv = http.createServer((req, r) => { const ruta = req.url.split("?")[0] === "/" ? "/index.html" : req.url.split("?")[0]; const a = path.normalize(path.join(RAIZ, ruta)); if (!a.startsWith(RAIZ) || !fs.existsSync(a)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "Content-Type": a.endsWith(".js") ? "text/javascript; charset=utf-8" : "text/html; charset=utf-8" }); fs.createReadStream(a).pipe(r); }); srv.listen(0, "127.0.0.1", () => res({ srv, url: `http://127.0.0.1:${srv.address().port}/` })); }); }
(async () => {
  const { srv, url } = await servir(); const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  for (const vp of [{ width: 360, height: 740 }, { width: 1280, height: 800 }]) {
    const page = await (await browser.newContext({ viewport: vp })).newPage(); const errores = [];
    page.on("console", (m) => { if (m.type() === "error") errores.push(m.text()); }); page.on("pageerror", (e) => errores.push(String(e)));
    await page.goto(url);
    await page.fill("#entrada", "Año 2026: ¿qué tal?");
    let t = await page.textContent("#salida");
    assert.match(t, /Base64/); assert.match(t, /Convert\.ToBase64String/); assert.match(t, /A%C3%B1o/); assert.equal(await page.locator("#salida .res").count(), 6);
    await page.click("#mDec"); await page.fill("#entrada", "aG9sYSBtdW5kbw==");
    t = await page.textContent("#salida"); assert.match(t, /Parece base64/); assert.match(t, /hola mundo/);
    await page.fill("#entrada", "a%20b%C3%B1"); assert.match(await page.textContent("#salida"), /Parece URL/);
    await page.fill("#entrada", "ab$d"); assert.match(await page.textContent("#salida"), /No reconozco/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "sin scroll horizontal " + vp.width);
    assert.deepEqual(errores, [], "sin errores de consola");
    await page.fill("#entrada", "eyJhIjoiw7EifQ"); await page.screenshot({ path: path.join(RAIZ, vp.width === 360 ? "captura-360.png" : "captura-1280.png") });
    console.log("ok", vp.width);
  }
  await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
