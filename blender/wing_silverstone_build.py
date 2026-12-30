# Oggetti tipici delle piste (docs/oggetti-piste.md): The Wing, i box nuovi di Silverstone col tetto piegato.
#   blender -b --factory-startup --python blender/wing_silverstone_build.py
# Scrive blender/wing-silverstone.blend. Facciata dei box verso -Y, punta (lato Club) a +X, z = 0 a terra, metri.
import math
import os
import random
import sys

import bpy
from mathutils import Matrix, Vector

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
from kart_attrezzi import Pezzo, luce_e_camera, materiale, pulisci, raccolta, scritta, srgb  # noqa: E402

pulisci()
WING = raccolta('The Wing')
caso = random.Random(2011)
PANN = materiale('wing_pannelli', '#c9cccd', 0.45, 0.1, vertici=True)
VETRO = materiale('wing_vetro', '#24434a', 0.12, 0.35, vertici=True)
BIANCO = materiale('wing_bordo', '#f2f3f2', 0.35)
ROSSO = materiale('wing_rosso', '#b5231f', 0.5)
NERO = materiale('wing_nero', '#1b1e21', 0.6)
ACCIAIO = materiale('wing_acciaio', '#b9bec1', 0.35, 0.6)
SCURE = materiale('wing_lettere', '#8e9a9e', 0.4, 0.4)
LUCE = materiale('wing_luci', '#fff3d6', 0.5, luce=2.0)
GRIGI = [srgb(c) for c in ('#c6c9ca', '#bfc3c5', '#cdd0d0')]
TETTO = [srgb(c) for c in ('#8f9599', '#888e92', '#969ca0')]
MEMBRANA = [srgb(c) for c in ('#565c62', '#535960')]
SOTTO = [srgb(c) for c in ('#33373b', '#2f3337')]
CREMA = [srgb(c) for c in ('#d6d0c2', '#cfc9bb', '#dcd6c8')]
ANTRA = [srgb(c) for c in ('#2b2e31', '#303437', '#27292c')]
VERDI = [srgb(c) for c in ('#24434a', '#2b5058', '#1f3a42', '#325b62', '#1b3238')]


class Lastre:
    def __init__(s, mat):
        s.mat, s.v, s.f, s.c = mat, [], [], []

    def q(s, P, col, verso=None, var=0.03):
        P = [Vector(p) for p in P]
        if verso is not None and (P[1] - P[0]).cross(P[-1] - P[0]).dot(Vector(verso)) < 0:
            P.reverse()
        k = len(s.v)
        s.v += P
        s.f.append(list(range(k, k + len(P))))
        g = 1 + caso.uniform(-var, var)
        c = caso.choice(col)
        s.c += [tuple(min(x * g, 1) for x in c)] * len(P)

    def oggetto(s, nome):
        return Pezzo().aggiungi(s.v, s.f, s.mat).oggetto(nome, WING, liscio=0, colori=s.c)


# ================================================================ il tetto: stazioni piegate, tre punti l'una (pista, mezzo, paddock)
YP, YB, MEZZO = -18.5, 17.5, 0.62
ST = [((-196, 19.0), (-194, 17.0), (-188, 14.6)), ((-166, 15.2), (-160, 16.0), (-150, 14.4)), ((-72, 17.8), (-84, 17.6), (-96, 15.6)),
      ((-50, 15.3), (-58, 16.0), (-70, 14.4)), ((4, 15.4), (-8, 16.2), (-22, 14.6)), ((44, 22.6), (28, 22.4), (14, 18.4)),
      ((82, 15.2), (72, 16.4), (58, 14.6)), ((104, 17.4), (110, 17.6), (116, 15.8)), ((171, 15.0), (162, 15.6), (150, 14.2)),
      ((192, 30.0), (199, 25.6), (195, 13.4))]


def staz(t):  # stazioni alla fascia t (0 = pista, 1 = paddock)
    a, b, g = (0, 1, t / MEZZO) if t <= MEZZO else (1, 2, (t - MEZZO) / (1 - MEZZO))
    return [(s[a][0] + (s[b][0] - s[a][0]) * g, s[a][1] + (s[b][1] - s[a][1]) * g) for s in ST]


def quota(x, y):
    P = staz(min(max((y - YP) / (YB - YP), 0), 1))
    for (a, za), (b, zb) in zip(P, P[1:]):
        if x <= b or b == P[-1][0]:
            return za + (zb - za) * (x - a) / (b - a)


