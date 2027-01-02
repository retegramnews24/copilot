# Cadillac V-Series.R, livree 12 e 38 del WEC 2026. Si lancia dopo cadillac_build.py: non cambia la forma, aggiunge solo la fascia nera in cima al parabrezza.
# Contorni letti dalle foto ufficiali 2026 riportate sulla pelle. Le due auto hanno lo stesso disegno: cambiano il numero e il colore di specchi,
# bordo della pinna e paratie (rossi sulla 12; specchi neri e bordi gialli sulla 38). Niente marchi: al loro posto i nomi nostri.
#   misura()    disegna('12')  rifa' textures/cadillac-livrea-12.png    prepara()  veste la nostra auto (12) e affianca la 38
# x positivo = sinistra, y negativo = davanti. Attrezzi comuni da gt_livree.py, valkyrie_livree.py e genesis_livree.py, che devono stare nella cartella accanto.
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
prendi('valkyrie_livree.py', {'fra_punti', 'stonda', '_scritte', 'scritta', 'stretta', 'Pelle', 'strato_livrea'})
prendi('genesis_livree.py', {'nome_', 'segno'})

# nome -> (asse guardato, verso di chi guarda, asse u, asse v, inizio u, inizio v, largo m, alto m, posto x, posto y, punti per metro)
VISTE = {
    'sin': (0, 1, 1, 2, -2.50, .05, 5.02, 1.20, 0, 0, 1400),
    'des': (0, -1, 1, 2, -2.50, .05, 5.02, 1.20, 0, 1690, 1400),
    'alto': (2, 1, 1, 0, -2.50, -1.03, 5.02, 2.06, 0, 3390, 1400),
    'dav': (1, -1, 0, 2, -1.03, .05, 2.06, .72, 0, 6290, 1400),
    'die': (1, 1, 0, 2, -1.03, .10, 2.06, .72, 2900, 6290, 1400),
    'pin_s': (0, 1, 1, 2, .30, .45, 2.25, .72, 0, 7310, 1200),
    'pin_d': (0, -1, 1, 2, .30, .45, 2.25, .72, 3160, 7310, 1200),
    'ala': (2, 1, 0, 1, -.90, 2.20, 1.80, .33, 5800, 6290, 1300),
    'int_s': (0, -1, 1, 2, -2.00, .40, 4.46, .55, 5800, 6730, 500),  # fianchi interni dei parafanghi, guardati dal centro
    'int_d': (0, 1, 1, 2, -2.00, .40, 4.46, .55, 5800, 7015, 500),
    'cen_s': (0, 1, 1, 2, -1.35, .50, 3.30, .76, 6320, 7310, 500),  # fianchi dell'abitacolo e del dorso, nascosti dai parafanghi
    'cen_d': (0, -1, 1, 2, -1.35, .50, 3.30, .76, 6320, 7700, 500),
    'fascia': (2, 1, 0, 1, -.45, -1.08, .90, .44, 7040, 2400, 1250),
    'par_s': (0, 1, 1, 2, 2.18, .30, .38, .88, 7040, 0, 1250),
    'par_d': (0, -1, 1, 2, 2.18, .30, .38, .88, 7040, 1120, 1250),
}
CORPO = ('sin', 'des', 'alto', 'dav', 'die')
NASCOSTI = ('int_s', 'int_d', 'cen_s', 'cen_d')
TINTE_POSTO = (7540, 0, 60)  # quadretti di tinta unita, uno sotto l'altro
ORO, PERLA, NERO_, BIANCO = (.800, .712, .602), (.86, .865, .86), (.026, .027, .030), (.93, .93, .925)
ROSSO, GIALLO_, BLU, GRIGIO, VIOLA = (.80, .045, .095), (.94, .66, .05), (.055, .065, .40), (.62, .62, .63), (.33, .29, .33)
SEGNALE, CIANO, INCHIOSTRO = (.93, .20, .05), (.10, .62, .78), (.085, .085, .09)
TINTE = [ORO, PERLA, NERO_, ROSSO, GIALLO_, BIANCO]
BORDI = {'12': ROSSO, '38': GIALLO_}
SPECCHI = {'12': ROSSO, '38': NERO_}
CIFRE = {  # cifre squadrate con gli angoli tagliati, larghe .62 e alte 1
    '1': ([(.10, 0), (.56, 0), (.56, .17), (.44, .17), (.44, 1), (.24, 1), (.06, .84), (.06, .74), (.22, .74), (.22, .17), (.10, .17)],),
    '2': ([(0, 0), (.64, 0), (.64, .19), (.25, .19), (.25, .34), (.55, .47), (.64, .58), (.64, .88), (.53, 1), (.11, 1), (0, .88), (0, .66), (.22, .66), (.22, .81), (.42, .81), (.42, .62), (.09, .47), (0, .36)],),
    '3': ([(.11, 0), (.53, 0), (.64, .12), (.64, .43), (.57, .51), (.64, .59), (.64, .88), (.53, 1), (.11, 1), (0, .88), (0, .68), (.22, .68), (.22, .81), (.42, .81), (.42, .60), (.20, .60), (.20, .42), (.42, .42), (.42, .19), (.22, .19), (.22, .32), (0, .32), (0, .12)],),
    '8': ([(.11, 0), (.53, 0), (.64, .12), (.64, .43), (.57, .51), (.64, .59), (.64, .88), (.53, 1), (.11, 1), (0, .88), (0, .59), (.07, .51), (0, .43), (0, .12)], [(.22, .19), (.42, .19), (.42, .42), (.22, .42)], [(.22, .60), (.42, .60), (.42, .81), (.22, .81)]),
}
PAROLE = ('BINOTTO', 'BINOTTOLAND', 'PLAYGROUND', 'SBINNO', 'BINOTTO GT', 'BINO', 'TTO', 'BT', 'B')

