// Luci della Lobby 3D: la zona «💡 Luci» del pannello di amministrazione (pannello-admin.js, tondo «🛠», solo
// l'amministratore vero e le pagine di prova dell'anteprima) e i valori base per tutti.
// Dal 15 dicembre 2026, sera (il proprietario: «mi vanno bene se aggiungi altri 3 bei preset studiati, puoi togliere
// tutti i setting per le luci, mi bastano quelli, un generale off e on, salva sul server e basta») la zona ha solo:
// - per ogni sala «Attuale» e sei combinazioni (COMBINAZIONI): ognuna moltiplica la forza di ogni gruppo della sala
//   partendo dai valori base di adesso, non si sommano tra loro, «Attuale» torna com'era;
// - «Spegni tutto» / «Riaccendi»: tutta la Lobby al buio e di nuovo com'era (solo sul telefono dell'amministratore);
// - «Salva sul server» (due tocchi): quello che si vede diventa la base per tutti.
// Prima c'erano anche i cursori voce per voce, i nomi, il lampeggio e «Copia i valori» (commit fino al 15 dicembre).
// Le chiavi dei valori restano quelle di sempre: tipo|sala|nome|colore (luce del gioco, cosa che brilla, immagine
// piatta, schermo speciale), «calcolata|sala|gruppo» (0 faretti, 1 luci della sala, 2 LED e lumini, 3 schermo) e
// «generale|cielo». 50 = com'è nel codice, 0 spento, 100 quattro volte (la forza va col quadrato).
// Valori base: quelli salvati sul server (chiave luciBase, server/club/luci-lobby.js), che arrivano a tutti con
// l'elenco della Lobby; se il server non ha niente valgono quelli di luci-base.js. Valgono con tutte le grafiche (la
// luce calcolata c'è solo con Media e Alta; il codice voleva escludere la Bassa ma non l'ha mai fatto e resta così,
// scelta del proprietario). Una combinazione provata resta sul telefono dell'amministratore (localStorage) finché non
// la salva o torna ad «Attuale».
import * as THREE from 'three';
import { regoleSale } from './luci-calcolate.js?v=284395c582';
import { LUCI_BASE } from './luci-base.js?v=f620806d87';

const CHIAVE = 'binottoland-pannello-luci';
const PROVA = location.pathname.includes('/_prova');
const CALCOLATE = {
  Lobby: 'atrio',
  'Sala biliardo': 'biliardo',
  'Sala tavoli': 'tavoli',
  'Sala cinema': 'cinema',
  'Sala giochi': 'giochi'
};
const NOME_STANZA = { Lobby: 'Atrio' };
const nomeStanza = s => NOME_STANZA[s] || s;
const forza = v => (v / 50) ** 2;
const PREFISSI = /^(luce|brilla|piatta|speciale|generale|calcolata)\|/;

