# Binotto GT: Austin, il Circuit of the Americas (docs/binotto-gt.md, «Austin»). Scrive public/binotto-gt/austin.js e il
# disegno per terra public/binotto-gt/models/austin-fuori.png, misurati su dati pubblici del Texas (TxGIO, ex TNRIS):
#   - foto aeree StratMap del 3 e 4 gennaio 2021 a 15 cm, pubblico dominio;
#   - rilievo laser StratMap 2021 (terreno, un punto ogni 30 cm), nessuna restrizione.
# Serve Python 3 con numpy, scipy, pyproj, rasterio e pillow, e node. Uso, dalla cartella del repo:
#   python scripts/austin.py scarica <cartella>   (circa 1,1 GB)
#   python scripts/austin.py linea <cartella>     linea, larghezza e quote
#   python scripts/austin.py lati <cartella>      cordoli, muri, vie di fuga e disegno per terra: dopo ogni `linea`
#   poi: npm run stamp
# Coordinate: metri verso est e verso nord dall'angolo del riquadro delle foto (EPSG:6578, piedi americani).
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from urllib.request import urlretrieve
import numpy as np
from scipy.ndimage import gaussian_filter1d, map_coordinates, median_filter, uniform_filter, uniform_filter1d, label, distance_transform_edt

# scripts/fuji.py e bahrain.py usano queste stesse funzioni e cambiano i valori qui sotto coi suoi
NOME, GIRO, TITOLO = 'austin', 5513, 'Austin, il Circuit of the Americas'
CAPITOLO = None  # nome del capitolo nel documento, se non è NOME con la maiuscola
RADICE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JS = os.path.join(RADICE, 'public/binotto-gt/austin.js')
PNG = os.path.join(RADICE, 'public/binotto-gt/models/austin-fuori.png')
ARCHIVIO = 'https://tnris-data-warehouse.s3.us-east-1.amazonaws.com/LCD/collection/'
FOTO = {'3097514d1': '20210104', '3097514d2': '20210103', '3097514d3': '20210104', '3097514d4': '20210103', '3097592b1': '20210103', '3097592b2': '20210103'}
PIEDE = 1200 / 3937
X0, X1, Y0, Y1 = 3145939, 3153703, 10020460, 10025781  # riquadro, in piedi
PUNTO, PUNTO_QUOTE = 0.5, 1.0  # lato di un punto della foto e del rilievo, nelle unità delle loro coordinate (qui piedi)
BOX = (400, 95, 1)  # metri prima e dopo la partenza con la corsia dei box, e da che lato (1 sinistra)
GRADINO = 3  # metri: di quanto si può spostare al massimo la barriera in due metri di pista
LARGO = None  # larghezza dei cordoli, se la foto non basta a misurarla
GHIAIA = {}  # dove la ghiaia ha quasi il colore dell'erba secca: contorni a mano, lato: [[metro, distanza dal bordo], ...]
GHIAIA_TUTTA = False  # (dentro quei contorni è tutto ghiaia, qualunque colore legga il computer)
GHIAIA_LETTA = False  # (dentro quei contorni è ghiaia solo dove la legge il computer; fuori mai)
VERDE_FUORI = False  # (dietro ai muri lo scuro è bosco in ombra, non asfalto: lì diventa erba)
PARTENZA = -21.5  # metri dal primo punto della mappa alla riga di partenza, letta sulla foto
# dove il bordo va dietro a una strada di servizio: [lato, da, a (metri dalla riga di partenza)], si tira dritto
SALTA = [(1, 1352, 1402), (1, 165, 300)]
# metri di un punto del disegno per terra, metri di lato, metri di pista per ogni riga del disegno
PX, FONDO, RIGA = 0.35, 60.0, 1430
# i muri di cemento, letti a occhio sulla foto raddrizzata (circa un metro d'errore): metro dalla partenza, distanza dal bordo
# della strada. Dentro i tornanti non c'è muro: vale lo spazio libero. Ai box è la facciata
MURO = {
    1: [0, 22, 88, 22, 95, 14, 230, 13, 255, 10, 305, 9, 311, 14, 408, 16, 418, 11, 440, 11, 535, 12, 560, 17, 590, 30, 610, 50, 616, 55, 640, 46, 665, 42, 690, 40, 720, 36, 760, 30, 790, 24, 815, 21, 855, 26, 880, 25, 900, 22, 930, 16, 950, 11, 965, 10, 975, 12, 990, 20, 1005, 35, 1015, 43, 1040, 46, 1090, 46, 1105, 42, 1130, 33, 1150, 24, 1165, 22, 1180, 24, 1200, 33, 1215, 48, 1225, 56, 1240, 52, 1265, 54, 1280, 58, 1320, 54, 1425, 55, 1455, 58, 1470, 40, 1485, 20, 1500, 13, 1540, 12, 1560, 17, 1575, 30, 1583, 38, 1600, 34, 1620, 30, 1650, 34, 1670, 40, 1690, 41, 1700, 46, 1715, 30, 1730, 14, 1745, 8, 1770, 6, 1955, 6, 1970, 9, 1985, 6.5, 2070, 5, 2245, 5, 2255, 10, 2262, 14, 2328, 16, 2340, 8, 2360, 6, 2480, 5, 2580, 4, 3085, 4, 3100, 6, 3113, 17, 3197, 5, 3260, 4, 3360, 4, 3440, 6, 3450, 14, 3520, 17, 3600, 15, 3640, 13, 3690, 14, 3700, 20, 3712, 40, 3725, 28, 3740, 25, 3790, 24, 3805, 22, 3870, 15, 3885, 16, 3900, 28, 3910, 34, 4060, 34, 4068, 18, 4075, 14, 4140, 12, 4190, 14, 4200, 16, 4215, 28, 4235, 45, 4240, 48, 4330, 50, 4350, 52, 4400, 49, 4450, 55, 4530, 57, 4640, 58, 4670, 50, 4700, 30, 4720, 16, 4728, 18, 4760, 19, 4790, 13, 4840, 9, 4880, 6, 4975, 5, 4990, 9, 5000, 20, 5095, 34, 5115, 22, 5130, 16, 5200, 15, 5210, 22, 5513, 22],
    -1: [0, 5, 75, 5, 88, 11, 320, 10, 335, 13, 345, 30, 353, 55, 362, 55, 370, 35, 380, 28, 400, 25, 440, 19, 465, 17, 520, 14, 600, 13, 835, 12, 860, 14, 880, 20, 895, 33, 905, 44, 930, 52, 960, 54, 990, 54, 1010, 46, 1030, 32, 1045, 26, 1065, 27, 1080, 38, 1090, 45, 1150, 46, 1180, 43, 1205, 32, 1220, 22, 1240, 15, 1280, 9, 1312, 6, 1320, 10, 1410, 9, 1422, 14, 1435, 28, 1446, 47, 1480, 44, 1540, 36, 1580, 31, 1590, 37, 1660, 37, 1672, 28, 1680, 17, 1705, 25, 1740, 24, 1790, 15, 1805, 12, 1812, 15, 1840, 13, 1870, 12, 1885, 14, 1900, 26, 1906, 34, 1930, 34, 2000, 31, 2088, 27, 2140, 17, 2160, 13, 2260, 13, 2272, 20, 2280, 35, 2286, 58, 2292, 58, 2298, 40, 2305, 27, 2320, 22, 2350, 21, 2380, 18, 2440, 13, 2500, 9, 2560, 6, 2760, 6, 3040, 7, 3075, 8, 3100, 11, 3440, 12, 3470, 14, 3480, 30, 3490, 58, 3498, 58, 3506, 40, 3520, 32, 3560, 26, 3590, 17, 3610, 11, 3625, 9, 3635, 12, 3642, 34, 3844, 34, 3860, 22, 3880, 15, 3925, 12, 3950, 20, 3970, 27, 3990, 34, 3997, 44, 4003, 33, 4010, 22, 4030, 20, 4140, 9, 4190, 7, 4205, 9, 4300, 11, 4360, 7, 4420, 7, 4460, 13, 4510, 15, 4560, 9, 4610, 7.5, 4625, 12, 4740, 13, 4755, 22, 4765, 40, 4770, 58, 4790, 58, 4830, 52, 4880, 38, 4930, 20, 4960, 16, 4975, 13, 5035, 12, 5045, 20, 5055, 48, 5062, 50, 5072, 44, 5080, 34, 5140, 20, 5170, 11, 5200, 6, 5220, 4, 5513, 5]
}
# colori della foto → colore nel gioco (1: ci si guida come sull'asfalto, 2: ghiaia, 0: erba)
TINTE = {
    'asfalto': ([[172, 168, 163], [150, 147, 145]], '#9a9893', 1),
    'sabbia': ([[190, 180, 162], [200, 192, 176], [178, 169, 152]], '#b3a992', 2),  # la ghiaia: color sabbia, rastrellata, coi solchi di chi ci è finito
    'scuro': ([[98, 97, 98], [118, 116, 116]], '#6f7072', 1),
    'bianco': ([[235, 235, 233], [215, 214, 212]], '#eceae4', 1),
    'rosso': ([[205, 70, 62], [190, 88, 84], [205, 120, 118], [216, 142, 134]], '#c8453c', 1),
    'blu': ([[62, 64, 128], [80, 100, 165]], '#383c86', 1),
    'azzurro': ([[90, 140, 172], [120, 155, 175]], '#5a92b8', 1),
    'giallo': ([[222, 214, 74]], '#e4d646', 1),
    'verde': ([[84, 160, 130], [70, 140, 115]], '#4a9f80', 1),
    'erba': ([[118, 104, 84], [136, 122, 98], [98, 90, 66], [84, 78, 60]], '#54903e', 0),
    'cemento': ([[255, 0, 255]], '#c4c0b4', 1),  # le piazzole dei box: stesso colore della ghiaia, le mette solo la riga qui sotto
    'ombra': ([[40, 40, 52], [58, 56, 66]], '#6f7072', 0)
}
# all'ombra della tribuna i colori non si leggono: [lato, da, a, da d, a d, colore]
FORZA = [(-1, 5215, 5420, 0, 2.2, 'rosso'), (-1, 5215, 5420, 2.2, 60, 'asfalto')]
# inizio e fine dei cordoli, letti a occhio sulla foto raddrizzata (un paio di metri d'errore); la larghezza la misura lo script.
# I cordoli delle strade di servizio non ci sono
CORDOLI = {
    1: [[325, 397], [476, 552], [677, 784], [854, 903], [1010, 1112], [1292, 1356], [1400, 1447], [1655, 1708], [1862, 1906], [2257, 2326], [2488, 2624], [3466, 3522], [3607, 3702], [3740, 3795], [3846, 3896], [3935, 4033], [4117, 4187], [4251, 4385], [4560, 4632], [4732, 4786], [5008, 5103]],
    -1: [[85, 340], [417, 463], [523, 682], [752, 836], [940, 1015], [1100, 1300], [1356, 1407], [1445, 1528], [1560, 1650], [1708, 1870], [1909, 2258], [2315, 2470], [3020, 3112], [3210, 3476], [3540, 3632], [3684, 3750], [3778, 3832], [3894, 3995], [4008, 4112], [4192, 4334], [4390, 4552], [4644, 4713], [4778, 5036], [5072, 5205]]
}
FONTI = '''Tutto misurato sulle foto aeree a 15 cm e sul rilievo laser del 2021 dello stato del Texas (TxGIO,
// StratMap, pubblico dominio), dati elaborati.'''
GEOJSON = 'https://raw.githubusercontent.com/bacinger/f1-circuits/master/circuits/us-2012.geojson'  # solo per cominciare


