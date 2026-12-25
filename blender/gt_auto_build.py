# Binotto GT, i modelli delle auto (docs/binotto-gt.md, «Guida nuova, veicoli e suoni nuovi»). Per ora la GT.
#   blender -b --factory-startup --python blender/gt_auto_build.py
# Scrive blender/gt-auto.blend. Forma inventata da noi. Muso verso -Y, sinistra di chi guida +X, ruote a terra (z = 0);
# passo, carreggiata e raggio delle ruote sono quelli della guida (anteprima/_prova-gt-veicoli.js).
import math
import os

import bpy
import bmesh  # dopo bpy: senza Blender aperto (modulo di Python) prima non si trova
from mathutils import Vector
from mathutils.bvhtree import BVHTree

QUI = os.path.dirname(os.path.abspath(__file__))
A, B, CARR, RAGGIO = 1.24, 1.26, 1.62, 0.33  # mezzo passo davanti e dietro, carreggiata, raggio della ruota
LARGA = 0.27  # gomma

bpy.ops.wm.read_factory_settings(use_empty=False)
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
scena = bpy.context.scene
raccolta = bpy.data.collections.new('GT')
scena.collection.children.link(raccolta)


def materiale(nome, colore, ruvido=0.5, metallo=0.0, luce=0.0, lucido=0.0):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*colore, 1)
    b.inputs['Roughness'].default_value = ruvido
    b.inputs['Metallic'].default_value = metallo
    b.inputs['Coat Weight'].default_value = lucido
    if luce:
        b.inputs['Emission Color'].default_value = (*colore, 1)
        b.inputs['Emission Strength'].default_value = luce
    m.diffuse_color = (*colore, 1)
    return m


VERNICE = materiale('gt_vernice', (0.56, 0.008, 0.02), 0.3, 0.1, lucido=1.0)
STRISCIA = materiale('gt_striscia', (0.012, 0.011, 0.010), 0.35, lucido=0.6)
NERO = materiale('gt_nero', (0.010, 0.010, 0.012), 0.6)
VETRO = materiale('gt_vetro', (0.012, 0.02, 0.028), 0.06, 0.2, lucido=1.0)
FARO = materiale('gt_faro', (1.0, 0.93, 0.78), 0.2, luce=1.6)
STOP = materiale('gt_stop', (0.75, 0.008, 0.008), 0.25, luce=0.6)
CERCHIO = materiale('gt_cerchio', (0.55, 0.56, 0.58), 0.28, 0.9)
GOMMA = materiale('gt_gomma', (0.012, 0.012, 0.013), 0.85)
METALLO = materiale('gt_metallo', (0.35, 0.35, 0.37), 0.35, 1.0)
ORO = materiale('gt_oro', (0.75, 0.47, 0.06), 0.3, 0.8)


def oggetto(nome, bm, *mat, angolo=38, orienta=True):
    me = bpy.data.meshes.new(nome)
    if orienta:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:
        f.smooth = True
    for e in bm.edges:
        e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(0) < math.radians(angolo)
    bm.to_mesh(me)
    bm.free()
    for m in mat:
        me.materials.append(m)
    o = bpy.data.objects.new(nome, me)
    raccolta.objects.link(o)
    return o


