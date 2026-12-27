# Oggetti tipici delle piste (docs/oggetti-piste.md): yacht e barche del porto di Monaco, sette modelli.
#   blender -b --factory-startup --python blender/barche_monaco_build.py
# Scrive blender/barche-monaco.blend. Ogni barca è fatta attorno alla sua origine (mezzo della barca, a pelo d'acqua),
# prua verso -Y, poppa verso +Y, metri; nel file sono solo spostate all'ormeggio. I nomi sulle poppe sono inventati.
import math
import os
import sys

import bpy
from mathutils import Matrix, Vector

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
from kart_attrezzi import Pezzo, luce_e_camera, materiale, pulisci, raccolta, scritta  # noqa: E402

pulisci()
BIANCO = materiale('barca_bianco', '#f4f4f1', 0.25)
PANNA = materiale('barca_cuscini', '#e6dcc8', 0.9)
BLU = materiale('barca_blu_notte', '#1b2a40', 0.2)
GRIGIO = materiale('barca_grigio', '#8d949a', 0.35, 0.3)
VETRO = materiale('barca_vetri', '#10161d', 0.06, 0.3)
TEAK = materiale('barca_teak', '#c39a66', 0.8)
MOGANO = materiale('barca_mogano', '#7a3315', 0.12)
CROMO = materiale('barca_acciaio', '#cfd4d8', 0.2, 0.9)
NERO = materiale('barca_nero', '#17181b', 0.5)
SOTTO = materiale('barca_antivegetativa', '#23354a', 0.8)
TELO = materiale('barca_telo_blu', '#23437a', 0.9)
VELA = materiale('barca_vela', '#ece8dc', 0.9)
ACQUA = materiale('barca_vasca', '#4fc0cf', 0.08)
ROSSO = materiale('barca_rosso', '#c3202c', 0.8)
VERDE = materiale('barca_verde', '#1f8a4c', 0.8)
GOMMA = materiale('barca_gomma', '#b9bec2', 0.7)

liscia = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(max((x - a) / (b - a), 0), 1))


class Scafo:
    """Scafo da una linea di bordo e una di coperta. u: 0 a poppa, 1 a prua; bordo(u) e ponte(u) sono quote."""

    def __init__(s, lungo, largo, bordo, gradini, poppa=0.88, pieno=0.45, punta=1.9, svaso=0.5, slancio=0.12, fascia=0.22, muro=0.13):
        s.L, s.B, s.bordo, s.gradini = lungo, largo / 2, bordo, gradini
        s.poppa, s.pieno, s.punta, s.svaso, s.slancio, s.fascia, s.muro = poppa, pieno, punta, svaso, slancio * lungo, fascia, muro

    def ponte(s, u, dopo=True):
        z = s.gradini[0][1]
        for a, q in s.gradini:
            if u > a + 1e-6 or (dopo and abs(u - a) < 1e-6):
                z = q
        return z(u) if callable(z) else z

    def mezzo(s, u):  # mezza larghezza al bordo
        if u < s.pieno:
            return s.B * (s.poppa + (1 - s.poppa) * math.sin(math.pi / 2 * u / s.pieno))
        return s.B * max(1 - ((u - s.pieno) / (1 - s.pieno)) ** s.punta, 0) ** 0.86

    def punto(s, u, z, lato=1, fuori=0.0):
        t = min(max(z / s.bordo(u), 0), 1)
        sv = 0.05 + (s.svaso - 0.05) * liscia(0.35, 1, u)
        x = s.mezzo(u) * (1 - sv * (1 - t) ** 1.3)
        if z < 0:
            x *= 0.8
        return Vector((lato * (x + fuori), s.L / 2 - s.L * u + s.slancio * u ** 4 * (1 - t) ** 1.15, z))

    def fai(s, p, colore, riga, coperta=TEAK, n=44):
        U = sorted({round(k / n, 4) for k in range(n + 1)} | {a for a, _ in s.gradini if a > 0} | {0.985, 0.995})
        for lato in (-1, 1):  # murate
            quote = lambda u: [-0.45, 0.0, s.fascia] + [s.fascia + (s.bordo(u) - s.fascia) * k / 6 for k in range(1, 7)]
            R = [[s.punto(u, z, lato) for z in quote(u)] for u in U]
            for a, b in zip(R, R[1:]):
                for j in range(8):
                    p.aggiungi([a[j], b[j], b[j + 1], a[j + 1]], [[0, 1, 2, 3]], SOTTO if j == 0 else riga if j == 1 else colore)
        fondo = [s.punto(0, z, -1) for z in (s.bordo(0), s.fascia, 0, -0.45)] + [s.punto(0, z, 1) for z in (-0.45, 0, s.fascia, s.bordo(0))]
        p.aggiungi(fondo, [list(range(8))], colore)
        # bordo, interno delle murate e coperta, coi gradini tra un ponte e l'altro
        def riga_(u, dopo):
            z = min(s.ponte(u, dopo), s.bordo(u) - 0.01)
            a, b = s.punto(u, s.bordo(u)), s.punto(u, z)
            xi, xd = max(a.x - s.muro, 0), max(b.x - s.muro, 0)
            m = [a, Vector((xi, a.y, a.z)), Vector((xd, b.y, z)), Vector((0, b.y, z))]
            return m + [Vector((-v.x, v.y, v.z)) for v in m[:3]][::-1]
        prima = riga_(0, True)
        for u0, u in zip(U, U[1:]):
            ora = riga_(u, False)
            for j in range(6):
                p.aggiungi([prima[j], ora[j], ora[j + 1], prima[j + 1]], [[0, 1, 2, 3]], coperta if j in (2, 3) else BIANCO if colore != MOGANO else MOGANO)
            q = riga_(u, True)
            if abs(q[3].z - ora[3].z) > 1e-4:
                for j in range(1, 5):
                    p.aggiungi([ora[j], q[j], q[j + 1], ora[j + 1]], [[0, 1, 2, 3]], colore if colore != MOGANO else PANNA)
            prima = q

    def toppa(s, p, u0, u1, sotto, sopra, mat, fuori=0.025, n=1, lati=(-1, 1)):  # vetrata o scritta aderente alla murata
        f = [(q if callable(q) else (lambda u, q=q: q)) for q in (sotto, sopra)]
        for lato in lati:
            R = [[s.punto(u, f[0](u) + (f[1](u) - f[0](u)) * k / 3, lato, fuori) for k in range(4)]
                 for u in (u0 + (u1 - u0) * i / n for i in range(n + 1))]
            for a, b in zip(R, R[1:]):
                for k in range(3):
                    p.aggiungi([a[k], b[k], b[k + 1], a[k + 1]], [[0, 1, 2, 3]], mat)

    def ringhiera(s, p, u0, u1, alta, n, r=0.022, corsi=2, dentro=0.1):
        for lato in (-1, 1):
            P = []
            for i in range(n + 1):
                u = u0 + (u1 - u0) * i / n
                a = s.punto(u, s.bordo(u), lato)
                P.append(Vector((lato * max(abs(a.x) - dentro, 0), a.y, a.z)))
            for a in P:
                p.tubo([a, a + Vector((0, 0, alta))], r, CROMO, 5)
            for c in range(corsi):
                p.tubo([a + Vector((0, 0, alta * (c + 1) / corsi)) for a in P], r, CROMO, 5)

    def parabordi(s, p, U, z, r=0.2, h=0.8, mat=NERO):
        for u in U:
            for lato in (-1, 1):
                a = s.punto(u, z, lato, r * 1.05)
                p.tornio([(-h / 2, 0.05), (-h / 2 + r * 0.5, r * 0.85), (-h / 2 + r, r), (h / 2 - r, r), (h / 2 - r * 0.5, r * 0.85), (h / 2, 0.05)], mat, a, 'z', 10)
                p.tubo([a + Vector((0, 0, h / 2)), s.punto(u, s.bordo(u), lato, 0.03)], 0.015, NERO, 4)


