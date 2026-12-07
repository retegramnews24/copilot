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
- Solo BTN, niente gettoni.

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
  `security` nel collegamento), errori, registro, `/aiuto`. Nomi finti.
- Anteprima: `/_prova-comando.html` (app vera, server finto) entra come amministratore; `/_prova-comando.html?admin=0`
  come persona qualunque (il tasto non apre niente).

## Da provare

- Il segreto `SECURITY_ADMIN_ID` deve esserci anche nel Worker di staging, altrimenti la riga non si apre a nessuno.
- Su staging, dal computer, con il proprio account: `/load 1 btn @…` a un amico e a se stessi, poi «Prendi» alla
  macchinetta del cambio.
