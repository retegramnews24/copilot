# Oggetti tipici delle piste (docs/oggetti-piste.md): le torri dell'acqua di Interlagos.
#   blender -b --factory-startup --python blender/torri_acqua_interlagos_build.py
# Scrive blender/torri-acqua-interlagos.blend. Tre raccolte: «Torre azzurra» (il fungo, all'origine), «Vasche» (i due serbatoi
# bassi ai suoi piedi) e «Torre beige» (il cilindro vicino alla pista, con la sua origine a terra). Pista verso -Y, metri.
import math
import os
import random
import sys

import bpy
from mathutils import Vector

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
from kart_attrezzi import Pezzo, luce_e_camera, materiale, pulisci, raccolta  # noqa: E402

pulisci()
random.seed(12)
TORRE, VASCHE, BEIGE = raccolta('Torre azzurra'), raccolta('Vasche'), raccolta('Torre beige')
AZZ = materiale('acqua_azzurro', '#4ba3dd', 0.6)
AZZ_G = materiale('acqua_azzurro_giunti', '#3f8fc6', 0.7)
AZZ_C = materiale('acqua_azzurro_stinto', '#86bcdb', 0.75)
CHIARO = materiale('acqua_azzurro_chiaro', '#97c3da', 0.8)
BLU = materiale('acqua_blu', '#2a6fae', 0.65)
VERDE = materiale('acqua_tubo_verde', '#1f8a5f', 0.5)
BIANCO = materiale('acqua_bianco', '#eef3f5', 0.6)
ROSSO = materiale('acqua_rosso', '#c4342c', 0.6)
BUIO = materiale('acqua_aperture', '#12181d', 0.8)
FERRO = materiale('acqua_ferro', '#6f7a80', 0.5, 0.5)
CEMENTO = materiale('acqua_cemento', '#a5a39b', 0.9)
SPORCO = [materiale('acqua_tetto_%d' % i, e, 0.9) for i, e in enumerate(('#90938e', '#969994', '#8a8e8b', '#8f999b', '#9b9d98'))]
LASTRA = [materiale('acqua_vasca_%d' % i, e, 0.8) for i, e in enumerate(('#b3bdc0', '#afb9bd', '#b7c0c2'))]
SABBIA = materiale('acqua_beige', '#cdbf9c', 0.85)
SABBIA_G = materiale('acqua_beige_giunti', '#b3a582', 0.9)
TAU = math.tau


def giro(p, profilo, mat, centro=(0, 0), lati=48):
    # superficie di rotazione attorno a z: profilo di (raggio, altezza), dal basso in alto lungo l'esterno; mat(i, k) o un materiale
    x, y = centro
    for i, ((r, z), (s, w)) in enumerate(zip(profilo, profilo[1:])):
        for k in range(lati):
            a, b = TAU * k / lati, TAU * (k + 1) / lati
            q = [(x + r * math.cos(a), y + r * math.sin(a), z), (x + r * math.cos(b), y + r * math.sin(b), z),
                 (x + s * math.cos(b), y + s * math.sin(b), w), (x + s * math.cos(a), y + s * math.sin(a), w)]
            if r < 1e-6:
                q = [q[0], q[2], q[3]]
            elif s < 1e-6:
                q = q[:3]
            p.aggiungi(q, [list(range(len(q)))], mat(i, k) if callable(mat) else mat)


def salda(p):
    # punti uguali in uno solo: così le superfici restano lisce e tutte girate verso fuori
    visti, nuovo, V = {}, [], []
    for q in p.v:
        k = tuple(round(c, 4) for c in q)
        if k not in visti:
            visti[k] = len(V)
            V.append(q)
        nuovo.append(visti[k])
    p.v, p.f = V, [[nuovo[i] for i in f_] for f_ in p.f]
    return p


def polare(r, a, z):
    return (r * math.cos(a), r * math.sin(a), z)


# ================================================================ il fungo azzurro
R, ZF, ZB, RD = 1.7, 28.6, 35.0, 9.5  # raggio del fusto, fine del fusto, bordo del piatto, raggio del piatto
f = Pezzo()
f.scatola((0, 0, 0.12), (6.4, 6.4, 0.24), CEMENTO, None, 0.05)
prof = [(R, 0.2)]
z = 3.2
while z < ZF - 1:  # i giri della cassaforma, segnati nel cemento
    prof += [(R, z), (R - 0.025, z + 0.03), (R - 0.025, z + 0.07), (R, z + 0.1)]
    z += 3.1
