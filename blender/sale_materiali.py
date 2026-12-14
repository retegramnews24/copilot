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


# --- Sala giochi (14 dicembre 2026, scelte del proprietario): pannelli di stoffa sui muri, piastrelle nere opache sotto
# la griglia neon, lacca coi segni d'uso, cromo spazzolato, carbonio con la trama vera


def _dal_bordo():
    """Per ogni punto la distanza (in punti dell'immagine) dal bordo più vicino: i bordi sono le fughe tra un pezzo e
    l'altro (l'immagine si ripete, quindi la fuga è a cavallo dei due lati)."""
    y, x = np.mgrid[0:N, 0:N]
    return np.minimum(np.minimum(x, N - 1 - x), np.minimum(y, N - 1 - y)).astype(np.float64)


def _passo(d, a, b):
    t = np.clip((d - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def pannelli():
    """Muri della sala giochi: pannelli fonoassorbenti imbottiti, rivestiti di stoffa, uno per immagine (l'immagine è
    1,133 m: tre pannelli nei 3,4 m del muro), coi bordi arrotondati e una fuga scura di circa 1 cm tra un pannello e
    l'altro."""
    col = _lum(_scala(os.path.join(spm.PH, "velour_velvet_Diffuse.jpg")))
    ruv = _scala(os.path.join(spm.PH, "velour_velvet_Rough.jpg"))[..., 0]
    trama = (col - col.min()) / (np.ptp(col) or 1)
    d = _dal_bordo()
    cuscino = _passo(d, 4, 34)  # 0 nella fuga, sale sul bordo arrotondato, 1 sul pannello
    alt = 0.15 * trama + 0.85 * cuscino
    r = _attorno(col, 0.2) * (0.45 + 0.55 * _passo(d, 3, 14))
    g = np.clip(_attorno(ruv, 0.3) + 0.15 * (1 - cuscino), 0, 1)
    _salva("pannelli", r, g, alt)


def ardesia():
    """Pavimento della sala giochi: piastrelle nere opache da 1 m (una per immagine), allineate con la griglia neon che
    resta sopra: le fughe stanno sotto le righe viola. Grana fine di pietra, appena visibile, e opaca (G alto: la
    ruvidità di prima, 0,45, diventa circa 0,8)."""
    gr = _lum(_scala(os.path.join(spm.TEX, "granito_colore.jpg")))
    rng = np.random.default_rng(41)
    grana = _morbido(rng.random((N, N)), 1)
    grana = (grana - grana.min()) / (np.ptp(grana) or 1)
    pietra = (gr - gr.min()) / (np.ptp(gr) or 1)
    onde = spm._rumore(N, 2, 43)
    d = _dal_bordo()
    fuga = _passo(d, 3, 7)  # 0 nella fuga (circa 0,7 cm), 1 sulla piastrella
    alt = (0.3 * grana + 0.2 * pietra + 0.1 * onde) * fuga + 0.4 * fuga
    r = _attorno(0.85 + 0.1 * pietra + 0.05 * onde, 0.6) * (0.5 + 0.5 * fuga)
    g = np.clip(0.88 + 0.06 * (grana - 0.5) + 0.06 * (1 - fuga), 0, 1)
    _salva("ardesia", r, g, alt)


def _graffi(quanti, seme, lungo=(20, 160)):
    """Graffietti sottili dritti in ogni direzione, ripetibili ai bordi: 0 = niente, 1 = graffio pieno."""
    rng = np.random.default_rng(seme)
    a = np.zeros((N, N))
    for _ in range(quanti):
        x0, y0 = rng.uniform(0, N, 2)
        ang = rng.uniform(0, math.pi)
        lung = rng.uniform(*lungo)
        forza = rng.uniform(0.3, 1.0)
        t = np.linspace(0, lung, int(lung * 2))
        xs = (x0 + t * math.cos(ang)).astype(int) % N
        ys = (y0 + t * math.sin(ang)).astype(int) % N
        a[ys, xs] = np.maximum(a[ys, xs], forza)
    return np.clip(_morbido(a, 1) * 2.5, 0, 1)


def lacca():
    """Lacca nera lucida dei cabinati: liscia, con pochi segni d'uso (graffietti fini e qualche zona appena più opaca
    dove si appoggiano le mani). L'immagine è 0,5 m."""
    graffi = _graffi(260, 51)
    opaco = spm._rumore(N, 3, 53)
    r = 0.5 + 0.06 * graffi
    g = np.clip(0.5 + 0.35 * graffi + 0.12 * (opaco - 0.5), 0, 1)
    alt = 0.5 - 0.1 * graffi
    _salva("lacca", r, g, alt)


def spazzolato():
    """Cromo spazzolato fine: righine orizzontali (lungo x dell'immagine) nella ruvidità e appena nel rilievo.
    L'immagine è 0,3 m."""
    rng = np.random.default_rng(61)
    righe = rng.random(N)
    righe = (righe + np.roll(righe, 1) + np.roll(righe, -1)) / 3
    fini = rng.random((N, N))
    # ogni riga cambia appena lungo la sua lunghezza (la spazzola non è uniforme)
    lungo = spm._rumore(N, 3, 63, sx=1.0, sy=0.15)
    v = 0.6 * righe[:, None] + 0.15 * _morbido(fini, 1) + 0.25 * lungo
    v = (v - v.min()) / (np.ptp(v) or 1)
    _salva("spazzolato", 0.5 + 0.06 * (v - 0.5), _attorno(0.8 + 0.2 * v, 0.8), v)


def carbonio():
    """Fibra di carbonio a saia 2×2: 12 fasci per lato nell'immagine (a 6 cm, fasci di 5 mm). I fasci in un verso e
    nell'altro prendono la luce in modo diverso (più chiari e più scuri a scacchi in diagonale), ogni fascio è un po'
    bombato e ha le fibre fini lungo la sua direzione."""
    fasci = 12
    lato = N / fasci
    y, x = np.mgrid[0:N, 0:N]
    i, j = (y // lato).astype(int), (x // lato).astype(int)
    fy, fx = (y % lato) / lato, (x % lato) / lato  # posizione dentro la cella, 0-1
    sopra_orizz = ((i + j) % 4) < 2  # saia 2×2: il fascio orizzontale sta sopra per due celle, poi quello verticale
    rng = np.random.default_rng(71)
    fibre_o = _morbido(rng.random((N, N)), 1)
    fibre_o = (fibre_o + np.roll(fibre_o, 3, 1) + np.roll(fibre_o, 6, 1) + np.roll(fibre_o, 9, 1)) / 4  # lungo x
    fibre_v = _morbido(rng.random((N, N)), 1)
    fibre_v = (fibre_v + np.roll(fibre_v, 3, 0) + np.roll(fibre_v, 6, 0) + np.roll(fibre_v, 9, 0)) / 4  # lungo y
    bomba = np.where(sopra_orizz, np.sin(math.pi * fy), np.sin(math.pi * fx))
    fibre = np.where(sopra_orizz, fibre_o, fibre_v)
    fibre = (fibre - fibre.min()) / (np.ptp(fibre) or 1)
    r = np.where(sopra_orizz, 0.62, 0.4) + 0.08 * (fibre - 0.5) - 0.12 * (1 - bomba)
    g = np.clip(0.5 + 0.15 * (fibre - 0.5) + 0.12 * (1 - bomba), 0, 1)
    alt = 0.75 * bomba + 0.25 * fibre
    _salva("carbonio", np.clip(r, 0, 1), g, alt)


if __name__ == "__main__":
    import sys

    scelti = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else ["legno", "stoffa", "piastrelle", "feltro"]
    for nome in scelti:
        globals()[nome]()