def punto(i, g, t, giu=0.0):  # campata i, frazione g, fascia t
    P = staz(t)
    (a, za), (b, zb) = P[i], P[i + 1]
    return Vector((a + (b - a) * g, YP + (YB - YP) * t, za + (zb - za) * g - giu))


sopra, sotto = Lastre(PANN), Lastre(PANN)
FASCE = [0, 0.06, 0.34, MEZZO, 0.94, 1]
for i in range(len(ST) - 1):
    punta = i == len(ST) - 2
    n = max(round((ST[i + 1][0][0] - ST[i][0][0]) / 3), 6)
    for k in range(n):
        F_ = [0, 0.06] + [0.06 + 0.056 * q for q in range(1, 11)] + [MEZZO + 0.053 * q for q in range(1, 7)] + [1] if punta else FASCE  # la punta è storta: fasce fitte
        for j, (t, u) in enumerate(zip(F_, F_[1:])):
            g, h = k / n, (k + 1) / n
            P = [punto(i, g, t), punto(i, h, t), punto(i, h, u), punto(i, g, u)]
            campo = 0 < j < len(F_) - 2 and 0 < k < n - 1 and k % 6 != 5
            sopra.q(P, MEMBRANA if campo else TETTO, (0, 0, 1))
            orlo = j in (0, len(F_) - 2) or (punta and k > n - 2) or (i == 0 and k == 0)
            sotto.q([p - Vector((0, 0, 1.55)) for p in P], CREMA if punta and not orlo else SOTTO, (0, 0, -1))
sopra.oggetto('tetto_sopra')
sotto.oggetto('tetto_sotto')

giro = [punto(i, 0, 0) for i in range(len(ST) - 1)] + [punto(len(ST) - 2, 1, 0), punto(len(ST) - 2, 1, MEZZO)] + [punto(i, 1, 1) for i in range(len(ST) - 2, -1, -1)] + [punto(0, 0, 1), punto(0, 0, MEZZO)]
bordo, filo = Pezzo(), Pezzo()
N = len(giro)


def spigoli(d):  # contorno spostato verso dentro di d, in pianta
    R = []
    for k in range(N):
        a, b, c = giro[k - 1], giro[k], giro[(k + 1) % N]
        D = [(b - a).to_2d().normalized(), (c - b).to_2d().normalized()]
        m = Vector((-D[0].y, D[0].x)) + Vector((-D[1].y, D[1].x))
        m /= max(m.dot(Vector((-D[1].y, D[1].x))), 0.6)
        R.append(Vector((b.x + m.x * d, b.y + m.y * d, b.z)))
    return R


A, B, C, D_ = spigoli(-0.35), spigoli(-0.15), spigoli(0.25), spigoli(0.45)
sp = lambda P, z: [p + Vector((0, 0, z)) for p in P]
for p_, mat, L in ((bordo, BIANCO, [sp(spigoli(0.5), 0.12), sp(B, 0.12), sp(A, -0.1), sp(A, -0.75), sp(C, -1.15)]), (filo, ROSSO, [sp(C, -1.15), sp(D_, -1.6)])):
    V = [v for r in L for v in r]
    p_.aggiungi(V, [[r * N + k, (r + 1) * N + k, (r + 1) * N + (k + 1) % N, r * N + (k + 1) % N] for r in range(len(L) - 1) for k in range(N)], mat)
bordo.oggetto('bordo_bianco', WING, liscio=0)
filo.oggetto('filo_rosso', WING, liscio=0)

# ================================================================ corpo: box, fascia, vetrata
muri, vetri, ferri = Lastre(PANN), Lastre(VETRO), Pezzo()
X0, X1, SVOLTA = -186.0, 176.0, 27.0  # a destra della svolta il primo piano sporge con la fila di finestre
G0 = 164.0
PASSO = (G0 - (X0 + 4)) / 41


def parete(o, y, x0, x1, z0, z1, col, verso, dx=3.0, dz=1.1):
    """Parete lungo x a pannelli. z1: numero, oppure 'tetto'."""
    n = max(round((x1 - x0) / dx), 1)
    for k in range(n):
        a, b = x0 + (x1 - x0) * k / n, x0 + (x1 - x0) * (k + 1) / n
        ta, tb = (quota(a, y) - 1.5, quota(b, y) - 1.5) if z1 == 'tetto' else (z1, z1)
        m = max(round((max(ta, tb) - z0) / dz), 1)
        for j in range(m):
            f = lambda t, q: z0 + (t - z0) * q / m
            o.q([(a, y, f(ta, j)), (b, y, f(tb, j)), (b, y, f(tb, j + 1)), (a, y, f(ta, j + 1))], col, (0, verso, 0))


