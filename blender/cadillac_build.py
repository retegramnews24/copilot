# Binotto GT, Cadillac V-Series.R 2026 (hypercar, categoria «Prototipi»). Costruita da noi: linee e quote misurate in cadillac_quote.json, curve e
# superfici di cadillac_geo.py, maglia di cadillac_maglia.py, pezzi del 2026 in cadillac_nuovi.py, vetri e luci in cadillac_vetri.py. Si lancia nel Blender aperto: rifa' soltanto la raccolta CADILLAC_nostra.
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
for _n in ('cadillac_geo', 'cadillac_maglia', 'cadillac_nuovi', 'cadillac_vetri', 'cadillac_ruote', 'cadillac_sospensioni', 'valkyrie_geo', 'valkyrie_interni', 'cadillac_interni'):
    sys.modules.pop(_n, None)
importlib.invalidate_caches()
from cadillac_geo import terna  # noqa: E402
import cadillac_nuovi  # noqa: E402
import cadillac_ruote  # noqa: E402
import cadillac_interni  # noqa: E402
import cadillac_sospensioni  # noqa: E402
import cadillac_vetri  # noqa: E402
from cadillac_maglia import KD, campiona, maglia  # noqa: E402

NOME = 'CADILLAC_nostra'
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


VERNICE = materiale('cadillac_oro', (.56, .44, .29), .34, .35, 1)  # oro chiaro delle foto 2026
CARBONIO = materiale('cadillac_carbonio', (.012, .013, .015), .42)
NERO = materiale('cadillac_nero', (.006, .006, .007), .5)


def apri(G, U):  # dalle quote scritte alle linee e alle superfici
    L = [dict(k=tuple(k), P=np.array(p, float).reshape(-1, 3) / 1e5, ang=a) for k, p, a in G['linee']]
    C = []
    for N, (o0, o1, h), forma, tipo, testo, r in G['carte']:
        d = np.frombuffer(zlib.decompress(base64.b85decode(testo)), tipo).reshape(forma).astype('i8')
        C.append((dict(c=np.cumsum(np.cumsum(d, 1), 0) * U, o=(o0, o1), h=h, r=np.array(r, float).reshape(-1, 3) / 1e4), terna(N)))
    return L, C


def leggi():
    with open(os.path.join(QUI, 'cadillac_quote.json'), encoding='utf-8') as f:
        J = json.load(f)
    U = J.pop('unita')
    J.pop('fessure')
    for nome, G in J.items():
        yield nome, *apri(G, U), set(G.get('nere', ()))


def fora(V, F, A, poli):  # fori che ci sono solo sul lato destro: taglia le facce lungo il contorno (y, z) e toglie quelle dentro
    V, n = [np.array(p) for p in V], len(poli)
    lo, hi = poli.min(0) - .02, poli.max(0) + .02
    P = np.array(V)[F]
    vive = (P[:, :, 0].max(1) < -.25) & (P[:, :, 1:].max(1) > lo).all(1) & (P[:, :, 1:].min(1) < hi).all(1)
    fuori, dentro = [(f, a) for f, a in zip(F[~vive].tolist(), A[~vive])], [(f, a) for f, a in zip(F[vive].tolist(), A[vive])]
    for i in range(n):
        a, d = poli[i], poli[(i + 1) % n] - poli[i]
        m, nuovi, resta = np.array([-d[1], d[0]]) / np.linalg.norm(d), {}, []
        for f, g in dentro:
            q = np.array([V[k][1:] for k in f]) - a
            s, t = q @ m, q @ d / (d @ d)
            s[np.abs(s) < 1e-6] = 0
            if s.min() >= 0 or s.max() <= 0 or t.max() < -.02 or t.min() > 1.02:
                resta.append((f, g))
                continue
            B = []
            for j in range(3):
                k = (j + 1) % 3
                B.append((f[j], g[j], s[j]))
                if s[j] * s[k] < 0:
                    c, w = (min(f[j], f[k]), max(f[j], f[k])), s[j] / (s[j] - s[k])
                    if c not in nuovi:
                        nuovi[c] = len(V)
                        V.append(V[f[j]] + (V[f[k]] - V[f[j]]) * w)
                    B.append((nuovi[c], g[j] + (g[k] - g[j]) * w, 0))
            for v in (1, -1):
                R = [b for b in B if b[2] * v >= 0]
                resta += [((R[0][0], R[j][0], R[j + 1][0]), np.array([R[0][1], R[j][1], R[j + 1][1]])) for j in range(1, len(R) - 1)]
        dentro = resta
    q = np.roll(poli, -1, 0)
    for f, g in dentro:
        y, z = np.mean([V[k][1:] for k in f], 0)
        k = (poli[:, 1] > z) != (q[:, 1] > z)
        if (poli[k, 0] + (z - poli[k, 1]) / (q[k, 1] - poli[k, 1]) * (q[k, 0] - poli[k, 0]) > y).sum() % 2 == 0:
            fuori.append((f, g))
    return np.array(V), np.array([f for f, _ in fuori]), np.array([g for _, g in fuori])


