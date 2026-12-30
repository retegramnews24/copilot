# Oggetti tipici delle piste (docs/oggetti-piste.md): Misano, i box con la palazzina a punta e il ponte pedonale bianco.
#   python blender/misano_build.py [--prova] [--vedi cartella]   (bpy; oppure blender -b --factory-startup --python …)
# Scrive blender/box-misano.blend e blender/ponte-misano.blend. Metri, Z da terra, davanti verso -Y. Niente marchi veri.
# Misurato (mezzo metro) sulla foto aerea a 20 cm (© Regione Emilia-Romagna, RER 2023-24, CC BY 4.0): pianta di ogni corpo, terrazza coi
# travi bianchi, colori dei tetti, torrette, pieghe e larghezza del ponte. Le altezze vengono dalle ombre (un metro o due). A occhio,
# perché dall'alto non si vede: portoni, vetrate inclinate, lamelle, ringhiere, pile e scale del ponte.
import math
import os
import sys

import bpy  # noqa: F401  (prima di mathutils)
from mathutils import Matrix, Vector

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
from fuji_build import salva  # noqa: E402
from kart_attrezzi import Pezzo, luce_e_camera, materiale, pulisci, raccolta, scritta  # noqa: E402

# la misura è fatta lungo la pista: x metri dal traguardo nel senso di marcia, y metri a sinistra della mezzeria
ZERO = (-38, 30)


