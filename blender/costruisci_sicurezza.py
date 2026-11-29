# Sala della sicurezza della Lobby 3D (docs/sala-sicurezza.md): una poltrona, una scrivania curva con 4 monitor da
# regia e 8 monitor a muro con le telecamere (scelte del proprietario).
# Si esegue in Blender (file blender/sicurezza.blend): rifà da capo la raccolta `sicurezza` e la stanza di
# riferimento (`riferimento`, non si esporta). Origine: centro della stanza sul pavimento. La stanza è 8,25 × 6,7 m,
# alta 3,4; la parete dei monitor è a y -3,35, la porta segreta sul muro a y +3,35 tra x -2,18 e -0,98 (si apre
# scorrendo verso +x fino a 0,25: lì non va niente). Davanti dei modelli verso -Y (nel gioco +z); i monitor guardano +Y.
import bpy, bmesh, math
from mathutils import Vector, Matrix

W, D, H = 8.25, 6.7, 3.4

for c in list(bpy.data.collections):
    if c.name in ('sicurezza', 'riferimento'):
        for o in list(c.objects):
            bpy.data.objects.remove(o, do_unlink=True)
        bpy.data.collections.remove(c)
for m in list(bpy.data.meshes):
    if m.users == 0:
        bpy.data.meshes.remove(m)
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o.name in ('Cube',):
        bpy.data.objects.remove(o, do_unlink=True)
SEC = bpy.data.collections.new('sicurezza')
REF = bpy.data.collections.new('riferimento')
bpy.context.scene.collection.children.link(SEC)
bpy.context.scene.collection.children.link(REF)


def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)


def mat(name, color, rough=0.5, metal=0.0, emit=None, strength=1.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*srgb(color), 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*srgb(emit), 1)
        b.inputs['Emission Strength'].default_value = strength
    return m


M = {
    'grafite': mat('grafite', '#23262e', 0.45, 0.2),
    'piano': mat('piano_scrivania', '#121419', 0.3, 0.1),
    'led': mat('led_blu', '#2a7bff', 0.5, 0, '#2a7bff', 6),
    'pelle': mat('pelle_nera', '#111216', 0.55),
    'cromo': mat('cromo', '#c9ced4', 0.2, 1.0),
    'plastica': mat('plastica_nera', '#08090b', 0.35),
    'cornice': mat('cornice_monitor', '#050506', 0.25, 0.3),
    'console': mat('schermo_console', '#0a1a2e', 0.2, 0, '#0d2a4f', 0.35),
    'tasto': mat('tasto_luce', '#ff9a2a', 0.3, 0, '#ff8a1a', 2.5),
    'muro': mat('rif_muro', '#15181f', 0.9),
    'pavimento': mat('rif_pavimento', '#1b1e25', 0.75, 0.1),
}
for i in range(1, 9):  # i monitor a muro: le telecamere (il gioco ci mette l'immagine)
    M['s%d' % i] = mat('schermo_%d' % i, '#101820', 0.2, 0, '#3a6f9a', 1.5)
for i in range(1, 5):  # i monitor della scrivania: le schermate da regia (le disegna il gioco)
    M['r%d' % i] = mat('regia_%d' % i, '#0a1a2e', 0.2, 0, '#1a4f8f', 1.0)


