# Oggetti tipici delle piste (docs/oggetti-piste.md): la Biosfera di Montréal, il padiglione dell'Expo 67 (Canada).
#   blender -b --factory-startup --python blender/biosfera_montreal_build.py
# Scrive blender/biosfera-montreal.blend. Ingresso verso -Y, terra a z = 0, metri, origine al centro della cupola.
import math
import os
import random
import sys

import bpy
from mathutils import Matrix, Vector

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
from kart_attrezzi import Pezzo, luce_e_camera, materiale, pulisci, raccolta  # noqa: E402

pulisci()
BIO = raccolta('Biosfera di Montréal')
TUBI = materiale('bio_tubi_fuori', '#eef1f2', 0.45, 0.2)
TUBI2 = materiale('bio_tubi_dentro', '#c3cacf', 0.5, 0.3)
ACCIAIO = materiale('bio_acciaio', '#b4bcc1', 0.5, 0.4)
CEMENTO = materiale('bio_cemento', '#c9c5bb', 0.9)
SCURO = materiale('bio_sotto', '#6d7577', 0.8)
PIANO = materiale('bio_pavimenti', '#a9aaa5', 0.9)
VETRO = materiale('bio_vetro', '#7fb5b0', 0.1, 0.1, alfa=0.55)
VETRO2 = materiale('bio_vetro_scuro', '#3c5a5e', 0.12, 0.2)
LAMELLE = materiale('bio_lamelle', '#d8d6cb', 0.7)
EDERA = materiale('bio_edera', '#3f6a33', 0.95)

R, ALTO, FREQ, SPESSO = 38.0, 62.0, 16, 1.05  # raggio, altezza, divisioni di ogni lato, distanza tra le due reti
CZ = ALTO - R
GIRA = Matrix.Rotation(-math.pi / 2, 4, 'Z')  # dalle foto dall'alto (ingresso a destra) alla nostra misura (ingresso a -Y)


# ================================================================ A. la cupola: triangoli fuori, esagoni dentro, aste a stella
def icosfera(f):  # vertici sulla sfera unitaria e triangoli, un vertice in cima così le file sono orizzontali
    V = [Vector((0, 0, 1))] + [Vector((2 * math.cos(k * math.tau / 5), 2 * math.sin(k * math.tau / 5), 1)) / 5 ** 0.5 for k in range(5)]
    V += [-v for v in V]
    lato = min((V[0] - V[k]).length for k in range(1, 6)) + 1e-4
    T = [(a, b, c) for a in range(12) for b in range(a + 1, 12) for c in range(b + 1, 12)
         if max((V[a] - V[b]).length, (V[b] - V[c]).length, (V[a] - V[c]).length) < lato]
    assert len(T) == 20
    P, F, dove = [], [], {}

    def nodo(v):
        v = v.normalized()
        k = tuple(round(x, 4) for x in v)
        if k not in dove:
            dove[k] = len(P)
            P.append(v)
        return dove[k]
    for a, b, c in T:
        A, B, C = V[a], V[b], V[c]
        n = lambda i, j: nodo(A * (f - i - j) + B * i + C * j)
        for i in range(f):
            for j in range(f - i):
                F.append((n(i, j), n(i + 1, j), n(i, j + 1)))
                if i + j < f - 1:
                    F.append((n(i + 1, j), n(i + 1, j + 1), n(i, j + 1)))
    return P, F


P, F = icosfera(FREQ)
assert len(P) == 10 * FREQ ** 2 + 2 and len(F) == 20 * FREQ ** 2, (len(P), len(F))
fuori = [Vector((v.x * R, v.y * R, v.z * R + CZ)) for v in P]
centri = [(P[a] + P[b] + P[c]).normalized() for a, b, c in F]
dentro = [Vector((v.x, v.y, v.z)) * (R - SPESSO) + Vector((0, 0, CZ)) for v in centri]
lati = {}
for k, t in enumerate(F):
    for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
        lati.setdefault((min(a, b), max(a, b)), []).append(k)


