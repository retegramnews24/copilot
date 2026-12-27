# Binotto GT: le due piste lunghe del Nürburgring (docs/binotto-gt.md, «Nürburgring»). Scrive public/binotto-gt/nordschleife.js:
# linea di mezzo, larghezza, quote, guardrail, ghiaia e terreno attorno, misurati su dati pubblici:
#   - DGM1 (rilievo laser, un punto al metro) e DOP20 (foto aeree a 20 cm), ©GeoBasis-DE / LVermGeoRP, dl-de/by-2-0;
#   - guardrail e muri di OpenStreetMap, da Overture Maps (ODbL 1.0), scaricati da scripts/luoghi-piste.py.
# Serve Python 3 con numpy, scipy, shapely, pyproj, rasterio e pyarrow, e node. Uso, dalla cartella del repo:
#   python scripts/luoghi-piste.py scarica <cartella>
#   python scripts/nordschleife.py scarica <cartella>     (circa 2,5 GB: 64 tessere del rilievo e 16 foto)
#   python scripts/nordschleife.py scrivi <cartella>      (circa un minuto)
#   poi: npm run stamp
# La linea parte da quella già scritta e si rimette in mezzo all'asfalto delle foto: per ogni metro cerca i due bordi (la
# riga bianca e dove comincia l'erba). La prima volta fu tracciata a mano sulle foto: qui si corregge soltanto.
# Coordinate comuni: x = est - 354000, z = -(nord - 5578000), metri (UTM 32, EPSG:25832).
import glob, json, os, re, subprocess, sys
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from urllib.request import urlopen
import numpy as np

RADICE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
USCITA = os.path.join(RADICE, 'public/binotto-gt/nordschleife.js')
FONTE = 'https://geobasis-rlp.de/data/'
E0, N0 = 354000, 5578000
CONTROLLO = 8  # metri tra i punti scritti
LATO = np.arange(-16, 16.01, 0.25)  # metri di traverso, + a sinistra
# dove i due giri si dividono e si ritrovano (est, nord): la parte in comune va dal primo al secondo
INIZIO, FINE = (354045, 5578325), (354262, 5578223)
# dalla linea della T13 alla Hatzenbach (solo Nordschleife): si stacca e si riattacca qui
T13 = [(354262, 5578223), (354240, 5578214), (354215, 5578199), (354200, 5578191), (354187, 5578187), (354176, 5578190),
       (354164, 5578198.5), (354150, 5578210.5), (354132, 5578226), (354112, 5578244), (354094, 5578260), (354080, 5578276),
       (354067, 5578294), (354056, 5578309), (354045, 5578325)]
RETTILINEO = (110, 650, 15)  # metri dell'intero dall'inizio del rettilineo dei box: tutto asfalto anche oltre, conta la pista
SCAMBIO = (880, 1010)  # metri dell'intero: qui la gara della 24 Ore toglie le barriere e taglia verso la curva 5


def scarica(cartella):
    def uno(url, dove):
        if os.path.exists(dove): return
        with urlopen(url, timeout=600) as r, open(dove + '.parte', 'wb') as f:
            while b := r.read(1 << 20): f.write(b)
        os.replace(dove + '.parte', dove)
    def prova(tipo, nome, anni, dove):
        for a in anni:
            try: return uno(FONTE + tipo + '/' + nome % a, os.path.join(dove, nome % a))
            except OSError as e: errore = e
        print('manca', nome, errore)
    for d in ('dgm', 'dop'): os.makedirs(os.path.join(cartella, d), exist_ok=True)
    with ThreadPoolExecutor(6) as ex:
        for e in range(351, 359):
            for n in range(5576, 5584):
                ex.submit(prova, 'dgm1/current/tif', f'dgm1_32_{e}_{n}_1_rp_%d.tif', (2025, 2024, 2023, 2022), os.path.join(cartella, 'dgm'))
        for e in range(352, 360, 2):
            for n in range(5576, 5584, 2):
                ex.submit(prova, 'dop20rgb/current/jp2', f'dop20rgb_32_{e}_{n}_2_rp_%d.jp2', (2023, 2024, 2025, 2022), os.path.join(cartella, 'dop'))


def passo(L, m, chiusa=True):
    L = np.vstack([L, L[:1]]) if chiusa else np.asarray(L, float)
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(L, axis=0).T))]
    n = int(round(d[-1] / m)) + (not chiusa)
    t = np.linspace(0, d[-1], n, endpoint=not chiusa)
    return np.c_[np.interp(t, d, L[:, 0]), np.interp(t, d, L[:, 1])]


