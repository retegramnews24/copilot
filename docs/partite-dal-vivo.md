# Partite dal vivo in sala giochi (piano, 4 dicembre 2026)

Richiesta del proprietario: chi è nella Lobby 3D deve vedere la partita degli altri **dal vivo, con i pezzi che si
muovono** (palline, rulli, aste, palette, leva), non solo il risultato. Giochi: i due flipper (Grand Prix e Binotto
GT), le tre slot machine e il calcio balilla.

**Stato (4 dicembre 2026): fatto su staging, non ancora provato in due.** Tappe 1-3 fatte con l'ok del
proprietario; resta la tappa 4 (prova in due su staging). Cosa è stato fatto davvero: «Fatto» qui sotto.

## Fatto (4 dicembre 2026)

- **Giochi occupati** (scelta del proprietario): se qualcuno gioca, un altro non può giocare. Flipper: una persona
  per tavolo. Calcio balilla: al massimo due per lato. Cabinati e Pong: finché c'è un posto libero (quelli da un
  posto sono occupati da una persona). Slot: una persona per macchina (già così, ora funziona davvero col server).
  Il tasto dice «… · occupato · sta giocando Nome» e premerlo non apre niente e non scala gettoni (`gameBusy` in
  `sedute.js`, guardando la posa degli altri). Il controllo è sul telefono: se due persone premono nello stesso
  istante possono entrare tutte e due (con 7-8 persone nel club non si è fatto il controllo sul server).
- **Record dei flipper** provati col server vero (`tests/flipper-runtime.test.mjs`, in `test:multiplayer-runtime`):
  la partita annunciata e il punteggio entrano nella classifica, che arriva a tutti nel club e a chi si collega
  dopo; un punteggio senza partita annunciata non entra. Sul tavolo in attesa tutti vedono il record sul vetro e la
  classifica che gira sul display.
- **Flipper.** `public/flipper/live.js`: `pack` (la fotografia, un elenco di numeri: circa 190 caratteri, sotto i
  512 dei messaggi della Lobby), `validLive` (la controlla anche il server), `liveView` (chi guarda: 110 ms indietro,
  pallina, palette e rampa tra due fotografie, i suoni una volta sola). `server/club/club-pinball-live.js`
  (`PinballLive`, in `worker.js` e `messaggi.js`): gira le fotografie solo da chi ha la posa del flipper di quel
  tavolo, al massimo una ogni 38 ms, a chi ha mandato `pinball-watch` negli ultimi 8 secondi; tiene in memoria
  l'ultima per chi arriva. `flipper3d.js`: chi gioca manda 20 fotografie al secondo (una al secondo a partita
  finita) e `end` quando lascia; chi è a circa 9 m manda `pinball-watch` ogni 3 secondi (`off` quando si allontana)
  e vede pallina, palette, leva, pulsanti, luci, vetro e display col punteggio dell'altro («FINE PARTITA» a partita
  finita), con i suoni al 40%. Chi gioca a un tavolo vede la sua partita, non quella degli altri; con due persone
  allo stesso tavolo chi guarda segue la prima finché si fa sentire.
- **Slot.** Trovato un guasto: il server lasciava passare nella posa solo le macchinette `vend`, `pop`, `dog` e
  `coin` (`club-machines.js`), e il giro della slot era scritto con `:` e `,`, che la posa non accetta: **il giro non
  arrivava mai agli altri** (e una slot la potevano usare in due). Ora le tre slot sono nell'elenco e il giro si
  scrive «2047-40-0» (puntata, tre simboli, gettoni, BTN); «2» vuol dire leva tirata, risultato in arrivo: chi guarda
  vede partire leva e rulli subito, poi si fermano sugli stessi simboli. Chi arriva a macchina ferma vede i simboli
  dell'ultimo giro (`land` in `slot.js`), chi arriva a giro iniziato vede girare i rulli.
- **Balilla.** Palla e aste nel messaggio in numeri interi (`packBallRods` e `readField` in `balilla-rules.js`): il
  campo passa da circa 650 a circa 220 caratteri. Nel messaggio c'è l'ora del server (`t`); chi guarda (non seduto)
  vede il tavolo 80 ms indietro con palla e aste mosse tra due messaggi arrivati (in `balilla.js`), chi gioca come
  prima.
- **Prove.** `tests/partite-dal-vivo.test.mjs` (fotografie di partite intere sui due tavoli, chi guarda, server,
  posa delle slot, balilla); `balilla-runtime` legge il formato nuovo. Passate `release:check`, `format:check`,
  `npm test` (76 file), `test:multiplayer-runtime`, `test:pagine`. Nell'anteprima (`/_prova-lobby.html`) una partita
  finta mandata al Grand Prix: punteggio sul vetro e sul display, pallina che si muove sul piano, nessun errore.