def testata(o, x, y0, y1, z0, z1, col, verso, dy=3.0, dz=1.1):
    n = max(round((y1 - y0) / dy), 1)
    for k in range(n):
        a, b = y0 + (y1 - y0) * k / n, y0 + (y1 - y0) * (k + 1) / n
        ta, tb = (quota(x, a) - 1.5, quota(x, b) - 1.5) if z1 == 'tetto' else (z1, z1)
        m = max(round((max(ta, tb) - z0) / dz), 1)
        for j in range(m):
            f = lambda t, q: z0 + (t - z0) * q / m
            o.q([(x, a, f(ta, j)), (x, b, f(tb, j)), (x, b, f(tb, j + 1)), (x, a, f(ta, j + 1))], col, (verso, 0, 0))


def montanti(y, x0, x1, z0, verso, dx=3.0, quote=(), z1=None):
    n = max(round((x1 - x0) / dx), 1)
    for k in range(n + 1):
        x = x0 + (x1 - x0) * k / n
        zt = z1 or quota(x, y) - 1.5
        ferri.scatola((x, y + verso * 0.07, (z0 + zt) / 2), (0.1, 0.16, zt - z0), ACCIAIO)
    for z in quote:
        ferri.scatola(((x0 + x1) / 2, y + verso * 0.06, z), (x1 - x0, 0.12, 0.08), ACCIAIO)


def ringhiera(P, alta=1.1, mat=ACCIAIO):
    P = [Vector(p) for p in P]
    for a, b in zip(P, P[1:]):
        n = max(round((b - a).length / 2.6), 1)
        for h in (alta, alta * 0.62, alta * 0.25):
            ferri.tubo([a + Vector((0, 0, h)), b + Vector((0, 0, h))], 0.03, mat, 4)
        for k in range(n + 1):
            q = a.lerp(b, k / n)
            ferri.tubo([q, q + Vector((0, 0, alta))], 0.035, mat, 4)


piano = lambda x0, x1, y0, y1, z, col, su=1: muri.q([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], col, (0, 0, su))
YG, YF, YV, YR = -13.0, -16.6, -12.6, 13.0  # box, fascia sporgente, vetrata, retro
# --- box
for n in range(41):
    b = G0 - n * PASSO
    a = b - PASSO
    c = (a + b) / 2
    w = PASSO / 2 - 0.55
    for x in (a, b - 0.55):
        muri.q([(x, YG, 0), (x + 0.55, YG, 0), (x + 0.55, YG, 4.8), (x, YG, 4.8)], ANTRA, (0, -1, 0))
    muri.q([(a, YG, 3.9), (b, YG, 3.9), (b, YG, 4.8), (a, YG, 4.8)], ANTRA, (0, -1, 0))
    chiuso = n % 7 == 5
    if chiuso:  # serranda giù
        for j in range(8):
            muri.q([(c - w, YG + 0.2, j * 0.49), (c + w, YG + 0.2, j * 0.49), (c + w, YG + 0.2, (j + 1) * 0.49), (c - w, YG + 0.2, (j + 1) * 0.49)], ANTRA, (0, -1, 0), 0.12)
    else:  # dentro si vede il box, chiaro e illuminato
        CH = [srgb('#d5d8d8')]
        muri.q([(c - w, -4, 0), (c + w, -4, 0), (c + w, -4, 3.9), (c - w, -4, 3.9)], CH, (0, -1, 0))
        for s_ in (-1, 1):
            muri.q([(c + s_ * w, YG, 0), (c + s_ * w, -4, 0), (c + s_ * w, -4, 3.9), (c + s_ * w, YG, 3.9)], CH, (-s_, 0, 0))
        piano(c - w, c + w, YG, -4, 0.03, [srgb('#8b9194')])
        piano(c - w, c + w, YG, -4, 3.88, CH, -1)
        for y in (-10.5, -7):
            ferri.scatola((c, y, 3.8), (3.4, 0.16, 0.08), LUCE)
        ferri.scatola((c, YG + 0.35, 3.72), (2 * w, 0.4, 0.36), NERO)
    ferri.scatola((c - 0.4, YG - 0.06, 4.33), (3.4, 0.1, 0.62), NERO)
    scritta(f'numero_{n + 1}', str(n + 1), BIANCO, WING, (b - 1.35, YG - 0.04, 4.34), (math.pi / 2, 0, 0), 0.62, None)
