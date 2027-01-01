# Aston Martin Valkyrie, la voce del V12 per il gioco (docs/binotto-gt.md, «Hypercar»). Fuori da Blender, con numpy, scipy e ffmpeg:
#   python3 blender/valkyrie_voce.py [cartella di uscita]
# valkyrie_voce.json ha le misure fatte su un giro dell'auto vera, per regime, a gas aperto e chiuso: quanto e' forte ogni nota (multipli di mezzo
# giro del motore, dB), quanto trema e quanto soffio c'e' in mezzo. Qui il suono si ricostruisce da quei numeri: nessun pezzo della registrazione
# e' nel repo o nel gioco. Escono gli anelli a cicli interi aston-<giri>-gas|via.mp3 (da fuori) e aston-bordo-* (a bordo), e la tabella per motori.js.
import json
import os
import subprocess
import sys
import tempfile

import numpy as np
import scipy.io.wavfile as wav

QUI = os.path.dirname(os.path.abspath(__file__))
USCITA = sys.argv[1] if len(sys.argv) > 1 else os.path.join(QUI, '..', 'public', 'binotto-gt', 'suoni')
FS = 44100
H = np.arange(1, 121) / 2
BANDE = np.array([60, 100, 160, 250, 400, 630, 1000, 1600, 2500, 4000, 6300, 10000, 15000])
CENTRI = np.sqrt(BANDE[:-1] * BANDE[1:])
REGIMI = {1: (2000, 3200, 4400, 5200, 6000, 6700, 7300, 7900, 8400), 0: (2000, 3200, 4500, 5500, 6500, 7300, 8400)}
MISURE = {}
for nome, v in json.load(open(os.path.join(QUI, 'valkyrie_voce.json'))).items():
    stato, giri = nome.split('-')
    MISURE[int(stato == 'gas'), int(giri)] = (np.array(v['note']), np.array(v['soffio']), np.r_[v['trema'], np.full(len(H) - len(v['trema']), .48)])


def misura(gas, giri):  # fra due regimi misurati si va per gradi; sotto al primo vale il primo
    K = sorted(r for g, r in MISURE if g == gas)
    q = min(max(giri, K[0]), K[-1])
    a, b = max(k for k in K if k <= q), min(k for k in K if k >= q)
    u = 0 if a == b else (q - a) / (b - a)
    return [(1 - u) * x + u * y for x, y in zip(MISURE[gas, a], MISURE[gas, b])]


def sintesi(giri, note, soffio, trema, N):  # giro chiuso di N campioni: tutto e' periodico su N
    rng = np.random.default_rng(7 + int(giri))
    f0, T, y, M = giri / 60, np.arange(N) / FS, np.zeros(N), int(14 * N / FS)
    ks = np.arange(-M, M + 1)
    comune = rng.normal(size=2 * M + 1) + 1j * rng.normal(size=2 * M + 1)  # il motore ondeggia tutto insieme, e ogni nota anche per conto suo
    for h, a, c in zip(H, note, trema):
        if h * f0 > 15500 or a < -75:
            continue
        r = min(50., 2 * c * c) if c < .44 else 50.
        v = (.45 * comune + .9 * (rng.normal(size=2 * M + 1) + 1j * rng.normal(size=2 * M + 1))) * np.exp(-.5 * (ks / (M * .5)) ** 2)
        Z = np.zeros(N, complex)
        Z[ks % N] = v
        z = np.fft.ifft(Z)
        z /= np.sqrt((abs(z) ** 2).mean())
        e = (np.exp(2j * np.pi * rng.random()) + np.sqrt(r) * z) / np.sqrt(1 + r)
        y += 10 ** (a / 20) * np.real(e * np.exp(2j * np.pi * h * f0 * T))
    f = np.fft.rfftfreq(N, 1 / FS)
    X = (rng.normal(size=len(f)) + 1j * rng.normal(size=len(f))) * 10 ** (np.interp(np.log2(f + 1), np.log2(CENTRI), soffio) / 20)
    X[f < 45] *= .05
    return y + np.fft.irfft(X, N) * np.sqrt(N * FS * .5 * .375 / 1.44) * .5


tabella = {}
for serie in ('aston', 'aston-bordo'):
    for gas in (1, 0):
        for giri in REGIMI[gas]:
            note, soffio, trema = misura(gas, giri)
            if giri < 4000:  # ai bassi il motore e' piu' irregolare
                note[H % 3 != 0] += 3
                trema = np.maximum(trema, .2)
            if serie == 'aston':  # da fuori via le vibrazioni della scocca e il vento sul microfono: resta lo scarico
                note[H < 2.75] -= 9
                note[H % 3 == 0] += 2
                soffio += np.interp(np.log2(CENTRI), np.log2([80, 250, 630, 1600, 5000]), [-14, -10, -6, -1, 1])
            else:
                note[H < 1.25] -= 3
                soffio += np.interp(np.log2(CENTRI), np.log2([80, 200, 400]), [-5, -2, 0])
            cicli = round(3 * giri / 120)
            N = int(round(cicli * 120 / giri * FS))
            y = sintesi(giri, note, soffio, trema, N)
            y = np.tanh(y / y.std() * .17 / .7) * .7
            y = np.tile(y, 2)[:N + int(.26 * FS)]
            nome = '%s-%d-%s' % (serie, giri, 'gas' if gas else 'via')
            with tempfile.TemporaryDirectory() as d:
                wav.write(d + '/a.wav', FS, (y * 32767).astype('int16'))
                subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', d + '/a.wav', '-c:a', 'libmp3lame', '-b:a', '80k', os.path.join(USCITA, nome + '.mp3')], check=True)
            tabella.setdefault(serie, []).append([giri, gas, round(cicli * 120 / giri, 6)])
print(json.dumps(tabella))
