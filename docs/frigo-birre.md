# Distributore delle birre (Lobby 3D)

Nell'atrio, accanto alla macchinetta caffè e snack. Si sceglie la birra con un tasto grande, si paga 1 BTN, la
lattina cade nel vano in basso, si prende e si beve. Il nome del file è rimasto «frigo» dalla prima idea (frigo a
vetrina); il proprietario ha scelto poi il distributore a tasti.

## Scelte del proprietario (8 dicembre 2026)

- **Forma:** distributore a tasti, **piccolo da muro**: 0,7 × 0,5 × 1,6 m (larghezza, profondità, altezza).
- **Colori:** grafite e arancio, come la macchinetta caffè e snack (righe luminose arancio sul davanti).
- **Insegna:** «BIRRA GELATA», lettere bianche su arancio, una lattina disegnata per lato.
- **Birre (nomi inventati, niente marchi veri):** **Bionda del Box** (lattina oro), **Rossa Pit Stop** (rossa),
  **Scura Bandiera a Scacchi** (nera con la riga a scacchi).
- **Prezzo:** 1 BTN la lattina, come le altre cose da bere (`FOOD_PRICE.birre` in `server/club/club-wallet.js`).
- **Uso:** «Usa · Birre (E)», la visuale va davanti al distributore; **tre tasti grandi**, uno per birra, con la
  lattina, il nome e «1 BTN»; un tocco sceglie e paga, il display dice la birra, la lattina cade nel vano e rimbalza,
  lo sportello si apre un poco e il display dice «PRONTO!». Si tocca la lattina per prenderla. Senza BTN il display
  dice «SALDO · serve 1 BTN» e suona l'errore.
- **Dopo:** la lattina va nella **mano sinistra**, come la Binotto Cola; «pssst» quando si apre (presa dal vano),
  **4 sorsi** con la F («Bevi · Rossa Pit Stop»), poi sparisce. Con la sinistra già piena (cola o birra) il
  distributore non si usa. Seduti al cinema sta nel portabicchiere del divanetto, come la cola.
- **Posto:** scelto dal proprietario in `blender/sala-giochi.blend` (oggetto «Distributore birre (sagoma)»): x 5,244,
  z 5,72, girato verso l'atrio, contro la parete del cinema col dietro a 3 cm dal muro, a sinistra della macchinetta
  caffè e snack. Per fargli posto il proprietario ha spostato anche la **macchinetta caffè e snack** (x da 6,15 a
  6,19, `VEND` in `lobby3d.js`) e il **divano dal lato del biliardo** (x da 3,6 a 3,285, `sofaX` in `bacheca.js`,
  ombra in `atrio.js`).
- Già deciso per tutte le macchinette (`docs/macchinetta.md`): una persona alla volta, e gli altri vedono tutto.

## Modello

`blender/frigo-birre.blend`, costruito da `blender/frigo_birre_build.py` (pezzo per pezzo: `costruisci(['corpo'])`
rifà solo quel pezzo, `controlla()` cerca facce nulle, bordi aperti e facce a meno di 0,3 mm) →
`public/lobby3d/models/frigo-birre.glb` (76 KB, 996 triangoli). Davanti verso -Y in Blender (+z in three), base a
terra, centro in x e y. Pezzi:

- `corpo` (cassa grafite con gli spigoli tondi e la bocca del vano scavata con un taglio booleano), `zoccolo`,
  `pannello` (cornice nera dei comandi), `display` e `insegna` (faccia davanti con UV da 0 a 1, le disegna il gioco),
  `lettore` (per pagare, fessura arancio), `luci` (righe arancio);
- `tasto_bionda`, `tasto_rossa`, `tasto_scura`: 17 × 40 cm, faccia davanti con UV da 0 a 1 (lattina, nome, prezzo
  disegnati dal gioco), origine dietro, si premono verso il distributore;
- `sportello`: plastica scura trasparente, cerniera in alto (origine), si apre verso l'interno;
- `lattina`: 33 cl, 6,6 × 11,5 cm, origine al centro, etichetta con UV da 0 a 1 attorno; nel file sta coricata nel vano.

Materiali `fb_*`; il gioco cambia `fb_tasto`, `fb_display`, `fb_insegna`, `fb_lattina_etichetta`, `fb_arancio_luce`,
`fb_sportello`.

## Codice

- `public/lobby3d/birre.js`: `createBirre` (stati scegli, scende, pronto; tasti, display, lattina che cade, sportello),
  `makeHeldBirra` (lattina in mano, quattro sorsi), `BIRRE_AT` (il posto), le tre birre e le loro etichette.
- `public/lobby3d/macchinette.js`: posto, urto, punto «Birre», visuale (in `slotCam`), aggiornamento (in
  `modernUpdate`), tocchi, lattina nella mano sinistra, quello che vedono gli altri (macchinetta in uso e lattina in
  mano, `peerDrink`).
- Server: `birre` in `MACHINES` e lattine `birra-b`, `birra-r`, `birra-s` in `heldDrink`
  (`server/club/club-machines.js`); prezzo in `FOOD_PRICE` (`club-wallet.js`), pagamento col messaggio `wallet-pay`
  (`m: 'birre'`).
- Suoni `lattina` (cade e rimbalza) e `pssst` in `public/personaggio/suoni-monete.js`.
- Mappa della gatta rimisurata nell'atrio (x da 1,5 a 7, z da 3,5 a 6,2), impronta della Lobby rifatta (29 oggetti e
  996 triangoli in più, il punto «Birre», l'urto del distributore, divano e macchinetta spostati).

## Prove

- `tests/club-wallet.test.mjs`: 1 BTN la lattina, il saldo scende, senza BTN non si compra.
- `tests/birre.test.mjs`: lattina in mano che passa agli altri, una persona alla volta, i nomi delle birre.
- Provato in Chrome senza finestra nella Lobby dell'anteprima: si entra con E, il tasto della Rossa paga e il saldo
  scende da 2 a 1, la lattina cade, si prende e va nella mano sinistra, quattro sorsi con la F; a saldo zero il
  display dice «SALDO · serve 1 BTN», niente pagamento e niente lattina. Nessun errore nella pagina.

## Da fare

- Da provare dal telefono dentro Telegram (tocchi sui tasti e sulla lattina) e in due: l'altro vede la birra che
  scende e la lattina in mano?
