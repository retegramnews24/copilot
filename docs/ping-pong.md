# Ping pong della sala giochi (Lobby 3D)

## Scelte del proprietario (6 dicembre 2026)

- **Dove:** nella sala giochi a x -14,2, z -3,02, lungo x (`PP` in `macchinette.js`, riquadro della gatta in
  `gatta-lobby.js`). Il 13 dicembre il proprietario ha chiesto di scambiarlo con l'air hockey: prima era al centro della
  sala (x -14,19, z -0,27), dove ora c'è l'air hockey.
- **Come si fa:** in Blender, un pezzo alla volta, con le misure regolamentari vere; il proprietario guarda nel Blender
  aperto.
- **Forma** come la foto di riferimento del proprietario (tavolo da esterno con le gambe a pannello curvo, protezioni
  agli angoli del piano): solo la forma, niente marchi.
- **Piano blu** scuro opaco con le righe bianche regolamentari.
- **Telaio nero** col filo bianco (bordo del piano, pannelli delle gambe, traverse), come balilla e air hockey.
- **Rete di stoffa classica:** nera a maglie, fascia bianca in alto, due morsetti ai lati.
- **Targhette come al calcio balilla** (scritta bianca su fondo nero, sotto la striscia verde, bianca e rossa):
  BINOTTOLAND sulle quattro protezioni degli angoli e grande sui due pannelli delle gambe, con PING PONG sotto.

## Si ricomincia: «La fionda» (scelte del proprietario, 6 dicembre 2026)

Il gioco di prima (prima persona, clic a tempo, aiuto, mosse di Blender al clic: sezioni da «Fisica e comandi» a
«Prove automatiche» qui sotto) al proprietario non è piaciuto: «non ci siamo». Si riparte da zero e restano solo
**personaggio, racchette, tavolo e stanza**. Fable ha proposto tre modi nuovi (segui il dito, la fionda, tiro ai
bersagli); il proprietario ha scelto **la fionda**:

- **Come si gioca:** quando la pallina arriva il tempo rallenta per un paio di secondi; si trascina il dito (o il
  mouse) indietro come un elastico e una riga tratteggiata mostra dove cadrà la pallina; si lascia e parte. Più si
  tira l'elastico più va forte, ma la riga trema e il tiro è meno preciso.
- **Telecamera:** alta, dietro il mio personaggio, si vede tutto il tavolo.
- **Personaggio:** resta fermo in mezzo; **la pallina arriva sempre dove può prenderla** (non si muove da solo e non
  lo si sposta).
- **Racchetta:** si muove in tutte le direzioni (di lato e avanti-indietro).
- **Pallina:** più grande e più lenta del vero, circa 6 cm, per vederla bene sul telefono.
- **Fuori:** la pallina può uscire dal tavolo come nel ping pong vero.
- **Partita contro il computer a 7 punti** (il computer sceglie un punto con un errore che dipende dal livello). In due
  si gioca quasi a turni, quindi il ritardo della rete non conta.
- **Consiglio di Fable, da confermare col proprietario:** lasciare da parte la fisica vera (`public/pingpong-fisica.js`,
  non cancellata) e fare il tiro calcolato: si decide dove cade la pallina e si fa la parabola giusta; restano le
  misure del tavolo e il rimbalzo sul piano. Nella prova è già così.

### Nella Lobby 3D (7 dicembre 2026, richiesta del proprietario: «proviamo così, includila in lobby»)

- **Dove** (scelta del proprietario, 7 dicembre, in Blender): nella sala giochi davanti alle slot classiche, lungo x, a
  **x -14,84, z -3,28** (`PP` in `public/lobby3d/macchinette.js`). In `blender/sala-giochi.blend` è l'oggetto **«Ping
  pong»** (il tavolo vero, da `blender/pingpong.blend`) a x -14,84, y 3,28 (in Blender y è il contrario della z del gioco), non girato: se
  il proprietario lo sposta, si riporta la posizione in `PP` (e la rotazione, se lo gira) e si rifà l'impronta della
  Lobby. Il tavolo è solido; dal 7 dicembre due posti, «Gioca a ping pong», uno per testa (vedi «In due»).
- **Codice:** `public/lobby3d/pingpong.js` (tavolo, personaggi, partita, scritte), `public/lobby3d/pingpong-tiro.js`
  (tiro calcolato e volo) e `public/lobby3d/pingpong-mosse.js` (le mosse di Blender), spostati da `anteprima/`; la
  pagina di prova e le prove li usano da lì. Collegato in `macchinette.js` come l'air hockey (posto, visuale, tocco,
  «Esci»). Personaggi, pallina e mosse si preparano la prima volta che ci si mette al tavolo.
- ~~Da soli contro il computer~~: tolto il 7 dicembre, si gioca solo in due e da soli si palleggia (vedi «In due»). Il
  mio personaggio ha i miei colori della Lobby.