# y -> misura
DORSO = [(0, .302), (.23, .262), (.51, .233), (.84, .178), (1.12, .122), (1.39, .094), (1.85, .075), (2.30, .075)]  # mezza larghezza del nero sul dorso
CABINA = [(-1.10, .440), (-1.00, .455), (-.90, .470), (-.75, .488), (-.60, .494), (.20, .494)]  # mezza larghezza del nero dell'abitacolo
CRESTA = [(-.75, .875), (-.40, .842), (0, .830), (.40, .835), (.80, .875), (1.00, .905), (1.40, .93)]  # dove il fianco perla lascia il posto all'oro
PIEDE = [(.30, .66), (.60, .645), (.80, .635), (1.00, .612), (1.20, .575), (1.50, .530), (1.80, .530), (2.00, .570), (2.30, .590)]  # piede del parafango dietro
SU_ROSSO = [(-.86, .530), (-.627, .511), (-.584, .427), (-.365, .408), (0, .401), (.365, .408), (.584, .427), (.627, .511), (.86, .530)]  # fascia del muso
GIU_ROSSO = [(-.86, .470), (-.79, .411), (-.65, .363), (-.39, .351), (0, .322), (.39, .351), (.65, .363), (.79, .411), (.86, .470)]

_piano = Pelle.piano
Pelle.piano = lambda q, come: (q.x, q.z, q.y < -1.5) if come == 'dav' else _piano(q, come)


def c(px, py):  # punti letti sulla foto raddrizzata dall'alto -> (x, y)
    return 1 - py / 900, px / 900 - 2.5


# strisce attorno al parabrezza: le due parti non sono uguali
STRISCE = [
    (BIANCO, [(272, 650), (283, 618), (310, 602), (520, 528), (812, 448), (857, 520), (938, 574), (918, 592), (1012, 722), (1040, 770), (1110, 790), (1110, 990), (1040, 1000), (1012, 1040), (900, 1190), (860, 1222), (805, 1308), (540, 1245), (312, 1163), (284, 1146), (272, 1110)]),
    (NERO_, [(693, 312), (740, 382), (775, 440), (815, 458), (857, 520), (938, 574), (918, 592), (1012, 722), (1040, 770), (1120, 790), (1330, 560), (1560, 560), (1545, 390), (1482, 283), (1300, 268)]),
    (NERO_, [(1120, 1000), (1040, 1000), (1012, 1040), (900, 1190), (860, 1222), (800, 1312), (760, 1378), (685, 1482), (740, 1510), (1230, 1500), (1330, 1410), (1522, 1408), (1552, 1342), (1540, 1230)]),
    (NERO_, [(1012, 722), (985, 800), (977, 900), (985, 1000), (1012, 1040), (1130, 1040), (1130, 722)]),  # base del tergicristallo
    (BLU, [(693, 312), (850, 313), (907, 350), (890, 376), (738, 382)]),
    (GIALLO_, [(950, 306), (1262, 268), (1292, 282), (1066, 368)]),
    (GIALLO_, [(1128, 408), (1212, 352), (1330, 318), (1482, 284), (1490, 308), (1340, 345), (1225, 380), (1150, 424)]),
    (VIOLA, [(1165, 448), (1235, 396), (1345, 358), (1500, 330), (1540, 388), (1350, 418), (1262, 458), (1200, 466)]),
    (GRIGIO, [(776, 440), (962, 388), (1003, 412), (800, 452)]),
    (ROSSO, [(845, 496), (1010, 462), (1026, 508), (874, 530)]),
    (ROSSO, [(905, 544), (1040, 508), (1262, 452), (1278, 482), (1045, 556), (938, 574)]),
    (ROSSO, [(893, 1190), (1208, 1226), (1142, 1277), (860, 1228)]),
    (ROSSO, [(858, 1234), (1022, 1264), (1000, 1301), (830, 1275)]),
    (GRIGIO, [(805, 1318), (1000, 1346), (985, 1376), (787, 1357)]),
    (BLU, [(758, 1382), (1000, 1386), (960, 1440), (706, 1452)]),
    (GIALLO_, [(1333, 1308), (1552, 1344), (1546, 1352), (1326, 1328)]),
    (VIOLA, [(1324, 1346), (1536, 1380), (1522, 1408), (1318, 1372)]),
]


