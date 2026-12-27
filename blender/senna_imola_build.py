# Oggetti tipici delle piste (docs/oggetti-piste.md): il monumento a Senna, Imola (parco dentro il Tamburello).
#   blender -b --factory-startup --python blender/senna_imola_build.py
# Scrive blender/senna-imola.blend. Seduto su un cubo di bronzo, mani sulle gambe, sguardo in basso; circa 2 m in tutto.
# Davanti verso -Y, terra a z = 0, metri.
import math
import os
import random
import sys

import bpy
import bmesh  # dopo bpy: senza Blender aperto (modulo di Python) prima non si trova
from mathutils import Matrix, Vector, noise

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
from kart_attrezzi import Pezzo, luce_e_camera, materiale, pulisci, raccolta, scritta, srgb  # noqa: E402

SEGNO = (-1, 1)
S = 1.14  # piano su cui è seduto
caso = random.Random(5)
pulisci()
sc = bpy.context.scene
MON = raccolta('Monumento a Senna')
BRONZO = materiale('senna_bronzo', '#6b4a2e', 0.5, 0.8, vertici=True)
CUBO = materiale('senna_cubo', '#54402e', 0.5, 0.8)
RILIEVO = materiale('senna_rilievi', '#8a6640', 0.36, 0.9)
PIETRA = materiale('senna_pietra', '#a8a49a', 0.9)


# una palla sola, copiata: crearla ogni volta con bmesh rallenta sempre di più
_b = bmesh.new()
bmesh.ops.create_icosphere(_b, subdivisions=2, radius=1)
PALLA_V, PALLA_F = [v.co.copy() for v in _b.verts], [[v.index for v in f.verts] for f in _b.faces]
_b.free()


class Creta:
    """Palle e catene di palle che poi diventano una pelle sola."""

    def __init__(self, M=None):
        self.v, self.f, self.M = [], [], M or Matrix()

    def palla(self, p, r, rot=None):
        r = r if isinstance(r, tuple) else (r, r, r)
        k = len(self.v)
        for w in PALLA_V:
            q = Vector((w.x * r[0], w.y * r[1], w.z * r[2]))
            self.v.append(self.M @ (Vector(p) + (rot @ q if rot else q)))
        self.f += [[k + i for i in f] for f in PALLA_F]
        return self

    def catena(self, *punti):  # (x, y, z, raggio) o (x, y, z, rx, ry, rz)
        for a, b in zip(punti, punti[1:]):
            ra, rb = (Vector(p[3:] if len(p) == 6 else (p[3],) * 3) for p in (a, b))
            pa, pb = Vector(a[:3]), Vector(b[:3])
            n = max(2, int((pb - pa).length / (min(*ra, *rb) * 0.3)))
            for i in range(n + 1):
                self.palla(pa.lerp(pb, i / n), tuple(ra.lerp(rb, i / n)))
        return self

    def pelle(self, passo, liscia, triangoli, muovi=None):
        me = bpy.data.meshes.new('creta')
        me.from_pydata(self.v, [], self.f)
        o = bpy.data.objects.new('creta', me)
        sc.collection.objects.link(o)

        def applica():
            m = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
            o.modifiers.clear()
            o.data = m

        r = o.modifiers.new('r', 'REMESH')
        r.mode, r.voxel_size = 'VOXEL', passo
        s = o.modifiers.new('s', 'SMOOTH')
        s.factor, s.iterations = 0.5, liscia
        applica()
        if muovi:
            norme = [v.normal.copy() for v in o.data.vertices]
            for v, n in zip(o.data.vertices, norme):
                v.co += n * muovi(v.co)
        o.modifiers.new('t', 'TRIANGULATE')
        d = o.modifiers.new('d', 'DECIMATE')
        d.ratio = min(1, triangoli / (2 * len(o.data.polygons)))
        applica()
        m = o.data
        bpy.data.objects.remove(o)
        return m


