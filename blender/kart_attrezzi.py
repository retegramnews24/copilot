# Gioco dei kart: attrezzi comuni a kart_build.py e kart_piste_build.py (docs/kart.md). Un «Pezzo» raccoglie scatole,
# tubi, torniti e superfici in una sola mesh con più materiali: nel gioco ogni materiale è un disegno.
import math

import bmesh
import bpy
from mathutils import Matrix, Vector


def pulisci():
    # non read_homefile: dopo, il contesto resta senza oggetti
    for raccolta in (bpy.data.objects, bpy.data.meshes, bpy.data.materials, bpy.data.curves, bpy.data.lights,
                     bpy.data.cameras, bpy.data.collections):
        for x in list(raccolta):
            raccolta.remove(x)


def srgb(esa):
    c = [int(esa[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def materiale(nome, colore, ruvido=0.6, metallo=0.0, luce=0.0, vertici=False, alfa=1.0):
    m = bpy.data.materials.get(nome)
    if m:
        return m
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    nodi = m.node_tree
    p = next(n for n in nodi.nodes if n.type == 'BSDF_PRINCIPLED')
    c = srgb(colore)
    p.inputs['Base Color'].default_value = (*c, 1)
    p.inputs['Roughness'].default_value = ruvido
    p.inputs['Metallic'].default_value = metallo
    if luce:
        p.inputs['Emission Color'].default_value = (*c, 1)
        p.inputs['Emission Strength'].default_value = luce
    if alfa < 1:
        p.inputs['Alpha'].default_value = alfa
        m.surface_render_method = 'BLENDED'
    if vertici:  # colore scritto nei vertici (terreno, asfalto): una sfumatura vera senza immagini
        a = nodi.nodes.new('ShaderNodeVertexColor')
        a.layer_name = 'Col'
        nodi.links.new(a.outputs['Color'], p.inputs['Base Color'])
    m.diffuse_color = (*c, alfa)
    return m


class Pezzo:
    def __init__(self):
        self.v, self.f, self.m, self.mat = [], [], [], []

    def _mat(self, m):
        if m not in self.mat:
            self.mat.append(m)
        return self.mat.index(m)

    def aggiungi(self, vertici, facce, mat):
        k, i = len(self.v), self._mat(mat)
        self.v += [Vector(p) for p in vertici]
        self.f += [[k + a for a in f] for f in facce]
        self.m += [i] * len(facce)
        return self

    def scatola(self, centro, misure, mat, rot=None, smusso=0.0):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        bmesh.ops.scale(bm, vec=misure, verts=bm.verts)
        if smusso:
            bmesh.ops.bevel(bm, geom=list(bm.edges), offset=smusso, segments=2, profile=0.5, affect='EDGES',
                            clamp_overlap=True)
        M = Matrix.Translation(centro) @ (rot.to_4x4() if rot else Matrix())
        bm.verts.ensure_lookup_table()
        self.aggiungi([M @ v.co for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], mat)
        bm.free()
        return self

    def tubo(self, punti, raggio, mat, lati=8, chiuso=False, dolce=0):
        P = [Vector(p) for p in punti]
        for _ in range(dolce):  # angoli arrotondati (taglio degli angoli)
            Q = [] if chiuso else [P[0]]
            for i in range(len(P) if chiuso else len(P) - 1):
                a, b = P[i], P[(i + 1) % len(P)]
                Q += [a.lerp(b, 0.25), a.lerp(b, 0.75)]
            if not chiuso:
                Q.append(P[-1])
            P = Q
        n, V, F = len(P), [], []
        t0 = None
        for i, p in enumerate(P):
            a, b = (P[i - 1], P[(i + 1) % n]) if chiuso else (P[max(i - 1, 0)], P[min(i + 1, n - 1)])
            t = (b - a).normalized()
            if t0 is None:
                u = t.orthogonal().normalized()
            else:
                u = t0.rotation_difference(t) @ u
                u = (u - t * u.dot(t)).normalized()
            t0, w = t, t.cross(u)
            for k in range(lati):
                g = 2 * math.pi * k / lati
                V.append(p + (u * math.cos(g) + w * math.sin(g)) * raggio)
        for i in range(n if chiuso else n - 1):
            j = (i + 1) % n
            for k in range(lati):
                q = (k + 1) % lati
                F.append([i * lati + k, i * lati + q, j * lati + q, j * lati + k])
        if not chiuso:
            F += [list(range(lati))[::-1], [(n - 1) * lati + k for k in range(lati)]]
        return self.aggiungi(V, F, mat)

    def tornio(self, profilo, mat, centro=(0, 0, 0), asse='x', lati=20, chiuso=True):
        # profilo: (lungo l'asse, raggio)
        V, F = [], []
        for a, r in profilo:
            for k in range(lati):
                g = 2 * math.pi * k / lati
                c, s = r * math.cos(g), r * math.sin(g)
                V.append(Vector(centro) + Vector({'x': (a, c, s), 'y': (s, a, c), 'z': (c, s, a)}[asse]))
        n = len(profilo)
        for i in range(n - 1):
            for k in range(lati):
                q = (k + 1) % lati
                F.append([i * lati + k, i * lati + q, (i + 1) * lati + q, (i + 1) * lati + k])
        if chiuso:
            if profilo[0][1] > 1e-6:
                F.append(list(range(lati))[::-1])
            if profilo[-1][1] > 1e-6:
                F.append([(n - 1) * lati + k for k in range(lati)])
        return self.aggiungi(V, F, mat)

    def pelle(self, sezioni, mat, tappi=True):
        # superficie tesa tra sezioni chiuse con lo stesso numero di punti
        n, m = len(sezioni), len(sezioni[0])
        V = [p for s in sezioni for p in s]
        F = [[i * m + k, i * m + (k + 1) % m, (i + 1) * m + (k + 1) % m, (i + 1) * m + k]
             for i in range(n - 1) for k in range(m)]
        if tappi:
            F += [list(range(m))[::-1], [(n - 1) * m + k for k in range(m)]]
        return self.aggiungi(V, F, mat)

    def sfera(self, centro, raggi, mat, passi=1):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=passi, radius=1)
        V = [Vector(centro) + Vector([v.co[i] * raggi[i] for i in range(3)]) for v in bm.verts]
        self.aggiungi(V, [[v.index for v in f.verts] for f in bm.faces], mat)
        bm.free()
        return self

    def mesh(self, nome, origine=(0, 0, 0), liscio=35, colori=None):
        me = bpy.data.meshes.new(nome)
        o = Vector(origine)
        me.from_pydata([p - o for p in self.v], [], self.f)
        for m in self.mat:
            me.materials.append(m)
        me.polygons.foreach_set('material_index', self.m)
        if colori:  # uno per vertice
            a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
            a.data.foreach_set('color', [x for c in colori for x in (*c, 1)])
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.dissolve_degenerate(bm, dist=1e-6, edges=bm.edges)
        if not colori:  # le superfici aperte colorate hanno già il verso giusto
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
        me.polygons.foreach_set('use_smooth', [bool(liscio)] * len(me.polygons))
        if liscio:
            me.set_sharp_from_angle(angle=math.radians(liscio))
        me.validate()
        return me

    def oggetto(self, nome, raccolta, origine=(0, 0, 0), genitore=None, liscio=35, colori=None):
        o = bpy.data.objects.new(nome, self.mesh(nome, origine, liscio, colori))
        raccolta.objects.link(o)
        o.location = origine
        if genitore:
            o.parent = genitore
            o.location = Vector(origine) - genitore.matrix_world.translation
        return o


def raccolta(nome, madre=None):
    c = bpy.data.collections.new(nome)
    (madre or bpy.context.scene.collection).children.link(c)
    return c


def scritta(nome, testo, mat, racc, luogo, rot, alto=0.5, largo=None, genitore=None, spessore=0.0):
    # testo diventato mesh: nel gioco non servono caratteri
    cu = bpy.data.curves.new(nome, 'FONT')
    cu.body, cu.align_x, cu.align_y, cu.size, cu.extrude = testo, 'CENTER', 'CENTER', 1.0, spessore
    cu.resolution_u = 2
    tmp = bpy.data.objects.new(nome + '_t', cu)
    bpy.context.scene.collection.objects.link(tmp)
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(tmp)
    bpy.data.curves.remove(cu)
    xs, ys = [v.co.x for v in me.vertices], [v.co.y for v in me.vertices]
    k = alto / (max(ys) - min(ys))
    if largo:
        k = min(k, largo / (max(xs) - min(xs)))
    me.transform(Matrix.Diagonal((k, k, 1, 1)) @ Matrix.Translation((-(max(xs) + min(xs)) / 2,
                                                                       -(max(ys) + min(ys)) / 2, 0)))
    me.materials.clear()
    me.materials.append(mat)
    me.name = nome
    o = bpy.data.objects.new(nome, me)
    racc.objects.link(o)
    o.location, o.rotation_euler = luogo, rot
    if genitore:
        o.parent = genitore
    return o


def luce_e_camera(da, verso, lente=40, sole='#fff1dc', forza=3.5, cielo='#9cc7ea', cielo_forza=0.9, pavimento=None,
                  inclina=(48, 0, 35)):
    # sole, cielo e inquadratura per guardare il lavoro in Blender (non si esportano)
    sc = bpy.context.scene
    r = raccolta('Vista')
    l = bpy.data.lights.new('sole', 'SUN')
    l.energy, l.color, l.angle = forza, srgb(sole), math.radians(1.5)
    o = bpy.data.objects.new('sole', l)
    o.rotation_euler = [math.radians(a) for a in inclina]
    r.objects.link(o)
    w = bpy.data.worlds.new('cielo')
    w.use_nodes = True
    f = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    f.inputs['Color'].default_value = (*srgb(cielo), 1)
    f.inputs['Strength'].default_value = cielo_forza
    sc.world = w
    c = bpy.data.cameras.new('inquadratura')
    c.lens, c.clip_end = lente, 2000
    k = bpy.data.objects.new('inquadratura', c)
    k.location = da
    k.rotation_euler = (Vector(verso) - Vector(da)).to_track_quat('-Z', 'Y').to_euler()
    r.objects.link(k)
    sc.camera = k
    if pavimento:
        p = Pezzo().aggiungi([(-6, -6, 0), (6, -6, 0), (6, 6, 0), (-6, 6, 0)], [[0, 1, 2, 3]],
                             materiale('pavimento', pavimento, 0.9))
        p.oggetto('pavimento', r)
    sc.view_settings.view_transform = 'Standard'
