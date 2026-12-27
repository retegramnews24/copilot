# Oggetti tipici delle piste (docs/oggetti-piste.md): Magny-Cours, i box col tetto curvo e la passerella sulla linea di partenza.
#   python blender/magnycours_build.py [--prova] [--vedi cartella]   (bpy; oppure blender -b --factory-startup --python …)
# Scrive blender/box-magnycours.blend e blender/ponte-magnycours.blend. Metri, Z dal traguardo, davanti verso -Y. Niente marchi veri.
# Misurato (mezzo metro) sul rilievo laser LiDAR HD e sulla foto aerea a 20 cm (© IGN, Licence Ouverte 2.0): pianta, altezze e curva di
# ogni tetto, passerella. A occhio, dalle foto dei briefing ufficiali: portoni, pilastri, vetrate verdi inclinate, tralicci, lamiere.
import math
import os
import sys

import bpy  # noqa: F401  (prima di mathutils)
from mathutils import Vector

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
from fuji_build import salva  # noqa: E402
from kart_attrezzi import Pezzo, luce_e_camera, materiale, pulisci, raccolta, scritta  # noqa: E402

# la misura è fatta lungo il rettilineo: x metri dal traguardo nel senso di marcia, y metri a sinistra della mezzeria
ZERO = (95, 24)
DRITTA = (math.pi / 2, 0, 0)

# i tetti di traverso, dal laser: (y, quota)
TETTO = [(24.2, 13.3), (26, 13.9), (28, 14.4), (30, 14.8), (32, 15), (34, 15), (36, 14.6), (38, 13.3), (39.6, 12)]
TETTO_ALTO = [(26, 14), (28, 15.3), (30, 16.6), (32, 17.7), (34, 18.5), (36, 17), (38, 14.1)]
TETTO_ALI = [(39, 13.6), (42, 13.8), (44, 14), (46, 14.4), (48, 15), (50, 15.2), (52, 14.9), (54, 14.1), (56.5, 10.8)]
TETTO_TORRE = [(24.8, 16.4), (26, 17.3), (28, 18), (30, 18.3), (32, 18.4), (34, 18.3), (36, 17.9), (38, 17.6), (40, 18.1), (42, 18.4), (44.5, 18)]