def puntini(q, colore, t, a, b, passo=.0105):  # sfumatura a puntini: t = quanto colore, da 0 a 1
    t = np.clip(np.asarray(t, float), 0, 1)
    i = np.flatnonzero(t > 0)
    if not len(i):
        return
    a, b, t = a[i] / passo, b[i] / (passo * .866), t[i]
    r = np.full(len(i), 9.)
    for k in (0, 1):  # le due righe vicine, sfalsate
        j = np.floor(b) + k
        da = a - .5 * (j % 2)
        r = np.minimum(r, np.hypot(da - np.round(da), (b - j) * .866))
    m = np.zeros(len(q.x), np.float32)
    m[i] = np.where(t >= .999, 1, np.clip((.62 * np.sqrt(t) - r) * passo * K + .5, 0, 1))
    q.tinta(colore, m)


def cifre(q, colore, come, testo, dove, alto, orlo=None, **altro):
    E = np.concatenate([lati(*CIFRE[n]) + (i * .74, 0) for i, n in enumerate(testo)])
    E = (E - (.69, .5)) * alto
    if orlo is not None:
        for g in np.linspace(0, 2 * np.pi, 12, endpoint=False):
            q.dipingi(orlo, come, E + (.0045 * math.cos(g), .0045 * math.sin(g)), dove=dove, **altro)
    q.dipingi(colore, come, E, dove=dove, **altro)


def targa(q, come, dove, largo, alto, fondo, scritto, orlo=None, **altro):
    if orlo is not None:
        q.dipingi(orlo, come, rett(largo, alto, .012), dove=dove, **altro)
    q.dipingi(fondo, come, rett(largo - (.012 if orlo is not None else 0), alto - (.012 if orlo is not None else 0), .009), dove=dove, **altro)
    nome_(q, scritto, come, 'BT', dove, alto * .55, largo * .74, **altro)


