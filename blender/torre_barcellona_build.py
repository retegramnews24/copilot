# Oggetti tipici delle piste (docs/oggetti-piste.md): la torre segnapunti di Barcellona, all'uscita dei box.
#   blender -b --factory-startup --python blender/torre_barcellona_build.py
# Scrive blender/torre-barcellona.blend. Facce coi piloti verso -Y e +Y (chi arriva sul rettilineo e chi sta alla prima curva),
# fianchi con la scritta verso +X e -X, z = 0 a terra, metri. Numeri e sigle sono oggetti a parte: il gioco può cambiarli.
import math
import os
import sys

import bpy
from mathutils import Matrix, Vector

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
from kart_attrezzi import Pezzo, luce_e_camera, materiale, pulisci, raccolta, scritta  # noqa: E402

pulisci()
TORRE = raccolta('Torre segnapunti')
CASSA = materiale('torre_cassa', '#23272b', 0.55, 0.3)
TELAIO = materiale('torre_telaio', '#3a4046', 0.45, 0.5)
SPENTO = materiale('torre_led_fondo', '#0c0e12', 0.35)
LAMIERA = materiale('torre_fianco', '#343a40', 0.5, 0.3)
ZINCO = materiale('torre_zinco', '#9aa1a6', 0.4, 0.7)
CEMENTO = materiale('torre_cemento', '#aaa79f', 0.9)
BIANCO = materiale('torre_led_bianco', '#f4f6f8', 0.5, luce=1.1)
ARANCIO = materiale('torre_led_arancio', '#ff9a1f', 0.5, luce=1.3)
GRIGIO = materiale('torre_led_linee', '#6d757d', 0.5, luce=0.25)
ROSSO = materiale('torre_led_rosso', '#c8102e', 0.5, luce=0.7)
SCRITTA = materiale('torre_scritta', '#f2f4f5', 0.5, luce=0.35)
# il circuito vero, dal tracciato del gioco
GIRO = [
    (0.113, -0.189), (0.061, -0.173), (0.010, -0.157), (-0.042, -0.141), (-0.094, -0.125), (-0.145, -0.110),
    (-0.196, -0.094), (-0.247, -0.078), (-0.298, -0.062), (-0.349, -0.047), (-0.399, -0.030), (-0.411, 0.011),
    (-0.410, 0.062), (-0.448, 0.097), (-0.485, 0.132), (-0.500, 0.177), (-0.487, 0.222), (-0.450, 0.257), (-0.402,
    0.273), (-0.351, 0.273), (-0.301, 0.259), (-0.250, 0.243), (-0.198, 0.228), (-0.148, 0.211), (-0.127, 0.171),
    (-0.152, 0.131), (-0.198, 0.116), (-0.248, 0.126), (-0.300, 0.142), (-0.351, 0.159), (-0.390, 0.143), (-0.371,
    0.101), (-0.337, 0.059), (-0.302, 0.020), (-0.259, -0.009), (-0.209, -0.025), (-0.158, -0.035), (-0.133, 0.007),
    (-0.103, 0.045), (-0.060, 0.078), (-0.019, 0.110), (0.024, 0.134), (0.070, 0.127), (0.107, 0.093), (0.143,
    0.053), (0.180, 0.013), (0.216, -0.027), (0.252, -0.067), (0.288, -0.107), (0.324, -0.147), (0.365, -0.173),
    (0.389, -0.137), (0.381, -0.090), (0.344, -0.054), (0.317, -0.015), (0.339, 0.025), (0.386, 0.024), (0.430,
    -0.007), (0.473, -0.038), (0.500, -0.075), (0.494, -0.124), (0.478, -0.172), (0.463, -0.223), (0.434, -0.262),
    (0.386, -0.273), (0.336, -0.259), (0.284, -0.242), (0.232, -0.226), (0.181, -0.210), (0.129, -0.194),
]
SIGLE = ['BIN', 'SBI', 'BRZ', 'GAT', 'RUG', 'KRT', 'GOL', 'TRI', 'ZON', 'LUN']

