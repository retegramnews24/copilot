# Genesis GMR-001, livree 17 e 19 della stagione 2026. Si lancia dopo genesis_build.py: non cambia la forma, aggiunge solo la fascia in cima al parabrezza.
# Colori e grandi lettere letti dalle foto ufficiali riportate sulla pelle (metri: y, x). Le due auto hanno lo stesso disegno: cambiano numero, fascia,
# scritte (arancio sulla 17, bianche sulla 19), presa sul tetto e alette davanti. Niente marchi: al loro posto i nomi nostri.
#   disegna('17')    rifa' textures/genesis-livrea-17.png    prepara()    veste la nostra auto (17) e affianca la 19
# x positivo = sinistra, y negativo = davanti. Attrezzi comuni da gt_livree.py e valkyrie_livree.py, che devono stare nella cartella accanto.
import ast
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


prendi('gt_livree.py', {'scrivi_png', 'maschera', 'lati', 'cerchio', 'rett', 'parola', 'Lavagna', 'liscio', 'leggi', 'fondale', 'leggi_fondo', 'SEGNI', 'BARRE', 'GRIGLIA_M', 'FONDI', 'strisce3', 'CORALLO', 'ARANCIO', 'GIALLO'})
prendi('valkyrie_livree.py', {'fra_punti', 'stonda', 'CIFRE', 'numero', '_scritte', 'scritta', 'stretta', 'Pelle', 'strato_livrea'})

# nome -> (asse guardato, verso di chi guarda, asse u, asse v, inizio u, inizio v, largo m, alto m, posto x, posto y)
VISTE = {
    'sin': (0, 1, 1, 2, -2.50, .05, 5.02, 1.20, 0, 0),
    'des': (0, -1, 1, 2, -2.50, .05, 5.02, 1.20, 0, 1690),
    'alto': (2, 1, 1, 0, -2.50, -1.03, 5.02, 2.06, 0, 3390),
    'dav': (1, -1, 0, 2, -1.03, .05, 2.06, .72, 0, 6290),
    'die': (1, 1, 0, 2, -1.03, .10, 2.06, .72, 2900, 6290),
    'pin_s': (0, 1, 1, 2, .38, .70, 1.70, .45, 5800, 6290),
    'pin_d': (0, -1, 1, 2, .38, .70, 1.70, .45, 5800, 6930),
    'par_s': (0, 1, 1, 2, 1.64, .60, .84, .55, 0, 7310),
    'par_d': (0, -1, 1, 2, 1.64, .60, .84, .55, 1190, 7310),
    'ala': (2, 1, 0, 1, -.94, 2.16, 1.88, .30, 2380, 7310),
    'den_s': (0, -1, 1, 2, -1.95, .43, 1.10, .30, 2380, 7745),  # lato interno dei parafanghi davanti
    'den_d': (0, 1, 1, 2, -1.95, .43, 1.10, .30, 3935, 7745),
    'fascia': (2, 1, 0, 1, -.45, -.97, .90, .32, 6900, 7735),
}
CORPO = ('sin', 'des', 'alto', 'dav', 'die')
PRESA_POSTO = (5490, 7760, 240)  # tinta unita per la bocca della presa sul tetto
STRISCIA = (5800, 7575, 2380, 110)  # solo la sfumatura, per le facce che non si vedono da nessun riquadro
SFUMA = ((-2.3, (252, 163, 4)), (-1.3, (252, 140, 3)), (-.3, (252, 104, 2)), (.5, (228, 48, 4)), (1.2, (203, 8, 8)), (1.9, (165, 3, 26)), (2.45, (104, 3, 26)))
ROSSO, TARGA, AMBRA, BIANCO, NERO_, ROSSO_SCURO, GIALLO_, BLU = (.89, .100, .018), (.80, .07, .11), (1, .55, .06), (.93, .93, .93), (.030, .031, .035), (.60, .06, .10), (.985, .78, .10), (.06, .14, .40)
CIFRE['1'] = ([(.17, 0), (.42, 0), (.42, 1), (.22, 1), (0, .86), (0, .66), (.17, .76)],)
PAROLE = ('BINOTTO', 'BINOTTOLAND', 'PLAYGROUND', 'SBINNO', 'SBINNO CORSA', 'BINOTTO GT', 'BINO', 'TTO', 'BT', 'B')
PRESA = [(-.56, .146), (.10, .146), (.30, .140), (.50, .132), (.70, .112), (.85, .080), (1.00, .035), (1.15, .012), (1.30, .004)]  # y -> mezza larghezza del nero sul dorso

