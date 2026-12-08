# Poker della sala segreta (Lobby 3D)

Lavoro in corso: tappa 2 (tavolo in Blender) fatta, da guardare dal proprietario. Poi la stanza arredata (tappa 3), il
gioco (tappa 4) e la chiusura (tappa 5).

## Scelte del proprietario (8 dicembre 2026)

- Tavolo **rotondo**, **6 posti**, **banco automatico** (il computer fa il mazziere), nella **sala segreta**
  (`docs/sala-sicurezza.md`) arredata come sala da poker, colori e stile come la sua foto.
- Comandi delle luci nella sala (colore e intensità): da decidere nella tappa 3.
- Da seduti **vista libera** come al blackjack.
- **Tavolo:** diametro **1,6 m** col bordo, panno a **76 cm**, bordo imbottito nero largo 11 cm, anello nero lucido coi
  portabicchieri (uno per posto, vuoti: ci va solo quello che si ordina al barman), **colonna centrale** nera col piede
  tondo.
- **Panno** rosso con le righe d'oro, con **«BINOTTOLAND» e «TEXAS HOLD'EM»** in oro attorno al cerchio delle carte
  comuni, da parti opposte.
- **Carte e fiches quelle già fatte** (carte del blackjack, fiches della roulette 1 · 5 · 10 · 25).
- **Bottone del mazziere** bianco con la **«B»** di Binottoland.
- **Poltroncine** di velluto rosso trapuntato a rombi su base girevole a stella con le rotelle; metallo (basi,
  portabicchieri, filetti) **ottone dorato**.

## Sala da poker (scelte dell'8 dicembre 2026)

- **Chi entra:** come oggi, porta segreta che apre solo l'amministratore; aperta entrano tutti, da dentro chiunque la
  chiude o la riapre.
- **Pareti:** boiserie di legno scuro a riquadri fino a 1,1 m col filetto d'ottone, sopra stoffa antracite.
  Pavimento in parquet scuro, tre vetrate scure col telaio nero sul muro di fondo, tende di velluto rosso scuro,
  tappeto tondo sotto il tavolo.
- **Luci:** lampadario di cristallo sopra il tavolo e 4 applique d'ottone basse; il resto in penombra.
- **Pannello sul muro accanto alla porta**, uguale per tutti quelli nella sala (stato sul server, come radio e porta):
  luci in **due gruppi** (lampadario · applique), ognuno con **8 colori** (bianco caldo, ambra, rosso, viola, blu,
  verde, rosa, bianco freddo) e **intensità**; **musica On/Off** uguale per tutti con **volume personale**, preciso
  soprattutto ai volumi bassi. La musica è **sempre e solo Radio Swiss Jazz**, separata dalla radio del bancone: si
  sente solo dentro la sala.
- **Bar** lungo il muro est, fino al muro della porta, con **6 sgabelli** senza schienale di velluto rosso; piano di
  **marmo nero venato** col bordo d'ottone; specchio fumé con le **mensole illuminate** sotto (luce calda); circa 20
  bottiglie in vista, senza marchi.
- **Barman:** il personaggio del club con camicia bianca, gilet nero e papillon; quando nessuno ordina sta al centro
  del bancone e asciuga un bicchiere col panno. Prepara davanti a tutti.
- **Bevande tutte gratis.** Al bar si preme **«Chiedi al barman»** e si apre il menu con tutto quello che si può
  servire; **ghiaccio a scelta** dove ha senso:
  - cocktail italiani: Negroni, Americano, Spritz, Bellini, Rossini;
  - grandi classici: Martini dry, Manhattan, Old Fashioned, Whisky Sour;
  - freschi: Mojito, Moscow Mule (tazza di rame), Margarita, Daiquiri, Caipirinha;
  - moderni: Espresso Martini, Cosmopolitan, Paloma, Gin Basil Smash; e il gin tonic;
  - bollicine: champagne, champagne rosé, prosecco (in flute; bottiglia nel secchiello del ghiaccio);
  - vini al calice: rosso, bianco, rosato; da dessert: passito, porto;
  - whisky: scotch, bourbon, torbato (liscio o con ghiaccio);
  - amari e digestivi: amaro, limoncello, sambuca, grappa bianca, grappa barricata;
  - distillati bianchi: gin, vodka, rum bianco, tequila; invecchiati: rum scuro, cognac, brandy;
  - analcolici: acqua liscia e gassata, spremuta d'arancia, succo di pomodoro, ginger beer, chinotto, cola (senza
    marchi).
