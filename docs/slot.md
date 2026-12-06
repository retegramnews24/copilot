# Slot machine della sala giochi (Lobby 3D)

## Decisioni del proprietario (28 novembre 2026)

- **Tre slot machine** nella sala giochi, sulla parete con la scritta al neon «ARCADE» (x -19), nello spazio vuoto
  tra il quadro di Binottoland (z 3,25) e il flipper Grand Prix (z -3): in fila, contro la parete, girate verso la
  sala.
- **Posto dal 6 dicembre 2026** (scelto dal proprietario in `blender/sala-giochi.blend`; i flipper sono andati sul
  muro di fondo): sulla stessa parete, il dietro a 3 cm dal muro; le classiche con la oro a z -3,71 (`SLOTS` in
  `macchinette.js`), le moderne dalla Golden Pitstop a z -1,29 (`MODERN`).
- **Stile Las Vegas classico**: scocca colorata con le cromature, insegna con le lampadine attorno, candela luminosa
  in cima.
- **Tre uguali, colori diversi: rossa, oro e nera.**
- **In piedi, come i cabinati**, ma abbassate di 15 cm rispetto alla prima prova: nel modello alte 1,79 m, 1,98 con
  la candela. Poi, viste nella sala, **ingrandite del 25%** nella Lobby 3D (`SLOT_SCALE` in `lobby3d.js`): alte
  2,24 m, 2,48 con la candela, larghe 79 cm (91 con la leva). Dal 28 novembre 2026 (scelta del proprietario,
  `docs/cabinati.md`): sulla parete stesso spazio tra tutti, 10 cm dall'angolo al Binotto GT, tra i flipper, tra il
  Grand Prix e la nera e tra una slot e l'altra (1,015 m da centro a centro); il dietro a 10 cm dal muro.
- **Solo la leva** sul fianco destro (niente pulsante).
- **Simboli dei rulli:** frutta classica (ciliegie, limone, arancia, anguria, prugna), BAR e 7, la B con tre aste
  del Binottocoin e il pagliaccio di Binotto Corsa Competizione (jackpot). Li disegna il gioco sulla faccia dei rulli.
- **Vassoio cromato grande** per le vincite, sotto la pancia.
- **Rulli veri, col meccanismo in vista** (richiesta del proprietario): bordi cromati, fianchi con mozzo e sei raggi,
  un ingranaggio d'ottone su ogni rullo e l'asse; tra un rullo e l'altro, dal vetro, si vedono gli ingranaggi girare.

## Regole del gioco (scelte del proprietario, 28 novembre 2026)

- **Puntata: 1, 2 o 3 gettoni** a giro, scelta prima di tirare la leva.
- **Le vincite si pagano in gettoni**, moltiplicate per la puntata; solo il jackpot paga BTN.
- **Le vincite cadono nel vassoio e ci restano**: si accumulano giro dopo giro (anche il jackpot, in monete BTN
  d'oro), solo per te, anche se esci. Si prendono con un tocco sul vassoio o «Prendi» (P); **per rigiocarle vanno
  prese prima** (si gioca col saldo). Vedi «Vassoi» in `docs/gettoni.md`.
- ~~Generosa: restituisce circa il 110%~~ **Restituisce circa il 95%** (dal 5 dicembre 2026, col jackpot da 50 BTN, circa il 103%: scelta del proprietario; jackpot compreso; scelta del proprietario, 30
  novembre 2026, analisi Fable area 12: col 110% i gettoni in giro potevano solo crescere). Vincite piccole cambiate:
  una ciliegia rende 1 (ti ridà la puntata), due ciliegie 8, tre limoni 12, tre arance 13. Al massimo un giro ogni 2
  secondi a testa.
- **Jackpot che cresce, uno solo per le tre slot**: parte da ~~5~~ **50 BTN** (scelta del proprietario, 5 dicembre 2026, per tutte le slot) e sale di **1 BTN ogni 25 gettoni** giocati da
  chiunque; lo vince **tre pagliacci in fila, con qualsiasi puntata**; esce circa **1 giro su 3.000**. Dopo la
  vincita riparte da 50. Il jackpot è scritto sulle tre insegne.
- **Durata del giro: circa 3,5 secondi**; se i primi due rulli sono uguali (vincita in vista) il terzo gira più a
  lungo, **fino a circa 6 secondi**.
- **Quando la leva scende i tre rulli vanno un po' indietro**, poi partono **sfasati**, ognuno con la sua velocità,
  come nelle slot vere; si fermano uno alla volta con un piccolo rimbalzo.
- **Suoni il più veri possibile, solo registrazioni CC0**: non ne sono state trovate di buone (le slot meccaniche
  vere su Freesound sono CC BY, e le CC0 sono rumori di sala o monete). Per ora sono **sintetizzati** come una slot
  meccanica: cricchetto e colpo della leva, ronzio dei rulli, scatto a ogni simbolo che passa, colpo dello stop,
  campanello d'ottone per le vincite grosse e il jackpot, monete nel vassoio (il suono dei gettoni della
  macchinetta). Si possono sostituire con file veri in `slotSounds` (`public/lobby3d/slot.js`).

