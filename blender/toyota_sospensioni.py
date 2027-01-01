# Toyota TR010: sospensioni, portamozzi, sterzo, semiassi, motore e cambio, bilancieri, ammortizzatori di traverso. Lo usa toyota_build.py: costruisci().
# Posizioni e spessori dei bracci misurati; spinta e sterzo davanti non si vedono da nessuna parte e sono messi dove passano senza toccare.
import math

import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from toyota_geo import cardinali

# braccio: snodo alla ruota, poi le due gambe: inizio, fine, mezza larghezza, mezzo spessore, inclinazione della lama in gradi (davanti piu' basso)
BRACCI = {
    'A': (((.722, -1.447, .474), ((.700, -1.462, .474), (.295, -1.468, .491), .038, .0100, 21), ((.700, -1.447, .474), (.318, -1.172, .477), .0215, .0095, 20)),
          ((.700, -1.470, .299), ((.640, -1.484, .298), (.235, -1.592, .288), .030, .0100, 26), ((.605, -1.476, .299), (.250, -1.147, .281), .0240, .0112, 19))),
    'P': (((.712, 1.632, .533), ((.690, 1.628, .522), (.270, 1.290, .436), .0155, .0110, 12), ((.690, 1.634, .528), (.222, 1.640, .456), .0190, .0135, 9)),
          ((.752, 1.672, .308), ((.735, 1.655, .318), (.285, 1.262, .338), .0180, .0135, 20), ((.735, 1.697, .303), (.110, 1.805, .284), .0180, .0135, 8))),
}
# aste: da, a, raggio. Spinta e braccetto (sterzo davanti, convergenza dietro)
ASTE = {'A': (('spinta', (.668, -1.445, .322), (.290, -1.392, .512), .0110), ('sterzo', (.715, -1.545, .386), (.240, -1.590, .372), .0105)),
        'P': (('spinta', (.700, 1.787, .297), (.226, 1.803, .521), .0155), ('convergenza', (.742, 1.828, .387), (.105, 1.882, .338), .0150))}
MOZZO = {'A': (-1.4385, .3875, .733, .764), 'P': (1.7049, .3875, .759, .781)}  # y, z del centro, x del portamozzo
# motore e cambio: y, mezza larghezza, sotto, sopra
CAMBIO = np.array([(.98, .300, .190, .500), (1.10, .322, .190, .505), (1.28, .322, .200, .505), (1.335, .300, .240, .510), (1.42, .225, .246, .545), (1.52, .168, .248, .560), (1.66, .150, .252, .545), (1.72, .132, .254, .505),
                   (1.80, .124, .256, .460), (1.90, .121, .262, .438), (2.03, .118, .290, .436)])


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


def lama(a, b, larga, alta, gradi, t0=0., t1=1., n=10, piu=0., punta=True):  # braccio a goccia: bordo tondo davanti, sottile dietro, stretto alla punta
    d = np.array(b, float) - np.array(a, float)
    h = np.array([-d[1], d[0], 0.]) / math.hypot(d[0], d[1])
    if h[1] < 0:
        h = -h
    d = d / np.linalg.norm(d)
    q = math.radians(gradi)
    su = np.cross(d, h)
    su = su if su[2] > 0 else -su
    c, s = h * math.cos(q) + su * math.sin(q), su * math.cos(q) - h * math.sin(q)
    S = []
    for t in np.linspace(t0, t1, n):
        k = .62 + .38 * min(1, t / .16) if punta else 1
        w = np.linspace(0, 2 * math.pi, 28, endpoint=False)
        u = np.cos(w)
        S.append([tuple(p) for p in np.array(verso(a, b, t)) + np.outer((larga * k + piu) * u, c) + np.outer((alta + piu) * np.sign(np.sin(w)) * np.abs(np.sin(w)) ** .85 * (1 - .28 * u), s)])
    return S


