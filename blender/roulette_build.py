# Tavolo da roulette della sala giochi (docs/roulette.md), uguale alle foto di riferimento del proprietario (solo la
# forma, niente marchi): piano a goccia col fondo dritto e gli angoli smussati, bordo di legno scuro arrotondato con
# le fessure per le fiches e i portabicchieri cromati, fascia color tortora sotto il bordo, porta-fiches nero attorno
# alla ruota, due piedi a clessidra (cono sotto il piano, fascia scura coi fili cromati, base a scalini), ruota vera
# (conca di legno con la pista della pallina, piano inclinato coi rombi, piatto che gira con le 37 caselle e le
# palette, cono e croce cromata), sei poltrone a uovo girevoli (guscio tortora fuori e velluto bordeaux dentro, piede
# a cono con l'anello dorato).
# Tutto costruito con bmesh, superfici lisce (ombre morbide, spigoli solo dove servono). Z in alto, la ruota verso +Y
# (testa del tavolo), il fondo verso -Y. Nel GLB tutto all'origine. Misure vere in metri: lungo 2,45, largo 1,36,
# panno a 76 cm.
# Pezzi nel vuoto «roulette»:
#   tavolo: fermo (piano, bordo, fascia, piedi, conca della ruota coi rombi, porta-fiches e fiches);
#   panno: faccia del panno, UV da 0 a 1 sul rettangolo X0..X1 × Y0..Y1 (stampato dal programma: u da sinistra a
#     destra guardando dal fondo, v dal fondo verso la ruota);
#   rotore: piatto che gira (origine al centro della ruota, all'altezza del panno; gira attorno a Z): anello dei numeri
#     (materiale «numeri», UV da 0 a 1 sul quadrato del piatto), caselle, palette, cono e croce;
#   pallina: origine al centro;
#   poltrona_base_0…5: piede fermo; poltrona_0…5: guscio girevole, origine sull'asse del piede all'altezza del
#     perno (44 cm), il davanti (aperto) verso +Y locale, già girato verso il tavolo.
# Le misure che servono alla fisica della pallina sono stampate alla fine (RUOTA).
import bpy, bmesh, math, os
from mathutils import Vector, Matrix

SMOOTH = math.radians(38)  # sopra questo angolo lo spigolo resta vivo

col = bpy.data.collections.get('roulette') or bpy.data.collections.new('roulette')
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


M_LEGNO = mat('legno', '#3c1f1e', 0.0, 0.3)  # bordo: legno laccato prugna scuro
M_TORTORA = mat('tortora', '#cdc4ba', 0.0, 0.18)  # fascia, piedi, poltrone: laccato tortora
M_TORTORA_SCURO = mat('tortora_scuro', '#9c9087', 0.0, 0.25)
M_NERO = mat('nero', '#0e0e10', 0.1, 0.35)
M_CROMO = mat('cromo', '#e0e0e4', 1.0, 0.08)
M_ORO = mat('oro', '#c8a050', 1.0, 0.2)
M_PANNO = mat('panno', '#a4a4a8', 0.0, 0.9)
M_NOCE = mat('noce', '#6a3a1c', 0.0, 0.25)  # conca della ruota
M_NUMERI = mat('numeri', '#401a10', 0.0, 0.35)
M_VELLUTO = mat('velluto', '#4a1424', 0.0, 0.9)
M_FICHES = mat('fiches', '#ffffff', 0.0, 0.35)
_fi = r'C:\Users\User\Documents\GitHub\copilot\blender\textures\fiches.png'
if os.path.exists(_fi):
    _nt = M_FICHES.node_tree
    _b = next(n for n in _nt.nodes if n.type == 'BSDF_PRINCIPLED')
    _tn = next((n for n in _nt.nodes if n.type == 'TEX_IMAGE'), None) or _nt.nodes.new('ShaderNodeTexImage')
    _tn.image = bpy.data.images.load(_fi, check_existing=True)
    _nt.links.new(_tn.outputs['Color'], _b.inputs['Base Color'])
CHIP_R, CHIP_H = 0.0195, 0.0034
CHIP_UV = [(0.25, 0.75), (0.75, 0.75), (0.25, 0.25), (0.75, 0.25)]  # 1, 5, 10, 25 nell'immagine


def chip(bm, pos, value, mi, axis=None, spin=0.0, seg=18):
    """Una fiche (valore 0-3 = 1, 5, 10, 25) col disegno sopra e sotto e le strisce sul fianco; pos = centro della
    faccia di sotto; axis = direzione dell'asse (None = in piedi)."""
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


FICHE = [mat('fiche_' + c, h, 0.0, 0.4) for c, h in
         (('blu', '#2a5ad8'), ('arancio', '#f08a20'), ('verde', '#2a9a78'), ('crema', '#efe4c0'), ('rossa', '#c02a2a'))]


