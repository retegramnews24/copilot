# Binotto GT, Aston Martin Valkyrie (hypercar, categoria «Prototipi»). Costruita da noi: contorni scritti a mano e tabelle di quote in
# valkyrie_quote.py, curve e superfici di valkyrie_geo.py. Si lancia nel Blender aperto: rifa' soltanto la raccolta VALKYRIE_nostra.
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
for n in ('valkyrie_geo', 'valkyrie_quote', 'valkyrie_vetri', 'valkyrie_ruote', 'valkyrie_sospensioni', 'valkyrie_interni'):
    sys.modules.pop(n, None)
from valkyrie_geo import cardinali, chiuso, dentro, giro, linea, tesa  # noqa: E402
from valkyrie_quote import LINEE, PELLE, QUOTE  # noqa: E402
import valkyrie_interni  # noqa: E402
import valkyrie_ruote  # noqa: E402
import valkyrie_sospensioni  # noqa: E402
import valkyrie_vetri  # noqa: E402

NOME = 'VALKYRIE_nostra'
ACCANTO = globals().get('ACCANTO', 0)  # metri di fianco alla guida
PASSO = .013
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


VERNICE = materiale('valkyrie_petrolio', (.002, .115, .088), .3, .55, 1)
CARBONIO = materiale('valkyrie_carbonio', (.012, .013, .015), .42)
VETRO = materiale('valkyrie_vetro', (.010, .012, .014), .03, 0, 1, alfa=.38)
VETRO_FARO = materiale('valkyrie_vetro_faro', (.03, .035, .035), .02, 0, 1, alfa=.16)
LUCIDO = materiale('valkyrie_nero_lucido', (.004, .004, .005), .06, 0, 1)
OPACO = materiale('valkyrie_fuga', (.002, .002, .002), .8)
LIME = materiale('valkyrie_lime', (.60, .72, .012), .35, 0, .6)


def quota(n, p):
    P, T = PELLE[n], np.asarray(QUOTE[n]) / 1000
    return ((cardinali(P['KU'], p[:, 0]) @ T) * cardinali(P['KV'], p[:, 1])).sum(1)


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
    for z in sorted(set(Z)):  # un oggetto per zona, con le stesse normali: a filo, senza gradini
        facce = [F[i] for i in np.nonzero(Z == z)[0]]
        usati = sorted({i for f in facce for i in f})
        posto = {i: k for k, i in enumerate(usati)}
        me = bpy.data.meshes.new('valkyrie_' + (z or nome))
        me.from_pydata(V[usati].tolist(), [], [tuple(posto[i] for i in f) for f in facce])
        me.shade_smooth()
        me.normals_split_custom_set_from_vertices(M[usati].tolist())
        me.materials.append(MAT_ZONA.get(z, mat))
        o = bpy.data.objects.new('valkyrie_' + (z or nome), me)
        o.location.x = ACCANTO
        raccolta.objects.link(o)


MAT_ZONA = {'vetro': VETRO, 'vetro_bordo': LUCIDO, 'fuga': OPACO, 'faro_vetro': VETRO_FARO, 'faro_bordo': LUCIDO}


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
    a = (quota(n, p + u) - quota(n, p - u)) / (2 * e)
    b = (quota(n, p + v) - quota(n, p - v)) / (2 * e)
    N = np.c_[-b, -a, np.ones(len(p))] if PELLE[n]['p'] == 'xy' else np.c_[np.ones(len(p)), -a, -b]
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
    me = bpy.data.meshes.new('valkyrie_' + nome)
    bm.to_mesh(me)
    bm.free()
    for m in mat if isinstance(mat, (list, tuple)) else (mat,):
        me.materials.append(m)
    o = bpy.data.objects.new('valkyrie_' + nome, me)
    o.location.x = ACCANTO
    raccolta.objects.link(o)
    return o


# --- LINEE in comune: nel piano di chi le legge e nello spazio, una volta per pezzo che ci arriva
PIANE = {n: linea(p) for n, p in LINEE.items()}


def nello_spazio(n, p):
    w = quota(n, p)
    return np.c_[p[:, 1], p[:, 0], w] if PELLE[n]['p'] == 'xy' else np.c_[w, p[:, 0], p[:, 1]]


