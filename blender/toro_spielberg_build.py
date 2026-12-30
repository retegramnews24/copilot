# Oggetti tipici delle piste (docs/oggetti-piste.md): il Toro di Spielberg, Red Bull Ring.
#   blender -b --factory-startup --python blender/toro_spielberg_build.py
# Scrive blender/toro-spielberg.blend. Misure vere: toro 14,6 m, con l'arco 17,2 m, circa 1.228 lastre d'acciaio
# ruggine, corna dorate. Muso verso -Y, a terra z = 0, origine al centro dell'arco. Metri.
import math
import os
import random
import sys

import bpy
import bmesh  # dopo bpy: senza Blender aperto (modulo di Python) prima non si trova
from mathutils import Vector
from mathutils.bvhtree import BVHTree

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
from kart_attrezzi import Pezzo, luce_e_camera, materiale, pulisci, raccolta, srgb  # noqa: E402

LASTRE = 1228
ALTO_TORO, ALTO_ARCO = 14.6, 17.2
Y_ARCO = 0.5
caso = random.Random(12)

pulisci()
sc = bpy.context.scene
TORO = raccolta('Toro di Spielberg')

RUGGINE = materiale('toro_ruggine', '#9a5a34', 0.72, 0.35, vertici=True)
ANIMA = materiale('toro_fughe', '#1d120c', 0.95)
ORO = materiale('toro_oro', '#f0a83c', 0.25, 1.0)
ZOCCOLO = materiale('toro_zoccoli', '#2b211c', 0.55, 0.5)
ALLUMINIO = materiale('arco_alluminio', '#c3c7ca', 0.34, 0.85)
GIUNTO = materiale('arco_giunti', '#6d7276', 0.6, 0.6)
CEMENTO = materiale('base_cemento', '#aaa79f', 0.9)

# ---------------------------------------------------------------- il corpo: catene di palle, poi una pelle sola
grezzo = bmesh.new()


def palla(p, r):
    k = bmesh.ops.create_icosphere(grezzo, subdivisions=2, radius=1)
    for v in k['verts']:
        v.co = Vector((p[0] + v.co.x * r[0], p[1] + v.co.y * r[1], p[2] + v.co.z * r[2]))


def catena(punti):
    # punti: (x, y, z, raggio) oppure (x, y, z, mezza larghezza, raggio)
    P = [(Vector(p[:3]), Vector((p[3], p[-1], p[-1]))) for p in punti]
    for (a, ra), (b, rb) in zip(P, P[1:]):
        n = max(2, int((b - a).length / (min(ra.x, rb.x, ra.y, rb.y) * 0.3)))
        for i in range(n + 1):
            t = i / n
            palla(a.lerp(b, t), ra.lerp(rb, t))


# groppa, ventre, torace, gobba e collo: da toro da combattimento, più pesante davanti
catena([(0, 3.6, 6.5, 1.75, 1.75), (0, 2.5, 7.1, 1.85, 1.9), (0, 0.9, 8.0, 1.8, 1.9), (0, -0.7, 8.9, 2.1, 2.25),
        (0, -2.0, 9.5, 2.2, 2.5)])
catena([(0, 0.2, 10.0, 0.8, 1.0), (0, -1.6, 11.3, 1.15, 1.4), (0, -3.1, 11.6, 1.15, 1.35)])  # gobba
catena([(0, -2.3, 10.0, 1.75, 2.15), (0, -3.7, 10.5, 1.45, 1.75), (0, -4.7, 10.8, 1.15, 1.3)])  # collo
catena([(0, -2.8, 8.2, 0.65, 0.9), (0, -4.3, 8.9, 0.4, 0.75)])  # giogaia
# testa bassa, in carica
catena([(0, -5.2, 11.1, 1.15, 0.98), (0, -5.85, 10.5, 1.0, 0.86), (0, -6.5, 9.5, 0.7, 0.66),
        (0, -6.8, 8.85, 0.7, 0.58)])
