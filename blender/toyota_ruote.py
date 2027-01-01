# Toyota TR010: gomme, cerchi a dieci razze a V con le tasche triangolari, dado, dischi, campane, pinze e tamburi. Lo usa toyota_build.py: costruisci().
# Quote nel piano della ruota: x lungo il mozzo dal centro della gomma verso fuori, r raggio, angoli dall'alto verso la coda.
import math
import os

import bpy
import numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt
from toyota_geo import chiuso, dentro, linea

G = 2 * math.pi
TERRA = .033  # quota dell'asfalto: le gomme ci appoggiano, la versione per il gioco scende di tanto
# nome, centro (x, y, z), D = quanto il cerchio e' piu' largo per lato, campanatura in gradi, freni: spostamento, scala, angolo della pinza
RUOTE = (('A', (.8265, -1.4385, .3875), 0, .63, 0, 1, 1.99), ('P', (.8076, 1.7049, .3875), .0186, .78, .0073, .932, -1.80))
RAGGIO = .354
FINESTRA = ((0, .0868), (.0094, .0902), (.0160, .0950), (.0238, .1100), (.0315, .1300), (.0362, .1500), (.0362, .1640), (.0338, .1785), (.0285, .1880), (.0170, .1940), (0, .1952))  # mezza larghezza, r
FACCIA = np.array([(.0690, .1490), (.0720, .1535), (.0760, .1564), (.0840, .1599), (.0920, .1623), (.1000, .1643), (.1160, .1670), (.1320, .1686), (.1500, .1691), (.1900, .1690), (.2235, .1683)])
SCHIENA = np.array([(.0690, .1080), (.0920, .1092), (.1000, .1162), (.1160, .1306), (.1320, .1395), (.1480, .1450), (.2235, .1455)])


def polo(x, r, g):
    return x, r * math.sin(g), r * math.cos(g)


def tornio(profilo, n=96):  # profilo chiuso fatto girare attorno al mozzo
    m = len(profilo)
    V = [polo(x, r, G * k / n) for x, r in profilo for k in range(n)]
    return np.array(V), [(j * n + k, j * n + (k + 1) % n, (j + 1) % m * n + (k + 1) % n, (j + 1) % m * n + k) for j in range(m) for k in range(n)]


def blocco(x0, x1, r0, r1, g, w0, w1=None):  # blocchetto: mezza larghezza in metri, in basso e in cima
    w1 = w0 if w1 is None else w1
    V = [(x, r * math.sin(g) + w * math.cos(g), r * math.cos(g) - w * math.sin(g)) for x in (x0, x1) for r, w in ((r0, -w0), (r0, w0), (r1, w1), (r1, -w1))]
    return np.array(V), [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]


def cilindro(x0, x1, r, y, z, n=20, cima=1.):
    V = [(x, y + r * s * math.sin(G * k / n), z + r * s * math.cos(G * k / n)) for x, s in ((x0, 1), (x1 - (x1 - x0) * .2, 1), (x1, cima)) for k in range(n)]
    F = [(j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k) for j in range(2) for k in range(n)]
    return np.array(V), F + [tuple(range(n)), tuple(range(2 * n, 3 * n))]


def smussato(P, r, n=5):  # poligono con gli angoli tondi
    P, out = np.array(P, float), []
    for i in range(len(P)):
        a, b = P[i - 1] - P[i], P[(i + 1) % len(P)] - P[i]
        a, b = a / np.linalg.norm(a), b / np.linalg.norm(b)
        t = r / math.tan(math.acos(np.clip(a @ b, -1, 1)) / 2)
        p, q = P[i] + a * t, P[i] + b * t
        out += [(1 - s) ** 2 * p + 2 * s * (1 - s) * P[i] + s * s * q for s in np.linspace(0, 1, n)]
    return np.array(out)


def buchi():  # dieci finestre e dieci tasche triangolari, punti nel piano (y, z)
    mezza = list(FINESTRA)
    f = chiuso([(u, r) for u, r in mezza] + [(-u, r) for u, r in mezza[1:-1][::-1]], .0042)
    t = np.array([(-.0198, .2208), (.0198, .2208), (0, .1835)])
    t = np.vstack([np.linspace(t[i], t[(i + 1) % 3], 2)[:-1] for i in range(3)])
    t = smussato(t, .0058)
    B = []
    for i in range(10):
        for c, g0 in ((f, G * i / 10), (t, G * (i + .5) / 10)):
            if c is f:  # larghezze misurate ad arco
                g = g0 + c[:, 0] / c[:, 1]
                B.append(np.c_[c[:, 1] * np.sin(g), c[:, 1] * np.cos(g)])
            else:
                B.append(np.c_[c[:, 0] * math.cos(g0) + c[:, 1] * math.sin(g0), c[:, 1] * math.cos(g0) - c[:, 0] * math.sin(g0)])
    return B