def contorno(ya, yf, w, naso, z, ra=0.35, e=0.8, e2=0.8):  # pianta con la prora tonda, da destra a poppa girando per prua
    m = [(w - ra, ya), (w - ra * 0.3, ya - ra * 0.3), (w, ya - ra)] + [(w, ya - ra + (yf + naso - ya + ra) * k / 3) for k in (1, 2, 3)]
    for k in range(1, 9):
        a = math.pi / 2 * k / 8
        m.append((w * math.cos(a) ** e if k < 8 else 0, yf + naso - naso * math.sin(a) ** e2))
    return [Vector((x, y, z)) for x, y in m] + [Vector((-x, y, z)) for x, y in m[:-1]][::-1]


def casa(p, anelli, mats, tetto=True):  # anelli: (z, poppa, prua, mezza larghezza, naso)
    R = [contorno(a[1], a[2], a[3], a[4], a[0]) for a in anelli]
    for i, m in enumerate(mats):
        p.pelle(R[i:i + 2], m, False)
    if tetto:
        p.aggiungi(R[-1], [list(range(len(R[-1])))], mats[-1])


def lastra(p, z, th, ya, yf, w, naso, mat=BIANCO, sopra=TEAK, ra=0.9):  # ponte a sbalzo coi bordi sfuggenti
    p.pelle([contorno(ya - 0.25, yf + 0.3, w - 0.2, naso, z, ra), contorno(ya, yf, w, naso, z + th * 0.55, ra),
             contorno(ya - 0.04, yf + 0.06, w - 0.05, naso, z + th, ra)], mat)
    p.aggiungi(contorno(ya - 0.15, yf + 0.2, w - 0.16, naso, z + th + 0.012, ra), [list(range(27))], sopra)


def balcone(p, z, ya, yf, w, ra=0.9, h=0.95, passo=1.3):  # ringhiera a poppa di un ponte, fino a yf sui fianchi
    P = [(w, yf), (w, ya - ra), (w - ra * 0.3, ya - ra * 0.3), (w - ra, ya), (-w + ra, ya), (-w + ra * 0.3, ya - ra * 0.3), (-w, ya - ra), (-w, yf)]
    P = [Vector((x, y, z)) for x, y in P]
    for a in range(1, 4):
        p.tubo([v + Vector((0, 0, h * a / 3)) for v in P], 0.022 if a < 3 else 0.035, CROMO, 5)
    for a, b in zip(P, P[1:]):
        n = max(int((b - a).length / passo), 1)
        for k in range(n):
            v = a.lerp(b, k / n)
            p.tubo([v, v + Vector((0, 0, h))], 0.022, CROMO, 5)


def ala(p, prof, x, spess, mat=BIANCO):  # pannello di fianco: profilo (y, z), dalle due parti
    for s in (-1, 1):
        p.pelle([[(s * (x + d), y, z) for y, z in prof] for d in (-spess / 2, spess / 2)], mat)


def lettino(p, x, y, z, k=1.0):
    p.scatola((x, y, z + 0.18), (0.75 * k, 1.5 * k, 0.2), PANNA, smusso=0.05)
    p.scatola((x, y - 0.95 * k, z + 0.36), (0.75 * k, 0.7 * k, 0.14), PANNA, Matrix.Rotation(-0.6, 3, 'X'), smusso=0.05)


def divano(p, x, y, z, largo, fondo=0.9, verso=1):
    p.scatola((x, y, z + 0.22), (largo, fondo, 0.4), PANNA, smusso=0.07)
    p.scatola((x, y + verso * fondo * 0.42, z + 0.55), (largo, 0.25, 0.5), PANNA, smusso=0.07)


