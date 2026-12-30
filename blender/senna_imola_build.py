# Oggetti tipici delle piste (docs/oggetti-piste.md): il monumento a Senna, Imola (parco dentro il Tamburello).
#   blender -b --factory-startup --python blender/senna_imola_build.py
# Scrive blender/senna-imola.blend. Rifatto guardando le foto della statua vera di Stefano Pierotti: seduto su un blocco
# irregolare di bronzo coi rilievi, mani giunte, caviglie incrociate, testa china. Davanti verso -Y, terra a z = 0, metri.
import math
import os
import random
import sys

import bpy
import bmesh  # dopo bpy: senza Blender aperto (modulo di Python) prima non si trova
from mathutils import Matrix, Vector, noise
from mathutils.bvhtree import BVHTree

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
from kart_attrezzi import Pezzo, luce_e_camera, materiale, pulisci, raccolta, srgb  # noqa: E402

SEGNO = (-1, 1)
PIETRA_ALTA, BLOCCO_ALTO = 0.42, 1.2
S = PIETRA_ALTA + BLOCCO_ALTO  # piano su cui è seduto
AVANTI = Matrix.Translation((0, -0.075, 0))  # il corpo sta sul bordo davanti del blocco
caso = random.Random(5)
pulisci()
sc = bpy.context.scene
MON = raccolta('Monumento a Senna')
BRONZO = materiale('senna_bronzo', '#6b4a2e', 0.46, 0.75, vertici=True)
PIETRA = materiale('senna_pietra', '#3f4a48', 0.55)
INCISO = materiale('senna_inciso', '#2a2019', 0.7, 0.5)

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

    def dosso(self, x, z, rx, rz, alto):
        return self.palla((x, 0.0, z), (rx, alto, rz))

    def catena(self, *punti):  # (x, y, z, raggio) o (x, y, z, rx, ry, rz)
        for a, b in zip(punti, punti[1:]):
            ra, rb = (Vector(p[3:] if len(p) == 6 else (p[3],) * 3) for p in (a, b))
            pa, pb = Vector(a[:3]), Vector(b[:3])
            n = max(2, int((pb - pa).length / (min(*ra, *rb) * 0.3)))
            for i in range(n + 1):
                self.palla(pa.lerp(pb, i / n), tuple(ra.lerp(rb, i / n)))
        return self

    def pelle(self, passo, liscia, triangoli, muovi=None, dopo=None):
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
                s = muovi(v.co, n)
                v.co += s if isinstance(s, Vector) else n * s
        o.modifiers.new('t', 'TRIANGULATE')
        d = o.modifiers.new('d', 'DECIMATE')
        d.ratio = min(1, triangoli / (2 * len(o.data.polygons)))
        applica()
        m = o.data
        if dopo:
            m.transform(dopo)
        bpy.data.objects.remove(o)
        return m


def bronzo(me, nome, scuro=0.8):
    # bronzo vecchio: sporgenze lucidate, pieghe scure, colature verdi dove l'acqua si ferma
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
    curva = [(curva[v.index] + sum(curva[e.other_vert(v).index] for e in v.link_edges)) / (1 + len(v.link_edges))
             for v in bm.verts]
    chiaro, medio, fondo, verde = (Vector(srgb(c)) for c in ('#a87d50', '#68492f', '#35281e', '#5c7f70'))
    colori = []
    for v, c in zip(bm.verts, curva):
        t = max(-1, min(1, c * 4.5))
        k = medio.lerp(chiaro, t) if t > 0 else medio.lerp(fondo, -t)
        w = v.co
        macchia = noise.noise(Vector((w.x * 9, w.y * 9, w.z * 3.2))) + 0.5 * noise.noise(w * 31)
        k = k.lerp(verde, max(0, min(0.55, (macchia - 0.22) * 1.3)) * (0.5 if t > 0.3 else 1))
        colori += [*(k * scuro), 1]
    bm.to_mesh(me)
    bm.free()
    a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    a.data.foreach_set('color', colori)
    me.materials.clear()
    me.materials.append(BRONZO)
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.name = nome
    o = bpy.data.objects.new(nome, me)
    MON.objects.link(o)
    o.modifiers.new('normali', 'WEIGHTED_NORMAL').weight = 80
    m = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    o.modifiers.clear()
    o.data = m
    m.name = nome
    return o


# ---------------------------------------------------------------- il corpo: tuta morbida, mani in grembo
c = Creta(AVANTI)
c.catena((0, 0.09, S + 0.10, 0.182, 0.135, 0.10), (0, 0.085, S + 0.2, 0.172, 0.128, 0.09),
         (0, 0.055, S + 0.33, 0.182, 0.13, 0.09), (0, 0.01, S + 0.44, 0.19, 0.126, 0.09),
         (0, -0.02, S + 0.51, 0.165, 0.1, 0.07))
c.catena((-0.205, -0.03, S + 0.5, 0.074), (-0.075, -0.03, S + 0.565, 0.06), (0.075, -0.03, S + 0.565, 0.06),
         (0.205, -0.03, S + 0.5, 0.074))