def liscia(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def curva(chiavi, y):
    # passa per i punti senza gobbe fra l'uno e l'altro (pchip)
    n = len(chiavi)
    if y <= chiavi[0][0]:
        return list(chiavi[0][1:])
    if y >= chiavi[-1][0]:
        return list(chiavi[-1][1:])
    i = next(k for k in range(n - 1) if chiavi[k + 1][0] >= y)
    ris = []
    for c in range(1, len(chiavi[0])):
        d = [(chiavi[k + 1][c] - chiavi[k][c]) / (chiavi[k + 1][0] - chiavi[k][0]) for k in range(n - 1)]

        def pend(k):
            if k in (0, n - 1):
                return d[0 if k == 0 else -1]
            return 0 if d[k - 1] * d[k] <= 0 else 2 * d[k - 1] * d[k] / (d[k - 1] + d[k])

        h = chiavi[i + 1][0] - chiavi[i][0]
        t = (y - chiavi[i][0]) / h
        ris.append(
            (2 * t**3 - 3 * t * t + 1) * chiavi[i][c]
            + (t**3 - 2 * t * t + t) * h * pend(i)
            + (3 * t * t - 2 * t**3) * chiavi[i + 1][c]
            + (t**3 - t * t) * h * pend(i + 1)
        )
    return ris


def pianta(x, y):
    # visto dall'alto il muso è ad arco e la coda appena curva
    k = min(1.0, abs(x) / 0.9) ** 2.2
    return y + 0.34 * k * liscia((-1.45 - y) / 0.8) - 0.10 * k * liscia((y - 1.75) / 0.5)


# --- scocca: sezioni una dietro l'altra. y, larghezza al fianco, alla spalla, z sotto, z spalla, z al centro
SEZIONI = [
    (-2.30, 0.80, 0.70, 0.215, 0.470, 0.480),
    (-2.24, 0.86, 0.75, 0.170, 0.530, 0.555),
    (-2.05, 0.90, 0.78, 0.150, 0.585, 0.625),
    (-1.70, 0.92, 0.79, 0.150, 0.640, 0.690),
    (-1.24, 0.93, 0.79, 0.150, 0.690, 0.745),
    (-0.70, 0.905, 0.80, 0.150, 0.745, 0.805),
    (0.00, 0.895, 0.82, 0.150, 0.790, 0.830),
    (0.70, 0.915, 0.82, 0.150, 0.815, 0.850),
    (1.26, 0.955, 0.81, 0.150, 0.840, 0.880),
    (1.80, 0.93, 0.80, 0.190, 0.860, 0.905),
    (2.14, 0.89, 0.77, 0.260, 0.880, 0.930),
    (2.20, 0.87, 0.75, 0.290, 0.860, 0.905),
]


def sezione(y):
    lf, ls, zb, zs, zc = curva(SEZIONI, y)
    # parafanghi gonfi sopra le ruote, vita stretta sulle porte
    gonfia = math.exp(-(((y + A) / 0.40) ** 2)) * 0.105 + math.exp(-(((y - B) / 0.46) ** 2)) * 0.065
    zs += gonfia
    porta = math.exp(-(((y - 0.05) / 0.62) ** 4))
    zm = zb + (zs - zb) * 0.56
    return [
        (0, zb),
        (lf * 0.55, zb),
        (lf - 0.10, zb),
        (lf - 0.025, zb + 0.035),
        (lf - 0.005 - 0.015 * porta, zb + 0.11),
        (lf - 0.055 * porta, zb + 0.20),
        (lf - 0.012 * porta, zm + 0.03),
        (lf + 0.002, zm + 0.075),
        (lf - 0.018, zs - 0.055),
        (ls + 0.045, zs - 0.012),
        (ls, zs),
        (ls - 0.09, zs - gonfia * 0.45),
        (ls * 0.66, zs + (zc - zs) * 0.55 - gonfia * 0.35),
        (0.32, zc - 0.012),
        (0.16, zc - 0.003),
        (0, zc),
    ]


ys = [-2.30 + 4.50 * i / 56 for i in range(57)]
bm = bmesh.new()
anelli = []
for y in ys:
    meta = sezione(y)
    giro = meta + [(-x, z) for x, z in reversed(meta[1:-1])]
    anelli.append([bm.verts.new((x, y, z)) for x, z in giro])
for a, b in zip(anelli, anelli[1:]):
    for i in range(len(a)):
        j = (i + 1) % len(a)
        bm.faces.new((a[i], a[j], b[j], b[i]))
# muso e coda: divisi a scacchi, così anche loro seguono l'arco
for anello in (anelli[0], anelli[-1]):
    pezzi = [bm.faces.new(anello)]
    for asse, valori in ((0, [i / 10 for i in range(-8, 9)]), (2, [0.26, 0.32, 0.38, 0.44, 0.52, 0.60, 0.68, 0.76, 0.84])):
        for v in valori:
            geo = list({g for f in pezzi for g in (f, *f.edges, *f.verts)})
            normale = Vector((1, 0, 0)) if asse == 0 else Vector((0, 0, 1))
            r = bmesh.ops.bisect_plane(bm, geom=geo, plane_co=normale * v, plane_no=normale, dist=1e-5)
            pezzi = [f for f in r['geom'] if isinstance(f, bmesh.types.BMFace)]
for v in bm.verts:
    v.co.y = pianta(v.co.x, v.co.y)
scocca = oggetto('scocca', bm, VERNICE, NERO)


def cilindro(y, z, r, x0, x1, lati=40):
    bm = bmesh.new()
    cerchi = [
        [bm.verts.new((x, y + r * math.cos(t * 2 * math.pi / lati), z + r * math.sin(t * 2 * math.pi / lati))) for t in range(lati)]
        for x in (x0, x1)
    ]
    for i in range(lati):
        j = (i + 1) % lati
        bm.faces.new((cerchi[0][i], cerchi[0][j], cerchi[1][j], cerchi[1][i]))
    bm.faces.new(cerchi[0])
    bm.faces.new(cerchi[1])
    return bm


def taglia(o, bm):
    t = oggetto('taglio', bm, VERNICE, NERO)
    for f in t.data.polygons:
        f.material_index = 1
    m = o.modifiers.new('taglio', 'BOOLEAN')
    m.operation, m.solver, m.object = 'DIFFERENCE', 'EXACT', t
    dg = bpy.context.evaluated_depsgraph_get()
    nuova = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
    o.modifiers.clear()
    o.data = nuova
    bpy.data.objects.remove(t)


PASSARUOTA = RAGGIO + 0.055
for y in (-A, B):
    for s in (1, -1):
        taglia(scocca, cilindro(y, RAGGIO + 0.01, PASSARUOTA, s * 0.56, s * 1.2))
bm = bmesh.new()
bm.from_mesh(scocca.data)
bpy.data.objects.remove(scocca)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0008)
# il sotto è nero
bm.normal_update()
for f in bm.faces:
    if f.calc_center_median().z < 0.2 and f.normal.z < -0.5:
        f.material_index = 1