def merge(bm, tmp):
    me = bpy.data.meshes.new('_tmp')
    tmp.to_mesh(me)
    tmp.free()
    bm.from_mesh(me)
    bpy.data.meshes.remove(me)


# trame che si ripetono: metri per una ripetizione dell'immagine (UV fatte qui, proiettate dal lato più vicino)
TILE = {'velluto': 0.25, 'legno': 0.9, 'noce': 0.5, 'tortora': 1.5, 'tortora_scuro': 1.5}


def auto_uv(bm, mats):
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        if f.material_index >= len(mats):
            continue
        t = TILE.get(mats[f.material_index].name)
        if not t:
            continue
        n = f.normal
        ax = max(range(3), key=lambda i: abs(n[i]))
        for loop in f.loops:
            c = loop.vert.co
            u, v = ((c.y, c.z), (c.x, c.z), (c.x, c.y))[ax]
            loop[uv].uv = (u / t, v / t)


def obj(name, bm, mats, parent, loc=(0, 0, 0)):
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces) if False else None
    auto_uv(bm, mats)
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


def tag(tmp, mi):
    for f in tmp.faces:
        f.material_index = mi


# ---------------------------------------------------------------- contorno del piano
HEAD = Vector((0, 0.86))  # centro della ruota (e della cima tonda della testa)
R_HEAD = 0.47  # mezza larghezza della testa: più stretta del corpo, come nella foto
WS = 0.76  # la ruota (misure vere ridotte) dentro la testa
W, FOOT, CH = 0.68, -1.05, 0.16  # mezza larghezza, fondo, raggio degli angoli del fondo


def outline():
    """Contorno (x, y) in senso antiorario, a passo fitto. Si fa la metà destra, dal centro del fondo alla cima della
    testa (fondo dritto, angolo smussato e arrotondato, lato dritto, collo che rientra, testa tonda), poi la sinistra
    a specchio."""
    half = []

    def arc(cx, cy, r, a0, a1, n):
        for i in range(n + 1):
            a = a0 + (a1 - a0) * i / n
            half.append((cx + r * math.cos(a), cy + r * math.sin(a)))

    for i in range(7):  # fondo, dal centro all'angolo
        half.append(((W - CH) * i / 7, FOOT))
    # angolo arrotondato largo (più del bordo: così il bordo, rientrando, non si sovrappone a se stesso)
    arc(W - CH, FOOT + CH, CH, -math.pi / 2, 0, 10)
    for i in range(1, 14):  # lato destro
        half.append((W, FOOT + CH + (0.18 - FOOT - CH) * i / 14))
    # spalle: curva a S dal lato del corpo al lato della testa, più stretta
    p0, c1, c2, p3 = (W, 0.18), (W, 0.36), (R_HEAD, 0.3), (R_HEAD, 0.5)
    for i in range(1, 17):
        t = i / 16
        mt = 1 - t
        half.append((mt ** 3 * p0[0] + 3 * mt * mt * t * c1[0] + 3 * mt * t * t * c2[0] + t ** 3 * p3[0],
                     mt ** 3 * p0[1] + 3 * mt * mt * t * c1[1] + 3 * mt * t * t * c2[1] + t ** 3 * p3[1]))
    for i in range(1, 6):  # lato dritto della testa
        half.append((R_HEAD, 0.5 + (HEAD.y - 0.5) * i / 6))
    for i in range(0, 25):  # cima tonda, fino in cima (90 gradi)
        a = (math.pi / 2) * i / 24
        half.append((HEAD.x + R_HEAD * math.cos(a), HEAD.y + R_HEAD * math.sin(a)))
    left = [(-x, y) for x, y in reversed(half[1:-1])]
    out = half + left
    clean = []
    for p in out:
        if not clean or math.hypot(p[0] - clean[-1][0], p[1] - clean[-1][1]) > 2e-3:
            clean.append(p)
    return clean

def offset(pts, d):
    """Contorno spostato verso dentro di d (d < 0 verso fuori)."""
    n = len(pts)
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
        q = p1 + m * (d / k)
        out.append((q.x, q.y))
    return out


def sweep(bm, base, profile, mi):
    """Tubo chiuso: la sezione profile [(d verso dentro, z), …] (chiusa) fatta scorrere lungo il contorno base."""
    rings = []
    for d, z in profile:
        rings.append([bm.verts.new((x, y, z)) for x, y in offset(base, d)])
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
    for k in range(seg if full else seg):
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
    """Arrotonda gli angoli di un profilo chiuso [(a, b), …] con raggio r (pochi punti per angolo)."""
    out = []
    m = len(prof_pts)
    for i in range(m):
        p0, p1, p2 = Vector(prof_pts[i - 1]), Vector(prof_pts[i]), Vector(prof_pts[(i + 1) % m])
        a = (p0 - p1)
        b = (p2 - p1)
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


