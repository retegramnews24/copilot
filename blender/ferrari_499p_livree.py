# Binotto GT, livree della Ferrari 499P 2026: 50 e 51 rosse, 83 gialla. Si lancia dopo ferrari_499p_build.py e non cambia la forma.
# Stesso metodo della GT (gt_livree.py, da cui prende gli attrezzi): il colore si decide punto per punto sull'auto (x, y, z), poi si stende.
# Le linee sono lette dalle foto ufficiali 2026 ritrovando da dove sono state scattate; niente marchi: al loro posto i nomi nostri.
# x positivo = sinistra, y negativo = davanti, metri.
#   disegna('51')     rifa' il disegno textures/f499-livrea-51.png
#   prepara()         mette i disegni sull'auto e affianca le tre versioni (51 al suo posto, 50 e 83 accanto)
import ast
import math
import os
import struct
import zlib

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

QUI = globals().get('CARTELLA_F499') or os.path.dirname(os.path.abspath(__file__))
CARTELLA = os.path.join(QUI, 'textures')
LATO = globals().get('LATO_LIVREA', 8192)
K = LATO / 8192 * 1400  # punti del disegno per metro
_testo = open(os.path.join(QUI, 'gt_livree.py'), encoding='utf-8').read()
_serve = {'tinta', 'con_disegno', 'scrivi_png', 'maschera', 'lati', 'cerchio', 'rett', 'parola', 'Lavagna', 'liscio', 'leggi', 'strato_uv', 'fondale', 'leggi_fondo', 'curva',
          'SEGNI', 'BARRE', 'GRIGLIA_M', 'FONDI', 'strisce3', 'CORALLO', 'ARANCIO'}
for _n in ast.parse(_testo).body:
    _nomi = {_n.name} if hasattr(_n, 'name') else {k.id for t in getattr(_n, 'targets', []) for k in ast.walk(t) if isinstance(k, ast.Name) and isinstance(k.ctx, ast.Store)}
    if _nomi & _serve:
        exec(compile(ast.Module([_n], []), 'gt_livree', 'exec'))

# nome -> (asse guardato, verso di chi guarda, asse u, asse v, inizio u, inizio v, largo m, alto m, posto x, posto y)
VISTE = {
    'sin': (0, 1, 1, 2, -2.55, .05, 5.05, 1.15, 0, 0),
    'des': (0, -1, 1, 2, -2.55, .05, 5.05, 1.15, 0, 1610),
    'alto': (2, 1, 1, 0, -2.55, -1.04, 5.05, 2.08, 0, 3220),
    'dav': (1, -1, 0, 2, -1.04, .05, 2.08, 1.15, 0, 6132),
    'die': (1, 1, 0, 2, -1.04, .05, 2.08, 1.15, 2912, 6132),
    'vetro': (2, 1, 0, 1, -.45, -1.12, .90, .46, 5824, 6132),
}
CORPO = ('sin', 'des', 'alto', 'dav', 'die')
PELLI = ('muso', 'corpo', 'visiera', 'maniglia', 'coperto_83')  # pezzi che prendono il disegno

ROSSO, GIALLO, BIANCO, NERO_ = (.795, .032, .016), (.965, .760, .030), (.945, .945, .935), (.040, .042, .047)
ROSSO_83, GIALLO_83, PETROLIO = (.640, .025, .040), (.945, .745, .045), (.035, .135, .185)
MONDO = ((.10, .33, .66), (.78, .06, .08), (.03, .03, .035), (.95, .82, .12), (.10, .52, .20))  # le cinque strisce di campione del mondo


# --- numeri larghi con gli angoli tondi
def stonda(P):  # punti (x, y, raggio)
    n, G = len(P), []
    for i in range(n):
        p, a, b = np.array(P[i][:2], float), np.array(P[i - 1][:2], float), np.array(P[(i + 1) % n][:2], float)
        r = P[i][2] if len(P[i]) > 2 else 0
        if not r:
            G.append(p)
            continue
        da, db = (a - p) / np.linalg.norm(a - p), (b - p) / np.linalg.norm(b - p)
        for t in np.linspace(0, 1, 9):
            G.append((1 - t) ** 2 * (p + da * r) + 2 * (1 - t) * t * (p + (da + db) * r * .12) + t * t * (p + db * r))
    return G


