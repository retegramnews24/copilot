# Stato dei lavori

Una pagina sola, da leggere all'inizio di ogni sessione e da aggiornare alla fine. Qui non si racconta cosa è stato
fatto (quello è nella storia dei commit e nei documenti dei giochi): si scrive solo cosa serve per ripartire, cioè
cosa è in corso, cosa aspetta una prova, cosa è rimandato e cosa è già deciso. Quando un lavoro è chiuso e su `main`,
qui resta al massimo una riga.

Aggiornato il 10 dicembre 2026.

## Versioni

- `main` e `staging`: **1.1.4** (10 dicembre, sera; il proprietario: «provato da cellulare va bene, commit e push su
  main»; tutti i 9 passi delle prove passati; i controlli a mano di `docs/controlli-prima-del-rilascio.md` non fatti).
  Su GitHub la prova «Pagine nel browser» è fallita e la 1.1.4 non è stata pubblicata: le due pagine di prova di
  Binotto GT che aspettano la Lobby tutta pronta (`_prova-gt-amici`, `_prova-gt-link`) avevano 60 secondi, troppo
  pochi sulla macchina di GitHub; portati a 150 come `_prova-lobby` (`tests/pagine.test.mjs`).
- 1.1.4: Binotto GT con 14 piste, «Link» tra i cabinati, campionato, corsa vista dal vivo sui cabinati della Lobby,
  visore, orologio della sala giochi, Lobby e giochi pronti all'avvio; biliardo coi tagli giusti (urti al contatto
  esatto, linea di mira con l'effetto) e pausa concordata online; stanza segreta senza blocchi entrando e aprendo la
  porta (foto dei riflessi solo quando la sala cambia, giro di prova delle sale sotto la schermata di caricamento,
  schermata che aspetta finché la barra avanza).
  **Da fare sull'app vera:** i controlli a mano, una corsa di Binotto GT in più telefoni coi gettoni, una partita di
  biliardo online in due con la pausa; `/api/health` col numero nuovo. Si va avanti col solito +1 (1.1.5…; niente
  zeri davanti al numero, npm non li accetta).
- 1.1.3 (10 dicembre): «Sì, su main» dopo la prova dei cabinati su staging; controlli a mano non fatti.
- 1.1.3: Binotto GT, il gioco di corse in 3D del circolo (da soli col record di tutti sul giro, corsa fino a 8 gratis
  con 5 gettoni a chi vince; `docs/binotto-gt.md`), i 4 cabinati da guida contro il muro dell'ARCADE e la sala giochi
  riordinata dal proprietario (ping pong al centro, air hockey, balilla, roulette, blackjack, slot e sgabelli).
- 1.1.2: il quadro di Milky nell'atrio accanto a William e Nike, i tre quadri rimessi in fila.
- 1.0.101: i cuori per William e Nike si vedono da tutti quelli nella Lobby 3D.
- 1.0.100: tasti nuovi «Plancia» scuri e oro nella Lobby 3D, in sala poker e al Lunapark (`docs/tasti.md`); margini di
  Telegram a Lunapark e Zona; i quadri di William e Nike coi lumini e il cuore (`docs/stato.md`, «In corso»); mobile
  della radio, radio e cambia-gettoni sulla parete della sala tavoli; poltroncine del poker coi braccioli arrotondati;
  il personaggio non corre più da solo vicino al tablet; la radio della Lobby riparte da sola.
- 1.0.99: la radio della Lobby non si sente dentro la sala poker (anche vicino ai muri); volume della radio a passi
  dell'1% (`docs/radio.md`).
- 1.0.98: sala poker nella stanza segreta (arredi, bar coi drink gratis e il barman coi gesti fatti in Blender,
  smoking automatico, TV, caminetto, impostazioni salvate sul server) e torneo di Texas Hold'em al tavolo
  (`docs/poker.md`); porta segreta nell'angolo dietro la roulette (`docs/sala-sicurezza.md`); frigo delle birre
  nell'atrio (`docs/frigo-birre.md`); ritocchi a ping pong, gatta, divani e sala giochi.
- 1.0.97: bandierina «🏳️ Arrenditi» nel menu della partita di biliardo (`docs/biliardo.md`, «Resa»).
- 1.0.96 (anche questa senza la prova su staging prima; controlli a mano non fatti): flipper col salva pallina una volta per pallina e «Pallina salvata!», record di tutti, premi gioco per
  gioco con 1 gettone all'apertura, finale da 10 gettoni, Moto Trial da soli col tempo dei 10 circuiti
  (`docs/gettoni.md`); comandi nuovi della riga di comando (`docs/riga-di-comando.md`).
- 1.0.95: ping pong solo in due (palleggio da soli, attacco e difesa col tasto destro, racchetta da vicino, vista
  dagli occhi, battuta con Spazio, 5 gettoni a chi vince; `docs/ping-pong.md`), blackjack nella sala giochi
  (`docs/blackjack.md`), 10 BTN di regalo ogni giorno (`docs/gettoni.md`), mira dal vivo al biliardo
  (`docs/biliardo.md`), grafica della Lobby nelle Impostazioni, riga di comando dell'amministratore
  (`docs/riga-di-comando.md`).
- 1.0.94: roulette nella sala giochi, air hockey nuovo, sala giochi riordinata, slot moderne al neon.
- 1.0.93: tre slot moderne coi minigiochi (`docs/slot.md`), jackpot di tutte le slot da 50 BTN, 100 BTN iniziali
  (`docs/gettoni.md`), cursore che entra ed esce bene dalla scheda del gioco e dagli Avvisi.
- 1.0.92: nella sala cinema chi cammina poggia sulla rampa invece di restare sospeso (provato in due); tema Sabbia con
  il testo grigio più leggibile; icone dei giochi e schede della Lobby di nuovo tasti per il lettore dello schermo
  (da Lighthouse, `docs/prove-con-devtools.md`).
- 1.0.91: film del cinema solo vicino al cinema; nella Lobby il film gira nel lettore della pagina del cinema
  (`public/cinema/lettore.html`) e si riapre da solo dopo mezzo secondo se il canale si blocca (`docs/cinema.md`);
  primo disegno della Lobby più svelto (`docs/finiture-lobby.md`); radio che ricorda le stazioni senza CORS e non
  riprova più all'infinito una stazione spenta (`docs/radio.md`); niente avvisi dal suono delle monete; prove col
  DevTools di Telegram (`docs/prove-con-devtools.md`).
- 1.0.90: partite degli altri dal vivo in sala giochi e giochi occupati (`docs/partite-dal-vivo.md`), Birzebugia che
  segue subito chi entra, splash con i passi del caricamento, base comune dei collegamenti e delle stanze dei giochi,
  F1 a blocchi nell'archivio, punti facoltativi delle analisi (rialzi del balilla), prova delle pagine nel browser.
- 1.0.89: Zona online di nuovo giocabile (si fermava su «Carico…» dalla 1.0.74) e resto dell'analisi di Fable
  (15.6, 15.8, 15.9: `app.js` diviso ancora, suoni brevi e pezzi della Zona in comune, timbri dappertutto). Diario in
  `docs/pulizia-codice.md`.
- 1.0.88: pulizia e ordine del codice (Area 14 di Fable), verifica di Fable (Area 15), radio del bancone uguale
  dappertutto (`docs/radio.md`).
- 1.0.82-1.0.87: Birzebugia, la gatta del club, e le sue correzioni (`docs/gatto.md`); 1.0.85: Esc per scendere da
  giostre e giochi.
- Più indietro: Lunapark (`docs/lunapark.md`), slot (`docs/slot.md`), gettoni e premi (`docs/gettoni.md`), cabinati
  (`docs/cabinati.md`), sala della sicurezza (`docs/sala-sicurezza.md`), macchinette (`docs/macchinetta.md`), Zona
  Operativa (`docs/zona-operativa.md`), analisi di Fable aree 1-15 (`docs/analisi-fable.md`). Tutto su `main`.

## In corso

**Stanza segreta che blocca la Lobby entrando (10 dicembre 2026, sera; correzione su staging nel commit f73ea4e;
tutto in `docs/finiture-lobby.md`, «Stanza segreta senza fermate»).** Provata dal proprietario sul telefono: con la
porta lasciata aperta va bene, con la porta chiusa da aprire si bloccava ancora → aggiunto il «giro di prova» (un
disegno vero da dentro ogni sala sotto la schermata di caricamento, commit 30ceea3). Riprovata dal proprietario sul
telefono: resta solo un blocco al primo cambio della porta, poi «provato da cellulare va bene»; uscita con la 1.1.4.
Se il primo cambio della porta dà ancora fastidio: provarlo su Telegram per computer e registrarlo coi DevTools
(`docs/prove-con-devtools.md`); nell'anteprima quel momento non costa niente. Il primo tentativo (3d218af) sul telefono andava peggio:
annullato da 82dca12, caricato su staging. Poi analisi di Fable (sessione «Blocco Lobby 3D in sala poker») e scelte
del proprietario: foto dei riflessi rifatta solo quando la sala cambia (luci, tende, caminetto), e schermata di
caricamento che aspetta finché la barra avanza, al massimo 60 secondi. Fatto anche quello che Fable diceva «in ogni
caso» (preparazione rifatta quando arrivano file nuovi, programmi della foto preparati prima, immagini a gruppi) e
rimessi ping pong e suoni all'avvio. Nell'anteprima, a piedi dalla sala giochi con la porta aperta col tasto E:
nessun programma nuovo entrando, nessun fotogramma oltre 35 ms (prima 514). Passate `test:pagine`, `test:ui`,
`release:check`, `format:check` e le prove della Lobby. **Da provare sul telefono vero** (le tre prove di Fable:
la barra arriva a «Lobby pronta»?, in Debug «programmi» non sale entrando, un minuto di attesa nell'atrio non cambia
niente).

**Biliardo: controllo di regole e fisica (11 dicembre 2026; in un commit su staging; elenco in `docs/biliardo.md`,
«Controllo di regole e fisica»).** Trovati 5 errori nelle regole e 5 punti dove i tiri non sono come nel vero.
**Corretti i due errori certi** (il proprietario: «Sì, correggi»): il birillo con una bilia ferma sulla sua sede
resta fuori finché la sede non è libera (prima cadeva da solo al tiro dopo: fallo o punti di nessuno), e nello
snooker con la sola nera il primo fallo chiude il frame. File: `public/biliardo/engine.js`, `scene3d.js`,
`tests/biliardo.test.js`, timbri. Passate `biliardo.test`, `biliardo-runtime`, `partite-lunghe`, `test:pagine`,
`release:check`, `format:check`, `precarica`, `giochi-avvio`. Il birillo tolto non l'ho guardato nel gioco vero
(capita di rado): **da guardare su staging** quando succede.