parete(muri, YG, X0, X0 + 4.01, 0, 4.8, GRIGI, -1)
parete(muri, YG, G0, X1, 0, 4.8, GRIGI, -1)
# --- fascia chiara che sporge sopra i box
piano(X0, X1, YF, YG, 4.8, SOTTO, -1)
parete(muri, YF, X0, X1, 4.8, 7.2, GRIGI, -1, 3.0, 1.2)
piano(X0, SVOLTA, YF, YV, 7.0, [srgb('#9a9d9d')])
muri.q([(X0, YF + 0.25, 7.2), (SVOLTA, YF + 0.25, 7.2), (SVOLTA, YF, 7.2), (X0, YF, 7.2)], GRIGI, (0, 0, 1))
parete(muri, YF + 0.25, X0, SVOLTA, 7.0, 7.2, GRIGI, 1, 6)
ringhiera([(X0 + 0.2, YF + 0.12, 7.2), (SVOLTA, YF + 0.12, 7.2)], 0.75)
parete(vetri, YV, X0 + 1.5, SVOLTA, 7.0, 'tetto', VERDI, -1, 3.0, 2.3)
montanti(YV, X0 + 1.5, SVOLTA, 7.0, -1, 3.0, (9.4, 11.8))
# --- a destra: fila di finestre, altra fascia, terrazza e vetrata alta
parete(vetri, YF + 0.35, SVOLTA + 6, X1, 7.2, 9.0, VERDI, -1, 2.4, 1.8)
montanti(YF + 0.35, SVOLTA + 6, X1, 7.2, -1, 2.4, (), 9.0)
piano(SVOLTA, X1, YF, YF + 0.35, 7.2, GRIGI)
piano(SVOLTA, X1, YF, YF + 0.35, 9.0, GRIGI, -1)
parete(muri, YF, SVOLTA, SVOLTA + 6, 7.2, 9.0, GRIGI, -1)
parete(muri, YF, SVOLTA, X1, 9.0, 11.0, GRIGI, -1, 3.0, 1.0)
piano(SVOLTA, X1, YF, YV, 10.7, [srgb('#9a9d9d')])
parete(muri, YF + 0.25, SVOLTA, X1, 10.7, 11.0, GRIGI, 1, 6)
testata(muri, SVOLTA, YF, YV, 7.0, 11.0, GRIGI, -1)
ringhiera([(SVOLTA + 0.2, YF + 0.12, 11.0), (X1 - 0.2, YF + 0.12, 11.0)], 0.75)
parete(vetri, YV, SVOLTA, X1 - 4, 10.7, 'tetto', VERDI, -1, 3.0, 2.0)
montanti(YV, SVOLTA, X1 - 4, 10.7, -1, 3.0, (12.9,))
testata(vetri, X1 - 4, YV, YR, 9.6, 'tetto', VERDI, 1, 3.0, 2.2)
# --- lettere sulla vetrata sotto il colmo, traliccio rosso e bianco
scritta('silverstone', 'SILVERSTONE', SCURE, WING, (50, YV - 0.3, 14.4), (math.pi / 2, 0, 0), 3.3, 29)
for k, (x0, z0, x1, z1) in enumerate(((22, 7.1, 25, 18), (28, 11, 25, 18), (22, 7.1, 27.5, 14.4), (25, 18, 35, 19.4), (28, 11, 35, 19.4), (28, 11, 31, 18.8), (22, 7.1, 21, 16.4), (25, 18, 21, 16.4))):
    ferri.tubo([(x0, YV - 1.6, z0), (x1, YV - 1.6, z1)], 0.17, ROSSO if k in (0, 2, 6) else BIANCO, 8)
for x in range(-180, 170, 12):  # puntoni bianchi sotto lo sbalzo
    if not 14 < x < 74:
        z0 = 7.0 if x < SVOLTA else 10.7
        ferri.tubo([(x, YV - 1.0, z0), (x, YV - 1.6, quota(x, YV - 1.6) - 1.5)], 0.16, BIANCO, 8)
# --- retro, verso il paddock
for n in range(41):
    b = G0 - n * PASSO
    a, c = b - PASSO, b - PASSO / 2
    muri.q([(c - 2.6, YR + 0.05, 0), (c + 2.6, YR + 0.05, 0), (c + 2.6, YR + 0.05, 3.6), (c - 2.6, YR + 0.05, 3.6)], ANTRA, (0, 1, 0), 0.1)
