# Oggetti tipici delle piste (docs/oggetti-piste.md): la Südtribüne del Motodrom di Hockenheim.
#   blender -b --factory-startup --python blender/tribuna_hockenheim_build.py
# Scrive blender/tribuna-hockenheim.blend. È curva: abbraccia la pista, che sta verso -Y. z = 0 è la terra, origine al centro del muretto
# davanti, metri. Raccolte: «Tribuna alta» (la cupola argentata), «Gradoni» (il catino colorato, si può usare da solo), «Pubblico».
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
random.seed(16)
ALTA, GRAD, FOLLA = raccolta('Tribuna alta'), raccolta('Gradoni'), raccolta('Pubblico')
CEM = materiale('hock_cemento', '#b9b7b0', 0.85)
CEM_S = materiale('hock_cemento_scuro', '#85847f', 0.9)
ARG = materiale('hock_argento', '#c3cacf', 0.32, 0.55)
ARG_S = materiale('hock_giunti', '#a3abb1', 0.4, 0.5)
SOTTO = materiale('hock_sottotetto', '#8d9498', 0.7)
BIANCO = materiale('hock_bianco', '#eceeed', 0.5)
VETRO = materiale('hock_vetro', '#2f444d', 0.1)
VETRO_V = materiale('hock_vetro_verde', '#6f9a8f', 0.12)
TELAIO = materiale('hock_telai', '#59626a', 0.5, 0.4)
ZINCO = materiale('hock_ringhiere', '#aeb5b9', 0.4, 0.6)
BUIO = materiale('hock_buio', '#1d2125', 0.9)
VERDE = materiale('hock_verde', '#1f7a55', 0.7)
LUCE = materiale('hock_lampade', '#fff3d6', 0.4, luce=1.2)
BLU = materiale('hock_blu', '#2b4684', 0.55)
# i colori dei settori bassi, scoloriti dal sole
SETTORI = [materiale('hock_settore_' + n, e, 0.65) for n, e in (
    ('verde', '#6f9f92'), ('azzurro', '#86aec4'), ('blu', '#5f7eac'), ('crema', '#d3ccb6'), ('giallo', '#d9c07c'),
    ('mattone', '#a27a72'), ('arancio', '#d0936c'), ('rosa', '#cfa0a0'), ('rosso', '#b56a69'))]

R0 = 78.0                         # raggio del muretto davanti
G = math.radians
A_B, A_L = G(25), G(57)           # mezza apertura della tribuna alta e dei gradoni


def P(d, a, z):  # d = distanza dal muretto verso l'esterno, a = angolo lungo la curva
    return Vector(((R0 + d) * math.sin(a), (R0 + d) * math.cos(a) - R0, z))


def giro(p, profilo, a0, a1, mat, passo=3.0, lati=None):
    # profilo chiuso (d, z) girato lungo la curva; «lati» dà un materiale a ogni lato del profilo
    n, m = len(profilo), max(1, math.ceil(math.degrees(a1 - a0) / passo - 1e-6))
    V = [P(d, a0 + (a1 - a0) * i / m, z) for i in range(m + 1) for d, z in profilo]
    F = [[i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j] for i in range(m) for j in range(n)]
    p.aggiungi(V, F + [list(range(n))[::-1], list(range(m * n, m * n + n))], mat)
    if lati:
        k = [p._mat(x) for x in lati]
        p.m[-(m * n + 2):] = [k[j] for i in range(m) for j in range(n)] + [k[0]] * 2


def blocco(p, a0, a1, d0, d1, z0, z1, mat, passo=3.0):
    giro(p, [(d0, z0), (d1, z0), (d1, z1), (d0, z1)], a0, a1, mat, passo)


def pezzo(p, a, largo, profilo, mat):  # profilo (d, z) dritto, largo in metri, messo all'angolo a
    r = Vector((math.cos(a), -math.sin(a), 0)) * largo / 2
    n = len(profilo)
    V = [P(d, a, z) + s * r for s in (-1, 1) for d, z in profilo]
    p.aggiungi(V, [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)] + [list(range(n))[::-1], list(range(n, 2 * n))], mat)