def asta(p, a, b, r, mat):  # tubo a tre facce, tagliato a terra
    if a.z < 0 and b.z < 0:
        return 0
    if a.z < 0 or b.z < 0:
        c = a.lerp(b, a.z / (a.z - b.z))
        a, b = (c, b) if a.z < 0 else (a, c)
    t = (b - a)
    if t.length < 0.05:
        return 0
    t.normalize()
    u = t.orthogonal().normalized()
    w = t.cross(u)
    d = [(u * math.cos(k * math.tau / 3) + w * math.sin(k * math.tau / 3)) * r for k in range(3)]
    p.aggiungi([a + x for x in d] + [b + x for x in d], [[k, (k + 1) % 3, (k + 1) % 3 + 3, k + 3] for k in range(3)], mat)
    return 1


rete, esa, stelle = Pezzo(), Pezzo(), Pezzo()
conta = [0, 0, 0]
for (a, b), t in lati.items():
    conta[0] += asta(rete, fuori[a], fuori[b], 0.062, TUBI)
    conta[1] += asta(esa, dentro[t[0]], dentro[t[1]], 0.045, TUBI2)
for k, t in enumerate(F):
    for a in t:
        conta[2] += asta(stelle, fuori[a], dentro[k], 0.04, TUBI2)
for r, z, m in ((math.sqrt(R * R - CZ * CZ), 0.12, 0.13), (math.sqrt((R - SPESSO) ** 2 - CZ * CZ), 0.12, 0.09)):  # anelli di base
    rete.tubo([(r * math.cos(k * math.tau / 90), r * math.sin(k * math.tau / 90), z) for k in range(90)], m, TUBI, 6, chiuso=True)
rete.oggetto('cupola_triangoli', BIO, liscio=170)
esa.oggetto('cupola_esagoni', BIO, liscio=170)
stelle.oggetto('cupola_aste', BIO, liscio=170)

base = Pezzo()  # cordolo di cemento
rb = math.sqrt(R * R - CZ * CZ)
base.pelle([[(r * math.cos(k * math.tau / 90), r * math.sin(k * math.tau / 90), z) for k in range(90)]
            for r, z in ((rb + 0.9, 0), (rb + 0.9, 0.3), (rb - 1.8, 0.3), (rb - 1.8, 0))], CEMENTO, False)
base.oggetto('cordolo', BIO)


# ================================================================ B. dentro: piattaforme su travature, torre di vetro, scale
def reticolo(p, x0, x1, y0, y1, z, alto, passo=3.0):  # travatura spaziale sotto una piattaforma
    nx, ny = max(round((x1 - x0) / passo), 1), max(round((y1 - y0) / passo), 1)
    dx, dy = (x1 - x0) / nx, (y1 - y0) / ny
    A = lambda i, j: Vector((x0 + i * dx, y0 + j * dy, z))
    B = lambda i, j: Vector((x0 + (i + 0.5) * dx, y0 + (j + 0.5) * dy, z - alto))
    for i in range(nx + 1):
        for j in range(ny + 1):
            if i < nx:
                asta(p, A(i, j), A(i + 1, j), 0.09, ACCIAIO)
            if j < ny:
                asta(p, A(i, j), A(i, j + 1), 0.09, ACCIAIO)
            if i < nx and j < ny:
                for a, b in ((0, 0), (1, 0), (0, 1), (1, 1)):
                    asta(p, B(i, j), A(i + a, j + b), 0.07, ACCIAIO)
                if i < nx - 1:
                    asta(p, B(i, j), B(i + 1, j), 0.09, ACCIAIO)
                if j < ny - 1:
                    asta(p, B(i, j), B(i, j + 1), 0.09, ACCIAIO)


def parapetto(p, giro, z, h=1.1, passo=2.0, chiuso=True):
    G = [Vector((x, y, z)) for x, y in giro]
    for a, b in zip(G, G[1:] + (G[:1] if chiuso else [])):
        n = max(round((b - a).length / passo), 1)
        for k in range(n + 1):
            q = a.lerp(b, k / n)
            asta(p, q, q + Vector((0, 0, h)), 0.035, ACCIAIO)
        for f in (0.35, 0.68, 1.0):
            asta(p, a + Vector((0, 0, h * f)), b + Vector((0, 0, h * f)), 0.035, ACCIAIO)


