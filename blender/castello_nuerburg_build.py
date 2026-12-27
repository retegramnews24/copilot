# Oggetti tipici delle piste (docs/oggetti-piste.md): il castello di Nürburg, sulla collina dentro la Nordschleife.
#   blender -b --factory-startup --python blender/castello_nuerburg_build.py
# Scrive blender/castello-nuerburg.blend. Lato del paese (quello delle cartoline) verso -Y, z = 0 al piede delle mura interne,
# metri. Le mura scendono sotto zero per infilarsi nella collina. Pianta ricalcata da una foto del drone dall'alto.
import math
import os
import random
import sys

import bpy
from mathutils import Matrix, Vector

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
from kart_attrezzi import Pezzo, luce_e_camera, materiale, pulisci, raccolta, srgb  # noqa: E402

pulisci()
CAST = raccolta('Castello di Nürburg')
SASSI = materiale('burg_pietra', '#8d897f', 0.95, vertici=True)
LEGNO = materiale('burg_travi', '#4a3526', 0.85)
INTONACO = materiale('burg_intonaco', '#e3ddcd', 0.9)
BUIO = materiale('burg_feritoie', '#16150f', 1.0)
FERRO = materiale('burg_ferro', '#2c2e30', 0.5, 0.6)
ORO = materiale('burg_puntali', '#c9c4b4', 0.4, 0.6)
caso = random.Random(67)
SCALA = 0.065  # metri per punto della foto ingrandita
Q = lambda u, v: Vector(((v - 620) * SCALA, (u - 450) * SCALA))  # dalla foto alla pianta: paese verso -Y
CORTE = 4.0  # quota del cortile alto

BASALTO = [srgb(c) for c in ('#8b877d', '#7a766e', '#9b968a', '#6b6862', '#a39a87', '#837d70', '#5f5d59')]
CALDA = [srgb(c) for c in ('#a8987a', '#9a8b70', '#b3a486', '#8f826b', '#a99a80', '#877c69')]
CHIARA = [srgb(c) for c in ('#a39d8f', '#928d81', '#aea797', '#858075', '#9d9686')]
ARDESIA = [srgb(c) for c in ('#565c63', '#4c5258', '#626970', '#50565e', '#6b7178')]
CIMASA = [srgb(c) for c in ('#66707b', '#5e6872', '#6f7983')]
ERBA = [srgb(c) for c in ('#6f8a45', '#63803d', '#7d9450', '#5b7838')]
GHIAIA = [srgb(c) for c in ('#a79c88', '#9b917e', '#b1a793')]
for tinte in (BASALTO, CALDA, CHIARA, ARDESIA, ERBA, GHIAIA):  # pietre diverse ma non a macchie
    media = [sum(c[i] for c in tinte) / len(tinte) for i in range(3)]
    tinte[:] = [tuple(media[i] + (c[i] - media[i]) * 0.6 for i in range(3)) for c in tinte]


class Pietre:
    """Facce staccate, ognuna del suo colore: le pietre si vedono senza immagini."""

    def __init__(s):
        s.v, s.f, s.c = [], [], []

    def faccia(s, P, col, var=0.10):
        k = len(s.v)
        s.v += [Vector(p) for p in P]
        s.f.append(list(range(k, k + len(P))))
        g = 1 + caso.uniform(-var, var)
        c = caso.choice(col) if isinstance(col, list) else col
        s.c += [tuple(min(x * g, 1) for x in c)] * len(P)

    def oggetto(s, nome):
        p = Pezzo()
        p.aggiungi(s.v, s.f, SASSI)
        return p.oggetto(nome, CAST, liscio=0, colori=s.c)


def rumore(seme, passo):  # gradini irregolari per le cime rovinate
    r = random.Random(seme)
    val = [r.uniform(-1, 1) for _ in range(400)]
    return lambda s: val[int(s / passo) % 400]


def interpola(P, s):
    if s <= P[0][0]:
        return P[0][1]
    for (a, x), (b, y) in zip(P, P[1:]):
        if s <= b:
            return x + (y - x) * (s - a) / max(b - a, 1e-6)
    return P[-1][1]