def corpo(P, testo, vista):
    q = Pelle(P)
    x, y, z = q.x, q.y, q.z
    ax = abs(x)
    q.C[:] = ORO
    dietro = vista in ('alto', 'dav', 'die')
    u_, v_ = (x, y) if dietro else (y, z)
    cresta, piede = np.interp(y, *zip(*CRESTA)), np.interp(y, *zip(*PIEDE))

    # fianco perla, fino alla cresta del parafango
    fianco = np.maximum(liscio(ax - cresta) * (z < .80), liscio(.455 - z) * (ax > .50) * (y < 1.33)) * liscio(y - np.interp(z, [.197, .456, .52], [-.17, -.48, -.69]))
    q.tinta(PERLA, fianco.astype(np.float32))
    # parafango dietro: nero a puntini
    da, a = np.interp(z, [.25, .40, .60, .75, .85], [1.15, 1.10, .85, .68, .60]), np.interp(z, [.25, .40, .60, .75, .85], [1.37, 1.34, 1.27, 1.17, 1.08])
    fuori = (y - da) / (a - da)
    sopra = (y - .50) / .42
    dentro = (y - .45) / .32
    t = np.where(ax > cresta - .02, fuori, np.where(ax > piede + .06, sopra, dentro))
    puntini(q, NERO_, np.where((ax > piede - .004) & (y > .30), t, 0), u_, v_)
    q.tinta(NERO_, (liscio(ax - piede) * (y > 1.37)).astype(np.float32))
    q.tinta(NERO_, (liscio(ax - .605) * (y > 2.13)).astype(np.float32))

    # minigonna in carbonio
    gonna = liscio(np.interp(y, [-1.12, -.40, .30, .55, 1.20], [.190, .194, .206, .2165, .2175]) + .040 * ((ax < .955) & (y > -.45) & (y < 1.30)) - z) * (y > -1.13) * (y < 1.335) * (ax > .55)
    # fascia rossa del muso e cornici delle griglie
    m = liscio(np.interp(x, *zip(*SU_ROSSO)) - z) * liscio(z - np.interp(x, *zip(*GIU_ROSSO))) * (y < -2.165) * (ax < .86)
    q.tinta(ROSSO, m.astype(np.float32))

    # contorno nero delle aperture sopra le ruote davanti
    m = liscio(y - np.interp(ax, [.645, .78, .95], [-1.735, -1.77, -1.84])) * liscio(np.interp(ax, [.64, .69, .83, .97], [-1.02, -1.056, -1.170, -1.244]) - y)
    q.tinta(NERO_, (m * (ax > .645) * (ax < .945) * (z > .55)).astype(np.float32))
    for colore, P_ in STRISCE:
        q.dipingi(colore, 'su_dav', lati([c(*p) for p in P_]), solo=(z > .40) & (y < -.75))
    # abitacolo e dorso neri
    cab = liscio(np.interp(y, *zip(*CABINA)) - ax) * (z > .56) * (y > -1.06)
    q.tinta(NERO_, (cab * ((y <= .03) & ((y > -.79) | (ax < .44)))).astype(np.float32))
    puntini(q, NERO_, np.where((y > .03) & (ax < .494) & (z > .60), 1 - (y - .03) / .17, 0), u_, v_)
    dorso = liscio(fra_punti(y, DORSO) - ax) * (y > 0)
    q.tinta(NERO_, dorso.astype(np.float32))
    # bocche sul dorso
    for l_ in (1, -1):
        q.dipingi(NERO_, 'su_dav', lati(stonda([(l_ * a, b, .05) for a, b in ((.345, .925), (.455, .985), (.475, 1.20), (.455, 1.50), (.375, 1.82), (.262, 1.80), (.245, 1.50), (.272, 1.20), (.305, 1.00))])))

    # cofano
    q.dipingi(GIALLO_, 'su_dav', rett(.600, .043), dove=(0, -2.128))
    nome_(q, INCHIOSTRO, 'su_dav', 'BINOTTO', (0, -2.003), .135, .600)
    q.dipingi(ROSSO, 'su_dav', rett(.354, .250, .008), dove=(.008, -1.743))
    cifre(q, BIANCO, 'su_dav', testo, (.008, -1.742), .190, INCHIOSTRO)
    q.dipingi((.80, .80, .815), 'su_dav', rett(.354, .088, .010), dove=(.008, -1.572))
    nome_(q, CIANO, 'su_dav', 'BINOTTOLAND', (.008, -1.572), .032, .29)
    segno(q, INCHIOSTRO, 'su_dav', (0, -2.370), .050, solo=z > .40)
    nome_(q, BIANCO, 'dav', 'BINOTTO', (0, .362), .036, .20, solo=y < -2.30)
    targa(q, 'su_dav', (-.425, -1.822), .150, .150, ROSSO, BIANCO)
    targa(q, 'su_dav', (.470, -1.840), .158, .158, ORO, ROSSO, ROSSO)
    for l_ in (1, -1):
        nome_(q, INCHIOSTRO, 'su_dav', 'BINOTTO', (l_ * .700, -2.195), .030, .165, giro=l_ * 21, solo=z > .45)
        # maniglie di servizio, bordate d'arancio
        for X, Y, l, a in ((.800, -1.112, .084, .156), (.600, .440, .064, .158)) if vista != 'cella' else ():
            q.dipingi(SEGNALE, 'su_dav', rett(l, a, .012), dove=(l_ * X, Y), solo=z > .45)
            q.dipingi(NERO_, 'su_dav', rett(l - .022, a - .022, .006), dove=(l_ * X, Y), solo=z > .45)
    nome_(q, BIANCO, 'su_dav', testo if testo == '12' else '38', (.645, -1.480), .030, .05, solo=z > .5)

    for come, l_, sposta in (('sin', 1, -.115), ('des', -1, 0)):
        pelle = abs(leggi_fondo(FONDI[come], np.clip(y + 2.5, 0, 5.01), np.clip(z - .05, 0, 1.19)) - x) < .025
        lato = (x * l_ > .50) & pelle  # solo la pelle di fuori
        dipingi = lambda colore, P_, solo=lato, come=come, l_=l_: q.dipingi(colore, come, lati([(a * l_, b) for a, b in P_]), solo=solo)
        # davanti alla ruota
        dipingi(ROSSO, [(-2.13, .509), (-1.78, .509), (-1.78, .352), (-2.13, .352)])
        nome_(q, BIANCO, come, 'BINOTTO', (-l_ * 1.985, .430), .036, .185, solo=lato)
        nome_(q, INCHIOSTRO, come, 'SBINNO', (-l_ * 1.985, .320), .024, .150, solo=lato)
        dipingi(BLU, [(-2.19, .190), (-1.845, .194), (-1.845, .130), (-2.19, .126)])
        nome_(q, BIANCO, come, 'PLAYGROUND', (-l_ * 2.000, .160), .030, .24, solo=lato)
        # dietro alla ruota: numero, targhetta, punta nera
        tutto = x * l_ > .50  # anche dove la punta passa dietro al parafango
        dipingi(NERO_, [(-.733, .456), (-.480, .462), (-.170, .200), (-.470, .180)], tutto)
        q.tinta(NERO_, (tutto & ~pelle & (y > -.80) & (y < -.45) & (z < .47)).astype(np.float32))
        dipingi(ROSSO, [(-1.16, .463), (-.758, .463), (-.758, .15), (-1.16, .15)])
        cifre(q, BIANCO, come, testo, (-l_ * .944, .325), .200, INCHIOSTRO, solo=lato)
        q.dipingi(SEGNALE, come, lati(cerchio(0, 0, .044)), dove=(-l_ * .988, .514), solo=(x * l_ > .90))
        q.dipingi(NERO_, come, lati(cerchio(0, 0, .034)), dove=(-l_ * .988, .514), solo=(x * l_ > .90))
        targa(q, come, (-l_ * .652, .285), .190, .160, BIANCO, ROSSO, ROSSO, solo=lato)
        # fiancata
        s_ = l_ * sposta
        dipingi(NERO_, [(-.17, .325), (.18 + sposta * .3, .325), (.235 + sposta * .3, .10), (-.17, .10)], tutto)
        dipingi(GIALLO_, [(-.055 + sposta, .345), (.718 + sposta, .379), (.726 + sposta, .322), (-.040 + sposta, .296)])
        nome_(q, INCHIOSTRO, come, 'BINOTTO', (l_ * .300 + s_, .492), .190, .800, giro=2.2 * l_, solo=lato)
        dipingi(GIALLO_, [(.855 + sposta, .628), (1.215 + sposta, .641), (1.222 + sposta, .543), (.862 + sposta, .533)])
        nome_(q, ROSSO, come, 'PLAYGROUND', (l_ * 1.038 + s_, .586), .052, .310, giro=2.2 * l_, solo=lato)
        # dietro alla cabina e dietro alla ruota
        targa(q, come, (l_ * .565, .872), .150, .140, ROSSO, BIANCO, solo=(x * l_ > .12) & (z > .70))
        nome_(q, BIANCO, come, 'BINOTTO', (l_ * 2.110, .640), .056, .320, solo=lato)
        q.dipingi(SEGNALE, come, rett(.110, .042, .012), dove=(l_ * 2.010, .717), solo=lato)
        q.dipingi(NERO_, come, rett(.088, .024, .006), dove=(l_ * 2.010, .717), solo=lato)
        nome_(q, BIANCO, come, 'SBINNO', (-l_ * .215, .985), .024, .130, solo=(x * l_ > .12) & pelle)
    q.fibra(gonna.astype(np.float32))
    return q