# Grandi lettere: (sopra quale altezza, contorno, buchi...); punti (y, x, raggio facoltativo)
ROSSE = [
    # muso
    (.20, [(-2.13, -.11), (-2.025, -.185), (-2.055, -.46), (-2.145, -.39)]),
    (.20, [(-2.32, -.222), (-2.12, -.236), (-2.12, -.272), (-2.275, -.258)]),
    (.20, [(-2.44, .085), (-2.335, .125), (-2.315, .365), (-2.44, .445)]),
    (.20, [(-2.34, .278), (-2.235, .278), (-2.19, .246), (-2.34, .242)]),
    (.20, [(-2.17, .425), (-1.86, .448), (-1.86, .412), (-2.125, .395)]),
    # cofano
    (.40, [(-2.11, .234), (-1.80, .272), (-1.760, .350), (-1.665, .350), (-1.685, .245, .05), (-2.06, .206)]),
    (.40, [(-1.97, -.185), (-1.60, -.185, .05), (-1.515, -.345), (-1.60, -.33), (-1.645, -.226, .03), (-1.865, -.226, .02), (-1.80, -.42), (-1.89, -.42), (-1.97, -.30)]),
    (.40, [(-1.43, -.205), (-1.20, -.245), (-1.10, -.295), (-1.19, -.290), (-1.32, -.262), (-1.315, -.40), (-1.385, -.375), (-1.405, -.258), (-1.43, -.255)]),
    (.40, [(-1.635, .265, .03), (-1.615, .345, .03), (-1.26, .405, .03), (-1.25, .268), (-1.60, .258)], [(-1.56, .297), (-1.545, .333), (-1.335, .368), (-1.325, .300)]),
    (.45, [(-1.195, .285), (-1.155, .43), (-1.08, .43), (-1.11, .325)]),
    # parafango davanti sinistro
    (.36, [(-2.20, .640, .02), (-2.09, .805, .03), (-1.885, .825, .03), (-1.895, .652)], [(-2.095, .690, .02), (-2.025, .778, .02), (-1.955, .785), (-1.960, .692)]),
    (.50, [(-1.765, .905), (-1.70, .855), (-1.80, .775), (-1.815, .69), (-1.75, .605), (-1.835, .605), (-1.875, .70), (-1.835, .83)]),
    (.60, [(-1.40, .658), (-1.02, .650), (-1.02, .600), (-1.34, .625)]),
    # parafango davanti destro
    (.40, [(-2.07, -.612, .04), (-1.665, -.607), (-1.595, -.655), (-1.935, -.645, .03), (-1.985, -.69, .02), (-1.970, -.825), (-2.045, -.745)]),
    (.46, [(-1.935, -.842), (-1.67, -.825), (-1.64, -.868), (-1.895, -.888)]),
    (.60, [(-1.42, -.605), (-1.365, -.600), (-1.355, -.668), (-1.415, -.668)]),
    (.60, [(-1.31, -.632), (-1.14, -.628), (-1.02, -.668), (-1.30, -.668)]),
    # tetto
    (.85, [(-.645, .172), (-.615, .358, .03), (-.375, .385), (-.375, .172)], [(-.585, .212), (-.565, .322), (-.425, .340), (-.425, .212)]),
    (.85, [(-.325, .185), (-.265, .168), (-.220, .268), (-.110, .268), (-.085, .302), (-.215, .302), (-.225, .400), (-.285, .400), (-.275, .290)]),
    (.85, [(-.610, -.172), (-.545, -.172), (-.500, -.300), (-.500, -.370), (-.570, -.370), (-.580, -.318), (-.705, -.285), (-.655, -.330), (-.580, -.350), (-.570, -.290)]),
]
ARANCIO_ = [
    # spalla e parafango dietro, sinistra
    (.50, [(.245, .805), (.570, .802, .03), (.620, .662), (.300, .658, .02)], [(.305, .775), (.530, .772), (.560, .698), (.345, .694)]),
    (.50, [(.625, .838), (.705, .830), (.735, .760), (.732, .722), (.815, .722), (.835, .690), (.735, .690), (.682, .615), (.640, .675), (.665, .745)]),
    (.50, [(.870, .678), (1.130, .676), (1.130, .778), (1.190, .728), (1.195, .642, .02), (.890, .644)]),
    (.56, [(.880, .838), (1.180, .842), (1.215, .806), (.915, .803)]),
    (.56, [(1.250, .790), (1.302, .775), (1.305, .685, .02), (1.345, .642), (1.760, .630), (1.800, .595), (1.300, .602), (1.250, .640)]),
    (.50, [(1.850, .842), (1.935, .890), (1.975, .875), (1.975, .800), (1.955, .768), (2.055, .782), (2.085, .760), (1.935, .738), (1.895, .640), (1.862, .700), (1.895, .745), (1.915, .800)]),
    # spalla e parafango dietro, destra
    (.50, [(.290, -.692), (.438, -.700), (.450, -.655), (.478, -.610), (.515, -.660), (.530, -.745), (.490, -.805), (.430, -.800), (.440, -.728), (.315, -.722)]),
    (.50, [(.600, -.672), (.870, -.660, .03), (.910, -.700), (.955, -.845), (.590, -.832)], [(.685, -.702), (.845, -.696), (.865, -.805), (.675, -.800)]),
    (.50, [(.985, -.655, .04), (1.305, -.648), (1.300, -.688), (1.065, -.692, .02), (1.040, -.720), (1.055, -.825), (.985, -.762)]),
    (.56, [(1.000, -.872), (1.275, -.838), (1.325, -.868), (1.230, -.925), (1.080, -.908)]),
    (.56, [(1.600, -.592), (1.745, -.668), (1.650, -.672)]),
    (.50, [(1.800, -.678), (2.095, -.700, .03), (2.160, -.838), (1.925, -.800)], [(1.895, -.716), (2.070, -.735), (2.085, -.802), (1.935, -.782)]),
    # cofano motore, sinistra
    (.70, [(.205, .165), (.185, .345), (.470, .335), (.480, .160)], [(.265, .195), (.255, .308), (.405, .302), (.410, .192)]),
    (.70, [(.560, .135), (.870, .105, .03), (.985, .108, .05), (.960, .175, .04), (.855, .240), (.790, .240), (.890, .170), (.870, .140, .02), (.580, .170)]),
    (.70, [(.560, .290), (.740, .275), (.840, .252), (.700, .258), (.560, .272)]),
    (.62, [(1.000, .238), (1.470, .245, .03), (1.515, .088), (1.095, .095, .02), (1.060, .170)], [(1.135, .212), (1.375, .214), (1.415, .124), (1.185, .132)]),
    (.55, [(1.525, .338), (1.580, .290), (1.655, .278), (1.665, .172), (1.785, .175), (1.822, .140), (1.665, .138), (1.685, .026), (1.590, .085), (1.575, .225)]),
    # cofano motore, destra
    (.70, [(.335, -.160), (.620, -.140, .05), (.690, -.220), (.655, -.255), (.560, -.255), (.625, -.200), (.605, -.175, .02), (.345, -.192)]),
    (.70, [(.480, -.300), (.820, -.262), (.860, -.276), (.500, -.318)]),
    (.62, [(.745, -.118), (1.130, -.098), (1.235, -.130), (.880, -.148, .03), (.835, -.245), (.765, -.250), (.790, -.190)]),
    (.60, [(.900, -.330), (.960, -.325), (1.060, -.420), (1.000, -.430)]),
    (.55, [(1.325, -.020), (1.385, -.040), (1.450, -.095), (1.420, -.165), (1.410, -.272), (1.235, -.272), (1.235, -.230), (1.300, -.178), (1.150, -.178), (1.125, -.145), (1.320, -.142), (1.350, -.080)]),
    (.50, [(1.480, -.090), (1.940, -.078, .03), (1.945, -.265), (1.530, -.255, .04), (1.500, -.180)], [(1.620, -.122), (1.850, -.116, .02), (1.860, -.226), (1.625, -.222, .02)]),
]

