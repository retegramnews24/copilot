# Tavolo da air hockey della sala giochi (docs/air-hockey.md): da bar, 7 piedi, come la foto del proprietario (solo lo
# stile, niente marchi): piano bianco con le righe, sponde nere con la luce blu, angoli bianchi, gambe inclinate nere
# e bianche, segnapunti alto sopra il centro, porte con la bocca per riprendere il disco.
# Misure vere in metri. Z in alto, il tavolo lungo X, origine al centro sul pavimento. Nel GLB tutto all'origine.
# Pezzi:
#   tavolo: fermo (cassa, sponde, angoli, gambe, luci, segnapunti, bocche delle porte);
#   piano: il campo, UV da 0 a 1 sul rettangolo X ±PX × Y ±PY (trama textures/airhockey_piano.png);
#   schermo_a, schermo_b: i display del segnapunti (davanti verso +X e verso -X), UV da 0 a 1 (li disegna il gioco);
#   disco: origine al centro in basso; piattello_rosso (lato -X), piattello_blu (lato +X): origine al centro in basso.
# Uso (Blender in sottofondo, cartella del repo):
#   blender -b --factory-startup --python blender/airhockey_build.py
# Scrive blender/textures/airhockey_piano.png, blender/airhockey.blend e public/lobby3d/models/airhockey.glb.
import bpy, bmesh, math, os
import numpy as np
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEX = os.path.join(ROOT, 'blender', 'textures')

# ---------------------------------------------------------------- misure
PX, PY = 0.99, 0.495          # mezzo campo (1,98 × 0,99 m)
OX, OY = 1.065, 0.56          # mezza cassa fuori (2,13 × 1,12 m)
Z0 = 0.79                     # piano di gioco
RAIL_H = 0.06                 # sponde sopra il piano
GOAL = 0.13                   # mezza porta (26 cm)
SLOT_H = 0.035                # altezza della bocca della porta
BODY_Z = 0.55                 # sotto della cassa
PUCK_R, PUCK_H = 0.0318, 0.0055
MALLET_R = 0.0475

bpy.ops.wm.read_factory_settings(use_empty=True)
scn = bpy.context.scene