CHI = {'cresta': ('fuori', 'corpo'), 'valle_dentro': ('corpo', 'valle'), 'valle_fuori': ('fuori', 'valle'), 'canale': ('corpo', 'canale'), 'dorso': ('dorso', 'canale'),
       'dorso_fine': ('corpo', 'dorso'), 'canale_fine': ('corpo', 'canale')}
BORDO, STRISCE = {}, []  # (pezzo, linea) -> punti nello spazio
for n, (a, b) in CHI.items():
    p = PIANE[n]
    A, B = nello_spazio(a, p), nello_spazio(b, p)
    salto = np.abs(A[:, 2] - B[:, 2])
    unito = np.clip((.007 - salto) / .004, 0, 1)[:, None]  # dove il gradino muore i due pezzi si toccano
    if n in ('cresta', 'dorso_fine', 'canale_fine'):
        unito[:] = 1
    M = (A + B) / 2
    BORDO[a, n], BORDO[b, n] = A + (M - A) * unito, B + (M - B) * unito
    if (unito < 1).any():
        STRISCE.append((a, BORDO[a, n], BORDO[b, n]))
for n, b in (('giunta_a', 'fianco_a'), ('giunta_p', 'fianco_p')):
    BORDO['fuori', n] = BORDO[b, n] = nello_spazio('fuori', PIANE[n])
CODA = nello_spazio('fuori', PIANE['giunta_c'])


TAGLI, ZONE = valkyrie_vetri.prepara(globals())
ETICHETTE = {}


def maglia(n, passo=PASSO):
    P = PELLE[n]
    xy = P['p'] == 'xy'
    L = {k: (PIANE[k] if xy else BORDO[n, k][:, 1:3]) if (n, k) in BORDO or xy else None for k in LINEE}
    g, nomi = giro(P['giro'], L)
    giri = [g] + [giro(f, L)[0] for f in P.get('fori', [])]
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
    C = nello_spazio(n, v)
    # il bordo in comune comanda: la differenza si spegne in tre centimetri
    fermi = [(i, BORDO[n, nomi[i]][np.argmin(np.linalg.norm(L[nomi[i]] - g[i], axis=1))]) for i in range(len(g)) if nomi[i] and (n, nomi[i]) in BORDO]
    if fermi:
        kd = KDTree(len(fermi))
        for j, (i, _) in enumerate(fermi):
            kd.insert((*g[i], 0), j)
        kd.balance()
        delta = [q - nello_spazio(n, g[i:i + 1])[0] for i, q in fermi]
        for i, p in enumerate(v):
            _, j, d = kd.find((*p, 0))
            if d < .03:
                s = 1 - d / .03
                C[i] += delta[j] * (s * s * (3 - 2 * s))
    x, y, z = C[f[:, 1]] - C[f[:, 0]], C[f[:, 2]] - C[f[:, 0]], None
    if (np.cross(x, y).sum(0) @ ((0, 0, 1) if xy else (1, 0, 0))) < 0:
        f = f[:, ::-1]
    N = normale_curva(n, v)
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
    if orli and n in ('fuori', 'fianco_a', 'fianco_p', 'corpo'):
        q = [p for a, b in orli for p in (C[a], C[b], C[b] - N[b] * .007, C[a] - N[a] * .007)]
        ORLI.append((np.array(q), [(4 * i, 4 * i + 1, 4 * i + 2, 4 * i + 3) for i in range(len(orli))]))
    return C, f, N


ORLI = []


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


PELLI = {n: maglia(n) for n in PELLE}
CODA_GIU = tesa([(.980, 1.845, .735), (.984, 1.95, .69), (.982, 2.05, .625), (.976, 2.13, .56), (.958, 2.21, .525), (.94, 2.30, .49), (.925, 2.372, .50)], .02)
PARTI = ('fuori', 'corpo', 'canale', 'dorso', 'valle', 'fianco_a', 'fianco_p')
con_normali('pelle', [PELLI[n] for n in PARTI]
            + [(*striscia(a, b), None) for _, a, b in STRISCE] + [(*o, None) for o in ORLI] + [(*fra(CODA, CODA_GIU, 46, 5, .016), None)], VERNICE,
            np.concatenate([ETICHETTE[n] for n in PARTI]))