### Tabella delle vincite (per 1 gettone puntato, × la puntata)

| Combinazione | Gettoni |
| --- | --- |
| tre pagliacci | **JACKPOT** (BTN) |
| tre BTN (la B del Binottocoin) | 175 |
| tre 7 | 100 |
| tre BAR BAR | 40 |
| tre BAR | 25 |
| tre BAR qualsiasi (BAR e BAR BAR mischiati) | 10 |
| tre angurie | 20 |
| tre prugne | 15 |
| tre arance | 12 |
| tre limoni | 10 |
| tre ciliegie | 20 |
| due ciliegie (dove vuoi) | 5 |
| una ciliegia | 2 |

Ogni rullo ha 10 simboli, che escono con pesi diversi (su 144: ciliegia 14, limone 22, arancia 20, prugna 18,
anguria 16, BAR 14, BAR BAR 11, 7 10, BTN 9, pagliaccio 10). Si vince qualcosa circa 1 giro su 3,6. Le tabelle sono
in `public/slot-rules.js` (`slotOdds()` calcola quanto restituisce: 90% di vincite + 20% che va nel jackpot).

## Codice (28 novembre 2026)

- **Server** (`club-wallet.js`): messaggio `wallet-slot` (`bet` 1 · 2 · 3, `m` rossa, oro o nera). Toglie la
  puntata, aggiorna il jackpot (`slot:jackpot` nello spazio della Lobby: `btn` e `resto`, i gettoni verso il
  prossimo BTN), estrae i tre simboli con numeri a caso crittografici, paga gettoni o jackpot e risponde con il
  saldo e `slot: {r, bet, gettoni, btn, combo, jackpot}`. Un giro rimandato (stesso `ref`) non si rifà: torna lo
  stesso risultato. Il jackpot va nella posa della Lobby (`slotJackpot`), che si manda a tutti quando cambia.
  Prova: `tests/club-slot.test.mjs`.
- **Lobby 3D** (`public/lobby3d/slot.js`, `createSlots`; in `lobby3d.js` `SLOTS` col dietro contro la parete
  (x -18,9), z -0,3, girate verso +x, ingrandite di `SLOT_SCALE` 1,25; rossa z 0,76, oro -0,3, nera -1,36): «Usa · Slot oro (E)», la visuale va davanti. Tasti «Punta 1 · 2 · 3»
  (sul computer 1, 2, 3) e «Tira la leva» (Spazio), o un tocco sulla leva. I rulli girano finché arriva il
  risultato dal server, poi si fermano sui simboli giusti; il saldo nuovo si vede quando i rulli sono fermi. Le
  monete cadono nel vassoio (al massimo 60 a vincita), le lampadine corrono, la candela lampeggia al jackpot e
  compare «JACKPOT! +N BTN». Senza gettoni il display dice «INSERT COIN». Una persona alla volta per macchina; gli
  altri vedono girare la stessa macchina con gli stessi simboli: il giro passa nella posa (`use.k`: «2» leva tirata,
  «2047-40-0» puntata, simboli, gettoni, BTN). Fino al 4 dicembre 2026 non funzionava: il server non conosceva le
  slot tra le macchinette (`club-machines.js`) e scartava il giro (`docs/partite-dal-vivo.md`).
