# Oggetti tipici delle piste (docs/oggetti-piste.md): Le Mans, il ponte a forma di gomma e il palazzo dei box con la torre.
#   blender -b --factory-startup --python blender/lemans_build.py   (oppure python, con Blender come modulo bpy)
# Scrive blender/ponte-lemans.blend e blender/box-lemans.blend. Metri, davanti verso -Y, origine a terra. Niente marchi veri:
# le scritte sono del circolo. Misure prese dalla foto aerea IGN (ingombri), altezze a occhio.
import math
import os
import sys

import bpy
from mathutils import Matrix, Vector

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
from kart_attrezzi import Pezzo, luce_e_camera, materiale, pulisci, raccolta, scritta  # noqa: E402

SU = (math.pi / 2, 0, 0)  # una scritta in piedi che guarda verso -Y
DIETRO = (math.pi / 2, 0, math.pi)


def salva(nome):
    tri = 0
    for ob in bpy.data.objects:
        if ob.type == 'MESH':
            ob.data.calc_loop_triangles()
            tri += len(ob.data.loop_triangles)
    print(nome, 'triangoli', tri)
    for schermo in bpy.data.screens:
        for area in schermo.areas:
            if area.type == 'VIEW_3D':
                area.spaces[0].shading.type = 'MATERIAL'
                area.spaces[0].region_3d.view_perspective = 'CAMERA'
                area.spaces[0].clip_end = 3000
    if '--prova' not in sys.argv:
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(QUI, nome + '.blend'), compress=True)


