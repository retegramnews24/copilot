# Ruota panoramica: rifà vetro, scafo, pavimento, anelli, trave e LED delle 16 cabine con una forma sola e regolare
# (richiesta del proprietario, 29 novembre: «regolarizza tutta la cabina», «lo spazio del vetro d'entrata ha una forma
# irregolare»). Sedili, cuscini e gambe cromate restano.
# Forma (coordinate della cabina, y lungo la cabina): capsula a sezione ellittica (a 1,45 di lato, b 1,6 in alto,
# centro a z -0,15), parte dritta per |y| < 1,1 e cupole ellissoidali fino a |y| 2,45. Il pavimento è il piano z -0,95:
# sopra è vetro, sotto è acciaio (scafo). La porta è l'apertura ovale in punta a -y, dove la sezione si stringe fino a
# toccare il pavimento: larga 1,45 m e alta 1,6 m, con il bordo liscio. Il bordo del vetro coincide col pavimento.
import bpy
import bmesh
import math
from mathutils import Vector

A, B, ZC = 1.45, 1.6, -0.15
YC, CD = 1.1, 1.35  # mezza lunghezza della parte dritta e profondità delle cupole
ZF = -0.95  # pavimento
NPHI = 40  # suddivisioni attorno
SPOR = (ZC - ZF) / B  # scala della sezione dove tocca il pavimento (0,5)
YE = 1.95  # a -y la cabina finisce qui con una parete piatta: l'ingresso è in questa parete


def stazioni():
    # anelli lungo la cabina: (y, scala della sezione); da -y (porta) a +y (punta chiusa)
    # tutte e due le cupole chiuse (la porta si ritaglia dopo); c'è sempre l'anello dove la sezione tocca il pavimento
    st = []
    tp = math.acos(SPOR)  # angolo della cupola dove la sezione tocca il pavimento
    ang = sorted(set([round((math.pi / 2) * k / 15, 6) for k in range(15)] + [round(tp, 6)]))
    # a -y la cupola si ferma a y = -YE con una parete piatta (vetro con l'ingresso sopra il pavimento, acciaio sotto)
    te = math.asin((YE - YC) / CD)
    for k in range(6, 0, -1):
        t = te * k / 6
        st.append((-(YC + CD * math.sin(t)), math.cos(t)))
    for k in range(0, 13):  # parte dritta
        st.append((-YC + 2 * YC * k / 12, 1.0))
    for k in range(1, 7):  # cupola a +y, anche lei fino alla parete piatta a +YE
        t = te * k / 6
        st.append((YC + CD * math.sin(t), math.cos(t)))
    return st


def sezione(s, phi):
    return Vector((s * A * math.cos(phi), 0, ZC + s * B * math.sin(phi)))


def fasce(s):
    # angoli dove la sezione incontra il pavimento (vetro sopra tra phi0 e pi-phi0, acciaio sotto)
    if s * B <= (ZC - ZF) + 1e-9:
        return None
    return math.asin((ZF - ZC) / (s * B))