catena([(-0.85, -5.5, 11.5, 0.34), (0.85, -5.5, 11.5, 0.34)])  # fronte, dove nascono le corna
for l in (-1, 1):
    catena([(l * 0.74, -6.15, 10.75, 0.32), (l * 0.86, -5.8, 11.05, 0.32)])  # arcata dell'occhio
    catena([(l * 1.05, -5.0, 11.15, 0.22, 0.3), (l * 1.8, -4.75, 10.85, 0.25, 0.38), (l * 2.35, -4.65, 10.45, 0.1, 0.15)])
    # dietro: coscia piena, garretto all'indietro, zampe a terra; una un passo avanti
    s = 0.45 * l
    catena([(l * 1.15, 3.3, 6.5, 1.2, 1.85), (l * 1.5, 2.8 + s * 0.5, 5.1, 1.08, 1.6),
            (l * 1.6, 2.9 + s, 3.8, 0.75, 1.02), (l * 1.6, 4.1 + s, 2.75, 0.5, 0.62),
            (l * 1.6, 4.35 + s, 2.35, 0.48, 0.56), (l * 1.6, 4.05 + s, 1.3, 0.37, 0.4),
            (l * 1.6, 3.8 + s, 0.65, 0.45, 0.47), (l * 1.6, 3.6 + s, 0.42, 0.42, 0.44)])
    # davanti: spalla larga, zampe alzate e raccolte nel salto
    a = 0.55 * l
    catena([(l * 1.55, -1.6, 9.8, 0.95, 1.85), (l * 1.75, -2.3, 8.3, 0.95, 1.45), (l * 1.75, -3.0, 7.3, 0.8, 1.02),
            (l * 1.72, -4.1 - a, 6.95 + a * 0.6, 0.58, 0.68), (l * 1.7, -4.95 - a, 6.8 + a, 0.52, 0.58),
            (l * 1.7, -5.0 - a, 5.9 + a, 0.36, 0.39), (l * 1.7, -4.7 - a, 5.2 + a, 0.44, 0.46),
            (l * 1.7, -4.45 - a, 4.9 + a, 0.4, 0.42)])
# coda alzata, col fiocco
catena([(0, 4.7, 7.7, 0.3), (0, 5.5, 8.5, 0.24), (0.15, 6.4, 8.7, 0.2), (0.4, 7.3, 8.1, 0.18), (0.6, 7.8, 7.1, 0.18),
        (0.7, 8.0, 6.3, 0.36), (0.72, 8.1, 5.6, 0.3), (0.72, 8.2, 5.0, 0.1)])

me = bpy.data.meshes.new('grezzo')
grezzo.to_mesh(me)
grezzo.free()
tmp = bpy.data.objects.new('grezzo', me)
sc.collection.objects.link(tmp)


def applica(o):
    dg = bpy.context.evaluated_depsgraph_get()
    m = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    o.modifiers.clear()
    o.data = m


r = tmp.modifiers.new('r', 'REMESH')
r.mode, r.voxel_size = 'VOXEL', 0.1
s = tmp.modifiers.new('s', 'SMOOTH')
s.factor, s.iterations = 0.5, 9
applica(tmp)
tr = tmp.modifiers.new('t', 'TRIANGULATE')
d = tmp.modifiers.new('d', 'DECIMATE')
d.ratio = LASTRE / len(tmp.data.polygons)
applica(tmp)

# ---------------------------------------------------------------- le lastre: una per punto, staccate da una fuga scura
bm = bmesh.new()
bm.from_mesh(tmp.data)
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
bm.normal_update()
TINTE = [srgb(c) for c in ('#8f5b40', '#7f4d36', '#9c6848', '#6f4231', '#87563f', '#664034')]
lastre, colori, FATTE = Pezzo(), [], 0
FUGA, SPESSA = 0.024, 0.1
for v in bm.verts:
    facce = [l.face for l in v.link_loops]
    if len(facce) < 3 or any(not e.is_manifold for e in v.link_edges):
        continue
    # in giro attorno al punto, in senso antiorario visto da fuori
    giro, l = [], v.link_loops[0]
    for _ in facce:
        giro.append(l.face.calc_center_median())
        l = l.link_loop_prev.link_loop_radial_next
    c = sum(giro, Vector()) / len(giro)
    n = v.normal
    alto = c + (v.co - c) * 0.25 + n * SPESSA * caso.uniform(0.75, 1.35)
    sopra, sotto = [], []
    for p in giro:
        q = p + (c - p).normalized() * min(FUGA, (c - p).length * 0.3)
        sopra.append(q + n * SPESSA + (alto - c) * 0.05)
        sotto.append(q - n * 0.03)
    k = len(giro)
    FATTE += 1
    F = [[i, (i + 1) % k, 2 * k] for i in range(k)]
    F += [[k + i, k + (i + 1) % k, (i + 1) % k, i] for i in range(k)]
    lastre.aggiungi(sopra + sotto + [alto], F, RUGGINE)
    tinta, f = Vector(caso.choice(TINTE)), caso.uniform(0.82, 1.18)
    # la pioggia scurisce sotto e schiarisce sopra
    f *= 0.86 + 0.2 * max(0, n.z)
    colori += [tuple(tinta * f)] * k + [tuple(tinta * f * 0.45)] * k + [tuple(tinta * f * 1.05)]