def bronzo(me, nome):
    # chiaro dove la mano e la pioggia lucidano (sporgenze), scuro e un po' verde nelle pieghe
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.normal_update()
    curva = []
    for v in bm.verts:
        vicini = [e.other_vert(v).co for e in v.link_edges]
        m = sum(vicini, Vector()) / max(1, len(vicini))
        lato = sum((q - v.co).length for q in vicini) / max(1, len(vicini)) or 1
        curva.append((v.co - m).dot(v.normal) / lato)
    for _ in range(2):
        curva = [(curva[v.index] + sum(curva[e.other_vert(v).index] for e in v.link_edges)) / (1 + len(v.link_edges))
                 for v in bm.verts]
    chiaro, medio, verde = (Vector(srgb(c)) for c in ('#a97c4c', '#6a4a30', '#3c4a3c'))
    colori = []
    for v, c in zip(bm.verts, curva):
        t = max(-1, min(1, c * 5))
        colori.append((*(medio.lerp(chiaro, t) if t > 0 else medio.lerp(verde, -t * 0.8)), 1))
    bm.to_mesh(me)
    bm.free()
    a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    a.data.foreach_set('color', [x for c in colori for x in c])
    me.materials.clear()
    me.materials.append(BRONZO)
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.name = nome
    o = bpy.data.objects.new(nome, me)
    MON.objects.link(o)
    return o


# ---------------------------------------------------------------- il corpo in tuta
c = Creta()
c.catena((0, 0.09, S + 0.10, 0.178, 0.13, 0.10), (0, 0.08, S + 0.2, 0.168, 0.122, 0.09),
         (0, 0.045, S + 0.33, 0.172, 0.122, 0.09), (0, 0.005, S + 0.44, 0.184, 0.122, 0.09),
         (0, -0.02, S + 0.51, 0.165, 0.1, 0.07))
c.catena((-0.2, -0.025, S + 0.515, 0.07), (-0.07, -0.025, S + 0.575, 0.058), (0.07, -0.025, S + 0.575, 0.058),
         (0.2, -0.025, S + 0.515, 0.07))  # spalle un po' cadenti
c.catena((0, -0.04, S + 0.56, 0.064), (0, -0.08, S + 0.62, 0.057), (0, -0.115, S + 0.67, 0.055))  # collo
c.catena((-0.06, -0.045, S + 0.47, 0.085), (0.06, -0.045, S + 0.47, 0.085))
c.catena((-0.05, -0.03, S + 0.38, 0.09), (0.05, -0.03, S + 0.38, 0.09))
c.catena((-0.05, 0.02, S + 0.26, 0.09), (0.05, 0.02, S + 0.26, 0.09))  # davanti pieno e piatto: è stoffa, non pelle
for l in SEGNO:
    # braccia: gomiti larghi, avambracci che scendono sulle cosce
    c.catena((l * 0.212, -0.02, S + 0.505, 0.073), (l * 0.262, -0.02, S + 0.39, 0.066), (l * 0.293, -0.05, S + 0.275, 0.059))
    c.catena((l * 0.293, -0.05, S + 0.275, 0.059), (l * 0.243, -0.16, S + 0.238, 0.054), (l * 0.187, -0.28, S + 0.208, 0.041))
    # gambe: cosce sul piano, polpacci giù davanti al cubo; una appena più avanti
    a = 0.02 * l
    c.catena((l * 0.09, 0.05, S + 0.095, 0.098), (l * 0.12, -0.16, S + 0.1, 0.092), (l * 0.145, -0.37, S + 0.092, 0.072),
             (l * 0.15, -0.445 + a, S + 0.07, 0.069))
    c.catena((l * 0.15, -0.45 + a, S + 0.06, 0.069), (l * 0.145, -0.475 + a, S - 0.09, 0.064),
             (l * 0.135, -0.485 + a, S - 0.22, 0.05), (l * 0.13, -0.49 + a, S - 0.32, 0.045))
GIUNTI = [(Vector((l * 0.285, -0.06, S + 0.27)), 0.13) for l in SEGNO] + \
         [(Vector((l * 0.15, -0.44, S + 0.05)), 0.15) for l in SEGNO] + \
         [(Vector((l * 0.1, -0.02, S + 0.15)), 0.17) for l in SEGNO] + \
         [(Vector((l * 0.13, -0.48, S - 0.26)), 0.13) for l in SEGNO] + [(Vector((0, -0.05, S + 0.26)), 0.16)]


