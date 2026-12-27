# Oggetti dell'Autodromo Binotto (docs/oggetti-piste.md), l'unica pista inventata: palazzo dei box con la torre, tribuna centrale,
# passerella sopra la discesa e la gatta del circolo seduta dietro il tornante.
#   python blender/autodromo_build.py [box tribuna passerella gatta] [--prova] [--vedi cartella]   (bpy; oppure blender -b …)
# Scrive blender/<nome>-autodromo.blend. Metri, davanti verso -Y, terra a z = 0. La gatta è quella della Lobby
# (birzebugia_blocchi.blend, azione «seduto»), ingrandita. Colori del circolo: nero, oro e rosso; pietra e coppi del paese.
import math
import os
import random
import sys

import bpy
from mathutils import Matrix, Vector

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
from fuji_build import salva  # noqa: E402
from kart_attrezzi import Pezzo, luce_e_camera, materiale, pulisci, raccolta, scritta  # noqa: E402

RITTA = (math.pi / 2, 0, 0)


def tinte():
    return dict(
        PIETRA=materiale('pietra', '#dccba6', .85), INTONACO=materiale('intonaco', '#efe8d8', .7), COPPI=materiale('coppi', '#b5654a', .85),
        NERO=materiale('nero', '#22242a', .5), ORO=materiale('oro', '#e5b52c', .45), ROSSO=materiale('rosso', '#b8202f', .55),
        VETRO=materiale('vetro_scuro', '#22303a', .12, .3), CEMENTO=materiale('cemento', '#b4b1a8', .9), GRIGIO=materiale('serranda', '#7d838a', .6),
        LEGNO=materiale('legno', '#8a5f3c', .75), BIANCO=materiale('bianco', '#f1efe8', .55), SCURO=materiale('scuro', '#3a3d42', .7))


def tenda(o, x, y, z, raggio, alto, mat, mat2):
    # ombrellone a otto spicchi, a due colori
    for i in range(8):
        a, b = 2 * math.pi * i / 8, 2 * math.pi * (i + 1) / 8
        V = [(x, y, z + alto), (x + raggio * math.cos(a), y + raggio * math.sin(a), z), (x + raggio * math.cos(b), y + raggio * math.sin(b), z)]
        o.aggiungi(V, [[0, 1, 2], [2, 1, 0]], mat if i % 2 else mat2)
    o.scatola((x, y, z - .9), (.1, .1, 2.6), mat)


