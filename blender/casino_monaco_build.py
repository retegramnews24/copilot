# Oggetti tipici delle piste (docs/oggetti-piste.md): il Casinò di Monte Carlo.
#   blender -b --factory-startup --python blender/casino_monaco_build.py
# Scrive blender/casino-monaco.blend. Facciata sulla piazza verso -Y, lato del mare (l'opera) verso +Y, terra a z = 0,
# metri, origine in mezzo alla facciata sulla piazza.
import math
import os
import sys

import bpy
from mathutils import Matrix, Vector

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
from kart_attrezzi import Pezzo, luce_e_camera, materiale, pulisci, raccolta, scritta  # noqa: E402

pulisci()
CASINO = raccolta('Casinò di Monaco')
MURO = materiale('casino_muro', '#cfb887', 0.9)
PIETRA = materiale('casino_cornici', '#e8dbbd', 0.8)
BIANCA = materiale('casino_pietra_bianca', '#e9e6dc', 0.85)
VETRO = materiale('casino_vetri', '#2f4149', 0.12, 0.2)
INFISSI = materiale('casino_infissi', '#f3efe4', 0.6)
LEGNO = materiale('casino_porte', '#8f5521', 0.45)
FERRO = materiale('casino_pensilina', '#2f403c', 0.5, 0.5)
VELO = materiale('casino_pensilina_vetro', '#a9c4bd', 0.15, alfa=0.45)
BRONZO = materiale('casino_bronzo', '#4d7f70', 0.6, 0.35)
RAME = materiale('casino_rame', '#7fa893', 0.65, 0.2)
RAME2 = materiale('casino_rame_costole', '#5f8a78', 0.65, 0.2)
ORO = materiale('casino_oro', '#d9a93a', 0.35, 0.7)
BLU = materiale('casino_maiolica_blu', '#27477f', 0.3)
GIALLO = materiale('casino_maiolica_gialla', '#e0b03a', 0.3)
VERDE = materiale('casino_maiolica_verde', '#2f6f55', 0.3)
CREMA = materiale('casino_maiolica_crema', '#d9c7a0', 0.35)
MOSAICO = materiale('casino_mosaico', '#8fa3a0', 0.5)
ROSSO = materiale('casino_tende', '#a8442f', 0.75)
PASSATOIA = materiale('casino_passatoia', '#2b2426', 0.95)
FOGLIE = materiale('casino_siepi', '#3f6b34', 0.95)
QUADRANTE = materiale('casino_quadrante', '#f7f3e8', 0.4)
NERO = materiale('casino_nero', '#1c1d1f', 0.5)
GRIGIO = materiale('casino_tetti', '#a8b2ab', 0.7, 0.2)

MEZZA, CORPO, SPORGE = 18.2, 9.8, 0.9  # mezza facciata, mezzo corpo centrale e quanto sporge
TETTO, FONDO, MARE = 12.2, 13.0, 62.0  # sotto il cornicione, fine del blocco davanti, facciata sul mare
XT, INGRESSO = 7.0, 1.2  # asse delle torrette, piano dell'ingresso


class Lato:
    """Una facciata: x lungo il muro, «fuori» verso chi guarda, z in alto."""

    def __init__(self, p, M):
        self.p, self.M = p, M

    def q(self, x, fuori, z):
        return self.M @ Vector((x, -fuori, z))

    def box(self, x, fuori, z, largo, fondo, alto, mat, smusso=0.0):  # fuori: la faccia davanti; z: la base
        return self.p.scatola(self.q(x, fuori - fondo / 2, z + alto / 2), (largo, fondo, alto), mat, self.M.to_3x3(), smusso)

    def poli(self, punti, mat):
        self.p.aggiungi([self.q(*v) for v in punti], [list(range(len(punti)))], mat)

    def muro(self, x0, x1, z0, z1, buchi, mat, fuori=0.0, fondo=0.35):
        # parete a riquadri con i buchi veri: (x, z, largo, alto)
        B = [(x - w / 2, x + w / 2, z, z + h) for x, z, w, h in buchi]
        X = sorted({x0, x1} | {round(v, 4) for b in B for v in b[:2]})
        Z = sorted({z0, z1} | {round(v, 4) for b in B for v in b[2:]})
        for a, b in zip(X, X[1:]):
            for c, d in zip(Z, Z[1:]):
                mx, mz = (a + b) / 2, (c + d) / 2
                if not any(e[0] < mx < e[1] and e[2] < mz < e[3] for e in B):
                    self.poli([(a, fuori, c), (b, fuori, c), (b, fuori, d), (a, fuori, d)], mat)
        for a, b, c, d in B:
            g = [(a, c), (b, c), (b, d), (a, d)]
            for k in range(4):
                (u, v), (s, t) = g[k], g[(k + 1) % 4]
                self.poli([(u, fuori, v), (s, fuori, t), (s, fuori - fondo, t), (u, fuori - fondo, v)], mat)

    def finestra(self, x, z, w, h, fuori=0.0, cornice=0.22, cimasa=True, tenda=False, vetro=VETRO, telaio=INFISSI):
        self.poli([(x - w / 2, fuori - 0.28, z), (x + w / 2, fuori - 0.28, z), (x + w / 2, fuori - 0.28, z + h),
                   (x - w / 2, fuori - 0.28, z + h)], vetro)
        for d in (-w / 2 + 0.05, 0, w / 2 - 0.05):
            self.box(x + d, fuori - 0.18, z, 0.1, 0.1, h, telaio)
        for d in (0, h * 0.7, h - 0.1):
            self.box(x, fuori - 0.19, z + d, w, 0.08, 0.1, telaio)
        if cornice:
            c = cornice
            for s in (-1, 1):
                self.box(x + s * (w / 2 + c / 2), fuori + 0.09, z, c, 0.09, h, PIETRA)
            self.box(x, fuori + 0.12, z + h, w + c * 2.4, 0.12, c * 1.2, PIETRA)
            self.box(x, fuori + 0.16, z - 0.16, w + c * 2.4, 0.16, 0.16, PIETRA)
            if cimasa:
                self.box(x, fuori + 0.26, z + h + c * 1.2, w + c * 3.4, 0.26, 0.13, PIETRA)
                self.box(x, fuori + 0.2, z + h - 0.05, 0.3, 0.2, 0.5, PIETRA, 0.05)
        if tenda:
            self.poli([(x - w / 2, fuori + 0.02, z + h), (x + w / 2, fuori + 0.02, z + h), (x + w / 2, fuori + 0.7, z + h * 0.72),
                       (x - w / 2, fuori + 0.7, z + h * 0.72)], tenda)

    def arco(self, x, z, w, h, mat, fuori=0.0, fondo=0.35, ghiera=PIETRA, n=12):
        # il buco è rettangolare: qui si riempiono gli angoli sopra l'arco (h comprende il semicerchio)
        r, zc = w / 2, z + h - w / 2
        P = [(x + r * math.cos(math.pi * k / n), zc + r * math.sin(math.pi * k / n)) for k in range(n + 1)]
        for k in range(n):
            (a, b), (c, d) = P[k], P[k + 1]
            self.poli([(a, fuori, b), (a, fuori, z + h), (c, fuori, z + h), (c, fuori, d)], mat)
            self.poli([(a, fuori, b), (c, fuori, d), (c, fuori - fondo, d), (a, fuori - fondo, b)], mat)
            if ghiera:
                e = [(x + (r + 0.28) * math.cos(math.pi * j / n), zc + (r + 0.28) * math.sin(math.pi * j / n)) for j in (k, k + 1)]
                self.poli([(a, fuori + 0.1, b), (*e[0][:1], fuori + 0.1, e[0][1]), (*e[1][:1], fuori + 0.1, e[1][1]), (c, fuori + 0.1, d)], ghiera)
                self.poli([(*e[0][:1], fuori + 0.1, e[0][1]), (*e[1][:1], fuori + 0.1, e[1][1]), (*e[1][:1], fuori, e[1][1]), (*e[0][:1], fuori, e[0][1])], ghiera)

    def balaustra(self, x0, x1, z, fuori, mat=PIETRA, passo=0.34):
        n = max(int(abs(x1 - x0) / passo), 2)
        for k in range(n):
            c = self.q(x0 + (x1 - x0) * (k + 0.5) / n, fuori - 0.12, z)
            self.p.tornio([(0.1, 0.05), (0.26, 0.1), (0.5, 0.045), (0.66, 0.07)], mat, c, 'z', 6, chiuso=False)
        self.box((x0 + x1) / 2, fuori, z, abs(x1 - x0), 0.24, 0.12, mat)
        self.box((x0 + x1) / 2, fuori + 0.03, z + 0.66, abs(x1 - x0) + 0.06, 0.3, 0.14, mat)

    def tondo(self, x, z, r0, r1, f0, f1, mat, n=24):  # anello (r0 = 0: disco) attorno a un punto della facciata
        for k in range(n):
            a, b = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
            g = lambda r, t, f: (x + r * math.cos(t), f, z + r * math.sin(t))
            if r0:
                self.poli([g(r0, a, f1), g(r1, a, f1), g(r1, b, f1), g(r0, b, f1)], mat)
                self.poli([g(r0, a, f1), g(r0, b, f1), g(r0, b, f0), g(r0, a, f0)], mat)
            else:
                self.poli([(x, f1, z), g(r1, a, f1), g(r1, b, f1)], mat)
            self.poli([g(r1, a, f1), g(r1, b, f1), g(r1, b, f0), g(r1, a, f0)], mat)

    def palla(self, x, fuori, z, r, mat, passi=1):
        self.p.sfera(self.q(x, fuori, z), r if isinstance(r, tuple) else (r, r, r), mat, passi)

    def tubo(self, punti, r, mat, lati=6, dolce=0):
        self.p.tubo([self.q(*v) for v in punti], r, mat, lati, dolce=dolce)


