# Aston Martin Valkyrie, livree 007 e 009 della stagione 2026. Si lancia dopo valkyrie_build.py e non cambia la forma.
# Linee lette dalle foto ufficiali ritrovando da dove sono state scattate, e dai disegni del campionato. Le due auto sono uguali, tranne il numero e
# il colore di specchietti, fascia del tetto e presa d'aria: lime sulla 007, arancione sulla 009. Niente marchi: al loro posto i nomi nostri.
#   disegna('007')    rifa' textures/valkyrie-livrea-007.png    prepara()    veste la nostra auto (007) e affianca la 009
# x positivo = sinistra, y negativo = davanti, metri. Attrezzi comuni da gt_livree.py, che deve stare nella cartella accanto.
import ast
import math
import os
import struct
import zlib
from concurrent.futures import ThreadPoolExecutor

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

QUI = globals().get('CARTELLA') or os.path.dirname(os.path.abspath(__file__))
CARTELLA_T = os.path.join(QUI, 'textures')
LATO = globals().get('LATO_LIVREA', 8192)
K = LATO / 8192 * 1400  # punti del disegno per metro
_testo = open(os.path.join(QUI, 'gt_livree.py'), encoding='utf-8').read()
_serve = {'scrivi_png', 'maschera', 'lati', 'cerchio', 'rett', 'parola', 'Lavagna', 'liscio', 'leggi', 'fondale', 'leggi_fondo', 'curva', 'SEGNI', 'BARRE', 'GRIGLIA_M', 'FONDI', 'strisce3', 'CORALLO', 'ARANCIO', 'GIALLO'}
for _n in ast.parse(_testo).body:
    _nomi = {_n.name} if hasattr(_n, 'name') else {k.id for t in getattr(_n, 'targets', []) for k in ast.walk(t) if isinstance(k, ast.Name) and isinstance(k.ctx, ast.Store)}
    if _nomi & _serve:
        exec(compile(ast.Module([_n], []), 'gt_livree', 'exec'))

# nome -> (asse guardato, verso di chi guarda, asse u, asse v, inizio u, inizio v, largo m, alto m, posto x, posto y)
VISTE = {
    'sin': (0, 1, 1, 2, -2.50, .05, 5.02, 1.04, 0, 0),
    'des': (0, -1, 1, 2, -2.50, .05, 5.02, 1.04, 0, 1470),
    'alto': (2, 1, 1, 0, -2.50, -1.03, 5.02, 2.06, 0, 2940),
    'dav': (1, -1, 0, 2, -1.03, .05, 2.06, .90, 0, 5840),
    'pin_s': (0, 1, 1, 2, .68, .58, 1.84, .58, 2900, 5840),
    'pin_d': (0, -1, 1, 2, .68, .58, 1.84, .58, 2900, 6670),
    'par_s': (0, 1, 1, 2, 1.80, .24, .72, .90, 5500, 5840),
    'par_d': (0, -1, 1, 2, 1.80, .24, .72, .90, 6530, 5840),
}
CORPO = ('sin', 'des', 'alto', 'dav')
sRGB = lambda c: tuple(1.055 * max(v, 0) ** (1 / 2.4) - .055 if v > .0031 else 12.92 * v for v in c)
lineare = lambda c: tuple(((v + .055) / 1.055) ** 2.4 if v > .04 else v / 12.92 for v in c)
CHIARO_L, SCURO_L = (.0030, .175, .136), (.0015, .047, .040)  # in mezzo c'e' il petrolio gia' approvato
CHIARO, SCURO = sRGB(CHIARO_L), sRGB(SCURO_L)
LIME = sRGB((.60, .72, .012))
ARANCIONE = (.965, .290, .130)
BIANCO, NERO_, ROSSO, BLU, GIALLO_ = (.94, .94, .93), (.030, .031, .035), (.800, .060, .070), (.030, .270, .600), (.975, .810, .060)
ACCENTO = {'007': LIME, '009': ARANCIONE}

# --- linee lette dalle foto
COFANO = [(-2.42, .262), (-2.30, .287), (-2.20, .320), (-2.10, .352), (-2.00, .386), (-1.90, .411), (-1.75, .437), (-1.60, .47), (-1.30, .56), (-.60, .56)]  # y -> mezza larghezza del cofano scuro
FILO = [(-2.42, .310), (-2.30, .310), (-2.20, .334), (-2.10, .363), (-2.00, .393), (-1.90, .4155), (-1.75, .4375)]  # dove finisce il filo lime
LABBRO = [(.255, -2.420), (.293, -2.391), (.352, -2.375), (.410, -2.358), (.479, -2.336), (.537, -2.319), (.594, -2.300), (.651, -2.282), (.709, -2.264), (.766, -2.245), (.833, -2.220), (.895, -2.183)]
FORO = [(.778, -.818), (.760, -.875), (.742, -.932), (.723, -.989), (.701, -1.057), (.679, -1.126), (.659, -1.194), (.639, -1.263), (.624, -1.321), (.610, -1.379), (.596, -1.437), (.582, -1.495), (.566, -1.552), (.546, -1.595),
        (.512, -1.630), (.459, -1.665), (.406, -1.694), (.375, -1.692), (.352, -1.663), (.359, -1.604), (.369, -1.545), (.379, -1.485), (.389, -1.426), (.399, -1.367), (.411, -1.296), (.429, -1.239), (.451, -1.171), (.474, -1.103), (.493, -1.046)]