- **Birzebugia non entra** nella sala.
- **Arredi:** credenza nera lucida sul muro ovest coi **tre quadri astratti** (fiches, dadi, semi; oro su nero) e un
  vaso di rose rosse; **mobiletto accanto alla porta col tablet** delle luci e della musica (al posto del pannello sul
  muro); vasetto di rose sul bancone; lampadario a tamburo di cristallo; 4 applique d'ottone (due ai lati della
  credenza, due sul muro della porta). Dove stanno oggi porta, camino, mobiletto e applique: «Televisore, stazione,
  camino al centro» più sotto.
- **Porta invisibile anche da dentro:** chiusa, boiserie, riquadri, filetto, stoffa e cornice continuano sopra la
  porta come sul resto del muro (pezzo `porta_boiserie`, attaccato alla lastra che si apre). **Aperta, la lastra
  scorre verso ovest** (a sinistra guardando la porta da dentro), non più verso est; il pulsante della porta va a
  destra della porta e il mobiletto col tablet nell'angolo a ovest.
- **Caminetto classico di marmo nero** (lo stesso marmo del bancone) a destra della porta, da dentro: lesene,
  architrave, mensola col filetto d'ottone, bocca bordata d'ottone, alari e legna, piano di marmo a terra. **Acceso o
  spento dal tablet, uguale per tutti** (stato sul server): fiamme che si muovono, braci, luce calda tremolante e
  scoppiettio leggero.
- **Quadro grande sopra il caminetto:** una mano di poker vista dall'alto (panno rosso, carte, fiches, bottone), a mo'
  di pittura a olio scura e calda, cornice dorata.
- **Fuoco vero nel gioco:** fiamme che tremolano e salgono, braci che pulsano, scintille, luce calda che oscilla.
  **Suono** del caminetto acceso: registrazione vera con licenza libera CC0, «Fireplace Sound loop» di PagDev
  (opengameart.org/content/fireplace-sound-loop; credito non richiesto), ridotta a un giro di 24 s che si ripete
  senza stacco (`public/lobby3d/sounds/caminetto.mp3`, 289 KB, fatto da `blender/suono_caminetto.py`); il volume cala
  allontanandosi. Prova d'ascolto: `/_prova-caminetto.html` nell'anteprima.
- **Fuori dalle vetrate una città di notte in 3D, in stile New York** (palazzi inventati): la sala è a un piano alto,
  davanti c'è un grande parco coi lampioni e oltre i grattacieli con le finestre accese, le corone art déco, le
  antenne con la luce rossa, i serbatoi d'acqua sui tetti, il fiume col ponte. **Riflessi veri** di specchio, vetri e
  lacca (richiesta del proprietario: «cura realisticamente i riflessi»).
  - Nel gioco la città diventa una foto a 360° fatta da Blender (`blender/textures/poker_citta.jpg`) che le vetrate
    mostrano secondo la direzione dello sguardo: camminando nella sala la vista cambia come con palazzi veri
    lontani, senza disegnare la città.
  - Riflessi nel gioco: una foto a 360° della sala (aggiornata quando cambiano le luci) per specchio, vetri e lacca.

## La sala nel gioco (8 dicembre 2026)

- `public/lobby3d/sala-poker.js` (lo crea `porta-segreta.js`, si aggiorna con la porta in `movimento.js`): carica
  `models/sala-poker.glb` e `models/poker.glb`, mette le luci (lampadario, tre luci per le applique e il bar, fuoco),
  gli urti (credenza, mobiletto, caminetto, bar, secchiello, tavolo, poltroncine, sgabelli) e il punto «Tablet della
  sala». La sala si disegna solo da dentro, o da fuori a porta aperta e vicini.