**Biliardo: decisi i punti 3, 4 e 5 delle regole (12 dicembre 2026, scelte del proprietario; in un commit su
staging).** Ai 5 birilli i birilli abbattuti dal pallino mosso dalla propria bilia dopo la carambola **ora contano**,
come nel regolamento (alla domanda aveva risposto «Non contano», poi ci ha ripensato: «e perché non dovrebbero
contare»); alle boccette la propria bilia sui birilli dopo una sponda **resta tiro irregolare** (resta com'è); il
**tiro fisso è aggiunto** (la bilia colpita ne colpisce un'altra che va dritta sui birilli: il tiro vale, i punti
vanno all'avversario). File: `public/biliardo/engine.js`, `tests/biliardo.test.js`, timbri, `docs/biliardo.md`. Non
riproporre queste tre scelte. Passate `biliardo.test`, `biliardo-runtime`, `release:check`, `format:check`.

**Calcio balilla, trovato di passaggio (12 dicembre 2026, da guardare):** `npm run test:partite-lunghe` fallisce sul
balilla col seme 792, «palla nel tavolo a 30.45 s» (si rifà con `node tests/partite-lunghe.mjs --seme 792`). Non
c'entra col biliardo: la prova gira a tempo e quel seme non era mai stato raggiunto prima (di solito si ferma tra 660
e 790 semi). Il biliardo nella stessa prova passa (811 partite).

**Biliardo: effetti e sponde come nel vero (11 dicembre 2026; il proprietario: «correggi anche la fisica dei tiri»;
in un commit su staging; `docs/biliardo.md`, «Effetti e sponde come nel vero», con la tabella prima e dopo).** Il
colpo al centro ora parte senza rotazione (da vicino la bianca si ferma), il tiro a ritornare esiste, con l'effetto
alto la bianca non accelera più, l'effetto laterale dura e lavora sulle sponde, le sponde hanno l'attrito vero, la
linea della bianca dopo l'urto mostra dove va davvero. Numero della fisica 3: chi ha la pagina vecchia legge di
riaprire il gioco. Le buche non sono state toccate: rimisurate bene, erano a posto. File: `public/biliardo/physics.js`,
`engine.js`, `main.js`, `index.html`, `tests/biliardo.test.js`, timbri. Passate `biliardo.test`, `biliardo-runtime`,
`partite-lunghe`, `test:pagine`, `release:check`, `format:check`; il computer imbuca come prima. Nell'anteprima il
gioco si apre e tira senza errori, ma **come si sentono i tiri va provato dal proprietario su staging** (colpo
fermo, ritorno, effetto sulle sponde, linea della bianca), e una partita online in due.

**Biliardo: urti al contatto esatto e pausa concordata online (10 dicembre 2026, sera; uscito con la 1.1.4; tutto in `docs/biliardo.md`, «Urti al momento esatto del contatto» e «Pausa concordata online»).** Fisica:
nei tagli la bilia colpita parte sulla linea di mira (prima fino a 8 gradi fuori), punte delle sponde corrette, linea
di mira con la deviazione dell'effetto, numero della fisica (`FISICA` 2) nello stato; il computer Difficile imbuca di
più (93% invece di 83% su 60 tavoli). **Cambia l'esito dei colpi:** in una partita online aperta prima del rilascio
il risultato resta quello del server, ma chi ha la pagina vecchia vede le bilie saltare a fine colpo. Pausa: scelte
del proprietario (la chiede chi ha il turno, sì di tutti i presenti in 20 s, senza limite finché tutti non toccano
«Riprendi», si riparte se una squadra è via da 2 minuti, 2 a testa); tre piccole regole decise da Claude, da
confermare (in `docs/biliardo.md`). Prove: `tests/biliardo.test.js` (prova nuova dei tagli e della pausa),
`test:table-runtime`, `test:partite-lunghe`, `release:check`, `format:check`, pausa provata nell'anteprima con due
finestre (`/_prova-mira-biliardo.html`). **Da provare su staging:** una partita online in due con la pausa
(richiesta, «No», scadenza, ripresa) e qualche taglio contro il computer.

**Binotto GT, menu nuovo, Link tra cabinati e 14 piste (10 dicembre 2026, sera; fatto, non ancora in un commit; tutto in `docs/binotto-gt.md`, «Piste, gara singola, campionato e Link»).** Scelte del proprietario:
Singolo **gratis** («single player free») con il **record di tutti per pista** (5 gettoni a chi lo batte); **14
piste**: le 13 di Binotto Simulator (Spa, Monza, Imola, Suzuka, Canada, Melbourne, Barcellona, Silverstone,
Hockenheim, Nürburgring, Interlagos, Red Bull Ring, Monaco) con forma e lunghezza vere, più l'Autodromo Binotto che
resta la prima; ai cabinati un tasto **«Link»** quando altri si siedono, si gioca insieme se tutti e due accettano,
poi **sala d'attesa**; multiplayer **gara singola o campionato**: chi crea sceglie quante gare (3, 5 o tutte) e i
giri, piste in ordine di calendario, punti F1 (25-18-15-12-10-8-6-4-2-1), 5 gettoni a chi vince il campionato. Il
menu lo disegna Claude. Nella schermata iniziale **«Vuoi giocare subito? Clicca qui»** porta alla Lobby 2D solo quella
volta (la 3D finisce di caricarsi dietro). Fatto anche: audio del gioco più curato, nome del circuito
in alto, tasto «Vuoi giocare subito?» nello splash (`splash/intro.js`, `club-3d.js`). Prove nuove
`tests/binotto-gt-campionato.test.mjs`, `binotto-gt-record.test.mjs`; prova visiva `anteprima/_prova-gt-link.html`.
Passate `npm test` (97 file), `test:pagine` (30), `test:multiplayer-runtime`, `release:check`, `format:check`, `lint`.
**Da confermare:** un premio del record al giorno per pista (scelta di Claude). **Da provare su staging coi telefoni
(Telegram e Android):** Link in due e campionato, calore con gioco e Lobby insieme, audio sull'altoparlante. Nello
stesso commit il lavoro del biliardo (qui sopra).

**Binotto GT e Lobby, richieste del 10 dicembre 2026 (sera). Da caricare su staging e provare.** Tutto in
`docs/binotto-gt.md` («Vista da fuori e visore», «Tempo e settori sotto i tasti di Telegram») e
`docs/finiture-lobby.md` («Tutto pronto all'avvio», «Orologio della sala giochi»):
1. tempo e settori del gioco sotto ← e ⋮ ✕ di Telegram (i margini non arrivavano mai al gioco);
2. Binotto GT dentro la Lobby: ci si siede al cabinato come su una sedia, Singolo (E) o Corsa (R), la corsa gira sullo
   schermo del cabinato; C a tutto schermo col visore 3D (che vedono tutti) e ritorno; entro 5 m tutti gli schermi
   accesi dal vivo con le braccia che sterzano; schermo piatto moderno 56 × 48 cm (modello rifatto) (`public/lobby3d/gt-cabinato.js`,
   `server/club/club-gt-live.js`, prova `tests/gt-live.test.mjs`, pagina `anteprima/_prova-gt-amici.html`). **Da
   guardare:** da dietro le teste dei piloti coprono gli schermi (bassi nel modello);
3. Lobby e stanza segreta già pronte all'avvio (niente più fermate entrando in una sala) e i file di tutti i giochi
   scaricati all'avvio, tranne Zona e Lunapark: la schermata di caricamento li aspetta (scripts/giochi-avvio.mjs,
   public/giochi-avvio.js, rifatto da `npm run stamp`);
4. orologio delle palle da biliardo con l'ora italiana sul muro sopra il blackjack (`public/lobby3d/orologio.js`).
`lobby3d.js` era sopra il tetto di 65 KB: l'impronta è passata in `public/lobby3d/impronta.js` (ora 65,8 KB).
Provati nell'anteprima (seduti a giocare sul cabinato, un amico che guarda, visore di Anna, orologio, scatti
misurati); passate `npm test` (95 file), `release:check`, `format:check`, `lint`, `test:pagine` (29), Binotto GT
col Worker vero. **Non ancora in un commit** (il proprietario: tutto
insieme dopo). **Da guardare su staging:** Telegram sul computer a schermo intero (tempo e settori), giocare al
cabinato sul telefono (tasti, calore con la Lobby e il gioco insieme), la corsa vista da un altro telefono vicino,
il visore, il posto dell'orologio.

**Binotto GT, gioco di corse nostro (`docs/binotto-gt.md`). Tappe 1 e 2 fatte (9 e 10 dicembre 2026), provate
dal proprietario nell'anteprima («va bene») e caricate su staging il 10 dicembre.** Tappa 1: prototipo da soli (Autodromo Binotto di 2,26 km, guida realistica, cronometro coi
settori). Tappa 2, scelte del proprietario del 10 dicembre (tutte in `docs/binotto-gt.md`): cambio a mano scelto nel
menu (E/Q), vista dall'abitacolo, gara a giri (3/5/10) o miglior giro (5/10/15 minuti) scelti da chi crea, griglia dal
più lento al più veloce, 30 secondi dopo il primo, chi arriva tardi guarda (nel miglior giro entra dai box), colori del
personaggio, gettoni come gli altri giochi (Singolo 1 gettone e record di tutti sul giro; corsa gratis, 5 gettoni a chi
vince), 4 ruote fuori = giro non valido per il record. Auto in Blender: no, consumerebbe un po' di più (l'auto nel
codice è stata unita in pochi pezzi: 7 disegni invece di 28). Server `server/games/binotto-gt-server.js` (in
`worker.js`, `api.js`, `lobby-hub.js`, `table-rules.js`, `backup.js`), collegamento `public/binotto-gt-link.js` (in
`app.js`, `index.html` con la scheda «Singolo» e «Corsa · gratis», `lobby-classica.js`, `tavolo-app.js`), record da soli
in `club-wallet.js` (mai sotto 45 s), nessun cabinato per ora (`sala-giochi.js`, tappa 3). Prove nuove
`tests/binotto-gt.test.mjs`, `binotto-gt-server.test.mjs`, `binotto-gt-runtime.test.mjs` (in
`test:multiplayer-runtime`), pagina di prova `anteprima/_prova-gt-corsa.html`; passate `npm test`, `test:ui`,
`test:multiplayer-runtime`, `release:check`, `format:check`, `lint`, `test:pagine`. **Da provare su staging con più
telefoni** (corsa vera, gettoni, telefono vero).
**Tappa 3, i 4 cabinati da guida (10 dicembre 2026; `docs/binotto-gt.md`, «Cabinati nella sala giochi»). Su
staging nel commit 30f11a3, provata dal proprietario su staging il 10 dicembre: «va bene».** Scelte del proprietario: sedile da corsa a vista, sedersi e scegliere Singolo (1 gettone) o
Corsa (gratis, nella corsa di chi è già seduto agli altri cabinati), schermo con la pianta della pista coi puntini
delle auto, modello «bello» fatto in Blender e messo 4 volte (`blender/cabinato_guida_build.py`, `cabinato-guida.blend`,
`models/cabinato-guida.glb`; schienale corretto, prima pendeva in avanti). Posto scelto dal proprietario in
`blender/sala-giochi.blend`: in fila contro il muro dell'ARCADE (x -17,99, z 0,645-4,065). Nello stesso giro il
proprietario ha spostato ping pong, air hockey, calcio balilla, roulette col tappeto, blackjack, slot classiche e
moderne e quattro sgabelli: tutto riportato nel codice (`macchinette.js`, `balilla.js`, urto del balilla in
`sala-giochi.js`, `sgabelli.js`, `server/club/club-stools.js`, `gatta-lobby.js`), mappa della gatta rimisurata nella
sala giochi (`docs/gatto.md`), impronta della Lobby rifatta. Codice: `public/lobby3d/cabinati-gt.js` (nuovo, 4 cabinati
in circa 16 disegni), `sedute.js`, `persone.js`, `lobby3d.js`, `app.js`, `binotto-gt-link.js`, `server/club/posa.js`
(campo `gt` della posa). Prove: `tests/pose.test.mjs` (campo `gt`), pagina `anteprima/_prova-gt-cabinati.html` in
`tests/pagine.test.mjs`. **Il proprietario deve salvare `blender/sala-giochi.blend`** (aperto in Blender coi suoi
spostamenti e i 4 cabinati). **Da guardare:** chi gioca a ping pong dal lato ovest sta vicino ai posti dei cabinati.
Pronta per `main` quando il proprietario lo dice (prossimo rilascio 1.1.3, coi controlli a mano di
`docs/controlli-prima-del-rilascio.md`).

