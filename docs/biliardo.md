# Biliardo

Sala giochi 3D con sei specialità: **Palla 8**, **Palla 9**, **Snooker**, **Biliardo all'italiana (5 birilli)**, **Carambola** (libera, a una sponda, a tre sponde) e **Boccette**.
Si gioca contro il computer (Facile/Medio/Difficile), in due sullo stesso telefono, oppure **online** con un altro giocatore di Binottoland.

Pubblicato in Binottoland Playground dalla versione 1.0.35: scheda nel catalogo, Lobby, avvisi, classifiche (pagina `/biliardo/`).

## Regolamenti di riferimento

| Specialità | Regolamento | Cosa è semplificato |
|---|---|---|
| Palla 8 | [WPA World Standardized Rules](https://wpapool.com/rules-of-play/) | si chiama solo la buca della nera; dopo uno spacco non valido si rifà sempre il triangolo (niente scelta dell'avversario) |
| Palla 9 | [WPA World Standardized Rules](https://wpapool.com/rules-of-play/) | niente "push out" dopo lo spacco |
| Snooker | [WPBSA Official Rules](https://wpbsa.com/rules/) | con la "free ball" (snookerato dopo un fallo); niente "miss" e richiesta di far rigiocare; 6, 10 o 15 rosse; a parità sull'ultima nera tira l'avversario, senza sorteggio |
| Carambola | [regolamento UMB](https://www.umb-carom.org/) (libera, una sponda, tre sponde) | niente ripresa di pareggio per il secondo giocatore e niente riquadri della libera; partita a 10/15/25/40 punti |
| 5 birilli | regole UMB/FIBiS della specialità ([sintesi](https://en.wikipedia.org/wiki/Five-pin_billiards)) | il rosso da solo vale 10 (regola professionistica dal 2013); niente salti e bilie fuori dal tavolo |
| Boccette | [Regolamento tecnico FIBiS «Boccette 5 birilli» (2017)](https://www.fibisromagna.it/doc/15995Doc_10266.pdf) | niente acchito alla sponda per scegliere chi comincia (sorteggio); il "friso" non è riconosciuto (il "traversino" sì); niente bilie fuori dal tavolo; partita a 50/80/100 punti |

Punti chiave applicati: misure dei tavoli (9 piedi, 12 piedi, 2,84 × 1,42 m), delle bilie (57,15 / 52,5 / 61,5 mm, pallino 59 mm) e dei birilli (25 mm, croce da 66 mm);
spacco valido WPA (una bilia in buca o 4 alla sponda); bianca in mano dietro la linea dopo un fallo sullo spacco;
penali dello snooker (minimo 4, valore più alto in gioco) e free ball quando chi entra non vede entrambi i bordi di nessuna bilia on;
palla 9: prima la più bassa, la 9 regolare vince (anche di combinazione o allo spacco), la 9 su fallo torna sul punto, tre falli di fila perdono;
carambola: apertura UMB (rosso sul punto di fondo, avversaria sul punto di testa, la propria a 18,2 cm sulla linea di testa, prima il rosso), punto se la propria bilia tocca le altre due con 0/1/3 sponde prima della seconda, chi segna continua; 5 birilli: casin 3, carambola 4 (conta solo la prima), birilli 2/4/10, falli con bilia in mano + 2;
boccette: bocciata d'acchito sul pallino, si boccia solo oltre la mezzeria, accosto 2/3/5/8, birilli 2/4/8 con tiro indiretto doppio,
birilli abbattuti con le proprie bilie all'avversario, tiri irregolari annullati con la situazione rimessa com'era (art. 9.3 e, p, q), traversino con i punti all'avversario (art. 9.2 b),
niente doppio sul pallino in penitenza dopo un fallo d'acchito (art. 13 a), lancio dalla propria zona con la bilia spostabile a destra e sinistra, chi fa l'accosto rimette il pallino.

## File

| File | Cosa fa |
|---|---|
| `public/biliardo/index.html`, `biliardo.css`, `icon-192.png`, `icon-512.png` | Pagina, menu, impostazioni, HUD, icona |
| `public/biliardo/main.js` | Comandi (mira col dito, barra della forza col pallino, vista), turni, computer, online (messaggi `bil:` con l'app) |
| `public/biliardo/scene3d.js` | Sala giochi (neon, luci colorate, bloom), tavoli, bilie, birilli, stecca, telecamera libera |
| `public/biliardo/physics.js` | Fisica (strisciamento/rotolamento, effetti, sponde, buche, birilli). **Deterministica**: solo + − × ÷ e `Math.sqrt` |
| `public/biliardo/engine.js` | Regole delle quattro specialità, codice puro (gioco, computer e server) |
| `public/biliardo/ai.js` | Il computer: prova i colpi con la fisica vera e sceglie il migliore |
| `public/biliardo/sound.js` | Suoni sintetizzati (stecca, bilie, sponde, buche, rotolamento, eco della sala) |
| `biliardo-server.js` | Stanza online (`BiliardoRoom`), stesso schema di `f1-server.js` |
| `public/biliardo-link.js` | Il gioco visto dall'app (iframe, rete, Telegram), stesso schema di `f1-link.js` |
| `tests/biliardo.test.js` | Online, mira dal vivo, regolamenti (spacco, nera chiamata, casin, falli, acchito, accosto) e 4 specialità fino in fondo |
| `tests/biliardo-runtime.test.js` (nel patch) | Worker vero: creazione, avviso, ingresso, turni, colpo rifatto uguale, mira dal vivo, chiusura |

## Online

- Chi crea sceglie la specialità e preme **Apri la partita online**: il gioco manda `bil:create`, l'app chiama
  `POST /api/create {game:'biliardo', variant, points, reds}` (`points`, non `target`: `target` è il formato torneo degli altri giochi).
- L'avviso nella campanella dice "… ha aperto Biliardo · sala N · 5 birilli · cerca 1 giocatore"; la partita è anche nella Lobby (Entra / Riprendi / Guarda) e nelle partite fissate.
- Con 2 giocatori parte da sola. Ogni colpo `{dx, dz, speed, sy, sx, px?, pz?, qx?, qz?, call?}` va a `/api/biliardo/<sala>/play`:
  il server lo rifà con `engine.playShot` e salva tavolo prima, colpo e tavolo dopo; gli altri telefoni rifanno il colpo e ottengono lo stesso tavolo.
- 1 minuto a colpo, poi tira il pilota automatico; 6 colpi automatici di fila chiudono la partita. Il vincitore va nelle classifiche.
- **Mira dal vivo** (scelte del proprietario, 7 dicembre 2026): mentre uno mira, l'avversario e chi guarda vedono
  muoversi la sua stecca, la linea di mira con le bilie colpite, la forza (stecca che arretra e barra a destra, grigia)
  e l'effetto sul pallino della bianca; anche la bianca in mano e il pallino della bocciata d'acchito mentre li sposta.
  - Durante la partita `biliardo-link.js` tiene aperto un collegamento `/api/biliardo/<sala>/ws` (se cade riprova dopo
    3 secondi). Il gioco di chi tira manda `bil:aim` `{n, a, p, sx, sy, call, cx?, cz?, qx?, qz?}` al massimo 12 volte
    al secondo e solo quando la mira cambia; da fermo niente messaggi.
  - Il server (`cleanAim`) gira la mira a tutti gli altri solo se viene da chi deve tirare, per il colpo in corso
    (`n`), nei limiti, al massimo una ogni 60 ms a persona; al più 40 collegamenti per partita.
  - Chi guarda la segue morbida tra un messaggio e l'altro. Il tiro vero resta quello mandato con `/play` e rifatto
    dal server: la mira dal vivo non decide niente. Se il collegamento non c'è si gioca come prima, solo senza vedere
    la mira dell'altro.
  - Prova nell'anteprima: `/_prova-mira-biliardo.html` (`anteprima/`), due finestre senza server, Anna tira e Bruno
    guarda (`?v=snooker` per un'altra specialità).
- **A squadre, da 3 a 8 giocatori** (al massimo 4 per squadra): chi entra va nella squadra con meno giocatori e nella sala
  d'attesa può passare nell'altra ("Passa nella squadra A/B"), così ci si sceglie il compagno. Si parte solo con
  giocatori in tutte e due le squadre. I compagni tirano in un ordine fisso (quello di arrivo) e obbligato: il server
  accetta il colpo solo da chi è di turno.
  - Palla 8 e Palla 9: doppio "scotch" WPA, i compagni si alternano a **ogni colpo**, anche se la squadra resta al tavolo.
  - Boccette: a coppie FIBiS, ognuno la sua bocciata a turno (**ogni colpo**).
  - Snooker, 5 birilli, Carambola: i compagni si alternano a **ogni turno al tavolo** (quando la squadra lo riprende).

## Resa, la bandierina 🏳️ (scelte del proprietario, 8 dicembre 2026)

- Nel **menu della partita** (☰) c'è la riga **«🏳️ Arrenditi»**; si tocca due volte («Sicuro? Tocca di nuovo per
  arrenderti»). C'è in tutte le partite: contro il computer, in due sullo stesso telefono e online.
- **Contro il computer:** ti arrendi tu e vince il computer («🏳️ Ti sei arreso»). **In due sullo stesso telefono:**
  si arrende chi ha il turno, vince l'altro. Se un colpo sta andando, la partita finisce appena il colpo è finito.
- **Online, uno contro uno:** si finisce il turno in corso e poi la partita va all'altro: se tocca a chi si arrende
  finisce subito, se tocca all'altro finisce dopo il suo colpo. Chi vince prende i 5 gettoni e va in classifica come
  in una vittoria normale; la schermata finale dice «🏳️ Nome si arrende».
- **A squadre:** la squadra perde solo quando **si sono arresi tutti** i suoi giocatori; intanto per chi si è
  arreso tira il pilota automatico (il compagno tira i suoi colpi). Poi come sopra: finito il turno in corso, vince
  l'altra squadra.
- Diverso da «Abbandona la partita» (chi non ha creato la partita esce e per lui tira il pilota automatico) e da
  «Chiudi la partita per tutti» (chi l'ha creata), che restano com'erano.
- Codice: `surrenderMatch` in `server/games/biliardo-server.js` (azione `resa`, rotta in `api.js`, campi `resi` e
  `resaDopo` della partita, fine con `forfeit(..., resa)` e `m.resa`); nel gioco `canSurrender` e `concedeLocal` in
  `public/biliardo/main.js`; `biliardo-link.js` lascia passare `resa`. Prove in `tests/biliardo.test.js` e
  `tests/biliardo-runtime.test.js`.

## Pausa concordata online (scelte del proprietario, 10 dicembre 2026)

- La chiede **solo chi ha il turno**, a bilie ferme, dal menu della partita (☰) con «⏸ Chiedi una pausa».
- Gli altri vedono «Nome chiede una pausa» con «Accetta» e «No»: **20 secondi** per rispondere, poi la richiesta cade
  e si gioca. Devono accettare **tutti i giocatori presenti**, anche i compagni (chi è assente, arreso o ha
  abbandonato non conta).
- **Nessun limite di durata**: la partita riparte quando **tutti i presenti** hanno toccato «▶ Riprendi».
- Se durante la pausa **tutti i giocatori di una squadra sono via da 2 minuti**, la pausa finisce e valgono le regole
  di sempre (pilota automatico e sconfitta a tavolino).
- **2 pause a testa** per partita. Contro il computer e in due sullo stesso telefono non c'è (lì non corre il tempo).
- Decise da Claude (da confermare): mentre la richiesta aspetta la risposta il tempo del colpo è già fermo; una
  richiesta rifiutata o scaduta non conta tra le 2 pause, ma se ne fa una sola per turno; serve almeno un altro
  giocatore presente a cui chiederla; per riprendere serve almeno un «Riprendi».
- Durante richiesta e pausa: niente colpi né mira dal vivo, niente pilota automatico, niente sconfitta a tavolino.
  Alla ripresa il colpo riparte col tempo che restava e le assenze si contano dalla ripresa. Resa, abbandono e
  chiusura funzionano anche in pausa.
- Codice: `pausaMatch` e `pausaControlla` in `server/games/biliardo-server.js` (azione `pausa` con `cosa`: `chiedi`,
  `si`, `no`, `riprendi`; rotta in `api.js`; campi `pausa`, `pauseUsate`, `pausaTurno`, `pausaAvviso`, `ripresaAt`
  della partita; in pausa la sveglia è la scadenza della richiesta o un controllo ogni 15 secondi); nel gioco
  `canAskPause`, `showPausa`, `pausaNews` in `public/biliardo/main.js`, riquadro `#pausa` e riga «⏸ Chiedi una pausa»
  in `index.html`; `biliardo-link.js` lascia passare `pausa`. Prove in `tests/biliardo.test.js` e
  `tests/biliardo-runtime.test.js`; nell'anteprima `/_prova-mira-biliardo.html` (Anna la chiede, Bruno risponde).

## Urti al momento esatto del contatto (10 dicembre 2026)

Analisi dell'8-10 dicembre, misurata con la fisica vera: il passo della simulazione trovava le bilie già una dentro
l'altra (fino a 0,35 raggi) e prendeva lì la direzione dell'urto, così nei tagli la bilia colpita partiva fuori dalla
linea di mira: 1,2 gradi in media a 15 gradi di taglio, 2,4 a 30, 3,3 a 45, 3,0 a 60, fino a 8,3; i colpi dritti
erano giusti. Ora (`physics.js`, `contactTime`) si torna al momento esatto del contatto con un'equazione di secondo
grado (solo + − × ÷ e `Math.sqrt`), si fa l'urto lì e si va avanti per il resto del passo: errore 0.

- **Sponde:** stesso difetto sulle punte vicino alle buche (in media 11 gradi, fino a 25); sui tratti dritti l'angolo
  era giusto ma il rimbalzo si spostava fino a 1 cm. Corrette allo stesso modo: ora entro 0,2 gradi e 1 mm.
- **Birilli:** nessun difetto (il birillo cade nella direzione della bilia, nessuna direzione d'urto da calcolare).
- **Effetto laterale:** la bianca devia un po' (fino a 1,4 gradi); la linea di mira ora la disegna con la stessa
  direzione del colpo (`shotDir` in `physics.js`, usata da `strike` e da `aimGuide` in `main.js`, quindi anche dalla
  mira dal vivo di chi guarda). La stecca resta dove si mira.
- **Il computer:** sceglie i tiri con la geometria esatta e li prova con la fisica; prima nei tagli molti risultavano
  sbagliati. Su 60 tavoli di palla 8 a caso imbuca: Facile 40% (prima 40%), Medio 55% (57%), Difficile 93% (83%).
- **Numero della fisica:** `FISICA` in `physics.js` (ora 2), mandato dal server con lo stato; un telefono con la
  pagina di prima di un rilascio dice «È uscita una versione nuova del biliardo: chiudi e riapri il gioco». In una
  partita in corso il risultato è sempre quello del server; chi ha la pagina vecchia vede il colpo un po' diverso e
  alla fine le bilie saltano al tavolo giusto (le pagine di prima della versione 2 non hanno l'avviso).
- Prova nuova in `tests/biliardo.test.js`: tagli di 15, 30, 45 e 60 gradi a più distanze e forze, con e senza
  effetto: la bilia colpita parte entro 0,2 gradi dalla linea. Cambiate due prove che contavano sull'errore: la
  carambola libera (rosso preso più fino) e le partite lunghe (una bilia ferma appesa alla bocca di una buca vale).

## Controllo di regole e fisica (11 dicembre 2026)

Chiesto dal proprietario: «controlla se rispettano le regole ufficiali e se i tiri sono veritieri». Boccette
confrontate col regolamento FIBiS intero, 5 birilli con la sintesi citata sopra, gli altri con le regole note (testo
ufficiale non riletto). Fisica misurata con `physics.js` vero. **Corretti i punti 1 e 2** (il proprietario: «Sì,
correggi»), il resto è da decidere.

**Regole, errori trovati (provati con partite costruite a mano):**

1. **Bilia ferma sopra la sede di un birillo** (5 birilli e boccette). **Corretto.** A fine tiro il birillo si
   rimetteva in piedi dentro la bilia e al tiro dopo cadeva da solo al primo istante, contato a quella bilia (fallo da
   2 punti se era la propria, punti sbagliati se era l'altra); capitava in circa 1 tiro su 80 ai 5 birilli, molto
   meno alle boccette. Ora, come nel regolamento (boccette art. 13), il birillo resta fuori finché la sede non è
   libera: `standPins` in `engine.js` lo segna `out` (non in piedi, non contato nei punti, non disegnato:
   `scene3d.js`, `syncPins`), si ricontrolla a fine tiro e all'inizio del tiro dopo (una bilia in mano spostata
   libera la sede) e chi gioca legge «Un birillo resta fuori: c'è una bilia sulla sua sede». La fisica non cambia
   (`FISICA` resta 2): online decide il server, una pagina vecchia vede solo il birillo sdraiato invece che tolto.
2. **Snooker, ultima nera. Corretto.** Con la sola nera sul tavolo il primo punto o il primo fallo chiude il frame,
   anche senza nera in buca (prima dopo un fallo si continuava). A parità dopo il fallo la nera torna sul punto e si
   gioca dalla D; tira l'avversario di chi ha tirato (niente sorteggio: semplificazione).
3. **5 birilli, birilli col pallino:** se la propria bilia prende l'avversaria e poi il pallino, i birilli abbattuti
   dal pallino non contano (solo i 4 della carambola); per la sintesi citata valgono. Da decidere.
4. **Boccette, propria bilia sui birilli dopo una sponda:** per il regolamento è un tiro indiretto regolare (punti
   all'avversario, doppi se ha toccato la sponda corta in fondo, il tavolo resta così: art. 9.1 d, 9.3 e
   «direttamente»); nel gioco è irregolare (tutto rimesso com'era, punti semplici). Letto nel codice.
5. **Boccette, «tiro fisso»** (art. 9.2 c): manca e non è tra le semplificazioni.

Minori: palla 8, con la bianca in mano dietro la linea si può colpire una bilia dietro la linea (WPA lo vieta);
snooker, penale 4 quando si deve colpire un colore e non si tocca niente (senza colore dichiarato sarebbe 7), nera
rimessa dopo la parità tirata dall'avversario invece che a sorte, niente fallo per chi si nasconde dietro la free ball;
5 birilli, in un tiro con fallo casin e carambola si perdono invece di andare all'avversario; boccette, nell'acchito
non si controlla che il pallino sia colpito senza sponde.

**Fisica, cosa è vero:** tagli esatti, bianca che rotola deviata di 36 gradi su mezza bilia (vero: circa 34), urti
che non creano energia, sponda dritta al 78%, panno veloce ma credibile, stesso colpo sempre uguale.

**Fisica, cosa non è vero:**

- **Effetto alto e basso spostati** (`strike`, `k = 1 + 2,5·sy·0,5`): il colpo al centro parte già rotolando, quindi
  la bianca segue sempre (3,5 m a forza media); nel vero striscia e da vicino si ferma. Il tiro a ritornare quasi non
  esiste (al massimo 11 cm, con la bilia a 30 cm, forza alta e effetto tutto basso). Con l'effetto alto la bianca
  accelera dopo il colpo (da 3 a 3,6 m/s). Il commento in cima al file dice «5/7 della velocità per un colpo al
  centro», cioè il comportamento vero: basterebbe togliere l'1, ma cambia tutti i tiri (numero della fisica, computer
  e prove da rifare).
- **Effetto laterale debole e breve:** dopo mezzo secondo ne resta il 20%, dopo un secondo il 4%; sulla sponda presa
  dritta sposta al massimo 9 gradi (nel vero 20-30). Niente effetto passato alle altre bilie.
- **Sponde sempre «lunghe»:** 45 gradi in entrata, 33 in uscita, uguale a ogni forza (nel vero vicino allo specchio,
  più stretto tirando forte).
- **Buche:** d'angolo molto larghe (entra anche lungo la sponda a tutta forza); centrali strane agli angoli stretti (a
  20 gradi entra forte e non piano, a 10 gradi entra).
- **Linea della bianca dopo l'urto:** mostra solo la direzione del primo istante, poi la bianca curva in avanti.

## Dove è collegato nell'app

Server in `biliardo-server.js` (stanza in `worker.js`, rotte in `api.js`), Lobby e avvisi in `lobby-hub.js`, riassunto in `table-rules.js`,
titolo in `game-info.js`, partite in `my-games.js`, backup in `backup.js`, scheda del catalogo con icona e overlay in `index.html`/`app.css`,
collegamento in `app.js` (`createBiliardoLink`), voce nei regolamenti (Informazioni), test in `package.json` (`tests/biliardo.test.js`;
`tests/biliardo-runtime.test.js` in `test:table-runtime`).

## Comandi

- **Mira**: tocco su un punto = mira lì; trascinare = ruota la mira (sensibilità nel menu, 10–200%).
- **Tiro**: dito sulla barra della forza a destra, si trascina giù il pallino e si lascia. Riportarlo in cima o uscire di lato annulla. Spazio da tastiera.
- **Palla 8**: quando tocca alla nera si tocca la buca da chiamare.
- **Boccette**: nella bocciata d'acchito si trascina il pallino blu oltre la mezzeria.
- **Vista**: rotella o pizzico = zoom; tasto destro, oppure 🎥 e un dito = gira attorno; tasto centrale/Maiusc o due dita = sposta.
