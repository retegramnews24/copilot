# Oggetti tipici delle piste (Blender)

Richiesta del proprietario (27 dicembre 2026): rifare in Blender, uno per volta, gli oggetti famosi che stanno sulle
piste vere di Binotto GT. Si guarda ognuno in Blender; se va bene si passa al prossimo. **Per ora solo Blender:** nel
gioco restano quelli fatti nel codice (`SIMBOLI` in `public/binotto-gt/particolari.js`, su `staging`).

L'ordine è una scelta di Claude: prima i più famosi e quelli che nel codice rendono peggio.

| N. | Oggetto | Pista | Stato |
| --- | --- | --- | --- |
| 1 | Toro di Spielberg con l'arco | Red Bull Ring | **approvato** (27 dicembre 2026) |
| 2 | Ruota panoramica | Suzuka | **approvata** (27 dicembre 2026) |
| 3 | Monumento a Senna al Tamburello | Imola | **approvato** (27 dicembre 2026) |
| 3 bis | Ruota panoramica dopo la curva 1 | Nordschleife | **approvata** (27 dicembre 2026) |
| 4 | Podio sospeso sulla corsia dei box | Monza | **approvato** (27 dicembre 2026) |
| 5 | Curva sopraelevata (un pezzo ripetibile) | Monza | **approvata** (27 dicembre 2026) |
| 6 | Casinò | Monaco | **approvato** (27 dicembre 2026) |
| 7 | Yacht e barche del porto | Monaco | **approvati** (27 dicembre 2026) |
| 8 | Biosfera dell'Expo 67 | Canada | **approvata** (27 dicembre 2026) |
| 9 | Castello di Nürburg | Nürburgring e Nordschleife | **approvato** (27 dicembre 2026) |
| 10 | The Wing, i box col tetto a lame | Silverstone | **approvata** (27 dicembre 2026) |
| 11 | Torre segnapunti | Barcellona | **approvata** (27 dicembre 2026) |
| 12 | Torri dell'acqua | Interlagos | **approvata** (27 dicembre 2026) |
| 13 | Barche a vela del lago di Albert Park | Melbourne | **approvata** (27 dicembre 2026) |
| 14 | Tribuna coperta del Raidillon | Spa | **approvata** (27 dicembre 2026) |
| 15 | Südtribüne del Motodrom | Hockenheim | **approvata** (27 dicembre 2026) |
| 16 | Ponte a forma di gomma | Le Mans | **approvato** (27 dicembre 2026), nel gioco (`lemans_build.py`, `ponte-lemans.blend`) |
| 17 | Palazzo dei box con la torre | Le Mans | **approvato** (27 dicembre 2026), nel gioco (`lemans_build.py`, `box-lemans.blend`) |
| 18 | Palazzo degli ospiti con la tettoia rotonda | Lusail | **approvato** (27 dicembre 2026), nel gioco (`lusail_build.py`, `palazzo-lusail.blend`) |
| 19 | Torre panoramica coi tubi rossi | Austin | **approvata** (27 dicembre 2026), nel gioco (`austin_build.py`, `torre-austin.blend`) |
| 20 | Tribuna centrale col tetto a pieghe | Fuji | **approvata** (27 dicembre 2026), nel gioco (`fuji_build.py`, `tribuna-fuji.blend`) |
| 21 | Monte Fuji e monti attorno | Fuji | **approvato** (27 dicembre 2026), nel gioco (`fuji_build.py`, `monte-fuji.blend`) |
| 22 | Tribuna centrale con le tende bianche | Bahrain | **approvata** (27 dicembre 2026), nel gioco (`bahrain_build.py`, `tribuna-bahrain.blend`) |
| 23 | Torre rotonda di Sakhir | Bahrain | **approvata** (27 dicembre 2026), nel gioco (`bahrain_build.py`, `torre-bahrain.blend`) |
| 24 | Palazzo dei box col podio rosso | Paul Ricard | **approvato** (27 dicembre 2026), nel gioco (`paulricard_build.py`, `box-paulricard.blend`) |
| 25 | Passerella col tricolore | Paul Ricard | **approvata** (27 dicembre 2026), nel gioco (`paulricard_build.py`, `passerella-paulricard.blend`) |
| 26 | Box con la torre rotonda | Brands Hatch | **approvato** (27 dicembre 2026), nel gioco (`brandshatch_build.py`, `box-brandshatch.blend`) |
| 27 | Palazzo bianco coi balconi | Brands Hatch | **approvato** (27 dicembre 2026), nel gioco (`brandshatch_build.py`, `palazzo-brandshatch.blend`) |
| 28 | Box con la palazzina a punta | Misano | **approvato** (27 dicembre 2026), nel gioco (`misano_build.py`, `box-misano.blend`) |
| 29 | Ponte pedonale bianco | Misano | **approvato** (27 dicembre 2026), nel gioco (`misano_build.py`, `ponte-misano.blend`) |
| 30 | Box e torre dell'orologio | Autodromo Binotto | **approvato** (27 dicembre 2026), nel gioco (`autodromo_build.py`, `box-autodromo.blend`) |
| 31 | Tribuna centrale | Autodromo Binotto | **approvato** (27 dicembre 2026), nel gioco (`autodromo_build.py`, `tribuna-autodromo.blend`) |
| 32 | Passerella ad arco | Autodromo Binotto | **approvato** (27 dicembre 2026), nel gioco (`autodromo_build.py`, `passerella-autodromo.blend`) |
| 33 | Statua di Birzebugia | Autodromo Binotto | **approvato** (27 dicembre 2026), nel gioco (`autodromo_build.py`, `gatta-autodromo.blend`) |
| 34 | Box col tetto curvo | Magny-Cours | **da approvare**, già nel gioco su `staging` in locale (`magnycours_build.py`, `box-magnycours.blend`) |
| 35 | Passerella sulla partenza | Magny-Cours | **da approvare**, già nel gioco su `staging` in locale (`magnycours_build.py`, `ponte-magnycours.blend`) |

