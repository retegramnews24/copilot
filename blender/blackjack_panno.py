# Panno del blackjack (docs/blackjack.md): panno prugna con le fibre, due archi di righe chiare con in mezzo le
# scritte «IL BLACKJACK PAGA 3 A 2» e «IL BANCO STA SUL 17 E PRENDE CARTA FINO AL 16», e i cinque cerchi delle
# puntate. Camera dall'alto sul rettangolo del panno (le misure le stampa blackjack_build.py); il risultato va in
# textures/bj_panno.png e sul materiale «bj_panno». Si lancia dopo blackjack_build.py, nello stesso file.
import bpy, bmesh, math, os
from mathutils import Vector

T = r'C:\Users\User\Documents\GitHub\copilot\blender\textures'
OUT = os.path.join(T, 'bj_panno.png')
X0, X1, Y0, Y1 = -0.86, 0.86, -0.395, 0.444  # rettangolo del panno (PANNO di blackjack_build.py)
C = Vector((0.0, 0.62))  # centro degli archi delle scritte (dalla parte del banco)
R_OUT, R_TXT1, R_TXT2, R_IN = 0.608, 0.575, 0.513, 0.47
SPAN_OUT, SPAN_IN = math.radians(66), math.radians(52)  # mezzi archi delle righe (quella dentro non passa sotto il sabot)
# cerchi delle puntate: dove li mette blackjack_build.py (PUNTATE), da sinistra a destra guardando dai giocatori
BETS = [(-0.488, 0.006), (-0.27, -0.153), (0.0, -0.21), (0.27, -0.153), (0.488, 0.006)]
BET_R, LW = 0.056, 0.0055

main = bpy.context.window.scene if bpy.context.window else bpy.context.scene
sc = bpy.data.scenes.get('bj_panno') or bpy.data.scenes.new('bj_panno')
for o in list(sc.collection.objects):
    bpy.data.objects.remove(o, do_unlink=True)


def emit(name, build):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    e = nt.nodes.new('ShaderNodeEmission')
    build(nt, e.inputs['Color'])
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(e.outputs[0], o.inputs['Surface'])
    return m


def felt(nt, inp):
    # panno: fibre fini e macchie larghe appena più chiare
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n1 = nt.nodes.new('ShaderNodeTexNoise')
    n1.inputs['Scale'].default_value = 420.0
    n1.inputs['Detail'].default_value = 6.0
    n2 = nt.nodes.new('ShaderNodeTexNoise')
    n2.inputs['Scale'].default_value = 2.5
    n2.inputs['Detail'].default_value = 1.0
    nt.links.new(tc.outputs['Object'], n1.inputs['Vector'])
    nt.links.new(tc.outputs['Object'], n2.inputs['Vector'])
    mx = nt.nodes.new('ShaderNodeMath')
    mx.operation = 'MULTIPLY_ADD'
    nt.links.new(n1.outputs['Fac'], mx.inputs[0])
    mx.inputs[1].default_value = 0.55
    nt.links.new(n2.outputs['Fac'], mx.inputs[2])
    r = nt.nodes.new('ShaderNodeValToRGB')
    els = r.color_ramp.elements
    els[0].position, els[0].color = 0.35, (0.085, 0.04, 0.052, 1)
    els[1].position, els[1].color = 0.85, (0.19, 0.098, 0.12, 1)
    nt.links.new(mx.outputs[0], r.inputs['Fac'])
    nt.links.new(r.outputs['Color'], inp)


def plain(rgb):
    return lambda nt, inp: setattr(inp, 'default_value', (*rgb, 1))


M_PANNO = emit('bjp_panno', felt)
M_SCRITTE = emit('bjp_scritte', plain((0.78, 0.72, 0.64)))  # crema, come la stampa sul panno della foto


def add_mesh(name, bm, mat, z):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    o.location.z = z
    sc.collection.objects.link(o)
    return o


