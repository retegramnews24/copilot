# Binotto GT: dai disegni grandi delle livree (textures/gt-livrea-NOME.png, li fa gt_livree.py) ai file per il gioco:
#   <uscita>/NOME.webp (4096, computer), NOME-piccola.webp (2048, telefono) e NOME-foto.webp (400 x 225, menu, senza fondo).
#   blender -b blender/gt-nuova.blend --python-exit-code 1 --python blender/gt_livree_gioco.py -- public/binotto-gt/livree [nomi]
# Senza nomi: tutte. La seconda auto di ogni livrea si chiama NOME-NUMERO (menta-47: NUMERI in gt_livree.py): il suo disegno grande
# nasce qui da quello della prima, cambiando solo i numeri, e non resta. Una livrea nuova va aggiunta anche in public/binotto-gt/livree.js. gt-nuova.blend non cambia.
import os
import sys
import tempfile

import bpy
import numpy as np
from mathutils import Vector

USCITA, *NOMI = sys.argv[sys.argv.index('--') + 1:]
USCITA = os.path.abspath(USCITA)
os.makedirs(USCITA, exist_ok=True)
QUI = os.path.dirname(os.path.abspath(bpy.data.filepath))
L = {'__name__': 'livree'}
exec(compile(open(os.path.join(QUI, 'gt_livree.py'), encoding='utf-8').read(), 'gt_livree', 'exec'), L)
S = bpy.context.scene
DISEGNI = L['CARTELLA']


def leggera(nome, lato, dopo, qualita):
    im = bpy.data.images.load(os.path.join(L['CARTELLA'], 'gt-livrea-%s.png' % nome), check_existing=False)
    w, h = im.size
    k = w // lato
    A = np.empty(w * h * 4, np.float32)
    im.pixels.foreach_get(A)
    bpy.data.images.remove(im)
    A = A.reshape(h // k, k, w // k, k, 4).mean((1, 3))
    im = bpy.data.images.new(nome + dopo, w // k, h // k)
    im.pixels.foreach_set(A.ravel())
    im.file_format = 'WEBP'
    im.filepath_raw = os.path.join(USCITA, nome + dopo + '.webp')
    im.save(quality=qualita)
    bpy.data.images.remove(im)


def studio():
    S.render.engine = 'CYCLES'
    S.cycles.samples, S.cycles.max_bounces, S.cycles.use_denoising = 24, 6, True
    S.world = bpy.data.worlds.new('studio')
    S.world.use_nodes = True
    cielo = next(n for n in S.world.node_tree.nodes if n.type == 'BACKGROUND')
    cielo.inputs[0].default_value, cielo.inputs[1].default_value = (.9, .93, 1, 1), .55
    for dove, forza in (((3, -5, 6), 500), ((-5, -2, 5), 300), ((0, 6, 5), 350)):
        l = bpy.data.lights.new('luce', 'AREA')
        l.energy, l.size = forza, 5
        o = bpy.data.objects.new('luce', l)
        S.collection.objects.link(o)
        o.location = dove
        o.rotation_euler = (Vector((0, 0, .5)) - Vector(dove)).to_track_quat('-Z', 'Y').to_euler()
    c = bpy.data.objects.new('foto', bpy.data.cameras.new('foto'))
    S.collection.objects.link(c)
    c.location, c.data.lens = (4.9, -6.6, 2.1), 58
    c.rotation_euler = (Vector((0, -.02, .60)) - c.location).to_track_quat('-Z', 'Y').to_euler()
    S.camera = c
    S.view_settings.view_transform = 'Standard'
    S.render.film_transparent = True
    S.render.resolution_x, S.render.resolution_y, S.render.resolution_percentage = 400, 225, 100
    S.render.image_settings.file_format, S.render.image_settings.color_mode, S.render.image_settings.quality = 'WEBP', 'RGBA', 82


studio()
for n in NOMI or [k for c, (_, due) in L['NUMERI'].items() for k in (c, c + '-' + due)]:
    L['CARTELLA'] = DISEGNI
    base, _, numero = n.partition('-')
    if numero:
        D = L['colora_numero'](base, L['NUMERI'][base][0], numero)
        L['CARTELLA'] = tempfile.mkdtemp()
        L['scrivi_png'](os.path.join(L['CARTELLA'], 'gt-livrea-%s.png' % n), D)
        L['LIVREE'][n] = L['LIVREE'][base]
    if n != 'menta':  # il disegno della menta sta in models/ (gt_nuova_esporta.py)
        leggera(n, 4096, '', 82)
        leggera(n, 2048, '-piccola', 80)
    L['metti_livrea'](n)
    S.render.filepath = os.path.join(USCITA, n + '-foto.webp')
    bpy.ops.render.render(write_still=True)
    print('ESITO', n, [round(os.path.getsize(os.path.join(USCITA, f)) / 1024) for f in sorted(os.listdir(USCITA)) if f in (n + '.webp', n + '-piccola.webp', n + '-foto.webp')], flush=True)
