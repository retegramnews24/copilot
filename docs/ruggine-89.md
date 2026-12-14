# Ruggine 89 · corsa con i colpi

[← Binottoland](../README.md)

Corsa vista dall'alto intorno alla raffineria (30 piste, una per livello) tra la tua auto gialla n. 89 e gli avversari
guidati dal gioco (Scorpione, Avvoltoio…). Da soli si apre dalla pagina Giochi («Singolo · 1 gettone») o dal cabinato
della Lobby 3D: tutti e due gli ingressi passano da `public/arcade-link.js` (margini di Telegram, tasto Indietro,
Lobby 3D ferma mentre si gioca) e gira tutto sul telefono. Dal 14 dicembre 2026 c'è anche la **gara in più giocatori**
(«Gara · gratis», sotto).

## Scelte del proprietario (14 dicembre 2026, non riproporle)

- **Sparo acceso o spento**: si sceglie da soli (prima di correre, resta ricordato sul telefono) e online (lo sceglie
  chi crea, si vede in sala d'attesa e sulla bacheca). Spento = **corsa pulita**: niente colpi e niente bidoni del
  nitro, il tasto Colpo sparisce; gli urti tra auto restano.
- **Gara in più giocatori**: fino a 8 persone; chi crea mette da 0 a 5 bot (Scorpione, Avvoltoio…) e li cambia in
  sala d'attesa; persone più bot al massimo 8 auto, i bot prendono solo i posti liberi. I bot li guida il telefono di
  chi ha creato (se esce, quello di un altro).
- **Pista e giri**: chi crea sceglie una delle 30 piste (tutte aperte, non serve averle sbloccate) e 3, 5 o 10 giri.
- **Gettoni**: online si entra gratis; 5 gettoni a chi vince se in gara c'erano almeno 2 persone (se vince un bot,
  niente premio). Da soli come prima (1 gettone, 10 gettoni a chi finisce tutti i livelli).
- **Sala d'attesa**: tutti premono «Pronto»; si parte solo quando sono pronti tutti (si aspetta sempre tutti: chi non
  vuole correre esce dalla sala). Se chi ha creato cambia pista, giri, sparo o bot, i «Pronto» si azzerano. Chi entra a
  gara partita guarda e corre la prossima.
- **Dove si entra**: pagina Giochi, «Singolo · 1 gettone» e «Gara · gratis»; avviso nella campanella e sulla bacheca
  della Lobby 3D come F1 on paper!, con «Entra». Al cabinato della Lobby 3D si gioca da soli: per una gara si aspetta
  l'avviso in bacheca.
- **Piste nuove dal livello 2** (approvate nella pagina `anteprima/_prova-ruggine-piste.html`): la pista è il bordo
  di una macchia di blocchi intorno alla raffineria (`public/ruggine/piste.js`): rettilinei veri, bracci col tornante in
  fondo, rientranze, angoli tagliati, chicane sui rettilinei lunghi, un livello sì e uno no nell'altro verso. Il
  livello 1 (GP della Raffineria) resta com'è.
- Esempio della gara in più giocatori approvato: `anteprima/_prova-ruggine-sala.html`.

## Comandi

| | Computer | Telefono |
|---|---|---|
| Guidare | W A S D o frecce | Gas, Freno e sterzo sullo schermo |
| Colpo | Spazio | Colpo |
| Nitro (dopo un bidone rosso) | Maiuscole | Gas due volte |
| Vista | V | tasto della vista |
| Pausa (solo da soli) | Esc o P | tasto Pausa |

Telefono o computer lo decide `public/touch-device.js`, come nel resto dell'app.

## Livelli

- Il livello 1 è il GP della Raffineria di sempre, con le curve allargate: quattro curve avevano raggio 4-5 caselle,
  più strette del muro (6,2), e lì le auto si incagliavano. Ora nessuna curva scende sotto 11.
- Dal livello 2 la pista la crea il gioco dal numero del livello (`generatedTrack` in `public/ruggine/piste.js`,
  senza three, così la usano anche le prove e le pagine di prova): sempre la stessa per lo stesso livello. È il bordo di
  una «macchia» di blocchi su una griglia intorno alla raffineria (blocchi esterni di 24-28 m): un blocco che sporge
  fa un braccio col tornante in fondo, due bracci vicini lasciano una rientranza; poi alcuni angoli tagliati in
  diagonale e, dal livello 4, chicane sui rettilinei lunghi (70 m e più). Gli angoli sono curve di raggio costante:
  curvoni ai livelli bassi, più curve strette salendo, mai sotto il raggio minimo (da 11 a 8 caselle); le parti
  lontane della pista restano ad almeno 15,4 m (due muri più 3 m); lunghezza tra 320 e 580 m; un livello sì e uno no
  si corre nell'altro verso; la partenza è alla fine del rettilineo più lungo. Le piste arrivano fino a 110 m di lato
  e 90 m in profondità dal centro: rocce e tralicci sono stati spostati più in là, e la vista dall'alto inquadra la
  pista di quel livello (`trackBox` in `world.js`). Le 30 piste si vedono in `anteprima/_prova-ruggine-piste.html`.
