# Tasti a schermo: censimento, regole e dashboard proposte

[← Binottoland](../README.md)

Analisi di Fable dell'8 dicembre 2026, in sola lettura sul codice. Richiesta del proprietario: una volta per tutte, tutti
i tasti di Binottoland che compaiono sullo schermo devono stare in posti fissi e prevedibili e avere lo stesso aspetto.

Qui dentro: 1) dove sono oggi tutti i tasti, 2) le regole di Telegram, Android, iPhone e computer, 3) tre dashboard
proposte, da confrontare, con lo stile unico, 4) la pagina di esempio, 5) cosa resta da scegliere. **Niente è deciso**:
il proprietario ha chiesto proposte invece di domande, quindi resta una scelta sola, quale delle tre. Questo documento
e la pagina `anteprima/_prova-tasti.html` sono gli unici due file creati; nessun file che esisteva è stato toccato (quindi `docs/stato.md` e la tabella di `CLAUDE.md` non ne parlano
ancora: li aggiorna chi farà il lavoro sul codice).

## In breve

- **Quanti sono.** Circa 600 comandi, contati a mano dal codice (il numero preciso dipende da cosa si conta: ogni
  gessetto della Lavagna, ogni bevanda del bar). Circa **160 stanno sopra una scena** (Lobby 3D, sala poker, Lunapark,
  Zona, giochi a tutto schermo): sono quelli che si possono accavallare, e sono tutti nella pagina di esempio. Gli
  altri stanno dentro pagine che scorrono, menu e finestre: non si accavallano, ma hanno stili diversi.
- **Quanti stili.** Circa 25 famiglie diverse di colori, bordi, raggi e misure (elenco al punto 1.9).
- **Quanti posti per uscire.** Lo stesso tasto («torna indietro») ha 10 nomi e sta in 5 posti diversi.
- **I guasti più grossi**, in ordine:
  1. In sala poker «?» e «🍸 Chiedi al barman» si accavallano, e i due tasti del bar stanno sopra a tutto, a 12 px dal
     bordo, senza margine sicuro (P1).
  2. Sul telefono in orizzontale la colonna dei tasti della Lobby 3D non ci sta: con macchinette, slot, roulette,
     blackjack e poker sale sopra la barra in alto ed esce dallo schermo (P2). In verticale, alla roulette e al
     blackjack, diventa un blocco alto fino a 330 px che copre il tavolo (P3).
  3. Lunapark e Zona Operativa non conoscono i margini di Telegram: a schermo intero «✕ Esci» e «☰» finiscono sotto i
     tasti di Telegram (P4). Nella Zona i tasti sono a pixel fissi dal bordo e in orizzontale si coprono tra loro (P5).
  4. Molti tasti sono più piccoli del minimo per il dito: 38 px nella Lobby 3D sul telefono, 27-32 px nella Lobby
     classica (P11).
- **Scelta del proprietario (8 dicembre 2026): dashboard 2 · Plancia, stile «Scuro e oro».** Cosa va sistemato nella
  Plancia è al punto 5.1.
- **La dashboard.** Vale dove sei il personaggio (Lobby 3D, sala poker, Lunapark); la Zona Operativa e i giochi a tutto
  schermo tengono la loro interfaccia. Tre proposte al punto 3: **1 · Cornice** (tasti sui bordi, consigliata),
  **2 · Plancia** (tutto in una fascia in basso), **3 · Essenziale** (uscita, azione e un tasto «☰» per il resto).
  Nel cruscotto Cornice ed Essenziale passano 288 prove su 288, la Plancia 240.
- **Lo stile.** Sette stili dei tasti tra cui scegliere (punto 3.5): Scuro e oro, Giallo, Nero e oro, Circolo, Vetro,
  Neon, Chiaro. Consigliati «Scuro e oro» o «Circolo»; «Giallo» e «Vetro» su certi sfondi non si leggono.

## Come leggere le tabelle

- **Nasce in**: file e riga dove il tasto viene creato; per lo stile, il file e la riga della regola.
- **Posto di oggi**: «+34» vuol dire 34 px oltre il margine sicuro di quel lato. Margini: **M✓** usa i margini completi
  (telefono più Telegram, cioè `--ui-safe-*` di `public/app.css:1674-1687` o la stessa somma ricalcolata nel gioco);
  **M tel** usa solo il margine del telefono (`env(safe-area-inset-*)`), non quello di Telegram; **M no** nessun
  margine su quel lato.
- **Colonna** = la colonna del telefono della Lobby 3D (`.l3d-dock`, `public/lobby3d/stile.js:15`): in basso a
  sinistra, +12 da sinistra e +158 dal fondo, sopra il cerchio; cresce verso l'alto, larga al massimo il 70% dello
  schermo, `z-index` 2. L'ordine dall'alto è: 1 volumi e scritte, 2 tasti del gioco, 3 uscita e cibo, 4 azione.
- **Stile**: una sigla, spiegata al punto 1.9.
- **Dove**: T telefono, C computer, TC tutti e due.
- Tutta la Lobby 3D sta dentro `.l3d` (`position:fixed; inset:0; z-index:60`, `stile.js:3`); i numeri di `z-index` delle
  righe valgono lì dentro, salvo dove è scritto «sopra a tutto».

## 1. Censimento

### 1.1 Lobby 3D: sempre in vista e camminando

| Tasto | Quando | Nasce in | Posto di oggi | Misura | Stile | Dove | Tastiera | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| «✕ Lobby classica» | sempre | `lobby3d/lobby3d.js:92`, `stile.js:6-9` | barra in alto, a sinistra, +10 +10, M✓ | alto 38 | S1 (C), S2 (T) | TC | nessuno | sul telefono sparisce al flipper e al balilla (`lobby3d.js:590`) |
| nome della stanza (scritta) | sempre | `lobby3d.js:92`, `stile.js:17`, testo `movimento.js:348` | barra in alto, spinto a destra | alto 32 | pillola scura | TC | | non è un tasto |
| «Vista dagli occhi» / «Vista esterna» | sempre | `lobby3d.js:453-457` | barra in alto, ultimo a destra | alto 38 | S1, S2 | TC | V | sul telefono stretto il testo viene tagliato (`stile.js:8`) |
| saldo «N BTN · N gettoni» (scritta) | sempre | `lobby3d/portafoglio.js:13-17` | alto al centro, +50, M✓, z 5 | alto 28 | pillola marrone | TC | | non è un tasto; sul computer al balilla finisce sotto la riga di stato (P8) |
| «?» comandi | sempre | `lobby3d/sedute.js:124-130` | alto a destra, +12 +64, M✓, z 6 | 38 × 38 | S1 o S2 tondo | TC | H | in sala poker si accavalla con «Chiedi al barman» (P1) |
| pannello dei comandi | dopo «?» | `sedute.js:131-136` | sotto il «?», +12 +110, largo fino a 340, z 6 | | riquadro scuro | TC | H, Esc | coperto dai tasti del bar |
| tasto d'azione «Apri · … (E)», «Usa · …», «Ritira · …», «Siediti», «… · Gioca», «Gioca · … · 1 gettone», «Avvia Pong», «Metti 1 gettone · Zona Operativa», «Accarezza Birzebugia», «Premi il pulsante · porta del Lunapark», «Apri porta segreta», «Posa lo sgabello (G)» | vicino a qualcosa | `lobby3d.js:93`, `stile.js:18-21`, testi `movimento.js:246-320`, `sgabelli.js:190` | C: basso al centro +34, M✓ · T: Colonna, ordine 4 | C: alto 46 · T: alto 38 | S3 (C), S2 (T) | TC | E o Invio (G per lo sgabello) | sul computer è l'unico tasto oro; sul telefono è uguale agli altri |
| cerchio per muoversi | camminando | `lobby3d.js:93`, `stile.js:23-24` | basso a sinistra +26 +26, M✓ | 120 × 120 | cerchio bianco trasparente | T | W A S D, frecce | il tocco vale in tutto il quarto in basso a sinistra (`comandi.js:230-235`) |
| cerchio per guardare | camminando | `stile.js:26` | basso a destra +26 +26, M✓ | 120 × 120 | come sopra | T | mouse | |
| 🐈 Chiama Birzebugia | camminando | `lobby3d/comandi.js:377-395` | arco attorno al cerchio di destra: 0 px dal margine destro, +130 dal fondo, z 3 | 58 × 58 | S4 | T | C | attaccato al bordo, nella fascia del gesto «indietro» di Android (P9) |
| ⤒ Salta | camminando | `comandi.js:379` | arco: +57 da destra, +149 dal fondo | 58 × 58 | S4 | T | Spazio | |
| 👊 Colpo | camminando | `comandi.js:380` | arco: +114, +130 | 58 × 58 | S4 | T | clic sinistro | |
| 🛡️ Parata | camminando | `comandi.js:381` | arco: +146, +79 | 58 × 58 | S4 | T | tasto destro tenuto | |
| ⬇️ Abbassati | camminando | `comandi.js:382` | arco: +141, +20 | 58 × 58 | S4 | T | Ctrl sinistro tenuto | |
| volumi «Cinema», «Radio», «Flipper» (3 cursori) | vicino a chi suona | `lobby3d/mixer.js:49-52`, `sala-giochi.js:160-167` | C: basso a destra, +48 dal fondo, **8 px dal bordo, M no** · T: Colonna, ordine 1 | | etichetta e cursore | TC | | sul computer senza margine a destra (P14) |
| «Prendi · G» / «Posa · G» | vicino a uno sgabello | `lobby3d/sgabelli.js:63-67`, `:124` | T: Colonna, ordine 2 · C: **non si vede** (`sgabelli.js:187`), solo «· Prendi (G)» nel tasto d'azione | alto 38 | S2 | T | G | |
| «↑ W», «↓ S», «Molleggia» (〰) | seduto sullo sgabello | `sgabelli.js:126-132` | T: Colonna, ordine 2 · C: non si vedono | 38 × 38 | S2 tondo | T | W, S, Spazio | |
| «Entra nel cinema», «Alzati» | seduto | `lobby3d/sedute.js:91-102` | C: basso al centro +8, M✓ · T: Colonna, ordine 3 | alto 38 | S1, S2 | TC | E, Esc | |
| avviso rosso o scuro, «Riconnessione…» (scritta) | errore o collegamento caduto | `lobby3d/avvisi.js:5-18` | alto al centro, +104 (C) o +118 (T), M✓, z 6 | | riquadro rosso | TC | | stesso posto del riquadro della Lega (P18) |
| riquadro Lega: «Iscriviti · 1 BTN», «Non ora» | entrando in sala tavoli | `lobby3d/portafoglio.js:121-127` | alto al centro, +86, largo fino a 340, z 7 | tasti alti 40 | S7 | TC | | |
| bacheca: «✕», tasti degli avvisi («Entra», «Riprendi»…), «Invia» della chat | bacheca aperta | `lobby3d/bacheca.js:197`, `:212-221` | dentro il foglio della bacheca, che è disegnato in prospettiva | ✕ 68 × 68 (nel foglio) | viola pieno | TC | Esc | la misura sullo schermo dipende dalla distanza |
| misure della Lobby 3D (scritta) | Debug acceso | `lobby3d/misure.js:15` | basso a sinistra +8 +160, z 5 | | verde su nero | TC | | sta sopra la Colonna; solo per chi sviluppa |

