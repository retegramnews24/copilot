# Binotto GT: Brands Hatch, Inghilterra (docs/binotto-gt.md, «Brands Hatch»). Scrive public/binotto-gt/brandshatch.js e il
# disegno per terra public/binotto-gt/models/brandshatch-fuori.png, misurati sui dati pubblici inglesi (© Environment Agency,
# Open Government Licence 3.0, environment.data.gov.uk). Foto aeree libere lì non ce ne sono: si legge il RIFLESSO del laser,
# che distingue asfalto (scuro), ghiaia (grigio), erba (chiaro) e righe bianche:
#   - National LIDAR Programme, punti del 29 gennaio - 7 febbraio 2018 (posizione, quota e riflesso);
#   - LIDAR Point Cloud, punti del 3-5 marzo 2015: un volo diverso, seconda fonte per le quote (`controlla`).
# Il giro è quello del GT World Challenge Europe: Grand Prix, 3.916 m, in senso orario, traguardo del briefing ufficiale ai team.
# Le funzioni sono quelle di scripts/austin.py; qui c'è solo quello che cambia. Serve Python 3 con numpy, scipy, laspy[lazrs] e
# pillow, e node. Uso, dalla cartella del repo:
#   python scripts/brandshatch.py scarica <cartella>    (circa 700 MB; il sito a volte taglia i file: si rilancia)
#   python scripts/brandshatch.py linea <cartella>      linea, larghezza e quote
#   python scripts/brandshatch.py lati <cartella>       cordoli, muri, vie di fuga e disegno per terra: dopo ogni `linea`
#   python scripts/brandshatch.py strisce <cartella>    il riflesso raddrizzato lungo il giro del gioco, per leggere a occhio
#   python scripts/brandshatch.py muri <cartella>       le barriere viste dal laser, per leggerle a occhio
#   python scripts/brandshatch.py controlla <cartella>  quote del 2018 contro quelle del 2015
#   poi: npm run stamp
# Coordinate: metri verso est e verso nord dall'angolo in basso a sinistra del riquadro (griglia inglese, EPSG:27700).
import glob, os, sys, zipfile
from concurrent.futures import ThreadPoolExecutor
from urllib.request import urlopen
import numpy as np
from scipy.ndimage import gaussian_filter, median_filter
from scipy.spatial import cKDTree
import austin as A