def scarica(_):
    lavori = [(GEOJSON, 'cota.geojson')]
    for q, giorno in FOTO.items():
        lavori.append((f'{ARCHIVIO}stratmap-2021-nccir-6in-12in-caparea-brazos-kerr/items/nccir/stratmap-2021-nccir-6in-caparea-brazos-kerr_{q}_{giorno}.jp2', f'foto/{q}.jp2'))
        if q != '3097592b1': lavori.append((f'{ARCHIVIO}stratmap-2021-28cm-50cm-bexar-travis/items/dem/stratmap-2021-1ft-bexar-travis_{q}.tif', f'dem/{q}.tif'))
    for d in ('foto', 'dem'): os.makedirs(d, exist_ok=True)
    with ThreadPoolExecutor(6) as ex: list(ex.map(lambda a: os.path.exists(a[1]) or urlretrieve(*a), lavori))


# foto e rilievo in due riquadri soli
def mosaico(nome):
    if os.path.exists(nome + '.npy'): return np.load(nome + '.npy')
    import glob, rasterio
    r, bande = (0.5, 4) if nome == 'foto' else (1.0, 1)
    M = np.full((bande, round((Y1 - Y0) / r), round((X1 - X0) / r)), 0 if bande == 4 else np.nan, 'u1' if bande == 4 else 'f4')
    for f in sorted(glob.glob(nome + '/*.*')):
        with rasterio.open(f) as s:
            b = s.bounds; x0, x1, y0, y1 = max(X0, b.left), min(X1, b.right), max(Y0, b.bottom), min(Y1, b.top)
            if x1 <= x0 or y1 <= y0: continue
            A = s.read(window=((round((b.top - y1) / r), round((b.top - y0) / r)), (round((x0 - b.left) / r), round((x1 - b.left) / r))))
        D = M[:, round((Y1 - y1) / r):, round((x0 - X0) / r):][:, :A.shape[1], :A.shape[2]]; A = A[:, :D.shape[1], :D.shape[2]]
        ok = (A != 0).any(0) if bande == 4 else A[0] > -999; D[:, ok] = A[:, ok]
    np.save(nome + '.npy', M); return M