FORO_LARGO = [.0, .0, .004, .009, .013, .014, .015, .015, .015, .016, .016, .017, .018, .020, .023, .026, .028, .030, .030, .029, .028, .027, .027, .026, .024, .022, .018, .010, .0]
CINTURA = [(-.72, .525), (-.65, .537), (-.50, .561), (-.30, .585), (-.10, .594), (.10, .590), (.30, .568), (.50, .535), (.70, .497)]
CABINA = [(-.80, .492), (-.65, .522), (-.40, .551), (-.10, .566), (.20, .546), (.30, .530), (.40, .510), (.50, .483), (.63, .450)]
TETTO_A = [(0, -.680), (.10, -.677), (.20, -.664), (.30, -.642), (.38, -.617), (.46, -.586)]
TETTO_B = [(0, -.637), (.10, -.636), (.20, -.628), (.30, -.612), (.38, -.598), (.46, -.584)]
PARATIA = [(1.836, .800), (1.850, .850), (1.895, .940), (1.935, 1.030), (1.962, 1.085), (1.984, 1.113), (2.50, 1.113)]
PINNA = [(.700, .960), (.745, .988), (.92, 1.033), (1.089, 1.078), (1.195, 1.096), (1.278, 1.103), (1.45, 1.107), (1.65, 1.112), (1.853, 1.118), (2.20, 1.127), (2.50, 1.1355)]


def fra_punti(v, P):  # P = [(da, a)]
    # curva morbida che passa per i punti senza gobbe
    P = np.array(P, float)
    x, y = P[:, 0], P[:, 1]
    h, d = np.diff(x), np.diff(y) / np.diff(x)
    m = np.r_[d[0], [0 if a * b <= 0 else 3 * (p + q) / ((2 * q + p) / a + (q + 2 * p) / b) for a, b, p, q in zip(d[:-1], d[1:], h[:-1], h[1:])], d[-1]]
    v = np.clip(v, x[0], x[-1])
    i = np.clip(np.searchsorted(x, v, side='right') - 1, 0, len(h) - 1)
    t = (v - x[i]) / h[i]
    return (1 + 2 * t) * (1 - t) ** 2 * y[i] + t * (1 - t) ** 2 * h[i] * m[i] + t * t * (3 - 2 * t) * y[i + 1] + t * t * (t - 1) * h[i] * m[i + 1]


def lontano_da(a, b, P, largo=None):  # distanza dalla linea spezzata; con largo = quanto si sta dentro alla fascia
    P = np.asarray(P, float)
    meglio = np.full(len(a), 9. if largo is None else -9.)
    for i in range(len(P) - 1):
        d = P[i + 1] - P[i]
        t = np.clip(((a - P[i, 0]) * d[0] + (b - P[i, 1]) * d[1]) / (d @ d), 0, 1)
        q = np.hypot(a - P[i, 0] - t * d[0], b - P[i, 1] - t * d[1])
        meglio = np.minimum(meglio, q) if largo is None else np.maximum(meglio, largo[i] + (largo[i + 1] - largo[i]) * t - q)
    return meglio


# --- numeri e parole
def stonda(P):  # punti (x, y, raggio)
    n, G = len(P), []
    for i in range(n):
        p, a, b = np.array(P[i][:2], float), np.array(P[i - 1][:2], float), np.array(P[(i + 1) % n][:2], float)
        r = P[i][2] if len(P[i]) > 2 else 0
        if not r:
            G.append(p)
            continue
        da, db = (a - p) / np.linalg.norm(a - p), (b - p) / np.linalg.norm(b - p)
        for t in np.linspace(0, 1, 9):
            G.append((1 - t) ** 2 * (p + da * r) + 2 * (1 - t) * t * (p + (da + db) * r * .12) + t * t * (p + db * r))
    return G


CIFRE = {
    '0': ([(0, 0, .22), (.62, 0, .22), (.62, 1, .22), (0, 1, .22)], [(.19, .165, .11), (.43, .165, .11), (.43, .835, .11), (.19, .835, .11)]),
    '7': ([(.10, 0), (.33, 0), (.62, .80), (.62, 1), (0, 1), (0, .815), (.395, .815)],),
    '9': ([(.03, 0), (.62, 0, .22), (.62, 1, .22), (0, 1, .22), (0, .37, .20), (.43, .37), (.43, .165, .10), (.03, .165)], [(.19, .53, .07), (.43, .53, .01), (.43, .835, .11), (.19, .835, .11)]),
}