def muro(o, punti, spesso, z0, cima, col=BASALTO, rotto=0.0, passo=2.2, seme=1, buchi=(), riga=0.34, lungo=0.55, sopra=None, chiuso=False):
    """Muro lungo una spezzata. cima: numero o [(tratto 0..1, quota)]. buchi: (metri dall'inizio, z, largo, alto, ad arco)."""
    G = [Vector(p) for p in punti]
    n = len(G)
    M = []
    for i in range(n):  # spigoli a filo
        D = []
        if i or chiuso:
            D.append((G[i] - G[i - 1]).normalized())
        if i < n - 1 or chiuso:
            D.append((G[(i + 1) % n] - G[i]).normalized())
        N = [Vector((d.y, -d.x)) for d in D]
        m = N[0] if len(N) == 1 else (N[0] + N[1]) / max(1 + N[0].dot(N[1]), 0.35)
        M.append(m * spesso / 2)
    tot = sum((G[(i + 1) % n] - G[i]).length for i in range(n if chiuso else n - 1))
    C = [(0, cima), (tot, cima)] if not isinstance(cima, list) else [(a * tot, z) for a, z in cima]
    ru = rumore(seme, passo)
    # finestre a filo dei corsi di pietra, e pietre tagliate sui loro bordi
    buchi = [(b[0], z0 + round((b[1] - z0) / riga) * riga, b[2], max(round(b[3] / riga), 1) * riga, *b[4:]) for b in buchi]
    tagli = sorted({b[0] + k * b[2] / 2 for b in buchi for k in (-1, 1)})

    def pieno(s, z):
        if s < 0 or s > tot or z < z0:
            return False
        if z > interpola(C, s) + rotto * ru(s):
            return False
        for b in buchi:
            d = abs(s - b[0])
            if d < b[2] / 2 and b[1] < z < b[1] + b[3]:
                if len(b) > 4 and b[4]:  # arco a punta
                    spalla = b[1] + b[3] - b[2] * 0.75
                    if z > spalla and d > b[2] / 2 * (1 - ((z - spalla) / (b[2] * 0.75)) ** 1.6):
                        continue
                return False
        return True
    s0, alto = 0.0, max(z for _, z in C) + rotto + riga
    for i in range(n if chiuso else n - 1):
        j = (i + 1) % n
        L = (G[j] - G[i]).length
        A = lambda t, l: (G[i] + M[i] * l).lerp(G[j] + M[j] * l, t / L)  # l = +1 fuori, -1 dentro
        z = z0
        while z < alto:
            z1, t = z + riga, 0.0
            while t < L - 1e-6:
                u = min(t + lungo * caso.uniform(0.65, 1.35), L)
                if L - u < 0.3:
                    u = L
                for g in tagli:
                    if s0 + t + 1e-4 < g < s0 + u - 1e-4:
                        u = g - s0
                        break
                m, zm = s0 + (t + u) / 2, (z + z1) / 2
                if pieno(m, zm):
                    P = lambda x, l, q: (*A(x, l), q)
                    orlo = zm > interpola(C, m) - 2 * rotto - 1.2  # vicino alla cima si chiude tutto
                    o.faccia([P(t, 1, z), P(u, 1, z), P(u, 1, z1), P(t, 1, z1)], col)
                    o.faccia([P(u, -1, z), P(t, -1, z), P(t, -1, z1), P(u, -1, z1)], col)
                    if orlo or not (pieno(s0 + t, zm + riga) and pieno(m, zm + riga) and pieno(s0 + u, zm + riga)):
                        o.faccia([P(t, 1, z1), P(u, 1, z1), P(u, -1, z1), P(t, -1, z1)], sopra or col)
                    if orlo or not (pieno(s0 + t - 0.05, zm) and pieno(s0 + t - 0.22, zm) and pieno(s0 + t - 0.4, zm)):
                        o.faccia([P(t, -1, z), P(t, 1, z), P(t, 1, z1), P(t, -1, z1)], col)
                    if orlo or not (pieno(s0 + u + 0.05, zm) and pieno(s0 + u + 0.22, zm) and pieno(s0 + u + 0.4, zm)):
                        o.faccia([P(u, 1, z), P(u, -1, z), P(u, -1, z1), P(u, 1, z1)], col)
                    if z > z0 and not pieno(m, zm - riga):
                        o.faccia([P(t, -1, z), P(u, -1, z), P(u, 1, z), P(t, 1, z)], col)
                t = u
            z = z1
        s0 += L


def cilindro(o, c, r0, r1, z0, z1, col, riga=0.36, lungo=0.58, dentro=False, tappo=None):
    n = max(round((z1 - z0) / riga), 1)
    for k in range(n):
        a, b = k / n, (k + 1) / n
        ra, rb = r0 + (r1 - r0) * a, r0 + (r1 - r0) * b
        za, zb = z0 + (z1 - z0) * a, z0 + (z1 - z0) * b
        m = max(int(math.tau * max(ra, rb) / lungo), 12)
        T = [(i + caso.uniform(-0.25, 0.25) + (k % 2) * 0.5) * math.tau / m for i in range(m)]
        for i in range(m):
            t, u = T[i], T[(i + 1) % m] + (math.tau if i == m - 1 else 0)
            p = lambda q, r, z: (c[0] + r * math.cos(q), c[1] + r * math.sin(q), z)
            f = [p(t, ra, za), p(u, ra, za), p(u, rb, zb), p(t, rb, zb)]
            o.faccia(f[::-1] if dentro else f, col)
    if tappo:
        o.faccia([(c[0] + r1 * math.cos(i * math.tau / 32), c[1] + r1 * math.sin(i * math.tau / 32), z1) for i in range(32)], tappo)