def pieghe(p):
    # pieghe della tuta: creste sottili, più forti dove il corpo si piega; niente sul collo
    if p.z > S + 0.575:
        return 0
    f = 0.25 + sum(math.exp(-((p - g).length / r) ** 2) for g, r in GIUNTI)
    q = Vector((p.x * 9 + p.z * 5, p.y * 9, p.z * 26 + p.y * 9))
    return ((1 - abs(noise.noise(q)) * 2.6) * 0.0095 - 0.003) * min(f, 1.2)


corpo = bronzo(c.pelle(0.008, 7, 11000, pieghe), 'senna_corpo')

# ---------------------------------------------------------------- mani appoggiate sulle cosce
for l in SEGNO:
    M = Matrix.Translation((l * 0.172, -0.315, S + 0.197)) @ Matrix.Rotation(math.radians(-13 * l), 4, 'Z') @ \
        Matrix.Rotation(math.radians(9), 4, 'X')
    h = Creta(M)
    h.catena((0, 0.03, 0, 0.031, 0.025, 0.024), (0, -0.015, 0.0, 0.037, 0.03, 0.019), (0, -0.055, -0.002, 0.042, 0.02, 0.016))
    for i, lungo in enumerate((0.066, 0.076, 0.071, 0.054)):
        x = (-0.031 + i * 0.0207) * -l  # l'indice verso l'interno
        a = x * 0.32
        h.catena((x, -0.06, 0.001, 0.0105), (x + a * 0.4, -0.06 - lungo * 0.5, 0.004, 0.0098),
                 (x + a * 0.8, -0.06 - lungo, -0.013, 0.0083))
    h.catena((-l * 0.027, -0.005, -0.004, 0.0135), (-l * 0.052, -0.04, -0.008, 0.0125), (-l * 0.06, -0.075, -0.014, 0.0098))
    bronzo(h.pelle(0.0032, 3, 1500), 'senna_mano_' + ('sin' if l > 0 else 'des'))

# ---------------------------------------------------------------- la testa, china
TESTA = Matrix.Translation((0, -0.142, S + 0.742)) @ Matrix.Rotation(math.radians(30), 4, 'X') @ Matrix.Scale(1.1, 4)
t = Creta(TESTA)
t.palla((0, 0.018, 0.036), (0.072, 0.092, 0.082)).palla((0, -0.02, 0.03), (0.065, 0.067, 0.062))
t.palla((0, -0.028, -0.03), (0.058, 0.059, 0.068))
t.palla((0, -0.034, -0.072), (0.046, 0.046, 0.034))
t.catena((-0.041, -0.008, -0.064, 0.015), (-0.03, -0.045, -0.089, 0.015), (0, -0.066, -0.098, 0.017),
         (0.03, -0.045, -0.089, 0.015), (0.041, -0.008, -0.064, 0.015))  # mandibola
t.palla((0, -0.0775, -0.098), (0.017, 0.013, 0.013))  # mento
t.catena((0, 0.012, -0.05, 0.05), (0, 0.008, -0.1, 0.048))  # attacco del collo
# naso lungo e dritto, un po' importante
t.catena((0, -0.0835, 0.02, 0.0085), (0, -0.0945, -0.008, 0.0095), (0, -0.1025, -0.029, 0.012))
t.palla((0, -0.0745, -0.004), (0.0135, 0.022, 0.03)).palla((0, -0.082, -0.0275), (0.0175, 0.02, 0.0135))
t.palla((0, -0.058, -0.056), (0.036, 0.034, 0.02))
t.palla((0, -0.0895, -0.0585), (0.022, 0.0085, 0.0058)).palla((0, -0.0875, -0.0705), (0.0185, 0.0092, 0.0072))  # labbra
for l in SEGNO:
    t.palla((l * 0.0125, -0.092, -0.033), (0.009, 0.01, 0.0085))
    t.catena((l * 0.012, -0.082, 0.024, 0.0095), (l * 0.032, -0.0775, 0.029, 0.0095), (l * 0.05, -0.0595, 0.022, 0.0095))
    t.palla((l * 0.036, -0.054, -0.019), (0.02, 0.02, 0.018))  # zigomi
    t.palla((l * 0.0295, -0.0705, 0.0045), (0.014, 0.0105, 0.0095))  # palpebre abbassate
    t.catena((l * 0.072, 0.012, 0.014, 0.0095), (l * 0.079, 0.022, 0.019, 0.0078), (l * 0.08, 0.026, 0.0, 0.0078),
             (l * 0.073, 0.013, -0.024, 0.0078))  # orecchie
