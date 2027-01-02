# Binotto GT, Toyota TR010: tutto quello che sta intorno alla pelle. Splitter, scocca, fondo ed estrattore, passaruota, presa e pinna,
# specchi, coda, ala. Lo chiama toyota_build.py, che passa le sue funzioni. Metri, muso verso -Y, pezzi costruiti a destra e specchiati.
import math

import numpy as np

# splitter: per ogni x il profilo sotto e quello sopra, dal bordo davanti verso dietro (y, z)
SPLITTER = {
    0: ([(-2.438, .190), (-2.425, .172), (-2.40, .159), (-2.35, .148), (-2.25, .142), (-2.1, .144), (-2.0, .147), (-1.9, .155), (-1.8, .172), (-1.72, .190)],
        [(-2.43, .206), (-2.40, .213), (-2.35, .219), (-2.30, .226), (-2.24, .240), (-2.18, .262), (-2.13, .30), (-2.10, .36)]),
    .30: ([(-2.438, .190), (-2.425, .173), (-2.40, .160), (-2.35, .148), (-2.25, .141), (-2.1, .144), (-2.0, .154), (-1.9, .186), (-1.8, .215), (-1.72, .245)],
          [(-2.43, .205), (-2.40, .210), (-2.35, .217), (-2.30, .235), (-2.25, .263), (-2.19, .30), (-2.14, .345), (-2.09, .395)]),
    .45: ([(-2.438, .190), (-2.425, .174), (-2.40, .161), (-2.35, .148), (-2.25, .141), (-2.1, .144), (-2.0, .155), (-1.9, .201), (-1.8, .249), (-1.72, .290)],
          [(-2.43, .205), (-2.40, .210), (-2.35, .217), (-2.30, .236), (-2.25, .264), (-2.19, .30), (-2.14, .345), (-2.09, .395)]),
    .60: ([(-2.438, .178), (-2.425, .162), (-2.40, .150), (-2.35, .138), (-2.25, .133), (-2.1, .143), (-2.0, .154), (-1.9, .195), (-1.8, .232), (-1.72, .270)],
          [(-2.43, .192), (-2.40, .196), (-2.35, .203), (-2.30, .219), (-2.25, .244), (-2.205, .285), (-2.187, .335), (-2.18, .395)]),
    .68: ([(-2.438, .158), (-2.425, .144), (-2.40, .134), (-2.35, .126), (-2.25, .125), (-2.1, .135), (-2.0, .146), (-1.9, .172), (-1.8, .202), (-1.74, .220)],
          [(-2.43, .173), (-2.40, .177), (-2.35, .182), (-2.30, .194), (-2.25, .215), (-2.20, .250), (-2.175, .285), (-2.14, .320)]),
    .75: ([(-2.438, .144), (-2.425, .132), (-2.40, .122), (-2.35, .116), (-2.25, .117), (-2.1, .128), (-2.0, .138), (-1.9, .150), (-1.8, .172), (-1.75, .185)],
          [(-2.43, .155), (-2.40, .158), (-2.35, .162), (-2.30, .171), (-2.25, .189), (-2.20, .219), (-2.15, .250), (-2.10, .285)]),
    .80: ([(-2.428, .140), (-2.417, .128), (-2.39, .121), (-2.34, .116), (-2.24, .116), (-2.1, .122), (-2.0, .128), (-1.9, .134), (-1.8, .146), (-1.76, .152)],
          [(-2.420, .149), (-2.39, .152), (-2.34, .156), (-2.29, .160), (-2.24, .168), (-2.19, .182), (-2.14, .202), (-2.08, .230)]),
    .85: ([(-2.385, .136), (-2.375, .126), (-2.35, .121), (-2.30, .116), (-2.22, .115), (-2.1, .116), (-2.0, .119), (-1.9, .121), (-1.8, .123), (-1.76, .123)],
          [(-2.377, .146), (-2.35, .150), (-2.30, .152), (-2.25, .152), (-2.20, .153), (-2.15, .156), (-2.10, .160), (-2.05, .165)]),
    .92: ([(-2.205, .128), (-2.195, .119), (-2.17, .116), (-2.13, .115), (-2.08, .116), (-2.03, .116), (-1.98, .116), (-1.9, .118), (-1.8, .118), (-1.755, .118)],
          [(-2.197, .137), (-2.17, .140), (-2.14, .141), (-2.11, .142), (-2.08, .144), (-2.05, .148), (-2.02, .153), (-1.97, .158)]),
    .97: ([(-2.040, .126), (-2.030, .119), (-2.02, .117), (-2.01, .116), (-2.0, .116), (-1.97, .116), (-1.94, .117), (-1.9, .118), (-1.8, .118), (-1.75, .118)],
          [(-2.033, .134), (-2.02, .136), (-2.01, .136), (-2.0, .136), (-1.98, .137), (-1.96, .137), (-1.94, .137), (-1.92, .137)]),
    .996: ([(-1.900, .126), (-1.896, .121), (-1.89, .118), (-1.88, .118), (-1.87, .118), (-1.85, .118), (-1.83, .118), (-1.80, .118), (-1.77, .118), (-1.75, .118)],
           [(-1.897, .131), (-1.89, .134), (-1.88, .135), (-1.87, .135), (-1.86, .135), (-1.85, .135), (-1.84, .135), (-1.83, .135)]),
}
# scocca davanti (y: punti x, z), dal musetto d'urto ai piedi di chi guida
SCOCCA = {
    -2.27: [(0, .352), (.05, .352), (.10, .354), (.15, .359), (.19, .368), (.225, .380), (.25, .392)],
    -2.10: [(0, .295), (.05, .297), (.10, .305), (.14, .325), (.18, .360), (.225, .410), (.255, .450)],
    -1.90: [(0, .275), (.10, .275), (.18, .285), (.225, .310), (.245, .370), (.262, .410), (.285, .440)],
    -1.70: [(0, .255), (.12, .252), (.22, .243), (.268, .256), (.280, .330), (.290, .450), (.325, .545)],
    -1.50: [(0, .220), (.15, .215), (.245, .222), (.272, .270), (.290, .380), (.312, .480), (.350, .550)],
    -1.30: [(0, .190), (.18, .190), (.295, .215), (.333, .270), (.343, .400), (.356, .480), (.388, .540)],
    -1.165: [(0, .175), (.20, .176), (.340, .200), (.374, .270), (.380, .400), (.389, .490), (.395, .545)],
}
# fondo: dove sale l'estrattore (chiglia), quanto sale, dove sta la parete di fuori
CHIGLIA = [(-1.25, .17), (-1.0, .17), (.70, .40), (1.0, .33), (1.3, .27), (1.5, .225), (1.7, .175), (1.9, .125), (2.1, .08), (2.3, .04), (2.45, .02)]
TETTO_E = [(-1.25, .185), (-1.1, .176), (-1.0, .146), (-.85, .108), (-.5, .107), (.70, .115), (.8, .128), (.9, .147), (1.0, .170), (1.1, .193), (1.2, .205), (1.35, .211), (1.5, .213), (1.7, .221), (1.9, .229), (2.1, .277), (2.3, .325), (2.45, .360)]
PARETE = [(.78, .745), (.9, .705), (1.0, .665), (1.1, .625), (1.3, .575), (1.5, .550), (1.7, .538), (1.9, .550), (2.1, .578), (2.3, .620), (2.45, .655)]
ORLO_F = [(-1.25, .58), (-1.18, .60), (-1.10, .68), (-1.05, .80), (-.97, .865), (-.85, .885), (-.6, .872), (-.45, .855), (-.2, .865), (.1, .886), (.6, .888), (.75, .885), (.9, .90), (1.05, .915), (1.20, .925), (1.33, .925)]
SCARICHI = {  # culla degli scarichi dietro alla cabina: ai lati e' a filo della pelle, poi scende
    1.36: [(.262, .645), (.272, .618), (.279, .575), (.29, .553), (.32, .532), (.35, .528), (.38, .531), (.41, .542), (.44, .577), (.455, .612), (.465, .630), (.475, .637)],
    1.46: [(.262, .641), (.272, .622), (.279, .580), (.29, .556), (.32, .537), (.35, .533), (.38, .536), (.41, .547), (.44, .585), (.455, .622), (.465, .633), (.478, .637)],
    1.60: [(.222, .638), (.262, .632), (.277, .605), (.29, .568), (.32, .550), (.35, .546), (.38, .547), (.41, .554), (.44, .579), (.455, .612), (.465, .623), (.490, .631)],
    1.80: [(.200, .628), (.255, .618), (.275, .603), (.29, .583), (.32, .570), (.35, .566), (.38, .566), (.41, .567), (.44, .571), (.455, .579), (.475, .595), (.512, .613)],
    1.93: [(.190, .618), (.250, .610), (.275, .595), (.29, .585), (.32, .577), (.35, .575), (.38, .574), (.41, .573), (.44, .573), (.455, .574), (.475, .578), (.478, .579)],
}