parete(muri, YR, X0, X1, 0, 5.4, GRIGI, 1, 3.0, 1.35)
parete(vetri, YR, X0, X1, 5.4, 7.6, VERDI, 1, 2.4, 2.2)
montanti(YR, X0, X1, 5.4, 1, 4.8, (), 7.6)
parete(muri, YR + 1.6, X0, X1, 7.6, 9.6, GRIGI, 1, 3.0, 1.0)
piano(X0, X1, YR, YR + 1.6, 7.6, SOTTO, -1)
piano(X0, X1, YR, YR + 1.6, 9.6, [srgb('#9a9d9d')])
parete(vetri, YR, X0 + 1.5, X1 - 4, 9.6, 'tetto', VERDI, 1, 3.0, 2.2)
montanti(YR, X0 + 1.5, X1 - 4, 9.6, 1, 3.0, (11.8,))
ringhiera([(X0, YR + 1.5, 9.6), (X1 - 4, YR + 1.5, 9.6)], 1.0)

# ================================================================ testata della punta (lato Club): scala rossa, muro, schermo
testata(muri, X1, YG, YR, 0, 7.2, GRIGI, 1, 3.0, 1.2)
testata(muri, X1, YF, YG, 4.8, 7.2, GRIGI, 1, 3.6, 1.2)
testata(vetri, X1 - 0.3, YF + 0.4, -2, 7.2, 9.0, VERDI, 1, 2.4, 1.8)
testata(muri, X1 - 0.4, -2, YR + 1.6, 7.2, 9.6, GRIGI, 1)
testata(muri, X1, YF, YR + 1.6, 9.0, 9.6, GRIGI, 1, 3, 0.6)
testata(muri, X1, YF, -4, 9.6, 11.0, GRIGI, 1, 3, 1.4)
piano(X1 - 4, X1, -4, YR + 1.6, 9.6, [srgb('#9a9d9d')])
piano(X1 - 4, X1, YV, -4, 9.61, [srgb('#9a9d9d')])
SY, SL, SP = 6.0, 9.0, 4.6  # scala: centro, larga
nz, alz = 32, 9.6 / 32
xs = X1
for k in range(nz):  # dall'alto in basso, con un pianerottolo a metà
    p = 0.34
    if k == nz // 2:
        ferri.scatola((xs + 1.3, SY, 9.6 - (k + 0.5) * alz - 0.1), (2.6, SL, 0.3), materiale('wing_gradini', '#8d8f8e', 0.9))
        xs += 2.6
    ferri.scatola((xs + p / 2, SY, 9.6 - (k + 1) * alz - 0.12), (p, SL, 0.24 + alz), materiale('wing_gradini', '#8d8f8e', 0.9))
    xs += p
m1 = X1 + nz // 2 * 0.34
for y in (SY - SL / 2, SY, SY + SL / 2):
    linea = [(X1, y, 9.6), (m1, y, 4.8), (m1 + 2.6, y, 4.8), (xs, y, 0)]
    for a, b in zip(linea, linea[1:]):  # parapetti rossi pieni
        if y != SY:
            ferri.aggiungi([Vector(q) + Vector((0, f, h)) for q in (a, b) for f in (-0.06, 0.06) for h in (-0.45, 0.95)],
                           [[0, 4, 5, 1], [2, 3, 7, 6], [1, 5, 7, 3], [0, 2, 6, 4], [0, 1, 3, 2], [4, 6, 7, 5]], ROSSO)
    ringhiera(linea, 1.15)
muri.q([(X1, SY - SL / 2 + 0.1, 0), (xs - 0.3, SY - SL / 2 + 0.1, 0), (m1 + 2.6, SY - SL / 2 + 0.1, 4.5), (m1, SY - SL / 2 + 0.1, 4.5), (X1, SY - SL / 2 + 0.1, 9.2)], GRIGI, (0, -1, 0))
muri.q([(X1, SY + SL / 2 - 0.1, 0), (xs - 0.3, SY + SL / 2 - 0.1, 0), (m1 + 2.6, SY + SL / 2 - 0.1, 4.5), (m1, SY + SL / 2 - 0.1, 4.5), (X1, SY + SL / 2 - 0.1, 9.2)], GRIGI, (0, 1, 0))
# finestra storta nel muro
ferri.pelle([[(X1 + 0.05, y, z) for y, z in ((-5.2, 1.2), (-3.2, 1.2), (-3.7, 4.4), (-4.9, 4.4))], [(X1 - 0.2, y, z) for y, z in ((-5.2, 1.2), (-3.2, 1.2), (-3.7, 4.4), (-4.9, 4.4))]], NERO)