scocca = oggetto('scocca', bm, VERNICE, NERO)

# --- abitacolo: y, z tetto, mezza larghezza del tetto, mezza larghezza alla base, z base
CUPOLA = [
    (-0.86, 0.735, 0.63, 0.70, 0.700),
    (-0.40, 0.985, 0.60, 0.73, 0.735),
    (0.02, 1.155, 0.565, 0.745, 0.780),
    (0.35, 1.205, 0.555, 0.75, 0.790),
    (0.70, 1.200, 0.545, 0.745, 0.800),
    (1.10, 1.135, 0.52, 0.72, 0.810),
    (1.55, 1.005, 0.49, 0.67, 0.830),
    (1.92, 0.890, 0.46, 0.60, 0.850),
]
TAGLI = [-0.86, -0.80, -0.70, -0.55, -0.40, -0.24, -0.10, 0.02, 0.07, 0.20, 0.35, 0.50, 0.58, 0.64, 0.82, 0.98, 1.06, 1.12, 1.30, 1.48, 1.66, 1.80, 1.92]


def abitacolo(x, y):
    k = (abs(x) / 0.7) ** 2
    return y + 0.20 * k * liscia((0.25 - y) / 0.6) - 0.10 * k * liscia((y - 0.9) / 0.8)


bm = bmesh.new()
anelli = []
for y in TAGLI:
    zt, lt, lb, zb = curva(CUPOLA, y)
    h = max(0.0, zt - zb)
    p = lambda t, spinge=0.0: (lb + (lt - lb) * t + spinge, zb + h * t)
    meta = [p(0), p(0.12), p(0.48, 0.012), p(0.80, 0.008), (lt - 0.018, zb + h * 0.93), (lt - 0.075, zt - 0.012)]
    meta += [(lt * 0.55, zt + 0.006), (0.16, zt + 0.013), (0, zt + 0.014)]
    giro = meta + [(-x, z) for x, z in reversed(meta[:-1])]
    anelli.append([bm.verts.new((x, abitacolo(x, y), z)) for x, z in giro])
