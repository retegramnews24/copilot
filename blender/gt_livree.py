# Binotto GT, livree della GT nuova. Si lancia dopo gt_nuova_build.py (lo chiama lui, in fondo) e non cambia la forma.
# Ogni livrea e' un disegno solo (textures/gt-livrea-NOME.png) piu' una lista di colori per i pezzi non verniciati.
# Il colore si decide punto per punto sull'auto vera (x, y, z), poi si stende sul disegno: cosi' le righe continuano da un pezzo
# all'altro e le scritte sono dritte su tutti e due i lati. x positivo = sinistra, y negativo = davanti, metri.
#   metti_livrea('menta')      cambia livrea all'auto (il disegno deve gia' esserci)
#   disegna_livrea('menta')    rifa' il disegno
import math
import os
import struct
import zlib

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

LATO = globals().get('LATO_LIVREA', 8192)
K = LATO / 8192 * 1400  # punti del disegno per metro
CARTELLA = os.path.join(os.path.dirname(bpy.data.filepath), 'textures')
GT = bpy.data.collections['GT_NUOVA']


def tinta(nome, colore, ruvido=.4, metallo=0.0):  # materiale in tinta unita
    m = bpy.data.materials.get(nome) or bpy.data.materials.new(nome)
    if m.node_tree is None:
        m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*colore, 1)
    b.inputs['Roughness'].default_value = ruvido
    b.inputs['Metallic'].default_value = metallo
    m.diffuse_color = (*colore, 1)
    m.roughness, m.metallic = ruvido, metallo
    return m


def con_disegno(m, im):  # il colore del materiale viene dal disegno
    nodi = m.node_tree.nodes
    t = next((k for k in nodi if k.type == 'TEX_IMAGE'), None) or nodi.new('ShaderNodeTexImage')
    t.image = im
    m.node_tree.links.new(t.outputs['Color'], next(k for k in nodi if k.type == 'BSDF_PRINCIPLED').inputs['Base Color'])
    nodi.active = t


