# Aston Martin Valkyrie: sospensioni, portamozzi, sterzo, semiassi, cambio e struttura dietro. Lo usa valkyrie_build.py: costruisci().
# Schema da corsa: due triangoli per ruota, tirante che spinge dal braccio basso, davanti il braccetto dello sterzo, dietro quello della convergenza
# e il semiasse. I bracci a lama in carbonio si vedono nelle foto ufficiali, le altre misure sono scelte perche' tutto passi senza toccare.
import math

import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from valkyrie_geo import cardinali, chiuso

# braccio: attacco alla ruota (x, y, z), attacchi davanti e dietro alla scocca o al cambio, mezza larghezza della lama, mezzo spessore
BRACCI = {'A': (((.738, -1.392, .480), (.260, -1.625, .452), (.325, -1.170, .450), .027, .0085), ((.740, -1.392, .236), (.140, -1.620, .300), (.195, -1.120, .245), .023, .0085)),
          'P': (((.752, 1.746, .488), (.120, 1.470, .530), (.070, 2.036, .525), .024, .0085), ((.754, 1.746, .275), (.130, 1.500, .425), (.070, 2.020, .425), .024, .0085))}
# aste: da, a, raggio. Spinta (dal braccio basso al bilanciere) e braccetto (sterzo davanti, convergenza dietro)
ASTE = {'A': (('spinta', (.690, -1.392, .262), (.300, -1.400, .530), .0125), ('sterzo', (.738, -1.505, .360), (.190, -1.580, .352), .0100)),
        'P': (('spinta', (.690, 1.655, .312), (.100, 1.552, .548), .0125), ('convergenza', (.752, 1.862, .358), (.060, 1.806, .472), .0100))}
# cambio e struttura dietro: y, mezza larghezza, sotto, sopra
CAMBIO = np.array([(1.36, .205, .300, .560), (1.44, .190, .290, .562), (1.52, .150, .288, .562), (1.62, .118, .292, .562), (1.72, .100, .295, .560), (1.82, .080, .298, .556), (1.94, .079, .308, .550),
                   (2.07, .078, .318, .545), (2.09, .070, .350, .540), (2.16, .066, .368, .528), (2.28, .058, .385, .512), (2.350, .052, .395, .503)])


def verso(a, b, t):
    return tuple(p + (q - p) * t for p, q in zip(a, b))


def asta(a, b, profilo, n=20):  # solido tondo da a verso b: profilo (distanza, raggio), distanze negative contate dalla fine
    a, b = Vector(a), Vector(b)
    lungo = (b - a).length
    R = (b - a).to_track_quat('Z', 'Y').to_matrix()
    V = []
    for d, r in profilo:
        c = a + (b - a) * ((d if d >= 0 else lungo + d) / lungo)
        V += [tuple(c + R @ Vector((r * math.cos(k * 2 * math.pi / n), r * math.sin(k * 2 * math.pi / n), 0))) for k in range(n)]
    m = len(profilo)
    return np.array(V), [(j * n + k, j * n + (k + 1) % n, (j + 1) * n + (k + 1) % n, (j + 1) * n + k) for j in range(m - 1) for k in range(n)] + [tuple(range(n)), tuple(range((m - 1) * n, m * n))]


def sfera(c, r):  # snodo
    return asta((c[0], c[1], c[2] - r), (c[0], c[1], c[2] + r), [(r * (1 - math.cos(q)), max(.0004, r * math.sin(q))) for q in np.linspace(.02, math.pi - .02, 11)], 20)


def lama(a, b, larga, alta, t0=0., t1=1., n=10, piu=0.):  # braccio a lama, sezione a goccia; si stringe un poco verso la ruota
    S = []
    for t in np.linspace(t0, t1, n):
        x, y, z = verso(a, b, t)
        c, h = larga * (.80 + .20 * min(1, t / .35)) + piu, alta + piu
        q = []
        for k in range(28):
            w = 2 * math.pi * k / 28
            u = math.cos(w)
            q.append((x, y + c * u, z + h * math.copysign(abs(math.sin(w)) ** .85, math.sin(w)) * (1 - .22 * u)))
        S.append(q)
    return S


