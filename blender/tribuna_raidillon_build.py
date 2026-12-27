# Oggetti tipici delle piste (docs/oggetti-piste.md): la tribuna coperta del Raidillon, a Spa.
#   blender -b --factory-startup --python blender/tribuna_raidillon_build.py
# Scrive blender/tribuna-raidillon.blend. Gradinata verso la pista (-Y), estremità a valle verso -X, z = 0 al piano dei portici,
# origine al centro della prima fila, metri. «Tribuna» è la struttura, «Pubblico» si può spegnere.
import math
import os
import random
import sys

import bpy
from mathutils import Vector

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
from kart_attrezzi import Pezzo, luce_e_camera, materiale, pulisci, raccolta, scritta  # noqa: E402

pulisci()
random.seed(15)
TRIB, FOLLA = raccolta('Tribuna'), raccolta('Pubblico')
CEM = materiale('spa_cemento', '#c4c3bd', 0.85)
CEM_S = materiale('spa_cemento_scuro', '#8f8e89', 0.9)
GRAD = materiale('spa_gradini', '#a9aba9', 0.85)
SEDUTA = materiale('spa_sedili', '#c9ced1', 0.5)
BIANCO = materiale('spa_bianco', '#eceeee', 0.5)
TETTO = materiale('spa_tetto', '#4c525a', 0.6, 0.2)
SOTTO = [materiale('spa_sottotetto', '#b2b6b7', 0.6), materiale('spa_sottotetto_scuro', '#9a9fa1', 0.7)]
VETRO = materiale('spa_vetro', '#33474f', 0.12)
TELAIO = materiale('spa_telai', '#59626a', 0.5, 0.4)
ZINCO = materiale('spa_ringhiere', '#aeb5b9', 0.4, 0.6)
BUIO = materiale('spa_buio', '#1b1f23', 0.9)
LUCE = materiale('spa_lampade', '#fff3d6', 0.4, luce=1.2)
GIALLO = materiale('spa_giallo', '#f2c230', 0.6)

L = 118.0  # lunga
X0, X1 = -L / 2, L / 2
CAMPATE = 14
COSTOLE = [X0 + 0.4 + (L - 0.8) * i / CAMPATE for i in range(CAMPATE + 1)]
FILE, PASSO, ALZATA = 22, 0.8, 0.48
Y1, Z1 = 1.3, 7.4  # prima fila
Z_BALC, Z_GRAD = 3.7, 7.15  # piani della balconata e del corridoio davanti alla gradinata


def riga(i):
    return Y1 + PASSO * i, Z1 + ALZATA * i


def colmo(y):  # filo di sopra del tetto: sale piano verso la pista
    return 20.75 + (24.6 - y) * 0.07


def grosso(y):  # spessore del tetto: pieno sopra i piloni, sottile ai bordi
    return 0.22 + 0.75 * max(0, 1 - abs(y - 19.6) / (22.8 if y < 19.6 else 6.5))


def prisma(p, profilo, x0, x1, mat):
    # profilo (y, z) tirato lungo X, chiuso ai capi
    n = len(profilo)
    V = [(x, y, z) for x in (x0, x1) for y, z in profilo]
    p.aggiungi(V, [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)] + [list(range(n))[::-1], list(range(n, 2 * n))], mat)


def scat(p, x0, x1, y0, y1, z0, z1, mat):
    prisma(p, [(y0, z0), (y1, z0), (y1, z1), (y0, z1)], x0, x1, mat)


def ringhiera(p, punti, passo=1.7, alta=1.05, righe=(0.35, 0.7, 1.05)):
    for a, b in zip(punti, punti[1:]):
        a, b = Vector(a), Vector(b)
        n = max(1, round((b - a).length / passo))
        for i in range(n + 1):
            q = a.lerp(b, i / n)
            p.tubo([q, q + Vector((0, 0, alta))], 0.03, ZINCO, 4)
        for z in righe:
            p.tubo([a + Vector((0, 0, z)), b + Vector((0, 0, z))], 0.028 if z < alta else 0.04, ZINCO, 4)