def ringhiera(p, d, z, a0, a1, alta=1.05, righe=(0.55, 1.05), passo=2.0):
    n = max(1, round((R0 + d) * (a1 - a0) / passo))
    Q = [P(d, a0 + (a1 - a0) * i / n, z) for i in range(n + 1)]
    for q in Q:
        p.tubo([q, q + Vector((0, 0, alta))], 0.03, ZINCO, 4)
    for h in righe:
        p.tubo([q + Vector((0, 0, h)) for q in Q], 0.03, ZINCO, 4)


class Gradinata:
    def __init__(self, d0, z0, file, passo, alzata):
        self.d0, self.z0, self.file, self.passo, self.alzata = d0, z0, file, passo, alzata

    def riga(self, i):
        return self.d0 + self.passo * i, self.z0 + self.alzata * i

    def gradoni(self, p, a0, a1, sotto, mat):
        # una pelle sola: sopra a scalini, sotto inclinata
        su = [(d + k * self.passo, z) for i in range(self.file) for d, z in (self.riga(i),) for k in (0, 1)]
        d1, z1 = self.riga(self.file)
        giro(p, su + [(d1, z1 - self.alzata - sotto), (self.d0, self.z0 - sotto)], a0, a1, mat)

    def sedili(self, p, a0, a1, mat, salta=lambda i, a: False):
        posti = []
        for i in range(self.file):
            d, z = self.riga(i)
            n = int((R0 + d) * (a1 - a0) / 0.5)
            g = (a1 - a0) / n
            lib = [not salta(i, a0 + g * (j + 0.5)) for j in range(n)]
            j = 0
            while j < n:  # il piano dei sedili è una striscia per tratto libero
                if not lib[j]:
                    j += 1
                    continue
                k = j
                while k < n and lib[k]:
                    k += 1
                blocco(p, a0 + g * j, a0 + g * k, d + 0.32, d + 0.7, z + 0.36, z + 0.43, mat, 4.0)
                for q in range(j, k):
                    b0, b1 = a0 + g * (q + 0.07), a0 + g * (q + 0.93)
                    p.aggiungi([P(d + 0.68, b0, z + 0.43), P(d + 0.68, b1, z + 0.43), P(d + 0.78, b1, z + 0.82), P(d + 0.78, b0, z + 0.82)], [[0, 1, 2, 3]], mat)
                    posti.append(P(d + 0.48, a0 + g * (q + 0.5), z + 0.43))
                j = k
        return posti

    def scala(self, p, a, largo):
        for i in range(self.file):
            d, z = self.riga(i)
            pezzo(p, a, largo, [(d + self.passo / 2, z - 0.05), (d + self.passo, z - 0.05), (d + self.passo, z + self.alzata / 2), (d + self.passo / 2, z + self.alzata / 2)], CEM)
            for k, h in ((0, 0.012), (self.passo / 2, self.alzata / 2 + 0.012)):
                pezzo(p, a, largo, [(d + k, z + h - 0.02), (d + k + 0.07, z + h - 0.02), (d + k + 0.07, z + h), (d + k, z + h)], BIANCO)


BASSA = Gradinata(1.6, 2.0, 24, 0.8, 0.42)
SOPRA = Gradinata(17.0, 13.6, 20, 0.8, 0.52)
POSTI = []

# ================================================================ gradoni bassi: il catino colorato
g, s = Pezzo(), Pezzo()
BASSA.gradoni(g, -A_L, A_L, 0.5, CEM)
d1, z1 = BASSA.riga(BASSA.file)
blocco(g, -A_L, A_L, 0, 1.7, 1.5, 2.0, CEM)                      # corridoio davanti
blocco(g, -A_L, A_L, 0, 0.3, 0, 2.35, CEM)                       # muretto
giro(g, [(-0.12, 0.25), (0, 0.25), (0, 1.25), (-0.12, 1.25)], -A_L, A_L, VERDE)
blocco(g, -A_L, A_L, d1 - 0.1, 24.6, z1 - 0.55, z1 - 0.05, CEM)  # corridoio in cima
blocco(g, -A_L, A_L, 24.3, 24.6, 0, z1 + 0.95, CEM)              # muro dietro
N = 14
for i in range(N + 1):  # scale, e sotto muri portanti
    a = -A_L + 2 * A_L * i / N
    if 0 < i < N:
        BASSA.scala(g, a, 1.3)
    b = max(-A_L + 0.004, min(A_L - 0.004, a))
    pezzo(g, b, 0.5, [(0.2, 0), (24.4, 0), (24.4, z1 - 0.3), (d1, z1 - 0.6), (1.7, 1.6), (0.2, 1.6)], CEM_S if 0 < i < N else CEM)