def scrivi_png(file, A):  # A: righe dal basso, 3 colori da 0 a 255
    h, w = A.shape[:2]
    grezzo = np.zeros((h, 1 + w * 3), np.uint8)
    grezzo[:, 1:] = A[::-1].reshape(h, -1)
    grezzo[:, 1:][:, 3:] -= A[::-1].reshape(h, -1)[:, :-3].copy()
    grezzo[:, 0] = 1
    pezzo = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d))
    with open(file, 'wb') as f:
        f.write(b'\x89PNG\r\n\x1a\n' + pezzo(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + pezzo(b'IDAT', zlib.compress(grezzo.tobytes(), 6)) + pezzo(b'IEND', b''))


def carica(nome):
    im = bpy.data.images.get(nome)
    if im is None:
        im = bpy.data.images.load(os.path.join(CARTELLA, nome + '.png'))
        im.name = nome
    else:
        if im.packed_file:
            im.unpack(method='REMOVE')
        im.source = 'FILE'
        im.filepath = os.path.join(CARTELLA, nome + '.png')
        im.reload()
    im.pack()
    im.filepath = '//textures/' + nome + '.png'
    im.use_fake_user = True  # resta nel file anche quando l'auto ne porta un'altra
    return im


# --- riquadri del disegno: nome -> (asse guardato, verso di chi guarda, asse u, asse v, inizio u, inizio v, largo m, alto m, posto x, posto y)
VISTE = {
    'sin': (0, 1, 1, 2, -2.42, -.10, 4.72, 1.36, 0, 0),
    'des': (0, -1, 1, 2, -2.42, -.10, 4.72, 1.36, 0, 1904),
    'alto': (2, 1, 1, 0, -2.42, -1.03, 4.72, 2.06, 0, 3808),
    'dav': (1, -1, 0, 2, -1.03, .0, 2.06, 1.0714, 0, 6692),
    'die': (1, 1, 0, 2, -1.03, .0, 2.06, 1.0714, 2884, 6692),
    'ala_su': (2, 1, 1, 0, 1.98, -.95, .42, 1.90, 6608, 0),
    'ala_giu': (2, -1, 1, 0, 1.98, -.95, .42, 1.90, 7196, 0),
    'par_se': (0, 1, 1, 2, 1.95, .97, .46, .27, 6608, 2660),
    'par_si': (0, -1, 1, 2, 1.95, .97, .46, .27, 7252, 2660),
    'par_de': (0, -1, 1, 2, 1.95, .97, .46, .27, 6608, 3038),
    'par_di': (0, 1, 1, 2, 1.95, .97, .46, .27, 7252, 3038),
    'spe_s': (1, -1, 0, 2, .68, .72, .35, .21, 6608, 3416),
    'spe_d': (1, -1, 0, 2, -1.03, .72, .35, .21, 7098, 3416),
}
CORPO = ('sin', 'des', 'alto', 'dav', 'die')


# --- maschere: contorni -> quanto e' coperto ogni punto, coi bordi lisci
def maschera(E, w, h, sotto=4):  # E: lati (n, 2, 2) in punti; dentro = numero dispari di bordi
    H = h * sotto
    A = np.zeros((H, w + 2), np.float32)
    a, b = E[:, 0] * (1, sotto), E[:, 1] * (1, sotto)
    giu = a[:, 1] > b[:, 1]
    a[giu], b[giu] = b[giu].copy(), a[giu].copy()
    r0 = np.clip(np.ceil(a[:, 1] - .5), 0, H).astype(int)
    r1 = np.clip(np.ceil(b[:, 1] - .5), 0, H).astype(int)
    n = np.maximum(r1 - r0, 0)
    if n.sum() == 0:
        return np.zeros((h, w), np.float32)
    k = np.repeat(np.arange(len(E)), n)
    riga = np.arange(n.sum()) - np.repeat(np.cumsum(n) - n, n) + r0[k]
    x = a[k, 0] + (riga + .5 - a[k, 1]) / (b[k, 1] - a[k, 1]) * (b[k, 0] - a[k, 0])
    x = np.clip(x, 0, w)
    o = np.lexsort((x, riga))
    riga, x = riga[o], x[o]
    primo = np.r_[True, riga[1:] != riga[:-1]]
    inizio = np.maximum.accumulate(np.where(primo, np.arange(len(riga)), 0))
    segno = np.where((np.arange(len(riga)) - inizio) % 2 == 0, 1.0, -1.0)
    i = np.floor(x).astype(int)
    f = x - i
    np.add.at(A, (riga, i), segno * (1 - f))
    np.add.at(A, (riga, i + 1), segno * f)
    return np.clip(np.cumsum(A, 1)[:, :w].reshape(h, sotto, w).mean(1), 0, 1)


def lati(*giri):
    return np.concatenate([np.stack([np.asarray(g, float), np.roll(np.asarray(g, float), -1, 0)], 1) for g in giri])


def cerchio(cx, cy, r, n=64):
    t = np.linspace(0, 2 * np.pi, n, endpoint=False)
    return np.stack([cx + r * np.cos(t), cy + r * np.sin(t)], 1)


BARRE = [[(.20 + .21 * i, .26), (.33 + .21 * i, .26), (.43 + .21 * i, .74), (.30 + .21 * i, .74)] for i in range(3)]
# lettere nostre, larghe e squadrate; la O ha dentro le tre strisce di Binottoland
SEGNI = {
    'B': (.92, [(0, 0), (.80, 0), (.92, .12), (.92, .42), (.84, .51), (.92, .60), (.92, .88), (.80, 1), (0, 1)], [(.27, .22), (.64, .22), (.64, .40), (.27, .40)], [(.27, .61), (.64, .61), (.64, .78), (.27, .78)]),
    'I': (.28, [(0, 0), (.28, 0), (.28, 1), (0, 1)]),
    'N': (.95, [(0, 0), (.27, 0), (.27, .52), (.62, 0), (.95, 0), (.95, 1), (.68, 1), (.68, .48), (.33, 1), (0, 1)]),
    'T': (.85, [(.29, 0), (.56, 0), (.56, .76), (.85, .76), (.85, 1), (0, 1), (0, .76), (.29, .76)]),
    'L': (.72, [(0, 0), (.72, 0), (.72, .24), (.27, .24), (.27, 1), (0, 1)]),
    'A': (1.02, [(0, 0), (.28, 0), (.34, .18), (.68, .18), (.74, 0), (1.02, 0), (.68, 1), (.34, 1)], [(.42, .40), (.60, .40), (.51, .72)]),
    'D': (.95, [(0, 0), (.75, 0), (.95, .2), (.95, .8), (.75, 1), (0, 1)], [(.27, .23), (.62, .23), (.68, .3), (.68, .7), (.62, .77), (.27, .77)]),
    'O': (1.0, cerchio(.5, .5, .5), *BARRE),
    'G': (.98, [(.14, 0), (.98, 0), (.98, .56), (.52, .56), (.52, .36), (.71, .36), (.71, .23), (.27, .23), (.27, .77), (.96, .77), (.96, 1), (.14, 1), (0, .86), (0, .14)]),
    '4': (1.10, [(.62, 0), (.90, 0), (.90, .20), (1.10, .20), (1.10, .42), (.90, .42), (.90, 1), (.55, 1), (0, .42), (0, .20), (.62, .20)], [(.30, .42), (.62, .42), (.62, .76)]),
    '6': (1.05, [(.14, 0), (.91, 0), (1.05, .14), (1.05, .50), (.91, .63), (.28, .63), (.28, .77), (1.0, .77), (1.0, 1), (.14, 1), (0, .86), (0, .14)], [(.28, .22), (.77, .22), (.77, .42), (.28, .42)]),
    '1': (.52, [(.22, 0), (.50, 0), (.50, 1), (.26, 1), (0, .82), (0, .58), (.22, .72)]),
    '3': (.98, [(0, 0), (.84, 0), (.98, .14), (.98, .42), (.89, .51), (.98, .60), (.98, .86), (.84, 1), (0, 1), (0, .78), (.70, .78), (.70, .61), (.22, .61), (.22, .40), (.70, .40), (.70, .22), (0, .22)]),
    '7': (.95, [(.20, 0), (.50, 0), (.95, .72), (.95, 1), (0, 1), (0, .77), (.62, .77)]),
    '5': (1.0, [(0, 0), (.86, 0), (1, .14), (1, .48), (.86, .62), (.28, .62), (.28, .77), (.95, .77), (.95, 1), (0, 1), (0, .40), (.72, .40), (.72, .23), (0, .23)]),
    '8': (1.05, [(.14, 0), (.91, 0), (1.05, .14), (1.05, .42), (.96, .51), (1.05, .60), (1.05, .86), (.91, 1), (.14, 1), (0, .86), (0, .60), (.09, .51), (0, .42), (0, .14)],
          [(.28, .22), (.77, .22), (.77, .40), (.28, .40)], [(.28, .61), (.77, .61), (.77, .78), (.28, .78)]),
    'E': (.85, [(0, 0), (.85, 0), (.85, .22), (.27, .22), (.27, .39), (.78, .39), (.78, .61), (.27, .61), (.27, .78), (.85, .78), (.85, 1), (0, 1)]),
    'M': (1.18, [(0, 0), (.26, 0), (.26, .58), (.50, .16), (.68, .16), (.92, .58), (.92, 0), (1.18, 0), (1.18, 1), (.90, 1), (.59, .46), (.28, 1), (0, 1)]),
    'S': (.95, [(0, 0), (.82, 0), (.95, .13), (.95, .48), (.82, .61), (.27, .61), (.27, .78), (.92, .78), (.92, 1), (.13, 1), (0, .87), (0, .52), (.13, .39), (.68, .39), (.68, .22), (0, .22)]),
    ' ': (.45,),
}
SEGNI['9'] = (1.05, *[[(1.05 - a, 1 - b) for a, b in g] for g in SEGNI['6'][1:]])  # il 6 capovolto
SEGNI['2'] = (.95, *[[(.95 - a, b) for a, b in g] for g in SEGNI['S'][1:]])  # la S allo specchio
SEGNI['0'] = (1.05, SEGNI['6'][1][:3] + [(1.05, .86), (.91, 1), (.14, 1), (0, .86), (0, .14)], [(.28, .22), (.77, .22), (.77, .78), (.28, .78)])
SEGNI['R'] = (.95, [(0, 0), (.27, 0), (.27, .33), (.45, .33), (.66, 0), (.95, 0), (.71, .37), (.92, .50), (.92, .88), (.80, 1), (0, 1)], [(.27, .55), (.65, .55), (.65, .78), (.27, .78)])
SEGNI['W'] = (1.40, [(.22, 0), (.50, 0), (.70, .58), (.90, 0), (1.18, 0), (1.40, 1), (1.12, 1), (1.02, .44), (.82, 1), (.58, 1), (.38, .44), (.28, 1), (0, 1)])


CAMBIA = {}  # numero scritto nel disegno -> numero da mettere al suo posto (colora_numero, in fondo)


def parola(testo, spazio=.11, pende=0):  # con le lettere nostre: lati e larghezza, alta 1
    testo = CAMBIA.get(testo, testo)
    x, E = 0, []
    for c in testo:
        largo, *giri = SEGNI[c]
        if giri:
            E.append(lati(*giri) + (x, 0))
        x += largo + spazio
    E = np.concatenate(E)
    E[..., 0] += pende * E[..., 1]
    return E, x - spazio + max(pende, 0)


FONTI = {}


def testo_f(testo, fonte='ariblk.ttf', pende=0, largo=1):  # con un carattere del computer: serve solo a disegnare, non resta nel file
    if (testo, fonte) not in FONTI:
        cu = bpy.data.curves.new('tmp_scritta', 'FONT')
        f = None
        try:
            f = bpy.data.fonts.load(os.path.join(os.environ.get('WINDIR', 'C:\\Windows'), 'Fonts', fonte))
            cu.font = f
        except RuntimeError:
            pass
        cu.body, cu.size, cu.resolution_u = testo, 1, 6
        ob = bpy.data.objects.new('tmp_scritta', cu)
        me = bpy.data.meshes.new_from_object(ob)
        usi = {}
        for p in me.polygons:
            for k in p.edge_keys:
                usi[k] = usi.get(k, 0) + 1
        V = np.array([v.co[:2] for v in me.vertices])
        E = np.array([[V[a], V[b]] for (a, b), n in usi.items() if n == 1])
        bpy.data.objects.remove(ob)
        bpy.data.curves.remove(cu)
        bpy.data.meshes.remove(me)
        if f:
            bpy.data.fonts.remove(f)
        FONTI[testo, fonte] = (E - (E[..., 0].min(), E[..., 1].min())) / np.ptp(E[..., 1])
    E = FONTI[testo, fonte].copy()
    E[..., 0] = E[..., 0] * largo + pende * E[..., 1]
    return E, E[..., 0].max()


def rett(l, a, t=0):  # riquadro centrato, angoli tondi
    if not t:
        return lati([(-l / 2, -a / 2), (l / 2, -a / 2), (l / 2, a / 2), (-l / 2, a / 2)])
    g = np.linspace(0, np.pi / 2, 7)
    P = [(sx * (l / 2 - t) + t * np.cos(w + q), sy * (a / 2 - t) + t * np.sin(w + q)) for sx, sy, q in ((1, 1, 0), (-1, 1, np.pi / 2), (-1, -1, np.pi), (1, -1, 1.5 * np.pi)) for w in g]
    return lati(P)


def piuma(a, b, c, d, largo, punta=0.0):  # fascia curva che si apre e finisce a punta; punta = quanto e' larga dove nasce
    t = np.linspace(0, 1, 70)[:, None]
    P = (1 - t) ** 3 * np.array(a) + 3 * (1 - t) ** 2 * t * np.array(b) + 3 * (1 - t) * t * t * np.array(c) + t ** 3 * np.array(d)
    T = np.gradient(P, axis=0)
    N = np.stack([-T[:, 1], T[:, 0]], 1) / np.linalg.norm(T, axis=1)[:, None]
    s = np.maximum(np.sin(np.pi * t ** .75), punta * (1 - t)) * largo / 2
    return lati(np.vstack([P + N * s, (P - N * s)[::-1]]))


# --- lavagna: i punti dell'auto che si stanno colorando
class Lavagna:
    def __init__(self, P):
        self.x, self.y, self.z = P[:, 0], P[:, 1], P[:, 2]
        self.C = np.zeros((len(P), 3), np.float32)

    # come si guarda: (verso destra, verso l'alto, dove vale)
    def piano(self, come):
        x, y, z = self.x, self.y, self.z
        return {
            'sin': lambda: (y, z, x > .45), 'des': lambda: (-y, z, x < -.45),
            'dav': lambda: (x, z, y < -1.5), 'die': lambda: (-x, z, y > 1.6),
            'su_dav': lambda: (x, y, z > .40), 'su_die': lambda: (-x, -y, z > .40),
            'fianco_s': lambda: (y, self.alza(), x > .45), 'fianco_d': lambda: (y, self.alza(), x < -.45),
        }[come]()

    def alza(self):  # altezza lungo la pelle: sui parafanghi dietro continua anche dove la lamiera si sdraia
        t = np.clip((self.z - .55) / .15, 0, 1)
        return self.z + .8 * t * np.clip(.97 - abs(self.x), 0, .5)

    def quanto(self, come, E, dove=(0, 0), alto=1, giro=0, solo=None):  # E in unita' sue, alto = metri per unita'
        a, b, vale = self.piano(come)
        E = np.asarray(E, float) * alto
        if giro:
            c, s = math.cos(math.radians(giro)), math.sin(math.radians(giro))
            E = E @ np.array([[c, s], [-s, c]])
        E = E + np.array(dove)
        lo, hi = E.reshape(-1, 2).min(0) - 2 / K, E.reshape(-1, 2).max(0) + 2 / K
        i = np.flatnonzero(vale & (a > lo[0]) & (a < hi[0]) & (b > lo[1]) & (b < hi[1]))
        if solo is not None:
            i = i[solo[i]]
        if not len(i):
            return i, None
        w, h = np.ceil((hi - lo) * K).astype(int) + 2
        M = maschera((E - lo) * K, w, h)
        u, v = np.clip((a[i] - lo[0]) * K - .5, 0, w - 1.001), np.clip((b[i] - lo[1]) * K - .5, 0, h - 1.001)
        p, q = u.astype(int), v.astype(int)
        fu, fv = u - p, v - q
        return i, ((M[q, p] * (1 - fu) + M[q, p + 1] * fu) * (1 - fv) + (M[q + 1, p] * (1 - fu) + M[q + 1, p + 1] * fu) * fv).astype(np.float32)

    def dipingi(self, colore, come, E, **k):
        i, m = self.quanto(come, E, **k)
        if m is not None:
            c = colore[i] if isinstance(colore, np.ndarray) and colore.ndim == 2 else np.array(colore, np.float32)
            self.C[i] += (c - self.C[i]) * m[:, None]

    def scrivi(self, colore, come, parole, dove, alto, largo=None, giro=0, **k):  # parole = (lati, larghezza); centrata in dove
        E, l = parole
        s = alto if largo is None else min(alto, largo / l)
        self.dipingi(colore, come, (E - (l / 2, .5)), dove=dove, alto=s, giro=giro, **k)
        return l * s

    def tinta(self, colore, m):
        self.C += (np.array(colore, np.float32) - self.C) * m[:, None]


def liscio(d):  # distanza con segno (metri) -> 0..1, bordo di un punto
    return np.clip(d * K + .5, 0, 1).astype(np.float32)


def carbonio(a, b):  # trama leggera per i pezzi in carbonio a vista
    q = .0045
    i, j = np.floor(a / q).astype(int), np.floor(b / q).astype(int)
    return np.where((i + j) % 4 < 2, .155, .10)[:, None] * np.ones(3, np.float32)


CORALLO, ARANCIO, GIALLO = (1, .373, .373), (1, .569, .314), (1, .820, .478)  # le tre strisce di Binottoland
NERO_L, BIANCO_L = (.055, .058, .065), (.965, .972, .968)


def strisce3(q, come, dove, alto, giro=0, colori=(CORALLO, ARANCIO, GIALLO), **k):  # il segno di Binottoland
    for i, c in enumerate(colori):
        E = lati([(.62 * i - .95, -.5), (.62 * i - .5, -.5), (.62 * i - .05, .5), (.62 * i - .5, .5)])
        q.dipingi(c, come, E, dove=dove, alto=alto, giro=giro, **k)


def scudo(q, come, dove, alto):  # stemma nostro: scudo scuro con la B e le tre strisce
    P = [(-.42, .5), (.42, .5), (.42, -.05), (.30, -.30), (0, -.5), (-.30, -.30), (-.42, -.05)]
    q.dipingi((.86, .68, .32), come, lati(P), dove=dove, alto=alto)
    q.dipingi((.063, .067, .102), come, lati(np.array(P) * .88), dove=dove, alto=alto)
    strisce3(q, come, (dove[0], dove[1] + alto * .29), alto * .17)
    q.scrivi((1, .973, .925), come, parola('B'), (dove[0], dove[1] - alto * .08), alto * .42)


# ------------------------------------------------------------------ LIVREA 1, «menta»: ispirata alla vincitrice della 24 Ore di Spa 2026
# Bianca e verde menta divise in diagonale (non e' uguale sui due lati), specchietti viola, ala e fondo in carbonio.
MENTA, MENTA_S, VIOLA = (.635, .805, .750), (.335, .545, .488), (.430, .130, .680)
ROSSO_L, GIALLO_L, ROSA_L = (.80, .07, .09), (.985, .775, .06), (.86, .20, .50)

BOCCA_NERA = [(-.812, .05), (-.805, .16), (-.785, .27), (-.755, .335), (-.705, .368), (-.62, .378), (.62, .378), (.705, .368), (.755, .335), (.785, .27), (.805, .16), (.812, .05)]

PIUME = [
    piuma((.36, .24), (.80, .30), (.70, .83), (1.58, .845), .060),
    piuma((.56, .235), (.93, .33), (.86, .765), (1.44, .765), .036),
    piuma((.60, .765), (.86, .96), (1.20, .955), (1.86, .885), .060),
    piuma((.72, .905), (.98, 1.055), (1.32, 1.04), (1.98, .955), .046),
]
CODA_P = [
    piuma((1.36, .620), (1.75, .625), (1.95, .60), (2.20, .565), .040, 1),
    piuma((1.53, .525), (1.78, .525), (1.95, .50), (2.16, .455), .044, 1),
    piuma((1.57, .420), (1.76, .420), (1.92, .39), (2.10, .335), .046, 1),
    piuma((1.58, .315), (1.74, .310), (1.86, .28), (2.00, .220), .040, 1),
]


def bordo_fascia():  # contorno della fascia in cima al parabrezza, visto dall'alto
    me = bpy.data.objects['gtn_parabrezza'].data
    k = [i for i, m in enumerate(me.materials) if m and m.name == VERNICIATI]
    conta = {}
    for p in me.polygons:
        if p.material_index in k and p.normal.z > 0:
            for e in p.edge_keys:
                conta[e] = conta.get(e, 0) + 1
    E = np.array([[me.vertices[a].co[:2], me.vertices[b].co[:2]] for (a, b), n in conta.items() if n == 1])
    E[..., 0] += np.sign(E[..., 0]) * .002 * (abs(E[..., 0]) > .5)  # 2 mm oltre il bordo del vetro, dentro alla fuga
    return E


def menta_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    # davanti: bianco dal lato destro, menta dal sinistro, con la riga che attraversa il cofano
    g = np.interp(y, [-2.32, -2.10, -1.90, -1.70, -1.50, -1.30, -1.10, -.95, -.80, -.70], [-.84, -.66, -.55, -.43, -.24, .02, .34, .62, .92, 1.10])
    g = g - .22 * np.clip(.42 - z, 0, .4) * (y < -1.55)
    menta = liscio((x - g) * .74)
    # tetto e coda: il bianco finisce in diagonale
    h = np.interp(x, [-1.0, -.9, -.60, 0, .50, .75, .95, 1.02], [.62, .66, .84, 1.10, 1.32, 1.46, 1.66, 1.70]) + np.where(x > 0, .55, -.72) * np.clip(.80 - z, 0, .6) * np.clip((abs(x) - .7) / .15, 0, 1)
    menta = np.maximum(menta, liscio((y - h) * .85))
    # porta sinistra: la menta del parafango scende in diagonale fino al sottoporta
    s = (x > .60) & (z < .81) & (y < .5)
    menta = np.where(s, np.maximum(menta, liscio((-.66 + (.80 - z) * .72 - y) * .81)), menta)
    # porta destra: fascia in diagonale
    d = (x < -.60) & (z < .83) & (y < .56)
    a, b = .36 - (.80 - z) * .72, -.04 - (.80 - z) * .72
    menta = np.where(d, np.maximum(menta, np.minimum(liscio((a - y) * .81), liscio((y - b) * .81))), menta)
    # sottoporta
    sotto = (z < .2125) & (abs(x) > .75) & (y > -.96) & (y < .98)
    menta = np.where(sotto & (x > 0), 1, np.where(sotto, np.minimum(liscio(y + .60 + (z - .15)), liscio(.72 - y - (z - .15))), menta))
    # piume: scambiano i due colori
    for come in ('fianco_s', 'fianco_d'):
        F = np.zeros(len(x), np.float32)
        for E in PIUME + CODA_P:
            i, m = q.quanto(come, E, solo=~sotto & (z > .19))
            if m is not None:
                F[i] = np.maximum(F[i], m)
        menta = menta * (1 - F) + (1 - menta) * F
    # tetto: la B grande con la criniera di piume che va sul lunotto
    F = np.zeros(len(x), np.float32)
    tetto = (z > .93) & (abs(x) < .60) & (y > -.18) & (y < 1.6)
    B, l = parola('B', pende=.22)
    segni = [('su_die', B - (l / 2, .5), (0, -.36), .40)]
    for a_, b_, c_, d_, w_ in (((-.37, -.06), (-.52, -.60), (-.16, -.75), (.52, -.83), .056), ((-.44, -.20), (-.50, -.66), (-.14, -.82), (.46, -1.00), .056),
                               ((-.50, -.36), (-.50, -.82), (-.20, -.98), (.40, -1.22), .052), ((.30, -.20), (.36, -.44), (.40, -.58), (.53, -.66), .036)):
        segni.append(('su_die', piuma(a_, b_, c_, d_, w_), (0, 0), 1))
    for u, v, k in ((-.40, .10, 1), (-.27, .02, .8), (-.36, -.10, .8), (.34, .12, .9), (.42, 0, .7), (.29, -.07, 1), (.40, -.20, .8), (-.42, -.24, .7), (-.16, .13, .8), (.17, .14, .7)):
        for j in range(3):
            segni.append(('su_die', lati([(.012 * j, 0), (.020 * j / 2 + .007 + .002 * j, 0), (.012 * j + .017, .026), (.012 * j + .010, .026)]) * k, (u, v), 1))
    for come, E, dove, alto in segni:
        i, m = q.quanto(come, E, dove=dove, alto=alto, solo=tetto)
        if m is not None:
            F[i] = np.maximum(F[i], m)
    menta = menta * (1 - F) + (1 - menta) * F
    q.C[:] = np.array(BIANCO_L, np.float32) + (np.array(MENTA, np.float32) - np.array(BIANCO_L, np.float32)) * menta[:, None]
    rovescio = np.array(MENTA_S, np.float32) + (np.array(BIANCO_L, np.float32) - np.array(MENTA_S, np.float32)) * menta[:, None]  # colore delle scritte: bianche sulla menta, verdi scure sul bianco

    # le tre strisce di Binottoland lungo la diagonale delle porte
    for j, c in enumerate((CORALLO, ARANCIO, GIALLO)):
        o = .030 + .031 * j
        for come, solo, r in (('sin', s, lambda k: [(-.66 + k, .80), (-.66 + .72 * .59 + k, .21)]), ('des', d, lambda k: [(-(.36 + k), .80), (-(.36 - .72 * .59 + k), .21)])):
            (a0, z0), (a1, z1) = r(o)
            q.dipingi(c, come, lati([(a0 - .009, z0), (a0 + .009, z0), (a1 + .009, z1), (a1 - .009, z1)]), solo=solo & (z > .2125) & (z < .805))

    # cofano, muso
    q.scrivi(rovescio, 'su_dav', parola('BINOTTO'), (.01, -1.968), .095, .70)
    q.dipingi((.97, .97, .97), 'su_dav', rett(.36, .150, .012), dove=(.02, -1.150), solo=z > .6)
    q.scrivi(NERO_L, 'su_dav', parola('46'), (.02, -1.152), .086)
    q.scrivi(ROSSO_L, 'su_dav', testo_f('BINOTTO GT', pende=.2), (.02, -1.092), .015)
    muso = (y < -1.9) & (z > .05)
    q.dipingi((.060, .062, .068), 'dav', lati(BOCCA_NERA), solo=muso)
    for lato_ in (-1, 1):
        q.scrivi((.92, .92, .92), 'dav', testo_f('SBINNO', 'bahnschrift.ttf'), (lato_ * .715, .185), .024, .105, solo=muso)
        strisce3(q, 'dav', (lato_ * .715, .222), .024, solo=muso)
    q.dipingi((.97, .97, .97), 'dav', rett(.30, .046, .004), dove=(-.02, .405), solo=muso)
    strisce3(q, 'dav', (-.138, .405), .026, solo=muso)
    q.scrivi(NERO_L, 'dav', parola('BINOTTO GT', .13), (.015, .405), .024, .21, solo=muso)
    scudo(q, 'su_dav', (0, -2.165), .062)

    # bocca di uscita del radiatore, in carbonio, e taglio sotto al bordo delle porte
    bocca = (abs(x) < .5) & (z < .80) & (y > -1.9) & (y < -1.4)
    q.dipingi((.050, .051, .055), 'su_dav', lati([(v * a, b) for v, giro in ((1, 1), (-1, -1)) for a, b in ((.296, -1.803), (.343, -1.67), (.380, -1.565), (.330, -1.520), (.24, -1.497), (.01, -1.487))[::giro]]), solo=bocca)
    lama = (z < .098) & (abs(x) > .75) & (y > -.96) & (y < 1.0)
    q.C[lama] = (.10, .10, .105)

    # fascia nera del parabrezza
    fascia = (y > -.40) & (y < -.17) & (z > 1.02) & (abs(x) < .66)
    q.dipingi(NERO_L, 'su_dav', bordo_fascia(), solo=fascia)  # solo sul vetro: montanti e tetto restano bianchi
    F_ = parola('GT', .12, .25)
    q.scrivi((.93, .10, .11), 'su_dav', F_, (-.385, -.276), .074, solo=fascia)
    q.scrivi(BIANCO_L, 'su_dav', parola('BINOTTO', .11, .25), (.115, -.276), .066, .70, solo=fascia)

    # portabagagli
    q.scrivi(rovescio, 'su_die', parola('BINOTTO'), (0, -1.692), .070, .66, solo=(z > .7) & (y > 1.6))
    q.scrivi(BIANCO_L, 'su_die', testo_f('BINOTTOLAND', 'bahnschrift.ttf'), (0, -1.790), .030, solo=(z > .7) & (y > 1.6))

    # fiancate
    for come, v in (('sin', 1), ('des', -1)):
        lato_ = (x * v > .6)
        q.scrivi(rovescio, come, parola('BINOTTO'), (.045 if v > 0 else .005, .731), .080, .84, solo=lato_ & (y > -.72) & (y < .53))
        c = v * -.515  # tabella col numero
        q.dipingi(MENTA_S, come, rett(.283, .293, .013), dove=(c, .520), solo=lato_)
        q.dipingi((.97, .97, .97), come, rett(.275, .285, .010), dove=(c, .520), solo=lato_)
        q.scrivi(NERO_L, come, parola('46'), (c, .500), .108, solo=lato_)
        q.scrivi(ROSSO_L, come, testo_f('BINOTTO GT', pende=.2), (c, .628), .020, solo=lato_)
        # sottoporta
        for t, a in (('SBINNO KART', -.30), ('BINOTTOLAND', .26)):
            q.scrivi(BIANCO_L, come, testo_f(t, 'bahnschrift.ttf'), (v * a, .150), .027, solo=lato_ & sotto)
        # muso di lato: adesivo giallo e scritta
        davanti = lato_ & (y < -1.60)
        q.dipingi(GIALLO_L, come, rett(.165, .050, .003), dove=(v * -1.835, .462), solo=davanti)
        q.scrivi(ROSSO_L, come, testo_f('SBINNO', pende=.15), (v * -1.835, .462), .032, .15, solo=davanti)
        q.scrivi(rovescio, come, parola('BINOTTO'), (v * -1.835, .412), .023, .15, solo=davanti)
        # sopra ai finestrini: bandiera e nome
        alto_ = lato_ * 0 + (x * v > .45) & (z > 1.05)
        for j, c_ in enumerate(((.0, .55, .27), (.97, .97, .97), (.80, .10, .14))):
            q.dipingi(c_, come, rett(.013, .024), dove=(v * -.02 + (j - 1) * .013 - .115, 1.137), solo=alto_)
        q.scrivi(NERO_L, come, testo_f('BINOTTO', 'bahnschrift.ttf'), (v * -.02 + .012, 1.137), .024, solo=alto_)

    # dietro
    q.scrivi(rovescio, 'die', parola('BINOTTO'), (0, .628), .058, .62, solo=y > 1.9)
    basso = y > 1.9
    q.dipingi((.97, .97, .97), 'die', rett(.25, .054, .003), dove=(-.145, .545), solo=basso)
    strisce3(q, 'die', (-.237, .545), .030, solo=basso)
    q.scrivi(NERO_L, 'die', testo_f('BINOTTOLAND', 'bahnschrift.ttf'), (-.112, .545), .024, .160, solo=basso)
    q.scrivi(ROSA_L, 'die', parola('46'), (.045, .545), .044, solo=basso)
    q.dipingi((.97, .97, .97), 'die', rett(.155, .054, .003), dove=(.178, .545), solo=basso)
    q.scrivi(NERO_L, 'die', parola('GT', .12), (.178, .545), .036, solo=basso)
    for v in (-1, 1):
        q.dipingi(GIALLO_L, 'die', rett(.150, .046, .003), dove=(v * .735, .560), solo=basso)
        q.scrivi(ROSSO_L, 'die', testo_f('SBINNO', pende=.15), (v * .735, .560), .029, .135, solo=basso)
    return q.C


def menta_ala(P, vista):
    q = Lavagna(P)
    if vista.startswith('ala'):
        q.C[:] = carbonio(q.x, q.y)
        if vista == 'ala_giu':
            q.C *= .55
            E, l = parola('BINOTTOLAND', .12, .25)
            # da sotto: si legge guardando l'auto da davanti
            i, m = Lavagna(np.stack([q.x, -q.y, q.z], 1)).quanto('su_die', E - (l / 2, .5), dove=(0, 2.115), alto=min(.105, 1.45 / l))
            if m is not None:
                q.C[i] += (np.array(BIANCO_L, np.float32) - q.C[i]) * m[:, None]
    elif vista.startswith('par'):
        q.C[:] = NERO_L
        if vista[-1] == 'e':
            come, v = ('sin', 1) if vista == 'par_se' else ('des', -1)
            strisce3(q, come, (v * 2.215, 1.150), .034)
            q.scrivi(BIANCO_L, come, parola('BINOTTO'), (v * 2.195, 1.090), .038, .24)
    else:
        q.C[:] = VIOLA
        E = testo_f('SBINNO', pende=.2)
        v = 1 if vista == 'spe_s' else -1
        a = Lavagna(np.stack([q.x, q.y - 9, q.z], 1))
        for colore, parole, dove, alto in ((BIANCO_L, E, (v * .915, .832), .020),):
            i, m = a.quanto('dav', parole[0] - (parole[1] / 2, .5), dove=dove, alto=alto)
            if m is not None:
                q.C[i] += (np.array(colore, np.float32) - q.C[i]) * m[:, None]
    return q.C


# ------------------------------------------------------------------ le livree nuove hanno in comune adesivi, tabelle e pezzi neri
def freccia(largo, lungo, punta, testa):  # verso l'alto, nasce in (0, 0)
    a, b = largo / 2, testa / 2
    return lati([(-a, 0), (a, 0), (a, lungo - punta), (b, lungo - punta), (0, lungo), (-b, lungo - punta), (-a, lungo - punta)])


def linea(punti, largo):  # riga spezzata sottile, spigoli netti
    P = np.array(punti, float)
    T = np.diff(P, axis=0)
    N = np.stack([-T[:, 1], T[:, 0]], 1) / np.linalg.norm(T, axis=1)[:, None]
    M = np.vstack([N[:1], (N[:-1] + N[1:]) / (1 + (N[:-1] * N[1:]).sum(1))[:, None], N[-1:]]) * largo / 2
    return lati(np.vstack([P + M, (P - M)[::-1]]))


def comuni(q, numero, targa, scritte, fronte='BINOTTO GT', vetro=(NERO_L, BIANCO_L), presa=True, tabella=True):  # targa: colore del bordo e del numero dietro; scritte: colore sulla carrozzeria
    x, y, z = q.x, q.y, q.z
    nero, chiaro = (.060, .062, .068), (.97, .97, .97)
    muso = (y < -1.9) & (z > .05)
    q.dipingi(nero, 'dav', lati(BOCCA_NERA), solo=muso)
    for v in (-1, 1):
        q.scrivi(BIANCO_L, 'dav', parola('SBINNO'), (v * .715, .185), .020, .105, solo=muso)
        strisce3(q, 'dav', (v * .715, .222), .024, solo=muso)
    scudo(q, 'su_dav', (0, -2.165), .062)
    # uscita del radiatore, sotto le porte, fascia del parabrezza
    bocca = presa & (abs(x) < .5) & (z < .80) & (y > -1.9) & (y < -1.4)
    q.dipingi((.050, .051, .055), 'su_dav', lati([(v * a, b) for v, giro in ((1, 1), (-1, -1)) for a, b in ((.296, -1.803), (.343, -1.67), (.380, -1.565), (.330, -1.520), (.24, -1.497), (.01, -1.487))[::giro]]), solo=bocca)
    q.C[(z < .098) & (abs(x) > .75) & (y > -.96) & (y < 1.0)] = (.10, .10, .105)
    fascia = (y > -.40) & (y < -.17) & (z > 1.02) & (abs(x) < .66)
    q.dipingi(vetro[0], 'su_dav', bordo_fascia(), solo=fascia)
    q.scrivi(vetro[1], 'su_dav', parola(fronte, .11, .25), (0, -.276), .070, .90, solo=fascia)
    # fiancate: tabella col numero, adesivi
    for come, v in (('sin', 1), ('des', -1)):
        lato_ = x * v > .6
        c = v * -.515
        if tabella:
            q.dipingi(targa, come, rett(.287, .297, .013), dove=(c, .520), solo=lato_)
            q.dipingi(chiaro, come, rett(.271, .281, .010), dove=(c, .520), solo=lato_)
            q.dipingi(targa, come, rett(.271, .062, .004), dove=(c, .628), solo=lato_)
            q.scrivi(BIANCO_L, come, parola('BINOTTO GT', .13), (c, .628), .026, .24, solo=lato_)
            q.scrivi(NERO_L, come, parola(numero), (c, .488), .125, solo=lato_)
        davanti = lato_ & (y < -1.60)
        q.dipingi(GIALLO_L, come, rett(.165, .050, .003), dove=(v * -1.835, .462), solo=davanti)
        q.scrivi(ROSSO_L, come, parola('SBINNO', .11, .15), (v * -1.835, .462), .026, .14, solo=davanti)
        q.scrivi(scritte, come, parola('BINOTTO'), (v * -1.835, .412), .023, .15, solo=davanti)
    # dietro
    basso = y > 1.9
    q.scrivi(scritte, 'die', parola('BINOTTO'), (0, .628), .058, .62, solo=basso)
    q.dipingi(chiaro, 'die', rett(.44, .054, .003), dove=(0, .545), solo=basso)
    strisce3(q, 'die', (-.180, .545), .030, solo=basso)
    q.scrivi(NERO_L, 'die', parola('BINOTTO GT', .13), (-.030, .545), .024, .20, solo=basso)
    q.scrivi(targa, 'die', parola(numero), (.150, .545), .040, solo=basso)
    for v in (-1, 1):
        q.dipingi(GIALLO_L, 'die', rett(.150, .046, .003), dove=(v * .735, .560), solo=basso)
        q.scrivi(ROSSO_L, 'die', parola('SBINNO', .11, .15), (v * .735, .560), .024, .125, solo=basso)


def ala_e_specchi(P, vista, ala, paratie, specchi, scritta, segno, nome='BINOTTOLAND', sopra=False):  # ala None = fibra di carbonio
    q = Lavagna(P)
    if vista.startswith('ala'):
        q.C[:] = carbonio(q.x, q.y) if ala is None else ala
        if vista == 'ala_giu':
            if ala is None:
                q.C *= .55
            E, l = parola(nome, .12, .25)
            # da sotto: si legge guardando l'auto da davanti
            i, m = Lavagna(np.stack([q.x, -q.y, q.z], 1)).quanto('su_die', E - (l / 2, .5), dove=(0, 2.115), alto=min(.125, 1.55 / l))
            if m is not None:
                q.C[i] += (np.array(scritta, np.float32) - q.C[i]) * m[:, None]
        elif sopra:  # la stessa scritta anche sopra, da leggere stando davanti all'auto
            q.scrivi(scritta, 'su_dav', parola(nome, .12, .25), (0, 2.18), .150, 1.50)
    elif vista.startswith('par'):
        q.C[:] = paratie
        if vista[-1] == 'e':
            come, v = ('sin', 1) if vista == 'par_se' else ('des', -1)
            strisce3(q, come, (v * 2.215, 1.150), .034)
            q.scrivi(scritta, come, parola('BINOTTO'), (v * 2.195, 1.090), .038, .24)
    else:
        q.C[:] = specchi
        E, l = parola('SBINNO', .11, .2)
        a = Lavagna(np.stack([q.x, q.y - 9, q.z], 1))
        i, m = a.quanto('dav', E - (l / 2, .5), dove=((1 if vista == 'spe_s' else -1) * .915, .832), alto=.020)
        if m is not None:
            q.C[i] += (np.array(segno, np.float32) - q.C[i]) * m[:, None]
    return q.C


# ------------------------------------------------------------------ LIVREA 2, «azzurra», numero 93 (era 92)
# Azzurro acceso, tetto e centro del cofano neri, frecce e righe bianche, specchietti viola, ala in carbonio.
AZZURRO, BLU_L = (.180, .640, .900), (.030, .250, .480)


def azzurra_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    q.C[:] = AZZURRO
    ax = abs(x)
    # cofano: il nero si stringe verso il muso, con una riga bianca al bordo
    w = np.interp(y, [-2.30, -2.12, -1.86, -1.50, -.80], [.13, .16, .26, .42, .60])
    cofano = (y < -.62) & (z > .44)
    for largo, colore in ((.028, BIANCO_L), (0, NERO_L)):
        q.tinta(colore, liscio((w + largo - ax) * .95) * cofano)
    # frecce che salgono verso il parabrezza, accanto ai fari
    for v in (-1, 1):
        q.dipingi(BIANCO_L, 'su_dav', freccia(.028, .52, .12, .105), dove=(v * .315, -2.23), giro=-v * 16, solo=(y < -1.55) & (z > .42))
    # tetto nero fino al lunotto, con un filo bianco
    t = np.interp(y, [-.45, .2, .9, 1.6], [.66, .585, .555, .47])
    tetto = (z > .90) & (y > -.45) & (y < 1.62)
    q.tinta(BIANCO_L, liscio(t + .014 - ax) * tetto)
    q.tinta(NERO_L, liscio(t - ax) * tetto)
    q.scrivi(AZZURRO, 'su_die', parola('93', .13, .2), (0, -.42), .36, solo=tetto)
    q.scrivi(BIANCO_L, 'su_die', parola('BINOTTOLAND', .12), (0, -.155), .050, .62, solo=tetto)
    # coda: portabagagli nero con le stesse righe
    coda = (z > .70) & (y > 1.55)
    c = np.interp(y, [1.55, 2.3], [.47, .40])
    for largo, colore in ((.070, BIANCO_L), (.044, AZZURRO), (.028, BIANCO_L), (0, NERO_L)):
        q.tinta(colore, liscio(c + largo - ax) * coda)
    q.scrivi(BIANCO_L, 'su_die', parola('BINOTTO'), (0, -1.705), .080, .66, solo=coda)
    # scritte sul cofano
    alto_ = (z > .55) & (y < -.7)
    q.scrivi(BIANCO_L, 'su_dav', parola('BINOTTO'), (0, -1.945), .080, .40, solo=alto_)
    strisce3(q, 'su_dav', (0, -1.135), .100, solo=alto_)
    for v in (-1, 1):
        q.scrivi(BIANCO_L, 'dav', parola('BINOTTO'), (v * .605, .402), .040, .25, solo=(y < -1.9))
    # fiancate: fascia nera in basso e riga bianca che diventa freccia sul parafango dietro
    for come, v in (('sin', 1), ('des', -1)):
        lato_ = x * v > .6
        basso = lato_ & (y > -.96) & (y < .98)
        q.tinta(BIANCO_L, liscio(.238 + .06 * np.clip(y + .3, 0, 1.2) - z) * basso)
        q.tinta(NERO_L, liscio(.216 + .06 * np.clip(y + .3, 0, 1.2) - z) * basso)
        q.scrivi(BIANCO_L, come, parola('BINOTTOLAND'), (v * .02, .155), .034, solo=basso)
        q.scrivi(BIANCO_L, come, parola('BINOTTO'), (v * .080, .715), .092, .78, solo=lato_ & (y > -.72) & (y < .53))
        for j in range(3):  # tre barre inclinate dietro alla presa d'aria
            E = lati([(0, 0), (.055, 0), (.055 + .36, .52), (.36, .52)])
            q.dipingi(BIANCO_L if j < 2 else BLU_L, 'fianco_s' if v > 0 else 'fianco_d', E, dove=(.93 + .105 * j, .52), solo=lato_ & (y > .9) & (z > .5))
        for j in range(3):  # e tre sul paraurti dietro
            q.dipingi(BIANCO_L if j < 2 else BLU_L, come, lati([(0, 0), (.045, 0), (.045 + .16, .34), (.16, .34)]) * (v, 1), dove=(v * (1.70 + .085 * j), .20), solo=lato_ & (y > 1.6) & (z < .56))
    comuni(q, '93', BLU_L, BIANCO_L)
    return q.C


def azzurra_ala(P, vista):
    return ala_e_specchi(P, vista, None, NERO_L, VIOLA, BIANCO_L, BIANCO_L)


# ------------------------------------------------------------------ LIVREA 3, «Binottodames», numero 85
# Muso e tetto bianchi, angoli davanti, fianchi e coda magenta, cofano nero con la fascia magenta, ala e specchietti magenta.
MAGENTA, ROSA_C, PRUGNA = (.900, .090, .540), (.975, .600, .800), (.520, .030, .310)


def dames_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    ax = abs(x)
    # quanto si e' dentro al magenta, in metri: angoli del muso, fianchi, coda
    muso = np.where(y < -1.15, (ax - np.interp(y, [-2.35, -2.10, -1.80, -1.45, -1.15], [.33, .40, .52, .78, 1.06])) * .85, -1)
    fianco = np.where((y > -1.0) & ((ax > .60) | (y > 1.0)), (y + .48 - (z - .20) * .75) * .80, -1)
    tetto = (z > .92) & (y > -.45) & (y < 1.62)
    t = np.interp(y, [-.45, .2, .9, 1.6], [.66, .585, .555, .47])
    fianco = np.where(tetto, np.minimum(fianco, ax - t), fianco)
    d = np.maximum(muso, fianco)
    m = liscio(d)
    q.C[:] = np.array(BIANCO_L, np.float32) + (np.array(MAGENTA, np.float32) - np.array(BIANCO_L, np.float32)) * m[:, None]
    q.tinta(ROSA_C, liscio(d - .030) * liscio(.075 - d))  # righe chiare e scure lungo il bordo
    q.tinta(PRUGNA, liscio(d - .105) * liscio(.125 - d) * (fianco >= muso))
    # cofano: nero intorno alla presa, con la fascia magenta verso il parabrezza
    w = np.interp(y, [-1.90, -1.50, -.80], [.37, .45, .57])
    cofano = (y < -.62) & (z > .50)
    q.tinta(NERO_L, np.minimum(liscio(w - ax), liscio(y + 1.885)) * cofano)
    f = np.minimum(.27 - ax, y + 1.44)
    q.tinta(MAGENTA, liscio(f) * cofano)
    q.tinta(ROSA_C, liscio(f - .025) * liscio(.055 - f) * cofano)
    strisce3(q, 'su_dav', (0, -1.135), .100, colori=(BIANCO_L,) * 3, solo=cofano)
    q.scrivi(MAGENTA, 'su_dav', parola('BINOTTODAMES'), (0, -2.010), .080, .42, solo=(z > .5) & (y < -1.89))
    for v in (-1, 1):
        q.scrivi(BIANCO_L, 'dav', parola('BINOTTO'), (v * .605, .402), .040, .25, solo=y < -1.9)
    # tetto: fascia magenta in mezzo col numero
    f = .33 - ax
    q.tinta(MAGENTA, liscio(f) * tetto)
    q.tinta(ROSA_C, liscio(f - .020) * liscio(.045 - f) * tetto)
    q.scrivi(BIANCO_L, 'su_die', parola('85', .13, .2), (0, -.42), .24, solo=tetto)
    q.scrivi(BIANCO_L, 'su_die', parola('BINOTTODAMES', .12), (0, -.215), .045, .50, solo=tetto)
    q.scrivi(BIANCO_L, 'su_die', parola('BINOTTO'), (0, -1.705), .080, .66, solo=(z > .70) & (y > 1.55))
    # fiancate
    for come, v in (('sin', 1), ('des', -1)):
        lato_ = x * v > .6
        basso = lato_ & (y > -.96) & (y < .98)
        q.tinta(ROSA_C, liscio(.238 + .06 * np.clip(y + .3, 0, 1.2) - z) * basso)
        q.tinta(NERO_L, liscio(.216 + .06 * np.clip(y + .3, 0, 1.2) - z) * basso)
        q.scrivi(BIANCO_L, come, parola('BINOTTOLAND'), (v * .02, .155), .034, solo=basso)
        q.scrivi(BIANCO_L, come, parola('BINOTTO'), (v * .285, .720), .070, .47, solo=lato_ & (y > -.72) & (y < .53))
        for j in range(3):  # barre inclinate sul parafango e sul paraurti dietro
            c = (ROSA_C, BIANCO_L, PRUGNA)[j]
            q.dipingi(c, 'fianco_s' if v > 0 else 'fianco_d', lati([(0, 0), (.055, 0), (.055 + .36, .52), (.36, .52)]), dove=(.93 + .105 * j, .52), solo=lato_ & (y > .9) & (z > .5))
            q.dipingi(c, come, lati([(0, 0), (.045, 0), (.045 + .16, .34), (.16, .34)]) * (v, 1), dove=(v * (1.70 + .085 * j), .20), solo=lato_ & (y > 1.6) & (z < .56))
    comuni(q, '85', PRUGNA, BIANCO_L, 'BINOTTODAMES')
    return q.C


def dames_ala(P, vista):
    return ala_e_specchi(P, vista, MAGENTA, MAGENTA, MAGENTA, (1, .86, .94), BIANCO_L, 'BINOTTODAMES', True)


# ------------------------------------------------------------------ LIVREA 4, «argento», numero 91
# Argento con righe sottili che seguono le forme, cofano nero con la tabella, specchietti e ala neri.
ARGENTO, GRAFITE = (.680, .698, .720), (.200, .210, .225)


def argento_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    ax = abs(x)
    q.C[:] = ARGENTO
    # cofano: nero al centro, righe sottili parallele al bordo che scendono sul muso
    w = np.interp(y, [-2.34, -2.12, -1.90, -1.50, -.80], [.20, .24, .32, .44, .58])
    cofano = (y < -.62) & (z > .44)
    for da, largo, colore in ((.030, .010, GRAFITE), (.055, .005, GRAFITE), (.120, .006, GRAFITE), (.135, .006, CORALLO)):
        q.tinta(colore, liscio(largo / 2 - abs(ax - w - da)) * cofano)
    q.tinta(NERO_L, np.minimum(liscio(w - ax), liscio(y + 1.905)) * cofano)
    q.dipingi((.97, .97, .97), 'su_dav', rett(.40, .170, .010), dove=(0, -1.175), solo=cofano)
    q.dipingi(GRAFITE, 'su_dav', rett(.40, .036, .003), dove=(0, -1.108), solo=cofano)
    q.scrivi(BIANCO_L, 'su_dav', parola('BINOTTO GT', .13), (0, -1.108), .018, solo=cofano)
    q.scrivi(NERO_L, 'su_dav', parola('91'), (-.075, -1.193), .100, solo=cofano)
    strisce3(q, 'su_dav', (.110, -1.193), .062, solo=cofano)
    q.scrivi(NERO_L, 'su_dav', parola('BINOTTO'), (0, -2.010), .072, .41, solo=(z > .5) & (y < -1.89))
    for v in (-1, 1):
        q.scrivi(NERO_L, 'dav', parola('BINOTTO'), (v * .620, .402), .038, .24, solo=y < -1.9)
        for j, l in enumerate((.020, .016, .012, .009, .006)):  # tacche che si assottigliano verso il centro
            q.dipingi(NERO_L, 'dav', rett(l, .034), dove=(v * (.455 - .028 * j), .402), solo=y < -1.9)
    # tetto e coda
    tetto = (z > .90) & (y > -.45) & (y < 1.62)
    t = np.interp(y, [-.45, .2, .9, 1.6], [.60, .53, .50, .42])
    for da, largo, colore in ((0, .010, GRAFITE), (-.022, .005, GRAFITE), (-.060, .006, CORALLO)):
        q.tinta(colore, liscio(largo / 2 - abs(ax - t - da)) * tetto)
    q.scrivi(NERO_L, 'su_die', parola('91', .13, .2), (0, -.42), .32, solo=tetto)
    q.scrivi(GRAFITE, 'su_die', parola('BINOTTOLAND', .12), (0, -.165), .048, .58, solo=tetto)
    coda = (z > .70) & (y > 1.55)
    c = np.interp(y, [1.55, 2.3], [.47, .40])
    for da, largo in ((.030, .010), (.055, .005)):
        q.tinta(GRAFITE, liscio(largo / 2 - abs(ax - c - da)) * coda)
    q.tinta(NERO_L, liscio(c - ax) * coda)
    q.scrivi(BIANCO_L, 'su_die', parola('BINOTTO'), (0, -1.705), .080, .66, solo=coda)
    # fiancate
    for come, v in (('sin', 1), ('des', -1)):
        lato_ = x * v > .6
        basso = lato_ & (y > -.96) & (y < .98)
        pelle = 'fianco_s' if v > 0 else 'fianco_d'
        porta = lato_ & (y > -.72) & (y < .72)
        for punti, largo, colore in (
                ([(-.34, .640), (.02, .640), (.16, .500), (.72, .500)], .010, GRAFITE), ([(-.34, .615), (.00, .615), (.14, .475), (.72, .475)], .005, GRAFITE),
                ([(-.34, .590), (-.02, .590), (.12, .450), (.72, .450)], .006, CORALLO),
                ([(-.34, .420), (-.16, .420), (-.05, .310), (.72, .310)], .008, GRAFITE), ([(-.34, .395), (-.18, .395), (-.07, .285), (.72, .285)], .004, GRAFITE)):
            q.dipingi(colore, pelle, linea(punti, largo), solo=porta)
        dietro = lato_ & (y > .9) & (z > .30)
        for k, (largo, colore) in enumerate(((.012, GRAFITE), (.006, GRAFITE), (.006, CORALLO))):
            o = .028 * k
            q.dipingi(colore, pelle, linea([(.94, .900 - o), (1.16, .960 - o), (1.62, .960 - o), (1.86, .800 - o), (2.30, .740 - o)], largo), solo=dietro)
            q.dipingi(colore, come, linea([(v * 1.68, .420 - o), (v * 1.90, .420 - o), (v * 2.02, .300 - o), (v * 2.30, .300 - o)], largo), solo=lato_ & (y > 1.6) & (z < .5))
        q.tinta(GRAFITE, liscio(.236 + .06 * np.clip(y + .3, 0, 1.2) - z) * basso)
        q.tinta(NERO_L, liscio(.222 + .06 * np.clip(y + .3, 0, 1.2) - z) * basso)
        q.scrivi(BIANCO_L, come, parola('BINOTTOLAND'), (v * .02, .155), .034, solo=basso)
        q.scrivi(NERO_L, come, parola('BINOTTO'), (v * .080, .720), .088, .74, solo=lato_ & (y > -.72) & (y < .53))
    comuni(q, '91', GRAFITE, NERO_L)
    return q.C


def argento_ala(P, vista):
    return ala_e_specchi(P, vista, None, NERO_L, NERO_L, BIANCO_L, BIANCO_L, sopra=True)


# ------------------------------------------------------------------ LIVREA 5, «nera», numero 39
# Nera, con le fiamme rosse, arancio e gialle che nascono dal muso e corrono in basso sulle fiancate; specchietti rossi.
ROSSO_F, ARANCIO_F, GIALLO_F = (.850, .060, .050), (1, .430, .040), (1, .800, .060)


def fiamme(valli, punte, fondo, su=0.0, giu=0.0):  # lingue tra una valle e la successiva; su e giu: quanto crescono punte e valli
    V, T = np.array(valli, float) + (0, giu), np.array(punte, float)
    P = [(V[0][0], fondo)]
    t = np.linspace(0, 1, 24, endpoint=False)[:, None]
    for a, b, c in zip(V[:-1], T, V[1:]):
        alto = b[1] - (a[1] + c[1]) / 2
        b = b + ((b[0] - (a[0] + c[0]) / 2) * su / max(alto, .01), su)
        m, n = np.array((a[0] + (c[0] - a[0]) * .12, a[1] + alto * .55)), np.array((c[0] - (c[0] - a[0]) * .06, c[1] + alto * .20))
        P += list((1 - t) ** 2 * a + 2 * (1 - t) * t * m + t * t * b) + list((1 - t) ** 2 * b + 2 * (1 - t) * t * n + t * t * c)
    return lati(P + [tuple(V[-1]), (V[-1][0], fondo)])


STRATI = ((ROSSO_F, .085, .055), (ARANCIO_F, .040, .026), (GIALLO_F, 0, 0))


def nera_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    ax = abs(x)
    q.C[:] = NERO_L
    giallo = np.zeros(len(x), np.float32)
    # muso e tetto: le lingue vanno all'indietro, guardate dall'alto (z alzata: vale per tutto il muso, anche il paraurti)
    dal_muso = Lavagna(np.stack([x, y - .32 * x * x, z + 9], 1))
    meta = ([(-.02, -2.240), (.20, -2.21), (.42, -2.17), (.56, -2.20), (.74, -2.20), (1.06, -2.16)], [(.09, -2.14), (.345, -1.76), (.50, -1.86), (.66, -2.04), (.99, -1.60)])
    alto_ = ([(-.02, -.50), (.16, -.46), (.34, -.42), (.52, -.36), (.72, -.36)], [(.05, -.05), (.27, .16), (.47, .52), (.64, .30)])
    for (V, T), fondo, solo in ((meta, -2.9, (y < -1.10)), (alto_, -.9, (z > .92) & (y > -.45) & (y < 1.62) & (ax < .60))):
        dove = Lavagna(np.stack([x, y, z + 9], 1)) if fondo > -1 else dal_muso
        for colore, su, giu in STRATI:
            for v in (-1, 1):
                i, m = dove.quanto('su_dav', fiamme([(a * v, b) for a, b in V], [(a * v, b) for a, b in T], fondo, su, giu), solo=solo)
                if m is not None:
                    q.C[i] += (np.array(colore, np.float32) - q.C[i]) * m[:, None]
                    if colore == GIALLO_F:
                        giallo[i] = np.maximum(giallo[i], m)
    # fiancate: le lingue corrono verso la coda
    V = [(-1.02, .27), (-.62, .25), (-.20, .26), (.22, .27), (.62, .30), (1.02, .34)]
    T = [(-.30, .43), (.14, .40), (.60, .47), (1.02, .60), (1.30, .74)]
    V2, T2 = [(1.50, .34), (1.72, .33), (1.92, .30), (2.12, .28), (2.42, .28)], [(2.00, .60), (2.16, .47), (2.34, .42), (2.60, .40)]
    for come, v in (('sin', 1), ('des', -1)):
        lato_ = x * v > .6
        for a, b, solo in ((V, T, lato_ & (y > -.98) & (y < 1.1)), (V2, T2, lato_ & (y > 1.5))):
            for colore, su, giu in STRATI:
                i, m = q.quanto(come, fiamme(a, b, -.1, su, giu) * (v, 1), solo=solo)
                if m is not None:
                    q.C[i] += (np.array(colore, np.float32) - q.C[i]) * m[:, None]
                    if colore == GIALLO_F:
                        giallo[i] = np.maximum(giallo[i], m)
    # scritte bianche sul nero e nere sul giallo
    rovescio = np.array(BIANCO_L, np.float32) + (np.array(NERO_L, np.float32) - np.array(BIANCO_L, np.float32)) * giallo[:, None]
    q.scrivi(BIANCO_L, 'su_dav', parola('BINOTTO'), (0, -1.950), .080, .40, solo=(z > .55) & (y < -1.89))
    strisce3(q, 'su_dav', (0, -1.135), .100, colori=(ROSSO_F, ARANCIO_F, GIALLO_F), solo=(z > .55) & (y < -.7))
    for v in (-1, 1):
        q.scrivi(rovescio, 'dav', parola('BINOTTO'), (v * .605, .402), .040, .25, solo=y < -1.9)
    q.scrivi(BIANCO_L, 'su_die', parola('39', .13, .2), (0, -.52), .30, solo=(z > .9) & (y < 1.62))
    q.scrivi(BIANCO_L, 'su_die', parola('BINOTTO'), (0, -1.705), .080, .66, solo=(z > .70) & (y > 1.55))
    for come, v in (('sin', 1), ('des', -1)):
        lato_ = x * v > .6
        q.scrivi(rovescio, come, parola('BINOTTOLAND'), (v * .02, .165), .040, solo=lato_ & (y > -.96) & (y < .98))
        q.scrivi(BIANCO_L, come, parola('BINOTTO'), (v * .080, .715), .092, .78, solo=lato_ & (y > -.72) & (y < .53))
    comuni(q, '39', ROSSO_F, rovescio)
    return q.C


def nera_ala(P, vista):
    return ala_e_specchi(P, vista, None, NERO_L, ROSSO_F, BIANCO_L, BIANCO_L, sopra=True)


# ------------------------------------------------------------------ LIVREA 6, «arancio», numero 11
# Arancio acceso con ventagli di righe bianche sottili, filo bianco intorno alle ruote, fascia del parabrezza e cerchi bianchi, rosso su specchietti e ala.
ARANCIO_V, ARANCIO_S, ROSSO_V = (1, .400, .030), (.930, .210, .030), (.830, .050, .055)


def presa_netta(q):  # presa d'aria del cofano nera, col bordo netto anche nella conca: per le livree chiare (comuni con presa=False)
    q.dipingi((.050, .051, .055), 'su_dav', lati([(-.300, -1.803), (.300, -1.803), (.350, -1.665), (.385, -1.555), (.335, -1.500), (.24, -1.470), (-.24, -1.470), (-.335, -1.500), (-.385, -1.555), (-.350, -1.665)]), solo=(q.y < -.62) & (q.z > .42))


def ventaglio(A, B, n, largo):  # n righe sottili che passano dalla curva A alla curva B
    t = np.linspace(0, 1, 40)[:, None]
    for k in np.linspace(0, 1, n):
        a, b, c, d = np.array(A, float) * (1 - k) + np.array(B, float) * k
        yield linea((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d, largo)


def arancio_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    ax = abs(x)
    q.C[:] = ARANCIO_V
    # piu' rosso in basso, piu' chiaro sul tetto
    q.tinta(ARANCIO_S, np.clip((.52 - z) / .34, 0, 1).astype(np.float32) * .85)
    q.tinta((1, .560, .060), np.clip((z - .95) / .25, 0, 1).astype(np.float32) * .8)
    # muso: righe che si aprono dal centro verso i parafanghi
    davanti = (y < -.62) & (z > .42)
    for v in (-1, 1):
        for E in ventaglio([(.120, -2.32), (.185, -2.06), (.34, -1.84), (.43, -1.45)], [(.30, -2.32), (.35, -2.08), (.45, -1.70), (.52, -1.00)], 10, .0042):
            q.dipingi(BIANCO_L, 'su_dav', E * (v, 1), solo=davanti & ((ax > .30) | (y < -1.89)))
    presa_netta(q)
    alto_ = (z > .55) & (y < -.7)
    q.scrivi(BIANCO_L, 'su_dav', parola('11'), (0, -1.150), .120, solo=alto_)
    strisce3(q, 'su_dav', (0, -1.275), .040, colori=(BIANCO_L,) * 3, solo=alto_)
    q.scrivi(BIANCO_L, 'su_dav', parola('BINOTTO'), (0, -1.950), .080, .33, solo=(z > .55) & (y < -1.89))
    for v in (-1, 1):
        q.scrivi(BIANCO_L, 'dav', parola('BINOTTO'), (v * .605, .402), .044, .27, solo=y < -1.9)
    # tetto e coda
    tetto = (z > .90) & (y > -.45) & (y < 1.62)
    for v in (-1, 1):
        for E in ventaglio([(.60, -.40), (.55, .10), (.50, .70), (.42, 1.6)], [(.36, -.40), (.45, .20), (.46, .80), (.40, 1.6)], 9, .0042):
            q.dipingi(BIANCO_L, 'su_dav', E * (v, 1), solo=tetto)
    q.scrivi(BIANCO_L, 'su_die', parola('11', .13, .2), (0, -.42), .34, solo=tetto)
    q.scrivi(BIANCO_L, 'su_die', parola('BINOTTOLAND', .12), (0, -.165), .048, .56, solo=tetto)
    q.scrivi(BIANCO_L, 'su_die', parola('BINOTTO'), (0, -1.705), .080, .66, solo=(z > .70) & (y > 1.55))
    # fiancate
    ruote = [bpy.data.objects['gtn_ruota_' + n].matrix_world.translation for n in ('as', 'ps')]
    for come, v in (('sin', 1), ('des', -1)):
        lato_ = x * v > .6
        pelle = 'fianco_s' if v > 0 else 'fianco_d'
        for A, B, n, solo in (
                ([(-.36, .236), (.25, .26), (.52, .38), (.70, .66)], [(.25, .236), (.55, .27), (.72, .34), (.86, .50)], 12, lato_ & (y > -.96) & (y < .98)),
                ([(.92, .800), (1.10, .980), (1.50, 1.000), (2.30, .800)], [(.92, .960), (1.20, 1.080), (1.60, 1.080), (2.30, .860)], 9, lato_ & (y > .9) & (z > .5)),
                ([(1.62, .300), (1.80, .420), (2.00, .450), (2.40, .450)], [(1.62, .200), (1.85, .280), (2.05, .300), (2.40, .300)], 8, lato_ & (y > 1.6) & (z < .5)),
                ([(-2.35, .300), (-2.10, .310), (-1.85, .345), (-1.60, .420)], [(-2.35, .190), (-2.05, .200), (-1.80, .225), (-1.60, .290)], 7, lato_ & (y < -1.6))):
            for E in ventaglio(A, B, n, .0042):
                q.dipingi(BIANCO_L, pelle, E, solo=solo)
        for c in ruote:  # filo bianco intorno ai passaruota
            q.tinta(BIANCO_L, liscio(.405 - np.hypot(y - c[1], z - c[2])) * lato_)
        basso = lato_ & (y > -.96) & (y < .98)
        q.tinta(BIANCO_L, liscio(.222 - z) * basso)
        q.scrivi(ROSSO_V, come, parola('BINOTTOLAND'), (v * .02, .160), .034, solo=basso)
        q.scrivi(BIANCO_L, come, parola('BINOTTO'), (v * .080, .715), .096, .80, solo=lato_ & (y > -.72) & (y < .53))
    comuni(q, '11', ROSSO_V, BIANCO_L, vetro=(BIANCO_L, ROSSO_V), presa=False)
    return q.C


def arancio_ala(P, vista):
    return ala_e_specchi(P, vista, ARANCIO_V, ROSSO_V, ROSSO_V, BIANCO_L, BIANCO_L, sopra=True)


# ------------------------------------------------------------------ LIVREA 7, «gialla», numero 16 (era 19, che nel mondiale è della Genesis)
# Giallo fluo davanti, tetto e coda neri; tra i due un retino di punti che crescono fino a coprire tutto. Specchietti viola.
FLUO = (.840, .930, .060)


def retino(a, b, quanto, passo=.034):  # punti in diagonale; quanto: 0 = niente, 1 = tutto coperto
    c = passo / math.sqrt(2)
    u, v = (a + b) / math.sqrt(2), (a - b) / math.sqrt(2)
    d = np.hypot((u / passo % 1 - .5), (v / passo % 1 - .5)) * passo
    return liscio(np.clip(quanto, 0, 1.05) * c - d) * (quanto > .10)


def gialla_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    ax, pelle_z = abs(x), q.alza()
    q.C[:] = FLUO
    # cofano: nero al centro, che si scioglie nei punti verso i parafanghi
    w = np.interp(y, [-1.95, -1.50, -.80], [.27, .36, .44])
    cofano = (y < -.62) & (z > .44)
    q.tinta(NERO_L, retino(x, y, np.minimum(1.05 - (ax - w) / .17, (y + 1.985) / .10), .028) * cofano)
    # angoli del paraurti: punti che salgono dal basso
    angolo = (y < -1.55) & (z < .40) & (ax > .60)
    q.tinta(NERO_L, retino(y, z, (.350 - z) / .15, .026) * angolo)
    # tetto nero, col filo giallo che resta sul bordo
    tetto = (z > .90) & (y > -.45) & (y < 1.62)
    t = np.interp(y, [-.45, .2, .9, 1.6], [.66, .585, .555, .47])
    q.tinta(NERO_L, liscio(t - ax) * tetto)
    # dietro: il nero arriva a punti da dietro la porta
    dietro = (ax > .55) & (y > .2) & ~(tetto & (ax < t))
    q.tinta(NERO_L, retino(y, pelle_z, (y - .52 - (.80 - pelle_z) * .55) / .62, .040) * dietro)
    q.C[(ax <= .55) & (y > 1.0) & ~tetto] = NERO_L
    q.C[(y > 1.95) & (z > .33)] = NERO_L
    q.scrivi(FLUO, 'su_die', parola('16', .13, .2), (0, -.42), .36, solo=tetto)
    q.scrivi(FLUO, 'su_die', parola('BINOTTOLAND', .12), (0, -.155), .050, .62, solo=tetto)
    q.scrivi(FLUO, 'su_die', parola('BINOTTO'), (0, -1.705), .080, .66, solo=(z > .70) & (y > 1.55))
    alto_ = (z > .55) & (y < -.7)
    q.scrivi(FLUO, 'su_dav', parola('16'), (0, -1.150), .120, solo=alto_)
    strisce3(q, 'su_dav', (0, -1.275), .040, colori=(FLUO,) * 3, solo=alto_)
    q.scrivi(NERO_L, 'su_dav', parola('BINOTTO'), (0, -2.055), .072, .42, solo=(z > .48) & (y < -1.89))
    for v in (-1, 1):
        q.scrivi(ROSSO_V, 'dav', parola('BINOTTO'), (v * .605, .402), .042, .26, solo=y < -1.9)
    for come, v in (('sin', 1), ('des', -1)):
        lato_ = x * v > .6
        basso = lato_ & (y > -.96) & (y < .98)
        q.tinta(NERO_L, liscio(.226 + .06 * np.clip(y + .3, 0, 1.2) - z) * basso)
        q.scrivi(FLUO, come, parola('BINOTTOLAND'), (v * .02, .158), .036, solo=basso)
        q.scrivi(ROSSO_V, come, parola('BINOTTO'), (v * .035, .715), .088, .70, solo=lato_ & (y > -.72) & (y < .53))
        for j in range(3):  # tre graffi gialli sul paraurti dietro
            q.dipingi(FLUO, come, lati([(0, 0), (.040 - .008 * j, 0), (.040 - .008 * j + .16, .34), (.16, .34)]) * (v, 1), dove=(v * (1.70 + .080 * j), .20), solo=lato_ & (y > 1.6) & (z < .56))
    comuni(q, '16', NERO_L, np.where((y > 0)[:, None], np.array(BIANCO_L, np.float32), np.array(NERO_L, np.float32)), vetro=(NERO_L, FLUO))
    return q.C


def gialla_ala(P, vista):
    return ala_e_specchi(P, vista, None, NERO_L, VIOLA, FLUO, BIANCO_L, sopra=True)


# ------------------------------------------------------------------ LIVREA 8, «viola», numero 57
# Viola, con le righe rosa e arancio che girano intorno alla ruota dietro e corrono in basso fino a quella davanti; fascia lilla in mezzo.
VIOLA_C, LILLA, ROSA_V, ARANCIO_R = (.430, .290, .860), (.770, .700, .965), (1, .330, .640), (1, .560, .230)


def accanto(P, o):  # la stessa curva spostata di lato di o metri
    P = np.array(P, float)
    T = np.gradient(P, axis=0)
    return P + np.stack([-T[:, 1], T[:, 0]], 1) / np.linalg.norm(T, axis=1)[:, None] * o


def viola_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    ax = abs(x)
    q.C[:] = VIOLA_C
    # fascia lilla su cofano, tetto e coda, coi bordi rosa e arancio
    cofano, tetto, coda = (y < -.62) & (z > .42), (z > .90) & (y > -.45) & (y < 1.62), (z > .70) & (y > 1.55)
    for dove, w in ((cofano, np.interp(y, [-2.34, -2.10, -1.86, -1.50, -.80], [.16, .20, .29, .40, .50])), (tetto, np.interp(y, [-.45, .2, 1.6], [.42, .37, .30])), (coda, np.interp(y, [1.55, 2.3], [.31, .27]))):
        for largo, colore in ((.092, ARANCIO_R), (.062, VIOLA_C), (.052, ROSA_V), (.010, VIOLA_C), (0, LILLA)):
            q.tinta(colore, liscio((w + largo - ax) * .96) * dove)
    presa_netta(q)
    alto_ = (z > .55) & (y < -.7)
    q.scrivi(VIOLA_C, 'su_dav', parola('57'), (0, -1.150), .120, solo=alto_)
    strisce3(q, 'su_dav', (0, -1.275), .040, colori=(ROSA_V, ARANCIO_R, ROSA_V), solo=alto_)
    q.scrivi(VIOLA_C, 'su_dav', parola('BINOTTO'), (0, -1.960), .080, .42, solo=(z > .55) & (y < -1.89))
    for v in (-1, 1):
        q.scrivi(BIANCO_L, 'dav', parola('BINOTTO'), (v * .605, .402), .042, .26, solo=y < -1.9)
    q.scrivi(VIOLA_C, 'su_die', parola('57', .13, .2), (0, -.42), .28, solo=tetto)
    q.scrivi(VIOLA_C, 'su_die', parola('BINOTTOLAND', .12), (0, -.200), .045, .56, solo=tetto)
    q.scrivi(VIOLA_C, 'su_die', parola('BINOTTO'), (0, -1.705), .080, .52, solo=coda)
    # fiancate: un percorso solo, dalla coda intorno alla ruota e poi in basso verso il davanti
    c = bpy.data.objects['gtn_ruota_ps'].matrix_world.translation
    R, t = .490, np.linspace(0, 1, 40, endpoint=False)[:, None]
    bez = lambda a, b, d, e: (1 - t) ** 3 * np.array(a) + 3 * (1 - t) ** 2 * t * np.array(b) + 3 * (1 - t) * t * t * np.array(d) + t ** 3 * np.array(e)
    arco = lambda g: (c[1] + R * math.cos(math.radians(g)), c[2] + R * math.sin(math.radians(g)))
    a0, a1 = arco(62), arco(172)
    giro = np.concatenate([
        bez((2.42, .600), (2.10, .620), (a0[0] + .26, a0[1] - .13), a0),
        np.array([arco(g) for g in np.linspace(62, 172, 60, endpoint=False)]),
        bez(a1, (a1[0] - .01, a1[1] - .09), (a1[0] - .10, .275), (a1[0] - .34, .275)),
        np.array([(b, .275) for b in np.linspace(a1[0] - .34, -1.0, 20)])])
    for come, v in (('sin', 1), ('des', -1)):
        lato_ = x * v > .6
        pelle = 'fianco_s' if v > 0 else 'fianco_d'
        for o, largo, colore in ((.0, .150, (.200, .090, .420)), (.043, .046, ROSA_V), (-.010, .040, ARANCIO_R), (-.051, .022, LILLA)):
            q.dipingi(colore, pelle, linea(accanto(giro, -o), largo), solo=lato_ & (y > -.98))
        basso = lato_ & (y > -.96) & (y < .98)
        q.tinta(NERO_L, liscio(.198 - z) * basso)
        q.scrivi(BIANCO_L, come, parola('BINOTTOLAND'), (v * .02, .150), .032, solo=basso)
        q.scrivi(BIANCO_L, come, parola('BINOTTO'), (v * .080, .715), .092, .78, solo=lato_ & (y > -.72) & (y < .53))
        # angolo del paraurti davanti: le stesse righe, in basso
        for o, largo, colore in ((.0, .150, (.200, .090, .420)), (.043, .046, ROSA_V), (-.010, .040, ARANCIO_R), (-.051, .022, LILLA)):
            q.dipingi(colore, come, linea(accanto(np.array([(k, .265) for k in (-1.50, -1.9, -2.42)]), o), largo) * (v, 1), solo=lato_ & (y < -1.55))
    comuni(q, '57', ARANCIO_R, BIANCO_L, presa=False)
    return q.C


def viola_ala(P, vista):
    return ala_e_specchi(P, vista, None, NERO_L, ROSA_V, BIANCO_L, BIANCO_L, sopra=True)


# ------------------------------------------------------------------ LIVREA 9, «rossa», numero 25
# Rossa, con un drago dorato disegnato da noi: testa sulla porta, corpo a scaglie sopra la ruota dietro, coda sul paraurti.
ROSSO_D, ORO, ORO_C, ORO_S, SEGNO = (.780, .045, .050), (.870, .660, .300), (.985, .870, .580), (.640, .400, .130), (.270, .012, .022)


def curva(P, n=24, chiusa=False):  # curva morbida che passa per i punti
    P = np.array(P, float)
    Q = np.vstack([P[-1:], P, P[:2]]) if chiusa else np.vstack([2 * P[:1] - P[1:2], P, 2 * P[-1:] - P[-2:-1]])
    t = np.linspace(0, 1, n, endpoint=False)[:, None]
    E = [.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(Q[:-3], Q[1:-2], Q[2:-1], Q[3:])]
    return np.vstack(E if chiusa else E + [P[-1:]])


def nastro(P, largo, n=24):  # striscia lungo una curva, larga come dice la lista (dalla nascita alla punta)
    C = curva(P, n)
    T = np.gradient(C, axis=0)
    N = np.stack([-T[:, 1], T[:, 0]], 1) / np.linalg.norm(T, axis=1)[:, None]
    w = np.interp(np.linspace(0, 1, len(C)), np.linspace(0, 1, len(largo)), largo)[:, None] / 2
    return np.vstack([C + N * w, (C - N * w)[::-1]])


def squame(u, v, p):  # scaglie sovrapposte: distanza dal centro della scaglia che si vede (0 centro, 1 bordo)
    esce = np.full(len(u), 1.0, np.float32)
    libero = np.ones(len(u), bool)
    j0 = np.floor(u / (p * .5)).astype(int)
    for k in range(-1, 3):  # dalla scaglia che sta sopra a quella che sta sotto
        j = j0 - k
        cv = (np.round(v / p - .5 * (j % 2)) + .5 * (j % 2)) * p
        d = np.hypot(u - j * p * .5, v - cv) / (p * .56)
        dentro = libero & (d < 1)
        esce[dentro] = d[dentro]
        libero &= ~dentro
    return esce


class Fianco(Lavagna):  # i punti di una fiancata in ordine lungo l'auto: ogni pezzo guarda solo la sua fetta
    def quanto(self, come, E, solo=None):
        if not hasattr(self, 'alta'):
            self.alta = self.alza()
        E = np.asarray(E, float)
        lo, hi = E.reshape(-1, 2).min(0) - 2 / K, E.reshape(-1, 2).max(0) + 2 / K
        da, fino = np.searchsorted(self.y, [lo[0], hi[0]])
        b = self.alta[da:fino]
        i = da + np.flatnonzero((b > lo[1]) & (b < hi[1]))
        if not len(i):
            return i, None
        fetta = Lavagna(np.stack([self.x[i], self.y[i], self.z[i]], 1))
        j, m = Lavagna.quanto(fetta, come, E)
        return i[j], m


def drago(q, come, solo):
    def pieno(colore, G):
        q.dipingi(colore, come, lati(G), solo=solo)

    def segnato(colore, G, filo=.007):  # pezzo col contorno scuro
        G = np.asarray(G, float)
        giro = np.vstack([G, G[:1]])
        q.dipingi(SEGNO, come, lati(G), solo=solo)
        for a in range(0, len(giro) - 1, 60):
            b = giro[a:a + 61]
            b = b[np.r_[True, np.linalg.norm(np.diff(b, axis=0), axis=1) > 1e-5]]
            if len(b) > 1:
                q.dipingi(SEGNO, come, linea(b, filo), solo=solo)
        q.dipingi(colore, come, lati(G), solo=solo)
        for a in range(0, len(giro) - 1, 60):
            b = giro[a:a + 61]
            b = b[np.r_[True, np.linalg.norm(np.diff(b, axis=0), axis=1) > 1e-5]]
            if len(b) > 1:
                q.dipingi(SEGNO, come, linea(b, filo * .55), solo=solo)

    # --- corpo: linea di mezzo dal collo alla coda
    M = [(.17, .455), (.30, .470), (.43, .555), (.53, .720), (.68, .880), (.95, .985), (1.30, 1.000), (1.60, .915), (1.755, .775), (1.840, .630), (1.893, .500), (1.905, .400)]
    L = [.120, .140, .150, .160, .170, .180, .180, .165, .135, .100, .065, .035]
    C = curva(M, 40)
    lungo = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]
    T = np.gradient(C, axis=0)
    N = np.stack([-T[:, 1], T[:, 0]], 1) / np.linalg.norm(T, axis=1)[:, None]
    W = np.interp(np.linspace(0, 1, len(C)), np.linspace(0, 1, len(L)), L) / 2
    # cresta sul dorso
    passo = .062
    for s0 in np.arange(.10, lungo[-1] - .05, passo):
        i = np.searchsorted(lungo, s0)
        w = W[i]
        t = T[i] / np.linalg.norm(T[i])
        b = C[i] + N[i] * w * .9
        alto = .30 * w + .034
        segnato(ORO_C, curva([b - t * .030, b + N[i] * alto * .55 - t * .004, b + N[i] * alto + t * .042, b + N[i] * alto * .35 + t * .030, b + t * .034, b - N[i] * .01], 5, True), .005)
    fuori = np.vstack([C + N * (W + .006)[:, None], (C - N * (W + .006)[:, None])[::-1]])
    i, m = q.quanto(come, lati(fuori), solo=solo)
    if m is not None:
        a, b, _ = q.piano(come)
        A = np.stack([a[i], b[i]], 1).astype(np.float32)
        s_, o_, w_ = (np.empty(len(i), np.float32) for _ in range(3))
        for k in range(0, len(i), 100000):
            D = ((A[k:k + 100000, None] - C[None].astype(np.float32)) ** 2).sum(2)
            j = D.argmin(1)
            v = A[k:k + 100000] - C[j]
            s_[k:k + 100000] = lungo[j] + (v * T[j]).sum(1) / np.linalg.norm(T[j], axis=1)
            o_[k:k + 100000] = (v * N[j]).sum(1)
            w_[k:k + 100000] = W[j]
        d = squame(s_, o_, .046)
        f = np.clip((o_ / w_ + 1) / 2, 0, 1)[:, None]  # 0 pancia, 1 dorso
        base = np.array(ORO, np.float32) * (1 - f) + np.array(ORO_S, np.float32) * f * .55 + np.array(ORO, np.float32) * f * .45
        c = base + (np.array(ORO_C, np.float32) - base) * (np.clip(.75 - d, 0, 1) * .9)[:, None]
        c = c + (np.array(SEGNO, np.float32) - c) * (np.clip((d - .80) / .10, 0, 1) * .85)[:, None]
        # pancia a fasce chiare
        pancia = liscio(-o_ - w_ * .38)
        riga = np.clip((abs(s_ / .034 % 1 - .5) - .38) / .06, 0, 1)
        cp = np.array(ORO_C, np.float32) + (np.array(ORO_S, np.float32) - np.array(ORO_C, np.float32)) * riga[:, None]
        c = c + (cp - c) * pancia[:, None]
        filo = np.maximum(liscio(.0025 - abs(o_ + w_ * .38)), liscio(abs(o_) - w_ + .001))
        c = c + (np.array(SEGNO, np.float32) - c) * filo[:, None]
        q.C[i] += (c - q.C[i]) * m[:, None]

    # coda a fiamma
    for A, w in (([(1.900, .425), (1.955, .400), (2.000, .440)], [.025, .040, 0]), ([(1.900, .425), (1.850, .370), (1.835, .285)], [.025, .040, 0]), ([(1.903, .420), (1.955, .350), (1.985, .265)], [.025, .045, 0]), ([(1.904, .425), (1.893, .330), (1.915, .215)], [.030, .050, 0])):
        segnato(ORO_C, nastro(A, w))

    # --- zampe: braccio, palmo e artigli
    def zampa(spalla, gomito, polso, verso, k=1):
        segnato(ORO, nastro([spalla, gomito, polso], [.085 * k, .070 * k, .042 * k]))
        segnato(ORO, cerchio(*spalla, .050 * k))
        for j in (.35, .55, .75):  # ciuffi sul gomito
            pt = np.array(gomito) * (1 - abs(j - .5)) + np.array(spalla if j < .5 else polso) * abs(j - .5)
            segnato(ORO_C, nastro([pt, pt + np.array((.045, .012)) * k, pt + np.array((.085, .050 * (j - .3) * 3)) * k], [.022 * k, .018 * k, 0]), .004)
        for g in (-62, -22, 18, 118):
            e = math.radians(verso + g)
            u = np.array((math.cos(e), math.sin(e)))
            n = np.array((-u[1], u[0])) * (1 if g < 100 else -1)
            a = np.array(polso)
            segnato(ORO, nastro([a, a + u * .034 * k + n * .008 * k, a + u * .060 * k], [.026 * k, .026 * k, .020 * k]), .004)
            segnato(BIANCO_L, nastro([a + u * .055 * k, a + u * .080 * k - n * .004 * k, a + u * .100 * k - n * .022 * k], [.020 * k, .013 * k, 0]), .003)
        segnato(ORO, cerchio(*polso, .026 * k), .004)
    zampa((.555, .660), (.660, .430), (.545, .300), 195)

    # --- testa: disegnata lunga 1, guarda a sinistra
    k, dx, dy = .345, .235, .440
    H = lambda P: np.array(P, float) * k + (dx, dy)
    # criniera
    for A in ([(-.02, .30), (.22, .52), (.42, .50), (.62, .66)], [(.02, .22), (.30, .38), (.50, .30), (.76, .42)], [(.04, .12), (.34, .20), (.56, .08), (.82, .18)], [(.02, .00), (.30, .02), (.50, -.12), (.74, -.06)],
              [(-.02, -.10), (.22, -.14), (.38, -.30), (.62, -.28)], [(-.08, -.16), (.10, -.28), (.20, -.46), (.42, -.50)]):
        segnato(ORO_C, nastro(H(A), [.11 * k, .15 * k, .10 * k, 0]))
        pieno(ORO_S, nastro(H(np.array(A) * (.96, 1) + (.02, -.012)), [.02 * k, .03 * k, .02 * k, 0]))
    # corna
    for off, colore in (((.09, .02), ORO_S), ((0, 0), ORO_C)):
        A = np.array([(-.10, .34), (.02, .58), (.24, .72), (.52, .76)]) + off
        segnato(colore, nastro(H([(.10, .64), (.16, .80), (.30, .92)] + np.array(off)), [.07 * k, .055 * k, 0]))
        segnato(colore, nastro(H(A), [.12 * k, .10 * k, .07 * k, 0]))
    # baffo dietro e barba
    segnato(ORO_C, nastro(H([(-.84, .20), (-1.02, .38), (-.92, .56), (-.70, .54), (-.58, .66)]), [.045 * k, .04 * k, .035 * k, .025 * k, 0]), .004)
    for A in ([(-.62, -.24), (-.66, -.40), (-.54, -.56)], [(-.48, -.27), (-.48, -.44), (-.34, -.60)], [(-.34, -.28), (-.30, -.42), (-.14, -.54)]):
        segnato(ORO_C, nastro(H(A), [.09 * k, .07 * k, 0]))
    # bocca, lingua, mandibola
    pieno(SEGNO, curva(H([(-.90, .12), (-.60, .16), (-.20, .10), (-.05, -.05), (-.25, -.20), (-.60, -.20), (-.84, -.06)]), 8, True))
    segnato((.93, .20, .13), nastro(H([(-.16, -.06), (-.45, -.08), (-.70, .00), (-.94, -.05), (-1.10, .04)]), [.10 * k, .12 * k, .09 * k, .06 * k, 0]), .004)
    segnato(ORO, curva(H([(-.08, -.02), (-.22, -.12), (-.45, -.15), (-.66, -.13), (-.80, -.06), (-.86, .00), (-.91, -.10), (-.82, -.22), (-.60, -.29), (-.30, -.31), (-.02, -.26), (.10, -.12)]), 8, True))
    for a, b, h in ((-.80, -.055, .13), (-.68, -.125, .07), (-.58, -.142, .07), (-.48, -.148, .06), (-.38, -.142, .06)):
        segnato(BIANCO_L, H([(a - .030, b - .015), (a - .005, b + h), (a + .030, b - .015)]), .003)
    # denti sopra, poi il muso che li copre
    for a, b, h in ((-.86, .08, .19), (-.74, .075, .08), (-.65, .085, .08), (-.56, .095, .08), (-.47, .085, .08), (-.38, .055, .12), (-.29, .02, .07)):
        segnato(BIANCO_L, H([(a - .035, b + .03), (a + .004, b - h), (a + .035, b + .03)]), .003)
    segnato(ORO, curva(H([(.14, .10), (.08, .30), (-.06, .40), (-.20, .43), (-.33, .36), (-.44, .28), (-.58, .26), (-.72, .30), (-.84, .38), (-.95, .35), (-1.01, .24), (-.98, .11), (-.88, .06), (-.72, .08), (-.55, .10), (-.38, .06), (-.24, -.03), (-.12, -.11), (.04, -.12), (.14, -.02)]), 8, True))
    # labbro chiaro, guancia a scaglie, narice
    segnato(ORO_C, nastro(H([(-.97, .15), (-.84, .11), (-.60, .15), (-.40, .11), (-.22, .02), (-.08, -.05)]), [.03 * k, .06 * k, .05 * k, .055 * k, .05 * k, 0]), .003)
    for a, b, g in ((-.04, .02, .075), (.05, .10, .065), (-.06, .13, .06), (.03, .21, .055)):
        segnato(ORO_C, H(cerchio(a, b, g, 30)), .003)
    segnato(ORO_C, H(cerchio(-.885, .27, .072, 30)), .004)
    pieno(SEGNO, curva(H([(-.935, .255), (-.895, .285), (-.850, .265), (-.890, .245)]), 6, True))
    for a in (-.76, -.68, -.60):  # pieghe sul naso
        pieno(SEGNO, nastro(H([(a, .285 if a < -.7 else .255), (a + .03, .235), (a + .02, .185)]), [.006, .010, 0]))
    # occhio col sopracciglio a fiamma
    segnato(BIANCO_L, curva(H([(-.40, .215), (-.31, .285), (-.19, .275), (-.14, .215), (-.24, .180), (-.34, .185)]), 8, True), .005)
    pieno((.95, .45, .05), H(cerchio(-.285, .228, .046, 30)))
    pieno((.02, .01, .01), H(cerchio(-.290, .228, .024, 30)))
    pieno(BIANCO_L, H(cerchio(-.302, .242, .009, 16)))
    for A in ([(-.46, .27), (-.30, .36), (-.12, .34), (.02, .44)], [(-.30, .35), (-.18, .44), (-.02, .46), (.06, .58)]):
        segnato(ORO_C, nastro(H(A), [.03 * k, .085 * k, .07 * k, 0]), .004)
    # orecchio e baffo davanti
    segnato(ORO, curva(H([(.02, .30), (.14, .42), (.32, .46), (.24, .32), (.10, .22)]), 8, True), .005)
    segnato(ORO_C, nastro(H([(-.80, .16), (-.98, -.02), (-1.06, -.24), (-.94, -.42), (-1.02, -.56)]), [.015 * k, .050 * k, .035 * k, .025 * k, 0]), .004)


def rossa_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    ax = abs(x)
    q.C[:] = ROSSO_D
    # muso: scaglie dorate che svaniscono verso il parabrezza
    w = np.interp(y, [-2.34, -2.12, -1.86, -1.50, -.80], [.14, .19, .28, .41, .55])
    davanti = (y < -.62) & (z > .10)
    i = np.flatnonzero(davanti & (ax > w + .02) & (y < -1.15))
    if len(i):
        d = squame(-(y[i] - .32 * x[i] ** 2) - z[i], ax[i] + .5 * (y[i] + 2), .075)  # segue la pelle anche dove scende sul paraurti
        forza = np.clip((-1.45 - (y[i] - .32 * x[i] ** 2)) / .75, 0, 1)
        c = np.array(ORO_S, np.float32) + (np.array(ORO_C, np.float32) - np.array(ORO_S, np.float32)) * np.clip(1.05 - d, 0, 1)[:, None]
        c = c + (np.array(SEGNO, np.float32) - c) * np.clip((d - .86) / .06, 0, 1)[:, None]
        q.C[i] += (c - q.C[i]) * forza[:, None]
    for da, largo in ((.012, .016), (.036, .006)):
        q.tinta(ORO, liscio(largo / 2 - abs(ax - w - da)) * davanti * (z > .42))
    presa_netta(q)
    alto_ = (z > .55) & (y < -.7)
    q.scrivi(ORO_C, 'su_dav', parola('25'), (0, -1.150), .120, solo=alto_)
    strisce3(q, 'su_dav', (0, -1.275), .040, colori=(ORO_C,) * 3, solo=alto_)
    q.scrivi(ORO_C, 'su_dav', parola('BINOTTO'), (0, -1.960), .080, .42, solo=(z > .55) & (y < -1.89))
    # tetto e coda
    tetto = (z > .90) & (y > -.45) & (y < 1.62)
    t = np.interp(y, [-.45, .2, .9, 1.6], [.60, .53, .50, .42])
    for da, largo in ((0, .014), (-.026, .006)):
        q.tinta(ORO, liscio(largo / 2 - abs(ax - t - da)) * tetto)
    q.scrivi(ORO_C, 'su_die', parola('25', .13, .2), (0, -.42), .34, solo=tetto)
    q.scrivi(ORO_C, 'su_die', parola('BINOTTOLAND', .12), (0, -.165), .048, .58, solo=tetto)
    q.scrivi(ORO_C, 'su_die', parola('BINOTTO'), (0, -1.705), .080, .66, solo=(z > .70) & (y > 1.55))
    # fiancate: fascia nera col filo d'oro, poi il drago
    for come, v in (('sin', 1), ('des', -1)):
        lato_ = x * v > .6
        basso = lato_ & (y > -.96) & (y < .98)
        q.tinta(ORO, liscio(.216 - z) * basso)
        q.tinta(NERO_L, liscio(.204 - z) * basso)
        q.scrivi(ORO_C, come, parola('BINOTTOLAND'), (v * .02, .152), .032, solo=basso)
        i = np.flatnonzero(lato_ & (y > -.40) & (z > .2045))
        if len(i):  # solo i punti della fiancata: il drago ha tanti pezzi e su tutta l'auto e' lento
            f = Fianco(P[i[np.argsort(y[i])]])
            i = i[np.argsort(y[i])]
            f.C[:] = q.C[i]
            drago(f, 'fianco_s' if v > 0 else 'fianco_d', None)
            q.C[i] = f.C
        q.scrivi(BIANCO_L, come, parola('BINOTTO'), (v * -.055, .752), .062, .50, solo=lato_ & (y > -.72) & (y < .53))
    comuni(q, '25', (.560, .380, .110), np.where((y > 0)[:, None], np.array(BIANCO_L, np.float32), np.array(NERO_L, np.float32)), vetro=(NERO_L, BIANCO_L), presa=False)
    return q.C


def rossa_ala(P, vista):
    return ala_e_specchi(P, vista, None, ROSSO_D, ORO, ORO_C, SEGNO, sopra=True)


# ------------------------------------------------------------------ LIVREA 10, «elementi», numero 75
# Bianca, coi quattro elementi disegnati a inchiostro: acqua e fuoco sul muso e intorno alle ruote dietro (scambiati tra i due lati),
# foglie e rampicanti su porte e tetto, terra in basso.
INCHIOSTRO, CARTA = (.060, .065, .090), (.962, .958, .940)
ACQUA = [(.050, .330, .700), (.130, .560, .860), (.560, .840, .950), (.030, .220, .520), (.300, .700, .900), (.850, .950, .975)]
FUOCO = [(.800, .070, .050), (.950, .330, .060), (.990, .740, .130), (.560, .030, .050), (.970, .500, .080), (.995, .880, .420)]
TERRA = [(.420, .230, .120), (.640, .390, .210), (.800, .590, .370), (.300, .160, .090), (.560, .320, .160), (.880, .720, .500)]
FOGLIE = [(.180, .480, .140), (.420, .700, .180), (.090, .340, .150), (.620, .800, .260)]


def onda(a, b, seme, lungo=.5):  # rumore morbido tra -1 e 1, onde lunghe circa lungo metri
    g = np.random.default_rng(seme)
    r = np.zeros(len(a), np.float32)
    for k in range(5):
        e, f, w = g.uniform(0, 6.28), g.uniform(0, 6.28), 6.28 / lungo * (1 + .45 * k)
        r += np.sin((a * math.cos(e) + b * math.sin(e)) * w + f) / (1 + .6 * k)
    return r / 2.4


def corrente(C, d, colori, seme, passo=.050):  # nastri di colore con le righe a inchiostro; d: metri dentro il bordo (negativo = fuori)
    g = np.random.default_rng(seme)
    largo = passo * g.uniform(.35, 1.5, 60)
    fine = np.cumsum(largo) + .010
    k = np.clip(np.searchsorted(fine, d), 0, 59)
    T = np.array([colori[(j + (g.random() < .3)) % len(colori)] for j in range(60)], np.float32)
    ink, carta = np.array(INCHIOSTRO, np.float32), np.array(CARTA, np.float32)
    c = T[k]
    dentro = d > .010
    vicino = np.minimum(abs(d - fine[k]), abs(d - np.r_[.010, fine][k]))
    spesso = np.array([g.choice([.0008, .0022, .0040]) for _ in range(60)], np.float32)[k]
    c = np.where(dentro[:, None], c, carta)
    c = c + (ink - c) * np.where(dentro, liscio(spesso - vicino), 0)[:, None]
    for o, w in ((0, .0030), (-.022, .0014), (-.050, .0010)):  # contorno, poi due righe leggere fuori
        c = c + (ink - c) * liscio(w - abs(d - o))[:, None]
    m = liscio(d + .056)[:, None]
    C += (c - C) * m


class Foglio:  # punti di una zona su un piano (a, b), in ordine: ogni pezzo disegnato guarda solo la sua fetta
    def __init__(self, a, b, C):
        self.o = np.argsort(a)
        self.a, self.b, self.C = a[self.o], b[self.o], C[self.o]

    def rimetti(self, C, i):
        C[i[self.o]] = self.C

    def pieno(self, colore, E):
        E = np.asarray(E, float)
        lo, hi = E.reshape(-1, 2).min(0) - 2 / K, E.reshape(-1, 2).max(0) + 2 / K
        da, fino = np.searchsorted(self.a, [lo[0], hi[0]])
        i = da + np.flatnonzero((self.b[da:fino] > lo[1]) & (self.b[da:fino] < hi[1]))
        if not len(i):
            return
        w, h = np.ceil((hi - lo) * K).astype(int) + 2
        M = maschera((E - lo) * K, w, h)
        u, v = np.clip((self.a[i] - lo[0]) * K - .5, 0, w - 1.001), np.clip((self.b[i] - lo[1]) * K - .5, 0, h - 1.001)
        p, q = u.astype(int), v.astype(int)
        fu, fv = u - p, v - q
        m = (M[q, p] * (1 - fu) + M[q, p + 1] * fu) * (1 - fv) + (M[q + 1, p] * (1 - fu) + M[q + 1, p + 1] * fu) * fv
        self.C[i] += (np.array(colore, np.float32) - self.C[i]) * m[:, None].astype(np.float32)

    def segnato(self, colore, G, filo=.005):  # pezzo col contorno a inchiostro
        G = np.asarray(G, float)
        self.pieno(INCHIOSTRO, lati(G))
        self.pieno(colore, lati(G))
        giro = np.vstack([G, G[:1]])
        for a in range(0, len(giro) - 1, 40):
            b = giro[a:a + 41]
            b = b[np.r_[True, np.linalg.norm(np.diff(b, axis=0), axis=1) > 1e-5]]
            if len(b) > 1:
                self.pieno(INCHIOSTRO, linea(b, filo))

    def foglia(self, x, y, verso, lunga, colore):
        t = np.linspace(0, 1, 16)
        w = .30 * np.sin(np.pi * t ** .72) * (1 - .25 * t)
        e = math.radians(verso)
        R = np.array([[math.cos(e), math.sin(e)], [-math.sin(e), math.cos(e)]])
        piega = .12 * np.sin(np.pi * t)
        F = lambda P: np.asarray(P) @ R * lunga + (x, y)
        self.segnato(colore, F(np.vstack([np.stack([t, w + piega], 1), np.stack([t, piega - w], 1)[::-1]])), .0035)
        self.pieno(INCHIOSTRO, linea(F(np.stack([t[:-1], piega[:-1]], 1)), .0025))
        for j in (4, 7, 10):  # nervature
            for v in (-1, 1):
                self.pieno(INCHIOSTRO, linea(F([(t[j], piega[j]), (t[j] + .13, piega[j] + v * w[j] * .72)]), .0016))

    def tralcio(self, P, seme, passo=.075, grande=.095):  # rampicante con foglie e riccioli
        g = np.random.default_rng(seme)
        C = curva(P, 30)
        T = np.gradient(C, axis=0)
        lungo = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]
        self.segnato(FOGLIE[2], nastro(P, [.013, .011, .009, .004], 30), .0025)
        for j, s0 in enumerate(np.arange(passo * .6, lungo[-1], passo)):
            i = np.searchsorted(lungo, s0)
            v = 1 if j % 2 else -1
            e = math.degrees(math.atan2(T[i, 1], T[i, 0])) + v * g.uniform(38, 75)
            if j % 5 == 3:  # ricciolo
                t = np.linspace(0, 1, 40)
                w, q = np.radians(e) + v * t * 7.5, .040 * (1 - t) ** .8
                c = C[i] + np.array((math.cos(math.radians(e)), math.sin(math.radians(e)))) * .075
                self.pieno(INCHIOSTRO, linea(np.vstack([C[i][None], c - np.stack([np.cos(w), np.sin(w)], 1) * q[:, None]]), .0035))
            else:
                self.foglia(*C[i], e, grande * g.uniform(.7, 1.15), FOGLIE[g.integers(4)])
        self.foglia(*C[-1], math.degrees(math.atan2(T[-1, 1], T[-1, 0])), grande, FOGLIE[1])

    def goccia(self, x, y, r, colore):
        self.segnato(colore, cerchio(x, y, r, 30), min(.004, r * .3))
        if r > .010:
            self.pieno(BIANCO_L, lati(cerchio(x - r * .35, y + r * .35, r * .22, 14)))

    def lingua(self, x, y, verso, lunga, piega=1):  # fiamma: tre lingue una dentro l'altra
        e = math.radians(verso)
        u, n = np.array((math.cos(e), math.sin(e))), np.array((-math.sin(e), math.cos(e))) * piega
        for k, c in ((1, FUOCO[0]), (.74, FUOCO[1]), (.46, FUOCO[2])):
            l = lunga * k
            A = [np.array((x, y)) - u * lunga * .10, np.array((x, y)) + u * l * .35 + n * l * .10, np.array((x, y)) + u * l * .70 - n * l * .06, np.array((x, y)) + u * l + n * l * .14]
            self.segnato(c, nastro(A, [.30 * l, .27 * l, .13 * l, 0]), .0035)

    def cresta(self, x, y, verso, lunga, piega=1):  # onda che si arriccia, con la schiuma
        e = math.radians(verso)
        t = np.linspace(0, 1, 46)
        w = e + piega * (t * 5.2 - .3)
        q = lunga * .30 * (1 - t * .82)
        n = np.array((-math.sin(e), math.cos(e))) * piega
        c = np.array((x, y)) + n * lunga * .30 + np.array((math.cos(e), math.sin(e))) * lunga * .25
        S = c + np.stack([np.cos(w - piega * 1.57), np.sin(w - piega * 1.57)], 1) * q[:, None]
        for k, colore in ((1, ACQUA[0]), (.62, ACQUA[2]), (.26, BIANCO_L)):
            self.segnato(colore, nastro(S[::3], [.24 * lunga * k, .20 * lunga * k, .12 * lunga * k, .02 * lunga * k], 6), .003)