**Passaggio di consegne dell'8 dicembre: tutto chiuso il 9 dicembre con la 1.0.100** (poltroncine del poker,
personaggio che correva da solo vicino al tablet, analisi di Fable sui tasti messa in pratica). Restano solo in locale,
da non caricare senza richiesta, i file dei render del proprietario: `blender/sala-poker.blend` (camera
«inquadratura», 16 mm) e `blender/barman-mosse.blend`. **Da provare nell'app vera:** torneo di poker in due, tablet
della sala con un altro telefono.

**Tasti a schermo: Plancia, stile «Scuro e oro» (8-9 dicembre 2026; tappe 1-4 su `staging` nel commit 113131d,
insieme alla correzione del tablet e alla radio che riparte; da provare sul telefono).** **Deciso dal proprietario:** dashboard «2 · Plancia» e stile «Scuro e oro» di `docs/tasti.md` (punti
3.2 e 3.5), solo dove c'è il personaggio (Lobby 3D, sala poker, Lunapark); la Zona tiene la sua interfaccia (solo i
margini), giochi a tutto schermo e pagine che scorrono restano come sono. Scelte sui casi del punto 5.1: «✕ Esci»
sempre con lo stesso nome; flipper e balilla sul telefono solo «✕» e «?» ai lati, il resto dietro il «?»; azione
dentro la fascia se copre il personaggio. **Fatto il 9 dicembre** (dettagli in `docs/tasti.md`, «5.1bis Fatto»):
tappa 1 i guasti (margini di Telegram a Lunapark e Zona, bar e «?»), tappa 2 la Plancia camminando
(`public/lobby3d/plancia.js` nuovo, stile in `stile.js`), tappa 3 sedute e giochi (ogni tasto con `data-zona`), tappa
4 il Lunapark. Misurato dal vivo: sul telefono in verticale il personaggio arriva al 74% dell'altezza, quindi mentre
cammini azione e uscita stanno in colonna sopra il cerchio di sinistra e i tondi sopra l'arco (al posto della fascia
in mezzo). Prove: `release:check`, `format:check`, `npm test` (91 file), `test:ui`, `test:pagine` (24 pagine) passate;
controllato nell'anteprima su telefono verticale (375 e 360 px), orizzontale e computer con margini d'esempio.
**Da guardare sul telefono vero (su staging):** Lobby camminando in verticale e in orizzontale (il personaggio
libero, l'azione che va a capo), «✕ Esci» seduto, a una macchinetta, al flipper e al balilla (deve far uscire da lì,
non dalla Lobby), slot, roulette e blackjack («Compra fiches»), torneo di poker in orizzontale (la riga in alto), bar
(«🍸» e «Bevi»), flipper e balilla col «?» («🔄» e «⚙» dentro), Lunapark (sulle giostre «✕ Esci» fa scendere), Zona a
schermo intero. Non toccati: il riquadro della Lega (resta sotto la scritta), la bacheca, il tasto Indietro di
Telegram dentro la Lobby 3D (punto 5.2, da fare). Commit: il proprietario non ha ancora detto come li vuole.

**Quadri di William (gatto) e Nike (cane) nell'atrio (9 dicembre 2026, su `staging` nel commit 890fd46, da provare
sul telefono).**
Quadri preparati da Haiku (`blender/quadri-lobby.blend`, immagini in `Documenti\quadri-memoria`, fuori dal repo),
messi dal proprietario in `blender/sala-giochi.blend` sulla parete del biliardo (x 6,82, z -4,344 e -2,736, base della
cornice a 1,1 m; `POSTI_LOBBY` in `public/lobby3d/quadri-memoria.js`). Un lumino rosso per ciascuno su una mensolina
d'ottone sotto la cornice, con la fiammella che trema. **Scelte del proprietario:** a un metro e mezzo compare il tasto
d'azione col cuore («❤», sul computer «❤ Un cuore per William e Nike» con E); tenendolo premuto (o E) i cuori
continuano a uscire dal petto di tutti e due, uno ogni 0,4 s; partono piccolini, salgono ondeggiando e prima di
sparire si ingrandiscono un po'. Nello stesso giro il proprietario ha spostato mobile della radio, radio (girata di 9
gradi) e cambia-gettoni sulla parete della sala tavoli, il cartellone dei giochi (x 4,837), un'applique (x 2,667) e la
pianta dell'angolo del biliardo (x 6,192, z -5,526); tutto riportato nel codice, mappa della gatta rimisurata
nell'atrio (`docs/gatto.md`), impronta della Lobby salvata di nuovo. Modello `public/lobby3d/models/quadri-memoria.glb`
(269 KB), prova `anteprima/_prova-quadri.html`. Prove: `npm test`, `test:pagine` (25 pagine) passate. **Da guardare sul
telefono:** quadri e lumini, il cuore tenuto premuto, la radio e i gettoni nel posto nuovo (si usano ancora?).
**Cuori visti da tutti (9 dicembre, uscito con la 1.0.101 su `main`):** ogni giro di cuori che mandi
fa salire un contatore nella posa (`cuori`, in `posa.js`; il server lo lascia passare in `server/club/posa.js`, prova
in `tests/pose.test.mjs`); chi lo vede salire fa nascere gli stessi giri dai quadri (`persone.js` → `cuoriDiAltri`,
al massimo 5 giri per volta). Provato nell'anteprima con un amico finto; **da provare in due** su due telefoni. Il
proprietario aggiungerà altro: aspettare le sue richieste.
**Quadro di Milky (10 dicembre 2026, uscito con la 1.1.2 su `main`; provato sul telefono dal proprietario: va
bene).** Terzo quadro,
«In loving memory of Milky · 2009 – 2026», stessa cornice, lumino rosso e mensolina; foto del proprietario in
`Documenti\quadri-memoria\milky.webp`, quadro composto `quadro-gatta-milky-v6.png` nella stessa cartella (lì rimesse
anche le immagini di William e Nike, che mancavano: riprese dal `.glb`). In `blender/sala-giochi.blend` come «Quadro
Milky (gatta)». Il proprietario ha rimesso in fila i tre quadri sulla parete del biliardo: x 6,82, base a 1,1 m, z
-4,646 (William), -3,394 (Nike), -2,142 (Milky) in `POSTI_LOBBY`. Cuore sul petto di Milky (un po' a sinistra nel
dipinto), tasto «❤ Un cuore per William, Nike e Milky». Mappa della gatta rimisurata lungo quella parete (7 celle:
le mensoline), impronta della Lobby salvata di nuovo (un quadro, una luce in più, il punto del cuore). Modello
`quadri-memoria.glb` 394 KB. Prove: `release:check`, `format:check`, `test:pagine` (26 pagine) passate.

**Radio della Lobby: zitta in sala poker e volume a passi dell'1% (8 dicembre 2026, chiesto dal proprietario;
provato su staging, uscito con la 1.0.99 su `main`).** Dentro la sala poker la radio del bancone è a zero dappertutto, anche contro i muri e
negli angoli (prima si abbassava solo in base alla distanza dal muro nord e lungo quel muro si sentiva); sfuma
nell'ultimo metro e 20 davanti alla porta aperta e fuori, lungo i muri, la musica della sala non passa. I cursori del
volume della radio (Lobby 3D, pannello della radio, 📻 del Lunapark) vanno a passi dell'1% e sono precisi ai volumi bassi
(il vecchio 0,5 si vede come 77%, stesso volume). Provato nell'anteprima e dal proprietario su staging. Dettagli in
`docs/radio.md`.

**Radio della Lobby che riparte da sola (8 dicembre 2026, sera, chiesto dal proprietario; solo in locale, non in un
commit).** Deve ricordare volume e stazione e ripartire se è stata lasciata accesa. Correzioni in `public/radio.js`
(più il timbro in `public/index.html`): la stazione del bancone si ricorda anche sul dispositivo (`club-radio-stazione`)
e parte senza aspettare l'elenco delle radio; se l'elenco non risponde si riprova ogni 15 secondi; bloccata dal
telefono, parte al primo tocco (prima solo `pointerdown`, che sul telefono non basta). Provato nell'anteprima (stazione
ricordata senza chiedere l'elenco, nuovo tentativo dopo 15 s); **da provare sul telefono** (iPhone e Android):
riaprire l'app con la radio accesa. Dettagli in `docs/radio.md`.

**Sala poker nella stanza segreta (8 dicembre 2026, tappe 2-4 di 5; uscita con la 1.0.98 su `main`).** Tutto in
`docs/poker.md`. Fatti: tavolo da poker (Blender), la stanza segreta arredata da sala poker (boiserie, vetrate sulla
città di notte, tende, lampadario, applique, caminetto col fuoco e lo scoppiettio, TV coi canali preferiti del cinema,
tablet con luci, musica e porta), il bar coi 49 drink gratis e il barman che li prepara con le mosse fatte in Blender
(scaletta per le mensole alte), drink al posto e «Bevi» da seduti, suoni veri del bar, smoking automatico dentro la
sala, impostazioni salvate sul server e pannello dei valori base (solo l'amministratore). La porta
segreta è nell'angolo dietro la roulette e si svela all'amministratore e a chi ha almeno 150 BTN. Provata dal
proprietario su staging («tutto ok») e portata su `main` con la 1.0.98. **Deciso l'8 dicembre:** il pannello «🛠 Valori base» resta e l'amministratore cambia i valori base quando vuole (niente valori fissati nel
codice); gli altri nel tablet hanno solo musica accesa o spenta, stazione e canale dai preferiti e i propri volumi;
luci, caminetto, tende, luci della città e «Impostazioni base» solo l'amministratore (anche il server lo controlla);
chi entra per la prima volta parte dai volumi base. **Tappa 4 fatta (8 dicembre, nella 1.0.98):** il gioco al tavolo, un torneo di Texas Hold'em
senza limite tra persone (iscrizione 1-20 BTN scelta dal primo, 200 fiches, tutto al vincitore, «Pronto», bui che
raddoppiano ogni 10 minuti, un rientro nei primi 20 minuti, 45 secondi per decidere, assenti che lasciano da soli, carte
coperte solo a chi le ha). Provato in node e nell'anteprima con Bruno (mani fino allo showdown, rilancio, all-in,
rientro, vittoria col premio); **da provare nell'app vera in due** (torneo, tablet con un altro telefono). Le scelte
di Claude da confermare sono in `docs/poker.md`. **Da fare:** tappa 5 (chiusura: controlli dopo la prova in due).

