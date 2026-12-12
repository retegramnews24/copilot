"""Personaggio della Lobby con gli spigoli smussati (docs/finiture-lobby.md, «Personaggi con gli spigoli smussati»).

Apre blender/personaggio.blend senza salvarlo, smussa gli spigoli di tutti i blocchi (pochi millimetri, due passi,
solo dove le facce fanno angolo: le facce piatte restano piatte) ed esporta public/personaggio/models/personaggio.glb.
I blocchi restano blocchi (stile a cubetti): cambia solo come la luce scorre sui bordi.
  blender -b blender/personaggio.blend -P blender/personaggio_smussa.py -- [file.glb] [semplice]
Con «semplice» esporta il personaggio com'è nel file (per controllare che sia quello di prima).
"""

import math
import os
import sys

import bpy

QUI = os.path.dirname(os.path.abspath(__file__))
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
semplice = "semplice" in argv
file = next((a for a in argv if a.endswith(".glb")),
            os.path.join(QUI, "..", "public", "personaggio", "models", "personaggio.glb"))
LARGO = 0.007  # 7 mm: si vede la luce sul bordo, il blocco resta un blocco

radice = bpy.data.objects["personaggio"]
pezzi = [o for o in bpy.data.objects if o.type == "MESH" and o in radice.children_recursive]
if not semplice:
    for o in pezzi:
        m = o.modifiers.new("smusso", "BEVEL")
        m.width = LARGO
        m.segments = 2
        m.limit_method = "ANGLE"
        m.angle_limit = math.radians(30)
        m.harden_normals = True
        m.use_clamp_overlap = True
        m.miter_outer = "MITER_ARC"
        for p in o.data.polygons:
            p.use_smooth = True
bpy.ops.object.select_all(action="DESELECT")
# i capi del guardaroba (personaggio_guardaroba.py) sono nascosti nel file: si esportano tutti, li sceglie il gioco
for o in [radice] + list(radice.children_recursive):
    o.hide_set(False)
    o.hide_viewport = False
    o.hide_render = False
for o in [radice] + list(radice.children_recursive):
    o.select_set(True)
bpy.ops.export_scene.gltf(filepath=file, export_format="GLB", use_selection=True, export_yup=True, export_apply=True,
                          export_animations=False, export_cameras=False, export_lights=False, export_extras=False)
print("GLB", file, os.path.getsize(file))