def costruisci(G):
    oggetto, lastra, prisma, ala, cucite, fra, verso_fuori, unisci = (G[k] for k in ('oggetto', 'lastra', 'prisma', 'ala', 'cucite', 'fra', 'verso_fuori', 'unisci'))
    linea, chiuso, tesa, cardinali, quota, spazio, PELLE, Q, BORDO = (G[k] for k in ('linea', 'chiuso', 'tesa', 'cardinali', 'quota', 'spazio', 'PELLE', 'Q', 'BORDO'))
    VERNICE, CARBONIO, materiale = G['VERNICE'], G['CARBONIO'], G['materiale']
    NERO = materiale('toyota_buio', (.004, .004, .005), .9)

    def su(n, P):  # punti del contorno portati sulla pelle
        return spazio(PELLE[n], Q[n], np.atleast_2d(np.asarray(P, float)[:, :2]))

    def scritti(n, dopo, prima=None):  # i punti scritti a mano nel giro di un pezzo, fra due linee in comune
        g = PELLE[n]['giro']
        i = g.index(dopo) + 1
        j = g.index(prima, i) if prima else len(g)
        return [p for p in g[i:j] if not isinstance(p, str)]

    def sfuma(tab, ys):  # tabella {y: punti} sfumata
        K = list(tab)
        return np.einsum('ij,jkl->ikl', cardinali(K, ys), np.array([tab[k] for k in K], float))

    def fitta(P, n=26):  # linea spezzata ridivisa a passo uguale
        P = np.asarray(P, float)
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
        w = np.linspace(0, s[-1], n)
        return np.stack([np.interp(w, s, P[:, k]) for k in range(P.shape[1])], 1)

    def i(tab, y):
        return np.interp(y, [a[0] for a in tab], [a[1] for a in tab])

    # --- splitter, montanti, sotto al muso
    K = list(SPLITTER)
    xs = np.r_[np.linspace(0, .6, 16), np.linspace(.62, .996, 24)]
    T = np.einsum('ij,jkl->ikl', cardinali(K, xs), np.array([SPLITTER[k][0][::-1] + SPLITTER[k][1] for k in K], float))
    V, F = cucite([np.c_[np.full(18, x), t] for x, t in zip(xs, T)], tappi=False)
    F = [f for f in F if not (f[0] % 18 == 17)]  # aperto dietro
    V, F = verso_fuori(V, F)
    oggetto('splitter', V, F, CARBONIO, gradi=50)
    t = np.linspace(0, 2 * math.pi, 20, endpoint=False)
    prisma('montante_splitter', [(-2.235 + .088 * math.cos(a), .146 + .014 * math.sin(a) + .010 * math.cos(a)) for a in t], lambda p, k: (p[1], p[0], .215 + .17 * k), CARBONIO, smusso=0)
    sotto = np.array([(0, .392), (.15, .390), (.30, .385), (.45, .378), (.53, .388), (.60, .395), (.70, .403)])
    lama = spazio(PELLE['faccia'], Q['faccia'], sotto)
    dentro_ = np.array([(0, -2.27, .352), (.15, -2.27, .359), (.25, -2.26, .394), (.45, -2.10, .400), (.53, -2.06, .405), (.60, -2.05, .410), (.70, -2.02, .415)])
    V, F = fra(lama, dentro_, 40, 6, .010)
    oggetto('muso_sotto', V, F, CARBONIO)
    ys = np.linspace(-2.27, -1.165, 40)
    righe = [np.c_[q[:, 0], np.full(20, y), q[:, 1]] for y, q in ((y, fitta(tesa(t_, .01), 20)) for y, t_ in zip(ys, sfuma(SCOCCA, ys)))]
    oggetto('scocca', *verso_fuori(*cucite(righe, chiuse=False)), CARBONIO)
    vb = su('vasca', [(-1.165, .235), (-.80, .235), (-.60, .295), (-.45, .325), (-.25, .345)])
    oggetto('scocca_piede', *fra(vb, vb * (1, 1, 0) + (0, 0, .16), 30, 1), CARBONIO)
    oggetto('scocca_fianco', *fra([(.512, -.26, .56), (.508, .0, .56), (.495, .15, .555), (.468, .36, .55)], [(.512, -.26, .17), (.508, .0, .17), (.495, .15, .17), (.468, .36, .17)], 30, 2), CARBONIO)

    # --- fondo ed estrattore
    ys = np.r_[np.linspace(-1.25, .7, 60), np.linspace(.73, 1.33, 26)]
    righe = []
    for y in ys:
        o_, k, z = i(ORLO_F, y), i(CHIGLIA, y), i(TETTO_E, y)
        w = i(PARETE, y) if y > .78 else None
        q = [(0, .112 if y > -.9 else z), (.172, .112 if y > -.9 else z)]
        if w:
            q += [(k, .115), (k + .05, z), (w - .02, z), (w, .150)]
        else:
            q += [(.30, z - .001), (.42, z + .002), (.52, z + .006), (.60, z + .012)]
        b = [p for p in ((.70, i([(.75, .131), (.9, .138), (1.0, .172), (1.2, .205), (1.35, .211)], y)), (.78, i([(.75, .144), (.9, .152), (1.0, .169), (1.2, .194), (1.35, .198)], y)), (.84, i([(.75, .154), (1.0, .166), (1.2, .182), (1.35, .186)], y))) if p[0] < o_ - .02 and p[0] > q[-1][0] + .01]
        while len(b) < 3:
            b.append(((b[-1][0] if b else q[-1][0]) * .5 + (o_ - .012) * .5, max(z, .15) if y < -1 else .156))
        q += b + [(o_ - .004, .166), (o_, .180), (o_ - .012, .192), (o_ - .06, .186), (o_ - .20, .172), (o_ - .40, .165)]
        rialzo = i([(-1.25, .030), (-1.10, .020), (-.98, .018), (-.88, 0)], y)
        righe.append([(x, y, h + (rialzo if k_ > len(q) - 7 else 0)) for k_, (x, h) in enumerate(q)])
    oggetto('fondo', *verso_fuori(*cucite(righe, chiuse=False)), CARBONIO)
    prisma('pattino', [(-1.25, .165), (1.95, .165), (2.02, .13), (2.03, 0), (2.03, -.13), (2.02, -.165 + .035), (1.95, -.165), (-1.25, -.165)], lambda p, t_: (p[1], p[0], .114 - (.114 - i([(-1.25, .076), (-1.0, .078), (0, .092), (.75, .103), (.9, .107), (1.35, .099), (2.03, .098)], p[0])) * t_), G['OPACO'], smusso=.006, specchia=False)
    ys = np.linspace(1.33, 2.445, 50)
    righe = []
    for y in ys:
        k, z, w = i(CHIGLIA, y), i(TETTO_E, y), i(PARETE, y)
        f = .118 if y < 2.0 else .118 + (y - 2.0) * .012
        r = .03
        zc, xa = min(z, .268), max(k + .065, .124)  # in mezzo scende e passa sotto al blocco d'urto
        alto_, basso_, g = z + .026, zc + .026, min(1, (z - zc) / .03)
        righe.append([(x, y, h) for x, h in ((0, f), (k, f), (k + .03, f + (zc - f) * .8), (k + .06, zc), (xa - .010 * g, zc), (xa + .004, zc + .005 * g), (xa + .011, zc + (z - zc) * .25), (xa + .018, z - .010 * g), (xa + .030, z), ((k + w) / 2, z), (w - r, z), (w - .3 * r, z - .3 * r), (w, z - r), (w, .140),
                                            (w + .008, .140), (w + .008, z - r + .01), (w - .1 * r, z + .010), (w - r, z + .024), ((k + w) / 2, alto_), (xa + .006, alto_), (xa - .003, alto_ - min(.008, (z - zc) / 2)), (xa - .003, basso_ + min(.006, (z - zc) / 3)), (xa - .009, basso_), (0, basso_))])
    oggetto('estrattore', *verso_fuori(*cucite(righe)), CARBONIO, gradi=45)
    ys = np.linspace(.80, 1.36, 20)
    oggetto('estrattore_lama', *cucite([[(i(PARETE, y), y, i(TETTO_E, y)), (i(PARETE, y), y, .130), (i(PARETE, y) + .006, y, .130), (i(PARETE, y) + .006, y, i(TETTO_E, y) + .02)] for y in ys]), CARBONIO)
    for n, x0, x1, a in (('a', .338, .352, 1.70), ('b', .655, .668, 1.95)):  # paratie verticali che scendono dall'estrattore
        ys = np.linspace(a, 2.455, 14)
        lastra('paratia_' + n, [(y, i(TETTO_E, y) + (.01 if n == 'a' else -.02)) for y in ys] + [(2.455, .135), (2.30, .125), (a + .1, .130), (a, .17)], x0, x1, CARBONIO, smusso=.002)
    prisma('mensola_dietro', [tuple(p) for p in chiuso([(2.06, .60, 1), (2.06, .80), (2.16, .87), (2.30, .862), (2.395, .80), (2.425, .70), (2.43, .64, 1)], .03)], lambda p, t_: (p[1], p[0], .165 + (p[0] - 2.06) * .09 + .018 * t_), CARBONIO, smusso=.005)
    # blocco d'urto in coda: scatola vuota, con il gancio di traino a U dentro
    def scatolato(y, k, d, n=5):  # contorno tondo agli angoli, k = larghezza, d = quanto sta dentro
        a, z0, z1, r = .118 * k - d, .298 + d, .436 - d, .016 - d * .6
        return [(x + r * math.cos(t), y, z + r * math.sin(t)) for x, z, q in ((a - r, z1 - r, 0), (r - a, z1 - r, 1), (r - a, z0 + r, 2), (a - r, z0 + r, 3)) for t in (math.pi / 2 * (q + i / n) for i in range(n + 1))]
    oggetto('struttura_urto', *verso_fuori(*cucite([scatolato(2.02, .8, 0), scatolato(2.24, .9, 0), scatolato(2.456, 1, 0), scatolato(2.458, 1, .0015), scatolato(2.458, 1, .0045), scatolato(2.24, .9, .0045), scatolato(2.06, .82, .0045)])), CARBONIO, specchia=False, gradi=40)
    GANCIO = materiale('toyota_gancio', (.42, .42, .43), .35, .9)
    giro_u = [(.064, .417), (.064, .375)] + [(.064 * math.cos(t), .375 + .050 * math.sin(t)) for t in np.linspace(0, -math.pi / 2, 9)[1:]]
    sezioni = []
    for (x, z), (x0, z0), (x1, z1) in zip(giro_u, giro_u[:1] + giro_u[:-1], giro_u[1:] + [(-.02, .325)]):
        q = math.atan2(z1 - z0, x1 - x0)
        sezioni.append([(x - math.sin(q) * .006 * math.cos(a), 2.440 + .006 * math.sin(a), z + math.cos(q) * .006 * math.cos(a)) for a in np.linspace(0, 2 * math.pi, 13)[:-1]])
    oggetto('gancio', *verso_fuori(*cucite(sezioni)), GANCIO)
    for nome, x0, x1, z0, z1, y0 in (('gancio_staffa', .076, .114, .394, .4315, 2.425), ('gancio_perno', .056, .080, .410, .424, 2.433)):
        prisma(nome, [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], lambda p, t_, y0=y0: (p[0], y0 + (.027 if y0 < 2.43 else .014) * t_, p[1]), GANCIO if 'perno' in nome else CARBONIO, smusso=.002)

    # --- passaruota: dall'arco verso l'interno; sotto alle finestre del parafango restano aperti
    arco = [p for p in PELLE['fianco_a']['giro'] if not isinstance(p, str)]
    a0, a1 = arco.index((-1.105, .126, 1)), arco.index((-1.725, .13, 1))
    arco = arco[a0:a1 + 1]
    dietro = [p for p in PELLE['fianco_p']['giro'] if not isinstance(p, str)]
    b0, b1 = dietro.index((2.085, .25, 1)), dietro.index((1.367, .145, 1))
    dietro = dietro[b0:b1 + 1]
    for k, (n, a, x, su_) in enumerate((('fianco_a', [p for p in arco if p[0] >= -1.22], .60, .03), ('fianco_a', [p for p in arco if p[0] <= -1.62], .59, .03),
                                        ('fianco_p', [p for p in dietro if p[0] >= 1.9], .575, .02), ('fianco_p', [p for p in dietro if p[0] <= 1.5], .575, .015))):
        A = su(n, linea(a, .012))
        B = A.copy()
        B[:, 0] = x
        B[:, 1] += (-.010, 0, 0, 0)[k]
        V, F = [], None
        for h in np.linspace(0, 1, 7):
            C = A + (B - A) * h
            C[:, 2] += su_ * 4 * h * (1 - h) * np.clip((A[:, 2] - .45) / .2, 0, 1)
            V.append(C)
        oggetto('passaruota_%d' % k, *cucite([list(c) for c in V], chiuse=False), CARBONIO)
    for n, f in (('muso', 0), ('pancia', 0)):  # bordo delle finestre
        a = su(n, chiuso(PELLE[n]['fori'][f], .012))
        oggetto('finestra_' + n, *fra(np.vstack([a, a[:1]]), np.vstack([a, a[:1]]) - (0, 0, .045), 90, 2), CARBONIO)
    sopra_ = np.array([(.600, y, z) for y, z in ((1.40, .853), (1.50, .854), (1.60, .854), (1.70, .849), (1.80, .837), (1.90, .818), (1.96, .802))])
    oggetto('sfogo_parete', *fra(sopra_, sopra_ * (1, 1, 0) + (0, 0, .690), 30, 2), CARBONIO)  # dentro allo sfogo dietro si vede fibra, non il rosso della pelle

    # mensola rossa sotto al fendinebbia, paretina sotto e piastra dentro al parafango
    fuori_ = tesa([(-2.290, .742), (-2.24, .808), (-2.18, .866), (-2.10, .925), (-2.04, .962), (-1.975, .978)], .02)
    dentro_ = tesa([(-2.205, .742), (-2.17, .775), (-2.13, .815), (-2.08, .862), (-2.02, .900), (-1.975, .915)], .02)
    zm = lambda x: np.interp(x, (.74, .78, .84, .90, .95, .98), (.243, .247, .251, .262, .283, .296))
    f_, d_ = fitta(fuori_, 30), fitta(dentro_, 30)
    sopra = [np.c_[p[:, 1], p[:, 0], zm(p[:, 1])] for p in (f_, d_)]
    oggetto('mensola_faro', *verso_fuori(*cucite([[tuple(sopra[0][k]), tuple(sopra[1][k]), tuple(sopra[1][k] - (0, 0, .007)), tuple(sopra[0][k] - (0, 0, .007))] for k in range(30)])), VERNICE)
    orlo = su('angolo', linea([(.684, .2965), (.74, .2855), (.80, .2735)], .01))
    orlo = np.vstack([orlo, su('fianco_a', linea([(-2.095, .2725), (-2.03, .2845), (-1.978, .2955)], .01))])
    oggetto('mensola_faro_sopra', *fra(orlo, np.vstack([[(.684, -2.21, .262)], sopra[1]]), 40, 2), CARBONIO)
    pp = fitta(tesa([(-2.235, .742), (-2.20, .776), (-2.10, .857), (-2.04, .906), (-1.972, .934)], .02), 24)
    oggetto('paretina_faro', *fra(np.c_[pp[:, 1], pp[:, 0], zm(pp[:, 1]) - .004], np.c_[pp[:, 1] + .004, pp[:, 0], np.full(24, .138)], 24, 3), VERNICE)
    zz = np.array([.27, .30, .35, .40, .45, .50, .55, .595])
    xz = np.array([.567, .567, .559, .554, .549, .543, .545, .530])
    oggetto('canale_fianco', *fra(np.c_[xz + .004, np.full(8, -1.95), zz], np.c_[xz, np.full(8, -1.62), zz], 12, 4), CARBONIO)
    # dietro alle ruote posteriori: chiusura del parafango
    zz = [.245, .30, .35, .45, .50, .55, .60, .66, .72]
    yy = [[2.262, 2.259, 2.255, 2.180, 2.170], [2.345, 2.340, 2.325, 2.225, 2.240], [2.395, 2.392, 2.381, 2.257, 2.290], [2.392, 2.390, 2.365, 2.260, 2.293], [2.385, 2.382, 2.357, 2.255, 2.288],
          [2.372, 2.368, 2.348, 2.245, 2.279], [2.356, 2.352, 2.334, 2.231, 2.265], [2.272, 2.268, 2.270, 2.207, 2.245], [2.250, 2.250, 2.240, 2.190, 2.220]]
    xx = np.array([.665, .72, .78, .84, .892])
    B_ = cardinali(xx, np.linspace(.665, .892, 20))
    oggetto('parafango_dietro', *cucite([np.c_[np.linspace(.665, .892, 20), B_ @ np.array(q), np.full(20, z)] for z, q in zip(zz, yy)], chiuse=False), CARBONIO)

    # --- pancia: labbro davanti e piano sotto, bocca dei radiatori
    lab = su('pancia', linea(scritti('pancia', '-ciglio_pod') and [(-.28, .762, 1)] + scritti('pancia', '-ciglio_pod') + [(-.72, .493, 1)], .012))
    giu = lab.copy()
    giu[:, 2] = np.minimum(lab[:, 2] - .012, .553)
    giu[:, 1] += .035
    oggetto('labbro_pancia', *fra(lab, giu, 50, 5, .010), VERNICE)
    fine = np.c_[np.interp(np.linspace(0, 1, len(giu)), (0, .5, 1), (.50, .49, .47)), np.linspace(.10, giu[-1, 1], len(giu)), np.full(len(giu), .556)]
    oggetto('pancia_sotto', *fra(giu, fine, 50, 3), CARBONIO)
    zz = np.linspace(.235, .55, 14)
    lato_ = su('pod', np.c_[np.full(14, .08), zz]) - (.012, 0, 0)
    oggetto('radiatore', *fra(np.c_[np.full(14, .49), np.full(14, .08), zz], lato_, 14, 2), NERO)
    # sotto alla fiancata: paretina bassa fra il fondo e la pancia, col piano della bocca sopra
    ys = np.linspace(-.46, .60, 50)
    bordo = scritti('pod', 'scalino')
    bordo = su('pod', linea(bordo[:bordo.index((-.235, .256, 1)) + 1], .01))
    bordo = bordo[np.argsort(bordo[:, 1])]
    x28 = np.interp(ys, (-.46, -.42, -.36, -.30, -.26, -.235), (.590, .608, .635, .662, .680, .690))
    dietro_ = ys > -.235
    xa, za = np.where(dietro_, np.interp(ys, bordo[:, 1], bordo[:, 0]), x28), np.where(dietro_, np.interp(ys, bordo[:, 1], bordo[:, 2]), .285)
    alto = np.c_[xa - .003, ys, za + .006]
    oggetto('bocca_parete', *fra(alto, np.c_[np.interp(ys, (-.46, -.42, -.36, -.26, -.2, -.1, 0, .2, .6), (.575, .590, .614, .652, .674, .707, .735, .765, .80)), ys, np.full(50, .165)], 50, 3), CARBONIO)
    m_ = ys < .08
    oggetto('bocca_piano', *fra(alto[m_], np.c_[np.full(m_.sum(), .495), ys[m_], np.interp(ys[m_], (-.46, -.40, -.30), (.290, .316, .322))], 26, 4), CARBONIO)
    foro = chiuso(PELLE['pancia']['fori'][1], .012)
    A = su('pancia', foro)
    B = np.c_[A[:, 0] * .9 + .08, np.full(len(A), .95), .634 + .113 * (foro[:, 0] - .505) / .211]
    C = A * .85 + B * .15 + np.c_[0 * foro[:, 0], 0 * foro[:, 0], np.interp(foro[:, 0], (.505, .60, .70), (.010, .004, -.004))]
    oggetto('presa_fianco', *cucite([list(v) for v in (A, C, A * .5 + B * .5, B)], tappi=False), CARBONIO)
    oggetto('presa_fianco_fondo', B, [tuple(range(len(B)))], NERO)

    # --- alette fra parafango e cabina
    ala('aletta_grande', [(.385, (-.935, .582), (-.72, .606), .002, .040), (.46, (-.965, .580), (-.755, .603), .002, .050), (.50, (-.975, .576), (-.728, .594), .002, .050), (.60, (-1.012, .582), (-.772, .583), .002, .048),
                          (.66, (-1.005, .580), (-.778, .570), .002, .046), (.72, (-.960, .575), (-.790, .562), .002, .040)], CARBONIO)
    ala('aletta_piccola', [(.56, (-1.155, .562), (-1.082, .570), .003, .028), (.60, (-1.172, .588), (-1.078, .568), .003, .034), (.66, (-1.150, .600), (-1.050, .575), .003, .034), (.72, (-1.120, .600), (-1.045, .565), .003, .030)], CARBONIO)

    # --- torretta: bocca della presa, telecamera, pinna, pinnette
    giro = [(0, 1.1795), (.05, 1.178), (.10, 1.1725), (.13, 1.166), (.148, 1.158), (.160, 1.143), (.163, 1.120), (.160, 1.098), (.150, 1.084), (.130, 1.075), (.10, 1.069), (.05, 1.063), (0, 1.061)]

    def anello(y, dentro_, giu_=0, k=1.0):  # bocca: il bordo sopra e' quello della torretta, sotto il labbro
        P = np.array(giro)
        c = np.array([.0, 1.118])
        d = P - c
        L = np.linalg.norm(d, axis=1)[:, None]
        q = c + d * (1 - dentro_ / L) * k
        return np.c_[q[:, 0], np.full(len(q), y) + .012 * (P[:, 0] / .16) ** 4, q[:, 1] - giu_]
    oggetto('presa_tetto', *cucite([list(v) for v in (anello(.1285, 0), anello(.1245, .004), anello(.1245, .009), anello(.130, .013), anello(.22, .015, .008), anello(.42, .02, .05, .9), anello(.55, .02, .10, .7))], chiuse=False), G['OPACO'])
    oggetto('presa_tetto_fondo', anello(.55, .02, .10, .7), [tuple(range(13))], NERO)
    sotto_ = anello(.1285, 0)[4:]  # fianco e pancia della bocca: staccata dal tetto, l'aria ci passa sotto
    dopo = sotto_ + np.array([0, .13, 0]) + np.c_[0 * sotto_[:, 0], 0 * sotto_[:, 0], np.where(sotto_[:, 2] < 1.10, -.016, -.016 * .4)]
    V, F = fra(sotto_, dopo, 24, 5)
    oggetto('presa_tetto_pancia', *verso_fuori(V, F), VERNICE)
    oggetto('presa_tetto_buio', [(0, .25, 1.042), (.13, .25, 1.056), (.162, .25, 1.075), (.163, .25, 1.03), (0, .25, .99)], [(0, 1, 2, 3, 4)], NERO)
    sec = []
    for y, l, z0, z1 in ((.215, .010, 1.200, 1.222), (.225, .026, 1.192, 1.238), (.25, .040, 1.186, 1.252), (.29, .045, 1.184, 1.256), (.34, .040, 1.184, 1.245), (.39, .026, 1.184, 1.228), (.43, .010, 1.188, 1.208)):
        m, h = (z0 + z1) / 2, (z1 - z0) / 2
        sec.append([(l * math.cos(a), y, m + h * math.sin(a)) for a in t])
    oggetto('telecamera', *verso_fuori(*cucite(sec)), VERNICE, specchia=False)
    lastra('telecamera_gamba', [(.26, 1.13), (.255, 1.20), (.40, 1.20), (.43, 1.10)], -.011, .011, VERNICE, specchia=False, smusso=.004)
    lastra('telecamera_antenna', [(.265, 1.24), (.275, 1.284), (.30, 1.286), (.325, 1.238)], .020, .031, VERNICE, smusso=.002)
    ys = np.linspace(1.90, .46, 24)
    base = quota(PELLE['tetto'], Q['tetto'], np.c_[ys, 0 * ys]) - .03
    lastra('pinna', [tuple(p) for p in tesa([(.46, 1.118), (.55, 1.130), (.66, 1.160), (.74, 1.182), (.82, 1.192), (1.0, 1.194), (1.4, 1.1975), (2.0, 1.2025)], .03)]
           + [(2.017, 1.199), (2.012, 1.18), (1.986, 1.10), (1.956, 1.0), (1.931, .90), (1.915, .80), (1.905, .70)] + [(y, z) for y, z in zip(ys, base)], -.006, .006, VERNICE, specchia=False, smusso=.002)
    prof = [(-.478, 1.045), (-.47, 1.062), (-.45, 1.085), (-.42, 1.103), (-.38, 1.114), (-.30, 1.120), (-.10, 1.1255), (0, 1.1245), (.10, 1.118), (.19, 1.111), (.222, 1.104), (.223, 1.045)]
    lato = [np.array([(.224 + .012 * ((y + .1) / .32) ** 2 * (y > -.1) + d * 6e-3, y, z) for y, z in prof]) for d in (0, 1)]
    piede_ = np.array([(.0, 0, -.006)])
    oggetto('pinnetta', *verso_fuori(*cucite([list(lato[0] + piede_ * 0), list(lato[1])])), VERNICE)

    # --- specchi
    SP = []
    for x, d, r, z0, z1 in ((.836, -.665, -.618, .816, .836), (.845, -.690, -.612, .806, .846), (.86, -.722, -.604, .795, .857), (.88, -.763, -.596, .786, .866), (.90, -.784, -.587, .779, .871), (.92, -.789, -.577, .775, .875),
                            (.94, -.780, -.566, .775, .874), (.96, -.757, -.556, .781, .869), (.98, -.710, -.547, .792, .858), (.99, -.672, -.543, .801, .849), (.997, -.630, -.541, .814, .837)):
        a_ = np.linspace(0, math.pi / 2, 9)
        m, h, lu = (z0 + z1) / 2, (z1 - z0) / 2, r - d
        s = [(r - lu * math.sin(a), m + h * (.93 + .07 * math.cos(a)) * math.cos(a) ** .62) for a in a_]
        SP.append([(x, y, z) for y, z in s + [(y, 2 * m - z) for y, z in s[:-1][::-1]]])
    K = [q[0][0] for q in SP]  # sezioni piu' fitte, guscio tondo
    X = np.r_[np.linspace(K[0], K[2], 7), np.linspace(K[2], K[8], 16)[1:-1], np.linspace(K[8], K[-1], 7)]
    SP = [[tuple(p) for p in q] for q in np.einsum('ij,jkl->ikl', cardinali(K, X), np.array(SP))]
    oggetto('specchio', *verso_fuori(*cucite(SP)), VERNICE, gradi=40)
    G['SPECCHI'] = SP
    prisma('specchio_gamba', [(-.755, .939), (-.735, .933), (-.69, .932), (-.645, .936), (-.625, .939), (-.645, .942), (-.69, .946), (-.735, .945)], lambda p, t_: (p[1], p[0] + .015 * t_, .690 + .11 * t_), CARBONIO, smusso=0)

    # --- coda: culla degli scarichi, barra, cornice delle luci
    ys = np.linspace(1.36, 1.93, 26)
    T = sfuma(SCARICHI, ys)
    righe = [np.c_[q[:, 0], np.full(36, y), q[:, 1]] for y, q in ((y, fitta(t_, 36)) for y, t_ in zip(ys, T))]
    oggetto('culla_scarichi', *cucite([list(r) for r in righe], chiuse=False), CARBONIO)
    oggetto('culla_fondo', *fra([(.265, 1.362, .65), (.47, 1.362, .63)], [(.265, 1.362, .52), (.47, 1.362, .52)], 4, 1), NERO)
    for n, a, prima, e, ultimo in (('tetto', (1.437, .278), [], 0, (1.915, .195)), ('valle', (1.437, .442), [], -1, (1.915, .475))):  # dai bordi della pelle giu' alla culla
        alto = su(n, fitta(np.array([a] + [p[:2] for p in scritti(n, 'piede_d', '-coda_t')] + [ultimo]), 40))
        basso = np.array([[np.interp(p[1], ys, [r[e][0] for r in righe]), p[1], np.interp(p[1], ys, [r[e][2] for r in righe])] for p in alto])
        oggetto('culla_' + n, *fra(alto, basso, 40, 2), CARBONIO)
    oggetto('toppa_canale', *fra([(.53, -1.74, .676), (.53, -1.74, .575)], [(.547, -1.74, .675), (.535, -1.72, .62), (.524, -1.70, .588)], 6, 2), VERNICE)
    gola = G['LEGA'][0][0].reshape(7, -1, 3)[:, -1]  # fine della gobba: paretina fino al bordo della cabina
    oggetto('toppa_cabina', *fra(gola, [(.352, -1.1635, .666), (.3655, -1.1635, .6518), (.3755, -1.1635, .639), (.3826, -1.1635, .626), (.3916, -1.1635, .600), (.3912, -1.1635, .5878), (.3905, -1.1635, .5635), (.3905, -1.1635, .545)], 24, 2), VERNICE)
    ACCIAIO = materiale('toyota_scarico', (.33, .31, .29), .28, .95)
    tubo = []
    for r_, yy in ((.037, (1.37, 1.455)), (.034, (1.455, 1.37))):
        for y in yy:
            tubo.append([(.368 + r_ * 1.25 * math.cos(a), y, .596 + r_ * math.sin(a)) for a in t])
    oggetto('scarico', *verso_fuori(*cucite(tubo, tappi=False)), ACCIAIO)
    lastra('coda_barra', [(2.30, .556), (2.36, .581), (2.405, .604), (2.418, .605), (2.426, .596), (2.428, .535), (2.415, .525), (2.395, .530), (2.37, .550)], -.60, .60, VERNICE, specchia=False, smusso=.003)
    giro = chiuso([(.590, .560), (.600, .630), (.625, .680), (.665, .700), (.80, .703), (.842, .690), (.866, .650), (.870, .600), (.860, .553), (.835, .530), (.80, .526), (.68, .530), (.615, .537)], .012)
    gira = np.roll(giro, -1, 0) - np.roll(giro, 1, 0)
    fuori = np.c_[-gira[:, 1], gira[:, 0]] / np.linalg.norm(gira, axis=1)[:, None]
    if ((giro - giro.mean(0)) * fuori).sum() < 0:
        fuori = -fuori
    yy = np.interp(giro[:, 0], (.55, .62, .70, .80, .87), (2.424, 2.415, 2.397, 2.362, 2.322))
    sec = [np.c_[(giro + fuori * d)[:, 0], yy - a, (giro + fuori * d)[:, 1]] for d, a in ((-.014, .07), (-.014, .003), (-.011, 0), (.005, 0), (.008, .004), (.008, .07))]
    oggetto('cornice_luci', *cucite([list(s) for s in sec], tappi=False), VERNICE)
    ROSSO = materiale('toyota_luce_rossa', (.85, .012, .010), .25, 0, .5, acceso=.7)  # luce dietro: un filo rosso lungo la barra, che gira attorno alla cornice
    g2 = np.vstack([giro, giro[:1]])
    f2, y2 = np.vstack([fuori, fuori[:1]]), np.r_[yy, yy[:1]]
    sec2 = [[(p[0] + f[0] * d, y + .0012, p[1] + f[1] * d) for p, f, y in zip(g2, f2, y2)] for d in (-.0095, -.0005)]
    oggetto('luce_anello', *verso_fuori(*cucite([list(t_) for t_ in zip(*sec2)], chiuse=False)), ROSSO)
    oggetto('luce_barra', [(0, 2.4275, .5845), (.585, 2.4275, .5845), (.585, 2.4272, .5935), (0, 2.4272, .5935)], [(0, 1, 2, 3)], ROSSO)
    for n, x, z0, z1 in (('dentro', .909, .872, 1.132), ('fuori', .997, 1.006, 1.084)):  # luci di freno e pioggia sul bordo delle paratie dell'ala
        oggetto('luce_ala_' + n, [(x - .0028, 2.4580, z0), (x + .0028, 2.4580, z0), (x + .0028, 2.4580, z1), (x - .0028, 2.4580, z1)], [(0, 1, 2, 3)], ROSSO)
    oggetto('cornice_fondo', sec[0], [tuple(range(len(giro)))], NERO)

    # --- ala: profilo, flap, paratie, colli di cigno. L'ala sale ai lati
    SALE = [(0, 0), (.30, 0), (.40, .004), (.50, .022), (.60, .049), (.70, .069), (.80, .080), (.905, .085)]
    xs = np.linspace(0, .905, 46)
    ala('ala', [(x, (2.203, .968 + z), (2.387, .960 + z), .010, .027) for x, z in SALE], CARBONIO, xs)
    ala('flap', [(x, (2.371, .972 + z), (2.457, 1.018 + z * 1.06), .009, .012) for x, z in SALE], CARBONIO, xs)
    ala('ala_fuori', [(.905, (2.203, 1.023), (2.387, 1.015), .010, .027), (.998, (2.203, 1.023), (2.387, 1.015), .010, .027)], CARBONIO)
    ala('flap_fuori', [(.905, (2.371, 1.030), (2.457, 1.078), .009, .012), (.998, (2.371, 1.030), (2.457, 1.078), .009, .012)], CARBONIO)
    lastra('ala_piastrina', [(2.30, .986), (2.345, 1.022), (2.40, 1.052), (2.455, 1.056), (2.458, 1.035), (2.41, .990), (2.34, .972)], .451, .459, CARBONIO, smusso=.002)
    lastra('ala_piastrina_centro', [(2.30, .970), (2.345, 1.006), (2.40, 1.036), (2.455, 1.040), (2.458, 1.019), (2.41, .974), (2.34, .956)], -.004, .004, CARBONIO, smusso=.002, specchia=False)
    lastra('ala_paratia', [(2.120, 1.149), (2.456, 1.149), (2.457, .845), (2.118, .845)], .904, .914, CARBONIO, smusso=.002)
    o = oggetto('ala_paratia_piede', *fra([(.909, 2.110, .848), (.909, 2.30, .848), (.909, 2.456, .848)], [(.876, 2.045, .792), (.85, 2.17, .755), (.809, 2.315, .712)], 24, 4), CARBONIO)
    m = o.modifiers.new('spessore', 'SOLIDIFY')
    m.thickness, m.offset = .009, 0
    lastra('ala_paratia_fuori', [(2.190, 1.092), (2.457, 1.092), (2.457, 1.0), (2.41, .972), (2.35, .955), (2.29, .952), (2.235, .960), (2.190, .976)], .994, 1.0, CARBONIO, smusso=.002)
    lastra('montante_ala', [tuple(p) for p in chiuso([(1.942, .59, 1), (1.944, .68), (1.960, .777), (2.0, .893), (2.06, 1.012), (2.12, 1.077), (2.16, 1.094), (2.20, 1.098), (2.25, 1.087), (2.30, 1.046), (2.322, 1.0), (2.325, .966, 1), (2.27, .962), (2.22, .964, 1),
                                                       (2.205, 1.010), (2.185, 1.018), (2.165, .97), (2.148, .88), (2.134, .77), (2.124, .67), (2.122, .58, 1)], .02)], .136, .163, CARBONIO, smusso=.011)
