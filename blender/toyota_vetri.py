# Binotto GT, Toyota TR010: parabrezza, finestrini, fari, fendinebbia, tergicristallo e vetro degli specchi. Lo usa toyota_build.py:
# prepara() dice dove tagliare la pelle prima di costruirla, costruisci() fa i pezzi dopo. Contorni in metri, dalle misure e dalle foto ufficiali.
import math

import numpy as np
from toyota_geo import chiuso, dentro, linea, quota, tesa

# --- PARABREZZA: sul tetto (y, x), sulla fiancata della cabina (y, z). I punti oltre la cucitura servono solo a passarla
PARA_ALTO = [(-1.251, -.03, 1), (-1.251, 0), (-1.249, .04), (-1.236, .09), (-1.213, .145), (-1.182, .198), (-1.152, .240), (-1.143, .264), (-1.136, .290, 1), (-1.069, .334), (-1.0, .369), (-.95, .46, 1),
             (-.50, .46, 1), (-.523, .395), (-.540, .360), (-.580, .340), (-.624, .319), (-.672, .277), (-.711, .226), (-.738, .165), (-.753, .10), (-.763, .03), (-.764, 0), (-.764, -.03, 1)]
PARA_LATO = [(-1.14, .712, 1), (-.95, .711), (-.72, .711), (-.675, .717), (-.640, .734), (-.608, .759), (-.581, .790), (-.557, .828), (-.541, .873), (-.531, .930), (-.526, .985), (-.525, 1.15, 1), (-1.14, 1.15, 1)]
# --- FINESTRINO
FIN_LATO = [(.184, .776), (.179, .735), (.165, .695), (.140, .663), (.106, .648), (.02, .643), (-.15, .640), (-.27, .639), (-.305, .645), (-.335, .672), (-.392, .732), (-.418, .748), (-.427, .772), (-.424, .808), (-.408, .852),
            (-.380, .897), (-.350, .935), (-.318, .968), (-.270, .997), (-.180, 1.013), (-.08, 1.014), (.016, 1.009), (.10, .998), (.142, .986), (.164, .965), (.179, .925), (.184, .85)]
FIN_ALTO = [(-.300, .45, 1), (-.283, .408), (-.255, .396), (-.220, .390), (-.10, .389), (.02, .390), (.10, .392), (.135, .395), (.160, .410), (.172, .45, 1)]
# --- CORNICE NERA attorno a tutti e due
NERO_ALTO = [(-1.300, -.03, 1), (-1.300, 0), (-1.297, .05), (-1.283, .105), (-1.256, .165), (-1.222, .220), (-1.190, .262), (-1.168, .300), (-1.160, .46, 1), (.196, .46, 1), (.196, .404, 1), (.05, .404), (-.20, .404), (-.40, .402),
             (-.475, .385), (-.522, .350), (-.575, .318), (-.630, .285), (-.676, .237), (-.707, .175), (-.724, .10), (-.734, .03), (-.735, 0), (-.735, -.03, 1)]
NERO_LATO = [(-1.16, .675, 1), (-1.0, .672), (-.80, .670), (-.70, .668), (-.62, .658), (-.54, .640), (-.46, .622), (-.38, .610), (-.27, .604), (-.10, .605), (.05, .608), (.115, .614), (.160, .634), (.190, .670), (.205, .715), (.211, .78),
             (.211, .88), (.205, .950), (.196, .985, 1), (.196, 1.15, 1), (-1.16, 1.15, 1)]
