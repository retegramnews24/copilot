# Aston Martin Valkyrie, livrea 23 dell'IMSA 2026 (blu con i fili gialli), con la 24 uguale per la seconda auto. Fuori da Blender
# (python, numpy e pillow): parte dal disegno della 007 (textures/valkyrie-livrea-007.png), che ha la stessa forma e gli stessi fili:
# cambia i colori, toglie la bandiera dalla pinna e riscrive i numeri. Poi i file del gioco, come valkyrie_disegni_gioco.py.
#   python3 valkyrie_imsa_livrea.py <cartella di uscita>
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

QUI, USCITA = os.path.dirname(os.path.abspath(__file__)), sys.argv[1]
Image.MAX_IMAGE_PIXELS = None
K, H = 1400, 8192
CARATTERE = '/usr/share/fonts/truetype/liberation/LiberationSans-%s.ttf'
NERO, BIANCO, GIALLO, BLU = (10, 11, 14), (240, 240, 238), (246, 196, 20), (12, 58, 112)
A = np.array(Image.open(os.path.join(QUI, 'textures', 'valkyrie-livrea-007.png')).convert('RGB'))

# zone del foglio: nome -> (posto x, posto y dal basso, inizio u, inizio v), come VISTE in valkyrie_livree.py
FOGLIO = {'sin': (0, 0, -2.50, .05), 'des': (0, 1470, -2.50, .05), 'alto': (0, 2940, -2.50, -1.03), 'dav': (0, 5840, -1.03, .05), 'pin_s': (2900, 5840, .68, .58), 'pin_d': (2900, 6670, .68, .58)}


def dove(n, u0, v0, u1, v1):  # rettangolo in metri -> righe e colonne del foglio
    px, py, a, b = FOGLIO[n]
    return slice(round(H - py - (v1 - b) * K), round(H - py - (v0 - b) * K)), slice(round(px + (u0 - a) * K), round(px + (u1 - a) * K))


# petrolio -> blu quasi unito, lime -> giallo; neri, bianchi e adesivi restano
for r in range(0, H, 512):
    B = A[r:r + 512].astype(np.float32) / 255
    M, m = B.max(2), B.min(2)
    s = (M - m) / np.maximum(M, 1e-4)
    d = np.maximum(M - m, 1e-4)
    tinta = np.where(M == B[..., 0], ((B[..., 1] - B[..., 2]) / d) % 6, np.where(M == B[..., 1], (B[..., 2] - B[..., 0]) / d + 2, (B[..., 0] - B[..., 1]) / d + 4)) * 60
    petrolio = np.clip((tinta - 155) / 10, 0, 1) * np.clip((195 - tinta) / 10, 0, 1) * np.clip((s - .25) / .3, 0, 1)
    lime = np.clip((tinta - 56) / 5, 0, 1) * np.clip((150 - tinta) / 30, 0, 1) * np.clip((s - .15) / .3, 0, 1)
    f = np.clip((M - .22) / .24, 0, 1)[..., None]
    blu = np.array((.035, .185, .375)) + (np.array((.045, .250, .490)) - np.array((.035, .185, .375))) * f
    B += (blu - B) * petrolio[..., None]
    B += (np.array(GIALLO) / 255 * np.minimum(M / .87, 1)[..., None] - B) * (lime * (1 - petrolio))[..., None]
    A[r:r + 512] = np.clip(B * 255 + .5, 0, 255)


