# Oggetti tipici delle piste (docs/oggetti-piste.md): la ruota panoramica di Suzuka.
#   blender -b --factory-startup --python blender/ruota_suzuka_build.py
# Scrive blender/ruota-suzuka.blend. Davanti verso -Y, terra a z = 0, metri. «ruota» ha l'origine sull'asse e gira
# attorno a Y; ogni cabina ha l'origine sul suo perno, così girando si tiene dritta.
import math
import os
import sys

import bpy
from mathutils import Vector

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
from kart_attrezzi import Pezzo, luce_e_camera, materiale, pulisci, raccolta  # noqa: E402

CABINE = 24
ASSE = 26.5  # altezza del mozzo
R_PERNI, R_FUORI, R_DENTRO = 23.0, 21.7, 19.0  # perni delle cabine, corona fuori e dentro
Y_CORONA = 1.6  # le due corone gemelle
SEGNO = (-1, 1)

pulisci()
RUOTA = raccolta('Ruota di Suzuka')
BIANCO = materiale('ruota_bianco', '#eef0f1', 0.38, 0.1)
GRIGIO = materiale('ruota_acciaio', '#8d969d', 0.4, 0.7)
ROSSO = materiale('ruota_rosso', '#c8202c', 0.35)
SCURO = materiale('ruota_scuro', '#23272b', 0.7)
LUCI = materiale('ruota_luci', '#fff1c4', 0.3, luce=2.0)
CEMENTO = materiale('ruota_cemento', '#b0ada5', 0.9)
PEDANA = materiale('ruota_pedana', '#77706a', 0.85)
VETRO = materiale('ruota_vetro', '#9cc4d6', 0.08, alfa=0.35)
SEDILE = materiale('ruota_sedili', '#4a5560', 0.75)
TINTE = [materiale('cabina_' + n, c, 0.3) for n, c in (
    ('rossa', '#d8432f'), ('gialla', '#f2c230'), ('blu', '#2f6fd8'), ('verde', '#3aa057'), ('arancio', '#e87f2c'),
    ('viola', '#8a4fc0'))]


def giro(r, t, y=0.0):  # punto della ruota: t = 0 in basso, coordinate dal mozzo
    return Vector((math.sin(t) * r, y, -math.cos(t) * r))


passo = 2 * math.pi / CABINE

# ---------------------------------------------------------------- la parte che gira
mozzo = bpy.data.objects.new('ruota', None)
RUOTA.objects.link(mozzo)
mozzo.location = (0, 0, ASSE)
bpy.context.view_layer.update()


def che_gira(pezzo, nome, liscio=35):
    o = pezzo.oggetto(nome, RUOTA, liscio=liscio)
    o.parent = mozzo
    return o


telaio, fini, lampade, centro = Pezzo(), Pezzo(), Pezzo(), Pezzo()
for l in SEGNO:
    y = l * Y_CORONA
    for r, s in ((R_FUORI, 0.15), (R_DENTRO, 0.13)):
        telaio.tubo([giro(r, passo * k / 3, y) for k in range(CABINE * 3)], s, BIANCO, 6, chiuso=True)
    for k in range(CABINE):
        t, m = passo * k, passo * (k + 0.5)
        # traliccio della corona: montante e due diagonali per campata
        telaio.tubo([giro(R_DENTRO, t, y), giro(R_FUORI, t, y)], 0.09, BIANCO, 5)
        telaio.tubo([giro(R_DENTRO, t, y), giro(R_FUORI, m, y)], 0.065, BIANCO, 5)
        telaio.tubo([giro(R_FUORI, m, y), giro(R_DENTRO, t + passo, y)], 0.065, BIANCO, 5)
        # mensola del perno
        for d in SEGNO:
            telaio.tubo([giro(R_FUORI, t + d * 0.05, y), giro(R_PERNI, t, y)], 0.085, BIANCO, 5)
        # raggi: uno grosso ogni due cabine, in mezzo i tiranti incrociati verso la flangia opposta
        if k % 2 == 0:
            telaio.tubo([giro(1.5, t, l * 2.0), giro(R_DENTRO, t, y)], 0.14, BIANCO, 6)
            for q in range(1, 9):
                p = giro(1.5, t, l * 2.0).lerp(giro(R_DENTRO, t, y), q / 9)
                lampade.sfera(p + Vector((0, l * 0.16, 0)), (0.1, 0.07, 0.1), LUCI, 1)
        else:
            fini.tubo([giro(1.6, t, l * 2.0), giro(R_DENTRO, t, y)], 0.04, GRIGIO, 4)
            fini.tubo([giro(1.6, t, l * 2.0), giro(R_DENTRO, t, -y)], 0.04, GRIGIO, 4)
        for d in (0, 1 / 3, 2 / 3):
            lampade.sfera(giro(R_FUORI, t + passo * d, y + l * 0.17), (0.11, 0.07, 0.11), LUCI, 1)
    centro.tornio([(l * 1.75, 1.0), (l * 1.8, 1.85), (l * 2.12, 1.85), (l * 2.2, 1.6), (l * 2.24, 0.9)], ROSSO,
                  asse='y', lati=32)
