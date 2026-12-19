# Prove dell'app vera con il DevTools di Telegram

Come capire come si comporta davvero la Mini App (velocità, memoria, rete, errori) dentro Telegram, prima sul
computer e poi sul telefono. Si prova sempre su **staging** (Mini App «Binottoland prova»,
`binottoland-motore-staging.glauscat78.workers.dev`), poi, se serve, sull'app vera.

## Come si apre il DevTools (pagina ufficiale: core.telegram.org/bots/webapps, «Debug Mode for Mini Apps»)

- **Telegram Desktop su Windows** (già acceso dal proprietario): versione Beta, `Settings > Advanced > Experimental
  settings > Enable webview inspection`; poi tasto destro dentro la Mini App → «Inspect».
- **Android**: sul telefono il debug USB acceso; in Telegram, Impostazioni, in fondo, tenere premuto due volte sul
  numero di versione → Debug Settings → «Enable WebView Debug». Telefono collegato col cavo al computer, in Chrome
  sul computer `chrome://inspect/#devices`: la Mini App aperta sul telefono compare lì, «inspect» apre lo stesso
  DevTools del computer.
- **iPhone**: serve un Mac (Safari → Develop). Telegram: 10 tocchi sull'icona Impostazioni → «Allow Web View
  Inspection».

## Le schede che servono

| Scheda | A cosa serve qui |
| --- | --- |
| **Console** | errori e avvisi (pallino rosso in alto a destra = errori) |
| **Performance** | registrazione di quello che fa il telefono istante per istante: blocchi lunghi, fotogrammi, memoria |
| **Network** | file e dati scaricati (Size), quanto e da dove; con **WS** i messaggi del collegamento della Lobby |
| **Memory** | quanta memoria usa la pagina e se cresce senza scendere (perdita) |
| **Application** | dati salvati sul dispositivo (localStorage: impostazioni, record, taratura) |
| **Rendering** (menu ⋮ → More tools → Rendering) | «Frame Rendering Stats»: fotogrammi al secondo dal vivo |

In più la Lobby 3D ha il suo misuratore: Debug → «Misure della Lobby 3D» (fps, disegni, triangoli, programmi, luci).
Per avere gli stessi numeri riga per riga nella Console, con la posizione della telecamera e la memoria, si incolla
`prove-devtools/misura-fps.js` (poi `misure.fine()` li copia negli appunti); lo stesso script lascia `misure.scena`,
`misure.renderer` e `misure.camera` per provare cambiamenti dal vivo. Col mouse agganciato alla Lobby i clic del
«computer use» di Claude sugli altri monitor non passano: prima Esc.

**Come mandare i risultati.** Le foto vanno bene per farsi un'idea; per i numeri esatti è meglio il file: in
Performance la freccia in giù («Save trace») salva un file `.json`; in Network il tasto destro → «Save all as HAR».
I file si mettono nella cartella `prove-devtools/` dentro il repo (è fuori da git: non si carica su GitHub) e Claude
li legge da lì.

## Le prove, prima sul computer

Per ogni prova: cosa fare, cosa registrare, cosa guardare.

1. **Apertura** — Performance, tasto «ricarica e registra» (freccia circolare), fino alla Lobby 3D aperta. Si
   guarda: tempo fino al primo disegno, blocchi gialli lunghi (sopra 50 ms), quanto pesa la prima apertura e la
   seconda (Network, «Disable cache» acceso e spento).
2. **Camminata nelle sale** — Rendering → Frame Rendering Stats acceso, Performance registra 30 secondi: atrio, sala
   giochi, biliardo, tavoli, cinema, Lunapark. Si guarda: fotogrammi al secondo per sala e scatti entrando in una sala.
3. **Partite dal vivo** (due dispositivi) — uno gioca a flipper, slot e balilla, l'altro guarda con il DevTools
   aperto. Network → WS → il collegamento della Lobby → Messages: quanti messaggi al secondo, quanto grandi
   (`pinball-live` circa 20 al secondo, `balilla` circa 30 al secondo); Performance per vedere se chi guarda scatta.