BUCO = lambda y0, y1, r=.09: [(.29, y0, r), (.71, y0, r), (.71, y1, r), (.29, y1, r)]
CIFRE = {
    '5': (1, [(0, 0), (1, 0, .30), (1, .64, .28), (.34, .64), (.36, .79), (.96, .79), (.96, 1), (.10, 1), (.04, .43), (.70, .43, .10), (.70, .21, .10), (0, .21)]),
    '0': (1, [(0, 0, .32), (1, 0, .32), (1, 1, .32), (0, 1, .32)], BUCO(.21, .79, .12)),
    '8': (1, [(0, 0, .28), (1, 0, .28), (1, .47, .10), (.92, .52, .03), (.97, .57, .08), (.97, 1, .26), (.03, 1, .26), (.03, .57, .08), (.08, .52, .03), (0, .47, .10)], BUCO(.19, .42), BUCO(.61, .81)),
    '3': (1, [(0, 0), (1, 0, .28), (1, .61, .26), (.68, .61), (.98, .82), (.98, 1), (.02, 1), (.02, .80), (.60, .80), (.27, .57), (.27, .41), (.70, .41, .10), (.70, .20, .10), (0, .20)]),
    '1l': (.86, [(0, 0), (.86, 0), (.86, .20), (.58, .20), (.58, 1), (.32, 1), (0, .80), (0, .57), (.29, .72), (.29, .20), (0, .20)]),
    '1': (.52, [(.21, 0), (.52, 0), (.52, 1), (.26, 1), (0, .82), (0, .58), (.21, .71)]),
}


def numero(testo, piede=False, stretto=1.0, spazio=.13):
    x, E = 0, []
    for c in testo:
        largo, *giri = CIFRE['1l' if c == '1' and piede else c]
        E.append(lati(*[stonda(g) for g in giri]) * (stretto, 1) + (x, 0))
        x += largo * stretto + spazio
    return np.concatenate(E), x - spazio


GRADINO = -.885  # qui finisce il cofano e l'abitacolo e' 5 cm piu' sotto: le linee ripartono dal punto dove si vedono continuare

# --- linee della livrea: punti (x, y, z) sul lato sinistro, dal centro del cofano fino alla presa sul tetto
NERO_IN = [(0, -1.730, .608), (.090, -1.725, .606), (.150, -1.710, .602), (.208, -1.668, .599), (.251, -1.580, .600), (.291, -1.465, .603), (.340, -1.308, .603), (.384, -1.160, .604),
           (.410, -1.017, .605), (.425, -.886, .608), (.425, -.884, .607), (.440, -.740, .611), (.449, -.621, .614), (.450, -.493, .614), (.447, -.385, .624), (.441, -.327, .642), (.434, -.267, .667), (.415, -.143, .727),
           (.406, -.080, .763), (.392, -.012, .806), (.372, .100, .838), (.348, .192, .868), (.310, .264, .899), (.262, .325, .920), (.218, .362, .935)]
FILO_R = [(0, -1.776, .603), (.111, -1.764, .601), (.180, -1.744, .596), (.236, -1.700, .591), (.291, -1.597, .592), (.337, -1.486, .596), (.392, -1.329, .597), (.452, -1.170, .595), (.492, -1.040, .592),
          (.505, -.886, .586), (.462, -.884, .543), (.461, -.720, .573), (.470, -.600, .568), (.478, -.532, .563), (.477, -.407, .564), (.476, -.191, .570), (.475, -.079, .571), (.468, .038, .576), (.459, .103, .583), (.437, .178, .603), (.417, .253, .631),
          (.401, .326, .657), (.385, .399, .691), (.365, .478, .733), (.333, .567, .776), (.291, .648, .815), (.238, .713, .840), (.197, .748, .850)]
FUORI = [(0, -1.803, .600), (.110, -1.794, .598), (.200, -1.770, .592), (.267, -1.708, .586), (.317, -1.603, .585), (.363, -1.497, .591), (.420, -1.339, .594), (.482, -1.190, .590), (.525, -1.040, .587),
         (.535, -.886, .580), (.484, -.884, .524), (.484, -.720, .540), (.492, -.600, .543), (.496, -.532, .546), (.499, -.422, .546), (.498, -.207, .552), (.497, -.097, .552), (.494, .017, .553), (.488, .107, .555), (.468, .173, .565), (.440, .245, .585),
         (.418, .311, .610), (.400, .386, .640), (.383, .462, .678), (.363, .541, .716), (.328, .634, .758), (.291, .711, .794), (.242, .773, .821), (.182, .818, .834)]
SALTA = lambda C, y: [p for p in C if p[1] < y]  # la 83 ha lo stesso cofano, ma sul fianco le fasce salgono piu' indietro
DENTRO_83 = [(0, -1.742, .607), (.093, -1.737, .605), (.158, -1.720, .600), (.219, -1.674, .597), (.263, -1.582, .598), (.303, -1.467, .601), (.352, -1.308, .602), (.392, -1.150, .603), (.428, -.886, .606), (.433, -.884, .596),
             (.446, -.780, .604), (.456, -.626, .599), (.455, -.452, .604), (.441, -.259, .646), (.428, -.115, .684), (.410, .040, .721), (.391, .155, .748), (.352, .345, .815), (.262, .565, .862), (.160, .705, .880)]