PIAZZA = Matrix()
VERSO_MARE = Matrix.Translation((0, MARE, 0)) @ Matrix.Rotation(math.pi, 4, 'Z')


def fascia(p, giro, profilo, mat, chiuso=False):
    # cornice che gira attorno all'edificio (fuori è a destra di chi cammina), con gli spigoli a 45 gradi
    G = [Vector(v) for v in giro]
    n, V = len(G), []
    for i, v in enumerate(G):
        vicini = [(G[i - 1], v)] if (i or chiuso) else []
        if i < n - 1 or chiuso:
            vicini.append((v, G[(i + 1) % n]))
        N = [Vector(((b - a).y, -(b - a).x)).normalized() for a, b in vicini]
        m = N[0] if len(N) == 1 else (N[0] + N[1]) / (1 + N[0].dot(N[1]))
        V += [(v.x + m.x * f, v.y + m.y * f, z) for f, z in profilo]
    k = len(profilo)
    p.aggiungi(V, [[i * k + j, ((i + 1) % n) * k + j, ((i + 1) % n) * k + j + 1, i * k + j + 1]
                   for i in range(n if chiuso else n - 1) for j in range(k - 1)], mat)


def mensole(p, giro, z, passo=0.72, misura=(0.24, 0.5, 0.34), mat=PIETRA):
    for a, b in zip(giro, giro[1:]):
        a, b = Vector(a), Vector(b)
        d, u = (b - a).length, (b - a).normalized()
        o = Vector((u.y, -u.x))
        n = int(d / passo)
        for k in range(n):
            c = a + u * d * (k + 0.5) / n + o * misura[1] / 2
            p.scatola((c.x, c.y, z - misura[2] / 2), misura, mat, Matrix.Rotation(math.atan2(u.y, u.x), 3, 'Z'))


def pianta(a, c):  # quadrato con gli angoli tagliati, antiorario
    return [(-a + c, -a), (a - c, -a), (a, -a + c), (a, a - c), (a - c, a), (-a + c, a), (-a, a - c), (-a, -a + c)]


def cupolino(p, centro, prof, colore, div=(6, 2)):
    # cupola su pianta quadrata smussata; prof: (mezzo lato, quota); colore(colonna, riga)
    righe = []
    for a, z in prof:
        g, r = pianta(a, a * 0.36), []
        for i in range(8):
            u, v, n = Vector(g[i]), Vector(g[(i + 1) % 8]), div[i % 2]
            r += [(*(Vector(centro) + u.lerp(v, k / n)), z) for k in range(n)]
        righe.append(r)
    m = len(righe[0])
    for j in range(len(righe) - 1):
        for i in range(m):
            k = (i + 1) % m
            p.aggiungi([righe[j][i], righe[j][k], righe[j + 1][k], righe[j + 1][i]], [[0, 1, 2, 3]], colore(i, j))


def statua(L, x, fuori, z, h, mat, braccio=1, ali=False):
    # figura panneggiata: gambe, veste, busto, testa, un braccio alzato
    k = h / 3.0
    b = lambda dx, df, dz, r: L.palla(x + dx * k, fuori + df * k, z + dz * k, tuple(v * k for v in r), mat, 2)
    t = lambda P, r: L.tubo([(x + a * k, fuori + c * k, z + d * k) for a, c, d in P], r * k, mat, 6, 1)
    b(0, 0, 0.12, (0.45, 0.35, 0.14))
    for s in (-1, 1):
        t([(s * 0.13, 0, 0.15), (s * 0.17, 0.06 + 0.1 * (s == braccio), 0.75), (s * 0.12, 0, 1.4)], 0.13)
    b(0.05, 0, 0.85, (0.33, 0.24, 0.72)); b(0, 0, 1.55, (0.29, 0.21, 0.32)); b(0, 0.02, 1.98, (0.27, 0.19, 0.36))
    t([(0, 0, 2.2), (0, 0.02, 2.5)], 0.09); b(0, 0.05, 2.66, (0.15, 0.17, 0.2)); b(0, -0.05, 2.74, (0.17, 0.17, 0.16))
    s = braccio
    t([(s * 0.26, 0, 2.2), (s * 0.55, 0.08, 2.4), (s * 0.42, 0.1, 2.95)], 0.075)
    t([(-s * 0.26, 0, 2.2), (-s * 0.5, 0.1, 1.8), (-s * 0.25, 0.25, 1.55)], 0.075)
    t([(-s * 0.3, -0.05, 2.25), (0.1, 0.24, 1.6), (s * 0.35, 0.12, 1.0), (s * 0.3, 0.05, 0.3)], 0.09)
    if ali:
        for s in (-1, 1):
            for j in range(4):
                t([(s * 0.12, -0.15, 2.1 - j * 0.1), (s * (0.6 + 0.1 * j), -0.25, 2.75 - j * 0.28),
                   (s * (1.0 - 0.06 * j), -0.3, 2.9 - j * 0.5)], 0.07)


def trofeo(L, x, fuori, z, k=1.0, mat=PIETRA):  # gruppo scolpito sugli angoli
    L.box(x, fuori + 0.55 * k, z, 1.1 * k, 1.1 * k, 0.5 * k, mat)
    for dx, df, dz, r in ((-0.3, 0, 0.8, 0.3), (0.32, 0.05, 0.85, 0.3), (0, 0, 1.25, 0.34), (-0.18, 0, 1.75, 0.2),
                          (0.2, 0, 1.7, 0.2), (0, 0, 2.15, 0.2), (0, 0, 2.55, 0.13), (-0.42, 0, 1.35, 0.15), (0.44, 0, 1.4, 0.15)):
        L.palla(x + dx * k, fuori + df * k, z + dz * k, r * k, mat, 1)


def cartiglio(L, x, fuori, z, k=1.0, mat=PIETRA):  # stemma con volute e festoni
    L.palla(x, fuori, z, (0.42 * k, 0.2 * k, 0.6 * k), mat, 2)
    for s in (-1, 1):
        for dx, dz, r in ((0.45, 0.55, 0.18), (0.52, 0.1, 0.16), (0.42, -0.4, 0.17), (0.28, -0.8, 0.15), (0.62, 0.35, 0.13)):
            L.palla(x + s * dx * k, fuori, z + dz * k, r * k, mat)
    L.palla(x, fuori + 0.05, z + 0.8 * k, 0.2 * k, mat); L.palla(x, fuori, z - 1.05 * k, 0.14 * k, mat)


