# Binotto GT: Misano (docs/binotto-gt.md, «Misano»). Scrive public/binotto-gt/misano.js e il disegno per terra
# public/binotto-gt/models/misano-fuori.png, misurati sui dati pubblici della Regione Emilia-Romagna (RER 2023-24, CC BY 4.0,
# servizigis.regione.emilia-romagna.it), voli del 28 marzo e 28 aprile 2023:
#   - ortofoto a 20 cm;
#   - terreno dal rilievo laser, un punto ogni 50 cm.
# Il giro è quello del GT World Challenge Europe: 4.226 m, 16 curve in senso orario (briefing ufficiali del 2024 e del 2026).
# Le funzioni sono quelle di scripts/austin.py; qui c'è solo quello che cambia. Serve Python 3 con numpy, scipy, pyproj, rasterio,
# matplotlib e pillow, e node. Uso, dalla cartella del repo:
#   python scripts/misano.py scarica <cartella>   (circa 120 MB)
#   python scripts/misano.py linea <cartella>     linea, larghezza e quote
#   python scripts/misano.py lati <cartella>      cordoli, muri, vie di fuga e disegno per terra: dopo ogni `linea`
#   python scripts/misano.py strisce <cartella>   la foto raddrizzata lungo il giro del gioco, per leggere a occhio cordoli e muri
#   python scripts/misano.py controlla <cartella> le quote confrontate con la seconda fonte (DTM 5x5 regionale e Copernicus)
#   poi: npm run stamp
# Coordinate: metri verso est e verso nord dall'angolo in basso a sinistra del riquadro (EPSG:7792).
import os, sys
from concurrent.futures import ThreadPoolExecutor
from urllib.request import urlopen
import numpy as np
import austin as A

