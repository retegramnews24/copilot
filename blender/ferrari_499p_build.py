# Binotto GT, la Ferrari 499P (hypercar, categoria «Prototipi»). Costruita da zero, un pezzo alla volta a comando del proprietario.
# Si lancia nel Blender aperto su ferrari-499p.blend: rifa' soltanto la raccolta QUOTE. Muso verso -Y, ruote a terra (z = 0), metri.
#
# QUOTE: ingombro, assi e ruote provvisorie, per mettere in scala il modello guida. Misure trovate online e discordanti (lunga
# 5,00 o 5,10): passo e sbalzi si correggono sulla guida.
import bpy
import bmesh

LUNGA, LARGA, ALTA, PASSO = 5.00, 2.00, 1.06, 3.15
RAGGIO, GOMMA_A, GOMMA_P = 0.355, 0.29, 0.34  # Michelin 29/71-18 davanti e 34/71-18 dietro
NOME = 'QUOTE'

raccolta = bpy.data.collections.get(NOME)
if raccolta is None:
    raccolta = bpy.data.collections.new(NOME)
    bpy.context.scene.collection.children.link(raccolta)
for o in list(raccolta.objects):
    me = o.data
    bpy.data.objects.remove(o)
    if me and me.users == 0:
        bpy.data.meshes.remove(me)


def oggetto(nome, bm, filo=False):
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(nome, me)
    raccolta.objects.link(o)
    if filo:
        o.display_type = 'WIRE'
        o.hide_render = True
    return o


bm = bmesh.new()
bmesh.ops.create_cube(bm, size=1)
for v in bm.verts:
    v.co = (v.co.x * LARGA, v.co.y * LUNGA, (v.co.z + 0.5) * ALTA)
oggetto('ingombro', bm, True)

gomma = bpy.data.materials.get('quote_gomma') or bpy.data.materials.new('quote_gomma')
gomma.diffuse_color = (0.03, 0.03, 0.035, 1)
for nome, lato, y, largo in (('AS', 1, -PASSO / 2, GOMMA_A), ('AD', -1, -PASSO / 2, GOMMA_A),
                             ('PS', 1, PASSO / 2, GOMMA_P), ('PD', -1, PASSO / 2, GOMMA_P)):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=64, radius1=RAGGIO, radius2=RAGGIO, depth=largo)
    for v in bm.verts:
        v.co = (v.co.z, v.co.y, -v.co.x)
    o = oggetto('prova_ruota_' + nome, bm)
    o.location = (lato * (LARGA / 2 - largo / 2 - 0.02), y, RAGGIO)
    o.data.materials.append(gomma)