def corona(o, c, re, ri, z, col, n=40):  # anello piatto
    for i in range(n):
        t, u = i * math.tau / n, (i + 1) * math.tau / n
        p = lambda q, r: (c[0] + r * math.cos(q), c[1] + r * math.sin(q), z)
        o.faccia([p(t, re), p(u, re), p(u, ri), p(t, ri)], col)


extra = Pezzo()  # legno, ferro, feritoie


def feritoia(c, r, ang, z, w=0.35, h=1.1):
    d = Vector((math.cos(ang), math.sin(ang)))
    extra.scatola((c[0] + d.x * (r - 0.12), c[1] + d.y * (r - 0.12), z + h / 2), (0.4, w, h), BUIO, Matrix.Rotation(ang, 3, 'Z'))


def torre(o, c, r, z0, z1, cono, col=BASALTO, banderuola=False, verso=None, feritoie=4):
    """Torre tonda col cappello d'ardesia. verso: angolo del lato interno chiuso a graticcio."""
    cilindro(o, c, r * 1.05, r, z0, z1, col)
    g = r + 0.45
    n = max(round(cono / 0.55), 5)
    corona(o, c, r - 0.05, g, z1 - 0.12, [srgb('#3d3f41')])  # sotto la gronda, guarda in basso
    cilindro(o, c, g, 0.06, z1 - 0.12, z1 + cono, ARDESIA, cono / n, 0.6)
    top = Vector((c[0], c[1], z1 + cono))
    extra.tubo([top - Vector((0, 0, 0.2)), top + Vector((0, 0, 1.0))], 0.05, ORO, 6)
    extra.sfera(top + Vector((0, 0, 0.25)), (0.17, 0.17, 0.2), ORO, 2)
    if banderuola:
        for k in range(4):
            q = k * math.pi / 2
            extra.tubo([top + Vector((0.9 * (q < 3), 0, 1.0)) if False else top + Vector((0.15 + 0.75 * (k in (1, 2)), 0, 1.0 + 0.65 * (k in (2, 3)))),
                        top + Vector((0.15 + 0.75 * (k in (0, 1)), 0, 1.0 + 0.65 * (k in (1, 2))))], 0.035, ORO, 4)
    for k in range(feritoie):
        feritoia(c, r, k * math.tau / feritoie + 0.5, z1 - 2.6 - (k % 2) * 1.4)
    if verso is not None:
        d, l = Vector((math.cos(verso), math.sin(verso))), Vector((-math.sin(verso), math.cos(verso)))
        R = Matrix.Rotation(verso, 3, 'Z')
        q = lambda f, a, z: (*(Vector(c) + d * (r + f) + l * a), z)
        extra.scatola(q(-0.32, 0, z1 - 1.35), (0.7, 1.9, 2.4), INTONACO, R)
        for a in (-0.95, -0.32, 0.32, 0.95):
            extra.scatola(q(0.06, a, z1 - 1.35), (0.12, 0.16, 2.5), LEGNO, R)
        for z in (-2.5, -1.35, -0.2):
            extra.scatola(q(0.06, 0, z1 + z), (0.12, 2.0, 0.16), LEGNO, R)


# ================================================================ pianta, in punti della foto
T1, T2, T3, T4, T5, T6 = Q(112, 505), Q(585, 25), Q(755, 375), Q(738, 662), Q(708, 915), Q(205, 1190)
ANGOLO = Q(662, 1165)
MASTIO = Q(320, 680)

# ---------------------------------------------------------------- cinta esterna
e = Pietre()
muro(e, [T1, Q(168, 455), Q(235, 330), Q(362, 52), Q(430, 28), T2], 1.0, -6, [(0, 5.4), (0.5, 4.8), (0.8, 4.2), (1, 4.6)], rotto=0.12, seme=3)
muro(e, [T6, Q(215, 1110), Q(215, 820), Q(152, 600), T1], 1.0, -6, [(0, 5.2), (0.5, 5.0), (1, 5.6)], rotto=0.10, seme=4)
muro(e, [T3, Q(716, 450), T4, Q(705, 780), T5, Q(690, 965), ANGOLO], 1.0, -6, [(0, 3.4), (1, 3.1)], rotto=0.06, seme=5)
muro(e, [Q(598, 385), T3], 1.6, -5, [(0, 8.6), (1, 7.0)], rotto=0.3, seme=6, buchi=((5.0, 0.4, 1.6, 2.6, True),))
muro(e, [T2, Q(606, 135)], 0.9, -5, [(0, 4.6), (1, 1.0)], rotto=0.4, seme=7)
# muro del portone, con un arco vero e uno cieco
sud = [Q(520, 1150), ANGOLO + Vector((0, 0.9))]
muro(e, sud, 1.5, -3, [(0, 8.0), (0.8, 7.6), (0.82, 9.0), (1, 9.0)], rotto=0.2, seme=8, buchi=((5.9, 0.2, 2.5, 4.1, True),), riga=0.32, lungo=0.5)
muro(e, [T6, Q(520, 1150)], 1.1, -4, [(0, 5.4), (1, 6.4)], rotto=0.3, seme=9)
cilindro(e, ANGOLO, 1.9, 1.7, -6, 5.2, BASALTO, tappo=GHIAIA)
e.oggetto('mura_esterne')