class Mesh:
    def __init__(self, *mats):
        self.bm = bmesh.new()
        self.mats = list(mats)

    def mi(self, m):
        if m not in self.mats:
            self.mats.append(m)
        return self.mats.index(m)

    def box(self, sx, sy, sz, loc, m, bev=0.0, rot=None):
        r = bmesh.ops.create_cube(self.bm, size=1.0)
        vs = r['verts']
        for v in vs:
            co = Vector((v.co.x * sx, v.co.y * sy, v.co.z * sz))
            if rot:
                co = rot @ co
            v.co = co + Vector(loc)
        faces = list({f for v in vs for f in v.link_faces})
        k = self.mi(m)
        for f in faces:
            f.material_index = k
        if bev > 0:
            edges = list({e for f in faces for e in f.edges})
            bmesh.ops.bevel(self.bm, geom=edges, offset=bev, segments=3, affect='EDGES', clamp_overlap=True)

    def cyl(self, r, h, loc, m, seg=20, r2=None, rot=None):
        res = bmesh.ops.create_cone(self.bm, cap_ends=True, segments=seg, radius1=r,
                                    radius2=r if r2 is None else r2, depth=h)
        k = self.mi(m)
        for v in res['verts']:
            co = v.co.copy()
            if rot:
                co = rot @ co
            v.co = co + Vector(loc)
        for f in {f for v in res['verts'] for f in v.link_faces}:
            f.material_index = k

    def quad(self, pts, m, uvs=None):
        vs = [self.bm.verts.new(p) for p in pts]
        f = self.bm.faces.new(vs)
        f.material_index = self.mi(m)
        if uvs:
            lay = self.bm.loops.layers.uv.verify()
            for loop, uv in zip(f.loops, uvs):
                loop[lay].uv = uv
        return f

    def make(self, name, loc=(0, 0, 0), coll=SEC, smooth=False):
        me = bpy.data.meshes.new(name)
        self.bm.to_mesh(me)
        self.bm.free()
        for m in self.mats:
            me.materials.append(M[m])
        for p in me.polygons:
            p.use_smooth = smooth
        o = bpy.data.objects.new(name, me)
        o.location = loc
        coll.objects.link(o)
        return o


# ---------- stanza di riferimento (non si esporta: muri, pavimento e soffitto li fa il gioco) ----------
r = Mesh('pavimento')
r.box(W, D, 0.02, (0, 0, -0.01), 'pavimento')
r.box(0.3, D, H, (-W / 2 - 0.15, 0, H / 2), 'muro')
r.box(0.3, D, H, (W / 2 + 0.15, 0, H / 2), 'muro')
r.box(W + 0.6, 0.3, H, (0, -D / 2 - 0.15, H / 2), 'muro')
# muro della porta, con il vano (la porta è nel gioco)
r.box(W / 2 - 2.18 + 0.3, 0.3, H, (-(W / 2 + 0.3 + 2.18) / 2, D / 2 + 0.15, H / 2), 'muro')
r.box(W / 2 + 0.98 + 0.3, 0.3, H, ((W / 2 + 0.3 - 0.98) / 2, D / 2 + 0.15, H / 2), 'muro')
r.make('riferimento_stanza', coll=REF)


def screen(name, m, center, left, w, h):
    # un rettangolo di schermo: uv (0,0) in basso a sinistra per chi lo guarda; left: verso la sinistra di chi guarda
    c, l, up = Vector(center), Vector(left).normalized(), Vector((0, 0, 1))
    s = Mesh(m)
    f = s.quad([c - l * w / 2 - up * h / 2, c + l * w / 2 - up * h / 2, c + l * w / 2 + up * h / 2,
                c - l * w / 2 + up * h / 2], m, [(1, 0), (0, 0), (0, 1), (1, 1)])
    bmesh.ops.reverse_faces(s.bm, faces=[f])  # la faccia guarda chi sta davanti
    return s.make(name)


# ---------- parete dei monitor: 6 schermi da 75'' in due file da tre, sul muro sud (scelta del proprietario) ----------
# numeri come le telecamere: in alto 1 2 3, in basso 4 5 6, da sinistra a destra per chi guarda (verso -Y la
# sinistra è +x)
mw = Mesh('grafite')
PW = 5.55
# in alto, così dalla poltrona si vedono sopra i monitor della scrivania (richiesta del proprietario)
mw.box(PW, 0.04, 2.1, (0, -D / 2 + 0.02, 2.34), 'grafite', 0.01)  # pannello di fondo
for z in (1.3, 3.38):  # filo di luce blu attorno al pannello
    mw.box(PW, 0.01, 0.02, (0, -D / 2 + 0.045, z), 'led')
for x in (-PW / 2, PW / 2):
    mw.box(0.025, 0.01, 2.1, (x, -D / 2 + 0.045, 2.34), 'led')