# ================================================================ struttura di cemento
c = Pezzo()
scat(c, X0 - 2.6, X1 + 0.8, -1.7, 20.6, Z_BALC - 0.38, Z_BALC, CEM)           # solaio della balconata
scat(c, X0 - 1.6, X1 + 0.6, -0.4, 20.6, Z_GRAD - 0.32, Z_GRAD, CEM)            # solaio del corridoio basso
scat(c, X0 - 0.6, X1, 19.6, 20.5, 0, 18.9, CEM)                                # muro dietro
for i in range(FILE):  # gradoni
    y, z = riga(i)
    prisma(c, [(y, z - 0.75), (y + PASSO + 0.02, z - 0.75 + ALZATA), (y + PASSO + 0.02, z), (y, z)], X0, X1, GRAD)
yf, zf = riga(FILE)
scat(c, X0, X1, yf, 19.7, zf - 0.9, zf - 0.48, GRAD)
for x in COSTOLE:  # travi inclinate sotto la gradinata e pilastri
    capo = x in (COSTOLE[0], COSTOLE[-1])
    s = 0.42 if capo else 0.3
    su = 0.42 if capo else -0.3
    prisma(c, [(Y1 - 0.6, Z1 - 1.0), (Y1 + 0.2, Z1 - 1.0), (19.7, Z1 + 11.0 * 0.6 / 0.6 - 1.0 - 0.35), (19.7, Z1 + 11.0 + su), (Y1 - 0.6, Z1 + su - 0.05)], x - s, x + s, CEM)
    for y in (7.4, 13.4):
        scat(c, x - 0.28, x + 0.28, y - 0.28, y + 0.28, Z_BALC, Z1 + (y - Y1) * 0.6 - 0.9, CEM)
    # pilone dietro, che si allarga a mensola sotto il tetto
    prisma(c, [(19.2, 0), (20.7, 0), (20.7, colmo(20.7) - grosso(20.7) + 0.05), (17.0, colmo(17.0) - grosso(17.0) + 0.05), (17.6, colmo(17.6) - grosso(17.6) - 0.35), (19.2, 18.2)], x - 0.38, x + 0.38, CEM)
    scat(c, x - 0.4, x + 0.4, -0.2, 0.6, 0, Z_BALC - 0.3, CEM)                    # portico
    scat(c, x - 0.25, x + 0.25, 0.9, 1.4, Z_BALC, Z_GRAD - 0.3, CEM)
    prisma(c, [(-1.65, Z_BALC - 0.4), (2, Z_BALC - 0.9), (2, Z_BALC - 0.3), (-1.65, Z_BALC - 0.3)], x - 0.2, x + 0.2, CEM)
for a, b in zip(COSTOLE, COSTOLE[1:]):  # i portici hanno un pilastro anche a metà campata
    m = (a + b) / 2
    scat(c, m - 0.3, m + 0.3, -0.15, 0.55, 0, Z_BALC - 0.3, CEM)
for x in (X0 - 1.9,):  # estremità a valle: pilastri della balconata d'angolo
    for y in (-0.6, 6.5, 13.5, 19.8):
        scat(c, x - 0.3, x + 0.3, y - 0.3, y + 0.3, 0, Z_BALC - 0.3, CEM)
        if y > 0:
            scat(c, x + 0.55, x + 1.05, y - 0.25, y + 0.25, Z_BALC, Z_GRAD - 0.3, CEM)
c.oggetto('cemento', TRIB, liscio=0)

# ================================================================ facciate sotto: portici chiusi in fondo, salotti a vetri
f = Pezzo()
scat(f, X0 + 0.2, X1 - 0.2, 5.0, 5.3, 0, Z_BALC - 0.3, CEM_S)
scat(f, X0 + 0.0, X0 + 0.3, 5.0, 19.6, 0, Z_BALC - 0.3, CEM_S)
for k in range(9):
    x = X0 + 5 + k * 6.1
    scat(f, x, x + 2.6, 4.93, 5.05, 0.05, 2.7, TELAIO if k % 3 else VETRO)