prof += [(R, ZF)]
giro(f, prof, lambda i, k: AZZ_G if i % 4 in (1, 2, 3) else AZZ)
giro(f, [(R, ZF), (1.78, 29.0), (2.05, 29.5), (2.6, 30.1), (3.5, 30.8), (6.2, 32.5), (9.1, 34.35), (RD, 34.62), (RD, ZB)],
     lambda i, k: AZZ_C if i == 7 or (i == 6 and random.random() < 0.3) else AZZ, lati=72)
corsie = [random.choice(SPORCO) for _ in range(72)]
giro(f, [(RD, ZB), (8.2, 35.13), (6.6, 35.3), (4.6, 35.5), (2.3, 35.72)],
     lambda i, k: corsie[k] if random.random() < 0.6 else random.choice(SPORCO), lati=72)
salda(f).oggetto('fungo', TORRE, liscio=25)

t = Pezzo()  # la torretta in cima, con le aperture tutt'intorno, la ringhiera e l'antenna
giro(t, [(2.3, 35.6), (2.3, 36.75), (2.42, 36.8), (2.42, 36.98)], AZZ_C, lati=40)
giro(t, [(2.42, 36.98), (1.2, 37.12), (0, 37.16)], lambda i, k: random.choice((AZZ_C, AZZ_C, AZZ_C, CHIARO)), lati=40)
for k in range(20):
    a = TAU * k / 20
    q = Vector(polare(2.31, a, 36.2)); w = Vector(polare(0.21, a + math.pi / 2, 0)); u = Vector((0, 0, 0.25))
    t.aggiungi([q - w - u, q + w - u, q + w + u, q - w + u], [[0, 1, 2, 3]], BUIO)
n = 24
for k in range(n):
    a, b = TAU * k / n, TAU * (k + 1) / n
    if k % 3 == 0:
        t.tubo([polare(4.4, a, 35.45), polare(4.4, a, 36.6)], 0.035, FERRO, 5)
    for h in (36.05, 36.6):
        t.tubo([polare(4.4, a, h), polare(4.4, b, h)], 0.025, FERRO, 4)
piedi = [polare(0.24, TAU * j / 3, 0) for j in range(3)]
for k in range(8):  # traliccio rosso e bianco
    z0, z1, m = 37.1 + k * 0.95, 38.05 + k * 0.95, ROSSO if k % 2 == 0 else BIANCO
    for j in range(3):
        A, B = piedi[j], piedi[(j + 1) % 3]
        t.tubo([(A[0], A[1], z0), (A[0], A[1], z1)], 0.035, m, 5)
        t.tubo([(A[0], A[1], z0), (B[0], B[1], z1)], 0.02, m, 4)
t.tubo([(0, 0, 44.6), (0, 0, 46.2)], 0.025, FERRO, 5)
t.sfera((0, 0, 44.85), (0.13, 0.13, 0.17), ROSSO, 1)
salda(t).oggetto('torretta', TORRE, liscio=25)

c = Pezzo()  # il tubo verde che sale accanto al fusto, dietro a sinistra guardando dalla pista
AT, DT = math.radians(148), 2.65
su = Vector(polare(DT, AT, 0))
c.tubo([su + Vector((0, 0, 0.1)), su + Vector((0, 0, 30.5))], 0.45, VERDE, 18)
for k in range(10):
    h = 1.6 + k * 3.0
    giro(c, [(0.45, h - 0.09), (0.56, h - 0.07), (0.56, h + 0.07), (0.45, h + 0.09)], VERDE, (su.x, su.y), 18)
    for g in (-0.18, 0.18):
        d = Vector(polare(1, AT, 0)); l = Vector(polare(g, AT + math.pi / 2, h + 0.5))
        c.tubo([d * (R - 0.1) + l, d * (DT - 0.3) + l], 0.05, FERRO, 5)