# ================================================================ A. blocco sulla piazza
GIRO = [(-MEZZA, FONDO), (-MEZZA, 0), (-CORPO, 0), (-CORPO, -SPORGE), (CORPO, -SPORGE), (CORPO, 0), (MEZZA, 0), (MEZZA, FONDO)]
m = Pezzo()
F = Lato(m, PIAZZA)
ALI, CENTRO = (11.9, 15.5), (-2.95, 0.0, 2.95)
Z1, H1 = 7.5, 3.0  # finestre del primo piano
for s in (-1, 1):
    buchi = [(s * x, 2.1, 1.35, 2.7) for x in ALI] + [(s * x, Z1, 1.35, H1) for x in ALI]
    F.muro(*sorted((s * CORPO, s * MEZZA)), 0, TETTO, buchi, MURO)
    for x in ALI:
        F.finestra(s * x, 2.1, 1.35, 2.7)
        F.finestra(s * x, Z1, 1.35, H1, tenda=ROSSO)
        F.box(s * x, 0.05, 0.35, 1.0, 0.1, 0.5, NERO)
    # balcone che unisce le due finestre, su mensole a voluta
    c = s * sum(ALI) / 2
    F.box(c, 1.05, Z1 - 0.78, 6.3, 1.05, 0.26, PIETRA)
    F.balaustra(c - 3.1, c + 3.1, Z1 - 0.52, 1.0)
    for g in (-3.0, 3.0):
        L2 = Lato(m, Matrix.Translation((c + g, 0, 0)) @ Matrix.Rotation(math.copysign(math.pi / 2, g), 4, 'Z'))
        L2.balaustra(-0.88, 0, Z1 - 0.52, 0.12) if g > 0 else L2.balaustra(0, 0.88, Z1 - 0.52, 0.12)
    for x in (-2.55, -1.05, 1.05, 2.55):
        for dz, df, r in ((-0.98, 0.72, 0.21), (-1.38, 0.42, 0.18), (-1.75, 0.2, 0.14)):
            F.box(c + x, df + 0.16, Z1 + dz - 0.2, 0.26, df + 0.16, 0.42, PIETRA, 0.06)
            F.palla(c + x, df + 0.1, Z1 + dz, (0.15, r, r), PIETRA)
    for z in (1.0, 11.35):
        F.box(s * (CORPO + MEZZA) / 2, 0.04, z, MEZZA - CORPO, 0.04, 0.09, PIETRA)
    cartiglio(F, s * (MEZZA - 0.75), 0.12, 10.1, 0.95)

# corpo centrale: tre porte, tre finestre, due nicchie con le statue
s0 = SPORGE
porte = [(x, INGRESSO, 1.9, 4.1) for x in CENTRO]
F.muro(-CORPO, CORPO, 0, TETTO, porte + [(x, Z1, 1.4, H1) for x in CENTRO] + [(s * XT, 7.9, 1.5, 3.7) for s in (-1, 1)], MURO, s0, 0.55)
for s in (-1, 1):
    F.p.aggiungi([(s * CORPO, 0, 0), (s * CORPO, -s0, 0), (s * CORPO, -s0, TETTO), (s * CORPO, 0, TETTO)], [[0, 1, 2, 3]], MURO)
    F.arco(s * XT, 7.9, 1.5, 3.7, MURO, s0, 0.55)
    F.poli([(s * XT - 0.75, s0 - 0.54, 7.9), (s * XT + 0.75, s0 - 0.54, 7.9), (s * XT + 0.75, s0 - 0.54, 11.6), (s * XT - 0.75, s0 - 0.54, 11.6)], PIETRA)
    F.box(s * XT, s0 + 0.3, 7.65, 1.9, 0.9, 0.25, PIETRA)
    statua(F, s * XT, s0 - 0.12, 7.9, 3.05, BRONZO, braccio=s)
    F.box(s * XT, s0 + 0.06, TETTO - 0.42, 2.9, 0.06, 0.36, MOSAICO)
    # bacheche ai lati dell'ingresso
    F.box(s * 6.9, s0 + 0.18, 1.9, 1.5, 0.18, 2.4, PIETRA, 0.05); F.box(s * 6.9, s0 + 0.2, 2.15, 1.05, 0.1, 1.75, BRONZO)
    F.box(s * 6.9, s0 + 0.26, 4.3, 1.8, 0.26, 0.2, PIETRA)
    for x in (4.75, 9.35):  # lesene
        F.box(s * x, s0 + 0.14, 1.2, 0.72, 0.14, TETTO - 1.3, PIETRA)
        F.box(s * x, s0 + 0.24, TETTO - 0.62, 0.92, 0.24, 0.5, PIETRA, 0.05)
        F.box(s * x, s0 + 0.22, 7.1, 0.86, 0.22, 0.3, PIETRA)
for x in CENTRO:
    F.finestra(x, Z1, 1.4, H1, s0, vetro=GIALLO if False else VETRO, telaio=LEGNO)
    F.box(x, s0 + 0.42, Z1 - 0.42, 2.1, 0.42, 0.18, PIETRA); F.balaustra(x - 1.0, x + 1.0, Z1 - 0.26, s0 + 0.4, passo=0.3)
    # porta di legno e vetro
    F.poli([(x - 0.95, s0 - 0.42, INGRESSO), (x + 0.95, s0 - 0.42, INGRESSO), (x + 0.95, s0 - 0.42, INGRESSO + 4.1), (x - 0.95, s0 - 0.42, INGRESSO + 4.1)], VETRO)
    for d in (-0.86, -0.06, 0.06, 0.86):
        F.box(x + d, s0 - 0.28, INGRESSO, 0.15, 0.14, 4.1, LEGNO)
    for z, h in ((0, 0.55), (2.75, 0.2), (3.55, 0.55)):
        F.box(x, s0 - 0.27, INGRESSO + z, 1.9, 0.14, h, LEGNO)
    for d in (-1.08, 1.08):
        F.box(x + d, s0 + 0.1, INGRESSO, 0.26, 0.2, 4.3, LEGNO)
    F.box(x, s0 + 0.14, INGRESSO + 4.1, 2.5, 0.24, 0.32, LEGNO)
for x in (-1.48, 1.48):
    F.box(x, s0 + 0.12, 7.2, 0.5, 0.12, TETTO - 7.6, PIETRA)
    cartiglio(F, x, s0 + 0.16, TETTO - 0.75, 0.42)

ZOCCOLO = [(0.14, 0), (0.14, 0.85), (0.06, 1.0), (0, 1.0)]
CORNICIONE = [(0, 11.9), (0.12, 11.9), (0.12, 12.35), (0.2, 12.45), (0.2, 12.85), (0.75, 12.9), (0.8, 13.15), (0.95, 13.3), (0.95, 13.4), (0.1, 13.5)]
PARAPETTO = [(0.1, 13.4), (0.1, 14.25), (0.22, 14.3), (0.22, 14.5), (-0.4, 14.5), (-0.4, 13.4)]
fascia(m, GIRO, ZOCCOLO, PIETRA)
fascia(m, GIRO, [(0, 6.35), (0.1, 6.4), (0.1, 6.62), (0, 6.66)], PIETRA)
fascia(m, GIRO, CORNICIONE, PIETRA)
fascia(m, GIRO, PARAPETTO, PIETRA)
mensole(m, GIRO, 12.88)
m.oggetto('facciata_piazza', CASINO, liscio=35)

# fianchi e retro del blocco davanti
f = Pezzo()
for s in (-1, 1):
    L = Lato(f, Matrix.Translation((s * MEZZA, FONDO / 2, 0)) @ Matrix.Rotation(s * math.pi / 2, 4, 'Z'))
    X = (-4.2, 0, 4.2)
    L.muro(-FONDO / 2, FONDO / 2, 0, TETTO, [(x, 2.1, 1.35, 2.7) for x in X] + [(x, Z1, 1.35, H1) for x in X], MURO)
    for x in X:
        L.finestra(x, 2.1, 1.35, 2.7); L.finestra(x, Z1, 1.35, H1)
        L.box(x, 0.6, Z1 - 0.42, 2.2, 0.6, 0.18, PIETRA); L.balaustra(x - 1.05, x + 1.05, Z1 - 0.26, 0.58)
f.aggiungi([(-MEZZA, FONDO, 9), (MEZZA, FONDO, 9), (MEZZA, FONDO, 14.5), (-MEZZA, FONDO, 14.5)], [[0, 1, 2, 3]], MURO)
f.oggetto('fianchi_piazza', CASINO)

# ================================================================ B. sopra il cornicione: tetto di maiolica, abbaini, orologio, torrette
t = Pezzo()


