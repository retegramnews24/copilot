# Oggetti tipici delle piste (docs/oggetti-piste.md): le barche a vela del lago di Albert Park, Melbourne.
#   blender -b --factory-startup --python blender/vele_melbourne_build.py
# Scrive blender/vele-melbourne.blend: sette barchette da regata a vele alzate, una raccolta per barca. Prua verso -Y, z = 0 sul
# pelo dell'acqua, vento da -X, metri. Lo scafo è il padre; vele, scritte, spinnaker ed equipaggio sono oggetti a parte.
import math
import os
import random
import sys

import bpy
from mathutils import Vector

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
from kart_attrezzi import Pezzo, luce_e_camera, materiale, pulisci, raccolta  # noqa: E402

pulisci()
random.seed(13)
BIANCO = materiale('vela_scafo_bianco', '#f1f2ef', 0.35)
CREMA = materiale('vela_coperta', '#dfe1dc', 0.6)
INTERNO = materiale('vela_pozzetto', '#c9cdca', 0.7)
LEGNO = materiale('vela_legno', '#b8703a', 0.45)
LEGNO_S = materiale('vela_legno_scuro', '#7c4524', 0.5)
ALLU = materiale('vela_alberi', '#c3c8cb', 0.35, 0.7)
NERO = materiale('vela_nero', '#1c1f22', 0.6)
CIMA = materiale('vela_cime', '#e8e4d6', 0.9)
VETRO = materiale('vela_finestra', '#8fa9b5', 0.2)
PELLE = materiale('vela_pelle', '#c98f6b', 0.7)
MUTA = materiale('vela_muta', '#22262c', 0.8)


def tinta(nome, esa, ruvido=0.8):
    return materiale('vela_' + nome, esa, ruvido)


