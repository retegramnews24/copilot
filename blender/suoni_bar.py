# Suoni del bar della sala poker (docs/poker.md, «Suoni del bar»): registrazioni CC0 da Freesound (versioni mp3 di
# anteprima), tagliate, sfumate e ridotte a mp3 mono per il gioco (public/lobby3d/sounds/bar/). Scelta del
# proprietario, 8 dicembre 2026: registrazioni vere libere. Fonti (tutte CC0, licenza controllata sulla pagina):
#   ghiaccio_cade   Glitchedtones, «Ice Cubes Drop Glass 03»        freesound.org/s/380274
#   ghiaccio_gira   Rvgerxini, «Ice moving in glass»                freesound.org/s/464451
#   shaker          KenRT, «Cocktail Shaker»                         freesound.org/s/319995
#   cocktail        KenRT, «Cocktail Sounds» (versare, bicchieri)    freesound.org/s/319994
#   tappo           KenRT, «Champagne Cork»                          freesound.org/s/392624
#   bicchiere_giu   jpkweli, «Glass Being Set on Counter»            freesound.org/s/154773
#   caffe           Cafezz, «Coffee Espresso Machine»                freesound.org/s/333948
#   brusio          Breviceps, «Busy Room Ambience / Small crowd»    freesound.org/s/457043
#   sorso           seenms, «Drinking water from a glass»            freesound.org/s/422263
#   blender -b --factory-startup --python blender/suoni_bar.py -- <cartella dei file scaricati> [guarda]
# Con «guarda» stampa solo durata e volume ogni quarto di secondo (per scegliere i tagli in TAGLI).
import os
import sys

import aud
import numpy as np

argv = sys.argv[sys.argv.index('--') + 1:]
DENTRO = argv[0]
QUI = os.path.dirname(os.path.abspath(__file__))
FUORI = os.path.join(os.path.dirname(QUI), 'public', 'lobby3d', 'sounds', 'bar')

# nome nel gioco: (file, inizio, fine in secondi, sfuma in entrata e in uscita, giro: si ripete senza stacco)
TAGLI = {
    'ghiaccio': ('ghiaccio_cade', 0.0, 0.93, 0.0, 0.15, 0),
    'tappo': ('tappo', 0.0, 0.67, 0.0, 0.1, 0),
    'bicchiere': ('bicchiere_giu', 0.0, 0.9, 0.0, 0.25, 0),
    'shaker': ('shaker', 0.2, 4.4, 0, 0, 0.4),
    'versa': ('cocktail', 0.95, 3.6, 0.08, 0.3, 0),
    'cin': ('cocktail', 4.4, 5.6, 0.02, 0.3, 0),
    'mescola': ('ghiaccio_gira', 0.0, 3.2, 0, 0, 0.4),
    'caffe': ('caffe', 9.0, 14.5, 0.3, 0.8, 0),
    'brusio': ('brusio', 0.25, 15.5, 0, 0, 1.5),
    'sorso': ('sorso', 9.5, 10.9, 0.05, 0.25, 0),
}


def leggi(nome):
    s = aud.Sound(os.path.join(DENTRO, nome + '.mp3'))
    rate = int(s.specs[0])
    d = np.asarray(s.data(), dtype=np.float32)
    return (d.mean(axis=1) if d.ndim == 2 else d), rate


def scrivi(nome, x, rate):
    os.makedirs(FUORI, exist_ok=True)
    x = x * (0.89 / max(1e-6, float(np.abs(x).max())))
    out = aud.Sound.buffer(x.reshape(-1, 1).astype(np.float32), rate)
    f = os.path.join(FUORI, nome + '.mp3')
    out.write(f, rate=rate, channels=aud.CHANNELS_MONO, format=aud.FORMAT_S16, container=aud.CONTAINER_MP3,
              codec=aud.CODEC_MP3, bitrate=80000)
    print('FATTO', nome, round(len(x) / rate, 2), 's', os.path.getsize(f) // 1024, 'KB')


def giro(x, rate, sf):
    """la coda sfuma dentro l'inizio: si ripete senza stacco"""
    f = int(sf * rate)
    n = len(x) - f
    y = x[:n].copy()
    t = np.linspace(0, 1, f, dtype=np.float32)
    y[:f] = y[:f] * np.sqrt(t) + x[n:] * np.sqrt(1 - t)
    return y


if 'guarda' in argv:
    for nome in sorted(os.path.splitext(n)[0] for n in os.listdir(DENTRO) if n.endswith('.mp3')):
        x, rate = leggi(nome)
        q = rate // 4
        rms = [float(np.sqrt(np.mean(x[i:i + q] ** 2))) for i in range(0, len(x) - q, q)]
        m = max(rms) or 1
        print(nome, round(len(x) / rate, 2), 's', ''.join(' .:-=+*#%@'[min(9, int(9 * r / m))] for r in rms))
else:
    for nome, (src, a, b, fi, fo, rip) in TAGLI.items():
        x, rate = leggi(src)
        y = x[int(a * rate):int(b * rate)].copy()
        if rip:
            y = giro(y, rate, rip)
        else:
            for n_, lato in ((int(fi * rate), 0), (int(fo * rate), 1)):
                if n_:
                    rampa = np.linspace(0, 1, n_, dtype=np.float32)
                    if lato == 0:
                        y[:n_] *= rampa
                    else:
                        y[-n_:] *= rampa[::-1]
        scrivi(nome, y, rate)