def maiolica(p, a, b, c, d, nu, nv):  # falda a rombi colorati; a-b in basso, d-c in alto
    a, b, c, d = map(Vector, (a, b, c, d))
    for i in range(nu):
        for j in range(nv):
            q = [a.lerp(b, u).lerp(d.lerp(c, u), v) for u, v in ((i / nu, j / nv), ((i + 1) / nu, j / nv), ((i + 1) / nu, (j + 1) / nv), (i / nu, (j + 1) / nv))]
            k, h = (i + j) % 6, (i - j) % 6
            p.aggiungi(q, [[0, 1, 2, 3]], GIALLO if k == 0 or h == 0 else VERDE if (k == 3 and h == 3) else BLU)


zb, zt = 13.9, 16.7
A, B = (-MEZZA + 0.5, 0.5, zb), (MEZZA - 0.5, 0.5, zb)
C, D = (MEZZA - 3.2, 3.2, zt), (-MEZZA + 3.2, 3.2, zt)
E_, H_ = (MEZZA - 0.5, FONDO - 0.4, zb), (-MEZZA + 0.5, FONDO - 0.4, zb)
G_, I_ = (MEZZA - 3.2, FONDO - 3, zt), (-MEZZA + 3.2, FONDO - 3, zt)
maiolica(t, A, B, C, D, 96, 10); maiolica(t, B, E_, G_, C, 34, 10); maiolica(t, H_, A, D, I_, 34, 10); maiolica(t, E_, H_, I_, G_, 96, 10)
t.aggiungi([C, G_, I_, D], [[0, 1, 2, 3]], GRIGIO)
T = Lato(t, PIAZZA)
for g in ((D, C), (C, G_), (D, I_)):
    t.tubo([Vector(g[0]) + Vector((0, 0, 0.06)), Vector(g[1]) + Vector((0, 0, 0.06))], 0.12, BRONZO, 6)
for k in range(60):  # cresta di zinco sul colmo
    x = -MEZZA + 3.4 + (MEZZA * 2 - 6.8) * k / 59
    t.tornio([(0, 0.05), (0.3, 0.02), (0.4, 0.07), (0.55, 0.0)], BRONZO, (x, 3.2, zt + 0.1), 'z', 4)
for s in (-1, 1):
    for x in ALI:  # abbaini col timpano curvo
        T.box(s * x, 0.15, 13.6, 1.9, 2.6, 2.3, PIETRA)
        T.box(s * x, 0.2, 14.1, 1.05, 0.12, 1.65, VETRO)
        for d in (-0.5, 0, 0.5):
            T.box(s * x + d, 0.24, 14.1, 0.08, 0.08, 1.65, INFISSI)
        for d in (-0.82, 0.82):
            T.box(s * x + d, 0.3, 13.6, 0.3, 0.25, 2.2, PIETRA); T.palla(s * x + d * 1.25, 0.2, 13.9, (0.2, 0.16, 0.4), PIETRA)
        n = 10
        P = [(s * x + 1.15 * math.cos(math.pi * k / n), 15.9 + 0.75 * math.sin(math.pi * k / n)) for k in range(n + 1)]
        T.poli([(a, 0.3, b) for a, b in P], PIETRA)
        for (a, b), (c, d) in zip(P, P[1:]):
            T.poli([(a, 0.42, b + 0.08), (c, 0.42, d + 0.08), (c, -2.4, d + 0.08), (a, -2.4, b + 0.08)], PIETRA)
            T.poli([(a, 0.42, b + 0.08), (c, 0.42, d + 0.08), (c * 1 + (s * x - c) * 0.12, 0.42, d - 0.1), (a + (s * x - a) * 0.12, 0.42, b - 0.1)], PIETRA)
        T.box(s * x, 0.4, 15.8, 2.4, 0.3, 0.14, PIETRA); T.palla(s * x, 0.36, 16.25, (0.26, 0.14, 0.26), PIETRA); T.palla(s * x, 0.0, 16.95, 0.2, PIETRA)
    trofeo(T, s * (MEZZA - 0.55), 0.0, 14.5, 1.0)

# orologio con i due angeli
oy = SPORGE - 0.1
T.box(0, oy + 0.1, 13.4, 3.3, 1.5, 1.2, PIETRA); T.box(0, oy, 14.6, 2.7, 1.3, 1.75, PIETRA)
for s in (-1, 1):
    T.box(s * 1.18, oy + 0.18, 14.5, 0.42, 0.3, 1.9, PIETRA, 0.04); T.palla(s * 1.6, oy - 0.1, 14.75, (0.3, 0.3, 0.45), PIETRA, 2)
n = 14
P = [(1.65 * math.cos(math.pi * k / n), 16.35 + 1.05 * math.sin(math.pi * k / n)) for k in range(n + 1)]
T.poli([(a, oy + 0.05, b) for a, b in P], PIETRA); T.poli([(a, oy - 1.2, b) for a, b in P], PIETRA)
for (a, b), (c, d) in zip(P, P[1:]):
    T.poli([(a * 1.06, oy + 0.32, b + 0.1), (c * 1.06, oy + 0.32, d + 0.1), (c * 1.06, oy - 1.3, d + 0.1), (a * 1.06, oy - 1.3, b + 0.1)], PIETRA)
    T.poli([(a * 1.06, oy + 0.32, b + 0.1), (c * 1.06, oy + 0.32, d + 0.1), (c * 0.88, oy + 0.32, d - 0.12), (a * 0.88, oy + 0.32, b - 0.12)], PIETRA)
T.box(0, oy + 0.3, 16.3, 3.5, 0.4, 0.16, PIETRA); cartiglio(T, 0, oy + 0.15, 16.95, 0.36)
t.tornio([(17.45, 0.3), (17.7, 0.34), (17.9, 0.14), (18.15, 0.24), (18.45, 0.1), (18.7, 0.0)], PIETRA, (0, -oy + 0.5, 0), 'z', 10)
zo = 15.42
T.tondo(0, zo, 0, 0.8, oy, oy + 0.12, QUADRANTE, 32); T.tondo(0, zo, 0.8, 1.0, oy, oy + 0.22, ORO, 32)
for k in range(12):
    a = math.pi * k / 6
    t.scatola((math.sin(a) * 0.66, -oy - 0.13, zo + math.cos(a) * 0.66), (0.07, 0.03, 0.17), NERO, Matrix.Rotation(a, 3, 'Y'))
for a, l, w in ((math.radians(305), 0.42, 0.09), (math.radians(60), 0.62, 0.06)):  # le dieci e dieci
    t.scatola((math.sin(a) * l / 2, -oy - 0.16, zo + math.cos(a) * l / 2), (w, 0.03, l), NERO, Matrix.Rotation(a, 3, 'Y'))
for s in (-1, 1):
    statua(T, s * 2.35, oy - 0.45, 14.5, 2.5, BRONZO, braccio=s, ali=True)
    cartiglio(T, s * 3.6, SPORGE - 0.05, 14.55, 0.62)
t.oggetto('tetto_e_orologio', CASINO, liscio=40)

