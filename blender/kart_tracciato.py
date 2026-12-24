# Gioco dei kart: i conti delle piste (docs/kart.md). Solo numeri, niente Blender: la linea di mezzo dai punti di
# blender/kart_piste.json, la traiettoria, i cordoli e le barriere. Stessa curva e stessi assi di
# public/binotto-gt/pista.js (x a destra, z in giù sulla mappa, partenza verso +x), così il gioco potrà usare gli
# stessi punti. Controllo delle misure:  python blender/kart_tracciato.py
import json
import math
import os

os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')  # conti piccoli: più processi insieme non si rallentano
import numpy as np  # noqa: E402

PASSO = 1.0
PRATO = 6.5  # metri tra il bordo dell'asfalto e la barriera, dove c'è posto


def _catmull(p0, p1, p2, p3, t):
    d = lambda a, b: max(1e-6, math.dist(a, b) ** 0.5)  # noqa: E731
    t0, t1 = 0.0, d(p0, p1)
    t2 = t1 + d(p1, p2)
    t3 = t2 + d(p2, p3)
    u = t1 + (t2 - t1) * t
    mix = lambda a, b, ta, tb: ((tb - u) * a + (u - ta) * b) / (tb - ta)  # noqa: E731
    a1, a2, a3 = mix(p0, p1, t0, t1), mix(p1, p2, t1, t2), mix(p2, p3, t2, t3)
    return mix(mix(a1, a2, t0, t2), mix(a2, a3, t1, t3), t1, t2)


def ricampiona(punti, passo, chiusa=True):
    P = np.asarray(punti, float)
    if chiusa:
        P = np.vstack([P, P[:1]])
    s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    n = max(3, round(s[-1] / passo))
    t = np.linspace(0, s[-1], n, endpoint=False) if chiusa else np.linspace(0, s[-1], n + 1)
    return np.stack([np.interp(t, s, P[:, 0]), np.interp(t, s, P[:, 1])], 1), s[-1]


def _traiettoria(P, S, limite):
    # spostamento verso sinistra che rende la linea più dolce possibile restando in pista (è la linea gommata; dove
    # tocca il bordo vanno i cordoli)
    n = len(P)
    D = -2 * np.eye(n) + np.roll(np.eye(n), 1, 1) + np.roll(np.eye(n), -1, 1)
    H = sum((D * S[:, k]).T @ (D * S[:, k]) for k in (0, 1))
    g = sum((D * S[:, k]).T @ (D @ P[:, k]) for k in (0, 1))
    # minimo coi limiti: si risolve sui punti liberi, chi esce si ferma al bordo, chi spinge verso l'interno si libera
    H += 1e-7 * np.eye(n)
    o = np.zeros(n)
    for _ in range(200):
        gr = H @ o + g
        fermi = ((o >= limite - 1e-9) & (gr < 0)) | ((o <= -limite + 1e-9) & (gr > 0))
        lib = np.where(~fermi)[0]
        passo = np.zeros(n)
        passo[lib] = -np.linalg.solve(H[np.ix_(lib, lib)], gr[lib])
        costo = 0.5 * o @ H @ o + g @ o
        t = 1.0
        while t > 1e-6:
            nuovo = np.clip(o + t * passo, -limite, limite)
            if 0.5 * nuovo @ H @ nuovo + g @ nuovo < costo - 1e-12:
                break
            t /= 2
        else:
            break
        o = nuovo
    return o


