# Oggetti tipici delle piste (docs/oggetti-piste.md): la ruota panoramica della Nordschleife, quella della 24 Ore.
#   blender -b --factory-startup --python blender/ruota_nurburgring_build.py
# Scrive blender/ruota-nurburgring.blend. Parte dalla ruota di Suzuka (esegue il suo script, senza salvarla) e la veste come
# quella vera: tutta bianca, un raggio di luci per cabina, gondole aperte, insegna al centro, biglietteria. Davanti verso -Y.
import math
import os
import runpy
import sys

import bpy
from mathutils import Vector

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
PROVA = '--prova' in sys.argv
if not PROVA:
    sys.argv.append('--prova')
G = runpy.run_path(os.path.join(QUI, 'ruota_suzuka_build.py'))
if not PROVA:
    sys.argv.remove('--prova')
from kart_attrezzi import Pezzo, materiale, scritta, srgb  # noqa: E402

RUOTA, mozzo, giro, passo, che_gira = G['RUOTA'], G['mozzo'], G['giro'], G['passo'], G['che_gira']
CABINE, ASSE, R_PERNI, R_FUORI, R_DENTRO, Y_CORONA = (G[n] for n in ('CABINE', 'ASSE', 'R_PERNI', 'R_FUORI', 'R_DENTRO', 'Y_CORONA'))
BIANCO, GRIGIO, SCURO, CEMENTO = G['BIANCO'], G['GRIGIO'], G['SCURO'], G['CEMENTO']
SEGNO = (-1, 1)
RUOTA.name = 'Ruota della Nordschleife'
# il rosso di Suzuka qui è bianco
G['ROSSO'].name = 'ruota_panna'
G['ROSSO'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*srgb('#e4e4de'), 1)
G['ROSSO'].diffuse_color = (*srgb('#e4e4de'), 1)
via = bpy.data.objects['ruota_lampadine']
bpy.data.objects.remove(via)

LED = {n: materiale('led_' + n, c, 0.4, luce=2.4) for n, c in (
    ('verde', '#1fe07a'), ('azzurro', '#25d5e6'), ('blu', '#2f62ff'), ('viola', '#9a4dff'), ('bianco', '#eaf6ff'), ('caldo', '#ffe2a0'))}
FINESTRA = materiale('gondola_finestra', '#3f5a61', 0.15)
DENTRO = materiale('gondola_dentro', '#4f7f86', 0.7)

# ---------------------------------------------------------------- i raggi: uno per cabina, davanti e dietro, con la striscia di luci
ordine = ['verde', 'verde', 'azzurro', 'blu', 'blu', 'viola', 'blu', 'azzurro']
raggi, luci = Pezzo(), Pezzo()
for l in SEGNO:
    for k in range(CABINE):
        t, y = passo * k, l * Y_CORONA
        a, b = giro(1.5, t, l * 2.0), giro(R_DENTRO, t, y)
        if k % 2:
            raggi.tubo([a, b], 0.14, BIANCO, 6)
        c, su = LED[ordine[k % len(ordine)]], Vector((0, l * 0.2, 0))
        luci.tubo([a.lerp(b, 0.05) + su, b + su], 0.075, c, 5)
        luci.tubo([b + su, giro(R_FUORI, t, y) + su], 0.075, c, 5)
        for d in range(3):  # la corona accesa, a tratti
            p, q = giro(R_FUORI, t + passo * (d + 0.04) / 3, y), giro(R_FUORI, t + passo * (d + 0.96) / 3, y)
            o = Vector((0, l * 0.19, 0))
            luci.tubo([p + o, q + o], 0.08, LED[ordine[(k + (d > 1)) % len(ordine)]], 5)
che_gira(raggi, 'ruota_raggi')
che_gira(luci, 'ruota_luci')

# ---------------------------------------------------------------- le gondole: vasca a otto lati con le finestre, ringhiera, tettuccio
def otto(z, r):
    return [Vector((math.cos(math.pi * (i + 0.5) / 4) * r, math.sin(math.pi * (i + 0.5) / 4) * r, z)) for i in range(8)]