for y in (8, 12.5):
    scat(f, X0 - 0.06, X0 + 0.02, y, y + 1.3, 0.05, 2.3, TELAIO)
YV = 1.9
scat(f, X0 + 1.0, X1 - 1.0, YV, YV + 0.15, Z_BALC, Z_GRAD - 0.3, VETRO)
scat(f, X0 + 1.0, X0 + 1.15, YV, 13, Z_BALC, Z_GRAD - 0.3, VETRO)
scat(f, X0 + 1.0, X0 + 1.15, 13, 19.6, Z_BALC, Z_GRAD - 0.3, CEM_S)
scat(f, X1 - 1.15, X1 - 1.0, YV, 19.6, Z_BALC, Z_GRAD - 0.3, CEM_S)
n = 56
for i in range(n + 1):  # telai dei vetri
    x = X0 + 1.0 + (L - 2.0) * i / n
    scat(f, x - 0.05, x + 0.05, YV - 0.06, YV + 0.1, Z_BALC, Z_GRAD - 0.3, TELAIO)
    if i < n and i % 7 == 3:
        scat(f, x, x + (L - 2) / n, YV - 0.05, YV + 0.1, Z_BALC, Z_GRAD - 0.3, CEM_S)
for z in (Z_BALC + 0.05, Z_BALC + 2.25, Z_GRAD - 0.42):
    scat(f, X0 + 1.0, X1 - 1.0, YV - 0.07, YV, z - 0.05, z + 0.05, TELAIO)
for i in range(6):
    scat(f, X0 + 0.92, X0 + 1.02, YV + i * 2.2 - 0.05, YV + i * 2.2 + 0.05, Z_BALC, Z_GRAD - 0.3, TELAIO)
f.oggetto('facciate', TRIB, liscio=0)

# ================================================================ sedili: sei settori, quelli in fondo più stretti (20 posti e 45)
SETT, x = [], X0 + 1.4
SCALA = (L - 2.8 - 220 * 0.49) / 5
for posti in (20, 45, 45, 45, 45, 20):
    SETT.append((x, posti))
    x += posti * 0.49 + SCALA
s, scale = Pezzo(), Pezzo()
CORSIE = [SETT[i + 1][0] - SCALA / 2 for i in range(5)]
BOCCHE = [(x, r) for i, x in enumerate(CORSIE) for r in ((4, 13) if i % 2 else (8,))]
POSTI = []
for i in range(FILE):
    y, z = riga(i)
    for x0, posti in SETT:
        libero = [q for q in range(posti) if not any(r <= i < r + 4 and abs(x0 + (q + 0.5) * 0.49 - bx) < 1.35 for bx, r in BOCCHE)]
        a = x0 + min(libero) * 0.49
        b = x0 + (max(libero) + 1) * 0.49
        scat(s, a, b, y + 0.34, y + 0.72, z + 0.36, z + 0.42, SEDUTA)
        for q in libero:
            u = x0 + q * 0.49
            s.aggiungi([(u + 0.03, y + 0.7, z + 0.42), (u + 0.46, y + 0.7, z + 0.42), (u + 0.46, y + 0.79, z + 0.8), (u + 0.03, y + 0.79, z + 0.8)], [[0, 1, 2, 3]], SEDUTA)
            POSTI.append((u + 0.245, y + 0.5, z + 0.42))
    for x in CORSIE:  # gradino a metà e filo bianco
        if not any(r <= i < r + 4 and bx == x for bx, r in BOCCHE):
            scat(scale, x - SCALA / 2 + 0.05, x + SCALA / 2 - 0.05, y + PASSO / 2, y + PASSO, z, z + ALZATA / 2, GRAD)
            for d, h in ((0, 0.004), (PASSO / 2, ALZATA / 2 + 0.004)):
                scat(scale, x - SCALA / 2 + 0.05, x + SCALA / 2 - 0.05, y + d, y + d + 0.06, z + h - 0.01, z + h, BIANCO)