Pelle.piano = lambda q, come: {'sin': (q.y, q.z, q.x > .05), 'des': (-q.y, q.z, q.x < -.05), 'su_dav': (q.x, q.y, q.z > .30), 'coda_s': (q.y, q.z, q.x > -9), 'coda_d': (-q.y, q.z, q.x > -9)}[come]


def sfuma(y):  # il colore di fondo, come la sfumatura del build: le tappe si uniscono in luce vera
    a = [t[0] for t in SFUMA]
    c = np.array([t[1] for t in SFUMA]) / 255
    c = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
    L = np.stack([np.interp(y, a, c[:, i]) for i in range(3)], 1)
    return np.where(L <= .0031308, L * 12.92, 1.055 * np.maximum(L, 1e-9) ** (1 / 2.4) - .055).astype(np.float32)


def nome_(q, colore, come, testo, dove, alto, largo, k=1, **altro):
    q.scrivi(colore, come, stretta(testo, k), dove, alto, largo, **altro)


def cifre(q, colore, come, testo, dove, alto, pende=.14, largo=1, **altro):
    E, l = numero(testo, pende)
    if testo[0] == '1':  # l'uno e' piu' stretto: il secondo numero si avvicina
        E = np.concatenate([lati(*[stonda(g) for g in CIFRE['1']]), lati(*[stonda(g) for g in CIFRE[testo[1]]]) + (.55, 0)])
        E[..., 0] += pende * E[..., 1]
        l = 1.17 + pende
    q.dipingi(colore, come, (E - (l / 2, .5)) * (alto * largo, alto), dove=dove, **altro)