dir_, fuori_s = (sud[1] - sud[0]).normalized(), None
nor = Vector((dir_.y, -dir_.x))
if nor.x < 0:
    nor = -nor
Rg = Matrix.Rotation(math.atan2(dir_.y, dir_.x), 3, 'Z')
sul = lambda s, f, z: Vector((*(sud[0] + dir_ * s + nor * f), z))
g_ = Pietre()
for s in (5.9, 2.9):  # ghiere degli archi a punta
    w, h = 2.5, 4.1
    prof = [(-w / 2, 0.2 + (h - w * 0.75) * k / 4) for k in range(5)] + [(-w / 2 * (1 - (k / 6) ** 1.6), 0.2 + h - w * 0.75 + w * 0.75 * k / 6) for k in range(1, 7)]
    prof += [(-x, z) for x, z in prof[:-1]][::-1]
    for (a, b), (c, d) in zip(prof, prof[1:]):
        ex = lambda x, z: (x * 1.36 if abs(x) > 0.01 else 0, z + 0.45 * max(0, (z - 2.4) / 1.9))
        (a1, b1), (c1, d1) = ex(a, b), ex(c, d)
        for f, verso in ((0.86, 1), (-0.86, -1)):
            q = [sul(s + a, f, b), sul(s + a1, f, b1), sul(s + c1, f, d1), sul(s + c, f, d)]
            n = (q[1] - q[0]).cross(q[2] - q[0])
            g_.faccia(q if n.to_2d().dot(nor * verso) > 0 else q[::-1], CALDA)
        q = [sul(s + a, 0.86, b), sul(s + c, 0.86, d), sul(s + c, -0.86, d), sul(s + a, -0.86, b)]
        g_.faccia(q, CALDA)
    if s == 2.9:
        P = [sul(s + a, 0.79, b) for a, b in prof]
        g_.faccia(P if (P[1] - P[0]).cross(P[5] - P[0]).to_2d().dot(nor) > 0 else P[::-1], [srgb('#77736a')])
        for k in range(26):  # pietre dell'arco cieco
            x, z = caso.uniform(-0.8, 0.8), caso.uniform(0.4, 3.0)
            q = [sul(s + x + i, 0.81, z + j) for i, j in ((-0.25, 0), (0.25, 0), (0.25, 0.3), (-0.25, 0.3))]
            g_.faccia(q if (q[1] - q[0]).cross(q[2] - q[0]).to_2d().dot(nor) > 0 else q[::-1], BASALTO)
g_.oggetto('archi_portone')
for k in range(7):  # cancello di legno, mezzo aperto
    extra.scatola(sul(5.0 + 0.0, 0.1 - k * 0.3, 1.9), (0.09, 0.2, 3.3), LEGNO, Rg)
for z in (0.7, 1.9, 3.1):
    extra.scatola(sul(5.0, -0.85, z), (0.12, 2.1, 0.16), FERRO, Rg)
extra.scatola(sul(4.4, 0.84, 5.5), (1.2, 0.2, 1.4), INTONACO, Rg, 0.04)  # stemma
extra.scatola(sul(4.4, 0.96, 5.5), (0.75, 0.12, 0.95), ORO, Rg, 0.1)

# ---------------------------------------------------------------- torri tonde
t = Pietre()
ang = lambda c, v: math.atan2(v[1] - c[1], v[0] - c[0])
torre(t, T1, 2.75, -9, 9.6, 4.9, banderuola=False)
torre(t, T2, 2.3, -9, 7.6, 4.4, verso=ang(T2, Q(450, 250)))
torre(t, T3, 2.9, -9, 9.4, 5.2, banderuola=True)
torre(t, T4, 1.75, -8, 6.0, 3.3, verso=ang(T4, Q(600, 640)), feritoie=3)
torre(t, T5, 1.75, -8, 6.0, 3.3, verso=ang(T5, Q(600, 900)), feritoie=3)
torre(t, T6, 2.3, -9, 7.8, 4.6)
t.oggetto('torri')

