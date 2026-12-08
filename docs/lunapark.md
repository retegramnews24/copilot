# Lunapark (Lobby 3D)

Spazio all'aperto che si raggiunge dalla sala giochi, come la Zona Operativa: in fondo al passaggio la Lobby 3D si
spegne davvero ed entra il Lunapark. Si lavora a passi, prima in Blender (`blender/lunapark.blend`).

## Decisioni del proprietario (28 novembre 2026)

- **Porta:** sulla parete nord della sala giochi, **a destra della porta della Zona Operativa** (tra la Zona e i
  cabinati della fila nord), con la scritta **Lunapark**.
- **Entrata gratis** (niente gettone alla porta): la porta **si apre con un pulsante** accanto (29 novembre). Si va
  nel passaggio, la Lobby si spegne e si carica il Lunapark. **Si paga solo alle attrazioni** (gettoniera di ogni
  giostra e gioco a premio). La porta della Zona, a sinistra, invece si apre solo col gettone nella gettoniera.
- **Passaggio:** un **vialetto verso l'aperto** (siepi e lampioni, si sente già l'esterno), con lo stesso spegnimento
  della Lobby in fondo.
- **Grandezza:** **120 × 120 m**.
- **Ora:** **sera, luci accese** (cielo blu scuro al tramonto, lampadine colorate).
- **Stile:** **parco moderno** (acciaio, LED, plastica lucida).
- **Attrazioni** (per ora solo da vedere): **ruota panoramica**, **autoscontri**, **montagne russe**,
  **calcinculo** (catene volanti, i seggiolini).
- **Intorno:** **mare e lungomare** da un lato.

## Il Lunapark nel gioco (scelte del proprietario, 29 novembre)

- **Tutte e quattro le giostre usabili** (ruota, montagne russe, autoscontri, calcinculo), non solo da guardare.
- **Gli amici si vedono da subito** dentro il parco, come nella Lobby 3D.
- **Peso: vicino com'è, lontano semplice** (città, palazzi, alberi in fondo in versione semplice, che cambia mentre si
  cammina).
- Si entra come nella Zona: in fondo al vialetto della sala giochi la Lobby si spegne e si apre il gioco del Lunapark
  (`public/lunapark/`, come `public/zona/`); si esce dall'arco d'ingresso e si torna in fondo al vialetto.

Tappe (si prova ogni tappa prima della successiva):

1. **Parco da camminare**: esportazione alleggerita, entrata e uscita, camminare di sera con le giostre che girano da
   sole, luci, brezza, mare; gli amici che camminano (server del Lunapark).
2. **Ruota panoramica** usabile (gettone, cancelletti, cabina, giro di 5 minuti, cabine che penzolano).
3. **Calcinculo** (giro di 3 minuti, catene, gioco della coda).
4. **Montagne russe** (treno, energia, giro della morte).
5. **Autoscontri** (macchinine guidate, urti, punti, premio).
6. Chioschi e giochi a premio.

**Ruota nel gioco (tappa 2), scelte del proprietario (29 novembre):** in cabina la vista **si sceglie** (si parte dagli
occhi, un tasto passa alla vista da fuori); in cabina **ci si alza e si cammina** e la cabina dondola davvero, poi ci si
risiede; a fine giro, quando la cabina torna giù, **il gioco ti fa scendere** sulla pedana.

**Tappa 2 fatta** (non in un commit; provata nell'anteprima `lunapark/index.html?prova`, dove i gettoni sono gratis):
`public/lunapark/ruota.js`. Davanti alla gettoniera «Metti 1 gettone · Ruota panoramica» (E o il tasto; il gettone lo
paga l'app: `lunapark-pay` → `wallet-play` con `luna-ruota`, nuovo in `public/coin-games.js` con `luna-calcinculo`,
`luna-montagne`, `luna-autoscontri`), il gettone entra e i **cancelletti si aprono** (gli amici li vedono aprirsi
quando passi); si sale la scala sulla pedana e il tasto dice «Aspetta la cabina · arriva tra N s», poi «Sali in
cabina» quando una cabina è in basso (la ruota non si ferma). In cabina ti siedi sul primo posto libero (8: due panche
da 4 sui lati lunghi), **vista dagli occhi**, con «👁 Vista» (o V) quella da fuori; «Alzati» e cammini nella cabina,
«Siediti» torna al posto più vicino libero. La cabina **dondola**: pende dalla parte dove stanno le persone e chi si
sposta di lato le dà una spinta (pendolo smorzato, `rides.js`). La ruota gira con l'orologio (`Date.now`), così tutti
la vedono allo stesso punto. Dopo un giro, quando la tua cabina torna giù, sei sulla pedana; si esce dai cancelletti,
che da dentro si aprono da soli. Chi ha pagato e va via dalla fila senza salire perde il gettone. Gli amici in cabina
si vedono seduti o in piedi nella loro cabina (posa: `ride`, `cab`, `seat`, `cx`, `cz`; `worker.js`).

**Ritocchi dopo la prova (29 novembre, richieste del proprietario):** dall'alto «la vista è un po' spezzata»:
`public/lunapark/scenery.js` mette un **mare fino all'orizzonte** (al posto del piano `mare` che finiva a 600 m) che
riflette il cielo della sera e la scia del sole, con onde piccole in tante direzioni e la foschia che lo fonde col
cielo; **terra sotto tutto** dalla riva verso sud (niente vuoto oltre la città); **tre file di montagne** attorno al
lato di terra (a 0,5, 0,8 e 1,25 km, alte fino a 330 m, sempre più chiare nella foschia) con le lucine dei paesi; la
foschia ha il colore dell'orizzonte ed è più leggera. **Vetro delle cabine** quasi trasparente e su una faccia sola
(prima faceva un alone grigio dal lato del mare). **Sedili nuovi delle cabine** (scelta del proprietario: **gusci
lucidi**; colore scelto da noi: pelle **blu notte**): 8 gusci bianchi lucidi per cabina (4 per lato), con il cuscino
e lo schienale in pelle e la colonna cromata col piede tondo, al posto delle panche a blocco. Rifatti subito dopo
(«gli schienali sono al contrario, ammorbidisci, arrotonda»): il guscio è un profilo morbido (bordo davanti tondo,
seduta che scende appena verso dietro, curva ampia, schienale **inclinato indietro di 20°** con la curva per la schiena e
la cima che si arrotola all'indietro) che **avvolge ai lati**; cuscini più spessi e bombati con gli spigoli tondi (materiali
`guscio_bianco`, `panca_pelle`, `cromo`; il cuscino è alto come prima, così ci si siede uguale).

**Tappa 1 fatta** (non in un commit; provata nell'anteprima locale, da provare nell'app): `public/lunapark/`
(`index.html`, `main.js`, `rides.js`, `lunapark.css`). Modelli esportati dal .blend: `models/lunapark.glb` (tutto,
compresso Draco con texture WEBP, 5,2 MB) e `models/lunapark_lontano.glb` (72 pezzi pesanti alleggeriti al 22%, da
745.000 a 164.000 triangoli, 1 MB: oltre 45 m il gioco scambia la geometria), `percorso.json` (binario delle
montagne russe in coordinate three con la direzione «su»). Fuori dall'esportazione: banco e foto delle macchinine.
Cosa c'è: si arriva al portale del vialetto (0, 132) guardando il mare; cielo della sera col sole basso sopra il mare,
stelle; il personaggio ha le **regole della Lobby** (richiesta del proprietario): WASD, Maiusc per correre (1,75 volte),
Spazio per saltare (stesso salto: spinta, 65 cm, atterraggio con le ginocchia piegate), Ctrl per abbassarsi, V per la
vista dagli occhi, rotella da 1,8 a 9 m, passi e atterraggio con gli stessi suoni sintetici della Lobby (se i suoni
sono accesi); sul telefono levetta e i tasti Salta e Abbassati; gli amici ti vedono saltare e abbassarti (`jump` e
`crouch` nella posa, `worker.js`). Un clic sulla vista aggancia il mouse. Si cammina solo dentro il parco, sul piazzale e
sul vialetto, e non si attraversano chioschi, bancarelle, pedane e ingressi delle giostre; ruota che gira (un giro in 5
minuti, cabine dritte che dondolano un poco), calcinculo che parte, gira con l'ombrellone che ondeggia e si ferma (i
seggiolini volano verso fuori con l'angolo giusto del pendolo conico), treno delle montagne russe (dalla tappa 4 sta
fermo in stazione finché qualcuno non sale; dal 29 novembre sera gira sempre, vedi «Montagne russe»), paperelle che
girano, bersagli che scorrono,
schiuma del mare, LED di ruota, montagne, calcinculo, autoscontri, arco e festoni con i loro giochi di colore, brezza
su erba, cespugli, chiome e bandiere (mappa `vento`). Amici: la pagina manda la sua posizione all'app
(`lunapark-pose`, nella presenza come `station: 'lunapark'`, `worker.js`) e riceve chi c'è (`lunapark-peers`): gli
amici nel parco si vedono col nome sopra. **Il personaggio è lo stesso della Lobby 3D** (scelta del proprietario:
`public/personaggio/personaggio.js`, `personaggio.glb`, con i colori scelti in Impostazioni), per te e per gli amici. Si esce con «Esci», con Esc (a piedi, a mouse libero) o tornando nel portale
del vialetto: la Lobby si riaccende in fondo al vialetto della sala giochi (`app.js`: `enterLunapark`,
`leaveLunapark`; `lobby3d.js`: `fromLunapark`). Da sistemare più avanti: la telecamera passa attraverso pali e palme.

**Esc e «Scendi» sulle giostre e nei giochi** (scelte del proprietario, 2 dicembre 2026; `main.js`: `scendi()`, e
`scendi()` in ogni giostra). Su una giostra o in un gioco Esc fa scendere, **con un solo Esc** anche col mouse
agganciato (lo sgancio fatto dal browser con la finestra attiva conta come Esc; un clic sulla vista riaggancia). Sul
telefono c'è il tasto **«⏏ Scendi»** sopra il tasto della vista (al pugno forte «⏏ Lascia i tiri»); al fucile, alla
canna e agli anelli resta il loro tasto «Lascia…» / «Vai via», ed Esc fa lo stesso. A piedi Esc resta com'era: a
mouse libero torna nella Lobby.
- **Autoscontri:** si scende dalla macchinina e si resta **a piedi sulla pista**, accanto a lei; si cammina su tutta la
  pedana e si esce dai cancelletti. La macchinina **resta tua fino alla fine del giro**: ferma dove l'hai lasciata,
  gli altri la spingono negli urti (diventa una «libera» tenuta: `res` nella posa, `worker.js`), nessun altro ci può
  salire, tu ci risali con E («Risali sulla macchinina»). I tuoi punti restano in classifica e a fine giro arriva la
  classifica anche a piedi; la macchinina torna al suo posto. Le macchinine non si attraversano: chi ci finisce contro
  viene spinto via.