def numero(testo, pende=.17):
    E = np.concatenate([lati(*[stonda(g) for g in CIFRE[c]]) + (i * .74, 0) for i, c in enumerate(testo)])
    E[..., 0] += pende * E[..., 1]
    return E, len(testo) * .74 - .12 + pende


FORO_T = curva(FORO, 6)
_scritte = {}


def stretta(testo, k=.80):  # la stessa scritta con le lettere piu' strette
    E, l = scritta(testo)
    return E * (k, 1), l * k


def scritta(testo):  # parole con il carattere del computer (Arial grassetto, o Liberation che ha le stesse misure): lati e larghezza, maiuscole alte 1
    if testo not in _scritte:
        c = bpy.data.curves.new('_scritta', 'FONT')
        c.body, c.size, c.resolution_u, c.offset = testo, 1, 4, .012
        for p in (r'C:\Windows\Fonts\arialbd.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'):
            if os.path.exists(p):
                c.font = bpy.data.fonts.load(p, check_existing=True)
                break
        o = bpy.data.objects.new('_scritta', c)
        bpy.context.scene.collection.objects.link(o)
        bpy.context.view_layer.update()
        me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        P = np.array([v.co[:2] for v in me.vertices]) / .716
        conta = {}
        for f in me.polygons:
            for k in f.edge_keys:
                conta[k] = conta.get(k, 0) + 1
        E = np.array([[P[a], P[b]] for (a, b), n in conta.items() if n == 1])  # i contorni sono i bordi con una faccia sola
        bpy.data.objects.remove(o)
        bpy.data.curves.remove(c)
        bpy.data.meshes.remove(me)
        x0 = E[..., 0].min()
        _scritte[testo] = (E - (x0, 0), E[..., 0].max() - x0)
    return _scritte[testo]


class Pelle(Lavagna):
    def __init__(self, P):
        super().__init__(P)
        self.m = np.ones(len(P), np.float32)  # quanto e' metallizzato: 1 la vernice, 0 adesivi e fibra

    def piano(self, come):
        x, y, z = self.x, self.y, self.z
        return {'sin': (y, z, x > .30), 'des': (-y, z, x < -.30), 'su_dav': (x, y, z > .30), 'coda_s': (y, z, x > -9), 'coda_d': (-y, z, x > -9)}[come]

    def dipingi(self, colore, come, E, **k):
        i, m = self.quanto(come, E, **k)
        if m is not None:
            self.C[i] += (np.array(colore, np.float32) - self.C[i]) * m[:, None]
            self.m[i] *= 1 - m

    def tinta(self, colore, m, metallo=0):
        self.C += (np.array(colore, np.float32) - self.C) * np.asarray(m, np.float32)[:, None]
        self.m += (metallo - self.m) * m

    def fibra(self, m):  # carbonio a vista
        b = self.z
        C = np.where((np.floor(self.y / .0045) + np.floor(b / .0045)).astype(int) % 4 < 2, .145, .105)[:, None] * np.array((1, 1.02, 1.06), np.float32)
        m = np.asarray(m, np.float32)
        self.C += (C - self.C) * m[:, None]
        self.m *= 1 - m


def cartello(q, come, dove, largo, alto, fondo, parti, giro=0, bordo=None, **k):  # adesivo: riquadro e scritte (parola, colore, u, v, alto, largo)
    q.dipingi(bordo or fondo, come, rett(largo, alto, min(largo, alto) * .07), dove=dove, giro=giro, **k)
    if bordo:
        q.dipingi(fondo, come, rett(largo - .010, alto - .010, min(largo, alto) * .05), dove=dove, giro=giro, **k)
    a = math.radians(giro)
    for p, c, u, v, h, l in parti:
        q.scrivi(c, come, p, (dove[0] + u * math.cos(a) - v * math.sin(a), dove[1] + u * math.sin(a) + v * math.cos(a)), h, l, giro=giro, **k)


