# Toyota TR010, livree 7 e 8 della stagione 2026. Si lancia dopo toyota_build.py e non cambia la forma.
# Linee lette dalle foto ufficiali ritrovando da dove sono state scattate (toyota_pennellate.json, unita' = mezzo millimetro). Le due auto sono
# uguali, tranne il numero e il colore di specchietti e telecamera: rossi sulla 7, bianchi sulla 8. Niente marchi: al loro posto i nomi nostri.
#   disegna('7')    rifa' textures/toyota-livrea-7.png    prepara()    veste la nostra auto (7) e affianca la 8
# x positivo = sinistra, y negativo = davanti, metri. Attrezzi comuni da gt_livree.py e valkyrie_livree.py, che devono stare nella cartella accanto.
import ast
import json
import math
import os
import struct
import zlib
from concurrent.futures import ThreadPoolExecutor

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

QUI = globals().get('CARTELLA') or os.path.dirname(os.path.abspath(__file__))
CARTELLA_T = os.path.join(QUI, 'textures')
LATO = globals().get('LATO_LIVREA', 8192)
K = LATO / 8192 * 1400  # punti del disegno per metro


def prendi(file, serve):
    for n in ast.parse(open(os.path.join(QUI, file), encoding='utf-8').read()).body:
        nomi = {n.name} if hasattr(n, 'name') else {k.id for t in getattr(n, 'targets', []) for k in ast.walk(t) if isinstance(k, ast.Name) and isinstance(k.ctx, ast.Store)}
        if nomi & serve:
            exec(compile(ast.Module([n], []), file, 'exec'), globals())


prendi('gt_livree.py', {'scrivi_png', 'maschera', 'lati', 'cerchio', 'rett', 'parola', 'Lavagna', 'liscio', 'leggi', 'fondale', 'leggi_fondo', 'curva', 'SEGNI', 'BARRE', 'GRIGLIA_M', 'FONDI', 'strisce3', 'CORALLO', 'ARANCIO', 'GIALLO'})
prendi('valkyrie_livree.py', {'sRGB', 'lineare', 'fra_punti', 'stonda', 'CIFRE', 'numero', '_scritte', 'scritta', 'stretta', 'Pelle', 'cartello', 'strato_livrea', 'vernice'})

