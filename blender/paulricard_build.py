# Oggetti tipici delle piste (docs/oggetti-piste.md): Paul Ricard, il palazzo dei box col podio rosso e la passerella sopra la pista.
#   python blender/paulricard_build.py [--prova] [--vedi cartella]   (bpy; oppure blender -b --factory-startup --python …)
# Scrive blender/box-paulricard.blend e blender/passerella-paulricard.blend. Metri, Z da terra, davanti verso -Y. Niente marchi veri.
# Misurato (mezzo metro) sul rilievo laser LiDAR HD e sulla foto aerea a 20 cm (© IGN, Licence Ouverte 2.0): pianta e altezza di ogni
# corpo del palazzo (terrazza a 4 m, piano di sopra col tetto in cotto a 10, corpo centrale, torri delle scale, ala nuova a 8), podio,
# bersaglio per terra; lunghezza, larghezza e altezza della passerella. A occhio, perché dall'alto non si vede: portoni, vetrate,
# parapetti, ombrelloni, traliccio e scale della passerella.
import math
import os
import sys

import bpy  # noqa: F401  (prima di mathutils)
from mathutils import Matrix, Vector

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
from fuji_build import salva  # noqa: E402
from kart_attrezzi import Pezzo, luce_e_camera, materiale, pulisci, raccolta, scritta  # noqa: E402

# la misura è fatta lungo la pista: x metri nel senso di marcia da 300 m prima del traguardo, y metri a destra della mezzeria. Nel
# modello X è al contrario (chi guarda dalla pista ha il senso di marcia a sinistra) e lo zero è a x 190, y 30
ZERO = (190, 30)
GIRO = math.atan2(23.5, 230.2)  # il palazzo vecchio non è parallelo alla pista
O = (5.5, 44.5)  # il suo angolo davanti


class Corpo(Pezzo):
    # scatole in metri lungo la facciata (u, nel senso di marcia) e in profondità (v), dritte o girate col palazzo vecchio
    def __init__(self, vecchio):
        super().__init__()
        self.a, self.o, self.giu = (GIRO, O, 0) if vecchio else (0, (0, 0), -.9)  # l'ala nuova sta più in basso: la pista scende

    def punto(self, u, v, z):
        c, s = math.cos(self.a), math.sin(self.a)
        return Vector((ZERO[0] - (self.o[0] + u * c + v * s), self.o[1] - u * s + v * c - ZERO[1], z + self.giu))

    def box(self, u0, u1, v0, v1, z0, z1, mat):
        return self.scatola(self.punto((u0 + u1) / 2, (v0 + v1) / 2, (z0 + z1) / 2), (u1 - u0, v1 - v0, z1 - z0), mat, Matrix.Rotation(self.a, 3, 'Z'))