def costruisci(bm, mats):
    st = stazioni()
    glass, steel, led = mats['vetro_cabina'], mats['acciaio_bianco'], mats['led_cabina']
    # anelli di vertici: vetro (sopra il pavimento) e acciaio (sotto), con il bordo comune sul pavimento
    rg, rs = [], []
    for y, s in st:
        p0 = fasce(s)
        if p0 is None:  # tutta la sezione sopra il pavimento (punta chiusa)
            ring = [sezione(s, -math.pi / 2 + 2 * math.pi * k / NPHI) for k in range(NPHI + 1)]
            ring[-1] = ring[0].copy()
            sring = None
        else:
            ring = [sezione(s, p0 + (math.pi - 2 * p0) * k / NPHI) for k in range(NPHI + 1)]
            # sotto il pavimento: il bordo, poi la striscia LED alta 4 cm parallela al pavimento, poi lo scafo
            q = (ZF - 0.04 - ZC) / (s * B)
            if q > -1:
                fb, fb2 = math.pi - math.asin(q), 2 * math.pi + math.asin(q)
            else:
                fb, fb2 = 1.5 * math.pi - 1e-3, 1.5 * math.pi + 1e-3
            m = NPHI // 2 - 2
            ang = [math.pi - p0, fb] + [fb + (fb2 - fb) * k / m for k in range(1, m)] + [fb2, 2 * math.pi + p0]
            sring = [sezione(s, a) for a in ang]
        for v in ring:
            v.y = y
        if sring:
            for v in sring:
                v.y = y
        rg.append([bm.verts.new(v) for v in ring])
        rs.append([bm.verts.new(v) for v in sring] if sring else None)
    # vetro
    for i in range(len(rg) - 1):
        a, b = rg[i], rg[i + 1]
        for k in range(NPHI):
            f = bm.faces.new([a[k], a[k + 1], b[k + 1], b[k]])
            f.material_index = glass
            f.smooth = True
    # punte chiuse: ventagli
    # parete piatta a -y: vetro sopra il pavimento con l'ingresso (forma di porta: dritta sui lati, arco in cima),
    # acciaio sotto il pavimento; riempite con triangoli regolari (Delaunay vincolata)
    from mathutils.geometry import delaunay_2d_cdt
    ye = st[0][0]
    ring = rg[0]
    door = [(x, z) for x, z in reversed(contorno_porta(24))]
    door[0] = (-PW, ZF)
    door[-1] = (PW, ZF)
    dv = [bm.verts.new((x, ye, z)) for x, z in door]
    poly = ring + dv
    co = [(v.co.x, v.co.z) for v in poly]
    n = len(co)
    vo, eo, fo, oo, _, _ = delaunay_2d_cdt(co, [(k, (k + 1) % n) for k in range(n)], [list(range(n))], 1, 1e-6)
    extra = {}
    for f2 in fo:
        vv = []
        for i in f2:
            if i < n:
                vv.append(poly[i])
            else:
                if i not in extra:
                    extra[i] = bm.verts.new((vo[i][0], ye, vo[i][1]))
                vv.append(extra[i])
        try:
            fc = bm.faces.new(vv)
            fc.material_index = glass
        except ValueError:
            pass
    sr = rs[0]
    co = [(v.co.x, v.co.z) for v in sr]
    n = len(co)
    vo, eo, fo, oo, _, _ = delaunay_2d_cdt(co, [(k, (k + 1) % n) for k in range(n)], [list(range(n))], 1, 1e-6)
    for f2 in fo:
        if max(f2) >= n:
            continue
        try:
            fc = bm.faces.new([sr[i] for i in f2])
            fc.material_index = steel
        except ValueError:
            pass
    # parete piatta a +y: tutta vetro sopra il pavimento, acciaio sotto
    for poly, mat in ((rg[-1], glass), (rs[-1], steel)):
        co = [(v.co.x, v.co.z) for v in poly]
        n = len(co)
        vo, eo, fo, oo, _, _ = delaunay_2d_cdt(co, [(k, (k + 1) % n) for k in range(n)], [list(range(n))], 1, 1e-6)
        for f2 in fo:
            if max(f2) >= n:
                continue
            try:
                fc = bm.faces.new([poly[i] for i in f2])
                fc.material_index = mat
            except ValueError:
                pass
    # scafo d'acciaio sotto il pavimento (dove la sezione scende sotto il pavimento); la prima fila è il LED
    for i in range(len(rs) - 1):
        a, b = rs[i], rs[i + 1]
        if not a or not b:
            continue
        n = len(a) - 1
        for k in range(n):
            f = bm.faces.new([a[k], a[k + 1], b[k + 1], b[k]])
            f.material_index = led if k in (0, n - 1) else steel
            f.smooth = True
    # pavimento: il contorno è il bordo del vetro sul pavimento (lato destro avanti, lato sinistro indietro)
    dx = [r[0] for r, s in zip(rg, st) if fasce(s[1]) is not None]
    sx = [r[-1] for r, s in zip(rg, st) if fasce(s[1]) is not None]
    out = [Vector((v.co.x, v.co.y)) for v in dx] + [Vector((v.co.x, v.co.y)) for v in reversed(sx)]
    # pavimento in quadri: tra lato destro e lato sinistro, stazione per stazione
    pd = [bm.verts.new((p.x, p.y, ZF)) for p in out[: len(dx)]]
    ps = [bm.verts.new((p.x, p.y, ZF)) for p in out[len(dx):][::-1]]
    for i in range(len(pd) - 1):
        q = [pd[i], pd[i + 1], ps[i + 1], ps[i]]
        try:
            f = bm.faces.new(q)
        except ValueError:
            continue
        f.material_index = steel
    # anelli d'acciaio attorno alla capsula a y = ±1,6, che seguono la sezione
    for yr in (-1.6, 1.6):
        t = math.asin((abs(yr) - YC) / CD)
        s = math.cos(t)
        inner = [sezione(s * 1.02, 2 * math.pi * k / 48) for k in range(48)]
        outer = [sezione(s * 1.075, 2 * math.pi * k / 48) for k in range(48)]
        rings = []
        for dy in (-0.08, 0.08):
            rings.append([bm.verts.new((v.x, yr + dy, v.z)) for v in inner])
            rings.append([bm.verts.new((v.x, yr + dy, v.z)) for v in outer])
        i0, o0, i1, o1 = rings
        for k in range(48):
            j = (k + 1) % 48
            for q in ([o0[k], o0[j], o1[j], o1[k]], [i0[j], i0[k], i1[k], i1[j]], [i0[k], i0[j], o0[j], o0[k]], [o1[k], o1[j], i1[j], i1[k]]):
                f = bm.faces.new(q)
                f.material_index = steel
                f.smooth = True
    # trave in cima tra i due anelli (dove si attacca al perno)
    zt = ZC + B * 1.075
    w = 0.12
    box = [bm.verts.new((x, y, z)) for z in (zt - 0.04, zt + 0.1) for y in (-1.68, 1.68) for x in (-w, w)]
    for q in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
        f = bm.faces.new([box[i] for i in q])
        f.material_index = steel
    return out