SCALA_R = 0.75
ORDINE = [8, 6, 3, 4, 2, 1, 0, 3, 4, 5, 6, 7, 2, 1]
for i in range(N):
    a0, a1 = -A_L + 2 * A_L * i / N, -A_L + 2 * A_L * (i + 1) / N
    k = SCALA_R / (R0 + 1.6)
    POSTI += [(q, 0) for q in BASSA.sedili(s, a0 + k, a1 - k, SETTORI[ORDINE[i]])]
g.oggetto('catino', GRAD, liscio=0)
s.oggetto('catino_sedili', GRAD, liscio=0)
r = Pezzo()
ringhiera(r, 0.15, 2.35, -A_L, A_L, 0.75, (0.4, 0.75), 2.5)
for lato in (-1, 1):  # tettoia bassa in cima ai gradoni, ai due lati della tribuna alta
    a0, a1 = sorted((lato * (A_B + G(1.2)), lato * A_L))
    giro(r, [(19.6, 14.95), (25.2, 15.35), (25.2, 15.55), (19.6, 15.25)], a0, a1, BIANCO)
    giro(r, [(19.45, 14.85), (19.6, 14.85), (19.6, 15.35), (19.45, 15.35)], a0, a1, ARG_S)
    n = 9
    for i in range(n + 1):
        a = a0 + G(0.3) + (a1 - a0 - G(0.6)) * i / n
        r.tubo([P(24.45, a, z1), P(24.45, a, 15.3)], 0.11, ZINCO, 6)
        r.tubo([P(24.45, a, 13.7), P(20.2, a, 15.0)], 0.07, ZINCO, 5)
r.oggetto('catino_ringhiere', GRAD, liscio=30)

# ================================================================ tribuna alta: struttura
c = Pezzo()
SOPRA.gradoni(c, -A_B, A_B, 0.7, CEM_S)
blocco(c, -A_B, A_B, 16.2, 17.1, 12.9, 13.6, CEM)
giro(c, [(16.05, 12.75), (16.2, 12.75), (16.2, 14.35), (16.05, 14.35)], -A_B - 0.004, A_B + 0.004, BIANCO)  # fascia bianca davanti
dt, zt = SOPRA.riga(SOPRA.file)
PIANI = [(24.8, 13.1), (27.0, 18.4), (dt - 0.1, zt - 0.05), (34.0, 28.3)]
for d, z in PIANI:
    blocco(c, -A_B, A_B, d, 44.5 if z < 28 else 42.0, z - 0.4, z, CEM)
TELAI = [-A_B + G(0.35) + (2 * A_B - G(0.7)) * i / 10 for i in range(11)]
for i, a in enumerate(TELAI):
    capo = i in (0, 10)
    m = BIANCO if capo else CEM
    # puntone inclinato che regge la gradinata, colonne, montante del tetto
    pezzo(c, a, 0.7, [(16.6, 12.95), (17.6, 12.6), (dt + 0.3, zt - 1.5), (dt + 0.3, zt - 0.4), (16.6, 13.4)], m)
    for d, su, l in ((26.0, 17.9, 0.7), (35.5, 33.4, 0.75), (43.4, 24.9, 0.7)):
        pezzo(c, a, 0.7, [(d - l / 2, 0), (d + l / 2, 0), (d + l / 2, su), (d - l / 2, su)], m)
    pezzo(c, a, 0.45, [(35.6, 29.6), (36.0, 30.6), (24.5, 33.9), (22.5, 33.6)], m)  # mensola verso la pista
    if capo:  # sui fianchi il traliccio bianco è in vista
        for A, B in (((26, 13.1), (35.5, 18.2)), ((35.5, 13.1), (43.6, 18.2)), ((35.5, 18.4), (43.6, 23.6)), ((43.6, 13.0), (35.5, 0.2)), ((26, 0.2), (35.5, 13.0))):
            c.tubo([P(A[0], a, A[1]), P(B[0], a, B[1])], 0.16, BIANCO, 6)