c.catena((-0.06, -0.045, S + 0.46, 0.085), (0.06, -0.045, S + 0.46, 0.085))
c.catena((-0.05, -0.025, S + 0.37, 0.095), (0.05, -0.025, S + 0.37, 0.095))
c.catena((-0.05, 0.005, S + 0.25, 0.1), (0.05, 0.005, S + 0.25, 0.1))
c.catena((-0.12, 0.09, S + 0.185, 0.085), (0.12, 0.09, S + 0.185, 0.085))  # la stoffa sbuffa sopra la cintura
for l in SEGNO:
    c.catena((l * 0.215, -0.025, S + 0.495, 0.077), (l * 0.272, -0.015, S + 0.38, 0.071), (l * 0.285, -0.06, S + 0.27, 0.066))
    c.catena((l * 0.285, -0.06, S + 0.27, 0.066), (l * 0.2, -0.16, S + 0.235, 0.06), (l * 0.095, -0.262, S + 0.205, 0.045))
    # cosce accostate, ginocchia sul bordo; poi le gambe scendono e si incrociano
    c.catena((l * 0.095, 0.05, S + 0.095, 0.1), (l * 0.105, -0.16, S + 0.1, 0.096), (l * 0.105, -0.36, S + 0.095, 0.08),
             (l * 0.1, -0.44, S + 0.07, 0.076))
    v = 0.075 if l > 0 else 0.0  # la gamba sinistra passa davanti
    c.catena((l * 0.1, -0.445, S + 0.055, 0.076), (l * 0.075, -0.47 - v * 0.4, S - 0.08, 0.071),
             (l * 0.03, -0.475 - v * 0.8, S - 0.18, 0.066), (l * 0.012, -0.475 - v, S - 0.235, 0.068))
GIUNTI = [(Vector((l * 0.285, -0.13, S + 0.27)), 0.15) for l in SEGNO] + \
         [(Vector((l * 0.1, -0.52, S + 0.03)), 0.16) for l in SEGNO] + \
         [(Vector((l * 0.1, -0.1, S + 0.14)), 0.17) for l in SEGNO] + \
         [(Vector((0, -0.57, S - 0.2)), 0.15), (Vector((0, 0.02, S + 0.22)), 0.2)]


def pieghe(p, n):
    if p.z > S + 0.56:
        return 0
    f = 0.35 + sum(math.exp(-((p - g).length / r) ** 2) for g, r in GIUNTI)
    q = Vector((p.x * 9 + p.z * 5, p.y * 8 - p.x * 4, p.z * 11.5 + p.y * 6))
    q += noise.noise_vector(q * 0.6) * 1.3
    a = 1 - abs(noise.noise(q)) * 2.4
    b = 1 - abs(noise.noise(q * 2.1 + Vector((7, 3, 1)))) * 2.2
    return (a * 0.0115 + b * 0.0045 - 0.004) * min(f, 1.25)


corpo = bronzo(c.pelle(0.007, 5, 14000, pieghe), 'senna_corpo')

# collo, a parte perché resta liscio
c = Creta(AVANTI)
c.catena((0, -0.035, S + 0.53, 0.066), (0, -0.075, S + 0.61, 0.058), (0, -0.115, S + 0.68, 0.056))
for l in SEGNO:
    c.catena((l * 0.052, -0.09, S + 0.66, 0.017), (l * 0.014, -0.112, S + 0.565, 0.013))
bronzo(c.pelle(0.005, 4, 900), 'senna_collo')

# ---------------------------------------------------------------- le mani giunte, una sopra l'altra
h = Creta()
for l in SEGNO:
    h.M = AVANTI @ Matrix.Translation((l * 0.052, -0.3, S + (0.2 if l > 0 else 0.178))) @ \
        Matrix.Rotation(math.radians(-52 * l), 4, 'Z') @ Matrix.Rotation(math.radians(16), 4, 'X') @ \
        Matrix.Rotation(math.radians(-14 * l), 4, 'Y')
    h.catena((0, 0.045, 0, 0.032, 0.026, 0.026), (0, -0.015, 0.0, 0.038, 0.03, 0.02), (0, -0.055, -0.002, 0.043, 0.02, 0.017))
    for i, lungo in enumerate((0.066, 0.076, 0.071, 0.054)):
        x = (-0.031 + i * 0.0207) * -l
        h.catena((x, -0.06, 0.002, 0.0112), (x * 1.08, -0.06 - lungo * 0.5, 0.001, 0.0102),
                 (x * 1.08, -0.055 - lungo * 0.85, -0.022, 0.009))
    h.catena((-l * 0.027, -0.005, -0.002, 0.0145), (-l * 0.05, -0.04, 0.004, 0.0132), (-l * 0.052, -0.078, 0.006, 0.0105))
bronzo(h.pelle(0.003, 2, 3600), 'senna_mani')

# ---------------------------------------------------------------- la testa: cranio liscio, poi i lineamenti spinti fuori
TESTA = AVANTI @ Matrix.Translation((0, -0.15, S + 0.735)) @ Matrix.Rotation(math.radians(36), 4, 'X') @ \
    Matrix.Scale(1.09, 4)
t = Creta()
t.palla((0, 0.012, 0.035), (0.073, 0.094, 0.088))
t.palla((0, -0.022, -0.018), (0.067, 0.064, 0.078))
t.palla((0, -0.028, -0.066), (0.057, 0.052, 0.045))
t.catena((-0.046, -0.002, -0.06, 0.016), (-0.032, -0.044, -0.09, 0.0155), (0, -0.063, -0.097, 0.017),
         (0.032, -0.044, -0.09, 0.0155), (0.046, -0.002, -0.06, 0.016))
t.catena((0, 0.014, -0.05, 0.05), (0, 0.012, -0.1, 0.048))