def piattaforma(p, x0, x1, y0, y1, z, colonne, alto=1.9, giu=0.0):
    p.scatola(((x0 + x1) / 2, (y0 + y1) / 2, z - 0.18), (x1 - x0, y1 - y0, 0.36), PIANO)
    p.scatola(((x0 + x1) / 2, (y0 + y1) / 2, z - 0.2), (x1 - x0 + 0.3, y1 - y0 + 0.3, 0.3), ACCIAIO)
    reticolo(p, x0 + 0.2, x1 - 0.2, y0 + 0.2, y1 - 0.2, z - 0.4, alto)
    parapetto(p, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], z)
    for x, y in colonne:
        p.tornio([(giu, 0.75), (giu + 0.4, 0.42), (z - alto - 0.9, 0.42), (z - alto - 0.3, 0.8)], ACCIAIO, (x, y, 0), 'z', 12)


def scala(p, x, y, z0, z1, lunga=5.0, larga=1.5, passo=3.0):  # scale a rampe alterne attorno a quattro montanti
    n = max(round((z1 - z0) / passo), 1)
    dz = (z1 - z0) / n
    for sx in (-1, 1):
        for sy in (-1, 1):
            p.tubo([(x + sx * (lunga / 2 + 1.2), y + sy * (larga + 0.15), z0), (x + sx * (lunga / 2 + 1.2), y + sy * (larga + 0.15), z1)], 0.11, ACCIAIO, 6)
    for i in range(n):
        v, ly = (1 if i % 2 == 0 else -1), (larga / 2 + 0.05) * (1 if i % 2 == 0 else -1)
        a, b = Vector((x - v * lunga / 2, y + ly, z0 + i * dz)), Vector((x + v * lunga / 2, y + ly, z0 + (i + 1) * dz))
        for w in (-larga / 2, larga / 2):
            asta(p, a + Vector((0, w, 0)), b + Vector((0, w, 0)), 0.12, ACCIAIO)
            asta(p, a + Vector((0, w, 1)), b + Vector((0, w, 1)), 0.035, ACCIAIO)
        for k in range(12):
            c = a.lerp(b, (k + 0.5) / 12)
            p.scatola(c, (lunga / 12 * 1.05, larga, 0.07), PIANO)
        p.scatola((b.x + v * 0.65, y, b.z - 0.05), (1.3, larga * 2 + 0.1, 0.12), PIANO)
        parapetto(p, [(b.x, y - larga), (b.x + v * 1.25, y - larga), (b.x + v * 1.25, y + larga), (b.x, y + larga)], b.z, 1.0, 1.5, False)


def scatola_vetro(p, x0, x1, y0, y1, z0, z1, passo=3.0, piano=3.6, vetro=VETRO):  # vetrata coi montanti
    c, d = Vector(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)), Vector((x1 - x0, y1 - y0, z1 - z0))
    p.scatola(c, d, vetro)
    p.scatola((c.x, c.y, z1 + 0.2), (d.x + 0.3, d.y + 0.3, 0.4), CEMENTO)
    nz = max(round(d.z / piano), 1)
    for a, b in (((x0, y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0))):
        a, b = Vector((*a, 0)), Vector((*b, 0))
        n = max(round((b - a).length / passo), 1)
        for k in range(n):
            q = a.lerp(b, k / n)
            p.tubo([(q.x, q.y, z0), (q.x, q.y, z1)], 0.09, TUBI, 4)
        for k in range(nz + 1):
            z = z0 + d.z * k / nz
            p.tubo([(a.x, a.y, z), (b.x, b.y, z)], 0.07, TUBI, 4)


p = Pezzo()
# piattaforma lunga, a 27 m, con la tettoia di lamelle e il tamburo tondo
piattaforma(p, -11, 21, 1, 13.5, 27, [(-4, 3.5), (-4, 11), (6, 3.5), (6, 11), (15.5, 3.5), (15.5, 11)])
for k in range(30):
    x = -9 + k * 0.92
    p.scatola((x, 7.8, 31.2 + k * 0.035), (0.6, 8.6, 0.08), LAMELLE, Matrix.Rotation(-0.5, 3, 'Y'))
