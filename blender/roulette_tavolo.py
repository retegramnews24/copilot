# Panno della roulette col tabellone (docs/roulette.md): legge blender/textures/tavolo.json (da
# node scripts/roulette-tavolo.mjs, caselle di public/roulette-tavolo.js) e lo disegna sopra la trama del panno verde
# (textures/panno_verde.png): righe bianche, numeri rossi e neri con lo zero verde, scritte PASSE MANQUE PAIR IMPAIR,
# rombi rosso e nero, dozzine «12» con P M D. Camera dall'alto sul rettangolo del panno; il risultato va in
# textures/panno_tavolo.png e sul materiale «panno».
import bpy, bmesh, json, math, os

T = r'C:\Users\User\Documents\GitHub\copilot\blender\textures'
data = json.load(open(os.path.join(T, 'tavolo.json'), encoding='utf-8'))
F = data['felt']
OUT = os.path.join(T, 'panno_tavolo.png')
# anche con Blender in sottofondo (senza finestra): la scena da fotografare si passa al render
main = bpy.context.window.scene if bpy.context.window else bpy.context.scene
sc = bpy.data.scenes.get('tavolo_panno') or bpy.data.scenes.new('tavolo_panno')
for o in list(sc.collection.objects):
    bpy.data.objects.remove(o, do_unlink=True)


def emit(name, rgb=None, img=None):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    e = nt.nodes.new('ShaderNodeEmission')
    if img:
        tn = nt.nodes.new('ShaderNodeTexImage')
        tn.image = img
        nt.links.new(tn.outputs['Color'], e.inputs['Color'])
    else:
        e.inputs['Color'].default_value = (*rgb, 1)
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(e.outputs[0], o.inputs['Surface'])
    return m


felt_img = bpy.data.images.load(os.path.join(T, 'panno_verde.png'), check_existing=True)
M = {'panno': emit('t_panno', img=felt_img), 'bianco': emit('t_bianco', (0.85, 0.85, 0.8)),
     'rosso': emit('t_rosso', (0.6, 0.02, 0.02)), 'nero': emit('t_nero', (0.01, 0.01, 0.012)),
     'verde': emit('t_verde', (0.0, 0.25, 0.05))}


def add_mesh(name, bm, mat, z):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    o.location.z = z
    sc.collection.objects.link(o)
    return o


def rect(x0, y0, x1, y1, mat, z):
    bm = bmesh.new()
    uv = bm.loops.layers.uv.verify()
    f = bm.faces.new([bm.verts.new(v) for v in ((x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0))])
    for l, c in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
        l[uv].uv = c
    return add_mesh('r', bm, mat, z)


LW = 0.0065  # spessore delle righe (più grosse dal 5 dicembre 2026: si leggono anche da lontano)


def outline(z_, x0, y0, x1, y1):
    for a in ((x0 - LW / 2, y0 - LW / 2, x1 + LW / 2, y0 + LW / 2), (x0 - LW / 2, y1 - LW / 2, x1 + LW / 2, y1 + LW / 2),
              (x0 - LW / 2, y0, x0 + LW / 2, y1), (x1 - LW / 2, y0, x1 + LW / 2, y1)):
        rect(*a, M['bianco'], 0.002)


FONT = None
try:
    FONT = bpy.data.fonts.load('C:/Windows/Fonts/georgiab.ttf', check_existing=True)  # in grassetto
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
    o.location = (x, y, 0.003)
    o.rotation_euler = (0, 0, rot)
    sc.collection.objects.link(o)


# trama del panno su tutto il rettangolo
rect(F['x0'], F['y0'], F['x1'], F['y1'], M['panno'], 0.0)
for z in data['zones']:
    x0, y0, x1, y1 = z['x0'], z['y0'], z['x1'], z['y1']
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    k = z['kind']
    if k == 'zero':
        # lo zero a punta verso la ruota
        bm = bmesh.new()
        pts = [(x0, y0), (x1, y0), (x1, y1 - 0.02), (cx, y1 + 0.02), (x0, y1 - 0.02)]
        bm.faces.new([bm.verts.new((px, py, 0)) for px, py in pts])
        add_mesh('zero', bm, M['bianco'], 0.0015)
        bm = bmesh.new()
        inset = [(x0 + LW, y0 + LW), (x1 - LW, y0 + LW), (x1 - LW, y1 - 0.02), (cx, y1 + 0.02 - LW * 1.5),
                 (x0 + LW, y1 - 0.02)]
        bm.faces.new([bm.verts.new((px, py, 0)) for px, py in inset])
        add_mesh('zero_dentro', bm, M['verde'], 0.0018)
        text('0', cx, cy, 0.07, M['bianco'])
        continue
    outline(0, x0, y0, x1, y1)
    if k == 'numero':
        text(z['label'], cx, cy, 0.062, M[z['color']])
    elif k == 'chance':
        text(z['label'], cx, cy, 0.058, M['bianco'], math.pi / 2 if cx < 0 else -math.pi / 2)
    elif k in ('rombo-nero', 'rombo-rosso'):
        bm = bmesh.new()
        w, h = 0.06, 0.1
        bm.faces.new([bm.verts.new(v) for v in ((cx, cy - h, 0), (cx + w, cy, 0), (cx, cy + h, 0), (cx - w, cy, 0))])
        add_mesh('rombo', bm, M['nero' if k == 'rombo-nero' else 'rosso'], 0.002)
    elif k == 'dozzina':
        text('12', cx, cy - 0.008, 0.045, M['bianco'])
        text(z['small'], x0 + 0.018, y1 - 0.018, 0.024, M['bianco'])
# camera dall'alto sul rettangolo del panno
W, H = F['x1'] - F['x0'], F['y1'] - F['y0']
cam_d = bpy.data.cameras.new('cam_panno')
cam_d.type = 'ORTHO'
cam_d.ortho_scale = max(W, H)
cam = bpy.data.objects.new('cam_panno', cam_d)
cam.location = ((F['x0'] + F['x1']) / 2, (F['y0'] + F['y1']) / 2, 1)
sc.collection.objects.link(cam)
sc.camera = cam
sc.render.resolution_y = 2880  # più nitido (era 2048)
sc.render.resolution_x = round(2880 * W / H)
try:
    sc.render.engine = 'BLENDER_EEVEE'
except TypeError:
    sc.render.engine = 'BLENDER_EEVEE_NEXT'
sc.view_settings.view_transform = 'Standard'
sc.world = bpy.data.worlds.get('nero') or bpy.data.worlds.new('nero')
sc.render.filepath = OUT
sc.render.image_settings.file_format = 'PNG'
if bpy.context.window:
    bpy.context.window.scene = sc
    bpy.ops.render.render(write_still=True)
    bpy.context.window.scene = main
else:
    bpy.ops.render.render(write_still=True, scene=sc.name)
img = bpy.data.images.load(OUT, check_existing=True)
img.reload()
m = bpy.data.materials.get('panno')
nt = m.node_tree
b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
tn = next((n for n in nt.nodes if n.type == 'TEX_IMAGE'), None) or nt.nodes.new('ShaderNodeTexImage')
tn.image = img
nt.links.new(tn.outputs['Color'], b.inputs['Base Color'])
print('panno col tabellone', OUT, sc.render.resolution_x, 'x', sc.render.resolution_y)
