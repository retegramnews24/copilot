"""Ricostruisce models/poker.glb (il tavolo da poker con le poltroncine) dagli script, senza aprire né salvare
blender/poker.blend (docs/poker.md, «Tappeto, poltroncine e materiali»):
  blender -b --factory-startup -P blender/poker_ricostruisci.py -- [file.glb] [semplice]
Pezzi tondi lisci (poker_build.LISCIO) e materiali veri (sala_poker_materiali.applica_tavolo); con «semplice» il
tavolo di prima. Le immagini del panno e della trapunta sono quelle già in blender/textures.
"""

import os
import sys

import bpy

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
semplice = "semplice" in argv
file = next((a for a in argv if a.endswith(".glb")), os.path.join(QUI, "..", "public", "lobby3d", "models", "poker.glb"))
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o, do_unlink=True)

import poker_build as pb  # noqa: E402

pb.LISCIO = not semplice
print("CONTROLLO", pb.costruisci())
if not semplice:
    import sala_poker_materiali  # noqa: E402

    sala_poker_materiali.applica_tavolo(list(pb.collezione().all_objects))
for o in bpy.context.scene.objects:
    o.select_set(False)
for o in pb.collezione().all_objects:
    o.select_set(True)
bpy.ops.export_scene.gltf(filepath=file, export_format="GLB", use_selection=True, export_yup=True, export_apply=True,
                          export_tangents=True, export_image_format="JPEG", export_jpeg_quality=88)
print("GLB", file, os.path.getsize(file))
