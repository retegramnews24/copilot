// Binotto GT (docs/binotto-gt.md): da soli col cronometro, o corsa in più giocatori dentro l'app (?multiplayer=1).
// Qui: ciclo del gioco a passo fisso, comandi (tastiera, joypad, tasti a schermo), tre viste, cruscotto e menu.
// La guida sta in fisica.js, la pista in pista.js, il cronometro in giro.js, la corsa con gli altri in corsa.js;
// ?pilota fa guidare il pilota automatico.
import * as THREE from 'three';
import { fondo, localizza, partenza, urtaBarriere } from './pista.js?v=8016fb0979';
import { PISTE, PISTA_BASE, pistaDa, pistaEsiste, nomePista } from './circuiti.js?v=ba3c024494';
import { nuovaAuto, passo, PASSO, compressioni, GT } from './fisica.js?v=fadb298910';
import { nuovoGiro, aggiornaGiro, sporca, scriviTempo, scriviDelta } from './giro.js?v=0722dc43dd';
import { creaScena } from './scena.js?v=01546de2d7';
import { creaAuto } from './auto3d.js?v=9a06b8ebda';
import { creaSuoni } from './suoni.js?v=3ded27617e';
import { pilotaAutomatico } from './pilota.js?v=99e3a5b80f';
import { creaCorsa } from './corsa.js?v=67b373c86d';
import { readAppearance } from '../appearance.js?v=44261e149e';

const $ = id => document.getElementById(id);
// giro migliore ricordato sul dispositivo, pista per pista (l'Autodromo ha la chiave di prima)
const chiaveRecord = id => 'binotto-gt-migliore-' + id;
const CHIAVE_PISTA = 'binotto-gt-pista';
const CHIAVE_AIUTI = 'binotto-gt-aiuti';
const leggi = (k, base) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? base;
  } catch {
    return base;
  }
};
const scrivi = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* memoria del browser piena o chiusa: pazienza */
  }
};
const parametri = new URLSearchParams(location.search);
const automatico = parametri.has('pilota');
const inApp = parent !== window;
const multi = parametri.get('multiplayer') === '1' && inApp;
// all'app: «binotto-gt:<nome>» (binotto-gt-link.js)
const all = (tipo, dati = {}) =>
  inApp && parent.postMessage({ type: 'binotto-gt:' + tipo, ...dati }, location.origin);