PW, PTOP = 0.45, 0.85  # ingresso: mezza larghezza e altezza della cima (z), arco in alto di raggio PW (solo un'apertura nel vetro, senza anta: scelta del proprietario)


def contorno_porta(n=28):
    # dal pavimento su per il lato destro, l'arco in cima, giù per il lato sinistro (x, z)
    zc = PTOP - PW
    pts = [(PW, ZF + 0.005), (PW, zc)]
    for k in range(1, n):
        a = math.pi * k / n
        pts.append((PW * math.cos(a), zc + PW * math.sin(a)))
    pts += [(-PW, zc), (-PW, ZF + 0.005)]
    return pts


def y_cupola(x, z):
    # la cupola a -y: dove sta il vetro per quel punto (x, z)
    q = 1 - (x / A) ** 2 - ((z - ZC) / B) ** 2
    return -(YC + CD * math.sqrt(max(0.0, q)))


def taglia_porta(o):
    # un prisma con la forma della porta, lungo la cabina, toglie il vetro della punta (taglio esatto)
    me = bpy.data.meshes.new('tmp_porta')
    bm = bmesh.new()
    prof = contorno_porta()
    a = [bm.verts.new((x, -3.2, z)) for x, z in prof]
    b = [bm.verts.new((x, -1.8, z)) for x, z in prof]
    n = len(prof)
    for k in range(n):
        j = (k + 1) % n
        bm.faces.new([a[k], a[j], b[j], b[k]])
    bm.faces.new(a[::-1])
    bm.faces.new(b)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    cut = bpy.data.objects.new('tmp_porta', me)
    bpy.context.scene.collection.objects.link(cut)
    cut.matrix_world = o.matrix_world
    m = o.modifiers.new('porta', 'BOOLEAN')
    m.operation = 'DIFFERENCE'
    m.solver = 'EXACT'
    m.object = cut
    nm = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    o.modifiers.remove(m)
    old = o.data
    o.data = nm
    nm.name = old.name
    bpy.data.meshes.remove(old)
    bpy.data.objects.remove(cut)
    bpy.data.meshes.remove(me)
    # la capsula è chiusa: il taglio lascia dentro le pareti del «tunnel» della porta. Via tutto ciò che sta dentro
    # la capsula (non sulla sua superficie) oltre l'anello, sopra il pavimento: resta solo l'apertura nel vetro
    bm = bmesh.new()
    bm.from_mesh(o.data)

    def dentro(p):
        e = (p.x / A) ** 2 + ((p.z - ZC) / B) ** 2
        if abs(p.y) > YC:
            e += ((abs(p.y) - YC) / CD) ** 2
        return e

    def grad(p):
        g = Vector((p.x / A ** 2, 0, (p.z - ZC) / B ** 2))
        if abs(p.y) > YC:
            g.y = (abs(p.y) - YC) / CD ** 2 * (1 if p.y > 0 else -1)
        return g.normalized()

    bm.normal_update()
    pareti = []
    for f in bm.faces:
        c = f.calc_center_median()
        if c.y > -1.75 or c.z <= ZF + 0.004:
            continue
        # nella punta sopra il pavimento c'è solo vetro: qualunque altra faccia è un resto del taglio
        nome = o.data.materials[f.material_index].name if o.data.materials[f.material_index] else ''
        if nome != 'vetro_cabina' or all(dentro(v.co) < 0.97 for v in f.verts) or abs(f.normal.dot(grad(c))) < 0.5:
            pareti.append(f)
    bmesh.ops.delete(bm, geom=pareti, context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bm.to_mesh(o.data)
    bm.free()
    # il ritaglio può lasciare uno slot di materiale vuoto: via
    for i in reversed(range(len(o.data.materials))):
        if o.data.materials[i] is None:
            o.data.materials.pop(index=i)


def rifai_cabine():
    for n in range(1, 17):
        o = bpy.data.objects['cabina_%02d' % n]
        me = o.data
        for i in reversed(range(len(me.materials))):
            if me.materials[i] is None:
                me.materials.pop(index=i)
        mats = {m.name: i for i, m in enumerate(me.materials)}
        bm = bmesh.new()
        bm.from_mesh(me)
        nomi = [m.name if m else '' for m in me.materials]
        via = [f for f in bm.faces if nomi[f.material_index] in ('vetro_cabina', 'acciaio_bianco', 'led_cabina')]
        bmesh.ops.delete(bm, geom=via, context='FACES')
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
        costruisci(bm, mats)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005)
        bm.normal_update()
        # normali: capsula verso fuori (lontano dall'asse), pavimento verso l'alto, anelli e trave chiusi verso fuori
        nuove = [f for f in bm.faces if me.materials[f.material_index].name in ('vetro_cabina', 'acciaio_bianco', 'led_cabina')]
        chiusi = []
        for f in nuove:
            c = f.calc_center_median()
            if abs(c.z - (ZF)) < 1e-4 and f.normal.z != 0 and abs(f.normal.z) > 0.99:
                if f.normal.z < 0:
                    f.normal_flip()
            elif abs(abs(c.y) - 1.6) < 0.1 or c.z > ZC + B:
                chiusi.append(f)
            else:
                d = Vector((c.x, 0, c.z - ZC))
                if abs(c.y) > YC:
                    d.y = c.y - (YC if c.y > 0 else -YC)
                if f.normal.dot(d) < 0:
                    f.normal_flip()
        if chiusi:
            bmesh.ops.recalc_face_normals(bm, faces=chiusi)
        bm.to_mesh(me)
        bm.free()
    print('cabine rifatte')


rifai_cabine()