def targhetta(q, come, dove, largo, alto, **altro):  # rossa bordata di bianco
    q.dipingi(BIANCO, come, rett(largo, alto, .016), dove=dove, **altro)
    q.dipingi(TARGA, come, rett(largo - .014, alto - .014, .010), dove=dove, **altro)
    nome_(q, BIANCO, come, 'BT', dove, alto * .52, largo * .72, **altro)


def segno(q, colore, come, dove, alto, **altro):  # il segno nostro, di un colore solo
    strisce3(q, come, dove, alto, colori=(colore,) * 3, **altro)


def grandi(q):  # le grandi lettere, viste dall'alto
    for colore, lettere in ((ROSSO, ROSSE), (None, ARANCIO_)):
        for sopra, *giri in lettere:
            c = colore or (1, .565 - .05 * np.clip(giri[0][0][0], 0, 2), .085)
            q.dipingi(c, 'su_dav', lati(*[[(p[1], p[0]) for p in stonda(g)] for g in giri]), solo=q.z > sopra)


def corpo(P, testo, vista):
    q = Pelle(P)
    x, y, z = q.x, q.y, q.z
    ax = abs(x)
    q.C[:] = sfuma(y)
    SCRITTE = AMBRA if testo == '17' else BIANCO
    grandi(q)

    # dorso nero dalla presa d'aria alla pinna
    m = liscio(fra_punti(y, PRESA) - ax) * (y > -.60) * (y < 1.30) * (z > np.interp(y, [-.6, .2, .6, 1.3], [1.045, 1.03, .90, .68]))
    m = np.maximum(m, liscio(z - np.interp(y, [-.54, -.40, -.20, 0, .12, .30, .40], [1.050, 1.060, 1.064, 1.064, 1.064, 1.061, 1.040])) * (ax < .18) * (y > -.60) * (y < .40))  # fianchi della presa
    q.tinta(NERO_, m.astype(np.float32))
    if testo == '19':
        q.tinta(BIANCO, (m * liscio(-.10 - y)).astype(np.float32))

    # cofano: stemma, targhetta, numero, fascia
    s = np.array((.060, .024))
    q.dipingi(NERO_, 'su_dav', lati([(-.098, .020), (-.018, .010), (-.018, -.014), (-.058, -.006)]), dove=(0, -2.345))
    q.dipingi(NERO_, 'su_dav', lati([(.098, .020), (.018, .010), (.018, -.014), (.058, -.006)]), dove=(0, -2.345))
    q.dipingi(NERO_, 'su_dav', lati(cerchio(0, 0, .026)), dove=(0, -2.345))
    nome_(q, AMBRA, 'su_dav', 'B', (0, -2.345), .030, .04)
    targhetta(q, 'su_dav', (0, -2.170), .165, .165)
    q.dipingi(TARGA if testo == '19' else ROSSO, 'su_dav', rett(.350, .245), dove=(0, -1.765))
    cifre(q, BIANCO, 'su_dav', testo, (0, -1.765), .180)
    q.dipingi(BIANCO, 'su_dav', rett(.350, .100), dove=(0, -1.5925))
    strisce3(q, 'su_dav', (-.122, -1.5925), .050)  # in mezzo c'e' il gancio del cofano
    nome_(q, BLU, 'su_dav', 'BINOTTO', (.118, -1.5925), .034, .095)
    for c, l_ in ((.56, 1), (-.56, -1)):  # tondi di sicurezza accanto al parabrezza
        q.dipingi(BIANCO, 'su_dav', lati(cerchio(0, 0, .022)), dove=(l_ * .475, -.760), solo=z > .55)
        q.dipingi(TARGA, 'su_dav', lati(cerchio(0, 0, .019), cerchio(0, 0, .015)), dove=(l_ * .475, -.760), solo=z > .55)

    for come, l_ in (('sin', 1), ('des', -1)):
        lato = (x * l_ > .50) & (abs(leggi_fondo(FONDI[come], np.clip(y + 2.5, 0, 5.01), np.clip(z - .05, 0, 1.19)) - x) < .025)  # solo la pelle di fuori
        u = lambda v, l_=l_: v * l_
        # sotto al faro
        q.dipingi(ROSSO, come, lati([(u(a), b) for a, b in ((-2.060, .392), (-1.880, .402), (-1.905, .352), (-1.975, .340), (-1.995, .235), (-2.050, .235))]), solo=lato)
        nome_(q, BIANCO, come, 'SBINNO CORSA', (u(-1.915), .302), .020, .120, solo=lato)
        nome_(q, BIANCO, come, 'BINOTTO', (u(-1.915), .262), .022, .120, solo=lato)
        # fianco dietro alla ruota davanti
        q.dipingi(ROSSO_SCURO, come, lati([(u(a), b) for a, b in ((-.985, .185), (-.655, .185), (-.645, .395), (-.958, .395))]), solo=lato)
        cifre(q, BIANCO, come, testo, (u(-.808), .290), .168, solo=lato)
        # fiancata
        nome_(q, SCRITTE, come, 'BINOTTO', (u(.035), .462), .125, .68, solo=(x * l_ > .50))
        q.dipingi(GIALLO_, come, lati(cerchio(0, 0, .078)), dove=(u(1.215), .400), solo=lato)
        q.dipingi(TARGA, come, lati(cerchio(0, 0, .078), cerchio(0, 0, .066)), dove=(u(1.215), .400), solo=lato)
        nome_(q, TARGA, come, 'B', (u(1.215), .400), .075, .08, solo=lato)
        for a, p, la in ((.620, 'BINOTTOLAND', .160), (1.215, 'PLAYGROUND', .130)):
            nome_(q, BIANCO, come, p, (u(a), .248), .024, la, solo=lato)
        nome_(q, BIANCO, come, 'BINOTTO', (u(2.205), .520), .040, .190, solo=lato)
        nome_(q, BIANCO, come, 'PLAYGROUND', (u(2.205), .445), .026, .190, solo=lato)
        # tetto e dietro al finestrino
        alto_ = (x * l_ > .12) & (z > .70)
        nome_(q, BIANCO, come, 'SBINNO', (u(-.200), .992), .022, .130, solo=alto_)
        nome_(q, BIANCO, come, 'BINOTTO', (u(-.180), .964), .022, .160, solo=alto_)
        nome_(q, BIANCO, come, 'BINOTTO', (u(.560), .800), .034, .170, solo=alto_)
        segno(q, BIANCO, come, (u(.560), .850), .032, solo=alto_)
    return q


