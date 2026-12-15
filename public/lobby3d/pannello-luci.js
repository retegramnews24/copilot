// Pannello delle luci (13 dicembre 2026, il proprietario: «un tasto che mi porta a un'interfaccia coi controlli luce di
// quella sala, cursori da 0 a 100 che si muovono anche di 1 alla volta, tutte le cose che brillano»). Solo per
// l'amministratore vero (app.me().security, non chi ha i BTN per la porta segreta) e per le pagine di prova
// dell'anteprima. Dal 15 dicembre 2026 è la zona «Luci» del pannello di amministrazione (pannello-admin.js, il tondo
// «🛠» a destra): si apre sulla sala dove sei (o su un'altra).
// Per ogni sala:
// - luce calcolata (le sale fatte in Blender, luci-calcolate.js): faretti, luci della sala, LED e lumini, schermo;
// - sala poker: lampadario e applique (uguali per tutti, come prima nel tablet) e le luci della città;
// - luci del gioco (three.js) della sala, raggruppate per tipo, colore e forza;
// - cose che brillano (materiali che fanno luce da soli: colore pieno o «emissive»);
// - immagini piatte (quadri e schermi disegnati senza luce: si vedono accesi anche al buio).
// Ogni cursore va da 0 a 100: 50 è com'è nel codice, 0 spento, 100 quattro volte (la forza va col quadrato, così i
// passi piccoli contano di più vicino allo spento).
// «Tutto, ma pulito» (15 dicembre 2026, scelta del proprietario): nomi in italiano (tabella qui sotto, se no tipo,
// colore e posto nella sala), niente righe senza effetto (colore nero) né doppioni (un materiale usato in più sale
// era una riga per sala: ora una sola, quella che già vinceva, così l'aspetto resta uguale), le cose nascoste adesso
// in fondo e chiuse; toccando un cursore la cosa comandata lampeggia (si spegne col tasto «Lampeggio»), «👁» la
// fa lampeggiare quando vuoi.
// Valori base: quelli salvati sul server dall'amministratore («Salva sul server», chiave luciBase,
// server/club/luci-lobby.js), che arrivano a tutti con l'elenco della Lobby; se il server non ha niente valgono quelli
// di luci-base.js. Valgono con tutte le grafiche (la luce calcolata solo con Media e Alta). Quello che l'amministratore cambia resta sul suo telefono
// (localStorage) finché non lo salva sul server o lo rimette al valore base.
import * as THREE from 'three';
import { regoleSale } from './luci-calcolate.js?v=c84c6c7fd3';
import { LUCI_BASE } from './luci-base.js?v=f620806d87';

const CHIAVE = 'binottoland-pannello-luci';
const CHIAVE_LAMPO = 'binottoland-pannello-luci-lampeggio';
const PROVA = location.pathname.includes('/_prova');
const CALCOLATE = {
  Lobby: 'atrio',
  'Sala biliardo': 'biliardo',
  'Sala tavoli': 'tavoli',
  'Sala cinema': 'cinema',
  'Sala giochi': 'giochi'
};
const GRUPPI = [
  'Faretti dei tavoli',
  'Luci della sala',
  'Strisce LED, lumini e cose che brillano',
  'Luce dello schermo'
];
// ---- combinazioni di luci per sala (15 dicembre 2026, il proprietario: «teniamo buono tutto, studia come sono i
// valori adesso e proponimi delle alternative di combinazione di luci per stanza») ----
// Ogni combinazione moltiplica la forza di ogni gruppo della sala partendo dai valori base di adesso (server o
// luci-base.js), così «Attuale» resta quella scelta e le altre sono variazioni. Gruppi: luce calcolata (faretti, sala,
// led, schermo), luci del gioco (luci), cose che brillano (brilla), immagini piatte (piatte). Un gruppo che manca vale
// 1 (resta com'è). Si provano sul telefono dell'amministratore; per tutti solo con «Salva sul server».
const COMBINAZIONI = {
  Lobby: [
    [
      'Accoglienza calda',
      'luce della sala più bassa, lampade e insegne più calde e accese',
      { sala: 0.7, led: 1.2, luci: 0.8, brilla: 1.2 }
    ],
    [
      'Giorno pieno',
      'tutto più chiaro, come di pomeriggio',
      { sala: 1.6, faretti: 1.3, led: 1.1, luci: 1.3, piatte: 1.1 }
    ],
    [
      'Sera da club',
      'sala in penombra, risaltano lampade, neon e insegne',
      { sala: 0.4, faretti: 1.2, led: 1.5, luci: 0.6, brilla: 1.5, piatte: 1.1 }
    ]
  ],
  'Sala giochi': [
    [
      'Arcade al neon',
      'sala più scura, neon, cabinati e schermi che spiccano',
      { sala: 0.35, faretti: 0.8, led: 1.4, luci: 1.3, brilla: 1.5, piatte: 1.2 }
    ],
    ['Più morbida', 'la stessa sala con meno luce bianca addosso', { sala: 0.6, faretti: 0.8, brilla: 1.1 }],
    [
      'Anni Ottanta',
      'quasi buio: la luce viene solo da neon, cabinati e slot',
      { sala: 0.15, faretti: 0.5, led: 1.6, luci: 1.5, brilla: 1.8, piatte: 1.4 }
    ]
  ],
  'Sala biliardo': [
    [
      'Solo il tavolo',
      'luce sul panno, il resto in penombra',
      { sala: 0.35, faretti: 1.5, led: 0.8, luci: 0.5 }
    ],
    [
      'Club inglese',
      'calda e raccolta, applique e insegne più accese',
      { sala: 0.7, faretti: 1.1, led: 1.2, luci: 0.9, brilla: 1.3 }
    ],
    ['Piena luce', 'tutta la sala chiara', { sala: 1.6, faretti: 1.2, luci: 1.4 }]
  ],
  'Sala tavoli': [
    [
      'Partita a carte',
      'luce sui tavoli, sala più bassa',
      { sala: 0.5, faretti: 1.4, led: 1.1, luci: 0.8, brilla: 1.1 }
    ],
    [
      'Salotto caldo',
      "più lampade e applique, meno luce dall'alto",
      { sala: 0.8, led: 1.3, luci: 0.9, brilla: 1.3 }
    ],
    ['Piena luce', 'tutta la sala chiara', { sala: 1.8, faretti: 1.2, luci: 1.4 }]
  ],
  'Sala cinema': [
    [
      'Film in corso',
      'sala quasi buia, restano gradini e corridoio',
      { sala: 0.15, led: 1.2, schermo: 1.3, luci: 0.3 }
    ],
    [
      'Prima del film',
      'penombra calda, gradini e applique accesi',
      { sala: 0.6, led: 1.3, luci: 0.7, brilla: 1.2 }
    ],
    ['Intervallo', 'luci in sala accese, si vede tutto', { sala: 2.5, schermo: 0.8 }]
  ],
  'Sala poker': [
    ['Serata al tavolo', 'luci più basse e calde, lampade più accese', { luci: 0.7, brilla: 1.2 }],
    ['Fuoco e candele', 'quasi solo il caminetto e le lampade', { luci: 0.4, brilla: 1.5 }],
    ['Luce piena', 'tutta la sala chiara', { luci: 1.6 }]
  ]
};
const GRUPPO_CALCOLATO = ['faretti', 'sala', 'led', 'schermo'];
// il gruppo di una chiave del pannello
const gruppoDi = k =>
  k.startsWith('calcolata|')
    ? GRUPPO_CALCOLATO[Number(k.split('|')[2])]
    : { luce: 'luci', brilla: 'brilla', piatta: 'piatte' }[k.split('|')[0]];
const STANZE = [
  'Lobby',
  'Sala giochi',
  'Sala biliardo',
  'Sala tavoli',
  'Sala cinema',
  'Sala poker',
  'Lunapark',
  'Zona operativa'
];
const NOME_STANZA = { Lobby: 'Atrio', Lunapark: 'Corridoio del Lunapark' };
const nomeStanza = s => NOME_STANZA[s] || s;
const forza = v => (v / 50) ** 2;
const PREFISSI = /^(luce|brilla|piatta|speciale|generale|calcolata)\|/;

