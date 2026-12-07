# Racchetta del ping pong della sala giochi (docs/ping-pong.md), rifatta sulle due foto del proprietario (solo la
# forma, niente marchi). La sagoma viene dalla foto di fronte: metà sinistra della racchetta misurata riga per riga
# (la destra è sopra la scatola), portata in scala con la paletta larga 15,2 cm e specchiata. Gli spessori del bordo
# vengono dalla foto vista dal basso: legno 5,8 mm, spugne di circa 2 mm, gomme sottili.
# Misure in millimetri qui sotto, in metri nel modello. Z in alto, origine a metà della gomma, manico verso -Z,
# gomma nera davanti (-Y), rossa dietro (+Y).
# Uso dentro Blender: exec(open(r'...\blender\pingpong_racchetta.py', encoding='utf-8').read(), ns);
# ns['rifai_racchetta']() rifà l'oggetto «racchetta» nel file aperto (blender/pingpong.blend) dove stava.
import bpy, bmesh, math
from mathutils import Vector, Matrix

# sagoma dalla foto di fronte: (z, mezza larghezza) in mm, dalla cima al fondo del manico
SAGOMA = [(69.6, 0.0), (69.4, 6.0), (68.9, 11.6), (67.6, 16.2), (66.3, 21.7), (65.0, 25.9), (63.7, 29.4),
          (62.4, 32.3), (61.1, 35.1), (59.8, 37.4), (58.5, 39.5), (57.2, 41.4), (55.9, 43.3), (54.6, 45.1),
          (53.3, 46.6), (52.0, 48.1), (50.7, 49.4), (46.8, 53.4), (42.9, 56.8), (39.0, 59.5), (35.1, 62.1),
          (31.2, 64.3), (27.3, 66.3), (23.4, 68.2), (19.5, 69.8), (15.6, 71.1), (11.7, 72.4), (7.8, 73.3),
          (3.9, 73.9), (0.0, 74.7), (-3.9, 75.4), (-7.8, 75.5), (-11.7, 75.7), (-15.6, 76.0), (-19.5, 75.9),
          (-23.4, 75.5), (-27.3, 75.4), (-31.2, 75.3), (-35.1, 74.8), (-39.0, 74.4), (-42.9, 73.8), (-46.8, 73.1),
          (-50.7, 72.4), (-54.6, 71.1), (-58.5, 69.6), (-62.4, 67.7), (-66.3, 65.5), (-68.2, 64.3), (-70.2, 63.0),
          (-72.1, 61.7), (-74.1, 60.3), (-76.0, 58.9), (-77.9, 57.2), (-79.9, 55.2), (-81.8, 53.0), (-83.8, 50.4),
          (-85.7, 47.5), (-87.7, 44.3), (-89.6, 39.6), (-91.6, 35.1), (-93.5, 31.2), (-95.5, 27.7), (-97.4, 24.9),
          (-99.4, 22.7), (-101.3, 20.9), (-103.3, 19.4), (-105.2, 18.1), (-107.2, 17.0), (-109.1, 16.1),
          (-111.1, 15.3), (-113.0, 14.7), (-115.0, 14.0)]
CUT = -88.0          # taglio diritto della gomma: arriva fino a dove cominciano le spalle (confronto del proprietario
                     # con le righe sulla foto di fronte); i rettangoli stampati stanno subito sopra
TAPE_END = -88.6     # il nastro finisce qui, appena sotto l'angolo della gomma (mezza larghezza 43 mm); sotto, legno chiaro
WOOD = 2.9           # mezzo spessore del legno
# gomme vere (regolamento: al massimo 4 mm per lato): spugna 2,1 mm e foglio di gomma 1,8 mm, in tutto 3,9 mm.
# La fisica della gomma (rimbalzo, presa, morbidezza) sta nel gioco, non nel modello.
SP0, SP1 = 2.5, 5.0      # spugna: da dentro il legno fino a 2,1 mm fuori
TS0, TS1 = 4.6, 6.8      # foglio di gomma sopra la spugna (1,8 mm in vista)
# manico: (z, mezza larghezza, mezzo spessore) in mm; in cima parte subito sotto la gomma
# in cima il manico parte sottile dal legno e largo verso le spalle (niente testa né angoli in vista, come la foto),
# poi si ingrossa; in fondo si allarga (svasato) fino a 3,3 cm
# primo tratto (dalla gomma a -115): tante sezioni che cambiano morbide; in cima il manico è più sottile del legno
# (2,5 mm contro 2,9), così parte da dentro la paletta senza testa né spigoli in vista
_T0, _T1 = -88.6, -115.0
MANICO = []
for _k in range(13):
    _t = (_k / 12) ** 1.3
    _z = _T0 + (_T1 - _T0) * _t
    _e = 1 - (1 - _t) ** 2                    # sale svelto e poi si ferma dolce
    MANICO.append((_z, 14.3 + 7.7 * (1 - _t) ** 2.2, 2.5 + (11.3 - 2.5) * _e))
