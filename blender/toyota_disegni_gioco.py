# Toyota TR010, disegni per il gioco, dai disegni grandi in textures/. Fuori da Blender (python e pillow):
#   python3 toyota_disegni_gioco.py <cartella di uscita>
# Escono toyota-<numero>.webp (4096, computer), toyota-<numero>-piccola.webp (2048, telefono) e toyota-metallo.webp.
import os
import sys

from PIL import Image

QUI, USCITA = os.path.dirname(os.path.abspath(__file__)), sys.argv[1]
Image.MAX_IMAGE_PIXELS = None
for n in ('7', '8'):
    im = Image.open(os.path.join(QUI, 'textures', 'toyota-livrea-%s.png' % n)).convert('RGB')
    for lato, dopo, q in ((4096, '', 84), (2048, '-piccola', 80)):
        f = os.path.join(USCITA, 'toyota-%s%s.webp' % (n, dopo))
        im.resize((lato, lato), Image.BOX).save(f, quality=q, method=6)
        print(os.path.basename(f), round(os.path.getsize(f) / 1024), 'KB')
f = os.path.join(USCITA, 'toyota-metallo.webp')  # dove la vernice e' metallo: il tetto argento
Image.open(os.path.join(QUI, 'textures', 'toyota-metallo.png')).convert('RGB').resize((1024, 1024), Image.BOX).save(f, quality=70, method=6)
print(os.path.basename(f), round(os.path.getsize(f) / 1024), 'KB')