def lineamenti(p, n):
    x, z, ax = p.x, p.z, abs(p.x)
    peso = max(0, min(1, (-n.y - 0.05) / 0.35))
    if not peso or z < -0.13:
        return 0

    def g(x0, sx, z0, sz):
        return math.exp(-((ax - x0) / sx) ** 2 - ((z - z0) / sz) ** 2)

    d = 0
    # naso: dritto, forte, con la punta piena
    u = (0.024 - z) / 0.06
    if u > -0.3:
        alto = 0.005 + 0.0185 * max(0, min(1, u)) ** 0.9
        cala = math.exp(-((u - 1) / 0.1) ** 2) if u > 1 else min(1, (u + 0.3) / 0.35)
        d += alto * cala * math.exp(-(ax / (0.009 + 0.006 * max(0, min(1, u)))) ** 2)
    d += 0.0045 * g(0, 0.0105, -0.031, 0.0085) + 0.0095 * g(0.0145, 0.0064, -0.0345, 0.0072)
    # sopracciglia aggrottate, occhi incavati e abbassati
    d += 0.0072 * g(0.028, 0.017, 0.0185 + 0.1 * (ax - 0.02), 0.0062) + 0.0035 * g(0.0115, 0.006, 0.0165, 0.0065)
    d -= 0.0028 * g(0.0045, 0.0018, 0.024, 0.009) + 0.0006 * g(0, 0.034, 0.045, 0.002)
    d -= 0.0105 * g(0.0305, 0.0145, 0.0055, 0.0088) + 0.004 * g(0.0145, 0.005, 0.003, 0.007)
    d += 0.0064 * g(0.0315, 0.0118, 0.0035, 0.0066)
    curva = -0.0014 + 13 * (ax - 0.0315) ** 2
    d -= 0.0032 * g(0.0315, 0.0125, curva, 0.0013) + 0.0022 * g(0.0315, 0.0135, 0.0102 - 12 * (ax - 0.0315) ** 2, 0.0013)
    d += 0.0011 * g(0.029, 0.0095, -0.0085, 0.003) - 0.0007 * g(0.028, 0.011, -0.0148, 0.0018)
    # zigomi alti, guance scavate, piega dal naso alla bocca
    d += 0.0045 * g(0.045, 0.014, -0.017, 0.012) - 0.005 * g(0.0425, 0.012, -0.05, 0.016)
    k = max(0, min(1, (-0.036 - z) / 0.034))
    d -= 0.0015 * math.exp(-((ax - 0.0185 - 0.0125 * k) / 0.0026) ** 2) * (1 if 0 < k < 1 else 0) * math.sin(math.pi * k) ** 0.5
    # bocca larga e chiusa, labbro di sotto pieno
    d += 0.0055 * g(0, 0.024, -0.064, 0.014) - 0.0016 * g(0, 0.0028, -0.0525, 0.005)
    bocca = -0.0655 - 1.6 * ax * ax + 0.0012 * g(0, 0.004, z, 1)
    d += 0.0046 * math.exp(-(ax / 0.022) ** 4) * math.exp(-((z - bocca - 0.0042) / 0.003) ** 2)
    d += 0.0074 * math.exp(-(ax / 0.0205) ** 4) * math.exp(-((z - bocca + 0.0055) / 0.0038) ** 2)
    d -= 0.0052 * math.exp(-(ax / 0.0255) ** 6) * math.exp(-((z - bocca) / 0.0013) ** 2) + 0.0026 * g(0.0275, 0.0035, -0.068, 0.004)
    d -= 0.0034 * g(0, 0.015, -0.0805, 0.0045)
    # mento deciso con la fossetta
    d += 0.0072 * g(0, 0.0155, -0.0965, 0.0105) - 0.0014 * g(0, 0.0022, -0.099, 0.007)
    return Vector((0, -d * peso, 0))


bronzo(t.pelle(0.0018, 26, 15000, lineamenti, TESTA), 'senna_testa')

# capelli folti e ricci, sopra le orecchie e fino al collo
k = Creta()
CX, CY, CZ = 0.083, 0.101, 0.094


def sul_capo(d, su=0.0):
    d = d.normalized()
    return Vector((d.x * (CX + su), 0.016 + d.y * (CY + su), 0.038 + d.z * (CZ + su)))


def ammesso(p):  # dove ci sono capelli
    if p.y < -0.035:
        return p.z > 0.081 - 0.5 * max(0, abs(p.x) - 0.03)
    if p.y < 0.0:
        return p.z > 0.045
    return p.z > (-0.012 if p.y < 0.03 else -0.05)


for i in range(900):
    d = Vector([caso.gauss(0, 1) for _ in range(3)]).normalized()
    p = sul_capo(d)
    if ammesso(p):
        k.palla(p * 0.985 + Vector((0, 0.0004, 0.0004)), 0.013)
ciocche = 0
while ciocche < 210:
    d = Vector([caso.gauss(0, 1) for _ in range(3)]).normalized()
    p = sul_capo(d)
    if not ammesso(p):
        continue
    ciocche += 1
    # dalla riga in alto verso i lati e indietro; ai lati e dietro scendono
    lato_ = 1 if p.x > 0.022 else -1
    giu = Vector((lato_ * 0.8 * max(0, d.z), 0.45 * (1 if d.y > -0.6 else 0.2), -0.9 + 0.75 * max(0, d.z)))
    giu = (giu - d * giu.dot(d)).normalized()
    if d.y < -0.45:  # davanti si alzano e vanno di lato
        giu = Vector((lato_ * 0.95, 0.25, 0.15))
        giu = (giu - d * giu.dot(d)).normalized()
    tra = d.cross(giu)
    fase, lungo, onda = caso.uniform(0, 6.28), caso.uniform(0.035, 0.062), caso.uniform(0.007, 0.012)
    r0, q, pp = caso.uniform(0.0072, 0.0105), p.copy(), []
    for j in range(8):
        u = j / 7
        w = p + giu * lungo * u + tra * math.sin(fase + u * 6.5) * onda
        dd = Vector((w.x / CX, (w.y - 0.016) / CY, (w.z - 0.038) / CZ))
        w = sul_capo(dd, 0.008 + 0.0055 * math.sin(fase * 2 + u * 5))
        pp.append((*w, r0 * (1 - 0.55 * u * u)))
    k.catena(*pp)
