# Binotto GT: Paul Ricard, Le Castellet (docs/binotto-gt.md, «Paul Ricard»). Scrive public/binotto-gt/paulricard.js e il
# disegno per terra public/binotto-gt/models/paulricard-fuori.png, misurati sui dati pubblici francesi (© IGN, Licence Ouverte 2.0,
# data.geopf.fr):
#   - foto aeree BD ORTHO a 20 cm, voli del 27 giugno e 13 luglio 2023;
#   - terreno dal rilievo laser LiDAR HD, un punto ogni 50 cm.
# Il giro è quello del GT World Challenge Europe: 5.771 m, il Mistral tutto dritto, senza la chicane della Formula 1.
# Le funzioni sono quelle di scripts/austin.py; qui c'è solo quello che cambia. Serve Python 3 con numpy, scipy, pyproj e pillow,
# e node. Uso, dalla cartella del repo:
#   python scripts/paulricard.py scarica <cartella>   (circa 90 MB)
#   python scripts/paulricard.py linea <cartella>     linea, larghezza e quote
#   python scripts/paulricard.py lati <cartella>      cordoli, muri, vie di fuga e disegno per terra: dopo ogni `linea`
#   python scripts/paulricard.py strisce <cartella>   la foto raddrizzata lungo il giro del gioco, per leggere a occhio cordoli e muri
#   poi: npm run stamp
# Coordinate: metri verso est e verso nord dall'angolo in basso a sinistra del riquadro (Lambert 93, EPSG:2154).
import json, os, sys
from concurrent.futures import ThreadPoolExecutor
from urllib.request import urlopen
import numpy as np
import austin as A

