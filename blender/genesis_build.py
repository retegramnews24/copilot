# Binotto GT, Genesis GMR-001 (hypercar, categoria «Prototipi»). Costruita da noi: linee e quote misurate in genesis_quote.json, curve e
# superfici di genesis_geo.py, maglia di genesis_maglia.py. Si lancia nel Blender aperto: rifa' soltanto la raccolta GENESIS_nostra.
# Muso verso -Y, ruote a terra (z = 0), metri. Si costruisce la meta' a sinistra (x > 0) e si specchia.
import base64
import importlib
import json
import math
import os
import sys
import zlib

import bmesh
import bpy
import numpy as np

QUI = globals().get('CARTELLA') or os.path.dirname(os.path.abspath(__file__))
if QUI not in sys.path:
    sys.path.insert(0, QUI)
for _n in ('genesis_geo', 'genesis_maglia', 'genesis_vetri', 'genesis_ruote', 'genesis_sospensioni', 'genesis_interni', 'toyota_interni', 'toyota_geo', 'valkyrie_interni', 'valkyrie_geo'):
    sys.modules.pop(_n, None)
importlib.invalidate_caches()
from genesis_geo import terna  # noqa: E402
import genesis_interni  # noqa: E402
import genesis_ruote  # noqa: E402
import genesis_sospensioni  # noqa: E402
import genesis_vetri  # noqa: E402
from genesis_maglia import KD, campiona, maglia  # noqa: E402

NOME = 'GENESIS_nostra'
ACCANTO = globals().get('ACCANTO', 0)  # metri di fianco alla guida
raccolta = bpy.data.collections.get(NOME)
if raccolta is None:
    raccolta = bpy.data.collections.new(NOME)
    bpy.context.scene.collection.children.link(raccolta)
for o in list(raccolta.objects):
    me = o.data
    bpy.data.objects.remove(o)
    if me and me.users == 0:
        bpy.data.meshes.remove(me)


def materiale(nome, colore, ruvido=.4, metallo=0, lacca=0, alfa=1, acceso=0):
    m = bpy.data.materials.get(nome) or bpy.data.materials.new(nome)
    if m.node_tree is None:
        m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    for k, v in (('Base Color', (*colore, 1)), ('Roughness', ruvido), ('Metallic', metallo), ('Coat Weight', lacca), ('Alpha', alfa),
                 ('Emission Color', (*colore, 1)), ('Emission Strength', acceso)):
        b.inputs[k].default_value = v
    m.surface_render_method = 'BLENDED' if alfa < 1 else 'DITHERED'
    m.diffuse_color = (*colore, alfa)
    return m


VERNICE = materiale('genesis_arancio', (.95, .16, .002), .28, 0, 1)


def sfumatura(m, tappe, da=-2.5, a=2.5):
    # livrea «Magma»: il colore cambia lungo la macchina; tappe = (y in metri, colore come si legge nelle foto)
    t = m.node_tree
    for n in list(t.nodes):
        if n.name.startswith('magma'):
            t.nodes.remove(n)
    c, s, r, k = (t.nodes.new('ShaderNode' + x) for x in ('TexCoord', 'SeparateXYZ', 'MapRange', 'ValToRGB'))
    for i, n in enumerate((c, s, r, k)):
        n.name = 'magma%d' % i
    r.inputs['From Min'].default_value, r.inputs['From Max'].default_value = da, a
    e = k.color_ramp.elements
    while len(e) > 1:
        e.remove(e[-1])
    for i, (y, rgb) in enumerate(tappe):
        x = (y - da) / (a - da)
        v = e[0] if i == 0 else e.new(x)
        v.position = x
        v.color = (*[(q / 255 / 12.92 if q < 10.3 else ((q / 255 + .055) / 1.055) ** 2.4) for q in rgb], 1)
    t.links.new(c.outputs['Object'], s.inputs[0])
    t.links.new(s.outputs['Y'], r.inputs['Value'])
    t.links.new(r.outputs['Result'], k.inputs[0])
    b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED')
    t.links.new(k.outputs[0], b.inputs['Base Color'])


sfumatura(VERNICE, ((-2.3, (252, 163, 4)), (-1.3, (252, 140, 3)), (-.3, (252, 104, 2)), (.5, (228, 48, 4)), (1.2, (203, 8, 8)),
                    (1.9, (165, 3, 26)), (2.45, (104, 3, 26))))