FILO_G83 = SALTA(FILO_R, GRADINO) + [(.459, -.884, .546), (.459, -.713, .576), (.467, -.553, .572), (.482, -.218, .564), (.481, -.034, .563), (.470, .080, .570), (.448, .180, .584), (.414, .320, .612), (.368, .520, .693), (.330, .640, .738),
                               (.272, .760, .789), (.180, .875, .805), (.102, .945, .819)]
FILO_R83 = [(0, -1.788, .602), (.111, -1.777, .600), (.187, -1.756, .594), (.249, -1.703, .589), (.303, -1.600, .589), (.349, -1.490, .594), (.404, -1.332, .596), (.465, -1.178, .593), (.505, -1.040, .590), (.517, -.886, .583),
            (.466, -.884, .540), (.466, -.720, .568), (.474, -.560, .564), (.491, -.228, .557), (.494, -.051, .553), (.483, .065, .559), (.460, .162, .571), (.424, .307, .593), (.378, .507, .665), (.335, .650, .722), (.270, .785, .783), (.174, .912, .795),
            (.097, .975, .812)]
FUORI_83 = [(x, y, z) for x, y, z in SALTA(FUORI, GRADINO)] + [(.486, -.884, .523), (.488, -.720, .537), (.498, -.592, .540), (.507, -.248, .548), (.512, -.077, .547), (.497, .045, .552), (.475, .143, .561), (.436, .290, .580), (.388, .495, .634),
                                                         (.340, .665, .704), (.266, .817, .774), (.167, .950, .785), (.093, 1.005, .805)]

# bocca e bordi neri sotto alla fiancata (y, z), dalle stesse foto
SOTTO = [(-2.60, .0), (-2.60, .30), (-2.36, .245), (-2.265, .232), (-2.21, .211), (-2.124, .196), (-2.0, .200), (-1.80, .205), (-1.30, .222), (-.905, .222), (-.905, .434), (-.518, .452), (-.518, .246), (-.406, .264), (-.265, .297),
         (-.10, .325), (.065, .344), (.299, .358), (.547, .357), (.66, .344), (.719, .322), (.770, .300), (.786, .292), (.786, .242), (.864, .238), (.909, .201), (1.135, .199), (1.75, .199), (1.95, .16), (1.98, .272), (2.024, .462),
         (2.084, .545), (2.189, .589), (2.302, .613), (2.60, .613), (2.60, .0)]
SPINA = ([-.12, .0, .178, .374, .756, .966, 1.184, 1.215, 1.250, 1.301, 1.411, 1.546, 1.650], [.155, .195, .211, .212, .187, .170, .153, .165, .230, .240, .230, .212, .200])  # carbonio dietro alla presa: y -> mezza larghezza
VETRO_SU = [(0, -.886), (.106, -.872), (.21, -.806), (.295, -.711), (.33, -.665)]
VETRO_GIU = [(0, -.938), (.10, -.926), (.187, -.886), (.258, -.826), (.319, -.730), (.36, -.655)]
VETRO_FINE = [(0, -1.046), (.10, -1.034), (.18, -1.005), (.27, -.940), (.33, -.845), (.40, -.70)]


def obliquo(x, y, z):  # dall'alto sul cofano, a 45 gradi lungo l'abitacolo: la spalla e il fianco si vedono tutti e due, senza salti
    w = 1.0 * (np.asarray(y) > GRADINO)
    return (w * z - abs(x)) / np.sqrt(1 + w * w)


def lungo(C):  # curva morbida come funzione di x: per i bordi del vetro
    C = np.array(curva([(-C[1][0], C[1][1])] + C, 16))
    return C[:, 0], C[:, 1]


class Pelle(Lavagna):
    def piano(self, come):
        x, y, z = self.x, self.y, self.z
        if come == 'giro':
            return y, obliquo(x, y, z), y > -1.40
        if come == 'su_dav':  # fino al labbro del muso
            return x, y, z > .28
        if come in ('porta_s', 'porta_d'):
            s = 1 if come == 'porta_s' else -1
            return y * s, z, x * s > .20
        return super().piano(come)

    def fascia(self, C):  # quanto un punto sta dentro alla linea: 0..1
        A, B = np.array(curva([p for p in C if p[1] < GRADINO], 12)), np.array(curva([p for p in C if p[1] > GRADINO], 12))
        A[-1, 1], B[0, 1] = GRADINO - 1e-6, GRADINO + 1e-6
        C = np.vstack([A, B])
        m = np.zeros(len(self.x), np.float32)
        avanti = np.concatenate([C[:, :2], (C[::-1, :2] * (-1, 1))])
        i, a = self.quanto('su_dav', lati(avanti), solo=self.y < -1.25)
        if a is not None:
            m[i] = a
        g = np.stack([C[:, 1], obliquo(C[:, 0], C[:, 1], C[:, 2])], 1)
        g = g[g[:, 0] > -1.40]
        g = np.vstack([[(-1.40, .9)], g, [(g[-1, 0] + .04, .9)]])
        i, a = self.quanto('giro', lati(g), solo=self.y >= -1.25)
        if a is not None:
            m[i] = a
        return m