def adesivo(largo, alto, fondo, parti, bordo=None):  # cartello piano: parti = (testo, colore, u, v, alto lettere, largo massimo), metri dal centro
    k = 2
    w, h = round(largo * K) * k, round(alto * K) * k
    im = Image.new('RGB', (w, h), bordo or fondo)
    if bordo:
        ImageDraw.Draw(im).rectangle((14, 14, w - 15, h - 15), fill=fondo)
    for testo, colore, u, v, a, la in parti:
        f = ImageFont.truetype(CARATTERE % 'BoldItalic', 400)
        x0, y0, x1, y1 = f.getbbox(testo)
        t = Image.new('L', (x1 - x0, y1 - y0))
        ImageDraw.Draw(t).text((-x0, -y0), testo, font=f, fill=255)
        t = t.resize((max(1, min(round(la * K * k), round(t.width * a * K * k / t.height))), round(a * K * k)), Image.LANCZOS)
        im.paste(colore, (round(w / 2 + u * K * k - t.width / 2), round(h / 2 - v * K * k - t.height / 2)), t)
    return np.array(im.resize((w // k, h // k), Image.BOX))


def incolla(n, u, v, P):  # centro in metri; 'alto' ha la x in verticale, 'des' e' allo specchio
    if n == 'alto':
        P, (u, v) = P[::-1, ::-1].transpose(1, 0, 2), (v, u)
    elif n in ('des', 'pin_d'):
        P = P[:, ::-1]
    px, py, a, b = FOGLIO[n]
    i, j = round(H - py - (v - b) * K - P.shape[0] / 2), round(px + (u - a) * K - P.shape[1] / 2)
    A[i:i + P.shape[0], j:j + P.shape[1]] = P


# pinna: via la bandiera, blu scuro col filo giallo in alto
for n in ('pin_s', 'pin_d'):
    Z = A[dove(n, .68, .58, 2.52, 1.16)]
    blu = (Z[..., 2] > Z[..., 0].astype(int) + 25) & (Z[..., 0] < 90)
    Z[blu] = BLU
# via l'adesivo HYPERCAR dal muso: nell'IMSA la classe e' scritta sul fianco
for n, r in (('alto', (-2.345, -.505, -2.175, -.325)), ('dav', (-.50, .33, -.33, .50))):
    Z = A[dove(n, *r)].astype(int)
    via = (Z[..., 0] - Z[..., 2] < 90) | (Z[..., 1] < 100)
    A[dove(n, *r)][via] = (12, 64, 124)
A[H - 7850 - 256:H - 7850, 200:456] = (12, 52, 100)  # la macchia da cui prendono il colore gli specchietti: blu, non gialli
NUMERI = ('23', '24')
base = A.copy()
for numero in NUMERI:
    A = base.copy()
    incolla('alto', 0, -1.877, adesivo(.356, .352, BIANCO, [(numero, NERO, 0, -.030, .215, .30), ('BINOTTO GT', BIANCO, 0, .140, .034, .24)]))
    Z = A[dove('alto', -1.755, -.172, -1.703, .172)]  # testata nera del cartello
    Z[:] = NERO
    incolla('alto', 0, -1.729, adesivo(.344, .050, NERO, [('BINOTTO GT', BIANCO, 0, 0, .030, .24)]))
    Z = A[dove('dav', -.19, .05, .19, .95)]
    i, j = np.nonzero((Z[..., 0] > 120) & (Z[..., 1] < 70) & (Z[..., 2] < 90))
    Z[i.min():i.max() + 1, j.min():j.max() + 1] = NERO
    for n in ('sin', 'des'):
        incolla(n, .630, .297, adesivo(.334, .254, NERO, [(numero, BIANCO, 0, -.022, .165, .27), ('BINOTTO GT', BIANCO, 0, .097, .026, .24)]))
        incolla(n, .352, .254, adesivo(.190, .165, BIANCO, [('GTP', NERO, 0, 0, .070, .15)], bordo=NERO))
    im = Image.fromarray(A)
    for lato, dopo, q in ((4096, '', 84), (2048, '-piccola', 80)):
        f = os.path.join(USCITA, 'valkyrie-%s%s.webp' % (numero, dopo))
        im.resize((lato, lato), Image.BOX).save(f, quality=q, method=6)
        print(os.path.basename(f), round(os.path.getsize(f) / 1024), 'KB')