con_normali('lamella', [PELLI['lamella']], VERNICE)
# sotto alla spalla: dallo spigolo alla parete scavata, e dietro dal lobo alla parete
su = nello_spazio('fuori', linea([(-.372, .776)] + [(y, x) for y, x, *_ in LINEE['spalla'] if y > -.35]))
giu = nello_spazio('parete', linea([(-.372, .508), (-.1, .507), (.3, .506), (.62, .506), (.72, .505)]))
su2 = nello_spazio('fianco_p', linea([(.72, .530), (.79, .520), (.838, .506), (.866, .482), (1.0, .318), (1.143, .146)]))
giu2 = nello_spazio('parete', linea([(.72, .505), (.80, .492), (.846, .458), (1.0, .290), (1.117, .158)]))
con_normali('parete', [PELLI['parete'], (*fra(su, giu, 70, 4), None), (*fra(su2, giu2, 50, 3), None)], CARBONIO)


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


# splitter a due lame, coi due montanti
ala('splitter', [(0, (-2.501, .175), (-2.180, .147), .020, .030), (.3, (-2.492, .186), (-2.180, .158), .018, .030), (.6, (-2.437, .206), (-2.175, .206), .016, .030),
                 (.76, (-2.400, .219), (-2.172, .218), .007, .027), (.872, (-2.352, .221), (-2.168, .214), 0, .024)], CARBONIO)
ala('splitter_dietro', [(0, (-2.222, .171), (-2.004, .188), .012, .020), (.3, (-2.216, .182), (-2.012, .203), .012, .019), (.6, (-2.211, .224), (-1.995, .271), .009, .018),
                        (.765, (-2.200, .252), (-1.99, .290), .004, .016)], CARBONIO)
lastra('montante_splitter', [(-2.424, .165), (-2.421, .25), (-2.395, .325), (-2.370, .375), (-2.25, .36), (-2.15, .335), (-2.146, .316), (-2.185, .275), (-2.215, .225), (-2.235, .15)], .077, .095, VERNICE, smusso=.005)
# muso sotto: il labbro gira e scende, poi risale verso le ruote
BORDO_MUSO = linea([(-2.415, 0), (-2.411, .13), (-2.404, .248, 1), (-2.380, .345), (-2.264, .717), (-2.232, .812), (-2.200, .880)], .01)
SOTTO_X = (0, .12, .3, .6, .74)
SOTTO = np.array([[(-2.409, .392), (-2.395, .378), (-2.35, .368), (-2.28, .372), (-2.18, .345), (-2.08, .332), (-1.98, .324), (-1.86, .312), (-1.74, .302)],
                  [(-2.404, .390), (-2.390, .374), (-2.35, .364), (-2.28, .366), (-2.18, .345), (-2.08, .334), (-1.98, .328), (-1.86, .318), (-1.74, .308)],
                  [(-2.389, .370), (-2.370, .357), (-2.33, .349), (-2.25, .346), (-2.15, .362), (-2.05, .399), (-1.97, .428), (-1.84, .410), (-1.72, .390)],
                  [(-2.294, .374), (-2.270, .362), (-2.23, .352), (-2.15, .345), (-2.05, .355), (-1.95, .383), (-1.85, .430), (-1.79, .475), (-1.72, .575)],
                  [(-2.250, .374), (-2.230, .361), (-2.20, .350), (-2.13, .340), (-2.05, .345), (-1.96, .368), (-1.87, .410), (-1.81, .460), (-1.76, .560)]])
xs = np.linspace(0, .74, 34)
G = np.einsum('ij,jkl->ikl', cardinali(SOTTO_X, xs), SOTTO)
o_ = np.argsort(BORDO_MUSO[:, 1])
ys = np.interp(xs, BORDO_MUSO[o_, 1], BORDO_MUSO[o_, 0])
labbro = nello_spazio('fuori', np.c_[ys, xs])
righe = []
for i, x in enumerate(xs):
    q = tesa(np.vstack([labbro[i, 1:], G[i]]), .03)
    w = np.linspace(0, 1, 26)
    s_ = np.linspace(0, 1, len(q))
    righe.append(np.c_[np.full(26, x), np.interp(w, s_, q[:, 0]), np.interp(w, s_, q[:, 1])])
