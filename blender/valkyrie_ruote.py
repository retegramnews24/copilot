# Aston Martin Valkyrie: gomme, cerchi a undici razze, dado, dischi, campane dentate, pinze e tamburi. Lo usa valkyrie_build.py: costruisci().
# Forme scritte a mano guardando le foto ufficiali della 007 (tutte e quattro le ruote hanno undici razze). Quote nel piano della ruota:
# x lungo il mozzo dal centro della gomma verso fuori, r raggio, angoli dall'alto verso la coda. Dietro il cerchio e' piu' largo di D per lato.
import math
import os

import bpy
import numpy as np
from valkyrie_geo import linea

G = 2 * math.pi
# nome, y dell'asse, x del centro, mezza gomma, D, campanatura in gradi
RUOTE = (('A', -1.392, .814, .168, 0, 2.0), ('P', 1.746, .815, .183, .015, 1.2))
RAGGIO = .354
# razza: raggio, mezza larghezza davanti e dietro, x dietro e davanti. Alla radice si toccano, in cima il piede si allarga sul canale
RAZZA = np.array([(.044, .0135, .0135, .052, .0990), (.052, .0150, .0150, .052, .0990), (.058, .0130, .0145, .053, .0993), (.064, .0098, .0120, .055, .0998), (.072, .0085, .0105, .057, .1005),
                  (.085, .0078, .0098, .061, .1020), (.110, .0068, .0092, .067, .1060), (.140, .0060, .0085, .076, .1125), (.170, .0053, .0078, .086, .1195), (.195, .0049, .0076, .094, .1260),
                  (.208, .0047, .0085, .100, .1300), (.217, .0046, .0130, .105, .1340), (.224, .0045, .0165, .110, .1390), (.231, .0044, .0120, .118, .1455), (.241, .0044, .0060, .132, .1490)])
SEZIONE = ((0, 1, 0), (.8, 1, 0), (1, .965, 0), (1, .86, 0), (.62, .76, 0), (.62, .34, 0), (.95, .20, 1), (1, .06, 1), (.9, 0, 1), (0, 0, 1))  # largo, alto, 0 davanti 1 dietro
CERCHIO_ = [(.140, .2505), (.150, .2505), (.1525, .2492), (.1525, .2465), (.1502, .2450), (.1485, .2425), (.1462, .2405), (.1440, .2396), (.1290, .2376), (.1265, .2352), (.1240, .2290), (.1100, .2250),
            (.060, .2225), (-.120, .2225), (-.140, .2320), (-.150, .2450), (-.152, .2500), (-.145, .2515), (-.135, .2400), (-.110, .2285), (.060, .2285), (.110, .2310), (.120, .2430)]


def polo(x, r, g):
    return x, r * math.sin(g), r * math.cos(g)


def tornio(profilo, n=96):  # profilo chiuso fatto girare attorno al mozzo
    m = len(profilo)
    V = [polo(x, r, G * k / n) for x, r in profilo for k in range(n)]
    return np.array(V), [(j * n + k, j * n + (k + 1) % n, (j + 1) % m * n + (k + 1) % n, (j + 1) % m * n + k) for j in range(m) for k in range(n)]


def blocco(x0, x1, r0, r1, g, w0, w1=None):  # blocchetto: mezza larghezza in metri, in basso e in cima
    w1 = w0 if w1 is None else w1
    V = []
    for x in (x0, x1):
        for r, w in ((r0, -w0), (r0, w0), (r1, w1), (r1, -w1)):
            V.append((x, r * math.sin(g) + w * math.cos(g), r * math.cos(g) - w * math.sin(g)))
    return np.array(V), [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]


def cilindro(x0, x1, r, y, z, n=20, cima=1.):
    V = [(x, y + r * s * math.sin(G * k / n), z + r * s * math.cos(G * k / n)) for x, s in ((x0, 1), (x1 - (x1 - x0) * .2, 1), (x1, cima)) for k in range(n)]
    F = [(j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k) for j in range(2) for k in range(n)]
    return np.array(V), F + [tuple(range(n)), tuple(range(2 * n, 3 * n))]


def piastra(contorno, x0, x1):  # contorno (y, z) con lo spessore lungo x
    n = len(contorno)
    return np.array([(x, *p) for x in (x0, x1) for p in contorno]), [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)] + [tuple(range(n)), tuple(range(n, 2 * n))]