**Premi dei giochi e palline del flipper (7 dicembre 2026, dall'analisi di Fable «analisi giochi vincite»; tutto
fatto, uscito con la 1.0.96 su `main` e `staging`, da provare nell'app vera; regole complete in `docs/gettoni.md`, «Pagare e vincere gioco
per gioco»).** Fable ha trovato che al flipper il salva pallina si
riaccende a ogni lancio (si gioca con circa il doppio delle palline: in media 5 salvate a partita, fino a 19) e alcuni
buchi nei premi. Scelte del proprietario:

- **Flipper:** restano **5 palline**, il **salva pallina vale una volta sola per pallina** (poi non si riaccende fino
  alla pallina dopo; vale anche per tiro di precisione e multiball). La pallina salvata ha **scritta e suono suoi**
  («Pallina salvata!»), diversi dalla palla extra vera. **1 gettone a partita** da 5 palline (resta così).
- **Record dei flipper azzerati** dopo la correzione: classifica e record personali dei due tavoli, una volta sola su
  staging e una su `main` (lo spazio dei dati è diverso).
- **Record di tutti** (scelta del proprietario, 7 dicembre 2026): nei flipper e nei giochi a punti il record è **uno
  solo per tutti** (il punteggio più alto di chiunque), non più quello personale; vince 5 gettoni chi lo supera,
  **anche di 1 punto**. Battere solo il proprio record non basta più.
- **Pagare, gioco per gioco** (scelte del proprietario, 7 dicembre 2026, al posto del «gettone a ogni partita nuova»
  pensato prima, che non si fa): Ruggine 89, Pong contro il computer, Acquedotto!, Lunar Lander 3D, Number Connect,
  Moto Trial da soli, Giulio Simulator e Binotto Simulator **1 gettone all'apertura**, poi si gioca **finché non si
  esce** (nessun tempo; rivincite, livelli e missioni gratis).
- **Premi, gioco per gioco:** giochi a record (Acquedotto!, Lunar Lander, Number Connect, Moto Trial da soli) 5
  gettoni a chi supera il record di tutti, **al massimo uno per gettone** (chi ad Acquedotto! supera il record al
  livello 5 e poi al 6 nella stessa apertura vince una volta; il record però sale lo stesso); Pong contro il computer 5
  gettoni **solo per la prima partita vinta** dopo il gettone; Ruggine 89 **niente premio per la singola gara**, solo
  i 10 gettoni del finale. **Moto Trial da soli:** il record è il **tempo totale dei 10 circuiti** (vince chi lo fa più
  basso).
- **Finire tutti i livelli** di Lunar Lander (5 missioni), Ruggine 89 (30 livelli) e Moto Trial da soli (10
  circuiti): **10 gettoni in più, una volta sola per gioco**, nel vassoio della macchinetta del cambio. **Acquedotto!
  niente finale** (i livelli non finiscono): solo il premio del record.
- **Cluedo:** 5 gettoni a chi vince, come gli altri tavoli. **Non serve:** Cluedo è stato tolto dal gioco (il server
  rifiuta le partite nuove, `tests/table-rules.test.js`), quindi non c'è niente da collegare.
- **Il gettone coi record resta com'è:** conta il primo punteggio mandato (scelta del proprietario, il consiglio di
  Fable non si fa).

Piano, un passo alla volta (ognuno con le sue prove, poi la prova del proprietario su staging):

1. **Flipper (fatto):** salva pallina una volta per pallina in `public/flipper/physics.js` e `physics-gt.js`
   (`saveUsed`); prova nuova `tests/flipper-salva.test.mjs` (40 partite finte a tavolo: in media 2,6 salvate a partita
   al Grand Prix e 3,5 al GT, al massimo 5, mai due volte la stessa pallina); scritta, voce e suono «Pallina salvata!»
   (evento `saved`, in fondo a `LIVE_SOUNDS` di `live.js`) in `public/lobby3d/flipper3d.js`.
2. **Record dei flipper azzerati e record di tutti (fatto):** `resetRecordsOnce` in `server/club/club-pinball.js`, una
   volta sola (segno `recordReset`), chiamato da `lobbyPayload`, `/lobby/record` e dal punteggio del flipper; record di
   tutti `recordTutti` e `beatRecord` in `club-wallet.js` (la prima volta il più alto dei record personali), il flipper
   lo legge dal primo della classifica, Number Connect dal primo della sua. Prove in `club-wallet`, `pinball-top`,
   `club-messaggi`, `lobby-presence`.
3. **Premi gioco per gioco (fatto):** in `club-wallet.js` i punteggi valgono entro 6 ore dall'ultimo gettone
   (`SCORE_TTL`, il server non sa quando si esce) e il biglietto si consuma solo col premio (un premio per gettone);
   Ruggine 89 tolto da `WIN_GAMES`; Number Connect col biglietto (`ticketPrize`). Il «gettone a ogni partita nuova»
   provato a metà è stato tolto del tutto dal codice.
4. **Premio del finale (fatto):** `final: true` in `wallet-record` (`FINAL_GAMES`, `FINAL_PRIZE`, campo `finali` del
   portafoglio); lo mandano Lunar Lander (5 missioni atterrate), Ruggine 89 (livello 30 vinto) e Moto Trial da soli.
5. **Moto Trial da soli (fatto):** `public/moto-trial/game.js` conta il tempo dei 10 circuiti di fila dal circuito 1
   (cadute comprese, pause no) e lo manda con `moto-trial:record` a `moto-link.js` → `/api/record`; al 10° il finale.
6. **Documenti (fatto):** `docs/gettoni.md`. Restano le quattro prove sul server vero già nel «Da fare» di
   `docs/gettoni.md` (Pong online, Zona, Moto Trial in due, Binotto Simulator).

**Da provare (staging o app vera):** al flipper una pallina persa subito dopo il lancio torna una volta sola, con «Pallina
salvata!» e la sirena; classifiche dei flipper vuote dopo il rilascio; ad Acquedotto! con un gettone il premio una volta
sola anche superando il record due volte; Moto Trial da soli dal circuito 1 al 10 (tempo e 10 gettoni).

**Ping pong in due, la mira che conta (8 dicembre 2026; `docs/ping-pong.md`, «Mira che conta»). Non ancora in un
commit.** Piano di Fable, scelte del proprietario: porta larga (la racchetta di chi riceve va da sola dove arriva la
pallina, di dritto o di rovescio, coi piedi fermi: `public/lobby3d/pingpong-braccio.js`), tempo del clic più stretto
quando la pallina arriva lontana dal centro, sempre il tiro migliore e riga tratteggiata uguale al tiro vero, palleggio
da soli con la stessa porta. Provato in node e in Chrome senza finestra (palleggio e partita in due con giocatori
finti). **Da guardare dal proprietario:** come si vede il braccio che va verso la pallina (soprattutto il rovescio col
busto piegato) e una partita vera in due su staging.

**Biliardo, la bandierina per arrendersi (8 dicembre 2026; `docs/biliardo.md`, «Resa»). Uscita con la 1.0.97.**
Riga «🏳️ Arrenditi» nel menu della partita, due tocchi; contro il computer e in due sullo stesso telefono si perde
subito (o finito il colpo); online finisce il turno in corso e poi vince l'altro; a squadre si perde quando si
arrendono tutti. Provato con `tests/biliardo.test.js`, `test:table-runtime` e nell'anteprima (contro il computer e in
due); passate `release:check`, `format:check`, `test:pagine`. **Da provare online in due** (e a squadre).

**Riga di comando, comandi nuovi (7 dicembre 2026; `docs/riga-di-comando.md`, «Comandi aggiunti»).** `/gettoni`,
`/togli` (BTN e punteggio dei flipper), `/saldo`, `/lega`, `/premi`, `/record`, `/chi`, `/stato`, `/sblocca`,
`/annuncio`, `/backup`; parole e risposte decise da Claude, da confermare. `/errori` non fatto (gli errori sono solo nei
log di Cloudflare). Provati con `tests/riga-comando.test.mjs`; usciti con la 1.0.96, da provare dal computer.

**Grafica della Lobby 3D Alta · Media · Bassa (7 dicembre 2026; `docs/finiture-lobby.md`, «Grafica»). Non ancora in
un commit, da provare su staging.** Riga «🧊 Grafica della Lobby 3D» nella pagina principale delle Impostazioni, come la
grafica del Biliardo; di base Media sul telefono e Alta sul computer (la Lobby di prima); Media = risoluzione 1,5,
Bassa = risoluzione 1 e nell'atrio solo le luci dell'atrio. Vale appena si torna nella Lobby. Provato nell'anteprima
(cambio, ricordo, misure); passate `release:check`, `format:check`, `precarica`, `imports`, `file-sizes`,
`test:pagine`. **Da guardare sul telefono vero:** quanto scalda e i fotogrammi con Bassa. **Attenzione:**
`lobby3d.js` è vicino al tetto di 65 KB di `tests/file-sizes.test.mjs` (65,8 KB su 66,5 il 10 dicembre): le aggiunte
vanno in un modulo.