def ring_arc(r0, r1, a0, a1, seg=160, center=(0, 0)):
    """Fascia tra i raggi r0 e r1 dall'angolo a0 ad a1 (angoli da giù, verso destra)."""
    bm = bmesh.new()
    rows = []
    for k in range(seg + 1):
        a = a0 + (a1 - a0) * k / seg
        d = Vector((math.sin(a), -math.cos(a)))
        rows.append([bm.verts.new((center[0] + d.x * r, center[1] + d.y * r, 0)) for r in (r0, r1)])
    for k in range(seg):
        bm.faces.new((rows[k][0], rows[k + 1][0], rows[k + 1][1], rows[k][1]))
    return bm


# fondo
bm = bmesh.new()
bm.faces.new([bm.verts.new(v) for v in ((X0, Y0, 0), (X1, Y0, 0), (X1, Y1, 0), (X0, Y1, 0))])
add_mesh('fondo', bm, M_PANNO, 0.0)
# righe degli archi
for r, sp in ((R_OUT, SPAN_OUT), (R_IN, SPAN_IN)):
    add_mesh('arco', ring_arc(r - LW / 2, r + LW / 2, -sp, sp, 200, C), M_SCRITTE, 0.002)
# cerchi delle puntate (doppia riga, come i cerchi del casinò)
for x, y in BETS:
    add_mesh('cerchio', ring_arc(BET_R - LW / 2, BET_R + LW / 2, 0, 2 * math.pi, 64, (x, y)), M_SCRITTE, 0.002)
    add_mesh('cerchio2', ring_arc(BET_R - 0.012 - LW * 0.3, BET_R - 0.012 + LW * 0.3, 0, 2 * math.pi, 64, (x, y)),
             M_SCRITTE, 0.002)

FONT = None
for f in ('C:/Windows/Fonts/georgia.ttf', 'C:/Windows/Fonts/times.ttf'):
    try:
        FONT = bpy.data.fonts.load(f, check_existing=True)
        break
    except Exception:
        pass


def arc_text(s, r, size, spacing=1.0):
    """Scritta sull'arco di raggio r attorno a C, letta dai giocatori: la base sull'arco, le lettere verso il banco."""
    cu = bpy.data.curves.new('t', 'FONT')
    cu.body = s
    cu.align_x = 'CENTER'
    cu.size = size
    cu.space_character = spacing
    if FONT:
        cu.font = FONT
    tob = bpy.data.objects.new('t', cu)
    sc.collection.objects.link(tob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(tob.evaluated_get(dg), depsgraph=dg)
    bpy.data.objects.remove(tob, do_unlink=True)
    for v in me.vertices:
        x, y = v.co.x, v.co.y
        a = x / r
        rr = r - y
        v.co = (C.x + rr * math.sin(a), C.y - rr * math.cos(a), 0.0)
    me.materials.append(M_SCRITTE)
    o = bpy.data.objects.new('scritta', me)
    o.location.z = 0.003
    sc.collection.objects.link(o)


arc_text('IL BLACKJACK PAGA 3 A 2', R_TXT1, 0.06, 1.06)
arc_text('IL BANCO STA SUL 17 E PRENDE CARTA FINO AL 16', R_TXT2, 0.03, 1.08)

# camera dall'alto sul rettangolo del panno
W, H = X1 - X0, Y1 - Y0
cam_d = bpy.data.cameras.get('cam_bj') or bpy.data.cameras.new('cam_bj')
cam_d.type = 'ORTHO'
cam_d.ortho_scale = max(W, H)
cam = bpy.data.objects.new('cam_bj', cam_d)
cam.location = ((X0 + X1) / 2, (Y0 + Y1) / 2, 1)
sc.collection.objects.link(cam)
sc.camera = cam
sc.render.resolution_x = 2048
sc.render.resolution_y = round(2048 * H / W)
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
m = bpy.data.materials.get('bj_panno')
nt = m.node_tree
b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
tn = next((n for n in nt.nodes if n.type == 'TEX_IMAGE'), None) or nt.nodes.new('ShaderNodeTexImage')
tn.image = img
nt.links.new(tn.outputs['Color'], b.inputs['Base Color'])
print('panno fatto', OUT, sc.render.resolution_x, 'x', sc.render.resolution_y)