A.NOME, A.GIRO, A.TITOLO, A.CAPITOLO = 'brandshatch', 3916, 'Brands Hatch', 'Brands Hatch'
A.JS = os.path.join(A.RADICE, 'public/binotto-gt/brandshatch.js'); A.PNG = os.path.join(A.RADICE, 'public/binotto-gt/models/brandshatch-fuori.png')
A.FONTI = '''Misurato sul riflesso e sulle quote del rilievo laser del 2018 (© Environment Agency,
// National LIDAR Programme, Open Government Licence 3.0), dati elaborati.'''
A.X0, A.X1, A.Y0, A.Y1 = 556700, 558500, 163700, 165500
A.PIEDE, A.PUNTO, A.PUNTO_QUOTE = 1, 0.5, 0.5
A.PARTENZA = 0  # (il seme parte già dalla riga)
# il traguardo delle GT: la riga bianca che attraversa la pista dove finisce il muretto dei box, come nella foto «Control & finish line»
# del briefing ufficiale ai team 2024. Nel laser è la seconda di due righe: la partenza è 19,5 m prima (30 m, dice il briefing)
RIGA = (767.3, 1084.0)
# il giro letto a occhio sul riflesso, un punto ogni 20 m (il mezzo vero lo trova `linea`)
SEME = [(960, 1155), (980, 1154), (1000, 1150), (1018, 1142), (1033, 1128), (1043, 1112), (1051, 1093), (1057, 1074), (1060, 1054), (1063, 1034), (1065, 1015), (1067, 995), (1068, 975), (1067, 955), (1067, 935), (1067, 915), (1066, 895), (1066, 885), (1063, 857), (1057, 840), (1047, 832), (1032, 831), (1015, 835), (1003, 845), (997, 860), (996, 891), (995, 911), (993, 930), (992, 950), (990, 970), (984, 989), (976, 1008), (968, 1026), (958, 1043), (941, 1054), (922, 1054), (902, 1049), (883, 1043), (864, 1037), (845, 1032), (826, 1026), (807, 1019), (789, 1011), (771, 1002), (754, 992), (736, 982), (719, 972), (702, 962), (685, 951), (668, 940), (654, 926), (643, 909), (636, 890), (635, 870), (642, 852), (655, 837), (673, 828), (692, 823), (712, 819), (731, 815), (751, 811), (770, 807), (790, 803), (810, 799), (829, 795), (849, 791), (868, 786), (887, 779), (905, 771), (923, 763), (942, 755), (960, 747), (978, 739), (997, 731), (1015, 722), (1033, 714), (1052, 707), (1070, 698), (1088, 690), (1106, 682), (1124, 674), (1143, 665), (1161, 657), (1179, 649), (1198, 641), (1216, 633), (1234, 625), (1252, 617), (1271, 608), (1288, 599), (1304, 587), (1319, 574), (1331, 557), (1339, 539), (1343, 520), (1343, 500), (1340, 480), (1334, 461), (1328, 442), (1322, 423), (1316, 404), (1309, 385), (1303, 366), (1297, 347), (1290, 328), (1284, 309), (1277, 290), (1270, 271), (1261, 254), (1243, 244), (1224, 240), (1204, 237), (1184, 234), (1165, 231), (1145, 229), (1125, 232), (1106, 237), (1087, 243), (1067, 249), (1048, 255), (1030, 262), (1011, 269), (994, 279), (978, 291), (963, 304), (949, 319), (935, 333), (922, 348), (911, 365), (909, 384), (910, 404), (910, 424), (914, 444), (917, 464), (921, 483), (925, 503), (929, 523), (933, 542), (937, 562), (940, 581), (936, 601), (923, 615), (905, 624), (886, 630), (867, 636), (848, 642), (828, 648), (809, 654), (790, 660), (771, 667), (752, 673), (733, 679), (714, 685), (695, 691), (676, 697), (657, 704), (638, 710), (619, 716), (600, 722), (581, 729), (563, 736), (544, 741), (527, 753), (515, 768), (507, 786), (502, 806), (501, 826), (504, 845), (508, 865), (515, 884), (523, 902), (532, 920), (543, 936), (556, 952), (570, 966), (585, 979), (602, 991), (618, 1002), (635, 1013), (652, 1023), (669, 1033), (687, 1043), (705, 1052), (722, 1061), (740, 1070), (758, 1079), (776, 1088), (794, 1097), (811, 1106), (829, 1115), (847, 1124), (866, 1132), (885, 1138), (903, 1145), (923, 1150), (942, 1153)]
# corsia dei box, strade di servizio e circuito corto: [lato (1 sinistra), da, a (metri dal traguardo)], si tira dritto
A.SALTA = [(-1, 3505, 3610), (-1, 8, 160), (1, 90, 160), (-1, 1235, 1290), (1, 1235, 1290), (1, 1738, 1768), (-1, 3365, 3410), (1, 3372, 3408)]
# cordoli A OCCHIO, non misurati: nel riflesso si confondono con l'erba e foto libere dall'alto non ce ne sono. In quali curve, da che
# lato e di che colore: guardando le foto (briefing ufficiale ai team e viste dall'alto); inizio e fine: dalla forma della curva
# misurata col laser, con le regole di cordoli.js. Nella metà sud, dove le foto non arrivano, solo le regole
A.LARGO = 1.2
A.CORDOLI = {
    1: [[285, 450], [767, 793], [845, 893], [1201, 1301], [2063, 2153], [2367, 2406], [2487, 2536], [2761, 2797], [2979, 3027]],
    -1: [[199, 317], [577, 649], [873, 960], [1269, 1343], [1995, 2099], [2347, 2377], [2467, 2497], [2615, 2671], [2747, 2771], [3009, 3070], [3439, 3540]]
}
# guardrail, muri e gomme: letti sul disegno dei punti laser alti tra 35 cm e 1,6 m sul terreno (`muri`; mezzo metro d'errore):
# metro dal traguardo, distanza dal bordo della strada. Dove non c'è niente: 60. Ai box è la facciata
A.MURO = {
    1: [0, 7, 100, 7, 150, 9.5, 195, 14, 200, 17, 215, 16, 240, 13.5, 265, 14.5, 285, 18, 300, 20, 310, 26, 320, 27, 400, 28, 420, 24, 440, 17, 460, 9, 475, 6, 490, 5, 510, 5, 540, 9, 573, 9, 587, 14, 590, 21, 605, 20, 612, 17, 630, 10, 640, 10.5, 650, 13.5, 660, 16.5, 700, 15, 725, 8, 760, 7, 795, 8, 815, 15, 830, 24, 836, 37, 842, 60, 895, 60, 900, 42, 910, 36, 930, 27, 945, 22, 960, 18, 1000, 16.5, 1020, 13, 1040, 8, 1100, 8, 1180, 9, 1230, 8, 1290, 6, 1310, 8, 1350, 8, 1400, 7, 1470, 8, 1550, 9, 1650, 9, 1680, 7, 1700, 4, 1712, 3.5, 1740, 7, 1750, 8.5, 1790, 6.5, 1900, 6, 1960, 7, 1990, 11, 2015, 18, 2035, 30, 2044, 39, 2060, 29, 2075, 23, 2100, 18, 2130, 15, 2160, 12.5, 2190, 10, 2250, 11, 2320, 9.5, 2342, 10.5, 2350, 15, 2362, 18, 2372, 50, 2380, 60, 2388, 60, 2395, 57, 2420, 40, 2440, 28, 2450, 23, 2462, 18, 2500, 15, 2530, 11.5, 2600, 12, 2610, 9, 2630, 10, 2660, 11, 2700, 12, 2740, 10.5, 2760, 15, 2770, 23, 2785, 36, 2798, 42, 2820, 35, 2840, 29, 2870, 22, 2900, 14, 2920, 11, 2940, 11, 2960, 9, 2990, 7.5, 3020, 5.5, 3100, 5, 3290, 5, 3310, 4.5, 3330, 7, 3360, 11, 3380, 15, 3415, 20, 3425, 15, 3430, 12, 3450, 12, 3460, 10.5, 3480, 10.5, 3510, 15, 3515, 17, 3600, 17, 3620, 15, 3680, 19, 3695, 17, 3720, 14, 3760, 13, 3820, 12, 3835, 13, 3850, 10, 3880, 7, 3916, 7],
    -1: [0, 12, 15, 12, 30, 16, 70, 19, 100, 12.5, 133, 15.5, 160, 14, 187, 9.5, 207, 4.5, 230, 4, 235, 8, 242, 14.5, 250, 34, 253, 42, 255, 60, 398, 60, 400, 38, 440, 21, 450, 13, 455, 10, 465, 8, 490, 7, 570, 11, 605, 14, 630, 11.5, 665, 13.5, 700, 13.5, 745, 15.5, 770, 9, 785, 7, 840, 11, 855, 17, 862, 24, 868, 60, 990, 60, 997, 29, 1003, 20, 1012, 13, 1025, 9, 1040, 7, 1180, 7.5, 1190, 9, 1205, 15, 1220, 24, 1232, 36, 1240, 46, 1246, 60, 1312, 60, 1316, 28, 1325, 22, 1345, 14, 1360, 9, 1385, 5, 1395, 5, 1410, 7, 1470, 7, 1520, 7.5, 1600, 6.5, 1660, 5, 1700, 3.5, 1725, 3.5, 1730, 5, 1800, 5.5, 1900, 6, 2010, 5.5, 2040, 8, 2100, 9, 2200, 8.5, 2235, 9.5, 2280, 11, 2335, 11, 2345, 15, 2370, 15.5, 2400, 12.5, 2450, 10, 2490, 6.5, 2530, 7, 2580, 10, 2620, 9.5, 2650, 7.5, 2690, 6, 2740, 8, 2760, 11, 2790, 11, 2810, 9, 2830, 7, 2940, 7.5, 2972, 7, 2985, 12, 3000, 18, 3020, 21, 3045, 20, 3060, 19, 3090, 15, 3120, 11.5, 3180, 8.5, 3240, 6.5, 3250, 7.5, 3260, 6, 3300, 4, 3334, 4.5, 3336, 60, 3588, 60, 3600, 30, 3606, 13, 3660, 13, 3690, 16.5, 3800, 16, 3905, 15, 3916, 12]
}
# dove il muro cambia di colpo si passa dall'uno all'altro con un tratto obliquo, sempre dalla parte della pista (come a Paul Ricard)
for _l, _m in A.MURO.items():
    _s = np.arange(0, 3917.0); _d = np.interp(_s, _m[::2], _m[1::2]); _d = np.min([np.roll(_d, k) + abs(k) for k in range(-80, 81)], axis=0)
    A.MURO[_l] = [v for q in zip(_s.tolist(), _d.round(2).tolist()) for v in q]
