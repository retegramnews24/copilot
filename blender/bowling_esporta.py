# Esporta la sala bowling per la Lobby 3D senza toccare il Blender aperto: un Blender a parte, in sottofondo.
#   "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b blender\sala-biliardo-bowling.blend
#       -P blender\bowling_esporta.py
# Rifà la sala con blender/bowling_build.py e scrive public/lobby3d/models/bowling.glb (esporta()). Il file .blend non
# viene salvato. In sottofondo la luce cotta e il bagliore non si fanno (servono solo a guardare la sala in Blender).
# Poi, se il file supera i 500 KB: node scripts/comprimi-modelli.mjs public/lobby3d/models/bowling.glb
import os

import bpy

qui = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(qui, "bowling_build.py"), encoding="utf-8").read())
esporta()  # noqa: F821 (viene da bowling_build.py)