CARBONIO = materiale('genesis_carbonio', (.012, .013, .015), .42)
NERO = materiale('genesis_nero', (.006, .006, .007), .5)


def apri(G, U):  # dalle quote scritte alle linee e alle superfici
    L = [dict(k=tuple(k), P=np.array(p, float).reshape(-1, 3) / 1e5, ang=a) for k, p, a in G['linee']]
    C = []
    for N, (o0, o1, h), forma, tipo, testo, r in G['carte']:
        d = np.frombuffer(zlib.decompress(base64.b85decode(testo)), tipo).reshape(forma).astype('i8')
        C.append((dict(c=np.cumsum(np.cumsum(d, 1), 0) * U, o=(o0, o1), h=h, r=np.array(r, float).reshape(-1, 3) / 1e4), terna(N)))
    return L, C


def leggi():
    with open(os.path.join(QUI, 'genesis_quote.json'), encoding='utf-8') as f:
        J = json.load(f)
    U = J.pop('unita')
    J.pop('fessure')
    for nome, G in J.items():
        yield nome, *apri(G, U), set(G.get('nere', ()))


def superficie(nome, L, C, mat, nere=(), scala=1, solo=False):
    CA = campiona(L)
    V, F, N, B, k = [], [], [], [], 0
    for i, (S, T) in enumerate(C):
        r = maglia(i, S, T, L, CA)
        if r is not None:
            V.append(r[0])
            F.append(r[1] + k)
            B.append(np.full(len(r[1]), i in nere))
            N.append(r[2])
            k += len(r[0])
    V, F, N, B = np.vstack(V), np.vstack(F), np.vstack(N), np.concatenate(B)
    # saldatura: i punti di bordo sono gli stessi numeri nelle due superfici
    _, capo, a = np.unique((V * 5e4).round().astype('i8'), axis=0, return_index=True, return_inverse=True)
    a = a.ravel()
    W, G = V[capo], a[F]
    vive = (G[:, 0] != G[:, 1]) & (G[:, 1] != G[:, 2]) & (G[:, 0] != G[:, 2])
    F, G, B = F[vive], G[vive], B[vive]
    # fessure rimaste fra due superfici: si chiudono
    liberi = np.zeros((0, 3))
    for q, r in zip(CA, L):
        if r['k'][0] < 0:
            liberi = np.vstack([liberi, (q[1:] + q[:-1]) / 2])
    bm = bmesh.new()
    vb = [bm.verts.new(p) for p in W]
    for f in G:
        try:
            bm.faces.new([vb[i] for i in f])
        except ValueError:
            pass
    bm.verts.index_update()
    bm.faces.ensure_lookup_table()
    prima = len(bm.faces)
    aperti = [e for e in bm.edges if len(e.link_faces) == 1]
    if aperti and len(liberi):
        kd = KD(liberi)
        d = kd.query(np.array([((e.verts[0].co + e.verts[1].co) / 2)[:] for e in aperti]))[0]
        aperti = [e for e, x in zip(aperti, d) if x > .0004]
    bmesh.ops.holes_fill(bm, edges=aperti, sides=40)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
    nuove = [[v.index for v in f.verts] for f in bm.faces if f.index >= prima or f.index < 0]
    restano = sum(1 for e in aperti if e.is_valid and len(e.link_faces) == 1)
    bm.free()
    # direzioni: per ogni angolo si fa la media dei punti uguali che guardano quasi dalla stessa parte
    ordine = np.argsort(a, kind='stable')
    inizio = np.searchsorted(a[ordine], np.arange(len(W) + 1))
    M = N.copy()
    for w in range(len(W)):
        g = ordine[inizio[w]:inizio[w + 1]]
        if len(g) > 1:
            n = N[g]
            s = ((n @ n.T) > .87) @ n
            M[g] = s / np.maximum(np.linalg.norm(s, axis=1), 1e-9)[:, None]
    M[(np.abs(V[:, 0]) < 1e-5) & (np.abs(M[:, 0]) < .3), 0] = 0
    M /= np.maximum(np.linalg.norm(M, axis=1), 1e-9)[:, None]
    q = W[G]
    nf = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0])
    nf /= np.maximum(np.linalg.norm(nf, axis=1), 1e-15)[:, None]
    A = M[F]
    A = np.where(((A * nf[:, None]).sum(2) < .8)[:, :, None], nf[:, None], A)
    if nuove:
        H = np.array(nuove)
        primo = np.zeros(len(W), int)
        primo[a] = np.arange(len(a))
        B = np.concatenate([B, np.zeros(len(H), bool)])
        G, A = np.vstack([G, H]), np.vstack([A, M[primo[H]]])
    if solo:  # solo i numeri: punti, triangoli, direzioni, triangoli segnati
        return W / scala, G, A, B
    n = len(W)
    V2 = np.vstack([W, W * [-1, 1, 1]])
    spec = np.where(np.abs(W[:, 0]) < 1e-6, np.arange(n), np.arange(n) + n)
    F2 = np.vstack([G, spec[G][:, ::-1]])
    A2 = np.vstack([A, (A * [-1, 1, 1])[:, ::-1]])
    me = bpy.data.meshes.new('genesis_' + nome)
    me.from_pydata((V2 / scala).tolist(), [], F2.tolist())
    me.shade_smooth()
    me.normals_split_custom_set(A2.reshape(-1, 3).tolist())
    me.materials.append(mat)
    if B.any():
        me.materials.append(CARBONIO)
        me.polygons.foreach_set('material_index', np.concatenate([B, B]).astype('i4'))
    o = bpy.data.objects.new('genesis_' + nome, me)
    o.location.x = ACCANTO
    raccolta.objects.link(o)
    print(nome, 'triangoli', len(F2), 'fessure chiuse con', len(nuove), 'restano aperti', restano)
    return o