n = len(anelli[0]) - 1
for k, (a, b) in enumerate(zip(anelli, anelli[1:])):
    y = (TAGLI[k] + TAGLI[k + 1]) / 2
    for i in range(n):
        f = bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
        strato = min(i, n - 1 - i)  # 0 in basso, 7 in mezzo al tetto
        davanti = strato >= 5 and -0.80 < y < 0.02
        dietro = strato >= 5 and 1.12 < y < 1.80
        lato = strato in (1, 2) and (-0.24 < y < 0.58 or 0.64 < y < 1.06)
        f.material_index = 1 if davanti or dietro or lato else 0
        if strato in (1, 2) and 0.58 < y < 0.64:
            f.material_index = 2
bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if f.material_index == 0 and f.calc_area() < 1e-6])
cupola = oggetto('abitacolo', bm, VERNICE, VETRO, NERO, angolo=50)

# --- appoggiare i particolari sulla scocca
bm = bmesh.new()
bm.from_mesh(scocca.data)
bm.from_mesh(cupola.data)
TUTTO = BVHTree.FromBMesh(bm)
bm.free()
VERSI = {'su': Vector((0, 0, -1)), 'muso': Vector((0, 1, 0)), 'coda': Vector((0, -1, 0)), 'lato': Vector((-1, 0, 0))}


def tocca(p, verso, stacco):
    # p = (u, v): dall'alto x,y; da davanti e dietro x,z; di lato y,z
    u, v = p
    d = VERSI[verso]
    da = {'su': (u, v, 3), 'muso': (u, -4, v), 'coda': (u, 4, v), 'lato': (3, u, v)}[verso]
    punto, norm, _, _ = TUTTO.ray_cast(Vector(da), d)
    if punto is None:
        return None
    return punto + (norm if norm.dot(d) < 0 else -norm) * stacco


def toppa(nome, quattro, verso, mat, stacco=0.004, nu=8, nv=3, specchio=True, bordo=0.012):
    # quattro angoli visti da «verso»: una pezza che segue la scocca, col bordo che rientra
    bm = bmesh.new()
    (ax, ay), (bx, by), (cx, cy), (dx, dy) = quattro
    for s in (1, -1) if specchio else (1,):
        g = []
        for j in range(nv + 1):
            for i in range(nu + 1):
                u, v = i / nu, j / nv
                x = (ax * (1 - u) + bx * u) * (1 - v) + (dx * (1 - u) + cx * u) * v
                y = (ay * (1 - u) + by * u) * (1 - v) + (dy * (1 - u) + cy * u) * v
                p = tocca((x, y), verso, stacco)
                g.append(bm.verts.new((p.x * s, p.y, p.z)) if p else None)
        facce = []
        for j in range(nv):
            for i in range(nu):
                q = [g[j * (nu + 1) + i], g[j * (nu + 1) + i + 1], g[(j + 1) * (nu + 1) + i + 1], g[(j + 1) * (nu + 1) + i]]
                if all(q):
                    facce.append(bm.faces.new(q if s > 0 else q[::-1]))
        bm.normal_update()
        d = VERSI[verso]
        if sum(f.normal.dot(Vector((d.x * s, d.y, d.z))) for f in facce) > 0:
            bmesh.ops.reverse_faces(bm, faces=facce)
        lati = [e for e in bm.edges if e.is_boundary and e.link_faces[0] in set(facce)]
        r = bmesh.ops.extrude_edge_only(bm, edges=lati)
        bm.normal_update()
        for v in [v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)]:
            # il bordo scende dentro la scocca
            v.co += Vector((d.x * s, d.y, d.z)) * (stacco + bordo)
    return oggetto(nome, bm, mat, orienta=False)