- **Vetrate:** il pannello `notte` diventa una finestra sulla foto a 360° `models/poker-citta.jpg` (punto scelto dalla
  direzione dello sguardo: u = 0,5 + atan2(-x, z) / 2π, v = 0,5 + asin(y) / π).
- **Riflessi:** una foto a 360° della sala da 128 punti (rifatta mezzo secondo dopo ogni cambio di luci) su specchio,
  vetri, lacca nera, marmo, ottone.
- **Fuoco:** le lingue di fuoco ondeggiano e salgono (rumore che scorre nel disegno), le braci pulsano, la luce del
  camino tremola; scoppiettio `sounds/caminetto.mp3` più forte vicino al camino, solo coi suoni accesi.
- **Tablet:** pannello con due righe da 8 colori e un cursore d'intensità (lampadario · applique e bar), caminetto,
  musica, porta, volume della musica (solo per sé, `localStorage` `sala-poker-volume`; il volume vero è il cursore alla
  2,6: preciso ai volumi bassi). Messaggio `{type: 'sala-poker', lampadario, applique, fuoco, musica}`
  (`server/club/messaggi.js`, `server/club/sala-poker.js`): solo da dentro la sala, al più 8 al secondo; stato
  `salaPoker` nell'elenco della Lobby (`lobby-hub.js`), letto da `portafoglio-app.js` (`app.salaPoker()`).
- **Musica:** Radio Swiss Jazz (`https://stream.srg-ssr.ch/m/rsj/mp3_128`, dalla lista delle radio); suona solo dentro
  la sala, entrando sale in 1,5 m e la radio del bancone scende a zero (`setRoomGain` in `radio.js`). Fuori dalla sala
  lo streaming si chiude.
- Prove: `tests/sala-poker.test.mjs`; nell'anteprima `/_prova-sala-poker.html` (dentro la sala, in silenzio; `?fuori`
  davanti alla porta, `?musica` con la musica accesa).
- **Da fare:** il poker (tappa 4).

## Luci, tende, buio e fuoco (8 dicembre 2026)

- **Buio totale** (richiesta del proprietario): luci a zero, caminetto spento e tende chiuse = tutto nero. Per questo:
  lampadine, paralumi e strisce del bar a intensità 0 non brillano più; braci nere a camino spento; nella sala si
  spengono anche le luci dell'atrio (passavano attraverso i muri, `luci.js`); la luce generale della Lobby (cielo e
  riflessi d'ambiente) dentro la sala segue le sue luci e scende a zero; tutto nella sala riflette la foto a 360°
  della sala stessa, non il cielo chiaro della Lobby (il parquet sembrava bianco). Le sole cose che fanno luce da
  sole: città, fuoco, applique e lampadario.
- **Tende** dal tablet (stato comune `tende`): le sei tende `tenda_0…5` (origine sul lato esterno) si allargano fino al
  centro della vetrata in un paio di secondi.
- **Colori più forti:** dentro la sala la luce generale è più bassa e prende il colore scelto per lampadario e
  applique; lampadario e applique più forti.
- **Volume del caminetto uguale per tutti**, come la radio (stato comune `volumeFuoco`, 0-100, di base 70), cursore
  nel tablet.
- **Luci della città (prova):** cursore provvisorio nel tablet, solo per sé (`localStorage` `sala-poker-citta`): si
  sceglie il valore e poi si fissa e si toglie.
- **Fuoco:** in `public/lobby3d/fuoco.js` (`FUOCO`: modo, altezza, larghezza, velocità, turbolenza, luminosità, tre
  colori, braci, luce, tremolio, scintille); pagina di prova coi cursori `/_prova-fuoco.html` («Copia i valori»): i
  valori scelti dal proprietario si scrivono in `FUOCO`.
- **Sedendosi nella sala il mouse si libera** (per ordinare subito al barman).

## Televisore, stazione, camino al centro (8 dicembre 2026)

