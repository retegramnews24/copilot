# Aston Martin Valkyrie: vetri, tergicristallo, fari e pinnette dei parafanghi. Lo usa valkyrie_build.py: prepara() dice dove tagliare la pelle
# prima di costruirla, costruisci() fa i pezzi dopo. Contorni scritti a mano, guardando le foto ufficiali e le misure.
import math

import numpy as np
from valkyrie_geo import chiuso, dentro, linea, tesa

# --- VETRI: contorni visti dall'alto (y, x). Il vetro gira attorno alla cabina in un pezzo solo, fino alla fine della porta
VETRO = [(-1.43, -.03, 1), (-1.43, 0), (-1.425, .08), (-1.403, .155), (-1.365, .212), (-1.319, .260), (-1.24, .315), (-1.16, .360), (-1.08, .399), (-.94, .446), (-.818, .482),
         (-.72, .509), (-.62, .530), (-.47, .543), (-.32, .546), (-.17, .545), (-.02, .540), (.10, .532), (.198, .523, 1), (.198, .424, 1), (.0, .424), (-.2, .424), (-.4, .422),
         (-.55, .418), (-.612, .412, 1), (-.630, .436), (-.655, .452, 1), (-.692, .430), (-.735, .360), (-.775, .25), (-.797, .13), (-.806, 0), (-.806, -.03, 1)]
PARABREZZA = [(-1.402, -.03, 1), (-1.402, 0), (-1.396, .08), (-1.375, .145), (-1.341, .195), (-1.297, .240), (-1.22, .293), (-1.14, .338), (-1.06, .376), (-.93, .424), (-.83, .452),
              (-.765, .463), (-.735, .447), (-.742, .395), (-.765, .32), (-.786, .25), (-.806, .13), (-.815, 0), (-.815, -.03, 1)]
# parte trasparente del finestrino, di fianco (y, z); sotto a .72 la x e' scritta a mano
FINESTRINO = [(-.570, .742), (-.542, .716), (-.40, .712), (-.24, .714), (-.17, .736), (-.116, .788), (-.07, .802), (.02, .803), (.106, .804), (.124, .822), (.124, .862), (.106, .882), (.01, .892),
              (-.17, .899), (-.35, .888), (-.458, .872), (-.492, .850)]
FUGA = [(-.655, .452), (-.690, .476), (-.722, .497), (-.745, .512)]  # fra parabrezza e porta
# --- FARO: contorno visto da davanti (x, z)
FARO = [(.667, .567), (.672, .587), (.687, .612), (.713, .638), (.740, .659), (.772, .675), (.807, .687), (.837, .693), (.883, .701), (.904, .702), (.922, .699), (.945, .683), (.957, .665),
        (.963, .648), (.9657, .632), (.965, .610), (.961, .598), (.952, .584), (.935, .566), (.903, .541), (.860, .516), (.833, .505), (.810, .497), (.790, .493), (.768, .493), (.750, .497),
        (.733, .503), (.700, .521), (.682, .536), (.670, .553)]
CENTRO = np.array([.815, .600])
# file di lampade: x della prima, passo, quante, z, y della punta
FILE = ((.765, .0264, 5, .635, -1.862), (.734, .0272, 7, .6037, -1.888), (.719, .0272, 7, .5727, -1.902), (.735, .0270, 5, .542, -1.907))


def cerca(f, a, b, voluto, n=240):  # dove f(y) passa per il valore voluto, per ogni punto
    y = np.linspace(a, b, n)
    out = np.full(len(voluto), np.nan)
    for i, w in enumerate(voluto):
        d = f(y, i) - w
        k = np.nonzero((d[:-1] < 0) != (d[1:] < 0))[0]
        if len(k):
            k = k[0]
            out[i] = y[k] + (y[k + 1] - y[k]) * d[k] / (d[k] - d[k + 1])
    return out