def elementi_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    ax, pelle_z = abs(x), q.alza()
    q.C[:] = CARTA
    # --- muso: acqua a destra dell'auto (x < 0), fuoco a sinistra; i nastri scendono dal parabrezza e si aprono sui parafanghi
    for v, colori, seme in ((-1, ACQUA, 3), (1, FUOCO, 5)):
        i = np.flatnonzero((x * v > .0) & (y < -.62) & ((z > .10) | (y < -1.55)))
        if not len(i):
            continue
        s = -(y[i] - .32 * x[i] ** 2) - .8 * z[i]
        t = ax[i] + .42 * (y[i] + 2) * np.clip((ax[i] - .3) / .4, 0, 1)
        bordo = .29 + .10 * np.sin((s - .6) * 3.1 + (.5 if v < 0 else 2.0)) + .035 * onda(s, t * .3, seme, .55)
        d = t - bordo + .030 * onda(s, t, seme + 1, .45)
        d = np.minimum(d, -y[i] - .74 + .05 * onda(t, s, seme + 2, .30))  # si ferma prima della porta
        c = q.C[i]
        corrente(c, d, colori, seme)
        f = Foglio(x[i], y[i], c)
        g = np.random.default_rng(seme)
        for k in range(34 if v < 0 else 16):  # schizzi e scintille verso il centro
            a, b = v * g.uniform(.05, .34), g.uniform(-1.95, -.85)
            f.goccia(a, b, g.choice([.005, .008, .012, .020]) if v < 0 else g.choice([.004, .006, .009]), colori[g.integers(3)])
        f.rimetti(q.C, i)
    presa_netta(q)
    alto_ = (z > .55) & (y < -.7)
    q.scrivi(INCHIOSTRO, 'su_dav', parola('75'), (0, -1.150), .120, solo=alto_)
    strisce3(q, 'su_dav', (0, -1.275), .040, colori=(ACQUA[1], FUOCO[1], FOGLIE[1]), solo=alto_)
    q.scrivi(INCHIOSTRO, 'su_dav', parola('BINOTTO'), (0, -1.960), .066, .36, solo=(z > .55) & (y < -1.89))
    # --- tetto e coda: rampicanti
    tetto = (z > .90) & (y > -.45) & (y < 1.62)
    for zona, giri in ((tetto, [([(v * .40, -.30), (v * .50, .05), (v * .36, .45), (v * .46, .85), (v * .33, 1.20), (v * .38, 1.50)], 11 + v) for v in (-1, 1)]),
                       ((z > .60) & (y > 1.55) & (y < 2.06) & (ax < .80), [([(v * .66, 1.58), (v * .56, 1.68), (v * .62, 1.80), (v * .54, 1.90)], 21 + v) for v in (-1, 1)])):
        i = np.flatnonzero(zona)
        if len(i):
            f = Foglio(x[i], y[i], q.C[i])
            for G, seme in giri:
                f.tralcio(G, seme, .062, .145)
            f.rimetti(q.C, i)
    q.scrivi(INCHIOSTRO, 'su_die', parola('75', .13, .2), (0, -.42), .28, solo=tetto)
    q.scrivi(INCHIOSTRO, 'su_die', parola('BINOTTOLAND', .12), (0, -.200), .042, .50, solo=tetto)
    q.scrivi(INCHIOSTRO, 'su_die', parola('BINOTTO'), (0, -1.705), .075, .50, solo=(z > .70) & (y > 1.55))
    # --- fiancate
    c0 = bpy.data.objects['gtn_ruota_ps'].matrix_world.translation
    for come, v in (('sin', 1), ('des', -1)):
        i = np.flatnonzero((x * v > .55) & (y > -.98) & (z > .05))
        if not len(i):
            continue
        a, b, c = y[i], pelle_z[i], q.C[i]
        # terra: colline a strati sotto le porte
        cima = .300 + .045 * np.sin(a * 6.5 + v) + .022 * onda(a, a * 0, 31, .35)
        terra = (a < 1.0) & (z[i] < .5)
        cc = c[terra]
        corrente(cc, (cima - b + .016 * onda(a, b * 2.5, 33, .40))[terra], TERRA, 34, .026)
        c[terra] = cc
        # intorno alla ruota dietro: acqua a sinistra, fuoco a destra
        w = np.arctan2(b - c0[2], a - c0[1])
        raggio = np.hypot(b - c0[2], a - c0[1])
        colori, seme = (ACQUA, 41) if v > 0 else (FUOCO, 47)
        fuori = .570 + .16 * np.clip((a - 1.15) / .8, 0, 1) + .045 * np.sin(w * 5 + v)
        d = fuori - raggio + .030 * onda(a, b, seme, .40)
        ruota = (a > .45) & (d > -.06)
        cc = c[ruota]
        corrente(cc, d[ruota], colori, seme, .044)
        c[ruota] = cc
        f = Foglio(a, b, c)
        g = np.random.default_rng(seme)
        for e in np.arange(172, 18, -19):  # creste o lingue sul bordo esterno, piegate all'indietro
            k = math.radians(e)
            R = .555 + .16 * np.clip((c0[1] + .57 * math.cos(k) - 1.15) / .8, 0, 1)
            pa, pb = c0[1] + R * math.cos(k), c0[2] + R * math.sin(k)
            if v > 0:
                f.cresta(pa, pb, e - 55, g.uniform(.20, .28), -1)
            else:
                f.lingua(pa, pb, e * .45 + 8, g.uniform(.17, .27), g.choice([-1, 1]))
        for k in range(26):
            e, R = math.radians(g.uniform(95, 178)), g.uniform(.66, .86)
            f.goccia(c0[1] + R * math.cos(e), c0[2] + R * math.sin(e), g.choice([.004, .007, .011, .016]) * (1 if v > 0 else .6), colori[g.integers(3)])
        # rampicante sulla porta
        f.tralcio([(.560, .310), (.480, .470), (.300, .520), (.120, .430), (-.060, .420), (-.200, .530), (-.300, .640)], 51 + v, .058, .125)
        f.rimetti(q.C, i)
        lato_ = x * v > .6
        basso = lato_ & (y > -.96) & (y < .98)
        q.tinta(NERO_L, liscio(.200 - z) * basso)
        q.scrivi(BIANCO_L, come, parola('BINOTTOLAND'), (v * .02, .150), .032, solo=basso)
        q.scrivi(INCHIOSTRO, come, parola('BINOTTO'), (v * .080, .735), .072, .62, solo=lato_ & (y > -.72) & (y < .53))
    for come, v in (('sin', 1), ('des', -1)):  # fondo chiaro sotto l'adesivo davanti
        q.dipingi(CARTA, come, rett(.165, .036, .003), dove=(v * -1.835, .414), solo=(x * v > .6) & (y < -1.60))
    comuni(q, '75', (.930, .270, .110), INCHIOSTRO, vetro=(BIANCO_L, INCHIOSTRO), presa=False)
    return q.C