def costruisci(M):
    oggetto, verso_fuori, unisci, prisma, materiale, cucite, raccolta = (M[k] for k in ('oggetto', 'verso_fuori', 'unisci', 'prisma', 'materiale', 'cucite', 'raccolta'))
    CARBONIO = M['CARBONIO']
    FERRO = materiale('valkyrie_viti', (.22, .22, .22), .35, .9)
    TITANIO = materiale('valkyrie_portamozzo', (.27, .265, .255), .38, .9)
    GOMMA = materiale('valkyrie_gomma_vetri', (.008, .008, .008), .75)
    FUSO = materiale('valkyrie_cambio', (.060, .061, .064), .5, .55)
    TUBO = materiale('valkyrie_tubo_freni', (.10, .10, .105), .5, .4)
    me = next(o for o in raccolta.objects if o.name.split('.')[0] == 'valkyrie_scocca').data
    scocca = BVHTree.FromPolygons([v.co[:] for v in me.vertices], [p.vertices[:] for p in me.polygons])

    def largo(y):
        return float(np.interp(y, CAMBIO[:, 0], CAMBIO[:, 1]))

    def parete(a, b):  # a che punto dell'asta si entra nella scocca (davanti) o nel cambio (dietro)
        if a[1] < 0:
            d = Vector(b) - Vector(a)
            h = scocca.ray_cast(Vector(a), d.normalized(), d.length)
            return h[3] / d.length if h[0] else 1.
        return next((t for t in np.linspace(.5, 1, 400) if verso(a, b, t)[0] < largo(verso(a, b, t)[1])), 1.)

    def metti(nome, pezzi, mat, gradi=40):
        V, F = unisci(pezzi)
        oggetto('sosp_' + nome, *verso_fuori(V, F), mat, gradi=gradi)

    for w in 'AP':
        bracci, collari, ferri, snodi = [], [], [], []
        for i, (r, d, p, larga, alta) in enumerate(BRACCI[w]):
            capi = []
            for s, b in ((-1, d), (1, p)):
                a = (r[0] - .022, r[1] + s * .020, r[2])  # le due lame partono affiancate dallo snodo
                capi.append((a, b))
                t = parete(a, b)
                bracci.append(cucite(lama(a, b, larga, alta, 0, min(1, t + .03))))
                lungo = (Vector(b) - Vector(a)).length
                collari.append(cucite(lama(a, b, larga, alta, t - .016 / lungo, t + .012 / lungo, 3, .0055)))
            # lastra che unisce le due lame vicino alla ruota, col bordo a conca
            (a0, b0), (a1, b1) = capi
            fino = .30
            orlo = [verso(a0, b0, t)[:2] for t in np.linspace(0, fino, 8)]
            orlo2 = [verso(a1, b1, t)[:2] for t in np.linspace(0, fino, 8)]
            u = np.linspace(0, 1, 11)[1:-1]
            conca = [(orlo[-1][0] * (1 - k) + orlo2[-1][0] * k + .075 * (4 * k * (1 - k)) ** .6, orlo[-1][1] * (1 - k) + orlo2[-1][1] * k) for k in u]

            def su(x, y, a0=a0, b0=b0, a1=a1, b1=b1):  # altezza della lastra fra le due lame
                z0, z1 = (a[2] + (b[2] - a[2]) * (x - a[0]) / (b[0] - a[0]) for a, b in ((a0, b0), (a1, b1)))
                y0, y1 = (a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) for a, b in ((a0, b0), (a1, b1)))
                k = min(1, max(0, (y - y0) / (y1 - y0)))
                return z0 + (z1 - z0) * k
            prisma('sosp_%s_lastra_%d' % (w, i), orlo + conca + orlo2[::-1], lambda q, t, su=su: (q[0], q[1], su(*q) - .0055 + .011 * t), CARBONIO, smusso=.002)
            # testa del braccio, snodo e perno verticale con la forcella
            ferri.append(asta((r[0] - .038, r[1], r[2]), (r[0] - .004, r[1], r[2]), [(0, .0105), (.004, .0125), (-.004, .0125), (-.0001, .0105)], 20))
            snodi.append(sfera(r, .0145))
            snodi.append(asta((r[0], r[1], r[2] - .026), (r[0], r[1], r[2] + .026), [(0, .0052), (.0008, .0060), (-.0008, .0060), (-.0001, .0052)], 16))
            for s in (1, -1):
                z = r[2] + s * .0205
                snodi.append(asta((r[0], r[1], z - .0035), (r[0], r[1], z + .0035), [(0, .0100), (-.0001, .0100)], 6))
        metti(w + '_bracci', bracci, CARBONIO, 50)
        metti(w + '_collari', collari, GOMMA)
        aste_ = []
        for nome, a, b, r in ASTE[w]:
            t = min(1, parete(a, b) + .03)
            e = verso(a, b, t)
            aste_.append(asta(a, e, [(.040, r * .75), (.050, r), (-.001, r), (-.0001, r * .8)], 20))
            ferri.append(asta(a, e, [(.006, r * .55), (.030, r * .55), (.0305, r * .85), (.0405, r * .85), (.0410, r * .6)], 6))
            snodi.append(sfera(a, .0125))
            snodi.append(asta((a[0], a[1], a[2] - .021), (a[0], a[1], a[2] + .021), [(0, .0045), (.0008, .0052), (-.0008, .0052), (-.0001, .0045)], 16))
            tp = parete(a, b)
            lungo = (Vector(b) - Vector(a)).length
            collari_ = asta(verso(a, b, tp - .012 / lungo), verso(a, b, tp + .012 / lungo), [(0, r + .002), (.004, r + .006), (-.0001, r + .010)], 20)
            metti('%s_soffietto_%s' % (w, nome), [collari_], GOMMA)
        metti(w + '_aste', aste_, CARBONIO, 50)
        metti(w + '_ferri', ferri, TITANIO)
        metti(w + '_snodi', snodi, FERRO)
        # forcella della spinta sul braccio basso
        a = ASTE[w][0][1]
        for s in (1, -1):
            prisma('sosp_%s_forcella_%d' % (w, s), [(a[0] - .018, a[2] - .028), (a[0] + .018, a[2] - .028), (a[0] + .012, a[2] + .008), (a[0], a[2] + .013), (a[0] - .012, a[2] + .008)],
                   lambda p, t, a=a, s=s: (p[0], a[1] + s * (.0135 + .005 * t), p[1]), TITANIO, smusso=.0012)
        # portamozzo: corpo fresato dallo snodo alto a quello basso, col braccetto, e il mozzo dietro
        (alto, *_), (basso, *_) = BRACCI[w]
        cy, cz = alto[1], .355
        b = ASTE[w][1][1]
        s = math.copysign(1, b[1] - cy)
        x0, x1 = alto[0] - .008, alto[0] + .026
        corpo = [(.016, alto[2] - .030), (.030, cz + .066), (.058, cz + .034), (.064, cz), (.058, cz - .034), (.030, cz - .052 if w == 'P' else cz - .066), (.016, basso[2] + .030)]
        giro = [(cy + u, z) for u, z in corpo] + [(cy - u, z) for u, z in corpo[::-1]]
        prisma('sosp_%s_portamozzo' % w, [tuple(p) for p in chiuso(giro, .008)], lambda p, t: (x0 + (x1 - x0) * t, *p), TITANIO, smusso=.003)
        for k, q in enumerate((alto, basso)):  # orecchie doppie che stringono lo snodo
            for v in (1, -1):
                prisma('sosp_%s_orecchia_%d%d' % (w, k, v), [(q[0] - .014, cy - .013), (q[0] + .026, cy - .020), (q[0] + .026, cy + .020), (q[0] - .014, cy + .013)],
                       lambda p, t, q=q, v=v: (p[0], p[1], q[2] + v * (.0150 + .0055 * t)), TITANIO, smusso=.0015)
            dentro_ = -1 if k == 0 else 1  # colonnina fra orecchia e corpo
            prisma('sosp_%s_colonna_%d' % (w, k), [(q[0] + .0165, cy - .019), (q[0] + .026, cy - .019), (q[0] + .026, cy + .019), (q[0] + .0165, cy + .019)],
                   lambda p, t, q=q, d=dentro_: (p[0], p[1], q[2] - d * .020 + d * .062 * t), TITANIO, smusso=.002)
        for v in (1, -1):  # braccetto
            prisma('sosp_%s_braccetto_%d' % (w, v), [(b[0] - .012, b[1] + s * .012), (b[0] + .012, b[1] + s * .012), (b[0] + .022, cy + s * .050), (b[0] - .004, cy + s * .050)],
                   lambda p, t, b=b, v=v: (p[0], p[1], b[2] + v * (.0135 + .005 * t)), TITANIO, smusso=.0015)
        metti(w + '_mozzo', [asta((x0 - .020, cy, cz), (x1 + .010, cy, cz), [(0, .030), (.002, .034), (.010, .034), (.011, .044), (-.0001, .044)], 40)]
              + [asta((x0 - .004, cy + .050 * math.sin(k * math.pi / 3 + .5), cz + .050 * math.cos(k * math.pi / 3 + .5)), (x0 + .004, cy + .050 * math.sin(k * math.pi / 3 + .5), cz + .050 * math.cos(k * math.pi / 3 + .5)),
                      [(0, .0045), (-.0001, .0050)], 6) for k in range(6)], FERRO, 30)
        # tubo del freno: segue il braccio alto e scende alla pinza
        a0, b0 = (alto[0] - .022, alto[1] + .020, alto[2]), BRACCI[w][0][2]
        t = parete(a0, b0)
        punti = [np.array(verso(a0, b0, q)) + [0, 0, .0145] for q in np.linspace(min(1, t + .02), .12, 7)] + [np.array(q) for q in
                 ((alto[0] - .050, cy + .060, alto[2] - .012), (alto[0] - .030, cy + .082, cz + .060), (alto[0] - .022, cy + .084, cz - .010), (alto[0] - .012, cy + .072, cz - .080), (alto[0] + .020, cy + .060, cz - .115))]
        P = cardinali(range(len(punti)), np.linspace(0, len(punti) - 1, 60)) @ np.array(punti)
        giri = []
        for k in range(60):
            v = Vector(P[min(k + 1, 59)] - P[max(k - 1, 0)]).to_track_quat('Z', 'Y').to_matrix()
            giri.append([tuple(Vector(P[k]) + v @ Vector((.0036 * math.cos(q * math.pi / 5), .0036 * math.sin(q * math.pi / 5), 0))) for q in range(10)])
        metti(w + '_tubo_freno', [cucite(giri)], TUBO)
    # semiasse coi due giunti a soffietto
    a, b = (largo(1.746) - .01, 1.746, .398), (.740, 1.746, .357)
    metti('semiasse', [asta(a, b, [(.060, .0165), (-.060, .0165)], 28)], TITANIO)
    metti('semiasse_giunti', [asta(a, b, [(0, .052), (.030, .052), (.034, .048), (.036, .040)], 36), asta(a, b, [(-.040, .038), (-.036, .046), (-.032, .048), (-.0001, .048)], 36)], FERRO)
    onde = [(.036 + .0055 * k, .040 - .0036 * k + (.0035 if k % 2 else 0)) for k in range(7)]
    metti('semiasse_soffietti', [asta(a, b, onde, 36), asta(a, b, [(-d - .004, r - .002) for d, r in onde[::-1]], 36)], GOMMA)
    # cambio, fuso stretto fra i due canali, poi la struttura d'urto fino alla luce
    S, ys = [], np.r_[np.linspace(1.36, 2.07, 24), 2.09, np.linspace(2.12, 2.35, 8)]
    for y in ys:
        g, z0, z1 = (float(np.interp(y, CAMBIO[:, 0], CAMBIO[:, k])) for k in (1, 2, 3))
        m = .018 if y < 2.08 else .012
        S.append([(g * u, y, z) for u, z in ((0, z0), (1 - m / g, z0), (1, z0 + m), (1, (z0 + z1) / 2), (1, z1 - m), (1 - m / g, z1), (0, z1))])
    V, F = cucite(S, chiuse=False)
    F += [tuple(range(7)), tuple(range((len(ys) - 1) * 7, len(ys) * 7))]
    k = int(np.searchsorted(ys, 2.08)) - 1
    davanti = lambda f: max(i // 7 for i in f) <= k  # noqa: E731
    metti_ = lambda nome, f, mat: oggetto('sosp_' + nome, V, f, mat, gradi=32)  # noqa: E731
    metti_('cambio', [f for f in F if davanti(f)], FUSO)
    metti_('struttura', [f for f in F if not davanti(f)], CARBONIO)
    for i, y in enumerate((1.425, 1.625)):  # flange con le viti
        g, z0, z1 = (float(np.interp(y, CAMBIO[:, 0], CAMBIO[:, k_])) for k_ in (1, 2, 3))
        g += .007
        prisma('sosp_flangia_%d' % i, [(0, z0 + .012), (g, z0 + .012), (g, z1 - .012), (g - .012, z1 + .004), (0, z1 + .004)], lambda p, t, y=y: (p[0], y - .006 + .012 * t, p[1]), FUSO, smusso=.002)
        metti('flangia_viti_%d' % i, [asta((g - .009, y - .011, z), (g - .009, y + .011, z), [(0, .0045), (-.0001, .0045)], 6) for z in np.linspace(z0 + .030, z1 - .035, 5)], FERRO)
    nervi = []
    for z in (.325, .360, .485):  # nervature del cambio
        righe = [[(largo(y) - .004, y, z - .003), (largo(y) + .005, y, z - .002), (largo(y) + .005, y, z + .002), (largo(y) - .004, y, z + .003)] for y in np.linspace(1.645, 1.685, 3)]
        nervi.append(cucite(righe))
    metti('nervature', nervi, FUSO)
    attacchi = []
    for _, d, p, _, _ in BRACCI['P']:  # attacchi dei bracci sul cambio
        for q, a in ((d, -1), (p, 1)):
            r = next(r for r, d_, p_, _, _ in BRACCI['P'] if q in (d_, p_))
            y, z = (verso((r[0] - .022, r[1] + a * .020, r[2]), q, parete((r[0] - .022, r[1] + a * .020, r[2]), q))[k] for k in (1, 2))
            for v in (1, -1):
                attacchi.append(asta((largo(y) - .01, y, z + v * .0185), (largo(y) + .024, y, z + v * .0185), [(0, .020), (.026, .016), (-.002, .014), (-.0001, .012)], 20))
    metti('attacchi', attacchi, TITANIO, 30)
    # luce centrale dietro
    ROSSO = materiale('valkyrie_luce_rossa', (.85, .015, .012), .25, 0, .5, acceso=.6)
    prisma('sosp_luce_cassa', [(-.046, .408), (.046, .408), (.046, .492), (-.046, .492)], lambda p, t: (p[0], 2.345 + .014 * t, p[1]), GOMMA, smusso=.004, specchia=False)
    for k in range(4):
        z = .4215 + .019 * k
        prisma('sosp_luce_%d' % k, [(-.036, z - .006), (.036, z - .006), (.036, z + .006), (-.036, z + .006)], lambda p, t: (p[0], 2.358 + .004 * t, p[1]), ROSSO, smusso=.0015, specchia=False)
