# Binotto GT, Genesis GMR-001: gomme, cerchi a sei coppie di razze, dadi, dischi, campane e pinze. Lo usa genesis_build.py: costruisci().
# Piano della ruota: x lungo il mozzo verso fuori dal centro della gomma, r raggio, angoli dall'alto verso la coda.
# Mezza coppia di razze, dado e pinze sono misurati (genesis_ruote.json); gomma, canale, disco e campana sono torniti qui.
import json
import math
import os

import numpy as np

G = 2 * math.pi
# nome, centro, campanatura in gradi, D = gomma piu' larga per lato, razze piu' in fuori, canale piu' indietro, disco: faccia dietro e davanti
RUOTE = (('A', (.8205, -1.4537, .3563), 2.5, 0, 0, 0, (-.042, -.007)), ('P', (.8086, 1.6962, .3564), 2.0, .0176, .0163, .0244, (-.013, .022)))
COPPIA = math.radians(-62.2)  # dove sta la coppia colorata
FINE = .2275  # dove finisce la fascia colorata, vicino al bordo
GOMMA = [(.1560, .2400), (.1595, .2436), (.1612, .2490), (.1640, .2528), (.1660, .2580), (.1676, .2660), (.1686, .2760), (.1684, .2860), (.1660, .2980), (.1594, .3145), (.1522, .3290),
         (.1500, .3340), (.1462, .3375), (.1375, .3432), (.1240, .3475), (.1105, .3508), (.0920, .3530), (.0730, .3537), (0, .3540)]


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


def sotto(V, F, N, z0):  # tiene i triangoli sotto quota z0, tagliati dritti
    V, out, nn = V.tolist(), [], []
    for f, n in zip(F.tolist(), N):
        z = [V[i][2] - z0 for i in f]
        p, m = [], []
        for i in range(3):
            j = (i + 1) % 3
            if z[i] <= 0:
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
    return np.array(V), np.array(out), np.array(nn)


