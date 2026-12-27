# Oggetti tipici delle piste (docs/oggetti-piste.md): Lusail, il palazzo degli ospiti con la tettoia rotonda alla curva 1.
#   blender -b --factory-startup --python blender/lusail_build.py   (oppure python, con Blender come modulo bpy)
# Scrive blender/palazzo-lusail.blend. Metri, davanti verso -Y, origine a terra. Niente marchi veri: le scritte sono del
# circolo. Diametro della tettoia (60 m) dalle notizie, pianta (52 × 54 m) dalla mappa, piani e altezze in proporzione da una
# foto sola, presa da fuori della curva: il retro è inventato uguale al davanti.
import math
import os
import random
import sys

import bpy
from mathutils import Vector

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
from kart_attrezzi import Pezzo, luce_e_camera, materiale, pulisci, raccolta, scritta  # noqa: E402

LATI = 10  # il palazzo è a facce piane
PASSO = 2 * math.pi / LATI


def giro(a, r, z):
    return Vector((math.cos(a) * r, math.sin(a) * r, z))


# distanza dal centro di una faccia piana, all'angolo a, quando gli spigoli stanno a r
def faccia(a, r):
    return r * math.cos(PASSO / 2) / math.cos((a % PASSO) - PASSO / 2)


def palazzo():
    pulisci()
    C = raccolta('Palazzo di Lusail')
    PIETRA, DOGA = materiale('pietra', '#d3bda3', 0.8), materiale('doga', '#c3b6a4', 0.8)
    FUGA, VETRO = materiale('fuga', '#81776b', 0.9), materiale('vetrata', '#22333f', 0.12)
    BIANCO, OMBRA = materiale('bianco', '#f2efe8', 0.5), materiale('ombra', '#d9d3c7', 0.6)
    BORDEAUX, FERRO = materiale('bordeaux', '#6d1b3a', 0.6), materiale('ferro', '#5d5f63', 0.5)
    ORO = materiale('oro', '#f2c230', 0.5)

    def anello(p, profilo, mat):
        p.tornio(profilo, mat, (0, 0, 0), 'z', LATI, False)

    # i piani: base a doghe, terrazza coi pilastri, fascia, vetrata, fascia col parapetto
    m = Pezzo()
    anello(m, [(0, 27.6), (6.3, 27.6), (6.3, 0.01)], FUGA)
    for i in range(9):  # le doghe della base
        z = 1.75 + 0.5 * i
        anello(m, [(z, 27.6), (z, 27.85), (z + .36, 27.85), (z + .36, 27.6)], DOGA)
    anello(m, [(.2, 27.6), (.2, 27.95), (1.6, 27.95), (1.6, 27.6)], BORDEAUX)
    anello(m, [(6.3, 23.4), (10.5, 23.4)], VETRO)
    anello(m, [(10.4, 23), (10.4, 26), (12, 26), (12, 25.5)], PIETRA)
    anello(m, [(12, 25.5), (15.3, 25.5)], VETRO)
    anello(m, [(15.3, 25.5), (15.3, 26.2), (18.3, 26.2), (18.3, 0.01)], PIETRA)
    # il padiglione sulla terrazza, sotto la tettoia
    anello(m, [(18.3, 14.5), (23.4, 14.5)], PIETRA)
    m.oggetto('muri', C, liscio=20)

    # montanti delle vetrate, pilastri, vetri del padiglione
    d = Pezzo()
    for k in range(LATI):
        for j in range(5):
            a = PASSO * (k + (j + .5) / 5)
            r = faccia(a, 25.5) + .04
            d.tubo([giro(a, r, 12), giro(a, r, 15.3)], .09, FERRO, 4)
        for j in (.1, .5, .9):
            a = PASSO * (k + j)
            r = faccia(a, 25.2)
            d.tubo([giro(a, r, 6.3), giro(a, r, 10.4)], .32, BIANCO, 6)
        if k % 2:
            A, B = [giro(PASSO * (k + u), faccia(PASSO * (k + u), 14.5) + .06, 0) for u in (.12, .88)]
            d.aggiungi([A + Vector((0, 0, 18.5)), B + Vector((0, 0, 18.5)), B + Vector((0, 0, 22.4)), A + Vector((0, 0, 22.4))],
                       [[0, 1, 2, 3]], VETRO)
    d.oggetto('facciata', C)

    r = Pezzo()
    for z, raggio in ((6.3, 27.4), (18.3, 25.9)):
        for h in (.55, 1.05):
            V = [giro(PASSO * k, raggio, z + h) for k in range(LATI + 1)]
            for A, B in zip(V, V[1:]):
                r.tubo([A, B], .045, FERRO, 4)
        for i in range(LATI * 6):
            a = PASSO * i / 6
            q = faccia(a, raggio)
            r.tubo([giro(a, q, z), giro(a, q, z + 1.05)], .035, FERRO, 4)
    r.oggetto('ringhiere', C)

    # la tettoia: disco bianco da 60 m, bordo tondo, un gradino in cima
    t = Pezzo()
    t.tornio([(24.6, 0.01), (24.3, 20), (24.5, 28.8), (24.9, 29.8), (25.4, 30), (25.9, 29.7), (26.3, 28.4), (26.9, 21),
              (27.6, 20.6), (27.8, 0.01)], BIANCO, (0, 0, 0), 'z', 48, False)
    t.oggetto('tettoia', C)
    # sotto: le lastre a rami, che dal centro si dividono in due e poi ancora in due
    b = Pezzo()
    caso = random.Random(5)

    def sotto(ra):  # quota del soffitto della tettoia
        return 24.6 - .3 * ra / 20 if ra < 20 else 24.3 + .2 * (ra - 20) / 8.8

    def ramo(a0, r0, a1, r1, largo):
        A, B = giro(a0, r0, sotto(r0) - .1), giro(a1, r1, sotto(r1) - .1)
        v = (B - A).normalized().cross(Vector((0, 0, 1))) * largo / 2
        b.aggiungi([A - v, A + v, B + v * .75, B - v * .75], [[0, 1, 2, 3], [3, 2, 1, 0]], OMBRA)

    for i in range(20):
        a = 2 * math.pi * i / 20
        ramo(a, 14.4, a, 18.5, 1.0)
        for s in (-1, 1):
            a2 = a + s * math.pi / 40
            ramo(a, 18.5, a2, 23, .75)
            for u in (-1, 1):
                a3 = a2 + u * math.pi / 80 * (1 + caso.uniform(-.25, .25))
                ramo(a2, 23, a3, 28.6, .55)
    b.oggetto('rami_tetto', C)
    # gli alberi d'acciaio che la reggono: da ogni piede salgono quattro rami
    g = Pezzo()
    for i in range(LATI):
        a = PASSO * (i + .5)
        piede = giro(a, 21, 18.3)
        for da, ra in ((-.17, 18.2), (.17, 18.2), (-.13, 24.6), (.13, 24.6)):
            g.tubo([piede, giro(a + da, ra, sotto(ra))], .2, BIANCO, 6)
        g.tubo([piede, piede + Vector((0, 0, .5))], .42, BIANCO, 8)
    g.oggetto('alberi', C)

    # le scritte del circolo, al posto dello sponsor, sulla fascia in basso: una faccia sì e una no
    r = 27.95 * math.cos(PASSO / 2) + .03
    for k in range(LATI):
        a = PASSO * (k + .5)
        scritta('scritta_%d' % k, 'BINOTTOLAND', ORO if k % 2 else BIANCO, C, giro(a, r, .9),
                (math.pi / 2, 0, a + math.pi / 2), alto=.8)
    luce_e_camera((-44, -92, 7), (0, 0, 13), 40)
    tri = 0
    for ob in bpy.data.objects:
        if ob.type == 'MESH':
            ob.data.calc_loop_triangles()
            tri += len(ob.data.loop_triangles)
    print('palazzo-lusail triangoli', tri)
    for schermo in bpy.data.screens:
        for area in schermo.areas:
            if area.type == 'VIEW_3D':
                area.spaces[0].shading.type = 'MATERIAL'
                area.spaces[0].region_3d.view_perspective = 'CAMERA'
                area.spaces[0].clip_end = 3000
    if '--prova' not in sys.argv:
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(QUI, 'palazzo-lusail.blend'), compress=True)


palazzo()
