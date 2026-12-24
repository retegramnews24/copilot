# Radio: catalogo e brano in onda

[← Binottoland](../README.md)

Il catalogo richiede fino a 200 risultati italiani e conserva gli URL HTTPS utilizzabili. I preferiti restano personali. Il brano viene mostrato come testo scorrevole sotto i controlli, solo quando disponibile. Le emittenti che non trasmettono metadati ICY, o li offrono solo con API proprie, non mostrano titolo e artista.

## Radio del bancone (Lobby 3D e Lunapark)

Scelte del proprietario (3 dicembre 2026):

- La radio del bancone è **una sola** per la Lobby 3D e il Lunapark: la stazione scelta al bancone.
- Si sente **uguale dappertutto**: in tutte le sale, nei corridoi e nel parco. Niente più volume che cala con la
  distanza (prima usciva da 16 casse agli angoli delle sale e allontanandosi non si sentiva). Le casse restano come
  arredo.
- **Al cinema no**: entrando dalla tenda la radio sfuma fino a zero e torna uscendo (`lobby3d.js`, `setClubGain`).
- **Nella sala poker no** (8 dicembre 2026, chiesto dal proprietario: vicino ai muri della sala si sentiva ancora):
  dentro la sala è a zero dappertutto, anche contro i muri e negli angoli; sfuma nell'ultimo metro e 20 davanti alla
  porta aperta (quanto è aperta) e torna uscendo. Al suo posto si sente la musica della sala, che da fuori lungo i muri
  non si sente (`suoniDentro` in `lobby3d/sala-poker.js`, `setRoomGain`). Prima si abbassava con la distanza dal muro
  nord (1,5 m), così lungo tutto quel muro la radio della Lobby restava accesa.
- **Tace in tutte le sale mentre suona il jukebox** (24 dicembre 2026, `docs/jukebox.md`) e torna quando ha finito
  (`setJukeGain`). Nel Lunapark il jukebox non si sente e resta la radio.
- **Un volume solo**, ricordato sul dispositivo (`club-radio-volume`, all'inizio 0,5; chi aveva già scelto un volume nel
  parco riparte da quello). Lo muovono il cursore «Radio» della Lobby 3D (compare mentre scegli la radio al bancone),
  quello del pannello della radio e il cursore 📻 in basso a destra nel Lunapark.
- **Cursori a passi dell'1%** (8 dicembre 2026, chiesto dal proprietario: prima il pannello andava a passi del 5%): da 0
  a 100, e il volume vero è il cursore alla 2,6, come la musica della sala poker, così ai volumi bassi è preciso (1% è
  appena un filo, 50% è circa un sesto del massimo). Si ricorda il volume vero, quindi chi l'aveva già scelto lo sente
  uguale e vede solo il cursore più a destra (il vecchio 0,5 diventa 77%). La curva sta in `radio.js`
  (`volumeDaCursore`, `cursoreDaVolume`); lo stesso cursore del pannello serve anche alla radio personale.
- **Ricorda stazione, volume e accesa** (8 dicembre 2026, chiesto dal proprietario). La stazione accesa sta sul
  server (`clubRadio`, uguale per tutti: spenta vuol dire `null`), il volume sul dispositivo. Riaprendo l'app, se la
  radio era stata lasciata accesa riparte da sola. Tre correzioni in `radio.js`:
  - la stazione si ricorda anche sul dispositivo (`club-radio-stazione`, nome e indirizzi): parte subito, senza
    aspettare l'elenco delle radio (Radio Browser), e anche quando l'elenco non risponde;
  - se l'elenco non risponde e la stazione non è ricordata, si riprova ogni 15 secondi finché la Lobby è aperta (prima
    restava «Stazione condivisa non raggiungibile» fino al cambio di stazione);
  - se il telefono blocca l'avvio senza un tocco, la radio parte al primo tocco o tasto. Prima si aspettava solo
    `pointerdown`, che sul telefono non vale come tocco per far partire l'audio (vale quando il dito si alza):
    ora anche `pointerup`, `touchend` e `click`, ascoltati prima della 3D.
- Nella Zona Operativa e nella Lobby classica la radio del bancone non suona, come prima.

Codice: `public/radio.js` (`binottolandClubRadio`: `sync`, `clubVolume`, `setClubVolume`, `setClubGain`),
`public/app.js` (`clubAudio`), `public/lobby3d/mixer.js`, `public/lunapark-ponte.js`.

## Catalogo e brano in onda

L'audio rimane diretto tra dispositivo e stazione. L'endpoint autenticato `/api/radio/now-playing?station=UUID` risolve la stazione attraverso Radio Browser e legge solo un breve campione ICY: massimo 10 secondi, 256 KiB e quattro blocchi. Non accetta URL arbitrari dal client; verifica gli indirizzi e i redirect. I risultati hanno una cache breve per isolate e le richieste simultanee alla stessa stazione condividono il probe. Il client aggiorna ogni minuto durante l'ascolto con app visibile; pausa e cambio stazione invalidano le risposte precedenti.

## Due lettori e permesso CORS

La radio ha due lettori: quello con l'equalizzatore (le barre seguono la musica, il volume funziona anche su iPhone)
ha bisogno del permesso CORS della stazione; senza permesso si usa il lettore semplice. Molte stazioni (per esempio Rai
Radio 1) il permesso non lo danno: prima lo si scopriva a ogni apertura dell'app, con un tentativo a vuoto e un errore
in Console. Dal 5 dicembre 2026 il dispositivo se lo ricorda per 30 giorni (`binottoland-radio-nocors` nel
localStorage, al massimo 50 stazioni), solo quando poi il lettore semplice suona davvero: un errore di rete passeggero
non conta. Provato nell'anteprima: Rai Radio 1 segnata, e dopo il ricaricamento suona subito col lettore semplice,
senza errore.

## Stazione spenta

Quando la radio si ferma (pausa, «Radio non raggiungibile» dopo 12 secondi senza suono, uscita dalla Lobby) il lettore
perde anche l'indirizzo della stazione (`stop` in `radio.js`), e ogni ripartenza passa da `startStream`. Fino al 5
dicembre 2026 lo si metteva solo in pausa: con una stazione spenta il browser continuava a riprovare da solo, centinaia
di richieste in pochi minuti (viste nella Console di Telegram Desktop con `dreamsiteradiocp.com`).