# nome -> (asse guardato, verso di chi guarda, asse u, asse v, inizio u, inizio v, largo m, alto m, posto x, posto y)
VISTE = {
    'sin': (0, 1, 1, 2, -2.50, .05, 5.02, 1.04, 0, 0),
    'des': (0, -1, 1, 2, -2.50, .05, 5.02, 1.04, 0, 1470),
    'alto': (2, 1, 1, 0, -2.50, -1.03, 5.02, 2.06, 0, 2940),
    'dav': (1, -1, 0, 2, -1.03, .05, 2.06, .90, 0, 5840),
    'die': (1, 1, 0, 2, -1.03, .10, 2.06, .75, 0, 7115),
    'pin_s': (0, 1, 1, 2, .40, .58, 1.66, .66, 2900, 5840),
    'pin_d': (0, -1, 1, 2, .40, .58, 1.66, .66, 5240, 5840),
    'par_s': (0, 1, 1, 2, 2.03, .69, .44, .47, 2900, 6790),
    'par_d': (0, -1, 1, 2, 2.03, .69, .44, .47, 3530, 6790),
    'ali_s': (0, 1, 1, 2, 2.18, .94, .29, .16, 4160, 6790),
    'ali_d': (0, -1, 1, 2, 2.18, .94, .29, .16, 4160, 7030),
    'tet_s': (0, 1, 1, 2, -.49, 1.04, .73, .09, 4600, 6790),
    'tet_d': (0, -1, 1, 2, -.49, 1.04, .73, .09, 4600, 6930),
    'den': (0, -1, 1, 2, 1.50, .55, .95, .25, 4600, 7120),  # lato interno dei parafanghi dietro, uguale a sinistra e a destra
}
CORPO = ('sin', 'des', 'alto', 'dav', 'die')
ROSSO_L, BIANCO_L, ARGENTO_L = (.47, .006, .016), (.80, .80, .80), (.62, .64, .67)
ROSSO, BIANCO, ARGENTO = sRGB(ROSSO_L), sRGB(BIANCO_L), sRGB(ARGENTO_L)
ROSSO_CHIARO, NERO_, BLU, CELESTE, GIALLO_, LED = (.800, .075, .090), (.030, .031, .035), (.030, .170, .470), (.150, .560, .780), (.985, .760, .070), (.95, .13, .12)
CIFRE['8'] = ([(0, 0, .22), (.62, 0, .22), (.62, .46, .10), (.57, .52), (.62, .58, .10), (.62, 1, .22), (0, 1, .22), (0, .58, .10), (.05, .52), (0, .46, .10)], [(.19, .165, .10), (.43, .165, .10), (.43, .435, .10), (.19, .435, .10)], [(.19, .605, .10), (.43, .605, .10), (.43, .835, .10), (.19, .835, .10)])
ARGENTO_BORDO = [(-.62, 0), (-.56, .10), (-.47, .17), (-.36, .215), (-.20, .245), (.10, .262), (.35, .255), (.60, .215), (.85, .160), (1.05, .110), (1.25, .062), (1.45, .030), (1.60, 0)]  # y -> mezza larghezza dell'argento sul tetto
DENTRO = [(2.335, .606), (2.242, .619), (2.163, .636), (2.110, .650), (2.083, .660), (2.030, .662), (2.012, .668), (2.000, .684), (1.970, .695), (1.985, .706), (1.940, .716), (1.975, .724), (1.960, .735), (2.037, .728), (2.117, .704), (2.204, .651), (2.270, .626)]  # pennellata bianca: y, z
PAROLE = ('BINOTTO', 'BINOTTOLAND', 'PLAYGROUND', 'SBINNO', 'SBINNO CORSA', 'BINOTTO GT', 'BT', 'B', 'E', 'N')
_linee = {}
Pelle.piano = lambda q, come: {'sin': (q.y, q.z, q.x > .05), 'des': (-q.y, q.z, q.x < -.05), 'dav': (q.x, q.z, q.y < -1.5), 'su_dav': (q.x, q.y, q.z > .30), 'coda_s': (q.y, q.z, q.x > -9), 'coda_d': (-q.y, q.z, q.x > -9)}[come]


def taglia(P):  # smussa gli angoli della spezzata: il bordo torna morbido
    P = np.array(P, float) / 2000
    Q = np.roll(P, -1, 0)
    return np.stack([P * .78 + Q * .22, P * .22 + Q * .78], 1).reshape(-1, 2)


def linee(vista, colore):  # maschera intera del riquadro, calcolata una volta sola
    k = (vista, colore)
    if k not in _linee:
        u0, v0, lu, lv = VISTE[vista][4:8]
        dati = json.load(open(os.path.join(QUI, 'toyota_pennellate.json'), encoding='utf-8'))[vista][colore]
        w, h = int(lu * K) + 2, int(lv * K) + 2
        _linee[k] = maschera((lati(*[taglia(p) for p in dati]) - (u0, v0)) * K, w, h) if dati else np.zeros((h, w), np.float32)
    return _linee[k]


def da_linee(vista, colore, a, b):
    M = linee(vista, colore)
    i, j = np.clip((a - VISTE[vista][4]) * K, 0, M.shape[1] - 1).astype(int), np.clip((b - VISTE[vista][5]) * K, 0, M.shape[0] - 1).astype(int)
    return M[j, i]


def nome_(q, colore, come, testo, dove, alto, largo, k=1, **altro):
    q.scrivi(colore, come, stretta(testo, k), dove, alto, largo, **altro)