// ---- le combinazioni: [nome, cosa cambia, forza per gruppo] ----
// Gruppi: faretti, sala (luci della sala), led (LED e lumini), schermo (luce calcolata, solo Media e Alta), luci (luci
// del gioco), brilla (cose che brillano), piatte (immagini). Un gruppo che manca resta com'è. Le prime tre del
// pomeriggio del 15 dicembre; le altre tre studiate dopo, guardando com'è fatta ogni sala.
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
    ],
    [
      'Lampadari protagonisti',
      'la luce viene dai due lampadari e dal bancone, il soffitto resta scuro',
      { sala: 0.45, faretti: 0.7, luci: 1.7, brilla: 1.3 }
    ],
    [
      'Vetrine accese',
      'macchinette, distributori e insegne che si vedono da lontano',
      { sala: 0.55, faretti: 0.9, luci: 0.8, brilla: 1.9, piatte: 1.5 }
    ],
    [
      'Mattina presto',
      'luce chiara e fresca, poche lampade accese',
      { sala: 1.3, faretti: 0.8, led: 0.7, luci: 1.1, brilla: 0.7 }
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
    ],
    [
      'Luna park',
      'luci colorate forti, viola, azzurro e rosa su tutta la sala',
      { sala: 0.5, led: 1.3, luci: 1.8, brilla: 1.5 }
    ],
    [
      'Torneo',
      'sala chiara e schermi ben leggibili, per giocare sul serio',
      { sala: 1.2, faretti: 1.3, luci: 1, brilla: 1, piatte: 1.4 }
    ],
    [
      'Ultima partita',
      'tutto spento tranne gli schermi dei giochi',
      { sala: 0.2, faretti: 0.4, led: 0.8, luci: 0.6, brilla: 1.2, piatte: 1.7 }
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
    ['Piena luce', 'tutta la sala chiara', { sala: 1.6, faretti: 1.2, luci: 1.4 }],
    [
      'Fumo e whisky',
      'penombra calda, faretti sul tavolo e luci basse alle pareti',
      { sala: 0.45, faretti: 1.2, led: 1.4, luci: 0.6, brilla: 1.4 }
    ],
    [
      'Finale del torneo',
      'faretti al massimo sul tavolo, la sala si vede ancora',
      { sala: 0.8, faretti: 1.8, led: 1, luci: 1 }
    ],
    [
      'Neon del bar',
      "il tavolo in ombra, risaltano l'insegna ad anelli e le strisce luminose",
      { sala: 0.4, faretti: 0.9, led: 1.3, luci: 0.7, brilla: 1.8 }
    ]
  ],
  // sala bowling (18 dicembre 2026): tre luci del gioco (piste vicine, piste lontane, divani), i neon lungo le piste
  // e i faretti (brilla), il muro LED e gli schermi (piatte)
  'Sala bowling': [
    [
      'Sala al neon',
      'sala più scura, neon delle piste e muro LED che spiccano',
      { luci: 0.55, brilla: 1.5, piatte: 1.2 }
    ],
    ['Piena luce', 'tutta la sala chiara, per guardarla bene', { luci: 1.8, brilla: 1, piatte: 0.9 }],
    [
      'Serata disco',
      'quasi buio: restano i neon, il muro LED e gli schermi',
      { luci: 0.25, brilla: 1.9, piatte: 1.5 }
    ],
    ['Torneo', 'piste ben illuminate e schermi dei punti leggibili', { luci: 1.4, brilla: 0.9, piatte: 1.3 }],
    ['Neon bassi', 'luce morbida, i neon delle piste appena accesi', { luci: 0.9, brilla: 0.6, piatte: 0.8 }],
    [
      'Solo il muro LED',
      'sala in penombra e muro LED al massimo, per le proiezioni',
      { luci: 0.4, brilla: 0.7, piatte: 1.9 }
    ]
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
    ['Piena luce', 'tutta la sala chiara', { sala: 1.8, faretti: 1.2, luci: 1.4 }],
    [
      'Circolo del pomeriggio',
      'chiara e tranquilla, come con la luce dalle finestre',
      { sala: 1.4, faretti: 0.9, led: 0.9, luci: 1.2, brilla: 0.9 }
    ],
    [
      'Notte di poker',
      'solo i tavoli illuminati, il resto quasi buio',
      { sala: 0.3, faretti: 1.6, led: 0.8, luci: 0.6, brilla: 1.2 }
    ],
    [
      'Lampade basse',
      'la luce viene dalle lampade sopra i tavoli e dalle applique',
      { sala: 0.6, faretti: 0.8, led: 1.5, luci: 0.8, brilla: 1.6 }
    ]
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
    ['Intervallo', 'luci in sala accese, si vede tutto', { sala: 2.5, schermo: 0.8 }],
    [
      "Sala d'epoca",
      'applique e strisce dorate accese, come un vecchio cinema',
      { sala: 0.8, led: 1.4, luci: 0.8, brilla: 1.5 }
    ],
    [
      'Titoli di coda',
      'le luci si stanno riaccendendo piano',
      { sala: 0.4, led: 1.3, schermo: 1.1, luci: 0.5 }
    ],
    [
      'Luci al massimo',
      'tutto acceso, per guardare la sala',
      { sala: 3, faretti: 1.5, led: 1.2, schermo: 1, luci: 1.5, brilla: 1.2 }
    ]
  ],
  'Sala poker': [
    ['Serata al tavolo', 'luci più basse e calde, lampade più accese', { luci: 0.7, brilla: 1.2 }],
    ['Fuoco e candele', 'quasi solo il caminetto e le lampade', { luci: 0.4, brilla: 1.5 }],
    ['Luce piena', 'tutta la sala chiara', { luci: 1.6 }],
    [
      'Mezzanotte',
      'sala scura, resta la luce della città dalle finestre',
      { luci: 0.3, brilla: 1, piatte: 1.3 }
    ],
    ['Lusso', 'lampade, bar e quadri che brillano', { luci: 1.2, brilla: 1.6, piatte: 1.2 }],
    ['Dopo il torneo', 'luci morbide e uguali, nessuna che spicca', { luci: 0.9, brilla: 0.8 }]
  ]
};
const STANZE = Object.keys(COMBINAZIONI);
const GRUPPO_CALCOLATO = ['faretti', 'sala', 'led', 'schermo'];
// il gruppo di una chiave
const gruppoDi = k =>
  k.startsWith('calcolata|')
    ? GRUPPO_CALCOLATO[Number(k.split('|')[2])]
    : { luce: 'luci', brilla: 'brilla', piatta: 'piatte' }[k.split('|')[0]];