A.NOME, A.GIRO, A.TITOLO, A.CAPITOLO = 'misano', 4226, 'Misano', 'Misano'
A.JS = os.path.join(A.RADICE, 'public/binotto-gt/misano.js'); A.PNG = os.path.join(A.RADICE, 'public/binotto-gt/models/misano-fuori.png')
A.FONTI = '''Misurato sulle ortofoto a 20 cm e sul rilievo laser RER 2023-24
// (Regione Emilia-Romagna, CC BY 4.0), dati elaborati.'''
A.X0, A.X1, A.Y0, A.Y1 = 313400, 315000, 4869600, 4870800
A.PIEDE, A.PUNTO, A.PUNTO_QUOTE = 1, 0.2, 0.5
A.PARTENZA = 0  # (il seme parte già dalla riga)
# il traguardo delle GT: la riga bianca poco dopo il portale di ferro, letta sulla foto (metri dall'angolo del riquadro). La linea di
# partenza è l'altra, 49,4 m prima: il briefing ufficiale dice 49
RIGA = (795.3, 644.6)
# muretto dei box in ombra, uscita dei box, piazzola di cemento: [lato (1 sinistra), da, a (metri dal traguardo)], si tira dritto
A.SALTA = [(1, 0, 95), (1, 476, 585), (1, 1155, 1235), (1, 4138, 4226)]
# inizio e fine dei cordoli bianchi e rossi, letti sulla foto raddrizzata (un metro d'errore): 1 sinistra, -1 destra, nei metri del
# gioco dal traguardo; i dentini arrivano a 1,3 m dal bordo, poi c'è vernice verde acqua. Mancano quelli delle altre varianti
A.LARGO = 1.3
A.CORDOLI = {
    1: [[113, 250], [286, 425], [553, 806], [847, 901], [926, 1052], [1309, 1460], [1632, 1831], [1988, 2083], [2107, 2182], [2244, 2431], [2650, 2804], [2853, 3074], [3152, 3250], [3293, 3413], [3484, 3599], [3622, 3686], [3889, 3943]],
    -1: [[210, 318], [386, 634], [800, 853], [900, 932], [961, 1007], [1038, 1222], [1491, 1664], [1748, 1900], [2073, 2104], [2143, 2246], [2792, 2861], [3070, 3153], [3223, 3306], [3406, 3493], [3568, 3630], [3672, 3893], [3945, 4023]]
}
# muri, guardrail e gomme, letti a occhio (un metro d'errore): metro dal traguardo, distanza dal bordo della strada. 60: più in là del
# disegno. Ai box è la facciata. Dopo i box la corsia vera gira fuori dalla ghiaia e rientra alla curva 3, a più di 60 m: nel gioco
# il muro è quello tra la corsia e la ghiaia
A.MURO = {
    1: [0, 15.3, 119, 15.3, 135, 20, 145, 21.5, 190, 23.5, 245, 23.4, 252, 15, 262, 18.6, 267, 22.8, 280, 43, 290, 57, 292, 60, 476, 60, 483, 39, 503, 27.7, 523, 29, 540, 34, 543, 39, 613, 43, 736, 39, 753, 34, 786, 29, 806, 26, 816, 31, 823, 39, 830, 49, 833, 43, 840, 34, 853, 28.7, 893, 32.7, 909, 32.7, 926, 46, 939, 48.7, 972, 35, 1005, 23.7, 1029, 17, 1046, 10.3, 1072, 8.7, 1172, 10.3, 1205, 8.7, 1272, 8, 1372, 9.3, 1400, 8.7, 1412, 10, 1476, 7.7, 1602, 7.3, 1612, 9.3, 1642, 6, 1669, 6.7, 1689, 9, 1742, 9, 1762, 10.7, 1826, 12.3, 1829, 18, 1878, 10.7, 1880, 9.3, 1921, 5, 1945, 6, 1995, 10, 2045, 15.3, 2085, 20, 2098, 26, 2118, 43, 2136, 60, 2148, 60, 2155, 52.7, 2168, 39.3, 2181, 42.7, 2193, 60, 2201, 60, 2211, 39.3, 2231, 27.7, 2248, 21, 2256, 20, 2348, 19.7, 2390, 18, 2480, 13, 2481, 16, 2495, 13.3, 2592, 12.7, 2768, 12.7, 2798, 13, 2817, 15.5, 2837, 23, 2860, 40, 2880, 49, 2897, 58, 2997, 52.7, 3037, 44, 3050, 45, 3077, 39, 3097, 37.7, 3117, 41, 3147, 50.7, 3177, 57, 3200, 57, 3219, 52.7, 3254, 44, 3267, 42, 3287, 50, 3307, 57, 3340, 54, 3354, 49, 3377, 37, 3400, 29, 3420, 23, 3430, 23, 3444, 36, 3450, 42.7, 3457, 41, 3467, 31, 3480, 21, 3497, 20.3, 3507, 22.7, 3547, 24, 3597, 29, 3617, 39, 3640, 42.7, 3680, 42, 3707, 34, 3737, 23.7, 3757, 18, 3823, 9.3, 3836, 10.2, 3860, 12.7, 3880, 17.8, 3890, 22, 3897, 26.5, 3933, 26.5, 3953, 19, 3970, 15, 4023, 13.5, 4030, 15.3, 4226, 15.3],
    -1: [0, 6.3, 143, 6.3, 146, 9.7, 217, 10, 219, 60, 345, 60, 353, 46, 370, 31, 387, 26.7, 400, 27.7, 417, 34, 443, 47.7, 470, 57.7, 536, 57, 551, 47, 570, 38, 596, 28, 670, 21.7, 753, 17.3, 757, 23, 759, 60, 880, 60, 890, 47, 908, 47, 912, 60, 940, 60, 952, 37, 954, 31, 972, 27, 1002, 20.7, 1022, 19, 1032, 27, 1046, 41, 1062, 45.7, 1085, 44.7, 1106, 35.7, 1132, 25.7, 1172, 12.3, 1222, 6.3, 1259, 8.3, 1266, 12, 1282, 10, 1349, 9.3, 1356, 20, 1372, 15.7, 1409, 15.7, 1432, 17, 1516, 18, 1622, 23.7, 1656, 23.7, 1676, 27.7, 1689, 39, 1694, 56, 1696, 60, 1726, 60, 1734, 47.7, 1742, 42, 1759, 37, 1792, 35.3, 1849, 37.7, 1878, 38, 1918, 34, 1945, 32, 1995, 36, 2058, 40, 2085, 46.7, 2101, 47, 2107, 52.7, 2109, 60, 2288, 60, 2291, 26.7, 2295, 24, 2348, 24, 2381, 23, 2463, 18, 2465, 20, 2495, 15, 2605, 13, 2608, 15.7, 2635, 14, 2681, 12.3, 2817, 13.3, 2835, 14, 2840, 13, 2964, 11.7, 3004, 10, 3107, 10, 3177, 12.7, 3210, 21, 3222, 31, 3229, 36, 3232, 60, 3608, 60, 3612, 36.7, 3615, 31.7, 3630, 28, 3660, 27, 3687, 35, 3704, 36.7, 3757, 33, 3789, 29, 3850, 17, 3890, 13, 3904, 15.7, 3917, 25.7, 3924, 39, 3929, 44, 3934, 37, 3950, 32, 3977, 30, 3990, 28, 4054, 24, 4120, 15, 4157, 12.3, 4199, 6.7, 4226, 6.3]
}
# dove il muro cambia di colpo si passa dall'uno all'altro con un tratto obliquo (1 m ogni metro), sempre dalla parte della pista:
# contro uno scalino si sbatterebbe di muso
for _l, _m in A.MURO.items():
    _s = np.arange(0, 4227.0); _d = np.interp(_s, _m[::2], _m[1::2]); _k = np.arange(-80, 81)
    _d = np.min([np.roll(_d, k) + abs(k) for k in _k], axis=0)
    A.MURO[_l] = [v for q in zip(_s.tolist(), _d.round(2).tolist()) for v in q]