def scacchi(q):  # 0..1 quanto e' chiaro: a ogni linea attraversata il tono si scambia
    x, y, z = q.x, q.y, q.z
    ax = abs(x)
    s = np.ones(len(x), np.float32)

    def linea(d, dove=None):  # d = metri oltre la linea
        m = liscio(d)
        if dove is not None:
            m = m * dove
        nonlocal s
        s = s * (1 - m) + (1 - s) * m
    # parafango davanti
    dietro = (y >= -.62) | ((y > -.84) & (z > .55) & (ax < fra_punti(y, [(-.84, .53), (-.72, .60), (-.62, .66)])))
    d = ~dietro
    linea(ax - fra_punti(y, [(-2.42, .595), (-2.29, .625), (-2.13, .655), (-1.95, .680), (-1.77, .720), (-1.60, .755), (-1.25, .775), (-.90, .800), (-.60, .80)]), d)
    linea(y - fra_punti(ax, [(.20, -2.185), (.34, -2.180), (.45, -2.170), (.60, -2.140), (.66, -2.130), (.80, -2.145), (.90, -2.165), (1, -2.170)]), d)
    t = np.clip((ax - .84) / .09, 0, 1)
    linea(y - (1 - t) * fra_punti(ax, [(.49, -1.66), (.52, -1.69), (.62, -1.74), (.72, -1.77), (.80, -1.775), (.92, -1.765)]) - t * fra_punti(z, [(.55, -1.59), (.60, -1.63), (.64, -1.68), (.72, -1.745), (.80, -1.765)]), d)
    linea(y - fra_punti(ax, [(.60, -1.14), (.66, -1.17), (.77, -1.22), (.95, -1.26)]), d & (z > .56))
    linea(y + 1.26, d & (z <= .56))
    sotto = liscio(fra_punti(y, [(-2.40, .445), (-2.13, .402), (-1.785, .317), (-1.60, .270)]) - z) * (y < -1.6) * np.where(ax > .87, 1, (ax > .74) & (z < .37))
    s = s * (1 - sotto)  # sotto al filo il fianco del muso e' tutto scuro
    linea(y + .655 - (.535 - z) * .58, (ax > .66) & (z < .56) & (y > -.9) & (y < -.2))
    # fiancata e parafango dietro
    d = dietro
    linea(ax - .645, d)
    linea(y - fra_punti(ax, [(.45, -.280), (.58, -.270), (.65, -.240), (.84, -.190), (.96, -.170)]), d)
    linea(y - fra_punti(ax, [(.45, .190), (.55, .200), (.65, .220), (.80, .285), (.95, .345)]), d)
    giu = (ax > .80) & (z < .645)
    L3 = np.where(giu, fra_punti(z, [(.10, 1.57), (.20, 1.45), (.32, 1.33), (.45, 1.21), (.60, 1.04), (.645, .95)]), fra_punti(ax, [(.40, .600), (.45, .630), (.50, .645), (.63, .700), (.72, .755), (.83, .820), (.90, .950), (1.0, .96)]))
    linea(y - L3, d & (ax > .645))
    fuori = np.maximum(np.where(ax > .80, fra_punti(y, [(.30, .490), (.36, .500), (.60, .530), (.73, .555), (.86, .600), (.95, .645), (1.05, .700), (1.25, .765), (1.50, .800), (1.60, .810), (2.5, .81)]) - z, -9), np.where(y > 1.05, ax - .904, -9))
    linea(fuori, d & (y > .345))
    linea(fra_punti(y, [(.90, .070), (1.05, .255), (1.21, .450), (1.33, .560), (1.42, .600), (1.55, .660), (1.8, .70)]) - z, d & (ax > .80) & (y > .80) & (y < 1.72))
    linea(y - fra_punti(z, [(.60, 1.70), (.70, 1.635), (.77, 1.600), (.80, 1.565)]), d & (fuori > 0))
    # ripiano dietro alla cabina: scuro, poi chiaro oltre una linea obliqua
    r = np.minimum(y - fra_punti(ax, [(.30, 1.07), (.35, 1.08), (.50, 1.13), (.65, 1.16)]), ax - fra_punti(y, [(1.05, .365), (1.40, .270), (1.65, .200), (1.84, .150), (2.00, .120), (2.4, .08)]))
    m = d & (ax <= .645) & (y > L3)
    s = np.where(m, liscio(r), s)
    # cofano e tutto quello che sta sopra alla cabina
    s *= 1 - liscio(fra_punti(y, COFANO) - ax) * ~dietro
    s *= 1 - liscio(fra_punti(y, CABINA) - ax) * dietro * (y < .64) * (z > .60)
    return s


