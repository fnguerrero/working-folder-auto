"""Arma index.html a partir de plantilla.html, resultados.json y experimento/Paginacion.cs.

Ningún número del escrito se tipea a mano: todos salen del JSON que escribe el experimento.
Uso: python generar.py
"""
import html
import json
import re
from pathlib import Path

AQUI = Path(__file__).resolve().parent


def numero(v):
    """Formato argentino. Los ms en 0 significan "menos de un milisegundo"."""
    if isinstance(v, str):
        return html.escape(v, quote=False)
    return f"{int(round(v)):,}".replace(",", ".")


def buscar(datos, ruta):
    for parte in ruta.split("."):
        datos = datos[int(parte)] if isinstance(datos, list) else datos[parte]
    return datos


def ms(v):
    return "&lt;1" if v < 1 else numero(v)


def n(v):
    return f'<td class="n">{v}</td>'


def fila(*celdas):
    return "<tr>" + "".join(celdas) + "</tr>"


def tabla(nombre, r):
    if nombre == "cap1":
        return "\n".join(
            fila(n(numero(x["salto"])), *(c for k in ("offset", "keyset") for c in
                 (n(numero(x[k]["filasLeidas"])), n(numero(x[k]["lecturas"])), n(ms(x[k]["ms"])))))
            for x in r["offsetVsKeyset"])
    if nombre == "formas":
        return "\n".join(
            fila(n(numero(x["salto"])), n(numero(x["keyset"]["lecturas"])), n(numero(x["keyset"]["filasLeidas"])),
                 n(numero(x["keysetOr"]["lecturas"])), n(numero(x["keysetOr"]["filasLeidas"])))
            for x in r["offsetVsKeyset"] if x["keysetOr"])
    if nombre == "indices":
        return "\n".join(
            fila(f"<td>{x['indice']}</td>", n(numero(x["salto"])),
                 n(numero(x["offset"]["lecturas"])), n(ms(x["offset"]["ms"])),
                 n(numero(x["keyset"]["lecturas"])), n(ms(x["keyset"]["ms"])))
            for x in r["indices"])
    if nombre == "filtro":
        consultas = [
            ("offset0", "Primera página, cliente chico"),
            ("mayorista", "Primera página, mayorista"),
            ("mayoristaKeyset", "Keyset a mitad de camino, mayorista"),
            ("mayoristaOffset", "<code>Skip(50_000)</code>, mayorista"),
            ("countCliente", "<code>CountAsync</code>, cliente chico"),
        ]
        f = r["filtro"]
        return "\n".join(
            fila(f"<td>{texto}</td>", *(c for k in ("soloIxFecha", "conIxCliente") for c in
                 (n(numero(f[k][clave]["lecturas"])), n(ms(f[k][clave]["ms"])))))
            for clave, texto in consultas)
    raise KeyError(nombre)


def generar():
    r = json.loads((AQUI / "resultados.json").read_text(encoding="utf-8-sig"))
    codigo = (AQUI / "experimento" / "Paginacion.cs").read_text(encoding="utf-8-sig").strip()

    def reemplazo(m):
        clave = m.group(1)
        if clave == "CODIGO":
            return html.escape(codigo, quote=False)
        tipo, _, resto = clave.partition(":")
        if tipo == "TABLA":
            return tabla(resto, r)
        if tipo == "FILA":
            x = buscar(r, resto)
            return n(numero(x["lecturas"])) + n(numero(x["filasLeidas"])) + n(ms(x["ms"]))
        if tipo == "ORDEN":
            x = buscar(r, resto)
            return "".join(n(numero(x[k])) for k in ("pedidas", "distintas", "repetidas"))
        valor = buscar(r, clave)
        if clave.endswith(".ms"):
            return ms(valor)
        return numero(valor)

    plantilla = (AQUI / "plantilla.html").read_text(encoding="utf-8")
    return re.sub(r"\{\{([A-Za-z0-9_.:]+)\}\}", reemplazo, plantilla)


if __name__ == "__main__":
    (AQUI / "index.html").write_text(generar(), encoding="utf-8", newline="\n")
    print("index.html generado")