# ---------------------------------------------------------------- mastio
m = Pietre()
R0, R1, ZB, ZC = 5.55, 5.15, CORTE - 5, CORTE + 25
cilindro(m, MASTIO, R0, R1, ZB, ZC, CALDA, 0.36, 0.6)
cilindro(m, MASTIO, R1 - 0.75, R1 - 0.75, ZC - 1.15, ZC, CALDA, 0.4, 0.8, dentro=True)
corona(m, MASTIO, R1, R1 - 0.75, ZC, CHIARA)
m.faccia([(MASTIO.x + (R1 - 0.7) * math.cos(i * math.tau / 32), MASTIO.y + (R1 - 0.7) * math.sin(i * math.tau / 32), ZC - 1.15) for i in range(32)], GHIAIA)
corona(m, MASTIO, R1 + 0.05, R1 - 0.1, ZC - 2.0, CALDA)
m.oggetto('mastio')
c = Vector((MASTIO.x, MASTIO.y))
extra.pelle([[(c.x + x, c.y + y, z) for y, z in ((1.0, ZC - 1.2), (3.6, ZC - 1.2), (3.6, ZC + 0.9), (3.1, ZC + 1.0))] for x in (-0.95, 0.95)], INTONACO)
extra.scatola((c.x, c.y + 3.7, ZC - 0.2), (1.1, 0.2, 1.7), BUIO)
extra.tubo([(c.x - 4.2, c.y - 0.6, ZC - 1.1), (c.x - 4.2, c.y - 0.6, ZC + 6.0)], 0.07, INTONACO, 8)
extra.sfera((c.x - 4.2, c.y - 0.6, ZC + 6.1), (0.13, 0.13, 0.13), ORO, 1)
for a in range(3):  # cannocchiali
    q = a * 2.1 - 1.9
    p = c + Vector((math.cos(q), math.sin(q))) * 3.9
    extra.tubo([(p.x, p.y, ZC - 1.15), (p.x, p.y, ZC + 0.15)], 0.06, FERRO, 6)
    extra.scatola((p.x, p.y, ZC + 0.28), (0.6, 0.22, 0.24), FERRO, Matrix.Rotation(q, 3, 'Z'), 0.04)
for a, z in ((-1.9, 22.5), (-1.3, 12.5), (-0.5, 17.0), (0.6, 21.5), (1.7, 14.0), (2.6, 20.0), (-2.6, 16.0), (3.6, 9.0), (-1.55, 7.5)):
    feritoia(c, R0 + (R1 - R0) * (z - ZB) / (ZC - ZB), a, z, 0.4, 1.25)
for a in range(10):  # buchi delle travi del cantiere
    feritoia(c, R0 - 0.02, a * 0.628 + 0.2, 13.0 + 5.2 * (a % 2), 0.28, 0.28)

# ---------------------------------------------------------------- castello interno
i_ = Pietre()
B0 = -2.0
W = lambda *P: [Q(*p) for p in P]
# il corpo a punta della cappella, alto e rotto, con le cimase d'ardesia
muro(i_, W((232, 585), (300, 440), (372, 300)), 1.7, B0, [(0, 9.4), (0.2, 7.6), (0.5, 8.6), (0.75, 9.8), (1, 12.6)], rotto=0.55, seme=11, buchi=((9.0, 6.0, 0.9, 1.3),))
PUNTA = W((372, 300), (440, 188), (487, 152), (530, 172), (570, 262))
for _ in range(2):  # la punta della cappella è tonda
    PUNTA = [PUNTA[0]] + [p for a, b in zip(PUNTA, PUNTA[1:]) for p in (a.lerp(b, 0.25), a.lerp(b, 0.75))] + [PUNTA[-1]]
muro(i_, PUNTA, 2.3, B0, [(0, 13.4), (0.15, 16.6), (0.62, 17.0), (0.78, 15.4), (0.8, 13.6), (1, 12.8)],
     CHIARA, rotto=0.35, passo=3.0, seme=12, sopra=CIMASA, buchi=((3.6, 9.4, 1.0, 1.7), (8.6, 10.2, 1.0, 1.9, True), (14.0, 9.2, 1.1, 1.6)))
muro(i_, W((570, 262), (592, 340), (594, 400)), 1.8, B0, [(0, 12.4), (0.5, 11.6), (0.52, 9.6), (1, 9.0)], CHIARA, rotto=0.4, seme=13, sopra=CIMASA, buchi=((2.8, 7.4, 1.2, 1.5),))
muro(i_, W((372, 300), (420, 290), (440, 262)), 1.3, B0, [(0, 12.4), (1, 9.0)], CHIARA, rotto=0.7, seme=14)
muro(i_, W((440, 262), (478, 268), (520, 262), (570, 262)), 1.3, B0, [(0, 9.0), (0.3, 7.2), (0.6, 10.5), (1, 12.2)], CHIARA, rotto=0.6, passo=1.5, seme=15, buchi=((4.0, 4.2, 1.2, 2.3, True),))
muro(i_, W((466, 170), (474, 225), (478, 268)), 1.1, B0, [(0, 16.0), (0.5, 13.5), (1, 8.0)], CHIARA, rotto=0.6, seme=16)
# ala est
muro(i_, W((594, 400), (588, 640), (557, 780), (546, 900), (520, 1085), (520, 1150)), 1.5, B0, [(0, 9.0), (0.25, 7.4), (0.5, 7.2), (0.6, 8.8), (0.8, 9.6), (1, 8.2)],
     rotto=0.45, seme=17, buchi=tuple((x, 5.0, 1.1, 1.6) for x in (5, 9.5, 14, 27, 32)))