def corpo(P, testo):
    q = Pelle(P)
    x, y, z = q.x, q.y, q.z
    ax = abs(x)
    accento = ACCENTO[testo]
    s = scacchi(q)
    q.C[:] = np.array(SCURO, np.float32) + (np.array(CHIARO, np.float32) - np.array(SCURO, np.float32)) * s[:, None]

    # fibra a vista: pannello dietro alla ruota davanti e fiancata scavata
    q.fibra(liscio(fra_punti(y, [(-1.10, .430), (-.62, .475), (-.47, .480), (-.20, .480)]) - z) * (ax > .66) * (y > -1.10) * (y < -.20))
    q.fibra(liscio(np.minimum(fra_punti(y, [(-.45, .515), (0, .501), (.35, .495), (.60, .490), (.72, .478), (.90, .430)]) - z, fra_punti(z, [(.15, 1.085), (.45, .825), (.60, .70)]) - y)) * (ax > .60) * (y > -.45))

    # tetto nero lucido, fascia e presa d'aria colorate
    a, b = fra_punti(ax, TETTO_A), fra_punti(ax, TETTO_B)
    nero = (z > .72) * (y > -.84) * (y < .212) * (ax < fra_punti(y, CABINA))
    q.tinta(NERO_, nero.astype(np.float32))
    q.tinta(accento, liscio(np.minimum(y - a, b - y)) * (z > .78) * (ax < .46))
    q.tinta(accento, liscio(.334 - y) * (y > .299) * (ax < .125) * (z > .912))

    # fili lime
    w = liscio(np.minimum(fra_punti(y, FILO) - ax, ax - fra_punti(y, COFANO))) * (y < -1.75) * (z > .33)
    q.tinta(LIME, w)
    w = liscio(.0125 - lontano_da(ax, y, LABBRO)) * (ax > .262) * (ax < .905) * (z > np.where(ax > .82, .375, .34))
    w = np.maximum(w, (y < fra_punti(ax, LABBRO)) * (ax > .262) * (ax < .905) * (z > np.where(ax > .82, .375, .34)) * (y < -2.18))
    q.tinta(LIME, w)
    # il filo gira sul fianco e si assottiglia
    w = liscio(fra_punti(y, [(-2.22, .0105), (-2.10, .007), (-1.84, 0)]) - abs(z - fra_punti(y, [(-2.22, .392), (-2.10, .398), (-1.84, .405)]))) * (ax > .897) * (y < -1.84)
    q.tinta(LIME, w)
    i = np.flatnonzero((y > -1.80) & (y < -.80) & (ax > .28) & (ax < .82) & (z > .50))
    w = np.zeros(len(x), np.float32)
    if len(i):
        w[i] = liscio(lontano_da(ax[i], y[i], FORO_T, np.interp(np.arange(len(FORO_T)) / 6, range(len(FORO)), FORO_LARGO)))
    q.tinta(LIME, w)
    w = liscio(fra_punti(y, [(-.68, .0062), (.30, .0062), (.70, 0)]) - abs(ax - fra_punti(y, CINTURA))) * (y > -.72) * (y < .70) * (z > .60) * (z < .74)
    q.tinta(LIME, w)

    # cofano: riquadro col numero, nomi
    q.dipingi(ROSSO, 'su_dav', rett(.350, .245), dove=(0, -1.922))
    q.dipingi(BIANCO, 'su_dav', rett(.350, .105), dove=(0, -1.747))
    q.scrivi(NERO_, 'su_dav', parola('BINOTTO GT', .13), (.030, -1.747), .030, .215)
    strisce3(q, 'su_dav', (-.128, -1.747), .034)
    E, l = numero(testo)
    q.dipingi(BIANCO, 'su_dav', (E - (l / 2, .5)) * (.300 / l, .195), dove=(0, -1.922))
    q.scrivi(BIANCO, 'su_dav', stretta('BINOTTOLAND'), (0, -2.116), .058, .50)
    q.scrivi(BIANCO, 'su_dav', stretta('PLAYGROUND'), (0, -2.198), .058, .50)
    strisce3(q, 'su_dav', (0, -2.335), .034, colori=(BIANCO, LIME, BIANCO))
    cartello(q, 'su_dav', (-.412, -2.262), .118, .105, BIANCO, [(scritta('HYPER'), ROSSO, 0, .020, .024, .094), (scritta('CAR'), ROSSO, 0, -.019, .036, .094)], giro=-13, bordo=ROSSO)
    for k, c in enumerate(((.02, .42, .20), BIANCO, (.80, .05, .07))):
        q.dipingi(c, 'su_dav', rett(.036, .070) + ((k - 1) * .036, 0), dove=(.412, -2.272), giro=13)
    # visiera e tetto
    E, l = parola('BINOTTOLAND', .14)
    E = (E - (l / 2, .5)) * (.52 / l, .044)
    E = np.concatenate([np.stack([E[:, 0] * (1 - t0) + E[:, 1] * t0, E[:, 0] * (1 - t1) + E[:, 1] * t1], 1) for t0, t1 in zip(np.linspace(0, 1, 9)[:-1], np.linspace(0, 1, 9)[1:])])
    E[..., 1] += fra_punti(abs(E[..., 0]), TETTO_A) - .062
    q.dipingi(BIANCO, 'su_dav', E, solo=z > .78)
    q.scrivi(BIANCO, 'su_dav', parola('BINOTTO', .13), (0, -.545), .052, .30, solo=z > .85)
    # fianchi
    for come, l_ in (('sin', 1), ('des', -1)):
        lato = x * l_ > .60
        u = lambda v, l_=l_: v * l_
        q.dipingi(ROSSO, come, rett(.330, .250), dove=(u(.630), .297), solo=lato)
        E, l = numero(testo)
        q.dipingi(BIANCO, come, (E - (l / 2, .5)) * (.290 / l, .200), dove=(u(.630), .297), solo=lato)
        cartello(q, come, (u(.352), .254), .185, .160, BIANCO, [(scritta('HYPER'), ROSSO, 0, .033, .040, .155), (scritta('CAR'), ROSSO, 0, -.028, .060, .155)], bordo=ROSSO, solo=lato)
        for y_, z_, la in ((-.020, .236, .310), (-1.985, .252, .340)):
            q.dipingi(BLU, come, rett(la, .070), dove=(u(y_), z_), solo=lato)
            q.scrivi(GIALLO_, come, scritta('SBINNO CORSA'), (u(y_), z_ + .004), .036, la * .88, solo=lato)
            q.dipingi(GIALLO_, come, rett(la * .88, .005), dove=(u(y_), z_ - .025), solo=lato)
        cartello(q, come, (u(.665), .588), .330, .056, GIALLO_, [(parola('BINOTTO', .12, .2), ROSSO, 0, 0, .034, .28)], giro=l_ * 8, solo=x * l_ > .75)
        q.scrivi(BIANCO, come, parola('BINOTTOLAND', .14), (u(-.640), .300), .052, .46, solo=lato)
        strisce3(q, come, (u(-.640), .215), .055, colori=(BIANCO, LIME, BIANCO), solo=lato)
        # tappo del carburante e segni di sicurezza
        alto_ = z > .70
        q.dipingi((.10, .11, .12), come, lati(cerchio(0, 0, .058)), dove=(u(.325), .818), solo=alto_)
        q.dipingi(BIANCO, come, lati(cerchio(0, 0, .051)), dove=(u(.325), .818), solo=alto_)
        q.dipingi((.55, .56, .57), come, lati(cerchio(0, 0, .027), cerchio(0, 0, .024)), dove=(u(.325), .818), solo=alto_)
        q.dipingi((.15, .16, .17), come, lati(*[cerchio(.039 * math.cos(t), .039 * math.sin(t), .0028, 12) for t in np.arange(8) * math.pi / 4]), dove=(u(.325), .818), solo=alto_)
        q.dipingi(BIANCO, come, lati(cerchio(0, 0, .021)), dove=(u(.455), .818), solo=alto_)
        q.dipingi(ROSSO, come, lati(cerchio(0, 0, .018), cerchio(0, 0, .015)), dove=(u(.455), .818), solo=alto_)
        q.scrivi(ROSSO, come, scritta('E'), (u(.455), .818), .018, solo=alto_)
        q.dipingi(BLU, come, lati([(-.024, -.019), (.024, -.019), (0, .023)]), dove=(u(.520), .816), solo=alto_)
        q.scrivi(BIANCO, come, scritta('N'), (u(.520), .808), .012, solo=alto_)
    return q