for x, r in BOCCHE:  # bocche d'uscita: un taglio scuro coi muretti e la ringhiera
    y, z = riga(r)
    y2, z2 = riga(r + 4)
    scat(scale, x - 1.2, x + 1.2, y, y2, z + 0.0, z + 0.02, BUIO)
    scat(scale, x - 1.2, x + 1.2, y2 - 0.1, y2, z, z2 + 0.1, BUIO)
    for l in (-1, 1):
        prisma(scale, [(y, z), (y2, z), (y2, z2 + 0.15), (y, z + 0.4)], x + l * 1.27 - 0.08, x + l * 1.27 + 0.08, CEM)
    ringhiera(scale, [(x - 1.27, y2, z2 + 0.1), (x + 1.27, y2, z2 + 0.1)], 1.3, 0.95, (0.5, 0.95))
s.oggetto('sedili', TRIB, liscio=0)
scale.oggetto('scale', TRIB, liscio=0)
for i, (x0, posti) in enumerate(SETT):  # lettere dei settori in alto
    m = x0 + posti * 0.245
    Pezzo().scatola((m, 19.52, 19.25), (0.8, 0.06, 0.7), GIALLO).oggetto('cartello_' + 'ABCDEF'[i], TRIB)
    scritta('settore_' + 'ABCDEF'[i], 'ABCDEF'[i], BUIO, TRIB, (m, 19.48, 19.25), (math.pi / 2, 0, 0), 0.5)

# ================================================================ ringhiere, finestre in alto
r = Pezzo()
ringhiera(r, [(X1 + 0.7, -1.6, Z_BALC), (X0 - 2.5, -1.6, Z_BALC), (X0 - 2.5, 20.5, Z_BALC)])
ringhiera(r, [(X1 + 0.5, -0.3, Z_GRAD), (X0 - 1.5, -0.3, Z_GRAD), (X0 - 1.5, 20.4, Z_GRAD)])
for x in (X0 + 0.45, X1 - 0.45):  # sui fianchi, sopra la trave inclinata
    ringhiera(r, [(x, Y1 - 0.4, Z1 + 0.3), (x, 19.3, Z1 + 11.0 + 0.3)], 1.9, 1.0, (0.5, 1.0))
r.oggetto('ringhiere', TRIB, liscio=30)
w = Pezzo()
for a, b in zip(COSTOLE, COSTOLE[1:]):
    a, b = a + 0.38, b - 0.38
    zt = colmo(20) - grosso(20)
    scat(w, a, b, 19.9, 20.0, 18.9, 19.0, TELAIO); scat(w, a, b, 19.9, 20.0, zt - 0.12, zt + 0.1, TELAIO)
    for i in range(9):
        x = a + (b - a) * i / 8
        scat(w, x - 0.04, x + 0.04, 19.9, 20.0, 18.9, zt, TELAIO)
w.oggetto('finestre_alte', TRIB, liscio=0)

# ================================================================ tetto: lastra scura sopra, costole bianche, sottotetto chiaro a doghe
t = Pezzo()
YF, YB = -3.4, 24.8
ys = [YF, 5, 12, 19.6, YB]
prisma(t, [(y, colmo(y)) for y in ys] + [(y, colmo(y) - grosso(y) + 0.06) for y in reversed(ys)], X0 - 0.6, X1 + 0.6, TETTO)
prisma(t, [(YF - 0.12, colmo(YF) + 0.1), (YF, colmo(YF) + 0.1), (YF, colmo(YF) - 0.3), (YF - 0.12, colmo(YF) - 0.3)], X0 - 0.7, X1 + 0.7, BIANCO)
nd = 27
for i in range(nd):
    a, b = YF + (YB - YF) * i / nd, YF + (YB - YF) * (i + 1) / nd
    ma = lambda y: colmo(y) - grosso(y)  # noqa: E731
    prisma(t, [(a, ma(a)), (b, ma(b)), (b, ma(b) + 0.1), (a, ma(a) + 0.1)], X0 - 0.6, X1 + 0.6, SOTTO[i % 2])