for y in (3.8, 11.8):
    p.tubo([(-9.6, y, 30.9), (18.4, y, 32.0)], 0.14, ACCIAIO, 6)
    for x in (-8, 0.5, 9, 17.5):
        p.tubo([(x, y, 27), (x, y, 31.0 + (x + 9) * 0.038)], 0.13, ACCIAIO, 6)
tx, ty = 5.5, 16.5  # tamburo su mensola, accanto alla piattaforma
p.scatola((tx, 14.8, 26.7), (6.5, 7.0, 0.35), PIANO); reticolo(p, tx - 3.1, tx + 3.1, 13.6, 18.2, 26.4, 1.6, 2.4)
parapetto(p, [(tx - 3.2, 13.5), (tx - 3.2, 18.3), (tx + 3.2, 18.3), (tx + 3.2, 13.5)], 26.9, chiuso=False)
for k in range(6):
    a = k * math.tau / 6
    p.tubo([(tx + 2.0 * math.cos(a), ty + 2.0 * math.sin(a), 26.9), (tx + 2.0 * math.cos(a), ty + 2.0 * math.sin(a), 32.6)], 0.12, ACCIAIO, 6)
p.tornio([(32.4, 2.9), (32.6, 3.0), (32.7, 2.4), (36.0, 2.4), (36.05, 2.55), (36.3, 2.55), (36.4, 1.4), (36.0, 1.3)], TUBI, (tx, ty, 0), 'z', 24)
for k in range(24):
    a = k * math.tau / 24
    p.tubo([(tx + 2.42 * math.cos(a), ty + 2.42 * math.sin(a), 32.8), (tx + 2.42 * math.cos(a), ty + 2.42 * math.sin(a), 35.9)], 0.07, ACCIAIO, 4)
scala(p, 17.0, -1.6, 6.1, 27, 4.6, 1.2)  # la scala a rampe che si vede dal laghetto
# piattaforma quadrata a 30 m, a due piani, con la tettoia
piattaforma(p, -27, -12.5, -11, 4.5, 28.5, [(-24, -8), (-24, 1.5), (-15.5, -8), (-15.5, 1.5)])
piattaforma(p, -26, -13.5, -10, 3.5, 33.0, [], 0.9)
for x in (-25, -19.7, -14.5):
    for y in (-9, 2.5):
        p.tubo([(x, y, 28.5), (x, y, 37.0)], 0.16, ACCIAIO, 6)
scatola_vetro(p, -23, -15, -7, 1, 28.5, 32.0, 2.0, 3.4)
p.scatola((-19.75, -3.25, 37.1), (13.5, 14.5, 0.3), LAMELLE)
reticolo(p, -26.3, -13.2, -10.3, 3.8, 36.9, 0.8, 3.2)
# torre di vetro e torre degli ascensori
scatola_vetro(p, -24.5, -12.5, 5.6, 12.6, 0, 38.5, 3.0, 3.85)
p.scatola((-18.5, 9.1, 19), (3.0, 5.0, 37.5), CEMENTO)
for z in range(4, 38, 4):
    p.scatola((-18.5, 9.1, z), (11.6, 6.6, 0.25), PIANO)
p.scatola((-10.2, 9.1, 20.5), (3.6, 4.2, 41.0), CEMENTO, smusso=0.08)
p.scatola((-8.38, 9.1, 20.0), (0.12, 2.2, 38.0), VETRO2)
p.scatola((-10.2, 9.1, 41.6), (2.4, 2.8, 1.4), ACCIAIO)
# piattaforma bassa a 14 m vicino all'ingresso, e quella di mezzo
piattaforma(p, -4, 11, -25, -8, 14, [(-1.5, -22), (8.5, -22), (-1.5, -11), (8.5, -11)])
scatola_vetro(p, -1, 7, -21, -12, 14, 17.4, 2.0, 3.4)
p.scatola((3.5, -16.5, 18.4), (15.5, 16, 0.25), LAMELLE); reticolo(p, -4, 11, -24.3, -8.7, 18.2, 0.9)
for x in (-3.5, 10.5):
    for y in (-24, -9):
        p.tubo([(x, y, 14), (x, y, 18.3)], 0.14, ACCIAIO, 6)