def trama(q):  # fibra di carbonio a vista
    b = np.where(abs(q.x) > .75, q.z, q.x)
    return np.where((np.floor(q.y / .0045) + np.floor(b / .0045)).astype(int) % 4 < 2, .052, .030)[:, None] * np.ones(3, np.float32) * (1, 1.03, 1.10)


def tondo(q, testo, bordo, filo, cy, r, largo, alto):
    s = np.array((1, .93))  # il cofano scende: visto dall'alto il cerchio e' un po' schiacciato
    giri = lambda k: lati(cerchio(0, 0, k, 160) * s)
    q.dipingi(bordo, 'su_dav', giri(r), dove=(0, cy))
    q.dipingi(filo, 'su_dav', giri(r - .021), dove=(0, cy))
    q.dipingi(BIANCO, 'su_dav', giri(r - .033), dove=(0, cy))
    y = cy + .034
    q.dipingi(ROSSO if testo != '83' else ROSSO_83, 'su_dav', rett(largo, alto * .93), dove=(0, y))
    E, l = numero(testo, piede=True)
    k = alto * .66
    a = largo * .84 / l
    q.dipingi(BIANCO, 'su_dav', (E - (l / 2, .5)) * (a, k * .93), dove=(0, y))
    strisce3(q, 'su_dav', (0, cy - .150), .030)
    q.scrivi((.09, .10, .13), 'su_dav', parola('BINOTTO GT', .13), (0, cy - .186), .015)


FRECCIA = np.array([(-.5, -.25), (.05, -.25), (.05, -.5), (.5, 0), (.05, .5), (.05, .25), (-.5, .25)])  # punta verso +


def bolli(q):  # segni di sicurezza: maniglia dell'estintore e stacca corrente
    for l in (1,):
        q.dipingi(BIANCO, 'su_dav', lati(cerchio(0, 0, .031)), dove=(l * .462, -.965))
        q.dipingi(ROSSO, 'su_dav', lati(cerchio(0, 0, .027)), dove=(l * .462, -.965))
        q.dipingi(BIANCO, 'su_dav', lati(cerchio(0, 0, .022)), dove=(l * .462, -.965))
        q.scrivi(ROSSO, 'su_dav', parola('E'), (l * .462, -.965), .024)
        q.dipingi((.08, .16, .50), 'su_dav', lati([(-.026, -.022), (.026, -.022), (0, .026)]), dove=(l * .447, -1.045))
        q.scrivi(BIANCO, 'su_dav', parola('N'), (l * .447, -1.054), .013)