def altro(P, testo, vista):
    q = Pelle(P)
    x, y, z = q.x, q.y, q.z
    l_ = 1 if vista.endswith('_s') else -1
    come = 'coda_s' if l_ > 0 else 'coda_d'
    q.C[:] = NERO_
    if vista == 'fascia':
        E, l = scritta('BINOTTOLAND')
        E = (E - (l / 2, .5)) * (.64 / l, .046)
        E[..., 1] += -.935 + 1.55 * E[..., 0] ** 2
        q.dipingi(BIANCO, 'su_dav', E)
        return q
    q.fibra(np.ones(len(x), np.float32))
    if vista == 'ala':
        for p, a in (('BINO', -.440), ('TTO', .440)):
            E, l = scritta(p)
            q.dipingi(BIANCO, 'su_dav', (E - (l / 2, .5)) * (.70 / l, .200), dove=(a, 2.400))
    elif vista.startswith('pin'):
        striscia = lambda colore, P_: q.dipingi(colore, come, lati([(a * l_, b) for a, b in P_]))
        striscia(GIALLO_, [(.90, 1.040), (1.330, 1.040), (1.425, .977), (.90, .977)])
        striscia(VIOLA, [(1.10, .948), (1.460, .948), (1.560, .882), (1.10, .882)])
        striscia(ROSSO, [(1.473, 1.040), (2.037, 1.040), (2.187, .942), (1.624, .942)])
        striscia(VIOLA, [(1.690, .913), (1.990, .913), (2.060, .866), (1.760, .866)])
        striscia(GIALLO_, [(1.16, .858), (1.635, .858), (1.700, .805), (1.16, .805)])
        striscia(BLU, [(1.822, .842), (2.092, .842), (2.092, .760), (1.930, .760)])
        q.fibra((np.clip(1 - (y - .90) / .24, 0, 1) * (z > .96) + np.clip(1 - (y - 1.10) / .20, 0, 1) * (z < .96)).clip(0, 1))  # a sinistra le strisce nascono dal carbonio
        nome_(q, BIANCO, come, 'BINOTTO', (l_ * 1.700, 1.092), .072, .64)
        q.tinta(BORDI[testo], liscio(z - 1.139))
        q.tinta(NERO_, (liscio(1.030 - y) * liscio(.99 - z)).astype(np.float32))
    else:
        nome_(q, BIANCO, come, 'SBINNO', (l_ * 2.372, .905), .036, .190)
        segno(q, BIANCO, come, (l_ * 2.385, 1.085), .034)
        q.tinta(BORDI[testo], np.maximum(liscio(z - 1.132), liscio(2.222 + (z - .785) * .241 - y) * (z > .80)).astype(np.float32))
    return q