def corpo(P, testo, vista):
    q = Pelle(P)
    x, y, z = q.x, q.y, q.z
    ax = abs(x)
    q.C[:], q.m[:] = np.array(ROSSO, np.float32), .15
    if vista == 'die':
        bianco = da_linee('sin', 'bianco', y, z) * (ax > .88)
        nero = np.zeros(len(x), np.float32)
    else:
        v = 'sin' if vista == 'des' else vista
        a, b = {'sin': (y, z), 'alto': (y, x), 'dav': (x, z)}[v]
        bianco, nero = da_linee(v, 'bianco', a, b), da_linee(v, 'nero', a, b)
        if vista == 'alto':  # la punta del muso si legge di fronte
            m = (y < -2.28) & (ax < .60)
            bianco, nero = np.where(m, da_linee('dav', 'bianco', x, z), bianco), np.where(m, da_linee('dav', 'nero', x, z), nero)
    q.tinta(BIANCO, bianco)
    # tetto e cofano motore d'argento, che sfuma nel bianco
    t = np.clip((fra_punti(y, ARGENTO_BORDO) - ax) / .035 + .5, 0, 1) * (y > -.66) * (y < 1.6) * (z > .80)
    q.tinta(ARGENTO, (t * t * (3 - 2 * t) * bianco).astype(np.float32), .8)
    q.fibra(nero)

    # cofano: numero, nomi, bandiera
    q.dipingi(ROSSO_CHIARO, 'su_dav', rett(.262, .245), dove=(0, -1.873))
    E, l = numero(testo, 0)
    q.dipingi(BIANCO, 'su_dav', (E - (l / 2, .5)) * (.150 / .62, .190), dove=(0, -1.875))
    q.dipingi((.70, .86, .95), 'su_dav', rett(.262, .058), dove=(0, -1.716))
    strisce3(q, 'su_dav', (-.095, -1.716), .036)
    nome_(q, BLU, 'su_dav', 'BINOTTO GT', (.030, -1.716), .030, .165)
    for s, c, v, h, la in (('SBINNO', ROSSO, -1.640, .050, .20), ('BINOTTO', BLU, -1.560, .048, .24), ('PLAYGROUND', ROSSO, -1.475, .044, .30)):
        nome_(q, c, 'su_dav', s, (0, v), h, la)
    q.dipingi(BIANCO, 'su_dav', rett(.150, .100), dove=(-.277, -2.125))
    q.dipingi(ROSSO, 'su_dav', lati(cerchio(0, 0, .030)), dove=(-.277, -2.125))
    cartello(q, 'su_dav', (.277, -2.130), .170, .104, BIANCO, [], solo=None)
    q.dipingi(ROSSO, 'su_dav', rett(.160, .094, .008), dove=(.277, -2.130))
    nome_(q, BIANCO, 'su_dav', 'BT', (.277, -2.130), .064, .11)
    i = np.array((.053, .034))  # stemma nostro in punta
    for c, k in (((.75, .77, .79), 1), ((.035, .10, .13), .88)):
        q.dipingi(c, 'su_dav', lati(cerchio(0, 0, 1)) * i * k, dove=(0, -2.372))
    nome_(q, (.85, .87, .89), 'su_dav', 'B', (0, -2.372), .040, .05)
    for s, u in (('BINOTTO', -.722), ('SBINNO', .722)):
        nome_(q, BIANCO, 'dav', s, (u, .728), .034, .175, solo=(y < -1.60) & (z > .66))

    # tetto
    E, l = scritta('BINOTTOLAND')
    E = (E - (l / 2, .5)) * (.44 / l, .052)
    E[..., 1] += -.628 + 1.55 * E[..., 0] ** 2
    q.dipingi(ROSSO, 'su_dav', E, solo=z > .85)

    for come, l_ in (('sin', 1), ('des', -1)):
        lato = (x * l_ > .55) & (abs(leggi_fondo(FONDI[come], np.clip(y + 2.5, 0, 5.01), np.clip(z - .05, 0, 1.03)) - x) < .025)  # solo la pelle di fuori
        u = lambda v, l_=l_: v * l_
        # fianco dietro alla ruota davanti
        nome_(q, BIANCO, come, 'BINOTTO', (u(-.900), .624), .036, .215, solo=lato)
        q.dipingi(ROSSO_CHIARO, come, rett(.318, .292), dove=(u(-.606), .388), solo=lato)
        q.dipingi(GIALLO_, come, rett(.318, .076), dove=(u(-.606), .535), solo=lato)
        nome_(q, ROSSO, come, 'SBINNO', (u(-.606), .535), .044, .23, solo=lato)
        E, l = numero(testo, 0)
        q.dipingi(BIANCO, come, (E - (l / 2, .5)) * (.118 / .62, .180), dove=(u(-.606), .375), solo=lato)
        nome_(q, BIANCO, come, 'BINOTTO GT', (u(-.888), .462), .036, .200, solo=lato)
        nome_(q, BIANCO, come, 'PLAYGROUND', (u(-.888), .386), .030, .195, solo=lato)
        q.dipingi(BIANCO, come, rett(.195, .005), dove=(u(-.888), .357), solo=lato)
        for y_, z_, la in ((-.890, .294, .200), (-1.895, .206, .165)):
            q.dipingi(BLU, come, rett(la, .047), dove=(u(y_), z_), solo=lato)
            nome_(q, GIALLO_, come, 'SBINNO CORSA', (u(y_), z_ + .004), .024, la * .88, solo=lato)
            q.dipingi(GIALLO_, come, rett(la * .88, .004), dove=(u(y_), z_ - .016), solo=lato)
        nome_(q, BIANCO, come, 'BINOTTO', (u(-2.020), .457), .027, .130, giro=l_ * 9, solo=lato)
        # pancia e parafango dietro
        nome_(q, BIANCO, come, 'BINOTTOLAND', (u(.030), .452), .052, .31, solo=lato)
        nome_(q, BIANCO, come, 'SBINNO', (u(.480), .482), .038, .185, solo=lato)
        nome_(q, BIANCO, come, 'BINOTTO', (u(1.060), .695), .104, .56, solo=lato)
        q.dipingi(NERO_, come, rett(.390, .245, .010), dove=(u(1.041), .353), solo=lato)
        E, l = numero(testo, 0)
        q.dipingi(LED, come, (E - (l / 2, .5)) * (.110 / .62, .165), dove=(u(1.041), .353), solo=lato)
        q.dipingi(GIALLO_, come, lati(cerchio(0, 0, .046), cerchio(0, 0, .037)), dove=(u(.724), .475), solo=lato)
        q.dipingi(NERO_, come, lati(cerchio(0, 0, .036)), dove=(u(.724), .475), solo=lato)
        nome_(q, BIANCO, come, 'SBINNO', (u(2.185), .626), .040, .22, solo=lato)
        strisce3(q, come, (u(2.185), .450), .110, colori=(BIANCO, BIANCO, BIANCO), solo=lato)
        # dietro al finestrino: nomi e segni di sicurezza
        alto_ = (x * l_ > .15) & (z > .74)
        nome_(q, BIANCO, come, 'BINOTTOLAND', (u(.300), .815), .017, .115, solo=alto_)
        strisce3(q, come, (u(.300), .865), .042, colori=(BIANCO, ARGENTO, BIANCO), solo=alto_)
        q.dipingi(BIANCO, come, lati(cerchio(0, 0, .021)), dove=(u(.400), .948), solo=alto_)
        q.dipingi(ROSSO, come, lati(cerchio(0, 0, .018), cerchio(0, 0, .015)), dove=(u(.400), .948), solo=alto_)
        nome_(q, ROSSO, come, 'E', (u(.400), .948), .018, .02, solo=alto_)
        q.dipingi(BLU, come, lati([(-.024, -.019), (.024, -.019), (0, .023)]), dove=(u(.460), .946), solo=alto_)
        nome_(q, BIANCO, come, 'N', (u(.460), .939), .012, .02, solo=alto_)
        nome_(q, ROSSO, come, 'SBINNO', (u(.390), 1.064), .030, .140, solo=(x * l_ > .08) & (z > 1.0))
    return q