def corpo(P, testo):
    q = Pelle(P)
    x, y, z = q.x, q.y, q.z
    ax = abs(x)
    gialla = testo == '83'
    fondo = GIALLO_83 if gialla else ROSSO
    q.C[:] = fondo
    C = trama(q)

    # le fasce attorno all'abitacolo
    if gialla:
        for linea, c in ((FUORI_83, ROSSO_83), (FILO_R83, GIALLO_83), (FILO_G83, ROSSO_83), (DENTRO_83, GIALLO_83)):
            q.tinta(c, q.fascia(linea))
    else:
        for linea, c in ((FUORI, GIALLO), (FILO_R, ROSSO), ([(a - .012 * (b > -1.6), b + .015 * (b < -1.6), e) for a, b, e in FILO_R], GIALLO), (NERO_IN, ROSSO)):
            q.tinta(c, q.fascia(linea))
    # nero davanti e di fianco al parabrezza
    m = q.fascia([(a - .003 * (b > -1.6), b + .003 * (b < -1.6), e) for a, b, e in NERO_IN]) * (y < -.10) * (z < .90)
    q.C += (C - q.C) * m[:, None]

    # tetto: striscia in cima al vetro
    tetto = (z > .88) & (y < -.55) & (y > -1.0)
    q.tinta(PETROLIO if gialla else GIALLO, liscio(np.interp(ax, *lungo(VETRO_SU)) - y) * tetto)
    if gialla:  # riquadro rosso sopra alle porte
        E = lati([(.214, -.405), (.214, -.085), (.40, -.095), (.40, -.445)])
        for s in (1, -1):
            q.dipingi(ROSSO_83, 'su_dav', E * (s, 1), solo=z > .88)

    # feritoie sulla spalla (scavate nella forma): in fondo allo scalino il colore scurisce
    for k in range(3):
        u = (ax - .538) / .384
        d = y - (.002 + .072 * k + .091 * u)
        dentro = (u > 0) & (u < 1) & (d > 0) & (d < .040) & (z > .50) & (z < .60)
        q.C[dentro] = np.array(fondo) * (.42 + .55 * np.clip(d[dentro] / .040, 0, 1))[:, None]

    # in fondo agli incavi delle maniglie c'e' ombra (sulla 83 il primo e' coperto e l'altro e' nero)
    t = (.797 - z) / .092
    for y0, y1, forza in ((.239, .272, .16 if gialla else .42),) + (() if gialla else ((.133, .1745, .42),)):
        dentro = (t > 0) & (t < 1) & (y > y0 + .0045 * t) & (y < y1 + .0045 * t) & (ax > .30) & (ax < .46)
        q.C[dentro] *= (forza + .45 * np.clip((y[dentro] - y0) / (y1 - y0), 0, 1) * (not gialla))[:, None]

    # fibra di carbonio: spina dietro alla presa, vasca sotto all'ala, bordi bassi, coda
    m = liscio(np.interp(y, *np.array(curva(list(zip(*SPINA)), 12)).T) - ax) * (y > -.12) * (y < 1.66) * (z > .40)
    m = np.maximum(m, liscio(y - 1.650) * (ax < .70) * (z < .60))
    m = np.maximum(m, (y > 2.36) * (z < .60) * 1.0)
    for come in ('sin', 'des'):
        i, a = q.quanto(come, lati(SOTTO) if come == 'sin' else lati(SOTTO) * (-1, 1), solo=ax > .62)
        if a is not None:
            m[i] = np.maximum(m[i], a)
    m = np.maximum(m, (z < .20) * (ax <= .62) * 1.0)
    q.C += (C - q.C) * np.clip(m, 0, 1)[:, None]

    # muso
    if gialla:
        su = curva([(0, -2.372), (.10, -2.368), (.21, -2.352), (.33, -2.325), (.43, -2.275), (.52, -2.215), (.62, -2.145), (.70, -2.090), (.775, -2.035), (.826, -1.945)], 12)
        giu = curva([(.826, -1.945), (.812, -2.060), (.794, -2.130), (.762, -2.175), (.675, -2.235), (.551, -2.305), (.445, -2.362), (.351, -2.400), (.252, -2.434), (.13, -2.450), (0, -2.454)], 12)
        su, giu = np.array(su), np.array(giu)
        meta = np.vstack([su, giu])
        for s in (1, -1):
            q.dipingi(ROSSO_83, 'su_dav', lati(meta * (s, 1)), solo=z > .33)
            for (a, b), (c, d) in (((.408, -2.270), (.452, -2.372)), ((.655, -2.110), (.706, -2.225))):
                t = np.array((d - b, a - c)) / math.hypot(d - b, a - c) * .0028
                q.dipingi(GIALLO_83, 'su_dav', lati(np.array([(a + t[0], b + t[1]), (c + t[0], d + t[1]), (c - t[0], d - t[1]), (a - t[0], b - t[1])]) * (s, 1)), solo=z > .33)
            q.scrivi(BIANCO, 'su_dav', parola('SBINNO'), (s * .556, -2.232), .036, .16, giro=s * 31.5, solo=z > .33)
            q.scrivi(NERO_, 'su_dav', parola('BINOTTOLAND', .13), (s * .455, -2.193), .032, .30, giro=s * 32, solo=z > .33)
        q.scrivi(BIANCO, 'su_dav', parola('BINOTTO'), (0, -2.411), .046, .34, solo=z > .30)
        tondo(q, testo, ROSSO_83, GIALLO_83, -2.102, .270, .385, .222)
    else:
        for s in (1, -1):
            q.scrivi(BIANCO, 'su_dav', parola('BINOTTOLAND', .13), (s * .545, -2.262), .040, .50, giro=s * 21, solo=z > .33)
        tondo(q, testo, GIALLO, ROSSO, -2.245, .275, .335, .255)
    bolli(q)

    # fianchi
    for come, s in (('sin', 1), ('des', -1)):
        lato = (x * s > .80)
        if gialla:
            q.dipingi(ROSSO_83, come, lati([(s * .935, .226), (s * 1.35, .226), (s * 1.35, .472), (s * .945, .472)]), solo=lato & (y < 1.4))
        E, l = numero(testo, stretto=.50 if gialla else .62)
        k = .150 if not gialla else .185
        q.dipingi(BIANCO, come, (E - (l / 2, .5)) * k, dove=(s * (.985 if not gialla else 1.050), .347 if not gialla else .335), solo=lato)
        q.scrivi(NERO_ if gialla else BIANCO, come, parola('BINOTTOLAND', .14), (s * .815, .515), .046, .60, solo=lato)
        q.scrivi(BIANCO, come, parola('BINOTTO'), (s * -.712, .390), .040, .26, solo=lato)
        strisce3(q, come, (s * -.712, .310), .050, solo=lato)
        # freccia verso l'apertura della porta
        q.dipingi(ROSSO_83 if gialla else GIALLO, 'porta_s' if s > 0 else 'porta_d', lati((FRECCIA * (-.060, .028) + (.032, .898) + FRECCIA[:, :1] * (0, .024)) * (s, 1)))
        # e quella verso la chiusura del parafango dietro
        q.dipingi(ROSSO_83 if gialla else GIALLO, come, lati((FRECCIA * (.074, .027) + (1.353, .768) + FRECCIA[:, :1] * (0, .010)) * (s, 1)), solo=lato)
    return q.C