def capsule(bm, a, b, r, z0, z1, mi, n=10):
    """Fessura a capsula (estremi tondi) da a a b (x, y), raggio r, alta da z0 a z1."""
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    nrm = Vector((-d.y, d.x))
    ang = math.atan2(nrm.y, nrm.x)
    pts = []
    for i in range(n + 1):
        t = ang + math.pi * i / n
        pts.append(b + Vector((math.cos(t), math.sin(t))) * r * -1)
    for i in range(n + 1):
        t = ang + math.pi + math.pi * i / n
        pts.append(a + Vector((math.cos(t), math.sin(t))) * r * -1)
    tmp = bmesh.new()
    bot = [tmp.verts.new((p.x, p.y, z0)) for p in pts]
    top = [tmp.verts.new((p.x, p.y, z1)) for p in pts]
    tmp.faces.new(list(reversed(bot)))
    tmp.faces.new(top)
    for i in range(len(pts)):
        j = (i + 1) % len(pts)
        tmp.faces.new((bot[i], bot[j], top[j], top[i]))
    bmesh.ops.recalc_face_normals(tmp, faces=tmp.faces)
    tag(tmp, mi)
    merge(bm, tmp)


def cyl(bm, center, r, h, mi, seg=32):
    tmp = bmesh.new()
    bmesh.ops.create_cone(tmp, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=h)
    bmesh.ops.translate(tmp, vec=Vector(center), verts=tmp.verts)
    tag(tmp, mi)
    merge(bm, tmp)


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


root = bpy.data.objects.new('roulette', None)
col.objects.link(root)
root.empty_display_size = 0.4

FELT_Z = 0.76
RIM = 0.11  # larghezza del bordo
OUT = outline()
INN = offset(OUT, RIM)

# ================================================================ tavolo
bm = bmesh.new()
mats = [M_LEGNO, M_TORTORA, M_NERO, M_CROMO, M_NOCE, M_TORTORA_SCURO, M_ORO, M_FICHES]
# piano sotto il panno
tmp = bmesh.new()
f = tmp.faces.new([tmp.verts.new((x, y, FELT_Z - 0.006)) for x, y in INN])
bmesh.ops.triangulate(tmp, faces=[f])
tag(tmp, 2)
merge(bm, tmp)

# ---------------------------------------------------------------- bordo (pezzo a parte: ci si scavano le fessure)
rim = bmesh.new()
# bordo di legno: sezione arrotondata (fuori bombato, in cima piatto e morbido, dentro scende sul panno)
sweep(rim, OUT, rounded([(0.0, 0.672), (-0.004, 0.75), (0.004, 0.79), (0.03, 0.805), (0.1, 0.805),
                         (0.126, 0.792), (RIM, 0.772), (RIM, 0.74), (0.1, 0.70), (0.02, 0.672)], 0.008, 2), 0)
# fascia tortora sotto il bordo, un po' rientrata, con lo smusso in basso (nel tavolo: il bordo resta un pezzo
# solo, così i tagli delle fessure riescono)
sweep(bm, OUT, rounded([(0.008, 0.60), (0.01, 0.6705), (0.13, 0.6705), (0.13, 0.62), (0.03, 0.60)], 0.006, 2), 1)
bordo = obj('bordo', rim, [M_LEGNO, M_NERO], root)

# posti dei giocatori sul bordo: una fessura lunga per le fiches davanti a ogni poltrona e i portabicchieri
mid = RIM * 0.47
GROOVES = [((-(W - mid), -0.82), (-(W - mid), -0.44)), ((-(W - mid), -0.2), (-(W - mid), 0.04)),
           (((W - mid), -0.82), ((W - mid), -0.44)), (((W - mid), -0.2), ((W - mid), 0.04)),
           ((-0.52, FOOT + mid), (-0.2, FOOT + mid)), ((0.2, FOOT + mid), (0.52, FOOT + mid))]
cm = 0.066  # i portabicchieri stanno sulla parte piatta del bordo, un po' verso il panno
CUPS = [(-(W - cm), -0.92), ((W - cm), -0.92), (-(W - cm), -0.32), ((W - cm), -0.32), (-(W - cm), 0.12),
        ((W - cm), 0.12), (0.0, FOOT + cm)]
GROOVE_R, GROOVE_FLOOR, CUP_R = 0.022, 0.776, 0.03


def cut(target, cutter_bm):
    """Toglie dal pezzo la forma del taglio (booleana, un taglio alla volta); le pareti nuove prendono il nero."""
    cut_ob = obj('_taglio', cutter_bm, [M_NERO], None)
    mod = target.modifiers.new('taglio', 'BOOLEAN')
    mod.operation = 'DIFFERENCE'
    mod.object = cut_ob
    mod.solver = 'EXACT'
    if hasattr(mod, 'material_mode'):
        mod.material_mode = 'INDEX'  # le pareti nuove prendono il materiale 0 (legno) del pezzo
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(target.evaluated_get(dg))
    # pulizia: punti doppi e triangoli schiacciati lasciati dal taglio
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