c.scatola((su.x, su.y, 0.35), (1.5, 1.5, 0.7), CEMENTO, None, 0.05)
c.oggetto('tubo_verde', TORRE, liscio=35)

s = Pezzo()  # porta ai piedi e il segno bianco: una goccia con l'onda, al posto del marchio dell'acquedotto
N = 24
for verso in (-math.pi / 2, math.pi / 2):
    def su_fusto(x, z, r=R + 0.02):
        return polare(r, verso + x / R, z)
    LW, HB, HT, C = 1.15, 1.2, 2.0, 25.2
    for k in range(N):
        def colonna(x):
            v = min(1, abs(x) / LW)
            basso = C - HB * math.sqrt(max(0, 1 - v * v))
            alto = C + HT * (1 - v) ** 0.8 * (1 - 0.35 * math.sin(math.pi * v))
            onda = C - 0.12 + 0.24 * math.sin(x / LW * math.pi)
            meno, piu = max(basso, min(alto, onda - 0.11)), max(basso, min(alto, onda + 0.11))
            return basso, meno, piu, alto
        x0, x1 = -LW + 2 * LW * k / N, -LW + 2 * LW * (k + 1) / N
        A, B = colonna(x0), colonna(x1)
        for i in (0, 2):
            if A[i + 1] - A[i] + B[i + 1] - B[i] > 0.02:
                s.aggiungi([su_fusto(x0, A[i]), su_fusto(x1, B[i]), su_fusto(x1, B[i + 1]), su_fusto(x0, A[i + 1])], [[0, 1, 2, 3]], BIANCO)
o = s.oggetto('goccia', TORRE, liscio=0)
for q in o.data.polygons:  # strisce aperte: il verso si mette a mano
    if q.normal.x * q.center.x + q.normal.y * q.center.y < 0:
        q.flip()
o.data.update()
p = Pezzo()
p.scatola((R - 0.02, 0, 1.3), (0.14, 1.0, 2.1), BLU, None, 0.03).scatola((R + 0.07, 0.35, 1.25), (0.06, 0.06, 0.16), FERRO)
p.scatola((R + 0.5, 0, 0.3), (0.9, 1.3, 0.12), CEMENTO)
p.oggetto('porta', TORRE)