scala(p, -8.4, -14, 0.3, 14, 4.6, 1.2)
piattaforma(p, -15, -4, -5, 5, 9.5, [(-13, -3), (-13, 3), (-6, -3), (-6, 3)], 1.4)
p.tubo([(-9.5, 5, 9.6), (-9.5, 7.5, 9.6)], 0.2, ACCIAIO, 6)
# passerelle in aria tra i piani
for a, b, w in (((-12.5, 0, 28.3), (-11, 4, 27.0), 2.4),):
    a, b = Vector(a), Vector(b)
    p.aggiungi([a + Vector((0, -w / 2, 0)), a + Vector((0, w / 2, 0)), b + Vector((0, w / 2, 0)), b + Vector((0, -w / 2, 0))], [[0, 1, 2, 3]], PIANO)
# museo al piano terra
scatola_vetro(p, 2, 24, -7, 9, 0, 5.2, 2.75, 5.2, VETRO2)
p.scatola((13, 1, 5.75), (23.5, 17.5, 0.7), CEMENTO)
p.v = [GIRA @ v for v in p.v]
p.oggetto('interno', BIO, liscio=35)

# ================================================================ C. ingresso: passerella coperta, corpi bassi ai lati, muro con l'edera
e = Pezzo()
e.scatola((40, -8.5, 5.4), (36, 6.2, 0.5), CEMENTO); e.scatola((40, -8.5, 4.95), (35, 5.4, 0.4), SCURO)
for x in (32, 38, 44, 50, 56):
    for y in (-10.9, -6.1):
        e.scatola((x, y, 2.4), (0.6, 0.6, 4.8), CEMENTO, smusso=0.05)
scatola_vetro(e, 27.5, 34, -11, -6, 0.0, 4.7, 1.6, 4.7, VETRO2)
parapetto(e, [(24, -11.4), (57.8, -11.4), (57.8, -5.6), (24, -5.6)], 5.65)
e.scatola((49, 4.5, 2.1), (16, 15, 4.2), CEMENTO); e.scatola((49, 4.5, 4.4), (17, 16, 0.4), CEMENTO)
for x in (45, 52):
    e.scatola((x, 6, 5.0), (1.8, 1.8, 0.9), TUBI, smusso=0.05)
for y in (-0.5, 3.5, 7.5):
    e.scatola((57.02, y, 2.0), (0.1, 2.6, 2.4), VETRO2)
e.scatola((62, -13.0, 1.5), (40, 0.5, 3.0), CEMENTO)
caso = random.Random(3)
for k in range(70):
    x = 43 + 24 * caso.random()
    e.sfera((x, -13.35, 0.9 + 1.7 * caso.random()), (0.9, 0.25, 0.7), EDERA, 1)
for k in range(6):  # pannelli della mostra lungo la vasca
    e.scatola((44 + k * 6.5, -14.4, 1.6), (0.35, 1.5, 3.2), ACCIAIO, smusso=0.04)
e.v = [GIRA @ v for v in e.v]
e.oggetto('ingresso', BIO)

# ================================================================ vista: prato, laghetto, alberi, persone (non si esporta)
da = GIRA @ Vector((104, -33, 2.6))
luce_e_camera(da, (1.5, 0, 26.5), 27, cielo='#6fb0e6', forza=3.4, inclina=(52, 0, -50))
vista = bpy.data.collections['Vista']