def elementi_ala(P, vista):
    return ala_e_specchi(P, vista, None, NERO_L, FUOCO[1], BIANCO_L, BIANCO_L, sopra=True)


# ------------------------------------------------------------------ LIVREA 11, «pennellate», numero 38
# Tutta dipinta: vortice crema sul cofano, verde, azzurro e lilla sul muso, arancio e rosa che girano sulle porte, rosso sul tetto.
P_CREMA = [(.960, .910, .720), (.880, .770, .470), (.985, .960, .860), (.700, .740, .480), (.930, .840, .580), (.790, .620, .340)]
P_MUSO = [(.560, .440, .720), (.730, .660, .860), (.330, .620, .880), (.110, .480, .800), (.160, .620, .620), (.180, .520, .200), (.480, .700, .180), (.740, .820, .300)]
P_PORTA = [(.990, .860, .300), (.980, .600, .120), (.900, .160, .110), (.960, .400, .090), (.990, .700, .260), (.930, .230, .200), (.950, .360, .460), (.960, .560, .700), (.800, .300, .640), (.500, .260, .680), (.240, .420, .800), (.200, .680, .760)]
P_TETTO = [(.960, .480, .160), (.910, .200, .140), (.800, .080, .180), (.880, .160, .360), (.640, .120, .420), (.400, .180, .580), (.200, .360, .740)]


