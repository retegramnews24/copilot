# Genesis GMR-001, disegni per il gioco, dai disegni grandi in textures/. Fuori da Blender (python e pillow):
#   python3 genesis_disegni_gioco.py <cartella di uscita>
# Escono genesis-<numero>.webp (4096, computer) e genesis-<numero>-piccola.webp (2048, telefono).
import os
import sys

from PIL import Image

QUI, USCITA = os.path.dirname(os.path.abspath(__file__)), sys.argv[1]
Image.MAX_IMAGE_PIXELS = None
FUGHE = Image.open(os.path.join(QUI, 'textures', 'genesis-fughe.png')).convert('L').point(lambda v: v * .85)  # linee fra i pannelli, fatte da genesis_esporta.py
for n in ('17', '19'):
    im = Image.open(os.path.join(QUI, 'textures', 'genesis-livrea-%s.png' % n)).convert('RGB')
    im.paste((10, 10, 11), (0, 0), FUGHE)
    for lato, dopo, q in ((4096, '', 84), (2048, '-piccola', 80)):
        f = os.path.join(USCITA, 'genesis-%s%s.webp' % (n, dopo))
        im.resize((lato, lato), Image.BOX).save(f, quality=q, method=6)
        print(os.path.basename(f), round(os.path.getsize(f) / 1024), 'KB')