def altro(P, testo, vista):
    q = Pelle(P)
    S_ = AMBRA if testo == '17' else BIANCO
    l_ = 1 if vista.endswith('_s') else -1
    come = 'coda_s' if l_ > 0 else 'coda_d'
    if vista.startswith('den'):
        q.C[:] = sfuma(q.y)
        grandi(q)
        c, come = (ROSSO if testo == '17' else BIANCO), 'coda_d' if l_ > 0 else 'coda_s'  # si guarda dal centro dell'auto
        segno(q, c, come, (-l_ * -1.480, .618), .100)
        nome_(q, c, come, 'BINOTTO GT', (-l_ * -1.480, .538), .030, .26)
        return q
    if vista == 'fascia':
        q.C[:] = BIANCO if testo == '19' else sfuma(q.y)
        E, l = scritta('BINOTTOLAND')
        E = (E - (l / 2, .5)) * (.40 / l, .046)
        E[..., 1] += -.882 + .95 * E[..., 0] ** 2
        q.dipingi(NERO_ if testo == '19' else ROSSO, 'su_dav', E)
        return q
    q.C[:] = NERO_
    q.fibra(np.ones(len(q.x), np.float32))
    if vista == 'ala':
        for p, a in (('BINO', -.400), ('TTO', .360)):
            E, l = scritta(p)
            q.dipingi(S_, 'su_dav', (E - (l / 2, .5)) * (.235, .235), dove=(a, 2.315))
    elif vista.startswith('pin'):
        targhetta(q, come, (l_ * 1.215, .930), .140, .140)
        segno(q, S_, come, (l_ * 1.545, .935), .150)
        nome_(q, S_, come, 'BINOTTO GT', (l_ * 1.545, .822), .036, .36)
        nome_(q, BIANCO, come, 'SBINNO', (l_ * 1.900, 1.090), .018, .10)
    else:
        if testo == '19':
            q.dipingi(BIANCO, come, rett(.125, .125, .008), dove=(l_ * 2.335, .990))
            segno(q, NERO_, come, (l_ * 2.335, 1.010), .050)
            nome_(q, NERO_, come, 'BINOTTO', (l_ * 2.335, .956), .020, .10)
        else:
            nome_(q, AMBRA, come, 'SBINNO', (l_ * 2.300, .990), .050, .22)
    return q