def bandiera(q):  # bandiera inglese tono su tono, una sola fra pinna e paratie
    a, b = abs(q.y - 1.556), abs(q.z - .841)
    mezzo = lambda t: np.array(SCURO, np.float32) + (np.array(CHIARO, np.float32) - np.array(SCURO, np.float32)) * t
    q.C[:] = mezzo(.22)
    d = abs(b - .45 * a) / 1.097
    q.C += (mezzo(.62) - q.C) * liscio(.046 - d)[:, None]
    q.C += (mezzo(.06) - q.C) * liscio(.013 - abs(np.where((q.y - 1.556) * (q.z - .841) > 0, 1, -1) * (b - .45 * a) / 1.097 - .012))[:, None]
    q.C += (mezzo(.62) - q.C) * liscio(np.maximum(.158 - a, .111 - b))[:, None]
    q.C += (mezzo(.06) - q.C) * liscio(np.maximum(.098 - a, .069 - b))[:, None]


def coda(P, vista):
    q = Pelle(P)
    y, z = q.y, q.z
    bandiera(q)
    l_ = 1 if vista.endswith('s') else -1
    come = 'coda_s' if l_ > 0 else 'coda_d'
    if vista.startswith('pin'):
        q.scrivi(BIANCO, come, stretta('BINOTTOLAND'), (l_ * 1.655, 1.010), .058, .46)
        q.scrivi(BIANCO, come, stretta('PLAYGROUND'), (l_ * 1.655, .928), .058, .46)
        strisce3(q, come, (l_ * 1.335, .965), .110, colori=(BIANCO, LIME, BIANCO))
        q.tinta(LIME, liscio(.017 - lontano_da(y, z, PINNA)))
        q.tinta(LIME, liscio(z - fra_punti(y, PINNA)))
    else:
        q.fibra(liscio(.557 + (y - 2.14) * .176 - z))
        q.scrivi(BIANCO, come, parola('SBINNO', .13), (l_ * 2.245, 1.045), .050, .36)
        strisce3(q, come, (l_ * 2.270, .842), .120, colori=(BIANCO, LIME, BIANCO))
        q.tinta(LIME, liscio(.019 - lontano_da(y, z, PARATIA)))
    return q