def grana(u, v, seme):  # rumore morbido tra 0 e 1 su una griglia di lato 1
    T = np.random.default_rng(seme).random((256, 256)).astype(np.float32)
    i, j = np.floor(u).astype(np.int64), np.floor(v).astype(np.int64)
    f, g = (u - i).astype(np.float32), (v - j).astype(np.float32)
    f, g = f * f * (3 - 2 * f), g * g * (3 - 2 * g)
    i, j, i1, j1 = i & 255, j & 255, (i + 1) & 255, (j + 1) & 255
    return (T[i, j] * (1 - f) + T[i1, j] * f) * (1 - g) + (T[i, j1] * (1 - f) + T[i1, j1] * f) * g


def sfuma(colori, k):  # colore tra uno e il successivo della lista
    A = np.array(colori, np.float32)
    k = np.clip(k, 0, len(A) - 1.001)
    i = k.astype(int)
    f = (k - i)[:, None].astype(np.float32)
    return A[i] * (1 - f) + A[i + 1] * f


def pennello(t, s, k, colori, seme, largo=.034, lungo=.30, salto=1.6):  # t: di traverso alla pennellata, s: lungo; k: posto nella lista dei colori
    T = np.random.default_rng(seme).random((4, 256, 256)).astype(np.float32)
    C = None
    for giro, (w, l, copre) in enumerate(((largo * 1.5, lungo * 1.3, 1), (largo, lungo, .62), (largo * .55, lungo * .8, .38))):
        u = t / w + 7.3 * giro + .25 * (grana(t / .05, s / .16, seme + 9) - .5)
        i = np.floor(u).astype(np.int64)
        v = s / l + T[0, i & 255, giro] * 9
        j = np.floor(v).astype(np.int64)
        a, b = T[1, i & 255, (j + 40 * giro) & 255], T[2, i & 255, (j + 40 * giro) & 255]
        fu, fv = u - i, v - j
        setole = grana(t / .0034, s / .10, seme + 20 + giro)  # peli del pennello
        c = sfuma(colori, k + (a - .5) * 2 * salto)
        luce = 1 + .30 * (setole - .5) + .16 * (b - .5) - .22 * np.clip((abs(fu - .5) - .38) / .12, 0, 1)
        c = c * luce[:, None] + .10 * np.clip(setole - .72, 0, 1)[:, None]
        if C is None:
            C = c
        else:  # la pennellata sopra si consuma verso la fine e ai lati
            pieno = np.minimum(np.clip(fv / .06, 0, 1), 1.25 - fv) - .55 * np.clip((fv - .45) / .5, 0, 1)
            m = np.clip((pieno - setole * .75) * 5, 0, 1) * np.clip((.5 - abs(fu - .5)) / .07, 0, 1) * (b < copre)
            C = C + (c - C) * m[:, None].astype(np.float32)
    return np.clip(C, 0, 1).astype(np.float32)