def disegna(testo):
    A = np.full((LATO, LATO, 3), 90, np.uint8)
    s = LATO / 8192
    for p in PAROLE:
        scritta(p)  # le lettere si preparano prima: Blender si puo' usare da un filo solo

    def pezzo(k):
        n, r = k
        asse, verso, ua, va, u0, v0, lu, lv, px, py = VISTE[n]
        w, h, x0, y0 = int(lu * 1400 * s), int(lv * 1400 * s), round(px * s), round(py * s)
        v, u = np.meshgrid((np.arange(r, min(r + 160, h)) + .5) / K, (np.arange(w) + .5) / K, indexing='ij')
        k = len(v)
        u, v = u.ravel(), v.ravel()
        P = np.zeros((len(u), 3), np.float32)
        P[:, ua], P[:, va] = u + u0, v + v0
        P[:, asse] = leggi_fondo(FONDI[n], u, v) if n in FONDI else 1
        q = corpo(P, testo, n) if n in CORPO else altro(P, testo, n)
        A[y0 + r:y0 + r + k, x0:x0 + w] = (np.clip(q.C, 0, 1) * 255 + .5).astype(np.uint8).reshape(k, w, 3)
    with ThreadPoolExecutor(4) as fili:
        list(fili.map(pezzo, [(n, r) for n, v in VISTE.items() for r in range(0, int(v[7] * 1400 * s), 160)]))
    a, b, w, h = (round(v * s) for v in STRISCIA)
    A[b:b + h, a:a + w] = sfuma(np.linspace(-2.5, 2.52, w))[None] * 255 + .5
    a, b, w = (round(v * s) for v in PRESA_POSTO)
    A[b:b + w, a:a + w] = np.array(NERO_ if testo == '17' else BIANCO) * 255 + .5
    os.makedirs(CARTELLA_T, exist_ok=True)
    scrivi_png(os.path.join(CARTELLA_T, 'genesis-livrea-%s.png' % testo), A)


def fascia(R):  # la striscia fra il parabrezza e il tetto, che porta la scritta
    vecchia = bpy.data.objects.get('genesis_fascia')
    if vecchia:
        bpy.data.objects.remove(vecchia)
    giu = Vector((0, 0, -1))
    B = {}
    for n in ('genesis_vetro', 'genesis_pelle'):
        o = bpy.data.objects[n]
        co = leggi(o)[0] - (o.location.x, 0, 0)
        B[n] = BVHTree.FromPolygons(co.tolist(), [list(p.vertices) for p in o.data.polygons])
    tocca = lambda n, x, y: (lambda c: c[0].z if c[0] and c[0].z > .62 else None)(B[n].ray_cast(Vector((x, y, 3)), giu))
    X = np.linspace(0, .386, 78)  # oltre, vetro e montante si toccano gia'
    Q = []
    for x in X:
        v = []
        for y in np.arange(-.98, -.45, .002):  # il bordo del parabrezza: il primo vuoto
            if tocca('genesis_vetro', x, y) is None and v:
                break
            if tocca('genesis_vetro', x, y) is not None:
                v.append(y)
        r = next((y for y in np.arange(-.95, -.40, .002) if (tocca('genesis_pelle', x, y) or 0) > .80), None)
        if not v or r is None or r - max(v) < .004:
            break
        Q.append((x, max(v), tocca('genesis_vetro', x, max(v)), r, tocca('genesis_pelle', x, r)))
    Q = np.array(Q)
    Q = np.vstack([Q[:0:-1] * (-1, 1, 1, 1, 1), Q])
    for _ in range(3):
        Q[1:-1, 1:] = (Q[:-2, 1:] + 2 * Q[1:-1, 1:] + Q[2:, 1:]) / 4
    t = np.linspace(-.06, 1.06, 9)[:, None]
    V = np.concatenate([np.stack([Q[:, 0], Q[:, 1] + (Q[:, 3] - Q[:, 1]) * s, Q[:, 2] + (Q[:, 4] - Q[:, 2]) * s + .0012 + .0015 * s + .010 * max(s * (1 - s), 0)], 1) for s in t[:, 0]])
    n = len(Q)
    me = bpy.data.meshes.new('genesis_fascia')
    me.from_pydata(V.tolist(), [], [(j * n + i, j * n + i + 1, j * n + n + i + 1, j * n + n + i) for j in range(len(t) - 1) for i in range(n - 1)])
    me.shade_smooth()
    me.materials.append(bpy.data.materials['genesis_arancio'])
    o = bpy.data.objects.new('genesis_fascia', me)
    o.location.x = bpy.data.objects['genesis_pelle'].location.x
    R.objects.link(o)
    return Q


