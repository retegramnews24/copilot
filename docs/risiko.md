# Risiko

Gioco da tavolo di conquista, ispirato al Risiko di yura.net (Domination): **tante mappe**, non solo il mondo.
Richiesta del proprietario del 24 dicembre 2026. Si gioca da soli contro il computer, sullo stesso telefono o online.

## Le mappe (26)

- **Mondo:** Mondo (42 territori), Europa (48), Impero romano (41), Stati Uniti (45).
- **Italia:** Italia (56 territori in regioni e zone), Province (107).
- **Regioni:** tutte e 20, coi territori fatti dei comuni veri (Lomellina, Val di Noto, Gallura…).

I confini sono quelli veri: ISTAT per l'Italia (pacchetto npm `confini-istat`, CC-BY 3.0, da citare: è scritto nelle
regole del gioco) e Natural Earth per il resto (pubblico dominio). Quanti giocatori: da 2 a 8, almeno 5 territori a
testa (`maxGiocatori`), quindi 3 in Valle d'Aosta e 8 in Sicilia.

**Aggiungere o cambiare una mappa.** Le definizioni sono in `scripts/risiko/regioni.mjs` (regioni e Italia: zona →
«Nome=Comune», col comune si trova il territorio attorno) e `scripts/risiko/mondo.mjs`. Il costruttore è
`scripts/risiko/mappe.mjs`: gli servono, fuori dal repo, `mapshaper`, `d3-geo`, `polylabel`, `topojson-client` e
`shapefile`, i confini ISTAT e il file `ne_10m_admin_1_states_provinces` di Natural Earth:

    node scripts/risiko/mappe.mjs <cartella dei pacchetti> <confini-istat/geojson> <ne_10m_….shp> [mappa …]

Scrive `public/risiko/mappe.js` (nomi, zone, vicini, armate in più: lo legge anche il server) e
`public/risiko/forme/<mappa>.json` (le figure, solo per il telefono). Vicini di terra dai confini veri; le rotte di mare
si scrivono a mano nella definizione.

## Regole

- Turno: **rinforzi** (territori / 3, almeno 3, più le armate delle zone intere), **attacco** quanti se ne vuole,
  **uno spostamento** tra confinanti che chiude il turno.
- Dadi: 3 contro 3 (o contro 2, a scelta); a parità vince chi difende. «Un lancio» o «Fino in fondo».
- Una carta per turno se si è conquistato qualcosa. Tris fissi come nella scatola italiana (cannoni 4, fanti 6,
  cavalieri 8, tutti diversi 10, jolly 12; 2 armate in più su un territorio tuo raffigurato), crescenti, o senza carte.
  Con 5 carte si deve giocare.
- Si vince in tre modi, a scelta: **obiettivo segreto** (zone, territori o un colore da eliminare, fatti sulla mappa),
  **conquista** del 60, 80 o 100% (in due il 60 diventa 80, se no dura due giri), **capitali** (tieni la tua e prendi
  metà di quelle in gioco).
- **Schieramento** (regola del proprietario, 24 dicembre 2026): i territori si danno a caso, poi ognuno mette **un carro
  armato alla volta, a giro**; quando sono tutti sulla mappa si parte. Un tocco sul territorio basta. Il tasto «Metti da
  soli i N che restano» è facoltativo. Online: 40 secondi per carro, poi i suoi li mette tutti il computer.
- Computer: facile, medio, difficile (il difficile vince circa 7 partite su 10 contro due medi).

## Online

- Chi crea sceglie mappa, persone (da 2), computer e regole. La bacheca lo dice («ha aperto Risiko · sala 3 · Sicilia ·
  cerca 2 giocatori»); nel menu del gioco, «Online» mostra le sale che aspettano.
- A sala piena si comincia da soli; chi ha creato può cominciare prima, i posti vuoti restano vuoti.
- **Lega Giochi, niente gettoni:** Risiko sta nella sala tavoli, quindi vale la regola già decisa (`docs/gettoni.md`):
  con l'iscrizione alla Lega si gioca senza limiti. Il premio è lo stesso, 5 gettoni a chi vince online, **solo se si
  era almeno in due persone** (contro i soli computer niente premio) e non a chi ha abbandonato.
- 2 minuti e mezzo per ogni mossa, poi il turno lo finisce il computer; subito se manchi da un minuto o hai abbandonato.
  Se non guarda più nessuno la partita si ferma e dopo 30 minuti si chiude senza vincitori.
- Dadi, carte e obiettivi li tiene il server: a ogni telefono arriva solo quello che può vedere (`vista`).

## Nella Lobby 3D

Decimo tavolo della sala tavoli (richiesta del proprietario, 24 dicembre 2026), da solo in fondo al centro sotto la
locandina: tabellone aperto (con la piega) con tutto il mondo e la scritta RISIKO, carri armati dei quattro colori, dadi e mazzo (`public/lobby3d/table-risiko.js`, tutto dal
codice). Per fargli posto le file sono passate da 3,55 a 2,8 m l'una dall'altra (prima fila a z -8): spostati anche i
tavoli nella mappa della gatta e rifatto il calcolo delle luci della sala.

## Codice e prove

| Cosa | Dove |
| --- | --- |
| Regole (telefono e server) | `public/risiko/regole.js` |
| Computer | `public/risiko/ia.js` |
| Mappa sullo schermo (SVG, pizzico, rotella) | `public/risiko/mappa-vista.js` |
| Pagina, menu, plancia | `public/risiko/index.html`, `main.js`, `risiko.css`, `suoni.js` |
| Collegamento all'app (messaggi `ris:`) | `public/risiko-link.js` |
| Stanza online (oggetto `risiko:<stanza>`) | `server/games/risiko-server.js` |

La partita da soli si salva sul telefono e si riprende dal menu. Prove: `tests/risiko.test.mjs` (mappe, regole, partite
dei computer, segreti, stanza) e `tests/risiko-runtime.test.js` (server vero, in `test:table-runtime`). Pagina di prova:
`anteprima/_prova-risiko.html`, due telefoni affiancati con la stanza vera.
