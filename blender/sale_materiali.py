"""Materiali veri delle sale fatte nel codice (docs/finiture-lobby.md, «Luci calcolate nelle altre sale»).

  blender -b --factory-startup -P blender/sale_materiali.py

Per ogni materiale un'immagine di dettaglio 1024×1024 che si ripete, fatta dalle foto di Poly Haven già nel repo
(blender/textures/polyhaven, CC0) e dal granito: R = colore (0,5 = il colore di prima, più chiaro o più scuro attorno),
G = ruvidità (0,5 = quella di prima), B = altezza (per il rilievo). Il gioco (public/lobby3d/luci-calcolate.js) la
stende secondo la posizione nel mondo, quindi i pezzi fatti nel codice non hanno bisogno di mappe nuove; con la Bassa
non si usa. Scrive un PNG senza perdite in %TEMP%\dettagli; poi `node scripts/dettagli-jpg.mjs` fa i JPEG in
public/lobby3d/models/dettaglio-<nome>.jpg tenendo separati i tre canali (4:4:4: col JPEG normale di Blender, 4:2:0,
colore, ruvidità e rilievo si mescolavano e i bordi venivano a quadretti).
"""

import importlib.util
import math
import os
import tempfile

import bpy
import numpy as np

QUI = os.path.dirname(os.path.abspath(__file__))
MODELLI = os.path.join(QUI, "..", "public", "lobby3d", "models")
_spec = importlib.util.spec_from_file_location("spm", os.path.join(QUI, "sala_poker_materiali.py"))
spm = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(spm)
N = 1024


def _lum(px):
    return px[..., 0] * 0.2126 + px[..., 1] * 0.7152 + px[..., 2] * 0.0722


def _scala(f):
    """L'immagine a N×N (le foto sono già 1K)."""
    px = spm._leggi(f)
    if px.shape[0] != N:
        im = bpy.data.images.load(f, check_existing=False)
        im.scale(N, N)
        a = np.empty(N * N * 4, dtype=np.float32)
        im.pixels.foreach_get(a)
        bpy.data.images.remove(im)
        px = a.reshape(N, N, 4)
    return px


def _attorno(v, contrasto):
    """Attorno a 0,5: la variazione (in proporzione alla media) per contrasto."""
    return np.clip(0.5 + (v / max(v.mean(), 1e-3) - 1) * contrasto, 0, 1)


def _salva(nome, r, g, b):
    im = bpy.data.images.new(nome, N, N, alpha=False)
    px = np.ones((N, N, 4), dtype=np.float32)
    px[..., 0], px[..., 1], px[..., 2] = r, g, b
    im.colorspace_settings.name = "Non-Color"
    im.pixels.foreach_set(px.ravel())
    cartella = os.path.join(tempfile.gettempdir(), "dettagli")
    os.makedirs(cartella, exist_ok=True)
    im.filepath_raw = os.path.join(cartella, f"dettaglio-{nome}.png")
    im.file_format = "PNG"
    im.save()
    bpy.data.images.remove(im)
    print("salvato", nome)


def _morbido(a, passi=2):
    for _ in range(passi):
        a = (a + np.roll(a, 1, 0) + np.roll(a, -1, 0) + np.roll(a, 1, 1) + np.roll(a, -1, 1)) / 5
    return a


def legno():
    """Legno scuro (boiserie e tavoli): venature dalla foto, rilievo leggero lungo le venature."""
    col = _lum(_scala(os.path.join(spm.PH, "dark_wood_Diffuse.jpg")))
    ruv = _scala(os.path.join(spm.PH, "dark_wood_Rough.jpg"))[..., 0]
    alt = (col - col.min()) / (np.ptp(col) or 1)
    _salva("legno", _attorno(col, 0.45), _attorno(ruv, 0.5), alt)


def stoffa():
    """Stoffa da parati per i muri: la trama del velluto, poco contrasto nel colore."""
    col = _lum(_scala(os.path.join(spm.PH, "velour_velvet_Diffuse.jpg")))
    ruv = _scala(os.path.join(spm.PH, "velour_velvet_Rough.jpg"))[..., 0]
    alt = (col - col.min()) / (np.ptp(col) or 1)
    _salva("stoffa", _attorno(col, 0.25), _attorno(ruv, 0.4), alt)