bronzo(t.pelle(0.0028, 10, 7000), 'senna_testa')

# capelli mossi, folti, con la riga da una parte: ciocche a onde che partono dalla riga
k = Creta(TESTA)
k.palla((0, 0.03, 0.05), (0.08, 0.094, 0.082))
k.palla((0, 0.04, 0.012), (0.068, 0.07, 0.055))
k.palla((0, 0.0, 0.082), (0.066, 0.074, 0.044))
for i in range(520):
    g = caso.uniform(0, 2 * math.pi)
    alto = caso.uniform(-0.45, 1.0)
    davanti = -math.cos(g)  # -1 davanti … 1 dietro
    if davanti < 0.05 and alto < 0.62 or alto < -0.1 and davanti < 0.45:
        continue  # la fronte e il viso restano liberi
    e = math.sqrt(max(0, 1 - alto * alto))
    n = Vector((math.sin(g) * e, davanti * e, alto))
    p = Vector((n.x * 0.079, 0.026 + n.y * 0.096, 0.05 + n.z * 0.08))
    giu = Vector((n.x + (0.5 if n.x > -0.3 else -0.5) * alto, n.y * 0.7 + 0.15, -0.9 + alto * 0.7))
    giu = (giu - n * giu.dot(n)).normalized()
    lato = n.cross(giu)
    fase, lungo = caso.uniform(0, 6.28), caso.uniform(0.026, 0.04)
    pp = []
    for j in range(5):
        u = j / 4
        q = p + giu * lungo * u + lato * math.sin(fase + u * 4.5) * 0.007
        d = Vector((q.x / 0.079, (q.y - 0.026) / 0.096, (q.z - 0.05) / 0.08))
        d.normalize()  # sempre appoggiate alla testa
        q = Vector((d.x * 0.083, 0.026 + d.y * 0.1, 0.05 + d.z * 0.0855))
        pp.append((*q, 0.0082 * (1 - 0.35 * u)))
    k.catena(*pp)
for l in SEGNO:
    k.catena((l * 0.073, -0.012, 0.035, 0.009), (l * 0.075, -0.006, 0.008, 0.007), (l * 0.072, -0.004, -0.016, 0.004))  # basette
for i in range(26):  # il ciuffo mosso, pettinato di lato dalla riga (a sinistra di chi guarda la nuca)
    u = i / 25
    x0 = 0.035 - 0.02 * (i % 3)
    x1 = 0.052 - 0.112 * u
    k.catena((x0 * 0.6, -0.012, 0.124, 0.0105), ((x0 + x1) / 2 + 0.004 * (-1) ** i, -0.05 + abs(x1) * 0.35, 0.113, 0.011),
             (x1, -0.068 + abs(x1) * 0.55, 0.09 - 0.003 * (i % 4), 0.0085))
bronzo(k.pelle(0.003, 5, 8000), 'senna_capelli')

# ---------------------------------------------------------------- colletto, cintura, polsini, scarpe
acc = Creta()


def fascia(centro, rx, ry, r, inclina=0.0, n=40, alta=1.0):
    for i in range(n):
        g = 2 * math.pi * i / n
        y = math.sin(g) * ry
        acc.palla((centro[0] + math.cos(g) * rx, centro[1] + y, centro[2] + y * inclina), (r, r, r * alta))