c.oggetto('struttura', ALTA, liscio=0)

# ================================================================ sedili blu di sopra, scale, bocca al centro sotto il cubo di vetro
u, w = Pezzo(), Pezzo()
MEZZA = 2.9 / (R0 + 25)
CORSIE = [-A_B + 2 * A_B * i / 6 for i in range(1, 6)]
tagli = [-A_B + 0.009] + CORSIE + [A_B - 0.009]
for a0, a1 in zip(tagli, tagli[1:]):
    k = SCALA_R / (R0 + 17)
    POSTI += [(q, 1) for q in SOPRA.sedili(u, a0 + k, a1 - k, BLU, lambda i, a: i >= 7 and abs(a) < MEZZA)]
for a in CORSIE:
    if abs(a) > 0.01:
        SOPRA.scala(w, a, 1.3)
Q = Gradinata(17.0, 13.6, 7, 0.8, 0.52)
Q.scala(w, 0, 1.3)
d7, z7 = SOPRA.riga(7)
blocco(w, -MEZZA, MEZZA, d7, dt + 0.3, z7, z7 + 0.04, CEM, 1)
blocco(w, -MEZZA + 0.004, MEZZA - 0.004, d7 + 2.6, d7 + 2.8, z7, z7 + 2.7, BUIO, 1)
for l in (-1, 1):
    a = l * MEZZA
    pezzo(w, a, 0.25, [(d7, z7), (dt, z7), (dt, zt + 0.5), (d7, z7 + 0.6)], CEM)
blocco(w, -MEZZA - 0.004, MEZZA + 0.004, d7 + 2.2, dt + 1.0, z7 + 2.7, z7 + 3.0, BIANCO, 1)
blocco(w, -MEZZA, MEZZA, d7 + 2.6, dt + 1.0, z7 + 3.0, 27.0, VETRO_V, 1)
blocco(w, -MEZZA - 0.004, MEZZA + 0.004, d7 + 2.2, dt + 1.0, 27.0, 27.3, BIANCO, 1)
for i in range(6):
    a = -MEZZA + 2 * MEZZA * i / 5
    pezzo(w, a, 0.1, [(d7 + 2.5, z7 + 3.0), (d7 + 2.62, z7 + 3.0), (d7 + 2.62, 27.0), (d7 + 2.5, 27.0)], BIANCO)
for z in (z7 + 5.2, z7 + 7.4):
    blocco(w, -MEZZA, MEZZA, d7 + 2.5, d7 + 2.62, z, z + 0.1, BIANCO, 1)
u.oggetto('sedili_blu', ALTA, liscio=0)
w.oggetto('scale_e_cubo', ALTA, liscio=0)

# ================================================================ palchi a vetri e terrazza sotto la cupola
f = Pezzo()
DV = 35.0
for z0, z2, d in ((zt - 0.05, 27.9, DV), (28.3, 31.4, 38.5)):
    blocco(f, -A_B + 0.012, A_B - 0.012, d, d + 0.12, z0, z2, VETRO)
    n = 54
    for i in range(n + 1):
        a = -A_B + 0.012 + (2 * A_B - 0.024) * i / n
        pezzo(f, a, 0.1 if i % 9 else 0.4, [(d - 0.08, z0), (d + 0.02, z0), (d + 0.02, z2), (d - 0.08, z2)], TELAIO if i % 9 else CEM)
    blocco(f, -A_B + 0.012, A_B - 0.012, d - 0.08, d + 0.02, z0 + 2.3, z0 + 2.4, TELAIO)
for l in (-1, 1):  # vetri dei salotti sui fianchi
    for z0, z2, dd, df in ((13.1, 18.0, 33.0, 44), (18.4, zt - 0.45, 36.0, 44), (zt, 27.9, 35.2, 42.4)):
        pezzo(f, l * (A_B - G(1.6)), 0.14, [(dd, z0), (df, z0), (df, z2), (dd, z2)], VETRO)
        for k in range(6):
            x = dd + (df - dd) * k / 5
            pezzo(f, l * (A_B - G(1.6)), 0.24, [(x - 0.05, z0), (x + 0.05, z0), (x + 0.05, z2), (x - 0.05, z2)], TELAIO)