w = Pezzo()
for s in (-1, 1):
    cx, cy, a = s * XT, 1.65 - SPORGE, 2.4
    C2 = Vector((cx, cy))
    w.pelle([[(*(C2 + Vector(g)), z) for g in pianta(a, 0.55)] for z in (13.3, 16.9)], MURO)
    O = [tuple(C2 + Vector(g)) for g in pianta(a, 0.55)][::-1]
    O = O[::-1]
    fascia(w, O, [(0, 13.5), (0.2, 13.5), (0.2, 14.0), (0, 14.1)], PIETRA, True)
    fascia(w, O, [(0, 16.4), (0.14, 16.45), (0.14, 16.75), (0.55, 16.85), (0.62, 17.1), (0.75, 17.2), (0.75, 17.32), (-0.3, 17.4)], PIETRA, True)
    mensole(w, O + O[:1], 16.84, 0.46, (0.18, 0.4, 0.26))
    for k in range(4):  # occhi rotondi con la finestra quadra
        L = Lato(w, Matrix.Translation((cx, cy, 0)) @ Matrix.Rotation(k * math.pi / 2, 4, 'Z') @ Matrix.Translation((0, -a, 0)))
        L.tondo(0, 15.25, 0.62, 0.92, 0, 0.2, PIETRA); L.tondo(0, 15.25, 0, 0.62, 0, 0.06, PIETRA)
        L.box(0, 0.12, 14.9, 0.7, 0.1, 0.7, VETRO); L.box(0, 0.15, 14.9, 0.07, 0.1, 0.7, INFISSI)
        for g in range(4):
            q = math.pi / 4 + g * math.pi / 2
            L.palla(1.05 * math.cos(q), 0.1, 15.25 + 1.05 * math.sin(q), 0.2, PIETRA)
        for x in (-1.55, 1.55):
            L.box(x, 0.13, 14.0, 0.42, 0.13, 2.45, PIETRA)
        cartiglio(L, 0, 0.62, 17.75, 0.42)
        # occhio di bue di rame alla base della cupola
        L.palla(0, -0.12, 18.75, (0.34, 0.2, 0.42), BRONZO, 2)
    prof = [(2.24, 17.3), (2.28, 17.6), (2.3, 17.95), (2.29, 18.3), (2.24, 18.65), (2.15, 19.0), (2.02, 19.33), (1.85, 19.65),
            (1.65, 19.95), (1.42, 20.23), (1.17, 20.48), (0.9, 20.7), (0.64, 20.88), (0.4, 21.1)]
    cupolino(w, (cx, cy), prof, lambda i, j: ((BLU if (i // 4 + j // 4) % 2 else VERDE) if (i % 4, j % 4) in ((1, 1), (3, 3)) else
              GIALLO if (i % 4, j % 4) in ((1, 3), (3, 1)) else CREMA), (12, 4))
    for i in range(8):  # costole
        for u in (1,):
            w.tubo([(*(C2 + Vector(pianta(r, r * 0.36)[i])), z) for r, z in prof], 0.075, PIETRA, 5)
    for i in range(4):
        q = pianta(2.45, 0.9)[i * 2 + 1]
        w.tornio([(17.35, 0.24), (17.6, 0.12), (17.85, 0.26), (18.1, 0.2), (18.35, 0.0)], PIETRA, (cx + q[0] * 0.98, cy + q[1] * 0.98, 0), 'z', 8)
    w.tornio([(21.1, 0.8), (21.3, 0.86), (21.4, 0.5), (21.75, 0.42), (21.9, 0.62), (22.05, 0.34), (22.35, 0.4), (22.6, 0.2), (22.8, 0.3),
              (23.0, 0.13), (23.4, 0.09), (23.5, 0.03), (25.4, 0.012)], PIETRA, (cx, cy, 0), 'z', 12)
w.oggetto('torrette', CASINO, liscio=35)

# ================================================================ C. ingresso: gradini, pensilina, lanterne, vasi
g = Pezzo()


def ferro_di_cavallo(lx, sporto, y0, n=14):  # pianta con le estremità tonde, da sinistra a destra
    r = sporto
    return ([(-lx - 0.0 + r * (1 - math.cos(math.pi / 2 * k / n)) - r, y0 - r * math.sin(math.pi / 2 * k / n)) for k in range(n + 1)]
            + [(lx + r * math.sin(math.pi / 2 * k / n), y0 - r * math.cos(math.pi / 2 * k / n)) for k in range(n + 1)])


for k in range(6):
    z0, z1 = k * 0.2, (k + 1) * 0.2
    P = ferro_di_cavallo(5.0, 4.4 - k * 0.42, -SPORGE)
    g.pelle([[(x, y, z) for x, y in P] for z in (z0, z1)], BIANCA)
    Q = ferro_di_cavallo(5.0, 4.4 - k * 0.42 - 0.09, -SPORGE)
    g.aggiungi([(x, y, z1 + 0.012) for x, y in Q], [list(range(len(Q)))], PASSATOIA)
L = Lato(g, PIAZZA)
for x in (-1.5, 1.5):  # corrimano d'ottone
    g.tubo([(x, -SPORGE - 1.9, 2.1), (x, -SPORGE - 4.3, 0.95)], 0.045, ORO, 8)
    for y, z in ((-1.95, 1.2), (-4.2, 0.0)):
        g.tubo([(x, -SPORGE + y, z), (x, -SPORGE + y, z + 1.0)], 0.04, ORO, 8)
for x in (-7.4, -5.0, -1.5, 1.5, 5.0, 7.4):
    y = -SPORGE - (0.75 if abs(x) < 7 else 0.55)
    g.scatola((x, y, INGRESSO + 0.3), (0.95, 0.75, 0.55), LEGNO, smusso=0.03)
    g.sfera((x, y, INGRESSO + 0.62), (0.45, 0.35, 0.18), FOGLIE, 2)
    g.tubo([(x, y, INGRESSO + 0.5), (x, y, INGRESSO + 1.4)], 0.04, LEGNO, 5); g.sfera((x, y, INGRESSO + 1.6), (0.34, 0.34, 0.34), FOGLIE, 2)
g.oggetto('ingresso', CASINO)

p = Pezzo()
L = Lato(p, PIAZZA)
SP, ZP = 4.7, 6.3
fuori = ferro_di_cavallo(5.0, SP, -SPORGE, 10)
dentro = ferro_di_cavallo(5.0, SP - 0.05, -SPORGE, 10)
for i in range(len(fuori) - 1):  # vetri: falda che sale verso l'orlo
    a, b = Vector(fuori[i]), Vector(fuori[i + 1])
    a1, b1 = (Vector((max(min(v.x, CORPO), -CORPO) * (0.96 if abs(v.x) > 5 else 1), -SPORGE)) for v in (a, b))
    if (b - a).length > 1:
        n = 12
        pezzi = [(a.lerp(b, k / n), a.lerp(b, (k + 1) / n), a1.lerp(b1, k / n), a1.lerp(b1, (k + 1) / n)) for k in range(n)]
    else:
        pezzi = [(a, b, a1, b1)]
    for q0, q1, r0, r1 in pezzi:
        p.aggiungi([(*q0, ZP + 0.45), (*q1, ZP + 0.45), (*r1, ZP + 0.1), (*r0, ZP + 0.1)], [[0, 1, 2, 3]], VELO)
        p.tubo([(*q0, ZP + 0.45), (*r0, ZP + 0.1)], 0.045, FERRO, 4)
for frac in (0.33, 0.66):
    p.tubo([(*Vector((x, -SPORGE)).lerp(Vector((x, y)), frac), ZP + 0.1 + 0.35 * frac) for x, y in fuori], 0.04, FERRO, 4)
fascia(p, fuori, [(-0.03, ZP + 0.28), (0.06, ZP + 0.28), (0.06, ZP + 0.36), (-0.03, ZP + 0.36)], FERRO)
fascia(p, fuori, [(-0.03, ZP + 0.86), (0.08, ZP + 0.86), (0.08, ZP + 0.96), (-0.03, ZP + 0.96)], FERRO)
lung = [0.0]
for a, b in zip(fuori, fuori[1:]):
    lung.append(lung[-1] + math.dist(a, b))


def orlo(s):
    s = min(max(s, 0), lung[-1] - 1e-6)
    i = next(k for k in range(len(lung) - 1) if lung[k + 1] > s)
    return Vector(fuori[i]).lerp(Vector(fuori[i + 1]), (s - lung[i]) / (lung[i + 1] - lung[i]))


n = 58
for k in range(n):  # grata a rombi con le puntine in cima
    a, b = orlo(lung[-1] * k / n), orlo(lung[-1] * (k + 1) / n)
    if abs((a.x + b.x) / 2) > 1.75:
        p.tubo([(*a, ZP + 0.34), (*b, ZP + 0.88)], 0.02, FERRO, 4); p.tubo([(*b, ZP + 0.34), (*a, ZP + 0.88)], 0.02, FERRO, 4)
    p.tornio([(0, 0.05), (0.12, 0.09), (0.3, 0.0)], FERRO, (*a, ZP + 0.95), 'z', 5)
yo = -SPORGE - SP
p.scatola((0, yo - 0.08, ZP + 0.74), (3.6, 0.08, 1.0), FERRO)
for testo, z, h in (('CASINO', ZP + 0.93, 0.26), ('MONTE-CARLO', ZP + 0.56, 0.24)):
    scritta('insegna_' + testo.lower(), testo, ORO, CASINO, (0, yo - 0.13, z), (math.pi / 2, 0, 0), h, 3.2)
for x in (-7.9, -4.4, 4.4, 7.9):  # mensoloni di ferro battuto con le lanterne appese
    sp = SP if abs(x) < 5 else 3.7
    yb = -SPORGE - 0.1
    p.tubo([(x, yb, ZP - 2.0), (x, yb - 0.25, ZP - 1.0), (x, yb - 1.2, ZP - 0.25), (x, yb - sp + 0.7, ZP + 0.25)], 0.065, FERRO, 6, dolce=2)
    p.tubo([(x, yb, ZP - 2.1), (x, yb, ZP + 0.1), (x, yb - sp + 0.5, ZP + 0.38)], 0.065, FERRO, 6)
    for u, r in ((0.45, 0.3), (1.05, 0.22), (1.6, 0.15)):
        zc = ZP - 0.12 - (0.62 if u < 0.5 else 0.12 if u < 1.2 else -0.05)
        p.tubo([(x, yb - u + r * math.cos(a_ * 0.8) * (1 - a_ / 12), zc + r * math.sin(a_ * 0.8) * (1 - a_ / 12)) for a_ in range(10)], 0.028, FERRO, 4)
    yl = yb - sp + 0.75
    p.tubo([(x, yl, ZP + 0.3), (x, yl, ZP - 0.9)], 0.03, FERRO, 5)
    p.tornio([(-2.05, 0.05), (-1.95, 0.16), (-1.85, 0.2), (-1.2, 0.33), (-1.15, 0.38), (-0.95, 0.12), (-0.8, 0.0)], FERRO, (x, yl, ZP), 'z', 6)
    p.tornio([(-1.84, 0.215), (-1.21, 0.345)], QUADRANTE, (x, yl, ZP), 'z', 6, chiuso=False)
p.oggetto('pensilina', CASINO, liscio=30)

# ================================================================ D. corpo di mezzo coi tetti di rame e vetro
c = Pezzo()
Y0, Y1, X2, H2 = FONDO, 46.0, 17.0, 11.0
for s in (-1, 1):
    L = Lato(c, Matrix.Translation((s * X2, (Y0 + Y1) / 2, 0)) @ Matrix.Rotation(s * math.pi / 2, 4, 'Z'))
    X = [-13.2 + 4.4 * k for k in range(7)]
    L.muro(-(Y1 - Y0) / 2, (Y1 - Y0) / 2, 0, H2, [(x, 1.6, 2.0, 4.6) for x in X] + [(x, 7.4, 1.2, 2.2) for x in X], MURO)
    for x in X:
        L.arco(x, 1.6, 2.0, 4.6, MURO); L.finestra(x, 1.6, 2.0, 4.6, cornice=0); L.finestra(x, 7.4, 1.2, 2.2, cimasa=False)
        L.box(x + 2.2, 0.14, 0, 0.6, 0.14, H2, PIETRA)
    giro = [(s * X2, Y0), (s * X2, Y1)][::s]
    fascia(c, giro, ZOCCOLO, PIETRA)
    fascia(c, giro, [(0, 6.6), (0.14, 6.65), (0.14, 6.9), (0, 6.95)], PIETRA)
    fascia(c, giro, [(0, H2 - 0.4), (0.15, H2 - 0.35), (0.15, H2), (0.6, H2 + 0.1), (0.7, H2 + 0.4), (0.1, H2 + 0.5), (0.1, H2 + 1.1), (-0.3, H2 + 1.1), (-0.3, H2 + 0.3)], PIETRA)


def padiglione(x0, x1, y0, y1, z0, z1, rientro, mat, costole, passo=1.1):  # tetto a quattro falde con le costole
    r = rientro
    a = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)]
    b = [(x0 + r, y0 + r, z1), (x1 - r, y0 + r, z1), (x1 - r, y1 - r, z1), (x0 + r, y1 - r, z1)]
    c.aggiungi(a + b, [[k, (k + 1) % 4, (k + 1) % 4 + 4, k + 4] for k in range(4)] + [[4, 5, 6, 7]], mat)
    for k in range(4):
        p0, p1, q0, q1 = (Vector(v) for v in (a[k], a[(k + 1) % 4], b[k], b[(k + 1) % 4]))
        n = max(int((p1 - p0).length / passo), 1)
        for i in range(n + 1):
            c.tubo([p0.lerp(p1, i / n), q0.lerp(q1, i / n)], 0.05, costole, 4)