fascia((0, -0.062, S + 0.597), 0.067, 0.066, 0.0065, 0.45, 60, 2.6)
# cuciture appoggiate sulla stoffa: si cerca la pelle del corpo da fuori verso dentro
from mathutils.bvhtree import BVHTree  # noqa: E402
_m = bmesh.new()
_m.from_mesh(corpo.data)
PELLE = BVHTree.FromBMesh(_m)


def cucitura(punti, r=0.0042, dentro=None, passo=0.006):
    # punti: (da dove si guarda, verso dove)
    for (a0, b0), (a1, b1) in zip(punti, punti[1:]):
        a0, b0, a1, b1 = map(Vector, (a0, b0, a1, b1))
        n = max(2, int(max((a1 - a0).length, (b1 - b0).length) / passo))
        for i in range(n + 1):
            a, b = a0.lerp(a1, i / n), b0.lerp(b1, i / n)
            q, *_ = PELLE.ray_cast(a, (b - a).normalized())
            if q:
                acc.palla(q, r)


for x in (-0.008, 0.008):  # cerniera davanti, dal collo alla vita
    cucitura([((x, -1, S + 0.565), (x, 0, S + 0.565)), ((x, -1, S + 0.2), (x, 0, S + 0.2))], 0.0036)
for z, r in ((S + 0.205, 0.0045), (S + 0.24, 0.0045)):  # cintura
    cucitura([((math.cos(g) * 1.0, 0.07 + math.sin(g), z), (0, 0.07, z)) for g in (2 * math.pi * i / 48 for i in range(49))], r)
for x0, x1 in ((-0.036, -0.028), (0.028, 0.036)):  # fibbia
    cucitura([((x0, -1, S + 0.205), (x0, 0, S + 0.205)), ((x0, -1, S + 0.24), (x0, 0, S + 0.24))], 0.006)
for l in SEGNO:
    # carré sul petto e sulla schiena, spallina, attaccatura della manica
    for y in (-1, 1):
        cucitura([((l * 0.012, y, S + 0.44), (l * 0.012, 0, S + 0.44)), ((l * 0.165, y, S + 0.475), (l * 0.165, 0, S + 0.475))])
    for x in (0.1, 0.145):
        cucitura([((l * x, -0.075, S + 1), (l * x, -0.075, S)), ((l * x, 0.0, S + 1), (l * x, 0.0, S))])
    cucitura([((l * 0.2, -1, S + 0.41), (l * 0.2, 0, S + 0.41)), ((l * 0.185, -1, S + 0.5), (l * 0.185, 0, S + 0.5)),
              ((l * 0.185, -0.6, S + 1), (l * 0.185, -0.03, S + 0.5)), ((l * 0.185, 0.6, S + 1), (l * 0.185, -0.03, S + 0.5)),
              ((l * 0.185, 1, S + 0.5), (l * 0.185, 0, S + 0.5)), ((l * 0.2, 1, S + 0.41), (l * 0.2, 0, S + 0.41))])
    # riga lungo la gamba, di fuori
    cucitura([((l, 0.06, S + 0.1), (0, 0.06, S + 0.1)), ((l, -0.38, S + 0.09), (0, -0.38, S + 0.09)),
              ((l, -0.45, S + 0.03), (0, -0.45, S + 0.03)), ((l, -0.485, S - 0.3), (0, -0.485, S - 0.3))])
_m.free()
for l in SEGNO:
    a = 0.02 * l
    # scarpette alte da pilota, con la suola, che pendono appena in avanti
    acc.catena((l * 0.13, -0.49 + a, S - 0.3, 0.043, 0.047, 0.03), (l * 0.13, -0.49 + a, S - 0.375, 0.04, 0.046, 0.034),
               (l * 0.131, -0.497 + a, S - 0.415, 0.038, 0.05, 0.03))
    acc.catena((l * 0.131, -0.485 + a, S - 0.425, 0.035, 0.045, 0.026), (l * 0.137, -0.56 + a, S - 0.437, 0.041, 0.045, 0.024),
               (l * 0.144, -0.645 + a, S - 0.455, 0.041, 0.042, 0.019))
    fascia((l * 0.13, -0.49 + a, S - 0.318), 0.047, 0.05, 0.007, 0, 30, 1.5)
    for j in range(4):  # lacci
        y, z = -0.548 - j * 0.02 + a, S - 0.402 - j * 0.0055
        acc.catena((l * 0.137 - 0.02, y, z - 0.004, 0.0042), (l * 0.137 + 0.02, y, z - 0.004, 0.0042))
