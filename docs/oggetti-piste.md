# Oggetti tipici delle piste (Blender)

Richiesta del proprietario (27 dicembre 2026): rifare in Blender, uno per volta, gli oggetti famosi che stanno sulle
piste vere di Binotto GT. Si guarda ognuno in Blender; se va bene si passa al prossimo. **Per ora solo Blender:** nel
gioco restano quelli fatti nel codice (`SIMBOLI` in `public/binotto-gt/particolari.js`, su `staging`).

L'ordine è una scelta di Claude: prima i più famosi e quelli che nel codice rendono peggio.

| N. | Oggetto | Pista | Stato |
| --- | --- | --- | --- |
| 1 | Toro di Spielberg con l'arco | Red Bull Ring | **approvato** (27 dicembre 2026) |
| 2 | Ruota panoramica | Suzuka | **approvata** (27 dicembre 2026) |
| 3 | Monumento a Senna al Tamburello | Imola | da guardare dal proprietario |
| 3 bis | Ruota panoramica dopo la curva 1 | Nordschleife | richiesta del proprietario: si riusa quella di Suzuka, da preparare dopo Senna |
| 4 | Podio sospeso sulla corsia dei box | Monza | |
| 5 | Curva sopraelevata (un pezzo ripetibile) | Monza | |
| 6 | Casinò | Monaco | |
| 7 | Yacht e barche del porto | Monaco | |
| 8 | Biosfera dell'Expo 67 | Canada | |
| 9 | Castello di Nürburg | Nürburgring e Nordschleife | |
| 10 | The Wing, i box col tetto a lame | Silverstone | |
| 11 | Torre segnapunti | Barcellona | |
| 12 | Torri dell'acqua | Interlagos | |
| 13 | Barche a vela del lago di Albert Park | Melbourne | |
| 14 | Da scegliere: nel codice non c'è ancora un simbolo | Spa | |
| 15 | Da scegliere: nel codice non c'è ancora un simbolo | Hockenheim | |

## 1. Toro di Spielberg

- `blender/toro-spielberg.blend`, fatto da `blender/toro_spielberg_build.py` (`blender -b --factory-startup --python …`).
- Misure vere: toro 14,6 m, con l'arco 17,2 m, circa 1.228 pezzi d'acciaio che fa la ruggine, corna dorate, arco di
  alluminio e cemento. **Posa, forma dell'arco e disegno delle lastre sono a memoria**, senza foto sotto gli occhi.
- Muso verso -Y, terra a z = 0, origine al centro. Raccolta «Toro di Spielberg»; in «Vista» luce, prato e una persona di
  1,75 m per la misura (non si esportano).
- Circa 29.600 triangoli, 7 pezzi, 7 materiali senza immagini (la ruggine è nei colori dei vertici). Quando va nel gioco
  serve una versione leggera per quando è lontano.

## 2. Ruota panoramica di Suzuka

- `blender/ruota-suzuka.blend`, fatto da `blender/ruota_suzuka_build.py`.
- **Misure non verificate:** da qui non si è trovata una fonte con altezza, numero di cabine e colori. Alta circa 50 m, 24
  cabine di sei colori, come quella che c'è già nel codice. Cabine chiuse da sei posti (questo è sul sito del circuito).
- `ruota` ha l'origine sull'asse e gira attorno a Y; ogni cabina (`cabina_01`…`24`, sei forme ripetute) ha l'origine sul suo
  perno e resta dritta. In Blender, Play: un giro in 40 secondi. Controllato nello script: girando non tocca niente.
- Circa 43.400 triangoli, la metà nelle cabine ripetute; niente immagini, un materiale luminoso per le lampadine. Anche
  qui servirà una versione leggera per quando è lontana.

## 3. Monumento a Senna, Imola

- `blender/senna-imola.blend`, fatto da `blender/senna_imola_build.py`.
- **Dalle descrizioni trovate:** bronzo di Stefano Pierotti (1997), Senna a grandezza naturale seduto su un cubo di bronzo,
  mani sulle gambe, sguardo in basso, circa 2 m in tutto; tre rilievi e una scritta sulla base. Quella nel codice è in
  piedi su un piedistallo: sbagliata.
- **Senza foto, quindi inventati:** viso (non è un ritratto fedele), abito (qui la tuta da pilota), cosa mostrano i tre
  rilievi (monoposto, casco, vittoria), parole della scritta («AYRTON SENNA, 1960 - 1994»), base di pietra.
- Fiori e bandierine del Brasile stanno in un oggetto a parte (`omaggi`): si tolgono senza toccare il resto.
- Circa 42.000 triangoli, tanti per una cosa di 2 m: nel gioco, vista dalla pista, ne serve una versione da qualche migliaio.

## 3 bis. Ruota panoramica alla Nordschleife

- Richiesta del proprietario (27 dicembre 2026): dopo la curva 1 si vede una ruota panoramica; usare quella di Suzuka già
  fatta (`blender/ruota-suzuka.blend`). Si mette al suo posto quando gli oggetti entrano nel gioco.