bvh = BVHTree.FromBMesh(bm)
anima = Pezzo().aggiungi([v.co - v.normal * 0.02 for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], ANIMA)
bm.free()
bpy.data.objects.remove(tmp)
corpo = lastre.oggetto('toro_lastre', TORO, liscio=0, colori=colori)
anima.oggetto('toro_anima', TORO, genitore=corpo)

# ---------------------------------------------------------------- corna, zoccoli, occhi, narici
corna, scuri = Pezzo(), Pezzo()


def cono(pezzo, punti, mat, lati=14):
    # tubo che cambia raggio lungo una curva morbida: (x, y, z, r)
    P = [Vector(p) for p in punti]
    fini = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, len(P) - 1)]
        for k in range(5):
            t = k / 5
            fini.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    fini.append(P[-1])
    sez, u = [], None
    for i, p in enumerate(fini):
        t = (fini[min(i + 1, len(fini) - 1)] - fini[max(i - 1, 0)]).to_3d().normalized()
        u = t.orthogonal() if u is None else u - t * u.dot(t)
        u.normalize()
        w = t.cross(u)
        sez.append([p.to_3d() + (u * math.cos(g) + w * math.sin(g)) * p.w
                    for g in (2 * math.pi * k / lati for k in range(lati))])
    pezzo.pelle(sez, mat)


for l in (-1, 1):
    cono(corna, [(l * 0.8, -5.45, 11.5, 0.42), (l * 1.75, -5.55, 11.7, 0.4), (l * 2.75, -6.05, 12.05, 0.33),
                 (l * 3.25, -6.8, 12.95, 0.23), (l * 3.1, -7.1, 14.0, 0.11), (l * 2.88, -7.1, ALTO_TORO, 0.012)], ORO)
    s, a = 0.45 * l, 0.55 * l
    for x, y, z, su in ((1.6, 3.42 + s, 0.0, 1), (1.7, -4.22 - a, 4.42 + a, 0)):
        for m in (-1, 1):  # unghia divisa in due
            c = Vector((l * x + m * 0.24, y, z))
            avanti = Vector((0, -1, 0)) if su else Vector((0, -0.85, -0.5))
            sez = []
            for t, r in ((0, 1.0), (0.5, 0.86), (1, 0.68)):
                o = c + (Vector((0, (0.12 if su else -0.3) * t, 0.62 * t)))
                sez.append([o + Vector((math.cos(g) * 0.23 * r, 0, 0)) - avanti * math.sin(g) * 0.48 * r
                            for g in (2 * math.pi * k / 12 for k in range(12))])
            scuri.pelle(sez, ZOCCOLO)
    # occhi e narici appoggiati alla pelle vera
    for da, verso, r, mat, p in ((Vector((l * 3, -7.0, 10.8)), Vector((l * 0.5, -6.15, 10.4)), 0.18, ORO, corna),
                                 (Vector((l * 0.9, -8.8, 8.8)), Vector((l * 0.32, -6.8, 8.85)), 0.17, ZOCCOLO, scuri)):
        q, *_ = bvh.ray_cast(da, (verso - da).normalized())
        p.sfera(q + (da - verso).normalized() * (0.02 if mat is ORO else -0.05), (r, r, r), mat, 2)
corna.oggetto('toro_corna', TORO, genitore=corpo)
scuri.oggetto('toro_zoccoli', TORO, genitore=corpo)

# ---------------------------------------------------------------- l'arco d'alluminio: il toro ci salta dentro
SEMI, SPESSO, FONDO = 9.2, 1.15, 3.0  # mezza larghezza fuori, spessore, profondità
arco, giunti = Pezzo(), Pezzo()
CONCI = 19