def sposta(c, d):  # contorno allargato di d
    t = np.roll(c, -1, 0) - np.roll(c, 1, 0)
    n = np.c_[t[:, 1], -t[:, 0]] / np.linalg.norm(t, axis=1)[:, None]
    if ((c - c.mean(0)) * n).sum() < 0:
        n = -n
    return c + n * d


def piatto(fuori, buchi_, passo=.0075):  # lamina piana coi buchi: triangoli
    bordi = [fuori[0], fuori[1]] + buchi_
    T = np.vstack(bordi)
    a = np.arange(-.226, .226, passo)
    A, B = np.meshgrid(a, a, indexing='ij')
    I = np.c_[A.ravel(), (B + (np.arange(len(a)) % 2)[:, None] * passo / 2).ravel()]
    I = I[dentro(I, bordi)]
    I = I[np.sqrt(((I[:, None] - T[None]) ** 2).sum(2)).min(1) > passo * .55]
    E, k = [], 0
    for c in bordi:
        E += [(k + i, k + (i + 1) % len(c)) for i in range(len(c))]
        k += len(c)
    v, _, f, _, _, _ = delaunay_2d_cdt([Vector(p) for p in np.vstack([T, I])], E, [], 0, 1e-7)
    v, f = np.array([tuple(p) for p in v]), np.array(f)
    return v, [tuple(t) for t in f[dentro(v[f].mean(1), bordi)]]


def disco_cerchio(D):  # la faccia del cerchio con le pareti dei buchi
    su = lambda p, tab, dx=0: np.c_[np.interp(np.hypot(p[:, 0], p[:, 1]), tab[:, 0], tab[:, 1]) + dx + D, p]  # noqa: E731
    B = buchi()
    w = np.linspace(0, G, 180, endpoint=False)
    bordi = [np.c_[r * np.sin(w), r * np.cos(w)] for r in (.2235, .0690)]
    largo = [sposta(c, .0011) for c in B]
    v, f = piatto(bordi, largo)
    P = [(su(v, FACCIA), f)]
    v, f = piatto(bordi, B, .011)
    P.append((su(v, SCHIENA), f))
    for c, l_ in zip(B, largo):  # spigolo smussato e parete
        n = len(c)
        V = np.vstack([su(l_, FACCIA), su(sposta(c, .0003), FACCIA, -.0005), su(c, FACCIA, -.0013), su(c, SCHIENA)])
        P.append((V, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(3) for i in range(n)]))
    return P


def canale(D):
    p = [(.1683, .2235), (.1660, .2240), (.1660, .2252), (.1680, .2260), (.1668, .2360), (.1678, .2430), (.1712, .2450), (.1728, .2470), (.1726, .2492), (.1708, .2502), (.1600, .2500), (.1540, .2440),
         (.1400, .2360), (.1300, .2290), (.0900, .2250), (-.1200, .2250), (-.1450, .2330), (-.1560, .2450), (-.1600, .2500), (-.1710, .2502), (-.1730, .2485), (-.1728, .2300), (-.1687, .2240), (-.1600, .2215),
         (-.1200, .2180), (.0800, .2180), (.1050, .2150), (.1120, .2040), (.1120, .1985), (.1230, .1985), (.1300, .2150), (.1455, .2235)]
    return [(x + math.copysign(D, x), r) for x, r in p]


def dado(D):  # flangia a dodici smerli, corona coi denti, perno tondo lucido
    n, V = 12 * 14, []
    liv = [(.1262, .0560, 0), (.1262, .0655, 1), (.1290, .0655, 1), (.1302, .0640, 1), (.1302, .0560, 0)]
    for x, r, a in liv:
        for k in range(n):
            V.append(polo(x + D, r - a * .0036 * (.5 - .5 * math.cos(12 * G * k / n)) ** 2, G * k / n))
    m = len(liv)
    F = [(j * n + k, j * n + (k + 1) % n, (j + 1) % m * n + (k + 1) % n, (j + 1) % m * n + k) for j in range(m) for k in range(n)]
    C = [(np.array(V), F), tornio([(x + D, r) for x, r in ((.1290, .0400), (.1290, .0570), (.1330, .0560), (.1400, .0535), (.1408, .0526), (.1408, .0505), (.1400, .0498), (.1300, .0488), (.1240, .0440), (.1240, .0400))], 84)]
    C += [blocco(.1390 + D, .1440 + D, .0500, .0532, G * (k + .5) / 14, .0052, .0056) for k in range(14)]
    C += [blocco(.1230 + D, .1380 + D, .0395, .0500, G * k / 14, .0011) for k in range(14)]
    P = [tornio([(x + D, r) for x, r in ((.1150, .0005), (.1150, .0405), (.1270, .0400), (.1400, .0380), (.1437, .0362), (.1460, .0340), (.1580, .0325), (.1625, .0300), (.1655, .0250), (.1672, .0190), (.1681, .0110), (.1682, .0005))], 72)]
    return C, P