def disegna(testo):
    A = np.full((LATO, LATO, 3), 90, np.uint8)
    s = LATO / 8192
    for p in PAROLE + ('12', '38'):
        scritta(p)  # le lettere si preparano prima: Blender si puo' usare da un filo solo

    def pezzo(k):
        n, r = k
        asse, verso, ua, va, u0, v0, lu, lv, px, py, pm = VISTE[n]
        w, h, x0, y0 = int(lu * pm * s), int(lv * pm * s), round(px * s), round(py * s)
        v, u = np.meshgrid((np.arange(r, min(r + 160, h)) + .5) / pm / s, (np.arange(w) + .5) / pm / s, indexing='ij')
        k = len(v)
        u, v = u.ravel(), v.ravel()
        P = np.zeros((len(u), 3), np.float32)
        P[:, ua], P[:, va] = u + u0, v + v0
        P[:, asse] = leggi_fondo(FONDI[n], u, v) if n in FONDI else 1
        q = corpo(P, testo, n) if n in CORPO + NASCOSTI else altro(P, testo, n)
        A[y0 + r:y0 + r + k, x0:x0 + w] = (np.clip(q.C, 0, 1) * 255 + .5).astype(np.uint8).reshape(k, w, 3)
    with ThreadPoolExecutor(4) as fili:
        list(fili.map(pezzo, [(n, r) for n, v in VISTE.items() for r in range(0, int(v[7] * v[10] * s), 160)]))
    a, b, w = TINTE_POSTO
    for i, t in enumerate(TINTE + [SPECCHI[testo], BORDI[testo]]):
        A[round((b + i * w) * s):round((b + i * w + w) * s), round(a * s):round((a + w) * s)] = np.array(t) * 255 + .5
    os.makedirs(CARTELLA_T, exist_ok=True)
    scrivi_png(os.path.join(CARTELLA_T, 'cadillac-livrea-%s.png' % testo), A)


def sposta(dx=None):  # le misure si prendono con l'auto al centro: la porta li', poi la rimette dov'era
    O = bpy.data.collections['CADILLAC_nostra'].objects
    prima = bpy.data.objects['cadillac_pelle'].location.x
    for o in O:
        o.location.x += (0 if dx is None else dx) - prima
    bpy.context.view_layer.update()
    return prima


def misura():  # profondita' della pelle in ogni riquadro, per sapere dove cade ogni punto del disegno
    dx = sposta()
    O = [bpy.data.objects['cadillac_pelle'], bpy.data.objects['cadillac_pannello']]
    for n in CORPO:
        if n not in FONDI:
            FONDI[n] = fondale(n, O, {'cadillac_oro', 'cadillac_pannello'})
    if 'int_s' not in FONDI:
        co = leggi(O[0])[0]
        B = BVHTree.FromPolygons(co.tolist(), [list(p.vertices) for p in O[0].data.polygons])
        da_dentro = lambda y: np.interp(y, [-2, -1.1, -.6, 0, .6, .8, 1.5, 2.4], [.36, .45, .53, .53, .59, .57, .47, .50])
        da_fuori = lambda y: np.interp(y, [-1.35, -.9, -.6, .6, .8, 1.5, 1.95], [.50, .53, .56, .58, .56, .45, .44])
        for n in NASCOSTI:
            u0, v0, lu, lv = VISTE[n][4:8]
            l_, verso = (1 if n.endswith('_s') else -1), (1 if n.startswith('int') else -1)
            da = da_dentro if verso > 0 else da_fuori
            D = np.array([[(lambda q: q[0].x if q[0] else np.nan)(B.ray_cast(Vector((l_ * da(u0 + i * GRIGLIA_M), u0 + i * GRIGLIA_M, v0 + j * GRIGLIA_M)), Vector((l_ * verso, 0, 0)))) for i in range(int(lu / GRIGLIA_M) + 1)] for j in range(int(lv / GRIGLIA_M) + 1)])
            for r in D:
                buoni = np.flatnonzero(~np.isnan(r))
                r[:] = np.interp(np.arange(len(r)), buoni, r[buoni]) if len(buoni) else l_ * .6
            FONDI[n] = D
    sposta(dx)


def isole(co, vi, fa, nf):  # a quale pezzo staccato appartiene ogni faccia
    _, pari = np.unique(np.round(co, 4), axis=0, return_inverse=True)
    v = pari.ravel()[vi]
    etichetta = np.arange(pari.max() + 1)
    while True:
        f = np.full(nf, len(etichetta))
        np.minimum.at(f, fa, etichetta[v])
        nuova = etichetta.copy()
        np.minimum.at(nuova, v, f[fa])
        nuova = nuova[nuova]
        if (nuova == etichetta).all():
            return f
        etichetta = nuova