p = Pezzo()
p.pelle([otto(-2.52, 0.42), otto(-2.42, 0.72), otto(-2.24, 0.9), otto(-1.55, 1.1), otto(-1.5, 1.1), otto(-1.5, 1.02), otto(-2.2, 0.84)], BIANCO, tappi=False)
p.aggiungi(otto(-2.52, 0.42)[::-1], [list(range(8))], GRIGIO)
p.aggiungi(otto(-2.2, 0.84), [list(range(8))], DENTRO)
A, B = otto(-2.24, 0.9), otto(-1.55, 1.1)
for i in range(8):
    a, b, c, d = A[i], A[(i + 1) % 8], B[(i + 1) % 8], B[i]
    f = lambda u, v: a.lerp(b, u).lerp(d.lerp(c, u), v)  # noqa: E731
    n = (b - a).cross(d - a).normalized()
    p.aggiungi([f(u, v) + n * 0.012 for u, v in ((0.13, 0.3), (0.87, 0.3), (0.9, 0.82), (0.1, 0.82))], [[0, 1, 2, 3]], FINESTRA)
    q = otto(-1.5, 1.06)
    p.tubo([q[i], q[i] + Vector((0, 0, 0.42))], 0.022, GRIGIO, 5)
for z in (-1.28, -1.08):
    p.tubo(otto(z, 1.06), 0.026, GRIGIO, 5, chiuso=True)
p.pelle([otto(-1.86, 0.93), otto(-1.8, 0.94), otto(-1.8, 0.55), otto(-1.86, 0.55)], DENTRO, tappi=False)  # panca tutt'intorno
p.tubo([(0, 0, -2.2), (0, 0, -0.1)], 0.05, GRIGIO, 8)
p.tornio([(-1.45, 0.02), (-1.45, 0.24), (-1.41, 0.24), (-1.41, 0.02)], GRIGIO, asse='z', lati=12)
p.pelle([otto(-0.66, 1.06), otto(-0.6, 1.08), otto(-0.42, 0.7), otto(-0.3, 0.2)], BIANCO)
for i in range(8):  # costole del tettuccio
    p.tubo([otto(-0.6, 1.08)[i], otto(-0.4, 0.7)[i], otto(-0.28, 0.2)[i]], 0.018, GRIGIO, 4)
p.tornio([(-0.3, 0.13), (0.3, 0.13)], GRIGIO, asse='y', lati=10)
for l in SEGNO:  # stella di luci sotto il perno, davanti e dietro
    for i in range(8):
        g = math.pi * i / 4
        o, v = Vector((0, l * 1.13, -0.62)), Vector((math.cos(g), 0, math.sin(g)))
        p.tubo([o + v * 0.08, o + v * 0.44], 0.03, LED['bianco'], 4)
    p.tubo([(0, l * 0.9, -0.62), (0, l * 1.14, -0.62)], 0.05, GRIGIO, 6)
gondola = p.mesh('gondola')
for k in range(CABINE):
    bpy.data.objects[f'cabina_{k + 1:02d}'].data = gondola
for f in G['forme']:
    bpy.data.meshes.remove(f)

# ---------------------------------------------------------------- sostegni: strisce di luce, gambe sottili in mezzo, ballatoio
s, sl = Pezzo(), Pezzo()
for l in SEGNO:
    cima = Vector((0, l * 3.1, ASSE))
    for x in (-11.5, 11.5):
        a = Vector((x, l * 6.6, 0.5))
        fuori = Vector((0, l * 0.66, 0))
        for e, c in ((-0.22, 'caldo'), (0.22, 'bianco')):
            sl.tubo([a.lerp(cima, 0.04) + fuori + Vector((e, 0, 0)), a.lerp(cima, 0.95) + fuori * 0.75 + Vector((e, 0, 0))], 0.07, LED[c], 5)
    for x in (-7.0, 7.0):
        a = Vector((x, l * 6.6, 0.3))
        s.tubo([a, cima + Vector((0, 0, -0.7))], 0.17, BIANCO, 8)
        s.scatola((a.x, a.y, 0.16), (1.2, 1.2, 0.32), CEMENTO, None, 0.04)
        sl.tubo([a.lerp(cima, 0.05) + Vector((0, l * 0.2, 0)), a.lerp(cima, 0.9) + Vector((0, l * 0.2, 0))], 0.045, LED['bianco'], 5)
