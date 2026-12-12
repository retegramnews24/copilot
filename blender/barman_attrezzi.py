# Attrezzi nuovi del barman della sala poker (docs/poker.md, Â«Mosse del barmanÂ», 12 dicembre 2026): quelli che prende in
# mano per i passaggi in piÃ¹ (scelta del proprietario: taglia, spreme, scorza). Ognuno Ã¨ un pezzo a parte, nelle
# coordinate della sala (le stesse di sala-poker.blend), con l'origine dove lo tiene la presa:
#   attrezzo_coltello  coltellino sul piano accanto al tagliere (origine dove la lama entra nel manico);
#   attrezzo_spremino  spremiagrumi a mano accanto al pozzetto del ghiaccio (origine al centro della coppa);
#   attrezzo_agrume    mezzo agrume sul tagliere (origine al centro del taglio; il gioco lo colora: lime, limone,
#                      arancia, e lo mostra solo mentre serve);
#   attrezzo_scorza    scorza d'arancia (il gioco la mostra solo in mano).
# barman_mosse.py li crea nella scena delle mosse se mancano; lanciato da solo, senza finestra, scrive il modello per il
# gioco public/lobby3d/models/barman-attrezzi.glb:
#     blender -b --factory-startup --python blender/barman_attrezzi.py
# Non salva nessun file .blend.
import math
import os

import bmesh
import bpy
from mathutils import Vector

QUI = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(QUI)
PIANO = 0.9215  # piano di lavoro dietro il bancone
TAGLIERE_SU = PIANO + 0.02  # sopra del tagliere (sala_poker_bar.py, attrezzi)
RIPOSO = {  # dove stanno (X, Y, Z della sala) e come sono girati
    'coltello': ((2.99, -1.25, PIANO + 0.009), (math.pi / 2, 0.0, math.pi)),
    'spremino': ((2.91, 0.44, PIANO + 0.033), (0.0, 0.0, 0.0)),
    'agrume': ((2.99, -1.47, TAGLIERE_SU), (0.0, 0.0, 0.0)),
    'scorza': ((2.97, 0.62, PIANO + 0.07), (0.0, 0.0, 0.0)),
}


def materiale(nome, colore, ruvido=0.5, metallo=0.0):
    m = bpy.data.materials.get(nome) or bpy.data.materials.new(nome)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    h = colore.lstrip('#')
    rgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    rgb = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    b.inputs['Base Color'].default_value = (*rgb, 1)
    b.inputs['Roughness'].default_value = ruvido
    b.inputs['Metallic'].default_value = metallo
    return m


def scatola(bm, centro, misure, mat):
    r = bmesh.ops.create_cube(bm, size=1.0)
    vs = r['verts']
    bmesh.ops.scale(bm, vec=Vector(misure), verts=vs)
    bmesh.ops.translate(bm, vec=Vector(centro), verts=vs)
    for f in {f for v in vs for f in v.link_faces}:
        f.material_index = mat
    return vs


def coppa(bm, raggio, su, mat, seg=16, anelli=5, spessore=0.002):
    """mezza sfera aperta in alto (su=True: la pancia in giÃ¹) o in basso, col bordo spesso"""
    verts = []
    for i in range(anelli + 1):
        a = (math.pi / 2) * i / anelli
        z = -math.cos(a) * raggio if su else math.cos(a) * raggio
        r = math.sin(a) * raggio
        verts.append([bm.verts.new((r * math.cos(2 * math.pi * k / seg), r * math.sin(2 * math.pi * k / seg), z))
                      for k in range(seg)])
    for i in range(anelli):
        for k in range(seg):
            q = [verts[i][k], verts[i][(k + 1) % seg], verts[i + 1][(k + 1) % seg], verts[i + 1][k]]
            f = bm.faces.new(q if su else q[::-1])
            f.material_index = mat
    return verts


def oggetto(nome, bm, mats, col):
    me = bpy.data.meshes.new(nome)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5)  # le punte delle coppe
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    for m in mats:
        me.materials.append(m)
    for p in me.polygons:
        p.use_smooth = True
    o = bpy.data.objects.get(nome)
    if o and not o.library:
        bpy.data.objects.remove(o, do_unlink=True)
    o = bpy.data.objects.new(nome, me)
    col.objects.link(o)
    loc, rot = RIPOSO[nome.replace('attrezzo_', '')]
    o.location = loc
    o.rotation_mode = 'XYZ'
    o.rotation_euler = rot
    return o


