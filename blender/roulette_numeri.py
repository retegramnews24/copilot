# Anello dei numeri della ruota (docs/roulette.md): 37 settori nell'ordine della ruota europea, rosso e nero alternati,
# lo zero verde, i numeri bianchi letti da fuori, filetti dorati. Si disegna in una scena a parte con una camera dall'alto
# e si salva in blender/textures/numeri.png; poi va sul materiale «numeri» del rotore.
# Convenzione (uguale nel gioco): la casella k (WHEEL[k]) è centrata all'angolo 2πk/37 nel piatto, misurato dall'asse
# +X verso +Y (vista dall'alto, Blender); le palette sono a metà tra una casella e l'altra.
import bpy, bmesh, math, os

WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18,
         29, 7, 28, 12, 35, 3, 26]
RED = {1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36}
RN0, RN1 = 0.252, 0.29  # misure del piatto prima della riduzione (le UV sono su questo quadrato)
OUT = r'C:\Users\User\Documents\GitHub\copilot\blender\textures\numeri.png'

main = bpy.context.window.scene
sc = bpy.data.scenes.get('numeri_ruota') or bpy.data.scenes.new('numeri_ruota')
for o in list(sc.collection.objects):
    bpy.data.objects.remove(o, do_unlink=True)


def emit(name, rgb):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    e = nt.nodes.new('ShaderNodeEmission')
    e.inputs['Color'].default_value = (*rgb, 1)
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(e.outputs[0], o.inputs['Surface'])
    return m


M = {'rosso': emit('n_rosso', (0.55, 0.02, 0.02)), 'nero': emit('n_nero', (0.012, 0.012, 0.014)),
     'verde': emit('n_verde', (0.0, 0.3, 0.06)), 'bianco': emit('n_bianco', (0.95, 0.95, 0.92)),
     'oro': emit('n_oro', (0.75, 0.52, 0.16)), 'fondo': emit('n_fondo', (0.1, 0.04, 0.02))}


def add(name, bm, mat, z=0.0):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    o.location.z = z
    sc.collection.objects.link(o)
    return o


# fondo pieno (fuori dall'anello non si vede, ma niente buchi)
bm = bmesh.new()
bmesh.ops.create_circle(bm, cap_ends=True, segments=128, radius=RN1 * 1.02)
add('fondo', bm, M['fondo'], -0.002)
# settori
step = 2 * math.pi / 37
for k, n in enumerate(WHEEL):
    col = 'verde' if n == 0 else 'rosso' if n in RED else 'nero'
    bm = bmesh.new()
    a0, a1 = step * (k - 0.5), step * (k + 0.5)
    pts = []
    for i in range(9):
        a = a0 + (a1 - a0) * i / 8
        pts.append((RN1 * math.cos(a), RN1 * math.sin(a)))
    for i in range(9):
        a = a1 - (a1 - a0) * i / 8
        pts.append((RN0 * math.cos(a), RN0 * math.sin(a)))
    bm.faces.new([bm.verts.new((x, y, 0)) for x, y in pts])
    add('settore_%d' % k, bm, M[col])
    # numero, letto da fuori: base verso il bordo esterno, cima verso il centro
    cu = bpy.data.curves.new('num_%d' % k, 'FONT')
    cu.body = str(n)
    cu.align_x = 'CENTER'
    cu.align_y = 'CENTER'
    cu.size = 0.024
    try:
        cu.font = bpy.data.fonts.load('C:/Windows/Fonts/georgiab.ttf', check_existing=True)
    except Exception:
        pass
    t = bpy.data.objects.new('num_%d' % k, cu)
    t.data.materials.append(M['bianco'])
    r = (RN0 + RN1) / 2
    a = step * k
    t.location = (r * math.cos(a), r * math.sin(a), 0.001)
    t.rotation_euler = (0, 0, a + math.pi / 2)
    sc.collection.objects.link(t)
# filetti dorati sui due bordi dell'anello e tra i settori
for rr in (RN0 + 0.001, RN1 - 0.0015):
    bm = bmesh.new()
    bmesh.ops.create_circle(bm, cap_ends=False, segments=148, radius=rr)
    ring = bmesh.new()
    inner = [ring.verts.new(((rr - 0.0012) * math.cos(2 * math.pi * i / 148), (rr - 0.0012) * math.sin(2 * math.pi * i / 148), 0))
             for i in range(148)]
    outer = [ring.verts.new(((rr + 0.0012) * math.cos(2 * math.pi * i / 148), (rr + 0.0012) * math.sin(2 * math.pi * i / 148), 0))
             for i in range(148)]
    for i in range(148):
        j = (i + 1) % 148
        ring.faces.new((inner[i], inner[j], outer[j], outer[i]))
    bm.free()
    add('filetto', ring, M['oro'], 0.0015)
for k in range(37):
    a = step * (k + 0.5)
    bm = bmesh.new()
    w = 0.0008
    c, s_ = math.cos(a), math.sin(a)
    nx, ny = -s_ * w, c * w
    bm.faces.new([bm.verts.new(v) for v in ((RN0 * c - nx, RN0 * s_ - ny, 0), (RN1 * c - nx, RN1 * s_ - ny, 0),
                                             (RN1 * c + nx, RN1 * s_ + ny, 0), (RN0 * c + nx, RN0 * s_ + ny, 0))])
    add('riga', bm, M['oro'], 0.0015)
# camera dall'alto, ortografica, sul quadrato del piatto
cam_d = bpy.data.cameras.new('cam_numeri')
cam_d.type = 'ORTHO'
cam_d.ortho_scale = 2 * RN1
cam = bpy.data.objects.new('cam_numeri', cam_d)
cam.location = (0, 0, 1)
sc.collection.objects.link(cam)
sc.camera = cam
sc.render.resolution_x = sc.render.resolution_y = 1024
sc.render.film_transparent = False
try:
    sc.render.engine = 'BLENDER_EEVEE'
except TypeError:
    sc.render.engine = 'BLENDER_EEVEE_NEXT'
sc.view_settings.view_transform = 'Standard'
sc.world = bpy.data.worlds.get('nero') or bpy.data.worlds.new('nero')
sc.world.use_nodes = False
sc.world.color = (0, 0, 0)
sc.render.filepath = OUT
sc.render.image_settings.file_format = 'PNG'
bpy.context.window.scene = sc
bpy.ops.render.render(write_still=True)
bpy.context.window.scene = main
# sul materiale «numeri» del rotore
img = bpy.data.images.load(OUT, check_existing=True)
img.reload()
m = bpy.data.materials.get('numeri')
nt = m.node_tree
b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
tn = next((n for n in nt.nodes if n.type == 'TEX_IMAGE'), None) or nt.nodes.new('ShaderNodeTexImage')
tn.image = img
nt.links.new(tn.outputs['Color'], b.inputs['Base Color'])
b.inputs['Roughness'].default_value = 0.3
print('numeri fatti', OUT, os.path.getsize(OUT) // 1024, 'kB')