for x0, x1, z1 in ((0.022, -0.012, 0.07), (-0.01, -0.036, 0.058), (0.04, 0.052, 0.05)):  # tre riccioli sulla fronte
    y1 = -0.079 + x1 * x1 * 13
    k.catena((x0, -0.055, 0.108, 0.0105), ((x0 + x1) / 2 + 0.008, -0.079, 0.095, 0.0095), (x1 - 0.004, y1 - 0.005, 0.079, 0.0085),
             (x1 + 0.004, y1 - 0.001, z1, 0.0055))
bronzo(k.pelle(0.0028, 1, 13000, None, TESTA), 'senna_capelli')
o = Creta()
for l in SEGNO:  # lobi delle orecchie, il resto è sotto i capelli
    o.catena((l * 0.068, 0.012, 0.006, 0.009), (l * 0.0705, 0.017, -0.012, 0.0085), (l * 0.066, 0.01, -0.027, 0.0065))
bronzo(o.pelle(0.0028, 2, 500, None, TESTA), 'senna_orecchie')

# ---------------------------------------------------------------- colletto aperto, spalline, abbottonatura, cintura
acc = Creta()
_m = bmesh.new()
_m.from_mesh(corpo.data)
PELLE = BVHTree.FromBMesh(_m)
_m.free()


def cucitura(punti, r=0.0045, passo=0.006):
    # punti: (da dove si guarda, verso dove); i pezzi si appoggiano alla stoffa vera
    for (a0, b0), (a1, b1) in zip(punti, punti[1:]):
        a0, b0, a1, b1 = map(Vector, (a0, b0, a1, b1))
        n = max(2, int(max((a1 - a0).length, (b1 - b0).length) / passo))
        for i in range(n + 1):
            a, b = a0.lerp(a1, i / n), b0.lerp(b1, i / n)
            q, *_ = PELLE.ray_cast(a, (b - a).normalized())
            if q:
                acc.palla(q, r)


Y = -0.075
# colletto: sta su dietro, davanti si apre e si rovescia sulle spalle
for i in range(121):
    g = math.radians(-90 + 24 + (360 - 48) * i / 120)
    davanti = max(0, -math.sin(g))
    for j in range(6):
        u = j / 5
        r = 0.076 + 0.026 * u + 0.018 * davanti * u
        z = S + 0.578 + 0.05 * u * (1 - 0.75 * davanti) + math.sin(g) * 0.024 - 0.012 * davanti
        acc.palla((math.cos(g) * r, Y - 0.05 + math.sin(g) * r * 0.95, z), (0.0062, 0.0062, 0.0075))
for l in SEGNO:  # punte del colletto
    acc.catena((l * 0.045, Y - 0.142, S + 0.548, 0.02, 0.0075, 0.018), (l * 0.074, Y - 0.146, S + 0.508, 0.013, 0.007, 0.014))
for x in (-0.014, 0.014):
    cucitura([((x, -1, S + 0.52), (x, 0, S + 0.52)), ((x, -1, S + 0.22), (x, 0, S + 0.22))], 0.0042)
for l in SEGNO:
    for x in (0.115, 0.155):  # spalline
        cucitura([((l * x, Y - 0.075, S + 1), (l * x, Y - 0.075, S)), ((l * x, Y + 0.03, S + 1), (l * x, Y + 0.03, S))], 0.006)
    cucitura([((l * 0.2, -1, S + 0.4), (l * 0.2, 0, S + 0.4)), ((l * 0.188, -1, S + 0.5), (l * 0.188, 0, S + 0.5)),
              ((l * 0.188, Y - 0.6, S + 1), (l * 0.188, Y - 0.03, S + 0.49)), ((l * 0.188, Y + 0.6, S + 1), (l * 0.188, Y - 0.03, S + 0.49)),
              ((l * 0.188, 1, S + 0.49), (l * 0.188, 0, S + 0.49)), ((l * 0.2, 1, S + 0.38), (l * 0.2, 0, S + 0.38))], 0.005)
for z in (S + 0.125, S + 0.14, S + 0.155):  # cintura, si vede da dietro
    cucitura([((math.cos(g), Y + 0.09 + math.sin(g), z), (0, Y + 0.09, z)) for g in (math.radians(-12 + 204 * i / 40) for i in range(41))],
             0.008)
bronzo(acc.pelle(0.0034, 2, 8000), 'senna_colletto')