// --- scena
const renderer = new THREE.WebGLRenderer({
  antialias: devicePixelRatio < 2,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
$('scena').append(renderer.domElement);
// la pista: quella dell'indirizzo (?pista=), se no l'ultima scelta (le 14 piste: circuiti.js)
// (in corsa decide la stanza: si parte dall'Autodromo finché non arriva lo stato)
let pistaId =
  [parametri.get('pista'), multi ? null : leggi(CHIAVE_PISTA, null)].find(pistaEsiste) || PISTA_BASE;
let pista = pistaDa(pistaId);
let scena = creaScena(pista, renderer);
// colori del personaggio: scocca come la maglietta, striscia come i pantaloncini (scelta del proprietario)
let look = {};
try {
  look = readAppearance();
} catch {
  /* niente personaggio salvato: colori di base */
}
const disegno = creaAuto({ scocca: look.shirt, striscia: look.shorts, abitacolo: true });
scena.add(disegno.gruppo);
const camera = new THREE.PerspectiveCamera(60, 1, 0.3, 1600);
// Seduti a un cabinato della Lobby 3D (docs/binotto-gt.md, «Il gioco dentro la Lobby»): la corsa si disegna piccola,
// 336 × 288 come lo schermo piatto del cabinato (56 × 48 cm), e si copia su una tela che la Lobby mette sullo schermo del cabinato (lobby3d/gt-cabinato.js legge
// window.gtSchermo: la tela, quante volte è cambiata, lo sterzo per le braccia sul volante, i tasti a schermo della
// Lobby e la fotografia della corsa per chi guarda da vicino)
const video = document.createElement('canvas');
video.width = 336;
video.height = 288;
const videoG = video.getContext('2d');
const gtSchermo = (window.gtSchermo = {
  canvas: video,
  nuovo: 0,
  sterzo: 0,
  // tastiera della Lobby (seduti al cabinato la pagina del gioco non ha il fuoco): come un tasto vero qui
  tastiera(tipo, code, key, repeat = false) {
    dispatchEvent(new KeyboardEvent(tipo, { code, key, repeat }));
  },
  // tasti a schermo della Lobby: sinistra, destra, gas, freno (tenuti), su e giù (marce)
  tasto(nome, giu) {
    if (nome === 'su' || nome === 'giu') {
      if (giu) cambiaMarcia(nome === 'su' ? 1 : -1);
    } else if (nome in schermo) schermo[nome] = !!giu;
  },
  // [x, z, direzione, velocità, sterzo, freno, rollio, beccheggio] della mia auto e [x, z, direzione] delle altre
  fotografia() {
    if (!auto) return null;
    const s = [
      auto.x,
      auto.z,
      auto.h,
      Math.hypot(auto.u, auto.v),
      this.sterzo,
      auto.frena ? 1 : 0,
      auto.roll || 0,
      auto.pitch || 0
    ];
    for (const a of corsa?.altreAuto?.() || []) if (s.length < 8 + 3 * 7) s.push(a.x, a.z, a.h);
    return s.map(v => Math.round(v * 100) / 100);
  }
});
let videoAcceso = false,
  videoAt = 0,
  liveAt = 0;
// sullo schermo del cabinato: velocità e marcia a sinistra, posto o tempo del giro a destra
function scritteVideo() {
  const g = videoG,
    W = video.width,
    H = video.height;
  // in alto: in basso c'è il volante davanti
  const y = 18;
  g.fillStyle = 'rgba(8,9,12,0.62)';
  g.fillRect(0, 0, W, 36);
  g.font = '700 17px ui-monospace, Menlo, monospace';
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  g.fillStyle = '#f3efe4';
  g.fillText($('velocita').textContent + ' km/h', 12, y);
  g.fillStyle = '#f2c230';
  g.fillText($('marcia').textContent, 114, y);
  g.textAlign = 'right';
  g.fillStyle = '#f3efe4';
  g.fillText($('posto').hidden ? $('tempo').textContent : $('posto').textContent, W - 12, y);
}
function misura() {
  if (videoAcceso) {
    renderer.setPixelRatio(1);
    renderer.setSize(video.width, video.height, false);
    camera.aspect = video.width / video.height;
    camera.updateProjectionMatrix();
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const w = innerWidth,
    h = innerHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', misura);
misura();

// --- stato
const suoni = creaSuoni();
const aiuti = { abs: true, trazione: true, cambioAMano: false, ...leggi(CHIAVE_AIUTI, {}) };
let auto, giro;
let vista = 0; // 0 dietro, 1 cofano, 2 abitacolo
let inGioco = false,
  inPausa = false,
  fuoriAvvisato = false;
const camPos = new THREE.Vector3(),
  camGuarda = new THREE.Vector3();

let avvisoFino = 0;
function avvisa(testo, tipo = '') {
  const a = $('avviso');
  a.textContent = testo;
  a.className = 'visto ' + tipo;
  avvisoFino = performance.now() + 2600;
}

const corsa = multi
  ? creaCorsa({ scena, pista, invia: packet => all('send', { packet }), avvisa, suoni })
  : null;

function mettiAuto(posto) {
  auto = nuovaAuto(posto.x, posto.z, posto.h);
  auto.indice = posto.indice;
  giro = nuovoGiro(pista, leggi(chiaveRecord(pistaId), null));
  aggiornaGiro(giro, localizza(pista, auto.x, auto.z, auto.indice).s, 0);
  camPos.set(auto.x - Math.sin(auto.h) * 7, 2.6, auto.z - Math.cos(auto.h) * 7);
  fuoriAvvisato = false;
  scriviCruscotto();
}
const nuovaPartenza = () => mettiAuto(partenza(pista));

// --- cambio di pista (menu del Singolo; in corsa la decide la stanza, anche gara per gara nel campionato): scena nuova,
// auto e altre auto spostate lì, la vecchia liberata, giro migliore di quella pista
function liberaScena(s) {
  s.traverse(o => {
    o.geometry?.dispose?.();
    for (const m of [].concat(o.material || [])) {
      for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
      m.dispose?.();
    }
  });
}
function scriviPista() {
  $('sottotitolo').textContent = inPausa
    ? multi
      ? 'Menu · gli altri continuano a correre'
      : 'Pausa · ' + nomePista(pistaId)
    : nomePista(pistaId) + (multi ? '' : ' · giro libero col cronometro');
  if ($('scelta-pista')) $('scelta-pista').value = pistaId;
  // in alto, sotto i tasti: il circuito di adesso (in corsa anche la gara del campionato)
  $('circuito').textContent = (multi && corsa?.scrittaGara()) || nomePista(pistaId);
}
function cambiaPista(id) {
  if (!pistaEsiste(id) || id === pistaId) return false;
  pistaId = id;
  pista = pistaDa(id);
  const vecchia = scena;
  scena = creaScena(pista, renderer);
  scena.add(disegno.gruppo);
  corsa?.cambia(scena, pista);
  liberaScena(vecchia);
  if (!multi) {
    scrivi(CHIAVE_PISTA, id);
    nuovaPartenza();
  }
  scriviPista();
  return true;
}
window.binottoGTPista = () => pistaId; // per le prove
// menu del Singolo: le 14 piste con la lunghezza; in corsa la sceglie chi crea, nella stanza
for (const p of PISTE)
  $('scelta-pista').add(new Option(p.nome + ' · ' + p.km.toFixed(1).replace('.', ',') + ' km', p.id));
$('riga-pista').hidden = multi;
$('scelta-pista').addEventListener('change', e => {
  cambiaPista(e.target.value);
  e.target.blur(); // le frecce tornano a guidare
});
scriviPista();

// auto rimessa in mezzo alla pista nel punto più vicino, ferma e dritta; il giro conta ma non vale per il record
function rimetti() {
  if (corsa?.ferma() || corsa?.spettatore()) return;
  const l = localizza(pista, auto.x, auto.z, auto.indice);
  const p = l.p;
  Object.assign(auto, { x: p.x, z: p.z, h: Math.atan2(p.tx, p.tz), u: 0, v: 0, r: 0, indice: l.i });
  if (auto.marcia < 1) auto.marcia = 1;
  auto.pitch = auto.pitchV = auto.roll = auto.rollV = auto.sterzo = 0;
  sporca(giro);
  corsa?.segnaRimessa();
  avvisa('Rimesso in pista\ngiro non valido per il record', 'peggio');
}

// --- comandi
const tasti = new Set();
const schermo = { sinistra: false, destra: false, gas: false, freno: false };
let joypad = null;
const premuti = new Map(); // tasti del joypad già premuti (per agire una volta sola)
function cambiaMarcia(verso) {
  if (!aiuti.cambioAMano) return;
  auto.chiesta = verso;
}
addEventListener('keydown', e => {
  if (e.repeat) return;
  tasti.add(e.code);
  suoni.avvia();
  if (e.code === 'Escape' || e.code === 'KeyP') pausa(!inPausa);
  else if (!inGioco || inPausa) return;
  else if (e.code === 'KeyR') rimetti();
  else if (e.code === 'KeyC') cambiaVista();
  else if (e.code === 'KeyE') cambiaMarcia(1);
  else if (e.code === 'KeyQ') cambiaMarcia(-1);
  else if (corsa?.spettatore() && (e.code === 'ArrowLeft' || e.code === 'ArrowRight'))
    corsa.cambiaSeguito(e.code === 'ArrowLeft' ? -1 : 1);
  if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
});
addEventListener('keyup', e => tasti.delete(e.code));
addEventListener('blur', () => tasti.clear());
for (const b of document.querySelectorAll('[data-tasto]')) {
  const nome = b.dataset.tasto;
  const giu = e => {
    e.preventDefault();
    suoni.avvia();
    b.classList.add('premuto');
    if (nome === 'su' || nome === 'giu') return cambiaMarcia(nome === 'su' ? 1 : -1);
    if (corsa?.spettatore() && (nome === 'sinistra' || nome === 'destra'))
      return corsa.cambiaSeguito(nome === 'sinistra' ? -1 : 1);
    schermo[nome] = true;
    try {
      b.setPointerCapture(e.pointerId); // il tasto resta premuto anche se il dito scivola un po' fuori
    } catch {
      /* dito già sparito */
    }
  };
  const su = () => {
    schermo[nome] = false;
    b.classList.remove('premuto');
  };
  b.addEventListener('pointerdown', giu);
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, su);
}
addEventListener('contextmenu', e => e.preventDefault());

function leggiJoypad() {
  const pads = navigator.getGamepads?.() || [];
  joypad = [...pads].find(p => p && p.connected) || null;
  if (!joypad) return null;
  const b = i => joypad.buttons[i] || { value: 0, pressed: false };
  const una = (i, fai) => {
    const giu = b(i).pressed;
    if (giu && !premuti.get(i)) fai();
    premuti.set(i, giu);
  };
  una(9, () => pausa(!inPausa));
  if (inGioco && !inPausa) {
    una(3, cambiaVista);
    una(8, rimetti);
    una(5, () => cambiaMarcia(1)); // dorsale destro: sali
    una(4, () => cambiaMarcia(-1)); // dorsale sinistro: scendi
  }
  let x = joypad.axes[0] || 0;
  x = Math.abs(x) < 0.08 ? 0 : (x - Math.sign(x) * 0.08) / 0.92;
  return {
    sterzo: -Math.sign(x) * x * x * 0.4 - x * 0.6, // un po' più dolce al centro
    gas: b(7).value,
    freno: b(6).value,
    manoFreno: b(0).pressed
  };
}

function comandi() {
  if (automatico) return { ...pilotaAutomatico(pista, auto), aiuti };
  const pad = leggiJoypad();
  const k = c => tasti.has(c);
  const sx = k('ArrowLeft') || k('KeyA') || schermo.sinistra,
    dx = k('ArrowRight') || k('KeyD') || schermo.destra;
  const gas = k('ArrowUp') || k('KeyW') || schermo.gas ? 1 : 0;
  const freno = k('ArrowDown') || k('KeyS') || schermo.freno ? 1 : 0;
  const digitale = { sterzo: (sx ? 1 : 0) - (dx ? 1 : 0), gas, freno, manoFreno: k('Space') };
  const a = { ...aiuti, cambioAMano: aiuti.cambioAMano };
  // il joypad vale quando lo si usa; i tasti restano buoni insieme
  if (pad && (pad.sterzo || pad.gas || pad.freno || pad.manoFreno) && !digitale.sterzo && !gas && !freno)
    return { ...pad, aiuti: a, cambioAMano: aiuti.cambioAMano };
  return { ...digitale, aiuti: { ...a, sterzoDolce: true }, cambioAMano: aiuti.cambioAMano };
}

// Viste. Seduti a un cabinato della Lobby (lo dice l'app) si parte dalla vista 3, «sullo schermo del cabinato»
// (scelta del proprietario, 10 dicembre 2026: «il gioco deve girare nei cabinet in lobby, visibile a tutti»): la
// pagina del gioco sta dietro la Lobby e si guida guardando lo schermo; C passa a tutto schermo (da dietro, dal
// cofano, dall'abitacolo, col visore 3D sul personaggio) e poi di nuovo al cabinato.
const VISTE = ['Vista da dietro', 'Vista dal cofano', "Vista dall'abitacolo", 'Schermo del cabinato'];
let alCabinato = false;
function mettiVista(v) {
  vista = v;
  disegno.dentro(vista === 2);
  camera.near = vista === 2 ? 0.05 : 0.3;
  camera.updateProjectionMatrix();
  videoAcceso = vista === 3;
  misura();
}
function cambiaVista() {
  mettiVista(alCabinato ? (vista === 3 ? 0 : vista === 2 ? 3 : vista + 1) : (vista + 1) % 3);
  avvisa(VISTE[vista]);
}
// la pagina del gioco va davanti alla Lobby (all'app: «vista», binotto-gt-link.js) nelle viste a tutto schermo, col
// menu, con la stanza della corsa e prima di partire; nella vista del cabinato resta dietro
let davantiDetto = null;
function davanti() {
  const d = !alCabinato || vista !== 3 || !inGioco || inPausa || !$('stanza').hidden;
  if (d !== davantiDetto) all('vista', { davanti: (davantiDetto = d) });
}

// --- cruscotto
function scriviCruscotto() {
  $('giro').textContent = giro.iniziato ? String(giro.giri + 1) : '–';
  $('ultimo').textContent = scriviTempo(giro.ultimo);
  $('migliore').textContent = scriviTempo(giro.migliore?.tempo);
}
function eventiGiro(eventi) {
  for (const e of eventi) {
    if (e.tipo === 'via') avvisa('VIA!\ncronometro partito');
    else if (e.tipo === 'settore') {
      suoni.segnale('settore');
      e.delta === null
        ? avvisa('Settore ' + e.settore + '\n' + scriviTempo(e.tempo))
        : avvisa('Settore ' + e.settore + '\n' + scriviDelta(e.delta), e.delta < 0 ? 'meglio' : 'peggio');
    } else if (e.tipo === 'giro') {
      fuoriAvvisato = false;
      suoni.segnale(e.record ? 'record' : 'giro');
      if (e.record) {
        if (!automatico) {
          scrivi(chiaveRecord(pistaId), giro.migliore); // il pilota automatico non fa record
          // da soli: il giro migliore va al record di tutti (5 gettoni a chi lo batte, docs/gettoni.md)
          if (!multi) all('record', { score: Math.round(e.tempo * 1000), pista: pistaId });
          if (multi) all('send', { packet: { type: 'ciao', migliore: Math.round(e.tempo * 1000) } });
        }
        avvisa(
          'GIRO MIGLIORE\n' + scriviTempo(e.tempo) + (e.delta !== null ? '  ' + scriviDelta(e.delta) : ''),
          'record'
        );
      } else
        avvisa(
          'Giro ' +
            giro.giri +
            '\n' +
            scriviTempo(e.tempo) +
            (e.pulito ? '' : ' · non pulito') +
            (e.delta !== null ? '  ' + scriviDelta(e.delta) : ''),
          'peggio'
        );
    } else if (e.tipo === 'nonValido') avvisa('Giro non valido', 'peggio');
    scriviCruscotto();
  }
}

// --- menu
function pausa(si) {
  if (!inGioco) return;
  inPausa = si;
  $('menu').hidden = !si;
  $('opzioni').hidden = false;
  $('ricomincia').hidden = multi;
  $('via').textContent = 'Riprendi';
  scriviPista();
  if (!multi) suoni.pausa(si);
  tasti.clear();
}
function inizia() {
  suoni.avvia();
  inGioco = true;
  for (const id of ['cruscotto', 'strumenti']) $(id).hidden = false;
  $('comandi').hidden = !matchMedia('(pointer: coarse)').matches;
  $('menu').hidden = true;
  if (!multi) avvisa('Il cronometro parte\nsul traguardo');
}
$('via').addEventListener('click', () => (inGioco ? pausa(false) : inizia()));
$('ricomincia').addEventListener('click', () => {
  nuovaPartenza();
  pausa(false);
});
$('esci').hidden = !inApp;
$('esci').addEventListener('click', () => all('exit'));
$('pausa').addEventListener('click', () => pausa(true));
$('vista').addEventListener('click', cambiaVista);
$('rimetti').addEventListener('click', rimetti);
$('abs').checked = aiuti.abs;
$('trazione').checked = aiuti.trazione;
$('cambio-mano').checked = aiuti.cambioAMano;
$('suono').checked = suoni.acceso;
function mostraMarce() {
  $('marce').hidden = !aiuti.cambioAMano || $('comandi').hidden;
}
for (const [id, chiave] of [
  ['abs', 'abs'],
  ['trazione', 'trazione'],
  ['cambio-mano', 'cambioAMano']
])
  $(id).addEventListener('change', () => {
    aiuti[chiave] = $(id).checked;
    scrivi(CHIAVE_AIUTI, { abs: aiuti.abs, trazione: aiuti.trazione, cambioAMano: aiuti.cambioAMano });
    mostraMarce();
  });
$('suono').addEventListener('change', () => suoni.accendi($('suono').checked));
// volume (richiesta del proprietario, 17 dicembre 2026), ricordato sul dispositivo
{
  let v = 1;
  try {
    v = Number(localStorage.getItem('binotto-gt:volume') ?? 1);
  } catch {}
  suoni.regolaVolume(v);
  $('volume').value = suoni.volume;
  $('volume').addEventListener('input', () => {
    suoni.regolaVolume($('volume').value);
    try {
      localStorage.setItem('binotto-gt:volume', String(suoni.volume));
    } catch {}
  });
}

// --- margini del telefono e di Telegram (da soli e in corsa): ogni lato arriva come { system, content }
// (safe-area.js). A schermo intero sul computer Telegram mette ← in alto a sinistra e ⋮ ✕ a destra: se non dice quanto
// è alta la sua fascia, i riquadri del tempo scendono comunque di 46 px, sotto quei tasti.
function margini(insets, pieno) {
  const lato = k => {
    const s = insets[k] || {};
    return (Number(s.system) || 0) + (Number(s.content) || 0);
  };
  for (const k of ['top', 'right', 'bottom', 'left'])
    document.documentElement.style.setProperty(
      '--margine-' + k,
      (k === 'top' && pieno ? Math.max(46, lato(k)) : lato(k)) + 'px'
    );
}
if (inApp)
  addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== parent) return;
    if (event.data?.type === 'binotto-gt:insets' && event.data.insets)
      margini(event.data.insets, event.data.pieno);
    else if (event.data?.type === 'binotto-gt:cabinato') {
      const si = !!event.data.si;
      if (si === alCabinato) return;
      alCabinato = si;
      mettiVista(si ? 3 : 0);
    }
  });

