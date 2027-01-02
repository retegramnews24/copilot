# Binotto GT, Genesis GMR-001: bracci, tiranti, puntoni, portamozzi, semiassi, cambio, ammortizzatori e paratia. Lo usa genesis_build.py: costruisci().
# genesis_sospensioni.json: «pezzi» = superfici misurate (portamozzi, snodi, cambio, organi); «aste» = bracci e tubi a sezioni ellittiche: centro, mezzo asse
# lungo, mezzo asse corto, direzione dell'asse lungo. Soffietti, tubi dei freni e cavi non sono misurati: sono messi dove passano senza toccare.
import json
import math
import os

import numpy as np
from genesis_ruote import RUOTE

G = 2 * math.pi

# tubi dei freni: sopra il braccio alto, poi alla pinza
TUBI = (((.440, -1.190, .455), (.550, -1.270, .453), (.640, -1.335, .456), (.690, -1.420, .485), (.705, -1.500, .497), (.722, -1.575, .470), (.745, -1.622, .400)),
        ((.500, 1.636, .448), (.600, 1.648, .466), (.670, 1.700, .497), (.700, 1.790, .490), (.725, 1.855, .440), (.742, 1.878, .380)))


def asta(S, n=28):  # solido a sezioni ellittiche
    S = np.array(S, float)
    w = np.arange(n) * G / n
    asse = S[-1, :3] - S[0, :3]
    asse /= np.linalg.norm(asse)
    V = []
    for s in S:
        d = s[5:8] - asse * (s[5:8] @ asse)
        d /= np.linalg.norm(d)
        V.append(s[:3] + s[3] * np.cos(w)[:, None] * d + s[4] * np.sin(w)[:, None] * np.cross(asse, d))
    m = len(S)
    return np.vstack(V), [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(m - 1) for i in range(n)] + [tuple(range(n))[::-1], tuple(range((m - 1) * n, m * n))]


def giro(a, b, profilo, n=40):  # solido tondo da a verso b: (distanza, raggio)
    a, b = np.array(a, float), np.array(b, float)
    d = (b - a) / np.linalg.norm(b - a)
    u = np.cross(d, (0, 0, 1) if abs(d[2]) < .9 else (1, 0, 0))
    u /= np.linalg.norm(u)
    return asta([[*(a + d * x), r, r, *u] for x, r in profilo], n)


def tubo(punti, r, passi=12, n=12):  # tubo morbido per i punti dati
    P = np.array(punti, float)
    P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]])
    C = []
    for i in range(1, len(P) - 2):
        for t in np.arange(passi) / passi:
            C.append(.5 * (2 * P[i] + (P[i + 1] - P[i - 1]) * t + (2 * P[i - 1] - 5 * P[i] + 4 * P[i + 1] - P[i + 2]) * t**2 + (3 * P[i] - P[i - 1] - 3 * P[i + 1] + P[i + 2]) * t**3))
    C = np.array(C + [P[-2]])
    T = np.gradient(C, axis=0)
    T /= np.linalg.norm(T, axis=1)[:, None]
    u = np.cross(T[0], (.3, .2, 1))
    V = []
    w = np.arange(n) * G / n
    for c, t in zip(C, T):  # la sezione segue la curva senza girare su se stessa
        u = u - t * (u @ t)
        u /= np.linalg.norm(u)
        V.append(c + r * (np.cos(w)[:, None] * u + np.sin(w)[:, None] * np.cross(t, u)))
    m = len(C)
    return np.vstack(V), [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(m - 1) for i in range(n)] + [tuple(range(n))[::-1], tuple(range((m - 1) * n, m * n))]


# faccia esterna del portamozzo, nel piano della ruota: al raggio dato, fin dove arriva nella misura e fin dove puo' arrivare oltre la faccia dietro del disco
FACCIA = {'A': ((.090, .029, .0025), (.104, .034, -.0045)), 'P': ((.090, .0360, .0025), (.104, .0100, -.0045))}