## Com'è oggi

| Gioco | Chi calcola | Cosa passa dal server | Cosa vede chi guarda |
| --- | --- | --- | --- |
| Calcio balilla | il **server** della Lobby (`balilla-hub.js`, fisica di `balilla-rules.js` 120 volte al secondo) | tutto il tavolo 30 volte al secondo (palla, 8 aste, punteggio, suoni): circa 650 byte a messaggio | **già tutto dal vivo**, per chi è in sala giochi |
| Flipper | **solo il telefono di chi gioca** (`physics.js`, `physics-gt.js`) | inizio partita, punteggio finale, e nella posa i pulsanti premuti o la leva (5 volte al secondo al massimo) | il personaggio con le mani sui pulsanti; il tavolo resta **in attesa** (luci che girano, niente pallina, palette ferme) |
| Slot | il **server** estrae i simboli (`club-wallet.js`), i rulli li anima ogni telefono (`slot.js`) | nella posa di chi gioca: il risultato del giro (`k` = puntata e simboli, `n` = numero del giro) | **già la stessa macchina che gira con gli stessi simboli**, leva e monete comprese; però parte solo quando arriva il risultato e chi arriva a giro iniziato non vede niente fino al giro dopo |

In breve: **il balilla c'è già, le slot quasi, il flipper manca del tutto.** Il lavoro grosso è il flipper.

Dettagli che contano per il piano:

- Il balilla manda a chi guarda la posizione e la velocità della palla; il telefono la fa proseguire al massimo 33
  ms e poi la insegue (`draw` in `balilla.js`). Con la rete del telefono che arriva a scatti, palla e aste possono
  saltellare un po'. Chi entra in sala giochi riceve subito tutto il tavolo (messaggio `watch`).
- Il flipper non si può far «rigiocare» uguale sugli altri telefoni partendo dai soli comandi: la fisica usa `sin`,
  `cos`, `atan2` e numeri a caso (scossone, uscita del pozzetto), che non danno lo stesso risultato al bit su tutti i
  dispositivi (il biliardo per questo usa solo + − × ÷ e radice). Basta una differenza piccolissima e dopo qualche
  secondo la pallina degli altri va da un'altra parte. Quindi **chi gioca manda le posizioni**, non i comandi.
- La posa del club passa al massimo 5 volte al secondo: va bene per le slot (pochi momenti), è troppo lenta per una
  pallina di flipper. Il flipper ha bisogno di un messaggio suo, come il balilla.

## Piano a tappe

### Tappa 1 — Flipper dal vivo (la più grossa)

**Cosa si manda.** Il telefono di chi gioca manda **20 volte al secondo** un messaggio piccolo `pinball-live` con:
tavolo (`gp` o `gt`), numero progressivo, fino a 3 palline (x, y e, se è su una rampa, a che punto della rampa),
angolo delle palette (2 o 3), leva tirata (0-1), pulsanti premuti, luci accese (bumper, fionde, bersagli, inserti:
un numero solo con un bit per luce), punteggio, pallina in gioco, e i suoni dall'ultimo messaggio. Numeri arrotondati
al millimetro e al centesimo di radiante: circa **120-180 byte a messaggio**.

**Cosa fa il server.** Non calcola niente: controlla che chi manda stia davvero giocando a quel tavolo (posa
`flipper` o `flipper-gt` e partita annunciata), al massimo 25 messaggi al secondo a testa, e lo gira a chi guarda
quel tavolo. Chi guarda si segna come al balilla (`pinball-watch` ogni 3 secondi, solo a circa 9 m dal tavolo: scelta del
proprietario, vedi in fondo). Il
server tiene **l'ultimo messaggio di ogni tavolo in memoria** (non nello storage, niente scritture): chi arriva a
partita iniziata lo riceve subito e vede la pallina dov'è. Se chi gioca tace da 5 secondi (app chiusa, rete caduta)
il tavolo torna in attesa per tutti.