for a_, b_ in GROOVES:
    t = bmesh.new()
    capsule(t, a_, b_, GROOVE_R, GROOVE_FLOOR, 0.85, 0, 12)
    cut(bordo, t)
for p in CUPS:
    t = bmesh.new()
    cyl(t, (p[0], p[1], 0.77), CUP_R, 0.16, 0, 40)
    cut(bordo, t)
for p_ in bordo.data.polygons:
    p_.use_smooth = True
try:
    bordo.data.set_sharp_from_angle(angle=SMOOTH)
except AttributeError:
    pass

# dentro le fessure: il fondo scuro e le fiches coricate, a rotoli di colori diversi
for gi, (a_, b_) in enumerate(GROOVES):
    A, B = Vector(a_), Vector(b_)
    d = (B - A).normalized()
    L = (B - A).length
    s = 0.03
    k = 0
    while s < L - 0.03:
        ln = 0.035 + ((gi * 7 + k * 3) % 5) * 0.012
        if s + ln > L - 0.02:
            break
        c = A + d * (s + ln / 2)
        # rotolo di fiches dello stesso valore, coricate lungo la fessura, ognuna girata un po' a caso
        val = (gi + k) % 4
        nchips = int(ln / CHIP_H)
        start = c - d * (nchips * CHIP_H / 2)
        for q in range(nchips):
            p0 = start + d * (q * CHIP_H)
            chip(bm, (p0.x, p0.y, GROOVE_FLOOR + CHIP_R), val, 7, (d.x, d.y, 0), (q * 37 % 11) * 0.5, 14)
        s += ln + 0.012
        k += 1
# portabicchieri: tubo cromato col bordino e il fondo scuro
for p in CUPS:
    lathe(bm, [(CUP_R + 0.006, 0.8057), (CUP_R + 0.005, 0.8075), (CUP_R + 0.001, 0.8085), (CUP_R - 0.0012, 0.8065),
               (CUP_R - 0.0012, 0.716), (0.0, 0.716)], 3, 40, center=(p[0], p[1], 0))
    lathe(bm, [(0.0, 0.7175), (CUP_R - 0.002, 0.7175)], 2, 40, center=(p[0], p[1], 0))

# due piedi a clessidra: cono sotto il piano, fascia scura coi fili cromati, base a scalini con le scanalature
def pedestal(py):
    prof = [(0.0, 0.0), (0.44, 0.0), (0.445, 0.006), (0.44, 0.012)]
    r, z = 0.44, 0.012
    for k in range(7):
        r2 = r - 0.034
        prof += [(r - 0.002, z + 0.036), (r - 0.008, z + 0.044), (r2 + 0.004, z + 0.047), (r2, z + 0.05)]
        r, z = r2, z + 0.05
    prof += [(0.18, 0.37), (0.17, 0.38)]
    lathe(bm, prof, 1, 64, center=(0, py, 0))
    lathe(bm, [(0.44, 0.0), (0.448, 0.003), (0.448, 0.009), (0.44, 0.012)], 3, 96, center=(0, py, 0))
    lathe(bm, [(0.168, 0.38), (0.172, 0.385), (0.172, 0.455), (0.168, 0.46)], 0, 64, center=(0, py, 0))
    for zz in (0.395, 0.445):
        lathe(bm, [(0.172, zz), (0.176, zz + 0.002), (0.176, zz + 0.006), (0.172, zz + 0.008)], 3, 64,
              center=(0, py, 0))
    lathe(bm, [(0.17, 0.46), (0.19, 0.5), (0.24, 0.55), (0.3, 0.59), (0.33, 0.6), (0.0, 0.6)], 1, 64,
          center=(0, py, 0))


pedestal(-0.52)
pedestal(0.66)

# conca della ruota (noce), coi bordi morbidi: labbro in cima, pista della pallina, piano inclinato verso il piatto,
# e l'anello nero spesso attorno (come nella foto). Si fa a misura vera e poi si riduce di WS attorno al centro.
wb = bmesh.new()
lathe(wb, [(0.0, FELT_Z - 0.004), (0.41, FELT_Z - 0.004), (0.415, FELT_Z + 0.03), (0.414, FELT_Z + 0.072),
           (0.408, FELT_Z + 0.082), (0.398, FELT_Z + 0.084), (0.386, FELT_Z + 0.08), (0.378, FELT_Z + 0.074),
           (0.372, FELT_Z + 0.062), (0.366, FELT_Z + 0.05), (0.36, FELT_Z + 0.046), (0.33, FELT_Z + 0.036),
           (0.302, FELT_Z + 0.028), (0.296, FELT_Z + 0.017), (0.292, FELT_Z - 0.002), (0.0, FELT_Z - 0.002)],
      4, 128)  # il fondo resta sotto il piatto che gira