def pennellate_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    ax, pelle_z = abs(x), q.alza()
    q.C[:] = P_TETTO[2]
    mosso = onda(y, pelle_z + ax * .5, 61, .60)

    def stendi_(zona, t, s_, k, colori, seme, **o):
        i = np.flatnonzero(zona)
        if len(i):
            q.C[i] = pennello(t[i], s_[i], k[i], colori, seme, **o)

    def vortice(zona, a, b, passo, t0, minimo, k, colori, seme, **o):  # a spirale; dove il giro si chiude le due meta' si fondono
        i = np.flatnonzero(zona)
        if not len(i):
            return
        a, b, t0 = a[i], b[i], t0[i]
        g = np.arctan2(b, a)
        R = np.maximum(np.hypot(a, b), minimo)
        due = []
        for h in (g, np.where(g < 0, g + 2 * np.pi, g)):
            t = t0 - passo * h
            due.append(pennello(t, h * R, k(t, i), colori, seme, **o))
        m = np.where(g < 0, np.clip((-g - np.pi / 2) / .5 + .5 + 1.2 * (grana(t0 / .012, g * R / .10, seme + 40) - .5), 0, 1), 0)[:, None].astype(np.float32)
        q.C[i] = due[0] * (1 - m) + due[1] * m

    # tetto e coda: pennellate lunghe da davanti a dietro
    alto = (z > .62) & (y > -.62)
    stendi_(alto, x + .10 * np.sin(y * 2.6) + .03 * mosso, y, .6 + (y + .45) / 2.75 * 5.2 + .5 * mosso, P_TETTO, 71, lungo=.42)
    # fiancate: un vortice sulla porta, che si apre verso la coda
    ca, cb = .13, .470
    fianco = (ax > .60) & (y > -1.02) & (pelle_z < 1.00 + .05 * mosso)
    a, b = y - ca, pelle_z - cb
    raggio = np.hypot(a, b * 1.15)
    lato = 1.6 * np.clip((a - .45) / 1.2, 0, 1) * np.clip((raggio - .10) / .5, 0, 1) - .8 * np.clip((-a - .35) / .5, 0, 1)
    vortice(fianco, a, b, .030, raggio + .035 * mosso, .06, lambda t, i: t / .185 + lato[i], P_PORTA, 73)
    # dietro: gli stessi colori della coda, di traverso
    dietro = (y > 1.95) & (ax < .86) & (z < .72)
    stendi_(dietro, z + .10 * np.sin(x * 4) + .02 * mosso, x, 11 - (z - .3) / .4 * 4 - 2.2 * ax + .5 * mosso, P_PORTA, 75, lungo=.36)
    # muso: lilla in basso, azzurro, verde sopra
    muso = (y < -.98) & ~((ax < .2) & (z > .8))
    salita = np.minimum(z + .10 * np.sin(y * 3 + 1.2 * ax) + .05 * mosso, .86)
    stendi_(muso, z * 1.1 + .45 * ax - .22 * y + .03 * mosso, y * .9 + x * .5, (salita - .22) / .56 * 6.6, P_MUSO, 77)
    # cofano: vortice crema che parte dal faro sinistro e si allarga fino al parabrezza
    w = np.interp(y, [-2.34, -2.12, -1.86, -1.50, -.80], [.26, .33, .42, .53, .62])
    cofano = (y < -.62) & (z > .42) & (ax < w + .05 * np.sin(y * 7 + 2 * np.sign(x)) + .03 * mosso)
    a, b = x - .30, y + 1.92
    vortice(cofano, a, b, .085, np.hypot(a, b) + .030 * onda(x, y, 63, .45), .08, lambda t, i: 2.4 + 2.3 * np.sin(t * 13), P_CREMA, 79, largo=.030, lungo=.36, salto=1.2)
    presa_netta(q)
    # scritte
    tetto = (z > .90) & (y > -.45) & (y < 1.62)
    alto_ = (z > .55) & (y < -.7)
    q.scrivi(NERO_L, 'su_dav', parola('38'), (0, -1.150), .120, solo=alto_)
    strisce3(q, 'su_dav', (0, -1.275), .040, colori=(P_PORTA[2], P_MUSO[3], P_MUSO[5]), solo=alto_)
    q.scrivi(NERO_L, 'su_dav', parola('BINOTTO'), (0, -1.960), .080, .42, solo=(z > .55) & (y < -1.89))
    q.scrivi(BIANCO_L, 'su_die', parola('38', .13, .2), (0, -.42), .34, solo=tetto)
    q.scrivi(BIANCO_L, 'su_die', parola('BINOTTOLAND', .12), (0, -.165), .048, .58, solo=tetto)
    q.scrivi(BIANCO_L, 'su_die', parola('BINOTTO'), (0, -1.705), .080, .62, solo=(z > .70) & (y > 1.55))
    for come, v in (('sin', 1), ('des', -1)):
        lato_ = x * v > .6
        basso = lato_ & (y > -.96) & (y < .98)
        q.tinta(NERO_L, liscio(.205 - z) * basso)
        q.scrivi(BIANCO_L, come, parola('BINOTTOLAND'), (v * .02, .152), .032, solo=basso)
        q.scrivi(BIANCO_L, come, parola('BINOTTO'), (v * .080, .725), .082, .70, solo=lato_ & (y > -.72) & (y < .53))
    comuni(q, '38', P_TETTO[2], BIANCO_L, presa=False)
    return q.C