def coda(P, vista):
    q = Pelle(P)
    l_ = 1 if vista.endswith('s') else -1
    come = 'coda_s' if l_ > 0 else 'coda_d'
    q.C[:], q.m[:] = np.array(ROSSO, np.float32), .15
    if vista.startswith('pin'):
        q.tinta(BIANCO, da_linee('pin_s', 'bianco', q.y, q.z))
        nome_(q, BIANCO, come, 'BINOTTOLAND', (l_ * 1.625, 1.030), .066, .47)
        nome_(q, BIANCO, come, 'PLAYGROUND', (l_ * 1.625, .956), .036, .47)
        q.dipingi(ROSSO, come, rett(.140, .128, .014), dove=(l_ * .915, 1.112))
        nome_(q, BIANCO, come, 'BT', (l_ * .915, 1.112), .080, .11)
        strisce3(q, come, (l_ * 1.090, 1.150), .055)
        nome_(q, NERO_, come, 'BINOTTO', (l_ * 1.240, 1.163), .022, .20)
        nome_(q, NERO_, come, 'PLAYGROUND', (l_ * 1.240, 1.133), .022, .20)
    elif vista.startswith('par'):
        nome_(q, BIANCO, come, 'SBINNO', (l_ * 2.290, .893), .060, .26)
        nome_(q, BIANCO, come, 'BINOTTOLAND', (l_ * 2.290, 1.122), .026, .26)
    elif vista == 'den':
        q.dipingi(BIANCO, 'coda_s', lati(DENTRO))
    elif vista.startswith('ali'):
        nome_(q, BIANCO, come, 'BINOTTO', (l_ * 2.325, 1.050), .036, .20)
        nome_(q, BIANCO, come, 'PLAYGROUND', (l_ * 2.325, 1.008), .020, .15)
    else:
        q.tinta(ARGENTO, np.ones(len(q.x), np.float32), .8)
        nome_(q, ROSSO, come, 'BINOTTO', (l_ * -.080, 1.088), .036, .21)
    return q