muro(i_, W((478, 268), (470, 375), (452, 590), (444, 762), (526, 766)), 1.0, B0, [(0, 7.6), (0.25, 7.0), (0.6, 6.6), (1, 5.4)], rotto=0.6, seme=18, buchi=((9.0, 4.1, 1.3, 2.2),))
for k, (a, b, z) in enumerate((((470, 372), (592, 372), 7.6), ((462, 476), (590, 480), 5.6), ((454, 582), (588, 582), 5.4))):
    muro(i_, W(a, b), 0.9, B0, [(0, z), (0.4, z - 0.8), (1, z + 0.5)], rotto=0.5, seme=20 + k)
# lato del paese e blocco verso il portone
muro(i_, W((262, 740), (285, 800), (300, 830), (287, 960), (280, 1095)), 1.5, B0, [(0, 6.4), (0.3, 7.4), (0.5, 7.0), (0.52, 9.6), (0.8, 10.2), (1, 9.8)], rotto=0.55, seme=24, buchi=((15, 6.4, 1.0, 1.5),))
muro(i_, W((280, 1095), (400, 1096), (525, 1092)), 1.5, B0, [(0, 10.2), (0.35, 9.8), (0.37, 8.0), (1, 9.4)], rotto=0.45, seme=25, buchi=((4.5, 6.5, 1.0, 1.5), (10.5, 5.8, 1.0, 1.5)))
muro(i_, W((287, 978), (400, 982), (525, 990)), 1.2, B0, [(0, 9.4), (0.3, 7.6), (0.7, 6.4), (1, 8.4)], rotto=0.7, seme=26, buchi=((8.0, 4.0, 1.4, 2.4, True),))
muro(i_, W((440, 975), (445, 890), (485, 830), (545, 815)), 0.8, B0, [(0, 5.4), (0.5, 5.0), (1, 6.0)], CALDA, rotto=0.4, seme=27)
# tramezzi tra le due cinte e terrazze sul lato della foresta
muro(i_, W((152, 575), (240, 584)), 1.0, B0, [(0, 5.6), (1, 7.4)], rotto=0.2, seme=28, buchi=((3.0, 0.1, 1.2, 2.3, True),))
muro(i_, W((658, 520), (652, 640), (636, 820), (560, 826)), 0.8, B0, [(0, 2.6), (1, 3.4)], rotto=0.15, seme=29)
muro(i_, W((610, 640), (640, 648)), 0.8, B0, 3.4, rotto=0.3, seme=30)
for k in range(12):  # scala di pietra verso la cappella
    p, q = Q(446, 420 - k * 9), Q(462, 420 - k * 9)
    for z in (CORTE + (k + 1) * 0.22,):
        a, b, d = p, q, 0.62
        P = [(a.x - d, a.y, z), (a.x, a.y, z), (b.x, b.y, z), (b.x - d, b.y, z)]
        i_.faccia(P, CHIARA)
        i_.faccia([(a.x, a.y, z - 0.24), (b.x, b.y, z - 0.24), (b.x, b.y, z), (a.x, a.y, z)], CHIARA)
i_.oggetto('castello_interno')

# ---------------------------------------------------------------- la casa col tetto d'ardesia
h = Pietre()
x0, x1, y0, y1 = Q(558, 862).x, Q(558, 1040).x, Q(558, 862).y, Q(642, 862).y
extra.scatola(((x0 + x1) / 2, (y0 + y1) / 2, 1.6), (x1 - x0 - 0.6, y1 - y0 - 0.6, 3.6), INTONACO)
for k in range(9):
    x = x0 + 0.35 + (x1 - x0 - 0.7) * k / 8
    extra.scatola((x, y1 - 0.28, 1.7), (0.18, 0.12, 3.4), LEGNO)
for z in (0.9, 2.1, 3.3):
    extra.scatola(((x0 + x1) / 2, y1 - 0.28, z), (x1 - x0 - 0.6, 0.12, 0.16), LEGNO)
for k in (1, 3, 5, 7):
    extra.scatola((x0 + 0.35 + (x1 - x0 - 0.7) * (k + 0.5) / 8, y1 - 0.3, 1.5), (0.85, 0.1, 1.05), BUIO)
zg, zs, r_ = 3.3, 6.0, 1.9
ym = (y0 + y1) / 2
ang4 = [(x0, y0, zg), (x1, y0, zg), (x1, y1, zg), (x0, y1, zg)]
colmo = [(x0 + r_, ym, zs), (x1 - r_, ym, zs)]