def pennellate_ala(P, vista):
    return ala_e_specchi(P, vista, None, NERO_L, P_MUSO[4], BIANCO_L, BIANCO_L, sopra=True)


# ------------------------------------------------------------------ LIVREA 12, «seb», numero 5
# Nera con schegge rosse, lama rossa sulle fiancate e bandiera tedesca: striscia su cofano, tetto, porte e coda, col 5 in un cerchio bianco.
NERO_G, ROSSO_G, ROSSO_GS = (.026, .027, .032), (.830, .030, .045), (.420, .012, .028)
BANDIERA = [(.012, .012, .014), (.870, .020, .030), (.995, .790, .030)]


def schegge(a, b, passo, seme):  # pezzi irregolari a spigoli: due numeri a caso per pezzo e distanza dal bordo in metri
    T = np.random.default_rng(seme).random((4, 64, 64)).astype(np.float32)
    u, v = (a / passo).astype(np.float32), (b / passo).astype(np.float32)
    i, j = np.floor(u).astype(np.int64), np.floor(v).astype(np.int64)
    d1, d2 = np.full(len(u), 9, np.float32), np.full(len(u), 9, np.float32)
    n1, n2 = np.zeros(len(u), np.float32), np.zeros(len(u), np.float32)
    for di in (-1, 0, 1):
        for dj in (-1, 0, 1):
            p, q = (i + di) & 63, (j + dj) & 63
            d = np.hypot(u - i - di - T[0, p, q], v - j - dj - T[1, p, q])
            primo = d < d1
            d2 = np.where(primo, d1, np.minimum(d2, d))
            n1, n2, d1 = np.where(primo, T[2, p, q], n1), np.where(primo, T[3, p, q], n2), np.where(primo, d, d1)
    return n1, n2, (d2 - d1) * passo / 2


def tondo(f, numero, x, y, r, striscia=None, pende=.20):  # cerchio bianco col numero bordato di nero e il filo della bandiera in cima
    if striscia:  # tre fasce dritte che passano dietro al cerchio: (giu', su, quanto pendono)
        giu, su, p = striscia
        w = r * .40
        F = lambda a, b: lati([(x + a + (giu - y) * p, giu), (x + b + (giu - y) * p, giu), (x + b + (su - y) * p, su), (x + a + (su - y) * p, su)])
        f.pieno((.78, .78, .80), F(-r * 1.38 - .006, -r * 1.38 + 3 * w + .006))
        for j in range(3):
            f.pieno(BANDIERA[j], F(-r * 1.38 + j * w, -r * 1.38 + (j + 1) * w))
    f.pieno(BIANCO_L, lati(cerchio(x, y, r * 1.05, 120)))
    f.pieno(BANDIERA[0], lati(cerchio(x, y, r, 120)))
    f.pieno(BIANCO_L, lati(cerchio(x, y, r * .945, 120)))
    E, l = parola(numero, .11, pende)
    h = r * 1.12
    G = lambda A: (np.asarray(A, float) - (l / 2, .5)) * h + (x, y)
    cima = E.reshape(-1, 2)
    cima = cima[cima[:, 1] > .995][:, 0]
    a, b = cima.min(), cima.max()
    f.pieno(BIANCO_L, G(E))
    for j, (su, giu) in ((1, (1, .925)), (2, (.925, .870))):
        f.pieno(BANDIERA[j], lati(G([(a - (1 - su) * pende, su), (b - (1 - su) * pende, su), (b - (1 - giu) * pende, giu), (a - (1 - giu) * pende, giu)])))
    filo = r * .082
    for A, B in G(E):  # bordo nero, tratto per tratto
        d = B - A
        g = np.linalg.norm(d)
        if g > 1e-6:
            n = np.array((-d[1], d[0])) / g * filo / 2
            f.pieno(BANDIERA[0], lati([A + n, B + n, B - n, A - n]))
            f.pieno(BANDIERA[0], lati(cerchio(*A, filo / 2, 16)))


def seb_corpo(P):
    q = Lavagna(P)
    x, y, z = q.x, q.y, q.z
    ax, pelle_z = abs(x), q.alza()
    q.C[:] = NERO_G
    c0 = bpy.data.objects['gtn_ruota_ps'].matrix_world.translation

    def spacca(zona, a, b, forza, passo, seme):  # schegge nere quasi invisibili, rosse dove forza cresce (0..1)
        i = np.flatnonzero(zona)
        if not len(i):
            return
        n1, n2, d = schegge(a[i] + .35 * b[i], b[i] * 1.5 - .3 * a[i], passo, seme)
        f = forza[i]
        nero = np.array(NERO_G, np.float32) * (1 + 1.5 * n2)[:, None]
        rosso = np.array(ROSSO_GS, np.float32) + (np.array(ROSSO_G, np.float32) - np.array(ROSSO_GS, np.float32)) * n2[:, None]
        m = (n1 < f)[:, None]
        c = np.where(m, rosso, nero)
        q.C[i] = c * (1 - liscio(.0016 - d) * np.where(m[:, 0], .75, .35))[:, None]

    # fiancate: schegge attorno alla ruota dietro, che si perdono verso la porta
    fianco = (ax > .60) & (y > -1.02) & (pelle_z < 1.02)
    raggio = np.hypot(y - c0[1], pelle_z - c0[2])
    spacca(fianco, y, pelle_z, np.clip(1.15 - (raggio - .40) / np.where(y > c0[1], .60, .48), 0, 1) ** 1.3 * np.clip((1.02 - pelle_z) / .12, 0, 1), .085, 81)
    # muso: schegge rosse dal basso, ai lati
    muso = (y < -1.0) & ((ax > .42) | (z < .50))
    spacca(muso, x, y * .8 - z, np.clip((.50 - z) / .30, 0, 1) * np.clip((ax - .30) / .30, 0, 1), .080, 83)
    # cofano: filo rosso a destra dell'auto, striscia con la bandiera a sinistra; lo stesso sulla coda
    zone = (((y < -.62) & (z > .30), np.interp(y, [-2.34, -2.10, -1.86, -1.50, -.80], [.17, .22, .31, .42, .50])),
            ((z > .55) & (y > 1.55), np.interp(y, [1.55, 2.3], [.33, .29])))
    for dove, w in zone:
        k = x - w  # striscia: nero, rosso, oro, con un filo chiaro intorno
        q.tinta((.78, .78, .80), liscio(.0665 - abs(k - .054)) * dove)
        for j in range(3):
            q.tinta(BANDIERA[j], liscio(.018 - abs(k - .054 - (1 - j) * .036)) * dove)
        for da, largo in ((.010, .020), (.034, .006)):
            q.tinta(ROSSO_G, liscio(largo / 2 - abs(-x - w - da)) * dove)
    presa_netta(q)
    alto_, tetto = (z > .55) & (y < -.7), (z > .90) & (y > -.45) & (y < 1.62)
    for zona, v, dove, r, striscia in ((alto_, 1, (0, -1.140), .128, None), (tetto, -1, (.050, -.520), .215, (-1.70, .45, 0))):
        i = np.flatnonzero(zona)
        if len(i):
            f = Foglio(x[i] * v, y[i] * v, q.C[i])
            tondo(f, '5', *dove, r, striscia)
            f.rimetti(q.C, i)
    q.scrivi(BIANCO_L, 'su_dav', parola('BINOTTO'), (0, -1.960), .080, .42, solo=(z > .55) & (y < -1.89))
    for v in (-1, 1):
        q.scrivi(BIANCO_L, 'dav', parola('BINOTTO'), (v * .605, .402), .042, .26, solo=y < -1.9)
    q.scrivi(BIANCO_L, 'su_die', parola('BINOTTOLAND', .12), (.215, -.200), .034, .33, solo=tetto)
    q.scrivi(BIANCO_L, 'su_die', parola('BINOTTO'), (0, -1.705), .080, .52, solo=(z > .70) & (y > 1.55))
    # fiancate
    for come, v in (('sin', 1), ('des', -1)):
        lato_ = x * v > .6
        pelle = 'fianco_s' if v > 0 else 'fianco_d'
        dopo = lato_ & (y > -.98)
        lama = lati([(-1.00, .285), (.50, .325), (.80, .400), (.62, .262), (-1.00, .262)])
        q.dipingi(ROSSO_G, pelle, lama, solo=dopo)
        q.dipingi(ROSSO_GS, pelle, lati([(-1.00, .262), (.62, .262), (.70, .322), (-.10, .272)]), solo=dopo)
        q.dipingi(BIANCO_L, pelle, linea([(-1.00, .297), (.50, .338), (.62, .368)], .004), solo=dopo)
        basso = lato_ & (y > -.96) & (y < .98)
        q.tinta(NERO_L, liscio(.200 - z) * basso)
        q.scrivi(BIANCO_L, come, parola('BINOTTOLAND'), (v * .02, .150), .032, solo=basso)
        q.scrivi(BIANCO_L, come, parola('BINOTTO'), (v * -.475, .600), .070, .48, solo=lato_ & (y > -.95) & (y < .53))
        i = np.flatnonzero(lato_ & (y > -.34) & (y < .50) & (z > .2005) & (z < .86))
        if len(i):  # sulla porta: cerchio col numero e bandiera che scende in diagonale
            f = Foglio(y[i] * v, z[i], q.C[i])
            tondo(f, '5', v * .100 + .040, .510, .190, (.18, .90, .20))
            f.rimetti(q.C, i)
    comuni(q, '5', ROSSO_G, BIANCO_L, presa=False, tabella=False)
    return q.C


def seb_ala(P, vista):
    return ala_e_specchi(P, vista, None, ROSSO_G, ROSSO_G, BIANCO_L, BIANCO_L, sopra=True)


LIVREE = {
    'menta': {
        'titolo': 'Menta, dalla vincitrice della 24 Ore di Spa 2026',
        'corpo': menta_corpo, 'pezzi': menta_ala,
        # pezzi in tinta: (colore, ruvido, metallo); None = fibra di carbonio
        'tinte': {'gtn_col_pannello': None, 'gtn_col_lamelle': ((.020, .020, .022), .45, 0), 'gtn_col_spoiler': ((.020, .020, .022), .5, 0),
                  'gtn_col_attacchi': ((.030, .031, .034), .35, .5), 'gtn_cerchio': ((.022, .022, .025), .28, .6),
                  'gtn_int_gabbia': ((.80, .82, .82), .32, 0), 'gtn_int_vernice': ((.36, .375, .39), .38, .45), 'gtn_faro_lente': ((.86, .93, 1.0), .08, 0)},
    },
    'azzurra': {
        'titolo': 'Azzurra, numero 93',
        'corpo': azzurra_corpo, 'pezzi': azzurra_ala,
        'tinte': {'gtn_col_pannello': None, 'gtn_col_lamelle': ((.020, .020, .022), .45, 0), 'gtn_col_spoiler': ((.020, .020, .022), .5, 0),
                  'gtn_col_attacchi': ((.030, .031, .034), .35, .5), 'gtn_cerchio': ((.022, .022, .025), .28, .6),
                  'gtn_int_gabbia': ((.80, .82, .82), .32, 0), 'gtn_int_vernice': ((.36, .375, .39), .38, .45), 'gtn_faro_lente': ((.10, .52, 1.0), .08, 0)},
    },
    'binottodames': {
        'titolo': 'Binottodames, numero 85',
        'corpo': dames_corpo, 'pezzi': dames_ala,
        'tinte': {'gtn_col_pannello': None, 'gtn_col_lamelle': ((.020, .020, .022), .45, 0), 'gtn_col_spoiler': ((.020, .020, .022), .5, 0),
                  'gtn_col_attacchi': ((.030, .031, .034), .35, .5), 'gtn_cerchio': ((.022, .022, .025), .28, .6),
                  'gtn_int_gabbia': ((.80, .82, .82), .32, 0), 'gtn_int_vernice': ((.36, .375, .39), .38, .45), 'gtn_faro_lente': ((1.0, .12, .60), .08, 0)},
    },
    'argento': {
        'titolo': 'Argento, numero 91',
        'corpo': argento_corpo, 'pezzi': argento_ala,
        'tinte': {'gtn_col_pannello': None, 'gtn_col_lamelle': ((.020, .020, .022), .45, 0), 'gtn_col_spoiler': ((.020, .020, .022), .5, 0),
                  'gtn_col_attacchi': ((.030, .031, .034), .35, .5), 'gtn_cerchio': ((.022, .022, .025), .28, .6),
                  'gtn_int_gabbia': ((.80, .82, .82), .32, 0), 'gtn_int_vernice': ((.36, .375, .39), .38, .45), 'gtn_faro_lente': ((.86, .93, 1.0), .08, 0)},
    },
    'nera': {
        'titolo': 'Nera, numero 39',
        'corpo': nera_corpo, 'pezzi': nera_ala,
        'tinte': {'gtn_col_pannello': None, 'gtn_col_lamelle': ((.020, .020, .022), .45, 0), 'gtn_col_spoiler': ((.020, .020, .022), .5, 0),
                  'gtn_col_attacchi': ((.030, .031, .034), .35, .5), 'gtn_cerchio': ((.022, .022, .025), .28, .6),
                  'gtn_int_gabbia': ((.80, .82, .82), .32, 0), 'gtn_int_vernice': ((.36, .375, .39), .38, .45), 'gtn_faro_lente': ((1.0, .72, .20), .08, 0)},
    },
    'arancio': {
        'titolo': 'Arancio, numero 11',
        'corpo': arancio_corpo, 'pezzi': arancio_ala,
        'tinte': {'gtn_col_pannello': None, 'gtn_col_lamelle': ((.020, .020, .022), .45, 0), 'gtn_col_spoiler': ((.020, .020, .022), .5, 0),
                  'gtn_col_attacchi': ((.030, .031, .034), .35, .5), 'gtn_cerchio': ((.800, .805, .815), .28, .2),
                  'gtn_int_gabbia': ((.80, .82, .82), .32, 0), 'gtn_int_vernice': ((.36, .375, .39), .38, .45), 'gtn_faro_lente': ((1.0, .62, .05), .08, 0)},
    },
    'gialla': {
        'titolo': 'Gialla, numero 16',
        'corpo': gialla_corpo, 'pezzi': gialla_ala,
        'tinte': {'gtn_col_pannello': None, 'gtn_col_lamelle': ((.020, .020, .022), .45, 0), 'gtn_col_spoiler': ((.020, .020, .022), .5, 0),
                  'gtn_col_attacchi': ((.030, .031, .034), .35, .5), 'gtn_cerchio': ((.022, .022, .025), .28, .6),
                  'gtn_int_gabbia': ((.80, .82, .82), .32, 0), 'gtn_int_vernice': ((.36, .375, .39), .38, .45), 'gtn_faro_lente': ((.80, .45, 1.0), .08, 0)},
    },
    'viola': {
        'titolo': 'Viola, numero 57',
        'corpo': viola_corpo, 'pezzi': viola_ala,
        'tinte': {'gtn_col_pannello': None, 'gtn_col_lamelle': ((.020, .020, .022), .45, 0), 'gtn_col_spoiler': ((.020, .020, .022), .5, 0),
                  'gtn_col_attacchi': ((.030, .031, .034), .35, .5), 'gtn_cerchio': ((.022, .022, .025), .28, .6),
                  'gtn_int_gabbia': ((.80, .82, .82), .32, 0), 'gtn_int_vernice': ((.36, .375, .39), .38, .45), 'gtn_faro_lente': ((.86, .93, 1.0), .08, 0)},
    },
    'rossa': {
        'titolo': 'Rossa col drago, numero 25',
        'corpo': rossa_corpo, 'pezzi': rossa_ala,
        'tinte': {'gtn_col_pannello': None, 'gtn_col_lamelle': ((.020, .020, .022), .45, 0), 'gtn_col_spoiler': ((.020, .020, .022), .5, 0),
                  'gtn_col_attacchi': ((.030, .031, .034), .35, .5), 'gtn_cerchio': ((.022, .022, .025), .28, .6),
                  'gtn_int_gabbia': ((.80, .82, .82), .32, 0), 'gtn_int_vernice': ((.36, .375, .39), .38, .45), 'gtn_faro_lente': ((1.0, .78, .35), .08, 0)},
    },
    'elementi': {
        'titolo': 'Quattro elementi, numero 75',
        'corpo': elementi_corpo, 'pezzi': elementi_ala,
        'tinte': {'gtn_col_pannello': None, 'gtn_col_lamelle': ((.020, .020, .022), .45, 0), 'gtn_col_spoiler': ((.020, .020, .022), .5, 0),
                  'gtn_col_attacchi': ((.030, .031, .034), .35, .5), 'gtn_cerchio': ((.022, .022, .025), .28, .6),
                  'gtn_int_gabbia': ((.80, .82, .82), .32, 0), 'gtn_int_vernice': ((.36, .375, .39), .38, .45), 'gtn_faro_lente': ((1.0, .84, .12), .08, 0)},
    },
    'pennellate': {
        'titolo': 'Pennellate, numero 38',
        'corpo': pennellate_corpo, 'pezzi': pennellate_ala,
        'tinte': {'gtn_col_pannello': None, 'gtn_col_lamelle': ((.020, .020, .022), .45, 0), 'gtn_col_spoiler': ((.020, .020, .022), .5, 0),
                  'gtn_col_attacchi': ((.030, .031, .034), .35, .5), 'gtn_cerchio': ((.022, .022, .025), .28, .6),
                  'gtn_int_gabbia': ((.80, .82, .82), .32, 0), 'gtn_int_vernice': ((.36, .375, .39), .38, .45), 'gtn_faro_lente': ((.86, .93, 1.0), .08, 0)},
    },
    'seb': {
        'titolo': 'Seb, numero 5',
        'corpo': seb_corpo, 'pezzi': seb_ala,
        'tinte': {'gtn_col_pannello': None, 'gtn_col_lamelle': ((.020, .020, .022), .45, 0), 'gtn_col_spoiler': ((.020, .020, .022), .5, 0),
                  'gtn_col_attacchi': ((.030, .031, .034), .35, .5), 'gtn_cerchio': ((.022, .022, .025), .28, .6),
                  'gtn_int_gabbia': ((.80, .82, .82), .32, 0), 'gtn_int_vernice': ((.36, .375, .39), .38, .45), 'gtn_faro_lente': ((1.0, .22, .18), .08, 0)},
    },
}


