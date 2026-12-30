# Jukebox della sala biliardo

[← Binottoland](../README.md)

Chiesto dal proprietario il 24 dicembre 2026, con una foto: resta dov'è, accanto al casco dei kart, ma diventa «un vero
jukebox con i dischi dentro che si muovono e si possono scegliere le canzoni»; la musica è di **YouTube**, con lo
**schermo per il video**; scritta «JUKE BOX» sul davanti. (Spotify scartato: vorrebbe un abbonamento Premium per ognuno.)

## Come funziona per chi gioca

- Ci si avvicina, «Apri · Jukebox»: la vista va davanti alla macchina e accanto si apre il menu (in basso sul telefono
  in verticale, a destra negli altri casi).
- Si sceglie un disco della giostra (sigle A1-C10), si cerca per nome o si incolla un link di YouTube. Il disco va sul
  piatto e il video parte sullo schermo; le altre canzoni aspettano in coda.
- È **uno per tutti**: stessa canzone allo stesso punto per tutti, anche per chi entra a metà.
- **Si sente come la radio** (il proprietario, 24 dicembre 2026: «si deve spegnere la radio e la musica si deve sentire
  nelle casse come per la radio»): uguale in tutte le sale e nei corridoi, tranne al cinema e nella sala poker. Appena si
  mette una canzone la radio tace da sola; torna quando il jukebox ha finito. Nel Lunapark resta la radio.
- «Salta» e «Spegni» li può usare chiunque è nella sala. Volume personale, ricordato sul dispositivo.
  A volume zero e lontano dal jukebox il video non si scarica; tornando riparte al secondo giusto.
- **Gratis** (deciso dal proprietario, 24 dicembre 2026). Al massimo 3 canzoni in coda a testa e 20 in tutto: scelta di
  Claude, detta al proprietario.

## Dove sta

| Cosa | File |
| --- | --- |
| Modello e animazione da guardare | `blender/jukebox_build.py`, `blender/jukebox.blend` (Spazio: un giro completo) |
| Movimento del meccanismo, secondo per secondo | `public/jukebox-meccanica.js` |
| Mobile nella Lobby, schermo, audio, vista | `public/lobby3d/jukebox.js`, `jukebox-suoni.js`, `models/jukebox.glb` |
| Menu | `public/lobby3d/jukebox-menu.js` |
| Canzone, coda e dischi (Durable Object, chiave `jukebox`) | `server/club/club-jukebox.js` |
| I 27 dischi della prima volta | `server/club/jukebox-dischi.js` |
| Ricerca | `server/cinema/cinema-youtube.js` (`type=music`) |
| Prove | `tests/jukebox.test.mjs`, `anteprima/_prova-jukebox.html` |

## Il meccanismo

La giostra gira finché il disco scelto è davanti al braccio (almeno un terzo di giro), il braccio scorre sull'albero e
lo prende, lo porta a destra, il mozzo del piatto entra nel foro, le dita lo lasciano, il piatto si inclina, il disco
prende velocità e la puntina scende: 6,6 secondi, poi parte il video. La puntina va verso il centro lungo il brano. Alla
fine tutto all'indietro. Le misure in `jukebox_build.py` e in `jukebox-meccanica.js` sono le stesse: cambiarle insieme.

La giostra ha 30 posti. Una canzone nuova prende un posto libero, poi quello del disco fermo da più tempo.

## Regole tecniche

- Il video sta in un riquadro **dietro** la scena e lo schermo «buca» la scena (come `film.js` e `tv-sala.js`). Il
  lettore c'è solo per chi sente la musica: al cinema, nella sala poker e se la Lobby si ferma si toglie.
- Il tempo del brano parte quando il primo telefono sta suonando davvero (`parte`). Chi si scosta di oltre 2,5 secondi
  (pubblicità, rete lenta) viene riportato al punto.
- Prima di accettare una canzone il server chiede a YouTube se si può vedere fuori dal suo sito (`oembed`). Se poi non
  si vede lo stesso (limiti di paese), si passa alla prossima e quel disco esce dalla giostra.
- Se il telefono non lascia partire il suono da solo, il video parte muto e si sente al primo tocco. Su iPhone il volume
  di YouTube non si può regolare: il cursore a zero lo spegne.
- **Ricerca per nome:** vuole il segreto `YOUTUBE_API_KEY`, che c'è su `main` ma **non su staging** (lì: dischi e link).
  Quota gratuita: circa 100 ricerche al giorno, comprese quelle del cinema; le stesse parole entro 24 ore non contano.