def appoggia(me, w):  # porta il portamozzo dietro il disco, che da noi e' dritto come la ruota
    _, centro, inclina, _, _, _, (d0, _) = next(r for r in RUOTE if r[0] == w)
    q = math.radians(inclina)
    R = np.array([(math.cos(q), 0, -math.sin(q)), (0, 1, 0), (math.sin(q), 0, math.cos(q))])
    V = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get('co', V)
    V = V.reshape(-1, 3)
    s = np.where(V[:, 0] < 0, -1, 1)
    L = (V * np.c_[s, s * s, s * s] - centro) @ R.T
    r = np.hypot(L[:, 1], L[:, 2])
    (r0, t0, l0), (r1, t1, l1) = FACCIA[w]
    k = np.clip((r - r0) / (r1 - r0), 0, 1)
    k = k * k * (3 - 2 * k)
    cima, fine = d0 + t0 + (t1 - t0) * k, d0 + l0 + (l1 - l0) * k
    da = fine - .060
    m = L[:, 0] > da
    L[m, 0] = (da + (np.minimum(L[:, 0], cima) - da) * (fine - da) / (cima - da))[m]
    m = r > .2185  # in basso davanti sfiora il canale
    L[m, 1:] *= (.2185 / r[m])[:, None]
    V = (L @ R + centro) * np.c_[s, s * s, s * s]
    me.vertices.foreach_set('co', V.ravel())
    me.update()


def costruisci(M):
    bpy, bmesh, mat = M['bpy'], M['bmesh'], M['materiale']
    ACCIAIO = mat('genesis_bracci', (.20, .20, .205), .36, .9)
    NERO = mat('genesis_sterzo', (.018, .018, .019), .38, .3)
    PORTA = mat('genesis_portamozzo', (.022, .022, .024), .40, .6)
    FERRO = mat('genesis_ferro', (.30, .30, .30), .3, 1)
    FUSO = mat('genesis_cambio', (.060, .061, .064), .5, .55)
    ORGANI = mat('genesis_ammortizzatore', (.035, .036, .040), .34, .7)
    GOMMA = mat('genesis_soffietto', (.010, .010, .010), .7)
    TUBO = mat('genesis_tubo_freni', (.10, .10, .105), .5, .4)

    def metti(nome, pezzi, m, specchia=True, gradi=40):
        V, F, k = [], [], 0
        for v, f in pezzi:
            for s in (1, -1) if specchia else (1,):
                V.append(v * (s, 1, 1))
                F += [tuple(i + k for i in (q if s > 0 else q[::-1])) for q in f]
                k += len(v)
        me = bpy.data.meshes.new('genesis_sosp_' + nome)
        me.from_pydata(np.vstack(V).tolist(), [], F)
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
        me.shade_smooth()
        me.set_sharp_from_angle(angle=math.radians(gradi))
        me.materials.append(m)
        o = bpy.data.objects.new(me.name, me)
        o.location.x = M['ACCANTO']
        M['raccolta'].objects.link(o)

    with open(os.path.join(M['QUI'], 'genesis_sospensioni.json'), encoding='utf-8') as f:
        J = json.load(f)
    MAT = dict(portaA=PORTA, portaP=PORTA, snodiA=FERRO, snodiP=FERRO, cambio=FUSO, organi=ORGANI, paratia=mat('genesis_paratia', (.55, .54, .51), .40, .8))
    for nome, g in J['pezzi'].items():
        L, C = M['apri'](g, J['unita'])
        o = M['superficie']('sosp_' + nome, L, C, MAT[nome], (), g['scala'])
        if nome[:5] == 'porta':
            appoggia(o.data, nome[5])
    for w, aste in J['aste'].items():
        lungo = [math.dist(s[0][:3], s[-1][:3]) for s in aste]
        if w == 'organi':
            metti('organi_tubi', [asta(s) for s in aste], ORGANI)
            continue
        semi = [s for s in aste if w == 'P' and max(q[3] for q in s) > .03]
        metti(w + '_bracci', [asta(s) for s, x in zip(aste, lungo) if x > .2 and s not in semi and max(q[3] for q in s) > .004 and (w, s) != ('A', aste[0])], ACCIAIO, gradi=50)
        if w == 'A':
            metti('sterzo', [asta(aste[0])], NERO, gradi=50)
        metti(w + '_perni', [asta(s) for s, x in zip(aste, lungo) if x <= .2 or max(q[3] for q in s) <= .004], FERRO)
        if semi:
            metti('semiassi', [asta(semi[0], 40)], FERRO)
            a, b = semi[0][0][:3], semi[0][-1][:3]
            onde = [(.006 * k, .046 - .0026 * k + (.0040 if k % 2 else 0)) for k in range(10)]
            metti('soffietti', [giro(a, b, [(x - .009, r) for x, r in onde] + [(.047, .0205), (.059, .0205)]),
                                giro(b, a, [(.050 + x, r) for x, r in onde] + [(.106, .0205), (.118, .0205)])], GOMMA)
    metti('tubi_freno', [tubo(p, .0036) for p in TUBI], TUBO)