blocco(f, -A_B + 0.02, A_B - 0.02, 38.0, 38.3, 0, 12.7, CEM_S)     # piano terra chiuso
for i in range(14):
    a = -A_B + G(2.2) + (2 * A_B - G(4.4)) * i / 13
    blocco(f, a - 0.012, a + 0.012, 38.25, 38.36, 0.05, 3.0, TELAIO if i % 3 else VETRO)
f.oggetto('palchi', ALTA, liscio=0)
r = Pezzo()
ringhiera(r, 16.4, 13.6, -A_B, A_B, 1.0)
ringhiera(r, 34.2, 28.3, -A_B, A_B, 1.05, (0.35, 0.7, 1.05))
for l in (-1, 1):
    a = l * (A_B - 0.002)
    A, B = P(16.8, a, 13.7), P(dt, a, zt)
    for h in (0.55, 1.05):
        r.tubo([A + Vector((0, 0, h)), B + Vector((0, 0, h))], 0.035, ZINCO, 4)
    for k in range(11):
        q = A.lerp(B, k / 10)
        r.tubo([q, q + Vector((0, 0, 1.05))], 0.03, ZINCO, 4)
    for d, z in PIANI[:3]:
        A, B = P(d + (9 if z < 14 else 1), a, z), P(44, a, z)
        for h in (0.55, 1.05):
            r.tubo([A + Vector((0, 0, h)), B + Vector((0, 0, h))], 0.03, ZINCO, 4)
r.oggetto('ringhiere', ALTA, liscio=30)

# ================================================================ la cupola: una pelle d'argento che dalla pista passa sopra e scende dietro
CURVA = [(15.4, 31.9), (18.5, 33.1), (22, 34.2), (26, 35.0), (30, 35.2), (34, 34.7), (37.5, 33.5), (40.5, 31.6), (43, 29.0), (44.9, 25.8), (46.1, 22), (46.8, 17.5), (47, 12.5), (46.8, 7.0)]



def tonda(c):  # raddoppia i punti seguendo la curva (Catmull-Rom)
    out = [c[0]]
    for i in range(len(c) - 1):
        a, b, d, e = c[max(0, i - 1)], c[i], c[i + 1], c[min(len(c) - 1, i + 2)]
        out += [tuple((9 * (b[k] + d[k]) - a[k] - e[k]) / 16 for k in (0, 1)), d]
    return out


CURVA = tonda(CURVA)


def dentro(curva, grosso):
    out = []
    for i, (d, z) in enumerate(curva):
        a, b = curva[max(0, i - 1)], curva[min(len(curva) - 1, i + 1)]
        t = Vector((b[0] - a[0], b[1] - a[1])).normalized()
        out.append((d + t.y * grosso(i), z - t.x * grosso(i)))
    return out


t = Pezzo()
fino = dentro(CURVA, lambda i: 0.22 + 0.55 * min(1, i / 8))
giro(t, CURVA + fino[::-1], -A_B - G(0.6), A_B + G(0.6), ARG, 2.5, [ARG] * (len(CURVA)) + [SOTTO] * len(CURVA))
t.oggetto('cupola', ALTA, liscio=40)
t = Pezzo()
fuori = dentro(CURVA, lambda i: -0.05)
for i in range(1, 20):  # giunti delle lastre
    a = -A_B + 2 * A_B * i / 20
    giro(t, fuori + CURVA[::-1], a - 0.0009, a + 0.0009, BIANCO if i == 10 else ARG_S)
for l in (-1, 1):  # archi bianchi alle due estremità, con le costole
    a = l * (A_B + G(0.75))
    giro(t, dentro(CURVA, lambda i: -0.14) + dentro(CURVA, lambda i: 0.9 if i else 0.4)[::-1], a - G(0.17), a + G(0.17), BIANCO)
    arco = dentro(CURVA, lambda i: 1.7 if i > 3 else 0.6)[1::2]
    for (A, B) in zip(arco, arco[1:]):
        t.tubo([P(A[0], l * A_B, A[1]), P(B[0], l * A_B, B[1])], 0.1, BIANCO, 5)
    for A, B in zip(arco[1:], fino[3::2]):
        t.tubo([P(A[0], l * A_B, A[1]), P(B[0], l * A_B, B[1])], 0.08, BIANCO, 5)