def box():
    pulisci()
    C, T = raccolta('Box dell’Autodromo Binotto'), tinte()
    m, v, t, f, r = (Pezzo() for _ in range(5))
    # 24 box da 7 m: portici di pietra sotto, piano di vetro sopra, tettoia nera col bordo d'oro. In mezzo il podio, in fondo (verso
    # la prima curva: qui -X) la torre della direzione gara, fatta come il campanile del paese
    x0, x1, passo = -87, 109, 7
    LAR, FON = x1 - x0, 15
    cx = (x0 + x1) / 2
    m.scatola((cx, FON / 2 + 1, 2.3), (LAR, FON - 2, 4.6), T['INTONACO'])
    m.scatola((cx, 1 + .3, 4.35), (LAR, 2.6, .7), T['PIETRA'])
    n = round(LAR / passo)
    for i in range(n + 1):
        x = x0 + i * passo
        m.scatola((min(max(x, x0 + .5), x1 - .5), .7, 2), (1.0, 1.4, 4), T['PIETRA'])
        if i == n:
            break
        c = x + passo / 2
        aperto = (i * 5) % 7 < 3
        v.scatola((c, 1.92 if not aperto else 2.02, 1.85), (5.6, .16, 3.7), T['NERO'] if aperto else T['GRIGIO'])
        if not aperto:
            for k in range(5):
                f.scatola((c, 1.82, .5 + k * .7), (5.6, .06, .07), T['SCURO'])
        f.scatola((c, -.04, 4.35), (2.2, .08, .46), T['NERO'])  # il cartello col numero
        scritta('numero_%02d' % (n - i), str(n - i), T['ORO'], C, (c, -.1, 4.35), RITTA, alto=.32)
    # primo piano: vetrata arretrata, balcone con la ringhiera, montanti neri
    m.scatola((cx, FON / 2 + 2, 6.6), (LAR - 1, FON - 5, 3.6), T['INTONACO'])
    v.scatola((cx, 4.45, 6.7), (LAR - 2, .14, 2.9), T['VETRO'])
    v.scatola((cx, FON - .43, 6.7), (LAR - 6, .14, 1.6), T['VETRO'])
    for i in range(2 * n + 1):
        f.scatola((x0 + 1 + (LAR - 2) * i / (2 * n), 4.33, 6.7), (.16, .14, 3), T['NERO'])
    m.scatola((cx, 2.2, 4.75), (LAR, 4.6, .2), T['CEMENTO'])
    for z in (5.2, 5.55, 5.9):
        r.scatola((cx, .05, z), (LAR, .05, .05), T['SCURO'])
    for i in range(n * 2 + 1):
        r.scatola((x0 + LAR * i / (2 * n), .05, 5.35), (.06, .06, 1.15), T['SCURO'])
    # tettoia: lastra nera appena inclinata, bordo d'oro, pilastrini a V
    a, b, z0, z1 = -1.2, FON + .6, 9.6, 8.6
    t.aggiungi([(x, y, z) for x in (x0 - 1.5, x1 + 1.5) for y, z in ((a, z0), (b, z1), (b, z1 + .4), (a, z0 + .4))],
               [[0, 1, 2, 3], [7, 6, 5, 4], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]], T['NERO'])
    t.scatola((cx, a - .06, z0 + .2), (LAR + 3, .14, .62), T['ORO'])
    for i in range(n + 1):
        x = x0 + i * passo
        for k in (-1, 1):
            if x0 <= x + k * 1.6 <= x1:
                f.tubo([(x, .4, 4.8), (x + k * 1.6, -.4, 9.62)], .09, T['NERO'], 5)
    # la terrazza degli ospiti sul tetto, con gli ombrelloni
    for i in range(9):
        x = 28 + i * 9
        tenda(r, x, 9 + (i % 2) * 1.6, 11.6, 1.9, .7, T['ROSSO'], T['BIANCO'])
    # il podio al centro del rettilineo: tre gradini sul balcone e il fondale nero e oro
    p = Pezzo()
    px = x0 + passo * 12.5
    p.scatola((px, .4, 4.9), (11, 3.4, .5), T['NERO'])
    for k, (dx, h) in enumerate(((0, 1.0), (-2.6, .7), (2.6, .45))):
        p.scatola((px + dx, .2, 5.15 + h / 2), (2.4, 1.6, h), T['BIANCO'])
        scritta('gradino_%d' % (k + 1), str(k + 1), T['ROSSO'], C, (px + dx, -.63, 5.15 + h / 2), RITTA, alto=.34)
    p.scatola((px, 2.6, 7.6), (12, .3, 4.4), T['NERO'])
    p.scatola((px, 2.42, 9.55), (12, .1, .24), T['ORO'])
    p.scatola((px, 2.42, 5.55), (12, .1, .24), T['ORO'])
    scritta('scritta_podio', 'BINOTTOLAND', T['ORO'], C, (px, 2.4, 8.4), RITTA, alto=.95, largo=10.5)
    p.oggetto('podio', C)
    # la torre: canna di pietra, tre piani di vetro a sbalzo, tetto a quattro falde di coppi, orologio e antenna
    q = Pezzo()
    tx, ty = -98.5, 7.5
    q.scatola((tx, ty, 9.5), (9.5, 9.5, 19), T['PIETRA'])
    for z in (6, 12, 18.8):
        q.scatola((tx, ty, z), (10.1, 10.1, .4), T['INTONACO'])
    for z in (2.6, 8.6, 14.6):
        for k in (-2.4, 0, 2.4):
            for y, g in ((ty - 4.78, 0), (ty + 4.78, 0)):
                v.scatola((tx + k, y, z), (1.2, .14, 2.6), T['VETRO'])
            v.scatola((tx - 4.78, ty + k, z), (.14, 1.2, 2.6), T['VETRO'])
    v.scatola((tx, ty, 21.2), (12.6, 12.6, 4), T['VETRO'])
    for z in (19.2, 23.2):
        q.scatola((tx, ty, z), (13.4, 13.4, .5), T['NERO'])
    q.scatola((tx, ty, 23.62), (13.8, 13.8, .34), T['ORO'])
    for i in range(5):
        for s in (-1, 1):
            q.scatola((tx - 6.3 + i * 3.15, ty + s * 6.36, 21.2), (.18, .16, 4), T['NERO'])
            q.scatola((tx + s * 6.36, ty - 6.3 + i * 3.15, 21.2), (.16, .18, 4), T['NERO'])
    c = (tx, ty, 27.8)
    A = [(tx - 7.2, ty - 7.2, 23.8), (tx + 7.2, ty - 7.2, 23.8), (tx + 7.2, ty + 7.2, 23.8), (tx - 7.2, ty + 7.2, 23.8)]
    q.aggiungi(A + [c], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4], [3, 2, 1, 0]], T['COPPI'])
    q.tubo([(tx, ty, 27.4), (tx, ty, 34)], .12, T['SCURO'], 6)
    for k, z in enumerate((30, 31.6, 33)):
        q.scatola((tx, ty, z), (2.2 - k * .5, .08, .08), T['SCURO'])
    for y in (ty - 4.86,):  # l'orologio verso la pista
        q.tornio([(y - .12, 1.5), (y + .1, 1.5)], T['BIANCO'], centro=(tx, 0, 17), asse='y', lati=28)
        q.tornio([(y - .06, 1.72), (y + .12, 1.72)], T['NERO'], centro=(tx, 0, 17), asse='y', lati=28)
        for i in range(12):
            g = math.pi * i / 6
            q.scatola((tx + 1.24 * math.sin(g), y - .15, 17 + 1.24 * math.cos(g)), (.1, .05, .1), T['NERO'])
        for g, l in ((.35, 1.1), (-1.0, .75)):
            q.tubo([(tx, y - .17, 17), (tx + l * math.sin(g), y - .17, 17 + l * math.cos(g))], .055, T['NERO'], 4)
    q.oggetto('torre', C)
    # il corpo delle scale tra la torre e i box
    m.scatola((-90.3, 8, 5), (7.2, 11, 10), T['PIETRA'])
    v.scatola((-90.3, 2.42, 5.4), (3.6, .14, 7.6), T['VETRO'])
    t.scatola((-90.3, 8, 10.15), (7.8, 11.8, .3), T['NERO'])
    # l'insegna sul tetto, a lettere d'oro sul suo traliccio
    for k in range(9):
        r.tubo([(48 - 24 + k * 6, 3, 9.6), (48 - 24 + k * 6, 3, 11.4)], .08, T['SCURO'], 5)
    r.scatola((48, 3.05, 12.7), (50, .3, 2.9), T['NERO'])
    scritta('insegna', 'AUTODROMO BINOTTO', T['ORO'], C, (48, 2.86, 12.7), RITTA, alto=1.7, largo=47)
    for o, nome in ((m, 'muri'), (v, 'vetri'), (t, 'tetto'), (f, 'montanti'), (r, 'ringhiere')):
        o.oggetto(nome, C)
    luce_e_camera((-150, -78, 30), (-48, 0, 7), lente=34)
    salva('box-autodromo')