def normali(L, chiusa=True):
    t = np.roll(L, -1, 0) - np.roll(L, 1, 0) if chiusa else np.gradient(L, axis=0)
    t = t / np.hypot(*t.T)[:, None]
    return np.c_[-t[:, 1], t[:, 0]]  # verso sinistra


def lunghezza(L): return np.hypot(*(np.roll(L, -1, 0) - L).T).sum()
def vicino(L, p): return np.hypot(*(L - np.asarray(p)).T).argmin()


# ---- foto: strisce di traverso alla strada
def _foto(a):
    import rasterio
    from scipy.ndimage import map_coordinates as mc
    f, P = a
    e, n = [int(v) * 1000 for v in re.search(r'32_(\d+)_(\d+)_2', f).groups()]
    m = (P[..., 0] >= e) & (P[..., 0] < e + 2000) & (P[..., 1] > n) & (P[..., 1] <= n + 2000)
    if not m.any(): return m, None
    r, c = (P[..., 0][m] - e) / 0.2, (n + 2000 - P[..., 1][m]) / 0.2
    R = [(max(0, int(v.min()) - 2), min(10000, int(v.max()) + 3)) for v in (c, r)]
    with rasterio.open(f) as s: im = s.read([1, 2, 3], window=tuple(R))
    return m, np.stack([mc(im[b], [c - R[0][0] - 0.5, r - R[1][0] - 0.5], order=1, mode='nearest') for b in range(3)], -1)


def strisce(L, chiusa=True):
    P = L[:, None] + normali(L, chiusa)[:, None] * LATO[None, :, None]
    S = np.zeros(P.shape[:2] + (3,), 'u1')
    with ProcessPoolExecutor(4) as ex:
        for m, v in ex.map(_foto, [(f, P) for f in sorted(glob.glob('dop/*.jp2'))]):
            if v is not None: S[m] = v
    return S


# quanto ogni posto di traverso somiglia al bordo sinistro e a quello destro: riga chiara, e fuori più verde che dentro
def bordi(S):
    from scipy.ndimage import uniform_filter1d as u1
    S = S.astype(float); som = S.sum(2) + 15; m = len(LATO); k = np.arange(8, m - 9); esce = []
    verdi = u1((2 * S[..., 1] - S[..., 0] - S[..., 2]) / som, 3, axis=0); chiari = u1(som / 3, 3, axis=0)
    for v in (1, -1):
        cu, cy = [np.cumsum(np.pad(X[:, ::v], ((0, 0), (1, 0))), 1) for X in (verdi, chiari)]
        me = lambda C, a, b: (C[:, b] - C[:, a]) / (b - a)
        s = np.zeros((len(S), m))
        riga = np.log((me(cy, k - 1, k + 2) + 7) / (0.5 * me(cy, k - 6, k - 2) + 0.5 * me(cy, k + 3, k + 7) + 7))
        s[:, k] = np.clip(me(cu, k + 1, k + 6) - me(cu, k - 6, k), -0.05, 0.12) * 6 + np.clip(riga, -0.1, 0.5) * 1.6
        esce.append(s[:, ::v])
    return esce


# il mezzo e la larghezza che stanno meglio insieme lungo tutta la strada (programmazione dinamica), attorno a quelli di prima
def centra(S, largo, gioco=1.0):
    A, B = bordi(S); C = np.arange(-gioco, gioco + 0.01, 0.25); W = np.arange(6.5, 16.01, 0.25); z = len(LATO) // 2; n = len(S)
    ia, ib = [np.round((C[:, None] + g * W / 2) * 4).astype(int) + z for g in (1, -1)]
    def fetta(D, pena):
        for i in range(1, len(D)): D[i] = np.minimum(D[i], D[i - 1] + pena)
        for i in range(len(D) - 2, -1, -1): D[i] = np.minimum(D[i], D[i + 1] + pena)
        return D
    D = np.zeros((len(C), len(W))); storia = np.zeros((n,) + D.shape, 'f4')
    for i in range(n):
        D = fetta(fetta(D.copy(), 0.1).T, 0.35).T - A[i][ia] - B[i][ib] + 0.1 * np.abs(W - largo[i])[None] + 0.04 * np.abs(C)[:, None]
        D -= D.min(); storia[i] = D
    a, b = np.unravel_index(D.argmin(), D.shape); c = np.zeros(n); w = np.zeros(n)
    for i in range(n - 1, -1, -1):
        if i < n - 1:
            a, b = np.unravel_index((storia[i] + 0.1 * np.abs(np.arange(len(C)) - a)[:, None] + 0.35 * np.abs(np.arange(len(W)) - b)[None]).argmin(), D.shape)
        c[i], w[i] = C[a], W[b]
    return c, w


