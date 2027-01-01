# Binotto GT, Toyota TR010 Hybrid (hypercar, categoria «Prototipi»). Costruita da noi: contorni e quote in toyota_quote.py, curve e
# superfici di toyota_geo.py. Si lancia nel Blender aperto: rifa' soltanto la raccolta TOYOTA_nostra.
# Muso verso -Y, ruote a terra (z = 0), metri. Ogni pezzo si costruisce a destra (x > 0) e si specchia.
import math
import os
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt
from mathutils.kdtree import KDTree

QUI = globals().get('CARTELLA') or os.path.dirname(os.path.abspath(__file__))
if QUI not in sys.path:
    sys.path.insert(0, QUI)
MODULI = [n for n in ('toyota_geo', 'toyota_quote', 'toyota_resto', 'toyota_vetri', 'toyota_ruote', 'toyota_sospensioni', 'toyota_interni') if os.path.exists(os.path.join(QUI, n + '.py'))]
for n in MODULI:
    sys.modules.pop(n, None)
from toyota_geo import COL, bordi, cardinali, chiuso, contorno, dentro, linea, quota, spazio, tesa  # noqa: E402
from toyota_quote import LINEE, PELLE, QUOTE  # noqa: E402

NOME = 'TOYOTA_nostra'
ACCANTO = globals().get('ACCANTO', 0)  # metri di fianco alla guida
PASSO = .013
Q = {n: np.asarray(t, float) / 1000 for n, t in QUOTE.items()}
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


VERNICE = materiale('toyota_rosso', (.34, .004, .012), .28, .15, 1)
CARBONIO = materiale('toyota_carbonio', (.012, .013, .015), .42)
VETRO = materiale('toyota_vetro', (.010, .012, .014), .03, 0, 1, alfa=.38)
VETRO_FARO = materiale('toyota_vetro_faro', (.03, .035, .035), .02, 0, 1, alfa=.16)
LUCIDO = materiale('toyota_nero_lucido', (.004, .004, .005), .06, 0, 1)
OPACO = materiale('toyota_fuga', (.002, .002, .002), .8)
MAT_ZONA = {'vetro': VETRO, 'vetro_bordo': LUCIDO, 'fuga': OPACO, 'faro_vetro': VETRO_FARO, 'faro_bordo': LUCIDO, 'griglia': CARBONIO}


