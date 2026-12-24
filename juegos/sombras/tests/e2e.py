"""E2e en Chromium headless (Playwright de Python): 360x740 y 1280x800, en silencio (?mudo).

    py -3 juegos/sombras/tests/e2e.py
"""
from pathlib import Path
from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parent.parent
URL = (RAIZ / "index.html").as_uri() + "?mudo&espera=1500"
# Cuenta cualquier intento de sonar: con ?mudo tiene que quedar en cero.
ESPIA = """
window.__sonidos = 0;
window.AudioContext = window.webkitAudioContext = function () { window.__sonidos++; throw new Error('mudo'); };
if (window.speechSynthesis) speechSynthesis.speak = function () { window.__sonidos++; };
"""


def centro(loc):
    c = loc.bounding_box()
    return c["x"] + c["width"] / 2, c["y"] + c["height"] / 2


def items(page):
    return [b.get_attribute("data-item") for b in page.locator(".pieza").all()]


def pieza(page, i):
    return page.locator(f'.pieza[data-item="{i}"]')


def sombra(page, i):
    return page.locator(f'.sombra[data-item="{i}"]')


def con_mouse(page, desde, hasta):
    page.mouse.move(*desde)
    page.mouse.down()
    page.mouse.move(*hasta, steps=8)
    page.mouse.up()


def con_dedo(cdp, desde, hasta):
    def toque(tipo, puntos):
        cdp.send("Input.dispatchTouchEvent", {"type": tipo, "touchPoints": puntos})

    toque("touchStart", [{"x": desde[0], "y": desde[1]}])
    for k in range(1, 9):
        toque("touchMove", [{"x": desde[0] + (hasta[0] - desde[0]) * k / 8,
                             "y": desde[1] + (hasta[1] - desde[1]) * k / 8}])
    toque("touchEnd", [])


def ronda_nueva(page, n):
    page.wait_for_selector(f'#escena[data-ronda="{n}"]')
    assert page.locator(".sombra.llena, .pieza.puesta, .confeti").count() == 0, "arranca limpia"


def probar(browser, ancho, alto):
    ctx = browser.new_context(viewport={"width": ancho, "height": alto}, has_touch=True)
    ctx.add_init_script(ESPIA)
    page = ctx.new_page()
    errores = []
    page.on("console", lambda m: errores.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errores.append(str(e)))
    page.goto(URL)
    cdp = ctx.new_cdp_session(page)

    assert page.locator(".pieza").count() == 3 and page.locator(".sombra").count() == 3
    for b in page.locator("button").all():
        c = b.bounding_box()
        assert c["width"] >= 100 and c["height"] >= 100, f"botón grande: {c}"
        assert c["x"] >= 0 and c["y"] >= 0 and c["x"] + c["width"] <= ancho and c["y"] + c["height"] <= alto, c
    orden_sombras = [s.get_attribute("data-item") for s in page.locator(".sombra").all()]
    assert sorted(orden_sombras) == sorted(items(page)) and orden_sombras != items(page)

    # Ronda 1: mal lugar y aire (vuelve sola), después mouse, dedo y toque + toque.
    a, b, c = items(page)
    origen = centro(pieza(page, a))
    for destino in (centro(sombra(page, b)), (ancho / 2, alto / 2)):
        con_mouse(page, origen, destino)
        page.wait_for_timeout(350)
        assert page.locator(".sombra[data-llena]").count() == 0
        assert all(abs(x - y) < 2 for x, y in zip(centro(pieza(page, a)), origen)), "vuelve a su lugar"
    page.screenshot(path=str(RAIZ / f"captura-{ancho}.png"))
    con_mouse(page, origen, centro(sombra(page, a)))
    page.wait_for_selector(f'.sombra.llena[data-item="{a}"]')
    con_dedo(cdp, centro(pieza(page, b)), centro(sombra(page, b)))
    page.wait_for_selector(f'.sombra.llena[data-item="{b}"]')
    pieza(page, c).tap()
    assert pieza(page, c).get_attribute("aria-pressed") == "true"
    sombra(page, c).tap()
    page.wait_for_selector("#escena.festejo")
    assert page.locator(".confeti").count() > 0

    # Ronda 2, sola: todo con teclado.
    ronda_nueva(page, 2)
    assert not set(items(page)) & {a, b, c}, "cambian los dibujos"
    for i in items(page):
        pieza(page, i).focus()
        page.keyboard.press("Enter")
        for _ in range(6):
            if page.evaluate("document.activeElement.matches('.sombra') && document.activeElement.dataset.item") == i:
                break
            page.keyboard.press("ArrowRight")
        page.keyboard.press("Space")
        page.wait_for_selector(f'.sombra.llena[data-item="{i}"]')

    # Ronda 3: toque en la sombra equivocada no pierde la elección; dos dedos a la vez no rompen.
    ronda_nueva(page, 3)
    a, b, c = items(page)
    pieza(page, a).tap()
    sombra(page, b).tap()
    assert page.locator(".sombra[data-llena]").count() == 0
    assert pieza(page, a).get_attribute("aria-pressed") == "true"
    sombra(page, a).tap()
    page.wait_for_selector(f'.sombra.llena[data-item="{a}"]')
    dedos = [centro(pieza(page, b)), centro(pieza(page, c))]
    finales = [centro(sombra(page, b)), centro(sombra(page, c))]
    for tipo, pts in (("touchStart", dedos), ("touchMove", finales), ("touchEnd", [])):
        cdp.send("Input.dispatchTouchEvent",
                 {"type": tipo, "touchPoints": [{"x": x, "y": y, "id": n} for n, (x, y) in enumerate(pts)]})
    ronda_nueva(page, 4)

    assert page.evaluate("window.__sonidos") == 0, "con ?mudo no suena"
    assert page.evaluate("document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth")
    assert errores == [], errores
    ctx.close()
    print("ok", ancho)


with sync_playwright() as p:
    try:
        nav = p.chromium.launch(headless=True, args=["--mute-audio"])
    except Exception:  # sin el Chromium de Playwright: usa el Edge instalado
        nav = p.chromium.launch(channel="msedge", headless=True, args=["--mute-audio"])
    for tam in ((360, 740), (1280, 800)):
        probar(nav, *tam)
    nav.close()
