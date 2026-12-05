# Fiches della roulette (docs/roulette.md): disegno delle quattro fiches (1 bianca, 5 rossa, 10 blu, 25 verde) con gli
# inserti sul bordo, l'anello, il centro chiaro col valore e la scritta BINOTTOLAND, fatto in una scena a parte con la
# camera dall'alto e salvato in blender/textures/fiches.png (quattro fiches in un'immagine: 1 in alto a sinistra, 5 in
# alto a destra, 10 in basso a sinistra, 25 in basso a destra). I fianchi delle fiches prendono il bordo dello stesso
# disegno, così le pile mostrano le strisce. Va lanciato prima di roulette_build.py.
import bpy, bmesh, math, os

OUT = r'C:\Users\User\Documents\GitHub\copilot\blender\textures\fiches.png'
CHIPS = [(1, (0.92, 0.9, 0.85), (0.1, 0.25, 0.75)), (5, (0.6, 0.03, 0.04), (0.95, 0.95, 0.9)),
         (10, (0.05, 0.15, 0.6), (0.95, 0.95, 0.9)), (25, (0.03, 0.35, 0.12), (0.95, 0.95, 0.9))]
CENTERS = [(-0.5, 0.5), (0.5, 0.5), (-0.5, -0.5), (0.5, -0.5)]
main = bpy.context.window.scene
sc = bpy.data.scenes.get('fiches_disegno') or bpy.data.scenes.new('fiches_disegno')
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


def disc(cx, cy, r0, r1, mat, z, seg=96, a0=0.0, a1=2 * math.pi):
    bm = bmesh.new()
    full = abs(a1 - a0 - 2 * math.pi) < 1e-6
    n = seg
    outer = [bm.verts.new((cx + r1 * math.cos(a0 + (a1 - a0) * i / n), cy + r1 * math.sin(a0 + (a1 - a0) * i / n), 0))
             for i in range(n + (0 if full else 1))]
    if r0 <= 0:
        bm.faces.new(outer)
    else:
        inner = [bm.verts.new((cx + r0 * math.cos(a0 + (a1 - a0) * i / n), cy + r0 * math.sin(a0 + (a1 - a0) * i / n), 0))
                 for i in range(n + (0 if full else 1))]
        m = len(outer)
        for i in range(m if full else m - 1):
            j = (i + 1) % m
            bm.faces.new((outer[i], outer[j], inner[j], inner[i]))
    me = bpy.data.meshes.new('d')
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    o = bpy.data.objects.new('d', me)
    o.location.z = z
    sc.collection.objects.link(o)


FONT = None
try:
    FONT = bpy.data.fonts.load('C:/Windows/Fonts/arialbd.ttf', check_existing=True)
except Exception:
    pass


def text(s, x, y, size, mat, rot=0.0):
    cu = bpy.data.curves.new('t', 'FONT')
    cu.body = s
    cu.align_x = 'CENTER'
    cu.align_y = 'CENTER'
    cu.size = size
    if FONT:
        cu.font = FONT
    o = bpy.data.objects.new('t', cu)
    o.data.materials.append(mat)
    o.location = (x, y, 0.01)
    o.rotation_euler = (0, 0, rot)
    sc.collection.objects.link(o)


R = 0.48
for (val, base, ins), (cx, cy) in zip(CHIPS, CENTERS):
    mb, mi = emit('f_base_%d' % val, base), emit('f_ins_%d' % val, ins)
    mc = emit('f_centro', (0.93, 0.9, 0.82))
    dark = emit('f_scuro', (0.05, 0.04, 0.03))
    disc(cx, cy, 0, R, mb, 0.0)
    # sei inserti sul bordo (anche sul fianco), divisi in tre righe come le fiches da casinò
    for k in range(6):
        a = math.radians(60 * k)
        disc(cx, cy, R * 0.8, R, mi, 0.002, 16, a - math.radians(9), a + math.radians(9))
        for d in (-4.5, 4.5):
            disc(cx, cy, R * 0.8, R, mb, 0.003, 4, a + math.radians(d) - math.radians(0.8),
                 a + math.radians(d) + math.radians(0.8))
    disc(cx, cy, R * 0.6, R * 0.63, mi, 0.002)  # anello
    disc(cx, cy, 0, R * 0.56, mc, 0.002)  # centro chiaro
    disc(cx, cy, R * 0.5, R * 0.52, mb, 0.004)
    text(str(val), cx, cy + 0.03, 0.26 if val < 10 else 0.22, emit('f_val_%d' % val, base if val != 1 else ins))
    text('BINOTTOLAND', cx, cy - 0.15, 0.05, dark)
cam_d = bpy.data.cameras.new('cam_fiches')
cam_d.type = 'ORTHO'
cam_d.ortho_scale = 2.0
cam = bpy.data.objects.new('cam_fiches', cam_d)
cam.location = (0, 0, 1)
sc.collection.objects.link(cam)
sc.camera = cam
sc.render.resolution_x = sc.render.resolution_y = 1024
try:
    sc.render.engine = 'BLENDER_EEVEE'
except TypeError:
    sc.render.engine = 'BLENDER_EEVEE_NEXT'
sc.view_settings.view_transform = 'Standard'
sc.world = bpy.data.worlds.get('nero') or bpy.data.worlds.new('nero')
sc.render.filepath = OUT
sc.render.image_settings.file_format = 'PNG'
bpy.context.window.scene = sc
bpy.ops.render.render(write_still=True)
bpy.context.window.scene = main
img = bpy.data.images.load(OUT, check_existing=True)
img.reload()
print('fiches disegnate', OUT)