A.NOME, A.GIRO, A.TITOLO, A.CAPITOLO = 'paulricard', 5771, 'Paul Ricard, Le Castellet', 'Paul Ricard'
A.JS = os.path.join(A.RADICE, 'public/binotto-gt/paulricard.js'); A.PNG = os.path.join(A.RADICE, 'public/binotto-gt/models/paulricard-fuori.png')
A.FONTI = '''Misurato sulle foto aeree BD ORTHO a 20 cm del 2023 e sul rilievo laser LiDAR HD
// (© IGN, Licence Ouverte 2.0), dati elaborati.'''
A.X0, A.X1, A.Y0, A.Y1 = 925500, 928300, 6242500, 6244100
A.PIEDE, A.PUNTO, A.PUNTO_QUOTE = 1, 0.2, 0.5
A.GEOJSON = 'https://raw.githubusercontent.com/bacinger/f1-circuits/master/circuits/fr-1969.geojson'  # solo per cominciare
A.PARTENZA = 0  # (il seme parte già dalla riga)
# il traguardo delle GT: la riga bianca che attraversa la pista 111 m prima della linea di partenza (briefing ufficiale del GT World
# Challenge Europe 2024), letta sulla foto poco prima del portale di ferro (metri dall'angolo del riquadro). Quello delle Formula 1
# è un'altra riga, 176 m più avanti
RIGA = (1416.4, 623.6)
# imbocchi delle altre varianti, corsia dei box e ombre degli alberi: [lato (1 sinistra), da, a (metri dal traguardo)], si tira dritto
A.SALTA = [(1, 4904, 4972), (1, 4631, 4673), (1, 3781, 3889), (1, 3319, 3524), (1, 3074, 3259), (-1, 2607, 2657), (-1, 2524, 2594), (-1, 2154, 2204), (-1, 1037, 1081), (-1, 891, 941), (-1, 499, 569), (-1, 401, 494)]
# inizio e fine dei cordoli rossi e bianchi, letti a occhio sulla foto raddrizzata (un paio di metri d'errore): 1 sinistra, -1 destra,
# nei metri del gioco dal traguardo. Mancano quelli che girano via con le altre varianti
A.CORDOLI = {
    1: [[427, 519], [590, 687], [776, 832], [862, 933], [988, 1140], [1254, 1296], [1347, 1515], [1530, 1608], [1860, 1922], [2117, 2250], [2374, 2426], [2596, 2732], [2799, 2840], [2893, 2904], [2938, 2958], [2986, 3028], [3221, 3262], [3699, 3794], [3888, 4169], [4504, 4579], [4635, 4644], [4673, 4832], [5185, 5437], [5469, 5536]],
    -1: [[267, 304], [485, 507], [556, 630], [650, 674], [702, 761], [837, 851], [927, 943], [1024, 1044], [1074, 1090], [1271, 1343], [1488, 1540], [1603, 1850], [1914, 2027], [2150, 2166], [2197, 2211], [2414, 2428], [2534, 2549], [2580, 2596], [2649, 2670], [2821, 2850], [2874, 2949], [2977, 2990], [3790, 3963], [4025, 4041], [4181, 4290], [4416, 4481], [4825, 5156], [5370, 5478]]
}
# muri, guardrail e gomme, letti a occhio (un metro d'errore): metro dal traguardo, distanza dal bordo della strada. Il rilievo
# laser vede solo tribune, reti ed edifici. Dentro gli imbocchi delle altre varianti non c'è muro: 60. Ai box è la facciata
A.MURO = {
    1: [0, 5.9, 176, 4.6, 302, 4, 304, 7, 376, 5.5, 426, 4.3, 476, 3.4, 516, 4.5, 548, 5.7, 551, 16, 559, 21, 576, 23, 609, 25, 643, 28, 659, 27, 673, 18, 696, 18, 743, 17, 763, 21, 793, 28, 817, 32, 859, 37.7, 893, 44, 956, 51, 1017, 51, 1050, 46, 1067, 44.7, 1101, 36, 1134, 26.7, 1176, 16.7, 1211, 11.7, 1217, 13, 1251, 10, 1284, 9.3, 1306, 11, 1317, 20, 1326, 36, 1331, 58, 1334, 60, 1478, 60, 1492, 45, 1508, 25, 1517, 22, 1525, 29, 1529, 45, 1532, 52, 1539, 43.7, 1575, 33, 1619, 22, 1639, 16, 1672, 16, 1702, 20, 1745, 27, 1749, 31, 1792, 26.7, 1852, 31, 1909, 34.7, 1939, 27, 1992, 22, 2025, 16, 2100, 12, 2155, 10.7, 2157, 14.3, 2247, 12.3, 2333, 11.7, 2597, 12.7, 2598, 16, 2650, 19, 2700, 23, 2741, 24, 2795, 23.7, 2841, 27, 2875, 31, 2888, 33, 2908, 39, 2928, 49, 2945, 58, 2948, 60, 3101, 60, 3108, 58, 3141, 41, 3168, 31, 3208, 17.7, 3235, 9.3, 3255, 5.3, 3281, 5, 3325, 4.3, 3326, 6.5, 3383, 4.5, 3583, 4.7, 3612, 5.3, 3629, 8, 3646, 14, 3809, 17, 3829, 25, 3856, 40, 3883, 57, 3888, 60, 4191, 60, 4211, 53, 4237, 52.7, 4270, 57, 4291, 60, 4341, 60, 4377, 48, 4391, 47, 4424, 46, 4451, 35.7, 4484, 30, 4534, 31, 4631, 33, 4641, 43, 4643, 60, 4911, 60, 4959, 46, 4999, 36.7, 5039, 32, 5072, 31, 5125, 36, 5152, 43, 5177, 59, 5179, 60, 5410, 59, 5427, 45, 5440, 37.7, 5453, 37.7, 5493, 40, 5523, 33.7, 5553, 18.7, 5573, 8.7, 5583, 6.3, 5736, 6, 5771, 5.9],
    -1: [0, 25.0, 105, 16, 176, 17, 263, 17, 274, 26, 281, 20, 299, 11, 326, 7, 341, 6, 476, 6.5, 480, 11, 484, 25, 488, 45, 491, 60, 571, 60, 576, 53, 619, 14, 622, 16, 625, 60, 1071, 59, 1084, 43, 1097, 32, 1111, 23, 1142, 12.5, 1176, 12, 1217, 14, 1247, 20, 1284, 28, 1291, 34, 1317, 37, 1337, 34, 1357, 28, 1384, 21, 1411, 23, 1437, 37, 1459, 43, 1482, 44, 1485, 60, 1576, 60, 1581, 28, 1585, 17, 1603, 13, 1642, 17, 1692, 19, 1758, 19, 1858, 18, 1885, 20, 1892, 27, 1905, 32, 1922, 36.7, 1975, 32, 2058, 20.7, 2100, 17, 2126, 20, 2132, 60, 2213, 60, 2233, 33, 2247, 16, 2256, 9, 2267, 4.5, 2407, 4.3, 2412, 16, 2415, 60, 2473, 56, 2500, 39, 2543, 19, 2568, 17, 2572, 60, 2641, 60, 2663, 33, 2700, 9, 2723, 5, 2741, 5, 2821, 6.7, 2841, 18, 2858, 32, 2875, 48, 2881, 60, 2988, 60, 2991, 43, 2995, 32, 3008, 17, 3018, 10, 3041, 6, 3075, 5, 3225, 4.5, 3613, 4, 3736, 4.8, 3782, 8, 3817, 11, 3819, 14, 3902, 17, 3949, 15, 3977, 12.5, 3979, 17, 4024, 20, 4031, 23, 4034, 60, 4079, 60, 4084, 39, 4094, 26, 4111, 19.5, 4184, 23, 4217, 25, 4291, 23, 4371, 26, 4407, 31, 4431, 35, 4481, 34, 4497, 28, 4511, 25, 4647, 25, 4656, 33, 4658, 60, 4695, 60, 4699, 40, 4702, 27, 4736, 28, 4755, 32, 4775, 43, 4792, 58, 4807, 58, 4832, 48, 4879, 40, 4915, 32, 4949, 20, 4982, 10, 5015, 5.7, 5082, 6, 5132, 10, 5165, 11.7, 5199, 12.3, 5219, 14, 5239, 23, 5265, 43, 5280, 50, 5350, 50, 5360, 60, 5533, 60, 5537, 26, 5547, 12, 5560, 5.7, 5567, 3.5, 5616, 3.5, 5619, 8, 5626, 22, 5636, 37, 5666, 36, 5747, 27, 5771, 25.0]
}
# dove il muro cambia di colpo si passa dall'uno all'altro con un tratto obliquo (1 m ogni metro), sempre dalla parte della pista:
# contro uno scalino si sbatterebbe di muso
for _l, _m in A.MURO.items():
    _s = np.arange(0, 5772.0); _d = np.interp(_s, _m[::2], _m[1::2]); _k = np.arange(-80, 81)
    _d = np.min([np.roll(_d, k) + abs(k) for k in _k], axis=0)
    A.MURO[_l] = [v for q in zip(_s.tolist(), _d.round(2).tolist()) for v in q]
