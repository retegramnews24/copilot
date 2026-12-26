# Binottocoin, gettoni e macchinetta cambia-gettoni (Lobby 3D)

## Decisioni del proprietario (28 novembre 2026)

- **Binottocoin (BTN):** la moneta ufficiale del circolo. È una **moneta d'oro, piena (senza foro), con la B in
  rilievo**. Serve nelle macchinette del cibo: hot dog, Binotto Cola, popcorn, caffè, tè e le altre bevande, patatine
  e tutti gli snack costano **1 BTN** ciascuno.
- **100 BTN a testa** (scelta del proprietario, 5 dicembre 2026; dal 28 novembre erano 50): chi aveva già il
  portafoglio riceve i 50 BTN di differenza una volta sola, appena il server legge il suo portafoglio (entrando).
- **Gettoni:** servono per gli arcade, il biliardo e i vari cabinati a gettone (coin-op), non per il cibo.
  Sono **d'ottone, con il foro in mezzo e la scanalatura** ad anello sulle due facce, come i gettoni di una volta.
- **Cambio:** **1 BTN = 5 gettoni**, e anche **indietro**: la macchinetta riconverte i gettoni in BTN allo stesso
  cambio, **5 gettoni = 1 BTN** (scelte del proprietario, 28 novembre 2026). Il **tasto «↔» sta sulla macchinetta**
  (sulla piastra della moneta, sotto la freccia: `tasto_cambio` nel modello) e gira i tasti, che diventano azzurri
  «5 · 25 · 50 gettoni → 1 · 5 · 10 BTN» (messaggio `wallet-change` con `back: true`).
- **Stessa fessura, stessa bocca:** BTN e gettoni si mettono dalla **stessa fessura** e quello che esce (gettoni, o
  BTN col cambio indietro) cade dalla **stessa bocca nella vaschetta**.
- **Vassoi:** quello che esce dalla macchinetta e le vincite delle slot **restano nel vassoio** di quella macchina,
  **solo per te**, e si accumulano; **ci restano anche se esci** dal circolo. Si prendono con un **tocco sul vassoio
  o «Prendi · N gettoni» (P)** e vanno nel saldo (messaggio `wallet-take`, `m` coin o slot-rossa/oro/nera). Per
  giocare o cambiare si usa il saldo: quello che sta nel vassoio va preso prima. Sul server: `vassoio` nel
  portafoglio; ognuno vede nei vassoi solo le sue monete.
- **Ordine dei lavori:** prima l'economia (i BTN a tutti e il cambio nella macchinetta); i prezzi dei giochi in
  gettoni si decidono dopo.

## Regole dei giochi (scelte del proprietario, 28 novembre 2026)

- **Soldi iniziali: 100 BTN** a testa (5 dicembre 2026; dal 28 novembre erano 50).
- **Si pagano 1 gettone a partita:** cabinati della sala giochi (Pong, Moto Trial, Acquedotto!, Lunar Lander, Number
  Connect, F1 on paper!, Golf, Giulio e Binotto Simulator, Ruggine 89), i due flipper, biliardo, calcio balilla e la
  Zona Operativa (**1 gettone a ogni entrata**, nella gettoniera sulla porta blindata (come quelle dei cabinati), che si
  apre solo col gettone; gli amici che passano con te entrano gratis; poi si gioca quanto si vuole). Finita la
  partita, per rigiocare si paga di nuovo. Nelle partite in più **ognuno mette il suo gettone**.
- **Senza gettoni non si gioca:** il gioco dice «INSERT COIN · servono gettoni» e manda alla macchinetta dei gettoni.
  Guardare resta gratis.
- **Premi: chi vince prende sempre 5 gettoni**, che **cadono nel vassoio della macchinetta del cambio**, solo per lui:
  si prendono lì («Prendi») e si possono cambiare in BTN (scelta del proprietario, 28 novembre 2026; prima era 1 BTN
  nel saldo). **In BTN paga solo il jackpot delle slot.** Vale da soli o in più, contro persone o contro bot e IA:
  arcade, biliardo,
  calcio balilla, flipper, Zona Operativa e tavoli. **Nessun tetto** ai premi.