for x in COSTOLE:
    prisma(t, [(YF - 0.1, colmo(YF) - 0.05), (26.4, colmo(26.4) - 0.05), (26.4, colmo(26.4) + 0.3), (YF - 0.1, colmo(YF) + 0.22)], x - 0.42, x + 0.42, BIANCO)
    prisma(t, [(YF + 0.1, colmo(YF) - grosso(YF) - 0.03), (17.2, colmo(17.2) - grosso(17.2) - 0.22), (17.2, colmo(17.2) - grosso(17.2) + 0.1), (YF + 0.1, colmo(YF) - grosso(YF) + 0.1)], x - 0.2, x + 0.2, SOTTO[0])
    prisma(t, [(24.6, colmo(24.6) - 0.35), (26.4, colmo(26.4) - 0.3), (26.4, colmo(26.4)), (24.6, colmo(24.6))], x - 0.2, x + 0.2, BIANCO)
    scat(t, x - 0.17, x + 0.17, 26.0, 26.34, 2.5, colmo(26.2) - 0.1, BIANCO)  # colonna sottile dietro, fuori dal tetto
for a, b in zip(COSTOLE, COSTOLE[1:]):
    for y in (2, 9, 15):
        z = colmo(y) - grosso(y)
        scat(t, (a + b) / 2 - 0.7, (a + b) / 2 + 0.7, y - 0.08, y + 0.08, z - 0.09, z + 0.02, LUCE)
t.oggetto('tetto', TRIB, liscio=0)

# ================================================================ pubblico: figure semplici, più fitte in basso
q = Pezzo()
MAGLIE = [materiale('pubblico_%d' % i, e, 0.85) for i, e in enumerate(('#f07c1c', '#c8202c', '#23306b', '#e6e6e2', '#2b2f33', '#3a7f5c', '#f07c1c', '#4d7fb0'))]
PELLE = materiale('pubblico_pelle', '#c98f6b', 0.8)
for x, y, z in POSTI:
    if random.random() > 0.3 - 0.2 * (z - 7) / 11:
        continue
    k, m = random.uniform(0.92, 1.06), random.choice(MAGLIE)
    a = [(x + math.cos(g) * 0.2, y + math.sin(g) * 0.13, z - 0.02) for g in (math.tau * i / 5 for i in range(5))]
    b = [(x + math.cos(g) * 0.15, y + math.sin(g) * 0.1, z + 0.56 * k) for g in (math.tau * i / 5 for i in range(5))]
    q.pelle([a, b], m)
    h = Vector((x, y - 0.02, z + 0.7 * k))
    q.aggiungi([h + Vector(d) for d in ((0.1, 0, 0), (0, 0.11, 0), (-0.1, 0, 0), (0, -0.11, 0), (0, 0, 0.13), (0, 0, -0.14))],
               [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4], [1, 0, 5], [2, 1, 5], [3, 2, 5], [0, 3, 5]], PELLE)
    q.scatola((x, y - 0.2, z + 0.06), (0.32, 0.36, 0.14), MAGLIE[4])
q.oggetto('pubblico', FOLLA, liscio=50)

# ================================================================ vista: la collina, la salita del Raidillon, il bosco (non si esporta)
luce_e_camera((-122, -76, 2), (-8, -6, 8), 36, cielo='#a4c8e6', forza=3.6, inclina=(50, 0, -30))
vista = bpy.data.collections['Vista']


def liscio(a, b, x):
    x = max(0, min(1, (x - a) / (b - a)))  # vale anche con a > b
    return x * x * (3 - 2 * x)


def pista(x):
    return -6.2 + 0.076 * (max(-160, min(160, x)) + 60)


def asse(x):  # la pista piega sotto la tribuna e poi va su dritta
    return -40 - 0.0055 * max(0, -x - 5) ** 2