def vetro(P, testo):  # visiera in cima al parabrezza
    q = Pelle(P)
    x, y = q.x, q.y
    ax = abs(x)
    gialla = testo == '83'
    su, giu, fine = (np.interp(ax, *lungo(C)) for C in (VETRO_SU, VETRO_GIU, VETRO_FINE))
    q.C[:] = ROSSO_83 if gialla else NERO_
    q.tinta(PETROLIO if gialla else GIALLO, liscio(y - giu))
    # campioni del mondo: cinque strisce agli angoli
    t = (giu - y) / np.maximum(giu - fine, .02)
    dove = (ax > (.262 if not gialla else .255)) & (t > -.05)
    alta = np.maximum(giu - fine, .02)
    for k, c in enumerate(MONDO):
        q.tinta(c, liscio((t - k / 5) * alta) * dove)
    E, l = parola('BINOTTO', .13)
    E = (E - (l / 2, .5)) * (.42 / l, .062)
    piega = lambda a: np.interp(abs(a), *lungo(VETRO_GIU)) * .5 + np.interp(abs(a), *lungo(VETRO_FINE)) * .5
    E = np.concatenate([np.stack([E[:, 0] * (1 - t0) + E[:, 1] * t0, E[:, 0] * (1 - t1) + E[:, 1] * t1], 1) for t0, t1 in zip(np.linspace(0, 1, 9)[:-1], np.linspace(0, 1, 9)[1:])])
    E[..., 1] += piega(E[..., 0])
    q.dipingi(BIANCO, 'su_dav', E)
    return q.C


def fai_visiera(raccolta):  # pellicola appoggiata al vetro, un millimetro fuori
    v = bpy.data.objects['parabrezza']
    M = v.matrix_world
    bv = BVHTree.FromPolygons([M @ a.co for a in v.data.vertices], [list(p.vertices) for p in v.data.polygons])
    V, F, nu, nv = [], [], 97, 13
    for i in range(nu):
        x = -.345 + .69 * i / (nu - 1)
        a, b = np.interp(abs(x), *lungo(VETRO_FINE)), np.interp(abs(x), *lungo(VETRO_SU)) + .004
        cade = lambda y: bv.ray_cast(Vector((x, y, 2)), Vector((0, 0, -1)))[:2]
        while b > a and cade(b)[0] is None:  # fino all'orlo del vetro
            b -= .0004
        for j in range(nv):
            p, n = cade(a + (b - a) * j / (nv - 1))
            V.append(None if p is None else p + (n if n.z > 0 else -n) * .0011)
    for i in range(nu - 1):
        for j in range(nv - 1):
            f = (i * nv + j, (i + 1) * nv + j, (i + 1) * nv + j + 1, i * nv + j + 1)
            if all(V[k] is not None for k in f):
                F.append(f)
    usati = sorted({k for f in F for k in f})
    posto = {k: i for i, k in enumerate(usati)}
    me = bpy.data.meshes.new('visiera')
    me.from_pydata([V[k] for k in usati], [], [[posto[k] for k in f] for f in F])
    me.shade_smooth()
    me.materials.append(bpy.data.materials['f499_vernice'])
    o = bpy.data.objects.new('visiera', me)
    raccolta.objects.link(o)
    return o