def stendi(o):  # ogni faccia va sul riquadro da dove si vede meglio
    me = o.data
    co, vi, no, mi, ce, fa = leggi(o)
    P = co[vi]
    ax, l_ = abs(ce[:, 0]), np.where(ce[:, 0] < 0, -1, 1)
    uv = np.zeros((len(vi), 2), np.float32)
    nome = o.name.split('.')[0]

    def metti(n, quali):
        ua, va, u0, v0, lu, lv, px, py, pm = VISTE[n][2:]
        t = quali[fa]
        uv[t, 0] = (px + np.clip(P[t, ua] - u0, .001, lu - .001) * pm) / 8192
        uv[t, 1] = (py + np.clip(P[t, va] - v0, .001, lv - .001) * pm) / 8192

    def tinta(i, quali):
        a, b, w = TINTE_POSTO
        uv[quali[fa]] = ((a + w / 2) / 8192, (b + (i + .5) * w) / 8192)
    tutte = np.ones(len(ce), bool)
    lamina = {'cadillac_fascia': ('fascia',), 'cadillac_ala': ('ala',), 'cadillac_pinna': ('pin_s', 'pin_d'), 'cadillac_paratie': ('par_s', 'par_d'), 'cadillac_carbonio': ('pin_s', 'pin_d')}.get(nome)
    if lamina:
        metti(lamina[0], tutte)
        if len(lamina) > 1:
            metti(lamina[1], (no[:, 0] < 0) if lamina[0] == 'pin_s' else l_ < 0)
        if nome == 'cadillac_paratie':
            tinta(7, (no[:, 0] * l_ < -.4) & (ce[:, 2] > .84))  # la faccia interna e' colorata
        if nome == 'cadillac_ala':
            tinta(2, (no[:, 2] < .1))
    else:
        voti = []
        for n in CORPO + NASCOSTI:
            asse, verso, ua, va, u0, v0, lu, lv = VISTE[n][:8]
            voto = no[:, asse] * verso
            vista_ = voto - 12 * abs(leggi_fondo(FONDI[n], ce[:, ua] - u0, ce[:, va] - v0) - ce[:, asse])
            manca = np.zeros(len(ce))
            np.maximum.at(manca, fa, abs(leggi_fondo(FONDI[n], P[:, ua] - u0, P[:, va] - v0) - P[:, asse]))
            voto = voto - np.minimum(manca * 12, 1.5)
            voto = np.where(vista_ > .35, np.maximum(voto, .06 + .1 * vista_), voto)  # un angolo cade oltre uno spigolo ma il centro si vede
            if n == 'alto':  # i fianchi ripidi che dall'alto si vedono restano nel disegno
                voto = np.where((no[:, 2] > .12) & (manca < .07), np.maximum(voto, .06), voto)
            if n in NASCOSTI:
                lato = 1 if n.endswith('_s') else -1
                voto = np.where((l_ == lato) & (ce[:, ua] > u0) & (ce[:, ua] < u0 + lu) & (ce[:, va] > v0) & (ce[:, va] < v0 + lv), voto - .12, -9)
            voti.append(voto - 1.5 * (ce[:, 1] > -1.9) if n == 'dav' else voto - 1.5 * (ce[:, 1] < 2.0) if n == 'die' else voto)
        voti = np.array(voti)
        scelta, perse = np.argmax(voti, 0), voti.max(0) < .05
        for k, n in enumerate(CORPO + NASCOSTI):
            metti(n, (scelta == k) & ~perse)
        # quelle che non si vedono da nessun riquadro prendono la tinta unita del punto dove stanno
        C = corpo(ce.astype(np.float32), '12', 'cella').C
        piu = np.argmin(((C[:, None] - np.array(TINTE)[None]) ** 2).sum(2), 1)
        for i in range(len(TINTE)):
            tinta(i, perse & (piu == i))
        for yr, xa in ((-1.4835, .655), (1.667, .60)):  # dentro ai passaruota, cioe' quello che guarda verso la ruota, e' nero
            dy, dz = yr - ce[:, 1], .36 - ce[:, 2]
            r = np.hypot(dy, dz)
            guarda = no[:, 1] * dy + no[:, 2] * dz
            pozzo = (r < .56) & ((guarda > .25 * r) | ((ax < .90) & (r < .36)))
            if yr < 0:  # anche la paratia dietro alla ruota, che si vede dall'apertura
                pozzo |= (ce[:, 1] > -1.80) & (ce[:, 1] < -.93) & (ce[:, 2] < .70) & (ax < .93)
            tinta(2, pozzo & (ax > xa) & (ax < .985) & ((no[:, 0] * l_ < .22) | (ax < .92)))  # quello che guarda in fuori resta del colore della pelle
        if nome == 'cadillac_pelle':
            lastra = (ax < .03) & (ce[:, 2] > np.interp(ce[:, 1], [.2, .6, .9, 1.2, 1.5, 1.8, 2.1], [1.16, 1.035, .935, .80, .70, .585, .52])) & (ce[:, 1] > .3)
            metti('pin_s', lastra & (no[:, 0] > 0))
            metti('pin_d', lastra & (no[:, 0] <= 0))
            f = isole(co, vi, fa, len(ce))
            for i in np.unique(f):
                t = f == i
                if t.sum() > 3000 and ce[t][:, 1].max() < -.75 and ax[t].min() > .80:  # gli specchi
                    tinta(6, t)
    strato = strato_livrea(me)
    strato.data.foreach_set('uv', uv.ravel())
    strato.active = strato.active_render = True


