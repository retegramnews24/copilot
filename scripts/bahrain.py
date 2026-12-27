# Binotto GT: Bahrain, il circuito di Sakhir (docs/binotto-gt.md, «Bahrain»). Scrive public/binotto-gt/bahrain.js e il disegno
# per terra public/binotto-gt/models/bahrain-fuori.png, misurati su dati aperti:
#   - foto dal satellite Satellogic EarthView, 30 novembre 2022, 1 m a punto, CC BY 4.0 (archivio AWS `satellogic-earthview`);
#   - quote e traguardo dalle posizioni delle Formula 1 del 2024 (TracingInsights, licenza MIT: scripts/quote-piste.mjs).
# Le funzioni sono quelle di scripts/austin.py; qui c'è solo quello che cambia. Serve Python 3 con numpy, scipy, pyproj,
# rasterio e pillow, e node. Uso, dalla cartella del repo:
#   python scripts/bahrain.py scarica <cartella>   (circa 30 MB)
#   python scripts/bahrain.py linea <cartella>     linea, larghezza e quote
#   python scripts/bahrain.py lati <cartella>      cordoli, muri, vie di fuga e disegno per terra: dopo ogni `linea`
#   python scripts/bahrain.py quote <cartella>     seconda fonte delle salite: il satellite Copernicus
#   python scripts/bahrain.py strisce <cartella>   la foto raddrizzata lungo il giro del gioco, per leggere a occhio cordoli e muri
#   poi: npm run stamp
# Coordinate: metri verso est e verso nord dall'angolo in basso a sinistra del riquadro (EPSG:32639).
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from urllib.request import urlretrieve
import numpy as np
from scipy.ndimage import gaussian_filter1d, uniform_filter1d
import austin as A