// --- corsa in più giocatori: stanza, griglia, auto degli altri
if (multi) {
  $('bandiera').hidden = false;
  $('bandiera').addEventListener('click', () => ($('stanza').hidden = false));
  $('stanza-guida').addEventListener('click', () => {
    $('stanza').hidden = true;
    if (!inGioco) inizia();
  });
  $('stanza-esci').addEventListener('click', () => all('exit'));
  addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== parent) return;
    const d = event.data,
      tipo = typeof d?.type === 'string' ? d.type.replace(/^binotto-gt:/, '') : '';
    if (tipo === 'state' && d.state) {
      // la pista della gara (gara singola scelta da chi crea, o la gara di adesso del campionato)
      if (pistaEsiste(d.state.pista) && d.state.pista !== pistaId) cambiaPista(d.state.pista);
      const azioni = corsa.nuovoStato(d.state, d.player);
      scriviPista();
      corsa.collegato(d.connected !== false);
      if (azioni.nuova) {
        mettiAuto(azioni.griglia || partenza(pista));
        $('stanza').hidden = true;
        if (!inGioco) inizia();
        if (inPausa) pausa(false);
      }
      if (azioni.fine) $('stanza').hidden = false;
      $('guardi').hidden = !corsa.spettatore();
      all('racing', { on: corsa.inGara() });
    } else if (tipo === 'pose') corsa.nuovaPosa(d.id, d.p);
    else if (tipo === 'connection') corsa.collegato(!!d.connected);
  });
  $('menu').hidden = true;
  $('stanza').hidden = false;
  all('send', {
    packet: {
      type: 'ciao',
      migliore: Math.round((leggi(chiaveRecord(pistaId), null)?.tempo ?? 0) * 1000) || null
    }
  });
}