### 1.2 Lobby 3D: macchinette, slot, roulette, blackjack

Sul telefono tutti questi tasti finiscono nella Colonna; sul computer in file una sopra l'altra, in basso al centro.

| Tasto | Quando | Nasce in | Posto di oggi | Misura | Stile | Dove | Tastiera | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| «Esci (Esc)» | davanti a una macchinetta, slot, roulette, blackjack | `lobby3d/macchinette.js:722-737` | C: basso al centro +8 · T: Colonna 3 | alto 38 | S1, S2 | TC | Esc | |
| «Mangia · …», «Bevi · …» (snack, popcorn, hot dog) | con il cibo in mano | `macchinette.js:723-737`, testo `:1018` | C: basso al centro +60 · T: Colonna 3 | alto 38 | S1, S2 | TC | F | stesso posto della riga delle slot e dei tasti del poker (P7) |
| «Bevi · …» (cola, birra) | con la bibita in mano | `macchinette.js:724-737`, testo `:1040` | C: basso al centro +112 · T: Colonna 3 | alto 38 | S1, S2 | TC | F | |
| «Punta 1», «Punta 2», «Punta 3» (o 1 · 2 · 5 · 10) | alla slot | `macchinette.js:740-754`, `:832` | C: basso al centro +60 · T: Colonna 2 | alto 38 | S1, S2; scelto: contorno giallo di 3 px | TC | 1 2 3 4 | |
| «Tira la leva · N gettoni», «Gira · …», «Giro gratis · ne restano N» | alla slot | `macchinette.js:751-753`, `:838-844` | nella stessa riga | alto 38 | S1, S2 | TC | Spazio, Invio | non è messo in evidenza |
| «Prendi · N gettoni · N BTN» | vincita nel vassoio | `macchinette.js:792-823` | C: basso al centro +112 (alla roulette +184) · T: Colonna 2 | alto 38 | S1, S2 | TC | P | |
| tasti sui pannelli di macchinetta, popcorn, hot dog, birre, cambia-gettoni | davanti alla macchinetta | `lobby3d/vending.js`, `popcorn.js:17-19`, `hotdog.js:95-100`, `birre.js`, `gettoni.js` | disegnati sull'oggetto in 3D | | quello dell'oggetto | TC | | non sono tasti dell'interfaccia: restano dove sono |
| roulette: «Fiche 1 · 5 · 10 · 25», «Togli», «Lancia» | seduto alla roulette | `lobby3d/roulette.js:105-126` | C: basso al centro +60 · T: Colonna 2 | alto 38 | S1, S2 | TC | 1-4, T, Spazio | |
| roulette: riga «Fiches N · puntata N…» (scritta) | seduto | `roulette.js:121-125` | C: basso al centro +104 · T: Colonna 1 | | testo giallo chiaro | TC | | |
| roulette: «Compra fiches:» «1 · 5 · 10 · 20 BTN», «N gettoni» | seduto | `roulette.js:127-145` | C: basso al centro +136 · T: Colonna 2 | alto 38 | S1, S2 | TC | | con «Prendi» fa quattro file sul computer |
| blackjack: «Fiche 1 · 5 · 10 · 25», «Togli», «Dai le carte», «Carta», «Stai», «Raddoppia», «Dividi», «Resa», «Assicurazione» | seduto al blackjack | `lobby3d/blackjack.js:246-274` | C: basso al centro +60 · T: Colonna 2 | alto 38 | S1, S2 | TC | 1-4, T, Spazio, S, D, P, R, A | 12 tasti in una fila: si vedono solo quelli della fase |
| blackjack: scritta di stato e «Compra fiches» (5 tasti) | seduto | `blackjack.js:275-287` | C: +104 e +136 · T: Colonna 1 e 2 | alto 38 | S1, S2 | TC | | |

### 1.3 Lobby 3D: flipper, balilla, air hockey, ping pong

| Tasto | Quando | Nasce in | Posto di oggi | Misura | Stile | Dove | Tastiera | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| flipper «✕» | giocando | `lobby3d/sala-giochi.js:168-172` | **alto a destra** +14 +10, M✓, z 5 | 46 × 46 | S5 | T | E, Esc | la barra in alto intanto sparisce |
| flipper: «Flipper sinistro», «Leva», «Flipper destro» | giocando | `lobby3d/flipper3d.js:443-461`, `:477-479` | basso al centro +10, z 4 | larghi 84 | gialli (T), barre (C) | TC | Z, S, M, Spazio | sul computer sono solo indicatori |
| flipper: riga d'aiuto (scritta) e riquadro tratteggiato della leva | giocando | `flipper3d.js:462-485` | +46 (C) o +70 (T); riquadro dal 75% in giù, **fino al bordo** | | | TC | | |
| balilla «✕» | al tavolo | `lobby3d/balilla.js:233-239`, `:805` | **basso a destra** +14 +18, M✓, z 4 | 46 × 46 | S5 | T | E, Esc | |
| balilla «🔄» cambia coppia | al tavolo | `balilla.js:252-257` | basso a sinistra +14 +18 | 46 × 46 | S6 | T | Q, 1, 2 | in orizzontale con la tacca tocca «Vista» (P8) |
| balilla «⚙» taratura e i suoi 4 cursori | al tavolo | `balilla.js:287-300` | alto a sinistra +14 +64; pannello a +118 | 46 × 46 | S6 | T | | |
| balilla: riquadro di gioco, «↕ Vista», «🔍 Zoom» | al tavolo | `balilla.js:258-274` | dal 72% dell'altezza in giù: gioco al 30-68% della larghezza, Vista al 13-26%, Zoom al 72-85% | | tratteggiati | T | mouse | |
| balilla: riga di stato (scritta) | al tavolo | `balilla.js:242-249` | alto al centro +12 (T) o +58 (C), z 4 | | riquadro scuro | TC | | sul computer copre il saldo (P8) |
| air hockey: scritta e «Di nuovo» | seduto; a fine partita | `lobby3d/airhockey.js:179-191` | C: +60 e +96 al centro · T: Colonna 1 e 2 | alto 38 | S1, S2 | TC | Spazio, Invio | |
| ping pong: scritta e «⚫ Attacco… / 🔴 Difesa…» | giocando | `lobby3d/pingpong.js:223-251` | C: +60 e +96 al centro · T: Colonna 1 e 2 | alto 38 | S1, S2 | TC | tasto destro | testo lungo: sul telefono va a capo |

### 1.4 Sala poker

| Tasto | Quando | Nasce in | Posto di oggi | Misura | Stile | Dove | Tastiera | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| «🍸 Chiedi al barman» | dentro la sala | `lobby3d/barman-menu.js:6-15` | `position:fixed`, alto a destra +96, **12 px dal bordo, M no a destra**, `z-index` 2147483000 (sopra a tutto) | alto 36 | S8 | TC | nessuno | si accavalla col «?» (38 px a +64: finisce a +102) (P1) |
| «🍸 Bevi · …» | seduto dove c'è il tuo bicchiere | `barman-menu.js:16-29` | come sopra, +140 | alto 36 | S8 | TC | F | la F è anche di «Mangia» e «Bevi» (P7) |
| menu del bar: bevande, «Con ghiaccio», «Annulla il mio ordine», «Chiudi» | dopo «Chiedi al barman» | `barman-menu.js:57-110` | finestra al centro | tasti alti 36-40 | nero e oro | TC | Esc | |
| tablet della sala: colori, cursori, stazione, canali, «Chiudi»; «Valori base» (admin) | «Apri · Tablet della sala (E)» | `lobby3d/sala-poker.js:508-660`, `sala-poker-base.js:31-131` | finestra al centro | | nero e oro | TC | Esc | |
| torneo: riga di stato (scritta) | vicino o seduto al tavolo | `lobby3d/poker.js:116-125` | `position:fixed`, basso al centro +150 (T) o +64 (C), M✓, `z-index` 2147482000 | | testo su nero | TC | | |
| torneo: «−», cursore, «+», «½ piatto», «Piatto» | tocca a te | `poker.js:129-160` | sopra i tasti | alto 36 | S8 | TC | | |
| torneo: «Iscriviti · N BTN», «Pronto», «Rientra», «Lascia», «Chiama / Check», «Punta / Rilancia a N», «All-in», «Mostra le carte» | seduto | `poker.js:134-189`, `:281-301` | fila sotto il cursore | alto 36 | S8, oro pieno per i principali | TC | X, K, R, A | sul telefono in orizzontale arriva alla barra in alto (P7) |

### 1.5 Lobby classica, Giochi, Impostazioni, Radio (pagine che scorrono)

Qui i tasti stanno nel testo della pagina, uno dopo l'altro: non si accavallano. La pagina rispetta i margini
(`.shell`, `app.css:1688-1691`). Elenco per famiglie; lo stile di tutti è S9 (pieno) o S10 (`.alt`).