# ---- rilievo laser
def rilievo():
    if os.path.exists('dgm.npy'): return np.load('dgm.npy', mmap_mode='r')
    import rasterio
    D = np.full((8000, 8000), np.nan, 'f4')
    for f in glob.glob('dgm/*.tif'):
        e, n = [int(v) for v in re.search(r'dgm1_32_(\d+)_(\d+)', f).groups()]
        with rasterio.open(f) as s: D[(5583 - n) * 1000:(5584 - n) * 1000, (e - 351) * 1000:(e - 350) * 1000] = s.read(1)
    np.save('dgm.npy', D); return D


def quota(D, P):
    from scipy.ndimage import map_coordinates as mc
    return mc(D, [5584000 - P[..., 1] - 0.5, P[..., 0] - 351000 - 0.5], order=1)


# coefficienti della B-spline cubica (pista.js, quotaA), uno per punto di controllo. Il rilievo toglie i ponti: dove il
# terreno sprofonda sotto la strada conta sempre meno, e la curva ci passa sopra
def quote(D, L, controlli, chiusa=True):
    import scipy.sparse as ss, scipy.sparse.linalg as sl
    n_ = normali(L, chiusa); h = np.median([quota(D, L + n_ * k) for k in (-2, -1, 0, 1, 2)], 0)
    m = len(controlli); N = len(L); x = np.interp(np.arange(N), np.r_[controlli, N], np.arange(m + 1)); i = x.astype(int); f = x - i; g = 1 - f
    peso = np.concatenate([g ** 3, 3 * f ** 3 - 6 * f * f + 4, 3 * g ** 3 - 6 * g * g + 4, f ** 3]) / 6
    B = ss.csr_matrix((peso, (np.tile(np.arange(N), 4), np.concatenate([(i + k) % m for k in (-1, 0, 1, 2)]))), (N, m))
    R = ss.csr_matrix((np.tile([-1, 3, -3, 1], m), (np.repeat(np.arange(m), 4), (np.arange(m)[:, None] + np.arange(4)).ravel() % m)), (m, m))
    w = np.ones(N)
    for k in range(12):
        c = sl.spsolve((B.T @ ss.diags(w) @ B + 40 * R.T @ R).tocsc(), B.T @ (w * h)); r = h - B @ c; s = max(0.25, 4 - k * 0.6)
        w = 1 / (1 + (np.minimum(r, 0) / s) ** 2 * 4 + (np.maximum(r, 0) / s) ** 2) ** 2
    return c


# ---- guardrail e muri: il primo che si incontra uscendo di lato, metri dal bordo della strada
def barriere(L, W, chiusa=True):
    import pyarrow.parquet as pq, shapely as sh
    from pyproj import Transformer
    T = Transformer.from_crs(4326, 25832, always_xy=True); V = []
    for r in pq.read_table('dati/nordschleife-infrastructure.parquet').to_pylist():
        if r['class'] not in ('guard_rail', 'wall', 'jersey_barrier', 'retaining_wall'): continue
        g = sh.from_wkb(r['geometry'])
        V += [sh.LineString(np.c_[T.transform(*np.array(z.coords)[:, :2].T)]) for z in getattr(g, 'geoms', [g]) if z.geom_type == 'LineString']
    albero = sh.STRtree(V); n = normali(L, chiusa); esce = []
    for s in (1, -1):
        d = np.full(len(L), np.nan)
        for i in range(len(L)):
            raggio = sh.LineString([L[i] + n[i] * s * W[i] / 2, L[i] + n[i] * s * 40]); q = sh.Point(L[i])
            for k in albero.query(raggio, predicate='intersects'): d[i] = np.nanmin([d[i], q.distance(V[k].intersection(raggio)) - W[i] / 2])
        esce.append(np.clip(np.where(np.isnan(d), 24, d), 1.5, 24))
    return esce