**Blackjack nella sala giochi (7 dicembre 2026; `docs/blackjack.md`). Il tavolo è nel commit 3a26188; le regole
complete non ancora in un commit, da provare su staging.** Scelte del proprietario: tavolo a mezzaluna con tappeto come
la sua foto, fiches come alla roulette, 5 posti col banco del computer, da soli «Dai le carte» e in due o più 20
secondi per puntare, tappeto uguale a quello della roulette. **Regole complete** (stesso giorno, al posto di «carta,
stai, raddoppio»): regola europea (niente carta coperta, contro il blackjack del banco si perde tutto), divisione fino
a 4 mani (assi una volta, una carta ciascuno), raddoppio anche dopo la divisione, resa (metà indietro), assicurazione
metà puntata 2 a 1 e «pari soldi»; tasti «Dividi» (P), «Resa» (R), «Assicurazione»/«Pari soldi» (A), solo quando si
possono usare. Provate con `tests/club-blackjack.test.mjs` e nell'anteprima da soli, in due e sul telefono. Il resto
delle regole l'ha deciso Claude come nei casinò europei (in `docs/blackjack.md`, «Regole decise da Claude»: da
confermare). Modello `blender/blackjack.blend`
(script `blackjack_build.py`, `blackjack_panno.py`, `blackjack_tappeto.py`) → `models/blackjack.glb`; regole
`public/blackjack-rules.js`, server `server/club/club-blackjack.js`, Lobby `public/lobby3d/blackjack.js` (collegato in
`macchinette.js`, `comandi.js`, `app.js`, `messaggi.js`); prova `tests/club-blackjack.test.mjs`; riga «Blackjack» in
`CLAUDE.md`. Posto scelto dal
proprietario in `blender/sala-giochi.blend` (x -12,8, z 4,82, banco verso il muro di fondo); nello stesso giro ha
spostato roulette (x -16,81, z 4,13), tappeto della roulette (x -16,86, z 3,73) e flipper (GT x -10,42, Grand Prix
x -9,38): riportati in `macchinette.js` e `flipper3d.js`, zona chiusa dei flipper per la gatta in `gatto-strada.js`.
Dietro la roulette restano 53 cm dal muro: l'urto ora arriva al muro (prima ci si incastrava, lo ha trovato
`tests/lobby3d-urti.test.mjs`). Mappa della gatta rimisurata nella sala giochi, impronta della Lobby rifatta. Provato
nell'anteprima da soli e in due con un giocatore finto; passate le prove del blackjack, della roulette, dei messaggi del
club, degli urti, `precarica`, `imports`, `lint`, `file-sizes`, `release:check`, `format:check`, `test:pagine`. **Da
decidere:** la scritta BINOTTOLAND sul panno.

**Regalo di 10 BTN al giorno (7 dicembre 2026; `docs/gettoni.md`, «Regalo di ogni giorno»). Non ancora in un commit,
da provare su staging.** Alla prima entrata nell'app dopo mezzanotte (ora italiana) 10 BTN nel vassoio della cassa
(macchinetta del cambio) e una finestra di ringraziamento con le emoji («Ciao @nomeutente! 👋…», testo approvato dal
proprietario) che resta finché non si preme OK. Vale già da oggi. Prova in `tests/club-wallet.test.mjs`; finestra
provata nell'anteprima (pagina solo di questo computer `public/_prova-regalo.html`).

