/* E2e en Chromium headless (Playwright) a 360×740 y 1280×800.   node herramientas/http-en-criollo/tests/e2e.js */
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
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "sin scroll horizontal " + vp.width);
    assert.ok((await page.locator("#lista details").count()) >= 30, "lista completa");
    await page.selectOption("#sit", { label: "El email ya está registrado" });
    assert.match(await page.textContent("#respuesta"), /409 Conflict/);
    await page.click("#respuesta a"); assert.ok(await page.locator("#c409").evaluate((e) => e.open), "abre el 409");
    await page.fill("#q", "timeout"); assert.ok((await page.locator("#lista details").count()) <= 3);
    await page.fill("#q", "zzzz"); assert.match(await page.textContent("#lista"), /Nada con eso/);
    await page.fill("#q", ""); await page.click('#filtros button[data-f="5"]');
    assert.ok(await page.locator("#lista details").evaluateAll((l) => l.every((e) => e.querySelector(".num").textContent[0] === "5")));
    await page.fill("#otro", "418"); assert.match(await page.textContent("#otroResp"), /culpa del cliente/i);
    assert.deepEqual(errores, [], "sin errores de consola");
    if (vp.width === 360) await page.screenshot({ path: path.join(RAIZ, "captura-360.png") }); else await page.screenshot({ path: path.join(RAIZ, "captura-1280.png") });
    console.log("ok", vp.width);
  }
  await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
