# Binotto GT: Magny-Cours (docs/binotto-gt.md, «Magny-Cours»). Scrive public/binotto-gt/magnycours.js e il disegno per terra
# public/binotto-gt/models/magnycours-fuori.png, misurati sui dati pubblici francesi (© IGN, Licence Ouverte 2.0, data.geopf.fr):
#   - foto aeree BD ORTHO a 20 cm, volo del 10 settembre 2023;
#   - rilievo laser LiDAR HD dell'8 febbraio 2023, un punto ogni 50 cm: terreno, e superficie con muri, tribune ed edifici.
# Il giro è quello del GT World Challenge Europe: 4.411 m, 17 curve in senso orario (briefing ufficiali del 2024 e del 2026).
# Le funzioni sono quelle di scripts/austin.py; qui c'è solo quello che cambia. Serve Python 3 con numpy, scipy, pyproj, rasterio,
# matplotlib e pillow, e node. Uso, dalla cartella del repo:
#   python scripts/magnycours.py scarica <cartella>   (circa 90 MB)
#   python scripts/magnycours.py linea <cartella>     linea, larghezza e quote
#   python scripts/magnycours.py lati <cartella>      cordoli, muri, vie di fuga e disegno per terra: dopo ogni `linea`
#   python scripts/magnycours.py strisce <cartella>   la foto raddrizzata lungo il giro del gioco, per leggere a occhio cordoli e muri
#   python scripts/magnycours.py controlla <cartella> le quote confrontate con la seconda fonte (satellite Copernicus)
#   python scripts/magnycours.py altezze <cartella>   magnycours-alto.npz, le altezze degli edifici per scripts/luoghi-piste.py
#   poi: npm run stamp
# Coordinate: metri verso est e verso nord dall'angolo in basso a sinistra del riquadro (Lambert 93, EPSG:2154).
import json, os, sys
from concurrent.futures import ThreadPoolExecutor
from urllib.request import urlopen
import numpy as np
import austin as A