def razze(D):
    P = []
    R = np.r_[RAZZA[:5, 0], np.linspace(.080, .200, 13), RAZZA[10:, 0]]
    mezza = [(a, b, c) for a, b, c in SEZIONE]
    giro = mezza + [(-a, b, c) for a, b, c in mezza[1:-1][::-1]]
    for i in range(11):
        g, V = G * i / 11, []
        for r in R:
            wf, wb = (np.interp(r, RAZZA[:, 0], RAZZA[:, k]) for k in (1, 2))
            for a, t, c in giro:
                u = a * (wb if c else wf)
                vero = min(math.hypot(r, u), RAZZA[-1, 0])
                xa, xb = (float(np.interp(vero, RAZZA[:, 0], RAZZA[:, k])) for k in (3, 4))
                V.append((xa + (xb - xa) * t + D, r * math.sin(g) + u * math.cos(g), r * math.cos(g) - u * math.sin(g)))
        n, m = len(giro), len(R)
        F = [(j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k) for j in range(m - 1) for k in range(n)]
        P.append((np.array(V), F + [tuple(range(n)), tuple(range((m - 1) * n, m * n))]))
    return P


def disco():  # due facce lisce, in mezzo i canali dell'aria aperti sul bordo
    P = [tornio([(a, .100), (a, .1645), (a + .0012, .1660), (b - .0012, .1660), (b, .1645), (b, .100)], 120) for a, b in ((-.001, .0105), (.0195, .031))]
    P.append(tornio([(.009, .100), (.009, .150), (.021, .150), (.021, .100)], 72))
    return P + [blocco(.009, .021, .148, .1655, G * k / 54, .0032) for k in range(54)]


def campana():  # cono chiaro e corona a denti tondi che porta il disco
    n, giri = 34 * 12, []
    for x, su, giu in ((.030, .1115, .1010), (.0355, .1115, .1010), (.0365, .1105, .1000)):
        giri.append([polo(x, giu + (su - giu) * (.5 + .5 * math.tanh(2.2 * math.cos(34 * G * k / n)) / math.tanh(2.2)), G * k / n) for k in range(n)])
    for x, r in ((.0365, .0930), (.0385, .0900), (.0460, .0720), (.0490, .0600), (.0490, .030), (.030, .030)):
        giri.append([polo(x, r, G * k / n) for k in range(n)])
    m = len(giri)
    return [(np.vstack(giri), [(j * n + k, j * n + (k + 1) % n, (j + 1) % m * n + (k + 1) % n, (j + 1) % m * n + k) for j in range(m) for k in range(n)])]


def dado(D):  # flangia a cono con dodici nervature, collo e corona a castello; restituisce anche il perno chiaro
    x0 = .0985 + D
    B = [tornio([(x0 - .004, .030), (x0 - .004, .0375), (x0 + .0015, .0375), (x0 + .0022, .0368), (x0 + .0022, .0342), (x0 - .0005, .0336), (x0 + .0035, .0262), (x0 + .0060, .0242),
                 (x0 + .0075, .0240), (x0 + .0160, .0240), (x0 + .0166, .0234), (x0 + .0166, .0190), (x0 - .004, .0190)], 72)]
    for k in range(12):  # nervature a triangolo
        g, V = G * k / 12, []
        for w in (-.0007, .0007):
            for x, r in ((x0 - .002, .0350), (x0 + .0020, .0350), (x0 + .0092, .0240), (x0 - .002, .0240)):
                V.append((x, r * math.sin(g) + w * math.cos(g), r * math.cos(g) - w * math.sin(g)))
        B.append((np.array(V), [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]))
    B += [blocco(x0 + .0155, x0 + .0205, .0200, .0238, G * (k + .5) / 14, .0024, .0029) for k in range(14)]
    P = [tornio([(x0 + .008, .0006), (x0 + .008, .0196), (x0 + .0330, .0196), (x0 + .0355, .0188), (x0 + .0405, .0135), (x0 + .0412, .0122), (x0 + .0412, .0022), (x0 + .0340, .0022), (x0 + .0340, .0006)], 56)]
    P.append(blocco(x0 + .012, x0 + .0225, .0185, .0212, 0, .0026))
    N = [tornio([(x0 + .0336, .0002), (x0 + .0336, .0021), (x0 + .0346, .0021), (x0 + .0346, .0002)], 16)]
    for k in range(4):  # forellini di fianco
        g = G * (k + .5) / 4
        u, v, c = np.array([0, math.sin(g), math.cos(g)]), np.array([0, math.cos(g), -math.sin(g)]), np.array([x0 + .0275, 0, 0])
        q = [c + h * u + .0013 * (math.cos(G * i / 12) * v + math.sin(G * i / 12) * np.array([1, 0, 0])) for h in (.0185, .01975) for i in range(12)]
        N.append((np.array(q), [(i, (i + 1) % 12, 12 + (i + 1) % 12, 12 + i) for i in range(12)] + [tuple(range(12)), tuple(range(12, 24))]))
    return B, P, N