// --- telecamera
const avanti = new THREE.Vector3(),
  voluto = new THREE.Vector3(),
  guarda = new THREE.Vector3(),
  testa = new THREE.Vector3(),
  giro180 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
function inseguimento(x, z, h, dt) {
  avanti.set(Math.sin(h), 0, Math.cos(h));
  voluto.set(x, 2.3, z).addScaledVector(avanti, -6.6);
  camPos.lerp(voluto, 1 - Math.exp(-dt * 7));
  camPos.y = 2.3;
  guarda.set(x, 1.0, z).addScaledVector(avanti, 3);
  camGuarda.lerp(guarda, 1 - Math.exp(-dt * 14));
  camera.position.copy(camPos);
  camera.lookAt(camGuarda);
}
function muoviCamera(dt) {
  const vel = Math.hypot(auto.u, auto.v);
  const seguita = corsa?.spettatore() ? corsa.autoSeguita() : null;
  if (seguita) inseguimento(seguita.x, seguita.z, seguita.h, dt);
  else if (vista === 0 || vista === 3) inseguimento(auto.x, auto.z, auto.h, dt);
  else if (vista === 1) {
    avanti.set(Math.sin(auto.h), 0, Math.cos(auto.h));
    camera.position.set(auto.x, 1.12 - auto.pitch * 1.2, auto.z).addScaledVector(avanti, 1.3);
    camGuarda.set(auto.x, 0.95, auto.z).addScaledVector(avanti, 25);
    camPos.copy(camera.position);
    camera.lookAt(camGuarda);
    camera.rotateZ(-auto.roll * 0.5);
  } else {
    // dagli occhi di chi guida: la vista si muove con la scocca
    disegno.gruppo.updateMatrixWorld(true);
    disegno.testa.getWorldPosition(testa);
    camera.position.copy(testa);
    disegno.corpo.getWorldQuaternion(camera.quaternion).multiply(giro180);
    camPos.copy(testa);
  }
  // un po' più largo quando si va forte; in verticale la vista si allarga per vedere le curve
  // dall'abitacolo la vista è più stretta, come dagli occhi veri (se no il tetto copre mezzo schermo)
  const base = vista === 2 && !seguita ? (camera.aspect < 1 ? 66 : 48) : camera.aspect < 1 ? 78 : 60;
  const fov = base + Math.min(12, vel * 0.16);
  if (Math.abs(camera.fov - fov) > 0.05) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
}