- **Televisore** al posto del quadro sopra il camino, più grande del 50% (schermo 16:9 da 1,6 × 0,9 m, pezzi
  `televisore` e `schermo_tv`). Spento mostra il quadro della mano di poker; acceso, il canale scelto dal tablet **tra
  i preferiti del cinema** (`app.cinemaPreferiti()`, dal collegamento al cinema già aperto nella Lobby; YouTube no),
  **uguale per tutti** nella sala (stato comune `tv`: nome e indirizzo https), **volume di ognuno**, separato da
  quello del cinema (`localStorage` `sala-poker-tv-volume`). Codice `public/lobby3d/tv-sala.js`: il lettore della
  pagina del cinema (`cinema/lettore.html`) dietro la scena, in prospettiva sullo schermo, e lo schermo «buca» la scena
  come lo schermo del cinema (chi passa davanti lo copre). Un canale che non parte dopo 3 tentativi in un minuto si
  lascia stare (torna il quadro) finché non si cambia canale o si rientra. Solo dentro la sala. Nell'anteprima i
  preferiti veri non ci sono (niente server): `/_prova-sala-poker.html` ha due flussi di prova pubblici che si aprono
  anche lì (cartone libero di Mux, barre e suono di Apple), più due canali di notizie che dall'anteprima non arrivano.
- **Stazione della musica** dalla stessa lista della radio del bancone (`binottolandClubRadio.choose` con titolo
  «Musica della sala poker»; `stazione(id)` dà nome e indirizzi), **aperta sulla scheda dei preferiti della radio**
  (richiesta del proprietario; i preferiti della radio sono quelli salvati sul telefono, `docs/radio.md`), uguale per
  tutti (stato comune `stazione`, di base Radio Swiss Jazz), separata da quella del bancone.
- **Camino, televisore e mobiletto al centro del muro della porta, la porta nell'angolo** (scelta del proprietario,
  8 dicembre 2026: «la porta scompare»). Camino e TV al centro del tratto tra l'angolo ovest e il bancone (X -0,91);
  il mobiletto col tablet accanto al camino verso il bar (X 1,0). La porta, larga 1 m, è nell'angolo ovest, dietro la
  roulette della sala giochi (`SEC.x` -18,2; dentro X -3,475): da fuori ci si arriva passando tra la roulette e il muro
  ovest (provato camminando nell'anteprima). Aperta scorre **verso est**, fino a 16 cm dal camino. **Applique lontane
  dal televisore**, che se no le riflette: due ai lati della credenza (Y ±1,45), una sul muro della porta tra il
  mobiletto e il bancone (X 1,9), una sul muro del bar nell'angolo verso le vetrate (Y -2,8). (In mezzo, per poco, la
  porta è stata nel varco tra roulette e blackjack: una mia misura sbagliata diceva che dietro la roulette non si
  passava.)
- **Fiamme dritte:** il modello glb arriva con le coordinate della trama girate (0 in alto), e il fuoco le leggeva al
  contrario (fiamme larghe in alto); `fuoco.js` le raddrizza una volta e legge la trama capovolta.
- **Scoppiettio senza stacco:** gira con Web Audio (buffer in giro, `loopStart`/`loopEnd`) invece che con un
  `<audio>` in loop, che a ogni giro si fermava un attimo; se la Lobby 3D smette di disegnare il suono tace da solo.
  La pagina di prova della sala ora ha i suoni accesi (si sente il caminetto; `?silenzio` li spegne).
- **Cornici dei quadri** modanate (bordo, perlina, gola, piano, perlina, listello scuro verso la tela).

## Occhi da seduti (8 dicembre 2026, in tutta la Lobby)

Richiesta del proprietario: dovunque ci si sieda, la visuale è dagli occhi, mai dal petto. Sedendosi, `movimento.js`
(`altezzaSeduta`) misura con un raggio verso il basso l'altezza vera della seduta sotto il personaggio (divani, sedie
della sala tavoli, sgabelli, poltroncine e sgabelli della sala poker, divanetti del cinema): il corpo seduto ci sta
sopra e gli occhi 85 cm più su (su un divano da 44 cm restano a 1,29 m come prima). La stessa altezza va nella posa
(`y`), così gli altri ti vedono seduto sopra la seduta e non dentro. Il blackjack ha la sua visuale: sgabello da 68 cm,
quindi 24 cm sopra un divano (prima 20).

## Bar e barman (8 dicembre 2026)

