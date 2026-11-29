# Facciate vere dei palazzi della prima fila (docs/lunapark.md, «Città di mare»; richiesta del proprietario: «balconi
# veri, alcune finestre aperte, alcune luci interne accese, alcune spente»).
# Sulla facciata che guarda il parco di ogni palazzo di `citta_palazzi`: muro di intonaco (colore del palazzo) con le
# aperture vere, dietro ogni finestra una stanza profonda 1,8 m (accesa calda, accesa azzurrina come la TV, o spenta);
# in `citta_balconi`: cornici bianche, vetri, ante aperte verso l'interno, persiane verdi aperte sul muro o chiuse,
# balconi con soletta e ringhiera a sbarre. Toglie le vecchie fasce di vetro dei balconi.
# Uso in Blender: exec(open(r"...\blender\palazzi_facciate.py", encoding='utf-8').read())  (si può rifare: riparte dal
# muro originale salvato in `citta_palazzi_originale`)
import bpy
import bmesh
import random
from mathutils import Vector, Matrix
from mathutils.geometry import delaunay_2d_cdt

random.seed(29)
PARK = Vector((0, -25))  # centro del parco (Blender x, y)
FLOOR0, FLOOR_H = 4.1, 3.1
BAY = 3.0
WIN_W = 1.25
DOOR_H = 2.25  # portafinestra sui balconi
WIN_SILL, WIN_TOP = 0.9, 2.25
REVEAL = 0.22  # spessore del muro nell'apertura
ROOM = 1.8  # profondità della stanza
P_BALCONY = 0.55
P_LIT = 0.5
P_TV = 0.18  # tra le accese
P_OPEN = 0.22
P_SHUT_CLOSED = 0.25  # tra le spente: persiane chiuse
P_SHUT = 0.6  # finestre con le persiane (aperte o chiuse)


def mat(name, color, rough=0.8, emit=None, strength=0.0, alpha=None, metal=0.0, vcol=False):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = strength
    if alpha is not None:
        b.inputs['Alpha'].default_value = alpha
        try:
            m.surface_render_method = 'BLENDED'
        except Exception:
            pass
    if vcol:
        for n in list(nt.nodes):
            if n.type == 'VERTEX_COLOR':
                nt.nodes.remove(n)
        vc = nt.nodes.new('ShaderNodeVertexColor')
        vc.layer_name = 'Col'
        nt.links.new(vc.outputs['Color'], b.inputs['Base Color'])
    return m


M_INTONACO = mat('intonaco_facciata', (0.8, 0.7, 0.6), 0.92, vcol=True)
M_STANZA_CALDA = mat('stanza_accesa', (1.0, 0.8, 0.55), 0.9, (1.0, 0.72, 0.42), 1.6)
# regola del proprietario: emettono luce solo le luci (sole, lampade, LED, insegne). Nella stanza accesa la luce è il
# fondo e il soffitto (la lampada); le pareti laterali e il pavimento no
M_STANZA_CALDA_OMBRA = mat('stanza_accesa_ombra', (0.45, 0.33, 0.24), 0.9, (0, 0, 0), 0.0)
M_STANZA_TV = mat('stanza_tv', (0.6, 0.7, 0.9), 0.9, (0.55, 0.7, 1.0), 1.0)
M_STANZA_TV_OMBRA = mat('stanza_tv_ombra', (0.22, 0.26, 0.34), 0.9, (0, 0, 0), 0.0)
M_STANZA_SPENTA = mat('stanza_spenta', (0.04, 0.04, 0.05), 0.95)
M_VETRO = mat('vetro_finestra', (0.25, 0.32, 0.38), 0.08, alpha=0.32)
M_BIANCO = bpy.data.materials['bianco_lucido']
M_PERSIANA = mat('persiana_verde', (0.12, 0.3, 0.17), 0.7)
M_SOLETTA = mat('soletta_balcone', (0.75, 0.72, 0.68), 0.85)
M_FERRO = mat('ringhiera_ferro', (0.06, 0.06, 0.07), 0.45, metal=0.6)


