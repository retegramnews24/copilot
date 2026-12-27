# Oggetti tipici delle piste (docs/oggetti-piste.md): Brands Hatch, il palazzo bianco coi balconi sul rettilineo e i box con la torre.
#   python blender/brandshatch_build.py [--prova] [--vedi cartella]   (bpy; oppure blender -b --factory-startup --python …)
# Scrive blender/palazzo-brandshatch.blend e blender/box-brandshatch.blend. Metri, davanti verso -Y. Niente marchi veri.
# Misurato (mezzo metro) sui punti laser del 2018 (© Environment Agency, Open Government Licence 3.0): pianta, piega e altezza di ogni
# corpo, cabine sul tetto, gradini del tetto dei box, torre rotonda, quota rispetto alla pista. A occhio, dalle foto del briefing
# ufficiale ai team e dalle viste da fuori: piani, balconi, vetrate, portoni, colori, gradoni davanti al palazzo.
import math
import os
import sys

import bpy  # noqa: F401  (prima di mathutils)

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
from fuji_build import salva  # noqa: E402
from kart_attrezzi import Pezzo, luce_e_camera, materiale, pulisci, raccolta, scritta  # noqa: E402


# misure lungo la pista: u metri dal traguardo nel senso di marcia, w metri a sinistra della mezzeria, z sopra la strada
class Corpo(Pezzo):
    verso, zero = 1, (72, 30)

    def p(self, u, w, z):
        return (self.verso * (u - self.zero[0]), self.verso * (w - self.zero[1]), z)

    # fetta dritta tra due punti della facciata (u, w): da `d0` a `d1` metri dietro la facciata; z sotto e sopra (anche in salita)
    def fetta(self, a, b, d0, d1, z0, z1, mat):
        lungo = math.hypot(b[0] - a[0], b[1] - a[1])
        n = (-(b[1] - a[1]) / lungo * self.verso, (b[0] - a[0]) / lungo * self.verso)  # verso dietro
        A0, A1 = z0 if isinstance(z0, tuple) else (z0, z0)
        B0, B1 = z1 if isinstance(z1, tuple) else (z1, z1)
        P = [(a, d0), (b, d0), (b, d1), (a, d1)]
        V = [self.p(q[0] + n[0] * d, q[1] + n[1] * d, z) for zz in ((A0, A1), (B0, B1)) for (q, d), z in zip(P, (zz[0], zz[1], zz[1], zz[0]))]
        self.aggiungi(V, [[3, 2, 1, 0], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]] if self.verso > 0 else
                      [[3, 2, 1, 0][::-1], [4, 5, 6, 7][::-1], [0, 1, 5, 4][::-1], [1, 2, 6, 5][::-1], [2, 3, 7, 6][::-1], [3, 0, 4, 7][::-1]], mat)


class Box(Corpo):
    verso, zero = -1, (-110, -30)


