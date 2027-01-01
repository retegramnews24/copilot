# Aston Martin Valkyrie: interni. Lo usa valkyrie_build.py: costruisci(). Guida a sinistra (x > 0), un posto solo.
# Volante, tastiera, leve delle barre, comandi a sinistra, tubo dell'aria e barra arancione sono presi dalle foto ufficiali dell'abitacolo;
# quello che nelle foto non si vede (pedali, lato del passeggero, paratia) e' scelto da noi. Scritte nostre al posto dei marchi.
import math
import os

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import delaunay_2d_cdt
from valkyrie_geo import cardinali, chiuso, dentro, tesa

XP = .205  # mezzeria del pilota
OCCHI = Vector((XP, -.09, .84))
VOLANTE = ((XP, -.600, .645), 0, 18)  # centro, girata e inclinata (gradi)


class Piano:  # u verso la destra del pilota, v verso l'alto, h verso il pilota
    def __init__(self, c, gira=0, alza=0):
        a, b = math.radians(gira), math.radians(alza)
        self.c, self.r = Vector(c), Vector((-math.cos(a), math.sin(a), 0))
        self.n = Vector((math.sin(a) * math.cos(b), math.cos(a) * math.cos(b), math.sin(b)))
        self.s = self.n.cross(self.r)

    def __call__(self, u, v, h=0):
        return tuple(self.c + self.r * u + self.s * v + self.n * h)


def rotondo(u0, v0, u1, v1, r, n=5):  # rettangolo con gli angoli tondi
    return [(x + r * math.cos(a), y + r * math.sin(a)) for x, y, q in ((u1 - r, v1 - r, 0), (u0 + r, v1 - r, 1), (u0 + r, v0 + r, 2), (u1 - r, v0 + r, 3))
            for a in (math.pi / 2 * (q + k / n) for k in range(n + 1))]


def rientra(P, d):  # contorno spostato verso dentro
    P = np.asarray(P, float)
    if (P[:, 0] * np.roll(P[:, 1], -1) - P[:, 1] * np.roll(P[:, 0], -1)).sum() < 0:
        return rientra(P[::-1], d)[::-1]
    a, b = P - np.roll(P, 1, 0), np.roll(P, -1, 0) - P
    a, b = (q / np.maximum(np.linalg.norm(q, axis=1), 1e-9)[:, None] for q in (a, b))
    n = np.c_[-a[:, 1] - b[:, 1], a[:, 0] + b[:, 0]]
    k = np.maximum((n * n).sum(1) / 2, .5)
    return P + n * (d / k)[:, None]


def estruso(T, contorno, h0, h1, s=.001):  # sagoma piena, bordi smussati
    P, V = rientra(contorno, s), []
    for q, h in ((P, h0), (contorno, h0 + s), (contorno, h1 - s), (P, h1)) if s else ((contorno, h0), (contorno, h1)):
        V += [T(u, v, h) for u, v in q]
    n, m = len(contorno), 4 if s else 2
    return np.array(V), [(r * n + i, r * n + (i + 1) % n, (r + 1) * n + (i + 1) % n, (r + 1) * n + i) for r in range(m - 1) for i in range(n)] + [tuple(range(n)), tuple(range((m - 1) * n, m * n))]