def falda(a, b, c, d, nu, nv):
    a, b, c, d = map(Vector, (a, b, c, d))
    for j in range(nv):
        for i in range(nu):
            P = [a.lerp(b, u).lerp(d.lerp(c, u), v) for u, v in ((i / nu, j / nv), ((i + 1) / nu, j / nv), ((i + 1) / nu, (j + 1) / nv), (i / nu, (j + 1) / nv))]
            h.faccia(P, ARDESIA)


falda(ang4[0], ang4[1], colmo[1], colmo[0], 18, 7); falda(ang4[2], ang4[3], colmo[0], colmo[1], 18, 7)
falda(ang4[1], ang4[2], colmo[1], colmo[1], 9, 7); falda(ang4[3], ang4[0], colmo[0], colmo[0], 9, 7)
h.faccia(ang4[::-1], [srgb('#3d3f41')])
h.oggetto('casa_tetto')
extra.scatola((x0 + 4.0, ym - 0.6, 6.0), (0.7, 0.7, 1.8), INTONACO, smusso=0.03)

# ---------------------------------------------------------------- terreno dentro le mura, roccia della cappella
s_ = Pietre()


def dentro(P, x, y):
    k = False
    for a, b in zip(P, P[1:] + P[:1]):
        if (a.y > y) != (b.y > y) and x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x:
            k = not k
    return k


ALTO_ = W((232, 585), (300, 440), (372, 300), (440, 188), (487, 152), (530, 172), (570, 262), (594, 400), (588, 640), (557, 780), (546, 900), (520, 1090), (280, 1095), (287, 960), (300, 830), (262, 740), (236, 660))
BASSO = [T1, *W((168, 455), (235, 330), (362, 52), (430, 28)), T2, *W((640, 190), (690, 330)), T3, T4, T5, ANGOLO, Q(520, 1150), T6, *W((215, 1110), (215, 820), (152, 600))]
u = 0.8
for a in range(-52, 52):
    for b in range(-32, 28):
        x, y = a * u, b * u
        for P, z in ((ALTO_, CORTE), (BASSO, 0.0)):
            if dentro(P, x + u / 2, y + u / 2):
                strada = y > 9 if z == 0 else (x > 6 and y > -3)
                s_.faccia([(x, y, z), (x + u, y, z), (x + u, y + u, z), (x, y + u, z)], GHIAIA if strada else ERBA)
                break
s_.oggetto('cortili')
ro = Pietre()
for k in range(46):  # spuntoni di basalto sotto la cappella
    g = k / 45
    P = W((330, 385), (372, 300), (440, 188), (487, 152), (545, 190))
    l = g * 4
    n = min(int(l), 3)
    p = P[n].lerp(P[n + 1], l - n)
    v_ = (p - Q(470, 420)).normalized()
    p = p + v_ * caso.uniform(0.7, 2.6)
    r, hh = caso.uniform(1.0, 2.1), caso.uniform(0.4, 2.3)
    A = [Vector((p.x + r * caso.uniform(0.7, 1.2) * math.cos(j * math.tau / 7), p.y + r * caso.uniform(0.7, 1.2) * math.sin(j * math.tau / 7), -1.5)) for j in range(7)]
    c_ = Vector((p.x, p.y, 0)) - Vector((*v_, 0)) * 0.5
    B = [Vector((c_.x + (q.x - p.x) * 0.55, c_.y + (q.y - p.y) * 0.55, hh * caso.uniform(0.7, 1.1))) for q in A]
    for j in range(7):
        ro.faccia([A[j], A[(j + 1) % 7], B[(j + 1) % 7], B[j]], BASALTO, 0.2)
    ro.faccia(B, BASALTO)
ro.oggetto('roccia')

# ---------------------------------------------------------------- muro basso del recinto esterno, lungo la strada che sale
b_ = Pietre()
J = [ANGOLO] + [Vector(v) for v in ((43, 14.6), (51.5, 12.4), (58, 8.6), (63.5, 2), (66, -5), (64, -15), (55, -23), (45, -29.5))]
GI = J[:]
for _ in range(2):
    GI = [GI[0]] + [p for a, b in zip(GI, GI[1:]) for p in (a.lerp(b, 0.25), a.lerp(b, 0.75))] + [GI[-1]]
muro(b_, GI, 0.8, -7, [(0, 1.6), (0.3, 0.6), (0.7, -0.6), (1, -2.2)], rotto=0.12, seme=33)
muro(b_, [Vector((47, -21)), Vector((48.5, -19.5))], 1.4, -6, 4.2, rotto=1.0, passo=0.6, seme=34)  # il moncone isolato
b_.oggetto('recinto_strada')
extra.oggetto('legni_e_ferri', CAST)