def fessure(largo=.0022, alto=.00025):
    # linee scure fra i pannelli: nastri sottili stesi sulla pelle gia' costruita
    from mathutils.bvhtree import BVHTree
    with open(os.path.join(QUI, 'genesis_quote.json'), encoding='utf-8') as f:
        L = json.load(f)['fessure']
    PV, PF, k = [], [], 0
    for q in ('genesis_pelle', 'genesis_carbonio'):
        me = bpy.data.objects[q].data
        v = np.empty(len(me.vertices) * 3, 'f4')
        me.vertices.foreach_get('co', v)
        PV.append(v.reshape(-1, 3))
        PF += [[i + k for i in f.vertices] for f in me.polygons]
        k += len(me.vertices)
    pelle = BVHTree.FromPolygons(np.vstack(PV).tolist(), PF)
    V, F = [], []
    for p, n in L:
        p, n = np.array(p, float).reshape(-1, 3) / 1e5, np.array(n, float).reshape(-1, 3) / 1e3
        t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
        x = np.linspace(0, t[-1], max(2, math.ceil(t[-1] / .004) + 1))
        p, n = (np.stack([np.interp(x, t, q[:, i]) for i in range(3)], 1) for q in (p, n))
        n /= np.linalg.norm(n, axis=1)[:, None]
        s = np.cross(n, np.gradient(p, axis=0))
        s /= np.maximum(np.linalg.norm(s, axis=1), 1e-9)[:, None]
        R = []
        for w in (-.5, 0, .5):  # i due bordi e il mezzo cadono sulla pelle
            q = p + s * largo * w
            h = np.zeros(len(q))
            for i in range(len(q)):
                c = pelle.ray_cast((q[i] + n[i] * .004).tolist(), (-n[i]).tolist(), .008)
                h[i] = .004 - c[3] if c[0] is not None else np.nan
            if np.isnan(h).all():
                break
            b = ~np.isnan(h)
            R.append(q + n * (np.interp(x, x[b], h[b]) + alto)[:, None])
        if len(R) < 3:
            continue
        for v in (1, -1):
            k, m = len(V), len(p)
            V += (np.vstack(R) * (v, 1, 1)).tolist()
            F += [(k + j * m + i, k + j * m + i + 1, k + j * m + m + i + 1, k + j * m + m + i)[::v] for j in (0, 1) for i in range(m - 1)]
    me = bpy.data.meshes.new('genesis_fessure')
    me.from_pydata(V, [], F)
    me.shade_smooth()
    me.materials.append(NERO)
    o = bpy.data.objects.new('genesis_fessure', me)
    o.location.x = ACCANTO
    raccolta.objects.link(o)


MAT = dict(pelle=VERNICE, carbonio=CARBONIO, nero=NERO)
for _nome, _L, _C, _nere in leggi():
    superficie(_nome, _L, _C, MAT[_nome], _nere)
fessure()
for _m in (genesis_vetri, genesis_ruote, genesis_sospensioni, genesis_interni):
    _m.costruisci(globals())
result = {'pezzi': len(raccolta.objects), 'facce': sum(len(o.data.polygons) for o in raccolta.objects)}
print(result)