# la ghiaia (color crema, coi solchi delle gomme): dentro questi contorni larghi, presi a occhio, la riconosce il computer dal colore
A.GHIAIA_LETTA = True
A.GHIAIA = {
    1: [[(250, 10), (262, 3), (425, 3), (432, 25), (445, 61), (285, 61), (268, 22)],
        [(500, 2), (505, 15), (540, 41), (620, 43), (736, 40), (738, 2)],
        [(803, 2), (806, 20), (815, 35), (830, 56), (850, 32), (894, 28), (894, 2)],
        [(1190, 14), (1200, 25), (1250, 38), (1290, 61), (1550, 61), (1520, 33), (1400, 28), (1310, 14), (1260, 14)],
        [(2083, 3), (2083, 24), (2120, 61), (2210, 61), (2232, 29), (2256, 21), (2388, 20), (2388, 2)],
        [(2817, 2), (2830, 14), (2900, 61), (3300, 61), (3343, 56), (3377, 38), (3420, 25), (3445, 38), (3452, 45), (3467, 32), (3480, 23), (3546, 24), (3547, 2)]],
    -1: [[(370, 3), (374, 24), (395, 28), (440, 48), (458, 28), (405, 3)],
         [(1000, 2), (1006, 19), (1022, 19), (1046, 42), (1085, 46), (1132, 26), (1165, 14), (1167, 2)],
         [(1136, 27), (1237, 14), (1241, 38), (1190, 55), (1136, 61)],
         [(1639, 2), (1639, 24), (1676, 28), (1690, 40), (1695, 61), (1726, 61), (1742, 43), (1760, 38), (1800, 34), (1835, 12), (1835, 2)],
         [(2540, 61), (2590, 26), (2700, 26), (2730, 61)],
         [(2817, 24), (2895, 26), (2895, 34), (2817, 50)],
         [(3030, 20), (3180, 22), (3197, 61), (3030, 50)],
         [(3625, 2), (3640, 20), (3650, 29), (3690, 36), (3715, 38), (3752, 35), (3752, 2)],
         [(3882, 2), (3905, 17), (3924, 40), (3930, 45), (3950, 32), (3998, 29), (4012, 2)]]
}
# colori della foto → colore nel gioco. I murali e la fascia verde acqua sono asfalto dipinto
A.TINTE = {
    'asfalto': ([[182, 181, 178], [165, 164, 158], [191, 191, 186]], '#a3a29f', 1),
    'sabbia': ([[222, 218, 212], [216, 212, 204], [209, 206, 199]], '#d2cbbd', 2),
    'scuro': ([[60, 62, 71], [74, 79, 90], [97, 97, 110], [118, 120, 125], [136, 136, 144]], '#565867', 1),
    'bianco': ([[236, 238, 237], [228, 231, 229]], '#eceded', 1),
    'rosso': ([[207, 123, 112], [205, 100, 88], [202, 144, 136]], '#d1523f', 1),
    'blu': ([[119, 143, 181], [90, 118, 165], [97, 126, 147]], '#4469ae', 1),
    'azzurro': ([[172, 205, 223], [135, 172, 200], [202, 222, 230]], '#9fcdea', 1),
    'giallo': ([[226, 201, 150], [228, 233, 196]], '#edc767', 1),
    'verde': ([[113, 188, 176], [116, 175, 164], [132, 192, 180], [103, 166, 156], [161, 189, 186]], '#4fb8a5', 1),
    'erba': ([[127, 126, 100], [119, 120, 92], [135, 133, 106], [142, 140, 113], [108, 111, 85], [92, 97, 79], [136, 131, 91], [75, 80, 69], [150, 146, 128]], '#5f8f45', 0),
    'cemento': ([[203, 203, 200]], '#bcbab4', 1),
    'ombra': ([[46, 47, 56], [38, 40, 48]], '#565867', 0)
}
A.BOX, A.VERDE_FUORI = (236, 112, 1), True
# camion, tetti coi pannelli e seggiolini delle tribune non si stampano per terra: lì c'è piazzale
A.FORZA = [(l, a, b, c, 60 if d is None else d, 'asfalto') for l, a, b, c, d in ((1, 0, 192, 24, None), (1, 0, 117, 18, None), (1, 4035, 4226, 18, None), (1, 3478, 3597, 27, None), (1, 3597, 3700, 43, None), (1, 3700, 3757, 36, None), (1, 3757, 3836, 20, None), (-1, 0, 36, 15, 34), (-1, 66, 98, 16, 28), (-1, 4155, 4226, 18, 36), (-1, 1503, 1606, 28, None))]
SERVIZI = 'https://servizigis.regione.emilia-romagna.it'
FOTO = f'{SERVIZI}/wms/rer2023_24_rgb?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=RER2023_24_RGB&STYLES=&CRS=EPSG:7792&FORMAT=image/png'
TERRENO = f'{SERVIZI}/wcs/dtmrer2023_24?service=WCS&version=2.0.1&request=GetCoverage&coverageId=Coverage1&format=image/tiff'
# il giro preso a occhio sulla foto (metri dall'angolo del riquadro), solo per cominciare: `linea` cerca i bordi veri
SEME = [(775, 603), (765, 582), (754, 560), (743, 539), (733, 517), (722, 496), (712, 474), (701, 453), (690, 431), (676, 412), (654, 403), (630, 402), (606, 404), (583, 406), (560, 398), (549, 377), (546, 354), (543, 330), (540, 306), (530, 284), (512, 268), (492, 256), (471, 245), (448, 238), (424, 235), (400, 237), (376, 240), (352, 243), (328, 246), (305, 248), (281, 251), (257, 254), (234, 260), (226, 281), (239, 300), (255, 318), (275, 332), (298, 327), (320, 318), (342, 309), (365, 302), (388, 307), (406, 322), (423, 339), (440, 356), (457, 373), (474, 390), (492, 407), (509, 423), (526, 440), (543, 457), (560, 474), (577, 491), (593, 509), (609, 527), (624, 545), (639, 564), (653, 583), (667, 603), (681, 622), (695, 642), (708, 662), (722, 682), (735, 702), (749, 721), (762, 741), (776, 761), (788, 782), (792, 805), (782, 826), (760, 835), (736, 834), (712, 829), (690, 821), (668, 811), (646, 800), (625, 789), (604, 778), (583, 766), (562, 755), (540, 744), (519, 733), (498, 722), (477, 711), (455, 700), (433, 692), (409, 692), (385, 693), (362, 699), (347, 717), (349, 741), (363, 760), (383, 773), (404, 784), (427, 793), (449, 802), (471, 810), (494, 819), (516, 828), (539, 836), (561, 845), (583, 853), (606, 862), (628, 871), (650, 879), (673, 888), (695, 897), (718, 905), (740, 914), (762, 923), (785, 931), (807, 940), (830, 948), (852, 957), (874, 966), (897, 973), (921, 974), (945, 970), (968, 965), (992, 961), (1015, 956), (1039, 951), (1062, 946), (1086, 941), (1109, 936), (1133, 931), (1156, 926), (1179, 919), (1199, 906), (1218, 891), (1235, 874), (1252, 857), (1270, 841), (1287, 824), (1299, 803), (1298, 780), (1292, 757), (1285, 733), (1278, 710), (1272, 687), (1264, 665), (1246, 650), (1224, 656), (1215, 678), (1212, 701), (1209, 725), (1205, 749), (1202, 773), (1199, 797), (1195, 820), (1182, 840), (1160, 851), (1138, 858), (1115, 866), (1092, 873), (1069, 881), (1046, 888), (1024, 896), (1001, 903), (978, 911), (955, 917), (932, 911), (917, 892), (907, 871), (896, 849), (886, 828), (875, 806), (865, 785), (854, 763), (843, 742), (833, 720), (822, 698), (812, 677), (801, 655), (790, 634), (780, 612)]


