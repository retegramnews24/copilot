# Oggetti tipici delle piste (docs/oggetti-piste.md): Fuji, la tribuna centrale col tetto a pieghe e l'orizzonte col Monte Fuji.
#   blender -b --factory-startup --python blender/fuji_build.py   (oppure python, con Blender come modulo bpy)
# Scrive blender/tribuna-fuji.blend e blender/monte-fuji.blend, e public/binotto-gt/models/monte-fuji.glb. Metri. Niente marchi veri.
# Tribuna: X lungo la pista nel senso di marcia (zero a metà del tetto), davanti verso -Y, Z da terra. Gradinata, tetto (37 punte ogni
# 9,9 m) e chioschi sono misurati sulla nuvola di punti del laser del 2019 (VIRTUAL SHIZUOKA, CC BY 4.0) con uno scarto di 10-20 cm;
# colonne, parapetti e fascia con la scritta stanno dove il laser vede punti sotto il tetto, ma la loro forma è a regola.
# Monte: una striscia tutto attorno a chi guarda, con le cime agli angoli veri (blender/fuji_monti.json, scritto da
# scripts/fuji.py monti con le quote dell'istituto geografico giapponese). +Y è la cima del Fuji. Neve, boschi e foschia sono a occhio.
import json
import math
import os
import sys

import bpy

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
from kart_attrezzi import Pezzo, luce_e_camera, materiale, pulisci, raccolta, scritta, srgb  # noqa: E402

PASSO, PUNTE, META = 9.9, 37, 190.0  # le pieghe del tetto; il metro 190 della misura è lo zero del modello
RAGGIO = 1450  # a che distanza sta la striscia dei monti


def triangoli(nome):
    tri = 0
    for ob in bpy.data.objects:
        if ob.type == 'MESH':
            ob.data.calc_loop_triangles()
            tri += len(ob.data.loop_triangles)
    print(nome, 'triangoli', tri)


def salva(nome):
    triangoli(nome)
    for schermo in bpy.data.screens:
        for area in schermo.areas:
            if area.type == 'VIEW_3D':
                area.spaces[0].shading.type = 'MATERIAL'
                area.spaces[0].region_3d.view_perspective = 'CAMERA'
                area.spaces[0].clip_end = 4000
    if '--vedi' in sys.argv:  # immagini di controllo, nella cartella che segue
        S = bpy.context.scene
        S.render.engine, S.cycles.samples, S.cycles.device = 'CYCLES', 24, 'CPU'
        S.render.resolution_x, S.render.resolution_y = 1400, 700
        S.render.filepath = os.path.join(sys.argv[sys.argv.index('--vedi') + 1], nome + '.png')
        bpy.ops.render.render(write_still=True)
    if '--prova' not in sys.argv:
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(QUI, nome + '.blend'), compress=True)


def tribuna():
    pulisci()
    C = raccolta('Tribuna di Fuji')
    BIANCO, TETTO = materiale('bianco', '#eceae4', .55), materiale('telo', '#f4f4f1', .5)
    SEDUTE, CEMENTO = materiale('sedute', '#dfe1e0', .7), materiale('cemento', '#b4b1a8', .9)
    SCURO, BLU = materiale('scuro', '#4b4e52', .7), materiale('blu', '#2f62a8', .6)
    x0, x1 = -43 - META, 451 - META

    # la gradinata: muro davanti, gradoni di 80 cm fino al ripiano a 11,7 m, muro dietro
    g = Pezzo()
    giro = [(-19, 0), (-18.2, 1.8), (-16.4, 1.8)]
    n = 22
    for i in range(n):
        y, z = -16.4 + 17.4 * i / n, 1.8 + 9.9 * (i + 1) / n
        giro += [(y, z), (y + 17.4 / n, z)]
    giro += [(27, 11.7), (27, 0)]
    for k, ((a, b), (c, d)) in enumerate(zip(giro, giro[1:])):
        mat = SEDUTE if 2 < k < len(giro) - 3 else CEMENTO
        g.aggiungi([(x0, a, b), (x1, a, b), (x1, c, d), (x0, c, d)], [[0, 1, 2, 3]], mat)
    for x in (x0, x1):
        g.aggiungi([(x, a, b) for a, b in giro], [list(range(len(giro)))], CEMENTO)
    g.oggetto('gradinata', C)

    # le scalette tra i settori, il parapetto in basso e la ringhiera dietro
    s = Pezzo()
    x = x0 + 9
    while x < x1:
        s.aggiungi([(x - .6, -16.3, 2.36), (x + .6, -16.3, 2.36), (x + .6, 1, 12.2), (x - .6, 1, 12.2)], [[0, 1, 2, 3]], CEMENTO)
        x += PASSO
    s.scatola(((x0 + x1) / 2, -18.1, 2.4), (x1 - x0, .15, 1.2), BIANCO)
    s.scatola(((x0 + x1) / 2, 26.9, 12.25), (x1 - x0, .15, 1.1), BIANCO)
    s.oggetto('scalette', C)

    # il tetto piegato: creste e gole si scambiano tra davanti e dietro
    t = Pezzo()
    A = [11.8 + PASSO * k - META for k in range(-1, PUNTE + 1)]
    B = [a + PASSO / 2 for a in A[:-1]]
    davA, dieA = (lambda a: (a, -3.6, 26.7)), (lambda a: (a, 20.8, 24.4))
    davB, dieB = (lambda b: (b, .2, 24.9)), (lambda b: (b, 25, 27.5))
    for i, b in enumerate(B):
        t.aggiungi([davB(b), dieA(A[i + 1]), dieB(b), dieA(A[i])], [[0, 1, 2], [0, 2, 3]], TETTO)
    for i, a in enumerate(A[1:-1]):
        t.aggiungi([davA(a), davB(B[i + 1]), dieA(a), davB(B[i])], [[0, 1, 2], [0, 2, 3]], TETTO)
    t.oggetto('tetto', C, liscio=0)

    # colonne: una ogni gola davanti, una ogni due dietro coi puntoni; travi lungo le gole
    c = Pezzo()
    for i, b in enumerate(B):
        c.tubo([(b, .6, 11.7), (b, .6, 24.8)], .28, BIANCO, 6)
        c.tubo([(b, .4, 24.7), (A[i], 20.6, 24.2)], .14, BIANCO, 4)
        c.tubo([(b, .4, 24.7), (A[i + 1], 20.6, 24.2)], .14, BIANCO, 4)
    for a in A[::2]:
        c.tubo([(a, 20.6, 11.7), (a, 20.6, 24.2)], .32, BIANCO, 6)
    c.oggetto('colonne', C)

    # la fascia sotto il tetto col nome del circolo, la parete scura dietro, i due chioschi alle estremità
    f = Pezzo()
    a, b = B[0], B[-1]
    f.scatola(((a + b) / 2, .3, 15.2), (b - a, .3, 1.8), BLU)
    f.scatola(((a + b) / 2, 21.4, 14.9), (b - a, .3, 6.4), SCURO)
    f.scatola(((a + b) / 2, 21.4, 18.4), (b - a, .5, .6), BIANCO)
    for u in (-31, 402):
        f.scatola((u - META, 9.5, 13.4), (20, 9, 3.4), CEMENTO)
        f.scatola((u - META, 4.9, 13.2), (17, .2, 1.6), SCURO)
    f.oggetto('fascia', C)
    for x in (-120, 0, 120):
        scritta('scritta', 'BINOTTOLAND', BIANCO, C, (x, .1, 14.65), (math.pi / 2, 0, 0), alto=1.1)
    luce_e_camera((-150, -95, 62), (-52, 4, 10), 30, inclina=(50, 0, -40), pavimento=None)
    salva('tribuna-fuji')