c.aggiungi([(-X2, Y0, H2 + 0.3), (X2, Y0, H2 + 0.3), (X2, Y1, H2 + 0.3), (-X2, Y1, H2 + 0.3)], [[0, 1, 2, 3]], GRIGIO)
padiglione(-8.5, 8.5, 15.5, 27, H2 + 1.0, H2 + 3.6, 3.4, VETRO, RAME)  # lucernario dell'atrio
c.scatola((0, 21.25, H2 + 0.6), (17.4, 11.9, 1.0), PIETRA)
padiglione(-10.5, 10.5, 28.5, 45.5, H2 + 1.3, H2 + 4.4, 5.6, RAME, RAME2)
c.scatola((0, 37, H2 + 0.75), (21.4, 17.4, 1.2), PIETRA)
for s in (-1, 1):
    x0, x1 = sorted((s * 9.6, s * 16.4))
    padiglione(x0, x1, 14.5, 27.5, H2 + 0.6, H2 + 2.0, 2.4, RAME, RAME2)
    x0, x1 = sorted((s * 11.4, s * 16.4))
    padiglione(x0, x1, 28.5, 45.0, H2 + 0.6, H2 + 2.4, 2.2, RAME, RAME2)
c.oggetto('corpo_di_mezzo', CASINO)

# ================================================================ E. l'opera: facciata sul mare
o = Pezzo()
M = Lato(o, VERSO_MARE)
HO, CM, SM = 14.0, 11.8, 1.3
G2 = [(MEZZA, Y1), (MEZZA, MARE), (CM, MARE), (CM, MARE + SM), (-CM, MARE + SM), (-CM, MARE), (-MEZZA, MARE), (-MEZZA, Y1)]
for s in (-1, 1):
    B = [(s * x, z, 1.25, h) for x in (13.6, 16.4) for z, h in ((0.9, 2.6), (5.2, 2.5), (9.6, 2.1))]
    M.muro(*sorted((s * CM, s * MEZZA)), 0, HO, B, MURO)
    for x, z, a, b in B:
        M.finestra(x, z, a, b)
    o.aggiungi([(s * CM, MARE, 0), (s * CM, MARE + SM, 0), (s * CM, MARE + SM, HO), (s * CM, MARE, HO)], [[0, 1, 2, 3]], MURO)
    L = Lato(o, Matrix.Translation((s * MEZZA, (Y1 + MARE) / 2, 0)) @ Matrix.Rotation(s * math.pi / 2, 4, 'Z'))
    B = [(x, z, 1.25, h) for x in (-5.4, -1.8, 1.8, 5.4) for z, h in ((0.9, 2.6), (5.2, 2.5), (9.6, 2.1))]
    L.muro(-8, 8, 0, HO, B, MURO)
    for x, z, a, b in B:
        L.finestra(x, z, a, b)
    Lato(o, Matrix.Translation((0, Y1, 0))).muro(*sorted((s * X2, s * MEZZA)), 0, HO, [], MURO)
Lato(o, Matrix.Translation((0, Y1, 0))).muro(-MEZZA, MEZZA, 10.5, HO + 1.7, [], MURO)
ARCHI = (-4.1, 0.0, 4.1)
B = [(x, 4.9, 2.9, 6.3) for x in ARCHI] + [(x, 0.3, 2.3, 2.9) for x in ARCHI] + [(s * 9.15, 5.4, 1.4, 3.2) for s in (-1, 1)] + [(s * 9.15, 0.6, 1.3, 2.4) for s in (-1, 1)]
M.muro(-CM, CM, 0, 4.2, [b for b in B if b[1] < 4], BIANCA, SM, 0.5)
M.muro(-CM, CM, 4.2, HO, [b for b in B if b[1] > 4], MURO, SM, 0.5)
for x in ARCHI:
    M.finestra(x, 0.3, 2.3, 2.9, SM, cornice=0.18, cimasa=False)
    M.arco(x, 4.9, 2.9, 6.3, MURO, SM, 0.5)
    M.finestra(x, 4.9, 2.9, 6.3, SM - 0.1, cornice=0)
    for d in (-1.0, 1.0):  # logge rosse dentro gli archi
        M.box(x + d, SM - 0.12, 4.9, 0.22, 0.2, 2.6, ROSSO)
    M.box(x, SM - 0.08, 7.5, 2.7, 0.3, 0.3, ROSSO); M.palla(x, SM - 0.15, 8.1, (0.5, 0.15, 0.4), ROSSO); M.box(x, SM - 0.08, 4.9, 2.7, 0.2, 0.7, ROSSO)
    cartiglio(M, x, SM + 0.2, 11.5, 0.45)
