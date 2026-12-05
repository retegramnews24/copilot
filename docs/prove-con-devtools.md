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

## Risultati

| Data | Prova | Dispositivo | Risultato |
| --- | --- | --- | --- |
| 5 dicembre 2026 | 1 (apertura), app vera 1.0.90 | computer | primo disegno bloccato circa 0,5 s; film del cinema scaricato all'apertura (2 MB in 5 s) |
| 5 dicembre 2026 | 1 (apertura), staging con le due correzioni | computer | prima cosa grande a schermo in 0,33 s; blocco del primo disegno sparito (resta un fotogramma di circa 50 ms); niente più video all'apertura; radio (msvdn.net) circa 1 MB nei primi 5 s |
| 5 dicembre 2026 | Console all'apertura, staging | computer | righe `[Telegram.WebView]`: normali (col debug acceso Telegram scrive i suoi messaggi). 4 avvisi «iframe … allow-scripts and allow-same-origin … can escape its sandboxing»: sono i riquadri dei giochi arcade (`index.html`, `arcade-link.js`), che caricano i nostri giochi dallo stesso indirizzo, quindi l'avviso non è un pericolo. Errore CORS su `icestreaming.rai.it/1.mp3`: la radio prova prima il lettore con l'equalizzatore (vuole il permesso CORS, che Rai non dà), poi riparte da sola col lettore semplice e suona; `msvdn.net` è dove Rai rimanda lo stream (circa 1 MB nei primi secondi perché il lettore si fa una riserva) |