bx, by, bz = 6.0, -6.0, 11.2  # ballatoio di servizio sulla gamba destra
s.scatola((bx, by, bz), (4.6, 1.1, 0.12), GRIGIO)
for y in (by - 0.5, by + 0.5):
    for h in (0.5, 1.0):
        s.tubo([(bx - 2.25, y, bz + h), (bx + 2.25, y, bz + h)], 0.03, BIANCO, 5)
    for i in range(5):
        s.tubo([(bx - 2.25 + i * 1.125, y, bz), (bx - 2.25 + i * 1.125, y, bz + 1)], 0.03, BIANCO, 5)
for x in (bx - 1.6, bx + 1.6):
    s.tubo([(x, by + 0.4, bz), (6.9, -5.25, bz - 1.6)], 0.06, BIANCO, 5)
s.oggetto('sostegni_sottili', RUOTA)
sl.oggetto('luci_sostegni', RUOTA)

# ---------------------------------------------------------------- insegna davanti al mozzo (ferma) e biglietteria
i_ = Pezzo()
YI = -4.35
i_.scatola((0, YI + 0.12, ASSE + 0.9), (9.2, 0.2, 1.9), SCURO, None, 0.05)
for z in (ASSE - 0.1, ASSE + 1.9):
    i_.tubo([(-4.65, YI, z), (4.65, YI, z)], 0.06, LED['azzurro'], 5)
for x in (-4.65, 4.65):
    i_.tubo([(x, YI, ASSE - 0.1), (x, YI, ASSE + 1.9)], 0.06, LED['azzurro'], 5)
for x in (-0.6, 0.6):
    i_.tubo([(x, YI + 0.2, ASSE + 0.3), (x * 0.6, -3.5, ASSE)], 0.09, GRIGIO, 6)
i_.oggetto('insegna', RUOTA)
scritta('insegna_testo', 'NÜRBURGRING', LED['bianco'], RUOTA, (0, YI - 0.02, ASSE + 0.9), (math.pi / 2, 0, 0), 1.15, 8.6)
b = Pezzo()
cx, cy = 0, -8.2
b.scatola((cx, cy, 0.2), (4.2, 3.4, 0.3), CEMENTO, None, 0.04)
b.scatola((cx, cy, 0.95), (3.4, 2.6, 1.3), BIANCO, None, 0.12)
b.scatola((cx, cy, 2.1), (3.2, 2.4, 1.1), FINESTRA)
for x in (-1.62, -0.55, 0.55, 1.62):
    for y in (-1.22, 1.22):
        b.scatola((cx + x, cy + y, 2.1), (0.16, 0.14, 1.2), BIANCO)
for y in (-0.4, 0.4):
    for x in (-1.62, 1.62):
        b.scatola((cx + x, cy + y, 2.1), (0.14, 0.12, 1.2), BIANCO)
b.scatola((cx, cy - 1.45, 1.55), (2.6, 0.45, 0.08), GRIGIO)
b.scatola((cx, cy, 2.85), (4.2, 3.4, 0.35), BIANCO, None, 0.1)
for z in (2.72, 2.98):
    b.tubo([(cx - 2.14, cy - 1.74, z), (cx + 2.14, cy - 1.74, z), (cx + 2.14, cy + 1.74, z), (cx - 2.14, cy + 1.74, z)], 0.045, LED['caldo'], 5, chiuso=True)