# la ghiaia: attorno a ogni vasca un contorno largo; dentro, è ghiaia dove il riflesso lo dice
A.GHIAIA_LETTA = True
A.GHIAIA = {
    1: [[(190, 0.6), (480, 0.6), (480, 12), (430, 25), (400, 33), (310, 33), (300, 22), (190, 19)], [(570, 4), (655, 4), (655, 24), (570, 24)], [(1965, 1.5), (2170, 1.5), (2170, 16), (2046, 42), (1965, 12)],
        [(2355, 2), (2475, 2), (2475, 20), (2400, 60), (2355, 60)], [(2755, 4), (2908, 4), (2908, 18), (2800, 45), (2755, 24)], [(3385, 0.6), (3900, 0.6), (3900, 15), (3385, 22)]],
    -1: [[(1300, 2), (1375, 2), (1375, 14), (1300, 28)], [(2978, 1.5), (3115, 1.5), (3115, 14), (3040, 24), (2978, 20)], [(953, 10), (998, 10), (998, 36), (953, 36)]]
}
# riflesso → colore nel gioco. I colori sono a occhio, dalle foto del briefing (ghiaia color oro, asfalto grigio scuro). MAI:
# colori che servono ad austin.py ma qui non ci sono
MAI = [[255, 0, 255]]
A.TINTE = {
    'verde': (MAI, '#2f9a68', 1),
    'asfalto': ([[20] * 3, [32] * 3, [44] * 3], '#7d7e82', 1),
    'sabbia': ([[v] * 3 for v in range(65, 140, 10)], '#c8b084', 2),
    'erba': ([[v] * 3 for v in (165, 190, 220, 255)], '#5b9040', 0),
    **{k: (MAI, '#7d7e82', 1) for k in ('scuro', 'bianco', 'rosso', 'azzurro', 'cemento', 'ombra')}
}
# (la corsia dei box si vede già nel riflesso; attorno al palazzo dei box, dove il laser vede solo il tetto, è asfalto)
A.BOX, A.FORZA = (0, 0, -1), [(-1, 3690, 3916, 3.5, 45, 'asfalto'), (-1, 0, 22, 3.5, 45, 'asfalto'),
    # l'asfalto dipinto di verde che si vede nelle foto (a occhio): prima di Paddock Hill, dietro i cordoli di Graham Hill e Stirlings
    (1, 110, 205, 0, 1.2, 'verde'), (-1, 880, 965, 1, 2.6, 'verde'), (-1, 3012, 3070, 1, 2.4, 'verde')]
