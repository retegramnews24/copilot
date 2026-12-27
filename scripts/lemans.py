# Binotto GT: Le Mans, il circuito della 24 Ore (docs/binotto-gt.md, «Le Mans»). Scrive public/binotto-gt/lemans.js: linea di
# mezzo, larghezza, quote, barriere, vie di fuga e terreno attorno, misurati su dati pubblici:
#   - foto aeree BD ORTHO a 20 cm e rilievo laser LiDAR HD, © IGN, Licence Ouverte 2.0 (data.geopf.fr);
#   - guardrail e muri di OpenStreetMap, da Overture Maps (ODbL 1.0), scaricati da scripts/luoghi-piste.py.
# Serve Python 3 con numpy, scipy, shapely, pyproj, pillow e pyarrow, e node. Uso, dalla cartella del repo:
#   python scripts/luoghi-piste.py scarica <cartella> infrastructure
#   python scripts/lemans.py scarica <cartella>     (circa 240 MB)
#   python scripts/lemans.py scrivi <cartella>      (meno di un minuto)
#   poi: npm run stamp
# La linea parte da quella già scritta e si rimette in mezzo all'asfalto delle foto. La prima volta fu tracciata a mano sulle
# foto; chicane 1, uscita della Dunlop e punta di Mulsanne sono ritoccate a mano e non si rimettono in mezzo (FERME).
# Coordinate comuni: x = est - 492000, z = -(nord - 6763000), metri (Lambert 93, EPSG:2154).
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from urllib.request import urlopen
import numpy as np
import nordschleife as N

USCITA = os.path.join(N.RADICE, 'public/binotto-gt/lemans.js')
E0, N0, CONTROLLO = 492000, 6763000, 8
N.LATO = LATO = np.arange(-48, 48.01, 0.25)  # metri di traverso, + a sinistra
WMS = 'https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=&CRS=EPSG:2154'
VIA = (491588.5, 6764860)  # sul rettilineo dei box; la riga di partenza è VIA_LUNGHE in circuiti.js
# (est, nord, raggio): curve ritoccate a mano
FERME = [(493480, 6764060, 110), (491925, 6765540, 90), (494120, 6760640, 70)]
# strade di tutti i giorni (metri dall'inizio della linea): dove la mappa non dice niente il guardrail è a 5 m, non a 42
STRADE = [(1900, 11250)]

# rettilinei (da, a in metri dall'inizio della linea, quanto stirarli): qui la linea è dritta o quasi, qualunque cosa dicano ombre e incroci
DRITTI = [(20, 540, 250), (2060, 3800, 300), (4230, 5780, 300), (6150, 7400, 260), (7800, 9400, 170), (10150, 11050, 220)]

# corsia dei box (BOX in circuiti.js): punto accanto alla pista, da, a (metri da lì), spazio a destra
BOX_LARGHI = [(VIA, -640, -480, 12), (VIA, -480, -230, 26), (VIA, -230, 290, 16), (VIA, 290, 400, 9)]