def disegna(testo):
    A, M = np.full((LATO, LATO, 3), 90, np.uint8), np.zeros((LATO, LATO), np.uint8)
    s = LATO / 8192
    for p in PAROLE:
        scritta(p)  # le lettere si preparano prima: Blender si puo' usare da un filo solo
    for n in ('sin', 'alto', 'dav', 'pin_s'):
        linee(n, 'bianco'), linee(n, 'nero')

    def pezzo(k):
        n, r = k
        asse, verso, ua, va, u0, v0, lu, lv, px, py = VISTE[n]
        w, h, x0, y0 = int(lu * 1400 * s), int(lv * 1400 * s), round(px * s), round(py * s)
        v, u = np.meshgrid((np.arange(r, min(r + 160, h)) + .5) / K, (np.arange(w) + .5) / K, indexing='ij')
        k = len(v)
        u, v = u.ravel(), v.ravel()
        P = np.zeros((len(u), 3), np.float32)
        P[:, ua], P[:, va] = u + u0, v + v0
        if n in FONDI:
            P[:, asse] = leggi_fondo(FONDI[n], u, v)
        q = corpo(P, testo, n) if n in CORPO else coda(P, n)
        A[y0 + r:y0 + r + k, x0:x0 + w] = (np.clip(q.C, 0, 1) * 255 + .5).astype(np.uint8).reshape(k, w, 3)
        M[y0 + r:y0 + r + k, x0:x0 + w] = (np.clip(q.m, 0, 1) * 255 + .5).astype(np.uint8).reshape(k, w)
    with ThreadPoolExecutor(4) as fili:
        list(fili.map(pezzo, [(n, r) for n, v in VISTE.items() for r in range(0, int(v[7] * 1400 * s), 160)]))
    for i, (c, me) in enumerate(((ROSSO, .15), (BIANCO, .15), (ARGENTO, .8), (ROSSO if testo == '7' else BIANCO, .15), ((.12, .122, .127), 0))):  # macchie di colore per la versione leggera
        t = tuple(slice(round(v * s), round((v + 256) * s)) for v in (7850, 3000 + 400 * i))
        A[t], M[t] = np.array(c) * 255 + .5, me * 255
    os.makedirs(CARTELLA_T, exist_ok=True)
    scrivi_png(os.path.join(CARTELLA_T, 'toyota-livrea-%s.png' % testo), A)
    scrivi_png(os.path.join(CARTELLA_T, 'toyota-metallo.png'), np.repeat(M[::4, ::4, None], 3, 2))