| Tasti | Nasce in | Posto di oggi | Misura | Note |
| --- | --- | --- | --- | --- |
| schede «Lobby», «Giochi», «Impostazioni» | `index.html:7`, `app.css:83-103`, `:529-537` | in cima alla pagina | **alte 32** | sotto il minimo |
| «3D», «⤡ / ⤢» (solo computer), 🔔 | `index.html:10`, `app.css:3339-3371`, `notices.js:38-43` | a destra nella riga del profilo | **30 × 30** | sotto il minimo |
| «Persone», icone dei giochi preferiti, «Attiva», «Più tardi», classifica «Persone · Contro AI · Number», «Invia» della chat, tasti dei tavoli | `index.html:10-24`, `lobby-classica.js:114-381`, `my-games.js:53` | nella pagina | 44 di base (`app.css:157`) | |
| barra della radio «Radio ⌄» e «▶» | `index.html:91`, `app.css:1470-1491` | in fondo alla pagina, fissa | **alta 27** | sotto il minimo |
| schermo della Radio: «← Indietro», ☆, ▶, volume, cerca, 16 generi, «Preferiti · Italia · Mondo», stazioni con la stella, «Mostra altre», «Aggiorna elenco» | `index.html:91`, `app.css:3093-3294` | pagina intera sopra tutto (`z-index` 60), M✓ | 38-52 | due regole per i margini, una vecchia (`:3103`) e una nuova (`:3281`) |
| Giochi: cerca, «Tutti · Da solo · In compagnia · A turni», tasti delle carte («Singolo», «Multiplayer», «Gioca», «Apri una sala»: 33), «Riprendi tavolo» | `index.html:30-61`, `app.css:2497-2503`, `:2582-2585` | nella pagina | **30** nelle carte di «Arcade e sport» | sotto il minimo |
| scheda del gioco (dal basso): modi, stella | `game-info.js`, `app.css:3573-3608` | foglio dal basso, `z-index` 60 | 44 | usa `--safe-bottom`, che nell'app non è definita: resta solo il margine del telefono (P15) |
| campanella: «Segna tutti letti», tasti degli avvisi, × | `notices.js:46-112`, `app.css:4137-4146` | foglio dall'alto, M✓ | 44 | |
| Impostazioni: profilo, 3 interruttori, «Aspetto», «Bassa · Media · Alta», archivio, informazioni, segnala, debug, backup, versione; sotto-pagine con «‹ Impostazioni», 18 colori, 3 misure del testo | `index.html:62-70`, `settings.js` | nella pagina | 44 | due scritte diverse per tornare: «‹ Impostazioni» e «← Impostazioni» |
| finestre: nuovo tavolo, Golf, patta (2 tasti ognuna) | `index.html:71-91`, `app.css:806-813`, `:1692-1695` | al centro, `z-index` 20, M✓ | 36 (`app.css:797-801`) | |
| tavolo dei giochi da tavolo: «← Lobby», «Ruota», 5 tasti del replay, promozione, «Passa il turno →», «Chiudi partita», «Offri patta», «Reclama patta», «Archivia», «Elimina definitivamente», «Prossima manche», «Avvia partita», 7 tasti di UNO, e i tasti creati dal gioco (carte, navi, tessere) | `index.html:28`, `tavolo-app.js`, `board-games-ui.js`, `uno-ui.js`, `scopa-ui.js`, `sea-cards-ui.js` | nella pagina | 30-44 | «← Lobby» alto 30; i tasti creati dai giochi non sono stati contati uno per uno |
| riga di comando (admin) | `riga-comando.js:25-50` | striscia in cima, **M no** | | solo computer, tasto ` |
| etichetta «AMBIENTE DI PROVA» (scritta, solo staging) | `app.css:3476-3490` | alto al centro, +2, `z-index` 1000 | | sopra a tutto, anche ai giochi |

### 1.6 Lunapark e Zona Operativa

Si aprono nello stesso riquadro a tutto schermo (`#zona-overlay`, `index.html:95`, `z-index` 70). **Non ricevono i
margini di Telegram**: `lunapark-ponte.js` e `zona-ponte.js` non mandano il messaggio «insets» che gli altri giochi
ricevono da `gioco-link.js:29`.

| Tasto | Quando | Nasce in | Posto di oggi | Misura | Stile | Dove | Tastiera | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Lunapark «✕ Esci» | sempre | `lunapark/index.html:18`, `lunapark.css:28-39` | alto a sinistra, +10 dal margine del telefono, **10 px dal bordo sinistro**, M tel | alto 33 | S11 scuro | TC | | a schermo intero sta sotto i tasti di Telegram (P4) |
| Lunapark «Lunapark» (scritta), avviso | sempre | `lunapark.css:40-50`, `:132-143` | alto al centro +14 e +50, M tel | | viola scuro | TC | | come sopra |
| Lunapark tasto d'azione «… (E)» | vicino a qualcosa | `lunapark/main.js:359-369`, `lunapark.css:51-67` | basso al centro +48, M tel | alto 39 | S11 giallo pieno | TC | E | sul telefono stretto tocca cerchio e 🛡️ (P6) |
| Lunapark secondo tasto «… (F)» | su certe giostre | `main.js:370-379`, `lunapark.css:68-81` | basso al centro +100 | alto 39 | S11 rosa | TC | F | |
| Lunapark «👁 Vista (V)» | sempre o sulla giostra | `lunapark.css:88-94`, `main.js:1013-1017` | basso a destra +184, **24 px dal bordo** | alto 33 | S11 scuro | TC | V | spostato qui perché in alto lo coprivano i tasti di Telegram (`lunapark.css:86-87`) |
| Lunapark «⏏ Scendi» | su una giostra | `lunapark.css:97-109` | basso a destra +232, 24 px | alto 35 | S11 rosso | TC | Esc | |
| Lunapark ⤒ ⬇️ 👊 🛡️ | camminando | `lunapark.css:144-177` | basso a destra: 24 e 92 px dal bordo, +112 e +44 dal fondo | 58 × 58 | S4 senza bordo | T | Spazio, Ctrl, clic, tasto destro | a griglia, non ad arco come nella Lobby |
| Lunapark cerchio per muoversi | camminando | `lunapark.css:178-196` | basso a sinistra, **28 px dal bordo**, +40 | 120 × 120 | cerchio | T | W A S D | |
| Lunapark «📻» volume | sempre | `lunapark.css:111-131` | basso a destra +8, 24 px | alto 30 | S11 scuro | TC | | |
| Zona «SPARA» | in gioco | `zona/index.html:36`, `zona.css:47-49` | basso a destra: 24 px (o il margine del telefono) dal bordo, **120 px dal fondo, M no** | 84 × 84 | S12 rosso | T | clic | |
| Zona «MIRA», «RIC.», «SALTA», «GIÙ», «ARMA» | in gioco | `zona.css:50-54` | a pixel fissi: 120/180, 30/220, 120/100, 190/60, 30/300 (da destra / dal fondo), **M no** | 62 × 62 | S12 | T | tasto destro, R, Spazio, Ctrl o C, rotella o Q | in orizzontale si coprono (P5) |
| Zona «PRENDI» | vicino a un'arma | `zona.css:55` | basso al centro, 120 px dal fondo, M no | alto 62 | S12 pillola | T | E | in verticale copre «SALTA» (P5) |
| Zona «☰» | in gioco | `zona.css:56` | alto a destra, 12 px o il margine del telefono, M tel | 44 × 44 | S12 quadrato | T | Esc | sotto i tasti di Telegram (P4) |
| Zona levetta | in gioco | `zona/controls.js:153-158`, `zona.css:57-58` | compare dove tocchi, nella metà sinistra | 110 × 110 | cerchio | T | W A S D | |
| Zona menu: «Gioca», «Sfida: 60 secondi», «Gioca online», «Rossa · Blu · Automatica», 2 cursori, «Esci» | menu | `zona/index.html:50-63`, `zona.css:35-43` | finestra al centro, 16 px dal bordo, M no | alto 43 | S12 giallo pieno | TC | | |

### 1.7 Giochi a tutto schermo

Biliardo, F1, Golf, Moto Trial, Ruggine 89, Acquedotto!, Lunar Lander ricevono i margini completi dall'app
(`gioco-link.js:29`, `arcade/bridge.js:5-6`): M✓, salvo dove è scritto.

