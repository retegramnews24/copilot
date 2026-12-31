# Binotto GT, disegni della Ferrari 499P per il gioco, dai disegni grandi in textures/. Fuori da Blender (python e pillow):
#   python3 blender/ferrari_499p_disegni_gioco.py
# Escono public/binotto-gt/livree/f499-<numero>.webp (4096, computer), f499-<numero>-piccola.webp (2048, telefono) e models/f499-abitacolo.webp.
import os

from PIL import Image

QUI = os.path.dirname(os.path.abspath(__file__))
GIOCO = os.path.join(QUI, '..', 'public', 'binotto-gt')
Image.MAX_IMAGE_PIXELS = None
ROSSO, GIALLO_83, ROSSO_83 = (203, 8, 4), (241, 190, 11), (163, 6, 10)  # come nelle livree (ferrari_499p_livree.py)
CARBONIO = (20, 21, 23)
# colori pieni in fondo al foglio, dove li cercano la lama sotto l'ala e gli specchietti (LAMA e SPECCHI in ferrari_499p_esporta.py)
MACCHIE = {'51': (ROSSO, CARBONIO), '50': (ROSSO, CARBONIO), '83': (GIALLO_83, ROSSO_83)}
peso = lambda f: round(os.path.getsize(f) / 1024)
for n, (lama, specchi) in MACCHIE.items():
    im = Image.open(os.path.join(QUI, 'textures', 'f499-livrea-%s.png' % n)).convert('RGB')
    for x, c in ((200, lama), (600, specchi)):  # alti 256 punti, dal fondo
        im.paste(c, (x, 8192 - 8106, x + 256, 8192 - 7850))
    for lato, dopo, q in ((4096, '', 84), (2048, '-piccola', 80)):
        f = os.path.join(GIOCO, 'livree', 'f499-%s%s.webp' % (n, dopo))
        im.resize((lato, lato), Image.BOX).save(f, quality=q, method=6)
        print(os.path.basename(f), peso(f), 'KB')
f = os.path.join(GIOCO, 'models', 'f499-abitacolo.webp')
Image.open(os.path.join(QUI, 'textures', 'f499-abitacolo.png')).convert('RGB').resize((2048, 2048), Image.LANCZOS).save(f, quality=82, method=6)
print(os.path.basename(f), peso(f), 'KB')