A.NOME, A.GIRO, A.TITOLO, A.CAPITOLO = 'magnycours', 4411, 'Magny-Cours', 'Magny-Cours'
A.JS = os.path.join(A.RADICE, 'public/binotto-gt/magnycours.js'); A.PNG = os.path.join(A.RADICE, 'public/binotto-gt/models/magnycours-fuori.png')
A.FONTI = '''Misurato sulle foto aeree BD ORTHO a 20 cm e sul rilievo laser LiDAR HD del 2023
// (© IGN, Licence Ouverte 2.0), dati elaborati.'''
A.X0, A.X1, A.Y0, A.Y1 = 712000, 713200, 6639700, 6641300
A.PIEDE, A.PUNTO, A.PUNTO_QUOTE = 1, 0.2, 0.5
A.GEOJSON = 'https://raw.githubusercontent.com/bacinger/f1-circuits/master/circuits/fr-1960.geojson'  # solo per cominciare
A.PARTENZA = 0  # (il seme parte già dalla riga)
# il traguardo delle GT: la riga a scacchi letta sulla foto (metri dall'angolo del riquadro). La linea di partenza è quella bianca
# sotto il ponte, 188 m dopo: il briefing ufficiale dice 186
RIGA = (324.6, 629.8)
A.SALTA = []
# inizio e fine dei cordoli bianchi e rossi, letti sulla foto raddrizzata (un metro d'errore): 1 sinistra, -1 destra, nei metri del
# gioco dal traguardo. Mancano quelli delle altre varianti
A.CORDOLI = {
    1: [[391, 420], [535, 568], [893, 1008], [1766, 1816], [1844, 1893], [1904, 1914], [2080, 2112], [2258, 2326], [2377, 2446], [2691, 2753], [3281, 3297], [3345, 3413], [3477, 3486], [3522, 3604], [3625, 3840], [4259, 4324], [4345, 4362]],
    -1: [[2, 313], [440, 507], [1373, 1449], [1793, 1868], [1931, 1956], [2357, 2378], [2470, 2575], [2745, 2851], [3311, 3350], [3602, 3630], [3906, 3976], [4213, 4231], [4322, 4339], [4362, 4409]]
}
# muri, guardrail e gomme: metro dal traguardo, distanza dal bordo della strada. Dove il laser li vede (più alti di mezzo metro)
# sono misurati, altrove letti a occhio sulla foto (un metro d'errore). 60: più in là del disegno. Ai box è la facciata
A.MURO = {
    1: [0, 16, 13, 16, 14, 17.8, 210, 17.8, 211, 21, 240, 18.5, 330, 17.5, 358, 17.3, 360, 22, 375, 29, 400, 32, 420, 32, 450, 27, 480, 21, 500, 17.5, 520, 17.5, 540, 19.5, 555, 20, 580, 17.5, 600, 16, 615, 17, 630, 20, 645, 24.5, 655, 28.5, 665, 33, 680, 39, 693, 42, 700, 42, 706, 39.5, 716, 35, 725, 33, 750, 31.5, 815, 31.5, 820, 33, 944, 33, 970, 32, 1003, 27, 1020, 22, 1035, 16, 1050, 11, 1065, 8, 1080, 5.7, 1120, 5, 1200, 4.5, 1260, 4.4, 1330, 5, 1360, 6, 1390, 7.5, 1420, 11.5, 1440, 16, 1470, 25, 1500, 35, 1508, 37, 1512, 42.5, 1525, 42.5, 1535, 37, 1545, 32, 1560, 24, 1570, 19.5, 1580, 16.5, 1600, 15.5, 1790, 15.3, 1810, 15, 1816, 20, 1820, 28, 1824, 45, 1828, 60, 1845, 60, 1850, 38, 1855, 29, 1870, 22, 1884, 19, 1903, 20, 1905, 22, 1915, 15, 1930, 13, 1955, 13, 1980, 17, 2000, 20, 2030, 25, 2060, 28, 2095, 31, 2110, 30.5, 2130, 26, 2145, 22, 2160, 14, 2175, 9, 2195, 5.3, 2240, 5.2, 2243, 10, 2355, 10, 2365, 14, 2375, 26, 2385, 38, 2395, 44, 2410, 47, 2430, 47, 2450, 44, 2470, 39, 2485, 32, 2495, 25, 2510, 17, 2520, 13.5, 2560, 13, 2600, 13.5, 2630, 16, 2660, 21, 2680, 24.5, 2700, 25, 2730, 25, 2750, 21, 2765, 18, 2775, 19.5, 2782, 24, 2788, 28, 2820, 20, 2835, 17, 2860, 14, 2880, 14, 2920, 17.5, 2960, 20, 2980, 18.5, 3000, 15, 3030, 9.5, 3050, 6.5, 3080, 4.8, 3082, 9, 3090, 6, 3100, 5.5, 3150, 5, 3300, 5, 3315, 7, 3330, 14, 3345, 28, 3360, 40, 3370, 50, 3380, 52, 3400, 51, 3430, 51, 3460, 45, 3480, 37, 3483, 42, 3495, 41, 3515, 38, 3530, 34, 3545, 31, 3555, 26, 3562, 18, 3575, 12, 3590, 8, 3601, 6, 3603, 11, 3608, 20, 3614, 46, 3622, 44, 3638, 46, 3645, 40, 3655, 31, 3670, 24, 3690, 18, 3700, 17, 3750, 14.5, 3775, 12, 3800, 7.5, 3820, 5, 3905, 5, 3908, 7.5, 3916, 7.5, 3920, 4.8, 4200, 5, 4210, 6.5, 4216, 10, 4220, 20, 4224, 45, 4226, 60, 4240, 60, 4246, 57, 4248, 40, 4255, 31, 4270, 26, 4300, 20, 4318, 16, 4322, 13, 4326, 20, 4333, 36, 4343, 44, 4352, 38.5, 4380, 34, 4390, 26, 4396, 20, 4405, 17.5, 4411, 16],
    -1: [0, 30, 12, 21, 25, 15, 42, 11.5, 60, 9.5, 80, 8, 110, 6.5, 150, 5.8, 200, 5.2, 312, 5, 314, 12, 385, 12.5, 400, 14.5, 410, 19, 420, 27, 430, 40, 438, 58, 440, 60, 480, 60, 490, 56, 500, 49, 512, 42, 525, 35, 535, 29, 545, 26, 555, 27, 565, 33, 580, 41, 600, 48, 620, 52, 650, 52, 668, 49, 690, 42, 712, 33, 730, 31, 750, 28, 770, 23, 795, 21, 820, 23, 850, 28, 870, 32, 900, 33, 945, 34, 965, 32, 980, 27, 990, 24.5, 992, 31, 1010, 29, 1030, 26, 1045, 23, 1080, 22.5, 1100, 19, 1130, 14.5, 1160, 9, 1185, 6, 1250, 5, 1280, 5, 1300, 7, 1330, 9.5, 1357, 12, 1358, 17, 1420, 18, 1450, 16, 1480, 13, 1520, 11, 1570, 8.5, 1603, 7.5, 1625, 5.5, 1640, 5, 1788, 5, 1791, 7, 1792, 13, 1795, 60, 1858, 60, 1861, 15, 1862, 8.5, 1885, 9, 1890, 15.5, 1905, 22.5, 1920, 31, 1935, 37, 1950, 39.5, 2000, 42, 2058, 46.5, 2062, 50, 2070, 37, 2075, 28, 2090, 22.5, 2110, 16, 2135, 9, 2150, 5.5, 2165, 5, 2300, 5.5, 2310, 8, 2330, 16, 2345, 23, 2355, 26.5, 2375, 27.5, 2390, 25, 2405, 19.5, 2420, 17.5, 2435, 19, 2450, 25, 2460, 33, 2462, 41, 2475, 39.5, 2500, 34, 2520, 31, 2550, 27, 2552, 30, 2600, 23, 2630, 20.5, 2651, 20.5, 2653, 28, 2665, 35, 2680, 47, 2688, 59, 2695, 57, 2705, 45, 2712, 36, 2715, 27, 2725, 19.5, 2740, 15, 2790, 18.5, 2815, 17, 2835, 14, 2850, 11, 2880, 10, 2900, 11.5, 2920, 12, 2940, 14, 2962, 20, 2963, 25, 2990, 25, 3010, 20, 3053, 16.5, 3056, 19, 3070, 10, 3085, 6, 3140, 4.5, 3155, 5, 3210, 5, 3225, 8, 3235, 12, 3260, 9, 3280, 10, 3300, 15, 3315, 21.5, 3330, 25.5, 3345, 25.5, 3365, 24.5, 3390, 21, 3405, 22, 3430, 29, 3450, 36, 3465, 42, 3480, 55, 3487, 60, 3528, 60, 3550, 43, 3557, 43, 3561, 52, 3565, 60, 3688, 60, 3692, 21, 3697, 18.5, 3720, 13, 3750, 8.5, 3770, 5.5, 3778, 4.8, 3781, 11, 3795, 6, 3805, 4.5, 3870, 5.5, 3920, 6.5, 3960, 9, 3990, 15, 4020, 25, 4050, 38, 4062, 47, 4075, 52, 4095, 60, 4190, 60, 4200, 35, 4206, 7, 4212, 7.5, 4225, 9, 4298, 9.5, 4300, 41, 4312, 49, 4322, 43, 4324, 60, 4346, 60, 4348, 35, 4352, 30, 4357, 31, 4371, 44, 4380, 44, 4390, 38, 4411, 30]
}
# dove il muro cambia di colpo si passa dall'uno all'altro con un tratto obliquo, sempre dalla parte della pista (contro uno scalino
# si sbatterebbe di muso): 1 m ogni metro quando si stringe, 1,3 quando si allarga
# Dove due tratti di pista sono vicini (Adelaide, 180° e chicane finale) non si va oltre la metà dello spazio che c'è
STRETTE = {1: [(1836, 39), (1838, 37), (1841, 34.5), (1845, 33), (4338, 19), (4341, 15), (4346, 8), (4360, 6.5), (4365, 11.5)], -1: [(2358, 25.5), (2360, 23), (2364, 17.5), (2370, 18), (2378, 24), (4346, 16.5), (4349, 17), (4351, 19)]}
for _l, _m in A.MURO.items():
    _s = np.arange(0, 4412.0); _d = np.interp(_s, _m[::2], _m[1::2]); _k = np.arange(-80, 81)
    for _a, _q in STRETTE[_l]: _d[_a] = min(_d[_a], _q)
    _d = np.min([np.roll(_d, k) + (1.3 * k if k > 0 else -k) for k in _k], axis=0)
    A.MURO[_l] = [v for q in zip(_s.tolist(), _d.round(2).tolist()) for v in q]