def scarica(cartella):
    L, _ = seme(); Q = set()
    for dx in (-60, 0, 60):
        for dy in (-60, 0, 60): Q |= {(int(x // 500) * 500, int(y // 500) * 500) for x, y in L + [dx, dy]}
    def uno(strato, x, y, lato, punti, formato, dove):
        if os.path.exists(dove): return
        u = f'{WMS}&LAYERS={strato}&BBOX={x},{y},{x + lato},{y + lato}&WIDTH={punti}&HEIGHT={punti}&FORMAT={formato}'
        for _ in range(5):
            try: b = urlopen(u, timeout=90).read()
            except OSError: continue
            if len(b) > 3000: open(dove, 'wb').write(b); return
        print('manca', dove)
    for d in ('dop', 'dgm'): os.makedirs(os.path.join(cartella, d), exist_ok=True)
    with ThreadPoolExecutor(6) as ex:
        for x, y in Q: ex.submit(uno, 'HR.ORTHOIMAGERY.ORTHOPHOTOS', x, y, 500, 2500, 'image/jpeg', f'{cartella}/dop/{x}_{y}.jpg')
        for x in range(490000, 496000, 1000):
            for y in range(6759000, 6768000, 1000):
                ex.submit(uno, 'IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93', x, y, 1000, 1000, 'image/x-bil;bits=32', f'{cartella}/dgm/{x}_{y}.bil')


# la foto di traverso alla strada, un punto ogni 25 cm
def strisce(L):
    from PIL import Image
    from scipy.ndimage import map_coordinates as mc
    P = L[:, None] + N.normali(L)[:, None] * LATO[None, :, None]; S = np.zeros(P.shape[:2] + (3,), 'u1'); K = np.floor(P / 500).astype(int) * 500
    for x, y in np.unique(K.reshape(-1, 2), axis=0):
        if not os.path.exists(f := f'dop/{x}_{y}.jpg'): continue
        im = np.asarray(Image.open(f).convert('RGB')); m = (K[..., 0] == x) & (K[..., 1] == y)
        r, c = (y + 500 - P[..., 1][m]) / 0.2 - 0.5, (P[..., 0][m] - x) / 0.2 - 0.5
        S[m] = np.stack([mc(im[..., b], [r, c], order=1, mode='nearest') for b in range(3)], -1)
    return S


# quanto un punto sembra asfalto: grigio appena azzurro. Sabbia ed erba secca sono gialle, gli alberi verdi e scurissimi
def asfalto(S, dipinto=False):
    r, g, b = np.moveaxis(S.astype(float), 2, 0); l = (r + g + b) / 3; s = lambda v: 1 / (1 + np.exp(-v))
    a = s((b - r + 1) / 2.5) * s((l - 46) / 5)
    return a if dipinto else a * s((30 - abs(b - r)) / 4) * s((165 - l) / 10)


# al posto di quella di nordschleife.py, che cerca l'erba: qui accanto alla strada c'è quasi sempre ghiaia
def bordi(S):
    from scipy.ndimage import uniform_filter1d as u1
    m = len(LATO); k = np.arange(16, m - 17); esce = []; A = u1(asfalto(S), 5, axis=0); chiari = u1(S.astype(float).sum(2) / 3, 3, axis=0)
    for v in (1, -1):
        ca, cy = [np.cumsum(np.pad(X[:, ::v], ((0, 0), (1, 0))), 1) for X in (A, chiari)]
        me = lambda C, a, b: (C[:, b] - C[:, a]) / (b - a); s = np.zeros((len(S), m))
        riga = np.log((me(cy, k - 1, k + 2) + 7) / (0.5 * me(cy, k - 6, k - 2) + 0.5 * me(cy, k + 3, k + 7) + 7))
        s[:, k] = me(ca, k - 14, k - 1) - 1 + (me(ca, k - 6, k - 1) - me(ca, k + 2, k + 10)) * 0.7 + np.clip(riga, -0.1, 0.5) * 1.1
        esce.append(s[:, ::v])
    return esce


N.bordi = bordi


# vie di fuga: di ogni lato, ogni 8 m, l'asfalto attaccato alla strada e la prima fascia di ghiaia, in metri dal bordo
def fughe(S, W):
    from scipy.ndimage import binary_closing, binary_opening, uniform_filter
    A = binary_opening(binary_closing(asfalto(S, True) > 0.5, np.ones((3, 5))), np.ones((3, 5)))
    r, g, b = [uniform_filter(S[..., i].astype(float), (3, 5)) for i in range(3)]; l = (r + g + b) / 3
    G = (l > 138) & (r - b > 4) & (r - b < 75) & (r >= g - 2)
    liscio = np.stack([uniform_filter(S[..., 1].astype(float) ** 2, (3, 7)) - uniform_filter(S[..., 1].astype(float), (3, 7)) ** 2], 0)[0] < 160
    G = binary_opening(G & liscio, np.ones((10, 14))); fatte = []
    for s in (1, -1):
        aperte = {}
        for k in range(0, len(S) // 4 * 4, 4):
            o = np.argsort(LATO * s); m = LATO[o] * s - W[k] / 2; dentro = m > 0.6; m = m[dentro]; trova = {}
            a = A[k:k + 4].mean(0)[o][dentro] > 0.5; f = int(np.argmin(a)) if not a.all() else len(a)
            if f > 6: trova[1] = [0, round(float(m[f - 1]), 1)]
            v = np.flatnonzero(G[k:k + 4].mean(0)[o][dentro] > 0.5)
            if len(v) > 10:
                fine = v[np.append(np.diff(v) > 12, True)][0]; trova[2] = [round(float(max(0, m[v[0]] - 0.3)), 1), round(float(m[fine]), 1)]
            for t, q in trova.items(): aperte.setdefault(t, [s, t, k * 2]).extend(q)
            for t in [t for t in aperte if t not in trova]:
                if len(aperte[t]) >= 3 + 2 * 4: fatte.append(aperte[t])
                del aperte[t]
        fatte += [f for f in aperte.values() if len(f) >= 11]
    return fatte


def barriere(L, W, S):
    import pyarrow.parquet as pq, shapely as sh
    from pyproj import Transformer
    from scipy.ndimage import median_filter as mf
    T = Transformer.from_crs(4326, 2154, always_xy=True); V = []
    for r in pq.read_table('dati/lemans-infrastructure.parquet').to_pylist():
        if r['class'] not in ('guard_rail', 'wall', 'jersey_barrier', 'retaining_wall', 'barrier'): continue
        g = sh.from_wkb(r['geometry'])
        V += [sh.LineString(np.c_[T.transform(*np.array(z.coords)[:, :2].T)]) for z in getattr(g, 'geoms', [g]) if z.geom_type == 'LineString']
    albero = sh.STRtree(V); n = N.normali(L); s = np.arange(len(L)) * 2; strada = np.any([(s > a) & (s < b) for a, b in STRADE], 0); esce = []
    for v in (1, -1):
        d = np.full(len(L), np.nan)
        for i in range(len(L)):
            raggio = sh.LineString([L[i] + n[i] * v * W[i] / 2, L[i] + n[i] * v * 50]); q = sh.Point(L[i])
            for k in albero.query(raggio, predicate='intersects'): d[i] = np.nanmin([d[i], q.distance(V[k].intersection(raggio)) - W[i] / 2])
        print('barriere sulla mappa', 'sx' if v > 0 else 'dx', f'{100 * np.isfinite(d).mean():.0f}% del giro, sulle strade {100 * np.isfinite(d[strada]).mean():.0f}%')
        esce.append(mf(np.clip(np.where(np.isnan(d), np.where(strada, 5, 42), d), 1.5, 42), 9, mode='wrap'))
    # a destra la corsia dei box gira larga dalla chicane Ford alla Dunlop: le barriere le stanno dietro
    for dove, da, a, metri in BOX_LARGHI:
        i = N.vicino(L, dove); k = np.arange(i + da // 2, i + a // 2) % len(L); esce[1][k] = np.maximum(esce[1][k], metri)
    return esce


# i bordi trovati tremolano di qualche decimetro e i rettilinei diventavano curve finte, dove le auto frenavano: linea più
# liscia possibile vicino ai punti misurati (senza seguire quelli sbagliati), molto sui dritti, poco nelle curve
def stira(L):
    from scipy.ndimage import maximum_filter1d
    from scipy.sparse import diags, identity
    from scipy.sparse.linalg import spsolve
    n = len(L); I = identity(n, format='csr'); R = I[np.r_[1:n, 0]]; D3 = (R - I) @ (R - I) @ (R - I)
    onda = np.full(n, 70.0); p = np.ones(n); M = L
    for giro in range(8):
        lam = (onda / (2 * np.pi * 2)) ** 6; Q = D3.T @ diags(lam) @ D3; A = (diags(p) + Q).tocsc(); C = L - L.mean(0)
        M = L - np.stack([spsolve(A, Q @ C[:, i]) for i in (0, 1)], 1)
        p = np.maximum(0.02, 1 / (1 + (np.hypot(*(M - L).T) / 1.2) ** 2))
        t = np.roll(M, -3, 0) - np.roll(M, 3, 0); h = np.unwrap(np.arctan2(t[:, 1], t[:, 0])); giri = np.round((h[-1] - h[0]) / (2 * np.pi)) * 2 * np.pi
        k = np.abs(np.roll(h, -5) + np.where(np.arange(n) >= n - 5, giri, 0) - np.roll(h, 5) + np.where(np.arange(n) < 5, giri, 0)) / 20
        r = 1 / np.maximum(1e-4, N.liscia(maximum_filter1d(k, 20, mode='wrap'), 8)); onda = np.interp(r, [60, 150, 500, 1500], [32, 60, 170, 400]); s = np.arange(n) * 2
        for a, b, forza in DRITTI: onda[(s > a) & (s < b)] = forza
        onda = np.exp(N.liscia(np.log(onda), 8))
    d = np.abs(((M - L) * N.normali(L)).sum(1)); print('oltre 2,5 m:', sorted({int(i) // 50 * 100 for i in np.flatnonzero(d > 2.5)})); print('stirata: spostata m', np.percentile(d, [50, 90, 99, 100]).round(2))
    return M


def seme():
    if os.path.exists('prima.npz'): Z = np.load('prima.npz'); return Z['L'], Z['w']  # solo per il primo tracciato
    t = subprocess.run(['node', '--input-type=module', '-e', """
import { pathToFileURL } from 'node:url';
const { LEMANS: { giro: g } } = await import(pathToFileURL(process.argv[1]).href);
let x = 0, z = 0;
process.stdout.write(JSON.stringify(g.larga.map((w, i) => [(x += g.punti[2 * i]) / 100, (z += g.punti[2 * i + 1]) / 100, w / 10])));""", USCITA], capture_output=True, text=True, check=True).stdout
    from scipy.interpolate import CubicSpline
    a = np.array(json.loads(t)); P = np.c_[a[:, 0] + E0, N0 - a[:, 1]]; P2 = np.vstack([P, P[:1]]); d = np.r_[0, np.cumsum(np.hypot(*np.diff(P2, axis=0).T))]
    t = np.linspace(0, d[-1], int(d[-1] / 2), endpoint=False); return CubicSpline(d, P2, bc_type='periodic')(t), np.interp(t, d, np.r_[a[:, 2], a[0, 2]])


def scrivi(cartella):
    from scipy.ndimage import median_filter as mf
    os.chdir(cartella); L, w = seme(); k = N.vicino(L, VIA); L, w = np.roll(L, -k, 0), np.roll(w, -k)
    if not os.path.exists('prima.npz'):
        c, w2 = N.centra(strisce(L), w); ferma = np.any([np.hypot(*(L - f[:2]).T) < f[2] for f in FERME], 0)
        c[ferma] = 0; w = np.where(ferma, w, w2); c = N.liscia(mf(c, 9, mode='wrap'), 5); w = N.liscia(mf(w, 15, mode='wrap'), 6)
        M = N.liscia(N.passo(L + N.normali(L) * c[:, None], 2), 1.2); w = np.interp(np.arange(len(M)) / len(M), np.arange(len(w)) / len(w), w); L = M
    M = stira(L); w = np.maximum(9, N.liscia(mf(w, 41, mode='wrap'), 10)); L = N.passo(M, 2); w = np.interp(np.arange(len(L)) / len(L), np.arange(len(w)) / len(w), w)
    print('lunga', round(N.lunghezza(L), 1), 'm, vera 13626; larga', np.percentile(w, [1, 50, 99]).round(1))
    D = np.full((9000, 6000), np.nan, 'f4')  # riga 0 in alto: nord 6768000
    for f in os.listdir('dgm'):
        x, y = map(int, re.findall(r'\d+', f)[:2]); r = 6767000 - y; D[r:r + 1000, x - 490000:x - 489000] = np.fromfile('dgm/' + f, '<f4').reshape(1000, 1000)
    from scipy.ndimage import map_coordinates as mc
    quota = lambda _, P: mc(D, [6768000 - P[..., 1] - 0.5, P[..., 0] - 490000 - 0.5], order=1); N.quota = quota
    S = strisce(L); B = barriere(L, w, S); F = fughe(S, w)
    K = np.round(np.linspace(0, len(L), round(len(L) * 2 / CONTROLLO), endpoint=False)).astype(int); q = N.quote(D, L, K)
    print('quote', q.min().round(1), q.max().round(1), 'fasce', len(F), 'ghiaia m', sum((len(f) - 3) * 4 for f in F if f[1] == 2))
    I = lambda v: np.round(v).astype(int); m = I(np.c_[(L[K, 0] - E0) * 100, (N0 - L[K, 1]) * 100])
    A = {'giro': {'punti': np.diff(m, axis=0, prepend=[[0, 0]]).ravel().tolist(), 'quote': np.diff(I(q * 100), prepend=0).tolist(), 'larga': I(w[K] * 10).tolist(), 'sx': I(B[0][K] * 10).tolist(), 'dx': I(B[1][K] * 10).tolist()}}
    A['fughe'] = F
    xs, zs = np.arange(-1700, 3601, 100), np.arange(-4400, 3701, 100); X, Z = np.meshgrid(xs, zs)
    h = np.mean([quota(D, np.stack([X + E0 + a, N0 - Z + b], -1)) for a in (-15, 0, 15) for b in (-15, 0, 15)], 0)
    A['terreno'] = {'x0': int(xs[0]), 'z0': int(zs[0]), 'passo': 100, 'nx': len(xs), 'h': I(h).ravel().tolist()}
    testa = '''// Binotto GT, Le Mans (docs/binotto-gt.md, «Le Mans»): file scritto da scripts/lemans.py, non si modifica a mano. Linea,
// larghezza, quote, vie di fuga e terreno: © IGN (BD ORTHO, LiDAR HD), Licence Ouverte 2.0, dati elaborati. Barriere:
// © OpenStreetMap contributors (ODbL), Overture Maps. Stesse misure di nordschleife.js: giro, un valore ogni 8 m; fughe
// [lato, tipo, metro, da, a, ...]; terreno, quote attorno in metri, ogni 100 m.
/* prettier-ignore */
export const LEMANS = {
'''
    righe = ['  ' + k + ': ' + json.dumps(v, separators=(',', ':'), default=lambda n: n.item()).replace('"', '') for k, v in A.items()]
    open(USCITA, 'w', newline='\n', encoding='utf8').write(testa + ',\n'.join(righe) + '\n};\n'); print('KB', os.path.getsize(USCITA) // 1024)


if __name__ == '__main__':
    azione, cartella = (sys.argv + ['', ''])[1:3]
    if azione not in ('scarica', 'scrivi') or not cartella: sys.exit('uso: python scripts/lemans.py scarica|scrivi <cartella>')
    (scarica if azione == 'scarica' else scrivi)(os.path.abspath(cartella))