def sull_arco(t, dentro):
    a, b = SEMI - dentro, ALTO_ARCO - 0.5 - dentro
    return Vector((-math.cos(t) * a, 0, 0.5 + math.sin(t) * b))


for i in range(CONCI):
    for pezzo, mat, g, rientro in ((arco, ALLUMINIO, 0.0035, 0.0), (giunti, GIUNTO, 0.0, 0.07)):
        t0, t1 = math.pi * i / CONCI + g, math.pi * (i + 1) / CONCI - g
        sez = []
        for k in range(4):
            t = t0 + (t1 - t0) * k / 3
            sm = 0.09  # spigoli smussati
            y0, y1 = Y_ARCO - FONDO / 2 + rientro, Y_ARCO + FONDO / 2 - rientro
            est, inn = rientro, SPESSO - rientro
            sez.append([sull_arco(t, e) + Vector((0, y, 0)) for e, y in (
                (est + sm, y0), (est, y0 + sm), (est, y1 - sm), (est + sm, y1),
                (inn - sm, y1), (inn, y1 - sm), (inn, y0 + sm), (inn - sm, y0))])
        pezzo.pelle(sez, mat)
arco.oggetto('arco', TORO, liscio=30)
giunti.oggetto('arco_giunti', TORO, liscio=30)

# ---------------------------------------------------------------- la base di cemento, con due gradini
base = Pezzo()
for z, m, lx, ly in ((-0.25, 0.0, 22.2, 13.5), (-0.55, 0.0, 23.8, 15.1)):
    base.scatola((0, 1.0, z + (0.0 if z > -0.5 else -0.1)), (lx, ly, 0.5), CEMENTO, smusso=0.06)
for l in (-1, 1):
    base.scatola((l * (SEMI - SPESSO / 2), Y_ARCO, 0.25), (SPESSO + 0.7, FONDO + 0.7, 0.62), CEMENTO, smusso=0.06)
base.oggetto('base', TORO, liscio=30)

# ---------------------------------------------------------------- vista: prato, una persona di 1,75 m per la misura
luce_e_camera((-17, -25, 3.2), (0, -0.6, 7.7), lente=33, forza=4.2, cielo='#a9cdea', cielo_forza=0.8, inclina=(50, 0, -38))
vista = bpy.data.collections['Vista']
Pezzo().aggiungi([(-200, -200, -0.8), (200, -200, -0.8), (200, 200, -0.8), (-200, 200, -0.8)], [[0, 1, 2, 3]],
                 materiale('prato', '#6f8f4e', 0.95)).oggetto('prato', vista)
uomo, stoffa = Pezzo(), materiale('persona', '#2d4d7c', 0.8)
for l in (-1, 1):
    uomo.tubo([(-6 + l * 0.11, -4.5, 0), (-6 + l * 0.09, -4.5, 0.85)], 0.085, stoffa)
    uomo.tubo([(-6 + l * 0.23, -4.5, 1.42), (-6 + l * 0.3, -4.5, 0.85)], 0.055, stoffa)
uomo.sfera((-6, -4.5, 1.15), (0.22, 0.14, 0.36), stoffa, 2).sfera((-6, -4.5, 1.63), (0.1, 0.11, 0.125), stoffa, 2)
uomo.oggetto('persona_1m75', vista)

tri = {}
for o in TORO.objects:
    o.data.calc_loop_triangles()
    tri[o.name] = len(o.data.loop_triangles)
zs = [(o.matrix_world @ v.co).z for o in TORO.objects if o.name.startswith('toro') for v in o.data.vertices]
print('lastre', FATTE, 'triangoli', sum(tri.values()), tri)
print('toro da', round(min(zs), 2), 'a', round(max(zs), 2))
# aprendo il file: vista già dentro l'inquadratura, coi materiali
for schermo in bpy.data.screens:
    for area in schermo.areas:
        if area.type == 'VIEW_3D':
            area.spaces[0].shading.type = 'MATERIAL'
            area.spaces[0].region_3d.view_perspective = 'CAMERA'
            area.spaces[0].clip_end = 2000
if '--prova' not in sys.argv:
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(QUI, 'toro-spielberg.blend'), compress=True)