bronzo(acc.pelle(0.0032, 2, 9000), 'senna_scarpe_cuciture')

# ---------------------------------------------------------------- il cubo di bronzo: tre rilievi e la scritta
LATO, Y0 = 0.98, 0.1  # il cubo sta sotto, le gambe pendono davanti
BASSO = S - LATO
cubo = Pezzo()
cubo.scatola((0, Y0, BASSO + LATO / 2), (LATO, LATO, LATO), CUBO, smusso=0.012)
MEZZO = LATO / 2
FACCE = {  # centro, destra e fuori di ogni faccia
    'davanti': (Vector((0, Y0 - MEZZO, 0)), Vector((1, 0, 0)), Vector((0, -1, 0))),
    'destra': (Vector((MEZZO, Y0, 0)), Vector((0, 1, 0)), Vector((1, 0, 0))),
    'sinistra': (Vector((-MEZZO, Y0, 0)), Vector((0, -1, 0)), Vector((-1, 0, 0))),
    'dietro': (Vector((0, Y0 + MEZZO, 0)), Vector((-1, 0, 0)), Vector((0, 1, 0)))}
CENTRO_Z = BASSO + LATO / 2
ril = Pezzo()


def sagoma(faccia, punti, fuori, sotto=-0.005):
    # disegno piatto che sporge dalla faccia; x a destra e y in su dal centro
    c, d, n = FACCE[faccia]
    base = c + Vector((0, 0, CENTRO_Z))
    giu, su = ([base + d * x + Vector((0, 0, y)) + n * h for x, y in punti] for h in (sotto, fuori))
    m = len(punti)
    ril.aggiungi(su + giu, [list(range(m))] + [[m + i, m + (i + 1) % m, (i + 1) % m, i] for i in range(m)], RILIEVO)


def cerchio(x, y, r, n=28, rx=1.0):
    return [(x + math.cos(2 * math.pi * i / n) * r * rx, y + math.sin(2 * math.pi * i / n) * r) for i in range(n)]


def riquadro(f):
    for x, y, w, h in ((0, 0.42, 0.88, 0.02), (0, -0.42, 0.88, 0.02), (-0.43, 0, 0.02, 0.82), (0.43, 0, 0.02, 0.82)):
        sagoma(f, [(x - w / 2, y - h / 2), (x + w / 2, y - h / 2), (x + w / 2, y + h / 2), (x - w / 2, y + h / 2)], 0.012)


# una monoposto di allora, di fianco
riquadro('destra')
sagoma('destra', [(-0.37, -0.1), (0.31, -0.1), (0.33, 0.02), (0.2, 0.05), (0.13, 0.13), (0.09, 0.14), (0.05, 0.05),
                  (-0.08, 0.035), (-0.3, -0.045), (-0.37, -0.075)], 0.016)
sagoma('destra', cerchio(0.02, 0.075, 0.04), 0.026)
sagoma('destra', [(0.27, 0.12), (0.38, 0.12), (0.38, 0.15), (0.27, 0.15)], 0.022)
sagoma('destra', [(0.33, 0.0), (0.355, 0.0), (0.355, 0.13), (0.33, 0.13)], 0.018)
sagoma('destra', [(-0.39, -0.115), (-0.29, -0.115), (-0.29, -0.09), (-0.39, -0.085)], 0.024)
for x, r in ((-0.21, 0.085), (0.25, 0.092)):
    sagoma('destra', cerchio(x, -0.085, r), 0.03)
    sagoma('destra', cerchio(x, -0.085, r * 0.52), 0.036)
for i in range(4):
    y = -0.2 - i * 0.035
    sagoma('destra', [(-0.36 + i * 0.05, y), (0.36, y), (0.36, y + 0.009), (-0.36 + i * 0.05, y + 0.009)], 0.009)