def tribuna():
    pulisci()
    C, T = raccolta('Tribuna centrale dell’Autodromo Binotto'), tinte()
    x0, x1 = -84, 84
    SEDUTE = [materiale('sedute_rosse', '#b8202f', .7), materiale('sedute_oro', '#dcae33', .7), materiale('sedute_nere', '#33363d', .7)]
    g, s, c, t = (Pezzo() for _ in range(4))
    # sotto, il muro ad archi di pietra; sopra, 18 gradoni a settori rossi, oro e neri
    n, y0, y1, z0, z1 = 18, 2.4, 20, 2.6, 11.6
    settori = 12
    for i in range(n):
        ya, yb = y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n
        za, zb = z0 + (z1 - z0) * i / n, z0 + (z1 - z0) * (i + 1) / n
        for k in range(settori):
            a, b = x0 + (x1 - x0) * k / settori, x0 + (x1 - x0) * (k + 1) / settori
            mat = SEDUTE[(k + i // 6) % 3]
            g.aggiungi([(a, ya, za), (b, ya, za), (b, ya, zb), (a, ya, zb), (b, yb, zb), (a, yb, zb)], [[0, 1, 2, 3], [3, 2, 4, 5]], mat)
    g.aggiungi([(x0, .4, 0), (x1, .4, 0), (x1, .4, 3.6), (x0, .4, 3.6)], [[0, 1, 2, 3]], T['PIETRA'])
    g.aggiungi([(x0, .4, 3.6), (x1, .4, 3.6), (x1, .8, 3.6), (x0, .8, 3.6)], [[0, 1, 2, 3]], T['PIETRA'])
    g.aggiungi([(x0, .8, 3.6), (x1, .8, 3.6), (x1, .8, 2.6), (x0, .8, 2.6)], [[0, 1, 2, 3]], T['PIETRA'])
    g.aggiungi([(x0, .8, 2.6), (x1, .8, 2.6), (x1, 2.4, 2.6), (x0, 2.4, 2.6)], [[0, 1, 2, 3]], T['CEMENTO'])
    g.aggiungi([(x0, 20, 11.6), (x1, 20, 11.6), (x1, 25, 11.6), (x0, 25, 11.6)], [[0, 1, 2, 3]], T['CEMENTO'])
    g.aggiungi([(x1, 25, 0), (x0, 25, 0), (x0, 25, 12.7), (x1, 25, 12.7)], [[0, 1, 2, 3]], T['PIETRA'])
    for x in (x0, x1):
        g.aggiungi([(x, .4, 0), (x, .4, 3.6), (x, .8, 3.6), (x, .8, 2.6), (x, 2.4, 2.6), (x, 20, 11.6), (x, 25, 12.7), (x, 25, 0)],
                   [[7, 0, 4, 5], [7, 5, 6], [0, 1, 2, 3], [0, 3, 4]], T['PIETRA'])
    g.oggetto('gradinata', C, liscio=0)
    # archi del muro verso la pista (neri, col bordo d'oro) e dietro
    for k in range(24):
        x = x0 + 3.5 + k * 7
        for y, su, m in ((.34, 1.5, 1), (25.06, 6.5, 1)):
            P = [(-1.9, 0), (1.9, 0), (1.9, su)] + [(1.9 * math.cos(math.pi * i / 10), su + 1.5 * math.sin(math.pi * i / 10)) for i in range(1, 10)] + [(-1.9, su)]
            V = [(x + a, y, z) for a, z in P]
            s.aggiungi(V, [list(range(len(V)))[::-1 if y > 1 else 1]], T['SCURO'])
    # scalette tra i settori e corrimano
    for k in range(1, settori):
        x = x0 + (x1 - x0) * k / settori
        s.aggiungi([(x - .55, y0, z0 + .58), (x + .55, y0, z0 + .58), (x + .55, y1, z1 + .12), (x - .55, y1, z1 + .12)], [[0, 1, 2, 3]], T['CEMENTO'])
    s.oggetto('scalette', C, liscio=0)
    # il pubblico: cartoncini colorati, a caso ma sempre uguali
    r, u = random.Random(8), Pezzo()
    GENTE = [materiale('gente_%d' % i, q, .9) for i, q in enumerate(('#f0ece2', '#c23a3a', '#e5b52c', '#3f6fa8', '#2a2c33', '#c98f6a'))]
    for i in range(n):
        ya, zb = y0 + (y1 - y0) * (i + .5) / n, z0 + (z1 - z0) * (i + 1) / n
        for j in range(92):
            x = x0 + 1.2 + (x1 - x0 - 2.4) * j / 91 + r.uniform(-.3, .3)
            if r.random() < .3 or min((x - x0) % 14, 14 - (x - x0) % 14) < 1:
                continue
            h = r.uniform(.85, 1.15)
            u.aggiungi([(x - .28, ya, zb), (x + .28, ya, zb), (x + .28, ya + .1, zb + h * .72), (x + .13, ya + .1, zb + h), (x - .13, ya + .1, zb + h), (x - .28, ya + .1, zb + h * .72)],
                       [[0, 1, 2, 3, 4, 5]], r.choice(GENTE))
    u.oggetto('pubblico', C, liscio=0)
    # il tetto: vele nere sottili col bordo d'oro, tenute da portali di legno lamellare
    m = 12
    for k in range(m):
        a, b = x0 + (x1 - x0) * k / m, x0 + (x1 - x0) * (k + 1) / m
        c0, h = (a + b) / 2, 1.3
        for i in range(6):
            u, w = a + (b - a) * i / 6, a + (b - a) * (i + 1) / 6
            zu, zw = (h * (1 - ((q - c0) / ((b - a) / 2)) ** 2) for q in (u, w))
            V = [(u, -1.2, 16.4 + zu), (w, -1.2, 16.4 + zw), (w, 25.4, 17.6 + zw), (u, 25.4, 17.6 + zu)]
            t.aggiungi(V, [[0, 1, 2, 3]], T['NERO'])
            t.aggiungi([(p[0], p[1], p[2] - .3) for p in V], [[3, 2, 1, 0]], T['LEGNO'])
            t.aggiungi([(u, -1.22, 16.02 + zu), (w, -1.22, 16.02 + zw), (w, -1.22, 16.5 + zw), (u, -1.22, 16.5 + zu)], [[0, 1, 2, 3]], T['ORO'])
    t.oggetto('tetto', C, liscio=0)
    for k in range(m + 1):
        x = min(max(x0 + (x1 - x0) * k / m, x0 + .4), x1 - .4)
        c.tubo([(x, 21, 11.6), (x, 20.4, 16.9)], .34, T['LEGNO'], 6)
        c.tubo([(x, 21, 12.2), (x, 8, 16.2), (x, -1, 16.1)], .26, T['LEGNO'], 6)
        c.tubo([(x, 24.8, 11.8), (x, 24.8, 17.2)], .2, T['LEGNO'], 6)
    # la fascia sotto il bordo: lì stanno le targhe col nome (le mette il gioco, oggetti-posti.js)
    c.scatola((0, -1.5, 15.05), (x1 - x0, .22, 2.1), T['NERO'])
    for z in (13.95, 16.15):
        c.scatola((0, -1.52, z), (x1 - x0, .3, .16), T['ORO'])
    c.oggetto('colonne', C)
    # bandiere sul tetto e tre cabine di vetro dei telecronisti
    b = Pezzo()
    for i in range(9):
        x = x0 + 6 + i * (x1 - x0 - 12) / 8
        b.tubo([(x, 24, 17.4), (x, 24, 23.5)], .08, T['BIANCO'], 5)
        V = [(x + .08 + .55 * h, 24 + .22 * math.sin(h * 1.5 + i), 23.2 - .1 * h - 1.9 * q) for h in range(6) for q in (0, 1)]
        Q = [[2 * h, 2 * h + 1, 2 * h + 3, 2 * h + 2] for h in range(5)]
        b.aggiungi(V, Q + [q[::-1] for q in Q], (T['ROSSO'], T['ORO'], T['NERO'])[i % 3])
    for x in (-42, 0, 42):
        b.scatola((x, 22.4, 13.2), (16, 4, 3.2), T['INTONACO'])
        b.scatola((x, 20.36, 13.4), (15, .1, 1.9), T['VETRO'])
    b.oggetto('bandiere', C)
    luce_e_camera((-92, -62, 24), (-12, 6, 8), lente=30)
    salva('tribuna-autodromo')


def passerella():
    pulisci()
    C, T = raccolta('Passerella dell’Autodromo Binotto'), tinte()
    # X attraverso la pista. Da barriera a barriera sono 60 m: un arco solo di legno e oro, col ponte appeso ai tiranti
    m, z0, alto = 33.5, 6.6, 13
    a, k, s = Pezzo(), Pezzo(), Pezzo()
    arco = lambda x: alto * (1 - (x / m) ** 2)
    N = 28
    X = [-m + 2 * m * i / N for i in range(N + 1)]
    for y in (-2.1, 2.1):
        for x, w in zip(X, X[1:]):
            P = [(q, y + d, arco(q) + h) for q in (x, w) for d, h in ((-.35, -.5), (.35, -.5), (.35, .5), (-.35, .5))]
            a.aggiungi(P, [[i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i] for i in range(4)], T['LEGNO'])
            a.aggiungi([(q, y + d, arco(q) + .54) for q in (x, w) for d in (-.42, .42)], [[0, 1, 3, 2], [2, 3, 1, 0]], T['ORO'])
        for x in X[3:-3]:
            if arco(x) > z0 + 1.5:
                a.tubo([(x, y, z0), (x, y, arco(x))], .05, T['SCURO'], 4)
        k.scatola((0, y * .86, z0 - .35), (2 * m, .3, .7), T['NERO'])
        for z in (z0 + .5, z0 + 1.1):
            k.scatola((0, y * .86, z), (2 * m, .07, .07), T['SCURO'])
        for x in X:
            k.scatola((x, y * .86, z0 + .55), (.07, .07, 1.1), T['SCURO'])
    for x in X[6:-6:2]:
        a.tubo([(x, -2.1, arco(x)), (x, 2.1, arco(x))], .14, T['LEGNO'], 5)
    k.scatola((0, 0, z0 - .1), (2 * m, 3.7, .2), T['CEMENTO'])
    # le spalle di pietra con le scale dentro e il tettuccio di coppi, come torrette
    for v in (-1, 1):
        x = v * (m + 2.6)
        k.scatola((x, 0, 3), (5.4, 6.4, 12), T['PIETRA'])
        k.scatola((x, 0, 9.05), (5.8, 6.8, .3), T['INTONACO'])
        for y in (-3.24, 3.24):
            k.scatola((x, y, 7.2), (1.4, .1, 1.8), T['VETRO'])
        k.scatola((x - v * 2.72, 0, z0 + 1.1), (.1, 2.2, 2.2), T['SCURO'])
        A = [(x + i * 3.2, j * 3.7, 9.2) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        k.aggiungi(A + [(x, 0, 11.6)], [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4], [3, 2, 1, 0]], T['COPPI'])
    # lo striscione su tutti e due i lati
    for y, g in ((-1, 0), (1, math.pi)):
        s.scatola((0, y * 2.12, z0 + .62), (26, .1, 2), T['NERO'])
        for z in (z0 - .34, z0 + 1.58):
            s.scatola((0, y * 2.14, z), (26, .12, .14), T['ORO'])
        for v in (-1, 1):  # scacchi alle estremità
            for i in range(4):
                for j in range(3):
                    if (i + j) % 2:
                        s.scatola((v * (12.7 - i * .6), y * 2.19, z0 + .02 + j * .6), (.6, .04, .6), T['BIANCO'])
        scritta('scritta_%d' % (y > 0), 'BINOTTOLAND', T['ORO'], C, (0, y * 2.19, z0 + .62), (math.pi / 2, 0, g), alto=1.25, largo=19)
    a.oggetto('arco', C, liscio=0)
    k.oggetto('ponte', C, liscio=0)
    s.oggetto('striscione', C, liscio=0)
    luce_e_camera((26, -62, 7), (0, 0, 6), lente=34)
    salva('passerella-autodromo')


ALTA = 24  # metri, orecchie comprese


def gatta():
    bpy.ops.wm.open_mainfile(filepath=os.path.join(QUI, 'birzebugia_blocchi.blend'))
    ossa, corpo = bpy.data.objects['Birzebugia_ossa'], bpy.data.objects['Birzebugia']
    ossa.animation_data_create()
    az = bpy.data.actions['seduto']
    ossa.animation_data.use_nla = False
    ossa.animation_data.action = az
    if az.slots:
        ossa.animation_data.action_slot = az.slots[0]
    bpy.context.scene.frame_set(int(az.frame_range[0]))
    bpy.context.view_layer.update()
    # la pelle segue le ossa: conti a mano, perché senza finestra Blender lascia il corpo in piedi
    me, M, nomi = corpo.data, corpo.matrix_world, [q.name for q in corpo.vertex_groups]
    A = ossa.matrix_world
    posa = {}
    for b in ossa.pose.bones:  # (i padri vengono prima dei figli)
        q = b.parent
        posa[b.name] = (posa[q.name] @ q.bone.matrix_local.inverted() if q else Matrix()) @ b.bone.matrix_local @ b.matrix_basis
    muovi = {b.name: A @ posa[b.name] @ b.bone.matrix_local.inverted() @ A.inverted() for b in ossa.pose.bones}
    V = []
    for v in me.vertices:
        p, pesi = M @ v.co, [(nomi[q.group], q.weight) for q in v.groups if nomi[q.group] in muovi and q.weight > 0]
        tot = sum(w for _, w in pesi)
        V.append(tuple(sum(((muovi[n] @ p) * (w / tot) for n, w in pesi), Vector())) if tot else tuple(p))
    F = [(list(p.vertices), me.materials[p.material_index].name) for p in me.polygons]
    zampe = [i for i, v in enumerate(me.vertices) if any(nomi[q.group].startswith('ant_') and nomi[q.group].endswith('piede') for q in v.groups)]
    pulisci()
    C, T = raccolta('Gatta dell’Autodromo Binotto'), tinte()
    B = [(min(p[i] for p in V), max(p[i] for p in V)) for i in range(3)]
    k = ALTA / (B[2][1] - B[2][0])
    B[2] = (min(V[i][2] for i in zampe), B[2][1])  # posa sulle zampe davanti
    cx, cy = (B[0][0] + B[0][1]) / 2, (B[1][0] + B[1][1]) / 2
    V = [Vector(((x - cx) * k, (y - cy) * k, (z - B[2][0]) * k + 4.6)) for x, y, z in V]
    TINTE = dict(bz_bianco='#f1eee7', bz_bocca='#4a2023', bz_crema='#e9dcc2', bz_luce='#ffffff', bz_naso='#c97a69', bz_occhio='#a9bd3c',
                 bz_orecchio='#d8a39b', bz_pelo='#8f8072', bz_pupilla='#141414', bz_strisce='#46392f')
    print('GATTA', [round(max(p[i] for p in V) - min(p[i] for p in V), 1) for i in range(3)])
    g = Pezzo()
    for nome, tinta in TINTE.items():
        mat = materiale(nome.replace('bz_', 'gatta_'), tinta, .8, luce=.2 if nome == 'bz_occhio' else 0)
        g.aggiungi(V, [f for f, q in F if q == nome], mat) if any(q == nome for _, q in F) else None
    # (ogni materiale ha portato con sé tutti i punti: si tolgono quelli che non usa)
    usati = sorted({i for f in g.f for i in f})
    dove = {v: i for i, v in enumerate(usati)}
    g.v, g.f = [g.v[i] for i in usati], [[dove[i] for i in f] for f in g.f]
    g.oggetto('gatta', C)
    # il basamento di pietra a due gradini col nome, e le lastre d'oro col cartello
    b = Pezzo()
    lx, ly = max(abs(p.x) for p in V) + 1.6, max(abs(p.y) for p in V) + 1.4
    b.scatola((0, 0, 1.9), (2 * lx + 3, 2 * ly + 3, 3.8), T['PIETRA'])
    b.scatola((0, 0, 4.2), (2 * lx, 2 * ly, .8), T['INTONACO'])
    b.scatola((0, -ly - 1.56, 1.9), (2 * lx - 1, .16, 2.4), T['NERO'])
    for z in (.65, 3.15):
        b.scatola((0, -ly - 1.6, z), (2 * lx - 1, .2, .16), T['ORO'])
    b.oggetto('basamento', C, liscio=0)
    scritta('nome', 'BIRZEBUGIA', T['ORO'], C, (0, -ly - 1.68, 1.9), RITTA, alto=1.7, largo=2 * lx - 3)
    luce_e_camera((-30, -86, 20), (0, 0, 14), lente=40)
    salva('gatta-autodromo')


TUTTI = dict(box=box, tribuna=tribuna, passerella=passerella, gatta=gatta)
if __name__ == '__main__':
    for nome in [q for q in sys.argv[1:] if q in TUTTI] or TUTTI:
        TUTTI[nome]()