V, F = cucite(righe, chiuse=False)
oggetto('muso_sotto', V, [f[::-1] for f in F], CARBONIO)
# dentro al parafango davanti: dal labbro al fondo, parete verso la bocca
naso = linea([(-2.264, .717), (-2.232, .812), (-2.200, .880), (-2.168, .912)], .008)
naso = nello_spazio('fuori', naso[naso[:, 1] >= .738])
A_ = tesa([tuple(naso[0]), (.744, -2.235, .362), (.752, -2.20, .30), (.765, -2.16, .25), (.79, -2.12, .18), (.82, -2.10, .150)], .01)
B_ = nello_spazio('fianco_a', linea([(-2.168, naso[-1][2]), (-2.205, .352), (-2.26, .285), (-2.316, .215), (-2.335, .156)], .01))
w, righe = np.linspace(0, 1, 26), []
A_, B_ = (np.stack([np.interp(w, np.linspace(0, 1, len(q)), q[:, k]) for k in range(3)], 1) for q in (A_, B_))
for t in np.linspace(0, 1, 22):
    c = A_ + (B_ - A_) * t
    su_ = np.array([np.interp(t, np.linspace(0, 1, len(naso)), naso[:, k]) for k in range(3)])
    righe.append(c + (su_ - c[0]) * ((1 - w) ** 3)[:, None])
V, F = cucite(righe, chiuse=False)
oggetto('muso_guancia', V, F, VERNICE)
# scocca sotto alla cabina, in carbonio: dal muso fino alla parete scavata
S_ = {-2.10: [(0, .327), (.07, .327), (.13, .328), (.17, .332), (.20, .343), (.235, .365), (.27, .385)],
      -1.70: [(0, .285), (.07, .285), (.13, .290), (.18, .315), (.22, .365), (.27, .440), (.33, .540)],
      -1.35: [(0, .200), (.10, .205), (.17, .230), (.23, .300), (.28, .390), (.35, .470), (.43, .600)],
      -1.00: [(0, .070), (.16, .090), (.19, .220), (.29, .250), (.33, .400), (.42, .470), (.49, .580)],
      -.70: [(0, .070), (.17, .090), (.21, .220), (.38, .250), (.45, .370), (.52, .450), (.60, .560)],
      -.36: [(0, .070), (.17, .090), (.25, .160), (.50, .170), (.68, .300), (.70, .400), (.70, .520)]}
Y_ = list(S_)
T_ = np.einsum('ij,jkl->ikl', cardinali(Y_, np.linspace(-2.10, -.36, 40)), np.array([S_[y] for y in Y_]))
V, F = cucite([np.c_[t[:, 0], np.full(7, y), t[:, 1]] for y, t in zip(np.linspace(-2.10, -.36, 40), T_)], chiuse=False)
oggetto('scocca', V, F, CARBONIO)
# passaruota: dal bordo dell'arco verso l'interno, aperti in alto sotto ai fori
arco_a = linea([(-1.016, .094), (-.985, .175), (-.958, .26), (-.950, .32), (-.962, .375), (-.992, .445), (-1.045, .53), (-1.11, .612), (-1.19, .682)])
arco_a2 = linea([(-1.63, .670), (-1.712, .586), (-1.752, .513), (-1.776, .42), (-1.781, .34), (-1.772, .265), (-1.751, .170)])
arco_p = linea([(1.377, .147), (1.363, .27), (1.367, .37), (1.386, .45), (1.42, .525), (1.475, .594), (1.545, .651), (1.62, .688)])
for k, (a, n, dentro_, su_) in enumerate(((arco_a, 'fianco_a', .72, .03), (arco_a2, 'fianco_a', .66, .015), (arco_p, 'fianco_p', .53, 0))):
    A = nello_spazio(n, a)
    B = A.copy()
    B[:, 0] = dentro_
    B[:, 2] += su_ * np.clip((A[:, 2] - .35) / .3, 0, 1)
    oggetto('passaruota_%d' % k, *fra(A, B, 40, 4), CARBONIO)
