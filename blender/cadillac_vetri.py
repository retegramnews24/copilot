# Binotto GT, Cadillac V-Series.R: vetri, luci, griglie, scarichi, specchi, tergicristallo, antenne e viti. Lo usa cadillac_build.py.
# Le forme misurate sono in cadillac_vetri.json (i pezzi piccoli sono misurati ingranditi, «scala»); le luci dietro del 2026,
# il bocchettone, il tappo e le viti si fanno qui.
import json
import math
import os

import numpy as np

import cadillac_nuovi as N

LATO = dict(vetroS=1, vetroD=-1, bordoS=1, bordoD=-1, ferriS=1, ferriD=-1)  # pezzi di un lato solo


def materiali(M):
    m = M['materiale']
    vetro, bordo = m('cadillac_vetro', (.02, .03, .035), .03, alfa=.42), m('cadillac_bordo_vetro', (.008, .008, .009), .25)
    ferro, griglia = m('cadillac_ferro', (.16, .165, .17), .35, 1), m('cadillac_griglia', (.03, .03, .032), .6)
    R = dict(vetro=vetro, vetroS=vetro, vetroD=vetro, bordo=bordo, bordoS=bordo, bordoD=bordo, ferri=ferro, ferriS=M['NERO'], ferriD=ferro, griglie=griglia,
             lenti=m('cadillac_lente', (.75, .82, .88), .02, alfa=.14), faro=m('cadillac_faro', (.05, .052, .056), .3, .3), coppe=m('cadillac_coppa', (.72, .74, .77), .12, 1),
             led=m('cadillac_led', (.92, .96, 1), .15, acceso=2.2), lama=m('cadillac_lama', (.95, .97, 1), .3, acceso=1.2),
             specchio=m('cadillac_specchio', (.75, .78, .8), .03, 1), pannello=m('cadillac_pannello', (.8, .8, .78), .3), scarico=m('cadillac_scarico', (.13, .115, .10), .38, 1),
             vassoio=M['CARBONIO'], tergi=M['NERO'], gancio=m('cadillac_rosso', (.62, .012, .012), .4))
    m('cadillac_retro', (.75, .004, .003), .25, acceso=1.2)
    m('cadillac_anello', (.62, .5, .33), .25, 1)
    R['rete'] = m('cadillac_rete', (.03, .03, .032), .6)
    for q, piano in ((griglia, (1, 1, 0)), (R['rete'], (0, 1, 1))):  # rete: fili sottili sul fondo nero, visti dall'alto o di fianco
        t = q.node_tree
        for n in list(t.nodes):
            if n.name.startswith('rete'):
                t.nodes.remove(n)
        c, k, v, r = (t.nodes.new('ShaderNode' + x) for x in ('TexCoord', 'Mapping', 'TexVoronoi', 'ValToRGB'))
        c.name, k.name, v.name, r.name = 'rete1', 'rete2', 'rete3', 'rete4'
        k.inputs['Scale'].default_value = piano
        v.feature = 'DISTANCE_TO_EDGE'
        v.inputs['Scale'].default_value = 190
        v.inputs['Randomness'].default_value = 0
        r.color_ramp.elements[0].position, r.color_ramp.elements[0].color = .10, (.10, .10, .105, 1)
        r.color_ramp.elements[1].position, r.color_ramp.elements[1].color = .16, (.002, .002, .002, 1)
        t.links.new(c.outputs['Object'], k.inputs[0])
        t.links.new(k.outputs[0], v.inputs['Vector'])
        t.links.new(v.outputs['Distance'], r.inputs[0])
        t.links.new(r.outputs[0], next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'])
    return R


def sezioni(L, chiuso=True):  # unisce anelli con lo stesso numero di punti
    n = len(L[0])
    F = [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(len(L) - 1) for i in range(n)]
    return np.vstack(L), F + ([list(range(n))[::-1], [(len(L) - 1) * n + i for i in range(n)]] if chiuso else [])


def scatola(a, b, x0, x1, fuori, dentro=0):  # listello lungo il bordo dietro di una paratia: a e b sono (y, z)
    L = []
    for (y, z), (p, q) in ((a, x0), (b, x1)):
        L.append(np.array([(p, y - dentro, z), (q, y - dentro, z), (q - .0008, y + fuori, z), (p + .0008, y + fuori, z)]))
    return sezioni(L)


def costruisci(M):
    from mathutils.bvhtree import BVHTree
    bpy, mat = M['bpy'], materiali(M)
    with open(os.path.join(M['QUI'], 'cadillac_vetri.json'), encoding='utf-8') as f:
        J = json.load(f)
    for nome, G in J['pezzi'].items():
        L, C = M['apri'](G, J['unita'])
        M['superficie'](nome, L, C, mat[nome], (), G['scala'], lato=LATO.get(nome, 0))
    M['raccolta'].objects['cadillac_rete'].data.materials[0] = mat['rete']
    me = bpy.data.objects['cadillac_pelle'].data
    pelle = BVHTree.FromPolygons([v.co[:] for v in me.vertices], [f.vertices[:] for f in me.polygons])
    pezzi = {}

    def metti(nome, V, F, lati=(1, -1)):
        V = np.asarray(V, float)
        for s in lati:
            v, f = pezzi.setdefault(nome, ([], []))
            k = sum(len(x) for x in v)
            v.append(V * [s, 1, 1])
            f += [[i + k for i in q[::s]] for q in F]

    # luci dietro del 2026: fila di puntini sul bordo alto delle paratie, striscia liscia su quello basso
    (ya, za), (yb, zb) = (2.5306, 1.1115), (2.5342, .845)
    metti('cadillac_nero', *scatola((ya, za), (yb, zb), (.8930, .9040), (.8930, .9040), .0045, .002))
    for i in range(25):
        z = za - .0065 - i * .01055
        y = ya + (yb - ya) * (za - z) / (za - zb) + .0044
        metti('cadillac_retro', *scatola((y, z + .0036), (y, z - .0036), (.8945, .9025), (.8945, .9025), .0016, .001))
    x = [.9045 - .055 * (.765 - z) for z in (.742, .418)]
    metti('cadillac_retro', *scatola((2.4318, .742), (2.4318, .418), (x[0] - .0105, x[0] - .0005), (x[1] - .0105, x[1] - .0005), .0048, .001))

    def piano(c):  # centro sulla pelle, direzione verso fuori e due assi; si legge a sinistra, dove non c'e' il foro
        v = np.array([1 if c[0] > 0 else -1, 1, 1])
        p, n, _, _ = pelle.find_nearest((c * v).tolist())
        p, n = np.array(p) * v, np.array(n) * v
        n = n * np.sign(n @ np.array([c[0], 0, .3 * abs(c[0])]))
        n /= np.linalg.norm(n)
        a = np.cross(n, (0, 0, 1))
        a /= np.linalg.norm(a)
        return np.array(p), n, a, np.cross(n, a)

    def giro(c, P, lati=72, orlo=None):  # anelli (raggio, altezza) attorno al centro; con «orlo» il primo anello segue il bordo del foro
        p, n, a, b = piano(c)
        w = np.arange(lati) * 2 * math.pi / lati
        L = [p + n * h + r * (np.outer(np.cos(w), a) + np.outer(np.sin(w), b)) for r, h in P]
        if orlo:
            for i, q in enumerate(L[0]):
                u = (q - p) * 1.02 + p
                h = pelle.ray_cast((u + n * .05).tolist(), (-n).tolist(), .1)
                if h[0] is not None:
                    L[0][i] = q + n * ((np.array(h[0]) - q) @ n - .0006)
        return sezioni(L, False)

    # bocchettone del carburante, solo a destra: incavo scuro, anello chiaro, tappo
    c, r = N.BOCCA
    metti('cadillac_nero', *giro(c, [(r + .0015, 0), (r - .003, -.012), (r - .008, -.018), (.030, -.018)], orlo=1), lati=(1,))
    metti('cadillac_anello', *giro(c, [(.0585, -.018), (.0585, -.004), (.0565, -.0015), (.0475, -.0015), (.0455, -.004), (.0455, -.011)]), lati=(1,))
    metti('cadillac_ferro', *giro(c, [(.0455, -.010), (.036, -.008), (.034, -.005), (.012, -.005), (.010, -.0025), (.0001, -.0025)]), lati=(1,))
    # tappo piccolo in basso, sui due lati
    c, r = N.TAPPO
    metti('cadillac_nero', *giro(c, [(r, -.003), (r, .0025), (r - .002, .004), (r - .006, .004), (r - .008, .001), (.0001, .001)], 40))
    # cerchio a sinistra: una fessura tonda
    c, r = N.CERCHIO
    p, n, a, b = piano(c)
    L = [[], []]
    for w in np.arange(96) * 2 * math.pi / 96:
        for k, q in enumerate((r + .0008, r - .0008)):
            u = p + q * (a * math.cos(w) + b * math.sin(w))
            h = pelle.ray_cast((u + n * .03).tolist(), (-n).tolist(), .06)
            L[k].append(np.array(h[0] or pelle.find_nearest(u.tolist())[0]) + n * .00025)
    metti('cadillac_nero', *sezioni([np.array(q) for q in L], False), lati=(1,))

    for x, y, z, a, e, c, r in J['viti']:  # teste tonde con l'incavo
        n = np.array((a, e, c)) / math.sqrt(a * a + e * e + c * c)
        t = np.cross(n, (0, 1, 0) if abs(n[1]) < .9 else (1, 0, 0))
        t /= np.linalg.norm(t)
        g = np.cross(n, t)
        L = [np.array((x, y, z)) + n * h + k * r * np.array([t * math.cos(w) + g * math.sin(w) for w in np.arange(12) * math.pi / 6]) for h, k in ((-.002, 1), (.0005, 1), (.0010, .8), (.0010, .45), (.0002, .4))]
        metti('cadillac_ferro', *sezioni(L))
    for nome, (V, F) in pezzi.items():
        me = bpy.data.meshes.new(nome + '_aggiunte')
        me.from_pydata(np.vstack(V).tolist(), [], F)
        bm = M['bmesh'].new()
        bm.from_mesh(me)
        if nome != 'cadillac_nero':
            M['bmesh'].ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
        me.shade_smooth()
        me.set_sharp_from_angle(angle=.7)
        me.materials.append(bpy.data.materials[nome])
        o = bpy.data.objects.new(nome + '_aggiunte', me)
        o.location.x = M['ACCANTO']
        M['raccolta'].objects.link(o)