# ================================================================ vista: collina, bosco, persone (non si esporta)
luce_e_camera((-16, -112, 2), (3, 0, 7.5), 36, cielo='#7fb4e2', forza=3.6, inclina=(54, 0, -42))
vista = bpy.data.collections['Vista']


def colle(x, y):
    q = math.hypot((x - 9) / 60, (y + 2) / 27)
    d = max(q - 1, 0) * 27 / max(q, 1) * q
    return -0.35 - 0.5 * d * min(1, d / 12) - 1.2 * min(1, max(0, (x - 36) / 20)) if d < 90 else -45.35 - 1.2 * min(1, max(0, (x - 36) / 20))


n, passo = 100, 6.0
V = [(i * passo - 300, j * passo - 300) for j in range(n + 1) for i in range(n + 1)]
co = Pezzo().aggiungi([(x, y, colle(x, y)) for x, y in V], [[j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i] for j in range(n) for i in range(n)],
                      materiale('collina', '#6c8a45', 0.95))
co.oggetto('collina', vista)
Pezzo().aggiungi([(-3000, -3000, -46), (3000, -3000, -46), (3000, 3000, -46), (-3000, 3000, -46)], [[0, 1, 2, 3]], materiale('campi', '#8aa35c', 0.95)).oggetto('campi', vista)
modelli = []
for k, colore in enumerate(('#4a7233', '#5c833c', '#3e6330', '#6f8a3a')):
    p = Pezzo()
    p.tubo([(0, 0, -1), (0, 0, 4)], 0.25, materiale('tronco', '#57462f', 0.95), 5)
    for j in range(8):
        a, d = j * 2.4, 1.7 * (j > 0)
        p.sfera((d * math.cos(a), d * math.sin(a), 4.5 + 3.4 * caso.random()), (2.0, 2.0, 1.8), materiale(f'fronda_{k}', colore, 0.95), 1)
    modelli.append(p.mesh(f'albero_{k}'))
fatti = 0
while fatti < 2300:
    x, y = caso.uniform(-190, 200), caso.uniform(-150, 170)
    q = math.hypot((x - 9) / 60, (y + 2) / 27)
    if q < (1.12 if y > 0 or x < -20 else 1.3) or (y < -95 and abs(x + 16) < 25):
        continue
    ob = bpy.data.objects.new('albero', caso.choice(modelli))
    k = caso.uniform(0.7, 1.25) * (0.55 if q < 1.6 else 1)
    ob.location, ob.scale, ob.rotation_euler = (x, y, colle(x, y)), (k, k, k), (0, 0, caso.random() * 6)
    vista.objects.link(ob)
    fatti += 1
stoffa = materiale('persona', '#2d4d7c', 0.8)
pp = sul(5.4, 3.0, 0)
for nome, x, y, z in (('persona_1m75', -6, -20.5, colle(-6, -20.5) - 0.2), ('persona_mastio', c.x - 1.0, c.y - 3.9, ZC - 1.15), ('persona_portone', pp.x, pp.y, -0.35)):
    q = Pezzo()
    for l in (-1, 1):
        q.tubo([(x + l * 0.11, y, z), (x + l * 0.09, y, z + 0.92)], 0.085, stoffa); q.tubo([(x + l * 0.23, y, z + 1.44), (x + l * 0.3, y, z + 0.87)], 0.055, stoffa)
    q.sfera((x, y, z + 1.17), (0.22, 0.14, 0.36), stoffa, 2).sfera((x, y, z + 1.63), (0.1, 0.11, 0.125), stoffa, 2)
    q.oggetto(nome, vista)

# ---------------------------------------------------------------- controlli
bpy.context.view_layer.update()
tri, su = {}, []
for ob in CAST.objects:
    ob.data.calc_loop_triangles()
    tri[ob.name] = len(ob.data.loop_triangles)
    su += [q.co for q in ob.data.vertices]
for nome in ('mastio', 'torri', 'cortili'):  # le facce colorate guardano fuori
    for f in bpy.data.objects[nome].data.polygons:
        if nome == 'cortili':
            assert f.normal.z > 0.9
        elif nome == 'mastio' and abs(f.normal.z) < 0.3 and (f.center.to_2d() - MASTIO).length > R1 - 0.3:
            assert f.normal.to_2d().dot(f.center.to_2d() - MASTIO) > 0, 'mastio rovesciato'
assert abs(ZC - CORTE - 25) < 1e-6
print('triangoli', sum(tri.values()), tri)
print('largo', [round(f(q[i] for q in su), 1) for i in range(3) for f in (min, max)])
for schermo in bpy.data.screens:
    for area in schermo.areas:
        if area.type == 'VIEW_3D':
            area.spaces[0].shading.type = 'MATERIAL'
            area.spaces[0].region_3d.view_perspective = 'CAMERA'
            area.spaces[0].clip_end = 3000
if '--prova' not in sys.argv:
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(QUI, 'castello-nuerburg.blend'), compress=True)
