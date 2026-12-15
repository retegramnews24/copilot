# Riga di comando dell'amministratore

[← Binottoland](../README.md)

## Scelte del proprietario (7 dicembre 2026)

- **Tasto `** (accento grave, quello in alto a sinistra sotto Esc; nel codice `Backquote`): apre e chiude una riga di
  comando in cima allo schermo, nella Lobby 3D e nella Lobby classica. Si scrive il comando, **Invio** lo manda e sotto
  compare la risposta del server (verde fatto, rossa errore). **Esc** chiude. Frecce su e giù: i comandi già scritti.
  Mentre è aperta i tasti non muovono il personaggio.
- **Solo l'amministratore**: lo stesso della sala della sicurezza, cioè l'id Telegram del segreto `SECURITY_ADMIN_ID`
  del Worker (`docs/sala-sicurezza.md`). **A chi non è amministratore la riga non si apre.** Il controllo vero è sul
  server: un comando mandato a mano da un altro telefono riceve «Comando non permesso.».
- **Solo dal computer** per ora: sul telefono (senza tastiera) non c'è.
- **`/load N btn @utente`**: N BTN cadono subito nel **vassoio della macchinetta del cambio** (la cassa della Lobby),
  solo per quella persona, come i premi e il regalo di ogni giorno. Si ritirano col solito «Prendi». **Nessun avviso**
  a chi li riceve: se ha l'app aperta vede solo il vassoio e il saldo aggiornati. Nessun tetto. Vanno bene anche
  maiuscole, senza @ e senza «btn» (`/load 50 @utente`).
- **`/registro`**: gli ultimi 50 comandi dell'amministratore (giorno e ora italiani, chi, cosa, fatto o perché no).
  I comandi rifiutati a chi non è amministratore non entrano nel registro.
- **`/aiuto`**: l'elenco dei comandi.
- Solo BTN, niente gettoni (con `/load`; i gettoni con `/gettoni`, sotto).

## Comandi aggiunti (7 dicembre 2026, chiesti dal proprietario)

Il proprietario ha chiesto di farli tutti; i dettagli (parole dei comandi, testi delle risposte) li ha decisi Claude:
da confermare.

- **`/gettoni N @utente`**: N gettoni nella cassa (vassoio della macchinetta del cambio) di quella persona, come
  `/load` per i BTN. Utile per rimborsare una partita persa per un errore.
- **`/togli N btn @utente`**: toglie N BTN dal saldo, per correggere un errore. Mai sotto zero: se non bastano non toglie
  niente e dice quanti ne ha. Va nel registro. Meglio guardare prima con `/saldo`.
- **`/togli flipper gp|gt @utente`**: toglie il punteggio di quella persona dalla classifica di un flipper (un
  punteggio falso). La classifica nuova arriva subito a tutti. Non inventa punteggi, li toglie e basta.
- **`/saldo @utente`**: BTN, gettoni, quello che c'è nella cassa da ritirare e la Lega. Non cambia niente e non va nel
  registro (come `/lega`, `/premi`, `/record`, `/chi`, `/stato`).
- **`/lega @utente`**: fino a quando vale la Lega Giochi.
- **`/premi @utente`**: gli ultimi 10 premi e regali (gioco e perché: record, vittoria, finale, regalo del giorno,
  amministratore). Si ricordano da questa versione in poi (campo `premi` del portafoglio, scritto da `toTray` in
  `club-wallet.js`).
- **`/record`**: i record di tutti (i due flipper, Acquedotto!, Lunar Lander, Moto Trial da soli, Number Connect).
- **`/chi`**: chi è collegato adesso e dove sta (Lobby 3D a piedi, cinema, Lunapark, la macchina o il gioco che usa).
- **`/stato`**: versione e ambiente (staging o produzione), quante persone collegate, giochi e macchine in uso. La
  versione per il server sta in `server/core/versione.js`, che `npm run release` aggiorna con gli altri file.
- **`/sblocca @utente`**: chiude i collegamenti della Lobby di quella persona; la sua app si ricollega da sola dopo un
  attimo. Libera quello che teneva occupato (sgabello, macchinetta, flipper, posto) quando qualcosa resta bloccato.
- **`/annuncio testo`**: un avviso «📢 testo» nella campanella della Lobby di tutti (al massimo 160 lettere).
- **`/backup`**: una copia di tutti i dati adesso; il bot manda il file in privato all'amministratore (come
  Impostazioni → Backup). Parte dopo la risposta, fuori dal blocco della Lobby: il backup chiede i dati anche alla
  Lobby e dentro il blocco si aspetterebbero a vicenda.
- **Non fatto: `/errori`.** Gli errori oggi finiscono solo nei log di Cloudflare (`docs/backup-ed-errori.md`); per
  leggerli dalla riga di comando bisognerebbe prima salvarne gli ultimi in un archivio del server.

## Pannello di amministrazione (15 dicembre 2026)

Il proprietario ha scelto un pannello con le zone **Luci, Terminale, Persone, Server** (`public/lobby3d/pannello-admin.js`,
tondo «🛠» a destra nella Lobby 3D, solo l'amministratore).

- **Cruscotto a riquadri** (scelta del proprietario, 15 dicembre 2026, sera, tra tre proposte: schermo intero a
  schede, cruscotto a riquadri, console a tendina; le linguette di prima non gli piacevano): il pannello si apre sempre
  su quattro riquadri coi numeri del momento: 💡 Luci (quante voci, se dal server o dal file, quante cambiate e non
  salvate), 👥 Persone (collegate adesso), 🖥 Server (versione, ambiente, se risponde), ⌨️ Terminale (l'ultimo comando
  scritto); sotto gli ultimi comandi del registro. Un tocco entra nella zona, «←» torna al cruscotto. Resta una
  finestra di lato che non blocca la 3D (le luci si regolano guardando la scena). Il cruscotto chiede `/chi`,
  `/stato` e `/registro` insieme, ognuno col suo `rif`.

- **Terminale:** la stessa riga di comando, spostata dentro la finestra (`monta()` in `public/riga-comando.js`); va
  anche sul telefono. **Tab** completa il comando (`/sa` → `/saldo `) o il @nome utente (quelli visti con `/chi` o già
  scritti); sotto compaiono i comandi possibili con come si scrivono, e si possono toccare. Frecce su e giù: la
  cronologia, che ora resta sul telefono (ultimi 50, `binottoland-comandi-storia`). Il tasto ` apre ancora la riga in
  alto (dal computer).