def cupola(p, c, r):  # radome
    p.tornio([(-r * 1.1, r * 0.45), (-r * 0.5, r * 0.92), (0, r), (r * 0.4, r * 0.92), (r * 0.75, r * 0.65), (r * 0.95, r * 0.3), (r, 0.0)], BIANCO, c, 'z', 16)


def albero_radar(p, y, z, k=1.0, mat=NERO):
    p.pelle([[(sx * w * k, y + dy * k + sy * w * 1.5 * k, z + h * k) for sx, sy in ((1, 1), (1, -1), (-1, -1), (-1, 1))]
             for h, w, dy in ((0, 0.42, 0), (1.6, 0.24, 0.5), (3.0, 0.1, 0.7))], mat)
    for h, l in ((0.95, 2.2), (2.0, 1.1)):
        p.scatola((0, y + 0.45 * k, z + h * k), (l * 2 * k, 0.5 * k, 0.1 * k), mat, smusso=0.03)
    for s in (-1, 1):
        cupola(p, (s * 1.95 * k, y + 0.45 * k, z + 1.65 * k), 0.58 * k)
        p.tubo([(s * 0.9 * k, y + 0.45 * k, z + 2 * k), (s * 0.9 * k, y + 0.5 * k, z + 4.3 * k)], 0.02 * k, mat, 4)
    p.scatola((0, y - 0.65 * k, z + 1.1 * k), (2.3 * k, 0.14 * k, 0.16 * k), BIANCO, smusso=0.03)
    p.scatola((0, y - 0.5 * k, z + 0.95 * k), (0.3 * k, 0.8 * k, 0.12 * k), mat)
    p.tubo([(0, y + 0.7 * k, z + 3 * k), (0, y + 0.75 * k, z + 5.2 * k)], 0.03 * k, mat, 5)


