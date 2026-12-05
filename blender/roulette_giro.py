# Anteprima di un giro della roulette in Blender: legge blender/textures/giro.json (fatto da
# node scripts/roulette-giro.mjs [seme] [numero], fisica di public/roulette-fisica.js) e mette i fotogrammi chiave su
# pallina e piatto (rotore, con la croce). Si guarda con Play nella linea del tempo (60 fotogrammi al secondo).
import bpy, json, math

D = r'C:\Users\User\Documents\GitHub\copilot\blender\textures\giro.json'
HEAD = (0.0, 0.86)
FELT_Z = 0.76
data = json.load(open(D, encoding='utf-8'))
ball = bpy.data.objects['pallina']
rot = bpy.data.objects['rotore']
for o in (ball, rot):
    o.animation_data_clear()
sc = bpy.context.scene
sc.render.fps = 60
sc.frame_start = 1
sc.frame_end = len(data['frames'])
for i, f in enumerate(data['frames']):
    fr = i + 1
    ball.location = (HEAD[0] + f['r'] * math.cos(f['th']), HEAD[1] + f['r'] * math.sin(f['th']), FELT_Z + f['z'])
    ball.keyframe_insert('location', frame=fr)
    rot.rotation_euler = (0, 0, f['rot'])
    rot.keyframe_insert('rotation_euler', index=2, frame=fr)
for o in (ball, rot):
    for fc in o.animation_data.action.fcurves if hasattr(o.animation_data.action, 'fcurves') else []:
        for k in fc.keyframe_points:
            k.interpolation = 'LINEAR'
sc.frame_set(1)
print('giro caricato: esce', data['numero'], 'fotogrammi', len(data['frames']))