def tubo(nome, linee, r, mat, lati=5, specchio=True):
    bm = bmesh.new()
    for s in (1, -1) if specchio else (1,):
        for linea in linee:
            punti = [Vector((p.x * s, p.y, p.z)) for p in linea]
            anelli = []
            for i, p in enumerate(punti):
                t = (punti[min(i + 1, len(punti) - 1)] - punti[max(i - 1, 0)]).normalized()
                u = t.cross(Vector((1, 0, 0)) if abs(t.x) < 0.8 else Vector((0, 0, 1))).normalized()
                w = t.cross(u)
                anelli.append([bm.verts.new(p + (u * math.cos(k * 2 * math.pi / lati) + w * math.sin(k * 2 * math.pi / lati)) * r) for k in range(lati)])
            for a, b in zip(anelli, anelli[1:]):
                for k in range(lati):
                    bm.faces.new((a[k], a[(k + 1) % lati], b[(k + 1) % lati], b[k]))
            bm.faces.new(anelli[0])
            bm.faces.new(anelli[-1])
    return oggetto(nome, bm, mat, angolo=80)


def fila(punti, verso, stacco, passi=6):
    ris = []
    for a, b in zip(punti, punti[1:]):
        for i in range(passi):
            ris.append(tocca((a[0] + (b[0] - a[0]) * i / passi, a[1] + (b[1] - a[1]) * i / passi), verso, stacco))
    ris.append(tocca(punti[-1], verso, stacco))
    return [p for p in ris if p]


def scatola(bm, centro, misure, gira=0.0, smussa=0.012):
    # gira: attorno all'asse x
    x, y, z = (m / 2 for m in misure)
    v = []
    for a, b, c in [(-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1), (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)]:
        py, pz = b * y, c * z
        v.append(bm.verts.new((centro[0] + a * x, centro[1] + py * math.cos(gira) - pz * math.sin(gira), centro[2] + py * math.sin(gira) + pz * math.cos(gira))))
    f = [bm.faces.new([v[i] for i in q]) for q in [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]]
    if smussa:
        bm.normal_update()  # senza le normali lo smusso esce storto
        bmesh.ops.bevel(bm, geom=list({e for q in f for e in q.edges}), offset=smussa, segments=2, affect='EDGES', clamp_overlap=True)