def bandiera(p, y, z, k=1.0, colori=(VERDE, BIANCO, ROSSO)):
    p.tubo([(0, y, z), (0, y + 0.55 * k, z + 2.3 * k)], 0.03 * k, CROMO, 6)
    n = 9
    for i in range(n):
        q = lambda j, h: (0.09 * k * math.sin(j * 1.1) * (j / n), y + (0.5 + 1.45 * j / n) * k - h * 0.22 * k, z + (2.2 - h - 0.25 * (j / n) ** 1.5) * k)
        p.aggiungi([q(i, 0.95), q(i + 1, 0.95), q(i + 1, 0), q(i, 0)], [[0, 1, 2, 3]], colori[i * len(colori) // n])


def gommone(p, c=(0, 0, 0), k=1.0, console=True):
    c = Vector(c)
    v = lambda x, y, z: c + Vector((x, y, z)) * k
    U = [(0.78, 2.4, 0.42), (0.8, 0.8, 0.42), (0.78, -0.8, 0.44), (0.62, -1.9, 0.52), (0.3, -2.55, 0.62), (0, -2.75, 0.66)]
    p.tubo([v(*a) for a in U] + [v(-x, y, z) for x, y, z in U[:-1]][::-1], 0.25 * k, GOMMA, 12, dolce=1)
    for s in (-1, 1):
        p.tornio([(0, 0.25 * k), (0.25 * k, 0.12 * k), (0.32 * k, 0.0)], NERO, v(s * 0.78, 2.4, 0.42), 'y', 12)
        p.tubo([v(s * 1.0, 1.9, 0.5), v(s * 1.02, 0, 0.52), v(s * 0.98, -1.2, 0.56)], 0.03 * k, NERO, 5)
    p.pelle([[v(x * w, y, z) for x, z in ((-1, 0.3), (0, zf), (1, 0.3))] for y, w, zf in ((2.2, 0.72, -0.12), (-1.2, 0.72, -0.1), (-2.5, 0.12, 0.25))], BIANCO)
    p.aggiungi([v(-0.72, 2.2, 0.31), v(0.72, 2.2, 0.31), v(0.72, -1.2, 0.31), v(0.2, -2.4, 0.36), v(-0.2, -2.4, 0.36), v(-0.72, -1.2, 0.31)], [list(range(6))], TEAK)
    if console:
        p.scatola(v(0, -0.2, 0.7), (0.7 * k, 0.55 * k, 0.8 * k), BIANCO, smusso=0.06 * k)
        p.scatola(v(0, -0.42, 1.22), (0.62 * k, 0.04 * k, 0.36 * k), VETRO, Matrix.Rotation(0.4, 3, 'X'))
        p.tubo([v(0.17 * math.cos(a * 0.7), 0.16, 1.02 + 0.17 * math.sin(a * 0.7)) for a in range(9)], 0.02 * k, NERO, 5, chiuso=True)
    p.scatola(v(0, 0.95, 0.52), (1.0 * k, 0.6 * k, 0.4 * k), PANNA, smusso=0.06 * k)
    p.scatola(v(0, 2.45, 0.95), (0.42 * k, 0.6 * k, 0.55 * k), NERO, smusso=0.1 * k)  # fuoribordo
    p.scatola(v(0, 2.5, 0.35), (0.2 * k, 0.3 * k, 0.9 * k), NERO, smusso=0.04 * k)


BARCHE = []


def finisci(p, titolo, nome, sigla, luogo, testo=None):
    r = raccolta(titolo)
    o = p.oggetto(nome, r, liscio=32)
    BARCHE.append((titolo, r, o))
    if testo:
        t, mat, pos, alto, largo, inc = testo
        # la scritta guarda verso poppa
        q = scritta(nome + '_nome', t, mat, r, pos, (math.pi / 2 - inc, 0, math.pi), alto, largo)
        q.parent = o
    o.location = luogo
    return o


# ================================================================ 1 e 2. superyacht a tre ponti
def superyacht(titolo, nome, k, colore, riga, tetti, testo, luogo, pieno=True):
    L = 50.0
    y = lambda u: L / 2 - L * u

    def bordo(u):
        a = 0.85 + 2.75 * liscia(0.02, 0.115, u)
        return a + 2.4 * liscia(0.33, 0.43, u) + 0.35 * liscia(0.6, 1, u)
    s = Scafo(L, 9.4, bordo, [(0, 0.75), (0.075, 2.7), (0.37, 5.2)], svaso=0.62, slancio=0.1, fascia=0.32, muro=0.16)
    p = Pezzo()
    s.fai(p, colore, riga)
    # vetrate nella murata, oblò, àncora
    s.toppa(p, 0.40, 0.80, lambda u: 3.35 + 0.55 * liscia(0.5, 0.8, u) + 0.5 * (1 - liscia(0.40, 0.45, u)),
            lambda u: 4.75 - 0.85 * liscia(0.62, 0.80, u) - 0.35 * (1 - liscia(0.40, 0.44, u)) + 0.02, VETRO, n=26)
    for a, l in ((0.24, 0.05), (0.32, 0.05), (0.42, 0.03), (0.48, 0.05), (0.57, 0.03), (0.63, 0.03), (0.70, 0.015), (0.75, 0.015)):
        s.toppa(p, a, a + l, 1.55, 2.1, VETRO, n=2)
    s.toppa(p, 0.905, 0.94, 1.6, 3.0, NERO, n=2)
    s.toppa(p, 0.08, 0.90, lambda u: 0.98, lambda u: 1.06, GRIGIO, 0.03, n=36)
    # poppa: due scale, portellone, passerella sul fianco
    for q in (-1, 1):
        for i in range(7):
            p.scatola((q * 3.15, 21.25 + 1.75 - i * 0.27, 0.75 + (i + 1) * 0.14), (1.25, 0.28, (i + 1) * 0.28), BIANCO)
            p.scatola((q * 3.15, 21.25 + 1.75 - i * 0.27, 0.75 + (i + 1) * 0.28 + 0.01), (1.15, 0.26, 0.03), TEAK)
        p.tubo([(q * 2.45, 23.2, 1.75), (q * 2.45, 21.2, 3.7)], 0.03, CROMO, 6)
        p.tubo([(q * 2.45, 23.2, 0.75), (q * 2.45, 23.2, 1.75)], 0.03, CROMO, 6)
    p.pelle([[(-2.3, 21.25, 0.76), (2.3, 21.25, 0.76), (2.3, 21.25, 3.55), (-2.3, 21.25, 3.55)],
             [(-2.3, 22.1, 0.76), (2.3, 22.1, 0.76), (2.3, 21.45, 3.5), (-2.3, 21.45, 3.5)]], colore)
    # ponte principale
    casa(p, [(2.7, 14, 3, 3.5, 3), (3.0, 14, 3, 3.5, 3), (4.95, 14, 3, 3.5, 3), (5.25, 14, 3, 3.5, 3)], [BIANCO, VETRO, BIANCO])
    divano(p, 0, 20.2, 2.7, 4.4); p.scatola((0, 17.8, 3.4), (2.6, 1.1, 0.08), TEAK, smusso=0.03); p.tubo([(0, 17.8, 2.7), (0, 17.8, 3.4)], 0.12, CROMO, 8)
    for q in (-1, 1):
        for d in (-0.8, 0, 0.8):
            p.scatola((d, 17.8 + q * 0.95, 3.1), (0.5, 0.5, 0.75), PANNA, smusso=0.08)
    ala(p, [(19.4, 3.55), (17.6, 5.3), (12.6, 5.3), (14.2, 4.5), (15.4, 3.55)], 4.42, 0.12, colore)  # fianchi che salgono al ponte di sopra
    # ponte superiore
    lastra(p, 5.2, 0.34, 18.2, 3, 4.6, 3)
    balcone(p, 5.55, 18.0, 9.5, 4.45)
    fr = -9.5 if pieno else -7.5
    casa(p, [(5.2, 12, fr, 3.75, 6), (6.05, 12, fr + 0.3, 3.75, 6), (7.35, 12, fr + 1.9, 3.6, 5), (7.75, 12, fr + 2.1, 3.6, 5)], [BIANCO, VETRO, BIANCO])
    for q in (-1, 1):
        lettino(p, q * 1.1, 16.4, 5.55); lettino(p, q * 3.0, 16.2, 5.55)
    p.tornio([(0, 0.8), (0.55, 0.8)], BIANCO, (0, 14.0, 5.55), 'z', 16); p.tornio([(0.551, 0.7), (0.56, 0.0)], TEAK, (0, 14.0, 5.55), 'z', 16)
    # prua: prendisole, vasca, argani, tender
    divano(p, 0, fr - 1.0, 5.2, 4.2, 1.0, 1)
    p.scatola((0, fr - 3.2, 5.4), (3.4, 2.2, 0.4), PANNA, smusso=0.1)
    for q in (-1, 1):
        p.tornio([(0, 0.3), (0.35, 0.2), (0.6, 0.32), (0.7, 0.0)], CROMO, (q * 0.6, -20.5, 5.2), 'z', 10)
    gommone(p, (0, -15.6, 5.25), 0.85)
    # ponte sole
    lastra(p, 7.72, 0.34, 15.2 if pieno else 13.4, fr + 1.0, 4.05, 6.0)
    balcone(p, 8.05, 15.0 if pieno else 13.2, 4, 3.9)
    casa(p, [(8.0, 3, fr + 3, 3.4, 4), (8.75, 3, fr + 3.6, 3.3, 3.8)], [BIANCO], False)
    casa(p, [(8.0, 3, fr + 3.3, 3.2, 4), (8.75, 3, fr + 3.8, 3.15, 3.8)], [BIANCO], False)
    casa(p, [(8.72, 2.6, fr + 3.6, 3.22, 3.8), (9.2, 2.2, fr + 4.3, 3.12, 3.6)], [VETRO], False)
    for q in (-1, 1):
        for d in (0, 1):
            lettino(p, q * (1.0 + d * 1.3), 12.0 if pieno else 10.6, 8.07)
    divano(p, 0, -1.4, 8.05, 4.0, 1.0, -1)
    if pieno:
        p.tornio([(0, 1.5), (0.6, 1.5), (0.62, 1.2), (0.5, 1.15)], BIANCO, (0, 7.4, 8.05), 'z', 20); p.tornio([(0.52, 1.18), (0.53, 0.0)], ACQUA, (0, 7.4, 8.05), 'z', 20)
        ala(p, [(4.6, 8.05), (2.6, 10.3), (0.0, 10.3), (2.0, 8.05)], 2.9, 0.16, tetti)
        ala(p, [(-2.2, 8.7), (-2.7, 10.3), (-3.3, 10.3), (-3.0, 8.7)], 2.7, 0.12, tetti)
        lastra(p, 10.25, 0.36, 5.4, -5.0, 3.2, 3.5, tetti, tetti)
        albero_radar(p, 0.4, 10.6, 1.0)
    else:
        ala(p, [(5.4, 8.05), (3.6, 9.9), (1.6, 9.9), (3.2, 8.05)], 2.8, 0.16, tetti)
        lastra(p, 9.85, 0.3, 4.4, -0.4, 3.0, 1.6, tetti, tetti)
        albero_radar(p, 2.2, 10.1, 0.85)
    s.ringhiera(p, 0.72, 0.995, 0.55, 12, corsi=1, dentro=0.08)
    s.parabordi(p, (0.17, 0.27, 0.38, 0.5, 0.6), 1.5, 0.3, 1.3)
    bandiera(p, 21.3, 3.5, 1.15)
    # tutto alla misura voluta
    p.v = [v * k for v in p.v]
    t, m = testo
    return finisci(p, titolo, nome, None, luogo, (t, m, (0, (21.98) * k, 1.95 * k), 0.55 * k, 3.6 * k, math.atan(0.65 / 2.75)))


POPPA = 26.0  # dove stanno le poppe, nel porto
superyacht('Superyacht 50 m', 'superyacht_bianco', 1.0, BIANCO, SOTTO, NERO, ('BINOTTINA', NERO), (0, POPPA - 25, 0))
superyacht('Superyacht 38 m', 'superyacht_blu', 0.76, BLU, ROSSO, BIANCO, ('LADY SBINNO', CROMO), (12, POPPA - 19, 0), False)


# ================================================================ 3. motoryacht 24 m col ponte volante
def motoryacht(luogo):
    s = Scafo(24, 6.0, lambda u: 0.65 + 1.75 * liscia(0.03, 0.13, u) + 0.75 * liscia(0.35, 0.9, u), [(0, 0.55), (0.085, 1.55), (0.42, 2.45)],
              svaso=0.6, slancio=0.12, fascia=0.18, muro=0.1)
    p = Pezzo()
    s.fai(p, BIANCO, SOTTO)
    s.toppa(p, 0.36, 0.66, lambda u: 1.15 + 0.25 * liscia(0.5, 0.66, u), lambda u: 1.85 - 0.3 * liscia(0.55, 0.66, u), VETRO, n=12)
    s.toppa(p, 0.70, 0.74, 1.45, 1.75, VETRO); s.toppa(p, 0.78, 0.81, 1.55, 1.8, VETRO)
    s.toppa(p, 0.91, 0.94, 1.2, 1.9, NERO)
    for q in (-1, 1):
        for i in range(4):
            p.scatola((q * 2.1, 10.9 - i * 0.26, 0.55 + (i + 1) * 0.125), (0.8, 0.27, (i + 1) * 0.25), BIANCO)
    p.pelle([[(-1.55, 9.9, 0.56), (1.55, 9.9, 0.56), (1.55, 9.9, 2.2), (-1.55, 9.9, 2.2)], [(-1.55, 10.4, 0.56), (1.55, 10.4, 0.56), (1.55, 10.05, 2.15), (-1.55, 10.05, 2.15)]], BIANCO)
    divano(p, 0, 9.3, 1.55, 3.0, 0.8); p.scatola((0, 8.0, 2.2), (1.5, 0.8, 0.06), TEAK, smusso=0.02); p.tubo([(0, 8, 1.55), (0, 8, 2.2)], 0.07, CROMO, 6)
    casa(p, [(1.55, 6.6, -5.6, 2.4, 4.5), (2.6, 6.6, -5.2, 2.4, 4.5), (3.75, 6.6, -2.4, 2.2, 3.4), (3.95, 6.6, -2.0, 2.2, 3.2)], [BIANCO, VETRO, BIANCO])
    ala(p, [(9.2, 2.35), (7.6, 4.0), (5.2, 4.0), (6.4, 2.35)], 2.6, 0.09)
    ala(p, [(1.0, 2.5), (-0.4, 3.95), (-1.1, 3.95), (0.3, 2.5)], 2.37, 0.1)
    lastra(p, 3.92, 0.24, 9.6, -2.2, 2.65, 3.2, ra=0.7)
    casa(p, [(4.1, 5, -2.0, 2.55, 3.0), (4.85, 5, -1.3, 2.4, 2.8)], [BIANCO], False); casa(p, [(4.1, 5, -1.8, 2.42, 3.0), (4.85, 5, -1.1, 2.3, 2.8)], [BIANCO], False)
    casa(p, [(4.83, 1.6, -1.2, 2.35, 2.8), (5.2, 1.2, -0.6, 2.2, 2.6)], [VETRO], False)
    balcone(p, 4.15, 9.4, 5, 2.5, 0.7, 0.8)
    divano(p, 0.9, 1.0, 4.15, 1.4, 0.7); divano(p, 0, 5.2, 4.15, 3.4, 0.8); lettino(p, -0.9, 7.8, 4.15); lettino(p, 0.9, 7.8, 4.15)
    ala(p, [(5.6, 4.15), (4.6, 6.1), (3.3, 6.1), (3.9, 4.15)], 2.25, 0.12)
    lastra(p, 6.05, 0.2, 5.2, -0.2, 2.35, 1.6, BIANCO, BIANCO, 0.5)
    cupola(p, (1.1, 3.9, 6.75), 0.42); cupola(p, (-1.1, 3.9, 6.75), 0.42)
    p.scatola((0, 3.0, 6.55), (1.6, 0.1, 0.12), BIANCO, smusso=0.02); p.tubo([(0, 3.0, 6.2), (0, 3.0, 6.55)], 0.08, BIANCO, 6)
    p.tubo([(0, 4.2, 6.2), (0, 4.5, 8.2)], 0.03, BIANCO, 5)
    p.scatola((0, -7.0, 2.6), (2.0, 2.2, 0.3), PANNA, smusso=0.09)
    s.ringhiera(p, 0.45, 0.995, 0.65, 12, dentro=0.08)
    s.parabordi(p, (0.2, 0.34, 0.5), 1.0, 0.2, 0.9, BLU)
    bandiera(p, 10.0, 2.2, 0.75, (ROSSO, ROSSO, ROSSO))
    return finisci(p, 'Motoryacht 24 m', 'motoryacht', None, luogo, ('GRUVIERA', NERO, (0, 10.32, 1.35), 0.3, 1.9, math.atan(0.35 / 1.6)))


motoryacht((-9.6, POPPA - 12, 0))


# ================================================================ 4. cabinato sportivo 12 m
def cabinato(luogo):
    s = Scafo(12, 3.7, lambda u: 0.5 + 0.85 * liscia(0.05, 0.16, u) + 0.4 * liscia(0.3, 0.9, u), [(0, 0.42), (0.11, 0.8), (0.47, lambda u: s.bordo(u) - 0.05)],
              svaso=0.6, slancio=0.14, fascia=0.12, muro=0.08)
    p = Pezzo()
    s.fai(p, GRIGIO, NERO)
    s.toppa(p, 0.45, 0.74, lambda u: 0.88 + 0.1 * liscia(0.6, 0.74, u), lambda u: 1.22 - 0.1 * liscia(0.6, 0.74, u), VETRO, n=8)
    p.scatola((0, 4.35, 0.95), (2.3, 1.2, 0.5), GRIGIO, smusso=0.1); p.scatola((0, 4.1, 1.26), (2.2, 1.5, 0.16), PANNA, smusso=0.06)
    divano(p, 0, 2.4, 0.8, 2.4, 0.7, 1); divano(p, 0.6, 0.9, 0.8, 1.1, 0.55, 1)
    # tettuccio basso col parabrezza molto inclinato
    casa(p, [(1.35, 0.6, -3.6, 1.42, 2.4), (1.62, 0.6, -3.2, 1.42, 2.3), (2.35, 0.9, -1.2, 1.22, 1.4)], [GRIGIO, VETRO], False)
    lastra(p, 2.33, 0.14, 2.9, -1.4, 1.36, 1.5, GRIGIO, GRIGIO, 0.35)
    ala(p, [(3.6, 1.3), (2.8, 2.4), (1.6, 2.4), (2.4, 1.3)], 1.42, 0.07, GRIGIO)
    p.tubo([(0, 1.6, 2.45), (0, 1.8, 3.3)], 0.02, NERO, 5); cupola(p, (0.5, 1.7, 2.75), 0.24)
    p.scatola((0, -3.4, 1.62), (1.5, 1.3, 0.14), PANNA, smusso=0.05)
    s.ringhiera(p, 0.5, 0.995, 0.5, 8, 0.016, 1, 0.06)
    s.parabordi(p, (0.25, 0.45, 0.62), 0.7, 0.14, 0.6)
    bandiera(p, 5.0, 1.1, 0.5, (ROSSO, BIANCO))
    return finisci(p, 'Cabinato 12 m', 'cabinato', None, luogo)


cabinato((-15.6, POPPA - 6, 0))


# ================================================================ 5. motoscafo di mogano 8,4 m
def motoscafo(luogo):
    s = Scafo(8.4, 2.5, lambda u: 0.78 + 0.3 * liscia(0.2, 1, u) + 0.04 * math.sin(u * 3), [(0, lambda u: s.bordo(u) - 0.02), (0.27, 0.3), (0.6, lambda u: s.bordo(u) - 0.02)],
              poppa=0.8, svaso=0.5, slancio=0.12, fascia=0.09, muro=0.07)
    p = Pezzo()
    s.fai(p, MOGANO, BIANCO, MOGANO)
    # comenti chiari sulla coperta
    for i in range(-6, 7):
        x = i * 0.16
        for u0, u1 in ((0.005, 0.27), (0.6, 0.97)):
            n = 10
            P = [u0 + (u1 - u0) * k / n for k in range(n + 1)]
            P = [s.punto(u, s.bordo(u)) for u in P if s.mezzo(u) - 0.12 > abs(x)]
            for a, b in zip(P, P[1:]):
                p.aggiungi([(x - 0.012, a.y, a.z - 0.01), (x + 0.012, a.y, a.z - 0.01), (x + 0.012, b.y, b.z - 0.01), (x - 0.012, b.y, b.z - 0.01)], [[0, 1, 2, 3]], PANNA)
    for q in (-1, 1):  # bottazzo cromato
        p.tubo([s.punto(u / 20, s.bordo(u / 20) - 0.05, q, 0.015) for u in range(21)], 0.025, CROMO, 6)
    p.scatola((0, 1.75, 0.5), (1.9, 0.65, 0.4), PANNA, smusso=0.09); p.scatola((0, 2.0, 0.82), (1.9, 0.2, 0.45), PANNA, smusso=0.07)
    for q in (-1, 1):
        p.scatola((q * 0.5, 0.35, 0.5), (0.8, 0.6, 0.4), PANNA, smusso=0.09); p.scatola((q * 0.5, 0.62, 0.84), (0.8, 0.16, 0.5), PANNA, smusso=0.06)
    p.scatola((0, 3.0, 0.88), (1.6, 1.4, 0.14), PANNA, smusso=0.05)  # prendisole sul motore
    # parabrezza curvo con la cornice cromata
    A = [Vector((1.08 * math.sin(a), -0.55 - 0.5 * math.cos(a), 0.98)) for a in (math.radians(d) for d in range(-90, 91, 15))]
    B = [Vector((v.x * 0.88, v.y + 0.38, 1.42 if abs(v.x) < 1 else 1.15)) for v in A]
    p.aggiungi(A + B, [[i, i + 1, i + 14, i + 13] for i in range(12)], VETRO)
    p.tubo(B, 0.02, CROMO, 6); p.tubo(A, 0.025, CROMO, 6)
    p.tubo([(-0.5 + 0.19 * math.cos(a * 0.6), 0.0 - 0.05 * math.sin(a * 0.6), 1.0 + 0.19 * math.sin(a * 0.6)) for a in range(10)], 0.018, PANNA, 6, chiuso=True)
    p.sfera((0, -2.9, 1.1), (0.07, 0.14, 0.07), CROMO, 2)
    for q in (-1, 1):
        p.sfera((q * 0.35, -2.2, 1.09), (0.06, 0.12, 0.06), CROMO, 2)
    s.parabordi(p, (0.3, 0.55), 0.45, 0.1, 0.45, BIANCO)
    bandiera(p, 3.95, 0.8, 0.38)
    return finisci(p, 'Motoscafo di mogano 8 m', 'motoscafo', None, luogo, ('GINA', CROMO, (0, 4.215, 0.5), 0.2, 1.2, 0))


motoscafo((-19.8, POPPA - 4.2, 0))


# ================================================================ 6. barca a vela 14 m
def vela(luogo):
    s = Scafo(14, 4.2, lambda u: 0.5 + 0.7 * liscia(0.02, 0.09, u) + 0.25 * liscia(0.3, 1, u), [(0, 0.42), (0.06, 0.65), (0.31, lambda u: s.bordo(u) - 0.05)],
              poppa=0.86, punta=1.75, svaso=0.42, slancio=0.07, fascia=0.14, muro=0.09)
    p = Pezzo()
    s.fai(p, BIANCO, TELO)
    s.toppa(p, 0.1, 0.97, lambda u: s.bordo(u) - 0.24, lambda u: s.bordo(u) - 0.15, TELO, 0.012, n=26)
    for a in (0.42, 0.5, 0.58):
        s.toppa(p, a, a + 0.045, 0.62, 0.82, VETRO)
    for q in (-1, 1):  # panche del pozzetto e due timoni a ruota
        p.scatola((q * 1.25, 4.3, 0.85), (0.6, 2.6, 0.4), TEAK, smusso=0.04)
        c = Vector((q * 0.8, 5.35, 1.35))
        p.tubo([c + Vector((0.38 * math.cos(a * math.pi / 9), 0, 0.38 * math.sin(a * math.pi / 9))) for a in range(18)], 0.022, CROMO, 6, chiuso=True)
        for a in range(6):
            p.tubo([c, c + Vector((0.38 * math.cos(a * math.pi / 3), 0, 0.38 * math.sin(a * math.pi / 3)))], 0.01, CROMO, 4)
        p.scatola((q * 0.8, 5.2, 0.95), (0.18, 0.22, 0.75), BIANCO, smusso=0.03)
    p.scatola((0, 4.2, 1.0), (0.5, 1.3, 0.06), TEAK, smusso=0.02); p.scatola((0, 4.2, 0.82), (0.12, 0.9, 0.35), BIANCO)
    casa(p, [(1.1, 2.6, -3.6, 1.32, 2.6), (1.35, 2.6, -3.3, 1.28, 2.5), (1.6, 2.6, -2.7, 1.2, 2.3), (1.78, 2.6, -2.3, 1.05, 2.2)], [BIANCO, VETRO, BIANCO])
    casa(p, [(1.7, 3.3, 1.2, 1.2, 0.8), (2.1, 3.3, 1.6, 1.12, 0.7), (2.4, 3.2, 2.1, 0.95, 0.6)], [TELO, TELO])  # cappottina
    ym, H = -0.9, 20.0
    p.tornio([(1.7, 0.13), (12, 0.12), (H, 0.08)], CROMO, (0, ym, 0), 'z', 10)
    for z, l in ((7.6, 1.25), (13.4, 0.9)):
        p.tubo([(-l, ym + 0.25, z), (0, ym, z), (l, ym + 0.25, z)], 0.035, CROMO, 6)
    b = s.punto(0.5, s.bordo(0.5)).x - 0.1
    for q in (-1, 1):
        p.tubo([(q * b, ym + 0.3, 1.3), (q * 1.25, ym + 0.25, 7.6), (q * 0.9, ym + 0.25, 13.4), (0, ym, H - 0.3)], 0.014, CROMO, 4)
        p.tubo([(q * 1.5, 6.6, 1.2), (0, 6.0, 5.0)], 0.012, CROMO, 4)
    p.tubo([(0, 6.0, 5.0), (0, ym, H - 0.1)], 0.012, CROMO, 4)
    p.tubo([(0, ym, 2.75), (0, 4.9, 2.85)], 0.09, CROMO, 8)  # boma col telo
    p.pelle([[(0.2 * w * math.cos(a * math.pi / 5), y, 3.08 + (y - ym) * 0.012 + h * math.sin(a * math.pi / 5)) for a in range(10)]
             for y, w, h in ((ym + 0.15, 0.9, 0.5), (ym + 1.2, 1.1, 0.42), (2.5, 1.0, 0.32), (4.8, 0.6, 0.18))], TELO)
    pr = s.punto(0.985, s.bordo(0.985))
    p.tubo([(0, pr.y, pr.z + 0.1), (0, ym - 0.05, H - 0.4)], 0.014, CROMO, 4)
    a, c = Vector((0, pr.y, pr.z + 0.35)), Vector((0, ym - 0.05, H - 0.4))
    for i in range(12):  # fiocco avvolto, con la striscia blu
        g, h = a.lerp(c, 0.93 * i / 12), a.lerp(c, 0.93 * (i + 1) / 12)
        p.tubo([g, h], 0.1 - 0.004 * i, TELO if i % 4 == 0 else VELA, 8)
    s.ringhiera(p, 0.1, 0.97, 0.6, 12, 0.012, 2, 0.06)
    s.parabordi(p, (0.25, 0.42, 0.58), 0.65, 0.13, 0.6, BIANCO)
    bandiera(p, 6.3, 1.1, 0.5)
    return finisci(p, 'Barca a vela 14 m', 'barca_a_vela', None, luogo)


vela((-24.2, POPPA - 7, 0))
g_ = Pezzo()
gommone(g_)
finisci(g_, 'Gommone 5 m', 'gommone', None, (-28.4, POPPA - 3.6, 0))

# ================================================================ vista: acqua, banchina, passerelle, persone (non si esporta)
luce_e_camera((-41, -17, 13), (-7.5, 10, 2.6), 25, cielo='#8fbde6', forza=3.4, inclina=(48, 0, -38))
vista = bpy.data.collections['Vista']
mare = materiale('mare', '#1c6f86', 0.08)
nodi = mare.node_tree
rum, bum = nodi.nodes.new('ShaderNodeTexNoise'), nodi.nodes.new('ShaderNodeBump')
rum.inputs['Scale'].default_value, rum.inputs['Detail'].default_value = 0.9, 4
geo = nodi.nodes.new('ShaderNodeNewGeometry')
bum.inputs['Strength'].default_value, bum.inputs['Distance'].default_value = 0.35, 0.25
nodi.links.new(geo.outputs['Position'], rum.inputs['Vector']); nodi.links.new(rum.outputs['Fac'], bum.inputs['Height'])
nodi.links.new(bum.outputs['Normal'], next(n for n in nodi.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Normal'])
Pezzo().aggiungi([(-600, -600, 0), (600, -600, 0), (600, 28.5, 0), (-600, 28.5, 0)], [[0, 1, 2, 3]], mare).oggetto('mare', vista)
v = Pezzo()
v.scatola((0, 328.5, -0.4), (1200, 600, 3.0), materiale('banchina', '#c9c1b3', 0.9))
v.scatola((0, 28.7, 1.13), (1200, 0.5, 0.1), materiale('bordo_banchina', '#e8e4da', 0.8))
for x in range(-40, 41, 5):
    v.tornio([(1.1, 0.22), (1.5, 0.16), (1.55, 0.27), (1.7, 0.2), (1.72, 0)], NERO, (x + 1.5, 29.3, 0), 'z', 10)
for x, z, y0 in ((1.2, 0.85, 24.6), (12.6, 0.7, 25), (-9.2, 0.65, 25.4)):  # passerelle
    v.scatola((x, (y0 + 29.4) / 2, (z + 1.25) / 2), (0.6, 29.4 - y0, 0.07), TEAK, Matrix.Rotation(math.atan2(1.25 - z, 29.4 - y0), 3, 'X'))
cima = materiale('cime', '#d8d2c0', 0.9)
for x, w, z in ((0, 3.7, 1.2), (12, 2.9, 1.0), (-9.6, 2.3, 1.3), (-15.6, 1.4, 1.0), (-19.8, 0.9, 0.8), (-24.2, 1.6, 1.1)):
    for q in (-1, 1):
        v.tubo([(x + q * w, 25.6, z), (x + q * w * 1.1, 27.4, (z + 1.3) / 2 - 0.2), (x + q * w * 1.2, 29.3, 1.45)], 0.03, cima, 5, dolce=1)
v.oggetto('banchina', vista)
stoffa = materiale('persona', '#2d4d7c', 0.8)
for nome, x, y, z in (('persona_1m75', -4.8, 30.5, 1.1), ('persona_a_bordo', -1.6, 16.2, 2.7), ('persona_vela', -23.4, 25.0, 0.65)):
    u = Pezzo()
    for l in (-1, 1):
        u.tubo([(x + l * 0.11, y, z), (x + l * 0.09, y, z + 0.92)], 0.085, stoffa); u.tubo([(x + l * 0.23, y, z + 1.44), (x + l * 0.3, y, z + 0.87)], 0.055, stoffa)
    u.sfera((x, y, z + 1.17), (0.22, 0.14, 0.36), stoffa, 2).sfera((x, y, z + 1.63), (0.1, 0.11, 0.125), stoffa, 2)
    u.oggetto(nome, vista)

# ---------------------------------------------------------------- controlli
bpy.context.view_layer.update()
for titolo, r, o in BARCHE:
    tri = 0
    for ob in r.objects:
        ob.data.calc_loop_triangles()
        tri += len(ob.data.loop_triangles)
    P = [q.co for q in o.data.vertices]
    X, Y, Z = ([q[i] for q in P] for i in range(3))
    assert abs(max(X) + min(X)) < 0.35, (titolo, 'storta', max(X), min(X))
    assert min(Z) < -0.05, (titolo, 'non tocca l\'acqua')
    print(f'{titolo}: triangoli {tri}, lungo {max(Y) - min(Y):.1f}, largo {max(X) - min(X):.1f}, alto {max(Z):.1f}')
for schermo in bpy.data.screens:
    for area in schermo.areas:
        if area.type == 'VIEW_3D':
            area.spaces[0].shading.type = 'MATERIAL'
            area.spaces[0].region_3d.view_perspective = 'CAMERA'
            area.spaces[0].clip_end = 2000
if '--prova' not in sys.argv:
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(QUI, 'barche-monaco.blend'), compress=True)