def tubo(punti, raggio, cucite, n=12, passi=40, piatto=1.):  # tubo morbido per i punti dati
    P = cardinali(range(len(punti)), np.linspace(0, len(punti) - 1, passi)) @ np.array(punti, float)
    R = np.interp(np.linspace(0, 1, passi), np.linspace(0, 1, len(np.atleast_1d(raggio))), np.atleast_1d(raggio))
    giri = []
    for k in range(passi):
        v = Vector(P[min(k + 1, passi - 1)] - P[max(k - 1, 0)]).to_track_quat('Z', 'Y').to_matrix()
        giri.append([tuple(Vector(P[k]) + v @ Vector((R[k] * math.cos(q * 2 * math.pi / n), R[k] * piatto * math.sin(q * 2 * math.pi / n), 0))) for q in range(n)])
    return cucite(giri)


def costruisci(M):
    oggetto, verso_fuori, unisci, prisma, materiale, cucite, raccolta = (M[k] for k in ('oggetto', 'verso_fuori', 'unisci', 'prisma', 'materiale', 'cucite', 'raccolta'))
    CARBONIO = M['CARBONIO']
    FERRO = materiale('toyota_viti', (.30, .30, .30), .3, 1)
    TITANIO = materiale('toyota_portamozzo', (.27, .265, .255), .38, .9)
    GOMMA = materiale('toyota_gomma_vetri', (.008, .008, .008), .75)
    FUSO = materiale('toyota_cambio', (.060, .061, .064), .5, .55)
    TUBO = materiale('toyota_tubo_freni', (.10, .10, .105), .5, .4)
    MOLLA = materiale('toyota_ammortizzatore', (.035, .036, .040), .32, .7)
    me = next(o for o in raccolta.objects if o.name.split('.')[0] == 'toyota_scocca').data
    scocca = BVHTree.FromPolygons([v.co[:] for v in me.vertices], [p.vertices[:] for p in me.polygons])

    def largo(y):
        return float(np.interp(y, CAMBIO[:, 0], CAMBIO[:, 1]))

    def parete(a, b):  # a che punto dell'asta si entra nella scocca (davanti) o nel cambio (dietro)
        if a[1] < 0:
            d = Vector(b) - Vector(a)
            h = scocca.ray_cast(Vector(a), d.normalized(), d.length)
            return h[3] / d.length if h[0] else 1.
        return next((t for t in np.linspace(.4, 1, 500) if verso(a, b, t)[0] < largo(verso(a, b, t)[1])), 1.)

    def metti(nome, pezzi, mat, gradi=40, specchia=True):
        V, F = unisci(pezzi)
        oggetto('sosp_' + nome, *verso_fuori(V, F), mat, gradi=gradi, specchia=specchia)

    attacchi = []
    for w in 'AP':
        bracci, collari, ferri, snodi, orecchie = [], [], [], [], []
        cy, cz, x0, x1 = MOZZO[w]
        for i, (r, *gambe) in enumerate(BRACCI[w]):
            for a, b, larga, alta, gradi in gambe:
                t, L = parete(a, b), math.dist(a, b)
                bracci.append(cucite(lama(a, b, larga, alta, gradi, 0, min(1, t + .012))))
                if w == 'A':
                    collari.append(cucite(lama(a, b, larga, alta, gradi, t - .014 / L, t + .012 / L, 3, .005, False)))
                else:  # attacco a forcella sul cambio
                    p, q = verso(a, b, t - .020 / L), verso(a, b, min(1, t + .03))
                    if t == 1:  # gamba corta: un supporto tondo la porta fino al cambio
                        attacchi.append(asta((largo(q[1]) - .030, q[1], q[2] - .006), (q[0] + .006, q[1], q[2]), [(0, .036), (.030, .029), (-.004, .027), (-.0001, .024)], 28))
                    for v in (1, -1):
                        attacchi.append(asta((p[0], p[1], p[2] + v * .0185), (q[0] - .03, q[1], q[2] + v * .0185), [(0, .012), (.002, .014), (.022, .016), (-.0001, .022)], 20))
                    snodi.append(asta((p[0] - .004, p[1], p[2] - .027), (p[0] - .004, p[1], p[2] + .027), [(0, .0060), (-.0001, .0060)], 10))
                ferri.append(asta(r, a, [(.004, .0085), (math.dist(r, a) * .5, .0095), (-.0001, .0100)], 16))  # dallo snodo alla gamba
            # fazzoletto fra le due gambe vicino allo snodo
            (a0, b0, *_), (a1, b1, *_) = gambe
            k = (.17, .15) if w == 'A' else (.11, .09)
            orlo = [r, a0, verso(a0, b0, k[0]), verso(a1, b1, k[1]), a1]
            n = len(orlo)
            bracci.append((np.array([(x, y, z + s * .0045) for s in (1, -1) for x, y, z in orlo]), [tuple(range(n)), tuple(range(n, 2 * n))] + [(j, (j + 1) % n, n + (j + 1) % n, n + j) for j in range(n)]))
            snodi.append(sfera(r, .0145))
            snodi.append(asta((r[0], r[1], r[2] - .027), (r[0], r[1], r[2] + .027), [(0, .0052), (.0008, .0060), (-.0008, .0060), (-.0001, .0052)], 16))
            for s in (1, -1):
                snodi.append(asta((r[0], r[1], r[2] + s * .0225 - .0035), (r[0], r[1], r[2] + s * .0225 + .0035), [(0, .0100), (-.0001, .0100)], 6))
            orecchie.append((r, .019))
        aste_ = []
        for k, (nome, a, b, r) in enumerate(ASTE[w]):
            fine = w == 'P' and nome == 'spinta'  # dietro arriva al bilanciere
            tp = 1. if fine else parete(a, b)
            e, L = verso(a, b, min(1, tp + .012)), math.dist(a, b)
            aste_.append(asta(a, e, [(.040, r * .75), (.052, r), (-.040 if fine else -.001, r), (-.030, r * .6), (-.0001, r * .6)] if fine else [(.040, r * .75), (.050, r), (-.001, r), (-.0001, r * .8)], 24))
            ferri.append(asta(a, e, [(.006, r * .55), (.030, r * .55), (.0305, r * .85), (.0405, r * .85), (.0410, r * .6)], 6))
            snodi.append(sfera(a, .0125))
            snodi.append(asta((a[0], a[1], a[2] - .022), (a[0], a[1], a[2] + .022), [(0, .0045), (.0008, .0052), (-.0008, .0052), (-.0001, .0045)], 16))
            if fine:
                metti('giunto_spinta', [asta(verso(a, b, .62), verso(a, b, .68), [(0, r + .002), (.002, r + .004), (-.002, r + .004), (-.0001, r + .002)], 24)], FERRO)
                snodi.append(sfera(b, .0115))
            elif w == 'A':
                collari.append(asta(verso(a, b, tp - .012 / L), verso(a, b, tp + .012 / L), [(0, r + .002), (.004, r + .006), (-.0001, r + .010)], 20))
            else:
                p, q = verso(a, b, tp - .020 / L), verso(a, b, tp + .02)
                for v in (1, -1):
                    attacchi.append(asta((p[0], p[1], p[2] + v * .0185), (q[0] - .03, q[1], q[2] + v * .0185), [(0, .012), (.002, .014), (.022, .016), (-.0001, .020)], 20))
            if nome != 'spinta' or w == 'P':
                orecchie.append((a, .016))
        metti(w + '_bracci', bracci, CARBONIO, 50)
        if collari:
            metti(w + '_collari', collari, GOMMA)
        metti(w + '_aste', aste_, CARBONIO, 50)
        metti(w + '_ferri', ferri, TITANIO)
        metti(w + '_snodi', snodi, FERRO)
        if w == 'A':  # forcella della spinta sul braccio basso
            a = ASTE[w][0][1]
            for s in (1, -1):
                prisma('sosp_A_forcella_%d' % s, [(a[0] - .018, a[2] - .026), (a[0] + .018, a[2] - .026), (a[0] + .012, a[2] + .008), (a[0], a[2] + .013), (a[0] - .012, a[2] + .008)],
                       lambda p, t, a=a, s=s: (p[0], a[1] + s * (.0135 + .005 * t), p[1]), TITANIO, smusso=.0012)
        # portamozzo fresato: un corpo tondo e un braccio verso ogni snodo, con le orecchie doppie che lo stringono
        giro = [(cy + .064 * math.sin(k * math.pi / 24), cz + .064 * math.cos(k * math.pi / 24)) for k in range(48)]
        prisma('sosp_%s_portamozzo' % w, giro, lambda p, t: (x0 - .006 + (x1 - x0 + .006) * t, *p), TITANIO, smusso=.003)
        for k, (q, lg) in enumerate(orecchie):
            d = np.array([q[1] - cy, q[2] - cz])
            L = np.linalg.norm(d)
            d, e = d / L, np.array([-d[1], d[0]]) / L
            c = np.array([cy, cz])
            con = [c + d * .030 + e * .046, c + d * (.45 * L) + e * .026, c + d * (L + .012) + e * lg, c + d * (L + .020) + e * (lg - .008), c + d * (L + .020) - e * (lg - .008), c + d * (L + .012) - e * lg, c + d * (.45 * L) - e * .026, c + d * .030 - e * .046]
            prisma('sosp_%s_razza_%d' % (w, k), [tuple(p) for p in con], lambda p, t: (x0 + .002 + (x1 - x0 - .004) * t, *p), TITANIO, smusso=.0025)
            for v in (1, -1):
                prisma('sosp_%s_orecchia_%d%d' % (w, k, v), [(q[0] - .010, q[1] - .009), (q[0] - .014, q[1]), (q[0] - .010, q[1] + .009), (x0 + .010, q[1] + lg - .003), (x0 + .010, q[1] - lg + .003)],
                       lambda p, t, q=q, v=v: (p[0], p[1], q[2] + v * (.0150 + .0050 * t)), TITANIO, smusso=.0012)
        metti(w + '_mozzo', [asta((x0 - .034, cy, cz), (x1 + .006, cy, cz), [(0, .030), (.002, .034), (.016, .034), (.018, .046), (-.0001, .046)], 40)]
              + [asta((x0 - .016, cy + .054 * math.sin(k * math.pi / 4 + .3), cz + .054 * math.cos(k * math.pi / 4 + .3)), (x0, cy + .054 * math.sin(k * math.pi / 4 + .3), cz + .054 * math.cos(k * math.pi / 4 + .3)), [(0, .0042), (-.0001, .0048)], 6) for k in range(8)], FERRO, 30)
        # tubo del freno: posato sul braccio alto, poi gira verso la pinza
        (r, *gambe) = BRACCI[w][0]
        a, b, larga, alta, _ = gambe[1]
        t, s = parete(a, b), 1 if w == 'A' else -1
        punti = [np.array(verso(a, b, q)) + [0, 0, alta + .0035] for q in np.linspace(min(1, t + .02), .18, 6)]
        fine = [(x0 - .020, cy + s * .045, r[2] + .004), (x0 - .010, cy + s * .085, cz + .070), (x0 - .002, cy + s * .100, cz + .025)]
        metti(w + '_tubo_freno', [tubo(punti + [np.array(p) for p in fine], .0034, cucite, 10, 64)], TUBO)
    metti('attacchi', attacchi, TITANIO, 30)

    # semiasse: tubo, manicotto a meta', giunti e soffietti
    a, b = (.105, 1.680, .345), (.752, 1.7045, .3855)
    metti('semiasse', [asta(a, b, [(.070, .0200), (-.050, .0200)], 32), asta(verso(a, b, .49), verso(a, b, .585), [(0, .0215), (.003, .0285), (-.003, .0285), (-.0001, .0215)], 36)], TITANIO)
    metti('semiasse_giunti', [asta(a, b, [(0, .062), (.040, .062), (.045, .057), (.047, .048)], 40), asta(a, b, [(-.036, .042), (-.032, .050), (-.0001, .052)], 36)]
          + [asta(tuple(Vector(a) + Vector((.040, .052 * math.cos(k * math.pi / 3), .052 * math.sin(k * math.pi / 3)))), tuple(Vector(a) + Vector((.052, .052 * math.cos(k * math.pi / 3), .052 * math.sin(k * math.pi / 3)))), [(0, .0052), (-.0001, .0048)], 6) for k in range(6)], FERRO)
    onde = [(.046 + .0050 * k, .046 - .0034 * k + (.0035 if k % 2 else 0)) for k in range(7)]
    metti('semiasse_soffietti', [asta(a, b, onde, 36), asta(a, b, [(-d + .012, r - .003) for d, r in onde[::-1]], 36)], GOMMA)

    # motore e cambio fino alla struttura d'urto
    S, ys = [], np.linspace(.98, 2.03, 46)
    for y in ys:
        g, z0, z1 = (float(cardinali(CAMBIO[:, 0], [y])[0] @ CAMBIO[:, k]) for k in (1, 2, 3))
        h = z1 - z0
        S.append([(g * u, y, z) for u, z in ((0, z0), (.86, z0), (.96, z0 + .018), (1, z0 + .055), (1, z0 + h * .55), (.95, z1 - .050), (.80, z1 - .014), (.62, z1), (0, z1 + .004))])
    V, F = cucite(S, chiuse=False)
    oggetto('sosp_cambio', *verso_fuori(V, F + [tuple(range(9)), tuple(range(45 * 9, 46 * 9))]), FUSO, gradi=34)
    for i, y in enumerate((1.345, 1.585, 1.925)):  # flange con le viti
        g, z0, z1 = (float(cardinali(CAMBIO[:, 0], [y])[0] @ CAMBIO[:, k]) for k in (1, 2, 3))
        g += .008
        prisma('sosp_flangia_%d' % i, [(0, z0 + .010), (g - .02, z0 + .010), (g, z0 + .045), (g, z1 - .060), (g * .84, z1 - .004), (g * .6, z1 + .007), (0, z1 + .010)], lambda p, t, y=y: (p[0], y - .007 + .014 * t, p[1]), FUSO, smusso=.002)
        metti('flangia_viti_%d' % i, [asta((g - .008, y - .012, z), (g - .008, y + .012, z), [(0, .0048), (-.0001, .0048)], 6) for z in np.linspace(z0 + .055, z1 - .070, 5)], FERRO)
    nervi = []
    for z in (.300, .340, .395):
        nervi.append(cucite([[(largo(y) - .006, y, z - .003), (largo(y) + .005, y, z - .002), (largo(y) + .005, y, z + .002), (largo(y) - .006, y, z + .003)] for y in np.linspace(1.945, 2.01, 4)]))
    metti('nervature', nervi, FUSO)
    # bilancieri: due piastre col perno, spinta in basso fuori, ammortizzatore in alto
    for v, y in ((0, 1.786), (1, 1.8135)):
        prisma('sosp_bilanciere_%d' % v, [(.120, .470), (.136, .452), (.158, .456), (.236, .506), (.243, .521), (.236, .536), (.214, .575), (.196, .586), (.178, .578), (.150, .520), (.122, .490)],
               lambda p, t, y=y: (p[0], y + .0065 * t, p[1]), TITANIO, smusso=.0015)
    perni = [asta((x, 1.778, z), (x, 1.828, z), [(0, r * .9), (.002, r), (-.002, r), (-.0001, r * .9)], 18) for x, z, r in ((.142, .474, .011), (.226, .521, .0062), (.196, .566, .0062))]
    metti('bilanciere_perni', perni, FERRO)
    metti('bilanciere_base', [asta((.142, 1.830, .474), (.142, 1.770, .474), [(0, .019), (.010, .019), (.011, .014), (-.011, .014), (-.010, .019), (-.0001, .019)], 28), cucite([[(x, y, z) for x, z in ((.060, .400), (.130, .400), (.165, .470), (.140, .497), (.060, .497))] for y in (1.832, 1.850)])], FUSO)
    for s, y in ((1, 1.8035), (-1, 1.742)):  # un ammortizzatore per lato, uno davanti all'altro, in leggera salita
        p, q = (s * .196, y, .566), (-s * .186, y, .594)
        L = math.dist(p, q)
        metti('ammortizzatore_%d' % s, [asta(p, q, [(.030, .012), (.034, .0270), (.040, .0285), (.235, .0285), (.241, .0270), (.243, .0190), (.330, .0190), (.334, .0150), (L - .020, .0150), (L - .016, .010)], 32)], MOLLA, 40, False)
        metti('ammortizzatore_ferri_%d' % s, [asta(p, q, [(.004, .0060), (.032, .0060)], 14), sfera(p, .0110), sfera(q, .0110), asta(p, q, [(.060, .0290), (.0605, .0305), (.070, .0305), (.0705, .0290)], 32), asta(p, q, [(.205, .0290), (.2055, .0305), (.215, .0305), (.2155, .0290)], 32)], FERRO, 40, False)
        metti('ammortizzatore_staffa_%d' % s, [asta((q[0], y - .020, q[2]), (q[0], y + .020, q[2]), [(0, .0060), (-.0001, .0060)], 14)] + [cucite([[(q[0] - s * u, y + v * .016 + h, z) for u, z in ((.014, q[2] + .008), (-.014, q[2] + .008), (-.050, .470), (.020, .470))] for h in (-.003, .003)]) for v in (1, -1)], TITANIO, 40, False)
    # secondo bilanciere per l'ammortizzatore che sta davanti: rinvio a sinistra
    metti('rinvio', [asta((-.196, 1.742, .566), (-.196, 1.800, .566), [(0, .0075), (-.0001, .0075)], 16)], FERRO, 40, False)
    barra = [(.214, 1.838, .500), (.170, 1.842, .508), (.120, 1.868, .512), (.066, 1.893, .512), (0, 1.895, .512), (-.066, 1.893, .512), (-.120, 1.868, .512), (-.170, 1.842, .508), (-.214, 1.838, .500)]
    metti('barra', [tubo(barra, .0085, cucite, 16, 70)], FERRO, 50, False)
    metti('barra_bielle', [asta((.212, 1.838, .500), (.212, 1.822, .440), [(0, .0075), (.010, .0050), (-.010, .0050), (-.0001, .0075)], 12), cucite([[(x, y, z) for x, z in ((.100, .415), (.222, .430), (.222, .448), (.100, .470))] for y in (1.832, 1.846)])], TITANIO)
    # serbatoio dell'olio in coda, col tappo, e tubi
    metti('bombola', [asta((0, 1.965, .415), (0, 1.965, .540), [(0, .034), (.090, .034), (.096, .031), (.097, .038), (.108, .038), (.110, .026), (-.0001, .024)], 32)], MOLLA, 30, False)
    metti('bombola_tubi', [tubo([(0, 1.965, .535), (0, 1.963, .556), (.022, 1.960, .564), (.050, 1.955, .550), (.066, 1.945, .500), (.074, 1.935, .445), (.070, 1.925, .400)], .0042, cucite, 10, 40)], TUBO, 50, False)
    # condotto dell'aria ai freni dietro
    metti('condotto', [tubo([(.538, 1.435, .392), (.545, 1.480, .394), (.572, 1.545, .402), (.612, 1.590, .408), (.650, 1.612, .410)], (.036, .035, .034, .036, .038), cucite, 24, 30)], CARBONIO, 50)