for x in (-6.15, -2.05, 2.05, 6.15):  # colonne tra gli archi
    o.tornio([(4.4, 0.42), (4.7, 0.42), (4.8, 0.3), (9.2, 0.27), (9.35, 0.42), (9.75, 0.46)], PIETRA, M.q(x, SM + 0.35, 0), 'z', 14)
    M.box(x, SM + 0.8, 4.2, 1.0, 0.8, 0.25, PIETRA); M.box(x, SM + 0.8, 9.75, 1.0, 0.8, 0.25, PIETRA); cartiglio(M, x, SM + 0.15, 10.7, 0.45)
for s in (-1, 1):
    M.finestra(s * 9.15, 5.4, 1.4, 3.2, SM); M.finestra(s * 9.15, 0.6, 1.3, 2.4, SM, cornice=0.18, cimasa=False)
    cartiglio(M, s * 9.15, SM + 0.2, 11.3, 1.15)
    for x in (7.15, 11.2):
        M.box(s * x, SM + 0.2, 4.2, 0.8, 0.2, HO - 4.3, PIETRA); M.box(s * x, SM + 0.32, HO - 0.8, 1.0, 0.32, 0.6, PIETRA, 0.05)
fascia(o, G2, ZOCCOLO, PIETRA)
fascia(o, G2, [(0, 3.95), (0.16, 4.0), (0.16, 4.3), (0, 4.36)], PIETRA)
fascia(o, G2, [(0, 8.7), (0.1, 8.74), (0.1, 8.95), (0, 9.0)][:2] + [(0.1, 8.95), (0, 9.0)], PIETRA)
fascia(o, G2, [(f_, z + HO - 12.2) for f_, z in CORNICIONE], PIETRA)
mensole(o, G2, 12.88 + HO - 12.2)
fascia(o, G2, [(f_, z + HO - 12.2) for f_, z in PARAPETTO], PIETRA)
# attico coi tre occhi, sotto la cupola
ya = SM - 0.5
M.box(0, ya, HO + 1.2, 13.4, 1.4, 3.5, PIETRA)
for x in ARCHI:
    M.tondo(x, HO + 3.0, 0.85, 1.35, ya, ya + 0.35, PIETRA); M.tondo(x, HO + 3.0, 0, 0.85, ya, ya + 0.05, VETRO)
    cartiglio(M, x, ya + 0.25, HO + 5.0, 0.75)
    for a in (0.6, 2.54):
        M.palla(x + 1.45 * math.cos(a), ya + 0.15, HO + 3.0 + 1.45 * math.sin(a), 0.3, PIETRA)
    for d in (-2.05, 2.05):
        M.palla(x + d, ya + 0.1, HO + 3.4, (0.3, 0.3, 1.1), PIETRA, 2)
o.oggetto('opera_facciate', CASINO)

for s in (-1, 1):  # muretti che chiudono sotto le volte
    o.scatola((s * (MEZZA - 0.6), 53.0, HO + 0.9), (0.5, 13.6, 1.7), PIETRA)

# tetti dell'opera e cupolone di rame
k_ = Pezzo()
for s in (-1, 1):  # volte a botte ai lati
    x0, x1 = s * 7.5, s * (MEZZA - 0.4)
    n = 10
    P = [(52.8 - 6.4 * math.cos(math.pi * i / n), HO + 1.6 + 3.0 * math.sin(math.pi * i / n)) for i in range(n + 1)]
    for (a, b), (e, d) in zip(P, P[1:]):
        k_.aggiungi([(x0, a, b), (x1, a, b), (x1, e, d), (x0, e, d)], [[0, 1, 2, 3]], RAME)
    k_.aggiungi([(x1, a, b) for a, b in P], [list(range(n + 1))], RAME2)
    for i in range(10):
        x = x0 + (x1 - x0) * i / 9
        k_.tubo([(x, a, b) for a, b in P], 0.06, RAME2, 4)
    trofeo(M, s * (MEZZA - 0.6), 0.0, HO + 2.3, 1.0)
k_.aggiungi([(-MEZZA + .3, Y1, HO + 1.5), (MEZZA - .3, Y1, HO + 1.5), (MEZZA - .3, MARE, HO + 1.5), (-MEZZA + .3, MARE, HO + 1.5)], [[0, 1, 2, 3]], GRIGIO)
CY, zc0 = 54.0, HO + 1.4
k_.scatola((0, CY, zc0 + 0.8), (14.8, 13.8, 1.6), PIETRA)
N, righe = 48, []
for j in range(13):  # pianta quadrata stondata, profilo a ferro di cavallo
    u = j / 12
    ra = math.cos(u * math.pi / 2 * 0.86) ** 0.8
    z = zc0 + 1.6 + 7.4 * math.sin(u * math.pi / 2 * 0.86) / math.sin(math.pi / 2 * 0.86)
    r = []
    for i in range(N):
        a = 2 * math.pi * i / N
        e = 2 / 3.4
        x, y = math.copysign(abs(math.cos(a)) ** e, math.cos(a)), math.copysign(abs(math.sin(a)) ** e, math.sin(a))
        r.append((x * 7.2 * ra, CY + y * 6.7 * ra, z))
    righe.append(r)
k_.pelle(righe, RAME)
for i in range(0, N, 2):
    k_.tubo([r[i] for r in righe], 0.075, RAME2, 4)
zc = righe[-1][0][2]
rx = max(x for x, _, _ in righe[-1])
k_.scatola((0, CY, zc + 0.2), (rx * 2 + 1.2, rx * 1.9 + 1.0, 0.45), BRONZO)
for s in (-1, 1):
    for q in (-1, 1):
        k_.tornio([(0, 0.22), (0.25, 0.16), (0.7, 0.34), (1.0, 0.2), (1.3, 0.0)], BRONZO, (s * (rx + 0.3), CY + q * rx * 0.9, zc + 0.4), 'z', 8)
        k_.tubo([(s * (rx + 0.3), CY + q * rx * 0.9, zc + 0.9), (s * rx * 0.6, CY + q * rx * 0.6, zc + 1.25), (0, CY, zc + 1.0)], 0.1, BRONZO, 6, dolce=1)
    for i in range(6):
        k_.tornio([(0, 0.08), (0.3, 0.12), (0.6, 0.06), (0.75, 0.1)], BRONZO, (-rx + rx * 2 * (i + 0.5) / 6, CY + s * rx * 0.92, zc + 0.4), 'z', 6)
    k_.scatola((0, CY + s * rx * 0.92, zc + 1.2), (rx * 2, 0.2, 0.14), BRONZO)
k_.tornio([(0.4, 0.9), (0.9, 0.8), (1.2, 0.4), (1.9, 0.55), (2.2, 0.28), (2.6, 0.4), (3.0, 0.1), (3.05, 0.03), (6.0, 0.012)], BRONZO, (0, CY, zc), 'z', 12)
k_.oggetto('cupolone', CASINO, liscio=40)