MANICO += [(-125.0, 13.6, 11.6), (-150.0, 13.6, 12.0), (-165.0, 14.6, 12.3), (-175.0, 15.4, 12.4),
           (-182.0, 16.2, 12.5), (-192.5, 16.4, 12.5)]
HB = -192.5

def liscia(tab, sigma=1.6, passo=1.2):
    """sagoma pulita: toglie i gradini dei pixel della foto (media gaussiana lungo il bordo, sigma in mm) e la
    ricampiona a punti regolari ogni «passo» mm; cima e fondo restano dove sono"""
    P = [(w, z) for z, w in tab]
    s = [0.0]
    for a, b in zip(P, P[1:]):
        s.append(s[-1] + math.dist(a, b))
    sm = []
    for i, si in enumerate(s):
        if i in (0, len(P) - 1):
            sm.append(P[i])
            continue
        wsum = xs = zs = 0.0
        for j, sj in enumerate(s):
            g = math.exp(-0.5 * ((sj - si) / sigma) ** 2)
            # verso la cima si specchia (la sagoma continua a sinistra), così la cima resta tonda
            wsum += g
            xs += g * P[j][0]
            zs += g * P[j][1]
            if si < 3 * sigma:
                gm = math.exp(-0.5 * ((-sj - si) / sigma) ** 2)
                wsum += gm
                xs += gm * -P[j][0]
                zs += gm * P[j][1]
        sm.append((xs / wsum, zs / wsum))
    sm[0] = (0.0, P[0][1])
    s2 = [0.0]
    for a, b in zip(sm, sm[1:]):
        s2.append(s2[-1] + math.dist(a, b))
    n = max(2, round(s2[-1] / passo))
    out = []
    for k in range(n + 1):
        t = s2[-1] * k / n
        i = min(max(j for j in range(len(s2) - 1) if s2[j] <= t), len(sm) - 2)
        f = (t - s2[i]) / max(s2[i + 1] - s2[i], 1e-9)
        w = sm[i][0] + (sm[i + 1][0] - sm[i][0]) * f
        z = sm[i][1] + (sm[i + 1][1] - sm[i][1]) * f
        out.append((z, w))
    out[0] = (P[0][1], 0.0)
    out[-1] = (P[-1][1], P[-1][0])
    return out


SAGOMA = liscia(SAGOMA)

MATS = ['legno_scuro', 'legno_chiaro', 'nastro', 'spugna', 'gomma_rossa', 'gomma_nera', 'gomma_rilievo', 'righine',
        'filo_bianco', 'verde', 'rosso_targa', 'gomma_rossa_rilievo']