class Corpo(Pezzo):
    # giu: il rettilineo sale di 3 m dalla palazzina alla fine dei box, ogni palazzo ha il suo piano terra
    def __init__(self, giu=0.0):
        super().__init__()
        self.giu = giu

    def punto(self, x, y, z):
        return Vector((x - ZERO[0], y - ZERO[1], z + self.giu))

    def box(self, x0, x1, y0, y1, z0, z1, mat):
        return self.scatola(self.punto((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (x1 - x0, y1 - y0, z1 - z0), mat)

    def lastra(self, pianta, z0, z1, mat):  # un contorno qualunque, tirato su
        return self.pelle([[self.punto(x, y, z) for x, y in pianta] for z in (z0, z1)], mat)

    def spiovente(self, x0, x1, sotto, sopra, spesso, mat):  # parete inclinata: sotto e sopra sono (y, z)
        (a, za), (b, zb) = sotto, sopra
        return self.pelle([[self.punto(x, *q) for q in ((a, za), (b, zb), (b + spesso, zb), (a + spesso, za))] for x in (x0, x1)], mat)


NERO_PIANTA = [(-190, 30.3), (-187, 26.6), (-184, 23.4), (-182, 22), (-180, 21.4), (-135, 21.4), (-135, 39.6), (-176, 39.6),
               (-180, 38.8), (-184, 36.4)]
TERRAZZA = [(-135, 21.4), (-86.6, 21.4), (-86.6, 36.6), (-91, 37), (-97, 39.4), (-100, 39.6), (-135, 39.6)]


def dentro(pianta, k):  # la stessa pianta, più stretta di k metri (non dalla parte della terrazza)
    cx, cy = -160, 30.5
    return [(x + (k if x < cx else 0), y + (k if y < cy else -k)) for x, y in pianta]


def box():
    pulisci()
    C = raccolta('Box di Misano')
    MURO, BIANCO = materiale('muro', '#c9c8c4', .85), materiale('bianco', '#efeeea', .6)
    GRIGIO, NERO = materiale('cemento', '#a9adb0', .9), materiale('nero', '#2a2d31', .7)
    CHIAZZE, VERDE = materiale('terrazza', '#b3b0a8', .95), materiale('verde_acqua', '#7fc0a5', .9)
    CREMA, FERRO = materiale('crema', '#c9d0ac', .9), materiale('ferro', '#5d6369', .5, .3)
    VETRO, AZZURRO = materiale('vetro_scuro', '#22323a', .12, .3), materiale('lucernario', '#6f92ad', .2, .2)
    SERRANDA, ROSSO = materiale('serranda', '#7d838a', .6), materiale('rosso', '#b8323a', .6)

    # ---- la palazzina nuova: punta a cuneo verso l'ultima curva, tetto chiuso, poi la terrazza coi travi bianchi
    giu = -1.6
    m, f, t, g = Corpo(giu), Corpo(giu), Corpo(giu), Corpo(giu)
    m.lastra(dentro(NERO_PIANTA, 1.2), -3, 8.4, NERO)
    m.lastra(NERO_PIANTA, 4.5, 5.3, NERO)
    f.lastra(dentro(NERO_PIANTA, 1), 5.3, 8, VETRO)
    m.lastra(NERO_PIANTA, 8, 8.8, NERO)
    f.lastra(dentro(NERO_PIANTA, 1.6), 8.8, 12.4, VETRO)
    m.lastra(NERO_PIANTA, 12.4, 13.7, NERO)
    t.lastra(NERO_PIANTA, 13.7, 14, GRIGIO)
    m.lastra([(x, y + (1.2 if y < 30 else -1.2)) for x, y in TERRAZZA], -3, 8, NERO)
    m.lastra(TERRAZZA, 4.5, 5.3, NERO)
    m.lastra(TERRAZZA, 8, 8.5, NERO)
    t.lastra(TERRAZZA, 8.5, 8.75, GRIGIO)
    f.box(-134.5, -87, 22.45, 22.65, 5.4, 7.9, VETRO)
    # impianti bianchi, cabina e lucernari
    t.box(-179.3, -153.6, 23.7, 34, 14, 16.4, BIANCO)
    for a, b, c, d, h in ((-175.6, -171.8, 25.4, 29.6, 18), (-169.5, -166, 30, 31.8, 17.6), (-163.5, -161.5, 26.6, 30.4, 17.8), (-170, -165, 25.6, 28.6, 17.2)):
        t.box(a, b, c, d, 16.4, h, BIANCO if h > 17.4 else FERRO)
    t.box(-147.2, -134.8, 34.4, 38.8, 14, 15, BIANCO)
    f.box(-143.5, -137.4, 29.8, 32.4, 14, 14.12, NERO)
    for x in (-133, -109):
        f.box(x, x + 9, 35.3, 37.2, 8.75, 9.3, AZZURRO)
    # il blocco bianco in fondo alla terrazza, e il raccordo coi box vecchi
    m.box(-98.8, -86.6, 23.2, 32.6, 8.75, 13.6, BIANCO)
    f.box(-98, -87.4, 23.08, 23.3, 9.6, 12.6, VETRO)
    m.box(-86.6, -75.4, 24, 36.4, -3, 7.2, MURO)
    t.box(-86.6, -75.4, 23.8, 36.6, 7.2, 7.5, GRIGIO)
    t.box(-86, -78.6, 25.2, 32.4, 7.5, 9, BIANCO)
    # travi bianchi sopra la terrazza: uno ogni 6 m
    for x in [-134.6, *[-129 + 6 * i for i in range(5)]]:
        t.box(x - .2, x + .2, 21.2, 34.5, 13.1, 13.6, BIANCO)
        for y in (21.7, 32.4):
            g.box(x - .15, x + .15, y - .15, y + .15, 8.75, 13.1, BIANCO)
    for y in (23.6, 32.4):
        t.box(-134.6, -98.8, y - .2, y + .2, 13.15, 13.55, BIANCO)
    # portoni e lamelle della facciata nera
    for i in range(15):
        x = -178.6 + i * 6.1
        f.box(x, x + 5.2, 22.5, 22.7, 0, 3.7, NERO if i % 3 else SERRANDA)
        m.box(x + 5.35, x + 5.95, 21.7, 22.7, 0, 4.5, NERO)
    for i in range(46):
        x = -179.6 + 2 * i
        g.box(x, x + .12, 21.75, 22.6, 5.3, 8, FERRO)
        if x < -135.5:
            g.box(x, x + .12, 22.3, 23.1, 8.8, 12.4, FERRO)
    ringhiera(g, -134.4, -86.8, 21.6, 8.75, FERRO)

    # ---- i box vecchi: due tratti a quote diverse, la vetrata inclinata verso la pista e la terrazza sopra
    vm, vf, vt, vg = Corpo(), Corpo(), Corpo(), Corpo()
    for a, b, giu in ((-74, -.4, -.45), (-.4, 113.4, .55)):
        for o in (vm, vf, vt, vg):
            o.giu = giu
        vm.box(a, b, 22.8, 32.4, -3, 6.9, NERO)
        vm.box(a, b, 32.4, 32.7, -3, 7.6, MURO)
        vm.box(a, b, 21.9, 23, 3.9, 4.5, NERO)
        vf.spiovente(a + .2, b - .2, (22.5, 4.5), (21.6, 6.7), .4, VETRO)
        vm.box(a, b, 21.4, 32.6, 6.7, 7.3, NERO)
        n = round((b - a) / 5.7)
        for i in range(n):
            x, largo = a + (b - a) * i / n, (b - a) / n
            vf.box(x + .35, x + largo - .35, 22.7, 22.9, 0, 3.4, SERRANDA if (i * 3) % 7 < 3 else NERO)
            vm.box(x - .3, x + .3, 22.2, 23, 0, 3.9, MURO)
            for h in range(3):
                vg.spiovente(x + h * largo / 3 - .06, x + h * largo / 3 + .06, (22.4, 4.5), (21.45, 6.8), .12, FERRO)
        for k in range(2):  # i gradoni bianchi davanti
            vt.box(a, b, 22.3 + k * .8, 24, 7.3 + .35 * k, 7.65 + .35 * k, BIANCO if k else MURO)
        ringhiera(vg, a, b, 21.6, 7.3, NERO, fuori=.5)
    vt.giu = -.45
    vt.box(-74, -.4, 24, 32.4, 7.3, 7.6, CHIAZZE)
    vt.giu = .55
    for a, b, mat in ((-.4, 31, VERDE), (31, 57, CREMA), (57, 113.4, VERDE)):
        vt.box(a, b, 24, 32.4, 7.3, 7.6, mat)
    # il piano in più al traguardo: vetrata inclinata e tetto nero che sporge
    for o in (vm, vf, vt, vg):
        o.giu = -.45
    vm.box(-37.6, -.8, 24.4, 32.2, 7.3, 11.4, NERO)
    vf.spiovente(-37.4, -1, (23.9, 8), (22.7, 11), .5, VETRO)
    vm.box(-37.9, -.5, 21.5, 32.6, 11.2, 12, NERO)
    vt.box(-37.9, -.5, 21.5, 32.6, 12, 12.25, CHIAZZE)
    for i in range(19):
        x = -37.4 + i * 2.02
        vg.spiovente(x - .06, x + .06, (23.75, 8), (22.5, 11.1), .14, FERRO)
    # torrette con gli impianti sul tetto e corpi scala sul retro
    for a, b, giu in ((-45.6, -37.9, -.45), (-.4, 8.2, -.45)):
        vm.giu = vt.giu = giu
        vm.box(a, b, 25, 30.5, 7.3, 10.6, MURO)
        for i in range(3):
            for k in range(3):
                vt.box(a + .9 + i * 2.2, a + 2.5 + i * 2.2, 25.7 + k * 1.6, 26.7 + k * 1.6, 10.6, 11.5, BIANCO)
    for x, giu in ((-74.3, -.6), (-25.6, -.45), (24.2, .55), (85, .55)):
        vm.giu = vt.giu = vf.giu = giu
        vm.box(x - 2.6, x + 2.6, 32.6, 44.4, -3, 8.6, MURO)
        vt.box(x - 2.8, x + 2.8, 32.4, 44.6, 8.6, 8.9, GRIGIO)
        vf.box(x - 1.2, x + 1.2, 38, 42.5, 8.9, 9.3, AZZURRO)
    vm.giu = vt.giu = vf.giu = .55
    vm.box(109.2, 113.8, 32.4, 39.4, -3, 9.4, MURO)
    for i in range(2):
        for k in range(4):
            vt.box(109.8 + i * 2, 111.3 + i * 2, 33.2 + k * 1.5, 34.2 + k * 1.5, 9.4, 10.2, BIANCO)
    vm.box(113.4, 115.4, 24, 30, -3, 5, NERO)
    # il podio al traguardo, sulla terrazza
    r = Corpo(.55)
    r.box(12, 22, 24.6, 31, 7.6, 8.2, NERO)
    r.box(12, 22, 30.4, 31, 8.2, 11.6, ROSSO)
    for x, h, mat in ((14.6, .6, BIANCO), (17, 1, ROSSO), (19.4, .4, BIANCO)):
        r.box(x - 1.1, x + 1.1, 27, 28.6, 8.2, 8.2 + h, mat)

    for o, nome in ((m, 'muri_nuovi'), (f, 'vetri_nuovi'), (t, 'tetti_nuovi'), (g, 'lamelle'), (vm, 'muri'), (vf, 'vetri'), (vt, 'tetti'), (vg, 'ringhiere'), (r, 'podio')):
        o.oggetto(nome, C)
    dritta = (math.pi / 2, 0, 0)
    scritta('scritta_nuova', 'CIRCOLO BINOTTOLAND', BIANCO, C, m.punto(-157, 21.36, 13.05), dritta, alto=.85, largo=20)
    scritta('scritta', 'BINOTTOLAND', BIANCO, C, Corpo(-.45).punto(-19.2, 21.46, 11.6), dritta, alto=.6, largo=16)
    scritta('scritta_podio', 'BINOTTOLAND', BIANCO, C, r.punto(17, 30.36, 10.7), dritta, alto=.9, largo=8.6)
    luce_e_camera((-185, -75, 34), (-85, 0, 4), lente=26)
    salva('box-misano')


def ringhiera(g, a, b, y, z, mat, fuori=0.0):  # montanti (inclinati di «fuori» metri) e corrimano
    n = round((b - a) / 2.4)
    for i in range(n + 1):
        x = a + (b - a) * i / n
        g.spiovente(x - .05, x + .05, (y + fuori, z), (y, z + 1.25), .1, mat)
    g.box(a, b, y, y + .08, z + 1.2, z + 1.28, mat)
    g.box(a, b, y + fuori / 2, y + fuori / 2 + .05, z + .62, z + .67, mat)


# il ponte: dove passa (x, y come sopra; zero a x 136 in mezzo alla strada), quota del piano
GIUNTI = [(136.5, 38, 5.2), (136.6, 15.6, 5.2), (137, -18.5, 5.2), (137.2, -50.5, 5.2), (131.2, -82.5, 5.2), (124.7, -117.2, 5.2), (122.2, -130.4, 1.6)]


def ponte():
    pulisci()
    C = raccolta('Ponte pedonale di Misano')
    BIANCO, GRIGIO = materiale('bianco', '#e6e7e6', .55), materiale('cemento', '#b0aea6', .9)
    FERRO, SCURO = materiale('ferro', '#8f959b', .5, .4), materiale('scuro', '#44474d', .7)
    VERDE = materiale('verde_acqua', '#1f8f78', .6)
    p, t, k, s, largo, alto = Pezzo(), Pezzo(), Pezzo(), Pezzo(), 1.95, 2.6
    G = [Vector((x - 136, y, z)) for x, y, z in GIUNTI]

    def tratto(a, b, ripieno=True):
        # una campata: piano, due fianchi chiusi a pannelli, traliccio leggero sopra
        d = (b - a)
        lung, u = d.length, d.normalized()
        n = Vector((-u.y, u.x, 0)).normalized()
        q = lambda c, l, z: a + u * c + n * l + Vector((0, 0, z))  # noqa: E731
        k.pelle([[q(c, l, z) for l, z in ((-largo, -.25), (largo, -.25), (largo, .02), (-largo, .02))] for c in (0, lung)], GRIGIO)
        for v in (-1, 1):
            p.pelle([[q(c, v * (largo + e), z) for e, z in ((-.05, -.3), (.05, -.3), (.05, alto), (-.05, alto))] for c in (0, lung)], BIANCO)
            for z in (-.3, alto):  # i correnti
                p.pelle([[q(c, v * largo + e, z + h) for e, h in ((-.14, -.12), (.14, -.12), (.14, .12), (-.14, .12))] for c in (0, lung)], BIANCO)
            for i in range(round(lung / 1.45) + 1):  # le coste dei pannelli
                c = lung * i / round(lung / 1.45)
                t.pelle([[q(c + w, v * (largo + e), z) for w, e in ((-.05, .03), (.05, .03), (.05, .13), (-.05, .13))] for z in (-.2, alto)], FERRO)
        m = max(2, round(lung / 2.9))
        for i in range(m):
            c0, c1 = lung * i / m, lung * (i + 1) / m
            t.tubo([q(c0, -largo, alto), q(c0, largo, alto)], .06, BIANCO, 4)
            t.tubo([q(c0, -largo, alto), q(c1, largo, alto)], .045, BIANCO, 4)
            t.tubo([q(c0, largo, alto), q(c1, -largo, alto)], .045, BIANCO, 4)

    for a, b in zip(G, G[1:]):
        tratto(a, b)
    # la scala piegata verso il paddock, a nord, e quella di lato sul terrapieno
    for a, b in ((Vector((.5, 38, 5.2)), Vector((10.8, 43.8, 0))), (Vector((-.9, -19.6, 5.2)), Vector((-10.6, -19.6, 1.4)))):
        d = b - a
        u = Vector((d.x, d.y, 0))
        lung = u.length
        u.normalize()
        n, mezza = Vector((-u.y, u.x, 0)), 1.7 if d.y else 1.05
        for i in range(20):
            c = a + d * ((i + .5) / 20)
            k.pelle([[c + u * w + n * l + Vector((0, 0, z)) for l, z in ((-mezza, -.2), (mezza, -.2), (mezza, .05), (-mezza, .05))] for w in (-lung / 40, lung / 40)], GRIGIO)
        for v in (-1, 1):
            p.aggiungi([a + n * v * mezza + Vector((0, 0, -.3)), a + n * v * mezza + Vector((0, 0, alto if d.y else 1.1)),
                        b + n * v * mezza + Vector((0, 0, alto if d.y else 1.1)), b + n * v * mezza + Vector((0, 0, -.3))], [[0, 1, 2, 3], [3, 2, 1, 0]], BIANCO)
        k.scatola((b.x, b.y, b.z / 2 - 1.6), (2.4, 3, b.z + 3.2), GRIGIO)
    # le pile, coppie di colonne bianche col traverso: sempre fuori dalle barriere
    for x, y, u in ((136.6, 28.6, 0), (137, -18.5, 0), (137.2, -50.5, .1), (131.6, -80.4, .18), (124.5, -118.6, .18)):
        for v in (-1.45, 1.45):
            k.tornio([(-4, .28), (4.9, .28)], BIANCO, centro=(x - 136 + v * math.cos(u), y + v * math.sin(u), 0), asse='z', lati=10, chiuso=False)
        k.scatola((x - 136, y, 4.72), (3.9, .5, .45), GRIGIO, Matrix.Rotation(u, 3, 'Z'))
    # il pannello sopra il rettilineo, dalla parte di chi arriva
    s.scatola((-1.68 + .22, 0, 6.55), (.08, 13, 1.9), VERDE)
    s.scatola((-1.68 + .25, 0, 6.55), (.08, 13.3, 2.15), SCURO)
    p.oggetto('fianchi', C)
    t.oggetto('traliccio', C)
    k.oggetto('struttura', C)
    s.oggetto('pannello', C)
    scritta('scritta', 'BINOTTOLAND', BIANCO, C, (-1.68 + .16, 0, 6.55), (math.pi / 2, 0, -math.pi / 2), alto=1.15, largo=11.5)
    luce_e_camera((-62, 26, 17), (0, -22, 3), lente=30)
    salva('ponte-misano')


if __name__ == '__main__':
    box()
    ponte()
