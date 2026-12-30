# Air hockey della sala giochi (Lobby 3D)

## Scelte del proprietario (6 dicembre 2026)

- **Dove:** al centro della sala giochi a x -14,19, z -0,27, lungo x (`AH` in `macchinette.js`, riquadro della gatta
  in `gatta-lobby.js`). Il 13 dicembre il proprietario ha chiesto di scambiarlo col ping pong: prima era a x -14,2,
  z -3,02 (posto scelto in `blender/sala-giochi.blend`), dove ora c'è il ping pong.
- **Tavolo da bar**, come la foto di riferimento (solo lo stile, niente marchi): piano bianco con le righe rosse e blu,
  sponde nere con la luce blu, angoli bianchi grandi e arrotondati, gambe inclinate nere col filo bianco, segnapunti
  alto sopra il centro.
- **Targhette come al calcio balilla:** «BINOTTOLAND» e «AIR HOCKEY», scritta bianca su fondo nero con la striscia
  verde, bianca e rossa, sui due fianchi e sulle due teste.
- **Fisica vera:** aria, piattello, attrito come un tavolo vero.
- **Giocatori:** in due dal vivo (ognuno dal suo telefono, come il calcio balilla) e da soli contro il computer.
- **Regole:** chi apre il tavolo sceglie se arrivare a 5, 7 o 10 (26 dicembre 2026; prima sempre 7), finché non c'è
  il primo gol o a partita finita; dopo un gol il disco va a chi l'ha subito.
- **Gratis.** Chi vince una partita **in due** prende **5 gettoni** nel vassoio della macchinetta del cambio (26 dicembre
  2026), come al ping pong; contro il computer niente premio, e se uno va via la partita non vale più.
- **Si gioca quasi sempre dal computer** (proprietario, 26 dicembre 2026): mouse e inquadratura vengono prima del telefono.

## Modello (`blender/airhockey_build.py` → `blender/airhockey.blend`, `public/lobby3d/models/airhockey.glb`)

- Misure di un tavolo da 7 piedi: tavolo 2,13 × 1,12 m, piano di gioco 1,98 × 0,99 m a 79 cm da terra, sponde alte
  6 cm, porte larghe 26 cm con la bocca alta 3,5 cm (dentro scura e chiusa dietro), vaschetta del disco sotto ogni
  porta. Disco da 63,6 mm, piattelli da 95 mm.
- Pezzi: `tavolo` (fermo), `piano` (trama `blender/textures/airhockey_piano.png` disegnata dallo script: righe,
  cerchi, area della porta, forellini dell'aria ogni 2,5 cm), `schermo_a` e `schermo_b` (i display del segnapunti, li
  disegna il gioco), `disco`, `piattello_rosso`, `piattello_blu`. Il tavolo è lungo X, il rosso difende la porta a X -.
- Telaio: quattro gambe inclinate, traverse lungo i lati e alle teste da gamba a gamba, sbarra di mezzo tra le due
  traverse di testa.
- Nello script il materiale si assegna dopo lo smusso (le facce nuove dello smusso prenderebbero il primo materiale) e
  nessuna superficie sta a filo con un'altra (si mescolerebbero a strisce): fondo della porta e sponde staccati dalla
  cassa, display 2 mm davanti alla cornice.

## Fisica e regole (`public/airhockey-fisica.js`, uguale per server e telefono)

- Coordinate del campo in metri: x lungo il tavolo (rosso a x -, blu a x +), y di traverso, origine al centro.
- Il disco galleggia sul cuscino d'aria: attrito minimo (rallenta di circa 4 cm/s al secondo) più la resistenza
  dell'aria, che conta solo a velocità alte; al massimo 14 m/s.
- Sponde di gomma: rimbalzo 0,86, lungo la sponda perde poco; gli spigoli della porta deviano il disco; nella bocca il
  disco passa e oltre la sponda è gol.
- Piattelli molto più pesanti del disco: lo colpiscono con la velocità della mano (fino a 7 m/s), rimbalzo 0,72; ognuno
  resta nella sua metà, fino alla riga di metà campo.
- Passi da 1/600 di secondo (il disco veloce non attraversa niente). Disco fermo sulla riga di metà per 3 secondi: il
  cuscino d'aria lo spinge piano da una parte.
- **Computer** (`computer`): difende sulla traiettoria del disco (con i rimbalzi), con un piccolo errore che cambia ogni
  mezzo secondo; quando il disco è lento nella sua metà va dietro al disco e tira verso la porta dell'altro. Livello
  0,6 sul server (mano fino a 4,6 m/s). Computer contro computer: partite da 1 a 5 minuti, tutte finite a 7.