def scarica(_):
    from pyproj import Transformer
    os.makedirs('foto', exist_ok=True)
    x, y = Transformer.from_crs(7792, 7791, always_xy=True).transform([A.X0, A.X0, A.X1, A.X1], [A.Y0, A.Y1, A.Y0, A.Y1])
    lavori = [(f'{TERRENO}&subset=x({int(min(x)) - 5},{int(max(x)) + 6})&subset=y({int(min(y)) - 5},{int(max(y)) + 6})', 'terreno.bin')]
    for x in range(A.X0, A.X1, 400):
        for y in range(A.Y0, A.Y1, 400): lavori.append((f'{FOTO}&BBOX={x},{y},{x + 400},{y + 400}&WIDTH=2000&HEIGHT=2000', f'foto/{x}_{y}.png'))
    def uno(a):
        if not os.path.exists(a[1]): b = urlopen(a[0], timeout=90).read(); open(a[1], 'wb').write(b)
    with ThreadPoolExecutor(6) as ex: list(ex.map(uno, lavori))


def mosaico(nome):
    if os.path.exists(nome + '.npy'): return np.load(nome + '.npy', mmap_mode='r')
    if nome == 'foto':
        from PIL import Image
        M = np.zeros((3, 6000, 8000), 'u1')
        for f in os.listdir(nome):
            x, y = map(int, f[:-4].split('_')); r, c = (A.Y1 - y) * 5 - 2000, (x - A.X0) * 5
            M[:, r:r + 2000, c:c + 2000] = np.asarray(Image.open(f'{nome}/{f}').convert('RGB')).transpose(2, 0, 1)
    else:  # la risposta ha due parti, la seconda è il tiff; dal fuso 32 al 33
        import rasterio
        from rasterio.io import MemoryFile
        from rasterio.warp import reproject, Resampling
        b = open('terreno.bin', 'rb').read(); M = np.full((1, 2400, 3200), np.nan, 'f4')
        with MemoryFile(b[b.find(b'II*\0'):]) as m, m.open() as s:
            reproject(s.read(1), M[0], src_transform=s.transform, src_crs='EPSG:7791', dst_transform=rasterio.transform.from_origin(A.X0, A.Y1, 0.5, 0.5), dst_crs='EPSG:7792', resampling=Resampling.bilinear, dst_nodata=np.nan)
    np.save(nome + '.npy', M); return M