A.NOME, A.GIRO, A.TITOLO = 'bahrain', 5412, 'Bahrain, il circuito di Sakhir'
A.JS = os.path.join(A.RADICE, 'public/binotto-gt/bahrain.js'); A.PNG = os.path.join(A.RADICE, 'public/binotto-gt/models/bahrain-fuori.png')
A.FONTI = '''Misurato su una foto dal satellite a 1 m del 30 novembre 2022 (Satellogic EarthView,
// CC BY 4.0); quote dalle posizioni delle Formula 1 (TracingInsights, licenza MIT). Dati elaborati.'''
A.X0, A.X1, A.Y0, A.Y1 = 450696, 452232, 2878266, 2880570
A.PIEDE, A.PUNTO, A.GEOJSON = 1, 1, 'https://raw.githubusercontent.com/bacinger/f1-circuits/master/circuits/bh-2002.geojson'
SPOSTA = (8, 6)  # di quanto la mappa è spostata rispetto alla foto (est, nord): il posto in cui l'asfalto è più scuro e uguale
# metri dal primo punto della mappa al traguardo del cronometro: lo dicono i giri delle Formula 1 (scripts/quote-piste.mjs, entro
# una decina di metri) e torna col portale della partenza, che sulla foto è 246 m dopo come dicono le misure ufficiali
A.PARTENZA = -138
A.SALTA = []
A.LARGO = 1.5  # la larghezza dei cordoli a 1 m a punto non si misura: si vede tra 1 e 2 m
# inizio e fine dei cordoli, letti a occhio sulle strisce (due o tre metri d'errore): 1 sinistra, -1 destra. Nel gioco c'è solo il
# giro del Gran Premio, quindi mancano quelli dei raccordi con gli altri tracciati
A.CORDOLI = {
    1: [[576, 820], [971, 1047], [1423, 1489], [1562, 1662], [1780, 1828], [1943, 2054], [2134, 2222], [2267, 2395], [2577, 2655], [2697, 2714], [3410, 3455], [3572, 3643], [3915, 4089], [4137, 4331], [4787, 4886], [4923, 5137]],
    -1: [[694, 727], [829, 944], [1480, 1529], [1684, 1757], [1797, 1913], [2046, 2113], [2234, 2256], [2460, 2568], [2655, 2702], [2722, 2871], [3278, 3410], [3468, 3566], [3700, 3917], [4092, 4122], [4888, 4916]]
}
# i muri, letti a occhio sulle strisce (un metro d'errore): metro dal traguardo, distanza dal bordo della strada. Ai box è la facciata
A.MURO = {
    1: [0, 5.2, 205, 5.2, 208, 6.5, 445, 6.3, 450, 5.2, 553, 5, 558, 8.5, 600, 7, 690, 5, 697, 6, 700, 15, 704, 40, 707, 59, 724, 59, 762, 42, 795, 50, 815, 59, 832, 59, 850, 48, 870, 38, 885, 30, 900, 21, 915, 17, 917, 22, 985, 29, 990, 33, 1127, 9.5, 1130, 12, 1202, 11, 1345, 8, 1358, 10, 1489, 6.5, 1497, 10, 1503, 25, 1507, 59, 1525, 59, 1535, 45, 1552, 28, 1575, 19, 1595, 18.5, 1600, 40, 1605, 59, 1685, 59, 1690, 30, 1694, 27, 1697, 35, 1700, 59, 1790, 59, 1803, 33, 1853, 31, 1870, 38, 1883, 47, 1886, 59, 2123, 59, 2183, 35, 2205, 24, 2212, 28, 2230, 40, 2236, 59, 2253, 59, 2258, 50, 2275, 38, 2296, 28, 2404, 9, 2425, 8, 2432, 13, 2584, 13, 2600, 16, 2677, 12, 2682, 20, 2690, 55, 2730, 55, 2738, 20, 2744, 13, 2800, 15, 2850, 11, 2900, 4.5, 2906, 12, 3005, 11, 3070, 10, 3450, 10, 3456, 15, 3600, 14, 3625, 11.5, 3630, 17, 3703, 10, 3710, 11, 3750, 19, 3787, 38, 3820, 58, 3920, 57, 4027, 45, 4035, 59, 4107, 59, 4118, 48, 4150, 46, 4208, 49, 4348, 13, 4352, 16, 4400, 11, 4470, 5, 4485, 9.5, 4608, 4.5, 4622, 9.5, 4680, 7, 4810, 6, 4887, 5.5, 4900, 22, 4908, 59, 4967, 59, 5006, 35, 5063, 20, 5117, 8.5, 5137, 7, 5140, 10, 5163, 7, 5377, 5.2, 5412, 5.2],
    -1: [0, 11.8, 345, 11.8, 400, 10.5, 450, 8.5, 500, 6.5, 540, 7.5, 570, 12, 601, 15, 615, 35, 625, 50, 640, 59, 780, 59, 795, 50, 803, 20, 807, 12, 814, 20, 851, 31, 884, 29, 917, 21, 945, 24, 963, 28, 997, 47, 1006, 43, 1017, 38, 1067, 17, 1124, 8, 1132, 11, 1202, 8, 1348, 5, 1358, 9.5, 1469, 6, 1476, 9, 1485, 18, 1490, 32, 1499, 20, 1505, 13, 1550, 14, 1570, 20, 1580, 22, 1635, 12, 1708, 5.5, 1711, 10.5, 1785, 17.5, 1792, 21, 1803, 42, 1820, 59, 1920, 59, 1956, 36, 1990, 28, 2020, 39, 2023, 49, 2070, 57, 2156, 57, 2213, 26, 2233, 26, 2238, 40, 2262, 25, 2272, 12, 2277, 4.5, 2350, 6, 2404, 4.5, 2435, 5, 2438, 11, 2588, 6, 2590, 10, 2617, 23, 2653, 58, 2705, 59, 2717, 20, 2757, 17, 2787, 12.5, 2804, 11, 3005, 9.5, 3411, 9.5, 3421, 14, 3435, 34, 3441, 57, 3535, 59, 3607, 40, 3667, 21, 3670, 18.5, 3707, 17.5, 3917, 11, 3920, 14, 4017, 9, 4020, 13, 4090, 21, 4127, 19, 4170, 8.5, 4174, 11, 4208, 10, 4315, 9, 4325, 11.5, 4471, 8, 4475, 11, 4618, 7, 4625, 11.5, 4721, 5, 4810, 7, 4825, 9, 4840, 10, 4877, 32, 4890, 34, 4900, 31, 4920, 37, 4937, 21, 4950, 12, 4970, 14, 5010, 12, 5087, 5, 5123, 3.8, 5130, 8, 5200, 7.5, 5277, 8, 5303, 11, 5340, 11.8, 5412, 11.8]
}
# la ghiaia all'uscita della curva 4 (note della FIA; allungata nel 2025): dalla foto non si distingue dalla vernice color sabbia,
# quindi il contorno è a occhio: la parte chiara tra il cordolo e l'asfalto della via di fuga
A.GHIAIA = {1: [[(1560, 2.8), (1662, 2.8), (1692, 1), (1692, 25), (1640, 25), (1560, 8)]], -1: []}
# colori della foto → colore nel gioco. Le fasce color sabbia sono fondo duro dipinto (ci sono sopra i murali), non sabbia
A.TINTE = {
    'asfalto': ([[123, 120, 122], [114, 108, 118], [147, 130, 132], [161, 148, 139]], '#828084', 1),
    'sabbia': ([[255, 0, 255]], '#bfa578', 2),  # solo dentro i contorni di A.GHIAIA
    'scuro': ([[91, 92, 108], [67, 72, 97], [52, 56, 84]], '#5e6069', 1),
    'bianco': ([[250, 246, 240]], '#eceae4', 1),
    'rosso': ([[232, 111, 125], [235, 90, 105]], '#d8445a', 1),
    'vinaccia': ([[161, 114, 125], [182, 102, 118]], '#a4556a', 1),
    'arancio': ([[234, 185, 152], [236, 172, 140]], '#efb684', 1),
    'corallo': ([[224, 158, 153]], '#e89a86', 1),
    'azzurro': ([[139, 172, 197], [130, 165, 200]], '#7badd6', 1),
    'blu': ([[122, 141, 162]], '#6f87a8', 1),
    'petrolio': ([[115, 153, 166], [95, 130, 145]], '#5f9aa6', 1),
    'acqua': ([[143, 197, 191]], '#84ccbe', 1),
    'verde': ([[86, 101, 104], [80, 112, 104]], '#5a8068', 1),  # asfalto dipinto di verde, tra le curve 1 e 2 e alla 14
    'cemento': ([[229, 200, 176], [229, 207, 175], [209, 189, 166], [191, 170, 158]], '#dcc7a0', 1),
    'erba': ([[46, 69, 80], [40, 66, 66], [58, 82, 82]], '#437a45', 0),
    'ombra': ([[36, 38, 58]], '#5e6069', 0)
}
A.FORZA = [(-1, 5330, 5412, 0, 0.7, 'rosso'), (-1, 0, 350, 0, 0.7, 'rosso'), (-1, 5330, 5412, 0.7, 60, 'asfalto'), (-1, 0, 350, 0.7, 60, 'asfalto')]
A.BOX = (262, 535, -1)
ARCHIVIO = 'https://satellogic-earthview.s3.us-west-2.amazonaws.com/data/tif/zone%3D39N/'


