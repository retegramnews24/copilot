# Binotto GT, scritte e schermi dell'abitacolo della Ferrari 499P: disegna textures/f499-abitacolo.png (4096 x 4096).
# Si lancia con python e pillow, fuori da Blender: python3 blender/ferrari_499p_scritte.py. I posti nel foglio stanno in ATLANTE, dentro ferrari_499p_build.py.
import ast
import math
import os

from PIL import Image, ImageDraw, ImageFont

QUI = os.path.dirname(os.path.abspath(__file__))
_albero = ast.parse(open(os.path.join(QUI, 'ferrari_499p_build.py'), encoding='utf-8').read())
ATLANTE = next(ast.literal_eval(n.value) for n in _albero.body if isinstance(n, ast.Assign) and getattr(n.targets[0], 'id', '') == 'ATLANTE')
LATO = 4096
FONTI = ('/usr/share/fonts/opentype/inter/Inter-Bold.otf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 'arialbd.ttf')
foglio = Image.new('RGB', (LATO, LATO), (20, 21, 24))
BIANCO, GRIGIO, VERDE, ROSSO, GIALLO, AZZURRO, BLU, ARANCIO, VIOLA = (235, 238, 240), (120, 126, 134), (60, 225, 95), (240, 50, 40), (250, 205, 40), (90, 190, 250), (60, 120, 255), (255, 140, 30), (190, 80, 235)


def fonte(alto):
    for f in FONTI:
        try:
            return ImageFont.truetype(f, max(6, round(alto / .72)))  # alto = altezza delle maiuscole
        except OSError:
            pass
    raise SystemExit('nessun carattere trovato')


class Riquadro:  # disegna nelle quote del riquadro (u verso destra, v verso l'alto)
    def __init__(self, nome, fondo):
        px, py, self.w, self.h, self.u0, self.v0, self.u1, self.v1 = ATLANTE[nome]
        self.dove = (px, LATO - py - self.h)
        self.im = Image.new('RGB', (self.w, self.h), fondo)
        self.d = ImageDraw.Draw(self.im)
        self.kx, self.ky = self.w / (self.u1 - self.u0), self.h / (self.v1 - self.v0)

    def p(self, u, v):
        return ((u - self.u0) * self.kx, (self.v1 - v) * self.ky)

    def scrivi(self, t, u, v, alto, colore=BIANCO, come='mm'):
        self.d.text(self.p(u, v), t, font=fonte(alto * self.ky), fill=colore, anchor=come)

    def linea(self, punti, spesso, colore):
        self.d.line([self.p(*q) for q in punti], fill=colore, width=max(1, round(spesso * self.ky)), joint='curve')

    def cerchio(self, u, v, r, colore=None, filo=None, spesso=0):
        x, y = self.p(u, v)
        a, b = r * self.kx, r * self.ky
        self.d.ellipse((x - a, y - b, x + a, y + b), fill=colore, outline=filo, width=round(spesso * self.ky))

    def cassa(self, u0, v0, u1, v1, colore=None, filo=None, spesso=0, tondo=0):
        x0, y1 = self.p(u0, v0)
        x1, y0 = self.p(u1, v1)
        self.d.rounded_rectangle((x0, y0, x1, y1), radius=tondo * self.ky, fill=colore, outline=filo, width=round(spesso * self.ky))

    def figura(self, punti, colore):
        self.d.polygon([self.p(*q) for q in punti], fill=colore)

    def posa(self):
        foglio.paste(self.im, self.dove)


# --- faccia del volante: nera, con le scritte accanto ai comandi
q = Riquadro('volante', (17, 18, 20))
for k in range(0, q.w + q.h, 14):  # trama appena visibile
    q.d.line((k, 0, k - q.h, q.h), fill=(22, 23, 26), width=5)
q.scrivi('MGU', -.0475, .0625, .0030, VERDE)
q.scrivi('BINOTTO', 0, .0085, .0040)
for v, nomi in ((-1, ('RA', 'FCY', 'FLR', 'WIP', 'NEU')), (1, ('ST', 'PIT', 'OK', 'DRI', 'FUEL'))):
    for t, (u, w) in zip(nomi, ((.067, .054), (.072, .037), (.071, .020), (.069, .003), (.056, -.040))):
        colore = VERDE if t in ('OK',) else AZZURRO if t == 'PIT' else BIANCO
        q.cerchio(v * u, w, .0072, filo=colore, spesso=.0005)
        q.scrivi(t, v * u, w - .0085, .0020, colore)
q.scrivi('TC', -.0685, -.0165, .0020, VERDE)
q.scrivi('BS', .0685, -.0165, .0020, VERDE)
for k in range(12):  # selettore a 12 scatti
    a = math.radians(-165 + 30 * k)
    q.scrivi(str(k + 1), .0172 * math.sin(a), -.026 + .0168 * math.cos(a), .0021)
q.cerchio(0, -.026, .0098, GIALLO)
for i in range(3):  # le tre strisce di Binottoland
    b = -.0052 + .0036 * i
    q.figura([(b - .0008, -.0305), (b + .0014, -.0305), (b + .0038, -.0215), (b + .0016, -.0215)], (17, 18, 20))
for v in (-1, 1):
    for k in range(9):
        a = math.radians(-120 + 30 * k)
        q.linea([(v * .049 + .0082 * math.sin(a), -.018 + .0082 * math.cos(a)), (v * .049 + .0094 * math.sin(a), -.018 + .0094 * math.cos(a))], .0004, GRIGIO)
q.scrivi('ENG', -.0345, -.0125, .0019)
q.scrivi('DIFF', .0345, -.0125, .0019)
q.scrivi('PEDAL', -.039, -.0350, .0019, VERDE)
q.scrivi('MAP', -.010, -.0665, .0019)
q.scrivi('START', .0385, -.0545, .0021, ROSSO)
q.posa()

# --- schermo del volante
q = Riquadro('schermo', (4, 5, 8))
for u0, v0, u1, v1, t in ((-.0455, .0385, -.0165, .0500, 'LAST LAP'), (-.0455, .0275, -.0165, .0375, 'BEST LAP'), (.0165, .0385, .0455, .0500, 'DELTA'), (.0165, .0275, .0455, .0375, 'STINT')):
    q.cassa(u0, v0, u1, v1, (12, 15, 22), (60, 70, 88), .00025, .0008)
    q.scrivi(t, u0 + .0012, v1 - .0018, .0014, GRIGIO, 'lm')
q.scrivi('3:27.418', -.0310, .0425, .0044)
q.scrivi('3:25.963', -.0310, .0312, .0040, VIOLA)
q.scrivi('-0.318', .0310, .0425, .0044, VERDE)
q.scrivi('LAP 11', .0310, .0312, .0040, GIALLO)
q.scrivi('6', 0, .0428, .0112)
q.scrivi('287', -.0025, .0312, .0042, AZZURRO)
q.scrivi('km/h', .0080, .0300, .0014, GRIGIO)
for k, (t, n, c) in enumerate((('TC', '4', AZZURRO), ('BBAL', '54.5', ARANCIO), ('MAP', '2', GIALLO), ('SOC', '71%', VERDE), ('ENERGY', '38.2', BIANCO), ('OIL', '112', BIANCO), ('H2O', '94', BIANCO))):
    u = -.0400 + .01295 * k
    q.cassa(u - .0058, .0170, u + .0058, .0262, (12, 15, 22), c, .0003, .0007)
    q.scrivi(t, u, .0245, .0013, c)
    q.scrivi(n, u, .0202, .0029)
q.posa()

# --- tastiera: un simbolo acceso per tasto
q = Riquadro('tasti', (3, 4, 6))
COLORI = (VERDE, VERDE, VERDE, BLU, BLU, BLU, BLU, BLU, BLU, None, BLU, BLU, GIALLO, None, None, GIALLO)
for k, c in enumerate(COLORI):
    u, v = k % 4 + .5, 3 - k // 4 + .5
    q.cassa(u - .40, v - .40, u + .40, v + .40, (10, 11, 14), c and tuple(round(a * .55) for a in c) or (34, 36, 40), .025, .14)
    L = lambda *p, s=.05, c=c, u=u, v=v: q.linea([(u + a, v + b) for a, b in p], s, c)
    if k == 0:  # ventola
        for g in range(4):
            a = g * math.pi / 2 + .4
            x, y = u + .15 * math.cos(a), v + .15 * math.sin(a)
            q.cerchio(x, y, .105, c)
        q.cerchio(u, v, .05, (10, 11, 14))
    elif k in (1, 12):  # fari; in basso la luce della targa
        q.figura([(u - .02 + .19 * math.cos(a / 12 * math.pi - math.pi / 2), v + .19 * math.sin(a / 12 * math.pi - math.pi / 2)) for a in range(13)], c)
        for b in (-.13, -.045, .045, .13):
            L((-.09, b), (-.27, b - (.05 if k == 1 else 0)), s=.04)
    elif k == 2:  # lampeggio
        q.figura([(u + .06, v + .26), (u - .17, v - .03), (u - .01, v - .03), (u - .06, v - .26), (u + .17, v + .05), (u + .01, v + .05)], c)
    elif k == 8:  # ripristina
        for g in (0, math.pi):
            L(*[(.17 * math.cos(g + .3 + t * .24), .17 * math.sin(g + .3 + t * .24)) for t in range(10)], s=.055)
            a = g + .3 + 2.3
            x, y = u + .17 * math.cos(a), v + .17 * math.sin(a)
            q.figura([(x + .09 * math.cos(a), y + .09 * math.sin(a)), (x - .09 * math.cos(a), y - .09 * math.sin(a)), (x - .12 * math.sin(a), y + .12 * math.cos(a))], c)
    elif k == 10:  # tergicristallo
        L((-.24, .02), (-.14, .17), (0, .21), (.14, .17), (.24, .02), (.11, -.15), (-.11, -.15), (-.24, .02), s=.04)
        L((0, -.15), (.09, .13), s=.045)
    elif k == 15:  # clacson
        q.figura([(u - .22, v - .06), (u - .10, v - .06), (u + .06, v - .19), (u + .06, v + .19), (u - .10, v + .06), (u - .22, v + .06)], c)
        for b in (-.1, 0, .1):
            L((.12, b * .7), (.23, b * 1.5), s=.04)
    elif c:
        t = {3: 'RADIO', 4: 'STOP', 5: 'IGN', 6: 'PIT', 7: 'R', 11: 'FCY'}[k]
        q.scrivi(t, u, v, {5: .15, 4: .19, 1: .30, 3: .21}[len(t)], c)
q.posa()

# --- schermo dei tempi, Racelogic
q = Riquadro('racelogic', (5, 7, 10))
q.cassa(.07, .7135, .93, .728, (18, 40, 78))
q.scrivi('RACELOGIC', .105, .7206, .0066, come='lm')
q.scrivi('GPS', .755, .7206, .0040, VERDE)
q.scrivi('REC', .855, .7206, .0040, ROSSO)
q.scrivi('LAP TIME', .105, .7070, .0032, GRIGIO, 'lm')
q.scrivi('1:52.47', .365, .6935, .0140)
q.scrivi('DELTA', .775, .7070, .0032, GRIGIO)
q.cassa(.66, .6845, .895, .7030, (14, 92, 40), tondo=.0015)
q.scrivi('-0.32', .7775, .6937, .0095)
q.cassa(.105, .6765, .895, .6800, (30, 34, 42), tondo=.0015)
q.cassa(.34, .6765, .50, .6800, VERDE)
q.linea([(.50, .6750), (.50, .6815)], .0008, BIANCO)
for u, t, n, c in ((.105, 'LAST', '3:27.41', BIANCO), (.375, 'BEST', '3:25.96', VIOLA), (.645, 'SPEED', '287 km/h', AZZURRO)):
    q.cassa(u, .6525, u + .25, .6725, (13, 17, 24), (52, 60, 74), .0004, .0015)
    q.scrivi(t, u + .125, .6688, .0030, GRIGIO)
    q.scrivi(n, u + .125, .6595, .0050 if t == 'SPEED' else .0068, c)
for k in range(4):
    t, c = (('SECTOR 1', VERDE), ('SECTOR 2', VIOLA), ('SECTOR 3', GIALLO), ('LAP 11', BIANCO))[k]
    q.cassa(.105 + .2025 * k, .6365, .105 + .2025 * k + .1825, .6480, (13, 17, 24), c, .0005, .0012)
    q.scrivi(t, .105 + .2025 * k + .09125, .6422, .0036, c)
q.posa()

# --- plancia degli interruttori: fibra scura con le etichette
q = Riquadro('plancia', (17, 18, 20))
for k in range(0, q.w + q.h, 14):
    q.d.line((k, 0, k - q.h, q.h), fill=(23, 24, 27), width=5)
q.cassa(.152, .431, .394, .600, filo=(52, 56, 62), spesso=.0006, tondo=.004)
for x, z, t, c in ((.172, .5595, 'PUMP', VERDE), (.330, .5665, 'MASTER', ROSSO), (.366, .5605, 'P1', BIANCO), (.386, .5605, 'P2', BIANCO), (.245, .5650, 'WIPER', BIANCO), (.345, .4965, 'BRAKE BAL', AZZURRO)):
    q.scrivi(t, x, z, .0038, c)
q.scrivi('OFF', .330, .5140, .0032, ROSSO)
for x, t in ((.205, 'LIGHTS'), (.235, 'RAIN'), (.262, 'DASH'), (.292, 'FAN')):
    q.scrivi(t, x, .4585, .0032)
    q.scrivi('ON', x, .4925, .0028, VERDE)
q.cassa(.200, .4490, .297, .4515, (52, 56, 62))
for x, z, r in ((.245, .538, .0195), (.345, .474, .0170)):
    for k in range(7):
        a = math.radians(-120 + 40 * k)
        q.linea([(x + r * .84 * math.sin(a), z + r * .84 * math.cos(a)), (x + r * math.sin(a), z + r * math.cos(a))], .0008, BIANCO)
q.cassa(.212, .5795, .262, .5935, (5, 7, 10), (52, 56, 62), .0005, .0012)
q.scrivi('12.8 V', .237, .5865, .0065, VERDE)
q.posa()
foglio.save(os.path.join(QUI, 'textures', 'f499-abitacolo.png'), optimize=True)
print('fatto', os.path.getsize(os.path.join(QUI, 'textures', 'f499-abitacolo.png')) // 1000, 'KB')