**Come si muove fluido per chi guarda.** Il telefono di chi guarda disegna la partita **circa 100 ms indietro** e
muove la pallina **tra due messaggi già arrivati** (va da uno all'altro, senza indovinare il futuro): così non ci sono
salti quando la pallina sbatte. Se un messaggio arriva tardi, per un attimo prosegue con l'ultima velocità. Sulle
rampe la posizione si ricalcola con la stessa funzione del gioco (`rampPos`). Le palette si muovono verso l'angolo
ricevuto con la stessa velocità della fisica, così uno scatto non si perde. Lampadine, bumper che si accendono,
display col punteggio e leva arrivano dal messaggio. Niente fisica sul telefono di chi guarda: solo disegno.

**Pezzi di codice.** `flipper3d.js` (un modo «guarda» accanto al modo «gioca», che usa lo stesso disegno di oggi),
un file nuovo nel server del club (`club-pinball-live.js`, accanto a `club-pinball.js`) chiamato da `messaggi.js`,
`app.js` per far passare i messaggi alla Lobby 3D. Prova nuova: messaggi rifiutati da chi non gioca, ultimo stato a
chi arriva, tavolo in attesa quando chi gioca tace.

### Tappa 2 — Slot: partenza insieme alla leva e chi arriva a giro iniziato

Le slot sono già condivise; restano due ritocchi.

1. **Partenza con la leva.** Oggi gli altri vedono partire i rulli solo quando il server ha risposto (circa 0,3-0,6
   secondi dopo, più l'attesa della posa). Si aggiunge alla posa un numero «leva tirata»: chi guarda vede la leva
   scendere e i rulli partire subito, e quando arriva il risultato si fermano sugli stessi simboli, come per chi
   gioca (è già così che funziona `start(null)` e poi `result`).
2. **Chi arriva a giro iniziato** vede la macchina ferma sui simboli dell'ultimo giro (oggi restano quelli di
   partenza finché non si tira di nuovo).

Pesa pochissimo: due numeri nella posa, che passa già. Pezzi: `slot.js`, `macchinette.js`, `posa.js` (client e
server).

### Tappa 3 — Balilla: più fluido e messaggi più leggeri

Il balilla si vede già dal vivo; si può migliorare come si vede e quanto pesa.

1. **Più fluido:** lo stesso sistema del flipper (disegnare 70-100 ms indietro e muovere palla e aste tra due
   messaggi arrivati), al posto di «prosegui 33 ms e poi insegui». Solo per chi guarda; chi gioca continua a vedere
   le sue aste subito.
2. **Più leggero:** il tavolo in un formato più corto (numeri in fila invece dei nomi): il campo da circa 650 a
   circa 220 byte, il messaggio intero (con posti e stato) da circa 780 a circa 350. Con 30 messaggi al secondo vuol
   dire da circa 85 a circa 38 MB all'ora per ogni telefono in sala giochi, giocatori compresi.

### Tappa 4 — Prova in due su staging

Due telefoni (o telefono e computer) in sala giochi: uno gioca, l'altro guarda, per ogni gioco; entrare in sala a
partita iniziata; chiudere l'app di chi gioca a metà; rete lenta (Wi-Fi lontano). Guardare anche se il telefono di
chi guarda scalda.

## Peso su telefono e rete

| Gioco | Messaggi | Rete per chi guarda | Lavoro del telefono di chi guarda |
| --- | --- | --- | --- |
| Flipper | 20 al secondo, ~150 byte | circa 3 kB/s, 11 MB all'ora per tavolo in uso; chi gioca manda lo stesso | basso: niente fisica, solo disegno (oggi il tavolo in attesa si ridisegna già) |
| Slot | uno a giro, nella posa | quasi niente | come oggi |
| Balilla | 30 al secondo | prima ~23 kB/s, ora ~10 kB/s | come prima |

Il server della Lobby non fa calcoli nuovi per il flipper: gira solo messaggi. Il balilla si manda solo a chi è in sala
giochi (come oggi), il flipper solo a chi è a circa 9 m dal tavolo: chi è al bar o al cinema non riceve niente.

## Domande al proprietario

Le risposte vanno scritte qui sotto e in `docs/stato.md`, «Decisioni già prese».

1. Flipper: per chi guarda si sentono anche i suoni della partita (bumper, palette, pallina persa)?
2. Flipper: da dove si vede la partita degli altri?
3. Slot: le monete nel vassoio degli altri si vedono?
4. In che ordine fare le tappe?

Risposte del proprietario (4 dicembre 2026):

1. **Sì, più piano**: chi guarda vicino al flipper sente i suoni della partita, più bassi che per chi gioca.
2. **Solo vicino al flipper**: la partita si vede a pochi metri dal tavolo (circa 9 m, la stessa distanza a cui
   oggi si accendono le luci del tavolo, `live` in `flipper3d.js`); da più lontano il tavolo resta in attesa e non
   arriva niente dalla rete. `pinball-watch` si manda solo da lì.
3. **Vassoio privato com'è**: chi guarda vede cadere le monete durante il giro, poi il vassoio mostra solo le sue.
4. **Tutto insieme**: le tre tappe in un lavoro solo, con una prova in due su staging alla fine (tappa 4).