- **Ruota, calcinculo, montagne russe:** prima della partenza ti alzi sul posto e il gettone vale ancora (ti puoi
  risedere; la ruota gira sempre, quindi lì si scende sempre sulla pedana all'uscita). Con la giostra in moto ti
  ritrovi all'uscita (ruota: sulla pedana; calcinculo e montagne russe: fuori dai cancelletti) e la giostra finisce il
  giro per gli altri (il calcinculo continua anche se eri l'unico: il tuo giro resta nella posa come `dep`).
- **Pugno forte:** Esc lascia i tiri che restano; il pallone torna su e la macchina è libera.
**Tutti i movimenti della Lobby** (richiesta del proprietario, 29 novembre): anche **colpo** (clic sinistro col mouse
agganciato, o clic senza trascinare; 👊 sul telefono) e **parata** (tasto destro tenuto; 🛡️ sul telefono), con
stelline, «pof» e «tac» come nella Lobby, e la **testa che guarda dove guardi**; gli amici li vedono (`look`, `guard`,
`punch`, `hit` nella posa, `worker.js`). **Da fuori si guarda anche in alto**: la telecamera scende dietro il
personaggio fino a 25 cm da terra e guarda il cielo (prima restava sopra l'orizzonte). Tolta la riga dei comandi in
fondo allo schermo (scelta del proprietario).

## Luci (richiesta del proprietario, 29 novembre: «studiamo tutte le luci e accendiamo, caliamo il sole un po' di più»)

- **Sole** (`main.js`): 2° sopra il mare (prima 6°), più rosso e più debole (1,1); cielo, luce dall'alto 0,72,
  ambiente 0,2; una luce calda leggera segue chi cammina.
- **Lampade accese davvero** (`public/lunapark/luci.js`): si trovano nel modello dalle teste luminose (`lucina`) di
  lampioni dei viali, della città, del lungomare e del vialetto, e dalle lucine di chioschi e giochi. Per ognuna: una
  pozza di luce calda sul pavimento (tutte in un solo InstancedMesh, leggero sul telefono) e un alone attorno alla
  testa; sulle **6 lampade più vicine** una luce vera che illumina persone, giostre e muri, che si sposta piano mentre
  cammini.
- **Giochi di luce sulle giostre** (`rides.js`, richiesta del proprietario): ruota, seggiolini, montagne russe e
  autoscontri passano ogni 16 s da un programma all'altro sfumando in 1,5 s (arcobaleno che scorre, comete, lampeggio
  a tempo in due colori, scintillio bianco e oro, onda di luce, gruppi che si scambiano i colori), con l'orologio
  comune (tutti vedono lo stesso), ogni giostra da un programma diverso. Ogni LED di queste giostre ha anche un alone
  colorato che gira con la giostra (si vede da lontano). Le altre lucine (ingresso, festoni, chioschi) come prima.
- **Regola**: emettono luce solo sole e luci vere (lampade, LED, fari, insegne, display, vetrine, finestre accese).

## Suoni (richiesta del proprietario, 29 novembre: «suoni liberi per vento, ambiente, gabbiani, mare, giostre»)

Solo file **CC0** (il repo è pubblico): `public/lunapark/suoni/`, da dove vengono in `suoni/LEGGIMI.txt` (OpenGameArt).
Codice in `public/lunapark/suoni.js`, chiamato da `main.js` a ogni fotogramma con la telecamera come ascoltatore; parte
dopo il primo tocco o tasto e rispetta l'impostazione «Suoni» del gioco (`sound-pref.js`). Circa 1 MB in tutto.
Regola del proprietario: **ogni suono sta alla sua sorgente** e cala con la distanza in modo naturale (sorgenti Web
Audio con il modello «inverse»); musica bassa, ambientali un po' più forti.
- **Mare** (`onde.mp3`, in loop): una sorgente sulla riva (z −91) nel punto davanti a te, che ti segue lungo la costa;
  pieno entro 30 m dall'acqua (spiaggia e lungomare), poi cala in fretta (modello «exponential», un quarto a 60 m).
  Guadagno 0,2 (prima 0,85: «lo sento dentro le orecchie»).
- **Vento**: tolto (richiesta del proprietario, 29 novembre: «il vento è fortissimo, rimuovilo del tutto se non riesci
  a regolarlo»). Era un file in loop che suonava dappertutto, senza una sorgente: col mixer nuovo restava troppo forte.
- **Gabbiani** (`gabbiano_1..4.wav`, mono 22 kHz): uno ogni 6-18 s sopra il mare e la spiaggia.
- **Musica**: la prima canzoncina («Carnival Rides») era troppo ripetitiva ed è stata tolta. Ora tre pezzi diversi
  «più da parco giochi» (richiesta del proprietario): `musica_circo.mp3` («Taking you to the Circus», 2 minuti di jazz
  da circo), `musica_valzer.mp3` («Apparitions Ball», valzer al clavicembalo), `musica_bossa.mp3` («Bossa Town»),
  ricompressi in mono a 64 kbps (2 MB in tutto). Suonano **a rotazione con 20-45 s di silenzio** tra un pezzo e
  l'altro, **bassi** (guadagno 0,22), dagli altoparlanti del calcinculo e degli autoscontri, ognuno col suo ordine;
  calano con la distanza. Si caricano dopo mare e vento.
- **Passi e atterraggio**: sintetici come nella Lobby (in `main.js`).
- **Montagne russe** (richiesta del proprietario, 29 novembre; sintetici in `montagne.js`, ognuno dal suo vagone):
  rombo delle ruote che sale di tono e volume con la velocità ed è più forte nelle curve strette; «clac» dei denti
  della catena ogni 25 cm sulle due salite, col ronzio del motore in cima alla prima; soffio delle pinze magnetiche
  quando frenano; sbuffo dei freni ad aria alla fermata in stazione; colpo delle barre quando si chiudono e si aprono.
  Volumi bassi, da sentire e regolare. Aggiunti dopo (richiesta del proprietario): il campanello di stazione alla
  partenza, il sibilo delle ruote motrici della stazione (in partenza e in arrivo), il colpo sordo delle ruote sopra
  ogni pilone (uno ogni 6 m, più forte quanto più va veloce). Il vento in faccia per chi è seduto è stato tolto
  (richiesta del proprietario, 29 novembre: niente vento nel parco).
- **Ruota panoramica** (richiesta del proprietario, sintetici in `ruota.js`, ognuno alla sua sorgente): dalle ruote
  motrici in fondo al cerchio vicino alla pedana il ronzio basso del motore elettrico, il sibilo degli ingranaggi e il
  rombo delle gomme sul cerchio; un cigolio dei perni dalla cabina che dondola (più spesso quanto più dondola); il
  «tunc» delle guide quando ogni cabina passa in basso davanti alla pedana; lo scatto dei cancelletti.
- **Calcinculo** (richiesta del proprietario, sintetici in `calcinculo.js`): il motore nella colonna che sale di tono
  con la velocità; il fruscio dell'aria dal seggiolino che ti passa più vicino (col quadrato della velocità); i
  tintinnii delle catene, più fitti quando gira; il campanello dell'operatore alla partenza e lo sbuffo dei freni ad
  aria quando comincia a rallentare; un colpo sordo per lo slancio e per la spinta.
- **Brusio della gente**: tolto (richiesta del proprietario, 29 novembre: era rumore filtrato in otto posti del parco
  e si sentiva come vento). Il fruscio dell'aria del calcinculo resta (scelta del proprietario).

**Mixer del parco** (richiesta del proprietario: «ogni suono parte dalla sua sorgente e si abbassa allontanandosi, mixa
bene, prendi un audio vero per i riferimenti»; `main.js`, `makeBus`): tutti i suoni passano da un bus unico (volume
generale, compressore leggero che lega il mix, limitatore a −4 dB contro i picchi). Ogni sorgente cala come nella realtà
(−6 dB ogni volta che la distanza raddoppia; il mare resta più ripido, scelta di prima). Riferimento: una registrazione
vera di un luna park (Clipaudio ETC dell'Università della South Florida, «Amusement Park Crowd Ambient Sounds (Full)»,
Vienna 2010; usata solo per misurare, non è nel gioco né nel repo): folla a −20 dB di media, da −27 a −17. Misurato nel
parco dopo il mixer: arrivo −25,5, riva −23, autoscontri −20, lungomare −19, montagne russe −18, piazza −17, fila del
calcinculo −16,5 (prima stava tutto tra −43 e −40, quasi uguale ovunque); picchi sotto −4 dB. Queste misure
comprendevano il brusio della gente, poi tolto: ora dove non c'è una giostra vicina il parco è più quieto.

### Piano per sistemare i suoni (30 novembre 2026, da fare)

Richiesta del proprietario: «sistemare definitivamente i suoni nel lunapark». Cosa non gli va: i suoni **devono arrivare
dall'esatta sorgente e sentirsi sempre meno allontanandosi, come nella realtà**; i volumi sono sbagliati tra loro; ci
sono troppe musiche insieme; c'è un fruscio di fondo.

**Scelte del proprietario (non riproporre):**

- Giostre: **registrazioni vere CC0 dove si trovano**; sintetici solo i suoni piccoli o quelli che non si trovano.
- Musica: **una sola per tutto il parco**, lo stesso pezzo in sincrono da tutti gli altoparlanti; le musichette delle
  bancarelle diventano un richiamo breve, solo da vicino.
- **Niente gente di fondo**: il parco senza una giostra vicina resta con mare e gabbiani.

**Cause trovate leggendo il codice** (non misurate né ascoltate: le conferma la tappa 0):

- Il mixer (`main.js`, `makeBus`) alza tutto di 11 dB e poi passa da un compressore: abbassa i forti e rialza i
  deboli, quindi vicino e lontano si assomigliano. È la causa principale del «non calano come nella realtà» e del
  fruscio che sale e scende.
- Ogni file ha la sua funzione per la distanza (8 copie) con numeri diversi: 2, 2,5, 3, 4, 6 e 14 metri; mare e
  gabbiani usano un'altra legge.
- La musica esce da due punti scritti a mano (`suoni.js`, `SPEAKERS`): nel modello non c'è nessun altoparlante. La
  direzione è solo destra-sinistra (`equalpower`): niente sopra, sotto o dietro.
- I volumi sono circa 100 numeri sparsi in 12 file, senza una tabella.
- Musiche: due altoparlanti con le canzoni in ordine diverso più quattro musichette delle bancarelle sempre accese
  (`bancarelle.js`, `MOTIVI`).
- Tanti suoni continui di rumore filtrato (acqua, gomme della ruota, rombo del treno, aria del calcinculo) e i ronzii
  non si spengono mai, nemmeno da lontano, e si sommano in tutto il parco.
- L'audio si sblocca solo con `pointerdown` e `keydown`: da controllare su iPhone.

**Tappe** (una sessione per tappa; ognuna finisce con l'ascolto e l'ok del proprietario):

| # | Cosa si fa | Sforzo |
|---|---|---|
| 0 | **Fotografia**, senza toccare il gioco: uno strumento che registra l'uscita del parco in punti fissi (arrivo, piazza, ogni giostra a 2, 5, 10, 20 e 40 m), con e senza mixer; elenco di tutti i suoni (dove stanno, quanto sono forti, se sono sempre accesi) | piccolo |
| 1 | **Un motore solo e una tabella sola**: ogni suono dichiarato in un posto, con l'oggetto del modello da cui esce (posizione letta dal modello, che segue vagoni, cabine e macchinine), il volume a 1 metro, la distanza massima e il gruppo. Una legge uguale per tutti: 6 dB in meno a ogni raddoppio della distanza, acuti che si perdono da lontano, spento oltre la distanza a cui non si sente. Via il compressore: resta solo una protezione sui picchi. I suoni di oggi si spostano così come sono | medio |
| 2 | **Volumi tarati** sull'ordine della realtà (montagne russe, autoscontri, motori, musica, bancarelle, ronzii). Pagina di ascolto solo locale (`public/_prova-*`, fuori da git): un tasto per suono e un cursore della distanza; i numeri approvati restano nella tabella | medio |
| 3 | **Musica unica**: una scaletta sola in sincrono da tutti gli altoparlanti, con l'ora del server (`orologio.js`) così è uguale per gli amici; altoparlanti veri nel modello (Blender, da approvare); richiamo breve delle bancarelle | medio |
| 4 | **Registrazioni vere CC0, una giostra alla volta**: montagne russe, autoscontri, calcinculo, ruota, poi bancarelle. Per ognuna 2 o 3 candidate da scegliere nella pagina di ascolto; tono e volume restano legati alla fisica | grande, a pezzi |
| 5 | **Telefono e amici**: sblocco dell'audio al primo tocco anche su iPhone, pausa con l'app nascosta, un tetto ai suoni accesi insieme (i più vicini), suoni degli amici dalla loro posizione | piccolo |
| 6 | **Chiusura**: prova automatica (ogni suono ha una sorgente che esiste nel modello, un volume e una distanza; la legge della distanza dà i numeri giusti), questa sezione riscritta, controlli a mano nuovi; poi staging, ascolto in due, `main` | piccolo |

Le tappe 0, 1 e 2 bastano per sorgente e calo, volumi e fruscio; la 3 per le musiche; la 4 si può fare una giostra per
volta.

**Da chiedere al proprietario quando arriva la tappa:** come sono fatti gli altoparlanti e se il richiamo delle
bancarelle resta o sparisce (tappa 3); quanti MB in più per le registrazioni (tappa 4, oggi i suoni pesano circa
2,5 MB); se serve un cursore del volume dentro il parco (tappa 5).

### Tappa 0: la fotografia (30 novembre 2026, fatta)

**Strumento** (solo locale, fuori da git): `public/_prova-misura-suoni.js`. Si carica nell'anteprima del parco aperto
da solo (`/lunapark/index.html`) **prima del primo clic**, dalla console: `await import('/_prova-misura-suoni.js')`;
poi un clic sulla vista accende l'audio. Le casse restano mute (si misura senza sentire); serve la preferenza dei suoni
accesa durante la misura (`binottoland-sound`), da rimettere com'era dopo. Comandi: `fotografia()` (suoni accesi
adesso: file del parco, posizione, legge della distanza, volume, livello stimato dove sei), `livello(s)` (media su s
secondi prima e dopo il mixer), `giro(punti)` (sposta il personaggio e misura punto per punto). Con la pagina
nascosta i tempi rallentano: lanciare `giro` in sottofondo e leggere il risultato dopo.

**Misure** (giostre ferme, tranne la ruota che gira sempre; dB del mix, media di 3 s; «prima» = ingresso del mixer,
«dopo» = uscita):

| Punto | 2 m | 5 m | 10 m | 20 m | 40 m |
|---|---|---|---|---|---|
| Ruota (dopo) | −20,6 | −18,7 | −24,2 | −25,7 | −25,4 |
| Calcinculo (dopo) | −25,4 | −28,1 | −23,9 | −25,0 | −29,0 |
| Autoscontri (dopo) | −15,4 | −17,3 | −20,4 | −26,9 | −30,3 |
| Montagne russe (dopo) | −33,3 | −32,9 | −24,4 | −24,6 | −26,1 |
| Bancarella (dopo) | −24,8 | −25,6 | −26,5 | −28,4 | −25,7 |

Arrivo −32,5, piazza −27,0. «Prima» è sempre circa 18,7 dB sotto «dopo».

**Cosa dicono:**

- **Il compressore non comprime**: mentre si cammina la sua riduzione è 0 dB. «Dopo» = «prima» + 10,9 dB (il bus ×3,5)
  + circa 7,8 dB (il guadagno automatico che il compressore del browser aggiunge da solo). Vicino e lontano restano
  distanti quanto prima del mixer. **La causa principale del «non cala» non è il compressore** (il piano lo
  supponeva): resta da togliere, ma il guadagno che aggiunge va rimesso nel bus.
- **Il calo non si sente perché sotto c'è sempre un fondo forte**: da 10 m in poi quasi ogni punto sta tra −24 e
  −30 dB. Misurando gruppo per gruppo (`moduli()`, il segnale vero di ogni modulo che entra nel mixer) il fondo è
  quasi tutto **la musica** dei due altoparlanti (−13 dB all'altoparlante, e suonano pezzi diversi): è il gruppo più
  forte all'arrivo, in piazza, al calcinculo, agli autoscontri e anche davanti alle bancarelle. Il **mare** conta solo
  vicino alla riva (alla ruota). Le **bancarelle** sono basse e calano bene (−50 dB a 2 m, −59 a 20 m prima del
  mixer). Attenzione: la prima stima di `fotografia()` dava i richiami delle bancarelle come i più forti, ma era
  sbagliata (le note programmate in anticipo hanno ancora il volume pieno prima di partire); vale la misura di
  `moduli()`.
- **Gli autoscontri calano bene** (−15 → −30 dB da 2 a 40 m): lì il suono forte è la musica dell'altoparlante vicino.
- **Fruscio**: sempre accesi e udibili il rumore della ruota (file in loop, passa basso 140 Hz, −21 dB) e l'acqua
  della vasca delle paperelle (passa banda 1800 Hz, −26 dB), più il mare. Le montagne russe girano anche da sole
  (vagoni che si muovono) e si sentono dall'arrivo e dalla piazza.
- **Giostre ferme**: calcinculo, montagne russe e autoscontri tengono accesi oscillatori e rumori a volume 0 (16
  sorgenti mute sempre accese): non si sentono, ma consumano.
- **Tanti suoni creati**: in circa 5 minuti le bancarelle hanno creato 2.810 note e le montagne russe (ferme) 1.475
  suoni brevi. Da guardare nella tappa 1 (tetto ai suoni accesi, tappa 5).
- Limiti della misura: le giostre ferme non dicono quanto sono forti in corsa (si misurano nella tappa 2 con la
  pagina di ascolto); nessuna prova su telefono.

**Cosa cambia nel piano:** la tappa 1 resta giusta (una legge sola, sorgenti vere), ma il primo guadagno viene da
**abbassare il fondo**, cioè la musica.

**Fondo abbassato (30 novembre 2026, scelta del proprietario: «prima il fondo»):** la musica degli altoparlanti è scesa
di 9 dB (`MUSIC_GAIN` da 0,22 a 0,08 in `suoni.js`); mare e bancarelle restano come prima. Misura dopo (prima del mixer,
gruppo più forte):

| Punto | Prima | Dopo | Il più forte dopo |
|---|---|---|---|
| Arrivo | −50,8 | −53,5 | montagne russe |
| Piazza | −45,9 | −47,7 | montagne russe |
| Ruota 10 m | −41,8 | −43,2 | ruota |
| Calcinculo 10 m | −39,2 | −46,0 | musica (altoparlante del calcinculo) |
| Bancarella 2 m | −47,1 | −52,5 | la bancarella |
| Bancarella 20 m | −52,1 | −54,9 | la bancarella |
| Montagne 10 m | −48,1 | −45,4 | montagne russe |

Ora in ogni posto si sente prima il suono di quel posto; la musica è il più forte solo vicino ai suoi altoparlanti.
I numeri cambiano un po' da una misura all'altra (la musica ha pause e le montagne russe girano). **Da ascoltare dal
proprietario** nell'app di prova; se la musica è troppo bassa o ancora troppo alta si cambia solo `MUSIC_GAIN`.

### Tappa 1: un motore solo e una tabella sola (30 novembre 2026, fatta, da ascoltare)

- **Motore** `public/lunapark/sorgenti.js`: ogni suono del parco esce da `sorgente(a, id, posizione)`; nessun file crea
  più panner per conto suo (lo controlla la prova `tests/lunapark-sorgenti.test.mjs`).
- **Tabella** `SUONI` nello stesso file: per ogni suono il gruppo (giostre, bancarelle, giochi, chioschi, musica,
  ambiente), il **raggio** (fin dove il suono non cresce più: una giostra grande non è un punto), la distanza massima e
  l'oggetto del modello da cui esce. I raggi sono quelli che ogni file usava prima: vicino si sente come prima.
- **Una legge per tutti**: −6 dB a ogni raddoppio della distanza oltre il raggio; **l'aria** chiude gli acuti oltre i
  10 m (circa 6,6 kHz a 40 m, 3,2 kHz a 100 m); **spenta** oltre la distanza massima (32 volte il raggio, 30 dB sotto;
  campanello degli autoscontri, rete, musica, mare e gabbiani ne hanno una loro). Eccezioni scritte in tabella: il mare
  (riva lunga: −12 dB a ogni raddoppio oltre 30 m) e i gabbiani, come prima; da rivedere nella tappa 2.
- **Mixer**: tolto il compressore, resta il limitatore sui picchi. Il bus passa da 3,5 a 6,8 perché il volume generale
  resti quello di prima (misurato: uscita di nuovo 18,8 dB sopra l'ingresso, come prima).
- **Le posizioni** delle sorgenti che si muovono (vagoni, macchinine, seggiolino del calcinculo, bersagli del tiro)
  le aggiornano ancora i loro file, come prima; il motore le legge a ogni fotogramma per l'aria e la distanza massima.
- **Misura dopo** (prima del mixer): arrivo −51,3, piazza −47,2, ruota 10 m −44,3, calcinculo 10 m −45,4, autoscontri
  2 m −41,3, bancarella 2 m −52,4 e 20 m −57,5: come prima, con le variazioni dovute a musica e montagne russe.
  Nessun errore nella console.
- Lo strumento di misura ora attribuisce ogni sorgente al file che la chiede (non al motore) e trova da solo l'uscita
  del mixer.
- **Da ascoltare dal proprietario**: la differenza che si sente è l'aria (da lontano meno acuti) e lo spegnimento dei
  suoni molto lontani; il resto deve suonare come prima. Prossima: tappa 2 (volumi tarati con la pagina di ascolto).

### Tappa 2: volumi tarati (30 novembre 2026, fatta: da riascoltare nell'app di prova)

**Volumi del proprietario** (tarati ascoltando alla fontana, partendo da tutto spento): scritti nella tabella `SUONI`
(dB rispetto a com'è fatto ogni suono nel suo file): giostre da −17 (aria del calcinculo) a −32 dB (catena delle
montagne russe), bancarelle, giochi e musica degli altoparlanti −40/−44, chioschi e gabbiani −34, mare −44. Così tutto
usciva 35-40 dB più basso di prima; **scelta del proprietario: «alza tutto insieme»**: i rapporti restano i suoi e il
volume generale (bus in `main.js`) sale di 30 dB (da 6,8 a 215). Misura dopo (uscita del mixer): ruota a 10 m −22,7
(prima −24), fontana −31, autoscontri a 2 m −33,8, bancarella a 2 m −34,2. Nella pagina di ascolto il cursore va da 0
(spento) a 100 (+12 dB), 50 = com'è nella tabella del file.

Dopo un giro di ascolto (fontana, bancarella, autoscontri, calcinculo, ruota, riva, montagne russe), **richieste del
proprietario**: «abbassa tutto del 50%» (volume generale a metà, −6 dB: bus da 215 a 107,5) e «rimuovi suono motore
ruota» (tolti ronzio, sibilo degli ingranaggi e rombo delle gomme della ruota panoramica, e la voce `ruota-motore`
dalla tabella; restano cigolii, cabine e cancelletti). Ruota a 10 m ora −32,5 dB. Poi «troppo vento»: davanti alla
ruota il suono continuo più forte era il **mare** (fruscio della riva, misurato accendendo un suono alla volta);
abbassato di altri 10 dB (−53,9 in tabella).

### Si riparte da zero (30 novembre 2026, decisione del proprietario)

«Dobbiamo trovare una quadra per i suoni, così non va bene: passi, salto e tutto devono essere equilibrati con la
Lobby, i suoni logorroici devono essere tolti, ripartiamo da zero.» Scelte del proprietario (a domande):

- **Tolti i suoni sempre accesi:** ronzio delle luci delle bancarelle e della rete degli autoscontri (con lo
  scoppiettio a caso), acqua e pompa della vasca delle paperelle, motorino e tic-tic dei bersagli del tiro, mare.
- **Tolti i suoni che si ripetono da soli:** musichette delle bancarelle, musica degli altoparlanti, gabbiani, cigolii
  delle cabine della ruota (e prima il motore della ruota). I file di mare, gabbiani e musica restano in `suoni/`.
- **Montagne russe:** il treno gira anche vuoto ma suona solo con qualcuno sopra (te o un amico).
- **Riferimento: la Lobby.** Volume generale 1, niente compressore né limitatore: passi, salto e colpi suonano come
  nella Lobby 3D (stessa funzione, dritti alle casse). Tolti tutti i volumi della tabella: ogni suono è com'è fatto nel
  suo file, da tarare di nuovo rispetto ai passi.
- `suoni.js` ora mette solo l'ascoltatore al suo posto; `bancarelle.js` tiene solo la campana del premio.
- Restano (tutti legati a quello che succede): giostre in corsa (motore e aria del calcinculo, treno e catena delle
  montagne russe, macchinine, urti e campanello degli autoscontri), colpi dei giochi, campana del premio, chioschi,
  cabine e cancelletti della ruota, passi e salto. Senza nessuno sulle giostre il parco è zitto.
- Pannello di ascolto: cursore 0 = spento, 50 = com'è nel file, 100 = +24 dB.
- **Prossimo passo:** tarare con il proprietario, un suono alla volta rispetto ai passi, salendo sulle giostre.

**Tarati dal proprietario (1 dicembre 2026)** con il pannello di ascolto («▶ suona / ■ ferma»: ogni suono parte dal
suo posto nel parco e si ripete ogni 3 s mentre lui cammina; `avviaProva`/`fermaProva` in `sorgenti.js`, ogni file
registra le sue prove con `registraProva`): volumi nella tabella `SUONI` (dB rispetto al file, passi come la Lobby):
ruota −30,1; calcinculo motore −15,5, aria −17,7, catena +6,3, colpi 0; montagne vagone −37,5, catena −10,5;
autoscontri urto −13,4, scintille −12,4, crepitio −10,5, campanello −17,7, motore −6,9; campana del premio −7,8; tiro
−6,1; pesca −7,8; anelli −4,4; pugno −2,9; chiosco −18,9.

**Musica: la radio del bancone** (scelte del proprietario, 1 e 3 dicembre 2026): nel Lunapark suona la stessa radio
della Lobby 3D (la stazione scelta al bancone), diretta, senza distanza. Dal 3 dicembre è **uguale in Lobby e nel
parco, con un volume solo** (`docs/radio.md`): il cursore 📻 in basso a destra nel parco (`index.html` `#radio-vol`,
messaggio `lunapark-radio-volume` con `cursore` da 0 a 100, a passi dell'1% dall'8 dicembre 2026) muove lo stesso
volume del cursore della Lobby (`club-radio-volume`, all'inizio 0,5, o quello che si era scelto nel parco). La fa suonare l'app (`app.js` `clubAudio`, `radio.js`). Provata dal
proprietario nell'app di prova il 3 dicembre: funziona.

- **Volume per suono** nella tabella `SUONI` (`volume`, in dB, 0 se non c'è): alza o abbassa quel suono rispetto a
  com'è fatto nel suo file. Il motore lo applica a ogni fotogramma (suoni sempre accesi) o alla nascita (suoni brevi).
  `elencoSorgenti()` dice dove sono adesso le sorgenti vive (serve alla pagina di ascolto).
- **Pagina di ascolto** (solo locale, fuori da git): `public/_prova-ascolto-suoni.js`. Nell'anteprima apri
  `/lunapark/index.html`, fai un clic sulla vista (accende l'audio), poi dalla console
  `await import('/_prova-ascolto-suoni.js')`. A destra compare il pannello: per ogni suono un cursore del volume
  (da −30 a +12 dB, si sente subito) e «vai», che ti mette alla distanza scelta (cursore in alto, 2-80 m) da quella
  sorgente, girato verso di lei. «Copia i numeri» dà i volumi cambiati; quelli approvati vanno nella tabella.
  Accende la preferenza dei suoni (`binottoland-sound`). Non caricarlo insieme allo strumento di misura, che tiene le
  casse mute.
- I suoni brevi (colpi, campane, urti) si sentono solo quando succedono: per sentirli bisogna giocare o salire sulla
  giostra.

## Fisica (regola del proprietario per il codice: «tutto il Lunapark deve avere la fisica accurata»)

- **Catene del calcinculo**: fisica esatta. Ogni seggiolino è un pendolo appeso al gancio: quando l'ombrellone gira e
  si inclina, la forza centrifuga e la gravità decidono l'angolo; partenze, frenate e onde lo fanno oscillare, e le
  oscillazioni si smorzano piano. Le catene restano dritte e tese tra gancio e seggiolino. Le spinte tra seggiolini
  (il gioco della coda) passano come colpi veri.
- **Cabine della ruota**: oscillano attorno al loro asse quando dentro ci si muove o quando la ruota parte e si ferma.
- **Montagne russe**: velocità dalla conservazione dell'energia (salite e discese, attrito e aria), catena solo sulla
  salita, freni in stazione; forze sul corpo coerenti nel giro della morte e nelle curve.
- **Autoscontri**: urti con la quantità di moto e il rimbalzo della gomma, attrito della pista, macchinine che girano
  su sé stesse se colpite di lato.
- Tutti vedono la stessa cosa: il movimento lo decide il server (o un solo telefono) e gli altri lo ricevono.
- **Orologio comune** (analisi Fable, area 12, M10): partenze, giri della ruota e del treno, macchinine libere, tiro,
  pugno e chioschi usano l'ora del server (`orologio.js`, arriva con le presenze), non quella del telefono. Il server
  accetta nella posa ore da 10 minuti fa a tra un minuto e solo i posti veri di ogni giostra.
- **Premi tra persone** (M11): la coda del calcinculo e la vittoria agli autoscontri le decide il server, al primo che
  le chiede per quel giro, solo se è sulla giostra con almeno un'altra persona. Due sullo stesso seggiolino o sulla
  stessa macchinina: resta chi ha l'id più basso, l'altro sceglie un altro posto.
- **Il corpo su ogni giostra** (richiesta del proprietario, 29 novembre: «la fisica vale per tutte le attrazioni»):
  `public/lunapark/corpo.js`. La vista dagli occhi segue davvero il mezzo (cabina della ruota che dondola,
  seggiolino del calcinculo che si inclina e oscilla) e la testa è una massa sul collo che sente la forza vera del
  sedile (dall'accelerazione degli occhi meno la gravità): va verso fuori in curva, avanti in frenata, si piega quando
  la cabina dondola; il personaggio visto da fuori si piega con lei. Usato da ruota e calcinculo; le montagne russe
  hanno lo stesso modello con le forze del binario; **gli autoscontri dovranno usarlo** (urti, sbandate).

## Primo passo in Blender: ingombri e misure

Blocchi semplici a misura vera, per decidere posti e grandezze (nord = +Y in Blender, cioè verso il fondo partendo
dalla Lobby): ingresso a sud al centro, viale centrale largo 8 m, lungomare (10 m) e spiaggia a nord, poi il mare.
Ruota panoramica di 45 m di diametro sul lungomare; montagne russe sul lato est (22 × 95 m, salita alta 32 m);
autoscontri a ovest (pista coperta 32 × 20 m, alta 7); calcinculo a ovest verso il centro (giro di 20 m, albero di
14). Da approvare.

Riferimento per i colori (richiesta del proprietario): nel .blend c'è il **sole del tramonto** (`sole_tramonto`, basso
a 6°, arancio, da nord-ovest sopra il mare) e il cielo della sera; la vista 3D è in «Rendered» con EEVEE, così i colori
si vedono già come la sera nel gioco.

## Ruota panoramica (scelte del proprietario)

In fondo al viale, sulla spiaggia (centro a y 70); cerchio di 45 m, alta circa 52 m; **16 cabine grandi tutte di
vetro** (6-8 persone); **cavalletto ad A come la ruota di Londra** (scelta del proprietario, al posto della colonna
unica): due gambe inclinate dietro la ruota, verso il mare, che si stringono sul perno del mozzo, con due traversi e
due tiranti all'indietro ancorati sulla spiaggia; **16 raggi sottili per lato** (prima erano troppi); acciaio bianco e
**LED bianchi caldi** sul cerchio e sul mozzo.
**Vista da dentro** (richiesta del proprietario: la ruota disturbava la visuale): come a Londra le cabine stanno
**fuori dal cerchio**, con l'**asse lungo come quello della ruota** (capsula di 5,1 m tra due anelli-cuscinetto,
retta da mensole corte sul cerchio), tutte di vetro tranne lo scafo sotto il pavimento; la luce della cabina è sotto
il pavimento. Così da dentro la ruota resta sempre sotto o dietro. Mozzo a 27,2 m, ruota alta 53,3 m, porta nella
testa verso la pedana, panche sui lati lunghi una di fronte all'altra.

**Fisica delle cabine** (richiesta del proprietario, da ricordare quando si scrive il codice): le cabine **penzolano
davvero**. Se dentro qualcuno si sposta o corre, la cabina oscilla un po' e poi si ferma piano (pendolo smorzato).
Oscilla girando attorno al suo asse lungo (Y in Blender), che passa per l'origine della cabina al centro degli
anelli. La spinta viene da dove stanno le persone dentro e da come si muovono; un po' anche quando la ruota parte o
rallenta. Tutti nella cabina, e chi guarda da fuori, vedono la stessa oscillazione.

**Lucine per i giochi di colore** (richiesta del proprietario): `ruota_lucine` (gira col rotore, origine nel mozzo),
**LED a pixel, non lampadine** (scelta del proprietario): 1.232 quadratini piatti di 5 cm appoggiati sulla
struttura e rivolti verso chi guarda (240 per cerchio davanti e dietro, 22 per raggio, 48 sulla cupola del mozzo),
materiale `lucina`. Ogni LED ha il suo numero nella mappa UV `lucina`: u = numero (da 0 a 1), v = gruppo (0 cerchio davanti, 1/3 cerchio
dietro, 2/3 raggi, 1 mozzo): il gioco ci fa onde, arcobaleni, rincorse. Strisce sotto le cabine con il materiale
`led_cabina`, colorabili cabina per cabina. In tutto circa 66.000 facce: se il telefono scalda, si alleggeriscono
cabine e lucine.

Tutta arrotondata (richiesta del proprietario): cerchi lisci e continui, mozzo a cupole, perni con le teste tonde,
cabine a **capsula** (lunghe 5,1 m, larghe e alte 2,9: vetro in mezzo, scafo d'acciaio sotto il pavimento e sul
tetto, porta verso la pedana, anello di luce sopra la porta; pavimento della forma esatta della capsula e panche alle
due estremità controllate perché stiano tutte dentro il vetro), panche e spigoli smussati; la pedana finisce 15 cm
davanti alle cabine (prima ci passavano dentro), ombre morbide (circa 49.000 facce in tutto la
ruota: se il telefono scalda si alleggeriscono le cabine). Pedana d'imbarco davanti, alta 1,6 m con 5 scalini, in piano con il fondo della cabina in basso.

**Si usa davvero** (scelte del proprietario): la ruota gira piano, **un giro in 5 minuti**, senza fermarsi. Fuori, in
fondo alla fila, si mette **1 gettone nella gettoniera**, i **cancelletti si aprono** e si passa (niente sbarra da
parcheggio, scelta del proprietario: ingresso con due colonnine bianche, arco di luce con l'insegna e due cancelletti
di vetro a battente col bordo luminoso; la gettoniera è nella colonnina di sinistra); sulla pedana si aspetta
la cabina che arriva in basso, si sale e **ci si siede** sulle panche (due panche una di fronte all'altra, 4 posti
l'una). **Fino a 8 insieme** nella stessa cabina: chi è in fila sale finché ci sono posti, ognuno col suo gettone. Il
giro finisce quando la cabina torna in basso: si scende sulla pedana. Le giostre si pagano anche se l'entrata del
Lunapark è gratis.

Pezzi nel .blend (raccolta `ruota`, per il codice): `ruota_ferma` (colonna, asse, pedana, scalini, piazzola della
fila), `ruota_rotore` (origine nel mozzo a z 28,75, gira attorno a Y), `cabina_01`…`cabina_16` (origine nel perno sul
cerchio: la cabina pende sotto e resta sempre dritta; porta senza vetro verso la pedana), `ruota_ingresso`
(colonnine, arco e pannello dell'insegna, scritta dal gioco), `ruota_gettoniera` (la gettoniera rossa e oro sulla
colonnina di sinistra, con `ruota_gettone`: vedi «Gettoniere»), `ruota_anta_sx` e `ruota_anta_dx` (origine nella cerniera: si aprono girando attorno a Z verso la pedana).

## Montagne russe (scelte del proprietario)

**Acciaio con giro della morte**, **treno di 2 vagoni da 4 posti** (2 file da 2, barra di sicurezza sulle spalle),
**parte 15 secondi dopo il primo che si siede** (chi arriva in tempo sale). Si entra come alla ruota: 1 gettone nella
gettoniera, cancelletti, scala, banchina.

Tracciato (397 m, sul lato est): stazione a x 40 da y -48 a -24, salita a catena fino a 32,5 m, prima discesa verso
il mare, **giro della morte** sopra il lungomare (raggio 9,5 m, alto 22), **curva inclinata a 55° sulla spiaggia**,
ritorno lungo il bordo est a x 57 con una gobba alta (19 m) e una piccola, curva inclinata a sud e di nuovo in
stazione. Binario: due rotaie e una spina rossa con le traversine, piloni bianchi ogni 6 m, LED a pixel sui due
fianchi della spina (746, uv `lucina` come la ruota). Stazione con banchina alta 1,3 m, tettoia bianca curva, filo
di luce sul bordo, scala sul lato ovest con l'ingresso (colonnine, gettoniera, cancelletti) girato verso il viale.

**Nel gioco (tappa 4), scelte del proprietario (29 novembre):** durante la corsa si guarda **solo dagli occhi**; quando
nessuno è sul treno, il treno sta **fermo in stazione** (parte 15 s dopo che si siede il primo). **Cambiato la sera
stessa** (scelta del proprietario: «la ruota e le montagne russe sono le uniche che vanno sempre anche vuote»): il
treno **gira sempre**, anche vuoto, a orario fisso con l'orologio (tutti lo vedono uguale): corsa, 30 s in stazione,
di nuovo via; chi si siede parte con la corsa dopo (al massimo 30 s di attesa).

**Tappa 4 fatta** (non in un commit; provata nell'anteprima): `public/lunapark/montagne.js` (posti, barre,
cancelletti, vista) e `montagne-fisica.js` (solo conti, si prova anche con node). Gettone alla gettoniera
(`luna-montagne`), cancelletti che si aprono verso la scala, scala, banchina; «Siediti nel vagone» vicino a un posto
libero (8 posti). Chi si siede per primo fissa l'**ora della partenza** (+15 s) e la manda nella posa (`dep`, filtrata
in `worker.js`); se due la fissano insieme vince la più vecchia. Le barre scendono 4 s prima del via e si alzano dopo
la fermata, poi il gioco ti mette sulla banchina. La corsa (circa 69 s) è calcolata tutta al via, passo per passo
(1/240 s): gravità lungo il binario vagone per vagone, attrito delle ruote μ·N con la forza vera del binario (più
forte nel giro della morte), aria (Cd·A quasi tutto sul primo vagone), catena solo sulla salita (3,2 m/s, un dente per
vagone), ruote motrici in partenza e in arrivo, pinze sul rettilineo basso prima dell'ultima curva. Le masse contano
chi è seduto. In corsa la **testa si muove con le forze vere** (molla del collo: verso fuori nelle curve, avanti in
frenata, giù nelle valli, su sulle gobbe, con un tremolio leggero del binario); a testa in giù nel giro della morte la
vista si gira davvero. Gli amici si vedono seduti nel treno e si piegano un poco con le forze del loro vagone.

**Tracciato rifatto per forze vere (scelta del proprietario, 29 novembre):** il binario di prima dava forze irreali
(12 g in fondo alla prima discesa, 6,6 g nel giro della morte a cerchio, 5 g nella curva sulla spiaggia). Poi il
proprietario ha chiesto anche **un secondo giro della morte sul ritorno** (al posto della gobba alta) e **un cavatappi
prima della curva finale**, con i freni dopo (scelte fatte con le domande). Il tracciato nuovo è progettato dalle
forze, come quelli veri: ogni curva verticale nasce dalla forza voluta sul sedile alla velocità che il treno ha lì
(energia, attrito, aria), con le rampe di forza agli ingressi; le curve in pianta hanno i raccordi a clotoide;
l'inclinazione segue il binario senza girare (trasporto parallelo) e nelle curve si inclina quanto serve per non
spingere di lato; nel cavatappi il «su» guarda l'asse dell'elica. Percorso (coordinate di Blender): stazione a x 40,
salita a catena a 55° fino a 32,7 m, discesa a 68° con la richiamata a 3,9 g, **giro della morte a goccia** alto
20,7 m sopra il lungomare (3,9 g all'ingresso, 1 g in cima), curva sulla spiaggia che sale di 5 m (fino a y 95,
prima del mare), **secondo giro** alto 16,6 m, **cavatappi** di 36 m con raggio 1,5 m (asse a 5 m), poi il finale
disegnato dal proprietario: piccola **S** lungo il bordo est, **seconda salita a catena** (30°) fino a 20 m e
**elica** in discesa di **3 giri e mezzo** (scelta del proprietario: 20 m «come il primo giro», 3 giri; il mezzo giro in
più serve per uscire verso la stazione), raggio 7,5 m, centro x 47,5 y −50,5, giri a 4,9 m l'uno dall'altro, con
colonne attorno e bracci verso ogni passaggio. Scendendo di 19 m il treno arriva in fondo a 15 m/s: **pinze
magnetiche** sull'ultimo tratto basso dell'elica (fino a 5 m/s) e poi la frenata dolce in stazione (arrivo a 2 m/s).
587 m, corsa di circa 75 s, velocità massima 84 km/h; forze: al massimo 4,1 g per un attimo in fondo alle valli,
−0,3 g di galleggiamento, 0,7 g di lato per un attimo all'uscita del cavatappi; la curva sulla spiaggia è
**sovrainclinata** in cima (oltre 90°, come nelle vere). `montagne-fisica.js` riconosce da solo le salite a catena
(tratti dritti in salita) e mette le pinze sull'ultimo rettilineo o, se il finale è a spirale, sugli ultimi 26 m.

Strumenti (nel repo): `blender/montagne_progetta.mjs` (progetta il percorso dai parametri), `blender/montagne_valuta.mjs`
(inclinazione, corsa con `montagne-fisica.js`, forze, e scrive `public/lunapark/percorso.json` e
`blender/montagne_percorso.json`), `blender/costruisci_montagne.py` (in Blender: percorso, binario con rotaie, spina e
traversine, 742 lucine, piloni, gambe dei giri della morte, portali del cavatappi). Parametri usati:
`{"loopF":4.0,"loopShift":3,"Fcrest":0.3,"Fcrest2":0.45,"turnH":5,"turnRamp":13,"lift":55,"drop":68,"Fdrop":3.9,
"postLoop":0.5,"preLoop":0.5,"yHillsEnd":10,"descent":20,"hillUp":26,"turnY":-48.6,"loop2":1,"loop2F":3.8,
"loop2Top":0.8,"loop2Shift":-3,"hill2Up":0,"cockRamp":12,"cockLen":36,"cockR":1.5}`. Ringhiera delle montagne russe
sulla spiaggia spostata (x 35,2…61, fino a y 97,5); tolti alcuni alberi e cespugli che stavano sulla traiettoria. I
pezzi vecchi sono nel .blend nascosti come `montagne_*_vecchio` (non si esportano).

Pezzi nel .blend (raccolta `montagne`): `montagne_binario`, `montagne_piloni`, `montagne_lucine`,
`montagne_stazione`, `montagne_ingresso`, `montagne_gettoniera`, `montagne_anta_sx/dx`; **`montagne_percorso`**: la
linea chiusa del binario, un punto ogni 0,5 m nell'ordine di marcia, con l'attributo `_su` (la direzione «su» del
carrello, già inclinata nelle curve e girata nel giro della morte): il codice fa scorrere i vagoni lungo questa
linea. `montagne_vagone_1` (col muso) e `_2`: origine sulle rotaie, davanti verso -Y del modello;
`montagne_barra_<vagone><fila a/b>_<sx/dx>`: figlie del vagone, origine nella cerniera sopra lo schienale (si
alzano per salire e scendono sulle spalle).

## Autoscontri (scelte del proprietario)

**8 macchinine**, **solo persone, niente bot** (le macchine libere restano ferme ai bordi), pista **coperta con il
tetto a rete e i LED**. Si entra come alle altre giostre: 1 gettone, cancelletti; si sale su una macchinina libera e
si guida (levetta o frecce), urti veri con rimbalzo e scossone. **Macchinine a due posti** (sedile largo, guida chi
sta a sinistra). **Un giro dura 3 minuti** e **ogni urto vale punti** (da dietro o di lato, più di quelli di fronte),
classifica a fine giro; chi ha più punti prende i 5 gettoni del premio (con almeno due persone in pista, come gli
altri giochi). Poi la corrente si stacca.

Sul lato ovest (centro x -36, y -30): **pista allargata** (richiesta del proprietario) a **40 × 24 m**, pedana 44 × 28
m alta 30 cm, piastra d'acciaio con il bordo di gomma nera e il corrimano giallo.

**Macchinine rifatte da capo sulle foto** (richiesta del proprietario, 28 novembre: le prime erano «un mostro»).
Riferimenti da Wikimedia Commons con licenza libera: di lato «Funfair-fair-fun-fair-bumper-car (23698566274).jpg»
(CC0, la più usata), di tre quarti «BumperCar.jpg» (CC BY-SA 3.0), di fronte «Kings Dominion bumper cars.jpg» (CC
BY-SA 3.0); misure dalle schede dei costruttori (Zamperla 1,95 × 1,20 m, Preston & Barbieri Maxi 1,94 × 1,25):
**1,95 × 1,25 m paraurti compreso**. Com'è fatta, come nelle foto: **paraurti di gomma nera alto 28 cm** che sporge
tutt'intorno e segue la forma della scocca; scocca bassa e liscia con il **muso lungo che sale verso la gobba davanti
al volante**, fianchi quasi dritti, abitacolo aperto, **coda dritta con i due fanali rossi**; **due sedili a guscio
neri** separati che spuntano sopra la scocca, coi cuscini; fari avvolgenti sugli angoli del muso; fascia bianca sul
fianco che sale verso dietro; tappetino scuro; **volante** a tre razze su un piantone che esce dalla gobba, inclinato
di 28° all'indietro, davanti al posto di sinistra; **asta** con la base nera dietro i sedili; luce sotto la macchinina
che si vede sul pavimento (`led_cabina`). **Carrozzerie lucide** (lacca trasparente, `auto_1…8`). Circa 6.700 facce a
macchinina col volante. Controllata da più lati con immagini di prova prima di metterla in pista.

Nel .blend restano, fuori dal parco a y -100, il **banco** (`banco_autoscontro`, la macchinina in pezzi per
ritoccarla) e le **foto di riferimento** (`riferimenti_autoscontro`, immagini fuori dal repo): non vanno esportati.

**Niente tetto pieno, si vede il cielo** (scelta del proprietario): sei colonne
bianche, una cornice tonda a 4,5 m, tre archi sottili che reggono la rete elettrica a 4,2 m, insegna sulla cornice
verso il viale (quattro archi con la pista larga). LED a pixel (548): giro della cornice e lungo gli archi (uv `lucina`). Ingresso con gettoniera e
cancelletti sul lato est, verso il viale.

### Nel gioco (tappa 5, `public/lunapark/autoscontri.js`; valori dello studio, «un po' più veloci»)

- **Entrare**: «Metti 1 gettone · Autoscontri» alla gettoniera (x -11,6, z 26,25), i cancelletti si aprono, si va
  sulla passerella tra cancelletti e corrimano; a corrente staccata «Sali sulla macchinina» mette al volante della
  macchinina libera più vicina (le libere restano al loro posto, ferme).
- **Giro solo con qualcuno in pista** (scelta del proprietario, 29 novembre: le giostre vuote non girano, tranne ruota
  e montagne russe): senza nessuno la corrente è staccata; chi sale per primo fissa la partenza 15 s dopo (`dep` nella
  posa, tutti usano la più vecchia), chi sale in quei 15 s parte con lui; poi 180 s di corrente. Campanello quando si
  attacca e si stacca. A fine giro: classifica nell'avviso, 5 gettoni (`luna-autoscontri`) a chi ha più
  punti se in pista erano almeno in due (a pari punti vince chi ha l'id più basso), poi si scende sulla passerella.
- **Guida**: W/S o la levetta avanti e indietro gas e retromarcia (80% indietro), A/D sterzo (la ruota motrice gira
  fino a 80°, il volante gira con lei attorno al piantone). Vista dagli occhi dal posto di guida, V per vedersi da
  dietro. Ad aspettare a giro in corso l'avviso dice «Giro in corso · si sale tra 1:46».
- **Macchinine ingrandite del 30%** (richiesta del proprietario: in scala col personaggio), circa 2,6 × 1,8 m; l'asta
  resta sottile e arriva sempre alla rete. Le 8 libere stanno **in fila sul lato dell'ingresso** (x -18,3 nel .blend,
  scelta del proprietario).
- **Fisica**: quella dello studio, poi **il doppio della velocità** (richiesta del proprietario): spinta 600 N e motore
  fino a 7,5 m/s, si arriva a circa 23 km/h (prima 11). La tua macchinina la calcola il tuo telefono (passo di 2 ms);
  quelle degli amici arrivano dalla posa (`cy` direzione, `vx`/`vz` velocità, `pt` punti; `worker.js`) e si portano
  avanti con la velocità; negli urti con loro senti la tua parte (la loro la sente il loro telefono). Le libere le
  calcola chi le tocca per ultimo e le manda nella posa (`lib`); ferme da 2 secondi le lascia (escono dalla posa, gli
  altri le tengono dove sono), così la posa non diventa troppo lunga (analisi Fable, area 12, M5). Scossone: la macchinina si inclina di 0,3° per m/s², la testa con la molla del collo (`corpo.js`).
- **Punti** a chi colpisce (chi va più forte verso l'altro, almeno 0,4 m/s), solo contro macchinine con qualcuno
  sopra, una volta al secondo per macchinina: da dietro 3, di lato 2, di fronte 1.
- **Suoni** (sintetici, alla loro sorgente): ronzio del motore che sale con la velocità, tonfo di gomma e «clang»
  dell'asta negli urti (più forti con il colpo), crepitio dell'asta sulla rete, campanello della corrente. Aggiunti
  (richiesta del proprietario): il ronzio della rete sotto tensione con qualche scoppiettio, il motore di ogni altra
  macchinina che si muove (amici e libere spinte) dalla sua posizione, lo stridio delle gomme quando la tua slitta di
  lato, e gli urti tra le altre macchinine (si sentono anche quando non colpisci tu).
- **Effetti**: scintille azzurre e lampo dove l'asta tocca la rete (sempre un po' mentre si va, tante negli urti).

### Studio della fisica, dei suoni e degli effetti (29 novembre, richiesta del proprietario)

Simulazione in `blender/autoscontri_studio.py`: 8 macchinine guidate per 40 s (corrente da 2 s a 36 s), passo di 1 ms,
moto messo come animazione su copie (`studio_autoscontri`, `studio_auto_1…8`, frame 0-975 a 24 fps; le macchinine
vere restano nascoste finché c'è lo studio; non si esporta). Modello: corpo rigido in piano; ruota motrice davanti che
gira con lo sterzo (fino a 80°: la macchinina gira quasi su se stessa), ruote dietro che slittano di lato; paraurti come
due cerchi di gomma (molla e smorzatore) con attrito tra i paraurti, bordo di gomma della piastra uguale.

Valori usati (da schede dei costruttori e studi sugli urti in autoscontro: motori 100-500 W, ≤ 9,5 km/h; gli urti in
autoscontro sono usati negli studi come urti a bassa velocità, Δv fino a 8-11 km/h, testa ~2,5 volte l'accelerazione
della macchina):
| | valore |
| --- | --- |
| massa | 220 kg la macchinina + 75 kg a persona |
| spinta del motore | 300 N da fermo (≈ 1 m/s²), cala fino a 0 a 3,4 m/s |
| velocità massima | 2,3-2,4 m/s (8-9 km/h) |
| aderenza laterale ruote | 0,35 (si slitta e si gira facilmente) |
| resistenza al rotolamento | 0,03 |
| paraurti | rigidezza 60 kN/m, restituzione 0,65, attrito 0,5 |

Risultati dello studio:
- **velocità**: media in pista 0,9 m/s (3,3 km/h: si curva, ci si insegue, ci si incastra), 9 volte su 10 sotto
  1,9 m/s, massima 2,3 m/s (8,3 km/h); da 0 a pieno in circa 3 s.
- **urti**: 41 in 34 s con 8 macchinine (più di uno al secondo). Un urto dura **0,16 s**. Frontale a tutta (si
  avvicinano a 3,3 m/s): **Δv 2,8 m/s, picco 3 g**; tipico (1,3 m/s): Δv 1 m/s, picco circa 1 g. Da dietro a 1,5-1,9
  m/s: 1,3-1,5 g. Restano attaccate e si spingono anche per più di mezzo secondo (spinta e strisciata).
- **giri**: dopo un urto di striscio fino a 117°/s su se stesse.
- **scossone**: con 0,5° per m/s² la macchinina si inclina fino a 9° nei frontali (forse troppo: da provare 0,3°). La
  testa (`corpo.js`) va avanti o indietro col ritardo della molla del collo, circa 2,5 volte la macchina.

Suoni ed effetti proposti (da far scegliere al proprietario):
- **suoni**: campanello o sirena quando la corrente si attacca e si stacca; ronzio del motore elettrico che sale con
  la velocità (sintetico, per ogni macchinina, alla sua posizione); crepitio dell'asta sulla rete (scoppiettii
  casuali, di più dopo gli urti); **tonfo di gomma** dell'urto con volume e tono dal Δv, e il «clang» dell'asta che
  vibra; strisciata gomma su gomma quando si spinge; musica dagli altoparlanti (c'è già).
- **effetti visivi**: scintille e lampo azzurro dove l'asta tocca la rete (più forti negli urti); macchinina che si
  inclina e la testa che va avanti; breve tremolio della vista nell'urto; luce sotto la macchinina che pulsa col
  motore; fanali.

Pezzi (raccolta `autoscontri`): `autoscontri_pista`, `autoscontri_tetto`, `autoscontri_lucine`,
`autoscontri_ingresso`, `autoscontri_gettoniera`, `autoscontri_anta_sx/dx`; `autoscontri_auto_1…8` (origine sul
pavimento al centro, davanti verso -Y, colori diversi; asta fino alla rete col pattino che fa scintille, fanale
davanti), `autoscontri_volante_1…8` figli della macchinina (girano con lo sterzo).

## Calcinculo (scelte del proprietario)

**Classico moderno, alto 15 m**, **24 seggiolini singoli**, **gioco della coda che vale il premio** (chi afferra la coda,
spinto da chi sta dietro, prende i 5 gettoni; ci si spinge col tasto), **giro di 3 minuti** (parte piano, sale, gira e
l'ombrellone si inclina a onda, poi rallenta e scende). Si entra con 1 gettone, cancelletti.

Riferimenti da Wikimedia Commons: «Chair-O-Plane Wave Swinger, Dreamland Margate» (CC BY-SA 2.0), «Wave swinger at
Navy Pier» (CC BY 2.0), «Fairground swing ride (Unsplash)» (CC0). A ovest (centro x -38, y 12): pedana tonda di 9 m
con tre gradini, colonna bianca con gli anelli cromati e il tamburo a 12 pannelli colorati; **ombrellone a 16 lati**
largo 15 m (fascia di pannelli magenta, ciano e giallo tra 9,4 e 10,6 m, tetto a cono, guglia fino a 14,9 m, sotto
16 nervature a raggio); 12 ganci fuori (r 7) e 12 dentro (r 5,6), catene di circa 8,6 m: da fermi i seggiolini stanno a
85 cm da terra, in volo a 45° girano su un cerchio di circa 25 m e passano a 3-4 m d'altezza. **Seggiolini** (rifatti
su richiesta del proprietario): **guscio tutto d'un pezzo**, arrotondato ma **poco curvo** (seduta quasi piana,
schienale dritto e **basso**, alto 42 cm, fianchi appena rialzati; sei colori lucidi), **telaio leggero tutto collegato**
(una U cromata: le due aste scendono dritte dalle teste dove si agganciano le catene e passano sotto la seduta
appoggiate al guscio, senza luce in mezzo; **anello dietro lo schienale** che unisce le due aste a 30 cm; staffe dalle
aste al bordo della seduta; **niente poggiapiedi**), **barra di sicurezza a parte** (`calcinculo_barra_01…24`, figlia
del seggiolino, incernierata sulle aste a 36 cm dal sedile, davanti a 25 cm: si alza per salire, si abbassa), **due catene** dal gancio alle aste: anelli veri nell'ultimo tratto vicino al sedile (0,8 m),
sopra più leggere (con gli anelli veri dappertutto sarebbero più di 100.000 pezzi). Recinto
cromato a 14 m aperto verso il viale con l'ingresso (gettoniera, cancelletti). **Palo della coda** fuori dal recinto
(a ovest-sudovest), braccio fino a 12,6 m dal centro, coda (pon pon con i nastri) che pende a circa 4 m. LED a pixel
(768) sui bordi della fascia, sulle nervature e sui montanti (uv `lucina`).

**Nel gioco (tappa 3), scelte del proprietario (29 novembre):** durante il giro si guarda **solo dagli occhi**; per
arrivare alla coda **ci si dà un piccolo slancio da soli**, ma con la **spinta di chi sta dietro** si va molto più in
alto; il premio della coda (5 gettoni) vale **solo con almeno due persone** sulla giostra.

**Tappa 3 fatta** (non in un commit; provata nell'anteprima `lunapark/index.html?prova`): `public/lunapark/calcinculo.js`.
All'ingresso (est) «Metti 1 gettone · Calcinculo» (`luna-calcinculo`), i cancelletti si aprono; a giostra ferma ci si
avvicina a un seggiolino libero e «Siediti sul seggiolino». **Vuota sta ferma** (scelta del proprietario, 29 novembre
sera); chi si siede per primo fissa la partenza 15 s dopo (`dep` nella posa, tutti usano la più vecchia, chi si siede
in quei 15 s parte con lui): parte (20 s), gira a pieno circa 50 s, rallenta (20 s) e si ferma (giro dimezzato da 180 a
90 s, richiesta del proprietario). Il tratto a pieno è tarato perché l'ombrellone faccia 10 giri esatti: si ferma sempre
nello stesso punto (`rides.js`). A fine giro il gioco ti fa scendere accanto
al seggiolino. In giro: «Slancio» (E) e, se davanti a te c'è un seggiolino occupato, «Spingi» (F); vicino alla coda
«Afferra la coda!»: chi la prende vince 5 gettoni (in due o più), una volta per giro, e la coda sparisce fino al giro
dopo (gli altri lo vedono: `cd` nella posa; le spinte con `sp`/`spT`). Ritocchi chiesti dal proprietario: **giostra
più veloce** (0,9 rad/s), **slancio più forte e in avanti**, **fisica vera dei seggiolini** anche vuoti (rides.js):
ognuno è un pendolo con gravità, centrifuga −ω×(ω×x), Coriolis −2ω×v, trascinamento −α×x in partenza e in frenata,
resistenza dell'aria vera (½·ρ·Cd·A·|v|·v rispetto all'aria ferma: un vuoto resta più indietro di uno pieno), catena
come vincolo; slancio (2,4 m/s) e spinta (4,5 m/s, che fa anche girare un po' il seggiolino) sono colpi in avanti, il
resto lo fa la fisica: come su un'altalena, dando lo slancio a ritmo l'oscillazione cresce. A giostra ferma l'operatore
li ferma. **Ogni parte con la fisica vera, catene comprese** (richiesta del proprietario): il seggiolino è un corpo
rigido appeso a **due catene**; oltre a volare **dondola** attorno alle teste delle aste (pendolo composto spinto
dall'accelerazione della catena) e **gira su sé stesso** tra le catene (sospensione bifilare). **Parametri presi da
Blender** dal modello (guscio di vetroresina 5 mm, tubi d'acciaio 2,5 mm, persona di 70 kg): vuoto 14,2 kg, baricentro
60 cm sotto le aste, inerzia 5,87 kg·m² (dondola ogni 1,67 s); con una persona 84,2 kg, 44 cm, 19,5 kg·m² (1,46 s).
**Catene vere** (`public/lunapark/catene.js`): anelli da 7,2 × 4 cm con filo di 5,5 mm, passo 5 cm, infilati uno
nell'altro e alternati di 90°, sempre tesi tra il gancio e l'**occhiello** sulla testa dell'asta (aggiunto al modello),
che l'ultimo anello abbraccia; disegnati tutti insieme (mesh a istanze) e rimessi a posto a ogni fotogramma, dettagliati
vicino, semplici lontano, una linea sottile da lontano. In Blender le catene a riposo sono `calcinculo_catene_01…24`
(figlie dei seggiolini, due mesh: fila esterna e interna) e **non si esportano** (le fa il gioco). **Fila interna**: i
ganci stanno 35 cm più in alto e il seggiolino è più in basso nel suo modello: occhielli, catene e perno del dondolio
tengono conto del dislivello (prima le catene non arrivavano al seggiolino). **Animazione in Blender** (richiesta del
proprietario): 70 s calcolati con la stessa fisica e gli stessi parametri (azioni `*_fisica` su ombrellone, lucine e
seggiolini, che per questo sono in modalità quaternione): la giostra parte, accelera e gira, al secondo 40 slancio al
seggiolino 1 con una persona, al 46 spinta al 3; al fotogramma 0 è tutto a riposo. Le esportazioni del GLB vanno fatte
al fotogramma 0 e **senza animazioni** (`export_animations=False`). **Palo della coda rifatto in Blender**: braccio di
1,98 m e palo più alto, coda a 13,5 m dal centro e il pon pon a circa 5,3 m: senza slancio la mano passa a 1,1 m, con
lo slancio a ritmo ci si arriva (presa entro 60 cm), con la spinta di più. Vista: da seduti (ruota e calcinculo) tasti
e levetta girano lo sguardo a 360° e in su e in giù; col mouse (computer) un clic aggancia il mouse alla vista, Esc lo
libera, sensibilità −25% (se il browser non lascia agganciare, si guarda trascinando).

Pezzi (raccolta `calcinculo`): `calcinculo_base` (ferma), `calcinculo_ombrello` (origine nel perno in cima alla
colonna, z 10,8: gira e si inclina), `calcinculo_lucine` (stessa origine, gira con l'ombrellone),
`calcinculo_seggiolino_01…24` (origine nel gancio: pendono e volano verso fuori; davanti nel senso di marcia,
antiorario visto dall'alto), `calcinculo_palo`, `calcinculo_coda` (origine in punta al braccio: si alza, si abbassa e
dondola), `calcinculo_ingresso`, `calcinculo_gettoniera`, `calcinculo_anta_sx/dx`.

Vista di Blender: per guardare da vicino i particolari, la vista 3D ha il taglio vicino a 5 mm e lontano a 1.200 m
(con 3.000 m da vicino si perdeva precisione).

## Lungomare, spiaggia e mare (scelte del proprietario)

**Passeggiata di legno** (y 50-60, larga 10 m, rialzata di 15 cm; tavole che corrono verso il mare, UV in metri: la
trama delle tavole la disegna il gioco), **ringhiera bianca** verso la spiaggia con cinque aperture e i gradini (anche
davanti alla ruota), **panchine** di legno ogni 12 m rivolte al mare e **lampioni moderni** alti 4,6 m con la testa a LED
(`lungomare_passeggiata`, `lungomare_ringhiera`, `lungomare_arredo`). **Spiaggia** di sabbia chiara leggermente
ondulata che scende verso la riva (y 92), sabbia bagnata vicino all'acqua; **64 ombrelloni chiusi** (file blu e
arancio) con due lettini bianchi ciascuno rivolti al mare, lontano da ruota e montagne russe (`spiaggia`,
`spiaggia_ombrelloni`). **Mare** lucido che riflette le luci (`mare`) e tre strisce di schiuma lungo la riva che il gioco
muove come onde (`mare_schiuma`). **Tutto arrotondato** (richiesta del proprietario): bordo della passeggiata smussato,
pali della ringhiera con il pomolo e corrimano che curva giù ai varchi, **panchine rifatte** (le prime erano «un mostro»): due fianchi
di ferro bianco, ognuno una barra piatta piegata (gamba davanti, seduta, schienale) più la gamba dietro, 4 doghe di
seduta e 3 di schienale in teak liscio appoggiate sul ferro, con le teste e gli spigoli arrotondati; le doghe dello
schienale seguono l'inclinazione del ferro (13° indietro) (`legno_panchina`, senza la trama
delle tavole), lampioni a collo di cigno con la testa LED ovale, ombrelloni col telo chiuso a pieghe, il laccio e il
pomolo, lettini col cuscino e le gambe di tubo (ombrelloni e lettini alleggeriti a circa 28.000 facce in tutto).

## Arco d'ingresso (scelta del proprietario)

A sud, dove arriva il vialetto dalla Lobby (y -60): **arco bianco a parabola** largo 14 m e alto 9, sezione a
rettangolo tondo più robusta ai piedi; ogni gamba finisce **sopra** il basamento tondo (raggio 1,25 m, alto 55 cm) con
una **scarpa** che si allarga e un taglio in piano a filo (prima la gamba attraversava il basamento e usciva sotto). Sopra la cima, una **fascia curva** che segue l'arco (alta 1,7 m, capi tondi) con
le lettere **LUNAPARK** montate una per una lungo la curva, su tutte e due le facce: da fuori e da dentro il parco si
legge giusto; la faccia delle lettere è a LED e cambia colore lettera per lettera, con due file di LED lungo i bordi
della fascia. LED dell'arco fitti (uno ogni 8 cm, si vedono come una striscia continua) al centro delle due facce e
**anche all'interno** (tre file sotto l'arco, richiesta del proprietario). Davanti, un **piazzale** pavimentato con le
fasce scure e due fioriere tonde. Entrata gratis: niente tornelli. Pezzi (raccolta `ingresso`): `ingresso_arco`,
`ingresso_lucine` (uv `lucina`: u lungo l'arco, v 0 faccia fuori, 1/4 faccia dentro, da 2/4 a 1 le tre file sotto),
`ingresso_scritta` (lettere u = L-U-N-A-P-A-R-K, v 0 fuori e 1/3 dentro; file dei bordi v 2/3 e 1), `ingresso_piazzale`. Il banco della macchinina
(`banco_autoscontro`) è nascosto: si vedeva dall'ingresso.

## Pulizia del modello (richiesta del proprietario, 29 novembre: «non voglio vedere vertici inutili né spezzati»)

- **Vialetti** (`viali_pavimento`): contorno ripulito (punte di prato strette meno di 1,2 m chiuse, angoli acuti dove
  i vialetti si attaccano arrotondati, punte dritte agli ingressi e al lungomare lasciate dritte, punti tolti dove non
  cambiano la forma di più di 2 cm); pavimento a **griglia regolare da 1 m** con una fascia di triangoli ben fatti
  lungo il bordo (triangolazione di Delaunay vincolata), che arriva fino al bordo interno del cordolo e si salda al
  muretto: niente facce nascoste sotto il cordolo, nessun bordo aperto. Tolti i ciuffi d'erba rimasti sul pavimento.
- **Niente superfici doppie** (strisce e macchie da lontano, in Blender e nel gioco): dove una superficie stava pochi
  cm sopra un'altra, quella sotto è stata tagliata via. Strade, strisce e marciapiede della città sono una sola
  superficie alla stessa quota; fasce del piazzale alla quota del pavimento; il prato (`terreno`) ha i buchi sotto
  vialetti, lungomare e base della ruota; pedana dei seggiolini, pista degli autoscontri e pavimento della stazione
  appoggiati sul cemento senza la faccia di sotto doppia; la sabbia scende sotto il mare dalla riva in poi. Regola per
  le aggiunte: mai una faccia sopra un'altra a meno di 10 cm, si taglia quella sotto.
- **Spigoli vivi**: negli oggetti con l'ombreggiatura morbida gli spigoli oltre 60°, e oltre 30° tra facce larghe più
  di 20 cm, sono segnati vivi (le facce grandi non si scuriscono a strisce; tubi e corrimano restano tondi).
- **Tutti gli oggetti esportati**: vertici doppi saldati (gli spigoli che erano staccati restano duri, così
  l'ombreggiatura non cambia), facce degeneri e pezzi sciolti tolti, normali coerenti isola per isola nel verso
  voluto (raddrizzate in ringhiere, panchine, chioschi, giochi, lampioni della città, ombrellone del calcinculo). Da
  1,13 milioni a 0,89 milioni di vertici. Alberi, cespugli ed erba hanno le normali fatte apposta: lì solo i pezzi rotti.
- **Cabine della ruota rifatte regolari** (`blender/cabina_ruota.py`, le 16 cabine): capsula a sezione ellittica (1,45 m
  di lato, 1,6 m in alto, parte dritta di 2,2 m e due cupole), vetro sopra il pavimento e scafo d'acciaio sotto, con
  il bordo comune proprio sul pavimento (z −0,95); pavimento che segue quel bordo; **ingresso** in punta verso la pedana:
  solo un'apertura nel vetro, senza anta né telaio (scelta del proprietario), con la forma di un ingresso (larga 90 cm,
  dritta sui lati, ad arco in cima a 1,8 m dal pavimento), tagliata pulita; due anelli che seguono la capsula a
  ±1,6 m; trave in cima; LED in una striscia alta 4 cm sotto il bordo del pavimento, parallela al pavimento (il
  pavimento è a filo del bordo del vetro). La **pedana** arriva a 8 cm dalla punta del pavimento della cabina in
  basso, alla stessa quota (prima restava un salto di 55 cm). Tolti i pezzi irregolari: la lastra d'acciaio dentro la punta, il gradino, il mezzo
  pezzo in cima, il vetro con le aperture storte. Sedili e gambe cromate uguali. Nel gioco (`ruota.js`) in cabina si
  cammina fino al bordo vero del pavimento, anche nelle cupole.
- **Vetro delle cabine**: la striscia chiara (riflesso del sole basso sul vetro curvo, dalla parte del mare) tolta, nel
  gioco (`scenery.js`: vetro senza luci, quasi invisibile) e in Blender (`vetro_cabina` quasi trasparente, senza
  riflesso).
- **Bordi della mappa visti dalla ruota** (richiesta del proprietario: «confondiamo meglio gli estremi della mappa,
  sfondi che danno l'idea di spazio»): `scenery.js` aggiunge oltre la città del modello una periferia di 1500 palazzi
  bassi con le finestre accese, sempre più radi e bassi verso le montagne, i lampioni delle strade a raggiera e ad
  anello, e la costa che continua a destra e a sinistra con la spiaggia e le luci del lungomare fino a 2 km. Leggero:
  un solo InstancedMesh e punti.
- **Prova completa** (29 novembre, camminando con i tasti nell'anteprima): ruota, seggiolini e montagne russe:
  gettone, cancelletti, scale, posto, vista libera, alzarsi e camminare in cabina, discesa a fine giro e uscita dai
  cancelletti: tutto funziona.
- **Ingresso della ruota** spostato in avanti, **in linea con la ringhiera del lungomare** (cancelletti a y 59,88 nel
  .blend, z −59,88 nel gioco; `ruota.js`), con la ringhiera delle giostre che si attacca alle colonnine.

## Recinti, vialetti e panchine (scelte del proprietario, 29 novembre, da fare in Blender)

Richiesta: «recinta meglio tutte le sezioni, sistema l'incontro tra vialetti e panchine, disponi con senso».
- **Recinti** attorno alle **4 giostre** (ruota, calcinculo, autoscontri, montagne russe con binario e piloni: si
  entra solo dagli ingressi), lungo **aiuole e prato** (si cammina sui viali) e sul **bordo del parco** verso la città.
- **Stile delle giostre: come la ringhiera del lungomare** (stessi pali col pomolo e corrimano).
- **Panchine nelle piazzole**: piccole piazzole a lato dei vialetti; qualcuna attorno alla piazza ma **non vicino
  alla fontana**; mai negli sbocchi dei vialetti.
- Controllare in Blender **dove i vialetti si incrociano** con la piazza e tra loro (oggi tagliano l'anello e le
  panchine stanno negli sbocchi) e **le cose strane in giro**.
- I cancelletti del calcinculo: il passaggio ora si trova anche arrivando di sbieco (prima c'era un muro invisibile
  60 cm fuori dal recinto; `calcinculo.js`).

**Fatto (29 novembre, non in un commit; provato nell'anteprima, da guardare in Blender):**
- **Pavimento dei viali rifatto in un pezzo solo** (`viali_pavimento`): vialetti, piazza e piazzole uniti, senza i
  cordoli di un vialetto che passavano sopra l'altro né i pezzi del viale vecchio dentro la piazza; il vialetto verso
  nord-est, che si fermava 2 m prima della piazza, ora ci arriva; i buchi di prato chiusi tra i vialetti sono
  pavimentati. Superficie a **griglia regolare da 1 m** tagliata sul bordo (prima un poligono solo spezzato in
  triangoli lunghi da un capo all'altro, segnalato dal proprietario); **cordolo** di 15 cm, alto 4 cm, solo sul
  contorno esterno. L'anello attorno alla fontana è rimasto.
- **Panchine**: tolte le 16 vecchie (8 attorno alla fontana); ora 18: due per piazzola (7 piazzole tonde a lato dei
  vialetti, rivolte al vialetto) e due piazzole sul bordo della piazza, a ovest e a est, lontane dalla fontana.
- **Lampioni**: 3 che stavano sul pavimento spostati sul prato a lato, 1 (in uno sbocco della piazza) tolto.
- **Ringhiere come il lungomare** (`recinti_giostre`: stessi pali col pomolo, corrimano tondo, barra a metà):
  montagne russe dal lato del parco (x 33,2 con l'ingresso, e lungo il lungomare) e sulla spiaggia sotto il giro della
  morte; ruota sulla spiaggia, con i varchi del lungomare chiusi accanto al corridoio; autoscontri tutto attorno con
  l'ingresso; i due buchi ai lati dell'arco d'ingresso. Il bordo verso la città c'era già (`citta_cancellata`). Il
  calcinculo tiene il suo recinto cromato.
- ~~Bordo basso lungo i vialetti~~: **tolto** su richiesta del proprietario («tra i vialetti si può andare nel prato»).
- Il vialetto delle montagne russe ora **arriva fino all'ingresso** (prima finiva 1,5 m prima).
- **Vialetti fino ai cancelletti** di calcinculo e autoscontri (richiesta del proprietario, 29 novembre, col disegno):
  prima finivano a punta e di lato rispetto al varco; ora arrivano dritti sulla linea dei cancelletti, larghi quanto il
  varco, con il cordolo attorno, e il prato è rifatto attorno al bordo nuovo (script nella sessione, nel .blend le
  copie di prima `viali_pavimento_prima_cancelletti` e `terreno_prima_cancelletti`).
- Nel gioco le ringhiere nuove **non si attraversano** (`main.js`: griglia di 25 cm segnata lungo i corrimano).
- Esportazione: **`blender/esporta_lunapark.py`** (prima non c'era uno script salvato): tutti e due i GLB, al
  fotogramma 0, senza animazioni, con le copie alleggerite al 22% per il lontano.

## Viali e verde rifatti (28 novembre: «troppo squadrato, sembra The Sims»)

Niente più righe e angoli retti: **viale centrale che curva** dall'arco al lungomare con in mezzo una **piazza tonda con
la fontana** (vasca bianca, coppa, anelli di LED; `viali_fontana`), **vialetti curvi** dalla piazza verso autoscontri,
calcinculo, montagne russe e due verso il lungomare (`viali_pavimento`; le curve sono in `PATHS`, nello script del
.blend). Lampioni lungo le curve, alternati, e in cerchio attorno alla piazza (29); festoni a zig-zag sul viale (350
lucine); aiuole a forma libera; panchine in cerchio attorno alla fontana e lungo i vialetti.

**Vegetazione con le texture** (richieste del proprietario: «migliora vegetazione incrementa», «dove ti serve usa
texture»): texture disegnate da noi in `blender/textures/` (foglie, foglie di oleandro rosa e bianco, aghi di pino,
fronda di palma, ciuffo d'erba, corteccia, tronco di palma, prato). **34 palme** (tronco ad anelli, 16 fronde curve con
la texture della fronda), **pini marittimi** a gruppetti (tronco storto, chioma piatta di aghi), **alberi** con la
chioma di foglie, **oleandri** fioriti lungo i vialetti e attorno alla piazza, cespugli bassi, **erba fitta** a macchie
(13.000 ciuffi a pannelli incrociati), terreno con la texture del prato. Le foglie sono pannelli con il bordo
trasparente («alpha mask» nel GLB): leggeri ma fitti. Ogni pianta ha la mappa `vento` (0 alla base, 1 in cima).
Secondo giro (il proprietario chiede «a te piace?», risposta onesta: no): **prato** con una texture 2048 senza cuciture
(fili d'erba disegnati, chiazze al sole e all'ombra, zone secche, puntini di terra) ripetuta ogni 8 m, più le
sfumature grandi nei colori dei vertici del terreno (`terreno` ora è una griglia 80 × 80); **erba** a ciuffi piccoli e
diversi, fitti vicino ai vialetti e radi lontano, con le normali verso l'alto (prendono la luce come il prato);
**chiome** di alberi, pini, oleandri e cespugli fatte di molti pannelli piccoli girati verso fuori, normali «a palla» e
più scure dentro (colore `Col` moltiplicato alla texture), così non si vedono più le «alette».
Alberi tondi a foglie larghe **tolti** (sembravano lecca-lecca); provati anche alberi «fotografati» da un modello vero
(Poly Haven, CC0) su pannelli incrociati: **scartati dal proprietario** e tolti, con le loro texture. I modelli veri di
Poly Haven pesano da 1,7 a 17 milioni di triangoli: inutilizzabili sul telefono. Al loro posto (scelta del
proprietario) **altre palme e pini**: 20 palme (anche a coppie) e 5 pini marittimi (`viali_alberi_2`); in tutto il parco
ha palme, pini marittimi, oleandri, cespugli ed erba.

**Brezza marina** (richiesta del proprietario: erba in movimento, venticello, bandiere): soffia dal mare (nord) verso
il parco, leggera, a raffiche. Nel gioco muove: erba e cespugli (in base a `vento`), fronde delle palme e chiome,
**bandiere** (8 sul lungomare e 2 grandi ai lati dell'arco: `bandiere_pali`, `bandiere_teli`, teli a quadretti 24 × 14
che sventolano con la mappa `vento`, u dal palo alla punta), festoni che dondolano, onde e schiuma del mare.

## Viali, lampioni, festoni, aiuole (prima versione, sostituita)

Il terreno è **prato** (`prato`). **Viale centrale** pavimentato largo 8 m dall'arco al lungomare, con i cordoli scuri, e
tre **vialetti** larghi 5 m verso gli ingressi di autoscontri (y -25), calcinculo (y 12) e montagne russe (y -30) (UV in
metri per la trama del gioco; `viali_pavimento`). **22 lampioni** a collo di cigno come quelli del lungomare
(`viali_lampioni`). **Festoni** tesi tra i lampioni, di traverso e lungo il viale, con 746 lucine LED ogni 35 cm
(`viali_festoni`, uv `lucina`). **10 aiuole** tonde (bordo bianco, erba a cupola, cespugli e fiori rossi, gialli,
viola e bianchi; `viali_aiuole`) e **20 panchine** come quelle del lungomare, girate verso il viale (`viali_panchine`).

Ancora da fare (scelte del proprietario): chioschi del cibo (si paga in BTN), lampioni e festoni di luci lungo i viali, panchine e aiuole,
giochi a premio (bancarelle tipo tiro a segno e pesca: si vincono gettoni).

## Chioschi del cibo e giochi a premio (scelte del proprietario)

### Nel gioco (tappa 6, 29 novembre sera)

**Chioschi** (`public/lunapark/chioschi.js`; scelte del proprietario): al banco col tasto (E; dove ci sono due cose
la seconda con F), **1 BTN** (app.js `lunapark-buy` → `wallet-pay`, prezzi `luna-*` in `club-wallet.js`), una persona
alla volta per chiosco, si vede preparare (anche dagli amici) e poi il cibo è in mano e si mangia o si beve con F, col
braccio alla bocca e i suoni di morsi e sorsi delle macchinette della Lobby (`vending.js`).
- **Zucchero filato**: 8 s, il bastoncino gira nella vasca e la nuvola cresce; 5 morsi.
- **Gelato**: due palline di gusti a caso (crema, cioccolato, fragola, pistacchio, limone, puffo), pallina dopo
  pallina nel porta-cono sopra la vetrina (6 s), 6 morsi; tutto in meno di 3 s → stelline (freddo alla testa).
- **Crêpe e waffle** (E crêpe, F waffle): 10 s sulla piastra con lo sfrigolio (la crêpe si allarga, si dora, crema,
  piegata a triangolo; il waffle col coperchio che si chiude e si riapre, zucchero a velo); 5 morsi.
- **Granita e bibita** (E granita, F bibita): granita di un gusto a caso (fragola, menta-blu, limone) riempita sotto il
  rubinetto della sua macchina in 6 s, coperchio e cannuccia; lattina che scivola dal frigo (2 s); 5 sorsi; la
  granita in meno di 3 s → stelline.

**Giochi a premio**: 1 gettone, 5 gettoni nel vassoio della macchinetta del cambio a chi vince (`luna-tiro`,
`luna-pesca`, `luna-anelli`, `luna-pugno` in `coin-games.js`).
- **Tiro a segno** (`tiro.js`, scelte del proprietario): due fucili, si gioca in due; 6 tappi; vista dagli occhi col
  mirino (mouse, dito o tasti; clic o «Spara»); ogni fucile ha la sua piramide da 10 lattine, vince chi le butta giù
  tutte; i bersagli che scorrono valgono 3 punti. Lattine e tappi con la fisica vera (corpi rigidi, tappo da 3 g a
  22 m/s); gli amici vedono i colpi.
- **Pesca delle paperelle** (`pesca.js`, regole scelte da Claude su delega del proprietario): 3 tentativi; l'amo segue
  il mirino sull'acqua; la paperella pescata si gira e mostra il fondo: 2 su 16 (a caso a ogni partita) hanno la
  stella e vincono. Le paperelle girano su un ovale come la vasca (prima uscivano dall'acqua: segnalato dal proprietario).
- **Lancio degli anelli** (`anelli.js`, regole di Claude): 5 anelli; la mira in alto e in basso decide la distanza;
  l'anello vola con la gravità e la mano che trema un poco; si infila se il centro passa entro 4,6 cm dal collo, se no
  rimbalza su colli, bottiglie e gradini. Basta uno infilato. Le bottiglie di vetro ora si coprono nell'ordine giusto
  (segnalato dal proprietario).
- **Pugno forte** (`pugno.js`, regole di Claude con le correzioni del proprietario): 1 gettone = **3 tiri**; il pallone
  scende, un indicatore di forza sale e scende, «Colpisci!» quando è in alto; punti = velocità del pugno × 80 sul
  display (record, colpo, ultimo); dopo il colpo il pallone **resta agganciato su** e riscende col **pulsante**; da
  900 punti si vince (una volta per gettone).

**Suoni attorno ai giochi a premio** (scelte del proprietario, `bancarelle.js`, sintetici, ognuno dalla sua bancarella):
ambiente anche quando nessuno gioca (l'acqua che scorre nella vasca delle paperelle con la pompa, il motorino e il
binario dei bersagli che scorrono, il ronzio delle luci); una musichetta da imbonitore per bancarella (organetto al tiro
a segno, carillon alla pesca, vibrafono agli anelli, chiptune al pugno forte), bassa, a giro con una pausa; il gettone
che cade nella gettoniera (lo stesso suono di monete della macchinetta della Lobby, a ogni gettone del parco, anche alle
giostre); campana e fanfara dalla bancarella quando si vince. Misurato davanti alle bancarelle: da −22 a −17 dB.

Ingombri: le scatole che non si attraversano ora sono girate come l'oggetto (prima, per chioschi e bancarelle di
sbieco, coprivano il davanti del banco).

**Chioschi** (tutto a 1 BTN, come le macchinette): **zucchero filato**, **gelati**, **crêpes e waffle**, **bibite e
granite**, lungo il viale centrale tra la piazza e il lungomare, girati verso il viale. Stesso stile moderno per tutti:
pedana e bancone arrotondati, colore lucido diverso per ognuno, tetto a botte a strisce con la balza a festoni, filo di
LED sotto la balza, insegna in cima con le lettere a LED; dentro la macchina giusta (vasca dello zucchero con la nuvola
rosa e i bastoncini; banco frigo con le vaschette e i coni; due piastre per le crêpe col barattolo di crema e la piastra
dei waffle; tre macchine delle granite rossa, blu e gialla e il frigo delle bibite). Pezzi: `chiosco_zucchero`,
`chiosco_gelati`, `chiosco_crepes`, `chiosco_granite` (raccolta `chioschi`, davanti verso -Y del modello).

**Migliorati e sparsi per il parco** (richiesta del proprietario): ognuno ha una **grande icona sul tetto** che si vede
da lontano (zucchero filato rosa, cono con due palline e la ciliegia, crêpe arrotolata, bicchiere di granita con la
cannuccia, bersaglio, paperella gigante, bottiglia con l'anello), il **cartello del prezzo** sulla parete di fondo («1
BTN» i chioschi, «1 GETTONE» i giochi) e, nelle bancarelle, una fila di **peluche appesi**. Posti: pugno forte vicino
all'ingresso, tiro a segno vicino agli autoscontri, zucchero filato verso il calcinculo, pesca delle paperelle e crêpes
lungo il vialetto ovest, lancio degli anelli e gelati lungo il vialetto est, granite verso le montagne russe; dove
stavano prima l'erba è stata rimessa.

**Pugno forte rifatto come quelli veri** (il primo «non aveva senso»; studiati la Dragon Punch, le macchine delle fiere
e i manuali): colonna rossa su una **pedana lunga** con la lamiera dove si sta, **cassetta del display** che sporge con tre righe di
numeri a LED rossi (record, colpo, ultimo; li disegna il gioco), istruzioni, gettoniera e tasto START, **guantoni**
appesi ai lati col cavo. In cima, come nel disegno del proprietario, un **braccio orizzontale** nero con la fascia
rossa, la scritta «PUGNO» sui fianchi, «PUGNO FORTE» sulla punta e le luci sugli spigoli, che arriva **fin sopra la
pedana**. **Larga il doppio** (richiesta del proprietario): colonna e braccio larghi circa 1 m, pedana 1,8 m. In fondo al
braccio c'è l'**alloggiamento**, una cassa nera aperta sotto: **a riposo il pallone sta su, nascosto dentro**; **col
gettone scende** e resta a 1,66 m sopra la pedana, pronto per il colpo; colpito ruota all'indietro, la macchina misura
il colpo, poi il pallone torna su nell'alloggiamento. Come nel disegno del proprietario, il **perno è sulla punta**
dell'alloggiamento (lontano dalla colonna): a riposo il pallone è ripiegato su verso la colonna, col gettone scende in
avanti e pende sotto la punta, sopra la pedana; la lamiera dove si sta è davanti al pallone. Pallone su
`gioco_pugno_braccio` (origine nel perno, ruota attorno a X: +90° a riposo, 0° pronto). Foto di riferimento accanto in Blender
(`rif_pugno_1/2`, Dragon Punch e macchina da fiera, Wikimedia Commons CC BY-SA).

**Giochi a premio** (1 gettone per giocare, 5 gettoni nel vassoio della macchinetta del cambio a chi vince). **Tiro a segno** (piramidi di lattine, due fucili a tappi, bersagli
che scorrono `gioco_tiro_bersagli`), **pesca delle paperelle** (vasca ovale con l'acqua e l'isola, 16 paperelle a parte
`gioco_paperella_01…16` che girano, canne), **lancio degli anelli** (36 bottiglie colorate su quattro gradini, anelli sul
banco), **pugno forte** (colonnina rossa con la scala di LED, il sacco a parte `gioco_pugno_sacco` che si abbassa per
giocare). Bancarelle con lo stesso tetto a strisce dei chioschi, pupazzi di premio e gettoniera sul banco. Erba,
cespugli, alberi e aiuole sotto chioschi e bancarelle tolti.

## Città di mare attorno al parco e vialetto d'arrivo (scelte del proprietario)

Sui tre lati senza mare il parco è dentro una **città di mare** (raccolta `citta`): **cancellata** bianca attorno al
parco con le luci in cima ai pali, varco all'ingresso; **strade** a ovest, a est e a sud con le strisce e i
marciapiedi, **lampioni**; **palazzi da riviera** in prima fila (colori pastello, balconi di vetro, negozi illuminati
al piano terra con le tende, tetti piani col parapetto, insegne degli alberghi sui tetti: Hotel Miramare, Lido,
Sole…), altre tre file di palazzi dietro e **colline** lontane. **Lungomare e spiaggia continuano** anche fuori dal
parco. **Facciate vere** sui lati dei palazzi della prima fila che guardano il parco (richiesta del proprietario,
29 novembre; `blender/palazzi_facciate.py`, si rifà dal muro originale salvato in `citta_palazzi_originale`):
intonaco del colore del palazzo con le aperture vere, dietro ogni finestra una stanza profonda 1,8 m (metà accese:
calda o azzurrina come la TV, metà spente; si illuminano solo fondo e soffitto, la lampada), cornici bianche, vetri,
alcune ante aperte verso l'interno, persiane verdi aperte sul muro o chiuse, **balconi veri** (soletta di 1,1 m e
ringhiera a sbarre) al posto delle fasce di vetro. 428 finestre su 30 facciate; i dettagli in `citta_balconi`
(circa 72.000 facce, non alleggerito: le sbarre si romperebbero). Gli altri lati restano con la texture.
**Nomi delle attrazioni** sui tabelloni (`insegne_attrazioni`, `blender/insegne_attrazioni.py`): RUOTA PANORAMICA,
CALCINCULO, MONTAGNE RUSSE e AUTOSCONTRI sopra i cancelletti e AUTOSCONTRI grande sulla cornice del tetto, lettere
in rilievo Arial Black smussate, ognuna di un colore come l'insegna LUNAPARK (arcobaleno pastello, accese: sono luci
dell'insegna) con il bordo blu scuro dietro, da tutte e due le parti. **Regola del proprietario sulla luce**:
emettono luce solo sole e luci vere (lampade, LED, fari, insegne, display, vetrine, finestre accese); controllato su
tutti i materiali. Le insegne degli hotel (`citta_insegne`) sono lettere piene in rilievo fatte dal testo di Blender, luce calda
fissa (materiale `insegna_hotel`), e **non hanno la copia «lontana»**: la versione alleggerita al 22% rompeva le
lettere, e i palazzi sono sempre oltre i 45 m. Le facciate usano due texture disegnate da noi: `facciata` (finestre accese, spente o con la televisione,
tende, ringhiere) con `facciata_luci` che fa brillare la sera le finestre accese, e `vetrine` per i negozi; il colore
di ogni palazzo è nel colore dei vertici.

**Vialetto dalla Lobby** (a sud): piazzola d'arrivo con un **portale bianco** e l'insegna LED «LUNAPARK →» (chi viene
dalla Lobby compare qui, a (0, -132), guardando verso nord), poi un viale pavimentato largo 6 m e lungo 50 m (pavimento liscio come i vialetti del parco, col bordo che scende
fino al marciapiede) tra due **aiuole fiorite con le palme** e i **lampioni**, fino al piazzale dell'arco d'ingresso,
anche lui senza fasce, con due aiuole e palme negli angoli verso la città. Aiuole e palme stanno in `ingresso_giardini`
(palme e fiori copiati da `viali_alberi` e `viali_aiuole`). Terra e bordo delle aiuole con texture libere CC0 di
Poly Haven (richiesta del proprietario, 29 novembre: niente motivi di GIMP; scelte del proprietario): **pacciame**
(«Yellow Flower Mulch», di Dimitrios Savva) nel materiale `terra_aiuola` e **granito a lastre** («Granite Tile 03», di
Charlotte Baglioni) in `granito_bordo`, con colore, ruvidezza e normali a 1k in `blender/textures/pacciame_*.jpg` e
`granito_*.jpg`, a grandezza vera (2 m e 1,8 m). Il vialetto finisce dritto sulla linea dell'arco, senza il pezzo col
cordolo che entrava nel piazzale (richiesta del proprietario). Le aiuole non fermano chi cammina. Scelte fatte da
Claude con le proposte consigliate, perché il proprietario non ha scelto: da confermare. I lampioni della città stanno
sul marciapiede (due erano sulla strada, a y -90) e poggiano a terra.

Peso: tutto il Lunapark con la città supera il milione di triangoli; per il gioco andrà alleggerito (le cose lontane in
versione semplice).

## Gettoniere: attrazioni del Lunapark e porta della Zona Operativa

- **Gettoniera da luna park, per le attrazioni** (`blender/gettoniera_lunapark.blend`; la prima, industriale gialla e
  nera, è stata scartata: «non è una caserma»). Scelte del proprietario: **rosso e oro**, **cassetta con cupola**,
  **LED a pixel**, **niente scritte fisse** (tutto sul display); approvata. Piastra ad arco rosso scuro col bordo d'oro,
  cassetta rossa laccata (30 × 40 cm, spigoli tondi) con la cornice d'oro, cupola a spicchi rossi e oro con la fascia
  d'oro e la lampadina rossa in cima; display in alto (`display_gettoniera`, mappa `UVMap` da 0 a 1: lo disegna il
  gioco), placca cromata della fessura con l'**anello di luce** (`anello_fessura`: rosso chiusa, verde aperta) e la
  **fessura luminosa** (`fessura_luce`), coppetta cromata del resto. **LED a pixel** (`lucina`, mappa `lucina`: u =
  numero, v 0 cornice della cassetta, 1/3 bordo della piastra, 2/3 fascia della cupola), 123 in tutto. Circa 1.900
  facce. Il **gettone** è a parte, davanti alla fessura: il gioco lo fa scorrere dentro.
- **Messa alle attrazioni** («la gettoniera sta per aprire le porte delle attrazioni»): al posto delle vecchie
  piastrine cromate, sulla colonnina di sinistra degli ingressi di ruota, montagne russe, autoscontri e calcinculo
  (`<giostra>_gettoniera`, origine sulla faccia della colonnina a terra, la piastra piegata attorno alla colonnina
  tonda; mesh unica `gettoniera_lunapark`), ognuna col suo gettone (`<giostra>_gettone`, figlio). Il codice
  `public/personaggio/gettoniera.js` sa già fare display, anello, LED e gettone: servirà quando si scrive il Lunapark.
- **Porta della Zona Operativa** (correzione del proprietario: «non è come quella del luna park ma come quella dei
  cabinet, ed è sulla porta stessa»): la **porta delle monete dei cabinati** (piastra di metallo scuro, striscia
  cromata con la fessura che si illumina, tasto per riavere il gettone, serratura; copiata da `porta_monete_1` e
  `fessure_1` di `blender/cabinati.blend`) **sulla lastra della porta blindata**, a destra della scritta «ZO-01», con la
  fessura a 1,11 m: scorre con la porta quando si apre. `blender/gettoniera_zona.blend` → `models/gettoniera.glb`
  (origine a terra sulla faccia della lastra, davanti verso -Y, gettone a parte).
- **Come funziona** (`lobby3d.js`, `corridor.js`, scelte del proprietario): la porta della Zona **si apre solo col
  gettone** e resta aperta **finché chi ha pagato non passa** (se va via senza entrare si richiude dopo 20 s e il
  gettone è perso); **gli amici vedono tutto** (gettone che entra, porta che si apre) e **possono passare con lui,
  gratis**; **da dentro** il corridoio la porta si apre da sola. Il gettone si paga alla gettoniera, non più in fondo
  al corridoio. Gli altri lo sanno dalla posa (`zc`, che c'è finché la porta è aperta per chi ha pagato; `worker.js` la
  lascia passare). Provato nell'anteprima locale (`_prova-gettoniera.html`); da provare in due su staging.

## Porta del Lunapark nella sala giochi (29 novembre)

Scelte del proprietario: **vetri scorrevoli** (telaio bianco lucido con i LED tutto intorno, due ante di vetro col
bordo cromato e una striscia di LED dove si incontrano), **placca sul muro** a destra con il **pulsante a fungo
luminoso** e la freccia verso la porta, **insegna LUNAPARK come l'arco del parco** (lettere a LED che cambiano colore
una per una su una fascia bianca con due file di LED ai bordi). Si apre col pulsante, gratis: resta aperta 8 s e
finché qualcuno è sulla soglia; da dentro si apre da sola; gli amici vedono il pulsante premuto e la porta aperta
(`lb` nella posa per 8 s, `worker.js`). **Da fuori serve il pulsante** (scelta del proprietario, 30 novembre, analisi
Fable area 12, M12): prima si apriva da sola a chiunque arrivasse a 60 cm dai vetri, e `lb` non passava dal server.

Modello `blender/porta_lunapark.blend` → `models/porta_lunapark.glb`: `porta_telaio`, `porta_anta_sx/dx` (scorrono
di lato dentro il muro), `porta_insegna`, `porta_scritta` (uv `lucina`: u = lettera), `porta_placca`,
`porta_pulsante` (si schiaccia). Origine sul muro, lato sala giochi, al centro della porta (x -13,75 nella Lobby 3D;
vano 1,4 × 2,3 m; placca a x -12,55).

Dietro (`public/lobby3d/lunapark-door.js`): **vialetto all'aperto di sera**, 12 m verso nord, lastre chiare larghe
quanto la porta, prato a destra coi **lampioni** bianchi, **siepe alta** a sinistra (copre il corridoio della Zona) e più
bassa a destra, **festoni di lampadine** colorate che si accendono a rincorsa, cielo della sera e in fondo, al posto della siepe,
il **render dell'ingresso del parco** visto dalla piazzola d'arrivo tra i palazzi (portale «LUNAPARK →», vialetto con
palme e aiuole, arco, ruota e montagne russe): `public/lobby3d/models/ingresso_lunapark.webp`, fatto in
`blender/lunapark.blend` con la camera `ingresso_camera` (luce della sera, cielo trasparente così sopra si vede il
cielo del vialetto; da rifare quando cambia l'ingresso). Telaio bianco satinato e cromo delle ante opaco, senza ombre:
lucidi riflettevano il cielo stellato della sala e sullo stipite facevano una grana a puntini; siepi 2 cm dentro rispetto
allo stipite. La stanza si chiama «Lunapark».
In fondo il nero sale come nella Zona, la Lobby si spegne e si apre il Lunapark (`app.enterLunapark`; senza, per le
pagine di prova, compare «Il Lunapark arriva presto» e si torna un po' indietro).
