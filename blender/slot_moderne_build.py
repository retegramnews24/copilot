# Tre slot moderne della sala giochi (docs/slot.md, «Slot moderne»): Golden Pitstop (doppio schermo da bar),
# Mappa del Deserto (schermo grande verticale), Forziere del Capitano (schermo curvo a J).
# Costruito con bmesh pezzo per pezzo (dopo read_homefile il contesto non ha .object). Z in alto, davanti verso -Y,
# base sul pavimento (z = 0), centro in x e y. Misure vere in metri: nella Lobby si usano senza ingrandire.
# Ogni macchina è un vuoto «slot_<nome>» con i pezzi «<pezzo>_<nome>»:
#   corpo (fermo, con le decorazioni a tema in cima: alettone, punta della piramide e obelischi, timone),
#   schermo (rulli, UV da 0 a 1), schermo_alto (solo pitstop), insegna, pannello, fianco_dx e fianco_sx (da stampare,
#   UV da 0 a 1), led (bordo luminoso, materiale led_<nome>), vassoio (vaschetta delle monete, origine sul fondo),
#   tasto_gira, tasto_1, tasto_2, tasto_5, tasto_10 (origine sotto, z locale verso fuori dal piano: si premono lungo
#   -z locale; faccia di sopra «etichetta» con UV da 0 a 1).
import bpy, bmesh, math
from mathutils import Vector, Matrix

MACHINES = ['pitstop', 'deserto', 'forziere']
SPACING = 1.0  # nel .blend in fila per guardarle; nel GLB tutte all'origine

# ---------------------------------------------------------------- scena pulita
for o in list(bpy.data.objects):
    if o.name.split('_')[-1] in MACHINES or o.name.startswith('slot_'):
        bpy.data.objects.remove(o, do_unlink=True)
for m in list(bpy.data.meshes):
    if m.users == 0:
        bpy.data.meshes.remove(m)
col = bpy.data.collections.get('slot_moderne') or bpy.data.collections.new('slot_moderne')
if col.name not in bpy.context.scene.collection.children:
    bpy.context.scene.collection.children.link(col)