centro.tornio([(-2.0, 0.85), (2.0, 0.85)], BIANCO, asse='y', lati=24)
for k in range(CABINE):
    t, m = passo * k, passo * (k + 0.5)
    telaio.tubo([giro(R_PERNI, t, -Y_CORONA - 0.12), giro(R_PERNI, t, Y_CORONA + 0.12)], 0.075, GRIGIO, 6)
    # traverse tra le due corone, a metà tra una cabina e l'altra: la cabina che pende non le tocca
    telaio.tubo([giro(R_FUORI, m, -Y_CORONA), giro(R_FUORI, m, Y_CORONA)], 0.08, BIANCO, 5)
    telaio.tubo([giro(R_DENTRO, t, -Y_CORONA), giro(R_DENTRO, t, Y_CORONA)], 0.08, BIANCO, 5)
    fini.tubo([giro(R_DENTRO, t, -Y_CORONA), giro(R_DENTRO, t + passo, Y_CORONA)], 0.045, GRIGIO, 4)
for p, n in ((telaio, 'telaio'), (fini, 'tiranti'), (lampade, 'lampadine'), (centro, 'mozzo')):
    che_gira(p, 'ruota_' + n)

# ---------------------------------------------------------------- le cabine: chiuse, tonde, da sei posti
LX, LY, LATI = 1.1, 1.0, 24


def anello(z, k, rientro=0.0):
    # quadrato molto stondato
    P = []
    for i in range(LATI):
        g = 2 * math.pi * (i + 0.5) / LATI
        c, s = math.cos(g), math.sin(g)
        e = (abs(c) ** 3.6 + abs(s) ** 3.6) ** (-1 / 3.6)
        P.append((c * e * (LX * k - rientro), s * e * (LY * k - rientro), z))
    return P


def cabina(tinta):
    p = Pezzo()
    p.pelle([anello(z, k) for z, k in ((-2.55, 0.6), (-2.5, 0.8), (-2.36, 0.93), (-2.1, 0.99), (-1.62, 1.0))], tinta,
            tappi=False)
    p.aggiungi(anello(-2.55, 0.6)[::-1], [list(range(LATI))], SCURO)
    p.pelle([anello(-1.62, 1.015), anello(-1.54, 1.015)], BIANCO)
    p.pelle([anello(-1.54, 0.985), anello(-0.74, 0.9)], VETRO, tappi=False)
    # montanti dei finestrini
    for i in range(0, LATI, 3):
        a, b = Vector(anello(-1.54, 1.0)[i]), Vector(anello(-0.74, 0.915)[i])
        p.tubo([a, b], 0.035, BIANCO, 4)
    p.pelle([anello(z, k) for z, k in ((-0.76, 0.96), (-0.68, 0.97), (-0.54, 0.86), (-0.42, 0.6), (-0.37, 0.25))], tinta)
    # pavimento e due panche una di fronte all'altra
    p.aggiungi(anello(-2.34, 0.9), [list(range(LATI))], SCURO)
    for l in SEGNO:
        p.scatola((l * 0.72, 0, -1.98), (0.42, 1.45, 0.1), SEDILE)
        p.scatola((l * 0.93, 0, -1.72), (0.08, 1.45, 0.5), SEDILE)
    # porta verso chi sale, con la maniglia
    for x in (-0.42, 0.42):
        p.tubo([(x, -LY * 0.985, -2.2), (x, -LY * 1.003, -1.6)], 0.022, BIANCO, 4)
    p.scatola((0.3, -LY * 1.02, -1.78), (0.16, 0.05, 0.05), GRIGIO)
    # gancio: boccola sul perno e due bracci fino al tetto
    p.tornio([(-0.3, 0.14), (0.3, 0.14)], GRIGIO, asse='y', lati=10)
    for l in SEGNO:
        p.tubo([(0, l * 0.22, 0), (l * 0.0, l * 0.5, -0.5)], 0.06, GRIGIO, 5)
        p.tubo([(0, 0, 0), (l * 0.5, 0, -0.5)], 0.06, GRIGIO, 5)
    return p.mesh('cabina_' + tinta.name.split('_')[1])