# ---- ghiaia: sabbia chiara e giallina di fianco alla strada, larga almeno 3 m e lunga almeno 40 (il resto è terra). Per lato, ogni 8 m:
# [da, a] in metri dal bordo, o niente
def ghiaia(S, W):
    from scipy.ndimage import binary_opening, uniform_filter
    Q = np.stack([uniform_filter(S[..., b].astype(float), (3, 5)) for b in range(3)], -1)
    G = (Q.sum(2) > 420) & (Q[..., 0] - Q[..., 2] > 15) & (Q[..., 0] >= Q[..., 1] - 2)
    G = binary_opening(G, np.ones((6, 12))); esce = {}
    for s in (1, -1):
        righe = {}
        for k in range(0, len(S) // 4 * 4, 4):
            v = np.flatnonzero(G[k:k + 4].mean(0) > 0.5); m = LATO[v] * s - W[k] / 2; m = m[m > 0]
            if len(m) > 11: righe[k] = [round(float(max(0, m.min() - 0.3)), 1), round(float(m.max() + (6 if m.max() + W[k] / 2 > 15 else 0)), 1)]
        esce[s] = righe
    return esce


# vie di fuga del Grand Prix: le stesse di fughe.js per la pista `nurburgring`, riportate su questa linea. Come `ghiaia`,
# dal metro di `gp`
def fughe_gp(L, W):
    from pyproj import Transformer
    if not os.path.exists('circuits.geojson'):
        with urlopen('https://raw.githubusercontent.com/bacinger/f1-circuits/master/f1-circuits.geojson') as r: open('circuits.geojson', 'wb').write(r.read())
    c = next(f for f in json.load(open('circuits.geojson'))['features'] if f['properties']['id'] == 'de-1927')['geometry']['coordinates']
    g = passo(np.c_[Transformer.from_crs(4326, 25832, always_xy=True).transform(*np.array(c)[:-1, :2].T)], 8)
    q = json.loads(subprocess.run(['node', '--input-type=module', '-e', """
import { pathToFileURL } from 'node:url';
const { pistaDa } = await import(pathToFileURL(process.argv[1]).href);
process.stdout.write(JSON.stringify(pistaDa('nurburgring').punti.map(p => [p.x, p.z, p.fasce])));""",
        os.path.join(RADICE, 'public/binotto-gt/circuiti.js')], capture_output=True, text=True, check=True).stdout)
    P = np.array([[a[0], -a[1]] for a in q]); n = len(g); t = np.arange(n) * len(P) / n
    B = np.c_[np.interp(t, np.arange(len(P)), P[:, 0]), np.interp(t, np.arange(len(P)), P[:, 1])] @ [1, 1j]; meglio = None
    for verso in (1, -1):
        for giro in range(n):
            a = np.roll((g @ [1, 1j])[::verso], giro); am, bm = a - a.mean(), B - B.mean(); w = (bm.conj() @ am) / (bm.conj() @ bm); e = np.abs(bm * w - am).mean()
            if meglio is None or e < meglio[0]: meglio = (e, w, a.mean() - w * B.mean())
    e, w, o = meglio; Z = (P @ [1, 1j]) * w + o; Z = np.c_[Z.real, Z.imag]; print('Grand Prix del gioco sopra le foto, scarto medio', e.round(1), 'm')
    n_ = normali(L); aperte, fatte = {}, []
    for k in range(0, len(L), 4):
        d = np.hypot(*(Z - L[k]).T); i = d.argmin(); viste = set()
        if d[i] < 9:
            fuori = (Z[i] - L[k]) @ n_[k]  # quanto sta più a sinistra la linea del gioco
            for lato in (1, -1):
                for tipo, da, a, chi in q[i][2][str(lato)]:
                    if chi == 'box': continue
                    s = 6 + lato * fuori - W[k] / 2; v = [round(max(0, da + s) if da else 0, 1), round(a + s, 1)]
                    if v[1] < 1: continue
                    viste.add((lato, chi)); aperte.setdefault((lato, chi), [lato, tipo, k * 2]).extend(v)
        for c_ in [c_ for c_ in aperte if c_ not in viste]:
            if len(aperte[c_]) >= 9: fatte.append(aperte[c_])
            del aperte[c_]
    return fatte


def seme():
    t = subprocess.run(['node', '--input-type=module', '-e', """
import { pathToFileURL } from 'node:url';
const { ANELLO: A } = await import(pathToFileURL(process.argv[1]).href);
const via = [];
for (const k of ['gp', 'nord']) {
  let x = 0, z = 0;
  A[k].larga.forEach((w, i) => via.push([(x += A[k].punti[2 * i]) / 100, (z += A[k].punti[2 * i + 1]) / 100, w / 10]));
}
process.stdout.write(JSON.stringify(via));""", USCITA], capture_output=True, text=True, check=True).stdout
    a = np.array(json.loads(t)); return np.c_[a[:, 0] + E0, N0 - a[:, 1]], a[:, 2]


def liscia(v, s, chiusa=True):
    from scipy.ndimage import gaussian_filter1d as g1
    return g1(v, s, axis=0, mode='wrap' if chiusa else 'nearest')


def scrivi(cartella):
    from scipy.interpolate import CubicSpline
    os.chdir(cartella)
    if os.path.exists('prima.npz'): Z = np.load('prima.npz'); L, w0 = Z['L'], Z['w']  # solo per il primo tracciato
    else:
        P, w0 = seme(); P2 = np.vstack([P, P[:1]]); d = np.r_[0, np.cumsum(np.hypot(*np.diff(P2, axis=0).T))]; t = np.linspace(0, d[-1], int(d[-1] / 2), endpoint=False)
        L = CubicSpline(d, P2, bc_type='periodic')(t); w0 = np.interp(t, d, np.r_[w0, w0[0]])
    # la linea comincia dopo la parte in comune: gp, poi nord
    k = vicino(L, FINE); L, w0 = np.roll(L, -k, 0), np.roll(w0, -k)
    S = strisce(L); c, w = centra(S, w0)
    # sotto gli alberi le foto sono nere e i bordi non si vedono bene: resta la linea di prima
    from scipy.ndimage import binary_dilation, median_filter as mf
    buio = binary_dilation(mf(S[:, 48:81].mean((1, 2)) < 48, 9, mode='wrap'), iterations=10); c[buio] = 0; w[buio] = w0[buio]
    # la strada non fa scalini: mediana su 30 m, poi liscia
    c = liscia(mf(c, 9, mode='wrap'), 5); w = liscia(mf(w, 15, mode='wrap'), 6)
    M = liscia(passo(L + normali(L) * c[:, None], 2), 1.2); w = np.interp(np.arange(len(M)) / len(M), np.arange(len(w)) / len(w), w)
    print('intero', round(lunghezza(M), 1), 'm, vero 25378; spostata di', np.percentile(np.abs(c), [50, 99]).round(2), 'larga', np.percentile(w, [1, 50, 99]).round(1))
    via = vicino(M, (354127, 5578137)); zona = (np.arange(len(M)) - via) * 2.0  # dall'inizio del rettilineo dei box
    w[(zona > RETTILINEO[0]) & (zona < RETTILINEO[1])] = RETTILINEO[2]; w = liscia(w, 8)
    nI = vicino(M, INIZIO); D = rilievo(); G = ghiaia(S, w0)
    # solo Nordschleife: la T13 passa per i suoi punti e si attacca lisciando
    V = np.vstack([M[-60:-1], T13[1:-1], M[nI + 1:nI + 60]]); d = np.r_[0, np.cumsum(np.hypot(*np.diff(V, axis=0).T))]
    V = liscia(CubicSpline(d, V)(np.arange(0, d[-1], 2)), 5, False); a, b = vicino(V, M[0]), vicino(V, M[nI]); V = V[a:b]
    st = np.linspace(0, 1, len(V)); wT = np.interp(st, [0, 0.12, 0.85, 1], [w[0], 10.5, 10.5, w[nI]])
    V = V + (M[0] - V[0]) * np.clip(1 - st * 5, 0, 1)[:, None] ** 2
    T = np.vstack([V, M[nI:]]); wV = np.r_[wT, w[nI:]]; print('nordschleife', round(lunghezza(T), 1), 'm, vero 20832')
    bI = barriere(M, w); bT = barriere(V, wT, False)
    for q in bI: q[(zona > SCAMBIO[0]) & (zona < SCAMBIO[1])] = 9; q[:] = mf(q, 5, mode='wrap')
    kG = np.round(np.linspace(0, nI, round(nI * 2 / CONTROLLO), endpoint=False)).astype(int)
    kN = np.round(np.linspace(nI, len(M), round((len(M) - nI) * 2 / CONTROLLO), endpoint=False)).astype(int)
    kT = np.round(np.linspace(0, len(V), round(len(V) * 2 / CONTROLLO), endpoint=False)).astype(int)
    qI = quote(D, M, np.r_[kG, kN]); qT = quote(D, T, np.r_[kT, kN - nI + len(V)])
    I = lambda v: np.round(v).astype(int)
    def pezzo(P, W, B, k, q):
        m = I(np.c_[(P[k, 0] - E0) * 100, (N0 - P[k, 1]) * 100]); q = I(q * 100)
        return {'punti': np.diff(m, axis=0, prepend=[[0, 0]]).ravel().tolist(), 'quote': np.diff(q, prepend=0).tolist(), 'larga': I(W[k] * 10).tolist(), 'sx': I(B[0][k] * 10).tolist(), 'dx': I(B[1][k] * 10).tolist()}
    A = {'gp': pezzo(M, w, bI, kG, qI[:len(kG)]), 't13': pezzo(V, wT, bT, kT, qT[:len(kT)]), 'nord': pezzo(M, w, bI, kN, qI[len(kG):])}
    # terreno attorno: una quota (metri) ogni 100 m, media di dieci metri attorno
    xs, zs = np.arange(-2900, 4901, 100), np.arange(-5900, 1901, 100)
    X, Zz = np.meshgrid(xs, zs); h = np.mean([quota(D, np.stack([X + E0 + a, N0 - Zz + b], -1)) for a in (-15, 0, 15) for b in (-15, 0, 15)], 0)
    # ghiaia: fasce come in fughe.js, ma in metri dall'inizio di `nord`; le mette sui punti circuiti.js
    fasce = []
    for lato, righe in G.items():
        gruppo = None
        for k in sorted(righe):
            if k < nI + 10 or k > len(M) - 20: continue
            if gruppo and k - gruppo[0] == 4: gruppo[0] = k; gruppo[1] += righe[k]
            else:
                if gruppo and len(gruppo[1]) >= 10: fasce.append(gruppo[2])
                gruppo = [k, list(righe[k]), None]; gruppo[2] = [lato, 2, (k - nI) * 2, gruppo[1]]
        if gruppo and len(gruppo[1]) >= 10: fasce.append(gruppo[2])
    A['ghiaia'] = [[*f[:3], *f[3]] for f in fasce]
    A['fughe'] = fughe_gp(M[:nI], w[:nI])
    A['terreno'] = {'x0': -2900, 'z0': -5900, 'passo': 100, 'nx': len(xs), 'h': I(h).ravel().tolist()}
    testa = '''// Binotto GT, le due piste lunghe del Nürburgring (docs/binotto-gt.md, «Nürburgring»): file scritto da
// scripts/nordschleife.py, non si modifica a mano. Linea, larghezza, quote e terreno: ©GeoBasis-DE / LVermGeoRP,
// dl-de/by-2-0 (www.lvermgeo.rlp.de), dati elaborati. Guardrail: © OpenStreetMap contributors (ODbL), Overture Maps.
// Pezzi: gp (dalla Nordschleife ai box, tutto il Grand Prix della 24 Ore, e ritorno), t13 (la linea della T13, solo
// Nordschleife), nord (la parte in comune). Di ognuno, un valore ogni 8 m: punti (x, z) e quote in centimetri, scritti
// come differenza dal valore prima; larga (larghezza della strada), sx e dx (dal bordo al guardrail) in decimetri.
// ghiaia (di `nord`) e fughe (di `gp`): come fughe.js, ma dal metro del loro pezzo. terreno: quote attorno, in metri, ogni 100 m.
/* prettier-ignore */
export const ANELLO = {
'''
    righe = ['  ' + k + ': ' + re.sub(r'"', '', json.dumps(v, separators=(',', ':'), default=lambda n: n.item())) for k, v in A.items()]
    open(USCITA, 'w', newline='\n', encoding='utf8').write(testa + ',\n'.join(righe) + '\n};\n')
    print('punti', len(kG), len(kT), len(kN), 'ghiaia', len(A['ghiaia']), 'KB', os.path.getsize(USCITA) // 1024, 'via gp al metro', via * 2)


if __name__ == '__main__':
    azione, cartella = (sys.argv + ['', ''])[1:3]
    if azione not in ('scarica', 'scrivi') or not cartella: sys.exit('uso: python scripts/nordschleife.py scarica|scrivi <cartella>')
    (scarica if azione == 'scarica' else scrivi)(os.path.abspath(cartella))
