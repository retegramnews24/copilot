# Foto a 360° della città dalla sala da poker (docs/poker.md): apre blender/sala-poker.blend, nasconde la sala e
# fotografa solo la città (collezione «Città (fuori dalle vetrate)») dal centro delle vetrate, con la camera
# panoramica equirettangolare di Cycles → public/lobby3d/models/poker-citta.jpg (le vetrate del gioco la mostrano
# secondo la direzione dello sguardo).
#   blender -b blender/sala-poker.blend --python blender/poker_citta_foto.py
import math
import os

import bpy

QUI = os.path.dirname(os.path.abspath(__file__))
USCITA = os.path.join(os.path.dirname(QUI), 'public', 'lobby3d', 'models', 'poker-citta.jpg')
OCCHIO = (0.0, -3.0, 1.6)

sc = bpy.context.scene
for c in bpy.data.collections:
    if c.name != 'Città (fuori dalle vetrate)':
        for o in c.objects:
            o.hide_render = True
for o in sc.collection.objects:
    o.hide_render = True
cd = bpy.data.cameras.new('panorama')
cd.type = 'PANO'
try:
    cd.panorama_type = 'EQUIRECTANGULAR'
except AttributeError:
    sc.cycles.panorama_type = 'EQUIRECTANGULAR'
cd.clip_start, cd.clip_end = 1.0, 6000.0
cam = bpy.data.objects.new('panorama', cd)
sc.collection.objects.link(cam)
cam.location = OCCHIO
# al centro dell'immagine c'è -Y (fuori dalle vetrate), a destra -X. Nel gioco (three, Y in alto) una direzione d
# va nel punto u = 0,5 + atan2(-d.x, d.z) / 2π, v = 0,5 + asin(d.y) / π.
cam.rotation_euler = (math.pi / 2, 0, math.pi)
sc.camera = cam
sc.render.engine = 'CYCLES'
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'OPTIX'
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    sc.cycles.device = 'GPU'
except Exception:
    sc.cycles.device = 'CPU'
sc.cycles.samples = 96
sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = 4096, 2048
sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'Standard'
sc.render.image_settings.file_format = 'JPEG'
sc.render.image_settings.quality = 88
sc.render.filepath = USCITA
bpy.ops.render.render(write_still=True)
print('FOTO', USCITA, os.path.getsize(USCITA))