# alette fra parafango e cabina
ala('aletta_1', [(.44, (-1.19, .605), (-1.025, .598), .004, .024), (.55, (-1.243, .672), (-1.021, .660), .002, .027), (.65, (-1.288, .734), (-1.072, .721), .002, .028), (.715, (-1.30, .768), (-1.12, .757), .002, .026)], CARBONIO)
ala('aletta_2', [(.485, (-1.01, .594), (-.845, .545), .004, .024), (.55, (-1.052, .630), (-.865, .580), .004, .025), (.65, (-1.100, .690), (-.885, .628), .004, .026), (.725, (-1.125, .730), (-.935, .678), .004, .024)], CARBONIO)
# fiancata interna dello sfogo dietro alla ruota davanti
lastra('sfogo', [(-1.20, .735), (-.75, .722), (-.76, .66), (-.70, .60), (-.64, .535), (-.90, .535), (-.96, .515), (-1.00, .49), (-1.05, .58), (-1.10, .645)], .722, .735, CARBONIO)
prisma('mensola', [(-.92, .735), (-.92, .90), (-.60, .902), (-.508, .897), (-.55, .80), (-.66, .735)], lambda p, t: (p[1], p[0], .541 - .008 * t), VERNICE, smusso=.002)
# specchietti
SP = []
for k, (x, d, r, z0, z1) in enumerate(((.757, -.80, -.718, .806, .836), (.762, -.862, -.716, .794, .849), (.785, -.895, -.708, .786, .858), (.82, -.910, -.695, .783, .860), (.86, -.908, -.68, .781, .860),
                                       (.90, -.888, -.665, .780, .860), (.935, -.855, -.652, .780, .859), (.962, -.80, -.641, .782, .856), (.976, -.735, -.634, .788, .850), (.980, -.69, -.632, .80, .838))):
    t = np.linspace(0, math.pi / 2, 9)
    m, h, lu = (z0 + z1) / 2, (z1 - z0) / 2, r - d
    su = [(r - lu * math.sin(a) ** 1.0, m + h * (.93 + .07 * math.cos(a)) * math.cos(a) ** .62) for a in t]
    giu = [(y, 2 * m - z) for y, z in su[:-1][::-1]]
    SP.append([(x, y, z) for y, z in su + giu])
V, F = cucite(SP)
oggetto('specchio', *verso_fuori(V, F), LIME, gradi=40)
lastra('specchio_gamba', [(-.905, .772), (-.897, .79), (-.875, .812), (-.77, .80), (-.745, .765), (-.79, .74), (-.88, .752)], .797, .812, LIME)
# fondo: tavola con bordo tondo, gallerie ed estrattore a due canali
prisma('fondo', [tuple(p) for p in chiuso([(-.53, .40, 1), (-.47, .60), (-.40, .685), (-.30, .71), (-.20, .72, 1), (-.165, .84), (-.14, .935), (-.05, .990), (.10, .999), (.6, 1.0), (1.10, 1.0), (1.26, .99),
                                  (1.345, .965), (1.385, .92), (1.39, .80), (1.39, .66, 1), (-.20, .66, 1), (-.40, .40, 1)], .03)],
       lambda p, t: (p[1], p[0], .157 - .045 * t), CARBONIO, smusso=.014)
GAL = {-.50: [(0, .075), (.18, .085), (.30, .100), (.36, .102), (.42, .104), (.48, .106), (.54, .108), (.60, .108), (.63, .108), (.66, .108)],
       0: [(0, .075), (.18, .085), (.36, .088), (.41, .100), (.45, .118), (.50, .134), (.56, .136), (.60, .132), (.625, .115), (.66, .108)],
       .50: [(0, .075), (.18, .085), (.30, .100), (.33, .150), (.38, .195), (.46, .215), (.55, .205), (.61, .170), (.64, .130), (.67, .105)],
       1.0: [(0, .075), (.18, .085), (.245, .100), (.27, .170), (.33, .250), (.45, .285), (.56, .262), (.62, .220), (.65, .160), (.675, .105)],
       1.45: [(0, .080), (.10, .085), (.14, .110), (.17, .200), (.25, .280), (.40, .318), (.52, .290), (.58, .235), (.61, .160), (.62, .100)],
       1.90: [(0, .085), (.055, .090), (.060, .180), (.085, .255), (.19, .300), (.36, .325), (.50, .302), (.555, .255), (.575, .170), (.570, .085)],
       2.10: [(0, .095), (.034, .096), (.036, .190), (.065, .262), (.19, .308), (.36, .332), (.50, .312), (.580, .255), (.610, .170), (.612, .090)],
       2.25: [(0, .125), (.012, .126), (.014, .200), (.045, .270), (.16, .328), (.34, .354), (.51, .333), (.620, .262), (.655, .180), (.658, .090)],
       2.345: [(0, .300), (.010, .302), (.014, .306), (.050, .320), (.16, .358), (.34, .384), (.52, .372), (.640, .295), (.690, .195), (.692, .090)]}
