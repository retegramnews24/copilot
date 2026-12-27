# Oggetti tipici delle piste (docs/oggetti-piste.md): Austin, la torre panoramica coi tubi rossi che diventano la tettoia del palco.
#   blender -b --factory-startup --python blender/austin_build.py   (oppure python, con Blender come modulo bpy)
# Scrive blender/torre-austin.blend. Metri, davanti (la piattaforma) verso -Y, origine a terra al centro della torre. Niente
# marchi veri: la scritta è del circolo. Altezza 76,5 m (251 piedi) dagli architetti; pianta del velo e della tettoia dalla foto
# aerea a 15 cm (TxGIO, 2021); piani, raggi e altezza della tettoia in proporzione da tre foto da terra.
import math
import os
import sys

import bpy
from mathutils import Vector

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
from kart_attrezzi import Pezzo, luce_e_camera, materiale, pulisci, raccolta, scritta  # noqa: E402

LATI, GIRI, PIANO = 8, 18, 3.7  # la scala: un giro ogni 3,7 m, otto rampe a giro
TUBI = 19


def punto(k, r, z):
    a = 2 * math.pi * (k + .5) / LATI
    return Vector((math.cos(a) * r, math.sin(a) * r, z))


def raggio(z):  # la torre si stringe appena salendo
    return 5.1 - 1.0 * z / 68