# il casco, di fianco
riquadro('sinistra')
sagoma('sinistra', [(-0.2, -0.16), (-0.02, -0.21), (0.16, -0.19), (0.235, -0.06), (0.245, 0.06), (0.2, 0.18), (0.1, 0.255),
                    (-0.03, 0.27), (-0.15, 0.225), (-0.22, 0.13), (-0.245, 0.02), (-0.27, -0.07), (-0.265, -0.13)], 0.018)
sagoma('sinistra', [(-0.24, 0.01), (0.05, 0.02), (0.075, 0.06), (0.05, 0.12), (-0.205, 0.125)], 0.03)
sagoma('sinistra', cerchio(0.085, 0.045, 0.022), 0.036)
for y in (0.165, -0.055):
    sagoma('sinistra', [(-0.2 if y > 0 else -0.255, y), (0.205 if y > 0 else 0.232, y),
                        (0.195 if y > 0 else 0.237, y + 0.022), (-0.185 if y > 0 else -0.25, y + 0.022)], 0.026)
# la vittoria: il podio e lui col braccio alzato
riquadro('dietro')
for x, h in ((-0.2, 0.1), (0, 0.17), (0.2, 0.06)):
    sagoma('dietro', [(x - 0.095, -0.36), (x + 0.095, -0.36), (x + 0.095, -0.36 + h), (x - 0.095, -0.36 + h)], 0.016)
sagoma('dietro', [(-0.055, -0.19), (-0.012, -0.19), (0, -0.05), (0.012, -0.19), (0.055, -0.19), (0.052, 0.0), (0.06, 0.09),
                  (0.105, 0.2), (0.082, 0.21), (0.035, 0.135), (-0.035, 0.135), (-0.09, 0.05), (-0.075, -0.03),
                  (-0.05, 0.02), (-0.048, -0.02)], 0.022)
sagoma('dietro', cerchio(0, 0.178, 0.034), 0.026)
sagoma('dietro', [(0.085, 0.2), (0.097, 0.2), (0.155, 0.37), (0.143, 0.37)], 0.018)
sagoma('dietro', [(0.143, 0.37), (0.115, 0.27), (-0.02, 0.255), (-0.09, 0.285), (-0.06, 0.375), (0.04, 0.35)], 0.014)
cubo.oggetto('cubo', MON, liscio=30)
o = ril.oggetto('cubo_rilievi', MON, liscio=0)
# la scritta sta in basso, sotto i piedi
for testo, z, alto in (('AYRTON SENNA', BASSO + 0.2, 0.085), ('1960 - 1994', BASSO + 0.085, 0.05)):
    scritta('scritta_' + testo.split()[0].lower(), testo, RILIEVO, MON, (0, Y0 - MEZZO - 0.004, z), (math.pi / 2, 0, 0),
            alto, 0.86, spessore=0.007)

# ---------------------------------------------------------------- la base di pietra e gli omaggi (un oggetto a parte)
pietra = Pezzo()
pietra.scatola((0, 0.02, 0.1), (1.75, 1.75, 0.13), PIETRA, smusso=0.015)
pietra.scatola((0, 0.02, 0.01), (2.25, 2.25, 0.09), PIETRA, smusso=0.015)
pietra.oggetto('base_pietra', MON, liscio=30)
om = Pezzo()
FIORI = [materiale('fiore_' + n, x, 0.7) for n, x in (('rosso', '#c4202c'), ('giallo', '#f3c62b'), ('bianco', '#f2efe6'))]
FOGLIE, ASTA = materiale('foglie', '#3f7a35', 0.8), materiale('asta', '#d8d4c8', 0.6)
VERDE, GIALLO, BLU = (materiale('brasile_' + n, x, 0.75) for n, x in
                      (('verde', '#12964a'), ('giallo', '#f7d417'), ('blu', '#1d3c8c')))
