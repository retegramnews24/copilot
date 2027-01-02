# Binotto GT, Cadillac V-Series.R: gomme, cerchi a cinque coppie di razze, dadi, dischi, campane e pinze. Lo usa cadillac_build.py: costruisci().
# Piano della ruota: x lungo il mozzo verso fuori dal centro della gomma, r raggio, angoli dall'alto verso la coda.
# Mezza coppia di razze e pinze sono misurate (cadillac_ruote.json); gomma, canale, dado, corona, disco e campana sono costruiti qui.
import json
import math
import os

import numpy as np

G = 2 * math.pi
# nome, centro, campanatura in gradi, D = gomma piu' larga per lato, razze piu' in fuori, dado piu' in fuori, canale piu' indietro,
# disco: faccia dietro, faccia davanti e raggio, punta dello stelo, pinza: centro in gradi
RUOTE = (('A', (.8101, -1.48297, .35828), 2.78, 0, 0, 0, 0, (-.0610, -.0280, .1890), .0472, 91),
         ('P', (.7990, 1.66594, .35796), 2.57, .0185, .0178, .0227, .0150, (-.0250, .0082, .1801), .0650, -105))
COPPIA = dict(A=math.radians(-161.5), P=math.radians(69))  # dove sta la coppia colorata
MEZZA = math.radians(20.5)  # dal mezzo della coppia al mezzo di una razza
COLORE = (.070, .2035)  # da dove a dove e' colorata la razza
LARGA = .021  # mezza larghezza colorata
GOMMA = [(.1604, .2454), (.1625, .2503), (.1650, .2524), (.1663, .2569), (.1679, .2657), (.1688, .2785), (.1690, .2821), (.1685, .2857), (.1666, .2999), (.1615, .3128), (.1585, .3194), (.1522, .3310),
         (.1502, .3352), (.1487, .3380), (.1460, .3403), (.1379, .3454), (.1245, .3499), (.1108, .3526), (.0921, .3546), (.0731, .3557), (0, .3564)]


def tornio(profilo, n=96):  # profilo chiuso fatto girare attorno al mozzo
    P = np.array(profilo, float)
    a = np.arange(n) * G / n
    V = np.stack([np.repeat(P[:, 0], n), np.outer(P[:, 1], np.sin(a)).ravel(), np.outer(P[:, 1], np.cos(a)).ravel()], 1)
    m = len(P)
    return V, [(j * n + k, j * n + (k + 1) % n, (j + 1) % m * n + (k + 1) % n, (j + 1) % m * n + k) for j in range(m) for k in range(n)]


def piastra(C, x0, x1, smusso=.0006):  # contorno (y, z) con spessore e spigolo smussato; C stellato attorno al centro
    C = np.array(C, float)
    n = len(C)
    c = C.mean(0)
    d = C - c
    K = c + d * (1 - smusso / np.linalg.norm(d, axis=1))[:, None]
    s = smusso if x1 > x0 else -smusso
    V = np.vstack([np.c_[np.full(n, x), q] for x, q in ((x0, K), (x0 + s, C), (x1 - s, C), (x1, K))])
    return V, [(j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k) for j in range(3) for k in range(n)] + [tuple(range(n))[::-1], tuple(range(3 * n, 4 * n))]


def tondo(r, a, rr, n=18):  # cerchietto a distanza r e angolo a
    w = np.arange(n) * G / n
    return np.c_[r * math.sin(a) + rr * np.sin(w), r * math.cos(a) + rr * np.cos(w)]


def arco(r0, r1, a0, a1, n=24):
    w = np.linspace(a0, a1, n)
    return np.vstack([np.c_[r0 * np.sin(w), r0 * np.cos(w)], np.c_[r1 * np.sin(w[::-1]), r1 * np.cos(w[::-1])]])


def gira(V, a):  # gira attorno al mozzo
    c, s = math.cos(a), math.sin(a)
    return np.c_[V[:, 0], V[:, 1] * c + V[:, 2] * s, V[:, 2] * c - V[:, 1] * s]


