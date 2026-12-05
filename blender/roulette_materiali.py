# Materiali veri della roulette (docs/roulette.md), fatti coi nodi di Blender e «cotti» in immagini (così entrano nel
# GLB): panno verde con le fibre, velluto bordeaux, legno laccato prugna del bordo, noce venato della ruota, moquette
# del tappeto a disegno da casinò. Le immagini vanno in blender/textures/ e dentro il modello (il tabellone sul panno
# lo aggiunge roulette_tavolo.py).
# Si lancia dopo roulette_build.py, nello stesso file.
import bpy, bmesh, os

scene = bpy.context.scene
try:
    scene.render.engine = 'CYCLES'
except TypeError as e:
    print(e)
scene.cycles.samples = 4
OUTDIR = r'C:\Users\User\Documents\GitHub\copilot\blender\textures'
os.makedirs(OUTDIR, exist_ok=True)


def node(nt, kind, **inputs):
    n = nt.nodes.new(kind)
    for k, v in inputs.items():
        if k in n.inputs:
            n.inputs[k].default_value = v
        else:
            setattr(n, k, v)
    return n


def ramp(nt, fac, stops):
    r = nt.nodes.new('ShaderNodeValToRGB')
    els = r.color_ramp.elements
    while len(els) < len(stops):
        els.new(0.5)
    for e, (pos, col) in zip(els, stops):
        e.position = pos
        e.color = (*col, 1)
    nt.links.new(fac, r.inputs['Fac'])
    return r.outputs['Color']


def bake(name, build, size=1024):
    me = bpy.data.meshes.new('_bake')
    bm = bmesh.new()
    uv = bm.loops.layers.uv.verify()
    f = bm.faces.new([bm.verts.new(v) for v in ((0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0))])
    for l, c in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
        l[uv].uv = c
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new('_bake', me)
    scene.collection.objects.link(ob)
    m = bpy.data.materials.new('_bake')
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    em = nt.nodes.new('ShaderNodeEmission')
    nt.links.new(em.outputs[0], out.inputs['Surface'])
    tc = nt.nodes.new('ShaderNodeTexCoord')
    nt.links.new(build(nt, tc.outputs['UV']), em.inputs['Color'])
    img = bpy.data.images.get(name) or bpy.data.images.new(name, size, size)
    if tuple(img.size) != (size, size):
        img.scale(size, size)
    tn = nt.nodes.new('ShaderNodeTexImage')
    tn.image = img
    nt.nodes.active = tn
    me.materials.append(m)
    for o in scene.objects:
        if o:
            o.select_set(False)
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.bake(type='EMIT')
    img.filepath_raw = os.path.join(OUTDIR, name + '.png')
    img.file_format = 'PNG'
    img.save()
    bpy.data.objects.remove(ob, do_unlink=True)
    bpy.data.meshes.remove(me)
    bpy.data.materials.remove(m)
    return img


# ---------------------------------------------------------------- trame
def felt(nt, uv):
    n1 = node(nt, 'ShaderNodeTexNoise', Scale=420.0, Detail=6.0)
    n2 = node(nt, 'ShaderNodeTexNoise', Scale=6.0, Detail=3.0)
    nt.links.new(uv, n1.inputs['Vector'])
    nt.links.new(uv, n2.inputs['Vector'])
    mix = node(nt, 'ShaderNodeMath', operation='MULTIPLY_ADD')
    nt.links.new(n1.outputs['Fac'], mix.inputs[0])
    mix.inputs[1].default_value = 0.55
    nt.links.new(n2.outputs['Fac'], mix.inputs[2])
    return ramp(nt, mix.outputs[0], [(0.35, (0.010, 0.085, 0.035)), (0.85, (0.030, 0.185, 0.075))])