lathe(wb, rounded([(0.412, FELT_Z - 0.004), (0.47, FELT_Z - 0.004), (0.47, FELT_Z + 0.1), (0.412, FELT_Z + 0.1)],
                  0.012, 2), 2, 128)
for k in range(8):  # rombi cromati sul piano inclinato, alternati per lungo e per largo
    a = 2 * math.pi * k / 8 + math.pi / 8
    p = Vector((math.cos(a), math.sin(a))) * 0.334
    s_ = (0.028, 0.01, 0.008) if k % 2 else (0.01, 0.026, 0.008)
    rbox(wb, (p.x, p.y, FELT_Z + 0.044), s_, 3, a, 0.003)
bmesh.ops.scale(wb, vec=Vector((WS, WS, 1.0)), space=Matrix.Translation((0, 0, 0)), verts=wb.verts)
bmesh.ops.translate(wb, vec=Vector((HEAD.x, HEAD.y, 0)), verts=wb.verts)
merge(bm, wb)
RW = {'labbro': 0.405 * WS, 'pista_r': 0.372 * WS, 'pista_z': FELT_Z + 0.062, 'grembo_r0': 0.36 * WS,
      'grembo_r1': 0.302 * WS, 'rotore_r': 0.296 * WS, 'anello_nero': 0.47 * WS}

# porta-fiches nero: fascia ad arco attorno al davanti della ruota, con le estremità tonde e le tacche a U per le
# pile di fiches (pezzo a parte, tagliato come il bordo)
RACK_IN = 0.47 * WS + 0.004
RACK_OUT = RACK_IN + 0.072
# solo davanti alla ruota, dove il tavolo è largo: così le estremità restano lontane dal bordo
a0, a1 = math.radians(228), math.radians(312)
ctr = Vector((HEAD.x, HEAD.y))
band = []
n_arc = 40
rc = (RACK_OUT - RACK_IN) / 2
for i in range(n_arc + 1):
    a = a0 + (a1 - a0) * i / n_arc
    band.append(ctr + Vector((math.cos(a), math.sin(a))) * RACK_OUT)
d1 = Vector((math.cos(a1), math.sin(a1)))
c1 = ctr + d1 * (RACK_IN + rc)
for i in range(1, 12):  # estremità tonda a destra (gira dall'esterno all'interno)
    t = math.pi * i / 12
    band.append(c1 + d1 * rc * math.cos(t) + Vector((-d1.y, d1.x)) * rc * math.sin(t))
for i in range(n_arc + 1):
    a = a1 - (a1 - a0) * i / n_arc
    band.append(ctr + Vector((math.cos(a), math.sin(a))) * RACK_IN)
d0 = Vector((math.cos(a0), math.sin(a0)))
c0 = ctr + d0 * (RACK_IN + rc)
for i in range(1, 12):  # estremità tonda a sinistra (dall'interno all'esterno)
    t = math.pi * i / 12
    band.append(c0 - d0 * rc * math.cos(t) - Vector((-d0.y, d0.x)) * rc * math.sin(t))
# pieno: fondo, coperchio e pareti, poi gli spigoli arrotondati
rb = bmesh.new()
bot = [rb.verts.new((p.x, p.y, FELT_Z - 0.002)) for p in band]
topv = [rb.verts.new((p.x, p.y, FELT_Z + 0.055)) for p in band]
rb.faces.new(list(reversed(bot)))
rb.faces.new(topv)
for i in range(len(band)):
    j = (i + 1) % len(band)
    rb.faces.new((bot[i], bot[j], topv[j], topv[i]))
bmesh.ops.recalc_face_normals(rb, faces=rb.faces)
bmesh.ops.bevel(rb, geom=[e for e in rb.edges if e.is_boundary is False and
                          abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6 and
                          abs(e.verts[0].co.z - (FELT_Z + 0.055)) < 1e-6 and
                          len(e.link_faces) == 2 and abs(e.link_faces[0].normal.z) + abs(e.link_faces[1].normal.z) > 0.9],
                offset=0.01, segments=3, profile=0.5, affect='EDGES', clamp_overlap=True)
bmesh.ops.triangulate(rb, faces=[f for f in rb.faces if len(f.verts) > 4])
rack = obj('porta_fiches', rb, [M_NERO], root)
NOTCH = 7
notch_pts = []
for k in range(NOTCH):
    a = a0 + (a1 - a0) * (k + 0.5) / NOTCH
    notch_pts.append(ctr + Vector((math.cos(a), math.sin(a))) * (RACK_OUT - 0.022))
for c in notch_pts:
    t = bmesh.new()
    cyl(t, (c.x, c.y, FELT_Z + 0.06), 0.021, 0.05, 0, 32)
    cut(rack, t)
for p_ in rack.data.polygons:
    p_.use_smooth = True
try:
    rack.data.set_sharp_from_angle(angle=SMOOTH)
except AttributeError:
    pass
