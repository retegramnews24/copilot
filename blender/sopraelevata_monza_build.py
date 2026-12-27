# Oggetti tipici delle piste (docs/oggetti-piste.md): la curva sopraelevata di Monza, a pezzi ripetibili.
#   blender -b --factory-startup --python blender/sopraelevata_monza_build.py
# Scrive blender/sopraelevata-monza.blend. Un pezzo copre 4,5 gradi di curva; davanti (interno curva) verso -Y, terra a
# z = 0, metri, origine in mezzo al bordo interno; il centro della curva è a (0, -R, 0). Curva intera di 180 gradi:
# 4 pezzi di attacco, 32 pezzi pieni, 4 pezzi di attacco specchiati.
import math
import os
import random
import sys

import bpy
from mathutils import Matrix, Vector, noise

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
from kart_attrezzi import Pezzo, luce_e_camera, materiale, pulisci, raccolta, srgb  # noqa: E402

R = 308.0  # bordo interno: è la curva che c'è già nel gioco (313 m a 5 m dal bordo)
PASSO = math.radians(4.5)
L = R * PASSO  # lunghezza di un pezzo sul bordo interno
LARGA, PENDENZA, CURVO = 12.5, math.tan(math.radians(38.69)), 1.25  # sempre più ripida, fino a 38,69 gradi sul ciglio
CAMPATE = 5
BORDI = (0.0, 3.2, 6.4, 9.5, LARGA)  # giunti lungo la pista
ATTACCHI = 4

pulisci()
CURVA = raccolta('Sopraelevata di Monza')
CEMENTO = materiale('sopra_cemento', '#b4b0a4', 0.92, vertici=True)
GIUNTO = materiale('sopra_giunti', '#4d4a42', 0.95)
CREPA = materiale('sopra_crepe', '#3f3c35', 0.95)
TOPPA = materiale('sopra_toppe', '#bdb6a4', 0.9)
ARANCIO = materiale('sopra_riga', '#dd9a3c', 0.8)
SOTTO = materiale('sopra_struttura', '#97958c', 0.95)
FERRO = materiale('sopra_guardrail', '#7f8385', 0.5, 0.6)
RUGGINE = materiale('sopra_paletti', '#5b4437', 0.8, 0.3)
FOGLIE = [materiale(f'sopra_foglie_{k}', c, 0.95) for k, c in enumerate(('#8a5a2b', '#6e4a28', '#a9783a'))]
ERBA = materiale('sopra_erba', '#5f7d36', 0.95)


def quota(d):
    return LARGA * PENDENZA / (CURVO + 1) * (max(d, 0) / LARGA) ** (CURVO + 1)


def liscia(t):
    t = min(max(t, 0), 1)
    return t * t * (3 - 2 * t)