def stendi(o):  # ogni faccia va sul riquadro da dove si vede meglio
    me = o.data
    co, vi, no, mi, ce, fa = leggi(o)
    co, ce = co - (o.location.x, 0, 0), ce - (o.location.x, 0, 0)
    P = co[vi]
    ax, l_ = abs(ce[:, 0]), np.sign(ce[:, 0])
    uv = np.zeros((len(vi), 2), np.float32)

    def metti(n, quali):
        ua, va, u0, v0, lu, lv, px, py = VISTE[n][2:]
        t = quali[fa]
        uv[t, 0] = (px + np.clip(P[t, ua] - u0, .001, lu - .001) * 1400) / 8192
        uv[t, 1] = (py + np.clip(P[t, va] - v0, .001, lv - .001) * 1400) / 8192
    if o.name.startswith('genesis_fascia'):
        metti('fascia', np.ones(len(ce), bool))
    else:
        fibra = mi == 1
        voti = []
        for n in CORPO:
            asse, verso, ua, va, u0, v0 = VISTE[n][:6]
            voto = no[:, asse] * verso
            manca = np.zeros(len(ce))
            np.maximum.at(manca, fa, abs(leggi_fondo(FONDI[n], P[:, ua] - u0, P[:, va] - v0) - P[:, asse]))
            voto = voto - np.minimum(manca * 12, 1.5)
            if n == 'alto':  # i fianchi ripidi che dall'alto si vedono restano nel disegno
                voto = np.where((no[:, 2] > .12) & (manca < .07), np.maximum(voto, .06), voto)
            voti.append(voto - 1.5 * (ce[:, 1] > -1.9) if n == 'dav' else voto - 1.5 * (ce[:, 1] < 2.0) if n == 'die' else voto)
        voti = np.array(voti)
        scelta, perse = np.argmax(voti, 0), voti.max(0) < .05
        for k, n in enumerate(CORPO):
            metti(n, (scelta == k) & ~perse)
        a, b, w, h = STRISCIA
        t = perse[fa]
        uv[t, 0], uv[t, 1] = (a + np.clip((P[t, 1] + 2.5) / 5.02, .001, .999) * w) / 8192, (b + h / 2) / 8192
        a, b, w = PRESA_POSTO
        bocca = (perse & (ce[:, 1] < .05) & (ce[:, 1] > -.60) & (ce[:, 2] > 1.045) & (ax < .17))[fa]
        uv[bocca] = ((a + w / 2) / 8192, (b + w / 2) / 8192)
        base = ~fibra & (ce[:, 1] >= 0) & (ce[:, 1] < .30) & (ce[:, 2] > 1.10) & (ax < .08)  # base della telecamera
        uv[base[fa]] = ((VISTE['ala'][8] + 30) / 8192, (VISTE['ala'][9] + 15) / 8192)
        u0, v0, lu, lv = VISTE['den_s'][4:8]
        dentro = (no[:, 0] * l_ < -.45) & (ce[:, 1] > u0) & (ce[:, 1] < u0 + lu) & (ce[:, 2] > v0) & (ce[:, 2] < v0 + lv) & (ax > .45) & (ax < .72)
        metti('den_s', dentro & (l_ > 0))
        metti('den_d', dentro & (l_ < 0))
        # pezzi in fibra con le scritte: pinna, paratie, ala
        pinna = fibra & (ax < .07) & (ce[:, 2] > .70) & (ce[:, 1] < 2.08) & (abs(no[:, 0]) > .4)
        paratia = fibra & (ax > .905) & (no[:, 0] * l_ > .4)
        ala = fibra & (ax < .93) & (ce[:, 1] > 2.165) & (ce[:, 2] > .895) & (no[:, 2] > .25) & ~pinna
        for n, quali in (('pin_s', pinna & (no[:, 0] > 0)), ('pin_d', pinna & (no[:, 0] < 0)), ('par_s', paratia & (l_ > 0)), ('par_d', paratia & (l_ < 0)), ('ala', ala)):
            metti(n, quali)
        me.polygons.foreach_set('material_index', np.where(fibra & ~(pinna | paratia | ala), 1, 0).astype(np.int32))
    strato = strato_livrea(me)
    strato.data.foreach_set('uv', uv.ravel())
    strato.active = strato.active_render = True


def alette(o):  # le quattro alette sul muso prendono un posto loro fra i materiali
    me = o.data
    co, vi, no, mi, ce, fa = leggi(o)
    co, ce = co - (o.location.x, 0, 0), ce - (o.location.x, 0, 0)
    _, pari = np.unique(np.round(co, 4), axis=0, return_inverse=True)
    fuori = (abs(co[:, 0]) < .78) | (co[:, 1] > -1.975) | (co[:, 2] < .205) | (co[:, 2] > .385)
    libero = ~np.bincount(pari.ravel(), fuori).astype(bool)
    v = pari.ravel()[vi]
    for _ in range(400):  # un pezzo che tocca fuori dalla scatola non e' un'aletta
        f = np.ones(len(ce), bool)
        np.logical_and.at(f, fa, libero[v])
        nuovo = libero.copy()
        np.logical_and.at(nuovo, v, f[fa])
        if (nuovo == libero).all():
            break
        libero = nuovo
    if len(me.materials) < 2:
        me.materials.append(me.materials[0])
    me.polygons.foreach_set('material_index', f.astype(np.int32))
    return int(f.sum())