# fari a lama e luci dietro
toppa('contorno_fari', [(0.42, -2.13), (0.80, -1.80), (0.80, -1.62), (0.45, -2.01)], 'su', NERO, 0.003, 8, 3)
toppa('fari', [(0.46, -2.095), (0.775, -1.79), (0.775, -1.72), (0.48, -2.04)], 'su', FARO, 0.008, 8, 2)
toppa('fascia_dietro', [(-0.76, 0.62), (0.76, 0.62), (0.75, 0.80), (-0.75, 0.80)], 'coda', NERO, 0.006, 24, 4, specchio=False)
toppa('stop', [(0.22, 0.685), (0.72, 0.675), (0.72, 0.755), (0.22, 0.735)], 'coda', STOP, 0.012, 8, 1)
# bocche d'aria davanti, sul cofano, sui fianchi
toppa('bocca', [(-0.46, 0.225), (0.46, 0.225), (0.40, 0.375), (-0.40, 0.375)], 'muso', NERO, 0.007, 28, 8, specchio=False)
toppa('bocche_lato', [(0.54, 0.235), (0.74, 0.245), (0.72, 0.39), (0.58, 0.355)], 'muso', NERO, 0.007, 10, 8)
toppa('sfoghi_cofano', [(0.27, -1.36), (0.50, -1.22), (0.50, -1.10), (0.27, -1.20)], 'su', NERO, 0.004, 5, 2)
toppa('presa_fianco', [(0.62, 0.42), (0.80, 0.40), (0.83, 0.62), (0.76, 0.66)], 'lato', NERO, 0.004, 4, 3)
# striscia: cofano, tetto, coda
toppa('striscia_cofano', [(-0.15, -2.24), (0.15, -2.24), (0.15, -0.80), (-0.15, -0.80)], 'su', STRISCIA, 0.005, 6, 40, specchio=False)
toppa('striscia_tetto', [(-0.15, 0.05), (0.15, 0.05), (0.15, 1.10), (-0.15, 1.10)], 'su', STRISCIA, 0.005, 6, 24, specchio=False)
toppa('striscia_coda', [(-0.15, 1.94), (0.15, 1.94), (0.15, 2.17), (-0.15, 2.17)], 'su', STRISCIA, 0.005, 6, 6, specchio=False)
# porte e cofani
tubo(
    'fessure',
    [
        fila([(-0.44, 0.79), (-0.50, 0.55), (-0.44, 0.27), (0.44, 0.27), (0.60, 0.50), (0.61, 0.83)], 'lato', 0.0005),
        fila([(0.62, -0.86), (0.66, -1.30), (0.52, -1.90), (0.30, -2.12), (0.0, -2.16)], 'su', 0.0005, 8),
    ],
    0.0035,
    NERO,
    4,
)
bm = bmesh.new()
for s in (1, -1):
    p = tocca((0.42, 0.695), 'lato', 0.006)
    scatola(bm, (p.x * s, p.y, p.z), (0.016, 0.15, 0.022), smussa=0.005)
oggetto('maniglie', bm, NERO)
# bordo dei passaruota
archi = []
for y in (-A, B):
    r = PASSARUOTA + 0.012
    punti = [(y + r * math.cos(t), RAGGIO + 0.01 + r * math.sin(t)) for t in [math.radians(-18 + 216 * i / 26) for i in range(27)]]
    archi.append([p for p in (tocca(q, 'lato', 0.0) for q in punti) if p])
tubo('bordi_ruote', archi, 0.013, VERNICE, 6)

# labbro davanti, minigonne, estrattore, scarichi
bm = bmesh.new()
sotto, sopra = [], []
for i in range(25):
    x = -0.88 + 1.76 * i / 24
    y = pianta(x, -2.35)
    sotto.append((x, y, 0.105))
    sopra.append((x, y + 0.012, 0.135))
giri = []
for x, y, z in sotto:
    giri.append([bm.verts.new(c) for c in [(x, y, z), (x, y + 0.008, z + 0.028), (x, y + 0.42, z + 0.055), (x, y + 0.42, z)]])
for a, b in zip(giri, giri[1:]):
    for k in range(4):
        bm.faces.new((a[k], b[k], b[(k + 1) % 4], a[(k + 1) % 4]))
bm.faces.new(giri[0])
bm.faces.new(giri[-1])
for s in (1, -1):
    scatola(bm, (0.885 * s, 0.02, 0.135), (0.07, 1.62, 0.05), smussa=0.012)
    for x in (0.16, 0.36, 0.56):
        scatola(bm, (x * s, 2.09, 0.265), (0.014, 0.30, 0.15), 0.12, 0.004)
