# Sbinno Kart: le piste (docs/kart.md). Una pista per file, dai punti di blender/kart_piste.json.
#   blender -b --factory-startup --python blender/kart_piste_build.py -- kartodromo   (o porto, luna-park)
# Salva blender/kart-<pista>.blend. Assi: x a destra, y = -z della mappa, terra a z = 0 (l'asfalto).
# Raccolte: «Pista» (asfalto, cordoli, barriere, terreno: seguono i punti), «Impianto» (portale, tribune, box),
# «Paesaggio» (oggetti ripetuti che dividono la stessa forma, si possono spostare a mano), «Prova» (i kart in
# griglia, per le misure: non si esportano). Le cinque luci del via sono luce_via_1 … luce_via_5.
import math
import os
import random
import sys

import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
import kart_tracciato  # noqa: E402
from kart_attrezzi import Pezzo, luce_e_camera, materiale, pulisci, raccolta, scritta, srgb  # noqa: E402

QUALE = sys.argv[-1]
pista = kart_tracciato.carica(QUALE)[0]
TEMA = pista.tema
caso = random.Random(QUALE)
W, m = pista.larghezza, pista.larghezza / 2
pulisci()

TINTE = {
    'giorno': dict(terra='#6fa544', terra2='#86b84f', bordo='#5f9640', asfalto='#5b5f66', gomma='#3b3d43', via='#d8c48e',
                   a='#d62828', b='#f4f1ea', monti='#7fa77c'),
    'tramonto': dict(terra='#9b9a98', terra2='#adaba6', bordo='#868684', asfalto='#5c5e68', gomma='#3a383f', via='#7c8a96',
                     a='#f0a51e', b='#22252b', monti='#8d7f98'),
    'notte': dict(terra='#3b3a55', terra2='#46446a', bordo='#33324b', asfalto='#63637a', gomma='#3f3f52', via='#5b3f78',
                  a='#ff4fa0', b='#38e1ff', monti='#2a2850')
}[TEMA]
NOTTE = TEMA == 'notte'
LUCE = 2.5 if NOTTE else 0.0
M = {
    'asfalto': materiale('asfalto', TINTE['asfalto'], 0.9, vertici=True),
    'terra': materiale('terra', TINTE['terra'], 1.0, vertici=True),
    'linea': materiale('linea', '#f2f2ee', 0.7),
    'via': materiale('via_di_fuga', TINTE['via'], 0.95),
    'cord_a': materiale('cordolo_a', TINTE['a'], 0.6, luce=0.5 if NOTTE else 0),
    'cord_b': materiale('cordolo_b', '#f4f1ea', 0.6),
    'barr_a': materiale('barriera_a', TINTE['a'], 0.5, luce=0.6 if NOTTE else 0),
    'barr_b': materiale('barriera_b', TINTE['b'], 0.5, luce=0.6 if NOTTE else 0),
    'gomma': materiale('gomma', '#1c1d20', 0.9),
    'gomma_bianca': materiale('gomma_bianca', '#eceae4', 0.8),
    'metallo': materiale('metallo', '#9aa1a9', 0.4, 0.7),
    'scuro': materiale('scuro', '#23262c', 0.6),
    'bianco': materiale('bianco', '#f4f1ea', 0.6),
    'nero': materiale('nero', '#111215', 0.6),
    'cemento': materiale('cemento', '#b9b5ac', 0.9),
    'vetro': materiale('vetro', '#ffd98a' if TEMA != 'giorno' else '#5b87a6', 0.1, luce=1.2 if TEMA != 'giorno' else 0),
    'faro': materiale('faro', '#fff3d6', 0.4, luce=4 if TEMA != 'giorno' else 0.6),
    'oro': materiale('oro', '#ffcf4a', 0.4, luce=1.5 if NOTTE else 0),
    'rosso': materiale('rosso', '#d62828', 0.5),
    'blu': materiale('blu', '#2a5fae', 0.5),
    'verde': materiale('verde', '#2f8f5b', 0.5),
    'arancio': materiale('arancio', '#e8792b', 0.5),
    'viola': materiale('viola', '#7a49b8', 0.5),
    'pelle': materiale('pelle', '#d79a6b', 0.8),
    'tronco': materiale('tronco', '#6b4a30', 0.9),
    'foglie_1': materiale('foglie_1', '#4f8a3a' if not NOTTE else '#2d5a4b', 0.95),
    'foglie_2': materiale('foglie_2', '#3c7340' if not NOTTE else '#244a48', 0.95),
    'monti': materiale('monti', TINTE['monti'], 1.0),
    'semaforo': materiale('semaforo_rosso', '#ff2a1f', 0.4, luce=3),
}
PISTA, IMPIANTO, PAESE = raccolta('Pista'), raccolta('Impianto'), raccolta('Paesaggio')
P, S, T, n = pista.P, pista.S, pista.T, pista.n


def B(p, h=0.0):
    return Vector((p[0], -p[1], h))


def girato(t):
    # angolo attorno a z che porta +y (Blender) lungo la direzione t della mappa
    return math.atan2(-t[0], -t[1])


def misto(a, b, k):
    return tuple(x + (y - x) * k for x, y in zip(a, b))


def rumore(x, y):
    # macchie larghe e dolci
    return 0.5 + 0.25 * math.sin(x * 0.071 + 1.3 * math.sin(y * 0.043)) + 0.25 * math.sin(y * 0.083 + 1.7 * math.sin(x * 0.037))


# ---------------------------------------------------------------- asfalto, con la linea gommata nei vertici
def asfalto():
    lati = [m, m - 0.13] + list(np.linspace(m - 0.13, -m + 0.13, 11))[1:-1] + [-m + 0.13, -m]
    chiaro, scuro = srgb(TINTE['asfalto']), srgb(TINTE['gomma'])
    V, C = [], []
    for i in range(n):
        for d in lati:
            V.append(B(P[i] + S[i] * d))
            g = math.exp(-(((d - pista.linea[i]) / 1.15) ** 2)) * 0.85
            r = 0.92 + 0.16 * rumore(P[i][0] * 6 + d * 9, P[i][1] * 6)
            C.append(tuple(x * r for x in misto(chiaro, scuro, g)))
    k = len(lati)
    p = Pezzo()
    p.aggiungi(V, [], M['asfalto'])
    p._mat(M['linea'])
    for i in range(n):
        j = (i + 1) % n
        for q in range(k - 1):
            p.f.append([i * k + q, i * k + q + 1, j * k + q + 1, j * k + q])
            p.m.append(1 if q in (0, k - 2) else 0)
    p.oggetto('asfalto', PISTA, colori=C)


def fascia(p, lato, da, a, dentro, fuori, z0, z1, mat, passo=1):
    # striscia lungo il bordo, da «dentro» a «fuori» metri dal mezzo (numeri o elenchi per campione)
    I = list(range(da, a + 1, passo))
    V = []
    for q, i in enumerate(I):
        k = i % n
        x0 = dentro[q] if hasattr(dentro, '__len__') else dentro
        x1 = fuori[q] if hasattr(fuori, '__len__') else fuori
        V += [B(P[k] + S[k] * lato * x0, z0), B(P[k] + S[k] * lato * x1, z1)]
    F = []
    for q in range(len(I) - 1):
        f = [2 * q, 2 * q + 1, 2 * q + 3, 2 * q + 2]
        F.append(f if lato < 0 else f[::-1])
    p.aggiungi(V, F, mat)