def livrea(testo):
    nome = 'genesis_livrea_' + testo
    vecchio = bpy.data.materials.get(nome)
    if vecchio:
        bpy.data.materials.remove(vecchio)
    m = bpy.data.materials['genesis_arancio'].copy()
    m.name = nome
    nodi = m.node_tree.nodes
    for n in [n for n in nodi if n.name.startswith('magma')]:
        nodi.remove(n)
    im = bpy.data.images.get('genesis-livrea-' + testo)
    if im:
        bpy.data.images.remove(im)
    im = bpy.data.images.load(os.path.join(CARTELLA_T, 'genesis-livrea-%s.png' % testo))
    im.name = 'genesis-livrea-' + testo
    t = nodi.new('ShaderNodeTexImage')
    t.image, t.location = im, (-500, 0)
    nodi.active = t
    m.node_tree.links.new(t.outputs['Color'], next(n for n in nodi if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'])
    return m


def misura():  # profondita' della pelle in ogni riquadro, per sapere dove cade ogni punto del disegno
    o = bpy.data.objects['genesis_pelle']
    dx, o.location.x = o.location.x, 0
    bpy.context.view_layer.update()
    for n in CORPO:
        if n not in FONDI:
            FONDI[n] = fondale(n, [o], {'genesis_arancio'})
    if 'den_s' not in FONDI:  # i fianchi interni si guardano da vicino, dal canale accanto alla ruota
        co = leggi(o)[0]
        B = BVHTree.FromPolygons(co.tolist(), [list(p.vertices) for p in o.data.polygons])
        for n, l_ in (('den_s', 1), ('den_d', -1)):
            u0, v0, lu, lv = VISTE[n][4:8]
            D = np.array([[(lambda c: c[0].x if c[0] and abs(c[0].x) < .75 else np.nan)(B.ray_cast(Vector((l_ * .44, u0 + i * GRIGLIA_M, v0 + j * GRIGLIA_M)), Vector((l_, 0, 0)))) for i in range(int(lu / GRIGLIA_M) + 1)] for j in range(int(lv / GRIGLIA_M) + 1)])
            for r in D:
                if np.isnan(r).all():
                    r[:] = l_ * .60
                r[:] = np.interp(np.arange(len(r)), np.flatnonzero(~np.isnan(r)), r[~np.isnan(r)])
            FONDI[n] = D
    o.location.x = dx
    bpy.context.view_layer.update()


def vesti(o, M, bianca):  # colori legati all'oggetto: le due auto usano la stessa forma
    b = o.name.split('.')[0].removesuffix('_19')
    if b in ('genesis_pelle', 'genesis_fascia'):
        posti = {0: M}
    elif b == 'genesis_carbonio':
        posti = {1: bianca}
    else:
        return
    for i, m in posti.items():
        o.material_slots[i].link = 'OBJECT'
        o.material_slots[i].material = m


def prepara(accanto=2.6):
    R = bpy.data.collections['GENESIS_nostra']
    fascia(R)
    stendi(bpy.data.objects['genesis_pelle'])
    stendi(bpy.data.objects['genesis_fascia'])
    alette(bpy.data.objects['genesis_carbonio'])
    bianca = bpy.data.materials.get('genesis_bianco') or bpy.data.materials['genesis_carbonio'].copy()
    bianca.name = 'genesis_bianco'
    b = next(n for n in bianca.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (.80, .80, .80, 1)
    bianca.diffuse_color = (.80, .80, .80, 1)
    M17, M19 = livrea('17'), livrea('19')
    c = bpy.data.collections.get('GENESIS_19') or bpy.data.collections.new('GENESIS_19')
    for o in list(c.objects):
        bpy.data.objects.remove(o)
    if 'GENESIS_19' not in bpy.context.scene.collection.children:
        bpy.context.scene.collection.children.link(c)
    for o in list(R.objects):
        d = o.copy()
        d.name = o.name.split('.')[0] + '_19'
        c.objects.link(d)
        d.location.x += accanto
        vesti(o, M17, bpy.data.materials['genesis_carbonio'])
        vesti(d, M19, bianca)
    bpy.context.view_layer.update()
    return {'17': len(R.objects), '19': len(c.objects)}