// ---- i nomi ----
// 1. voci conosciute, per chiave (le chiavi restano quelle di prima: i valori già scelti non cambiano)
const PER_CHIAVE = [
  ['luce|Lobby|Luce|#ffe0b3|700', 'Lampadario lato sala giochi: luce'],
  ['luce|Lobby|Luce|#ffe1ba|700', 'Lampadario lato sala biliardo: luce'],
  ['luce|Lobby|Luce|#ffd39b|400', 'Luce sopra il bancone'],
  ['luce|Lobby|Luce|#ffae5a|35', 'Lumini dei quadri: luce'],
  ['brilla|Lobby|senza nome|#ffcf8a', 'Lampadari: paralumi'],
  ['brilla|Lobby|senza nome|#ffffff', 'Lampadari: lampadine (e logo a terra)'],
  ['brilla|Lobby|senza nome|#9affdf', 'Neon sopra la porta della sala biliardo'],
  ['brilla|Lobby|senza nome|#74fdff', 'Neon sopra la porta della sala giochi'],
  ['brilla|Lobby|senza nome|#fff39f', 'Neon sopra la porta della sala tavoli'],
  ['brilla|Lobby|senza nome|#fffab1', 'Neon sopra la porta del cinema'],
  ['speciale|Lobby|senza nome', 'Macchinetta caffè e snack: effetti'],
  ['piatta|Lobby|display|#ffffff', 'Display della macchina degli hot dog e del cambio'],
  ['brilla|Sala cinema|tasto|#3a8cff', 'Divanetti: striscia luminosa blu'],
  [
    /^brilla\|Sala (biliardo|giochi|tavoli|cinema)\|senza nome\|#fff84c$/,
    "Neon sopra la porta verso l'atrio"
  ],
  [/^piatta\|[^|]+\|senza nome\|#ffffff$/, 'Insegne, quadri e scritte'],
  [/^piatta\|[^|]+\|senza nome\|#211b18$/, 'Ombre finte sul pavimento'],
  [/^brilla\|[^|]+\|senza nome\|#ffe081$/, 'Strisce LED del corridoio del cinema'],
  ['brilla|Sala cinema|senza nome|#ffd677', 'Luci dei gradini'],
  ['piatta|Sala cinema|senza nome|#ededed', 'Schermo del cinema'],
  ['luce|Sala cinema|Luce|#ffb782|240', 'Luce di sala, vicino alla porta'],
  ['luce|Sala cinema|Luce|#bac9f0|280', 'Luce di sala, verso lo schermo'],
  ['brilla|Sala giochi|senza nome|#fffbc3', 'Luce sopra il quadro Binottoland'],
  ['brilla|Sala biliardo|senza nome|#fffbc3', 'Luce sopra il quadro Corsa Competizione'],
  ['luce|Sala biliardo|Faretto|#fff2df|1400', 'Faretti sopra il biliardo'],
  ['brilla|Sala biliardo|senza nome|#ff4cff', 'Insegna al neon ad anelli: anello rosa'],
  ['brilla|Sala biliardo|senza nome|#ffff6c', 'Insegna al neon ad anelli: anello giallo'],
  ['brilla|Sala biliardo|senza nome|#3effff', 'Insegna al neon ad anelli: anello azzurro'],
  ['brilla|Sala biliardo|senza nome|#ffff5d', 'Biliardo: anelli della mira'],
  ['brilla|Sala biliardo|senza nome|#ffffff', 'Biliardo: linee della mira e targhette'],
  ['brilla|Sala tavoli|senza nome|#ffffde', 'Lampade sopra i tavoli'],
  ['luce|Sala tavoli|Luce|#ffe0af|1600', 'Luce della sala'],
  ['brilla|Sala giochi|senza nome|#56c6dd', 'Neon azzurri del soffitto'],
  ['brilla|Sala giochi|senza nome|#e778ac', 'Neon rosa del soffitto'],
  ['brilla|Sala giochi|senza nome|#3effff', 'Neon azzurro in alto, lungo la parete'],
  ['brilla|Sala giochi|senza nome|#ff4cff', 'Neon rosa in alto, lungo la parete'],
  ['brilla|Sala giochi|senza nome|#ff5af3', 'Neon rosa del battiscopa'],
  ['brilla|Sala giochi|senza nome|#41ffff', 'Neon azzurro a metà parete'],
  ['brilla|Sala giochi|senza nome|#ff402f', 'Neon rosso sopra la porta della Zona Operativa'],
  ['brilla|Sala giochi|senza nome|#c8102e', 'Cabinati di guida: luce rossa'],
  ['brilla|Sala giochi|senza nome|#ffffff', 'Orologio delle palle da biliardo'],
  [/^brilla\|Sala giochi\|cabinato_\d\|/, 'Cabinato arcade: luce dello schermo'],
  ['brilla|Lobby|senza nome|#ff8a3d', 'Macchinetta caffè e snack: luce arancione'],
  [/^luce\|Sala giochi\|Luce\|#ffb070\|/, 'Flipper: luce del piano'],
  // le luci della sala poker: la forza nella chiave è quella della prima volta (0 se la sala era ancora spenta)
  ['luce|Sala poker|Luce|#ffd9a0|0', 'Lampadario e applique: luce'],
  ['luce|Sala poker|Luce|#ffd9a0|1920', 'Lampadario: luce'],
  ['luce|Sala poker|Luce|#ffd9a0|300', 'Applique: luce'],
  [/^luce\|Sala poker\|Luce\|#ff8a3a\|/, 'Caminetto: luce'],
  ['speciale|Sala poker|senza nome', 'Città: lucine'],
  [/^brilla\|Lunapark\|senza nome\|#(ff4f6e|ffd84f|4fd8ff|7dff7a|ff9a3c)$/, 'Festoni di lucine'],
  ['brilla|Lunapark|senza nome|#ffffff', 'Lampadine del corridoio'],
  ['brilla|Lunapark|senza nome|#050a24', 'Cielo di notte'],
  ['luce|Lunapark|Luce|#ffd9a0|600', 'Luci del corridoio'],
  ['brilla|Zona operativa|senza nome|#ffffff', 'Neon del soffitto'],
  ['brilla|Zona operativa|senza nome|#ff5242', 'Lampada rossa in fondo'],
  ['luce|Zona operativa|Luce|#d8ecff|500', 'Luce del corridoio'],
  ['luce|Zona operativa|Luce|#ff3a2e|220', 'Luce rossa in fondo']
];
// 2. nomi interni (Blender o codice) → italiano; $1 è la parte presa dal nome
const SLOT = { pitstop: 'Pit Stop', deserto: 'Deserto', forziere: 'Forziere' };
const PER_NOME = [
  [/^rd_dial$/, 'Radio del bancone: quadrante'],
  [/^applique_2$/, 'Applique (lampade a muro)'],
  [/^led$/, 'Proiettore: LED'],
  [/^Scene$/, 'Proiettore: tondo luminoso'],
  [/^pannello-led$/, 'Pannello a LED'],
  [
    /^macchinetta_(led|display|insegna)$/,
    m => 'Macchinetta caffè e snack: ' + (m[1] === 'led' ? 'LED' : m[1])
  ],
  [/^display_1$/, 'Distributore delle birre: display'],
  [/^lettore_2$/, 'Distributore delle birre: lettore'],
  [/^insegna_1$/, 'Distributore delle birre: insegna «Birra gelata»'],
  [/^luci$/, 'Distributore delle birre: luci'],
  [/^tasto_(bionda|rossa|scura)_1$/, m => 'Distributore delle birre: tasto ' + m[1]],
  [/^Lumino_fiamma$/, 'Lumini dei quadri: fiamma'],
  [/^Lumino_fiamma_\(gatta\)$/, 'Lumino di Milky: bagliore'],
  [/^Lumino_fiamma_\(cane\)$/, 'Lumino di Nike: bagliore'],
  [/^Lumino_fiamma_\(gatto\)$/, 'Lumino di William: bagliore'],
  [/^carrello_7$/, 'Carretto dei popcorn: luce'],
  [/^carrello_9$/, 'Carretto dei popcorn: insegna'],
  [/^lampadine$/, 'Carretto dei popcorn: lampadine'],
  [/^giallo_luce$/, 'Macchina degli hot dog: luce gialla'],
  [/^luce_camera$/, 'Macchina degli hot dog: luce della vetrina'],
  [/^macchina_10$/, 'Macchina degli hot dog: parte arancione'],
  [/^insegna$/, 'Macchina degli hot dog: insegna'],
  [/^display$/, 'Display'],
  [/^griglia_vegana_\d$/, 'Macchina degli hot dog: griglia vegana'],
  [/^punzone_2$/, 'Macchina degli hot dog: punzone'],
  [/^tasto_(classico|vegano|maionese|senape|ketchup|prepara)$/, m => 'Macchina degli hot dog: tasto ' + m[1]],
  [/^luce_arancio$/, 'Macchinetta del cambio: luce arancione'],
  [/^targa$/, 'Macchinetta del cambio: targa'],
  [/^lampadine_(a|b)$/, m => 'Macchinetta del cambio: lampadine, fila ' + m[1].toUpperCase()],
  [/^tasto_(1|5|10)$/, m => 'Macchinetta del cambio: tasto ' + m[1]],
  [/^tasto_cambio$/, 'Macchinetta del cambio: tasto cambio'],
  [/^Flipper$/, 'Flipper: disegni del mobile'],
  [/^BinottoGT$/, 'Flipper Binotto GT: disegni del mobile'],
  [/^fl_neon_(rosso|giallo)$/, m => 'Flipper: neon ' + m[1]],
  [/^fl_moneta$/, 'Flipper: fessura della moneta'],
  [/^fl_cappello$/, 'Flipper: cappello'],
  [/^fl_logo$/, 'Flipper: logo'],
  [/^fl_luce_(verde|gialla)$/, m => 'Flipper: luce ' + m[1]],
  [/^fl_tasto$/, 'Flipper: pulsanti'],
  [
    /^gt_(lime|giallo|arancio)$/,
    m => 'Flipper Binotto GT: luce ' + { lime: 'lime', giallo: 'gialla', arancio: 'arancione' }[m[1]]
  ],
  [/^cabinato_\d$/, 'Cabinati arcade: schermi e disegni'],
  [/^neon_\d$/, 'Cabinato arcade: neon'],
  [/^giocatore_(\d)$/, m => 'Cabinato arcade: tasti del giocatore ' + m[1]],
  [/^tasto_bianco$/, 'Cabinato arcade: tasto bianco'],
  [/^fessura_luce$/, 'Cabinato: fessura dei gettoni'],
  [/^strumenti$/, 'Cabinati di guida: strumenti'],
  [/^neon_muretto$/, 'Muretto dei box: neon'],
  [/^schermo_meteo$/, 'Muretto dei box: schermo del meteo'],
  [/^schermo_tempi$/, 'Muretto dei box: schermo dei tempi'],
  [/^muretto$/, 'Muretto dei box: disegni'],
  [
    /^fianco_(dx|sx)_(\w+)$/,
    m => `Slot ${SLOT[m[2]] || m[2]}: fianco ${m[1] === 'dx' ? 'destro' : 'sinistro'}`
  ],
  [
    /^(insegna|led|pannello|schermo|schermo_alto)_(pitstop|deserto|forziere)$/,
    m => `Slot ${SLOT[m[2]]}: ${m[1] === 'led' ? 'LED' : m[1].replace('_alto', ' in alto')}`
  ],
  [/^tasto$/, 'Tasti'],
  [/^etichetta$/, 'Slot moderne: scritte dei tasti'],
  [/^candela(_bianca)?$/, 'Slot classiche: candela in cima'],
  [/^display_rossa$/, 'Slot classiche: display'],
  [/^insegna_rossa$/, 'Slot classiche: insegna'],
  [/^lampadina_(a|b)$/, m => 'Slot classiche: lampadine, fila ' + m[1].toUpperCase()],
  [/^pannello_basso_rossa$/, 'Slot classiche: pannello basso'],
  [/^pannello_rossa$/, 'Slot classiche: pannello'],
  [/^rullo_(\d)_rossa_1$/, m => 'Slot classiche: rullo ' + m[1]],
  [/^linea_vincita$/, 'Slot classiche: linea di vincita'],
  [
    /^porta_(anta_dx|anta_sx|insegna|placca|pulsante|scritta|telaio)/,
    m => 'Porta del Lunapark: ' + ({ anta_dx: 'anta destra', anta_sx: 'anta sinistra' }[m[1]] || m[1])
  ],
  [/^cornice_neon$/, 'Poster «Insert coin»: cornice al neon'],
  [/^schermo_(a|b)$/, m => 'Air hockey: tabellone ' + m[1].toUpperCase()],
  [/^led_blu$/, 'Air hockey: LED blu'],
  [/^Ologramma$/, 'Ologramma'],
  [/^sp_luce_applique$/, 'Applique: bagliore'],
  [/^sp_braci$/, 'Caminetto: braci'],
  [/^caminetto_fiamme$/, 'Caminetto: fiamme'],
  [/^sp_luce_lampadario$/, 'Lampadario: bagliore'],
  [/^sp_luce_mensole$/, 'Luci delle mensole'],
  [/^notte$/, 'Città di notte dalle finestre'],
  [/^luce_applique$/, 'Applique'],
  [/^fascio_proiettore$/, 'Fascio del proiettore'],
  [/^gettoniera_zona_\d$/, 'Gettoniera della Zona Operativa'],
  [/^piano$/, 'Lucine del piano']
];
// il pezzo più grande a cui appartiene (per «tasto», «piano», «display» che sono in tanti posti)
const DI_CHI = [
  [/^Flipper$/, 'Flipper'],
  [/^BinottoGT$/, 'Flipper Binotto GT'],
  [/^slot_(pitstop|deserto|forziere)$/, 'Slot moderne'],
  [/^Divanetto$/, 'Divanetti'],
  [/^radio_bancone$/, 'Radio del bancone']
];
// colore a parole (al femminile: «luce calda»)
function coloreParola(hex) {
  // (letto come lo vede l'occhio, sRGB: senza, i colori caldi chiari diventano «arancione»)
  const c = new THREE.Color(hex),
    h = {};
  c.getHSL(h, THREE.SRGBColorSpace);
  if (h.s < 0.25 || h.l > 0.9) return h.l > 0.55 ? (h.s > 0.15 && h.h < 0.17 ? 'calda' : 'bianca') : 'grigia';
  if (h.l > 0.7 && h.h > 0.03 && h.h < 0.17) return 'calda';
  const g = h.h * 360;
  return g < 15
    ? 'rossa'
    : g < 40
      ? 'arancione'
      : g < 70
        ? 'gialla'
        : g < 160
          ? 'verde'
          : g < 205
            ? 'azzurra'
            : g < 250
              ? 'blu'
              : g < 290
                ? 'viola'
                : g < 340
                  ? 'rosa'
                  : 'rossa';
}
// dove si entra in ogni sala e in che direzione si guarda: per dire «in fondo a destra»
const PORTE = {
  'Sala biliardo': [7, 0, 1, 0, 12],
  'Sala giochi': [-7, 0, -1, 0, 12],
  'Sala tavoli': [0, -6, 0, -1, 12],
  'Sala cinema': [0, 6, 0, 1, 14],
  'Sala poker': [-14.7, 6.15, 0, 1, 7],
  Lunapark: [-13.2, -6, 0, -1, 12],
  'Zona operativa': [-15.9, -6, 0, -1, 12]
};
function posto(c, stanza, sparso) {
  if (sparso) return 'in tutta la sala';
  const alto = c.y > 2.3 ? 'in alto' : c.y < 0.45 ? 'a terra' : '';
  let dove;
  if (stanza === 'Lobby' || !PORTE[stanza]) {
    if (Math.hypot(c.x, c.z) < 2) dove = "al centro dell'atrio";
    else if (Math.abs(c.x) / 7 > Math.abs(c.z) / 6)
      dove = c.x > 0 ? 'lato sala biliardo' : 'lato sala giochi';
    else dove = c.z > 0 ? 'lato cinema' : 'lato sala tavoli';
  } else {
    const [x, z, dx, dz, lungo] = PORTE[stanza];
    const fondo = ((c.x - x) * dx + (c.z - z) * dz) / lungo,
      lato = (c.x - x) * -dz + (c.z - z) * dx;
    dove =
      (fondo < 0.3 ? 'vicino alla porta' : fondo > 0.7 ? 'in fondo' : 'a metà sala') +
      (Math.abs(lato) < 1 ? '' : lato > 0 ? ' a destra' : ' a sinistra');
  }
  return [alto, dove].filter(Boolean).join(', ');
}

export function creaPannelloLuci({ scene, roomOf, pos, salaPoker, isAdmin, app, sempreAccese, grafica }) {
  // solo l'amministratore vero (isAdmin vale anche per chi ha i BTN per aprire la porta segreta)
  const admin = () => (app ? app.me?.()?.security === true : isAdmin());
  const consentito = () => PROVA || admin();
  // i valori base: quelli salvati sul server dall'amministratore, se no quelli del file (luci-base.js)
  let serverBase = null,
    serverQuando = 0;
  const baseVera = () => serverBase ?? LUCI_BASE;
  // valgono con tutte le grafiche. (Dal 13 dicembre il codice voleva escludere la Bassa, ma confrontava «Bassa» con
  // «bassa» e non è mai successo: i valori che tutti vedono sono questi anche con la Bassa, e restano così; 15 dicembre)
  const base = () => baseVera();
  const bassa = () => String(grafica?.() || '').toLowerCase() === 'bassa';
  let valori = {};
  try {
    valori = JSON.parse(localStorage.getItem(CHIAVE) || '{}');
  } catch {}
  const salva = () => localStorage.setItem(CHIAVE, JSON.stringify(valori));
  // il valore che vale adesso per una chiave: quello di questo telefono, se no quello base, se no 50
  const val = k => valori[k] ?? base()[k] ?? 50;
  let lampeggio = localStorage.getItem(CHIAVE_LAMPO) !== 'no';

  // ---- cosa c'è in ogni sala: luci e materiali che brillano, raggruppati sotto una chiave che resta uguale ----
  const voci = new Map(); // chiave -> { stanza, tipo, nome, colore, bersagli: Set }
  const tracce = new WeakMap(); // luce o materiale -> { base, scritto } per riapplicare la forza
  const pezziDi = new Map(); // materiale -> i pezzi (mesh) che lo usano
  const centro = new THREE.Vector3(),
    scatola = new THREE.Box3();
  const hex = c => '#' + c.getHexString();
  const mobile = o => {
    for (let p = o; p; p = p.parent) if (p.userData.mobile || p.userData.pannelloNo) return true;
    return false;
  };
  function voce(chiave, dati) {
    if (!voci.has(chiave)) voci.set(chiave, { ...dati, bersagli: new Set() });
    return voci.get(chiave);
  }
  function nomeDi(o, m) {
    if (m?.name) return m.name;
    for (let p = o; p; p = p.parent) if (p.name) return p.name;
    return '';
  }
  function cerca() {
    scene.updateMatrixWorld(true);
    pezziDi.clear();
    scene.traverse(o => {
      if (mobile(o)) return;
      if (o.isLight && !o.isHemisphereLight && !o.userData.segnaposto && !o.isAmbientLight) {
        o.getWorldPosition(centro);
        const stanza = roomOf(centro.x, centro.z);
        const tipo = o.isSpotLight ? 'Faretto' : o.isPointLight ? 'Luce' : 'Luce diffusa';
        // la forza e il colore della prima volta: chi cambia da solo (le luci del cinema col film) resta una voce sola
        const i = (o.userData.forzaPannello ??= o.intensity);
        const c = (o.userData.colorePannello ??= hex(o.color));
        const k = `luce|${stanza}|${tipo}|${c}|${Math.round(i * 100)}`;
        voce(k, { stanza, tipo: 'luce', nome: tipo, colore: c }).bersagli.add(o);
        return;
      }
      if (o.isHemisphereLight) {
        voce('generale|cielo', {
          stanza: '*',
          tipo: 'generale',
          nome: 'cielo',
          colore: hex(o.color)
        }).bersagli.add(o);
        return;
      }
      if (!(o.isMesh || o.isSprite || o.isPoints)) return;
      const mats = [].concat(o.material);
      // schermi speciali (programmi propri: pannello a tessere, ologramma, città…): solo acceso o spento
      if (mats.some(m => m?.isShaderMaterial || m?.isSpriteMaterial || m?.isPointsMaterial)) {
        scatola.setFromObject(o).getCenter(centro);
        const st = roomOf(centro.x, centro.z);
        const nome = nomeDi(o, mats[0]) || 'senza nome';
        voce(`speciale|${st}|${nome}`, { stanza: st, tipo: 'speciale', nome, colore: '' }).bersagli.add(o);
        return;
      }
      if (!o.isMesh) return;
      let stanza = null;
      for (const m of mats) {
        if (!m) continue;
        const basic = m.isMeshBasicMaterial;
        const emette =
          !basic &&
          m.emissive &&
          (m.emissiveMap || m.emissive.r + m.emissive.g + m.emissive.b > 0.01) &&
          m.emissiveIntensity > 0;
        if (!basic && !emette) continue;
        if (!stanza) {
          scatola.setFromObject(o).getCenter(centro);
          stanza = roomOf(centro.x, centro.z);
        }
        const piatta = basic && m.map; // un'immagine disegnata senza luce (quadro, schermo)
        const col = (m.userData.colorePannello ??= hex(basic ? m.color : m.emissive));
        const nome = nomeDi(o, m) || 'senza nome';
        const k = `${piatta ? 'piatta' : 'brilla'}|${stanza}|${nome}|${col}`;
        voce(k, { stanza, tipo: piatta ? 'piatta' : 'brilla', nome, colore: col }).bersagli.add(m);
        if (!pezziDi.has(m)) pezziDi.set(m, new Set());
        pezziDi.get(m).add(o);
      }
    });
    doppioni();
    for (const v of voci.values()) delete v.dati; // nomi e posti si rifanno
  }
  // un materiale usato in più sale era in una riga per sala, e vinceva l'ultima riga con un valore (l'ordine dei
  // valori base): ora resta solo in quella, così l'aspetto non cambia e la riga è una sola
  function doppioni() {
    const dove = new Map();
    for (const [k, v] of voci)
      for (const b of v.bersagli) {
        if (!dove.has(b)) dove.set(b, []);
        dove.get(b).push(k);
      }
    const ordine = [...new Set([...Object.keys(base()), ...Object.keys(valori)])];
    for (const [b, ks] of dove) {
      if (ks.length < 2) continue;
      const conValore = ks.filter(k => val(k) !== 50).sort((a, c) => ordine.indexOf(a) - ordine.indexOf(c));
      const vince = conValore.at(-1) ?? ks[0];
      for (const k of ks) if (k !== vince) voci.get(k).bersagli.delete(b);
    }
  }
  // i pezzi da far lampeggiare e da cui si capisce dove sta una voce
  const oggettiDi = v => [...v.bersagli].flatMap(b => (b.isMaterial ? [...(pezziDi.get(b) || [])] : [b]));
  const visibile = o => {
    for (let p = o; p; p = p.parent) {
      const t = p === o ? tracce.get(o) : null;
      if (!(t && 'base' in t && typeof t.base === 'boolean' ? t.base : p.visible)) return false;
    }
    return true;
  };
  // nome, sale, posto e stato di una voce (calcolati una volta per ogni ricerca)
  function dati(k, v) {
    if (v.dati) return v.dati;
    const pezzi = oggettiDi(v);
    const stanze = new Set();
    const c = new THREE.Vector3(),
      tutto = new THREE.Box3();
    for (const o of pezzi.slice(0, 60)) {
      if (o.isLight) o.getWorldPosition(centro);
      else scatola.setFromObject(o).getCenter(centro);
      stanze.add(roomOf(centro.x, centro.z));
      c.add(centro);
      tutto.expandByPoint(centro);
    }
    if (pezzi.length) c.divideScalar(Math.min(pezzi.length, 60));
    const misura = tutto.isEmpty() ? 0 : Math.max(tutto.max.x - tutto.min.x, tutto.max.z - tutto.min.z);
    // senza effetto: un colore nero moltiplicato resta nero
    const nero = v.colore === '#000000';
    const nascosta =
      v.tipo !== 'generale' &&
      !pezzi.some(o => visibile(o) && [].concat(o.material ?? []).every(m => m.visible !== false));
    let nome = null;
    for (const [chi, n] of PER_CHIAVE)
      if (typeof chi === 'string' ? chi === k : chi.test(k)) {
        nome = n;
        break;
      }
    // una luce dentro un pezzo con un nome conosciuto (i lumini dei quadri): «Lumino di Milky: luce»
    if (!nome && v.tipo === 'luce' && pezzi.length === 1)
      for (let p = pezzi[0].parent; p && !nome; p = p.parent)
        for (const [re, n] of PER_NOME) {
          const m = p.name.match(re);
          if (m) {
            nome = (typeof n === 'function' ? n(m) : n).split(':')[0] + ': luce';
            break;
          }
        }
    if (!nome && v.nome !== 'senza nome' && v.tipo !== 'luce')
      for (const [re, n] of PER_NOME) {
        const m = v.nome.match(re);
        if (m) {
          nome = typeof n === 'function' ? n(m) : n;
          break;
        }
      }
    // «Tasti», «Lucine del piano»: di chi sono
    if (nome && !nome.includes(':') && pezzi[0])
      for (let p = pezzi[0].parent; p; p = p.parent) {
        const d = DI_CHI.find(([re]) => re.test(p.name));
        if (d) {
          nome = `${d[1]}: ${nome[0].toLowerCase()}${nome.slice(1)}`;
          break;
        }
      }
    const dove = posto(c, v.stanza, misura > 5);
    if (!nome) nome = nomeAutomatico(v, pezzi);
    v.dati = { nome, dove, stanze, nero, nascosta, pezzi: pezzi.length };
    return v.dati;
  }
  // per quello che la tabella non conosce: tipo di cosa e colore (il posto lo aggiunge chi disegna, se serve)
  function nomeAutomatico(v, pezzi) {
    const n = pezzi.length,
      col = v.colore ? coloreParola(v.colore) : '';
    if (v.tipo === 'generale') return 'Luce di riempimento (finta)';
    if (v.tipo === 'luce')
      return `${v.nome === 'Faretto' ? 'Faretto' : 'Luce'} ${col}`.trim() + (n > 1 ? ` (${n})` : '');
    const o = pezzi[0];
    if (v.tipo === 'speciale')
      return o?.isSprite ? 'Bagliore' : o?.isPoints ? 'Puntini luminosi' : 'Effetto luminoso';
    const g = o?.geometry?.type || '',
      mat = [...v.bersagli][0];
    if (v.tipo === 'piatta') {
      if (mat?.transparent && mat.opacity < 0.2) return 'Riflesso sul vetro';
      const src = mat?.map?.image?.src
        ?.split('/')
        .pop()
        ?.replace(/\.\w+$/, '');
      return src ? `Immagine «${src}»` : n > 1 ? 'Immagini' : 'Immagine';
    }
    if (o) {
      o.geometry.computeBoundingBox?.();
      const s = new THREE.Vector3();
      o.geometry.boundingBox?.getSize(s);
      const lati = [s.x, s.y, s.z].map(Math.abs).sort((a, b) => b - a);
      if (/Box/.test(g) && lati[0] > 0.8 && lati[1] < 0.2) return n > 1 ? 'Neon' : 'Neon';
      if (/Sphere/.test(g)) return n > 1 ? 'Lampadine' : 'Lampadina';
      if (/Cylinder/.test(g)) return 'Cilindro luminoso';
      if (/Torus/.test(g)) return 'Neon ad anello';
      if (/Ring/.test(g)) return 'Anello luminoso';
    }
    return `Parte luminosa ${col}`.trim();
  }

  // ---- la forza: si riapplica prima di ogni disegno, così vale anche per le luci che il gioco cambia da solo ----
  const attive = new Set(); // le chiavi con un valore diverso da 50
  function passo() {
    for (const k of attive) {
      const v = voci.get(k);
      if (!v) continue;
      const f = forza(val(k));
      for (const b of v.bersagli) {
        let t = tracce.get(b);
        if (v.tipo === 'speciale') {
          // acceso o spento: a 0 si nasconde, sopra torna com'era
          if (f === 0) {
            if (!t) tracce.set(b, (t = { base: b.visible }));
            b.visible = false;
          } else if (t) {
            b.visible = t.base;
            tracce.delete(b);
          }
        } else if (v.tipo === 'generale') {
          // il cielo: la luce dall'alto e i riflessi d'ambiente di tutta la Lobby
          if (!t)
            tracce.set(b, (t = { base: b.intensity, scritto: b.intensity, env: scene.environmentIntensity }));
          if (b.intensity !== t.scritto) t.base = b.intensity;
          b.intensity = t.scritto = t.base * f;
          scene.environmentIntensity = t.env * f;
        } else if (b.isLight) {
          if (!t) tracce.set(b, (t = { base: b.intensity, scritto: b.intensity }));
          if (b.intensity !== t.scritto) t.base = b.intensity; // il gioco l'ha cambiata: è la nuova base
          b.intensity = t.scritto = t.base * f;
        } else if (b.isMeshBasicMaterial) {
          if (!t) tracce.set(b, (t = { base: b.color.clone(), scritto: b.color.clone() }));
          if (!b.color.equals(t.scritto)) t.base.copy(b.color);
          b.color.copy(t.base).multiplyScalar(f);
          t.scritto.copy(b.color);
        } else {
          if (!t) tracce.set(b, (t = { base: b.emissiveIntensity, scritto: b.emissiveIntensity }));
          if (b.emissiveIntensity !== t.scritto) t.base = b.emissiveIntensity;
          b.emissiveIntensity = t.scritto = t.base * f;
        }
      }
      if (val(k) === 50) attive.delete(k); // rimessa com'era: non serve più
    }
  }

  // ---- il lampeggio: la cosa comandata si spegne e si accende forte per un attimo, con un riquadro giallo attorno.
  // Vale solo per il disegno sullo schermo (prima del disegno si cambia, dopo si rimette): il gioco, la forza dei
  // cursori e le foto dei riflessi (CubeCamera) non lo vedono mai ----
  const DURATA = 1300;
  let lampo = null; // { v, da, riquadri }
  const indietro = []; // [oggetto, proprietà, valore] da rimettere dopo il disegno
  const giallo = new THREE.Color('#ffd400');
  function mostra(k) {
    const v = voci.get(k);
    if (!v) return;
    fineLampo();
    const riquadri = [];
    for (const o of oggettiDi(v).slice(0, 40)) {
      const b = new THREE.Box3();
      if (o.isLight) {
        o.getWorldPosition(centro);
        b.setFromCenterAndSize(centro, new THREE.Vector3(0.3, 0.3, 0.3));
      } else b.setFromObject(o).expandByScalar(0.03);
      if (b.isEmpty()) continue;
      const h = new THREE.Box3Helper(b, giallo);
      h.material.depthTest = false;
      h.material.toneMapped = false;
      h.renderOrder = 999;
      h.userData.pannelloNo = true;
      scene.add(h);
      riquadri.push(h);
    }
    lampo = { v, da: performance.now(), riquadri };
  }
  function fineLampo() {
    if (!lampo) return;
    for (const h of lampo.riquadri) {
      h.removeFromParent();
      h.geometry.dispose();
      h.material.dispose();
    }
    lampo = null;
  }
  function accendiLampo(camera) {
    const t = performance.now() - lampo.da;
    if (t > DURATA) return fineLampo();
    const foto = camera?.parent?.isCubeCamera;
    for (const h of lampo.riquadri) h.visible = !foto;
    if (foto) return;
    const su = Math.floor(t / 160) % 2 === 0;
    const metti = (o, p, x) => {
      indietro.push([o, p, o[p]]);
      o[p] = x;
    };
    for (const b of lampo.v.bersagli) {
      if (lampo.v.tipo === 'speciale') metti(b, 'visible', su);
      else if (b.isLight) metti(b, 'intensity', su ? Math.max(b.intensity * 3, 2) : 0);
      else if (b.isMeshBasicMaterial) {
        indietro.push([b.color, 'copia', b.color.clone()]);
        b.color.multiplyScalar(su ? 2.5 : 0);
      } else metti(b, 'emissiveIntensity', su ? Math.max(b.emissiveIntensity * 3, 2) : 0);
    }
  }
  const prima = scene.onBeforeRender,
    dopo = scene.onAfterRender;
  scene.onBeforeRender = function (...a) {
    prima?.apply(this, a);
    if (attive.size) passo();
    if (lampo) accendiLampo(a[2]);
  };
  scene.onAfterRender = function (...a) {
    while (indietro.length) {
      const [o, p, x] = indietro.pop();
      if (p === 'copia') o.copy(x);
      else o[p] = x;
    }
    dopo?.apply(this, a);
  };

  function attiva() {
    for (const k of new Set([...Object.keys(base()), ...Object.keys(valori)]))
      if (val(k) !== 50 && PREFISSI.test(k) && !k.startsWith('calcolata|')) attive.add(k);
    for (const [sala, r] of Object.entries(regoleSale))
      r.regola(...[0, 1, 2, 3].map(g => forza(val(`calcolata|${sala}|${g}`))));
  }
  // i valori base sono cambiati (grafica o server): si rifà la ricerca (i doppioni dipendono dai valori) e le chiavi
  // che c'erano prima e non ci sono più si rimettono com'erano
  function riapplica(vecchie) {
    if (!voci.size) return;
    cerca();
    for (const k of new Set([...vecchie, ...Object.keys(base())]))
      if (!k.startsWith('calcolata|')) attive.add(k);
    attiva();
    rifaiFoto();
    if (aperto() && !trascina) disegna();
  }
  // i valori base e quelli salvati: appena la Lobby ha i suoi pezzi, e ogni tanto (i modelli arrivano dopo); per
  // tutti, non solo per chi vede il pannello
  let giri = 0;
  const ancora = () => {
    cerca();
    attiva();
    if (++giri < 6) setTimeout(ancora, 5000);
  };
  setTimeout(ancora, 4000);
  // cambio di grafica: con la Bassa la luce calcolata non c'è (il foglio aperto si ridisegna)
  let graficaVista = grafica?.();
  const seCambiaGrafica = () => {
    const g = grafica?.();
    if (g === graficaVista) return;
    graficaVista = g;
    if (aperto() && !trascina) disegna();
  };
  // valori base salvati sul server: arrivano con l'elenco della Lobby (app.luciBase, portafoglio-app.js)
  const seCambiaServer = () => {
    const s = app?.luciBase?.();
    if (!s) return;
    const quando = s.valori && typeof s.valori === 'object' ? s.quando || 1 : 0;
    // appena salvato: finché il server non rimanda i valori nuovi, quelli vecchi non tornano
    if (quando === serverQuando || (attesa && quando < attesa.da)) return;
    const vecchie = Object.keys(base());
    serverQuando = quando;
    serverBase = quando ? s.valori : null;
    riapplica(vecchie);
    if (attesa && quando >= attesa.da) {
      attesa = null;
      esito('✓ Salvato sul server: vale per tutti.');
    }
  };

  // ---- la zona «Luci» del pannello di amministrazione (pannello-admin.js: il tondo e la finestra) ----
  let accese = false;
  setInterval(() => {
    seCambiaGrafica();
    seCambiaServer();
    const s = consentito();
    // per le prove: tutte le luci accese sempre, passando da una sala all'altra non si accendono e spengono (luci.js)
    if (s && !accese) {
      accese = true;
      sempreAccese?.(true);
    }
  }, 1000);
  // cambiate le luci: le foto dei riflessi delle sale si rifanno (dopo un attimo, non a ogni passo del cursore; e
  // dopo il lampeggio)
  let fotoT = 0;
  const rifaiFoto = () => {
    clearTimeout(fotoT);
    const resta = lampo ? DURATA - (performance.now() - lampo.da) + 150 : 0;
    fotoT = setTimeout(() => Object.values(regoleSale).forEach(r => r.rifaiFoto?.()), Math.max(700, resta));
  };

  const d = document.createElement('div');
  d.className = 'zona-luci';
  const aperto = () => !!d.closest('dialog')?.open;
  let stanza = 'Lobby';
  let trascina = false; // mentre un cursore si trascina il foglio non si ridisegna
  d.addEventListener('pointerdown', () => (trascina = true));
  addEventListener('pointerup', () => (trascina = false));
  addEventListener('pointercancel', () => (trascina = false));
  // la zona si apre sulla sala dove sei
  const apri = () => {
    const p = pos();
    stanza = roomOf(p.x, p.z);
    if (!STANZE.includes(stanza)) stanza = 'Lobby';
    cerca();
    disegna();
  };

  const stileTasto =
    'width:auto;min-height:0;margin:0;font-weight:400;border:1px solid #8a6d32;background:#1d1a17;color:#eee3cc;border-radius:8px;height:28px;cursor:pointer;padding:0 6px';
  // una riga: in alto il nome (con il tondo del colore e «👁»), sotto − cursore + e il numero
  function riga(box, { chiave, nome, sotto = '', colore, valore, cambia, occhio = false }) {
    const r = document.createElement('div');
    r.style.cssText = 'margin:7px 0 9px';
    const su = document.createElement('div');
    su.style.cssText = 'display:flex;gap:6px;align-items:center';
    const pallino = document.createElement('span');
    pallino.style.cssText = `flex:none;width:12px;height:12px;border-radius:50%;background:${colore || 'transparent'};border:1px solid #555`;
    const lab = document.createElement('span');
    lab.style.cssText = 'flex:1;font-size:13px;line-height:1.25';
    lab.textContent = nome;
    lab.title = chiave;
    if (sotto) {
      const s = document.createElement('span');
      s.style.cssText = 'color:#a99a80;font-size:11.5px';
      s.textContent = ' · ' + sotto;
      lab.append(s);
    }
    su.append(pallino, lab);
    if (occhio) {
      const o = document.createElement('button');
      o.type = 'button';
      o.textContent = '👁';
      o.title = 'Fai lampeggiare nella 3D';
      o.setAttribute('aria-label', nome + ': fai lampeggiare');
      o.style.cssText = stileTasto + ';flex:none;width:34px';
      o.onclick = () => mostra(chiave);
      su.append(o);
    }
    const giu = document.createElement('div');
    giu.style.cssText =
      'display:grid;grid-template-columns:28px 1fr 28px 56px;gap:6px;align-items:center;margin:3px 0 0 18px';
    const meno = document.createElement('button'),
      piu = document.createElement('button');
    for (const [b, t] of [
      [meno, '−'],
      [piu, '+']
    ]) {
      b.type = 'button';
      b.textContent = t;
      b.style.cssText = stileTasto;
    }
    const s = document.createElement('input');
    s.type = 'range';
    s.min = '0';
    s.max = '100';
    s.step = '1';
    s.value = String(Math.min(valore, 100));
    s.setAttribute('aria-label', nome);
    s.style.cssText = 'width:100%;margin:0;min-height:0;padding:0;accent-color:#d9b45a';
    // il numero si può anche scrivere, oltre 100 (fino a 1000): il cursore si ferma a 100 (13 dicembre 2026, il
    // proprietario: «oltre al 100% dai la possibilità di immettere un valore più alto»)
    const num = document.createElement('input');
    num.type = 'number';
    num.min = '0';
    num.max = '1000';
    num.step = '1';
    num.value = String(valore);
    num.setAttribute('aria-label', nome + ': numero');
    num.style.cssText =
      'width:100%;margin:0;min-height:0;box-sizing:border-box;padding:3px 4px;border-radius:6px;border:1px solid #8a6d32;background:#1d1a17;color:#eee3cc;text-align:right;font-variant-numeric:tabular-nums;user-select:text;-webkit-user-select:text';
    let ora = valore;
    const metti = v => {
      if (!Number.isFinite(v)) return;
      ora = Math.max(0, Math.min(1000, Math.round(v)));
      s.value = String(Math.min(ora, 100));
      if (document.activeElement !== num) num.value = String(ora);
      cambia(ora);
      if (occhio) lampeggiaSeServe(chiave);
    };
    s.oninput = () => {
      num.value = s.value;
      metti(Number(s.value));
    };
    num.oninput = () => metti(Number(num.value));
    num.onchange = () => (num.value = String(ora));
    meno.onclick = () => {
      metti(ora - 1);
      num.value = String(ora);
    };
    piu.onclick = () => {
      metti(ora + 1);
      num.value = String(ora);
    };
    giu.append(meno, s, piu, num);
    r.append(su, giu);
    box.append(r);
  }
  // toccando un cursore la cosa lampeggia una volta; mentre lo muovi no (si vede l'effetto del valore), di nuovo dopo
  // 4 secondi fermo o su un'altra riga
  let ultimo = { k: '', t: 0 };
  function lampeggiaSeServe(k) {
    const t = performance.now();
    if (lampeggio && (ultimo.k !== k || t - ultimo.t > 4000)) mostra(k);
    ultimo = { k, t };
  }
  function titolo(box, testo, sotto = '') {
    const h = document.createElement('div');
    h.style.cssText = 'margin:14px 0 4px;color:#d9b45a;font-weight:600';
    h.textContent = testo;
    if (sotto) {
      const s = document.createElement('div');
      s.style.cssText = 'color:#a99a80;font-weight:400;font-size:12px';
      s.textContent = sotto;
      h.append(s);
    }
    box.append(h);
  }
  // sul telefono resta solo quello che è diverso dal valore base
  const mettiValore = (k, v) => {
    if (v === (base()[k] ?? 50)) delete valori[k];
    else valori[k] = v;
    salva();
    rifaiFoto();
  };
  let righeEsito = null;
  const esito = testo => {
    if (righeEsito?.isConnected) righeEsito.textContent = testo;
  };

  // le chiavi della sala che le combinazioni cambiano: luce calcolata (con Media e Alta), luci del gioco, cose che
  // brillano e immagini che si vedono in questa sala (come nelle righe del foglio)
  function chiaviDellaSala() {
    const sala = CALCOLATE[stanza],
      reg = sala && regoleSale[sala],
      out = [];
    if (reg && !bassa()) for (const g of reg.gruppi()) out.push(`calcolata|${sala}|${g}`);
    for (const [k, v] of voci) {
      if (!v.bersagli.size || !['luce', 'brilla', 'piatta'].includes(v.tipo)) continue;
      const x = dati(k, v);
      if (!x.nero && (v.stanza === stanza || x.stanze.has(stanza))) out.push(k);
    }
    return out;
  }
  const combinazioni = {}; // sala → combinazione scelta (solo per segnare il tasto)
  function applicaCombinazione(nome, molt) {
    const sala = CALCOLATE[stanza],
      reg = sala && regoleSale[sala];
    for (const k of chiaviDellaSala()) {
      const b = baseVera()[k] ?? 50;
      const v = Math.max(0, Math.min(1000, Math.round(b * Math.sqrt(molt?.[gruppoDi(k)] ?? 1))));
      if (v === b) delete valori[k];
      else valori[k] = v;
      if (!k.startsWith('calcolata|')) attive.add(k);
    }
    if (reg) reg.regola(...[0, 1, 2, 3].map(i => forza(val(`calcolata|${sala}|${i}`))));
    combinazioni[stanza] = nome;
    salva();
    rifaiFoto();
    disegna();
  }

  // tutto quello che vale adesso (base vera più cambiamenti), senza le voci rimaste vuote (doppioni assorbiti)
  function tuttiIValori() {
    const tutti = {};
    for (const k of Object.keys({ ...baseVera(), ...valori })) {
      const x = valori[k] ?? baseVera()[k] ?? 50;
      if (x === 50 || !PREFISSI.test(k)) continue;
      if (voci.get(k)?.bersagli.size === 0) continue;
      tutti[k] = x;
    }
    return tutti;
  }
  let attesa = null; // il salvataggio mandato, finché il server non lo rimanda
  let conferma = 0;
  function salvaSulServer(b) {
    if (performance.now() - conferma > 5000) {
      conferma = performance.now();
      b.textContent = '⚠️ Vale per tutti: tocca di nuovo';
      return;
    }
    conferma = 0;
    const tutti = tuttiIValori();
    const mandato = app?.luciBaseSend?.(tutti) === true;
    if (!mandato && !PROVA) {
      b.textContent = '☁️ Salva sul server';
      esito('Non collegato al server: riprova tra un attimo.');
      return;
    }
    // subito anche qui: i valori diventano quelli base, i cambiamenti di questo telefono non servono più
    const vecchie = Object.keys(base());
    serverBase = tutti;
    serverQuando = Date.now();
    attesa = mandato ? { da: serverQuando - 60000 } : null;
    if (attesa) {
      const questa = attesa;
      setTimeout(() => {
        if (attesa !== questa) return;
        attesa = null;
        esito('Il server non ha risposto: i valori sono solo su questo telefono. Riprova.');
      }, 10000);
    }
    valori = {};
    for (const s of Object.keys(combinazioni)) delete combinazioni[s]; // la scelta ora è la base
    salva();
    riapplica(vecchie);
    disegna();
    esito(mandato ? 'Mandato al server…' : 'Prova senza server: salvato solo qui (pagina di prova).');
  }

  function disegna() {
    d.replaceChildren();
    for (const v of voci.values()) delete v.dati; // cosa è nascosto adesso può essere cambiato
    const testa = document.createElement('div');
    testa.style.cssText = 'display:flex;gap:8px;align-items:center;flex-wrap:wrap';
    const scelta = document.createElement('select');
    scelta.setAttribute('aria-label', 'Sala');
    scelta.style.cssText =
      'flex:1;width:auto;margin:0;min-height:0;padding:6px;border-radius:8px;border:1px solid #8a6d32;background:#1d1a17;color:#eee3cc';
    for (const n of STANZE) scelta.append(new Option(nomeStanza(n), n));
    scelta.value = stanza;
    scelta.onchange = () => {
      stanza = scelta.value;
      scelta.blur(); // i tasti tornano alla Lobby (WASD), non alla lista
      disegna();
    };
    // il lampeggio quando si tocca un cursore: si spegne e si riaccende (resta sul telefono)
    const lamp = document.createElement('button');
    lamp.type = 'button';
    lamp.textContent = lampeggio ? '✨ Lampeggio: sì' : '✨ Lampeggio: no';
    lamp.title = 'Toccando un cursore la cosa comandata lampeggia nella 3D («👁» la fa lampeggiare sempre)';
    lamp.setAttribute('aria-pressed', String(lampeggio));
    lamp.style.cssText = stileTasto + ';height:32px';
    lamp.onclick = () => {
      lampeggio = !lampeggio;
      localStorage.setItem(CHIAVE_LAMPO, lampeggio ? 'sì' : 'no');
      if (!lampeggio) fineLampo();
      disegna();
    };
    testa.append(scelta, lamp);
    d.append(testa);
    const nota = document.createElement('div');
    nota.style.cssText = 'color:#a99a80;font-size:12px;margin-top:4px';
    nota.textContent =
      "50 = com'è nel codice · 0 spento · 100 quattro volte (nella casella anche di più: 200 = sedici volte). " +
      (serverBase
        ? `Valori base salvati sul server${serverQuando > 1 ? ' il ' + new Date(serverQuando).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' }) : ''}.`
        : 'Valori base del file luci-base.js (il server non ne ha).') +
      ' Quello che cambi resta su questo telefono finché non tocchi «Salva sul server».' +
      (bassa()
        ? " Con la grafica Bassa la luce calcolata in Blender non c'è: per quella prova con Media o Alta."
        : '');
    d.append(nota);

    // combinazioni della sala: «Attuale» e tre variazioni da provare con un tocco
    const combo = COMBINAZIONI[stanza];
    if (combo) {
      titolo(
        d,
        'Combinazioni',
        "partono dai valori di adesso; le vedi solo tu finché non tocchi «Salva sul server» · «Attuale» torna com'era"
      );
      const fila = document.createElement('div');
      fila.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 2px';
      const scelta = combinazioni[stanza] || 'Attuale';
      for (const [nome, cosa, molt] of [['Attuale', 'i valori base di adesso', null], ...combo]) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = nome;
        b.title = cosa;
        b.setAttribute('aria-pressed', String(nome === scelta));
        b.style.cssText =
          stileTasto +
          ';height:32px;padding:0 10px' +
          (nome === scelta ? ';background:#d9b45a;color:#111;font-weight:600;border-color:#d9b45a' : '');
        b.onclick = () => applicaCombinazione(nome, molt);
        fila.append(b);
      }
      d.append(fila);
      const spiega = document.createElement('div');
      spiega.style.cssText = 'color:#a99a80;font-size:12px;margin:2px 0 4px';
      spiega.textContent =
        scelta === 'Attuale'
          ? 'Attuale: i valori base di adesso.'
          : scelta + ': ' + combo.find(([n]) => n === scelta)[1] + '.';
      d.append(spiega);
    }

    // il cielo: vale per tutta la Lobby
    if (voci.has('generale|cielo')) {
      titolo(
        d,
        'Luce generale',
        'il trucco del gioco al posto della luce che rimbalza (in three.js «cielo»): vale per tutta la Lobby; col calcolo in Blender dentro le sale non serve'
      );
      riga(d, {
        chiave: 'generale|cielo',
        nome: 'Luce di riempimento (finta)',
        colore: voci.get('generale|cielo').colore,
        valore: val('generale|cielo'),
        cambia: v => {
          mettiValore('generale|cielo', v);
          attive.add('generale|cielo');
        }
      });
    }

    // luce calcolata (con la Bassa non c'è: la sala resta quella di prima)
    const sala = CALCOLATE[stanza],
      reg = sala && regoleSale[sala];
    if (reg && !bassa()) {
      titolo(d, 'Luce calcolata in Blender', 'vale con la grafica Media e Alta');
      for (const g of reg.gruppi()) {
        const k = `calcolata|${sala}|${g}`;
        riga(d, {
          chiave: k,
          nome: GRUPPI[g],
          valore: val(k),
          cambia: v => {
            mettiValore(k, v);
            reg.regola(...[0, 1, 2, 3].map(i => forza(val(`calcolata|${sala}|${i}`))));
          }
        });
      }
    }
    // sala poker: lampadario e applique (uguali per tutti) e la città
    if (stanza === 'Sala poker' && salaPoker?.pannello) {
      const sp = salaPoker.pannello;
      titolo(d, 'Sala poker', 'lampadario e applique li vedono tutti; 0-100 come prima nel tablet');
      for (const [chiave, nome] of [
        ['lampadario', 'Lampadario'],
        ['applique', 'Applique e bar']
      ]) {
        const st = sp.stato()[chiave];
        riga(d, {
          chiave,
          nome,
          colore: sp.colori[st.c]?.[1],
          valore: st.i,
          cambia: v => sp.cambia({ [chiave]: { c: sp.stato()[chiave].c, i: v } })
        });
        const col = document.createElement('div');
        col.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin:2px 0 8px 20px';
        sp.colori.forEach(([n, x], c) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.title = n;
          b.setAttribute('aria-label', nome + ': ' + n);
          b.style.cssText = `width:26px;height:26px;border-radius:50%;background:${x};border:2px solid ${c === st.c ? '#fff' : '#333'};cursor:pointer`;
          b.onclick = () => {
            sp.cambia({ [chiave]: { c, i: sp.stato()[chiave].i } });
            disegna();
          };
          col.append(b);
        });
        d.append(col);
      }
      // la città: 50 = come adesso (100%), 100 = quattro volte
      riga(d, {
        chiave: 'citta',
        nome: 'Luci della città',
        colore: '#7fa8ff',
        valore: Math.round(50 * Math.sqrt(sp.citta() / 100)),
        cambia: v => sp.mettiCitta(Math.round(100 * forza(v)))
      });
    }
    // luci del gioco e cose che brillano di questa sala (anche quelle che stanno in più sale): niente righe vuote,
    // niente colori neri; quelle nascoste adesso in fondo, chiuse
    const qui = [];
    for (const [k, v] of voci) {
      if (!v.bersagli.size || v.tipo === 'generale') continue;
      const x = dati(k, v);
      if (x.nero) continue;
      if (v.stanza !== stanza && !x.stanze.has(stanza)) continue;
      qui.push([k, v, x]);
    }
    // stesso nome più volte nella sala: si distinguono con quello che cambia tra loro (posto, colore), poi col numero
    const gruppi = new Map();
    for (const e of qui) {
      if (!gruppi.has(e[2].nome)) gruppi.set(e[2].nome, []);
      gruppi.get(e[2].nome).push(e);
    }
    const etichette = new Map(),
      conPosto = new Set();
    for (const [n, es] of gruppi) {
      const dovi = new Set(es.map(e => e[2].dove)),
        colori = new Set(es.map(e => e[1].colore && coloreParola(e[1].colore)));
      const viste = new Map();
      for (const [k, v, x] of es) {
        let s = n;
        if (es.length > 1) {
          const parti = [];
          if (dovi.size > 1) (parti.push(x.dove), conPosto.add(k));
          if (colori.size > 1 && v.colore) parti.push(coloreParola(v.colore));
          if (parti.length) s += ' — ' + parti.join(', ');
          viste.set(s, (viste.get(s) || 0) + 1);
          if (viste.get(s) > 1) s += ` (${viste.get(s)})`;
        }
        if (v.bersagli.size > 1 && v.tipo !== 'luce') s += ` ×${v.bersagli.size}`;
        etichette.set(k, s);
      }
    }
    const etichetta = ([k]) => etichette.get(k);
    const altrove = x =>
      [...x.stanze]
        .filter(s => s !== stanza)
        .map(nomeStanza)
        .join(', ');
    const scrivi = (box, [k, v, x]) => {
      const anche = altrove(x);
      riga(box, {
        chiave: k,
        nome: etichetta([k]),
        sotto: [conPosto.has(k) ? '' : x.dove, anche ? 'anche: ' + anche : ''].filter(Boolean).join(' · '),
        colore: v.colore,
        valore: val(k),
        occhio: true,
        cambia: y => {
          mettiValore(k, y);
          attive.add(k);
        }
      });
    };
    const nascoste = [];
    for (const [tipo, nome, sotto] of [
      ['luce', 'Luci del gioco', 'le luci di three.js: illuminano le persone e quello che non è calcolato'],
      ['brilla', 'Cose che brillano', 'lampadine, insegne, LED, neon: un colore che fa luce da solo'],
      ['piatta', 'Immagini piatte', 'quadri e schermi disegnati senza luce: si vedono accesi anche al buio'],
      ['speciale', 'Schermi speciali', 'pannello a tessere, ologramma, città…: 0 spento, sopra acceso']
    ]) {
      const tutte = qui.filter(([, v]) => v.tipo === tipo);
      nascoste.push(...tutte.filter(([, , x]) => x.nascosta));
      const viste = tutte.filter(([, , x]) => !x.nascosta);
      if (!viste.length) continue;
      titolo(d, `${nome} (${viste.length})`, sotto);
      for (const e of viste.sort((a, b) => etichetta(a).localeCompare(etichetta(b), 'it'))) scrivi(d, e);
    }
    if (nascoste.length) {
      const box = document.createElement('details');
      box.style.cssText = 'margin-top:12px';
      const s = document.createElement('summary');
      s.style.cssText = 'cursor:pointer;color:#a99a80';
      s.textContent = `Nascoste adesso (${nascoste.length}): si vedono solo in certi momenti`;
      box.append(s);
      for (const e of nascoste.sort((a, b) => etichetta(a).localeCompare(etichetta(b), 'it'))) scrivi(box, e);
      d.append(box);
    }
    // tasti
    const fila = document.createElement('div');
    fila.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-top:14px';
    const tasto = (testo, fai, oro = false) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = testo;
      b.style.cssText = `flex:1;min-width:120px;padding:10px;border-radius:10px;cursor:pointer;${oro ? 'border:0;background:#d9b45a;color:#111;font-weight:600' : 'border:1px solid #8a6d32;background:#1d1a17;color:#eee3cc'}`;
      b.onclick = () => fai(b);
      fila.append(b);
      return b;
    };
    // salva sul server: valgono subito per tutti (solo l'amministratore; due tocchi, per non sbagliare)
    if (admin() || PROVA) tasto('☁️ Salva sul server', b => salvaSulServer(b), true);
    tasto('📋 Copia i valori', () => {
      // tutto quello che vale adesso, come testo (per tenerne una copia o per luci-base.js)
      const testo = JSON.stringify(tuttiIValori(), null, 1);
      navigator.clipboard?.writeText(testo).catch(() => {});
      const area = document.createElement('textarea');
      area.value = testo;
      area.readOnly = true;
      area.style.cssText =
        'width:100%;height:120px;margin-top:8px;background:#000;color:#eee;border-radius:8px';
      d.append(area);
      area.select();
    });
    // tutto spento: ogni cursore di questa sala a 0 (13 dicembre 2026, il proprietario)
    tasto('⏻ Tutto spento (0)', () => {
      if (reg) {
        for (const g of reg.gruppi()) valori[`calcolata|${sala}|${g}`] = 0;
        reg.regola(...[0, 1, 2, 3].map(i => forza(val(`calcolata|${sala}|${i}`))));
      }
      // anche il cielo (vale per tutta la Lobby): per provare il buio vero
      for (const [k, v] of voci)
        if (v.stanza === stanza || v.tipo === 'generale') {
          valori[k] = 0;
          attive.add(k);
        }
      rifaiFoto();
      if (stanza === 'Sala poker' && salaPoker?.pannello) {
        const sp = salaPoker.pannello;
        sp.cambia({
          lampadario: { c: sp.stato().lampadario.c, i: 0 },
          applique: { c: sp.stato().applique.c, i: 0 }
        });
        sp.mettiCitta(0);
      }
      salva();
      disegna();
    });
    // ai valori base: si tolgono i cambiamenti di questo telefono per questa sala
    tasto('↺ Questa sala ai valori base', () => {
      for (const k of Object.keys(valori))
        if (k.split('|')[1] === stanza || (sala && k.startsWith(`calcolata|${sala}|`))) {
          delete valori[k];
          attive.add(k);
        }
      if (reg) reg.regola(...[0, 1, 2, 3].map(i => forza(val(`calcolata|${sala}|${i}`))));
      delete combinazioni[stanza];
      passo();
      salva();
      disegna();
    });
    d.append(fila);
    righeEsito = document.createElement('div');
    righeEsito.style.cssText = 'color:#d9b45a;font-size:12.5px;margin-top:8px;min-height:1em';
    righeEsito.setAttribute('role', 'status');
    d.append(righeEsito);
  }
  if (PROVA)
    window.pannelloLuciProva = { voci, cerca, dati, mostra, val, scene, roomOf, tuttiIValori, attive };
  // per il cruscotto del pannello di amministrazione: quante voci, da dove, quante cambiate e non salvate
  const riassunto = () => ({
    voci: Object.keys(tuttiIValori()).length,
    server: !!serverBase,
    cambiate: Object.keys(valori).length
  });
  return { zona: d, apri, consentito, riassunto };
}