def torre():
    pulisci()
    C = raccolta('Torre di Austin')
    BIANCO, CHIARO = materiale('bianco', '#eceae4', .55), materiale('lamiera', '#d6d5d0', .6)
    GRIGIO, ROSSO = materiale('grigio', '#a9aaa9', .7), materiale('rosso', '#c21f2c', .45)
    VETRO, TELO = materiale('vetrata', '#8fb0bf', .1), materiale('telo', '#c9d3de', .4)
    CEMENTO = materiale('cemento', '#b9b4a8', .9)

    # il pozzo dell'ascensore e la scala: gradinata sotto, parapetto bianco fuori
    s = Pezzo()
    s.scatola((0, 0, 34.7), (2.7, 2.7, 69.4), GRIGIO)
    for i in range(LATI * GIRI):
        z0, z1 = [PIANO * (i + u) / LATI for u in (0, 1)]
        A, B = punto(i, raggio(z0), z0), punto(i + 1, raggio(z1), z1)
        a, b = punto(i, 1.8, z0), punto(i + 1, 1.8, z1)
        su, giu = Vector((0, 0, 1.15)), Vector((0, 0, -.22))
        s.aggiungi([a, A, B, b, a + giu, A + giu, B + giu, b + giu], [[0, 1, 2, 3], [7, 6, 5, 4]], CHIARO)
        s.aggiungi([A + giu, B + giu, B + su, A + su], [[0, 1, 2, 3], [3, 2, 1, 0]], BIANCO)
    s.oggetto('scala', C)

    # il traliccio: otto montanti e le diagonali incrociate
    t = Pezzo()
    alto = GIRI * PIANO
    for k in range(LATI):
        t.tubo([punto(k, raggio(0) + .25, 0), punto(k, raggio(alto) + .25, alto + 2.6)], .17, BIANCO, 6)
        for j in range(GIRI // 2):
            z0, z1 = 2 * PIANO * j, 2 * PIANO * (j + 1)
            t.tubo([punto(k, raggio(z0) + .25, z0), punto(k + 1, raggio(z1) + .25, z1)], .1, BIANCO, 4)
            t.tubo([punto(k + 1, raggio(z0) + .25, z0), punto(k, raggio(z1) + .25, z1)], .1, BIANCO, 4)
    t.oggetto('traliccio', C)

    # la piattaforma, spostata in avanti: conca a riquadri sotto, pavimento, ringhiera di vetro
    p = Pezzo()
    piano = 70.0

    def bordo(k, r, z, avanti):
        q = punto(k, r, z)
        return q + Vector((0, -avanti, 0))
    for k in range(LATI):
        giro = [(4.2, 65.6, 0), (6.6, 67.6, 2.2), (7.6, 69.4, 3.2), (7.6, piano, 3.2)]
        for (r0, z0, a0), (r1, z1, a1) in zip(giro, giro[1:]):
            p.aggiungi([bordo(k, r0, z0, a0), bordo(k + 1, r0, z0, a0), bordo(k + 1, r1, z1, a1), bordo(k, r1, z1, a1)], [[0, 1, 2, 3]], CHIARO)
            p.tubo([bordo(k, r0, z0, a0), bordo(k, r1, z1, a1)], .12, BIANCO, 4)
            p.tubo([bordo(k, r1, z1, a1), bordo(k + 1, r1, z1, a1)], .12, BIANCO, 4)
        p.aggiungi([bordo(k, 7.6, piano, 3.2), bordo(k + 1, 7.6, piano, 3.2), Vector((0, -3.2, piano))], [[0, 1, 2]], GRIGIO)
        p.aggiungi([bordo(k, 7.5, piano, 3.2), bordo(k + 1, 7.5, piano, 3.2), bordo(k + 1, 7.5, piano + 1.2, 3.2), bordo(k, 7.5, piano + 1.2, 3.2)],
                   [[0, 1, 2, 3], [3, 2, 1, 0]], VETRO)
        p.tubo([bordo(k, 7.5, piano + 1.25, 3.2), bordo(k + 1, 7.5, piano + 1.25, 3.2)], .06, BIANCO, 4)
    p.scatola((0, 0, piano + 1.5), (3, 3, 3), GRIGIO)
    for x in (-4.4, 4.4):  # i montanti che reggono il velo sopra la piattaforma
        for y0, y1 in ((-9.4, -8.6), (-3, -2), (3, 4.4)):
            p.tubo([(x, y0, piano), (x, y1, 75.8)], .15, BIANCO, 6)
        p.tubo([(x, -9.4, piano), (x, -2, 75.8)], .1, BIANCO, 4)
    p.oggetto('piattaforma', C)

    # il velo: tubi rossi dalla punta sopra la piattaforma, giù dietro la torre, poi a ventaglio fino a sopra il palco
    v = Pezzo()

    def fondo(u):  # dove finisce il tubo: la tettoia è più lunga in mezzo, e larga 52 m
        return Vector((26 * u, 70 - 13 * u * u, 14.6))

    def linea(u):
        F, x = fondo(u), 5.2 * u
        punti = [(x, -13.4, 73.6), (x, -9.5, 75.4), (x, -3, 76.4), (x, 3.4, 76.4), (x, 5.6, 75.2), (x, 6.3, 72)]
        punti += [(x, 6.3 + 1.7 * (72 - z) / 50, z) for z in (55, 38, 22)]
        punti += [(1.02 * x, 8.8, 17), (1.1 * x, 10.8, 13.8), (1.3 * x, 14.5, 12.3)]
        G = Vector((1.55 * x, 19, 12.1))
        punti += [G + (F - G) * k + Vector((0, 0, -.5 * math.sin(math.pi * k))) for k in (0, .33, .66, 1)]
        return [Vector(q) for q in punti]
    linee = [linea(-1 + 2 * i / (TUBI - 1)) for i in range(TUBI)]
    for L in linee:
        v.tubo(L, .15, ROSSO, 5)
    v.oggetto('velo', C)

    # le traverse bianche che lo tengono: orizzontali dietro la torre, ad arco sotto la tettoia, con le colonne inclinate
    q = Pezzo()
    for z in (14 * k + 12 for k in range(1, 5)):
        y = 6.3 + 1.7 * (72 - z) / 50
        q.tubo([(-5.3, y - .3, z), (5.3, y - .3, z)], .13, BIANCO, 5)
        for x in (-3.6, 3.6):
            q.tubo([(x, y - .3, z), (x * .75, 3.2, z)], .1, BIANCO, 4)
    for x in (-4.4, 4.4):
        q.tubo([(x, 8, 0), (x, 7.8, 24)], .2, BIANCO, 6)
    for j in (-4, -3, -2, -1):
        V = [L[j] + Vector((0, 0, -.32)) for L in linee]
        q.tubo(V, .2, BIANCO, 5)
        for i in (2, 6, 12, 16):
            if j == -1 and i in (6, 12):
                continue
            piede = Vector((V[i].x * .86, V[i].y - 1.5, 0))
            q.tubo([piede, V[max(0, i - 1)]], .2, BIANCO, 6)
            q.tubo([piede, V[min(TUBI - 1, i + 1)]], .2, BIANCO, 6)
    q.oggetto('sostegni', C)

    # il telo chiaro a lente sopra il palco e il palco
    e = Pezzo()
    N = 28
    V = [Vector((0, 57, 15.25))] + [Vector((19.5 * math.cos(2 * math.pi * i / N), 57 + 8.4 * math.sin(2 * math.pi * i / N), 14.95)) for i in range(N)]
    e.aggiungi(V, [[0, i + 1, (i + 1) % N + 1] for i in range(N)] + [[0, (i + 1) % N + 1, i + 1] for i in range(N)], TELO)
    e.scatola((0, 53.5, 1), (34, 15, 2), CEMENTO)
    e.scatola((0, 45.3, 5.2), (34, 1.2, 10.4), CEMENTO)
    e.oggetto('palco', C)
    scritta('scritta', 'BINOTTOLAND', ROSSO, C, (0, 44.65, 7.2), (math.pi / 2, 0, 0), alto=1.8)

    luce_e_camera((78, -62, 9), (0, 20, 36), 32)
    tri = 0
    for ob in bpy.data.objects:
        if ob.type == 'MESH':
            ob.data.calc_loop_triangles()
            tri += len(ob.data.loop_triangles)
            print(ob.name, len(ob.data.loop_triangles))
    print('torre-austin triangoli', tri)
    for schermo in bpy.data.screens:
        for area in schermo.areas:
            if area.type == 'VIEW_3D':
                area.spaces[0].shading.type = 'MATERIAL'
                area.spaces[0].region_3d.view_perspective = 'CAMERA'
                area.spaces[0].clip_end = 3000
    if '--vedi' in sys.argv:  # un'immagine di controllo
        S = bpy.context.scene
        S.render.engine, S.cycles.samples, S.cycles.device = 'CYCLES', 16, 'CPU'
        S.render.resolution_x, S.render.resolution_y, S.render.filepath = 900, 700, sys.argv[-1]
        bpy.ops.render.render(write_still=True)
    if '--prova' not in sys.argv:
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(QUI, 'torre-austin.blend'), compress=True)


torre()