def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def mat(name, hexcol, metal=0.0, rough=0.5, emit=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    c = srgb(hexcol)
    b.inputs['Base Color'].default_value = (*c, 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    if emit:
        b.inputs['Emission Color'].default_value = (*c, 1)
        b.inputs['Emission Strength'].default_value = emit
    m.diffuse_color = (*c, 1)
    return m


M = {
    'nero': mat('plastica_nera', '#141418', 0.0, 0.35),
    'bianco': mat('bianco', '#f2f2f0', 0.0, 0.3),
    'gomma': mat('gomma', '#0b0b0d', 0.0, 0.8),
    'led': mat('led_blu', '#2a7bff', 0.0, 0.3, 6.0),
    'cromo': mat('cromo', '#d9dde2', 1.0, 0.15),
    'rosso': mat('rosso', '#d8202a', 0.0, 0.3),
    'blu': mat('blu', '#1f5fe0', 0.0, 0.3),
    'disco': mat('disco', '#e0262f', 0.0, 0.25),
    'schermo': mat('schermo', '#050608', 0.0, 0.4),
}
ORDER = list(M)


def obj(name, bm, mats, parent=None, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for m in mats:
        me.materials.append(m)
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    o = bpy.data.objects.new(name, me)
    scn.collection.objects.link(o)
    if parent:
        o.parent = parent
    return o


def box(bm, x0, x1, y0, y1, z0, z1, mi=0, bev=0.0, seg=3):
    before = set(bm.faces)
    r = bmesh.ops.create_cube(bm, size=1)
    vs = r['verts']
    for v in vs:
        v.co.x = x0 if v.co.x < 0 else x1
        v.co.y = y0 if v.co.y < 0 else y1
        v.co.z = z0 if v.co.z < 0 else z1
    if bev:
        es = list({e for v in vs for e in v.link_edges})
        bmesh.ops.bevel(bm, geom=es, offset=bev, segments=seg, profile=0.5, affect='EDGES', clamp_overlap=True)
    # il materiale dopo lo smusso: le facce nuove dello smusso prenderebbero il primo materiale
    for f in set(bm.faces) - before:
        f.material_index = mi


def hull(bm, pts, mi=0, bev=0.0):
    """Un solido dagli 8 angoli (in basso 4, in alto 4, nello stesso giro)."""
    before = set(bm.faces)
    vs = [bm.verts.new(p) for p in pts]
    f = [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
    faces = [bm.faces.new([vs[i] for i in q]) for q in f]
    bmesh.ops.recalc_face_normals(bm, faces=faces)
    if bev:
        es = list({e for v in vs for e in v.link_edges})
        bmesh.ops.bevel(bm, geom=es, offset=bev, segments=2, profile=0.5, affect='EDGES', clamp_overlap=True)
    for fc in set(bm.faces) - before:
        fc.material_index = mi


def lathe(bm, prof, seg=48, mi=0):
    rings = []
    for (r, z) in prof:
        ring = []
        for i in range(seg):
            a = 2 * math.pi * i / seg
            ring.append(bm.verts.new((r * math.cos(a), r * math.sin(a), z)))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            f = bm.faces.new((a[i], a[j], b[j], b[i]))
            f.material_index = mi
    for ring, flip in ((rings[0], True), (rings[-1], False)):
        if prof[0 if flip else -1][0] > 1e-4:
            f = bm.faces.new(ring[::-1] if flip else ring)
            f.material_index = mi
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)


root = bpy.data.objects.new('airhockey', None)
scn.collection.objects.link(root)

# ---------------------------------------------------------------- tavolo (fermo)
bm = bmesh.new()
mi = ORDER.index
# cassa sotto il piano, nera, coi bordi arrotondati, con una riga bianca
box(bm, -OX, OX, -OY, OY, BODY_Z, Z0 - 0.002, mi('nero'), 0.02)
box(bm, -OX - 0.003, OX + 0.003, -OY - 0.003, OY + 0.003, BODY_Z + 0.05, BODY_Z + 0.065, mi('bianco'), 0.004)
# sponde: lunghe e di testa; nelle teste la porta (bocca bassa, sopra resta il labbro)
RT = Z0 + RAIL_H
for s in (-1, 1):
    box(bm, -OX + 0.09, OX - 0.09, s * PY if s > 0 else -OY, OY if s > 0 else -PY, Z0 - 0.0015, RT, mi('nero'), 0.012)
    # di testa: due pezzi ai lati della porta e il labbro sopra la bocca
    x0, x1 = (PX, OX) if s > 0 else (-OX, -PX)
    for y0, y1 in ((-OY + 0.09, -GOAL), (GOAL, OY - 0.09)):
        box(bm, x0, x1, y0, y1, Z0 - 0.0015, RT, mi('nero'), 0.012)
    box(bm, x0, x1, -GOAL - 0.001, GOAL + 0.001, Z0 + SLOT_H, RT, mi('nero'), 0.006)
    # fondo della bocca (scuro) e la vaschetta dove torna il disco, sotto la porta sulla testa della cassa
    # dentro la porta: fondo scuro appena sotto il piano (non alla stessa altezza della cassa: si mescolerebbero) e
    # una parete scura in fondo alla bocca, così dalla porta non si vede la sala dall'altra parte (lo scivolo)
    # (non arriva alla faccia di testa della cassa: a filo si mescolerebbero)
    gx0, gx1 = (PX, OX - 0.006) if s > 0 else (-OX + 0.006, -PX)
    box(bm, gx0, gx1, -GOAL, GOAL, Z0 - 0.06, Z0 - 0.0009, mi('gomma'))
    bx0, bx1 = (OX - 0.03, OX - 0.012) if s > 0 else (-OX + 0.012, -OX + 0.03)
    box(bm, bx0, bx1, -GOAL - 0.001, GOAL + 0.001, Z0 - 0.0009, Z0 + SLOT_H + 0.001, mi('gomma'))
    tx0, tx1 = (OX - 0.002, OX + 0.07) if s > 0 else (-OX - 0.07, -OX + 0.002)
    box(bm, tx0, tx1, -0.11, 0.11, BODY_Z + 0.08, BODY_Z + 0.15, mi('nero'), 0.012)
    box(bm, tx0 + (0.006 if s < 0 else 0), tx1 - (0.006 if s > 0 else 0), -0.1, 0.1, BODY_Z + 0.125, BODY_Z + 0.151, mi('gomma'))
# gomma dentro le sponde (dove batte il disco)
for s in (-1, 1):
    box(bm, -PX + 0.07, PX - 0.07, s * PY - (0.006 if s > 0 else 0), s * PY + (0.0 if s > 0 else 0.006), Z0, Z0 + 0.025, mi('gomma'))
# angoli bianchi grandi e arrotondati (come la foto), un po' più alti delle sponde: un pezzo sulla sponda lunga e uno
# su quella di testa, che si incontrano nell'angolo; non entrano nel campo
for sx in (-1, 1):
    for sy in (-1, 1):
        x0, x1 = sorted((sx * (OX + 0.012), sx * (PX - 0.2)))
        y0, y1 = sorted((sy * (OY + 0.012), sy * (PY + 0.002)))
        box(bm, x0, x1, y0, y1, Z0 - 0.02, RT + 0.01, mi('bianco'), 0.035, 5)
        x0, x1 = sorted((sx * (OX + 0.012), sx * (PX + 0.002)))
        y0, y1 = sorted((sy * (OY + 0.012), sy * (GOAL + 0.12)))
        box(bm, x0, x1, y0, y1, Z0 - 0.02, RT + 0.01, mi('bianco'), 0.035, 5)
# luce blu sulle sponde lunghe (striscia sul bordo di dentro)
for s in (-1, 1):
    box(bm, -PX + 0.075, PX - 0.075, s * (PY + 0.01) - 0.006, s * (PY + 0.01) + 0.006, RT, RT + 0.004, mi('led'))
# gambe inclinate (si aprono verso fuori lungo il tavolo), nere col filo bianco, e i piedini cromati
for sx in (-1, 1):
    for sy in (-1, 1):
        tx, ty, bx, by = sx * 0.86, sy * 0.44, sx * 1.0, sy * 0.47
        w = 0.045
        pts = [(bx - w, by - w, 0.03), (bx + w, by - w, 0.03), (bx + w, by + w, 0.03), (bx - w, by + w, 0.03),
               (tx - w, ty - w, BODY_Z + 0.01), (tx + w, ty - w, BODY_Z + 0.01), (tx + w, ty + w, BODY_Z + 0.01),
               (tx - w, ty + w, BODY_Z + 0.01)]
        hull(bm, pts, mi('nero'), 0.006)
        # filo bianco sul davanti della gamba (dalla parte di fuori)
        o = sy * (w + 0.0015)
        hull(bm, [(bx - 0.012, by + o, 0.05), (bx + 0.012, by + o, 0.05), (bx + 0.012, by + o + sy * 0.002, 0.05),
                  (bx - 0.012, by + o + sy * 0.002, 0.05), (tx - 0.012, ty + o, BODY_Z - 0.01),
                  (tx + 0.012, ty + o, BODY_Z - 0.01), (tx + 0.012, ty + o + sy * 0.002, BODY_Z - 0.01),
                  (tx - 0.012, ty + o + sy * 0.002, BODY_Z - 0.01)], mi('bianco'))
        res = bmesh.ops.create_cone(bm, cap_ends=True, segments=16, radius1=0.03, radius2=0.012, depth=0.03)
        for v in res['verts']:
            v.co += Vector((bx, by, 0.015))
        for f in {f for v in res['verts'] for f in v.link_faces}:
            f.material_index = mi('cromo')
# traverse: lungo tra le gambe e di testa
for sy in (-1, 1):
    box(bm, -0.93, 0.93, sy * 0.455 - 0.022, sy * 0.455 + 0.022, 0.2, 0.26, mi('nero'), 0.008)
# traverse di testa da gamba a gamba (la gamba a 23 cm da terra sta a x ±0,947, y ±0,459) e la sbarra di mezzo che
# va da una all'altra (prima finiva nel vuoto)
for sx in (-1, 1):
    box(bm, sx * 0.947 - 0.025, sx * 0.947 + 0.025, -0.47, 0.47, 0.2, 0.26, mi('nero'), 0.008)
box(bm, -0.925, 0.925, -0.03, 0.03, 0.215, 0.255, mi('nero'), 0.008)
# segnapunti alto: due pali ai lati a metà tavolo e la trave coi due display
for sy in (-1, 1):
    box(bm, -0.025, 0.025, sy * (OY + 0.005) - 0.025 + (0.025 if sy > 0 else -0.025) * 0, sy * (OY + 0.055), BODY_Z + 0.05, 1.86, mi('nero'), 0.008)
box(bm, -0.075, 0.075, -OY - 0.06, OY + 0.06, 1.62, 1.88, mi('nero'), 0.02)
for sx in (-1, 1):
    box(bm, sx * 0.0755 - 0.001, sx * 0.0755 + 0.001, -0.5, 0.5, 1.655, 1.845, mi('bianco'))  # cornice
    box(bm, -0.06, 0.06, -OY - 0.055, OY + 0.055, 1.875, 1.882, mi('led'))  # luce sopra
# targhette come al calcio balilla: scritta bianca su fondo nero e sotto la striscia verde, bianca e rossa
# (sui fianchi BINOTTOLAND e AIR HOCKEY, sulle teste BINOTTOLAND accanto alla vaschetta del disco)
M['verde'] = mat('verde', '#169b45', 0.0, 0.4)
M['rosso_targa'] = mat('rosso_targa', '#d42a2a', 0.0, 0.4)
ORDER = list(M)
FONT = bpy.data.fonts.load('C:/Windows/Fonts/arialbd.ttf', check_existing=True)


def text_into(bm, s, size, tf, mi_):
    cu = bpy.data.curves.new('t', 'FONT')
    cu.body, cu.size, cu.align_x, cu.align_y, cu.font = s, size, 'CENTER', 'CENTER', FONT
    o = bpy.data.objects.new('t', cu)
    scn.collection.objects.link(o)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    before = set(bm.faces)
    me.transform(tf)
    bm.from_mesh(me)
    for f in set(bm.faces) - before:
        f.material_index = mi_
    bpy.data.objects.remove(o)
    bpy.data.meshes.remove(me)


def plate(bm, s, w, h, origin, right, out, border):
    """Targhetta di w × h col centro in origin, la scritta che va verso right, davanti verso out."""
    from mathutils import Matrix
    up = out.cross(right)
    base = Matrix((right.to_4d(), up.to_4d(), out.to_4d(), (0, 0, 0, 1))).transposed()
    base.translation = origin

    def quad(u0, u1, v0, v1, d, mi_):
        before = set(bm.faces)
        vs = [bm.verts.new(base @ Vector((u, v, d))) for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))]
        bm.faces.new(vs)
        for f in set(bm.faces) - before:
            f.material_index = mi_

    if border:
        quad(-w / 2 - 0.006, w / 2 + 0.006, -h / 2 - 0.006, h / 2 + 0.006, 0.0015, mi('bianco'))
        quad(-w / 2 - 0.002, w / 2 + 0.002, -h / 2 - 0.002, h / 2 + 0.002, 0.0022, mi('nero'))
    else:
        quad(-w / 2, w / 2, -h / 2, h / 2, 0.0022, mi('nero'))
    text_into(bm, s, h * 0.42, base @ Matrix.Translation((0, h * 0.12, 0.003)), mi('bianco'))
    sw = w * 0.75 / 3
    for i, c in enumerate(('verde', 'bianco', 'rosso_targa')):
        u0 = -w * 0.375 + i * sw
        quad(u0, u0 + sw, -h * 0.3, -h * 0.22, 0.003, mi(c))


mi = ORDER.index
ZP = BODY_Z + 0.14  # altezza delle targhette sulla cassa (sopra la riga bianca)
for sy in (-1, 1):
    out = Vector((0, sy, 0))
    right = Vector((-sy, 0, 0))  # chi guarda il fianco da fuori legge da sinistra a destra
    plate(bm, 'BINOTTOLAND', 0.36, 0.095, Vector((sy * 0.5, sy * (OY + 0.0005), ZP)), right, out, False)
    plate(bm, 'AIR HOCKEY', 0.36, 0.095, Vector((-sy * 0.5, sy * (OY + 0.0005), ZP)), right, out, True)
for sx in (-1, 1):
    out = Vector((sx, 0, 0))
    right = Vector((0, sx, 0))
    plate(bm, 'BINOTTOLAND', 0.27, 0.075, Vector((sx * (OX + 0.0005), -sx * 0.31, ZP)), right, out, False)
    plate(bm, 'AIR HOCKEY', 0.27, 0.075, Vector((sx * (OX + 0.0005), sx * 0.31, ZP)), right, out, True)
tavolo = obj('tavolo', bm, list(M.values()), root)

# ---------------------------------------------------------------- piano di gioco (con la trama)
bm = bmesh.new()
uv = bm.loops.layers.uv.verify()
f = bm.faces.new([bm.verts.new(v) for v in ((-PX, -PY, Z0), (PX, -PY, Z0), (PX, PY, Z0), (-PX, PY, Z0))])
for l in f.loops:
    l[uv].uv = ((l.vert.co.x + PX) / (2 * PX), (l.vert.co.y + PY) / (2 * PY))
piano_m = mat('piano', '#ffffff', 0.0, 0.18)
obj('piano', bm, [piano_m], root, smooth=False)

# trama del piano: bianco, righe rosse e blu, cerchi, porte, i forellini dell'aria ogni 2,5 cm
W, H = 2048, 1024
xs = (np.arange(W) + 0.5) / W * 2 * PX - PX
ys = (np.arange(H) + 0.5) / H * 2 * PY - PY
X, Y = np.meshgrid(xs, ys)
img = np.ones((H, W, 3)) * np.array(srgb('#f4f5f7'))
RED, BLUE, HOLE = np.array(srgb('#d22630')), np.array(srgb('#1f4fd0')), np.array(srgb('#b9bec6'))


def paint(mask, col):
    img[mask] = col


ring = lambda cx, cy, r, w: np.abs(np.hypot(X - cx, Y - cy) - r) < w / 2
paint(np.abs(X) < 0.005, RED)                       # riga di metà
paint(ring(0, 0, 0.16, 0.01), RED)                 # cerchio di centro
paint(np.hypot(X, Y) < 0.025, RED)
for s in (-1, 1):
    paint(np.abs(X - s * 0.33) < 0.004, BLUE)       # righe blu
    paint(ring(s * PX, 0, 0.2, 0.008) & (s * X < PX), BLUE)   # area della porta
    for t in (-1, 1):
        paint(ring(s * 0.6, t * 0.26, 0.075, 0.006), RED)  # cerchi d'ingaggio
        paint(np.hypot(X - s * 0.6, Y - t * 0.26) < 0.012, RED)
    paint((np.abs(X - s * PX) < 0.012) & (np.abs(Y) < GOAL), np.array(srgb('#202024')))  # bocca della porta
# forellini dell'aria
gx = (np.mod(X + PX, 0.025) - 0.0125)
gy = (np.mod(Y + PY, 0.025) - 0.0125)
holes = np.hypot(gx, gy) < 0.0014
img[holes] = img[holes] * 0.55 + HOLE * 0.45
rgba = np.concatenate([img, np.ones((H, W, 1))], axis=2).astype(np.float32)
im = bpy.data.images.new('airhockey_piano', W, H, alpha=False)
im.colorspace_settings.name = 'sRGB'
# l'immagine è in sRGB: i colori sopra sono lineari, si riportano
lin2s = lambda c: np.where(c <= 0.0031308, c * 12.92, 1.055 * np.power(c, 1 / 2.4) - 0.055)
rgba[..., :3] = lin2s(rgba[..., :3])
im.pixels.foreach_set(rgba.ravel())
im.filepath_raw = os.path.join(TEX, 'airhockey_piano.png')
im.file_format = 'PNG'
im.save()
nt = piano_m.node_tree
t = nt.nodes.new('ShaderNodeTexImage')
t.image = im
nt.links.new(t.outputs['Color'], next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'])

# ---------------------------------------------------------------- display del segnapunti (li disegna il gioco)
for name, sx in (('schermo_a', 1), ('schermo_b', -1)):
    bm = bmesh.new()
    uv = bm.loops.layers.uv.verify()
    x = sx * 0.0785  # 2 mm davanti alla cornice
    ys_, zs_ = (-0.48, 0.48), (1.665, 1.835)
    pts = [(x, ys_[0], zs_[0]), (x, ys_[1], zs_[0]), (x, ys_[1], zs_[1]), (x, ys_[0], zs_[1])]
    if sx < 0:
        pts = [(x, ys_[1], zs_[0]), (x, ys_[0], zs_[0]), (x, ys_[0], zs_[1]), (x, ys_[1], zs_[1])]
    f = bm.faces.new([bm.verts.new(p) for p in pts])
    for l, c in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
        l[uv].uv = c
    obj(name, bm, [M['schermo']], root, smooth=False)

# ---------------------------------------------------------------- disco e piattelli
bm = bmesh.new()
lathe(bm, [(0.0, 0.0), (PUCK_R - 0.0015, 0.0), (PUCK_R, 0.0012), (PUCK_R, PUCK_H - 0.0012),
           (PUCK_R - 0.0015, PUCK_H), (0.0, PUCK_H)], 48, 0)
disco = obj('disco', bm, [M['disco']], root)
disco.location = (0, 0, Z0)
for name, col, x in (('piattello_rosso', 'rosso', -0.75), ('piattello_blu', 'blu', 0.75)):
    bm = bmesh.new()
    prof = [(0.0, 0.0), (MALLET_R - 0.003, 0.0), (MALLET_R, 0.003), (MALLET_R, 0.014), (MALLET_R - 0.004, 0.02),
            (0.032, 0.024), (0.02, 0.03), (0.016, 0.05), (0.02, 0.062), (0.024, 0.072), (0.022, 0.082),
            (0.012, 0.088), (0.0, 0.089)]
    lathe(bm, prof, 48, 0)
    p = obj(name, bm, [M[col]], root)
    p.location = (x, 0, Z0)

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'blender', 'airhockey.blend'))
bpy.ops.export_scene.gltf(
    filepath=os.path.join(ROOT, 'public', 'lobby3d', 'models', 'airhockey.glb'),
    export_format='GLB',
    export_yup=True,
    export_image_format='JPEG',
    export_apply=True,
)
tri = sum(len(o.data.loop_triangles) if (o.type == 'MESH' and not o.data.calc_loop_triangles()) else 0 for o in scn.objects)
print('air hockey fatto', tri, 'triangoli')