def fascia(R):  # la fascia nera in cima al parabrezza, che porta la scritta
    vecchia = bpy.data.objects.get('cadillac_fascia')
    if vecchia:
        bpy.data.objects.remove(vecchia)
    V, F = [], []
    for n in ('cadillac_vetro', 'cadillac_bordo'):
        o = bpy.data.objects[n]
        k = len(V)
        V += leggi(o)[0].tolist()
        F += [[i + k for i in p.vertices] for p in o.data.polygons]
    B = BVHTree.FromPolygons(V, F)
    tocca = lambda x, y: B.ray_cast(Vector((x, y, 3)), Vector((0, 0, -1)))
    X, t = np.linspace(-.40, .40, 121), np.linspace(0, 1, 13)
    Q = []
    for x in X:
        giu = -.992 + 1.45 * x * x
        su = giu
        while su < -.60 and tocca(x, su + .002)[0] is not None:
            su += .002
        if tocca(x, giu)[0] is None or su - giu < .02:
            continue
        Q.append([(x, giu + (su - giu) * s) for s in t])
    W = []
    for r in Q:
        for x, y in r:
            p, n = tocca(x, y)[:2]
            W.append(p + (n if n.z > 0 else -n) * .0012)
    m = len(t)
    me = bpy.data.meshes.new('cadillac_fascia')
    me.from_pydata([tuple(p) for p in W], [], [(i * m + j, i * m + m + j, i * m + m + j + 1, i * m + j + 1) for i in range(len(Q) - 1) for j in range(m - 1)])
    me.shade_smooth()
    me.materials.append(bpy.data.materials['cadillac_oro'])
    o = bpy.data.objects.new('cadillac_fascia', me)
    R.objects.link(o)


def livrea(testo):
    nome = 'cadillac_livrea_' + testo
    vecchio = bpy.data.materials.get(nome)
    if vecchio:
        bpy.data.materials.remove(vecchio)
    m = bpy.data.materials['cadillac_oro'].copy()
    m.name = nome
    nodi = m.node_tree.nodes
    im = bpy.data.images.get('cadillac-livrea-' + testo)
    if im:
        bpy.data.images.remove(im)
    im = bpy.data.images.load(os.path.join(CARTELLA_T, 'cadillac-livrea-%s.png' % testo))
    im.name = 'cadillac-livrea-' + testo
    t = nodi.new('ShaderNodeTexImage')
    t.image, t.location = im, (-500, 0)
    nodi.active = t
    b = next(n for n in nodi if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Metallic'].default_value = .15
    m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
    return m


VESTITI = ('cadillac_pelle', 'cadillac_pannello', 'cadillac_fascia', 'cadillac_ala', 'cadillac_pinna', 'cadillac_paratie')


def vesti(o, M):  # colori legati all'oggetto: le due auto usano la stessa forma
    b = o.name.split('.')[0].removesuffix('_38')
    i = 0 if b in VESTITI else 1 if b == 'cadillac_carbonio' else None
    if i is not None:
        o.material_slots[i].link = 'OBJECT'
        o.material_slots[i].material = M


def prepara(accanto=2.6):
    R = bpy.data.collections['CADILLAC_nostra']
    dx = sposta()
    fascia(R)
    o = bpy.data.objects['cadillac_carbonio']  # la parte dietro della pinna prende un posto suo fra i materiali
    ce = leggi(o)[4]
    if len(o.data.materials) < 2:
        o.data.materials.append(o.data.materials[0])
    o.data.polygons.foreach_set('material_index', ((abs(ce[:, 0]) < .012) & (ce[:, 1] > 1.9) & (ce[:, 2] > .62)).astype(np.int32))
    for n in VESTITI + ('cadillac_carbonio',):
        stendi(bpy.data.objects[n])
    sposta(dx)
    M12, M38 = livrea('12'), livrea('38')
    k = bpy.data.collections.get('CADILLAC_38') or bpy.data.collections.new('CADILLAC_38')
    for o in list(k.objects):
        bpy.data.objects.remove(o)
    if 'CADILLAC_38' not in bpy.context.scene.collection.children:
        bpy.context.scene.collection.children.link(k)
    for o in list(R.objects):
        d = o.copy()
        d.name = o.name.split('.')[0] + '_38'
        k.objects.link(d)
        d.location.x += accanto
        vesti(o, M12)
        vesti(d, M38)
    bpy.context.view_layer.update()
    return {'12': len(R.objects), '38': len(k.objects)}
