# Stato dei lavori

Una pagina sola, da leggere all'inizio di ogni sessione e da aggiornare alla fine. Qui non si racconta cosa è stato
fatto (quello è nella storia dei commit e nei documenti dei giochi): si scrive solo cosa serve per ripartire, cioè
cosa è in corso, cosa aspetta una prova, cosa è rimandato e cosa è già deciso. Quando un lavoro è chiuso e su `main`,
qui resta al massimo una riga.

Aggiornato il 2 gennaio 2027 (sfoltito il 12 dicembre: la storia dei lavori chiusi è nei commit e nei documenti dei
giochi).

## In corso

- **Da qui si riparte (30 dicembre 2026): Area 16, ottimizzazione totale.** L'analisi di Fable è in fondo a
  `docs/analisi-fable.md`, col controllo di ogni punto (16.A: vale quello, alcuni rimedi di Fable sono sbagliati). I giri si fanno
  uno alla volta su `staging`, con misure prima e dopo e immagini uguali. **Giro 1 fatto** (menu e pausa di Binotto GT a riposo,
  memoria delle piste, nitidezza automatica). **Giro 2 fatto** (prove più svelte, bilancia del peso,
  cancello di pubblicazione più severo). **Giro 3 fatto** (avvio: file più leggeri e piste
  fuori dalla barra, `docs/prestazioni.md`, «Avvio, giro 3»).
  **Giro 4 fatto** (Lobby, `docs/prestazioni.md`, «Lobby, giro 4 dell'Area 16»). **Giro 6 fatto, su `main` con la 1.1.39** (telefono e
  giochi: 16.19, 16.20, 16.27, 16.35; `docs/prestazioni.md`, «Giro 6 dell'Area 16»), tranne le due scelte che aspettano il
  proprietario: ombre della Zona sul telefono e nitidezza automatica del biliardo. **Il giro 5 è quasi tutto da fare.** Punti mai
  iniziati: 16.6, 16.11, 16.21-16.26, 16.30-16.34, 16.40.
- **Viste di Binotto GT, quattro (richiesta del proprietario, 2 gennaio 2027), su `staging`, non su `main`:** esterna, interna,
  cruscotto senza volante e cofano (si vede solo il cofano, aggiunta dopo), sul modello di Assetto Corsa Competizione (`docs/binotto-gt.md`, «Viste»). Poi, a sua
  richiesta: schermo della Ferrari 1,7 volte più grande nella vista cruscotto, e sulla Toyota lo specchietto di fianco al cronometro quando
  lo coprirebbe. Provato nell'anteprima, anche in corsa. **Da provare dal proprietario** guidando, anche sul telefono vero: se nella vista
  cruscotto si sta troppo avanti o indietro (`plancia` in `veicoli.js`, una per auto), se lo schermo della Ferrari è della misura giusta
  (`ingrandito` in `cruscotto.js`), se lo specchietto di fianco della Toyota è troppo piccolo (più grande coprirebbe il radar).
  **Vista cofano** (commit `ed70355a`): guardata in movimento nell'anteprima su tutte le auto tranne Aston Martin e Genesis, viste solo da
  ferme; Porsche e Toyota anche in verticale. **Da provare dal proprietario:** quanto cofano si vede su ogni auto (la posizione è
  `cofano` in `veicoli.js`, una per auto). Sul furgone il cofano non si vede (muso quasi dritto),
  sull'utilitaria solo una striscia. Il riquadro dei km/h ne copre un pezzo: lasciato, perché lì nient'altro dice velocità e marcia.
  **Per la Genesis e ogni auto nuova:** servono `plancia` e `cofano` in `veicoli.js`, se no le viste cruscotto e cofano si rompono; con lo schermo sul volante
  serve anche `fermo` in `cruscotto.js`.
- **Binotto GT in corsa, ognuno la sua auto (richiesta del proprietario, 1° gennaio 2027), su `staging`, non su `main`:** il menu di
  categorie, auto e livree ora è nella stanza della corsa per tutti, e ognuno corre con quella che vuole (`docs/binotto-gt.md`, «Ognuno la
  sua auto»). Provato con due giochi e il server vero nella pagina. **Da provare in due**, coi telefoni veri, dopo il Link.
- **Menu di Binotto GT diviso in WEC, GT World, IMSA, Auto di serie e Personale, due numeri per livrea (richiesta del proprietario, 2 gennaio 2027), su `staging`,
  non su `main`:** `docs/binotto-gt.md`, «Menu con le categorie» e «Livree». Scelte di Claude da confermare: nel WEC stanno le otto livree della Porsche
  che hanno corso nel mondiale o a Le Mans, anche negli anni passati, nell'IMSA le americane, in Personale la 5 (Scuderia Binotto, deciso dal proprietario), nel GT World le altre; l'Azzurra passa dal 92 al 93; la Ferrari gialla 83 resta da sola. Al posto dei colori si legge la squadra
  (Manthey, AF Corse, Lionspeed GP…); prima la squadra, poi
  le sue livree con l'anno. Le altre undici livree hanno la squadra vera (`docs/squadre-gt-world.md`). **Da provare** in due.
- **Squadre vere del 2026 in Binotto GT (richiesta del proprietario, 2 gennaio 2027: «li creiamo tutte»), su `staging`, non su `main`:** ventidue livree
  nuove della Porsche GT3 (GT Europe e IMSA, dalla Rexy in giù) e la Valkyrie 23 dell'IMSA, coi numeri veri e un secondo numero per l'amico
  (`docs/binotto-gt.md`, «Squadre vere del 2026»). **Da provare** nel menu e in due. La RS1 28 viene da una foto sola, di lato, mandata dal proprietario.
  Di WEC, IMSA e GT Europe 2026, per le auto che abbiamo già, non manca più niente. Le altre auto del GT World (nove modelli) restano solo un elenco.
  - **Da provare il proprietario su `staging`, coi telefoni veri:** il menu (la fila delle squadre del GT World scorre di lato) e una corsa in due dopo il
    Link scegliendo la stessa livrea: il secondo deve trovare libero solo l'altro numero. Se va bene, rilascio su `main` col suo sì.
  - **Livree meno sicure, da correggere se arrivano foto:** RS1 28 (cofano, tetto e coda completati da Claude), Schumacher 22 (foto solo di lato),
    Mühlner 123 nell'IMSA (fatta uguale a quella europea coi cartelli verdi).
  - **Rifare o aggiungere una livrea della Porsche:** circa 2 minuti e mezzo di calcolo per il disegno grande e altri 5-10 per i file dei due numeri.
    Poi le foto `-grande` dei due numeri, `npm run stamp` e la prova delle livree.
  - Il ramo `claude/dreamy-albattani-jeqer0` su GitHub è solo una copia di sicurezza della notte: è già tutto in `staging`, si può cancellare.
- **Menu di Binotto GT con le categorie (30 dicembre 2026, simulazione approvata dal proprietario):** GT3, Prototipi (in arrivo), Auto di serie,
  poi auto, livrea e pista (`docs/binotto-gt.md`, «Menu con le categorie»). Le dodici livree stanno nella fila sotto l'auto. Provato
  dal proprietario su `staging`, **su `main` con la 1.1.42**.
  Le hypercar: qui sotto.
- **Hypercar di Binotto GT, categoria «Prototipi» (scelte del proprietario, 30 dicembre 2026):** tutte quelle
  del WEC 2027, una alla volta, col nome vero e **una sola livrea ufficiale per auto** (non dodici come la Porsche). Si comincia dalla
  **Ferrari: una forma sola e tre versioni, 50 e 51 rosse e 83 gialla** (83 confermato dall'elenco iscritti del WEC 2027). Velocità e carattere come le vere (circa 10-12% più veloci della GT sul giro). Si lavora prima in
  Blender sul suo computer, un pezzo alla volta a suo comando, come per la Porsche.
  - **La Ferrari 2027 si chiama 499 P2 e non si è ancora vista:** presentazione l'8 e 9 febbraio 2027 secondo la stampa; muso, splitter,
    fiancate, ala e coda risultano diversi dalla 499P. **Deciso (30 dicembre 2026): si parte dalla
    499P 2026** e si aggiorna quando esce la nuova.
  - Marche del 2027 secondo la stampa: Aston Martin, BMW, Cadillac, Ferrari, Ford, Genesis, McLaren, Toyota. Porsche, Peugeot e Alpine no.
  - **Da rifinire pezzo per pezzo, sempre con la guida (richiesta del proprietario, 31 dicembre 2026):** ruote, gomme, dischi dei
    freni, pinze, interni, luci davanti e dietro. Mai proporre un pezzo che si sa già sbagliato.
  - Modello guida per le misure (da non copiare): «2024 Ferrari 499P» su Sketchfab, licenza CC BY, forma e livrea di prima del 2026.
    Il file lo scarica il proprietario (serve un account Sketchfab).
  - **A che punto è:** passo 1, forma generale (`blender/ferrari_499p_build.py`). La prima versione, un guscio solo, è stata bocciata dal
    proprietario; la seconda ha muso e corpo separati, bocca, fiancata scavata, coda vuota, splitter, fondo, pinna, ala, specchietti.
    La terza (31 dicembre 2026) è corretta sulle sue foto: conche nere a goccia sopra le ruote, prese sul cofano, fari a striscia col
    pannello scuro, presa sul tetto a tre bocche, alette, cornice nera del finestrino, specchietti tondi, feritoie nelle paratie.
    Poi rifatti i tre punti che ha cerchiato: specchietto a scatola, labbro del cofano con sotto il condotto, arco vuoto dietro alla
    ruota davanti. Ha chiesto di usare direttamente il modello della guida: sconsigliato per la licenza dubbia (repo pubblico); se ne
    trova uno con licenza sicura si può partire da quello.
    Ha poi chiesto che ogni singolo pezzo sia riferito alla guida: rifatto e confrontato pezzo per pezzo, a fianco e in millimetri
    (altezze della carrozzeria: metà dei punti entro 2 mm, tre su quattro entro 5). Ruote vere a nove razze al posto dei dischi pieni
    della guida. Ala, paratie, splitter, bocca, fari, specchietti, prese del cofano, scarichi, coda ed estrattore rifatti con le quote lette dalla guida.
    Poi, a sua richiesta, i pezzi: gomme, cerchi, dado, dischi con campana e bulloni, pinze con pastiglie, fari incassati dietro al
    vetro con tutte le lampade, luci rosse dietro sulla lama bassa e sulle paratie, vetri trasparenti e cabina vera (sedile, cinture,
    volante dalla sua foto, plancia, schermo, bombole, pedali). Niente marchi sui pezzi. La cabina non ha ancora il pilota.
    Aspetta il suo sì sulla forma. Dalle foto, per dopo: 50 e 51 rosse con fasce gialle, 83 gialla con fasce rosse; tondo bianco col numero sul cofano; ala, paratie e pinna nere. Dopo, a suo comando:
    sospensioni, versione leggera per il gioco (ora 283 mila facce). Il file aperto da lui è `copilot\ferrari-499p\ferrari-499p.blend` (nella sua cartella
    utente, collegata al cloud: non è il repo), con la guida accanto nella raccolta `GUIDA_solo_da_guardare`.
  - **Forma approvata dal proprietario il 31 dicembre 2026** («Passa alle livree»).
  - **Passo 2, livree 2026** (`blender/ferrari_499p_livree.py`, disegni `blender/textures/f499-livrea-50/51/83.png`): fatte tutte e tre; dopo averle
    viste ha chiesto i dettagli 2026. Linee lette dalle foto ufficiali 2026 ritrovando il punto di scatto (il modello ci cade sopra): tondo col numero, fasce attorno
    all'abitacolo, parti nere, visiera con le strisce di campione del mondo. Niente marchi: al loro posto BINOTTO, BINOTTOLAND, SBINNO.
    Nel file di Blender: 51 al suo posto, 50 e 83 accanto (stessa forma, colori diversi). `gt_livree.py` serve accanto allo script.
  - **Dettagli di forma della 2026** («Aggiungi i dettagli 2026», 31 dicembre 2026), non presenti nella guida del 2024 e misurati sulle foto
    ufficiali: tre feritoie scavate sulla spalla, due lucine quadrate (spente) e placca sul muso, sportello con le maniglie e presa ovale dietro
    alla porta (sulla 83 l'ovale e la prima maniglia sono coperti), fessura fra porta e carrozzeria, cornice del finestrino più corta, chiusure
    rapide con le frecce, piastre dietro alle ruote posteriori allungate fino a y 2,455 con la tacca in alto. Aspettano il suo sì.
  - **Ala posteriore della 2026** («Correggi l'ala», 31 dicembre 2026), calcolata insieme dalle foto della 50 e della 51: paratie che partono
    10 cm più avanti, tre tagli stretti e paralleli fino al parafango, lama bassa più lunga di 27 mm, pinna tagliata 6 cm più avanti in basso
    e montante sottile e inclinato. La parte dietro non si vede in nessuna foto 2026: lì vale la guida. Aspetta il suo sì.
  - **Scritte sulle gomme** («come per la porsche»): stesso disegno della GT (`textures/gt-gomma.png`), BINOTTO e SBINNO CORSA gialle col filo
    d'oro; le ruote di destra hanno una forma loro, così le scritte non escono a specchio.
  - **Sospensioni** («Fai prima le sospensioni»), misure della guida pezzo per pezzo: due triangoli piatti per ruota, tirante, perni, portamozzo
    con la scodella dietro al disco e, dietro, il semiasse. Molle e ammortizzatori nella guida non ci sono (nella vera stanno dentro alla scocca).
  - **Pinze dei freni rosse** su tutte e tre (scelta del proprietario).
  - **Abitacolo curato** («fibra di carbonio, pulsanti, racelogic, cruscotto»): fibra a vista su pareti, porte e plancia (trama di `gt-carbonio.png`),
    volante con scritte, manettini e schermo pieno, tastiera con simboli accesi, plancia con levette e commutatori, schermo Racelogic girato verso il
    pilota (il nome l'ha chiesto lui), poggiatesta, tubi, cinghie rosse delle porte. Scritte e schermi: `ferrari_499p_scritte.py` disegna
    `textures/f499-abitacolo.png`.
  - **Nel gioco, su `staging`, dal 31 dicembre 2026** («Passa al gioco»): modello leggero, tre livree, menu, cruscotto vivo, guida, suono, corse
    online e record; dati e tempi confrontati con le qualifiche vere (`docs/binotto-gt.md`, «Hypercar»). Ogni auto a un pilota solo, la gialla da sola nel menu.
    Suono rifatto da un motore vero
    (V6 di Freesound, CC BY) portato su note e timbro misurati sull'auto vera, da fuori e a bordo. **Suono approvato dal proprietario
    (31 dicembre 2026), da fuori e a bordo: non toccarlo.** **Da provare dal proprietario:** guida e peso su un telefono vero. **Prossimo
    lavoro: la seconda hypercar** (quale, la dice lui).
    Niente pilota, come nella Porsche (scelta del proprietario).
  - **Seconda hypercar (1 gennaio 2027): Aston Martin Valkyrie, 007 e 009** («partiamo con la aston martin»). Dall'elenco
    iscritti: 007 Tincknell, 009 Sørensen, unica hypercar senza ibrido (niente fischio elettrico). Motore V12 6,5 litri aspirato. Si lavora nel suo
    Blender come per la Ferrari: file `aston-valkyrie\aston-valkyrie.blend`, guida nella raccolta `GUIDA_solo_da_guardare` e la nostra accanto, in
    `VALKYRIE_nostra` (la guida ha la vernice solo in bianco e nero, niente livrea). Colori letti dalle foto ufficiali della 007 (astonmartin.com,
    fiawec.com): verde petrolio metallizzato a scacchi di tre toni, profili e specchietti giallo lime, tetto, splitter e parti basse neri. Ora c'è
    solo la tinta di fondo; scacchi e profili si fanno con le livree. Foto della 009 ancora da trovare. Script sul suo
    computer, in `aston-valkyrie\strumenti\nostra` (`valkyrie_build.py` costruisce, `valkyrie_quote.py` ha contorni e quote, `valkyrie_geo.py` le
    curve, `valkyrie_vetri.py` vetri e fari, `valkyrie_ruote.py` ruote e freni, `valkyrie_sospensioni.py`, `valkyrie_interni.py`). **Carrozzeria fatta** (1 gennaio 2027, 42 pezzi: pelle, prese, splitter a due lame, fondo, estrattore, ala col flap, paratie, pinna,
    specchietti, scarichi, luci dietro); verde approvato.
    **Vetri e fari fatti** (1 gennaio 2027): parabrezza e finestrini a filo, tergicristallo, fari con 24
    lampade e luce bassa, pinnette sui parafanghi, vetro degli specchietti; dentro alla cabina per ora c'è solo una vasca nera.
    **Ruote, gomme e freni fatti** (1 gennaio 2027), disegnati dalle foto ufficiali della 007 e non dalla
    guida, che ha cerchi diversi: undici razze nere davanti e dietro, dado bronzo col perno chiaro, disco in carbonio con campana dentata, pinze
    color argento in basso, scritte gialle BINOTTO e SBINNO CORSA come sulla Porsche.
    **Sospensioni fatte** (1 gennaio 2027): due triangoli a lama per ruota, tirante, sterzo, portamozzi,
    semiassi, cambio, struttura dietro con la luce centrale; le due alette fra parafango e cabina sono in carbonio come nelle foto. Le forme nascoste
    sono scelte nostre (nelle foto non si vedono). Le ruote davanti sterzano fino a 24 gradi senza toccare.
    **Interni fatti** (1 gennaio 2027, ora 350 pezzi, da guardare dal proprietario): dalle tre foto ufficiali dell'abitacolo della Valkyrie LM (la
    versione clienti dell'auto del WEC; astonmartin.com): guida a sinistra, volante a sei palette coi suoi tasti, tastiera 2x5, leve delle barre, comandi a
    sinistra, MASTER e FIRE, tubo dell'aria, barra arancione, schermo Racelogic girato verso gli occhi. Scelti da noi: pedali, lato del passeggero, paratia
    dietro, dati sugli schermi. Scritte solide, non disegni; BINOTTO e BINOTTOLAND al posto dei marchi; niente pilota. Il volante gira senza toccare. Vetri
    più chiari, per vedere dentro.
    **Livree 007 e 009 fatte e approvate** (1 gennaio 2027): stagione 2026, perché quella 2027 non è ancora uscita. Linee lette dalle
    foto ufficiali (astonmartin.com) e dai disegni di fiawec.com: scacchi verde scuro e petrolio, cofano scuro, tetto nero, fianchi bassi in fibra, fili
    lime, bandiera inglese tono su tono sulla coda. Le due auto sono uguali, tranne il numero e specchietti, fascia del tetto e presa d'aria: lime sulla
    007, arancioni sulla 009. Al posto dei marchi BINOTTO, BINOTTOLAND, SBINNO. Script `valkyrie_livree.py` accanto agli altri (usa `gt_livree.py`);
    la 009 sta nella raccolta `VALKYRIE_009` e usa le stesse forme della 007. Chi rilancia `valkyrie_build.py` deve poi rilanciare le livree.
    **Versione leggera fatta** (1 gennaio 2027, da guardare dal proprietario), con lo stesso metodo e gli stessi nomi dei pezzi della 499P: da 682
    mila a 159 mila facce da vicino, 25 mila da lontano; 1,2 MB ricompressa con gltf-transform (1,7 come esce da Blender). Una forma sola per 007 e
    009, cambiano i disegni (4096: 370 KB l'uno; 2048: 130 KB). Ruote dritte col perno al centro (campanatura da mettere nel gioco: .0349 davanti,
    .0209 dietro), perno del volante (.205, -.600, .645), numeri finti degli schermi a parte (`numeri`, `volante_numeri`) per il cruscotto vivo.
    Script `valkyrie_esporta.py` (con `--disegni` rifà anche i disegni grandi), `valkyrie_disegni_gioco.py`, `valkyrie_mostra_leggera.py`; nel suo
    Blender sta nelle raccolte `VALKYRIE_leggera` e `VALKYRIE_leggera_lontana`. Prima di entrare nel gioco manca solo la scelta qui sotto.
    **Nel gioco, su `staging`, dal 1 gennaio 2027** («accetto la licenza, passa al gioco»): menu, 007 e 009 a un pilota l'una, guida, cruscotto
    vivo, record, corse online; dati e tempi in `docs/binotto-gt.md`, «Hypercar». Licenza **CC BY-NC-SA 4.0** della guida (MattDoesBlender)
    accettata dal proprietario: modello e disegni hanno la stessa, autore citato nei Crediti e in `blender/valkyrie_LICENZA.md`. Script in `blender/valkyrie_*.py`.
    **Suono approvato dal proprietario (1 gennaio 2027): non toccarlo.** È la seconda versione, da un V12 a 65° registrato davvero; la prima, tutta
    calcolata, era stata bocciata. **Per le prossime auto partire subito da una registrazione vera.** **Da provare dal proprietario:** un telefono vero.
  - **Terza hypercar (1-2 gennaio 2027): Toyota TR010 Hybrid, 7 e 8** («Toyota»). Guida: la TR010 2026 di LMP12 su Sketchfab (CC BY 4.0, autore
    da citare nei Crediti, `blender/toyota_LICENZA.md`). **Fatti carrozzeria, vetri, luci, ruote, gomme, freni, sospensioni e interni**: `blender/toyota_build.py` con
    `toyota_geo.py`, `toyota_quote.py` (pelle) e `toyota_resto.py` (splitter, fondo, presa, pinna, specchi, coda, ala) e
    `toyota_vetri.py`, `toyota_ruote.py` (dieci razze; l'asfalto sta a z = 0,033 m, costante `TERRA`: la versione per il
    gioco va abbassata di tanto) e `toyota_sospensioni.py` (bracci, bilancieri, ammortizzatori, semiassi, cambio) e
    `toyota_interni.py` (posto a sinistra; volante, sedile, interruttori e schermi alle misure della guida, pedali ed estintore scelti da noi;
    usa gli attrezzi di `valkyrie_interni.py` e `valkyrie_geo.py`, che vanno tenuti accanto). Misurata coi raggi contro la guida: vista dall'alto metà dei punti entro 0,5 mm, 90% entro 4 mm; sotto al fondo e dentro ai
    passaruota è semplificata (non si vede). Sul suo computer è in
    `toyota-tr010/toyota-tr010.blend`, raccolta `TOYOTA_nostra` accanto alla guida. **Fatte anche le livree 7 e 8** (stagione
    2026, la 2027 non è ancora uscita): `blender/toyota_livree.py`, linee bianche lette dalle foto ufficiali in `toyota_pennellate.json`, immagini
    `blender/textures/toyota-livrea-7.png`, `-8.png` e `toyota-metallo.png`. Le due auto sono uguali tranne il numero e il colore di specchietti e
    telecamera (rossi la 7, bianchi la 8); niente marchi, al loro posto i nomi nostri. La 8 è nella raccolta `TOYOTA_8` e usa le stesse forme della 7.
    **Livree approvate** (2 gennaio 2027). **Versione leggera fatta**, da guardare dal proprietario: da 771 mila a 182 mila facce da vicino, 25 mila
    da lontano; 1,3 MB compressa. Stessi nomi dei pezzi della Aston; ruote dritte col perno al centro (campanatura da mettere nel gioco: .0110
    davanti, .0136 dietro), asfalto a zero, baricentro nell'origine (a 1,644, b 1,499, 47,7% del peso davanti, scelto come per la Aston), perno del
    volante (.167, .652, .5575) nelle misure del gioco; la scena sta 0,2055 m più indietro e 0,033 più in alto. Numeri finti di volante, Racelogic e radar a parte
    (`numeri`, `volante_numeri`). Il tetto argento è metallo: `toyota-metallo.webp`, che la Aston non ha, è collegato. Script
    `toyota_esporta.py` (usa gli attrezzi di `valkyrie_esporta.py`), `toyota_disegni_gioco.py`, `toyota_mostra_leggera.py`. Si comprime con
    `gltf-transform draco` (posizioni 15, normali 10, colori 10, disegni 15).
    **Nel gioco (2 gennaio 2027)**, codice `toyota`, su `staging`: menu, livree, guida coi dati veri, cruscotto e radar vivi, tetto metallizzato, record,
    corse online; dati e tempi in `docs/binotto-gt.md`, «Hypercar». **Suono approvato dal proprietario (2 gennaio 2027), non toccarlo:** parte da un V6
    a 90° registrato davvero (`blender/toyota_voce.py`); il timbro è una stima, perché non c'è una registrazione libera della Toyota vera.
  - **Quarta hypercar, finita (2 gennaio 2027): Genesis GMR-001, 17 e 19** (numeri confermati per il 2027). Guida: «Genesis gmr-001» di abuhossain844 su
    Sketchfab (CC BY 4.0, autore da citare nei Crediti, `blender/genesis_LICENZA.md`). **La livrea grigia della guida non si usa** (detto dal proprietario):
    è quella vera del 2026, dalle foto: muso giallo-arancio, poi arancio, rosso, rosso scuro in coda; ala, paratie e pinna in carbonio; lettere coreane
    grandi; scritte arancio sulla 17, bianche sulla 19; marchi sostituiti dai nostri. **Fatta la carrozzeria** con i colori di base: `blender/genesis_build.py`
    con `genesis_geo.py`, `genesis_maglia.py`, `genesis_quote.json`. Sul suo computer è in `genesis-gmr001/genesis-gmr001.blend`, raccolta `GENESIS_nostra`
    accanto alla guida. La forma si giudica con vernice opaca accanto alla guida, non dai riflessi. Carrozzeria ricontrollata: su 100
    punti 99 stanno entro 0,7 mm dalla guida. **Fatti vetri e luci** (`genesis_vetri.py`, `genesis_vetri.json`): vetri, fari a doppia striscia con le
    lampade, luci di fianco e dietro, griglie, scarichi, specchi, vetro del pannello sul fianco, tergicristallo, antenne, viti. **Fatte ruote, gomme
    e freni** (`genesis_ruote.py`, `genesis_ruote.json`): cerchi neri a sei coppie di razze, una coppia colorata come sull'auto vera (giallo-verde davanti,
    arancio dietro), scritte BINOTTO e SBINNO CORSA, dischi, campane e pinze; campanatura 2,5 gradi davanti e 2 dietro (da togliere nella versione leggera,
    come sulla Toyota). Nella guida il disco era storto rispetto alla ruota: da noi e' dritto, e la pinza e' piu' in fuori di 6 mm davanti e 14 dietro. **Fatte le sospensioni** (`genesis_sospensioni.py`, `genesis_sospensioni.json`): portamozzi, bracci, sterzo,
    puntoni, semiassi, cambio, ammortizzatori e paratia misurati sulla guida; portamozzi accostati dietro al disco dritto; soffietti e tubi dei freni aggiunti da noi. **Fatti gli interni** (`genesis_interni.py`, `genesis_interni.json`, tessuto `textures/genesis-tessuto.png`): guscio
    in fibra, sedile, volante, pannello, pedali, piantone, leve e poggiatesta misurati sulla guida (scarti di regola sotto 1 mm); nostri gli schermi, le scritte, i
    colori dei tasti, le luci, il Racelogic dritto verso il pilota, il radar e le cinture rosse a sei punti; niente pilota. **Fatte le livree 17 e 19**
    (`genesis_livree.py`, immagini `textures/genesis-livrea-17.png` e `-19.png`): lettere coreane ricalcate dalle foto ufficiali riportate sulla
    nostra pelle, a mano dove una foto non bastava (tetto a destra, cofano motore: le due foto non dicono la stessa cosa di qualche centimetro). Diversi fra
    le due: numero, fascia sul parabrezza (arancio o bianca), scritte, presa sul tetto, alette davanti. Aggiunta la fascia in cima al parabrezza, che nella
    guida mancava. Le prese tonde dietro l'abitacolo delle foto nella guida non ci sono: non aggiunte. Nel suo Blender: `genesis-gmr001/mostra_livree.py`.
    **Livree approvate** (2 gennaio 2027). **Versione leggera fatta**, da guardare dal proprietario: da 2,67 milioni a 212 mila facce da vicino (Toyota 182 mila),
    25 mila da lontano; 1,7 MB compressa (`models/genesis.glb`) con gli stessi comandi della Toyota, immagini in `livree/`: nel repo. Stessi nomi dei pezzi (manca solo `volante_carbonio`). Ruote dritte col perno al
    centro (campanatura da mettere nel gioco: .0436 davanti, .0349 dietro), asfalto a zero, baricentro nell'origine (a 1,648, b 1,502, 47,7% davanti, scelto come per
    le altre), perno del volante (.1688, -.545, .543) nella scena, volante dritto. La scena sta 0,1937 m piu' indietro. Le linee nere fra i pannelli sono
    diventate un disegno (`textures/genesis-fughe.png`, lo fa l'esportazione) messo sopra la livrea nelle immagini del gioco; il tessuto delle
    imbottiture diventa tinta unita. Script `genesis_esporta.py`, `genesis_disegni_gioco.py`, `genesis_mostra_leggera.py`; nel suo Blender
    `genesis-gmr001/mostra_leggera.py`. **Nel gioco (2 gennaio 2027)**, codice `genesis`, su `staging`:
    menu, livree, guida coi dati veri, cruscotto e radar vivi, record, corse online; dati e tempi in `docs/binotto-gt.md`, «Hypercar». **Suono vero
    fatto e approvato dal proprietario (2 gennaio 2027), non toccarlo:** un V8 ad albero piatto registrato davvero, portato su giri e note misurati su un filmato ufficiale
    a bordo a Le Mans (`blender/genesis_voce.py`); cambia a 8.100 giri. Da provare dal proprietario, anche sul telefono vero.
    - Dati (Wikipedia, che cita la scheda ufficiale): 5.000 x 2.000 mm, passo 3.150, 1.030 kg, V8 biturbo di 3,2 litri, 637 Nm, motore elettrico
      dietro da 50 kW (trazione solo dietro), 7 marce, telaio Oreca. Potenza secondo il regolamento. Giri massimi: 9.000 lo dice solo NamuWiki, nel filmato ufficiale cambia a circa 8.100.
    - La livrea arancio è uscita a Le Mans 2026 e nelle foto ufficiali c'è anche dopo; a inizio stagione era argento scuro e arancio. La 2027 non è uscita.
  - **Regola (il proprietario, 2 gennaio 2027): per ogni hypercar si controlla sempre se corre anche nell'IMSA, e in fondo al lavoro, dopo le livree del
    WEC, si fanno pure quelle.** Situazione: Valkyrie 23 già fatta; Cadillac 10, 40 e 31; Genesis annunciata nell'IMSA dal 2027, numeri e livree da
    controllare quando escono; Ferrari e Toyota non risultano. BMW, McLaren e Ford: da controllare quando si fanno.
  - **Quinta hypercar, in corso (dal 2 gennaio 2027): Cadillac V-Series.R**, WEC 12 e 38 (Hertz Team JOTA), poi IMSA 10 e 40 (Wayne Taylor Racing) e 31
    (Action Express, Whelen).
    - **Carrozzeria fatta** (`blender/cadillac_build.py`, quote `cadillac_quote.json`, pezzi del 2026 `cadillac_nuovi.py`): scarto tipico dalla guida un decimo
      di millimetro dove la forma è la stessa. Rifatti dalle foto 2026: ala, paratie, pinna in due pezzi, coda aperta al centro, prese lunghe sopra le ruote
      dietro con due lamelle, apertura delle ruote davanti, pannello laterale con la rete; via alette davanti e sui passaruota. Muso, tetto, fiancate e
      splitter sono rimasti uguali al 2023 (controllato sulle foto, entro 1-2 cm). Colori di base: oro chiaro e carbonio.
    - **Vetri e luci fatti** (`blender/cadillac_vetri.py`, quote `cadillac_vetri.json`): parabrezza, finestrini (il destro è più grande del sinistro, come
      sull'auto vera), fari con le lampade, lama verticale, luce sul tetto, reti, scarichi, specchi, tergicristallo, antenne, gancio rosso, viti. Dalle foto
      2026: luci dietro (fila di puntini sul bordo alto delle paratie, striscia liscia sotto), bocchettone del carburante a destra, pannello dietro la porta
      liscio (via levetta e asola del 2023). Il pannello del numero è bianco: diventa rosso con le livree.
    - **Ruote, gomme e freni fatti** (`blender/cadillac_ruote.py`, `cadillac_ruote.json`): cerchi neri a cinque coppie di razze con la forcella in punta
      anche dietro (foto 2026), una coppia colorata solo sulla faccia davanti (verde davanti, rossa dietro), dado e corona, dischi in carbonio con campana,
      pinze traforate misurate sulla guida. Gomme con le scritte nostre. Il disco è dritto (nella guida era un po' storto), quello davanti 4 mm più piccolo
      di raggio: così le pinze non lo toccano. Campanatura da mettere nel gioco: .0485 davanti, .0449 dietro.
    - **Sospensioni fatte** (`blender/cadillac_sospensioni.py`, `cadillac_sospensioni.json`): bracci, tiranti, sterzo, portamozzi, semiassi, cambio,
      ammortizzatori, barra, paratia e tavola centrale del fondo (prima mancava: da sotto c'era un buco), misurati sulla guida. Portamozzi e punte dei bracci
      accostati dietro al disco (nella guida ci entravano). Tubi dei freni e soffietti dei semiassi aggiunti da noi; materiali scelti da noi (nelle foto
      non si vedono). Tolti due attacchi della coda 2023 che restavano per aria.
    - **Interni fatti** (`blender/cadillac_interni.py`, `cadillac_interni.json`, disegni `textures/cadillac-aramide.png` e `cadillac-tessuto.png`): guscio, sedile, volante,
      pannello, pedali, condotti e 70 cavi misurati sulla guida (scarti di regola sotto 0,1 mm); nostri gli schermi, le scritte, le luci, il radar, il Racelogic
      dritto fra i due schermi del cruscotto e le cinture rosse a sei punti; niente pilota, niente marchi. Il bordo destro dell'abitacolo rientra di 2 mm
      (la guida e' storta e spuntava dalla carrozzeria). Usa anche `valkyrie_interni.py` e `valkyrie_geo.py`.
    - **Livree 12 e 38 fatte, da approvare** (`blender/cadillac_livree.py`, disegni `textures/cadillac-livrea-12.png` e `-38.png`): contorni letti dalle foto 2026
      riportate sulla nostra carrozzeria e confrontati dallo stesso punto di vista. Oro chiaro, fianchi perla, nero a puntini dietro, strisce attorno al
      parabrezza, pinna e fascia rossa del muso; la 12 ha specchi, bordo della pinna e paratie rossi, la 38 specchi neri e bordi gialli. Niente marchi: ci sono
      i nomi nostri. Pinna in carbonio (sulla vera è fumé). Corrette le facce rovesciate di pinna e paratie (`cadillac_nuovi.py`). L'auto accanto (38) è nella
      raccolta `CADILLAC_38`. Si lancia dopo `cadillac_build.py`; usa `gt_livree.py`, `valkyrie_livree.py` e `genesis_livree.py`.
    - **Poi, un pezzo alla volta a comando:** versione leggera, gioco, suono; alla fine le livree IMSA 10, 40 e 31.
    - **Nel 2026 la carrozzeria è cambiata molto** (24h-lemans.com, fiawec.com): via le alette davanti e sui passaruota, forme più tonde, coda e ala più
      basse. La guida del 2023 vale per abitacolo, muso e fiancate; coda, ala e passaruota sono rifatti dalle foto 2026.
    - **Guida scelta:** «2023 Cadillac V-Series.R» di Tyler_Dave su Sketchfab (CC BY, 440.584 facce, ruote e interni; autore da citare nei Crediti), già
      scaricata. Forma 2023. Scartata «2023 - 2026» di supranakamura: forma vecchia, senza ruote. Nessuna guida libera del 2026.
    - **Foto ufficiali 2026** su fiawec.com («Lynn dreaming of it all with updated Cadillac»): tre da studio, 12 e 38. Livrea oro chiaro e nero, riga rossa sul muso,
      pannelli col numero rossi; la 12 ha specchietti e bordi di ala e pinna rossi, la 38 specchietti neri e bordi gialli. La 2027 non risulta uscita.
    - Motore (Wikipedia): LMC55R, V8 a 90° aspirato di 5,5 litri, albero a croce, massimo 8.800 giri. 7 marce. Passo 3.148, lunga 4.990, larga
      1.996 mm (waynetaylorracing.com). Suono: serve la registrazione libera di un V8 aspirato ad albero a croce.
  - **Guide per le altre (Sketchfab, 2 gennaio 2027):** BMW «2026 URD BMW M Hybrid V8» di LMP12 (CC BY, 535.279 facce). McLaren e Ford: ancora nessuna.
  - **La guida non va mai nel gioco né nel repo:** dai nomi dei materiali sembra venire dal modello di un altro gioco. Solo misure.
  - Per provare senza il suo computer: `pip install bpy` (5.3.1) funziona nel cloud.
  - Blender dal cloud: si comanda anche la finestra aperta, dalla porta 9876 del suo computer (JSON con `type` `execute`, `code`,
    `strict_json`, chiuso da un byte zero; il codice mette la risposta in `result`).
- **Da provare su `staging` (giro 6), sul telefono:** entrare e uscire più volte da Zona e Lunapark; nel Lunapark la radio si
  deve sentire anche se in Lobby suonava il jukebox; sala poker con radio, televisore e caminetto accesi: aprendo un gioco o
  riducendo l'app a icona tacciono, tornando ripartono; una partita a biliardo; Zona Operativa online in due.
- **Rilascio 1.1.40 (30 dicembre 2026, «Rilascia la 1.1.40»):** porta online anche la 1.1.38 e la 1.1.39, che erano su `main` ma non
  erano state pubblicate per due prove cadute su GitHub (la pagina dei cabinati GT su una macchina lenta; `test:ui`, parti Moto Trial e
  Golf, che non conoscevano il tetto dei 60 disegni al secondo del giro 6). Corrette le prove, i giochi erano a posto. **Prima di
  rilasciare lanciare sempre anche `test:ui`.**
  Online dalle 21:08 UTC (visto su Cloudflare). La parte 1 delle pagine era caduta la prima volta: `_prova-gt-amici.html` non ha finito in
  420 s; rifatta da GitHub senza cambiare niente è passata in 316 s. Cloudflare ha pubblicato a tempo scaduto mentre quella parte girava ancora,
  due minuti prima che passasse. Su `staging` la pagina ora si apre in una finestra piccola (un disegno costa un terzo in meno senza
  scheda video): al prossimo rilascio guardare quanto ci mette su GitHub; se resta sopra i 300 s va accorciata ancora.
- **Guida col telefono (richieste del proprietario, 30 dicembre 2026, su `main` con la 1.1.39):** joystick al posto dei tasti in Binotto GT e
  Binotto Rally, a tutto schermo e al cabinato, e in Sbinno Kart (`docs/kart.md`); «Tutto schermo» e «Menu» in alto (prima erano fuori dallo schermo); GT parte
  dall'abitacolo; Racelogic sulla plancia (`docs/binotto-gt.md`). Chiudendo un gioco nella Lobby 3D lo scorrimento in giù di
  Telegram resta spento. **Da provare** sul telefono dentro Telegram, in verticale e in orizzontale. Binotto Rally non ha
  l'abitacolo e parte dalla vista da dietro.
- **Ping pong, tasto «👁» corretto su `staging` (30 dicembre 2026):** al tavolo cambia di nuovo tra vista dall'alto e dagli occhi, come
  V, e alzandosi torna com'era; funziona anche se nella Lobby eri già «dagli occhi» (prima restava la telecamera della Lobby, dentro la
  testa). Provato col telefono simulato e dal computer. **Da provare** sul telefono dentro Telegram.
- **Vista alle macchinette corretta su `staging` (30 dicembre 2026):** chi arriva «dagli occhi» a distributori, slot, roulette, blackjack,
  air hockey, bowling e freccette vede la vista del gioco (prima restava quella della Lobby, troppo vicina o girata altrove); andando
  via torna «dagli occhi». Lì il tasto «👁» è nascosto (non serve), tranne al ping pong. Provato col telefono simulato, gioco per gioco. **Da provare** sul telefono dentro Telegram.
- **Record di Binotto GT corretti (16.28, sì del proprietario, 30 dicembre 2026), su `main` con la 1.1.38.** I tempi finivano nei record vecchi per ogni veicolo e pista; ora quelli nuovi ripartono da zero. Quelli dei giorni del
  guasto restano nelle chiavi vecchie. Chi ha già un buon tempo salvato sul telefono deve batterlo perché vada nella classifica.
- **Nitidezza automatica di Binotto GT (16.1, sì del proprietario, su `staging`):** `docs/binotto-gt.md`. **Da provare:** un giro
  dall'abitacolo sul portatile, a dettaglio Alto. Dal giro 4 la Lobby 3D usa la stessa regola
  (`public/nitidezza.js`).
- **Air hockey corretto su `staging` (sì del proprietario, 30 dicembre 2026):** il computer non blocca più il disco nel suo angolo
  (visto solo al livello della prova, mai a quello del gioco)
  (`docs/air-hockey.md`). Era anche il motivo per cui ogni tanto cadeva la sua prova.
- **Da provare su `staging` (giro 3):** da un iPhone, Lobby 3D con grafica Media o Alta: le luci delle sale, sala poker compresa,
  devono essere come prima (immagini passate da `.png` a `.webp`, provate solo in Chrome).
- **Da provare su `staging` (giro 4), sul telefono:** accendere un film, uscire dal cinema e girare per la Lobby; chiudere e riaprire
  la Lobby (il film si ferma e riprende); jukebox a volume zero dall'atrio, poi tornarci; slot e flipper guardati dopo
  essersi girati; un amico che gioca a un cabinato di guida.
- **Fatto (16.18, scelta del proprietario, 30 dicembre 2026): chi guarda un cabinato GT vede la pianta della pista coi puntini**
  (`docs/binotto-gt.md`, «Cosa vede chi guarda»). Corretto insieme: sul Nürburgring intero e sulla Nordschleife il server scartava
  le posizioni lontane più di 5 km dal traguardo. **Da provare in due:** uno corre al cabinato 1 o 2, l'altro guarda da vicino e
  da lontano.
- **Seconda verifica di Fable su `staging` (30 dicembre 2026): si può rilasciare su `main`**, nessun guasto che blocca. Corretti i punti
  minori: nitidezza che andava su e giù coi 30 fotogrammi fissi, luci delle sale richieste di nuovo se la rete cade, pista mandata ai
  cabinati col nome e non col numero, prova automatica per chi guarda, cancello che si ferma se una parte è già rossa. Lasciato
  così: chi al rilascio ha ancora aperta l'app vecchia può non vedersi sugli schermi GT finché non la riapre.
  **Prima del rilascio, a mano:** grafica Media su `staging` da computer e da iPhone dentro Telegram (atrio, sala giochi, sala poker:
  ombre morbide e colori giusti). **Al primo rilascio:** guardare quanto dura il cancello nel registro di Cloudflare (tetto 20 minuti).
- **Domande aperte dell'Area 16:** nitidezza automatica anche per il biliardo;
  confronti per sfocatura, specchietto, asfalto e riflessi; ombre della Zona sul telefono; polvere degli altri nel Rally; schermi dei
  vicini. Testo e consigli in `docs/analisi-fable.md`, 16.C.
- **Lavorare da una sessione nel cloud** (senza la cartella di Windows): `scripts/rilascio-main.mjs` vuole due cartelle vicine,
  `copilot` su `staging` e `copilot-main` su `main`: si fanno con `git worktree add`. Per provare più pagine insieme servono
  porte diverse (`PORT` in `tests/pagine.test.mjs`), al massimo due gruppi per volta. Per pesare un gioco senza scheda video:
  scena ferma, una cosa tolta alla volta, versione vecchia e nuova alternate; vale il confronto, non il numero.
- **Tutto il lavoro di Binotto GT qui sotto è su `main` con la 1.1.37** (30 dicembre 2026, su richiesta del proprietario,
  «porta tutto su main»): dove una voce dice «su `staging`, non su `main`» o «serve un altro sì» vale la situazione di prima.
  Le voci «Da provare» restano da provare, adesso sull'app vera.
- **Asfalto nuovo di Binotto GT (27 dicembre 2026, su `staging`, non su `main`):** grana fine col rilievo, macchie, rattoppi e
  gomma lungo la traiettoria, su tutte le piste, col dettaglio Medio e Alto (`docs/binotto-gt.md`, «Asfalto»). La grana
  nuova è anche su vie di fuga (vernici comprese) e corsia dei box. Provato
  nell'anteprima. **Da provare:** aspetto e soprattutto fluidità sul computer del proprietario; se scatta, Basso ha
  l'asfalto di prima. Il ramo `claude/admiring-wright-9y7n02` (stessa cosa sulla base vecchia) non serve più.
  Lavoro chiuso: aspetta solo la prova di fluidità del proprietario a dettaglio Alto. **Se scatta:** alleggerire `asfalto.js` (sei
  letture di immagini per punto: grana due volte, macchie quattro). Misure senza scheda grafica, 800×450, menu di pausa aperto:
  Basso 168 ms a fotogramma, Medio 328, Alto 367. Sono di prima che la grana nuova andasse su vie di fuga e box, e prima
  dell'asfalto nuovo Medio e Alto non erano misurati: quanto pesi l'asfalto da solo non si sa.
- **Cruscotto vivo della GT (30 dicembre 2026, su `staging`, non su `main`):** dall'abitacolo lo schermo e le dieci lucine del
  cambio mostrano i valori veri (`docs/binotto-gt.md`, «Cruscotto vivo»). Visto nell'anteprima, di giorno e di notte. **Da
  provare:** un giro dall'abitacolo sul computer del proprietario, anche in corsa. Al primo giro «scatta un po'» sul portatile:
  alleggerito di circa un quarto (`docs/binotto-gt.md`, «Movimento regolare»), da riprovare. **Da fare in futuro**, chiesto dal
  proprietario: olio, acqua, benzina e batteria, che hanno già il posto sullo schermo (ora un trattino).
- **Nome del circuito al traguardo e sulla tribuna centrale di Binotto GT (27 dicembre 2026, su `staging`, non su `main`):** su
  tutte le piste al posto di «BINOTTO GT» (`docs/binotto-gt.md`, «Nome del circuito»). Visto nell'anteprima su tutte e 23.
  Targhe sulle tribune di Fuji e Bahrain approvate dal proprietario. **Da provare su staging:** un giro a Brands Hatch.
- **Le Mans in Binotto GT (27 dicembre 2026, ponte e box approvati, su `staging`):** la prima delle piste del WEC
  mancanti (`docs/binotto-gt.md`, «Le Mans»). Da confermare: 1, 2 o 3 giri.
- **Lusail in Binotto GT (27 dicembre 2026, pista e palazzo approvati, su `staging`):** senza foto aeree, col metodo di Melbourne scelto dal
  proprietario (`docs/binotto-gt.md`, «Lusail»). Provata nell'anteprima col pilota automatico. Non su
  `main`: serve un altro sì.
- **Austin in Binotto GT (27 dicembre 2026, pista e torre rossa approvate, su `staging`):** copiata da foto a 15 cm e rilievo
  laser (`docs/binotto-gt.md`, «Austin»). Provata nell'anteprima e coi cinque veicoli in automatico.
  Non su `main`: serve un altro sì. **Da provare su staging:** un giro con la GT, soprattutto muri e cordoli (letti a occhio).
- **Fuji in Binotto GT (27 dicembre 2026, tribuna e Monte Fuji approvati, su `staging`):** copiata da foto a 20 cm e rilievo laser
  (`docs/binotto-gt.md`, «Fuji»). Provata nell'anteprima e coi cinque veicoli in automatico. Non su `main`:
  serve un altro sì. **Da provare su staging:** un giro con la GT, soprattutto muri e cordoli (letti a occhio).
- **Bahrain in Binotto GT (27 dicembre 2026, tribuna e torre approvate, su `staging`):** ultima del WEC, copiata da una foto dal satellite a
  1 m (`docs/binotto-gt.md`, «Bahrain»). Provata nell'anteprima e coi cinque veicoli in automatico. Non su `main`: serve un altro sì.
  **Da provare su staging:** un giro con la GT, soprattutto muri e cordoli (letti a occhio) e la ghiaia della curva 4.
- **Paul Ricard in Binotto GT (27 dicembre 2026, palazzo dei box e passerella approvati, su `staging`):** prima del GT World Challenge Europe,
  copiata da foto a 20 cm e rilievo laser (`docs/binotto-gt.md`, «Paul Ricard»). Provata nell'anteprima e coi cinque veicoli in automatico.
  Non su `main`: serve un altro sì. **Da provare su staging:** un giro con la GT, soprattutto muri e cordoli (letti a occhio).
- **Brands Hatch in Binotto GT (27 dicembre 2026, box con la torre rotonda e palazzo bianco approvati, su `staging`):** seconda del GT World Challenge Europe, copiata dal rilievo laser inglese
  (`docs/binotto-gt.md`, «Brands Hatch»). Provata nell'anteprima e coi cinque veicoli in automatico.
  Non su `main`: serve un altro sì. **Da provare:** un giro con la GT,
  soprattutto i cordoli (a occhio: foto libere non ce ne sono).
- **Autodromo Binotto rifatto (27 dicembre 2026, i quattro oggetti approvati, su `staging`):** la pista inventata ha salite (41 m), vie di fuga, corsia
  dei box, paese, vigne, lago e quattro oggetti in Blender (`docs/binotto-gt.md`, «Autodromo Binotto»). Tracciato uguale a prima,
  record da zero. Provata nell'anteprima e coi cinque veicoli in automatico. Non su `main`: serve un altro sì.
  **Da provare su staging:** un giro con la GT, soprattutto la discesa al tornante.
- **Misano in Binotto GT (27 dicembre 2026, box con la palazzina a punta e ponte pedonale approvati, su `staging`):** terza del GT World Challenge Europe, copiata da foto a 20 cm e rilievo laser della Regione
  Emilia-Romagna (`docs/binotto-gt.md`, «Misano»). Provata nell'anteprima e coi cinque veicoli in automatico. Non su
  `main`: serve un altro sì. **Da provare:** un
  giro con la GT, soprattutto i muri (letti a occhio).
- **Magny-Cours in Binotto GT (27 dicembre 2026, box col tetto curvo e passerella approvati, su `staging`):** quarta del GT World
  Challenge Europe, copiata da foto a 20 cm e rilievo laser dell'IGN (`docs/binotto-gt.md`, «Magny-Cours»). Provata nell'anteprima e coi
  cinque veicoli in automatico. Non su `main`: serve un altro sì. **Da provare:** un giro con la
  GT, soprattutto i muri.
- **Elenco delle piste fatte e da fare:** `docs/piste-da-fare.md`. Il mondiale endurance è finito; il proprietario ha scelto di proseguire
  col **GT World Challenge Europe**. La prossima è Zandvoort (note pronte in `docs/piste-da-fare.md`), in una
  sessione nuova. A parte: il nome del circuito al posto di «BINOTTO GT» sull'arco del traguardo e sulla tribuna centrale di
  tutte le piste, chiesto dal proprietario.
- **Fisica nuova della GT nel gioco (27 dicembre 2026, su `staging`, non su `main`):** fisica, urti, scia, suoni, effetti e
  menu di pausa (`docs/binotto-gt.md`, «Fisica da pista»). Le altre auto non cambiano. Record della GT da zero, deciso dal
  proprietario. **Da provare:** pad vero e vibrazione nella Mini App, fluidità con la sfocatura, telefono, una corsa in due
  (urti e scia).
- **Luci di Binotto GT nel gioco (27 dicembre 2026, su `staging`, non su `main`):** lampeggio dei fari, stop che pulsano con l'ABS, fari,
  tramonto e notte, dettaglio Basso, Medio e Alto (`docs/binotto-gt.md`, «GT più bella»). **Da provare:** pad vero, una corsa in due
  al buio, dentro la Lobby. Nel ramo `claude/relaxed-hypatia-gfqckf` restano solo la GT rifatta sulle foto (bocciata) e la
  pagina di prova con le auto che guidano da sole: nel gioco non ci sono.
- **Binotto GT più fluido (27 dicembre 2026, su `staging`, non su `main`):** passi uguali tra un fotogramma e l'altro, tetto a 72 a
  144 Hz, sfocatura più leggera, niente blocco appena partiti (`docs/binotto-gt.md`, «Movimento regolare»). **Da provare:** un
  giro sul computer del proprietario a 144 Hz con la grafica Alta; se scatta ancora, provare sfocatura a 0 e poi Medio.
- **Segno rosso su ogni push di staging (27 dicembre 2026):** viene da un vecchio collegamento di Cloudflare che lancia
  `wrangler preview`; quello giusto pubblica bene. Il proprietario può togliere quello vecchio dal pannello di Cloudflare.

- **Livree della GT di Binotto GT (decise dal proprietario, 30 dicembre 2026):** dodici, tutte disegnate in Blender e approvate,
  senza marchi veri: Menta 46, Azzurra 92, Binottodames 85, Argento 91, Nera 39, Arancio 11, Gialla 19 (dal 2 gennaio 2027 è 16: il 19 è della Genesis), Viola 57, Rossa col drago 25,
  Quattro elementi 75, Pennellate 38, Seb 5 (`docs/binotto-gt.md`, «Livree»).
  - **Da soli e nelle corse online, su `main` con la 1.1.41 (30 dicembre 2026):** fila di foto sotto «Auto» o nella
    stanza della corsa, solo con la GT, scelta salvata sul dispositivo; fari e cerchi del loro colore. In corsa ognuno la
    sua fino al via, **la stessa al massimo a due piloti**. Provate dal proprietario.
  - **Dalla prova del proprietario (30 dicembre 2026), su `main` con la 1.1.41:** tolta in Binotto GT e Binotto Rally la vista sullo schermo del
    cabinato; entrando in un gioco dalla Lobby il mouse si libera; la foto della Viola da lui non si vedeva (il file è
    giusto): foto e disegni che non arrivano ora si richiedono da soli. Provato dal proprietario: tutto a posto.
- **GT nuova di Binotto GT, rifatta da zero in Blender, nel gioco dal 28 dicembre 2026 con la livrea menta (`docs/binotto-gt.md`); qui sotto le note di quando era solo in Blender:** `blender/gt-nuova.blend`,
  fatta da `blender/gt_nuova_build.py` (attrezzi di prova in `blender/strumenti-gt/prova.py`). Un pezzo alla volta, **solo a
  comando del proprietario**, che guarda in Blender. Guida per i dettagli: le foto della 911 GT3 R 2026, senza loghi né marchi
  veri. **Approvati:** forma, splitter, fari, passaruota, ruote, tutto il davanti (paraurti, alette, cofano aperto, sfoghi,
  chiusure, gancio traino), il fianco (porte, specchietti, maniglie, sfogo dietro la ruota davanti, presa dietro la porta) e
  tutti i vetri, trasparenti, il tetto con lo sportello di soccorso. Dentro c'è solo una vasca grigia provvisoria. **Da fare, a suo comando:** ala, fanali dietro,
  fondo con lo sfogo dietro la ruota posteriore, abitacolo, livrea e stemma nostro; poi la versione per il gioco. Circa
  1.156.000 triangoli: il limite dei 20.000 non vale per la GT (si gioca solo da PC), quanto alleggerirla si decide lì.
- **Barriere di Binotto GT (27 dicembre 2026):** via il nastro coi pallini, ora guardrail, muretti di cemento e reti su tutte
  le 16 piste (`docs/binotto-gt.md`, «Barriere»). Posizione e urti non cambiano. Materiale preso dalla mappa solo dove lo
  dice (Nordschleife e buona parte di Montréal, pochi tratti altrove), il resto a regola. All'Eau Rouge restano i muri
  colorati copiati dalla foto. Provate nell'anteprima; su `staging` col sì del proprietario, non su `main`. **Da provare:**
  guidarci accanto, fluidità su un computer vero. Lavoro chiuso, chat archiviata. **Rilascio su `main`:** il proprietario
  vuole un commit unico alla fine, quando hanno finito anche le altre chat; non adesso.
- **Nürburgring in tre configurazioni (27 dicembre 2026): su `staging`, non su `main`.** GP, intero (GP e Nordschleife) e
  Nordschleife da sola, misurate su rilievo laser e foto aeree (`docs/binotto-gt.md`, «Nürburgring»). Provate nell'anteprima
  col pilota automatico. **Secondo giro, screenshot approvati dal proprietario:** Karussell e
  piccolo Karussell inclinati con le lastre, scritte per terra, nel campionato si sceglie quali delle tre configurazioni
  mettere. **Da provare:** guidarle davvero (fluidità su un computer vero, larghezza della strada, guardrail),
  una corsa in due, il menu della stanza. **Confermato dal proprietario:** 1, 2 o 3 giri in gara sulle due lunghe. Per la chat della
  fisica: `pista.js` ora ha `mezza` per ogni punto al posto di `LARGHEZZA / 2`.
- **Cordoli di Binotto GT (27 dicembre 2026):** rifatti su tutte e 16 le piste, in rilievo, con forma e altezza delle norme
  FIA; l'auto ci sale e si inclina, la presa è quella di prima. **Misurati sulle foto aeree su dodici piste**, coi
  colori veri (tre Nürburgring, Hockenheim, Red Bull Ring, Spa, Barcellona, Suzuka, Monza, Imola, Interlagos, Montréal); a
  Monaco, Silverstone, Melbourne e all'Autodromo Binotto (inventato) lunghezza e larghezza sono a regola: mancano foto
  adatte e libere (`docs/binotto-gt.md`, «Cordoli»). Provati nell'anteprima. **Da provare:** guidarci sopra.
- **Eau Rouge e Imola (27 dicembre 2026):** a Spa, da prima dell'Eau Rouge a dopo il Raidillon, cordoli, disegni per terra,
  prato e muri sono copiati dalla foto aerea; a Imola i cordoli interni e di entrata sono a strisce bianche e rosse
  (`docs/binotto-gt.md`, «Cordoli»). L'uscita dei box di Spa rientra dopo il
  Raidillon, come la vera. Tra pista e box c'è il muretto, che si urta. **Da provare:** guidarci, anche andando larghi sulle onde dipinte.
- **Piste vere di Binotto GT (26 dicembre 2026): su `staging` col sì del proprietario, non su `main`.** Tutte e 13:
  salite e discese, tunnel e luoghi veri, erba, ghiaia e vie di fuga, corsia dei box, numeri delle frenate, eco nel
  tunnel, Monaco stretta, traguardi e curve dai dati veri, cartelli tutti visibili (`docs/binotto-gt.md`). I record di
  quelle 13 piste ripartono da zero quando va online (deciso dal proprietario, già nel codice). **Da provare** su staging,
  insieme alla fisica nuova. Per `main` serve un altro sì.
- **Rinfrescata di air hockey e calcio balilla (26 dicembre 2026):** comandi diretti, colpo subito con la rete lenta,
  sensibilità, effetti, visuale nuova dell'hockey, scelta dei gol e 5 gettoni a chi vince in due
  (`docs/air-hockey.md`, `docs/balilla.md`). Nella 1.1.36.
  **Da provare:** mouse e sensibilità su un computer vero, in due col server vero, il
  premio, i suoni.
- **Punteggio dentro i tavoli di air hockey e calcio balilla (26 dicembre 2026), nella 1.1.36:** via quello
  a schermo, display a LED di fronte a chi gioca (`public/lobby3d/segnapunti-tavolo.js`). Provato nell'anteprima, anche
  nella Lobby vera. **Da provare:** in due col server vero.
- **Grafica dei due tavoli: resta com'è** (deciso dal proprietario, 26 dicembre 2026: «non modifichiamo più le grafiche di
  entrambi»). Non riproporla. **Il telefono non conta** (proprietario): si progetta solo per il computer.
- **Oggetti tipici delle piste di Binotto GT in Blender (27 dicembre 2026):** 16 su 16 approvati dal proprietario
  (`docs/oggetti-piste.md`, script e `.blend` in `blender/`), sul ramo `claude/hopeful-wright-ojfqyx`. Versioni leggere
  (vicino e lontano, compresse, 3 MB in tutto) pronte in `anteprima/_prova-oggetto-*.glb`, da guardare in
  `/_prova-oggetti-piste.html`. **Messi sulle piste** lo stesso giorno («Metti sulle piste»): posti e scelte in
  `docs/oggetti-piste.md`, «Sulle piste»; si guardano in `/_prova-gt-oggetti.html`. Provati nell'anteprima e nel gioco vero.
  **Da guardare dal proprietario** guidando. Su `staging` dal 27 dicembre 2026, col suo sì.

## Versioni

- `main` e `staging`: **1.1.42** (30 dicembre 2026, col sì del proprietario, «tutto ok, porta su main»): menu nuovo di Binotto GT con le
  categorie GT3, Prototipi (in arrivo) e Auto di serie, auto in grande e livree nella fila; la GT si chiama Porsche GT3. Passate in
  locale `npm test` e `test:ui`.
- Prima la **1.1.41** (30 dicembre 2026, col sì del proprietario, «tutto ok, porta su main»): dodici livree per la GT di
  Binotto GT, da soli e online (la stessa al massimo a due piloti); tolta la vista sullo schermo del cabinato in Binotto GT e Binotto
  Rally; il mouse si libera entrando in un gioco dalla Lobby. Provata su staging dal proprietario; passate in locale tutte le prove.
- Prima la **1.1.40** (30 dicembre 2026, col sì del proprietario, «Rilascia la 1.1.40»): come la 1.1.39, con le prove a posto.
- Prima la **1.1.39**, mai arrivata online (30 dicembre 2026, col sì del proprietario, «rilascia su main»): joystick anche in Sbinno Kart,
  telefono e giochi più leggeri (giro 6 dell'Area 16), radio di nuovo accesa nel Lunapark.
- Prima la **1.1.38**, mai arrivata online (30 dicembre 2026, col sì del proprietario, «Sì, rilascia la 1.1.38»): tasto «👁» e vista giusta al ping
  pong e alle macchinette, joystick sul telefono in Binotto GT e Rally, partenza dall'abitacolo con cruscotto vivo e
  Racelogic, record di Binotto GT al posto giusto, nitidezza automatica, pianta coi puntini per chi guarda i cabinati GT,
  disco dell'air hockey non più bloccato, avvio e Lobby più leggeri, cancello di pubblicazione nuovo. Prima del rilascio
  passata in locale `test:pagine`. **Le prove a mano segnate «Da provare» in «In corso» non risultavano fatte**
  (grafica Media da computer e iPhone, joystick, nitidezza sul portatile): valgono ora sull'app vera.
- Prima la **1.1.37** (30 dicembre 2026, su richiesta del proprietario, «controlla staging e porta tutto su
  main»): Binotto GT con le piste vere e quelle nuove, fisica nuova della GT, luci e notte, asfalto, barriere e cordoli
  nuovi, GT con la livrea menta. Prima del rilascio passate in locale tutte le prove, pagine nel browser comprese.
- Prima ancora la **1.1.36** (26 dicembre 2026, col sì del proprietario, «si procedi»): air hockey e calcio balilla
  rinfrescati, col punteggio solo nel tavolo. Prove di GitHub verdi, sull'app vera dal 26 dicembre alle 03:11 UTC. **Da
  provare:** la partita in due col server vero. Partite lunghe rosse per un arrotondamento nella prova (palla ferma al
  limite di 9 m/s), non nel gioco: corretta su `staging`, arriva su `main` col prossimo rilascio.
- Prima la **1.1.35** (26 dicembre 2026, col sì del proprietario, «Pubblica la 1.1.35»): Binotto GT nuovo
  della 1.1.34, mai arrivata sull'app vera, più la correzione del calcio balilla qui sotto. Prove di
  GitHub verdi (anche la parte 5) e pubblicata da Cloudflare il 26 dicembre alle 00:53 UTC. **Da guardare:** numero
  sull'app vera.
- Prima la **1.1.34** (25 dicembre 2026, col sì del proprietario dopo la sua prova su staging, «tutto ok, fai i
  controlli completi e mettilo online»): Binotto GT con cinque auto, guida e suoni nuovi, auto uguali per tutti in corsa,
  urti, posizione coi nomi, record nuovi per auto e pista (`docs/binotto-gt.md`). Controlli completi passati anche in
  locale. **Mai arrivata sull'app vera** (resta la 1.1.33): su GitHub è caduta due volte «Pagine nel browser (parte 5)»,
  impronta della Lobby con 56 pezzi in più (4344 → 4400), e Cloudflare si è fermato.
- **Corretto con la 1.1.35 (26 dicembre 2026):** non c'entrava Binotto GT. Se gli
  omini del calcio balilla (`omino.glb`) arrivavano tardi, l'unione della sala (`unisci-sale.js`) nascondeva prima i
  pezzi delle aste e `unisci.js` non li univa più: 56 disegni in più, anche per chi gioca con rete o telefono lenti. Ora
  le aste restano fuori (`userData.nonUnire`) finché gli omini non ci sono (`balilla.js`). Riprodotto ritardando il file
  di 25 s: prima 4400, ora uguale all'impronta. Forse è lo stesso guasto della 1.1.31 (non verificato).
- Prima la **1.1.33** (25 dicembre 2026, su richiesta del proprietario, «commit e push su entrambi e
  riallineamento», **senza la prova su staging**): tabellone delle freccette più grande (`docs/freccette.md`). Portato a
  mano: il lavoro nuovo su Binotto GT resta solo su `staging` («lascia sempre fuori il lavoro binottogt»), quindi niente
  `scripts/rilascio-main.mjs`, che porterebbe tutto l'albero.
- Prima la **1.1.32** (25 dicembre 2026, col sì del proprietario dopo la sua prova su staging, «tutto a posto,
  porta su main», «porta solo risiko»): Risiko con 26 mappe, da soli, sullo stesso telefono e online (`docs/risiko.md`),
  decimo tavolo nella sala tavoli con le luci rifatte. Prove di GitHub verdi e pubblicata sull'app vera (partite lunghe
  rosse, non bloccano: balilla, seme 792).
- Prima la **1.1.31** (24 dicembre 2026, col sì del proprietario, «Porta tutti e due»): jukebox con YouTube
  (`docs/jukebox.md`), Sbinno Kart da soli e online (`docs/kart.md`), parete della sala biliardo con l'«8» accanto a
  «Biliardo». **Da provare sull'app vera:** video e audio del jukebox (anche iPhone, in due), ricerca per nome; kart
  online con telefoni veri. Prove di GitHub (run 51677327044): la prima volta è caduta
  l'impronta della Lobby su una macchina lentissima (133 s di caricamento contro 65; causa precisa non trovata, in
  locale sempre uguale), rilanciata tutta verde. La prima pubblicazione di Cloudflare si è quindi fermata; ripartita
  con «Retry build» premuto dal proprietario, **pubblicata il 24 dicembre alle 22:40 UTC**. Ora la pagina smette di riprovare a 370 s, così se ricapita il
  registro dice cosa è diverso.
- Prima la **1.1.30** (19 dicembre 2026, col sì del proprietario, «porta su main», dopo le sue prove su
  staging di allenamento, mirino e bersaglio): le freccette nella Lobby 3D (`docs/freccette.md`). `main` becbd91,
  staging 1963327. Prove di GitHub ora in cinque parti per le pagine. **Da guardare:** prove di GitHub e numero
  sull'app vera; **da provare sull'app vera:** la partita online di freccette con due telefoni (non ancora provata da
  nessuno con due telefoni veri).
- Prima la **1.1.27** (19 dicembre 2026, col sì del proprietario dopo la sua prova su staging, «tutto a
  posto»): prestazioni giri 1-5 (pezzi fermi uniti, corridoi nelle porte come finestre, vetro finto con la Alta, mappe
  delle luci a 1024, calcolo finale delle luci in tutte le sale, sala bowling con le luci calcolate, meno lavoro per il
  processore), quadri di Monza in sala biliardo. `main` 1e6139c, staging c331ffd. Prove di GitHub (run 162): principali
  5m 40s, pagine parte 2 e 3 circa 4 minuti, la parte 1 ancora in corso quando guardato; partite lunghe rosse (non
  bloccano: il guasto noto del balilla). **Numero sull'app vera da guardare.**
- **Prove di GitHub da 6 a 11 minuti dalla 1.1.25-26 (19 dicembre 2026, domanda del proprietario):** dalla pagina
  Actions (Usage di ogni corsa) la parte 1 delle pagine passava da 4 a 11 minuti, le altre ferme a 4. Con la prova del
  bowling nella Lobby (1.1.26) le pagine che aspettano tutta la Lobby sono diventate quattro su tre parti: la parte 1 ne
  aveva due. **Corretto su `staging`:** quattro parti (`tests.yml`, `PARTI` in `tests/pagine.test.mjs`), una pagina
  pesante per parte. **1.1.28 su `main`** (prove verdi, 11m 31s): parti 2-4 in 2-4 minuti, ma la parte 1 ancora 11m 7s
  con una sola pagina pesante. **Causa vera:** dopo la condizione di pronto la prova aspetta la «rete ferma»
  (`networkidle`) con lo stesso limite della pagina (420 s), e nella pagina degli amici al cabinato GT Playwright non la
  segnalava mai, anche senza richieste aperte (provato): 445,7 s anche in locale. Ora al massimo 20 s
  (`tests/pagine.test.mjs`): la pagina 45 s, la parte 1 in locale 1,1 minuti. **1.1.29 su `main`, prove verdi (run
  164):** prove principali 6m 44s (ora il lavoro più lungo), pagine parte 1 3m 49s, parte 2 4m 59s, parte 3 5m 5s,
  parte 4 3m 9s: il giro torna sui 6-7 minuti.
- **Monitor del bowling che tremolavano a dentelli** (foto del proprietario dall'arco, 19 dicembre 2026): gli schermi
  stanno quasi sul davanti del monitor e da lontano si contendevano gli stessi punti; ora `polygonOffset` come i segni
  sulle piste (`sala-bowling.js`). Visti dall'arco nell'anteprima: puliti. **Da guardare dal proprietario.**
- `main` e `staging`: **1.1.26** (18 dicembre, notte, su richiesta del proprietario, «porta su main tutto», **senza la
  prova su staging**: sala bowling nella Lobby 3D col gioco da soli e da 2 a 8, anche a squadre; tiro col modo 2).
  **Prove di GitHub verdi** (run 161, 11 minuti e mezzo; le pagine in tre parti tutte passate); numero sull'app vera
  da guardare; il bowling **da provare sull'app vera**, meglio in due. La 1.1.25 sull'app vera non c'è mai arrivata:
  le sue prove erano cadute in «Pagine nel browser (parte 3)» (quale pagina non si è visto: il registro di GitHub si
  legge solo da collegati) e il cancello di Cloudflare (`deploy-gate.mjs`) l'ha fermata; arriva ora con la 1.1.26.
- Prima la **1.1.25** (18 dicembre, col sì del proprietario dopo la sua prova su staging: Binotto Rally da
  soli, online, cabinati 3 e 4 col Link e la corsa dal vivo; volume in GT e Rally; nome piccolo sopra le auto in GT;
  portale e scivolo nella Lobby 3D; cinema acceso in tutta la Lobby; quadro di Binottoland sulla parete del murale).
  Prove di GitHub e numero sull'app vera **da controllare**.
- Prima la **1.1.24** (17 dicembre: quattro quadri delle corse in sala biliardo con la targhetta «Imola '26»,
  `lobby3d.js` di nuovo sotto il tetto). Porta sull'app vera anche la **1.1.23** (17 dicembre: film del cinema solo vicino al cinema, Esc
  dalle Impostazioni torna alla Lobby 3D, tolta la chiazza sul soffitto dell'atrio, l'amministratore vede le luci come
  tutti), che era rimasta nella cartella di `main` senza push e con la prova delle misure dei file che cadeva. Prima la **1.1.22** (16 dicembre: pannello della
  porta segreta del colore del muro; app vera alla 1.1.22 vista col DevTools il 17 dicembre). Prima la **1.1.21**
  (15 dicembre, notte; prove di GitHub verdi e app vera alla 1.1.21 alle 20:17 UTC), che
  porta il pannello di amministrazione 🛠 a cruscotto (Luci, Terminale, Persone, Server), le luci a sole combinazioni
  (sei per sala, spegni/riaccendi, «Salva sul server»), il numero di versione nello splash e sull'atrio («dev» su
  staging), le lettere V, C e H che si scrivono nei campi del pannello e le prove di GitHub in parallelo. La 1.1.20 non
  è mai arrivata sull'app vera (prove ferme per tempo, sopra). Staging controllato col DevTools dal vivo (11 su 11),
  l'app vera no: **da guardare dal proprietario**. Prima la 1.1.15 (15 dicembre) portava il menu «Da solo / Online»
  nella Lobby 3D davanti ai giochi con due modi (`public/lobby3d/menu-gioco.js`) e il rilascio con un comando solo
  (`scripts/rilascio-main.mjs`), portati su `main` su richiesta del proprietario. La 1.1.14 portava Ruggine 89 col telefono in
  orizzontale e dal cabinato, il giro dei menu e il piano dello standard (`docs/menu-giochi.md`). Tutto quello che era su `staging` è su
  `main`: Ruggine 89 in più giocatori, piste nuove e sparo spento, giochi da tavolo dalla 3D senza la scheda nascosta
  (portati su `main` su richiesta del proprietario **senza la prova su staging**: vanno provati sull'app vera). Si va
  avanti col solito +1 (1.1.16…; niente zeri davanti, npm non li accetta). **Da fare
  sull'app vera:** i controlli a mano di `docs/controlli-prima-del-rilascio.md` (non fatti dalla 1.0.96; il 14
  dicembre il proprietario ha provato su staging lavagna, Lobby, simulatore e sala giochi), `/api/health` col numero
  nuovo, le voci «da provare» qui sotto.
- Prove di GitHub della 1.1.16: 8 passi su 9 passati; «Pagine nel browser» fermata dal tetto di 20 minuti del lavoro
  (nessun errore). Succede sulle macchine lente di GitHub (pagine 14 minuti invece di 9; già il 14 dicembre, due
  volte): tetto alzato a 30 minuti con la 1.1.17 (prove verdi in 23 minuti). Poi (richiesta del proprietario: «facciamo
  di meglio») le prove girano su più macchine insieme: prove principali, pagine in tre parti (`PAGINE_PARTE` in
  `tests/pagine.test.mjs`) e partite lunghe a parte; tetto di nuovo a 20 minuti per lavoro. **1.1.18 su `main`: prove
  verdi in 5 minuti e 45 secondi** (prima 16-23): Cloudflare le trova finite prima dei suoi 12 minuti di attesa.
- Uscite: 1.1.18 prove di GitHub in parallelo (5¾ minuti) · 1.1.17 tetto delle prove a 30 minuti · 1.1.16 pannello di amministrazione e luci pulite · 1.1.15 menu «Da solo / Online» nella 3D · 1.1.14 Ruggine 89 in orizzontale e dal cabinato, giro dei menu · 1.1.13 Ruggine 89 in più giocatori con piste nuove e sparo spento, giochi da tavolo dalla 3D · 1.1.12 una lavagna sola, server che rilegge molte meno righe (memoria davanti allo spazio), sala giochi con
  vetro, pannelli, ardesia, lacca e metallo veri, luci base nuove · 1.1.11 luci calcolate e materiali veri in tutte le sale (biliardo, tavoli, cinema, atrio, sala giochi),
  valori base delle luci scelti dal proprietario e pannello delle luci per l'amministratore, porta segreta senza il
  blocco alla prima entrata, poltrone del cinema con Q/E, carta da parati della sala tavoli ·
  1.1.10 air hockey e ping pong scambiati di posto in sala giochi · 1.1.6 pagina «Personaggio e pallina» col personaggio 3D vero · 1.1.5 Lobby più fluida con la Alta (programmi grafici, porte come finestre, pezzi uniti, modelli compressi,
  ritmo a 144 Hz), sala poker più realistica (luci calcolate, riflessi, materiali e vetro veri, lampadario), guardaroba
  del personaggio, ologramma in sala giochi, pannello a tessere, biliardo con regole e fisica nuove, barman ·
  1.1.4 Binotto GT con 14 piste, Link e campionato, biliardo coi tagli giusti e la pausa, stanza segreta senza
  blocchi · 1.1.3 Binotto GT e i 4 cabinati da guida · 1.1.2 quadro di Milky · 1.0.101 cuori visti da tutti · 1.0.100
  tasti «Plancia» · 1.0.99 radio zitta in sala poker · 1.0.98 sala poker, frigo delle birre · 1.0.97 resa al biliardo ·
  1.0.96 premi gioco per gioco, flipper col salva pallina una volta · 1.0.95 ping pong in due, blackjack, 10 BTN al
  giorno, riga di comando · 1.0.94 roulette, air hockey · 1.0.93 slot moderne, 100 BTN iniziali · prima: cinema,
  partite dal vivo, Birzebugia, Lunapark, Zona Operativa, analisi di Fable 1-15. Tutto su `main`.

## Risiko (24-25 dicembre 2026, giro 1, su `main` dalla 1.1.32)

Richiesta del proprietario: un Risiko come quello di yura.net con tante mappe, anche le regioni italiane, e un tavolo in
più nella sala tavoli. Tutto in `docs/risiko.md`.

- **Fatto:** 26 mappe, da soli, stesso telefono, online con la stanza sul server, decimo tavolo nella sala tavoli (file
  più vicine, mappa della gatta spostata), scheda nella pagina Giochi, avviso in bacheca.
- **Deciso dalle regole che c'erano:** serve la Lega Giochi (è un gioco della sala tavoli), niente gettoni; premio 5
  gettoni a chi vince online se si era almeno in due persone.
- **Da provare dal proprietario:** una partita intera col telefono, la partita online con due telefoni veri, il tavolo
  nuovo nella sala tavoli.
- **Schieramento** (regola del proprietario): un carro armato alla volta, a giro, poi si parte.
- **Luci della sala tavoli rifatte** coi tavoli nei posti nuovi (25 dicembre 2026): da guardare dal proprietario.

## Sbinno Kart (24 dicembre 2026, tappe 1-3: Blender, guida, gioco online)

- Richiesta del proprietario: un gioco di kart in stile Karting Superstars, prima piste e kart in Blender, poi il gioco. Tutto in `docs/kart.md`.
- **Fatto, su `main` dalla 1.1.31 (24 dicembre 2026):** kart e tre piste (Kartodromo Binotto, Porto Vecchio,
  Notte al Luna Park), guida con la derapata **approvata dal proprietario**, controller, suono di un due tempi
  simulato; gioco da soli e **online fino a 8** con urti e kart del computer, dalla pagina Giochi e dal **casco
  appeso in sala biliardo**, di fronte alle freccette (al posto del cabinato); avviso in bacheca.
- **Da provare sull'app vera**: online con telefoni veri e amici, suono, controller vero.
- **Decisi dal proprietario**: nome Sbinno Kart; kart che si urtano; fino a 8; computer nei posti vuoti a scelta di chi
  crea; gettoni come GT e Rally.

## Jukebox vero in sala biliardo (24 dicembre 2026, su `main` dalla 1.1.31)

- Fatto con YouTube, come chiesto dal proprietario: mobile e meccanismo in Blender, dischi che si muovono, schermo col
  video, scelta delle canzoni, coda, musica in tutte le sale come la radio, che tace (`docs/jukebox.md`).
- Provato nell'anteprima col server vero e un lettore finto; il lettore vero si collega e dà la durata, ma il flusso del
  video dalla sessione in cloud è bloccato. **Da provare sull'app vera:** video e audio veri, telefono (anche iPhone), due
  persone insieme.
- Su staging non c'è il segreto `YOUTUBE_API_KEY`: lì niente ricerca per nome (dischi e link sì). Al proprietario va bene
  così.
- **Deciso dal proprietario: gratis**, niente gettone. Scelte di Claude, dette al proprietario: 3 canzoni in coda a
  testa, salta e spegne chiunque nella sala.

## Binotto GT rifatto: guida, suoni, veicoli, piste (24 dicembre 2026, in corso)

- Richiesta del proprietario; `docs/binotto-gt.md`, «Guida nuova, veicoli e suoni nuovi». Guardie e ladri dopo.
- **Nel gioco vero, su `main` dalla 1.1.34** (25 dicembre 2026): guida, suoni e 5 veicoli nuovi; in corsa tutti con la stessa
  auto scelta da chi la crea, auto che si urtano, posizione coi nomi, record nuovi per veicolo e pista, cabinati. Provato
  dal proprietario su staging («tutto ok»). **I cinque veicoli sono approvati dal proprietario.** Approvati anche ruote che slittano,
  sguardo e specchietto («ora perfetto»; specchietto poi ingrandito).
- **Modelli delle cinque auto fatti in Blender e approvati** (25 dicembre 2026): nella pagina di prova coi modelli veri e la
  vista dal posto di guida; misure del furgone cambiate, guida uguale. **Da provare:** il consumo su un telefono vero.
- **Poi:** piste.

## Prestazioni di tutta la Lobby (19 dicembre 2026, in corso)

- Richiesta del proprietario: unire i pezzi che non si muovono, più fotogrammi, stabilità, calcolo finale delle luci
  in Blender. Quattro giri (`docs/prestazioni.md`, «Giro 1 del 19 dicembre 2026»): 1 misure, 2 unioni e porte senza
  cambiare l'aspetto, 3 scelte da mostrare in una pagina di prova, 4 calcolo finale in Blender.
- **Giro 1 fatto** (solo misure, gioco non toccato): pagina `anteprima/_prova-misure.html`. Trovati: corridoi del
  Lunapark e della Zona senza le porte come finestre (al ritorno dal Lunapark 2.168 disegni), vetro vero che con la
  Alta raddoppia i disegni quando è in vista, pezzi fermi da 2.147 a circa 1.320 disegni unendoli, circa 375 MB di
  immagini sulla scheda video (261 MB sono tele disegnate dal codice), 514 programmi e 10 s di preparazione con la
  Bassa. La grafica persa si riprende da sola.
- **Deciso dal proprietario (19 dicembre 2026): le luci del pannello sono quelle definitive**, si può fare il calcolo
  finale in Blender (`tutto(..., finale=True)`), dopo il giro 2.
- **Giro 2 fatto, su `staging`** (aspetto identico, `docs/prestazioni.md`, «Giro 2»): corridoi del Lunapark e della
  Zona nelle porte come finestre (ritorno dal Lunapark da 2.168 a 987 disegni), pezzi fermi uniti sala per sala
  (`public/lobby3d/unisci-sale.js`: 301 disegni in meno con la Alta, le viste pesanti dal 10 al 20% in meno), che si
  sciolgono da soli se qualcuno tocca un pezzo. Confronto delle immagini a 0 punti diversi (al massimo 31 su 230.400);
  impronta della Lobby riscritta (oggetti 4.244 → 3.946). **Da provare dal proprietario su staging:** giocare come
  sempre in tutte le sale (macchinette, cabinati, flipper, balilla, biliardo, cinema), tornare dal Lunapark, cambiare
  grafica da Bassa ad Alta a Lobby aperta; se qualcosa sembra fermo o fuori posto, dirlo.
- **Giro 3 fatto, su `staging`. Scelta del proprietario (19 dicembre 2026): vetro finto e mappe delle luci PNG a
  1024** (`docs/prestazioni.md`, «Giro 3»). Con la Alta i vetri di cabinati, slot, porta del Lunapark e vetrine
  dell'atrio non rifrangono più (disegni quasi dimezzati dove un vetro è in vista: atrio verso la sala giochi da 1.412 a
  731); mappe delle luci da 22,5 a 6,8 MB da scaricare e da 107 a 27 MB sulla scheda video. Sala poker non toccata.
  **Da guardare dal proprietario su staging con la Alta:** cabinati, slot, vetrine, e le ombre dei muri nelle sale.
- Staging provato dal proprietario dopo i giri 2 e 3: «tutto a posto» (19 dicembre 2026).
- **Giro 4 (19 dicembre 2026, su `staging`):** calcolo finale in Blender di atrio, sala giochi, biliardo, tavoli e
  cinema con le stesse forze delle luci di prima (la tinta non cambia), più raggi e il pulitore; **sala bowling con le
  luci calcolate e i riflessi al loro posto** (prima solo le luci del gioco). `docs/prestazioni.md`, «Giro 4». **Da
  guardare dal proprietario su staging con Media o Alta:** la sala bowling (piste, muri, divani), e che le altre sale
  siano come prima ma senza grana.
- **Giro 5 (19 dicembre 2026, su `staging`, `e7d53e9`): l'app vera coi DevTools di Telegram** (`docs/prestazioni.md`,
  «Giro 5»). Grafica Alta sul computer del proprietario: tutte le sale a 70-72 fps (il tetto). Col processore rallentato
  4 volte (telefono medio) trovati e corretti il ricalcolo degli stili della pagina (15% del tempo: «hidden» e barrette
  della radio riscritti a ogni fotogramma) e le porte come finestre (13%). Rimisurato sull'app vera: stili e
  impaginazione da 1.059 a 53 ms su 7 s, porte al 4,9%; poi il pannello a tessere dell'atrio rilegge la sua tela 8 volte
  al secondo invece di 30 (era il 14%).
- **Quadri delle corse in sala biliardo (19 dicembre 2026, richiesta del proprietario con la sua foto):** «Monza ’26»
  sulle targhette del primo e del terzo quadro (da sinistra guardando la porta dell'atrio), il secondo ha la sua foto
  della Ferrari hypercar da vicino (`sala-biliardo.js`, `models/quadro-corse-2.jpg`). Visto nell'anteprima.

## Freccette (19 dicembre 2026, giro 1: studio e Blender, su `staging`)

- Richiesta del proprietario con la sua foto segnata: il gioco delle freccette; prima regole, misure, distanza e
  fisica ufficiali e tutto in Blender, poi il gioco sul muro sud della sala biliardo tra l'arco del bowling e il quadro
  «Carambola», con la lavagna dei punti al posto del quadro e il quadro spostato più a destra. Tutto in
  `docs/freccette.md`.
- **Fatto:** studio (misure WDF, regole di 501, 301, Cricket, Giro dell'orologio, fisica del tiro col conto di
  esempio) e modello in `blender/freccette.blend` da `blender/freccette_build.py`. Non ancora nel gioco.
- **Terzo giro del modello, «Locale moderno»** (le cornici dorate dei primi due giri non sono piaciute; dopo la ricerca
  su come sono fatti gli angoli veri, scelta del proprietario tra mobile da pub, da gara e locale moderno): parete a
  doghe di noce con la stoffa nera e la striscia LED calda, anello di luce a 360° con tre telecamere attorno al
  bersaglio, schermo da 43 pollici automatico (i punti li scrive il gioco), insegna al neon «Freccette» sulle doghe,
  mensola col portafreccette, pedana con le viti e la misura incisa. Niente cornici né lampada a braccio. Ricerca,
  stile e pezzi in `docs/freccette.md`.
- Modello approvato dal proprietario («va bene, carica») e caricato su `staging`.
- **Regole del gioco decise** (19 dicembre 2026; `docs/freccette.md`, «Il gioco: scelte del proprietario»): 501 e 301,
  online da 2 a 8 anche a squadre, gettoni come il bowling (da solo gratis, online gratis e 5 a chi vince), da solo
  contro il computer con tre bravure più l'allenamento.
- **Pagina di prova del tiro fatta** (`docs/freccette.md`, «Il tiro: pagina di prova»):
  http://localhost:8788/_prova-freccette.html, l'angolo vero di Blender, la fisica vera del volo, il 501 da soli sullo
  schermo automatico, tre modi (1 scatto col dito, 2 tieni e lascia con la barra, 3 un tocco col mirino che gira) e i
  cursori. Provata nell'anteprima (computer e telefono finto), `test:pagine` passa.
- **Modo scelto dal proprietario: il 3, «Un tocco»** (mirino che gira a otto, un tocco per tirare; valori di partenza
  della pagina).
- **Giro 2 fatto** (`docs/freccette.md`, «Giro 2»): regole comuni a telefono e server (`public/freccette-regole.js`),
  volo (`public/freccette-volo.js`), computer con tre bravure misurate (principiante circa 33 a turno, da pub 48,
  campione 102), sala e partita online (`public/freccette-partita.js`, `server/club/freccette-hub.js`, agganciato in
  `worker.js`, premio di 5 gettoni). Pagina di prova con «Allenamento» e le tre bravure. **Da provare dal
  proprietario** nella pagina di prova (http://localhost:8788/_prova-freccette.html, ricaricare); **da confermare** le
  scelte di Claude: 40 s per freccia, comincia chi crea, chi esce perde il turno a metà.
- **Giro 3 fatto, le freccette nella Lobby 3D** (`docs/freccette.md`, «Giro 3»): angolo in sala biliardo, quadro
  «Carambola» a x 14,4, cassa d'angolo tolta, sgabello spostato, luci calcolate del biliardo rifatte; gioco alla pedana
  da soli e online. Provato nell'anteprima col server finto (`_prova-freccette-lobby.html`). **Da provare dal
  proprietario su staging**, meglio in due telefoni: allenamento, computer, partita online, che l'altro telefono veda
  le freccette e lo schermo, premio di 5 gettoni. Sull'app vera lo sgabello sud del biliardo può restare davanti al
  bersaglio (posizione salvata): basta spostarlo.
- **Prima prova del proprietario su staging** (19 dicembre 2026): «il mirino gira troppo veloce» e «non lo vedo
  nell'app». Corretti: giro dimezzato (0,22 al secondo), mirino disegnato sul bersaglio invece che sopra la pagina
  (`docs/freccette.md`, «Prima prova del proprietario»). Seconda prova: «aumenta velocità e movimento» (giro 0,32 al
  secondo, largo 34 mm) e bersaglio nero con Media e Alta (luci calcolate: ora il bersaglio ne è fuori, calcolo del
  biliardo rifatto). Terza prova sull'app (19 dicembre 2026): «funziona, ora il bersaglio si vede»; mirino a 0,32
  giri al secondo, largo 34 mm, accettato. **Resta da provare:** la partita online con due telefoni (l'altro che vede
  le freccette e lo schermo, il premio di 5 gettoni). Su `main` con la 1.1.30 (sopra, «Versioni»).

## Programma del 18 dicembre 2026 (chiesto dal proprietario la notte del 17)

1. **Corsa dal vivo sugli schermi dei cabinati del rally (3 e 4)**: fatta e su `staging` (`docs/binotto-rally.md`,
   tappa 3). Provata in `_prova-rally-amici.html` (schermo del 3 con la corsa di Carla ridisegnata, gioco vero al 4);
   GT ai cabinati 1 e 2 come prima (`_prova-gt-amici.html`, che ora preme E per Singolo invece di R).
2. **Rilascio su `main`**: fatto, **1.1.25** (sopra, «Versioni»).

## Sala bowling (18 dicembre 2026; sala e gioco su staging)

- **Il gioco nella Lobby, giro 2 (18 dicembre, notte; su `staging`).** Il proprietario non sapeva come farlo partire:
  ora al tablet di ogni pista «Gioca a bowling · pista N» apre «Da solo» (allenamento: gratis, senza record) o
  «Online» (sala d'attesa da 2 a 8, «Ognuno per sé» o 2-4 squadre a frame alterni, «Via!» di chi l'ha aperta; gratis,
  5 gettoni a chi vince, a squadre a ognuno). **Regole nuove decise dal proprietario** (al posto di «fino a 4 sulla
  stessa pista» e del gettone da soli): `docs/bowling.md`, «Il gioco» e «Il gioco nella Lobby». Tablet con «Benvenuti
  al bowling di Binottoland», tabellone sugli schermi delle piste. Provato nell'anteprima con un'amica finta
  (`_prova-bowling-lobby.html`). **Da provare dal proprietario su staging, meglio in due telefoni:** allenamento,
  partita online, a squadre, che l'altro telefono veda tirare e cadere i birilli uguali, premio di 5 gettoni.

- **Giro 1 del gioco, su `staging` (18 dicembre, notte): fisica e pagina di prova del tiro.** Fisica del gioco in
  `public/bowling-fisica.js` (motore nostro, stesso risultato al bit su telefono e server, prova
  `tests/bowling-fisica.test.mjs`: strike dalla tasca, canalina, gancio, secondo tiro). Il personaggio che prende la
  palla, fa la rincorsa, si abbassa e la lascia in `public/lobby3d/bowling-tiro.js`. **Da provare dal proprietario:**
  http://localhost:8788/_prova-bowling.html, i tre modi di tirare (1 Tieni e lascia, 2 Lancio col dito, 3 Tre tocchi)
  e i cursori (⚙), anche col dito sul telefono; **poi sceglie il modo e i valori** («Copia le scelte») e si va avanti
  con partita, turni, gettoni e schermi (`docs/bowling.md`, «Il tiro: pagina di prova» e «Giri dopo»).
- **Modo scelto dal proprietario: il 2, col tocco (18 dicembre, notte; su `staging`).** «Vai», corre da solo, un
  tocco sulla pista lascia la palla verso quel punto (forza = quanto è avanti la rincorsa); pallino dell'effetto che
  si sposta col dito; telecamera più vicina e bassa dietro la palla. Trovato e corretto: vicino ai birilli la palla
  spariva (le 40 palle sono un pezzo solo e three non lo disegnava coi caricatori alle spalle; `docs/bowling.md`,
  «Modo scelto»). Provato nell'anteprima, computer e telefono finto. **Da provare dal proprietario col dito vero**
  (http://localhost:8788/_prova-bowling.html), poi i valori dei cursori e si passa a partita, turni, gettoni e schermi.
- **Palle di marmo, vena del legno, soffitto a pannelli** (il proprietario: «non ci sono le texture di Blender su
  palle etc»): i disegni fatti coi nodi di Blender non entrano nel modello, rifatti nel codice della sala
  (`sala-bowling.js`). Visti nella pagina di prova; **da guardare dal proprietario su staging** nella Lobby.

- Richiesta del proprietario: la sala biliardo diventa «biliardo e bowling», porta ad arco sul muro di fondo verso
  una sala nuova col bowling. Fatta prima in Blender guardando la sua foto (`blender/sala-biliardo-bowling.blend`,
  solo la sala con l'arco; `blender/bowling_build.py`): 8 piste vere, divani dritti uno di fronte all'altro col
  tavolino, caricatori a rastrelliera col cofano, schermi a gruppi di tre, neon lungo le piste, muro LED, luci
  tarate sulla foto. Fisica provata con tiri simulati (`blender/bowling_fisica.py`). Tutto in `docs/bowling.md`.
- **Nella Lobby 3D su staging** (18 dicembre, sera: «adesso dobbiamo integrare su staging, avrò i controlli luce di
  questa sala pure, poi implementiamo il gioco», «includerla nel caricamento iniziale»): si entra dall'arco a destra
  della rastrelliera del biliardo; muri, urti, boiserie e luci nel codice (`public/lobby3d/sala-bowling.js`), il resto
  dal modello di Blender (`models/bowling.glb`, 220 KB); nel pannello Luci c'è «Sala bowling» con sei combinazioni;
  la sala è nel caricamento iniziale e nel giro di preparazione. Luci calcolate del biliardo rifatte (il suo muro di
  fondo è cambiato), impronta della Lobby riscritta. Provata nell'anteprima con Media e Alta.
- **Regole del gioco decise** (18 dicembre, sera; `docs/bowling.md`, «Il gioco»): 10 frame veri; da soli o a turni
  fino a 4 sulla stessa pista; 1 gettone a partita e 5 a chi supera il record di tutti, come il flipper; il tiro lo
  fa il personaggio («deve poter prendere una palla e deve correre, abbassarsi e tirare»).
- **Da fare**: luci calcolate e riflessi veri anche per la sala bowling (oggi ha solo le luci del gioco: le piste non riflettono
  birilli e muro LED come in Blender); cosa mostrano muro LED e televisori.

## Binotto Rally (17-18 dicembre 2026, su `main` dalla 1.1.25)

- Gioco di rally nostro (`docs/binotto-rally.md`), **su staging**: scheda «Binotto Rally» nella pagina Giochi
  (Singolo, gratis), 5 prove speciali col loro paesaggio, prova singola o campionato (3 o 5 prove, tempi sommati, +10 s
  quando ci si fa rimettere in strada), record di tutti per prova con 5 gettoni (come Binotto GT), trazione integrale
  75/25 che scoda (scelta del proprietario), suono col quattro cilindri. Anteprima:
  http://localhost:8788/binotto-rally/index.html. **Da provare dal proprietario su staging**, anche sul telefono vero
  (fotogrammi, tasti col dito, premio del record).
- Decisi dal proprietario: nome **Binotto Rally**, online **tutti insieme coi fantasmi**, **anche il campionato**,
  gettoni e premi **come Binotto GT**, **due cabinati per gioco** (1 e 2 GT, 3 e 4 Rally: numeri di Claude).
- **Online e cabinati 3 e 4** (17 dicembre, notte, su `staging`): stanza «Online · gratis» (tutti insieme, fantasmi,
  prova o campionato, 5 gettoni a chi vince), cabinati 3 e 4 col rally, Link tra 3 e 4 e le stesse viste di GT
  (la vista sullo schermo del cabinato poi tolta, 30 dicembre 2026), volume in Rally e GT. Collegamento comune con GT
  (`binotto-gt-link.js`). **Da provare su staging:** due telefoni in una corsa, i cabinati 3 e 4 (Singolo e Link), GT
  ai cabinati 1 e 2 come prima. Prova senza server: http://localhost:8788/_prova-rally-corsa.html. L'aspetto si
  sceglie ancora nella pagina coi cursori (http://localhost:8788/_prova-rally.html, «Copia le scelte»).
- **Binotto GT, nome sopra le auto degli altri** (richiesta del proprietario): era un cartello di 3,2 m che tra 6 e 15 m
  copriva la strada davanti; ora è piccolo e di grandezza fissa, più in alto, e sfuma tra 16 e 10 m
  (`public/binotto-gt/corsa.js`, timbri aggiornati). Provato in `_prova-gt-corsa.html`; **da guardare su staging**.

## Cinema acceso in tutta la Lobby, a bassa qualità lontano (17 dicembre 2026, sera, su `main` dalla 1.1.25)

- Il proprietario: «il cinema non deve spegnersi, passa a bassa risoluzione, se no si spegne la tv olografica». Il film
  gira di nuovo ovunque nella Lobby 3D; oltre 7 m dal cinema i canali HLS vanno al livello più leggero (`docs/cinema.md`).
  Provato nell'anteprima (film finto acceso in cinema, sala giochi e biliardo, ologramma acceso); il cambio di qualità
  con un canale vero no. **Da guardare dal proprietario su staging:** l'ologramma col film acceso stando lontano; da
  misurare quanto scarica il canale nell'atrio.

## Portale e scivolo nella Lobby 3D (17 dicembre 2026, su `main` dalla 1.1.25)

- Idea del proprietario: un portale che appare ogni 3-10 minuti in un punto a caso (pavimento o muro), entra uno solo,
  scivolo chiuso colorato, si esce da un altro portale a caso, niente premi, nessun nome né avviso. Tubo e portale
  scelti in Blender (`blender/portale-scivolo.blend`); il tuo pupazzo vero cade nel portale e cammina nel tunnel
  (largo 2,8 m) coi comandi di sempre, vista ferma dall'alto e da dietro, suoni; velocità ×4 (circa 6 s). Tutto in
  `docs/portale.md`.
- **Fatto:** il gioco (`public/portale-orario.js`, `public/lobby3d/scivolo*.js`, `server/club/club-portale.js`,
  `tests/scivolo.test.mjs`). Provato nell'anteprima (`/_prova-lobby.html?portale`): portale sul pavimento e sul muro,
  risucchio, discesa intera, spostamento sulle pareti, uscita in un altro posto, posa che torna «walk».
  **Da provare dal proprietario su staging:** aspettare un portale (o più telefoni), la discesa sul telefono, che
  l'altro telefono veda il portale chiudersi.

## Sala giochi: la stampa «Binottoland» sulla parete del murale (17 dicembre 2026, su `main` dalla 1.1.25)

- **Fatto:** il quadro col pilota, che stava dietro i cabinati di Binotto GT, è sulla parete del murale, nel punto
  segnato dal proprietario su una foto (`framedPrint` in `public/lobby3d/bacheca.js`, x -15,45, centro a 1,95 m).
  Luci calcolate della sala giochi rifatte (`node scripts/sale-luci.mjs giochi --luci-codice`): sul muro di prima
  restavano l'ombra e l'alone della lampadina («occhio all'alone ancora nel muro di prima», il proprietario).
  `--luci-codice` è nuova: calcola con le luci com'erano nel calcolo del 13 dicembre, così la tinta della sala non
  cambia (`docs/finiture-lobby.md`, «Luci calcolate nelle altre sale»). Provato nell'anteprima con Bassa e Alta.
  **Da guardare dal proprietario su staging;** il posto del quadro in `blender/sala-giochi.blend` non è aggiornato.

## Sala poker: pannello della porta del colore del muro (16 dicembre 2026, su `main` dalla 1.1.22)

- **Fatto:** da dentro la sala il pannello della porta segreta (chiusa e aperta) veniva più chiaro e grigio del muro:
  rifletteva il cielo della Lobby invece della sala. Corretto in `public/lobby3d/sala-poker.js` (`docs/poker.md`,
  «Porta invisibile anche da dentro»). Provato nell'anteprima con Bassa e Alta, porta chiusa e aperta, luci al
  massimo, basse, colorate, col fuoco. **Da guardare dal proprietario sull'app vera** (portato su `main` senza la
  prova su staging dal vivo).

## Ruggine 89 in più giocatori e piste nuove (14 dicembre 2026, su `main` dalla 1.1.13)

- **Fatto** (scelte del proprietario in `docs/ruggine-89.md`, «Scelte del proprietario»): sparo acceso o spento (corsa
  pulita) da soli e online; gara fino a 8 persone più bot (al massimo 8 auto), pista e giri a scelta, sala d'attesa
  coi «Pronto» di tutti, gratis con 5 gettoni a chi vince; «Gara · gratis» nella pagina Giochi, avviso in campanella e
  bacheca con «Entra»; piste nuove dal livello 2 (approvate nella pagina delle piste). File nuovi:
  `server/games/ruggine-server.js`, `public/ruggine-link.js`, `public/ruggine/piste.js`, `online-ui.js`,
  `tests/ruggine-runtime.test.mjs`, `anteprima/_prova-ruggine-piste.html`, `_prova-ruggine-sala.html`,
  `_prova-ruggine-gara.html`. Provato nell'anteprima (da soli con lo sparo spento; gara finta con sala, partenza,
  auto degli altri, bot, arrivo) e col server vero in `tests/ruggine-runtime.test.mjs`.
- **Da provare sull'app vera dal proprietario:** una gara in due telefoni (meglio con un bot), colpi e bidoni visti
  dall'altro, avviso in bacheca con «Entra», premio di 5 gettoni a chi vince; da soli lo sparo spento e qualche
  livello nuovo (le piste sono più grandi: la vista dall'alto le inquadra tutte?).
- Da guardare: la gara gira sul telefono di chi guida (posizioni 10 volte al secondo): se le auto degli altri
  scattano, si può aumentare il ritmo o l'anticipo in `followRemote` (`public/ruggine/main.js`).

## Menu «Da solo / Online» nella Lobby 3D (15 dicembre 2026, su `main` dalla 1.1.15)

- Il proprietario non vedeva la gara di Ruggine 89 dalla 3D: con la 1.1.14 il cabinato partiva diretto da soli. Fatto
  il menu standard nella 3D (`public/lobby3d/menu-gioco.js`, agganciato in `lobby3d.js` prima del gettone): davanti a
  un gioco con due modi «Gioca» apre «Da solo» (oro) · «Online» · «✕»; poi parte il gioco con `app.gioca`
  (`giocaModo` in `games-catalog.js`: tavoli e Golf con le scelte di base, senza le schede della 2D). Visto dal
  proprietario al cabinato di Ruggine; spariva dopo un attimo (si chiudeva quando cambiava il gioco «vicino»), corretto:
  ora si chiude solo allontanandosi di 2,5 m, con ✕ o Esc. Provato nell'anteprima: resta aperto, Online senza gettone
  apre «Nuova gara» di Ruggine, Da solo col gettone apre la corsa da soli. **Da provare dal proprietario su staging:**
  Ruggine dal cabinato, poi Moto Trial, Golf, i tavoli, F1 e Biliardo dalla 3D.
- **Metodo nuovo** (scelte del proprietario, 15 dicembre 2026, in `CLAUDE.md`): lavoro a giri, staging caricato da
  Claude senza chiedere, rilascio su `main` con `node scripts/rilascio-main.mjs` (prove lunghe fatte da GitHub dopo il
  push), meno domande (grafica e menu li decide Claude secondo gli standard).

## Pannello delle luci «Tutto, ma pulito» e «Salva sul server» (15 dicembre 2026, su `staging`)

- **Fatto** (scelta del proprietario «Tutto, ma pulito»; `docs/finiture-lobby.md`, «Pannello delle luci»): nomi in
  italiano (tabella in `pannello-luci.js`, se no tipo, colore e posto: «in alto, in fondo a destra»); tolte le righe
  senza effetto (colore nero) e i doppioni (un materiale usato in più sale era una riga per sala: resta solo quella
  che già vinceva, così l'aspetto non cambia); le cose nascoste adesso in fondo, chiuse; «👁» e il cursore fanno
  lampeggiare la cosa nella 3D con un riquadro giallo, «✨ Lampeggio: sì/no» lo spegne (richiesta del proprietario);
  aggiunte le voci di Lunapark e Zona Operativa. **«☁️ Salva sul server»** (due tocchi): i valori vanno nel server
  della Lobby (`luciBase`, `server/club/luci-lobby.js`, solo l'amministratore) e valgono subito per tutti; niente
  più copia in `luci-base.js` né commit (resta il valore di partenza se il server non ha niente). Il 💡 ora solo per
  l'amministratore vero (prima anche per chi aveva i 150 BTN della porta segreta). Provato nell'anteprima: nomi,
  lampeggio solo nel disegno (il gioco e le foto dei riflessi non lo vedono), interruttore, salvataggio, valori del
  server che arrivano a un altro telefono e il ritorno a quelli del file; impronta della Lobby uguale; prove leggere,
  `test:pagine` e la prova nuova `tests/luci-lobby.test.mjs` passate.
- **Da provare dal proprietario su staging:** aprire 🛠 → «💡 Luci», guardare i nomi sala per sala, «👁», «Salva sul server» e
  poi controllare da un altro telefono (o dopo aver ricaricato) che i valori restino.
- Da sapere: le luci del gioco hanno nella chiave la forza della prima volta che si vedono; lumini e luci della sala
  poker a volte partono a 0 e la chiave cambia (es. `luce|Sala poker|Luce|#ffd9a0|0` invece di `…|1920`): un valore
  salvato con una chiave può non valere la volta dopo. C'era già prima; da sistemare a parte se dà fastidio.
- **Pannello di amministrazione (15 dicembre 2026, sera; zone scelte dal proprietario: Luci, Terminale, Persone,
  Server).** Il tondo ora è «🛠» (`public/lobby3d/pannello-admin.js`); le luci sono la zona «💡 Luci». Terminale: la
  riga di comando dentro la finestra, anche sul telefono, Tab completa comando e @nome (suggerimenti toccabili),
  cronologia con le frecce che resta sul telefono. Persone: chi è collegato (`/chi`), saldo, premi, «📍 Vai da lui»,
  «Sblocca» (due tocchi), «+ BTN» e «+ Gettoni» che scrivono il comando nel terminale (il numero lo metti tu). Server:
  versione, ambiente, collegati, cosa è in uso (`/stato`), fotogrammi del telefono, registro, record, backup e
  annuncio a tutti (due tocchi). Solo comandi che c'erano già; il server ora rimanda anche i dati in ordine (`dati`
  di `/chi`, `/stato`, `/saldo`) e il numero del comando (`rif`). Provato in `/_prova-comando.html` (server finto
  ampliato): zone, Tab, cronologia, due tocchi, ` che apre ancora la riga in alto; prove leggere, `test:pagine`,
  `test:ui` passate. **Da provare dal proprietario su staging** (dal telefono e dal computer).
- **Cruscotto a riquadri (15 dicembre 2026, sera, scelta del proprietario tra tre proposte):** il pannello 🛠 si apre
  su quattro riquadri (Luci, Persone, Server, Terminale) coi numeri del momento e gli ultimi comandi; un tocco entra
  nella zona, «←» torna (`docs/riga-di-comando.md`). Provato in `/_prova-comando.html` sul computer e sul telefono.
  **Su `main` con la 1.1.19** (sì del proprietario; prove di GitHub verdi alle 18:42 UTC). La pubblicazione di
  staging della 1.1.19 è fallita su Cloudflare all'ultimo passo (attivare la versione: «unknown error», codice 10013,
  dopo aver caricato i file): guasto passeggero di Cloudflare, rifatta con un push nuovo. Se ricapita: «Retry build»
  nel pannello di Cloudflare o un push qualsiasi su `staging`.
- **Combinazioni di luci per sala e tasti nel terminale (15 dicembre 2026, sera, su `staging`):** nella zona Luci,
  per ogni sala, «Attuale» e tre variazioni da provare con un tocco (`docs/finiture-lobby.md`, «Combinazioni per
  sala»); si salvano per tutti solo con «Salva sul server». Corretto: nei campi del pannello (terminale, annuncio,
  @nome) V, C e H venivano presi dalla Lobby (vista, gatta, comandi) e non si scrivevano (`comandi.js`). Provati
  nell'anteprima con la tastiera vera e con la grafica Alta. **Da provare dal proprietario su staging:** le
  combinazioni sala per sala, poi scegliere e salvare quelle che piacciono.
- **Luci solo a combinazioni e numero di versione (15 dicembre 2026, tarda sera, su `staging`):** la zona Luci ha
  solo sei combinazioni per sala più «Attuale», spegni/riaccendi e «Salva sul server» (`docs/finiture-lobby.md`,
  «Solo combinazioni»). Numero di versione sempre in vista: nello splash «v1.1.19» piccolo sotto «Playground», con la
  fine allineata alla «d» (`public/index.html`, `splash/intro.css`, `intro.js`), e sul muro dell'atrio dopo
  «PLAYGROUND» (`lobby3d/atrio.js`). Tutti e due leggono `#app-version`, che aggiorna ogni rilascio
  (`scrittaVersione()` in `page-version.js`); su staging «v1.1.19 dev» (richiesta del proprietario).
  `/_prova-lobby.html?versione=1.1.19&dev` per vedere la scritta del muro nell'anteprima.
- **1.1.20 ferma alle prove di GitHub (15 dicembre 2026, sera):** cadeva solo `_prova-gt-amici` (parte 1 delle
  pagine) per tempo: sulla macchina di GitHub (4 processori, niente scheda video) la Lobby è stata pronta a 267 s e
  sedersi al cabinato non è stato in tempo entro 300 s (il 13 dicembre la Lobby ci metteva 148 s). Nessun errore.
  Limite delle tre pagine che aspettano tutta la Lobby portato a 420 s (`PESANTE` in `tests/pagine.test.mjs`,
  `_prova-lobby.html` riprova fino a 410 s). `PAGINE_SENZA_SCHEDA=1` per provare in locale senza scheda video
  (qui la Lobby è pronta a 74 s). Da guardare a parte: la Lobby su GitHub è sempre più lenta da preparare.
- **Film del cinema solo vicino al cinema, Esc dalle Impostazioni (17 dicembre 2026, su `staging` in locale, SENZA
  commit: il proprietario ha chiesto di aspettare).** Il film gira solo nel cinema o entro 5 m dalla porta, si ferma
  oltre 7 (`docs/cinema.md`); in sala giochi l'ologramma resta spento. Esc dalle Impostazioni (e informazioni,
  archivio, debug) o dalla pagina Giochi torna alla Lobby 3D (`public/club-3d.js`). Provati nell'anteprima
  (`/_prova-lobby.html?film`, `/_prova-app.html` con `window.club3dProva`).
- **Riflesso sul soffitto dell'atrio sopra la porta della sala tavoli (domanda del proprietario, 17 dicembre):** è nella
  luce calcolata in Blender, gruppo «luci della sala» (spegnendo quel gruppo sparisce; spegnendo la luce del gioco no).
  Il calcolo (`blender/sale_luci.py`) mette una lampadina di 10 cm al posto di ogni luce del gioco: la «Luce sopra il
  bancone» (x 0, alta 2,9, z -4) sta a mezzo metro dal soffitto e non ha una lampada sotto, quindi resta una chiazza
  chiara che sembra venire dal nulla. **Tolta** (il proprietario: «toglilo il riflesso che non corrisponde ad una luce
  presente e reale»): la luce è segnata `fuoriCalcolo` in `atrio.js`, `sale-luci.mjs` la salta e la luce calcolata
  dell'atrio è rifatta (`node scripts/sale-luci.mjs atrio`, 17 dicembre). Nel gioco resta per la Bassa e i pezzi mobili;
  con Media e Alta la luce calcolata della sala non la segue più (`luci-calcolate.js`). Soffitto uniforme, provato.
- **Muri e luci (17 dicembre, il proprietario: «controlla che i muri non facciano passare la luce o i riflessi»):** per
  l'amministratore il pannello delle luci teneva accese le luci di tutte le sale (`sempreAccese`, per le prove coi
  cursori): le luci di three.js passano i muri e lui vedeva in ogni sala la luce delle altre. Tolto. Come per tutti
  (luci della sala dove sei più quelle dell'atrio), spegnendo le luci delle altre sale l'immagine non cambia: con la Alta
  identica in tavoli, biliardo, sala giochi, cinema e atrio; con la Bassa cambia solo l'atrio visto dalla porta.
- **Trovato:** il pannello delle luci voleva i valori base solo con Media e Alta, ma confrontava «Bassa» con «bassa»
  e non è mai successo: i valori base valgono da sempre anche con la Bassa (quella di partenza per tutti). **Scelta
  del proprietario (15 dicembre 2026): resta così**, i valori base valgono con tutte le grafiche; tolto il controllo
  che non scattava. Con la Bassa la zona Luci non mostra
  la luce calcolata (lì non c'è).

## Menu dei giochi: giro di controllo e piano dello standard (14 dicembre 2026, notte, su `main` dalla 1.1.14)

- Richiesta del proprietario: provare i menu di tutti i giochi e fare uno standard. Giro fatto su computer e telefono
  (verticale e orizzontale) con `anteprima/_prova-menu.js`; tabella, guasti, piano e domande in `docs/menu-giochi.md`.
- Corretti: Ruggine 89 col telefono in orizzontale (tasti sotto la scheda, non si scorreva) e dal cabinato (usciva il
  foglio vecchio, ora parte subito da soli). **Scelte del proprietario fatte** (stessa notte): in `docs/menu-giochi.md`,
  «Scelte del proprietario» e «Tappe» (menu «Da solo / Online» nella 3D senza mai la 2D, nomi, gettoni a «Gioca» e
  premio 5, via «Rivincita», biliardo all'italiana da ricontrollare).

## Giochi da tavolo aperti dalla Lobby 3D (14 dicembre 2026, su `main` dalla 1.1.13)

- **Guasto segnalato dal proprietario:** entrando in un gioco da tavolo dalla 3D (Scopa e gli altri) la scheda «crea il
  tavolo» restava sotto la Lobby 3D, che si riapriva da sola dopo un attimo (dalla 2D andava bene). Causa: la 3D si
  riapre quando la Lobby è «libera», e le finestre della pagina (`.modal-backdrop`: creazione del tavolo, Golf, patta)
  non contavano. Corretto in `public/club-3d.js` (`modalOpen`). Provato nell'anteprima con
  `anteprima/_prova-tavolo.html` (app con una Scopa contro il computer finta): per tutti i 9 giochi da tavolo la
  scheda resta in vista, `Annulla` riporta nella 3D, il tavolo di Scopa si apre senza la 3D sopra. Passano
  `test:ui` e `test:table-runtime`. **Da provare sull'app vera dal proprietario** dalla sala tavoli.

## Righe lette esaurite il 14 dicembre 2026 (su `main` dalla 1.1.12)

- **Cosa è successo.** Il 14 dicembre l'app (main e staging) rispondeva «Errore interno del server»: nei log
  «Exceeded allowed rows read in Durable Objects free tier». Il piano gratuito dà 5 milioni di righe lette al giorno
  per tutto l'account (main e staging insieme), si azzera alle 00:00 UTC; quel giorno 5,62 milioni con 6.300
  richieste. **Il 14 dicembre sera il proprietario è passato a Workers Paid** (5 $ al mese, 25 miliardi di righe
  lette comprese): l'app è ripartita subito. Nello stesso momento sono comparsi anche gli abbonamenti «Observability» e
  «Images Stream Basic», che l'app non usa: da guardare nel pannello (Billing → Subscriptions) se costano e disdirli.
- **Confermato dal pannello di Cloudflare:** quasi tutte le righe lette nel blocco delle 16 (ora italiana) del 14
  dicembre, sull'oggetto della lavagna (`blackboard-spazio-libero-v1`), con un messaggio ogni ~100 ms (qualcuno che
  disegnava, ~4.000 tratti); primi errori alle 16:29. Il colpevole vero è il punto 2 qui sotto: ogni tratto contava
  tutti i tratti già sulla lavagna (con ~3.300 tratti fanno ~5,5 milioni di righe). La Lobby non aveva picchi.
- **Le cause trovate nel codice (analisi in sola lettura, poi correzioni chieste dal proprietario: «tutto quello che
  si può ridurre»).**
  1. Galleria della lavagna nella sala centrale della Lobby 3D (`public/lobby3d/lobby3d.js`, ogni 2 secondi a
     persona): la query in `server/blackboard/blackboard-server.js` leggeva e ordinava tutti i tratti di tutte le
     lavagne (migliaia di righe a richiesta, milioni in un'ora di una persona). Ora si ferma al primo tratto (1-2
     righe) e la lavagna scelta resta in memoria finché nessuno disegna: senza tratti nuovi 0 righe.
  2. Tetto dei 4.000 tratti: a ogni tratto si contavano tutti i tratti della lavagna; ora il conteggio è in memoria.
  3. Tutte le stanze (Lobby compresa): `server/core/storage-cache.js`, memoria davanti allo spazio. Una chiave già
     letta non si rilegge finché la stanza è sveglia; tavoli della Lobby, risultati, classifiche, avvisi «tocca a
     te» (`game:`, `result:`, `migrated:`, `number-connect:`, `utente:`, `queue:`, `done:`) si leggono interi una
     volta sola. Prima ogni giro della Lobby (ingressi, uscite, chat, mosse, bar, slot) rileggeva tavoli e una
     ventina di chiavi, e le classifiche rileggevano tutti i risultati di sempre.
  4. Binotto Simulator (`simulator/server.js`): lo stato resta in memoria; prima ogni richiesta (ogni 3-15 s a pagina
     aperta) rileggeva tutti i pezzi.
  Nessun allarme che gira a vuoto. Il backup del lunedì legge tutto una volta a settimana: poco.
- **Una lavagna sola, la «Sala 1» (scelta del proprietario, 14 dicembre 2026).** Solo nel server
  (`blackboard-server.js`, `onlyBoard`): «Apri una sala» porta sempre alla Sala 1, l'elenco «Sale Lavagna» mostra
  solo lei, non si elimina, le altre non si aprono e la galleria della sala centrale mostra sempre la Sala 1. Le altre lavagne non sono
  cancellate: i disegni restano nello spazio. Il tetto di 4.000 tratti resta (poi va pulita).
  Prima prova su staging (14 dicembre, sera): la lavagna si chiudeva subito. Causa probabile: la lavagna numero 1
  della tabella era stata eliminata tempo fa e la «Sala 1» dell'elenco era un'altra. Ora la lavagna che resta è
  quella che in elenco si chiama Sala 1 (`onlyBoard`), e non si può eliminare. Riprovato su staging dal
  proprietario: si apre e va tutto (lavagna, Lobby, simulatore, sala giochi); log di staging senza errori.
- **Luci base aggiornate (14 dicembre 2026 sera):** i valori del pannello delle luci incollati dal proprietario in
  `public/lobby3d/luci-base.js` (120 voci: 30 cambiate, 10 nuove, soprattutto sala giochi e sala tavoli).
- **Misure sull'app vera 1.1.22 coi DevTools (16 dicembre 2026, computer del proprietario, schermo 3440×1440,
  risoluzione 1, grafica Alta; script in `prove-devtools/misura-avvio.js`, `misura-sale.js`, `misura-rete.js`, fuori
  da git):** avvio con i file già sul telefono (501 file, 0,1 MB scaricati) Lobby pronta in meno di 9 s; i file più
  grossi sono le mappe della luce (sala giochi 7,5 + 6 MB, atrio 5 MB, cinema 4 + 3,4 MB). Fotogrammi: atrio 72 fps
  (peggior secondo 29), sala tavoli 72, cinema 45 (peggiore 34, passo al 95% 42 ms; come il 14 dicembre).
  **Finite il 17 dicembre:** sala giochi 47 fps (1.615 disegni, 1,35 milioni di triangoli: la più pesante), biliardo
  68 fps (464 disegni), atrio 61-72 secondo dove si guarda. Avvio a freddo (come dopo un rilascio, «Disable cache»):
  Lobby pronta in circa 10 s, 62 MB scaricati in 501 file; i più lenti sono alcune immagini `.svg` dai nomi lunghi
  (2-4 s l'una, da guardare: probabilmente le foto del profilo) e le mappe della luce della sala giochi. Memoria
  subito dopo l'avvio 188 MB. Rete, messaggi della Lobby in un minuto: 182 movimenti (38 KB), 29 galleria, 2 persone,
  3 saldo: in tutto circa 42 KB al minuto, poco. **Ma il canale del cinema scarica video di continuo anche stando
  fermi nell'atrio: 20 MB al minuto, circa 1,2 GB l'ora** (pezzi `.ts` da 350-960 KB; vedi sotto, «Da decidere dal
  proprietario»: tetto di qualità del lettore nella Lobby). Una volta nella notte il collegamento del cinema
  (`/api/cinema/ws`) è stato rifiutato con 503 e poi si è ricollegato da solo. Come rifarle: Telegram Desktop,
  DevTools dell'app vera (Ctrl+Maiusc+I, finestra sull'altro monitor), incollare gli script; il personaggio si muove
  dalla Console mandando W A S D alla pagina (con la tastiera vera la finestra perde il fuoco), a circa 4,6 m/s;
  i video del cinema si vedono solo nel pannello Network (non nell'elenco dei file letto dagli script).
- **fps misurati coi DevTools (14 dicembre, grafica Alta, schermo a 72 Hz):** sala tavoli e biliardo 65-72, atrio
  55-70, sala giochi di solito 50-65 ma 25-32 in fondo verso il Lunapark guardando l'entrata (1.800-2.400 disegni),
  cinema 41-49. Il calo segue i disegni; causa probabile il vetro vero (transmission) di cabinati, slot, porta del
  Lunapark e vetrine delle macchinette, che ridisegna la scena dietro. **Scelta del proprietario: lasciamo così**
  (prova con `vetri(false)` dalla Console non fatta).
- Prove: unità, tavoli, multigiocatore, simulatore, accesso, formattazione e rilascio passate; prove nuove
  `tests/storage-cache.test.mjs` e `tests/lavagna-righe.test.mjs`. **Da fare:** commit, prova su staging (dopo la
  mezzanotte UTC, quando le righe ripartono), controllare nei giorni dopo le righe lette nel pannello di Cloudflare
  (Workers → Durable Objects), poi rilascio su `main`.
- A parte, non corretto: il backup non copia la tabella SQL `chalk` della lavagna (copia solo le chiavi).

## In corso (su `main` dalla 1.1.11, non provato dal vivo: da guardare dal proprietario)

- **Blocco alla porta segreta della sala poker, trovato e corretto (13 dicembre 2026 sera, non ancora in un commit;
  `docs/prove-con-devtools.md`, riga del 13 dicembre, e `docs/poker.md`, «Luci, tende, buio e fuoco»).** Coi DevTools
  di Telegram: alla prima entrata 13,9 s fermi per 33 programmi grafici nuovi (0,4 s a cache calda: per questo «non
  sempre»); la luce del camino restava visibile anche da fuori (`applica()` in `sala-poker.js`) e a porta aperta le
  luci sforavano il tetto del pareggio (23 invece di 22; su `main` 17 invece di 16). Tolta la riga: la luce resta una
  delle 6 della sala, a forza 0 quando il camino è spento. Prove leggere passate. **Da provare su staging dal
  proprietario:** entrare la prima volta dopo il caricamento (anche con la grafica cambiata, che rifà i programmi),
  fuoco acceso e spento dentro la sala; poi su `main` dove il tetto è 16.
- **Giro di prova con la Alta su Telegram per computer (13 dicembre 2026 sera, `docs/prove-con-devtools.md`):** tutte le
  sale a 60-71 fps, i punti lenti (54-61) sono le viste attraverso due porte in fila (atrio dall'angolo del pannello
  LED, sala tavoli e cinema dal fondo verso la porta); nessun errore in Console; memoria ferma. **Da decidere dal
  proprietario:** il canale del cinema gira sempre nella Lobby a 1080p (5 Mbit/s, 489 MB in 13 minuti senza entrare al
  cinema, circa 2,2 GB l'ora sul telefono): un tetto di qualità per il lettore quando sta nella Lobby
  (`public/cinema/media.js`, per esempio 720p o la misura del riquadro). Script di misura da incollare nella Console:
  `prove-devtools/misura-fps.js` e `cronometri-gl.js` (fuori da git).
- **Realismo della sala poker nelle altre sale: fatta la sala biliardo (13 dicembre 2026; `docs/finiture-lobby.md`,
  «Luci calcolate nelle altre sale»).** Con Media e Alta: luci calcolate in Blender, riflessi al loro posto, materiali
  veri (piastrelle, stoffa, legno, feltro); Bassa come prima. Forza delle luci e dei materiali scelte dal vivo su
  Telegram dal proprietario. Tolto il pulviscolo da sala giochi, biliardo e gioco Biliardo; corrette le modanature
  che si sovrapponevano negli angoli (tutte le sale), il retro della rastrelliera e il quadro del clown. Vista che non
  salta più dopo Alt+Tab o staccando il mouse (`comandi.js`). **Da guardare dal proprietario su staging:** angoli,
  rastrelliera e quadro (cambiati dopo la prova dal vivo), Alt+Tab. Provati dal vivo dopo il caricamento (7f34611):
  71 fps, 180 programmi, tutti i 169 pezzi, Alt+Tab a posto.
- **Sala tavoli, seconda sala (13 dicembre 2026).** Luci calcolate (luce approvata dal vivo), materiali veri
  (moquette, stoffa, legno, feltro), tavoli e sedie stondati, panno e filo d'ottone con gli angoli tondi. **Da
  guardare dal proprietario su staging:** materiali, sedie e panni (cambiati di forma, non si potevano provare dalla
  console). Dopo il caricamento (053d568): muro crema intorno alla porta corretto (prendeva il legno) e poi verde;
  materiali più marcati.
- **Poltrone del cinema e materiali, sera del 13 dicembre:** due pulsanti «Entra nel cinema» (Q) e «Alzati» (E);
  Esc dal cinema 2D torna alla Lobby 3D; muri a intonaco e moquette a tinta unita; luci calcolate senza «ricalcolo»
  ricreando la Lobby. **Da provare sul computer.** Sala tavoli: carta da parati crema coi simboli dei giochi
  marroncini (`scripts/carta-giochi.mjs`). Tolti alla fonte i puntini chiari («lucciole») nelle luci calcolate di
  biliardo, tavoli e cinema (`blender/sale_luci.py`: lampadine di 4 cm, muri opachi, strisce LED sempre cercate, 1024
  campioni) e i bordi a quadretti delle immagini dei materiali (`scripts/dettagli-jpg.mjs`, JPEG coi canali separati).
  **Atrio (13 dicembre 2026 sera):** luci calcolate (`SALE_CALCOLATE.atrio`), muri a righe crema, parquet dalla foto di
  rovere (`dettaglio-parquet.jpg`), boiserie di legno vero, divani di velluto, vetro vero sulle vetrine di macchinetta,
  hot dog e popcorn (Alta), corpo della macchinetta degli hot dog in metallo satinato. Muri tra atrio e sala
  tavoli/cinema divisi in due mezzi muri; un pezzo sta nella sala del suo centro. **Pannello delle luci** (`💡`,
  `pannello-luci.js`): solo l'amministratore, dalla sera del 13 dicembre anche su `main` (scelta del proprietario);
  ogni sala coi cursori 0-100 (50 = com'è nel codice) per luce calcolata, luci del gioco, cose che brillano, immagini
  piatte, schermi speciali e cielo; «Tutto spento», «Copia i valori»; luci tutte accese passando da una sala
  all'altra. **Valori base scelti dal proprietario in `public/lobby3d/luci-base.js`** (sera del 13 dicembre, con la
  Alta): valgono per tutti con Media e Alta, Bassa come prima; dal 15 dicembre si cambiano col pannello, «Salva sul
  server» (il file resta il valore di partenza).
  Le luci della sala poker (lampadario, applique, città) sono passate dal tablet al pannello. **Calcolo finale in Blender** di tutte le sale quando
  il proprietario ha deciso le luci col pannello (`tutto(..., finale=True)`). Il pulitore di Blender (OIDN) è già in
  ogni calcolo: soffitto e muri senza grana in atrio, sala tavoli, biliardo e cinema (13 dicembre sera). Quadri di
  William, Nike e Milky coi lumini veri del gioco; macchinetta del cambio laccata; radio di legno vero. **Sala giochi**
  con le luci calcolate (sera del 13 dicembre) ed Esc dal cinema 2D che torna alla Lobby; materiali veri e vetro della sala giochi **scelti dal
  proprietario e fatti (14 dicembre 2026, su staging senza commit; da guardare dal proprietario con Media e Alta)**:
  vetro vero (Alta) su schermi dei cabinati e slot (materiale `vetro`) e ante della porta del Lunapark
  (`vetro_porta`); pavimento: resta la griglia neon viola con sotto piastrelle nere opache da 1 m, fughe sotto le
  righe (`ardesia`); muri blu notte (`#141634`): pannelli di stoffa a riquadri, tre nei 3,4 m (`pannelli`), il
  murale resta; cabinati: lacca coi segni d'uso (`lacca`), cromo spazzolato (`spazzolato`, `ruvido: 2.5`), carbonio
  a saia (`carbonio`). Immagini da `blender/sale_materiali.py` (funzioni nuove), regole in `SALE_CALCOLATE.giochi`;
  nuova opzione `ruvido` delle regole (`luci-calcolate.js`). Le forze si ritoccano lì se servono «più marcati». Tavolo e sedia nuovi della sala tavoli provati in Blender (tavolo
  tondo, sedia di velluto a guscio dalla foto del proprietario, `blender/sala_tavoli_*.py`, non nei commit): **lasciati
  stare per ora**, nel gioco restano quelli di 053d568.
- **Cinema, terza sala (13 dicembre 2026).** Luci calcolate che seguono il film, luce dello schermo sulla sala,
  riflessi vivi con la Alta, materiali veri (velluto, stoffa, moquette, pelle), fascio del proiettore coi colori del
  fotogramma. **Da guardare dal proprietario su staging** col film acceso: fascio, riflessi, materiali.
  **Prossime sale:** atrio e sala giochi (`node scripts/sale-luci.mjs <sala> --solo-pezzi`, poi il calcolo nel Blender
  aperto; ogni sala va aggiunta in `SALE_CALCOLATE`). Attenzione per l'atrio: i muri tra atrio e sala tavoli sono un
  pezzo solo con due facce, già calcolato dalla sala tavoli; un pezzo può prendere le luci di una sala sola.

## In corso (su `main` dalla 1.1.5 e 1.1.6; da sfoltire quando le prove sono fatte)

- **Air hockey e ping pong scambiati di posto (13 dicembre, nella 1.1.10).** Richiesta del proprietario: l'air
  hockey ora sta al centro della sala giochi (x -14,19, z -0,27), il ping pong dov'era l'air hockey (x -14,2, z -3,02).
  Cambiati `AH`/`PP` in `macchinette.js`, i riquadri della gatta e l'impronta della Lobby. Visto nell'anteprima: ci
  stanno tutti e due senza toccare niente. **Da provare** sull'app vera (portato su `main` senza la prova
  sull'app di prova, scelta del proprietario).

- **Pagina «Personaggio e pallina» rifatta (13 dicembre, nella 1.1.6; `docs/finiture-lobby.md`, «Guardaroba del
  personaggio»).** Due colonne, il personaggio 3D vero della Lobby con capi e colori (si gira col dito), gruppi Vestiti
  · Colori · Pallina. Provata nell'anteprima (computer e telefono finto). **Da guardare sul telefono** nell'app vera.
  Le prove di GitHub della 1.1.6 su `main` sono cadute a «Interfaccia» (`test:ui`): la prova impacchettava anche il
  personaggio 3D (non trova «three»), non conosceva `IntersectionObserver` e cercava ancora le righe «Maglietta» e
  «Pantaloncini» (ora «Maglia» e «Pantaloni»). Corretta `tests/ui-scopa.test.mjs` (13 dicembre, su `staging` e `main`).
  Poi è caduta «Pagine nel browser»: su GitHub la Lobby della 1.1.6 è pronta in 148 s contro gli 82 della 1.1.4
  (sala poker 60 s contro 32), e `_prova-gt-amici`/`_prova-gt-link` superavano i 150 s. In locale col disegno senza
  scheda video, anche con 4 processori, 1.1.4 e 1.1.6 sono pari (circa 78 s): il raddoppio si vede solo su GitHub.
  Limiti portati a 300 s (sala poker 150 s) e aggiunte a `tests/pagine.test.mjs` le misure dell'avvio della Lobby
  (fasi, file più lenti, sale preparate, tipo di disegno). Prove di nuovo verdi su `main` (bd660aa). **Causa** (misure
  di GitHub, 13 dicembre): nessun peggioramento del codice. Con lo stesso codice la Lobby è pronta in 101 s in una
  prova e in 148 s in quella prima: le macchine di GitHub cambiano molto. Lì si disegna col processore (SwiftShader, 4
  processori, senza `KHR_parallel_shader_compile`): i programmi grafici delle 8 sale si fanno uno alla volta, 6–10 s
  per sala (circa 55 s in tutto), e modelli e immagini prendono 50–80 s. Sui telefoni e sui computer con la scheda video
  la stessa Lobby è pronta in pochi secondi. Se in una prova futura i tempi salgono, le righe «fasi», «file più
  lunghi» e «sale» del registro dicono dove.

- **Lobby più leggera con la Alta (12 dicembre notte; `docs/prestazioni.md`, «Correzioni dopo il cambio a tappe» e
  «Programmi grafici e porte come finestre»).** Dopo 016d4a4: vetro vero che si compila (ab79135), sala poker leggera
  anche a porta aperta (c0ed16a), specchi senza framebuffer rifatti (a74f464), ritmo a 144 Hz e tabella misure giusta
  (ca3ab80, f2e27db), riquadri dei giochi senza sabbiera (be9dc4a). Poi, in un commit solo: sale con lo stesso numero
  di luci (luci segnaposto spente) e programmi solo per l'immagine del bagliore con la Alta (873 → 164 programmi
  nell'anteprima), porte come finestre (`portali.js`: in media 550 → 351 disegni, nessun punto diverso nell'immagine),
  foto dei riflessi della sala poker senza programmi inutili. Il «73%» chiesto dal proprietario era il riquadro della
  chat di Claude quasi pieno, non la Lobby. Misurato su Telegram per computer: 170 programmi, Lobby pronta a 6,3 s,
  niente scatti dopo l'avvio, disegni dimezzati o meno guardando verso le sale. Poi corretti la soglia delle porte
  (nell'app la telecamera partiva «sulla soglia» e non si scartava niente) e il ritmo a 144 Hz (si disegnava 90-98
  volte al secondo a passi diseguali); rimisurato dopo 72da660: 71 fotogrammi al secondo regolari, 672 disegni
  appena aperta la Lobby invece di 830. Sala poker: 72 fps verso i quadri, 46-56 inquadrando bar e lampadario; vetro
  vero a una faccia (scelta del proprietario, circa 2 ms in meno) e risoluzione che non scende più a cascata. Il
  lampadario «spento»: gocce nere col vetro vero (sono disegnate su strisce piatte), ora come nel modello e brillano
  (provato dal vivo). Poi la porta segreta come finestra: a porta aperta la sala poker scendeva a 35 fps, ora
  55-60 (provato dal vivo dalla console). Misurate dal vivo dopo 5997229: sala giochi 55-60 fps (1.445 disegni, il
  limite è il processore), biliardo 63, cinema 67-69 (`docs/prestazioni.md`). Poi (scelta del proprietario) pezzi fermi
  uniti per materiale in balilla e cabinati (`unisci.js`: sala giochi da 1.187 a 854 disegni, provato dal vivo) e
  risoluzione che scende solo se serve; poi roulette (38 → 24) e blackjack (39 → 30); le slot non guadagnano quasi
  niente e restano così. Ologramma della sala giochi muto (scelta del proprietario, `docs/finiture-lobby.md`).
  **Da guardare dal proprietario su staging:** calcio balilla, cabinati, roulette e blackjack come prima; bicchieri e bottiglie a una
  faccia, il lampadario, la sala giochi vista dalla sala poker a porta aperta.

- **Biliardo, regole e fisica (11-12 dicembre; commit 8464430, 37ddb88, dd96a99; `docs/biliardo.md`, «Controllo di
  regole e fisica» e «Effetti e sponde come nel vero»).** Birillo sotto una bilia ferma, ultima nera dello snooker,
  punti 3-5 delle regole decisi dal proprietario (non riproporli), effetti e sponde come nel vero (numero della fisica
  3). **Da provare su staging dal proprietario:** come si sentono i tiri (colpo fermo, ritorno, effetto sulle sponde,
  linea della bianca), una partita online in due; il birillo tolto quando capita.
- **Pannello a tessere sopra il divano dell'atrio (12 dicembre; non ancora in un commit; `docs/finiture-lobby.md`,
  «Pannello a tessere sopra il divano»).** Al posto del panorama: muro LED a tessere in rilievo col bordo nero, 8
  schermate a ciclo (logo, benvenuti, chi c'è, giochi con la sala, record, jackpot di tutte le slot, immagini, ora e
  data), lettere neon a blocchi, solo le informazioni in rilievo, stessa schermata per tutti (ora vera), immagini nel
  caricamento iniziale. Schermate riviste una per una e scelte dal proprietario nell'anteprima. File
  `public/lobby3d/pannello-led.js`, `atrio.js`, `anteprima/_prova-impronta.json`, timbri. **Da provare su staging sul
  telefono** (scalda? due telefoni vedono la stessa schermata?).
- **Grafica più realistica: luci calcolate in sala poker e bagliore (12 dicembre; nel commit del 12 dicembre sera, su staging; `docs/poker.md`, «Luci calcolate», e `docs/finiture-lobby.md`,
  «Grafica»).** Scelta del proprietario: la Bassa resta la Lobby di prima, le novità di luce su Media e Alta, il
  bagliore (bloom) solo su Alta. Sala poker con le luci calcolate in Blender (ombre morbide, luce che rimbalza; colori
  e intensità del tablet come prima). File: `blender/sala_poker_luci.py`, `public/lobby3d/sala-poker-luci.js`,
  `bagliore.js`, `models/sala-poker-luci.png` e `.json`, `models/sala-poker.glb` riesportato con la mappa delle luci,
  `sala-poker.js`, `lobby3d.js`, timbri e `index.html` (precarica). Prove leggere e `test:pagine` passano. **Da
  guardare dal proprietario** nell'anteprima (`/_prova-sala-poker.html`, Alta · Media · Bassa) e **sul telefono**:
  l'immagine delle luci pesa 4 MB (se è lenta da scaricare, si prova a 1024 punti, 1 MB), quanto scalda il bagliore
  con Alta. Bagliore già abbassato su richiesta del proprietario (soglia 2,2, forza 0,14, raggio 0,15).
  **Punto due, riflessi** (`docs/poker.md`, «Riflessi più veri», `public/lobby3d/sala-poker-riflessi.js`): riflessi al
  loro posto e foto a 360° a 256 punti con Media e Alta, pavimento a specchio solo con Alta. Provato nell'anteprima,
  prove leggere e `test:pagine` passano. **Da provare sul telefono con Alta** (il pavimento a specchio disegna la sala
  due volte: scalda?). Nel pavimento a specchio si vedono anche le persone dentro la sala. Riflesso vero anche nello
  specchio dietro il barman (solo Alta): con pavimento e specchio inquadrati insieme la sala si disegna tre volte.
  Corretto: le luci calcolate ora arrivano anche ai pezzi con più materiali (bancone, boiserie, caminetto, sgabelli…).
  **Punto tre** (`docs/poker.md`, «Materiali veri, vetri, televisore e città viva»): texture vere di Poly Haven
  (parquet a doghe, boiserie, velluto) e disegnate (ottone, lacca, marmo), vetri veri con Alta, luce del televisore,
  città viva con 10 cartelloni sui tetti e le pubblicità dei giochi del club, testa visibile negli specchi. Provato
  nell'anteprima, prove leggere e `test:pagine` passano (impronta: oggetti 3982, luci 31). **Da guardare dal
  proprietario:** le pubblicità (testi e nomi scelti da Claude) e i cartelloni; la luce del televisore non è stata
  vista accesa (nell'anteprima non c'è un canale). **Da provare sul telefono:** `sala-poker.glb` ora 7,8 MB.
  Da fare: poltroncine del tavolo col velluto vero (`poker.glb`). Sera: etichette col nome sulle bottiglie, testa che
  segue lo sguardo negli specchi, bordi smussati con Alta (`docs/poker.md`, «Etichette, testa negli specchi, bordi»);
  file in più `public/lobby3d/sala-poker-etichette.js`, `movimento.js`. Poi (`docs/poker.md`, «Tappeto, poltroncine,
  bottiglie piene…»): tappeto nitido con la lana, velluto vero su poltroncine e sgabelli, feltro e pelle al tavolo,
  bottiglie piene, livello giusto nei bicchieri, vetro vero, colori da film con Alta. File in più
  `blender/poker_ricostruisci.py`, `scripts/vetro-vero-glb.mjs`, `public/lobby3d/barman.js`, `models/poker.glb`
  (4,3 MB). **Da guardare dal proprietario:** colori da film e vignettatura; un sorso vero a un calice
  nell'anteprima (il livello è controllato a parte, non bevendo). Poi i personaggi con gli spigoli smussati
  (`docs/finiture-lobby.md`, «Personaggi con gli spigoli smussati»; `blender/personaggio_smussa.py`,
  `public/personaggio/models/personaggio.glb`, da 7.300 a 20.400 triangoli). **Da provare sul telefono** con tante
  persone nella Lobby. La scena «Sala poker materiali» non c'è più nel Blender aperto: chiuso senza salvare,
  `sala-giochi.blend` non toccato.
  **Guardaroba del personaggio** (`docs/finiture-lobby.md`, «Guardaroba del personaggio»): nelle Impostazioni si
  scelgono cappello, capelli, occhiali, barba, collo, maglia, pantaloni, scarpe e il colore degli accessori; gli altri
  li vedono nella Lobby e nel Lunapark. Venti personaggi a caso in `blender/personaggio_2.blend`. Provato
  nell'anteprima (capi scelti, salvataggio, impostazioni) e con `test:pagine`; **da provare sul telefono** e da
  guardare i capi dal vivo (la figurina delle Impostazioni non li mostra).
  **Sera, televisore, schermi sempre accesi, grafica Bassa di base, capelli:** il televisore della sala poker mostrava
  il canale in una striscia stretta di lato (con Media e Alta prendeva la telecamera degli specchi; `docs/poker.md`);
  film del cinema e ologramma accesi sempre con la Lobby aperta, schermi non nascosti quando non si guardano
  (`docs/cinema.md`); grafica Bassa di base per tutti (`docs/finiture-lobby.md`, «Grafica»); tolta la macchia chiara
  sulla nuca dei capelli spettinati. Analisi delle prestazioni con 8 proposte in `docs/prestazioni.md`; scelta e
  fatta la 1, **compressione dei modelli** (KTX2 + Draco, `scripts/comprimi-modelli.mjs`, `public/caricatore-3d.js`):
  sala poker da 11,2 a 3 MB, tutti i modelli sopra i 500 KB compressi; poi le proposte 2, 3 e 4 (cambio
  di grafica senza pause, fotogrammi stabili, precarico di Zona e Lunapark), la sala poker più leggera con la Alta, il
  televisore che non scivola più e il controllo dei programmi grafici rotti (lampadario sparito su Telegram per
  computer): tutto in `docs/prestazioni.md`. La console di Telegram per computer (guardata da
  Claude col «computer use») ha detto quale materiale non si montava: il vetro vero della sala poker (Alta),
  rovinato dalla copia del materiale (`sala-poker-vetri.js`, commit ab79135, `docs/poker.md`). Corretto e ricontrollato
  su staging dentro Telegram: versione nuova arrivata, nessun programma rotto, nell'atrio fotogrammi regolari
  (mediana 7 ms, il 95% sotto 14 ms, massimo 21 ms). **Da guardare dal proprietario:** lampadario e bicchieri col vetro
  vero, e gli scatti dentro la sala poker con la Alta.
  Provato nell'anteprima (televisore col canale di prova, capelli), `test:pagine`
  con l'impronta nuova. **Da provare sul telefono:** il televisore con un canale vero, quanto scalda il film sempre
  acceso.
  **Pezzi tondi più lisci** (`docs/poker.md`, «Pezzi tondi più lisci»): sgabelli, bottiglie, bicchieri e gli altri
  pezzi tondi con più lati, seduta degli sgabelli col fianco tondo; sala da 64.000 a 100.000 triangoli,
  `sala-poker.glb` ricostruito dagli script e luci ricalcolate, impronta della Lobby aggiornata (triangoli 1.778.365).
  File in più: `blender/poker_build.py`, `sala_poker_build.py`, `anteprima/_prova-impronta.json`.
  `blender/sala-poker.blend` non è stato toccato (ha ancora i pezzi con pochi lati).
- **Ologramma a 360 gradi in sala giochi (12 dicembre; commit 4db4925, su staging;
  `docs/finiture-lobby.md`, «Monitor olografico a 360 gradi»).** Cilindro di luce di 1,70 m appeso a un filo
  al centro della sala giochi, mostra il film del cinema (YouTube o film non leggibile: «NON DISPONIBILE»; cinema
  vuoto: spento). Il film ora gira anche in sala giochi (`film.js`, `docs/cinema.md`); il lettore del cinema apre i
  video prima «con permesso» (`public/cinema/lettore.js`). Provato nell'anteprima (`/_prova-olografico-sala.html`),
  `test:pagine` passa con l'impronta nuova. **Da provare su staging sul telefono:** si vede il film del cinema vero,
  un canale TV, se scalda di più (il suono sotto l'ologramma non c'è più: muto, scelta del proprietario).
- **Calcio balilla, seme 792: corretto (26 dicembre).** Rasente al palo la palla attraversava il fondo, e sul bordo
  esatto della porta il gol non era visto. Quasi 2.000 partite a caso senza più palle fuori.
- **Stanza segreta (uscita con la 1.1.4; `docs/finiture-lobby.md`, «Stanza segreta senza fermate»):** resta un blocco
  al primo cambio della porta. Se dà fastidio: provarlo su Telegram per computer coi DevTools
  (`docs/prove-con-devtools.md`). Le tre prove di Fable sul telefono: la barra arriva a «Lobby pronta», in Debug
  «programmi» non sale entrando, un minuto nell'atrio non cambia niente.
- **Sala poker, tappa 5 di 5 (`docs/poker.md`):** chiusura, dopo la prova del torneo in due.
- **Barman della sala poker (12 dicembre; commit 4db4925, su staging; `docs/poker.md`, «Consegna, ripiego e ritiro dei
  vuoti» e «Mosse del barman»).** Consegna decisa quando la bevanda è pronta (seduto al tavolo → tavolo, seduto al bar
  → bancone, in piedi → in mano), ripiego per chi se ne va (posto del torneo, se no sgabello libero), ritiro dei vuoti,
  niente scaletta (bottiglie sotto il piano), passaggi nuovi (raffredda, taglia, spreme, scorza). Scelte già fatte dal
  proprietario: non riproporle. Provato nell'anteprima con Bruno; **da far vedere al proprietario nell'anteprima**
  prima del commit, poi **da provare su staging in due**. Il modello della sala non è stato rifatto (la scaletta è
  solo nascosta nel gioco).
- **E sui divanetti del cinema (12 dicembre; nel commit del 12 dicembre sera, su staging; `public/lobby3d/comandi.js`).** Da seduti al
  cinema E fa «Entra nel cinema» (la pagina 2D), come dice il pulsante; prima faceva alzare. Sugli altri posti E fa
  ancora alzare. Provato nell'anteprima; **da provare sul computer**.
- **Mouse agganciato alla vista (12 dicembre; commit 4db4925, su staging; `public/lobby3d/comandi.js`).** Un aggancio
  rifiutato dal browser (per esempio un clic subito dopo Esc) bloccava l'aggancio per sempre e la vista si girava solo
  tenendo premuto; ora al clic dopo, passato poco più di un secondo, si riprova. **Da provare sul computer** (Telegram
  per computer e browser).
- **Quadri di William, Nike e Milky:** il proprietario aggiungerà altro, aspettare le sue richieste.
- **Quadri delle corse in sala biliardo (17 dicembre; 1.1.24; `docs/finiture-lobby.md`):** quattro foto del
  proprietario nei posti segnati da lui (una per lato dopo le applique, due ai lati della porta), con la targhetta
  «Imola '26» sotto; posti, misura più grande, altezza più bassa e scritta decisi dal proprietario guardando
  l'anteprima. **Da guardare sull'app vera.** I listelli entrano nel calcolo delle luci al prossimo giro.
- **`lobby3d.js` di nuovo sotto il tetto (17 dicembre; 1.1.24):** dal commit 8434a48 (1.1.23) era 65,2 KB, tetto
  65, e `tests/file-sizes.test.mjs` cadeva. Staccato il mobile della radio in `public/lobby3d/credenza-radio.js`:
  ora 63,4 KB, impronta uguale.
- Restano solo in locale, da non caricare senza richiesta: `blender/sala-poker.blend` (camera «inquadratura», 16 mm)
  e `blender/barman-mosse.blend`.

## Da provare sull'app vera

Tutto già su `main`. Ogni voce ha i dettagli nel suo documento. Il proprietario dice quali togliere.

**In due (o più) su due telefoni**
- Binotto GT (`docs/binotto-gt.md`): corsa coi gettoni, Link e campionato, la corsa vista da un altro telefono vicino
  al cabinato, il visore.
- Biliardo (`docs/biliardo.md`): partita online con la pausa (richiesta, «No», scadenza, ripresa), mira dal vivo,
  resa (anche a squadre).
- Torneo di poker e tablet della sala con un altro telefono (`docs/poker.md`).
- Ping pong in due, il premio di 5 gettoni col server vero (`docs/ping-pong.md`).
- Air hockey, roulette e blackjack in due.
- Partite dal vivo (`docs/partite-dal-vivo.md`, tappa 4): flipper, slot e balilla, uno gioca e l'altro guarda, gioco
  «occupato», un record al flipper visto dall'altro telefono.
- Giochi online: una gara di F1 (anche uscendo e rientrando), Biliardo, Golf (chiuso da chi l'ha creato: l'ospite non
  vede «Chiudi»), Moto Trial, Pong online; uscire con Indietro e con «Esci».
- Cuori di William, Nike e Milky visti dall'altro telefono.

**Sul telefono**
- Binotto GT: giocare al cabinato (tasti, calore con Lobby e gioco insieme), audio sull'altoparlante, posto
  dell'orologio; su Telegram per computer a schermo intero tempo e settori.
- Tasti «Plancia» (`docs/tasti.md`, elenco in «5.1bis Fatto»): Lobby camminando in verticale e in orizzontale, «✕ Esci»
  seduto e ai giochi, bar, flipper e balilla col «?», Lunapark, Zona a schermo intero.
- Grafica della Lobby Bassa: quanto scalda e i fotogrammi (`docs/finiture-lobby.md`, «Grafica»).
- Radio che riparte da sola riaprendo l'app (iPhone e Android, `docs/radio.md`).
- Regalo di 10 BTN al giorno con la finestra di ringraziamento (`docs/gettoni.md`).
- Flipper (`docs/gettoni.md`): pallina persa subito dopo il lancio torna una volta sola con «Pallina salvata!»;
  classifiche vuote dopo il rilascio. Acquedotto!: premio una volta sola per gettone. Moto Trial da soli dal circuito 1
  al 10 (tempo e 10 gettoni).
- Balilla: rialzi ai lati delle porte (palla ferma vicino alle porte, `docs/balilla.md`).
- Cinema nella Lobby: volume che cambia avvicinandosi, film che riparte dopo un blocco, niente video finché non ci si
  avvicina.
- Slot moderne al neon: da ferma lo schermo si ridisegna 7 volte al secondo (scalda?).

**Dal computer**
- Comandi nuovi della riga di comando (`docs/riga-di-comando.md`). **Da controllare:** il segreto `SECURITY_ADMIN_ID`
  anche nel Worker di staging.
- Prove col DevTools di Telegram (`docs/prove-con-devtools.md`): restano la 6 (giochi a pagina intera) e la 7 (telefono
  finto).

## Da guardare o decidere

**Scelte di Claude da confermare**
- Binotto GT: un premio del record al giorno per pista.
- Biliardo: tre piccole regole della pausa (`docs/biliardo.md`).
- Blackjack: le regole decise da Claude (`docs/blackjack.md`); **da decidere** la scritta BINOTTOLAND sul panno.
- Poker: le scelte in `docs/poker.md`.
- Riga di comando: parole e risposte dei comandi aggiunti.
- Lunapark: aiuole e palme all'ingresso (`docs/lunapark.md`).

**Piccole cose notate**
- Binotto GT: da dietro le teste dei piloti coprono gli schermi dei cabinati (bassi nel modello).
- Sala giochi: chi gioca a ping pong dal lato ovest sta vicino ai posti dei cabinati.
- Ping pong: come si vede il braccio che va verso la pallina (soprattutto il rovescio); il blocco del mouse vero nella
  mini app. Da proporre: una mossa in Blender per le palline corte.
- Al ritorno dal Lunapark la Lobby scatta per circa 1,7 s (rifà la preparazione delle luci).
- Plancia, punto 5.2 da fare: il tasto Indietro di Telegram dentro la Lobby 3D (`docs/tasti.md`).
- Quadri: la radio e il cambia-gettoni nel posto nuovo si usano ancora?
- **`lobby3d.js` è vicino al tetto di 65 KB** di `tests/file-sizes.test.mjs` (65,8 KB su 66,5): le aggiunte vanno in un
  modulo.

## Da provare quando capita

Cose arrivate su `main` senza una prova mirata; nessuna è un guasto noto. Il proprietario dice quali togliere.

- **Sul telefono:** Lunapark (6 MB da scaricare: quanto ci mette, scalda?), mappa del deserto della Zona (750.000
  triangoli: scalda, scatta?), F1 «Contro l'IA» con 7 bot (i bot ci mettono troppo a pensare?).
- **Da ascoltare:** fusa e miagolio di Birzebugia (sintetizzati, forse da rifare); suoni del Lunapark.
- **Da guardare:** in Zona le braccia e le altre armi mirando (vista solo la pistola), la lente del Ruggito, il mouse
  libero al bordo della finestra con due monitor; Forza 4 vero sul tavolo 3D visto da un'altra persona.

## Rimandato

- **Binotto GT, pezzi in Blender** (proprietario, 26 dicembre 2026: «molto dopo», in una sessione unica, a lavoro delle
  piste chiuso): non le piste intere, ma i pezzi che si riconoscono (Wing di Silverstone, podio di Monza, ruota di
  Suzuka, tribune e box).
- Zona Operativa: richieste del proprietario (più armi a terra, da dove arriva uno sparo, audio migliore) in
  `docs/zona-operativa.md`, «Richieste del proprietario ancora da fare».
- Sala tavoli: la partita vera anche sugli altri tavoli dopo Forza 4 (Scacchi, Dama, carte, Scarabeo, Battaglia
  navale), uno alla volta (`docs/finiture-lobby.md`).
- Premi del Binotto Simulator che non arrivano alla Lobby (`docs/gettoni.md`).
- Moto Trial: tempo minimo in proporzione al circuito (analisi 13.7). Prova nel server vero della rivincita di Pong e
  del collegamento senza gettoni; le quattro prove sul server vero nel «Da fare» di `docs/gettoni.md`.
- Lunapark: tappa 3 dei suoni, musica unica (`docs/lunapark.md`).
- Labyrinth (15.2): se in Archivio compaiono righe «Partita N · Checkmate!» che non si aprono, sono vecchie spedizioni:
  si tolgono con una correzione piccola in `server/lobby/lobby-hub.js`.
- Lobby 3D, meno oggetti disegnati (analisi 3.4 e 3.5): solo se il telefono scalda; prima guardare Debug → «Misure
  della Lobby 3D».
- Analisi 4.11, i due casi del 5 birilli: quello dei birilli abbattuti dal pallino mosso dalla propria bilia è deciso
  (contano, 12 dicembre); l'altro (birilli prima dell'avversaria) da controllare in `docs/biliardo.md`.
- Balilla: rifare in `blender/tavolo-balilla.blend` i rialzi ai lati delle porte (oggi li disegna il codice sopra il
  modello, che ha ancora quelli d'angolo vecchi; `docs/balilla.md`). Da fare con Blender aperto.
- Il vecchio Birzebugia realistico in Blender è fermo (`docs/gatto.md`, in fondo).
- Solo su questo computer: in `public/` restano pagine `_prova-*` di lavori vecchi, fuori da git (anche
  `_prova-regalo.html`); le copie di `_prova-lobby.html` e `_prova-app.html` sono superate da quelle in `anteprima/` e
  si possono cancellare.

## Da ricordare

- Le prove nuove girano su GitHub solo quando si carica su `main` (su staging l'azione «Test» non parte). Se un passo
  fallisce solo lì, il nome del file si legge nel log del passo su GitHub (lo guarda il proprietario). Dopo un push su
  `main` l'app vera cambia numero in circa 5 minuti.
- Su `main` si porta l'albero intero di staging in un colpo (`docs/pulizia-codice.md`, «Staging e main»), dopo la
  prova su staging e l'ok; prima controllare che le correzioni fatte solo su `main` ci siano anche su staging.
- Lo spazio dei dati della Lobby di staging è diverso da quello vero: le cose «una volta sola» (azzeramenti, regali)
  succedono una volta su staging e una su `main`.

## Decisioni già prese (non riproporre)

**In generale**

- Nomi unici: «Impostazioni» e «Lavagna», non «Settings» e «Blackboard».
- Tolti per scelta: Labyrinth, il flipper a pagina intera, lo Sprint di F1, Cluedo.
- Una lavagna sola, la 1 (14 dicembre 2026): niente lavagne nuove; le vecchie non si aprono più ma non sono cancellate.
- Costi e limiti di Cloudflare non interessano: l'app la usano al massimo 7-8 persone.
- Niente qualità automatica per i telefoni lenti.
- Per ora poche analisi nuove.
- Avvisi dei giochi nella campanella, non nella chat (dalla 1.0.30). Nella Lobby 3D stanno sulla bacheca: aperta
  con «Apri», ogni avviso ha il suo tasto (Entra, Riprendi…), come nella campanella (dalla 1.0.44).
- Staging: commit e push li fa Claude da solo a ogni giro pronto e provato; `main`: push solo col sì del
  proprietario, un sì per rilascio (15 dicembre 2026; prima si chiedeva anche per staging).
- Le informazioni di lavoro su Binottoland stanno solo qui nel repo (`CLAUDE.md`, questo file, i documenti dei
  giochi), non nelle note di Claude.
- Pagine di prova in git nella cartella `anteprima/`, fuori da `public/`.
- Tasti a schermo: «Plancia» e stile «Scuro e oro», solo dove c'è il personaggio (Lobby 3D, sala poker, Lunapark);
  scelte in `docs/tasti.md`.

**Soldi, gettoni e premi** (tutto in `docs/gettoni.md`, `docs/slot.md`)

- Roulette: europea con uno zero, pagamenti veri (97,3%), fiches 1-5-10-25, al massimo 100 a giro, 6 posti, fiches
  comprate al tavolo (1 BTN = 5 fiches, anche coi gettoni), vincite nella pila, alzandosi tornano BTN e gettoni,
  da soli «Lancia», in due o più 20 secondi; tavolo come le foto, panno verde, tappeto, poltrone girevoli (`docs/roulette.md`).
- Slot moderne: tre cabinati diversi coi loro temi, regole del genere «libro», puntata 1 · 2 · 5 · 10 gettoni,
  jackpot per macchina con 5 del simbolo più alto su una linea, niente raddoppio; minigiochi col simbolo bonus sui
  rulli 1, 3 e 5: Pitstop giro di pista a tappe, Deserto vasi della tomba, Forziere ruota del timone (`docs/slot.md`).
- Le vincite delle slot, jackpot compreso, restano nel vassoio della slot; i gettoni in giro vanno bene così (slot al
  95%, nessun tetto ai premi; si guarda più avanti se i saldi salgono troppo). **Dal 5 dicembre 2026 il jackpot di tutte le
  slot parte da 50 BTN** (prima 5): le slot restituiscono circa il 103%, le altre vincite restano uguali (scelta del
  proprietario).
- Premi gioco per gioco, record di tutti (vince chi lo supera anche di 1 punto), 1 gettone all'apertura, finali da 10
  gettoni, flipper con 5 palline e salva pallina una volta per pallina: tutto in `docs/gettoni.md`, «Pagare e vincere
  gioco per gioco». Il gettone coi record conta il primo punteggio mandato.
- Balilla: un gettone a partita, niente premi; tempi minimi Ruggine 89 30 s, Pong col computer 20 s (cambiabili).
- Gettoniera della Zona con già 3 ingressi pagati: il gettone resta a te.
- Sala poker: il pannello «🛠 Valori base» resta, i valori li cambia l'amministratore (niente valori fissi nel codice);
  luci, caminetto, tende, luci della città e «Impostazioni base» solo l'amministratore (`docs/poker.md`).

**F1 on paper!**

- In gara tutti scelgono la mossa insieme e si aspetta l'ultimo; sulla linea di partenza ci si mette a turno.
- La pista è approvata se sulla linea verde c'è posto per tutte le auto affiancate; non conta la larghezza.
- Niente colline, niente replay a fine gara, niente doppio tocco per muovere, niente griglia di partenza sfalsata.
- Niente avviso Telegram «tocca a te»: si gioca insieme, con il minuto per mossa.
- Bot in tutti e tre i modi (Contro l'IA, Stesso telefono, online), piloti più bot al massimo 8 auto; online li sceglie
  chi crea e li cambia in sala d'attesa, i posti liberi restano vuoti al via; guidano come l'IA di oggi.
- Due marchi distinti: «Binotto Corsa Competizione» (uno sponsor tra gli altri) e «Binottoland». Mai foto di
  persone come loghi.

**Calcio balilla** (tutto in `docs/balilla.md`)

- La pallina esce con Spazio dal computer o con un tocco al centro dal telefono, chiunque sia seduto.
- I punti contano solo da due giocatori in su; il punteggio non si azzera a mano.
- La taratura sul telefono (ingranaggio con i quattro cursori) resta.

**Lobby 3D**

- Stile A «Circolo italiano anni '60» per pareti e finiture; i mobili della sala tavoli invece sono moderni.
- Modanature lunghe fatte in codice, oggetti singoli in Blender.
- Gli oggetti li sposta il proprietario in `blender/sala-giochi.blend`; Claude riporta le posizioni nel codice.
- Sala cinema: scelte in `docs/finiture-lobby.md`, «Sala cinema».
- Radio del bancone: una sola per Lobby 3D e Lunapark, uguale dappertutto (niente distanza dalle casse), spenta solo al
  cinema e in sala poker, con un volume solo a passi dell'1% (`docs/radio.md`).
- Precaricamento dei moduli: resta per tutti, anche per chi usa la Lobby classica (Area 15, D1).
- Macchinette (caffè e snack, carrello dei popcorn, hot dog): tutto quello che succede si vede da tutti, e una
  macchinetta la usa una persona alla volta (`docs/macchinetta.md`). Si può uscire mentre prepara: finisce e tiene
  il prodotto finché chi ha ordinato è nel club, e chiunque lo può ritirare. Sul computer si mangia e si beve con la F.
- Partite degli altri dal vivo (`docs/partite-dal-vivo.md`): suoni del flipper anche per chi guarda, più piano; la
  partita del flipper si vede solo a circa 9 m dal tavolo; il vassoio della slot resta privato. Gioco occupato: un
  altro non può giocare (flipper uno per tavolo, slot una per macchina, balilla due per lato, cabinati e Pong pieni).
- Porta del Lunapark: da fuori si apre solo col pulsante. Sala della sicurezza: stanza vuota con la porta invisibile,
  tasto solo all'admin (`docs/sala-sicurezza.md`). Porta segreta della sala poker dietro la roulette, per
  l'amministratore e chi ha almeno 150 BTN.
- Birzebugia: G5 e G13 dell'analisi restano così; `blender/birzebugia.blend` (il vecchio realistico) mai su GitHub
  (`docs/gatto.md`).

**Altri giochi**

- Acquedotto!: suono dell'acqua rilassante, pochissime bolle, niente fruscio; acqua trasparente e fluida.
- Biliardo: regole ufficiali; fisica sempre uguale su tutti i dispositivi (niente `sin`, `cos`, `exp` in
  `physics.js`). Online la mira di chi tira si vede dal vivo da tutti: stecca, linea, forza ed effetto, 12 volte al
  secondo. Punti 3, 4 e 5 del controllo delle regole decisi il 12 dicembre (`docs/biliardo.md`).
- Ping pong: solo in due, niente computer; da soli si palleggia (`docs/ping-pong.md`).
- Binotto GT: Singolo gratis col record di tutti per pista, 14 piste, Link tra i cabinati, gara singola o campionato
  coi punti F1; auto fatta nel codice, non in Blender (`docs/binotto-gt.md`).
- Ruggine 89: piste create dal codice; Blender eventualmente solo per i modelli. È un gioco originale. Gara in più
  giocatori, sparo spento e piste nuove: scelte del 14 dicembre 2026 in `docs/ruggine-89.md`.
- Zona Operativa: tutte le scelte (nome, modalità, 8 persone più bot, 5 minuti, armi a terra, 4 armi più coltello,
  deserto, low-poly, comandi, menù) stanno in `docs/zona-operativa.md`. Niente di Counter-Strike, nemmeno la pianta
  delle sue mappe.
- Lunapark: regola per il codice **fisica accurata**; tutte le scelte in `docs/lunapark.md`.