def seme():
    from scipy.interpolate import CubicSpline
    L = np.array(SEME, float); Q = np.vstack([L, L[:1]]); d = np.r_[0, np.cumsum(np.sqrt(np.hypot(*np.diff(Q, axis=0).T)))]
    L = A.passo(CubicSpline(d, Q, bc_type='periodic')(np.linspace(0, d[-1], 6000, endpoint=False)), 1); return np.roll(L, -np.hypot(*(L - RIGA).T).argmin(), 0)


# i bordi: qui la riga bianca è sottile e l'erba quasi grigia, quindi basta un salto più piccolo di chiarezza o di colore che in austin.py
def bordi(F, L, salta=()):
    from scipy.ndimage import median_filter, uniform_filter1d
    PX = 0.1; LAT = np.arange(-14, 14 + 1e-6, PX); z = len(LAT) // 2; s = np.arange(len(L)); esce = []
    S = uniform_filter1d(A.leggi(F, L[:, None] + A.normali(L)[:, None] * LAT[None, :, None], A.PUNTO, 3), 3, axis=0)
    l = S.mean(2); sat = S.max(2) - S.min(2); asf = np.median(l[:, z - 25:z + 26], 1)[:, None]; segno = (sat > 24) | (l > asf + 26)
    for v in (1, -1):
        g = segno[:, ::v]; ok = g[:, z + 35:-2] & g[:, z + 36:-1] & g[:, z + 37:]
        b = np.where(ok.any(1), (ok.argmax(1) + 35) * PX, np.nan); b[b > 9] = np.nan
        for lato, da, a in salta:
            if lato == v: b[(s > da) & (s < a)] = np.nan
        o = np.isfinite(b); b = np.interp(s, s[o], b[o]); buono = np.abs(b - median_filter(b, 61, mode='wrap')) < 0.6
        esce.append(median_filter(np.interp(s, s[buono], b[buono]), 7, mode='wrap'))
    return esce