PRESA_TETTO = [(-.722, -.03, 1), (-.722, .05), (-.718, .078), (-.707, .086), (-.694, .078), (-.690, .05), (-.690, -.03, 1)]
GRIGLIA = [(.732, .482), (.738, .477), (.866, .477), (.872, .482), (.872, .521), (.866, .526), (.738, .526), (.732, .521)]
# --- FARO lungo: bordo sopra sul muso (y, x), bordo sotto sulla faccia (x, z), poi sul fianco (y, z)
FARO_SU = [(-2.326, .492), (-2.303, .514), (-2.245, .601), (-2.176, .704), (-2.118, .776), (-2.054, .842), (-1.998, .886), (-1.944, .919), (-1.90, .940), (-1.858, .955), (-1.829, .965), (-1.811, .976), (-1.806, .990)]
FARO_GIU = [(.489, .495), (.497, .462), (.512, .428), (.535, .420), (.60, .425), (.68, .434), (.76, .445), (.83, .459), (.895, .482)]
FARO_LATO = [(-2.12, .462), (-2.064, .484), (-1.994, .523), (-1.924, .568), (-1.868, .612), (-1.826, .647), (-1.811, .662), (-1.808, .674), (-1.812, .690)]
NEBBIA = [(.669, .381), (.661, .360), (.662, .331), (.690, .309), (.712, .299), (.78, .289), (.886, .285), (.97, .285, 1), (.97, .400, 1), (.886, .400), (.81, .399), (.74, .394), (.69, .388)]
NEBBIA_LATO = [(-2.16, .283, 1), (-2.10, .286), (-2.055, .300), (-2.022, .318), (-2.011, .337), (-2.026, .358), (-2.052, .384), (-2.078, .399), (-2.10, .401), (-2.16, .401, 1)]
# scanalatura dietro alla porta: y davanti e dietro, quanto e' profonda davanti
SCAVO = (.222, .300, .050)


def scosta(c, d):  # linea spostata di lato
    t = np.gradient(c, axis=0)
    return c + np.c_[-t[:, 1], t[:, 0]] / np.linalg.norm(t, axis=1)[:, None] * d


def stringi(c, d):  # contorno chiuso piu' piccolo di d
    t = np.roll(c, -1, 0) - np.roll(c, 1, 0)
    n = np.c_[-t[:, 1], t[:, 0]] / np.maximum(np.linalg.norm(t, axis=1), 1e-9)[:, None]
    q = c + n * d
    area = lambda p: abs(np.dot(p[:, 0], np.roll(p[:, 1], 1)) - np.dot(p[:, 1], np.roll(p[:, 0], 1)))  # noqa: E731
    return q if area(q) < area(c) else c - n * d


def faro(d=0):  # contorni del faro sui tre pezzi, chiusi oltre la cucitura; d = quanto stanno dentro
    su = scosta(linea(FARO_SU, .010), -d)
    giu, lato = scosta(linea(FARO_GIU, .010), d), scosta(linea(FARO_LATO, .010), d)
    if d:
        su, lato = su[su[:, 0] < -1.818 - d * .6], lato[lato[:, 0] < -1.816 - d * .6]
        giu = giu[giu[:, 0] > .500 + d]
        su = su[su[:, 1] > .500 + d]
    return (np.vstack([su, [(su[-1, 0], 1.05), (-2.48, 1.05), (-2.48, su[0, 1])]]),
            np.vstack([giu, [(.95, giu[-1, 1]), (.95, .80), (giu[0, 0], .80)]]),
            np.vstack([lato, [(lato[-1, 0], .90), (-2.25, .90), (-2.25, lato[0, 1])]]))


def prepara(M):
    Z = {n: [] for n in ('tetto', 'cab', 'muso', 'faccia', 'fianco_a', 'angolo', 'valle', 'pancia')}
    Z['tetto'] += [('vetro_bordo', chiuso(NERO_ALTO, .012)), ('vetro', chiuso(PARA_ALTO, .012)), ('vetro', chiuso(FIN_ALTO, .012)), ('fuga', chiuso(PRESA_TETTO, .008)),
                   ('buco', np.array([(SCAVO[0], .255), (SCAVO[1], .255), (SCAVO[1], .46), (SCAVO[0], .46)]))]
    Z['cab'] += [('vetro_bordo', chiuso(NERO_LATO, .012)), ('vetro', chiuso(PARA_LATO, .012)), ('vetro', chiuso(FIN_LATO, .012)),
                 ('buco', np.array([(SCAVO[0], .915), (SCAVO[1], .915), (SCAVO[1], 1.15), (SCAVO[0], 1.15)]))]
    for n in ('valle', 'pancia'):
        Z[n].append(('griglia', chiuso(GRIGLIA, .010)))
    for nome, d in (('faro_bordo', 0), ('faro_vetro', .009)):
        for n, c in zip(('muso', 'faccia', 'fianco_a'), faro(d)):
            Z[n].append((nome, c))
    for n, c in (('angolo', NEBBIA), ('fianco_a', NEBBIA_LATO)):
        c = chiuso(c, .008)
        Z[n] += [('faro_bordo', c), ('faro_vetro', stringi(c, .008))]
    return {n: [c for _, c in z] for n, z in Z.items()}, Z


