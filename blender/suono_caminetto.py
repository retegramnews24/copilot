# Suono del caminetto della sala da poker (docs/poker.md): dalla registrazione CC0 «Fireplace Sound loop» di PagDev
# (opengameart.org/content/fireplace-sound-loop, fire.wav) fa un giro che si ripete senza stacco: mono, 24 secondi,
# l'ultimo secondo e mezzo sfuma dentro l'inizio; poi MP3 come gli altri suoni della Lobby (va anche su iPhone).
#   blender -b --factory-startup --python blender/suono_caminetto.py -- <fire.wav> public/lobby3d/sounds/caminetto.mp3
import sys

import aud
import numpy as np

argv = sys.argv[sys.argv.index('--') + 1:]
entrata, uscita = argv[0], argv[1]
s = aud.Sound(entrata)
rate = int(s.specs[0])
dati = np.asarray(s.data(), dtype=np.float32)  # campioni × canali
mono = dati.mean(axis=1) if dati.ndim == 2 else dati
GIRO, SFUMA = 24.0, 1.5
n, f = int(GIRO * rate), int(SFUMA * rate)
inizio = int(2.0 * rate)  # salto i primi 2 secondi
pezzo = mono[inizio:inizio + n + f].copy()
# dissolvenza a potenza costante: la coda (dopo il giro) entra sopra l'inizio
t = np.linspace(0, 1, f, dtype=np.float32)
pezzo[:f] = pezzo[:f] * np.sqrt(t) + pezzo[n:n + f] * np.sqrt(1 - t)
giro = pezzo[:n]
giro *= 0.89 / max(1e-6, np.abs(giro).max())  # picco a -1 dB
out = aud.Sound.buffer(giro.reshape(-1, 1), rate)
out.write(uscita, rate=rate, channels=aud.CHANNELS_MONO, format=aud.FORMAT_S16, container=aud.CONTAINER_MP3,
          codec=aud.CODEC_MP3, bitrate=96000)
print('FATTO', uscita, round(len(giro) / rate, 2), 's')