# ---------------------------------------------------------------- stivaletti alti coi lacci, incrociati
st = Creta()
for l in SEGNO:
    v = 0.078 if l > 0 else 0.0
    # la caviglia sinistra passa davanti e a destra di quella destra
    st.M = Matrix.Translation((-l * 0.022, -0.55 - v, S - 0.36)) @ Matrix.Rotation(math.radians(12 * l), 4, 'Y') @ \
        Matrix.Rotation(math.radians(16 * l), 4, 'Z') @ Matrix.Rotation(math.radians(24), 4, 'X')
    st.catena((0, 0.0, 0.13, 0.055, 0.058, 0.03), (0, 0, 0.06, 0.05, 0.055, 0.04), (0, 0.002, -0.02, 0.043, 0.05, 0.04),
              (0, 0.004, -0.065, 0.04, 0.052, 0.034))
    st.catena((0, 0.012, -0.085, 0.037, 0.045, 0.028), (0, -0.07, -0.092, 0.041, 0.045, 0.027),
              (0, -0.15, -0.1, 0.042, 0.043, 0.021))
    for i in range(13):  # suola
        u = i / 12
        st.palla((0, 0.045 - 0.225 * u, -0.119), (0.036 + 0.009 * math.sin(math.pi * min(1, u * 1.1)), 0.016, 0.0065))
    for i in range(9):  # lacci
        if i < 6:
            y, z = -0.058 + 0.0006 * i, 0.11 - i * 0.026
        else:
            y, z = -0.074 - (i - 6) * 0.022, -0.052 - (i - 6) * 0.007
        for m in SEGNO:
            st.catena((-0.024 * m, y + 0.008, z - 0.008, 0.0045), (0, y - 0.001, z, 0.005), (0.024 * m, y + 0.008, z + 0.008, 0.0045))
    for i in range(26):  # bordo in alto
        g = 2 * math.pi * i / 26
        st.palla((math.cos(g) * 0.056, math.sin(g) * 0.059, 0.135), (0.009, 0.009, 0.013))
bronzo(st.pelle(0.0038, 2, 7000), 'senna_stivaletti')

# ---------------------------------------------------------------- il blocco: cinque facce storte
#   A-B davanti (le gambe), B-C l'altro Senna, C-D i rilievi della gara, D-E la curva, E-A la scritta
PIANTA = [(-0.44, -0.46), (0.17, -0.47), (0.56, -0.1), (0.12, 0.6), (-0.64, 0.27)]
ZB = PIETRA_ALTA


def pianta(k, z=0.0):
    return [Vector((x * k, y * k, z)) for x, y in PIANTA]


def liscio_(P, n, taglio=0.018):  # spigoli un po' tondi
    Q = []
    for i, p in enumerate(P):
        a, b = P[i - 1], P[(i + 1) % len(P)]
        u, w = p + (a - p).normalized() * taglio, p + (b - p).normalized() * taglio
        Q += [(u.lerp(p, j / n)).lerp(p.lerp(w, j / n), j / n) for j in range(n + 1)]
    return Q


blocco = Pezzo()
bz = [(0, 1.045), (0.03, 1.05), (0.3, 1.035), (0.6, 1.02), (0.9, 1.008), (BLOCCO_ALTO - 0.02, 1.0), (BLOCCO_ALTO, 0.982)]
blocco.pelle([liscio_(pianta(k, ZB + z), 3) for z, k in bz], BRONZO)
me = blocco.mesh('blocco')
bm = bmesh.new()
bm.from_mesh(me)
bmesh.ops.triangulate(bm, faces=bm.faces)
bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > 0.12], cuts=5)
bmesh.ops.triangulate(bm, faces=bm.faces)
for v in bm.verts:  # superficie viva, da fusione
    v.co += v.normal * 0.004 * noise.noise(v.co * 5)
fusione = Creta()  # blocco e rilievi insieme: una fusione sola
bm.verts.ensure_lookup_table()
fusione.v = [v.co.copy() for v in bm.verts]
fusione.f = [[v.index for v in q.verts] for q in bm.faces]
bm.free()


def rilievo(M):
    k = Creta(M)
    k.v, k.f = fusione.v, fusione.f
    return k


def faccia(i):
    # x a destra di chi guarda, -y fuori, z in su dalla pietra; origine al centro in basso della faccia
    a, b = (Vector((*PIANTA[j % 5], 0)) for j in (i, i + 1))
    u = (b - a).normalized()
    n = Vector((u.y, -u.x, 0))
    m = (a + b) / 2 * 1.022
    M = Matrix((u, -n, Vector((0, 0, 1)))).transposed().to_4x4()
    M.translation = Vector((m.x, m.y, ZB))
    return M @ Matrix.Rotation(math.radians(-1.6), 4, 'X'), (b - a).length


def casco(k, M0, r, gira=0, china=0):
    # calotta, mentoniera e taglio della visiera; davanti verso -y
    vecchia = k.M
    k.M = vecchia @ M0 @ Matrix.Rotation(math.radians(gira), 4, 'Z') @ Matrix.Rotation(math.radians(china), 4, 'X')
    k.palla((0, 0, 0.06 * r), (0.98 * r, 1.1 * r, r)).palla((0, -0.22 * r, -0.42 * r), (0.82 * r, 0.98 * r, 0.52 * r))
    for i in range(33):
        g = math.radians(-168 + 156 * i / 32)
        for z in (0.36, -0.2):
            k.palla((math.cos(g) * r * 1.0, math.sin(g) * r * 1.13 + 0.0, z * r), 0.055 * r)
    for i in range(41):
        g = 2 * math.pi * i / 41
        k.palla((math.cos(g) * r * 0.8, -0.1 * r + math.sin(g) * r * 0.98, -0.82 * r), 0.09 * r)
    k.M = vecchia