# la ghiaia: dentro questi contorni larghi, presi a occhio, la riconosce il computer dal colore
A.GHIAIA_LETTA = True
A.GHIAIA = {
    1: [[(585, 1.5), (585, 8), (600, 20), (630, 23), (665, 37), (700, 45), (720, 36), (940, 36), (1005, 32), (1043, 8), (1043, 1.5)],
        [(1385, 3), (1385, 9), (1430, 18), (1480, 32), (1508, 45), (1525, 45), (1545, 34), (1577, 20), (1577, 3)],
        [(1820, 61), (1824, 22), (1838, 2), (1890, 2), (1890, 22), (1860, 30), (1846, 61)],
        [(2355, 12), (2375, 28), (2390, 48), (2450, 46), (2486, 32), (2515, 16), (2482, 14), (2400, 20)],
        [(3330, 6), (3330, 12), (3345, 29), (3365, 51), (3400, 53), (3465, 44), (3482, 30), (3480, 9), (3400, 14)],
        [(3493, 1.5), (3493, 41), (3540, 34), (3560, 22), (3600, 9), (3604, 1.5)],
        [(3606, 1.5), (3608, 20), (3613, 61), (3640, 48), (3660, 31), (3700, 19), (3785, 12), (3785, 1.5)],
        [(4226, 61), (4246, 61), (4250, 40), (4322, 16), (4322, 1.5), (4240, 1.5), (4236, 20)]],
    -1: [[(380, 1.5), (400, 14), (420, 27), (440, 61), (480, 61), (500, 50), (545, 27), (560, 29), (600, 49), (650, 53), (690, 43), (715, 31), (690, 8), (690, 1.5)],
         [(2045, 1.5), (2056, 45), (2065, 49), (2075, 29), (2152, 6), (2152, 1.5)],
         [(2310, 1.5), (2330, 16), (2355, 27), (2380, 28), (2420, 18), (2445, 23), (2458, 29), (2462, 1.5)],
         [(2465, 1.5), (2470, 41), (2552, 32), (2652, 22), (2660, 31), (2690, 61), (2712, 41), (2720, 24), (2740, 16), (2800, 19), (2845, 13), (2845, 1.5)],
         [(2960, 1.5), (2965, 26), (2990, 26), (3055, 18), (3087, 6), (3087, 1.5)],
         [(3335, 1.5), (3335, 26), (3390, 22), (3465, 43), (3487, 61), (3575, 61), (3575, 1.5)],
         [(3640, 61), (3650, 40), (3690, 10), (3703, 18), (3690, 61)],
         [(4148, 4), (4148, 61), (4300, 61), (4302, 11), (4206, 11), (4206, 4)],
         [(4320, 25), (4352, 25), (4352, 61), (4320, 61)]]
}
# colori della foto → colore nel gioco (l'erba era secca: nel gioco è verde). Azzurro e verde sono asfalto dipinto
A.TINTE = {
    'asfalto': ([[79, 89, 101], [84, 97, 108], [93, 100, 105], [101, 109, 117], [108, 118, 125]], '#7c8087', 1),
    'sabbia': ([[185, 185, 178], [168, 166, 152], [178, 174, 161], [191, 191, 183]], '#c6bfae', 2),
    'scuro': ([[62, 69, 82], [70, 78, 90], [52, 57, 69]], '#565b64', 1),
    'bianco': ([[232, 236, 238], [215, 222, 225]], '#eceded', 1),
    'rosso': ([[205, 90, 85], [190, 70, 65], [215, 130, 125]], '#cc4a40', 1),
    'azzurro': ([[100, 174, 213], [97, 185, 226], [79, 172, 222], [120, 190, 225]], '#58ade0', 1),
    'verde': ([[93, 173, 160], [68, 160, 147], [69, 155, 144]], '#45a08c', 1),
    'erba': ([[126, 123, 118], [109, 107, 105], [138, 133, 125], [138, 136, 126], [123, 121, 115], [146, 143, 132], [118, 125, 124], [95, 98, 80], [80, 85, 66]], '#5f8f45', 0),
    'cemento': ([[200, 203, 200]], '#bcbab4', 1),
    'ombra': ([[38, 41, 50], [30, 33, 42]], '#565b64', 0)
}
A.BOX, A.VERDE_FUORI = (0, 205, 1), True
# tribune, camion e gradoni non si stampano per terra: lì c'è piazzale o prato
A.FORZA = [(l, a, b, c, 60, k) for l, a, b, c, k in (
    (1, 0, 215, 17, 'asfalto'), (1, 4395, 4411, 20, 'asfalto'), (1, 4340, 4395, 42, 'asfalto'), (1, 570, 1000, 45, 'erba'), (1, 570, 660, 36, 'erba'), (1, 4060, 4215, 18, 'erba'),
    (-1, 25, 50, 26, 'asfalto'), (-1, 50, 270, 16.5, 'asfalto'), (-1, 325, 405, 23, 'erba'), (-1, 2935, 2985, 26, 'erba'), (-1, 3070, 3240, 17, 'erba'), (-1, 3240, 3460, 26, 'erba'))]