DATI = 'https://environment.data.gov.uk/tiles/collections/survey/'
VOLI = {'2018': 'national_lidar_programme_point_cloud/2018/1/', '2015': 'lidar_point_cloud/2015/NaN/'}


def scarica(_):
    def uno(a):
        volo, t = a; f = f'{volo}-{t}.zip'
        if not (os.path.exists(f) and zipfile.is_zipfile(f)): open(f, 'wb').write(urlopen(DATI + VOLI[volo] + t, timeout=1500).read())
        with zipfile.ZipFile(f) as z:
            for n in z.namelist():
                if n.endswith('.laz') and '/' not in n and not os.path.exists(f'{volo}/{n}'): z.extract(n, volo)
    with ThreadPoolExecutor(4) as ex: list(ex.map(uno, [(v, t) for v in VOLI for t in ('TQ5560', 'TQ5565')]))


# i punti a terra di un volo nel riquadro: est, nord, quota, riflesso
def terra(volo='2018', classi=(2, 8)):
    if os.path.exists(volo + '.npy'): return np.load(volo + '.npy')
    import laspy
    pezzi = []
    for f in glob.glob(volo[:4] + '/*.laz'):
        with laspy.open(f) as h:
            a, b = h.header.mins, h.header.maxs
            if b[0] < A.X0 or a[0] > A.X1 or b[1] < A.Y0 or a[1] > A.Y1: continue
            for c in h.chunk_iterator(5_000_000):
                x, y, k = np.asarray(c.x) - A.X0, np.asarray(c.y) - A.Y0, np.isin(c.classification, classi)
                k &= (x > 0) & (y > 0) & (x < A.X1 - A.X0) & (y < A.Y1 - A.Y0); pezzi.append(np.c_[x, y, c.z, c.intensity][k].astype('f4'))
    P = np.vstack(pezzi); np.save(volo + '.npy', P); return P


