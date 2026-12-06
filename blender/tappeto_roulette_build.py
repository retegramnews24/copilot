# Tappeto della roulette (docs/roulette.md): grande, dal muro di fondo e da quello laterale fino a pochi centimetri da
# dove il proprietario aveva provato un separé, poi tolto (5 dicembre 2026). Stesso disegno della moquette del tavolo
# (roulette_materiali.py, «carpet»), con i medaglioni della stessa grandezza: il disegno si ripete di più perché il
# tappeto è più grande. Il tappeto che sta dentro roulette.glb la Lobby lo nasconde.
# Misure nella Lobby (x, z): da x -18,95 a -14,95 (muro a -19), da z 1,64 a 5,95 (muro a 6). Nel GLB l'origine è al
# centro del tappeto; la Lobby lo mette in TAPPETO (macchinette.js).
# Uso (Blender in sottofondo, cartella del repo):
#   blender -b --factory-startup --python blender/tappeto_roulette_build.py
# Scrive blender/textures/moquette_grande.png, blender/tappeto_roulette.blend e
# public/lobby3d/models/tappeto-roulette.glb.
import bpy, bmesh, math, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
X0, X1, Z0, Z1 = -18.95, -14.95, 1.64, 5.95
W, D = X1 - X0, Z1 - Z0  # 4,00 × 4,31
OLD_W, OLD_D = 3.1, 3.5  # il tappeto di prima (roulette_build.py, RUG)

bpy.ops.wm.read_factory_settings(use_empty=True)
# le funzioni dei materiali della roulette (fino alle immagini, che qui non servono), con il disegno in scala
src = open(os.path.join(ROOT, 'blender', 'roulette_materiali.py'), encoding='utf-8').read()
src = src[:src.index('imgs = {')]
src = src.replace("edge_v2.inputs['Scale'].default_value = 9.0", "edge_v2.inputs['Scale'].default_value = %r" % (9.0 * W / OLD_W))
src = src.replace("cell.inputs['Scale'].default_value = 9.0", "cell.inputs['Scale'].default_value = %r" % (9.0 * W / OLD_W))
src = src.replace("(1.0, 1.13, 1.0)", "(1.0, %r, 1.0)" % (D / W))
# la cornice resta larga come prima in metri (i numeri del bordo sono parti del tappeto da 0 a 1)
k = min(OLD_W, OLD_D) / min(W, D)
for a in ('0.035', '0.04', '0.046', '0.075', '0.08', '0.085'):
    src = src.replace('(%s, ' % a, '(%r, ' % (float(a) * k)).replace('default_value = %s\n' % a, 'default_value = %r\n' % (float(a) * k))
ns = {}
exec(compile(src, 'roulette_materiali.py', 'exec'), ns)
img = ns['bake']('moquette_grande', ns['carpet'], 1024)

# rettangolo con gli angoli arrotondati, spesso 1,4 cm col bordo smussato (come quello del tavolo)
bm = bmesh.new()
uv = bm.loops.layers.uv.verify()
rx0, rx1, ry0, ry1 = -W / 2, W / 2, -D / 2, D / 2
corner = 0.12
pts = []
for cx, cy, a0 in ((rx1 - corner, ry0 + corner, -math.pi / 2), (rx1 - corner, ry1 - corner, 0),
                   (rx0 + corner, ry1 - corner, math.pi / 2), (rx0 + corner, ry0 + corner, math.pi)):
    for i in range(9):
        a = a0 + (math.pi / 2) * i / 8
        pts.append((cx + corner * math.cos(a), cy + corner * math.sin(a)))


def inset(p, d):
    # verso il centro di d (il tappeto è un rettangolo: basta stringere x e y)
    return [(x - math.copysign(d, x), y - math.copysign(d, y)) for x, y in p]


top = [bm.verts.new((x, y, 0.014)) for x, y in inset(pts, 0.012)]
mid = [bm.verts.new((x, y, 0.011)) for x, y in inset(pts, 0.002)]
bot = [bm.verts.new((x, y, 0.0)) for x, y in pts]
ft = bm.faces.new(top)
for loop in ft.loops:
    c = loop.vert.co
    loop[uv].uv = ((c.x - rx0) / (rx1 - rx0), (c.y - ry0) / (ry1 - ry0))
n = len(pts)
for i in range(n):
    j = (i + 1) % n
    for f in (bm.faces.new((top[i], mid[i], mid[j], top[j])), bm.faces.new((mid[i], bot[i], bot[j], mid[j]))):
        f.material_index = 1
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
me = bpy.data.meshes.new('tappeto')
bm.to_mesh(me)
bm.free()


def plain(name, rgb, rough):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*rgb, 1)
    b.inputs['Roughness'].default_value = rough
    return m


moq = plain('moquette', (0.3, 0.01, 0.02), 0.95)
t = moq.node_tree.nodes.new('ShaderNodeTexImage')
t.image = img
moq.node_tree.links.new(t.outputs['Color'], next(x for x in moq.node_tree.nodes if x.type == 'BSDF_PRINCIPLED').inputs['Base Color'])
me.materials.append(moq)
me.materials.append(plain('bordo_tappeto', (0.022, 0.003, 0.006), 0.95))
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)
ob = bpy.data.objects.new('tappeto_roulette', me)
bpy.context.scene.collection.objects.link(ob)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, 'blender', 'tappeto_roulette.blend'))
bpy.ops.export_scene.gltf(
    filepath=os.path.join(ROOT, 'public', 'lobby3d', 'models', 'tappeto-roulette.glb'),
    export_format='GLB',
    export_yup=True,
    export_image_format='JPEG',
    export_apply=True,
)
print('tappeto fatto', W, D, tuple(img.size))
