"""Prueba de punta a punta, headless y en silencio, a 360x740 y 1280x800."""
import functools
import http.server
import pathlib
import threading

from playwright.sync_api import sync_playwright

CARPETA = pathlib.Path(__file__).resolve().parent.parent


class Callado(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def estado(p):
    return p.evaluate("heladeria.estado()")


def tocar_lienzo(p, x, y):
    caja = p.locator("#c").bounding_box()
    p.mouse.click(caja["x"] + x, caja["y"] + y)


srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Callado, directory=str(CARPETA)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{srv.server_port}/index.html?mudo&espera=250"

with sync_playwright() as pw:
    try:
        nav = pw.chromium.launch()
    except Exception:
        nav = pw.chromium.launch(channel="msedge")
    for ancho, alto in ((360, 740), (1280, 800)):
        p = nav.new_page(viewport={"width": ancho, "height": alto}, has_touch=ancho == 360)
        errores = []
        p.on("pageerror", lambda e: errores.append(str(e)))
        p.on("console", lambda m: m.type == "error" and errores.append(m.text))
        p.goto(url)

        botones = p.locator("nav button")
        assert botones.count() == 8
        for i in range(8):
            c = botones.nth(i).bounding_box()
            assert c["width"] >= 64 and c["height"] >= 64, ("botón chico", c)
            assert c["x"] >= 0 and c["x"] + c["width"] <= ancho and c["y"] + c["height"] <= alto, ("fuera", c)
        e = estado(p)
        assert e["tope"] >= 0, ("la torre no entra", e)
        assert e["cx"] + e["r"] < e["osoX"] - 1.15 * e["r"], ("el oso tapa el helado", e)

        # granas y cereza sin helado no hacen nada
        botones.nth(6).click()
        botones.nth(7).click()
        assert estado(p)["bochas"] == []

        botones.nth(0).click()
        if ancho == 360:
            botones.nth(1).tap()
        else:
            p.keyboard.press("2")
        botones.nth(6).click()
        botones.nth(7).click()
        b = estado(p)["bochas"]
        assert [x["gusto"] for x in b] == [0, 1], b
        assert b[1]["granas"] == 14 and b[1]["cereza"], b

        # teclado sobre un botón enfocado: una sola bocha
        botones.nth(2).focus()
        p.keyboard.press("Enter")
        assert len(estado(p)["bochas"]) == 3

        # tocar el osito se come la de arriba
        e = estado(p)
        tocar_lienzo(p, e["osoX"], e["osoY"])
        assert len(estado(p)["bochas"]) == 2
        p.keyboard.press("ArrowDown")
        assert len(estado(p)["bochas"]) == 1

        # completar la torre: festeja, no deja sumar y vuelve a empezar solo
        for i in range(5):
            botones.nth(i).click()
        e = estado(p)
        assert len(e["bochas"]) == 6 and e["ocupado"], e
        botones.nth(0).click()
        assert len(estado(p)["bochas"]) <= 6
        p.wait_for_timeout(350)
        p.screenshot(path=str(CARPETA / f"captura-{ancho}.png"))
        p.wait_for_function("!heladeria.estado().ocupado", timeout=8000)
        assert estado(p)["bochas"] == []
        botones.nth(3).click()
        assert len(estado(p)["bochas"]) == 1

        assert not estado(p)["audio"], "con ?mudo no tiene que crear audio"
        assert p.evaluate("document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth")
        assert not errores, errores
        print(f"OK {ancho}x{alto}")
        p.close()
    nav.close()
srv.shutdown()