WMS = 'https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=&CRS=EPSG:2154'


def scarica(_):
    lavori = [(A.GEOJSON, 'giro.geojson')]
    for d in ('foto', 'dem', 'alto'): os.makedirs(d, exist_ok=True)
    for x in range(A.X0, A.X1, 400):
        for y in range(A.Y0, A.Y1, 400):
            r = f'&BBOX={x},{y},{x + 400},{y + 400}&'
            lavori.append((f'{WMS}&LAYERS=HR.ORTHOIMAGERY.ORTHOPHOTOS{r}WIDTH=2000&HEIGHT=2000&FORMAT=image/jpeg', f'foto/{x}_{y}.jpg'))
            for d, che in (('dem', 'MNT'), ('alto', 'MNS')): lavori.append((f'{WMS}&LAYERS=IGNF_LIDAR-HD_{che}_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93{r}WIDTH=800&HEIGHT=800&FORMAT=image/x-bil;bits=32', f'{d}/{x}_{y}.bil'))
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


def seme():
    from pyproj import Transformer
    from scipy.interpolate import CubicSpline
    P = np.array(json.load(open('giro.geojson'))['features'][0]['geometry']['coordinates'])
    x, y = Transformer.from_crs(4326, 2154, always_xy=True).transform(P[:, 0], P[:, 1]); L = np.c_[x - A.X0, y - A.Y0]
    if np.hypot(*(L[0] - L[-1])) < 1: L = L[:-1]
    Q = np.vstack([L, L[:1]]); d = np.r_[0, np.cumsum(np.sqrt(np.hypot(*np.diff(Q, axis=0).T)))]
    L = A.passo(CubicSpline(d, Q, bc_type='periodic')(np.linspace(0, d[-1], 6000, endpoint=False)), 1); return np.roll(L, -np.hypot(*(L - RIGA).T).argmin(), 0)