def leggi(M, P, passo, bande):
    r = (Y1 - Y0 - P[..., 1] / PIEDE) / passo - 0.5; c = P[..., 0] / PIEDE / passo - 0.5
    return np.stack([map_coordinates(M[b], [r, c], order=1, mode='nearest') for b in range(bande)], -1).astype('f4')


def passo(L, m):
    Q = np.vstack([L, L[:1]]); d = np.r_[0, np.cumsum(np.hypot(*np.diff(Q, axis=0).T))]; t = np.arange(n := round(d[-1] / m)) * d[-1] / n
    return np.c_[np.interp(t, d, Q[:, 0]), np.interp(t, d, Q[:, 1])]


def normali(L):
    t = np.roll(L, -1, 0) - np.roll(L, 1, 0); t = t / np.hypot(*t.T)[:, None]; return np.c_[-t[:, 1], t[:, 0]]  # verso sinistra


def lunga(L): return np.hypot(*(np.roll(L, -1, 0) - L).T).sum()
def liscia(v, s): return gaussian_filter1d(v, s, axis=0, mode='wrap')


def seme():
    from pyproj import Transformer
    from scipy.interpolate import CubicSpline
    P = np.array(json.load(open('cota.geojson'))['features'][0]['geometry']['coordinates'])
    x, y = Transformer.from_crs(4326, 6578, always_xy=True).transform(P[:, 0], P[:, 1]); L = np.c_[(x - X0) * PIEDE, (y - Y0) * PIEDE]
    if np.hypot(*(L[0] - L[-1])) < 1: L = L[:-1]
    Q = np.vstack([L, L[:1]]); d = np.r_[0, np.cumsum(np.sqrt(np.hypot(*np.diff(Q, axis=0).T)))]
    return passo(CubicSpline(d, Q, bc_type='periodic')(np.linspace(0, d[-1], 6000, endpoint=False)), 1)


