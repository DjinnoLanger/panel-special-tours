"""Convierte el Excel base (hoja BBDD) en datos-respaldo.js para la copia del panel en GitHub.

Uso: python herramientas/actualizar_datos.py ARCHIVO.xlsx datos-respaldo.js
Solo reescribe el archivo si las filas cambiaron, para no crear cambios vacíos.
"""
import datetime, json, re, sys, zoneinfo
import openpyxl

HOJA, MAX_FILAS = "BBDD", 3000
CAMPOS = [("pais", "PAIS"), ("madre", "AGENCIA MADRE"), ("agencia", "AGENCIA"),
          ("prog", "TIPO DE PROGRAMACIÓN"), ("res", "TIPO RESERVA"), ("zona", "ZONA")]


def num(v):
    if v is None or v == "":
        return 0.0
    if isinstance(v, (int, float)):
        return float(v)
    t = str(v).strip().replace("US$", "").replace("$", "").replace(" ", "")
    if "," in t:
        t = t.replace(".", "").replace(",", ".")
    try:
        return float(t)
    except ValueError:
        return 0.0


def leer(ruta):
    ws = openpyxl.load_workbook(ruta, read_only=True, data_only=True)[HOJA]
    filas = ws.iter_rows(values_only=True)
    cab = [str(int(c)) if isinstance(c, float) and c.is_integer() else str(c or "").strip().upper() for c in next(filas)]
    idx = {k: cab.index(n) for k, n in CAMPOS}
    anios = [(c, i) for i, c in enumerate(cab) if re.fullmatch(r"\d{4}", c)]
    salida = []
    for f in filas:
        f = list(f) + [None] * len(cab)
        if not any(str(f[i] or "").strip() for i in idx.values()):
            continue
        salida.append([str(f[idx[k]] or "").strip() for k, _ in CAMPOS] + [round(num(f[i]), 2) for _, i in anios])
        if len(salida) >= MAX_FILAS:
            break
    return [k for k, _ in CAMPOS] + [a for a, _ in anios], salida


def escribir(destino, columnas, filas):
    try:
        actual = open(destino, encoding="utf8").read()
    except FileNotFoundError:
        actual = ""
    cuerpo = ",\n".join("    " + json.dumps(f, ensure_ascii=False) for f in filas)
    columnas_js = json.dumps(columnas, separators=(",", ":"))
    m = re.search(r"filas: \[\n(.*)\n  \]", actual, re.S)
    if m and m.group(1) == cuerpo and columnas_js in actual:
        print("Sin cambios en los datos.")
        return False
    try:
        zona = zoneinfo.ZoneInfo("America/Santiago")
    except Exception:
        zona = datetime.timezone(datetime.timedelta(hours=-3))
    fecha = datetime.datetime.now(zona).strftime("%d-%m-%Y %H:%M")
    open(destino, "w", encoding="utf8", newline="\n").write(
        f"// Copia de la hoja {HOJA} del archivo base, tomada el {fecha}.\n"
        "// En GitHub la actualiza sola la tarea .github/workflows/actualizar-datos.yml.\n"
        "window.PANEL_RESPALDO = {\n"
        f'  fecha: "{fecha}",\n'
        f"  columnas: {columnas_js},\n"
        f"  filas: [\n{cuerpo}\n  ]\n}};\n")
    print(f"Datos actualizados: {len(filas)} filas.")
    return True


if __name__ == "__main__":
    columnas, filas = leer(sys.argv[1])
    if not filas:
        sys.exit("El archivo no tiene filas con datos; no se cambia nada.")
    escribir(sys.argv[2], columnas, filas)