# cassone grigio che sporge accanto allo schermo, con la finestra scura
for x0, x1, y1, z0, z1, m_ in ((X1 - 11, X1 - 1, YF - 2.6, 6.6, 12.4, PANN),):
    sag = [(x0, YF, z0 + 0.6), (x0, YF, z1 - 1.6), (x1, YF, z1), (x1, YF, z0)]
    fuori = [(x0 + 1.6, y1, z0 + 1.0), (x0 + 1.6, y1, z1 - 1.5), (x1, y1, z1), (x1, y1, z0)]
    muri.q(fuori, GRIGI, (0, -1, 0))
    for k, v in enumerate(((-1, -0.5, 0), (0, 0, 1), (1, 0, 0), (0, 0, -1))):
        muri.q([sag[k], sag[(k + 1) % 4], fuori[(k + 1) % 4], fuori[k]], GRIGI, v)
    f_ = [Vector(q) for q in fuori]
    c_ = sum(f_, Vector()) / 4
    ferri.aggiungi([c_ + (q - c_) * 0.78 + Vector((0, -0.05, 0)) for q in f_], [[3, 2, 1, 0]], NERO)
    muri.q([(x0, YF + 0.02, 11.0), (x1, YF + 0.02, 11.0), (x1, YF + 0.02, z1), (x0, YF + 0.02, z1 - 1.6)], GRIGI, (0, 1, 0))

# --- il muro inclinato con lo schermo del podio, girato di sbieco verso la curva
ANG = math.radians(38)
u_ = Vector((math.cos(ANG), math.sin(ANG), 0))
n_ = Vector((math.sin(ANG), -math.cos(ANG), 0))
O = Vector((179.0, -22.0, 0))
sc = lambda s, z, f=0.0: O + u_ * s + n_ * f + Vector((0, 0, z))
QUAD = [(4.6, 2.4), (16.8, 2.4), (12.6, 19.6), (0.0, 22.2)]
for f0, f1, mat in ((0.0, -1.7, PANN),):
    F, R = [sc(s, z, f0) for s, z in QUAD], [sc(s, z, f1) for s, z in QUAD]
    muri.q(F, GRIGI, n_)
    muri.q(R, GRIGI, -n_)
    for k in range(4):
        P = [F[k], F[(k + 1) % 4], R[(k + 1) % 4], R[k]]
        muri.q(P, GRIGI, (F[k] + F[(k + 1) % 4]) / 2 - sum(F, Vector()) / 4)
SCHERMO = materiale('wing_schermo', '#8a1740', 0.4, luce=0.35)
ROSA, VIOLA = materiale('wing_schermo_2', '#c22350', 0.4, luce=0.45), materiale('wing_schermo_3', '#4b1030', 0.4, luce=0.3)
dentro_ = lambda a, b: (Vector(QUAD[0]).lerp(Vector(QUAD[1]), a)).lerp(Vector(QUAD[3]).lerp(Vector(QUAD[2]), a), b)
pann = Pezzo()


def tessera(P, mat, f):
    q = [sc(*dentro_(a, b), f) for a, b in P]
    if (q[1] - q[0]).cross(q[2] - q[0]).dot(n_) < 0:
        q.reverse()
    pann.aggiungi(q, [list(range(len(q)))], mat)


tessera([(0.03, 0.02), (0.92, 0.02), (0.92, 0.98), (0.03, 0.98)], SCHERMO, 0.05)
for P, m_ in (([(0.03, 0.98), (0.03, 0.62), (0.5, 0.98)], ROSA), ([(0.92, 0.98), (0.6, 0.98), (0.92, 0.55)], VIOLA), ([(0.03, 0.58), (0.42, 0.86), (0.7, 0.52), (0.3, 0.45)], VIOLA),
              ([(0.5, 0.92), (0.88, 0.5), (0.7, 0.44)], ROSA), ([(0.03, 0.4), (0.03, 0.05), (0.2, 0.05)], VIOLA)):
    tessera(P, m_, 0.08)
for i in range(18):  # bandiera a scacchi in cima
    for j in range(3):
        if (i + j) % 2 == 0:
            a = 0.03 + 0.89 * i / 18
            tessera([(a, 0.9 + j * 0.026), (a + 0.0494, 0.9 + j * 0.026), (a + 0.0494, 0.926 + j * 0.026), (a, 0.926 + j * 0.026)], BIANCO, 0.11)
