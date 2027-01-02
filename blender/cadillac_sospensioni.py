# Binotto GT, Cadillac V-Series.R: bracci, tiranti, portamozzi, semiassi, cambio, ammortizzatori, paratia e tavola del fondo. Lo usa cadillac_build.py: costruisci().
# cadillac_sospensioni.json: «pezzi» = superfici misurate; «aste» = bracci e perni a sezioni ellittiche: centro, mezzo asse lungo, mezzo asse corto,
# direzione dell'asse lungo. Soffietti e tubi dei freni non sono misurati: sono messi dove passano senza toccare.
import json
import math
import os

import numpy as np
from cadillac_ruote import RUOTE

G = 2 * math.pi

# tubi dei freni: sopra il braccio alto, poi alla pinza
TUBI = (((.410, -1.650, .564), (.550, -1.565, .563), (.640, -1.505, .566), (.698, -1.430, .565), (.722, -1.378, .552), (.729, -1.352, .514)),
        ((.225, 1.546, .420), (.450, 1.570, .450), (.600, 1.560, .480), (.675, 1.540, .476), (.708, 1.526, .445), (.716, 1.520, .419)))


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


def accosta(me, w, aria=.0016, corsa=.055):  # portamozzo e punte dei bracci finiscono appena dietro al disco (nella guida ci entravano)
    _, centro, inclina, _, _, _, _, (d0, _, RD), _, _ = next(r for r in RUOTE if r[0] == w)
    q = math.radians(inclina)
    R = np.array([(math.cos(q), 0, -math.sin(q)), (0, 1, 0), (math.sin(q), 0, math.cos(q))])
    V = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get('co', V)
    V = V.reshape(-1, 3)
    s = np.c_[np.where(V[:, 0] < 0, -1, 1), np.ones((len(V), 2))]
    L = (V * s - centro) @ R.T
    fine = d0 - aria
    da, cima = fine - corsa, max(L[np.hypot(L[:, 1], L[:, 2]) < RD + .004, 0].max(), fine)
    m = L[:, 0] > da
    t = (L[m, 0] - da) / (cima - da)  # parte piano: all'inizio la forma resta quella misurata
    k = (fine - da) / (cima - da)
    L[m, 0] = da + (cima - da) * np.where(t < 1, t - (1 - k) * t * t, k * t)
    me.vertices.foreach_set('co', ((L @ R + centro) * s).ravel())
    me.update()
    print('accosta', me.name, 'mm', round((cima - fine) * 1000, 1))


def costruisci(M):
    bpy, bmesh, mat = M['bpy'], M['bmesh'], M['materiale']
    BRACCI = mat('cadillac_bracci', (.050, .051, .054), .34, .7)
    PORTA = mat('cadillac_portamozzo', (.16, .16, .165), .42, .9)
    FERRO = mat('cadillac_ferro', (.30, .30, .30), .3, 1)
    FUSO = mat('cadillac_cambio', (.085, .086, .090), .5, .6)
    ORGANI = mat('cadillac_ammortizzatore', (.040, .041, .045), .34, .7)

    def metti(nome, pezzi, m, specchia=True, gradi=40):
        V, F, k = [], [], 0
        for v, f in pezzi:
            for s in (1, -1) if specchia else (1,):
                V.append(v * (s, 1, 1))
                F += [tuple(i + k for i in (q if s > 0 else q[::-1])) for q in f]
                k += len(v)
        me = bpy.data.meshes.new('cadillac_sosp_' + nome)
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

    with open(os.path.join(M['QUI'], 'cadillac_sospensioni.json'), encoding='utf-8') as f:
        J = json.load(f)
    MAT = dict(bracciA=BRACCI, bracciP=BRACCI, portaA=PORTA, portaP=PORTA, cambio=FUSO, organi=ORGANI, paratia=M['CARBONIO'], tavola=M['CARBONIO'])
    for nome, g in J['pezzi'].items():
        L, C = M['apri'](g, J['unita'])
        o = M['superficie']('sosp_' + nome, L, C, MAT[nome], (), g['scala'])
        if nome[:5] in ('bracc', 'porta'):
            accosta(o.data, nome[-1])
    A = {n: [asta(s, 32)] for n, s in J['aste'].items()}
    semi = A.pop('296_21')
    lunghe = [n for n in A if n[:3] == '296']
    metti('bracci', [p for n in lunghe for p in A[n]], BRACCI, gradi=50)
    metti('perni', [p for n in A if n not in lunghe for p in A[n]], FERRO)
    metti('semiassi', semi, FERRO)
    a, b = np.array(J['aste']['296_21'][0][:3]), np.array(J['aste']['296_21'][-1][:3])
    onde = [(.030 + .006 * k, .043 - .0024 * k + (.0038 if k % 2 else 0)) for k in range(9)]
    metti('soffietti', [giro(a, b, [(.024, .0190), (.024, .0440), *onde, (.085, .0215), (.096, .0215), (.096, .0180)])], mat('cadillac_soffietto', (.010, .010, .010), .7))
    metti('tubi_freno', [tubo(p, .0036) for p in TUBI], mat('cadillac_tubo_freni', (.10, .10, .105), .5, .4))