b.scatola((cx, cy - 0.9, 3.5), (3.0, 0.2, 0.8), SCURO, None, 0.04)
b.oggetto('biglietteria', RUOTA)
scritta('biglietteria_testo', 'RIESENRAD', LED['caldo'], RUOTA, (cx, cy - 1.02, 3.5), (math.pi / 2, 0, 0), 0.5, 2.6)

# ---------------------------------------------------------------- vista: piazzale, tendoni, un pezzo di pista (non si esporta)
vista = bpy.data.collections['Vista']


def lista(nome, P, z, mat):
    Pezzo().aggiungi([(*q, z) for q in P], [list(range(len(P)))], mat).oggetto(nome, vista)


asf, bi, ro = materiale('asfalto', '#606266', 0.9), materiale('vernice_bianca', '#eceeee', 0.7), materiale('vernice_rossa', '#c5202b', 0.7)
lista('piazzale', [(-60, -34), (60, -34), (60, 40), (-60, 40)], -0.07, asf)
lista('pista', [(-400, -58), (400, -58), (400, -46), (-400, -46)], -0.06, asf)
for y in (-57.6, -46.4):
    lista('riga', [(-400, y - 0.1), (400, y - 0.1), (400, y + 0.1), (-400, y + 0.1)], -0.05, bi)
for i in range(-14, 14):
    lista('cordolo', [(i * 3, -46), (i * 3 + 3, -46), (i * 3 + 3, -45), (i * 3, -45)], -0.045, ro if i % 2 else bi)
for x, y, w in ((-32, 8, 12), (-34, -8, 10), (31, 12, 14), (35, -6, 10), (20, 30, 16), (-16, 32, 16)):
    q = Pezzo()
    q.scatola((x, y, 1.6), (w, 7, 3.2), bi)
    q.aggiungi([(x - w / 2 - .3, y - 3.8, 3.2), (x + w / 2 + .3, y - 3.8, 3.2), (x + w / 2 + .3, y + 3.8, 3.2), (x - w / 2 - .3, y + 3.8, 3.2), (x - w / 2 - .3, y, 5), (x + w / 2 + .3, y, 5)],
               [[0, 1, 5, 4], [2, 3, 4, 5], [0, 4, 3], [1, 2, 5]], bi)
    q.oggetto('tendone', vista)

# ---------------------------------------------------------------- controlli
bpy.context.view_layer.update()
assert max(abs(v.co.y) for v in gondola.vertices) < Y_CORONA - 0.15, 'gondola contro le corone'
assert max(abs(v.co.x) for v in gondola.vertices) < G['LX'] * 1.02 and -min(v.co.z for v in gondola.vertices) <= G['fondo'] + 1e-3, 'gondola più grande della cabina di Suzuka'
gira = max(abs((o.matrix_world @ v.co).y) for o in RUOTA.objects if o.parent == mozzo for v in o.data.vertices)
for nome in ('sostegni_sottili', 'luci_sostegni', 'insegna', 'biglietteria'):  # niente di fermo dentro la ruota che gira
    vicino = min(abs((bpy.data.objects[nome].matrix_world @ v.co).y) for v in bpy.data.objects[nome].data.vertices)
    assert vicino > gira + 0.05, (nome, vicino, gira)
for n in ('insegna_testo', 'biglietteria_testo'):
    o = bpy.data.objects[n]
    assert (o.matrix_world.to_3x3() @ o.data.polygons[0].normal).y < -0.99, n
tri, cima_ = 0, 0
for o in RUOTA.objects:
    if o.type == 'MESH':
        o.data.calc_loop_triangles()
        tri += len(o.data.loop_triangles)
        cima_ = max(cima_, max((o.matrix_world @ v.co).z for v in o.data.vertices))
gondola.calc_loop_triangles()
print('triangoli', tri, 'di cui gondole', len(gondola.loop_triangles) * CABINE, 'alta', round(cima_, 1))
if not PROVA:
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.outliner.orphans_purge(do_recursive=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(QUI, 'ruota-nurburgring.blend'), compress=True)