yg = np.r_[np.linspace(-.5, 1.45, 30), np.linspace(1.5, 2.345, 26)]
T_ = np.einsum('ij,jkl->ikl', cardinali(list(GAL), yg), np.array(list(GAL.values())))
righe = []
for y, t in zip(yg, T_):
    q = tesa(t, .01)
    w, s_ = np.linspace(0, 1, 34), np.linspace(0, 1, len(q))
    righe.append(np.c_[np.interp(w, s_, q[:, 0]), np.full(34, y), np.interp(w, s_, q[:, 1])])
V, F = cucite(righe, chiuse=False)
E_ = oggetto('estrattore', V, [f[::-1] for f in F], CARBONIO)
# paratie dietro: diritte in alto, in basso si piegano verso l'estrattore
PAR = [(.990, 1.9835, 2.478, 1.113, 1.113), (.990, 1.962, 2.489, 1.085, 1.103), (.990, 1.935, 2.492, 1.030, 1.030), (.990, 1.895, 2.492, .940, .940), (.990, 1.850, 2.492, .850, .850), (.990, 1.832, 2.492, .800, .800),
       (.990, 1.920, 2.492, .757, .757), (.990, 1.995, 2.492, .707, .707), (.990, 2.060, 2.492, .648, .648), (.990, 2.115, 2.492, .580, .590), (.984, 2.145, 2.488, .520, .545), (.968, 2.160, 2.482, .478, .517),
       (.940, 2.170, 2.474, .447, .500), (.900, 2.177, 2.464, .423, .485), (.80, 2.180, 2.425, .357, .435), (.70, 2.182, 2.375, .300, .365), (.625, 2.188, 2.325, .262, .318)]
righe = []
for x, a, b, za, zb in PAR:
    t = np.linspace(0, 1, 12)
    righe.append(np.c_[np.full(12, x), a + (b - a) * t, za + (zb - za) * t - (.012 * 4 * t * (1 - t) if x < .95 else 0)])
V, F = cucite(righe, chiuse=False)
P_ = oggetto('paratia', V, F, VERNICE, gradi=50)
for o, s in ((P_, .010), (E_, .008)):
    m = o.modifiers.new('spessore', 'SOLIDIFY')
    m.thickness, m.offset = s, 0 if o is P_ else -1
# ala con flap, paratie interne, montanti a collo di cigno, pinna
ala('ala', [(0, (2.139, .986), (2.381, .963), .011, .026), (.988, (2.139, .986), (2.381, .963), .011, .026)], CARBONIO)
ala('flap', [(0, (2.357, .983), (2.476, 1.003), .007, .016), (.988, (2.357, .983), (2.476, 1.003), .007, .016)], CARBONIO)
bordo = linea([(1.880, .735, 1), (1.96, .905), (2.030, 1.071), (2.053, 1.099), (2.085, 1.114), (2.155, 1.124), (2.471, 1.128), (2.494, 1.120), (2.498, 1.08), (2.493, 1.030, 1), (2.444, 1.003), (2.385, .997, 1),
               (2.366, .985), (2.379, .950), (2.377, .875), (2.34, .795), (2.308, .735, 1)], .02)