# ================================================================ le due vasche basse
RV, HV = 17.0, 6.0
for nome, X, Y in (('vasca_vicina', 18, -18), ('vasca_lontana', 54.5, -17)):
    v = Pezzo()
    giro(v, [(RV, -1), (RV, HV - 0.45), (RV + 0.18, HV - 0.4), (RV + 0.18, HV)], lambda i, k: BLU if i == 0 else AZZ, lati=72)
    giro(v, [(RV + 0.18, HV), (12.5, HV + 0.18), (8, HV + 0.32), (3.5, HV + 0.42), (0, HV + 0.46)],
         lambda i, k: LASTRA[(k // 6 + i) % 3 if random.random() < 0.85 else 2], lati=72)
    for k in range(18):  # contrafforti azzurri
        a = TAU * k / 18
        x, y = (RV + 0.2) * math.cos(a), (RV + 0.2) * math.sin(a)
        dx, dy = -math.sin(a) * 0.22, math.cos(a) * 0.22
        ex, ey = math.cos(a), math.sin(a)
        q = [(x - dx + ex * o, y - dy + ey * o, h) for o, h in ((-0.25, -1), (0.9, -1), (0.2, HV - 0.6), (-0.25, HV - 0.6))]
        w = [(b[0] + 2 * dx, b[1] + 2 * dy, b[2]) for b in q]
        v.aggiungi(q + w, [[0, 1, 2, 3], [7, 6, 5, 4], [1, 5, 6, 2], [2, 6, 7, 3], [0, 4, 5, 1]], AZZ)
    v.tubo([(0, 0, HV + 0.4), (0, 0, HV + 1.1)], 0.22, BIANCO, 12).sfera((0, 0, HV + 1.15), (0.42, 0.42, 0.18), BLU, 2)
    for l in (-0.28, 0.28):  # scala a pioli
        v.tubo([(l, RV + 0.5, 0), (l, RV + 0.5, HV + 1), (l, RV - 0.4, HV + 1), (l, RV - 0.4, HV)], 0.03, FERRO, 5)
    for k in range(18):
        v.tubo([(-0.28, RV + 0.5, 0.4 + k * 0.33), (0.28, RV + 0.5, 0.4 + k * 0.33)], 0.018, FERRO, 4)
    salda(v).oggetto(nome, VASCHE, liscio=25).location = (X, Y, 0)

# ================================================================ la torre beige vicino alla pista
b = Pezzo()
RB, HT_ = 1.75, 16.0
b.scatola((0, 0, 0.35), (4.4, 4.4, 0.9), CEMENTO, None, 0.06)
prof = [(RB, 0.7)]
z = 2.8
while z < HT_ - 1:
    prof += [(RB, z), (RB - 0.02, z + 0.03), (RB - 0.02, z + 0.07), (RB, z + 0.1)]
    z += 2.1
giro(b, prof + [(RB, HT_)], lambda i, k: SABBIA_G if i % 4 in (1, 2, 3) else SABBIA, lati=40)
giro(b, [(RB, HT_), (RB + 0.1, HT_ + 0.02), (RB + 0.1, HT_ + 0.2), (0, HT_ + 0.32)], SABBIA_G, lati=40)
sx = -RB - 0.3  # scala con la gabbia, sul fianco
for l in (-0.25, 0.25):
    b.tubo([(sx, l, 0.8), (sx, l, HT_ + 1.1)], 0.03, FERRO, 5)
for k in range(46):
    b.tubo([(sx, -0.25, 1 + k * 0.33), (sx, 0.25, 1 + k * 0.33)], 0.018, FERRO, 4)
for k in range(14):
    h = 3 + k
    b.tubo([(sx - 0.75 * math.sin(math.pi * j / 6), -0.38 * math.cos(math.pi * j / 6), h) for j in range(7)], 0.02, FERRO, 4)
for j in (1, 3, 5):
    b.tubo([(sx - 0.75 * math.sin(math.pi * j / 6), -0.38 * math.cos(math.pi * j / 6), h) for h in (3, HT_)], 0.018, FERRO, 4)
for k in range(5):
    for l in (-0.25, 0.25):
        b.tubo([(sx, l, 2 + k * 3.3), (-RB + 0.15, l, 2 + k * 3.3)], 0.025, FERRO, 4)
b.scatola((0, -RB + 0.02, 1.75), (0.95, 0.14, 2.0), BLU, None, 0.03)
salda(b).oggetto('torre_beige', BEIGE, liscio=25).location = (-34, -52, 0)

# ================================================================ vista: viale, pista, alberi, auto, persone (non si esporta)
luce_e_camera((-22, -74, 27), (7, 0, 17), 30, cielo='#8fc0ea', forza=3.4, inclina=(50, 0, 28))
vista = bpy.data.collections['Vista']


def lista(nome, P, z, mat):
    Pezzo().aggiungi([(*p, z) for p in P], [list(range(len(P)))], mat).oggetto(nome, vista)


def fascia(nome, y0, y1, z, mat, x0=-900, x1=900):
    lista(nome, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], z, mat)


asf, prato, bi = materiale('asfalto', '#606266', 0.9), materiale('prato', '#7d9a4c', 0.95), materiale('vernice_bianca', '#eceeee', 0.7)
ve = materiale('vernice_verde', '#1fae86', 0.8)
fascia('prato', -3000, 3000, -0.08, prato, -3000, 3000)
fascia('viale', -46, -37, -0.05, asf)
for k in range(-20, 21):
    fascia('tratti', -41.6, -41.4, -0.04, bi, k * 9, k * 9 + 4)
fascia('pista', -88, -74, -0.05, asf)
fascia('fuga_verde', -96, -88, -0.05, ve)
fascia('riga', -74.6, -74.3, -0.04, bi); fascia('riga', -87.7, -87.4, -0.04, bi)
fascia('strada_dietro', 22, 29, -0.05, asf)
tronco, chioma = materiale('tronco', '#5b4632', 0.9), [materiale('chioma_%d' % i, e, 0.95) for i, e in enumerate(('#4f6f33', '#5f7f3a', '#45632f'))]
for k in range(34):
    x = random.uniform(-90, 110)
    y = random.choice((random.uniform(14, 20), random.uniform(32, 60), random.uniform(-62, -50)))
    if abs(x) < 9 and y < 20 or math.hypot(x + 34, y + 52) < 9:
        continue
    h, q = random.uniform(5, 9), Pezzo()
    q.tubo([(x, y, 0), (x, y, h * 0.6)], 0.22, tronco, 6)
    for _ in range(4):
        w = random.uniform(1.5, 2.6)
        q.sfera((x + random.uniform(-1.5, 1.5), y + random.uniform(-1.5, 1.5), h * random.uniform(0.65, 0.95)), (w, w, w * 0.75), random.choice(chioma), 2)
    q.oggetto('albero', vista)
gomma, vetri = materiale('gomma', '#141414', 0.9), materiale('auto_vetri', '#15181c', 0.2)
for ax, ay, e in ((-14, -39.3, '#c5202b'), (9, -43.6, '#e4e6e8'), (31, -39.4, '#2d4d7c'), (-8, 9.5, '#e4e6e8'), (-8, 12.4, '#7b1f24'), (-6, -80, '#f0b81c')):
    a = Pezzo()
    a.scatola((ax, ay, 0.62), (4.4, 1.75, 0.65), materiale('auto_' + e[1:], e, 0.4), None, 0.15).scatola((ax - 0.2, ay, 1.15), (2.3, 1.5, 0.6), vetri, None, 0.2)
    for u in (-1.35, 1.35):
        for w in (-0.82, 0.82):
            a.tubo([(ax + u, ay + w - 0.1, 0.32), (ax + u, ay + w + 0.1, 0.32)], 0.32, gomma, 14)
    a.oggetto('auto_4m40', vista)
stoffa = materiale('persona', '#2d4d7c', 0.8)
for x, y in ((3.6, -3), (-4.5, -4.5), (-31, -54.5)):
    q = Pezzo()
    for l in (-1, 1):
        q.tubo([(x + l * 0.11, y, 0), (x + l * 0.09, y, 0.92)], 0.085, stoffa); q.tubo([(x + l * 0.23, y, 1.44), (x + l * 0.3, y, 0.87)], 0.055, stoffa)
    q.sfera((x, y, 1.17), (0.22, 0.14, 0.36), stoffa, 2).sfera((x, y, 1.63), (0.1, 0.11, 0.125), stoffa, 2)
    q.oggetto('persona_1m75', vista)

# ---------------------------------------------------------------- controlli
bpy.context.view_layer.update()
for racc in (TORRE, VASCHE, BEIGE):
    tri, su_ = 0, []
    for ob in racc.objects:
        ob.data.calc_loop_triangles()
        tri += len(ob.data.loop_triangles)
        su_ += [ob.matrix_world @ q.co for q in ob.data.vertices]
    print(racc.name, 'triangoli', tri, 'ingombro', [round(g(q[i] for q in su_), 1) for i in range(3) for g in (min, max)])
for nome in ('vasca_vicina', 'vasca_lontana', 'torre_beige', 'torretta'):  # coperchi girati in su
    q = max(bpy.data.objects[nome].data.polygons, key=lambda q: q.area if q.normal.z ** 2 > 0.9 and q.center.z > 5 else 0)
    assert q.normal.z > 0, nome
for q in bpy.data.objects['goccia'].data.polygons:  # il segno guarda fuori dal fusto
    assert q.normal.x * q.center.x + q.normal.y * q.center.y > 0
fungo = bpy.data.objects['fungo'].data
assert all(q.normal.z < 0.01 for q in fungo.polygons if 30 < q.center.z < 34) and all(q.normal.z > 0 for q in fungo.polygons if q.center.z > 35.02)
assert math.hypot(18, 18) - RV - 1 > DT + 0.6 and 36.5 > 2 * (RV + 0.9)  # le vasche non toccano la torre né tra loro
for schermo in bpy.data.screens:
    for area in schermo.areas:
        if area.type == 'VIEW_3D':
            area.spaces[0].shading.type = 'MATERIAL'
            area.spaces[0].region_3d.view_perspective = 'CAMERA'
            area.spaces[0].clip_end = 3000
if '--prova' not in sys.argv:
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(QUI, 'torri-acqua-interlagos.blend'), compress=True)