def pezzo(nome, banco, seme, madre):
    # banco(u): quanto è rialzata la pista lungo il pezzo, u da 0 a 1
    caso = random.Random(seme)

    def S(s, d, su=0.0):  # punto della pista: s lungo il bordo interno, d verso il ciglio, su sopra il cemento
        a, b = s / R, banco(s / L + 0.5)
        pend = PENDENZA * (max(d, 0) / LARGA) ** CURVO * b
        n = Vector((0, -pend, 1)).normalized() * su
        r = R + d + n.y
        return Vector((r * math.sin(a), r * math.cos(a) - R, quota(d) * b + n.z))

    def tinta(s, d, base):
        # le macchie si ripetono da un pezzo all'altro: il rumore gira su un cerchio lungo quanto il pezzo
        g, k = 2 * math.pi * s / L, L / (2 * math.pi)
        q = Vector((math.cos(g) * k, math.sin(g) * k, d))
        c = Vector(srgb('#a39c8b')) * base
        c *= 1 + 0.42 * noise.noise(q * 0.28) + 0.38 * noise.noise(q * 1.1) + 0.2 * noise.noise(q * 3.1)
        muschio = liscia(noise.noise(q * 0.33 + Vector((9, 3, 5))) * 1.5 + 0.18) * math.exp(-((d - 4.2) / 3.6) ** 2)
        c = c.lerp(Vector(srgb('#7f8250')) * base, 0.75 * muschio)
        colata = liscia(noise.noise(Vector((q.x * 1.4, q.y * 1.4, d * 0.1))) * 1.6 + 0.1) * liscia((d - 7.5) / 5)
        c = c.lerp(Vector(srgb('#5c584e')), 0.62 * colata + 0.35 * liscia((d - 10.8) / 1.2))
        c = c.lerp(Vector(srgb('#77705f')), 0.45 * liscia(1 - d / 0.8))
        return tuple(max(x, 0.01) for x in c)

    # A. lastroni: ognuno ha la sua tinta e un filo di vuoto attorno
    p, colori = Pezzo(), []
    lato = L / CAMPATE
    for i in range(CAMPATE):
        for j in range(len(BORDI) - 1):
            s0, s1 = -L / 2 + i * lato + 0.015, -L / 2 + (i + 1) * lato - 0.015
            d0, d1 = BORDI[j] + (0.015 if j else 0), BORDI[j + 1] - (0.015 if j < len(BORDI) - 2 else 0)
            base, ns, nd = caso.uniform(0.8, 1.1), 11, 8
            V = []
            for a in range(ns + 1):
                for b in range(nd + 1):
                    s, d = s0 + (s1 - s0) * a / ns, d0 + (d1 - d0) * b / nd
                    V.append(S(s, d))
                    colori.append(tinta(s, d, base))
            p.aggiungi(V, [[a * (nd + 1) + b, (a + 1) * (nd + 1) + b, (a + 1) * (nd + 1) + b + 1, a * (nd + 1) + b + 1]
                           for a in range(ns) for b in range(nd)], CEMENTO)
    lastre = p.oggetto(nome + '_pista', madre, liscio=30, colori=colori)

    # B. sotto i lastroni la soletta (scura nei giunti), cordolo in cima, testate
    p = Pezzo()
    ns, D = CAMPATE * 3, [LARGA * k / 14 for k in range(15)]
    for su, giro in ((-0.012, 1), (-0.24, -1)):
        V = [S(-L / 2 + L * a / ns, d, su) for a in range(ns + 1) for d in D]
        m = len(D)
        F = [[a * m + b, (a + 1) * m + b, (a + 1) * m + b + 1, a * m + b + 1][::giro] for a in range(ns) for b in range(m - 1)]
        p.aggiungi(V, F, GIUNTO if giro == 1 else SOTTO)
    for d, giro in ((0.0, 1), (LARGA, -1)):
        V = [q for a in range(ns + 1) for q in (S(-L / 2 + L * a / ns, d, -0.24), S(-L / 2 + L * a / ns, d, 0.0))]
        if not giro == -1:
            V = [q - Vector((0, 0, 0.3)) if k % 2 == 0 else q for k, q in enumerate(V)]
        p.aggiungi(V, [[a * 2, a * 2 + 2, a * 2 + 3, a * 2 + 1][::giro] for a in range(ns)], SOTTO)
    for a in range(ns):  # cordolo sul ciglio
        q = []
        for s in (-L / 2 + L * a / ns, -L / 2 + L * (a + 1) / ns):
            q += [S(s, LARGA - 0.02, 0), S(s, LARGA - 0.02, 0.1), S(s, LARGA + 0.3, 0.1), S(s, LARGA + 0.3, -0.34)]
        p.aggiungi(q, [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6]], SOTTO)

    # C. retro: travi inclinate, pilastri e correnti (al centro delle campate, così i pezzi si accostano senza doppioni)
    def trave(q0, q1, mezza, alta):
        t = (q1 - q0).normalized()
        o = Vector((t.y, -t.x, 0)).normalized() if abs(t.z) < 0.99 else Vector((1, 0, 0))
        g = t.cross(o)
        g = g if g.z < 0 else -g
        V = [c + o * x + g * z for c in (q0, q1) for x, z in ((-mezza, 0), (mezza, 0), (mezza, alta), (-mezza, alta))]
        p.aggiungi(V, [[0, 1, 2, 3], [7, 6, 5, 4]] + [[k, (k + 1) % 4 + 4 - 4, (k + 1) % 4 + 4, k + 4] for k in range(4)], SOTTO)

    FILE = (6.6, 9.4, 12.2)
    for i in range(CAMPATE):
        s = -L / 2 + (i + 0.5) * lato
        a = s / R
        rot = Matrix.Rotation(-a, 3, 'Z')
        nodi = [d for d in (4.0, 5.3) + FILE + (12.6,) if S(s, d, -0.24).z > 0.35]
        for d0, d1 in zip(nodi, nodi[1:]):
            trave(S(s, d0, -0.22), S(s, d1, -0.22), 0.17, 0.5)
        for d in FILE:
            cima = S(s, d, -0.5)
            if cima.z < 0.5:
                continue
            p.scatola((cima.x, cima.y, cima.z / 2 - 0.1), (0.34, 0.4, cima.z + 0.2), SOTTO, rot)
            p.scatola((cima.x, cima.y, 0.1), (0.9, 0.95, 0.24), SOTTO, rot)
    for d in FILE:
        for a in range(CAMPATE * 2):
            q0, q1 = (S(-L / 2 + L * (a + k) / (CAMPATE * 2), d, -0.26) for k in (0, 1))
            if min(q0.z, q1.z) > 0.75:
                q0.z, q1.z = q0.z - 0.1, q1.z - 0.1
                trave(q0, q1, 0.13, 0.3)
    p.oggetto(nome + '_struttura', madre, liscio=30)

    # D. segni: riga arancione consumata, crepe, toppe, ciuffi d'erba
    p = Pezzo()

    def nastro(punti, largo, mat, su):
        # punti (s, d); stretto alle punte se largo è una funzione
        V = []
        for k, (s, d) in enumerate(punti):
            a, b = punti[max(k - 1, 0)], punti[min(k + 1, len(punti) - 1)]
            t = Vector((b[0] - a[0], b[1] - a[1])).normalized()
            w = (largo(k / (len(punti) - 1)) if callable(largo) else largo) / 2
            V += [S(s - t.y * w, d + t.x * w, su), S(s + t.y * w, d - t.x * w, su)]
        p.aggiungi(V, [[k * 2, k * 2 + 1, k * 2 + 3, k * 2 + 2] for k in range(len(punti) - 1)], mat)

    RIGA = 4.3
    s = -L / 2
    while s < L / 2 - 0.01:  # intera ai bordi del pezzo, con qualche mancanza in mezzo
        fine = min(s + caso.uniform(1.2, 4.5), L / 2)
        if L / 2 - fine < 1.0:
            fine = L / 2
        nastro([(s + (fine - s) * k / 6, RIGA) for k in range(7)], 0.17, ARANCIO, 0.012)
        s = fine + (caso.uniform(0.04, 0.22) if fine < L / 2 else 0)

    def crepa(s, d, verso, passi, largo):
        q = [(s, d)]
        dritto = verso
        for _ in range(passi):  # a zig zag, ma sempre verso la stessa parte
            verso = dritto + caso.uniform(-0.7, 0.7)
            dritto += caso.uniform(-0.09, 0.09)
            s, d = s + math.cos(verso) * 0.27, d + math.sin(verso) * 0.27
            if not (0.15 < d < LARGA - 0.3 and abs(s) < L / 2 - 0.2):
                break
            q.append((s, d))
            if caso.random() < 0.07 and passi > 10:
                crepa(s, d, verso + caso.choice((-1, 1)) * 0.9, passi // 3, largo * 0.7)
        if len(q) > 3:
            nastro(q, lambda u: largo * (0.35 + math.sin(u * math.pi) * 0.8), CREPA, 0.008)

    for _ in range(15):
        crepa(caso.uniform(-L / 2 + 1, L / 2 - 1), caso.uniform(0.3, 8.5), caso.choice((0, math.pi, math.pi / 2)) +
              caso.uniform(-0.4, 0.4), caso.randint(9, 32), caso.uniform(0.025, 0.05))
    for i in range(1, CAMPATE):  # rappezzi chiari sui giunti
        s = -L / 2 + i * lato
        if caso.random() < 0.55:
            d0 = caso.uniform(0.2, 5)
            d1 = min(d0 + caso.uniform(2.5, 7), LARGA - 0.2)
            nastro([(s, d0 + (d1 - d0) * k / 8) for k in range(9)], caso.uniform(0.12, 0.26), TOPPA, 0.01)
    for _ in range(2):
        s, d, w = caso.uniform(-9, 9), caso.uniform(1.5, 8), caso.uniform(0.5, 1.1)
        nastro([(s + k * 0.45, d) for k in range(caso.randint(3, 6))], w, TOPPA, 0.007)

    def ciuffo(s, d, h):
        c = S(s, d)
        for _ in range(6):
            a, e = caso.uniform(0, 6.28), caso.uniform(0.5, 1) * h
            u = Vector((math.cos(a), math.sin(a), 0))
            v = Vector((-u.y, u.x, 0)) * h * 0.14
            p.aggiungi([c - v, c + v, c + u * e * 0.5 + Vector((0, 0, e))], [[0, 1, 2]], ERBA)

    for _ in range(330):  # foglie secche: tante al piede, poche sulla pista
        s, d = caso.uniform(-L / 2 + 0.1, L / 2 - 0.1), min(caso.expovariate(1.9), 9)
        a, g = caso.uniform(0, 6.28), caso.uniform(0.04, 0.075)
        q = [S(s + math.cos(a + k * math.pi / 2) * g * (1 if k % 2 else 0.6), d + math.sin(a + k * math.pi / 2)
               * g * (1 if k % 2 else 0.6), 0.016 + caso.uniform(0, 0.03)) for k in range(4)]
        p.aggiungi(q, [[0, 1, 2, 3]], caso.choice(FOGLIE))
    for _ in range(26):
        ciuffo(caso.uniform(-L / 2 + 0.2, L / 2 - 0.2), caso.uniform(-0.12, 0.1), caso.uniform(0.14, 0.34))
    for _ in range(12):
        i = caso.randint(1, CAMPATE - 1)
        ciuffo(-L / 2 + i * lato, caso.uniform(0.3, 6), caso.uniform(0.07, 0.16))
    for _ in range(9):
        ciuffo(caso.uniform(-L / 2 + 0.2, L / 2 - 0.2), caso.choice(BORDI[1:3]), caso.uniform(0.07, 0.15))
    p.oggetto(nome + '_segni', madre, liscio=0)

    # E. guardrail sul ciglio: lama a onda su paletti corti, pendenti verso la pista
    p = Pezzo()
    ONDA = [(0.0, 0.0), (0.03, 0.03), (0.09, 0.075), (0.15, 0.075), (0.2, 0.01), (0.25, 0.01), (0.3, 0.075), (0.36, 0.075),
            (0.42, 0.03), (0.45, 0.0)]
    nl = CAMPATE * 4

    def appeso(s, h, avanti):  # h sopra il cordolo, avanti verso la pista
        b = banco(s / L + 0.5)
        a = math.radians(24) * b
        r = R + LARGA + 0.14 - math.sin(a) * h - math.cos(a) * avanti
        return Vector((r * math.sin(s / R), r * math.cos(s / R) - R,
                       S(s, LARGA, 0.1).z + math.cos(a) * h - math.sin(a) * avanti))

    for dietro in (0.0, -0.012):
        V = [appeso(-L / 2 + L * a / nl, 0.3 + h, 0.1 + av + dietro) for a in range(nl + 1) for h, av in ONDA]
        m = len(ONDA)
        p.aggiungi(V, [[a * m + b, (a + 1) * m + b, (a + 1) * m + b + 1, a * m + b + 1][::(1 if dietro == 0 else -1)]
                       for a in range(nl) for b in range(m - 1)], FERRO)
    for i in range(CAMPATE * 2):
        s = -L / 2 + (i + 0.5) * L / (CAMPATE * 2)
        V = [appeso(s + x, h, y) for h in (-0.1, 0.7) for x, y in ((-0.07, -0.09), (0.07, -0.09), (0.07, 0.07), (-0.07, 0.07))]
        p.aggiungi(V, [[3, 2, 1, 0], [4, 5, 6, 7]] + [[k, (k + 1) % 4, (k + 1) % 4 + 4, k + 4] for k in range(4)], RUGGINE)
        for h in (0.42, 0.63):
            c = [appeso(s + math.cos(g) * 0.028, h + math.sin(g) * 0.028, 0.187) for g in [k * math.pi / 3 for k in range(6)]]
            p.aggiungi(c, [list(range(6))], RUGGINE)
    p.oggetto(nome + '_guardrail', madre, liscio=50)
    return lastre


def gira(k):  # dal pezzo centrale al pezzo k della curva
    c = Matrix.Translation((0, -R, 0))
    return c @ Matrix.Rotation(-k * PASSO, 4, 'Z') @ c.inverted()


PIENI = 180 / 4.5 - 2 * ATTACCHI
assert PIENI == int(PIENI)
TIPI = {}
for v, seme in enumerate((3, 8)):  # due pezzi pieni diversi, da alternare: la ripetizione si nota meno
    n = f'pieno_{"ab"[v]}'
    TIPI[n] = raccolta(n, CURVA)
    pezzo(n, lambda u: 1.0, seme, TIPI[n])
for k in range(ATTACCHI):  # attacco 1 parte in piano, il 4 arriva alla pendenza piena
    n = f'attacco_{k + 1}'
    TIPI[n] = raccolta(n, CURVA)
    pezzo(n, lambda u, k=k: liscia((k + u) / ATTACCHI), 20 + k, TIPI[n])

# ---------------------------------------------------------------- controlli: i pezzi combaciano
def bordo(n, segno, parte):
    o = bpy.data.objects[f'{n}_{parte}']
    qui = []
    for v in o.data.vertices:
        a = math.atan2(v.co.x, v.co.y + R)
        if abs(a - segno * PASSO / 2) < (0.02 if parte == 'pista' else 1e-4) / R:
            qui.append(gira(-segno / 2) @ v.co)
    return qui


fila = ['attacco_1', 'attacco_2', 'attacco_3', 'attacco_4', 'pieno_a', 'pieno_b', 'pieno_a']
for parte in ('pista', 'guardrail'):
    for a, b in zip(fila, fila[1:]):
        P, Q = bordo(a, 1, parte), bordo(b, -1, parte)
        assert len(P) == len(Q) > 9, (parte, a, b, len(P), len(Q))
        assert max(min((x - y).length for y in Q) for x in P) < 0.04, f'{parte}: {a} e {b} non combaciano'
cima = max(v.co.z for v in bpy.data.objects['pieno_a_pista'].data.vertices)
assert abs(math.degrees(math.atan(PENDENZA)) - 38.69) < 0.01
tri = {}
for n, c in TIPI.items():
    for o in c.objects:
        o.data.calc_loop_triangles()
        tri[n] = tri.get(n, 0) + len(o.data.loop_triangles)
print('triangoli per pezzo', tri, 'ciglio a', round(cima, 2), 'm, pezzo lungo', round(L, 2))

# ---------------------------------------------------------------- vista: la curva intera montata, prato, alberi, persone
luce_e_camera((-21, -2.2, 1.7), (2, 6.2, 2.5), 24, cielo='#9cc4e6', forza=3.3, inclina=(52, 0, -28))
vista = bpy.data.collections['Vista']
montata = raccolta('Curva montata', vista)
CENTRO = 20  # il pezzo pieno_a sta qui; gli altri sono copie della stessa mesh
for k in range(40):
    if k < ATTACCHI:
        n, sp = f'attacco_{k + 1}', 1
    elif k >= 40 - ATTACCHI:
        n, sp = f'attacco_{40 - k}', -1
    else:
        n, sp = f'pieno_{"ab"[k % 2]}', 1
    if k == CENTRO:
        assert n == 'pieno_a'
        continue
    for o in TIPI[n].objects:
        q = bpy.data.objects.new(f'{k:02d}_{o.name}', o.data)
        q.matrix_world = gira(k - CENTRO) @ Matrix.Diagonal((sp, 1, 1, 1))
        montata.objects.link(q)
for n in list(TIPI)[1:]:  # i pezzi da soli stanno in fila davanti, per guardarli uno per uno
    i = list(TIPI).index(n)
    for o in TIPI[n].objects:
        o.location = ((i - 3) * 32, -90, 0)

caso = random.Random(11)
V, F, C, n = [], [], [], 90
for i in range(n + 1):  # prato: più verde vicino al bordo, foglie secche al piede
    for j in range(n + 1):
        x, y = -420 + 840 * i / n, -480 + 620 * j / n
        V.append((x, y, -0.05))
        t = noise.noise(Vector((x, y, 0)) * 0.03)
        C.append(tuple(Vector(srgb('#66803f')).lerp(Vector(srgb('#8a8f52')), 0.5 + 0.5 * t)))
prato = Pezzo().aggiungi(V, [[i * (n + 1) + j, (i + 1) * (n + 1) + j, (i + 1) * (n + 1) + j + 1, i * (n + 1) + j + 1]
                             for i in range(n) for j in range(n)], materiale('prato', '#6f8f4e', 0.95, vertici=True))
prato.oggetto('prato', vista, colori=C)
chiome = [materiale(f'chioma_{k}', c, 0.95) for k, c in enumerate(('#4e6b34', '#5e7a38', '#7a7a35', '#8c6a30'))]
tronco = materiale('tronco', '#5a4a3a', 0.95)
modelli = []
for k, m in enumerate(chiome):
    t = Pezzo()
    t.tubo([(0, 0, 0), (0.15, 0, 4), (0, 0.1, 8)], 0.2, tronco, 6)
    for _ in range(26):
        r = caso.uniform(0.9, 1.7)
        t.sfera((caso.gauss(0, 1.5), caso.gauss(0, 1.5), caso.uniform(4, 13)), (r, r, r * 0.9), m, 2)
    me = t.mesh(f'albero_{k}')
    for v in me.vertices:
        if v.co.z > 3 and v.co.xy.length > 0.5:
            v.co += noise.noise_vector(v.co * 1.9) * 0.9
    modelli.append(me)
for k in range(760):
    a = caso.uniform(-math.pi / 2, math.pi / 2)
    fuori = caso.random() < 0.72
    r = R + (caso.uniform(23, 62) if fuori else -caso.uniform(26, 75))
    if not fuori and abs(a) < 0.2:
        continue
    o = bpy.data.objects.new('albero', caso.choice(modelli))
    o.location = (r * math.sin(a), r * math.cos(a) - R, 0)
    o.rotation_euler.z, o.scale = caso.uniform(0, 6), [caso.uniform(0.75, 1.25)] * 3
    vista.objects.link(o)
stoffa = materiale('persona', '#2d4d7c', 0.8)
b, d = -9.0, 9.0
for nome, x, y, z in (('persona_1m75', b, -0.7, 0), ('persona_in_salita', 2.0, d + 0.0, quota(d))):
    u = Pezzo()
    for l in (-1, 1):
        u.tubo([(x + l * 0.11, y, z), (x + l * 0.09, y, z + 0.92)], 0.085, stoffa)
        u.tubo([(x + l * 0.23, y, z + 1.44), (x + l * 0.3, y, z + 0.87)], 0.055, stoffa)
    u.sfera((x, y, z + 1.17), (0.22, 0.14, 0.36), stoffa, 2).sfera((x, y, z + 1.63), (0.1, 0.11, 0.125), stoffa, 2)
    u.oggetto(nome, vista)

for schermo in bpy.data.screens:
    for area in schermo.areas:
        if area.type == 'VIEW_3D':
            area.spaces[0].shading.type = 'MATERIAL'
            area.spaces[0].region_3d.view_perspective = 'CAMERA'
            area.spaces[0].clip_end = 2000
if '--prova' not in sys.argv:
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(QUI, 'sopraelevata-monza.blend'), compress=True)
