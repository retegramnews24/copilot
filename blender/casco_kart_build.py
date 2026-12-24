# Sbinno Kart: il casco appeso in sala biliardo, di fronte alle freccette (docs/kart.md, «Il posto nella Lobby 3D»).
#   blender -b --factory-startup --python blender/casco_kart_build.py
# Prende il casco di blender/kart.blend, lo appende per il cinturino a un braccio d'ottone su una targa di noce e
# scrive public/lobby3d/models/casco-kart.glb. Muro su y = 0, davanti verso -Y (in three +z), altezza vera da terra.
import math
import os

import bpy
import bmesh  # dopo bpy: senza Blender aperto (modulo di Python) prima non si trova
from mathutils import Matrix, Vector

QUI = os.path.dirname(os.path.abspath(__file__))
FUORI = os.path.join(os.path.dirname(QUI), 'public', 'lobby3d', 'models', 'casco-kart.glb')
GANCIO = Vector((0, -0.40, 1.95))  # dove poggia il cinturino
CASCO = Vector((0, -0.40, 1.46))  # centro del casco

bpy.ops.wm.read_factory_settings(use_empty=True)
with bpy.data.libraries.load(os.path.join(QUI, 'kart.blend')) as (da, a):
    a.objects = ['casco']
casco = a.objects[0]
bpy.context.scene.collection.objects.link(casco)


def materiale(nome, colore, ruvido, metallo=0.0):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*colore, 1)
    b.inputs['Roughness'].default_value = ruvido
    b.inputs['Metallic'].default_value = metallo
    return m


NOCE = materiale('casco_noce', (0.105, 0.045, 0.022), 0.5)
OTTONE = materiale('casco_ottone', (0.54, 0.36, 0.13), 0.28, 1.0)
CUOIO = materiale('casco_cuoio', (0.03, 0.018, 0.012), 0.6)