scatola(bm, (0, 2.06, 0.325), (1.56, 0.26, 0.03), 0.18, 0.008)
oggetto('appendici', bm, NERO)
toppa('estrattore', [(-0.70, 0.34), (0.70, 0.34), (0.66, 0.50), (-0.66, 0.50)], 'coda', NERO, 0.004, 16, 2, specchio=False)
bm = bmesh.new()
for s in (1, -1):
    for x in (0.40, 0.51):
        prof = [(0.030, 0.0), (0.045, 0.0), (0.045, 0.14), (0.030, 0.14)]
        c = []
        for r, y in [(0.036, 0.10), (0.036, 0.0), (0.045, 0.0), (0.045, 0.16)]:
            c.append([bm.verts.new((x * s + r * math.cos(t * math.pi / 8), 2.27 - y, 0.42 + r * math.sin(t * math.pi / 8))) for t in range(16)])
        for a, b in zip(c, c[1:]):
            for t in range(16):
                bm.faces.new((a[t], a[(t + 1) % 16], b[(t + 1) % 16], b[t]))
        bm.faces.new(c[0]).material_index = 1
oggetto('scarichi', bm, METALLO, NERO)

# alettone: profilo d'ala su due sostegni
bm = bmesh.new()
profilo = [(-0.15, 0.0), (-0.12, 0.022), (-0.03, 0.036), (0.08, 0.030), (0.16, 0.042), (0.158, 0.030), (0.06, 0.004), (-0.08, -0.010)]
ali = []
for i in range(13):
    x = -0.80 + 1.60 * i / 12
    k = (abs(x) / 0.80) ** 2
    ali.append([bm.verts.new((x, 2.04 + y + 0.03 * k, 1.10 + z - 0.018 * k)) for y, z in profilo])
for a, b in zip(ali, ali[1:]):
    for t in range(len(profilo)):
        u = (t + 1) % len(profilo)
        bm.faces.new((a[t], b[t], b[u], a[u]))
bm.faces.new(ali[0])
bm.faces.new(ali[-1])
for s in (1, -1):
    scatola(bm, (0.805 * s, 2.07, 1.085), (0.014, 0.34, 0.13), smussa=0.005)
    scatola(bm, (0.48 * s, 2.02, 0.99), (0.022, 0.11, 0.25), -0.10, 0.005)
oggetto('alettone', bm, NERO)

# specchietti
bm = bmesh.new()
bm2 = bmesh.new()
for s in (1, -1):
    scatola(bm, (0.93 * s, -0.36, 0.925), (0.19, 0.11, 0.105), smussa=0.035)
    scatola(bm2, (0.93 * s, -0.302, 0.925), (0.150, 0.006, 0.070), smussa=0)
    scatola(bm2, (0.80 * s, -0.355, 0.875), (0.16, 0.05, 0.022), smussa=0.006)
oggetto('specchietti', bm, VERNICE)
oggetto('specchietti_nero', bm2, NERO)


# --- ruota: gomma, cerchio a cinque razze doppie, disco. Esterno verso +X
def tornito(bm, prof, mat, lati=36):
    c = [[bm.verts.new((x, r * math.cos(t * 2 * math.pi / lati), r * math.sin(t * 2 * math.pi / lati))) for t in range(lati)] for x, r in prof]
    for a, b in zip(c, c[1:]):
        for t in range(lati):
            bm.faces.new((a[t], a[(t + 1) % lati], b[(t + 1) % lati], b[t])).material_index = mat


