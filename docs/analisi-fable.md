# Analisi di Binottoland Playground

Analisi in sola lettura, fatta il 24 novembre 2026 sul ramo `staging`.

- **Area 1: sicurezza e server**, letta sul commit `33ef835`.
- **Area 2: multigiocatore**, letta sul commit `005b97d`, cioè dopo i tre commit «Sicurezza (analisi Fable, gruppo 1, 2 e 3)».

- **Area 3: Lobby 3D su telefono**, letta sul commit `dcbc5e6` (dopo i quattro commit «Multigiocatore (analisi Fable, area 2)»).
- **Area 4: fisica e regole dei giochi**, letta sul commit `dbb8d06` (dopo i commit «Lobby 3D (analisi Fable, area 3…)»).
- **Area 5: qualità del codice**, letta sul commit `ba287b1` (dopo i commit del calcio balilla del 25 novembre).
- **Area 6: staging contro main**, fatta il 25 novembre 2026 confrontando `staging` al commit `a7a56b9` con `main` al commit `a615b09` (versione 1.0.60).
- **Area 7: prove** e **Area 8: esperienza d'uso**, fatte il 25 novembre 2026 su `staging` al commit `ed88d2a` (versione 1.0.61, Labyrinth e Sprint già tolti).
- **Area 9: verifica delle correzioni**, fatta il 25 novembre 2026 su `staging` al commit `5e6e881` (versione 1.0.63). I commit con «analisi» nel messaggio sono 24, da `e253adc` a `7d04052`. I primi 16 (aree 1-6) li avevo già riletti man mano, perché ogni area è stata letta dopo le correzioni della precedente: qui li ho solo ricontrollati a campione. Ho letto riga per riga gli ultimi 8 (da `fa79eab` a `7d04052`, aree 7 e 8) e `5e6e881` (filtro della pagina Giochi), che nessuno aveva ancora riletto.
- **Area 10: Ruggine 89 e Gara a quadretti (F1 on paper!)**, fatta il 25 novembre 2026 su `staging` al commit `ebbb26f` (versione 1.0.64, dopo le correzioni dell'Area 9).
- **Area 11: verifica delle correzioni dell'Area 10**, fatta il 26 novembre 2026 su `staging` al commit `dcc85a3` (versione 1.0.65): ho riletto riga per riga le modifiche tra `ebbb26f` e `dcc85a3` (31 file, il commit `c8183a2`).
- **Area 12: soldi, premi, porte e Lunapark**, fatta il 30 novembre 2026 su `staging` al commit `88c7acc` (versione 1.0.78), uguale a `main` al commit `72eaa86`. Riguarda tutto quello che è arrivato dalla 1.0.66 alla 1.0.78: Binottocoin e gettoni, slot, premi, porte della sala giochi, Lunapark.
- **Area 13: verifica delle correzioni dell'Area 12**, fatta il 30 novembre 2026 su `staging` al commit `92e80a3` (versione 1.0.79, uguale a `main` al commit `5f160fe`): ho riletto riga per riga le modifiche tra `88c7acc` e `92e80a3` (55 file, i commit `7427698`, `1926d0d`, `b866b80`, `f6afd8e`, `27fc678` e `92e80a3`).
- **Area 14: pulizia e ordine del codice**: sta in un documento suo, `docs/pulizia-codice.md`.
- **Area 15: verifica della pulizia del codice (Area 14)**, fatta il 3 dicembre 2026 su `staging` al commit `ec263ca`, confrontato con `b331c8e` (1.0.87 prima della pulizia).
- **Area 16: ottimizzazione totale**, fatta il 30 dicembre 2026 sul commit `48a565a` (1.1.37) e ricontrollata nel codice di `staging`: sta in fondo a questo documento.

Le altre aree verranno aggiunte allo stesso modo.

**Area 1 e produzione.** Quando ho scritto l'Area 1 il codice del server su `main` (`d2c9a02`, versione 1.0.57) era uguale a quello di `staging`, tranne quattro differenze piccole. Ora `staging` ha in più i tre commit di sicurezza, che su `main` non ci sono ancora: quindi i problemi dell'Area 1 valgono ancora per la produzione. Su `staging` risultano affrontati; rileggendo per l'Area 2 ho visto le correzioni dei punti 1, 2, 3, 4, 5, 8, 9 e 10, gli altri non li ho ricontrollati.

**Area 2 e produzione.** Per ogni problema dell'Area 2 è scritto se c'è solo su `staging` o anche su `main`. Due problemi sono nati proprio dalle correzioni di sicurezza e vanno sistemati prima di portarle su `main`.

**Legenda**

- **[V]** verificato leggendo il codice.
- **[S]** sospetto: il meccanismo è nel codice, ma l'effetto reale va confermato con una prova.
- Gravità: alta, media, bassa.

**Cosa ho letto per intero:** `worker.js`, `api.js`, `auth.js`, `worker-shared.js`, `lobby-hub.js`, `balilla-hub.js`, `club-pinball.js`, `club-stools.js`, `leaderboard.js`, `match-series.js`, `table-rules.js`, `cinema-server.js`, `cinema-routes.js`, `cinema-telegram.js`, `cinema-media.js`, `cinema-youtube.js`, `blackboard-server.js`, `turn-notices.js`, `telegram-bot.js`, `backup.js`, `radio-metadata.js`, `pong-server.js`, `golf-server.js`, `f1-server.js`, `biliardo-server.js`, `moto-trial-server.js`, `labyrinth-server.js`, `simulator/server.js`, `staging-worker.js`, `wrangler.jsonc`, `scripts/deploy-gate.mjs`.

**Cosa ho letto solo in parte** (ricerche mirate): le regole dei giochi di carte (solo la parte che decide cosa vede ogni giocatore), `public/lobby3d/balilla-rules.js`, `public/arcade/number-connect-rules.js`, `public/app.js` e `public/lobby3d/lobby3d.js` (solo quanto spesso scrivono al server).

**Cosa non ho letto:** `simulator/engine.js` e il resto del simulatore, `expedition-model.js`, `table-ai.js`, `table-strategy.js`.

**Area 2, cosa ho letto per intero:** `balilla-hub.js`, `biliardo-server.js`, `f1-server.js`, `pong-server.js`, `worker.js`, `lobby-hub.js`, `worker-shared.js`, `socket-limits.js`, `club-stools.js`, `club-pinball.js`, `public/lobby3d/balilla.js`, `public/f1-link.js`, `public/biliardo-link.js`, `public/arcade-link.js`. **Solo in parte:** `public/app.js` (collegamenti e presenze), `public/lobby3d/lobby3d.js` (sgabelli, pose, cabinati, altri giocatori), `public/lobby3d/flipper3d.js`, `public/gara/main.js` e `public/biliardo/main.js` (la parte online), `public/arcade/pong.js`, `golf-server.js` (solo l'invio del risultato). **Non letti:** la fisica e le regole dei giochi (`public/biliardo/engine.js`, `public/gara/rules.js`, `balilla-rules.js`), Moto Trial e Labyrinth online.

---

## I problemi più importanti dell'Area 15 (verifica della pulizia del codice)

**Come leggere quest'area.** Fatta il 3 dicembre 2026 su `staging` al commit `ec263ca`, confrontato con `b331c8e` (1.0.87 prima della pulizia).

- **[V]** = verificato leggendo il codice.
- **[P]** = misurato con programmi tenuti fuori dal repo.
- **[S]** = sospetto.
- **Lanciato:** `release:check`, `format:check`, `npm test` (62 file, 65 s), `test:ui`, `test:simulator`, `test:access`: tutti passati.
- **Non lanciato:** `test:table-runtime` e `test:multiplayer-runtime` (scrivono in `.test-bundle` e non so se un'altra sessione lavora), l'anteprima, niente su telefono o in Telegram.
- **Limite:** la verifica dell'ordine di avvio segue le chiamate dentro il contenitore e i pezzi. Non entra nei moduli che non usano il «kit» (flipper, balilla, gatta, tavoli veri).

**In breve.** La pulizia ha rispettato «prima si sposta, poi si cambia». Rimettendo insieme i pezzi con un programma, Lobby 3D, `app.js` e Simulator risultano uguali al codice di prima; lo stesso vale per server e scena di F1, confrontati funzione per funzione. Non ho trovato nessun altro guasto come quello del film. L'unica cosa che cambia per chi gioca è il precaricamento: chi usa la Lobby classica ora scarica anche tutta la Lobby 3D. Il resto sono reti di sicurezza che mancano e un piano di rilascio più complicato del necessario.

| # | Problema | Cosa succede a chi gioca | Gravità | Stato |
|---|---|---|---|---|
| V1 | Il precaricamento elenca insieme i moduli di avvio e quelli della Lobby 3D (`public/index.html:111-251`, `scripts/precarica.mjs:21`). Chi ha scelto la Lobby classica, o ha la 3D che non parte, scarica comunque 83 file in più: 1,77 MB, circa 530 KB compressi. Prima non li chiedeva (`app.js` importa la 3D solo se `want3D()`) | Avvio più pesante su dati mobili e telefoni vecchi; nessun errore | media-bassa | [P] |
| V2 | Tolti i filtri di Labyrinth (`server/lobby/lobby-hub.js:84`). Una vecchia spedizione archiviata tornerebbe nell'Archivio di tutti come «Partita N · Checkmate!» (`public/archivio.js:23-29`) e non si aprirebbe. Una finita e non archiviata verrebbe «riordinata» a ogni apertura della Lobby senza riuscirci (`lobby-hub.js:261-262`; oltre 12, sveglia ogni 30 s, `:702-705`) | Righe fantasma in Archivio, solo se su `main` quei dati ci sono ancora | bassa | [V] il codice, [S] i dati |
| V3 | Nessuna prova controlla l'incollatura dei pezzi: valore passato fermo che invece cambia, `set` mancante, scrittura su `oggetto.nome` che si perde. ESLint vede solo i nomi non definiti. Oggi i 35 pezzi sono tutti giusti | Niente oggi; al prossimo stacco un errore così passerebbe tutte le prove | bassa | [V], [P] |
| V4 | L'impronta della Lobby 3D non è ripetibile: `tests/impronta-lobby3d.json` non è usato da nessuna prova, e le pagine che la producono (`public/_prova-lobby.html`, `_prova-app.html`) sono fuori da git | Niente; da un'altra cartella o computer il controllo non si può rifare | bassa | [V] |
| V5 | `scripts/stacca-pezzo.mjs:62` cerca un nome «kit» già usato solo nel primo livello, non nelle funzioni interne. C'è già un caso: `public/lobby3d/porta-segreta.js:60` (`finishKit.then(kit => …)`). Lì dentro una variabile viva leggerebbe il modello invece del kit | Niente oggi (dentro si usa solo `kit.getObjectByName`); `nomi-oscurati` non lo controlla | bassa | [V] |
| V6 | Una `function` restituita da un pezzo non vale più «dappertutto»: prima si poteva chiamare anche sopra la sua riga, ora solo dopo che il pezzo è costruito. Lo strumento controlla solo l'uso diretto (`stacca-pezzo.mjs:115-116`), non le chiamate fatte da altre funzioni durante la costruzione | Niente oggi (nessun caso trovato); è lo stesso tipo di errore «solo in certe situazioni» del film | bassa | [V], [P] |
| V7 | Il piano di rilascio (`docs/pulizia-codice.md:60-62`) dice di rilanciare `sposta.mjs` su `main` e copiare «i file divisi». I file cambiati sono 239, non solo quelli divisi; facile dimenticarne uno. `scripts/branch-diff.mjs:9` chiama `git` dal PATH, dove su questo computer non c'è | Rischio di un rilascio incompleto | bassa | [V] |
| V8 | Gli strumenti non hanno prove (solo `sposta` ne ha una). `metti-in-comune.mjs:57-60` confronta togliendo tutti gli spazi, anche dentro le scritte. `sposta.mjs:93` non riscrive i percorsi di immagini, modelli e suoni. Nessuna prova controlla che le risorse citate esistano | Niente oggi | bassa | [V], [P] |
| V9 | `const { boardStyle, closeBoard, doorSign, focusBoard, paintBoard } = bacheca` è finita dentro `public/lobby3d/sala-biliardo.js:23`, che poi «restituisce» cinque cose della bacheca (`:164`, `lobby3d.js:147`) | Niente; chi legge crede che vengano dalla sala biliardo | molto bassa | [V] |
| V10 | Un errore nel cambio di sgabello ora viene preso dal `try` di `webSocketMessage` (`worker.js:231`, `server/club/messaggi.js:90-94`); prima usciva dalla funzione | Niente | informativa | [V] |

---

## I problemi più importanti dell'Area 13 (verifica delle correzioni dell'Area 12)

**Come leggere quest'area.** Ho riletto le correzioni dell'Area 12 cercando cosa hanno rotto, cosa è fatto a metà e cosa le prove nuove non coprono. **[V]** = verificato leggendo il codice, **[P]** = provato eseguendo (due programmi di misura fuori dal repo, con `club-wallet.js`, `lobby-hub.js`, `pong-server.js`, `balilla-hub.js` e `slot-rules.js` veri e uno spazio di salvataggio finto), **[S]** = sospetto. **Non ho provato niente su un telefono né dentro Telegram.**

**In breve.** Le correzioni dei soldi tengono: il saldo non si rovina più (M2), il Lunapark incassa e paga (M3), il gettone lo scala il server (M4), la posa lunga passa (M5), le porte hanno lo stato giusto (M8, M12), la slot rende il 95,09%. Non ho trovato gettoni scalati due volte per la stessa partita né premi pagati due volte. I problemi nuovi stanno **dove il server ora dice di no e il telefono non lo sa**: un premio vero rifiutato perché arriva troppo presto (R3) o perché gli amici sono già scesi dalla giostra (R4), un «INSERT COIN» che il telefono prende per l'elenco della Lobby (R2). E uno è nato dal messaggio piccolo dei movimenti: chi apre la Lobby 3D dopo non riceve la posizione di chi è fermo (R1).

**Chi li incontra.** R1, R2, R3, R4, R6, R9 e metà di R7 succedono giocando normalmente. R5, l'altra metà di R7, R10 e R12 chiedono un messaggio fatto a mano.

**Produzione.** Secondo `docs/stato.md` `staging` e `main` sono uguali alla 1.0.79: quello che segue vale nell'app vera. Non ho rifatto `branch-diff`.

| # | Problema | Nato da | Dove si sente | Gravità | Stato |
|---|---|---|---|---|---|
| R1 | Chi apre la Lobby 3D **dopo** (dalla Lobby classica, o tornando dalla Zona) non riceve le posizioni cambiate mentre non c'era. Chi nel frattempo si è seduto o si è fermato resta dove era prima, o non si vede affatto, finché non si muove | M13 | telefono e computer | media | [P] |
| R2 | Balilla: a «di nuovo» il server scala un gettone a **tutti** i seduti, anche a chi non ha premuto niente. Chi ne ha 0 viene alzato e riceve `balilla-coin`, un messaggio che l'app non conosce e tratta come l'elenco della Lobby: radio spenta, amici spariti, «Elenco non valido.» fino al prossimo elenco vero | M4 | telefono e computer | media | [P] il server, [V] il telefono |
| R3 | I 10 secondi minimi tra gettone e vittoria tolgono premi veri: al pugno forte un colpo buono al primo tiro arriva 3-4 secondi dopo il gettone. Il parco scrive «5 gettoni nel vassoio», il server dice no e nessuno riprova | M1 | telefono e computer | media | [P] il rifiuto, [V] i tempi del pugno, [S] pesca e anelli |
| R4 | Autoscontri: a fine giro tutti scendono nello stesso istante e la posa «sono sulla giostra» sparisce entro 200 ms. L'arbitro del server conta chi è sulla giostra **quando arriva la richiesta** del premio: se arriva dopo, risponde «servono due persone» e il premio è perso | M11 | telefono e computer | media | [V] il meccanismo, [S] quanto spesso |
| R5 | La vittoria la dichiara ancora il telefono per 6 giochi (Ruggine 89, Pong col computer, tiro, pesca, anelli, pugno): 1 gettone speso, 5 vinti. Ora serve aspettare 10 secondi, ma una volta sola per 5 biglietti: 125 gettoni in un minuto con un gioco, +120 ogni 10 secondi con tutti e sei | M1 | server | media | [P] |
| R6 | Pong online: la rivincita col tasto principale (`start`) costa un gettone a testa, quella col tasto di riavvio (`reset`) no, e il premio arriva lo stesso. Dopo tre partite: 3 premi dati, 4 gettoni scalati in tutto invece di 6 | M4 | telefono e computer | media-bassa | [P] |
| R7 | Moto Trial: chi si ricollega a metà circuito (telefono in tasca, rete caduta) perde i «piani già passati» e al traguardo il server non lo accetta più: deve rifare il circuito, senza avviso. E i piani li dichiara il telefono: dieci circuiti finti ora chiedono 50 secondi invece di 1 | M7 | telefono | media-bassa | [V] |
| R8 | Prove nuove: coprono bene portafoglio, ingressi, `/api/pay`, porta segreta, `lb`, posa lunga. Non coprono nessuno dei problemi qui sopra, e mancano del tutto per Pong, flipper, «di nuovo» del balilla, slot ogni 2 secondi, orologio del parco, recupero dei premi | tutte | prove | media-bassa | [V] |
| R9 | Altri «INSERT COIN» del server che il telefono non mostra: al flipper la seconda partita senza gettoni si gioca ma non vale; a Pong chi entra senza gettoni resta «in collegamento» per sempre e la rivincita senza gettoni non parte, senza dire perché | M4 | telefono e computer | bassa | [V] |
| R10 | Zona: il blocco dell'ultimo minuto si aggira ricollegandosi (la prima scelta dopo l'entrata vale sempre). Gli ingressi tenuti sono al massimo 3: il quarto gettone alla gettoniera non dà niente. Un ingresso non usato scade dopo 6 ore | M6, M4 | telefono e computer | bassa | [V], [P] gli ingressi |
| R11 | I movimenti pesano 13 volte meno con una persona che cammina, ma solo la metà con 8: ogni passo porta ancora i cinque colori del personaggio | M13 | telefono (dati) | bassa | [P] |
| R12 | Quello che resta a chi manda messaggi a mano: porta segreta aperta con una posa finta «dentro la stanza»; premio del giro al primo che lo chiede, anche se non ha vinto; al balilla chi cambia lato sul 4-0 prende il premio | M8, M11, M14 | server | bassa | [V], [P] il balilla |
| R13 | Cose piccole: gettone non restituito se la partita creata non parte mai; un gettone al Pong lascia sia il biglietto sia l'ingresso; giro di slot rifiutato per i 2 secondi senza un avviso; orologio del parco che può tornare indietro di qualche secondo | — | — | bassa | [V] |

Il dettaglio è nella sezione «Area 13: verifica delle correzioni dell'Area 12», più sotto.

---

## I problemi più importanti dell'Area 12 (soldi, premi, porte e Lunapark)

**Come leggere quest'area.** Ho letto il codice del portafoglio, dei premi, delle porte e del Lunapark cercando cinque cose: soldi gratis, premi inventati, porte che si aprono a chi non dovrebbe, dati che rompono gli altri, peso della posa. **[V]** = verificato leggendo il codice, **[P]** = provato eseguendo (un programma di misura fuori dal repo, con `club-wallet.js`, `club-pinball.js` e `slot-rules.js` veri e uno spazio di salvataggio finto), **[S]** = sospetto. **Non ho provato niente sul server vero, né su un telefono, né dentro Telegram.**

**In breve.** Le fondamenta sono buone: il saldo sta sul server, i rulli delle slot li tira il server, i premi delle partite tra persone li decide il server e si pagano una volta sola, il vassoio lo può svuotare solo il suo padrone, il segno «admin» della sala sicurezza non esce dal server. I problemi stanno attorno: due messaggi che regalano soldi (M1, M2), il Lunapark che nell'app vera non incassa e non paga (M3), e il fatto che **il gettone lo paga il telefono di sua volontà**: il server non controlla mai che una partita sia stata pagata prima di dare un premio (M4).

**Chi può sfruttarli.** M1, M2, M4, M7 e M8 chiedono di mandare un messaggio a mano (Telegram Desktop o Telegram Web con gli strumenti del browser): tra 7-8 amici basta uno curioso. M3, M5, M6 e M12 succedono giocando normalmente.

**Produzione.** `staging` (`88c7acc`) e `main` (`72eaa86`) sono uguali: ho rifatto `node scripts/branch-diff.mjs`, «Nessuna differenza». Tutto quello che segue vale nell'app vera.

| # | Problema | Dove si sente | Gravità | Stato |
|---|---|---|---|---|
| M1 | Il telefono può dichiarare «ho vinto» per **qualsiasi** gioco a gettone, anche la ruota panoramica, il biliardo o la Zona: 1 gettone speso, 5 vinti, senza limite. 205 giri: da 5 a 825 gettoni (165 BTN). Con i punteggi inventati (0, 1, 2, 3, 4) vale lo stesso | server | alta | [P] |
| M2 | Un pagamento con un nome di macchinetta che non esiste (`constructor`, `toString`…) rovina il saldo, e il saldo rovinato viene «riparato» rimettendolo a **50 BTN**. Chi ha speso tutto torna a 50 quando vuole | server | alta | [P] |
| M3 | Nel Lunapark (e nella pagina Giochi classica) i pagamenti non arrivano al portafoglio: il server li ascolta solo da chi è nella Lobby 3D. Giostre e cibo sono **gratis** (il saldo torna com'era entro 25 secondi) e i premi dei giochi **non vengono mai pagati**, anche se il gioco scrive «5 gettoni nel vassoio» | telefono e computer | alta | [V] |
| M4 | Il gettone non è legato alla partita: flipper, Pong online, Zona, balilla, F1, biliardo danno il premio anche a chi non ha pagato. Al flipper basta alzare il proprio record di 1 punto ogni 20 secondi: 45 gettoni in 10 partite finte, 0 pagati | server | media-alta | [P] il flipper, [V] il resto |
| M5 | Autoscontri: spinte 3 o 4 macchinine libere, la tua posa supera i 512 caratteri e il server la butta via intera. Gli amici ti vedono fermo; dopo 65 secondi sparisci dalla lista, la tua macchinina sembra libera e il premio salta. Può succedere anche nella Lobby (558 caratteri con cibo in mano, tre ordini e una macchinetta in uso) | telefono e computer | media-alta | [P] le misure, [V] l'effetto |
| M6 | Zona Operativa: cambiando squadra le tue eliminazioni vengono con te, quindi negli ultimi secondi si passa alla squadra che vince e si prende il premio a ogni partita. Chi resta collegato senza giocare vince circa una partita su due grazie ai bot. E tornando dal gioco si è già oltre la porta: si rientra senza gettone | telefono e computer | media | [V], la frequenza [S] |
| M7 | Moto Trial: il traguardo lo dichiara il telefono con un solo messaggio; il server controlla il punto ma non il tempo né la strada fatta. Dieci circuiti in un secondo | server | media | [V] |
| M8 | Porta segreta: il server lascia passare `sd` a chiunque. Un non-admin che manda la posa a mano la apre per tutti. In più lo stato della porta è «uno per persona»: chi arriva dopo può vederla aperta mentre per gli altri è chiusa, o il contrario | telefono e computer | media | [V] |
| M9 | Nel Lunapark le posizioni degli amici arrivano 2 volte al secondo, non 5 (l'app le passa al parco ogni mezzo secondo). Agli autoscontri, a 7,5 m/s, la macchinina dell'amico può essere a qualche metro da dove la vedi: urti e punti contro un fantasma | telefono e computer | media | [V] il meccanismo, [S] l'effetto |
| M10 | Partenze delle giostre, macchinine libere, tiro, pugno e chioschi usano l'orologio di ogni telefono. Con un orologio sbagliato di mezzo minuto le giostre non partono insieme e le macchinine libere restano «di chi ha l'orologio avanti». Il server lascia passare qualsiasi ora fino all'anno 5138, posti che non esistono e macchinine fuori dalla pista | telefono e computer | media-bassa | [V] il meccanismo, [S] l'effetto |
| M11 | Premi del Lunapark decisi da ogni telefono per conto suo, con i dati degli amici vecchi anche di un secondo: agli autoscontri possono vincere in due o nessuno, la coda del calcinculo la possono prendere in due. «Almeno due persone» lo controlla solo il telefono | telefono e computer | media-bassa | [V] |
| M12 | Porta del Lunapark: confermato, `worker.js` non lascia passare `lb`. Ma si nota poco, perché la porta si apre da sola a chiunque arrivi a 60 cm dai vetri: il pulsante non serve | telefono e computer | bassa | [V] |
| M13 | Ogni movimento di una sola persona fa partire verso **tutti** i telefoni collegati l'elenco intero (nome, foto, colori di tutti): 3,2 kB con 8 persone, fino a 5 volte al secondo. Sono 16-26 kB al secondo, 58-94 MB in un'ora di gioco, anche per chi è dentro un altro gioco | telefono (dati) | media-bassa | [P] le grandezze |
| M14 | Cose piccole: premio perso se l'invio alla Lobby fallisce, `payGame` del server mai usata, agganci di prova (`?prova`, `window.lunapark`) nell'app vera, premio del balilla a chi si siede all'ultimo, slot senza freno | — | bassa | [V] |

Il dettaglio è nella sezione «Area 12: soldi, premi, porte e Lunapark», più sotto.

---

## I problemi più importanti dell'Area 11 (verifica delle correzioni dell'Area 10)

**Come leggere quest'area.** Ho riletto le correzioni dell'Area 10 cercando cosa hanno rotto, cosa le prove nuove non coprono e cosa è fatto a metà. **[V]** = verificato leggendo il codice, **[P]** = provato eseguendo (programmi di misura fuori dal repo, con le funzioni vere del gioco e del server), **[S]** = sospetto. **Non ho guardato i giochi su un telefono né su Telegram Desktop.**

**In breve.** Le correzioni tengono: nessuna rompe qualcosa di grave. Le mosse nuove con `?moves=N` reggono anche con le risposte fuori ordine, la mappa nuova del pilota automatico dà gli stessi numeri della vecchia, gli avversari di Ruggine non si fermano più, «Abbandona» arriva al server. I problemi trovati sono ai margini dei limiti nuovi della pista. Gli 8 passi della CI passano al commit `dcc85a3`.

**Produzione.** Su `main` (commit `22b27a6`, versione 1.0.65) i file toccati sono identici a quelli di `staging`.

| # | Problema | Gioco | Dove si sente | Gravità | Stato |
|---|---|---|---|---|---|
| W1 | Il tetto di 150 mila caselle rifiuta quasi ogni pista disegnata con la vista oltre le 650 caselle circa, e lo dice solo dopo il secondo bordo. Il gioco invita ancora ad allontanare la vista e lascia arrivare a 2.000 | Gara | telefono e computer | media | [P] |
| W2 | Tre limiti nuovi li controlla solo il server: una pista accettata dal gioco, giocabile contro l'IA, viene rifiutata alla fine quando si crea la gara online. Con uno spigolo vivo succede in circa 1 pista su 400, con la frase «Bordo disegnato male: chiudi e riapri il gioco», che non aiuta | Gara | telefono e computer | media-bassa | [P] |
| W3 | Una pista disegnata vicino all'angolo della griglia (punti oltre 5 caselle fuori) è accettata dal gioco e rifiutata dal server: «Bordo fuori dalla griglia.» | Gara | telefono e computer | bassa | [P] |
| W4 | Proposta 10.4 a metà: i telefoni scaricano poco (da 421 MB a 6,7 MB nella gara grande a 8), ma il server riscrive ancora tutto lo stato nel suo archivio a ogni scelta, e lo stato cresce fino a 875 kB | Gara | server | bassa | [P] |
| W5 | La mappa in tabelle ha tolto il problema della memoria (da +45 MB a +1 MB) ma non quello del tempo: 0,8 secondi al tetto, uguale a prima. Commento e documento dicono ancora che il tetto serve «per la memoria» | Gara | telefono | bassa | [P] |
| W6 | Proposta 10.12 a metà: le scritte per dispositivo sono cambiate in quattro punti; il tutorial e tre frasi dicono ancora «tocca» e «col dito» su computer | Gara | computer | bassa | [V] |
| W7 | Bordo fitto al minimo ammesso (un punto ogni 0,1): il controllo dura ancora 3 secondi con 5.900 punti, due volte (una in `api.js`, una dentro il blocco della Lobby). Le creazioni rifiutate ora non passano più dal freno | Gara | server | bassa | [P] |
| W8 | Nessuna prova per l'unione delle mosse sul telefono (`merge` in `f1-link.js`), né per una pista passata davvero da `closeBorder` e poi dal server | Gara | prove | media-bassa | [V] |
| W9 | Cose piccole: la prova di Ruggine gira a 30 passi al secondo e il gioco a 60; «30 fotogrammi da fermi» è in realtà metà di quelli dello schermo; `public/gara` e `public/ruggine` restano fuori da `format:check` | tutti e due | — | bassa | [V] |

Il dettaglio è nella sezione «Area 11: verifica delle correzioni dell'Area 10», più sotto.

---

## I problemi più importanti dell'Area 10 (Ruggine 89 e Gara a quadretti)

**Come leggere quest'area.** I due giochi sono arrivati dopo le prime analisi. **Ruggine 89** (`public/ruggine`) gira tutto sul telefono: non usa il server, non ha multigiocatore e non entra in classifica. La **Gara a quadretti** (`public/gara`, sullo schermo «F1 on paper!») usa `f1-server.js`, `public/f1-link.js`, la Lobby e `api.js`. **[V]** = verificato leggendo il codice, **[P]** = provato eseguendo (programmi di misura fuori dal repo e server vero in locale), **[S]** = sospetto. **Non ho guardato i giochi su un telefono né su Telegram Desktop.**

**Produzione.** Su `main` (commit `0ba3a23`, versione 1.0.64) i file dei due giochi, `f1-server.js`, `public/f1-link.js`, `api.js` e `lobby-hub.js` sono identici a quelli di `staging`: tutto quello che segue vale anche in produzione.

| # | Problema | Gioco | Dove si sente | Gravità | Stato |
|---|---|---|---|---|---|
| N1 | «Abbandona la gara» non arriva al server: in `api.js` manca il percorso. Il telefono legge «Gara chiusa.» e chiude, il server non segna l'abbandono. Lo stesso percorso manca per il Biliardo | Gara (e Biliardo) | telefono e computer | media-alta | [P] |
| N2 | A ogni scelta di ogni pilota il server rispedisce a tutti lo stato intero, con tutte le mosse e tutti i percorsi dall'inizio. Pista piccola a 2: 2,4 MB a telefono per gara. Pista grande a 8 auto e 3 giri: fino a 408 MB a telefono | Gara | telefono (dati) e server | media-alta | [P] |
| N3 | Il controllo della pista sul server non mette limiti a coordinate, estremi della linea di partenza e distanza tra i punti. Una richiesta fatta apposta lo tiene occupato per decine di secondi o gli finisce la memoria, e per tutto quel tempo la Lobby è ferma per tutti | Gara | server | media-alta | [P] i tempi, [V] il blocco |
| N4 | Un avversario si ferma per sempre prima di una curva (punti 430-433 del tracciato): succede al 15% delle auto per corsa | Ruggine | telefono e computer | media | [P] |
| N5 | Aperta dal cabinato della Lobby 3D: dopo un secondo e mezzo la Lobby 3D si riapre da sola sotto il gioco (due scene 3D insieme, radio del club accesa). Niente margini di Telegram e niente tasto Indietro | Ruggine | telefono | media | [V], l'effetto [S] |
| N6 | Grafica «Alta» come partenza su ogni telefono, nessun limite ai fotogrammi, e la scena 3D continua a disegnare anche quando si torna a disegnare la pista | Gara | telefono | media | [V], l'effetto [S] |
| N7 | Mini app ridotta a icona in Telegram: il telefono continua a chiedere lo stato, il pilota risulta presente e gli altri aspettano fino a 60 secondi a ogni giro di mosse | Gara | telefono | media-bassa | [V] |
| N8 | Pista regolare ma molto larga (626 mila caselle, dentro i limiti): la mappa del pilota automatico costa 9 secondi e circa 110 MB. Sul server supera la memoria, sul telefono blocca la partita contro l'IA | Gara | telefono e server | media-bassa | [P] |
| N9 | Online il tasto «Centra» porta sull'auto numero 1 e non sulla tua | Gara | telefono e computer | bassa | [V] |
| N10 | L'impostazione generale «Suoni» non vale: i due giochi hanno solo il loro tasto | tutti e due | telefono e computer | bassa | [V] |
| N11 | «È un telefono?» deciso per conto proprio: Ruggine mostra pad e scritte del telefono su un portatile a schermo tattile; la Gara scrive «col dito» e «Tocca» anche su computer | tutti e due | computer | bassa | [V] |
| N12 | Se la grafica 3D non parte non compare nessun messaggio. Ruggine non registra gli errori nel registro di Debug | tutti e due | telefono | bassa | [V] |
| N13 | Prove: Ruggine non ne ha nessuna. Per la Gara non sono provati sul server vero «Abbandona» e i limiti della pista. Nessuno dei due è nei controlli a mano né ha un documento | tutti e due | prove | media | [V] |
| N14 | Cose piccole: sala rimasta in memoria se la pista non si carica, commento «5» con il limite a 20, aggancio di prova sempre acceso in Ruggine, codice di Telegram che non gira più | tutti e due | — | bassa | [V] |

Il dettaglio è nella sezione «Area 10: Ruggine 89 e Gara a quadretti», più sotto.

---

## I problemi più importanti dell'Area 9 (verifica delle correzioni)

**Come leggere quest'area.** Ho riletto le correzioni fatte dopo le aree 1-8 cercando tre cose: cosa hanno rotto, cosa le prove nuove non coprono, cosa è stato fatto a metà. **[V]** = verificato leggendo il codice, **[P]** = provato eseguendo, **[S]** = sospetto da confermare a occhio. **Non ho guardato l'app su un telefono né su Telegram Desktop.** Gli 8 passi della CI passano tutti al commit `5e6e881` (dettaglio nella sezione 9.5).

| # | Problema | Dove si sente | Gravità | Stato |
|---|---|---|---|---|
| V1 | Rinominando «Blackboard» in «Lavagna» è cambiata la chiave del gioco, ma la Lobby 3D cerca ancora quella vecchia: la Lavagna appesa nell'atrio non c'è più e in sala giochi compare un cabinato in più chiamato «lavagna spazio libero». **È anche su `main` (1.0.63)** | telefono e computer | media-alta | [V] |
| V2 | Nella bacheca della 3D il tasto «Entra» di un avviso apre la partita **sotto** la 3D, che resta davanti. Non nasce dalle correzioni, ma ora la pagina sotto è anche spenta (`inert`) | telefono e computer | media | [S] |
| V3 | Un computer con lo schermo tattile viene trattato da telefono. Prima cambiava solo la disposizione; ora cambiano anche scritte, tasto «?» e pagina dei comandi, che mostrano i comandi sbagliati | computer | media-bassa | [V] il meccanismo, [S] l'effetto |
| V4 | Ricerca nella pagina Giochi: «Golf with your gay friends» esce anche cercando «un», «fine», «def» | telefono e computer | bassa | [P] |
| V5 | Flipper: inizio e punteggio mandati mentre il collegamento è aperto ma muto vanno persi (la coda nuova li tiene solo se il collegamento risulta chiuso) | telefono | bassa | [V] |
| V6 | Calcio balilla, stessa persona da due dispositivi: sul secondo la riga di stato dice «Aspetto il posto…» per sempre | telefono e computer | bassa | [V] |
| V7 | Proposta 8.10 fatta a metà: 12 px minimi solo in `app.css`. Restano caratteri da 8 a 11 px in Cinema, Giulio Simulator, Ruggine 89, Golf, Moto Trial e nella barra in alto della 3D sui telefoni stretti | telefono | bassa | [V] |
| V8 | Proposta 8.8 fatta a metà: il Simulator, la Lavagna e tre punti del telefono hanno ancora le frasi vecchie scritte a mano («Accesso richiesto.», «Richiesta non valida.», «Mini App») | telefono e computer | bassa | [V] |
| V9 | Nessuna prova lega i nomi dei giochi tra la pagina Giochi e la Lobby 3D: V1 è passato da tutti gli 8 passi della CI | prove | media | [V] |
| V10 | Proposte 7.3, 7.4 e 7.5 fatte in parte: restano senza prova il posto tenuto 30 secondi nel server vero, il giro dei 25 secondi sul telefono e il riavvio del server al balilla | prove | bassa | [V] |

Il dettaglio è nella sezione «Area 9: verifica delle correzioni», più sotto.

---

## I problemi più importanti dell'Area 8 (esperienza d'uso)

**Come leggere quest'area.** Ho letto le scritte e il codice dei comandi, e ho raccolto con un programma tutte le scritte visibili (1.092) e tutti i messaggi d'errore (353). **Non ho guardato l'app su un telefono né su Telegram Desktop**: quello che il codice mostra o non mostra è **[V]**; come appare davvero è da controllare a occhio. Il codice distingue solo «telefono» e «computer», mai Android da iPhone: le differenze tra i due sono quelle tecniche dell'Area 3.

| # | Problema | Dove si sente | Gravità | Stato |
|---|---|---|---|---|
| U1 | Calcio balilla senza nessuna scritta di stato: non dice se sei seduto, se il lato è pieno, se la partita è in pausa, a chi tocca la pallina | telefono e computer | media | [V] |
| U2 | I messaggi d'errore finiscono sotto la Lobby 3D, che dopo un secondo e mezzo si riapre da sola e li copre. Nella 3D non c'è nemmeno il segno «collegamento perso» | telefono e computer | media | [V] |
| U3 | Comandi che non si possono scoprire: tasti dei flipper, del balilla, dello sgabello, di Pong; e il mouse «agganciato» che si libera con Esc senza che sia scritto | computer | media | [V] |
| U4 | Scritte da tastiera mostrate sul telefono: «PREMI E PER GIOCARE» sui flipper, «Prendi · G», «↑ W», «↓ S» sui tasti dello sgabello | telefono | media | [V] |
| U5 | Comandi del telefono senza nome o spiegazione: i due pad ↕ e 🔍 del balilla, la «Taratura» con numeri grezzi, la zona della leva del flipper non segnata | telefono | media-bassa | [V] |
| U6 | Nomi diversi per la stessa cosa: Settings e Impostazioni, Blackboard e Lavagna, tavolo/sala/stanza/partita/gara, tre modi di dire «non tocca a te» | telefono e computer | media-bassa | [V] |
| U7 | Al balilla su computer Esc libera il mouse ma ti fa anche alzare dal tavolo | computer | media-bassa | [V] |
| U8 | Con la 3D aperta il tasto Tab porta sui tasti della pagina sotto, che non si vedono | computer | bassa | [V] |
| U9 | Inglese rimasto: «Settings», «Debug», «Live», «Blackboard», «DNS unavailable»; messaggi tecnici («WebSocket richiesto.») e generici («Richiesta non valida.») | telefono e computer | bassa | [V] |
| U10 | Caratteri piccoli (288 punti sotto i 12 px, fino a 7 px nel Simulator) e un testo di Informazioni non più vero | telefono e computer | bassa | [V] |

Il dettaglio è nella sezione «Area 8: esperienza d'uso», più sotto.

---

## I problemi più importanti dell'Area 7 (prove)

**Come leggere quest'area.** Ho letto le prove e le ho fatte girare molte volte in condizioni diverse (fuso orario, computer occupato, date particolari, ripetizioni). **[P]** = provato facendole girare. Niente è stato modificato; i programmi che le lanciano sono fuori dal repo.

**In breve:** le prove sono tante e solide: 61 file, circa 2.280 controlli, tutti gli 8 passi passano in circa due minuti e mezzo. In 1.331 esecuzioni ripetute ne è fallita a caso una sola. Il buco vero è quello che non ha prove: il 40% del codice del telefono, quasi tutto 3D.

| # | Problema | Gravità | Stato |
|---|---|---|---|
| T1 | Una prova fallisce a caso circa 2 volte su 100 (`tests/table-rules.test.js`), nel passo «Test principali»: può bloccare una pubblicazione su `main` senza che ci sia un errore | media | [V] [P] |
| T2 | La numerazione di tavoli e sale non ha più prove: erano dentro la parte di Labyrinth | media | [V] |
| T3 | Il 40% del codice del telefono non ha nessuna prova (53 file, 923 KB): tutta la Lobby 3D, le scene 3D e i programmi principali di Biliardo e F1, Acquedotto, Ruggine, la radio | media | [V] |
| T4 | Il collegamento della Lobby non è provato: né il «ping» sul server, né la riapertura sul telefono | media | [V] |
| T5 | Calcio balilla a più giocatori provato solo con collegamenti finti dentro il modulo: mai attraverso il server vero, mai il ripristino dopo una pausa del server | media-bassa | [V] |
| T6 | Lavagna quasi senza prove; fisica del flipper Binotto GT senza prove | media-bassa | [V] |
| T7 | Prove che dipendono dai tempi veri: una ha 10 millisecondi di margine. Oggi reggono anche a computer occupato | bassa | [V] [P] |
| T8 | Due prove a copione unico (253 e 320 controlli in fila): il primo errore nasconde tutti gli altri. Una ha ancora il nome di Labyrinth | bassa | [V] |
| T9 | Le partite complete usano il caso vero: se una fallisce non si può rifare uguale | bassa | [V] |

Il dettaglio è nella sezione «Area 7: prove», più sotto.

---

## I punti più importanti dell'Area 6 (staging contro main)

**Come leggere quest'area.** È un confronto fatto con git tra i due rami, file per file, quindi tutto è **[V]**. Non ho provato niente nell'app. I due rami oggi sono quasi uguali: su 22 file diversi, solo 2 esistono soltanto su `staging` e nessuno soltanto su `main`.

| # | Cosa | Dove | Proposta |
|---|---|---|---|
| S1 | **Ruggine 89 non è solo su staging: è già in produzione.** I sette file sono identici sui due rami e il cabinato è nella sala giochi della Lobby 3D di `main` | `public/ruggine/`, `public/lobby3d/lobby3d.js` | decidere se va bene così (vedi rischio R6) |
| S2 | Lo «Sprint» di F1 è solo su staging, in sette file | `public/gara/` | togliere da staging: dopo, F1 torna identico a `main` |
| S3 | La ripresa del posto al balilla con una connessione nuova è solo su staging, con la sua prova | `balilla-hub.js`, `tests/balilla-bar.test.mjs` | portare su `main` |
| S4 | La rimessa automatica della palla in allenamento guarda solo le aste di chi gioca: solo su staging (una riga) | `public/lobby3d/balilla-rules.js` | portare su `main` |
| S5 | File di Blender: sono tutti su tutti e due i rami, tranne il sorgente dell'auto di F1 | `blender/auto.blend` | portare su `main` |
| S6 | Nella cartella di staging ci sono cose fuori da git: un modello modificato e non salvato, nove copie di sicurezza di Blender | `blender/` | decidere e mettere `*.blend1` tra i file ignorati |
| S7 | File dell'ambiente di prova diversi apposta (prove su GitHub, cancello di pubblicazione, documento) | `.github/`, `scripts/`, `wrangler.jsonc`, `docs/` | portare su `main`, così i file diventano uguali; il documento va prima aggiornato |
| S8 | Numero di versione: 1.0.51 su staging, 1.0.60 su `main`, più i timbri `?v=` che ne discendono | sei file | allineare staging a `main` dopo ogni rilascio |

Il dettaglio è nella sezione «Area 6: staging contro main», più sotto.

---

## I problemi più importanti dell'Area 5 (qualità del codice)

**Come leggere quest'area.** Qui non ci sono errori che l'utente vede: sono cose che rendono il codice più lento da cambiare e più facile da rompere. I numeri vengono da piccoli programmi di misura fatti girare sul repo (fuori dal repo, niente è stato modificato), poi controllati a mano nei punti citati. Il codice misurato: 56 file sul server (479 KB), 128 sul telefono (2.108 KB), 65 file di prove (467 KB).

| # | Problema | Gravità | Stato |
|---|---|---|---|
| Q1 | La Lobby 3D è una sola funzione da 2.026 righe (137 KB) che fa tutto | media | [V] |
| Q2 | I due flipper sono due copie della stessa fisica (77% uguale): ogni correzione va fatta due volte, e già oggi non coincidono | media | [V] |
| Q3 | I collegamenti dei giochi online sono copiati tra F1, Biliardo e Golf, sul telefono e sul server | media | [V] |
| Q4 | Sul server gli errori veri dei giochi vengono mascherati: diventano «409» con il messaggio grezzo e non finiscono nei log | media | [V] |
| Q5 | Codice morto e provvisorio rimasto dentro: computer del balilla, pannello nascosto, taratura provvisoria, pagine e file che nessuno apre | media-bassa | [V] |
| Q6 | Labyrinth è «ritirato» ma è ancora tutto nel repo, con sei file di prove e un passo intero della CI | media-bassa | [V] |
| Q7 | Due modi di scrivere il codice; il controllo di formattazione copre un file su tre | media-bassa | [V] |
| Q8 | Piccoli pezzi ripetuti in decine di file (risposta JSON, lettura dell'utente, memoria del telefono, tocco, vibrazione) | bassa | [V] |
| Q9 | Gli errori dentro i giochi nei riquadri non arrivano ai log; alcuni errori di rete vengono ignorati in silenzio | bassa | [V] |
| Q10 | Piccole incoerenze: lingua dei commenti, codici d'errore, commenti rimasti indietro, un aggancio di prova lasciato acceso | bassa | [V] |

Il dettaglio è nella sezione «Area 5: qualità del codice», più sotto.

---

## I problemi più importanti dell'Area 4 (fisica e regole)

**Come leggere quest'area.** Oltre a leggere il codice l'ho fatto girare: flipper, calcio balilla e biliardo sono codice "puro", quindi li ho simulati con dei piccoli programmi di prova (fuori dal repo, niente è stato modificato). Per questo c'è un segno in più: **[P]** = provato in simulazione. I numeri delle prove sono in fondo alla sezione dell'area.

**In breve:** la fisica regge bene. In circa 5 ore di flipper e balilla simulati e 110.000 colpi di biliardo non è mai uscito un numero non valido, una pallina fuori dal tavolo o una partita che non finisce. I problemi trovati sono casi limite precisi.

| # | Problema | Gravità | Stato |
|---|---|---|---|
| G1 | Snooker: dopo «bianca in buca» la bianca viene rimessa nella D anche se lì c'è già una bilia: restano una dentro l'altra | media | [V] [P] |
| G2 | Flipper Grand Prix: con la leva lasciata a forza zero la pallina resta ferma per sempre sul cancelletto in cima alla corsia | media | [V] [P] |
| G3 | Calcio balilla: una palla ferma che una sola squadra può raggiungere resta lì per sempre se quella squadra non la tocca (nessun limite di possesso) | media-bassa | [V] [P] |
| G4 | Calcio balilla: il 14,5% del campo è irraggiungibile (soprattutto le quattro zone ai lati delle porte): palla rimessa dal foro molto spesso | media-bassa | [V] [P] |
| G5 | Calcio balilla: una palla lenta che supera la riga di porta ma si ferma subito dopo non è gol e viene rimessa | bassa | [V] [P] |
| G6 | Biliardo: un colpo con direzione esattamente «di traverso» (dx = 0) parte in diagonale | bassa | [V] [P], oggi non raggiungibile dal gioco |
| G7 | Flipper, multiball: la pallina che passa sulla rampa urta le palline sul piano sotto di lei | bassa | [V] [P] |
| G8 | Flipper: la fisica crea 8-10 mila oggetti da buttare al secondo | bassa | [V] il codice, [S] quanto pesa |
| G9 | Palla 8: se il colpo arriva senza buca chiamata, la nera vale in qualunque buca | bassa | [V] |
| G10 | 5 birilli: due regole da confrontare con il regolamento | bassa | [S] |

Il dettaglio è nella sezione «Area 4: fisica e regole dei giochi», più sotto.

**Cosa ho letto per intero:** `public/flipper/physics.js`, `public/lobby3d/balilla-rules.js`, `public/biliardo/physics.js`, `public/biliardo/engine.js`. **Solo in parte:** `public/flipper/physics-gt.js` (tavolo e rampe; il resto è la stessa fisica e l'ho provato in simulazione), `public/biliardo/main.js` (solo il ciclo del colpo). **Non letti:** `public/biliardo/ai.js`, `public/lobby3d/balilla-ai.js` (il computer), Golf, Moto Trial, Pong e F1 (non erano nell'elenco).

---

## I problemi più importanti dell'Area 3 (Lobby 3D su telefono)

**Come leggere quest'area.** Ho letto il codice, non ho misurato niente su un telefono. Quindi **[V]** qui vuol dire «il codice fa davvero questo», mentre quanto pesa (fotogrammi al secondo, batteria, megabyte) è una stima segnata **[S]**. Il primo passo consigliato è misurare (proposta 3.1).

| # | Problema | Gravità | Stato |
|---|---|---|---|
| L1 | I due flipper ridipingono il vetro del tabellone 30 volte al secondo e lo rimandano alla scheda grafica, sempre, anche se sei in un'altra sala | alta | [V] il codice, [S] quanto pesa |
| L2 | Nessun limite ai fotogrammi e nessuna pausa da fermi: tutta la scena si ridisegna 60, 90 o 120 volte al secondo | alta | [V] |
| L3 | Troppi oggetti separati, disegnati anche dietro i muri; un personaggio intero per ogni persona collegata, senza tetto | alta | [V] il codice, [S] i numeri |
| L4 | Troppe luci per fotogramma (fino a 12 in sala biliardo); le luci dei flipper sfuggono allo spegnimento per sala | media-alta | [V] |
| L5 | Il film del cinema si scarica e si decodifica ovunque nella Lobby 3D, e già durante lo splash | media | [V] |
| L6 | Su iPhone i volumi "a distanza" non funzionano: radio a tutto volume ovunque, anche in sala cinema sopra il film | media | [V] il codice, [S] da provare su iPhone |
| L7 | Se la grafica 3D non parte: splash di 26 secondi, poi un errore ogni secondo e mezzo, senza modo di passare alla Lobby classica | media | [V] la logica, [S] quanto è frequente |
| L8 | Mini app ridotta a icona in Telegram: la 3D, la radio e il collegamento possono restare accesi | media | [V] manca il codice, [S] il comportamento di Telegram |
| L9 | Nessuna qualità ridotta per i telefoni lenti; sfocatura dietro ogni tasto sopra la scena | media-bassa | [V] il codice, [S] quanto pesa |
| L10 | Memoria: circa 65-70 MB di disegni tenuti in RAM più altrettanti sulla scheda grafica, e restano caricati mentre giochi a un altro gioco 3D | media-bassa | [V] le misure delle tele, [S] il totale |

Il dettaglio è nella sezione «Area 3: Lobby 3D su telefono», più sotto.

**Cosa ho letto per intero:** `public/lobby3d/lobby3d.js`, `textures.js`, `balilla.js`, `balilla-sounds.js`, `public/window-mode.js`, `public/safe-area.js`. **Solo in parte:** `flipper3d.js` (costruzione, comandi, suoni, aggiornamento), `character.js` (come si costruisce un personaggio), `public/radio.js` (parte del club), `public/app.js` (avvio, Telegram, splash), `public/splash/intro.js`, `public/app.css` (margini sicuri). **Non letti:** `flipper-art.js` e `gt-art.js` (i disegni), la fisica dei flipper, `public/biliardo/scene3d.js`, i modelli `.glb` (quanti pezzi e quali texture contengono).

---

## I problemi più importanti dell'Area 2 (multigiocatore)

| # | Problema | Gravità | Dove c'è | Stato |
|---|---|---|---|---|
| A | Le vittorie di Biliardo, F1 e Golf online non arrivano più alla classifica né agli avvisi | alta | solo `staging` | [V] |
| B | F1 e Biliardo: se un giocatore esce a metà, gli altri aspettano un minuto a ogni suo turno fino alla fine, e solo chi ha creato la partita può chiuderla | alta | `staging` e `main` | [V] |
| C | Flipper: il punteggio si perde se il collegamento della Lobby cambia durante la partita (basta guardare una notifica) | media | solo `staging` | [V] |
| D | Calcio balilla: se uno dei due guarda un'altra app per un attimo, perde il posto e il punteggio torna 0-0 per tutti e due | media | `staging` e `main` | [V] |
| E | Sgabelli: dopo essere tornati da un'altra app il telefono ti crede ancora seduto (o con lo sgabello in mano) ma il server no | media | `staging` e `main` | [V] |
| F | Posti del balilla e sgabelli restano occupati da collegamenti "fantasma" | media-bassa | `staging` e `main` | [V] il codice, [S] per quanto tempo |
| G | Calcio balilla: la partita vive solo in memoria, a ogni pubblicazione il punteggio riparte da zero | media-bassa | `staging` e `main` | [V] |
| H | Pong: mentre ti ricolleghi un altro può prenderti il posto e la partita si azzera | bassa | `staging` e `main` | [V] |
| I | Nessun controllo che il collegamento sia davvero vivo: "In diretta" anche quando non lo è, comandi persi in silenzio | bassa | `staging` e `main` | [V] il codice, [S] quanto dura |
| J | F1 e Biliardo: se la rete cade o la sessione scade il gioco resta fermo senza dire niente | bassa | `staging` e `main` | [V] |

Il dettaglio di ognuno è nella sezione «Area 2: multigiocatore», più sotto.

**Aggiornamento del 24 novembre 2026: A e C corretti su `staging`** (modifiche non ancora in un commit).

- **A:** Biliardo, F1 e Golf mandano la chiave interna e segnalano nei log se la Lobby non registra il risultato. Prova nuova: `tests/arcade-result.test.mjs`.
- **C:** l'inizio della partita al flipper è salvato per persona nello spazio della Lobby (chiave `pinballStart:<id>`), non più nel collegamento; un inizio più vecchio di 3 ore non vale. Il telefono tiene in attesa inizio e punteggio se la Lobby è scollegata e li manda appena si ricollega. Prova aggiornata: `tests/pinball-top.test.mjs`.
- Non provato dal vivo su un telefono dentro Telegram.

---

## I 10 problemi più importanti dell'Area 1 (sicurezza e server)

| # | Problema | Gravità | Stato |
|---|---|---|---|
| 1 | Ogni passo nella Lobby 3D fa rispedire a tutti l'intera Lobby, senza limite di frequenza | alta | [V] |
| 2 | Lobby e tavolo possono bloccarsi a vicenda per 30 secondi | alta | [V] il ciclo, [S] quanto spesso |
| 3 | Se Telegram non risponde, i collegati vengono buttati fuori come se non fossero più del gruppo | alta | [V] il meccanismo, [S] quanto spesso |
| 4 | Una sola persona può occupare tutti i posti di collegamento della Lobby o di un tavolo | media | [V] |
| 5 | Il punteggio del flipper è quello che dichiara il telefono | media | [V] |
| 6 | Il controllo sulla grandezza delle richieste si può aggirare | media | [V] il codice, [S] l'effetto su Cloudflare |
| 7 | Lavagna: chiunque cancella qualsiasi lavagna, e non ci sono limiti a lavagne e tratti | media | [V] |
| 8 | Nessun limite alla creazione di sale, tavoli archiviati e sale Cinema | media | [V] |
| 9 | Le classifiche si possono gonfiare o negare | media | [V] |
| 10 | Dati personali mandati a tutti i collegati, e backup in chiaro su Telegram | media-bassa | [V] |

### 1. Ogni passo nella Lobby 3D fa rispedire a tutti l'intera Lobby

- **Dove:** `worker.js:685-752` (messaggio `presence`), `lobby-hub.js:155-171` (`lobbyBroadcast`), `lobby-hub.js:82-148` (`lobbyPayload`), `public/lobby3d/lobby3d.js:1841` (il telefono manda la posizione fino a 5 volte al secondo).
- **Cosa succede:** a ogni messaggio di posizione il server ricostruisce tutta la Lobby. Rilegge l'elenco dei tavoli, **tutti i risultati di sempre** (`lobby-hub.js:133`) e altri sette valori, ricalcola due classifiche e, siccome la posizione è cambiata, spedisce tutto a tutti i collegati: tavoli, 100 messaggi di chat, 30 avvisi, classifiche, sgabelli, persone.
- **Quando:** basta camminare. Con 10 persone che camminano e 20 collegate sono circa 50 ricostruzioni e 1.000 messaggi grandi al secondo. Il server non mette alcun limite, quindi un telefono modificato può mandarne molte di più.
- **Effetto:** Lobby lenta per tutti, consumo di dati sui telefoni, costi Cloudflare che crescono con il numero dei risultati salvati. La stima dei costi è [S].

### 2. Lobby e tavolo possono bloccarsi a vicenda

- **Dove:** `worker.js:293` (tutta la logica dentro `blockConcurrencyWhile`), `worker.js:84-89` e `90-102` (a ogni salvataggio il tavolo chiama la Lobby, se c'è un risultato), `lobby-hub.js:207-210` (la classifica chiama i tavoli finiti), `lobby-hub.js:331-338` (sedersi chiama il tavolo).
- **Cosa succede:** la Lobby, mentre è bloccata, aspetta la risposta del tavolo. Il tavolo, mentre è bloccato, aspetta la risposta della Lobby. Nessuno dei due può ricevere la richiesta dell'altro. Si sblocca solo dopo 30 secondi, quando Cloudflare azzera gli oggetti e tutti i collegati cadono.
- **Quando (caso 1):** qualcuno apre la classifica mentre un tavolo appena finito sta salvando (per esempio chi guarda il risultato, la prossima manche, la rivincita).
- **Quando (caso 2):** qualcuno chiede di sedersi a un tavolo di un torneo già in corso mentre lì si sta muovendo. Dalla seconda manche in poi ogni mossa chiama la Lobby. Il telefono normale non lo propone, ma un membro può farlo apposta e ripeterlo.
- **Da confermare:** quanto spesso capita per caso. La finestra è di pochi centesimi di secondo per richiesta.

### 3. Se Telegram non risponde, i collegati vengono buttati fuori

- **Dove:** `worker.js:216-242` (`guardSockets`, riga 232), `worker.js:621`, `auth.js:17-41`.
- **Cosa succede:** `memberAccess` risponde `null` quando Telegram non risponde, va in errore o chiede di rallentare. Per le richieste normali questo diventa "verifica temporaneamente non disponibile". Per i collegamenti in diretta invece `null` è trattato come "non sei del gruppo": collegamento chiuso con codice 4003.
- **Aggravanti:** il controllo gira a **ogni** messaggio ricevuto, per tutti i collegati. Non c'è nulla che eviti domande doppie a Telegram mentre una è già in corso. La memoria dura 60 secondi e scade per tutti quasi insieme.
- **Quando:** durante una partita a calcio balilla arrivano decine di messaggi al secondo. Allo scadere dei 60 secondi ognuno fa partire le sue domande a Telegram. Se Telegram ne rifiuta una, quella persona cade. Inoltre ogni messaggio aspetta Telegram (fino a 5 secondi) prima di essere eseguito.
- **Da confermare:** che Telegram rifiuti davvero in condizioni normali.

### 4. Una sola persona può occupare tutti i collegamenti

- **Dove:** `lobby-hub.js:243` (120 per la Lobby), `worker.js:342` (60 per tavolo), `cinema-server.js:204` (120 per il Cinema), `blackboard-server.js:123-124` (nessun limite).
- **Cosa succede:** il tetto è sul totale, non per persona.
- **Quando:** un membro apre 120 collegamenti alla Lobby e nessun altro entra. Senza Lobby non funzionano chat, presenze, Lobby 3D e calcio balilla. Su un tavolo, 60 spettatori finti impediscono ai giocatori stessi di collegarsi, perché giocatori e spettatori dividono lo stesso tetto.

### 5. Il punteggio del flipper è quello che dichiara il telefono

- **Dove:** `worker.js:673-679`, `club-pinball.js:9-26`.
- **Cosa succede:** il server accetta qualsiasi numero intero fino a 50 milioni. L'unico freno è uno ogni 20 secondi per collegamento.
- **Quando:** un membro manda `{"type":"pinball-score","score":50000000}` e resta primo per sempre. Non esiste un modo per togliere un punteggio.

### 6. Il controllo sulla grandezza delle richieste si può aggirare

- **Dove:** `worker.js:288-292` (guarda solo l'intestazione `Content-Length`), `lobby-hub.js:283` (`req.json()` senza limite, dentro il blocco della Lobby), `api.js:183`, `api.js:213`, `worker.js:412-413` (leggono tutto e controllano dopo).
- **Cosa succede:** se la richiesta arriva senza `Content-Length`, il controllo passa e il server legge tutto in memoria.
- **Quando:** un membro manda un messaggio di chat enorme a pezzi. La Lobby prova a leggerlo mentre è bloccata, finisce la memoria e cade per tutti.
- **Da confermare:** se Cloudflare aggiunge sempre `Content-Length` prima di consegnare la richiesta.

### 7. Lavagna: chiunque cancella qualsiasi lavagna

- **Dove:** `blackboard-server.js:357-361` e `305-322` (elimina), `99-117` (crea), `395-411` (tratti).
- **Cosa succede:**
  - Chi è dentro una lavagna può eliminarla con tutti i disegni, anche se non l'ha aperta. La colonna `owner` esiste ma non viene controllata. Vale anche per la lavagna 1, che poi non si ricrea più.
  - Nessun limite al numero di lavagne che una persona apre.
  - Nessun limite al numero di tratti né alla frequenza. Chi entra dopo deve ricevere tutta la storia.
- **Quando:** vandalismo di un membro, oppure un telefono che manda tratti in automatico.

### 8. Nessun limite alla creazione di sale, tavoli archiviati e sale Cinema

- **Dove:** `lobby-hub.js:396` (le sale arcade saltano la regola "un tavolo per gioco"), `lobby-hub.js:84` (i tavoli archiviati di tutti vanno a tutti), `worker.js:479-500` (archiviare), `cinema-server.js:310-322` (sale Cinema), `cinema-server.js:375-394` (lista condivisa).
- **Cosa succede:**
  - Sale di Pong, Golf, F1, Biliardo e Moto Trial senza limite e senza freno. Ognuna aggiunge un avviso nella campanella, che ne tiene solo 30.
  - Crea e archivia si può ripetere all'infinito. I tavoli archiviati non scadono mai e finiscono nel pacchetto spedito a tutti (vedi problema 1).
  - Un membro può aprire tutte le 24 sale Cinema in pochi secondi. Restano occupate un'ora.
  - Chiunque può svuotare la lista condivisa dei canali Cinema.

### 9. Le classifiche si possono gonfiare o negare

- **Dove:** `worker.js:584-595` (`/finish`), `worker.js:479-482` (`/delete`), `leaderboard.js`, `public/arcade/number-connect-rules.js:46-47`.
- **Cosa succede:**
  - Chi sta perdendo può chiudere o eliminare il tavolo. La partita finisce senza vincitore e l'altro non prende la vittoria.
  - Due persone d'accordo (o una con due account nel gruppo) possono farsi vittorie a ripetizione. Un Forza 4 si vince in 7 mosse e non c'è freno.
  - Number Connect: il bonus "combo" raddoppia i punti se il ritardo tra due mosse è sotto i 3 secondi, ma il ritardo lo dichiara il telefono.
  - La classifica contro il computer conta ogni vittoria, quindi si può far giocare un programma.

### 10. Dati personali mandati a tutti, backup in chiaro

- **Dove:** `lobby-hub.js:107-108` con `api.js:129`, `lobby-hub.js:84`, `backup.js:82-93` e `135-147`, `api.js:44-55`, `api.js:108`.
- **Cosa succede:**
  - A ogni collegato arrivano, per ogni persona online: numero identificativo Telegram, nome utente, foto e scadenza della sessione. Per disegnare la Lobby bastano nome e foto.
  - Il backup settimanale va in una chat Telegram come file leggibile: chat, identificativi, nomi, preferenze.
  - Non c'è modo di togliere i dati di chi lascia il gruppo (classifiche, flipper, chat recente).
  - La sessione di 12 ore si rinnova senza fine. Chi ruba un gettone lo tiene valido finché la vittima resta nel gruppo.

---

## Area 1: sicurezza e server

### 1.1 Accesso riservato e sessioni

**Controlli che ho trovato corretti [V]**

- Firma dei dati di Telegram, con scadenza a 5 minuti e rifiuto delle chiavi doppie (`auth.js:71-109`).
- Confronti a tempo costante (`auth.js:8-13`).
- Appartenenza al gruppo verificata a ogni richiesta `/api/`, con errore distinto se Telegram non risponde (`api.js:104-107`).
- Le intestazioni fidate (`X-Checkmate-User`, `X-Access-Tag`, `X-Session-Expires`) vengono sempre riscritte dal server: il telefono non può fingersi un altro (`api.js:128-132`).
- Controllo dell'origine sulle richieste del browser (`api.js:92-93`).
- Percorsi di amministrazione dietro `ADMIN_TOKEN` di almeno 24 caratteri (`api.js:60-80`).
- Webhook del bot con il suo segreto, configurazione spenta per default (`telegram-bot.js:23-31`, `56-60`).
- I percorsi interni (`/backup/import`, `/lobby/result`, `/notices/queue`, `/init`) oggi non sono raggiungibili da fuori: ho controllato tutte le strade di `api.js`.

**Problemi**

| Dove | Cosa succede | Quando | Gravità |
|---|---|---|---|
| `worker.js:252-266`, `lobby-hub.js:304`, `turn-notices.js:266` | I percorsi interni sono protetti solo dal fatto che `api.js` non li espone. Dentro l'oggetto non c'è alcun controllo. [V] | Un errore futuro in una riga di `api.js` esporrebbe ripristino dei backup e scrittura delle classifiche | media (rischio futuro) |
| `api.js:108`, `auth.js:110-131` | La sessione si rinnova senza durata massima. [V] | Gettone rubato: resta valido finché la vittima è nel gruppo | bassa |
| `wrangler.jsonc:17-25` | Staging usa lo stesso bot. Se usa anche lo stesso `BOT_TOKEN`, un gettone creato in staging vale in produzione. [S] | Un errore nel codice di prova che rilascia sessioni varrebbe anche in produzione | bassa |
| `staging-worker.js` | File non usato: `wrangler.jsonc` pubblica `worker.js` anche in staging. Il commento dice il contrario. [V] | Confonde chi legge | bassa |
| `api.js:95` | Staging dichiara versione 1.0.51, main 1.0.57. [V] | Solo informativo | bassa |
| `worker.js:604-606`, `golf-server.js:68`, `f1-server.js:374-376`, `biliardo-server.js:280-282`, `cinema-server.js:395` | Il testo dell'errore interno viene mandato al telefono. [V] | Un errore di programma mostra dettagli interni | bassa |
| `auth.js:18`, `simulator/server.js:19` | Numero del gruppo scritto nel codice come valore di riserva. [V] | Non è un segreto, ma è in due punti | bassa |

### 1.2 Collegamento in diretta della Lobby

Controlli corretti [V]: messaggi oltre 512 caratteri scartati (`worker.js:647`), posizione e colori del personaggio ripuliti campo per campo (`worker.js:694-750`), stazione radio accettata solo se ha la forma giusta (`worker.js:655-660`).

| Dove | Cosa succede | Quando | Gravità |
|---|---|---|---|
| `worker.js:685-752` | Vedi problema 1. [V] | Camminando nella Lobby 3D | alta |
| `worker.js:216-242`, `621` | Vedi problema 3. [V] | Telegram lento o che rifiuta | alta |
| `lobby-hub.js:243` | Vedi problema 4. [V] | Un membro apre molti collegamenti | media |
| `worker.js:673-679` | Vedi problema 5. [V] | Punteggio flipper inventato | media |
| `worker.js:663-666`, `club-pinball.js:15-16` | I freni di radio, volume e flipper sono per collegamento, non per persona. [V] | Con più collegamenti si aggirano | bassa |
| `club-stools.js:16`, `21` | La vicinanza allo sgabello si calcola sulla posizione che il telefono dichiara. [V] | Un telefono modificato sposta qualsiasi sgabello o resta seduto per bloccarlo | bassa |
| `worker.js:623`, `751` | Il server legge i dati del collegamento, aspetta, poi li riscrive. Due messaggi ravvicinati potrebbero sovrascriversi. [S] | Sgabello prenotato che si perde | bassa |

### 1.3 Calcio balilla

Controlli corretti [V]: comandi delle aste limitati (`balilla-rules.js:128-136`), regolazioni del tavolo limitate e solo in allenamento (`balilla-rules.js:25-39`, `balilla-hub.js:236`), solo chi è seduto comanda, rimessa solo a chi tocca.

| Dove | Cosa succede | Quando | Gravità |
|---|---|---|---|
| `balilla-hub.js:183-190`, `151-153` | Chiunque guardi può dichiarare "sto giocando sul telefono" e il tavolo risulta occupato per tutti, senza scadenza. [V] | Un membro blocca il tavolo finché resta collegato | bassa |
| `balilla-hub.js:267-279` | Chi è seduto può azzerare il punteggio in qualsiasi momento. [V] | Probabilmente voluto; chi perde può azzerare | bassa |
| `balilla-hub.js:290-322` | Con una persona seduta al tavolo del bar il timer gira 30 volte al secondo senza fine. L'oggetto Lobby non va mai a riposo. [V] | Qualcuno resta seduto e fermo: costo continuo | bassa |
| `balilla-hub.js:98-107` | Punteggio e campo sono solo in memoria. [V] | A ogni pubblicazione la partita in corso riparte da zero | bassa |
| `worker.js:621`, `649` | Ogni comando delle aste passa prima dal controllo con Telegram (problema 3). [V] | Scatti nel gioco allo scadere dei 60 secondi | media |

### 1.4 Tavoli da gioco

Controlli corretti [V]: mosse rifatte sul server per tutti i giochi, turno verificato, numero di revisione contro le richieste doppie, ogni giocatore riceve solo le proprie carte (ho controllato le viste di UNO, Scopa, Briscola, Scarabeo e Battaglia navale con uno spettatore), il gettone del tavolo non arriva mai agli altri.

| Dove | Cosa succede | Quando | Gravità |
|---|---|---|---|
| `worker.js:293`, `84-102` | Vedi problema 2. [V] | Classifica o richiesta di posto mentre il tavolo salva | alta |
| `worker.js:342` | Vedi problema 4. [V] | 60 spettatori finti | media |
| `worker.js:479-482`, `584-595` | Vedi problema 9. [V] | Chi perde chiude o elimina | media |
| `worker.js:389-393` | Ogni lettura dello stato di un tavolo finito scrive, aumenta la revisione e rispedisce a tutti. [V] | Chiunque del gruppo, anche non giocatore, può ripeterla a raffica | bassa |
| `lobby-hub.js:200-215` | Per effetto della riga sopra, la classifica richiede di nuovo i risultati allo stesso tavolo a ogni apertura. [V] | Lavoro sprecato e più occasioni per il problema 2 | bassa |

### 1.5 Lobby: chat, creazione, classifiche

Controlli corretti [V]: chat da 1 a 500 caratteri con un messaggio ogni 1,5 secondi e solo se collegati (`lobby-hub.js:346-354`), Number Connect rigiocato sul server mossa per mossa (`lobby-hub.js:284-303`), regola "un tavolo per gioco" applicata dentro il blocco, senza corse.

| Dove | Cosa succede | Quando | Gravità |
|---|---|---|---|
| `lobby-hub.js:283` | Vedi problema 6. [V] | Richiesta enorme senza `Content-Length` | media |
| `lobby-hub.js:396`, `84` | Vedi problema 8. [V] | Sale e tavoli archiviati senza limite | media |
| `lobby-hub.js:133`, `307` | I risultati non si cancellano mai e vengono riletti tutti a ogni invio della Lobby. [V] | Il costo cresce con ogni partita giocata | media |
| `lobby-hub.js:366`, `213` | Chiavi `chatlimit:` e `migrated:` mai cancellate. [V] | Crescita lenta dello spazio | bassa |
| `number-connect-rules.js:46-47` | Vedi problema 9. [V] | Bonus combo dichiarato dal telefono | bassa |
| `api.js:215`, `lobby-hub.js:432-460` | La pista di F1 (fino a 400 kB) viene letta e controllata mentre la Lobby è bloccata. [S] | Piste al limite spedite a ripetizione rallentano la Lobby | bassa |

### 1.6 Sale arcade (Pong, Golf, F1, Biliardo, Moto Trial, Labyrinth)

Controlli corretti [V]: Biliardo e F1 rifanno ogni colpo e ogni mossa sul server, la pista di F1 è ricontrollata, i colpi hanno limiti numerici, Pong e Moto Trial hanno un freno sui messaggi, Labyrinth ne accetta 32 al secondo.

| Dove | Cosa succede | Quando | Gravità |
|---|---|---|---|
| `f1-server.js:352-358`, `biliardo-server.js:258-263` | Finché si aspetta, un ospite appena entrato può chiudere la sala di chi l'ha creata. [V] | Dispetto prima della partenza | bassa |
| `moto-trial-server.js:132-140` | L'arrivo al traguardo lo dichiara il telefono; il server controlla solo che la posizione sia vicina. [V] | Campagna completata senza guidare. Non c'è classifica | bassa |
| `labyrinth-server.js:27` | Eliminando una spedizione il server svuota lo spazio e subito dopo riscrive lo stato. [V] | Le spedizioni eliminate restano salvate per sempre | bassa |
| `golf-server.js:13-16`, `f1-server.js:289-297`, `biliardo-server.js:211-216`, `pong-server.js:30-33` | Le sale chiamano la Lobby mentre sono bloccate. [V] | Se la Lobby è lenta o ferma (problemi 1 e 2), si fermano anche le partite | media |

### 1.7 Lavagna e Pictionary

| Dove | Cosa succede | Quando | Gravità |
|---|---|---|---|
| `blackboard-server.js:357-361`, `305-322` | Vedi problema 7. [V] | Un membro elimina le lavagne altrui | media |
| `blackboard-server.js:99-117` | Lavagne senza limite. [V] | Un telefono ne crea migliaia | media |
| `blackboard-server.js:395-411`, `164-175` | Tratti senza limite né freno. [V] | Lavagna lentissima da aprire | media |
| `blackboard-server.js:123-124` | Nessun tetto ai collegamenti. [V] | Vedi problema 4 | bassa |
| `blackboard-server.js:295-302` | Tentativi di Pictionary senza freno; le parole sono 64. [V] | Un programma le prova tutte in un secondo | bassa |

### 1.8 Cinema

Controlli corretti [V]: i file di Telegram si vedono solo dalla sala dove sono in proiezione (`cinema-server.js:225-229`), tipo di file verificato dai primi byte (`cinema-media.js:9-19`), solo indirizzi `https` (`cinema-server.js:29-35`), comandi riservati a chi ha aperto la sala (chiudere, spegnere, saltare).

| Dove | Cosa succede | Quando | Gravità |
|---|---|---|---|
| `cinema-server.js:310-322`, `375-394` | Vedi problema 8. [V] | Sale tutte occupate, lista condivisa svuotata | media |
| `cinema-server.js:347-354` | Chiunque in sala può mettere come canale un indirizzo qualsiasi. I telefoni degli altri lo aprono. [V] | Un membro vede gli indirizzi di rete di chi è in sala | bassa |
| `cinema-server.js:362-374` | Pausa e salto senza freno; ogni comando salva e rispedisce a tutti. [V] | Un telefono che li manda a raffica | bassa |
| `cinema-youtube.js:135-141` | 6 ricerche al minuto a testa, ma la quota giornaliera di YouTube basta per circa 100 ricerche in tutto. [V] il limite, [S] la quota | Una persona la esaurisce in 20 minuti | bassa |
| `worker.js:270-273`, `cinema-telegram.js:92-96` | Lo scaricamento da Telegram (fino a circa 23 secondi) avviene con l'oggetto bloccato; il tetto è 30 secondi. [S] | File grandi con Telegram lento | bassa |

### 1.9 Avvisi dei turni e bot

Controlli corretti [V]: un solo messaggio per turno, ore di silenzio, verifica che il turno sia ancora quello, gli avvisi si accendono dall'app solo dopo aver avviato il bot.

| Dove | Cosa succede | Quando | Gravità |
|---|---|---|---|
| `turn-notices.js:341-359` | L'avviso viene tolto dalla coda prima dell'invio. [V] | Se Telegram rifiuta in quel momento, l'avviso è perso | bassa |
| `telegram-bot.js:101` | Se l'invio del pulsante fallisce il server risponde con errore, e Telegram riprova più volte. [V] | Persona che ha bloccato il bot: richieste ripetute | bassa |
| `turn-notices.js:293`, `noticeText` | Il nome dell'avversario nel messaggio del bot è il nome Telegram scelto dalla persona. [V] | Un nome scritto apposta finisce nei messaggi del bot ad altri | bassa |

### 1.10 Backup e amministrazione

| Dove | Cosa succede | Quando | Gravità |
|---|---|---|---|
| `backup.js:82-93`, `135-147` | Vedi problema 10. [V] | Ogni lunedì, se `BACKUP_CHAT_ID` è impostato | media-bassa |
| `backup.js:64-71` | Il ripristino svuota tutto e poi riscrive a gruppi di 100. [V] | Se si interrompe a metà, l'oggetto resta mezzo vuoto | bassa |
| `backup.js:113-122` | Una chiamata per ogni tavolo, una dopo l'altra. [S] | Con molti tavoli si può superare il tetto di chiamate di Cloudflare; finiscono in `failed` | bassa |

### 1.11 Dati personali e spazio occupato

| Dato | Dove | Chi lo vede | Per quanto |
|---|---|---|---|
| Identificativo Telegram, nome utente, foto, scadenza sessione | `lobby-hub.js:107-108` | tutti i collegati | finché online |
| Identificativo e nome nelle classifiche | chiavi `result:`, `pinballTop`, `number-connect:` | tutti | per sempre |
| Chat (identificativo, nome, foto, testo) | chiave `chat` | tutti | ultimi 100 messaggi |
| Tavoli archiviati con i giocatori | `lobby-hub.js:84` | tutti, non solo i giocatori | per sempre |
| Errori del telefono con identificativo | `api.js:44-55` | chi vede i log di Cloudflare | secondo Cloudflare |
| Tutto quanto sopra | backup | la chat Telegram del backup | per sempre |

---

## Area 2: multigiocatore

Come sono fatti i giochi online, in breve:

| Gioco | Dove gira la partita | Come arriva al telefono |
|---|---|---|
| Calcio balilla | dentro l'oggetto della Lobby, solo in memoria, 30 aggiornamenti al secondo | collegamento in diretta della Lobby |
| Pong | un oggetto per sala, salvato a ogni punto | collegamento in diretta suo |
| F1 on paper!, Biliardo | un oggetto per partita, salvato a ogni mossa | il telefono chiede lo stato ogni 0,9 secondi |
| Sgabelli, flipper, pose nella Lobby 3D | dentro il collegamento della Lobby (dati legati al singolo collegamento) | collegamento in diretta della Lobby |

Molti problemi qui sotto hanno la stessa radice: **posto al balilla, sgabello e inizio della partita al flipper sono legati al singolo collegamento, e il telefono apre un collegamento nuovo ogni volta che torna in primo piano** (`public/app.js:507` chiama `connectLobby()`, che in `public/app.js:402-403` chiude il vecchio e ne apre uno nuovo).

### 2.1 Risultati verso la Lobby

**A. Le vittorie di Biliardo, F1 e Golf non arrivano più alla Lobby** — alta, [V], solo `staging`

- **Dove:** `worker-shared.js:26-31` (`/lobby/result` è tra i percorsi interni), `worker.js:313-314` (senza chiave interna risponde 404), `biliardo-server.js:211-216` e `:223-224`, `f1-server.js:289-297` e `:309-310`, `golf-server.js:27` (chiamano `/lobby/result` senza la chiave e non guardano la risposta).
- **Cosa succede:** il commit del gruppo 3 ha protetto `/lobby/result` con la chiave interna. I tavoli (`worker.js:126-133`) e Labyrinth (`labyrinth-server.js:14`) la mandano; Biliardo, F1 e Golf no. La Lobby risponde "non trovato" e il risultato si perde: niente riga in classifica, niente avviso «🏆 … vince».
- **Quando:** a ogni partita online di Biliardo, F1 o Golf che finisce con un vincitore, su `staging`.
- **Perché non si recupera:** il recupero dei risultati persi (`lobby-hub.js:261-267`) guarda solo i tavoli, non le sale arcade.
- **Nota:** `tests/abuse-limits.test.mjs` controlla che il percorso sia protetto, ma nessuna prova controlla che una vittoria di Biliardo o F1 arrivi davvero in classifica.

### 2.2 F1 on paper! e Biliardo

**B. Un giocatore che esce a metà blocca il ritmo per tutti** — alta, [V], `staging` e `main`

- **Dove, F1:** `f1-server.js:15` (un minuto per mossa), `:232` (a ogni giro riparte un minuto intero), `:172` (il conto dei giri "senza nessuno" si azzera se anche uno solo ha scelto), `:224` (la gara si chiude da sola solo se per 3 giri non sceglie nessuno), `:132-133` (dopo la partenza non si può uscire), `:355-356` (in gara la chiude solo chi l'ha creata).
- **Dove, Biliardo:** `biliardo-server.js:14` (un minuto a colpo), `:166-167` (il conto dei colpi automatici si azzera a ogni colpo di una persona), `:176`, `:80-81`, `:260-261`.
- **Cosa succede:** chi esce viene guidato dal pilota automatico, ma solo allo scadere del minuto, ogni volta. Finché almeno una persona gioca, la partita non viene mai considerata abbandonata.
- **Quando, F1:** 4 piloti, uno chiude Telegram al terzo giro. Gli altri tre scelgono in pochi secondi, poi aspettano il resto del minuto. Una gara da 40 giri di mosse dura 40 minuti. Se chi è uscito è il creatore, nessuno può chiuderla.
- **Quando, Biliardo:** uno contro uno, l'avversario esce. Dopo ogni tuo colpo aspetti un minuto per il suo; se il pilota automatico imbuca e resta al tavolo, un altro minuto per ogni colpo. Il pilota automatico può anche vincere, e la vittoria va a chi se n'è andato.
- **Aggrava:** aprire dalla Lobby una partita in attesa ti fa entrare come giocatore (`public/f1-link.js:74-78`, `public/biliardo-link.js:67-71`) e a posti pieni si parte da soli (`f1-server.js:364`, `biliardo-server.js:269`). Chi voleva solo dare un'occhiata diventa un pilota che poi se ne va.

**J. Rete caduta o sessione scaduta: il gioco resta fermo senza dire niente** — bassa, [V], `staging` e `main`

- **Dove:** `public/f1-link.js:60-61`, `public/biliardo-link.js:53-54`.
- **Cosa succede:** quando la richiesta di stato fallisce, il telefono reagisce solo a "partita chiusa" (404). Tutti gli altri errori vengono ignorati: il tavolo resta com'era, il conto alla rovescia continua con l'orologio del telefono, nessun messaggio.
- **Quando:** in galleria, o dopo essere stati tolti dal gruppo.

**Altro, gravità bassa** [V]

- In sala d'attesa qualunque ospite può chiudere (cancellare) la partita di un altro, non solo uscirne: `f1-server.js:353-357`, `biliardo-server.js:259-262`. Il gioco agli ospiti mostra solo «Esci» (`public/gara/main.js:868`), quindi serve una richiesta fatta a mano.
- Se la Lobby non conferma la rimozione, la sveglia della partita finita va in errore (`biliardo-server.js:227-231`, `f1-server.js:313-318`). **[S]** Dopo i tentativi di Cloudflare la partita potrebbe restare per sempre nell'elenco.
- F1: se rifare una mossa sul telefono dà errore, l'errore viene solo scritto nella console (`public/gara/main.js:862`) e la gara su quel telefono resta indietro, senza ripartire dall'inizio. **[S]** Non ho trovato un caso che lo provochi.
- Cose che funzionano bene: il telefono che ha perso più mosse salta allo stato del server senza animarle tutte (`public/gara/main.js:789`, `public/biliardo/main.js:756`); il server rifà ogni colpo e ogni mossa, quindi i telefoni non possono divergere a lungo.

### 2.3 Flipper

**C. Punteggio perso se il collegamento cambia durante la partita** — media, [V], solo `staging`

- **Dove:** `club-pinball.js:16-20` e `:29-30` (l'inizio della partita è scritto nel collegamento, e senza inizio il punteggio è rifiutato), `lobby-hub.js:316-327` (un collegamento nuovo nasce vuoto), `public/app.js:507` e `:402-403` (collegamento nuovo a ogni ritorno in primo piano), `public/lobby3d/flipper3d.js:505-509` (l'inizio si annuncia una volta sola, quando ti metti al flipper), `public/app.js:83` (inizio e punteggio partono solo se in quel momento il collegamento è aperto, senza riprovare).
- **Cosa succede:** il controllo contro i punteggi inventati (gruppo 1) si fida dell'ora d'inizio salvata nel collegamento. Se il collegamento viene sostituito a metà partita, quello nuovo non ha nessun inizio e il punteggio finale viene scartato in silenzio. Il display del flipper ti dice comunque la posizione in classifica, perché la calcola da solo (`flipper3d.js:786-792`).
- **Quando:** partita da 8 minuti; a metà abbassi la tendina delle notifiche per due secondi. Oppure il collegamento cade e si riapre dopo 4 secondi. Oppure ti metti al flipper proprio mentre si sta ricollegando.

### 2.4 Calcio balilla

**D. Un attimo in un'altra app: posto perso e punteggio a zero** — media, [V], `staging` e `main`

- **Dove:** `public/app.js:507` (app nascosta: `sendPresence(true)`), `worker.js:782-786` (il server ti toglie dal club e chiama `balilla.leave`), `balilla-hub.js:344-364` (`leave`), `balilla-hub.js:300-306` (`updateBar`: con una sola persona seduta il tavolo passa in allenamento e il punteggio diventa 0-0), `public/lobby3d/balilla.js:407` (online si gioca sempre in modalità "bar").
- **Cosa succede:** basta che uno dei due nasconda l'app per un momento. Il server lo fa alzare, l'altro resta da solo, il tavolo passa in allenamento e il punteggio si azzera. Al ritorno il telefono apre un collegamento nuovo e si risiede da solo, ma solo dopo 3-6 secondi (`balilla.js:736-741`: chiede lo stato ogni 3 secondi e si risiede al giro dopo).
- **Quando:** siete 7 a 6, l'avversario riceve una chiamata o guarda una notifica. Tornate 0-0.
- **In più:** in quei secondi il telefono si crede ancora seduto (usa l'ultimo stato ricevuto, `balilla.js:406`), muove le aste sullo schermo (`balilla.js:611-616`) e manda comandi che il server ignora (`balilla-hub.js:161-163`).
- **Costo:** ogni ritorno in primo piano di chiunque fa due invii completi della Lobby a tutti, uno per il collegamento chiuso (`worker.js:867`) e uno per quello nuovo (`lobby-hub.js:328`).

**G. La partita vive solo in memoria** — media-bassa, [V], `staging` e `main`

- **Dove:** `balilla-hub.js:98-108` (campo e punteggio sono variabili dell'oggetto), `:110-132` (`restore` rimette le persone ai loro posti, ma con un campo nuovo, `:124-127`).
- **Quando:** a ogni pubblicazione su Cloudflare (su `staging` a ogni push) o riavvio dell'oggetto Lobby: punteggio e partite vinte ripartono da zero.

**F. Posto occupato da un collegamento fantasma** — media-bassa, [V] il codice, [S] per quanto tempo, `staging` e `main`

- **Dove:** `balilla-hub.js:148-150` (chi è seduto: nessun controllo su quando si è fatto sentire l'ultima volta), `:154-157` (il controllo dei 15 secondi c'è solo per "gioco sul telefono").
- **Cosa succede:** se un telefono sparisce senza chiudere il collegamento (galleria, batteria), il suo lato resta «Lato occupato» finché Cloudflare non si accorge che il collegamento è morto. La stessa persona, tornando, si riprende il posto (`:205-219`); gli altri no. Il telefono manda già un segnale ogni 3 secondi (`member.seenAt`, `:169`), ma per i posti non viene usato.
- **Anche:** chi resta seduto senza giocare tiene il posto per sempre; dopo 5 minuti il tavolo si ferma (`:318-321`) ma il posto no.

**Altro, gravità bassa** [V]

- Se la stessa persona si siede da un secondo dispositivo su un lato diverso, il primo dispositivo viene tolto dal tavolo senza passare da `leave` (`balilla-hub.js:205-219`): il timer non si ferma e le aste non vengono bloccate.
- Il calcio balilla gira dentro l'oggetto della Lobby: quando la Lobby ha molto da fare (invii completi, molte persone che camminano) gli aggiornamenti del tavolo possono arrivare a scatti. **[S]** Da misurare con più persone collegate.

### 2.5 Sgabelli e Lobby 3D

**E. Dopo un attimo in un'altra app, telefono e server non sono più d'accordo sullo sgabello** — media, [V], `staging` e `main`

- **Dove:** `worker.js:783-784` (app nascosta: il server cancella la tua prenotazione dello sgabello), `public/app.js:402` (il vecchio collegamento viene chiuso con `onclose=null`, quindi `stoolDisconnected` di `public/app.js:407` e `public/lobby3d/lobby3d.js:2034` non parte), `club-stools.js:19` (chi non ha la prenotazione riceve "no"), `lobby3d.js:549-552` (al "no" il telefono non cambia niente).
- **Quando, seduto:** sei sullo sgabello 3, guardi una notifica, torni. Sul tuo schermo sei ancora seduto, per il server lo sgabello è libero: un altro può sedersi sullo stesso sgabello. Quando ti alzi, l'altezza che avevi regolato non viene salvata.
- **Quando, con lo sgabello in mano:** al ritorno il telefono crede di portarlo ancora, ma ogni tentativo di posarlo viene rifiutato. Resti con lo sgabello in mano finché non esci dalla Lobby 3D (`lobby3d.js:1984-1985`).

**F (sgabelli). Sgabello bloccato da un collegamento fantasma** — media-bassa, [V] il codice, [S] per quanto tempo

- **Dove:** `club-stools.js:12-15` (occupato se un collegamento qualsiasi ha la prenotazione: non guarda `seen`), `lobby-hub.js:126` (invece l'elenco delle persone nasconde chi tace da 65 secondi), `socket-limits.js:25` (i collegamenti vecchi della stessa persona si chiudono solo dal terzo in poi).
- **Quando:** il telefono perde la rete mentre sei seduto. Tu sparisci dalla sala dopo 65 secondi, ma lo sgabello resta inutilizzabile per tutti, e anche per te quando torni con un collegamento nuovo.

**I. Nessun controllo che il collegamento sia vivo** — bassa, [V] il codice, [S] quanto dura

- **Dove:** `public/app.js:759` (un segnale ogni 25 secondi, ma senza aspettare risposta), `public/app.js:81-83` e `:724` (si scrive se il collegamento "risulta" aperto).
- **Cosa succede:** quando la rete cambia (Wi-Fi → dati) il collegamento può restare "aperto" per il browser anche se è morto. La Lobby dice «● In diretta», comandi e posizioni vanno persi, e il ricollegamento parte solo quando il browser se ne accorge.

**Altro, gravità bassa** [V]

- Cabinati: chi guarda una partita senza giocarla viene disegnato sul posto del primo giocatore (`lobby3d.js:1397`, `Math.max(0, …)`). F1 ha fino a 8 piloti ma il cabinato ha 5 posti (`lobby3d.js:1130`, `:1399`): dal sesto in poi si sovrappongono ai primi.
- Il posto libero al cabinato e sul divano lo sceglie il telefono (`lobby3d.js:1882`, `:1951`, `:1958`), il server non arbitra. **[S]** Due persone che si siedono nello stesso istante possono finire sovrapposte.
- Cose che funzionano bene: le posizioni degli altri arrivano con il messaggio piccolo ogni 200 ms e vengono ammorbidite sul telefono (`lobby3d.js:1322-1328`); chi tace da 65 secondi sparisce; con più collegamenti della stessa persona conta il più recente (`lobby-hub.js:128-136`).

### 2.6 Pong

**H. Posto preso durante il ricollegamento** — bassa, [V], `staging` e `main`

- **Dove:** `pong-server.js:145-159` (alla caduta la sala torna "in attesa" con un posto libero, visibile nella Lobby), `:62-72` (chi entra in un posto che era di un altro azzera la partita), `public/arcade-link.js:198-211` (chi era caduto riprova dopo 0,85 secondi e trova «sala al completo»).
- **Quando:** siete 9 a 8, la rete del tuo avversario cade tre secondi. Un terzo vede la sala con un posto libero, entra: partita azzerata, il tuo avversario resta fuori.

**Altro, gravità bassa** [V]

- Nessuna pausa se uno dei due ha l'app in secondo piano o il collegamento mezzo morto: la sua racchetta resta ferma (`pong-server.js:98`) e l'altro segna fino alla fine. La sala passa "in attesa" solo quando il collegamento si chiude davvero.
- La partita avanza solo quando arriva un comando (`pong-server.js:115-123`). Finché almeno uno dei due telefoni scrive va bene; è un limite da tenere presente se un giorno ci saranno spettatori.
- **[S]** Se dopo un riavvio del server l'evento di chiusura non arriva, la sala vuota resta nell'elenco: la sveglia che la toglie parte solo dalla chiusura (`pong-server.js:157`, `:161-168`).

---

## Area 3: Lobby 3D su telefono

### 3.1 Prestazioni: cosa si disegna a ogni fotogramma

**L1. I flipper ridipingono il tabellone sempre** — alta, [V] il codice, [S] quanto pesa

- **Dove:** `public/lobby3d/lobby3d.js:1837` (a ogni fotogramma si aggiornano tutti e due i flipper), `public/lobby3d/flipper3d.js:633` (`update`, senza nessun controllo di distanza o di sala), `flipper3d.js:750-782` (ogni trentesimo di secondo `paintBackglass` ridisegna la tela 768×579 e la segna da ricaricare), `flipper3d.js:93` (la texture ha le mipmap, quindi a ogni ricarica si rifanno anche quelle).
- **Cosa succede:** per ognuno dei due flipper, 30 volte al secondo: un disegno 2D di una tela da 768×579 e il suo invio alla scheda grafica (1,8 MB l'uno, più le versioni rimpicciolite). Succede anche in attesa (il giro di lampadine) e anche se sei al cinema o al biliardo.
- **Quando:** sempre, finché la Lobby 3D è aperta. È lavoro continuo di processore e scheda grafica per una cosa che quasi mai si vede.
- **In più:** a ogni fotogramma si aggiornano anche le lampadine del piano (`flipper3d.js:707-748`) e le barre di potenza (`:696-704`) di tutti e due.

**L2. Nessun limite ai fotogrammi, nessuna pausa** — alta, [V]

- **Dove:** `lobby3d.js:1775-1863` (`frame`), `:1778` (`requestAnimationFrame` senza freno), `:1862` (`renderer.render` sempre).
- **Cosa succede:** la scena intera viene ricalcolata e ridisegnata a ogni fotogramma che lo schermo concede. Sui telefoni a 90 o 120 Hz vuol dire 90 o 120 volte al secondo. Succede anche da fermi, da seduti, con la bacheca aperta a leggere la chat.
- **Quando:** sempre con la 3D aperta. È la prima causa del consumo di batteria e del telefono che scalda.
- **Cose fatte bene:** con l'app nascosta il ciclo si ferma (`:1992`), e quando apri un gioco la 3D si ferma (`hide`, `:1988`).

**L3. Troppi oggetti separati, e si disegnano anche dietro i muri** — alta, [V] il codice, [S] i numeri

- **Dove:** `lobby3d.js:112-118` (`std`, `glow`, `box`, `rbox`, `plane`: ogni chiamata crea una geometria, spesso un materiale, e un oggetto a sé), `:1134-1212` (un cabinato: da 25 a 45 oggetti, per 11 cabinati), `:1093-1104` (16 casse, 4 oggetti l'una), `:782-804` (cinema), `public/lobby3d/balilla.js:65-205` (calcio balilla: oltre 100 oggetti più 22 omini), `flipper3d.js:196-211` (ogni lampadina del flipper è un oggetto trasparente con il suo materiale).
- **Cosa succede:** ogni oggetto è un comando separato alla scheda grafica. La scena ne ha, a stima, tra 1.200 e 1.500. three.js scarta quelli fuori dall'inquadratura, ma non quelli nascosti da un muro: guardando dall'atrio verso la sala giochi si disegnano tutti i cabinati, il balilla e i flipper anche se li copre la parete.
- **Quando:** sempre. Sui telefoni economici qualche centinaio di comandi con materiali "fisici" è già il limite per restare fluidi.
- **Personaggi:** un personaggio completo per ogni persona collegata, anche chi è nella Lobby classica (`lobby3d.js:1454-1486`, in piedi attorno al tappeto). Ogni personaggio è fatto di pezzi copiati con i loro materiali (`public/lobby3d/character.js:81-131`) più due scritte con il nome (due tele 512×96, `lobby3d.js:1250-1253` e `:1450-1453`). Non c'è un tetto: la Lobby accetta fino a 120 collegamenti.
- **Cose fatte bene:** le pedine di scacchi e dama sono disegnate tutte insieme (`:646-649`), le ombre vere sono spente e sostituite da macchie a terra (`:189-191`, `:1247`).

**L4. Troppe luci** — media-alta, [V]

- **Dove:** `lobby3d.js:176` (atrio, 3), `:478-480` e `:495` (biliardo: 4 faretti e 3 luci), `:617` (tavoli, 1), `:811` (cinema, 2), `:1241` (sala giochi, 4), `flipper3d.js:221-222` (una per flipper), `lobby3d.js:1999-2009` (`lightRoom`: accende la sala dove sei più l'atrio).
- **Cosa succede:** ogni luce accesa viene calcolata per ogni punto di ogni oggetto illuminato. In sala biliardo sono 4 faretti + 3 luci + 3 dell'atrio; in sala giochi 4 + 3; nell'atrio 3 + la principale di ogni altra sala (7).
- **Le luci dei flipper sfuggono:** l'elenco delle luci per sala si fa una volta, all'avvio (`lobby3d.js:2001`), ma le luci dei flipper nascono dopo, quando arriva il modello (`flipper3d.js:154`, `:221`). Non entrano nell'elenco, quindi restano accese in tutte le sale: due luci in più ovunque, quasi sempre a intensità zero ma calcolate lo stesso. In sala biliardo si arriva a 12.
- **Cose fatte bene:** l'idea di accendere solo la sala dove sei, e di preparare le combinazioni prima (`prepareLights`, `:2011`), è giusta.
- **[S]** Preparare le cinque combinazioni vuol dire compilare ogni materiale cinque volte durante lo splash: su un telefono lento può allungare l'avvio di parecchi secondi.

**L9. Nessuna qualità ridotta per i telefoni lenti** — media-bassa, [V] il codice, [S] quanto pesa

- **Dove:** `lobby3d.js:94-99` (antialias sempre, fino a 1,5 punti per pixel sul telefono, resa dei colori "da film"), `:105-107` (riflessi d'ambiente su tutti i materiali), `:405` e `:1138` (materiali con vernice trasparente su tavolino e cabinati), `:52` (`backdrop-filter: blur` su ogni tasto della 3D).
- **Cosa succede:** la qualità è una sola per tutti. Non si guarda mai quanto dura un fotogramma per abbassare la risoluzione o togliere qualcosa. Il gioco F1 una scelta di qualità ce l'ha, la Lobby no.
- **La sfocatura dietro ai tasti:** ogni tasto sopra la scena (Lobby classica, Vista, i quattro tasti attorno al joystick, il tasto d'azione, quelli del balilla) sfoca quello che ha dietro. Con la scena che cambia a ogni fotogramma, il telefono rifà la sfocatura a ogni fotogramma per ogni tasto. Su Android è noto per essere costoso.
- **La tela trasparente:** la scena è disegnata su una tela trasparente (`alpha: true`, `:94`) per far vedere il film che sta sotto (`:846-849`). Una tela trasparente a tutto schermo costa di più da comporre, anche quando non c'è nessun film.

**Altro, gravità bassa** [V]

- A ogni fotogramma si creano oggetti da buttare: la posa trasformata in testo (`lobby3d.js:1838`), una copia dei dati per ognuno dei 12 sgabelli (`:586`), elenchi di appoggio (`:1589`, `:1834`), un vettore nuovo in vista dagli occhi (`:1854`). Poco ognuno, ma fanno lavorare il pulitore di memoria.
- A ogni fotogramma si riscrivono una decina di stili della pagina anche se non cambiano (`:601-607`, `:1816-1817`, `:1833-1836`, `:1858-1861`).
- Radio del club: per ognuna delle 16 casse si programmano due cambi di volume e posizione a ogni fotogramma (`public/radio.js:354-377`), quasi 2.000 al secondo. **[S]** Da verificare se pesa.
- Quando arriva un messaggio in chat la bacheca (1024×948) viene ridisegnata e ricaricata sulla scheda grafica (`lobby3d.js:264-299`, `:1746`): un piccolo scatto.

### 3.2 Memoria e avvio

**L10. Quanta memoria occupa** — media-bassa, [V] le misure, [S] il totale

- **Dove:** `public/lobby3d/textures.js:4-12` (ogni disegno è una tela che resta in memoria, più la copia sulla scheda grafica con le versioni rimpicciolite).
- **Le tele più grandi:** tre pareti da 2048×512 (`textures.js:41`), due piani dei flipper da 1024×2088 (`flipper3d.js:224-230`), bacheca e sughero da 1024×948 (`lobby3d.js:249-260`), otto cartelli delle porte da 1024×164 (`:438`), le insegne dei cabinati da 768×208 (`:1190`), nove piani dei tavoli da 512×384 (`:623`), schermo del cinema da 1024×576 (`:844`).
- **Stima:** 65-70 MB di tele in RAM e circa altrettanto, o un po' di più, sulla scheda grafica, senza contare i modelli (5,5 MB di file `.glb`) e i due suoni del balilla.
- **Quando pesa:** quando dalla 3D apri un altro gioco 3D (Biliardo, F1). La Lobby 3D si ferma ma tiene tutto caricato, e il gioco apre una seconda scena 3D sua. Su un telefono con poca memoria Telegram può ricaricare la mini app. **[S]**
- **Suoni del balilla:** `sounds/balilla-partita.mp3` (539 KB) viene decodificato tutto in memoria (`public/lobby3d/balilla-sounds.js:14-25`) per usarne sei pezzetti da un decimo di secondo. **[S]** A stima sono una decina di MB di audio decodificato.

**L7. Se la grafica 3D non parte** — media, [V] la logica, [S] quanto è frequente

- **Dove:** `lobby3d.js:71-77` (pagina e stile della 3D aggiunti al documento) e `:94` (creazione della grafica, che può fallire), `public/app.js:106` (primo tentativo, errore ignorato), `:105` e `:110` (lo splash aspetta la 3D, al massimo 26 secondi), `:114` (ogni 0,7 secondi, se la Lobby è libera, si riprova ad aprire la 3D e si mostra l'errore).
- **Cosa succede:** su un telefono dove WebGL non parte (vecchio, scheda grafica esclusa dal browser, memoria finita) lo splash resta 26 secondi. Poi compare la Lobby classica, ma ogni secondo e mezzo l'app riprova, fallisce di nuovo e mostra «Lobby 3D: …». A ogni tentativo resta nel documento un pezzo di pagina in più (`:77` viene prima di `:94`).
- **Senza uscita:** la scelta "Lobby classica" si salva solo dal tasto ✕ dentro la 3D (`lobby3d.js:1647`), che su quel telefono non si vede mai.
- **Contesto perso:** non c'è niente per il caso in cui la scheda grafica "perde" la scena a 3D aperta (succede su Android dopo un po' in secondo piano). three.js ricarica da solo texture e modelli, ma i riflessi d'ambiente creati all'avvio (`lobby3d.js:105-108`) non vengono rifatti. **[S]** Da provare.

**Altro** [V]

- La 3D si prepara a ogni avvio per chiunque non abbia scelto la Lobby classica (`public/app.js:106`): three.js, 5,5 MB di modelli e tutte le tele, anche con la rete del telefono e anche se si è aperta l'app da un avviso per andare dritti a un tavolo.

### 3.3 Cinema e radio nella Lobby 3D

**L5. Il film gira ovunque** — media, [V]

- **Dove:** `lobby3d.js:1826` (a ogni fotogramma `playProjection`), `:938-972` (se c'è una proiezione crea il video o il riquadro di YouTube, dovunque tu sia), `:2027` (lo fa partire già durante lo splash), `:931-935` e `:1992` (con l'app nascosta il film viene azzittito, non fermato).
- **Cosa succede:** se in sala cinema c'è un film, ogni telefono nella Lobby 3D lo scarica e lo decodifica, anche da dietro tre muri, con il volume a zero. Solo lo schermo condiviso si collega quando sei vicino (`:940`).
- **Quando:** qualcuno proietta un film e gli altri giocano a balilla: tutti consumano dati e batteria per un video che non vedono.
- **In più:** il riquadro del video viene riposizionato a ogni fotogramma con una trasformazione 3D (`:974-990`).

**L6. iPhone: i volumi a distanza non funzionano** — media, [V] il codice, [S] da provare su iPhone

- **Dove:** `public/radio.js:379` e `:945-951` (il volume della radio del club si regola con `plain.volume` e `fx.volume`), `radio.js:371` (i volumi delle casse non tengono conto né del cursore né della sala), `lobby3d.js:1812` e `:960` (il volume del film si regola con `previewVideo.volume`).
- **Cosa succede:** su iPhone il volume di un elemento audio o video non si può cambiare da programma: resta sempre al massimo. Quindi la radio non si abbassa allontanandosi dal bancone, il cursore «Radio» non fa niente, ed entrando in sala cinema la radio non si spegne (`setClubGain(0)` mette il volume a zero, che su iPhone non ha effetto) e suona sopra il film. Anche il cursore «Cinema» e la dissolvenza entrando non funzionano; il film passa solo da muto a pieno volume (`:1823`, questo funziona).
- **Rimedio:** far passare il suono da un regolatore di volume di Web Audio, oppure mettere in pausa o in muto invece di abbassare.

### 3.4 Audio su Android e iPhone

Gravità bassa o media-bassa.

- **[V] Tre motori audio insieme:** la radio (`public/radio.js:383-387`), la Lobby 3D (`lobby3d.js:861`) e, con Pong acceso sul cabinato, la pagina nascosta di Pong (`:1891`). Funziona, ma consuma di più.
- **[V] il codice, [S] l'effetto. Dopo una telefonata su iPhone:** l'audio viene risvegliato solo se è nello stato «sospeso» (`lobby3d.js:861`). iPhone dopo una chiamata o Siri lo mette in uno stato diverso («interrotto»), che il codice non considera: balilla, flipper e passi possono restare muti finché non si riapre la 3D. Basta risvegliarlo ogni volta che non è «in funzione».
- **[S] Tasto del silenzioso su iPhone:** i suoni fatti con Web Audio (flipper, balilla, passi, colpi) seguono il tasto laterale del silenzioso, mentre radio e film no. Chi ha il silenzioso sente la radio ma non il flipper.
- **[V] Voce del flipper:** usa la sintesi vocale del browser (`flipper3d.js:372-379`). Dentro Telegram su Android di solito non c'è: lì il flipper non parla, senza errori.
- **Cose fatte bene:** lo sblocco dell'audio anche quando il dito si alza (`lobby3d.js:863-864`, serve su iPhone); i suoni sintetizzati si scollegano da soli quando finiscono (`:1041`, `:1048`); il mixer del cinema solo per i video dello stesso sito (`:965`), così gli altri non diventano muti.

### 3.5 Comandi touch

Nel complesso sono fatti con cura: più dita insieme, cattura del dito, tasti che non si sovrappongono anche a 360 punti di larghezza, niente zoom o selezione per sbaglio (`lobby3d.js:46`). Restano questi punti, tutti di gravità bassa.

- **[V] Joystick con centro fisso e zona grande:** qualunque tocco nel quarto in basso a sinistra dello schermo diventa joystick (`lobby3d.js:1551`), ma il centro resta quello del cerchio disegnato (`:1559`). Toccando lontano dal cerchio il personaggio parte subito al massimo in quella direzione. Un joystick che nasce dove appoggi il dito è più naturale.
- **[V] Flipper senza scossa da telefono:** la scossa è solo sulla barra spaziatrice (`flipper3d.js:534-535`); dal telefono non c'è modo di darla (`:563-579`).
- **[V] Telefoni e computer con schermo tattile:** basta che il dispositivo abbia il tocco per avere la disposizione da telefono (`lobby3d.js:80`, `flipper3d.js:447`, `balilla.js:235`). Su un portatile con schermo tattile, usando il mouse, compaiono joystick e tasti da telefono e spariscono le scritte dei tasti.
- **[V] Balilla in verticale:** la distanza della telecamera dipende da quanto è largo lo schermo (`balilla.js:629-643`). Con il telefono in verticale il tavolo viene piccolo; in orizzontale va bene. Non c'è un invito a girare il telefono.
- **[S] Bacheca e tastiera su iPhone:** la chat della bacheca è una pagina vera appoggiata in prospettiva sul sughero (`lobby3d.js:356-368`). Quando si apre la tastiera di iPhone la pagina non si ridimensiona: il campo dove si scrive può finire sotto la tastiera.
- **[V] Niente vibrazione:** nella Lobby 3D non si usa mai la vibrazione di Telegram (colpo preso, gol, flipper), che i giochi invece usano.

### 3.6 Telegram

**L8. Mini app ridotta a icona** — media, [V] manca il codice, [S] il comportamento di Telegram

- **Dove:** `public/app.js:576` (gli eventi di Telegram ascoltati: misure, margini, schermo intero) e `:795` (tasto Indietro); `lobby3d.js:1992` (la 3D si ferma solo con `visibilitychange`).
- **Cosa succede:** Telegram dalla versione 8.0 avvisa con `deactivated` e `activated` quando la mini app viene ridotta a icona o coperta. L'app non li ascolta. Se in quel caso il telefono non segnala la pagina come nascosta, la 3D continua a disegnare, la radio a suonare e il collegamento resta «presente».
- **Quando:** trascini giù la mini app per rispondere a un messaggio e la lasci lì.

**Altro** [V]

- Con Telegram più vecchio della 7.7 non si può bloccare lo scorrimento verso il basso (`lobby3d.js:1969`): tirando giù il joystick la mini app si riduce o si chiude. Non c'è nemmeno la conferma di chiusura nella Lobby 3D.
- **Cose fatte bene:** margini sicuri calcolati bene e aggiornati a ogni cambio (`public/safe-area.js`, `public/app.css:1680-1687`, `public/app.js:576`); tutti i comandi della 3D li rispettano (`lobby3d.js:49`, `:61`, `:1625`); lo scorrimento verticale viene bloccato entrando e sbloccato uscendo (`:1969`, `:1987`).

### 3.7 Batteria: il conto

In ordine di peso stimato **[S]**:

1. Scena ridisegnata senza limite (L2), con tanti oggetti (L3) e tante luci (L4).
2. Tabelloni dei flipper ridipinti 60 volte al secondo in tutto (L1).
3. Film decodificato anche lontano dal cinema (L5).
4. Sfocatura dietro ai tasti e tela trasparente (L9).
5. Radio in rete con 16 casse ricalcolate a ogni fotogramma.
6. Mini app ridotta a icona ma ancora accesa (L8).

---

## Area 4: fisica e regole dei giochi

### 4.1 Flipper (Grand Prix e Binotto GT)

**G2. Pallina ferma per sempre sul cancelletto (solo Grand Prix)** — media, [V] [P]

- **Dove:** `public/flipper/physics.js:57` (il cancelletto in cima alla corsia di lancio è orizzontale), `:248` (anche a forza zero la pallina parte a 1,4 m/s), `public/lobby3d/flipper3d.js:556` (col mouse: cliccando il pomello la leva è «tirata di zero») e `:593` (col dito: trascinando verso l'alto la forza resta zero).
- **Cosa succede:** a 1,4 m/s la pallina supera di poco il cancelletto (arriva a 84 cm, il cancelletto è a 81), non tocca l'arco in alto, ricade dritta e si appoggia sul cancelletto. Lì è in equilibrio perfetto: nessuna spinta di lato, nessun tempo massimo.
- **Prova:** forza 0 → ferma a x = 0,501, y = 0,8245, ancora ferma dopo altri 120 secondi. Già con forza 0,001 entra in gioco; da tastiera o tenendo premuto non succede mai (5-200 ms provati).
- **Quando:** col mouse, un clic sul pomello della leva senza trascinare. Col dito, toccando la zona della leva e scivolando in su. Una scossa la libera, ma dal telefono la scossa non c'è (vedi Area 3): lì bisogna uscire e si perde la partita.
- **Nota:** il Binotto GT non ha il problema, perché il suo cancelletto è inclinato apposta (`public/flipper/physics-gt.js:60-61`, «se ci ricade sopra scivola nel campo»). Basta fare lo stesso nel Grand Prix.

**G7. Multiball: la pallina sulla rampa urta quelle sotto** — bassa, [V] [P]

- **Dove:** `physics.js:606-625` e `:673-674`, `physics-gt.js:689` (`ballsCollide` vale per tutte le coppie, senza guardare se una è sulla rampa).
- **Cosa succede:** la rampa passa 3-10 cm sopra il piano, ma per gli urti tra palline conta solo la posizione vista dall'alto. Una pallina sul piano viene spinta via da una che le passa sopra, e riceve la velocità che quella aveva prima di salire.
- **Prova:** pallina sulla rampa a 7,5 cm di quota sopra una pallina sul piano: quella sotto spostata di 11 mm in un solo passo.
- **Vale anche** per la pallina ferma ai box, che viene spostata dalla buca.

**G8. Tanti oggetti temporanei** — bassa, [V] il codice, [S] quanto pesa

- **Dove:** `physics.js:505-506` e `physics-gt.js:590-591` (per ogni bersaglio in piedi, a ogni passo: una copia del bersaglio e una della velocità), `physics.js:669` e `physics-gt.js:752` (una copia dell'elenco delle palline a ogni passo), `physics.js:681-687` (funzioni create a ogni passo).
- **Cosa succede:** la fisica fa 1.200 passi al secondo; con tre bersagli sono 8-10 mila oggetti al secondo da buttare. Sul telefono il pulitore di memoria può dare piccoli scatti.

**Altro, gravità bassa** [V]

- Il «kickback» non si accende mai: `g.kickback` nasce falso e nessuno lo mette vero (`physics.js:178`, `:586-598`). È codice rimasto da quando c'erano le uscite laterali.
- Con un flipper tenuto alzato la pallina si ferma nella conca vicino al perno (60 partite su 60 nella prova). È il comportamento di un flipper vero («presa»), non un difetto.
- **Cose che reggono [P]:** 156 minuti di partite a caso sui due tavoli (flipper premuti e lasciati a caso, scosse): nessun numero non valido, nessuna pallina fuori dal piano, nessuna pallina bloccata, velocità mai sopra i 7 m/s, punteggi sempre interi. Il passo fisso di 1/1200 di secondo fa il suo lavoro, anche a 20 fotogrammi al secondo.

### 4.2 Calcio balilla

**G3. Palla ferma davanti a chi non gioca** — media-bassa, [V] [P]

- **Dove:** `public/lobby3d/balilla-rules.js:445-448` (la palla si rimette solo se è ferma da 1,5 secondi **e** nessuna figura può arrivarci), `:153-165` (`reachable`).
- **Cosa succede:** se la palla si ferma dove arriva una sola squadra, tocca a quella squadra muoverla. Non c'è un tempo massimo di possesso.
- **Prova:** palla ferma a 5 cm dal portiere, aste ferme: dopo 600 secondi è ancora lì.
- **Quando:** un giocatore tiene la palla ferma sotto il piede per far passare il tempo, oppure l'avversario si è distratto. Con il commit «balilla in pausa se uno tace» il caso dell'assente è coperto sul server; resta chi è presente e non tira. Il regolamento ITSF dà 10 secondi (15 a centrocampo).

**G4. Un settimo del campo è irraggiungibile** — media-bassa, [V] [P]

- **Dove:** `balilla-rules.js:64-67` (corsa delle aste: il portiere copre la porta «e poco più»), `:157` (ogni asta arriva a 7,2 cm davanti e dietro), `:40-44` (i rialzi negli angoli sono lunghi solo 12 cm).
- **Cosa succede:** ai lati di ogni porta c'è una zona di circa 15 × 21 cm dove non arriva né il portiere (troppo di lato) né la difesa (troppo indietro). Sono quattro zone, circa il 12% del campo; il resto sono strisce di mezzo centimetro tra un'asta e l'altra. Una palla che si ferma lì viene rimessa dal foro di centrocampo.
- **Prova:** 14,5% del campo. In 180 minuti di partite a caso: 337 rimesse per palla irraggiungibile contro 161 gol (le partite a caso esagerano, ma dà l'idea).
- **Sul tavolo vero** quelle zone hanno un rialzo che riporta la palla verso la difesa. Qui il rialzo copre solo l'angolo.

**G5. Palla lenta oltre la riga: non è gol** — bassa, [V] [P]

- **Dove:** `balilla-rules.js:331-332` (è gol solo quando la palla ha superato la riga di tutto il suo raggio, cioè 1,7 cm oltre).
- **Cosa succede:** tra la riga e quel punto non c'è niente che tiri dentro la palla. Se si ferma lì, il portiere non ci arriva più e viene rimessa dal foro, senza gol.
- **Prova:** con la palla che arriva a 14,5-17 cm/s (misurati a 4 cm dalla riga) il centro supera la riga, la palla si ferma e viene rimessa: 18 casi su 351. Sopra i 17,5 cm/s è sempre gol.

**Altro, gravità bassa** [V]

- Dentro la bocca della porta il rimbalzo sui lati inverte la velocità senza guardare da che parte sta andando la palla (`balilla-rules.js:365-368`). In pratica la palla perde la velocità di lato invece di rimbalzare; nelle prove non ha mai bloccato niente.
- La rimessa per palla irraggiungibile la fa sempre chi aveva rimesso per ultimo (`:448`), non chi ha subito o chi è più lontano: può favorire sempre lo stesso.
- **Cose che reggono [P]:** 180 minuti di partite a caso senza numeri non validi né palla fuori dal campo; velocità massima 5,1 m/s (il limite è 9). Un tiro dritto contro una figura ferma non la attraversa mai, nemmeno con passi di simulazione da un decimo di secondo (85 casi per passo), perché la simulazione si divide sempre in passi da 1/600 di secondo (`:420-421`).

### 4.3 Biliardo

**G1. Snooker: bianca rimessa sopra un'altra bilia** — media, [V] [P]

- **Dove:** `public/biliardo/engine.js:542` (bianca in buca: va a un punto fisso della D, senza controllare se è libero) e `:550` (lo stesso dopo la parità sulla nera). Palla 8 e palla 9 invece cercano un punto libero (`:384`, `:439`, `freeSpot`).
- **Cosa succede:** se vicino a quel punto c'è una bilia, la bianca viene messa dentro di lei. Chi entra ha la bianca in mano e può spostarla; ma se tira da lì, o se tira il pilota automatico (che non sposta mai la bianca, `:750-764`), al primo istante la fisica separa le due bilie di colpo (`public/biliardo/physics.js:136-146`) spostando anche l'altra bilia, senza che risulti un contatto.
- **Prova:** 34 volte in 32.500 colpi a caso (120 partite), con sovrapposizioni fino a 35 mm su bilie da 52,5. Con marrone, gialla, nera e rosse. In palla 8 e palla 9: zero su 21.000 colpi.

**G6. Colpo esattamente di traverso** — bassa, [V] [P], oggi non raggiungibile dal gioco

- **Dove:** `engine.js:319` (`+s.dx || 1`: lo zero viene preso per «mancante» e diventa 1).
- **Prova:** direzione (0, 1) → la bilia parte a (1,414, 1,414), cioè a 45 gradi. Con (0,000000000001, 1) parte giusta.
- **Perché oggi non succede:** il gioco calcola la direzione dall'angolo e non esce mai uno zero esatto; il pilota automatico non l'ha mai prodotto in 10.694 tiri. Resta un errore pronto a scattare se un giorno la mira si calcolasse in un altro modo.

**G9. Nera senza buca chiamata** — bassa, [V]

- **Dove:** `engine.js:388` (la nera è vincente se la buca è quella chiamata **oppure se non è stata chiamata nessuna buca**), `biliardo-server.js` (`cleanShot`: la buca è facoltativa).
- **Cosa succede:** il gioco fa toccare la buca prima di tirare, ma un colpo mandato senza la buca vale in qualunque buca. Anche il pilota automatico tira senza chiamare.

**G10. 5 birilli: da confrontare con il regolamento** — bassa, [S]

- `engine.js:608`: se la propria bilia abbatte i birilli prima di toccare l'avversaria la penalità è fissa a 2 punti, senza il valore dei birilli abbattuti.
- `engine.js:623`: i birilli abbattuti dal pallino contano solo se il pallino l'ha mosso la bilia avversaria; se l'ha mosso la propria bilia (dopo aver colpito l'avversaria) non contano per nessuno.
- `docs/biliardo.md` non entra in questi due casi: non so dire se sono scelte o sviste.

**Altro, gravità bassa** [V]

- La mescolata del triangolo fa un conto che supera la precisione dei numeri (`engine.js:159`, `:180`: il prodotto passa 2^53). Dà lo stesso risultato su ogni telefono e sul server, quindi non crea differenze; la mescolata è solo un po' meno casuale.
- Il colpo è fermato a 30 secondi sul server (`physics.js:216`) e a 40 nell'animazione (`public/biliardo/main.js:877`). Nelle prove il colpo più lungo è durato 12 secondi, quindi oggi non conta.
- `freeSpot` ha un'ultima uscita che non controlla niente (`engine.js:300`). Non l'ho mai vista scattare.
- **Cose che reggono [P]:** circa 110.000 colpi a caso in tutte le specialità (palla 8, palla 9, snooker con 6 e 15 rosse, 5 birilli, boccette, carambola libera e a tre sponde). Nessun numero non valido, nessuna bilia ferma fuori dal tavolo, nessuna bilia uscita dal tavolo durante il colpo, nessun colpo fermato dal limite di tempo, tutte le partite finite. Tolto G1, nessuna sovrapposizione a fine colpo. La scelta di usare solo le quattro operazioni e la radice quadrata nella fisica (`physics.js:6-7`) è rispettata in tutto il file: è quello che garantisce lo stesso tavolo su ogni telefono.

### 4.4 Le prove fatte

| Gioco | Prova | Quanto | Esito |
|---|---|---|---|
| Flipper GP e GT | partite a caso | 156 minuti di gioco | nessun problema |
| Flipper GP | lancio con ogni forza da 0 a 0,3 | 301 lanci | ferma solo a forza 0 (G2) |
| Flipper GT | lancio con ogni forza da 0 a 1 | 101 lanci | nessun problema |
| Flipper GP | pallina sulla rampa sopra un'altra | 1 caso costruito | urto che non dovrebbe esserci (G7) |
| Calcio balilla | partite a caso, due squadre | 180 minuti | nessun numero non valido, palla mai fuori |
| Calcio balilla | palla lenta verso la porta | 351 tiri | 18 oltre la riga senza gol (G5) |
| Calcio balilla | palla ferma in ogni punto del campo | griglia da 1 cm | 14,5% irraggiungibile (G4) |
| Calcio balilla | palla ferma davanti a un'asta ferma | 600 secondi | resta lì (G3) |
| Biliardo | partite a caso, tutte le specialità | circa 110.000 colpi | solo G1 |
| Biliardo | direzione (0, 1) | 1 caso | parte in diagonale (G6) |

I programmi di prova sono rimasti fuori dal repo. Sono piccoli e ripetibili (stesso seme, stesso risultato): si possono trasformare in prove automatiche (proposta 4.9).

---

## Area 5: qualità del codice

### 5.1 File e funzioni troppo grandi

**Q1. La Lobby 3D è una sola funzione** — media, [V]

- **Dove:** `public/lobby3d/lobby3d.js:72` (`createLobby3D`: 2.026 righe, 137 KB su un file da 145 KB).
- **Cosa c'è dentro, tutto insieme:** le cinque sale, la bacheca con la chat, il cinema e il suo audio, il mixer dei volumi, gli sgabelli, i cabinati, i personaggi degli altri, i comandi da tastiera, mouse e telefono, il ciclo di disegno, le luci per sala. Condividono decine di variabili dichiarate qua e là (`pos`, `cam`, `seating`, `monitor`, `carrying`, `active`…), alcune usate centinaia di righe prima di dove sono dichiarate (`seating` e `monitor` nascono a riga 1909 e servono già nel ciclo di disegno, che sta prima).
- **Perché pesa:** non si può provare un pezzo da solo, ogni modifica rischia di toccarne un altro, e chi legge deve tenere in testa tutto il file. È anche il motivo per cui le proposte 3.4 e 3.5 dell'Area 3 (sale e oggetti) sono difficili.
- **Altre funzioni molto lunghe:** `buildBalilla` (`public/lobby3d/balilla.js:26`, 745 righe), `Room.fetch` (`worker.js:308`, 391 righe: tutti i percorsi dei tavoli in una catena di `if`), `LobbyHub.lobby` (`lobby-hub.js:257`, 333 righe), `createCinemaLobby` (`public/cinema-lobby.js:5`, 398 righe), `createArcadeLink` (`public/arcade-link.js:8`, 362 righe).
- **I file più grandi:** `lobby3d.js` 145 KB, `public/gara/scene3d.js` 129 KB, `public/simulator/app.js` 96 KB, `public/app.js` 65 KB (832 righe, quindi righe molto fitte), `public/app.css` 82 KB in 4.205 righe, `public/index.html` 43 KB in 104 righe.
- **Un oggetto che fa dodici mestieri:** la classe `Room` (`worker.js:65`) è insieme tavolo da gioco, Lobby, cinema, lavagna, backup, coda degli avvisi, simulatore e ogni sala arcade. Per capire di chi è una sveglia prova una chiave dopo l'altra (`worker.js`, funzione `alarm`). Funziona, ma ogni cosa nuova allunga le stesse due funzioni.

### 5.2 Duplicazioni

**Q2. Due flipper, due copie della fisica** — media, [V]

- **Dove:** `public/flipper/physics.js` (685 righe) e `public/flipper/physics-gt.js` (784 righe).
- **Misura:** il 77% delle righe del GT è identico al Grand Prix: urti, flipper, pistone, palline, scossa, fine pallina. Cambiano il tracciato, le rampe e i punti.
- **La prova che fa danni:** il cancelletto inclinato che evita la pallina bloccata c'è solo nel GT (G2 dell'Area 4). I difetti G7 e G8 sono in tutti e due e vanno corretti due volte. Anche il kickback morto è copiato in tutti e due.
- **Simile:** `public/lobby3d/flipper-art.js` e `gt-art.js` (27% uguale); `public/flipper/main.js` ripete pezzi di `public/lobby3d/flipper3d.js`.

**Q3. Collegamenti dei giochi copiati** — media, [V]

- **Sul telefono:** `public/biliardo-link.js` è al 75% identico a `public/f1-link.js` (apri, chiudi, chiedi lo stato, orologio, margini, vibrazione, conferma di chiusura). `golf-link.js`, `moto-link.js` e `labyrinth-link.js` rifanno le stesse cose con parole diverse.
- **Sul server:** `f1-server.js`, `biliardo-server.js` e `golf-server.js` hanno lo stesso scheletro (`lobby`, `save`, `update`, `remove`, `fetch`, `alarm`, attesa di 30 minuti, partita finita tenuta 5 minuti, un minuto a mossa).
- **La prova che fa danni:** il problema A dell'Area 2 (vittorie che non arrivavano alla Lobby) era lo stesso errore in tre file, ed è stato corretto in tre file. Lo stesso per «giocatore assente» (B) e «collegamento perso» (J).

**Q8. Piccoli pezzi ripetuti** — bassa, [V]

| Pezzo | Quante volte | In quanti file |
|---|---|---|
| lettura dell'utente dall'intestazione (`JSON.parse(req.headers.get('X-Checkmate-User')…`) | 26 | 12 (in `worker.js` anche sei volte nella stessa richiesta) |
| nome dell'oggetto Lobby (`idFromName('checkmate-lobby-v1')`) | 14 | 10 (esiste già `lobbyHub` in `worker-shared.js`, usato poco) |
| risposta JSON (`const json = (`) | 11 | 11 (con intestazioni leggermente diverse: solo quella di `worker-shared.js` ha `nosniff`) |
| memoria del telefono dentro `try`/`catch` | 76 | 30 (esiste già `public/prefs.js`, importato da 4 file) |
| `$ = id => document.getElementById(id)` | 32 | 32 |
| `clamp` | 8 | 8 |
| «è un telefono?» (`pointer: coarse` o `ontouchstart`) | 5 | 5 (tutti con lo stesso difetto sui portatili tattili, vedi Area 3) |
| vibrazione di Telegram a richiesta di un gioco | 4 copie uguali | `f1-link.js`, `biliardo-link.js`, `arcade-link.js`, `app.js` |

### 5.3 Codice morto e provvisorio

**Q5. Cosa c'è che non serve più** — media-bassa, [V]

- **Computer del calcio balilla sul server:** `balilla-hub.js:27` (`practiceAI`, una cinquantina di righe), `:79` (`PRACTICE_AI = false`) e `:375-377` (il ramo che non scatta mai).
- **Computer del calcio balilla sul telefono:** tutto `public/lobby3d/balilla-ai.js` (127 righe). Nessun file lo importa, nemmeno le prove.
- **Pannello del balilla nascosto:** `public/lobby3d/balilla.js:234` (`noPanel = true`). Il pannello con Difesa, Attacco, Butta la pallina, Azzera, Sensibilità ed Esci viene costruito ma non si mostra mai; resta vivo solo il cursore della sensibilità, usato di nascosto dai tasti + e −.
- **Taratura provvisoria:** `balilla.js:263-316` (ingranaggio e quattro cursori sul telefono, dichiarati «provvisori»). È ancora attiva per tutti.
- **Kickback dei flipper:** `public/flipper/physics.js:180` e `physics-gt.js:230` più i blocchi che lo usano: la luce non si accende mai.
- **Pagine e file che nessuno apre:** `public/flipper/index.html` con `public/flipper/main.js` (15 KB, un flipper a pagina intera a cui l'app non porta), `public/telegram-setup.html` (vuoto), `staging-worker.js` (il file di prova «pagina bianca»: `wrangler.jsonc` usa `worker.js` anche per staging).
- **Nella Lobby 3D:** il tasto «Audio cinema» creato e nascosto per sempre con i suoi gestori (`lobby3d.js:861`), l'avviso dei comandi nascosto per sempre (`:93`).
- **Sagome provvisorie:** divani, divanetti del cinema, radio, tavolo e omini del balilla, sgabelli vengono prima costruiti a scatole e poi sostituiti dal modello di Blender (`lobby3d.js:799`, `:1020`; `balilla.js:63`, `:157`, commenti «finché non arriva»). I modelli sono arrivati: le sagome si costruiscono a ogni avvio e si buttano.
- **Compatibilità con cose che non esistono più:** Cluedo (`worker.js:386`), giocatori senza Telegram con il vecchio gettone (`worker.js:478-486`, `:523-525`), il vecchio protocollo della lavagna (`blackboard-server.js`, 14 punti con `legacy`), il vecchio formato delle mosse di F1 «per le gare cominciate prima» (`public/gara/main.js:847`).
- **Esportazioni mai usate (19):** tra le altre `nearPair` in `balilla-rules.js`, `cloneBalls` e `clonePins` in `public/biliardo/physics.js`, `CUSH_NAMES` in `engine.js`, `rotorWall` in `public/golf/courses.js`, `normalizeStyle` in `public/appearance.js`, `SINGLETONS` in `backup.js`, `RAMP_MOUTHS` in `physics-gt.js`.

**Q6. Labyrinth: ritirato ma tutto presente** — media-bassa, [V]

- **Dove:** `public/labyrinth/` (190 KB), `labyrinth-server.js` ed `expedition-model.js` (22 KB), sei file di prove (92 KB), più `public/labyrinth-link.js`.
- **Stato:** il codice lo chiama «the retired Labyrinth» (`lobby-hub.js:542`) e si apre solo in modalità sviluppo (`public/settings.js:111`). Però cinque delle 42 prove di `npm test` sono sue. **Correzione (Area 7):** avevo scritto che il passo della CI `test:multiplayer-runtime` provava solo Labyrinth. Era sbagliato: quel file (`tests/expedition-runtime.test.js`) ha il nome vecchio di Labyrinth ma prova tutti i giochi in diretta (tavoli, Pong, Moto Trial, Golf, Cinema); di Labyrinth aveva solo una trentina di righe.
- **Cosa decidere:** o torna un gioco vero, o esce dal repo (resta nella storia di git). Tenerlo a metà costa tempo a ogni controllo prima di `main`.

### 5.4 Coerenza tra moduli

**Q7. Due modi di scrivere** — media-bassa, [V]

- **Misura:** `format:check` controlla 54 file di codice su 184 (866 KB su 2.584 KB). L'elenco è scritto a mano in `package.json` e i file nuovi non ci entrano: sono fuori tutta la Lobby 3D, il Biliardo, F1, `public/app.js`.
- **Codice fitto:** 22 file (circa 280 KB) hanno righe lunghissime: `table-ai.js` arriva a 4.292 caratteri in una riga, `public/sea-cards-ui.js` a 3.121, `public/simulator/app.js` a 2.332, `public/app.js` a 861. In questi file un cambiamento di una parola diventa una riga intera diversa: le differenze tra versioni non si leggono.
- **Nello stesso file:** `lobby3d.js` alterna righe formattate e righe fitte secondo quando sono state scritte.

**Q10. Piccole incoerenze** — bassa, [V]

- **Lingua dei commenti:** 39 file in italiano, 39 in inglese, 8 misti (tra cui `worker.js`, `lobby-hub.js`, `public/app.js`, `api.js`).
- **Codici d'errore:** i tavoli rispondono 409 per quasi tutto (15 volte in `worker.js`) e 400 per ogni eccezione; F1, Biliardo e Golf 409 per ogni eccezione; altri moduli usano 400, 403, 404, 429 con più cura. Il telefono non può distinguere «non tocca a te» da «richiesta sbagliata».
- **Commenti rimasti indietro:** `.github/workflows/tests.yml:6` dice che staging «è una pagina bianca senza prove», ma oggi staging è l'app intera; `staging-worker.js` racconta la stessa cosa.
- **Controlli doppi:** nella CI `release:check` gira due volte (da solo e in fondo a `npm test`).
- **`npm test` è una riga sola** con 42 comandi in fila: la prima prova che fallisce nasconde le altre, e aggiungerne una vuol dire ritoccare quella riga.
- **Aggancio di prova acceso:** `public/gara/main.js:938` mette sempre `window.__gara` (regole, gara, avvio) a disposizione della pagina. In Acquedotto lo stesso aggancio c'è solo con `?dev` (`public/arcade/acquedotto.js:784`).
- **Nomi globali:** otto nomi appesi a `window` per far parlare i moduli tra loro (`binottolandClubRadio`, `binottolandLobbyLoading`, `binottolandRadioLevels`, `cabinetMonitor`…) invece di passarseli.

### 5.5 Gestione degli errori

**Q4. Errori veri mascherati sul server** — media, [V]

- **Dove:** `biliardo-server.js:345-346`, `f1-server.js:430-431`, `golf-server.js`, `labyrinth-server.js`, `simulator/server.js` (ogni eccezione → risposta 409 o simile con `error.message`), `worker.js:694-695` (ogni eccezione → 400 con `e.message`).
- **Cosa succede:** questi blocchi servono per i messaggi voluti («Non tocca a te»). Ma prendono anche gli errori di programmazione: un «Cannot read properties of undefined» dentro le regole diventa una risposta 409 con quel testo in inglese mostrato al giocatore. Non viene scritto niente nei log, perché `api.js:52` registra solo quello che arriva fino a lui.
- **Quando:** un difetto nelle regole del biliardo che scatta in una posizione rara. Il giocatore vede un messaggio strano e la partita si ferma; nei log di Cloudflare non resta traccia.
- **Rimedio:** un tipo di errore per i messaggi voluti (per esempio `class GameError extends Error`); tutto il resto si registra e risponde 500 con un testo generico.

**Q9. Errori che non si vedono sul telefono** — bassa, [V]

- **Dove:** `public/debug-log.js:48-57` (la cattura degli errori è solo sulla pagina principale).
- **Cosa succede:** Lobby 3D, flipper e balilla girano nella pagina principale e sono coperti. Biliardo, F1, Golf, Moto Trial, Pong, Acquedotto, Lunar Lander e gli altri giochi girano in un riquadro con la loro pagina: lì gli errori non vengono né mostrati nel registro né mandati al server.
- **Errori di rete ignorati:** `public/app.js:520` e `:643` (`try { render(await api('state')) } catch {}`): se l'aggiornamento del tavolo fallisce non succede niente e non si dice niente.
- **Catch vuoti:** sono 175 (più 36 `.catch(() => {})`). La gran parte è giusta: 61 proteggono la memoria del telefono, 32 un collegamento che può essere già chiuso, 26 le chiamate a Telegram, 14 puntatore e schermo intero, 10 l'audio. Ne restano una ventina su rete e altro, da guardare uno per uno.

### 5.6 Cose fatte bene

- **Le prove sono tante e girano tutte:** 65 file, 467 KB, quasi quanto tutto il codice del server. Nessun file di prova è rimasto fuori dagli script.
- **Una sola versione delle regole:** il server importa le regole dal telefono (`balilla-rules.js`, `public/biliardo/engine.js`, `public/gara/rules.js`, `public/golf/match.js`, `public/arcade/pong-physics.js`). È la scelta giusta e spiega perché l'Area 4 ha trovato poco.
- **Versione e timbri controllati da un programma** (`scripts/release.mjs`): niente file vecchi in memoria sul telefono.
- **Registro degli errori con i segreti oscurati** (`public/debug-log.js:4-8`) e invio al server limitato.
- **Nessun «da fare» dimenticato:** nel codice non ci sono TODO o FIXME.
- **Commenti che spiegano il perché**, spesso con il difetto che c'era prima.

---

## Area 6: staging contro main

### 6.1 Lo stato dei due rami

- **`main`:** commit `a615b09`, «1.0.60: pulizia e ordine del codice (analisi di Fable, area 5)». Cartella pulita, niente fuori da git.
- **`staging`:** commit `a7a56b9`, «Ordine (analisi Fable, area 5, gruppo 3)». Il numero di versione scritto nei file è ancora 1.0.51.
- **Storia:** i due rami si sono separati alla 1.0.46 (`c8d60d2`). Da allora staging ha 133 commit suoi e `main` 12. È giusto così: le modifiche si riportano a mano e i rami non si uniscono mai. Vuol dire però che git non può dire «cosa manca»: conta solo il confronto dei file, che è quello fatto qui.
- **Il confronto:** 22 file diversi. 2 esistono solo su staging, 0 solo su `main`, 20 hanno contenuto diverso. Tutto il resto, cioè server, Lobby 3D, flipper, biliardo, cinema, Ruggine, prove, è identico.

### 6.2 File per file

**Solo su staging**

| File | Cos'è | Proposta |
|---|---|---|
| `public/gara/sprint.js` (195 righe) | la modalità Sprint di F1: corsa in tempo reale contro l'IA | **togliere da staging** |
| `blender/auto.blend` (276 KB) | il sorgente di Blender dell'auto di F1. Il modello che ne esce, `public/gara/models/auto.glb`, è già su `main` | **portare su `main`**: è l'unico modello pubblicato il cui sorgente non è su `main` |

**Diversi per lo Sprint** (tutti da riportare uguali a `main`)

| File | Righe in più su staging | Cosa c'è |
|---|---|---|
| `public/gara/main.js` | +144, −7 | tutta la guida dello Sprint (vedi 6.3) |
| `public/gara/sound.js` | +60 | motore continuo e colpo del cambio |
| `public/gara/tutorial.js` | +10 | il fumetto «Sprint: si guida!» |
| `public/gara/gara.css` | +10 | i quattro tasti di modalità e i due pad per sterzare |
| `public/gara/index.html` | +5, −4 | tasto «Sprint», pad, tasti di zoom, timbri |
| `public/gara/scene3d.js` | +1 | l'aggancio che fa avanzare lo Sprint a ogni fotogramma |

**Diversi per il calcio balilla**

| File | Differenza | Proposta |
|---|---|---|
| `balilla-hub.js` | +17 righe (`:168-184`): chi si ricollega con una connessione nuova mentre quella vecchia, morta, tiene ancora il posto, si riprende subito il suo posto | **portare su `main`**. Su `main` oggi quella persona resta spettatrice finché il posto vecchio non si libera da solo, cioè fino a 30 secondi (`SEAT_GRACE`, `balilla-hub.js:22`), con la partita in pausa |
| `tests/balilla-bar.test.mjs` | +26 righe: la prova di quel caso | **portare su `main`** insieme |
| `public/lobby3d/balilla-rules.js` | 2 righe (`:139` un commento, `:441` la chiamata): in allenamento la palla ferma si rimette da sola se non ci arrivano le aste **di chi gioca**; su `main` si guardano tutte le aste, anche quelle ferme del lato vuoto | **portare su `main`**. Su `main` oggi, da soli, una palla ferma davanti alle aste del lato vuoto resta lì finché non premi Spazio |
| `public/lobby3d/balilla.js`, `public/lobby3d/lobby3d.js` | 1 riga l'uno: solo il timbro `?v=` | **lasciare**: si sistemano da soli con `npm run stamp` quando i due file sopra sono uguali |

**Diversi per l'ambiente di prova** (voluti)

| File | Differenza | Proposta |
|---|---|---|
| `.github/workflows/tests.yml` | su staging le prove di GitHub partono solo per `main`; su `main` per ogni ramo | **portare su `main`**: per `main` non cambia niente e il file diventa uguale |
| `scripts/deploy-gate.mjs` | +5 righe: su staging si pubblica senza aspettare le prove | **portare su `main`**: lì la riga non scatta mai (il ramo non è `staging`) |
| `wrangler.jsonc` | +1 riga di commento | **portare su `main`** |
| `docs/ambiente-di-prova.md` | spiega che staging pubblica senza prove; dice «Prove in corso su staging: Lobby 3D, F1 Sprint, Ruggine 89» (`:12`) | **aggiornare, poi portare su `main`**: quella riga non è più vera (Lobby 3D e Ruggine sono su `main`, lo Sprint va tolto) |

**Diversi per il numero di versione**

| File | Differenza | Proposta |
|---|---|---|
| `package.json`, `package-lock.json`, `api.js`, `public/app.js`, `public/index.html` | 1.0.51 su staging, 1.0.60 su `main`; in `app.js` e `index.html` anche i timbri che seguono | **allineare staging**: dopo ogni rilascio dare a staging lo stesso numero di `main` (`npm run release -- 1.0.60`). Non serve a chi usa l'app; serve a tenere il confronto pulito, così una differenza vera si vede subito |

### 6.3 Lo Sprint di F1: dove si trova

Va tolto del tutto. È solo su staging, in questi punti (numeri di riga di staging):

- **`public/gara/sprint.js`**: tutto il file (fisica, cambio a 7 marce, guida dell'IA).
- **`public/gara/main.js`:**
  - `:9` l'importazione di `sprint.js`;
  - `:77-78` `SPRINT_MAX` e il numero massimo di auto;
  - `:90` la modalità `'sprint'` tra quelle ricordate sul telefono;
  - `:134-135` il testo di spiegazione in «Nuova gara»;
  - `:274-275` `stopSprint()` e il salto a `startSprint` dentro `startRace`;
  - `:529` il tasto «Centra», che ha un ramo per lo Sprint;
  - `:537` `stopSprint()` dentro «Nuova pista»;
  - `:562-690` il blocco «Sprint: corsa in tempo reale»: zoom, motori, `startSprint`, `sprintInput`, `sprintFrame`, `sprintHud`, `sprintEnd`, i pad, i tasti della tastiera;
  - `:929` `get sprint()` nell'aggancio di prova.
- **`public/gara/index.html`:** `:36` il pad (`id="pad"`), `:38` i tasti di zoom `zOutR` e `zInR`, `:47` il tasto «Sprint» e la classe `modes`.
- **`public/gara/gara.css`:** `:85-94` (`.row.modes` e `.pad`).
- **`public/gara/sound.js`:** `:80-137` (`makeEngine` e `shift`), usati solo dallo Sprint.
- **`public/gara/tutorial.js`:** `:28-37` (il passo `sprint`).
- **`public/gara/scene3d.js`:** `:2082` (`onFrame`).
- **`docs/ambiente-di-prova.md`:** `:12`.

**Non c'entrano:** la parola `sprint` in `public/lobby3d/lobby3d.js` è il tasto per correre nella Lobby 3D (c'è anche su `main`). Non ci sono prove dello Sprint, né niente sul server.

**Il modo più sicuro per toglierlo:** dato che in quei sei file le differenze con `main` sono solo lo Sprint e i timbri, basta prendere da `main` le loro versioni, cancellare `sprint.js` e lanciare `npm run stamp`. Dopo, tutta la cartella `public/gara/` è identica a `main`.

**Cosa resta sui telefoni di chi l'ha provato:** due valori in memoria (`gara.sprintZoom` e la modalità `sprint` dentro `binotto-f1-setup`). Non danno fastidio: la modalità sconosciuta viene ignorata e si riparte da «Contro l'IA».

### 6.4 Solo su main

- **Nessun file.**
- **Nel contenuto:** il numero di versione 1.0.60; le prove di GitHub che partono per ogni ramo; la versione vecchia del documento sull'ambiente di prova; nel balilla la rimessa che guarda tutte le aste. Sono le stesse differenze di 6.2 viste dall'altra parte: `main` non ha niente che manchi a staging.

### 6.5 Fuori da git, nella cartella di staging

- **`blender/binotto-gt.blend`:** modificato e non salvato in un commit. Non so se il modello pubblicato (`public/lobby3d/models/binotto-gt.glb`) corrisponde alla versione modificata o a quella salvata.
- **Nove copie di sicurezza di Blender** (`.blend1`): `binotto-gt`, `divanetto`, `divano_lobby`, `drone`, `flipper`, `personaggio`, `sgabello`, `tavolo-balilla`, `tende`. Non sono in git e non sono ignorate, quindi compaiono a ogni controllo.
- **`blender/drone.blend1`:** è la copia di un file che in git non c'è più (il drone è stato tolto con il commit `70b731b`).
- **Le cartelle di Blender non vengono pubblicate:** Cloudflare serve solo `public/`. I sorgenti pesano circa 10 MB nel repo, ma non arrivano ai telefoni.

### 6.6 Rischi nel portare su main quello che resta

**R1. Ripresa del posto: stessa persona su due dispositivi** — media

- **Dove:** `balilla-hub.js:170-184`.
- **Cosa succede:** il blocco toglie dal tavolo ogni altra connessione della stessa persona, anche se è viva. Se la stessa persona ha la Lobby 3D aperta sul telefono e sul computer e tutti e due sono al tavolo, il telefono chiede il posto ogni 3 secondi quando non è seduto: i due dispositivi si rubano il posto a vicenda.
- **Quanto è probabile:** poco, ma chi prova l'app (telefono più Telegram Desktop) ci può cadere.
- **Rimedio possibile:** prendere il posto solo se la connessione vecchia tace da qualche secondo (c'è già `seenAt`).

**R2. Ripresa del posto: lato diverso** — bassa

- Se la connessione nuova chiede l'altro lato, quella vecchia viene tolta senza passare da `leave` (`:174-175`): non si fermano le sue aste e non si avvisa nessuno fino al passo dopo. Subito dopo la persona si siede dall'altra parte, quindi di solito non si nota.

**R3. Rimessa in allenamento** — bassa

- La riga nuova si fida del fatto che in allenamento «chi rimette» sia il lato di chi gioca. È così (`balilla-hub.js:289-290`), e quel codice è già uguale su `main`. Le regole girano anche sul server: va pubblicata insieme, telefono e server, come sempre.

**R4. Il metodo: file con versione e timbri** — media

- `public/app.js`, `public/index.html`, `public/lobby3d/balilla.js` e `public/lobby3d/lobby3d.js` contengono il numero di versione o timbri `?v=` diversi tra i rami. Copiandoli interi da staging si porta su `main` la versione 1.0.51 o un timbro sbagliato.
- **Regola:** copiare interi solo i file senza versione (`balilla-hub.js`, `balilla-rules.js`, la prova, i file dell'ambiente di prova), poi su `main` `npm run stamp` e `npm run release:check`. Il controllo ferma l'errore, ma solo se lo si lancia.

**R5. Togliere lo Sprint a metà** — media, vale per staging

- `main.js` aggancia i tasti dello Sprint appena parte (`$('pad')`, `$('zOutR')`, `$('zInR')`). Se si toglie il tasto dalla pagina ma non il codice, o si cancella `sprint.js` lasciando l'importazione, F1 non parte più per niente. I sette punti vanno tolti insieme.

**R6. Ruggine 89 è già pubblico** — da decidere

- Su `main` il cabinato «Ruggine 89» è sempre presente nella sala giochi della Lobby 3D (`public/lobby3d/lobby3d.js:1010`) e apre il gioco a tutto schermo (`:1119-1125`). Non è nell'elenco dei giochi della Lobby classica (`public/index.html` e `public/games-catalog.js` non lo nominano).
- Se era inteso come prova, oggi lo vedono tutti. Se va bene così, basta correggere il documento che lo dà ancora «in prova su staging».

**R7. Le prove su staging non girano su GitHub** — bassa

- È voluto, ma vuol dire che quello che si porta su `main` viene provato da GitHub solo dopo il commit su `main`. Prima di portare conviene lanciare a mano tutti i passi su `main`, come già fai.

---

## Area 7: prove

### 7.1 Cosa coprono gli 8 passi della CI

Tempi misurati su questo computer; tutti passano.

| # | Passo | Cosa controlla | File | Tempo |
|---|---|---|---|---|
| 1 | `release:check` | lo stesso numero di versione in sei punti e i timbri `?v=` aggiornati | — | 1 s |
| 2 | `format:check` | la formattazione di 54 file scelti a mano (un terzo del codice, vedi Area 5) | — | 2 s |
| 3 | `npm test` | regole di tutti i giochi da tavolo con partite complete; limiti e controlli del server (accessi, collegamenti, grandezza delle richieste, risultati, errori); calcio balilla, flipper, biliardo, F1, golf, Moto Trial; avvisi dei turni; radio; piccoli moduli della pagina | 36 | 49 s |
| 4 | `test:ui` | la pagina principale dentro un browser finto: Scopa, tutorial, avvio di Moto Trial e Golf, classifica | 1 (320 controlli) | 5 s |
| 5 | `test:simulator` | Binotto Simulator: fisica, sessioni, campionato, sponsor, avvisi, interfaccia | 17 | 32 s |
| 6 | `test:access` | 13 percorsi rifiutano accessi falsi, sessioni scadute, chi non è del gruppo | 1 | 1 s |
| 7 | `test:table-runtime` | dentro il server vero impacchettato: tavoli contro il computer, orologio dei turni, backup, F1, Biliardo | 5 | 46 s |
| 8 | `test:multiplayer-runtime` | dentro il server vero: spettatori, Forza 4, UNO, Scarabeo, navale, Briscola, Moto Trial, Pong, Number Connect, Cinema, Golf | 1 (253 controlli) | 8 s |

In tutto 61 file di prove e circa 2.280 controlli, in poco meno di due minuti e mezzo.

**Cosa non coprono per costruzione:** niente gira in un browser vero né dentro Telegram; niente guarda cosa si vede sullo schermo; su `staging` la CI non parte (voluto).

### 7.2 Prove fragili

**T1. Una prova fallisce a caso** — media, [V] [P]

- **Dove:** `tests/table-rules.test.js:24` (`assert.equal(own.uno.hand.length, 7)`).
- **Cosa succede:** la prova crea un tavolo di UNO contro il computer e si aspetta 7 carte in mano. Ma il mazzo è mescolato a caso: se la prima carta scoperta è un «+2», il primo giocatore ne pesca due e ne ha 9.
- **Prova:** 150 esecuzioni di fila, 3 fallite, tutte con «actual: 9». È fallita anche una volta durante le mie prove sui fusi orari.
- **Quando pesa:** è nel passo «Test principali». Circa una pubblicazione su 50 verso `main` trova la croce rossa su GitHub, e il cancello di pubblicazione di Cloudflare si ferma, senza che ci sia niente di rotto.
- **Aggiornamento del 25 novembre 2026: corretta su `staging`** (non ancora in un commit). Le cause erano due:
  - le carte di UNO: la prova ora accetta 7 carte, o 9 dopo un «+2» d'apertura, e controlla che la mano mostrata sia quella del server;
  - una seconda, più rara (2 volte su 400), scoperta ripetendo la prova: `table-rules.js` leggeva l'orologio due volte per «creato» e «scade», e se in mezzo scattava il millisecondo la scadenza non era a 7 giorni esatti (`tests/table-rules.test.js:10`). Ora l'orologio si legge una volta sola.
  - Dopo: 1000 esecuzioni di fila, nessun fallimento.

**T7. Prove che aspettano tempi veri** — bassa, [V] [P]

- `tests/lobby-presence.test.mjs`: aspetta 210 e 260 millisecondi un invio che parte dopo 200. Dieci millisecondi di margine.
- `tests/simulator-runtime.test.js`: quattro attese da 1,6 a 3,5 secondi. `tests/ui-scopa.test.mjs`: 22 attese fino a 1,2 secondi. `tests/simulator-ui.test.js`: 20 attese fino a 0,55 secondi. `tests/table-ai-runtime.test.js` e `tests/turn-clock-runtime.test.js`: orologio dei turni accorciato ma vero.
- **Prova:** fatte girare tre volte, dodici alla volta (computer molto occupato): 165 esecuzioni, nessun fallimento. Oggi reggono; il rischio è su una macchina di CI più lenta.

**T8. Prove a copione unico** — bassa, [V]

- `tests/expedition-runtime.test.js` (253 controlli) e `tests/ui-scopa.test.mjs` (320) sono un solo copione ciascuna, con un solo server finto o una sola pagina che passa da una parte all'altra. Se un controllo all'inizio fallisce, tutto il resto non gira e non si sa se è rotto.
- `expedition-runtime` ha ancora il nome di Labyrinth e, senza argomento, cerca il server in `/tmp/labyrinth-…`, un percorso che su Windows non esiste.

**T9. Partite complete con il caso vero** — bassa, [V]

- Scopa (90 partite), UNO (72), Forza 4 (600), battaglia navale (60), Briscola (240) vengono giocate fino in fondo con mescolate casuali vere. È un ottimo controllo, ma se un giorno una fallisce non c'è un seme da cui rifarla uguale. È la stessa radice di T1.

**Cosa ho provato per cercare fragilità [P]**

| Prova | Quanto | Esito |
|---|---|---|
| Tutte le prove, 25 volte l'una | 1.331 esecuzioni | nessun fallimento |
| `table-rules.test.js` da sola | 150 esecuzioni | 3 fallimenti (T1) |
| Tre fusi orari (Pacifico +14, Los Angeles, UTC) | 165 esecuzioni | un solo fallimento, quello a caso di T1 |
| Computer occupato: 12 prove insieme, 3 giri | 165 esecuzioni | nessun fallimento; la più lenta 34 s (`biliardo.test.js`) |
| Orologio spostato su 5 date (cambio dell'ora di marzo e ottobre, Capodanno, domenica notte, 29 febbraio) | 275 esecuzioni | 53 file su 55 passano sempre |

Le due che non passano con l'orologio spostato (`access-runtime`, `simulator-runtime`) non sono fragili: usano il server vero, che tiene l'orologio giusto mentre la prova lo aveva spostato. Con questo metodo non si possono giudicare.

**Dipendenza dal sistema:** non ne ho trovate di attive. Gli a capo di Windows sono gestiti dove servono (`tests/simulator-layout.test.js:15`). I passi 7 e 8 hanno bisogno di `wrangler` per impacchettare il server: **[S]** senza rete potrebbero non partire.

### 7.3 Zone importanti senza prove

**T2. Numerazione di tavoli e sale** — media, [V]

- **Dove:** `lobby-hub.js:497-499` (il primo numero libero) e `:586` (il numero resta quando la sala si aggiorna).
- **Cosa c'era:** nella parte di Labyrinth di `expedition-runtime.test.js`, tolta con il commit `49bfc59`, c'erano i controlli «la prima sala è la 1, la seconda la 2; cancellata la 1, due sale create nello stesso istante prendono 1 e 3; la 2 resta 2». Era l'unico punto che provava due creazioni contemporanee e il riuso dei numeri.
- **Oggi:** nessuna prova. Se la numerazione si rompe (due sale con lo stesso numero, numeri che crescono senza fine) non se ne accorge nessuno.

**T3. Il 40% del codice del telefono** — media, [V]

- 53 file sorgenti su 165 non sono toccati da nessuna prova: 923 KB su 2.337.
- **I più grandi:** `public/lobby3d/lobby3d.js` (143 KB), `public/gara/scene3d.js` (127), `public/biliardo/scene3d.js` (49), `public/arcade/acquedotto.js` (48), `public/biliardo/main.js` (46), `public/gara/main.js` (40), `public/lobby3d/flipper3d.js` (36), `public/radio.js` (35), `public/lobby3d/balilla.js` (29).
- **Tutta la Lobby 3D** è qui: scena, comandi, sgabelli, cinema, mixer, flipper e balilla visti dal telefono.
- **Anche pezzi piccoli ma delicati:** i collegamenti dei giochi (`f1-link.js`, `biliardo-link.js`, `golf-link.js`, `moto-link.js`), `public/games-catalog.js`, `public/settings.js`, `public/splash/intro.js`, e i due moduli nuovi `public/frame-errors.js` e `public/haptic.js`.
- **Perché è così:** il 3D non gira senza scheda grafica, e la Lobby 3D è una funzione sola (Area 5, Q1): non c'è niente di piccolo da provare.

**T4. Collegamento della Lobby** — media, [V]

- **Sul server:** la risposta al «ping» (`worker.js:710-712`) non è provata da nessuna prova. Sono provati il tetto di 3 collegamenti a persona e l'invio delle presenze.
- **Sul telefono:** la logica «riapri solo se chiuso o muto», il ping ogni 25 secondi e la coda dei messaggi del flipper stanno dentro `public/app.js` e non si possono provare da soli.
- **Quando pesa:** è il pezzo che ha causato i problemi C, D ed E dell'Area 2. Una modifica che lo rompe si vede solo dentro Telegram.

**T5. Calcio balilla a più giocatori** — media-bassa, [V]

- **Cosa c'è:** tre file (`balilla-bar`, `balilla-serve`, `seat-grace`), 61 controlli, con collegamenti finti dentro `BalillaHub`. Coprono: ingresso, due posti per lato, lato pieno, rimessa, pausa se uno tace, posto ripreso, posti fantasma.
- **Cosa manca:** i comandi di ognuno sulla propria coppia di aste quando c'è un compagno; il ripristino dei posti dopo una pausa del server (`restore`); tutto il giro vero, cioè i messaggi `balilla` che passano da `worker.js`, l'obbligo di essere nel club, l'app nascosta per 30 secondi.

**T6. Altre zone** — media-bassa, [V]

- **Lavagna:** `blackboard-server.js` (22 KB) ha prove solo su chi può cancellare e sui limiti. Entrare, disegnare, cancellare, indovinare a Pictionary: niente.
- **Flipper Binotto GT:** `public/flipper/physics-gt.js` non è importato da nessuna prova. `tests/physics-edges.test.mjs` prova solo il Grand Prix.
- **Sgabelli e classifica del flipper:** provati come moduli, mai attraverso i messaggi veri del collegamento.
- **Solo dentro il server impacchettato**, senza prove dirette: `worker.js`, `backup.js`, `pong-server.js`, `moto-trial-server.js`, `table-strategy.js`, `telegram-bot.js`. Va bene così, ma un errore lì si legge male.

### 7.4 Cose fatte bene

- Ogni gioco da tavolo viene giocato fino in fondo centinaia di volte.
- Il server vero impacchettato viene acceso nelle prove: non solo i pezzi, anche l'insieme.
- Le correzioni delle aree 1-6 hanno ognuna la sua prova (`absent-players`, `seat-grace`, `server-failure`, `physics-edges`, `arcade-result`, `abuse-limits`…).
- `npm test` ora trova da solo i file e li elenca tutti se falliscono.
- Nessuna dipendenza dal fuso orario o dalla data, nemmeno nei giorni del cambio dell'ora.

---

## Area 8: esperienza d'uso

### 8.1 Telefono e computer insieme

**U1. Calcio balilla senza scritte di stato** — media, [V]

- **Dove:** `public/lobby3d/balilla.js` (funzione `receive`: quando arriva lo stato dal server non scrive più niente; il pannello che lo faceva è stato tolto con la pulizia dell'Area 5), `:409` (l'unica scritta rimasta, «ATTACCO» o «DIFESA», è dentro il pad del telefono).
- **Cosa non viene detto:** se sei seduto o stai solo guardando; se il lato è pieno; se la partita è in pausa perché un giocatore non si fa sentire; a chi tocca far uscire la pallina; il punteggio, che si legge solo sulle palline del segnapunti.
- **Quando:** ti avvicini al tavolo con due persone già dal tuo lato e premi «Gioca». La vista va sul tavolo, le aste non rispondono e niente ti dice perché.
- **Su computer in più:** non c'è scritto nemmeno quale coppia di aste comandi. Lo dice solo il colore ottone delle manopole.

**U2. Messaggi d'errore sotto la Lobby 3D** — media, [V]

- **Dove:** `public/app.js:143` (`err` scrive nel riquadro `#error` della pagina classica), il foglio di stile in testa a `public/lobby3d/lobby3d.js` (la 3D copre tutta la pagina), `public/app.js:74` e `:123` (se la Lobby classica è libera, dopo due controlli a 0,7 secondi la 3D si riapre da sola; il controllo non guarda se c'è un errore mostrato).
- **Quando:** dalla 3D apri un tavolo di scacchi ma ne hai già uno aperto. La 3D si chiude, compare «Hai già un tavolo aperto di questo gioco: lo trovi nella campanella», e dopo un secondo e mezzo la 3D torna e lo copre. Lo stesso per «Troppe connessioni», «Hai aperto troppi tavoli di fila» e ogni errore di apertura.
- **Collegamento perso:** la scritta «● In diretta / Riconnessione…» è solo nella Lobby classica. Nella 3D, se il collegamento cade, gli altri personaggi si fermano e niente lo dice.

**U6. Nomi diversi per la stessa cosa** — media-bassa, [V]

- **Settings e Impostazioni:** la scheda e i tasti «‹ Settings» nell'app; «Impostazioni» sull'avviso della lavagna nella 3D; «⚙ Settings» disegnato sulla lavagna (`public/lobby3d/textures.js`).
- **Blackboard e Lavagna:** «Sale Blackboard», «Blackboard spazio libero» nell'app; «Lavagna» nella 3D e nei messaggi.
- **Tavolo, sala, stanza, partita, gara:** «Stanza inesistente o scaduta.», «La sala Pong è stata chiusa.», «Partita chiusa.», «Gara chiusa.», «Questa sala è stata chiusa.» per dire la stessa cosa.
- **Il turno:** «Non tocca a te.», «Non è il tuo turno.», «Non è il tuo turno di tiro.».
- **L'accesso:** cinque frasi diverse per «riapri l'app da Telegram».

**U9. Inglese rimasto e messaggi poco chiari** — bassa, [V]

- **Inglese nell'app:** «Settings», «Debug», «Live», «Blackboard», «Mini App». Nei flipper il gergo è voluto (Pit stop, Safety car, Jackpot, Multiball, Tilt). I nomi dei giochi in inglese sono nomi.
- **Un messaggio in inglese:** «DNS unavailable» (`radio-dns.js:12`).
- **Tecnici:** «WebSocket richiesto.» in quattro file; «BOT_TOKEN mancante.» (lo vede solo chi amministra).
- **Generici:** «Richiesta non valida.» e «Operazione non disponibile.», 11 volte in tutto: non dicono cosa è andato storto né cosa fare.
- **Il resto è buono:** su 353 messaggi d'errore, 267 diversi, quasi tutti in italiano semplice e con il motivo.

**U10. Caratteri piccoli e un testo vecchio** — bassa, [V]

- 288 punti con caratteri sotto i 12 px: 128 nel cruscotto del Simulator (fino a 7 px), 55 nel resto del Simulator, 47 in `public/app.css` (fino a 9,5 px), 19 nel Cinema, 18 in Giulio Simulator. Nella 3D le barre dei flipper sono a 11 px.
- C'è la scelta «Dimensione del testo» in Settings, che ingrandisce tutta la pagina (`public/settings.js:15`), 3D compresa: bene. Ma arriva al massimo a 1,25 volte: 7 px diventano 9.
- **Testo di Informazioni non più vero:** «La Lobby mostra nome, username e foto forniti da Telegram» (`public/index.html:62`). Dopo le correzioni dell'Area 1 lo username non viene più mandato agli altri.

### 8.2 Telefono (Android e iPhone dentro Telegram)

**U4. Scritte da tastiera sul telefono** — media, [V]

- **Flipper:** il display dice «PREMI E PER GIOCARE» (`public/lobby3d/flipper3d.js:145`), «E PER GIOCARE · 5 PALLINE» (`:818`, `:829`), «E per giocare» (`:793`) e a fine partita «S per ricominciare» (`:785`). Sul telefono non ci sono né E né S: si gioca con il tasto d'azione e si ricomincia toccando.
- **Sgabello:** i tasti sul telefono si chiamano «Prendi · G», «Posa · G», «↑ W», «↓ S» (`public/lobby3d/lobby3d.js:570-571`, `:604`). Le lettere sono i tasti della tastiera.
- **Fatto bene altrove:** il tasto d'azione aggiunge «(E)» solo su computer (`lobby3d.js:1734-1736`), e «Vista dagli occhi (V)» perde la lettera sul telefono (`:1283-1284`).

**U5. Comandi senza nome o spiegazione** — media-bassa, [V]

- **Balilla:** i due pad per inclinare la vista e per lo zoom mostrano solo «↕» e «🔍» (`balilla.js:248`, `:251`) e non hanno un nome per chi usa la lettura dello schermo. L'ingranaggio apre una «Taratura» con numeri grezzi («Pad: scorrimento 1.00», `:263` e seguenti).
- **Flipper:** la leva si tira tenendo premuto in basso al centro, ma la zona non è disegnata: ci sono solo tre barre con le scritte. La scossa non c'è (Area 3).
- **Spiegazioni invisibili:** 28 punti del codice mettono la spiegazione nel `title`, che compare passando il mouse. Sul telefono non compare mai.
- **Barra in alto:** sotto i 520 punti di larghezza i tasti si restringono e il testo viene tagliato con i puntini (regola `@media (max-width:520px)` nel foglio di stile di `lobby3d.js`): «✕ Lobby classica» e «Vista dagli occhi» possono non leggersi per intero. **[S]** Da guardare su un telefono stretto.

**Android e iPhone:** nelle scritte non c'è differenza. Le differenze note sono tecniche e stanno nell'Area 3: volumi su iPhone, tasto del silenzioso, tastiera sopra la chat della bacheca, voce del flipper assente su Android.

### 8.3 Computer (Telegram Desktop)

**U3. Comandi che non si possono scoprire** — media, [V]

- **Dove sono spiegati:** solo in Settings → Personaggio e pallina → «Comandi della Lobby 3D» (`public/index.html:62`): camminare, guardarsi intorno, aprire, abbassarsi, colpo, parata, sedersi. Sullo schermo della 3D non c'è niente (l'avviso iniziale è stato tolto).
- **Cosa manca del tutto, anche in Settings:**
  - **Flipper:** Z e M (o Maiuscole, o frecce) per i flipper; S, freccia giù o Invio per la leva; Spazio per la scossa. La riga d'aiuto sotto il flipper (`flipper3d.js:446`) parla di «tocco breve» e di «Spazio scossa», ma non dice quali tasti muovono i flipper.
  - **Calcio balilla:** Q cambia coppia, 1 e 2 la scelgono, Spazio fa uscire la pallina, E lascia il tavolo, + e − cambiano la sensibilità.
  - **Sgabello:** G lo prende e lo posa, W e S lo alzano e abbassano, Spazio molleggia. (G compare nel tasto d'azione, il resto no.)
  - **Pong del cabinato:** I e K (compare solo dopo averlo acceso).
  - **Bacheca:** Esc per tornare a camminare.
- **Mouse agganciato:** il primo clic nella 3D aggancia il mouse alla vista (`lobby3d.js:1546-1548`). Per liberarlo serve Esc, ma non è scritto da nessuna parte. Finché è agganciato non si possono toccare i cursori del volume né i tasti in alto.

**U7. Al balilla Esc ti fa alzare** — media-bassa, [V]

- **Dove:** `balilla.js:378-385`: quando il mouse si sgancia mentre la finestra è attiva, il tavolo si chiude.
- **Quando:** stai giocando, premi Esc per liberare il mouse (per esempio per abbassare il volume): perdi il posto.

**U8. Tab finisce sotto la 3D** — bassa, [V]

- La 3D copre la pagina classica ma non la spegne (nessun `inert`). Con Tab il fuoco passa ai tasti della pagina sotto, che non si vedono; Invio li preme.
- **Lettura dello schermo:** la 3D è un disegno, senza descrizioni. L'uscita però c'è ed è il primo tasto: «✕ Lobby classica», con il suo nome.

### 8.4 Cose fatte bene

- Quasi tutto è in italiano semplice: su 1.092 scritte raccolte, le sospette in inglese sono 11, quasi tutte nomi.
- Gli errori del server dicono quasi sempre il motivo e spesso cosa fare.
- Tutte le pagine hanno la lingua dichiarata; nessun tasto delle pagine è senza nome; gli errori della pagina classica sono annunciati (`role="alert"`).
- Il fuoco da tastiera si vede (21 regole `:focus-visible`), e chi ha chiesto meno animazioni viene rispettato in 10 punti.
- I tasti del telefono nella 3D sono grandi (46-58 punti) e rispettano i margini sicuri.
- La pagina dei comandi in Settings esiste ed è scritta bene: va solo completata.

---

## Area 9: verifica delle correzioni

**Cosa ho letto per intero:** `public/lobby-link.js`, `public/messages.js`, `public/games-filter.js`, `public/games-catalog.js`, `public/lobby3d/help.js`, le prove nuove (`lobby-link`, `balilla-runtime`, `balilla-restore`, `game-links-network`, `games-filter`), e le differenze tra `fa79eab` e `5e6e881` di `public/app.js`, `public/lobby3d/lobby3d.js`, `balilla.js`, `flipper3d.js`, `textures.js`, `public/index.html`, `public/app.css` e dei 34 file toccati dal commit dei messaggi. **Solo a campione:** i 16 commit delle aree 1-6 (`socket-limits.js`, la ripresa del posto in `balilla-hub.js`). **Non fatto:** nessuna prova a occhio su telefono o su Telegram Desktop; tutto quello che riguarda «come appare» è [S].

### 9.1 Cose rotte o peggiorate dalle correzioni

**V1. La Lavagna è sparita dall'atrio della Lobby 3D (gravità media-alta, [V], anche su `main`).**

- **Causa.** La chiave di ogni gioco si ricava dal titolo della sua scheda (`public/games-catalog.js:62-64`). Il commit `b9559ab` ha cambiato il titolo da «Blackboard spazio libero» a «Lavagna spazio libero» (`public/index.html:39`): la chiave è passata da `blackboard-spazio-libero` a `lavagna-spazio-libero` ([P]: ho eseguito la stessa funzione sui due titoli).
- **Dove resta la chiave vecchia.** `public/lobby3d/lobby3d.js:523`, `:733`, `:736`, `:1042`, `:1859` e il colore in `public/games-catalog.js:24`.
- **Cosa succede al giocatore, telefono e computer.**
  - La Lavagna appesa al muro dell'atrio, con il disegno che si aggiorna dal vivo, non viene più costruita (`lobby3d.js:733-737`) e il disegno non viene più chiesto al server (`:1859-1861`). Non c'è più il punto «Lavagna» a cui avvicinarsi.
  - In sala giochi compare un cabinato in più, con la scritta «lavagna spazio libero» in minuscolo e il colore dei giochi sconosciuti (`lobby3d.js:1042-1043`). Aprendolo si arriva comunque alla Lavagna.
  - Nella pagina Giochi l'icona della Lavagna ha perso il suo colore verde (prende il colore del tema).
  - Chi aveva messo la stella alla Lavagna l'ha persa, e l'icona è tornata in fondo all'ordine scelto a mano: preferiti e ordine sono salvati sul telefono con la chiave vecchia (`games-catalog.js:36`, `:74`, `:241`).
- **Su `main`.** Stesso titolo nuovo e stesse cinque righe vecchie: il difetto è in produzione dalla 1.0.62 (commit `0a881f8`; nella 1.0.61 il titolo era ancora quello vecchio).
- **Correzione proposta.** Subito: mettere `lavagna-spazio-libero` nei sei punti. Meglio: scrivere la chiave nella scheda (`data-game="..."` in `index.html`) invece di ricavarla dal titolo, così una rinomina non cambia più niente; e al primo avvio spostare stella e ordine dalla chiave vecchia alla nuova.

**V2. «Entra» dalla bacheca della 3D apre la partita sotto la 3D (gravità media, [S]).**

- **Meccanismo.** Aprendo la bacheca, l'elenco degli avvisi viene spostato dentro la 3D (`lobby3d.js:355`). Il tasto «Entra» di un avviso chiama `openGameRoom` (`public/notices.js:99-106`, `public/app.js:49`), che apre il tavolo o il riquadro del gioco. Nessuno nasconde la 3D: in `app.js` non c'è nessuna chiamata a `hide()`, e la 3D sta sopra tutto (livello 60 contro 20-30 dei riquadri dei giochi, `lobby3d.js:46`, `app.css:802-806`, `:1634-1654`, `:2617-2620`).
- **Cosa succede.** Il giocatore tocca «Entra» e non vede cambiare niente: la partita è aperta sotto. Per vederla deve chiudere la bacheca e uscire con «✕ Lobby classica».
- **Rapporto con le correzioni.** Il difetto c'era già. La proposta 8.9 lo rende un po' peggiore: la pagina sotto ora è spenta finché la 3D è aperta, quindi il tavolo aperto così non risponde nemmeno alla tastiera.
- **Correzione proposta.** In `openGameRoom`, se la 3D è aperta, chiuderla prima come fa un cabinato (`hide()` e poi `launched()`, vedi `lobby3d.js:2030-2032`). Da confermare a mano prima di toccare.

**V3. Computer con schermo tattile trattato da telefono (gravità media-bassa, [V] il meccanismo).**

- **Meccanismo.** «È un telefono» vale anche se il dispositivo ha soltanto la possibilità del tocco: `matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window` (`lobby3d.js:85`, `flipper3d.js:78` e `:456`, `balilla.js:226`, `public/settings.js:44`). Un portatile con schermo tattile usato con mouse e tastiera risponde sì.
- **Cosa è peggiorato.** Prima dipendevano da questo solo joystick e tasti. Dopo le proposte 8.3-8.6 dipendono anche: le scritte dei flipper («TOCCA PER GIOCARE»), i tasti dello sgabello senza lettere, la riga di stato del balilla (senza «premi Spazio», «Q cambia», «E lascia il tavolo»), il tasto «?» e la pagina dei comandi, che su quel computer elencano i comandi del telefono. I tasti della tastiera funzionano, ma non sono più scritti da nessuna parte.
- **Correzione proposta.** Considerare telefono solo chi ha il tocco come puntatore principale (`(pointer: coarse)` da solo), e passare alla disposizione a tocco al primo tocco vero (era la proposta 3.16).

**V4. Ricerca dei Giochi: «undefined» nel testo cercato (gravità bassa, [P]).**

- **Causa.** `public/games-filter.js:33` unisce titolo e descrizione; la scheda del Golf non ha descrizione (`index.html:53`) e al suo posto finisce la parola `undefined`.
- **Cosa succede.** Cercando «un» (per UNO), «fine», «def» esce anche il Golf. Ho eseguito la riga: il testo cercato è `golf with your gay friends undefined`.
- **Perché la prova non l'ha visto.** La scheda finta di `tests/games-filter.test.mjs:10` ha sempre una descrizione.
- **Correzione proposta.** `(card.querySelector('p')?.textContent || '')` e un caso di prova senza descrizione.

**Da guardare a occhio: caratteri portati a 12 px in spazi stretti (gravità bassa, [S]).** Il commit `4a1cf1b` ha alzato 47 misure in `app.css`, alcune da 9,5 o 10 px. Tre stanno in riquadri a misura fissa e vanno guardate su un telefono stretto: `.connection-pill` (larga al massimo 90 px, `app.css:921-926`, con dentro «Riconnessione…»), `.game-badge` (senza a capo, `:1019-1026`, da 9,5 a 12 px) e `.notices-count` (cerchio di 18 px con numeri a due cifre).

**Altre piccole cose.**

- `public/lobby3d/balilla.js:397-399`: `blurredAt` e `hadLock` non servono più a niente dopo che Esc non fa più alzare.
- `public/ruggine/main.js:193`: sul telefono compare «NITRO! (Shift)».
- `public/lobby3d/help.js:52-58`: nei comandi del flipper su computer manca «Spazio = scossa» (c'è solo nella riga in basso mentre giochi).
- `package.json`, `format:check`: i file nuovi (`public/lobby-link.js`, `public/messages.js`, `public/games-filter.js`, `public/lobby3d/help.js`) non sono nell'elenco dei file controllati.

### 9.2 Cose controllate e trovate a posto

- **`public/messages.js` (lo usano 30 file e una prova).** Le 14 frasi sono tutte usate e nessun file ne chiede una che non esiste ([P], contate con un programma). I codici di risposta non sono cambiati. Nessun punto del telefono confronta il testo di un errore per decidere cosa fare (ho cercato i confronti in tutto `public/`), quindi cambiare le frasi non rompe nessun comportamento. I sei file del telefono lo caricano tutti con lo stesso timbro.
- **`public/lobby-link.js`.** Confrontato riga per riga con il codice che stava in `app.js`: stessi passi nello stesso ordine (presenza, poi coda dopo 800 ms, poi avviso alla 3D). Nessuna variabile vecchia rimasta in `app.js`. `lobbyAlive` e `connectLobby` ora sono costanti, ma sono usate solo dopo la riga in cui nascono (`app.js:429`, usi a `:535`, `:567`, `:584`, `:751`, `:795`).
- **`inert`.** Spegne solo le schede e le pagine (`lobby3d.js:2056-2058`). Dialoghi, radio, messaggio d'errore e riquadri dei giochi stanno fuori dalle pagine (`index.html:71-94`) e restano vivi. Chat e avvisi vengono spostati dentro la 3D quando si apre la bacheca, quindi funzionano. Tutte le uscite dalla 3D passano da `hide()`, che riaccende la pagina come prima cosa (`:2060`).
- **Tasti del telefono in `.l3d-dock`.** L'ordine è fisso (volumi, sgabello, seduto, azione). I riquadri con `display:flex` scritto a mano spariscono lo stesso quando sono nascosti, grazie alla regola generale `[hidden]` di `app.css:285`. In verticale la colonna non arriva alla barra in alto nemmeno nel caso peggiore (a conti fatti sulle misure del codice, circa 380 px dal basso su 640; non misurato su uno schermo). In orizzontale su un telefono basso, con tre volumi insieme, può arrivarci: [S], da guardare.
- **Filtro dei Giochi.** Nasconde le icone con una classe e non con `hidden` (`games-filter.js:60`): l'elenco dei giochi che la 3D legge dalle schede (`app.js:98`) non cambia mentre il filtro è attivo. L'ordine scelto trascinando si salva giusto anche con il filtro acceso.
- **Rinomine.** «Impostazioni» è ovunque nelle scritte; «stanza» non compare più in nessuna scritta; il titolo «Lavagna spazio libero» è uguale nei due punti che lo confrontano (`public/arcade-link.js:85`, `:286`). L'unico danno è V1.
- **Tasto «?».** Ho confrontato le righe di `help.js` con i tasti veri di `lobby3d.js:1538-1569`, `flipper3d.js:538-552` e `balilla.js`: corrispondono. Il tasto H non si attiva mentre si scrive nella chat della bacheca né con la radio aperta.

### 9.3 Casi che le prove nuove non coprono

| Prova | Cosa non copre | Perché conta |
|---|---|---|
| nessuna | **V9.** Le chiavi dei giochi usate dalla 3D (`ARCADE`, `BOARD`, Lavagna, Cinema, Biliardo, Ruggine) contro le schede di `index.html` | V1 è passato da tutta la CI. Basta una prova che legge i due file |
| `games-filter` | Scheda senza descrizione (V4); la parte che lavora sulla pagina (barra sopra le icone, tasto premuto, «Nessun gioco trovato») | la prova usa solo schede finte complete |
| `lobby-link` | **V5.** Messaggio mandato su un collegamento aperto ma muto: `send` risponde «mandato» (`lobby-link.js:84-88`) e il messaggio non arriva mai; la riapertura avviene fino a 30 secondi dopo e non lo rimanda | il punteggio del flipper di fine partita si perde proprio quando la rete cambia |
| `lobby-link` | Collegamento che resta «in apertura» senza mai aprirsi: `alive()` non fa niente (`:69`) e non c'è un tempo massimo | su rete mobile l'apertura può restare appesa a lungo |
| `lobby-link` | Il giro dei 25 secondi e il ritorno nell'app: sono rimasti in `app.js:535`, `:584`, `:795` | la proposta 7.4 li voleva nel modulo provato |
| `balilla-runtime` | **V6.** Stessa persona da due dispositivi vivi: il secondo non deve rubare il posto (`balilla-hub.js:176`, `:221`) | è la condizione aggiunta dalla proposta 6.2; è provato solo il caso opposto |
| `balilla-runtime` | Posto liberato dopo 30 secondi di silenzio, un gol contato attraverso il server, fine partita e «ancora», 2 contro 1 | la prova arriva fino alla pausa |
| `balilla-runtime` | Riavvio del server con i posti rimessi (dichiarato nella prova: Miniflare non lo sa fare) | resta provata solo la funzione `restore`, da sola |
| `expedition-runtime` | App nascosta e posto tenuto 30 secondi, nel server vero (proposta 7.3, terza parte) | c'è solo la prova del modulo (`seat-grace`) |
| `game-links-network` | Golf, Moto Trial e Pong sul telefono | provati solo F1 e Biliardo |
| nessuna | Errori mostrati dentro la 3D e 3D che non si riapre sopra un errore (8.2); pagina spenta con `inert` (8.9); righe di `help.js` contro i tasti veri (8.3) | sono tutte in file che non si possono caricare senza la grafica |

**V6 in dettaglio (gravità bassa, [V]).** Con la stessa persona al tavolo da telefono e da computer, il server rifiuta il secondo (`balilla-hub.js:221`) senza dire perché. Sul secondo dispositivo la riga di stato sceglie tra «Lato pieno: stai guardando» e «Aspetto il posto…» (`balilla.js:461-465`): se il lato non è pieno resta «Aspetto il posto…» per sempre. Correzione: il server manda il motivo, o il telefono riconosce che il posto è già suo, e la riga dice «Stai già giocando da un altro dispositivo».

### 9.4 Punti dichiarati fatti nei commit, ma fatti a metà

| Proposta | Commit | Cosa manca | Stato |
|---|---|---|---|
| 8.7 nomi unici | `b9559ab`, `e1481b8` | La chiave della Lavagna nella 3D (V1). «Mini App» in `public/app.js:745` e nei motivi di chiusura dei collegamenti (`worker.js:266`, `:731`, `lobby-hub.js:233`, `blackboard-server.js:418`) | [V] |
| 8.8 messaggi in un file | `7d04052` | **V8.** `simulator/server.js:45-67` ha ancora «Accesso richiesto.», «Metodo non consentito.», «Percorso non trovato.», «Richiesta non valida.», «Richiesta troppo grande.»; `blackboard-server.js:141` «WebSocket richiesto»; `public/blackboard/board.js:357` e `public/cinema-lobby.js:286` hanno la frase «Chiudi e riapri…» scritta a mano | [V] |
| 8.10 caratteri minimi | `4a1cf1b` | **V7.** Fuori da `app.css` restano sotto i 12 px: `public/cinema/cinema.css` 18 punti (fino a 9 px), `public/giulio/cab.css` 18 (9 px), `public/ruggine/ruggine.css` 5 (8 px), Golf e Moto Trial 2 ciascuno (10 px), Biliardo e Lavagna 3 ciascuno (11 px), `public/simulator/style.css` 55 (8 px, non è il cruscotto). Nella 3D la barra in alto scende a 10,5 px sui telefoni più stretti di 364 px (`lobby3d.js:51`) | [V] |
| 8.11 spiegazioni nei `title` | `e1481b8` | Fatte due (Cinema). Nei file del telefono restano 28 punti che scrivono un `title` | [V] il numero, non li ho riletti uno a uno |
| 8.5 scritte per dispositivo | `1a97e5b` | «NITRO! (Shift)» di Ruggine sul telefono; e tutto dipende dal riconoscimento del telefono (V3) | [V] |
| 7.3 collegamento, lato server | `fa79eab` | Manca la terza parte: app nascosta e posto tenuto 30 secondi nel server vero | [V] |
| 7.4 collegamento, lato telefono | `ca49fdd` | Il giro dei 25 secondi è rimasto fuori dal modulo | [V] |
| 7.5 balilla nel server vero | `ca49fdd` | Riavvio del server (dichiarato) e i casi della tabella sopra | [V] |
| 7.12 controlli a mano | `e1481b8` | Fatta la lista (`docs/controlli-prima-del-rilascio.md`); nella lista non c'è «la Lavagna dell'atrio si vede e si apre», che avrebbe trovato V1 | [V] |

Le proposte 8.1, 8.2, 8.3, 8.4, 8.6 e 8.9 risultano fatte per intero.

### 9.5 Le prove eseguite

Tutte al commit `5e6e881`, cartella senza modifiche in sospeso.

| Passo | Esito | Tempo |
|---|---|---|
| `release:check` | passa (1.0.63 ovunque, timbri aggiornati) | 1 s |
| `format:check` | passa | 4 s |
| `npm test` | passano tutti i 40 file | 46 s |
| `test:ui` | passa | 5 s |
| `test:multiplayer-runtime` | passa (comprese numerazione delle sale, ping/pong e le quattro prove del balilla) | 21 s |
| `test:simulator` | passa | 34 s |
| `test:access` | passa | 1 s |
| `test:table-runtime` | passa | 50 s |

Passano tutti e otto. Questo conferma V9: il difetto V1 non fa fallire nessuna prova.

Per il confronto con `main` ho aggiornato i riferimenti remoti con `git fetch` (non tocca i file né i rami locali). `main` è al commit `276a437`, versione 1.0.63.

---

## Area 10: Ruggine 89 e Gara a quadretti

**Cosa ho letto per intero:** `public/ruggine/index.html`, `main.js`, `cars.js`, `sound.js`, `ruggine.css`; `public/gara/index.html`, `main.js`, `rules.js`, `ai.js`, `gara.css`; `f1-server.js`, `public/f1-link.js`; `tests/f1-runtime.test.js`. **Solo in parte** (ricerche mirate): `public/ruggine/world.js` e `fx.js`, `public/gara/scene3d.js` (2.107 righe: avvio, qualità, ciclo di disegno, comandi), `editor.js`, `tutorial.js`, `sound.js`; `lobby-hub.js` (creazione delle sale), `api.js` (percorsi), `worker.js` (blocco della Lobby), `public/lobby3d/lobby3d.js` (cabinati), `public/arcade-link.js`, `public/biliardo-link.js` (solo «Abbandona»). **Non fatto:** nessuna prova a occhio su telefono; le regole della Gara le ho lette per i limiti del server, non le ho ricontrollate una per una contro quelle concordate.

### 10.1 Server della Gara: sicurezza e limiti

**N1. «Abbandona la gara» non arriva al server (gravità media-alta, [P]).**

- **Causa.** `api.js:203` lascia passare verso la gara solo `state`, `track`, `join`, `leave`, `start`, `play`, `close`. `abandon` non c'è, quindi la richiesta finisce su «indirizzo sconosciuto».
- **Prova.** Sul server vero in locale, con una gara a due appena partita: `POST /api/f1/<sala>/abandon` risponde 404 «Indirizzo sconosciuto: chiudi e riapri Binottoland dal bot.», e la gara non segna nessuno come andato via.
- **Cosa succede al giocatore.** Il telefono tratta ogni 404 come «la gara non c'è più» (`public/f1-link.js:189-192`, `:119-123`): chiude il gioco, toglie la gara dal suo elenco e scrive «Gara chiusa.». La gara invece continua.
- **Cosa non funziona più sul server.**
  - Chi ha abbandonato può ancora vincere con il pilota automatico: la regola «chi ha abbandonato non vince» (`f1-server.js:236`) non scatta mai.
  - Gli altri aspettano 20 secondi prima che guidi il pilota automatico (`AWAY`), invece di subito.
  - Se abbandona chi ha creato la gara, gli altri non possono chiuderla subito (`f1-server.js:401`, `public/gara/main.js:611`).
- **Biliardo.** `api.js:196-198` ha lo stesso elenco senza `abandon`, e il telefono fa la stessa cosa (`public/biliardo-link.js:170-192`). Provato: 404 «Indirizzo sconosciuto», mentre `join` sulla stessa sala arriva al gioco. La vittoria a tavolino per abbandono (`biliardo-server.js:177-182`) dal telefono non si può ottenere.
- **Perché le prove non l'hanno visto.** `tests/absent-players.test.mjs` e `tests/f1.test.js` chiamano le funzioni direttamente, senza passare da `api.js`.
- **Correzione proposta.** Aggiungere `abandon` ai due elenchi di `api.js` e una riga nelle due prove sul server vero.

**N2. Lo stato intero viene rispedito a ogni cambio (gravità media-alta, [P]).**

- **Meccanismo.** Lo stato della gara contiene l'elenco di tutti i giri di mosse (`moves`) e, per ogni auto, tutto il percorso fatto (`race.cars[].path`). Ogni scelta di un pilota aumenta la revisione (`f1-server.js:239`), e alla richiesta successiva ogni telefono riceve tutto da capo (`:389-392`). Il telefono chiede ogni 0,9 secondi (`public/f1-link.js:51`). A ogni cambio il server riscrive anche tutto lo stato nel suo archivio (`:339`).
- **Misure.** Gare complete simulate con le funzioni del server, piloti che scelgono la mossa del pilota automatico:

| Pista | Auto e giri | Giri di mosse | Stato alla fine | Scaricato da un telefono | Da tutti |
|---|---|---|---|---|---|
| piccola (giro di circa 130 caselle) | 2 auto, 3 giri | 115 | 24 kB | 2,4 MB | 4,9 MB |
| piccola | 4 auto, 3 giri | 101 | 38 kB | 7,1 MB | 28 MB |
| grande (quella delle prove, giro di circa 600 caselle) | 2 auto, 3 giri | 424 | 95 kB | 39 MB | 78 MB |
| grande | 8 auto, 3 giri | 364 | 285 kB | 408 MB | 3,3 GB |
| grande | 8 auto, 9 giri | 1.072 | 849 kB | 3,6 GB | 29 GB |

- **Come leggere i numeri.** Sono un tetto: valgono se il telefono scarica lo stato a ogni scelta. Con otto piloti che scelgono in momenti diversi è il caso normale; se due scelgono nello stesso secondo il telefono ne scarica una sola. Il pilota automatico guida prudente e fa più giri di mosse di una persona.
- **Cosa succede al giocatore.** Su rete mobile una gara lunga consuma centinaia di megabyte. Verso la fine ogni telefono rilegge 300-800 kB a ogni scelta altrui.
- **Rischio sul server ([S]).** Il limite è di 3.000 giri di mosse (`MAX_MOVES`); a 1.072 lo stato pesa già 849 kB. Lo spazio di un oggetto ha un tetto per ogni valore salvato (2 MB secondo la documentazione di Cloudflare, da verificare): una gara a 8 che arriva vicino al limite non si salverebbe più.
- **Correzione proposta.** Il telefono dice quante mosse ha già (`state?after=…&moves=N`) e il server manda solo quelle nuove; i percorsi non si mandano, perché il telefono li ricostruisce rifacendo le mosse come fa già (`public/gara/main.js:672-710`).

**N3. Controllo della pista senza limiti (gravità media-alta, [P] i tempi, [V] il blocco della Lobby).**

- **Cosa controlla il server.** `makeTrack` (`f1-server.js:33-67`) accetta fino a 12.000 punti con coordinate tra −100.000 e +100.000, e chiede almeno 12 punti per bordo. Non controlla che i punti stiano nella griglia del gioco (2.000 caselle, `public/gara/rules.js:10`), né quanto sono vicini o lontani tra loro, né che gli estremi della linea di partenza stiano sui bordi. Il gioco disegna sempre punti a mezza casella l'uno dall'altro: il server non lo pretende.
- **Tre richieste che lo mettono in crisi**, tutte sotto i 400 kB ammessi:

| Richiesta | Misura | Al massimo ammesso |
|---|---|---|
| Linea di partenza con gli estremi lontani (pista normale) | estremi a ±4.000: 320 ms; a ±3.000 sul server vero: 285 ms. Cresce col quadrato (`rules.js:305-318`) | a ±99.999: circa 200 secondi |
| Bordo interno fittissimo e liscio (cerchio di raggio 1,2) | 600 punti 0,6 s · 1.200 punti 4,2 s · 2.400 punti (137 kB) 26 s, e la pista viene **accettata** (`rules.js:178-196`) | 6.000 punti: diversi minuti |
| Rombo grande con 12 punti per bordo | vertici a ±2.000 caselle: +87 MB · a ±4.000: +571 MB di memoria (`rules.js:55-67`) | a ±99.999: non misurabile |

- **Perché conta.** Un oggetto del server ha 128 MB di memoria e circa 30 secondi di calcolo per richiesta (limiti di Cloudflare, non provati qui). Oltre, la richiesta viene interrotta.
- **La Lobby resta ferma.** La creazione di una sala gira dentro il blocco della Lobby (`worker.js:369-372`) e aspetta la risposta della gara (`lobby-hub.js:514`). Finché il controllo della pista non finisce, la Lobby non serve nessun altro: presenze, chat, elenco delle partite. Se il blocco dura più di 30 secondi Cloudflare riavvia l'oggetto e cadono tutti i collegamenti ([S], è il comportamento documentato).
- **Il freno non basta.** Il freno sulle creazioni conta anche quelle rifiutate, ma è di 20 ogni 10 minuti (`lobby-hub.js:72`; il commento a `:455` dice 5). Venti richieste da 30 secondi coprono i 10 minuti. Provato: sette creazioni sbagliate di fila passano tutte.
- **Chi può farlo.** Solo un iscritto al gruppo, con una richiesta scritta a mano: dal gioco non succede.
- **Correzione proposta.** In `makeTrack`, prima di ogni calcolo: coordinate dentro la griglia, distanza tra due punti vicini tra 0,1 e 2 caselle, estremi della linea sui due segmenti dichiarati, riquadro della pista sotto un tetto di caselle. E fare il controllo della pista prima di entrare nel blocco della Lobby.

**N8. Pista regolare ma molto larga (gravità media-bassa, [P]).**

- **Misura.** Bordo esterno di raggio 450 e isola di raggio 50: 6.283 punti, richiesta di 152 kB, dentro tutti i limiti. Il controllo del server dura 250 ms. La mappa delle distanze del pilota automatico (`public/gara/ai.js:10-50`) dura 9 secondi e occupa circa 110 MB, per 626 mila caselle. Con raggio 200 e isola 30 (122 mila caselle): 0,9 secondi e circa 30 MB. La misura della memoria è grossolana.
- **Cosa succede.** Sul server la mappa si calcola la prima volta che guida il pilota automatico: con una pista così supera la memoria e la gara si ferma. Sul telefono, contro l'IA, è lo stesso calcolo nella pagina: resta bloccata per molti secondi sulla scritta «L'IA studia la pista…» e può chiudersi.
- **Quanto è probabile.** Serve una pista disegnata con la vista molto allontanata e un'isola piccola. Il gioco lo suggerisce («Per una pista grande allontana prima la vista»).
- **Correzione proposta.** Tetto alle caselle della pista (per esempio 150 mila), detto al giocatore mentre disegna; mappa in una tabella di numeri invece che in un elenco con chiavi di testo.

**Controllato e a posto ([P] sul server vero).**

- Mossa di chi guarda: 409 «Non sei in questa gara.». Chi guarda legge lo stato ma non le scelte in attesa degli altri.
- Mossa troppo lunga: 413. Mossa illeggibile: 400 con la frase di `messages.js`. Senza accesso: 401. 99 giri o 99 piloti: rifiutati.
- I nomi dei piloti passano sempre da `esc` prima di finire nella pagina (`public/gara/main.js:559-565`); i messaggi tra gioco e app controllano origine e mittente (`:761`).

### 10.2 Multigiocatore della Gara

| Caso | Cosa succede | Stato |
|---|---|---|
| Il collegamento cade | Dopo tre richieste fallite «Collegamento perso, riprovo…», poi «Collegamento ripreso.»; con sessione scaduta la frase di `messages.js`. Dopo 20 secondi guida il pilota automatico | a posto, coperto da `tests/game-links-network.test.mjs` |
| Ritorno nell'app | Con l'app nascosta il telefono non chiede lo stato (`public/f1-link.js:55`). Al ritorno riparte entro 0,9 secondi; fino a 4 giri persi vengono rifatti animati, di più messi subito (`public/gara/main.js:671`) | a posto [V] |
| Stessa persona da due dispositivi | Tutti e due vedono la gara e guidano la stessa auto. Vale la prima scelta; la seconda riceve 409 «Hai già scelto: aspettiamo gli altri.» | a posto [P] |
| Mini app ridotta a icona in Telegram | **N7** | [V] |
| Abbandono | **N1** | [P] |
| Rilascio a metà gara | Il telefono rifà le mosse con le sue regole, il server con le sue. Se un rilascio cambia `rules.js` a gara aperta, i telefoni rimasti aperti hanno le regole vecchie: la gara sul loro schermo si rompe senza messaggio (`public/gara/main.js:734` scrive solo nella console) | [S] |

**N7 in dettaglio (gravità media-bassa, [V]).** L'app sa quando Telegram riduce la mini app a icona (`public/app.js:76`, `:587-588`) e lo usa per la Lobby 3D, ma non lo dice a `f1-link.js`, che guarda solo `document.hidden`. Su alcuni telefoni la pagina ridotta a icona non risulta nascosta: le richieste continuano, il pilota risulta presente, e gli altri aspettano il minuto intero a ogni giro di mosse. Vale anche per `biliardo-link.js`. Correzione: fermare le richieste anche quando la mini app è ridotta a icona.

**N9 in dettaglio (gravità bassa, [V]).** `public/gara/main.js:523` centra sull'auto `race.turn`. Online, in gara, `race.turn` resta 0 (`rules.js:451`; i giri di mosse insieme non lo cambiano, `:523-548`). Chi non è il primo pilota tocca «Centra» e la vista va sull'auto di un altro. Correzione: usare la propria auto (`net.mine`) come fa già `refresh` a `:310`.

### 10.3 Ruggine 89: il gioco

**N4. Un avversario resta fermo per sempre (gravità media, [P]).**

- **Causa.** Il pilota automatico dà gas solo sotto una velocità obiettivo: `(24 − curva × 16) × bravura` (`public/ruggine/cars.js:143`). Da fermo, in quattro punti del tracciato (430-433) la curva che vede davanti supera 1,5 radianti e l'obiettivo diventa zero o negativo: niente gas, per sempre.
- **Quando succede.** Quando l'auto arriva lì lenta, cioè dopo un colpo o un urto. In quel punto c'è anche un bidone di nitro (`main.js:83`), quindi ci si passa vicini.
- **Misure.** Corse simulate con le funzioni vere del gioco, senza grafica. Su 150 corse a tre auto, 70 auto su 450 (15%) ferme da più di 30 secondi a fine corsa: tutte ai punti 430-433, tutte senza gas con obiettivo zero. Su 200 corse, 85 hanno almeno un'auto che non finisce in 10 minuti.
- **Cosa vede il giocatore.** Un avversario fermo in pista dopo una curva; se dietro ce n'è un altro allineato, gli spara senza sosta (fino a 49 secondi di stordimento di fila nelle misure). Nei risultati resta «in gara».
- **Correzione proposta.** Una velocità obiettivo minima (per esempio 6) e una prova con seme fisso: tre auto guidate dal gioco finiscono sempre.

**Altre cose del gioco.**

- **Colpi a ripetizione ([V], bassa).** Un'auto stordita può essere colpita di nuovo subito: lo stordimento dura 0,9 secondi e chi spara ricarica in 0,7 (`cars.js:174-175`, `:187-188`). Con un avversario allineato dietro si resta fermi a lungo. Proposta: un secondo senza colpi dopo lo stordimento.
- **Numeri.** Nelle 280 corse simulate nessuna posizione o velocità è diventata un numero non valido.
- **Aggancio di prova sempre acceso ([V], bassa).** `main.js:302` espone `window.ruggine`; nella Gara lo stesso aggancio c'è solo con `?dev` (`public/gara/main.js:792`).

### 10.4 Uso da telefono

**N5. Ruggine aperta dalla Lobby 3D (gravità media, [V] il meccanismo).**

- **Cosa fa il codice.** Il cabinato chiude la 3D e apre il gioco in un riquadro sopra tutto (`public/lobby3d/lobby3d.js:1151-1159`). Per Ruggine, e solo per lei, non viene chiamato `launched` (`:2033`), che è quello che dice all'app «sto giocando, non riaprire la 3D». Il controllo dell'app guarda solo i riquadri con il nome che finisce per `-overlay` (`public/app.js:78`), e questo riquadro non ce l'ha: dopo due giri del controllo, circa un secondo e mezzo, la 3D si riapre (`:123`) sotto il gioco.
- **Cosa succede.** Sul telefono girano due scene 3D insieme, con la radio del club accesa sotto i suoni del gioco, per tutta la partita.
- **In più.** Da questo ingresso il gioco non riceve i margini di Telegram (dalla pagina Giochi li manda `public/arcade-link.js:255-259`): a tutto schermo l'intestazione può finire sotto i tasti di Telegram ([S]). E non compare il tasto Indietro di Telegram: si esce solo con «Esci».
- **Correzione proposta.** Aprire Ruggine dal cabinato come tutti gli altri giochi (`app.open('ruggine-89')`, che passa da `arcade-link.js`) e togliere `openRuggine`.

**N6. Grafica della Gara sul telefono (gravità media, [V], l'effetto [S]).**

- La qualità parte da «Alta» su qualsiasi dispositivo (`public/gara/main.js:258-259`): bagliori, ombre da 2.048, risoluzione doppia, levigatura a 4 campioni (`scene3d.js:15-18`, `:354-356`, `:378`). Il menu dice di abbassarla a mano se va a scatti.
- La scena si ridisegna a ogni fotogramma senza limite (`scene3d.js:389`, `:2078-2106`), anche mentre si aspetta la mossa: è un gioco a turni, quasi sempre fermo.
- Dopo la prima gara la scena continua a disegnare anche quando si torna a disegnare una pista nuova: la schermata è nascosta ma il ciclo non si ferma.
- Ruggine sceglie «media» sui telefoni (`public/ruggine/main.js:36`), ma i bagliori restano sempre accesi (`:51-55`) e non c'è una scelta per il giocatore.
- **Correzione proposta.** Partenza «Media» sui telefoni, ciclo fermo con la schermata nascosta, 30 fotogrammi al secondo quando niente si muove (come la proposta 3.3 per la Lobby 3D).

**Comandi, scritte e caratteri.**

- **Caratteri ([V]).** In `gara.css` e `ruggine.css` il carattere più piccolo è 12 px; le scritte disegnate sulla tela dell'editor sono a 14 px.
- **N11, «è un telefono?» ([V], bassa).** Ruggine usa una regola sua (`main.js:14`: qualsiasi puntatore a tocco, o schermo che accetta il tocco) e non `public/touch-device.js` nato con la 9.8: su un portatile a schermo tattile mostra i pad e le istruzioni del telefono. La Gara non distingue: «disegna col dito», «Tocca la freccia», «Tocca una casella» anche su computer (`public/gara/main.js:118-121`, `:321-323`); la rotellina per lo zoom c'è ma non è scritta.
- **N10, suoni ([V], bassa).** `public/sound-pref.js` è l'impostazione «Suoni» di tutta l'app; Golf e Moto Trial la rispettano. Ruggine (`sound.js:6`, chiave `ruggine.snd`) e la Gara (`sound.js:4`, chiave `gara.audio`) guardano solo il loro tasto: con i suoni spenti in Impostazioni suonano lo stesso.
- **N12, grafica che non parte ([V], bassa).** In Ruggine la scena nasce senza protezione (`main.js:38`): se fallisce, il tasto resta «Caricamento» e non compare niente. Nella Gara nasce quando parte la gara (`public/gara/main.js:272`, `scene3d.js:354`), dopo che la schermata è già cambiata: resta vuota. Ruggine non carica `frame-errors.js` (la Gara sì, `index.html:10`), quindi i suoi errori non arrivano al registro di Debug.
- **Zoom bloccato.** Tutte e due le pagine hanno `user-scalable=no`, come gli altri giochi.

### 10.5 Frasi d'errore e nomi

- **Frasi ([V]).** `f1-server.js` prende da `messages.js` le frasi comuni (accesso, non tocca a te, mossa non valida, richiesta troppo grande, azione sconosciuta) e tiene nel suo file quelle della gara, tutte in italiano e con il motivo. «Gara chiusa.» è scritta due volte (`f1-server.js:380`, `public/f1-link.js:122`). Ruggine non ha frasi d'errore: non parla con il server.
- **Nomi tra pagina Giochi e Lobby 3D ([P]).** Le chiavi `f1-on-paper` e `ruggine-89` coincidono tra schede e cabinati; `tests/game-keys.test.mjs` passa.
- **Il nome del gioco.** Nel codice e nei commenti è «Gara a quadretti»; sullo schermo, nella scheda, sul cabinato e negli avvisi è «F1 on paper!». È l'unico titolo in inglese tra i giochi nuovi: da decidere.
- **Sala e gara.** L'avviso della campanella dice «sala» (come deciso con la 8.7 per i giochi arcade), il gioco dice sempre «gara». Non crea confusione.

### 10.6 Prove che mancano

| Cosa | Oggi | Cosa manca |
|---|---|---|
| Ruggine 89 | nessuna prova | guida, avversari, urti e colpi sono funzioni senza grafica (`cars.js`): si provano con una pagina finta, come ho fatto per le misure. Almeno: tre auto guidate dal gioco finiscono la corsa (oggi fallirebbe, N4) |
| Gara, percorsi | `f1-runtime` prova creare, entrare, muovere, chiudere | `abandon` attraverso `api.js` (N1); lo stesso in `biliardo-runtime` |
| Gara, limiti della pista | `f1.test.js` prova piste valide e alcuni rifiuti | linea con estremi fuori dai bordi, punti fuori griglia, bordi troppo fitti o troppo radi, pista troppo larga (N3, N8) |
| Gara, peso dello stato | niente | una gara intera simulata con un tetto alla grandezza di ogni risposta (N2) |
| Gara, assenti | `absent-players` prova le funzioni | pilota automatico dopo 20 secondi attraverso il server vero |
| Gara, due dispositivi | niente | seconda scelta rifiutata con la frase giusta (oggi funziona) |
| Controlli a mano | `docs/controlli-prima-del-rilascio.md` non nomina nessuno dei due giochi | una corsa di Ruggine da telefono, da cabinato e da pagina Giochi; una gara online a due con abbandono |
| Documenti | nessun documento per i due giochi (gli altri giochi lo hanno in `docs/`) | regole concordate della Gara, comandi e limiti di Ruggine |
| Formattazione | `format:check` non guarda `f1-server.js`, `public/f1-link.js`, `public/gara`, `public/ruggine` | aggiungerli (in `scene3d.js` ci sono 35 righe oltre i 200 caratteri) |

### 10.7 Cose piccole (N14)

- **Sala rimasta in memoria ([V]).** In `public/f1-link.js:83-104`, se lo stato arriva ma la pista no, `room` resta impostata con il gioco chiuso. Da lì in poi creare una gara online dallo stesso telefono non fa niente, senza messaggio (`:149`), finché non si riapre l'app.
- **Commento sbagliato ([V]).** `lobby-hub.js:455` dice «al massimo 5 tavoli o sale nuovi ogni 10 minuti»; il limite è 20 (`:72`).
- **Codice che non gira più ([V]).** `public/gara/main.js:24`, `:34-63` e `:540-553` gestiscono Telegram per quando il gioco era una mini app a sé; la pagina non carica più la libreria di Telegram, quindi non si eseguono mai. Lo stesso in `public/ruggine/main.js:19`, `:25-32`.
- **Indirizzo della pagina.** `public/f1-link.js:44` apre il gioco con `?v=2` scritto a mano, fuori dai timbri del rilascio.

### 10.8 Le misure eseguite

Tutto al commit `ebbb26f`, cartella senza modifiche in sospeso. I programmi di misura stanno fuori dal repo.

| Misura | Come | Esito |
|---|---|---|
| Percorsi di `api.js` | espressione di `api.js:203` sulle otto azioni | `abandon` rifiutata |
| Gara sul server vero (Miniflare, come le prove del repo) | creare, entrare, abbandonare, due dispositivi, chi guarda, richieste sbagliate, linea lunga, sette creazioni sbagliate | vedi 10.1 e 10.2 |
| Controllo della pista | `makeTrack` con piste fatte apposta | vedi tabella di N3 |
| Peso dello stato | cinque gare complete con le funzioni del server | vedi tabella di N2 |
| Ruggine | 200 + 40 + 40 corse senza grafica, più 150 per cercare il punto | vedi N4 |
| Prove del repo | `release:check`, `npm test` (42 file), `test:table-runtime`, `test:multiplayer-runtime` | passano tutte |

Non eseguiti: `format:check`, `test:ui`, `test:simulator`, `test:access`.

---

## Area 11: verifica delle correzioni dell'Area 10

**Cosa ho letto per intero:** le differenze tra `ebbb26f` e `dcc85a3` di `api.js`, `f1-server.js`, `lobby-hub.js`, `public/f1-link.js`, `public/biliardo-link.js`, `public/app.js`, `public/gara/main.js`, `rules.js`, `ai.js`, `sound.js`, `scene3d.js`, `public/lobby3d/lobby3d.js`, `public/ruggine/main.js`, `cars.js`, `sound.js`, `index.html`; le prove nuove o cambiate (`tests/ruggine.test.mjs`, `f1.test.js`, `f1-runtime.test.js`, `biliardo-runtime.test.js`); `public/gara/editor.js` nella parte che cattura il tratto. **Solo in parte:** `docs/f1-on-paper.md`, `docs/ruggine-89.md`, `docs/controlli-prima-del-rilascio.md`. **Non fatto:** nessuna prova a occhio; tutto quello che riguarda come appare è [S].

### 11.1 Mosse nuove con `?moves=N`

**Come funziona ora.** Il telefono dice quante mosse ha (`public/f1-link.js:48`, `known`). Il server manda solo quelle dalla N in poi e le auto senza il percorso (`f1-server.js:277-288`, `stateFor`). Il telefono le attacca a quelle che ha (`f1-link.js:49-55`, `merge`). Senza `moves`, o con un numero che non torna, il server manda tutto come prima.

**Risposte fuori ordine: regge ([P]).**

- **Perché regge, leggendo.** Ogni risposta porta la revisione e la coda completa delle mosse da N a quella revisione. Il telefono scarta le risposte con revisione più vecchia della sua (`f1-link.js:87`, `:223`). Una risposta accettata ha quindi una coda almeno lunga quanto serve, e `merge` taglia le mosse a N prima di attaccarla: non può né doppiarle né saltarle, in qualunque ordine arrivino una richiesta di stato e una mossa partite insieme.
- **Prova.** `f1-link.js` vero in Node, con una rete finta in cui ogni richiesta arriva al server dopo un ritardo a caso e la risposta torna dopo un altro (fino a 15, 60 e 250 ms), mentre altri due piloti muovono sul server. Il server usa `stateFor` e `playRace` veri. 12 gare complete (4 semi per 3 ritardi), circa 1.300 stati passati al gioco: **nessuno con mosse doppie, mancanti o fuori posto, nessuna revisione che torna indietro**, e alla fine il gioco ha tutte le 71 mosse del server.
- **Compatibilità.** Un telefono rimasto aperto con il codice vecchio non manda `moves` e riceve tutto: funziona. Il gioco non legge mai `state.race` (ho cercato in `public/gara/main.js`), quindi le auto senza percorso non gli mancano.

**Quanto si risparmia ([P]).** Stesse gare simulate dell'Area 10:

| Pista | Auto e giri | Prima | Ora | Risposta più grande |
|---|---|---|---|---|
| piccola | 2 auto, 3 giri | 2,5 MB | 0,2 MB | 1 kB |
| piccola | 4 auto, 3 giri | 7,5 MB | 0,5 MB | 2 kB |
| grande | 8 auto, 3 giri | 421 MB | 6,7 MB | 3 kB |
| grande | 8 auto, 9 giri | 3,7 GB | 20 MB | 3 kB |

**W4. La metà non fatta (gravità bassa, [P]).** La proposta 10.4 chiedeva anche di salvare le mosse a blocchi. `save` è rimasto com'è (`f1-server.js:360-365`): a ogni scelta il server riscrive tutto lo stato, percorsi compresi. Nella gara grande a 8 e 3 giri lo stato arriva a 294 kB e in tutta la gara vengono scritti 422 MB; a 9 giri 875 kB e 3,7 GB. Con 7-8 persone il costo non conta; resta il tetto di grandezza di un valore salvato ([S], 2 MB secondo la documentazione di Cloudflare), a cui una gara lunghissima a 8 si avvicina.

**Cosa le prove non coprono (parte di W8, [V]).**

- `merge` non ha nessuna prova: `tests/game-links-network.test.mjs` usa stati finti senza mosse. La mia prova con la rete finta sta fuori dal repo.
- La strada di riserva (se manca un pezzo, il telefono riscarica tutto, `f1-link.js:54`) non è mai scattata nelle mie 12 gare: resta letta e non provata.
- `f1.test.js` e `f1-runtime.test.js` provano bene `stateFor` (pezzo giusto, niente percorsi, numeri sbagliati).

### 11.2 Limiti della pista contro piste disegnate davvero

**Come ho provato ([P]).** Tratti generati come li cattura l'editor (un punto ogni 4 pixel di schermo, `public/gara/editor.js:96-99`, con un tremolio lento della mano), passati dai controlli del gioco nell'ordine vero (`closeBorder`, `checkInner`, `checkTrackSize`, `makeFinish`, `buildTrack`), poi arrotondati a due decimali come fa il gioco (`public/gara/main.js:217`) e dati a `makeTrack` del server. Circa 4.200 piste: ovali a sette viste diverse, piste piccole e strette, isole a punta, piste squadrate, chicane, piste nell'angolo della griglia.

**Cosa va bene.**

- **Piste normali, viste da 40 a 600 caselle:** accettate dal gioco e dal server in 578 casi su 600. Dei 22 rifiuti, 21 sono del gioco per strettoie (il tremolio simulato pesa di più con la vista larga) e 1 del server per un caso al limite, descritto più sotto. La distanza tra punti vicini va da 0,21 a 0,76: dentro i limiti nuovi (0,1 e 2) con margine.
- **Linea di partenza:** nessun rifiuto «Linea di partenza non valida» in nessuna pista. Il controllo degli estremi (`rules.js:84-90`) sopporta l'arrotondamento a due decimali.
- **Piste piccole e strette:** nessun rifiuto dovuto ai limiti nuovi. Quelle troppo piccole le ferma già il gioco, come prima.
- **Richieste fatte apposta:** linea con gli estremi lontani, punti fuori griglia, bordo radio, rombo grande, otto incrociato: tutte rifiutate in pochi millisecondi.

**W1. Il tetto di 150 mila caselle e la vista allontanata (gravità media, [P]).**

- **Misura.** Una pista di proporzioni normali (anello spesso il 12% della vista) disegnata con la vista a 600 caselle occupa in media 123 mila caselle: passa. A 1.000 e a 2.000 caselle viene rifiutata sempre: «Pista troppo grande». La soglia è intorno a 650 caselle di vista.
- **Cosa succede al giocatore.** Il controllo arriva solo alla fine del bordo interno (`public/gara/main.js:171-173`): prima disegna tutto il bordo esterno, poi tutto l'interno, e solo allora scopre che deve rifare tutti e due. Vale anche contro l'IA e sullo stesso telefono.
- **Cosa dice il gioco, invece.** La prima istruzione è ancora «Per una pista grande allontana prima la vista» (`main.js:93`), il cursore dello zoom arriva a tutta la griglia da 2.000 caselle (`editor.js:46`, `:54`), e non c'è un numero che dica quanto è grande la pista che si sta disegnando.
- **Con la vista al massimo.** Per stare sotto il tetto l'anello dovrebbe essere spesso meno di 40 caselle su un giro di 4.000: sullo schermo di un telefono sono circa 7 pixel. In pratica oltre le 1.000 caselle di vista non si riesce a disegnare una pista valida.
- **Correzione proposta.** Fermare lo zoom dove una pista normale ci sta ancora (circa 700 caselle), oppure mostrare le caselle mentre si disegna e avvisare già alla fine del bordo esterno. Togliere l'invito dalla prima istruzione o dirgli il limite.

**W2. Limiti controllati solo dal server (gravità media-bassa, [P]).**

- **Cosa manca.** `checkBorderShape` (griglia e distanza tra i punti) e `checkFinishEnds` girano solo in `makeTrack` sul server (`f1-server.js:59-60`, `:68-69`). Il gioco chiama solo `checkTrackSize`. Il commento di `rules.js:57` dice «le stesse regole valgono mentre si disegna»: non è così.
- **Dove sbatte una pista vera.** `closeBorder` mette un punto ogni mezza casella **lungo il tratto**; a uno spigolo vivo due punti vicini lungo il tratto possono essere quasi sovrapposti in linea d'aria. Nelle piste con spigoli (isola a punta, chicane) ho misurato distanze fino a 0,06: sotto il minimo di 0,1.
- **Quanto spesso.** 3 piste su 1.120 con spigoli vivi (1 su 120 con un'isola a punta di 90°, 2 su 400 con una chicane); nessuna su 1.200 rettangolari e nessuna tra gli ovali.
- **Cosa succede al giocatore.** La pista è accettata, si può correre contro l'IA, e quando si crea la gara online arriva «Bordo disegnato male: chiudi e riapri il gioco.». Chiudere e riaprire non serve: quella pista verrà rifiutata sempre, e il gioco non mostra dove.
- **Correzione proposta.** Chiamare `checkBorderShape` nel gioco alla fine di ogni bordo, con il punto segnato come per gli altri errori. Abbassare il minimo (per esempio 0,02: il tetto di 12.000 punti basta a limitare il costo) o far togliere a `closeBorder` i punti troppo vicini. Cambiare la frase.

**W3. Pista nell'angolo della griglia (gravità bassa, [P]).** Il centro della vista si può portare fino al bordo della griglia (`editor.js:55-56`), quindi mezza schermata mostra caselle fuori. Una pista con il centro a 8 caselle dall'angolo è accettata dal gioco 40 volte su 40 e rifiutata dal server 40 su 40 con «Bordo fuori dalla griglia.» (`rules.js:71`, margine di 5 caselle). Per arrivarci bisogna spostare la vista di mille caselle: è raro. Correzione: lo stesso controllo nel gioco (va con W2).

**W7. Bordo fitto al minimo ammesso (gravità bassa, [P]).**

- Un bordo interno liscio con un punto ogni 0,1 passa i limiti nuovi. Con 3.000 punti il controllo dura 0,7 secondi, con 5.900 (richiesta di 309 kB) 3,2 secondi, e la pista viene accettata. Prima erano 26 secondi con 2.400 punti: il caso peggiore è sceso di molte volte, non a zero.
- Il controllo ora gira due volte: in `api.js:262-271` fuori dalla Lobby, e di nuovo nella gara dentro il blocco della Lobby (`lobby-hub.js:514`). Una pista così tiene ferma la Lobby circa 3 secondi invece di minuti.
- Le creazioni rifiutate in `api.js` non arrivano più alla Lobby, quindi non passano più dal freno delle 20 ogni 10 minuti (`lobby-hub.js:457`): la proposta 10.3 chiedeva un freno più stretto, ora per quelle non c'è. Non bloccano più nessuno, consumano solo calcolo.
- Correzione proposta: nel controllo delle strettoie saltare i vicini per distanza lungo il bordo e non per numero di punti (`rules.js:229`), così un bordo fitto costa come uno normale.

**Già presente prima, emerso dalle misure ([P], bassa).** In 8 piste su circa 4.200 il gioco accetta e il server rifiuta con «Pista troppo stretta» o «Sulla linea ci stanno 1 auto»: il server rifà i conti sui punti arrotondati a due decimali e un caso al limite cambia esito. Non nasce dalle correzioni; ora la risposta è 400 invece di 409, con la stessa frase.

### 11.3 Mappa del pilota automatico in tabelle di numeri

**Stessi risultati della vecchia ([P]).** Ho preso `ai.js` del commit `ebbb26f` e l'ho confrontato con quello nuovo su quattro piste (anello piccolo, ovale grande, pista con coordinate vicine a zero nell'angolo della griglia, anello largo da 122 mila caselle): **zero differenze** su ogni casella del riquadro più quattro di margine, stessa lunghezza del giro, stesso piano dell'IA e stessa prima mossa. `F.D.get('x,y')`, usato ancora dal server (`f1-server.js:91`, `:104`) e dal gioco (`main.js:368`, `ai.js:173`), dà gli stessi valori di `F.dist(x, y)`.

**W5. Memoria sì, tempo no (gravità bassa, [P]).**

| Pista | Caselle | Mappa vecchia | Mappa nuova |
|---|---|---|---|
| anello 200/30 | 122 mila | 0,9 s, +45 MB | 0,7 s, +1 MB |
| anello 219/20, al tetto | 149 mila | 1,0 s, +41 MB | 0,8 s, +2 MB |
| anello 450/50, oltre il tetto | 626 mila | 10,4 s, +129 MB | 8,4 s, memoria trascurabile |

- La memoria non è più un problema. Il tempo è quello di prima: al tetto 0,8 secondi su un computer, qualche secondo su un telefono, la prima volta che l'IA o il pilota automatico guardano la pista.
- Il tetto di 150 mila caselle ora serve per il tempo, non per la memoria. Il commento in `rules.js:58` e `docs/f1-on-paper.md:31` dicono ancora «non sta in memoria».
- Le tabelle sono grandi quanto il riquadro della pista, non quanto la pista: una pista sottile che attraversa tutta la griglia occupa circa 20 MB anche con poche caselle ([V], `ai.js:17-19`). Con una o due gare aperte non conta.

### 11.4 Ruggine 89

**Aperta dal cabinato della Lobby 3D: a posto ([V]).**

- `openRuggine` è stata tolta; il cabinato chiama `app.open('ruggine-89')` come tutti gli altri (`public/lobby3d/lobby3d.js:1235`) e `launched` scatta anche per lei (`:2025`).
- Il gioco si apre nel riquadro dei giochi arcade (`public/arcade-link.js:102-128`), che ha il nome che finisce per `-overlay`: il controllo dell'app lo vede e non riapre la 3D sotto (`public/app.js:78`, `:123`). Arrivano margini di Telegram e tasto Indietro; «Esci» manda `ruggine:exit`, che `arcade-link.js:282` già ascoltava.
- La scheda `ruggine-89` esiste con la sua chiave scritta nella pagina, e `tests/game-keys.test.mjs` passa.
- Non provato: non c'è una prova che apra il gioco dal cabinato; è nei controlli a mano (`docs/controlli-prima-del-rilascio.md`).

**Avversari e colpi: a posto ([P]).** Ho rifatto le misure dell'Area 10 con il codice nuovo. Su 450 auto in 150 corse nessuna ferma (prima 70). Su 280 corse tutte finite entro 10 minuti (prima 85 su 200 no). Lo stordimento più lungo di fila è 0,9 secondi (prima 49). Il primo avversario finisce in 85 secondi (valore mediano).

**Cose piccole ([V]).**

- `tests/ruggine.test.mjs:35` fa avanzare il gioco a 30 passi al secondo; il gioco ne fa 60 (`public/ruggine/main.js`, ciclo). A 30 un colpo avanza di 1,7 metri a passo, più del raggio in cui colpisce (1,6): la prova può dare esiti che nel gioco non ci sono.
- La protezione dai colpi (`guard`) non viene azzerata quando la corsa ricomincia (`cars.js`, `place`) e non scende durante il conto alla rovescia: chi è stato colpito alla fine parte con fino a 1,9 secondi senza colpi. Non si nota.

### 11.5 Il resto delle correzioni

| Proposta | Esito | Stato |
|---|---|---|
| 10.1 «Abbandona» | Percorsi aggiunti per F1 e Biliardo (`api.js:198`, `:205`); provato sul server vero nelle due prove del repo | a posto [P] |
| 10.3 pista controllata prima della Lobby | Fatto in `api.js:262-271`. Manca il freno per le creazioni rifiutate (vedi W7) | quasi [V] |
| 10.8 grafica | «Media» sui telefoni; scena ferma con la schermata nascosta (`scene3d.js:2080`); bagliori di Ruggine solo con grafica alta. «30 fotogrammi da fermi» è un fotogramma su due (`:2084`): 30 su uno schermo a 60, 60 su uno a 120 | a posto, con la nota [V] |
| 10.9 mini app ridotta a icona | `away` passato ai due collegamenti (`public/app.js:56`); le richieste si fermano e ripartono | a posto [V] |
| 10.11 «Centra», sala in memoria | Fatti; ora creare con una gara già aperta dice perché non si può | a posto [V] |
| 10.12 suoni e scritte | Suoni: partono spenti se «Suoni» è spento. Scritte: **W6** | a metà [V] |
| 10.13 grafica che non parte, errori, aggancio, codice morto | Fatti. Nessun riferimento rimasto a `tg` o `insets` nei due giochi (cercato) | a posto [V] |
| 10.14 controlli, documenti, formattazione, versione delle regole | Controlli a mano e documenti aggiunti; `RULES_VERSION` nello stato. `format:check` copre `f1-server.js` e i due collegamenti ma non `public/gara` e `public/ruggine` | quasi [V] |

**W6 in dettaglio (gravità bassa, [V]).** `public/gara/main.js` ora sceglie «tocca» o «clicca» e «col dito» o «col mouse» in quattro frasi. Restano fisse sul telefono: `main.js:205` («Prima tocca una delle due frecce»), `:614` («Tocca «Entra in gara»»), `:731` («Tocca di nuovo per abbandonare»), e tutto `tutorial.js` (`:10`, `:11`, `:14`, `:16`, `:21`, `:25`: «con il dito», «Un dito sposta la vista; due dita ingrandiscono»). Su computer il tutorial spiega comandi che non ci sono.

### 11.6 Le misure eseguite

Tutto al commit `dcc85a3`, cartella senza modifiche in sospeso. I programmi di misura stanno fuori dal repo.

| Misura | Esito |
|---|---|
| Risposte fuori ordine: 12 gare con `f1-link.js` vero e rete finta | nessuno stato sbagliato |
| Peso delle risposte: 4 gare simulate | vedi 11.1 |
| Piste disegnate: circa 4.200 | vedi 11.2 |
| Mappa vecchia contro nuova: 4 piste, tempi e memoria su 3 | uguale; vedi 11.3 |
| Bordo fitto a 0,1 e otto incrociato | vedi W7 |
| Ruggine: 150 + 280 corse senza grafica | nessuna auto ferma |
| Gli 8 passi della CI | passano tutti (43 file in `npm test`) |

---

## Area 12: soldi, premi, porte e Lunapark

Fatta il 30 novembre 2026 su `staging` al commit `88c7acc` (versione 1.0.78), cartella senza modifiche in sospeso. L'elenco dei file letti è in fondo (12.9).

### 12.1 Chi decide cosa

| Cosa | Chi decide | Nota |
|---|---|---|
| Saldo in BTN e gettoni, cambio, vassoi | server (`club-wallet.js`) | il telefono scala subito per conto suo e poi prende il saldo vero dal server |
| Rulli e vincite delle slot, jackpot | server (`club-wallet.js:181-195`, numeri a caso da `crypto`) | il telefono fa solo girare i rulli fino al risultato arrivato |
| **Se una partita è stata pagata** | **telefono** | manda `wallet-play` di sua volontà; nessun gioco sul server lo controlla (M4) |
| Chi vince a tavoli, biliardo, F1, Golf, Pong online, balilla, Zona, Binotto Simulator | server | premio da `/lobby/result`, una volta sola per chiave |
| Record del flipper | telefono, con un tetto del server | 20.000 punti al secondo al massimo (`club-pinball.js:49`) |
| Record di Number Connect | server | rifà la partita mossa per mossa (`lobby-hub.js:390`) |
| Record e vittorie di Acquedotto!, Lunar Lander, Ruggine 89, Pong contro il computer | **telefono** | `/api/record` crede a quello che riceve (M1) |
| Traguardo di Moto Trial | **telefono**, con un controllo del punto | M7 |
| Tutti i giochi a premio del Lunapark, coda del calcinculo, autoscontri | **telefono** | compreso «almeno due persone» (M11) |
| Porte della Zona, del Lunapark e segreta | **telefono** | il server passa solo i contatori nella posa (12.4) |
| Dove sei nella Lobby e nel parco | **telefono** | il server taglia solo i valori fuori misura |

### 12.2 Soldi e gettoni

**M1. Vittoria dichiarata dal telefono per qualsiasi gioco (gravità alta, [P]).**

- **Dove.** `club-wallet.js:160-165` (`wallet-record` accetta `win: true` per ogni gioco di `COIN_GAMES`), `:209-219` (un biglietto → un premio), `lobby-hub.js:413-423` (`/lobby/record`), `worker.js:824-838` (lo stesso messaggio accettato anche dal collegamento della Lobby), `public/app.js:179`.
- **Cosa succede.** Il biglietto nasce con `wallet-play` (1 gettone) e vale per quel gioco. Poi basta dire `{game, win: true}`: il server dà 5 gettoni senza chiedersi se in quel gioco si può «vincere». Provato con `luna-ruota`, `biliardo`, `zona`, `balilla`, `binotto-simulator`: tutti pagano. Partendo da 5 gettoni, dopo 205 giri di «pago 1, vinco 5» il saldo è 825 gettoni; cambiati alla macchinetta, 209 BTN.
- **Con i punteggi.** Stessa cosa senza `win`: 5 biglietti di Acquedotto! e punteggi 0, 1, 2, 3, 4. Il primo fissa il record, gli altri quattro lo battono: 20 gettoni per 5 spesi. Nessun punteggio è controllato (va bene anche `1e300`).
- **Giocando normalmente.** Non succede: i giochi mandano la vittoria solo quando c'è. Serve mandare il messaggio a mano.
- **Correzione proposta.** (1) `win: true` solo per i giochi che hanno davvero una vittoria (Ruggine 89, Pong, i giochi a premio del Lunapark); niente biglietto per ruota, montagne russe e per i giochi che il premio lo prendono già dal server. (2) Togliere `wallet-record` dai messaggi del collegamento: basta `/api/record`. (3) Un tetto per gioco al punteggio (Acquedotto!: non oltre l'ultimo livello e al massimo un livello in più per biglietto) e un tempo minimo tra il biglietto e la vittoria. (4) Se si vuole stare tranquilli: un tetto ai premi «dichiarati dal telefono» per persona al giorno.

**M2. BTN riportati a 50 (gravità alta, [P]).**

- **Dove.** `club-wallet.js:151-155`: il prezzo si legge con `FOOD_PRICE[key]`, e `key` arriva dal telefono. `FOOD_PRICE` è un oggetto normale: `FOOD_PRICE['constructor']`, `['toString']`, `['__proto__']`, `['hasOwnProperty']` non sono vuoti, sono funzioni (o un oggetto). `:223-224`: il confronto con una funzione dà sempre falso, e `w.btn -= funzione` dà «non un numero». `:72`: alla lettura dopo, `clean` vede che `btn` non è un numero intero e mette il valore di partenza, 50.
- **Prova.** Saldo portato a 1 BTN; `{type:'wallet-pay', m:'constructor'}`; risposta `ok: true` con `btn` vuoto; lettura dopo: **50 BTN**. Uguale con gli altri tre nomi. I gettoni non cambiano.
- **Cosa vuol dire.** Chiunque mandi quel messaggio ha 50 BTN nuovi ogni volta che li finisce. Lo stesso `clean` rimette 50 BTN anche a un saldo sceso sotto -1 per un altro errore qualsiasi.
- **Correzione proposta.** Leggere il prezzo solo se il nome è proprio dell'elenco (`Object.hasOwn(FOOD_PRICE, key)`, o un `Map`). In `useWallet`, rifiutare ogni costo che non sia un numero intero. In `clean`, i 50 BTN solo quando il portafoglio non esiste; un saldo rovinato diventa 0 e si scrive nei log. Una riga di prova per i quattro nomi.

**M3. Nel Lunapark e nella pagina Giochi i pagamenti non arrivano (gravità alta, [V]).**

- **Dove.** `worker.js:824-836`: i messaggi del portafoglio valgono solo se `a.inClub && !a.closed`. `a.inClub` viene dalla presenza (`worker.js:863`), e il telefono manda `inClub: !!lobby3d?.active` (`public/app.js:870`). Entrando nel Lunapark la Lobby 3D si spegne (`app.js:155`, `lobby3d=null`): `inClub` è falso per tutto il tempo passato nel parco. Nella pagina Giochi classica la 3D non è attiva: uguale.
- **Cosa succede alle giostre e ai chioschi.** `lunapark-pay` e `lunapark-buy` (`app.js:181-191`) scalano il saldo sul telefono, rispondono «pagato» al parco e mandano `wallet-play` o `wallet-pay`. Il server li ignora in silenzio (nessuna conferma). Entro 25 secondi il giro di presenza chiede il saldo (`app.js:524`), che torna quello di prima. **Con un solo gettone si fanno tutte le giostre, con un BTN si mangia a tutti i chioschi.**
- **Cosa succede ai premi.** Tiro a segno, pesca, anelli, pugno, coda e autoscontri mandano la vittoria a `/api/record`. Lì serve il biglietto (`club-wallet.js:211`), che nasce solo da un `wallet-play` accettato: non c'è, quindi `ok: false` e nessun premio. Il parco intanto ha già scritto «5 gettoni nel vassoio della macchinetta del cambio» (`tiro.js:499`, `pesca.js:214`, `anelli.js:248`, `pugno.js:298`, `calcinculo.js:238`, `autoscontri.js:738`).
- **Pagina Giochi classica.** `setPayGate` (`app.js:98-102`) fa lo stesso: gioco aperto, gettone restituito dopo poco, niente biglietto e quindi niente premio del record.
- **Messaggi in coda.** Restano in attesa fino a 5 minuti (al massimo 4, `public/lobby-link.js:15-19`) e ripartono solo a un nuovo collegamento: se in quei minuti torni nella Lobby 3D e la rete cade un attimo, gli ultimi pagamenti arrivano in ritardo, tutti insieme.
- **Perché non si è visto.** `docs/stato.md` dice «da provare nell'app (pagamenti veri in BTN e gettoni)»: nell'anteprima il parco gira da solo e lì è gratis apposta (`public/lunapark/main.js:308`).
- **Come confermarlo in due minuti.** Nell'app di prova: guardare il saldo, pagare una giostra, aspettare mezzo minuto nel parco: i gettoni tornano. Vincere al pugno forte e andare alla macchinetta: il vassoio è vuoto.
- **Correzione proposta.** Pagare con una richiesta normale (`/api/pay`, come già `/api/league` e `/api/record`) e rispondere al parco solo quando il server ha detto sì o no: così il parco non parte mai con un pagamento non fatto. In alternativa, togliere `a.inClub` dalla condizione per i messaggi del portafoglio. Una prova nel server vero: presenza con `inClub: false`, poi `wallet-play`, e il saldo deve scendere.

**Cose controllate e a posto.**

- **Slot** ([V] il codice, [P] i conti). I tre rulli li sceglie il server con `crypto` (`club-wallet.js:37`, `:188`); il telefono riceve il risultato. Un giro rimandato con lo stesso numero ridà lo stesso risultato, non un giro nuovo (`:177-179`). Ritorno calcolato: 90,2% dalle combinazioni più il jackpot, in tutto 110,2%; jackpot 1 volta su 2.986. Sono i numeri voluti. Vuol dire però che **la slot regala in media 0,3 gettoni a giro da 3**: a mano, con 400-700 giri all'ora, sono circa 25-40 BTN all'ora (stima), e non c'è un freno ai giri (M14).
- **Saldo sotto zero** ([P]). Non ci va mai, tranne il -1 del credito della Lega. Cambiare indietro senza gettoni: rifiutato.
- **Cambio BTN ↔ gettoni** ([P]). 10 BTN → 50 gettoni → 10 BTN: si torna esatti, non si guadagna niente.
- **Pagare due volte** ([P]). Un messaggio rimandato con lo stesso numero non si paga due volte. Il server ricorda gli ultimi 12 numeri (`club-wallet.js:61`): un numero più vecchio si paga di nuovo, ma ci rimette solo chi lo manda.
- **Due richieste insieme** ([V]). Ogni operazione sul portafoglio gira dentro `blockConcurrencyWhile` (`worker.js:799`, `:837`, `:373` per le richieste normali, `balilla-hub.js:354`): una alla volta. Non ho trovato corse.
- **Premi del server pagati una volta** ([V]). `/lobby/result` paga solo se la chiave del risultato non c'è ancora (`lobby-hub.js:425-429`) ed è un percorso interno: da fuori risponde «non trovato» (`worker-shared.js:54-59`, `api.js:56-60`).
- **Lega Giochi** ([V]). Si paga dal server (`/api/league`); senza Lega creare un tavolo o sedersi risponde 402 (`lobby-hub.js:454`, `:536`). Il rinnovo scala alla lettura del portafoglio; al massimo -1.

**La regola del proprietario sui premi** («si ritirano alla cassa centrale in Lobby, escono nel portamonete appena vinti, li prende solo il padrone»).

- **Solo il padrone: sì** ([V]). Il vassoio sta dentro il portafoglio di ognuno (`wallet:<id Telegram>`), l'id viene dalla sessione firmata e non dal messaggio; `wallet-take` svuota solo il proprio (`club-wallet.js:196-203`). Il contenuto dei vassoi arriva solo al collegamento del padrone (`worker.js:841-850`): gli altri non lo vedono.
- **Appena vinti: sul server sì, sul telefono fino a 25 secondi dopo** ([V]). I premi delle partite (tavoli, Pong, balilla, Zona…) entrano nel vassoio subito, ma il server non avvisa il vincitore: il telefono se ne accorge al giro di presenza dopo. Solo flipper e `/api/record` rispondono subito. L'avviso «+5 gettoni» compare solo nella Lobby 3D (`lobby3d.js:1495`).
- **Cassa centrale: i premi sì, le slot no** ([V]). I premi cadono nel vassoio `coin` della macchinetta del cambio. Le vincite delle slot, jackpot in BTN compreso, restano nel vassoio della slot (`slot-rossa`, `slot-oro`, `slot-nera`), come scritto in `docs/gettoni.md`. **Da decidere:** se «tutto alla cassa centrale» vale anche per le slot, va cambiato.
- **Ritirare da lontano** ([V]). Il server non controlla che tu sia davanti alla macchinetta: `wallet-take` vale da ovunque nella Lobby 3D. Sono comunque soldi tuoi.

### 12.3 Punteggi e premi

**M4. Il gettone non è legato alla partita (gravità media-alta, [P] il flipper, [V] il resto).**

- **Dove.** `public/lobby3d/lobby3d.js:1531-1541` (`payGame` e `spend`: paga il telefono), `worker.js:788-811` (flipper), `club-pinball.js:23-66`. `club-wallet.js:255-263`: esiste una `payGame` «dal server (flipper, balilla)», ma **nessuno la chiama**.
- **Flipper.** `pinball-start` non costa niente. Il punteggio vale se non supera 5.000 punti più 20.000 al secondo, uno ogni 20 secondi per tavolo. Ogni punteggio più alto del proprio record dà 5 gettoni. Provato: 10 partite finte da 21 secondi con punteggi 1.000, 1.001… 1.009: **45 gettoni vinti, 0 pagati**. Con i due tavoli, 30 gettoni al minuto.
- **Anche giocando onesti.** Chi tiene il record basso apposta (smette appena lo supera di poco) prende 5 gettoni a ogni partita: il premio va a «record battuto», non a «quanto».
- **Gli altri giochi.** Pong online (`pong-server.js:37-47`), Zona (`zona-server.js:345-358`), balilla, F1, biliardo, Golf: il server dà il premio a chi vince senza sapere se ha messo il gettone. Con l'app normale il gettone si paga; con un messaggio a mano no. A Pong, dopo una partita, «start» ne fa partire un'altra senza gettone (`pong-server.js:151-153`).
- **Correzione proposta.** Far pagare al server nel momento in cui la partita comincia: `pinball-start` scala il gettone (e risponde «INSERT COIN» se manca), il balilla quando ci si siede, Pong e Zona quando si apre il collegamento del gioco (un biglietto consumato all'ingresso), F1, biliardo e Golf a `join`/`start`. Il telefono non manda più `wallet-play` per questi. Per il flipper: premio solo se il record sale di una quota minima (per esempio il 5%).

**M6. Zona Operativa (gravità media, [V]; la frequenza [S]).**

- **Cambio squadra.** `zona-server.js:339-343`: il punteggio di una squadra è la somma delle eliminazioni di chi **in quel momento** è in quella squadra. `:544-554`: la squadra si cambia quando si vuole. A 5 secondi dalla fine passi alla squadra in vantaggio (se ha un posto, esce un bot), porti con te le tue eliminazioni e prendi i 5 gettoni. Cambiare squadra può perfino ribaltare il risultato.
- **Fermi a guardare.** `:314-323` e `:422-428`: basta una persona collegata perché le partite ripartano una dopo l'altra, con i bot a riempire le squadre. Non c'è un controllo «non sta giocando». Chi lascia il telefono nella Zona prende 5 gettoni ogni volta che la sua squadra di bot vince: circa una partita da 5 minuti su due ([S]: la frequenza dipende dai bot).
- **Rientrare senza gettone.** Uscendo dal gioco si riparte in fondo al corridoio, già oltre la porta (`lobby3d.js:3093-3096`). Basta tornare verso la porta (senza uscire) finché il corridoio si «riarma» (`:2707`) e camminare di nuovo fino in fondo (`:2725`): si rientra senza passare dalla gettoniera. La regola dice «1 gettone a ogni entrata».
- **Correzione proposta.** Tenere il punteggio per squadra (un contatore che non si sposta con le persone) e dare il premio solo a chi è stato in quella squadra per più di metà partita e ha fatto almeno un'eliminazione o un minimo di movimento. Niente cambio squadra nell'ultimo minuto. Per il corridoio: tornando dal gioco, la fine del corridoio non fa rientrare finché non si è usciti dalla porta (oppure chiede il gettone lì).

**M7. Moto Trial: traguardo dichiarato dal telefono (gravità media, [V]).**

- **Dove.** `moto-trial-server.js:153-161`. Un messaggio con `mode: 'finish'`, la `x` vicino al traguardo, la `y` giusta e l'ultimo piano vale come circuito finito. Non si guarda quanto tempo è passato né se il pilota è mai passato dai piani prima. Tra un messaggio e l'altro bastano 60 millisecondi (`:138`).
- **Esempio.** Dieci messaggi, uno per circuito: serie finita in meno di un secondo. Il premio parte se in classifica ci sono almeno due piloti (`:181`): basta un amico che abbia finito un circuito, anche lui con un messaggio. 5 gettoni per corsa, e di corse se ne aprono 20 ogni 10 minuti.
- **Correzione proposta.** Il server segna quando ogni pilota comincia un circuito e rifiuta un traguardo arrivato prima di un tempo minimo (qualche secondo sotto il record possibile), o senza pose precedenti lungo il percorso. Per il premio: almeno due piloti che hanno finito almeno metà dei circuiti.

**M11. Premi del Lunapark decisi da ogni telefono (gravità media-bassa, [V]).** Vale quando M3 sarà corretto: oggi quei premi non arrivano.

- **Autoscontri** (`public/lunapark/autoscontri.js:732-740`). A fine giro ogni telefono confronta i suoi punti con quelli degli amici **come li vede lui**, vecchi fino a un secondo (M9). Con punteggi vicini possono vedersi primi tutti e due (due premi) o nessuno. Se l'altro è sparito dalla lista (M5), resta «una persona sola»: niente premio.
- **Coda del calcinculo** (`calcinculo.js:231-240`, `:266`). La presa viaggia nella posa: due persone che la afferrano nello stesso secondo vincono tutte e due.
- **«Almeno due persone».** Lo conta il telefono guardando le pose (`calcinculo.js:111`, `autoscontri.js:106`). Si aggira dichiarando la vittoria direttamente (M1). Con l'app normale non si aggira.
- **Tiro, pesca, anelli, pugno.** Tutto sul telefono, compresa la fisica: giusto per giochi da soli, ma il premio è «sulla parola».
- **Correzione proposta.** Per i due premi tra persone, un arbitro piccolo sul server: il telefono chiede il premio dicendo giostra e giro (`dep`); il server lo dà al primo che lo chiede per quel giro, e solo se in quel momento almeno due pose sono su quella giostra.

**Cose controllate e a posto** ([V]).

- **Pong online:** fisica e punteggio sul server; il premio va a chi vince, mai se i due posti sono della stessa persona (`pong-server.js:39`). Resta che due amici d'accordo (o una persona con due account) fanno 5 gettoni a partita: è nelle regole («nessun tetto»), lo segnalo soltanto.
- **F1, biliardo, Golf, tavoli:** vincitore deciso dal server; i bot non prendono premi (`club-wallet.js:65-68`); i tutorial non danno risultati (`leaderboard.js:2`). Contro l'IA il premio c'è, come da regole.
- **Balilla:** gol e fine partita sul server; da soli (allenamento) i gol non contano (`balilla-rules.js:365`).
- **Binotto Simulator:** gare calcolate dal server; premio solo alle scuderie di persone; la prima volta non paga le gare vecchie (`simulator/prizes.js:12-15`).
- **Number Connect:** il server rifà la partita.

### 12.4 Porte della sala giochi

**Zona Operativa (`zc`).** ([V])

- Il gettone lo scala il telefono (`lobby3d.js:2011-2015`); `zc` è solo un contatore nella posa (`worker.js:1084`). Gli amici vedono la moneta e la porta aperta finché `zc` c'è (`lobby3d.js:2362-2363`). Funziona come descritto: si chiude 20 secondi dopo se chi ha pagato non passa.
- Il server non lega `zc` a un pagamento: chi manda la posa a mano apre la porta agli amici senza gettone. È lo stesso difetto di M4.
- Rientro senza gettone dal corridoio: vedi M6.
- Le collisioni tengono: la porta chiusa è un blocco spesso 42 cm (`corridor.js:241`), a ogni fotogramma ci si sposta al massimo di 27 cm (5,4 m/s di corsa per 0,05 s, `lobby3d.js:2807`), e l'ingombro del personaggio aggiunge 30 cm per parte. Non si passa attraverso.

**M12. Lunapark (`lb`) (gravità bassa, [V]).**

- **Sospetto confermato.** Il telefono manda `lb` per 8 secondi dopo il pulsante (`lobby3d.js:2198`) e gli amici lo leggono (`:2365`), ma in `worker.js` `lb` non c'è tra i campi della posa a piedi (`:1073-1092`): si perde. Gli amici non vedono il pulsante schiacciato né la porta aprirsi quando lo premi.
- **Perché si nota poco.** `lobby3d.js:2050`: la porta si tiene aperta «finché qualcuno è sulla soglia», e la soglia va da z -7 a z -5,4. Il muro è a z -6: la fascia comprende 60 cm **davanti** ai vetri, dalla parte della sala giochi. Chiunque si avvicini ai vetri la apre, senza pulsante. Per questo gli amici la vedono aprirsi lo stesso, appena ti metti davanti.
- **Correzione proposta.** Una riga in `worker.js` per `lb` (come `zc`). E decidere: se il pulsante deve servire, la soglia comincia dietro i vetri (z < -6,0); se no, si può togliere il pulsante.

**M8. Porta segreta della sala sicurezza (`sd`) (gravità media, [V]).**

- **Il segno «admin»: a posto.** `auth.js:158-159` rifà l'utente con soli cinque campi prima di firmare il gettone; `security` si aggiunge solo alla risposta (`:174-175`). Agli altri arrivano `id`, `player`, `name`, `photo`, `avatar` presi dal gettone (`lobby-hub.js:180`): `security` non c'è. Anche il rinnovo della sessione lo ricalcola dal segreto e non dal telefono.
- **Un non-admin può aprirla da fuori? Con l'app normale no, con un messaggio a mano sì.** Il tasto è nascosto e l'azione è protetta solo sul telefono (`lobby3d.js:2640`, `:2993`). Il server passa `sd` a chiunque sia a piedi o seduto (`worker.js:1054-1058`), senza guardare chi è né dov'è. Una posa con `sd: 1` fa aprire la porta sul telefono di tutti gli altri (`security-room.js:110-117`). Chi l'ha mandata, sul suo telefono, la vede ancora chiusa, ma può anche solo dichiarare una posizione dentro la stanza: la posizione la decide il telefono.
- **Passare dai muri? Con l'app normale no.** Porta chiusa e muri sono blocchi veri (`security-room.js:55-62`, `:96-98`), stesso conto della Zona.
- **Cosa vedono gli altri: non sempre la stessa cosa.** Ogni persona ha il suo contatore, non c'è uno stato unico della porta.
  - L'admin apre (`sd` 3) e poi entra in un cabinato, va al Lunapark o chiude l'app: la sua posa non porta più `sd`. Chi c'era la vede ancora aperta; **chi arriva dopo la vede chiusa**, e vede gli amici camminare dentro il muro.
  - L'admin apre (`sd` 3), uno da dentro chiude (`sd` 2). Chi arriva dopo legge per primo l'admin («aperta») e poi l'altro («chiusa», ma al primo sguardo un «chiusa» non conta, `:112-115`): **per lui è aperta, per tutti gli altri è chiusa**, e ci passa.
  - Tornando dal Lunapark o dalla Zona la Lobby dell'admin è nuova: per lui la porta è chiusa anche se gli altri la vedono aperta; il primo tocco la «apre» (non cambia niente per gli altri), il secondo la chiude.
- **Correzione proposta.** Uno stato solo sul server, come la radio del bancone: `secretDoor` nello spazio della Lobby, mandato a tutti con l'elenco. Il messaggio per cambiarlo vale solo se viene dall'admin (il server conosce `SECURITY_ADMIN_ID`) o da qualcuno la cui ultima posa è dentro la stanza. `sd` esce dalla posa.

### 12.5 Lunapark

**M5. Posa troppo lunga, buttata via dal server (gravità media-alta, [P] le misure, [V] l'effetto).**

- **Dove.** `worker.js:757`: un messaggio della Lobby più lungo di 512 caratteri viene ignorato, presenza compresa. `autoscontri.js:540-543`, `:553-556`: ogni macchinina libera che tocchi diventa «tua» fino alla fine del giro; `:788`: tutte le tue vanno nella posa, anche ferme, 8 numeri ciascuna (circa 54 caratteri).
- **Misure.** Presenza agli autoscontri: 377 caratteri senza libere (con colpi e salti fatti prima nel parco), 439 con una, 493 con due, **547 con tre**, 601 con quattro. Senza colpi né salti: 480 con tre, **534 con quattro**.
- **Cosa succede.** In un giro di tre minuti toccare tre o quattro macchinine libere è normale. Da quel momento ogni tua presenza viene scartata fino a fine giro. Gli amici ti vedono fermo dove eri. Dopo 65 secondi senza presenze il server ti toglie dall'elenco (`lobby-hub.js:161`): sparisci, la tua macchinina sembra libera, e a fine giro gli altri sono «da soli in pista», quindi niente premio per loro. Tu invece vedi tutto normale.
- **Anche nella Lobby 3D.** Camminando con hot dog e cola in mano, tre ordini lasciati alle macchinette, una macchinetta in uso e una porta aperta: 558 caratteri. Con due ordini si resta sotto (446). È raro, ma l'effetto è lo stesso: sparisci dopo un minuto.
- **Correzione proposta.** Portare il limite a 2.048 caratteri per la presenza (i campi sono già controllati uno per uno). Nella posa mettere solo le libere che si muovono, e lasciarle quando sono ferme da un paio di secondi. In ogni caso, un messaggio troppo lungo dovrebbe almeno aggiornare «ti ho sentito», così non sparisci.

**M9. Amici a 2 aggiornamenti al secondo (gravità media, [V] il meccanismo, [S] l'effetto).**

- **Dove.** `public/app.js:161`: l'elenco degli amici entra nel parco con un orologio fisso, ogni 500 ms. `autoscontri.js:757` dice «la posa arriva 5 volte al secondo» e porta avanti la macchinina dell'amico al massimo per 0,4 secondi (`:762`).
- **Cosa succede.** Tra telefono, server (200 ms), altro telefono e orologio dei 500 ms, la posizione di un amico è vecchia da 0,3 a 0,9 secondi. Dopo 0,4 secondi la sua macchinina smette di avanzare e aspetta il dato dopo: va a scatti. A 7,5 m/s, in mezzo secondo fa quasi 4 metri: l'urto che vedi tu e quello che vede lui non sono lo stesso, e i punti (3 da dietro, 2 di lato) dipendono da chi ha i dati più freschi.
- **Correzione proposta.** Passare l'elenco al parco appena arriva dal server (dentro `lobbyMessage`), non a orologio. Poi guardare in due se basta.

**M10. Orologi dei telefoni e valori senza misura (gravità media-bassa, [V] il meccanismo, [S] l'effetto).**

- **Partenza condivisa (`dep`).** `calcinculo.js:49-58`, `autoscontri.js:109-118`, `montagne.js`: «vince la più vecchia», e ognuno confronta `dep` con il **suo** `Date.now()`. Con gli orologi d'accordo regge bene anche con chi entra ed esce:
  - due che si siedono quasi insieme: il secondo prende la partenza del primo al fotogramma dopo (`calcinculo.js:277`);
  - chi si scollega a metà giro: per gli altri seduti il giro continua, perché hanno la stessa `dep`;
  - una `dep` di un giro finito non conta più, quindi non può bloccare la giostra.
- **Dove non regge.**
  - **Unico seduto che cade un attimo:** per chi guarda la giostra si ferma di colpo, e riparte a metà quando torna. Se nel frattempo un altro si è seduto (nuova `dep` tra 15 secondi), al ritorno del primo vale la sua, più vecchia: il secondo si trova di colpo a metà giro e scende prima.
  - **Orologio sbagliato.** Telefono A indietro di due minuti: la sua `dep`, vista da B, è di un giro già finito. B vede la giostra ferma con A seduto sopra; A gira per conto suo. La coda del calcinculo ha un «numero del giro» diverso sui due telefoni: la prendono tutti e due.
  - **Macchinine libere (`claim`).** Le calcola chi le ha toccate per ultimo, e «ultimo» è l'ora del telefono (`autoscontri.js:542`, `:806`). Un telefono con l'orologio avanti di un minuto si tiene per un minuto ogni macchinina che tocca: gli altri la urtano e non si muove.
- **Cosa lascia passare il server** (`worker.js:914-1031`).
  - `dep`, `tg`, `pgs`, `pgc`, `pronto` e l'ora dentro `lib`: qualsiasi numero fino a 10^14 (anno 5138). Il server sa che ora è e non la usa.
  - `lib`: posizione, direzione e velocità di ogni macchinina libera senza limiti (basta che siano numeri). Una posa fatta a mano può mettere le libere fuori pista o dar loro una velocità enorme, con un'ora nel futuro che le tiene «sue» per tutto il giro.
  - `seat` fino a 31 e `cab` fino a 63, per tutte le giostre. La ruota ha 8 posti: `ruota.js:218` legge `SEATS[seat].x` senza controllare, e con `seat: 20` nella posa di un altro dà errore a ogni fotogramma a chi è in quella cabina. Lo stesso in `calcinculo.js:102` con un seggiolino che non c'è. Il ciclo del parco non ha protezioni (`public/lunapark/main.js:797-804`): il fotogramma si interrompe prima di disegnare e lo schermo resta fermo finché quella posa c'è ([S]: non provato).
- **Con l'app normale** succede solo la parte degli orologi. Il resto chiede un messaggio a mano, e fa solo dispetto.
- **Correzione proposta.** Un orologio comune: il server mette la sua ora nel messaggio delle presenze e ogni telefono calcola la differenza una volta. Sul server: ore accettate solo tra «10 minuti fa» e «tra un minuto», `lib` dentro la pista e con velocità fino a 10 m/s, `seat` e `cab` nei numeri veri di ogni giostra. Nel parco: `SEATS[seat]?.x ?? 0`, e una protezione attorno all'aggiornamento di ogni giostra così un errore non ferma il disegno.

**Gettoniere e chioschi.** Il pagamento è M3. Il resto ([V]): il parco chiede all'app e aspetta la risposta fino a 5 secondi (`main.js:303-315`); senza risposta non parte. «Una persona alla volta» ai giochi a premio lo guarda il telefono dalle pose (`tiro.js:459`, `pesca.js:145`, `anelli.js:218`, `pugno.js:140`): due che pagano nello stesso mezzo secondo giocano insieme allo stesso banco, ognuno col suo gioco sul suo telefono. Non rompe niente.

**Macchinine prese da due persone.** Salire su una macchinina è deciso dal telefono (`autoscontri.js:667-683`): due che salgono sulla stessa nello stesso mezzo secondo restano tutti e due «sulla numero 3» per tutto il giro, uno sopra l'altro per chi guarda ([V]: nel codice letto non c'è niente che li separi). Lo stesso per i seggiolini del calcinculo; il treno non l'ho guardato. Correzione: se nella posa di un amico compare il tuo stesso posto, scende chi ha l'id più alto.

### 12.6 Il peso della posa

**M13 (gravità media-bassa, [P] le grandezze, [V] il resto).**

- **Quanti campi.** Circa 60 campi diversi possibili nella posa (`worker.js:889-1094`): 9 fissi (stazione, posto, colori), 3 di posizione, 7 di gesti a piedi, 5 per cibo, ordini e porta segreta, 3 da seduti, 18 del Lunapark a piedi e 17 sulle giostre (di cui `lib` fino a 64 numeri). Ogni persona ne manda una decina alla volta.
- **Quanto spesso.** Il telefono manda la posa quando cambia, al massimo 5 volte al secondo (`lobby3d.js:2870`, `lunapark/main.js:769`). Il server raccoglie i cambi e spedisce al massimo ogni 200 ms (`lobby-hub.js:214-242`).
- **Cosa spedisce.** Non la posa cambiata: **l'elenco intero di tutte le persone**, ognuna con nome, foto, colori, stato e posa. Misurato con 8 persone: 3.202 caratteri se camminano, 5.218 se sono agli autoscontri. E lo spedisce a **tutti** i collegamenti della Lobby, anche a chi è nella Lobby classica o dentro un gioco.
- **Il conto.** Basta che una persona su otto si muova di continuo: 5 messaggi al secondo da 3,2 kB a ogni telefono, cioè 16 kB al secondo, **circa 58 MB all'ora** (94 agli autoscontri). Per il server sono 8 × 5 = 40 messaggi al secondo in arrivo e 5 × 8 in uscita: niente. Per il telefono è poco lavoro (leggere 3 kB cinque volte al secondo) ma è traffico dati vero per chi gioca con la rete del telefono.
- **Altri sprechi piccoli.** A ogni messaggio il server rifà due volte il conto della firma del gruppo (`telegramAccessTag`, `auth.js:109-110`: non tiene il risultato, a differenza di `internalKey`) e rilegge i dati di tutti i collegamenti (`worker.js:1065-1069`). Sul telefono ogni elenco fa ridisegnare la lista delle persone della Lobby classica anche se è coperta dalla 3D (`app.js:538`, `renderSocial`).
- **Correzione proposta.** Dividere in due: nome, foto e colori nel pacchetto completo (che parte di rado); nel messaggio dei movimenti solo `id` e posa di chi è cambiato. Non mandarlo a chi è dentro un gioco. Tenere in memoria `telegramAccessTag`. Con questo si scende di 5-10 volte.

### 12.7 Cose piccole (M14, [V])

- **Premio perso se l'invio fallisce.** Se la chiamata a `/lobby/result` di un tavolo va persa, la classifica recupera il risultato dai tavoli finiti (`lobby-hub.js:301-309`) ma lo salva senza dare il premio; dopo, la chiave c'è già e il premio non parte più. Binotto Simulator segna il premio come dato prima di spedirlo (`simulator/server.js:106-113`): se la Lobby non risponde, è perso. Raro. Correzione: nel recupero chiamare `prizeWinners` quando la chiave è nuova.
- **`payGame` del server** (`club-wallet.js:255-263`): mai chiamata, e il commento dice che flipper e balilla pagano dal server. Va con M4.
- **Agganci di prova nell'app vera.** `public/lunapark/main.js:308` e `:318`: con `?prova` nell'indirizzo gettoni e cibo sono gratis; `:1005-1050`: `window.lunapark` con dentro ogni giostra e i suoi `_prova` (stato della partita, sparo, pesca). Nell'app il parco si apre senza `?prova`, e i soldi veri li tiene il server: non danno gettoni. Ma è lo stesso tipo di aggancio tolto da Ruggine nell'Area 10.
- **Balilla, premio a chi è seduto alla fine** (`balilla-hub.js:340-358`): chi si siede nel posto libero della squadra che sta vincendo, all'ultimo gol, prende i 5 gettoni; chi ha giocato tutta la partita e si alza prima no.
- **Slot senza freno.** `wallet-slot` non ha un tempo minimo tra un giro e l'altro. Con un ritorno del 110% voluto, uno script fa migliaia di giri al minuto e incassa il 10% di tutto. Correzione: un giro ogni 3 secondi per persona, sul server.
- **Coda dei messaggi del portafoglio** (`public/lobby-link.js:15`, `QUEUE = 4`): con la rete caduta, dal quinto acquisto in poi il più vecchio si perde (cibo preso e non pagato). Raro.
- **Tavoli contro l'IA.** Ogni vittoria contro il computer vale 5 gettoni, con la sola Lega da 1 BTN a settimana. È nelle regole; lo segnalo perché, con le slot al 110%, i gettoni in giro possono solo crescere: prima o poi i 50 BTN di partenza non conteranno più niente.

### 12.8 Le misure eseguite

Tutto al commit `88c7acc`. Il programma di misura sta fuori dal repo.

| Misura | Esito |
|---|---|
| `wallet-pay` con `constructor`, `toString`, `__proto__`, `hasOwnProperty` | saldo da 1 a 50 BTN, tutte e quattro |
| «Pago 1, vinco 5» su cinque giochi diversi, poi 200 volte sulla ruota | da 5 a 825 gettoni; cambiati, 209 BTN |
| 5 biglietti di Acquedotto!, punteggi 0-4 | 20 gettoni di premio |
| 10 partite finte al flipper, record +1 ogni 21 s | 45 gettoni, 0 pagati |
| Cambio avanti e indietro, messaggio doppio, cambio senza gettoni | esatto, pagato una volta, rifiutato |
| Slot: ritorno e jackpot (`slotOdds`) | 90,2% + jackpot = 110,2%; 1 su 2.986 |
| Lunghezza della presenza: autoscontri con 0-7 libere, Lobby con cibo e ordini | vedi M5 |
| Elenco di 8 persone | 3.202 e 5.218 caratteri |
| `node scripts/branch-diff.mjs` | «Nessuna differenza» |

**Non fatto.** Nessuna prova sul server vero (M3, M6, M7, M8 e M12 sono letti, non eseguiti). Nessuna prova su telefono. Gli 8 passi della CI non li ho rifatti: non ho cambiato codice.

### 12.9 File letti

**Per intero:** `club-wallet.js`, `public/slot-rules.js`, `public/coin-games.js`, `lobby-hub.js`, `worker.js`, `api.js`, `worker-shared.js`, `auth.js`, `club-pinball.js`, `pong-server.js`, `moto-trial-server.js`, `simulator/prizes.js`, `simulator/server.js`, `leaderboard.js`, `public/lobby-link.js`, `public/lobby3d/lunapark-door.js`, `public/lobby3d/security-room.js`, `public/lobby3d/corridor.js`, `docs/gettoni.md`, `docs/sala-sicurezza.md`, `docs/stato.md`, `CLAUDE.md`.

**Solo in parte:**

- `public/app.js`: righe 1-583 (portafoglio, Zona, Lunapark, collegamento della Lobby) e `sendPresence`; il resto no.
- `public/lobby3d/lobby3d.js`: portafoglio e `payGame` (1440-1549), porte (1995-2107), posa (2190-2198), amici (2339-2379), collisioni e movimento (2570-2735), invio della posa (2850-2870), ritorno da Zona e Lunapark (3088-3101).
- `public/lunapark/main.js`: pagamenti e premi (255-344), amici, posa e ciclo (690-1073).
- `public/lunapark/`: `calcinculo.js` (40-114, 140-294), `autoscontri.js` (50-119, 380-400, 520-580, 640-844), `tiro.js` (452-645), `pesca.js` (140-339), `anelli.js` (214-351), `pugno.js` (136-305), `ruota.js` (60-80, 205-303); `montagne.js` e `chioschi.js` solo con ricerche (pagamento, `dep`, posa).
- `zona-server.js`: ingresso, squadre e bot (150-275), partita e premio (300-430), cambio squadra (540-560).
- `balilla-hub.js` (300-380 e ricerche), `f1-server.js`, `biliardo-server.js`, `golf-server.js`, `public/golf/match.js`, `club-machines.js`, `public/lobby3d/balilla-rules.js`: solo vincitori, numero minimo di giocatori e premio.
- `public/lobby3d/slot.js`, `gettoni.js`, `coin-slot.js`: solo ricerche (che cosa mandano al server, dove usano il caso: solo per l'animazione).
- `tests/club-wallet.test.mjs` (l'inizio), `wrangler.jsonc`, `docs/lunapark.md` (ricerche).

**Non letti:** `public/lunapark/montagne-fisica.js`, `rides.js`, `bancarelle.js`, `catene.js`, `corpo.js`, `luci.js`, `scenery.js`, `suoni.js` (fisica, grafica e suoni); `simulator/engine.js`; `zona-bots.js` e `public/zona/`; `public/arcade-link.js`, `public/games-catalog.js`; i giochi arcade che mandano il record (solo la riga che lo manda); `docs/slot.md`, `docs/zona-operativa.md`, `docs/moto-trial.md`; il resto delle prove.

---

## Area 13: verifica delle correzioni dell'Area 12

**Cosa ho letto per intero:** le differenze tra `88c7acc` e `92e80a3` di tutti i file di codice e delle prove (elenco in 13.12), più i file interi dove serviva il contesto. **Non fatto:** nessuna prova su telefono o in Telegram; quello che riguarda cosa si vede a schermo è [V] sul codice, non visto.

### 13.1 I problemi dell'Area 12, uno per uno

| # | Com'è ora | Stato |
|---|---|---|
| M1 | La vittoria vale solo per 8 giochi (`WIN_GAMES`), il punteggio solo per 2 e con un tetto (`SCORE_CAP`), il record arriva solo da `/api/record`, giostre e giochi premiati dal server non lasciano più il biglietto. Resta il guadagno di 4 gettoni a biglietto per i giochi da soli (R5). I 10 secondi minimi tolgono premi veri (R3) | **a metà**, più un problema nuovo |
| M2 | `Object.hasOwn`, costo intero obbligatorio, saldo rovinato a 0 e non più a 50 (`club-wallet.js:111-116`, `:208-213`, `:291`) | **risolto** [P] |
| M3 | Lunapark e pagina Giochi pagano con `/api/pay`; il parco parte solo dopo il sì del server e lascia il biglietto, quindi il premio arriva (`public/app.js:197-207`, `lobby-hub.js:572-593`) | **risolto** [V], prova nel server vero |
| M4 | Il server scala il gettone a flipper, balilla, Pong, F1, biliardo e Golf; la Zona dà un premio per gettone. A metà per Pong (R6). Moto Trial e Number Connect danno ancora il premio senza guardare il gettone. Problemi nuovi sul telefono: R2 e R9 | **risolto in gran parte** |
| M5 | Limite della presenza a 2.048 caratteri, oltre il limite resta «ti ho sentito»; le libere ferme da 2 secondi escono dalla posa. Con 3, 5 e 7 libere: 562, 670 e 778 caratteri | **risolto** [P] |
| M6 | Ultimo minuto senza cambio squadra (aggirabile, R10); il premio chiede l'ingresso pagato, quindi chi rientra dal corridoio senza gettone o resta fermo vince al massimo un premio per gettone; dal corridoio si rientra solo dopo essere usciti dalla porta | **risolto come scelto** |
| M7 | Traguardo valido solo dopo 5 secondi e dopo i piani; premio con due piloti a metà serie. I piani li dichiara il telefono, e ricollegarsi li azzera (R7) | **a metà**, più un problema nuovo |
| M8 | Uno stato solo sul server, cambiato dall'admin o da chi ha l'ultima posa dentro la stanza, un cambio al secondo; `sd` tolto dalla posa. Resta la posa finta (R12) | **risolto** |
| M9 | L'elenco degli amici passa al parco appena arriva, più un giro ogni 2 secondi | **risolto** [V] |
| M10 | Ora del server in ogni messaggio di presenze, usata da tutto il parco (in `public/lunapark/` non c'è più nessun `Date.now()` fuori da `orologio.js`); ore accettate da 10 minuti fa a tra un minuto; posti veri per giostra (16×8, 24, 8, 8: tornano con i modelli); un errore di una giostra non ferma il disegno | **risolto** [V] |
| M11 | Arbitro sul server: un premio per giro, solo con due persone sulla giostra. Non possono più vincere in due. Ma a fine giro degli autoscontri il premio può saltare (R4), e il premio va al primo che chiede (R12) | **risolto**, più un problema nuovo |
| M12 | `lb` passa; da fuori la porta si apre solo col pulsante (`public/lobby3d/lobby3d.js:2050-2052`) | **risolto** [V], prova |
| M13 | Elenco intero solo quando cambia chi c'è, poi solo le pose cambiate, e solo a chi ha una posa. Problema nuovo R1; i colori viaggiano ancora (R11) | **risolto per il caso comune**, più un problema nuovo |
| M14 | Premio recuperato dalla classifica, `payGame` sostituita da `enterGame`, `?prova` tolto, `window.lunapark` solo nella pagina da sola, slot ogni 2 secondi, coda a 16, saldo mandato subito a chi vince, premio del balilla a chi c'era dall'inizio | **risolte** [V] |

### 13.2 Le proposte dell'Area 12, una per una

| # | Stato | Nota |
|---|---|---|
| 12.1 | fatta | con la prova (`constructor`, `toString`, `__proto__`, `hasOwnProperty`, `valueOf`) |
| 12.2 | fatta | il tempo minimo è uno solo per tutti i giochi e vale per l'ultimo biglietto: R3 e R5 |
| 12.3 | fatta | strada scelta: `/api/pay`; `a.inClub` resta per i messaggi del collegamento |
| 12.4 | fatta, Pong a metà | Zona: scelta diversa (premio per gettone). Flipper: niente quota minima, per scelta |
| 12.5 | fatta | |
| 12.6 | fatta nelle parti scelte | ultimo minuto e corridoio; le altre due parti non scelte dal proprietario |
| 12.7 | fatta | i piani sono dichiarati dal telefono e non sopravvivono a un ricollegamento: R7 |
| 12.8 | fatta | |
| 12.9 | fatta | |
| 12.10 | fatta | |
| 12.11 | fatta | |
| 12.12 | fatta | l'arbitro guarda le pose di adesso, non quelle del giro: R4 |
| 12.13 | fatta | manca l'elenco a chi entra dopo (R1); i colori restano nei movimenti (R11) |
| 12.14 | fatte | slot a 2 secondi invece di 3; `?prova` tolto del tutto |
| 12.15 | fatta in parte | vedi 13.10 |
| 12.16 | fatta | sezione 7 di `docs/controlli-prima-del-rilascio.md` |

### 13.3 Gettoni: scalati due volte o mai, ingressi, `/api/pay`, `/lobby/charge`

**Come funziona ora.** Il telefono mette il gettone (`wallet-play` dal collegamento nella Lobby 3D, `/api/pay` fuori) e il portafoglio segna un **ingresso** per quel gioco (`club-wallet.js:302-305`, al massimo 3, validi 6 ore). Quando la partita comincia il server chiama `enterGame` (`:342-353`): consuma l'ingresso, oppure scala lui un gettone, oppure dice no. I giochi lontani dalla Lobby lo chiedono con `/lobby/charge` (`worker-shared.js:79-91`, `lobby-hub.js:563-568`, percorso interno: da fuori non si raggiunge).

**Cosa va bene ([V], in parte [P]).**

- **Niente doppio scalo per la stessa partita.** Telefono e server non si sommano: il gettone del telefono diventa l'ingresso che il server consuma. Lo mostra la prova del repo, rifatta: un gettone al cabinato, poi `enterGame` non tocca il saldo; al secondo `enterGame` ne scala uno; al terzo dice no.
- **Niente corse.** F1, biliardo, Golf e Pong chiedono il gettone dentro `blockConcurrencyWhile` (`f1-server.js:450`, `biliardo-server.js:292`, `golf-server.js:42`, `pong-server.js:58`): due tocchi insieme non pagano due volte. Se poi l'entrata fallisce (gara piena o già partita) il gettone torna (`f1-server.js:513-518` e gli altri due).
- **`/api/pay`** accetta solo quattro tipi, chiede la sessione, non paga due volte lo stesso numero (`ref`), risponde col saldo vero. Il record non passa da lì né dal collegamento.
- **Vassoi.** Nessuna modifica alle regole: le vincite delle slot nel vassoio della slot, i premi in quello della macchinetta, li prende solo il padrone.
- **Premi doppi.** `/lobby/result` paga una volta per chiave come prima. Il recupero dalla classifica (`lobby-hub.js:354-365`) paga solo se la chiave è nuova e solo per i tavoli creati dopo la prima volta che gira: non paga le partite vecchie. Lettura e scrittura sono una dopo l'altra senza attese di rete in mezzo, quindi il risultato del tavolo arrivato nel frattempo non raddoppia.

**R2. Balilla, «di nuovo» (gravità media; server [P], telefono [V]).**

- **Server.** A «di nuovo» il server scala un gettone a tutti i seduti (`balilla-hub.js:283-284`). Il telefono di chi ha premuto ha già messo il suo (`public/lobby3d/balilla.js:481`), e quello diventa l'ingresso: per lui torna. Gli altri pagano senza aver premuto niente. Provato con tre seduti: chi preme passa da 4 a 3, il secondo da 3 a 2, il terzo ha 0 e viene alzato dal tavolo (`balilla-hub.js:298-311`).
- **Telefono.** A chi viene alzato il server manda `{type:'balilla-coin', error}`. In `public/` questo tipo non lo legge nessuno (ho cercato). In `public/app.js:555-557` un messaggio con un tipo non previsto finisce nel ramo dell'elenco completo: `clubStation` diventa nullo (la radio si spegne), `games` e `onlineUsers` si svuotano (gli amici spariscono dalla 3D), `lastLobby` perde sgabelli e classifiche, e alla fine esce «Elenco non valido.». Torna a posto al prossimo elenco completo (un messaggio in chat, qualcuno che entra o esce).
- **Quando succede.** Due amici al balilla, uno ha finito i gettoni, l'altro preme «di nuovo». Anche sedendosi con il saldo del telefono non aggiornato.

**R6. Pong, rivincita gratis (gravità media-bassa, [P]).** Il gettone della rivincita si chiede solo nel ramo `start` con la partita finita (`pong-server.js:159-173`). Il tasto di riavvio manda `reset` (`public/arcade/pong.js:246`), che crea una partita nuova e mette la fase in pausa (`pong-server.js:154-156`); il `start` dopo non passa più dal pagamento. Lo stesso con il cambio di modalità. Provato con `PongRoom` vero e una Lobby finta: due seduti, 2 gettoni; rivincita con `start`, altri 2; rivincita con `reset` e `start`, 0; il premio parte tutte e tre le volte.

**R9. «INSERT COIN» che non si vede (gravità bassa, [V]).**

- **Flipper.** Il gettone del telefono si mette quando ci si avvicina (`lobby3d.js:3009`), una volta; ogni partita dopo, nella stessa seduta, la scala il server in silenzio. Senza gettoni il server non segna l'inizio e manda il saldo con `coin:'flipper'` (`worker.js:833`), ma `walletUpdate` non guarda quel campo (`lobby3d.js:1479-1496`): la partita si gioca e il punteggio non entra in classifica, senza un avviso.
- **Pong.** Chi entra senza gettoni riceve 402 sull'apertura del collegamento (`pong-server.js:88`). Il telefono non può leggere quella risposta: vede solo la chiusura e riprova ogni 0,85 secondi, per sempre (`public/arcade-link.js:190-215`). Succede a chi entra dall'invito in chat senza passare dal cabinato. Alla rivincita il server manda `{type:'coin'}`, ma il telefono legge solo `state` (`arcade-link.js:187`): il tasto non fa niente.

**R13, parte sui gettoni (gravità bassa, [V], [P] dove scritto).**

- **Partita creata e mai partita.** Creare una gara di F1, biliardo o Golf scala il gettone (`lobby-hub.js:730-735`); se nessuno entra e la sala si chiude da sola, o chi l'ha creata la chiude, il gettone non torna. Prima il gettone era «a seduta», ora è «a partita creata».
- **Ingresso scaduto.** Gettone messo al cabinato, partita non cominciata, 6 ore dopo: l'ingresso non c'è più e il server ne scala un altro (o dice INSERT COIN, [P]).
- **Pong.** Un gettone lascia sia il biglietto (vittoria col computer) sia l'ingresso (online) [P]: con un gettone si può dichiarare una vittoria e giocare una partita online.
- **Risposta persa.** Se `/api/pay` paga ma la risposta non arriva, il parco dice «non pagato» e il nuovo tentativo ha un numero nuovo (`ref: Date.now()`, `app.js:205`): paga due volte. Raro.

### 13.4 Premi dichiarati dal telefono

**R5. Uno speso, cinque vinti (gravità media, [P]).** Per Ruggine 89, Pong col computer, tiro, pesca, anelli e pugno il server non può sapere chi ha vinto: lo dice il telefono. I controlli nuovi sono il biglietto e i 10 secondi (`club-wallet.js:275-278`). Ma l'ora segnata è quella dell'**ultimo** gettone e non cambia quando un biglietto si usa: si pagano 5 biglietti, si aspettano 10 secondi, si dichiarano 5 vittorie di fila. Provato: da 5 a 25 gettoni in un giro, 125 dopo un minuto con un gioco solo, +120 a giro con i sei giochi insieme. Acquedotto! con i punteggi a scaletta da 0 a 100: 101 gettoni pagati, 500 vinti, una volta sola (poi il record non sale più). Serve mandare le richieste a mano (`/api/pay` e `/api/record`).

**R3. Premio vero rifiutato (gravità media; il rifiuto [P], i tempi del pugno [V], pesca e anelli [S]).**

- **Pugno forte.** Dopo il gettone il pallone scende in 1,5 secondi, la barra fa un giro ogni 1,2 secondi, il colpo arriva 0,2 secondi dopo il tocco e la macchina lo misura subito (`public/lunapark/pugno.js:163-172`, `:198-208`, `:269-272`, `:296-299`). Un colpo buono al primo tiro chiama `win` 3-4 secondi dopo il gettone; al secondo tiro, se si fa in fretta, si resta ancora sotto i 10 (stima dai tempi letti, non misurata).
- **Server.** Meno di 10 secondi dal gettone: `ok: false`, niente premio; il biglietto resta ma nessuno lo riusa (provato: vittoria a 6 secondi rifiutata, biglietto ancora lì).
- **Telefono.** Il parco ha già scritto «5 gettoni nel vassoio» e la risposta negativa viene ignorata (`app.js:193`, `.catch(()=>{})`). `s.vinto` è già vero, quindi nei tiri dopo non richiama.
- **Altri giochi.** Alla pesca la prima paperella con la stella e agli anelli una serie tirata in fretta possono stare sotto i 10 secondi: i tempi non li ho misurati ([S]).
- **Prova a mano da un minuto:** pugno forte, colpire appena la barra è in alto al primo tiro, poi guardare il vassoio della macchinetta.

### 13.5 Presenze: `users` e `moves`

**Come funziona ora.** `presenceBroadcast` (`lobby-hub.js:236-289`) divide l'elenco in due: «chi c'è» (nome, foto, stato, sgabello) e le pose. Se cambia chi c'è manda `users` a tutti; se cambiano solo le pose manda `moves` con le sole pose cambiate, e solo ai collegamenti che hanno una posa (più chi si è mosso). Il telefono mette le pose nuove nell'elenco che ha (`app.js:557`).

**R1. Chi entra dopo non sa dove sono i fermi (gravità media, [P]).**

- **Causa.** Aprire la Lobby 3D non cambia «chi c'è» (la posa ne è fuori), quindi non parte nessun `users`. Chi non aveva una posa non ha ricevuto i `moves` di prima, e quando la prende riceve solo il suo.
- **Prova.** `LobbyHub` vero con tre collegamenti finti: A nella Lobby classica, B entra nella 3D, cammina, si siede su un divano. A apre la 3D: riceve un `moves` con la sua posa soltanto; di B conosce ancora «nessuna posa», quella vera è seduto a (5; 12). A non vede B finché B non si muove o finché non cambia chi c'è.
- **Dove succede.** Dalla Lobby classica alla 3D (`openLobby3D` non richiede l'elenco, `app.js:210-216`). Tornando dalla Zona: lì la posa è nulla per tutta la partita (`app.js:893`), almeno 5 minuti senza movimenti. All'avvio diretto nella 3D per chi si è mosso mentre i modelli caricavano.
- **Cosa si vede.** Amici fermi nel posto di prima, o mancanti, anche se seduti al tavolo accanto. Chi cammina si corregge in 200 ms; chi sta fermo no. Lo sgabello fa eccezione: fa parte di «chi c'è».
- **Perché le prove non lo vedono.** `tests/lobby-presence.test.mjs` controlla che chi non ha la posa non riceva i passi degli altri, ma non che li recuperi quando la riprende.

**R11. Il peso che resta (gravità bassa, [P]).** Un `moves` con una persona che cammina è 230 caratteri contro i 2.998 dell'elenco di 8: 13 volte meno. Con 8 persone che camminano insieme è 1.518: la metà. La posa porta ancora a ogni passo maglia, pantaloni, dettagli, capelli, pelle, `slot`, `mode` e `pair`, circa 130 caratteri su 190 che non cambiano mai. Il conto in memoria di `telegramAccessTag` e la lista classica non ridisegnata con la 3D aperta sono fatti.

**Altre cose guardate ([V]).** `lobbyBroadcast` rimette in pari chi c'è e le pose, quindi dopo un pacchetto completo i `moves` partono dal punto giusto. Dopo un'ibernazione il primo invio è l'elenco intero. Una posa che torna nulla (uscita dalla 3D) arriva come `moves` con `null`.

### 13.6 Parco: arbitro e orologio

**R4. Premio degli autoscontri perso a fine giro (gravità media; meccanismo [V], frequenza [S]).**

- **Telefono.** A fine giro, nello stesso passo: chiama `win('luna-autoscontri', s.dep)`, poi mette `s.phase = 'sceso'` e `s.dep = 0` (`public/lunapark/autoscontri.js:738-756`). Da quel momento la posa non ha più `ride` (`:789-795`) e parte entro 200 ms (`public/lunapark/main.js:776`). Con l'orologio comune tutti i telefoni finiscono il giro nello stesso istante: anche le pose degli amici perdono `ride` insieme.
- **Server.** L'arbitro conta i collegamenti che **adesso** hanno `ride: 'autoscontri'` e un `dep` vicino, e vuole che ci sia anche chi chiede (`lobby-hub.js:484-499`). La richiesta del premio fa più strada della posa: messaggio al contenitore dell'app, richiesta HTTP, controllo della sessione, Lobby. Se arriva dopo le pose nuove: 409 «Il premio c'è con almeno due persone sulla giostra».
- **Telefono, dopo.** L'errore viene ignorato (`app.js:193`); il parco ha già scritto «Hai vinto».
- **La coda del calcinculo** non ha il problema: si prende a giro in corso, con tutti ancora seduti.
- **La prova del repo** tiene le pose ferme sulla giostra mentre chiede il premio (`tests/expedition-runtime.test.js:119-130`), quindi passa.
- **Prova a mano:** in due agli autoscontri, a fine giro guardare se i 5 gettoni arrivano davvero nel vassoio.

**Cosa regge nell'arbitro ([V]).** Un premio per giro: i giri già premiati si ricordano (ultimi 50) e una richiesta con una partenza entro un minuto da una già premiata è rifiutata; due richieste insieme non passano tutte e due (`lunaBusy`). La stessa persona con due collegamenti conta una volta. Il giro si segna come premiato solo se il premio è stato dato davvero.

**R12, parte sull'arbitro (gravità bassa, [V]).** Il premio va «al primo che lo chiede»: il server non sa chi ha fatto più punti né se il giro è finito. Chi è sulla giostra con un amico e manda la richiesta a mano 10 secondi dopo il gettone prende il premio di quel giro.

**Orologio ([V]).** `noteServerClock` tiene la differenza più alta vista, cioè quella del messaggio arrivato più in fretta (`app.js:175`), e la passa al parco con ogni elenco. Due cose piccole (R13): un messaggio in ritardo di oltre 2 secondi fa ripartire la differenza da quel valore, e il parco va indietro di quei secondi fino al messaggio dopo (da soli e fermi può durare); l'ora del server arriva con `users` e `moves`, non con il pacchetto completo, quindi il primo valore arriva quando qualcuno si muove.

**Posti doppi ([V]).** Due sullo stesso seggiolino o sulla stessa macchinina prima della partenza: resta chi ha l'id più basso (confronto tra testi, uguale sui due telefoni), l'altro torna «pagato» e sceglie un altro posto senza ripagare.

### 13.7 Porte

- **Porta segreta ([V], prova nel server vero).** Lo stato sta nella Lobby (`secretDoor`) e arriva con l'elenco completo; il tasto muove subito la porta e poi vale lo stato del server. Un rifiuto rimanda l'elenco a chi ha chiesto, così la sua porta torna com'è. Chi è dentro può sempre riaprire: nessuno resta chiuso. Il messaggio parte una volta sola, senza coda: non può riaprire la porta più tardi.
- **R12, parte sulla porta (gravità bassa, [V]).** «Dentro la stanza» è l'ultima posa mandata dal telefono (`worker.js:799-803`), e la posa non è controllata contro i muri. Un non-admin manda una posa a (-14; 9) e poi `secret-door`: la apre per tutti. È proprio quello che fa la prova del repo. Prima bastava un messaggio, ora due. Stanza vuota: il danno è nullo.
- **Porta del Lunapark ([V]).** Da fuori si apre solo col pulsante; chi è sulla soglia la tiene aperta solo se è già aperta; da dentro si apre da sola. `lb` arriva agli amici per 8 secondi.
- **Zona ([V]).** `zc` passa. Dal corridoio si rientra solo dopo essere usciti nella sala giochi (`lobby3d.js:2708-2710`).

### 13.8 Moto Trial e Zona

**R7. Moto Trial (gravità media-bassa, [V]).**

- **Ricollegarsi a metà circuito.** I piani passati e l'ora d'inizio stanno nel collegamento. Un collegamento nuovo parte con `tiers: 0` (`moto-trial-server.js:121-122`). Al traguardo servono tutti i piani meno uno (`:164-167`); i 10 circuiti hanno 4, 5, 5, 6, 7, 6, 6, 7, 7, 8 piani ([P], contati con `makeCourse`). Chi si ricollega dal terzo piano in poi non li ha più: il traguardo è rifiutato in silenzio. Il telefono continua a rimandarlo (`public/moto-trial/game.js:44-47`) e il tasto per andare avanti resta spento (`:84-85`): bisogna rifare il circuito, e niente lo dice. Sul telefono un collegamento che cade a metà corsa è normale.
- **Messaggi finti.** `packet.tier` lo manda il telefono (`moto-trial-server.js:156`): basta un messaggio per piano e aspettare 5 secondi. Dieci circuiti in 50 secondi invece di 1: ancora molto più in fretta di chi guida.
- **Cosa regge.** Un traguardo arrivato prima dei 5 secondi viene rimandato dal telefono e passa appena scadono. Il premio vuole due piloti con almeno 5 circuiti finiti ciascuno.

**R10. Zona (gravità bassa; [V], gli ingressi [P]).**

- **Ultimo minuto.** `p.picked` sta nel giocatore in memoria, uno per collegamento (`zona-server.js:551-552`). Chi chiude e riapre il gioco nell'ultimo minuto è un giocatore nuovo: la sua prima scelta vale sempre e può prendere la squadra in vantaggio.
- **Ingressi.** Cinque gettoni alla gettoniera senza vincere: ne restano segnati 3, e 3 sono i premi che si possono poi prendere restando dentro. Il quarto e il quinto gettone non danno niente.
- **Chi resta fermo.** Vince ancora circa una partita su due grazie ai bot ([S], come nell'Area 12), ma ogni premio consuma un gettone pagato.

### 13.9 Slot e balilla

- **Slot al 95% ([P]).** `slotOdds()` dà 95,09% in tutto (75,09% dalle vincite in gettoni più il jackpot), jackpot 1 su 2.986.
- **Un giro ogni 2 secondi ([P]).** Dopo 1,5 secondi rifiutato, dopo 2,0 accettato; un giro rimandato con lo stesso numero torna uguale e non conta come giro nuovo. Sul telefono un giro rifiutato ferma i rulli come quando mancano i gettoni (`lobby3d.js:1490`), senza una scritta (R13). Giocando non dovrebbe capitare: i rulli girano più di 2 secondi.
- **Balilla, `markStart` ([V], [P]).** La lista di chi c'era si riempie finché il punteggio è 0-0 e riparte vuota a ogni partita nuova (campo nuovo). Chi si siede dopo il primo gol non prende il premio. **R12:** la lista ricorda le persone, non il lato. Provato al tavolo del bar: A da una parte, B e C dall'altra; sul 4-0 B si alza e si siede dal lato di A; vince il lato di A e il premio va ad A e a B.
- **Balilla, gettone ([P]).** Sedersi costa un gettone (quello del telefono, consumato dal server). Alzarsi e risedersi nella stessa partita ne costa un altro, come prima. Il ricollegamento che riprende il posto non costa niente.

### 13.10 Cosa le prove nuove non coprono (R8)

**Coperto bene.** Portafoglio: M1, M2, ingressi, rimborso, premio per gettone della Zona, saldo rovinato (`tests/club-wallet.test.mjs`). Server vero: `/api/pay` con e senza soldi, numero ripetuto, tipi vietati, 402 alla creazione e all'entrata del biliardo senza gettone (`tests/access-runtime.test.js`); presenza da 600 caratteri, `lb`, `zc`, porta segreta da fuori e da dentro, arbitro degli autoscontri con una e due persone, traguardo della Moto rifiutato e poi accettato (`tests/expedition-runtime.test.js`). Ritorno della slot, ultimo minuto della Zona, `startIds` del balilla, coda a 16.

**Non coperto.**

| Cosa | Problema che lascerebbe passare |
|---|---|
| Un collegamento senza posa che poi la prende: riceve le pose degli altri? | R1 |
| Balilla: sedersi e «di nuovo» con 0 gettoni; chi paga a «di nuovo» | R2 (la prova dà 50 gettoni a tutti) |
| Un messaggio del server con un tipo che l'app non conosce | R2 |
| Vittoria vera a meno di 10 secondi dal gettone; 5 biglietti e 5 vittorie di fila | R3, R5 |
| Arbitro con le pose che lasciano la giostra prima della richiesta; arbitro del calcinculo | R4 |
| Pong: gettone sedendosi, rivincita, `reset`, 402 (nessuna prova tocca il gettone di Pong) | R6, R9 |
| Flipper: `pinball-start` con e senza gettone, inizio rimandato che non paga due volte | R9 |
| Moto Trial: ricollegarsi a metà circuito; i 5 secondi da soli (la prova li controlla insieme ai piani); «due piloti a metà serie» | R7 |
| Zona: ricollegarsi nell'ultimo minuto; premio per gettone passando da `/lobby/result` | R10 |
| Slot: un giro rifiutato entro 2 secondi (la prova sposta l'orologio di 3 secondi a giro e non prova il rifiuto) | — |
| Ore fuori finestra e posti che non esistono nella posa (`nearNow`, `RIDE_LIMITS`) | — |
| Recupero dei premi dalla classifica; coda dei premi del Simulator; saldo mandato subito a chi vince | — |
| Rimborso quando l'entrata fallisce dopo il gettone (F1, biliardo, Golf); gettone del Golf | — |
| Porta segreta: admin, un cambio al secondo | — |
| Orologio del parco (`noteServerClock`, `orologio.js`) e pagamenti del parco lato telefono | — |

### 13.11 Le misure eseguite

Due programmi fuori dal repo importano i file veri (`club-wallet.js`, `public/slot-rules.js`, `lobby-hub.js`, `auth.js`, `pong-server.js`, `balilla-hub.js`, `public/moto-trial/physics.js`).

| Misura | Risultato |
|---|---|
| 5 biglietti di un gioco, 10 secondi, 5 vittorie | da 5 a 25 gettoni; 125 dopo un minuto |
| Un giro da 10 secondi con i 6 giochi a vittoria dichiarata | +120 gettoni |
| Vittoria 6 secondi dopo il gettone | rifiutata, biglietto ancora lì |
| Acquedotto! con punteggi da 0 a 100 | 101 pagati, 500 vinti |
| 5 gettoni alla gettoniera della Zona senza vincere | 3 ingressi, poi 3 premi |
| Ingresso del biliardo usato dopo 6 ore | scaduto |
| Un gettone al Pong | 1 biglietto e 1 ingresso |
| Slot | 95,09%, jackpot 1 su 2.986; giro dopo 1,5 s no, dopo 2,0 s sì |
| Presenze: A apre la 3D dopo che B si è seduto | A riceve solo la sua posa |
| Caratteri: elenco di 8, una persona che cammina, 8 che camminano | 2.998, 230, 1.518 |
| Pong: tre partite, rivincita con `start` e poi con `reset` | gettoni 2 + 2 + 0, premi 3 |
| Balilla: cambio di lato sul 4-0; «di nuovo» con uno a 0 gettoni | premio a tutti e due; `balilla-coin` a chi viene alzato |
| Presenza agli autoscontri con 3, 5, 7 libere | 562, 670, 778 caratteri |
| Piani dei 10 circuiti di Moto Trial | 4 5 5 6 7 6 6 7 7 8 |

**Prove del repo, rifatte in una copia fuori dal repo** (file copiati nella cartella temporanea, `node_modules` solo collegato e poi scollegato): `club-wallet`, `club-slot`, `lobby-presence`, `lobby-link`, `balilla-bar`, `zona-bots`, e nel server vero `expedition-runtime`, `balilla-runtime`, `access-runtime`, `f1-runtime`, `biliardo-runtime`. **Tutte passano.** Non rifatti: `release:check`, `format:check`, `test:ui`, `test:simulator`, `test:table-runtime` e il resto di `npm test`.

### 13.12 File letti

**Differenze lette per intero (`88c7acc` → `92e80a3`):** `api.js`, `auth.js`, `balilla-hub.js`, `club-wallet.js`, `lobby-hub.js`, `worker-shared.js`, `worker.js`, `biliardo-server.js`, `club-pinball.js`, `f1-server.js`, `golf-server.js`, `moto-trial-server.js`, `pong-server.js`, `simulator/server.js`, `zona-server.js`, `public/app.js`, `public/lobby-link.js`, `public/lobby3d/lobby3d.js`, `security-room.js`, `slot.js`, `public/slot-rules.js`, tutto `public/lunapark/` (`anelli.js`, `autoscontri.js`, `calcinculo.js`, `chioschi.js`, `main.js`, `montagne.js`, `orologio.js`, `pugno.js`, `rides.js`, `ruota.js`, `tiro.js`), le 11 prove cambiate in `tests/`, e i documenti `docs/gettoni.md`, `lunapark.md`, `sala-sicurezza.md`, `slot.md`, `zona-operativa.md`, `controlli-prima-del-rilascio.md`.

**File riletti per intero:** `club-wallet.js`, `pong-server.js`, `public/lobby-link.js`, `public/coin-games.js`, `docs/stato.md`, `CLAUDE.md`.

**Solo in parte:** `worker.js` (700-1000, 1090-1200), `lobby-hub.js` (150-380), `balilla-hub.js` (40-410), `moto-trial-server.js` (1-16, 96-155), `public/lobby3d/lobby3d.js` (1476-1545 e ricerche), `public/lunapark/pugno.js` (156-217, 262-303), `autoscontri.js` (728-802), `public/arcade/pong.js` (236-285), `public/arcade-link.js` (172-241), `public/moto-trial/game.js` (36-91), `security-room.js` (9-22), `tests/lobby-presence.test.mjs` (1-50); `zona-server.js`, `f1-server.js`, `biliardo-server.js`, `golf-server.js`, `public/lobby3d/balilla.js`, `chioschi.js`, `calcinculo.js`, `main.js` solo con ricerche.

**Non letti:** `package.json` e `package-lock.json` (solo il numero di versione), `public/index.html` (solo i timbri), `public/lunapark/pesca.js` e i tempi di `anelli.js` e `tiro.js` (per questo R3 lì è [S]), `public/zona/`, il gioco del flipper (`flipper3d.js`), `public/golf/match.js`, `simulator/` oltre a `server.js`.

---

## Area 15: verifica della pulizia del codice

### 15.A Pezzi staccati (Lobby 3D)

- **Testo uguale [P].** Un programma rimette ogni pezzo al posto della sua chiamata, cambia `kit.nome` e `oggetto.nome` in `nome` e confronta con `lobby3d.js` di prima. Restano 18 differenze, tutte previste:
  - import, costanti e CSS spostati;
  - `muri.js`, `luci.js`, `misure.js` fatti a mano (letti: `arcadeFinish` e `litRoom` passano con `get`, giusto);
  - quattro funzioni spostate più in alto, identiche;
  - `film` → `filmReady`;
  - `impronta()`.
- **Incollatura [P].** Su 22 pezzi: nessun valore fermo che cambia, nessun `get` preso una volta sola, nessuna scrittura senza `set`, nessuna scrittura persa.
- **Nomi oscurati [P].** Un solo caso, V5, oggi innocuo.
- **Nomi usati prima di essere pronti [P].** Simulando la costruzione, nessuna lettura diretta di un nome non pronto. Il caso più vicino, `walletShow()` → `slotButtons()` (`portafoglio.js:19-31`), è protetto da `slotUi`, come prima.
- **`destroy()` [V].** Ascoltatori e intervalli si annotano sostituendo `window.addEventListener` e `window.setInterval`, che valgono anche dentro i moduli. Le chiamate sono le stesse e nello stesso momento.
- **Ordine di avvio [P].** Uguale: le istruzioni sono nello stesso ordine.

### 15.B Server

- **`worker.js` [P].** 34 funzioni identiche. `fetch` è uguale più `return await this.tableRequest(…)`, dentro lo stesso `blockConcurrencyWhile` e lo stesso `try`. `alarm` è uguale meno la riga delle spedizioni.
- **`Room extends TableRoom` [V].** Stesso `this`, stessi metodi; `Room` resta esportata da `worker.js`.
- **Posa [V].** `server/club/posa.js` confrontata riga per riga con `worker.js:951-1180` di prima: identica. Guida della gatta e macchinette entrano come funzioni, chiamate negli stessi punti.
- **Messaggi del club [V].** Copia fedele; unica differenza V10.
- **`lobby()` [P].** 15 rotte, stesse parole e stesso ordine. Quando una rotta non risponde si prosegue verso 405 e 404, come nella catena di `if`.
- **File solo spostati [P].** 38 su 42 uguali a parte i percorsi. Gli altri quattro: due con virgolette tolte da Prettier, `lobby-hub.js` (diviso) e `leaderboard.js` (filtro tolto).
- **Stato salvato [P].** Nomi degli oggetti uguali. Delle 23 chiavi lette da `worker.js`, `lobby-hub.js`, `api.js` e `auth.js` manca solo `expedition`, tolta per scelta.

### 15.C `app.js` e Simulator

- **`app.js` [P].** 8 pezzi; rimesso insieme è uguale a prima, cambiano solo import e timbri. Sessione e avvio della Lobby 3D sono rimasti dove erano.
- **Avvio [P], [V].** `startSession()` è l'ultima riga: prima non parte niente che usi i pezzi. Le letture «troppo presto» segnalate passano tutte da un tasto (`action`, `setPayGate`) o da un osservatore, quindi arrivano dopo.
- **Simulator [P].** 5 pezzi; uguale a prima.
- **Nomi per le prove [V].** `createGame` e `qualifyingClock` ci sono. Un nome dimenticato lo troverebbe ESLint.
- **Nomi persi nascosti [P].** Ho cercato i nomi non definiti che ESLint non vede perché esistono anche nel browser (`open`, `stop`, `name`…): nessuno.

### 15.D Scena di F1, precaricamento, `personaggio/`

- **Scena di F1 [P].** 84 metodi identici parola per parola. Sono rimessi nel prototipo non enumerabili, come in una classe; `QUALITY` è esportata come prima.
- **Precaricamento [V], [P].** 139 indirizzi, tutti come li chiede l'app. Nessun doppione, mappa degli import prima dei link, niente di `app.js` fuori elenco. Il difetto è V1.
- **`public/personaggio/` [P].** Il modello sta accanto al codice che lo cerca. Nessun riferimento al vecchio posto. Su 74 risorse citate in `public/`, nessuna manca.
- **Funzioni in comune [P].** `piece`, `setMaterial`, `canvasTexture`, `fitFont`, `texture`, `vendingSounds` erano uguali parola per parola nei file che ora le importano. I file con una versione diversa hanno tenuto la loro.

### 15.E Codice tolto

- **Collegamenti «lab» [V].** Ora si chiudono come ogni collegamento sconosciuto (`worker.js:215-218`). Nessun telefono ne apre più.
- **Sveglia delle spedizioni [V].** Finisce in `tableAlarm`, che senza stato esce subito (`tavolo.js:561-562`). I dati restano, senza danni.
- **Filtro dell'elenco [V].** Vedi V2. Una spedizione ancora «attiva» e senza scadenza resta nascosta dal filtro di sempre. Passano solo le archiviate e le finite.
- **Classifiche [V].** Nessun effetto: una spedizione non aveva lo stato di un tavolo.

### 15.F Prove e strumenti

- **Cosa coprono bene:** import e nomi esportati (`imports`), nomi non definiti (`lint`), grandezza, posa del server e del telefono, pagamenti del parco, elenco del precaricamento.
- **Buchi:** l'incollatura dei pezzi (V3), l'impronta non ripetibile (V4), le risorse citate (V8). Nessuna prova costruisce la Lobby 3D con un film acceso, con un amico o da telefono: lì resta solo la prova a mano.
- **Strumenti:** vedi V5, V6, V8. `stacca-pezzo` non si ferma nemmeno davanti a un `return` nel blocco staccato (oggi nessuno).

### 15.G Rilascio su `main`

- **[P]** `main` è fermo a `dde9e8f`, anche su GitHub. `git diff main b331c8e` è vuoto: prima della pulizia i due rami erano uguali byte per byte. Dopo la 1.0.87 su `main` non è cambiato niente.
- **[V]** La cartella `..\copilot-main` è un worktree dello stesso repo: da lì il ramo `staging` si vede.
- Quindi il risultato giusto su `main` è «l'albero di staging». Rilanciare `sposta.mjs` e poi copiare i file a mano è più lungo e più fragile.

### 15.H Rimasto da fare dell'Area 14

- **Non fatti, e va bene dopo il rilascio:** `sessione.js`, `club-3d.js`, `orologio-server.js` (`app.js` è già a 40 KB), i suoni brevi in comune, i doppioni della Zona, la prova di `movimento.js`.
- **Ancora aperto:** i file importati solo senza timbro (9 all'avvio).
- **Limite del metodo:** i pezzi sono tagliati ma non separati. `movimento.js` riceve 65 nomi e `macchinette.js` circa 70; lo stato resta in variabili sparse di `lobby3d.js`. Raccoglierlo in pochi oggetti è un lavoro a parte, da fare dopo.
- `lobby3d.js` è a 62,6 KB su un tetto di 65.

---

## Proposte di miglioramento

| # | Proposta | Risolve | Sforzo |
|---|---|---|---|
| 1 | Posizione nella Lobby 3D: mandare un messaggio piccolo con le sole persone, non tutta la Lobby. Raccogliere i cambi e spedire al massimo ogni 200 ms. Freno sul server per collegamento. Tenere le classifiche in memoria e ricalcolarle solo quando arriva un risultato | 1, parte di 8 | medio |
| 2 | Togliere le chiamate tra oggetti da dentro `blockConcurrencyWhile`: il tavolo avvisa la Lobby dopo il blocco (o con `waitUntil`), la classifica non interroga più i tavoli | 2 | medio |
| 3 | Controllo del gruppo sui collegamenti: `null` vuol dire "non so", non "fuori". Una sola domanda a Telegram alla volta per persona. Controllo a tempo (per esempio ogni minuto) e non a ogni messaggio | 3 | piccolo |
| 4 | Tetto di collegamenti per persona (per esempio 3) su Lobby, tavoli, Cinema e lavagna. Posti riservati ai giocatori del tavolo | 4 | piccolo |
| 5 | Una funzione unica che legge la richiesta fermandosi al limite, usata ovunque al posto di `req.text()` e `req.json()` | 6 | piccolo |
| 6 | Lavagna: elimina solo chi l'ha aperta (la colonna c'è già), lavagna 1 non eliminabile, tetto di lavagne per persona e di tratti per lavagna, freno sui tratti | 7 | piccolo |
| 7 | Un freno generico per persona, in memoria, da usare su creazione di sale, sale Cinema, lavagne e sui messaggi in diretta. Tetto ai tavoli archiviati per persona, e mandarli solo ai loro giocatori | 8 | medio |
| 8 | Flipper: comando di amministrazione per togliere un punteggio, subito. Poi: il telefono annuncia l'inizio della partita e il server rifiuta punteggi impossibili per la durata | 5 | piccolo, poi medio |
| 9 | Classifiche: chiudere una partita in corso vale come abbandono (vittoria all'altro) oppure richiede l'accordo. Eliminare solo prima dell'inizio. Number Connect: non fidarsi del ritardo dichiarato | 9 | medio |
| 10 | Mandare ai telefoni solo nome, foto e un identificativo. Togliere nome utente e scadenza. Cifrare il backup prima di mandarlo a Telegram. Comando per cancellare i dati di una persona | 10 | piccolo, medio per il backup |
| 11 | Chiave segreta interna (o metodi separati) per i percorsi interni: ripristino, risultati, coda degli avvisi | 1.1 | medio |
| 12 | Sessione: durata massima dal primo accesso (per esempio 7 giorni) e ambiente scritto nel gettone. Bot separato per staging | 1.1 | piccolo |
| 13 | Pulizie: togliere `staging-worker.js`, correggere l'eliminazione di Labyrinth, messaggi di errore generici, scadenza per le chiavi `chatlimit:` e `migrated:`, non scrivere quando si legge un tavolo finito | 1.4, 1.5, 1.6 | piccolo |
| 14 | Calcio balilla: scadenza sul segnale "gioco sul telefono", fermare il timer dopo qualche minuto senza comandi | 1.3 | piccolo |
| 15 | Avvisi: togliere dalla coda solo dopo l'invio riuscito; il webhook risponde sempre "ok" a Telegram | 1.9 | piccolo |
| 16 | Prove automatiche per i punti 1-4: molti collegati che camminano, classifica e mossa insieme, Telegram che non risponde, collegamenti in eccesso | tutti | medio |

**Ordine consigliato:** 3, 4 e 5 subito (piccoli e chiudono tre problemi alti o medi), poi 1 e 2, poi il resto.

### Proposte per l'Area 2

| # | Proposta | Risolve | Sforzo |
|---|---|---|---|
| 2.1 | Biliardo, F1 e Golf mandano la chiave interna quando scrivono il risultato (come fa già Labyrinth) e controllano la risposta. Una prova automatica: partita finita → riga in classifica | A | piccolo |
| 2.2 | Flipper: tenere l'inizio della partita per persona (in memoria nell'oggetto Lobby, o nello spazio) invece che nel collegamento; il telefono rimanda inizio e punteggio se in quel momento è scollegato | C | piccolo |
| 2.3 | Non aprire un collegamento nuovo a ogni ritorno in primo piano: riaprirlo solo se è chiuso o non risponde. Da solo toglie gran parte di C, D ed E e dimezza gli invii completi della Lobby | C, D, E | piccolo |
| 2.4 | App nascosta: non far alzare subito dal balilla e dallo sgabello. Tenere il posto per un tempo di grazia (per esempio 20-30 secondi) e liberarlo solo se la persona non torna | D, E | medio |
| 2.5 | Calcio balilla: non azzerare il punteggio quando l'avversario si alza; azzerarlo quando si siede una persona diversa, o dopo il tempo di grazia | D | piccolo |
| 2.6 | Posti e sgabelli: liberarli quando il collegamento tace da troppo (il balilla ha già il segnale ogni 3 secondi, gli sgabelli hanno `seen`). Sgabelli: la stessa persona che torna si riprende la sua prenotazione | F | piccolo |
| 2.7 | Quando il collegamento della Lobby si riapre, il telefono rimette a posto il suo stato: si alza dallo sgabello o richiede la prenotazione, e si risiede subito al balilla senza aspettare il giro dei 3 secondi | D, E | piccolo |
| 2.8 | F1 e Biliardo: segnare quando ogni giocatore ha chiesto lo stato l'ultima volta. Chi non si fa sentire da 15-20 secondi viene guidato subito dal pilota automatico (pochi secondi invece di un minuto). Contare l'assenza per giocatore e non per partita | B | medio |
| 2.9 | F1 e Biliardo: tasto «Abbandona» per chi vuole uscire (da lì in poi pilota automatico immediato). Se il creatore è assente, anche gli altri possono chiudere. Biliardo a due: l'assenza prolungata dell'avversario vale come vittoria per chi resta | B | medio |
| 2.10 | Aprire dalla Lobby una partita in attesa mostra prima la sala d'attesa con un tasto «Entra», invece di farti entrare subito | B | piccolo |
| 2.11 | Calcio balilla: salvare punteggio e partite vinte a ogni gol, e riprenderli dopo un riavvio | G | piccolo |
| 2.12 | Pong: tenere il posto di chi è caduto per 15-20 secondi prima di offrirlo ad altri; mettere in pausa se uno dei due non manda comandi da qualche secondo | H | piccolo |
| 2.13 | Controllo del collegamento sul telefono: se dopo il segnale periodico non arriva niente entro pochi secondi, chiudere e riaprire. Su Cloudflare si può rispondere al segnale senza svegliare l'oggetto (`setWebSocketAutoResponse`) | I | piccolo |
| 2.14 | F1 e Biliardo: dopo alcune richieste di stato fallite mostrare «Collegamento perso, riprovo…»; se la sessione è scaduta dirlo | J | piccolo |
| 2.15 | Cabinati: chi guarda sta in piedi dietro, non sul primo posto; F1 con più di 5 piloti: gli altri in piedi accanto | 2.5 | piccolo |
| 2.16 | Prove automatiche: collegamento sostituito a metà partita (flipper, balilla, sgabello), giocatore assente in F1 e Biliardo, posto di Pong durante il ricollegamento | tutti | medio |

**Ordine consigliato per l'Area 2:** 2.1 e 2.2 prima di portare le correzioni di sicurezza su `main` (sono nati da lì). Poi 2.3, che è piccola e migliora tre problemi insieme. Poi 2.8 e 2.9, che sono il problema più sentito da chi gioca. Il resto dopo.

### Proposte per l'Area 3

| # | Proposta | Risolve | Sforzo |
|---|---|---|---|
| 3.1 | Misurare prima di tutto: un riquadro di prova (acceso da Debug) con fotogrammi al secondo, comandi di disegno, triangoli e texture (`renderer.info`), da guardare su un telefono economico e su uno buono | tutti | piccolo |
| 3.2 | Flipper: ridipingere il tabellone e aggiornare le lampadine solo se sei in sala giochi e vicino; da lontano una volta ogni tanto o mai. Togliere le mipmap dalla texture del tabellone | L1 | piccolo |
| 3.3 | Limite ai fotogrammi: 60 al massimo (30 sui telefoni lenti), e da fermi senza nessuno che si muove scendere a 20-30 o disegnare solo quando cambia qualcosa | L2 | piccolo |
| 3.4 | Un gruppo per sala, e nascondere le sale che non si possono vedere da dove sei (come già si fa per le luci). Dall'atrio restano visibili solo le sale che hanno la porta nell'inquadratura | L3 | medio |
| 3.5 | Unire gli oggetti fermi che hanno lo stesso materiale (muri, cornici, casse, pezzi dei cabinati, cinema) e riusare materiali e geometrie uguali invece di crearne uno a chiamata | L3 | medio |
| 3.6 | Personaggi: tetto a quelli disegnati per intero (per esempio i 12 più vicini), gli altri semplificati o solo con il nome; chi è nella Lobby classica non va disegnato o va disegnato semplice | L3 | medio |
| 3.7 | Luci: mettere le luci dei flipper nell'elenco per sala (rifare l'elenco quando arriva il modello). Biliardo: due faretti invece di quattro, o luce dipinta sul panno. Tetto di 4-5 luci accese | L4 | piccolo |
| 3.8 | Qualità automatica: se i fotogrammi durano troppo, abbassare la risoluzione, togliere l'antialias e i materiali con la vernice. Una scelta a mano in Settings (Alta, Media, Bassa) | L9 | medio |
| 3.9 | Togliere la sfocatura dietro ai tasti sul telefono (basta lo sfondo scuro semitrasparente). Tela trasparente solo quando c'è davvero un film da far vedere sotto | L9 | piccolo |
| 3.10 | Film: farlo partire solo in sala cinema o con lo schermo in vista; fuori, fermarlo e liberarlo. Non prepararlo durante lo splash. Con l'app nascosta metterlo in pausa | L5 | piccolo |
| 3.11 | Volumi di radio e film attraverso Web Audio, o pausa e muto al posto del volume a zero, così funzionano anche su iPhone. Radio spenta davvero in sala cinema | L6 | medio |
| 3.12 | Se la 3D non parte: passare subito alla Lobby classica, ricordarlo per quella sessione, non riprovare da soli e pulire la pagina. Un interruttore «Lobby 3D» anche in Settings | L7 | piccolo |
| 3.13 | Ascoltare `deactivated` e `activated` di Telegram e trattarli come app nascosta e tornata: fermare la 3D, la radio del club e segnare «assente» | L8 | piccolo |
| 3.14 | Memoria: liberare le tele dei disegni che non cambiano più dopo il primo invio alla scheda grafica; pareti a 1024 sui telefoni; tagliare i suoni del balilla in pezzetti corti | L10 | medio |
| 3.15 | Audio: risvegliarlo ogni volta che non è «in funzione» (non solo se «sospeso»); un motore audio solo per radio e Lobby | 3.4 | piccolo, medio per unirli |
| 3.16 | Comandi: joystick che nasce dove appoggi il dito; tasto «Scossa» per il flipper; disposizione da telefono solo se il primo comando è davvero un tocco; vibrazione su gol, colpi e flipper | 3.5 | piccolo ognuno |
| 3.17 | Pulizia del ciclo: non creare oggetti a ogni fotogramma, scrivere gli stili solo quando cambiano, casse della radio aggiornate 10 volte al secondo | 3.1 | piccolo |

**Ordine consigliato per l'Area 3:** 3.1 (misurare), poi 3.2, 3.3, 3.7, 3.9 e 3.10: sono tutti piccoli e insieme tolgono gran parte del consumo. Poi 3.12 e 3.13. Poi i medi: 3.4 e 3.5 (oggetti), 3.8 (qualità), 3.11 (iPhone).

### Proposte per l'Area 4

| # | Proposta | Risolve | Sforzo |
|---|---|---|---|
| 4.1 | Snooker: rimettere la bianca nella D cercando un punto libero, come fanno già palla 8 e palla 9 (`freeSpot`), anche dopo la parità sulla nera | G1 | piccolo |
| 4.2 | Flipper Grand Prix: cancelletto inclinato come nel Binotto GT. In più, per sicurezza su tutti e due: se una pallina resta ferma più di qualche secondo fuori dal pistone e dai box, una piccola spinta automatica | G2 | piccolo |
| 4.3 | Calcio balilla: tempo massimo di possesso (per esempio 10-15 secondi con la palla ferma o quasi vicino alle proprie aste), poi rimessa all'avversario | G3 | piccolo |
| 4.4 | Calcio balilla: rialzi più grandi ai lati delle porte, che riportino la palla verso l'asta della difesa, così non serve rimetterla dal foro | G4 | medio (va riprovato il gioco) |
| 4.5 | Calcio balilla: contare il gol quando il centro della palla supera la riga di poco (per esempio un terzo del raggio), oppure una leggera discesa dentro la porta. Nel rimbalzo dentro la porta, invertire la velocità solo se la palla va verso il lato | G5 | piccolo |
| 4.6 | Biliardo: leggere la direzione del colpo senza scambiare lo zero per «mancante» | G6 | piccolo |
| 4.7 | Flipper: negli urti tra palline saltare quelle sulla rampa (e non spostare quella ferma ai box) | G7 | piccolo |
| 4.8 | Flipper: nella fisica non creare oggetti a ogni passo (bersagli con raggio ed elasticità già pronti, niente copie dell'elenco) | G8 | piccolo |
| 4.9 | Portare nel repo le prove di simulazione come prove automatiche: partite a caso con seme fisso per i tre giochi, più i casi limite trovati (lancio a forza zero, bianca nella D, palla lenta in porta, direzione di traverso) | tutti | medio |
| 4.10 | Palla 8: il server rifiuta il colpo sulla nera senza buca chiamata; il pilota automatico chiama la buca più vicina alla nera | G9 | piccolo |
| 4.11 | 5 birilli: decidere i due casi (birilli prima dell'avversaria, birilli dal pallino mosso dalla propria bilia) e scriverli in `docs/biliardo.md` | G10 | piccolo |
| 4.12 | Togliere il codice del kickback che non si usa più; un solo limite di durata del colpo per server e animazione | 4.1, 4.3 | piccolo |

**Ordine consigliato per l'Area 4:** 4.1 e 4.2 (sono i due casi in cui una partita si rovina o si blocca), poi 4.6, 4.7 e 4.5 che sono righe singole. Poi 4.3. La 4.9 conviene farla insieme alle correzioni, così ogni caso resta controllato. La 4.4 cambia il gioco e va provata con calma.

### Proposte per l'Area 5

| # | Proposta | Risolve | Sforzo |
|---|---|---|---|
| 5.1 | Pulizia del codice morto, in un commit solo: computer del balilla (server e telefono), pannello nascosto, kickback, tasto audio e avviso nascosti della Lobby 3D, `staging-worker.js`, `telegram-setup.html`, le 19 esportazioni mai usate, compatibilità con Cluedo e con il vecchio formato di F1 | Q5 | piccolo |
| 5.2 | Decidere tre cose provvisorie: la taratura del balilla sul telefono (tenerla e toglierle l'etichetta, o toglierla), il flipper a pagina intera (collegarlo o toglierlo), le sagome a scatole (toglierle ora che i modelli ci sono) | Q5 | piccolo |
| 5.3 | Decidere Labyrinth: se resta fuori, togliere gioco, server, prove e il passo della CI | Q6 | piccolo |
| 5.4 | Errori del server: un tipo di errore per i messaggi voluti; ogni altro errore si scrive nei log e risponde 500 con un testo generico. In tutti i giochi e nei tavoli | Q4 | piccolo |
| 5.5 | Fisica dei flipper in un modulo solo (urti, flipper, pistone, palline, scossa, fine pallina) e due file piccoli con tracciato, rampe e punti | Q2 | medio |
| 5.6 | Una base comune per i giochi online a turni: sul server la parte Lobby, salvataggio, sveglia e assenze; sul telefono apri, chiudi, stato, orologio, margini e vibrazione. F1, Biliardo e Golf ci mettono solo le loro regole | Q3 | medio |
| 5.7 | Piccoli aiuti condivisi sul server: `userOf(req)` per leggere l'utente una volta, `lobbyHub(env)` ovunque, una sola `json`. Sul telefono: `prefs.js` ovunque, un solo «è un telefono?», una sola vibrazione | Q8 | piccolo |
| 5.8 | Dividere la Lobby 3D in moduli, uno per volta, cominciando da quelli più staccati: audio e mixer, cinema, bacheca, sgabelli, cabinati, comandi. Ogni modulo riceve quello che gli serve invece di leggere le variabili comuni | Q1 | grande (a tappe piccole) |
| 5.9 | Formattazione: far controllare a prettier tutte le cartelle (non un elenco a mano), con un elenco corto di esclusi. Portare dentro i file fitti un po' per volta, ognuno in un commit di sola formattazione | Q7 | piccolo per la regola, medio per i file |
| 5.10 | Cattura degli errori anche nelle pagine dei giochi: un piccolo modulo che manda l'errore alla pagina principale, che lo registra come gli altri. Messaggio visibile quando l'aggiornamento del tavolo fallisce | Q9 | piccolo |
| 5.11 | `npm test` che esegue tutti i file di `tests/` da solo e riporta tutti i fallimenti (per esempio `node --test`), senza la riga lunga; togliere il controllo doppio dalla CI | Q10 | piccolo |
| 5.12 | Dividere `Room.fetch` e `LobbyHub.lobby` in una tabella percorso → funzione; una chiave «tipo» salvata in ogni oggetto, così la sveglia sa subito di chi è | Q1 | medio |
| 5.13 | Piccole coerenze: `window.__gara` solo con `?dev`, commento di `tests.yml` aggiornato, una lingua sola per i commenti nuovi, codici d'errore distinti (400 richiesta sbagliata, 403 non puoi, 409 la partita è cambiata) | Q10 | piccolo |

**Ordine consigliato per l'Area 5:** 5.1, 5.2 e 5.3 insieme (sono solo togliere, e alleggeriscono tutto il resto). Poi 5.4 e 5.10, che fanno vedere gli errori veri. Poi 5.7 e 5.11. La 5.5 conviene farla insieme alle correzioni dei flipper dell'Area 4. La 5.6 e la 5.8 sono i lavori grossi: vanno fatti a pezzi, quando si tocca comunque quel codice.

### Proposte per l'Area 6

| # | Proposta | Risolve | Sforzo |
|---|---|---|---|
| 6.1 | Togliere lo Sprint da staging: prendere da `main` i sei file di `public/gara/`, cancellare `sprint.js`, `npm run stamp`. Controllare che F1 parta in tutte e tre le modalità | S2, R5 | piccolo |
| 6.2 | Portare su `main` la ripresa del posto al balilla con la sua prova, aggiungendo la condizione «solo se la connessione vecchia tace da qualche secondo» | S3, R1, R2 | piccolo |
| 6.3 | Portare su `main` la rimessa in allenamento che guarda solo le aste di chi gioca | S4 | piccolo |
| 6.4 | Portare su `main` `blender/auto.blend` | S5 | piccolo |
| 6.5 | Portare su `main` i tre file dell'ambiente di prova (`tests.yml`, `deploy-gate.mjs`, `wrangler.jsonc`), che lì non cambiano niente | S7 | piccolo |
| 6.6 | Aggiornare `docs/ambiente-di-prova.md` (togliere la riga «Prove in corso») e portarlo su `main` | S7, R6 | piccolo |
| 6.7 | Dare a staging il numero di versione di `main` dopo ogni rilascio | S8, R4 | piccolo |
| 6.8 | Blender: decidere il modello modificato del Binotto GT (salvarlo o scartarlo), cancellare `drone.blend1`, aggiungere `*.blend1` a `.gitignore` sui due rami | S6 | piccolo |
| 6.9 | Decidere Ruggine 89: lasciarlo pubblico com'è, oppure toglierne il cabinato da `main` finché non è pronto | S1, R6 | piccolo |
| 6.10 | Un controllo ripetibile: un piccolo programma che elenca le differenze tra i due rami lasciando fuori versione e timbri. Dopo 6.1-6.7 deve dire «nessuna differenza»; da lì in poi ogni riga che compare è una modifica ancora da portare | tutti | piccolo |

**Ordine consigliato per l'Area 6:** 6.1 su staging. Poi, in un solo commit su `main` con versione +1, le 6.2, 6.3, 6.4, 6.5 e 6.6. Poi 6.7 su staging. A quel punto i due rami sono uguali, e la 6.10 serve a tenerli così. Le 6.8 e 6.9 sono decisioni tue e non bloccano il resto.

### Proposte per l'Area 7 (prove nuove, in ordine di utilità)

| # | Proposta | Risolve | Sforzo |
|---|---|---|---|
| 7.1 | Rendere certa `table-rules.test.js`: mazzo con seme fisso, oppure accettare 7 o 9 carte spiegando perché. Nelle prove a partite complete usare un seme e stamparlo quando falliscono | T1, T9 | piccolo |
| 7.2 | Numerazione di tavoli e sale, nel server vero: la prima è la 1, la seconda la 2; cancellata la 1, due creazioni nello stesso istante prendono 1 e 3; il numero resta dopo un aggiornamento. Con sale di Pong o Golf al posto di Labyrinth | T2 | piccolo |
| 7.3 | Collegamento della Lobby, lato server: «ping» → «pong», quarto collegamento della stessa persona che chiude il più vecchio, app nascosta e posto tenuto 30 secondi. Nel server vero | T4 | piccolo |
| 7.4 | Collegamento della Lobby, lato telefono: spostare la logica (riapri solo se chiuso o muto, ping ogni 25 secondi, coda dei messaggi) in un modulo piccolo e provarlo con un collegamento finto e un orologio finto | T4 | medio |
| 7.5 | Calcio balilla attraverso il server vero, con quattro telefoni finti: due per lato, ognuno muove solo la sua coppia, pausa se uno tace, posto ripreso da una connessione nuova, server messo in pausa e riacceso con i posti al loro posto | T5 | medio |
| 7.6 | Flipper: i casi limite del Binotto GT (cancelletto, tre rampe, box) e partite a caso con seme fisso su tutti e due i tavoli, dai programmi dell'Area 4 | T6 | piccolo |
| 7.7 | Lavagna nel server vero: entrare, disegnare, cancellare, eliminare solo la propria, indovinare a Pictionary | T6 | medio |
| 7.8 | Collegamenti di F1 e Biliardo sul telefono: richiesta di stato che fallisce → «Collegamento perso», sessione scaduta, ritorno della rete. Con una rete finta | T3 | piccolo |
| 7.9 | Sgabelli e classifica del flipper attraverso i messaggi veri del collegamento (non solo i moduli) | T6 | piccolo |
| 7.10 | Dividere le due prove a copione unico in parti che falliscono da sole; rinominare `expedition-runtime` in `multiplayer-runtime` | T8 | piccolo |
| 7.11 | `lobby-presence`: orologio finto al posto delle attese vere | T7 | piccolo |
| 7.12 | Lobby 3D: man mano che si divide in moduli (proposta 5.8), provare le parti senza grafica: urti con i muri, gradini del cinema, sala e luci, primo posto libero, posa mandata al server. Per il resto una lista di controlli a mano da fare prima di ogni rilascio (camminare in ogni sala, sedersi, flipper, balilla in due, cinema) | T3 | medio |
| 7.13 | Un nono passo facoltativo, non bloccante: partite a caso lunghe di balilla e biliardo con seme fisso (Area 4) | T3 | piccolo |

**Ordine consigliato per l'Area 7:** 7.1 subito (oggi una pubblicazione su 50 si ferma per niente). Poi 7.2 e 7.3, che rimettono le prove perse e coprono il punto più delicato. Poi 7.5 e 7.6. La 7.4 e la 7.12 vanno insieme al riordino del codice dell'Area 5.

### Proposte per l'Area 8

| # | Proposta | Risolve | Dove | Sforzo |
|---|---|---|---|---|
| 8.1 | Calcio balilla: una riga di stato sempre visibile mentre sei al tavolo: «Rossi · attacco», «Lato pieno: stai guardando», «In pausa: aspettiamo Anna», «Tocca a te far uscire la pallina», e il punteggio in cifre | U1 | tutti e due | piccolo |
| 8.2 | Mostrare gli errori dentro la 3D (un avviso in alto che resta qualche secondo), e non riaprire la 3D finché c'è un errore mostrato sotto. Un segno «Riconnessione…» nella 3D quando il collegamento cade | U2 | tutti e due | piccolo |
| 8.3 | Un tasto «?» nella 3D che mostra i comandi di quello che stai facendo (camminare, flipper, balilla, sgabello, Pong), diversi per telefono e computer. Completare la pagina dei comandi in Settings con le stesse righe | U3, U5 | tutti e due | medio |
| 8.4 | Sul computer, al primo clic che aggancia il mouse: un avviso breve «Esc libera il mouse». Al balilla, Esc libera il mouse senza far alzare; ci si alza con E | U3, U7 | computer | piccolo |
| 8.5 | Scritte giuste per il dispositivo: sul telefono il display dei flipper dice «TOCCA PER GIOCARE» e «Tocca per ricominciare»; i tasti dello sgabello senza lettere («Prendi», «Posa», «↑», «↓») | U4 | telefono | piccolo |
| 8.6 | Nome ai due pad del balilla («Vista», «Zoom») e alla zona della leva del flipper; taratura con parole al posto dei numeri, o tolta | U5 | telefono | piccolo |
| 8.7 | Un solo nome per ogni cosa, deciso una volta: Impostazioni o Settings, Lavagna o Blackboard, e «sala» per i giochi arcade e «tavolo» per i giochi da tavolo anche nei messaggi. Una sola frase per «non tocca a te» e una per «riapri l'app da Telegram» | U6, U9 | tutti e due | piccolo |
| 8.8 | Raccogliere i messaggi d'errore in un solo file, così le frasi uguali restano uguali; sostituire «Richiesta non valida.» e «Operazione non disponibile.» con il motivo; tradurre «DNS unavailable» | U9 | tutti e due | medio |
| 8.9 | Spegnere la pagina sotto quando la 3D è aperta (`inert`), così Tab resta nella 3D | U8 | computer | piccolo |
| 8.10 | Caratteri: minimo 12 px fuori dal cruscotto del Simulator; aggiornare il testo di Informazioni sullo username | U10 | tutti e due | piccolo |
| 8.11 | Le spiegazioni messe nei `title` che servono davvero: scriverle anche sullo schermo, perché sul telefono non compaiono | U5 | telefono | piccolo |

**Ordine consigliato per l'Area 8:** 8.1 e 8.2 (sono i due punti in cui chi gioca non capisce cosa succede). Poi 8.5 e 8.4, piccoli e molto visibili. Poi 8.3, che chiude tutti i comandi nascosti. Il resto quando capita.

### Proposte per l'Area 9

| # | Proposta | Risolve | Dove | Sforzo |
|---|---|---|---|---|
| 9.1 | Lavagna nella 3D: mettere la chiave nuova `lavagna-spazio-libero` nei cinque punti di `lobby3d.js` e nel colore di `games-catalog.js`. Va portata anche su `main` | V1 | tutti e due | piccolo |
| 9.2 | Chiave dei giochi scritta nella scheda (`data-game` in `index.html`) invece che ricavata dal titolo; al primo avvio spostare stella e ordine salvati dalla chiave vecchia alla nuova | V1 | tutti e due | piccolo |
| 9.3 | Prova nuova, senza grafica: legge `index.html` e `lobby3d.js` e controlla che ogni chiave usata dalla 3D abbia la sua scheda, e che nessuna scheda finisca tra i cabinati sconosciuti | V9 | prove | piccolo |
| 9.4 | Bacheca della 3D: «Entra» chiude la 3D prima di aprire la partita, come fa un cabinato. Prima confermare a mano che oggi la partita resta sotto | V2 | tutti e due | piccolo |
| 9.5 | Ricerca dei Giochi: descrizione vuota quando manca; un caso di prova con una scheda senza descrizione | V4 | tutti e due | piccolo |
| 9.6 | Flipper: il server conferma inizio e punteggio, e il telefono li rimanda finché la conferma non arriva (oppure li rimanda dopo ogni riapertura per collegamento muto). Tempo massimo di 10 secondi per un collegamento che non finisce di aprirsi. Prove in `lobby-link.test.mjs` | V5 | telefono | piccolo |
| 9.7 | Calcio balilla: «Stai già giocando da un altro dispositivo» sul secondo dispositivo; una prova nel server vero con la stessa persona da due collegamenti vivi | V6 | tutti e due | piccolo |
| 9.8 | Telefono solo se il tocco è il puntatore principale, e disposizione a tocco al primo tocco vero; un solo punto che lo decide, usato da 3D, flipper, balilla e pagina dei comandi | V3 | computer | piccolo |
| 9.9 | Finire la 8.10: 12 px minimi anche in Cinema, Giulio Simulator, Ruggine 89, Golf, Moto Trial e nella barra in alto della 3D. Guardare su un telefono stretto i tre riquadri a misura fissa di `app.css` | V7 | telefono | piccolo |
| 9.10 | Finire la 8.8 e la 8.7: `simulator/server.js`, `blackboard-server.js`, `board.js` e `cinema-lobby.js` prendono le frasi da `messages.js`; via «Mini App» da `app.js:745` | V8 | tutti e due | piccolo |
| 9.11 | Prove mancanti del balilla nel server vero: posto liberato dopo 30 secondi, un gol contato, fine partita. Posto tenuto 30 secondi con l'app nascosta. Giro dei 25 secondi spostato in `lobby-link.js` e provato con l'orologio finto | V10 | prove | medio |
| 9.12 | Aggiungere ai controlli a mano prima del rilascio: la Lavagna dell'atrio si vede e si apre; «Entra» dalla bacheca; un giro con un portatile a schermo tattile. Aggiungere i quattro file nuovi a `format:check` | V1, V2, V3 | prove | piccolo |

**Ordine consigliato per l'Area 9:** 9.1 subito, perché è in produzione (staging e poi `main` con versione +1), insieme alla 9.3 che impedisce che torni. Poi 9.4 e 9.5, che sono righe singole. Poi 9.2, 9.6 e 9.7. Il resto quando capita.

### Proposte per l'Area 10

| # | Proposta | Risolve | Gioco | Sforzo |
|---|---|---|---|---|
| 10.1 | Aggiungere `abandon` ai percorsi di F1 e del Biliardo in `api.js`. Una riga in `f1-runtime` e in `biliardo-runtime` che abbandona attraverso il server vero | N1 | Gara, Biliardo | piccolo |
| 10.2 | Limiti in `makeTrack` prima di ogni calcolo: punti dentro la griglia, distanza tra punti vicini tra 0,1 e 2 caselle, estremi della linea sui due segmenti dichiarati, tetto alle caselle della pista. Prove dei quattro rifiuti | N3, N8 | Gara | piccolo |
| 10.3 | Controllare la pista prima di entrare nel blocco della Lobby (in `api.js`, o con la Lobby che chiama la gara senza tenere il blocco). Freno più stretto per le creazioni rifiutate e commento corretto | N3 | Gara | medio |
| 10.4 | Stato a pezzi: il telefono dice quante mosse ha, il server manda solo le nuove e non manda i percorsi. Sul server salvare le mosse a blocchi invece di riscrivere tutto a ogni scelta | N2 | Gara | medio |
| 10.5 | Avversari: velocità obiettivo minima, così ripartono sempre. Un secondo senza colpi dopo lo stordimento | N4 | Ruggine | piccolo |
| 10.6 | Prova di Ruggine senza grafica: tre auto guidate dal gioco finiscono la corsa. Serve un generatore con seme al posto di `Math.random` in `cars.js`, per avere sempre la stessa corsa | N4, N13 | Ruggine | piccolo |
| 10.7 | Aprire Ruggine dal cabinato come gli altri giochi (`app.open`, quindi margini, tasto Indietro e 3D ferma) e togliere `openRuggine` | N5 | Ruggine | piccolo |
| 10.8 | Gara: partenza «Media» sui telefoni; ciclo di disegno fermo quando la schermata è nascosta; 30 fotogrammi al secondo quando niente si muove. Ruggine: una scelta di qualità, o bagliori spenti sui telefoni | N6 | tutti e due | piccolo |
| 10.9 | Fermare le richieste di stato anche con la mini app ridotta a icona, in `f1-link.js` e `biliardo-link.js` | N7 | Gara, Biliardo | piccolo |
| 10.10 | Tetto alle caselle della pista detto mentre si disegna («Pista troppo grande»). Mappa del pilota automatico in una tabella di numeri | N8 | Gara | piccolo il tetto, medio la mappa |
| 10.11 | «Centra» sulla propria auto. Liberare la sala in memoria se la pista non si carica, e dire perché una gara online non si crea | N9, N14 | Gara | piccolo |
| 10.12 | Rispettare l'impostazione generale «Suoni». Ruggine usa `touch-device.js`; la Gara scrive «col dito» o «col mouse» secondo il dispositivo e nomina la rotellina | N10, N11 | tutti e due | piccolo |
| 10.13 | Messaggio chiaro se la grafica 3D non parte. `frame-errors.js` in Ruggine. `window.ruggine` solo con `?dev`. Togliere il codice di Telegram che non gira più | N12, N14 | tutti e due | piccolo |
| 10.14 | Aggiungere i due giochi ai controlli a mano e a `format:check`; un documento per ciascuno in `docs/` con regole, comandi e limiti; le prove della tabella 10.6; un numero di versione delle regole nello stato, così un telefono rimasto indietro dice «chiudi e riapri» | N13 | tutti e due | piccolo ognuno |

**Ordine consigliato per l'Area 10:** 10.1 subito (un tasto che non funziona, in produzione, una riga). Poi 10.2 e 10.5, piccole e ognuna chiude un difetto provato. Poi 10.4, che è la più utile per chi gioca con la rete del telefono, e 10.7. Poi 10.3. Il resto quando capita.

### Proposte per l'Area 11

| # | Proposta | Risolve | Gioco | Sforzo |
|---|---|---|---|---|
| 11.1 | Fermare lo zoom dell'editor a circa 700 caselle di vista, oppure mostrare le caselle della pista mentre si disegna e avvisare già alla fine del bordo esterno. Togliere dalla prima istruzione l'invito ad allontanare la vista, o dirgli il limite | W1 | Gara | piccolo |
| 11.2 | Chiamare `checkBorderShape` nel gioco alla fine di ogni bordo, con il punto segnato come gli altri errori. Minimo tra due punti a 0,02, oppure `closeBorder` toglie i punti quasi sovrapposti. Frase nuova al posto di «chiudi e riapri il gioco» | W2, W3 | Gara | piccolo |
| 11.3 | Prova nuova: tratti finti (ovale, isola a punta, chicane) passati da `closeBorder`, arrotondati come fa il gioco e dati a `makeTrack`: devono passare tutti | W8, W2 | Gara | piccolo |
| 11.4 | Prova di `merge` in `tests/game-links-network.test.mjs`: risposte con `movesFrom` in ordine e fuori ordine, e la strada di riserva che riscarica tutto | W8 | Gara | piccolo |
| 11.5 | Controllo delle strettoie: saltare i vicini per distanza lungo il bordo e non per numero di punti, così un bordo fitto costa come uno normale | W7 | Gara | piccolo |
| 11.6 | Correggere commento e documento del tetto delle caselle («per il tempo», non «per la memoria»); decidere il tetto insieme alla 11.1 | W5 | Gara | piccolo |
| 11.7 | Tutorial e le tre frasi rimaste scritti per dispositivo, come le altre quattro | W6 | Gara | piccolo |
| 11.8 | Salvare le mosse a blocchi sul server (il resto della 10.4). Serve solo se le gare lunghe a 8 diventano normali | W4 | Gara | medio |
| 11.9 | Prova di Ruggine a 60 passi al secondo come il gioco. `public/gara` e `public/ruggine` in `format:check`. Per la scena ferma: un limite vero a 30 fotogrammi, o correggere il commento | W9 | tutti e due | piccolo |
| 11.10 | Casi al limite tra gioco e server: il gioco controlla la pista già arrotondata a due decimali prima di mandarla, così vede lo stesso esito del server | già presente | Gara | piccolo |

**Ordine consigliato per l'Area 11:** 11.1 e 11.2 insieme, perché toccano lo stesso punto del gioco e sono le due cose che un giocatore può incontrare. Con loro la 11.3, che le tiene a posto. Poi 11.4. Il resto quando capita; la 11.8 si può non fare.

### Proposte per l'Area 12

| # | Proposta | Risolve | Dove | Sforzo |
|---|---|---|---|---|
| 12.1 | Prezzo del cibo letto solo dai nomi veri dell'elenco (`Object.hasOwn` o `Map`); ogni costo deve essere un numero intero; i 50 BTN solo a chi non ha ancora un portafoglio, un saldo rovinato diventa 0 e si scrive nei log. Prova con `constructor` e gli altri tre nomi | M2 | `club-wallet.js` | piccolo |
| 12.2 | `win: true` solo per i giochi che hanno una vittoria; niente biglietto per ruota e montagne russe né per i giochi premiati dal server; `wallet-record` fuori dai messaggi del collegamento; tetto al punteggio per gioco e tempo minimo tra biglietto e vittoria | M1 | `club-wallet.js`, `worker.js` | piccolo |
| 12.3 | Pagamenti del Lunapark e della pagina Giochi con una richiesta normale (`/api/pay`) che aspetta la risposta del server prima di dire «pagato» al parco; oppure togliere `a.inClub` dalla condizione dei messaggi del portafoglio. Prova nel server vero: presenza fuori dalla 3D, pagamento, saldo che scende, premio che arriva | M3 | `worker.js`, `api.js`, `public/app.js` | piccolo |
| 12.4 | Il gettone lo scala il server quando la partita comincia: `pinball-start`, sedersi al balilla, collegarsi a Pong e alla Zona, `join` di F1, biliardo e Golf. Senza gettone il server risponde «INSERT COIN». Flipper: premio solo se il record sale di una quota minima | M4, parte di M6 | server e i collegamenti dei giochi | medio |
| 12.5 | Presenza: limite a 2.048 caratteri; un messaggio troppo lungo aggiorna comunque «ti ho sentito». Autoscontri: nella posa solo le libere che si muovono, lasciate quando sono ferme da 2 secondi | M5 | `worker.js`, `autoscontri.js` | piccolo |
| 12.6 | Zona: punteggio per squadra che non si sposta con le persone; premio solo a chi è stato in squadra più di metà partita e ha fatto qualcosa; niente cambio squadra nell'ultimo minuto. Corridoio: tornando dal gioco non si rientra senza uscire dalla porta | M6 | `zona-server.js`, `lobby3d.js` | medio |
| 12.7 | Moto Trial: tempo minimo per circuito e pose precedenti lungo il percorso prima di accettare il traguardo; premio con almeno due piloti che hanno finito metà dei circuiti | M7 | `moto-trial-server.js` | piccolo |
| 12.8 | Porta segreta con uno stato solo sul server (come la radio del bancone): la cambia l'admin o chi ha l'ultima posa dentro la stanza; `sd` esce dalla posa | M8 | `worker.js`, `lobby-hub.js`, `security-room.js` | piccolo |
| 12.9 | `lb` tra i campi della posa (una riga). Decidere se il pulsante serve: se sì, la soglia che tiene aperta la porta comincia dietro i vetri | M12 | `worker.js`, `lobby3d.js` | piccolo |
| 12.10 | Elenco degli amici passato al parco appena arriva, non ogni mezzo secondo | M9 | `public/app.js` | piccolo |
| 12.11 | Ora del server nel messaggio delle presenze e differenza calcolata da ogni telefono, usata per `dep`, `claim`, tiro, pugno e chioschi. Sul server: ore accettate solo vicino ad adesso, `lib` dentro la pista, `seat` e `cab` nei numeri veri. Nel parco: letture protette e un errore di una giostra non ferma il disegno | M10 | `worker.js`, `public/lunapark/` | medio |
| 12.12 | Premi tra persone del Lunapark (coda, autoscontri) chiesti al server, che li dà al primo per quel giro e solo con due pose sulla giostra. Chi trova il suo posto già preso da un altro scende (vince l'id più basso) | M11 | `worker.js`, `calcinculo.js`, `autoscontri.js` | medio |
| 12.13 | Movimenti: un messaggio con solo `id` e posa di chi è cambiato; nome, foto e colori nel pacchetto completo; niente movimenti a chi è dentro un gioco. `telegramAccessTag` tenuto in memoria; lista della Lobby classica non ridisegnata con la 3D aperta | M13 | `lobby-hub.js`, `auth.js`, `public/app.js`, `lobby3d.js`, `lunapark/main.js` | medio |
| 12.14 | Piccole: premio dato anche quando il risultato si recupera dalla classifica; togliere `payGame` del server o usarla (12.4); `?prova` e `window.lunapark` solo con `?dev`; un giro di slot ogni 3 secondi per persona; avviso subito al vincitore quando arriva un premio del server | M14 | vari | piccolo ognuno |
| 12.15 | Prove nuove in `tests/club-wallet.test.mjs` per M1 e M2, e nel server vero (`test:multiplayer-runtime`) per M3, per `lb`, `zc`, `sd` che passano nella posa e per una presenza da 600 caratteri | tutti | prove | piccolo |
| 12.16 | Aggiungere ai controlli a mano: pagare una giostra e un chiosco e guardare il saldo dopo un minuto; vincere un premio nel parco e trovarlo nel vassoio; in due agli autoscontri spingendo le libere; la porta del Lunapark e quella segreta viste dall'amico | M3, M5, M8, M12 | `docs/controlli-prima-del-rilascio.md` | piccolo |

**Deciso dal proprietario (30 novembre):** le vincite delle slot restano nel vassoio della slot; la porta del Lunapark da fuori si apre solo col pulsante; i gettoni in giro vanno bene così (slot portate al 95%, premi senza tetto).

**Ordine consigliato per l'Area 12:** 12.1 e 12.2 subito, perché sono in produzione e regalano soldi con un messaggio solo (poche righe ognuna, con la 12.15 che le tiene a posto). Poi 12.3: oggi il Lunapark nell'app vera non incassa e non paga, e chi vince non riceve niente. Poi 12.5, che fa sparire le persone agli autoscontri. Poi 12.4 e 12.6, che chiudono il resto dei premi senza gettone. 12.8, 12.9 e 12.10 sono piccole e si possono fare insieme. 12.11, 12.12 e 12.13 quando si rimette mano al parco.

### Proposte per l'Area 13

| # | Proposta | Risolve | Dove | Sforzo |
|---|---|---|---|---|
| 13.1 | Quando un collegamento passa da «senza posa» a «con posa» (apre la 3D, torna dalla Zona) gli si manda l'elenco intero `users`. In alternativa: «è nella 3D» entra in «chi c'è», così l'elenco parte a tutti a ogni entrata | R1 | `worker.js` o `lobby-hub.js` | piccolo |
| 13.2 | Nell'app un messaggio con un `type` che non conosce si ignora: nel ramo dell'elenco completo entrano solo i pacchetti con `games`. `balilla-coin` mostra INSERT COIN nella 3D | R2 | `public/app.js`, `lobby3d.js` | piccolo |
| 13.3 | Tempo minimo per gioco al posto dei 10 secondi uguali per tutti (pugno 2 s, pesca e anelli 3 s, tiro 5 s, gli altri 10 s). Oppure il server risponde «troppo presto, riprova tra N» e l'app riprova una volta | R3 | `club-wallet.js`, `public/app.js` | piccolo |
| 13.4 | L'arbitro ricorda il giro: per ogni collegamento l'ultima giostra con `dep` e l'ora in cui l'ha vista, e conta chi era su quel giro negli ultimi 30 secondi. Oppure il parco tiene la posa sulla macchinina per 2 secondi dopo la fine del giro | R4 | `worker.js`, `lobby-hub.js` | piccolo |
| 13.5 | Un'attesa per biglietto: usare un biglietto fa ripartire l'orologio di quel gioco, così 5 vittorie chiedono 5 attese. Tempo minimo verosimile per gioco (una gara di Ruggine 89 dura più di un minuto). Non è un tetto ai premi | R5 | `club-wallet.js` | piccolo |
| 13.6 | Pong: una partita nuova dopo una finita chiede il gettone da qualunque tasto arrivi (`start`, `reset`, cambio di modalità): il controllo guarda se `paid` è quello della partita in corso, non la fase | R6 | `pong-server.js` | piccolo |
| 13.7 | Moto Trial: piani passati e ora d'inizio del circuito salvati con il progresso della persona, non nel collegamento. Traguardo rifiutato: il server lo dice e il telefono scrive «rifai il circuito». Per i messaggi finti: tempo minimo in proporzione alla lunghezza del circuito e posa vicina al terreno del piano dichiarato | R7 | `moto-trial-server.js`, `public/moto-trial/game.js` | piccolo, medio l'ultima parte |
| 13.8 | Telefono: avviso INSERT COIN quando il saldo arriva con `coin` (flipper) e quando Pong manda `coin`. Pong senza gettoni: il server accetta il collegamento, manda il motivo e lo chiude con un codice suo, così il telefono smette di riprovare | R9 | `lobby3d.js`, `public/arcade-link.js`, `pong-server.js` | piccolo |
| 13.9 | Zona: «ha già scelto» ricordato per persona per la partita in corso, non per collegamento | R10 | `zona-server.js` | piccolo |
| 13.10 | Movimenti: in `moves` solo i campi che cambiano (posizione, direzione, azioni); colori, `slot`, `mode` e `pair` restano nell'elenco `users` | R11 | `lobby-hub.js`, `public/app.js` | medio |
| 13.11 | Prove nuove, in ordine: posa ripresa dopo una pausa (R1); balilla con 0 gettoni e «di nuovo»; messaggio di tipo sconosciuto nell'app; Pong con gettone, rivincita e `reset`; `pinball-start` con e senza gettone; arbitro con le pose che scendono prima della richiesta; Moto Trial con un ricollegamento a metà; giro di slot rifiutato entro 2 secondi; ore e posti fuori limite nella posa | R8 | `tests/` | medio in tutto |
| 13.12 | Piccole: stesso `ref` quando il parco riprova un pagamento; scritta «aspetta un attimo» quando la slot rifiuta il giro; l'orologio del parco non scende di colpo per un solo messaggio in ritardo | R13 | `public/app.js`, `lobby3d.js` | piccolo ognuno |
| 13.13 | Aggiungere ai controlli a mano: pugno forte vinto al primo colpo e gettoni nel vassoio; autoscontri in due con il premio guardato nel vassoio; entrare nella 3D con un amico già seduto; balilla «di nuovo» con un amico senza gettoni | R1, R2, R3, R4 | `docs/controlli-prima-del-rilascio.md` | piccolo |

**Deciso dal proprietario (30 novembre):**

- **Balilla:** come un calcio balilla vero, il gettone lo mette **una persona sola** e vale per una partita; finita la partita, per giocarne un'altra si mette un altro gettone. **Niente premi al balilla** (quindi il cambio di lato non conta più).
- **Partita creata e mai partita** (F1, biliardo, Golf): il gettone è speso, come ora.
- **Gettoniera della Zona con già 3 ingressi:** dice «hai già 3 ingressi» e il gettone resta a te.

**Non riproposto, perché già deciso:** vincite delle slot nel vassoio della slot; porta del Lunapark da fuori solo col pulsante; gettoni in giro così come sono (slot al 95%, premi senza tetto); flipper com'era; nella Zona niente «punti che restano alla squadra» né «premio solo a chi c'era per metà partita»; premi del Simulator alla Lobby rimandati. La porta segreta aperta con una posa finta (R12) si può lasciare finché la stanza è vuota.

**Ordine consigliato per l'Area 13:** prima 13.1, 13.2, 13.3 e 13.4, perché capitano giocando normalmente e sono poche righe ognuna; con loro le prove della 13.11 che le tengono a posto e i controlli della 13.13. Poi 13.6 e 13.8 (Pong e flipper), poi 13.7 per chi gioca a Moto Trial dal telefono. 13.5 e 13.9 chiudono quello che resta a chi manda messaggi a mano. 13.10 e 13.12 quando capita.

### Proposte per l'Area 15

| # | Proposta | Risolve | File | Rischio | Prove |
|---|---|---|---|---|---|
| 15.1 | Precaricamento in due elenchi: quello di `app.js` sempre, quello della 3D aggiunto solo se la 3D è voluta (stessa regola di `want3D`) | V1 | `scripts/precarica.mjs`, `public/index.html`, `tests/precarica.test.mjs` | basso | `precarica`, `release:check`; nell'anteprima, con `binottoland-lobby3d` a `0`, nessuna richiesta a three.js |
| 15.2 | Prima del rilascio, cercare nell'ultimo backup di `main` le voci `game:` con gioco `labyrinth` | V2 | nessuno | nessuno | – |
| 15.3 | Prova nuova dell'incollatura dei pezzi (i quattro controlli di 15.A); `nomi-oscurati` guarda anche «kit»; in `porta-segreta.js:60` il parametro cambia nome | V3, V5 | `tests/` nuovo, `tests/nomi-oscurati.test.mjs`, `porta-segreta.js` | basso | `npm test`; impronta identica |
| 15.4 | Aggiornare «Staging e main» nel diario con il piano qui sotto; `branch-diff.mjs` usa il git di GitHub Desktop se `git` non c'è | V7 | `docs/pulizia-codice.md`, `scripts/branch-diff.mjs` | basso | lanciarlo |
| 15.5 | La riga della bacheca torna in `lobby3d.js` | V9 | `sala-biliardo.js`, `lobby3d.js` | basso | impronta identica, `npm run stamp` |
| 15.6 | `stacca-pezzo` si ferma su «kit» interno e su `return` nel blocco, e avvisa quando restituisce una `function`; prove per `stacca-pezzo` e `metti-in-comune`, che confronta per parole | V5, V6, V8 | `scripts/`, `tests/` | basso | `npm test` |
| 15.7 | Pagine di prova in git e impronta ripetibile (domanda D3) | V4 | da decidere | basso | – |
| 15.8 | Prova «ogni risorsa citata esiste» | V8 | `tests/` nuovo | basso | `npm test` |
| 15.9 | Resto dell'Area 14 (15.H) | – | – | – | dopo il rilascio |

**Ordine consigliato.** Prima del rilascio: 15.1, 15.2, 15.3, 15.4. La 15.5 solo se si vuole. Dopo: 15.6, 15.7, 15.8, 15.9. Non serve cambiare `messaggi.js` per V10.

**Piano consigliato per il rilascio unico su `main`**

1. Su staging: correzioni 15.1-15.4, commit (anche `docs/stato.md`), push con l'ok.
2. Prove su staging in due, come dice il diario. Per prime le cose che la verifica non può coprire:
   - apertura con un film acceso e con un amico già dentro;
   - telefono: joystick, pinch, tasti;
   - macchinette e slot;
   - Zona e Lunapark andata e ritorno;
   - un tavolo con l'orologio;
   - una gara di F1;
   - le pagine del Simulator.
3. Controllo 15.2 sul backup.
4. Nella cartella di `main`, pulita e a `dde9e8f`: portare l'albero intero di staging in un colpo solo. Non è un'unione: la storia resta separata.
5. `npm ci` (ci sono dipendenze nuove: ESLint), poi `npm run release`, tutti gli 8 passi, i controlli a mano.
6. Un commit solo, push con l'ok. Poi controllare che `/api/health` dica il numero nuovo e aprire l'app vera.
7. Staging prende lo stesso numero; `branch-diff` deve dire «Nessuna differenza».
8. Se va male: si annulla quell'unico commit e si rilascia di nuovo. Il formato dei dati salvati non è cambiato, quindi tornare indietro non rompe niente.

**Deciso dal proprietario (3 dicembre):**

- **D1, precaricamento per chi usa la Lobby classica:** resta **com'è** (tutti precaricano anche la Lobby 3D). La 15.1 non si fa.
- **D3, pagine di prova dell'anteprima:** **in git**, in una cartella fuori da `public/` che solo l'anteprima serve.
- **D4, come portare su `main`:** **l'albero intero di staging** in un colpo, poi il rilascio.
- **D2 e 15.2, vecchie spedizioni di Labyrinth:** il proprietario ha scelto di **rilasciare senza guardare il backup**. Se in Archivio compaiono righe «Partita N · Checkmate!» che non si aprono, si tolgono dopo con una correzione piccola.
- **Radio del bancone** (richiesta aggiunta dal proprietario insieme all'Area 15): nella Lobby 3D allontanandosi dalle casse non si sentiva. Ora è **una sola per Lobby e Lunapark**, si sente **uguale dappertutto** nelle sale e nel parco, **tranne al cinema**, con **un volume solo** (`docs/radio.md`).

**Stato (3 dicembre):** fatte 15.3, 15.4, 15.5, 15.7 e la radio (diario in `docs/pulizia-codice.md`). Non fatte per scelta la 15.1 e la 15.2. Provato in due dal proprietario su staging e portato su `main` nella 1.0.88. Restano 15.6, 15.8 e 15.9.

## Area 16: ottimizzazione totale

Fatta il 30 dicembre 2026 da Fable in sola lettura (richiesta in `docs/richiesta-fable-area-16.md`). Sotto c'è prima il
controllo dei punti nel codice, poi la risposta di Fable com'è arrivata. **Dove le due cose non vanno d'accordo vale il controllo.**

### 16.A Controllo dei punti nel codice (30 dicembre 2026, `staging` al commit `d607bc29`)

Fable ha letto `48a565a`, cioè `main` alla 1.1.37, non la punta di `staging`: per questo non trova il «Cruscotto vivo» e non sa
che la vista dall'abitacolo era già stata alleggerita. I punti 16.8-16.40 sono controllati leggendo il codice e contando i file, non
misurando su un telefono o su una scheda video.

| Punto | Esito | Da sapere prima di farlo |
|---|---|---|
| 16.1 | giusto, **fatto** | Per Binotto GT, col sì del proprietario. Per il biliardo è ancora da chiedere. |
| 16.2 | giusto, **fatto** | Giro 1. |
| 16.3 | **non fatto** | Misurato a Spa, Alto, senza scheda video: una direzione dei riflessi invece di due circa 340 ms contro 360, togliendoli del tutto circa 315; il filtro (PMREM) non pesa quasi niente. Poco guadagno e si vede. Ombre a fotogrammi alterni: no, il riquadro dell'ombra segue l'auto e a 250 km/h l'ombra resterebbe indietro di un metro, tremando. Da mettere tra i confronti della domanda 4. |
| 16.4, 16.5 | da scegliere | Domanda 4. |
| 16.6 | da rivedere quando si fa | Non ricontrollato a fondo. |
| 16.7 | giusto, **fatto** | Il tetto non può stare in `pistaDa`: la usa anche il server a ogni posizione, e con più stanze su piste diverse la rifarebbe sempre. Lo mette solo il gioco (`tieniPiste`). |
| 16.8 | giusto in parte | Su `staging` 355 file, 22,9 MB. I giochi sono il 15% della barra, ma «pronta» li aspetta. Va contro «tutto deve caricare all'inizio» (10 dicembre): serve il sì. Si cambia `scripts/giochi-avvio.mjs`, non il file che scrive. |
| 16.9 | guadagno troppo ottimista | `gt-cabinato.js` richiama `pista.js` appena nasce la Lobby: i 652 KB escono dal precarico, non dall'avvio. Ha senso solo insieme a 16.8 e 16.18. |
| 16.10 | giusto | Togliere i doppi rende poco. Con la priorità bassa la barra, che aspetta quei file, può finire più tardi: misurare. |
| 16.11 | giusto | `_headers` non distingue `?v=`: «immutable» su tutto prenderebbe anche i file senza timbro (170 dei giochi, 21 del precarico). |
| 16.12 | giusto in parte | I `.bin` a 16 bit con gzip vengono 3,44 MB **senza perdita** (nessun indice oltre 65.535). I PNG delle luci hanno l'ombra nel canale alfa: in webp serve «exact», se no si rovina il colore. |
| 16.13 | giusto in parte | Vale solo con un film acceso. Il film si ferma già da sé al primo pacchetto del cinema. La lettura dei pixel muove anche il fascio: la soglia deve comprendere la porta. |
| 16.14 | **sbagliato in parte** | Non c'è una distanza d'ascolto: il jukebox si sente uguale in tutte le sale (`docs/jukebox.md`). Fermarlo lontano spegnerebbe la musica. Resta solo il caso del volume a 0, senza bloccare chi fa partire la coda per tutti. |
| 16.15 | giusto in parte | Pannello LED e schermo delle freccette sono già a posto. Restano slot, flipper del vicino, matrici del bowling, ologramma. |
| 16.16 | giusto in parte, **rischio alto** | Il numero di luci deve restare uguale (873 → 320 programmi, `docs/prestazioni.md`): si abbassa il massimo unico, non lo si fa cambiare da sala a sala. |
| 16.17 | giusto in parte | L'update della sala poker regola anche radio, luce, porta e barman: non si salta intero. Saltando la posa le persone farebbero un salto. |
| 16.18 | giusto | Il sospetto è fondato: il messaggio dal vivo non dice la pista, quindi chi guarda vede sempre l'Autodromo. Le auto si condividono tra gli schermi, non si tolgono. |
| 16.19 | giusto in parte | Moto e F1 stanno già fermi in pausa. Sullo schermo a 144 Hz si passa a 72: si può notare. Il tetto salta solo il disegno; attenzione alle animazioni contate a fotogrammi (kart, Ruggine, biliardo). |
| 16.20 | giusto in parte | Il riquadro delle ombre segue il giocatore: `autoUpdate=false` le farebbe restare indietro. Chi entra deve ricevere subito tutto lo stato. |
| 16.21 | giusto in parte | I pezzi larghi non restano «vicini» sempre: passano a «lontano» oltre 45 m dal centro anche se ci si è accanto. Correggere può aumentare i triangoli. Serve Blender. |
| 16.22 | giusto | Il numero di alberi è una scelta del proprietario. L'orologio vuole anche il server, che oggi non inoltra `t`. |
| 16.23 | giusto in parte | Non buttare le forme condivise di `cars.js`. |
| 16.24 | giusto | Cambiare arbitro vuole anche il passaggio dello stato dei bot. |
| 16.25 | giusto | Rimisurato in Node: mediana 36 ms, massimo 221 (dipende dai tiri). |
| 16.26 | giusto | `liberaTiratore` rimette a posto braccio e testa, non libera memoria. |
| 16.27 | giusto in parte | I telefoni partono già da «media» (1024 e 1,5). |
| 16.28 | giusto, **più grave**, **fatto** su `staging` | Non solo la GT: **tutti i veicoli su tutte le piste** finiscono nelle chiavi vecchie, dal cabinato e da soli, anche sull'app vera. Il telefono manda solo i tempi che battono il migliore salvato lì: dopo la correzione chi ne ha già uno buono non lo rimanda da sé. `tests/binotto-gt-record.test.mjs` non se ne accorgeva perché saltava `recordRoute`: ora ci passa. |
| 16.29 | giusto in parte | La Nordschleife arriva a 5.433 m e il Nürburgring intero a 6.079, non 9000: lo schermo si ferma solo a tratti. La classifica vecchia sbaglia solo l'ordine di chi non è arrivato, a pari giri. |
| 16.30 | giusto in parte | A partita ferma la risposta è già cortissima. La richiesta tiene anche la presenza (assente dopo 20 s). Risiko cambia `vuota` senza alzare la revisione. |
| 16.31 | giusto | Chi si ricollega deve ricevere tutto il pacchetto. |
| 16.32 | giusto | Il GT usa già una mappa di cabinati: è il modello per il flipper. |
| 16.33 | giusto in parte, **un rimedio sbagliato** | `setWebSocketAutoResponse` dà la stessa risposta a tutti: non può dare il saldo. Quel battito serve anche alla presenza. |
| 16.34 | rimedio pericoloso | La gara va avanti senza alzare la revisione: la «risposta corta» la fermerebbe a schermo. `seen` decide chi è assente. |
| 16.35 | giusto in parte | La radio muta nel Lunapark è confermata. Camino e bar restano accesi solo per chi è entrato nella sala poker. Un AudioContext solo non può servire anche i riquadri dei giochi. |
| 16.36 | giusto in parte, **fatto** | I file di prova sono 129. `lobby-presence` usa già l'orologio finto: niente margini stretti. |
| 16.37 | **già fatto** su `staging` | Resta da portare su `main`. |
| 16.38 | giusto, **fatto** | I file dei giochi pesano già 22,93 MB: il tetto di 22,5 va corretto, se no la prova nasce rossa. |
| 16.39 | giusto, **fatto** | Attesa e ripiego si sommano: controllare il limite di tempo di Cloudflare. |
| 16.40 | giusto in parte | `alarm` è diverso in tutti e quattro i giochi. `pilota.js` serve a una prova: non è morto. |

### 16.B Giri

- **Giro 1, Binotto GT (30 dicembre 2026, su `staging`):** fatti 16.2 e 16.7 (`docs/binotto-gt.md`, «Menu e pausa a riposo»). 16.3
  misurato e lasciato fuori. Col sì del proprietario anche 16.1 (solo Binotto GT) e, anticipato dal giro 5, 16.28.
- **Giro 2, prove e bilancia (30 dicembre 2026, su `staging`):**
  - 16.36: `npm test` con quattro processori da 260 a 95 secondi. Un file per processo, i lunghi per primi.
  - 16.38: `tests/bilancia.test.mjs` pesa giochi all'avvio (22,94 MB, tetto 23,3), moduli precaricati, Zona e Lunapark e ogni
    modello. Da `lobby3d.js` è uscito `caricamento.js` (61 KB, tetto 63); `index.html` si pesa senza l'elenco dei moduli (49 KB).
    `app.css` resta a 1 KB dal suo tetto.
  - 16.39: il cancello aspetta 8 minuti, poi fa tutte le prove senza browser e chiede ancora a GitHub. Cloudflare dà 20 minuti in
    tutto (controllato sulla sua documentazione); qui se ne usano al massimo 16. Lanciato qui per intero con 2 processori: 6 minuti e 38 secondi. Sulla macchina vera di Cloudflare non è provato.
  - **Trovato e poi corretto col sì del proprietario:** `tests/airhockey.test.mjs` ogni tanto cadeva (circa 1 partita su mille, 3 su
    3337) per un difetto del gioco: `docs/air-hockey.md`, «Disco incastrato».
- **Giro 3, avvio (30 dicembre 2026, su `staging`):** 16.12 fatto per intero, 16.9 fatto (il peso esce dal codice d'avvio, non
  dall'avvio), 16.10 solo i doppi: la priorità bassa non serve finché la barra aspetta i giochi. Numeri in `docs/prestazioni.md`,
  «Avvio, giro 3». 16.8 fatto dopo, col sì del proprietario (30 dicembre 2026).
- **Giro 4, Lobby (30 dicembre 2026, su `staging`):** fatti 16.13, 16.14 (solo volume a zero), 16.15 e 16.18 (auto comuni), più la
  nitidezza della Lobby. Non fatti: 16.17 (guadagno trascurabile, rischio di scatti) e 16.16 (al massimo 3 luci su 15, cambia
  l'aspetto). Numeri: `docs/prestazioni.md`, «Lobby, giro 4 dell'Area 16». Chi guarda un cabinato GT vede ora la pianta
  della pista giusta coi puntini (`docs/binotto-gt.md`).

### 16.C La risposta di Fable

**Commit letto: `48a565a` (versione 1.1.37, 30 dicembre 2026).** In questa copia cloud non esiste un ramo locale `staging`: ho letto il ramo di sessione creato da quel commit, che era la punta di staging all'apertura. Nessun file modificato, nessun commit, nessun push.

**Due avvisi prima di tutto:**
- In `docs/binotto-gt.md` la sezione **«Cruscotto vivo» non esiste** (cercata in tutti i documenti e nel codice): ho letto «Movimento regolare», «Asfalto» e, come cosa più vicina, «Vista dall'abitacolo».
- Il container non raggiunge il sito pubblicato, quindi **nessuna misura è stata fatta dal vivo nel browser o sul telefono**: i numeri misurati vengono da Node su questa macchina (servono per confrontare, non come valori veri) o dai documenti; dove non ho misurato scrivo «da misurare» e come.


#### 1. I 10 punti più importanti, in ordine di guadagno

1. **GT: nitidezza che si abbassa da sola + menu di pausa fermo** (16.1, 16.2) — è il caso del tuo portatile che scatta dall'abitacolo; il menu di pausa oggi costa 168-367 ms a fotogramma.
2. **GT: riflessi e ombre rinfrescati troppo spesso, sfocatura e specchietto a grandezza piena** (16.3, 16.4) — il grosso del costo per fotogramma su scheda video integrata.
3. **Avvio: la barra aspetta 353 file / 21,9 MB** (16.8-16.10) — dentro ci sono 5 MB di piste GT che il gioco ricarica comunque pista per pista, più una regressione che precarica 8 piste per disegnare una linea.
4. **Tetto ai fotogrammi mancante in 10 giochi** (16.19) — su schermi a 120/144 Hz e sul telefono è calore e batteria buttati; GT ce l'ha già, basta riusarlo.
5. **Guasto dei record GT + cabinato cieco sulla Nordschleife** (16.28, 16.29) — i record con la fisica nuova finiscono nelle chiavi vecchie, contro la tua decisione del 26-27 dicembre. Verificato da me nel codice.
6. **Memoria: uscite che non puliscono** (16.35) — ~20 ascoltatori persi a ogni giro Zona/Lunapark→Lobby, timer per sempre, 5-6 AudioContext, e la radio che resta muta nel Lunapark (guasto).
7. **Stanze a turni: basta chiedere ogni 0,9 s** (16.30) — ~4.000 richieste l'ora a telefono quasi sempre a vuoto, più riscritture inutili sul server.
8. **Zona Operativa: ombre 4096 rifatte ogni fotogramma e server che non tace mai** (16.20).
9. **Lobby: film contato come «movimento» ovunque, lettura pixel 10 volte al secondo, jukebox che scarica video in tutta la Lobby** (16.13, 16.14).
10. **Prove: in parallelo (239→106 s misurati), poker che cade 1 volta su 22, bilancia del peso d'avvio** (16.36-16.38).


#### 2. Tutti i punti (16.1 – 16.40)

##### Binotto GT

**16.1 Nitidezza che si abbassa da sola [V]**
- Dove: `public/binotto-gt/luci.js` (NITIDO), meccanismo pronto in `public/lobby3d/grafica.js` (adattaRisoluzione).
- Oggi: NITIDO = {basso 1,5; medio 1,5; alto 2} è solo un tetto al devicePixelRatio: se il computer fatica, il gioco scatta e basta.
- Fare: misurare il tempo dei fotogrammi e alzare/abbassare la risoluzione dentro il livello scelto, come già fa la Lobby.
- Guadagno: niente scatti dall'abitacolo sul portatile (da misurare lì). Rischio basso, fatica piccola.
- Si vede: sì, immagine un po' meno nitida solo nei momenti in cui il computer fatica → domanda 1.
- Prova: `anteprima/_prova-gt-guida.html` con CPU rallentata 4-6× in DevTools.

**16.2 Menu e pausa disegnati pieni ogni fotogramma [V]**
- Dove: `public/binotto-gt/gioco.js` (ciclo, righe 840-1052).
- Oggi: nel menu e in pausa la scena gira intera con riflessi, ombre e sfocatura: è il motivo delle misure 168/328/367 ms di `docs/stato.md`.
- Fare: nel menu 30 disegni al secondo (o solo al cambio), riflessi e ombre congelati.
- Guadagno: metà o più del lavoro nei menu; il portatile non scalda da fermo. Rischio basso, fatica piccola. Non si vede.
- Prova: contatore dei disegni col menu aperto.

**16.3 Riflessi e ombre ad Alto rinfrescati troppo spesso [V]**
- Dove: `public/binotto-gt/luci.js`: `facce()` 1-2 facce del cubo a fotogramma, PMREM `fromCubemap` rifatto ogni ~3 fotogrammi (righe 216-219); ombre PCFSoft 2048 rifatte ogni fotogramma (1024 a Medio).
- Fare: PMREM ogni 6+ fotogrammi o al cambio di direzione; ombre a fotogrammi alterni, o 1024 anche ad Alto quando fatica.
- Guadagno: parecchio lavoro GPU ad Alto; da misurare. Rischio medio (grafica approvata). Fatica piccola.
- Si vede: riflessi un filo più lenti a reagire; da confrontare fianco a fianco.
- Prova: `_prova-gt-guida` con confronto immagini e fotogrammi al secondo.

**16.4 Sfocatura e specchietto a grandezza piena [V]**
- Dove: `public/binotto-gt/velocita.js:14,185` (bersaglio MSAA 4× HalfFloat grande come lo schermo) e `viste.js` (specchietto 924×280 MSAA 4×, un fotogramma sì e uno no, acceso in TUTTE le viste su computer, `gioco.js:206`).
- Fare: sfocatura con samples 2 o bersaglio a scala ridotta; specchietto più piccolo o solo nelle viste dove serve davvero.
- Guadagno: pesante su schede integrate; da misurare. Rischio medio. Fatica piccola.
- Si vede: forse (sfocatura meno fine, specchietto diverso) → domanda 4.
- Prova: confronto immagini + ms per fotogramma.

**16.5 Asfalto: 6 letture di immagine per punto [V]**
- Dove: `public/binotto-gt/asfalto.js` (strisciate riga 168, segno riga 172; vie di fuga 4 letture).
- Oggi: ogni punto dello schermo con asfalto fa 6 letture, anche dove non c'è gomma né frenata. `stato.md` dice già «se scatta: alleggerire».
- Fare: strisciate e segno calcolati solo dove i dati di linea dicono che ci sono; eventuale variante per Medio con meno letture.
- Guadagno: meno lavoro per pixel; da misurare. Rischio medio (grafica approvata). Fatica media.
- Si vede: la versione «solo dove serve» no; la variante Medio forse → domanda 4.
- Prova: `anteprima/_prova-gt-asfalto.html`, confronto immagini + fps.

**16.6 Corsa in 8: fino a ~1,2 milioni di triangoli di sole auto [V]**
- Dove: `public/binotto-gt/modelli.js` (METRI alto = 30; GT ~150k triangoli da vicino, 23k da lontano; castShadow su tutte).
- Fare: per le auto degli ALTRI distanza di scambio più corta e ombra solo alle 2-3 più vicine.
- Guadagno: griglia di partenza molto più leggera. Rischio basso-medio. Fatica piccola.
- Si vede: poco (auto altrui un filo meno dettagliate a metà distanza).
- Prova: corsa in 8 in `_prova-gt-corsa`, `renderer.info.render.triangles`.

**16.7 Memoria GT: piste senza tetto e filtro mai liberato [V, misurato in Node]**
- Dove: `public/binotto-gt/circuiti.js:593` (`fatte = new Map()` tiene ogni pista calcolata: tutte insieme ~98 MB, Nürburgring intero 12,4 MB); `luci.js:268` (`filtrato = null` senza dispose, ~1,5 MB a cambio pista).
- Fare: tenere al massimo 2-3 piste (via la più vecchia); `filtrato.dispose()`.
- Guadagno: memoria che non cresce girando le piste; conta sul telefono. Rischio basso, fatica piccola. Non si vede.
- Prova: cambiare 10 piste di fila guardando la memoria in DevTools.

##### Avvio e scaricamento

**16.8 La barra aspetta 353 file / 21,9 MB [V]**
- Dove: `public/club-3d.js:14-28,143-146`, `public/giochi-avvio.js`.
- Oggi: GIOCHI_FILE è passato da 237 file/13,9 MB (1.1.36) a 353/21,9 (44% è binotto-gt). Dentro ci sono 40 file/5,05 MB di oggetti e disegni di singole piste GT che il gioco ricarica comunque pista per pista (`oggetti.js:59`), più panorami Simulator (3,5 MB) e piste kart (1,7 MB) caricabili dopo.
- Fare: tirare fuori dall'attesa le risorse per-pista: si scaricano in sottofondo.
- Guadagno: barra ~10 MB più corta. Rischio basso. Fatica piccola.
- Si vede: barra più veloce; alla prima corsa su una pista qualche secondo in più se non è ancora arrivata. **Rivede la decisione «precarico uguale per tutti»** → domanda 2.
- Prova: DevTools con rete Fast 3G, tempo della barra prima e dopo.

**16.9 Regressione: 8 piste precaricate per una linea [V]**
- Dove: `public/lobby3d/cabinati-gt.js:14` → `pista.js` → `cordoli.js` importa 8 piste (652 KB di js, 166 KB compressi) solo per `costruisciPista(undefined, {soloLinea:true})` (riga 159).
- Fare: un file piccolo con la sola linea della pista base, o import dinamico.
- Guadagno: 652 KB fuori dal precarico. Rischio basso, fatica piccola. Non si vede.
- Prova: `npm run precarica` + impronta Lobby invariata.

**16.10 Scaricamento disordinato [V]**
- Dove: `public/index.html` (257 modulepreload, 4,24 MB), `giochi-avvio.js`.
- Oggi: 50 file doppi tra precarico e GIOCHI_FILE; il grosso dei giochi si scarica senza `priority: low` (Zona/Lunapark ce l'hanno).
- Fare: priority low su tutto ciò che non serve alla barra; togliere i doppi.
- Guadagno: la Lobby arriva prima a parità di rete. Rischio basso, fatica piccola. Non si vede.
- Prova: scheda Network, ordine e doppioni.

**16.11 Nessuna regola di cache [V]**
- Dove: `_headers` assente in `public/`.
- Oggi: default Cloudflare = max-age=0 must-revalidate: a ogni avvio ogni file si ricontrolla (centinaia di richieste di verifica); 170 file su 353 sono senza timbro `?v=`.
- Fare: completare i timbri su tutte le risorse, poi cache lunga «immutable» per i file timbrati e corta per index.html.
- Guadagno: avvii successivi quasi senza rete. **Rischio medio-alto** (un file aggiornato senza timbro non si vedrebbe più: prima i timbri, poi la cache). Fatica media. Non si vede.
- Prova: secondo avvio in Network: solo index e pochi file.

**16.12 Risorse riducibili [V, conversioni provate dall'agente]**
- Dove: 6 `.bin` di luci 14,3 MB → ~3,7 (16 bit + differenze + gzip); png delle luci 9,7 → 6,0 MB in webp senza perdita; `gara/icon-512.png` 478 KB e `biliardo/icon-512.png` 238 KB (solo apple-touch-icon, ma dentro GIOCHI_FILE); `simulator/splash.webp` identico ad `avatar.webp` (182 KB doppi); `gara/models/auto.glb` 655 KB, unico modello sopra 500 KB mai passato da `comprimi-modelli.mjs`.
- Guadagno: ~10 MB in meno a Media/Alta. Rischio basso-medio (i bin a 16 bit vanno verificati a occhio sulle luci). Fatica piccola-media.
- Si vede: no se le conversioni restano senza perdita.
- Prova: confronto immagini delle sale + `npm test`.

##### Lobby 3D

**16.13 Il film tiene sveglia tutta la Lobby [V]**
- Dove: `public/lobby3d/lobby3d.js:595-596`, `proiezione.js:152-191`.
- Oggi: `busy` include `!projection.hidden`, e dal 17 dicembre il film gira ovunque → il riposo a 30 fps «da fermi» non scatta MAI; col film leggibile `getImageData` gira 10 volte al secondo ovunque; `hide()` non ferma il film, che continua a scaricare mentre giochi ad altro.
- Fare: togliere il film dal conto del `busy`; `getImageData` solo vicino allo schermo; `playProjection(null)` in `hide()` (una riga). **Il film acceso in tutta la Lobby resta: è una tua scelta; qui si toglie solo il lavoro nascosto.**
- Guadagno: torna il riposo da fermi + niente scaricamento mentre si gioca. Rischio basso, fatica piccola. Non si vede.
- Prova: fermi in una sala senza schermo, fps e scheda Network.

**16.14 Jukebox: video scaricato in tutta la Lobby [V]**
- Dove: `public/lobby3d/jukebox.js` (`curaVideo` guarda la zona, non il volume).
- Oggi: il video YouTube 640×360 si scarica anche a volume 0 e oltre 10 m.
- Fare: qualità minima o solo audio quando lo schermo non si vede; stop oltre la distanza d'ascolto.
- Guadagno: rete e decodifica risparmiate per chi è altrove. Rischio basso, fatica piccola. Non si vede (dove il volume è già 0).
- Prova: Network dall'altra parte della Lobby col jukebox acceso.

**16.15 Schermi e scritte rifatti da fermi [V]**
- Dove: slot moderne fino a 512×940 ~7 volte/s entro 11 m anche di spalle (`slot-moderne.js:1059`); flipper del vicino 768×579 12-30/s; roulette e blackjack entro 14 m anche da un'altra sala (`macchinette.js:333-342`); bowling `scriviInfo`/`scriviTasti` ogni fotogramma e matrici di 40 palle + 80 birilli rimandate sempre (`bowling.js:989-1001`); freccette `scriviTutto` ogni fotogramma (`freccette.js` ~833); testi dell'ora del pannello LED rifatti a ogni disegno; ologramma senza limite di distanza.
- Fare: il trucco già usato per il pannello LED (ridisegno solo se in vista) + `vedi.js` per le scritte + segno «mosso in questo giro» per le matrici.
- Guadagno: molto lavoro in meno in sala giochi da fermi; da misurare (una correzione simile valse ~15% con CPU rallentata). Rischio basso, fatica media.
- Si vede: lampadine dei vicini un filo meno fluide in alcuni casi → domanda 7.
- Prova: DevTools CPU 4×, fermi in sala giochi.

**16.16 Luci: tetto calcolato su sale invisibili [V]**
- Dove: `public/lobby3d/luci.js` (`calcolaTetto` accende la luce principale di OGNI sala dall'atrio, anche bowling e poker non visibili, e quel massimo vale per tutte); 3 lumini dei quadri sempre accesi anche in Bassa; fascio del proiettore a 32 passi anche in Bassa; `bagliore.js:86-97` samples 4 anche sui passaggi successivi.
- Fare: tetto solo per le sale visibili; lumini e fascio legati a zona e qualità; samples ridotti dopo il primo passaggio.
- Guadagno: meno luci e passaggi per fotogramma. Rischio medio. Fatica media.
- Si vede: da verificare a occhio (impronta + confronto immagini).
- Prova: `anteprima/_prova-misure.html`.

**16.17 Persone e sala poker animate da ogni sala [V]**
- Dove: `persone.js:413-418` (ogni persona animata intera ogni fotogramma anche dietro i muri), `sala-poker.js:857-1023` (update completo da qualunque sala).
- Fare: animare solo in vista o in zona, come già si fa per altri pezzi.
- Guadagno: CPU in meno ovunque. Rischio basso, fatica piccola. Non si vede (è dietro i muri).
- Prova: CPU 4× nelle altre sale.

**16.18 Cabinati GT nella Lobby [V, un sospetto S]**
- Dove: `cabinati-gt.js:420-424` (ogni schermo crea la sua auto più TUTTE le altre), `gt-cabinato.js` (material.needsUpdate a ogni fotogramma live; timer INSERT COIN da 250 ms sempre acceso; pista preparata all'avvio per tutti, righe 287-312, e [S] chi guarda vedrebbe sempre l'autodromo base: `costruisciPista()` senza argomenti a riga 296).
- Fare: needsUpdate solo al cambio; timer legato alla vicinanza; un'auto per schermo; pista costruita al primo uso.
- Guadagno: Lobby più leggera per tutti; forse un guasto visivo corretto. Rischio basso-medio. Fatica media.
- Si vede: verificare il sospetto con due account (uno corre su una pista non base, l'altro guarda dal cabinato).

##### Gli altri giochi

**16.19 Tetto ai fotogrammi mancante in 10 giochi [V]**
- Dove: rally `gioco.js:793`, kart `:1107`, ruggine `main.js:934`, moto `game.js:311`, golf `:252`, zona `online.js:727`/`zona.js:349`, lunapark `main.js:868`, biliardo `main.js:986-1068`, acquedotto `acquedotto.js:709-716`, Simulator pista 2D `app.js:918-927` (gira anche se non corre nessuno); F1 ha già il riposo, manca solo il tetto a 60 in movimento.
- Oggi: disegnano a ogni giro dello schermo (144 Hz = 144 disegni) e anche in menu/pausa.
- Fare: riusare `creaRitmo` di GT (tetto a metà degli Hz) + riposo a 30 o fermo nei menu. Attenzione al biliardo: la scena ha animazioni continue (insegna, buche), quindi lì il riposo è 30/s, non zero.
- Guadagno: metà dei disegni sugli schermi veloci; batteria e calore sul telefono. Rischio basso, fatica media (tanti giochi). Non si vede a 60 Hz.
- Prova: contatore fps per gioco, fermo e in partita.

**16.20 Zona Operativa [V]**
- Dove: client `online.js:50-81` (ombre 4096/2048 rifatte ogni fotogramma), `:532-600` (innerHTML ogni fotogramma), deserto 726.326 triangoli in 440 gruppi + 65 instanced sempre disegnati, 100 buchi = 100 mesh, soldati con frustumCulled=false; server `zona-server.js:457-490` (nomi/punteggi/bot 20 volte/s anche se non cambia niente, e mai fermo finché il poligono è occupato).
- Fare: `shadow.autoUpdate=false` con rinfresco al bisogno o alterno; testo con `vedi.js`; buchi raggruppati; messaggi solo al cambio.
- Guadagno: il gioco più pesante sul telefono migliora molto. Rischio medio. Fatica media.
- Si vede: ombre identiche se il sole è fisso (da controllare) → domanda 5 per il telefono.
- Prova: fps sul telefono in partita; scheda WS.

**16.21 Lunapark: 52 pezzi senza copia lontana [V]**
- Dove: `public/lunapark/` — 73 pezzi hanno la copia lontana (1.080k→229k triangoli), 52 no (579.608 tri, i più grossi: citta_balconi 140.644, prato_ciuffi 55.992, spiaggia_ombrelloni 52.096); il cambio vicino/lontano si misura dall'ORIGINE del pezzo, quindi i pezzi larghi quanto il parco (recinti_giostre 123k, montagne_binario 83k) restano «vicini» sempre; 646 disegni che non calano da lontano; sorgenti sonore aggiornate anche se inudibili.
- Fare: copie lontane per i pezzi grossi mancanti; distanza dal punto più vicino del pezzo; suoni dormienti fuori portata.
- Guadagno: grande ai bordi del parco. Rischio basso-medio. Fatica media.
- Si vede: come per i 73 pezzi già fatti, poco.
- Prova: `renderer.info` in giro per il parco.

**16.22 Rally [V, con un guasto]**
- Dove: `public/binotto-rally/` — bosco di 1600 alberi in un blocco unico sempre disegnato; polvere ricaricata sempre; **`polvereFinta` è chiamata ma NON ESISTE** (`corsa.js:310`): la polvere degli altri non si è mai vista; etichette dei nomi mai liberate; gli altri si vedono 140 ms nel passato contati dall'ora di ARRIVO del messaggio (trema con rete irregolare).
- Fare: bosco a blocchi per zona o con copia lontana; correggere o togliere la polvere degli altri (→ domanda 6); liberare le etichette; orologio di riproduzione come in GT.
- Guadagno: corsa online più fluida; un guasto chiuso. Rischio basso. Fatica media.
- Si vede: la polvere degli altri apparirebbe (era prevista).
- Prova: `anteprima/_prova-rally-corsa.html` in due.

**16.23 Ruggine 89 [V]**
- Dove: `main.js:80,97-102` (EffectComposer sempre attivo E antialias:true insieme: doppio lavoro), `:569,678` (auto mai liberate a ogni rivincita, ~28-30 mesh per auto fino a 8).
- Fare: antialias spento quando lavora il composer; dispose alla rivincita.
- Guadagno: un passaggio in meno per fotogramma; memoria che non cresce. Rischio basso, fatica piccola.
- Si vede: da controllare a occhio i bordi.
- Prova: 10 rivincite guardando `renderer.info.memory`.

**16.24 Sbinno Kart [V]**
- Dove: `gioco.js:1048-1078` (il cruscotto ogni 6 fotogrammi ridisegna tutta la pianta e RILEGGE localStorage); le miniature caricano i dati di tutte le piste; `sbinno-kart-server.js:85-90` (l'arbitro dei bot è il telefono del creatore: se va in secondo piano, i kart dei bot si fermano per tutti).
- Fare: localStorage letto una volta; pianta ridisegnata al cambio; arbitro che passa di mano a chi è attivo.
- Guadagno: cruscotto quasi gratis; niente bot congelati. Rischio basso (medio per l'arbitro). Fatica piccola-media. Non si vede.
- Prova: corsa in 2 col creatore che mette Telegram in secondo piano.

**16.25 Bowling online: il tiro blocca la Lobby [V, misurato in Node]**
- Dove: `public/bowling-partita.js`, `tiro()` (~riga 232): `simula()` in un colpo solo dentro la stanza unica della Lobby.
- Oggi: mediana ~90-120 ms, massimo ~250: in quel tempo balilla, hockey, passi e chat si fermano per tutti (solo partita online; l'allenamento no).
- Fare: simulazione a blocchi da ~5 ms con pause (contando i PASSI, non i millisecondi: su Workers l'orologio può non avanzare durante il calcolo), o il conto in un Durable Object a parte; gestire chi esce a metà.
- Guadagno: spariscono gli scatti in sala a ogni tiro. Rischio medio. Fatica media. Non si vede (il bowling è «identico al bit»: va mantenuto).
- Prova: centinaia di tiri interi e a pezzi con birilli identici; intervallo dei messaggi del balilla durante un tiro.

**16.26 Bowling nella Lobby: rombo e personaggi all'uscita [V]**
- Dove: `lobby3d/bowling.js:912-919` (se esci mentre la palla rotola, il volume resta all'ultimo valore), `togli()` (solo removeFromParent, non libera come `persone.js:405-408`), e `bowling-tiro.js:93` `liberaTiratore` mai chiamata (forse DOVEVA esserlo).
- Fare: volume a zero all'uscita; liberare i personaggi (lasciando forme e texture condivise); chiarire `liberaTiratore`.
- Guadagno: memoria che non cresce; un ronzio in meno. Rischio basso (medio per i personaggi). Fatica piccola.
- Si sente: solo il rombo che smette (giusto).
- Prova: entrare/uscire 10 volte guardando `renderer.info.memory`.

**16.27 Biliardo: sempre al massimo [V]**
- Dove: `public/biliardo/main.js:986-1068`, `scene3d.js:251-263,824` (ombre morbide 2048 in alta, bagliore, nitidezza fino a 2; barra della forza e testo riscritti ogni fotogramma).
- Fare: tetto a 60; 30/s dopo 1,5 s senza dita, bilie o telecamera in moto; ombre rifatte solo se si muove qualcosa che fa ombra; nitidezza adattiva come 16.1 (→ domanda 1).
- Guadagno: circa metà dei disegni da fermi; di più a 120/144 Hz. Rischio basso (medio per ombre/nitidezza). Fatica piccola-media.
- Si vede: solo la nitidezza quando fatica.
- Prova: fps in menu, mira, colpo e attesa; ombre a occhio. (La mira a 12/s è una tua scelta: non si tocca.)

##### Server e rete

**16.28 GUASTO: record GT nelle chiavi sbagliate [V, verificato da me riga per riga] — tocca i record: serve il tuo sì**
- Dove: `public/binotto-gt-link.js:31-32` manda `salite` e `fisica`; `server/lobby/lobby-hub.js`, `recordRoute` (~426-439) ricostruisce il messaggio SENZA quei due campi; `server/club/club-wallet.js:416-419` li legge per scegliere le chiavi `:salite`/`:pista`.
- Oggi: i record fatti con la fisica nuova finiscono nelle chiavi vecchie, contro la decisione «record da zero» del 26-27 dicembre.
- Fare: aggiungere `salite: body.salite === true, fisica: body.fisica === true` in `recordRoute` (2 righe). Per i tempi già finiti nelle chiavi vecchie → domanda 3.
- Rischio basso, fatica piccola. Si vede: i record nuovi ripartono dove dovevano.
- Prova: test che manda un record con `fisica: true` e controlla la chiave scritta.

**16.29 Cabinato cieco sulla Nordschleife + classifica vecchia a fine corsa [V]**
- Dove: `server/club/club-gt-live.js` (`validGtLive` scarta coordinate ≥5000; la Nordschleife arriva a ~9000); GT/rally/ruggine a fine corsa leggono la classifica dallo storage non aggiornato (il kart fa bene con `this.room ??=`).
- Fare: limite a misura delle piste; stato in memoria come il kart.
- Guadagno: due guasti chiusi. Rischio basso, fatica piccola. Si vede: in meglio.
- Prova: corsa sulla Nordschleife con uno al cabinato; classifica a fine corsa.

**16.30 Stanze a turni: avviso invece di chiedere ogni 0,9 s [V]**
- Dove: `public/gioco-link.js:108` (every 900, golf 850), `server/games/stanza-a-turni.js` `alarm()` (~194).
- Oggi: ~4.000 richieste l'ora a telefono, quasi sempre a vuoto, ognuna ricopia la partita intera (F1 fino a 875 KB); l'allarme riscrive la partita anche senza cambi (ogni 20 s a Risiko sul turno di una persona, 15 s col biliardo in pausa).
- Fare: collegamento WS che dice solo «c'è una novità» (MAI lo stato: Risiko ha la vista segreta), con richiesta di riserva ogni 5-8 s; partire dal biliardo che ha già `/biliardo/ws`. In `alarm()`: se nulla è cambiato, solo `setAlarm`.
- Guadagno: 5-8 volte meno richieste, mosse viste prima, meno batteria e meno righe scritte. Rischio medio (riconnessioni). Fatica media. Non si vede (anzi: mosse più pronte).
- Prova: richieste in 5 minuti prima/dopo; staccare e riattaccare la rete; test con storage finto che conta le `put`.

**16.31 lobbyPayload intero a tutti [V]**
- Dove: `server/lobby/lobby-hub.js`.
- Oggi: a ogni evento la Lobby manda il pacchetto completo a tutti, anche a chi sta correndo; con un bot al tavolo, ogni 650 ms.
- Fare: mandare solo le sezioni cambiate.
- Guadagno: molta meno rete per tutti i collegati. Rischio medio. Fatica media. Non si vede.
- Prova: scheda WS in Lobby con un tavolo coi bot.

**16.32 Fotografie dal vivo solo se qualcuno guarda [V]**
- Dove: flipper `flipper3d.js` (LIVE_EVERY 50 → 20 foto/s) e cabinato GT `gioco.js` (ogni 66 ms → 15/s): mandate sempre, il server le butta se non c'è pubblico; in più `club-pinball-live.js` tiene UN solo tavolo per collegamento, ma i flipper sono due a un metro: il secondo si vede a scatti (una foto ogni 3 s).
- Fare: il server dice «c'è chi guarda»; un insieme di tavoli per collegamento.
- Guadagno: 15-20 messaggi/s in meno per giocatore senza pubblico; un difetto visivo corretto. Rischio basso. Fatica piccola-media. Si vede: in meglio.
- Prova: due partite di flipper accanto e un terzo account; scheda WS senza spettatori.

**16.33 Timer e messaggi di troppo [V]**
- Dove: air hockey 30 messaggi/s a partita FINITA fino a 5 minuti (`airhockey-hub.js:180-188`); ping pong timer da 100 ms sempre acceso finché i due sono seduti (`pingpong-hub.js:204`); saldo chiesto ogni 25 s e `setWebSocketAutoResponse` mai usato; `leaderTops` rilegge tutti i risultati di sempre a ogni risveglio; allarme orario della Lobby manda il pacchetto completo anche a vuoto; `blockConcurrencyWhile` a ogni posizione in GT/rally/ruggine/moto (il kart no: è il modello); niente ping/pong nelle sale corse (posti fantasma); salvataggi doppi; la moto manda le posizioni anche a chi è su altri circuiti.
- Fare: timer spenti fuori partita con sveglie per le scadenze; autoResponse per il saldo; leaderTops incrementale; `this.room ??=` ovunque.
- Guadagno: Durable Objects che dormono davvero; meno messaggi e righe. Rischio basso. Fatica media (tanti punti piccoli: farli DOPO la base comune di 16.40). Non si vede.
- Prova: finire una partita e restare seduti contando i messaggi; poi rivincita e uscita improvvisa.

**16.34 Simulator: presenze dentro lo stato [V]**
- Dove: `simulator/server.js` (`s.visitors[u.id].seen` cambia ogni 10 s a persona e fa riscrivere TUTTI i pezzi, più l'allarme; `sendPrizes` legge `prizeQueue` a ogni richiesta; la vista intera torna ogni 3-15 s anche a revisione uguale).
- Fare: presenze in memoria o chiave a parte; scrivere solo i pezzi cambiati; coda premi in memoria; risposta corta a revisione uguale.
- Guadagno: niente riscrittura completa ogni 10 s a persona (righe da misurare: contare le `put`). Rischio basso (controllare chi altro usa `seen`), medio per i pezzi. Fatica media. Non si vede.
- Prova: due pagine aperte un minuto, contare le `put`.

##### Memoria e telefono

**16.35 Uscite che non puliscono [V, con un guasto]**
- Dove: `lobby3d.js:97-103` (il destroy pulisce solo ciò che è registrato DURANTE la costruzione: i moduli creati all'arrivo dei modelli perdono ~20+ ascoltatori a ogni giro Zona/Lunapark→Lobby — hockey 4, ping pong 6, roulette 4, blackjack 4, poker 2 che continua a ricevere gli stati, jukebox 1 — e il timer del camino da 500 ms e i suoni del bar da 200 ms restano PER SEMPRE); fogli di stile e finestre mai tolti (`bowling.js:78`, `comandi.js:447`, `freccette.js:58`, `gt-cabinato.js:149`, `pannello-admin.js:98`); fino a 5-6 AudioContext vivi insieme, +3 a ogni giro, mai chiusi; TV hls e radio della sala poker non si fermano con `sleep()`/`hide()`; **guasto: la radio resta muta nel Lunapark col jukebox acceso** (jukeGain non ripristinato: `app.js:106-110` contro `jukebox.js:510`); il `deactivated` di Telegram addormenta Lobby e radio ma NON avvisa i giochi nei riquadri.
- Fare: un AbortController nel destroy per TUTTI gli ascoltatori e i timer; avviso «via/tornato» ai riquadri; fermare TV e radio del poker; ripristinare jukeGain; un solo AudioContext condiviso.
- Guadagno: memoria e CPU che non crescono a ogni giro: è la prima difesa contro i blocchi dentro Telegram. Rischio basso-medio. Fatica media.
- Si sente: la radio che torna (guasto corretto) e la TV del poker che tace quando non ci sei.
- Prova: 10 giri Lobby↔Lunapark guardando memoria e ascoltatori; radio + jukebox insieme.

##### Prove, pubblicazione, codice doppio

**16.36 Prove in parallelo [V, misurato]**
- Dove: `scripts/run-tests.mjs` (spawnSync, una alla volta).
- Oggi: 120 file misurati qui: 239 s in fila → 106 s con 4 insieme; `flipper-salva` da sola fa 55,5 s.
- Fare: spawn in parallelo quanti i processori, le lente per prime (o flipper-salva divisa in due), uscita ordinata; un elenco «da sole» per le prove con attese strette (lobby-presence ha 10 ms di margine).
- Guadagno: il lavoro più lungo di GitHub (6m 44s al 19 dicembre, oggi di più) si accorcia molto. Rischio basso. Fatica piccola. Non si vede.
- Prova: 10 giri di fila con lo stesso esito; tempo sulla pagina Actions.

**16.37 Poker: la prova cade 1 volta su 22 [V, misurato: 8 su 174]**
- Dove: `tests/club-poker.test.mjs:26-27,278`.
- Oggi: la prova fissa `Math.random`, ma il server mescola con `crypto.getRandomValues` (`club-poker.js:17-24`): il seme non ha effetto e ogni tanto `356 !== 400`. Difetto della PROVA, ma può bloccare un rilascio.
- Fare: fissare `crypto.getRandomValues` nella prova e chiudere la mano aperta prima di truccare le carte. NON toccare il server.
- Rischio basso, fatica piccola. Non si vede. Prova: 200 giri, zero cadute.

**16.38 Bilancia del peso e tetti agli sgoccioli [V]**
- Dove: nessuna prova pesa l'avvio (GIOCHI_FILE è cresciuto di 8 MB in una versione senza che nessuna prova lo dicesse); `lobby3d.js` a **14 byte** dal tetto di 65 KB, `index.html` a 0,2 KB, `app.css` a 1,05 KB.
- Fare: `tests/bilancia.test.mjs` che somma i byte di GIOCHI_FILE, SALE_PESANTI e precarico per cartella e in totale (tetto iniziale 22,5 MB, può solo scendere; tetto anche per singolo .glb; stampa i 10 file più grossi); staccare un pezzo vero da `lobby3d.js`; per `index.html` contare o pesare a parte il precarico (il tetto è già stato alzato 4 volte: così non frena più).
- Guadagno: ferma le regressioni di peso; niente blocchi al prossimo giro. Rischio basso (medio per lo spezzamento di lobby3d.js). Fatica piccola-media.
- Prova: file finto da 1 MB nell'elenco → la bilancia deve cadere; `npm test` + impronta uguale.

**16.39 Il ripiego del cancello pubblica con poche prove [V]**
- Dove: `scripts/deploy-gate.mjs:15,32,58`.
- Oggi: dopo 12 minuti, se GitHub non ha risposto (anche se le prove sono solo LENTE, non cadute), rifà da sé SOLO `test` e `test:ui`: niente pagine nel browser, Simulator, accesso, runtime. Una giornata lenta di GitHub può far passare un guasto come quello per cui `pagine.test.mjs` è nato.
- Fare: se le prove sono in corso, aspettare di più; nel ripiego aggiungere almeno le prove di pagine o Simulator+accesso+runtime (verificando prima il limite di tempo delle build di Cloudflare).
- Guadagno: meno guasti pubblicati. Rischio medio. Fatica piccola. Non si vede.
- Prova: lo script con risposte finte di GitHub.

**16.40 Codice doppio e morto [V]**
- Dove: i 4 server di corsa ripetono `close`/`alarm`/`manda`/`salva`/`aggiornaLobby` (GT↔Rally: 163 righe in blocchi uguali) sopra la base `SalaDalVivo`; flipper `physics.js`/`physics-gt.js`: **20 funzioni su 26 identiche** (471 righe in blocchi); bowling/freccette: `premio()` identico e ~90 righe di sala d'attesa uguali; codice morto: `SOPRA_FONDO`, `pilota.js` (usato solo dalle prove), `busted`, `SYMBOL_COUNT`, `CATEGORIE` (+ `liberaTiratore`, vedi 16.26).
- Fare: classe `SalaCorsa` sopra `SalaDalVivo` (conservando le differenze vere: Ruggine controlla la sala vuota e `forseVia`, GT/Rally hanno la pausa campionato, kart `this.room ??=`), **da fare PRIMA dei ritocchi di 16.33**; `physics-base.js` per il flipper (è la proposta 5.5 già in piano: la rete di sicurezza c'è, 40 partite a seme fisso); base comune bowling/freccette; via il morto.
- Guadagno: ogni correzione futura si fa una volta invece di quattro; ~400 righe in meno nel flipper. Rischio medio (è fisica approvata: i punteggi a seme fisso devono restare identici al bit). Fatica media. Non si vede.
- Prova: prove server e runtime dei 4 giochi + una corsa in due; punteggi flipper identici prima/dopo.


#### 3. Giri di lavoro (una sessione l'uno)

- **Giro 1 — GT sul portatile**: 16.2 (menu di pausa), 16.3 (riflessi/ombre diradati), 16.7 (memoria piste), e 16.1 (nitidezza automatica) se dici sì. Prova: `_prova-gt-guida` con CPU rallentata, impronta, prove GT.
- **Giro 2 — Prove e bilancia** (tanto guadagno, rischio quasi zero): 16.37 (poker), 16.36 (parallelo), 16.38 (bilancia + respiro ai tetti), 16.39 (cancello). Da fare presto: protegge tutti i giri dopo.
- **Giro 3 — Avvio**: 16.9 (regressione cordoli), 16.10 (priority e doppi), 16.12 (icone, splash, auto.glb, bin/png luci), e 16.8 (piste fuori dalla barra) se dici sì.
- **Giro 4 — Lobby**: 16.13 (film), 16.14 (jukebox), 16.15 (schermi da fermi), 16.17 (persone/poker), 16.18 (cabinati GT); 16.16 (luci) per ultimo con confronto immagini.
- **Giro 5 — Server**: prima 16.40 (base comune delle corse), poi 16.28 (guasto record, col tuo sì), 16.29, 16.30 (biliardo per primo), 16.33, 16.32; 16.31 e 16.34 se ci stanno.
- **Giro 6 — Telefono e giochi**: 16.19 (tetto fotogrammi ovunque), 16.20 (Zona), 16.27 (biliardo), 16.35 (memoria/audio).

Restano per giri successivi: 16.4, 16.5, 16.6 (GT fine), 16.11 (cache, dopo i timbri), 16.21-16.26 (Lunapark, Rally, Ruggine, Kart, bowling).


#### 4. Domande per te

1. **Nitidezza automatica (GT e biliardo)** — quando il computer fatica, l'immagine si abbassa un po' da sola e poi risale, dentro il livello che hai scelto. A) Sì (consiglio: è la cura giusta per il portatile che scatta) B) No, resta il tetto fisso di oggi.
2. **Piste GT e panorami Simulator fuori dall'attesa della barra** — rivede la tua scelta «precarico uguale per tutti»: la barra scende di ~10 MB, ma la prima volta su una pista nuova può caricare qualche secondo in più. A) Sì (consiglio: quei file il gioco li ricarica comunque pista per pista) B) No.
3. **Record GT finiti nelle chiavi vecchie** (guasto 16.28, dal 27 dicembre a oggi). A) Correggo il guasto e basta: i tempi di questi 3 giorni restano nelle chiavi vecchie e i record nuovi ripartono da zero come avevi deciso (consiglio: semplice e pulito) B) Provo a spostare a mano i tempi recenti nelle chiavi nuove (lavoro in più, col rischio di spostare tempi fatti con la fisica vecchia).
4. **Sfocatura, specchietto e asfalto più leggeri** (16.4, 16.5): qui qualcosa POTREBBE vedersi. A) Preparo i confronti fianco a fianco e scegli tu guardando (consiglio) B) Non toccare.
5. **Zona sul telefono: ombre aggiornate a fotogrammi alterni** se il sole è fisso non si dovrebbe vedere nulla, ma è grafica approvata. A) Sì (consiglio) B) No.
6. **Rally: la polvere degli altri** oggi è guasta e invisibile (la funzione chiamata non esiste). A) La faccio funzionare, leggera (consiglio: era prevista) B) La tolgo del tutto.
7. **Schermi dei vicini meno fluidi**: flipper del vicino a 2 foto/s mentre giochi, slot da ferme più lente. A) Sì per il flipper, per le slot prima una misura (consiglio) B) No, tutto fluido come oggi.


#### 5. Fatte bene, da non toccare

WebSocket hibernation ovunque e nessuna scrittura per posizione; `storage-cache.js`; le basi comuni `SalaDalVivo`, `stanza-a-turni.js`, `gioco-link.js`; la rete della corsa GT (10 posizioni/s, dead reckoning, numeri arrotondati) e `this.room ??=` del kart; F1 a riposo da ferma e a blocchi; Risiko che si ferma senza pubblico; il ping pong col server solo giudice; il balilla che salta i messaggi uguali; porte-finestre, pezzi uniti, risoluzione adattiva e tetto fotogrammi della Lobby; `creaRitmo`/`creaMezzo` e `buttaAsfalto` di GT; `vedi.js` e il trucco del pannello LED; il bowling identico al bit; i riquadri chiusi con about:blank; il pacchetto del Worker riusato tra le prove; `rilascio-main.mjs` col controllo «nessuna differenza»; le pagine di prova in 5 parti.

#### 6. Cosa non ho letto (o letto in parte)

`docs/analisi-fable.md` solo le righe 1-335 più ricerche sui titoli (il file è 314 KB); i documenti dei singoli giochi per lo più con ricerche di parole, non per intero → **prima di ogni giro va riaperto il documento del gioco** per non pestare decisioni; i moduli delle giostre del Lunapark; `poker.js` e `tv-sala.js`; il corpo di `update` in slot/roulette/blackjack; `scene3d.js` di biliardo e gara solo in parte; il motore del Simulator; i file grandi del confronto doppioni letti col programma, non a occhio. E, come detto sopra: nessuna misura dal vivo (il container non raggiunge il sito e non ha `node_modules` per le prove con jsdom/wrangler).