# 8 monitor in due file da quattro (scelta del proprietario: in più Zona Operativa e Lunapark)
FW, FH = 1.30, 0.76
SCREENS = []
for row, zc in ((0, 2.84), (1, 1.99)):
    for k, xc in enumerate((2.04, 0.68, -0.68, -2.04)):
        mw.box(FW, 0.06, FH, (xc, -D / 2 + 0.07, zc), 'cornice', 0.012)
        SCREENS.append((row * 4 + k + 1, xc, zc))
mw.box(PW - 0.2, 0.12, 0.05, (0, -D / 2 + 0.1, 1.24), 'cromo', 0.01)  # mensola cromata sotto
mw.make('sicurezza_parete_monitor')
for n, xc, zc in SCREENS:
    screen('sicurezza_schermo_%d' % n, 's%d' % n, (xc, -D / 2 + 0.101, zc), (1, 0, 0), 1.25, 0.70)


# ---------- scrivania curva: un arco attorno alla poltrona, con 4 monitor da regia girati verso chi siede ----------
C = Vector((0, 0.35, 0))  # dove sta la poltrona (centro dell'arco)
R0, R1, A = 0.62, 1.38, math.radians(72)  # raggio dentro e fuori, mezzo arco


def ring(m, r0, r1, a0, a1, z0, z1, seg=36):
    # un pezzo d'anello pieno (angolo misurato da -Y verso +X, attorno a C)
    bm = desk.bm
    k = desk.mi(m)
    pt = lambda r, a, z: bm.verts.new(C + Vector((r * math.sin(a), -r * math.cos(a), z)))
    rows = []
    for i in range(seg + 1):
        a = a0 + (a1 - a0) * i / seg
        rows.append([pt(r0, a, z0), pt(r1, a, z0), pt(r1, a, z1), pt(r0, a, z1)])
    faces = []
    for i in range(seg):
        p, q = rows[i], rows[i + 1]
        for j in range(4):
            faces.append(bm.faces.new((p[j], q[j], q[(j + 1) % 4], p[(j + 1) % 4])))
    faces.append(bm.faces.new(list(reversed(rows[0]))))
    faces.append(bm.faces.new(rows[-1]))
    for f in faces:
        f.material_index = k
    bmesh.ops.recalc_face_normals(bm, faces=faces)


desk = Mesh('piano')
TOP = 0.75
ring('piano', R0, R1, -A, A, TOP - 0.04, TOP)  # piano
ring('led', R0 - 0.004, R0 + 0.006, -A + 0.02, A - 0.02, TOP - 0.06, TOP - 0.045)  # luce sotto il bordo dentro
ring('grafite', R1 - 0.07, R1 - 0.04, -A + 0.03, A - 0.03, 0.06, TOP - 0.04)  # pannello davanti, verso i monitor a muro
ring('led', R1 - 0.04, R1 - 0.03, -A + 0.05, A - 0.05, 0.07, 0.085)
for a in (-A + 0.03, A - 0.03):  # fianchi
    ring('grafite', R0 + 0.04, R1 - 0.04, a - 0.025, a + 0.025, 0, TOP - 0.04, 2)
DESK_SCREENS = []
for n, deg in enumerate((42, 14, -14, -42), 1):  # da sinistra a destra per chi siede
    a = math.radians(deg)
    d = Vector((math.sin(a), -math.cos(a), 0))
    left = Vector((-d.y, d.x, 0))
    rot = Matrix.Rotation(a, 3, 'Z')
    at = C + d * 1.12
    # bassi sul piede: sopra si vedono i monitor a muro
    desk.box(0.56, 0.03, 0.34, at + Vector((0, 0, TOP + 0.23)), 'cornice', 0.006, rot)
    desk.cyl(0.018, 0.06, at + d * 0.03 + Vector((0, 0, TOP + 0.04)), 'cromo', 12)
    desk.box(0.18, 0.12, 0.012, at + d * 0.03 + Vector((0, 0, TOP + 0.006)), 'cromo', 0.004, rot)
    DESK_SCREENS.append((n, at - d * 0.017 + Vector((0, 0, TOP + 0.23)), left))