# ---------------------------------------------------------------- B-C: Senna di spalle, in piedi, col casco in mano
M, largo = faccia(1)
f = rilievo(M)
f.dosso(0, 0.36, 0.23, 0.5, 0.034).dosso(0.12, 0.3, 0.16, 0.22, 0.036)
f.M = M @ Matrix.Translation((0.0, -0.05, 0.0)) @ Matrix.Scale(0.43, 4)
for l in SEGNO:
    f.catena((l * 0.1, 0, 0.92, 0.105), (l * 0.115, -0.015, 0.7, 0.098), (l * 0.125, -0.005, 0.5, 0.078),
             (l * 0.13, -0.02, 0.3, 0.075), (l * 0.135, 0, 0.13, 0.07))
    f.catena((l * 0.135, -0.01, 0.12, 0.055), (l * 0.14, 0.0, 0.05, 0.05))
    f.catena((l * 0.14, -0.03, 0.035, 0.045, 0.05, 0.035), (l * 0.15, 0.12, 0.03, 0.05, 0.06, 0.03))
f.catena((0, 0, 0.95, 0.175, 0.13, 0.09), (0, 0, 1.08, 0.165, 0.12, 0.08), (0, -0.005, 1.22, 0.195, 0.13, 0.1),
         (0, 0, 1.36, 0.205, 0.12, 0.09), (0, 0, 1.43, 0.15, 0.09, 0.06))
f.catena((-0.16, 0, 1.05, 0.035), (0, -0.1, 1.05, 0.045), (0.16, 0, 1.05, 0.035))
f.catena((-0.2, 0, 1.375, 0.085), (0, -0.01, 1.42, 0.09), (0.2, 0, 1.375, 0.085))
f.catena((-0.215, 0, 1.38, 0.078), (-0.265, -0.01, 1.18, 0.068), (-0.275, 0.03, 0.96, 0.058), (-0.262, 0.05, 0.84, 0.045))
f.catena((0.215, 0, 1.38, 0.078), (0.275, -0.01, 1.18, 0.068), (0.315, -0.02, 0.98, 0.058), (0.335, -0.03, 0.87, 0.045))
f.catena((0, 0, 1.45, 0.06), (0, 0.0, 1.56, 0.058)).palla((0, 0.0, 1.645), (0.082, 0.1, 0.115))
f.catena((-0.075, -0.05, 1.475, 0.022), (0, -0.08, 1.49, 0.024), (0.075, -0.05, 1.475, 0.022))
for i in range(260):  # riccioli
    d = Vector([caso.gauss(0, 1) for _ in range(3)]).normalized()
    if d.z < -0.75 or d.y > 0.5:
        continue
    s = caso.uniform(0.98, 1.16)
    p = Vector((d.x * 0.1 * s, d.y * 0.115 * s, 1.65 + d.z * 0.125 * s))
    f.catena((*p, 0.023), (p.x * 1.08 + caso.uniform(-0.03, 0.03), p.y * 1.1, p.z - 0.04, 0.019),
             (p.x * 1.05 + caso.uniform(-0.03, 0.03), p.y * 1.06, p.z - 0.075, 0.013))
casco(f, Matrix.Translation((0.35, -0.07, 0.7)), 0.13, 150, 12)



# ---------------------------------------------------------------- C-D: il braccio alzato, l'abitacolo, la macchina, il meccanico
M, largo = faccia(2)
f = rilievo(M)
f.M = M @ Matrix.Translation((0.02, -0.012, -0.07)) @ Matrix.Scale(1.12, 4)
f.dosso(0.06, 0.77, 0.34, 0.22, 0.045).dosso(-0.2, 0.75, 0.17, 0.4, 0.035).dosso(-0.12, 0.42, 0.25, 0.2, 0.032)
f.dosso(0.1, 0.27, 0.23, 0.22, 0.04)
# l'abitacolo: una vasca a goccia che esce dalla parete
for i in range(80):
    g = 2 * math.pi * i / 80
    x = 0.03 + math.cos(g) * (0.235 if math.cos(g) > 0 else 0.19)
    z = 0.77 + math.sin(g) * (0.088 - 0.03 * math.cos(g)) - 0.05 * math.cos(g)
    f.palla((x, -0.045 - 0.02 * max(0, -math.sin(g)), z), (0.017, 0.045, 0.014))
f.catena((0.27, 0.0, 0.74, 0.06, 0.05, 0.06), (0.32, 0.005, 0.78, 0.055, 0.04, 0.07), (0.25, 0.01, 0.92, 0.055, 0.028, 0.06),
         (0.12, 0.01, 1.02, 0.05, 0.022, 0.04), (-0.02, 0.01, 1.07, 0.04, 0.016, 0.03))  # l'onda liscia della parete
casco(f, Matrix.Translation((-0.055, -0.06, 0.795)), 0.068, -20, -35)
f.catena((0.0, -0.035, 0.77, 0.045), (0.06, -0.045, 0.745, 0.05), (0.13, -0.03, 0.72, 0.04))
f.catena((0.045, -0.06, 0.8, 0.032), (0.12, -0.07, 0.8, 0.028), (0.19, -0.065, 0.765, 0.023), (0.225, -0.06, 0.745, 0.02))
for j in range(4):
    f.catena((0.225, -0.066, 0.757 - j * 0.009, 0.0075), (0.258, -0.06, 0.744 - j * 0.011, 0.006))
# chi esulta: braccio in alto con la mano, sotto la testa col berretto
f.catena((-0.27, -0.03, 0.74, 0.055), (-0.235, -0.045, 0.86, 0.045), (-0.255, -0.05, 0.98, 0.04), (-0.275, -0.05, 1.04, 0.032))
f.catena((-0.3, -0.025, 1.0, 0.03, 0.025, 0.04), (-0.31, -0.02, 1.1, 0.035, 0.025, 0.03))  # la bandiera nel pugno
for j in range(4):
    f.catena((-0.3 + j * 0.005, -0.06, 1.035 + j * 0.016, 0.0095), (-0.245 + j * 0.003, -0.068, 1.03 + j * 0.017, 0.0085))