def terreno():
    x0, z0 = P.min(0) - 70
    x1, z1 = P.max(0) + 70
    if TEMA == 'tramonto':  # il molo finisce sull'acqua, a sud e a est
        x1, z1 = P[:, 0].max() + 24, P[:, 1].max() + 26
    nx, nz = round((x1 - x0) / 5), round((z1 - z0) / 5)
    a, b = srgb(TINTE['terra']), srgb(TINTE['terra2'])
    V, C, F = [], [], []
    for j in range(nz + 1):
        for i in range(nx + 1):
            x, z = x0 + (x1 - x0) * i / nx, z0 + (z1 - z0) * j / nz
            V.append((x, -z, -0.07))
            orlo = min(x - x0, x1 - x, z - z0, z1 - z) / 45  # verso l'orlo diventa come il prato lontano
            C.append(misto(a, b, rumore(x, z) * min(1, orlo) ** 1.5))
    for j in range(nz):
        for i in range(nx):
            k = j * (nx + 1) + i
            F.append([k, k + nx + 1, k + nx + 2, k + 1])
    Pezzo().aggiungi(V, F, M['terra']).oggetto('terreno', PISTA, colori=C, liscio=0)
    p = Pezzo()
    M['bordo'] = materiale('bordo', TINTE['bordo'], 1.0)
    for lato in (1, -1):
        fascia(p, lato, 0, n, m, m + 1.1, 0.0, -0.069, M['bordo'], 1)
    p.oggetto('bordo', PISTA)
    return x0, x1, z0, z1


def distanze_barriera():
    # per ogni campione e lato, quanto dista la barriera dal mezzo
    fuori = {}
    for lato, L in BARRIERE.items():
        D = np.linalg.norm(P[:, None] - L[None], axis=2)
        fuori[lato] = D.min(1)
    return fuori


def angolo(da, a):
    # quanto gira la curva, in radianti
    return abs(sum(pista.curva[i % n] for i in range(da, a))) * kart_tracciato.PASSO


def vie_di_fuga():
    p = Pezzo()
    for v, da, a in pista.curve():
        if angolo(da, a) < 0.7:
            continue
        lato, i0, i1 = -v, da + 2, a + 10
        larghi = []
        for i in range(i0, i1 + 1):
            u = (i - i0) / (i1 - i0)
            larghi.append(m + 1.0 + max(0.05, (DIST[lato][i % n] - m - 1.7)) * math.sin(math.pi * min(1, u * 1.02)) ** 0.5)
        fascia(p, lato, i0, i1, m + 1.0, larghi, -0.045, -0.055, M['via'])
    if p.f:
        p.oggetto('vie_di_fuga', PISTA)