class Vela:
    # superficie tesa fra inferitura (T in basso, H in alto) e balumina (C in basso, P in alto), gonfia verso sottovento (+X)
    def __init__(s, T, H, C, P, pancia=0.09, tondo=0.0, svergola=0.0):
        s.T, s.H, s.C, s.P = map(Vector, (T, H, C, P))
        s.pancia, s.tondo, s.svergola = pancia, tondo, svergola
        n = (s.C - s.T).cross(s.H - s.T).normalized()
        s.n = n if n.x > 0 else -n

    def corda(s, v):
        return (s.C + (s.P - s.C) * v - s.T - (s.H - s.T) * v).length + s.tondo * math.sin(math.pi * v)

    def punto(s, u, v, fuori=0.0):
        a = s.T + (s.H - s.T) * v
        b = s.C + (s.P - s.C) * v
        d = b - a
        d = d.normalized() if d.length > 1e-6 else (s.C - s.T).normalized()
        k = s.corda(v)
        w = max(0, min(1, u))
        g = s.pancia * k * 3.2 * w ** 0.8 * (1 - w) ** 1.1 + s.svergola * w * math.sin(math.pi * 0.62 * v) * k
        return a + d * (u * k) + s.n * (g + fuori)

    def tela(s, p, mat, nu=10, nv=16):
        V = [s.punto(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]
        q = nu + 1
        p.aggiungi(V, [[j * q + i, j * q + i + 1, (j + 1) * q + i + 1, (j + 1) * q + i] for j in range(nv) for i in range(nu)], mat)

    def toppa(s, p, u0, u1, v0, v1, mat, nu=6, nv=3, fuori=0.012):
        for l in (-fuori, fuori):
            V = [s.punto(u0 + (u1 - u0) * i / nu, v0 + (v1 - v0) * j / nv, l) for j in range(nv + 1) for i in range(nu + 1)]
            q = nu + 1
            p.aggiungi(V, [[j * q + i, j * q + i + 1, (j + 1) * q + i + 1, (j + 1) * q + i] for j in range(nv) for i in range(nu)], mat)

    def ferzi(s, p, vv, mat):
        for v in vv:
            s.toppa(p, 0.02, 0.99, v, v + 0.0035, mat, 10, 1, 0.008)

    def testo(s, p, testo, u, v, alto, mat, giu=0.05):
        # scritto da tutte e due le parti; quello dietro un po' più in basso, come sulle vele vere
        cu = bpy.data.curves.new('t', 'FONT')
        cu.body, cu.align_x, cu.align_y, cu.size, cu.resolution_u = testo, 'CENTER', 'CENTER', alto * 1.4, 2
        o = bpy.data.objects.new('t', cu)
        me = bpy.data.meshes.new_from_object(o)
        su, L = (s.H - s.T).normalized(), (s.H - s.T).length
        c = (s.C - s.T).normalized()
        for l in (-1, 1):
            verso = 1 if c.dot(su.cross(s.n * l)) > 0 else -1
            vc = v - (giu if l > 0 else 0)
            V = [s.punto(u + verso * q.co.x / s.corda(vc + q.co.y / L), vc + q.co.y / L, l * 0.02) for q in me.vertices]
            p.aggiungi(V, [list(f.vertices) for f in me.polygons], mat)
        bpy.data.objects.remove(o)


class Scafo:
    def __init__(s, L, B, bordo=0.36, alza=0.12, poppa=0.8, naso=0.02, pesca=0.13, prua_su=0.0, pozzo=(0.1, 0.62), fianco=0.22, fondo=0.06, e=2.2):
        s.__dict__.update(L=L, B=B, bordo=bordo, alza=alza, poppa=poppa, naso=naso, pesca=pesca, prua_su=prua_su, pozzo=pozzo, fianco=fianco, fondo=fondo, e=e)

    def y(s, u):
        return s.L / 2 - s.L * u

    def b(s, u):
        t = (u - 0.42) / 0.58
        q = s.poppa + (1 - s.poppa) * math.sin(max(0, u) / 0.42 * math.pi / 2) if t < 0 else s.naso + (1 - s.naso) * (1 - t ** s.e)
        return s.B / 2 * q

    def h(s, u):
        return s.bordo + s.alza * u * u

    def k(s, u):
        return -s.pesca + (0.1 * ((0.4 - u) / 0.4) ** 2 if u < 0.4 else (s.pesca + s.prua_su) * max(0, (u - 0.5) / 0.5) ** 2.6)

    def fai(s, p, scafo, coperta, interno, bordino):
        a, c = s.pozzo
        us = sorted(set([i / 20 for i in range(21)]) | {a, c})
        righe = []
        for u in us:
            for dentro in ([False, True] if u == a else [True, False] if u == c else [a < u < c]):
                b, h, k, y = s.b(u), s.h(u), s.k(u), s.y(u)
                f = max(0.03, b - s.fianco) if dentro else b * 0.5
                z = s.fondo if dentro else h + 0.05
                righe.append([(0, y, k), (0.45 * b, y, k + 0.1 * (h - k)), (0.84 * b, y, k + 0.36 * (h - k)), (b, y, h - 0.05), (b + 0.025, y, h - 0.03),
                              (b + 0.025, y, h), (b - 0.01, y, h + 0.01), (f, y, h + 0.035), (f * 0.96, y, z if dentro else h + 0.045), (0, y, z)])
        V, F, m = [], [], len(righe[0])
        for r in righe:
            V += r
        for q in (1, -1):
            for i in range(len(righe) - 1):
                for j in range(m - 1):
                    mat = scafo if j < 3 else bordino if j < 6 else coperta if j == 6 or righe[i][8][2] > s.fondo + 0.01 and righe[i + 1][8][2] > s.fondo + 0.01 else interno
                    n = i * m + j
                    p.aggiungi([(q * x, y, z) for x, y, z in (V[n], V[n + 1], V[n + m + 1], V[n + m])], [[0, 1, 2, 3]], mat)
            for r in (righe[0], righe[-1]):  # specchio di poppa e punta
                p.aggiungi([(q * x, y, z) for x, y, z in r], [list(range(m))], scafo)
        # punti uguali in uno solo, così lo scafo è un pezzo chiuso
        visti, nuovo, W = {}, [], []
        for v in p.v:
            t = tuple(round(x, 4) for x in v)
            if t not in visti:
                visti[t] = len(W); W.append(v)
            nuovo.append(visti[t])
        p.v, p.f = W, [[nuovo[i] for i in f] for f in p.f]
        if a > 0.05:
            p.scatola((0, s.y((a + c) / 2 + 0.02), s.fondo + 0.13), (0.09, 0.62, 0.26), interno, None, 0.02)  # cassa della deriva
        p.scatola((0, s.y((a + c) / 2 + 0.02), -0.4), (0.03, 0.34, 0.8), BIANCO)  # deriva, sott'acqua

    def timone(s, p, mat, lungo=1.0, verso=(-0.35, 0.0)):
        y = s.L / 2
        p.scatola((0, y + 0.13, 0.02), (0.035, 0.24, 0.75), mat, None, 0.015)
        p.scatola((0, y + 0.07, s.bordo + 0.06), (0.06, 0.2, 0.18), ALLU, None, 0.015)
        s.barra = Vector((0.05, y - lungo, s.bordo + 0.2))
        p.tubo([(0, y + 0.1, s.bordo + 0.1), s.barra], 0.018, NERO, 6)
        return s.barra


def omino(p, x, y, z, giacca, salva, cappello, mano1, mano2, k=1.0, fuori=0.25, verso=1, testa_y=-0.12):
    # seduto sul bordo sopravvento, gambe verso il centro; mani alla barra e alla scotta
    P = lambda a, b, c: Vector((x + verso * a * k, y + b * k, z + c * k))  # noqa: E731
    bacino, spalle = P(0, 0, 0.12), P(-fuori, -0.02, 0.58)
    for l in (-0.12, 0.12):
        p.tubo([P(0, l, 0.1), P(0.42, l * 1.3, 0.13), P(0.5, l * 1.4, -0.24), P(0.62, l * 1.4, -0.27)], 0.068 * k, MUTA, 7, dolce=1)
    p.pelle([[(q + Vector((math.cos(a * math.tau / 10) * r1 * k, math.sin(a * math.tau / 10) * r2 * k, 0))) for a in range(10)]
             for q, r1, r2 in ((bacino - Vector((0, 0, 0.08 * k)), 0.1, 0.15), (bacino, 0.13, 0.17), (bacino.lerp(spalle, 0.55), 0.14, 0.18),
                               (spalle, 0.12, 0.2), (spalle + Vector((0, 0, 0.07 * k)), 0.05, 0.07))], giacca)
    p.pelle([[(q + Vector((math.cos(a * math.tau / 10) * r1 * k, math.sin(a * math.tau / 10) * r2 * k, 0))) for a in range(10)]
             for q, r1, r2 in ((bacino.lerp(spalle, 0.25), 0.155, 0.19), (bacino.lerp(spalle, 0.6), 0.17, 0.205), (bacino.lerp(spalle, 0.95), 0.145, 0.17))], salva)
    te = spalle + Vector((0.02 * verso, testa_y * 0.3, 0.2)) * k
    p.tubo([spalle, te], 0.05 * k, PELLE, 7)
    p.sfera(te, (0.092 * k, 0.1 * k, 0.12 * k), PELLE, 2)
    p.sfera(te + Vector((0, 0.012, 0.035)) * k, (0.102 * k, 0.112 * k, 0.1 * k), cappello, 2)
    p.scatola(te + Vector((0.03 * verso, -0.12, 0.045)) * k, (0.12 * k, 0.1 * k, 0.015 * k), cappello)
    for l, m in ((0.19, Vector(mano1)), (-0.19, Vector(mano2))):
        s_ = spalle + Vector((0, l * k, -0.02 * k))
        d = m - s_
        m = s_ + d * min(1, 0.6 * k / d.length)
        g = s_.lerp(m, 0.5) + Vector((0, 0, -0.1 * k))
        p.tubo([s_, g, m], 0.048 * k, giacca, 7, dolce=1)
        p.sfera(m, (0.045 * k,) * 3, PELLE, 1)


def spinnaker(p, A, B, H, davanti, colori, nu=14, nv=14):
    A, B, H, D = Vector(A), Vector(B), Vector(H), Vector(davanti)
    lat = (B - A).normalized()

    def pt(u, v):
        larg = math.sin(math.pi * min(1, v * 0.72 + 0.28)) ** 0.8  # più largo a un terzo dell'altezza
        a = A.lerp(H, v) - lat * 0.32 * (larg - math.sin(math.pi * 0.28) ** 0.8 * (1 - v))
        b = B.lerp(H, v) + lat * 0.32 * (larg - math.sin(math.pi * 0.28) ** 0.8 * (1 - v))
        g = math.sin(math.pi * u) ** 0.85 * math.sin(math.pi * min(1, v * 0.8 + 0.2)) ** 0.7
        return a.lerp(b, u) + D * g
    V = [pt(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]
    q = nu + 1
    for j in range(nv):
        for i in range(nu):
            n = j * q + i
            p.aggiungi([V[n], V[n + 1], V[n + q + 1], V[n + q]], [[0, 1, 2, 3]], colori(i, j) if callable(colori) else colori)
    return pt


def liscia(o):
    # facce staccate con punti uguali: li unisce e lascia la tela liscia
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    return o


def barca(nome, titolo, s, colori, albero, randa, fiocco=None, spi=None, gente=(), luogo=(0, 0), sbanda=0.0, rotta=0.0, disegno=None, timone=NERO):
    """colori: scafo, coperta, interno, bordino. albero: (y, piede, cima, raggio). randa: (alta da, a, base, larghezza in cima, apertura in gradi)."""
    r = raccolta(titolo)
    p = Pezzo()
    s.fai(p, *colori)
    barra = s.timone(p, timone, s.L * 0.24)
    ya, zp, zc, ra = albero
    p.tubo([(0, ya, zp), (0, ya, zc * 0.5), (0, ya + 0.05, zc)], ra, ALLU if randa.get('albero') is None else randa['albero'], 9)
    z0, z1, base, cima, ap = randa['z0'], randa['z1'], randa['base'], randa.get('cima', 0.08), math.radians(randa['apre'])
    d = Vector((math.sin(ap), math.cos(ap), 0.03))
    T, H = Vector((0, ya + ra + 0.01, z0)), Vector((0, ya + ra + 0.05, z1))
    ap2 = ap * 1.15
    V = Vela(T, H, T + d * base, H + Vector((math.sin(ap2), math.cos(ap2), 0)) * cima + Vector((0, 0, randa.get('picco', 0))), 0.085, randa.get('tondo', 0.28), 0.05)
    boma = T + Vector((0, 0, -0.06))
    p.tubo([Vector((0, ya, boma.z)), boma + d * (base + 0.12)], ra * 0.72, ALLU, 8)
    if randa.get('picco'):  # la pertica che tiene su l'angolo della vela dei bambini
        p.tubo([(-0.03, ya, z0 + 0.35), V.P + Vector((0, 0, 0.04))], 0.017, NERO, 6)
    else:
        p.tubo([(0, ya, z0 - 0.42), boma + d * (base * 0.32)], 0.008, CIMA, 4)
    bz = boma + d * (base * 0.72)
    fondo = Vector((0, bz.y + 0.05, s.fondo + 0.06))
    p.tubo([bz, fondo], 0.008, CIMA, 4)
    mano = fondo.lerp(bz, 0.25)
    ts, tn, tt = Pezzo(), Pezzo(), None
    V.tela(ts, randa['tela'])
    if fiocco:
        prua = Vector((0, s.y(0.97), s.h(0.97) + 0.08))
        su = Vector((0, ya - ra, fiocco['alto']))
        c = Vector((s.b(0.5) * fiocco.get('lato', 0.55), ya + fiocco['dietro'], s.h(0.5) + 0.3))
        F = Vela(prua.lerp(su, 0.03), prua.lerp(su, 0.97), c, prua.lerp(su, 0.97) + Vector((0.02, 0.05, 0)), 0.1, 0.02, 0.06)
        F.tela(ts, fiocco['tela'], 8, 12)
        p.tubo([prua, su], 0.006, NERO, 4)
        p.tubo([c, Vector((s.b(0.45) * 0.75, s.y(0.42), s.h(0.42) + 0.04))], 0.008, CIMA, 4)
        for q in (-1, 1):
            p.tubo([(q * (s.b(0.55) - 0.02), ya + 0.28, s.h(0.55)), (q * 0.02, ya, fiocco['alto'])], 0.006, NERO, 4)
    else:
        F = None
    disegno(V, F, tn)
    fig = Pezzo()
    for g in gente:
        u = g['u']
        x = -(s.b(u) - 0.1)
        m2 = mano if g.get('timone') else (s.b(0.5) * 0.3, s.y(u) - 0.15, s.h(u) + 0.25)
        m1 = barra + Vector((-0.45, -0.1, 0.18)) if g.get('timone') else (x + 0.45, s.y(u) + 0.2, s.h(u) + 0.2)
        omino(fig, x, s.y(u), s.h(u) + 0.02, g['giacca'], g['salva'], g['cappello'], m1, m2, g.get('k', 1), g.get('fuori', 0.22))
        if g.get('timone'):
            p.tubo([barra, m1], 0.011, NERO, 5)
    o = p.oggetto(nome, r, liscio=32)
    liscia(ts.oggetto(nome + '_vele', r, genitore=o, liscio=60))
    tn.oggetto(nome + '_segni', r, genitore=o, liscio=0)
    if gente:
        fig.oggetto(nome + '_equipaggio', r, genitore=o, liscio=50)
    if spi:
        q = Pezzo()
        A, B = Vector((-1.25, s.y(1) - 0.05, s.bordo + 1.0)), Vector((1.35, s.y(1) + 0.5, s.bordo + 0.95))
        spinnaker(q, A, B, (0.05, ya - 0.12, spi['alto']), (0.25, -1.25, 0.35), spi['tela'])
        q.tubo([(0, ya - ra, s.bordo + 0.95), A], 0.018, ALLU, 6)
        for a_, x in ((A, -1), (B, 1)):
            q.tubo([a_, (x * (s.b(0.12) - 0.05), s.y(0.12), s.h(0.12) + 0.03)], 0.006, CIMA, 4)
        liscia(q.oggetto(nome + '_spinnaker', r, genitore=o, liscio=60))
    o.location = (*luogo, 0)
    o.rotation_euler = (0, math.radians(sbanda), math.radians(rotta))
    return o


ROSSO, GIALLO = tinta('rosso', '#d3262e'), tinta('giallo', '#f0c62e')
TELA_B, TELA_R, TELA_G = tinta('tela_bianca', '#eeefec'), tinta('tela_rossa', '#cf2733'), tinta('tela_gialla', '#e6ec1c')
TELA_T, GRIGIO, VERDE = tinta('tela_turchese', '#3fc6ae'), tinta('tela_grigia', '#b9c2c9'), tinta('verde_acido', '#a5e617', 0.35)
BORDO_S, BLU, FERZO = tinta('scafo_rosso', '#a3142a', 0.35), tinta('scafo_blu', '#23306b', 0.35), tinta('cuciture', '#c3c7c8')
GIALLO_C, GRIGIO_C = tinta('giallo_chiaro', '#f4cf47'), tinta('tela_grigia_chiara', '#cfd6da')
ARANCIO, BLU_G = tinta('arancio', '#f07c1c'), tinta('salvagente_blu', '#2559b8')


def segni_singola(V, F, p):
    V.ferzi(p, (0.17, 0.33, 0.5, 0.66, 0.82), FERZO)
    V.testo(p, '1978', 0.5, 0.42, 0.3, NERO)
    V.toppa(p, 0.24, 0.42, 0.07, 0.115, VETRO)


def segni_rossa(V, F, p):
    V.testo(p, 'BIN', 0.5, 0.66, 0.3, NERO, 0.0); V.testo(p, '89', 0.5, 0.5, 0.3, NERO, 0.0)
    V.toppa(p, 0.1, 0.32, 0.06, 0.13, VETRO)
    V.toppa(p, 0.3, 0.7, 0.8, 0.808, NERO, 6, 1); V.toppa(p, 0.36, 0.64, 0.82, 0.828, NERO, 6, 1)


def segni_verde(V, F, p):
    V.toppa(p, 0.0, 1.0, 0.7, 0.86, NERO, 10, 4, 0.006); F.toppa(p, 0.0, 1.0, 0.52, 0.76, NERO, 8, 5, 0.006)
    V.testo(p, '27', 0.5, 0.6, 0.32, NERO)
    V.toppa(p, 0.3, 0.75, 0.05, 0.085, VETRO); F.toppa(p, 0.2, 0.75, 0.09, 0.14, VETRO)
    V.ferzi(p, (0.2, 0.36), FERZO)


def segni_scuola(n):
    def f(V, F, p):
        V.testo(p, n, 0.5, 0.68, 0.3, NERO)
        V.ferzi(p, (0.25, 0.5), NERO)
    return f


def segni_bimbi(V, F, p):
    V.testo(p, 'BIN', 0.5, 0.62, 0.24, NERO, 0.0); V.testo(p, '8', 0.5, 0.42, 0.24, NERO, 0.0)


def segni_legno(V, F, p):
    V.testo(p, '64', 0.5, 0.6, 0.32, ROSSO)
    V.ferzi(p, (0.12, 0.26, 0.4, 0.74), FERZO)


def tizio(u, giacca, salva, cappello, **k):
    return dict(u=u, giacca=giacca, salva=salva, cappello=cappello, **k)


singola = barca('singola_bianca', 'Singola bianca', Scafo(4.2, 1.4, 0.27, 0.06, 0.78, 0.02, 0.1, 0, (0.24, 0.6), 0.36, 0.1),
                (BIANCO, CREMA, INTERNO, BIANCO), (-0.95, 0.2, 5.6, 0.032),
                dict(z0=0.95, z1=5.5, base=2.5, apre=16, tela=TELA_B, tondo=0.3), None, None,
                [tizio(0.3, ROSSO, NERO, BIANCO, timone=1, fuori=0.34)], (0, 0), 5, 0, segni_singola)
rossa = barca('rossa', 'Rossa con lo spinnaker', Scafo(3.3, 1.4, 0.4, 0.14, 0.82, 0.3, 0.12, 0.22, (0.08, 0.64), 0.24, 0.05),
              (BORDO_S, BIANCO, INTERNO, BIANCO), (-0.5, 0.05, 5.0, 0.03),
              dict(z0=0.95, z1=4.85, base=1.95, apre=22, tela=TELA_R, tondo=0.22), dict(alto=3.6, dietro=0.3, tela=TELA_R),
              dict(alto=3.75, tela=lambda i, j: GIALLO if (j // 4 + (i > 6)) % 2 else GIALLO_C), [tizio(0.24, ROSSO, BLU_G, BIANCO, timone=1), tizio(0.48, tinta('giacca_verde', '#2f7d5c'), GIALLO, BLU_G)],
              (9, -5), 3, 0, segni_rossa, LEGNO)
verde = barca('verde', 'Verde a due', Scafo(3.8, 1.55, 0.42, 0.1, 0.8, 0.03, 0.13, 0, (0.06, 0.6), 0.24, 0.05),
              (VERDE, BIANCO, INTERNO, BIANCO), (-0.62, 0.05, 5.7, 0.033),
              dict(z0=1.0, z1=5.55, base=2.15, apre=22, tela=TELA_B, tondo=0.3, cima=0.14), dict(alto=4.3, dietro=0.35, tela=TELA_B),
              dict(alto=4.6, tela=lambda i, j: GRIGIO_C if j > 9 or j < 3 else GRIGIO), [tizio(0.2, ROSSO, NERO, NERO, timone=1), tizio(0.46, MUTA, tinta('salvagente_grigio', '#7d848a'), BLU_G)],
              (-8, 6), 4, 0, segni_verde)
for nome, tit, tela, n, luogo, g in (('scuola_gialla', 'Scuola gialla', TELA_G, '4', (2, 12), GIALLO), ('scuola_turchese', 'Scuola turchese', TELA_T, '7', (11, 7), ARANCIO)):
    barca(nome, tit, Scafo(3.6, 1.5, 0.34, 0.12, 0.88, 0.1, 0.11, 0.04, (0.03, 0.6), 0.26, 0.08, 2.6),
          (BIANCO, CREMA, INTERNO, NERO), (-0.6, 0.05, 4.9, 0.032),
          dict(z0=0.95, z1=4.75, base=1.9, apre=20, tela=tela, tondo=0.12, albero=NERO), dict(alto=3.7, dietro=0.12, tela=tela), None,
          [tizio(0.26, ROSSO, g, BIANCO, timone=1), tizio(0.47, BLU_G, g, NERO, k=0.88)], luogo, 6, 0, segni_scuola(n))
bimbi = barca('dei_bambini', 'Dei bambini', Scafo(2.3, 1.13, 0.33, 0.06, 0.84, 0.52, 0.1, 0.16, (0.06, 0.8), 0.1, 0.04),
              (BIANCO, CREMA, INTERNO, BLU_G), (-0.72, 0.05, 2.45, 0.026),
              dict(z0=0.62, z1=2.35, base=1.85, cima=1.35, picco=0.62, apre=22, tela=TELA_B, tondo=0.0, albero=NERO), None, None,
              [tizio(0.3, ROSSO, NERO, NERO, timone=1, k=0.78)], (-4, -7), 6, 0, segni_bimbi, GIALLO)
legno = barca('di_legno', 'Di legno', Scafo(3.8, 1.5, 0.36, 0.12, 0.8, 0.02, 0.12, 0, (0.03, 0.56), 0.26, 0.05),
              (BLU, LEGNO, LEGNO_S, LEGNO), (-0.75, 0.05, 5.3, 0.032),
              dict(z0=0.85, z1=5.15, base=2.3, apre=18, tela=TELA_B, tondo=0.26), None, None,
              [tizio(0.24, ROSSO, NERO, BIANCO, timone=1, fuori=0.3)], (-10, -4), 6, 0, segni_legno, LEGNO)
BARCHE = [c for c in bpy.data.collections]

# ================================================================ vista: acqua, scie, riva con palme e città (non si esporta)
luce_e_camera((-20, -11, 3.6), (1.5, 1.5, 2.0), 30, cielo='#8fc0ea', forza=3.4, inclina=(52, 0, -70))
vista = bpy.data.collections['Vista']


def lista(nome, P, z, mat):
    Pezzo().aggiungi([(*p, z) for p in P], [list(range(len(P)))], mat).oggetto(nome, vista)


acqua, schiuma, prato = materiale('lago', '#2f6276', 0.12), materiale('schiuma', '#dfe9ea', 0.8), materiale('prato', '#7d9a4c', 0.95)
onde, N = Pezzo(), 150
f = lambda x, y: 0.03 * math.sin(1.7 * x + 0.5 * y) + 0.022 * math.sin(2.9 * y - 1.3 * x + 1) + 0.014 * math.sin(4.7 * x + 3.1 * y)  # noqa: E731
onde.aggiungi([(-26 + 52 * i / N, -26 + 52 * j / N, f(-26 + 52 * i / N, -26 + 52 * j / N) - 0.03) for j in range(N + 1) for i in range(N + 1)],
              [[j * (N + 1) + i, j * (N + 1) + i + 1, (j + 1) * (N + 1) + i + 1, (j + 1) * (N + 1) + i] for j in range(N) for i in range(N)], acqua)
onde.oggetto('acqua', vista)
lista('lago', [(-900, -900), (110, -900), (110, 900), (-900, 900)], -0.12, acqua)
Pezzo().scatola((805, 0, -0.25), (1390, 1800, 1.5), prato).oggetto('riva', vista)
for o in [q for c in BARCHE for q in c.objects if not q.parent]:
    yy = o.bound_box[6][1]
    for q in (-1, 1):  # scia
        P = Pezzo()
        for i in range(9):
            a, b = i / 9, (i + 1) / 9
            P.aggiungi([(o.location.x + q * (0.4 + 0.8 * t ** 0.8) + q * e, o.location.y + yy - 0.5 + 3.2 * t, 0.045) for t, e in ((a, 0), (b, 0), (b, 0.09 * (1 - b)), (a, 0.09 * (1 - a)))], [[0, 1, 2, 3]], schiuma)
        P.oggetto('scia', vista)
tronco, foglia = materiale('tronco', '#6b5540', 0.9), materiale('palma', '#4c6b34', 0.9)
chiome = [materiale('chioma_%d' % i, e, 0.95) for i, e in enumerate(('#46622f', '#56753a', '#3c572b'))]
for i in range(17):
    y, x, H = -95 + i * 13 + random.uniform(-3, 3), random.uniform(114, 122), random.uniform(9, 14)
    q = Pezzo()
    q.tubo([(x, y, 0), (x, y, H)], 0.35, tronco, 7)
    for k in range(16):
        a, l = k * 2.399, random.uniform(3, 4)
        d = Vector((math.cos(a), math.sin(a), 0)); t = Vector((-d.y, d.x, 0)) * 0.35
        c = [Vector((x, y, H)) + d * l * w + Vector((0, 0, 1.6 * w * (1 - w) * 2.2 - (2.2 if k % 2 else 0.8) * w * w)) for w in (0, 0.35, 0.7, 1)]
        for j in range(3):
            q.aggiungi([c[j] - t, c[j] + t, c[j + 1] + t * (0.9 if j < 2 else 0.1), c[j + 1] - t * (0.9 if j < 2 else 0.1)], [[0, 1, 2, 3]], foglia)
    q.oggetto('palma', vista)
for i in range(90):
    y, x, r_ = random.uniform(-260, 260), random.uniform(150, 210), random.uniform(4, 7)
    Pezzo().sfera((x, y, r_ * 0.9), (r_, r_, r_ * 1.0), random.choice(chiome), 2).oggetto('albero', vista)
pal = [materiale('palazzo_%d' % i, e, 0.6) for i, e in enumerate(('#8b98a5', '#a9adb0', '#6f7f8e', '#c2bdb2'))]
for i in range(70):
    y = random.uniform(-420, 420)
    h = random.uniform(18, 45) + 95 * math.exp(-((y - 60) / 90) ** 2) * random.random()
    Pezzo().scatola((random.uniform(420, 640), y, h / 2), (random.uniform(16, 30), random.uniform(14, 30), h), random.choice(pal)).oggetto('palazzo', vista)

# ---------------------------------------------------------------- controlli
bpy.context.view_layer.update()
tutti = 0
for c in BARCHE:
    tri, su = 0, []
    for ob in c.objects:
        ob.data.calc_loop_triangles()
        tri += len(ob.data.loop_triangles)
        M = ob.matrix_world
        su += [M @ q.co for q in ob.data.vertices]
    tutti += tri
    m = [round(g(q[i] for q in su), 1) for i in range(3) for g in (min, max)]
    print(c.name, 'triangoli', tri, 'ingombro', m)
    assert 2.5 < m[5] < 6.5 and m[4] < -0.3, c.name
    base = next(o for o in c.objects if not o.parent)
    vele = next(o for o in c.objects if o.name.endswith('_vele'))
    media = sum((q.co.x for q in vele.data.vertices), 0) / len(vele.data.vertices)
    assert media > 0.05, c.name  # le vele gonfie sottovento
    for o in c.objects:
        assert o == base or o.parent == base, o.name
print('triangoli in tutto', tutti)
for schermo in bpy.data.screens:
    for area in schermo.areas:
        if area.type == 'VIEW_3D':
            area.spaces[0].shading.type = 'MATERIAL'
            area.spaces[0].region_3d.view_perspective = 'CAMERA'
            area.spaces[0].clip_end = 3000
if '--prova' not in sys.argv:
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(QUI, 'vele-melbourne.blend'), compress=True)