def mat(name, color, metal=0.0, rough=0.5, emit=None, strength=0.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    if emit:
        for k in ('Emission Color', 'Emission'):
            if k in b.inputs:
                b.inputs[k].default_value = (*emit, 1)
                break
        b.inputs['Emission Strength'].default_value = strength
    m.diffuse_color = (*color, 1)
    return m


def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


LOOK = {
    'pitstop': dict(paint='#b8862a', metal=0.85, rough=0.28, led='#ffc838', trim='#141414'),
    'deserto': dict(paint='#a8582a', metal=0.25, rough=0.45, led='#2fd8c8', trim='#2a1a10'),
    'forziere': dict(paint='#16284a', metal=0.35, rough=0.32, led='#38a8ff', trim='#5a3a1a'),
}
M_NERO = mat('nero', srgb('#0b0b0d'), 0.2, 0.35)
M_CROMO = mat('cromo', srgb('#d8d8dc'), 1.0, 0.12)
M_ORO = mat('oro', srgb('#e8b04a'), 1.0, 0.25)
M_BOCCA = mat('bocca', srgb('#020202'), 0.0, 0.9)
M_SCHERMO = mat('schermo', srgb('#05070a'), 0.0, 0.15, srgb('#203040'), 0.6)
M_STAMPA = mat('stampa', srgb('#303030'), 0.0, 0.4, srgb('#303030'), 0.4)
M_TASTO = mat('tasto', srgb('#e0e0e0'), 0.0, 0.3, srgb('#ffffff'), 0.3)
M_ETICHETTA = mat('etichetta', srgb('#f0f0f0'), 0.0, 0.3, srgb('#ffffff'), 0.4)


# ---------------------------------------------------------------- pezzi in bmesh
def add_prism(bm, prof, x0, x1, mi=0, bevel=0.0):
    """Profilo chiuso nel piano YZ (lista di (y, z)) tirato da x0 a x1."""
    tmp = bmesh.new()
    a = [tmp.verts.new((x0, y, z)) for y, z in prof]
    b = [tmp.verts.new((x1, y, z)) for y, z in prof]
    tmp.faces.new(a)
    tmp.faces.new(list(reversed(b)))
    n = len(prof)
    for i in range(n):
        j = (i + 1) % n
        tmp.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(tmp, faces=tmp.faces)
    if bevel > 0:
        bmesh.ops.bevel(tmp, geom=list(tmp.edges), offset=bevel, segments=2, profile=0.5, affect='EDGES',
                        clamp_overlap=True)
    for f in tmp.faces:
        f.material_index = mi
    merge(bm, tmp)


def add_box(bm, x0, x1, y0, y1, z0, z1, mi=0, bevel=0.0):
    add_prism(bm, [(y0, z0), (y1, z0), (y1, z1), (y0, z1)], x0, x1, mi, bevel)


def add_cyl(bm, center, axis, r, h, mi=0, seg=24):
    tmp = bmesh.new()
    bmesh.ops.create_cone(tmp, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=h)
    z = Vector((0, 0, 1))
    rot = z.rotation_difference(Vector(axis).normalized()).to_matrix().to_4x4()
    bmesh.ops.transform(tmp, matrix=Matrix.Translation(center) @ rot, verts=tmp.verts)
    for f in tmp.faces:
        f.material_index = mi
    merge(bm, tmp)


def add_pyramid(bm, base, half, h, mi=0):
    """Piramide a base quadrata (lato 2·half) appoggiata in base, alta h."""
    tmp = bmesh.new()
    bmesh.ops.create_cone(tmp, cap_ends=True, segments=4, radius1=half * math.sqrt(2), radius2=0.0, depth=h)
    rot = Matrix.Rotation(math.pi / 4, 4, 'Z')
    bmesh.ops.transform(tmp, matrix=Matrix.Translation(base + Vector((0, 0, h / 2))) @ rot, verts=tmp.verts)
    for f in tmp.faces:
        f.material_index = mi
    merge(bm, tmp)


def merge(bm, tmp):
    me = bpy.data.meshes.new('_tmp')
    tmp.to_mesh(me)
    tmp.free()
    bm.from_mesh(me)
    bpy.data.meshes.remove(me)


def out_normal(p0, p1):
    """Perpendicolare al tratto p0→p1 (nel piano YZ) che guarda fuori, verso chi gioca o verso l'alto."""
    dy, dz = p1[0] - p0[0], p1[1] - p0[1]
    l = math.hypot(dy, dz)
    n = (-dz / l, dy / l)
    if n[0] * -1 + n[1] * 0.3 < 0:
        n = (-n[0], -n[1])
    return n


def add_slab(bm, p0, p1, x0, x1, t, mi=0, bevel=0.0, back=0.0):
    """Lastra sul tratto p0→p1, spessa t verso fuori (e back verso dentro)."""
    n = out_normal(p0, p1)
    q = lambda p, s: (p[0] + n[0] * s, p[1] + n[1] * s)
    add_prism(bm, [q(p0, -back), q(p1, -back), q(p1, t), q(p0, t)], x0, x1, mi, bevel)


def add_tube(bm, pts, x, s, mi=0):
    """Striscia quadrata di lato s lungo una spezzata nel piano YZ, alla x data (i led)."""
    for p0, p1 in zip(pts, pts[1:]):
        n = out_normal(p0, p1)
        dy, dz = p1[0] - p0[0], p1[1] - p0[1]
        l = math.hypot(dy, dz)
        e = (dy / l * s * 0.5, dz / l * s * 0.5)  # un po' più lunga, così gli angoli si chiudono
        a = (p0[0] - e[0], p0[1] - e[1])
        b = (p1[0] + e[0], p1[1] + e[1])
        add_prism(bm, [a, b, (b[0] + n[0] * s, b[1] + n[1] * s), (a[0] + n[0] * s, a[1] + n[1] * s)],
                  x - s / 2, x + s / 2, mi)


def face_quad(bm, p0, p1, x0, x1, off, mi=0):
    """Rettangolo sul tratto p0 (in basso) → p1 (in alto), staccato di off verso fuori; UV da 0 a 1
    (u da sinistra a destra guardandolo, v dal basso in alto)."""
    n = out_normal(p0, p1)
    q = lambda p: (p[0] + n[0] * off, p[1] + n[1] * off)
    a, b = q(p0), q(p1)
    v = [bm.verts.new((x0, a[0], a[1])), bm.verts.new((x1, a[0], a[1])),
         bm.verts.new((x1, b[0], b[1])), bm.verts.new((x0, b[0], b[1]))]
    f = bm.faces.new(v)
    f.material_index = mi
    uv = bm.loops.layers.uv.verify()
    for loop, c in zip(f.loops, [(0, 0), (1, 0), (1, 1), (0, 1)]):
        loop[uv].uv = c
    if f.normal.y > 0:
        f.normal_flip()
    return f


def face_curve(bm, pts, x0, x1, off, mi=0):
    """Striscia lungo la curva (dal basso in alto), staccata di off verso fuori; UV da 0 a 1 lungo la curva."""
    uv = bm.loops.layers.uv.verify()
    L = [0.0]
    for p0, p1 in zip(pts, pts[1:]):
        L.append(L[-1] + math.hypot(p1[0] - p0[0], p1[1] - p0[1]))
    rows = []
    for i, p in enumerate(pts):
        p0, p1 = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
        n = out_normal(p0, p1)
        y, z = p[0] + n[0] * off, p[1] + n[1] * off
        rows.append((bm.verts.new((x0, y, z)), bm.verts.new((x1, y, z)), L[i] / L[-1]))
    for (a0, a1, va), (b0, b1, vb) in zip(rows, rows[1:]):
        f = bm.faces.new((a0, a1, b1, b0))
        f.material_index = mi
        for loop, c in zip(f.loops, [(0, va), (1, va), (1, vb), (0, vb)]):
            loop[uv].uv = c
        if f.normal.y > 0.01:
            f.normal_flip()


def obj(name, bm, mats, parent, loc=(0, 0, 0), matrix=None):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for m in mats:
        me.materials.append(m)
    o = bpy.data.objects.new(name, me)
    col.objects.link(o)
    o.parent = parent
    if matrix is not None:
        o.matrix_parent_inverse = Matrix.Identity(4)
        o.matrix_basis = matrix
    else:
        o.location = loc
    for p in me.polygons:
        p.use_smooth = False
    return o


def deck_button(name, parent, p0, p1, x, s, mats, round_=False):
    """Tasto sul piano dei comandi (tratto p0→p1), a frazione s del tratto. Origine sotto, z locale fuori dal piano."""
    n = out_normal(p0, p1)
    py, pz = p0[0] + (p1[0] - p0[0]) * s, p0[1] + (p1[1] - p0[1]) * s
    zl = Vector((0, n[0], n[1]))
    xl = Vector((1, 0, 0))
    yl = zl.cross(xl)
    rot = Matrix((xl, yl, zl)).transposed().to_4x4()
    m = Matrix.Translation((x, py, pz)) @ rot
    bm = bmesh.new()
    uv = bm.loops.layers.uv.verify()
    if round_:
        add_cyl(bm, Vector((0, 0, 0.004)), (0, 0, 1), 0.05, 0.008, 1, 32)  # ghiera
        add_cyl(bm, Vector((0, 0, 0.018)), (0, 0, 1), 0.04, 0.02, 0, 32)
        tf = [f for f in bm.faces if all(abs(v.co.z - 0.028) < 1e-5 for v in f.verts)]
        r = 0.04
    else:
        add_box(bm, -0.034, 0.034, -0.02, 0.02, 0.0, 0.004, 1)
        add_box(bm, -0.029, 0.029, -0.016, 0.016, 0.004, 0.018, 0, 0.002)
        tf = [f for f in bm.faces if f.normal.z > 0.99 and all(abs(v.co.z - 0.018) < 1e-4 for v in f.verts)]
        r = None
    # faccia di sopra: etichetta con UV da 0 a 1 (u verso +x, v verso chi gioca... v in alto guardando dal davanti)
    for f in tf:
        f.material_index = 2
        for loop in f.loops:
            c = loop.vert.co
            if r:
                loop[uv].uv = (c.x / (2 * r) + 0.5, -c.y / (2 * r) + 0.5)
            else:
                loop[uv].uv = ((c.x + 0.029) / 0.058, (-c.y + 0.016) / 0.032)
    return obj(name, bm, mats, parent, matrix=m)


def build(name, idx):
    L = LOOK[name]
    paint = mat('vernice_' + name, srgb(L['paint']), L['metal'], L['rough'])
    trim = mat('rifinitura_' + name, srgb(L['trim']), 0.3, 0.4)
    led = mat('led_' + name, srgb(L['led']), 0.0, 0.3, srgb(L['led']), 6.0)
    root = bpy.data.objects.new('slot_' + name, None)
    col.objects.link(root)
    root.empty_display_size = 0.3
    root.location = ((idx - 1) * SPACING, 0, 0)
    body = bmesh.new()
    mats = [paint, M_NERO, M_CROMO, M_BOCCA, trim, M_ORO]
    W = 0.34 if name != 'pitstop' else 0.33

    # profilo di fianco (y, z): il davanti è verso -y. Il piano dei comandi è il tratto deck[0] → deck[1].
    if name == 'pitstop':
        front = [(-0.20, 2.05), (-0.20, 1.58), (-0.29, 1.13)]
        deck = [(-0.30, 1.12), (-0.45, 1.035)]
        top = 2.05
    elif name == 'deserto':
        front = [(-0.20, 2.10), (-0.29, 1.12)]
        deck = [(-0.30, 1.11), (-0.46, 1.03)]
        top = 2.10
    else:
        # curva a J: in basso viene avanti, in alto è dritta
        curve = []
        for i in range(25):
            t = i / 24
            curve.append((-0.19 - 0.22 * (1 - t) ** 3, 1.13 + 1.02 * t))
        front = list(reversed(curve))
        deck = [(-0.41, 1.12), (-0.52, 1.045)]
        top = 2.15
    prof = [(0.30, 0.0), (0.30, top)] + front + [deck[0], deck[1], (deck[1][0], 0.975), (-0.31, 0.95),
                                                 (-0.31, 0.06), (-0.29, 0.0)]
    add_prism(body, prof, -W, W, 0, 0.012)
    # zoccolo nero e fascia
    add_box(body, -W - 0.005, W + 0.005, -0.315, 0.295, 0.0, 0.06, 1, 0.006)
    # lastre nere dietro agli schermi
    if name == 'pitstop':
        add_slab(body, front[2], front[1], -W + 0.01, W - 0.01, 0.012, 1, 0.004)
        add_slab(body, front[1], front[0], -W + 0.01, W - 0.01, 0.012, 1, 0.004)
        # cornice cromata tra i due schermi
        add_slab(body, (front[1][0] - 0.004, front[1][1] - 0.012), (front[1][0], front[1][1] + 0.012),
                 -W, W, 0.022, 2, 0.003)
    elif name == 'deserto':
        add_slab(body, front[1], front[0], -W + 0.01, W - 0.01, 0.012, 1, 0.004)
    else:
        for p0, p1 in zip(curve, curve[1:]):
            add_slab(body, p0, p1, -W + 0.01, W - 0.01, 0.012, 1)
    # piano dei comandi nero, con il bordo cromato davanti
    add_slab(body, deck[0], deck[1], -W, W, 0.01, 1, 0.003)
    add_box(body, -W, W, deck[1][0] - 0.012, deck[1][0] + 0.004, 0.965, deck[1][1] + 0.012, 2, 0.004)
    # bocca delle monete e vaschetta (la vaschetta è un pezzo a parte)
    add_box(body, -0.17, 0.17, -0.32, -0.30, 0.47, 0.60, 3, 0.01)
    add_box(body, -0.20, 0.20, -0.325, -0.305, 0.44, 0.63, 2, 0.008)
    # fessura delle banconote e lettore a destra, sopra la bocca
    add_box(body, 0.18, 0.28, -0.322, -0.30, 0.86, 0.93, 1, 0.006)
    add_box(body, 0.195, 0.265, -0.328, -0.32, 0.895, 0.902, 3)
    # fianchi: cornice del colore secondo attorno al disegno (il disegno è il pezzo fianco_sx / fianco_dx)
    SY0, SY1, SZ0, SZ1 = -0.17, 0.27, 0.12, top - 0.06
    for s in (-1, 1):
        xa, xb = (s * W - 0.004, s * W + 0.008) if s > 0 else (s * W - 0.008, s * W + 0.004)
        add_box(body, xa, xb, SY0 - 0.025, SY1 + 0.02, SZ0 - 0.025, SZ0, 4, 0.004)
        add_box(body, xa, xb, SY0 - 0.025, SY1 + 0.02, SZ1, SZ1 + 0.025, 4, 0.004)
        add_box(body, xa, xb, SY0 - 0.025, SY0, SZ0, SZ1, 4, 0.004)
        add_box(body, xa, xb, SY1, SY1 + 0.02, SZ0, SZ1, 4, 0.004)
    # sportello del mobile: fuga nera attorno, piastra cromata in basso
    add_box(body, -W + 0.02, W - 0.02, -0.316, -0.309, 0.935, 0.945, 1)
    add_box(body, -W + 0.02, W - 0.02, -0.316, -0.309, 0.075, 0.085, 1)
    for x in (-W + 0.02, W - 0.03):
        add_box(body, x, x + 0.01, -0.316, -0.309, 0.075, 0.945, 1)
    add_box(body, -W, W, -0.321, -0.314, 0.012, 0.055, 2, 0.003)
    # stampante dei biglietti sotto il lettore delle banconote
    add_box(body, 0.18, 0.28, -0.322, -0.30, 0.76, 0.82, 1, 0.006)
    add_box(body, 0.2, 0.26, -0.326, -0.32, 0.785, 0.79, 3)
    # casse: due griglie tonde ai lati della bocca delle monete
    for x in (-0.255, 0.255):
        add_cyl(body, Vector((x, -0.313, 0.535)), (0, -1, 0), 0.045, 0.012, 2, 24)
        add_cyl(body, Vector((x, -0.318, 0.535)), (0, -1, 0), 0.037, 0.006, 3, 24)
        for k in range(-2, 3):
            add_box(body, x - 0.03, x + 0.03, -0.323, -0.319, 0.535 + k * 0.012 - 0.002, 0.535 + k * 0.012 + 0.002, 1)

    # insegna in cima (topper)
    sb = bmesh.new()
    if name == 'pitstop':
        add_box(body, -W, W, -0.20, 0.24, top, top + 0.025, 2, 0.006)
        add_box(body, -W + 0.01, W - 0.01, -0.17, 0.22, top + 0.025, top + 0.27, 1, 0.02)
        face_quad(sb, (-0.178, top + 0.04), (-0.178, top + 0.255), -W + 0.03, W - 0.03, 0.0, 0)
    elif name == 'deserto':
        # a gradini, come la porta di un tempio
        add_box(body, -W, W, -0.21, 0.26, top, top + 0.03, 4, 0.008)
        add_box(body, -W + 0.03, W - 0.03, -0.18, 0.22, top + 0.03, top + 0.22, 1, 0.025)
        add_box(body, -W + 0.06, W - 0.06, -0.16, 0.2, top + 0.22, top + 0.27, 4, 0.02)
        face_quad(sb, (-0.188, top + 0.045), (-0.188, top + 0.205), -W + 0.05, W - 0.05, 0.0, 0)
    else:
        add_box(body, -W, W, -0.21, 0.24, top, top + 0.025, 4, 0.006)
        add_box(body, -W + 0.02, W - 0.02, -0.18, 0.22, top + 0.025, top + 0.20, 1, 0.03)
        face_quad(sb, (-0.188, top + 0.04), (-0.188, top + 0.185), -W + 0.04, W - 0.04, 0.0, 0)

    # decorazioni a tema sopra l'insegna
    if name == 'pitstop':
        # alettone posteriore di una F1: due paratie, il profilo principale e il flap, il pilone in mezzo
        h = top + 0.27
        for s in (-1, 1):
            add_prism(body, [(-0.19, h - 0.02), (0.24, h - 0.02), (0.24, h + 0.20), (-0.13, h + 0.22)],
                      s * W - 0.01 if s > 0 else s * W, s * W if s > 0 else s * W + 0.01, 0, 0.004)
        add_prism(body, [(-0.16, h + 0.10), (0.05, h + 0.13), (0.06, h + 0.15), (-0.16, h + 0.125)],
                  -W + 0.01, W - 0.01, 1, 0.004)
        add_prism(body, [(0.07, h + 0.15), (0.22, h + 0.19), (0.22, h + 0.205), (0.07, h + 0.17)],
                  -W + 0.01, W - 0.01, 0, 0.003)
        add_box(body, -0.03, 0.03, 0.0, 0.12, h - 0.02, h + 0.12, 1, 0.005)
        # luce rossa della pioggia sotto l'alettone
        add_box(body, -0.05, 0.05, -0.172, -0.165, top + 0.005, top + 0.02, 3)
    elif name == 'deserto':
        # punta della piramide d'oro in mezzo e due obelischi agli angoli
        h = top + 0.27
        add_pyramid(body, Vector((0, 0.02, h)), 0.2, 0.2, 5)
        for s in (-1, 1):
            x = s * (W - 0.02)
            add_box(body, x - 0.018, x + 0.018, -0.19, -0.15, top + 0.03, h + 0.12, 4, 0.004)
            add_pyramid(body, Vector((x, -0.17, h + 0.12)), 0.026, 0.05, 5)
    else:
        # timone della nave sopra l'insegna: anello, otto raggi con le maniglie, mozzo d'ottone
        c = Vector((0, 0.02, top + 0.36))
        R = 0.12
        for i in range(24):
            a0, a1 = 2 * math.pi * i / 24, 2 * math.pi * (i + 1) / 24
            p0 = (math.cos(a0) * R, math.sin(a0) * R)
            p1 = (math.cos(a1) * R, math.sin(a1) * R)
            mid = Vector(((p0[0] + p1[0]) / 2, 0, (p0[1] + p1[1]) / 2)) + c
            ln = math.hypot(p1[0] - p0[0], p1[1] - p0[1])
            add_cyl(body, mid, (p1[0] - p0[0], 0, p1[1] - p0[1]), 0.014, ln * 1.05, 4, 8)
        for i in range(8):
            a = 2 * math.pi * i / 8
            d = (math.cos(a), 0, math.sin(a))
            add_cyl(body, c + Vector(d) * (R / 2), d, 0.009, R, 4, 8)
            add_cyl(body, c + Vector(d) * (R + 0.04), d, 0.011, 0.06, 4, 8)
        add_cyl(body, c, (0, 1, 0), 0.04, 0.04, 5, 20)
        add_box(body, -0.03, 0.03, 0.0, 0.05, top + 0.18, c.z - 0.13, 4, 0.005)

    # cornici cromate attorno agli schermi
    def frame(p0, p1, x0, x1, off=0.014, s=0.012):
        n = out_normal(p0, p1)
        q = lambda p, t: (p[0] + n[0] * t, p[1] + n[1] * t)
        for x in (x0 - s, x1):
            add_prism(body, [q(p0, off - s), q(p1, off - s), q(p1, off + s * 0.6), q(p0, off + s * 0.6)], x, x + s, 2)
        for p in (p0, p1):
            dy, dz = p1[0] - p0[0], p1[1] - p0[1]
            l = math.hypot(dy, dz)
            e = (dy / l * s, dz / l * s)
            a = (p[0] - e[0] * (1 if p is p0 else 0), p[1] - e[1] * (1 if p is p0 else 0))
            b = (a[0] + e[0], a[1] + e[1])
            add_prism(body, [q(a, off - s), q(b, off - s), q(b, off + s * 0.6), q(a, off + s * 0.6)],
                      x0 - s, x1 + s, 2)

    if name == 'pitstop':
        frame(front[2], front[1], -W + 0.035, W - 0.035)
        frame((front[1][0], front[1][1] + 0.03), (front[0][0], front[0][1] - 0.025), -W + 0.035, W - 0.035)
    elif name == 'deserto':
        frame(front[1], front[0], -W + 0.04, W - 0.04)
    else:
        for x in (-W + 0.035 - 0.012, W - 0.035):
            for p0, p1 in zip(curve[1:-2], curve[2:-1]):
                n = out_normal(p0, p1)
                q = lambda p, t: (p[0] + n[0] * t, p[1] + n[1] * t)
                add_prism(body, [q(p0, 0.002), q(p1, 0.002), q(p1, 0.021), q(p0, 0.021)], x, x + 0.012, 2)
    obj('corpo_' + name, body, mats, root)

    # fianchi da stampare (disegni a tema, li fa il gioco): UV da 0 a 1, v dal basso in alto; il davanti della
    # macchina sta a sinistra guardando il fianco destro (dx) e a destra guardando il sinistro (sx), come nei cabinati
    for side, s in (('dx', 1), ('sx', -1)):
        fb = bmesh.new()
        x = s * (W + 0.0025)
        vs = [fb.verts.new((x, y, z)) for y, z in ((SY0, SZ0), (SY1, SZ0), (SY1, SZ1), (SY0, SZ1))]
        f = fb.faces.new(vs if s > 0 else list(reversed(vs)))
        uv = fb.loops.layers.uv.verify()
        for loop in f.loops:
            y, z = loop.vert.co.y, loop.vert.co.z
            u = (y - SY0) / (SY1 - SY0)
            loop[uv].uv = (u if s > 0 else 1 - u, (z - SZ0) / (SZ1 - SZ0))
        if (f.normal.x > 0) != (s > 0):
            f.normal_flip()
        obj('fianco_%s_%s' % (side, name), fb, [M_STAMPA], root)
    obj('insegna_' + name, sb, [M_STAMPA], root)

    # schermi (UV da 0 a 1, li disegna il gioco)
    m = 0.03  # bordo nero attorno
    if name == 'pitstop':
        sc = bmesh.new()
        p0, p1 = front[2], front[1]
        k = m / math.hypot(p1[0] - p0[0], p1[1] - p0[1])
        face_quad(sc, (p0[0] + (p1[0] - p0[0]) * k, p0[1] + (p1[1] - p0[1]) * k),
                  (p1[0] - (p1[0] - p0[0]) * k, p1[1] - (p1[1] - p0[1]) * k), -W + 0.04, W - 0.04, 0.0135, 0)
        obj('schermo_' + name, sc, [M_SCHERMO], root)
        sa = bmesh.new()
        p0, p1 = front[1], front[0]
        face_quad(sa, (p0[0], p0[1] + 0.035), (p1[0], p1[1] - 0.03), -W + 0.04, W - 0.04, 0.0135, 0)
        obj('schermo_alto_' + name, sa, [M_SCHERMO], root)
    elif name == 'deserto':
        sc = bmesh.new()
        p0, p1 = front[1], front[0]
        k = m / math.hypot(p1[0] - p0[0], p1[1] - p0[1])
        face_quad(sc, (p0[0] + (p1[0] - p0[0]) * k, p0[1] + (p1[1] - p0[1]) * k),
                  (p1[0] - (p1[0] - p0[0]) * k, p1[1] - (p1[1] - p0[1]) * k), -W + 0.045, W - 0.045, 0.0135, 0)
        obj('schermo_' + name, sc, [M_SCHERMO], root)
    else:
        sc = bmesh.new()
        face_curve(sc, curve[1:-1], -W + 0.04, W - 0.04, 0.0135, 0)
        obj('schermo_' + name, sc, [M_SCHERMO], root)

    # pannello da stampare sul davanti del mobile, sopra la bocca
    pb = bmesh.new()
    face_quad(pb, (-0.31, 0.66), (-0.31, 0.92), -0.30, 0.15, 0.003, 0)
    obj('pannello_' + name, pb, [M_STAMPA], root)

    # led: lungo i bordi davanti dei fianchi, dal mobile fino in cima, e sopra l'insegna
    lb = bmesh.new()
    path = [(-0.315, 0.08), (-0.315, 0.95)] + [deck[1], deck[0]] + list(reversed(front))
    path = [(y - 0.004, z) for y, z in path]
    for x in (-W - 0.002, W + 0.002):
        add_tube(lb, path, x, 0.014, 0)
    obj('led_' + name, lb, [led], root)

    # vaschetta delle monete (origine sul fondo, al centro)
    vb = bmesh.new()
    add_box(vb, -0.17, 0.17, -0.10, 0.0, -0.01, 0.0, 0, 0.003)  # fondo
    add_box(vb, -0.17, 0.17, -0.10, -0.09, 0.0, 0.05, 0, 0.003)  # bordo davanti
    add_box(vb, -0.18, -0.17, -0.10, 0.0, -0.01, 0.05, 0, 0.003)
    add_box(vb, 0.17, 0.18, -0.10, 0.0, -0.01, 0.05, 0, 0.003)
    obj('vassoio_' + name, vb, [M_CROMO], root, loc=(0, -0.31, 0.45))

    # tasti sul piano: 4 puntate a sinistra, GIRA tondo a destra
    tm = [M_TASTO, M_NERO, M_ETICHETTA]
    for i, b in enumerate(['1', '2', '5', '10']):
        deck_button('tasto_%s_%s' % (b, name), root, deck[0], deck[1], -W + 0.075 + i * 0.085, 0.5, tm)
    deck_button('tasto_gira_' + name, root, deck[0], deck[1], W - 0.09, 0.5, tm, round_=True)
    return root


for i, n in enumerate(MACHINES):
    build(n, i)
print('fatto', [o.name for o in col.objects if o.parent is None])