def crea(col):
    """i quattro attrezzi nella collezione col (al loro posto di riposo)"""
    acciaio = materiale('ba_acciaio', '#c8ccd0', 0.25, 1.0)
    manico = materiale('ba_manico', '#1a1410', 0.45)
    buccia = materiale('agrume_buccia', '#6fae2e', 0.55)
    polpa = materiale('agrume_polpa', '#dfe9a8', 0.35)
    arancia = materiale('ba_scorza', '#f08a1a', 0.5)
    giallo = materiale('ba_spremino', '#e8c43a', 0.35, 0.3)
    fatti = []
    # coltellino: lama lungo +X (punta in fondo), filo in basso (-Z), manico lungo -X
    bm = bmesh.new()
    lama = [(0.0, -0.0008, 0.0), (0.09, -0.0008, 0.0), (0.095, -0.0008, -0.004), (0.0, -0.0008, -0.019)]
    a = [bm.verts.new(p) for p in lama]
    b = [bm.verts.new((p[0], 0.0008, p[2])) for p in lama]
    for q in ([a[0], a[1], a[2], a[3]], [b[3], b[2], b[1], b[0]], [a[0], b[0], b[1], a[1]], [a[1], b[1], b[2], a[2]],
              [a[2], b[2], b[3], a[3]], [a[3], b[3], b[0], a[0]]):
        bm.faces.new(q).material_index = 0
    scatola(bm, (-0.045, 0.0, -0.007), (0.09, 0.016, 0.02), 1)
    fatti.append(oggetto('attrezzo_coltello', bm, [acciaio, manico], col))
    # spremiagrumi a mano: coppa sotto (aperta in alto), coppa sopra capovolta, due manici verso +X
    bm = bmesh.new()
    coppa(bm, 0.032, True, 0)
    sopra = coppa(bm, 0.03, False, 0)
    for anello in sopra:
        for v in anello:
            v.co.z += 0.012
    scatola(bm, (0.09, 0.0, -0.004), (0.12, 0.016, 0.006), 0)
    scatola(bm, (0.09, 0.0, 0.022), (0.12, 0.016, 0.006), 0)
    fatti.append(oggetto('attrezzo_spremino', bm, [giallo], col))
    # mezzo agrume: buccia a cupola in su, il taglio (polpa) sotto, a z = 0
    bm = bmesh.new()
    an = coppa(bm, 0.028, False, 0, seg=14, anelli=5)
    c = bm.verts.new((0, 0, 0))
    giro = an[-1]  # l'anello largo, a z = 0
    for k in range(len(giro)):
        f = bm.faces.new([c, giro[(k + 1) % len(giro)], giro[k]])
        f.material_index = 1
    fatti.append(oggetto('attrezzo_agrume', bm, [buccia, polpa], col))
    # scorza: una striscia un po' curva
    bm = bmesh.new()
    vs = scatola(bm, (0.0, 0.0, 0.0), (0.05, 0.018, 0.003), 0)
    for v in vs:
        v.co.z += 40 * v.co.x * v.co.x
    fatti.append(oggetto('attrezzo_scorza', bm, [arancia], col))
    return fatti


def esporta():
    col = bpy.data.collections.new('barman_attrezzi')
    bpy.context.scene.collection.children.link(col)
    fatti = crea(col)
    for o in bpy.context.scene.objects:
        o.select_set(False)
    for o in fatti:
        o.select_set(True)
    glb = os.path.join(REPO, 'public', 'lobby3d', 'models', 'barman-attrezzi.glb')
    bpy.ops.export_scene.gltf(filepath=glb, export_format='GLB', use_selection=True, export_yup=True,
                              export_apply=True)
    tri = sum(len(o.data.polygons) for o in fatti)
    print('GLB', glb, os.path.getsize(glb), 'byte,', tri, 'facce')


if __name__ == '__main__':
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    esporta()
