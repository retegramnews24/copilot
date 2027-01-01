# Aston Martin Valkyrie, disegni per il gioco, dai disegni grandi in textures/. Fuori da Blender (python e pillow):
#   python3 valkyrie_disegni_gioco.py <cartella di uscita>
# Escono valkyrie-<numero>.webp (4096, computer) e valkyrie-<numero>-piccola.webp (2048, telefono).
import os
import sys

from PIL import Image

QUI, USCITA = os.path.dirname(os.path.abspath(__file__)), sys.argv[1]
Image.MAX_IMAGE_PIXELS = None
for n in ('007', '009'):
    im = Image.open(os.path.join(QUI, 'textures', 'valkyrie-livrea-%s.png' % n)).convert('RGB')
    for lato, dopo, q in ((4096, '', 84), (2048, '-piccola', 80)):
        f = os.path.join(USCITA, 'valkyrie-%s%s.webp' % (n, dopo))
        im.resize((lato, lato), Image.BOX).save(f, quality=q, method=6)
        print(os.path.basename(f), round(os.path.getsize(f) / 1024), 'KB')
