# Tavolo da blackjack della sala giochi (docs/blackjack.md), come la foto di riferimento del proprietario (solo la
# forma, niente marchi): piano a mezzaluna col lato dritto dalla parte del banco, bordo imbottito marrone scuro coi
# portabicchieri d'acciaio incassati, panno prugna (le scritte e i cerchi li disegna blackjack_panno.py), rastrelliera
# delle fiches al centro dalla parte del banco, sabot delle carte a destra, base bianca a piramide rovesciata a
# gradini orizzontali su un piede largo bianco a mezzaluna col bordo d'acciaio; cinque sgabelli alti girevoli.
# Tutto con bmesh, superfici lisce. Z in alto, il banco (lato dritto) verso +Y, i giocatori verso -Y (nel GLB il
# davanti, -Y, diventa +z in three). Tutto all'origine. Misure vere in metri: largo 1,90, profondo 1,02, panno a 86 cm.
# Pezzi nel vuoto «blackjack»:
#   tavolo: fermo (bordo, fascia, piano, base, piede, portabicchieri, rastrelliera con le fiches, sabot);
#   panno: faccia del panno, UV da 0 a 1 sul rettangolo X0..X1 × Y0..Y1 (u da sinistra a destra guardando dai
#     giocatori, v dai giocatori verso il banco);
#   sgabello_base_0…4: piede fermo; sgabello_0…4: seduta girevole, origine sull'asse all'altezza del perno, il
#     davanti (+Y locale) già girato verso il tavolo. I posti vanno da sinistra a destra guardando dai giocatori.
#   fiche_1, fiche_5, fiche_10, fiche_25: una per valore (il gioco le copia).
# Alla fine stampa le misure che servono al gioco (posti, cerchi delle puntate, panno).
import bpy, bmesh, math, os
from mathutils import Vector, Matrix

SMOOTH = math.radians(38)

col = bpy.data.collections.get('blackjack') or bpy.data.collections.new('blackjack')
if col.name not in bpy.context.scene.collection.children:
    bpy.context.scene.collection.children.link(col)
for o in list(col.objects):
    bpy.data.objects.remove(o, do_unlink=True)
for m in list(bpy.data.meshes):
    if m.users == 0:
        bpy.data.meshes.remove(m)


def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def mat(name, color, metal=0.0, rough=0.5):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*srgb(color), 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    m.diffuse_color = (*srgb(color), 1)
    return m


M_PELLE = mat('bj_pelle', '#3b2b28', 0.0, 0.45)  # bordo imbottito: pelle marrone scuro opaca
M_FASCIA = mat('bj_fascia', '#2e2220', 0.0, 0.4)
M_GRIGIO = mat('bj_grigio', '#8c8a8c', 0.0, 0.35)  # filetti sotto il bordo
M_BIANCO = mat('bj_bianco', '#e8e8ea', 0.0, 0.22)  # base e piede laccati bianchi
M_BIANCO_SCURO = mat('bj_bianco_scuro', '#bdbdc2', 0.0, 0.3)  # fondo delle scanalature
M_NERO = mat('bj_nero', '#0f0e10', 0.1, 0.4)
M_ACCIAIO = mat('bj_acciaio', '#d8d9dc', 1.0, 0.12)
M_PANNO = mat('bj_panno', '#6e4b55', 0.0, 0.92)
M_LEGNO = mat('bj_legno_scuro', '#3a2c2a', 0.0, 0.35)  # rastrelliera e sabot
M_DORSO = mat('bj_dorso_carte', '#b02a36', 0.0, 0.4)  # dorso delle carte nel sabot
M_SEDUTA = mat('bj_seduta', '#3b2b28', 0.0, 0.5)
M_FICHES = mat('fiches', '#ffffff', 0.0, 0.35)
_fi = r'C:\Users\User\Documents\GitHub\copilot\blender\textures\fiches.png'
if os.path.exists(_fi):
    _nt = M_FICHES.node_tree
    _b = next(n for n in _nt.nodes if n.type == 'BSDF_PRINCIPLED')
    _tn = next((n for n in _nt.nodes if n.type == 'TEX_IMAGE'), None) or _nt.nodes.new('ShaderNodeTexImage')
    _tn.image = bpy.data.images.load(_fi, check_existing=True)
    _nt.links.new(_tn.outputs['Color'], _b.inputs['Base Color'])