4. **Rete da ferma** — 2 minuti fermi nell'atrio con Network aperto: quanti dati scarica la Lobby senza fare niente
   (radio, video, aggiornamenti). Poi lo stesso al cinema con un film acceso.
5. **Memoria nel tempo** — Memory, «Heap snapshot» all'apertura; 10 minuti di giro (sale, un gioco, Zona, Lunapark,
   ritorno); secondo snapshot. Si guarda: se la memoria torna giù o cresce sempre.
6. **Giochi a pagina intera** — aprire e chiudere F1, Biliardo, Golf, Moto Trial, Zona, cabinati: errori in Console,
   tempi di apertura, memoria che torna giù dopo la chiusura.
7. **Telefono finto** — Performance, ingranaggio: «CPU: 4x slowdown» e Network «Fast 4G». Si ripetono 1 e 2: è
   quello che vede un telefono medio.

## Poi sul telefono (Android, con `chrome://inspect`)

Le stesse prove 1-6 sul telefono vero. In più: calore e batteria (10 minuti nella Lobby 3D), Wi-Fi e dati mobili,
app in secondo piano e ritorno (il collegamento si riapre? la Lobby riparte?).

**Lighthouse.** In modo «Navigation» con la Lobby 3D aperta non finisce mai (la pagina non resta mai ferma: disegno,
collegamento, radio, film). Va usato in modo «Snapshot», fuori dalla 3D (Lobby classica, Impostazioni), con la sola
categoria Accessibility.

**Attenzione: mai ricaricare la pagina dalla Console** (`location.reload()`): la Mini App perde l'accesso di Telegram
(«Accesso Telegram non valido o scaduto») e va chiusa e riaperta dal bot, coi DevTools da riaprire (19 dicembre 2026).
Per cambiare grafica si usano le Impostazioni dell'app.

**Giro automatico delle sale:** `prove-devtools/giro-sale.js` (fuori da git): in prima persona cammina da solo coi
tasti W e frecce mandati alla pagina, da sala a sala passando dalle porte, e in ogni sala annota fps, passo peggiore e
il riquadro Misure; alla fine scrive il riassunto in Console. Serve il riquadro Debug → «Misure della Lobby 3D» acceso.

## Risultati