lastra('paratia_dentro', [tuple(p) for p in bordo], .580, .590, CARBONIO)
giu_ = tesa([(.594, 1.90, .742), (.598, 1.96, .735), (.604, 2.036, .704), (.611, 2.15, .675), (.617, 2.258, .651)], .02)
q = oggetto('paratia_dentro_piede', *fra([(.585, y, .736) for y in np.linspace(1.882, 2.308, 12)], giu_, 24, 4, -.004), CARBONIO)
q.modifiers.new('spessore', 'SOLIDIFY').thickness = .009
lastra('montante_ala', [tuple(p) for p in chiuso([(1.861, .319, 1), (1.853, .38), (1.853, .56), (1.862, .65), (1.882, .702), (1.93, .752), (2.00, .828), (2.085, .917), (2.139, .976, 1), (2.19, .960), (2.262, .950, 1), (2.19, .828), (2.10, .69),
                                            (2.047, .601), (1.975, .535), (1.950, .50), (1.944, .44), (1.930, .38)], .02)], .081, .103, CARBONIO, smusso=.008)
lastra('pinna', [tuple(p) for p in chiuso([(.709, .950), (.712, .972), (.745, .988), (.92, 1.033), (1.089, 1.078), (1.195, 1.096), (1.278, 1.103), (1.45, 1.107), (1.65, 1.112), (1.853, 1.118), (2.20, 1.127), (2.485, 1.135, 1),
                                     (2.492, 1.06), (2.465, 1.010), (2.38, .985, 1), (2.235, .962, 1), (2.10, .80), (1.975, .635, 1), (1.80, .60, 1), (1.45, .71), (1.10, .825), (.72, .925, 1)], .025)], -.0055, .0055, VERNICE, specchia=False)
# tetto: alettine, presa e telecamera
for n, c, x0, x1 in (('a', [(.164, 1.011), (.146, .965), (-.05, .985), (-.20, .985), (-.356, .970), (-.580, .935), (-.604, .949), (-.593, .985), (-.575, 1.000), (-.493, 1.017), (-.326, 1.038), (-.20, 1.042), (-.074, 1.043), (.06, 1.034), (.141, 1.024)], .302, .310),
                     ('b', [(.494, .941), (.471, .885), (.251, .935), (.219, .955), (.247, .989), (.282, .998), (.448, .959)], .298, .306), ('c', [(.704, .861), (.669, .842), (.489, .885), (.496, .925), (.511, .939), (.638, .893)], .298, .306)):
    lastra('alettina_' + n, c, x0, x1, CARBONIO, smusso=.002)
xs = np.linspace(0, .100, 10)  # bocca della presa sul tetto: labbro sottile e fondo nero
oggetto('presa_fondo', *fra(np.c_[xs, np.full(10, .335), quota('dorso', np.c_[np.full(10, .335), xs]) - .006], np.c_[xs, np.full(10, .335), np.full(10, .870)], 10, 2), CARBONIO)
lastra('telecamera_gamba', [(.345, 1.00), (.345, 1.065), (.411, 1.065), (.411, .995)], -.012, .012, CARBONIO, specchia=False)
ov = []
for x in (-.043, -.038, -.025, 0, .025, .038, .043):
    k = math.sqrt(max(0, 1 - (x / .045) ** 2))
    ov.append([(x, .40 + (y - .40) * (.55 + .45 * k), 1.082 + (z - 1.082) * (.3 + .7 * k)) for y, z in ((.310, 1.085), (.318, 1.097), (.345, 1.104), (.38, 1.103), (.43, 1.096), (.48, 1.084), (.496, 1.075), (.490, 1.067), (.44, 1.063), (.38, 1.060), (.34, 1.065), (.318, 1.074))])
oggetto('telecamera', *verso_fuori(*cucite(ov)), CARBONIO, specchia=False)
lastra('telecamera_cima', [(.338, 1.098), (.351, 1.132), (.389, 1.132), (.403, 1.095)], -.016, .016, CARBONIO, specchia=False, smusso=.006)
# tappi di coda: dietro alla cabina e sotto alla pelle
oggetto('coda', *fra(nello_spazio('corpo', linea([(1.489, .335), (1.60, .309), (1.95, .241), (2.0, .228), (2.006, .20), (2.003, .12), (2.0, 0)])),
                     [(.33, 1.49, .600), (.30, 1.60, .590), (.24, 1.94, .570), (.22, 1.985, .570), (.12, 1.99, .575), (0, 1.99, .580)], 40, 2), CARBONIO)