def misto(a, b, k):
    k = max(0, min(1, k))
    return [x + (y - x) * k for x, y in zip(a, b)]


def monte():
    pulisci()
    C = raccolta('Monte Fuji')
    M = json.load(open(os.path.join(QUI, 'fuji_monti.json'), encoding='utf-8'))
    BOSCO, BRUGHIERA, ROCCIA, NEVE, FOSCHIA = [srgb(q) for q in ('#55684a', '#77715a', '#6c5f60', '#fbfcff', '#b7d3ec')]
    # colore pieno nei vertici, come lo disegna il gioco («schermo»: senza ombre)
    m = materiale('schermo', '#ffffff', 1, vertici=True)
    n = m.node_tree
    p = next(q for q in n.nodes if q.type == 'BSDF_PRINCIPLED')
    n.links.new(next(q for q in n.nodes if q.type == 'VERTEX_COLOR').outputs['Color'], p.inputs['Emission Color'])
    p.inputs['Emission Strength'].default_value = 1
    for q in list(p.inputs['Base Color'].links):
        n.links.remove(q)
    p.inputs['Base Color'].default_value, p.inputs['Specular IOR Level'].default_value = (0, 0, 0, 1), 0
    o, colori = Pezzo(), []
    V = []
    for gradi, cresta, colonna in M:
        a = math.radians(gradi)
        for i in range(-1, len(colonna)):
            su = math.radians(-3 if i < 0 else cresta * i / (len(colonna) - 1))
            V.append((RAGGIO * math.sin(a), RAGGIO * math.cos(a), RAGGIO * math.tan(su)))
            quota, luce, km = colonna[max(0, i)]
            tinta = misto(BOSCO, BRUGHIERA, (quota - 1300) / 500)
            tinta = misto(tinta, ROCCIA, (quota - 1900) / 400)
            tinta = misto(tinta, NEVE, (quota - 2350 - 500 * (luce - .6) + 160 * math.sin(gradi * 5.1) + 90 * math.sin(gradi * 11.7)) / 260)
            tinta = [min(1, x * (.5 + .72 * max(0, luce))) for x in tinta]
            alto = math.degrees(su)
            colori.append(misto(tinta, FOSCHIA, max(.12 + km / 55, 1 - max(0, alto) / 2.2)))
    r = len(M[0][2]) + 1
    o.aggiungi(V, [[c * r + i, c * r + i + 1, (c + 1) * r + i + 1, (c + 1) * r + i] for c in range(len(M) - 1) for i in range(r - 1)], m)
    ob = o.oggetto('monte-fuji', C, liscio=0, colori=colori)
    luce_e_camera((0, 0, 0), (0, 100, 9), 32)
    salva('monte-fuji')
    if '--prova' in sys.argv:
        return
    # una forma sola, per vicino e lontano: segue chi guarda (public/binotto-gt/oggetti.js)
    from oggetti_piste_leggeri import senza_ombre
    bpy.ops.object.select_all(action='DESELECT')
    ob.name = 'monte-fuji_vicino'
    ob.select_set(True)
    file = os.path.join(QUI, '..', 'public', 'binotto-gt', 'models', 'monte-fuji.glb')
    bpy.ops.export_scene.gltf(filepath=file, use_selection=True, export_yup=True, export_animations=False, export_texcoords=False, export_normals=False,
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=False)
    senza_ombre(file)
    # (poi: gltf-transform draco, come le versioni leggere)
    print('monte-fuji.glb', os.path.getsize(file) // 1024, 'KB')


if __name__ == '__main__':
    tribuna()
    monte()