ZP, ZC, ZT = 4.9, 20.3, 30.0  # fine del pilastro, della colonna, della testa
LC, PC = 3.7, 2.0  # colonna: larga (lungo x), profonda
LT, PT = 6.2, 2.5  # testa
ZTB = ZC + 0.12

corpo, luci, fianchi = Pezzo(), Pezzo(), Pezzo()
# ---------------------------------------------------------------- base e pilastro
corpo.scatola((0, 0, 0.2), (3.6, 3.0, 0.5), CEMENTO, None, 0.05)
corpo.scatola((0, 0, 0.49), (2.4, 2.0, 0.1), ZINCO)
for x in (-1.05, -0.35, 0.35, 1.05):
    for y in (-0.88, 0.88):
        corpo.tubo([(x, y, 0.5), (x, y, 0.68)], 0.05, ZINCO, 6)
corpo.scatola((0, 0, ZP / 2 + 0.3), (1.75, 1.35, ZP - 0.4), CASSA, None, 0.05)
for z in (1.6, 2.8, 4.0):  # giunti delle lamiere
    corpo.scatola((0, 0, z), (1.77, 1.37, 0.03), SPENTO)
corpo.scatola((0.89, 0, 1.55), (0.05, 0.8, 1.7), TELAIO, None, 0.02)  # sportello
corpo.scatola((0.93, 0.28, 1.55), (0.05, 0.05, 0.22), ZINCO)
# ---------------------------------------------------------------- colonna e testa: casse, cornici, moduli
for larga, prof, z0, z1 in ((LC, PC, ZP, ZC), (LT, PT, ZTB, ZT)):
    corpo.scatola((0, 0, (z0 + z1) / 2), (larga, prof, z1 - z0), CASSA, None, 0.05)
    for v in (-1, 1):
        y = v * (prof / 2 + 0.03)
        corpo.scatola((0, y, (z0 + z1) / 2), (larga - 0.3, 0.06, z1 - z0 - 0.3), SPENTO)
        for x in (-larga / 2 + 0.09, larga / 2 - 0.09):
            corpo.scatola((x * 1.004, y + v * 0.02, (z0 + z1) / 2), (0.19, 0.12, z1 - z0 + 0.02), TELAIO)
        for z in (z0 + 0.09, z1 - 0.09):
            corpo.scatola((0, y + v * 0.02, z), (larga - 0.36, 0.11, 0.18), TELAIO)
corpo.scatola((0, 0, ZC + 0.06), (2.6, 1.5, 0.2), SPENTO)
corpo.scatola((0, 0, ZP - 0.02), (LC - 0.4, PC - 0.3, 0.1), TELAIO)
for v in (-1, 1):  # fianchi: pannello della scritta sulla colonna, prese d'aria e scaletta sulla testa
    fianchi.scatola((v * (LC / 2 + 0.03), 0, (ZP + ZC) / 2), (0.06, PC - 0.24, ZC - ZP - 0.24), LAMIERA)
    for k in range(5):
        z0 = ZTB + 0.3 + k * 1.86
        fianchi.scatola((v * (LT / 2 + 0.02), 0, z0 + 0.86), (0.05, PT - 0.3, 1.74), LAMIERA, None, 0.015)
        for j in range(5):
            fianchi.scatola((v * (LT / 2 + 0.05), 0.45, z0 + 0.45 + j * 0.18), (0.04, 1.0, 0.06), SPENTO)
    for y in (-0.95, -0.5):
        fianchi.tubo([(v * (LT / 2 + 0.2), y, ZTB + 0.3), (v * (LT / 2 + 0.2), y, ZT + 0.9)], 0.03, ZINCO, 5)
    for k in range(32):
        z = ZTB + 0.45 + k * 0.3
        fianchi.tubo([(v * (LT / 2 + 0.2), -0.95, z), (v * (LT / 2 + 0.2), -0.5, z)], 0.02, ZINCO, 4)
    for k in range(5):
        for y in (-0.95, -0.5):
            fianchi.tubo([(v * (LT / 2), y, ZTB + 0.6 + k * 2.1), (v * (LT / 2 + 0.2), y, ZTB + 0.6 + k * 2.1)], 0.025, ZINCO, 4)