- **Persone:** chi è collegato adesso (`/chi`): nome, @utente, dove sta; tasti «Saldo» (BTN, gettoni, cassa, Lega),
  «Premi», «📍 Vai da lui» (solo se cammina nella Lobby 3D), «+ BTN» e «+ Gettoni» (scrivono `/load  btn @utente` o
  `/gettoni  @utente` nel terminale col cursore dove va il numero: si manda con Invio), «Sblocca» (due tocchi). Sotto,
  «Un'altra persona»: saldo e premi di chi non è collegato.
- **Server:** versione, ambiente, collegati e cosa è in uso (`/stato`), fotogrammi al secondo di questo telefono,
  «Registro dei comandi», «Record», «Backup adesso» (due tocchi), annuncio a tutti (due tocchi, al massimo 160 lettere).
- Usa solo i comandi di sopra: il server controlla l'amministratore come sempre. Per disegnare le zone il server
  rimanda anche i dati in ordine (`dati.persone` di `/chi`, `dati.stato` di `/stato`, `dati.saldo` di `/saldo`) e il
  numero del comando (`rif`), così ogni risposta torna al tasto che l'ha chiesta.
- Prova nell'anteprima: `/_prova-comando.html` (il server finto risponde anche a `/chi`, `/stato`, `/saldo`, `/premi`,
  `/record`, `/backup`, `/annuncio`, `/sblocca`).

## Come funziona

- **La persona si trova dal nome utente Telegram.** Il server se lo segna ogni volta che qualcuno apre l'app (chiave
  `utente:<nome utente in minuscolo>` nello spazio della Lobby, con id e nome; `rememberUser`). Chi non ha mai aperto
  l'app da quando c'è la riga di comando non si trova: «Utente @… non trovato: deve aver aperto l'app almeno una
  volta.». Se un nome utente passa a un'altra persona vale l'ultima che ha aperto l'app.
- Il telefono manda `{type: 'comando', testo}` sul collegamento della Lobby (`server/club/messaggi.js` →
  `commandMessage` in `server/club/riga-comando.js`). La risposta torna col saldo di chi ha scritto
  (`{type: 'wallet', …, comando: {ok, righe}}`), così `app.js` non cambia: `public/portafoglio-app.js` la passa a
  `public/riga-comando.js`. I BTN li mette `trayBtn` in `server/club/club-wallet.js`; il saldo nuovo arriva subito ai
  collegamenti di chi li riceve (`tellWallets` in `server/lobby/lobby-hub.js`).
- Registro: chiave `comandi-registro` nello spazio della Lobby (finisce anche nei backup).
- Il telefono apre la riga solo se la sessione dice `security: true` (lo mette `issueSession` in `auth.js` solo
  all'amministratore).

## Prove

- `tests/riga-comando.test.mjs`: `/load` attraverso i messaggi veri, rifiuto per chi non è amministratore (anche con
  `security` nel collegamento), errori, registro, `/aiuto`, e tutti i comandi aggiunti il 7 dicembre. Nomi finti.
- Anteprima: `/_prova-comando.html` (app vera, server finto) entra come amministratore; `/_prova-comando.html?admin=0`
  come persona qualunque (il tasto non apre niente).

## Da provare

- Il segreto `SECURITY_ADMIN_ID` deve esserci anche nel Worker di staging, altrimenti la riga non si apre a nessuno.
- Su staging, dal computer, con il proprio account: `/load 1 btn @…` a un amico e a se stessi, poi «Prendi» alla
  macchinetta del cambio.