def unisci(P):
    V, F, k = [], [], 0
    for v, f in P:
        V.append(v)
        F += [tuple(i + k for i in q) for q in f]
        k += len(v)
    return np.vstack(V), F


def profilo_gomma(D):
    P = np.array([(x + D, r) if x > .05 else (x, r) for x, r in GOMMA])
    t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    m = np.gradient(P, t, axis=0)
    m[-1] = (-1, 0)
    x = np.linspace(0, t[-1], 70)
    i = np.clip(np.searchsorted(t, x) - 1, 0, len(t) - 2)
    h = (t[i + 1] - t[i])[:, None]
    u = (x - t[i])[:, None] / h
    Q = (2 * u**3 - 3 * u**2 + 1) * P[i] + (u**3 - 2 * u**2 + u) * h * m[i] + (3 * u**2 - 2 * u**3) * P[i + 1] + (u**3 - u**2) * h * m[i + 1]
    return np.vstack([Q, (Q * (-1, 1))[:-1][::-1]])


def taglia(V, F, N, d, z0):  # divide i triangoli col piano d * p = z0: sotto e sopra
    V, parti = V.tolist(), (([], []), ([], []))
    for f, n in zip(F.tolist(), N):
        z = [float(np.dot(V[i], d)) - z0 for i in f]
        for (out, nn), s in zip(parti, (1, -1)):
            p, m = [], []
            for i in range(3):
                j = (i + 1) % 3
                if z[i] * s <= 0:
                    p.append(f[i])
                    m.append(n[i])
                if z[i] * z[j] < 0:
                    t = z[i] / (z[i] - z[j])
                    V.append([V[f[i]][k] * (1 - t) + V[f[j]][k] * t for k in range(3)])
                    p.append(len(V) - 1)
                    m.append(n[i] * (1 - t) + n[j] * t)
            for k in range(1, len(p) - 1):
                out.append([p[0], p[k], p[k + 1]])
                nn.append([m[0], m[k], m[k + 1]])
    return np.array(V), [(np.array(a), np.array(b)) for a, b in parti]