// --- ciclo
let prima = performance.now(),
  resto = 0,
  ultimoCruscotto = 0;
const suolo = (x, z, i) => fondo(pista, x, z, i);
function ciclo(ora) {
  requestAnimationFrame(ciclo);
  const dt = Math.min(0.1, (ora - prima) / 1000);
  prima = ora;
  const guarda = corsa?.spettatore();
  const fermo = corsa?.ferma();
  const corre = inGioco && (!inPausa || multi) && !guarda;
  if (corre) {
    resto += dt;
    let passi = 0;
    // tasti e joypad letti una volta per disegno; in pausa durante una corsa l'auto va avanti da sola senza comandi
    const fissi = automatico
      ? null
      : inPausa
        ? { sterzo: 0, gas: 0, freno: 0, aiuti, cambioAMano: aiuti.cambioAMano }
        : comandi();
    while (resto >= PASSO && passi < 48) {
      const c = fissi || comandi();
      if (fermo) {
        // in griglia col semaforo: l'auto sta ferma, il motore si sente
        auto.u = auto.v = auto.r = 0;
        auto.giri += (900 + c.gas * 5200 - auto.giri) * Math.min(1, PASSO * 8);
      } else passo(auto, c, suolo);
      auto.frena = c.freno > 0.1 && auto.marcia > 0;
      auto.gas = c.gas;
      const botta = urtaBarriere(pista, auto);
      if (botta > 1) suoni.urto(botta);
      // limiti della pista: quattro ruote oltre il cordolo, il giro non vale per il record
      if (giro.iniziato && auto.ruote.every(w => w.fondo === 'erba')) {
        sporca(giro);
        corsa?.segnaFuori();
        if (!fuoriAvvisato) {
          fuoriAvvisato = true;
          avvisa('4 ruote fuori\ngiro non valido per il record', 'peggio');
        }
      }
      eventiGiro(aggiornaGiro(giro, localizza(pista, auto.x, auto.z, auto.indice).s, PASSO));
      resto -= PASSO;
      passi++;
    }
    if (passi === 48) resto = 0;
  }
  auto.trema = auto.ruote.some(w => w.fondo === 'cordolo')
    ? (Math.random() - 0.5) * 0.02 * Math.min(1, Math.abs(auto.u) / 15)
    : 0;
  disegno.gruppo.visible = !guarda;
  disegno.aggiorna(auto, compressioni(auto));
  corsa?.aggiorna(dt, auto, giro, inGioco && !guarda);
  muoviCamera(dt);
  if (!videoAcceso) renderer.render(scena, camera);
  else if (ora - videoAt > 33) {
    // sullo schermo del cabinato: la corsa piccola, 30 volte al secondo, con velocità, marcia e tempo in alto
    videoAt = ora;
    renderer.render(scena, camera);
    videoG.drawImage(renderer.domElement, 0, 0, video.width, video.height);
    scritteVideo();
    gtSchermo.nuovo++;
  }
  gtSchermo.sterzo = Math.max(-1, Math.min(1, auto.sterzo / GT.sterzoMax));
  if (inApp) davanti();
  corsa?.contoStanza();
  // al cabinato: la fotografia della corsa 15 volte al secondo, per chi guarda lo schermo da vicino (anche a tutto
  // schermo; la manda l'app, binotto-gt-link.js)
  if (alCabinato && inGioco && ora - liveAt > 66) {
    liveAt = ora;
    all('live', { s: gtSchermo.fotografia() });
  }

  const vel = Math.hypot(auto.u, auto.v);
  const scivola = Math.max(...auto.ruote.map(w => w.scivola));
  const sullErba = auto.ruote.filter(w => w.fondo === 'erba').length >= 2;
  if (corre) suoni.aggiorna(auto.giri, auto.gas, scivola, sullErba, vel, auto.marcia);
  if (ora - ultimoCruscotto > 50) {
    ultimoCruscotto = ora;
    $('tempo').textContent = scriviTempo(giro.iniziato ? giro.tempo : 0);
    $('velocita').textContent = Math.round(vel * 3.6);
    $('marcia').textContent = auto.marcia < 0 ? 'R' : auto.marcia;
    $('lancetta').style.width = Math.min(100, (auto.giri / GT.limitatore) * 100) + '%';
    const settori = ['S1', 'S2', 'S3'].map((s, i) => (giro.iniziato && giro.prossimo > i + 1 ? '■' : s));
    $('settori').textContent = (giro.valido && giro.pulito ? '' : '✕ ') + settori.join(' · ');
    mostraMarce();
  }
  if (avvisoFino && ora > avvisoFino) {
    $('avviso').classList.remove('visto');
    avvisoFino = 0;
  }
  window.binottoGT.pronto = true;
}

// per le prove (tests/pagine.test.mjs) e per guardare da fuori
window.binottoGT = {
  pronto: false,
  stato: () => ({
    kmh: Math.round(Math.hypot(auto.u, auto.v) * 3.6),
    marcia: auto.marcia,
    s: Math.round(giro.s ?? 0),
    tempo: giro.tempo,
    giri: giro.giri,
    migliore: giro.migliore?.tempo ?? null,
    pulito: giro.pulito,
    vista,
    inGioco
  }),
  gioca: () => $('via').click(),
  vista: cambiaVista
};
nuovaPartenza();
if (automatico) $('via').click();
if (inApp) all('ready');
requestAnimationFrame(ciclo);