# ---------------------------------------------------------------- tetto: ringhiera, antenne, parafulmine, luce rossa
for z in (0.5, 1.0):
    P = [(x * (LT / 2 - 0.12), y * (PT / 2 - 0.12), ZT + z) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    corpo.tubo(P, 0.03, ZINCO, 5, True)
for x in (-1, -0.33, 0.33, 1):
    for y in (-1, 1):
        q = (x * (LT / 2 - 0.12), y * (PT / 2 - 0.12))
        corpo.tubo([(*q, ZT), (*q, ZT + 1.0)], 0.03, ZINCO, 5)
for x, h in ((-2.2, 2.0), (0.9, 2.4)):
    corpo.tubo([(x, 0.3, ZT), (x, 0.3, ZT + h)], 0.035, ZINCO, 6)
corpo.sfera((0.9, 0.3, ZT + 2.45), (0.1, 0.1, 0.12), ROSSO, 2)
corpo.scatola((-0.8, -0.2, ZT + 0.3), (1.3, 0.9, 0.6), TELAIO, None, 0.04)

# ================================================================ quello che si legge sulle due facce
GIU = math.pi / 2


class Faccia:
    """v = -1 davanti, +1 dietro. s = metri verso destra per chi guarda."""

    def __init__(self, v, prof, nome):
        self.v, self.y, self.nome = v, v * (prof / 2 + 0.065), nome

    def p(self, s, z, f=0.0):
        return Vector((-self.v * s, self.y + self.v * f, z))

    def testo(self, nome, t, mat, s, z, alto, largo=None):
        return scritta(f'{nome}_{self.nome}', t, mat, TORRE, self.p(s, z, 0.02), (GIU, 0, 0 if self.v < 0 else math.pi), alto, largo)

    def piano(self, P, mat, f=0.01):
        P = [self.p(s, z, f) for s, z in P]
        if (P[1] - P[0]).cross(P[2] - P[0]).y * self.v < 0:
            P.reverse()
        luci.aggiungi(P, [list(range(len(P)))], mat)

    def riga(self, P, largo, mat, f=0.012, chiusa=False):  # linea piatta con gli spigoli a filo
        P = [Vector(q) for q in P]
        n = len(P)
        A, B = [], []
        for i in range(n):
            D = []
            if i or chiusa:
                D.append((P[i] - P[i - 1]).normalized())
            if i < n - 1 or chiusa:
                D.append((P[(i + 1) % n] - P[i]).normalized())
            N = [Vector((-d.y, d.x)) for d in D]
            m = N[0] if len(N) == 1 else (N[0] + N[1]) / max(1 + N[0].dot(N[1]), 0.5)
            A.append(P[i] + m * largo / 2)
            B.append(P[i] - m * largo / 2)
        for i in range(n if chiusa else n - 1):
            j = (i + 1) % n
            self.piano([A[i], A[j], B[j], B[i]], mat, f)


def scacchi(piano, x, z, q, col, righe, mat):
    for i in range(col):
        for j in range(righe):
            if (i + j) % 2 == 0:
                a, b = x + i * q, z + j * q
                piano([(a, b), (a + q, b), (a + q, b + q), (a, b + q)], mat)


CIELO = [materiale(f'torre_video_{k}', c, 0.5, luce=0.6) for k, c in enumerate(('#3f7fc4', '#6fa6d8', '#a9cbe6'))]
COLLI, ERBA = materiale('torre_video_colli', '#4d6b5a', 0.5, luce=0.5), materiale('torre_video_erba', '#7ea04a', 0.5, luce=0.6)
ASF, GOMMA = materiale('torre_video_asfalto', '#565a62', 0.5, luce=0.5), materiale('torre_video_gomma', '#101216', 0.5)
passo = (ZC - ZP - 1.5) / 10
for v, nome in ((-1, 'davanti'), (1, 'dietro')):
    c = Faccia(v, PC, nome)
    c.testo('overall', 'OVERALL', ARANCIO, 0.15, ZC - 0.72, 0.42, 2.4)
    for k, sigla in enumerate(SIGLE):
        z = ZC - 1.2 - (k + 0.5) * passo
        c.testo(f'posto_{k + 1:02d}', str(k + 1), BIANCO, -1.12, z - 0.05, 0.74, 0.86)
        c.testo(f'sigla_{k + 1:02d}', sigla, ARANCIO, 0.62, z - 0.05, 0.68, 1.75)
        g, x0, x1 = 0.24, -0.52, 1.6  # la linguetta grigia attorno alla sigla
        alto, basso = z + passo / 2 - 0.07, z - passo / 2 + 0.07
        arco = [(x0 + g - g * math.cos(a), alto - g + g * math.sin(a)) for a in [q * math.pi / 8 for q in range(5)]]
        c.riga([(-1.6, basso - 0.0), (x0 - 0.12, basso), (x0, basso + 0.12)] + arco + [(x1, alto)], 0.045, GRIGIO)
    t = Faccia(v, PT, nome)
    X = LT / 2 - 0.22
    za, zb = ZTB + 1.75, ZT - 3.55  # il video sta in mezzo
    # in alto il pannello rosso del circuito
    t.piano([(-X, zb + 0.05), (X, zb + 0.05), (X, ZT - 0.22), (-X, ZT - 0.22)], ROSSO, 0.008)
    scacchi(lambda P, m: t.piano(P, m, 0.014), -X + 0.12, ZT - 2.2, 0.3, 4, 6, BIANCO)
    t.riga([(0.95 + 3.4 * a, ZT - 1.3 + 3.4 * b) for a, b in GIRO], 0.16, BIANCO, 0.016, True)
    t.testo('circuito', 'Circuit de', BIANCO, -1.0, ZT - 2.66, 0.36, 2.2)
    t.testo('circuito_2', 'Barcelona-Catalunya', BIANCO, 0.0, ZT - 3.16, 0.44, 5.2)
    # il video: cielo, colline, rettilineo in prospettiva e un'auto rossa
    H = zb - za
    q = lambda a, b: (-X + 2 * X * a, za + H * b)
    pi = lambda P, m, f: t.piano([q(a, b) for a, b in P], m, f)
    for k in range(3):
        pi([(0, 1 - k * 0.17), (1, 1 - k * 0.17), (1, 0.83 - k * 0.17), (0, 0.83 - k * 0.17)], CIELO[k], 0.008)
    pi([(0, 0), (1, 0), (1, 0.5), (0, 0.5)], ERBA, 0.009)
    pi([(0, 0.48), (0, 0.62), (0.16, 0.7), (0.34, 0.6), (0.55, 0.68), (0.78, 0.76), (1, 0.63), (1, 0.48)], COLLI, 0.0095)
    pi([(0.08, 0), (0.98, 0), (0.62, 0.49), (0.55, 0.49)], ASF, 0.012)
    for k in range(6):  # cordolo
        a, b = (k / 6) ** 0.7, ((k + 1) / 6) ** 0.7
        f = lambda g, l: (0.98 - 0.36 * g + l * (1 - g), 0.49 * g)
        pi([f(a, 0), f(a, 0.07), f(b, 0.07), f(b, 0)], BIANCO if k % 2 else ROSSO, 0.013)
    ax, az, k_ = 0.4, 0.1, 0.36
    pezzo = lambda P, m, f: pi([(ax + k_ * x, az + k_ * z * 1.15) for x, z in P], m, f)
    for s in (-1, 1):
        pezzo([(s * 0.5, 0), (s * 0.3, 0), (s * 0.3, 0.32), (s * 0.5, 0.32)], GOMMA, 0.015)
        pezzo([(s * 0.42, 0.14), (s * 0.28, 0.14), (s * 0.28, 0.4), (s * 0.42, 0.4)], GOMMA, 0.014)
    pezzo([(-0.54, 0.0), (0.54, 0.0), (0.54, 0.08), (-0.54, 0.08)], ROSSO, 0.018)
    pezzo([(-0.28, 0.08), (0.28, 0.08), (0.2, 0.34), (-0.2, 0.34)], ROSSO, 0.017)
    pezzo([(-0.09, 0.05), (0.09, 0.05), (0.06, 0.4), (-0.06, 0.4)], BIANCO, 0.019)
    pezzo([(-0.1, 0.32), (0.1, 0.32), (0.08, 0.52), (-0.08, 0.52)], GOMMA, 0.02)
    pezzo([(-0.36, 0.5), (0.36, 0.5), (0.36, 0.6), (-0.36, 0.6)], ROSSO, 0.016)
    # in basso temperatura e ora
    t.testo('gradi', '22°', ARANCIO, -2.1, ZTB + 1.0, 0.62, 1.2)
    t.testo('ora', '15:03:21', ARANCIO, 0.75, ZTB + 0.95, 0.86, 3.9)
    # moduli del pannello: fughe sottilissime
    for z in [ZTB + k * 1.6 for k in range(1, 6)]:
        t.riga([(-X, z), (X, z)], 0.02, SPENTO, 0.024)
    for x in (-LT / 6, LT / 6):
        t.riga([(x, ZTB + 0.2), (x, ZT - 0.2)], 0.02, SPENTO, 0.024)

# ---------------------------------------------------------------- fianchi: scacchi, tracciato e scritta che sale
for v, nome in ((1, 'destra'), (-1, 'sinistra')):
    x = v * (LC / 2 + 0.075)
    M = Matrix(((0, 0, v), (0, -v, 0), (1, 0, 0)))  # colonne: verso l'alto, alto delle lettere, fuori
    ob = scritta(f'fianco_{nome}', 'Circuit de Barcelona-Catalunya', SCRITTA, TORRE, (x, 0, ZP + 6.05), M.to_euler(), 1.2, 11.5)

    def piano(P, mat, f=0.0, x=x, v=v):
        P = [Vector((x + v * f, v * s, z)) for s, z in P]
        if (P[1] - P[0]).cross(P[2] - P[0]).x * v < 0:
            P.reverse()
        luci.aggiungi(P, [list(range(len(P)))], mat)
    scacchi(piano, -0.66, ZC - 1.55, 0.22, 6, 5, SCRITTA)
    G = [Vector((1.55 * a, ZC - 2.45 + 1.55 * b)) for a, b in GIRO]
    n = len(G)
    for i in range(n):
        d = (G[(i + 1) % n] - G[i]).normalized()
        w = Vector((-d.y, d.x)) * 0.038
        e = d * 0.02
        piano([G[i] + w - e, G[(i + 1) % n] + w + e, G[(i + 1) % n] - w + e, G[i] - w - e], SCRITTA)
corpo.oggetto('corpo', TORRE)
fianchi.oggetto('fianchi', TORRE)
luci.oggetto('pannelli', TORRE, liscio=0)

# ================================================================ vista: rettilineo, uscita dei box, persone (non si esporta)
luce_e_camera((-17, -42, 4), (-0.5, 0, 15.6), 34, cielo='#8fc0ea', forza=3.4, inclina=(52, 0, -32))
vista = bpy.data.collections['Vista']


def lista(nome, P, z, mat):
    Pezzo().aggiungi([(*p, z) for p in P], [list(range(len(P)))], mat).oggetto(nome, vista)


asfalto, prato = materiale('asfalto', '#585a5e', 0.9), materiale('prato', '#7d9a4c', 0.95)
ro, bi = materiale('vernice_rossa', '#c5202b', 0.7), materiale('vernice_bianca', '#eceeee', 0.7)
lista('prato', [(-3000, -3000), (3000, -3000), (3000, 3000), (-3000, 3000)], -0.06, prato)
lista('pista', [(-20, -900), (-5, -900), (-5, 900), (-20, 900)], -0.03, asfalto)
lista('corsia_box', [(5, -900), (13, -900), (13, 900), (5, 900)], -0.03, materiale('corsia', '#77797c', 0.9))
for x in (-19.7, -5.5):
    lista('riga', [(x, -900), (x + 0.2, -900), (x + 0.2, 900), (x, 900)], -0.02, bi)
lista('fondo_punta', [(-5, 6), (5, 6), (5, 60), (-5, 60)], -0.03, asfalto)
for k in range(9):  # la zebratura rossa e bianca davanti alla torre
    y = 7 + k * 5.4
    lista('zebra', [(-4.6, y + 4), (0, y), (4.6, y + 4), (4.6, y + 6.4), (0, y + 2.4), (-4.6, y + 6.4)], -0.015, ro)
    lista('zebra_b', [(-4.6, y + 6.4), (0, y + 2.4), (4.6, y + 6.4), (4.6, y + 7.4), (0, y + 3.4), (-4.6, y + 7.4)], -0.015, bi)
m_ = Pezzo()
muretto = materiale('muretto', '#d2d0ca', 0.9)
m_.scatola((-3.2, -62, 0.55), (0.4, 120, 1.1), muretto).scatola((3.2, -62, 0.55), (0.4, 120, 1.1), muretto).scatola((0, -2.21, 0.54), (5.99, 0.4, 1.1), muretto)
for k in range(12):
    m_.scatola((-3.42, -5 - k * 6, 0.55), (0.04, 2.9, 0.7), ro)
m_.oggetto('muretto_box', vista)
stoffa = materiale('persona', '#2d4d7c', 0.8)
for x, y in ((-2.0, -4.4), (1.9, -5.4), (7.5, -11)):
    q = Pezzo()
    for l in (-1, 1):
        q.tubo([(x + l * 0.11, y, 0), (x + l * 0.09, y, 0.92)], 0.085, stoffa); q.tubo([(x + l * 0.23, y, 1.44), (x + l * 0.3, y, 0.87)], 0.055, stoffa)
    q.sfera((x, y, 1.17), (0.22, 0.14, 0.36), stoffa, 2).sfera((x, y, 1.63), (0.1, 0.11, 0.125), stoffa, 2)
    q.oggetto('persona_1m75', vista)
a_ = Pezzo()  # sagoma di un'auto lunga 5 m, per la misura
ax, ay = -9.5, -9
a_.scatola((ax, ay, 0.4), (1.9, 4.9, 0.55), ro, None, 0.12).scatola((ax, ay - 0.3, 0.88), (1.5, 2.3, 0.5), materiale('auto_vetri', '#15181c', 0.2), None, 0.18)
for sx in (-0.9, 0.9):
    for sy in (-1.45, 1.5):
        a_.tubo([(ax + sx - 0.12, ay + sy, 0.34), (ax + sx + 0.12, ay + sy, 0.34)], 0.34, materiale('gomma', '#141414', 0.9), 16)
a_.oggetto('auto_5m', vista)

# ---------------------------------------------------------------- controlli
bpy.context.view_layer.update()
tri, su = 0, []
for ob in TORRE.objects:
    ob.data.calc_loop_triangles()
    tri += len(ob.data.loop_triangles)
    su += [ob.matrix_world @ q.co for q in ob.data.vertices]
for ob in TORRE.objects:  # ogni scritta guarda fuori
    if ob.name.startswith(('posto', 'sigla', 'ora', 'overall', 'gradi', 'circuito')):
        n = (ob.matrix_world.to_3x3() @ ob.data.polygons[0].normal).normalized()
        assert n.y * (-1 if ob.name.split('.')[0].endswith('davanti') else 1) > 0.99, ob.name
    if ob.name.startswith('fianco_'):
        n = (ob.matrix_world.to_3x3() @ ob.data.polygons[0].normal).normalized()
        assert n.x * (1 if ob.name.endswith('destra') else -1) > 0.99, ob.name
        zz = [(ob.matrix_world @ q.co).z for q in ob.data.vertices]
        assert min(zz) > ZP + 0.2 and max(zz) < ZC - 3.1, (min(zz), max(zz))
print('triangoli', tri, 'oggetti', len(TORRE.objects))
print('ingombro', [round(f(q[i] for q in su), 1) for i in range(3) for f in (min, max)])
for schermo in bpy.data.screens:
    for area in schermo.areas:
        if area.type == 'VIEW_3D':
            area.spaces[0].shading.type = 'MATERIAL'
            area.spaces[0].region_3d.view_perspective = 'CAMERA'
            area.spaces[0].clip_end = 3000
if '--prova' not in sys.argv:
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(QUI, 'torre-barcellona.blend'), compress=True)