# la ghiaia: contorni a occhio, dove sulla foto ingrandita si vedono i segni del rastrello. L'area bianca prima della curva 1 è
# liscia, con le sgommate sopra: cemento
A.GHIAIA_TUTTA = True
A.GHIAIA = {
    1: [[(4636, 32), (4652, 5), (4665, 12.7), (4685, 32.7), (4692, 52.7), (4695, 61), (4642, 61)],
         [(4700, 4), (4732, 26), (4749, 46.7), (4829, 48.7), (4839, 42.7), (4862, 22.7), (4899, 6), (4905, 3.5), (4832, 3.5)],
         [(4847, 61), (4879, 34.3), (4925, 12), (4965, 3.5), (5380, 3), (5382, 5), (5413, 25), (5429, 38.7), (5410, 61), (5177, 61), (5152, 44), (5125, 37), (5072, 32), (5039, 33), (4999, 38), (4959, 47), (4912, 61)]],
    -1: [[(1142, 3.5), (1281, 2.3), (1294, 6.5), (1311, 9.5), (1327, 7.3), (1339, 2.3), (1371, 2.3), (1384, 10), (1393, 21.5), (1357, 28.5), (1337, 34.5), (1317, 37.5), (1291, 34.5), (1284, 28.5), (1247, 20.5), (1217, 14.5), (1176, 12.5), (1142, 13)],
         [(1909, 13.3), (1915, 10), (2045, 10), (2045, 21.5), (1975, 32.5), (1922, 37)],
         [(2650, 4.3), (2716, 4), (2700, 9.5), (2663, 33.5), (2647, 53), (2628, 61), (2645, 19)]]
}
# colori della foto → colore nel gioco. Le strisce sono la via di fuga famosa di Paul Ricard: asfalto ruvido dipinto, più ruvido
# dove è rosso; nel gioco ci si guida come sull'asfalto
A.TINTE = {
    'asfalto': ([[143, 142, 143], [122, 121, 128], [160, 159, 158]], '#8d8d90', 1),
    'sabbia': ([[255, 0, 255]], '#c4baa8', 2),  # solo dentro i contorni di A.GHIAIA
    'scuro': ([[79, 82, 88], [95, 97, 103], [60, 62, 70], [104, 116, 132], [122, 138, 152], [146, 114, 118]], '#5a5d66', 1),
    'azzurro': ([[163, 196, 214], [144, 170, 188], [150, 178, 196]], '#6fa9d2', 1),
    'rosso': ([[214, 160, 161], [205, 120, 125], [190, 134, 138]], '#cf6470', 1),
    'bianco': ([[232, 229, 225], [240, 238, 232]], '#e8e3d8', 1),
    'cemento': ([[192, 189, 185], [178, 174, 168], [205, 202, 196]], '#b9b6ae', 1),
    'erba': ([[97, 100, 80], [122, 118, 95], [148, 139, 118], [80, 88, 66], [174, 160, 138]], '#5f8f45', 0),
    'ombra': ([[40, 43, 58], [50, 54, 68]], '#5a5d66', 0)
}
A.BOX, A.FORZA, A.VERDE_FUORI = (60, 88, -1), [], True
WMS = 'https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=&CRS=EPSG:2154'