| Gioco | Tasti a schermo | Nasce in | Posto di oggi | Misura | Stile | Note |
| --- | --- | --- | --- | --- | --- | --- |
| Biliardo | effetto (◉), «🎥», «Vista», «☰»; barra della forza; riquadro dell'effetto («Centro», «Fatto») | `biliardo/index.html:17-44`, `biliardo.css:17-24`, `:62-83` | barra in basso +8 (effetto e 🎥 a sinistra, Vista e ☰ a destra); forza a destra a metà altezza, +4 | 40-48 | S13 | **nessun tasto per uscire a schermo**: solo dal menu o col tasto Indietro di Telegram |
| Biliardo, menu | scelta del gioco (circa 30), attesa online, Pausa (10 e le impostazioni), Regole, fine partita | `biliardo/index.html:46-125`, `main.js:676-725` | fogli al centro | 40 | S13 | |
| F1 on paper! | disegno: «−», zoom, «+», giri, «Annulla», «Centra», «Crea pista 3D»; gara: «Griglia», «Vista alta», «Centra», «Parti ora», «🔊», «☰» | `gara/index.html:14-40`, `gara.css:20-33` | barra in basso +8; in alto la barra dei piloti | **36** | S14 | nessun tasto per uscire a schermo; con «Parti ora» la fila può essere più larga del telefono (P17) |
| F1, menu | nuova gara (14), menu (9), tutorial («✕», «Salta il tutorial», «Ho capito»), fine gara (2) | `gara/index.html:42-92` | fogli al centro | 36 | S14 | |
| Golf | «← Giochi», «Punteggi», «Chiudi partita», «−», «+», cursori Mira e Potenza, «Tira» | `golf/index.html:6-36`, `golf/style.css:7`, `:26-27`, `:45-72` | uscita alto a sinistra +8 +7, punteggi alto a destra, zoom a destra +111, tiro in basso +8 | 39, zoom **38** | S15 | già ordinato: uscita in alto a sinistra, comandi in basso |
| Moto Trial | «← Giochi», «♫», «Ⅱ»; sul telefono «↶ ↷ Inclina», «↔ Gira», «▰ Frena», «▲ Gas» | `moto-trial/index.html:12-33`, `moto-trial/style.css:18-41` | barra in alto +10; comandi in basso +12, da un lato all'altro | 40; comandi 44-62 | S16 | già ordinato: uscita in alto a sinistra, comandi in basso |
| Ruggine 89 | «Esci», «Vista», «🔊», tasto d'azione; sul telefono «◀ ▶», «Colpo», «Freno», «Gas» | `ruggine/index.html:36-48`, `ruggine.css:22-34` | fascia in basso; sul telefono un'altra fascia sotto | 40; guida 54 | S17 | l'uscita è in basso |
| Acquedotto! | «← Giochi», «🚰 Apri», «↺ Ricomincia», «🔊», «Livello successivo →» | `arcade/acquedotto.html:8-37` | uscita alto a sinistra +10 (**10 px dal bordo sinistro, M no di lato**); tasti in basso al centro +14 | 43 | S18 | |
| Lunar Lander 3D | «‹ Playground», livelli, «Suono», «Ⅱ», «← → ↓ ↑», «Gioca», «Rigioca» | `lunar-lander-3d/index.html:13-38`, `style.css:5-25` | barra in alto 12 px, frecce in basso 12 px | 42; frecce 51 | S19 | |
| Pong | «← Giochi», 2 manopole, «ON / OFF», «AUDIO», «2 ONLINE», scelta del gioco, «Avvia», «Reset» | `arcade/pong.html:21-48`, `arcade/pong.css:27-50` | nella console disegnata, sotto il monitor | **32-34** | suo, rétro | pagina che scorre; l'uscita è a metà schermo |
| Number Connect | «← Giochi», difficoltà, «Nuova partita», 30 caselle | `arcade/number-connect.html:31-38`, `arcade/arcade.css:13` | nella pagina; uscita **alto a destra** | 40 | S20 | |
| Giulio Simulator | «← Esci», «Audio», «⛶», «Pausa», «‹ Cabina ›», trazione e freno («−», «+»), «Porte Sx», «Porte Dx», «Avanti», «Sabbia», «Emergenza», meteo, «Nuova corsa», «Entra in cabina» | `arcade/giulio-simulator.html:11-70`, `giulio/cab.css:3-5`, `:12` | nella pagina; uscita **alto a destra** | **32-38** | S21 | |
| Binotto Simulator | un'app a sé con le sue pagine | `simulator/`, `public/simulator/` | | | suo | non censito tasto per tasto |
| Lavagna | «← Binottoland», «Gioca a Pictionary», «Salta parola», «Termina gioco», «Invia», gessetti, «Gomma», spessore, «Cancella lavagna», «Elimina lavagna», 2 conferme | `blackboard/index.html:11-67`, `blackboard/board.css:58`, `:85-91` | nella pagina | **31** | S22 | sotto il minimo |
| Cinema | «← Lobby», «Multisala», «Canali», «Chiudi sala», «⛶», «⧉», «Ⅱ» per tutti, «Vai», «■», «Cinema Mode», volume, «Guarda insieme», «Invia al Cinema», «Condividi finestra», 3 divisori, ricerca TV e YouTube | `cinema/index.html:4-73`, `cinema/cinema.css:5` | nella pagina | **35** | S23 | sotto il minimo |

### 1.8 I problemi trovati

Quelli segnati «misurato» vengono dal cruscotto `anteprima/_prova-tasti.html`, che ridisegna i tasti con le stesse
posizioni del codice e controlla da solo accavallamenti e uscite dai margini (margini d'esempio: iPhone con tacca da
59 px, barra Home da 34 px, fascia di Telegram da 56 px). Nessuno è stato guardato su un telefono vero.

| N. | Problema | Dove nel codice | Come lo so |
| --- | --- | --- | --- |
| P1 | Sala poker: «?» (da +64 a +102) e «🍸 Chiedi al barman» (da +96) si accavallano di 6 px, tutti e due a 12 px dal bordo destro. I tasti del bar stanno sopra a tutto (pannello dei comandi, avvisi) e non usano il margine sicuro di destra: sul telefono in orizzontale finiscono sotto la tacca. | `barman-menu.js:7`, `:14`, `:19`; `sedute.js:130`, `:136` | misurato |
| P2 | Telefono in orizzontale: la Colonna parte a 158 px dal fondo e ha circa 150 px prima della barra in alto. Con le macchinette tocca «✕ Lobby classica»; con slot, roulette, blackjack copre barra e saldo e 7 tasti escono dallo schermo. | `stile.js:15` | misurato |
| P3 | Telefono in verticale: alla roulette e al blackjack la Colonna diventa un blocco alto fino a 330 px e largo il 70% dello schermo, in basso a sinistra, sopra il tavolo. | `stile.js:15`, `roulette.js:107-145`, `blackjack.js:252-287` | misurato |
| P4 | Lunapark e Zona non conoscono i margini di Telegram. A schermo intero «✕ Esci» e «Lunapark» (Lunapark) e «☰» (Zona) stanno nella fascia dei tasti di Telegram. È già successo col tasto «Vista». | `lunapark.css:28-50`, `:86-87`; `zona.css:56`; `lunapark-ponte.js`, `zona-ponte.js` | misurato |
| P5 | Zona: tasti a pixel fissi dal bordo, senza margini. In orizzontale con la tacca a destra «RIC.» e «ARMA» stanno sotto la tacca, «SPARA» (l'unico che si sposta) copre «SALTA», «ARMA» tocca «☰». In verticale «PRENDI» copre «SALTA». | `zona.css:49-56` | misurato |
| P6 | Lunapark: 10, 24 e 28 px fissi dai bordi laterali. In orizzontale con la tacca 8 elementi stanno sotto la tacca. In verticale il tasto d'azione, se il testo è lungo, tocca il cerchio e 🛡️. | `lunapark.css:31`, `:90`, `:150`, `:180` | misurato (con un testo d'esempio) |
| P7 | Sala poker, tasti del torneo: sul telefono in orizzontale arrivano alla barra in alto. Sul computer, se ti siedi col cibo in mano, «Mangia» (+60) e «Bevi» (+112) stanno sotto i tasti del poker (da +64). La F fa due cose insieme: «Bevi» del barman e «Mangia / Bevi» della mano. | `poker.js:119-122`; `macchinette.js:728-737`; `barman-menu.js:24-29`; `comandi.js:90-94` | misurato; la F dal codice |
| P8 | Balilla: sul computer la riga di stato (+58) copre il saldo (+50). Sul telefono in orizzontale con la tacca a sinistra «🔄» tocca «Vista». | `balilla.js:245-247`, `:257`, `:270`; `portafoglio.js:17` | misurato |
| P9 | «🐈» sta a 0 px dal margine destro: su Android è la fascia dove il dito fa «indietro». | `comandi.js:378`, `:388` | dal codice |
| P10 | Uscire: 10 nomi («✕ Lobby classica», «← Giochi», «← Lobby», «← Binottoland», «‹ Playground», «← Esci», «Esci», «✕ Esci», «Esci (Esc)», «✕») e 5 posti (alto a sinistra, alto a destra, basso a destra, basso al centro, dentro un menu). Biliardo e F1 non hanno un tasto a schermo. | vedi 1.1-1.7 | dal codice |
| P11 | Tasti più piccoli del minimo per il dito (48 px su Android, 44 su iPhone): 27 la barra della radio, 30 «3D», «← Lobby» e i tasti delle carte dei giochi, 31 la Lavagna, 32 le schede, 32-38 Pong e Giulio, 35 il Cinema, 36 F1 e le finestre, 38 tutti i tasti della Lobby 3D sul telefono, il «?» e lo zoom del Golf. | vedi 1.1-1.7 | dal codice |
| P12 | Circa 25 stili diversi (punto 1.9). Nella Lobby 3D il tasto d'azione è oro sul computer e uguale agli altri sul telefono. | vedi 1.9 | dal codice |
| P13 | Sul computer i tasti dello sgabello non si vedono mai. La lettera della tastiera è scritta in quattro modi: «(E)», «· G», «↑ W», targhetta. | `sgabelli.js:187`; `sgabelli.js:124-127`; `giulio-simulator.html:42` | dal codice |
| P14 | Volumi della Lobby 3D sul computer a 8 px dal bordo destro, senza margine. | `mixer.js:52` | dal codice |
| P15 | La scheda del gioco usa `--safe-bottom`, che nell'app non esiste: in fondo resta solo il margine del telefono. Lo schermo della Radio ha due regole per i margini, una vecchia. | `app.css:3584`; `app.css:3103`, `:3281` | dal codice |
| P16 | Stesse lettere per cose diverse a seconda di dove sei: P («Prendi» alle slot, «Dividi» al blackjack), A («All-in», «Assicurazione», camminare), S («Stai», leva del flipper, abbassa lo sgabello), Spazio (salta, leva, lancia, carta, molleggia, pallina). Non è un guasto, ma non c'è una tabella unica. | `comandi.js:62-177`, `help.js` | dal codice |
| P17 | F1, sala d'attesa online sul telefono in verticale: con «Parti ora» la fila in basso è più larga dello schermo e «☰» esce. | `gara/index.html:38`, `gara.css:20-23` | misurato; da guardare dal vivo |
| P18 | L'avviso («Riconnessione…», +104 o +118) e il riquadro della Lega (+86) usano lo stesso posto. | `avvisi.js:8-10`; `portafoglio.js:125` | misurato |

### 1.9 Gli stili di oggi

