# Blackjack della sala giochi (Lobby 3D)

## Scelte del proprietario (7 dicembre 2026)

- **Postazione nuova:** un tavolo da blackjack con tappeto, come la foto di riferimento del proprietario (tavolo da
  casinò di design; solo la forma, niente marchi).
- **Dove:** nella sala giochi, tra i flipper e la roulette. Posto e giro scelti dal proprietario nell'oggetto
  «Blackjack» di `blender/sala-giochi.blend`: x -12,8, z 4,82, girato di 180 gradi (il banco verso il muro di fondo,
  z +6). Nello stesso giorno il proprietario ha spostato anche roulette (x -16,81, z 4,13), tappeto della roulette
  (x -16,86, z 3,73) e flipper (Binotto GT x -10,42, Grand Prix x -9,38).
- **Regole complete** (prima erano solo carta, stai e raddoppio), scelte lo stesso giorno:
  - **regola europea:** il banco ha una carta scoperta e prende la seconda dopo i giocatori (niente carta coperta); se
    fa blackjack si perde tutto quello che c'è sul tavolo, raddoppi e divisioni compresi;
  - **divisione (split):** una coppia dello stesso valore (10, J, Q e K vanno insieme) diventa due mani con la stessa
    puntata, e si può dividere di nuovo fino a **4 mani**; gli assi si dividono una volta sola e prendono una carta
    ciascuno; 21 dopo una divisione vale 21, non blackjack (paga 1 a 1);
  - **raddoppio anche dopo la divisione**, sulle prime due carte di ogni mano;
  - **resa:** sulle prime due carte, prima di dividere: torna metà puntata (per difetto), anche se poi il banco fa
    blackjack;
  - **assicurazione:** quando il banco mostra un asso, sulle prime due carte e prima di dividere o raddoppiare: metà
    puntata (per difetto; con 1 fiche non c'è), paga 2 a 1 (torna 3 volte) se il banco fa blackjack. Col blackjack in
    mano è il **«pari soldi»**: la mano aspetta la scelta (Pari soldi o Stai) invece di stare da sola.
- **Fiches come alla roulette:** comprate al tavolo con 1 · 5 · 10 · 20 BTN (5 fiches per BTN) o con tutti i gettoni
  del saldo; le vincite tornano nella pila davanti al posto; alzandosi (o chiudendo l'app) le fiches tornano BTN e il
  resto in gettoni, con un avviso.
- **5 posti, il banco lo fa il computer.** Da soli le carte partono con «Dai le carte»; in due o più alla prima fiche
  partono 20 secondi per puntare, poi le carte a tutti.
- **Tappeto uguale a quello della roulette** (stesso disegno, a misura del tavolo); sgabelli alti girevoli.

## Regole decise da Claude (da confermare)

Come nei casinò europei: 6 mazzi, mescolati quando ne resta un quarto; il banco prende carta fino al 16 e sta su tutti
i 17 (anche col 17 con l'asso: è scritto sul panno); il blackjack paga 3 a 2 (in fiches intere, arrotondato per
difetto: 5 fiches → 12 indietro); blackjack contro blackjack è pari. Si raddoppia con qualsiasi punteggio. Puntata da
1 a 100 fiches a mano (divisioni, raddoppi e assicurazione si pagano con la pila anche oltre). Si gioca a turno dalla
prima base (il posto alla sinistra del banco, cioè il più a destra guardando dai giocatori) verso la terza; dopo una
divisione le mani si giocano una dopo l'altra, da sinistra; chi non decide in 20 secondi sta (con la mano che si sta
giocando). Dopo l'ultima carta del banco i risultati restano 7 secondi, poi si punta di nuovo. Tasti dal computer:
P divide, R resa, A assicurazione (scelti da Claude).

## Modello

`blender/blackjack.blend` (script `blender/blackjack_build.py`, poi `blackjack_panno.py` e `blackjack_tappeto.py`,
nello stesso file) → `public/lobby3d/models/blackjack.glb` (circa 67.000 triangoli, 2,3 MB; le fiches della
rastrelliera sono una buona parte: da alleggerire se il telefono fatica). Z in alto, il banco (lato dritto) verso +Y,
i giocatori verso -Y; tutto all'origine. Misure vere: largo 1,90 m, profondo 1,02, panno a 86 cm.

- `tavolo`: fermo. Mezzaluna col lato dritto dal banco; fascia scura sotto il bordo con due filetti grigi; base bianca a
  piramide rovesciata a 11 gradini orizzontali; piede largo bianco a mezzaluna con la fascia d'acciaio sull'arco;
  portabicchieri d'acciaio (il bordino segue la pelle curva punto per punto, preso col raggio dall'alto sul bordo già
  scavato); rastrelliera delle fiches al centro dal banco (10 tacche coi rotoli di fiches); sabot a destra del banco.