def disco():  # carbonio: due facce, gradino della pista, canali dell'aria sul bordo
    P = [tornio([(a, .1130), (a, .1888), (a + .0012, .1902), (b - .0012, .1902), (b, .1888), (b, .1370), (c, .1362), (c, .1290), (b, .1282), (b, .1130)], 128) for a, b, c in ((.0165, .0275, .0275), (.0380, .0485, .0450))]
    P.append(tornio([(.0270, .1130), (.0270, .1700), (.0385, .1700), (.0385, .1130)], 72))
    return P + [blocco(.0270, .0385, .168, .1897, G * k / 60, .0036) for k in range(60)]


def campana():
    p = [(.0300, .1160), (.0480, .1160), (.0494, .1140), (.0494, .1080), (.0478, .1000), (.0440, .0930), (.0432, .0860), (.0450, .0800), (.0500, .0755), (.0537, .0700), (.0537, .0300), (.0300, .0300)]
    return [tornio(p, 96)]


def contorno_pinza(s, a=.70, lobi=.0016):  # punti (g, r) in angolo e raggio: bordo fuori a sei lobi, dentro ad arco
    c = [(g, .2030 + lobi * math.cos(g / a * 6 * math.pi)) for g in np.linspace(-a, a, 73)]
    c += [(a + .045, .1990), (a + .068, .1910), (a + .066, .1780), (a + .030, .1690), (a - .060, .1630), (a - .100, .1560)]
    c += [(g, .1490 + .0012 * math.cos(g / .56 * 6 * math.pi)) for g in np.linspace(.56, -.56, 49)]
    c += [(-a + .100, .1560), (-a + .060, .1630), (-a - .030, .1690), (-a - .066, .1780), (-a - .068, .1910), (-a - .045, .1990)]
    return [(r * s * math.sin(g), r * s * math.cos(g)) for g, r in c]


