# foto veloci di controllo (Workbench), con macchina fotografica provvisoria
import bpy, math
from mathutils import Vector

import tempfile
DIR = globals().get('DIR') or tempfile.gettempdir()  # mettere DIR prima di eseguire per scegliere dove vanno le foto


def foto(nome, da, a, scala=None, lente=50, ris=(1400, 800), nascondi=(), mostra=(), matcap=None, cavita=True):
    sc = bpy.context.scene
    cam = bpy.data.cameras.new('tmpcam')
    ob = bpy.data.objects.new('tmpcam', cam)
    sc.collection.objects.link(ob)
    da, a = Vector(da), Vector(a)
    ob.location = da
    d = a - da
    ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler() if abs(d.normalized().z) < 0.999 else (0, 0, math.pi if d.z < 0 else 0)
    cam.clip_end = 200
    if scala:
        cam.type = 'ORTHO'
        cam.ortho_scale = scala
    else:
        cam.lens = lente
    prima = {}
    for n in nascondi:
        c = bpy.data.collections.get(n) or bpy.data.objects.get(n)
        prima[c] = c.hide_render
        c.hide_render = True
    for n in mostra:
        c = bpy.data.collections.get(n) or bpy.data.objects.get(n)
        prima.setdefault(c, c.hide_render)
        c.hide_render = False
    vecchi = (sc.camera, sc.render.engine, sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage, sc.render.filepath)
    sc.camera = ob
    sc.render.engine = 'BLENDER_WORKBENCH'
    sh = sc.display.shading
    sh.light = 'MATCAP' if matcap else 'STUDIO'
    if matcap:
        sh.studio_light = matcap
    sh.color_type = 'SINGLE' if matcap else 'MATERIAL'
    sh.single_color = (0.8, 0.8, 0.8)
    sh.show_cavity = cavita
    sc.render.resolution_x, sc.render.resolution_y = ris
    sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'PNG'
    sc.render.filepath = DIR + '\\' + nome + '.png'
    bpy.ops.render.render(write_still=True)
    sc.camera, sc.render.engine, sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage, sc.render.filepath = vecchi
    for c, v in prima.items():
        c.hide_render = v
    bpy.data.objects.remove(ob)
    bpy.data.cameras.remove(cam)