CHIP_R, CHIP_H = 0.0195, 0.0034
CHIP_UV = [(0.25, 0.75), (0.75, 0.75), (0.25, 0.25), (0.75, 0.25)]  # 1, 5, 10, 25 nell'immagine (come la roulette)


def merge(bm, tmp):
    me = bpy.data.meshes.new('_tmp')
    tmp.to_mesh(me)
    tmp.free()
    bm.from_mesh(me)
    bpy.data.meshes.remove(me)


def tag(tmp, mi):
    for f in tmp.faces:
        f.material_index = mi


def obj(name, bm, mats, parent, loc=(0, 0, 0)):
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for m in mats:
        me.materials.append(m)
    for p in me.polygons:
        p.use_smooth = True
    try:
        me.set_sharp_from_angle(angle=SMOOTH)
    except AttributeError:
        me.use_auto_smooth = True
        me.auto_smooth_angle = SMOOTH
    o = bpy.data.objects.new(name, me)
    col.objects.link(o)
    o.parent = parent
    o.location = loc
    return o


def chip(bm, pos, value, mi, axis=None, spin=0.0, seg=18):
    """Una fiche col disegno sopra e sotto e le strisce sul fianco; pos = centro della faccia di sotto."""
    tmp = bmesh.new()
    uv = tmp.loops.layers.uv.verify()
    uc, vc = CHIP_UV[value]
    ru = 0.24
    bot, top = [], []
    for i in range(seg):
        a = 2 * math.pi * i / seg + spin
        bot.append(tmp.verts.new((CHIP_R * math.cos(a), CHIP_R * math.sin(a), 0)))
        top.append(tmp.verts.new((CHIP_R * math.cos(a), CHIP_R * math.sin(a), CHIP_H)))
    fb = tmp.faces.new(list(reversed(bot)))
    ft = tmp.faces.new(top)
    for f in (fb, ft):
        for l in f.loops:
            c = l.vert.co
            l[uv].uv = (uc + c.x / CHIP_R * ru, vc + c.y / CHIP_R * ru)
    for i in range(seg):
        j = (i + 1) % seg
        f = tmp.faces.new((bot[i], bot[j], top[j], top[i]))
        for l in f.loops:
            c = l.vert.co
            a = math.atan2(c.y, c.x)
            l[uv].uv = (uc + math.cos(a) * ru * 0.96, vc + math.sin(a) * ru * 0.96)
    if axis is not None:
        rotm = Vector((0, 0, 1)).rotation_difference(Vector(axis).normalized()).to_matrix().to_4x4()
        bmesh.ops.transform(tmp, matrix=rotm, verts=tmp.verts)
    bmesh.ops.translate(tmp, vec=Vector(pos), verts=tmp.verts)
    tag(tmp, mi)
    merge(bm, tmp)