# in Blender col tasto Play fa un giro in 40 secondi (quella vera è molto più lenta)
sc = bpy.context.scene
sc.render.fps, sc.frame_start, sc.frame_end = 30, 0, 1199
VELOCE = 2 * math.pi / 1200
mozzo.driver_add('rotation_euler', 1).driver.expression = f'{VELOCE:.8f} * frame'
forme = [cabina(t) for t in TINTE]
for k in range(CABINE):
    o = bpy.data.objects.new(f'cabina_{k + 1:02d}', forme[k % len(forme)])  # stessa forma ripetuta
    RUOTA.objects.link(o)
    o.location = giro(R_PERNI, passo * k) + Vector((0, 0, ASSE))
    # la cabina segue il suo perno senza inclinarsi
    for asse, conto in ((0, f'{R_PERNI} * sin({passo * k:.6f} - {VELOCE:.8f} * frame)'),
                        (2, f'{ASSE} - {R_PERNI} * cos({passo * k:.6f} - {VELOCE:.8f} * frame)')):
        o.driver_add('location', asse).driver.expression = conto

# ---------------------------------------------------------------- i sostegni: due cavalletti aperti verso fuori
gambe = Pezzo()
for l in SEGNO:
    cima = Vector((0, l * 3.1, ASSE))
    piedi = [Vector((x, l * 6.6, 0.5)) for x in (-11.5, 11.5)]
    for p in piedi:
        # gamba che si assottiglia
        sez, d = [], (cima - p).normalized()
        u = d.cross(Vector((0, 1, 0))).normalized()
        w = d.cross(u)
        for t, r in ((0, 0.62), (0.5, 0.55), (1, 0.42)):
            c = p.lerp(cima, t)
            sez.append([c + (u * math.cos(g) + w * math.sin(g)) * r for g in (2 * math.pi * k / 16 for k in range(16))])
        gambe.pelle(sez, BIANCO)
        gambe.tornio([(0.35, 1.0), (0.55, 1.0), (0.6, 0.75)], GRIGIO, (p.x, p.y, 0), 'z', 16)
        gambe.scatola((p.x, p.y, 0.1), (2.8, 2.8, 0.6), CEMENTO, smusso=0.06)
    # traverse e croci tra le due gambe
    q = [[p.lerp(cima, t) for p in piedi] for t in (0.34, 0.66)]
    for a, b in q:
        gambe.tubo([a, b], 0.26, BIANCO, 10)
    gambe.tubo([q[0][0], q[1][1]], 0.11, BIANCO, 6).tubo([q[0][1], q[1][0]], 0.11, BIANCO, 6)
    # testa del cavalletto col cuscinetto
    gambe.tornio([(l * 2.55, 0.75), (l * 2.6, 0.95), (l * 3.55, 0.95), (l * 3.68, 0.75), (l * 3.7, 0.3)], GRIGIO,
                 (0, 0, ASSE), 'y', 24)
gambe.tornio([(-3.3, 0.5), (3.3, 0.5)], GRIGIO, (0, 0, ASSE), 'y', 16)
gambe.oggetto('sostegni', RUOTA)

# ---------------------------------------------------------------- pedana d'imbarco, scalette, ringhiere, motori, cassa
base = Pezzo()
ALTA = 0.82  # la cabina più bassa passa a 0,95
base.scatola((0, 0, 0.02), (30, 20, 0.24), CEMENTO, smusso=0.05)
base.scatola((0, 0, ALTA / 2 + 0.05), (13, 8.4, ALTA - 0.1), PEDANA, smusso=0.04)
for y in (-4.22, 4.22):
    base.scatola((0, y, ALTA - 0.09), (13.04, 0.05, 0.16), ROSSO)
for x in (-4.6, 4.6):  # si sale da una parte e si scende dall'altra
    for i in range(3):
        base.scatola((x, -4.35 - i * 0.34, (ALTA - 0.17 * (i + 1)) / 2 + 0.06), (2.2, 0.4, ALTA - 0.17 * (i + 1) - 0.05), CEMENTO)


def ringhiera(a, b):
    a, b = Vector(a), Vector(b)
    n = max(1, round((b - a).length / 1.3))
    for i in range(n + 1):
        p = a.lerp(b, i / n)
        base.tubo([p, p + Vector((0, 0, 1.05))], 0.035, BIANCO, 5)
    for z in (0.35, 0.7, 1.05):
        base.tubo([a + Vector((0, 0, z)), b + Vector((0, 0, z))], 0.028 if z < 1 else 0.042, BIANCO, 5)


A = ALTA
ringhiera((-3.4, -4.1, A), (3.4, -4.1, A))
for l in SEGNO:
    ringhiera((l * 5.8, -4.1, A), (l * 6.4, -4.1, A))
    ringhiera((l * 6.4, -4.1, A), (l * 6.4, 4.1, A))
    ringhiera((l * 1.6, -1.9, A), (l * 3.9, -1.9, A))