giro(t, [(15.2, 31.55), (15.42, 31.55), (15.42, 32.0), (15.2, 32.0)], -A_B - G(0.9), A_B + G(0.9), BIANCO)  # bordo verso la pista
for i in range(40):  # finestrelle in fila sul dietro
    a = -A_B + G(1.5) + (2 * A_B - G(3)) * i / 39
    for A, B in (((46.62, 19.2), (46.5, 20.1)),):
        pezzo(t, a, 0.9, [(A[0] - 0.1, A[1]), (A[0] + 0.08, A[1]), (B[0] + 0.08, B[1]), (B[0] - 0.1, B[1])], BUIO)
for i in range(20):
    a = -A_B + 2 * A_B * (i + 0.5) / 20
    for d, z in ((21, 33.15), (28, 34.25)):
        pezzo(t, a, 1.6, [(d, z - 0.12), (d + 0.2, z - 0.12), (d + 0.2, z + 0.1), (d, z + 0.1)], LUCE)
t.oggetto('cupola_archi', ALTA, liscio=0)

# ================================================================ torri delle scale ai due lati, col loro cemento e i ballatoi
k = Pezzo()
for l in (-1, 1):
    a = l * (A_B + G(4.2))
    b = l * (A_B + G(2.0))
    pezzo(k, a, 3.4, [(33.0, 0), (39.0, 0), (39.0, 29.3), (33.0, 29.3)], CEM)
    pezzo(k, a, 4.0, [(32.7, 29.3), (39.3, 29.3), (39.3, 29.65), (32.7, 29.65)], CEM_S)
    for z in (13.1, 18.4, 23.95, 28.3):
        a0, a1 = sorted((l * (A_B + 0.002), a))
        blocco(k, a0, a1, 33.4, 38.6, z - 0.3, z, CEM)                         # passerella verso i piani
        pezzo(k, l * (A_B + G(5.9)), 3.4, [(33.6, z - 0.3), (38.4, z - 0.3), (38.4, z), (33.6, z)], CEM)
        a2 = l * (A_B + G(6.75))
        for h in (0.55, 1.05):
            for d in (33.6, 38.4):
                k.tubo([P(d, a, z + h), P(d, a2, z + h)], 0.035, ZINCO, 4)
            for d in (33.5, 38.5):
                k.tubo([P(d, b * 0 + l * A_B, z + h), P(d, a, z + h)], 0.035, ZINCO, 4)
            k.tubo([P(33.6, a2, z + h), P(38.4, a2, z + h)], 0.035, ZINCO, 4)
        for d in (33.6, 36, 38.4):
            k.tubo([P(d, a2, z), P(d, a2, z + 1.05)], 0.035, ZINCO, 4)
    for z in range(2, 28, 5):  # finestrelle alte e strette
        pezzo(k, a, 3.46, [(35.6, z), (36.4, z), (36.4, z + 2.6), (35.6, z + 2.6)], VETRO)
k.oggetto('torri', ALTA, liscio=0)

# ================================================================ pubblico: pochi, così i colori dei sedili si vedono
q = Pezzo()
MAGLIE = [materiale('pubblico_%d' % i, e, 0.85) for i, e in enumerate(('#e6e6e2', '#c8202c', '#23306b', '#2b2f33', '#f07c1c', '#4d7fb0'))]
PELLE = materiale('pubblico_pelle', '#c98f6b', 0.8)
for p, su in POSTI:
    if random.random() > 0.075:
        continue
    x, y, z = p
    v = Vector((-x, -R0 - y, 0)).normalized()  # guarda la pista
    w_ = Vector((-v.y, v.x, 0))
    h, m = random.uniform(0.92, 1.06), random.choice(MAGLIE)
    A = [p + w_ * math.cos(e) * 0.2 + v * math.sin(e) * 0.13 for e in (math.tau * i / 5 for i in range(5))]
    B = [p + w_ * math.cos(e) * 0.15 + v * math.sin(e) * 0.1 + Vector((0, 0, 0.56 * h)) for e in (math.tau * i / 5 for i in range(5))]
    q.pelle([A, B], m)
    c0 = p + Vector((0, 0, 0.7 * h))
    q.aggiungi([c0 + e for e in (w_ * 0.1, v * 0.11, w_ * -0.1, v * -0.11, Vector((0, 0, 0.13)), Vector((0, 0, -0.14)))],
               [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4], [1, 0, 5], [2, 1, 5], [3, 2, 5], [0, 3, 5]], PELLE)