Scelte del proprietario: **fila, una bevanda alla volta**; preparazione **lenta e scenografica**; il barman **porta il
bicchiere al posto** di chi l'ha ordinato (al tavolo, in piedi, o al bancone da dietro il bancone); si ordina anche dal
tavolo (il tasto «🍸 Chiedi al barman» c'è ovunque nella sala).

- Menu, ricette (tipo, bicchiere, colore, ghiaccio, guarnizioni, bottiglie), tempi e strada del barman in
  `public/bar-menu.js`, uguali per server e telefono. Il tempo di preparazione è quello dei gesti veri (vedi «Mosse
  del barman»): da circa 5 s (una spremuta) a 1,5 minuti (il Mojito, con la scala); poi cammina a 1 m/s, appoggia o
  porge e torna. Attorno al tavolo gira largo (raggio 1,95 m), esce dal fondo del bancone.
- Server `server/club/club-bar.js` (messaggio `{type: 'bar', action: 'ordina' | 'annulla', k, g}`): solo da dentro la
  sala, una bevanda per volta a testa, al massimo 12 in fila; annullare solo prima che il barman cominci. La fila
  (`bar`: ordini con l'inizio fissato `s`, e l'ora del server) va nell'elenco della Lobby; ogni telefono ne calcola gli
  stessi gesti (`cronologia`).
- Telefono `public/lobby3d/barman.js`: il personaggio del club con camicia bianca, gilet e papillon; per ogni bevanda
  una sequenza di gesti (prende il bicchiere, il ghiaccio, le bottiglie dalle mensole e versa, shaker, mixing glass,
  pestello, filtra, guarnisce), il liquido che sale; quando è libero asciuga un bicchiere col panno. In piedi il
  bicchiere passa in mano (evento `binottoland-bar`, `macchinette.js`) nella sinistra come la cola, si beve a sorsi con
  F, gli altri lo vedono (`drink: bar-<bevanda>[-g]` nella posa, accettato da `heldDrink` in `club-machines.js`).
- **Servizio al posto** (scelta del proprietario, 8 dicembre 2026): **al bancone** il barman, da dietro, appoggia il
  bicchiere sul piano davanti allo sgabello (posto `b0`…`b5`); **al tavolo** entra tra la poltroncina e quella dopo,
  con la sinistra toglie il bicchiere di prima dal portabicchieri (il cocktail di prima, vuoto, se c'è), con la destra
  ci mette il nuovo (posto `t0`…`t5`) e porta via il vecchio fino al banco. I bicchieri restano ai posti, uguali per
  tutti, per mezz'ora o finché ne arriva un altro (`posati` nello stato del bar: chiave `barPosati` del server,
  `posatiDa` e `postoBicchiere` in `bar-menu.js`). Nell'anteprima `ordinaDa('negroni', x, z)` ordina da un punto
  preciso (con `'2'` in fondo come Bruno).
- **Sul tavolo solo quello che si ordina** (scelta del proprietario): i bicchieri di whisky che stavano nei
  portabicchieri non ci sono più (`blender/poker_build.py`, il pezzo `bicchieri` non si fa).
- **Bere da seduti** (scelta del proprietario: tasto «Bevi»): seduto al posto dove il barman ti ha lasciato il
  bicchiere compare «🍸 Bevi · nome (F)» (`barman-menu.js`). Ogni sorso (messaggio `{type: 'bar', action: 'sorso'}`, uno
  al secondo) fa calare il liquido (`r`, sorsi rimasti) e il bicchiere sale alla bocca per 1,2 s e torna giù (`ts`, ora
  del sorso): lo vedono tutti. Vuoto, resta lì finché il barman non ne porta un altro.
- **Posti a sedere:** le 6 poltroncine del tavolo (verso il tavolo) e i 6 sgabelli del bar (verso il bancone), «Siediti».
- Prova `tests/club-bar.test.mjs`; nell'anteprima `/_prova-sala-poker.html` (`ordinaBruno('negroni', x, z)` fa
  ordinare un cliente finto).
- **Da guardare:** da seduti sugli sgabelli alti gli altri ti vedono seduto più in basso (la posa «seduto» è quella
  dei divani).

## Mosse del barman (8 dicembre 2026, stile classico elegante: scelta del proprietario)

