# Il disegno e' quello del gioco (genesis-17.webp, con le linee fra i pannelli), se c'e' accanto agli altri.
# Mette nella scena aperta la versione leggera della Genesis (genesis.glb), da vicino e da lontano, con i colori del gioco. Non tocca le altre auto.
#   mostra(file, x_vicino, x_lontano)
import os

import bpy

QUI = globals().get('CARTELLA') or os.path.dirname(os.path.abspath(__file__))
NOME = 'GENESIS_leggera'
DISEGNI = {'carrozzeria': (os.path.join(QUI, 'textures', 'genesis-17.webp'), os.path.join(QUI, 'textures', 'genesis-livrea-17.png')), 'carbonio': (os.path.join(QUI, 'textures', 'gt-carbonio.png'),),
           'ruota': (os.path.join(QUI, 'textures', 'gt-gomma.png'),)}


def mostra(file, x_vicino, x_lontano):
    for n in (NOME, NOME + '_lontana'):
        c = bpy.data.collections.get(n) or bpy.data.collections.new(n)
        for o in list(c.objects):
            bpy.data.objects.remove(o)
        if n not in bpy.context.scene.collection.children:
            bpy.context.scene.collection.children.link(c)
    prima = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=file)
    nuovi = [o for o in bpy.data.objects if o not in prima]
    conti = [0, 0]
    for o in nuovi:
        via = 'lontana' in o.name
        for c in list(o.users_collection):
            c.objects.unlink(o)
        bpy.data.collections[NOME + '_lontana' * via].objects.link(o)
        if o.parent is None:
            o.location.x += x_lontano if via else x_vicino
        conti[via] += len(o.data.polygons)
        m = o.data.materials[0]
        base = m.name.split('.')[0]
        b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        if base in DISEGNI and not any(n.type == 'TEX_IMAGE' for n in m.node_tree.nodes):
            t = m.node_tree.nodes.new('ShaderNodeTexImage')
            t.image = bpy.data.images.load(next(p for p in DISEGNI[base] if os.path.exists(p)), check_existing=True)
            t.image.reload()
            m.node_tree.links.new(t.outputs['Color'], b.inputs['Base Color'])
        if base == 'spie':  # nel gioco le accende il cruscotto
            m.node_tree.links.new(b.inputs['Base Color'].links[0].from_socket, b.inputs['Emission Color'])
            b.inputs['Emission Strength'].default_value = 1.2
        if base == 'carrozzeria':
            b.inputs['Metallic'].default_value, b.inputs['Coat Weight'].default_value = .25, 1
    bpy.context.view_layer.update()
    return {'vicino': conti[0], 'lontano': conti[1]}