ringhiera((-6.4, 4.1, A), (6.4, 4.1, A))
# motori: gomme che spingono i fianchi della corona
for l in SEGNO:
    for x in (-5.2, 5.2):
        z = ASSE - math.sqrt(R_FUORI ** 2 - x * x)
        base.tubo([(x, l * 2.75, A), (x, l * 2.75, z - 0.35)], 0.2, GRIGIO, 8)
        base.scatola((x, l * 2.75, z - 0.2), (0.7, 0.8, 0.35), ROSSO, smusso=0.05)
        base.tornio([(z - 0.02, 0.42), (z + 0.03, 0.47), (z + 0.23, 0.47), (z + 0.28, 0.42)], SCURO,
                    (x, l * (Y_CORONA + 0.15 + 0.47), 0), 'z', 18)
# casotto di chi la manovra
base.scatola((-9.3, -5.6, 1.3), (2.6, 2.4, 2.4), BIANCO, smusso=0.06)
base.scatola((-9.3, -6.81, 1.65), (1.9, 0.06, 0.9), SCURO)
base.scatola((-9.3, -7.0, 1.12), (2.2, 0.45, 0.08), GRIGIO)
base.scatola((-9.3, -5.75, 2.62), (3.2, 3.2, 0.2), ROSSO, smusso=0.05)
base.oggetto('base', RUOTA, liscio=30)

# ---------------------------------------------------------------- vista
luce_e_camera((-30, -58, 3.0), (0, 0, 23.0), lente=33, forza=3.8, cielo='#a9cdea', cielo_forza=0.8, inclina=(50, 0, -38))
vista = bpy.data.collections['Vista']
Pezzo().aggiungi([(-400, -400, -0.1), (400, -400, -0.1), (400, 400, -0.1), (-400, 400, -0.1)], [[0, 1, 2, 3]],
                 materiale('prato', '#6f8f4e', 0.95)).oggetto('prato', vista)
uomo, stoffa, px, py = Pezzo(), materiale('persona', '#2d4d7c', 0.8), -7.3, -7.6
for l in SEGNO:
    uomo.tubo([(px + l * 0.11, py, 0.14), (px + l * 0.09, py, 0.99)], 0.085, stoffa)
    uomo.tubo([(px + l * 0.23, py, 1.56), (px + l * 0.3, py, 0.99)], 0.055, stoffa)
uomo.sfera((px, py, 1.29), (0.22, 0.14, 0.36), stoffa, 2).sfera((px, py, 1.77), (0.1, 0.11, 0.125), stoffa, 2)
uomo.oggetto('persona_1m75', vista)

# ---------------------------------------------------------------- controlli: niente si tocca mentre gira
bpy.context.view_layer.update()
mezza = max(abs(v.co.y) for f in forme for v in f.vertices)
fondo = -min(v.co.z for f in forme for v in f.vertices)
assert mezza < Y_CORONA - 0.15, 'cabina contro le corone'
assert ASSE - R_PERNI - fondo > ALTA + 0.05, 'cabina contro la pedana'
# traverse viste dalla cabina, in un giro intero
for k in range(720):
    t = 2 * math.pi * k / 720
    for d in (-0.5, 0.5):
        q = giro(R_FUORI, t + passo * d) - giro(R_PERNI, t)
        assert not (abs(q.x) < LX * 1.02 + 0.08 and -fondo - 0.08 < q.z < 0), f'traversa contro la cabina a {k / 2} gradi'
for f in (0, 137, 700):  # cabine e perni restano insieme mentre gira
    sc.frame_set(f)
    for k in range(CABINE):
        via = mozzo.matrix_world @ giro(R_PERNI, passo * k) - bpy.data.objects[f'cabina_{k + 1:02d}'].matrix_world.translation
        assert via.length < 0.02, f'cabina {k + 1} fuori dal perno di {via.length:.2f} m'
sc.frame_set(0)
tri = {}
for o in RUOTA.objects:
    if o.type == 'MESH':
        o.data.calc_loop_triangles()
        n = 'cabine' if o.name.startswith('cabina') else o.name
        tri[n] = tri.get(n, 0) + len(o.data.loop_triangles)
cima = max((o.matrix_world @ v.co).z for o in RUOTA.objects if o.type == 'MESH' for v in o.data.vertices)
print('triangoli', sum(tri.values()), tri, 'alta', round(cima, 2))
for schermo in bpy.data.screens:
    for area in schermo.areas:
        if area.type == 'VIEW_3D':
            area.spaces[0].shading.type = 'MATERIAL'
            area.spaces[0].region_3d.view_perspective = 'CAMERA'
            area.spaces[0].clip_end = 2000
if '--prova' not in sys.argv:
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(QUI, 'ruota-suzuka.blend'), compress=True)