- **Chi vince, gioco per gioco** (scelte del proprietario, 28 novembre 2026): **Pong online** chi vince la partita
  (sempre contro una persona); **ping pong della sala giochi** (7 dicembre 2026) chi vince la partita in due, che è
  gratis (si gioca solo in due; da soli si palleggia, senza premio; `docs/ping-pong.md`, «In due»); **air hockey**
  (26 dicembre 2026) chi vince la partita in due, gratis; contro il computer niente premio; **Zona Operativa** ogni persona della squadra che vince (i bot no, in pareggio
  niente); **Moto Trial** solo nelle corse multiplayer: su ogni circuito punti in ordine d'arrivo (10, 8, 6, 5, 4,
  3, 2, 1), quando il primo pilota finisce il 10° circuito vince chi ha più punti (a parità più primi posti, poi
  più secondi…), servono almeno due piloti in classifica; **Binotto Simulator** 5 gettoni al proprietario della
  scuderia che vince ogni gara, e a fine campionato 5 a quello del campione piloti e 5 a quello della scuderia campione
  costruttori (stessa scuderia: 10); **Giulio Simulator** niente premio (si paga il gettone, si guida tranquilli).
- **Vincere nei giochi da soli** (flipper, Acquedotto!, Lunar Lander, Number Connect, Moto Trial…): superare il
  **record di tutti** in quel gioco, anche di 1 punto (dal 7 dicembre 2026; prima era il record personale). Regole
  gioco per gioco qui sotto, «Pagare e vincere gioco per gioco».
- **Cinema: sempre gratis.**
- **Sala tavoli: Lega Giochi Binottoland.** Per giocare ai tavoli ci si iscrive alla Lega: **1 BTN a settimana**,
  pagato in anticipo, **rinnovo automatico ogni 7 giorni**, poi tutti i giochi della sala tavoli senza limiti (le
  vittorie danno lo stesso premio, 5 gettoni). Al rinnovo, **se non hai 1 BTN, una settimana di credito** (il saldo va a -1 e lo
  paghi col prossimo BTN che arriva); alla settimana dopo, se sei ancora sotto, l'iscrizione si sospende.

## Pagare e vincere gioco per gioco (scelte del proprietario, 7 dicembre 2026)

Dall'analisi di Fable «analisi giochi vincite». Il proprietario ha deciso gioco per gioco quanto si paga, quanto dura
la partita e cosa si vince.

- **Record di tutti:** nei flipper e nei giochi a punti il record è **uno solo per tutti** (il punteggio più alto di
  chiunque). Vince **5 gettoni** chi lo supera, **anche di 1 punto** (nei tempi di 1 millesimo). Il primo punteggio
  di un gioco senza record lo fissa e basta. Battere solo il proprio record non basta più.
- **Giochi da soli, 1 gettone all'apertura** e si gioca **finché non si esce** (nessun tempo; rivincite, livelli,
  missioni e partite nuove gratis): Ruggine 89, Pong contro il computer, Acquedotto!, Lunar Lander 3D, Number Connect,
  Moto Trial da soli, Giulio Simulator e Binotto Simulator.
- **Giochi a record** (Acquedotto! livello più alto, Lunar Lander somma dei 5 atterraggi migliori, Number Connect
  punti, Moto Trial da soli tempo dei 10 circuiti di fila, vince il più basso): **al massimo un premio per gettone**,
  anche se nella stessa apertura il record si supera più volte (il record sale lo stesso).
- **Pong contro il computer:** 5 gettoni solo per la **prima partita vinta** dopo il gettone.
- **Ruggine 89:** **niente premio per la singola gara**.
- **Premio del finale: 10 gettoni, una volta sola per gioco**, a chi finisce tutti i livelli: Lunar Lander (5
  missioni), Ruggine 89 (30 livelli), Moto Trial da soli (10 circuiti). **Acquedotto! niente finale** (i livelli non
  finiscono).
- **Flipper:** 1 gettone a partita da 5 palline (resta così); premio a chi supera il record di tutti del tavolo (il
  primo della classifica). Il **salva pallina vale una volta sola per pallina**. Classifiche e record dei flipper
  azzerati una volta sola con questa correzione.
- **Cluedo:** il gioco non c'è più (tolto prima di questa scelta), quindi niente premio da collegare.

Come funziona sul server (`server/club/club-wallet.js`):