# ogni livrea ha due auto, con due numeri (il proprietario, 2 gennaio 2027): quello scritto nel disegno e quello della seconda auto.
# La seconda nel gioco si chiama NOME-NUMERO; la fa gt_livree_gioco.py, il disegno grande non resta in textures/.
NUMERI = {
    'menta': ('46', '47'), 'azzurra': ('93', '94'), 'binottodames': ('85', '86'), 'argento': ('91', '92'), 'nera': ('39', '41'), 'arancio': ('11', '14'),
    'gialla': ('16', '18'), 'viola': ('57', '58'), 'rossa': ('25', '26'), 'elementi': ('75', '76'), 'pennellate': ('38', '37'), 'seb': ('5', '6'),
}


GARE = os.path.join(os.path.dirname(bpy.data.filepath), 'gt_livree_gare.py')  # le livree delle gare vere: aggiunge le sue a LIVREE e NUMERI
exec(compile(open(GARE, encoding='utf-8').read(), GARE, 'exec'), globals())


# ------------------------------------------------------------------ preparare l'auto: pezzi interi, coordinate, materiali per la livrea
VERNICIATI = 'gtn_livrea'


def pezzo_intero(ob):  # lo specchio diventa vero: serve per avere due lati diversi
    if not any(m.type == 'MIRROR' for m in ob.modifiers):
        return
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()), preserve_all_data_layers=True, depsgraph=bpy.context.evaluated_depsgraph_get())
    vecchia, nome = ob.data, ob.data.name
    ob.modifiers.clear()
    ob.data = me
    if vecchia.users == 0:
        bpy.data.meshes.remove(vecchia)
    me.name = nome


def cambia_materiale(ob, da, a):
    for s in ob.material_slots:
        if s.material and s.material.name == da:
            s.material = a


def leggi(ob):
    me = ob.data
    nl, nf = len(me.loops), len(me.polygons)
    co, vi, no, lt, ls, mi, ce = np.empty(len(me.vertices) * 3), np.empty(nl, int), np.empty(nf * 3), np.empty(nf, int), np.empty(nf, int), np.empty(nf, int), np.empty(nf * 3)
    me.vertices.foreach_get('co', co)
    me.loops.foreach_get('vertex_index', vi)
    for campo, dove in (('normal', no), ('loop_total', lt), ('loop_start', ls), ('material_index', mi), ('center', ce)):
        me.polygons.foreach_get(campo, dove)
    M = np.array(ob.matrix_world)
    gira = lambda V: V.reshape(-1, 3) @ M[:3, :3].T
    fa = np.empty(nl, int)
    fa[np.concatenate([np.arange(a, a + b) for a, b in zip(ls, lt)])] = np.repeat(np.arange(nf), lt)
    return gira(co) + M[:3, 3], vi, gira(no), mi, gira(ce) + M[:3, 3], fa


def strato_uv(me):
    return me.uv_layers[0] if me.uv_layers else me.uv_layers.new(name='trama')


GRIGLIA_M = .004
FONDI = {}


def fondale(vista, oggetti, mats):  # per ogni riquadro: quanto e' lontana la pelle, su una griglia di 4 mm
    asse, verso, ua, va, u0, v0, lu, lv = VISTE[vista][:8]
    V, F, n = [], [], 0
    for ob in oggetti:
        me = ob.data
        co, vi, no, mi, ce, fa = leggi(ob)
        buoni = {i for i, m in enumerate(me.materials) if m and m.name in mats}
        V.append(co)
        F += [[k + n for k in p.vertices] for p in me.polygons if p.material_index in buoni]
        n += len(co)
    bv = BVHTree.FromPolygons(np.concatenate(V).tolist(), F)
    nu, nv = int(lu / GRIGLIA_M) + 1, int(lv / GRIGLIA_M) + 1
    D = np.full((nv, nu), np.nan)
    d = Vector((0, 0, 0))
    d[asse] = -verso
    o = Vector((0, 0, 0))
    o[asse] = 6 * verso
    if vista in ('par_si', 'par_di'):  # le facce interne delle paratie si guardano dal centro
        o[asse] = 0
        d[asse] = 1 if vista == 'par_si' else -1
    for j in range(nv):
        o[va] = v0 + j * GRIGLIA_M
        for i in range(nu):
            o[ua] = u0 + i * GRIGLIA_M
            c = bv.ray_cast(o, d)[0]
            if c is not None:
                D[j, i] = c[asse]
    # i vuoti prendono il valore piu' vicino
    vuoto = np.isnan(D)
    for _ in range(max(D.shape)):
        if not vuoto.any():
            break
        S, N = np.zeros_like(D), np.zeros_like(D)
        Z = np.where(vuoto, 0, D)
        for k, ax in ((1, 0), (-1, 0), (1, 1), (-1, 1)):
            S += np.roll(Z, k, ax) * ~np.roll(vuoto, k, ax)
            N += ~np.roll(vuoto, k, ax)
        nuovi = vuoto & (N > 0)
        if not nuovi.any():
            D[vuoto] = 0
            break
        D[nuovi] = S[nuovi] / N[nuovi]
        vuoto = vuoto & ~nuovi
    return D


def leggi_fondo(D, u, v):  # valore tra i punti della griglia
    a, b = np.clip(u / GRIGLIA_M, 0, D.shape[1] - 1.001), np.clip(v / GRIGLIA_M, 0, D.shape[0] - 1.001)
    i, j = a.astype(int), b.astype(int)
    a, b = a - i, b - j
    return (D[j, i] * (1 - a) + D[j, i + 1] * a) * (1 - b) + (D[j + 1, i] * (1 - a) + D[j + 1, i + 1] * a) * b


def stendi(ob, viste, mats):  # ogni faccia va sul riquadro da dove si vede meglio
    me = ob.data
    co, vi, no, mi, ce, fa = leggi(ob)
    voti = []
    for n in viste:
        asse, verso, ua, va, u0, v0 = VISTE[n][:6]
        s = -verso if n in ('par_si', 'par_di') else verso
        if n in ('par_si', 'par_di'):
            s = -1 if n == 'par_si' else 1
        voto = no[:, asse] * s
        if n in FONDI:
            voto = voto - np.minimum(abs(leggi_fondo(FONDI[n], ce[:, ua] - u0, ce[:, va] - v0) - ce[:, asse]) * 12, 1.5)
        if n in ('par_se', 'par_si', 'spe_s'):
            voto = np.where(ce[:, 0] > 0, voto + 3, voto - 9)
        if n in ('par_de', 'par_di', 'spe_d'):
            voto = np.where(ce[:, 0] < 0, voto + 3, voto - 9)
        if (n == 'dav') or (n == 'die'):  # davanti e dietro valgono solo per muso e coda
            voto = voto - .6 * (ce[:, 1] * s < (1.85 if n == 'dav' else 1.75))
        voti.append(voto)
    scelta = np.argmax(np.array(voti), 0)
    uv = np.empty(len(vi) * 2, np.float32)
    strato = strato_uv(me)
    strato.data.foreach_get('uv', uv)
    uv = uv.reshape(-1, 2)
    buoni = np.isin(mi, [i for i, m in enumerate(me.materials) if m and m.name in mats])
    P = co[vi]
    for k, n in enumerate(viste):
        ua, va, u0, v0, lu, lv, px, py = VISTE[n][2:]
        t = buoni[fa] & (scelta[fa] == k)
        uv[t, 0] = (px + np.clip(P[t, ua] - u0, .001, lu - .001) * 1400) / 8192
        uv[t, 1] = (py + np.clip(P[t, va] - v0, .001, lv - .001) * 1400) / 8192
    strato.data.foreach_set('uv', uv.ravel())


def fai_gomma():  # scritte gialle sul fianco delle gomme
    n = 2048
    u = (np.arange(n) + .5) / n * .72 - .36
    X, Y = np.meshgrid(u, u)
    R, T = np.hypot(X, Y), np.arctan2(X, Y)  # angolo dall'alto, in senso orario
    A = np.ones((n, n, 3), np.float32) * .165
    for parole, centro in ((parola('BINOTTO', .14), 0), (testo_f('SBINNO CORSA'), 90), (parola('BINOTTO', .14), 180), (testo_f('SBINNO CORSA'), 270)):
        E, l = parole
        alto, raggio = .026, .298
        k = 3000 * alto
        M = maschera(E * k + 3, int(l * k) + 6, int(k) + 7)
        d = (T - math.radians(centro) + np.pi) % (2 * np.pi) - np.pi
        a, b = (d * raggio / alto + l / 2) * k + 3, (R - raggio + alto / 2) / alto * k + 3
        i = (a > 0) & (a < M.shape[1] - 1) & (b > 0) & (b < M.shape[0] - 1)
        m = np.zeros((n, n), np.float32)
        m[i] = M[b[i].astype(int), a[i].astype(int)]
        A += (np.array((.93, .72, .16), np.float32) - A) * m[..., None]
    filo_ = np.clip((.0022 - abs(R - .259)) * n / .72 + .5, 0, 1)
    A += (np.array((.62, .48, .18), np.float32) - A) * filo_[..., None]
    A[:8, :8] = .165
    scrivi_png(os.path.join(CARTELLA, 'gt-gomma.png'), (A * 255 + .5).astype(np.uint8))
    con_disegno(bpy.data.materials['gtn_gomma'], carica('gt-gomma'))
    for sigla in ('as', 'ad', 'ps', 'pd'):
        ob = bpy.data.objects['gtn_ruota_' + sigla]
        v = 1 if sigla[1] == 's' else -1
        co, vi, no, mi, ce, fa = leggi(ob)
        c = np.array(ob.matrix_world.translation)
        fuori = (no[:, 0] * v > .35)[fa]
        P = co[vi] - c
        uv = np.where(fuori[:, None], np.stack([P[:, 1] * v, P[:, 2]], 1) / .72 + .5, 2 / n)
        strato_uv(ob.data).data.foreach_set('uv', uv.astype(np.float32).ravel())


def fai_fondi(corpo):
    grandi = [o for o in corpo if o.name not in ('gtn_maniglie', 'gtn_viti_tetto', 'gtn_passaruota', 'gtn_presa_lato')]
    for n in CORPO:
        FONDI[n] = fondale(n, grandi, (VERNICIATI,))
    for n in ('ala_su', 'ala_giu'):
        FONDI[n] = fondale(n, [bpy.data.objects['gtn_ala']], ('gtn_livrea_carbonio',))


def prepara_livrea():
    livrea_ = tinta(VERNICIATI, (.8, .8, .8), .26)
    lucido = tinta('gtn_livrea_carbonio', (.1, .1, .1), .32)  # ala: stesso disegno, un po' meno lucido
    col = {n: tinta(n, (.02, .02, .022), .4) for n in ('gtn_col_pannello', 'gtn_col_lamelle', 'gtn_col_spoiler', 'gtn_col_attacchi', 'gtn_int_gabbia')}
    ob = bpy.data.objects
    for n, da, a in (('pannello_dietro', 'gtn_rosso', col['gtn_col_pannello']), ('sfogo_lato', 'gtn_rosso', col['gtn_col_lamelle']), ('portabagagli', 'gtn_rosso', col['gtn_col_spoiler']),
                     ('ala_montanti', 'gtn_vernice', col['gtn_col_attacchi']), ('gabbia', 'gtn_int_vernice', col['gtn_int_gabbia']), ('gabbia_lati', 'gtn_int_vernice', col['gtn_int_gabbia']),
                     ('ala', 'gtn_vernice', lucido), ('ala_paratie', 'gtn_rosso', lucido), ('ala_paratie', 'gtn_faro_nero', lucido), ('maniglie', 'gtn_rosso', livrea_)):
        cambia_materiale(ob['gtn_' + n], da, a)
    for o in list(GT.objects):
        cambia_materiale(o, 'gtn_vernice', livrea_)
    # la conca del cofano e il bordo sotto alle porte sono verniciati: la parte in carbonio la decide il disegno
    for n in ('cofano', 'bordo_porte'):
        cambia_materiale(ob['gtn_' + n], 'gtn_carbonio', livrea_)
    corpo = [o for o in GT.objects if o.type == 'MESH' and any(s.material and s.material.name == VERNICIATI for s in o.material_slots) and o.name != 'gtn_specchietti']
    for o in corpo + [ob['gtn_specchietti'], ob['gtn_ala_paratie']]:
        pezzo_intero(o)
    # trama vera su tutta la fibra di carbonio di fuori
    con_disegno(bpy.data.materials['gtn_carbonio'], bpy.data.images['gt-carbonio'])
    bpy.data.materials['gtn_carbonio']['lato_trama'] = .0165
    con_disegno(col['gtn_col_pannello'], bpy.data.images['gt-carbonio'])
    col['gtn_col_pannello']['lato_trama'] = .0165
    for o in GT.objects:
        if o.type == 'MESH' and any(s.material and s.material.name in ('gtn_carbonio', 'gtn_col_pannello') for s in o.material_slots):
            co, vi, no, mi, ce, fa = leggi(o)
            A = np.argmax(abs(no) * (1, 1.05, 1.02), 1)[fa]
            P = co[vi] / .0165
            uv = np.where((A == 0)[:, None], P[:, [1, 2]], np.where((A == 1)[:, None], P[:, [0, 2]], P[:, [0, 1]]))
            strato_uv(o.data).data.foreach_set('uv', uv.astype(np.float32).ravel())
    m1, m2 = (VERNICIATI,), ('gtn_livrea_carbonio',)
    fai_fondi(corpo)
    for o in corpo:
        stendi(o, ('sin', 'des') if o.name in ('gtn_bordo_porte', 'gtn_sottoporta') else ('alto',) if o.name == 'gtn_cofano' else CORPO, m1)  # il cofano solo dall'alto: conca e presa restano pulite
    stendi(ob['gtn_ala'], ('ala_su', 'ala_giu'), m2)
    stendi(ob['gtn_ala_paratie'], ('par_se', 'par_si', 'par_de', 'par_di'), m2)
    stendi(ob['gtn_specchietti'], ('spe_s', 'spe_d'), m1)
    fai_gomma()
    return len(corpo)


def colora(nome):  # il disegno intero, righe dal basso
    L = LIVREE[nome]
    A = np.full((LATO, LATO, 3), 128, np.uint8)
    for n, (asse, verso, ua, va, u0, v0, lu, lv, px, py) in VISTE.items():
        s = LATO / 8192
        w, h, x0, y0 = round(lu * 1400 * s), round(lv * 1400 * s), round(px * s), round(py * s)
        for r in range(0, h, 400):
            v, u = np.meshgrid((np.arange(r, min(r + 400, h)) + .5) / K, (np.arange(w) + .5) / K, indexing='ij')
            u, v = u.ravel(), v.ravel()
            P = np.zeros((len(u), 3), np.float32)
            P[:, ua], P[:, va] = u + u0, v + v0
            P[:, asse] = leggi_fondo(FONDI[n], u, v) if n in FONDI else {'par': .92, 'spe': .9}[n[:3]] * (1 if n[4] == 's' else -1) if n[:3] == 'par' else -.4
            C = L['corpo'](P) if n in CORPO else L['pezzi'](P, n)
            q = min(r + 400, h) - r
            A[y0 + r:y0 + r + q, x0:x0 + w] = (np.clip(C, 0, 1) * 255 + .5).astype(np.uint8).reshape(q, w, 3)
    return A


def disegna_livrea(nome):
    scrivi_png(os.path.join(CARTELLA, 'gt-livrea-%s.png' % nome), colora(nome))


def leggi_png(nome):  # il disegno che c'e' gia', righe dal basso
    im = bpy.data.images.load(os.path.join(CARTELLA, 'gt-livrea-%s.png' % nome), check_existing=False)
    w, h = im.size
    A = np.empty(w * h * 4, np.float32)
    im.pixels.foreach_get(A)
    bpy.data.images.remove(im)
    return (A.reshape(h, w, 4)[..., :3] * 255 + .5).astype(np.uint8)


def colora_numero(nome, da, a):  # il disegno che c'e' gia', dove si legge il numero «da», col numero «a»: cambiano solo i punti dei numeri.
    # Cosi' le scritte coi caratteri del computer restano quelle del disegno anche dove quei caratteri non ci sono
    if not FONDI:  # con l'auto gia' vestita (gt-nuova.blend)
        fai_fondi([o for o in GT.objects if o.type == 'MESH' and any(s.material and s.material.name == VERNICIATI for s in o.material_slots) and o.name != 'gtn_specchietti'])
    scritto, due = NUMERI[nome][0], []
    for n in (da, a):
        CAMBIA.clear()
        CAMBIA[scritto] = n
        due.append(colora(nome))
    CAMBIA.clear()
    prima, dopo = due
    D = leggi_png(nome)
    qui = (prima != dopo).any(2)
    scarto = abs(D[qui].astype(int) - prima[qui]).max(1)
    assert qui.any() and (scarto > 8).mean() < .01, '%s: il disegno non corrisponde allo script (%.3f)' % (nome, (scarto > 8).mean())
    D[qui] = dopo[qui]
    print('NUMERO', nome, da, '->', a, 'punti', int(qui.sum()), 'scarto', round(float(scarto.mean()), 3), flush=True)
    return D


def metti_livrea(nome):
    L = LIVREE[nome]
    im = carica('gt-livrea-' + nome)
    for m in (VERNICIATI, 'gtn_livrea_carbonio'):
        con_disegno(bpy.data.materials[m], im)
    for m, t in L['tinte'].items():
        if t:
            tinta(m, *t)
    GT['livrea'] = nome
    return L['titolo']