def stendi(o, viste, fianco=False):  # ogni faccia va sul riquadro da dove si vede meglio
    me = o.data
    co, vi, no, mi, ce, fa = leggi(o)
    co, ce = co - (o.location.x, 0, 0), ce - (o.location.x, 0, 0)
    P = co[vi]
    voti = []
    for n in viste:
        asse, verso, ua, va, u0, v0 = VISTE[n][:6]
        voto = ce[:, 0] * verso if fianco else no[:, asse] * verso
        if n in FONDI:
            manca = np.zeros(len(ce))
            np.maximum.at(manca, fa, abs(leggi_fondo(FONDI[n], P[:, ua] - u0, P[:, va] - v0) - P[:, asse]))
            voto = voto - np.minimum(manca * 12, 1.5)
            if n == 'alto':  # i fianchi ripidi che dall'alto si vedono restano nel disegno
                voto = np.where((no[:, 2] > .12) & (manca < .07), np.maximum(voto, .06), voto)
        voti.append(voto - 1.5 * (ce[:, 1] > -1.9) if n == 'dav' else voto - 1.5 * (ce[:, 1] < 2.0) if n == 'die' else voto)
    scelta = np.argmax(np.array(voti), 0)
    uv = np.zeros((len(vi), 2), np.float32)
    for k, n in enumerate(viste):
        ua, va, u0, v0, lu, lv, px, py = VISTE[n][2:]
        t = scelta[fa] == k
        uv[t, 0] = (px + np.clip(P[t, ua] - u0, .001, lu - .001) * 1400) / 8192
        uv[t, 1] = (py + np.clip(P[t, va] - v0, .001, lv - .001) * 1400) / 8192
    if not fianco:  # facce che non si vedono da nessun riquadro: tinta unita
        perse = np.max(np.array(voti), 0) < .05
        buie = perse & (ce[:, 1] > -1.05) & (ce[:, 1] < -.38) & (ce[:, 2] < .60)
        presa = perse & (ce[:, 2] > .95)
        for m, posto in ((perse & ~buie, 3000), (presa, 3800), (buie, 4600)):
            uv[m[fa]] = ((posto + 128) / 8192, 7978 / 8192)
        u0, v0, lu, lv, px, py = VISTE['den'][4:]
        t = ((no[:, 0] * np.sign(ce[:, 0]) < -.8) & (ce[:, 1] > u0) & (ce[:, 1] < u0 + lu) & (ce[:, 2] > .60) & (ce[:, 2] < v0 + lv) & (abs(ce[:, 0]) > .5))[fa]
        uv[t, 0], uv[t, 1] = (px + (P[t, 1] - u0) * 1400) / 8192, (py + np.clip(P[t, 2] - v0, .001, lv) * 1400) / 8192
    strato = strato_livrea(me)
    strato.data.foreach_set('uv', uv.ravel())
    strato.active = strato.active_render = True


def materiali(testo):
    livrea = vernice('toyota_livrea_' + testo, ROSSO_L, .15, .27)
    nodi, legami = livrea.node_tree.nodes, livrea.node_tree.links
    b = next(n for n in nodi if n.type == 'BSDF_PRINCIPLED')
    for n in [n for n in nodi if n.type == 'TEX_IMAGE']:
        nodi.remove(n)
    for file, dati in (('toyota-livrea-%s.png' % testo, False), ('toyota-metallo.png', True)):
        vecchia = bpy.data.images.get(file[:-4])
        if vecchia and not (dati and testo != '7'):
            bpy.data.images.remove(vecchia)
        im = bpy.data.images.get(file[:-4]) or bpy.data.images.load(os.path.join(CARTELLA_T, file))
        im.name = file[:-4]
        t = nodi.new('ShaderNodeTexImage')
        t.image, t.location = im, (-500, -300 * dati)
        if dati:
            im.colorspace_settings.name = 'Non-Color'
        else:
            nodi.active = t
        legami.new(t.outputs['Color'], b.inputs['Metallic' if dati else 'Base Color'])
    rosso, bianco = vernice('toyota_vernice_rossa', ROSSO_L, .15, .27), vernice('toyota_vernice_bianca', BIANCO_L, .15, .27)
    return {'livrea': livrea, 'rosso': rosso, 'bianco': bianco, 'argento': vernice('toyota_argento', ARGENTO_L, .8, .25), 'accento': rosso if testo == '7' else bianco}