bm = bmesh.new()
R, L = RAGGIO, LARGA / 2
tornito(bm, [(-L + 0.02, 0.225), (-L, 0.25), (-L, R - 0.035), (-L + 0.025, R - 0.006), (-L + 0.05, R), (L - 0.05, R), (L - 0.025, R - 0.006), (L, R - 0.035), (L, 0.25), (L - 0.02, 0.225)], 0)
tornito(bm, [(-L + 0.02, 0.225), (-L + 0.03, 0.205), (0.02, 0.200), (L - 0.03, 0.212), (L - 0.012, 0.222), (L - 0.014, 0.232), (L - 0.03, 0.234)], 1)
tornito(bm, [(0.035, 0.07), (0.035, 0.165), (0.012, 0.165), (0.012, 0.07)], 2, 28)
tornito(bm, [(-0.03, 0.199), (-0.03, 0.02)], 3, 20)  # fondo scuro
tornito(bm, [(0.02, 0.055), (L - 0.03, 0.050), (L - 0.022, 0.030)], 1, 20)
tornito(bm, [(L - 0.022, 0.030), (L - 0.016, 0.026), (L - 0.016, 0.0005)], 4, 14)
for k in range(5):
    for d in (-0.16, 0.16):
        t = k * 2 * math.pi / 5
        v = []
        for r, larga, x in [(0.040, 0.013, L - 0.034), (0.130, 0.012, L - 0.040), (0.212, 0.015, L - 0.020)]:
            ang = t + d * (r / 0.212) ** 0.8
            for xx, w in [(x, 1), (x - 0.028, 1), (x - 0.028, -1), (x, -1)]:
                c, s = math.cos(ang), math.sin(ang)
                v.append(bm.verts.new((xx, r * c - w * larga * s, r * s + w * larga * c)))
        for q in (0, 4):
            for i in range(4):
                j = (i + 1) % 4
                bm.faces.new((v[q + i], v[q + j], v[q + 4 + j], v[q + 4 + i])).material_index = 1
ruota = oggetto('ruota_AS', bm, GOMMA, CERCHIO, METALLO, NERO, ORO)
for nome, s, y in [('ruota_AS', 1, -A), ('ruota_AD', -1, -A), ('ruota_PS', 1, B), ('ruota_PD', -1, B)]:
    o = ruota if nome == 'ruota_AS' else bpy.data.objects.new(nome, ruota.data)
    if o is not ruota:
        raccolta.objects.link(o)
    o.location = (s * CARR / 2, y, RAGGIO)
    o.rotation_euler.z = 0 if s > 0 else math.pi

# --- da guardare: pavimento, luci, telecamera (fuori dalla raccolta GT, non si esportano)
studio = bpy.data.collections.new('Studio')
scena.collection.children.link(studio)
me = bpy.data.meshes.new('pavimento')
me.from_pydata([(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [], [(0, 1, 2, 3)])
me.materials.append(materiale('studio_pavimento', (0.16, 0.16, 0.17), 0.55))
studio.objects.link(bpy.data.objects.new('pavimento', me))


def verso(o, bersaglio):
    o.rotation_euler = (Vector(bersaglio) - o.location).to_track_quat('-Z', 'Y').to_euler()


for nome, dove, watt, misura in [('luce_alta', (0, -0.5, 5), 230, 5), ('luce_muso', (4.5, -5, 2.6), 300, 2.5), ('luce_coda', (-4.5, 5, 2.8), 300, 2.5)]:
    l = bpy.data.lights.new(nome, 'AREA')
    l.energy, l.size = watt, misura
    o = bpy.data.objects.new(nome, l)
    o.location = dove
    studio.objects.link(o)
    verso(o, (0, 0, 0.5))
cam = bpy.data.objects.new('telecamera', bpy.data.cameras.new('telecamera'))
cam.data.lens = 50
cam.location = (4.6, -5.6, 1.9)
studio.objects.link(cam)
verso(cam, (0, 0, 0.5))
scena.camera = cam
scena.world = scena.world or bpy.data.worlds.new('mondo')
scena.world.use_nodes = True
scena.world.node_tree.nodes['Background'].inputs[0].default_value = (0.20, 0.22, 0.25, 1)

# aprendo il file si vede subito l'auto coi suoi colori
for schermo in bpy.data.screens:
    for area in schermo.areas:
        if area.type == 'VIEW_3D':
            sp = area.spaces[0]
            sp.shading.type = 'MATERIAL'
            sp.region_3d.view_perspective = 'PERSP'
            sp.region_3d.view_location = (0, 0, 0.5)
            sp.region_3d.view_distance = 7
            sp.region_3d.view_rotation = cam.rotation_euler.to_quaternion()

tri = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in raccolta.objects)
print('triangoli', tri, 'oggetti', len(raccolta.objects))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(QUI, 'gt-auto.blend'), compress=True)