def palazzo():
    pulisci()
    C = raccolta('Box di Paul Ricard')
    MURO, BIANCO = materiale('muro', '#d9cfbd', .85), materiale('bianco', '#efece4', .6)
    COTTO, GRIGIO = materiale('cotto', '#b9785a', .85), materiale('cemento', '#b7b0a2', .9)
    SCURO, ROSSO = materiale('scuro', '#44474d', .7), materiale('rosso', '#c4343c', .6)
    BLU, VETRO = materiale('blu', '#3f86bd', .6), materiale('vetro_scuro', '#22303a', .12, .3)
    SERRANDA = materiale('serranda', '#7d838a', .6)

    m, p, g, r, f = Corpo(1), Corpo(1), Corpo(1), Corpo(1), Corpo(1)
    # pianterreno coi box e la terrazza sul tetto, piano di sopra col tetto in cotto
    m.box(0, 231, 0, 19.5, -3, 3.9, MURO)
    m.box(-.3, 231.3, -.8, 9.2, 3.9, 4.25, GRIGIO)
    m.box(231, 262, 6, 19, -3, 3.9, MURO)
    m.box(231, 262, 5.6, 10, 3.9, 4.25, GRIGIO)
    m.box(20.5, 245, 9.2, 19.5, 3.9, 9.5, BIANCO)
    p.box(20, 245.5, 8, 20.1, 9.5, 10.1, COTTO)
    p.box(19.8, 245.7, 7.7, 8, 9.35, 10.5, BIANCO)
    p.box(19.8, 245.7, 20.1, 20.4, 9.35, 10.5, BIANCO)
    m.box(8, 20.5, 9.8, 19.4, 3.9, 7.4, BIANCO)
    m.box(245, 257, 9.8, 19.4, 3.9, 7.6, BIANCO)
    # vetrate del piano di sopra, tra i setti bianchi della terrazza (uno ogni 13,6 m)
    f.box(21, 244.5, 9.05, 9.2, 4.6, 8.9, VETRO)
    passo = 13.6
    for k in range(18):
        u = k * passo
        if u < 231:
            m.box(u - .15, u + .15, -.4, 9.1, 4.25, 5.35, BIANCO)
        if 21 < u < 244:
            m.box(u - .3, u + .3, 8.6, 9.2, 4.25, 9.5, BIANCO)
        for h in range(1, 4):
            w = u + h * passo / 4
            if 21 < w < 244:
                g.box(w - .06, w + .06, 8.98, 9.08, 4.6, 8.9, BIANCO)
    f.box(21, 244.5, 9, 9.12, 6.7, 6.85, BIANCO)
    # portoni dei box: tre per ogni tratto di terrazza
    for k in range(17):
        for h in range(3):
            u = k * passo + .55 + h * 4.42
            if u + 3.9 < 231:
                f.box(u, u + 3.9, -.06, .1, 0, 3.05, SCURO if (k * 3 + h) % 5 else SERRANDA)
    r.box(0, 231, -.82, -.72, 3.45, 4.1, BLU)
    r.box(0, 231, -.84, -.74, 3.62, 3.74, BIANCO)
    # parapetto della terrazza
    g.box(0, 231, -.66, -.6, 5.25, 5.33, BIANCO)
    for i in range(116):
        g.box(i * 2, i * 2 + .06, -.66, -.6, 4.25, 5.25, BIANCO)
    # torri delle scale dietro, una per parte, coi loro contrafforti; le quattro scalette rosse
    for u in (26.5, 231):
        m.box(u - 4.6, u + 4.6, 20.1, 27, -3, 13.4, BIANCO)
        m.box(u - 2.8, u + 2.8, 27, 38.5, -3, 9.5, MURO)
        r.box(u - 4.7, u + 4.7, 20, 27.1, 12.4, 12.9, ROSSO)
    for u in (52, 80, 168, 192):
        r.box(u - 1.7, u + 1.7, 20, 25.5, 0, 4.6, ROSSO)
    # corpo centrale, più stretto in fondo, con le due torrette
    m.box(111, 143, 19.5, 30, -3, 9.6, MURO)
    m.box(114.5, 141.5, 30, 48, -3, 9.6, MURO)
    m.box(118, 137, 48, 50.5, -3, 10.8, BIANCO)
    p.box(110.7, 143.3, 20.4, 48.2, 9.6, 9.9, GRIGIO)
    for u in (115.5, 139):
        m.box(u - 4.4, u + 4.4, 20.5, 30.4, 9.6, 14.4, BIANCO)
    for i in range(3):
        f.box(114.4, 141.6, 31, 47, 1.2 + 3 * i, 2.9 + 3 * i, VETRO)
    for i in range(4):
        p.box(118.5 + 4.8 * i, 122.5 + 4.8 * i, 41, 47, 9.9, 11, SCURO)
    # il podio rosso sulla terrazza, a metà
    r.box(113.6, 126.4, -1.6, 7.6, 4.25, 4.9, ROSSO)
    r.box(113.6, 126.4, 6.6, 7.6, 4.9, 8.6, ROSSO)
    r.box(113.2, 126.8, -.6, 7.9, 8.6, 9, ROSSO)
    for u in (113.8, 126.2):
        g.box(u - .15, u + .15, -.4, -.1, 4.9, 8.6, BIANCO)
    for u, h, col in ((117.6, .7, BIANCO), (120, 1.1, BLU), (122.4, .45, BIANCO)):
        r.box(u - 1.1, u + 1.1, 2.2, 3.8, 4.9, 4.9 + h, col)
    # impianti e ombrelloni visti dall'alto
    for k in range(9):
        p.box(33 + k * 23.7, 34.8 + k * 23.7, 14, 15.6, 10.1, 11.2, GRIGIO)
    for u in (142, 146, 157, 172, 176, 180):
        v, c = 4 + (u % 3), g.punto(u, 4 + (u % 3), 0)
        g.box(u - .05, u + .05, v - .05, v + .05, 4.25, 6.8, BIANCO)
        g.tornio([(6.6, 1.9), (7.2, 0)], BIANCO, centro=(c.x, c.y, 0), asse='z', lati=8, chiuso=False)

    # l'ala nuova, parallela alla pista, col corridoio che la unisce al palazzo vecchio
    n, nf, nr = Corpo(0), Corpo(0), Corpo(0)
    n.box(264, 290.5, 22.4, 26.6, -3, 4.2, MURO)
    n.box(290, 383, 23.4, 37, -3, 7.7, BIANCO)
    n.box(289.6, 383.4, 22.4, 37.3, 7.7, 8.1, GRIGIO)
    n.box(306.5, 376.5, 24, 27.2, 8.1, 9.9, BIANCO)
    n.box(290, 299, 29, 32.4, 8.1, 10.4, ROSSO)
    n.box(318, 340, 21.9, 22.5, 4.3, 7.7, BIANCO)
    for k in range(13):
        nf.box(292 + k * 7, 297.6 + k * 7, 23.3, 23.45, 0, 3.4, SCURO)
        nf.box(291.6 + k * 7, 298 + k * 7, 23.3, 23.45, 4.5, 7.1, VETRO)
    nr.box(290, 383, 23.15, 23.42, 3.6, 4.2, BLU)
    nr.box(290, 383, 23.12, 23.4, 3.84, 3.96, BIANCO)
    for x in (308.5, 333, 350, 374.5):
        nr.box(x - 1.8, x + 1.8, 37.3, 44, 0, 6.6, ROSSO)
        n.box(x - 2, x + 2, 37.2, 44.2, 6.6, 7, BIANCO)
    # il bersaglio per terra tra i due palazzi: cerchi chiari e scuri
    b, c = Pezzo(), n.punto(274, 51, 0)
    for raggio, z, mat in ((16.2, .05, GRIGIO), (14.6, .07, SCURO), (12.4, .09, BIANCO), (9.4, .11, GRIGIO), (6.6, .13, ROSSO), (4.6, .15, BIANCO), (1.2, .17, SCURO)):
        b.tornio([(z, 0), (z, raggio), (0, raggio)], mat, centro=(c.x, c.y, -.22), asse='z', lati=40, chiuso=False)

    m.oggetto('muri', C)
    n.oggetto('ala_nuova', C)
    p.oggetto('tetti', C)
    f.oggetto('facciata', C)
    nf.oggetto('facciata_nuova', C)
    r.oggetto('podio', C)
    nr.oggetto('fasce', C)
    g.oggetto('ringhiere', C)
    b.oggetto('bersaglio', C)
    dove = m.punto(120, 6.5, 7.6)
    scritta('scritta_podio', 'BINOTTOLAND', BIANCO, C, dove, (math.pi / 2, 0, GIRO), alto=1.1, largo=11)
    scritta('scritta_ala', 'CIRCOLO BINOTTOLAND', BLU, C, n.punto(329, 21.85, 6), (math.pi / 2, 0, 0), alto=1.4, largo=20)
    luce_e_camera((70, -175, 62), (-5, 10, 0), lente=34)
    salva('box-paulricard')