# pile di fiches nelle tacche (in piedi, alte diverse, un valore per pila), ognuna girata un po' a caso
for k, c in enumerate(notch_pts):
    n = 8 + (k * 7 % 5) * 2
    for q in range(n):
        chip(bm, (c.x, c.y, FELT_Z + 0.036 + q * CHIP_H), k % 4, 7, None, (q * 53 % 13) * 0.45, 16)
obj('tavolo', bm, mats, root)

# ================================================================ fiches per il gioco (una per valore, il gioco le copia)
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
f = bm.faces.new([bm.verts.new((x, y, FELT_Z)) for x, y in INN])
for loop in f.loops:
    c = loop.vert.co
    loop[uv].uv = ((c.x - X0) / (X1 - X0), (c.y - Y0) / (Y1 - Y0))
bmesh.ops.triangulate(bm, faces=[f])
obj('panno', bm, [M_PANNO], root)

# ================================================================ rotore (gira): numeri, caselle, palette, cono, croce
bm = bmesh.new()
uv = bm.loops.layers.uv.verify()
RN0, RN1 = 0.252, 0.29  # anello dei numeri
RP0, RP1 = 0.2, 0.25  # caselle
seg = 111  # multiplo di 37 per avere le caselle allineate
# anello dei numeri (leggermente inclinato verso il centro), con UV piane sul quadrato del piatto
top = []
for r, z in ((RN1, 0.024), (RN0, 0.02)):
    top.append([bm.verts.new((r * math.cos(2 * math.pi * k / seg), r * math.sin(2 * math.pi * k / seg), z))
                for k in range(seg)])
for k in range(seg):
    j = (k + 1) % seg
    fc = bm.faces.new((top[0][k], top[0][j], top[1][j], top[1][k]))
    fc.material_index = 0
    for loop in fc.loops:
        c = loop.vert.co
        loop[uv].uv = (c.x / (2 * RN1) + 0.5, c.y / (2 * RN1) + 0.5)
# bordo esterno del piatto
lathe(bm, [(RN1, 0.024), (RN1 + 0.004, 0.018), (RN1 + 0.004, 0.0), (RN1 - 0.01, -0.01)], 1, seg)
# fondo delle caselle (legno) e pareti cromate interna/esterna
lathe(bm, [(RN0, 0.02), (RP1, 0.004), (RP0, 0.003), (RP0 - 0.002, 0.018)], 0, seg)
lathe(bm, [(RP1 - 0.002, 0.006), (RP1, 0.02), (RP1 + 0.002, 0.02)], 2, seg)
# palette tra le caselle: 37 lamine cromate con la cima arrotondata
for k in range(37):
    a = 2 * math.pi * (k + 0.5) / 37
    c = Vector((math.cos(a), math.sin(a))) * ((RP0 + RP1) / 2)
    rbox(bm, (c.x, c.y, 0.0125), (0.004, RP1 - RP0, 0.019), 2, a + math.pi / 2, 0.0015, 1)
# cono centrale (legno lucido con l'anello cromato) e croce cromata coi bracci torniti
lathe(bm, [(RP0 - 0.002, 0.016), (0.17, 0.03), (0.1, 0.05), (0.05, 0.062), (0.0, 0.064)], 2, 96)
lathe(bm, [(0.0, 0.064), (0.024, 0.064), (0.022, 0.08), (0.012, 0.1), (0.016, 0.115), (0.03, 0.125),
           (0.026, 0.14), (0.014, 0.148), (0.0, 0.15)], 2, 48)
for k in range(4):
    arm = bmesh.new()
    lathe(arm, [(0.0, 0.0), (0.008, 0.0), (0.011, 0.02), (0.007, 0.045), (0.01, 0.07), (0.013, 0.085),
                (0.008, 0.1), (0.0, 0.104)], 0, 20)
    bmesh.ops.rotate(arm, verts=arm.verts, cent=Vector((0, 0, 0)), matrix=Matrix.Rotation(math.pi / 2, 3, 'Y'))
    bmesh.ops.rotate(arm, verts=arm.verts, cent=Vector((0, 0, 0)),
                     matrix=Matrix.Rotation(math.pi / 2 * k, 3, 'Z'))
    bmesh.ops.translate(arm, vec=Vector((0, 0, 0.126)), verts=arm.verts)
    tag(arm, 2)
    merge(bm, arm)
bmesh.ops.scale(bm, vec=Vector((WS, WS, 1.0)), verts=bm.verts)  # più piccolo in larghezza, alto uguale
obj('rotore', bm, [M_NUMERI, M_NOCE, M_CROMO], root, loc=(HEAD.x, HEAD.y, FELT_Z))

# ================================================================ pallina
bm = bmesh.new()
bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=16, radius=0.009)
obj('pallina', bm, [mat('avorio', '#f4efe2', 0.0, 0.15)], root,
    loc=(HEAD.x + RW['pista_r'] - 0.009, HEAD.y, RW['pista_z'] + 0.009))

