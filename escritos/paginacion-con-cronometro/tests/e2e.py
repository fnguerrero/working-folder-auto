"""Recorrido en Chromium headless a 360 px y 1280 px, y coherencia entre datos y página.

Uso: python tests/e2e.py   (necesita: pip install playwright && playwright install chromium)
"""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ))
sys.dont_write_bytecode = True
from generar import generar  # noqa: E402

fallas = []


def chequear(ok, que):
    print(("ok    " if ok else "FALLA ") + que)
    if not ok:
        fallas.append(que)


html = (RAIZ / "index.html").read_text(encoding="utf-8")
chequear(html == generar(), "index.html coincide con resultados.json y Paginacion.cs")
chequear("{{" not in html, "no quedan marcadores sin reemplazar")

with sync_playwright() as p:
    try:
        navegador = p.chromium.launch(headless=True)
    except Exception:  # sin el Chromium de Playwright, se usa el Edge instalado
        navegador = p.chromium.launch(headless=True, channel="msedge")
    for ancho, alto, esquema in [(360, 740, "light"), (360, 740, "dark"), (1280, 800, "light"), (1280, 800, "dark")]:
        etiqueta = f"[{ancho}px {esquema}]"
        ctx = navegador.new_context(viewport={"width": ancho, "height": alto}, color_scheme=esquema)
        ctx.grant_permissions(["clipboard-read", "clipboard-write"])
        pag = ctx.new_page()
        errores = []
        pag.on("console", lambda m: errores.append(m.text) if m.type == "error" else None)
        pag.on("pageerror", lambda e: errores.append(str(e)))
        pag.goto((RAIZ / "index.html").as_uri())

        sobra = pag.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
        chequear(sobra <= 0, f"{etiqueta} sin scroll horizontal (sobra {sobra})")

        secciones = pag.locator("main h2[id]").count()
        chequear(secciones >= 9 and pag.locator("#toc-lateral li").count() == secciones, f"{etiqueta} índice con {secciones} entradas")
        chequear(pag.locator(".toc-lateral").is_visible() == (ancho >= 960), f"{etiqueta} índice lateral según ancho")

        if ancho < 960:
            pag.locator("details.toc-movil summary").click()
            pag.locator("#toc-movil a[data-id=count]").click()
        else:
            pag.locator("#toc-lateral a[data-id=count]").click()
        pag.wait_for_timeout(1500)
        arriba = pag.evaluate("document.getElementById('count').getBoundingClientRect().top")
        chequear(-5 <= arriba <= 130, f"{etiqueta} el índice navega a la sección (top {arriba:.0f})")
        chequear("activo" in (pag.locator("#toc-lateral a[data-id=count]").get_attribute("class") or ""), f"{etiqueta} resalta la sección activa")

        boton = pag.locator("pre .copiar").first
        boton.scroll_into_view_if_needed()
        boton.click()
        chequear(pag.locator("#toast").inner_text() == "Copiado", f"{etiqueta} botón copiar")
        chequear(not errores, f"{etiqueta} sin errores de consola {errores}")

        if len(sys.argv) > 1:
            pag.evaluate("window.scrollTo(0,0)")
            pag.wait_for_timeout(800)
            pag.screenshot(path=f"{sys.argv[1]}/{ancho}-{esquema}.png")
            pag.evaluate("document.getElementById('offset').scrollIntoView()")
            pag.wait_for_timeout(800)
            pag.screenshot(path=f"{sys.argv[1]}/{ancho}-{esquema}-tabla.png")
        ctx.close()
    navegador.close()

print(f"\n{len(fallas)} fallas")
sys.exit(1 if fallas else 0)