- **In Blender:** `blender/barman-mosse.blend` (la sala collegata da `sala-poker.blend`, così resta aggiornata; il
  personaggio da `personaggio.blend` con gilet e papillon), script `blender/barman_mosse.py`: per ogni mossa le chiavi
  dicono la posa del corpo e dove stanno i pugni e i pollici delle due mani; braccio e avambraccio li calcola lo
  script (e gira l'avambraccio sul suo asse, così una bottiglia si inclina come versando davvero). Le cose in mano
  stanno lungo il pollice (prese per ognuna). Le mosse sono sulla linea del tempo una dopo l'altra coi marcatori:
  riposo, asciuga, bicchiere (e accanto), prendi shaker / mixing glass, ghiaccio, prendi dalla mensola bassa, sali sulla
  scala (mensola in mezzo e in alto), versa, dosa col jigger, stappa, shaker, mescola, pesta, filtra, guarnisce (e
  accanto), pronto (e accanto), porta (pose per camminare), porge al bancone, appoggia al tavolo, caffè. Lo script
  scrive `public/lobby3d/models/barman-mosse.json` (fotogramma per fotogramma, 30 al secondo).
- **Scala da bar** (scelta del proprietario: il barman non arriva alle mensole alte): barra d'ottone lungo il mobile e
  scaletta con quattro gradini di mogano (`scala_bar`, `barra_scala` in `sala_poker_bar.py`). Chiusa sta in fondo al
  bar verso le vetrate; per una bottiglia in mezzo o in alto il barman la spinge fin lì, la apre, sale 2 o 3 gradini,
  prende la bottiglia, scende e la richiude; finita la bevanda la riporta in fondo.
- **Posto di lavoro:** gli attrezzi che prende in mano sono pezzi a parte attorno a lui (`attrezzo_shaker`, `_mixing`,
  `_jigger`, `_colino`, `_cucchiaio`, `_pestello`, `_paletta`), il pozzetto del ghiaccio alla sua destra.
- **Nel gioco** (`public/lobby3d/barman.js`): la sequenza dei gesti di ogni bevanda (`sequenza` in `bar-menu.js`, uguale
  per server e telefono): bicchiere (e shaker o mixing glass), pesta, ghiaccio, poi per ogni bottiglia va a prenderla
  (alla mensola bassa o con la scala), torna, dosa o versa, la rimette; shakera o mescola, filtra, guarnisce, prende il
  bicchiere pronto. Camminando dietro il bancone le gambe vanno e il busto tiene la posa dell'ultima mossa. Il liquido
  sale mentre versa, il ghiaccio e la guarnizione compaiono quando li mette. Quanto dura ogni mossa sta in `MOSSE`
  (`bar-menu.js`, controllato da `tests/club-bar.test.mjs` sul file di Blender); le bottiglie e la loro mensola in
  `BOTTIGLIE`.

## Suoni del bar (8 dicembre 2026)

Scelta del proprietario: registrazioni vere libere. Nove registrazioni CC0 da Freesound (licenza controllata sulla
pagina di ognuna, elenco in `blender/suoni_bar.py`), tagliate e ridotte da quello script in `public/lobby3d/sounds/bar/`
(10 suoni, 330 KB): ghiaccio, versare, shaker (in giro mentre shakera), ghiaccio che gira (mescolando), tappo dello
champagne, bicchiere appoggiato, cin (quando prende il bicchiere pronto), macchina del caffè, sorso, brusio della sala
(in giro, piano, sempre dentro la sala). Più forti vicino a dove succedono, solo dentro la sala e coi suoni accesi
(`suoni-bar.js`, `suonoBar` in `sala-poker.js`).

## Smoking nella sala (8 dicembre 2026)

Scelta del proprietario: chi entra nella sala poker si veste da solo in **smoking nero classico** (giacca e pantaloni
neri, revers di raso lucido, camicia bianca coi bottoncini, papillon nero, niente lupo sul petto); uscendo tornano i
colori scelti. Vale per tutti (il mio personaggio e quelli degli altri, ognuno lo vede dalla posizione), non per il
barman. Pezzo `smoking` del modello della sala (pettino, revers, bottone; `smoking` in `sala_poker_build.py`) e il
papillon del barman, attaccati al busto (`public/lobby3d/smoking.js`). `setLook` (personaggio.js) conosce l'«abito»:
colori che coprono quelli scelti finché resta messo.

## Impostazioni salvate e valori base (8 dicembre 2026)

- **Tutto resta salvato sul server** (scelta del proprietario): lo stato comune della sala (luci, caminetto, musica,
  tende, stazione, televisore, volume del caminetto: c'era già, chiave `salaPoker`) e ora anche i valori personali di
  ognuno: volume della musica, volume del televisore, luci della città (messaggio `sala-poker-pref`, chiave
  `salaPokerPref:<id>`; il telefono li chiede entrando e li manda quando cambiano).
- **Pannellino provvisorio dei valori base** (solo l'amministratore: tasto «🛠 Valori base» nel tablet,
  `public/lobby3d/sala-poker-base.js`): cursori numerati con tutti i valori (colori e intensità delle luci, caminetto,
  musica, tende, volumi, luci della città e l'aspetto del fuoco: modo, altezza, larghezza, velocità, turbolenza,
  luminosità, braci, luce, tremolio, scintille), ognuno col suo numero; l'effetto si vede subito. «💾 Salva come base»
  li salva sul server (`salaPokerBase`). L'aspetto del fuoco salvato vale per tutti. Quando i valori sono scelti il
  pannellino si toglie.
- **Tasto «⟲ Impostazioni base» nel tablet** (per tutti): rimette luci, caminetto, musica, tende e volume del caminetto
  ai valori base per tutti nella sala, e a chi lo preme anche i suoi volumi e le luci della città. Stazione e
  televisore restano.

## Porta segreta: chi la vede (8 dicembre 2026)

Scelta del proprietario: da fuori la porta si svela (tasto «Apri porta segreta») e si apre **solo all'amministratore e a
chi ha almeno 150 BTN nel saldo** (`SVELA_BTN` in `public/bar-menu.js`; controllato in `porta-segreta.js` e dal server in
`messaggi.js`). Aperta, la vedono tutti e possono entrare; da dentro chiunque la chiude o la riapre. **Da provare sul telefono:** quanto pesa la sala (circa 96.000 triangoli in più
  con il tavolo), i riflessi, il volume della musica su iPhone (lì il volume di una radio non si può abbassare dalla
  pagina: suona al volume del telefono).

## Modello

`blender/poker_build.py` → `blender/poker.blend` e `public/lobby3d/models/poker.glb` (circa 45.000 triangoli, 1,5 MB;
le poltroncine sono metà dei triangoli). Si rifà tutto senza finestra:

    blender -b --factory-startup --python blender/poker_build.py -- salva

Disegna anche `blender/textures/poker_panno.png` (panno) e `velluto_rombi.png` / `velluto_rombi_rilievo.png` (rombi
del velluto, colore e rilievo: i rombi non sono triangoli). Z in alto, centro del tavolo all'origine; posto 0 verso -Y,
poi in senso antiorario ogni 60 gradi.

- `gambe`, `piano` (anello nero coi buchi, filetto d'ottone, sottopiano), `bordo`, `panno` (UV da 0 a 1 sul quadrato
  ±0,556 m), `portabicchieri`, `bicchieri`: fermi.
- `bottone`: origine al centro del fondo, il gioco lo sposta sui vuoti `bottone_k`.
- `sedia_base_0…5` (ferme) e `sedia_0…5` (girevoli, origine sul perno a 36 cm, il davanti +Y locale verso il tavolo,
  come gli sgabelli del blackjack). Cuscino a 47,5 cm, braccioli a 62, schienale a 80.
- Vuoti per il gioco, per ogni posto k: `carte_k`, `puntata_k`, `pila_k`, `bottone_k` (sul panno, -Y locale verso chi
  siede); `centro_carte` (le 5 carte comuni) e `piatto`.
- Misure stampate dallo script: poltroncine a 1,10 m dal centro, (0; -1,1), (0,953; -0,55), (0,953; 0,55), (0; 1,1),
  (-0,953; 0,55), (-0,953; -0,55).
