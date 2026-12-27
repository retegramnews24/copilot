# Binotto GT: Fuji Speedway (docs/binotto-gt.md, «Fuji»). Scrive public/binotto-gt/fuji.js e il disegno per terra
# public/binotto-gt/models/fuji-fuori.png, misurati sui dati pubblici della prefettura di Shizuoka («VIRTUAL SHIZUOKA», archivio
# aperto di AWS `virtual-shizuoka`, CC BY 4.0), rilievo del 2019:
#   - ortofoto a 20 cm;
#   - terreno dal rilievo laser, un punto ogni 50 cm.
# Le funzioni sono quelle di scripts/austin.py; qui c'è solo quello che cambia. Serve Python 3 con numpy, scipy e pillow, e
# node. Uso, dalla cartella del repo:
#   python scripts/fuji.py scarica <cartella>   (circa 300 MB)
#   python scripts/fuji.py linea <cartella>     linea, larghezza e quote
#   python scripts/fuji.py lati <cartella>      cordoli, muri, vie di fuga e disegno per terra: dopo ogni `linea`
#   python scripts/fuji.py monti <cartella>     l'orizzonte vero col Monte Fuji, per blender/fuji_build.py (blender/fuji_monti.json)
#   python scripts/fuji.py quote <cartella>     seconda fonte delle salite: il satellite Copernicus
#   poi: npm run stamp
# Coordinate: metri verso est e verso nord dall'angolo in basso a sinistra del riquadro (EPSG:6676).
import glob, io, os, sys, zipfile
from concurrent.futures import ThreadPoolExecutor
from urllib.error import HTTPError
from urllib.request import urlopen, urlretrieve
import numpy as np
import austin as A