DISEGNATI = {'pelle': CORPO, 'pinna': ('pin_s', 'pin_d'), 'pinnetta': ('tet_s', 'tet_d'), 'ala_paratia': ('par_s', 'par_d'), 'ala_paratia_piede': ('par_s', 'par_d'), 'ala_paratia_fuori': ('ali_s', 'ali_d')}
VESTE = {'specchio': 'accento', 'telecamera': 'accento', 'telecamera_gamba': 'accento', 'telecamera_antenna': 'bianco', 'presa_tetto_pancia': 'argento'}


def nome_base(o):
    return o.name.split('.')[0].replace('toyota_', '', 1).removesuffix('_8')


def vesti(o, M):  # colori legati all'oggetto: le due auto usano la stessa forma
    b = nome_base(o)
    if o.type != 'MESH' or not o.data.materials:
        return
    if b.startswith('ala_paratia'):  # fuori la livrea, dentro fibra
        nuovi = (bpy.data.materials['toyota_carbonio'], M['livrea'])
    elif b in DISEGNATI:
        nuovi = (M['livrea'],)
    elif b in VESTE or o.data.materials[0].name == 'toyota_rosso':
        nuovi = (M[VESTE.get(b, 'rosso')],)
    else:
        return
    for s, m in zip(o.material_slots, nuovi):
        s.link = 'OBJECT'
        s.material = m


def misura():  # profondita' della pelle in ogni riquadro, per sapere dove cade ogni punto del disegno
    grandi = [o for o in bpy.data.collections['TOYOTA_nostra'].objects if nome_base(o) == 'pelle']
    dx = grandi[0].location.x
    for o in grandi:
        o.location.x = 0
    bpy.context.view_layer.update()
    for n in CORPO:
        if n not in FONDI:
            FONDI[n] = fondale(n, grandi, {m.name for o in grandi for m in o.data.materials})
    for o in grandi:
        o.location.x = dx
    bpy.context.view_layer.update()


def prepara(accanto=2.6):
    R = bpy.data.collections['TOYOTA_nostra']
    for o in R.objects:
        b = nome_base(o)
        if b not in DISEGNATI:
            continue
        stendi(o, DISEGNATI[b], b != 'pelle')
        if b.startswith('ala_paratia'):
            if len(o.data.materials) < 2:
                o.data.materials.append(o.data.materials[0])
            no, ce = leggi(o)[2], leggi(o)[4]
            fuori = no[:, 0] * ce[:, 0] > .3
            if 'spessore' in o.modifiers:  # una lamina sola: la faccia di fuori e' la livrea, quella di dentro fibra
                fuori[:] = (no[:, 0] * ce[:, 0]).mean() > 0
                k = o.modifiers['spessore']
                k.material_offset = k.material_offset_rim = -1 if fuori[0] else 1
            o.data.polygons.foreach_set('material_index', fuori.astype(np.int32))
    M7, M8 = materiali('7'), materiali('8')
    c = bpy.data.collections.get('TOYOTA_8') or bpy.data.collections.new('TOYOTA_8')
    for o in list(c.objects):
        bpy.data.objects.remove(o)
    if 'TOYOTA_8' not in bpy.context.scene.collection.children:
        bpy.context.scene.collection.children.link(c)
    for o in list(R.objects):
        d = o.copy()
        d.name = o.name.split('.')[0] + '_8'
        c.objects.link(d)
        d.location.x += accanto
        vesti(o, M7)
        vesti(d, M8)
    bpy.context.view_layer.update()
    return {'7': len(R.objects), '8': len(c.objects)}