def oggetto(nome, bm, mat, liscio=True):
    me = bpy.data.meshes.new(nome)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:
        f.smooth = liscio
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    o = bpy.data.objects.new(nome, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def tubo(punti, r, lati=10, piatto=1.0):
    # tubo lungo una linea; piatto: spessore nella seconda direzione (cinturino)
    bm = bmesh.new()
    anelli = []
    n = len(punti)
    for i, p in enumerate(punti):
        t = (punti[min(i + 1, n - 1)] - punti[max(i - 1, 0)]).normalized()
        u = Vector((1, 0, 0)) if abs(t.x) < 0.9 else Vector((0, 1, 0))
        v = t.cross(u).normalized()
        u = v.cross(t).normalized()
        anelli.append([bm.verts.new(p + u * math.cos(k * math.tau / lati) * r * piatto + v * math.sin(k * math.tau / lati) * r)
                       for k in range(lati)])
    for a, b in zip(anelli, anelli[1:]):
        for k in range(lati):
            bm.faces.new((a[k], a[(k + 1) % lati], b[(k + 1) % lati], b[k]))
    bm.faces.new(anelli[0])
    bm.faces.new(anelli[-1])
    return bm


# targa tonda di noce, smussata, con l'anello d'ottone
bm = bmesh.new()
bmesh.ops.create_cone(bm, cap_ends=True, segments=40, radius1=0.15, radius2=0.15, depth=0.03,
                      matrix=Matrix.Translation((0, -0.015, 2.02)) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
bordo = [e for e in bm.edges if all(abs(v.co.y + 0.03) < 1e-5 for v in e.verts)]
bmesh.ops.bevel(bm, geom=bordo, offset=0.009, segments=3, affect='EDGES', clamp_overlap=True)
oggetto('targa', bm, NOCE, False)
cerchio = [Vector((0.118 * math.cos(k * math.tau / 40), -0.031, 2.02 + 0.118 * math.sin(k * math.tau / 40))) for k in range(41)]
oggetto('anello', tubo(cerchio, 0.005, 8), OTTONE)

# braccio: esce dalla targa, si abbassa appena e finisce all'insù con la pallina
braccio = [Vector((0, y, z)) for y, z in
           [(-0.02, 2.02), (-0.08, 2.02), (-0.18, 2.005), (-0.28, 1.97), (-0.36, 1.942), (-0.41, 1.94), (-0.445, 1.96), (-0.455, 1.995)]]
fitto = []
for i in range(len(braccio) - 1):
    p0, p1, p2, p3 = (braccio[max(0, min(len(braccio) - 1, i + d))] for d in (-1, 0, 1, 2))
    for k in range(5):
        s = k / 5
        fitto.append(0.5 * (2 * p1 + (p2 - p0) * s + (2 * p0 - 5 * p1 + 4 * p2 - p3) * s * s + (3 * p1 - p0 - 3 * p2 + p3) * s ** 3))
fitto.append(braccio[-1])
oggetto('braccio', tubo(fitto, 0.011, 12), OTTONE)
for nome, c, r in (('pallina', braccio[-1], 0.02), ('rosetta', Vector((0, -0.036, 2.02)), 0.034)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=18, v_segments=10, radius=r, matrix=Matrix.Translation(c))
    oggetto(nome, bm, OTTONE)

# il casco, col mento un po' giu' e girato appena di lato
inv = casco.matrix_world.copy()
casco.data.transform(inv)
casco.matrix_world = Matrix.Identity(4)
v = [p.co for p in casco.data.vertices]
centro = Vector([(min(p[i] for p in v) + max(p[i] for p in v)) / 2 for i in range(3)])
casco.data.transform(Matrix.Translation(CASCO) @ Matrix.Rotation(math.radians(-14), 4, 'Z') @
                     Matrix.Rotation(math.radians(6), 4, 'X') @ Matrix.Scale(0.9, 4) @ Matrix.Translation(-centro))

# cinturino: dai due lati del casco su al gancio
for s in (-1, 1):
    punti = []
    for k in range(13):
        q = k / 12
        punti.append(Vector((s * (0.262 * (1 - q) ** 0.55 + 0.004), GANCIO.y, 1.50 + (GANCIO.z + 0.004 - 1.50) * q)))
    oggetto('cinturino', tubo(punti, 0.005, 8, 2.4), CUOIO)

# un oggetto per materiale: pochi disegni
for m in bpy.data.materials:
    gruppo = [o for o in bpy.context.scene.objects if o.type == 'MESH' and o is not casco and o.data.materials[0] == m]
    if len(gruppo) > 1:
        bpy.ops.object.select_all(action='DESELECT')
        for o in gruppo:
            o.select_set(True)
        bpy.context.view_layer.objects.active = gruppo[0]
        bpy.ops.object.join()
bpy.ops.export_scene.gltf(filepath=FUORI, export_format='GLB', export_yup=True, export_texcoords=False, export_animations=False)
print('triangoli', sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.context.scene.objects))

if os.environ.get('GUARDA'):
    s = bpy.context.scene
    for loc, e in (((1.5, -2.5, 3), 120), ((-2, -2, 1.5), 50)):
        l = bpy.data.lights.new('l', 'AREA')
        l.energy, l.size = e, 1
        o = bpy.data.objects.new('l', l)
        o.location = loc
        o.rotation_euler = (Vector((0, -0.3, 1.6)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        s.collection.objects.link(o)
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c'))
    c.location = (0.9, -2.0, 1.7)
    c.rotation_euler = (Vector((0, -0.3, 1.68)) - c.location).to_track_quat('-Z', 'Y').to_euler()
    s.collection.objects.link(c)
    s.camera = c
    s.render.engine = 'CYCLES'
    s.cycles.samples = 24
    s.render.resolution_x, s.render.resolution_y = 480, 480
    s.world = bpy.data.worlds.new('w')
    s.render.filepath = os.environ['GUARDA']
    bpy.ops.render.render(write_still=True)
