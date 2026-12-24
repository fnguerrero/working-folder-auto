"""e2e con Playwright a 360 y 1280 px, en silencio. Uso: py -3 tests/e2e.py"""
import pathlib
from playwright.sync_api import sync_playwright

RAIZ = pathlib.Path(__file__).resolve().parent.parent
URL = (RAIZ / 'index.html').as_uri() + '?mudo&espera=700'

with sync_playwright() as p:
    try:
        navegador = p.chromium.launch()
    except Exception:
        navegador = p.chromium.launch(channel='msedge')
    for ancho, alto in ((360, 740), (1280, 720)):
        pagina = navegador.new_page(viewport={'width': ancho, 'height': alto}, has_touch=True)
        errores = []
        pagina.on('pageerror', lambda e: errores.append(str(e)))
        pagina.goto(URL)

        def punto(x, y):  # de coordenadas del dibujo a pantalla
            return pagina.evaluate('([x,y]) => { const p = new DOMPoint(x,y).matrixTransform(document.getElementById("escena").getScreenCTM()); return [p.x,p.y]; }', [x, y])

        def tocar(x, y):
            pagina.touchscreen.tap(*punto(x, y))

        def cantidad(sel):
            return pagina.locator(sel).count()

        for _ in range(3):
            tocar(50, 100)
        assert cantidad('.adorno') == 3, 'tocar el árbol cuelga adornos'
        tocar(8, 30)
        assert cantidad('.copo') == 5 and cantidad('.adorno') == 3, 'tocar el cielo hace nevar'
        tocar(50, 15)
        assert cantidad('svg.fiesta') == 1, 'la estrella enciende la fiesta'
        for i, x in enumerate((17, 50, 83)):
            tocar(x, 137)
            assert cantidad('.regalo.abierto') == i + 1, 'cada regalo se abre'
        primero = pagina.locator('.juguete').first.text_content()
        tocar(17, 137)
        assert pagina.locator('.juguete').first.text_content() == primero, 'tocar de nuevo no cambia el juguete'
        pagina.screenshot(path=str(RAIZ / f'captura-{ancho}.png'))
        pagina.wait_for_timeout(1700)
        assert cantidad('.regalo.abierto') == 0 and cantidad('.copo') == 0, 'se cierran y la nieve se limpia'
        for _ in range(45):
            tocar(50, 100)
        assert cantidad('.adorno') == 40, 'tope de adornos'
        caja = pagina.evaluate('() => { const r = [...document.querySelectorAll("#estrella, .regalo")].map(e => e.getBoundingClientRect()); return [Math.min(...r.map(b=>b.left)), Math.min(...r.map(b=>b.top)), Math.max(...r.map(b=>b.right)), Math.max(...r.map(b=>b.bottom))]; }')
        assert caja[0] >= 0 and caja[1] >= 0 and caja[2] <= ancho and caja[3] <= alto, f'todo dentro de la pantalla: {caja}'
        assert not errores, errores
        print(ancho, 'ok')
        pagina.close()
    navegador.close()