desk.box(0.46, 0.15, 0.02, C + Vector((0, -0.82, TOP + 0.012)), 'plastica', 0.005)  # tastiera
desk.box(0.06, 0.1, 0.03, C + Vector((0.36, -0.8, TOP + 0.015)), 'plastica', 0.012)  # mouse
# pulsantiera a destra della tastiera: una cassetta inclinata con i due tasti della telecamera del Lunapark
# (il gioco li fa schiacciare: a sinistra e a destra per chi siede; chi siede guarda -Y, la sua sinistra è +x)
pa = math.radians(-28)
pd = Vector((math.sin(pa), -math.cos(pa), 0))
PB = C + pd * 0.9
prot = Matrix.Rotation(pa, 3, 'Z')
desk.box(0.34, 0.2, 0.07, PB + Vector((0, 0, TOP + 0.035)), 'grafite', 0.012, prot)
desk.box(0.3, 0.012, 0.012, PB - pd * 0.1 + Vector((0, 0, TOP + 0.04)), 'led', 0, prot)
desk.make('sicurezza_scrivania_1')
pleft = Vector((-pd.y, pd.x, 0))
for name, side in (('sicurezza_tasto_sx', 1), ('sicurezza_tasto_dx', -1)):
    b = Mesh('tasto')
    at = PB + pleft * side * 0.08 + Vector((0, 0, TOP + 0.07))
    b.cyl(0.045, 0.012, (0, 0, 0.004), 'cromo', 24)
    b.cyl(0.036, 0.022, (0, 0, 0.017), 'tasto', 24)
    # la freccia sopra il tasto, verso dove gira la telecamera
    z = Vector((0, 0, 0.0285))
    tip, base, perp = pleft * side * 0.022, -pleft * side * 0.012, pd * 0.016
    tri = [tip + z, base + perp + z, base - perp + z]
    if (tri[1] - tri[0]).cross(tri[2] - tri[0]).z < 0:
        tri.reverse()
    f = b.bm.faces.new([b.bm.verts.new(p) for p in tri])
    f.material_index = b.mi('plastica')
    b.make(name, at)
for n, at, left in DESK_SCREENS:
    screen('sicurezza_regia_%d' % n, 'r%d' % n, at, left, 0.53, 0.31)


# ---------- la poltrona da regia: base a cinque razze, pelle nera, braccioli; origine sotto il centro del sedile ----------
def chair(name, x, y):
    c = Mesh('pelle')
    for k in range(5):
        a = k * 2 * math.pi / 5
        rot = Matrix.Rotation(a, 3, 'Z')
        c.box(0.32, 0.05, 0.035, rot @ Vector((0.16, 0, 0.08)), 'cromo', 0.012, rot)
        c.cyl(0.03, 0.05, rot @ Vector((0.31, 0, 0.03)), 'plastica', 12)
    c.cyl(0.045, 0.07, (0, 0, 0.09), 'cromo', 16)
    c.cyl(0.03, 0.3, (0, 0, 0.27), 'cromo', 16)
    c.box(0.3, 0.3, 0.04, (0, 0, 0.41), 'grafite', 0.01)
    c.box(0.54, 0.52, 0.1, (0, 0.0, 0.47), 'pelle', 0.04)  # sedile
    tilt = Matrix.Rotation(math.radians(-12), 3, 'X')  # schienale inclinato indietro (verso +Y)
    c.box(0.52, 0.09, 0.72, Vector((0, 0.27, 0.9)), 'pelle', 0.04, tilt)
    c.box(0.32, 0.08, 0.18, Vector((0, 0.37, 1.36)), 'pelle', 0.035, tilt)  # poggiatesta
    c.box(0.06, 0.06, 0.4, (0, 0.27, 0.62), 'cromo', 0.01)
    for sx in (-1, 1):
        c.box(0.03, 0.05, 0.2, (sx * 0.29, 0.02, 0.6), 'cromo', 0.008)
        c.box(0.08, 0.3, 0.04, (sx * 0.3, -0.02, 0.71), 'pelle', 0.015)
    return c.make(name, (x, y, 0))


chair('sicurezza_poltrona_1', C.x, C.y)

print('fatto:', [o.name for o in SEC.objects])