def scarica(_):
    os.makedirs('foto', exist_ok=True); lavori = [(A.GEOJSON, 'giro.geojson')]
    for x in range(A.X0, A.X1, 384):
        for y in range(A.Y0 + 384, A.Y1 + 1, 384):
            n = f'20221130_065256_SN11_39N_{x}_{y}_TOA.tif'; lavori.append((f'{ARCHIVIO}region%3D{x}_{y}/date%3D2022-11-30/{n}', f'foto/{x}_{y}.tif'))
    with ThreadPoolExecutor(8) as ex: list(ex.map(lambda a: os.path.exists(a[1]) or urlretrieve(*a), lavori))


def mosaico(_):
    if os.path.exists('foto.npy'): return np.load('foto.npy')
    import rasterio
    M = np.zeros((3, A.Y1 - A.Y0, A.X1 - A.X0), 'u1')
    for f in os.listdir('foto'):
        x, y = map(int, f[:-4].split('_'))
        with rasterio.open('foto/' + f) as s: a = s.read((1, 2, 3)).astype(float)
        M[:, A.Y1 - y:A.Y1 - y + 384, x - A.X0:x - A.X0 + 384] = np.clip((a - 1500) / 2900, 0, 1) ** 0.75 * 255  # rosso, verde e blu, schiariti
    np.save('foto.npy', M); return M


def seme():
    from pyproj import Transformer
    from scipy.interpolate import CubicSpline
    P = np.array(json.load(open('giro.geojson'))['features'][0]['geometry']['coordinates'])
    x, y = Transformer.from_crs(4326, 32639, always_xy=True).transform(P[:, 0], P[:, 1]); L = np.c_[x - A.X0, y - A.Y0] + SPOSTA
    if np.hypot(*(L[0] - L[-1])) < 1: L = L[:-1]
    Q = np.vstack([L, L[:1]]); d = np.r_[0, np.cumsum(np.sqrt(np.hypot(*np.diff(Q, axis=0).T)))]
    return A.passo(CubicSpline(d, Q, bc_type='periodic')(np.linspace(0, d[-1], 6000, endpoint=False)), 1)


# il rettilineo d'arrivo: accanto alla pista c'è altro asfalto (box) e una fascia verde scura, e lì il bordo sono le righe
# bianche. Sulla foto raddrizzata sono due rette: quella di sinistra misurata a 4,94 m + 0,28 cm al metro dalla retta tra i due
# punti qui sotto (metri verso est e verso nord dall'angolo), quella di destra a 14,1 m. Prima della curva 1, dove si aggiunge
# l'uscita dei box, si allarga piano: [metro lungo la retta, riga di sinistra, riga di destra]
RETTA, RIGHE = ((314.2, 578.4), (357.93, 1553.2)), [(60, 5.11, -8.99), (830, 7.26, -6.84), (890, 7.9, -6.8), (935, 8.1, -6.8)]