# i bordi veri della strada: dal mezzo in fuori, il primo punto molto più chiaro (riga bianca) o colorato (cordolo) dell'asfalto
def bordi(F, L, salta=()):
    PX = 0.15; LAT = np.arange(-18, 18 + 1e-6, PX); z = len(LAT) // 2
    S = uniform_filter1d(leggi(F, L[:, None] + normali(L)[:, None] * LAT[None, :, None], PUNTO, 3), 3, axis=0)
    l = S.mean(2); sat = S.max(2) - S.min(2); asf = np.median(l[:, z - 18:z + 19], 1)[:, None]
    segno = (sat > 42) | (l > asf + 42) | ((l > asf + 28) & (l > 190) & (asf < 175)); esce = []; s = np.arange(len(L))
    for v in (1, -1):
        g = segno[:, ::v]; ok = g[:, z + 20:-2] & g[:, z + 21:-1] & g[:, z + 22:]
        b = np.where(ok.any(1), (ok.argmax(1) + 20) * PX, np.nan)
        for lato, da, a in salta:
            if lato == v: b[(s > da) & (s < a)] = np.nan
        o = np.isfinite(b); b = np.interp(s, s[o], b[o]); buono = np.abs(b - median_filter(b, 41, mode='wrap')) < 0.9
        esce.append(median_filter(np.interp(s, s[buono], b[buono]), 7, mode='wrap'))
    return esce