def scarica(_):
    lavori = [(A.GEOJSON, 'giro.geojson')]
    for d in ('foto', 'dem'): os.makedirs(d, exist_ok=True)
    for x in range(A.X0, A.X1, 400):
        for y in range(A.Y0, A.Y1, 400):
            r = f'&BBOX={x},{y},{x + 400},{y + 400}&'
            lavori.append((f'{WMS}&LAYERS=HR.ORTHOIMAGERY.ORTHOPHOTOS{r}WIDTH=2000&HEIGHT=2000&FORMAT=image/jpeg', f'foto/{x}_{y}.jpg'))
            lavori.append((f'{WMS}&LAYERS=IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93{r}WIDTH=800&HEIGHT=800&FORMAT=image/x-bil;bits=32', f'dem/{x}_{y}.bil'))
    def uno(a):
        if not os.path.exists(a[1]): b = urlopen(a[0], timeout=90).read(); open(a[1], 'wb').write(b)
    with ThreadPoolExecutor(8) as ex: list(ex.map(uno, lavori))


def mosaico(nome):
    if os.path.exists(nome + '.npy'): return np.load(nome + '.npy', mmap_mode='r')
    from PIL import Image
    p = A.PUNTO if nome == 'foto' else A.PUNTO_QUOTE; k = round(400 / p); forma = (round((A.Y1 - A.Y0) / p), round((A.X1 - A.X0) / p))
    M = np.zeros((3 if nome == 'foto' else 1, *forma), 'u1' if nome == 'foto' else 'f4')
    for f in os.listdir(nome):
        x, y = map(int, f[:-4].split('_')); r, c = round((A.Y1 - y) / p) - k, round((x - A.X0) / p); f = f'{nome}/{f}'
        M[:, r:r + k, c:c + k] = np.asarray(Image.open(f).convert('RGB')).transpose(2, 0, 1) if nome == 'foto' else np.fromfile(f, '<f4').reshape(1, k, k)
    np.save(nome + '.npy', M); return M


# il giro della mappa (che lo scrive al contrario: si corre in senso orario, come dicono i giri delle Formula 1), senza i punti della chicane del Mistral (metri dall'angolo del riquadro): lì si va dritti
CHICANE = (1380, 1660, 800, 1000)


def seme():
    from pyproj import Transformer
    from scipy.interpolate import CubicSpline
    P = np.array(json.load(open('giro.geojson'))['features'][0]['geometry']['coordinates'])
    x, y = Transformer.from_crs(4326, 2154, always_xy=True).transform(P[:, 0], P[:, 1]); L = np.c_[x - A.X0, y - A.Y0]
    if np.hypot(*(L[0] - L[-1])) < 1: L = L[:-1]
    a, b, c, d = CHICANE; L = L[::-1]; L = L[~((L[:, 0] > a) & (L[:, 0] < b) & (L[:, 1] > c) & (L[:, 1] < d))]; Q = np.vstack([L, L[:1]]); d = np.r_[0, np.cumsum(np.sqrt(np.hypot(*np.diff(Q, axis=0).T)))]
    L = A.passo(CubicSpline(d, Q, bc_type='periodic')(np.linspace(0, d[-1], 6000, endpoint=False)), 1); return np.roll(L, -np.hypot(*(L - RIGA).T).argmin(), 0)


A.mosaico, A.seme = mosaico, seme

if __name__ == '__main__':
    azione, cartella = (sys.argv + ['', ''])[1:3]
    if azione not in ('scarica', 'linea', 'lati', 'strisce') or not cartella: sys.exit('uso: python scripts/paulricard.py scarica|linea|lati|strisce <cartella>')
    os.makedirs(cartella, exist_ok=True); os.chdir(cartella); {'scarica': scarica, 'linea': A.linea, 'lati': A.lati, 'strisce': A.strisce}[azione](cartella)