tessera([(0.24, 0.02), (0.8, 0.02), (0.8, 0.4), (0.24, 0.4)], ROSA, 0.13)  # fondale del podio
pann.oggetto('schermo', WING, liscio=0)
for nome, testo, a, b, h, l in (('schermo_gp', 'BRITISH GP', 0.48, 0.66, 1.3, 7.2), ('schermo_s', 'SILVERSTONE', 0.52, 0.33, 0.62, 5.0), ('schermo_s2', 'SILVERSTONE', 0.52, 0.23, 0.62, 5.0)):
    scritta(nome, testo, BIANCO, WING, sc(*dentro_(a, b), 0.2), (math.pi / 2, 0, ANG), h, l)
R3 = Matrix.Rotation(ANG, 3, 'Z')
ferri.scatola(sc(10.4, 2.1, 1.6), (15.5, 7.0, 0.6), BIANCO, R3, 0.06)
ferri.scatola(sc(10.4, 0.9, 1.0), (14.0, 5.0, 1.8), NERO, R3)
for s, z in ((10.4, 0.55), (8.2, 0.38), (12.6, 0.25)):
    ferri.scatola(sc(s, 2.4 + z / 2, 2.2), (2.1, 1.5, z), ACCIAIO, R3)
ringhiera([sc(2.8, 2.4, 5.0), sc(18.0, 2.4, 5.0)], 1.0)
for s in (3.2, 9.6):  # puntoni che reggono il muro all'edificio
    ferri.tubo([sc(s, 12, -1.6), (X1 - 1, YF + 0.5 + s * 0.6, 10)], 0.2, BIANCO, 8)

# ================================================================ testata opposta: vetrata d'angolo, muro rosso, scala tra due ali grigie
testata(muri, X0, YG, YR, 0, 4.8, ANTRA, -1, 3, 1.2)
testata(muri, X0, YF, YR + 1.6, 4.8, 7.2, GRIGI, -1, 3.0, 1.2)
testata(vetri, X0 + 1.5, YV, 0, 7.0, 'tetto', VERDI, -1, 3.0, 2.3)
for y in (-9.4, -6.3, -3.1):
    ferri.scatola((X0 + 1.4, y, (7 + quota(X0 + 1.5, y) - 1.5) / 2), (0.16, 0.1, quota(X0 + 1.5, y) - 8.5), ACCIAIO)
piano(X0, X0 + 1.5, YF, YR, 7.02, [srgb('#9a9d9d')])
t0 = quota(X0 + 1, -4) - 1.5
t1 = quota(X0 + 1, 13) - 1.5
ferri.pelle([[(x, y, z) for y, z in ((0.5, 7.0), (YR, 7.0), (YR, t1), (-5.5, quota(X0 + 1, -5.5) - 1.5))] for x in (X0 + 0.6, X0 + 1.5)], ROSSO)
ali = Lastre(PANN)
GA = [srgb(c) for c in ('#9ba0a3', '#94999c')]
for y in (2.4, 8.2):  # ali inclinate ai lati della scala
    P = [(X0, 7.0), (X0, 10.6), (X0 - 3.0, 10.6), (X0 - 13.5, 2.6), (X0 - 13.5, 0), (X0 - 9, 0), (X0 - 3, 4.8), (X0, 4.8)]
    for f, v in ((-0.25, -1), (0.25, 1)):
        ali.q([(x, y + f, z) for x, z in P], GA, None)
        if (Vector((P[1][0] - P[0][0], 0, P[1][1] - P[0][1])).cross(Vector((P[2][0] - P[0][0], 0, P[2][1] - P[0][1])))).y * v < 0:
            ultimo = ali.f[-1]
            ultimo.reverse()
    for k in range(len(P)):
        a, b = P[k], P[(k + 1) % len(P)]
        c_ = Vector((b[1] - a[1], 0, -(b[0] - a[0])))
        q = [(a[0], y - 0.25, a[1]), (b[0], y - 0.25, b[1]), (b[0], y + 0.25, b[1]), (a[0], y + 0.25, a[1])]
        ali.q(q, GA, -c_)
ali.oggetto('ali_scala')
for k in range(24):
    ferri.scatola((X0 - 1.6 - k * 0.42, 5.3, 7.0 - (k + 0.5) * 7 / 24 - 0.12), (0.42, 5.4, 0.54), materiale('wing_gradini', '#8d8f8e', 0.9))