def tondo(V, F, A, c, r):  # cerchio steso sulla pelle, visto di fianco
    c = np.array(c)
    i = np.linalg.norm(V[F].mean(1) - c, axis=1).argmin()
    n = A[i].mean(0) / np.linalg.norm(A[i].mean(0))
    a = np.cross(n, (0, 0, 1))
    a /= np.linalg.norm(a)
    w = np.arange(72)[:, None] * math.pi / 36
    return (c + r * (np.cos(w) * a + np.sin(w) * np.cross(n, a)))[:, 1:]


def superficie(nome, L, C, mat, nere=(), scala=1, solo=False, lato=0):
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
    if lato:  # pezzo di un lato solo: 1 sinistra, -1 destra
        m = len(G)
        F2, A2 = (F2[:m], A2[:m]) if lato > 0 else (F2[m:], A2[m:])
        u, F2 = np.unique(F2, return_inverse=True)
        V2, F2, B = V2[u], F2.reshape(-1, 3), B[:0]
    if nome == 'pelle':
        assert not B.any()
        for poli in (cadillac_nuovi.FINESTRA, tondo(V2, F2, A2, *cadillac_nuovi.BOCCA)):
            V2, F2, A2 = fora(V2, F2, A2, poli)
    me = bpy.data.meshes.new('cadillac_' + nome)
    me.from_pydata((V2 / scala).tolist(), [], F2.tolist())
    me.shade_smooth()
    me.normals_split_custom_set(A2.reshape(-1, 3).tolist())
    me.materials.append(mat)
    if B.any():
        me.materials.append(CARBONIO)
        me.polygons.foreach_set('material_index', np.concatenate([B, B]).astype('i4'))
    o = bpy.data.objects.new('cadillac_' + nome, me)
    o.location.x = ACCANTO
    raccolta.objects.link(o)
    print(nome, 'triangoli', len(F2), 'fessure chiuse con', len(nuove), 'restano aperti', restano)
    return o


def fessure(largo=.0022, alto=.00025):
    # linee scure fra i pannelli: nastri sottili stesi sulla pelle gia' costruita
    from mathutils.bvhtree import BVHTree
    with open(os.path.join(QUI, 'cadillac_quote.json'), encoding='utf-8') as f:
        L = json.load(f)['fessure']
    PV, PF, k = [], [], 0
    for q in ('cadillac_pelle', 'cadillac_carbonio'):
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
    me = bpy.data.meshes.new('cadillac_fessure')
    me.from_pydata(V, [], F)
    me.shade_smooth()
    me.materials.append(NERO)
    o = bpy.data.objects.new('cadillac_fessure', me)
    o.location.x = ACCANTO
    raccolta.objects.link(o)


def solido(nome, pezzi, mat, specchio=True, spigolo=32):
    # piastre e ali del 2026: punti comuni, direzioni medie solo fra facce quasi complanari
    V, F, k = [], [], 0
    for v, f in pezzi:
        for s in ((1, -1) if specchio else (1,)):
            V.append(v * [s, 1, 1])
            F.append(f[:, ::s] + k)
            k += len(v)
    V, F = np.vstack(V), np.vstack(F)
    me = bpy.data.meshes.new('cadillac_' + nome)
    me.from_pydata(V.tolist(), [], F.tolist())
    me.materials.append(mat)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.dissolve_degenerate(bm, dist=1e-6, edges=bm.edges)
    for e in bm.edges:
        e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(0) < math.radians(spigolo)
    for f in bm.faces:
        f.smooth = True
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new('cadillac_' + nome, me)
    o.location.x = ACCANTO
    raccolta.objects.link(o)


MAT = dict(pelle=VERNICE, carbonio=CARBONIO)
for _nome, _L, _C, _nere in leggi():
    superficie(_nome, _L, _C, MAT[_nome], _nere)
fessure()
solido('ala', cadillac_nuovi.ala(), CARBONIO, False, 50)
solido('pinna', [cadillac_nuovi.pinna()], CARBONIO, False)
solido('paratie', cadillac_nuovi.paratia(), CARBONIO)
solido('coda', cadillac_nuovi.coda(), CARBONIO)
solido('fondo', [cadillac_nuovi.fondo()], NERO)
solido('lamelle', cadillac_nuovi.lamelle(), CARBONIO)
solido('rete', [cadillac_nuovi.rete()], NERO)
solido('prese', cadillac_nuovi.imbocco(), NERO)
cadillac_vetri.costruisci(globals())
cadillac_ruote.costruisci(globals())
cadillac_sospensioni.costruisci(globals())
cadillac_interni.costruisci(globals())
result = {'pezzi': len(raccolta.objects), 'facce': sum(len(o.data.polygons) for o in raccolta.objects)}
print(result)