# dove ci sono alberi: tanti punti di vegetazione alta
def alberi():
    P = terra('2018-alberi', (5,)); h = round((A.Y1 - A.Y0) / 0.5); i = ((A.Y1 - A.Y0 - P[:, 1]) / 0.5).astype(int) * h + (P[:, 0] / 0.5).astype(int)
    return gaussian_filter(np.bincount(i, None, h * h).reshape(h, h).astype(float), 2) > 0.12


# riflesso (grigio da 0 a 255) e quote, un punto ogni 50 cm: media dei punti attorno
def mosaico(nome):
    if os.path.exists(nome + '.npy'): return np.load(nome + '.npy', mmap_mode='r')
    P = terra(); h, w = round((A.Y1 - A.Y0) / 0.5), round((A.X1 - A.X0) / 0.5)
    i = ((A.Y1 - A.Y0 - P[:, 1]) / 0.5).astype(int) * w + (P[:, 0] / 0.5).astype(int); v = np.minimum(P[:, 3] * 0.6, 255) if nome == 'foto' else P[:, 2]
    S, N = (np.bincount(i, q, h * w).reshape(h, w) for q in (v, None)); M = np.zeros((h, w)); resta = np.ones((h, w), bool)
    for sigma in (1, 2, 4, 10, 40):  # sotto alberi e palazzi non ci sono punti: da più lontano
        n = gaussian_filter(N.astype(float), sigma); k = resta & (n > 0.02); M[k] = (gaussian_filter(S, sigma) / np.maximum(n, 1e-9))[k]; resta &= ~k
    if nome == 'foto': M[alberi()] = 200  # sotto gli alberi il laser arriva debole: non è asfalto
    M = np.repeat(M[None], 3, 0).round().astype('u1') if nome == 'foto' else M[None].astype('f4')
    np.save(nome + '.npy', M); return M


# il riflesso attorno a una linea, una riga al metro e una colonna ogni 25 cm (media di 5 m lungo la pista)
def riflesso(L, lato=18, q=3, sigma=2.0):
    P = terra(); D, i = cKDTree(L).query(P[:, :2], distance_upper_bound=lato + 2); k = np.isfinite(D); P, i = P[k], i[k]
    n = A.normali(L)[i]; v = P[:, :2] - L[i]; l = (v * n).sum(1); w = int(2 * lato / 0.25); j = np.floor((l + lato) / 0.25).astype(int); k = (j >= 0) & (j < w)
    S, N = np.zeros((len(L), w)), np.zeros((len(L), w)); np.add.at(S, (i[k], j[k]), P[k, q]); np.add.at(N, (i[k], j[k]), 1)
    S, N = (gaussian_filter(m, (sigma, 0.6), mode=('wrap', 'nearest')) for m in (S, N)); return S / np.maximum(N, 1e-6), (np.arange(w) + 0.5) * 0.25 - lato


# i bordi veri della strada: dal mezzo in fuori, dove il riflesso sale a metà tra l'asfalto e quello che c'è dopo
def bordi(_, L, salta=()):
    V, x = riflesso(L); asf = np.median(V[:, np.abs(x) < 2], 1); z = len(x) // 2; s = np.arange(len(L)); esce = []
    for v in (1, -1):
        G = V[:, z:] if v > 0 else V[:, :z][:, ::-1]; b = np.full(len(L), np.nan)
        for r in s:
            su = np.flatnonzero(G[r, 12:-6] > asf[r] + 38)
            if not len(su): continue
            c = su[0] + 12; meta = (asf[r] + G[r, c:c + 6].max()) / 2 if G[r, c:c + 6].max() < 200 else asf[r] + 75
            while c < len(G[r]) - 1 and G[r, c] < meta: c += 1
            b[r] = (c + 0.5 - (G[r, c] - meta) / max(G[r, c] - G[r, c - 1], 1)) * 0.25
        for lato, da, a in salta:
            if lato == v: b[(s > da) & (s < a)] = np.nan
        o = np.isfinite(b); b = np.interp(s, s[o], b[o]); buono = np.abs(b - median_filter(b, 41, mode='wrap')) < 0.9
        esce.append(median_filter(np.interp(s, s[buono], b[buono]), 7, mode='wrap'))
    return esce


def seme():
    from scipy.interpolate import CubicSpline
    Q = np.array(SEME + SEME[:1], float); d = np.r_[0, np.cumsum(np.sqrt(np.hypot(*np.diff(Q, axis=0).T)))]
    L = A.passo(CubicSpline(d, Q, bc_type='periodic')(np.linspace(0, d[-1], 6000, endpoint=False)), 1); return np.roll(L, -np.hypot(*(L - RIGA).T).argmin(), 0)