def suolo(x, y):
    p = pista(x)
    g = 3.25 * liscio(-22, 6, x)  # a monte la roccia copre i portici, come nelle foto
    g = g + (p + 1 - g) * liscio(-66, -100, x) if x < -66 else g
    fronte = max(asse(x) + 26, -15)
    z = p + (g - p) * liscio(fronte, -2.2, y)
    return z + (max(7, p + 6) - z) * liscio(20.8, 27, y) + max(0, y - 27) * 0.22 if y > 20.8 else z


prato, roccia, asf = materiale('prato', '#7b9a48', 0.95), materiale('roccia', '#a88460', 0.95), materiale('asfalto', '#5b5d61', 0.9)
ROCCE = [roccia, materiale('roccia_scura', '#8f7155', 0.95), materiale('roccia_chiara', '#b5936f', 0.95)]
ro, gi, bi, ve = (materiale('vernice_' + n, e, 0.7) for n, e in (('rossa', '#c5202b'), ('gialla', '#f2c81e'), ('bianca', '#eceeee'), ('verde', '#1f9a5b')))
terra = Pezzo()
MOSSO = {}


def punto(x, y):  # la roccia è irregolare, il prato no; sotto la pista il terreno sta più basso
    if (x, y) not in MOSSO:
        rotto = max(asse(x) + 27, -14) < y < -4 and -70 < x < 90 or 21 < y < 26
        MOSSO[x, y] = suolo(x, y) - 0.05 - 0.3 * liscio(asse(x) + 28, asse(x) + 25, y) + (random.uniform(-0.55, 0.45) if rotto else 0)
    return (x, y, MOSSO[x, y])


XX = [-170 + 4 * i for i in range(86)]
YY = [-130, -110, -95, -84, -75, -68, -62, -57, -53, -49, -45, -41, -37, -33, -29, -25, -21, -18, -15, -12, -9.5, -7, -5, -3.5, -2.2, 5, 12, 20.8, 22.5, 25, 27, 32, 40, 55, 75, 100, 140]
for i in range(len(XX) - 1):
    for j in range(len(YY) - 1):
        a, b, y0, y1 = XX[i], XX[i + 1], YY[j], YY[j + 1]
        m, my = (a + b) / 2, (y0 + y1) / 2
        rocc = max(asse(m) + 27, -14) < my < 0 and -75 < m < 90 or 20 < my < 27
        terra.aggiungi([punto(a, y0), punto(b, y0), punto(b, y1), punto(a, y1)], [[0, 1, 2, 3]], random.choice(ROCCE) if rocc else prato)
terra.oggetto('collina', vista, liscio=0)


def nastro(nome, d0, d1, mat, h, a=-165, b=165, passo=3, alterna=None):
    p = Pezzo()
    k, x = 0, a
    while x < b:
        n_ = x + passo
        V = [(u, asse(u) + d, pista(u) + h) for u, d in ((x, d0), (n_, d0), (n_, d1), (x, d1))]
        p.aggiungi(V, [[0, 1, 2, 3]], alterna[k % len(alterna)] if alterna else mat)
        k += 1
        x = n_
    p.oggetto(nome, vista)