def nodo(codice, *a):
    return json.loads(subprocess.run(['node', '--input-type=module', '-e', "import { pathToFileURL } from 'node:url';const U = f => import(pathToFileURL(f).href);" + codice, os.path.join(RADICE, 'public/binotto-gt/circuiti.js'), *a], capture_output=True, text=True, check=True).stdout)


# la pista del gioco e come si passa dai suoi metri a quelli delle foto (giro, sposto, scala)
def gioco(L):
    D = nodo("const p = (await U(process.argv[1])).pistaDa(process.argv[2]);process.stdout.write(JSON.stringify({ L: p.lunghezza, passo: p.passo, P: p.punti.map(q => [q.x, q.z, q.sx, q.sz, q.mezza, q.liberoSx, q.liberoDx, q.curva]) }));", NOME)
    P = np.array(D['P']); a = P[:, 0] - 1j * P[:, 1]; Q = passo(L, 1); d = np.arange(len(P)) / len(P) * len(Q)
    b = np.interp(d, np.arange(len(Q) + 1), np.r_[Q[:, 0], Q[0, 0]]) + 1j * np.interp(d, np.arange(len(Q) + 1), np.r_[Q[:, 1], Q[0, 1]])
    for _ in range(8):  # poi col più vicino
        k = ((b - b.mean()) * np.conj(a - a.mean())).sum() / (np.abs(a - a.mean()) ** 2).sum(); q = b.mean() - k * a.mean(); z = k * a + q
        i = np.array([np.abs(Q[:, 0] + 1j * Q[:, 1] - v).argmin() for v in z]); n = normali(Q)[i]; e = z - (Q[i, 0] + 1j * Q[i, 1]); e = e.real * n[:, 0] + e.imag * n[:, 1]
        b = z - e * (n[:, 0] + 1j * n[:, 1])
    print('linea del gioco: scala', round(abs(k), 5), 'dal mezzo vero m', np.percentile(np.abs(e), [50, 95, 100]).round(2)); D['P'] = P
    return D, lambda x, z: np.stack([(w := k * (x - 1j * z) + q).real, w.imag], -1)