def tornito(T, u, v, S, n=24, denti=0, fondo=.86):  # S = [(raggio, altezza)]
    V = [T(u + r * d * math.cos(a), v + r * d * math.sin(a), h) for r, h in S for k in range(n) for a in (2 * math.pi * k / n,) for d in (fondo if denti and k * denti * 2 // n % 2 else 1,)]
    m = len(S)
    return np.array(V), [(j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k) for j in range(m - 1) for k in range(n)] + [tuple(range(n)), tuple(range((m - 1) * n, m * n))]


def anello(T, u, v, r0, r1, h0, h1, n=32, a0=0, a1=360):  # corona piatta, anche solo un arco
    pieno = a1 - a0 == 360
    A = np.radians(np.linspace(a0, a1, n, endpoint=not pieno))
    V = np.array([T(u + r * math.cos(a), v + r * math.sin(a), h) for a in A for r, h in ((r0, h0), (r1, h0), (r1, h1), (r0, h1))])
    F = [(k * 4 + i, k * 4 + (i + 1) % 4, (k + 1) % n * 4 + (i + 1) % 4, (k + 1) % n * 4 + i) for k in range(n if pieno else n - 1) for i in range(4)]
    return V, F if pieno else F + [(0, 1, 2, 3), tuple(range(4 * n - 4, 4 * n))]


def tubo(P, R, n=14, morbido=True, passo=.012, schiaccia=1, su=None):  # tubo lungo i punti; R un raggio o uno per punto
    P = np.asarray(P, float)
    t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    w = np.linspace(0, t[-1], max(2, round(t[-1] / passo) + 1)) if morbido else t
    R = np.interp(w, t, np.broadcast_to(R, len(P)).astype(float))
    if morbido and len(P) > 2:
        P = cardinali(t, w) @ P
    elif morbido:
        P = np.stack([np.interp(w, t, P[:, k]) for k in range(3)], 1)
    V, u = [], Vector(su) if su is not None else Vector((.13, .21, .97))
    for i, p in enumerate(P):
        d = Vector(P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        u = (u - d * u.dot(d)).normalized()
        z = d.cross(u)
        V += [tuple(Vector(p) + (u * math.cos(a) * schiaccia + z * math.sin(a)) * R[i]) for a in (2 * math.pi * k / n for k in range(n))]
    m = len(P)
    return np.array(V), [(j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k) for j in range(m - 1) for k in range(n)] + [tuple(range(n)), tuple(range((m - 1) * n, m * n))]


def nastro(P, lato, largo, spesso=.0016, passo=.012):  # cinghia: punti in mezzo, verso della larghezza
    P = tesa(P, passo)
    L = np.asarray(lato, float)
    L = np.broadcast_to(L, P.shape) if L.ndim == 1 else np.stack([np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(L)), L[:, k]) for k in range(3)], 1)
    V = []
    for i, p in enumerate(P):
        d = Vector(P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()
        a = (Vector(L[i]) - d * Vector(L[i]).dot(d)).normalized()
        n = d.cross(a)
        V += [tuple(Vector(p) + a * x * largo / 2 + n * y * spesso / 2) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    m = len(P)
    return np.array(V), [(j * 4 + k, j * 4 + (k + 1) % 4, (j + 1) * 4 + (k + 1) % 4, (j + 1) * 4 + k) for j in range(m - 1) for k in range(4)] + [(0, 1, 2, 3), tuple(range(4 * m - 4, 4 * m))]


def scatola(a, b, s=.003):
    c = [(p + q) / 2 for p, q in zip(a, b)]
    x, y, z = (abs(q - p) / 2 for p, q in zip(a, b))
    return estruso(lambda u, v, h: (c[0] + u, c[1] + v, c[2] + h), rotondo(-x, -y, x, y, max(s, .0005), 3), -z, z, s)


def sfera(c, r, n=18):
    return tornito(lambda u, v, h: (c[0] + u, c[1] + v, c[2] + h), 0, 0, [(max(.0002, r * math.sin(q)), -r * math.cos(q)) for q in np.linspace(.02, math.pi - .02, n // 2 + 1)], n)


def costruisci(M):
    verso_fuori, unisci, materiale, raccolta = (M[k] for k in ('verso_fuori', 'unisci', 'materiale', 'raccolta'))
    FIBRA = materiale('valkyrie_fibra_dentro', (.045, .047, .052), .38, 0, .25)
    NERO = materiale('valkyrie_dentro_nero', (.011, .011, .012), .55)
    GOMMA = materiale('valkyrie_impugnatura', (.020, .020, .021), .72)
    STOFFA = materiale('valkyrie_stoffa', (.016, .015, .017), .95)
    CINTURA = materiale('valkyrie_cintura', (.024, .024, .026), .8)
    ALLUMINIO = materiale('valkyrie_alluminio', (.62, .62, .61), .34, .9)
    SCURO = materiale('valkyrie_viti', (.22, .22, .22), .35, .9)
    BIANCO = materiale('valkyrie_bianco', (.80, .80, .78), .5)
    GRIGIO = materiale('valkyrie_ghiera', (.40, .40, .39), .45, .2)
    LIMA = materiale('valkyrie_scritta_lime', (.55, .80, .02), .5, acceso=.35)
    ROSSO = materiale('valkyrie_dentro_rosso', (.72, .012, .010), .3, .2)
    GIALLO = materiale('valkyrie_dentro_giallo', (.85, .58, .01), .4)
    BLU = materiale('valkyrie_dentro_blu', (.012, .10, .62), .35)
    VIOLA = materiale('valkyrie_dentro_viola', (.42, .01, .36), .35)
    ARANCIO = materiale('valkyrie_dentro_arancio', (.83, .22, .008), .32, 0, .5)
    ORO = materiale('valkyrie_dentro_oro', (.62, .40, .14), .4, .6)
    KEVLAR = materiale('valkyrie_kevlar', (.62, .43, .045), .65)
    SPECCHIO = materiale('valkyrie_specchio', (.75, .78, .80), .04, 1)
    BUIO = materiale('valkyrie_schermo', (.003, .004, .006), .12, 0, .6)
    RIQUADRO = materiale('valkyrie_schermo_riquadro', (.016, .022, .034), .3, acceso=.6)
    L = {k: materiale('valkyrie_luce_' + k, c, .4, acceso=f) for k, c, f in (('bianca', (.85, .88, .90), 1.1), ('verde', (.03, .80, .12), 1.3), ('gialla', (.95, .62, .02), 1.2), ('viola', (.50, .10, .85), 1.5),
                                                                             ('azzurra', (.10, .50, .95), 1.3), ('spia_rossa', (.90, .02, .015), 1.3), ('spenta', (.20, .22, .26), .5))}
    # trama della fibra: la stessa della Ferrari
    qui = M['QUI']
    posti = [os.path.join(qui, 'textures', 'gt-carbonio.png')]
    nodi = FIBRA.node_tree
    t = next((n for n in nodi.nodes if n.type == 'TEX_IMAGE'), None) or nodi.nodes.new('ShaderNodeTexImage')
    t.image = bpy.data.images.load(os.path.abspath(next(p for p in posti if os.path.exists(p))), check_existing=True)
    nodi.links.new(t.outputs['Color'], next(n for n in nodi.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'])

    def trama(o, lato=.036):  # la fibra si stende su ogni faccia secondo il verso in cui guarda
        me = o.data
        uv = me.uv_layers.get('trama') or me.uv_layers.new(name='trama')
        for f in me.polygons:
            k = max(range(3), key=lambda i: abs(f.normal[i]))
            a, b = ((1, 2), (0, 2), (0, 1))[k]
            for i in f.loop_indices:
                p = me.vertices[me.loops[i].vertex_index].co
                uv.data[i].uv = (p[a] / lato, p[b] / lato)

    def crea(nome, V_, F_, mat, gradi=38):  # senza fondere i punti: qui ci sono lettere e spessori sotto al mezzo millimetro
        me = bpy.data.meshes.new('valkyrie_int_' + nome)
        me.from_pydata([tuple(p) for p in V_], [], [tuple(f) for f in F_])
        me.shade_smooth()
        me.set_sharp_from_angle(angle=math.radians(gradi))
        me.materials.append(mat)
        o = bpy.data.objects.new('valkyrie_int_' + nome, me)
        o.location.x = M['ACCANTO']
        raccolta.objects.link(o)
        return o

    PEZZI = {}

    def metti(nome, mat, *pezzi):
        PEZZI.setdefault((nome, mat.name), (mat, []))[1].extend(pezzi)

    # scritte: lettere solide, sempre nitide; Arial sul computer, Liberation (stesse misure) altrove
    carattere = None
    for p in (r'C:\Windows\Fonts\arialbd.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'):
        if os.path.exists(p):
            carattere = bpy.data.fonts.load(p, check_existing=True)
            break
    lettere = {}

    def scritta(nome, mat, T, testo, u, v, alto, h=.0003, largo=None, come='m', gira=0):  # alto = altezza delle maiuscole
        if testo not in lettere:
            c = bpy.data.curves.new('_scritta', 'FONT')
            c.body, c.size, c.resolution_u = testo, 1, 2
            if carattere:
                c.font = carattere
            o = bpy.data.objects.new('_scritta', c)
            bpy.context.scene.collection.objects.link(o)
            bpy.context.view_layer.update()
            me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
            lettere[testo] = (np.array([q.co[:2] for q in me.vertices]), [tuple(f.vertices) for f in me.polygons])
            bpy.data.objects.remove(o)
            bpy.data.curves.remove(c)
            bpy.data.meshes.remove(me)
        P, F = lettere[testo]
        k = alto / .716
        x0, x1 = P[:, 0].min(), P[:, 0].max()
        sx = min(k, largo / (x1 - x0)) if largo else k
        q = np.c_[(P[:, 0] - {'m': (x0 + x1) / 2, 's': x0, 'd': x1}[come]) * sx, P[:, 1] * k - alto / 2]
        a = math.radians(gira)
        SCRITTE.setdefault((nome, mat.name), (mat, []))[1].append((np.array([T(u + x * math.cos(a) - y * math.sin(a), v + x * math.sin(a) + y * math.cos(a), h) for x, y in q]), F))

    SCRITTE = {}
    # pareti vere della cabina, per non uscire mai
    me = {n: next(o for o in raccolta.objects if o.name.split('.')[0] == 'valkyrie_' + n) for n in ('vasca', 'cielo', 'pelle', 'vetro', 'vetro_bordo')}
    muri = [BVHTree.FromPolygons([v.co[:] for v in o.data.vertices], [p.vertices[:] for p in o.data.polygons]) for o in me.values()]

    def lontano(a, d):
        return min((h[3] for h in (b.ray_cast(Vector(a), Vector(d).normalized(), 3) for b in muri) if h[0]), default=3)

    def muro(y, z):
        return min(lontano((0, y, z), (1, 0, 0)), .6)

    for n in ('vasca', 'cielo'):  # fianchi, fondo e tetto in fibra a vista
        me[n].data.materials.clear()
        me[n].data.materials.append(FIBRA)
        trama(me[n])

    # --- RIPIANO sotto al parabrezza: panno nero, orlo in fibra, due bocche a D
    def quota_r(y):
        return float(np.interp(y, (-1.36, -1.25, -1.10, -.95, -.80), (.606, .634, .664, .686, .696)))

    def orlo(x):  # bordo verso il pilota
        return -.838 - .030 * math.exp(-((x + .06) / .16) ** 2) + .030 * math.exp(-((abs(x) - .42) / .05) ** 2)

    ys = np.linspace(-1.36, orlo(.40), 30)
    destro_ = [(muro(y, quota_r(y)) - .005, y) for y in ys]
    xs = np.linspace(destro_[-1][0], -destro_[-1][0], 44)
    giro = np.array(destro_ + [(x, orlo(x)) for x in xs[1:-1]] + [(-x, y) for x, y in destro_[::-1]])
    fori = [np.array([(x0 + (-.030 if k in (0, 1) else .018 * math.cos(a)) * 1.3, y0 + (.022 * (1 if k == 0 else -1) if k in (0, 1) else .022 * math.sin(a)))
                      for k, a in [(0, 0), (1, 0)] + [(2, q) for q in np.linspace(-math.pi / 2, math.pi / 2, 13)]]) for x0, y0 in ((.040, -1.085), (-.020, -.945))]
    G = np.stack(np.meshgrid(np.arange(-.45, .451, .022), np.arange(-1.36, -.78, .022)), -1).reshape(-1, 2)
    G = G[dentro(G, [giro * [.985, 1]])]
    G = np.array([p for p in G if min(np.hypot(*(np.vstack([giro, *fori]) - p).T)) > .008])
    P2, E, k = [], [], 0
    for g in (giro, *fori):
        P2 += [Vector(p) for p in g]
        E += [(k + i, k + (i + 1) % len(g)) for i in range(len(g))]
        k += len(g)
    v, _, f, *_ = delaunay_2d_cdt(P2 + [Vector(p) for p in G], E, [], 0, 1e-6)
    v, f = np.array([tuple(a) for a in v]), np.array(f)
    f = f[dentro(v[f].mean(1), [giro, *fori])]
    su = np.c_[v, [quota_r(y) for y in v[:, 1]]]
    n = len(v)
    lati = [(k0 + i, k0 + (i + 1) % m) for k0, m in zip(np.cumsum([0, len(giro), len(fori[0])]), (len(giro), len(fori[0]), len(fori[1]))) for i in range(m)]
    metti('ripiano', STOFFA, (np.vstack([su, su - [0, 0, .006]]), [tuple(int(i) for i in a) for a in f] + [tuple(int(i) + n for i in a[::-1]) for a in f] + [(a, b, b + n, a + n) for a, b in lati]))
    metti('ripiano_orlo', FIBRA, tubo([(x, orlo(x) + .002, quota_r(orlo(x)) - .004) for x in xs[1:-1:2]], .0075, 12))
    for g in fori:  # bordo e fondo delle bocche
        metti('ripiano_bocche', NERO, tubo([(x, y, quota_r(y) + .0005) for x, y in np.vstack([g, g[:1]])], .0022, 8, morbido=False))
        c = g.mean(0)
        metti('ripiano_condotti', KEVLAR, scatola((c[0] - .045, c[1] - .030, quota_r(c[1]) - .050), (c[0] + .040, c[1] + .030, quota_r(c[1]) - .040), .003))
    metti('cablaggi', NERO, tubo([(x, orlo(x) + .012, quota_r(orlo(x)) - .012) for x in np.linspace(.39, -.08, 9)], .0035, 8))

    # --- PARATIA della plancia, aperta davanti alle gambe del pilota
    yp = -.868
    A = Piano((0, yp, 0))
    zs = np.linspace(.30, .672, 14)
    alte = np.linspace(.47, .672, 8)
    sagoma = [(.030, .300)] + [(muro(yp, z) - .004, z) for z in zs] + [(-muro(yp, z) + .004, z) for z in alte[::-1]] + [(-.352, .470), (-.350, .540), (-.338, .575), (-.310, .592), (-.100, .592), (-.072, .575), (-.060, .540), (-.050, .300)]
    metti('plancia', FIBRA, estruso(A, sagoma, 0, .008, 0))
    arco = [(.056, .36), (.060, .47), (.066, .540), (.082, .572), (.112, .588), (.205, .592), (.298, .588), (.330, .572), (.344, .540), (.350, .480)]
    metti('paragambe', STOFFA, tubo([(x, yp + .020, z) for x, z in arco], .017, 18))
    metti('paragambe_kevlar', KEVLAR, tubo([(x, yp + .020, z) for x, z in ((.300, .5875), (.318, .580), (.332, .568))], .0178, 18))

    # --- VOLANTE: sei palette, schermo in mezzo, tasti tondi ai lati, quattro selettori sotto
    V = Piano(*VOLANTE)
    meta = [(0, .0785), (.030, .0775), (.060, .0740), (.082, .0690), (.096, .0665), (.112, .0625), (.120, .0520), (.114, .0390), (.096, .0270), (.084, .0130), (.0795, -.010), (.0785, -.056), (.072, -.076), (.050, -.100), (.034, -.1120), (.014, -.1140)]
    tutto = meta + [(-u, w) for u, w in meta[:0:-1]]
    metti('volante', FIBRA, estruso(V, chiuso(tutto, .005), -.026, 0, .0025))
    faccia = [(0, .0745), (.060, .0700), (.0820, .0655), (.0770, .040), (.0755, -.056), (.0690, -.0735), (.0315, -.1030), (.012, -.1045)]
    metti('volante_faccia', NERO, estruso(V, chiuso(faccia + [(-u, w) for u, w in faccia[:0:-1]], .005), -.001, .0018, .0006))
    metti('volante_cornice', BUIO, estruso(V, rotondo(-.0575, -.0375, .0575, .0365, .0025), .0010, .0034, .0005))
    metti('volante_schermo', BUIO, estruso(V, rotondo(-.0540, -.0340, .0540, .0330, .0010), .0030, .0038, 0))
    scritta('volante_scritte', BIANCO, V, 'BINOTTOLAND', 0, .0475, .0078, .0021)
    for i in range(10):  # luci del cambio e due gruppi di spie
        u = -.0495 + .011 * i
        metti('volante_luci', L['verde'] if i < 4 else L['spia_rossa'] if i < 8 else L['azzurra'], tornito(V, u, .0655 - .9 * u * u, [(.0021, .001), (.0021, .0026), (.0013, .0032)], 12))
    for s in (1, -1):
        for a, b in ((.0665, .0590), (.0735, .0600), (.0700, .0530)):
            metti('volante_luci', L['gialla'], tornito(V, s * a, b, [(.0017, .001), (.0017, .0024), (.0010, .0029)], 10))
    TASTI = ((.1060, .0505), (.0860, .0420), (.0705, .0250), (.0665, .0030), (.0665, -.0190), (.0665, -.0410))
    for s, nomi in ((-1, ('OK', 'RAD', 'FLASH', 'DRINK', '>', '-')), (1, ('MODE', 'PIT', 'WIP', 'FCY', '<', '+'))):
        Q = np.array([(s * u * 1.02 if u < .07 else s * u, w) for u, w in TASTI])
        c = tesa(Q, .004)
        d = np.gradient(c, axis=0)
        d = np.c_[-d[:, 1], d[:, 0]] / np.linalg.norm(d, axis=1)[:, None]
        testa = lambda p, a0, c=c, d=d: [(p[0] + .0105 * math.cos(a), p[1] + .0105 * math.sin(a)) for a in np.linspace(a0, a0 - math.pi, 9)[1:-1]]  # noqa: E731
        a1 = math.atan2(*d[-1][::-1])
        a0 = math.atan2(*-d[0][::-1])
        metti('volante_guscio', NERO, estruso(V, [tuple(p) for p in c + d * .0105] + testa(c[-1], a1) + [tuple(p) for p in (c - d * .0105)[::-1]] + testa(c[0], a0), -.004, .0062, .0018))
        for t, (u, w) in zip(nomi, Q):
            metti('volante_ghiere', GRIGIO, anello(V, u, w, .0056, .0078, .0055, .0082, 28))
            metti('volante_tasti', NERO, tornito(V, u, w, [(.0054, .005), (.0054, .0088), (.0046, .0094)], 24))
            if t in '<>':
                k = 1 if t == '>' else -1
                metti('volante_tasti_segni', BIANCO, estruso(V, [(u + k * a, w + b) for a, b in ((.0034, 0), (0, .0032), (0, .0013), (-.0032, .0013), (-.0032, -.0013), (0, -.0013), (0, -.0032))], .0094, .0097, 0))
            elif t in '+-':
                metti('volante_tasti_segni', BIANCO, estruso(V, rotondo(u - .0032, w - .0008, u + .0032, w + .0008, .0003, 1), .0094, .0097, 0), *([estruso(V, rotondo(u - .0008, w - .0032, u + .0008, w + .0032, .0003, 1), .0094, .00975, 0)] if t == '+' else []))
            else:
                scritta('volante_scritte', BIANCO, V, t, u, w, .0024 if len(t) < 4 else .0019, .0096, .0082)
        for a, b in zip(Q[1:-1], Q[2:]):  # tacche fra un tasto e l'altro
            m = (a + b) / 2
            metti('volante_tacche', GOMMA, estruso(V, rotondo(m[0] - .0045, m[1] - .0016, m[0] + .0045, m[1] + .0016, .0008, 2), .005, .0074, .0005))
        # impugnatura, aperta fra il guscio e la razza
        presa = [(.1060, .0530, .0125), (.1230, .0450, .0150), (.1375, .0230, .0160), (.1450, -.0080, .0162), (.1455, -.0420, .0162), (.1390, -.0760, .0160), (.1260, -.1030, .0152), (.1060, -.1170, .0135), (.0820, -.1120, .0105), (.0580, -.0960, .0080)]
        metti('volante_presa', GOMMA, tubo([V(s * u, w, -.011) for u, w, _ in presa[1:8]], [r for *_, r in presa[1:8]], 20, passo=.006, schiaccia=.82, su=V.n))
        metti('volante_razze', FIBRA, tubo([V(s * u, w, -.012) for u, w, _ in presa[7:]], [r * 1.02 for *_, r in presa[7:]], 16, passo=.006, schiaccia=.7, su=V.n))
        metti('volante_razze', FIBRA, tubo([V(s * .140, -.022, -.011), V(s * .112, -.024, -.010), V(s * .078, -.024, -.010)], [.0105, .0090, .0120], 16, passo=.006, schiaccia=.75, su=V.n))
        # spalla nera col rullo e il tasto per il pollice
        spalla = [(.098, .040), (.116, .053), (.1315, .044), (.1400, .026), (.1355, .012), (.1230, .010), (.1120, .022)]
        metti('volante_spalla', NERO, estruso(V, chiuso([(s * u, w) for u, w in spalla], .004), -.010, .0052, .002))
        R = Piano(V(s * .1180, .0330, .002), 0, VOLANTE[2])
        g = math.radians(s * -28)
        rullo = lambda a, r, cg=math.cos(g), sg=math.sin(g), R=R: (lambda u, v, h, a=a: R(u * cg - v * sg, u * sg + v * cg, h))  # noqa: E731
        metti('volante_rulli', ROSSO if s < 0 else VIOLA, *[estruso(rullo(0, 0), rotondo(-.0095 + .0040 * k, -.0036, -.0066 + .0040 * k, .0036, .0009, 2), .001, .0068 - .0004 * (k - 2) ** 2, .0008) for k in range(5)])
        metti('volante_tasti', NERO, tornito(V, s * .1275, .0215, [(.0062, .003), (.0062, .0066), (.0054, .0072)], 24))
        scritta('volante_scritte', BIANCO, V, 'LAT' if s < 0 else 'MIG', s * .1275, .0215, .0027, .0074)
        # rotella sulla razza
        zw = -.0240
        denti = []
        for k in range(18):
            a = 2 * math.pi * k / 18
            p = [V(s * (.0865 + x), zw + r * math.cos(a + b), -.004 + r * math.sin(a + b)) for x in (-.0045, .0045) for r, b in ((.0118, -.115), (.0132, -.06), (.0132, .06), (.0118, .115))]
            denti.append((np.array(p), [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]))
        fianco = Piano(V(s * .0865, zw, -.004), 0, 0)
        fianco.r, fianco.s, fianco.n = V.s, V.n, -V.r
        metti('volante_rotelle', GIALLO if s < 0 else BLU, *denti, tornito(fianco, 0, 0, [(.0119, -.0042), (.0119, .0042)], 36))
        scritta('volante_scritte', BIANCO, V, 'LONG' if s < 0 else 'TRIM', s * .1085, -.0240, .0030, -.0026)
        # tre palette per lato dietro al volante
        for a, b, h in ((.030, .004, -.040), (-.014, -.040, -.040), (-.058, -.086, -.044)):
            metti('volante_palette', FIBRA, estruso(V, [(s * u, w) for u, w in ((.050, a - .004), (.118, a), (.128, a - .006), (.128, b + .006), (.118, b), (.050, b + .004))], h, h + .0022, .0006))
            metti('volante_palette_attacchi', SCURO, estruso(V, rotondo(*sorted((s * .064, s * .050))[:1], (a + b) / 2 - .008, max(s * .064, s * .050), (a + b) / 2 + .008, .002), h + .0018, -.024, .001))
    # targhetta a cuneo col nome, al posto delle ali
    metti('volante_targa', NERO, estruso(V, chiuso([(-.0330, -.0430, 1), (.0330, -.0430, 1), (.0110, -.0665), (0, -.0690), (-.0110, -.0665)], .003), .001, .0062, .0016))
    scritta('volante_scritte', BIANCO, V, 'BINOTTO', 0, -.0495, .0052, .0064)
    for k in range(3):
        metti('volante_targa_segni', L['bianca'] if k == 1 else LIMA, estruso(V, [(-.0068 + .0048 * k, -.0610), (-.0040 + .0048 * k, -.0610), (-.0018 + .0048 * k, -.0555), (-.0046 + .0048 * k, -.0555)], .0062, .0066, 0))
    for s in (1, -1):
        metti('volante_listelli', FIBRA, estruso(V, rotondo(*sorted((s * .036, s * .057))[:1], -.0420, max(s * .036, s * .057), -.0385, .0012, 2), .0015, .0036, .0006))
    for nome, u, w, r, gira in (('MAP', -.0415, -.0690, .0098, -35), ('MULTI', -.0190, -.0880, .0098, 30), ('BB', .0190, -.0880, .0088, 0), ('PPU', .0415, -.0690, .0098, 35)):
        metti('volante_selettori_ghiera', GRIGIO if nome != 'MULTI' else BUIO, anello(V, u, w, r, r + .0011, .0015, .0030, 36))
        metti('volante_selettori', NERO, tornito(V, u, w, [(r - .0004, .0015), (r - .0006, .0060), (r - .0016, .0070)], 36))
        if nome == 'BB':
            metti('volante_selettori_perno', ALLUMINIO, tornito(V, u, w, [(.0042, .006), (.0042, .0128), (.0034, .0138)], 24, 8, .9))
        else:
            a = math.radians(gira)
            K = lambda x, y, h, u=u, w=w, a=a: V(u + x * math.cos(a) - y * math.sin(a), w + x * math.sin(a) + y * math.cos(a), h)  # noqa: E731
            metti('volante_selettori', NERO, estruso(K, chiuso([(-.0034, r - .002), (.0034, r - .002), (.0042, 0), (.0034, -r + .002), (-.0034, -r + .002), (-.0042, 0)], .002), .006, .0122, .0014))
            metti('volante_selettori_segno', BIANCO, estruso(K, rotondo(-.0005, r - .0062, .0005, r - .0026, .0002, 1), .0122, .0125, 0))
            scritta('volante_scritte', BIANCO, K, nome, 0, -.0010, .0021, .0124, .0076)
        if nome == 'MULTI':
            for k, m in enumerate((L['spia_rossa'], ARANCIO, BIANCO, BLU, L['azzurra'], BIANCO, L['verde'], GIALLO, ARANCIO, BIANCO, L['verde'], BIANCO)):
                metti('volante_selettori_colori', m, anello(V, u, w, r + .0008, r + .0030, .0016, .0026, 5, 90 + 30 * k + 1.5, 119 + 30 * k - .5))
    metti('volante_viti', SCURO, *[tornito(V, s * u, w, [(.0017, .001), (.0017, .0026), (.0013, .0030)], 12) for s in (1, -1) for u, w in ((.0610, -.0480), (.0300, -.0995))])
    # quel che mostra lo schermo
    Z = .0040

    def casella(u0, v0, u1, v1, T=V, h=Z, nome='volante_schermo_riquadri'):
        metti(nome, RIQUADRO, estruso(T, rotondo(u0, v0, u1, v1, .0009, 2), h - .0002, h + .0001, 0))

    def dati(t, u, v, alto, c='bianca', come='m', T=V, h=Z, nome='volante_schermo_dati', largo=None):
        scritta(nome, L[c], T, t, u, v, alto, h + .0002, largo, come)
    dati('6', 0, .0125, .0230)
    dati('287', 0, -.0095, .0072, 'azzurra')
    dati('km/h', 0, -.0165, .0024, 'spenta')
    for u0, v0, t, q, c in ((-.0525, .0160, 'LAP', '3:28.416', 'bianca'), (-.0525, .0010, 'BEST', '3:26.905', 'viola'), (-.0525, -.0140, 'FUEL', '42.6 L', 'gialla'), (.0165, .0160, 'DELTA', '-0.214', 'verde'), (.0165, .0010, 'STINT', 'LAP 9', 'bianca'), (.0165, -.0140, 'BRAKE', '54.2 %', 'gialla')):
        casella(u0, v0, u0 + .0360, v0 + .0135)
        dati(t, u0 + .0016, v0 + .0113, .0018, 'spenta', 's')
        dati(q, u0 + .0180, v0 + .0049, .0052, c, largo=.032)
    for k, (t, q, c) in enumerate((('TC', '4', 'azzurra'), ('MAP', '2', 'gialla'), ('DIFF', '5', 'verde'), ('OIL', '108', 'bianca'), ('H2O', '92', 'bianca'), ('TYRE', '1.84', 'bianca'))):
        u0 = -.0525 + .01765 * k
        casella(u0, -.0320, u0 + .0162, -.0195)
        dati(t, u0 + .0081, -.0216, .0017, 'spenta')
        dati(q, u0 + .0081, -.0270, .0045, c)
    # piantone, sgancio rapido, staffa chiara a X
    a, b = Vector(V(0, 0, -.024)), Vector(V(0, 0, -.235))
    metti('piantone', SCURO, tubo([a, a.lerp(b, .16)], .029, 32), tubo([a.lerp(b, .22), b], .0165, 24))
    metti('piantone_sgancio', GIALLO, tubo([a.lerp(b, .16), a.lerp(b, .22)], .032, 32))
    S = Piano((XP, -.846, .648), 0, 6)
    for g in (1, -1):
        croce = [(-.060, g * .034), (-.046, g * .040), (.060, -g * .034), (.046, -g * .040)]
        metti('piantone_staffa', ALLUMINIO, estruso(S, croce if g < 0 else croce[::-1], .002, .012, .001))
    metti('piantone_staffa', ALLUMINIO, estruso(S, rotondo(-.064, .026, .064, .040, .005), 0, .010, .001), estruso(S, rotondo(-.064, -.040, .064, -.026, .005), 0, .010, .001), tornito(S, 0, 0, [(.026, 0), (.026, .020), (.023, .023)], 32))
    metti('piantone_viti', SCURO, *[tornito(S, x, y, [(.0052, .009), (.0052, .014), (.0038, .0148)], 6) for x in (-.054, .054) for y in (-.033, .033)])

    # --- COMANDI A SINISTRA: quattro manopole chiare col giro lime
    C = Piano((.392, -.752, .600), -34, 8)
    metti('comandi_sinistra', NERO, estruso(C, rotondo(-.050, -.072, .050, .066, .012), -.016, .002, .002))
    metti('comandi_sinistra_supporto', ALLUMINIO, estruso(C, rotondo(-.050, .058, .050, .080, .010), -.018, -.006, .001))
    for t, u, w, k in (('OVERRIDE', -.024, .036, 30), ('BEACON', .024, .044, 0), ('VOLUME', -.022, -.006, 40), ('FAN', -.016, -.046, None)):
        if k is None:
            metti('comandi_manopole', GRIGIO, tornito(C, u, w, [(.0125, .002), (.0125, .016), (.0105, .018)], 48, 12, .92))
            metti('comandi_scritte', LIMA, anello(C, u, w, .0150, .0172, .0019, .0026, 30, -20, 200), estruso(C, [(u + .0215, w - .004), (u + .0105, w - .004), (u + .0160, w - .0125)], .0019, .0026, 0))
        else:
            metti('comandi_manopole', ALLUMINIO, tornito(C, u, w, [(.0125, .002), (.0125, .006), (.0115, .007)], 32))
            a = math.radians(k)
            K = lambda x, y, h, u=u, w=w, a=a: C(u + x * math.cos(a) - y * math.sin(a), w + x * math.sin(a) + y * math.cos(a), h)  # noqa: E731
            metti('comandi_manopole', ALLUMINIO, estruso(K, rotondo(-.0048, -.0118, .0048, .0118, .003), .006, .020, .0012))
            metti('comandi_segni', NERO, estruso(K, rotondo(-.0007, .003, .0007, .0108, .0003, 1), .0199, .0204, 0))
            metti('comandi_scritte', LIMA, anello(C, u, w, .0150, .0163, .0019, .0026, 40), )
        for q in (rotondo(u - .0165, w - .0245, u + .0165, w - .0172, .001, 1),):
            metti('comandi_scritte', LIMA, estruso(C, q, .0019, .0024, 0))
            metti('comandi_sinistra', NERO, estruso(C, rotondo(u - .0158, w - .0238, u + .0158, w - .0179, .0006, 1), .0020, .0026, 0))
        scritta('comandi_scritte', LIMA, C, t, u, w - .0209, .0036, .0028, .029)

    # --- A DESTRA: cassetta con MASTER e FIRE, tastiera, leve delle barre
    D = Piano((-.062, -.795, .648), 10, 12)
    metti('cassetta', NERO, estruso(D, chiuso([(-.104, -.040, 1), (.104, -.040, 1), (.104, .030), (.080, .040), (-.050, .040), (-.104, .036, 1)], .006), -.050, 0, .003))
    chiave = [(-.096, .030), (-.056, .030), (-.056, .004)] + [(-.076 + .020 * math.cos(a), .004 + .020 * math.sin(a)) for a in np.linspace(0, -math.pi, 15)] + [(-.096, .004)]
    interno = [(-.076 + (x + .076) * .90, .006 + (y - .006) * .90) for x, y in chiave]
    metti('cassetta_lime', LIMA, estruso(D, chiave, 0, .0006, 0))
    metti('cassetta', NERO, estruso(D, interno, .0004, .0010, 0))
    metti('cassetta_lime', LIMA, estruso(D, rotondo(-.0940, .0215, -.0580, .0285, .0006, 1), .0009, .0012, 0))
    scritta('cassetta_scritte', NERO, D, 'MASTER', -.076, .0250, .0046, .0014, .032)
    metti('cassetta_interruttore', SCURO, tornito(D, -.076, .002, [(.0115, .0008), (.0115, .004), (.0100, .006)], 28))
    metti('cassetta_interruttore', ALLUMINIO, tubo([D(-.076, .002, .005), D(-.073, .007, .024)], [.0026, .0034], 12, passo=.004), sfera(D(-.073, .007, .024), .0044))
    for k, t in enumerate(('OFF', 'P1', 'P2')):
        metti('cassetta_caselle', BUIO, estruso(D, rotondo(-.0505, .0120 - .0155 * k, -.0365, .0250 - .0155 * k, .001, 2), 0, .0008, 0))
        scritta('cassetta_scritte', BIANCO, D, t, -.0435, .0185 - .0155 * k, .0048, .0010, .0118)
    for m, k, h in ((BIANCO, 1, .0006), (BLU, .78, .0010)):
        metti('cassetta_triangolo', m, estruso(D, [(-.060 + .0130 * k * math.cos(a), -.0285 + .0130 * k * math.sin(a)) for a in (math.pi / 2, math.pi * 7 / 6, math.pi * 11 / 6)], 0, h, 0))
    metti('cassetta_triangolo', ROSSO, estruso(D, [(-.0592, -.0225), (-.0630, -.0290), (-.0604, -.0290), (-.0608, -.0338), (-.0568, -.0268), (-.0596, -.0268)], .0009, .0014, 0))
    for m, k, h in ((BIANCO, 0, .0006), (ROSSO, .0014, .0010)):
        metti('cassetta_fuoco', m, estruso(D, rotondo(.008 + k, -.006 + k, .046 - k, .034 - k, .003), 0, h, 0))
    scritta('cassetta_scritte', BIANCO, D, 'FIRE', .0265, .0265, .0072, .0012, .030)
    metti('cassetta_fuoco', BIANCO, tornito(D, .006, -.0230, [(.0100, 0), (.0100, .0006)], 32))
    metti('cassetta_fuoco', ROSSO, anello(D, .006, -.0230, .0082, .0094, .0005, .0010, 32))
    scritta('cassetta_scritte', ROSSO, D, 'E', .006, -.0230, .0095, .0010)
    metti('cassetta_pomello', ROSSO, tornito(D, .0330, .0060, [(.0085, 0), (.0070, .012), (.0085, .022), (.0165, .034), (.0165, .038), (.0135, .0385), (.0085, .030), (.0060, .0295), (.0060, .0355), (.0045, .0365)], 36))
    metti('cassetta_viti', SCURO, *[tornito(D, x, y, [(.0035, 0), (.0035, .0020), (.0027, .0026)], 16) for x, y in ((-.098, -.034), (.098, -.034), (.094, .024), (.066, .034))])
    T = Piano((-.014, -.812, .508), 10, 6)
    metti('tastiera', NERO, estruso(T, rotondo(-.0420, -.0790, .0350, .0790, .008), -.046, .0060, .0025))
    metti('tastiera_targa', BUIO, estruso(T, rotondo(-.0375, -.044, -.0270, .044, .001, 2), .0055, .0066, 0))
    scritta('tastiera_scritte', BIANCO, T, 'BINOTTOLAND', -.0322, 0, .0062, .0068, .080, gira=-90)
    KT = (('TC', 'OFF'), ('FP',), ('WET', 'TYRES'), ('RAIN', 'LIGHT'), ('FRONT',), ('CABIN',), ('1', 'RESET'), ('2', 'RESET'), ('R',), ('N',))
    for k, t in enumerate(KT):
        u, w = -.0115 + .0290 * (k % 2), .0600 - .0300 * (k // 2)
        metti('tastiera_cornici', GRIGIO, estruso(T, rotondo(u - .0108, w - .0108, u + .0108, w + .0108, .0020, 3), .0055, .0082, .0005))
        metti('tastiera_tasti', NERO, estruso(T, rotondo(u - .0090, w - .0090, u + .0090, w + .0090, .0012, 2), .0070, .0092, .0005))
        if t[0] in ('R', 'N', 'FP'):
            scritta('tastiera_scritte', L['bianca'], T, t[0], u, w, .0092 if len(t[0]) < 2 else .0066, .0095)
        elif t[0] in '12':
            scritta('tastiera_scritte', L['bianca'], T, t[0], u, w + .0028, .0062, .0095)
            scritta('tastiera_scritte', L['bianca'], T, t[1], u, w - .0048, .0032, .0095, .0150)
        elif len(t) == 2:
            for j in (0, 1):
                scritta('tastiera_scritte', L['bianca'], T, t[j], u, w + (.0030, -.0030)[j], .0042 if k else .0050, .0095, .0152)
        else:
            scritta('tastiera_scritte', L['bianca'], T, t[0], u, w - .0055, .0030, .0095, .0150)
            if t[0] == 'CABIN':  # ventola
                for a in (math.pi / 4 + math.pi / 2 * j for j in range(4)):
                    metti('tastiera_simboli', L['bianca'], estruso(T, chiuso([(u + .0005 * math.cos(a), w + .0022 + .0005 * math.sin(a)), (u + .0034 * math.cos(a - .45), w + .0022 + .0034 * math.sin(a - .45)), (u + .0048 * math.cos(a), w + .0022 + .0048 * math.sin(a)), (u + .0034 * math.cos(a + .35), w + .0022 + .0034 * math.sin(a + .35))], .0012), .0092, .0095, 0))
            else:  # vetro con l'aria calda
                metti('tastiera_simboli', L['bianca'], anello(T, u, w - .0042, .0098, .0108, .0092, .0095, 14, 42, 138), anello(T, u, w - .0042, .0042, .0050, .0092, .0095, 10, 42, 138), *[estruso(T, [(u + x - .0005, w - .0015), (u + x + .0005, w - .0015), (u + x + .0005, w + .0035), (u + x + .0012, w + .0035), (u + x, w + .0050), (u + x - .0012, w + .0035), (u + x - .0005, w + .0035)], .0092, .0095, 0) for x in (-.0032, 0, .0032)])
    metti('leve_targhe', BUIO, estruso(T, rotondo(.0360, -.0790, .0455, .0790, .0015, 2), .002, .0050, .0005))
    metti('leve_rosso', ROSSO, estruso(T, rotondo(.0365, -.0205, .0450, .0250, .0010, 2), .0048, .0054, 0))
    for testo, su_, m in (('STIFF', .0720, LIMA), ('FRONT', .0190, BIANCO), ('SOFT', -.0440, LIMA)):
        for j, c in enumerate(testo):
            scritta('leve_scritte', m, T, c, .0408, su_ - .0086 * j, .0062, .0057)
    metti('leve_targhe', BUIO, estruso(T, rotondo(.0690, -.0700, .0800, .0480, .0015, 2), -.006, -.003, .0005), estruso(T, rotondo(.0460, -.0790, .1240, .0790, .004, 2), -.030, -.024, .001))
    for k in range(11):
        scritta('leve_scritte', LIMA, T, str(k + 1), .0745, -.0650 + .0104 * k, .0050, -.0027, .0085)
    metti('leve_arb', BLU, estruso(T, rotondo(.1040, .0560, .1130, .0785, .0010, 2), -.0245, -.0225, 0))
    for j, c in enumerate('ARB'):
        scritta('leve_scritte', LIMA, T, c, .1085, .0735 - .0068 * j, .0050, -.0222)
    for u, m, alza in ((.0590, ROSSO, 0), (.0960, BLU, .008)):  # settore dentato, leva, pallina coi pallini
        denti = []
        for k in range(45):
            a = -1 + 2 * k / 44
            r = .0055 + (.0022 if k % 4 < 2 else 0)
            denti.append((u + .0030 - .010 * (1 - a * a), .052 * a - .010, r))
        profilo = [(x + r, y) for x, y, r in denti] + [(x - .0012, y) for x, y, r in denti[::-1]]
        metti('leve_settori', ALLUMINIO, estruso(T, profilo, -.010, -.004, .0006))
        metti('leve_settori', ALLUMINIO, *[tubo([T(u - .008, y, -.007), T(u + .020, y, -.007)], .0030, 12) for y in (-.0610,)])
        a, b = Vector(T(u - .004, -.030, -.020)), Vector(T(u + .003, .040 + alza, .022))
        metti('leve', SCURO, tubo([a, a.lerp(b, .62)], .0045, 16))
        metti('leve', ALLUMINIO, tubo([a.lerp(b, .60), a.lerp(b, .96)], .0068, 20), tubo([a.lerp(b, .74), a.lerp(b, .78)], .0078, 20))
        c = b + (b - a).normalized() * .008
        metti('leve_palline', ALLUMINIO, sfera(c, .0125, 32))
        for i in range(46):  # pallini sparsi in modo uguale sulla sfera
            z = 1 - 2 * (i + .5) / 46
            g = math.pi * (1 + 5 ** .5) * i
            d = Vector((math.sqrt(1 - z * z) * math.cos(g), math.sqrt(1 - z * z) * math.sin(g), z))
            q = Piano((0, 0, 0))
            q.c, q.n = c + d * .0124, d
            q.r = d.orthogonal().normalized()
            q.s = d.cross(q.r)
            metti('leve_pallini', m, tornito(q, 0, 0, [(.0016, -.0003), (.0016, .00025)], 10))

    # --- SCHERMO DEI TEMPI, girato dritto verso gli occhi, con la telecamera accanto
    cs = Vector((-.118, -.812, .768))
    d = OCCHI - cs
    Q = Piano(cs, math.degrees(math.atan2(d.x, d.y)), math.degrees(math.atan2(d.z, math.hypot(d.x, d.y))))
    metti('tempi_cassa', NERO, estruso(Q, rotondo(-.0790, -.0500, .0790, .0500, .005), -.020, 0, .002))
    metti('tempi_vetro', BUIO, estruso(Q, rotondo(-.0700, -.0420, .0700, .0420, .002, 3), -.001, .0008, 0))
    metti('tempi_barra', NERO, estruso(Q, rotondo(-.0980, -.0540, -.0800, .0540, .002, 3), -.014, .002, .0015))
    metti('tempi_barra_punti', ORO, *[tornito(Q, -.0890, -.0440 + .0126 * k, [(.0030, .0015), (.0030, .0026), (.0022, .0030)], 16) for k in range(8)])
    metti('tempi_viti', SCURO, *[tornito(Q, x, y, [(.0026, 0), (.0026, .0016), (.0018, .0021)], 14) for x in (-.0745, .0745) for y in (-.0455, .0455)])
    metti('tempi_staffa', SCURO, tubo([Q(0, -.046, -.014), (cs.x, cs.y - .012, quota_r(-.84) - .002)], .007, 16), tornito(lambda u, v, h: (cs.x + u, cs.y - .012 + v, quota_r(-.84) + h), 0, 0, [(.020, -.003), (.020, .003), (.016, .005)], 28))
    kw = {'T': Q, 'h': .0010, 'nome': 'tempi_dati'}
    metti('tempi_riquadri', L['azzurra'], estruso(Q, rotondo(-.0690, .0310, .0690, .0410, .0008, 1), .0008, .0010, 0))
    scritta('tempi_dati', BUIO, Q, 'RACELOGIC', -.0660, .0360, .0055, .0013, come='s')
    scritta('tempi_dati', BUIO, Q, 'GPS   REC', .0660, .0360, .0038, .0013, come='d')
    dati('LAP TIME', -.0660, .0255, .0030, 'spenta', 's', **kw)
    dati('1:52.47', -.0250, .0125, .0150, largo=.080, **kw)
    metti('tempi_riquadri', L['verde'], estruso(Q, rotondo(.0230, .0045, .0680, .0220, .0015, 2), .0008, .0010, 0))
    scritta('tempi_dati', BUIO, Q, '-0.21', .0455, .0132, .0100, .0013, .038)
    dati('DELTA', .0455, .0262, .0030, 'spenta', **kw)
    for u, t, q, c in ((-.0690, 'LAST', '3:28.41', 'bianca'), (-.0225, 'BEST', '3:26.90', 'viola'), (.0240, 'KM/H', '287', 'azzurra')):
        casella(u, -.0195, u + .0450, .0000, Q, .0010, 'tempi_riquadri')
        dati(t, u + .0225, -.0035, .0027, 'spenta', **kw)
        dati(q, u + .0225, -.0125, .0074, c, largo=.040, **kw)
    for k, (t, c) in enumerate((('SECTOR 1', 'verde'), ('SECTOR 2', 'viola'), ('SECTOR 3', 'gialla'), ('LAP 9', 'bianca'))):
        u = -.0690 + .0348 * k
        metti('tempi_riquadri', L[c], estruso(Q, rotondo(u, -.0400, u + .0336, -.0240, .0012, 2), .0008, .0010, 0))
        metti('tempi_vetro', BUIO, estruso(Q, rotondo(u + .0007, -.0393, u + .0329, -.0247, .0008, 2), .0009, .0011, 0))
        dati(t, u + .0168, -.0320, .0040, c, T=Q, h=.0012, nome='tempi_dati', largo=.028)
    zt = quota_r(-.85)
    O = Piano((.012, -.846, zt + .046), 18, 4)
    metti('telecamera', ORO, tornito(O, 0, 0, [(.0120, -.014), (.0130, .002), (.0120, .008)], 28))
    metti('telecamera', BUIO, tornito(O, 0, 0, [(.0100, .006), (.0088, .0095), (.0040, .0108)], 28))
    metti('telecamera_staffa', NERO, estruso(O, rotondo(-.0150, -.046, .0150, .010, .004), -.0175, -.0130, .001))
    metti('telecamera_cavo', ROSSO, tubo([O(.012, .002, -.006), O(.026, .004, -.008), O(.040, -.004, -.012), O(.050, -.020, -.016)], .0032, 10))

    # --- SEDILE su misura: guscio in fibra, panno nero
    sed = [(-.770, .402), (-.690, .382), (-.600, .336), (-.510, .276), (-.430, .242), (-.360, .238), (-.290, .272), (-.225, .345), (-.140, .455), (-.050, .566), (.010, .642), (.045, .700)]
    fianchi = np.array([(.090, .150, .165), (.105, .152, .170), (.135, .154, .176), (.150, .156, .180), (.150, .158, .183), (.145, .160, .186), (.135, .163, .192), (.130, .168, .200), (.160, .176, .212), (.190, .184, .222), (.165, .188, .226), (.120, .190, .226)])
    t = np.r_[0, np.cumsum(np.hypot(*np.diff(np.array(sed), axis=0).T))]
    w = np.linspace(0, t[-1], 64)
    c, q_ = cardinali(t, w) @ np.array(sed), cardinali(t, w) @ fianchi
    d = np.gradient(c, axis=0)
    N = np.c_[-d[:, 1], d[:, 0]] / np.linalg.norm(d, axis=1)[:, None]  # verso il pilota

    def guscio(dentro_, spesso, taglia):
        giri = []
        for (y, z), (ny, nz), (la, wb, wt) in zip(c, N, q_):
            la = la * taglia
            p = [(-wb * .5, 0), (-wb + .028, .002), (-wb + .008, .014), (-wb, .036), (-(wb * .7 + wt * .3), la * .45), (-(wb * .2 + wt * .8), la * .85), (-wt, la)]
            p = np.array(p[::-1] + [(0, 0)] + [(-a, b) for a, b in p])
            g = np.gradient(p, axis=0)
            g = np.c_[-g[:, 1], g[:, 0]] / np.linalg.norm(g, axis=1)[:, None]
            p0, p1 = p + g * dentro_, p + g * (dentro_ + spesso)
            giri.append([(XP + a, y + ny * b, z + nz * b) for a, b in np.vstack([p0, p1[::-1]])])
        return M['cucite'](giri)
    metti('sedile', FIBRA, guscio(0, .006, 1))
    metti('sedile_panno', STOFFA, guscio(.006, .016, .90))

    def sul_sedile(k, x=0., su_=.026):  # k da 0 (ginocchia) a 1 (spalle)
        i = k * 63
        return tuple([XP + x] + [float(np.interp(i, range(64), c[:, j] + N[:, j] * su_)) for j in (0, 1)])

    # cinture a sei punti
    fib = Vector(sul_sedile(.420, 0, .046))
    F_ = Piano(fib, 0, math.degrees(math.atan2(*[float(np.interp(.42 * 63, range(64), N[:, j])) for j in (1, 0)])))
    metti('cinture_fibbia', NERO, tornito(F_, 0, 0, [(.030, -.008), (.032, -.004), (.032, .005), (.029, .008)], 40))
    metti('cinture_fibbia', ALLUMINIO, anello(F_, 0, 0, .0215, .0255, .0075, .0092, 36), estruso(F_, rotondo(-.018, -.005, .018, .005, .003), .0075, .0125, .0012))
    for s in (1, -1):
        punti = [sul_sedile(.945, s * .060, .010), sul_sedile(.925, s * .059, .027)] + [sul_sedile(k, s * (.062 - .036 * (1 - k) / .55), .030) for k in (.88, .80, .72, .64, .57, .52)] + [F_(-s * .020, .022, .002)]
        metti('cinture', CINTURA, nastro(punti, (1, 0, 0), .050, .0022))
        metti('cinture_regoli', SCURO, scatola(*[tuple(a) for a in (np.array(sul_sedile(.70, s * .0424, .035)) - [.030, .012, .010], np.array(sul_sedile(.70, s * .0424, .035)) + [.030, .012, .010])], .003))
        metti('cinture', CINTURA, nastro([sul_sedile(.185, s * .040, .012), sul_sedile(.200, s * .040, .024), sul_sedile(.235, s * .038, .027), sul_sedile(.30, s * .034, .028), sul_sedile(.37, s * .026, .030), F_(-s * .016, -.022, .002)], (1, 0, 0), .042, .0022))
        lato = [F_(-s * .024, 0, .002), (XP + s * .080, fib.y + .012, fib.z + .012), (XP + s * .132, fib.y + .030, fib.z + .050), (XP + s * .158, fib.y + .048, fib.z + .110), (XP + s * .174, fib.y + .060, fib.z + .140)]
        metti('cinture', CINTURA, nastro(lato, (0, .9, -.3), .046, .0022))
        p = Vector(lato[2])
        metti('cinture_regoli', SCURO, tubo([p + Vector((0, -.027, .010)), p + Vector((0, .027, -.006))], .0055, 12))
        metti('cinture_linguette', GIALLO, nastro([p + Vector((0, 0, .004)), p + Vector((-s * .010, -.012, .030)), p + Vector((-s * .022, -.030, .034)), p + Vector((-s * .020, -.045, .014)), p + Vector((-s * .006, -.040, .004))], (s * .3, .8, .2), .016, .0018, .006))
        for k, x, l_ in ((.190, .040, .027), (.940, .060, .031)):  # cornice dell'asola, girata come il sedile in quel punto
            n_ = Vector((0, *[float(np.interp(k * 63, range(64), N[:, j])) for j in (0, 1)])).normalized()
            J = Piano(sul_sedile(k, s * x, .0222))
            J.n, J.s = n_, n_.cross(J.r)
            metti('cinture_asole', GOMMA, estruso(J, rotondo(-l_, -.009, l_, .009, .006), -.002, .0016, .0008))

    # --- POGGIATESTA avvolgente e paratia dietro
    def ferro(r, y0, n=22):  # pianta a U attorno al casco
        return [(XP + r, y0)] + [(XP + r * math.cos(a), -.010 + r * .92 * math.sin(a)) for a in np.linspace(0, math.pi, n)] + [(XP - r, y0)]

    def alto_t(y):
        return float(np.interp(y, (-.16, -.06, .05, .20), (.815, .865, .915, .925)))

    for nome, mat, r0, r1, y0, z0, dz, s in (('poggiatesta', FIBRA, .190, .197, -.155, .690, 0, .0015), ('poggiatesta_panno', STOFFA, .150, .1895, -.135, .705, -.010, .010)):
        metti(nome, mat, estruso(lambda u, v, h, z0=z0, dz=dz: (u, v, z0 + (alto_t(v) + dz - z0) * h), ferro(r1, y0) + [(XP - (r0 + r1) / 2 - (r1 - r0) / 2 * math.cos(a), y0 - (r1 - r0) / 2 * math.sin(a)) for a in np.linspace(0, math.pi, 11)[1:-1]] + ferro(r0, y0)[::-1]
                            + [(XP + (r0 + r1) / 2 - (r1 - r0) / 2 * math.cos(a), y0 - (r1 - r0) / 2 * math.sin(a)) for a in np.linspace(0, math.pi, 11)[1:-1]], 0, 1, 0))
    yb = .215
    B = Piano((0, yb, .55))
    giri = (np.arange(144) + .5) * math.pi / 72
    raggi = np.array([lontano((0, yb, .55), (-math.cos(a), 0, math.sin(a))) for a in giri])
    raggi = np.minimum(raggi, np.minimum(np.roll(raggi, 1), np.roll(raggi, -1))) - .008  # sotto agli scalini del tetto
    bordo = [(math.cos(a) * r, math.sin(a) * r) for a, r in zip(giri, raggi)]
    metti('paratia_dietro', FIBRA, estruso(B, bordo, -.010, 0, 0))
    metti('paratia_sportello', NERO, estruso(B, rotondo(.110, -.170, .340, .110, .018), -.001, .006, .002))
    metti('paratia_viti', SCURO, *[tornito(B, x, y, [(.0045, .005), (.0045, .008), (.0034, .0092)], 16) for x in (.125, .225, .325) for y in (-.155, .095)])

    # --- cielo: pannello in fibra sotto al canale e alle alettine del tetto, che altrimenti si affacciano dentro
    sopra = muri + [BVHTree.FromPolygons([v.co[:] for v in o.data.vertices], [p.vertices[:] for p in o.data.polygons]) for o in raccolta.objects if 'alettina' in o.name]
    gx, gy = np.linspace(-.335, .335, 56), np.linspace(-.700, yb - .012, 70)
    H = np.array([[.72 + min((h[3] for h in (b.ray_cast(Vector((x + .0004, y, .72)), Vector((0, 0, 1)), 1) for b in sopra) if h[0]), default=1) for x in gx] for y in gy])
    for filtra in (np.min, np.min, np.mean):
        W = np.pad(H, 1, mode='edge')
        H = filtra([W[1 + i:1 + i + len(gy), 1 + j:1 + j + len(gx)] for i in (-1, 0, 1) for j in (-1, 0, 1)], axis=0)
    m = len(gx)
    metti('soffitto', FIBRA, ([(x, y, H[i, j] - .006) for i, y in enumerate(gy) for j, x in enumerate(gx)], [(i * m + j, (i + 1) * m + j, (i + 1) * m + j + 1, i * m + j + 1) for i in range(len(gy) - 1) for j in range(m - 1)]))

    # montanti del parabrezza: la striscia di pelle fra i due vetri, ricoperta da dentro
    pe = me['pelle'].data
    facce = [tuple(p.vertices) for p in pe.polygons if .22 < abs(p.center.x) < .47 and -1.0 < p.center.y < -.55 and .66 < p.center.z < .93]
    usati = {i: k for k, i in enumerate(sorted({i for f in facce for i in f}))}
    metti('montanti', FIBRA, ([tuple(pe.vertices[i].co - pe.vertices[i].normal * .002) for i in usati], [tuple(usati[i] for i in f) for f in facce]))

    # --- barra arancione, tubo dell'aria, lato del passeggero
    a, b = Vector((-.190, -.742, .600)), Vector((-.100, yb - .004, .655))
    U = Piano((0, 0, 0))
    U.c, U.n = a, (b - a).normalized()
    U.r = Vector((0, 0, 1)).cross(U.n).normalized()
    U.s = U.n.cross(U.r)
    metti('barra', ARANCIO, estruso(U, rotondo(-.024, -.040, .024, .040, .010), 0, (b - a).length, .005))
    metti('barra_attacchi', SCURO, estruso(U, rotondo(-.030, -.046, .030, .046, .006), -.014, -.0005, .002), scatola((a.x - .030, -.866, .560), (a.x + .030, -.752, .640), .006))
    via = [(-.030, -.835, .375), (-.036, -.770, .345), (-.052, -.660, .305), (-.064, -.520, .285), (-.072, -.360, .268), (-.078, -.180, .262), (-.080, 0, .285), (-.082, .120, .330), (-.084, yb - .004, .372)]
    metti('tubo_aria', NERO, tubo(via, .0235, 20))
    K = cardinali(range(9), np.linspace(0, 8, 400)) @ np.array(via)
    s_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(K, axis=0), axis=1))]
    for k in range(1, int(s_[-1] / .0125)):
        p, p2 = (Vector([float(np.interp(k * .0125 + e, s_, K[:, j])) for j in range(3)]) for e in (-.0019, .0019))
        metti('tubo_aria_righe', ORO, tubo([p, p2], .0252, 20, morbido=False))
    metti('tubo_aria_fascette', SCURO, *[tubo([K[i], K[i + 5]], .0268, 24, morbido=False) for i in (6, 388)])
    metti('centraline', NERO, scatola((-.385, -.640, .262), (-.130, -.430, .322), .006))
    metti('centraline', ALLUMINIO, scatola((-.370, -.620, .322), (-.215, -.470, .352), .004))
    metti('centraline_alette', ALLUMINIO, *[scatola((-.366, -.612 + .0135 * k, .350), (-.220, -.607 + .0135 * k, .360), .0008) for k in range(10)])
    for k, x in enumerate((-.190, -.165, -.145)):
        metti('centraline_prese', ROSSO if k == 1 else SCURO, tubo([(x, -.645, .292), (x, -.668, .292)], .0095, 20, morbido=False))
        metti('cablaggi', NERO, tubo([(x, -.662, .292), (x - .004, -.720, .300), (x - .020, -.790, .350), (x - .030, -.840, .420)], .0062, 10))
    metti('estintore', NERO, tornito(lambda u, v, h: (h, -.185 + u, .258 + v), 0, 0, [(.014, -.395), (.040, -.390), (.056, -.370), (.056, -.165), (.040, -.145), (.014, -.140)], 40))
    metti('estintore_testa', ROSSO, tornito(lambda u, v, h: (h, -.185 + u, .258 + v), 0, 0, [(.014, -.142), (.016, -.138), (.016, -.118), (.011, -.114)], 24))
    metti('estintore_fasce', ALLUMINIO, *[tornito(lambda u, v, h: (h, -.185 + u, .258 + v), 0, 0, [(.0572, x - .009), (.0572, x + .009)], 40) for x in (-.325, -.215)], *[scatola((x - .009, -.250, .190), (x + .009, -.120, .206), .002) for x in (-.325, -.215)])
    E_ = Piano((-.270, -.1288, .258))
    scritta('estintore_scritte', BIANCO, E_, 'SBINNO', 0, 0, .013, .0008, .070)
    metti('borraccia', BIANCO, tornito(lambda u, v, h: (-.300 + u, .140 + v, h), 0, 0, [(.030, .215), (.040, .222), (.040, .400), (.030, .420), (.016, .428), (.016, .440)], 32))
    metti('borraccia_tappo', SCURO, tornito(lambda u, v, h: (-.300 + u, .140 + v, h), 0, 0, [(.019, .436), (.019, .456), (.015, .460)], 24))
    metti('borraccia_fasce', NERO, *[tornito(lambda u, v, h: (-.300 + u, .140 + v, h), 0, 0, [(.0412, z - .008), (.0412, z + .008)], 32) for z in (.270, .360)])
    metti('borraccia_tubo', NERO, tubo([(-.300, .140, .455), (-.290, .130, .520), (-.200, .150, .610), (-.060, .170, .700), (.005, .140, .740)], .0035, 8))

    # --- PEDALI: freno largo e gas, poggiapiede e appoggio dei talloni
    def suolo(y):
        return .378 + (-.79 - y) * .125
    piano_ = [(x, y) for y in np.linspace(-.795, -1.215, 12) for x in (min(.345, muro(y, suolo(y)) - .006),)]
    metti('pedana', FIBRA, estruso(lambda u, v, h: (u, v, suolo(v) + h), [(.040, -1.215), (.040, -.795)] + piano_, -.006, 0, 0))
    metti('pedana_strisce', GOMMA, *[scatola((.055, y - .004, suolo(y) - .001), (.215, y + .004, suolo(y) + .0035), .001) for y in np.linspace(-1.150, -1.060, 5)])
    for x, largo, alza in ((.066, .038, 0), (.140, .066, .004)):
        H = Piano((x, -1.232 + alza, .520), 0, 14)
        metti('pedali', ALLUMINIO, estruso(H, rotondo(-largo / 2, -.045, largo / 2, .045, .008), -.005, 0, .0015))
        metti('pedali_grani', SCURO, *[tornito(H, u, v, [(.0026, -.001), (.0022, .0022)], 8) for u in np.linspace(-largo / 2 + .009, largo / 2 - .009, 3 if largo < .05 else 5) for v in np.linspace(-.036, .036, 7)])
        metti('pedali_bracci', SCURO, tubo([H(0, -.010, -.006), (x, -1.262, .490), (x, -1.258, suolo(-1.25) + .010)], .0075, 12))
        metti('pedali_bracci', SCURO, tubo([(x - .020, -1.258, suolo(-1.25) + .010), (x + .020, -1.258, suolo(-1.25) + .010)], .010, 16))
    H = Piano((.205, -1.205, .505), 0, 14)
    metti('pedali', FIBRA, estruso(H, rotondo(-.020, -.045, .020, .050, .006), -.006, 0, .001))

    # --- SPECCHIETTO e tiranti del parabrezza; longheroni imbottiti e maniglie delle porte
    zc = .62 + lontano((-.010, -.690, .62), (0, 0, 1))
    Y = Piano((-.010, -.690, zc - .048), 14, 2)
    metti('specchietto', NERO, estruso(Y, rotondo(-.105, -.026, .105, .026, .010), -.018, 0, .004))
    metti('specchietto_vetro', SPECCHIO, estruso(Y, rotondo(-.098, -.020, .098, .020, .006), -.001, .0006, 0))
    metti('specchietto_attacco', NERO, tubo([Y(0, .010, -.016), (-.010, -.715, zc - .012)], .007, 14))
    zt = .62 + lontano((0, -.745, .62), (0, 0, 1)) - .014
    for s in (1, -1):
        metti('tiranti', NERO, tubo([(s * .012, -.745, zt), (s * .150, -1.130, quota_r(-1.130) + .004)], .0075, 16))
        metti('tiranti_piedi', SCURO, tornito(lambda u, v, h, s=s: (s * .150 + u, -1.130 + v, quota_r(-1.130) + h), 0, 0, [(.017, -.001), (.017, .003), (.011, .008)], 24))
        y1 = np.linspace(-.66, .12, 14)
        metti('longheroni', STOFFA, tubo([(s * (muro(y, .655) - .016), y, .655) for y in y1], .013, 16))
        maniglia = [(-.44, .600, 0), (-.43, .600, .030), (-.38, .603, .036), (-.33, .606, .030), (-.32, .606, 0)]
        metti('maniglie', GOMMA, tubo([(s * (muro(y, z) - .003 - e), y, z) for y, z, e in maniglia], .0060, 12))
        metti('maniglie_cinghie', ROSSO, nastro([(s * (muro(y, z) - .006 - e), y, z) for y, z, e in ((-.235, .615, 0), (-.205, .613, .014), (-.165, .613, .014), (-.135, .615, 0))], (0, 0, 1), .018, .002))

    for (nome, _), (mat, pezzi) in PEZZI.items():
        o = crea(nome, *verso_fuori(*unisci(pezzi)), mat)
        if mat is FIBRA:
            trama(o)
    for (nome, _), (mat, pezzi) in SCRITTE.items():
        crea(nome, *unisci(pezzi), mat).visible_shadow = False
    for o in (me['vasca'], me['cielo']):
        o.data.update()