def disegna(testo):
    A, M = np.full((LATO, LATO, 3), 90, np.uint8), np.zeros((LATO, LATO), np.uint8)
    s = LATO / 8192
    for p in ('BINOTTOLAND', 'PLAYGROUND', 'HYPER', 'CAR', 'SBINNO CORSA', 'E', 'N'):
        scritta(p)  # le lettere si preparano prima: Blender si puo' usare da un filo solo

    def pezzo(k):
        n, r = k
        asse, verso, ua, va, u0, v0, lu, lv, px, py = VISTE[n]
        w, h, x0, y0 = int(lu * 1400 * s), int(lv * 1400 * s), round(px * s), round(py * s)
        v, u = np.meshgrid((np.arange(r, min(r + 160, h)) + .5) / K, (np.arange(w) + .5) / K, indexing='ij')
        k = len(v)
        u, v = u.ravel(), v.ravel()
        P = np.zeros((len(u), 3), np.float32)
        P[:, ua], P[:, va] = u + u0, v + v0
        if n in FONDI:
            P[:, asse] = leggi_fondo(FONDI[n], u, v)
        q = corpo(P, testo) if n in CORPO else coda(P, n)
        A[y0 + r:y0 + r + k, x0:x0 + w] = (np.clip(q.C, 0, 1) * 255 + .5).astype(np.uint8).reshape(k, w, 3)
        M[y0 + r:y0 + r + k, x0:x0 + w] = (np.clip(q.m, 0, 1) * 255 + .5).astype(np.uint8).reshape(k, w)
    with ThreadPoolExecutor(4) as fili:
        list(fili.map(pezzo, [(n, r) for n, v in VISTE.items() for r in range(0, int(v[7] * 1400 * s), 160)]))
    for i, c in enumerate((ACCENTO[testo], CHIARO, SCURO, sRGB((.002, .115, .088)))):  # macchie di colore per la versione leggera (valkyrie_esporta.py)
        q = tuple(slice(round(v * s), round((v + 256) * s)) for v in (7850, 200 + 400 * i))
        A[q], M[q] = np.array(c) * 255 + .5, 255
    os.makedirs(CARTELLA_T, exist_ok=True)
    scrivi_png(os.path.join(CARTELLA_T, 'valkyrie-livrea-%s.png' % testo), A)
    scrivi_png(os.path.join(CARTELLA_T, 'valkyrie-metallo.png'), np.repeat(M[::4, ::4, None], 3, 2))


def strato_livrea(me):
    return me.uv_layers.get('livrea') or me.uv_layers.new(name='livrea')


def stendi(o, viste, fianco=False):  # ogni faccia va sul riquadro da dove si vede meglio
    me = o.data
    co, vi, no, mi, ce, fa = leggi(o)
    co, ce = co - (o.location.x, 0, 0), ce - (o.location.x, 0, 0)
    P = co[vi]
    voti = []
    for n in viste:
        asse, verso, ua, va, u0, v0 = VISTE[n][:6]
        voto = ce[:, 0] * verso if fianco or n not in CORPO else no[:, asse] * verso
        if n in FONDI:
            manca = np.zeros(len(ce))
            np.maximum.at(manca, fa, abs(leggi_fondo(FONDI[n], P[:, ua] - u0, P[:, va] - v0) - P[:, asse]))
            voto = voto - np.minimum(manca * 12, 1.5)
        if n == 'dav':
            voto = voto - 1.5 * (ce[:, 1] > -1.9)
        voti.append(voto)
    scelta = np.argmax(np.array(voti), 0)
    uv = np.zeros((len(vi), 2), np.float32)
    for k, n in enumerate(viste):
        ua, va, u0, v0, lu, lv, px, py = VISTE[n][2:]
        t = scelta[fa] == k
        uv[t, 0] = (px + np.clip(P[t, ua] - u0, .001, lu - .001) * 1400) / 8192
        uv[t, 1] = (py + np.clip(P[t, va] - v0, .001, lv - .001) * 1400) / 8192
    strato = strato_livrea(me)
    strato.data.foreach_set('uv', uv.ravel())
    strato.active = strato.active_render = True