f.catena((-0.36, -0.01, 0.78, 0.045), (-0.35, -0.015, 0.68, 0.05), (-0.31, -0.02, 0.6, 0.055), (-0.25, -0.01, 0.52, 0.05))
f.palla((-0.215, -0.05, 0.7), (0.042, 0.045, 0.05)).palla((-0.215, -0.055, 0.722), (0.045, 0.047, 0.036))
f.catena((-0.24, -0.095, 0.703, 0.022, 0.02, 0.006), (-0.19, -0.095, 0.703, 0.022, 0.02, 0.006))
f.catena((-0.27, -0.02, 0.62, 0.05), (-0.18, -0.02, 0.6, 0.05), (-0.14, -0.01, 0.5, 0.04))
# la monoposto, di tre quarti
A = f.M
f.M = A @ Matrix.Translation((-0.15, -0.05, 0.42)) @ Matrix.Scale(1.12, 4) @ Matrix.Rotation(math.radians(-10), 4, 'Y') @ \
    Matrix.Rotation(math.radians(-24), 4, 'Z')
f.catena((-0.2, 0, -0.02, 0.012, 0.02, 0.01), (-0.12, 0, -0.012, 0.02, 0.025, 0.014), (0, 0, 0.0, 0.03, 0.032, 0.024),
         (0.12, 0, 0.005, 0.03, 0.03, 0.026))
f.catena((-0.03, -0.03, -0.012, 0.03, 0.022, 0.018), (0.09, -0.032, -0.01, 0.03, 0.022, 0.02))
f.catena((0.045, 0, 0.03, 0.018, 0.014, 0.022), (0.065, 0, 0.05, 0.016, 0.014, 0.018), (0.12, 0, 0.025, 0.02, 0.012, 0.012))
f.palla((0.012, 0, 0.036), 0.017)
f.catena((-0.21, -0.06, -0.03, 0.014, 0.012, 0.005), (-0.21, 0.04, -0.03, 0.014, 0.012, 0.005))
f.catena((0.155, -0.055, 0.052, 0.018, 0.01, 0.005), (0.155, 0.04, 0.052, 0.018, 0.01, 0.005))
f.catena((0.155, -0.055, 0.0, 0.02, 0.004, 0.015), (0.155, -0.055, 0.045, 0.02, 0.004, 0.012))
for x, r in ((-0.13, 0.034), (0.115, 0.04)):
    for i in range(24):
        g = 2 * math.pi * i / 24
        f.palla((x + math.cos(g) * r * 0.7, -0.07, -0.01 + math.sin(g) * r * 0.7), (r * 0.36, 0.02, r * 0.36))
    f.palla((x, -0.068, -0.01), (r * 0.6, 0.012, r * 0.6))
f.M = A
# il meccanico col berretto, la mano sul viso
f.palla((0.085, -0.05, 0.365), (0.052, 0.055, 0.065)).palla((0.082, -0.055, 0.398), (0.059, 0.062, 0.045))
f.catena((0.09, -0.11, 0.375, 0.03, 0.02, 0.006), (0.135, -0.105, 0.367, 0.024, 0.024, 0.006))
f.palla((0.112, -0.098, 0.348), 0.0125).palla((0.1, -0.09, 0.322), (0.024, 0.016, 0.014))
f.catena((0.085, -0.02, 0.29, 0.05), (0.04, -0.01, 0.22, 0.07), (0.13, -0.005, 0.2, 0.07))
f.catena((0.2, -0.01, 0.2, 0.038), (0.185, -0.04, 0.27, 0.032), (0.135, -0.085, 0.315, 0.024))
for j in range(4):
    f.catena((0.142 - j * 0.004, -0.098, 0.305 + j * 0.011, 0.0085), (0.108 - j * 0.004, -0.112, 0.316 + j * 0.0105, 0.007))

# ---------------------------------------------------------------- D-E: la curva, la macchina spezzata, il casco nella conca
M, largo = faccia(3)
f = rilievo(M)
f.M = M @ Matrix.Translation((0, -0.014, 0))
f.dosso(0.1, 0.58, 0.28, 0.22, 0.03).dosso(0.17, 0.22, 0.24, 0.24, 0.035)


def arco_(r, z0, x0, a0, a1, sp, n=70, fuori=0.0):
    for i in range(n + 1):
        g = math.radians(a0 + (a1 - a0) * i / n)
        f.palla((x0 + math.cos(g) * r, fuori, z0 + math.sin(g) * r), sp)


# la pista che scende dall'alto e gira: tre bordi
arco_(0.96, 0.2, -0.6, 72, 16, (0.012, 0.03, 0.012))
arco_(0.87, 0.2, -0.6, 76, 20, (0.009, 0.022, 0.009))
arco_(1.01, 0.2, -0.6, 66, 22, (0.026, 0.022, 0.03), fuori=0.012)
# la prua che sporge in basso a destra, con la conca
f.catena((0.36, 0.0, 0.42, 0.03, 0.06, 0.02), (0.22, -0.01, 0.37, 0.05, 0.07, 0.018), (0.08, -0.005, 0.26, 0.05, 0.06, 0.018),
         (-0.02, 0.0, 0.1, 0.035, 0.04, 0.03), (-0.03, 0.01, 0.02, 0.03, 0.03, 0.02))