A.NOME, A.GIRO, A.TITOLO = 'fuji', 4563, 'Fuji Speedway'
A.JS = os.path.join(A.RADICE, 'public/binotto-gt/fuji.js'); A.PNG = os.path.join(A.RADICE, 'public/binotto-gt/models/fuji-fuori.png')
A.FONTI = '''Misurato sulle ortofoto a 20 cm e sul rilievo laser del 2019 della prefettura di Shizuoka
// (VIRTUAL SHIZUOKA, CC BY 4.0), dati elaborati.'''
A.X0, A.X1, A.Y0, A.Y1 = 38000, 40000, -70800, -68700
A.PIEDE, A.PUNTO, A.PUNTO_QUOTE = 1, 0.2, 0.5
A.PARTENZA = 1020  # metri dal primo punto del seme alla riga di partenza: a (1043, 682) sulla foto, davanti alla prima casella
A.SALTA = []
# dove il bordo misurato andrebbe dietro alle corsie dei box o a un raccordo, si tira dritto: lato (1 sinistra), da e a sulla foto
DRITTO = [(-1, (450, 1167), (566, 1072)), (-1, (1206, 560), (1382, 416)), (1, (458, 1646), (418, 1650))]
# tutto quello che segue è letto a occhio sulla foto raddrizzata, nei metri del gioco dalla partenza (un metro d'errore):
# muri [metro, distanza dal bordo della strada], ai box la facciata; cordoli [inizio, fine]; contorni della ghiaia
A.MURO = {
    1: [0, 5.3, 46, 5.3, 48, 9.3, 100, 9.3, 120, 9.2, 160, 7.5, 187, 7.1, 190, 12.4, 230, 9.7, 340, 6.7, 390, 6.5, 425, 6, 434, 8, 440, 14, 447, 29, 457, 49, 461, 60, 479, 60, 483, 51, 492, 40.7, 505, 37.7, 542, 33, 595, 26.5, 599, 33.5, 620, 30, 670, 27.7, 722, 19.3, 725, 26, 830, 10.7, 833, 14.3, 920, 4, 941, 2.8, 942, 8.3, 965, 9.2, 985, 16.7, 1007, 20.5, 1032, 19.2, 1050, 14.2, 1070, 7.5, 1087, 5.8, 1127, 5.8, 1130, 11.3, 1160, 14.2, 1185, 21.7, 1209, 35, 1210, 40.8, 1240, 48.3, 1284, 52.8, 1286, 56.7, 1305, 53.7, 1340, 53, 1365, 55, 1367, 59, 1400, 55.4, 1450, 50, 1454, 55, 1470, 50, 1495, 45.5, 1515, 45.3, 1547, 50.5, 1550, 56.7, 1575, 55, 1600, 50, 1640, 40, 1660, 30.8, 1690, 16.7, 1720, 8.3, 1745, 4.2, 1747, 8.3, 1770, 6.3, 1800, 5.8, 1802, 11.3, 1840, 7, 1865, 4.8, 1931, 4.8, 1934, 10.2, 1975, 12.7, 2005, 17.7, 2040, 27.7, 2075, 32.7, 2076, 39.3, 2120, 37.7, 2185, 35, 2195, 38.5, 2220, 33.5, 2250, 31, 2280, 32.3, 2312, 37.7, 2314, 41.8, 2407, 34.3, 2410, 38.5, 2470, 27.7, 2532, 19.8, 2537, 24.3, 2541, 37.7, 2546, 59, 2697, 57.7, 2702, 39.3, 2706, 35, 2708, 45.7, 2735, 36, 2760, 25.5, 2796, 18.7, 2799, 28.3, 2815, 27.8, 2835, 35, 2849, 48.7, 2853, 59, 2857, 47, 2867, 32, 2880, 22.8, 2896, 20, 2897, 27.8, 2935, 27.8, 2960, 25.3, 2981, 19.5, 2983, 25.3, 3030, 14.5, 3060, 10.3, 3087, 9, 3089, 13.7, 3115, 20.8, 3155, 22.8, 3170, 10.3, 3185, 5.3, 3225, 5, 3227, 9.5, 3260, 11.2, 3290, 15.3, 3320, 23.7, 3337, 38.7, 3339, 42, 3357, 55.3, 3375, 58.7, 3387, 55.3, 3392, 43.7, 3405, 35.3, 3440, 32.8, 3442, 37, 3540, 29.5, 3541, 35, 3600, 22.8, 3660, 10.7, 3661, 15, 3680, 14.5, 3710, 13.8, 3885, 8, 3887, 10.5, 3920, 9.2, 3960, 7.7, 4062, 5.5, 4067, 9.3, 4080, 9, 4105, 7.5, 4160, 6.3, 4200, 5.4, 4215, 6, 4240, 6.5, 4367, 5.8, 4480, 6, 4563, 5.8],
    -1: [0, 17.7, 138, 17.7, 145, 18.7, 160, 15.7, 200, 10.7, 227, 5.3, 265, 5.3, 268, 6.3, 400, 5.7, 402, 10.7, 417, 12.3, 435, 18.7, 482, 19.3, 502, 10.7, 540, 9.5, 585, 9.8, 587, 14.3, 620, 12, 650, 6.6, 675, 5.3, 760, 5.3, 762, 9.3, 812, 8.7, 815, 10.3, 920, 7.3, 1002, 5.8, 1004, 10.8, 1012, 18.3, 1022, 33.3, 1032, 48.3, 1041, 59, 1090, 59, 1130, 48.3, 1160, 36.7, 1190, 25.8, 1209, 18.3, 1212, 22, 1225, 19.7, 1240, 13.3, 1270, 10, 1360, 9.2, 1439, 7.2, 1441, 11.7, 1520, 9.2, 1587, 5.8, 1684, 6.3, 1686, 13, 1700, 16.7, 1710, 28.3, 1717, 51.7, 1719, 59, 1726, 59, 1740, 45, 1752, 35, 1774, 28.3, 1776, 35, 1800, 27.5, 1840, 25.5, 1850, 29.3, 1852, 35.2, 1890, 37.3, 1930, 33.5, 1981, 24.3, 1983, 31, 2015, 24.3, 2050, 15.2, 2085, 8.5, 2126, 5.7, 2128, 10.2, 2185, 5.7, 2281, 5.2, 2283, 10.7, 2325, 5.7, 2415, 5.3, 2417, 9, 2490, 7, 2502, 8.9, 2510, 16, 2513, 31, 2580, 31, 2583, 16, 2590, 9, 2600, 9, 2620, 12.7, 2627, 17.7, 2630, 27, 2650, 34.3, 2685, 36.3, 2710, 35, 2740, 24.3, 2760, 17.5, 2780, 11.2, 2800, 7, 2820, 7.8, 2855, 13.7, 2880, 12.8, 2911, 7, 2913, 11.7, 2930, 7, 2960, 6.2, 2990, 10.3, 3020, 22, 3030, 28.7, 3060, 37.8, 3085, 52, 3088, 56, 3105, 40.3, 3127, 23, 3133, 22, 3142, 17.8, 3160, 21.2, 3190, 28.7, 3215, 29.5, 3242, 25, 3245, 30.3, 3290, 22, 3334, 10.3, 3336, 13.7, 3375, 16.2, 3410, 17, 3440, 12.8, 3452, 7, 3467, 4.5, 3469, 10.3, 3564, 3.7, 3566, 9.5, 3620, 5, 3621, 7, 3670, 4.8, 3682, 12.2, 3755, 8, 3800, 6.3, 3830, 5.1, 3840, 5.2, 3880, 5.4, 3890, 5.5, 3920, 4.8, 3960, 4.1, 4000, 4.5, 4030, 4.9, 4040, 4.9, 4075, 5.4, 4095, 9, 4115, 17.7, 4135, 25.5, 4147, 26.3, 4160, 24.7, 4180, 21.4, 4205, 17.2, 4225, 17.7, 4563, 17.7]
}
A.CORDOLI = {
    1: [[326, 433], [493, 575], [973, 1055], [1518, 1632], [1668, 1750], [1893, 1985], [2060, 2211], [2305, 2528], [2582, 2658], [2742, 2825], [2915, 3023], [3105, 3165], [3240, 3372], [3453, 3584]],
    -1: [[432, 497], [845, 1002], [1049, 1138], [1593, 1700], [1758, 1907], [1978, 2066], [2203, 2288], [2523, 2571], [2653, 2720], [2813, 2912], [3013, 3113], [3155, 3247], [3385, 3457]]
}
A.GHIAIA = {
    1: [[(470, 61), (474, 35), (478, 24), (490, 16), (497, 14.5), (555, 15), (553, 20), (540, 26), (515, 31), (497, 37), (486, 47), (480, 61)], [(2552, 52), (2557, 51), (2560, 61), (2550, 61)], [(3434, 22), (3436, 17), (3450, 16), (3558, 16.5), (3562, 19), (3558, 22), (3520, 24), (3480, 24), (3436, 23)]],
    -1: [[(1042, 61), (1043, 53), (1052, 48), (1075, 43), (1099, 42), (1099, 50), (1085, 57), (1080, 61)], [(1715, 61), (1718, 40), (1727, 25), (1740, 22), (1751, 22), (1749, 33), (1737, 48), (1730, 60)]]
}
# colori della foto → colore nel gioco. L'erba secca di febbraio diventa verde, come sulle altre piste
A.TINTE = {
    'asfalto': ([[136, 135, 133], [120, 118, 118], [104, 101, 103], [150, 147, 145]], '#8a898a', 1),
    'sabbia': ([[255, 0, 255]], '#b8a98c', 2),  # solo dentro i contorni di A.GHIAIA
    'scuro': ([[84, 82, 84]], '#6f7072', 1),
    'bianco': ([[238, 238, 236], [222, 222, 220]], '#eceae4', 1),
    'rosso': ([[201, 100, 96], [190, 80, 78], [200, 140, 136]], '#c8453c', 1),
    'verde': ([[115, 158, 137], [128, 174, 144], [140, 180, 152], [100, 150, 125]], '#4a9f80', 1),
    'cemento': ([[178, 179, 170], [160, 157, 145]], '#aaa79c', 1),
    'erba': ([[180, 161, 126], [204, 184, 148], [215, 196, 163], [163, 147, 125], [150, 130, 95], [120, 100, 70]], '#54903e', 0),
    'ombra': ([[40, 40, 52], [58, 56, 66]], '#6f7072', 0)
}
# le scritte pubblicitarie dipinte sulle vie di fuga non si copiano; all'ombra dei box i colori non si leggono
A.FORZA = [(1, 454, 474, 5, 27, 'asfalto'), (-1, 1039, 1055, 10, 20, 'asfalto'), (1, 1638, 1658, 3.5, 19, 'asfalto'), (1, 3386, 3409, 3, 12, 'asfalto'), (-1, 4155, 4563, 0, 60, 'asfalto'), (-1, 0, 148, 0, 60, 'asfalto')]
A.BOX, A.GRADINO = (770, 415, -1), 2.7
ARCHIVIO = 'https://virtual-shizuoka.s3.ap-northeast-1.amazonaws.com/2019/LP/'
# il giro a occhio sulla foto, metri dall'angolo in alto a sinistra del riquadro: serve solo per cominciare
SEME = [(245, 1317), (352, 1231), (512, 1109), (682, 975), (810, 874), (938, 776), (1077, 666), (1205, 560), (1322, 458), (1375, 414), (1412, 409), (1424, 437), (1409, 522), (1375, 597), (1317, 671), (1281, 714), (1251, 750), (1217, 791), (1190, 825), (1169, 848), (1163, 873), (1169, 900), (1189, 938), (1226, 1013), (1237, 1077), (1205, 1151), (1130, 1199), (1055, 1205), (991, 1151), (949, 1077), (923, 1050), (905, 1046), (882, 1049), (870, 1064), (858, 1084), (850, 1109), (847, 1132), (847, 1194), (863, 1247), (861, 1311), (822, 1418), (813, 1440), (799, 1465), (786, 1487), (772, 1507), (755, 1527), (736, 1543), (715, 1560), (695, 1574), (650, 1610), (559, 1683), (531, 1693), (517, 1680), (511, 1655), (497, 1639), (476, 1631), (448, 1636), (410, 1631), (373, 1614), (333, 1583), (318, 1549), (322, 1512), (342, 1498), (372, 1487), (401, 1465), (421, 1438), (429, 1412), (431, 1385), (413, 1347), (384, 1328), (364, 1339), (350, 1357), (335, 1375), (324, 1386), (300, 1410), (265, 1430), (217, 1443), (176, 1434), (165, 1396), (192, 1359)]