def lathe(bm, prof, mi, seg=64, a0=0.0, a1=2 * math.pi, center=(0, 0, 0)):
    """Superficie di rotazione attorno a Z: prof = [(raggio, z), …]."""
    tmp = bmesh.new()
    full = abs(a1 - a0 - 2 * math.pi) < 1e-6
    cols = seg if full else seg + 1
    rows = []
    for k in range(cols):
        a = a0 + (a1 - a0) * k / seg
        rows.append([tmp.verts.new((center[0] + r * math.cos(a), center[1] + r * math.sin(a), center[2] + z))
                     for r, z in prof])
    for k in range(seg):
        r0, r1 = rows[k], rows[(k + 1) % cols]
        for i in range(len(prof) - 1):
            vs = (r0[i], r1[i], r1[i + 1], r0[i + 1])
            if len(set(vs)) == 4:
                tmp.faces.new(vs)
    bmesh.ops.remove_doubles(tmp, verts=tmp.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(tmp, faces=tmp.faces)
    tag(tmp, mi)
    merge(bm, tmp)


def rounded(prof_pts, r=0.006, n=2):
    """Arrotonda gli angoli di un profilo chiuso [(a, b), …]."""
    out = []
    m = len(prof_pts)
    for i in range(m):
        p0, p1, p2 = Vector(prof_pts[i - 1]), Vector(prof_pts[i]), Vector(prof_pts[(i + 1) % m])
        a, b = p0 - p1, p2 - p1
        la, lb = a.length, b.length
        if la < 1e-9 or lb < 1e-9:
            continue
        rr = min(r, la * 0.45, lb * 0.45)
        s, e = p1 + a.normalized() * rr, p1 + b.normalized() * rr
        for k in range(n + 1):
            t = k / n
            q = (1 - t) ** 2 * s + 2 * (1 - t) * t * p1 + t * t * e
            out.append((q.x, q.y))
    return out


def rbox(bm, c, s, mi, rot=0.0, bevel=0.004, segs=3):
    tmp = bmesh.new()
    bmesh.ops.create_cube(tmp, size=1.0)
    bmesh.ops.scale(tmp, vec=Vector(s), verts=tmp.verts)
    if bevel:
        bmesh.ops.bevel(tmp, geom=list(tmp.edges), offset=bevel, segments=segs, profile=0.5, affect='EDGES',
                        clamp_overlap=True)
    bmesh.ops.rotate(tmp, verts=tmp.verts, cent=Vector((0, 0, 0)), matrix=Matrix.Rotation(rot, 3, 'Z'))
    bmesh.ops.translate(tmp, vec=Vector(c), verts=tmp.verts)
    tag(tmp, mi)
    merge(bm, tmp)


def cyl(bm, center, r, h, mi, seg=32):
    tmp = bmesh.new()
    bmesh.ops.create_cone(tmp, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=h)
    bmesh.ops.translate(tmp, vec=Vector(center), verts=tmp.verts)
    tag(tmp, mi)
    merge(bm, tmp)


def prism(bm, pts, z0, z1, mi):
    """Solido dritto: il contorno pts (x, y, antiorario) da z0 a z1, coperchi triangolati."""
    tmp = bmesh.new()
    bot = [tmp.verts.new((x, y, z0)) for x, y in pts]
    top = [tmp.verts.new((x, y, z1)) for x, y in pts]
    fb = tmp.faces.new(list(reversed(bot)))
    ft = tmp.faces.new(top)
    n = len(pts)
    for i in range(n):
        j = (i + 1) % n
        tmp.faces.new((bot[i], bot[j], top[j], top[i]))
    bmesh.ops.triangulate(tmp, faces=[fb, ft])
    bmesh.ops.recalc_face_normals(tmp, faces=tmp.faces)
    tag(tmp, mi)
    merge(bm, tmp)


# ---------------------------------------------------------------- contorno del piano (mezzaluna)
R, RY, CR = 0.95, 0.92, 0.10  # mezza larghezza, profondità dell'arco, raggio degli angoli dietro
YB = 0.50  # lato dritto del banco
YC = YB - CR  # centro dell'arco
FZ = 0.86  # altezza del panno


def arc_pt(t):
    return Vector((R * math.cos(t), YC + RY * math.sin(t)))


def arc_n(t):
    """Normale verso fuori del bordo nel punto t dell'arco."""
    return Vector((math.cos(t) / R, math.sin(t) / RY)).normalized()


def outline(n_arc=96):
    """Contorno antiorario, con il peso w del bordo per ogni punto (1 sull'arco, più sottile dietro dal banco)."""
    pts, w = [], []
    for i in range(n_arc + 1):  # arco: da sinistra (t = -pi) passando davanti (-pi/2) fino a destra (0)
        t = -math.pi + math.pi * i / n_arc
        pts.append(tuple(arc_pt(t)))
        w.append(1.0)
    for i in range(1, 9):  # angolo dietro a destra
        a = math.pi / 2 * i / 8
        pts.append((R - CR + CR * math.cos(a), YC + CR * math.sin(a)))
        w.append(1.0 - 0.55 * i / 8)
    for i in range(1, 24):  # lato dritto del banco
        pts.append((R - CR - 2 * (R - CR) * i / 24, YB))
        w.append(0.45)
    for i in range(0, 8):  # angolo dietro a sinistra
        a = math.pi / 2 + math.pi / 2 * i / 8
        pts.append((-(R - CR) + CR * math.cos(a), YC + CR * math.sin(a)))
        w.append(0.45 + 0.55 * i / 8)
    return pts, w


def offset(pts, ds):
    """Contorno spostato verso dentro di ds[i] in ogni punto (numero o lista)."""
    n = len(pts)
    if not isinstance(ds, (list, tuple)):
        ds = [ds] * n
    out = []
    for i in range(n):
        p0, p1, p2 = Vector(pts[i - 1]), Vector(pts[i]), Vector(pts[(i + 1) % n])
        e0 = (p1 - p0).normalized()
        e1 = (p2 - p1).normalized()
        n0 = Vector((-e0.y, e0.x))
        n1 = Vector((-e1.y, e1.x))
        m = n0 + n1
        if m.length < 1e-6:
            m = n0
        m.normalize()
        k = max(0.5, m.dot(n0))
        q = p1 + m * (ds[i] / k)
        out.append((q.x, q.y))
    return out


def sweep(bm, base, w, profile, mi):
    """Tubo chiuso: la sezione profile [(d verso dentro, z), …] fatta scorrere lungo il contorno; d scalato da w."""
    rings = []
    for d, z in profile:
        rings.append([bm.verts.new((x, y, z)) for x, y in offset(base, [d * wi for wi in w])])
    n, m = len(base), len(profile)
    faces = []
    for k in range(m):
        r0, r1 = rings[k], rings[(k + 1) % m]
        for i in range(n):
            j = (i + 1) % n
            f = bm.faces.new((r0[i], r0[j], r1[j], r1[i]))
            f.material_index = mi
            faces.append(f)
    bmesh.ops.recalc_face_normals(bm, faces=faces)


def scaled(pts, s, c=(0.0, 0.05)):
    return [(c[0] + (x - c[0]) * s, c[1] + (y - c[1]) * s) for x, y in pts]


root = bpy.data.objects.new('blackjack', None)
col.objects.link(root)
root.empty_display_size = 0.4

OUT, WGT = outline()
RIM = 0.13  # larghezza del bordo sull'arco
INN = offset(OUT, [RIM * 0.96 * w for w in WGT])

# ================================================================ tavolo
bm = bmesh.new()
mats = [M_PELLE, M_FASCIA, M_GRIGIO, M_BIANCO, M_BIANCO_SCURO, M_NERO, M_ACCIAIO, M_LEGNO, M_DORSO, M_FICHES]
# piano sotto il panno e fondo sotto la fascia
tmp = bmesh.new()
f = tmp.faces.new([tmp.verts.new((x, y, FZ - 0.006)) for x, y in INN])
bmesh.ops.triangulate(tmp, faces=[f])
tag(tmp, 5)
merge(bm, tmp)
tmp = bmesh.new()
f = tmp.faces.new([tmp.verts.new((x, y, FZ - 0.125)) for x, y in reversed(offset(OUT, 0.02))])
bmesh.ops.triangulate(tmp, faces=[f])
tag(tmp, 1)
merge(bm, tmp)
# fascia sotto il bordo, poi due filetti (grigio chiaro e scuro) come nella foto
sweep(bm, OUT, [1.0] * len(OUT), rounded([(0.01, FZ - 0.1), (0.008, FZ - 0.045), (0.14, FZ - 0.045),
                                           (0.14, FZ - 0.1)], 0.005, 2), 1)
sweep(bm, OUT, [1.0] * len(OUT), rounded([(0.006, FZ - 0.112), (0.004, FZ - 0.1), (0.12, FZ - 0.1),
                                           (0.12, FZ - 0.112)], 0.003, 1), 2)
sweep(bm, OUT, [1.0] * len(OUT), rounded([(0.014, FZ - 0.126), (0.012, FZ - 0.112), (0.12, FZ - 0.112),
                                           (0.12, FZ - 0.126)], 0.003, 1), 1)

# ---------------------------------------------------------------- bordo imbottito (pezzo a parte: ci si scavano i
# portabicchieri)
rim = bmesh.new()
sweep(rim, OUT, WGT, rounded([(0.0, FZ - 0.05), (-0.012, FZ - 0.02), (-0.01, FZ + 0.02), (0.02, FZ + 0.048),
                              (0.075, FZ + 0.054), (0.115, FZ + 0.04), (RIM, FZ + 0.014), (RIM, FZ - 0.004),
                              (0.11, FZ - 0.03), (0.03, FZ - 0.05)], 0.012, 3), 0)
bordo = obj('bordo', rim, [M_PELLE, M_NERO], root)

# posti: cinque, da sinistra a destra guardando dai giocatori; portabicchieri tra un posto e l'altro e ai lati
SEAT_T = [-math.pi / 2 - 2 * 0.43 + 0.43 * k for k in range(5)]
CUP_T = [-math.pi / 2 + 0.43 * (k - 2.5) for k in range(6)]
CUP_R, CUP_IN = 0.032, 0.068


def cut(target, cutter_bm):
    """Toglie dal pezzo la forma del taglio (booleana, un taglio alla volta)."""
    cut_ob = obj('_taglio', cutter_bm, [M_NERO], None)
    mod = target.modifiers.new('taglio', 'BOOLEAN')
    mod.operation = 'DIFFERENCE'
    mod.object = cut_ob
    mod.solver = 'EXACT'
    if hasattr(mod, 'material_mode'):
        mod.material_mode = 'INDEX'
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(target.evaluated_get(dg))
    cb = bmesh.new()
    cb.from_mesh(me)
    bmesh.ops.remove_doubles(cb, verts=cb.verts, dist=1e-5)
    bmesh.ops.dissolve_degenerate(cb, edges=cb.edges, dist=1e-5)
    bmesh.ops.recalc_face_normals(cb, faces=cb.faces)
    cb.to_mesh(me)
    cb.free()
    old = target.data
    target.modifiers.clear()
    target.data = me
    bpy.data.meshes.remove(old)
    bpy.data.objects.remove(cut_ob, do_unlink=True)


CUPS = []
for t in CUP_T:
    p = arc_pt(t) - arc_n(t) * CUP_IN
    CUPS.append(p)
    tc = bmesh.new()
    cyl(tc, (p.x, p.y, FZ + 0.02), CUP_R, 0.2, 0, 40)
    cut(bordo, tc)
for p_ in bordo.data.polygons:
    p_.use_smooth = True
try:
    bordo.data.set_sharp_from_angle(angle=SMOOTH)
except AttributeError:
    pass
# portabicchieri: tubo d'acciaio col bordino e il fondo scuro. Il bordo imbottito è curvo, quindi il bordino segue
# la pelle punto per punto (altezza presa col raggio dall'alto sul bordo già scavato): niente fessure né pezzi sepolti.


def rim_z(x, y):
    hit, loc, _n, _i = bordo.ray_cast(Vector((x, y, FZ + 0.2)), Vector((0, 0, -1)))
    return loc.z if hit else FZ + 0.05


def cup_lip(bm, p, seg=48):
    tmp = bmesh.new()
    prof = [(CUP_R + 0.007, -0.0012), (CUP_R + 0.0065, 0.0012), (CUP_R + 0.004, 0.0028), (CUP_R + 0.0008, 0.0024),
            (CUP_R - 0.0012, 0.0004)]
    rows = []
    for k in range(seg):
        a = 2 * math.pi * k / seg
        c, s = math.cos(a), math.sin(a)
        # la pelle più alta sotto la larghezza del bordino, così il bordino non ci affonda mai
        h = max(rim_z(p.x + c * r, p.y + s * r) for r in (CUP_R + 0.001, CUP_R + 0.004, CUP_R + 0.0075))
        ring = [tmp.verts.new((p.x + c * r, p.y + s * r, h + dz)) for r, dz in prof]
        ring.append(tmp.verts.new((p.x + c * (CUP_R - 0.0012), p.y + s * (CUP_R - 0.0012), FZ - 0.045)))
        rows.append(ring)
    for k in range(seg):
        r0, r1 = rows[k], rows[(k + 1) % seg]
        for i in range(len(r0) - 1):
            tmp.faces.new((r0[i], r1[i], r1[i + 1], r0[i + 1]))
    bmesh.ops.recalc_face_normals(tmp, faces=tmp.faces)
    tag(tmp, 6)
    merge(bm, tmp)


for p in CUPS:
    cup_lip(bm, p)
    lathe(bm, [(0.0, FZ - 0.0435), (CUP_R - 0.002, FZ - 0.0435)], 5, 40, center=(p.x, p.y, 0))

# ---------------------------------------------------------------- base: piramide rovesciata a gradini orizzontali
BASE_OUT, _ = outline(40)
Z_BASE0, Z_BASE1 = 0.11, FZ - 0.126
STEPS = 11
S0, S1 = 0.3, 0.6  # quanto è larga la base in basso e in alto rispetto al piano
h = (Z_BASE1 - Z_BASE0) / STEPS
for k in range(STEPS):
    s_lo = S0 + (S1 - S0) * k / STEPS
    s_hi = S0 + (S1 - S0) * (k + 1) / STEPS
    z0, z1 = Z_BASE0 + k * h, Z_BASE0 + (k + 1) * h
    # gradino: da largo s_lo a s_hi, con lo spigolo in alto arrotondato (fatto con tre anelli)
    tmp = bmesh.new()
    rings = []
    for s, z in ((s_lo - 0.004, z0 + 0.003), (s_hi - 0.002, z1 - 0.008), (s_hi, z1 - 0.004), (s_hi - 0.004, z1)):
        rings.append([tmp.verts.new((x, y, z)) for x, y in scaled(BASE_OUT, s)])
    n = len(BASE_OUT)
    for a in range(len(rings) - 1):
        for i in range(n):
            j = (i + 1) % n
            tmp.faces.new((rings[a][i], rings[a][j], rings[a + 1][j], rings[a + 1][i]))
    ft = tmp.faces.new(rings[-1])
    bmesh.ops.triangulate(tmp, faces=[ft])
    bmesh.ops.recalc_face_normals(tmp, faces=tmp.faces)
    tag(tmp, 3)
    merge(bm, tmp)
    # anima scura un po' rientrata: si vede nella fessura tra un gradino e l'altro
    prism(bm, scaled(BASE_OUT, s_lo - 0.02), z0 - 0.002, z0 + 0.004, 4)
prism(bm, scaled(BASE_OUT, S1 - 0.03), Z_BASE1 - 0.002, FZ - 0.12, 4)

# ---------------------------------------------------------------- piede largo bianco a mezzaluna, col bordo d'acciaio
FOOT_S = 0.66
FOOT = scaled(BASE_OUT, FOOT_S)
tmp = bmesh.new()
rings = []
for d, z in ((0.0, 0.0), (0.0, 0.07), (0.008, 0.088), (0.022, 0.096), (0.05, 0.1)):
    rings.append([tmp.verts.new((x, y, z)) for x, y in offset(FOOT, d)])
n = len(FOOT)
for a in range(len(rings) - 1):
    for i in range(n):
        j = (i + 1) % n
        tmp.faces.new((rings[a][i], rings[a][j], rings[a + 1][j], rings[a + 1][i]))
ft = tmp.faces.new(rings[-1])
fb = tmp.faces.new(list(reversed(rings[0])))
bmesh.ops.triangulate(tmp, faces=[ft, fb])
bmesh.ops.recalc_face_normals(tmp, faces=tmp.faces)
tag(tmp, 3)
merge(bm, tmp)
# fascia d'acciaio lungo l'arco del piede, staccata di 3 cm, con i reggi
arc_foot = [p for p in offset(FOOT, -0.03)[:41]]
tmp = bmesh.new()
lo = [tmp.verts.new((x, y, 0.035)) for x, y in arc_foot]
hi = [tmp.verts.new((x, y, 0.075)) for x, y in arc_foot]
lo2 = [tmp.verts.new((x, y, 0.035)) for x, y in offset(arc_foot + list(reversed(arc_foot)), 0.004)[:len(arc_foot)]]
hi2 = [tmp.verts.new((x, y, 0.075)) for x, y in offset(arc_foot + list(reversed(arc_foot)), 0.004)[:len(arc_foot)]]
for i in range(len(arc_foot) - 1):
    for q in ((lo[i], lo[i + 1], hi[i + 1], hi[i]), (hi[i], hi[i + 1], hi2[i + 1], hi2[i]),
              (hi2[i], hi2[i + 1], lo2[i + 1], lo2[i]), (lo2[i], lo2[i + 1], lo[i + 1], lo[i])):
        tmp.faces.new(q)
for e in (0, len(arc_foot) - 1):
    tmp.faces.new((lo[e], hi[e], hi2[e], lo2[e]))
bmesh.ops.recalc_face_normals(tmp, faces=tmp.faces)
tag(tmp, 6)
merge(bm, tmp)
for k in range(6):
    i = round(3 + (len(arc_foot) - 7) * k / 5)
    a_, b_ = Vector(arc_foot[i]), Vector(FOOT[i])
    mid_ = (a_ + b_) / 2
    d_ = b_ - a_
    rbox(bm, (mid_.x, mid_.y, 0.055), (0.012, d_.length + 0.004, 0.012), 6, math.atan2(d_.y, d_.x) - math.pi / 2,
         0.002, 1)

# ---------------------------------------------------------------- rastrelliera delle fiches (dalla parte del banco)
RACK_C, RACK_W, RACK_D = Vector((0.0, YB - 0.06 - 0.09)), 0.56, 0.15
SLOTS = 10
tmp = bmesh.new()
rbox(tmp, (RACK_C.x, RACK_C.y, FZ + 0.012), (RACK_W, RACK_D, 0.036), 7, 0.0, 0.008, 3)
merge(bm, tmp)
SLOT_W = (RACK_W - 0.04) / SLOTS
RACK_VALS = [3, 3, 2, 2, 1, 1, 1, 0, 0, 0]
for k in range(SLOTS):
    x = RACK_C.x - (RACK_W - 0.04) / 2 + SLOT_W * (k + 0.5)
    # fondo della tacca (scuro) e il rotolo di fiches coricato lungo la tacca
    rbox(bm, (x, RACK_C.y, FZ + 0.03), (SLOT_W - 0.006, RACK_D - 0.03, 0.002), 5, 0.0, 0.0, 1)
    n = int((RACK_D - 0.04) / CHIP_H) - 2 * (k % 3)
    y0 = RACK_C.y - n * CHIP_H / 2
    for q in range(n):
        chip(bm, (x, y0 + q * CHIP_H, FZ + 0.031 + CHIP_R * 0.75), RACK_VALS[k], 9, (0, 1, 0), (q * 53 % 13) * 0.45, 14)

# ---------------------------------------------------------------- sabot delle carte (a destra del banco)
SHOE_C, SHOE_ROT = Vector((0.5, YB - 0.2)), math.radians(28)
shoe = bmesh.new()
prof = [(-0.1, 0.0), (0.1, 0.0), (0.1, 0.12), (0.075, 0.125), (-0.06, 0.075), (-0.1, 0.05)]  # (y, z): -y = bocca
SW = 0.07
for sx in (-SW, SW):
    pass
v_l = [shoe.verts.new((-SW, y, z)) for y, z in prof]
v_r = [shoe.verts.new((SW, y, z)) for y, z in prof]
shoe.faces.new(list(reversed(v_l)))
shoe.faces.new(v_r)
for i in range(len(prof)):
    j = (i + 1) % len(prof)
    shoe.faces.new((v_l[i], v_l[j], v_r[j], v_r[i]))
bmesh.ops.recalc_face_normals(shoe, faces=shoe.faces)
bmesh.ops.bevel(shoe, geom=list(shoe.edges), offset=0.006, segments=2, profile=0.5, affect='EDGES', clamp_overlap=True)
tag(shoe, 7)
# piastra d'acciaio sul davanti inclinato e la carta che esce dalla bocca
plate = bmesh.new()
rbox(plate, (0, -0.08, 0.064), (2 * SW + 0.006, 0.05, 0.004), 6, 0.0, 0.0015, 1)
bmesh.ops.rotate(plate, verts=plate.verts, cent=Vector((0, -0.08, 0.064)), matrix=Matrix.Rotation(math.atan2(0.025, 0.04), 3, 'X'))
merge(shoe, plate)
card = bmesh.new()
rbox(card, (0, -0.095, 0.03), (0.063, 0.04, 0.0015), 8, 0.0, 0.0, 1)
bmesh.ops.rotate(card, verts=card.verts, cent=Vector((0, -0.095, 0.03)), matrix=Matrix.Rotation(0.5, 3, 'X'))
merge(shoe, card)
bmesh.ops.rotate(shoe, verts=shoe.verts, cent=Vector((0, 0, 0)), matrix=Matrix.Rotation(SHOE_ROT, 3, 'Z'))
bmesh.ops.translate(shoe, vec=Vector((SHOE_C.x, SHOE_C.y, FZ)), verts=shoe.verts)
merge(bm, shoe)
obj('tavolo', bm, mats, root)

# ================================================================ fiches per il gioco (una per valore)
for v, name in enumerate(('fiche_1', 'fiche_5', 'fiche_10', 'fiche_25')):
    fb = bmesh.new()
    chip(fb, (0, 0, 0), v, 0, None, 0.0, 24)
    obj(name, fb, [M_FICHES], root, loc=(0.0, 0.0, 0.7))

# ================================================================ panno
bm = bmesh.new()
uv = bm.loops.layers.uv.verify()
xs = [p[0] for p in INN]
ys = [p[1] for p in INN]
X0, X1, Y0, Y1 = min(xs), max(xs), min(ys), max(ys)
f = bm.faces.new([bm.verts.new((x, y, FZ)) for x, y in INN])
for loop in f.loops:
    c = loop.vert.co
    loop[uv].uv = ((c.x - X0) / (X1 - X0), (c.y - Y0) / (Y1 - Y0))
bmesh.ops.triangulate(bm, faces=[f])
obj('panno', bm, [M_PANNO], root)

# ================================================================ sgabelli alti girevoli
SEAT_Z = 0.68  # cima del cuscino
PIVOT = 0.56
SEATS = []
for t in SEAT_T:
    p = arc_pt(t) + arc_n(t) * 0.46
    SEATS.append(p)


def stool(i, p):
    # piede fermo: base tonda nera con l'anello d'acciaio, colonna d'acciaio, poggiapiedi ad anello
    bm = bmesh.new()
    lathe(bm, [(0.0, 0.0), (0.2, 0.0), (0.205, 0.006), (0.2, 0.018), (0.12, 0.03), (0.04, 0.04), (0.0, 0.04)], 1, 40)
    lathe(bm, [(0.032, 0.04), (0.03, 0.2), (0.026, PIVOT), (0.0, PIVOT)], 0, 24)
    tor = bmesh.new()
    rr, tr = 0.17, 0.011
    ring = []
    for k in range(40):
        a = 2 * math.pi * k / 40
        ring.append([tor.verts.new(((rr + tr * math.cos(b)) * math.cos(a), (rr + tr * math.cos(b)) * math.sin(a),
                                    0.3 + tr * math.sin(b))) for b in (2 * math.pi * j / 10 for j in range(10))])
    for k in range(40):
        for j in range(10):
            tor.faces.new((ring[k][j], ring[(k + 1) % 40][j], ring[(k + 1) % 40][(j + 1) % 10], ring[k][(j + 1) % 10]))
    bmesh.ops.recalc_face_normals(tor, faces=tor.faces)
    tag(tor, 0)
    merge(bm, tor)
    for k in range(3):
        a = 2 * math.pi * k / 3 + math.pi / 2
        rbox(bm, (0.1 * math.cos(a), 0.1 * math.sin(a), 0.3), (0.17, 0.014, 0.01), 0, a, 0.003, 1)
    obj('sgabello_base_%d' % i, bm, [M_ACCIAIO, M_NERO], root, loc=(p.x, p.y, 0))
    # seduta girevole: cuscino tondo imbottito e schienale basso curvo; il davanti (+Y locale) verso il tavolo
    bm = bmesh.new()
    lathe(bm, [(0.0, 0.0), (0.05, 0.0), (0.06, 0.02), (0.0, 0.02)], 0, 24)  # perno
    lathe(bm, [(0.0, 0.03), (0.17, 0.03), (0.19, 0.036), (0.2, 0.05), (0.2, 0.08), (0.195, 0.1), (0.175, 0.115),
               (0.12, 0.122), (0.0, 0.124)], 1, 48)
    lathe(bm, [(0.16, 0.022), (0.175, 0.03), (0.0, 0.03)], 2, 48)
    back = bmesh.new()  # schienale: fascia curva imbottita dietro (-Y locale)
    a0, a1 = math.radians(215), math.radians(325)
    prof_b = rounded([(0.17, 0.14), (0.215, 0.14), (0.225, 0.34), (0.18, 0.34)], 0.018, 3)
    rows = []
    segb = 24
    for k in range(segb + 1):
        a = a0 + (a1 - a0) * k / segb
        rows.append([back.verts.new((r * math.cos(a), r * math.sin(a), z)) for r, z in prof_b])
    m = len(prof_b)
    for k in range(segb):
        for j in range(m):
            back.faces.new((rows[k][j], rows[k + 1][j], rows[k + 1][(j + 1) % m], rows[k][(j + 1) % m]))
    for k in (0, segb):
        fc = back.faces.new(rows[k] if k else list(reversed(rows[k])))
    bmesh.ops.recalc_face_normals(back, faces=back.faces)
    tag(back, 1)
    merge(bm, back)
    for a in (math.radians(240), math.radians(300)):  # due aste d'acciaio tra seduta e schienale
        rbox(bm, (0.19 * math.cos(a), 0.19 * math.sin(a), 0.13), (0.012, 0.012, 0.1), 0, a, 0.004, 1)
    o = obj('sgabello_%d' % i, bm, [M_ACCIAIO, M_SEDUTA, M_NERO], root, loc=(p.x, p.y, PIVOT))
    d = Vector((0, 0.1)) - p  # verso il centro del tavolo
    o.rotation_euler = (0, 0, math.atan2(d.y, d.x) - math.pi / 2)


for i, p in enumerate(SEATS):
    stool(i, p)

BETS = [arc_pt(t) - arc_n(t) * 0.31 for t in SEAT_T]
print('POSTI', [(round(p.x, 3), round(p.y, 3)) for p in SEATS])
print('PUNTATE', [(round(p.x, 3), round(p.y, 3)) for p in BETS])
print('PANNO', round(X0, 3), round(X1, 3), round(Y0, 3), round(Y1, 3), 'FZ', FZ)