- Avversari (`levelSetup` in `public/ruggine/cars.js`): uno in più ogni tre livelli, fino a cinque; a ogni livello un
  po' più veloci e più pronti a sparare.
- Vincere sblocca il livello dopo (salvato sul telefono, chiave `ruggine.livello`); il pulsante «Livello N» ricarica
  la pagina con `?livello=N`, così strada, muri e minimappa si costruiscono sulla pista nuova. «Ricomincia dal
  livello 1» torna all'inizio. Livelli fino a 30.

## Gara in più giocatori

- **Dal telefono.** «Gara · gratis» nella pagina Giochi apre il gioco con `?online` nel suo riquadro
  (`public/ruggine-link.js`, come Moto Trial e Binotto GT): prima le gare che aspettano piloti, se no subito «Nuova
  gara» (pista con la mappa, giri, sparo, bot). Dalla campanella, dalla bacheca della Lobby 3D o dalla Lobby classica
  «Entra» porta dritti nella sala. Le schede sono in `public/ruggine/online-ui.js`.
- **Server** (`server/games/ruggine-server.js`, un oggetto per gara, base comune `sala-dal-vivo.js`): fasi
  attesa → via (semaforo di 4,5 s) → corsa → fine. Le impostazioni le cambia il «capo» (chi ha creato, o se è uscito
  chi è in sala da più tempo) in attesa o a fine gara. Griglia: persone in ordine casuale, bot in fondo; colore e
  numero dell'auto dal posto in sala (8 colori, `COLORI` in `main.js`). Quando arriva il primo gli altri hanno 30
  secondi; la gara finisce anche quando sono arrivati tutti o non c'è più nessuna persona in pista (tetto 15 minuti).
  Classifica: ordine d'arrivo, poi chi ha fatto più strada.
- **Rete.** Ogni telefono guida la sua auto e manda 10 volte al secondo posizione, velocità, stordimento e strada
  fatta; il server controlla che la strada non salti più di un'auto vera (90 punti al secondo) e decide l'arrivo
  (giri × 520 punti, almeno 8 s a giro). Il telefono del capo guida anche i bot e manda le loro posizioni. Le auto
  degli altri si muovono verso l'ultima posizione arrivata. Colpi e bidoni passano agli altri così come sono: chi
  viene colpito lo decide il telefono di chi guida l'auto colpita; negli urti ogni telefono sposta solo le sue auto.
- Niente pausa in gara: la corsa va avanti per tutti. Chi esce dalla sala d'attesa non blocca gli altri.

## Regole

- Il colpo stordisce chi hai davanti per 0,9 secondi; dopo lo stordimento c'è un secondo in cui non si può essere
  colpiti di nuovo (prima un avversario allineato dietro poteva tenerti fermo a lungo).
- I bidoni rossi danno un nitro; tornano dopo 7 secondi.
- Sparo spento (corsa pulita): niente colpi e niente bidoni; da soli la scelta resta sul telefono (`ruggine.sparo`).
- Gli avversari seguono la loro corsia, frenano prima delle curve e sparano a chi hanno davanti. Hanno una velocità
  obiettivo minima, così ripartono sempre (prima un'auto ferma davanti alla curva dei punti 430-433 restava lì).

## Grafica e suoni

- Telefono: qualità media e niente bagliori; computer: qualità alta con bagliori.
- Se la grafica 3D non parte, il tasto lo dice invece di restare su «Caricamento». Gli errori vanno nel registro di
  Debug dell'app (`frame-errors.js`).
- I suoni partono spenti se in Impostazioni «Suoni» è spento; il tasto del gioco li riaccende.

## Prove

`tests/ruggine.test.mjs`: le funzioni di guida (`public/ruggine/cars.js`) girano senza grafica con un generatore con
seme. Otto corse con tre auto guidate dal gioco devono finire tutte; per i livelli da 1 a 30 la pista rispetta le
regole e tutte le auto del livello finiscono; un'auto ferma alla curva stretta deve ripartire; dopo un colpo serve un
secondo prima del successivo; in gara un urto sposta solo le auto di questo telefono, i giri si scelgono; le regole del
server (impostazioni, classifica, posizioni). `tests/ruggine-runtime.test.mjs` (in `test:multiplayer-runtime`): il
server vero con due persone, impostazioni del capo, «Pronto», partenza, posizioni, bot, colpi e bidoni, capo che passa
all'altro. Senza server: `anteprima/_prova-ruggine-gara.html` fa la parte dell'app e del server (Giulia corre, i bot li
guida questo telefono, «Fine della gara»); con `?vuoto` nessuna gara aspetta. È anche in `test:pagine`. Per le
prove a mano: `?dev` espone `window.ruggine`.