| Sigla | Dove | Com'è | Nasce in |
| --- | --- | --- | --- |
| S1 | Lobby 3D, computer | scuro `rgba(18,14,28,.72)`, bordo bianco al 22%, raggio 12, 15 px, sfocatura dietro | `lobby3d/stile.js:9` |
| S2 | Lobby 3D, telefono | giallo `rgba(255,200,40,.5)`, bordo giallo, pillola, almeno 38 × 38, 13 px grassetto, testo marrone; premuto: giallo pieno | `stile.js:12-14` |
| S3 | tasto d'azione, computer | oro sfumato `#ffcf4a` → `#f29d1c`, 17 px grassetto, ombra dorata | `stile.js:18` |
| S4 | mosse sul telefono | tondo 58, giallo al 50%, simbolo da 26 px | `comandi.js:395`, `lunapark.css:144-158` |
| S5 | «✕» di flipper e balilla | tondo 46, scuro al 60% | `sala-giochi.js:172`, `balilla.js:237` |
| S6 | «🔄», «⚙» del balilla | tondo 46, giallo al 50% | `balilla.js:253` |
| S7 | Lega | crema pieno `#efcf98` e trasparente col bordo crema, raggio 10, alto 40 | `portafoglio.js:127` |
| S8 | sala poker | nero `#151216`, bordo oro `#8a6d32`, pillola, 14 px; principali oro pieno `#d9b45a` | `barman-menu.js:7`, `poker.js:135-139` |
| S9 | Lobby classica, pieno | colore del tema (`--accent`), raggio 9, alto 44, largo tutta la riga | `app.css:149-164` |
| S10 | Lobby classica, `.alt` | fondo del campo, bordo sottile | `app.css:169-173` |
| S11 | Lunapark | giallo pieno `#ffd25f`, rosa `#ff5fa2`, viola scuro, rosso `#e8505b`; raggio 10-12 | `lunapark.css:28-109` |
| S12 | Zona | tondi scuri trasparenti col bordo bianco da 2 px, 12 px maiuscolo; menu giallo `#e8b81e` | `zona.css:39-56` |
| S13 | Biliardo | bianco al 12%, raggio 12, alto 40; principali oro sfumato | `biliardo.css:17-24` |
| S14 | F1 | bianco al 14% senza bordo, raggio 10, alto 36; principali verdi, accesi blu | `gara.css:28-32` |
| S15 | Golf | blu scuro `#253e50`, raggio 11, alto 39 | `golf/style.css:7` |
| S16 | Moto Trial | grigio blu `#232d38`, raggio 11-14 | `moto-trial/style.css:19-41` |
| S17 | Ruggine 89 | grigio verde `#343a34`, raggio 4; principali arancio `#ffb443` | `ruggine.css:26-27` |
| S18 | Acquedotto! | bianco pieno, raggio 14; pillole scure | `acquedotto.html:12-16` |
| S19 | Lunar Lander | blu notte `#101923`, raggio 8; principale azzurro ghiaccio | `lunar-lander-3d/style.css:14-25` |
| S20 | Pong, Number Connect | verde scuro `#1b3027`, raggio 8, alto 40 (Pong ha anche la sua console rétro) | `arcade/arcade.css:13` |
| S21 | Giulio Simulator | verde petrolio `#233432`, raggio 8 | `giulio/cab.css:5` |
| S22 | Lavagna | marrone `#32241c`, raggio 6, alto 31 | `blackboard/board.css:85-91` |
| S23 | Cinema | viola scuro `#252333`, raggio 8, alto 35 | `cinema/cinema.css:5` |
| altri | bacheca, menu del bar e tablet, taratura del balilla | viola pieno; nero e oro con raggi 8-14; verde petrolio | `bacheca.js:212`, `barman-menu.js:59-108`, `balilla.js:295` |

## 2. Le regole da rispettare

Fonti lette l'8 dicembre 2026. Dove una pagina non dice un numero, è scritto.

### 2.1 Telegram Mini Apps