ferri.scatola((X0 - 0.7, 5.3, 6.85), (1.8, 5.4, 0.3), materiale('wing_gradini', '#8d8f8e', 0.9))
ferri.scatola((X0 + 0.55, 5.3, 8.2), (0.12, 2.6, 2.4), NERO)
muri.oggetto('muri')
vetri.oggetto('vetri')
ferri.oggetto('ferri', WING)

# ================================================================ vista: pista, prato, persone (non si esporta)
luce_e_camera((280, -52, 2.2), (170, -6, 12.8), 46, cielo='#8fc0ea', forza=3.6, inclina=(50, 0, 38))
vista = bpy.data.collections['Vista']


def lista(nome, x0, x1, y0, y1, z, mat):
    Pezzo().aggiungi([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [[0, 1, 2, 3]], mat).oggetto(nome, vista)


ASF, PRATO = materiale('asfalto', '#54565a', 0.9), materiale('prato', '#6f9447', 0.95)
lista('prato', -3000, 3000, -3000, 3000, -0.06, PRATO)
lista('corsia_box', -420, 420, -32, -13, -0.02, materiale('corsia', '#7b7d7f', 0.9))
lista('paddock', -260, 200, 13, 75, -0.02, materiale('paddock', '#a5a59f', 0.9))
lista('piazza_2', -235, -186, -13, 30, -0.03, materiale('paddock', '#a5a59f', 0.9))
lista('piazza', 176, 235, -32, 30, -0.03, materiale('paddock', '#a5a59f', 0.9))
lista('pista', -900, 900, -62, -46, -0.01, ASF)
lista('riga', -900, 900, -46.4, -46.1, 0, BIANCO)
lista('riga_2', -900, 900, -61.9, -61.6, 0, BIANCO)
o = Pezzo()
o.scatola((-20, -38, 0.6), (330, 0.4, 1.2), materiale('muretto', '#c9c7c0', 0.9))
for k in range(56):
    o.tubo([(-185 + k * 6, -38, 1.2), (-185 + k * 6, -38, 2.6)], 0.05, ACCIAIO, 4)
o.tubo([(-185, -38, 2.55), (145, -38, 2.55)], 0.04, ACCIAIO, 4)
o.oggetto('muretto_box', vista)
stoffa = materiale('persona', '#2d4d7c', 0.8)
for k in range(40):
    x, y, z = ((caso.uniform(-150, 170), caso.uniform(-29, -15), 0) if k < 26 else (caso.uniform(195, 225), caso.uniform(-25, 20), 0) if k < 36 else (178 + (k - 36) * 0.5, 4 + (k - 36) * 1.3, 9.6 - (k - 36) * 0.5 / 0.34 * alz - 0.6))
    q = Pezzo()
    for l in (-1, 1):
        q.tubo([(x + l * 0.11, y, z), (x + l * 0.09, y, z + 0.92)], 0.085, stoffa); q.tubo([(x + l * 0.23, y, z + 1.44), (x + l * 0.3, y, z + 0.87)], 0.055, stoffa)
    q.sfera((x, y, z + 1.17), (0.22, 0.14, 0.36), stoffa, 2).sfera((x, y, z + 1.63), (0.1, 0.11, 0.125), stoffa, 2)
    q.oggetto('persona_1m75', vista)

# ---------------------------------------------------------------- controlli
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
tri, su = {}, []
for ob in WING.objects:
    e = ob.evaluated_get(dg).to_mesh()
    e.calc_loop_triangles()
    k = 'numeri' if ob.name.startswith('numero') else ob.name
    tri[k] = tri.get(k, 0) + len(e.loop_triangles)
    su += [ob.matrix_world @ q.co for q in e.vertices]
assert all(f.normal.z > 0 for f in bpy.data.objects['tetto_sopra'].data.polygons)
print('triangoli', sum(tri.values()), tri)
print('ingombro', [round(f(q[i] for q in su), 1) for i in range(3) for f in (min, max)])
assert abs(max(q.z for q in su) - 30.1) < 0.2 and min(q.z for q in su) > -0.6
for schermo in bpy.data.screens:
    for area in schermo.areas:
        if area.type == 'VIEW_3D':
            area.spaces[0].shading.type = 'MATERIAL'
            area.spaces[0].region_3d.view_perspective = 'CAMERA'
            area.spaces[0].clip_end = 3000
if '--prova' not in sys.argv:
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(QUI, 'wing-silverstone.blend'), compress=True)