- **Visuale:** ferma dietro di me, alta 3,15 m (il soffitto della sala è a 3,4), più indietro col telefono in verticale.
- **Mouse** (7 dicembre, il proprietario su staging: «il mouse non si blocca, perde il riferimento e sballa»: la Lobby
  al primo clic bloccava il mouse per girare la vista): entrando al tavolo **il mouse si blocca nella finestra**. Poi
  (7 dicembre, «si aggancia in un riquadro più piccolo dello schermo in alto a sinistra, mi limita e la mira sballa»:
  il mirino si muoveva in metri dentro la metà dell'altro, non come la mano) a mouse bloccato c'è un **puntatore finto**
  (cerchietto bianco) che gira per tutto lo schermo come quello vero, e il cerchio arancione sta sul tavolo proprio
  sotto di lui (al massimo 15 cm fuori dal tavolo dell'altro). A mouse bloccato movimenti e clic vanno solo al ping pong. Esc libera il mouse («Mouse libero: clicca sul tavolo per
  riprenderlo, Esc per alzarti»), un clic sul tavolo lo riprende (quel clic non tira), un altro Esc esce, come al
  calcio balilla. Se il blocco non si può (alcune finestre lo vietano), il cerchio segue il puntatore vero. Col dito
  niente cambia.
  **Poi (7 dicembre, il proprietario: «sulla vista dagli occhi è ok, da fuori la mira si muove solo verso destra e
  sinistra, non in avanti e indietro»**: dall'alto la metà dell'altro è una striscia sottile dello schermo): il puntatore
  finto resta solo nella vista dagli occhi; **nella vista dall'alto il mouse muove la mira direttamente sul tavolo**, di
  lato (4 mm per punto dello schermo) e avanti e indietro (5 mm). Cambiando vista la mira resta dov'era.
- **Battuta con la barra spaziatrice** (7 dicembre, «rimetti lancia la pallina con spazio»): Spazio lancia la pallina
  della battuta, come il clic, anche a mouse bloccato.
- Scritte: in basso punteggio (o i colpi del palleggio) e cosa fare; la prova guidata è stata tolta il 7 dicembre. Suoni
  fatti al volo (colpo, rimbalzo, punto).
- **Impronta della Lobby rifatta** (`anteprima/_prova-impronta.json`): 20 oggetti e 14 mesh in più, il punto «Ping pong»
  e l'urto del tavolo, nient'altro.
- Provato in Chrome senza finestra dentro la Lobby di prova: si entra al tavolo, la prova guidata dà tre tiri buoni,
  poi parte la partita. Col dito vero e dentro Telegram ancora no.
- **La gatta:** mappa della sala giochi rimisurata col tavolo (`docs/gatto.md`, «Rifare la mappa»); mentre qualcuno
  gioca non sale sul tavolo.

### In due (7 dicembre 2026, richiesta del proprietario: «attiva la modalità 2 giocatori per il ping pong»)

Scelte del proprietario:

- **Due racchette sul tavolo**, una per metà, col manico verso la sua testa; avvicinandosi c'è scritto **«Gioca a ping
  pong»**. Due posti, uno per testa: `pingpong-0` dietro la testa verso x + (x -12,23) e `pingpong-1` dietro quella
  verso x - (x -16,17), a 1,97 m dal centro del tavolo. Chi si mette a una testa prende la sua racchetta.
- **Si gioca solo in due** (7 dicembre, dopo: «togli il bot, a ping pong si gioca solo in due»; prima da soli c'era il
  computer). **Da soli si palleggia:** si batte, la pallina rimbalza nella metà di là e oltre la fine del tavolo torna
  indietro da sola, a portata, verso un punto a caso della mia metà; niente punti, in basso «Palleggio: 7 (meglio 15)».
  Pallina fuori, corta o non presa: «Fuori · 7 colpi» e si ribatte. **Tolta la prova guidata** (scelta del
  proprietario).
- **Quando un altro prende l'altra racchetta parte la partita**, da 0-0 (anche a metà di un palleggio): a 7,
  **gratis**, e **chi vince prende 5 gettoni** nel vassoio della macchinetta del cambio, come gli altri premi del club.
- **Batte per primo chi si è seduto prima**, poi due battute a testa (come col computer). Anche nella rivincita
  («Clicca per la rivincita» a partita finita).
- **Se uno va via a metà la partita è annullata**: niente premio, chi resta torna al palleggio («… è andato via:
  partita annullata. Palleggi da solo finché arriva un altro»).
- **Chi è vicino al tavolo (meno di 9 m) vede la partita in due**: i due personaggi coi loro colori, con la racchetta
  in mano, i colpi, la pallina, i suoni e il punteggio con i nomi sopra la rete. Le persone della Lobby ai due posti
  non si disegnano (le sostituiscono i personaggi del ping pong). Il palleggio di uno da solo gli altri non lo vedono:
  vedono la persona alla testa e la sua racchetta non più sul tavolo.
- **Tasto destro: attacco o difesa** (7 dicembre): **attacco con la gomma nera**, tiro teso e veloce (all'altro arriva
  in circa 0,8 s), **difesa con la rossa**, tiro alto e lento (circa 1,24 s; senza scegliere era 0,95). Il punto scelto
  resta quello, il rimbalzo si sposta un poco per fare il tiro più veloce o più lento (	iroAPortata con 	empo). Sul
  telefono c'è il tasto «⚫ Attacco…» / «🔴 Difesa…» (sul computer c'è anche lui, col tasto destro scritto). La racchetta
  in mano gira sul manico e mostra la gomma verso il tavolo; anche l'altro e chi guarda la vedono girata (il colpo dice
  la gomma:  nel messaggio). Da soli il palleggio va veloce o lento allo stesso modo.
- **Racchetta vista da vicino** (7 dicembre): dopo un punto **mio**, **1 volta su 3**, il personaggio si porta la
  racchetta davanti agli occhi (40 cm) e la vista va nei suoi occhi: si vede la gomma che sta usando, girata piano di
  qua e di là; 2,2 s in tutto, poi torna giù (la mia battuta aspetta). La racchetta che si muove è una copia, fatta la
  prima volta che serve.