- Prova locale: `public/_prova-slot.html` (fuori da git, portafoglio finto; `force = ['pagliaccio', …]` decide i
  rulli). Provato nell'anteprima: giro, tre pagliacci → jackpot, saldo, insegna.

## Modello

`blender/slot.blend` → `public/lobby3d/models/slot.glb` (circa 580 KB, solo la rossa: le altre due sono copie
ricolorate dal gioco). Lo script che lo costruisce è dentro il file (testo `slot_build.py`); in Blender ci sono
tutte e tre. Z in alto, davanti verso -Y in Blender (+z in three), base sul pavimento. Ogni macchina è un vuoto
`slot_rossa`, `slot_oro`, `slot_nera` (x -0,85, 0, +0,85: 85 cm da centro a centro, l'insieme è largo 2,33 m).
Misure di una macchina: larga 63 cm (68 con la leva), profonda 55 (63 col vassoio).

Pezzi di ogni macchina (`<colore>` = rossa, oro o nera), già al loro posto, con l'origine dove si muovono:

- `corpo_<colore>`: fermo (zoccolo, mobile con la fascia cromata, testata, pancia, mensola con la bocca dei gettoni e
  la fessura a destra, cornice della finestra, vassoio con la bocca nera, scatola dell'insegna, scatola della leva).
  Il colore è il materiale `vernice_<colore>`;
- `rullo_1_<colore>`, `rullo_2_<colore>`, `rullo_3_<colore>`: tamburo di raggio 10 cm, largo 10, con bordi, raggi
  e ingranaggio (l'asse è nel corpo); girano attorno a X, origine al centro. La faccia dei simboli (materiale
  `rullo`) ha UV da 0 a 1: u da sinistra a destra, v lungo il giro (in Blender v sale guardando la faccia davanti;
  v = 0 è al centro della finestra, sulla linea rossa; nel glTF v è capovolta);
- `leva_<colore>`: origine sul perno (fianco destro, 1,18 m da terra); si tira girando attorno a X, col pomello che
  viene avanti e giù;
- `insegna_<colore>`, `display_<colore>` (crediti e vincita, sopra la finestra), `pannello_<colore>` (le vincite,
  sulla pancia), `pannello_basso_<colore>` (davanti al mobile): faccia davanti con UV da 0 a 1 (materiale `stampa`)
  per l'immagine che disegna il gioco;
- `lampadine_a_<colore>`, `lampadine_b_<colore>`: 34 lampadine attorno all'insegna, materiali a parte
  (`lampadina_a_<colore>`, `lampadina_b_<colore>`) per farle rincorrere;
- `candela_<colore>`: la luce a due colori in cima (bianca sotto, rossa o arancio sopra), da far lampeggiare alla
  vincita; `base_candela_<colore>` ferma;
- `vetro_<colore>`: vetro trasparente davanti ai rulli con la linea rossa della vincita; `cornice_display_<colore>`.

## Slot moderne (scelte del proprietario, 5 dicembre 2026)

Tre slot moderne in più, a video, del genere delle slot «libro» da bar (riferimento: due video di una VLT da bar;
solo il genere, niente marchi, personaggi o grafica di quel gioco).

- **Dove:** accanto alle tre di oggi, in fila dopo la rossa verso il quadro di Binottoland, 10 cm tra una e l'altra
  come le altre. Dalla rossa: Golden Pitstop, Mappa del Deserto, Forziere del Capitano.
- **Tre cabinati diversi, ognuno col suo tema:**
  - **Golden Pitstop**: doppio schermo da bar (sopra nome, jackpot, tabella o giri gratis; sotto i rulli),
    pulsantiera coi tasti illuminati, niente leva. Tema Binotto Corsa, F1: dal più basso bandiera a scacchi, gomma,
    volante, **casco** (il più alto) e le carte 10-J-Q-K-A; simbolo speciale il trofeo d'oro di Binottoland (la coppa
    è diventata il trofeo).
  - **Mappa del Deserto**: un solo schermo grande verticale con il bordo luminoso. Avventura nel deserto: scarabeo,
    piramide, anfora, **l'esploratore Binotto** (il più alto, col casco coloniale); simbolo speciale la mappa del
    tesoro.
  - **Forziere del Capitano**: schermo grande curvo (a J). Tesoro dei pirati: bussola, pappagallo, nave, **il
    capitano** (il più alto); simbolo speciale il forziere.
- **Regole (uguali per le tre):** 5 rulli e 3 righe, 10 linee. Il simbolo speciale è jolly e, se ne escono 3 o più
  dove vuoi, paga e dà 10 giri gratis in cui un simbolo scelto a caso si allarga su tutto il rullo (anche su rulli
  non vicini) e paga su tutte le 10 linee. 3 speciali durante i giri gratis ne danno altri 10.
- **Puntata: 1, 2, 5 o 10 gettoni** a giro; vincite in gettoni moltiplicate per la puntata, nel vassoio della slot.
  Nei giri gratis vale la puntata del giro che li ha dati.
- **Jackpot in BTN, uno per macchina**, come le slot di oggi: parte da ~~5~~ **50 BTN** (5 dicembre 2026), sale di 1 BTN ogni 25 gettoni giocati su
  quella macchina (i giri gratis non contano), poi riparte da 50. ~~Lo vince chi fa 5 simboli speciali su una
  linea~~ **Lo vince chi fa 5 del simbolo più alto su una linea, jolly compresi** (scelta del proprietario, 5
  dicembre 2026: con lo speciale così frequente da dare il jackpot 1 volta su 3.000 i giri gratis sarebbero arrivati
  1 giro su 4). Esce circa 1 giro su 2.600. La slot restituiva circa il 95%; col jackpot da 50 BTN circa il 103% (scelta del
  proprietario: le altre vincite restano uguali).
- **Niente raddoppio** dopo la vincita: va subito nel vassoio.

### Tabella delle vincite delle slot moderne (volte la puntata)

Su una linea, da sinistra, lo speciale vale per tutti:

| Simbolo | 5 | 4 | 3 |
| --- | --- | --- | --- |
| il più alto (casco, esploratore, capitano) | **JACKPOT** | 10 | 2 |
| terzo (volante, anfora, nave) | 30 | 6 | 1 |
| secondo (gomma, piramide, pappagallo) | 25 | 5 | 1 |
| primo (bandiera, scarabeo, bussola) | 20 | 5 | 1 |
| A | 15 | 3 | 1 |
| K | 12 | 3 | 1 |
| Q | 10 | 2 | 1 |
| J e 10 | 8 | 2 | 1 |
| speciale dove vuoi | 100 | 10 | 2 + 10 giri gratis |
| bonus sui rulli 1, 3 e 5 | | | il minigioco |

Il simbolo che si allarga nei giri gratis paga la stessa cifra per ognuna delle 10 linee (il più alto con 5 rulli:
100 a linea). Rulli: strisce di 34 simboli, uno speciale per rullo e due bonus sui rulli 1, 3 e 5 (`STRIPS` in
`public/slot-moderne-rules.js`, fatte con `node scripts/slot-moderne-strisce.mjs`). Con 5 milioni di giri: circa 74%
in gettoni (minigiochi compresi), minigioco 1 su 170, jackpot 1 su 2.613, giri gratis 1 su 167; in tutto 94,5%
(forziere), 94,7% (pitstop), 95,2% (deserto). Con i minigiochi (5 dicembre) alcune vincite sono scese: A, K e Q
con 4 simboli, il terzo simbolo del tema e lo speciale dove vuoi.

### Minigiochi (scelte del proprietario, 5 dicembre 2026)

Un simbolo bonus nuovo, diverso per tema (semaforo di partenza, porta della tomba, timone), solo sui rulli 1, 3 e 5:
con tutti e tre in vista, dopo le linee vinte si apre il minigioco della macchina, circa 1 giro su 170. Vale in
media circa 21 volte la puntata. Il risultato lo decide il server con un seme (`bonusPlay` in
`slot-moderne-rules.js`); sul telefono si gioca premendo GIRA (o Spazio), e se per 8 secondi non si preme va avanti
da solo. Chi guarda vede lo stesso minigioco andare avanti da solo. Le monete cadono alla fine. Riferimento: i tipi
di minigioco più comuni nelle slot moderne sono «scegli e scopri», ruota, percorso a tappe e «tieni e rigira».

- **Golden Pitstop: giro di pista a tappe.** 24 caselle attorno allo schermo, partenza dal traguardo; 5 tiri del
  semaforo (da 1 a 6 luci verdi). Ogni casella dà gettoni (da 1 a 10 volte la puntata); «BOX» un tiro in più;
  «TURBO» avanti di 3 caselle. Chi passa il traguardo vince 20 volte la puntata e il giro finisce (`TRACK`).
- **Mappa del Deserto: i vasi della tomba.** 12 vasi, in 9 ci sono gettoni (da 3 a 25 volte la puntata), in 3 lo
  scorpione. Un cursore passa da un vaso all'altro e GIRA apre quello illuminato; il primo non ha mai lo scorpione;
  lo scorpione chiude il minigioco e si scoprono gli altri vasi (`VASES`).
- **Forziere del Capitano: la ruota del timone.** 12 spicchi da 4 a 60 volte la puntata e uno «ANCORA» che la fa
  girare di nuovo (al massimo 5 giri, `WHEEL`).

### Codice (5 dicembre 2026)

- **Regole:** `public/slot-moderne-rules.js` (`modernWin`, uguale per server e telefono).
- **Server** (`club-wallet.js`): lo stesso messaggio `wallet-slot` con `m` pitstop, deserto o forziere e `bet` 1 · 2 ·
  5 · 10. Toglie la puntata (non nei giri gratis), aggiorna il jackpot della macchina (`slot:jackpot:<macchina>`),
  sceglie dove si fermano i 5 rulli con numeri a caso crittografici, paga nel vassoio `slot-<macchina>` e ricorda i
  giri gratis nel portafoglio (`gratis`: quanti, simbolo che si allarga, puntata), così restano anche se esci.
  Con tre bonus sceglie il seme del minigioco e aggiunge la vincita. Risponde con `slot: {r: le 5 fermate, bet, free,
  giri, sym, bonus (seme o -1), bonusWin, gettoni, btn, combo, jackpot}`. Stesso freno delle
  altre: un giro ogni 2 secondi. I jackpot vanno nella posa della Lobby (`slotJackpots`). Prova:
  `tests/club-slot-moderne.test.mjs`.
- **Lobby 3D** (`public/lobby3d/slot-moderne.js`, `createModernSlots`; posto in `macchinette.js`): «Usa · Mappa del
  Deserto (E)», la visuale va davanti. Tasti «Punta 1 · 2 · 5 · 10» (sul computer 1-4) e «Gira» (Spazio), oppure un
  tocco sui tasti della pulsantiera. Lo schermo disegna i rulli, le linee vinte una alla volta, gli speciali
  cerchiati, il simbolo che si allarga, «10 GIRI GRATIS!»; con due speciali già fermi gli altri rulli girano di più.
  I giri gratis partono da soli uno dopo l'altro finché resti davanti (premi GIRA per il primo, o per riprendere).
  Le monete cadono nella vaschetta; si prendono con un tocco o «Prendi» (P). Gli altri vedono gli stessi rulli: nella
  posa `use.k` è «p5» (giro da 5 partito, «pf» gratis) e poi «m5…» o «f5…» (fermate, simbolo, giri rimasti fino a
  35, seme del minigioco). I disegni dei simboli e dei temi stanno in `slot-moderne-disegni.js`, quelli degli schermi in
  `slot-moderne-schermi.js`.
- **Grafica al neon** (5 dicembre 2026, richiesta del proprietario: «più appariscenti», luci neon e disegni accurati):
  carte 10-J-Q-K-A come insegne al neon; simboli col lucido, l'ombra e un alone per il più alto, lo speciale e il
  bonus; rulli su vetro scuro coi separatori al neon; cornice dei rulli a due tubi al neon con le lampadine che corrono
  (piano da ferma, veloci mentre gira, tutte a lampeggio alla vincita); titolo al neon coi raggi di luce e il jackpot
  d'oro in una cornice con le lampadine; linee vinte al neon; riquadri a LED per gettoni, puntata e vincita; tabella
  delle vincite in cornice (su due colonne dove c'è poco posto); scritte grandi coi raggi che girano per giri gratis,
  jackpot e «GRANDE VINCITA!» (da 15 volte la puntata in su); minigiochi con la cornice luminosa, caselle della pista
  e vasi al neon, ruota coi colori sfumati e le lampadine attorno; insegna e pannello del mobile allo stesso modo.
  Le parti ferme si disegnano una volta e si copiano; da ferma lo schermo si ridisegna 7 volte al secondo per le luci.
  Pagina per guardare i simboli: `/_prova-slot-moderne.html` (`anteprima/`, anche in `test:pagine`).
- Provato nell'anteprima (`_prova-lobby.html`, portafoglio finto): giro, tre speciali → «10 GIRI GRATIS», giro
  gratis col simbolo che si allarga su 5 rulli, vincita nella vaschetta, i tre schermi, i tre minigiochi (pista,
  vasi, timone con «gira ancora»), i fianchi disegnati. Da provare col server vero.

### Modello

`blender/slot-moderne.blend` (script dentro, testo `slot_moderne_build.py`, copia in `blender/`) →
`public/lobby3d/models/slot-moderne.glb` (circa 945 KB, 17.000 triangoli). Misure vere, niente ingrandimento: larghe
68 cm (70 coi led), profonde fino a 82 cm col piano dei comandi; il mobile è alto 2,32 m (pitstop), 2,37 (deserto),
2,35 (forziere), e sopra c'è la decorazione a tema: l'alettone di una F1 (fino a 2,54 m), la punta della piramide
d'oro con due obelischi (2,57), il timone della nave (2,70). Dal 5 dicembre anche: cornici cromate attorno agli
schermi, due casse tonde ai lati della bocca delle monete, stampante dei biglietti, sportello del mobile con la fuga
e la piastra cromata in basso. Ogni macchina è un vuoto `slot_<nome>` all'origine; pezzi `<pezzo>_<nome>`:

- `corpo` fermo (vernice del colore della macchina, nero, cromo, bocca delle monete, lettore delle banconote);
- `schermo` (rulli; pitstop 58 × 40 cm, deserto 59 × 92 verticale, forziere curvo a J), `schermo_alto` (solo
  pitstop), `insegna` (in cima), `pannello` (davanti al mobile): UV da 0 a 1, li disegna il gioco;
- `fianco_dx`, `fianco_sx`: i fianchi disegnati, come i cabinati (UV da 0 a 1, il davanti a sinistra guardando il
  destro e a destra guardando il sinistro), dentro una cornice del colore secondo. Disegni del gioco: carbonio con la
  banda d'oro e la bandiera a scacchi; tramonto sulle dune con la piramide; mare di notte con la luna, l'isola e la nave;
- `led`: bordo luminoso dei fianchi, materiale `led_<nome>`;
- `vassoio`: vaschetta delle monete, origine sul fondo;
- `tasto_1`, `tasto_2`, `tasto_5`, `tasto_10`, `tasto_gira`: origine sotto, si premono verso il piano; faccia di
  sopra `etichetta` con UV da 0 a 1 (la v cresce verso chi gioca: il gioco scrive capovolto).

Nella Lobby 3D: dietro a 10 cm dal muro, 10 cm dalla rossa e tra una e l'altra (`MODERN` e `MODERN_SPACING`).

## Da fare

- Provare nell'app di prova (server vero), anche con due persone alla stessa sala.
- Suoni registrati veri, se si trovano CC0 buoni (o se il proprietario fornisce i file).