# ================================================================ il ponte: mezza gomma a cavallo della pista, passerella dentro
def ponte():
    pulisci()
    C = raccolta('Ponte di Le Mans')
    GOMMA, FIANCO = materiale('gomma', '#1b1b1d', 0.85), materiale('gomma_fianco', '#26262a', 0.7)
    GIALLO, BIANCO = materiale('giallo', '#f3c614', 0.5), materiale('bianco', '#eceff1', 0.5)
    GRIGIO, FERRO = materiale('grigio', '#9aa0a6', 0.6), materiale('ferro', '#5b6067', 0.5)
    R0, R1, Q, Y = 15.4, 21.6, 0.68, 2.6  # raggi dentro e fuori, schiacciata, mezza larghezza
    giro = lambda t, r, y: Vector((math.cos(t) * r, y, math.sin(t) * r * Q))  # noqa: E731
    N = 48
    # la carcassa: sezione di una gomma, spalle tonde
    sez = [(R0, -Y * .72), (R0 + .5, -Y * .9), (R0 + 2.6, -Y), (R1 - 1.1, -Y * .97), (R1 - .3, -Y * .8), (R1 - .25, Y * .8), (R1 - 1.1, Y * .97), (R0 + 2.6, Y), (R0 + .5, Y * .9), (R0, Y * .72)]
    p = Pezzo()
    p.pelle([[giro(math.pi * i / N, r, y) for r, y in sez] for i in range(N + 1)], FIANCO)
    p.oggetto('gomma', C)
    # il battistrada: tre file di tasselli sfalsati
    b = Pezzo()
    for i in range(N):
        for f, (y0, y1) in enumerate(((-2.05, -.85), (-.6, .6), (.85, 2.05))):
            s = .5 * (f == 1)
            a0, a1 = [min(math.pi, max(0, math.pi * (i + s + u) / N)) for u in (.1, .88)]
            if a1 - a0 < .01:
                continue
            V = [giro(t, r, y) for r in (R1 - .3, R1) for t, y in ((a0, y0), (a1, y0), (a1, y1), (a0, y1))]
            b.aggiungi(V, [[4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], GOMMA)
    b.oggetto('battistrada', C)
    # i due anelli gialli sui fianchi e le lettere tutto attorno
    g = Pezzo()
    for v in (-1, 1):
        for r0, r1 in ((R0 + .9, R0 + 1.25), (R1 - 1.75, R1 - 1.4)):
            for i in range(N):
                a, c = math.pi * i / N, math.pi * (i + 1) / N
                F = [giro(a, r0, v * (Y + .03)), giro(a, r1, v * (Y + .03)), giro(c, r1, v * (Y + .03)), giro(c, r0, v * (Y + .03))]
                g.aggiungi(F if v < 0 else F[::-1], [[3, 2, 1, 0]], GIALLO)
    g.oggetto('anelli', C)
    testo = 'BINOTTOLAND'
    for v, nome in ((-1, 'davanti'), (1, 'dietro')):
        for k, l in enumerate(testo):
            t = math.pi / 2 - (k - (len(testo) - 1) / 2) * math.radians(10.5)
            q = giro(t, R0 + 3.0, 0)
            piega = math.atan2(math.cos(t) * Q, math.sin(t))  # come gira il bordo lì
            o = scritta('lettera_%s_%d' % (nome, k), l, GIALLO, C, (0, 0, 0), (0, 0, 0), alto=2.3)
            M = Matrix.Rotation(math.pi / 2, 4, 'X') @ Matrix.Rotation(-piega, 4, 'Z')
            if v < 0:
                o.matrix_world = Matrix.Translation((q.x, -Y - .06, q.z)) @ M
            else:
                o.matrix_world = Matrix.Translation((-q.x, Y + .06, q.z)) @ Matrix.Rotation(math.pi, 4, 'Z') @ M
    # la passerella: trave bianca, pavimento, ringhiere, torri delle scale
    w = Pezzo()
    X = 24.5
    w.scatola((0, 0, 6.75), (2 * X, 3.4, .5), GRIGIO)
    for v in (-1, 1):
        w.scatola((0, v * 1.75, 7.1), (2 * X, .16, 1.5), BIANCO)
        w.tubo([(-X, v * 1.75, 8.3), (X, v * 1.75, 8.3)], .06, FERRO, 5)
        for i in range(25):
            x = -X + 2 * X * i / 24
            w.tubo([(x, v * 1.75, 7.8), (x, v * 1.75, 8.3)], .04, FERRO, 4)
    for v in (-1, 1):
        for sx in (-1.5, 1.5):
            for x in (X - .3, X + 3.4):
                w.scatola((v * x, sx, 3.4), (.3, .3, 6.8), FERRO)
        w.scatola((v * (X + 1.6), 0, 6.75), (4, 3.4, .5), GRIGIO)
        for i in range(20):  # la scala, lungo la pista
            w.scatola((v * (X + 1.6), 1.9 + .3 * i, 6.7 - .335 * i), (3, .32, .1), GRIGIO)
        for sx in (.1, 3.1):
            w.tubo([(v * (X + sx), 1.7, 7.9), (v * (X + sx), 7.8, 1.1)], .06, FERRO, 5)
            w.tubo([(v * (X + sx), 1.7, 6.6), (v * (X + sx), 7.8, -.1)], .12, FERRO, 5)
    w.oggetto('passerella', C)
    luce_e_camera((-30, -62, 9), (0, 0, 7), 32)
    salva('ponte-lemans')


# ================================================================ i box: 290 m, porte sotto, vetri in mezzo, terrazza in cima
def box():
    pulisci()
    C = raccolta('Box di Le Mans')
    MURO, SCURO = materiale('muro', '#d9dcdd', 0.7), materiale('scuro', '#2c3137', 0.6)
    VETRO, PORTA = materiale('vetrata', '#24343f', 0.12), materiale('porta', '#aeb6bd', 0.5)
    BLU, GIALLO = materiale('blu', '#1f4fa3', 0.5), materiale('giallo', '#f3c614', 0.5)
    TETTO, FERRO = materiale('tetto', '#8d9aa5', 0.5), materiale('ferro', '#6a7077', 0.5)
    BIANCO, ROSSO = materiale('bianco', '#f1f3f4', 0.5), materiale('rosso', '#c8302b', 0.5)
    L, P, MODULO = 290, 15, 5.0
    n = int(L / MODULO)
    p = Pezzo()
    p.scatola((0, P / 2, 6.2), (L, P - .6, 12.4), MURO)
    for z, h, sporge in ((4.3, .5, 1.6), (8.3, .4, 2.4), (12.5, .4, 1.2)):  # solai e terrazze che sporgono sulla corsia
        p.scatola((0, P / 2 - sporge / 2, z), (L + .6, P + sporge, h), BIANCO)
    p.scatola((0, P / 2 + 1, 15.9), (L * .97, P - 2, .35), TETTO)  # la pensilina della terrazza
    p.scatola((0, -.65, 15.9), (L * .97, .3, .7), BLU)
    p.scatola((0, P - .4, 14.2), (L * .97, .25, 3.2), MURO)
    p.oggetto('muri', C)
    d = Pezzo()
    for i in range(n):
        x = -L / 2 + MODULO * (i + .5)
        d.scatola((x, .27, 2.05), (4.2, .12, 3.7), SCURO if i % 4 == 1 else PORTA)  # qualcuna è aperta
        if i % 4 != 1:
            for z in (1.1, 2.0, 2.9):
                d.scatola((x, .2, z), (4.2, .04, .05), FERRO)
        d.scatola((x, .16, 4.75), (3.4, .08, .5), BLU if i % 2 else GIALLO)
        d.scatola((x, .25, 6.7), (4.6, .1, 2.6), VETRO)
        d.scatola((x, .25, 10.4), (4.6, .1, 3.2), VETRO)
        if i % 2 == 0:
            d.scatola((x - 2.4, .3, 14.2), (.22, .22, 3.3), FERRO)
    d.oggetto('facciata', C)
    r = Pezzo()
    for y, z in ((-1.5, 4.55), (-2.3, 8.5), (-1.1, 12.7)):
        for h in (.55, 1.05):
            r.tubo([(-L / 2, y, z + h), (L / 2, y, z + h)], .045, FERRO, 4)
        for i in range(n * 2 // 3 + 1):
            x = -L / 2 + L * i / (n * 2 // 3)
            r.scatola((x, y, z + .5), (.06, .06, 1.1), FERRO)
    r.oggetto('ringhiere', C)
    # il podio: balcone tondo a metà, tre gradini e fondale
    q = Pezzo()
    q.pelle([[Vector((math.cos(math.pi * (1 + i / 16)) * 11, math.sin(math.pi * (1 + i / 16)) * 5.5 - 1.5, z)) for i in range(17)] for z in (7.6, 8.6)], BLU, tappi=True)
    q.pelle([[Vector((math.cos(math.pi * (1 + i / 16)) * 10.9, math.sin(math.pi * (1 + i / 16)) * 5.4 - 1.5, z)) for i in range(17)] for z in (8.6, 9.5)], BIANCO, tappi=False)
    for x, h, m in ((0, 1.7, GIALLO), (-2.6, 1.3, BIANCO), (2.6, 1.0, ROSSO)):
        q.scatola((x, -2.4, 8.6 + h / 2), (2.5, 1.8, h), m)
    q.scatola((0, -.3, 11), (15, .3, 4.4), BLU)
    q.oggetto('podio', C)
    scritta('fondale', '24 ORE DEL CIRCOLO', BIANCO, C, (0, -.5, 11.9), SU, alto=1.2, largo=13)
    # la torre dell'orologio, dalla parte da cui si arriva: due fusti e l'anello coi vetri
    X = L / 2 + 13
    t = Pezzo()
    for dx in (-1.7, 1.7):
        t.scatola((X + dx, 4, 13), (1.5, 3.2, 26), BIANCO)
    for i in range(9):
        t.scatola((X, 4, 2 + 2.8 * i), (2, 2.2, .3), FERRO)
    t.tornio([(17.6, 2.5), (18.2, 6.6), (19, 7.2)], BIANCO, (X, 4, 0), 'z', 28, False)
    t.tornio([(19, 7), (21.6, 7.3)], VETRO, (X, 4, 0), 'z', 28, False)
    t.tornio([(21.6, 7.5), (22.5, 7.5), (23, 6), (23.2, 0.01)], BLU, (X, 4, 0), 'z', 28, False)
    t.scatola((X, 4, 27.6), (6.2, 3.4, 6), SCURO)
    t.tubo([(X, 4, 30.5), (X, 4, 37)], .12, FERRO, 6)
    for i in range(12):  # quadrante
        a = math.pi * i / 6
        for y in (2.24, 5.76):
            t.scatola((X + math.sin(a) * 2.3, y, 27.6 + math.cos(a) * 2.3), (.3, .08, .3), GIALLO)
    for y in (2.2, 5.8):
        t.tubo([(X, y, 27.6), (X + .02, y, 29.3)], .1, BIANCO, 5)
        t.tubo([(X, y, 27.6), (X - 1.1, y, 27)], .13, BIANCO, 5)
    t.oggetto('torre', C)
    scritta('insegna_torre', 'BINOTTOLAND', GIALLO, C, (X, 2.3, 24.0), SU, alto=.9, largo=6)
    for x in (-95, 95):
        scritta('insegna_%d' % x, 'BINOTTOLAND', BIANCO, C, (x, -.86, 15.9), SU, alto=.55)
    luce_e_camera((205, -70, 22), (90, 0, 9), 32)
    salva('box-lemans')


ponte()
box()