def vernice(nome, colore, metallo=.55, ruvido=.3, lacca=1):
    m = bpy.data.materials.get(nome) or bpy.data.materials.new(nome)
    if m.node_tree is None:
        m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    for k, v in (('Base Color', (*colore, 1)), ('Roughness', ruvido), ('Metallic', metallo), ('Coat Weight', lacca), ('Coat Roughness', .04)):
        b.inputs[k].default_value = v
    m.diffuse_color = (*colore, 1)
    return m


def materiali(testo):
    livrea = vernice('valkyrie_livrea_' + testo, CHIARO_L)
    nodi, legami = livrea.node_tree.nodes, livrea.node_tree.links
    b = next(n for n in nodi if n.type == 'BSDF_PRINCIPLED')
    for n in [n for n in nodi if n.type in ('TEX_IMAGE', 'MATH')]:
        nodi.remove(n)
    for file, dati in (('valkyrie-livrea-%s.png' % testo, False), ('valkyrie-metallo.png', True)):
        vecchia = bpy.data.images.get(file[:-4])
        if vecchia and not (dati and testo != '007'):
            bpy.data.images.remove(vecchia)
        im = bpy.data.images.get(file[:-4]) or bpy.data.images.load(os.path.join(CARTELLA_T, file))
        im.name = file[:-4]
        t = nodi.new('ShaderNodeTexImage')
        t.image, t.location = im, (-500, -300 * dati)
        if dati:
            im.colorspace_settings.name = 'Non-Color'
            k = nodi.new('ShaderNodeMath')
            k.operation, k.location = 'MULTIPLY', (-200, -300)
            k.inputs[1].default_value = .55
            legami.new(t.outputs['Color'], k.inputs[0])
            legami.new(k.outputs[0], b.inputs['Metallic'])
        else:
            legami.new(t.outputs['Color'], b.inputs['Base Color'])
            nodi.active = t
    return livrea, vernice('valkyrie_accento_' + testo, lineare(ACCENTO[testo]), 0, .32, .7), vernice('valkyrie_petrolio_chiaro', CHIARO_L), vernice('valkyrie_petrolio_scuro', SCURO_L)


VESTE = {'pelle': 0, 'parete': 0, 'pinna': 0, 'specchio': 1, 'muso_guancia': 3, 'mensola': 2}
NERI = ('specchio_gamba', 'montante_splitter')  # in fibra


def vesti(o, base, M):  # colori legati all'oggetto: le due auto usano la stessa forma
    if base == 'paratia':  # fuori la livrea, dentro fibra
        if len(o.data.materials) < 2:
            o.data.materials.append(o.data.materials[0])
        for s, m in zip(o.material_slots, (bpy.data.materials['valkyrie_carbonio'], M[0])):
            s.link = 'OBJECT'
            s.material = m
        k = o.modifiers['spessore']
        k.material_offset = k.material_offset_rim = 1
    elif base in NERI or base in VESTE:
        o.material_slots[0].link = 'OBJECT'
        o.material_slots[0].material = bpy.data.materials['valkyrie_carbonio'] if base in NERI else M[VESTE[base]]


def nome_base(o):
    return o.name.split('.')[0].replace('valkyrie_', '', 1)


def misura():  # profondita' della pelle in ogni riquadro, per sapere dove cade ogni punto del disegno
    R = bpy.data.collections['VALKYRIE_nostra']
    grandi = [o for o in R.objects if nome_base(o) in ('pelle', 'parete')]
    dx = grandi[0].location.x
    for o in grandi:
        o.location.x = 0
    bpy.context.view_layer.update()
    for n in CORPO:
        if n not in FONDI:
            FONDI[n] = fondale(n, grandi, {m.name for o in grandi for m in o.data.materials})
    for o in grandi:
        o.location.x = dx
    bpy.context.view_layer.update()


def prepara(accanto=2.6):
    R = bpy.data.collections['VALKYRIE_nostra']
    for o in R.objects:
        b = nome_base(o)
        if b == 'pelle':
            stendi(o, CORPO)
        elif b == 'parete':
            stendi(o, ('sin', 'des'), True)
        elif b == 'pinna':
            stendi(o, ('pin_s', 'pin_d'))
        elif b == 'paratia':
            stendi(o, ('par_s', 'par_d'))
    M7, M9 = materiali('007'), materiali('009')
    c = bpy.data.collections.get('VALKYRIE_009') or bpy.data.collections.new('VALKYRIE_009')
    for o in list(c.objects):
        bpy.data.objects.remove(o)
    if 'VALKYRIE_009' not in bpy.context.scene.collection.children:
        bpy.context.scene.collection.children.link(c)
    for o in list(R.objects):
        d = o.copy()
        d.name = o.name.split('.')[0] + '_009'
        c.objects.link(d)
        d.location.x += accanto
        vesti(o, nome_base(o), M7)
        vesti(d, nome_base(o), M9)
    bpy.context.view_layer.update()
    return {'007': len(R.objects), '009': len(c.objects)}