- **Record di tutti:** `RECORDS_KEY` (`recordTutti`) nello spazio della Lobby, `beatRecord`; Moto Trial in
  `LOWER_WINS` (vince il tempo più basso). Il flipper legge il record di tutti dal primo della classifica del tavolo
  (`recordPinball` → `serverRecord`), Number Connect dal primo della sua classifica (`numberConnectRoute` in
  `lobby-hub.js`, premio con `ticketPrize`).
- **Un gettone, finché non si esce:** il server non sa quando si esce dal cabinato, quindi i punteggi e il finale
  valgono entro **6 ore** dall'ultimo gettone di quel gioco (`SCORE_TTL`); il biglietto si consuma solo col premio
  (un premio per gettone). Le vittorie (Pong, giochi a premio del Lunapark) consumano il biglietto come prima.
- **Finale:** messaggio `arcade:record` con `final: true` (Lunar Lander, Ruggine 89; Moto Trial con
  `moto-trial:record`) → `/api/record` → `wallet-record` con `final`; il portafoglio ricorda i finali presi
  (`finali`), `FINAL_GAMES` e `FINAL_PRIZE`.
- **Una volta sola** (`resetRecordsOnce` in `server/club/club-pinball.js`, segno `recordReset`): classifiche e record
  personali dei flipper azzerati, record di tutti di Acquedotto! e Lunar Lander presi dal più alto dei record
  personali già salvati. Succede al primo giro della Lobby dopo il rilascio, una volta su staging e una su `main`.
- Prove: `tests/club-wallet.test.mjs`, `tests/pinball-top.test.mjs`, `tests/flipper-salva.test.mjs`.

## Regalo di ogni giorno (scelta del proprietario, 7 dicembre 2026)

- **10 BTN al giorno** a chiunque entra nell'app almeno una volta: ogni giorno dopo mezzanotte (ora italiana) la
  prima entrata li dà. Valgono già dal giorno in cui è arrivata la funzione.
- I BTN **si ritirano alla cassa**: cadono nel vassoio della macchinetta del cambio in Lobby (`coin`), come i premi; se
  non si ritirano si accumulano.