# rilievo dello stesso colore della gomma, solo un filo più lucido: si vede con la luce radente, come nella foto
for _name, _src, _rough in (('gomma_rilievo', 'gomma_nera', 0.42), ('gomma_rossa_rilievo', 'gomma_rossa', 0.38)):
    _m = bpy.data.materials.get(_name) or bpy.data.materials.new(_name)
    _m.use_nodes = True
    _b = next(n for n in _m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    _s = next(n for n in bpy.data.materials[_src].node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    _b.inputs['Base Color'].default_value = _s.inputs['Base Color'].default_value[:]
    _b.inputs['Roughness'].default_value = _rough
    _m.diffuse_color = bpy.data.materials[_src].diffuse_color[:]
FONT = bpy.data.fonts.load('C:/Windows/Fonts/arialbd.ttf', check_existing=True)
MM = 0.001


def mi(name):
    return MATS.index(name)


def face_out(f, out):
    f.normal_update()
    if f.normal.dot(out) < 0:
        f.normal_flip()


def offset(pts, d):
    """sagoma chiusa (x, z) spostata di d verso fuori (d < 0 dentro)"""
    n = len(pts)
    area = sum(pts[i][0] * pts[(i + 1) % n][1] - pts[(i + 1) % n][0] * pts[i][1] for i in range(n))
    d = d if area > 0 else -d
    out = []
    for i in range(n):
        p0, p1, p2 = Vector(pts[i - 1]), Vector(pts[i]), Vector(pts[(i + 1) % n])
        t = (p2 - p0).normalized()
        out.append(tuple(p1 + Vector((t.y, -t.x)) * d))
    return out


def text_uv(s, size):
    cu = bpy.data.curves.new('_t', 'FONT')
    cu.body, cu.size, cu.align_x, cu.align_y, cu.font = s, size, 'CENTER', 'CENTER', FONT
    o = bpy.data.objects.new('_t', cu)
    bpy.context.scene.collection.objects.link(o)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    tris = [[(v.co.x, v.co.y) for v in f.verts] for f in bm.faces]
    bm.free()
    bpy.data.objects.remove(o)
    bpy.data.meshes.remove(me)
    bpy.data.curves.remove(cu)
    return tris


FONT_RILIEVO = bpy.data.fonts.load('C:/Windows/Fonts/segoeuib.ttf', check_existing=True)


def solid2d(bm, pts, ext, place, m):
    """sagoma piana (u, v) in rilievo, spessa da -ext a +ext"""
    before = set(bm.faces)
    lo = [bm.verts.new(place(u, v, -ext)) for u, v in pts]
    hi = [bm.verts.new(place(u, v, ext)) for u, v in pts]
    bm.faces.new(lo)
    bm.faces.new(hi[::-1])
    for i in range(len(pts)):
        j = (i + 1) % len(pts)
        bm.faces.new((lo[i], lo[j], hi[j], hi[i]))
    new = list(set(bm.faces) - before)
    bmesh.ops.recalc_face_normals(bm, faces=new)
    for f in new:
        f.material_index = mi(m)


def rounded_rect(u0, u1, v0, v1, r, n=6):
    pts = []
    for (cx, cy, a0) in ((u1 - r, v0 + r, 270), (u1 - r, v1 - r, 0), (u0 + r, v1 - r, 90), (u0 + r, v0 + r, 180)):
        for k in range(n + 1):
            a = math.radians(a0 + 90 * k / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def text_solid(bm, s, size, ext, place, m):
    """scritta in rilievo: la lettera spessa 2*ext, spigoli smussati; place(u, v, w) mette il punto (u, v nel piano,
    w da -ext a +ext)"""
    cu = bpy.data.curves.new('_t', 'FONT')
    cu.body, cu.size, cu.align_x, cu.align_y, cu.font, cu.extrude = s, size, 'CENTER', 'CENTER', FONT_RILIEVO, ext
    cu.space_character = 1.08      # lettere un filo più larghe: nessuna coppia (TT) quasi attaccata
    cu.resolution_u = 5            # curve delle lettere con meno punti: bastano su lettere di 4 mm, niente briciole
    # niente smusso sulle lettere: su lettere così piccole lo smusso del carattere fa facce doppie; Segoe UI Bold è già
    # tonda
    o = bpy.data.objects.new('_t', cu)
    bpy.context.scene.collection.objects.link(o)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    tmp = bmesh.new()
    tmp.from_mesh(me)
    bmesh.ops.remove_doubles(tmp, verts=tmp.verts[:], dist=1e-7)
    # i punti del contorno delle lettere quasi uno sopra l'altro fanno fianchi sottilissimi: via
    bmesh.ops.dissolve_degenerate(tmp, edges=tmp.edges[:], dist=5e-6)
    # facce sopra e sotto delle lettere in triangoli regolari (niente schegge sottili)
    bmesh.ops.triangulate(tmp, faces=tmp.faces[:], quad_method='BEAUTY', ngon_method='BEAUTY')
    caps = [f for f in tmp.faces if abs(f.normal.z) > 0.99]
    bmesh.ops.beautify_fill(tmp, faces=caps, edges=list({e for f in caps for e in f.edges}))
    before = set(bm.faces)
    vm = {v: bm.verts.new(place(v.co.x, v.co.y, v.co.z)) for v in tmp.verts}
    for f in tmp.faces:
        try:
            bm.faces.new([vm[v] for v in f.verts]).material_index = mi(m)
        except ValueError:
            pass
    new = list(set(bm.faces) - before)
    bmesh.ops.recalc_face_normals(bm, faces=new)
    tmp.free()
    bpy.data.objects.remove(o)
    bpy.data.meshes.remove(me)
    bpy.data.curves.remove(cu)


def bevel_new(bm, faces, off, ang=30):
    es = [e for e in {e for f in faces for e in f.edges} if e.is_manifold and e.calc_face_angle(0) > math.radians(ang)]
    bmesh.ops.bevel(bm, geom=es, offset=off, segments=2, profile=0.5, affect='EDGES', clamp_overlap=True)


def prism(bm, pts, y0, y1, m, bev=0.0, side_mat=None):
    """sagoma chiusa (x, z) spessa da y0 a y1; side_mat(i) sceglie il materiale del fianco i"""
    before = set(bm.faces)
    lo = [bm.verts.new((x, y0, z)) for x, z in pts]
    hi = [bm.verts.new((x, y1, z)) for x, z in pts]
    bm.faces.new(lo)
    bm.faces.new(hi[::-1])
    for i in range(len(pts)):
        j = (i + 1) % len(pts)
        f = bm.faces.new((lo[i], lo[j], hi[j], hi[i]))
        f.material_index = mi(side_mat(i) if side_mat else m)
    new = list(set(bm.faces) - before)
    bmesh.ops.recalc_face_normals(bm, faces=new)
    for f in new:
        if len(f.verts) > 4:
            f.material_index = mi(m)
    if bev:
        b4 = set(bm.faces)
        bevel_new(bm, new, bev)
        for f in set(bm.faces) - b4:
            if f.material_index == 0:
                f.material_index = mi(m)


def strip(bm, pts, d_out, d_in, y0, y1, m, bev=0.0):
    """nastro lungo una linea aperta (x, z): da d_in a d_out rispetto alla linea (fuori +), da y0 a y1"""
    P = [Vector(p) for p in pts]
    n = len(P)
    nr = []
    for i in range(n):
        t = (P[min(i + 1, n - 1)] - P[max(i - 1, 0)]).normalized()
        v = Vector((t.y, -t.x))
        if v.dot(P[i] - Vector((0, -0.02))) < 0:
            v = -v
        nr.append(v)
    before = set(bm.faces)

    def col(i, d, y):
        return bm.verts.new((P[i].x + nr[i].x * d, y, P[i].y + nr[i].y * d))

    C = [[col(i, d_out, y0), col(i, d_out, y1), col(i, d_in, y1), col(i, d_in, y0)] for i in range(n)]
    for i in range(n - 1):
        for k in range(4):
            bm.faces.new((C[i][k], C[i + 1][k], C[i + 1][(k + 1) % 4], C[i][(k + 1) % 4]))
    bm.faces.new(C[0][::-1])
    bm.faces.new(C[-1])
    new = list(set(bm.faces) - before)
    bmesh.ops.recalc_face_normals(bm, faces=new)
    for f in new:
        f.material_index = mi(m)
    if bev:
        b4 = set(bm.faces)
        bevel_new(bm, new, bev)
        for f in set(bm.faces) - b4:
            f.material_index = mi(m)
    return P, nr


def lerp_tab(tab, z, col):
    """valore della colonna col della tabella (z decrescente) alla quota z"""
    for a, b in zip(tab, tab[1:]):
        if b[0] <= z <= a[0]:
            t = (z - a[0]) / (b[0] - a[0])
            return a[col] + (b[col] - a[col]) * t
    return tab[-1][col] if z < tab[-1][0] else tab[0][col]


def section(hw, ht, z, r, n=6):
    pts = []
    for (cx, cy, a0) in ((hw - r, ht - r, 0), (-hw + r, ht - r, 90), (-hw + r, -ht + r, 180), (hw - r, -ht + r, 270)):
        for k in range(n + 1):
            a = math.radians(a0 + 90 * k / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a), z))
    return pts


def build():
    # ---- sagoma chiusa della paletta (con le spalle): destra dall'alto in basso, poi sinistra dal basso in alto
    right = [(w * MM, z * MM) for z, w in SAGOMA]
    left = [(-w * MM, z * MM) for z, w in reversed(SAGOMA)]
    outline = left + right[1:]                # su a sinistra, giù a destra; in fondo si chiude dentro il manico
    n = len(outline)
    zmin = SAGOMA[-1][0] * MM
    light = lambda i: 'legno_chiaro' if (outline[i][1] < TAPE_END * MM and outline[(i + 1) % n][1] < TAPE_END * MM
                                         and not (abs(outline[i][1] - zmin) < 1e-9 and abs(outline[(i + 1) % n][1] - zmin) < 1e-9)) else 'legno_scuro'
    bm = bmesh.new()
    prism(bm, outline, -WOOD * MM, WOOD * MM, 'legno_scuro', 0.0009, side_mat=light)

    # ---- nastro nero sul bordo, da una fine all'altra passando per la cima
    def cut_at(z_end):
        pts = [(w, z) for z, w in SAGOMA if z >= z_end]
        z0, w0 = pts[-1][1], pts[-1][0]
        w_end = lerp_tab(SAGOMA, z_end, 1)
        if abs(pts[-1][1] - z_end) > 1e-6:
            if math.dist(pts[-1], (w_end, z_end)) < 0.6:     # punto troppo vicino al taglio: farebbe schegge
                pts.pop()
            pts.append((w_end, z_end))
        return pts
    half = cut_at(TAPE_END)                    # (mezza larghezza, z) dalla cima alla fine del nastro
    tape_line = [(-w * MM, z * MM) for w, z in reversed(half)] + [(w * MM, z * MM) for w, z in half[1:]]
    Ptape, Ntape = strip(bm, tape_line, 0.0005, -0.0012, -(WOOD + 0.2) * MM, (WOOD + 0.2) * MM, 'nastro', 0.0004)

    # ---- spugne e gomme: la sagoma sopra il taglio della gomma
    rh = cut_at(CUT)
    rub = [(-w * MM, z * MM) for w, z in reversed(rh)] + [(w * MM, z * MM) for w, z in rh[1:]]
    sp, top = offset(rub, -0.0003), offset(rub, -0.0008)
    prism(bm, sp, SP0 * MM, SP1 * MM, 'spugna', 0.0004)
    prism(bm, top, TS0 * MM, TS1 * MM, 'gomma_rossa', 0.0003)
    prism(bm, sp, -SP1 * MM, -SP0 * MM, 'spugna', 0.0004)
    prism(bm, top, -TS1 * MM, -TS0 * MM, 'gomma_nera', 0.0003)

    # ---- due rettangoli con la scritta, in rilievo vero sulle due gomme, sopra il taglio (come i marchi stampati
    # della foto): alti 0,3 mm sulla gomma (partono 0,1 mm dentro, così niente facce appoggiate). Sulla gomma rossa
    # sono girati, per leggersi da dietro
    E = 0.000675    # mezzo spessore del rilievo: fuori 0,2 mm; dentro parte nella spugna, lontano dalle altre facce
    for side, m in ((-1, 'gomma_rilievo'), (1, 'gomma_rossa_rilievo')):
        base = (TS1 - 1.15) * MM

        def at(u, v, w, side=side, base=base):
            # u verso destra di chi guarda quella faccia, v in alto, w da -E (dentro la gomma) a +E (fuori)
            return Vector((-side * u, side * (base + w + E), v))

        z0, z1 = (CUT + 2.5) * MM, (CUT + 11.0) * MM
        for x0, x1, s in ((-29.5, 3.0, 'BINOTTOLAND'), (5.0, 30.0, 'PING PONG')):
            x0, x1 = x0 * MM, x1 * MM
            # cornice in un pezzo solo: anello con gli angoli arrotondati, largo 0,55 mm
            before = set(bm.faces)
            d = 0.00055
            ring = {}
            for key, (u0, u1, v0, v1, r) in (('o', (x0, x1, z0, z1, 0.0016)),
                                              ('i', (x0 + d, x1 - d, z0 + d, z1 - d, 0.0016 - d))):
                for wk, w in (('b', -E), ('t', E)):
                    ring[key + wk] = [bm.verts.new(at(u, v, w)) for u, v in rounded_rect(u0, u1, v0, v1, r)]
            k = len(ring['ob'])
            for i in range(k):
                j = (i + 1) % k
                for a, b in (('ot', 'it'), ('ib', 'ob'), ('ob', 'ot'), ('it', 'ib')):
                    bm.faces.new((ring[a][i], ring[a][j], ring[b][j], ring[b][i]))
            new = list(set(bm.faces) - before)
            bmesh.ops.recalc_face_normals(bm, faces=new)
            for f in new:
                f.material_index = mi(m)
            zc = (z0 + z1) / 2
            if s == 'BINOTTOLAND':
                # logo a sinistra: racchetta inclinata con la pallina
                lx, lz = x0 + 0.0042, zc
                c, sn = math.cos(math.radians(-35)), math.sin(math.radians(-35))
                pad = [(0.0016 * math.cos(math.radians(a)), 0.0005 + 0.0019 * math.sin(math.radians(a)))
                       for a in range(-60, 241, 15)]
                pad += [(-0.00045, -0.0024), (0.00045, -0.0024)]
                pad = [(lx + u * c - v * sn, lz + u * sn + v * c) for u, v in pad]
                solid2d(bm, pad, E, at, m)
                ball = [(lx + 0.0025 + 0.00065 * math.cos(math.radians(a)), lz + 0.0026 + 0.00065 * math.sin(math.radians(a)))
                        for a in range(0, 360, 30)]
                solid2d(bm, ball, E, at, m)
                tx = (x0 + 0.0078 + x1) / 2
                text_solid(bm, s, 0.0042, E, lambda u, v, w, tx=tx, zc=zc: at(tx + u, zc + v - 0.0003, w), m)
            else:
                text_solid(bm, s, 0.0044, E, lambda u, v, w, xc=(x0 + x1) / 2, zc=zc: at(xc + u, zc + v - 0.0003, w), m)

    # ---- manico
    rings = []
    for z, hw, ht in MANICO:
        r = 0.6 * ht * MM        # raggio degli angoli in proporzione allo spessore: cambia senza pieghe
        rings.append([bm.verts.new(p) for p in section(hw * MM, ht * MM, z * MM, r, 10)])
    before = set(bm.faces)
    for a, b in zip(rings, rings[1:]):
        k = len(a)
        for i in range(k):
            bm.faces.new((a[i], a[(i + 1) % k], b[(i + 1) % k], b[i]))
    bm.faces.new(rings[0][::-1])
    bottom = bm.faces.new(rings[-1])
    new = list(set(bm.faces) - before)
    bmesh.ops.recalc_face_normals(bm, faces=new)
    for f in new:
        f.material_index = mi('legno_scuro')
    b4 = set(bm.faces)
    # smusso solo sul bordo del fondo (la testa in cima sta dentro il legno)
    bmesh.ops.bevel(bm, geom=list(bottom.edges), offset=0.0015, segments=3, profile=0.5, affect='EDGES',
                    clamp_overlap=True)
    for f in set(bm.faces) - b4:
        f.material_index = mi('legno_scuro')

    def front(z):
        return lerp_tab(MANICO, z * 1000, 2) * MM      # mezzo spessore del manico alla quota z (m)

    # righine rosse: quattro, al centro, davanti e dietro, dalla gomma al fondo
    zs = [((CUT - 1.5) + ((HB + 5) - (CUT - 1.5)) * k / 16) * MM for k in range(17)]   # dalla gomma a 5 mm dal fondo
    for sy in (1, -1):
        for k in range(4):
            x = (-3.6 + k * 2.4) * MM
            vs = [(bm.verts.new((x - 0.00035, sy * (front(z) + 0.0006), z)),
                   bm.verts.new((x + 0.00035, sy * (front(z) + 0.0006), z))) for z in zs]
            for (a0, a1), (b0, b1) in zip(vs, vs[1:]):
                f = bm.faces.new((a0, a1, b1, b0))
                f.material_index = mi('righine')
                face_out(f, Vector((0, sy, 0)))

    # etichetta nera sul davanti, verso il fondo del manico (come la foto di fronte): BINOTTOLAND in verticale e la
    # striscia tricolore
    ZL0, ZL1 = -178.0 * MM, -154.0 * MM

    def on_front(x, z, d):
        return Vector((x, -(front(z) + d), z))

    def quad(x0, x1, z0, z1, d, m, nz=6):
        for k in range(nz):
            za, zb = z0 + (z1 - z0) * k / nz, z0 + (z1 - z0) * (k + 1) / nz
            f = bm.faces.new([bm.verts.new(on_front(x, z, d)) for x, z in ((x0, za), (x1, za), (x1, zb), (x0, zb))])
            f.material_index = mi(m)
            face_out(f, Vector((0, -1, 0)))

    quad(-0.0065, 0.0065, ZL0, ZL1, 0.0011, 'nastro')
    for tri in text_uv('BINOTTOLAND', 0.0034):
        f = bm.faces.new([bm.verts.new(on_front(0.0012 - v, (ZL0 + ZL1) / 2 + u, 0.0016)) for u, v in tri])
        f.material_index = mi('filo_bianco')
        face_out(f, Vector((0, -1, 0)))
    for i, c in enumerate(('verde', 'filo_bianco', 'rosso_targa')):
        za = ZL0 + 0.003 + i * 0.007
        quad(-0.0048, -0.0037, za, za + 0.007, 0.0016, c, 2)

    # cinque stelline sul legno scuro sotto la gomma, a sinistra del manico
    for k in range(5):
        cx, cz = (-34.5 + k * 2.6) * MM, (CUT - 2.2) * MM
        ring = []
        for j in range(10):
            a = math.pi / 2 + j * math.pi / 5
            r = 0.0010 if j % 2 == 0 else 0.0004
            ring.append(bm.verts.new((cx + r * math.cos(a), -(WOOD + 0.5) * MM, cz + r * math.sin(a))))
        c = bm.verts.new((cx, -(WOOD + 0.5) * MM, cz))
        for j in range(10):
            f = bm.faces.new((c, ring[j], ring[(j + 1) % 10]))
            f.material_index = mi('filo_bianco')
            face_out(f, Vector((0, -1, 0)))

    # fondo del manico: riga di legno chiaro (gli strati) e tappo tondo bianco e nero
    before = set(bm.faces)
    for v in bmesh.ops.create_cube(bm, size=1)['verts']:
        v.co.x = 0.0150 if v.co.x > 0 else -0.0150
        v.co.y = 0.0015 if v.co.y > 0 else -0.0015
        v.co.z = (HB + 4) * MM if v.co.z > 0 else (HB - 0.5) * MM
    new = list(set(bm.faces) - before)
    bevel_new(bm, new, 0.0003)
    for f in set(bm.faces) - before:
        f.material_index = mi('legno_chiaro')
    for rad, d, m in ((0.0076, 0.0012, 'filo_bianco'), (0.0061, 0.0018, 'nastro')):
        before = set(bm.faces)
        bmesh.ops.create_cone(bm, cap_ends=True, segments=40, radius1=rad, radius2=rad, depth=d * 2,
                              matrix=Matrix.Translation((0, 0, HB * MM)))
        bevel_new(bm, list(set(bm.faces) - before), 0.0003)
        for f in set(bm.faces) - before:
            f.material_index = mi(m)

    # BINOTTOLAND bianco sul nastro dei due lati, vicino alle fini del nastro
    k = len(Ptape)
    cum = [0.0]
    for i in range(k - 1):
        cum.append(cum[-1] + (Ptape[i + 1] - Ptape[i]).length)

    def at_s(s):
        i = min(max([j for j in range(k - 1) if cum[j] <= s] or [0]), k - 2)
        f = (s - cum[i]) / max(cum[i + 1] - cum[i], 1e-9)
        return Ptape[i].lerp(Ptape[i + 1], f), Ntape[i].lerp(Ntape[i + 1], f).normalized()

    fwd = Vector((-Ntape[0].y, Ntape[0].x)).dot((Ptape[1] - Ptape[0]).normalized()) > 0
    tris = text_uv('BINOTTOLAND', 0.0058)
    for sc in (0.030, cum[-1] - 0.030):
        for tri in tris:
            vs = []
            for u, v in tri:
                p, q = at_s(sc + (u if fwd else -u))
                vs.append(bm.verts.new((p.x + q.x * 0.0010, -v, p.y + q.y * 0.0010)))
            f = bm.faces.new(vs)
            f.material_index = mi('filo_bianco')
            face_out(f, Vector((q.x, 0, q.y)))

    # pulizia: punti doppi, facce e spigoli nulli, punti sciolti
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges[:], dist=1e-6)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    return bm


def rifai_racchetta(loc=None):
    old = bpy.data.objects.get('racchetta')
    if loc is None:
        loc = old.location.copy() if old else Vector((0.6, -1.05, 1.0))
    if old:
        bpy.data.meshes.remove(old.data)
    me = bpy.data.meshes.new('racchetta')
    bm = build()
    bm.to_mesh(me)
    bm.free()
    for name in MATS:
        me.materials.append(bpy.data.materials[name])
    for p in me.polygons:
        p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(40))
    o = bpy.data.objects.new('racchetta', me)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    return o