CURVA4 = (1125, 1453)  # qui la pista si apre fino a una ventina di metri: il bordo si cerca più in là


# i bordi: a 1 m a punto la riga bianca è solo un velo, ma fuori dalla riga c'è quasi sempre vernice chiara o un cordolo. Il
# bordo è dove la luce sale di più, continuo lungo il giro (programmazione dinamica); poi si affina a metà salita, e dove c'è un
# cordolo (blocchi chiari e scuri alternati) il bordo è 0,7 m prima del suo mezzo
def bordi(F, L, _=()):
    P = 0.25; LAT = np.arange(-20, 20 + 1e-6, P); z = len(LAT) // 2; lo, hi = 5.0, 17.0
    largo = np.hypot(*(L - CURVA4).T) < 75
    S = A.leggi(F, L[:, None] + A.normali(L)[:, None] * LAT[None, :, None], 1, 3).mean(2)
    onda = np.sqrt(uniform_filter1d((S - uniform_filter1d(S, 7, axis=0, mode='wrap')) ** 2, 11, axis=0, mode='wrap'))
    S = uniform_filter1d(S, 9, axis=0, mode='wrap'); asf = np.median(S[:, z - 12:z + 13], 1)[:, None]; esce = []; d = np.arange(z + 1) * P
    for v in (1, -1):
        r = gaussian_filter1d(S[:, ::v][:, z:] - asf, 1.5, axis=1); g = np.clip(np.gradient(r, P, axis=1)[:, int(lo / P):int(hi / P)], 0, 14); n, m = g.shape; g[np.ix_(~largo, np.arange(m) * P + lo > 11.5)] = -9
        C = g[0]; B = np.zeros((2 * n, m), int)
        for i in range(1, 2 * n):
            o = np.stack([np.r_[-1e9, C[:-1]] - 2, C, np.r_[C[1:], -1e9] - 2]); B[i] = o.argmax(0) - 1; C = o.max(0) + g[i % n]
        j = int(C.argmax()); w = np.zeros(2 * n, int)
        for i in range(2 * n - 1, -1, -1): w[i] = j; j += B[i][j]
        w = np.r_[w[n:n + n // 2], w[n // 2:n]]; b = lo + w * P
        for i in range(n):  # metà salita tra l'asfalto e il chiaro che c'è subito fuori
            q = (d > b[i] - 1.5) & (d < b[i] + 2); x, y = d[q], r[i, q]; k = y[x < b[i] + 1.75].argmax(); basso = y[:k + 1].min(); su = np.flatnonzero(y[:k + 1] > (basso + y[k]) / 2)
            if y[k] - basso > 12: b[i] = x[su[0]]
        o = onda[:, ::v][:, z:]
        for i in range(n):
            q = np.flatnonzero((d > b[i] - 3.4) & (d < b[i] + 1.7)); k = q[o[i, q].argmax()]
            if o[i, k] > 13 and q[0] < k < q[-1]: b[i] = d[k] - 0.7
        esce.append(A.median_filter(b, 13, mode='wrap'))
    p, q = np.array(RETTA); u = (q - p) / np.hypot(*(q - p)); n = np.array([-u[1], u[0]]); e = L - p; lungo, lato = e @ u, e @ n; T = np.array(RIGHE).T
    qui = (lungo > T[0, 0]) & (lungo < T[0, -1]) & (np.abs(lato) < 12); return np.where(qui, np.interp(lungo, T[0], T[1]) - lato, esce[0]), np.where(qui, lato - np.interp(lungo, T[0], T[2]), esce[1])


def linea(_):
    A.linea(_)  # (quota zero), poi le quote vere: serve la pista già nel gioco
    r = subprocess.run(['node', os.path.join(A.RADICE, 'scripts/quote-piste.mjs'), A.NOME, '--numeri'], capture_output=True, text=True, check=True).stdout
    print(r.split('NUMERI')[0]); D = json.load(open(A.NOME + '.json')); D['quote'] = json.loads(r.split('NUMERI ')[1]); A.scrivi(D); json.dump(D, open(A.NOME + '.json', 'w'))


def quote(_):
    # il satellite Copernicus (radar, un punto ogni 30 m) lungo il giro del gioco: un'altra fonte, indipendente dalle auto
    from PIL import Image
    from pyproj import Transformer
    Image.MAX_IMAGE_PIXELS = None; f = 'Copernicus_DSM_COG_10_N26_00_E050_00_DEM'
    if not os.path.exists('cop.tif'): urlretrieve(f'https://copernicus-dem-30m.s3.eu-central-1.amazonaws.com/{f}/{f}.tif', 'cop.tif')
    M = np.array(Image.open('cop.tif')); L = np.load('linea.npy'); _, porta = A.gioco(L)
    P = np.array(A.nodo("const p = (await U(process.argv[1])).pistaDa(process.argv[2]);process.stdout.write(JSON.stringify(p.punti.map(q => [q.x, q.z, q.y])));", A.NOME)); Q = porta(P[:, 0], P[:, 1])
    lon, lat = Transformer.from_crs(32639, 4326, always_xy=True).transform(A.X0 + Q[:, 0] - SPOSTA[0], A.Y0 + Q[:, 1] - SPOSTA[1]); n = len(M)
    h = A.map_coordinates(M, [(27 - lat) * n, (lon - 50) * M.shape[1]], order=1); e = (h - np.median(h)) - (P[:, 2] - np.median(P[:, 2])); h2 = A.liscia(h, 12)
    print(f'Copernicus: quota mediana {np.median(h):.1f}, dislivello {np.ptp(h):.1f} m (lisciato {np.ptp(h2):.1f}) contro {np.ptp(P[:, 2]):.1f}; scarto', np.percentile(np.abs(e), [50, 90, 100]).round(1), 'm; somiglianza', round(np.corrcoef(h, P[:, 2])[0, 1], 3))


def strisce(_):
    # due file per lato lungo il giro del gioco: `cordoli-N.png` (±16 m, 5 punti al metro) e `muri-N.png` (60 m dal bordo, 3 al metro)
    from PIL import Image, ImageDraw
    F = mosaico(''); L = np.load('linea.npy'); D, porta = A.gioco(L); P = D['P']; n = len(P); I = lambda j, s: np.interp(s / D['passo'], np.arange(n + 1), np.r_[P[:, j], P[0, j]])
    for nome, z, dentro, fuori, righe in (('cordoli', 5, 4, 12, 16), ('muri', 3, 2, 60, 9)):
        s = np.arange(0, D['L'], 1 / z); d = np.arange(fuori, -dentro, -1 / z); pezzi = []
        for v in (1, -1):
            l = v * (I(4, s)[:, None] + d[None]); S = A.leggi(F, porta(I(0, s)[:, None] + I(2, s)[:, None] * l, I(1, s)[:, None] + I(3, s)[:, None] * l), 1, 3).astype('u1').transpose(1, 0, 2)
            im = Image.fromarray(S if v > 0 else S[::-1]); G = ImageDraw.Draw(im); bordo = lambda m: (fuori - m) * z if v > 0 else (dentro + m) * z
            for m in range(0, int(D['L']), 10):
                G.line([(m * z, bordo(0)), (m * z, bordo(-1.5 if m % 50 else -3))], fill=(255, 255, 0))
                if m % 50 == 0: G.text((m * z + 2, bordo(-2) - 5), str(m), fill=(255, 255, 0))
            for m in range(10, fuori, 10):
                for q in range(0, int(D['L']), 50): G.line([(q * z, bordo(m)), (q * z + 6, bordo(m))], fill=(0, 255, 255))
            pezzi.append(im)
        w = int(D['L'] / righe * z) + 1; h = pezzi[0].height; per = 4 if nome == 'cordoli' else 3
        for g in range(righe // per):
            T = Image.new('RGB', (w, per * (2 * h + 6)))
            for k in range(per):
                for q, im in enumerate(pezzi): T.paste(im.crop(((g * per + k) * w, 0, (g * per + k + 1) * w, h)), (0, k * (2 * h + 6) + q * h))
            T.save(f'{nome}-{g}.png'); print(nome, g, T.size)


A.mosaico, A.seme, A.bordi, A.suolo = mosaico, seme, bordi, lambda P, porta: np.zeros(len(P))

if __name__ == '__main__':
    azione, cartella = (sys.argv + ['', ''])[1:3]
    if azione not in ('scarica', 'linea', 'lati', 'quote', 'strisce') or not cartella: sys.exit('uso: python scripts/bahrain.py scarica|linea|lati|quote|strisce <cartella>')
    os.makedirs(cartella, exist_ok=True); os.chdir(cartella); {'scarica': scarica, 'linea': linea, 'lati': A.lati, 'quote': quote, 'strisce': strisce}[azione](cartella)