**Riga di comando dell'amministratore (7 dicembre 2026; `docs/riga-di-comando.md`). Non ancora in un commit, da
provare su staging.** Tasto ` (solo dal computer, solo l'amministratore del segreto `SECURITY_ADMIN_ID`, agli altri
non si apre): `/load N btn @utente` mette N BTN nel vassoio della cassa di quella persona, senza avvisi e senza tetto;
`/registro` (ultimi 50 comandi) e `/aiuto`. La persona si trova dal nome utente Telegram, che il server si segna quando
apre l'app. Server `server/club/riga-comando.js` (in `messaggi.js`, `lobby-hub.js`, `trayBtn` in `club-wallet.js`),
telefono `public/riga-comando.js` (da `portafoglio-app.js`); prova `tests/riga-comando.test.mjs`; anteprima
`/_prova-comando.html` (e `?admin=0`). Passate `release:check`, `format:check`, `lint`, `imports`, `file-sizes`,
`precarica`, `test:pagine`. **Da controllare:** il segreto `SECURITY_ADMIN_ID` anche nel Worker di staging.

**Biliardo online, mira dal vivo (7 dicembre 2026; `docs/biliardo.md`, «Mira dal vivo»). Non ancora in un commit, da
provare su staging in due.** Mentre uno mira, l'avversario e chi guarda vedono muoversi stecca, linea di mira, forza
ed effetto (scelte del proprietario: tutto, 12 volte al secondo). Collegamento aperto nuovo `/api/biliardo/<sala>/ws`
(`biliardo-server.js`, `api.js`, `worker.js`, `biliardo-link.js`, `biliardo/main.js`); il tiro vero resta quello di
`/play`. Provato nell'anteprima con due finestre (`/_prova-mira-biliardo.html`) e nel worker vero
(`tests/biliardo-runtime.test.js`); passate le prove del biliardo, `gioco-link`, `game-links-network`, `imports`,
`lint`, `release:check`, `format:check`.

**Ping pong in due (7 dicembre 2026; `docs/ping-pong.md`, «In due»). Nel commit `2a9f00b`, su staging; le modifiche
qui sotto dopo il commit non sono ancora in un commit. Da provare su staging in due.** Scelte del proprietario: due
racchette sul tavolo e due posti «Gioca a ping pong», uno per testa; partita a 7 solo tra due persone (5 gettoni a chi
vince, gratis); batte per primo chi si è seduto prima; chi va via a metà annulla la partita; chi è vicino vede la
partita in due. Server `server/club/pingpong-hub.js` (in `worker.js`), posti `pingpong-0` e `pingpong-1` in
`club-machines.js`, Lobby in `pingpong.js` e `macchinette.js`; prova `tests/pingpong-due.test.mjs`.
**Dopo il commit (stesso giorno, richieste del proprietario):**
- **niente computer** («togli il bot, a ping pong si gioca solo in due»): da soli si **palleggia**, la pallina torna
  indietro da sola dall'altra metà, senza punti (in basso i colpi di fila e il massimo); tolta la prova guidata;
- **mouse**: col mouse bloccato un puntatore finto gira per tutto lo schermo come quello vero e il cerchio arancione
  sta sul tavolo sotto di lui (prima il mirino restava chiuso nella metà dell'altro e non seguiva la mano);
- **tasto destro: attacco o difesa**, gomma nera (tiro teso, all'altro arriva in 0,8 s) o rossa (alto e lento,
  1,24 s); sul telefono un tasto; la racchetta in mano gira e gli altri la vedono girata;
- **racchetta vista da vicino**: dopo un mio punto, 1 volta su 3, il personaggio se la porta davanti agli occhi
  (2,2 s);
- **vista dagli occhi**: al tavolo il tasto «Vista dagli occhi (V)» della Lobby (e il tasto V) passa alla vista dagli
  occhi del personaggio e ritorno.
- **dopo il commit 38d6467 (caricato su staging), non ancora in un commit:** nella vista dall'alto il mouse muove la
  mira direttamente sul tavolo, anche avanti e indietro (il proprietario: «da fuori la mira si muove solo verso destra e
  sinistra»; dagli occhi era ok e resta così); Spazio lancia la pallina della battuta. Provato in Chrome senza finestra
  col mouse bloccato davvero: la mira va in tutte le direzioni nelle due viste, resta dov'era cambiando vista, Spazio
  batte; passate le prove del ping pong, elease:check, ormat:check, 	est:pagine.
Provato in Chrome senza finestra con tre Lobby (due giocatori finti e una che guarda) e il server vero: partite intere
a 7 con i punti quasi tutti dagli sbagli voluti, palleggio fino a 15 colpi, racchetta da vicino per tutti e due, chi
resta torna al palleggio; nel browser dell'app tasto destro, vista dagli occhi (si gioca anche così: 9 colpi di fila)
e tasto della Lobby rimesso a posto alzandosi. Impronta della Lobby uguale a quella salvata; passate le prove del ping
pong, air hockey, club, `precarica`, `imports`, `file-sizes`, `lint`, `release:check`, `format:check`, `test:pagine`.
Il blocco del mouse vero nella mini app e il premio di 5 gettoni col server vero ancora no.
**Prove col DevTools di Telegram** (`docs/prove-con-devtools.md`, risultati in fondo; script da incollare nella
Console in `prove-devtools/`, fuori da git): fatte sul computer la 1, 2, 4 e 5; della 3 provati in due flipper, slot
e balilla, a posto. Restano la 6 (giochi a pagina intera, script `prove-devtools/registra-giochi.js`), la 7 (telefono
finto) e poi il telefono vero. Dalla 2: al ritorno dal Lunapark la Lobby scatta per circa 1,7 s (rifà la preparazione
delle luci), da guardare. Lighthouse Accessibility a 19 su 19; il cursore che entra ed esce bene dalla scheda del
gioco e dagli Avvisi è su `main` con la 1.0.93.

**Tre slot moderne nella sala giochi (5 dicembre 2026, su `main` con la 1.0.93; `docs/slot.md`, «Slot moderne»).** Golden Pitstop (doppio schermo da bar, F1), Mappa del Deserto (schermo verticale) e Forziere del
Capitano (schermo curvo), in fila dopo la slot rossa verso il quadro. Genere delle slot «libro» da bar: 5 rulli, 10
linee, speciale jolly che dà 10 giri gratis col simbolo che si allarga; puntata 1 · 2 · 5 · 10 gettoni; jackpot in
BTN per macchina (5 del simbolo più alto su una linea). Modello nuovo `blender/slot-moderne.blend` →
`models/slot-moderne.glb`; server in `club-wallet.js`, prova `tests/club-slot-moderne.test.mjs`. Provato
nell'anteprima col portafoglio finto e dal proprietario su staging («tutto ok»). Impronta della Lobby aggiornata (3 punti, 1 urto, 17.000 triangoli in più).
Poi (stesso giorno, richiesta del proprietario): **minigiochi** col simbolo bonus sui rulli 1, 3 e 5 (giro di pista a
tappe, vasi della tomba, ruota del timone; circa 1 giro su 170, in media 21 volte la puntata) e **cabinati più
curati** (decorazioni a tema in cima, cornici, casse, fianchi disegnati come i cabinati). Provati nell'anteprima.

**Roulette nella sala giochi (5 dicembre 2026, su staging; `docs/roulette.md`).** Tavolo come le
foto del proprietario rifatto in Blender (`blender/roulette.blend`: forma a goccia, ruota vera coi numeri, tabellone
francese sul panno verde, fiches, poltrone a uovo girevoli imbottite, tappeto), fisica vera della pallina
(`public/roulette-fisica.js`, anche come animazione in Blender), server con posti, fiches in gettoni, da soli «lancia»
e in compagnia 20 secondi, vincite nel vassoio. Caricato su staging. Poi provato da Claude (simulazioni del server e
della fisica, anteprima da soli e in due): corretti il conto alla rovescia che non partiva se il secondo si sedeva
dopo la prima fiche, e la vincita («Prendi» e numeri usciti) che si vedeva prima che la pallina si fermasse; queste
correzioni sono su staging. Poi, scelta del proprietario: **fiches comprate al tavolo** con 1 · 5 · 10 · 20 BTN (5
fiches per BTN) o coi gettoni, vincite nella pila davanti al posto, alzandosi tornano BTN e il resto in gettoni
(provato con simulazioni e nell'anteprima). Poi, sempre il 5 dicembre: posto e giro scelti dal proprietario nella
**copia della sala giochi in Blender** (`blender/sala-giochi.blend`: si spostano gli oggetti, Claude riporta le
posizioni nel codice), **tappeto grande** fino a pochi centimetri dai muri, **vista libera** da seduti e gli altri ti
vedono **seduto** sulla poltrona, **tabellone più grande** e nitido, e in tutta la Lobby gli **occhi da seduti** alla
giusta altezza (sgabelli e cinema guardavano dal petto). Un separé è stato provato e tolto. Queste ultime cose non sono
ancora in un commit. **Da provare** su staging in due su due telefoni.
**Sala giochi riordinata (6 dicembre 2026)** dal proprietario in `blender/sala-giochi.blend` (solo la sala, presa
dalla Lobby; Claude mette in ordine: giri a 90 gradi, dietro a 3 cm dal muro, spazi uguali, poi riporta nel codice):
cabinati sul muro della porta e sul muro davanti (`cabinets.js`, `PLACES`), flipper sul muro di fondo (`GT_AT`,
`FLIPPER_AT`), slot classiche e moderne sotto la scritta ARCADE, roulette e tappeto, due sgabelli davanti ai cabinati
(anche in `club-stools.js`); rimisurata la mappa della gatta nella sala giochi. Non ancora in un commit.
**Air hockey (6 dicembre 2026, `docs/air-hockey.md`):** tavolo da bar al centro della sala giochi (dove stava il calcio
balilla, spostato dal proprietario a x -12,72, z 3,67 e girato di 90 gradi: `BALILLA_AT` in `balilla.js`), targhette
BINOTTOLAND e AIR HOCKEY come al balilla, fisica vera, partita sul server, in due o da soli contro il computer, a 7, gratis.
Provato con le prove e nell'anteprima; non ancora in un commit. **Da provare** su staging in due su due telefoni.
**Roulette, rimbalzi e suoni (6 dicembre 2026):** la pallina rimbalza a lungo nelle caselle (1,3-2 s, salta le palette),
suoni della pallina presi dalla fisica (rotolio, rombi, palette, caselle); tasto «Prendi» che non si accavalla. Anche
il segnapunti dell'air hockey non più capovolto. Non ancora in un commit.

**Posto per il ping pong (6 dicembre 2026; caricato su staging il 7 dicembre col ping pong).** Il proprietario ha spostato in
`blender/sala-giochi.blend` il calcio balilla (x -10,76, z 2,45, girato di -90 gradi: le squadre cambiano lato),
l'air hockey (x -13,14, z 3,46, tra roulette e balilla) e due sgabelli (uno davanti alla slot oro, x -17,77, z -3,71;
uno a x -9,39, z -3,05), per lasciare il centro della sala al **tavolo da ping pong**, ancora da costruire. Riportato
in `balilla.js`, `sala-giochi.js`, `macchinette.js` (`AH`), `gatta-lobby.js`, `sgabelli.js`, `club-stools.js`;
impronta della Lobby aggiornata. **7 dicembre, di nuovo in Blender:** il proprietario ha messo il ping pong davanti
alle slot classiche (x -14,84, z -3,28), l'air hockey a x -14,86, z -0,42 e il calcio balilla a x -11,16, z -1,67
(sempre girato); riportati in `macchinette.js` (`PP`, `AH`), `balilla.js` (`BALILLA_AT`), `sala-giochi.js` (urto del
balilla), `gatta-lobby.js`; impronta della Lobby e mappa della gatta rifatte, prove passate. Caricato su staging il 7
dicembre: da provare.
**Tavolo da ping pong in Blender** (`docs/ping-pong.md`, `blender/pingpong.blend`): tavolo, rete e racchetta fatti
(racchetta da `blender/pingpong_racchetta.py`, sulle due foto del proprietario, approvata il 6 dicembre; gomme vere
2,1 + 1,8 mm). Esportati in `public/lobby3d/models/pingpong.glb`. **Fisica** in `public/pingpong-fisica.js` (effetto
vero, gomme nera e rossa diverse, colpo dal gesto; prova `tests/pingpong-fisica.test.mjs`) e **banco di prova con gli
slider** `anteprima/_prova-pingpong.html` (anteprima: `/_prova-pingpong.html`), diventato un **allenamento in prima
persona** in una sala giochi semplice: movimento WASD e Shift, mouse agganciato allo sguardo con braccio e racchetta,
polso col destro, colpo col sinistro, battuta con Spazio, computer che risponde, punteggio. Personaggi di Binottoland
per me e per il computer; con Esc l'editor delle pose (snodi e presa della racchetta, `anteprima/_prova-pingpong-pose.js`)
e gli slider in «valori della fisica». Il blocco del mouse non si prova in automatico (vuole un clic vero): provato dal proprietario. Il proprietario ha
provato l'allenamento («non ci siamo») e ha chiesto un'analisi a Fable; dopo un primo passo andato male ha chiesto di
ripartire da zero: **colpo rifatto tutto** con tutti i punti dell'analisi (`docs/ping-pong.md`, «Come si gioca», «Il
computer», «Analisi di Fable»): racchetta legata al corpo e sulla pallina prevista, tempo fisso dal clic al contatto,
forza dal gesto, aiuto inclinazione che prova l'urto, battuta nuova, computer che reagisce e sbaglia, gomme che
rimbalzano meno quando la pallina è veloce. Modulo nuovo `anteprima/_prova-pingpong-colpo.js`, prova nuova
`tests/pingpong-colpo.test.mjs`. Poi **seconda analisi di Fable sulla fisica**, messa in pratica tutta (nastro
morbido, colpo strisciato con top e taglio veri, presa da gomma liscia, margine sulla rete, computer che colpisce con
l'urto vero e col braccio che arriva da solo alla racchetta, bordo debole e storto, clic buono fino a 0,15 s prima,
volo leggero per le previsioni). Provato con un giocatore automatico in Chrome senza finestra. Il proprietario: «più
giocabile ma non mi piace come si vede» → **mosse del personaggio in Blender** (`docs/ping-pong.md`, «Mosse del
personaggio»): tolti slider ed editor delle pose dalla pagina, computer forte che sceglie la mossa giusta; in
`blender/pingpong-mosse.blend` (script `blender/pingpong_mosse.py`) fatte tutte le 12 mosse di attacco e difesa, tutto
in proporzione vera con la racchetta tenuta in fondo al manico; **le mosse sono nel gioco** (esportate in
`public/lobby3d/models/pingpong-mosse.json`, modulo `anteprima/_prova-pingpong-mosse.js`, prova
`tests/pingpong-mosse.test.mjs`): io e il computer ci giochiamo, racchetta in mano, contatto della mossa, aiuto di
corpo e polso. Nella pagina due modi: allenamento (il computer difende, pallina alta in mezzo) e partita (computer
forte). Provato in node e con partite automatiche in Chrome; **da provare** dal proprietario. Limiti noti: palline
corte non prese (manca una mossa per piegarsi sul tavolo). Polso dell'aiuto a 25° per tutti e due (scelta del
proprietario). Poi il proprietario non ne ha presa una: **tolto WASD, il personaggio si muove da solo**, clic buono fino a
0,35 s prima, clic che non si spreca, mossa che funziona scelta al clic. Poi **allenamento e partita resi solidi**
(`docs/ping-pong.md`, «Prove automatiche»): le difese alte fuori del computer venivano da un guasto dell'aiuto (costo
NaN quando la prima prova finiva in rete), sistemato, con una prova in più in `tests/pingpong-mosse.test.mjs`; i miei
«non l'hai presa» venivano dal finale della mossa che teneva fermo il personaggio, ora si lascia quando la pallina
torna. Partite automatiche in Chrome: allenamento uno scambio solo di 43 colpi, partita 71-72 colpi in 2 minuti; prove
leggere passate (le tre del ping pong, `release:check`, `format:check`, `test:pagine`). Poi, su richiesta del
proprietario, **la direzione del tiro la decide il centro della vista** (puntino al centro, cerchio arancione sul tavolo
del computer; errore medio 19 cm nelle partite automatiche), anche **in battuta** (l'aiuto sceglie anche la forza della
battuta a pendolo; in media a 17 cm dal punto), e **attacco o difesa** li sceglie il personaggio a ogni pallina, col
tasto destro che li cambia e la racchetta che si vede girare. **Fermo (6 dicembre):** il proprietario l'ha provato,
«non ci siamo, fermiamoci». **Poi la decisione: si ricomincia da zero.** Restano solo personaggio, racchette, tavolo e
stanza; il modo di giocare (comandi, mosse, aiuto, computer) si dimentica e si chiede a Fable di inventarne uno nuovo,
semplice ma carino. Fable ha proposto tre idee; il proprietario ha scelto **«La fionda»** (tempo rallentato, elastico
col dito, riga tratteggiata, personaggio fermo con la pallina sempre a portata, pallina da 6 cm più lenta, fuori come
nel vero, partita a 7): scelte in `docs/ping-pong.md`, «Si ricomincia». **Primo passo fatto, da provare dal
proprietario:** pagina `anteprima/_prova-fionda.html` (http://localhost:8788/_prova-fionda.html), tiro calcolato in
`anteprima/_prova-fionda-tiro.js` con la prova `tests/pingpong-fionda.test.mjs`; si gioca già una partita a 7 contro il
computer, dopo una prova guidata di tre palline; niente rallentatore, un solo clic sul punto del tavolo dove mandarla
quando il cerchio che si stringe tocca la pallina. Poi (7 dicembre, «niente di naturale») rifatta come i giochi di
tennis: personaggio che corre da solo verso la pallina e sceglie dritto o rovescio, racchetta in mano nel verso giusto,
colpo con carica, contatto e finale col busto che gira. Il proprietario: «una merda incasinata, le palette messe
male»: tolti la vista che si muove (ora ferma dietro, come in TV) e il mio personaggio che corre (fermo, pallina sempre
di dritto a portata). Poi braccio e racchetta presi dalle mosse di Blender (presa classica), con la pallina che arriva
dove la racchetta della mossa la incontra. **Prossimo passo, col proprietario in Blender** (file
`blender/pingpong-mosse.blend` aperto): guardare «pronto» e «dritto top» e correggere. **Poi messo nella Lobby 3D**
(richiesta del proprietario): tavolo nella sala giochi (ora x -14,84, z -3,28, posto scelto dal proprietario
nell'oggetto «Ping pong» di `blender/sala-giochi.blend`), posto «Ping pong», partita da soli
contro il computer nel telefono (`public/lobby3d/pingpong.js`, collegato in `macchinette.js`; moduli spostati da
`anteprima/` a `public/lobby3d/`); impronta della Lobby rifatta; prove tutte passate (`npm test`, `test:pagine`).
Mappa della gatta rimisurata nella sala giochi col tavolo, e la gatta non sale sul tavolo mentre si gioca. **Caricato
su staging il 7 dicembre: da provare** dal proprietario (col dito vero e dentro Telegram). Il proprietario sul
computer: «il mouse non si blocca, perde il riferimento e sballa» → il mouse ora si blocca entrando al tavolo e muove
un mirino che resta sul tavolo (`docs/ping-pong.md`, «Mouse»); caricato su staging il 7 dicembre, da provare. Da decidere:
la battuta (ora diretta, senza rimbalzo nella propria metà). **Da
provare** dal proprietario: http://localhost:8788/_prova-pingpong.html (meglio in Chrome). **Da proporre dopo:** una
mossa in Blender per le palline corte (piegarsi sopra il tavolo). **Da fare dopo:** pallina (colore), regole e modo di
gioco, gioco e server, posto nella Lobby, mappa della gatta. Niente ancora in un commit.

**Slot moderne più appariscenti (5 dicembre 2026, su staging, da caricare; `docs/slot.md`, «Grafica al neon»).**
Schermi al neon con le lampadine che corrono, carte al neon, simboli col lucido, scritte grandi coi raggi, minigiochi
illuminati; nuovo `public/lobby3d/slot-moderne-schermi.js`. Provato nell'anteprima; passate `npm test`, `test:pagine`,
`release:check`, `format:check`. **Da guardare** dal proprietario nella Lobby (e sul telefono: da ferma lo schermo
si ridisegna 7 volte al secondo).

**BTN iniziali a 100** (5 dicembre 2026, `docs/gettoni.md`): su `main` con la 1.0.93; chi ha già il portafoglio
riceve +50 BTN una volta sola entrando. Nota: lo spazio della Lobby di staging è diverso da quello vero,
quindi su `main` i 50 arriveranno di nuovo a tutti, come deve essere.

**Da guardare sull'app vera (1.0.91-1.0.92):** qualche minuto di canale TV nella sala cinema della Lobby (volume che cambia
avvicinandosi, film che riparte da solo dopo un blocco, luce del proiettore e locandina); entrando nella Lobby con un
film in proiezione niente video finché non ci si avvicina al cinema; la Lobby si vede come prima all'apertura; nella
Console niente lunghe file di richieste a una radio spenta né avvisi «Oscillator.frequency».

**Partite dal vivo in sala giochi (4 dicembre, commit `d5f6ccc`, su `main` con la 1.0.90).** Tutto in
`docs/partite-dal-vivo.md`. Flipper: chi gioca manda 20 fotografie al secondo, chi è a circa 9 m vede pallina,
palette, luci e punteggio, con i suoni più piano. Slot: **guasto trovato e corretto**, il giro non arrivava mai agli
altri (il server scartava le slot dalla posa); ora i rulli partono con la leva e si fermano sugli stessi simboli.
Balilla: messaggi più corti (da circa 780 a 350 caratteri) e più fluido per chi guarda. Prove passate (`npm test`,
`test:multiplayer-runtime`, `test:pagine`, controlli); nell'anteprima la pallina finta si vede muovere.
Poi (stesso giorno): **giochi occupati** (flipper, slot, balilla con lato pieno, cabinati e Pong pieni: un altro non
entra e non paga, il tasto dice chi sta giocando), **record dei flipper** provati col server vero
(`tests/flipper-runtime.test.mjs`), **Birzebugia** che saluta chi entra cambia strada subito se la persona si sposta
e lei la vede (`docs/gatto.md`).
**Da provare in due su staging** (tappa 4 del documento): flipper, slot e balilla, uno gioca e l'altro guarda,
anche entrando a partita iniziata e chiudendo l'app di chi gioca; l'altro prova a giocare allo stesso gioco
(«occupato»); un record al flipper visto dall'altro telefono; entrare nel club e camminare subito via mentre
Birzebugia arriva.

**Splash con i passi del caricamento, barra che scorre, favicon (4 dicembre, commit `a8339ba`, `29a2e94`,
`c20a0f6`, caricati su staging). Provato dal proprietario sul telefono: tutto a posto. Pronto per `main`.**
- Sotto la barra una riga grigia scrive il passo vero: «Codice dell'app: N di 145 file» (file precaricati di
  `index.html` già arrivati), «Script di Telegram», «Accesso con Telegram», «Partite, chat e avvisi», «Collego la sala
  partite» (da `app.js`, in `window.binottolandAvvio`), e per la Lobby 3D «Codice della Lobby 3D», «Modelli e immagini
  3D: N di 66 · nome del file», «Preparo le luci delle sale», «Preparo il film del cinema», «Apro la Lobby»; passi in
  parallelo separati da «·». Nella Lobby classica solo la riga. Accesso non riuscito: la riga sparisce, resta il messaggio.
- Lo script dello splash sta subito dopo lo splash in `index.html`: con la rete lenta si apre dopo 0,3 secondi invece
  di 2,9. Per questo nella Lobby classica lo splash aspetta anche che l'accesso sia fatto (al massimo 25 secondi).
- La barra scorre sempre: raggiunge il valore vero in circa mezzo secondo e intanto avanza piano verso la fine del
  passo in corso (`next` di `loading()` in `lobby3d.js`), senza superarlo né tornare indietro. Pesi: 0-8% file del
  codice, fino al 10% avvio della 3D, 70% modelli e immagini, 12% luci, 8% film. Il numero di file della Lobby si
  ricorda in `localStorage` (`binottoland-lobby3d-file`).
- Luci delle sale sul computer vero (RTX 3080 Ti): circa 0,35 secondi, 119 programmi di disegno.
- Favicon `public/favicon.svg` (scelta del proprietario: «B» con le tre strisce dello splash); tolto `allowfullscreen`
  doppione dal riquadro del cinema.

**Base comune dei collegamenti ai giochi (analisi 5.6, parte del telefono), 4 dicembre, commit `ffe0c53`, su
staging.** `public/gioco-link.js`: `createGameFrame` (riquadro del gioco, Telegram: Indietro, scorrimento, conferma di
chiusura, vibrazione; margini; messaggi dell'iframe) e `createPoller` (aggiornamento delle partite a turni, «Collegamento
perso / ripreso», partita chiusa). `f1-link.js`, `biliardo-link.js`, `golf-link.js` e `moto-link.js` ci mettono solo le
loro regole; quello che fanno resta uguale. Piccole differenze: il Golf ora mette il fuoco sul gioco quando si apre
e, dopo tre errori di fila, manda al gioco «Collegamento perso» (il gioco per ora non lo mostra); chiudendo Golf e Moto
Trial si toglie anche la conferma di chiusura (che non accendono mai). Prova nuova `tests/gioco-link.test.mjs`; tutti
gli 8 passi passati. Nell'anteprima, con i collegamenti veri e i giochi veri negli iframe: F1, Biliardo e Golf online
(aggiornamento, vibrazione, conferma di chiusura, uscita dal gioco, «lascia»), Biliardo e Moto Trial da soli.
**Da provare in due su staging:** una gara di F1, una partita di Biliardo e una di Golf online, una corsa di Moto
Trial; uscire con Indietro e con «Esci».

**Prova delle pagine nel browser (4 dicembre, commit `2a3fa2c`, su staging; scelta del proprietario: anche su
GitHub).** `npm run test:pagine` (`tests/pagine.test.mjs`): accende il server dell'anteprima e apre in Chrome o Edge
senza finestra 18 pagine (giochi, arcade, cinema, lavagna, app di prova, Lobby 3D con l'impronta); fallisce su un
errore non gestito o un file mancante, e per la Zona aspetta che il gioco finisca l'avvio. Dipendenza nuova
`playwright-core` 1.65.2 (Apache-2.0, solo per le prove; usa il Chrome già installato, nessun browser scaricato).
Provata al contrario: con il guasto della Zona rimesso fallisce sulla Zona online. Nono passo in
`.github/workflows/tests.yml` («Pagine nel browser», con il Chrome della macchina di GitHub): **non ancora girato su
GitHub**, girerà al prossimo push su `main` (oppure a mano: Actions → Test → Run workflow sul ramo staging). Circa
1 minuto, metà per la Lobby 3D.

**Base comune delle stanze dei giochi online (analisi 5.6, parte del server), 4 dicembre, commit `5af495d`, su
staging.** `server/games/stanza-a-turni.js` (`StanzaATurni`): Lobby, salvataggio, sveglia, attesa di 30 minuti,
partita finita tenuta 5 minuti, chi è assente, chiusura della sala, gettone all'ingresso; F1, Biliardo e Golf ci
mettono solo le loro regole. `server/games/sala-dal-vivo.js` (`SalaDalVivo`): collegamenti aperti, messaggi a tutti,
ricollegamento da un'altra finestra, risultato, sala vuota chiusa dopo un minuto; per Moto Trial e Pong (scelta del
proprietario: anche loro). `lobbyPost` in `worker-shared.js`. **Golf allineato a F1 e Biliardo (scelta del
proprietario):** la stanza in attesa si chiude dopo 30 minuti (prima 15); la Lobby riceve il risultato solo se ci sono
vincitori; a gara non finita la chiude solo chi l'ha creata (o gli altri se lei non si fa sentire da 20 secondi), e
nel gioco il tasto «Chiudi» lo vedono solo chi l'ha creata e, a gara finita, tutti. Prova nuova
`tests/stanza-a-turni.test.mjs`; in `multiplayer-runtime` la chiusura del Golf da parte di un ospite ora è rifiutata.
Passate `release:check`, `format:check`, `npm test` (72 file), `test:table-runtime`, `test:multiplayer-runtime`.
**Da provare in due su staging**, insieme ai collegamenti qui sopra: una partita di Golf chiusa da chi l'ha creata
(l'ospite non vede «Chiudi»), una corsa di Moto Trial e una partita di Pong online.

**F1 on paper!, gara a blocchi nell'archivio del server (analisi 11.8, scelta del proprietario: mosse e percorsi), 4
dicembre, commit `5af495d`, su staging.** `server/games/f1-archivio.js`: mosse e percorsi delle auto in blocchi da 100
righe, «f1» tiene il resto; a ogni scelta si riscrive solo l'ultimo blocco (gara a 8 di 2.000 giri: 37 kB in media
invece di 1,6 MB). Le gare salvate nel modo vecchio si leggono e passano ai blocchi da sole. La stanza base ha `load` e
`store` che F1 cambia. Prova nuova `tests/f1-archivio.test.mjs`; passate `release:check`, `format:check`, `npm test`
(73 file), `test:table-runtime`. **Da provare in due su staging:** una gara online, anche uscendo e rientrando.

**Punti facoltativi delle analisi (scelta del proprietario: tutti tranne 4.11), 4 dicembre, commit `5af495d`, su
staging.** Dettagli nel diario di `docs/pulizia-codice.md`.
- **4.4, balilla:** rialzi ai lati delle porte al posto dei piccoli rialzi d'angolo (`docs/balilla.md`). **Cambia il
  gioco: da provare su staging** (palla ferma vicino alle porte: deve tornare verso la difesa o il portiere; guardare
  anche come si vedono i rialzi).
- **4.8, flipper:** niente oggetti nuovi a ogni passo della fisica; partite uguali al bit a prima (12 partite a caso).
- **4.12, biliardo:** un solo limite di durata del colpo, 30 secondi di gioco, uguale per server e animazione (prima
  l'animazione si fermava dopo 40 secondi veri). Il kickback del flipper era già stato tolto.
- **7.6, 7.9, 7.11:** prove nuove `tests/flipper-gt.test.mjs` (Binotto GT e partite a caso sui due tavoli) e
  `tests/club-messaggi.test.mjs` (sgabelli e classifica del flipper attraverso i messaggi); `lobby-presence` con
  l'orologio finto (86 ms invece di attese vere).
- **7.10:** `expedition-runtime` ora si chiama `multiplayer-runtime`; questa e `ui-scopa` sono divise in parti che
  falliscono da sole (`tests/parti.mjs`). Dividendo `ui-scopa` è venuto fuori che la prova del Golf andava aggiornata
  al tasto «Chiudi» nuovo (ora prova anche l'ospite).
- Prove passate dopo tutti i pezzi (4 dicembre): i 9 passi più `test:partite-lunghe`.
- **7.13:** `npm run test:partite-lunghe` (balilla e biliardo con seme fisso, circa 2 minuti); su GitHub è un passo in
  più che non blocca, **non ancora girato su GitHub**.

## Da provare quando capita

Cose arrivate su `main` senza una prova mirata; nessuna è un guasto noto. Il proprietario dice quali togliere.

- **Sul telefono:** Lunapark (6 MB da scaricare: quanto ci mette, scalda?), mappa del deserto della Zona (750.000
  triangoli: scalda, scatta?), F1 «Contro l'IA» con 7 bot (i bot ci mettono troppo a pensare?).
- **Da ascoltare:** fusa e miagolio di Birzebugia (sintetizzati, forse da rifare); suoni del Lunapark.
- **Da guardare:** ingresso del Lunapark dalla città (aiuole e palme: scelte consigliate da Claude, da confermare,
  `docs/lunapark.md`); in Zona le braccia e le altre armi mirando (vista solo la pistola), la lente del Ruggito, il
  mouse libero al bordo della finestra con due monitor; Forza 4 vero sul tavolo 3D visto da un'altra persona.

## Rimandato

- Zona Operativa: richieste del proprietario (più armi a terra, da dove arriva uno sparo, audio migliore) in
  `docs/zona-operativa.md`, «Richieste del proprietario ancora da fare».
- Sala tavoli: la partita vera anche sugli altri tavoli dopo Forza 4 (Scacchi, Dama, carte, Scarabeo, Battaglia
  navale), uno alla volta (`docs/finiture-lobby.md`).
- Premi del Binotto Simulator che non arrivano alla Lobby (`docs/gettoni.md`).
- Moto Trial: tempo minimo in proporzione al circuito (analisi 13.7). Prova nel server vero della rivincita di Pong e
  del collegamento senza gettoni.
- Lunapark: tappa 3 dei suoni, musica unica (`docs/lunapark.md`).
- Labyrinth (15.2): se in Archivio compaiono righe «Partita N · Checkmate!» che non si aprono, sono vecchie spedizioni:
  si tolgono con una correzione piccola in `server/lobby/lobby-hub.js`.
- Lobby 3D, meno oggetti disegnati (analisi 3.4 e 3.5): solo se il telefono scalda; prima guardare Debug → «Misure
  della Lobby 3D».
- Punto facoltativo dell'analisi non scelto (4 dicembre): 4.11, i due casi del 5 birilli da decidere e scrivere in
  `docs/biliardo.md`.
- Balilla: rifare in `blender/tavolo-balilla.blend` i rialzi ai lati delle porte (oggi li disegna il codice sopra il
  modello, che ha ancora quelli d'angolo vecchi; `docs/balilla.md`). Da fare con Blender aperto.
- Il vecchio Birzebugia realistico in Blender è fermo (`docs/gatto.md`, in fondo).
- Solo su questo computer: in `public/` restano pagine `_prova-*` di lavori vecchi, fuori da git; le copie di
  `_prova-lobby.html` e `_prova-app.html` sono superate da quelle in `anteprima/` e si possono cancellare.

## Da ricordare

- Le prove nuove girano su GitHub solo quando si carica su `main` (su staging l'azione «Test» non parte). Se un passo
  fallisce solo lì, il nome del file si legge nel log del passo su GitHub (lo guarda il proprietario). Dopo un push su
  `main` l'app vera cambia numero in circa 5 minuti.
- Su `main` si porta l'albero intero di staging in un colpo (`docs/pulizia-codice.md`, «Staging e main»), dopo la
  prova su staging e l'ok; prima controllare che le correzioni fatte solo su `main` ci siano anche su staging.

## Decisioni già prese (non riproporre)

**In generale**

- Nomi unici: «Impostazioni» e «Lavagna», non «Settings» e «Blackboard».
- Tolti per scelta: Labyrinth, il flipper a pagina intera, lo Sprint di F1.
- Costi e limiti di Cloudflare non interessano: l'app la usano al massimo 7-8 persone.
- Niente qualità automatica per i telefoni lenti.
- Per ora poche analisi nuove.
- Avvisi dei giochi nella campanella, non nella chat (dalla 1.0.30). Nella Lobby 3D stanno sulla bacheca: aperta
  con «Apri», ogni avviso ha il suo tasto (Entra, Riprendi…), come nella campanella (dalla 1.0.44).
- Commit solo quando lo chiede il proprietario; il push lo fa Claude solo dopo il suo sì in chat, uno per volta
  (o lui da GitHub Desktop).
- Le informazioni di lavoro su Binottoland stanno solo qui nel repo (`CLAUDE.md`, questo file, i documenti dei
  giochi), non nelle note di Claude.
- Pagine di prova in git nella cartella `anteprima/`, fuori da `public/`.

**Soldi, gettoni e premi** (tutto in `docs/gettoni.md`, `docs/slot.md`)

- Roulette: europea con uno zero, pagamenti veri (97,3%), fiches 1-5-10-25, al massimo 100 a giro, 6 posti, fiches
  comprate al tavolo (1 BTN = 5 fiches, anche coi gettoni), vincite nella pila, alzandosi tornano BTN e gettoni,
  da soli «Lancia», in due o più 20 secondi; tavolo come le foto, panno verde, tappeto, poltrone girevoli (`docs/roulette.md`).
- Slot moderne: tre cabinati diversi coi loro temi, regole del genere «libro», puntata 1 · 2 · 5 · 10 gettoni,
  jackpot per macchina con 5 del simbolo più alto su una linea, niente raddoppio; minigiochi col simbolo bonus sui
  rulli 1, 3 e 5: Pitstop giro di pista a tappe, Deserto vasi della tomba, Forziere ruota del timone (`docs/slot.md`).
- Le vincite delle slot, jackpot compreso, restano nel vassoio della slot; i gettoni in giro vanno bene così (slot al
  95%, nessun tetto ai premi; si guarda più avanti se i saldi salgono troppo). **Dal 5 dicembre 2026 il jackpot di tutte le
  slot parte da 50 BTN** (prima 5): le slot restituiscono circa il 103%, le altre vincite restano uguali (scelta del
  proprietario).
- Balilla: un gettone a partita, niente premi; tempi minimi Ruggine 89 30 s, Pong col computer 20 s (cambiabili).
- Gettoniera della Zona con già 3 ingressi pagati: il gettone resta a te.

**F1 on paper!**

- In gara tutti scelgono la mossa insieme e si aspetta l'ultimo; sulla linea di partenza ci si mette a turno.
- La pista è approvata se sulla linea verde c'è posto per tutte le auto affiancate; non conta la larghezza.
- Niente colline, niente replay a fine gara, niente doppio tocco per muovere, niente griglia di partenza sfalsata.
- Niente avviso Telegram «tocca a te»: si gioca insieme, con il minuto per mossa.
- Bot in tutti e tre i modi (Contro l'IA, Stesso telefono, online), piloti più bot al massimo 8 auto; online li sceglie
  chi crea e li cambia in sala d'attesa, i posti liberi restano vuoti al via; guidano come l'IA di oggi.
- Due marchi distinti: «Binotto Corsa Competizione» (uno sponsor tra gli altri) e «Binottoland». Mai foto di
  persone come loghi.

**Calcio balilla** (tutto in `docs/balilla.md`)

- La pallina esce con Spazio dal computer o con un tocco al centro dal telefono, chiunque sia seduto.
- I punti contano solo da due giocatori in su; il punteggio non si azzera a mano.
- La taratura sul telefono (ingranaggio con i quattro cursori) resta.

**Lobby 3D**

- Stile A «Circolo italiano anni '60» per pareti e finiture; i mobili della sala tavoli invece sono moderni.
- Modanature lunghe fatte in codice, oggetti singoli in Blender.
- Sala cinema: scelte in `docs/finiture-lobby.md`, «Sala cinema».
- Radio del bancone: una sola per Lobby 3D e Lunapark, uguale dappertutto (niente distanza dalle casse), spenta solo al
  cinema, con un volume solo (`docs/radio.md`).
- Precaricamento dei moduli: resta per tutti, anche per chi usa la Lobby classica (Area 15, D1).
- Macchinette (caffè e snack, carrello dei popcorn, hot dog): tutto quello che succede si vede da tutti, e una
  macchinetta la usa una persona alla volta (`docs/macchinetta.md`). Si può uscire mentre prepara: finisce e tiene
  il prodotto finché chi ha ordinato è nel club, e chiunque lo può ritirare. Sul computer si mangia e si beve con la F.
- Partite degli altri dal vivo (`docs/partite-dal-vivo.md`): suoni del flipper anche per chi guarda, più piano; la
  partita del flipper si vede solo a circa 9 m dal tavolo; il vassoio della slot resta privato. Gioco occupato: un
  altro non può giocare (flipper uno per tavolo, slot una per macchina, balilla due per lato, cabinati e Pong pieni).
- Porta del Lunapark: da fuori si apre solo col pulsante. Sala della sicurezza: stanza vuota con la porta invisibile,
  tasto solo all'admin (`docs/sala-sicurezza.md`).
- Birzebugia: G5 e G13 dell'analisi restano così; `blender/birzebugia.blend` (il vecchio realistico) mai su GitHub
  (`docs/gatto.md`).

**Altri giochi**

- Acquedotto!: suono dell'acqua rilassante, pochissime bolle, niente fruscio; acqua trasparente e fluida.
- Biliardo: regole ufficiali; fisica sempre uguale su tutti i dispositivi (niente `sin`, `cos`, `exp` in
  `physics.js`). Online la mira di chi tira si vede dal vivo da tutti: stecca, linea, forza ed effetto, 12 volte al
  secondo.
- Ruggine 89: piste create dal codice; Blender eventualmente solo per i modelli. È un gioco originale.
- Zona Operativa: tutte le scelte (nome, modalità, 8 persone più bot, 5 minuti, armi a terra, 4 armi più coltello,
  deserto, low-poly, comandi, menù) stanno in `docs/zona-operativa.md`. Niente di Counter-Strike, nemmeno la pianta
  delle sue mappe.
- Lunapark: regola per il codice **fisica accurata**; tutte le scelte in `docs/lunapark.md`.