# le due torri belvedere
b = Pezzo()
for s in (-1, 1):
    cx, cy, a = s * 9.15, MARE - 1.3, 2.15
    C2 = Vector((cx, cy))
    O = [tuple(C2 + Vector(q)) for q in pianta(a, 0.5)]
    b.pelle([[(*q, z) for q in O] for z in (HO + 1.0, 21.6)], MURO)
    for z in (HO + 2.2, 17.6):
        fascia(b, O, [(0, z), (0.2, z + 0.06), (0.2, z + 0.4), (0, z + 0.5)], PIETRA, True)
    for k in range(4):
        L = Lato(b, Matrix.Translation((cx, cy, 0)) @ Matrix.Rotation(k * math.pi / 2, 4, 'Z') @ Matrix.Translation((0, -a, 0)))
        L.box(0, 0.05, 18.3, 1.3, 0.1, 2.6, VETRO); L.tondo(0, 20.9, 0, 0.65, 0, 0.09, VETRO, 16); L.tondo(0, 20.9, 0.65, 0.9, 0, 0.16, PIETRA, 16)
        for x in (-0.8, 0.8):
            L.box(x, 0.16, 18.2, 0.28, 0.16, 2.7, PIETRA)
        for x in (-1.5, 1.5):
            o_ = L.q(x, 0.22, 0)
            b.tornio([(18.1, 0.24), (18.3, 0.17), (20.9, 0.15), (21.2, 0.26), (21.5, 0.28)], PIETRA, o_, 'z', 8)
        L.box(0, 0.6, 18.05, 2.0, 0.6, 0.16, PIETRA); L.balaustra(-0.95, 0.95, 18.2, 0.58, passo=0.3)
        L.box(0, 0.08, HO + 2.9, 1.5, 0.08, 0.5, MOSAICO); cartiglio(L, 0, 0.5, 22.5, 0.5)
    fascia(b, O, [(0, 21.4), (0.15, 21.45), (0.15, 21.75), (0.55, 21.85), (0.65, 22.15), (-0.3, 22.25)], PIETRA, True)
    mensole(b, O + O[:1], 21.84, 0.5, (0.18, 0.38, 0.24))
    prof = [(2.1, 22.15), (2.12, 22.7), (2.02, 23.3), (1.8, 23.9), (1.45, 24.4), (1.05, 24.75)]
    cupolino(b, (cx, cy), prof, lambda i, j: CREMA if (i + j) % 4 else GIALLO, (8, 4))
    b.tornio([(24.6, 1.15), (24.8, 1.45), (24.95, 1.45), (25.0, 0.6)], PIETRA, (cx, cy, 0), 'z', 16)
    for k in range(16):  # ringhiera del belvedere
        q = 2 * math.pi * k / 16
        b.tubo([(cx + 1.36 * math.cos(q), cy + 1.36 * math.sin(q), z) for z in (24.95, 25.65)], 0.025, FERRO, 4)
    b.tubo([(cx + 1.36 * math.cos(math.pi * k / 12), cy + 1.36 * math.sin(math.pi * k / 12), 25.65) for k in range(24)], 0.035, FERRO, 5, chiuso=True)
    for k in range(8):  # lanterna a colonnine
        q = 2 * math.pi * (k + 0.5) / 8
        b.tornio([(25.0, 0.13), (25.15, 0.1), (26.9, 0.09), (27.05, 0.15)], PIETRA, (cx + 0.72 * math.cos(q), cy + 0.72 * math.sin(q), 0), 'z', 6)
    b.tornio([(27.0, 0.95), (27.15, 1.1), (27.3, 1.1), (27.4, 0.85), (27.8, 0.8), (28.15, 0.55), (28.35, 0.2), (28.6, 0.28), (28.8, 0.08), (28.85, 0.03), (31.0, 0.012)],
             BRONZO, (cx, cy, 0), 'z', 12)
b.oggetto('torri_opera', CASINO, liscio=35)

# ================================================================ vista: piazza, palme, lampioni, persone (non si esporta)
luce_e_camera((-16, -31, 3.0), (0.3, 0, 9.6), 26, cielo='#8fbde6', forza=3.4, inclina=(50, 0, -30))
vista = bpy.data.collections['Vista']


def piano(nome, x0, x1, y0, y1, z, mat):
    Pezzo().aggiungi([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [[0, 1, 2, 3]], mat).oggetto(nome, vista)


piano('terra', -300, 300, -300, 300, -0.06, materiale('terra', '#b9b1a2', 0.95))
piano('mare', -400, 400, 105, 700, -0.02, materiale('mare', '#2f6f96', 0.15))
piano('piazza', -40, 40, -36, 0, -0.03, materiale('piazza', '#d5c9b6', 0.85))
piano('strada', -60, 60, -13.5, -6.8, -0.01, materiale('asfalto', '#55575a', 0.95))
piano('terrazza', -30, 30, 62, 92, -0.03, materiale('terrazza', '#b88f86', 0.9))
v = Pezzo()
import random  # noqa: E402
caso = random.Random(5)
corteccia, fronda = materiale('palma_tronco', '#8a7258', 0.95), materiale('palma_foglie', '#4b7a35', 0.8)
for x, y in ((-20.5, -9), (20.5, -9), (-24, -21), (24, -21), (-27, 74), (27, 74)):
    h = caso.uniform(8.5, 10.5)
    v.tubo([(x, y, 0), (x + 0.15, y, h * 0.5), (x, y, h)], 0.24, corteccia, 8, dolce=1)
    for k in range(26):
        a, su = 2.4 * k, caso.uniform(-0.6, 1.1)
        u, l = Vector((math.cos(a), math.sin(a), 0)), caso.uniform(2.2, 3.1)
        P = [Vector((x, y, h)) + u * l * q + Vector((0, 0, su * l * q - (1.1 + su * 0.5) * l * q * q)) for q in (0, 0.25, 0.5, 0.75, 1)]
        w_ = Vector((-u.y, u.x, 0))
        for i in range(4):
            d0, d1 = (0.05, 0.42, 0.5, 0.36, 0.03)[i:i + 2]
            v.aggiungi([P[i] - w_ * d0, P[i], P[i] + w_ * d0, P[i + 1] + w_ * d1, P[i + 1], P[i + 1] - w_ * d1][:6], [[0, 1, 4, 5], [1, 2, 3, 4]], fronda)
v.oggetto('palme', vista)
v = Pezzo()
for x in (-10.5, 10.5):
    y = -14.6
    v.tornio([(0, 0.35), (0.5, 0.3), (0.7, 0.14), (3.6, 0.09), (4.4, 0.05)], BRONZO, (x, y, 0), 'z', 10)
    for k in range(5):
        q = 2 * math.pi * k / 4
        e = Vector((0.75 * math.cos(q), 0.75 * math.sin(q), 0)) if k < 4 else Vector()
        z = 3.7 if k < 4 else 4.4
        v.tubo([(x, y, 3.2), Vector((x, y, z - 0.1)) + e], 0.04, BRONZO, 5)
        v.tornio([(0, 0.14), (0.45, 0.25)], QUADRANTE, Vector((x, y, z)) + e, 'z', 6)
        v.tornio([(0.45, 0.28), (0.65, 0.1), (0.8, 0.0)], BRONZO, Vector((x, y, z)) + e, 'z', 6)
v.oggetto('lampioni', vista)
stoffa = materiale('persona', '#2d4d7c', 0.8)
for nome, x, y in (('persona_1m75', -6.8, -7.4), ('persona_mare', 5, 68)):
    u = Pezzo()
    for l in (-1, 1):
        u.tubo([(x + l * 0.11, y, 0), (x + l * 0.09, y, 0.92)], 0.085, stoffa); u.tubo([(x + l * 0.23, y, 1.44), (x + l * 0.3, y, 0.87)], 0.055, stoffa)
    u.sfera((x, y, 1.17), (0.22, 0.14, 0.36), stoffa, 2).sfera((x, y, 1.63), (0.1, 0.11, 0.125), stoffa, 2)
    u.oggetto(nome, vista)

# ---------------------------------------------------------------- controlli
bpy.context.view_layer.update()
tri = {}
for ob in CASINO.objects:
    ob.data.calc_loop_triangles()
    tri[ob.name] = len(ob.data.loop_triangles)
P = [ob.matrix_world @ q.co for ob in CASINO.objects for q in ob.data.vertices]
assert min(q.z for q in P) > -0.01, 'qualcosa sotto terra'
simm = [max(q.x for q in P), -min(q.x for q in P)]
assert abs(simm[0] - simm[1]) < 0.3, simm
print('triangoli', sum(tri.values()), tri, 'alto', round(max(q.z for q in P), 1), 'largo', round(sum(simm), 1),
      'lungo', round(max(q.y for q in P) - min(q.y for q in P), 1))
for schermo in bpy.data.screens:
    for area in schermo.areas:
        if area.type == 'VIEW_3D':
            area.spaces[0].shading.type = 'MATERIAL'
            area.spaces[0].region_3d.view_perspective = 'CAMERA'
            area.spaces[0].clip_end = 2000
if '--prova' not in sys.argv:
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(QUI, 'casino-monaco.blend'), compress=True)