**Lista chiusa il 27 dicembre 2026:** 16 oggetti su 16 approvati in Blender, e **versioni leggere pronte** (sotto, «Versioni
leggere»). Nel gioco non c'è ancora niente: il posto sulle piste si fa quando lo dice il proprietario.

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

- `blender/senna-imola.blend`, fatto da `blender/senna_imola_build.py`. La prima versione, fatta senza foto, è stata
  bocciata dal proprietario (viso sbagliato, mancava il casco): rifatto da capo **sulle foto vere** della statua di Stefano
  Pierotti (1997).
- **Come l'originale:** seduto sul bordo di un blocco di bronzo irregolare sopra una pietra scura, testa china, mani giunte,
  caviglie incrociate, tuta morbida col colletto aperto, stivaletti coi lacci, capelli ricci. Sul blocco: un altro Senna in
  piedi, di spalle, col casco in mano; il braccio alzato, l'abitacolo col pilota, la monoposto e il meccanico col berretto; la
  curva con la macchina spezzata e il casco nella conca; una faccia con la scritta.
- **Non fedele:** misure stimate a occhio (2,5 m in tutto); i rilievi sono semplificati; la scritta sono righe finte, perché
  nelle foto non si legge; il vaso di fiori (`omaggi`) è un pezzo a parte.
- Circa 105.000 triangoli: è il modello da guardare, nel gioco ne serve una versione da qualche migliaio.
- **Foto degli oggetti:** dalla sessione in cloud Wikipedia e i siti dei circuiti sono bloccati, ma le miniature dei video di
  YouTube (`i.ytimg.com`) si aprono: cercare lì prima di modellare. Non si salvano nel repo.

## 3 bis. Ruota panoramica alla Nordschleife

- `blender/ruota-nurburgring.blend`, fatto da `blender/ruota_nurburgring_build.py`. Richiesta del proprietario: riusare quella di
  Suzuka. Lo script **esegue quello di Suzuka** (senza toccare il suo file) e la veste come quella vera: se cambia la struttura di
  Suzuka cambia anche questa.
- **Sulle foto vere** (miniature di YouTube): è la ruota del luna park della 24 Ore. Tutta bianca, un raggio di luci colorate per
  cabina davanti e dietro, corona accesa, gondole aperte a otto lati col tettuccio e la stella di luci, insegna sul mozzo, gambe
  illuminate, ballatoio di servizio, biglietteria.
- Gira come quella di Suzuka: `ruota` attorno a Y, cabine sui loro perni; in Blender, Play. Le 24 gondole sono la stessa forma ripetuta.
- **Per il gioco:** le luci sono sei materiali (`led_verde`, `led_azzurro`, `led_blu`, `led_viola`, `led_bianco`, `led_caldo`):
  cambiando quelli si fanno i giochi di colore e si spengono di giorno. Circa 47.000 triangoli: serve la versione da lontano.
- **Non fedele:** misure e numero di cabine (50 m, 24) sono quelli di Suzuka, nessuna fonte trovata per questa; «NÜRBURGRING» e
  «RIESENRAD» al posto dell'insegna vera, che nelle foto non si legge; colori delle luci scelti tra quelli visti.
- **Posto:** dopo la curva 1, come dice il proprietario; il punto preciso si decide quando gli oggetti entrano nel gioco. Oggi alla
  Nordschleife nel gioco c'è solo il castello.
- In «Vista» piazzale, tendoni e un pezzo di pista: non si esportano.

## 4. Podio sospeso di Monza

