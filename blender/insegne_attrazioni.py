# Nomi delle attrazioni sui tabelloni (richiesta del proprietario: «metti scritte su tabelloni attrazioni col nome»).
# Sui pannelli `insegna_ruota` sopra i cancelletti e su quello grande della cornice degli autoscontri: lettere vere in
# rilievo (testo di Blender trasformato in mesh, carattere Arial Black), blu scuro sul pannello chiaro, da tutte e due
# le parti. Le lettere non emettono luce (la luce è il pannello). Tutto in `insegne_attrazioni`.
# Uso in Blender: exec(open(r"...\blender\insegne_attrazioni.py", encoding='utf-8').read())
import bpy
import bmesh
import os
from mathutils import Vector, Matrix

SIGNS = {
    'ruota_ingresso': 'RUOTA PANORAMICA',
    'calcinculo_ingresso': 'CALCINCULO',
    'montagne_ingresso': 'MONTAGNE RUSSE',
    'autoscontri_ingresso': 'AUTOSCONTRI',
    'autoscontri_tetto': 'AUTOSCONTRI',
}
FONT = r'C:\Windows\Fonts\ariblk.ttf'

# «un po' più belle» (proprietario): lettere smussate, ognuna di un colore come l'insegna LUNAPARK (arcobaleno
# pastello), con il bordo blu scuro dietro che le stacca dal pannello chiaro
def flat(name, rgb, rough=0.45, glow=0.0):
    mm = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    mm.use_nodes = True
    bb = next(n for n in mm.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bb.inputs['Base Color'].default_value = (*rgb, 1)
    bb.inputs['Roughness'].default_value = rough
    bb.inputs['Emission Color'].default_value = (*rgb, 1)
    bb.inputs['Emission Strength'].default_value = glow
    return mm


m = flat('scritta_insegna', (0.02, 0.04, 0.16), 0.5)  # il bordo (non si accende)
# le lettere sono luci, come quelle dell'insegna LUNAPARK della Lobby: si accendono del loro colore
RAINBOW = [flat('scritta_' + k, c, 0.35, 1.4) for k, c in (
    ('corallo', (0.95, 0.35, 0.25)), ('giallo', (0.95, 0.75, 0.15)), ('lime', (0.55, 0.85, 0.2)),
    ('verde', (0.2, 0.75, 0.45)), ('acqua', (0.2, 0.75, 0.8)), ('cielo', (0.25, 0.5, 0.95)), ('viola', (0.6, 0.35, 0.9)))]

font = None
if os.path.exists(FONT):
    font = bpy.data.fonts.load(FONT, check_existing=True)


def text_mesh(text, outline=False):
    cu = bpy.data.curves.new('tmp_scritta', 'FONT')
    cu.body = text
    if font:
        cu.font = font
    cu.size = 1.0
    if outline:
        cu.offset = 0.045  # il bordo: le lettere ingrossate
        cu.extrude = 0.01
    else:
        cu.extrude = 0.02
        cu.bevel_depth = 0.012  # spigoli smussati
        cu.bevel_resolution = 0
    cu.resolution_u = 3
    cu.align_x = 'CENTER'
    cu.align_y = 'CENTER'
    ob = bpy.data.objects.new('tmp_scritta', cu)
    bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bpy.data.objects.remove(ob)
    bpy.data.curves.remove(cu)
    return me


out = bmesh.new()
for name, text in SIGNS.items():
    o = bpy.data.objects[name]
    me = o.data
    mi = me.materials.find('insegna_ruota')
    faces = [p for p in me.polygons if p.material_index == mi]
    if not faces:
        print('niente pannello in', name)
        continue
    big = max(faces, key=lambda p: p.area)
    W = o.matrix_world
    nrm = (W.to_3x3() @ big.normal).normalized()
    vs = [W @ me.vertices[j].co for p in faces for j in p.vertices]
    # assi del pannello: normale, orizzontale (perpendicolare alla normale, in piano), verticale
    hor = Vector((-nrm.y, nrm.x, 0)).normalized()
    up = Vector((0, 0, 1))
    c = sum(vs, Vector()) / len(vs)
    w = max(v.dot(hor) for v in vs) - min(v.dot(hor) for v in vs)
    h = max(v.z for v in vs) - min(v.z for v in vs)
    thick = max(v.dot(nrm) for v in vs) - min(v.dot(nrm) for v in vs)
    ol = text_mesh(text, outline=True)
    tm = text_mesh(text)
    xs = [v.co.x for v in ol.vertices]
    ys = [v.co.y for v in ol.vertices]
    tw, th = max(xs) - min(xs), max(ys) - min(ys)
    s = min(0.88 * w / tw, 0.7 * h / th)
    cx, cy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
    # ogni lettera del suo colore: le isole della scritta, in ordine da sinistra
    bl = bmesh.new()
    bl.from_mesh(tm)
    seen = set()
    for f0 in bl.faces:
        if f0 in seen:
            continue
        isl, st = [], [f0]
        seen.add(f0)
        while st:
            a = st.pop()
            isl.append(a)
            for e in a.edges:
                for g in e.link_faces:
                    if g not in seen:
                        seen.add(g)
                        st.append(g)
        mx = sum(v.co.x for f in isl for v in f.verts) / sum(len(f.verts) for f in isl)
        k = int((mx - min(xs)) / tw * len(text))
        for f in isl:
            f.material_index = 1 + (k % len(RAINBOW))
    bl.to_mesh(tm)
    bl.free()
    for p in ol.polygons:
        p.material_index = 0
    for side in (1, -1):
        ax = hor * side  # dal retro si legge a rovescio: si gira l'asse orizzontale
        nn = nrm * side
        for mesh, lift in ((ol, 0.003), (tm, 0.016)):
            M = Matrix((
                (ax.x * s, up.x * s, nn.x, 0),
                (ax.y * s, up.y * s, nn.y, 0),
                (ax.z * s, up.z * s, nn.z, 0),
                (0, 0, 0, 1),
            ))
            M.translation = c + nn * (thick / 2 + lift)
            tmp = mesh.copy()
            tmp.transform(Matrix.Translation((-cx, -cy, 0)))
            tmp.transform(M)
            out.from_mesh(tmp)
            bpy.data.meshes.remove(tmp)
    bpy.data.meshes.remove(tm)
    bpy.data.meshes.remove(ol)
    print(name, text, 'pannello %.2f x %.2f m' % (w, h))

bmesh.ops.remove_doubles(out, verts=out.verts[:], dist=0.0003)
bmesh.ops.dissolve_degenerate(out, dist=0.0003, edges=out.edges[:])
bmesh.ops.recalc_face_normals(out, faces=out.faces[:])
for f in out.faces:
    f.smooth = False
dme = bpy.data.meshes.get('insegne_attrazioni') or bpy.data.meshes.new('insegne_attrazioni')
dme.materials.clear()
for mm in [m] + RAINBOW:
    dme.materials.append(mm)
out.to_mesh(dme)
out.free()
ob = bpy.data.objects.get('insegne_attrazioni')
if ob is None:
    ob = bpy.data.objects.new('insegne_attrazioni', dme)
    bpy.data.objects['ruota_ingresso'].users_collection[0].objects.link(ob)
ob.data = dme
print('insegne_attrazioni', len(dme.vertices), 'vertici', len(dme.polygons), 'facce')
