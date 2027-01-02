import pathlib
from playwright.sync_api import sync_playwright

BASE = pathlib.Path(__file__).resolve().parent.parent
URL = (BASE / 'index.html').as_uri() + '?mudo&espera=120'

with sync_playwright() as p:
    try:
        b = p.chromium.launch()
    except Exception:
        b = p.chromium.launch(channel='msedge')
    for w, h in ((360, 740), (1280, 800)):
        pg = b.new_page(viewport={'width': w, 'height': h}, has_touch=True)
        errores = []
        pg.on('pageerror', lambda e: errores.append(str(e)))
        pg.goto(URL)
        estado = lambda: pg.evaluate('heladeria.estado()')
        libre = lambda: pg.wait_for_function('!heladeria.estado().ocupado')
        botones = pg.locator('#barra button')
        assert botones.count() == 6
        caja = botones.first.bounding_box()
        assert caja['width'] >= 64 and caja['height'] >= 64
        assert pg.evaluate('document.documentElement.scrollHeight') <= h
        e = estado()
        assert e['arriba'] >= 112 and e['derecha'] <= e['W'] and e['izquierda'] >= 0, e
        # equivocado: no cambia nada
        botones.nth((e['siguiente'] + 1) % 6).click(force=True)
        assert estado()['puestas'] == 0
        for n in range(9):
            s = estado()['siguiente']
            if n % 3 == 0:
                botones.nth(s).tap(force=True)
            elif n % 3 == 1:
                botones.nth(s).click(force=True)
            else:
                pg.keyboard.press(str(s + 1))
            if n == 1:
                pg.wait_for_timeout(700)
                pg.screenshot(path=str(BASE / f'captura-{w}.png'))
            if n % 3 == 2:
                esperado = ['¡Una estrella!', '¡Dos estrellas!', '¡Tres estrellas!'][n // 3]
                pg.wait_for_function('t => heladeria.estado().cartel === t', arg=esperado)
            libre()
            if n < 8:
                assert estado()['estrellas'] == (n + 1) // 3, estado()
        e = estado()
        assert e['ganados'] == 1 and e['estrellas'] == 0 and e['audio'] is False, e
        assert not errores, errores
        print(w, 'ok')
    b.close()