def piastrelle():
    """Pavimento: 2×2 piastrelle di pietra (granito) da 60 cm con le fughe; l'immagine è 1,2 m."""
    gr = _lum(_scala(os.path.join(spm.TEX, "granito_colore.jpg")))
    rng = np.random.default_rng(5)
    mezzo = N // 2
    col = np.empty((N, N))
    for i in range(2):
        for j in range(2):
            dy, dx = rng.integers(0, N, 2)
            pezzo = np.roll(np.roll(gr, dy, 0), dx, 1)[:mezzo, :mezzo]
            if rng.random() < 0.5:
                pezzo = pezzo.T
            col[i * mezzo:(i + 1) * mezzo, j * mezzo:(j + 1) * mezzo] = pezzo * rng.uniform(0.92, 1.08)
    y, x = np.mgrid[0:N, 0:N]
    d = np.minimum(np.minimum(x % mezzo, mezzo - 1 - x % mezzo), np.minimum(y % mezzo, mezzo - 1 - y % mezzo))
    fuga = np.clip((d - 3) / 3.0, 0, 1)  # 0 nella fuga (circa 1,4 cm), 1 sulla piastrella, bordo smussato
    r = _attorno(col, 0.35) * (0.35 + 0.65 * fuga)
    g = np.clip(0.42 + 0.06 * _attorno(col, 1.0) + 0.35 * (1 - fuga), 0, 1)
    _salva("piastrelle", r, g, fuga)


def feltro():
    """Panno dei tavoli: feltro con la peluria fine, quasi niente nel colore."""
    rng = np.random.default_rng(9)
    fine = _morbido(rng.random((N, N)), 1)
    largo = spm._rumore(N, 6, 4)
    alt = 0.7 * (fine - fine.min()) / (np.ptp(fine) or 1) + 0.3 * largo
    _salva("feltro", _attorno(0.9 + 0.1 * alt, 0.6), _attorno(0.9 + 0.1 * fine, 0.4), alt)


def moquette():
    """Moquette a pelo fitto, tinta unita: solo il pelo e qualche macchia larga appena più chiara o scura (prima c'era
    il disegno di un tappeto con la cornice, che ripetuto faceva le mattonelle: bocciato dal proprietario)."""
    rng = np.random.default_rng(13)
    pelo = _morbido(rng.random((N, N)), 1)
    pelo = (pelo - pelo.min()) / (np.ptp(pelo) or 1)
    largo = spm._rumore(N, 3, 21)
    alt = 0.8 * pelo + 0.2 * largo
    _salva("moquette", _attorno(0.9 + 0.1 * alt, 0.8), _attorno(0.9 + 0.1 * pelo, 0.3), alt)


def intonaco():
    """Muri: intonaco dipinto, liscio, con una grana fine e ondulazioni larghe appena visibili (prima la trama del
    velluto, che sembrava moquette sui muri: bocciata dal proprietario)."""
    rng = np.random.default_rng(31)
    grana = _morbido(rng.random((N, N)), 2)
    grana = (grana - grana.min()) / (np.ptp(grana) or 1)
    onde = spm._rumore(N, 2, 33)
    alt = 0.35 * grana + 0.65 * onde
    _salva("intonaco", _attorno(0.95 + 0.05 * alt, 0.6), _attorno(0.95 + 0.05 * grana, 0.3), alt)


def pelle():
    """Pelle dei divanetti del cinema: la grana della pelle di Poly Haven (ruvidità e rilievo)."""
    ruv = _scala(os.path.join(spm.PH, "brown_leather_Rough.jpg"))[..., 0]
    alt = 1 - (ruv - ruv.min()) / (np.ptp(ruv) or 1)  # i pori, più ruvidi, stanno più in basso
    _salva("pelle", _attorno(0.8 + 0.2 * alt, 0.5), _attorno(ruv, 0.6), _morbido(alt, 1))


def parquet():
    """Parquet dell'atrio: la foto vera di un pavimento di rovere a doghe (Poly Haven, wood_floor): doghe, venature e
    giunti. Al posto del disegno fatto dal codice (13 dicembre 2026, il proprietario: «il parquet fa schifo»)."""
    col = _lum(_scala(os.path.join(spm.PH, "wood_floor_Diffuse.jpg")))
    ruv = _scala(os.path.join(spm.PH, "wood_floor_Rough.jpg"))[..., 0]
    # altezza: i giunti tra le doghe (scuri nella foto) più in basso, le venature appena
    alt = (col - col.min()) / (np.ptp(col) or 1)
    alt = _morbido(np.clip(alt * 1.4 - 0.2, 0, 1), 1)
    _salva("parquet", _attorno(col, 0.9), _attorno(ruv, 0.6), alt)


if __name__ == "__main__":
    import sys

    scelti = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else ["legno", "stoffa", "piastrelle", "feltro"]
    for nome in scelti:
        globals()[nome]()
