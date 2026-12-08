/* E2e en Chromium headless (Playwright): 360×740 y 1280×800, siempre en silencio (?mudo).   node juegos/cucu/tests/e2e.js
   Con CHROME=<ruta a chrome.exe> usa un Chromium ya instalado. */
"use strict";
const path = require("node:path"); const assert = require("node:assert/strict"); const { pathToFileURL } = require("node:url");
let chromium; try { ({ chromium } = require("playwright")); } catch { console.error("Falta Playwright: npm i -D playwright && npx playwright install chromium"); process.exit(2); }
const RAIZ = path.join(__dirname, "..");
(async () => {
  const url = pathToFileURL(path.join(RAIZ, "index.html")).href + "?mudo&espera=900";
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  for (const vp of [{ width: 360, height: 740 }, { width: 1280, height: 800 }]) {
    const page = await (await browser.newContext({ viewport: vp, hasTouch: true })).newPage(); const errores = [];
    page.on("console", (m) => { if (m.type() === "error") errores.push(m.text()); }); page.on("pageerror", (e) => errores.push(String(e)));
    await page.goto(url);
    const bs = page.locator("button"); assert.equal(await bs.count(), 4);
    for (let i = 0; i < 4; i++) { const c = await bs.nth(i).boundingBox(); assert.ok(c.width >= 100 && c.height >= 100 && c.x + c.width <= vp.width && c.y + c.height <= vp.height, "botón grande y dentro de la pantalla"); await bs.nth(i).tap(); }
    const abiertos = await page.locator("button.abierto").evaluateAll((l) => l.map((b) => b.dataset.animal));
    assert.equal(abiertos.length, 4); assert.equal(new Set(abiertos).size, 4, "no se repiten a la vista");
    await bs.nth(0).tap(); assert.equal(await bs.nth(0).getAttribute("data-animal"), abiertos[0], "tocar de nuevo no cambia el animal");
    await page.waitForTimeout(400); await page.screenshot({ path: path.join(RAIZ, vp.width === 360 ? "captura-360.png" : "captura-1280.png") });
    await page.waitForTimeout(900); assert.equal(await page.locator("button.abierto").count(), 0, "se vuelven a esconder");
    assert.deepEqual(errores, [], "sin errores de consola");
    console.log("ok", vp.width);
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
