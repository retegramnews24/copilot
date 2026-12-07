# Tappeto del blackjack (docs/blackjack.md): stesso disegno del tappeto della roulette (moquette rossa a rombi d'oro
# coi medaglioni, cornice nera e oro: «carpet» di roulette_materiali.py), con i medaglioni della stessa grandezza e la
# cornice larga uguale in metri. Sta sotto il tavolo e gli sgabelli e dietro, dove starebbe il banco. Si lancia dopo
# blackjack_build.py, nello stesso file (blender/blackjack.blend): fa l'oggetto «tappeto» nel vuoto «blackjack» e
# l'immagine blender/textures/moquette_blackjack.png.
import bpy, bmesh, math, os

ROOT = r'C:\Users\User\Documents\GitHub\copilot'
W, D = 3.0, 2.7  # larghezza (x) e profondità (y) in metri
CY = -0.3  # centro del tappeto in y: un po' verso gli sgabelli (dietro al banco basta mezzo metro e poco più)
OLD_W, OLD_D = 3.1, 3.5  # tappeto su cui è tarato il disegno (roulette_build.py, RUG)

src = open(os.path.join(ROOT, 'blender', 'roulette_materiali.py'), encoding='utf-8').read()
src = src[:src.index('imgs = {')]
src = src.replace("edge_v2.inputs['Scale'].default_value = 9.0", "edge_v2.inputs['Scale'].default_value = %r" % (9.0 * W / OLD_W))
src = src.replace("cell.inputs['Scale'].default_value = 9.0", "cell.inputs['Scale'].default_value = %r" % (9.0 * W / OLD_W))
src = src.replace("(1.0, 1.13, 1.0)", "(1.0, %r, 1.0)" % (D / W))
k = min(OLD_W, OLD_D) / min(W, D)
for a in ('0.035', '0.04', '0.046', '0.075', '0.08', '0.085'):
    src = src.replace('(%s, ' % a, '(%r, ' % (float(a) * k)).replace('default_value = %s\n' % a, 'default_value = %r\n' % (float(a) * k))
ns = {}
exec(compile(src, 'roulette_materiali.py', 'exec'), ns)
img = ns['bake']('moquette_blackjack', ns['carpet'], 1024)

bm = bmesh.new()
uv = bm.loops.layers.uv.verify()
rx0, rx1, ry0, ry1 = -W / 2, W / 2, CY - D / 2, CY + D / 2
corner = 0.12
pts = []
for cx, cy, a0 in ((rx1 - corner, ry0 + corner, -math.pi / 2), (rx1 - corner, ry1 - corner, 0),
                   (rx0 + corner, ry1 - corner, math.pi / 2), (rx0 + corner, ry0 + corner, math.pi)):
    for i in range(9):
        a = a0 + (math.pi / 2) * i / 8
        pts.append((cx + corner * math.cos(a), cy + corner * math.sin(a)))


def inset(p, d):
    return [(x - math.copysign(d, x), y - math.copysign(d, y - CY)) for x, y in p]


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
old = bpy.data.objects.get('tappeto')
if old:
    bpy.data.objects.remove(old, do_unlink=True)
me = bpy.data.meshes.new('tappeto')
bm.to_mesh(me)
bm.free()


def plain(name, rgb, rough):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*rgb, 1)
    b.inputs['Roughness'].default_value = rough
    return m


moq = plain('bj_moquette', (0.3, 0.01, 0.02), 0.95)
t = next((x for x in moq.node_tree.nodes if x.type == 'TEX_IMAGE'), None) or moq.node_tree.nodes.new('ShaderNodeTexImage')
t.image = img
moq.node_tree.links.new(t.outputs['Color'], next(x for x in moq.node_tree.nodes if x.type == 'BSDF_PRINCIPLED').inputs['Base Color'])
me.materials.append(moq)
me.materials.append(plain('bj_bordo_tappeto', (0.022, 0.003, 0.006), 0.95))
ob = bpy.data.objects.new('tappeto', me)
bpy.data.collections['blackjack'].objects.link(ob)
ob.parent = bpy.data.objects['blackjack']
print('tappeto fatto', W, D, tuple(img.size))
