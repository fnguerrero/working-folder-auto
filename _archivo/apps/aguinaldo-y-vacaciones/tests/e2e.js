/* E2e con Playwright a 360x740 y 1280x720: node apps/aguinaldo-y-vacaciones/tests/e2e.js (EDGE=1 usa el Edge del sistema) */
"use strict";
const http = require("node:http"), fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
let chromium; try { ({ chromium } = require("playwright")); } catch { console.error("Falta Playwright"); process.exit(2); }
const RAIZ = path.join(__dirname, "..");
const srv = http.createServer((q, r) => { const f = path.join(RAIZ, q.url.split("?")[0] === "/" ? "index.html" : q.url.split("?")[0]); if (!f.startsWith(RAIZ) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "Content-Type": f.endsWith(".js") ? "text/javascript" : "text/html; charset=utf-8" }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  const url = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch(process.env.EDGE ? { channel: "msedge" } : {});
  for (const vp of [{ width: 360, height: 740 }, { width: 1280, height: 720 }]) {
    const page = await (await browser.newContext({ viewport: vp, locale: "es-AR" })).newPage(); const err = [];
    page.on("pageerror", (e) => err.push(String(e))); page.on("console", (m) => { if (m.type() === "error" && !/favicon|Failed to load resource/.test(m.text())) err.push(m.text()); });
    await page.goto(url);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "sin scroll horizontal " + vp.width);
    // sueldo 1.200.000, ingreso 2021-03-01: aguinaldo completo 600.000; 5 años no excede al 31/12/2026? sí (5,8) -> 21 días
    assert.match(await page.textContent("#sacMonto"), /600\.000,00/);
    assert.match(await page.textContent("#vacDias"), /21 días/);
    assert.match(await page.textContent("#vacDetalle"), /1\.008\.000,00/);
    assert.equal(await page.isHidden("#liq"), true);
    await page.fill("#egreso", "2026-09-15");
    await page.waitForSelector("#liq:not([hidden])");
    assert.match(await page.textContent("#liqDetalle"), /15 de 30/);
    await page.fill("#mejor", "1500000");
    assert.match(await page.textContent("#sacMonto"), /750\.000,00/);
    await page.selectOption("#semestre", "1");
    assert.match(await page.textContent("#sacDetalle"), /30\/06\/2026/);
    await page.fill("#ingreso", "2026-09-01");
    await page.selectOption("#semestre", "2");
    assert.match(await page.textContent("#sacMonto"), /proporcional/);
    assert.match(await page.textContent("#vacAviso"), /menos de la mitad/);
    assert.deepEqual(err, []);
    console.log("ok", vp.width);
  }
  await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