def sulla_pelle(M, c):  # dal contorno (x, z) visto da davanti ai punti (y, x) su 'fuori' e (y, z) su 'fianco_a'
    ya = cerca(lambda y, i: M['quota']('fuori', np.c_[y, np.full(len(y), c[i, 0])]), -2.16, -1.70, c[:, 1])
    yb = cerca(lambda y, i: M['quota']('fianco_a', np.c_[y, np.full(len(y), c[i, 1])]), -2.10, -1.70, c[:, 0])
    g = M['PIANE']['giunta_a']
    o = np.argsort(g[:, 0])
    sopra = c[:, 0] <= np.interp(ya, g[o, 0], g[o, 1])
    return ya, yb, sopra


def stringi(c, mm_lati, mm_sotto):  # il contorno piu' piccolo: sotto la cornice e' piu' larga
    t = np.roll(c, -1, 0) - np.roll(c, 1, 0)
    n = np.c_[t[:, 1], -t[:, 0]] / np.linalg.norm(t, axis=1)[:, None]
    if ((c - CENTRO) * n).sum() > 0:
        n = -n
    giu = np.clip((CENTRO[1] - .03 - c[:, 1]) / .06, 0, 1)
    return c + n * (mm_lati + (mm_sotto - mm_lati) * giu)[:, None] / 1000


def prepara(M):
    TAGLI, ZONE = {'fuori': [], 'corpo': [], 'fianco_a': []}, {'fuori': [], 'corpo': [], 'fianco_a': []}
    # finestrino: la x si cerca sulla cabina
    c = chiuso(FINESTRINO, .012)
    xs = np.linspace(.40, .535, 160)
    fx = []
    for y, z in c:
        h = M['quota']('corpo', np.c_[np.full(160, y), xs])
        k = np.nonzero(h < z)[0]
        fx.append(xs[k[0]] if len(k) else .532)
    fin = np.c_[c[:, 0], np.minimum(fx, .530)]
    f = linea(FUGA, .012)
    n = np.gradient(f, axis=0)
    n = np.c_[-n[:, 1], n[:, 0]] / np.linalg.norm(n, axis=1)[:, None] * .0022
    zone = [('vetro_bordo', chiuso(VETRO, .012)), ('vetro', chiuso(PARABREZZA, .012)), ('vetro', fin), ('fuga', np.vstack([f + n, (f - n)[::-1]]))]
    for p in ('fuori', 'corpo'):
        ZONE[p] += zone
        TAGLI[p] += [z for _, z in zone]
    # faro: bordo, poi parte trasparente
    c = chiuso(FARO, .006)
    for nome, q in (('faro_bordo', c), ('faro_vetro', stringi(c, 8, 17))):
        ya, yb, sopra = sulla_pelle(M, q)
        ok = np.isfinite(ya)
        a = np.c_[ya, q[:, 0]][ok]
        ZONE['fuori'].append((nome, a))
        TAGLI['fuori'].append(a)
        k = np.nonzero((q[:, 0] > .925) & np.isfinite(yb))[0]
        if len(k) > 2:
            salto = np.nonzero(np.diff(k) > 1)[0]
            if len(salto):
                k = np.r_[k[salto[0] + 1:], k[:salto[0] + 1]]
            b = np.c_[yb, q[:, 1]][k]
            b = np.vstack([b, [b[-1, 0], .90], [b[0, 0], .90]])
            ZONE['fianco_a'].append((nome, b))
            TAGLI['fianco_a'].append(b)
    return TAGLI, ZONE