# seconda fonte per le quote: il modello dal satellite Copernicus (30 m; vede anche alberi e tribune)
def controlla(_):
    import rasterio
    from pyproj import Transformer
    L = np.load('linea.npy')[::5]; H = A.leggi(mosaico('dem'), L, A.PUNTO_QUOTE, 1)[:, 0]
    lo, la = Transformer.from_crs(2154, 4326, always_xy=True).transform(L[:, 0] + A.X0, L[:, 1] + A.Y0); n = 'Copernicus_DSM_COG_10_N46_00_E003_00_DEM'
    with rasterio.open(f'https://copernicus-dem-30m.s3.amazonaws.com/{n}/{n}.tif') as s: v = np.array([q[0] for q in s.sample(zip(lo, la))], float)
    e = v - H; k = np.median(e); e = np.abs(e - k); print('dislivello', round(np.ptp(v), 1), 'laser', round(np.ptp(H), 1), 'differenza fissa', round(k, 2), 'scarto 50/95/100%', np.percentile(e, [50, 95, 100]).round(2), 'somiglianza', np.corrcoef(v, H)[0, 1].round(3))


# quanto sta sopra il terreno ogni punto del rilievo: le altezze degli edifici e gli alberi per scripts/luoghi-piste.py. Albero: la cima
# più alta nel giro di 4 metri, sopra i 4 metri, dove la superficie è irregolare (tetti e tribune sono lisci)
def altezze(_):
    from scipy.ndimage import maximum_filter, median_filter, uniform_filter
    H = mosaico('alto')[0] - mosaico('dem')[0]; ruvido = uniform_filter(np.abs(H - median_filter(H, 5)), 9)
    r, c = np.nonzero((H == maximum_filter(H, 17)) & (H > 4) & (H < 30) & (ruvido > 0.25)); print(len(r), 'alberi')
    np.savez_compressed('magnycours-alto.npz', alto=H.astype('f2'), dove=[A.X0, A.Y1, A.PUNTO_QUOTE, 2154], alberi=np.c_[A.X0 + (c + 0.5) * A.PUNTO_QUOTE, A.Y1 - (r + 0.5) * A.PUNTO_QUOTE])


A.mosaico, A.seme = mosaico, seme

if __name__ == '__main__':
    azione, cartella = (sys.argv + ['', ''])[1:3]
    if azione not in ('scarica', 'linea', 'lati', 'strisce', 'controlla', 'altezze') or not cartella: sys.exit('uso: python scripts/magnycours.py scarica|linea|lati|strisce|controlla|altezze <cartella>')
    os.makedirs(cartella, exist_ok=True); os.chdir(cartella); {'scarica': scarica, 'linea': A.linea, 'lati': A.lati, 'strisce': A.strisce, 'controlla': controlla, 'altezze': altezze}[azione](cartella)