def cordoli():
    p = Pezzo()
    prof = [(-0.02, 0.004), (0.16, 0.035), (0.55, 0.06), (0.85, 0.05), (0.95, -0.06)]
    for lato, da, a in pista.cordoli():
        V, F, mm = [], [], []
        N = a - da
        for q in range(N + 1):
            i = (da + q) % n
            sfuma = min(1, q / 2, (N - q) / 2)  # le punte finiscono a terra
            for d, h in prof:
                V.append(B(P[i] + S[i] * lato * (m + d), h * sfuma if h > 0 else h))
        k = len(prof)
        for colore in (0, 1):
            F = []
            for q in range(N):
                if ((da + q) // 1) % 2 != colore:
                    continue
                for c in range(k - 1):
                    f = [q * k + c, q * k + c + 1, (q + 1) * k + c + 1, (q + 1) * k + c]
                    F.append(f if lato < 0 else f[::-1])
            p.aggiungi(V, F, M['cord_a' if colore else 'cord_b'])
    p.oggetto('cordoli', PISTA)


def barriere():
    esterni = {1: set(), -1: set()}  # campioni dove da quel lato si finisce fuori: lì vanno le gomme
    for v, da, a in pista.curve():
        if angolo(da, a) < 0.5:
            continue
        for i in range(da, a + 12):
            esterni[-v].add(i % n)
    g, b, neon = Pezzo(), Pezzo(), Pezzo()
    posti = []  # pile di gomme: x, z, colore della cima (1 bianca); il gioco le ripete da un modello solo
    for lato, L in BARRIERE.items():
        vic = np.linalg.norm(P[:, None] - L[None], axis=2).argmin(0)
        N = len(L)
        k = 0
        while k < N:
            if vic[k] in esterni[lato]:
                c = B(L[k])
                gruppo = (k // 4) % 2
                r = 0.29
                posti += [round(float(L[k][0]), 2), round(float(L[k][1]), 2), gruppo]
                fila = [(-0.07, r), (0.28, r), (0.315, r * 0.84), (0.35, r), (0.61, r), (0.64, r * 0.84)]
                g.tornio(fila, M['gomma'], c, 'z', 6, chiuso=False)
                g.tornio([(0.64, r * 0.84), (0.67, r), (0.93, r)], M['gomma_bianca' if gruppo else 'barr_a'], c, 'z', 6)
                k += 1
                continue
            q = min(k + 3, N)
            q = next((j for j in range(k + 1, q) if vic[j] in esterni[lato]), q)
            if q - k == 1 and q < N:
                q = k + 1
            a_, z_ = B(L[k]), B(L[q % N])
            t = (z_ - a_).normalized()
            w = Vector((-t.y, t.x, 0))
            a_, z_ = a_ + t * 0.03, z_ - t * 0.03
            sez = [[c + w * d + Vector((0, 0, h)) for d, h in ((-0.24, -0.07), (-0.24, 0.12), (-0.10, 0.28), (-0.08, 0.62),
                                                                (0.08, 0.62), (0.10, 0.28), (0.24, 0.12), (0.24, -0.07))]
                   for c in (a_, z_)]
            b.pelle(sez, M['barr_a' if (k // 3) % 2 else 'barr_b'])
            if NOTTE:
                neon.tubo([a_ + Vector((0, 0, 0.66)), z_ + Vector((0, 0, 0.66))], 0.035, M['oro'], lati=4)
            k = q
    g.oggetto('gomme', PISTA)['posti'] = [float(x) for x in posti]
    b.oggetto('barriere', PISTA, liscio=0)
    if NOTTE:
        neon.oggetto('neon_barriere', PISTA)


# ---------------------------------------------------------------- posti liberi
OCCUPATI = []


def libero(x, z, r, prenota=True):
    if pista.distanza(x, z) < m + kart_tracciato.PRATO + r + 0.8:
        return False
    if any(math.hypot(x - a, z - b) < r + c for a, b, c in OCCUPATI):
        return False
    if prenota:
        OCCUPATI.append((x, z, r))
    return True


def occupa_riga(x0, x1, z, r):
    for x in np.arange(x0, x1 + r, r):
        OCCUPATI.append((x, z, r))


def ripeti(nome, me, luoghi):
    for k, (x, z, giro, scala) in enumerate(luoghi):
        o = bpy.data.objects.new(f'{nome}_{k + 1:03d}', me)
        o.location, o.rotation_euler, o.scale = (x, -z, -0.07), (0, 0, giro), (scala,) * 3
        PAESE.objects.link(o)


# ---------------------------------------------------------------- impianto
def partenza():
    p = Pezzo()  # scacchi del traguardo e posti in griglia, appena sopra l'asfalto
    q = 0.5
    for i in range(3):
        for j in range(int(W / q)):
            x, y = -0.75 + i * q, -m + j * q
            p.aggiungi([(x, y, 0.012), (x + q, y, 0.012), (x + q, y + q, 0.012), (x, y + q, 0.012)], [[0, 1, 2, 3]],
                       M['bianco' if (i + j) % 2 else 'nero'])
    for k in range(12):
        i = (n - round((6 + 4 * k) / kart_tracciato.PASSO)) % n
        c, t, s = P[i], T[i], S[i]
        lat = (-1 if k % 2 else 1) * W / 4
        def quad(a0, a1, l0, l1):
            p.aggiungi([B(c + t * a + s * (lat + l), 0.012) for a, l in ((a0, l1), (a0, l0), (a1, l0), (a1, l1))],
                       [[0, 1, 2, 3]], M['linea'])
        quad(1.15, 1.27, -0.95, 0.95)
        quad(0.35, 1.15, 0.83, 0.95)
        quad(0.35, 1.15, -0.95, -0.83)
    p.oggetto('traguardo', PISTA, liscio=0)
    # portale con le cinque luci del via (chi parte guarda verso +x)
    p = Pezzo()
    y0 = m + 1.9
    for s in (1, -1):
        for dx in (-0.35, 0.35):
            for dy in (-0.35, 0.35):
                p.tubo([(4 + dx, s * y0 + dy, -0.07), (4 + dx, s * y0 + dy, 5.6)], 0.05, M['metallo'], 6)
        for h in range(6):
            z = 0.2 + h * 0.95
            for (a, b) in (((-.35, -.35), (.35, .35)), ((-.35, .35), (.35, -.35))):
                p.tubo([(4 + a[0], s * y0 + a[1], z), (4 + b[0], s * y0 + b[1], z + 0.9)], 0.025, M['metallo'], 4)
        p.scatola((4, s * y0, 0.1), (1.2, 1.2, 0.4), M['barr_a'], smusso=0.05)
    p.scatola((4, 0, 5.15), (0.75, 2 * y0 + 1.0, 1.15), M['scuro'], smusso=0.08)
    for s in (1, -1):
        p.scatola((4, 0, 5.15 + s * 0.62), (0.8, 2 * y0 + 1.1, 0.08), M['barr_a'])
    p.scatola((3.55, 0, 4.15), (0.25, 3.6, 0.72), M['nero'], smusso=0.05)
    portale = p.oggetto('portale', IMPIANTO)
    scritta('portale_nome', pista.nome.upper(), M['oro'], IMPIANTO, (3.61, 0, 5.15), (math.pi / 2, 0, -math.pi / 2), 0.62,
            2 * y0 - 1, portale)
    scritta('portale_dietro', 'BINOTTOLAND', M['oro'], IMPIANTO, (4.39, 0, 5.15), (math.pi / 2, 0, math.pi / 2), 0.62, None,
            portale)
    for k in range(5):
        l = Pezzo().tornio([(0, 0.23), (0.06, 0.23), (0.09, 0.15)], M['semaforo'], (-0.02, 0, 0), 'x', 14)
        l.v = [Vector((-v.x, v.y, v.z)) for v in l.v]
        l.oggetto(f'luce_via_{k + 1}', IMPIANTO).location = (3.42, 1.4 - 0.7 * k, 4.15)


COLORI_FOLLA = ['rosso', 'blu', 'verde', 'arancio', 'viola', 'bianco', 'oro']


def tribuna(x0, x1, z, file_=6, tetto=True):
    # gradinata sul lato sinistro del rettilineo (z negativa), rivolta alla pista
    p, folla = Pezzo(), Pezzo()
    largo, xm = x1 - x0, (x0 + x1) / 2
    y = -z
    for f in range(file_):
        h = 0.7 + f * 0.45
        p.scatola((xm, y + f * 0.85, h / 2 - 0.07), (largo, 0.86, h), M['cemento'])
        p.scatola((xm, y + f * 0.85 + 0.1, h + 0.0), (largo - 1.6, 0.42, 0.2), M['barr_a' if f % 2 else 'blu'], smusso=0.04)
        for q in range(int((largo - 2) / 0.62)):
            if caso.random() < 0.62:
                x = x0 + 1.2 + q * 0.62
                c = M[caso.choice(COLORI_FOLLA)]
                su = caso.choice((0, 0, 0, 0.18))
                folla.scatola((x, y + f * 0.85 + 0.12, h + 0.36 + su), (0.42, 0.26, 0.55), c)
                folla.scatola((x, y + f * 0.85 + 0.10, h + 0.80 + su), (0.27, 0.27, 0.28), M['pelle'])
                if su:
                    for s in (1, -1):
                        folla.scatola((x + s * 0.27, y + f * 0.85 + 0.12, h + 0.85 + su), (0.11, 0.13, 0.5), c)
    dietro = y + file_ * 0.85
    alto = 0.7 + file_ * 0.45
    p.scatola((xm, dietro - 0.35, alto / 2 + 0.5), (largo, 0.12, alto + 1), M['scuro'])
    for s in (x0, x1):
        p.scatola((s, y + (file_ - 1) * 0.425, alto / 2), (0.12, file_ * 0.85, alto), M['scuro'])
    p.tubo([(x0, y - 0.42, 0.65), (x0, y - 0.42, 1.55), (x1, y - 0.42, 1.55), (x1, y - 0.42, 0.65)], 0.035, M['metallo'], 6)
    if tetto:
        for k in range(int(largo / 7) + 1):
            x = x0 + 0.3 + k * (largo - 0.6) / int(largo / 7)
            p.tubo([(x, dietro - 0.2, 0), (x, dietro - 0.2, alto + 2.6), (x, y - 1.0, alto + 3.3)], 0.08, M['metallo'], 6)
        R = Euler((math.radians(-7.5), 0, 0)).to_matrix()
        N = 8
        for k in range(N):
            p.scatola((x0 + (k + 0.5) * largo / N, (dietro + y) / 2 - 0.6, alto + 3.1), (largo / N - 0.02, file_ * 0.85 + 1.8, 0.12),
                      M['barr_a' if k % 2 else 'bianco'], R)
    p.oggetto('tribuna', IMPIANTO, liscio=0)
    folla.oggetto('pubblico', IMPIANTO, liscio=0)
    occupa_riga(x0, x1, z - file_ * 0.42, 4)


def palazzina_box(x0, x1, z):
    # box sul lato destro del rettilineo: garage aperti verso la pista, terrazza e torre del cronometrista
    p, y = Pezzo(), -z
    largo, xm, fondo_ = x1 - x0, (x0 + x1) / 2, 6.0
    k = round(largo / 4)
    p.scatola((xm, y - fondo_ + 0.15, 1.6), (largo, 0.3, 3.4), M['bianco'])
    p.scatola((xm, y - fondo_ / 2, 3.35), (largo + 0.8, fondo_ + 1.4, 0.3), M['barr_a'], smusso=0.05)
    for i in range(k + 1):
        x = x0 + largo * i / k
        p.scatola((x, y - fondo_ / 2, 1.6), (0.28, fondo_, 3.4), M['bianco'])
    for i in range(k):
        x = x0 + largo * (i + 0.5) / k
        w = largo / k - 0.28
        p.scatola((x, y - 0.12, 2.85), (w, 0.16, 0.75), M['scuro'])
        p.scatola((x, y - fondo_ + 0.8, 0.45), (w * 0.8, 0.7, 0.95), M[['blu', 'arancio', 'verde', 'viola'][i % 4]], smusso=0.03)
        p.scatola((x - w * 0.3, y - fondo_ + 0.5, 1.9), (0.6, 0.3, 0.9), M['metallo'])
        p.scatola((x, y - fondo_ / 2, 3.17), (1.6, 0.18, 0.04), M['faro'])
    # ringhiera della terrazza
    a, b, c, d = x0 - 0.2, x1 + 0.2, y + 0.4, y - fondo_ - 0.4
    for h in (4.05, 4.5):
        p.tubo([(a, c, h), (b, c, h), (b, d, h), (a, d, h)], 0.03, M['metallo'], 5, chiuso=True)
    for i in range(k + 1):
        for yy in (c, d):
            p.tubo([(a + (b - a) * i / k, yy, 3.4), (a + (b - a) * i / k, yy, 4.5)], 0.03, M['metallo'], 5)
    for i in range(3):  # ombrelloni
        x = x0 + largo * (0.42 + 0.22 * i)
        p.tubo([(x, y - 3, 3.4), (x, y - 3, 5.6)], 0.04, M['metallo'], 5)
        p.tornio([(5.3, 1.5), (6.0, 0.05)], M[['rosso', 'bianco', 'blu'][i]], (x, y - 3, 0), 'z', 8)
        p.scatola((x, y - 3, 4.1), (0.8, 0.8, 0.08), M['bianco'])
    # torre
    tx = x0 + 3.2
    p.scatola((tx, y - 3, 4.9), (4.2, 4.2, 2.9), M['bianco'], smusso=0.06)
    p.scatola((tx, y - 3, 5.3), (4.35, 4.35, 1.15), M['vetro'], smusso=0.03)
    p.scatola((tx, y - 3, 6.5), (5, 5, 0.25), M['barr_a'], smusso=0.05)
    p.tubo([(tx, y - 3, 6.5), (tx, y - 3, 9.5)], 0.05, M['metallo'], 6)
    o = p.oggetto('box', IMPIANTO, liscio=0)
    for i in range(k):
        scritta(f'box_{i + 1}', f'{i + 1}', M['oro'], IMPIANTO, (x0 + largo * (i + 0.5) / k, y - 0.03, 2.85),
                (math.pi / 2, 0, math.pi), 0.45, None, o)
    # corsia dei box
    q = Pezzo()
    q.scatola((xm, y + 0.9, -0.08), (largo + 5, 2.4, 0.1), M['cemento'])
    q.oggetto('piazzale', IMPIANTO, liscio=0)
    occupa_riga(x0, x1, z + 3, 5)


MARCHI = ['BINOTTO GT', 'RUGGINE 89', 'ACQUEDOTTO!', 'BINOTTO RALLY', 'LUNAPARK', 'BAR DEL CLUB', 'MOTO TRIAL', 'BIRZEBUGIA',
          'ZONA OPERATIVA', 'RADIO BINOTTO', 'CINEMA', 'BOWLING']


def cartelloni():
    # dietro la barriera esterna, all'uscita delle curve e sul rettilineo, rivolti alla pista
    L = BARRIERE[1]
    centro = L.mean(0)
    colori = ['rosso', 'blu', 'nero', 'verde', 'viola', 'arancio']
    fatti = 0
    passo = len(L) // 18
    for k in range(0, len(L), passo):
        t = L[(k + 3) % len(L)] - L[k - 3]
        t = t / np.linalg.norm(t)
        fuori = np.array([t[1], -t[0]])
        c = L[k] + fuori * 1.0
        i = np.linalg.norm(P - c, axis=1).argmin()
        if pista.distanza(*(c + fuori)) < pista.distanza(*c) or abs(c[1] + m + 7) < 2 and -45 < c[0] < 45:
            continue
        # solo dove la barriera è quasi dritta
        t2 = L[(k + 8) % len(L)] - L[k - 8]
        t2 = t2 / np.linalg.norm(t2)
        if np.dot(L[(k + 8) % len(L)] - L[k], t) < 4.6:
            continue
        p = Pezzo()
        p.scatola((0, 0, 1.45), (5.2, 0.12, 1.25), M[colori[fatti % 6]], smusso=0.02)
        p.scatola((0, 0.01, 1.45), (5.34, 0.08, 1.39), M['bianco'])
        for x in (-2.1, 2.1):
            p.tubo([(x, 0.06, -0.07), (x, 0.06, 1.0)], 0.05, M['metallo'], 5)
        o = p.oggetto(f'cartellone_{fatti + 1:02d}', IMPIANTO, liscio=0)
        o.location = B(c)
        d = P[i] - c
        o.rotation_euler = (0, 0, math.atan2(-d[1], d[0]) + math.pi / 2)
        scritta(f'marchio_{fatti + 1:02d}', MARCHI[fatti % len(MARCHI)], M['bianco'], IMPIANTO, (0, -0.075, 1.45),
                (math.pi / 2, 0, 0), 0.62, 4.6, o)
        OCCUPATI.append((c[0], c[1], 2.8))
        fatti += 1


def torri_faro(luoghi):
    p = Pezzo()
    p.tornio([(0, 0.22), (9, 0.11)], M['metallo'], asse='z', lati=8)
    p.scatola((0, -0.1, 9.2), (2.6, 0.2, 1.3), M['scuro'], smusso=0.04)
    for i in range(3):
        for j in range(2):
            p.scatola((-0.85 + i * 0.85, -0.23, 8.9 + j * 0.6), (0.66, 0.1, 0.44), M['faro'], smusso=0.03)
    p.tornio([(-0.05, 0.6), (0.4, 0.5)], M['cemento'], asse='z', lati=8)
    me = p.mesh('torre_faro', liscio=40)
    L = []
    for x, z in luoghi:
        for r in range(0, 26, 2):  # il posto libero più vicino
            trovato = False
            for a in range(8):
                xx, zz = x + r * math.cos(a * math.pi / 4), z + r * math.sin(a * math.pi / 4)
                if libero(xx, zz, 0.8):
                    d = P[np.linalg.norm(P - (xx, zz), axis=1).argmin()] - (xx, zz)
                    L.append((xx, zz, math.atan2(-d[1], d[0]) + math.pi / 2, 1))
                    trovato = True
                    break
            if trovato:
                break
    ripeti('torre_faro', me, L)


def bandiere(x0, x1, z, quante):
    for c in range(3):
        p = Pezzo()
        p.tubo([(0, 0, 0), (0, 0, 6)], 0.05, M['metallo'], 6)
        V, F = [], []
        for i in range(7):
            y = 0.16 * math.sin(i * 1.1) * i / 6
            V += [(0.05 + i * 0.32, y, 4.7), (0.05 + i * 0.32, y, 5.9)]
        F = [[2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1] for i in range(6)]
        F += [[q + len(V) for q in f[::-1]] for f in F]
        p.aggiungi(V + [Vector(v) + Vector((0, 0.01, 0)) for v in V], F, M[['rosso', 'bianco', 'oro'][c]])
        me = p.mesh(f'bandiera_{c + 1}', liscio=40)
        L = [(x0 + (x1 - x0) * k / (quante - 1), z, 0.3, 1) for k in range(quante) if k % 3 == c]
        ripeti(f'bandiera_{c + 1}', me, L)


def gazebo(colore):
    p = Pezzo()
    for x in (-1.5, 1.5):
        for y in (-1.5, 1.5):
            p.tubo([(x, y, 0), (x, y, 2.3)], 0.04, M['metallo'], 5)
    p.pelle([[Vector((a * k, b * k, h)) for a, b in ((-1.6, -1.6), (1.6, -1.6), (1.6, 1.6), (-1.6, 1.6))]
             for k, h in ((1, 2.1), (1, 2.35), (0.03, 3.2))], M[colore], tappi=False)
    p.scatola((0, 0.6, 0.45), (2.2, 0.7, 0.9), M['bianco'], smusso=0.03)
    p.scatola((-0.6, -0.7, 0.3), (0.7, 0.5, 0.6), M['scuro'], smusso=0.05)
    return p.mesh('gazebo_' + colore, liscio=0)


# ---------------------------------------------------------------- paesaggi
def alberi(quanti, area, tipi):
    luoghi = {k: [] for k in tipi}
    tentativi = 0
    while sum(map(len, luoghi.values())) < quanti and tentativi < quanti * 30:
        tentativi += 1
        x, z = caso.uniform(area[0], area[1]), caso.uniform(area[2], area[3])
        k, sc = caso.choice(list(tipi)), caso.uniform(0.8, 1.35)
        if libero(x, z, 1.7 * sc):
            luoghi[k].append((x, z, caso.uniform(0, 6.28), sc))
    for k, L in luoghi.items():
        ripeti(k, tipi[k], L)


def quercia(fog):
    p = Pezzo().tornio([(0, 0.28), (1.6, 0.18)], M['tronco'], asse='z', lati=6)
    for x, y, z, r in ((0, 0, 3.0, 1.55), (0.85, 0.3, 2.5, 1.05), (-0.75, -0.45, 2.6, 1.1), (0.1, -0.2, 4.1, 1.0)):
        p.sfera((x, y, z), (r, r, r * 0.88), M[fog], 2)
    return p.mesh('quercia_' + fog, liscio=0)


def cipresso():
    p = Pezzo().tornio([(0, 0.14), (0.7, 0.12)], M['tronco'], asse='z', lati=6)
    p.tornio([(0.5, 0.35), (1.4, 0.75), (3.2, 0.62), (5.0, 0.32), (6.3, 0.02)], M['foglie_2'], asse='z', lati=8)
    return p.mesh('cipresso', liscio=0)


def monti(raggio, alto, lato_libero=None):
    p, c = Pezzo(), P.mean(0)
    for giro, (R, H) in enumerate(((raggio, alto), (raggio * 1.35, alto * 1.7))):
        N, V, F = 72, [], []
        for i in range(N):
            a = 2 * math.pi * i / N
            h = H * (0.45 + 0.55 * abs(math.sin(a * (2.5 + giro) + giro) * math.cos(a * 1.5 + 0.7)) + 0.12 * math.sin(a * 9))
            if lato_libero and lato_libero(a):
                h = -1.0
            d = np.array((math.cos(a), math.sin(a)))
            V += [B(c + d * R, -2), B(c + d * R * 1.12, h * 0.75), B(c + d * R * 1.3, h)]
        for i in range(N):
            j = (i + 1) % N
            for q in range(2):
                F.append([i * 3 + q, i * 3 + q + 1, j * 3 + q + 1, j * 3 + q])
        p.aggiungi(V, F, M['monti'])
    p.oggetto('monti', PAESE, liscio=0)
    # prato lontano, fin sotto i monti
    q = Pezzo()
    r = raggio * 1.25
    M['lontano'] = materiale('terra_lontana', TINTE['terra'], 1.0)
    q.aggiungi([B(c + np.array((math.cos(k * math.pi / 16), math.sin(k * math.pi / 16))) * r, -0.12) for k in range(32)],
               [list(range(32))[::-1]], M['lontano'])
    return q


def paese_giorno(area):
    monti(230, 26).oggetto('prato_lontano', PAESE, liscio=0)
    bandiere(-44, 44, -21.5, 13)
    for i, (x, z) in enumerate(((44, 17), (50, 17.5), (56, 17), (-40, 18), (-46, 18), (-52, 18), (-58, 18))):
        if libero(x, z, 1.9):
            ripeti(f'gazebo{i}', gazebo(['rosso', 'blu', 'oro', 'verde'][i % 4]), [(x, z, 0, 1)])
    # torre dell'acqua col nome del club
    x, z = 76, -34
    p = Pezzo()
    for a in range(4):
        d = Vector((math.cos(a * math.pi / 2 + 0.78), math.sin(a * math.pi / 2 + 0.78), 0))
        p.tubo([d * 2.6, d * 1.9 + Vector((0, 0, 11))], 0.14, M['metallo'], 6)
    p.tornio([(10.6, 0.4), (11, 2.6), (14.4, 2.6), (16, 0.2)], M['bianco'], asse='z', lati=16)
    p.tornio([(11.9, 2.64), (12.3, 2.64)], M['rosso'], asse='z', lati=16, chiuso=False)
    o = p.oggetto('torre_acqua', PAESE)
    o.location = (x, -z, 0)
    OCCUPATI.append((x, z, 5))
    scritta('torre_nome', 'BINOTTO', M['rosso'], PAESE, (0, -2.72, 13.3), (math.pi / 2, 0, 0), 0.75, 3.3, o)
    # balle di fieno
    b = Pezzo().tornio([(-0.6, 0.75), (0.6, 0.75)], materiale('fieno', '#dcb95a', 1.0), (0, 0, 0.72), 'x', 12).mesh('balla', liscio=40)
    ripeti('balla', b, [(x, z, caso.uniform(0, 3), 1) for x, z in ((caso.uniform(-150, 160), caso.uniform(-60, 165)) for _ in range(60))
                        if libero(x, z, 1.2)][:16])
    alberi(170, area, {'quercia_a': quercia('foglie_1'), 'quercia_b': quercia('foglie_2'), 'cipresso': cipresso()})


def container(colore):
    p = Pezzo()
    p.scatola((0, 0, 1.3), (6.06, 2.44, 2.55), M[colore])
    for s in (1, -1):  # lamiera ondulata: solo le facce che si vedono
        V, F = [], []
        for i in range(10):
            x = -2.7 + i * 0.6
            V += [(x + d, s * y, h) for h in (0.15, 2.45) for d, y in ((-0.17, 1.22), (-0.1, 1.29), (0.1, 1.29), (0.17, 1.22))]
            F += [[i * 8 + q, i * 8 + q + 1, i * 8 + q + 5, i * 8 + q + 4] for q in range(3)]
        p.aggiungi(V, [f if s < 0 else f[::-1] for f in F], M[colore])
        p.scatola((3.04, s * 0.3, 1.3), (0.04, 0.05, 2.3), M['metallo'])
        for x in (-3.0, 3.0):
            p.scatola((x, s * 1.2, 1.3), (0.14, 0.14, 2.62), M['scuro'])
    return p.mesh('container_' + colore, liscio=0)


def paese_tramonto(area):
    M['mare'] = materiale('mare', '#3f6f8c', 0.12, 0.1)
    Pezzo().aggiungi([(-600, 600, -2.2), (-600, -600, -2.2), (600, -600, -2.2), (600, 600, -2.2)], [[0, 1, 2, 3]], M['mare']).oggetto(
        'mare', PAESE, liscio=0)
    monti(270, 24, lambda a: -0.7 < math.sin(a) < 2 and math.sin(a) > -0.25)
    x0, x1, z0, z1 = AREA_TERRA
    # banchina: muro, bordo giallo, bitte e parabordi
    p = Pezzo()
    for c, d in ((((x0 + x1) / 2, -z1, -1.3), (x1 - x0, 0.8, 2.6)), ((x1, -(z0 + z1) / 2, -1.3), (0.8, z1 - z0, 2.6)),
                 ((x0, -(z0 + z1) / 2, -1.3), (0.8, z1 - z0, 2.6)), (((x0 + x1) / 2, -z0, -1.3), (x1 - x0, 0.8, 2.6))):
        p.scatola(c, d, M['cemento'])
        p.scatola((c[0], c[1], 0.02), (d[0], d[1] * 0.6, 0.12), M['oro'])
    for x in np.arange(x0 + 8, x1 - 5, 14):
        p.tornio([(0, 0.35), (0.4, 0.22), (0.55, 0.42), (0.75, 0.4)], M['scuro'], (x, -z1 + 1.4, 0), 'z', 10)
        p.tornio([(-0.2, 0.55), (0.2, 0.55)], M['gomma'], (x + 5, -z1 - 0.6, -0.7), 'y', 10)
    p.oggetto('banchina', PAESE, liscio=30)
    # container a pile: dentro le anse e ai bordi
    colori = ['rosso', 'blu', 'verde', 'arancio', 'bianco', 'viola']
    forme = {c: container(c) for c in colori}
    pile = {c: [] for c in colori}
    def pila(x, z, giro, alto):
        r = 3.3
        if not libero(x, z, 2.5, False) or not all(
                pista.distanza(x + s * 2.6 * math.cos(giro), z - s * 2.6 * math.sin(giro)) > m + 7.6 for s in (1, -1)):
            return
        OCCUPATI.append((x, z, r * 0.75))
        for h in range(alto):
            pile[caso.choice(colori)].append((x, z, giro + caso.uniform(-0.02, 0.02), h))
    for z in np.arange(-36, 125, 2.9):  # lungo la recinzione a ovest
        for x in (-150, -143):
            pila(x, z, 0, caso.choice((1, 2, 2, 3)))
    for x in np.arange(-110, 130, 6.6):
        for z in (-33, -30):
            pila(x, z, 0, caso.choice((1, 2, 3)))
    for x in np.arange(-120, 140, 2.8):
        for z in np.arange(14, 100, 6.8):
            if caso.random() < 0.72 and not (-48 < x < 48 and z < 30):
                pila(x, z, math.pi / 2, caso.choice((1, 1, 2, 2, 3)))
    for c, L in pile.items():
        for k, (x, z, g, h) in enumerate(L):
            o = bpy.data.objects.new(f'container_{c}_{k + 1:03d}', forme[c])
            o.location, o.rotation_euler = (x, -z, -0.07 + h * 2.6), (0, 0, g)
            PAESE.objects.link(o)
    # gru da banchina
    g = Pezzo()
    for sx in (-6, 6):
        for sy in (-5, 5):
            g.scatola((sx, sy, 9), (0.9, 0.9, 18), M['arancio'], smusso=0.05)
            g.scatola((sx, sy, 0.4), (2.4, 1.2, 0.8), M['scuro'], smusso=0.1)
        g.scatola((sx, 0, 7), (0.7, 10, 0.8), M['arancio'])
        g.scatola((sx, 0, 17.8), (0.8, 11, 1), M['arancio'])
        g.tubo([(sx, -5, 7), (sx, 5, 17.5)], 0.2, M['arancio'], 6)
    g.scatola((0, -9, 19), (3, 46, 1.6), M['arancio'], smusso=0.05)
    g.scatola((0, 3, 21), (5, 7, 3), M['bianco'], smusso=0.1)
    g.scatola((0, -16, 17.2), (2.4, 2.6, 2.2), M['vetro'], smusso=0.1)
    g.scatola((0, 0, 24), (0.9, 0.9, 11), M['arancio'])
    for y in (-30, 13):
        g.tubo([(0, 0, 29), (0, y, 19.8)], 0.12, M['metallo'], 5)
    for x in (-0.8, 0.8):
        g.tubo([(x, -21, 18.2), (x, -21, 10)], 0.05, M['nero'], 4)
    g.scatola((0, -21, 9.6), (6.2, 2.4, 0.5), M['oro'])
    me = g.mesh('gru', liscio=0)
    for k, x in enumerate((-70, 10)):
        o = bpy.data.objects.new(f'gru_{k + 1}', me)
        o.location = (x, -(z1 - 7.5), 0)
        PAESE.objects.link(o)
        OCCUPATI.append((x, z1 - 7.5, 8))
    # nave portacontainer ormeggiata
    s = Pezzo()
    sez = []
    for u in np.linspace(0, 1, 13):
        w = 9.5 * min(1, 0.55 + u * 3) * (1 - max(0, (u - 0.72) / 0.28) ** 2.2 * 0.97)
        x = -62 + 124 * u
        sez.append([Vector((x, a * w, h)) for a, h in ((0.75, -3), (1, 0.5), (1, 6 + 2.5 * max(0, u - 0.75) * 4), (-1, 6 + 2.5 * max(0, u - 0.75) * 4),
                                                       (-1, 0.5), (-0.75, -3))])
    s.pelle(sez, materiale('scafo', '#8f2f2b', 0.6))
    s.scatola((-46, 0, 13), (11, 15, 14), M['bianco'], smusso=0.2)
    for h in range(4):
        s.scatola((-46, 0, 9 + h * 3), (11.2, 14, 1), M['vetro'])
    s.tornio([(20, 2), (26, 1.7)], M['arancio'], (-48, 0, 0), 'z', 14)
    for i in range(12):
        for j in range(5):
            for h in range(caso.choice((2, 3, 4))):
                s.scatola((-34 + i * 6.3, -6 + j * 3, 7.6 + h * 2.6), (6, 2.6, 2.5), M[caso.choice(colori)])
    o = s.oggetto('nave', PAESE, liscio=30)
    o.location = (5, -(z1 + 14), 0)
    scritta('nave_nome', 'BIRZEBUGIA', M['bianco'], PAESE, (44, 9.2, 4.2), (math.pi / 2, 0, math.pi), 1.8, None, o)
    # faro sul molo
    f = Pezzo()
    f.tornio([(-3, 6), (0.6, 5)], M['cemento'], asse='z', lati=10)
    for k in range(6):
        f.tornio([(0.6 + k * 2.6, 2.3 - k * 0.2), (3.2 + k * 2.6, 2.1 - k * 0.2)], M['rosso' if k % 2 else 'bianco'], asse='z', lati=14)
    f.tornio([(16.2, 1.9), (16.5, 1.9)], M['scuro'], asse='z', lati=14)
    f.tornio([(16.5, 0.9), (18.3, 0.9)], M['faro'], asse='z', lati=12)
    f.tornio([(18.3, 1.3), (19.5, 0.1)], M['rosso'], asse='z', lati=14)
    f.oggetto('faro', PAESE).location = (x1 + 34, -(z1 - 40), 0)


def paese_notte(area):
    monti(230, 22).oggetto('prato_lontano', PAESE, liscio=0)
    # ruota panoramica, dentro il curvone
    M['neon_rosa'] = materiale('neon_rosa', '#ff4fa0', 0.4, luce=3)
    M['neon_ciano'] = materiale('neon_ciano', '#38e1ff', 0.4, luce=3)
    M['neon_verde'] = materiale('neon_verde', '#7dff6a', 0.4, luce=2.5)
    x, z = 86, 43
    H, R = 14.5, 12.5
    base = Pezzo()
    for s in (1, -1):
        for d in (-6, 6):
            base.tubo([(d, s * 2.2, -0.07), (0, s * 1.3, H)], 0.28, M['bianco'], 8)
    base.tubo([(0, -1.7, H), (0, 1.7, H)], 0.45, M['metallo'], 12)
    base.scatola((0, 0, 0.15), (15, 6, 0.4), M['viola'], smusso=0.08)
    b = base.oggetto('ruota_base', PAESE)
    giro = Pezzo()  # gira attorno al mozzo (y locale)
    N = 16
    for s in (1, -1):
        for r, mt in ((R, 'neon_rosa'), (R * 0.55, 'neon_ciano')):
            giro.tubo([(r * math.cos(2 * math.pi * k / 48), s * 1.0, r * math.sin(2 * math.pi * k / 48)) for k in range(48)], 0.09,
                      M[mt], 5, chiuso=True)
        for k in range(N):
            a = 2 * math.pi * k / N
            giro.tubo([(0, s * 1.0, 0), (R * math.cos(a), s * 1.0, R * math.sin(a))], 0.05, M['bianco' if k % 2 else 'oro'], 4)
    for k in range(N):
        a = 2 * math.pi * k / N
        giro.tubo([(R * math.cos(a), -1, R * math.sin(a)), (R * math.cos(a), 1, R * math.sin(a))], 0.06, M['metallo'], 5)
    g = giro.oggetto('ruota_giro', PAESE, liscio=30)
    g.location = (0, 0, H)
    g.parent = b
    cab = Pezzo()
    cab.scatola((0, 0, -1.25), (1.5, 1.3, 0.75), M['bianco'], smusso=0.12)
    cab.tornio([(-0.45, 0.95), (-0.05, 0.1)], M['oro'], asse='z', lati=8)
    for a in (-0.6, 0.6):
        cab.tubo([(a, 0, -0.9), (a, 0, -0.4)], 0.04, M['metallo'], 4)
    me = cab.mesh('cabina', liscio=0)
    for k in range(N):
        a = 2 * math.pi * k / N
        o = bpy.data.objects.new(f'ruota_cabina_{k + 1:02d}', me)
        o.location, o.parent = (R * math.cos(a), 0, H + R * math.sin(a)), b
        PAESE.objects.link(o)
    b.location, b.rotation_euler = (x, -z, 0), (0, 0, math.radians(35))
    OCCUPATI.append((x, z, 8))
    # tendoni a spicchi e giostra dei seggiolini
    def tendone(ca, cb):
        p = Pezzo()
        L = 12
        prof = [(0, 4.0), (2.6, 4.0), (2.9, 4.4), (4.4, 2.2), (6.6, 0.12)]
        for c, mt in ((0, ca), (1, cb)):
            V, F = [], []
            for h, r in prof:
                V += [(r * math.cos(2 * math.pi * k / L), r * math.sin(2 * math.pi * k / L), h) for k in range(L)]
            for i in range(len(prof) - 1):
                F += [[i * L + k, i * L + (k + 1) % L, (i + 1) * L + (k + 1) % L, (i + 1) * L + k] for k in range(L) if k % 2 == c]
            p.aggiungi(V, F, M[mt])
        for k in range(24):
            a = 2 * math.pi * k / 24
            p.sfera((4.42 * math.cos(a), 4.42 * math.sin(a), 2.85), (0.11,) * 3, M['faro'], 1)
        p.tubo([(0, 0, 6.5), (0, 0, 7.8)], 0.05, M['metallo'], 5)
        p.scatola((0.45, 0, 7.5), (0.9, 0.03, 0.5), M['oro'])
        p.scatola((0, -3.95, 1.1), (1.7, 0.3, 2.2), M['vetro'])
        return p.mesh(f'tendone_{ca}', liscio=0)
    tende = [tendone('rosso', 'bianco'), tendone('viola', 'oro'), tendone('blu', 'bianco')]
    st = Pezzo()
    st.tornio([(0, 2.2), (0.5, 2.2), (0.5, 0.8), (7.5, 0.6), (7.6, 4.2), (8.6, 4.4), (9.6, 0.2)], M['viola'], asse='z', lati=16)
    st.tornio([(7.75, 4.34), (8.0, 4.4)], M['neon_ciano'], asse='z', lati=16, chiuso=False)
    st.tornio([(3, 0.78), (3.4, 0.77)], M['neon_rosa'], asse='z', lati=16, chiuso=False)
    for k in range(14):
        a = 2 * math.pi * k / 14
        d = Vector((math.cos(a), math.sin(a), 0))
        st.tubo([d * 3.9 + Vector((0, 0, 7.6)), d * 6.4 + Vector((0, 0, 3.4))], 0.025, M['metallo'], 4)
        st.scatola(d * 6.45 + Vector((0, 0, 3.2)), (0.5, 0.5, 0.45), M[['rosso', 'oro', 'blu'][k % 3]], Matrix.Rotation(a, 3, 'Z'))
    # montagne russe sullo sfondo
    mr = Pezzo()
    G = [(-70 + 150 * (0.5 + 0.5 * math.cos(a)) * 1.0, -44 - 9 * math.sin(a), 8 + 6.5 * math.sin(3 * a + 0.6) + 2 * math.cos(a))
         for a in np.linspace(0, 2 * math.pi, 100, endpoint=False)]
    for d in (-0.5, 0.5):
        mr.tubo([(a, -b + d, h) for a, b, h in G], 0.1, M['neon_rosa'], 5, chiuso=True)
    for a, b_, h in G[::4]:
        mr.tubo([(a - 0.8, -b_, -0.07), (a, -b_, h - 0.15)], 0.11, M['bianco'], 5)
        mr.tubo([(a + 0.8, -b_, -0.07), (a, -b_, h - 0.15)], 0.11, M['bianco'], 5)
    mr.oggetto('montagne_russe', PAESE, liscio=40)
    occupa_riga(-72, 82, -35, 3)
    occupa_riga(-72, 82, -53, 3)
    seg = st.mesh('seggiolini', liscio=30)
    ripeti('seggiolini', seg, [(x, z, 0, 1) for x, z in ((-58, 34), (134, 8), (-2, 84)) if libero(x, z, 4.6)])
    L = {0: [], 1: [], 2: []}
    for x, z in ((-70, 26), (-46, 30), (-78, 82), (-40, 84), (4, 62), (40, 100), (52, 104), (64, 100), (-118, 30), (-126, 52), (-126, 80),
                 (124, 84), (112, 96), (138, 40), (136, 62), (-46, 116), (-60, 122), (96, 108), (4, 96), (-6, 40), (80, 22)):
        if libero(x, z, 4.6):
            L[len(sum(L.values(), [])) % 3].append((x, z, caso.uniform(0, 6), 1))
    for k, q in L.items():
        ripeti(f'tendone_{k + 1}', tende[k], q)
    # bancarelle e fili di lampadine
    for i, col in enumerate(('rosso', 'blu', 'oro', 'verde')):
        ripeti(f'bancarella_{col}', gazebo(col), [(x, z, caso.uniform(0, 6), 1) for x, z in
                                                   ((caso.uniform(-125, 145), caso.uniform(-28, 128)) for _ in range(40)) if libero(x, z, 2.4)][:8])
    f, L1 = Pezzo(), BARRIERE[1]
    passo = 26
    pali = [k for k in range(0, len(L1) - passo // 2, passo)]
    def palo(k):
        t = L1[(k + 2) % len(L1)] - L1[k - 2]
        t = t / np.linalg.norm(t)
        return L1[k] + np.array((t[1], -t[0])) * 0.7
    for a, b_ in zip(pali, pali[1:] + pali[:1]):
        p0, p1 = B(palo(a), 4.4), B(palo(b_), 4.4)
        f.tubo([p0 - Vector((0, 0, 4.47)), p0], 0.05, M['scuro'], 5)
        curva = [p0.lerp(p1, u) - Vector((0, 0, 3.2 * u * (1 - u))) for u in np.linspace(0, 1, 9)]
        f.tubo(curva, 0.015, M['nero'], 3)
        for q, c in enumerate(curva[1:-1]):
            f.sfera(c - Vector((0, 0, 0.12)), (0.13,) * 3, M[['oro', 'neon_rosa', 'neon_ciano', 'neon_verde'][q % 4]], 1)
    f.oggetto('lampadine', PAESE, liscio=0)
    alberi(70, area, {'quercia_a': quercia('foglie_1'), 'quercia_b': quercia('foglie_2')})


# ---------------------------------------------------------------- tutto insieme
BARRIERE = {1: pista.barriera(1), -1: pista.barriera(-1)}
DIST = distanze_barriera()
asfalto()
AREA_TERRA = terreno()
vie_di_fuga()
cordoli()
barriere()
partenza()
tribuna(-42, -16, -14.2)
tribuna(-12, 12, -14.2, 7)
tribuna(16, 42, -14.2)
palazzina_box(-28, 20, 13.2)
cartelloni()
x0, x1, z0, z1 = AREA_TERRA
area = (x0 + 3, x1 - 3, z0 + 3, z1 - 3)
xs, zs = (P[:, 0].min() - 9, P[:, 0].max() + 9), (P[:, 1].min() - 12, P[:, 1].max() + 9)
torri_faro([(x, z) for x in (xs[0], (xs[0] + xs[1]) / 2 - 60, (xs[0] + xs[1]) / 2 + 60, xs[1]) for z in zs])
{'giorno': paese_giorno, 'tramonto': paese_tramonto, 'notte': paese_notte}[TEMA](area)

# kart in griglia per le misure
PROVA = raccolta('Prova')
with bpy.data.libraries.load(os.path.join(QUI, 'kart.blend')) as (da, a):
    a.collections = ['Kart', 'Pilota di prova']
for k in range(8):
    i = (n - round((6 + 4 * k) / kart_tracciato.PASSO)) % n
    for c in a.collections:
        o = bpy.data.objects.new(f'{c.name}_{k + 1}', None)
        o.instance_type, o.instance_collection = 'COLLECTION', c
        o.location = B(P[i] + S[i] * (-1 if k % 2 else 1) * W / 4)
        o.rotation_euler = (0, 0, girato(T[i]) + math.pi)
        o.empty_display_size = 0.3
        PROVA.objects.link(o)

luci = {
    'giorno': dict(sole='#fff1dc', forza=3.6, cielo='#9cc7ea', cielo_forza=0.9, inclina=(42, 0, 40)),
    'tramonto': dict(sole='#ffcf9a', forza=3.3, cielo='#c3b4c9', cielo_forza=0.85, inclina=(62, 0, 75)),
    'notte': dict(sole='#aab6ff', forza=1.6, cielo='#2b2a63', cielo_forza=1.9, inclina=(40, 0, -30))
}[TEMA]
luce_e_camera((-120, -230, 150), (5, -50, 0), 36, **luci)
for m_ in list(bpy.data.materials):
    if not m_.users:
        bpy.data.materials.remove(m_)

# conto per il telefono: triangoli e disegni se si uniscono i pezzi fermi con lo stesso materiale
tri, mats, ogg = 0, set(), 0
for c in (PISTA, IMPIANTO, PAESE):
    for o in c.objects:
        if o.type == 'MESH':
            ogg += 1
            tri += sum(len(p.vertices) - 2 for p in o.data.polygons)
            mats |= {x.name for x in o.data.materials}
asf = bpy.data.objects['asfalto'].data
print(f'{pista.nome}: {pista.lunghezza:.0f} m, {ogg} oggetti, {tri} triangoli, {len(mats)} materiali, '
      f'asfalto verso l\'alto {min(p.normal.z for p in asf.polygons):.2f}')
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(QUI, f'kart-{QUALE}.blend'), compress=True)
