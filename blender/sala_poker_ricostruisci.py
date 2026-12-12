"""Ricostruisce models/sala-poker.glb dagli script, senza aprire né salvare blender/sala-poker.blend (docs/poker.md,
«Pezzi tondi più lisci» e «Materiali veri»):
  blender -b --factory-startup -P blender/sala_poker_ricostruisci.py -- [file.glb] [semplice]
Pezzi tondi lisci (poker_build.LISCIO) e materiali veri (sala_poker_materiali.py); con «semplice» la sala di prima
(identica pezzo per pezzo a quella del 12 dicembre mattina). Dopo, il calcolo delle luci: blender/sala_poker_luci.py.
"""

import os
import sys

import bpy

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
semplice = "semplice" in argv
file = next((a for a in argv if a.endswith(".glb")), os.path.join(QUI, "..", "public", "lobby3d", "models",
                                                                  "sala-poker.glb"))
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)

import poker_build as pb  # noqa: E402

pb.LISCIO = not semplice
import sala_poker_arredi  # noqa: E402
import sala_poker_bar  # noqa: E402
import sala_poker_build as sp  # noqa: E402

sp.costruisci()
sala_poker_bar.costruisci()
sala_poker_arredi.costruisci()
# i vetri delle vetrate: «sp_vetro_scuro» (costruendo tutto in un colpo mat_bar gli mette quello dei bicchieri)
bpy.data.objects["vetri"].data.materials[0] = bpy.data.materials["sp_vetro_scuro"]
if not semplice:
    import sala_poker_materiali  # noqa: E402

    sala_poker_materiali.applica(list(sp.collezione().all_objects))
for o in bpy.context.scene.objects:
    o.select_set(False)
for o in sp.collezione().all_objects:
    o.select_set(True)
bpy.ops.export_scene.gltf(filepath=file, export_format="GLB", use_selection=True, export_yup=True, export_apply=True,
                          export_image_format="JPEG", export_jpeg_quality=88)
print("GLB", file, os.path.getsize(file))