def contorno_pinza(lobi=.0028):  # (a, b): a lungo la corda, b dal mozzo verso terra
    c = [(-.070, .1010), (.070, .1010), (.0755, .1040), (.0775, .1120), (.0960, .1180), (.1020, .1250), (.1010, .1340), (.0930, .1430)]
    for g in np.linspace(.545, -.545, 61):
        r = .1755 + lobi * math.cos(g / .545 * 5 * math.pi)
        c.append((r * math.sin(g), r * math.cos(g)))
    return c + [(-.0930, .1430), (-.1010, .1340), (-.1020, .1250), (-.0960, .1180), (-.0775, .1120), (-.0755, .1040)]


def costruisci(M):
    oggetto, verso_fuori, unisci, prisma, materiale, cucite = (M[k] for k in ('oggetto', 'verso_fuori', 'unisci', 'prisma', 'materiale', 'cucite'))
    NERO_LUCIDO = materiale('valkyrie_cerchio', (.009, .009, .010), .24, .35, 1)
    GOMMA = materiale('valkyrie_gomma', (.022, .022, .023), .78)
    BRONZO = materiale('valkyrie_dado', (.36, .30, .225), .42, .85)
    PERNO = materiale('valkyrie_perno', (.66, .68, .68), .45, .25)
    BUIO = materiale('valkyrie_nero', (.006, .006, .007), .5)
    DISCO = materiale('valkyrie_disco', (.045, .045, .047), .55, .15)
    CAMPANA = materiale('valkyrie_campana', (.34, .35, .35), .5, .6)
    ANELLO = materiale('valkyrie_anello_freno', (.45, .46, .46), .48, .5)
    NICHEL = materiale('valkyrie_pinza', (.66, .66, .65), .19, 1)
    FERRO = materiale('valkyrie_viti', (.22, .22, .22), .35, .9)
    CARBONIO = M['CARBONIO']
    # scritte delle gomme: lo stesso disegno della Porsche e della Ferrari (BINOTTO, SBINNO CORSA)
    qui = M['QUI']
    posti = [os.path.join(qui, 'textures', 'gt-gomma.png')]
    im = bpy.data.images.load(os.path.abspath(next(p for p in posti if os.path.exists(p))), check_existing=True)
    nodi = GOMMA.node_tree
    b = next(n for n in nodi.nodes if n.type == 'BSDF_PRINCIPLED')
    t = next((n for n in nodi.nodes if n.type == 'TEX_IMAGE'), None) or nodi.nodes.new('ShaderNodeTexImage')
    t.image = im
    nodi.links.new(t.outputs['Color'], b.inputs['Base Color'])

    for nome, asse, cx, h, D, inclina in RUOTE:
        q = math.radians(inclina)  # in alto pendono verso l'auto
        giro = lambda V: np.c_[V[:, 0] * math.cos(q) - V[:, 2] * math.sin(q), V[:, 1], V[:, 0] * math.sin(q) + V[:, 2] * math.cos(q)]  # noqa: E731,B023
        # gomma: tallone, fianco, spalla tonda, battistrada appena bombato
        m = linea([(.1495 + D, .2500, 1), (.1555 + D, .2540), (h - .0055, .2660), (h - .0005, .2850), (h - .0015, .3050), (h - .0085, .3240), (h - .0215, .3400), (h - .0400, .3485), (h - .0700, .3522),
                   (h - .1100, .3536), (0, RAGGIO)], .006)
        fuori = [tuple(p) for p in m]
        V, F = tornio(fuori + [(-x, r) for x, r in fuori[:-1][::-1]], 160)
        cz = -giro(V)[:, 2].min()
        dove = lambda V: giro(np.asarray(V, float)) + [cx, asse, cz]  # noqa: E731,B023
        V0, F = verso_fuori(V, F)
        for s in (1, -1):
            o = oggetto('ruota_%s%s_gomma' % (nome, 'D' if s > 0 else 'S'), dove(V0) * [s, 1, 1], F if s > 0 else [f[::-1] for f in F], GOMMA, specchia=False, gradi=40)
            me = o.data
            uv = me.uv_layers.new(name='scritte')
            co = np.array([v.co[:] for v in me.vertices]) * [s, 1, 1] - [cx, asse, cz]
            co = np.c_[co[:, 0] * math.cos(q) + co[:, 2] * math.sin(q), co[:, 1], -co[:, 0] * math.sin(q) + co[:, 2] * math.cos(q)]
            for p in me.polygons:
                lato = all(co[v, 0] > h - .05 for v in p.vertices)
                for k, v in zip(p.loop_indices, p.vertices):
                    uv.data[k].uv = (co[v, 1] * s / .731 + .5, co[v, 2] / .731 + .5) if lato else (.001, .001)

        def metti(cosa, pezzi, mat, gradi=35, D_=0):
            V, F = unisci(pezzi)  # noqa: B023
            oggetto('ruota_%s_%s' % (nome, cosa), *verso_fuori(dove(V + [D_, 0, 0]), F), mat, gradi=gradi)  # noqa: B023

        metti('cerchio', [tornio([(x + math.copysign(D, x), r) for x, r in CERCHIO_], 132)], NERO_LUCIDO, 28)
        metti('razze', razze(D), NERO_LUCIDO, 32)
        metti('mozzo', [tornio([(.040 + D, .020), (.040 + D, .0520), (.052 + D, .0545), (.0985 + D, .0500), (.0993 + D, .0490), (.0993 + D, .0395), (.0970 + D, .0385), (.0970 + D, .020)], 88)], NERO_LUCIDO, 30)
        B, P, N = dado(D)
        metti('dado', B, BRONZO)
        metti('perno', P, PERNO)
        metti('fori', N, BUIO)
        metti('disco', disco(), DISCO, 30, D)
        metti('campana', campana(), CAMPANA, 30, D)
        metti('fermagli', [blocco(.0300, .0375, .1030, .1135, G * (round(34 * k / 8) + .5) / 34, .0036) for k in range(8)], FERRO, 30, D)
        # tamburo in carbonio attorno al disco, col bordo chiaro, e fondo scuro
        metti('tamburo', [tornio([(-.100, .186), (-.100, .192), (.004, .192), (.004, .186)], 110), tornio([(-.040, .030), (-.040, .187), (-.036, .187), (-.036, .030)], 72),
                          tornio([(-.104, .186), (-.104, .2195), (-.100, .2195), (-.100, .186)], 110)], CARBONIO, 30, D)
        metti('anello', [tornio([(.003, .1835), (.003, .1925), (.022, .1925), (.0245, .1910), (.0245, .1850), (.0235, .1835)], 120)], ANELLO, 30, D)
        # pinza in basso: due mezzi corpi, ponti sopra al disco, pastiglie, coperchi dei pistoncini e viti
        c = contorno_pinza()
        for k, (x0, x1) in enumerate(((.0385, .0560), (-.0270, -.0095))):
            prisma('ruota_%s_pinza_%d' % (nome, k), c, lambda p, t: tuple(dove([[x0 + (x1 - x0) * t + D, p[0], -p[1]]])[0]), NICHEL, smusso=.0022)  # noqa: B023
        ponti = []
        for g0, g1 in ((-.50, -.30), (-.07, .07), (.30, .50)):
            a = np.linspace(g0, g1, 9)
            ponti.append(piastra([(r * math.sin(w), -r * math.cos(w)) for r, ws in ((.1690, a), (.1760, a[::-1])) for w in ws], -.012, .041))
        metti('pinza_ponti', ponti, NICHEL, 30, D)
        metti('pastiglie', [piastra([(a, -b) for a, b in ((-.066, .116), (.066, .116), (.072, .130), (.064, .1535), (0, .1640), (-.064, .1535), (-.072, .130))], x0, x1) for x0, x1 in ((.0315, .0390), (-.0100, -.0015))], DISCO, 30, D)
        # rilievi della faccia fuori: piastra in alto, listello curvo, coperchi tondi, orecchie
        prisma('ruota_%s_pinza_piastra' % nome, [(-.066, .1035), (.066, .1035), (.068, .1060), (.068, .1150), (.066, .1175), (-.066, .1175), (-.068, .1150), (-.068, .1060)],
               lambda p, t: tuple(dove([[.0550 + .0050 * t + D, p[0], -p[1]]])[0]), NICHEL, smusso=.0018)  # noqa: B023
        a = np.linspace(-.56, .56, 25)
        prisma('ruota_%s_pinza_listello' % nome, [(r * math.sin(w), r * math.cos(w) - o_) for r, o_, ws in ((.1400, .0150, a), (.1400, .0105, a[::-1])) for w in ws],
               lambda p, t: tuple(dove([[.0550 + .0035 * t + D, p[0], -p[1]]])[0]), NICHEL, smusso=.001)  # noqa: B023
        tappi, viti = [], []
        for w in (-.36, 0, .36):
            y_, z_ = .1505 * math.sin(w), -.1505 * math.cos(w)
            tappi += [cilindro(.0550, .0590, .0158, y_, z_, 36, .93), cilindro(.0585, .0604, .0100, y_, z_, 30, .9)]
        for y_, z_, r in ((-.0935, -.1285, .0052), (.0935, -.1285, .0052), (-.0270, -.1620, .0034), (.0270, -.1620, .0034), (-.0600, -.1105, .0030), (.0600, -.1105, .0030)):
            viti.append(cilindro(.0550, .0605 if r < .0034 else .0590, r, y_, z_, 6, .92))
        viti += [cilindro(.0555, .0655, .0030, s * .0760, -.1450, 10, .7) for s in (1, -1)]  # spurghi
        metti('pinza_tappi', tappi, NICHEL, 30, D)
        metti('pinza_viti', viti, FERRO, 30, D)