class Corpo(Pezzo):
    def punto(self, x, y, z):
        return Vector((x - ZERO[0], y - ZERO[1], z))

    def box(self, x0, x1, y0, y1, z0, z1, mat):
        return self.scatola(self.punto((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (x1 - x0, y1 - y0, z1 - z0), mat)

    def lungo(self, x0, x1, profilo, mat):  # un contorno (y, z) tirato lungo il rettilineo
        return self.pelle([[self.punto(x, y, z) for y, z in profilo] for x in (x0, x1)], mat)

    def volta(self, x0, x1, curva, spesso, mat):  # un tetto curvo
        return self.lungo(x0, x1, [*curva, *[(y, z - spesso) for y, z in reversed(curva)]], mat)

    def spiovente(self, x0, x1, sotto, sopra, spesso, mat):  # parete inclinata: sotto e sopra sono (y, z)
        (a, za), (b, zb) = sotto, sopra
        return self.lungo(x0, x1, [(a, za), (b, zb), (b + spesso, zb), (a + spesso, za)], mat)


def lane(x):  # quota della corsia dei box, che scende
    return -.009 * max(0, x)


def box():
    pulisci()
    C = raccolta('Box di Magny-Cours')
    BIANCO, LAMIERA = materiale('bianco', '#e4e5e3', .6), materiale('lamiera', '#a7b1b7', .45, .35)
    GRIGIO, SCURO = materiale('cemento', '#9fa3a4', .9), materiale('scuro', '#30363b', .7)
    VETRO, SERRANDA = materiale('vetro_verde', '#2f6f63', .12, .35), materiale('serranda', '#8a9096', .6)
    FERRO, ROSSO = materiale('ferro', '#79838a', .5, .4), materiale('rosso', '#b8323a', .6)
    m, f, t, g, r = Corpo(), Corpo(), Corpo(), Corpo(), Corpo()

    # ---- il corpo lungo: garage sotto, vetrata verde inclinata in fuori, traliccio aperto sotto la gronda
    a, b = 13.5, 204
    m.box(a, b, 27.6, 38.6, -4, 12, LAMIERA)
    m.box(a, b, 25.2, 27.6, 2.9, 3.6, BIANCO)
    f.spiovente(a + .1, b - .1, (27, 3.6), (25.1, 11.2), .3, VETRO)
    m.box(a, b, 25, 28, 11.2, 11.6, BIANCO)
    t.volta(a, b, TETTO, .35, LAMIERA)
    for x0, x1 in ((100, 157), (167, 204)):  # il piano in più, col tetto che sale all'indietro
        t.lungo(x0, x1, [(26, 13.4), *TETTO_ALTO, (38, 13)], LAMIERA)
        f.spiovente(x0 + .4, x1 - .4, (26.3, 14.34), (33.2, 18.18), .12, SCURO)
        for i in range(round((x1 - x0) / 4) + 1):
            x = x0 + .15 + i * (x1 - x0 - .3) / round((x1 - x0) / 4)
            g.spiovente(x - .12, x + .12, (26.2, 14.4), (33.4, 18.4), .16, LAMIERA)
    n = 32
    largo = (b - a) / n
    for i in range(n):
        x = a + largo * i
        z = lane(x + largo)
        m.box(x - .35, x + .35, 25.6, 27.6, -4, 2.9, BIANCO)
        f.box(x + .5, x + largo - .5, 27.3, 27.6, -3, z + 3.05, SERRANDA if i % 5 else SCURO)
        for h in range(1, 5):
            g.box(x + .5, x + largo - .5, 27.24, 27.3, z + .6 * h, z + .6 * h + .06, FERRO)
        # il telaio della vetrata, e il traliccio sotto la gronda
        for h in range(4):
            g.spiovente(x + h * largo / 4 - .06, x + h * largo / 4 + .06, (26.9, 3.6), (25, 11.2), .14, BIANCO if h == 0 else FERRO)
        g.tubo([g.punto(x, 25.1, 11.6), g.punto(x + largo / 2, 24.5, 13.3), g.punto(x + largo, 25.1, 11.6)], .07, FERRO, 4)
        g.tubo([g.punto(x, 27.6, 11.6), g.punto(x, 24.5, 13.3)], .07, FERRO, 4)
    for k in (1, 2, 3):
        y, z = 27 - 1.9 * k / 4, 3.6 + 7.6 * k / 4
        g.box(a, b, y - .1, y + .05, z - .06, z + .06, FERRO)
    # retro: finestre in fila, e il muro in fondo
    f.box(a + 1, b - 1, 38.6, 38.7, 8, 10, SCURO)
    m.box(204, 206.4, 34, 38, -4, 6.8, GRIGIO)
    m.box(204, 206.4, 43.5, 49, -4, 12, GRIGIO)

    # ---- le cinque ali verso il paddock
    for x0, x1 in ((45, 54), (80.5, 90), (116.5, 125.5), (152, 161.5), (196, 204.5)):
        m.box(x0 + .3, x1 - .3, 38.6, 56, -4, 10.7, LAMIERA)
        m.lungo(x0 + .3, x1 - .3, [(38.6, 10.7), *[(y, z - .2) for y, z in TETTO_ALI], (56, 10.7)], LAMIERA)
        t.volta(x0, x1, TETTO_ALI, .3, LAMIERA)
        f.box(x0 + 1, x1 - 1, 56, 56.12, -1, 9.6, VETRO)
        for k in range(5):
            x = x0 + 1 + k * (x1 - x0 - 2) / 4
            g.box(x - .08, x + .08, 56, 56.25, -1, 9.6, BIANCO)
        for z in (2.6, 6.2):
            g.box(x0 + 1, x1 - 1, 56, 56.25, z - .2, z + .2, BIANCO)

    # ---- la torre della direzione gara, prima del traguardo: tetto a due onde, vetri, podio sopra la corsia
    a, b = -12.4, 13.5
    m.box(a + .4, b, 26.2, 44.2, -4, 15.8, LAMIERA)
    m.lungo(a + .4, b, [(26.2, 15.8), *[(y, z - .2) for y, z in TETTO_TORRE[1:]], (44.2, 15.8)], LAMIERA)
    t.volta(a, b, TETTO_TORRE, .4, LAMIERA)
    f.spiovente(a + .5, b - .1, (26, 3.8), (25, 15.6), .3, VETRO)
    f.box(a + .28, a + .42, 27, 43.6, 3.8, 15.2, VETRO)
    for z in (3.4, 7.3, 11.3, 15.5):
        y = 26 - (z - 3.8) / 11.8
        m.box(a + .3, b, y - .3, y + .5, z - .22, z + .22, BIANCO)
        m.box(a + .1, a + .5, 26.4, 44, z - .22, z + .22, BIANCO)
    for i in range(18):
        x = a + .5 + i * (b - a - .6) / 17
        g.spiovente(x - .06, x + .06, (25.9, 3.8), (24.9, 15.5), .14, BIANCO if i % 4 == 0 else FERRO)
    for i in range(12):
        y = 27 + i * 16.6 / 11
        g.box(a + .16, a + .3, y - .06, y + .06, 3.8, 15.2, FERRO)
    for i in range(6):  # sotto è aperta, sui pilastri
        f.box(a + 1.2 + i * 4.1, a + 4.7 + i * 4.1, 26, 26.2, -3, 3, SCURO)
    # l'ala della torre verso il paddock e il corpo basso accanto
    m.box(-11.4, -2.6, 44.2, 51, -4, 18, LAMIERA)
    t.box(-11.6, -2.4, 44.2, 51.2, 18, 18.35, LAMIERA)
    m.box(-11.4, -2.6, 51, 76, -4, 12.6, LAMIERA)
    t.volta(-11.6, -2.4, [(51, 13.3), (56, 12.9), (62, 13), (68, 13.4), (73, 13), (76.3, 12)], .3, LAMIERA)
    f.box(-11.55, -11.4, 46, 75, 4, 10.5, VETRO)
    for i in range(16):
        g.box(-11.7, -11.5, 46 + i * 1.93 - .06, 46 + i * 1.93 + .06, 4, 10.5, FERRO)
    m.box(-.4, 8, 44.2, 49, -4, 13, GRIGIO)
    m.box(8, 12, 44.2, 49.2, -4, 11.6, GRIGIO)
    # il podio: terrazza a scacchi bianchi e rossi sopra la corsia, parapetto e tre gradini
    pianta = [(-5, 26), (-3, 22.6), (7, 22.6), (9, 26)]
    r.pelle([[r.punto(x, y, z) for x, y in pianta] for z in (2.9, 3.4)], BIANCO)
    for i in range(10):
        for k in range(3):
            if (i + k) % 2:
                r.box(-3 + i, -2 + i, 22.7 + k, 23.7 + k, 3.4, 3.43, ROSSO)
    for p, q in zip(pianta, pianta[1:]):
        g.tubo([g.punto(*p, 4.4), g.punto(*q, 4.4)], .05, BIANCO, 4)
        for h in range(4):
            x, y = (p[j] + (q[j] - p[j]) * h / 3 for j in (0, 1))
            g.box(x - .04, x + .04, y - .04, y + .04, 3.4, 4.4, BIANCO)
    for x, h, mat in ((-.2, .7, BIANCO), (2, 1.1, ROSSO), (4.2, .45, BIANCO)):
        r.box(x - 1, x + 1, 24, 25.2, 3.43, 3.43 + h, mat)

    for o, nome in ((m, 'muri'), (f, 'vetri'), (t, 'tetti'), (g, 'telaio'), (r, 'podio')):
        o.oggetto(nome, C)
    scritta('scritta', 'CIRCOLO BINOTTOLAND', BIANCO, C, m.punto(1, 24.45, 14.1), DRITTA, alto=1.1, largo=20)
    luce_e_camera((-160, -62, 26), (-60, 4, 6), lente=28)
    salva('box-magnycours')


# la passerella: chiusa da lamiere ondulate, dal secondo piano dei box alla tribuna, sopra la linea di partenza (x 202)
def ponte():
    pulisci()
    C = raccolta('Passerella di Magny-Cours')
    LAMIERA, GRIGIO = materiale('lamiera', '#98a1a8', .45, .4), materiale('cemento', '#b3b1aa', .9)
    FERRO, SCURO = materiale('ferro', '#5f686f', .5, .4), materiale('scuro', '#262b31', .7)
    BIANCO, VERDE = materiale('bianco', '#eceded', .6), materiale('verde', '#2f7f68', .6)
    p, k, s = Pezzo(), Pezzo(), Pezzo()
    y0, y1, largo, giu, su = -25.4, 24.2, 1.9, 5.05, 7.6
    k.scatola((0, (y0 + y1) / 2, giu + .12), (2 * largo, y1 - y0, .24), GRIGIO)
    p.scatola((0, (y0 + y1) / 2, su), (2 * largo + .3, y1 - y0, .12), LAMIERA)
    for v in (-1, 1):  # i fianchi: coste orizzontali della lamiera, pendono un poco in fuori
        fascia = 11
        profilo = []
        for i in range(fascia):
            z = giu + (su - giu) * i / fascia
            profilo += [(v * (largo + .02 + .02 * i), z), (v * (largo + .1 + .02 * i), z + .05), (v * (largo + .1 + .02 * i), z + .15)]
        profilo += [(v * (largo + .24), su), (v * (largo - .1), su), (v * (largo - .1), giu)]
        p.pelle([[Vector((x, y, z)) for x, z in profilo] for y in (y0, y1)], LAMIERA)
    # travi sotto, e le pile dentro il muretto dei box e dietro il guardrail
    for x in (-1.3, 1.3):
        k.scatola((x, (y0 + y1) / 2, giu - .18), (.3, y1 - y0, .36), FERRO)
    for y, w in ((9.55, .8), (-12.6, .9), (-24.4, .9)):
        k.scatola((0, y, giu / 2 - 1.8), (2.6, w, giu + 3.3), GRIGIO)
        k.scatola((0, y, giu - .5), (3.6, w + .1, .5), GRIGIO)
    # la scala verso la tribuna
    for i in range(16):
        z = giu - (i + 1) * .32
        k.scatola((0, y0 - .2 - i * .36, z), (3, .4, .12), GRIGIO)
    for x in (-1.5, 1.5):
        k.pelle([[Vector((x + e, y, z)) for y, z in ((y0, giu - .3), (y0, giu + 1.1), (y0 - 5.8, -.1), (y0 - 5.8, -1.5))] for e in (-.05, .05)], FERRO)
    # semafori della partenza e pannello, appesi dalla parte di chi arriva
    s.scatola((-largo - .5, .8, giu - .1), (.3, 3.4, 1.5), SCURO)
    for i in range(5):
        for h in range(2):
            s.scatola((-largo - .68, 2.1 - i * .65, giu + .25 - h * .6), (.08, .4, .4), FERRO)
    s.scatola((-largo - .5, -3.6, giu - .05), (.25, 3.4, .9), SCURO)
    for y in (13.5, -17.5):  # i due tondi ai lati del nome
        s.tornio([(-.06, 1.02), (.06, 1.02)], VERDE, centro=(-largo - .38, y, 6.35), asse='x', lati=20)
        s.tornio([(-.08, .8), (.02, .8)], BIANCO, centro=(-largo - .42, y, 6.35), asse='x', lati=20)
    p.oggetto('lamiere', C)
    k.oggetto('struttura', C)
    s.oggetto('semafori', C)
    verso = (math.pi / 2, 0, -math.pi / 2)
    scritta('scritta', 'MAGNY-COURS', SCURO, C, (-largo - .4, -1, 6.6), verso, alto=1.25, largo=12)
    for i, y in enumerate((13.5, -17.5)):
        scritta('tondo_%d' % i, 'B', VERDE, C, (-largo - .51, y, 6.35), verso, alto=1)
    luce_e_camera((-34, 3, 4), (0, -1, 5), lente=24)
    salva('ponte-magnycours')


if __name__ == '__main__':
    box()
    ponte()