def velvet(nt, uv):
    # velluto: pelo fine schiacciato in una direzione e macchie più chiare dove la luce lo prende
    sc = node(nt, 'ShaderNodeMapping')
    sc.inputs['Scale'].default_value = (1.0, 3.0, 1.0)
    nt.links.new(uv, sc.inputs['Vector'])
    n1 = node(nt, 'ShaderNodeTexNoise', Scale=180.0, Detail=8.0)
    n2 = node(nt, 'ShaderNodeTexNoise', Scale=5.0, Detail=4.0, Distortion=0.6)
    nt.links.new(sc.outputs[0], n1.inputs['Vector'])
    nt.links.new(uv, n2.inputs['Vector'])
    mix = node(nt, 'ShaderNodeMath', operation='MULTIPLY_ADD')
    nt.links.new(n2.outputs['Fac'], mix.inputs[0])
    mix.inputs[1].default_value = 0.8
    nt.links.new(n1.outputs['Fac'], mix.inputs[2])
    return ramp(nt, mix.outputs[0], [(0.55, (0.045, 0.004, 0.012)), (1.05, (0.14, 0.015, 0.035))])


def wood(colors, scale, bands):
    def build(nt, uv):
        n = node(nt, 'ShaderNodeTexNoise', Scale=3.0, Detail=4.0)
        nt.links.new(uv, n.inputs['Vector'])
        w = node(nt, 'ShaderNodeTexWave', wave_type='BANDS', bands_direction='Y')
        w.inputs['Scale'].default_value = bands
        w.inputs['Distortion'].default_value = 6.0
        w.inputs['Detail'].default_value = 3.0
        nt.links.new(uv, w.inputs['Vector'])
        f = node(nt, 'ShaderNodeTexNoise', Scale=scale, Detail=2.0)
        nt.links.new(uv, f.inputs['Vector'])
        mix = node(nt, 'ShaderNodeMath', operation='MULTIPLY_ADD')
        nt.links.new(w.outputs['Fac'], mix.inputs[0])
        mix.inputs[1].default_value = 0.7
        nt.links.new(f.outputs['Fac'], mix.inputs[2])
        return ramp(nt, mix.outputs[0], [(0.35, colors[0]), (0.95, colors[1])])

    return build