- **Messaggio di ringraziamento** in una finestra nell'app (scelta del proprietario: con le emoji), che resta finché
  non si preme OK (se l'app si chiude prima, torna la volta dopo):
  «Ciao @nomeutente! 👋 / Grazie di essere passato anche oggi da Binottoland 💛 / 🎁 Ti abbiamo messo da parte 10 BTN:
  li ritiri alla cassa, la macchinetta del cambio in Lobby, sempre nel solito posto. / 🎰 🎡 🎬 🎲 Divertiti con tutte
  le attrazioni: sala giochi, Lunapark, cinema, tavoli e tutti i giochi del circolo. / A domani!» (senza nome utente
  Telegram, il nome).
- Codice: `giftDaily` e `giftSeen` in `server/club/club-wallet.js` (campi `regalo` e `regaloDaLeggere` del
  portafoglio, `romeDay` per il giorno italiano); il regalo si dà quando si apre il collegamento della Lobby
  (`socketRoute` in `server/lobby/lobby-hub.js`); il saldo porta `regalo` finché il messaggio non è visto; l'app apre
  la finestra (`showGift` in `public/portafoglio-app.js`) e con OK manda `wallet-regalo-visto` (`messaggi.js`). Prova
  in `tests/club-wallet.test.mjs`.

## BTN dati dall'amministratore (7 dicembre 2026)

- Con la riga di comando (tasto `, solo l'amministratore): `/load N btn @utente` mette N BTN nel vassoio della
  macchinetta del cambio di quella persona, senza avvisi. Tutto in `docs/riga-di-comando.md`.

## La macchinetta cambia-gettoni

- **Posto:** sul mobile della radio (credenza di noce), **a sinistra della radio** guardando il mobile dall'atrio,
  girata verso la stanza come la radio. Dal 9 dicembre 2026 il mobile sta sulla parete della sala tavoli (spostato dal
  proprietario in `blender/sala-giochi.blend`): mobile x 2,576, z -5,443; radio x 3,062, z -5,405, girata di 9 gradi;
  macchinetta x 1,865, z -5,354 (`COIN` in `macchinette.js`, con `yaw` 0: guarda verso +z).
- **Aspetto:** stile sala giochi ma piccola, da bancone: **cromata e arancio**, larga 35 cm, alta 55, profonda 30
  (con la vaschetta 38). Insegna inclinata con le lampadine attorno (due gruppi che si accendono a turno), pannello
  arancio davanti, fianchi arancio con il filo cromato, bocca dei gettoni con la cornice luminosa e vaschetta cromata
  che sporge.
- **Come si usa:** si sceglie quanti BTN cambiare con i **tasti 1 · 5 · 10 BTN** (5, 25 o 50 gettoni), si mette la
  moneta BTN nella **fessura** (in piedi, sulla piastra cromata a destra), il **display** mostra l'importo e i gettoni
  che escono, e i **gettoni cadono** uno alla volta dalla bocca nella vaschetta. Sulla targa a sinistra «1 BTN =
  5 GETTONI».

## Modello

`blender/gettoni.blend` → `public/lobby3d/models/gettoni.glb` (circa 800 KB, 23.600 triangoli: quasi tutti nel
rilievo della moneta). Lo script che lo costruisce è dentro il file (testo `gettoni_build.py`). Davanti verso -Y in
Blender (+z in three), base sul piano del mobile (z = 0), centro in x e y. I pezzi che si muovono o si stampano sono
oggetti a parte, già al loro posto, con l'origine nel punto dove si muovono:

- `corpo` (scocca, bocca, vaschetta, scatola dell'insegna) e `pannello` (cornici, piastra e fessura della moneta,
  freccia luminosa): fermi;
- `insegna` (scritta «GETTONI»), `display`, `targa` («1 BTN = 5 GETTONI»): la faccia davanti ha UV da 0 a 1 per la
  scritta che disegna il gioco;
- `tasto_1`, `tasto_5`, `tasto_10`: origine dietro, si premono verso +Y; faccia davanti con UV da 0 a 1;
- `lampadine_a`, `lampadine_b`: materiali a parte (`lampadina_a`, `lampadina_b`) per farle rincorrere;
- `moneta_btn`: in piedi davanti alla fessura (facce verso ±X), origine al centro: entra scorrendo verso +Y. Su una
  faccia il **pagliaccio di Binotto Corsa Competizione coniato in rilievo**, preso dall'icona
  (`public/lobby3d/corsa-competizione.jpg`, griglia alzata dove l'immagine è chiara); sull'altra il **simbolo BTN**:
  una B coniata con i bordi smussati e **tre aste verticali** che escono sopra e sotto (come la ₿ del Bitcoin, che ne
  ha due), con un giro di perline sotto il bordo. Scelte del proprietario del 28 novembre 2026: per la moneta vale la
  sua immagine, anche se di solito niente foto di persone come loghi;
- `gettone`: uno solo, sdraiato nella vaschetta, origine al centro, largo 3,5 cm (più grande del vero, scelta del
  proprietario): il gioco lo copia per ogni gettone che cade dalla bocca.

## Codice (28 novembre 2026)

- **Saldo sul server** (`club-wallet.js`, chiave `wallet:<id>` nello spazio della Lobby): chi non ce l'ha parte con
  100 BTN e 0 gettoni (`WALLET_START`). Il campo `dote` dice quanti BTN iniziali ha già avuto quel portafoglio (senza
  campo: 50); se è sotto `WALLET_START`, `load` aggiunge la differenza e salva, una volta sola. Messaggi della Lobby: `wallet` (chiedi il saldo), `wallet-change` (`btn` 1, 5 o 10: +5 gettoni
  per BTN), `wallet-pay` (`m` vend, dog o pop, `k` la scelta del popcorn). Il telefono li tiene in coda finché il
  server conferma (`ack`); un numero (`ref`) già visto non si paga due volte; il saldo non va mai sotto zero. La
  risposta `{type:'wallet', btn, gettoni, ok}` rimette il saldo giusto sul telefono. Prova:
  `tests/club-wallet.test.mjs`.
- **Prezzi:** caffè, bevande e snack 1 BTN, hot dog 1, popcorn 1, Binotto Cola 1, **popcorn e cola insieme 2**, birra
  del distributore 1 (dall'8 dicembre 2026, `docs/frigo-birre.md`). Il
  tasto paga solo se il saldo basta, altrimenti il display dice «SALDO · serve 1 BTN» e suona l'errore. Chi guarda
  un altro che ordina non paga niente.
- **Macchinetta** (`public/lobby3d/gettoni.js`, `createCoinChanger`; in `macchinette.js` `COIN` (fino all'8 dicembre 2026 x 5,95, z -3,73, col piano del mobile diviso in tre parti uguali; dal 9 dicembre dove l'ha messa il proprietario, vedi «Posto»), sul
  mobile a 1 m, girata verso la stanza): «Usa · Gettoni (E)», la visuale va davanti. Si tocca 1, 5 o 10 BTN: la
  prima moneta arriva col pagliaccio verso di te, si gira ed entra nella fessura (con 5 e 10 ne entrano tre), il
  display conta, i gettoni cadono uno alla volta nella vaschetta, poi «FATTO! +N GETTONI». I gettoni vanno subito
  nel saldo; la vaschetta si svuota quando te ne vai. Lampadine a turno (più svelte mentre cambia). Una persona alla
  volta e gli altri vedono il cambio (`use.m = 'coin'`, `k` i BTN). Mentre sei a una macchinetta in alto c'è il
  saldo («Saldo: 97 BTN · 25 gettoni»).
- **Suoni** (`vendingSounds` in `vending.js`, squillanti come monete vere): `moneta` (rotola e rimbalza dentro),
  `gettone` (ogni volta un po' diverso), `cambio` (din-din-din e pioggia di monete).
- **INSERT COIN** che lampeggia in basso sugli schermi dei cabinati della sala giochi e, tra un giro e l'altro della
  classifica, sul display dei due flipper (scelta del proprietario).
- Prova locale: `public/_prova-gettoni.html` (fuori da git, portafoglio finto). Provato nell'anteprima: 10 BTN →
  90 BTN e 50 gettoni, moneta col rilievo che entra.

## Codice dei giochi (28 novembre 2026)

- **Gettoni all'avvio** (`payGame` in `lobby3d.js`, `wallet-play` in `club-wallet.js`): nella Lobby 3D si paga 1
  gettone aprendo un cabinato, il biliardo, una partita al flipper, accendendo Pong sul monitor e a ogni entrata nella
  Zona Operativa (il calcio balilla lo paga il server, vedi sotto). Senza gettoni: «INSERT COIN ·
  servono gettoni» e il gioco non parte (alla Zona la porta resta chiusa). Ogni partita pagata lascia un biglietto per
  quel gioco (al massimo 5), che serve al premio del record.
- **Premi dal server** (5 gettoni nel vassoio `coin`, `PRIZE_GETTONI` e `prize` in `club-wallet.js`):
  `/lobby/result` (tavoli, biliardo, F1 on paper!, Golf) dà il premio a ogni vincitore che non è un
  bot, una volta sola per risultato; il calcio balilla **niente premi** (scelta del proprietario, 30 novembre 2026); il
  flipper al record personale battuto (punteggio già controllato dal server, `club-pinball.js`); Number Connect al
  record personale (partita rifatta dal server). Sempre con `/lobby/result`: Pong online (`pong-server.js`,
  `sendResult` a fine partita), Zona Operativa (`zona-server.js`, `finish`), Moto Trial (`moto-trial-server.js`,
  `arrive` e `standings`: punti nello stato della corsa, che il gioco fa vedere nella riga «Corsa N · … punti · 2°» e a
  fine serie), Binotto Simulator (`simulator/prizes.js`, `collectPrizes`: segna gare e campionati già premiati in
  `s.prized`, la prima volta non premia le gare vecchie; `mode: 'simulator'`, quindi niente avviso 🏆 e niente
  classifica della Lobby, il Simulator ha già i suoi).
- **Iscrizione alla Lega nella Lobby 3D:** appena entri nella sala tavoli senza Lega compare il riquadro «Lega Giochi
  Binottoland» con «Iscriviti · 1 BTN» e «Non ora» (senza BTN dice di cambiare i gettoni); ricompare a ogni entrata.
  Lo stesso riquadro lo usa l'app quando un tavolo risponde «serve la Lega» (`leaguePrompt` in `lobby3d.js`,
  `league` in `app.js`); fuori dalla 3D resta la domanda del telefono.
- **Record e vittorie dai giochi da soli** (messaggio `arcade:record` dal gioco → `/api/record`, serve il biglietto
  della partita pagata): Acquedotto! (livello finito più alto), Lunar Lander 3D (somma dei migliori atterraggi),
  Pong contro il computer (partita vinta), Moto Trial da soli (tempo dei 10 circuiti) e i finali. Dal 7 dicembre 2026
  vale il record di tutti, un premio per gettone: «Pagare e vincere gioco per gioco».
- **Il gettone lo scala il server quando la partita comincia** (analisi Fable, area 12, M4; scelte del proprietario,
  30 novembre 2026): flipper, calcio balilla, Pong online, F1 on paper!, biliardo, Golf. Il gettone messo dal telefono
  (cabinato, flipper, balilla, pagina Giochi) lascia un «ingresso» per quel gioco (`SERVER_GAMES`, al massimo 3,
  valgono 6 ore); quando la partita comincia il server consuma l'ingresso (`enterGame` in `club-wallet.js`) oppure, se
  non c'è, scala lui un gettone; senza nessuno dei due risponde INSERT COIN e la partita non parte. Dove: flipper
  all'annuncio di inizio (`pinball-start`, il punteggio di una partita non pagata non vale); **balilla come uno
  vero** (scelta del proprietario, 30 novembre 2026, analisi Fable area 13): la partita la paga **uno solo**, chi si
  siede al tavolo vuoto (chi arriva dopo gioca gratis); a fine partita «di nuovo» costa un gettone a chi lo preme;
  senza gettoni INSERT COIN (al tavolo vuoto non ci si siede, a fine partita non riparte); il telefono non paga niente
  da solo, il server manda il saldo nuovo a chi ha pagato; Pong quando ci si siede, una volta per partita, e la rivincita
  chiede un gettone nuovo a tutti e due; F1, biliardo e Golf quando si crea la partita (`/lobby/create`) o si entra
  (`join`), e se poi non si entra il gettone torna (`refundGame`). I giochi lontani dalla Lobby chiedono il gettone
  con `/lobby/charge` (percorso interno). **Zona Operativa:** si paga l'entrata alla gettoniera e **un gettone vale un
  premio solo** (scelta del proprietario): il premio della squadra che vince consuma l'ingresso; senza ingresso niente
  premio (gli amici che passano gratis con te giocano ma non vincono gettoni). **Flipper:** vale il premio chi supera
  il record di tutti del tavolo, anche di 1 punto (dal 7 dicembre 2026; prima il record personale).
- **Altri controlli** (analisi Fable, area 12): slot al massimo un giro ogni 2 secondi a testa (`SLOT_GAP`); il premio
  di un tavolo parte anche quando il risultato si recupera dopo (solo per i tavoli creati da quando c'è il recupero);
  chi vince un premio dal server lo vede subito (il saldo nuovo arriva ai suoi collegamenti); Moto Trial: premio solo
  se almeno due piloti hanno finito metà dei circuiti.
- **Pagamenti fuori dalla Lobby 3D** (analisi Fable, area 12, M3): nel Lunapark (giostre, giochi a premio, chioschi)
  e nella pagina Giochi il gettone o il BTN si pagano con una richiesta normale, `/api/pay` (`{type: 'wallet-play',
  game}` o `{type: 'wallet-pay', m}`, `/lobby/pay` in `lobby-hub.js`), perché il collegamento della Lobby i pagamenti li
  accetta solo con la 3D aperta. Il parco parte solo quando il server ha detto sì (`lunapark-paid` con la risposta vera,
  fino a 15 secondi di attesa); così il pagamento lascia anche il biglietto e il premio dei giochi arriva nel vassoio.
- **Controlli sui premi dichiarati dal telefono** (analisi Fable, area 12, M1 e M2; `club-wallet.js`): la vittoria
  vale solo per Pong contro il computer e i giochi a premio del Lunapark (Ruggine 89 non più dal 7 dicembre 2026) (tiro, pesca, anelli, pugno, coda
  del calcinculo, autoscontri: `WIN_GAMES`); il punteggio solo per Acquedotto! (al massimo livello 100) e Lunar Lander
  3D (al massimo 5000), numeri interi (`SCORE_CAP`). Solo questi giochi lasciano il biglietto quando si pagano: giostre
  e giochi premiati dal server no. Tra il gettone e la vittoria o il record passano almeno 10 secondi (`MIN_PLAY`),
  meno per i giochi veloci del parco: pugno 2 s, pesca e anelli 3 s, tiro 5 s, di più per Ruggine 89 (30 s) e Pong
  contro il computer (20 s) (`MIN_PLAY_BY`; prima il pugno vinto al primo colpo perdeva il premio, analisi Fable area
  13, R3 e R5). Ogni biglietto usato fa ripartire l'attesa: 5 biglietti pagati insieme non danno 5 vittorie di fila.
  **Gettoniera della Zona con già 3 ingressi pagati:** il gettone resta a te e la porta si apre lo stesso (scelta del
  proprietario, 30 novembre 2026). **Pong online:** una partita nuova dopo una finita costa un gettone a testa da
  qualunque tasto parta (anche riavvio e cambio di modalità); chi entra senza gettoni vede INSERT COIN invece di un
  collegamento che riprova per sempre. **Flipper:** una partita cominciata senza gettoni dice INSERT COIN (non vale).
  Nel parco un pagamento rifatto dopo una risposta persa usa lo stesso numero e non si paga due volte. Agli autoscontri e alla coda del calcinculo il server
  conta come «sulla giostra» anche chi è sceso da meno di 30 secondi (a fine giro si scende tutti insieme, R4). Il
  record arriva solo da `/api/record`, non dal collegamento della Lobby. Il prezzo del cibo si legge solo dai nomi veri
  dell'elenco; un saldo BTN rovinato diventa 0 (i BTN iniziali solo a chi non ha ancora un portafoglio).
- **Lega Giochi** (`/api/league`, `/lobby/league`): creare un tavolo o sedersi a un tavolo della sala tavoli senza
  Lega risponde 402; l'app chiede «Ti iscrivi?» (1 BTN, rinnovo automatico ogni 7 giorni) e riprova. Il rinnovo
  si fa quando il portafoglio si legge (`renewLeague`). Le prove dei tavoli iscrivono prima i giocatori finti.
- **Saldo sempre in vista** (scelta del proprietario): nella Lobby 3D sotto la barra in alto («47 BTN · 3 gettoni ·
  Lega ✓»), nella Lobby classica in cima alla pagina Giochi.
- **Il tasto dice sempre il costo:** davanti a un gioco a gettone il tasto della 3D è «Gioca · Nome · 1 gettone (E)»,
  oppure «Nome · INSERT COIN · servono gettoni»; premerlo senza gettoni fa vedere l'avviso e **resta nella 3D** (prima
  la 3D si chiudeva lo stesso e si finiva nella Lobby classica senza avviso). Nella pagina Giochi i tasti dei giochi a
  gettone dicono «· 1 gettone» e pagano anche lì (`setPayGate` in `games-catalog.js`); dalla 3D il gettone è già
  pagato. Elenco dei giochi a gettone uno solo: `public/coin-games.js`.
- **Ritorno dai giochi:** uscendo da un gioco aperto dalla 3D si torna subito nella 3D, senza vedere la Lobby classica
  per un paio di secondi.
- La pagina Giochi della Lobby classica verrà abbandonata e tolta più avanti (nota del proprietario).
- Quando arriva un premio, nella Lobby 3D compare «+5 gettoni · … · ritirali alla macchinetta del cambio».
- Col saldo sotto zero (credito della Lega) si possono giocare i gettoni e cambiarli in BTN: è il modo di pagare il
  debito, ora che i premi sono gettoni. Il saldo si aggiorna a ogni giro di presenza (25 s).

## Da fare

- Provare nell'app di prova con due giocatori.
- Provare sul server vero i premi nuovi: Pong online in due, Zona a squadre, una corsa Moto Trial in due fino al 10°
  circuito, una gara di Binotto Simulator.
- Sedersi da soli al balilla per allenarsi costa un gettone come una partita (chi arriva dopo gioca gratis).
- Disdire la Lega Giochi (per ora si rinnova sempre) e far vedere la scadenza anche nella Lobby classica.
- Fessure per le monete sui cabinati e sulle macchinette, rifatte in Blender una alla volta (idea del proprietario).