- **Disco incastrato nell'angolo dal computer** (corretto il 30 dicembre 2026, sì del proprietario): nella prova, col computer a
  livello 0,7, circa una partita su mille non finiva: schiacciava il disco contro le due sponde e restava lì. Al livello del
  server (0,6) non è mai uscito in 3876 partite simulate, quindi giocando è improbabile che qualcuno l'abbia visto. Se il disco non si sposta per 2 secondi nella metà
  del computer, il computer torna al suo posto per 0,6 secondi e poi ci riprova (`incastrato`). Le partite senza blocco sono
  identiche a prima. Prova: `tests/airhockey.test.mjs`.

## Gioco

- **Server** (`server/club/airhockey-hub.js`, in `worker.js`): partita sul server della Lobby come il calcio balilla,
  fisica 120 volte al secondo, messaggio a chi è vicino 30 volte al secondo (disco con la velocità, piattelli,
  punteggio, i 6 suoni più forti). Messaggio `{type: 'airhockey', action}`: `watch` (chi è a meno di 9 m, ogni 3
  secondi), `unwatch`, `join` (slot 0 rosso, 1 blu), `leave`, `input` (x, y: dove vuole andare il proprio piattello),
  `again` (a partita finita). Da soli il computer prende il posto vuoto; quando arriva il secondo si riparte da 0-0 in
  due; se uno va via il computer continua al suo posto; tavolo vuoto: si ferma. Chi tace da 20 secondi libera il posto.
- **Lobby 3D** (`public/lobby3d/airhockey.js`, posto in `macchinette.js`, `AH`): tavolo a x -13, z 0 lungo x; i posti
  «Air hockey · Rosso» e «Air hockey · Blu» alle teste (`airhockey-0`, `airhockey-1`, anche nell'elenco delle macchine
  della posa: gli altri vedono «la sta usando…»). Da seduti la visuale è da dietro la propria porta, in alto; il
  proprio piattello segue subito il dito o il mouse sul piano (o le frecce / WASD), e va al server al massimo 60 volte al
  secondo. Chi gioca vede il disco previsto (qui sotto), chi guarda il tavolo 80 ms indietro
  mosso tra due messaggi. Segnapunti sui due display (rosso a sinistra, blu a destra, «COMPUTER» o «IN DUE», a fine
  partita chi vince); «Di nuovo» (Spazio) a partita finita. Suoni fatti al volo: colpo di plastica, sponda, disco nella
  porta con il segnale.
- La gatta non sale sul tavolo mentre qualcuno gioca (`gatta-lobby.js`); la mappa delle altezze è rimisurata.
- Prove: `tests/airhockey.test.mjs` (attrito, sponde, gol e porta, tiro e metà campo, partite del computer, messaggio,
  server). Provato in un browser senza finestra con il server dentro la pagina: seduti al rosso contro il computer, il
  piattello segue il mouse, il computer segna, con Bruno al blu si riparte in due.

## Rinfrescata del 26 dicembre 2026

- **Colpi dosati** (`mano` in `airhockey-fisica.js`): ogni comando dice in quanto tempo la mano ha fatto quel pezzo e il
  piattello ci va a quella velocità. Prima scattava sempre a 7 m/s: anche un tocco piano poteva essere un tiro forte.
- **Colpo subito, anche con la rete lenta** (`public/lobby3d/anticipo.js`, anche per il calcio balilla): dall'ultimo
  messaggio il telefono rifà la stessa fisica fino ad adesso, coi comandi che il server non ha ancora visto (`n`, e il
  server risponde `k` e `ka`). Decide sempre il server; la differenza si riassorbe in un attimo.
- **Visuale** calcolata: tutto il tavolo nello schermo con qualunque finestra. Da seduti l'arco col segnapunti non si
  disegna (starebbe davanti al campo). Il modello non cambia: le luci calcolate riconoscono i pezzi dalla forma.
- **Punteggio solo nel tavolo** (scelta del proprietario, 26 dicembre 2026; `public/lobby3d/segnapunti-tavolo.js`, comune
  col balilla): sullo schermo non c'è più. Chi gioca vede un display a LED basso e inclinato dietro la porta in fondo
  (punti, «IN DUE» o «COMPUTER», a quanto si arriva, i 5 gettoni, chi vince); c'è solo mentre si gioca. Chi guarda vede
  l'arco, come prima. «GOL!» e «HAI VINTO!» sono in basso.
- **Effetti** (`public/lobby3d/effetti-tavolo.js`, comuni col balilla): scia nei tiri, cerchi dei colpi, «GOL!», coriandoli,
  strisce luminose che lampeggiano del colore di chi segna, vibrazione, suoni nuovi, soffio dell'aria per chi gioca.
- **Sensibilità**: «🎚» in basso a destra o tasti + e -, salvata sul dispositivo.
- Prove: `anteprima/_prova-hockey-balilla.html` (tavolo da solo, ritardo di rete finto) e
  `anteprima/_prova-hockey-balilla-lobby.html` (nella Lobby vera).

## Da fare

- Provare su staging col server vero, in due su due telefoni.