def con_normali(nome, pezzi, mat, zone=None):  # pezzi = [(V, F, N)]: normali prese dalla curva, uguali dove due pezzi si toccano senza spigolo
    V, F = unisci([(v, f) for v, f, _ in pezzi])
    N = np.vstack([n if n is not None else normali(np.asarray(v, float), f) for v, f, n in pezzi])
    V, N = np.vstack([V, V * [-1, 1, 1]]), np.vstack([N, N * [-1, 1, 1]])
    F = F + [tuple(i + len(V) // 2 for i in f[::-1]) for f in F]
    kd = KDTree(len(V))
    for i, p in enumerate(V):
        kd.insert(p, i)
    kd.balance()
    M = N.copy()
    for i, p in enumerate(V):
        vicini = [j for _, j, _ in kd.find_range(p, .0005)]
        if len(vicini) > 1:
            buoni = [j for j in vicini if N[j] @ N[i] > .87]
            m = N[buoni].sum(0)
            if np.linalg.norm(m) > 1e-9:  # le facce senza area non hanno direzione
                M[i] = m / np.linalg.norm(m)
    Z = np.array((list(zone) + [''] * (len(F) // 2 - len(zone))) * 2 if zone is not None else [''] * len(F), object)
    for z in sorted(set(Z) - {'buco'}):  # un oggetto per zona, con le stesse normali: a filo, senza gradini
        facce = [F[i] for i in np.nonzero(Z == z)[0]]
        usati = sorted({i for f in facce for i in f})
        posto = {i: k for k, i in enumerate(usati)}
        me = bpy.data.meshes.new('toyota_' + (z or nome))
        me.from_pydata(V[usati].tolist(), [], [tuple(posto[i] for i in f) for f in facce])
        me.shade_smooth()
        me.normals_split_custom_set_from_vertices(M[usati].tolist())
        me.materials.append(MAT_ZONA.get(z, mat))
        o = bpy.data.objects.new('toyota_' + (z or nome), me)
        o.location.x = ACCANTO
        raccolta.objects.link(o)


def normali(V, F):
    N = np.zeros_like(V)
    for f in F:
        p = V[list(f)]
        n = np.cross(p[1] - p[0], p[2] - p[0]) + (np.cross(p[2] - p[0], p[3] - p[0]) if len(f) > 3 else 0)
        for i in f:
            N[i] += n
    return N / np.maximum(np.linalg.norm(N, axis=1), 1e-12)[:, None]


def normale_curva(n, p, e=.002):
    u, v = np.array([e, 0]), np.array([0, e])
    a = (quota(PELLE[n], Q[n], p + u) - quota(PELLE[n], Q[n], p - u)) / (2 * e)
    b = (quota(PELLE[n], Q[n], p + v) - quota(PELLE[n], Q[n], p - v)) / (2 * e)
    i, j, k = COL[PELLE[n]['p']]
    verso = PELLE[n].get('verso', -1 if PELLE[n]['p'] == 'xz' else 1)
    N = np.zeros((len(p), 3))
    N[:, i], N[:, j], N[:, k] = -a * verso, -b * verso, verso
    return N / np.linalg.norm(N, axis=1)[:, None]


def oggetto(nome, V, F, mat, specchia=True, gradi=35):
    V = np.asarray(V, float)
    bm = bmesh.new()
    for s in (1, -1) if specchia else (1,):
        v = [bm.verts.new((s * a, b, c)) for a, b, c in V]
        for f in F:
            f = [v[i] for i in (f if s > 0 else f[::-1])]
            if len(set(f)) == len(f):
                try:
                    bm.faces.new(f)
                except ValueError:
                    pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0004)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=.0002)
    for f in bm.faces:
        f.smooth = True
    for e in bm.edges:
        e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(0) < math.radians(gradi)
    me = bpy.data.meshes.new('toyota_' + nome)
    bm.to_mesh(me)
    bm.free()
    for m in mat if isinstance(mat, (list, tuple)) else (mat,):
        me.materials.append(m)
    o = bpy.data.objects.new('toyota_' + nome, me)
    o.location.x = ACCANTO
    raccolta.objects.link(o)
    return o


def unisci(L):
    V, F, k = [], [], 0
    for v, f in L:
        V.append(np.asarray(v, float))
        F += [tuple(int(i) + k for i in a) for a in f]
        k += len(v)
    return np.vstack(V), F


def striscia(A, B, giri=1):  # parete fra due linee con lo stesso numero di punti
    n = len(A)
    V = np.vstack([A + (B - A) * t for t in np.linspace(0, 1, giri + 1)])
    return V, [(r * n + i, r * n + i + 1, (r + 1) * n + i + 1, (r + 1) * n + i) for r in range(giri) for i in range(n - 1)]


def fra(A, B, n=60, giri=3, tonda=None):  # parete fra due linee qualsiasi
    def r(P):
        P = np.asarray(P, float)
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
        w = np.linspace(0, s[-1], n)
        return np.stack([np.interp(w, s, P[:, k]) for k in range(3)], 1)
    A, B = r(A), r(B)
    V, F = striscia(A, B, giri)
    if tonda:  # un po' di pancia verso fuori
        t = np.repeat(np.linspace(0, 1, giri + 1), n)
        V[:, 0] += tonda * 4 * t * (1 - t)
    return V, F


def raccordo(pezzo_a, A, pezzo_b, B, n=80, giri=6, forza=1.0):  # fra due bordi: esce da A e arriva in B seguendo le due pelli
    def passi(P):
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
        w = np.linspace(0, s[-1], n)
        return np.stack([np.interp(w, s, P[:, k]) for k in range(3)], 1)

    def su(pz, P):  # normali della pelle lungo il bordo
        return normale_curva(pz, P[:, COL[PELLE[pz]['p']][:2]])
    A, B = passi(np.asarray(A)), passi(np.asarray(B))
    NA, NB, c = su(pezzo_a, A), su(pezzo_b, B), B - A
    L = np.linalg.norm(c, axis=1)[:, None]

    def lungo(N):
        t = c - (c * N).sum(1)[:, None] * N
        m = np.linalg.norm(t, axis=1)[:, None]
        return t / np.maximum(m, 1e-9) * L * forza
    TA, TB = lungo(NA), lungo(NB)
    V, N = [], []
    for t in np.linspace(0, 1, giri + 1):
        V.append(A * (2 * t**3 - 3 * t**2 + 1) + TA * (t**3 - 2 * t**2 + t) + B * (3 * t**2 - 2 * t**3) + TB * (t**3 - t**2))
    V, F = np.vstack(V), striscia(A, B, giri)[1]
    a = V[[f[2] for f in F]] - V[[f[0] for f in F]]
    b = V[[f[3] for f in F]] - V[[f[1] for f in F]]
    if (np.cross(a, b) * np.repeat(NA[None, :-1], giri, 0).reshape(-1, 3)).sum() < 0:
        F = [f[::-1] for f in F]
    N = normali(V, F)
    N[:n], N[-n:] = NA, NB
    return V, F, N


BORDO, GRADINI = bordi(LINEE, PELLE, Q)
TAGLI, ZONE, ETICHETTE, ORLI = {}, {}, {}, []
if 'toyota_vetri' in MODULI:
    import toyota_vetri  # noqa: E402
    TAGLI, ZONE = toyota_vetri.prepara(globals())


def maglia(n, passo=PASSO):
    P = PELLE[n]
    g, nomi, giri, L = contorno(n, PELLE, BORDO)
    T = np.vstack(giri)
    lo, hi = T.min(0), T.max(0)

    def rete(h):
        A, B = np.meshgrid(np.arange(lo[0], hi[0], h * .866), np.arange(lo[1] - h, hi[1] + h, h), indexing='ij')
        return np.c_[A.ravel(), (B + (np.arange(len(A)) % 2)[:, None] * h / 2).ravel()]

    I = rete(passo)
    I = I[dentro(I, giri)]
    kd = KDTree(len(T))
    for i, t in enumerate(T):
        kd.insert((*t, 0), i)
    kd.balance()
    I = I[[kd.find((*p, 0))[2] > .019 for p in I]]
    for c in giri:  # file parallele al bordo
        d = np.roll(c, -1, 0) - np.roll(c, 1, 0)
        d = np.c_[-d[:, 1], d[:, 0]] / np.linalg.norm(d, axis=1)[:, None]
        for lontano in (.006, .0135):
            for s in (1, -1):
                q = c + d * s * lontano
                q = q[dentro(q, giri)]
                I = np.vstack([I, q[[kd.find((*p, 0))[2] > lontano * .93 for p in q]]]) if len(q) else I
    E, k = [], 0
    for c in giri:
        E += [(k + i, k + (i + 1) % len(c)) for i in range(len(c))]
        k += len(c)
    for c in TAGLI.get(n, []):  # contorni di vetri e fari: la maglia ci passa sopra, lontano si infittisce da sola
        I = I[np.sqrt(((I[:, None] - c[None]) ** 2).sum(2)).min(1) > .007]
    tutti = np.vstack([T, I])
    for c in TAGLI.get(n, []):
        E += [(len(tutti) + i, len(tutti) + (i + 1) % len(c)) for i in range(len(c))]
        tutti = np.vstack([tutti, c])
    v, _, f, da, _, _ = delaunay_2d_cdt([Vector(p) for p in tutti], E, [], 0, 1e-6)
    v, f = np.array([tuple(p) for p in v]), np.array(f)
    nuovo = {}  # i punti doppi vengono uniti: dal numero vecchio a quello nuovo
    for i, vecchi in enumerate(da):
        for q in vecchi:
            nuovo[q] = i
    f = f[dentro(v[f].mean(1), giri)]
    ETICHETTE[n] = np.full(len(f), '', object)
    for z, c in ZONE.get(n, []):
        ETICHETTE[n][dentro(v[f].mean(1), [c])] = z
    C = spazio(P, Q[n], v)
    # il bordo in comune comanda: la differenza si spegne in tre centimetri
    fermi = [(i, BORDO[n, nomi[i]][np.argmin(np.linalg.norm(L[nomi[i]] - g[i], axis=1))]) for i in range(len(g)) if nomi[i]]
    if fermi:
        kd = KDTree(len(fermi))
        for j, (i, _) in enumerate(fermi):
            kd.insert((*g[i], 0), j)
        kd.balance()
        delta = [q - spazio(P, Q[n], g[i:i + 1])[0] for i, q in fermi]
        for i, p in enumerate(v):
            _, j, d = kd.find((*p, 0))
            if d < .03:
                s = 1 - d / .03
                C[i] += delta[j] * (s * s * (3 - 2 * s))
    N = normale_curva(n, v)
    if (np.cross(C[f[:, 1]] - C[f[:, 0]], C[f[:, 2]] - C[f[:, 0]]) * N[f[:, 0]]).sum() < 0:
        f = f[:, ::-1]
    # spessore: dove il bordo e' libero la pelle gira verso dentro
    orli, k = [], 0
    for j, c in enumerate(giri):
        m = len(c)
        libero = [j > 0 or not nomi[i] for i in range(m)]
        for i in range(m):
            a, b = nuovo[k + i], nuovo[k + (i + 1) % m]
            if a == b:
                continue
            if (libero[i] or libero[(i + 1) % m]) and not (abs(C[a][0]) < 1e-4 and abs(C[b][0]) < 1e-4):
                orli.append((a, b))
        k += m
    if orli and n in SPESSI:
        q = [p for a, b in orli for p in (C[a], C[b], C[b] - N[b] * .007, C[a] - N[a] * .007)]
        ORLI.append((np.array(q), [(4 * i, 4 * i + 1, 4 * i + 2, 4 * i + 3) for i in range(len(orli))], None))
    return C, f, N


SPESSI = ('muso', 'tetto', 'pancia', 'valle', 'fianco_a', 'fianco_p', 'interno')
PARTI = [n for n in PELLE if PELLE[n].get('m', 'vernice') == 'vernice']
PELLI = {n: maglia(n) for n in PELLE}
LEGA = [raccordo('tetto', BORDO['tetto', 'gobba_su'], 'canale', BORDO['canale', 'gobba_giu']),
        raccordo('cab', BORDO['cab', 'piede_cab'], 'pancia', np.vstack([BORDO['pancia', 'piede'], BORDO['valle', 'piede2'][1:]]), 120, 4),
        raccordo('pancia', BORDO['pancia', 'cresta_p'], 'valle', BORDO['valle', 'fondo_p'], 120, 7)]
ETICHETTE_ = np.concatenate([ETICHETTE[n] for n in PARTI])
con_normali('pelle', [PELLI[n] for n in PARTI] + LEGA + [(*striscia(a[q], b[q]), None) for n, a, b in GRADINI for q in [slice(None) if n != 'torre' else a[:, 1] > .225]] + ORLI, VERNICE, ETICHETTE_)


# --- VOLUMI
def prisma(nome, contorno, posto, mat, smusso=.003, specchia=True):  # contorno chiuso tirato fra posto(p, 0) e posto(p, 1)
    bm = bmesh.new()
    a = [bm.verts.new(posto(p, 0)) for p in contorno]
    b = [bm.verts.new(posto(p, 1)) for p in contorno]
    bm.faces.new(a)
    bm.faces.new(b[::-1])
    n = len(a)
    for i in range(n):
        bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if smusso:
        giro_ = [e for e in bm.edges if (e.verts[0] in a) == (e.verts[1] in a)]
        bmesh.ops.bevel(bm, geom=giro_, offset=smusso, segments=2, profile=.5, affect='EDGES', clamp_overlap=True)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    bm.verts.index_update()
    V, F = [v.co[:] for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces]
    bm.free()
    return oggetto(nome, V, F, mat, specchia, 40)


def lastra(nome, contorno, x0, x1, mat, **k):  # sagoma (y, z) vista di fianco
    return prisma(nome, contorno, lambda p, t: (x0 + (x1 - x0) * t, p[0], p[1]), mat, **k)


def cucite(sezioni, chiuse=True, tappi=True):  # sezioni con lo stesso numero di punti (x, y, z)
    n, V, F = len(sezioni[0]), np.vstack(sezioni), []
    for r in range(len(sezioni) - 1):
        for i in range(n if chiuse else n - 1):
            j = (i + 1) % n
            F.append((r * n + i, r * n + j, (r + 1) * n + j, (r + 1) * n + i))
    if chiuse and tappi:
        F += [tuple(range(n))[::-1], tuple(range((len(sezioni) - 1) * n, len(sezioni) * n))]
    return V, F


def verso_fuori(V, F):
    bm = bmesh.new()
    v = [bm.verts.new(p) for p in V]
    for f in F:
        bm.faces.new([v[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.verts.index_update()
    F = [[q.index for q in f.verts] for f in bm.faces]
    bm.free()
    return V, F


def profilo(x, davanti, dietro, pancia, spesso, n=14):  # sezione d'ala (y, z): pancia = quanto scende a meta', spesso = spessore massimo
    t = (1 - np.cos(np.linspace(0, math.pi, n))) / 2
    g = spesso * 5 * (.2969 * np.sqrt(t) - .126 * t - .3516 * t**2 + .2843 * t**3 - .1015 * t**4) + .0012 * t
    d, e = np.array(davanti), np.array(dietro)
    c = d + (e - d) * t[:, None] - np.array([0, 1]) * (pancia * 4 * t * (1 - t))[:, None]
    su, giu = c + np.c_[0 * g, g], c - np.c_[0 * g, g]
    q = np.vstack([su[::-1], giu[1:]])
    return np.c_[np.full(len(q), x), q]


def ala(nome, S, mat, xs=None):  # S = [(x, davanti, dietro, pancia, spesso)], sfumate fra una e l'altra
    K = [a[0] for a in S]
    T = np.array([[*a[1], *a[2], a[3], a[4]] for a in S])
    xs = np.linspace(K[0], K[-1], 30) if xs is None and len(S) > 2 else (xs if xs is not None else K)
    T = cardinali(K, xs) @ T if len(S) > 2 else np.array([T[0] + (T[1] - T[0]) * (x - K[0]) / (K[1] - K[0]) for x in xs])
    return oggetto(nome, *verso_fuori(*cucite([profilo(x, t[:2], t[2:4], t[4], t[5]) for x, t in zip(xs, T)])), mat, gradi=50)


if 'toyota_resto' in MODULI:
    import toyota_resto  # noqa: E402
    toyota_resto.costruisci(globals())
if 'toyota_vetri' in MODULI:
    toyota_vetri.costruisci(globals())
if 'toyota_ruote' in MODULI:
    import toyota_ruote  # noqa: E402
    toyota_ruote.costruisci(globals())
if 'toyota_sospensioni' in MODULI:
    import toyota_sospensioni  # noqa: E402
    toyota_sospensioni.costruisci(globals())
if 'toyota_interni' in MODULI:
    import toyota_interni  # noqa: E402
    toyota_interni.costruisci(globals())
result = {'pezzi': len(raccolta.objects), 'facce': sum(len(o.data.polygons) for o in raccolta.objects)}
print(result)