q.oggetto('pubblico', FOLLA, liscio=50)

# ================================================================ vista: la curva sud, il prato del Motodrom, i pini (non si esporta)
luce_e_camera((-34, -128, 15), (1, 0, 15.5), 36, cielo='#a4c8e6', forza=3.4, inclina=(48, 0, -28))
vista = bpy.data.collections['Vista']
prato, asf, ghiaia = materiale('prato', '#86a04e', 0.95), materiale('asfalto', '#55575b', 0.9), materiale('ghiaia', '#c9b38a', 0.95)
piazzale = materiale('piazzale', '#8d8d8a', 0.95)
ro, bi, bl, ve = (materiale('vernice_' + n, e, 0.7) for n, e in (('rossa', '#c5202b'), ('bianca', '#eceeee'), ('blu', '#2e6db3'), ('verde', '#2c8f5e')))
DRITTO = 130


def via(s):  # percorso della curva sud: due rettilinei e l'arco; s in metri dal centro, sul filo del muretto
    m = R0 * A_L
    if abs(s) <= m:
        return P(0, s / R0, 0), P(1, s / R0, 0) - P(0, s / R0, 0)
    l = 1 if s > 0 else -1
    a = l * A_L
    n = P(1, a, 0) - P(0, a, 0)
    return P(0, a, 0) + Vector((math.cos(a), -math.sin(a), 0)) * (s - l * m), n


def nastro(nome, d0, d1, mat, z, s0=-R0 * A_L - DRITTO, s1=R0 * A_L + DRITTO, passo=3.0, alterna=None):
    p = Pezzo()
    n = round((s1 - s0) / passo)
    for i in range(n):
        (A, u0), (B, u1) = via(s0 + (s1 - s0) * i / n), via(s0 + (s1 - s0) * (i + 1) / n)
        p.aggiungi([v + Vector((0, 0, z)) for v in (A + u0 * d0, A + u0 * d1, B + u1 * d1, B + u1 * d0)], [[0, 1, 2, 3]], alterna[i % len(alterna)] if alterna else mat)
    p.oggetto(nome, vista)


t = Pezzo()
t.aggiungi([(-260, -330, -0.12), (260, -330, -0.12), (260, 260, -0.12), (-260, 260, -0.12)], [[0, 1, 2, 3]], prato)
t.oggetto('terra', vista)
nastro('piazzale', 24.6, 62, piazzale, -0.06, -R0 * A_L, R0 * A_L)
nastro('ghiaia', -9, 0, ghiaia, -0.06)
nastro('pista', -23, -9, asf, -0.05)
for d in (-22.6, -9.6):
    nastro('riga', d, d + 0.25, bi, -0.03)
nastro('cordolo', -24, -23, None, -0.03, -70, 70, 2.0, [bl, bi]); nastro('cordolo', -9.2, -8, None, -0.03, alterna=[bl, bi])
nastro('verde', -8, -6.6, ve, -0.04)
b = Pezzo()
M = [Vector((-34 + i * 2.6, -78 + 9 * math.sin(i / 9), 0)) for i in range(27)]  # muretto bianco dentro il Motodrom
b.pelle([[q + Vector((0, y, z)) for y, z in ((-0.25, 0), (0.25, 0), (0.25, 1.1), (-0.25, 1.1))] for q in M], bi)
b.oggetto('muretto', vista)
fa = Pezzo()
for x, y in ((62, -78), (-66, -84)):  # pali della luce
    fa.tubo([(x, y, 0), (x, y, 27)], 0.45, CEM, 8)
    fa.scatola((x, y, 27.6), (5, 1.6, 1.2), ZINCO)
