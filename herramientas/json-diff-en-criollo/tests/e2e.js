/* E2e en Chromium headless (Playwright) a 360×740 y 1280×800.   node herramientas/json-diff-en-criollo/tests/e2e.js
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
    await page.click("#ejemplo");
    const t = await page.textContent("#resultado");
    assert.match(t, /\$\.edad/); assert.match(t, /texto y el otro como número/); assert.match(t, /\$\.email/); assert.match(t, /\$\.tags/);
    assert.match(t, /\$\.direccion\.piso/); assert.match(t, /espacios/);
    assert.ok(/\$\.roles/.test(t), "con orden distinto hay diferencias en roles");
    await page.check("#orden"); assert.ok(!/\$\.roles/.test(await page.textContent("#resultado")), "ignorando el orden desaparece roles");
    await page.fill("#b", "{'a':1}"); await page.click("#comparar");
    assert.match(await page.textContent("#eb"), /comillas dobles/); assert.ok(await page.locator("#resultado").isHidden());
    await page.fill("#a", '{"x":1}'); await page.fill("#b", '{"x":1}'); await page.click("#comparar");
    assert.match(await page.textContent("#resultado"), /Son iguales/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "sin scroll horizontal " + vp.width);
    assert.deepEqual(errores, [], "sin errores de consola");
    await page.click("#ejemplo");
    await page.screenshot({ path: path.join(RAIZ, vp.width === 360 ? "captura-360.png" : "captura-1280.png") });
    console.log("ok", vp.width);
  }
  await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