- `blender/podio-monza.blend`, fatto da `blender/podio_monza_build.py`, **sulle foto vere** (miniature di YouTube, da sotto,
  da vicino e dall'alto).
- **Come l'originale:** disco d'acciaio su una colonna sola piantata nel muretto, grosso tubo ad anello tutto attorno, travi a
  raggiera sotto, ringhiera coi montanti inclinati, passerella sopra la corsia dei box con lo striscione, tre aste con le
  bandiere, fondale tra due torri bianche sotto la volta (l'allestimento del 2015-2017), fascia nera coi tricolori e fioriere.
- **Il fondale non guarda la tribuna:** guarda lungo il rettilineo, girato di 25 gradi verso la pista.
- Due raccolte: «Struttura» (c'è tutto l'anno) e «Allestimento gran premio» (si può spegnere). Pista verso -Y, box verso +Y,
  origine ai piedi della colonna. In «Vista» pista, muretto, box e due persone di 1,75 m: non si esportano.
- **Non fedele:** misure stimate a occhio (disco 12 m, pavimento a 6 m, passerella lunga circa 12 m); al posto dei marchi ci
  sono scritte «Monza» e «Gran Premio d'Italia»; bandiere dei vincitori a scelta.
- Nel gioco: la passerella va accorciata o allungata fino alla parete dei box della pista (`Y_BOX` nello script). Sotto
  restano più di 5 m liberi. Circa 29.000 triangoli: ne serve una versione leggera per quando è lontano.

## 5. Curva sopraelevata di Monza

- `blender/sopraelevata-monza.blend`, fatto da `blender/sopraelevata_monza_build.py`, **sulle foto vere** (miniature di
  YouTube). È solo scenario, **non si percorre** (il proprietario è d'accordo): si vede dove la pista le passa sotto e tra
  gli alberi.
- **A pezzi:** ognuno copre 4,5 gradi (24,2 m sul bordo interno, raggio 308 m, lo stesso arco che c'è già nel gioco). Due
  pezzi pieni da alternare, `pieno_a` e `pieno_b`, e quattro di attacco, da piatto a pendenza piena. Curva di 180 gradi: 4
  attacchi, 32 pieni, 4 attacchi specchiati. Lo script controlla che i bordi combacino.
- **Come l'originale:** profilo sempre più ripido fino a 38,69 gradi (cifra letta in un video sulla vecchia pista), lastroni di
  cemento con crepe, rappezzi, muschio e colate scure, riga arancione consumata, guardrail sul ciglio su paletti corti,
  foglie secche al piede.
- **Non fedele:** larghezza (12,5 m) e altezza del ciglio (4,45 m) stimate; **retro coi pilastri ricostruito senza foto**: si sa
  solo che la pista del 1955 sta su strutture in cemento armato.
- **Nel gioco oggi** il profilo fatto nel codice (`0,06 × d²` in `particolari.js`) arriva a circa 54 gradi: più ripido del vero.
  Da correggere quando entra questo modello. Il ponte sul Serraglio non è compreso.
- Circa 8.500 triangoli per pezzo, 40 pezzi con le stesse 6 forme: da disegnare come copie, con una versione leggera per quando
  sono lontani. In «Vista» la curva intera montata, prato, alberi e due persone: non si esportano.

## 6. Casinò di Monaco

- `blender/casino-monaco.blend`, fatto da `blender/casino_monaco_build.py`, **sulle foto vere** (miniature di YouTube: facciata
  sulla piazza, ingresso, tetti dall'alto, lato del mare).
- **Lato piazza (-Y):** corpo centrale con tre porte di legno, pensilina di ferro e vetro con la scritta «Casino Monte-Carlo»,
  gradinata tonda, due statue nelle nicchie, orologio con gli angeli di bronzo, due torrette con la cupola di maiolica, tetto a
  rombi colorati, abbaini, balconi.
- **Lato mare (+Y), l'opera:** tre arconi coi telai rossi, tre occhi tondi, cupolone di rame con la cresta, due torri belvedere.
- **Non fedele:** misure stimate dalle foto (largo 36 m, lungo 63 m, cupole sulla piazza a 21 m, torri dell'opera a 29 m, più le
  punte); statue e stemmi semplificati; fianchi e tetti di mezzo a grandi linee; **manca l'ala bassa a sinistra** guardando la
  facciata; niente prove sull'interno, che è vuoto.
- **Nel gioco oggi** ci sono solo due torri semplici (`monaco` in `particolari.js`). Quando entra: controllare che ci stia tra la
  strada e le case vere, togliere le due torri. Oltre 100.000 triangoli: serve una versione leggera.
- In «Vista» piazza, mare, palme, lampioni e due persone: non si esportano.

## 7. Yacht e barche del porto di Monaco

- `blender/barche-monaco.blend`, fatto da `blender/barche_monaco_build.py`, **sulle foto vere** (miniature di YouTube: porto di
  Monaco, giorni del Gran Premio, profili e poppe di yacht da 24 a 50 m).
- **Sette modelli**, ognuno in una sua raccolta: superyacht bianco 50 m, superyacht blu 38 m, motoryacht 24 m, cabinato grigio
  12 m, motoscafo di mogano 8 m, barca a vela 14 m, gommone 5 m. Da circa 1.200 a 13.500 triangoli.
- Origine in mezzo alla barca **a pelo d'acqua**, prua verso -Y. Nel file sono spostate all'ormeggio: per esportarle si rimette
  la posizione a zero.
- **Non fedele:** non copiano uno yacht preciso, sono tipi generici con le forme viste nelle foto; nomi sulle poppe inventati
  (Binottina, Lady Sbinno, Gruviera, Gina); interni vuoti dietro i vetri scuri; il superyacht blu ha lo stesso scafo del bianco,
  più piccolo e con i ponti alti diversi.
- **Nel gioco oggi** le barche sono scafi semplici (`barca` in `particolari.js`), da 6 a 56 m, sparse a decine: servono versioni
  leggere e copie ripetute (stesso modello disegnato più volte), non un modello intero per ogni barca.
- In «Vista» acqua, banchina, bitte, cime, passerelle e tre persone: non si esportano.

## 8. Biosfera di Montréal

- `blender/biosfera-montreal.blend`, fatto da `blender/biosfera_montreal_build.py`, **sulle foto vere** (miniature di YouTube:
  dal laghetto, dal drone, dall'alto, da sotto).
- **La cupola** è alta 62 m e larga 76, le misure vere, ed è costruita come l'originale: triangoli fuori, esagoni dentro, aste a
  stella tra le due reti. È aperta com'è oggi: i pannelli trasparenti del 1967 bruciarono nel 1976.
- **Dentro:** piattaforma lunga a 27 m con tettoia di lamelle e tamburo tondo, piattaforme quadrate a 28 e 33 m, piattaforma bassa
  verso l'ingresso, torre di vetro, torre degli ascensori, scale, museo a terra. Fuori: passerella d'ingresso e corpi bassi.
- **Non fedele:** numero delle divisioni (16 per lato) e spessore dei tubi stimati; piattaforme e altezze interne stimate dalle foto;
  il fondo della cupola è tagliato di netto a terra.
- **Nel gioco oggi** c'è una sfera a fili col velo azzurro (`particolari.js`, circuito del Canada). Circa 180.000 triangoli, quasi
  tutti nelle aste. La cupola è divisa in tre oggetti: da lontano basta `cupola_triangoli` (40.000), o le sue linee.
- In «Vista» prato, laghetto, alberi e persone: non si esportano.

## 9. Castello di Nürburg

- `blender/castello-nuerburg.blend`, fatto da `blender/castello_nuerburg_build.py`, **sulle foto vere** (miniature di YouTube, molte
  dal drone). La **pianta è ricalcata da una foto dall'alto**: mura, sei torri tonde, mastio e muri interni sono al loro posto.
- **Mastio** tondo alto 25 m (misura vera) con la terrazza, il parapetto e il pennone; torri col cappello a cono d'ardesia; cappella
  alta e rotta sulla punta, con le cimase d'ardesia e la roccia sotto; ala lunga coi muri interni; casa col tetto d'ardesia;
  portone a due archi (uno cieco); muro basso lungo la strada che sale.
- **Lato del paese verso -Y**: è la vista delle cartoline. Le mura scendono fino a 9 m sotto lo zero, per infilarsi nella collina.
- **Non fedele:** la scala della pianta è stimata dal mastio (circa 10 m di diametro), quindi anche la lunghezza (circa 80 m senza il
  recinto della strada); altezze dei muri e forma delle rotture stimate; ponteggi dei restauri non fatti.
- **Pietre senza immagini**: ogni pietra è una faccia col suo colore nei vertici (`Col`).
- **Nel gioco oggi** è fatto di cilindri e scatole (`castello` in `particolari.js`), col mastio alto 34 m: nel vero sono 25. Circa
  195.000 triangoli: da lontano serve una versione leggera, con meno pietre (`riga` e `lungo` più grandi nello script).
- In «Vista» collina, bosco e tre persone: non si esportano.

## 10. The Wing, i box di Silverstone

- `blender/wing-silverstone.blend`, fatto da `blender/wing_silverstone_build.py`, **sulle foto vere** (miniature di YouTube).
- **Tetto piegato** lungo 390 m col bordo bianco e il filo rosso sotto; la **punta** dalla parte di Club, alta 30 m, col sottotetto
  chiaro; il colmo grande con la vetrata e la scritta SILVERSTONE; il traliccio rosso e bianco.
- **41 box** numerati (1 dalla parte della punta), aperti e illuminati dentro, qualcuno con la serranda giù; fascia chiara, terrazza,
  vetrate davanti e dietro; schermo inclinato col podio; scala rossa; in fondo, dalla parte opposta, muro rosso e scala tra due ali.
- **Facciata dei box verso -Y**, punta a +X.
- **Non fedele:** la lunghezza vera è 390 m secondo il BRDC (360 secondo gli architetti); i 30 m di altezza vengono da una fonte sola;
  larghezza, altezze dei piani e posizione delle pieghe del tetto sono stimate dalle foto. L'immagine sullo schermo è inventata e senza
  marchi. Il ponte sulla pista e l'albergo di fronte non ci sono.
- **Nel gioco oggi** sono cinque lame bianche sopra i box (`silverstone` in `particolari.js`): da sostituire insieme all'edificio
  dei box sotto. Circa 23.000 triangoli: leggero.
- In «Vista» pista, muretto, piazzale e persone: non si esportano.

## 11. Torre segnapunti di Barcellona

- `blender/torre-barcellona.blend`, fatto da `blender/torre_barcellona_build.py`, **sulle foto vere** (miniature di YouTube, prese
  dalle tribune di fronte). È la torre **com'è oggi**; fino a qualche anno fa aveva numeri a puntini, «VOLTA» e pannelli separati.
- Pilastro scuro, **colonna** con OVERALL e le 10 posizioni, **testa** più larga con pannello rosso del circuito, video, temperatura e
  ora. Si legge **da tutte e due le parti** del rettilineo; sui fianchi scacchi, tracciato e «Circuit de Barcelona-Catalunya».
- Il disegno della pista è il tracciato vero, preso dal gioco (`public/simulator/geometry.js`).
- **Facce verso -Y e +Y**, fianchi verso +X e -X.
- **Pronta per la classifica vera**: ogni numero, sigla, ora è un oggetto a parte (`posto_01_davanti`, `sigla_01_dietro`,
  `ora_davanti`…). Le sigle adesso sono inventate (BIN, SBI, GAT…).
- **Non fedele:** altezza circa 30 m, stimata dalle auto accanto (nessuna fonte trovata); al posto dello sponsor c'è il pannello rosso
  del circuito; scalette, ringhiera e retro delle casse immaginati.
- **Nel gioco oggi** è un palo di 40 m a fasce rosse e gialle (`barcellona` in `particolari.js`): quella vera è nera. Circa 9.000
  triangoli: leggera.
- In «Vista» pista, uscita dei box, auto di 5 m e persone: non si esportano.

## 12. Torri dell'acqua di Interlagos

- `blender/torri-acqua-interlagos.blend`, fatto da `blender/torri_acqua_interlagos_build.py`, **sulle foto vere** (miniature di
  YouTube, riprese dal drone sopra la torre e dalla pista).
- **Torre azzurra** (raccolta a parte, all'origine): il grande fungo dell'acquedotto, oltre il viale accanto alla pista, che si vede
  sopra gli alberi. Fusto con i giunti del cemento, piatto largo 19 m, tetto grigio macchiato, torretta con le aperture, ringhiera,
  antenna rossa e bianca, tubo verde che sale accanto.
- **Vasche**: i due serbatoi rotondi e bassi ai suoi piedi, pareti blu e coperchio chiaro.
- **Torre beige**: il cilindro semplice vicino alla pista, con la scala a gabbia; ha la sua origine a terra, si mette dove serve.
- **Pista verso -Y.**
- **Non fedele:** misure stimate dalle auto accanto (bordo del piatto a 35 m, 46 con l'antenna; torre beige 16 m; vasche larghe 34 m),
  nessuna fonte trovata; al posto del marchio dell'acquedotto c'è una goccia bianca inventata; che la torre beige sia dell'acqua si
  deduce dalla forma; il suo posto nel file e la terza vasca, scura e più lontana, non sono fedeli (la terza non c'è).
- **Nel gioco oggi** sono due torri uguali, bianche col tetto blu (`interlagos` in `particolari.js`). Circa 8.600 triangoli il fungo,
  3.100 le vasche, 3.900 la torre beige: leggere.
- In «Vista» pista, viale, alberi, auto e persone: non si esportano.

## 13. Barche a vela di Albert Park, Melbourne

- `blender/vele-melbourne.blend`, fatto da `blender/vele_melbourne_build.py`, **sulle foto vere** delle regate dei due circoli del
  lago (miniature di YouTube). La barca a vela di Monaco non si è riusata: è uno yacht di 14 m con le vele chiuse; qui sono
  barchette da regata di 2-4 m a vele alzate.
- **Sette barche**, una raccolta per una: singola bianca (4,2 m), rossa con lo spinnaker giallo (3,3), verde a due con lo spinnaker
  grigio (3,8), le due della scuola, gialla e turchese (3,6), quella dei bambini con la vela quadra e la pertica (2,3), quella di
  legno blu (3,8). Undici persone, sedute sul bordo sopravvento.
- **Prua verso -Y, z = 0 sul pelo dell'acqua, vento da -X.** Lo scafo è il padre: girando o inclinando quello si muove tutto. Vele,
  segni, spinnaker ed equipaggio sono oggetti a parte (si possono spegnere o ricolorare).
- **Non fedele:** misure delle classi a memoria e dalle foto; numeri sulle vele e «BIN» inventati, senza marchi né nomi di barche.
- **Nel gioco oggi** sono 34 scafi con un triangolo di vela (`melbourne` in `particolari.js`). Da 2.500 a 4.500 triangoli l'una, circa
  23.000 tutte: per 34 barche conviene ripetere queste sette (instancing) e una versione leggera da lontano.
- In «Vista» acqua, scie, riva con le palme e città: non si esportano.

## 14. Tribuna coperta del Raidillon, Spa

- `blender/tribuna-raidillon.blend`, fatto da `blender/tribuna_raidillon_build.py`. Simbolo scelto da Claude guardando le foto: sta
  sopra la curva più famosa e si vede arrivando dall'Eau Rouge. È del 2022: le piste con la vecchia Spa non la avevano.
- **Sulle foto vere** (miniature di YouTube): cemento chiaro, trave inclinata in vista sul fianco, tetto grigio con le costole bianche
  e la punta sottile verso la pista, sottotetto a doghe con le lampade, finestre in alto, balconata coi salotti a vetri, portici
  solo a valle (a monte li copre la roccia), colonne sottili dietro.
- Gradinata verso -Y, estremità a valle verso -X; `z = 0` è il piano dei portici, origine al centro della prima fila. Sei settori
  A-F, i due in fondo da 20 posti per fila e gli altri da 45 (guida ai posti di oversteer48.com).
- **Raccolte:** «Tribuna» (circa 24.000 triangoli) e «Pubblico» (circa 33.000), che si può spegnere o sostituire con figure piatte.
- **Non fedele:** lunghezza (circa 121 m) e altezza (23 m) stimate dalle foto; 4.784 posti contro i 4.104 dichiarati, perché il
  numero di file è stimato; niente cartelloni con i marchi.
- **Nel gioco oggi** Spa ha solo il bosco e le tribune comuni. Il terreno del gioco ha già la salita vera: la tribuna va appoggiata lì,
  col piano dei portici più alto della pista a valle.
- In «Vista» la salita, le bande colorate, la roccia e il bosco: indicativi, non si esportano.

## 15. Südtribüne del Motodrom, Hockenheim

- `blender/tribuna-hockenheim.blend`, fatto da `blender/tribuna_hockenheim_build.py`. Simbolo scelto da Claude guardando le foto: è
  l'edificio più grande del circuito e si vede da quasi tutto il Motodrom.
- **Sulle foto vere** (miniature di YouTube): gradoni bassi curvi a settori colorati scoloriti dal sole, tribuna alta coi sedili blu
  e la fascia bianca, cubo di vetro verde al centro, palchi a vetri e terrazza, cupola argentata che passa sopra e scende dietro
  fin quasi a terra, archi e tralicci bianchi sui fianchi, due torri delle scale di cemento coi ballatoi.
- **Da non confondere** con la tribuna Mercedes al tornante: simile, ma dietro ha le lettere G, H, J.
- **È curva**: abbraccia la curva sud, raggio 78 m al muretto. Pista verso -Y, `z = 0` a terra, origine al centro del muretto davanti.
- **Raccolte:** «Tribuna alta» (circa 31.000 triangoli), «Gradoni» (circa 41.000), «Pubblico» (circa 18.000, si può spegnere).
- **Non fedele:** misure stimate dalle foto (alta 35 m, larga circa 120 m con le torri, gradoni circa 170 m); la scheda del circuito
  non è raggiungibile da qui. Raggio della curva scelto, ordine dei colori indicativo, retro visto solo dall'alto e da lontano.
- **Per il gioco:** la curva va adattata al raggio vero della pista (`R0` nello script); da lontano sedili come colore piatto.
- **Nel gioco oggi** Hockenheim ha solo le tribune comuni.
- In «Vista» la curva sud, il prato e i pini: indicativi, non si esportano.

## 18. Palazzo degli ospiti di Lusail

- `blender/palazzo-lusail.blend`, fatto da `blender/lusail_build.py`: base a doghe, terrazza coi pilastri, vetrata, terrazza alta e
  tettoia bianca rotonda retta da alberi d'acciaio, con le lastre a rami sotto.
- **Misure:** tettoia 60 m (dalle notizie), pianta 52 × 54 m e posto (dalla mappa). Piani e altezza (27,8 m) in proporzione da
  una foto sola; **il retro è inventato uguale al davanti**. Al posto dello sponsor la scritta del circolo.
- 7.364 triangoli, da lontano 3.664, 61 KB.

## 19. Torre panoramica di Austin

- `blender/torre-austin.blend`, fatto da `blender/austin_build.py`: scala a otto lati, piattaforma, velo di 19 tubi rossi che scende e
  diventa la tettoia del palco.
- **Misure:** altezza 76,5 m (251 piedi, dagli architetti); posto e pianta di velo e tettoia dalla foto aerea a 15 cm. Piani,
  raggi e altezza della tettoia in proporzione da tre foto da terra. La scritta è del circolo.
- 8.303 triangoli, da lontano 5.040, 89 KB.

## 20. Tribuna centrale di Fuji

- `blender/tribuna-fuji.blend`, fatto da `blender/fuji_build.py`: gradinata lunga con il tetto bianco a pieghe.
- **Misurato** col laser del 2019: posto, gradinata, 37 punte del tetto (una ogni 9,9 m), altezza da 24,4 a 27,5 m.
- **A regola:** colonne, parapetti, parete dietro e fascia. La scritta è del circolo; nel gioco la copre una targa col nome della pista.
- 2.975 triangoli, 24 KB.

## 21. Monte Fuji

- `blender/monte-fuji.blend`, fatto da `blender/fuji_build.py` coi numeri di `fuji_monti.json` (`scripts/fuji.py monti`): una striscia
  tutt'intorno con il Fuji (18,2 km, cima 10,1° sopra l'orizzonte) e gli altri monti.
- **Misurato** dalle quote giapponesi (GSI): profilo e ombre. **A occhio:** neve, boschi e foschia.
- Nel gioco segue la visuale (`orizzonte: true` in `oggetti-posti.js`), senza nebbia; i colori hanno già la luce dentro.
- 7.680 triangoli, 26 KB. Rilanciando `fuji_build.py` il `.glb` torna non compresso: ripassarlo con `gltf-transform draco`.

## 22. Tribuna centrale di Bahrain

- `blender/tribuna-bahrain.blend`, fatto da `blender/bahrain_build.py`: gradinata sotto otto tende bianche, ognuna con una torretta aperta.
- **Misurato** su due foto dal satellite a 1 m (le altezze dalle ombre, circa 2 m di scarto): posto, 358 x 32 m, una tenda ogni 45,5 m, bordo
  del tetto a 19 m, torrette di 8 m di lato alte 37 m, tre onde sul bordo per tenda.
- **A occhio:** forma delle tende tra bordo e torretta, gradinata, colonne e colori sotto il tetto (dall'alto non si vedono). La scritta è del circolo.
- 7.241 triangoli, 57 KB.

## 23. Torre di Sakhir

- `blender/torre-bahrain.blend`, fatto da `blender/bahrain_build.py`: torre rotonda con la corona a punte e le strisce di luce.
- **Misurato** sulle stesse due foto: posto (pochi metri di scarto), corona larga 38 m a 32 m da terra, 12 punte, cortile in cima largo 22 m.
- **A occhio, dalle descrizioni scritte** (foto libere da terra non se ne sono potute aprire): nove piani, balconi che si allargano salendo, vetri,
  costole, ingresso. Le strisce azzurre stanno al posto degli schermi veri. La scritta è del circolo.
- 9.951 triangoli, da lontano 4.719, 81 KB. Di notte le strisce restano accese (materiale `led_torre`).

## 24. Palazzo dei box di Paul Ricard

- `blender/box-paulricard.blend`, fatto da `blender/paulricard_build.py`: il palazzo lungo col tetto in cotto, la terrazza e il podio rosso,
  più l'ala nuova verso la curva 1.
- **Misurato** su laser e foto dell'IGN (circa mezzo metro di scarto): posto, pianta e altezze. Il palazzo lungo **non è parallelo alla
  pista**: per questo in `oggetti-posti.js` ha un contorno a punti (`spigoli`) e non una `pianta` rettangolare.
- **A occhio:** portoni, vetrate, parapetti, ombrelloni. Le scritte sono del circolo.
- 5.444 triangoli, da lontano 2.886, 32 KB.

## 25. Passerella di Paul Ricard

- `blender/passerella-paulricard.blend`, stesso script; nel gioco due volte, a 296 e 438 m dal traguardo. La terza (2.792 m) è quella della mappa.
- **Misurato** (laser): lunghezza, larghezza, altezza. **A occhio:** traliccio, scale e pannello bianco, rosso e blu.
- 1.500 triangoli, 13 KB.

## 26. Box e torre rotonda di Brands Hatch

- `blender/box-brandshatch.blend`, fatto da `blender/brandshatch_build.py`: i box bassi e curvi, il tetto che scende a gradini, il pezzo a due
  piani e la torre coi vetri e la corona rossa, rifatta sulla foto data dal proprietario (la foto non è nel repo).
- **Misurato** (laser, circa mezzo metro): posto, curva della facciata, gradini e altezze. Alzato di 1,9 m (`docs/binotto-gt.md`).
- **A occhio:** portoni, vetri, fasce, ringhiera, bandiere; il giro della torre viene dai pochi punti laser che la toccano. Le scritte sono del
  circolo.
- 7.718 triangoli, da lontano 3.710.

## 27. Palazzo bianco coi balconi di Brands Hatch

- `blender/palazzo-brandshatch.blend`, stesso script: due blocchi di quattro piani a sinistra dopo il traguardo, la palazzina bassa e il
  terrapieno coi gradoni.
- **Misurato** (laser): pianta, altezze, cabine sul tetto. **A occhio:** balconi, vetrate, fascia rossa, gradoni.
- 1.328 triangoli, da lontano 1.116.

## 28. Box di Misano, con la palazzina a punta

- `blender/box-misano.blend`, fatto da `blender/misano_build.py`: la palazzina nera a cuneo verso l'ultima curva, la terrazza coi travi
  bianchi, i box vecchi con la vetrata inclinata, il piano in più al traguardo, i tetti grigio, verde acqua e crema.
- **Misurato** (foto a 20 cm, circa mezzo metro): pianta di ogni corpo, travi, torrette, scale sul retro, colori dei tetti. **Dalle ombre**
  (un metro o due): altezze. Nella foto i tetti pendono di 1 o 2 m, quindi anche il posto vale un metro o due.
- **A occhio:** portoni, vetrate, lamelle, ringhiere, impianti, podio. Le scritte sono del circolo.
- 6.727 triangoli, da lontano 2.815.

## 29. Ponte pedonale bianco di Misano

- `blender/ponte-misano.blend`, stesso script: 170 m, scavalca il rettilineo d'arrivo a 136 m e, dopo una piega, la pista che torna indietro
  a 1.410 m. Prende il posto delle due passerelle della mappa.
- **Misurato** (foto): percorso, pieghe, larghezza (3,9 m), scale. **Dalle ombre:** altezza (il bordo sopra a circa 8 m). **A occhio:** pannelli,
  pile (messe fuori dalle barriere del gioco), pendenza delle scale, pannello verde col nome del circolo.
- 6.495 triangoli, da lontano 1.419.

## 30. Box e torre dell'orologio dell'Autodromo Binotto

- `blender/box-autodromo.blend`, fatto da `blender/autodromo_build.py`: 28 box numerati, terrazza col podio e la scritta «BINOTTOLAND»,
  insegna «AUTODROMO BINOTTO» sul tetto, torre della direzione gara con l'orologio. Tutto inventato.
- 6.968 triangoli, da lontano 2.212.

## 31. Tribuna centrale dell'Autodromo Binotto

- `blender/tribuna-autodromo.blend`, stesso script: 172 m, archi in pietra, seggiolini oro, rossi e neri, pubblico, tetto a onde.
- 7.128 triangoli, da lontano 2.598.

## 32. Passerella ad arco dell'Autodromo Binotto

- `blender/passerella-autodromo.blend`, stesso script: arco di legno sopra la pista a 836 m, due torrette, striscione «BINOTTOLAND».
- 2.622 triangoli.

## 33. Statua di Birzebugia

- `blender/gatta-autodromo.blend`, stesso script: la gatta del circolo (`birzebugia_blocchi.blend`) seduta, alta 24 m, col nome sul
  basamento. Sta dietro il tornante: la si ha davanti per tutta la discesa.
- 8.154 triangoli, da lontano 2.599.
## 34. Box di Magny-Cours, col tetto curvo

- `blender/box-magnycours.blend`, fatto da `blender/magnycours_build.py`: la lunga vetrata verde inclinata sopra i box, i tetti curvi grigi, la
  torre in fondo verso l'ultima curva, le ali sul retro.
- **Misurato** (laser e foto a 20 cm, mezzo metro): pianta, altezze e curva di ogni tetto. **A occhio**, dalle foto dei briefing: portoni,
  pilastri, vetrate, tralicci, lamiere. Le scritte sono del circolo.
- 8.140 triangoli, da lontano 2.344.

## 35. Passerella sulla partenza di Magny-Cours

- `blender/ponte-magnycours.blend`, stesso script: scavalca pista e corsia dei box a 202 m dal traguardo, chiusa di lamiera grigia, coi
  semafori sotto. Prende il posto di quella della mappa.
- **Misurato** (laser e foto): posto, lunghezza, larghezza, altezza. **A occhio:** lamiere, pile, scala, semafori. Nome della pista e tondi con
  la «B» al posto delle pubblicità.
- 1.272 triangoli, da lontano 1.213.

## Versioni leggere (vicino e lontano)

Pronte il 27 dicembre 2026, provate col caricatore del gioco e **messe nelle piste lo stesso giorno** (sotto, «Sulle
piste»). I file sono `anteprima/_prova-oggetto-<nome>.glb`, copiati in `public/binotto-gt/models/<nome>.glb`: se se ne rifà uno, va
copiato di nuovo.
Per guardarli: `node scripts/anteprima.mjs` e poi `/_prova-oggetti-piste.html` (vicino, lontano, automatico, notte).

| Oggetto | In Blender | Vicino | Lontano | Disegni | File |
| --- | ---: | ---: | ---: | ---: | ---: |
| toro | 29.584 | 23.610 | 1.598 | 2 | 187 KB |
| ruota-suzuka | 43.360 | 23.085 | 10.082 | 77 | 173 KB |
| ruota-nurburgring | 47.405 | 24.030 | 10.873 | 84 | 157 KB |
| senna | 105.200 | 8.994 | 2.592 | 2 | 136 KB |
| podio-monza | 29.372 | 15.497 | 6.053 | 2 | 126 KB |
| sopraelevata-monza (6 moduli) | 47.924 | 21.467 | 17.277 | 2 per modulo | 309 KB |
| casino-monaco | 100.171 | 66.087 | 8.986 | 4 | 450 KB |
| barche-monaco (7) | 51.430 | 22.483 | 4.504 | 2-3 per barca | 239 KB |
| biosfera | 179.608 | 50.272 | 11.802 | 3 | 399 KB |
| castello | 193.497 | 26.171 | 8.051 | 2 | 262 KB |
| wing | 22.719 | 22.715 | 13.819 | 4 | 153 KB |
| torre-barcellona | 8.884 | 7.496 | 2.593 | 3 | 59 KB |
| torri-interlagos (3) | 15.585 | 6.721 | 1.577 | 2 per torre | 71 KB |
| vele-melbourne (7) | 23.018 | 9.385 | 1.887 | 2-3 per barca | 119 KB |
| tribuna-spa | 57.175 | 13.241 | 4.736 | 4 | 74 KB |
| tribuna-hockenheim | 90.832 | 31.462 | 9.702 | 4 | 197 KB |

I numeri sono triangoli; per i gruppi è la somma di tutti i pezzi.

- **Nomi:** ogni file ha `<oggetto>_vicino` e `<oggetto>_lontano`, da mettere in un `THREE.LOD`. Le distanze del cambio provate
  stanno nell'elenco `OGGETTI` della pagina.
- **Gruppi** (barche, vele, torri di Interlagos, moduli della sopraelevata): una coppia per pezzo. La forma ha l'origine nel
  pezzo, salvo le torri di Interlagos che tengono le posizioni reciproche.
- **Ruote:** `ruota_*` gira sul mozzo (asse z), i figli `cabina_*` girano al contrario e restano dritti (`gira()` nella pagina).
  Le cabine uguali hanno la stessa forma: nel gioco conviene disegnarle come copie (`InstancedMesh`), ora sono un disegno l'una.
- **Colori:** nei vertici, con pochi materiali (`tinta`, `lucido`, `metallo`, `vetro`, `schermo`; `schermo` non prende ombre e resta
  acceso di notte). I LED della ruota del Nürburgring sono a parte.
- **Da sapere:** nel castello leggero le pietre sono 3 volte e mezzo più grandi (9 da lontano); la Biosfera perde le aste sottili
  tra i due strati e da lontano è una sfera velata; le tribune hanno il pubblico a cartoncini; la sopraelevata cala poco da
  lontano perché deve tenere la curva. Il castello sta su un colle: le mura scendono sotto `z = 0`.
- **Rifarle:** `python blender/oggetti_piste_leggeri.py [nomi]` (Blender come modulo `bpy`; le ricette sono in cima), poi per ogni
  file `gltf-transform draco dentro.glb fuori.glb --quantize-position 16 --quantize-normal 10`. I 16 bit servono: coi 14 di
  `comprimi-modelli.mjs` The Wing (390 m) avrebbe scalini di 2 cm e le scritte sfarfallerebbero.

## Sulle piste (27 dicembre 2026, richiesta del proprietario: «Metti sulle piste»)

- **Codice:** `public/binotto-gt/oggetti-posti.js` (dove stanno, che cosa tolgono dalla mappa) e `oggetti.js` (li carica e li
  disegna: solo quelli della pista aperta). Le forme semplici di prima in `particolari.js` non ci sono più; le note «Nel gioco oggi»
  qui sopra raccontano com'era prima. Urti e guida non cambiano.
- **Posti:** Casinò, Wing e vasche di Interlagos combaciano con gli edifici della mappa e ne prendono il posto. Podio di Monza dietro
  la barriera, coi box arretrati di 7 m; la sopraelevata fa le due curve e passa sopra la pista al Serraglio. Senna dentro il
  Tamburello; torre di Barcellona a 290 m dal traguardo; tribuna di Spa a sinistra in cima al Raidillon; Südtribüne attorno alla
  curva sud al posto delle tribune comuni; 134 barche a Monaco al massimo e 34 vele a Melbourne, ripetute.
- **Ruota della Nordschleife:** a destra subito dopo la curva 1, su Nordschleife e Nürburgring intero (a sinistra passa la pista del
  Gran Premio).
- **Scelti a occhio:** Senna, torre di Barcellona, tribuna di Spa, ruota della Nordschleife, torre beige, da che parte guarda la Biosfera.
- **Castello:** dal Nürburgring GP e dalla Nordschleife è lontano e nella foschia, quindi si vede poco o niente.
- **Prove:** `tests/binotto-gt-oggetti.test.mjs` (niente sulla strada né sopra le case) e `anteprima/_prova-gt-oggetti.html?pista=monaco&n=0`.