def lungo(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


def palazzo():
    pulisci()
    C = raccolta('Palazzo di Brands Hatch')
    BIANCO, TETTO = materiale('bianco', '#eceae3', .55), materiale('cemento', '#c9c9c4', .8)
    SCURO, VETRO = materiale('scuro', '#3a3d42', .7), materiale('vetro_scuro', '#22303a', .12, .3)
    ROSSO, GRADINI = materiale('rosso', '#c4343c', .6), materiale('gradini', '#9a9890', .9)
    PRATO = materiale('prato', '#5b9040', .95)
    m, t, v, g, r, s = (Corpo() for _ in range(6))
    TERRA = 4.7
    # i due blocchi: facciata (u, w), profondità, tetto, cabina sul tetto
    for (a, b, fondo, alto, cab, cima, ncab) in (((18, 27), (72.6, 25.7), 8.8, 16.6, (39.5, 50.2), 19.3, 5.3), ((75, 25.2), (124.5, 20.5), 9, 17.7, (94, 104.5), 20.6, 5.6)):
        m.fetta(a, b, 1.9, fondo, -4, alto, BIANCO)
        t.fetta(lungo(a, b, -.006), lungo(a, b, 1.006), -.3, fondo + .3, alto, alto + .3, TETTO)
        piani = [TERRA + (alto - TERRA) * k / 4 for k in range(4)]
        h = (alto - TERRA) / 4
        for k, z in enumerate(piani):
            m.fetta(a, b, 0, 1.95, z - .25 if k else -4, z, BIANCO)  # soletta
            m.fetta(a, b, 0, .16, z, z + 1.05, BIANCO if k else ROSSO)  # parapetto
            v.fetta(a, b, 1.8, 1.92, z + .1, z + h - .35, VETRO)
            v.fetta(b, a, -fondo - .06, -fondo + .06, z + 1.1, z + 2.2, SCURO)  # finestre dietro
        n = round(math.hypot(b[0] - a[0], b[1] - a[1]) / 5.5)
        for i in range(n + 1):  # setti tra un balcone e l'altro
            q = i / n
            m.fetta(lungo(a, b, q - .0025 if i else 0), lungo(a, b, q + .0025 if i < n else 1), .1, 1.95, TERRA, alto, BIANCO)
        q0, q1 = ((c - a[0]) / (b[0] - a[0]) for c in cab)
        c0, c1 = lungo(a, b, q0), lungo(a, b, q1)
        m.fetta(c0, c1, .9, .9 + ncab, alto + .3, cima, BIANCO)
        v.fetta(lungo(c0, c1, .04), lungo(c0, c1, .96), .8, .95, alto + 1, cima - .5, VETRO)
        t.fetta(lungo(c0, c1, -.03), lungo(c0, c1, 1.03), .5, 1.2 + ncab, cima, cima + .2, TETTO)
        for i in range(5):  # impianti
            c = lungo(a, b, .08 + .2 * i)
            t.fetta(c, (c[0] + 1.6, c[1] - .05), 6.6, 7.9, alto + .3, alto + 1.1, TETTO)
    # la scala tra i due blocchi e la palazzina bassa verso il traguardo
    v.fetta((72.6, 26.8), (75, 26.6), 0, 6, -4, 15.8, SCURO)
    m.fetta((3.2, 28), (17.4, 27.4), 0, 9.3, -4, 9.6, BIANCO)
    v.fetta((3.8, 28), (16.8, 27.42), -.08, .1, 5.2, 8.6, VETRO)
    t.fetta((2.8, 28), (17.7, 27.35), -.5, 9.6, 9.6, 9.95, ROSSO)
    # il terrapieno coi gradoni, dalla rete della pista fino ai piedi del palazzo
    for (a, b) in (((3, 14.6), (72.6, 14.2)), ((72, 14.2), (125.5, 11.5))):
        for k in range(8):
            s.fetta(a, b, k * 1.45, 12.6, -4, 2.6 + k * .28, GRADINI if k % 2 else PRATO)
    for o, nome in ((m, 'muri'), (t, 'tetti'), (v, 'facciata'), (s, 'gradoni')):
        o.oggetto(nome, C)
    scritta('scritta', 'CIRCOLO BINOTTOLAND', ROSSO, C, (-26.7, -3.62, 14.18), (math.pi / 2, 0, math.atan2(-1.3, 54.6)), alto=.8, largo=14)
    luce_e_camera((-75, -95, 34), (0, 0, 9), lente=34)
    salva('palazzo-brandshatch')


def box():
    pulisci()
    C = raccolta('Box di Brands Hatch')
    BIANCO, TETTO = materiale('bianco', '#eceae3', .55), materiale('cemento', '#bfc0bc', .8)
    SCURO, VETRO = materiale('scuro', '#3a3d42', .7), materiale('vetro_scuro', '#22303a', .12, .3)
    ROSSO, SERRANDA = materiale('rosso', '#c4343c', .6), materiale('serranda', '#7d838a', .6)
    m, t, v, r = (Box() for _ in range(4))
    # facciata curva: (u, w); il tetto scende a gradini col rettilineo. Quote del laser alzate di 1,9 m: nel gioco la corsia dei box è alta
    # come la pista, lì invece sta più in basso
    F = [(-223, -38), (-203, -34.6), (-181, -32.1), (-160, -29.8), (-139, -27.5), (-117, -26), (-96, -24.1), (-74, -22.9), (-53, -22.2), (-36, -21.8), (-10, -20.5), (2, -20)]
    terra = lambda u: 1.9 + pezzo(u)
    tetto = lambda u: 1.9 + (5.9 if u < -170 else 4.9 if u < -150 else 4.1 if u < -107 else 3.2 if u < -64 else 2.3 if u < -36 else 5.9)

    def sul(u):
        for a, b in zip(F, F[1:]):
            if a[0] <= u <= b[0]:
                return lungo(a, b, (u - a[0]) / (b[0] - a[0]))
        return F[-1]

    tagli = sorted({f[0] for f in F} | {-170, -150, -107, -64})
    for x, y in zip(tagli, tagli[1:]):
        a, b, alto = sul(x), sul(y), tetto((x + y) / 2)
        fondo = 8.7 if x < -200 else 10.4 if x < -36 else 10.8
        m.fetta(a, b, .1, fondo, -5, alto, BIANCO)
        t.fetta(a, b, -1.6, fondo + .25, alto, alto + .22, TETTO)
        r.fetta(a, b, -1.66, -1.56, alto - .5, alto + .24, ROSSO)
        n = max(1, round((y - x) / 5.4))
        for i in range(n):  # portoni: quattro chiusi ogni cinque
            c, d = lungo(a, b, (i + .06) / n), lungo(a, b, (i + .94) / n)
            z = terra((c[0] + d[0]) / 2)
            v.fetta(c, d, 0, .14, z, min(z + 2.9, alto - .55), SCURO if (round(x) + i * 3) % 5 else SERRANDA)
        if x >= -36:  # il piano di sopra, tutto vetri, col balcone
            v.fetta(a, b, -.02, .12, 4.4, 7.1, VETRO)
            m.fetta(a, b, -1.5, .1, 3.7, 3.95, BIANCO)
            m.fetta(a, b, -1.5, -1.4, 3.95, 4.9, BIANCO)
    # la torre in fondo: corpo squadrato, e verso la pista il cilindro di vetro su cui sta la direzione di gara
    m.fetta((1.6, -22), (12, -22), 0, 12, -5, 11.4, BIANCO)
    t.fetta((1.3, -21.7), (12.3, -21.7), 0, 12.6, 11.4, 11.7, TETTO)
    for k in range(3):
        v.fetta((12.06, -24), (12.05, -33), -.05, .05, 1.6 + 3.3 * k, 3.6 + 3.3 * k, VETRO)
        v.fetta((11, -34.06), (3, -34.06), -.08, .08, 1.6 + 3.3 * k, 3.6 + 3.3 * k, VETRO)
    c = m.p(8.4, -23.6, 0)
    MATTONI, NERO = materiale('mattoni', '#8a4a38', .9), materiale('nero', '#1d1e21', .45)
    CHIARO = materiale('vetro_chiaro', '#8fb0ae', .2, .2)
    a, k, n, w = Box(), Box(), Box(), Box()  # anelli, vetri, montanti e ringhiera, bandiere

    def anello(o, z0, z1, raggio, mat, lati=36):
        o.tornio([(z0, 0), (z0, raggio), (z1, raggio), (z1, 0)], mat, centro=(c[0], c[1], 0), asse='z', lati=lati, chiuso=False)

    giro = lambda i, quanti, raggio: (c[0] + raggio * math.cos(2 * math.pi * i / quanti), c[1] + raggio * math.sin(2 * math.pi * i / quanti))
    anello(a, -5, 2.2, 4.75, MATTONI)
    for z in (2.2, 6.2, 9.7):  # le fasce nere bordate di bianco
        anello(a, z, z + .9, 5, NERO)
        anello(a, z - .06, z + .12, 5.1, BIANCO)
        anello(a, z + .8, z + .96, 5.1, BIANCO)
    anello(a, 3.1, 3.95, 4.92, NERO)
    anello(k, 3.95, 6.2, 4.88, VETRO)
    anello(k, 7.1, 9.7, 4.88, VETRO)
    anello(k, 10.6, 12.4, 4.0, VETRO)
    for z0, z1, raggio in ((3.95, 6.14, 4.93), (7.16, 9.64, 4.93), (10.6, 12.3, 4.05)):
        for i in range(24):
            x, y = giro(i, 24, raggio)
            n.scatola((x, y, (z0 + z1) / 2), (.09, .09, z1 - z0), NERO)
            if raggio > 4.5 and (i * 7 + int(z0)) % 5 == 0:  # qualche vetro con la tenda chiara
                (x0, y0), (x1, y1) = giro(i + .08, 24, raggio), giro(i + .92, 24, raggio)
                V = [(x0, y0, z0 + .1), (x1, y1, z0 + .1), (x1, y1, z1 - .1), (x0, y0, z1 - .1)]
                k.aggiungi(V, [[0, 1, 2, 3], [3, 2, 1, 0]], CHIARO)
    for z in (10.9, 11.2, 11.5, 11.75):  # la ringhiera del balcone
        n.tubo([(*giro(i, 36, 4.98), z) for i in range(36)], .03, TETTO, 4, chiuso=True)
    for i in range(24):
        n.scatola((*giro(i, 24, 4.98), 11.2), (.06, .06, 1.15), TETTO)
    anello(a, 12.3, 14.2, 5.35, ROSSO)
    anello(a, 12.22, 12.34, 5.4, BIANCO)
    anello(a, 14.2, 14.9, 4.5, NERO)
    for i in range(4):  # le bandiere
        x, y = giro(i + .5, 4, 3.6)
        n.tubo([(x, y, 14.9), (x, y, 18.2)], .05, BIANCO, 5)
        V = [(x + .05 + .32 * h, y + .16 * math.sin(h * 1.7 + i), 17.9 - .13 * h - 1.5 * q) for h in range(5) for q in (0, 1)]
        Q = [[2 * h, 2 * h + 1, 2 * h + 3, 2 * h + 2] for h in range(4)]
        w.aggiungi(V, Q + [q[::-1] for q in Q], ROSSO)
    for o, nome in ((a, 'torre'), (k, 'torre_vetri'), (n, 'torre_montanti'), (w, 'bandiere')):
        o.oggetto(nome, C)
    for q, (z, alto) in enumerate(((2.65, .42), (6.65, .42), (10.15, .42), (13.25, .8))):  # verso la pista, sulla corona e sulle fasce
        raggio = 5.42 if q == 3 else 5.06
        for h in (-1, 0, 1):
            g = -math.pi / 2 + h * (.62 if q == 3 else .72)
            scritta('scritta_%d_%d' % (q, h + 1), 'BINOTTOLAND', BIANCO, C, (c[0] + raggio * math.cos(g), c[1] + raggio * math.sin(g), z), (math.pi / 2, 0, g + math.pi / 2), alto=alto, largo=2.4 if q == 3 else 1.7)
    for o, nome in ((m, 'muri'), (t, 'tetti'), (v, 'facciata'), (r, 'fasce')):
        o.oggetto(nome, C)
    q = m.p(-17, -19.28, 0)
    scritta('scritta', 'CIRCOLO BINOTTOLAND', ROSSO, C, (q[0], q[1] - .1, 4.42), (math.pi / 2, 0, math.atan2(1.3, 26)), alto=.7, largo=11)
    if '--torre' in sys.argv:  # da vicino, come nella foto
        luce_e_camera((c[0] + 17, -50, 4), (c[0] + 5, -4, 9), lente=38)
    else:
        luce_e_camera((-165, -62, 26), (-85, 0, 4), lente=34)
    salva('box-brandshatch')


def pezzo(u):
    Q = [(-223, 2.7), (-181, 1.5), (-139, .4), (-96, -.6), (-53, -1.7), (-10, -2)]
    for a, b in zip(Q, Q[1:]):
        if u <= b[0]:
            return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0])
    return -2


if __name__ == '__main__':
    palazzo()
    box()