def stendi499(o):  # ogni faccia va sul riquadro da dove si vede meglio
    me = o.data
    co, vi, no, mi, ce, fa = leggi(o)
    P = co[vi]
    viste = ('vetro',) if o.name.startswith('visiera') else CORPO
    voti = []
    for n in viste:
        asse, verso, ua, va, u0, v0 = VISTE[n][:6]
        voto = no[:, asse] * verso
        if n in FONDI:
            manca = np.zeros(len(ce))  # quanto un angolo della faccia sta dietro a un altro pezzo
            np.maximum.at(manca, fa, abs(leggi_fondo(FONDI[n], P[:, ua] - u0, P[:, va] - v0) - P[:, asse]))
            voto = voto - np.minimum(manca * 12, 1.5)
        if n in ('dav', 'die'):
            voto = voto - 1.5 * (ce[:, 1] * verso < 2.0)
        voti.append(voto)
    scelta = np.argmax(np.array(voti), 0)
    uv = np.zeros((len(vi), 2), np.float32)
    for k, n in enumerate(viste):
        ua, va, u0, v0, lu, lv, px, py = VISTE[n][2:]
        t = scelta[fa] == k
        uv[t, 0] = (px + np.clip(P[t, ua] - u0, .001, lu - .001) * 1400) / 8192
        uv[t, 1] = (py + np.clip(P[t, va] - v0, .001, lv - .001) * 1400) / 8192
    strato_uv(me).data.foreach_set('uv', uv.ravel())


def disegna(testo):
    A = np.full((LATO, LATO, 3), 128, np.uint8)
    s = LATO / 8192
    for n, (asse, verso, ua, va, u0, v0, lu, lv, px, py) in VISTE.items():
        w, h, x0, y0 = int(lu * 1400 * s), int(lv * 1400 * s), round(px * s), round(py * s)
        for r in range(0, h, 400):
            v, u = np.meshgrid((np.arange(r, min(r + 400, h)) + .5) / K, (np.arange(w) + .5) / K, indexing='ij')
            u, v = u.ravel(), v.ravel()
            P = np.zeros((len(u), 3), np.float32)
            P[:, ua], P[:, va] = u + u0, v + v0
            P[:, asse] = leggi_fondo(FONDI[n], u, v) if n in FONDI else .9
            C = vetro(P, testo) if n == 'vetro' else corpo(P, testo)
            q = min(r + 400, h) - r
            A[y0 + r:y0 + r + q, x0:x0 + w] = (np.clip(C, 0, 1) * 255 + .5).astype(np.uint8).reshape(q, w, 3)
    os.makedirs(CARTELLA, exist_ok=True)
    scrivi_png(os.path.join(CARTELLA, 'f499-livrea-%s.png' % testo), A)


def lucida(m):  # vernice lucida con il trasparente sopra
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Coat Weight'].default_value, b.inputs['Coat Roughness'].default_value = .6, .04
    return m


lineare = lambda c: tuple(((v + .055) / 1.055) ** 2.4 if v > .04 else v / 12.92 for v in c)


def materiali(testo):
    im = bpy.data.images.get('f499-livrea-' + testo)
    if im:
        bpy.data.images.remove(im)
    im = bpy.data.images.load(os.path.join(CARTELLA, 'f499-livrea-%s.png' % testo))
    im.name = 'f499-livrea-' + testo
    livrea = lucida(tinta('f499_livrea_' + testo, (.8, .8, .8), .28))
    con_disegno(livrea, im)
    lama = lucida(tinta('f499_lama_' + testo, lineare(GIALLO_83 if testo == '83' else ROSSO), .28))
    specchi = lucida(tinta('f499_specchi_' + testo, lineare(ROSSO_83), .28)) if testo == '83' else None
    return livrea, lama, specchi


def vesti(o, testo, M):  # colori legati all'oggetto: le tre auto usano la stessa forma
    base = o.name.split('.')[0]
    for s in o.material_slots:
        if not s.material:
            continue
        nuovo = None
        if base in PELLI and s.material.name == 'f499_vernice':
            nuovo = M[0]
        elif base == 'piastra_fianco':
            nuovo = bpy.data.materials['f499_carbonio']
        elif base in ('ala_sotto', 'ala_sotto_labbro') and s.material.name == 'f499_carbonio':
            nuovo = M[1]
        elif base == 'specchietto' and s.material.name == 'f499_carbonio':
            nuovo = M[2]
        if nuovo:
            s.link = 'OBJECT'
            s.material = nuovo