const ORO = '#d9b45a',
  GRIGIO = '#a99a80';
const stileTasto =
  'width:auto;min-height:0;margin:0;font-weight:400;border:1px solid #8a6d32;background:#1d1a17;color:#eee3cc;border-radius:10px;cursor:pointer;font:inherit';

export function creaPannelloLuci({ scene, roomOf, pos, isAdmin, app, grafica }) {
  // solo l'amministratore vero (isAdmin vale anche per chi ha i BTN per aprire la porta segreta)
  const admin = () => (app ? app.me?.()?.security === true : isAdmin());
  const consentito = () => PROVA || admin();
  // i valori base: quelli salvati sul server dall'amministratore, se no quelli del file (luci-base.js)
  let serverBase = null,
    serverQuando = 0;
  const base = () => serverBase ?? LUCI_BASE;
  const bassa = () => String(grafica?.() || '').toLowerCase() === 'bassa';
  let valori = {};
  try {
    valori = JSON.parse(localStorage.getItem(CHIAVE) || '{}');
  } catch {}
  const salva = () => localStorage.setItem(CHIAVE, JSON.stringify(valori));
  // «Spegni tutto»: tutte le luci a 0 finché non si riaccende (non si scrive niente: ricaricando tornano accese)
  let spento = false;
  // il valore che vale adesso per una chiave: spento, se no quello di questo telefono, se no quello base, se no 50
  const val = k => (spento ? 0 : (valori[k] ?? base()[k] ?? 50));

  // ---- cosa c'è nella Lobby: luci e materiali che brillano, raggruppati sotto una chiave che resta uguale ----
  const voci = new Map(); // chiave -> { stanza, tipo, colore, bersagli: Set }
  const tracce = new WeakMap(); // luce o materiale -> { base, scritto } per riapplicare la forza
  const salaDi = new Map(); // luce, materiale o pezzo -> le sale dove si vede
  const centro = new THREE.Vector3(),
    scatola = new THREE.Box3();
  const hex = c => '#' + c.getHexString();
  const mobile = o => {
    for (let p = o; p; p = p.parent) if (p.userData.mobile || p.userData.pannelloNo) return true;
    return false;
  };
  function voce(chiave, dati, bersaglio, stanza) {
    if (!voci.has(chiave)) voci.set(chiave, { ...dati, bersagli: new Set() });
    voci.get(chiave).bersagli.add(bersaglio);
    if (!salaDi.has(bersaglio)) salaDi.set(bersaglio, new Set());
    salaDi.get(bersaglio).add(stanza);
  }
  function nomeDi(o, m) {
    if (m?.name) return m.name;
    for (let p = o; p; p = p.parent) if (p.name) return p.name;
    return '';
  }
  function cerca() {
    scene.updateMatrixWorld(true);
    salaDi.clear();
    scene.traverse(o => {
      if (mobile(o)) return;
      if (o.isLight && !o.isHemisphereLight && !o.userData.segnaposto && !o.isAmbientLight) {
        o.getWorldPosition(centro);
        const stanza = roomOf(centro.x, centro.z);
        const tipo = o.isSpotLight ? 'Faretto' : o.isPointLight ? 'Luce' : 'Luce diffusa';
        // la forza e il colore della prima volta: chi cambia da solo (le luci del cinema col film) resta una voce sola
        const i = (o.userData.forzaPannello ??= o.intensity);
        const c = (o.userData.colorePannello ??= hex(o.color));
        voce(
          `luce|${stanza}|${tipo}|${c}|${Math.round(i * 100)}`,
          { stanza, tipo: 'luce', colore: c },
          o,
          stanza
        );
        return;
      }
      if (o.isHemisphereLight) {
        voce('generale|cielo', { stanza: '*', tipo: 'generale', colore: hex(o.color) }, o, '*');
        return;
      }
      if (!(o.isMesh || o.isSprite || o.isPoints)) return;
      const mats = [].concat(o.material);
      // schermi speciali (programmi propri: pannello a tessere, ologramma, città…): solo acceso o spento
      if (mats.some(m => m?.isShaderMaterial || m?.isSpriteMaterial || m?.isPointsMaterial)) {
        scatola.setFromObject(o).getCenter(centro);
        const st = roomOf(centro.x, centro.z);
        voce(
          `speciale|${st}|${nomeDi(o, mats[0]) || 'senza nome'}`,
          { stanza: st, tipo: 'speciale', colore: '' },
          o,
          st
        );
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
        const k = `${piatta ? 'piatta' : 'brilla'}|${stanza}|${nomeDi(o, m) || 'senza nome'}|${col}`;
        voce(k, { stanza, tipo: piatta ? 'piatta' : 'brilla', colore: col }, m, stanza);
      }
    });
    doppioni();
  }
  // un materiale usato in più sale era in una voce per sala, e vinceva l'ultima voce con un valore (nell'ordine dei
  // valori base): resta solo in quella, così l'aspetto non cambia
  function doppioni() {
    const dove = new Map();
    for (const [k, v] of voci)
      for (const b of v.bersagli) {
        if (!dove.has(b)) dove.set(b, []);
        dove.get(b).push(k);
      }
    const ordine = [...new Set([...Object.keys(base()), ...Object.keys(valori)])];
    const conta = k => valori[k] ?? base()[k] ?? 50;
    for (const [b, ks] of dove) {
      if (ks.length < 2) continue;
      const conValore = ks.filter(k => conta(k) !== 50).sort((a, c) => ordine.indexOf(a) - ordine.indexOf(c));
      const vince = conValore.at(-1) ?? ks[0];
      for (const k of ks) if (k !== vince) voci.get(k).bersagli.delete(b);
    }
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
  const prima = scene.onBeforeRender;
  scene.onBeforeRender = function (...a) {
    prima?.apply(this, a);
    if (attive.size) passo();
  };
  const regolaSale = () => {
    for (const [sala, r] of Object.entries(regoleSale))
      r.regola(...[0, 1, 2, 3].map(g => forza(val(`calcolata|${sala}|${g}`))));
  };
  function attiva() {
    for (const k of new Set([...Object.keys(base()), ...Object.keys(valori)]))
      if (val(k) !== 50 && PREFISSI.test(k) && !k.startsWith('calcolata|')) attive.add(k);
    regolaSale();
  }
  // tutte le voci tornano a farsi riapplicare (dopo spegni o riaccendi, o quando cambiano i valori base)
  function tutteAttive(altre = []) {
    for (const k of new Set([...voci.keys(), ...altre])) if (!k.startsWith('calcolata|')) attive.add(k);
    attiva();
    rifaiFoto();
  }
  // i valori base sono cambiati (server): si rifà la ricerca (i doppioni dipendono dai valori) e le chiavi che c'erano
  // prima e non ci sono più si rimettono com'erano
  function riapplica(vecchie) {
    if (!voci.size) return;
    cerca();
    tutteAttive([...vecchie, ...Object.keys(base())]);
    if (aperto()) disegna();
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
  // valori base salvati sul server: arrivano con l'elenco della Lobby (app.luciBase, portafoglio-app.js)
  let attesa = null; // il salvataggio mandato, finché il server non lo rimanda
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
  // (fino al 17 dicembre 2026 per l'amministratore restavano accese le luci di tutte le sale, per le prove coi cursori:
  // passavano i muri e lui vedeva in ogni sala la luce delle altre. Ora le vede come tutti, luci.js)
  setInterval(seCambiaServer, 1000);
  // cambiate le luci: le foto dei riflessi delle sale si rifanno (dopo un attimo)
  let fotoT = 0;
  const rifaiFoto = () => {
    clearTimeout(fotoT);
    fotoT = setTimeout(() => Object.values(regoleSale).forEach(r => r.rifaiFoto?.()), 700);
  };

  // ---- combinazioni ----
  // le chiavi che una combinazione cambia: la luce calcolata della sala e le luci, le cose che brillano e le immagini
  // che si vedono in quella sala (senza i colori neri, che moltiplicati restano neri)
  function chiaviDella(stanza) {
    const sala = CALCOLATE[stanza],
      out = [];
    if (sala && regoleSale[sala])
      for (const g of regoleSale[sala].gruppi()) out.push(`calcolata|${sala}|${g}`);
    for (const [k, v] of voci) {
      if (!v.bersagli.size || !['luce', 'brilla', 'piatta'].includes(v.tipo) || v.colore === '#000000')
        continue;
      if (v.stanza === stanza || [...v.bersagli].some(b => salaDi.get(b)?.has(stanza))) out.push(k);
    }
    return out;
  }
  // quale combinazione si vede adesso in una sala: quella i cui valori sono tutti uguali a quelli di adesso
  const valoreCon = (k, molt) =>
    Math.max(0, Math.min(1000, Math.round((base()[k] ?? 50) * Math.sqrt(molt?.[gruppoDi(k)] ?? 1))));
  function sceltaIn(stanza) {
    const ks = chiaviDella(stanza);
    for (const [nome, , molt] of [['Attuale', '', null], ...COMBINAZIONI[stanza]])
      if (ks.every(k => (valori[k] ?? base()[k] ?? 50) === valoreCon(k, molt))) return nome;
    return null;
  }
  function applica(stanza, molt) {
    for (const k of chiaviDella(stanza)) {
      const v = valoreCon(k, molt);
      if (v === (base()[k] ?? 50)) delete valori[k];
      else valori[k] = v;
      if (!k.startsWith('calcolata|')) attive.add(k);
    }
    regolaSale();
    salva();
    rifaiFoto();
    disegna();
  }

  // ---- salvataggio ----
  // tutto quello che vale adesso (base più cambiamenti), senza le voci rimaste vuote (doppioni assorbiti)
  function tuttiIValori() {
    const tutti = {};
    for (const k of Object.keys({ ...base(), ...valori })) {
      const x = valori[k] ?? base()[k] ?? 50;
      if (x === 50 || !PREFISSI.test(k)) continue;
      if (voci.get(k)?.bersagli.size === 0) continue;
      tutti[k] = x;
    }
    return tutti;
  }
  let conferma = 0;
  function salvaSulServer(b) {
    if (spento) return esito('Prima riaccendi: col buio salveresti tutto spento.');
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
    // subito anche qui: quello che si vede diventa la base, il telefono non tiene più cambiamenti
    const vecchie = Object.keys(base());
    serverBase = tutti;
    serverQuando = Date.now();
    attesa = mandato ? { da: serverQuando - 60000 } : null;
    if (attesa) {
      const questa = attesa;
      setTimeout(() => {
        if (attesa !== questa) return;
        attesa = null;
        esito('Il server non ha risposto: le luci sono solo su questo telefono. Riprova.');
      }, 10000);
    }
    valori = {};
    salva();
    riapplica(vecchie);
    disegna();
    esito(mandato ? 'Mandato al server…' : 'Prova senza server: salvato solo qui (pagina di prova).');
  }

  // ---- la zona ----
  const d = document.createElement('div');
  d.className = 'zona-luci';
  const aperto = () => !!d.closest('dialog')?.open;
  let stanza = 'Lobby';
  let righeEsito = null;
  const esito = testo => {
    if (righeEsito?.isConnected) righeEsito.textContent = testo;
  };
  // la zona si apre sulla sala dove sei
  const apri = () => {
    const p = pos();
    stanza = roomOf(p.x, p.z);
    if (!STANZE.includes(stanza)) stanza = 'Lobby';
    cerca();
    disegna();
  };
  const pezzo = (tag, stile, testo = '') => {
    const e = document.createElement(tag);
    e.style.cssText = stile;
    if (testo) e.textContent = testo;
    return e;
  };
  function disegna() {
    d.replaceChildren();
    // la sala
    const scelta = document.createElement('select');
    scelta.setAttribute('aria-label', 'Sala');
    scelta.style.cssText =
      'width:100%;margin:0 0 10px;min-height:0;padding:8px;border-radius:10px;border:1px solid #8a6d32;background:#1d1a17;color:#eee3cc;font:inherit';
    for (const n of STANZE) scelta.append(new Option(nomeStanza(n), n));
    scelta.value = stanza;
    scelta.onchange = () => {
      stanza = scelta.value;
      scelta.blur(); // i tasti tornano alla Lobby (WASD), non alla lista
      disegna();
    };
    d.append(scelta);
    // le combinazioni: «Attuale» e sei, due per riga, col nome e cosa cambia
    const ora = spento ? null : sceltaIn(stanza);
    const griglia = pezzo('div', 'display:grid;grid-template-columns:1fr 1fr;gap:8px');
    for (const [nome, cosa, molt] of [
      ['Attuale', 'i valori base di adesso', null],
      ...COMBINAZIONI[stanza]
    ]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-pressed', String(nome === ora));
      b.style.cssText =
        stileTasto +
        ';text-align:left;padding:9px 10px;display:flex;flex-direction:column;gap:2px' +
        (nome === ora ? `;background:${ORO};color:#1d1408;border-color:${ORO}` : '');
      b.append(
        pezzo('span', 'font-weight:600;font-size:14px', nome),
        pezzo('span', `font-size:11.5px;line-height:1.3;color:${nome === ora ? '#3a2a10' : GRIGIO}`, cosa)
      );
      b.onclick = () => {
        if (spento) return esito('Prima riaccendi le luci.');
        applica(stanza, molt);
      };
      griglia.append(b);
    }
    d.append(griglia);
    if (!ora && !spento)
      d.append(
        pezzo(
          'div',
          `color:${GRIGIO};font-size:12px;margin-top:6px`,
          'Adesso in questa sala ci sono valori misti (cambiati a mano prima): scegli una combinazione.'
        )
      );
    if (bassa())
      d.append(
        pezzo(
          'div',
          `color:${GRIGIO};font-size:12px;margin-top:6px`,
          'Con la grafica Bassa la luce calcolata non c’è: le combinazioni si vedono meglio con Media o Alta.'
        )
      );
    // in fondo: spegni o riaccendi tutto, salva sul server
    const fila = pezzo('div', 'display:flex;gap:8px;flex-wrap:wrap;margin-top:14px');
    const generale = document.createElement('button');
    generale.type = 'button';
    generale.textContent = spento ? '💡 Riaccendi' : '⏻ Spegni tutto';
    generale.setAttribute('aria-pressed', String(spento));
    generale.style.cssText = stileTasto + ';flex:1;min-width:130px;padding:11px';
    generale.onclick = () => {
      spento = !spento;
      tutteAttive(Object.keys(base()));
      disegna();
    };
    const salvaB = document.createElement('button');
    salvaB.type = 'button';
    salvaB.textContent = '☁️ Salva sul server';
    salvaB.style.cssText = `${stileTasto};flex:1;min-width:130px;padding:11px;border:0;background:${ORO};color:#111;font-weight:600`;
    salvaB.onclick = () => salvaSulServer(salvaB);
    if (admin() || PROVA) fila.append(generale, salvaB);
    else fila.append(generale);
    d.append(fila);
    d.append(
      pezzo(
        'div',
        `color:${GRIGIO};font-size:12px;margin-top:8px`,
        (spento
          ? 'Tutta la Lobby è spenta, solo qui. '
          : 'Una combinazione la vedi solo tu finché non tocchi «Salva sul server». ') +
          (serverBase
            ? `Base salvata sul server${serverQuando > 1 ? ' il ' + new Date(serverQuando).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' }) : ''}.`
            : 'Base del file luci-base.js.')
      )
    );
    righeEsito = pezzo('div', `color:${ORO};font-size:12.5px;margin-top:6px;min-height:1em`);
    righeEsito.setAttribute('role', 'status');
    d.append(righeEsito);
  }

  // per il cruscotto del pannello di amministrazione: quante voci, da dove, quante cambiate e non salvate
  const riassunto = () => ({
    voci: Object.keys(tuttiIValori()).length,
    server: !!serverBase,
    cambiate: Object.keys(valori).length
  });
  if (PROVA) window.pannelloLuciProva = { voci, cerca, val, scene, roomOf, tuttiIValori, attive, sceltaIn };
  return { zona: d, apri, consentito, riassunto };
}