# ================================================================ tappeto (moquette a disegno da casinò)
# rettangolo coi bordi arrotondati, spesso 1,4 cm col bordo smussato; UV da 0 a 1 su tutto il tappeto
RUG = (-1.55, 1.55, -2.05, 1.45)
bm = bmesh.new()
uv = bm.loops.layers.uv.verify()
rx0, rx1, ry0, ry1 = RUG
corner = 0.12
pts = []
for cx, cy, a0 in ((rx1 - corner, ry0 + corner, -math.pi / 2), (rx1 - corner, ry1 - corner, 0),
                   (rx0 + corner, ry1 - corner, math.pi / 2), (rx0 + corner, ry0 + corner, math.pi)):
    for i in range(9):
        a = a0 + (math.pi / 2) * i / 8
        pts.append((cx + corner * math.cos(a), cy + corner * math.sin(a)))
top = [bm.verts.new((x, y, 0.014)) for x, y in offset(pts, 0.012)]
mid = [bm.verts.new((x, y, 0.011)) for x, y in offset(pts, 0.002)]
bot = [bm.verts.new((x, y, 0.0)) for x, y in pts]
ft = bm.faces.new(top)
for loop in ft.loops:
    c = loop.vert.co
    loop[uv].uv = ((c.x - rx0) / (rx1 - rx0), (c.y - ry0) / (ry1 - ry0))
n = len(pts)
for i in range(n):
    j = (i + 1) % n
    for f in (bm.faces.new((top[i], mid[i], mid[j], top[j])), bm.faces.new((mid[i], bot[i], bot[j], mid[j]))):
        f.material_index = 1
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
obj('tappeto', bm, [mat('moquette', '#5a1020', 0.0, 0.95), mat('bordo_tappeto', '#2a0810', 0.0, 0.95)], root)

# ================================================================ poltrone a uovo girevoli
SEATS = [(-1.06, -0.6), (-1.06, 0.12), (1.06, -0.6), (1.06, 0.12), (-0.36, -1.48), (0.36, -1.48)]
PIVOT = 0.44


def _resample(poly, s0, s1, n):
    """n punti lungo la spezzata poly [(r, z), …] tra le frazioni di lunghezza s0 e s1."""
    L = [0.0]
    for (r0, z0), (r1, z1) in zip(poly, poly[1:]):
        L.append(L[-1] + math.hypot(r1 - r0, z1 - z0))
    out = []
    for i in range(n):
        t = (s0 + (s1 - s0) * i / (n - 1)) * L[-1]
        k = max(0, min(len(poly) - 2, next((j for j in range(len(L) - 1) if L[j + 1] >= t), len(L) - 2)))
        f = (t - L[k]) / max(1e-9, L[k + 1] - L[k])
        out.append((poly[k][0] + (poly[k + 1][0] - poly[k][0]) * f, poly[k][1] + (poly[k + 1][1] - poly[k][1]) * f))
    return out


def _cut_at(poly, z, rising=True):
    """Frazione di lunghezza della spezzata dove arriva all'altezza z (salendo o scendendo)."""
    L = [0.0]
    for (r0, z0), (r1, z1) in zip(poly, poly[1:]):
        L.append(L[-1] + math.hypot(r1 - r0, z1 - z0))
    for k in range(len(poly) - 1):
        z0, z1 = poly[k][1], poly[k + 1][1]
        if (rising and z0 <= z <= z1) or (not rising and z1 <= z <= z0):
            f = (z - z0) / (z1 - z0) if z1 != z0 else 0
            return (L[k] + (L[k + 1] - L[k]) * f) / L[-1]
    return 1.0 if rising else 0.0