def gomme(R):  # le stesse scritte gialle della GT (textures/gt-gomma.png, rifatto da gt_livree.py): BINOTTO, SBINNO CORSA e il filo vicino al cerchio
    m = bpy.data.materials['f499_gomma']
    im = bpy.data.images.get('gt-gomma')
    if im:
        bpy.data.images.remove(im)
    im = bpy.data.images.load(os.path.join(CARTELLA, 'gt-gomma.png'))
    im.name = 'gt-gomma'
    con_disegno(m, im)
    for o in [o for o in R.objects if o.name.startswith('ruota_') and '_gomma' in o.name]:
        destra, dietro = o.name[7] == 'D', o.name[6] == 'P'
        if destra:  # la ruota destra e' la sinistra allo specchio: le scritte vogliono una copia sua, girata al dritto
            o.data = o.data.copy()
        me = o.data  # posizioni attorno al mozzo, non quelle sull'auto
        P = np.array([me.vertices[l.vertex_index].co for l in me.loops]) / (1.012 if dietro else 1)  # dietro il fianco sta un dito piu' in fuori
        fuori = np.concatenate([[p.normal.x > .35] * p.loop_total for p in me.polygons])
        uv = np.where(fuori[:, None], np.stack([P[:, 1] * (-1 if destra else 1), P[:, 2]], 1) / .72 + .5, 2 / 2048)
        strato_uv(me).data.foreach_set('uv', uv.astype(np.float32).ravel())


def abitacolo(R):  # trama vera sulla fibra di dentro (textures/gt-carbonio.png) e disegno di scritte, tasti e schermi (textures/f499-abitacolo.png)
    for n, mats in (('gt-carbonio', ('f499_carbonio_dentro',)), ('f499-abitacolo', ('f499_pannelli', 'f499_schermi'))):
        im = bpy.data.images.get(n)
        if im:
            bpy.data.images.remove(im)
        im = bpy.data.images.load(os.path.join(CARTELLA, n + '.png'))
        im.name = n
        for m in mats:
            con_disegno(bpy.data.materials[m], im)
    m = bpy.data.materials['f499_schermi']
    b = next(k for k in m.node_tree.nodes if k.type == 'BSDF_PRINCIPLED')
    t = next(k for k in m.node_tree.nodes if k.type == 'TEX_IMAGE')
    m.node_tree.links.new(t.outputs['Color'], b.inputs['Emission Color'])
    b.inputs['Emission Strength'].default_value = .7
    fatti = set()
    for o in R.objects:
        if o.type != 'MESH' or o.data in fatti:
            continue
        fatti.add(o.data)
        me = o.data
        quali = [k for k, m in enumerate(me.materials) if m and m.name == 'f499_carbonio_dentro']
        if not quali:
            continue
        co, vi, no, mi, ce, fa = leggi(o)
        A = np.argmax(abs(no) * (1, 1.05, 1.02), 1)[fa]
        P = co[vi] / .020
        nuovo = np.where((A == 0)[:, None], P[:, [1, 2]], np.where((A == 1)[:, None], P[:, [0, 2]], P[:, [0, 1]]))
        strato = strato_uv(me)
        uv = np.empty(len(vi) * 2, np.float32)
        strato.data.foreach_get('uv', uv)
        uv = np.where(np.isin(mi, quali)[fa][:, None], nuovo, uv.reshape(-1, 2)) if o.name.split('.')[0] in PELLI else nuovo
        strato.data.foreach_set('uv', uv.astype(np.float32).ravel())


def prepara(disegni=('51', '50', '83'), accanto=(('50', -2.6), ('83', -5.2)), rifai=True):
    R = bpy.data.collections['FERRARI_499P']
    fai_visiera(R)
    grandi = [o for o in R.objects if o.name.split('.')[0] in ('muso', 'corpo', 'maniglia', 'coperto_83')]
    for n in CORPO:
        if n not in FONDI:
            FONDI[n] = fondale(n, grandi, ('f499_vernice',))
    for o in [o for o in R.objects if o.name.split('.')[0] in PELLI]:
        stendi499(o)
    if rifai:
        for t in disegni:
            disegna(t)
    gomme(R)
    abitacolo(R)
    pezzi = list(R.objects)
    for t, dx in accanto:
        n = 'FERRARI_499P_' + t
        c = bpy.data.collections.get(n) or bpy.data.collections.new(n)
        for o in list(c.objects):
            bpy.data.objects.remove(o)
        if not bpy.context.scene.collection.children.get(n):
            bpy.context.scene.collection.children.link(c)
        M = materiali(t)
        for o in pezzi:
            if o.name.startswith('coperto_83') and t != '83':
                continue
            d = o.copy()
            d.name = o.name.split('.')[0] + '_' + t
            c.objects.link(d)
            if not o.parent:
                d.location.x += dx
            vesti_nome = o.name.split('.')[0]
            d['pezzo'] = vesti_nome
            vesti(type('Pezzo', (), {'name': vesti_nome, 'material_slots': d.material_slots})(), t, M)
    M = materiali('51')
    for o in pezzi:
        if o.name.startswith('coperto_83'):
            bpy.data.objects.remove(o)
            continue
        vesti(o, '51', M)
    bpy.context.view_layer.update()