def costruisci(M):
    oggetto, cucite, fra, lastra, prisma, materiale = (M[k] for k in ('oggetto', 'cucite', 'fra', 'lastra', 'prisma', 'materiale'))
    CARBONIO, PELLI, PELLE, Q, unisci, verso_fuori = (M[k] for k in ('CARBONIO', 'PELLI', 'PELLE', 'Q', 'unisci', 'verso_fuori'))
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    CROMO = materiale('toyota_cromo', (.55, .55, .56), .18, 1)
    LAMPADA = materiale('toyota_lampada', (1, .97, .92), .2, 0, 0, acceso=1.2)
    NERO = materiale('toyota_nero', (.006, .006, .007), .5)
    GOMMA = materiale('toyota_gomma_vetri', (.008, .008, .008), .75)
    SCURO = materiale('toyota_faro_scuro', (.055, .057, .062), .32, .6)
    # --- cabina vista da dentro: rivestimento nero sotto alla pelle, poi la vasca dove andranno gli interni
    dentro_ = []
    for n in ('tetto', 'cab'):
        C, F, N = PELLI[n]
        E = M['ETICHETTE'][n]
        tieni = [i for i, f in enumerate(F) if not str(E[i]).startswith('vetro') and E[i] != 'buco' and -1.30 < C[f][:, 1].min() and C[f][:, 1].max() < .245]
        dentro_.append((C - N * .010, [tuple(int(k) for k in F[i])[::-1] for i in tieni]))
        conta = {}  # al bordo dei vetri il rivestimento torna fino alla pelle, cosi' non si vede la vernice di taglio
        for i in tieni:
            f = [int(k) for k in F[i]]
            for p, q in zip(f, f[1:] + f[:1]):
                conta.setdefault((min(p, q), max(p, q)), []).append((p, q))
        lati = [c[0] for c in conta.values() if len(c) == 1]
        n = len(C)
        dentro_.append((np.vstack([C - N * .010, C - N * .0007]), [(p, q, q + n, p + n) for p, q in lati]))
    for C, F, N in M['LEGA'][:2]:  # anche i raccordi, verso il canale del tetto e al piede della cabina
        dentro_.append((C - N * .010, [tuple(f)[::-1] for f in F if -1.30 < C[list(f)][:, 1].min() and C[list(f)][:, 1].max() < .245]))
    oggetto('cielo', *unisci(dentro_), NERO)
    # y, mezza larghezza in basso, pavimento: davanti al vetro solo lo spazio del ripiano, poi i piedi, poi il fondo
    K = np.array([(-1.30, .27, .62), (-1.172, .27, .62), (-1.165, .335, .250), (-1.0, .375, .250), (-.95, .385, .246), (-.83, .405, .128), (-.70, .430, .128), (-.50, .452, .128), (-.30, .457, .128), (.0, .457, .128), (.215, .452, .128)])
    righe = []
    for y in np.union1d(np.linspace(-1.30, .215, 32), [-1.172, -1.165, -1.158, -.95, -.83]):
        largo, basso = np.interp(y, K[:, 0], K[:, 1]), np.interp(y, K[:, 0], K[:, 2])
        if y > -1.168:
            x1, z1 = float(quota(PELLE['cab'], Q['cab'], np.array([[y, .625]]))[0]) - .012, .625
        else:
            x1, z1 = .300, float(quota(PELLE['tetto'], Q['tetto'], np.array([[y, .300]]))[0]) - .014
        righe.append([(0, y, basso), (largo * .5, y, basso), (largo - .02, y, basso), (largo, y, basso + .02), (x1, y, z1)])
    oggetto('vasca', *cucite(righe, chiuse=False), NERO)
    for nome, y, r in (('davanti', -1.30, righe[0]), ('dietro', .215, righe[-1])):
        xs = np.linspace(r[-1][0], 0, 12)
        zt = quota(PELLE['tetto'], Q['tetto'], np.c_[np.full(12, y), np.minimum(xs, .395)]) - .012
        oggetto('paratia_abitacolo_' + nome, r + [(x, y, z if x < .40 else z1 * .5 + z * .5) for x, z in zip(xs[1:], zt[1:])], [tuple(range(len(r) + 11))], NERO)
    # --- scanalatura dietro alla porta
    a, b, prof = SCAVO
    ys = np.linspace(a, b, 9)
    sp = lambda y: float(np.interp(y, M['BORDO']['tetto', 'spalla'][:, 1], M['BORDO']['tetto', 'spalla'][:, 0]))  # noqa: E731
    righe = []
    for y in ys:
        xs = np.linspace(.255, sp(y), 14)
        p = np.c_[xs, np.full(14, y), quota(PELLE['tetto'], Q['tetto'], np.c_[np.full(14, y), xs])]
        zs = np.linspace(p[-1, 2], .915, 10)[1:]
        q = np.c_[quota(PELLE['cab'], Q['cab'], np.c_[np.full(9, y), zs]), np.full(9, y), zs]
        p = np.vstack([p, q])
        t = np.gradient(p, axis=0)
        n = np.c_[-t[:, 2], 0 * t[:, 0], t[:, 0]]
        n = n / np.linalg.norm(n, axis=1)[:, None]
        n *= np.sign(n[:1, 2:])
        giu = prof * ((b - y) / (b - a)) ** 1.2 * np.minimum(1, np.minimum(np.arange(23), np.arange(23)[::-1]) / 3)
        righe.append((p, p - n * giu[:, None]))
    oggetto('scavo', *cucite([list(r[1]) for r in righe], chiuse=False), NERO)
    oggetto('scavo_bordo', *fra(righe[0][0], righe[0][1], 40, 3), NERO)
    # --- sportellini scuri a filo
    c = chiuso([(-1.157, .832, 1), (-1.157, .890, 1), (-1.028, .892, 1), (-1.028, .832, 1)], .01)
    z = quota(PELLE['muso'], Q['muso'], c) - .002
    oggetto('sportellino', np.c_[c[:, 1], c[:, 0], z], [tuple(range(len(c)))], CARBONIO)
    # --- FARI: dove sta la pelle vista da davanti
    V, F, k = [], [], 0
    for n in ('muso', 'faccia', 'fianco_a', 'angolo'):
        C, f, _ = PELLI[n]
        V += [Vector(p) for p in C]
        F += [tuple(int(i) + k for i in t) for t in f]
        k += len(C)
    albero = BVHTree.FromPolygons(V, F)

    def pelle(x, z):  # y della pelle guardando da davanti
        h = albero.ray_cast(Vector((x, -3.5, z)), Vector((0, 1, 0)))
        return h[0].y if h[0] is not None and h[0].y < -1.72 else np.nan

    def riga(xs, zs, giu):  # linea sul faro, rientrata di giu
        y = np.array([pelle(x, z) for x, z in zip(xs, zs)])
        ok = np.isfinite(y)
        y = np.interp(xs, xs[ok], y[ok])
        return np.c_[xs, y + giu, zs]
    alto = lambda x: np.interp(x, (.50, .55, .60, .70, .78, .845, .90, .94, .966, .978), (.508, .524, .541, .576, .601, .625, .645, .660, .672, .678))  # noqa: E731
    basso = lambda x: np.interp(x, (.50, .515, .535, .60, .68, .76, .83, .88, .92, .95, .966, .978), (.470, .426, .420, .425, .434, .445, .459, .476, .506, .552, .604, .660))  # noqa: E731
    xs = np.linspace(.502, .972, 60)
    sopra, sotto = alto(xs) - .003, basso(xs) + .003
    file = [riga(xs, sotto + (sopra - sotto) * t, g) for t, g in ((0, .004), (.02, .060), (.25, .066), (.5, .066), (.75, .060), (.98, .050), (1, .004))]
    oggetto('faro_fondo', *cucite([list(p) for p in file], chiuse=False), NERO)
    # luce a baffo: una riga bianca che parte in basso verso il muso e sale fino alla punta
    lx = np.linspace(.512, .955, 50)
    quanto = np.interp(lx, (.512, .60, .75, .88, .955), (.38, .36, .40, .50, .62))
    lz = basso(lx) + (alto(lx) - basso(lx)) * quanto
    h = np.interp(lx, (.512, .53, .90, .955), (.0035, .0065, .0060, .0030))
    s = [riga(lx, lz + h * a, g) for a, g in ((-1, .016), (-1, .009), (-.5, .006), (.5, .006), (1, .009), (1, .016))]
    oggetto('faro_riga', *verso_fuori(*cucite([[tuple(p[i]) for p in s] for i in range(50)])), LAMPADA, gradi=60)
    s = [riga(lx, lz + (h + .004) * a, g) for a, g in ((-1, .045), (-1, .013), (1, .013), (1, .045))]
    oggetto('faro_riga_cassa', *verso_fuori(*cucite([[tuple(p[i]) for p in s] for i in range(50)])), SCURO)
    alette, lenti = [], []
    for x in np.arange(.560, .940, .0235):  # alette inclinate sopra e sotto alla riga, con la lente in fondo
        m = float(np.interp(x, lx, lz))
        for z0, z1, d in ((m + .012, float(alto(x)) - .008, .014), (float(basso(x)) + .008, m - .012, .010)):
            if z1 - z0 < .010:
                continue
            t = np.linspace(0, 1, 6)
            px, pz = x + d * t ** 1.4, z0 + (z1 - z0) * t
            a_ = riga(px, pz, .018)
            b_ = a_ + (.004, .034, 0)
            alette.append(verso_fuori(*cucite([[tuple(a_[i]), tuple(a_[i] + (.0022, 0, 0)), tuple(b_[i] + (.0022, 0, 0)), tuple(b_[i])] for i in range(6)])))
            a_ = riga(px + .005, pz, .046)
            lenti.append(cucite([[tuple(p), tuple(p + (.0145, .006, 0))] for p in a_], chiuse=False))
    oggetto('faro_alette', *unisci(alette), SCURO)
    oggetto('faro_lenti', *unisci(lenti), CROMO)
    # fendinebbia: cassetta scura e due lenti quadrate
    c = stringi(chiuso([p if p[0] < .95 else (.925, p[1] + (.05 if p[1] < .3 else -.04)) for p in NEBBIA], .010), .004)
    y = np.array([pelle(x, z) for x, z in c])
    y = np.where(np.isfinite(y), y, np.interp(c[:, 0], (.66, .89, .93), (-2.215, -2.09, -2.05)))
    davanti = np.c_[c[:, 0], y + .004, c[:, 1]]
    fondo = np.c_[.80 + (c[:, 0] - .80) * .86, np.interp(c[:, 0], (.66, .93), (-2.135, -2.00)), .342 + (c[:, 1] - .342) * .80]
    g = lambda p: np.vstack([p, p[:1]])  # noqa: E731
    oggetto('nebbia_cassa', *fra(g(davanti), g(fondo), 80, 3), NERO)
    oggetto('nebbia_fondo', fondo, [tuple(range(len(fondo)))], NERO)
    for k, x in enumerate((.722, .782)):
        yy = pelle(x, .342) + .020
        q = np.array([(-.025, -.018), (-.021, -.022), (.021, -.022), (.025, -.018), (.025, .018), (.021, .022), (-.021, .022), (-.025, .018)])
        S = [np.c_[x + q[:, 0] * w, np.full(8, yy + d) + (q[:, 0] * .45), .342 + q[:, 1] * w] for w, d in ((1.10, .045), (1.10, 0), (1.0, -.002), (.90, .003))]
        oggetto('nebbia_cornice_%d' % k, *cucite([list(p) for p in S], tappi=False), CROMO, gradi=40)
        S = [np.c_[x + q[:, 0] * w, np.full(8, yy + d) + (q[:, 0] * .45), .342 + q[:, 1] * w] for w, d in ((.90, .004), (.80, -.001), (.45, -.004))]
        oggetto('nebbia_luce_%d' % k, *verso_fuori(*cucite([list(p) for p in S])), LAMPADA, gradi=60)
    # --- specchi: cornice nera e vetro sulla faccia dietro
    SPECCHIO = materiale('toyota_specchio', (.80, .82, .84), .02, 1)
    K = np.array([[q[0][0], q[0][1], q[8][2], q[0][2]] for q in M['SPECCHI']])
    for nome, stretto, fuori_, mat in (('cornice', .005, .0010, M['LUCIDO']), ('vetro', .011, .0018, SPECCHIO)):
        xs = np.linspace(K[0, 0] + stretto, K[-1, 0] - stretto, 40)
        y_, m, su_ = (np.interp(xs, K[:, 0], K[:, j]) for j in (1, 2, 3))
        h = np.maximum(su_ - m - stretto, .0005)
        oggetto('specchio_' + nome, *verso_fuori(*cucite([[(x, e + fuori_, o + a * s) for s in np.linspace(-1, 1, 5)] for x, e, o, a in zip(xs, y_, m, h)], chiuse=False)), mat)
    # --- tergicristallo: perno al centro, braccio e spazzola un po' inclinati
    vetro = lambda y, x: float(quota(PELLE['tetto'], Q['tetto'], np.array([[y, abs(x)]]))[0])  # noqa: E731
    ys = np.linspace(-1.165, -.800, 18)
    xx = .010 + (ys + 1.165) / .365 * .050
    zz = np.array([vetro(y, x) for y, x in zip(ys, xx)])
    for nome, l, z0, z1, mat in (('gomma', .0016, .001, .013, GOMMA), ('spazzola', .0055, .012, .024, CARBONIO)):
        oggetto('tergi_' + nome, *verso_fuori(*cucite([[(x - l, y, z + z0), (x + l, y, z + z0), (x + l * .6, y, z + z1), (x - l * .6, y, z + z1)] for x, y, z in zip(xx, ys, zz)])), mat, specchia=False)
    asse = tesa([(-1.275, .0), (-1.22, .002), (-1.12, .018), (-.985, .036)], .02)
    al = np.interp(asse[:, 0], (-1.275, -1.20, -.985), (.034, .044, .026))
    S = []
    for (y, x), h, t in zip(asse, al, np.linspace(0, 1, len(asse))):
        a_, b_ = .014 - .0085 * t, .0085 - .0035 * t
        q = np.linspace(0, 2 * math.pi, 14, endpoint=False)
        S.append([(x + a_ * math.cos(o), y, vetro(y, x) + h + b_ * math.sin(o)) for o in q])
    oggetto('tergi_braccio', *verso_fuori(*cucite(S)), CARBONIO, specchia=False, gradi=50)
    q = np.linspace(0, 2 * math.pi, 20, endpoint=False)
    zc = vetro(-1.270, 0)
    oggetto('tergi_perno', *verso_fuori(*cucite([[(.018 * w * math.cos(o), -1.270 + .018 * w * math.sin(o), zc + h) for o in q] for w, h in ((1, -.02), (1, .034), (.85, .040), (.3, .041))])), CARBONIO, specchia=False, gradi=40)
    # antenne sul tetto
    for k, (x, y, h, r) in enumerate(((.150, -.640, .115, .0016), (-.055, -.655, .040, .0030))):
        z = vetro(y, x)
        oggetto('antenna_%d' % k, *verso_fuori(*cucite([[(x + r * w * math.cos(o), y + j * h * .12 + r * w * math.sin(o), z - .004 + j * h) for o in q[::2]] for w, j in ((2.4, 0), (2.2, .12), (1, .2), (.6, 1))])), GOMMA, specchia=False)