def carpet(nt, uv):
    # moquette da casinò: fondo bordeaux, medaglioni d'oro a ripetizione, fiori piccoli, cornice nera e oro, pelo
    sep = node(nt, 'ShaderNodeSeparateXYZ')
    nt.links.new(uv, sep.inputs[0])
    # distanza dal bordo del tappeto
    edge_u = node(nt, 'ShaderNodeMath', operation='MINIMUM')
    inv_u = node(nt, 'ShaderNodeMath', operation='SUBTRACT')
    inv_u.inputs[0].default_value = 1.0
    nt.links.new(sep.outputs[0], inv_u.inputs[1])
    nt.links.new(sep.outputs[0], edge_u.inputs[0])
    nt.links.new(inv_u.outputs[0], edge_u.inputs[1])
    edge_v = node(nt, 'ShaderNodeMath', operation='MINIMUM')
    inv_v = node(nt, 'ShaderNodeMath', operation='SUBTRACT')
    inv_v.inputs[0].default_value = 1.0
    nt.links.new(sep.outputs[1], inv_v.inputs[1])
    nt.links.new(sep.outputs[1], edge_v.inputs[0])
    nt.links.new(inv_v.outputs[0], edge_v.inputs[1])
    edge = node(nt, 'ShaderNodeMath', operation='MINIMUM')
    nt.links.new(edge_u.outputs[0], edge.inputs[0])
    nt.links.new(edge_v.outputs[0], edge.inputs[1])
    # disegno: graticcio d'oro a rombi su fondo rosso acceso, in ogni rombo un medaglione (cerchio d'oro, anello nero,
    # rosetta d'oro in mezzo) e un fiore piccolo tra i medaglioni
    rot = node(nt, 'ShaderNodeMapping')
    rot.inputs['Rotation'].default_value = (0.0, 0.0, 0.785398)
    rot.inputs['Scale'].default_value = (1.0, 1.13, 1.0)
    nt.links.new(uv, rot.inputs['Vector'])
    edge_v2 = node(nt, 'ShaderNodeTexVoronoi', feature='DISTANCE_TO_EDGE')
    edge_v2.inputs['Scale'].default_value = 9.0
    edge_v2.inputs['Randomness'].default_value = 0.0
    nt.links.new(rot.outputs[0], edge_v2.inputs['Vector'])
    cell = node(nt, 'ShaderNodeTexVoronoi')
    cell.inputs['Scale'].default_value = 9.0
    cell.inputs['Randomness'].default_value = 0.0
    nt.links.new(rot.outputs[0], cell.inputs['Vector'])
    RED, RED2, GOLD, DARK = (0.42, 0.012, 0.025), (0.30, 0.008, 0.018), (0.62, 0.40, 0.09), (0.03, 0.006, 0.006)
    medal = ramp(nt, cell.outputs['Distance'], [(0.0, GOLD), (0.06, GOLD), (0.07, DARK), (0.12, DARK), (0.13, RED),
                                                 (0.2, RED), (0.21, GOLD), (0.235, GOLD), (0.245, RED2)])
    trellis = ramp(nt, edge_v2.outputs['Distance'], [(0.0, (1, 1, 1)), (0.022, (1, 1, 1)), (0.032, (0, 0, 0))])
    tb = node(nt, 'ShaderNodeRGBToBW')
    nt.links.new(trellis, tb.inputs[0])
    gold = node(nt, 'ShaderNodeMix', data_type='RGBA')
    nt.links.new(tb.outputs[0], gold.inputs['Factor'])
    nt.links.new(medal, gold.inputs[6])
    gold.inputs[7].default_value = (*GOLD, 1)    # cornice: nero, filo d'oro, banda bordeaux scura
    frame = ramp(nt, edge.outputs[0], [(0.0, (0.03, 0.01, 0.01)), (0.035, (0.03, 0.01, 0.01)),
                                       (0.04, (0.62, 0.40, 0.09)), (0.046, (0.16, 0.006, 0.012)),
                                       (0.075, (0.16, 0.006, 0.012)), (0.08, (0.62, 0.40, 0.09)), (0.085, (1, 1, 1))])
    inside = node(nt, 'ShaderNodeMath', operation='GREATER_THAN')
    nt.links.new(edge.outputs[0], inside.inputs[0])
    inside.inputs[1].default_value = 0.085
    mix = node(nt, 'ShaderNodeMix', data_type='RGBA')
    nt.links.new(inside.outputs[0], mix.inputs['Factor'])
    nt.links.new(frame, mix.inputs[6])
    nt.links.new(gold.outputs[2], mix.inputs[7])
    # pelo della moquette: rumore fine che scurisce e schiarisce
    pile = node(nt, 'ShaderNodeTexNoise', Scale=900.0, Detail=4.0)
    nt.links.new(uv, pile.inputs['Vector'])
    pr = ramp(nt, pile.outputs['Fac'], [(0.3, (0.75, 0.75, 0.75)), (0.7, (1.1, 1.1, 1.1))])
    mul = node(nt, 'ShaderNodeMix', data_type='RGBA')
    mul.blend_type = 'MULTIPLY'
    mul.inputs['Factor'].default_value = 1.0
    nt.links.new(mix.outputs[2], mul.inputs[6])
    nt.links.new(pr, mul.inputs[7])
    return mul.outputs[2]


imgs = {
    'panno_verde': bake('panno_verde', felt, 1024),
    'velluto': bake('velluto', velvet, 512),
    'legno': bake('legno', wood([(0.035, 0.01, 0.012), (0.055, 0.018, 0.02)], 40.0, 3.0), 512),
    'noce': bake('noce', wood([(0.18, 0.07, 0.025), (0.45, 0.2, 0.08)], 60.0, 9.0), 512),
    'moquette': bake('moquette', carpet, 1024),
}


# ---------------------------------------------------------------- materiali con le immagini
def textured(mat_name, img, rough=None, sheen=0.0):
    m = bpy.data.materials.get(mat_name)
    if not m:
        return
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    tn = next((n for n in nt.nodes if n.type == 'TEX_IMAGE'), None) or nt.nodes.new('ShaderNodeTexImage')
    tn.image = img
    nt.links.new(tn.outputs['Color'], b.inputs['Base Color'])
    if rough is not None:
        b.inputs['Roughness'].default_value = rough
    if sheen and 'Sheen Weight' in b.inputs:
        b.inputs['Sheen Weight'].default_value = sheen


textured('panno', imgs['panno_verde'], 0.95)
textured('velluto', imgs['velluto'], 0.85, 0.8)
textured('legno', imgs['legno'], 0.28)
textured('noce', imgs['noce'], 0.22)
textured('moquette', imgs['moquette'], 0.95)

scene.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in [i.identifier for i in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else scene.render.engine
print('materiali fatti', {k: tuple(v.size) for k, v in imgs.items()})