Z = 0.165
for x, y, gira, f in ((-0.68, -0.62, 0.5, 0), (-0.32, -0.74, -0.2, 1), (0.55, -0.74, -0.6, 2), (0.3, -0.76, 0.3, 0)):
    R = Matrix.Translation((x, y, Z)) @ Matrix.Rotation(gira, 4, 'Z')
    for i in range(7):
        a = (i - 3) * 0.09
        cima = R @ Vector((math.sin(a) * 0.24, 0.16 - math.cos(a) * 0.28, 0.035 + 0.022 * (i % 3)))
        om.tubo([R @ Vector((0, 0.16, 0.02)), cima], 0.005, FOGLIE, 4)
        om.sfera(cima, (0.03, 0.03, 0.024), FIORI[f if i % 3 else 2], 1)
        om.sfera(cima.lerp(R @ Vector((0, 0.16, 0.02)), 0.3), (0.022, 0.03, 0.01), FOGLIE, 1)
for x, y, gira in ((-0.74, -0.52, 0.25), (0.62, -0.5, -0.3)):  # due bandierine del Brasile
    om.tubo([(x, y, 0.1), (x, y, 0.86)], 0.007, ASTA, 6)
    d, n = Vector((math.cos(gira), math.sin(gira), 0)), Vector((-math.sin(gira), math.cos(gira), 0))

    def telo(u, v, h):  # u lungo, v alto (0-1), con l'onda
        return Vector((x, y, 0.58)) + d * u * 0.38 + Vector((0, 0, v * 0.27)) + n * (math.sin(u * 7) * 0.018 * u + h)

    G = 10
    om.aggiungi([telo(i / G, j, 0) for i in range(G + 1) for j in (0, 1)],
                [[2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1] for i in range(G)], VERDE)
    for h in (0.003, -0.003):
        V = [telo(0.08 + 0.84 * i / G, 0.5 + s * 0.4 * (1 - abs(2 * i / G - 1)), h) for i in range(G + 1) for s in (-1, 1)]
        om.aggiungi(V, [[2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1] for i in range(G)], GIALLO)
        om.aggiungi([telo(0.5 + px * 0.17, 0.5 + py * 0.24, h * 1.9) for px, py in cerchio(0, 0, 1, 16)], [list(range(16))], BLU)
om.oggetto('omaggi', MON, liscio=30)

# ---------------------------------------------------------------- vista
luce_e_camera((-1.75, -3.6, 1.5), (0.08, -0.05, 1.03), lente=42, forza=3.6, cielo='#b5d0e6', cielo_forza=0.9, inclina=(46, 0, -42))
vista = bpy.data.collections['Vista']
Pezzo().aggiungi([(-60, -60, -0.02), (60, -60, -0.02), (60, 60, -0.02), (-60, 60, -0.02)], [[0, 1, 2, 3]],
                 materiale('prato', '#6f8f4e', 0.95)).oggetto('prato', vista)
uomo, stoffa, px, py = Pezzo(), materiale('persona', '#2d4d7c', 0.8), 1.75, 0.5
for l in SEGNO:
    uomo.tubo([(px + l * 0.11, py, 0), (px + l * 0.09, py, 0.85)], 0.085, stoffa)
    uomo.tubo([(px + l * 0.23, py, 1.42), (px + l * 0.3, py, 0.85)], 0.055, stoffa)
uomo.sfera((px, py, 1.15), (0.22, 0.14, 0.36), stoffa, 2).sfera((px, py, 1.63), (0.1, 0.11, 0.125), stoffa, 2)
uomo.oggetto('persona_1m75', vista)

tri = {}
for o in MON.objects:
    o.data.calc_loop_triangles()
    tri[o.name] = len(o.data.loop_triangles)
print('triangoli', sum(tri.values()), tri, 'alta', round(max((o.matrix_world @ v.co).z for o in MON.objects for v in o.data.vertices), 2))
for schermo in bpy.data.screens:
    for area in schermo.areas:
        if area.type == 'VIEW_3D':
            area.spaces[0].shading.type = 'MATERIAL'
            area.spaces[0].region_3d.view_perspective = 'CAMERA'
            area.spaces[0].clip_start = 0.01
if '--prova' not in sys.argv:
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(QUI, 'senna-imola.blend'), compress=True)