- **Vista dagli occhi** (7 dicembre, «aggiungi visuale dagli occhi come pulsante»): al tavolo il tasto «Vista dagli occhi
  (V)» della Lobby, che lì non faceva niente, e il tasto V passano dalla vista dall'alto alla vista dagli occhi del mio
  personaggio (verso il mezzo della metà dell'altro; la mia testa non si disegna) e ritorno. Il tasto è il tondo «👁»
  della Plancia, in basso a destra (`.l3d-pdx`): il disegno non cambia, cambia il nome letto (`aria-label`, «Vista
  dall'alto»). Alzandosi il tasto torna quello della Lobby, con la vista che c'era prima; al tavolo la telecamera è
  sempre quella del ping pong, anche se nella Lobby si era «dagli occhi» (`alPingPong` in `lobby3d.js`).

Come funziona (deciso da Claude):

- **Tutti e due coi piedi fermi:** il mio colpo rimbalza vicino al punto che ho scelto e arriva all'altro dentro la
  porta larga, dove la sua racchetta va da sola (vedi «Mira che conta» qui sotto; `tiroInDue` in
  `public/lobby3d/pingpong-tiro.js`, che usa la stessa ricerca del tiro del computer, girata dall'altra parte); un punto
  fuori dal tavolo va fuori. Fino all'8 dicembre la porta era di 10 × 8 cm attorno alla racchetta ferma, e la pallina
  rimbalzava sempre nella stessa striscia (analisi di Fable).
- **Ognuno si vede dalla sua testa:** nel telefono di chi sta al posto 1 tutto il gioco è girato di mezzo giro (gruppo
  `campo` in `pingpong.js`): io sono sempre dalla parte x + e la visuale è dietro di me.
- **Il server** (`server/club/pingpong-hub.js`, messaggio `{type: 'pingpong'}`) non muove la pallina: tiene punteggio e
  battuta, passa a tutti quelli vicini il lancio della battuta e i colpi (dove è la pallina al contatto e con che
  velocità), e giudica ogni colpo col volo sempre uguale di `pingpong-tiro.js`: primo rimbalzo nella metà giusta,
  nella propria metà, o fuori. Il punto di un colpo sbagliato arriva quando la pallina cade davvero. Chi riceve dice
  lui se non l'ha presa (clic troppo presto o tardi, niente clic, battuta non colpita): lo sa solo il suo telefono. Se
  chi deve colpire tace per 6 secondi dopo il volo, il punto va all'altro; chi tace 20 secondi libera il posto.
- **Il ritardo della rete:** il colpo parte al clic, che arriva fino a 0,2 s prima del contatto, quindi spesso arriva
  all'altro prima che la pallina sia sulla racchetta. Se arriva dopo, nel telefono dell'altro la pallina aspetta ferma
  sulla racchetta di chi deve colpire (di solito un decimo di secondo; al massimo 3 s).
- I posti stanno nell'elenco delle macchine della posa (`server/club/club-machines.js`): una persona per racchetta, gli
  altri vedono «la sta usando…». La gatta non sale sul tavolo mentre qualcuno gioca, a tutte e due le teste.
- Prove: `tests/pingpong-due.test.mjs` (tiro in due sempre sulla racchetta dell'altro, giudizio dei colpi, battute, punti,
  partita a 7, rivincita, chi va via, chi tace).
- **Provato** (7 dicembre) in Chrome senza finestra con tre Lobby di prova e il server vero del ping pong in node (script
  fuori dal repo): Anna e Bruno, ognuno col suo giocatore finto che clicca quando il cerchio tocca la pallina e ogni
  tanto sbaglia apposta, Carla che guarda da vicino. Due partite intere a 7 (7-3 e 7-5, 36 colpi): tutti i punti sono
  venuti dagli sbagli voluti, quindi ogni colpo buono è arrivato sulla racchetta dell'altro; Carla vede i due
  personaggi e il punteggio sopra la rete, senza le persone della Lobby doppie; Bruno va via e Anna torna al computer.
  Il premio vero (5 gettoni) col server vero e i telefoni veri ancora no.
- **Riprovato dopo le modifiche del 7 dicembre** (senza computer, puntatore finto, attacco e difesa, racchetta da
  vicino), stesso modo: Anna da sola palleggia fino a 15 colpi di fila; con Bruno partite intere a 7 (ultima 7-4, 46
  colpi buoni; punti: 4 «presto» e 6 battute sbagliati apposta, 1 «non presa»); la racchetta da vicino è scattata per
  tutti e due; Bruno va via e Anna torna al palleggio. Nel browser dell'app: tasto destro (passa a difesa, niente menù),
  vista dagli occhi col tasto e con V (si gioca anche così: 9 colpi di fila), tasto della Lobby rimesso a posto
  alzandosi. Impronta della Lobby uguale a quella salvata. Il blocco del mouse vero dentro Telegram lo prova il
  proprietario.
- **Impronta della Lobby rifatta:** i due punti «Gioca a ping pong» al posto di «Ping pong», le due racchette sul
  tavolo e il cartello (28 oggetti, 24 mesh, circa 88.000 triangoli in più: la racchetta del modello è molto
  dettagliata; se il telefono scalda si può fare una racchetta più semplice da posare sul tavolo).

### Mira che conta (8 dicembre 2026, piano di Fable)

Il proprietario: si tirava sempre nello stesso punto. Fable ha trovato la causa: l'altro stava fermo e la pallina doveva
passare da una «porta» di 10 × 8 cm attorno alla sua racchetta, quindi rimbalzava sempre nella stessa striscia (49 cm in
media dal punto mirato, all'altro sempre negli stessi 9 cm); in più la riga tratteggiata mostrava il punto mirato e non
il tiro vero. Scelte del proprietario (8 dicembre):

- **Porta larga, dritto e rovescio:** la racchetta di chi riceve va da sola dove arriva la pallina, coi piedi fermi.
  Dalla parte destra di dritto, dalla sinistra e davanti di rovescio (oltre 25 cm a destra del centro: dritto). Il
  braccio (spalla e gomito) e, solo se serve, il busto piegato di lato fino a 24° portano il centro della paletta sulla
  pallina (`public/lobby3d/pingpong-braccio.js`: calcolo una volta per pallina sulla posa del contatto della mossa, poi
  aggiunto a ogni fotogramma, tutto fino al contatto e via via meno nel finale). Misurata col personaggio vero, la porta
  è da 80 cm alla destra di chi riceve a 50 cm alla sua sinistra, fra 15 e 50 cm sopra il piano (`portaLarga` in
  `pingpong-tiro.js`): più in là la paletta non arriva.
- **La mira conta col tempo:** più la pallina arriva lontana dal centro del tavolo, più è stretto il tempo buono per il
  clic di chi riceve: tutto fino a 15 cm dal centro, il 55% a 70 cm e oltre (`GIOCO.stretta`); il cerchio che si
  stringe diventa verde solo dentro il tempo buono. La battuta no.
- **Sempre il tiro migliore:** fra i tiri che passano dalla porta si prende sempre quello che rimbalza più vicino al
  punto mirato (con attacco e difesa che lo fanno più teso o più alto), non più uno a caso fra sei. **La riga
  tratteggiata mostra quel tiro** e finisce dove la pallina rimbalza davvero (entro 2 mm); il cerchio arancione resta il
  punto mirato.
- **Palleggio da soli** con la stessa porta: la pallina torna su tutta la larghezza, di dritto e di rovescio.
- Il server non cambia: giudica già solo il primo rimbalzo.
- Limite: i rimbalzi vengono fra circa 40 e 105 cm dalla rete; vicino alla rete e sulla riga di fondo non si riesce a
  mirare, perché da lì la pallina non arriverebbe all'altezza della racchetta.
- **Provato:** in node (`tests/pingpong-due.test.mjs`) 100 tiri mirati su tutta la metà dell'altro: in media 14-17 cm dal
  punto mirato (prima 49), sempre dentro la porta, sempre buoni per il server, riga sul rimbalzo vero. In Chrome senza
  finestra col personaggio vero: palleggio 20 colpi su 20, paletta in media a 3 cm dalla pallina al contatto (al
  massimo 8); partita intera in due con due giocatori finti.

### Primo passo: la pagina di prova (6 dicembre 2026, da provare dal proprietario)

`anteprima/_prova-fionda.html` (nell'anteprima `/_prova-fionda.html`), tiro e volo in `public/lobby3d/pingpong-tiro.js`,
prova `tests/pingpong-fionda.test.mjs`, pagina aggiunta a `tests/pagine.test.mjs`. Si gioca già una partita a 7.

- **Il tiro è un solo clic** (scelta del proprietario, 7 dicembre, dopo «ancora non si capisce»: niente forza da
  caricare): quando il cerchio tocca la pallina si **clicca (o si tocca) il punto del tavolo dove mandarla**, di lato e
  di lunghezza; fuori dal tavolo va fuori, nella propria metà va appena oltre la rete. Tiro teso (4,2 m/s in avanti).
  Col mouse, mentre la pallina arriva, la riga di puntini bianchi mostra già dove andrà, fino a un cerchio sul tavolo
  (arancione dentro, rosso fuori).
- **Prova guidata** (scelta del proprietario): all'inizio tre palline facili del computer, una alla volta, senza punti;
  una scritta grande in basso a sinistra dice cosa fare in quel momento («Il cerchio arancione sul tavolo è dove andrà
  la pallina», «Il cerchio si stringe… clicca quando tocca la pallina», «ORA!»). Buona se il mio tiro rimbalza
  dall'altra parte («Bene! 1 su 3»), sennò «Riprova». Dopo tre buone comincia la partita a 7. Tasto «Salta la prova».
- **Quando tirare:** **niente rallentatore**. Un **cerchio attorno alla pallina** che arriva **si stringe** e la tocca al
  momento del colpo; diventa verde quando si può lasciare. **Un po' di margine:** lasciando fino a 0,2 s prima il colpo
  aspetta la pallina, fino a 0,08 s dopo parte subito; più presto o più tardi la racchetta va a vuoto («Troppo
  presto!», «Troppo tardi!») e la pallina passa.
- **Battuta:** un tocco lancia la pallina in alto (90 cm); si clicca dove mandarla quando il cerchio la tocca, mentre
  ricade (circa 1 s dopo il lancio).
- **Come nei giochi di tennis** (7 dicembre, dopo «non c'è niente di naturale»; il proprietario: «studia e applica»).
  Nei giochi semplici e riusciti (Wii Sports, Nintendo Switch Sports, Top Spin) il personaggio va da solo verso la
  pallina e cambia da solo dritto e rovescio, e il giocatore pensa solo al tempo del colpo (e alla mira): troppe cose
  insieme confondono, e la direzione presa dal gesto rende i comandi instabili (lo dicono gli sviluppatori di Switch
  Sports). Quindi:
  - ~~il mio personaggio corre da solo~~: tolto il 7 dicembre (il proprietario: «una merda incasinata»). **Il mio
    personaggio resta fermo in mezzo** e la pallina gli arriva sempre di dritto, alla sua destra, a portata. **Il
    computer invece corre** da solo verso la pallina (3,2 m/s) e sceglie dritto o rovescio, perché le mie palline
    possono andare in tutta la sua metà.
  - **la racchetta è in mano nel verso giusto:** il modello ha il centro della paletta nell'origine, la punta verso +Y e
    la gomma nera verso +Z; la mano tiene il fondo del manico (22 cm dal centro), il braccio arriva da solo alla mano
    (spalla e gomito) e **il polso gira la racchetta come deve stare** (prima girava col polso di una vecchia posa: per
    questo era storta).
  - **il colpo come un giocatore vero:** pronto davanti al corpo (dritto: punta in fuori e in su, gomma nera verso il
    tavolo; rovescio: davanti alla pancia, gomma rossa verso il tavolo); mentre la pallina arriva **carica** di lato
    col busto che gira (26°); al clic **va avanti** sulla pallina in 0,07 s con la faccia verso dove va la pallina,
    appena chiusa; **finale** in avanti e in alto attraverso il corpo col busto che gira dall'altra parte (0,22 s);
    poi torna pronto (0,33 s).
- **Vista ferma, come una partita in TV** (scelta del proprietario, 7 dicembre, dopo aver provato la vista dagli occhi
  e quella che seguiva la pallina): alta (3,9 m) dietro di me, al centro; si vede il mio personaggio di spalle e tutto il
  tavolo, e la pallina arriva alla destra della sua testa.
- **Braccio e racchetta dalle mosse di Blender** (7 dicembre; il proprietario: «braccio innaturale», presa classica): il
  gioco non muove più il braccio con un suo calcolo. Usa le mosse di `blender/pingpong-mosse.blend` (presa classica, la
  paletta continua l'avambraccio): io sempre «dritto top», il computer «dritto top» o «rovescio top» (quella che gli fa
  fare meno strada), e «pronto». Mentre la pallina arriva il personaggio va verso la carica; al clic la mossa va dalla
  carica al contatto in 0,12 s (meno se si clicca tardi), poi fino in fondo, poi torna pronto in 0,3 s. **La pallina del
  computer passa proprio dove la mia racchetta della mossa la incontra** (entro 4-5 cm; provato: al contatto 6 cm fra
  il centro della paletta e quello della pallina); il computer si sposta perché la sua racchetta al contatto sia sulla
  pallina. **Prossimo passo, col proprietario in Blender** (il file è aperto): guardare «pronto» e «dritto top» e
  cambiare quello che non va nello script `blender/pingpong_mosse.py`, poi riesportare.
- **Pallina** da 6 cm, gravità del gioco 6 m/s² (più lenta del vero, senza salire di più), rimbalzo 0,85; niente
  effetto. Ombra scura sotto la pallina per capire dov'è.
- **Il computer** colpisce sul suo piano (20 cm dietro il fondo), si sposta di lato da solo, e manda **fuori una
  pallina ogni 10** (sbaglio voluto, per ora unico livello).
- **Regole:** dopo un tiro la pallina deve rimbalzare dall'altra parte; fuori, rimbalzo nella propria metà, secondo
  rimbalzo o pallina non presa danno il punto all'altro. Battuta due volte a testa. **Semplificazione da decidere:** la
  mia battuta è un tocco che lancia la pallina in alto e poi la fionda, e va diretta dall'altra parte (senza rimbalzo
  nella mia metà); la battuta del computer è un tiro normale.
- **Provato** in Chrome senza finestra con un giocatore finto che clicca un punto del tavolo quando il cerchio tocca la
  pallina: prova guidata 3 su 3, poi scambi lunghi; foto col telefono in verticale e in orizzontale. Dentro Telegram e
  col dito vero ancora no.

## Misure (regolamento ITTF)

- Piano 2,74 × 1,525 m, superficie a 76 cm da terra; righe bianche di 2 cm sui bordi, riga di mezzo di 3 mm (per il
  doppio).
- Rete alta 15,25 cm, che esce di 15,25 cm da ogni lato del piano.
- Pallina da 40 mm.

## Modello (`blender/pingpong.blend`)

- Pezzi del tavolo: `piano` (superficie a quadri con le righe, lastra, bordo nero e filo bianco in un pezzo solo con
  l'angolo arrotondato), `angoli` (protezioni bianche a punta), `gambe` (due pali e pannello curvo per lato, traverse
  lunghe), `rete` (maglia trasparente, trama `blender/textures/pingpong_rete.png`), `reggirete` (fascia bianca, pali,
  morsetti), `targhette`.
- **Racchetta** (`blender/pingpong_racchetta.py`, rifà l'oggetto `racchetta` nel file aperto): come le due foto del
  proprietario, senza marchi. La sagoma viene dalla foto di fronte misurata riga per riga e portata in scala (paletta
  larga 15,2 cm, racchetta lunga 26,2 cm), poi lisciata e ricampionata ogni 1,2 mm; gli spessori dalla foto dal basso
  (legno 5,8 mm, spugne arancioni di circa 2 mm, gomma nera davanti e rossa dietro). Gomma e nastro nero finiscono
  dove partono le spalle; le spalle hanno il fianco di legno chiaro e si raccordano col manico, che parte sottile dal
  legno e si allarga in fondo (3,3 cm). Righine rosse, etichetta nera con BINOTTOLAND e tricolore, cinque stelline,
  BINOTTOLAND sul nastro, due rettangoli in rilievo sulla gomma nera, riga chiara e tappo tondo in fondo.
- Si lavora pulito: dopo ogni pezzo un controllo cerca facce sovrapposte o a meno di 0,3 mm (sfarfallano), facce nulle
  e bordi aperti; spigoli smussati.

## Fisica e comandi (scelte del proprietario, 6 dicembre 2026)

- **Gomme vere:** spugna 2,1 mm e foglio di gomma 1,8 mm per lato (3,9 mm, regolamento: al massimo 4). La gomma
  reagisce alla pallina con i suoi valori (rimbalzo, attrito, presa).
- **Gomme diverse da subito:** la nera più veloce e con più presa (attacco), la rossa meno veloce, di controllo.
- **Comandi:** quelli di «Come si gioca» qui sotto (prima persona, mouse che mira, polso automatico, colpo col sinistro).
- **Effetto vero:** top, taglio e laterale; la pallina curva in aria (effetto Magnus) e il rimbalzo cambia, sul tavolo
  e sulla racchetta dell'altro.

## Come si gioca (scelte del proprietario, 6 dicembre 2026)

- **Prendere la racchetta = entrare in gioco.** Da soli: allenamento, partita contro il computer o lanciapalle; se un
  altro prende la racchetta dall'altra parte parte la partita (da fare).
- **Prima persona**: occhi a 1,45 m, sguardo di partenza 17° in giù, vista larga 75°. **Niente WASD** (scelta del
  proprietario: «facilitiamo il gioco»): **il personaggio si muove da solo** verso la pallina (dove la paletta della mossa
  la incontrerà, quando scende a circa 1 m; di rovescio se passa più di 25 cm a sinistra) e senza pallina torna al suo
  posto dietro il tavolo. Fermo durante il colpo e la battuta; appena la pallina torna, il finale della mossa si lascia
  (dopo una bloccata dura più di mezzo secondo) e ci si muove subito. Tastiera: solo Spazio per la battuta.
- **Mouse agganciato alla finestra** (non esce mai); **Esc** posa la racchetta. Il mouse gira lo sguardo, come nei
  giochi in prima persona. **La vista segue solo il mouse**, mai la pallina (scelta del proprietario, 6 dicembre).
- **Personaggi di Binottoland** (quello della Lobby, `public/personaggio`) per me e per il computer, tutti e due con la
  racchetta in mano (22 cm dal polso al centro della paletta) e **le mosse fatte in Blender** (qui sotto, «Mosse del
  personaggio»): i movimenti li decide il personaggio (scelta del proprietario). Come in Blender, braccia e testa
  seguono il busto. Di me si vedono solo il braccio con la racchetta e le gambe (testa, busto e braccio libero, girando
  col colpo, finirebbero davanti agli occhi).
- **Niente slider e niente editor delle pose** (scelta del proprietario): con Esc solo ▶ Gioca, il modo e la scia.
- **Prima del colpo il personaggio si prepara da solo:** quando la pallina arriva (fra 0,55 e 0,25 s prima) va verso
  la carica della mossa che serve e verso la pallina. Camminando di lato le gambe fanno il passo laterale.
- **Tasto sinistro: colpo.** Parte la mossa: dal clic al contatto passano sempre **0,12 s** (la corsa in avanti della
  mossa, dalla carica al contatto; la battuta circa 0,11). Un clic fino a **0,35 s prima** va bene lo stesso (il colpo
  aspetta da solo) e fino a 0,05 s dopo (prima era 0,15; allargato per il gioco più facile). Un clic senza pallina da
  colpire, o più di 0,4 s prima, non fa niente (si clicca di nuovo). Se la mossa scelta non arriva alla pallina o non la
  manderebbe sul tavolo, si usa la prima mossa adatta che funziona (prima quelle con l'effetto del polso). Lo sbaglio che resta gira
  il corpo: **presto incrociato, tardi lungolinea**, 10° ogni 30 millesimi (oltre 0,15 s di sbaglio la pallina non si
  prende più). La racchetta tocca la pallina solo durante la corsa, una volta per colpo; la sua velocità è quella della
  mossa.
- **Quale mossa:** col polso chiuso (top) bloccata se il gesto è quasi fermo, schiacciata se la pallina è alta (più di
  35 cm sopra il tavolo, di dritto), sennò top; col polso aperto (taglio) difesa alta se si è lontani dal tavolo (più di
  mezzo metro, di dritto), sennò spinta. Dritto o rovescio da dove passa la pallina: rovescio oltre 10 cm a sinistra
  del corpo, dritto oltre 5 cm a destra, in mezzo resta quello di prima.
- **Mira col centro della vista** (scelta del proprietario, 6 dicembre: «miri a quel punto e va lì»): un puntino
  bianco al centro dello schermo e un cerchio arancione sul tavolo del computer dove la vista lo tocca. L'aiuto (corpo e
  polso) manda la pallina lì. Il punto resta dentro la metà del computer: da 45 cm dalla rete (più corta rimbalzerebbe
  due volte) a 15 cm dal fondo, 8 cm dentro i lati; guardando oltre il fondo o in alto si mira al fondo, guardando
  nella propria metà a 95 cm dalla rete, sempre sulla linea dello sguardo. Il top non cade corto e la spinta non va
  lunga: lì la pallina va il più vicino possibile. Vale anche per la battuta (vedi «Battuta»).
- **Forza dal gesto:** quanto gira la vista negli ultimi 0,1 s prima del clic (niente sotto 0,3 rad/s, piena a
  4 rad/s): sceglie la bloccata (gesto quasi fermo). In alto a sinistra una barra mostra la forza del gesto in quel
  momento.
- **Attacco o difesa** (scelte del proprietario, 6 dicembre): a ogni pallina che arriva il personaggio sceglie da solo,
  come il computer in partita. Contro il taglio (più di 10 giri/s) che resta bassa (sotto 20 cm sopra il tavolo)
  difesa, polso aperto: spinta, o difesa alta se si è lontani; contro tutto il resto attacco, polso chiuso: top,
  schiacciata se è alta, bloccata col gesto quasi fermo. **Il tasto destro cambia** attacco e difesa per quella pallina
  (alla prossima sceglie di nuovo da solo), e **si vede**: fuori dal colpo il polso gira la racchetta, faccia chiusa di
  20° in attacco, aperta di 35° in difesa, in 0,1 s (`POLSO_VISTO` nella pagina: solo da vedere; al clic si passa in un
  attimo al polso del colpo). In alto a sinistra c'è scritto «attacco (top)» o «difesa (taglio)».
- **L'aiuto** (scelta del proprietario: la mossa più un piccolo aiuto): al clic prova l'urto con la fisica e cerca
  insieme quanto girare il corpo (fino a 35°) e il polso (fino a 25°, per me e per il computer: scelta del proprietario, con 15 il colpo finiva spesso in rete) perché la pallina
  cada sul tavolo dell'altro, passando almeno 7 cm sopra la rete; il corpo si sposta (fino a 35 cm per prepararsi,
  fino a 60 cm al colpo perché girando il corpo la racchetta fa un arco; si abbassa fino a 25 cm piegando le gambe)
  perché al contatto la faccia tocchi la pallina, e in 0,1 s, morbido. Le prove in cui la racchetta non arriva alla
  pallina non contano. Un tiro che sale più di 1,2 m sopra il tavolo costa un po' (`C.CIMA`, `C.CIMA_PESO`): niente
  palloni al soffitto, ma la difesa alta sale quanto serve per cadere in mezzo. Nell'elenco dei colpi c'è scritto quanto
  ha girato corpo e polso, e «non basta» se nessuna prova manda la pallina sul tavolo.
- **Battuta:** la barra spaziatrice lancia la pallina dove la battuta a pendolo porta la paletta al contatto, sempre
  dietro la linea di fondo: parte a 0,95 m e sale di 18 cm; si colpisce col sinistro mentre scende fra 1,05 e 0,92 m.
  **La battuta va dove si guarda** (scelta del proprietario): conta il secondo rimbalzo, nella metà del computer, sul
  punto mirato. La battuta a pendolo ha un polso buono stretto (3-4°: più chiuso va in rete, più aperto vola lungo),
  quindi l'aiuto cerca insieme il giro del corpo (di lato), la forza della mossa (da 0,75 a 1,5 volte: quanto va
  lunga; mai così piano che la corsa partirebbe prima del clic) e per ognuno il polso che fa cadere il primo rimbalzo a
  1,1 m dalla rete, così rimbalza alta e passa la rete (`cercaBattuta` in `public/lobby3d/pingpong-mosse.js`). Provato in node
  su 60 battute (3 posti, 20 punti mirati): tutte buone, in media a 17 cm dal punto; più corta di circa 85-95 cm dalla
  rete non va (con il primo rimbalzo più vicino alla rete finisce in rete). Il computer batte senza mira, in mezzo.
  Da più di mezzo metro dietro la linea di fondo non si batte («Avvicinati al tavolo per battere»). Si
  batte **due volte a testa**, anche il computer. **Rete in battuta:** se poi la battuta è buona si ripete.
- **Presa al volo:** se la pallina stava per toccare la mia metà (o era sopra il tavolo) il punto va all'altro; se
  stava uscendo, a me.

## Il computer

- Ha le stesse mosse, la racchetta in mano e il braccio che ci arriva come in Blender; colpisce con l'urto vero, col
  mio stesso codice (`public/lobby3d/pingpong-mosse.js`), quindi il mio effetto pesa davvero sul suo colpo. La partita a due
  userà lo stesso codice.
- Dopo il mio colpo **reagisce** (circa 0,17 s), sceglie la mossa guardando la pallina, va dove la sua paletta la
  incontrerà, si prepara e «clicca» quando manca il tempo del colpo. Come me, lascia il finale della sua mossa appena
  la pallina torna.
- **Allenamento:** batte a pendolo, poi risponde sempre con la difesa alta: la prende più indietro (dove la pallina è
  già scesa a 85 cm) e la rimette in mezzo alla mia metà, a circa 70 cm dalla rete, almeno 25 cm sopra la rete (12 se
  la pallina arriva troppo forte). Non sbaglia mai il tempo.
- **Partita:** è forte e usa esattamente le mosse che ci sono, non a caso. Contro il taglio spinta se la pallina è
  bassa, top se sta alta; contro il top bloccata se è veloce (oltre 9 m/s), schiacciata se sta alta (di dritto), top se
  no; di rovescio se la pallina passa più di 20 cm alla sua sinistra. Al momento del colpo, se con la mossa scelta la
  pallina non andrebbe sul tavolo, prova le altre adatte e usa la prima che funziona. Gira il polso fino a 25° come me.
  Sbaglia ogni tanto (bravura 0,85): clic presto o tardi, effetto letto male, un grado sulla faccia.
- Le previsioni (dove colpire, mia e sua) si fanno una volta dopo ogni rimbalzo o colpo, col volo leggero.
- **Limite di adesso:** le palline corte che rimbalzano due volte sul tavolo non le prende nessuno dei due: servirebbe
  una mossa per piegarsi sopra il tavolo.

## Fisica (`public/pingpong-fisica.js`, uguale per server e telefono)

- Coordinate come nella Lobby 3D: x lungo il tavolo (rete a x 0), y in alto, z di traverso; passi da 1/2000 di secondo.
- Pallina vera: 40 mm, 2,7 g, guscio sottile. In aria: gravità, resistenza dell'aria, effetto Magnus (la pallina col
  top cade prima, col taglio vola più a lungo), l'effetto cala piano. **Magnus che si appiattisce** (seconda analisi di
  Fable): portanza S / (1 + 2 S), S = velocità della buccia / velocità della pallina.
- Urti: rimbalzo lungo la normale e attrito nel punto di contatto; la pallina slitta o «prende» (fino a rotolare, o
  oltre con molta presa). Tavolo: lasciata da 30,5 cm rimbalza tra 22 e 25 cm (regolamento). Rete: piano basso e
  morbido; **nastro morbido** in cima: la pallina che lo prende perde il 30% e non sale a più di 1,2 m/s.
- Racchetta: superellisse della paletta più 1 cm attorno (il raggio della pallina), mezzo spessore 6,8 mm. **Rimbalzo
  che cala con la velocità**, come una gomma vera: nera 0,80 a 3 m/s e 0,70 a 15 m/s, rossa 0,05 in meno. **Presa da
  gomma liscia:** nera presa 1,35 e attrito 1,5, rossa 1,15 e 1,2. Nell'urto conta anche il giro della paletta, non
  solo il centro. Conta solo se la pallina era già davanti alla paletta. **Sul bordo** (l'ultimo centimetro) la pallina
  esce debole e storta: mezzo rimbalzo, mezza presa, direzione piegata verso il bordo (scelta del proprietario).
- **Volo leggero** per le previsioni (dove colpire, l'aiuto, il lanciapalle): passi da 1/500 di secondo e niente
  racchette; il rimbalzo cade 0,4-1,2 cm più in là. L'urto vero resta a 1/2000.
- Lanciapalle: trova da solo l'alzo per far rimbalzare la pallina nel punto scelto, con aria ed effetto.
- Prove: `tests/pingpong-fisica.test.mjs` (fisica, nastro, bordo), `tests/pingpong-colpo.test.mjs` (previsioni,
  gesto) e `tests/pingpong-mosse.test.mjs` (le mosse: tempo, risposte, difesa alta, battuta).

## Allenamento (`anteprima/_prova-pingpong.html`, nell'anteprima `/_prova-pingpong.html`)

- Allenamento in prima persona come in «Come si gioca», in una sala giochi semplice; dall'altra parte il computer o
  il lanciapalle. Scia della pallina, elenco di rimbalzi e colpi (miei e del computer): velocità, top o taglio, tempo
  del clic (giusto, presto o tardi di quanti millesimi), forza, mossa, quanto ha girato l'aiuto, «sul bordo». Le mosse
  stanno in `public/lobby3d/pingpong-mosse.js` (col file `public/lobby3d/models/pingpong-mosse.json`), previsioni e
  gesto in `anteprima/_prova-pingpong-colpo.js`, personaggi con la racchetta in mano in `anteprima/_prova-pingpong-pose.js`.
- Con Esc solo tasti: ▶ Gioca, il modo (allenamento, partita, lanciapalle), scia, azzera i punti. Nel browser resta solo
  il modo scelto.
- Nella pagina c'è `window.pingpong` per le prove automatiche: `prendi()`, `battuta()`, `colpisci(forza)`,
  `tiro(da, a, v0, top)` (pallina verso il computer), `tiroBot(...)` (verso di me), `io`, `gara`, `bot`, `orologio`, `MO`
  (le mosse), `mia` e `sua` (le racchette in mano).
  Il blocco del mouse e i clic veri li prova il proprietario.

## Analisi di Fable (6 dicembre 2026)

- **Prima analisi** (il proprietario: «non ci siamo»): racchetta troppo in alto, faccia girata male, colpo che va di
  lato, forza acceso/spento. Dopo la prova del primo passo (andata male) il proprietario ha chiesto di ripartire da
  zero: colpo rifatto tutto insieme con i punti 1-12.
- **Seconda analisi** (la fisica): base giusta; guasti del nastro e dei tiri del computer, poco effetto, colpi a filo
  di rete, calcoli pesanti al clic. Messe in pratica tutte e dieci le proposte, con le scelte del proprietario: clic
  buono fino a 0,15 s prima, braccio del computer che arriva da solo, bordo debole e storto, polso che decide solo
  l'effetto. Unica differenza: in battuta il margine sulla rete è 3 cm (con 7 quasi nessuna battuta passava).
- Provato da Claude: prove in node e partite di un giocatore automatico contro il computer in Chrome senza finestra.
  **Da provare** dal proprietario.
- Il punto 12 sul WASD non serve più: niente WASD, il personaggio si muove da solo.

## Mosse del personaggio (scelte del proprietario, 6 dicembre 2026)

Il proprietario ha provato: «più giocabile, ma non mi piace come si vede». Scelte:

- **Niente slider** (tolti tutti) e **niente editor delle pose** nella pagina: con Esc restano solo i tasti (▶ Gioca,
  computer o lanciapalle, scia, azzera i punti). I movimenti li decide il personaggio; **le mosse nuove si fanno in
  Blender**.
- **Mosse da fare in Blender**, col personaggio di Binottoland e la racchetta in mano nel verso giusto: pronto, dritto
  top, rovescio top, spinta di dritto e di rovescio (taglio), battuta a pendolo, bloccata (dritto e rovescio), passi
  laterali.
- **Dove va la pallina:** la mossa decide faccia e movimento; un piccolo aiuto gira il polso di pochi gradi (e il corpo)
  per tenere la pallina sul tavolo (vedi «Come si gioca»).
- **Il computer è forte** e sceglie esattamente fra le mosse che ci sono, guardando la pallina, non a caso (vedi «Il
  computer»).

### Le mosse in Blender (`blender/pingpong-mosse.blend`, script `blender/pingpong_mosse.py`)

- Nel file: il personaggio (da `blender/personaggio.blend`), il tavolo e la racchetta (da `blender/pingpong.blend`).
  Braccia e testa sono figlie del busto (il busto gira in vita e le spalle lo seguono; nel gioco uguale).
  Polso nuovo `polso_L` sulla mano destra con la racchetta in mano come nel gioco (22 cm dal polso al centro della
  paletta, la punta che continua l'avambraccio). Attenzione: il personaggio guarda verso il suo +Y, quindi la sua
  destra è +X e il braccio destro vero è `braccio_L` (nel gioco `arms[1]`).
- Le mosse sono sulla linea del tempo una dopo l'altra, a 30 fotogrammi al secondo, ognuna con un marcatore col nome e
  uno «· contatto» sul fotogramma in cui la paletta tocca la pallina.
- Ogni chiave dice la posa del corpo e dove sta la racchetta (centro della paletta, dove punta, dove guarda la faccia
  nera); braccio, gomito e polso li calcola lo script, così la racchetta è sempre nel verso giusto. Per cambiare una
  mossa si cambiano i numeri nello script e lo si rilancia in Blender (rifà tutte le chiavi).
- Fatte (6 dicembre, tutte una dietro l'altra, richiesta del proprietario), fotogramma d'inizio e di contatto:
  - pronto (1);
  - **attacco:** dritto top (21, contatto 37: carica bassa fuori dal fianco destro col busto girato di 40°, contatto
    davanti a destra con la punta verso destra e la faccia chiusa, finale alto davanti alla fronte), rovescio top (63,
    77), schiacciata (102, 116), battuta a pendolo (143, 159: di fianco, la mano libera lancia, punta in giù);
  - **difesa:** spinta di dritto (184, 194), spinta di rovescio (217, 227), bloccata di dritto (250, 254), bloccata di
    rovescio (273, 277), difesa alta (296, 310: pallonetto di dritto, la mossa dell'allenamento);
  - **spostamenti:** passo a destra (337) e a sinistra (356), 40 cm.
- **Misure (scelta del proprietario):** tutto in proporzione vera. Personaggio 1,85 m, piano del tavolo a 76 cm,
  pallina 4 cm, racchetta 26 cm, stanza: già come nella realtà; fuori misura per lo stile a blocchi sono solo testa
  (50 cm) e mani (cubi di 22 cm). Niente racchetta ingrandita: la mano tiene il **fondo del manico** (22 cm dal polso
  al centro della paletta, prima 17), così la paletta esce di circa 10 cm dal pugno e si vede. Uguale nel gioco (presa
  del computer, braccio che arriva al manico, portata 78 cm dalla spalla al centro della paletta).
- **Esportazione:** lo script, dopo le chiavi, scrive `public/lobby3d/models/pingpong-mosse.json`: per ogni mossa e ogni
  fotogramma la rotazione di ogni pezzo (già nelle coordinate del gioco), dove sta il corpo e la racchetta. Nel gioco la
  racchetta in mano coincide con quella della fisica (provato: al massimo 4 mm).
- **Ritocchi fatti con la fisica** (6 dicembre, provando le risposte in node): faccia del dritto top meno chiusa (8°),
  rovescio top con la corsa più in avanti, bloccate con la faccia dritta e una piccola spinta, spinte con la corsa dritta
  in avanti, difesa alta con la faccia aperta di 50° e la racchetta che spinge piano in su, battuta che scende sul
  tavolo con la faccia appena chiusa. Ancora da guardare: il finale del rovescio top non arriva del tutto (3 cm).

### Modi di gioco (scelta del proprietario, 6 dicembre 2026)

- **Allenamento:** il computer difende con la difesa alta e rimette la pallina in mezzo alla mia metà, e non sbaglia il
  tempo (dettagli in «Il computer»).
- **Partita** (da solo contro il computer): il computer è forte e sceglie la mossa giusta (dettagli in «Il computer»).
- **Lanciapalle:** come prima, coi valori di partenza.
- Si sceglie con Esc, nel pannello «Modo».

### Come si muove un giocatore vero (ricerca, destrimano, impugnatura classica)

Fonti lette: schede tecniche di tabletennisteacher.com (posizione di pronto, dritto, rovescio, spinte, battute) e
leagueofspin.com (rovescio). Gli studi scientifici con gli angoli misurati (PMC, OpenSim) non si sono potuti aprire:
per gli angoli giusti si guarda il movimento nelle mosse fatte in Blender.

- **Pronto:** piedi larghi 1,5-2 volte le spalle, ginocchia piegate, peso sulle punte, busto in avanti, piede sinistro
  un po' avanti. Gomito a circa 90° staccato dal corpo; racchetta davanti al corpo sulla linea di mezzo del tavolo,
  col bordo in alto, polso dritto.
- **Dritto top:** il piede destro più indietro; le anche girano verso destra di 20-40° e poi tornano: il colpo parte
  dalle anche, braccio e gomito (più di 90°) si muovono insieme. Carica bassa a destra, contatto in cima al rimbalzo
  spazzolando in su (faccia più chiusa contro più top), peso dal piede dietro a quello davanti. Finale verso il centro
  del corpo, alto, l'indice verso dove va la pallina. Polso quasi fermo.
- **Rovescio top:** busto di fronte al tavolo, gomito a 90° vicino al corpo, la forza dall'avambraccio col gomito
  come perno. Carica davanti all'ombelico con la faccia chiusa (appena oltre il verticale), contatto davanti al corpo
  sulla linea di mezzo, finale all'altezza del mento un po' verso destra.
- **Spinta di dritto (taglio):** quasi senza girare il busto; la racchetta va un poco indietro e fuori, faccia aperta
  (circa 140°, più aperta contro più taglio), contatto di lato al corpo, spazzola avanti e sotto la pallina, finale
  corto verso dove va la pallina.
- **Spinta di rovescio (taglio):** di fronte al tavolo; la racchetta torna verso la pancia (il gomito si chiude), faccia
  aperta circa 140°, contatto davanti sulla linea di mezzo, avanti e sotto; il gomito si apre fino a circa 140° e la
  racchetta finisce all'altezza degli occhi.
- **Battuta a pendolo:** fianco sinistro vicino all'angolo sinistro del tavolo, piede destro circa 50 cm dietro e a
  destra; gomito vicino alle costole, presa morbida (pollice e indice). La racchetta parte alta, con la punta in giù
  (il manico alzato), scende come un pendolo e la spazzola: in giù e sotto per il taglio, di lato per il laterale.
- **Bloccata:** colpo corto contro i top forti: racchetta davanti, faccia chiusa, quasi ferma, la pallina rimbalza
  sulla gomma (dalle schede: «più chiusa contro più top»).
- Le schede non dicono dove punta la testa della racchetta in carica e al contatto: si decide guardandola in Blender.

## Prove automatiche (6 dicembre 2026)

- Le palline fuori del computer e le mie venivano da un guasto dell'aiuto: quando la prima prova (corpo -35°, polso
  -25°) finiva in rete, il suo costo diventava NaN e la ricerca restava ferma lì; così il colpo andava in rete o fuori.
  Sistemato in `aiutoPolso` (`public/lobby3d/pingpong-mosse.js`); la prova 4b di `tests/pingpong-mosse.test.mjs` lo controlla
  con quattro difese alte da lontano.
- Difesa alta del computer in node, colpo vero con la racchetta della mossa, su 222 palline diverse: prima 177 buone,
  ora 199; le altre sono quasi tutte palline corte col taglio che rimbalzano due volte (vedi «Limite di adesso») e
  tre top fortissimi di traverso.
- Secondo guasto, i miei «non l'hai presa» in partita: dopo il colpo il personaggio restava fermo fino alla fine della
  mossa (dopo una bloccata più di mezzo secondo) e il top veloce del computer arrivava prima; lo stesso per il computer
  contro la mia schiacciata. Ora appena la pallina torna il finale della mossa si lascia (nella pagina, dove finisce la
  mossa: `piano.tr` è la pallina del colpo).
- Partite di un giocatore finto in Chrome senza finestra (script fuori dal repo, fatti come `tests/pagine.test.mjs`:
  clic al momento giusto o presto, tardi, a caso; forza fissa o a caso; solo top, solo taglio o misti). Dopo le due
  correzioni, 2 minuti per
  modo: **allenamento** uno scambio solo di 43 colpi senza punti, col giocatore preciso e con quello impreciso;
  **partita** uno scambio solo di 72 colpi col giocatore preciso, 71 colpi e 3 punti con quello impreciso (nessun «non
  l'hai presa»). I punti persi dal giocatore impreciso sono clic troppo tardi; quelli del computer in allenamento sono
  palline corte che rimbalzano due volte.
- **Mira:** giocatore finto che a ogni pallina guarda un punto a caso della metà del computer, 2 minuti per modo:
  errore medio 19 cm fra punto mirato e rimbalzo (più della metà entro 10 cm); gli errori grandi sono top mirati corti
  e spinte mirate lunghe. Scambi sempre lunghi: allenamento 43 colpi e un punto, partita 60 colpi e 5 punti (4 del
  computer che non arriva sugli angoli).
- **Polso automatico** (con mira, tempo e forza a caso): allenamento 43 colpi senza punti, mira a 9 cm in media;
  partita 108 colpi in 2 minuti, un punto, mira a 24 cm in media. Con le battute mirate: allenamento 43 colpi senza
  punti, partita 105 colpi e un punto; le battute cadute a 2, 2 e 18 cm dal punto mirato.
- Il blocco del mouse, i clic veri e il gesto li prova il proprietario.

## Da decidere

- Colore della pallina (bianca o arancione).