def scarica(_):
    os.makedirs('zip', exist_ok=True); lavori = []
    for i in range(A.X0 // 400, A.X1 // 400):  # fogli da 400 x 300 m, numerati dall'angolo della zona 8
        for j in range(-A.Y1 // 300, -A.Y0 // 300):
            c, r = i + 400, j + 1000; q = f'{r // 10 % 10}{c // 10 % 10}'; f = f'{r % 10}{c % 10}'
            lavori += [(f'{ARCHIVIO}{k}/08/ME/{q}/08ME{q}{f}.zip', f'zip/{k}-{q}{f}.zip') for k in ('Ortho', 'Grid')]
    with ThreadPoolExecutor(8) as ex: list(ex.map(lambda a: os.path.exists(a[1]) or urlretrieve(*a), lavori))


def mosaico(nome):
    if os.path.exists(nome + '.npy'): return np.load(nome + '.npy', mmap_mode='r')
    from PIL import Image
    p = A.PUNTO if nome == 'foto' else A.PUNTO_QUOTE; forma = (round((A.Y1 - A.Y0) / p), round((A.X1 - A.X0) / p))
    M = np.zeros((3, *forma), 'u1') if nome == 'foto' else np.full((1, *forma), np.nan, 'f4')
    for f in sorted(glob.glob('zip/Ortho*' if nome == 'foto' else 'zip/Grid*')):
        z = zipfile.ZipFile(f); n = sorted(z.namelist())
        if nome == 'foto':
            w = [float(v) for v in z.read(n[0]).split()]; a = np.array(Image.open(io.BytesIO(z.read(n[1]))).convert('RGB')).transpose(2, 0, 1)
            c, r = round((w[4] - p / 2 - A.X0) / p), round((A.Y1 - w[5] - p / 2) / p); T = M[:, r:r + a.shape[1], c:c + a.shape[2]]; T[:] = a[:, :T.shape[1], :T.shape[2]]
        else:
            t = np.array(z.read(n[0]).split(), float).reshape(-1, 3); r, c = ((A.Y1 - t[:, 1]) / p).astype(int), ((t[:, 0] - A.X0) / p).astype(int)
            ok = (r >= 0) & (r < forma[0]) & (c >= 0) & (c < forma[1]); M[0, r[ok], c[ok]] = t[ok, 2]
    np.save(nome + '.npy', M); return M


def seme():
    from scipy.interpolate import CubicSpline
    L = np.array(SEME, float); L[:, 1] = A.Y1 - A.Y0 - L[:, 1]
    Q = np.vstack([L, L[:1]]); d = np.r_[0, np.cumsum(np.sqrt(np.hypot(*np.diff(Q, axis=0).T)))]
    return A.passo(CubicSpline(d, Q, bc_type='periodic')(np.linspace(0, d[-1], 6000, endpoint=False)), 1)


def quote(_):
    # il satellite Copernicus (radar, un punto ogni 30 m, altezza anche di tetti e alberi) lungo il giro del gioco. Il laser
    # dell'istituto geografico giapponese (GSI) non vale come seconda fonte: differisce di 1 cm, è lo stesso volo
    from PIL import Image
    from pyproj import Transformer
    Image.MAX_IMAGE_PIXELS = None; f = 'Copernicus_DSM_COG_10_N35_00_E138_00_DEM'
    if not os.path.exists('cop.tif'): urlretrieve(f'https://copernicus-dem-30m.s3.eu-central-1.amazonaws.com/{f}/{f}.tif', 'cop.tif')
    M = np.array(Image.open('cop.tif')); L = np.load('linea.npy'); _, porta = A.gioco(L)
    P = np.array(A.nodo("const p = (await U(process.argv[1])).pistaDa(process.argv[2]);process.stdout.write(JSON.stringify(p.punti.map(q => [q.x, q.z, q.y])));", A.NOME)); Q = porta(P[:, 0], P[:, 1])
    lon, lat = Transformer.from_crs(6676, 4326, always_xy=True).transform(A.X0 + Q[:, 0], A.Y0 + Q[:, 1]); n = len(M)
    h = A.map_coordinates(M, [(36 - lat) * n, (lon - 138) * M.shape[1]], order=1); e = (h - np.median(h)) - (P[:, 2] - np.median(P[:, 2])); h2 = A.liscia(h, 12)
    print(f'Copernicus: dislivello {h.max() - h.min():.1f} m (lisciato {h2.max() - h2.min():.1f}) contro {np.ptp(P[:, 2]):.1f}; scarto', np.percentile(np.abs(e), [50, 90, 100]).round(1), 'm; somiglianza', round(np.corrcoef(h, P[:, 2])[0, 1], 3))


def monti(_):
    # quello che si vede davvero dal centro del circuito: per ogni direzione si cammina sul terreno (quote GSI, un punto ogni 60 m,
    # con la curvatura della Terra) e si segna quale punto si vede a ogni altezza sull'orizzonte. Angoli in gradi: 0 è la cima
    # del Fuji, + a destra. Ogni colonna: [direzione, altezza della cresta, [quota, luce, km] dal basso in alto]
    import json
    from PIL import Image
    Z, LAT, LON, CIMA = 11, 35.3717, 138.9267, (35.3606, 138.7274); mx, my = 111320 * np.cos(np.radians(LAT)), 110950
    tx = lambda lon: (lon + 180) / 360 * 2 ** Z * 256; ty = lambda lat: (1 - np.arcsinh(np.tan(np.radians(lat))) / np.pi) / 2 * 2 ** Z * 256
    c, r = int(tx(LON)) // 256 - 2, int(ty(LAT)) // 256 - 2; M = np.zeros((1280, 1280))
    for i in range(5):
        for j in range(5):
            try: t = np.array(Image.open(io.BytesIO(urlopen(f'https://cyberjapandata.gsi.go.jp/xyz/dem_png/{Z}/{c + i}/{r + j}.png', timeout=60).read())).convert('RGB')).astype(int)
            except HTTPError: continue  # tutto mare
            v = t[..., 0] * 65536 + t[..., 1] * 256 + t[..., 2]; M[j * 256:j * 256 + 256, i * 256:i * 256 + 256] = np.where(v >= 1 << 23, 0, v / 100)
    vicino = lambda e, n: A.map_coordinates(M, [np.atleast_1d(ty(LAT + n / my) - r * 256 - 0.5), np.atleast_1d(tx(LON + e / mx) - c * 256 - 0.5)], order=1, mode='nearest')
    fuji = np.arctan2((CIMA[1] - LON) * mx, (CIMA[0] - LAT) * my); occhio = 565; D = np.arange(1500, 32000, 30.0); esce = []
    for g in np.r_[np.arange(-180, -36, 3), np.arange(-36, 36, 0.5), np.arange(36, 180.1, 3)]:
        a = fuji + np.radians(g); e, n = np.sin(a) * D, np.cos(a) * D; h = vicino(e, n); su = np.degrees(np.arctan2(h - occhio - D * D * 0.87 / 2 / 6371000, D)); vista = np.maximum.accumulate(su); cresta = vista[-1]; colonna = []
        for q in np.linspace(0, 1, 16):
            k = min(len(D) - 1, int(np.searchsorted(vista, cresta * q if cresta > 0 else cresta))); p = 90.0
            nx, ny = (vicino(e[k] - p, n[k]) - vicino(e[k] + p, n[k])) / 2 / p, (vicino(e[k], n[k] - p) - vicino(e[k], n[k] + p)) / 2 / p; nx, ny = nx[0], ny[0]
            luce = (nx * 0.55 + ny * -0.55 + 0.63) / np.sqrt(nx * nx + ny * ny + 1); colonna.append([round(float(h[k])), round(float(luce), 2), round(D[k] / 1000, 1)])
        esce.append([round(float(g), 1), round(float(max(cresta, 0.05)), 2), colonna])
    json.dump(esce, open(os.path.join(A.RADICE, 'blender/fuji_monti.json'), 'w'), separators=(',', ':')); m = max(esce, key=lambda q: q[1]); print(len(esce), 'colonne; più alto', m[:2], m[2][-1], [(q[0], q[1]) for q in esce[::12]])


# il rettilineo d'arrivo: raddrizzando la foto, le due righe bianche sono rette parallele (entro 20 cm) per 1.160 m. Quella verso
# la tribuna va da qui a qui (metri verso est e verso nord dall'angolo in basso a sinistra del riquadro), l'altra è a 14,7 m.
# Oltre la riga di destra c'è asfalto fino al muretto dei box: non è pista
RETTA, LARGA = ((291.53, 820.45), (1193.99, 1549.26)), 14.7
bordi_nudi = A.bordi


def bordi(F, L, _=()):
    k = lambda p: int(np.hypot(L[:, 0] - p[0], L[:, 1] - (A.Y1 - A.Y0 - p[1])).argmin())
    a, b = bordi_nudi(F, L, [(l, k(p), k(q)) for l, p, q in DRITTO]); p, q = np.array(RETTA); u = (q - p) / np.hypot(*(q - p)); v = np.array([-u[1], u[0]]); e = L - p; lungo, lato = e @ u, e @ v
    qui = (lungo > 0) & (lungo < np.hypot(*(q - p))) & (np.abs(lato + LARGA / 2) < 6); return np.where(qui, -lato, a), np.where(qui, lato + LARGA, b)


A.mosaico, A.seme, A.bordi = mosaico, seme, bordi

if __name__ == '__main__':
    azione, cartella = (sys.argv + ['', ''])[1:3]
    if azione not in ('scarica', 'linea', 'lati', 'quote', 'monti') or not cartella: sys.exit('uso: python scripts/fuji.py scarica|linea|lati|quote|monti <cartella>')
    os.makedirs(cartella, exist_ok=True); os.chdir(cartella); {'scarica': scarica, 'linea': A.linea, 'lati': A.lati, 'quote': quote, 'monti': monti}[azione](cartella)