Fonte: [Telegram Mini Apps](https://core.telegram.org/bots/webapps) (Bot API 10.1).

- **Due margini diversi** (dalla Bot API 8.0). `safeAreaInset` è il margine del telefono: tacca, barra di stato, barra
  di navigazione. `contentSafeAreaInset` è il margine in più per non finire sotto i tasti di Telegram. Ognuno ha
  quattro numeri (alto, basso, sinistra, destra) in pixel. Si leggono anche dal CSS (`--tg-safe-area-inset-*`,
  `--tg-content-safe-area-inset-*`) e cambiano: Telegram avvisa con `safeAreaChanged` e `contentSafeAreaChanged`.
- **Le linee guida** (sezione «Design Guidelines») chiedono di rispettare tutti e due i margini per non finire sotto i
  comandi, soprattutto a schermo intero; di pensare prima al telefono; di dare un nome a ogni comando per chi usa la
  lettura vocale.
- **Schermo intero** (`requestFullscreen`, `isFullscreen`, `fullscreenChanged`, dalla 8.0): l'intestazione di Telegram
  diventa trasparente e i suoi tasti restano sopra la pagina. **La pagina non dice quanto sono alti**: bisogna leggere
  `contentSafeAreaInset`. Noi, se Telegram non lo dice, teniamo 56 px (`public/safe-area.js:2`).
- **Non a schermo intero**: l'intestazione di Telegram sta fuori dalla pagina, quindi in alto non serve margine.
- **Tasto Indietro** (`BackButton`): Telegram lo disegna nella sua intestazione. Noi lo accendiamo nei giochi e nel
  Cinema (`gioco-link.js:37`, `cinema-lobby.js:198`).
- **Tasti in fondo** (`BottomButton`, già `MainButton`, e `SecondaryButton`): Telegram li disegna sotto la pagina. La
  pagina non dice quanto sono alti. **Noi non li usiamo** (nessuna riga del codice li chiama).
- **Voce «Impostazioni»** (`SettingsButton`): una voce nel menu di Telegram. Non la usiamo.
- **Altezza**: `viewportHeight` non va usata per attaccare elementi al fondo; per quello c'è `viewportStableHeight`
  (lo fa già `safe-area.js:7-12`).
- **Strisciate**: `disableVerticalSwipes` (dalla 7.7) toglie la strisciata che chiude l'app; resta quella
  sull'intestazione. La usiamo nei giochi (`gioco-link.js:33`).
- **Barra in basso di Telegram**: `setBottomBarColor` (dalla 7.10) ne cambia solo il colore, anche della barra di
  navigazione di Android. Non ci si può disegnare sopra.
- La pagina non elenca i nomi delle piattaforme (`platform`).

### 2.2 Android

- **Misura del dito**: almeno 48 × 48 dp, con almeno 8 dp tra un tasto e l'altro; 48 dp sono circa 9 mm
  ([Guida all'accessibilità di Android](https://support.google.com/accessibility/android/answer/7101858)). La pagina
  non dice quanti pixel della pagina fa un dp; nelle pagine web dei telefoni di solito è uno a uno, quindi 48 px. Le
  pagine di Material Design 3 non si sono potute leggere.
- **Barre di sistema e gesti**: da Android 15 le app arrivano fino ai bordi; le barre di sistema stanno sopra l'app.
  Con i gesti c'è una fascia in basso per «casa» e una a sinistra e una a destra per «indietro», dove il gesto del
  sistema vince sull'app ([Edge-to-edge](https://developer.android.com/develop/ui/views/layout/edge-to-edge)).
- **Ritagli dello schermo** (foro della fotocamera): niente comandi che chiedono un tocco preciso dentro il ritaglio, e
  il ritaglio non deve coprire testi o comandi
  ([Display cutout](https://developer.android.com/develop/ui/views/layout/display-cutout)).

### 2.3 iPhone

- **Zona sicura**: è la parte dello schermo non coperta da tacca, Dynamic Island, barre; Apple chiede di rispettarla
  ([Layout](https://developer.apple.com/design/human-interface-guidelines/layout)).
- **Misura del dito**: 44 × 44 pt di base, mai sotto 28 × 28 pt; lo spazio tra i comandi conta quanto la misura
  ([Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)).
- **Nelle pagine web**: i margini si leggono con `env(safe-area-inset-*)` e servono solo se la pagina dichiara
  `viewport-fit=cover` ([WebKit](https://webkit.org/blog/7929/designing-websites-for-iphone-x/),
  [MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/env)). Tutte le nostre pagine lo dichiarano. Le pagine lette
  non dicono i numeri; quelli che si vedono di solito (tacca 47-59 px, barra Home 34 px in verticale e 21 in
  orizzontale) sono usati nel cruscotto solo come esempio.

### 2.4 Computer e accessibilità

- **Misura col mouse**: Apple indica 28 × 28 pt di base su Mac (stessa pagina Accessibility). Le
  [WCAG 2.2](https://www.w3.org/TR/WCAG22/) chiedono almeno 24 × 24 px (criterio 2.5.8, livello AA) e consigliano
  44 × 44 px (2.5.5, livello AAA).
- **Telegram Desktop e browser**: nessuna tacca; i margini sono quelli che dice Telegram (di solito zero). Tutto deve
  funzionare con mouse e tastiera: ogni tasto a schermo ha la sua lettera, e la lettera è scritta sul tasto.

### 2.5 Cosa vuol dire per noi

1. **Dove non si mette niente**: fuori da margine del telefono più margine di Telegram, su tutti e quattro i lati. In
   pratica: mai più `left:10px` o `right:24px` fissi; sempre `calc(var(--ui-safe-…) + N)`.
2. **Tutti i giochi devono ricevere i margini**, anche Lunapark e Zona: `env()` da solo non sa niente di Telegram.
3. **Ai lati** almeno 16 px oltre il margine per i tasti e 24 px per i cerchi: lì Android fa «indietro».
4. **In basso** almeno 12 px oltre il margine: lì ci sono la barra Home e il gesto «casa».
5. **Misura**: 48 × 48 px sul telefono, 40 × 40 sul computer; mai sotto 44 sul telefono.
6. **Distanza**: 8 px tra un tasto e l'altro.
7. **Niente tasti nostri al posto di quelli di Telegram**: in alto a schermo intero la prima fascia è sua.
8. **Il centro è il centro della zona sicura**, non dello schermo (con la tacca da un lato sono diversi).

## 3. La dashboard: tre proposte

Indicazione del proprietario (8 dicembre 2026): non domande ma proposte, una dashboard standard per tutta Binottoland
**dove il personaggio rimane tale**; la Zona Operativa è esclusa perché ha la sua.

**Dove vale la dashboard**: Lobby 3D in tutte le sale (camminando, seduti, macchinette, slot, roulette, blackjack,
flipper, balilla, air hockey, ping pong, bacheca), sala poker, Lunapark.

**Dove non vale**:

- Zona Operativa: tiene la sua interfaccia. Restano da sistemare solo i margini (P4 e P5), che sono un guasto.
- Giochi a tutto schermo (Biliardo, F1, Golf, Moto Trial, arcade) e pagine che scorrono (Lobby classica, Radio,
  Lavagna, Cinema): non hanno il personaggio e tengono la loro. Per loro restano utili, se si vuole, solo due cose
  piccole: le misure sotto il minimo (P11) e un nome solo per uscire (P10).

### 3.1 Cosa hanno in comune le tre

1. **Il personaggio resta libero.** Al centro dello schermo c'è un riquadro dove, mentre cammini, non sta nessun tasto
   fisso: largo il 40% dello schermo, dal 34% al 62% dell'altezza. È una stima di dove si vede il personaggio: va
   controllata dal vivo.
2. **Un solo tasto per uscire**, sempre nello stesso posto, che cambia nome: «← Esci» camminando, «← Alzati» seduto,
   «← Lascia» al flipper e al balilla, «← Scendi» sulle giostre. Il tasto Indietro di Telegram fa la stessa cosa.
3. **Dove sei e saldo in una scritta sola**, in alto al centro (mentre giochi ci va il punteggio). Gli avvisi compaiono
   nello stesso posto, al posto della scritta, per pochi secondi: così non coprono mai un tasto. Le domande con i
   tasti (la Lega) sono una finestra al centro dello schermo.
4. **La parte bassa è uguale**: dall'alto, stato del gioco (una riga), scelte (fiches, puntate), mosse («Lancia»,
   «Stai», «Chiama»), e in fondo il tasto d'azione oro. Sul telefono sotto ci sono i cerchi con le mosse ad arco, tutte
   ad almeno 11 px dal margine.
5. **Quello che hai in mano sta accanto all'azione**: un tasto solo «Mangia · …» o «Bevi · …» con la F, una cosa alla
   volta (come fa già oggi la F), anche per il bicchiere del barman.
6. **Uno stile solo** (punto 3.5) e **i margini** del punto 2.5.
7. **«Compra fiches» è un tasto solo** che apre le cinque scelte; i volumi stanno dietro «🔊».

Cambia solo dove stanno quattro cose: uscita, aiuto, vista e volumi, tasti della stanza («Chiedi al barman», «Cambia
coppia», taratura).

### 3.2 Le tre dashboard

**1 · Cornice** (consigliata). I tasti stanno sui bordi, il centro è del personaggio.

```
┌───────────────────────────────────────────────┐
│ [← Esci]     [ Sala giochi · saldo ]    [ ? ] │
│ [🍸 Chiedi al barman]                   [ 👁 ] │
│                                         [ 🔊 ] │
│                 personaggio                   │
│                                               │
│               stato del gioco                 │
│        [scelte]   [mosse]                     │
│        [ AZIONE  E ] [ Bevi  F ]              │
│  (cerchio)                        (arco)      │
└───────────────────────────────────────────────┘
```

- In alto: uscita a sinistra, dove sei al centro, aiuto a destra.
- Sotto l'aiuto, a destra: vista e volumi, tondi. Sul telefono in orizzontale non c'è altezza: vanno in riga accanto
  all'aiuto.
- Sotto l'uscita, a sinistra: i tasti della stanza, al massimo due.
- A favore: ogni tasto si vede e ha il suo nome; un tocco per tutto; il basso resta libero per giocare.
- Contro: in alto ci sono quattro tasti; sul telefono in verticale il pollice deve salire per uscire e per la vista.

**2 · Plancia**. Tutti i tasti in una fascia in basso, come il cruscotto di un'auto.

```
┌───────────────────────────────────────────────┐
│              [ Sala giochi · saldo ]          │
│                                               │
│                 personaggio                   │
│                                               │
│               stato del gioco                 │
│        [scelte]   [mosse]                     │
│        [ AZIONE  E ] [ Bevi  F ]              │
│ [←] [🍸]                       [ 👁 ][ 🔊 ][ ? ] │
│  (cerchio)                        (arco)      │
└───────────────────────────────────────────────┘
```

- In basso a sinistra: uscita e tasti della stanza (tondi, col solo simbolo sul telefono). In basso a destra: vista,
  volumi, aiuto. Al centro, sopra, azione e gioco. In alto resta solo la scritta.
- A favore: tutto vicino ai pollici; in alto niente da toccare, quindi nessun rischio con i tasti di Telegram.
- Contro, misurato: sul telefono in verticale la fascia sta sopra i cerchi e il tasto d'azione finisce sulle gambe del
  personaggio; al flipper e al balilla la fascia si scontra con le zone dove si gioca; al blackjack e al poker in
  orizzontale la pila dei tasti arriva alla scritta in alto; i tasti della stanza perdono le parole.

**3 · Essenziale**. A schermo il meno possibile: il resto dietro un tasto solo.

```
┌───────────────────────────────────────────────┐
│ [← Esci]     [ Sala giochi · saldo ]    [ ☰ ] │
│                                      ┌───────┐│
│                 personaggio          │ Vista ││
│                                      │ Volumi││
│               stato del gioco        │Comandi││
│        [scelte]   [mosse]            │Barman ││
│        [ AZIONE  E ] [ Bevi  F ]     └───────┘│
│  (cerchio)                        (arco)      │
└───────────────────────────────────────────────┘
```

- In alto: uscita a sinistra, dove sei al centro, «☰» a destra. «☰» apre un foglietto con vista, volumi, comandi e i
  tasti della stanza («Chiedi al barman», «Cambia coppia», taratura).
- A favore: lo schermo più pulito; uguale su telefono in verticale, in orizzontale e computer; se domani arriva un
  tasto nuovo va nel foglietto e la dashboard non cambia.
- Contro: due tocchi per cambiare vista o chiamare il barman; i tasti della stanza non si vedono finché non apri
  (sul computer resta la tastiera: V, H).

### 3.3 Confronto

Misurato nel cruscotto: 24 momenti (camminando, seduto, alla slot, alla roulette, al poker quando tocca a te…) per 3
schermi, iPhone e Android, a schermo intero e no: 288 prove per dashboard. Una prova è buona se nessun tasto si
accavalla, nessuno esce dai margini e, quando cammini, nessuno copre il personaggio.

| | 1 · Cornice | 2 · Plancia | 3 · Essenziale |
| --- | --- | --- | --- |
| Prove buone | 288 su 288 | 240 su 288 | 288 su 288 |
| Tasti fissi sempre in vista camminando | 3 (uscita, aiuto, vista) | 3 | 2 (uscita, ☰) |
| Tocchi per cambiare vista | 1 | 1 | 2 |
| Tocchi per chiamare il barman | 1 | 1 | 2 |
| Tasti in alto, vicino a quelli di Telegram | 2-4 | nessuno | 2 |
| Uguale sui tre schermi | quasi: in orizzontale vista e volumi vanno in riga | no: in orizzontale la fascia si spezza in tre | sì |
| I tasti della stanza hanno il nome scritto | sì | no, solo il simbolo sul telefono | sì, nel foglietto |
| Flipper e balilla | a posto | la fascia copre le zone di gioco | a posto |

**Consiglio la Cornice.** È l'unica dove tutto si vede, ha il nome scritto e sta a un tocco, e non ha difetti
misurati. Seconda scelta l'Essenziale, se conta di più avere lo schermo pulito. La Plancia è la più «cruscotto», ma
nei casi misurati dà fastidio proprio dove si gioca.

### 3.4 Dove va ogni tasto

| Oggi | 1 · Cornice | 2 · Plancia | 3 · Essenziale |
| --- | --- | --- | --- |
| «✕ Lobby classica», «Alzati», «Esci (Esc)», «✕» di flipper e balilla, «✕ Esci» e «⏏ Scendi» del Lunapark | alto a sinistra | basso a sinistra | alto a sinistra |
| nome della stanza, saldo, «Lunapark», stato del balilla | alto al centro, una scritta | uguale | uguale |
| «?» | alto a destra | basso a destra, ultimo | nel foglietto «☰» (voce «Comandi») |
| «Vista dagli occhi», «👁 Vista» | tondo «👁» a destra, sotto l'aiuto | basso a destra | nel foglietto |
| volumi di Cinema, Radio, Flipper; «📻» | tondo «🔊» a destra, apre i cursori | basso a destra | nel foglietto |
| «⚙» del balilla | tondo a destra | basso a destra | nel foglietto |
| «🍸 Chiedi al barman», «🔄» del balilla | pillole a sinistra, sotto l'uscita | tondi in basso a sinistra | nel foglietto |
| «🍸 Bevi», «Mangia · …», «Bevi · …» | accanto all'azione, un tasto solo | uguale | uguale |
| avvisi, «Riconnessione…» | al posto della scritta in alto, per pochi secondi; la Lega diventa una finestra al centro | uguale | uguale |
| righe di stato di roulette, blackjack, air hockey, ping pong, poker | basso al centro, sopra le scelte | uguale | uguale |
| fiches, puntate, «−», cursore, «+», «½ piatto», «Piatto» | basso al centro, riga delle scelte | uguale | uguale |
| «Togli», «Lancia», «Carta», «Stai», «Raddoppia», «Dividi», «Resa», «Assicurazione», «Lascia», «Chiama», «Rilancia», «All-in», «Prendi», «↑ ↓ 〰», «⚫ Attacco» | basso al centro, riga delle mosse | uguale | uguale |
| «Compra fiches:» e i suoi 5 tasti | un tasto «Compra fiches» tra le mosse | uguale | uguale |
| tasto d'azione, «Tira la leva», «Di nuovo», «Entra nel cinema», «Prendi (G)», secondo tasto del Lunapark | basso al centro, in fondo | uguale | uguale |
| cerchi, 🐈 ⤒ 👊 🛡️ ⬇️ | angoli in basso, mosse ad arco | uguale | uguale |
| riquadri del balilla, zone del flipper | dove sono, dentro i margini | uguale (ma la fascia li tocca) | dove sono |

### 3.5 Uno stile per tutti

| Cosa | Proposta |
| --- | --- |
| Misura | alto 48 px sul telefono, 40 sul computer; i tondi larghi quanto sono alti; le mosse ad arco 56 |
| Distanza | 8 px tra i tasti; 8 px dal margine per barra e colonne, 12 px in basso, 24 px per i cerchi |
| Forma | pillola per i tasti con le parole, tondo per quelli con un simbolo solo |
| Normale | fondo scuro `rgba(18,14,28,.84)`, bordo bianco al 30% da 1 px, testo bianco |
| Azione principale | oro sfumato `#ffd257` → `#f2a41c`, testo marrone `#2a1600`; **una sola per schermata** |
| Scelto (fiche, puntata) | bordo oro da 2 px e fondo oro al 24% |
| Premuto | più chiaro e appena più piccolo (96%) |
| Disattivato | opacità 40% |
| Pericolo | rosso scuro `rgba(150,28,40,.94)` |
| Scritte (dove sei, saldo, stato) | senza bordo e senza ombra, così non sembrano tasti |
| Carattere | quello di sistema, 15 px semi-grassetto (600); simboli 20 px |
| Ombra | `0 2px 8px` nera al 35%; niente sfocatura dietro (sul telefono costa) |
| Lettera della tastiera | una targhetta dentro il tasto, solo sul computer: `Lascia [X]`; sul computer il tondo con la lettera diventa una pillola corta: `👁 [V]` |
| Nome per la lettura vocale | ogni tasto con solo un simbolo ha il suo nome (`aria-label`) |

Misure, distanze, forma dei tasti, lettera della tastiera e nomi per la lettura vocale valgono sempre. I colori della
tabella sono quelli del primo stile, «Scuro e oro»: l'aspetto si sceglie tra i sette qui sotto.

**Sette stili tra cui scegliere** (richiesta del proprietario). Nel cruscotto si cambiano con un tocco, insieme allo
sfondo di prova; posti e misure restano uguali. Tutti e sette passano le 288 prove di disposizione con Cornice ed
Essenziale. La colonna «Si legge» è il contrasto tra testo e fondo del tasto, il più basso dei tre sfondi di prova
(sala scura, parete chiara dell'atrio, sala giochi): il minimo delle
[WCAG 2.2](https://www.w3.org/TR/WCAG22/#contrast-minimum) (criterio 1.4.3) è 4,5; il fondo trasparente è contato
mescolato con un colore medio della scena, quindi è una stima.

| Stile | Com'è | Tasti normali | Azione | Si legge (tasti · azione) | Note |
| --- | --- | --- | --- | --- | --- |
| **Scuro e oro** | quello proposto finora | scuri `rgba(18,14,28,.84)`, bordo bianco al 30%, pillola | oro sfumato `#ffd257` → `#f2a41c` | 13,2 · 10,0 | si legge dappertutto, l'azione risalta |
| **Giallo** | come oggi sul telefono nella Lobby 3D | giallo trasparente `rgba(255,200,40,.5)`, testo marrone | giallo pieno col bordo scuro | 3,7 · 11,2 | sotto il minimo in sala giochi (3,7) e al limite in una sala scura (4,9); l'azione è dello stesso colore degli altri |
| **Nero e oro** | come oggi in sala poker | neri `rgba(21,18,22,.93)`, filo d'oro `#8a6d32`, testo avorio | oro pieno `#d9b45a` | 12,7 · 9,6 | elegante; in sala giochi stona un po' coi neon |
| **Circolo** | noce e ottone, come i mobili della Lobby anni '60 | noce `rgba(58,36,24,.93)`, bordo ottone `#b8925a`, targhette con gli angoli a 12 px, carattere con le grazie | ottone sfumato `#e9cc86` → `#b8925a` | 10,1 · 7,7 | il più legato allo stile della Lobby; il carattere con le grazie è più largo, per questo è a 14 px |
| **Vetro** | bianco trasparente con la scena sfocata dietro | `rgba(255,255,255,.16)`, bordo bianco, testo bianco | bianco pieno | 1,3 · 16,8 | su una parete chiara non si legge (1,3); la sfocatura costa sul telefono |
| **Neon** | come la sala giochi | blu notte `rgba(10,8,26,.84)`, bordo azzurro acceso `#3ee7ff`, angoli a 10 px | magenta `#e0218a` → `#b0106a` | 13,1 · 5,4 | molto vistoso; fuori dalla sala giochi stona |
| **Chiaro** | tasti chiari pieni | `#f4f1ea`, testo scuro, angoli a 14 px | arancio `#ffb443` | 15,2 · 9,6 | il più leggibile, ma copre di più la scena |

In tutti: scritte (dove sei, saldo, stato) senza bordo, pericolo rosso scuro, mosse sul telefono sempre tonde.

**Consiglio «Scuro e oro» oppure «Circolo»**: tutti e due si leggono su ogni sfondo e tengono un colore acceso solo
per l'azione. «Circolo» è quello che sta meglio con noce e ottone della Lobby. «Giallo» e «Vetro» hanno un difetto
misurato di leggibilità.

### 3.6 Quando i tasti sono troppi

1. **Ogni posto ha un tetto**: 1 uscita, 3 tondi in alto a destra, 2 tasti della stanza, 1 riga di scelte, 2 righe di
   mosse, 2 tasti in fondo (azione e quello che hai in mano). Il resto va dietro un tasto col suo nome («Compra
   fiches», «🔊», «☰»), che apre un foglietto; se ne apre uno alla volta e si chiude toccando fuori.
2. **Si vede solo quello che serve adesso**: al blackjack i tasti della fase (come fa già oggi), al poker o
   l'iscrizione o le mosse.
3. **Seduto a un gioco spariscono cerchi, arco e tasto d'azione**; restano uscita, scritta, aiuto e i tasti del gioco.
4. **La barra non sparisce mai**, nemmeno al flipper e al balilla sul telefono: l'uscita è sempre lì.
5. **Niente più `z-index` enormi**: i tasti stanno tutti nello stesso livello della scena; sopra ci sono solo finestre
   e avvisi.
6. **Se due cose vogliono lo stesso posto vince l'attività**: al tavolo da poker quello che hai in mano sta accanto ai
   tasti del gioco, non sopra.

## 4. La pagina di esempio

`anteprima/_prova-tasti.html`: si apre con `node scripts/anteprima.mjs` come `/_prova-tasti.html` (nelle sessioni di
Claude: «Anteprima Binottoland», porta 8788). Non carica niente dell'app: è un disegno, con le posizioni copiate dal
codice.

- **Oggi · 1 Cornice · 2 Plancia · 3 Essenziale**: lo stesso tasto dove sta adesso e dove andrebbe con ognuna delle
  tre dashboard. Nell'Essenziale il tasto «☰» del disegno si tocca e apre il foglietto.
- **Stile dei tasti**: sette stili (punto 3.5) e tre sfondi di prova, sala scura, parete chiara, sala giochi. In alto
  la pagina dice quanto si legge il testo con quello stile su quello sfondo.
- **Telefono verticale, telefono orizzontale, computer**; iPhone o Android (margini d'esempio).
- **Telegram a schermo intero o no**: a schermo intero compare la fascia arancione dei tasti di Telegram.
- **Che momento**: si sceglie un momento alla volta, così sullo schermo c'è solo quello che si vede davvero insieme.
  - «Tutti gli spazi · camminando» e «Tutti gli spazi · seduto a un gioco»: la dashboard intera con ogni spazio pieno.
    Ogni riquadro dice quanti tasti di oggi finiscono lì, e la tabella sotto li elenca spazio per spazio (per esempio:
    l'uscita è un tasto solo e raccoglie gli 11 tasti di oggi per uscire, alzarsi, lasciare, scendere).
  - 22 momenti veri: camminando, in sala poker, col cibo in mano, vicino alla radio, allo sgabello, seduto, alla slot,
    alla roulette, al blackjack (quando si punta e quando tocca a te), al flipper, al balilla, al poker, al Lunapark…
  - In fondo la Zona e i giochi a tutto schermo: tengono la loro interfaccia e si vedono solo come sono oggi.
- **Uno spazio, un tasto**: in ogni momento c'è un solo tasto per uscire, che prende il nome giusto («← Alzati» da
  seduto, «← Scendi» sulla giostra), e una sola scritta in alto.
- **Margini e zone**: rosso il margine del telefono, arancione Telegram, azzurro le zone della dashboard, verde il
  posto del personaggio.
- **Conti in alto**: quanti tasti si vedono, quanti si accavallano (bordo rosso), quanti escono dai margini (bordo
  arancione tratteggiato), quanti coprono il personaggio (bordo viola). Li misura la pagina sul disegno.
- **Sotto**: la tabella degli spazi (nelle due viste intere) o l'elenco dei tasti di quel momento, poi lo stile
  proposto e un tasto per ogni stile di oggi.

Da provare per vedere i guasti di oggi: «Oggi», telefono orizzontale, «Alla roulette» (P2); «Oggi», «Camminando in
sala poker» (P1); «Oggi», schermo intero, «Lunapark, camminando» o «Zona Operativa» (P4, P5). Per vedere i limiti
della Plancia: «2 Plancia», telefono verticale, «Al flipper» o «Al calcio balilla».

Limiti: i margini sono d'esempio, non quelli di un telefono vero; i testi dei tasti sono esempi; il riquadro del
personaggio è una stima.

## 5. La scelta e i lavori

**Scelto dal proprietario l'8 dicembre 2026: dashboard 2 · Plancia, stile «Scuro e oro».** (Il consiglio era la
Cornice; la scelta è la Plancia e da qui si lavora su quella.)

### 5.1 Cosa va sistemato nella Plancia mentre la si costruisce

Sono i 48 casi su 288 dove il cruscotto segna un problema. Vanno risolti nel codice e guardati dal vivo; dove serve
una scelta, la si propone al proprietario con le opzioni.

| Dove | Cosa succede | Come si può sistemare |
| --- | --- | --- |
| Telefono in verticale, camminando (anche al Lunapark) | la fascia sta sopra i cerchi e il tasto d'azione, una riga più su, finisce nel riquadro del personaggio | prima guardare dal vivo dove si vede davvero il personaggio (il riquadro è una stima). Se lo copre: azione dentro la fascia, tra uscita e tondi, col testo corto su due righe; oppure i tre tondi di destra in colonna sopra l'arco per fare posto |
| Telefono, flipper e calcio balilla | la fascia in basso tocca le zone dove si gioca (leva, riquadro del balilla) | in questi due giochi la fascia sale appena sopra le zone di gioco, oppure restano solo «←» e «?» ai lati. Scelta del proprietario |
| Telefono in orizzontale, blackjack e poker quando tocca a te | la pila (stato, scelte, mosse) arriva alla scritta in alto | in orizzontale la riga di stato si unisce alla scritta in alto, così la pila è più bassa |
| Telefono | i tasti della stanza sono tondi col solo simbolo («🍸») | nome per la lettura vocale e riga nel «?»; sul computer hanno le parole |

**Scelte del proprietario sul punto 5.1 (8 dicembre 2026, sera):**

- **Uscita:** «✕ Esci» sempre, con lo stesso nome dappertutto (anche seduti, al flipper, al balilla, sulle giostre).
  Vale al posto dei nomi che cambiano del punto 5.2.
- **Flipper e balilla sul telefono:** restano solo «✕» e «?» in basso ai lati, fuori dalle zone di gioco; il resto
  dietro il «?».
- **Telefono in verticale, camminando:** se dal vivo il tasto d'azione copre il personaggio, va dentro la fascia, tra
  uscita e tondi di destra, col testo su due righe se serve.
- Commit alla fine di ogni tappa: da chiedere al proprietario (non ha scelto).

### 5.1bis Fatto

- **Tappa 1, i guasti (9 dicembre 2026, su staging in locale, da provare sul telefono vero):**
  - P4 e P6, Lunapark: l'app manda i margini del telefono e di Telegram (`lunapark-ponte.js`, messaggio
    `lunapark-insets`, anche quando cambiano); `lunapark.css` li usa per tutti i tasti (`--lp-*`) e centra nella zona
    sicura. «✕ Esci» e «Lunapark» stanno sotto la fascia dei tasti di Telegram.
  - P4 e P5, Zona: stessa cosa (`zona-ponte.js`, messaggio `zona-insets`, ricevuto in `zona/main.js`; `zona.css` con
    `--z-*`). Tutti i tasti tondi si spostano col margine; in verticale «PRENDI» sta sopra i tondi; in orizzontale
    «ARMA» va a sinistra di «GIÙ», «RIC.» sopra «GIÙ» e «PRENDI» più in alto. Misurato nell'anteprima con margini
    d'esempio (iPhone e Android, verticale e orizzontale, a schermo intero e no): nessun tasto accavallato o fuori.
  - P1, sala poker: «🍸 Chiedi al barman» e «🍸 Bevi» dentro il margine di destra, sotto il «?» (da +110 e +158),
    `z-index` 61 invece di quello enorme (sotto i riquadri dei giochi), nascosti mentre è aperto il pannello dei
    comandi (`barman-menu.js`).
- **Tappa 2, la Plancia camminando (9 dicembre 2026, in locale):** `public/lobby3d/plancia.js` (nuovo) mette i tasti
  nei loro spazi; stile «Scuro e oro» e posti tutti in `stile.js` (alti 48 sul telefono, 40 sul computer, oro solo
  l'azione, targhetta della lettera sul computer con `targhette()`). In basso a sinistra «✕ Esci»; in basso a destra
  «👁», «🔊» (c'è solo vicino a chi suona, apre il foglietto dei volumi) e «?» (il pannello dei comandi è un foglietto
  sotto la scritta; un foglietto alla volta, si chiude toccando fuori); in alto una scritta sola, dove sei e saldo, e
  gli avvisi al suo posto. Arco delle mosse da 56 px a 110 px dal centro del cerchio, 35° tra un tasto e l'altro, la
  gatta in mezzo all'arco (P9). L'HTML della barra è passato da `lobby3d.js` a `stile.js` per stare sotto il tetto.
  - **Misurato dal vivo (prova della Lobby, telefono 375×812):** il personaggio arriva a circa il 74% dell'altezza,
    non al 62% della stima. Quindi sul telefono in verticale, mentre cammini, la fascia non sta in mezzo: azione (su
    due righe, al massimo il 32% della larghezza) e «✕ Esci» in colonna sopra il cerchio di sinistra, «👁 🔊 ?» in
    colonna sopra l'arco. Il tondo al centro dell'arco sfiora i piedi di circa 15 px. In orizzontale l'azione sta in
    basso tra i due cerchi, «✕ Esci» sopra il cerchio di sinistra, i tondi sopra l'arco; sul computer tutto nella
    fascia in basso. Nessun tasto accavallato né fuori dai margini (iPhone e Android, a schermo intero e no).
  - Telefoni stretti (fino a 380 px, molti Android sono larghi 360): l'arco toccava il cerchio di sinistra; lì i
    tasti sono da 54 px a 100 px dal centro, 33° tra uno e l'altro (Lobby e Lunapark).
- **Tappa 3, sedute e giochi (9 dicembre 2026, in locale):** ogni tasto dei giochi dice il suo spazio con
  `data-zona` e `plancia.js` lo mette lì, anche quelli che arrivano dopo: «uscita» (il tasto vero resta nascosto e
  lo fa il «✕ Esci» unico: «Alzati», «Esci» delle macchinette, la X del flipper e del balilla), «mano» (accanto
  all'azione: «Mangia», «Bevi», «🍸 Bevi», «Prendi» lo sgabello), «stanza» (in basso a sinistra: «🍸 Chiedi al
  barman», tondo sul telefono), «aiuto» (dentro il foglietto del «?»). Sul computer i tasti dei giochi non stanno più
  a pixel fissi: stessa colonna del telefono, dall'alto stato, scelte, mosse, azione. Macchinette e slot (puntata
  scelta col bordo oro), roulette e blackjack («Compra fiches» un tasto solo che apre le cinque scelte; al blackjack
  fiches e «Compra fiches» solo mentre si punta), sala poker (riga, puntata e mosse nella colonna, non più sopra a
  tutto), air hockey («Di nuovo» oro), ping pong, sgabelli (anche sul computer, P13). Davanti a una macchinetta
  spariscono cerchi e arco, come seduti. Telefono in orizzontale: la riga dello stato del gioco va al posto della
  scritta in alto (blackjack e poker quando tocca a te). Flipper e balilla sul telefono: solo «✕» e «?» in basso ai
  lati; «🔄 Cambia coppia» e «⚙ Taratura» dentro il foglietto del «?»; i riquadri laterali del balilla (Vista, Zoom)
  si sono stretti per lasciare posto ai due tasti; le tre scritte del flipper sono più strette.
- **Tappa 4, Lunapark (9 dicembre 2026, in locale):** stessi pezzi in `lunapark/index.html`, `lunapark.css` e
  `main.js`: scritta in alto (Lunapark e gettoni, gli avvisi al suo posto), «✕ Esci» in basso a sinistra (sulle
  giostre e al pugno fa «Scendi»), «👁» e «🔊» (il volume della radio in un foglietto) in basso a destra, azione oro e
  secondo tasto al centro, levetta e arco delle mosse come nella Lobby, lettere in targhetta sul computer.

### 5.2 Il resto

Dentro le proposte c'erano già queste scelte, che valgono anche per la Plancia. Se una non va, basta dirlo e si
cambia senza rifare il resto:

- si esce sempre dallo stesso posto, con un tasto che cambia nome («← Esci», «← Alzati», «← Lascia», «← Scendi»);
- l'oro solo per l'azione del momento;
- 48 px sul telefono, 40 sul computer;
- il tasto d'azione sul telefono in basso al centro, sopra la fascia della Plancia (oggi è a sinistra sopra il cerchio);
- saldo e nome della stanza in una scritta sola;
- «Vista dagli occhi» diventa un tondo «👁»; i volumi stanno dietro «🔊»; «Compra fiches» è un tasto solo;
- quello che hai in mano («Mangia», «Bevi», il bicchiere del barman) è un tasto solo accanto all'azione;
- la lettera della tastiera è una targhetta dentro il tasto, solo sul computer;
- al flipper e al balilla sul telefono l'uscita resta in vista (dove, lo dice il punto 5.1);
- la gatta sta sull'arco con le altre mosse, lontana dal bordo;
- il tasto Indietro di Telegram fa sempre come il nostro tasto per uscire;
- la voce «Impostazioni» nel menu di Telegram non si usa.

**Ordine dei lavori proposto** (quando si passerà al codice, una sessione sola alla volta):

1. I guasti, senza cambiare l'aspetto: margini di Telegram a Lunapark e Zona (P4, P5), «?» e tasti del bar (P1).
2. La dashboard nella Lobby 3D camminando: uscita, scritta, aiuto, vista, volumi, azione, cerchi e arco. Da provare
   su staging sul telefono vero, anche in orizzontale: è qui che si controlla il riquadro del personaggio.
3. Sedute e giochi, uno alla volta: macchinette e slot, roulette, blackjack, sala poker, flipper, balilla, air hockey,
   ping pong.
4. Lunapark, con gli stessi pezzi.
5. Solo se si vuole: misure minime e nome dell'uscita nei giochi a tutto schermo e nelle pagine che scorrono.