def build():
    src = bpy.data.objects['citta_palazzi']
    keep = bpy.data.objects.get('citta_palazzi_originale')
    if keep is None:
        keep = src.copy()
        keep.data = src.data.copy()
        keep.name = 'citta_palazzi_originale'
        keep.data.name = 'citta_palazzi_originale'
        bpy.context.scene.collection.objects.link(keep)
        keep.hide_set(True)
        keep.hide_render = True
    me = keep.data.copy()
    old = src.data
    src.data = me
    me.name = 'citta_palazzi'
    bpy.data.meshes.remove(old)
    for m in (M_INTONACO, M_STANZA_CALDA, M_STANZA_CALDA_OMBRA, M_STANZA_TV, M_STANZA_TV_OMBRA, M_STANZA_SPENTA):
        if me.materials.find(m.name) < 0:
            me.materials.append(m)
    mi = {m.name: i for i, m in enumerate(me.materials)}
    bm = bmesh.new()
    bm.from_mesh(me)
    col = bm.loops.layers.color.get('Col') or bm.loops.layers.color.active
    uvl = bm.loops.layers.uv.active
    # via le vecchie fasce di vetro dei balconi
    names = [m.name for m in me.materials]
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if names[f.material_index] in ('vetro_balcone',) or (names[f.material_index] == 'bianco_lucido')], context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    # le facciate che guardano il parco
    fronts = []
    for f in bm.faces:
        if names[f.material_index] != 'mat_facciata' or abs(f.normal.z) > 0.1:
            continue
        c = f.calc_center_median()
        to_park = Vector((PARK.x - c.x, PARK.y - c.y)).normalized()
        if Vector((f.normal.x, f.normal.y)).dot(to_park) > 0.5:
            fronts.append(f)
    det = bmesh.new()  # dettagli: cornici, vetri, ante, persiane, balconi
    dmi = {}
    det_mats = []

    def dm(m):
        if m.name not in dmi:
            dmi[m.name] = len(det_mats)
            det_mats.append(m)
        return dmi[m.name]

    def box(c, ax, ay, az, sx, sy, sz, m, caps=True):
        """scatola centrata in c con assi ax, ay, az (vettori unitari) e misure sx, sy, sz"""
        vs = []
        for dz in (-1, 1):
            for dy in (-1, 1):
                for dx in (-1, 1):
                    vs.append(det.verts.new(c + ax * (dx * sx / 2) + ay * (dy * sy / 2) + az * (dz * sz / 2)))
        quads = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]
        for qi, q in enumerate(quads):
            if not caps and qi < 2:
                continue
            f = det.faces.new([vs[i] for i in q])
            f.material_index = dm(m)
        return vs

    stats = dict(fin=0, accese=0, tv=0, aperte=0, balconi=0, persiane=0)
    for f in fronts:
        vs = [v.co.copy() for v in f.verts]
        n = f.normal.copy()
        z0 = min(v.z for v in vs)
        z1 = max(v.z for v in vs)
        # asse lungo la facciata
        a = min(vs, key=lambda v: (v - vs[0]).length if v.z < z0 + 0.01 else 1e9)
        lows = sorted([v for v in vs if v.z < z0 + 0.01], key=lambda v: v.x * 1000 + v.y)
        p0, p1 = lows[0], lows[-1]
        t = (p1 - p0)
        t.z = 0
        width = t.length
        t.normalize()
        # colore del palazzo (dal colore dei vertici della facciata)
        bc = tuple(f.loops[0][col]) if col else (0.8, 0.7, 0.6, 1)
        floors = int(round((z1 - z0) / FLOOR_H))
        nb = max(1, int((width - 1.0) // BAY))
        x_off = (width - nb * BAY) / 2 + BAY / 2
        holes = []
        wins = []
        for fl in range(floors):
            zf = z0 + fl * FLOOR_H
            balcony_floor = fl > 0 or True
            for b in range(nb):
                u = x_off + b * BAY
                balcony = random.random() < P_BALCONY
                lo, hi = (0.05, DOOR_H) if balcony else (WIN_SILL, WIN_TOP)
                # la finestra resta dentro la facciata (sopra c'è il parapetto del tetto)
                top = min(zf + hi, z1 - 0.15)
                if top - (zf + lo) < 1.0:
                    continue
                holes.append((u - WIN_W / 2, u + WIN_W / 2, zf + lo, top))
                wins.append(dict(u=u, z0=zf + lo, z1=top, zf=zf, balcony=balcony))
        # muro con le aperture: triangolazione vincolata del rettangolo (solo i 4 angoli sul bordo, niente T)
        verts2 = [(0, 0), (width, 0), (width, z1 - z0), (0, z1 - z0)]
        faces2 = [[0, 1, 2, 3]]
        for (ua, ub, za, zb) in holes:
            k = len(verts2)
            verts2 += [(ua, za - z0), (ub, za - z0), (ub, zb - z0), (ua, zb - z0)]
            faces2.append([k, k + 1, k + 2, k + 3])
        out = delaunay_2d_cdt([Vector(p) for p in verts2], [], faces2, 1, 1e-6)
        ov, oe, of, _, _, ofo = out
        base = p0.copy()
        base.z = z0

        def P(uu, zz, d=0.0):
            return base + t * uu + Vector((0, 0, zz)) - n * d

        bv = {}

        def paint(face):
            if col:
                for lp in face.loops:
                    lp[col] = bc
            if uvl:
                for lp in face.loops:
                    lp[uvl].uv = (0.5, 0.5)

        def vert(k):
            if k not in bv:
                bv[k] = bm.verts.new(P(ov[k].x, ov[k].y + z0 - z0, 0) + Vector((0, 0, 0)))
            return bv[k]

        bmesh.ops.delete(bm, geom=[f], context='FACES_ONLY')
        newf = []
        for fi, orig in zip(of, ofo):
            if any(o >= 1 for o in orig):
                continue
            try:
                nf = bm.faces.new([vert(k) for k in fi])
            except ValueError:
                continue
            nf.material_index = mi['intonaco_facciata']
            if nf.normal.dot(n) < 0:
                nf.normal_flip()
            paint(nf)
            newf.append(nf)
        bmesh.ops.join_triangles(bm, faces=newf, cmp_seam=False, cmp_sharp=False, cmp_uvs=False, cmp_vcols=False, cmp_materials=True, angle_face_threshold=0.01, angle_shape_threshold=3.14)
        # le aperture: spalle del muro e la stanza dietro
        for w in wins:
            lit = random.random() < P_LIT
            tv = lit and random.random() < P_TV
            m_room = 'stanza_tv' if tv else 'stanza_accesa' if lit else 'stanza_spenta'
            m_shade = 'stanza_tv_ombra' if tv else 'stanza_accesa_ombra' if lit else 'stanza_spenta'
            ua, ub = w['u'] - WIN_W / 2, w['u'] + WIN_W / 2
            za, zb = w['z0'], w['z1']
            front = [P(ua, za - z0), P(ub, za - z0), P(ub, zb - z0), P(ua, zb - z0)]
            fv = [bm.verts.new(p) for p in front]
            back = [bm.verts.new(p - n * REVEAL) for p in front]
            for i in range(4):
                j = (i + 1) % 4
                rf = bm.faces.new([fv[i], fv[j], back[j], back[i]])
                rf.material_index = mi['intonaco_facciata']
                paint(rf)
            # la stanza: più larga e più alta dell'apertura
            rw, rh0, rh1 = 1.6, w['zf'] + 0.0, w['zf'] + 2.8
            room = [P(w['u'] - rw, rh0 - z0, REVEAL), P(w['u'] + rw, rh0 - z0, REVEAL), P(w['u'] + rw, rh1 - z0, REVEAL), P(w['u'] - rw, rh1 - z0, REVEAL)]
            rv = [bm.verts.new(p) for p in room]
            rb = [bm.verts.new(p - n * ROOM) for p in room]
            # muro interno attorno all'apertura (ombra), poi pareti, soffitto, pavimento e fondo
            for i in range(4):
                j = (i + 1) % 4
                wf = bm.faces.new([rv[i], rv[j], back[j], back[i]])
                wf.material_index = mi[m_shade]
                sf = bm.faces.new([rv[j], rv[i], rb[i], rb[j]])
                sf.material_index = mi[m_room if i == 2 else m_shade]  # il soffitto prende la luce della lampada
            bf = bm.faces.new([rb[3], rb[2], rb[1], rb[0]])
            bf.material_index = mi[m_room]
            # le stanze col colore dei vertici bianco (il gioco moltiplica il colore per quello dei vertici)
            if col:
                for rf2 in {fc for v in rv + rb for fc in v.link_faces}:
                    for lp in rf2.loops:
                        lp[col] = (1, 1, 1, 1)
            stats['fin'] += 1
            stats['accese'] += lit
            stats['tv'] += tv
            # dettagli (in citta_balconi)
            ax, ay, az = t, -n, Vector((0, 0, 1))
            cx = P(w['u'], (za + zb) / 2 - z0)
            H = zb - za
            # cornice bianca sul filo del muro
            for s in (-1, 1):
                box(cx + t * s * (WIN_W / 2 + 0.05) - n * -0.02, ax, ay, az, 0.1, 0.04, H + 0.2, M_BIANCO)
            box(cx + az * (H / 2 + 0.05) - n * -0.02, ax, ay, az, WIN_W + 0.2, 0.04, 0.1, M_BIANCO)
            if not w['balcony']:
                box(cx - az * (H / 2 + 0.04) - n * -0.04, ax, ay, az, WIN_W + 0.3, 0.1, 0.08, M_BIANCO)  # davanzale
            shut = random.random() < P_SHUT
            closed = shut and not lit and random.random() < P_SHUT_CLOSED / P_SHUT
            opened = (not closed) and random.random() < P_OPEN
            if closed:
                # persiane chiuse nell'apertura
                for s in (-1, 1):
                    box(cx + t * s * (WIN_W / 4) + n * -0.05, ax, ay, az, WIN_W / 2 - 0.01, 0.04, H - 0.01, M_PERSIANA)
                stats['persiane'] += 1
            else:
                if shut:
                    # persiane aperte, appoggiate al muro ai lati
                    for s in (-1, 1):
                        box(cx + t * s * (WIN_W / 2 + 0.1 + WIN_W / 4) + n * 0.04, ax, ay, az, WIN_W / 2, 0.035, H, M_PERSIANA)
                    stats['persiane'] += 1
                depth = REVEAL - 0.07
                if opened:
                    # un'anta aperta verso l'interno (girata di 65° sulla cerniera di sinistra), l'altra chiusa
                    hinge = cx - t * (WIN_W / 2) - n * depth
                    import math
                    ang = math.radians(65)
                    rot = Matrix.Rotation(-ang, 3, az)
                    ta = (rot @ t).normalized()
                    na = (rot @ (-n)).normalized()
                    sc = hinge + ta * (WIN_W / 4)
                    _sash(box, sc, ta, na, az, WIN_W / 2, H)
                    _sash(box, cx + t * (WIN_W / 4) - n * depth, ax, ay, az, WIN_W / 2, H)
                    stats['aperte'] += 1
                else:
                    for s in (-1, 1):
                        _sash(box, cx + t * s * (WIN_W / 4) - n * depth, ax, ay, az, WIN_W / 2, H)
            if w['balcony']:
                _balcony(box, P(w['u'], w['zf'] - z0), t, n, az)
                stats['balconi'] += 1
    # la facciata nuova si salda agli spigoli del palazzo (i vertici negli stessi punti)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.0005)
    bm.to_mesh(me)
    bm.free()
    # oggetto dei dettagli
    dme = bpy.data.meshes.get('citta_balconi') or bpy.data.meshes.new('citta_balconi')
    # prima i materiali, poi le facce (svuotare la lista dopo rimette tutte le facce sul primo materiale)
    dme.materials.clear()
    for m in det_mats:
        dme.materials.append(m)
    det.to_mesh(dme)
    det.free()
    ob = bpy.data.objects.get('citta_balconi')
    if ob is None:
        ob = bpy.data.objects.new('citta_balconi', dme)
        src.users_collection[0].objects.link(ob)
    ob.data = dme
    ob.matrix_world = Matrix.Identity(4)
    print(stats, 'palazzi', len(fronts), 'citta_palazzi', len(me.polygons), 'facce; citta_balconi', len(dme.polygons), 'facce')


def _sash(box, c, ax, ay, az, w, h):
    """anta: telaio bianco e vetro"""
    fw = 0.06
    for s in (-1, 1):
        box(c + ax * s * (w / 2 - fw / 2), ax, ay, az, fw, 0.05, h, M_BIANCO)
        box(c + az * s * (h / 2 - fw / 2), ax, ay, az, w - 2 * fw, 0.05, fw, M_BIANCO)
    box(c, ax, ay, az, w - 2 * fw, 0.01, h - 2 * fw, M_VETRO)


def _balcony(box, floor_c, t, n, az):
    """balcone: soletta di 1,1 m e ringhiera a sbarre sui tre lati"""
    D, W2, TH = 1.1, 2.4, 0.15
    ay = n
    c = floor_c + n * (D / 2) - az * (TH / 2)
    box(c, t, ay, az, W2, D, TH, M_SOLETTA)
    top = 1.0
    # corrimano e barra bassa: davanti e ai lati
    for (cc, sx, sy) in ((floor_c + n * (D - 0.03), W2, 0.05), (floor_c + n * (D / 2) - t * (W2 / 2 - 0.03), 0.05, D), (floor_c + n * (D / 2) + t * (W2 / 2 - 0.03), 0.05, D)):
        box(cc + az * top, t, ay, az, sx, sy, 0.05, M_FERRO)
        box(cc + az * 0.1, t, ay, az, sx, sy, 0.03, M_FERRO)
    # sbarre ogni 14 cm
    k = int(W2 / 0.14)
    for i in range(k + 1):
        u = -W2 / 2 + 0.03 + i * (W2 - 0.06) / k
        box(floor_c + n * (D - 0.03) + t * u + az * 0.55, t, ay, az, 0.018, 0.018, 0.9, M_FERRO, caps=False)
    k = int(D / 0.14)
    for s in (-1, 1):
        for i in range(1, k):
            d = i * D / k
            box(floor_c + n * d + t * s * (W2 / 2 - 0.03) + az * 0.55, t, ay, az, 0.018, 0.018, 0.9, M_FERRO, caps=False)


build()