- `bordo`: imbottito, pelle marrone scuro, più sottile sul lato del banco; 6 portabicchieri scavati (tra un posto e
  l'altro e ai lati).
- `panno`: prugna; UV da 0 a 1 sul rettangolo x da -0,86 a 0,86, y da -0,395 a 0,444. Disegnato da
  `blackjack_panno.py` (`textures/bj_panno.png`): due archi di righe crema attorno al banco con «IL BLACKJACK PAGA 3 A 2»
  e «IL BANCO STA SUL 17 E PRENDE CARTA FINO AL 16», e i 5 cerchi delle puntate (doppia riga).
- `sgabello_base_0…4` (fermi: base nera, colonna e poggiapiedi d'acciaio) e `sgabello_0…4` (seduta girevole con lo
  schienale basso; origine sul perno a 56 cm, il davanti verso il tavolo). Seduta a 68 cm.
- `fiche_1`, `fiche_5`, `fiche_10`, `fiche_25`: una per valore (stessa immagine delle fiches della roulette,
  `textures/fiches.png`), nascoste: il gioco le copia.
- `tappeto`: 3 × 2,7 m, stesso disegno del tappeto della roulette (`blackjack_tappeto.py`, immagine
  `textures/moquette_blackjack.png`), sotto tavolo, sgabelli e banco.

Misure per il gioco (stampate da `blackjack_build.py`): sgabelli (-1,064; -0,506), (-0,583; -0,857), (0; -0,98),
(0,583; -0,857), (1,064; -0,506); cerchi delle puntate (-0,488; 0,006), (-0,27; -0,153), (0; -0,21), (0,27; -0,153),
(0,488; 0,006).

## Gioco

- **Regole** in `public/blackjack-rules.js` (uguali per server e telefono): punteggio, mazzo, banco, pagamenti.
- **Server** `server/club/club-blackjack.js` (chiamato da `messaggi.js`): un tavolo solo nello spazio della Lobby
  (chiave `blackjack`). Il mazzo sta solo sul server (numeri a caso crittografici). Messaggio
  `{type: 'blackjack', action}`: `stato`, `siedi` (seat 0-4), `alzati`, `compra` (btn, o gettoni: true), `punta`
  (amount 1 · 5 · 10 · 25), `togli`, `dai` (da soli), `carta`, `stai`, `raddoppia`, `dividi`, `resa`, `assicura`,
  `tempo` (un telefono seduto qualsiasi lo manda quando un tempo è finito: conto alla rovescia, turno, risultati). Ogni
  posto in gioco: `hands[k] = {name, ins, cur, mani: [{cards, bet, doubled, split, resa, done}]}` (`cur` è la mano che
  si gioca; a fine mano anche `esito` e `back` per mano, `insBack` e `back` del posto). La seconda carta di una mano
  divisa arriva quando tocca a lei. Le mosse che si possono fare stanno in `blackjack-rules.js` (`canHit`, `canDouble`,
  `canSplit`, `canSurrender`, `canInsure`), uguali per server e telefono. Fasi: `puntate`, `gioco`
  (carte date una ogni 0,6 s da `dealtAt`, prima non si gioca), `fine` (il banco gioca da `dealerAt`, una carta ogni
  0,6 s, fino a `finishAt`; la pila da far vedere fino ad allora è `prima`). Chi si alza a mano in corso: la mano sta e
  quello che vince gli arriva in BTN e gettoni. Le fiches si comprano e si cambiano con `rouletteBuy` e `rouletteCash`
  di `club-wallet.js`.
- **Lobby 3D** `public/lobby3d/blackjack.js`, collegato in `macchinette.js` (`BJ`, posti «Blackjack (E)»
  `blackjack-0` … `blackjack-4`, il tavolo è un urto). Seduti: visuale dagli occhi sullo sgabello verso il panno,
  vista libera trascinando o con le frecce; un tocco sul panno mette la fiche scelta nel proprio cerchio. Tasti:
  «Fiche 1 · 5 · 10 · 25» (1-4), «Togli» (T), «Dai le carte» (Spazio, da soli), al proprio turno «Carta» (Spazio),
  «Stai» (S), «Raddoppia» (D), «Dividi» (P), «Resa» (R), «Assicurazione N» o «Pari soldi» (A): si vedono solo quando
  la mossa si può fare; sopra «Compra fiches». Dopo una divisione le mani stanno una accanto all'altra, ognuna con le
  sue fiches, e le carte scivolano al loro posto; l'assicurazione è una pila a sinistra del cerchio, verso il banco. La riga dice fiches, puntata, conto alla rovescia, a chi tocca,
  il punteggio, il banco e il risultato. Le carte escono coperte dal sabot e si girano in volo (disegnate nel telefono:
  `faceTex`), con un fruscio; gli sgabelli girano come le poltrone della roulette; gli altri ti vedono seduto
  (`seatPose`).
- `public/app.js` passa i messaggi `blackjack` e `blackjack-no` alla Lobby con l'evento `binottoland-blackjack`.
- Prova: `tests/club-blackjack.test.mjs` (punteggi e pagamenti, mazzo, server da soli e in due, raddoppio, blackjack del
  banco, tempo scaduto, chi si alza a mano in corso, divisione con raddoppio dopo, assi divisi, 4 mani al massimo,
  resa, assicurazione vinta e persa, pari soldi, 20.000 mosse a caso di tre persone senza fiches perse né tavolo
  bloccato, con divisioni, rese e assicurazioni che capitano davvero).
- Regole complete provate nell'anteprima (7 dicembre) con la stessa pagina (`window.carte([...])` sceglie le prossime
  carte, `window.io(azione)` manda una mossa): divisione col tasto P e raddoppio dopo, 4 mani divise, in due con Bruno
  il «pari soldi» contro l'asso, sul telefono assicurazione e resa toccando i tasti.
- Provato nell'anteprima (7 dicembre) con una pagina solo di questo computer (`public/_prova-blackjack.html`, server
  dentro la pagina e un secondo giocatore finto): comprare, puntare toccando il panno, carte dal sabot, «Stai», banco e
  risultato, conto alla rovescia in due, turno dell'altro, alzarsi a mano in corso.

## Da fare

- Provare su staging, da soli e in due su due telefoni.
- Il proprietario guarda in Blender il modello e il panno; da decidere se mettere la scritta BINOTTOLAND sul panno.