def costruisci(M):
    oggetto, cucite, fra, lastra, prisma, materiale, quota = (M[k] for k in ('oggetto', 'cucite', 'fra', 'lastra', 'prisma', 'materiale', 'quota'))
    CARBONIO, verso_fuori = M['CARBONIO'], M['verso_fuori']
    CROMO = materiale('valkyrie_cromo', (.62, .62, .60), .16, 1)
    LAMPADA = materiale('valkyrie_lampada', (1, .93, .80), .2, 0, 0, acceso=.9)
    NERO = materiale('valkyrie_nero', (.006, .006, .007), .5)
    GOMMA = materiale('valkyrie_gomma_vetri', (.008, .008, .008), .75)
    # --- dentro alla cabina: rivestimento nero sotto alla pelle, cosi' dai vetri non si vede il verde
    C, F, N = M['PELLI']['corpo']
    Z = M['ETICHETTE']['corpo']
    tieni = [i for i, f in enumerate(F) if not Z[i] and C[f][:, 1].max() < .95]
    oggetto('cielo', C - N * .009, [tuple(int(k) for k in F[i])[::-1] for i in tieni], NERO)
    # vasca dell'abitacolo: fondo e fianchi neri, chiusa davanti e dietro; ci andranno dentro gli interni
    K = np.array([(-1.50, .15, .50), (-1.35, .22, .46), (-1.0, .27, .27), (-.70, .36, .27), (-.36, .46, .19), (0, .47, .17), (.34, .47, .21)])  # y, mezza larghezza, altezza
    cresta = M['PIANE']['cresta']
    righe = []
    for y_ in np.linspace(-1.50, .34, 34):
        largo, basso = np.interp(y_, K[:, 0], K[:, 1]), np.interp(y_, K[:, 0], K[:, 2])
        x1 = np.interp(y_, cresta[:, 0], cresta[:, 1]) - .010
        z1 = float(quota('corpo', np.array([[y_, x1]]))[0]) - .012
        xs = np.linspace(x1, 0, 10)
        sopra_ = quota('corpo', np.c_[np.full(10, y_), xs]) - .012
        righe.append(np.array([(0, y_, basso), (largo * .5, y_, basso), (largo - .02, y_, basso), (largo, y_, basso + .02), (x1, y_, z1)] + [(x, y_, z) for x, z in zip(xs[1:], sopra_[1:])]))
    V, F = cucite([q[:5] for q in righe], chiuse=False)
    oggetto('vasca', V, F, NERO)
    for nome, q in (('davanti', righe[0]), ('dietro', righe[-1])):
        oggetto('paratia_abitacolo_' + nome, q, [tuple(range(len(q)))], NERO)
    # --- FARO
    c = chiuso(FARO, .006)
    ya, yb, sopra = sulla_pelle(M, c)
    y = np.where(sopra & np.isfinite(ya), ya, yb)
    y = np.where(np.isfinite(y), y, ya)

    def fondo(x, z):  # parete dietro alle lampade, appena sotto al vetro in alto
        q = np.c_[x, z]
        a, b, s = sulla_pelle(M, q)
        pelle = np.where(s & np.isfinite(a), a, b)
        return np.fmax(-1.868 + (z - .54) * .40, np.where(np.isfinite(pelle), pelle, -1.9) + .014)

    davanti = np.c_[c[:, 0], y + .003, c[:, 1]]
    i = stringi(c, 9, 9)
    dietro = np.c_[i[:, 0], fondo(i[:, 0], i[:, 1]), i[:, 1]]
    chiudi = lambda a: np.vstack([a, a[:1]])  # noqa: E731
    V, F = M['striscia'](chiudi(davanti), chiudi(dietro), 4)
    oggetto('faro_pareti', V, F, CARBONIO)
    delaunay, Vector = M['delaunay_2d_cdt'], M['Vector']
    gx, gz = np.meshgrid(np.arange(.67, .97, .012), np.arange(.49, .71, .012))
    g = np.c_[gx.ravel(), gz.ravel()]
    g = g[dentro(g, [stringi(c, 14, 14)])]
    v, _, f, _, _, _ = delaunay([Vector(p) for p in np.vstack([i, g])], [(k, (k + 1) % len(i)) for k in range(len(i))], [], 0, 1e-6)
    v, f = np.array([tuple(p) for p in v]), np.array(f)
    f = f[dentro(v[f].mean(1), [i])]
    oggetto('faro_fondo', np.c_[v[:, 0], fondo(v[:, 0], v[:, 1]), v[:, 1]], [tuple(int(k) for k in t) for t in f], NERO)

    def tondo(x, z, r, n=20):
        a = np.linspace(0, 2 * math.pi, n, endpoint=False)
        return x + r * np.cos(a), z + r * np.sin(a)

    casse, anelli, luci = [], [], []
    for x0, passo, quante, z, punta in FILE:
        for k in range(quante):
            x = x0 + passo * k
            casse.append((x, punta, z))
            S = [np.c_[X, np.full(20, punta + d), Y] for r, d in ((.0108, .006), (.0112, 0), (.0105, -.0014), (.0096, -.0006), (.0058, .0050)) for X, Y in [tondo(x, z, r)]]
            anelli.append(cucite(S, tappi=False))
            S = [np.c_[X, np.full(20, punta + d), Y] for r, d in ((.0060, .0050), (.0054, .0034), (.0036, .0026), (.0002, .0022)) for X, Y in [tondo(x, z, r)]]
            luci.append(cucite(S, tappi=False))
        # staffa dietro alla fila
        a, b = x0 - .016, x0 + passo * (quante - 1) + .016
        prisma('faro_staffa_%d' % round(z * 1000), [(a, z - .006), (b, z - .006), (b, z + .006), (a, z + .006)], lambda p, t, q=punta: (p[0], q + .018 + .012 * t, p[1]), CROMO, smusso=.001)
    V, F = [], []
    for x, punta, z in casse:  # cassetta quadrata con gli spigoli smussati e il foro per la lampada
        h, s = .0123, .0016
        q = np.array([(-h + s, -h), (h - s, -h), (h, -h + s), (h, h - s), (h - s, h), (-h + s, h), (-h, h - s), (-h, -h + s)])
        A = [np.c_[x + q[:, 0] * w, np.full(8, punta + d), z + q[:, 1] * w] for w, d in ((.55, .022), (1, .020), (1, .0015), (.94, 0), (.80, 0), (.74, .004))]
        v, f = cucite(A, tappi=False)
        V.append(v)
        F += [tuple(k + 48 * (len(V) - 1) for k in t) for t in f]
    SCURO = materiale('valkyrie_cassetta', (.34, .33, .31), .30, .9)
    oggetto('faro_cassette', np.vstack(V), F, SCURO, gradi=30)
    oggetto('faro_anelli', *M['unisci'](anelli), CROMO, gradi=50)
    oggetto('faro_lampade', *M['unisci'](luci), LAMPADA, gradi=60)
    # luce diurna in basso: corpo di alluminio con le alette e due lampade
    prisma('faro_diurna', [(.757, .505), (.826, .512), (.830, .517), (.823, .527), (.772, .524), (.762, .519)], lambda p, t: (p[0], -1.972 + .055 * t, p[1]), SCURO, smusso=.0015)
    for k in range(7):
        x = .774 + .0075 * k
        prisma('faro_aletta_%d' % k, [(x, .5225), (x + .0025, .5230), (x + .0025, .5300), (x, .5295)], lambda p, t: (p[0], -1.968 + .047 * t, p[1]), SCURO, smusso=0)
    for k, x in enumerate((.779, .806)):
        z = .5075 + (x - .757) * .1
        prisma('faro_diurna_luce_%d' % k, [(x - .010, z + .0025), (x + .010, z + .0045), (x + .010, z + .0125), (x - .010, z + .0105)], lambda p, t: (p[0], -1.9745 + .004 * t, p[1]), LAMPADA, smusso=.001)
    # --- vetro degli specchietti: cornice nera e specchio, appena fuori dalla faccia dietro
    SPECCHIO = materiale('valkyrie_specchio', (.80, .82, .84), .02, 1)
    K = np.array([[q[0][0], q[0][1], q[8][2], q[0][2]] for q in M['SP']])  # x, y, mezzeria, cima
    for nome, stretto, fuori_, mat in (('cornice', .004, .0008, M['LUCIDO']), ('vetro', .009, .0016, SPECCHIO)):
        xs = np.linspace(.757 + stretto, .980 - stretto, 40)
        y_, m, su = (np.interp(xs, K[:, 0], K[:, k]) for k in (1, 2, 3))
        t = np.minimum(1, np.minimum(xs - xs[0], xs[-1] - xs) / .016)
        h = (su - m - stretto) * np.sqrt(np.maximum(0, 1 - (1 - t) ** 2)) + .0005
        V, F = cucite([np.c_[np.full(5, x), np.full(5, b + fuori_), c_ + a * np.linspace(-1, 1, 5)] for x, b, c_, a in zip(xs, y_, m, h)], chiuse=False)
        oggetto('specchio_' + nome, V, [f[::-1] for f in F], mat)
    # --- pinnette di carbonio sul parafango, in fila col faro
    for nome, a, b, alto, coda in (('davanti', -2.205, -2.068, .012, .25), ('sopra', -1.800, -1.650, .042, 1), ('dietro', -1.285, -.905, .046, .35)):
        s = np.linspace(0, 1, 14)
        ys = a + (b - a) * s
        base = quota('fuori', np.c_[ys, np.full(14, .800)])
        su = alto * np.where(s < .75, np.sin(s / .75 * math.pi / 2), 1 - (1 - coda) * ((s - .75) / .25) ** 2)
        lastra('pinnetta_' + nome, [(y_, z_ - .010) for y_, z_ in zip(ys, base)][::-1] + [(y_, z_ + h + .0005) for y_, z_, h in zip(ys, base, su)], .7985, .8015, CARBONIO, smusso=.0006)
    # --- tergicristallo: perno, braccio che si stringe, spazzola appoggiata al vetro
    vetro = lambda y_: quota('corpo', np.c_[np.atleast_1d(y_), np.zeros(np.size(y_))])  # noqa: E731
    ys = np.linspace(-1.318, -.962, 16)
    z = vetro(ys)
    lastra('tergi_gomma', [(a, b - .001) for a, b in zip(ys, z)] + [(a, b + .012) for a, b in zip(ys, z)][::-1], -.0015, .0015, GOMMA, specchia=False, smusso=0)
    lastra('tergi_spazzola', [(a, b + .011) for a, b in zip(ys, z)] + [(a, b + .011 + .010 * math.sin(math.pi * k / 15) + .003) for k, (a, b) in enumerate(zip(ys, z))][::-1], -.005, .005, CARBONIO, specchia=False, smusso=.0012)
    asse = tesa([(-1.492, .030), (-1.44, .040), (-1.30, .036), (-1.158, .026)], .02)
    S = []
    for (y_, h), t in zip(asse, np.linspace(0, 1, len(asse))):
        zc = max(float(vetro(y_)[0]), float(quota('fuori', np.array([[y_, 0.]]))[0]) if y_ < -1.53 else 0) + h
        a, b = .0145 - .0085 * t, .0085 - .0035 * t
        q = np.linspace(0, 2 * math.pi, 14, endpoint=False)
        S.append(np.c_[a * np.sign(np.cos(q)) * np.abs(np.cos(q)) ** .6, np.full(14, y_), zc + b * np.sign(np.sin(q)) * np.abs(np.sin(q)) ** .6])
    oggetto('tergi_braccio', *verso_fuori(*cucite(S)), CARBONIO, specchia=False, gradi=50)
    zc = float(vetro(-1.487)[0])
    X, Y = tondo(0, -1.487, .017)
    oggetto('tergi_perno', *verso_fuori(*cucite([np.c_[X * w, -1.487 + (Y + 1.487) * w, np.full(20, zc + h)] for w, h in ((1, -.02), (1, .030), (.85, .036), (.3, .037))])), CARBONIO, specchia=False, gradi=40)