def costruisci(M):
    oggetto, verso_fuori, unisci, prisma, materiale = (M[k] for k in ('oggetto', 'verso_fuori', 'unisci', 'prisma', 'materiale'))
    CERCHIO = materiale('toyota_cerchio', (.185, .180, .176), .27, .95)
    BORDO_ = materiale('toyota_cerchio_bordo', (.36, .36, .36), .22, 1)
    GOMMA = materiale('toyota_gomma', (.022, .022, .023), .78)
    DADO = materiale('toyota_dado', (.17, .17, .175), .28, 1)
    PERNO = materiale('toyota_perno', (.50, .50, .50), .24, 1)
    DISCO = materiale('toyota_disco', (.040, .040, .042), .55, .15)
    CAMPANA = materiale('toyota_campana', (.030, .030, .032), .42, .6)
    PINZA = materiale('toyota_pinza', (.42, .42, .43), .26, 1)
    FERRO = materiale('toyota_viti', (.30, .30, .30), .3, 1)
    CARBONIO = M['CARBONIO']
    # scritte delle gomme: lo stesso disegno della Porsche e della Ferrari (BINOTTO, SBINNO CORSA)
    im = bpy.data.images.load(os.path.abspath(os.path.join(M['QUI'], 'textures', 'gt-gomma.png')), check_existing=True)
    nodi = GOMMA.node_tree
    b = next(n for n in nodi.nodes if n.type == 'BSDF_PRINCIPLED')
    t = next((n for n in nodi.nodes if n.type == 'TEX_IMAGE'), None) or nodi.nodes.new('ShaderNodeTexImage')
    t.image = im
    nodi.links.new(t.outputs['Color'], b.inputs['Base Color'])

    for nome, centro, D, inclina, Df, sc, gp in RUOTE:
        q = math.radians(inclina)  # in alto pendono verso l'auto
        giro = lambda V: np.c_[V[:, 0] * math.cos(q) - V[:, 2] * math.sin(q), V[:, 1], V[:, 0] * math.sin(q) + V[:, 2] * math.cos(q)]  # noqa: E731,B023
        m = linea([(.1590 + D, .2440, 1), (.1650 + D, .2520), (.1674 + D, .2680), (.1679 + D, .2760), (.1666 + D, .2920), (.1617 + D, .3080), (.1539 + D, .3240), (.1485 + D, .3330), (.1410 + D, .3402), (.1300 + D, .3455),
                   (.1150 + D, .3490), (.0700 + D, .3528), (0, RAGGIO)], .006)
        fuori = [tuple(p) for p in m]
        V, F = tornio(fuori + [(-x, r) for x, r in fuori[:-1][::-1]], 160)
        cz = TERRA - giro(V)[:, 2].min()
        cx, asse = centro[:2]
        dove = lambda V: giro(np.asarray(V, float)) + [cx, asse, cz]  # noqa: E731,B023
        V0, F = verso_fuori(V, F)
        for s in (1, -1):
            o = oggetto('ruota_%s%s_gomma' % (nome, 'D' if s > 0 else 'S'), dove(V0) * [s, 1, 1], F if s > 0 else [f[::-1] for f in F], GOMMA, specchia=False, gradi=40)
            me = o.data
            uv = me.uv_layers.new(name='scritte')
            co = np.array([v.co[:] for v in me.vertices]) * [s, 1, 1] - [cx, asse, cz]
            co = np.c_[co[:, 0] * math.cos(q) + co[:, 2] * math.sin(q), co[:, 1], -co[:, 0] * math.sin(q) + co[:, 2] * math.cos(q)]
            for p in me.polygons:
                lato = all(co[v, 0] > .12 + D for v in p.vertices)
                for k, v in zip(p.loop_indices, p.vertices):
                    uv.data[k].uv = (co[v, 1] * s / .731 + .5, co[v, 2] / .731 + .5) if lato else (.001, .001)

        def metti(cosa, pezzi, mat, gradi=35, D_=0, s=1):
            V, F = unisci(pezzi)  # noqa: B023
            oggetto('ruota_%s_%s' % (nome, cosa), *verso_fuori(dove(V * [1, s, s] + [D_, 0, 0]), F), mat, gradi=gradi)  # noqa: B023

        metti('razze', disco_cerchio(D), CERCHIO, 28)
        metti('canale', [tornio(canale(D), 144)], CERCHIO, 28)
        metti('filo', [tornio([(x + D, r) for x, r in ((.1700, .2444), (.1716, .2452), (.1733, .2470), (.1731, .2494), (.1712, .2505), (.1700, .2480))], 144)], BORDO_, 50)
        metti('mozzo', [tornio([(x + D, r) for x, r in ((.1490, .0690), (.1455, .0676), (.1400, .0668), (.1275, .0662), (.1262, .0650), (.1262, .0300), (.0600, .0300), (.0600, .0690))], 110)], CERCHIO, 30)
        metti('viti_cerchio', [cilindro(.1680 + D, .1700 + D, .0023, .2165 * math.sin(G * i / 10), .2165 * math.cos(G * i / 10), 10, .8) for i in range(10)], FERRO)
        metti('valvola', [cilindro(.1400 + D, .1640 + D, .0032, .2030 * math.sin(G * 5.5 / 10), .2030 * math.cos(G * 5.5 / 10), 12, .8)], CAMPANA)
        C, P = dado(D)
        metti('dado', C, DADO, 30)
        metti('perno', P, PERNO)
        metti('disco', disco(), DISCO, 30, Df, sc)
        metti('campana', campana(), CAMPANA, 30, Df, sc)
        metti('stelo', [tornio([(.0500, .0005), (.0500, .0440), (.0600, .0430), (.0738, .0360), (.0997, .0280), (.1160 + D - Df, .0280), (.1160 + D - Df, .0005)], 48)], CAMPANA, 30, Df)
        metti('boccole', [blocco(.0470, .0512, .1185, .1335, G * (i + .3) / 6, .0080) for i in range(6)], CAMPANA, 30, Df, sc)
        metti('perni_disco', [cilindro(.0480, .0560, .0046, .1262 * math.sin(G * (i + .3) / 6), .1262 * math.cos(G * (i + .3) / 6), 14, .7) for i in range(6)], FERRO, 30, Df, sc)
        metti('trascinatori', [cilindro(.0520, .0800, .0075, .0560 * math.sin(G * (i + .2) / 5), .0560 * math.cos(G * (i + .2) / 5), 16, .5) for i in range(5)], FERRO, 30, Df)
        # tamburo in carbonio attorno a disco e pinza, coperchio verso l'auto
        metti('tamburo', [tornio([(-.100, .2070), (-.100, .2095), (.022, .2095), (.022, .2070)], 120), tornio([(-.030, .030), (-.030, .2080), (-.027, .2080), (-.027, .030)], 72)], CARBONIO, 30, Df)
        if nome == 'A':  # coperchio verso l'auto: lascia passare bracci e aste
            bordo = [(-.1990, .140), (-.2005, .146), (-.1990, .1960), (-.1900, .2060), (-.0990, .2095), (-.0990, .2070), (-.1880, .2030), (-.1960, .1945), (-.1972, .146), (-.1970, .140)]
        else:
            bordo = [(-.1920, .2040), (-.1935, .2065), (-.1900, .2095), (-.0910, .2095), (-.0910, .2070), (-.1890, .2070), (-.1900, .2040)]
        metti('tamburo_coperchio', [tornio(bordo, 96)], CARBONIO, 30)
        # pinza: due mezzi corpi, ponti sopra al disco, pastiglie, pistoncini e viti
        cg, sg = math.cos(gp), math.sin(gp)

        def pinza(x, a, b_):  # a lungo la pinza, b_ dal mozzo in fuori
            return tuple(dove([[x + Df, a * cg + b_ * sg, b_ * cg - a * sg]])[0])  # noqa: B023

        def su_pinza(pezzi):
            V, F = unisci(pezzi)
            return np.c_[V[:, 0], V[:, 1] * cg + V[:, 2] * sg, V[:, 2] * cg - V[:, 1] * sg], F  # noqa: B023
        c = contorno_pinza(sc)
        for k, (x0, x1) in enumerate(((.0580, .1000), (-.0250, .0065))):
            prisma('ruota_%s_pinza_%d' % (nome, k), c, lambda p, t: pinza(x0 + (x1 - x0) * t, *p), PINZA, smusso=.0032)  # noqa: B023
        w = np.linspace(-.60, .60, 41)  # dorso sporgente verso il cerchio
        co = [(.1785 * sc * math.sin(g), .1785 * sc * math.cos(g)) for g in w] + [(.1520 * sc * math.sin(g), .1520 * sc * math.cos(g)) for g in w[::-1] * .88]
        prisma('ruota_%s_pinza_dorso' % nome, co, lambda p, t: pinza(.0960 + .0285 * t, *p), PINZA, smusso=.0055)  # noqa: B023
        ponti = []
        for g0, g1 in ((-.70, -.52), (-.07, .07), (.52, .70)):
            a = np.linspace(g0, g1, 9)
            co = [(r * sc * math.sin(w), r * sc * math.cos(w)) for r, ws in ((.1935, a), (.2035, a[::-1])) for w in ws]
            n = len(co)
            ponti.append((np.array([(x, *p) for x in (0, .062) for p in co]), [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)] + [tuple(range(n)), tuple(range(n, 2 * n))]))
        metti('pinza_ponti', [su_pinza(ponti)], PINZA, 30, Df)
        a, past = np.linspace(-.47, .47, 21), []
        for x0, x1 in ((.0490, .0585), (.0055, .0160)):
            co = [(r * sc * math.sin(w), r * sc * math.cos(w)) for r, ws in ((.1420, a), (.1880, a[::-1])) for w in ws]
            n = len(co)
            past.append((np.array([(x, *p) for x in (x0, x1) for p in co]), [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)] + [tuple(range(n)), tuple(range(n, 2 * n))]))
        metti('pastiglie', [su_pinza(past)], DISCO, 30, Df)
        tappi, viti = [], []
        for w, r in ((-.42, .0112), (0, .0112), (.42, .0112)):
            y_, z_ = .1655 * sc * math.sin(w), .1655 * sc * math.cos(w)
            tappi += [cilindro(.1235, .1290, r, y_, z_, 36, .92), cilindro(.1285, .1308, r * .6, y_, z_, 32, .88)]
        for w, r, l_ in ((-.715, .186, .0060), (.715, .186, .0060), (-.215, .1900, .0042), (.215, .1900, .0042), (-.50, .1905, .0036), (.50, .1905, .0036)):
            viti.append(cilindro(.0990, .1060, l_, r * sc * math.sin(w), r * sc * math.cos(w), 6, .9))
        viti += [cilindro(.0960, .1085, .0032, .1965 * sc * math.sin(s * .60), .1965 * sc * math.cos(s * .60), 10, .7) for s in (1, -1)]  # spurghi
        metti('pinza_tappi', [su_pinza(tappi)], PINZA, 30, Df)
        metti('pinza_viti', [su_pinza(viti)], FERRO, 30, Df)