class Pista:
    def __init__(self, d, larghezza):
        self.id, self.nome, self.tema, self.larghezza = d['id'], d['nome'], d['tema'], larghezza
        C = [np.array(p, float) for p in d['punti']]
        n = len(C)
        fitta = [_catmull(C[i - 1], C[i], C[(i + 1) % n], C[(i + 2) % n], k / 40) for i in range(n) for k in range(40)]
        self.P, self.lunghezza = ricampiona(fitta, PASSO)
        P = self.P
        T = np.roll(P, -1, 0) - np.roll(P, 1, 0)
        self.T = T / np.linalg.norm(T, axis=1)[:, None]
        self.S = np.stack([self.T[:, 1], -self.T[:, 0]], 1)  # sinistra di chi guida
        a = np.arctan2(self.T[:, 0], self.T[:, 1])
        d6 = np.roll(a, -3) - np.roll(a, 3)
        self.curva = np.arctan2(np.sin(d6), np.cos(d6)) / (6 * PASSO)  # positiva = a sinistra
        self.n = len(P)
        self.linea = _traiettoria(P, self.S, larghezza / 2 - 0.9)

    def distanza(self, x, z):
        return float(np.sqrt(((self.P - (x, z)) ** 2).sum(1).min()))

    def vicinanza(self):
        # distanza più corta tra due pezzi diversi della pista (mezzo e mezzo)
        n, lontano = self.n, 45
        D = np.linalg.norm(self.P[:, None] - self.P[None], axis=2)
        g = np.abs(np.arange(n)[:, None] - np.arange(n)[None])
        D[np.minimum(g, n - g) < lontano] = 1e9
        return D

    def barriera(self, lato):
        # linea chiusa della barriera a sinistra (+1) o a destra (-1), senza nodi all'interno delle curve strette
        m = self.larghezza / 2
        V = self.vicinanza()
        d = np.full(self.n, m + PRATO)
        for i in range(self.n):
            j = np.where(V[i] < 2 * (m + PRATO))[0]
            j = j[((self.P[j] - self.P[i]) @ self.S[i]) * lato > 0]
            if len(j):
                d[i] = min(d[i], V[i][j].min() / 2 - 0.6)
        K = 9  # variazioni dolci
        d = np.array([d[np.arange(i - K, i + K + 1) % self.n].min() for i in range(self.n)])
        d = np.array([d[np.arange(i - K, i + K + 1) % self.n].mean() for i in range(self.n)])
        Q = self.P + self.S * (lato * d)[:, None]
        buoni = [i for i in range(self.n) if np.linalg.norm(self.P - Q[i], axis=1).min() > d[i] - 0.35]
        L, _ = ricampiona(Q[buoni], 0.6)
        for _ in range(12):
            L = (np.roll(L, 1, 0) + 2 * L + np.roll(L, -1, 0)) / 4
        return L

    def curve(self):
        # le curve vere: (verso, da, a) in campioni, verso +1 = a sinistra; «da» e «a» possono superare il giro
        si = np.abs(self.curva) > 1 / 34
        inizio = int(np.where(~si)[0][0])
        fuori, i = [], 0
        while i < self.n:
            k = inizio + i
            if si[k % self.n]:
                v = np.sign(self.curva[k % self.n])
                j = i
                while si[(inizio + j) % self.n] and np.sign(self.curva[(inizio + j) % self.n]) == v:
                    j += 1
                if j - i >= 5:
                    fuori.append((int(v), k, inizio + j))
                i = j
            else:
                i += 1
        return fuori

    def cordoli(self):
        # pezzi (lato, da, a): all'interno della curva e all'esterno in uscita, dove i kart si allargano
        fuori = []
        for v, da, a in self.curve():
            fuori.append((v, da - 1, a + 1))
            fuori.append((-v, a - 2, a + 13))
        # due pezzi sullo stesso lato che si toccano diventano uno
        fuori.sort(key=lambda c: (c[0], c[1]))
        uniti = []
        for c in fuori:
            if uniti and uniti[-1][0] == c[0] and c[1] <= uniti[-1][2] + 3:
                uniti[-1] = (c[0], uniti[-1][1], max(c[2], uniti[-1][2]))
            else:
                uniti.append(c)
        return uniti


def carica(quale=None):
    qui = os.path.dirname(os.path.abspath(__file__))
    d = json.load(open(os.path.join(qui, 'kart_piste.json'), encoding='utf-8'))
    return [Pista(p, d['larghezza']) for p in d['piste'] if quale in (None, p['id'])]


if __name__ == '__main__':
    for p in carica():
        V = p.vicinanza()
        i, j = np.unravel_index(V.argmin(), V.shape)
        r = 1 / np.abs(p.curva).max()
        k = int(np.abs(p.curva).argmax())
        print(f'{p.nome}: {p.lunghezza:.0f} m, raggio minimo {r:.1f} m in {p.P[k].round()}, pezzi più vicini '
              f'{V.min():.1f} m in {p.P[i].round()} e {p.P[j].round()}, cordoli {len(p.cordoli())}')
        assert r >= 8 and V.min() > 2 * (p.larghezza / 2 + 2.5), 'curva troppo stretta o pezzi troppo vicini'