casco(f, Matrix.Translation((0.17, -0.065, 0.185)), 0.115, 28, -8)
# i pezzi della macchina, storti
for x, z, a, b, sx, sy, sz in ((0.02, 0.55, 18, 10, 0.075, 0.03, 0.022), (0.1, 0.6, -28, -14, 0.06, 0.028, 0.026),
                               (0.15, 0.53, 40, 22, 0.065, 0.032, 0.018), (0.06, 0.65, -12, 30, 0.045, 0.022, 0.012),
                               (0.2, 0.62, 75, 12, 0.05, 0.026, 0.014)):
    R = Matrix.Rotation(math.radians(a), 3, 'Y') @ Matrix.Rotation(math.radians(b), 3, 'Z')
    for i in range(13):
        for j in range(5):
            f.palla(Vector((x, -0.045, z)) + R @ Vector((sx * (i / 6 - 1), 0, sz * (j / 2 - 1))), (0.012, sy, 0.01), R)
for x, z in ((-0.06, 0.5), (0.27, 0.58)):
    for i in range(20):
        g = 2 * math.pi * i / 20
        f.palla((x + math.cos(g) * 0.028, -0.05, z + math.sin(g) * 0.028), (0.014, 0.026, 0.014))
PARETI = [faccia(i)[0].inverted() for i in (1, 2, 3)]


def stoffa_rilievi(p, n):
    # pieghe solo sui vestiti delle figure, la parete resta liscia
    q = [m @ p for m in PARETI]
    if q[0].y < -0.045 and abs(q[0].x) < 0.2 and q[0].z < 0.62 and q[0].x + q[0].z * 0.1 < 0.125:
        k, s = 15, 0.0048
    elif q[1].y < -0.055 and abs(q[1].x) < 0.42 and q[1].z > 0.52 and (q[1] - Vector((-0.04, -0.08, 0.82))).length > 0.1:
        k, s = 24, 0.0032
    else:
        return 0
    w = Vector((p.x * k, p.y * k, p.z * k * 1.5))
    w += noise.noise_vector(w * 0.5) * 1.2
    return (1 - abs(noise.noise(w)) * 2.4) * s - s * 0.35


bronzo(fusione.pelle(0.0046, 3, 42000, stoffa_rilievi), 'blocco_con_rilievi', 0.66)

# ---------------------------------------------------------------- E-A: la scritta incisa (qui solo le righe: il testo vero non si legge)
M, largo = faccia(4)
righe = Pezzo()
for i in range(15):
    x = -0.27
    fine = 0.27 - caso.uniform(0, 0.12 if i % 5 != 4 else 0.34)
    while x < fine:
        w = min(caso.uniform(0.02, 0.075), fine - x + 0.01)
        righe.aggiungi([M @ Vector((x + a * w, -0.0055, 1.0 - i * 0.042 + b * 0.013)) for a, b in ((0, 0), (1, 0), (1, 1), (0, 1))],
                       [[0, 1, 2, 3]], INCISO)
        x += w + 0.014
righe.oggetto('scritta', MON, liscio=0)

# ---------------------------------------------------------------- la pietra scura e un vaso di fiori (a parte)
p = Pezzo()
p.pelle([liscio_(pianta(k, z), 2, 0.03) for z, k in ((-0.05, 1.2), (PIETRA_ALTA - 0.02, 1.2), (PIETRA_ALTA, 1.18))], PIETRA)
p.oggetto('pietra', MON, liscio=30)
om, V0 = Pezzo(), Vector((-0.28, -0.53, PIETRA_ALTA))
VASO, FOGLIE = materiale('vaso', '#b5673c', 0.85), materiale('foglie', '#3f7a35', 0.8)
FIORI = [materiale('fiore_' + n, x, 0.7) for n, x in (('giallo', '#f3c62b'), ('viola', '#7a2f86'), ('rosso', '#c4202c'))]
om.tornio([(0, 0.034), (0.07, 0.047), (0.072, 0.052), (0.085, 0.052), (0.085, 0.043), (0.07, 0.04)], VASO, V0, 'z', 18)
for i in range(22):
    g, r = i * 2.4, 0.012 * math.sqrt(i) + 0.005
    q = V0 + Vector((math.cos(g) * r, math.sin(g) * r * 0.9, 0.115 + 0.018 * math.sin(i * 1.7) - r * 0.3))
    om.sfera(q - Vector((0, 0, 0.018)), (0.02, 0.014, 0.012), FOGLIE, 1)
    if i % 2:
        om.sfera(q, (0.0145, 0.0145, 0.009), FIORI[i % 3], 1)
om.oggetto('omaggi', MON, liscio=30)

# ---------------------------------------------------------------- vista
luce_e_camera((0.85, -4.0, 1.75), (0.06, -0.05, 1.27), lente=44, forza=3.4, cielo='#c3d6e4', cielo_forza=1.0,
              inclina=(44, 0, 28))
vista = bpy.data.collections['Vista']
Pezzo().aggiungi([(-60, -60, -0.02), (60, -60, -0.02), (60, 60, -0.02), (-60, 60, -0.02)], [[0, 1, 2, 3]],
                 materiale('prato', '#6f8f4e', 0.95)).oggetto('prato', vista)
Pezzo().tornio([(-0.03, 3.2), (-0.005, 3.2)], materiale('ciottoli', '#9b958a', 0.95), asse='z', lati=48).oggetto('ciottoli', vista)
uomo, stoffa, px, py = Pezzo(), materiale('persona', '#2d4d7c', 0.8), -1.35, 0.3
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