| Data | Prova | Dispositivo | Risultato |
| --- | --- | --- | --- |
| 5 dicembre 2026 | 1 (apertura), app vera 1.0.90 | computer | primo disegno bloccato circa 0,5 s; film del cinema scaricato all'apertura (2 MB in 5 s) |
| 5 dicembre 2026 | 1 (apertura), staging con le due correzioni | computer | prima cosa grande a schermo in 0,33 s; blocco del primo disegno sparito (resta un fotogramma di circa 50 ms); niente più video all'apertura; radio (msvdn.net) circa 1 MB nei primi 5 s |
| 5 dicembre 2026 | Console all'apertura, staging | computer | righe `[Telegram.WebView]`: normali (col debug acceso Telegram scrive i suoi messaggi). 4 avvisi «iframe … allow-scripts and allow-same-origin … can escape its sandboxing»: erano i riquadri dei giochi (`index.html`, `arcade-link.js`), che caricano i nostri giochi dallo stesso indirizzo; tolto il 12 dicembre 2026 levando l'attributo `sandbox`, che con quei due permessi insieme non proteggeva niente. Errore CORS su `icestreaming.rai.it/1.mp3`: la radio prova prima il lettore con l'equalizzatore (vuole il permesso CORS, che Rai non dà), poi riparte da sola col lettore semplice e suona; `msvdn.net` è dove Rai rimanda lo stream (circa 1 MB nei primi secondi perché il lettore si fa una riserva) |
| 5 dicembre 2026 | Console, radio, staging con `3ebef0d` | computer | alla seconda apertura niente più errore CORS di Rai, la radio suona |
| 5 dicembre 2026 | 2 (camminata, 98 s), staging, rete «Fast 4G» rimasta accesa | computer (schermo a 144 Hz) | Lobby quasi sempre a 144 fps, nessuno scatto entrando nelle sale, cinema compreso (il film parte a ~84 s senza perdite). Pulizia della memoria trascurabile (368 ms in tutto, la più lunga 13 ms). Tre punti lenti: **entrata nel Lunapark** (~90 fps per 2 s, poi 9,5 MB di modelli: 11 s con la rete rallentata; quando arrivano un blocco di 0,58 s); **dentro il Lunapark** ~125 fps con il processore sempre pieno; **ritorno dal Lunapark** circa 1,7 s a scatti (blocchi da 60-70 ms ogni 0,1 s, poi 0,36 s e 0,24 s): la Lobby rifà la preparazione delle luci (`prepareLights`, `lobby3d.js` riga 111) come alla prima apertura. File in `prove-devtools/prova2-camminata.json` |
| 5 dicembre 2026 | 4 (rete da ferma), atrio 2 minuti, staging | computer | quasi niente: 3 richieste, 2 kB (titolo della radio ogni minuto, riassunto del Simulator). Lo stream della radio era già aperto prima e non compare nel conto |
| 5 dicembre 2026 | 4 (rete da ferma), sala cinema, staging | computer | canale TV in HLS: circa 2,8 Mbit/s (19 MB in 53 s), tutti i pezzi arrivano in ~150 ms. **Guasto trovato:** dopo circa un minuto il canale si blocca per sempre e la rete si ferma. Rifatto nell'anteprima con lo stesso canale: ogni tanto arriva un pezzo di audio rovinato, il browser va in errore di decodifica («PIPELINE_ERROR_DECODE … audio packet») e hls.js si ferma con `bufferAppendError` grave; nella Lobby (`film.js`) nessuno riprende il lettore, nella pagina del cinema (`cinema.js`) compare «Canale non riproducibile». Con `hls.recoverMediaError()` il canale si sblocca da solo dopo qualche secondo. In più nella Lobby i canali TV non sono segnati «in diretta» (`live` vale solo per YouTube): all'avvio `syncTransport` salta in fondo alla diretta, senza riserva, e il film si inceppa (`bufferStalledError`) già dopo 20-30 s. **Corretti tutti e due** lo stesso giorno (`docs/cinema.md`, «Canali TV in HLS che si bloccavano»): nell'anteprima il canale si è rovinato a 53 s ed è ripartito da solo a 56 s |
| 5 dicembre 2026 | registro del film nella Console (`prove-devtools/registra-film.js`), staging con `0efa790` | computer | nella Lobby il canale ancora fermo per sempre dopo ~27 s: errore 3 `PIPELINE_ERROR_DECODE` sull'audio, `src` = indirizzo del canale, cioè lettore HLS del browser e non hls.js (la ripresa non entrava in gioco). Corretto: su Chromium sempre hls.js (`docs/cinema.md`) |
| 5 dicembre 2026 | staging con `79000ba` | computer | il film della Lobby ora si arrendeva e restava lo schermo d'attesa. Scelta del proprietario: nella Lobby il lettore della pagina del cinema in un riquadro. Provato nell'anteprima: anche quel lettore (lettore del browser, senza Web Audio) si ferma a 34 s con lo stesso errore sull'audio, quindi il guasto è del canale; nella Lobby il film si riapre da solo dopo 3 s |
| 5 dicembre 2026 | 5 (memoria, 8 min di giro) con `prove-devtools/registra-memoria.js`, staging | computer | nessuna perdita evidente: memoria JS della pagina tra 64 e 105 MB, sale e scende con la pulizia; un picco a 205 MB verso il quinto minuto (probabilmente un caricamento grosso, Lunapark o Zona), sceso a 91 MB dopo 15 s. Elementi della pagina fermi (1506-1518); il riquadro del lettore del cinema si apre entrando in sala (7→8) e si chiude uscendo (8→7). Alla fine ~95 MB contro ~70 all'inizio: normale per 8 minuti (cache), da riguardare con un giro più lungo. Lo script non vede la memoria della scheda video né quella dentro i riquadri dei giochi |
| 5 dicembre 2026 | 3 (in due), staging | computer + altro dispositivo | flipper, slot e balilla dal vivo provati dal proprietario: a posto. Nella Console: la radio del bancone ha provato centinaia di volte una stazione spenta (`dreamsiteradiocp.com`, connessione chiusa) anche dopo essersi arresa, perché `stop()` in `radio.js` mette solo in pausa e il browser continua a riscaricare; avvisi «Oscillator.frequency … outside nominal range» dal suono delle monete (`personaggio/suoni-monete.js`, parziali sopra i 24 kHz, non si sentono) |
| 5 dicembre 2026 | Lighthouse «Snapshot», Accessibility, staging | computer | 18 controlli su 19. Contrasto della scritta della radio: vero solo nel tema Sabbia (grigio 4,05, minimo 4,5), scurito da `#7c6945` a `#70603e` (4,68 sullo sfondo, 5,56 sui pannelli, 4,15 nei campi); negli altri temi 4,6-8,2, avviso dovuto alla sfumatura ai bordi. Video senza sottotitoli: consiglio, non applicabile ai canali in diretta |
| 5 dicembre 2026 | Lighthouse, «Uses ARIA roles only on compatible elements» (senza punteggio) | computer | le icone della pagina Giochi e le schede in cima alla Lobby erano tasti con `role="listitem"`: il lettore dello schermo le annunciava come voci di elenco. Tolto il ruolo (`games-catalog.js`, `lobby-chips.js`; le schede ora sono un gruppo con nome). L'elenco della radio era già giusto |
| 5 dicembre 2026 | Lighthouse 19 su 19; i 10 controlli a mano guardati nel codice | computer | a posto: `<main>`, schede con le frecce, bordo `:focus-visible`, finestre «Nuovo tavolo», patta e Golf, riquadri dei giochi. Sistemate due finestre che lasciavano il cursore sotto: scheda del gioco nella pagina Giochi (`games-catalog.js`) e Avvisi (`notices.js`). Ora all'apertura il cursore entra nella finestra e alla chiusura (Esc, tocco fuori) torna sull'icona o sulla campanella; se un gioco si è preso il cursore, resta al gioco. Provato nell'anteprima. Lobby 3D esclusa: si usa col mouse o col dito |
| 13 dicembre 2026 | 2 (camminata), staging `bd7f104` (atrio, biliardo, tavoli e cinema con le luci calcolate), grafica Alta, `misura-fps.js` | computer (3440×1440, tetto 72 fps) | 240 programmi grafici (170 prima delle sale calcolate), memoria JS 190-226 MB ferma. Atrio appena aperta: 71 fps, passo 13,9 ms regolare (95% sotto 14, massimo 21), lavoro 6,2 ms, 247 disegni. **Punti lenti dell'atrio:** dall'angolo del pannello LED (−6,2 · 6,2) verso la porta della sala giochi 54-61 fps, lavoro 12,6-14,4 ms, 1.205-1.266 disegni, ~1 milione di triangoli, passi fino a 42 ms; dallo stesso angolo verso il biliardo 54-67 fps, 1.228-1.331 disegni. Sala biliardo verso i tavoli 69-71 fps, 5 ms, 308 disegni, 250k triangoli. Sala tavoli dal fondo verso la porta 60 fps, 12,4 ms, 1.109 disegni, 1 milione di triangoli (attraverso la porta si vedono atrio e cinema in fila). Sala giochi dal centro verso l'atrio 65 fps, 9,8 ms, 739 disegni, 657k triangoli. I pezzi dell'atrio da soli pesano poco (divani 9k triangoli, pannello LED 7k, popcorn 14k): il carico dei punti lenti è quello che si vede attraverso due porte allineate. Nessun errore rosso in Console durante il giro |
| 13 dicembre 2026 | Network durante la camminata, staging | computer | **489 MB scaricati in 13 minuti** (419 richieste) senza mai entrare al cinema: il canale TV del cinema gira sempre nella Lobby (per l'ologramma della sala giochi e lo schermo del cinema) e hls.js sceglie la qualità più alta che la rete permette, `Live_1080_5000k` (un pezzo da 4,7-5,3 MB ogni 6 s, circa 2,2 GB l'ora). Il lettore della Lobby è quello della pagina del cinema (`public/cinema/media.js`, `new Hls({liveSyncDurationCount:3, backBufferLength:20})`, senza tetto di qualità); il mosaico invece ha già `capLevelToPlayerSize`. Da decidere col proprietario: un tetto alla qualità quando il lettore sta nella Lobby (per esempio 720p o la misura del riquadro) |
| 19 dicembre 2026 | 2 (giro automatico, `giro-sale.js`), staging dopo i giri 2-4 delle prestazioni (`6720bfa`), grafica Alta | computer (3440×1440, tetto 72 fps) | **Tutte le sale a 70-72 fps** (il 16 dicembre sala giochi 47 e cinema 45): lavoro del processore 4,7-7,9 ms a fotogramma, 120-399 disegni, 250-513 mila triangoli; atrio verso la sala giochi 72 fps, 366 disegni, 7,4 ms; sala giochi 70-72 fps, 7,9 ms; biliardo 72, bowling 72 (dalla porta). 257 programmi fermi per tutto il giro, memoria JS 257 → 250 MB, un solo blocco sopra 50 ms (101 ms all'avvio dello script), nessun errore. Il giro si è fermato davanti al tavolo della dama all'ingresso della sala tavoli e contro la rastrelliera del biliardo: il cinema non è stato misurato |
| 13 dicembre 2026 | **Blocco alla porta segreta della sala poker** (il proprietario: «la prima volta si ferma 10 secondi, non sempre»), staging, Alta, `prove-devtools/cronometri-gl.js` | computer | Misurato: prima entrata 13,9 s fermi (un fotogramma da 13.903 ms), programmi grafici da 240 a 270; uscita 0,7 s, 270 → 295; rientro senza blocco. Dopo un ricaricamento la stessa entrata costa 385 ms (240 → 273) e l'uscita 135 ms: sono gli stessi 33 programmi, lenti a cache dei programmi fredda (dopo una modifica del codice o dei materiali) e veloci a cache calda; il tempo è tutto in `getProgramParameter` (la compilazione). **Causa:** tutti i 38 programmi nuovi hanno la chiave uguale a un programma vecchio tranne il numero di luci a punto, 22 → 23 (dentro la sala ce ne sono 6, cioè i programmi preparati sotto la schermata di caricamento ci sono già). Il 23 nasce un attimo prima di entrare: porta aperta, sala poker visibile da fuori, e la luce del camino è accesa perché `applica()` in `sala-poker.js` fa `fuocoLuce.visible = stato.fuoco` a ogni stato ricevuto, scavalcando `luci.js` che l'aveva spenta; la sala giochi è la sala col tetto delle luci (22 col pannello delle luci su staging, 16 su `main`), quindi quella luce in più sfora il tetto e ogni materiale in vista (anche roulette e gatta dalla porta) vuole un programma nuovo. Col fuoco spento dentro la sala succede il contrario (5 luci invece di 6). `fuoco.js` mette già la forza a 0 a fuoco spento: la riga è inutile e va tolta, così il numero di luci della sala resta 6 sempre e da fuori 0 |