# fra la cabina e i parafanghi dietro: piano con la culla degli scarichi, poi i due scarichi e le luci
PIANO = {1.49: [(.325, .646), (.35, .640), (.375, .600), (.415, .588), (.455, .603), (.480, .645), (.508, .668)], 1.60: [(.305, .631), (.34, .628), (.37, .605), (.41, .594), (.45, .610), (.48, .655), (.528, .686)],
         1.75: [(.272, .610), (.32, .610), (.36, .608), (.40, .606), (.45, .615), (.49, .640), (.528, .670)], 1.90: [(.245, .598), (.30, .600), (.35, .603), (.40, .606), (.45, .609), (.49, .620), (.525, .653)],
         2.06: [(.215, .596), (.28, .594), (.33, .590), (.38, .587), (.43, .584), (.48, .582), (.525, .588)]}
yg = np.linspace(1.49, 2.06, 24)
T_ = np.einsum('ij,jkl->ikl', cardinali(list(PIANO), yg), np.array(list(PIANO.values())))
righe = []
for y, t in zip(yg, T_):
    q = tesa(t, .01)
    w, s_ = np.linspace(0, 1, 24), np.linspace(0, 1, len(q))
    righe.append(np.c_[np.interp(w, s_, q[:, 0]), np.full(24, y), np.interp(w, s_, q[:, 1])])
V, F = cucite(righe, chiuse=False)
oggetto('piano_scarichi', V, F, CARBONIO)
ACCIAIO = materiale('valkyrie_scarico', (.33, .31, .29), .28, .95)
asse = tesa([(.430, 1.20, .545), (.428, 1.30, .590), (.424, 1.42, .643), (.414, 1.52, .658), (.408, 1.635, .668)], .02)
tubi = []
for raggio, verso_ in ((.0385, 1), (.0355, -1)):
    for i in range(len(asse))[::verso_]:
        t = asse[min(i + 1, len(asse) - 1)] - asse[max(i - 1, 0)]
        t /= np.linalg.norm(t)
        u = np.cross(t, (1, 0, 0))
        u /= np.linalg.norm(u)
        v = np.cross(t, u)
        a = np.linspace(0, 2 * math.pi, 28, endpoint=False)
        tubi.append(asse[i] + raggio * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * v))
oggetto('scarico', *verso_fuori(*cucite(tubi, tappi=False)), ACCIAIO)
SC = []
for x, d, r, z0, z1 in ((.640, 2.06, 2.24, .585, .655), (.66, 2.05, 2.262, .568, .680), (.72, 2.05, 2.29, .562, .694), (.80, 2.05, 2.318, .564, .702), (.88, 2.05, 2.335, .566, .700), (.925, 2.05, 2.340, .570, .672), (.938, 2.06, 2.338, .580, .640)):
    m, h = (z0 + z1) / 2, (z1 - z0) / 2
    SC.append([(x, d + .03, m + h * .75), (x, d + .09, m + h), (x, r - .05, m + h), (x, r - .012, m + h * .7), (x, r, m + h * .25), (x, r, m - h * .25), (x, r - .02, m - h * .75), (x, r - .06, m - h), (x, d + .09, m - h), (x, d, m - h * .4), (x, d, m + h * .3)])
oggetto('scatola_luci', *verso_fuori(*cucite(SC)), CARBONIO, gradi=50)
ROSSO = materiale('valkyrie_luce_rossa', (.85, .015, .012), .25, 0, .5, acceso=.6)
for k, (x0, x1, y, z) in enumerate(((.815, .885, 2.322, .612), (.815, .885, 2.326, .634), (.815, .885, 2.322, .656), (.735, .800, 2.296, .634))):
    prisma('luce_%d' % k, [(x0, z - .006), (x1, z - .006), (x1, z + .006), (x0, z + .006)], lambda p, t: (p[0], y + .035 * t, p[1]), ROSSO, smusso=.002)
valkyrie_vetri.costruisci(globals())
valkyrie_ruote.costruisci(globals())
valkyrie_sospensioni.costruisci(globals())
valkyrie_interni.costruisci(globals())
result = {'pezzi': len(raccolta.objects), 'facce': sum(len(o.data.polygons) for o in raccolta.objects)}
print(result)