def piano(nome, x0, x1, y0, y1, z, mat):
    q = Pezzo().aggiungi([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [[0, 1, 2, 3]], mat)
    q.v = [GIRA @ v for v in q.v]
    q.oggetto(nome, vista)


piano('prato', -500, 500, -500, 500, -0.06, materiale('prato', '#6f9150', 0.95))
piano('piazzale', 30, 130, -13, 14, -0.03, materiale('piazzale', '#cfc8ba', 0.9))
piano('bordo_vasca', 37, 101, -41, -13.2, -0.02, materiale('bordo_vasca', '#dcd9d0', 0.9))
piano('vasca', 38.2, 99.8, -39.8, -15.8, 0.02, materiale('acqua', '#27424a', 0.05))
terra = Pezzo()
terra.aggiungi([(28 * math.cos(k * math.tau / 60), 28 * math.sin(k * math.tau / 60), 0.02) for k in range(60)], [list(range(60))], materiale('giardino', '#7b8f58', 0.95))
terra.oggetto('giardino', vista)
v = Pezzo()
tronco, chioma, chioma2 = materiale('tronco', '#5d4a38', 0.95), materiale('chioma', '#416f2f', 0.95), materiale('chioma_acero', '#b5532a', 0.95)
posti = [(84, -50, 13), (70, -49, 12), (56, -52, 14), (40, -48, 11), (24, -46, 12)] + [(56 + k * 9, 24 + 5 * (k % 2), 10 + k % 3) for k in range(5)]
posti += [(60 * math.cos(a), 60 * math.sin(a), 11 + 3 * caso.random()) for a in (math.radians(d) for d in range(75, 262, 11))]
posti += [(-5 + 9 * k, -20 - (k % 2) * 3, 5) for k in range(-1, 0)] + [(16, 15, 6), (20, -16, 5)]
for i, (x, y, h) in enumerate(posti):
    x, y, _ = GIRA @ Vector((x, y, 0))
    v.tubo([(x, y, 0), (x, y, h * 0.5)], h * 0.025, tronco, 6)
    for k in range(9):
        a, d = k * 2.4, h * 0.2 * (k > 0)
        r = h * (0.17 + 0.08 * caso.random())
        v.sfera((x + d * math.cos(a), y + d * math.sin(a), h * (0.5 + 0.38 * caso.random())), (r, r, r * 0.85), chioma2 if i in (7, 12, 20) else chioma, 2)
v.oggetto('alberi', vista)
stoffa = materiale('persona', '#2d4d7c', 0.8)
for nome, x, y, z in (('persona_1m75', 80, -14.6, 0), ('persona_2', 50, -14.6, 0), ('persona_piattaforma', 19.5, 2.2, 27)):
    x, y, _ = GIRA @ Vector((x, y, 0))
    u = Pezzo()
    for l in (-1, 1):
        u.tubo([(x + l * 0.11, y, z), (x + l * 0.09, y, z + 0.92)], 0.085, stoffa); u.tubo([(x + l * 0.23, y, z + 1.44), (x + l * 0.3, y, z + 0.87)], 0.055, stoffa)
    u.sfera((x, y, z + 1.17), (0.22, 0.14, 0.36), stoffa, 2).sfera((x, y, z + 1.63), (0.1, 0.11, 0.125), stoffa, 2)
    u.oggetto(nome, vista)

# ---------------------------------------------------------------- controlli
bpy.context.view_layer.update()
tri = {}
for ob in BIO.objects:
    ob.data.calc_loop_triangles()
    tri[ob.name] = len(ob.data.loop_triangles)
P_ = [q.co for q in bpy.data.objects['cupola_triangoli'].data.vertices]
assert abs(max(q.z for q in P_) - ALTO) < 0.2 and abs(max(q.x for q in P_) - R) < 0.3, 'misure della cupola'
fuoriuscite = [q.co for q in bpy.data.objects['interno'].data.vertices if (q.co - Vector((0, 0, CZ))).length > R - SPESSO - 0.3]
assert not fuoriuscite, ('piattaforme che bucano la cupola', len(fuoriuscite), fuoriuscite[:3])
print('triangoli', sum(tri.values()), tri, 'aste', conta, 'alto', round(max(q.z for q in P_), 1), 'largo', round(2 * max(q.x for q in P_), 1),
      'lato medio', round(sum((fuori[a] - fuori[b]).length for a, b in lati) / len(lati), 2))
for schermo in bpy.data.screens:
    for area in schermo.areas:
        if area.type == 'VIEW_3D':
            area.spaces[0].shading.type = 'MATERIAL'
            area.spaces[0].region_3d.view_perspective = 'CAMERA'
            area.spaces[0].clip_end = 2000
if '--prova' not in sys.argv:
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(QUI, 'biosfera-montreal.blend'), compress=True)