def costruisci(M):
    bpy, bmesh, mat = M['bpy'], M['bmesh'], M['materiale']
    CERCHIO = mat('genesis_cerchio', (.016, .016, .017), .36, .5)
    COLORI = dict(A=mat('genesis_razza_davanti', (.50, .86, .01), .35), P=mat('genesis_razza_dietro', (.95, .060, .006), .35))
    GOMME = mat('genesis_gomme', (.022, .022, .023), .78)
    DADO = mat('genesis_dado', (.060, .060, .064), .30, 1)
    DISCO = mat('genesis_disco', (.030, .030, .032), .55, .15)
    CAMPANA = mat('genesis_campana', (.11, .108, .105), .38, 1)
    PINZA = mat('genesis_pinza', (.022, .022, .024), .32, .6)
    FERRO = mat('genesis_ferro', (.30, .30, .30), .3, 1)
    # scritte delle gomme: lo stesso disegno delle altre auto (BINOTTO, SBINNO CORSA)
    im = bpy.data.images.load(os.path.join(M['QUI'], 'textures', 'gt-gomma.png'), check_existing=True)
    nodi = GOMME.node_tree
    t = next((n for n in nodi.nodes if n.type == 'TEX_IMAGE'), None) or nodi.nodes.new('ShaderNodeTexImage')
    t.image = im
    nodi.links.new(t.outputs['Color'], next(n for n in nodi.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'])

    with open(os.path.join(M['QUI'], 'genesis_ruote.json'), encoding='utf-8') as f:
        J = json.load(f)
    P = {}
    for n, g in J['pezzi'].items():
        L, C = M['apri'](g, J['unita'])
        v, f, a, _ = M['superficie'](n, L, C, None, (), g['scala'], True)
        P[n] = (v - [.5, 0, 0], f, a)
    # mezza coppia: ai due piani di specchio le direzioni restano nel piano, cosi' non si vede la cucitura
    for n in ('razza', 'fascia'):
        v, f, a = P[n]
        for q in ((0, 1, 0), (0, math.cos(G / 12), -math.sin(G / 12))):
            q = np.array(q)
            d = v @ q
            v[np.abs(d) < 1.2e-4] -= np.outer(d[np.abs(d) < 1.2e-4], q)
            s = (np.abs(v @ q) < 1e-7)[f] & (np.abs(a @ q) < .6)
            a = np.where(s[:, :, None], a - (a @ q)[:, :, None] * q, a)
        P[n] = (v, f, a / np.maximum(np.linalg.norm(a, axis=2), 1e-9)[:, :, None])
    P['fascia'] = sotto(*P['fascia'], FINE)

    for nome, centro, inclina, D, su, giu, (d0, d1) in RUOTE:
        q = math.radians(inclina)  # in alto pendono verso l'auto
        R = np.array([(math.cos(q), 0, -math.sin(q)), (0, 1, 0), (math.sin(q), 0, math.cos(q))])

        def metti(cosa, V, F, m, N=None, gradi=35, lati=(1, -1)):
            V = np.asarray(V, float) @ R + centro  # noqa: B023
            VV = np.vstack([V * (s, 1, 1) for s in lati])
            FF = [tuple(i + k * len(V) for i in (t if s > 0 else t[::-1])) for k, s in enumerate(lati) for t in (F.tolist() if hasattr(F, 'tolist') else F)]
            me = bpy.data.meshes.new('genesis_ruota_%s_%s' % (nome, cosa))  # noqa: B023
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
        # razze: dodici mezze coppie, una coppia con la fascia colorata
        for n, giri, m in (('razza', range(6), CERCHIO), ('fascia', range(1), COLORI[nome])):
            v, f, a = P[n]
            VV, FF, NN, k = [], [], [], 0
            for i in giri:
                for s in (1, -1):
                    g = COPPIA + i * G / 6
                    VV.append(gira(v * (1, s, 1), g) + [su, 0, 0])
                    c = gira((a * (1, s, 1)).reshape(-1, 3), g).reshape(-1, 3, 3)
                    FF.append((f if s > 0 else f[:, ::-1]) + k)
                    NN.append(c if s > 0 else c[:, ::-1])
                    k += len(v)
            metti(n, np.vstack(VV), np.vstack(FF), m, np.vstack(NN))
        x = .0605 + su
        metti('canale', *tornio([(x, .2470), (.02, .2462), (-.140 - giu, .2462), (-.1545 - giu, .2476), (-.1590 - giu, .2515), (-.1630 - giu, .2530), (-.1675 - giu, .2515), (-.1693 - giu, .2478), (-.1690 - giu, .2330),
                                 (-.1660 - giu, .2262), (-.1400 - giu, .2235), (.060 + su, .2225), (.085 + su, .2190), (.100 + su, .2110), (.1075 + su, .2040), (.1085 + su, .2050), (.095 + su, .2400)], 180), CERCHIO, gradi=40)
        metti('mozzo', *tornio([(p + su, r) for p, r in ((.0425, .0730), (.0432, .0748), (.0465, .0746), (.0520, .0708), (.0580, .0716), (.0625, .0737), (.0625, .0480), (.0425, .0480))], 96), CERCHIO)
        v, f, a = P['dado']
        metti('dado', v + [su, 0, 0], f, DADO, a)
        metti('dado_anello', *unisci([tornio([(p + su, r) for p, r in ((.1230, .0255), (.1262, .0262), (.1266, .0268), (.1266, .0308), (.1230, .0316))], 72)]
                                     + [piastra(arco(.0258, .0312, w - .13, w + .13, 8), .127 + su, .142 + su) for w in (math.radians(-123), math.radians(59))]), FERRO)
        metti('perni', *unisci([piastra(tondo(.0570, COPPIA + (i + .5) * G / 6, .0062), .060 + su, .1085 + su, .0010) for i in range(6)]), FERRO)
        metti('valvola', *unisci([piastra(tondo(.2146, COPPIA, r), p + su, z + su, .0006) for r, p, z in ((.0060, .1270, .1410), (.0036, .1400, .1450), (.0042, .1445, .1490))]), FERRO)
        # disco in carbonio: due facce con l'aria in mezzo, i setti e la corona dentata della campana
        m, w = (d0 + d1) / 2, d1 - d0
        metti('disco', *unisci([tornio([(p, .1072), (p, .1762), (p + .0014 * s, .1776), (c - .0008 * s, .1776), (c, .1768), (c, .1072)], 160) for p, c, s in ((d0, m - w * .16, 1), (d1, m + w * .16, -1))]
                               + [tornio([(m - .002, .1000), (m - .002, .1100), (m + .002, .1100), (m + .002, .1000)], 96)]
                               + [piastra(arco(.1150, .1766, i * G / 64 - .016, i * G / 64 + .016, 3), m - w * .17, m + w * .17) for i in range(64)]), DISCO, gradi=30)
        g = np.arange(540) * G / 540
        dente = .1068 + .0030 * np.tanh(2.2 * np.cos(45 * g))
        bordo = np.c_[dente * np.sin(g), dente * np.cos(g)]
        metti('campana', *unisci([piastra(bordo, d1 - .010, d1 - .003, .0005), tornio([(d1 - .004, .0790), (d1 + .0005, .0770), (d1 + .0020, .0740), (d1 + .0020, .0300), (d1 - .004, .0300)], 96),
                                  tornio([(d0 + .004, .0005), (d0 + .004, .0960), (d0 + .007, .0980), (d1 - .004, .0980), (d1 - .004, .0005)], 96)]), CAMPANA, gradi=30)
        metti('boccole', *unisci([piastra(arco(.1000, .1140, i * G / 9 - .050, i * G / 9 + .050, 6), d1 - .005, d1 + .0008) for i in range(9)]
                                 + [piastra(tondo(.1075, i * G / 9, .0030, 14), d1, d1 + .0024) for i in range(9)]), FERRO)
        metti('stelo', *tornio([(d1, .0005), (d1, .0400), (d1 + .012, .0385), (.060 + su, .0360), (.112 + su, .0360), (.112 + su, .0005)], 48), CAMPANA)
        # pinza misurata, pastiglie e forcella verso l'auto
        v, f, a = P['pinza' + nome]
        w, fuori = (math.radians(-102), .006) if nome == 'A' else (math.radians(98), .014)
        v = v + [0, fuori * math.sin(w), fuori * math.cos(w)]
        r = np.hypot(v[:, 1], v[:, 2])  # i labbri in cima e in fondo scavalcano il disco senza toccarlo
        k = (v[:, 0] > d0 - .0080) & (v[:, 0] < d1 + .0080) & (r < .1800)
        v[k, 1:] *= (.1800 / r[k])[:, None]
        metti('pinza', v, f, PINZA, a)
        metti('pastiglie', *unisci([piastra(arco(.1290, .1760, w - .42, w + .42, 30), x0, x1) for x0, x1 in ((d1 + .0008, d1 + .0110), (d0 - .0008, d0 - .0110))]), DISCO)