def egg_shell(bm):
    """Guscio a uovo chiuso tutto attorno, senza pieghe: fuori tortora liscio, dentro velluto imbottito a canali. Il
    bordo in cima è una curva continua: alto dietro (-Y, lo schienale), scende sui fianchi e davanti (+Y, verso il
    tavolo) arriva poco sopra il cuscino. Per ogni punto del giro il profilo si rifà fino al bordo, poi un labbro tondo
    unisce fuori e dentro."""
    n, no, ni = 72, 12, 10
    outer = [(0.05, 0.0), (0.18, 0.01), (0.27, 0.06), (0.315, 0.15), (0.33, 0.26), (0.325, 0.36), (0.305, 0.44),
             (0.27, 0.5)]
    inner = [(0.25, 0.5), (0.285, 0.42), (0.297, 0.32), (0.29, 0.22), (0.262, 0.14), (0.2, 0.108), (0.05, 0.1)]
    rows = []
    for k in range(n):
        a = 2 * math.pi * k / n
        phi = a + math.pi / 2  # 0 dietro (-Y), pi davanti
        back = (1 + math.cos(phi)) / 2
        top = 0.175 + (0.475 - 0.175) * back ** 0.9
        so = _cut_at(outer, top, True)
        si = _cut_at(inner, top - 0.012, False)
        out_pts = _resample(outer, 0.0, so, no)
        in_pts = _resample(inner, si, 1.0, ni)
        (ro, zo), (rI, zI) = out_pts[-1], in_pts[0]
        lip = [(ro - (ro - rI) * 0.3, zo + 0.006), (rI + (ro - rI) * 0.3, zo + 0.004)]
        ch = abs(math.sin(5.5 * phi)) ** 0.5
        in_pts = [(r - 0.014 * ch * back ** 0.4 * min(1.0, max(0.0, (z - 0.14) / 0.08)) if i > 1 else r, z)
                  for i, (r, z) in enumerate(in_pts)]
        prof = out_pts + lip + in_pts
        rows.append([bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for r, z in prof])
    m = len(rows[0])
    for k in range(n):
        j = (k + 1) % n
        for i in range(m - 1):
            f = bm.faces.new((rows[k][i], rows[j][i], rows[j][i + 1], rows[k][i + 1]))
            f.material_index = 0 if i < no + 1 else 1
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

def seat_cushion(bm):
    """Cuscino del sedile in velluto, bombato, con sei spicchi gonfi e i bottoni dove si incontrano le cuciture."""
    tmp = bmesh.new()
    seg, rings = 48, 7
    R = 0.24
    verts = []
    for j in range(rings + 1):
        rr = R * j / rings
        row = []
        for k in range(seg):
            a = 2 * math.pi * k / seg
            dome = 0.045 * (1 - (rr / R) ** 2)
            puff = 0.012 * abs(math.sin(3 * a)) ** 0.6 * math.sin(math.pi * min(1, rr / (R * 0.9)))
            z = 0.13 + dome + puff - (0.03 * (rr / R) ** 6)
            row.append(tmp.verts.new((rr * math.cos(a), rr * math.sin(a), z)))
        verts.append(row)
    for j in range(rings):
        for k in range(seg):
            q = (verts[j][k], verts[j][(k + 1) % seg], verts[j + 1][(k + 1) % seg], verts[j + 1][k])
            if j == 0:
                tmp.faces.new((verts[0][k], verts[1][(k + 1) % seg], verts[1][k])) if False else None
            if len(set(q)) == 4:
                tmp.faces.new(q)
    bmesh.ops.remove_doubles(tmp, verts=tmp.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(tmp, faces=tmp.faces)
    tag(tmp, 1)
    merge(bm, tmp)
    for k in range(6):  # bottoni
        a = 2 * math.pi * k / 6 + math.pi / 6
        b = bmesh.new()
        bmesh.ops.create_uvsphere(b, u_segments=12, v_segments=8, radius=0.009)
        bmesh.ops.scale(b, vec=Vector((1, 1, 0.5)), verts=b.verts)
        rr = R * 0.5
        bmesh.ops.translate(b, vec=Vector((rr * math.cos(a), rr * math.sin(a), 0.115 + 0.045 * 0.75)), verts=b.verts)
        tag(b, 1)
        merge(bm, b)


def chair(i, x, y):
    # piede fermo: base tonda con l'anello dorato e cono
    bm = bmesh.new()
    lathe(bm, [(0.0, 0.0), (0.23, 0.0), (0.236, 0.006), (0.236, 0.02), (0.23, 0.026), (0.0, 0.026)], 0, 40)
    lathe(bm, [(0.237, 0.008), (0.24, 0.011), (0.24, 0.016), (0.237, 0.019)], 2, 40)
    lathe(bm, [(0.15, 0.026), (0.12, 0.08), (0.07, 0.24), (0.055, 0.36), (0.06, 0.42), (0.0, 0.43)], 0, 40)
    d = (Vector((0, max(min(y, 0.3), -0.9))) if abs(x) > 0.6 else Vector((x, -0.5))) - Vector((x, y))
    rot = math.atan2(d.y, d.x) - math.pi / 2
    obj('poltrona_base_%d' % i, bm, [M_TORTORA, M_NERO, M_ORO], root, loc=(x, y, 0))
    # guscio girevole: origine sul perno, davanti (+Y locale) verso il tavolo
    bm = bmesh.new()
    egg_shell(bm)
    seat_cushion(bm)
    o = obj('poltrona_%d' % i, bm, [M_TORTORA, M_VELLUTO], root, loc=(x, y, PIVOT - 0.06))
    o.rotation_euler = (0, 0, rot)

for i, (x, y) in enumerate(SEATS):
    chair(i, x, y)

print('RUOTA', {k: round(v, 4) for k, v in RW.items()}, 'numeri', RN0 * WS, RN1 * WS, 'caselle', RP0 * WS, RP1 * WS,
      'panno', round(X0, 3), round(X1, 3), round(Y0, 3), round(Y1, 3))