def scrivi(A):
    r = lambda v: json.dumps(v, separators=(',', ':'), default=lambda n: n.item()).replace('"', "'")
    open(JS, 'w', newline='\n', encoding='utf8').write(f'''// Binotto GT, {TITOLO} (docs/binotto-gt.md, «{CAPITOLO or NOME.capitalize()}»): file scritto da scripts/{NOME}.py, non si
// modifica a mano. {FONTI} linea: metri verso est e verso sud, dalla riga di partenza; larga: metri, a
// passo uguale lungo il giro; quote: centimetri sul mare, a passo uguale; cordoli come in cordoli-misure.js; fuori come in
// fuori-pista.js, per tutto il giro.
/* prettier-ignore */
export const {NOME.upper()} = {{
''' + ',\n'.join(f'  {k}: {r(v)}' for k, v in A.items()) + '\n};\n'); print('KB', os.path.getsize(JS) // 1024)


# i rettilinei tremolavano di qualche decimetro e diventavano curve finte: come a Le Mans, linea più liscia possibile vicino ai
# punti misurati, molto sui dritti e poco nelle curve
def stira(L):
    import lemans
    lemans.DRITTI = []; return passo(lemans.stira(passo(L, 2)), 1)


def lab(c):
    c = np.asarray(c, float) / 255; c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92) @ np.array([[0.4124, 0.2126, 0.0193], [0.3576, 0.7152, 0.1192], [0.1805, 0.0722, 0.9505]]) / [0.95, 1, 1.09]
    f = np.cbrt(np.maximum(c, 1e-4)); return np.stack([0.8 * (116 * f[..., 1] - 16), 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def lati(_):
    from PIL import Image
    import runpy
    dove = runpy.run_path(os.path.join(RADICE, 'scripts/cordoli-piste.py'), run_name='x')['dove']
    F = mosaico('foto'); L = np.load('linea.npy'); A = json.load(open(NOME + '.json')); A['cordoli'] = []; A.pop('fuori', None); scrivi(A)  # (senza lati: serve lo spazio libero)
    D, porta = gioco(L); P = D['P']; n = len(P); giro = D['L']; I = lambda j, s: np.interp(s / D['passo'], np.arange(n + 1), np.r_[P[:, j], P[0, j]])
    # i bordi veri rispetto alla linea del gioco, un valore al metro
    G = passo(porta(P[:, 0], P[:, 1]), 1); VERI = [liscia(b, 1.5) for b in bordi(F, G, [(l, a * len(G) / giro, b * len(G) / giro) for l, a, b in SALTA])]
    nomi = list(TINTE); rif = np.vstack([lab(TINTE[k][0]) for k in nomi]); chi = np.concatenate([[i] * len(TINTE[k][0]) for i, k in enumerate(nomi)])
    def striscia(lato, s, d):
        l = lato * (np.interp(s / giro * len(G), np.arange(len(G) + 1), np.r_[VERI[lato < 0], VERI[lato < 0][0]])[:, None] + d)
        return leggi(F, porta(I(0, s)[:, None] + I(2, s)[:, None] * l, I(1, s)[:, None] + I(3, s)[:, None] * l), PUNTO, 3)
    colonne = 4096; righe = int(np.ceil(giro / RIGA)); fogli = []; fuori = {'da': 0, 'a': round(giro), 'fondo': FONDO, 'disegno': f'{NOME}-fuori.png', 'riga': RIGA, 'righe': righe, 'lungo': colonne * PX}
    for lato, nome in ((1, 'sx'), (-1, 'dx')):
        s = np.arange(0, giro, 0.25); d = np.arange(0.1, 2.4, 0.1); S = striscia(lato, s, d); l = S.mean(2); bianco = ((l > 168) & (S.max(2) - S.min(2) < 45)).astype(float)
        m = (d > 0.35) & (d < 0.8); trovati = []
        for a, z in CORDOLI[lato]:
            i = np.arange(a * 4, z * 4); testa = bianco[i][:, m].mean(1) > 0.6  # quanto sono larghi i blocchi bianchi
            if LARGO: trovati.append([lato, a, z, LARGO]); continue
            trovati.append([lato, a, z, round(min(1.6, max(0.8, float(np.median(bianco[i][testa].sum(1) * 0.1)) + 0.1)), 2)])
        A['cordoli'] += trovati
        # disegno per terra
        d = np.arange(0, FONDO, PX) + PX / 2; foglio = []
        muro = lambda s: np.interp(s % giro / giro * GIRO, MURO[lato][::2], MURO[lato][1::2])
        for riga in range(righe):
            s = riga * RIGA + (np.arange(colonne) + 0.5) * PX; Q = lab(striscia(lato, s % giro, d)); q = np.zeros(Q.shape[:2], int)
            for v in range(0, colonne, 512): q[v:v + 512] = chi[((Q[v:v + 512, :, None] - rif) ** 2).sum(-1).argmin(-1)]
            conta = np.stack([uniform_filter((q == k).astype('f4'), (5, 3)) for k in range(len(nomi))]); conta[nomi.index('ombra')] *= 0.25; q = conta.argmax(0)
            # ombre dei muri e delle passerelle: il colore lì accanto, più vicino alla strada
            o = nomi.index('ombra')
            for j in range(q.shape[1]): q[:, j] = np.where(q[:, j] == o, q[:, j - 1] if j else 0, q[:, j])
            for k in range(len(nomi)):  # macchioline sotto i 5 metri quadri: il colore che hanno attorno
                pezzi, quante = label(q == k); area = np.bincount(pezzi.ravel())
                piccoli = (area < 5 / PX ** 2)[pezzi] & (pezzi > 0)
                if piccoli.any(): q = np.where(piccoli, q[tuple(distance_transform_edt(piccoli, return_distances=False, return_indices=True))], q)
            for lt, a, z, largo in A['cordoli']:  # sotto i cordoli, che li disegna il gioco, continua il colore dietro
                if lt == lato:
                    dentro = ((s - a) % giro) < z - a; j = int(np.ceil((largo + 0.15) / PX)); q[dentro, :j] = q[dentro, j:j + 1]
            q[:, 0] = np.where(np.isin(q[:, 0], [nomi.index('bianco')]), q[:, 1], q[:, 0])  # la riga bianca la disegna la strada
            if lato == BOX[2]:  # la corsia dei box la disegna il gioco: sotto, asfalto
                z = (s % giro > giro - BOX[0]) | (s % giro < BOX[1]); q[z] = np.where(np.isin(q[z], [nomi.index('erba'), nomi.index('scuro')]), 0, q[z]); q[z] = np.where(q[z] == nomi.index('sabbia'), nomi.index('cemento'), q[z])
            if GHIAIA:
                from matplotlib.path import Path
                g = np.zeros(q.shape, bool); punti = np.stack(np.meshgrid(s, d, indexing='ij'), -1).reshape(-1, 2)
                for giro_ in GHIAIA.get(lato, []): g |= Path(giro_).contains_points(punti).reshape(q.shape)
                sab, erb = nomi.index('sabbia'), nomi.index('erba'); letta = q == sab; q = np.where(q == sab, erb, q); q = np.where(g & letta if GHIAIA_LETTA else g & (GHIAIA_TUTTA | np.isin(q, [erb, nomi.index('cemento')])), sab, q)
            if VERDE_FUORI:  # (non tra le strisce dipinte delle altre varianti)
                strisce_ = uniform_filter(np.isin(q, [nomi.index('azzurro'), nomi.index('rosso')]).astype('f4'), 15) > 0.15
                q = np.where((d[None] > muro(s)[:, None] + 1.5) & (q == nomi.index('scuro')) & ~strisce_, nomi.index('erba'), q)
            for lt, a, z, x, y, k in FORZA:
                if lt == lato: q[np.ix_((s % giro >= a) & (s % giro <= z), (d >= x) & (d <= y))] = nomi.index(k)
            foglio.append(q)
        fogli.append(foglio)
        tipo = np.array([TINTE[k][2] for k in nomi]); fasce = {1: [], 2: []}; metri = np.arange(0, round(giro) + 1, 2.0)
        libero = np.interp(metri / D['passo'], np.arange(n + 1), np.r_[P[:, 5 if lato > 0 else 6], P[0, 5 if lato > 0 else 6]])
        M = np.minimum(np.minimum(muro(metri), libero), FONDO - 1); M = np.maximum(M, 3)
        for verso in (1, -1):  # niente gradini: al massimo un metro e mezzo per metro
            for h in range(2 * len(M)):
                i = verso * h % len(M); M[i] = min(M[i], M[(i - verso) % len(M)] + GRADINO)
        for h, m in enumerate(metri[::2]):
            riga = min(righe - 1, int(m // RIGA)); i = int((m - riga * RIGA) / PX)
            for che, elenco in fasce.items():
                r = (tipo[foglio[riga][max(0, i - 3):i + 4]] == che).mean(0) > 0.5
                r = np.r_[0, r & (d < M[2 * h] + 1), 0].astype(int); x = np.flatnonzero(np.diff(r))
                elenco.append([round(float(k * PX), 1) for a, z in zip(x[::2], x[1::2]) if (z - a) * PX >= che for k in (a, z)])
        fuori[nome] = {'da': 0, 'a': round(giro), 'muro': [round(float(v), 1) for v in M], 'gomme': [], 'verde': [], 'liscio': fasce[1], 'ghiaia': fasce[2]}
    A['cordoli'] = sorted(A['cordoli'], key=lambda q: q[1]); A['cordoli'] = [[*q, dove(P, D['passo'], q)] for q in A['cordoli']]
    print(len(A['cordoli']), 'cordoli, m', sum(q[2] - q[1] for q in A['cordoli']), 'larghi', np.percentile([q[3] for q in A['cordoli']] or [0], [0, 50, 100]))
    im = Image.fromarray(np.vstack([fogli[l][r].T for r in range(righe) for l in (0, 1)]).astype('u1'), 'P'); im.putpalette([int(TINTE[k][1][i:i + 2], 16) for k in nomi for i in (1, 3, 5)])
    im.save(PNG, optimize=True, bits=4); print(im.size, os.path.getsize(PNG) // 1024, 'KB'); A['fuori'] = fuori; scrivi(A)


# quota: la mediana dei 6 m in mezzo alla strada (a Bahrain il rilievo non c'è: scripts/bahrain.py la prende altrove)
def suolo(P, porta):
    return np.nanmedian([leggi(mosaico('dem'), porta(P[:, 0] + P[:, 2] * d, P[:, 1] + P[:, 3] * d), PUNTO_QUOTE, 1)[:, 0] * PIEDE for d in (-3, -1.5, 0, 1.5, 3)], 0)


def linea(_):
    F = mosaico('foto'); L = seme()
    for giro in range(6):
        L = passo(L, 1); a, b = bordi(F, L)
        if giro < 5: L = liscia(L + normali(L) * liscia((a - b) / 2, 3)[:, None], 2)
    L = np.roll(L, -(round(PARTENZA) % len(L)), 0)
    PRIMO = L[0].copy()
    for _ in range(3):
        a, b = bordi(F, L, SALTA); L = passo(liscia(L + normali(L) * liscia((a - b) / 2, 6)[:, None], 4), 1)
    L = stira(L); L = np.roll(L, -np.hypot(*(L - PRIMO).T).argmin(), 0)
    a, b = bordi(F, L, SALTA); w = liscia(a + b, 4); print('lunga', round(lunga(L), 1), 'm, vera', GIRO, '; larga m', np.percentile(w, [0, 10, 50, 90, 100]).round(1))
    np.save('linea.npy', L); m8 = round(GIRO / 40) * 5; m = L - L[0]; k = np.arange(0, len(L), 5)
    A = {'linea': [[round(float(x), 2), round(float(-y), 2)] for x, y in m[k]], 'larga': [round(float(v), 1) for v in np.interp(np.arange(m8) / m8 * len(L), np.arange(len(L) + 1), np.r_[w, w[0]])], 'quote': [0] * 4, 'cordoli': []}
    scrivi(A)  # serve subito al gioco, per sapere dove passa davvero la sua linea
    D, porta = gioco(L); P = D['P']; n = len(P)
    H = suolo(P, porta)  # poi la curva morbida del gioco (quotaA in pista.js)
    quanti = round(D['L'] / 10); x = np.arange(n) / n * quanti; i = x.astype(int); f = x - i; g = 1 - f; B = np.zeros((n, quanti)); W = np.ones(n)
    for j, v in zip((-1, 0, 1, 2), (g ** 3, 3 * f ** 3 - 6 * f * f + 4, 3 * g ** 3 - 6 * g * g + 4, f ** 3)): B[np.arange(n), (i + j) % quanti] += v / 6
    R = np.zeros((quanti, quanti))
    for j, v in enumerate((-1, 3, -3, 1)): R[np.arange(quanti), (np.arange(quanti) + j) % quanti] += v
    for _ in range(8):  # (ponti e passerelle non contano)
        q = np.linalg.solve(B.T @ (B * W[:, None]) + 4 * R.T @ R, B.T @ (W * H)); e = H - B @ q; W = 1 / (1 + (e / 0.25) ** 2) ** 2
    y = B @ q; p = np.gradient(y, D['passo']) * 100; print('quote', y.min().round(1), y.max().round(1), 'scarto', np.percentile(np.abs(e), [50, 95, 100]).round(2), 'pendenza %', p.min().round(1), 'a', round(p.argmin() * D['passo']), ',', p.max().round(1), 'a', round(p.argmax() * D['passo']))
    A['quote'] = [round(float(v) * 100) for v in q]; scrivi(A); json.dump(A, open(NOME + '.json', 'w'))


def strisce(_):
    # due file per lato lungo il giro del gioco: `cordoli-N.png` (±16 m, 5 punti al metro) e `muri-N.png` (60 m dal bordo, 3 al metro)
    from PIL import Image, ImageDraw
    F = mosaico('foto'); L = np.load('linea.npy'); D, porta = gioco(L); P = D['P']; n = len(P); I = lambda j, s: np.interp(s / D['passo'], np.arange(n + 1), np.r_[P[:, j], P[0, j]])
    for nome, z, dentro, fuori, righe in (('cordoli', 5, 4, 12, 16), ('muri', 3, 2, 60, 9)):
        s = np.arange(0, D['L'], 1 / z); d = np.arange(fuori, -dentro, -1 / z); pezzi = []
        for v in (1, -1):
            l = v * (I(4, s)[:, None] + d[None]); S = leggi(F, porta(I(0, s)[:, None] + I(2, s)[:, None] * l, I(1, s)[:, None] + I(3, s)[:, None] * l), PUNTO, 3).astype('u1').transpose(1, 0, 2)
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


if __name__ == '__main__':
    azione, cartella = (sys.argv + ['', ''])[1:3]
    if azione not in ('scarica', 'linea', 'lati') or not cartella: sys.exit('uso: python scripts/austin.py scarica|linea|lati <cartella>')
    os.makedirs(cartella, exist_ok=True); os.chdir(cartella); globals()[azione](cartella)