def controlla(_):
    D, porta = A.gioco(np.load('linea.npy')); P = D['P']; Q = porta(P[:, 0], P[:, 1]); H = []
    for volo in ('2018', '2015'):
        T = terra(volo); d, i = cKDTree(T[:, :2]).query(Q, 12, distance_upper_bound=2.5); z = np.r_[T[:, 2], np.nan][i]; H.append(np.nanmedian(z, 1))
    e = H[1] - H[0]; o = np.isfinite(e); print('punti col 2015', round(o.mean() * 100), '%; 2018', np.ptp(H[0][o]).round(2), 'm, 2015', np.ptp(H[1][o]).round(2), 'm; differenza', np.median(e[o]).round(2), 'scarto', np.percentile(np.abs(e[o] - np.median(e[o])), [50, 95, 100]).round(2))


# le barriere: rosso i punti tra 35 cm e 1,6 m sul terreno, blu quelli sopra i 3 m (alberi, tetti), sotto il riflesso; 60 m per lato
def muri(_):
    from PIL import Image, ImageDraw
    P = np.vstack([terra('2018-tutti', tuple(range(1, 32)))]); T = terra(); D, porta = A.gioco(np.load('linea.npy')); G = D['P']; C = porta(G[:, 0], G[:, 1]); N = porta(G[:, 0] + G[:, 2], G[:, 1] + G[:, 3]) - C; w = int(D['L'])
    def stendi(P, v):
        d, i = cKDTree(C).query(P[:, :2], distance_upper_bound=70); k = np.isfinite(d); P, i = P[k], i[k]; l = v * ((P[:, :2] - C[i]) * N[i]).sum(1); e = l - G[i, 4]; k = (l > 0) & (e > -2) & (e < 60)
        return P[k], np.clip((i[k] * D['passo']).astype(int), 0, w - 1) * 124 + ((e[k] + 2) / 0.5).astype(int)
    conta = lambda j, q=None: gaussian_filter(np.bincount(j, q, w * 124).reshape(w, 124).astype(float), (1.2, 0.4)); R = 490; fogli = [Image.new('RGB', (R * 3 + 40, 2024)) for _ in range(2)]
    for h, v in enumerate((1, -1)):
        Q, j = stendi(P, v); alto = Q[:, 2] - A.leggi(mosaico('dem'), Q[:, :2], 0.5, 1)[:, 0]; Z, q = stendi(T, v); n = conta(q); g = np.clip(conta(q, Z[:, 3]) / np.maximum(n, 1e-6) * 0.45, 0, 200) * (n > 1e-3)
        M = np.clip(np.stack([g + conta(j[(alto > 0.35) & (alto < 1.6)]) * 600, g, g + conta(j[alto > 3]) * 250], -1), 0, 255).astype('u1').transpose(1, 0, 2)[::-v]
        for r in range(8):
            im = Image.fromarray(M[:, r * R:(r + 1) * R]); F = fogli[r // 4]; F.paste(im.resize((im.width * 3, 248)), (40, y := (r % 4 * 2 + h) * 253)); d = ImageDraw.Draw(F)
            for t in (0, 5, 10, 20, 30, 40, 50): d.text((4, y - 5 + (248 - (t + 2) * 4 if v > 0 else (t + 2) * 4)), str(t), fill=(255, 255, 0))
            for m in range(-(-r * R // 50) * 50, min((r + 1) * R, w), 50): d.line([(x := 40 + (m - r * R) * 3, y), (x, y + 16)], fill=(255, 255, 0)); d.text((x + 2, y + 3), str(m), fill=(255, 255, 0))
    for k, F in enumerate(fogli): F.save(f'muri-laser-{k}.png')


A.mosaico, A.seme, A.bordi = mosaico, seme, bordi

if __name__ == '__main__':
    azione, cartella = (sys.argv + ['', ''])[1:3]; AZIONI = {'scarica': scarica, 'linea': A.linea, 'lati': A.lati, 'strisce': A.strisce, 'muri': muri, 'controlla': controlla}
    if azione not in AZIONI or not cartella: sys.exit('uso: python scripts/brandshatch.py scarica|linea|lati|strisce|muri|controlla <cartella>')
    os.makedirs(cartella, exist_ok=True); os.chdir(cartella); AZIONI[azione](cartella)