# seconda fonte per le quote: il modello regionale 5x5 (CC BY 4.0; carta tecnica e laser più vecchi) e quello dal satellite Copernicus (30 m)
def controlla(_):
    import rasterio
    from pyproj import Transformer
    L = np.load('linea.npy')[::5]; x, y = L[:, 0] + A.X0, L[:, 1] + A.Y0; H = A.leggi(mosaico('dem'), L, A.PUNTO_QUOTE, 1)[:, 0]
    a, b = Transformer.from_crs(7792, 7791, always_xy=True).transform(x, y); r = [int(min(a)) - 60, int(min(b)) - 60, int(max(a)) + 60, int(max(b)) + 60]
    u = f'{SERVIZI}/wcs/dtm5x5?service=WCS&version=1.0.0&request=GetCoverage&coverage=DTM5X5_RDN32_RMD&CRS=EPSG:7791&BBOX={",".join(map(str, r))}&WIDTH={(r[2] - r[0]) // 5}&HEIGHT={(r[3] - r[1]) // 5}&format=GeoTIFF'
    if not os.path.exists('dtm5.tif'): b_ = urlopen(u, timeout=90).read(); open('dtm5.tif', 'wb').write(b_)
    lo, la = Transformer.from_crs(7792, 4326, always_xy=True).transform(x, y); n = 'Copernicus_DSM_COG_10_N43_00_E012_00_DEM'
    for nome, dove, p in (('DTM 5x5', 'dtm5.tif', (a, b)), ('Copernicus', f'https://copernicus-dem-30m.s3.amazonaws.com/{n}/{n}.tif', (lo, la))):
        with rasterio.open(dove) as s: v = np.array([q[0] for q in s.sample(zip(*p))], float)
        e = v - H; k = np.median(e); e = np.abs(e - k); print(nome, 'dislivello', round(np.ptp(v), 1), 'laser', round(np.ptp(H), 1), 'differenza fissa', round(k, 2), 'scarto 50/95/100%', np.percentile(e, [50, 95, 100]).round(2), 'somiglianza', np.corrcoef(v, H)[0, 1].round(3))


A.mosaico, A.seme, A.bordi = mosaico, seme, bordi

if __name__ == '__main__':
    azione, cartella = (sys.argv + ['', ''])[1:3]
    if azione not in ('scarica', 'linea', 'lati', 'strisce', 'controlla') or not cartella: sys.exit('uso: python scripts/misano.py scarica|linea|lati|strisce|controlla <cartella>')
    os.makedirs(cartella, exist_ok=True); os.chdir(cartella); {'scarica': scarica, 'linea': A.linea, 'lati': A.lati, 'strisce': A.strisce, 'controlla': controlla}[azione](cartella)