def costruisci(M):
    bpy, bmesh, mat = M['bpy'], M['bmesh'], M['materiale']
    CERCHIO = mat('cadillac_cerchio', (.016, .016, .017), .36, .5)
    COLORI = dict(A=mat('cadillac_razza_davanti', (.012, .55, .022), .35), P=mat('cadillac_razza_dietro', (.72, .022, .016), .35))
    GOMME = mat('cadillac_gomme', (.022, .022, .023), .78)
    DADO = mat('cadillac_dado', (.19, .185, .18), .26, 1)
    DISCO = mat('cadillac_disco', (.030, .030, .032), .55, .15)
    CAMPANA = mat('cadillac_campana', (.11, .108, .105), .38, 1)
    PINZA = mat('cadillac_pinza', (.022, .022, .024), .32, .6)
    FERRO = mat('cadillac_ferro', (.30, .30, .30), .3, 1)
    # scritte delle gomme: lo stesso disegno delle altre auto (BINOTTO, SBINNO CORSA)
    im = bpy.data.images.load(os.path.join(M['QUI'], 'textures', 'gt-gomma.png'), check_existing=True)
    nodi = GOMME.node_tree
    t = next((n for n in nodi.nodes if n.type == 'TEX_IMAGE'), None) or nodi.nodes.new('ShaderNodeTexImage')
    t.image = im
    nodi.links.new(t.outputs['Color'], next(n for n in nodi.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'])

    with open(os.path.join(M['QUI'], 'cadillac_ruote.json'), encoding='utf-8') as f:
        J = json.load(f)
    P = {}
    for n, g in J['pezzi'].items():
        L, C = M['apri'](g, J['unita'])
        v, f, a, _ = M['superficie'](n, L, C, None, (), g['scala'], True)
        P[n] = (v - [.5, 0, 0], f, a)
    # mezza coppia: ai due piani di specchio le direzioni restano nel piano, cosi' non si vede la cucitura
    v, f, a = P.pop('razza')
    for q in ((0, 1, 0), (0, math.cos(G / 10), -math.sin(G / 10))):
        q = np.array(q)
        d = v @ q
        v[np.abs(d) < 1.2e-4] -= np.outer(d[np.abs(d) < 1.2e-4], q)
        s = (np.abs(v @ q) < 1e-7)[f] & (np.abs(a @ q) < .6)
        a = np.where(s[:, :, None], a - (a @ q)[:, :, None] * q, a)
    a = a / np.maximum(np.linalg.norm(a, axis=2), 1e-9)[:, :, None]
    u = np.array([0, math.sin(MEZZA), math.cos(MEZZA)])
    w, resto, mezzo = v, [], (f, a)
    for d, z0 in ((u, COLORE[1]), (-u, -COLORE[0]), ([0, u[2], -u[1]], LARGA), ([0, -u[2], u[1]], LARGA)):  # sotto la punta, sopra il mozzo e ai lati
        w, (mezzo, fuori) = taglia(w, *mezzo, d, z0)
        if len(fuori[0]):
            resto.append(fuori)
    t = w[mezzo[0]]
    t = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
    k = t[:, 0] > .5 * np.linalg.norm(t, axis=1)  # colorata solo la faccia davanti, i fianchi restano neri come nelle foto
    c = w[mezzo[0]].mean(1)
    i = (c @ u / .006).astype(int)
    alto = np.full(i.max() + 1, -9.)
    np.maximum.at(alto, i[k], c[k, 0])
    k &= c[:, 0] > alto[i] - .008
    resto.append((mezzo[0][~k], mezzo[1][~k]))
    mezzo = (mezzo[0][k], mezzo[1][k])
    P['razza'] = (v, f, a)
    P['punte'] = (w, np.vstack([q[0] for q in resto]), np.vstack([q[1] for q in resto]))
    P['fascia'] = (w, *mezzo)

    for nome, centro, inclina, D, su, sd, giu, (d0, d1, RD), punta, dove in RUOTE:
        q = math.radians(inclina)  # in alto pendono verso l'auto
        R = np.array([(math.cos(q), 0, -math.sin(q)), (0, 1, 0), (math.sin(q), 0, math.cos(q))])

        def metti(cosa, V, F, m, N=None, gradi=35, lati=(1, -1)):
            V = np.asarray(V, float) @ R + centro  # noqa: B023
            VV = np.vstack([V * (s, 1, 1) for s in lati])
            FF = [tuple(i + k * len(V) for i in (t if s > 0 else t[::-1])) for k, s in enumerate(lati) for t in (F.tolist() if hasattr(F, 'tolist') else F)]
            me = bpy.data.meshes.new('cadillac_ruota_%s_%s' % (nome, cosa))  # noqa: B023
            me.from_pydata(VV.tolist(), [], FF)
            if N is None:
                bm = bmesh.new()
                bm.from_mesh(me)
                bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
                bm.to_mesh(me)
                bm.free()
                me.shade_smooth()
                me.set_sharp_from_angle(angle=math.radians(gradi))
            else:
                me.shade_smooth()
                N = N @ R  # noqa: B023
                me.normals_split_custom_set(np.vstack([(N if s > 0 else N[:, ::-1]) * (s, 1, 1) for s in lati]).reshape(-1, 3).tolist())
            me.materials.append(m)
            o = bpy.data.objects.new(me.name, me)
            o.location.x = M['ACCANTO']
            M['raccolta'].objects.link(o)
            return o

        # gomma, una per lato: le scritte si leggono dritte da tutte e due le parti
        V, F = tornio(profilo_gomma(D), 180)
        for s in (1, -1):
            me = metti('gomma_' + ('S' if s > 0 else 'D'), V, F, GOMME, gradi=60, lati=(s,)).data
            uv = me.uv_layers.new(name='scritte')
            for p in me.polygons:
                lato = all(V[i, 0] > .12 + D for i in p.vertices)
                for k, i in zip(p.loop_indices, p.vertices):
                    uv.data[k].uv = (V[i, 1] * s / .731 + .5, V[i, 2] / .731 + .5) if lato else (.001, .001)
        # razze: dieci mezze coppie, una coppia con la parte di mezzo colorata
        for n, pezzi, m in (('razza', [('razza', i) for i in range(1, 5)] + [('punte', 0)], CERCHIO), ('fascia', [('fascia', 0)], COLORI[nome])):
            VV, FF, NN, k = [], [], [], 0
            for c, i in pezzi:
                v, f, a = P[c]
                for s in (1, -1):
                    g = COPPIA[nome] + i * G / 5
                    VV.append(gira(v * (1, s, 1), g) + [su, 0, 0])
                    c = gira((a * (1, s, 1)).reshape(-1, 3), g).reshape(-1, 3, 3)
                    FF.append((f if s > 0 else f[:, ::-1]) + k)
                    NN.append(c if s > 0 else c[:, ::-1])
                    k += len(v)
            metti(n, np.vstack(VV), np.vstack(FF), m, np.vstack(NN))
        canale = [(.1595, .2325), (.1605, .2500), (.1560, .2470), (.1400, .2440), (.0900, .2400), (-.1350, .2400), (-.1530, .2455), (-.1586, .2508), (-.1609, .2507), (-.1639, .2495), (-.1652, .2474), (-.1659, .2436),
                  (-.1650, .2400), (-.1613, .2362), (-.1534, .2329), (-.1329, .2276), (-.0981, .2233), (-.0498, .2201), (.0087, .2176), (.0736, .2157), (.1030, .2148), (.1075, .2120), (.1090, .2062), (.1150, .2085), (.1290, .2290)]
        metti('canale', *tornio([(p + (su if p > .05 else -giu if p < -.05 else 0), r) for p, r in canale], 180), CERCHIO, gradi=40)
        metti('mozzo', *tornio([(p + su, r) for p, r in ((.0278, .0733), (.0300, .0735), (.0620, .0724), (.0620, .0420), (.0278, .0420))], 96), CERCHIO)
        # corona del dado: flangia, diciannove costole, collare con i denti e due fermi
        C = [tornio([(p + sd, r) for p, r in ((.0900 - sd + su, .0410), (.0936, .0438), (.0942, .0445), (.0967, .0445), (.0973, .0439), (.0973, .0400), (.0945, .0392), (.0945, .0310), (.0960, .0250), (.0900 - sd + su, .0250))], 114),
             tornio([(p + sd, r) for p, r in ((.0940, .0262), (.0940, .0325), (.1050, .0318), (.1070, .0305), (.1070, .0262))], 114)]
        for i in range(19):
            a = i * G / 19
            C.append(piastra(arco(.0300, .0398, a - .050, a + .050, 4), .0940 + sd, .1052 + sd, .0006))
            C.append(piastra(arco(.0266, .0316, a - .075, a + .075, 4), .1060 + sd, .1130 + sd, .0006))
        for a in (0, math.pi):
            C.append(piastra(arco(.0266, .0308, a - .26, a + .26, 8), .1120 + sd, .1245 + sd, .0014))
        metti('corona', *unisci(C), CERCHIO, gradi=30)
        metti('dado', *tornio([(p + sd, r) for p, r in ((.0930, .0005), (.0930, .0258), (.0985, .0263), (.1286, .0263), (.1347, .0260), (.1373, .0256), (.1408, .0249), (.1434, .0240), (.1460, .0226), (.1480, .0208), (.1497, .0187), (.1509, .0162), (.1518, .0130),
                                                         (.1523, .0093), (.1525, .0050), (.1525, .0005))], 72), DADO, gradi=50)
        metti('valvola', *unisci([piastra(tondo(.2120, COPPIA[nome] + G / 10, r), p + su, z + su, .0006) for r, p, z in ((.0060, .1180, .1290), (.0036, .1280, .1340), (.0042, .1335, .1380))]), FERRO)
        # disco in carbonio: due facce con l'aria in mezzo, i setti e la corona dentata della campana
        m, w = (d0 + d1) / 2, d1 - d0
        metti('disco', *unisci([tornio([(p, .1338), (p, RD - .0014), (p + .0014 * s, RD), (c - .0008 * s, RD), (c, RD - .0008), (c, .1338)], 180) for p, c, s in ((d0, m - w * .16, 1), (d1, m + w * .16, -1))]
                               + [tornio([(m - .002, .1290), (m - .002, .1400), (m + .002, .1400), (m + .002, .1290)], 120)]
                               + [piastra(arco(.1400, RD - .0010, i * G / 72 - .014, i * G / 72 + .014, 3), m - w * .17, m + w * .17) for i in range(72)]), DISCO, gradi=30)
        g = np.arange(600) * G / 600
        dente = .1305 + .0028 * np.tanh(2.2 * np.cos(50 * g))
        bordo = np.c_[dente * np.sin(g), dente * np.cos(g)]
        metti('campana', *unisci([piastra(bordo, d1 - .012, d1 - .004, .0005),
                                  tornio([(d1 - .005, .1246), (d1 - .0005, .1246), (d1 + .0003, .1215), (d1 + .0012, .1110), (d1 - .0010, .0985), (d1 - .0050, .0935), (d1 - .0050, .0925), (d1 - .0030, .0860), (d1 + .0003, .0760), (d1 + .0005, .0300), (d1 - .009, .0300), (d1 - .009, .1246)], 120),
                                  tornio([(d0 + .004, .0005), (d0 + .004, .1240), (d0 + .008, .1246), (d1 - .009, .1246), (d1 - .009, .0005)], 96)]), CAMPANA, gradi=30)
        metti('boccole', *unisci([piastra(tondo(.1075, (i * 60 - 15) * G / 360, .0052, 6), d1, d1 + .0022) for i in range(6)]
                                 + [piastra(tondo(.1075, (i * 60 - 15) * G / 360, .0030, 14), d1 + .0015, d1 + .0038) for i in range(6)]), FERRO)
        metti('stelo', *tornio([(d1, .0005), (d1, .0416), (d1 + .0125, .0412), (d1 + .0215, .0384), (d1 + .0480, .0302), (punta, .0294), (punta, .0005)] if nome == 'A' else
                               [(d1, .0005), (d1, .0416), (d1 + .0125, .0412), (d1 + .0215, .0384), (d1 + .0480, .0302), (.0856, .0294), (.0856, .0005)], 60), CAMPANA)
        # pinza misurata e pastiglie
        v, f, a = P['pinza' + nome]
        r = np.hypot(v[:, 1], v[:, 2])  # il ponte scavalca il disco e i fianchi gli stanno accanto, senza toccarlo
        largo = np.clip(1 - np.maximum(np.maximum(d0 - .0045 - v[:, 0], v[:, 0] - d1 - .0045), 0) / .006, 0, 1)
        k = (largo > 0) & (r > RD - .016) & (r < RD + .0018)
        v[k, 1:] *= (1 + largo[k] * ((RD + .0018) / r[k] - 1))[:, None]
        k = (r <= RD - .016) & (v[:, 0] > d0 - .0016) & (v[:, 0] < d1 + .0016)
        v[k, 0] = np.where(v[k, 0] > m, d1 + .0016, d0 - .0016)
        t = v[f]  # via le briciole nascoste nella fessura, che resterebbero dentro al disco
        b = np.array([(i, j, 6 - i - j) for i in range(7) for j in range(7 - i)]) / 6
        q = (t[:, None] * b[None, :, :, None]).sum(2)
        k = ~((q[:, :, 0] > d0 - .0003) & (q[:, :, 0] < d1 + .0003) & (np.hypot(q[:, :, 1], q[:, :, 2]) < RD + .0003)).any(1)
        print('pinza', nome, 'triangoli tolti dalla fessura', int((~k).sum()))
        metti('pinza', v, f[k], PINZA, a[k])
        w, r0, r1 = (math.radians(dove), RD - .044, RD - .001)
        metti('pastiglie', *unisci([piastra(arco(r0, r1, w - .40, w + .40, 30), x0, x1, .001) for x0, x1 in ((d1 + .0006, d1 + .0200), (d0 - .0006, d0 - .0200))]), DISCO)