fa.oggetto('pali', vista)
pino = [materiale('pino_%d' % i, e, 0.95) for i, e in enumerate(('#3b5331', '#48633a', '#33492c'))]
tronco = materiale('tronco', '#7a5640', 0.9)
bosco = Pezzo()
fatti = 0
while fatti < 420:
    x, y = random.uniform(-240, 240), random.uniform(-150, 150)
    if math.hypot(x, y + R0) < R0 + 66 or y < 30 - abs(x) * 0.25 or y < -40:
        continue
    fatti += 1
    h, m = random.uniform(13, 19), random.choice(pino)
    bosco.tubo([(x, y, 0), (x, y, h * 0.65)], 0.22, tronco, 5)
    for j in range(2):
        bosco.sfera((x + random.uniform(-1.2, 1.2), y + random.uniform(-1.2, 1.2), h * (0.72 + 0.14 * j)), (3.1 - j * 0.7, 3.1 - j * 0.7, 2.4), m, 1)
bosco.oggetto('bosco', vista, liscio=0)
stoffa = materiale('persona', '#2d4d7c', 0.8)
for a, d in ((-0.36, 50), (0.05, -0.0 + 52), (-0.7, 0.9)):
    x, y, z = P(d, a, 2.0 if d < 2 else 0)
    q = Pezzo()
    for l in (-1, 1):
        q.tubo([(x + l * 0.11, y, z), (x + l * 0.09, y, z + 0.92)], 0.085, stoffa); q.tubo([(x + l * 0.23, y, z + 1.44), (x + l * 0.3, y, z + 0.87)], 0.055, stoffa)
    q.sfera((x, y, z + 1.17), (0.22, 0.14, 0.36), stoffa, 2).sfera((x, y, z + 1.63), (0.1, 0.11, 0.125), stoffa, 2)
    q.oggetto('persona_1m75', vista)

# ---------------------------------------------------------------- controlli
bpy.context.view_layer.update()
for racc in (ALTA, GRAD, FOLLA):
    tri, su = 0, []
    for ob in racc.objects:
        ob.data.calc_loop_triangles()
        tri += len(ob.data.loop_triangles)
        su += [ob.matrix_world @ v.co for v in ob.data.vertices]
    print(racc.name, 'triangoli', tri, 'ingombro', [round(h(v[i] for v in su), 1) for i in range(3) for h in (min, max)])
    assert min(v.z for v in su) > -0.01, 'qualcosa sta sotto terra'
print('posti', len(POSTI), 'di cui blu', sum(k for _, k in POSTI))
sotto = 12.75 - (BASSA.z0 + BASSA.alzata * ((16.05 - BASSA.d0) // BASSA.passo + 1))
assert sotto > 2.0, 'chi sta nei gradoni bassi batte la testa: %.2f' % sotto
assert 31.5 - SOPRA.riga(SOPRA.file - 1)[1] > 2.2
cup = bpy.data.objects['cupola'].data
alto = [f for f in cup.polygons if f.center.z > 34.9]
assert alto and max(f.normal.z for f in alto) > 0.9, 'cupola rovesciata'


def spunta(v):  # il punto sta fuori dalla pelle d'argento, sul dietro?
    d = math.hypot(v.x, v.y + R0) - R0
    for (d0, z0), (d1_, z1_) in zip(CURVA, CURVA[1:]):
        if d0 > 36 and z1_ <= v.z <= z0:
            return d > d0 + (d1_ - d0) * (z0 - v.z) / (z0 - z1_) - 0.02
    return False


for nome in ('struttura', 'palchi', 'ringhiere', 'scale_e_cubo'):
    fuori_ = [v.co for v in bpy.data.objects[nome].data.vertices if spunta(v.co)]
    assert not fuori_, '%s spunta dalla cupola: %s' % (nome, fuori_[:3])
for schermo in bpy.data.screens:
    for area in schermo.areas:
        if area.type == 'VIEW_3D':
            area.spaces[0].shading.type = 'MATERIAL'
            area.spaces[0].region_3d.view_perspective = 'CAMERA'
            area.spaces[0].clip_end = 3000
if '--prova' not in sys.argv:
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(QUI, 'tribuna-hockenheim.blend'), compress=True)