def passerella():
    pulisci()
    C = raccolta('Passerella di Paul Ricard')
    BIANCO, GRIGIO = materiale('bianco', '#e9e9e6', .5), materiale('cemento', '#b7b0a2', .9)
    FERRO, SCURO = materiale('ferro', '#8f959b', .5, .4), materiale('scuro', '#44474d', .7)
    BLU, ROSSO = materiale('blu', '#3f86bd', .6), materiale('rosso', '#c4343c', .6)
    # X attraverso la pista (zero in mezzo alla strada); il ponte va da -20 a 15 m, le scale fuori
    a, b, largo, sotto, sopra = -20, 15, 1.45, 5.4, 7.6
    t, k = Pezzo(), Pezzo()
    k.scatola(((a + b) / 2, 0, sotto + .1), (b - a, largo * 2, .2), GRIGIO)
    for y in (-largo, largo):
        for z in (sotto, sopra):
            t.scatola(((a + b) / 2, y, z), (b - a, .18, .22), BIANCO)
        n = 14
        for i in range(n + 1):
            x = a + (b - a) * i / n
            t.scatola((x, y, (sotto + sopra) / 2), (.12, .12, sopra - sotto), BIANCO)
            if i < n:
                x2 = a + (b - a) * (i + 1) / n
                su = i % 2
                t.tubo([(x, y, sopra if su else sotto), (x2, y, sotto if su else sopra)], .06, BIANCO, 5)
        k.scatola(((a + b) / 2, y * .97, sotto + .75), (b - a, .04, 1.1), FERRO)
    # le due pile e le rampe di scale, con le ringhiere piene
    for x in (a, b):
        for y in (-1.2, 1.2):
            k.scatola((x, y, sotto / 2), (.7, .5, sotto), GRIGIO)
        k.scatola((x, 0, sotto - .2), (1.4, 3.3, .4), GRIGIO)
    for x, verso, lungo in ((a, -1, 9.5), (b, 1, 9.5)):
        for i in range(18):
            z = sotto * (1 - (i + 1) / 18)
            k.scatola((x + verso * lungo * (i + .5) / 18, 0, z + .08), (lungo / 18 + .02, 2.5, .16), GRIGIO)
        for y in (-1.3, 1.3):
            V = [(x, y, sotto - .3), (x, y, sotto + 1.1), (x + verso * lungo, y, 1.1), (x + verso * lungo, y, -.05)]
            k.aggiungi(V, [[0, 1, 2, 3], [3, 2, 1, 0]], FERRO)
    # il pannello coi colori francesi su tutti e due i lati, sopra la strada
    s = Pezzo()
    for y in (-largo - .16, largo + .16):
        for i, mat in enumerate((BLU, BIANCO, ROSSO) if y < 0 else (ROSSO, BIANCO, BLU)):
            s.scatola((-6 + 4 * i + 2, y, 6.5), (4, .08, 1.7), mat)
        s.scatola((0, y * .985, 6.5), (12.3, .06, 2), SCURO)
    t.oggetto('traliccio', C)
    k.oggetto('ponte', C)
    s.oggetto('pannello', C)
    luce_e_camera((22, -34, 9), (-1, 0, 4), lente=34)
    salva('passerella-paulricard')


if __name__ == '__main__':
    palazzo()
    passerella()