nastro('pista', -7, 7, asf, -0.1)
nastro('fuga', 7, 25, asf, -0.12)
nastro('riga', -6.7, -6.4, bi, -0.07); nastro('riga', 6.4, 6.7, bi, -0.07)
nastro('cordolo', 7, 8.3, None, -0.06, alterna=[ro, gi]); nastro('cordolo', -8.3, -7, None, -0.06, alterna=[ro, gi])
nastro('banda_rossa', 11.5, 14, ro, -0.08, -120, 10); nastro('banda_gialla', 15.5, 18, gi, -0.08, -120, 10)
nastro('banda_verde', 20, 25, ve, -0.08, -20, 165)
g_ = Pezzo()
for k in range(80):  # barriera rossa e gialla
    x = -130 + k * 3
    a, b = (Vector((u, asse(u) + 25.4, pista(u))) for u in (x, x + 3))
    d = (b - a).normalized(); w_ = Vector((-d.y, d.x, 0)).normalized() * 0.45
    A = [a - w_, b - w_, b + w_, a + w_]
    g_.aggiungi([v + Vector((0, 0, h)) for h in (-0.3, 1.1) for v in A], [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [4, 5, 6, 7]], (ro, gi)[k // 2 % 2])
g_.oggetto('barriera', vista)
abete = [materiale('abete_%d' % i, e, 0.95) for i, e in enumerate(('#2f4a2c', '#3a5733', '#274024'))]
tronco = materiale('tronco', '#5b4632', 0.9)
bosco = Pezzo()
for k in range(600):
    x, y = random.uniform(-160, 160), random.choice((random.uniform(33, 60), random.uniform(33, 125)))
    if k > 430:
        x, y = random.uniform(5, 165), random.uniform(-128, -66)
    elif k > 390:
        x, y = random.uniform(-150, -75), random.uniform(2, 33)
    z, h, m = suolo(x, y) - 0.3, random.uniform(13, 22), random.choice(abete)
    bosco.tubo([(x, y, z), (x, y, z + h * 0.35)], 0.22, tronco, 5)
    for a, b, r0 in ((0.16, 0.6, 0.17), (0.4, 0.82, 0.125), (0.64, 1.0, 0.08)):
        V = [(x + math.cos(math.tau * i / 8 + a) * r0 * h, y + math.sin(math.tau * i / 8 + a) * r0 * h, z + a * h) for i in range(8)] + [(x, y, z + b * h)]
        bosco.aggiungi(V, [[i, (i + 1) % 8, 8] for i in range(8)] + [list(range(8))[::-1]], m)
bosco.oggetto('bosco', vista, liscio=0)
stoffa = materiale('persona', '#2d4d7c', 0.8)
for x, y, z in ((X0 - 1.4, -0.9, Z_BALC), (X0 + 9, -0.9, Z_BALC), (X0 + 4, -1.6, 0)):
    q = Pezzo()
    for l in (-1, 1):
        q.tubo([(x + l * 0.11, y, z), (x + l * 0.09, y, z + 0.92)], 0.085, stoffa); q.tubo([(x + l * 0.23, y, z + 1.44), (x + l * 0.3, y, z + 0.87)], 0.055, stoffa)
    q.sfera((x, y, z + 1.17), (0.22, 0.14, 0.36), stoffa, 2).sfera((x, y, z + 1.63), (0.1, 0.11, 0.125), stoffa, 2)
    q.oggetto('persona_1m75', vista)

# ---------------------------------------------------------------- controlli
bpy.context.view_layer.update()
for racc in (TRIB, FOLLA):
    tri, su = 0, []
    for ob in racc.objects:
        ob.data.calc_loop_triangles()
        tri += len(ob.data.loop_triangles)
        su += [ob.matrix_world @ v.co for v in ob.data.vertices]
    print(racc.name, 'triangoli', tri, 'ingombro', [round(h(v[i] for v in su), 1) for i in range(3) for h in (min, max)])
print('posti', len(POSTI))
assert colmo(19) - grosso(19) - riga(FILE - 1)[1] > 1.9, 'poca testa in cima'
assert abs(SETT[-1][0] + 20 * 0.49 - (X1 - 1.4)) < 0.01, 'i settori non riempiono la tribuna'
for racc in (TRIB,):
    for ob in racc.objects:
        if ob.name.startswith('settore'):
            assert (ob.matrix_world.to_3x3() @ ob.data.polygons[0].normal).y < -0.99
for schermo in bpy.data.screens:
    for area in schermo.areas:
        if area.type == 'VIEW_3D':
            area.spaces[0].shading.type = 'MATERIAL'
            area.spaces[0].region_3d.view_perspective = 'CAMERA'
            area.spaces[0].clip_end = 3000
if '--prova' not in sys.argv:
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(QUI, 'tribuna-raidillon.blend'), compress=True)
