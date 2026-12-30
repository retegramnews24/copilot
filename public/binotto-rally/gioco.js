// Binotto Rally (docs/binotto-rally.md): rally nostro su sterrato, grafica leggera a cartone. Da soli: una prova
// speciale a tempo o il campionato (3 o 5 prove di fila, tempi sommati, 10 secondi in più ogni volta che ci si fa
// rimettere in strada). Fisica di Binotto GT con l'auto da rally (auto-rally.js), strade in prove.js, paesaggio in
// mondo.js, auto in auto3d.js, polvere e segni in effetti.js, suono di Binotto GT col motore a quattro cilindri.
// Nell'app gira nel suo riquadro col collegamento di Binotto GT (binotto-gt-link.js, gioco «binotto-rally»): messaggi
// «binotto-rally:<nome>» (ready, exit, insets, record col tempo di ogni prova finita da soli, cabinato, vista, send,
// state, pose). Online (?multiplayer=1): corsa.js. Seduti ai cabinati da guida 3 e 4 della Lobby 3D come Binotto GT:
// si guida guardando lo schermo del cabinato (window.gtSchermo), C passa a tutto schermo col visore e torna.
// ?pilota: guida il pilota automatico (prove e misure); ?prova=<id>: parte da quella prova.
import { creaRitmo } from '../binotto-gt/ritmo.js?v=6490502050';
import * as THREE from 'three';
import { nuovaAuto, passo, PASSO } from '../binotto-gt/fisica.js?v=fadb298910';
import { localizza, urtaBarriere } from '../binotto-gt/pista.js?v=1d5206eb67';
import { creaSuoni } from '../binotto-gt/suoni.js?v=3ded27617e';
import {
  PROVE,
  PROVA_BASE,
  CAMPIONATI,
  PENALITA,
  LARGHEZZA as W,
  BORDO,
  costruisciStrada,
  datiProva,
  provaEsiste
} from './prove.js?v=d2f999ef4a';
import { RALLY, aiutoDerapata, conControsterzo, pilota } from './auto-rally.js?v=6eabc76eb4';
import { creaMondo } from './mondo.js?v=bb4134ed73';
import { creaAuto } from './auto3d.js?v=21a6a7dd8d';
import { creaEffetti } from './effetti.js?v=f5bf0449c7';
import { misureContorno } from './grafica.js?v=de5f3a054b';
import { creaLeve } from '../leve-guida.js?v=b5f475f66d';
import { creaCorsa } from './corsa.js?v=52035f6fab';

const $ = id => document.getElementById(id);
const parametri = new URLSearchParams(location.search);
const conPilota = parametri.has('pilota');
// solo per le prove dall'anteprima (rallyGioco.automatico): guida il pilota automatico, ma menu e schede restano
let guidaAutomatica = false;
const inApp = window.parent !== window;
const multi = inApp && parametri.get('multiplayer') === '1';
// all'app: «binotto-rally:<nome>» (binotto-gt-link.js)
const all = (tipo, dati = {}) =>
  inApp && parent.postMessage({ type: 'binotto-rally:' + tipo, ...dati }, location.origin);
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
  } catch {}
};
const MIGLIORI = 'binotto-rally:migliori',
  CAMPIONATO = 'binotto-rally:campionato',
  OPZIONI = 'binotto-rally:opzioni';
const migliori = leggi(MIGLIORI, {});
const campionatiMigliori = leggi(CAMPIONATO, {});
// controllo di trazione spento di base: col gas l'auto scoda (con la trazione integrale resta guidabile)
const opzioni = { abs: true, trazione: false, ...leggi(OPZIONI, {}) };

// ---------------------------------------------------------------- disegno
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
$('scena').appendChild(renderer.domElement);
const scena = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, 1, 0.3, 1600);
const ambiente = new THREE.HemisphereLight(0xffffff, 0x8a7a60, 1.3);
const sole = new THREE.DirectionalLight(0xfff4e0, 2.4);
sole.position.set(-0.55, 1, 0.35);
scena.add(ambiente, sole);
const effetti = creaEffetti(scena, camera);
// Seduti a un cabinato della Lobby 3D (come Binotto GT): la corsa si disegna piccola, 336 × 288 come lo schermo del
// cabinato, e si copia su una tela che la Lobby mette sullo schermo (lobby3d/gt-cabinato.js legge window.gtSchermo:
// la tela, quante volte è cambiata, lo sterzo per le braccia sul volante, tastiera e tasti a schermo della Lobby)
const video = document.createElement('canvas');
video.width = 336;
video.height = 288;
const videoG = video.getContext('2d');
let videoAcceso = false,
  videoAt = 0,
  liveAt = 0;
window.gtSchermo = {
  canvas: video,
  nuovo: 0,
  sterzo: 0,
  tastiera(tipo, code, key, repeat = false) {
    dispatchEvent(new KeyboardEvent(tipo, { code, key, repeat }));
  },
  // joystick a schermo della Lobby (leve-guida.js): { sterzo } oppure { gas, freno }
  leva(c) {
    Object.assign(leva, c);
  },
  // per chi guarda da vicino (come GT): [x, z, direzione, velocità, sterzo, freno, rollio, beccheggio] della mia
  // auto e [x, z, direzione] delle altre in corsa; la prova va a parte (indice in PROVE)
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
    for (const a of corsa?.altreAuto?.() || [])
      if (Number.isFinite(a.x) && s.length < 8 + 3 * 7) s.push(a.x, a.z, a.h);
    return s.map(v => Math.round(v * 100) / 100);
  }
};
function ridimensiona() {
  if (videoAcceso) {
    renderer.setPixelRatio(1);
    renderer.setSize(video.width, video.height, false);
    camera.aspect = video.width / video.height;
  } else {
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
  }
  camera.updateProjectionMatrix();
  misureContorno(renderer);
}
addEventListener('resize', ridimensiona);
ridimensiona();

// ---------------------------------------------------------------- prova in corso
let strada = null,
  mondo = null,
  idProva = null;
function apriProva(id) {
  if (idProva === id) return;
  mondo?.togli();
  idProva = id;
  strada = costruisciStrada(id);
  mondo = creaMondo(scena, strada, datiProva(id).tavolozza);
  ambiente.color.set(mondo.tavolozza.cielo).lerp(new THREE.Color('#ffffff'), 0.6);
  ambiente.groundColor.set(mondo.tavolozza.prato).multiplyScalar(0.7);
  effetti.colori(mondo.tavolozza, datiProva(id).tavolozza === 'inverno');
}
const fondoRally = (x, z, vicino) => {
  const l = localizza(strada, x, z, vicino);
  const d = Math.abs(l.lat),
    presa = datiProva(idProva).presa;
  if (d <= W / 2) return { tipo: 'sterrato', presa, rotola: 0.022, i: l.i };
  if (d <= W / 2 + BORDO) return { tipo: 'bordo', presa: presa * 0.88, rotola: 0.05, i: l.i };
  return { tipo: 'erba', presa: Math.min(presa, 0.6), rotola: 0.1, i: l.i };
};
const idx = s => Math.max(0, Math.min(strada.punti.length - 1, Math.round(s / strada.passo)));

let auto = null,
  disegno = null,
  tracce = null;
// stato: menu, conto, prova, arrivo; pausa quando il menu è aperto durante una prova
let stato = 'menu',
  inPausa = false,
  contoFino = 0,
  contoSentito = null,
  tempo = 0,
  penalita = 0,
  intermedio = null,
  vista = 0;
// gara: { modo: 'prova' | 'campionato', prove: [id…], n: indice, tempi: [{ id, tempo, penalita }] }
let gara = null;

// posto: online, la fila di partenza (due per fila, 7 m tra le file; tutti insieme, le auto si attraversano)
function mettiAlVia(posto = null) {
  const dietro = posto == null ? 0 : 7 * Math.floor(posto / 2),
    lato = posto == null ? 0 : (posto % 2 ? -1 : 1) * 1.6;
  const i = idx(strada.via - 6 - dietro),
    p = strada.punti[i];
  auto = nuovaAuto(p.x + p.sx * lato, p.z + p.sz * lato, Math.atan2(p.tx, p.tz), RALLY);
  auto.indice = i;
  disegno?.togli();
  disegno = creaAuto({ livrea: 'rosso', numero: 21 });
  scena.add(disegno.gruppo);
  disegno.aggiorna(auto);
  tracce = effetti.tracce();
  effetti.cancella();
  camYaw = auto.h;
  camPos.set(0, 0, 0);
  tempo = penalita = 0;
  intermedio = null;
}
function rimettiInStrada() {
  if (!auto || stato === 'menu') return;
  const l = localizza(strada, auto.x, auto.z, auto.indice);
  const p = strada.punti[l.i];
  Object.assign(auto, { x: p.x, z: p.z, h: Math.atan2(p.tx, p.tz), u: 0, v: 0, r: 0 });
  Object.assign(auto, { pitch: 0, pitchV: 0, roll: 0, rollV: 0, indice: l.i });
  for (const t of tracce) t.ultimo = null;
  if (stato === 'prova') {
    penalita += PENALITA;
    avviso('+' + PENALITA + ' secondi');
    corsa?.rimessa(); // online: il server somma i 10 secondi e permette il salto
  }
}

// ---------------------------------------------------------------- suono
const suoni = creaSuoni({ scoppiGiro: 2 }); // quattro cilindri
if (opzioni.suono === false) suoni.accendi(false);
// volume (richiesta del proprietario, 17 dicembre 2026), ricordato sul dispositivo con le altre opzioni
suoni.regolaVolume(opzioni.volume ?? 1);
$('volume').value = suoni.volume;
$('volume').addEventListener('input', () => {
  suoni.regolaVolume($('volume').value);
  opzioni.volume = suoni.volume;
  scrivi(OPZIONI, opzioni);
});

// ---------------------------------------------------------------- comandi
const tasti = { sinistra: 0, destra: 0, gas: 0, freno: 0, mano: 0 };
// i joystick a schermo del telefono (leve-guida.js), qui sotto o nella Lobby: sterzo -1..1, gas e freno 0..1
const leva = { sterzo: 0, gas: 0, freno: 0 };
const mappa = {
  ArrowLeft: 'sinistra',
  KeyA: 'sinistra',
  ArrowRight: 'destra',
  KeyD: 'destra',
  ArrowUp: 'gas',
  KeyW: 'gas',
  ArrowDown: 'freno',
  KeyS: 'freno',
  Space: 'mano'
};
// Viste: dietro, cofano, alta. Seduti a un cabinato della Lobby (lo dice l'app, come in Binotto GT) si parte dalla
// vista 3, «schermo del cabinato»: la pagina sta dietro la Lobby e si guida guardando lo schermo; C passa a tutto
// schermo (dietro, cofano, alta, col visore sul personaggio) e poi di nuovo al cabinato.
const VISTE = ['Vista da dietro', 'Vista dal cofano', 'Vista alta', 'Schermo del cabinato'];
let alCabinato = false;
function mettiVista(v) {
  vista = v;
  videoAcceso = vista === 3;
  ridimensiona();
}
function cambiaVista() {
  mettiVista(alCabinato ? (vista === 3 ? 0 : vista === 2 ? 3 : vista + 1) : (vista + 1) % 3);
  avviso(VISTE[vista], 1200);
}
// la pagina va davanti alla Lobby (all'app: «vista») a tutto schermo, coi menu, con la sala della corsa e prima di
// partire; nella vista del cabinato resta dietro
let davantiDetto = null;
function davanti() {
  const d =
    !alCabinato ||
    vista !== 3 ||
    !['conto', 'prova'].includes(stato) ||
    inPausa ||
    !$('menu').hidden ||
    !$('arrivo').hidden ||
    !$('stanza').hidden;
  if (d === davantiDetto) return;
  all('vista', { davanti: (davantiDetto = d) });
  leva.sterzo = leva.gas = leva.freno = 0; // i joystick della Lobby spariscono, anche col dito ancora giù
}
const tastoCorsa = () => !menuAperto() && $('stanza').hidden;
addEventListener('keydown', e => {
  if (mappa[e.code] && tastoCorsa()) {
    tasti[mappa[e.code]] = 1;
    e.preventDefault();
  } else if (e.code === 'KeyR' && tastoCorsa()) rimettiInStrada();
  else if (e.code === 'KeyC' && !menuAperto()) cambiaVista();
  else if (e.code === 'Escape' || e.code === 'KeyP') {
    if (multi) $('stanza').hidden = !$('stanza').hidden;
    else if (menuAperto() && inPausa) riprendi();
    else if (!menuAperto()) pausa();
  }
});
addEventListener('keyup', e => {
  if (mappa[e.code]) tasti[mappa[e.code]] = 0;
});
addEventListener('blur', () => Object.keys(tasti).forEach(k => (tasti[k] = 0)));
for (const b of document.querySelectorAll('#comandi button')) {
  const k = b.dataset.tasto;
  const su = () => {
    tasti[k] = 0;
    b.classList.remove('premuto');
  };
  b.addEventListener('pointerdown', e => {
    e.preventDefault();
    b.setPointerCapture?.(e.pointerId);
    tasti[k] = 1;
    b.classList.add('premuto');
  });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, su);
}
const leve = creaLeve(c => Object.assign(leva, c));
$('comandi').prepend(leve.sterzo);
$('comandi').lastElementChild.append(leve.pedali);
const tocco = matchMedia('(pointer: coarse)').matches || parametri.has('tocco');
let tocco2 = false;
addEventListener(
  'touchstart',
  () => {
    tocco2 = true;
    $('comandi').hidden = $('cruscotto').hidden;
  },
  { once: true, passive: true }
);
// joypad: levetta sinistra, grilletto destro gas, sinistro freno, A freno a mano, Y vista, Back rimetti, Start menu
let padPrima = {};
function joypad() {
  const p = navigator.getGamepads?.().find(Boolean);
  if (!p) return null;
  const premuto = i => !!p.buttons[i]?.pressed;
  const appena = i => premuto(i) && !padPrima[i];
  if (appena(3) && !menuAperto()) cambiaVista();
  if (appena(8)) rimettiInStrada();
  if (appena(9)) menuAperto() ? (inPausa ? riprendi() : avvia()) : pausa();
  padPrima = Object.fromEntries(p.buttons.map((b, i) => [i, b.pressed]));
  const x = Math.abs(p.axes[0]) > 0.12 ? p.axes[0] : 0;
  return {
    sterzo: -x,
    gas: p.buttons[7]?.value || 0,
    freno: p.buttons[6]?.value || 0,
    manoFreno: premuto(0)
  };
}

function comandi() {
  if (stato !== 'prova' || inPausa)
    return { sterzo: 0, gas: 0, freno: stato === 'arrivo' ? 0.5 : 1, manoFreno: false, aiuti: {} };
  let c;
  if (conPilota || guidaAutomatica) c = pilota(strada, auto, datiProva(idProva).presa);
  else {
    const pad = joypad();
    c = {
      sterzo: tasti.sinistra - tasti.destra,
      gas: tasti.gas,
      freno: tasti.freno,
      manoFreno: !!tasti.mano
    };
    c.sterzo = Math.max(-1, Math.min(1, c.sterzo + leva.sterzo));
    c.gas = Math.max(c.gas, leva.gas);
    c.freno = Math.max(c.freno, leva.freno);
    if (pad) {
      c.sterzo = Math.max(-1, Math.min(1, c.sterzo + pad.sterzo));
      c.gas = Math.max(c.gas, pad.gas);
      c.freno = Math.max(c.freno, pad.freno);
      c.manoFreno ||= pad.manoFreno;
    }
    c.sterzo = conControsterzo(auto, c.sterzo);
  }
  const auto2 = conPilota || guidaAutomatica;
  c.aiuti = { abs: opzioni.abs, trazione: auto2 || opzioni.trazione, sterzoDolce: !auto2 };
  return c;
}

// ---------------------------------------------------------------- tempi e scritte
const fmt = t => {
  if (t == null) return '–';
  const m = Math.floor(t / 60),
    s = t - m * 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2);
};
let avvisoFino = 0;
function avviso(testo, ms = 1800) {
  $('avviso').textContent = testo;
  avvisoFino = performance.now() + ms;
}
function scriviTempi() {
  const m = migliori[idProva];
  $('migliore').textContent = m ? fmt(m.tempo) : '–';
  $('nome-prova').textContent =
    gara?.modo === 'campionato'
      ? 'PROVA ' + (gara.n + 1) + '/' + gara.prove.length + ' · ' + strada.nome.toUpperCase()
      : strada.nome.toUpperCase();
  const el = $('intermedio');
  if (intermedio == null) el.textContent = penalita ? 'PENALITÀ +' + penalita + ' s' : 'INTERMEDIO –';
  else {
    const d = m?.intermedio ? intermedio - m.intermedio : null;
    el.innerHTML =
      'INTERMEDIO ' +
      fmt(intermedio) +
      (d == null
        ? ''
        : ` <span class="diff ${d <= 0 ? 'meglio' : 'peggio'}">${d <= 0 ? '−' : '+'}${Math.abs(d).toFixed(2)}</span>`);
  }
}

// ---------------------------------------------------------------- menu, partenza, arrivo, campionato
const menuAperto = () => !$('menu').hidden || !$('arrivo').hidden;
function riempiMenu() {
  $('scelta-prova').replaceChildren(
    ...PROVE.map(p => {
      const o = document.createElement('option');
      o.value = p.id;
      o.textContent = p.nome + (migliori[p.id] ? ' · ' + fmt(migliori[p.id].tempo) : '');
      return o;
    })
  );
  $('scelta-prova').value = idProva || PROVA_BASE;
  $('abs').checked = opzioni.abs;
  $('trazione').checked = opzioni.trazione;
  $('suono').checked = suoni.acceso;
  aggiornaMenu();
}
function aggiornaMenu() {
  const camp = $('modo-campionato').checked;
  $('riga-prova').hidden = camp;
  $('riga-campionato').hidden = !camp;
  const k = $('scelta-campionato').value;
  const m = camp ? campionatiMigliori[k] : migliori[$('scelta-prova').value]?.tempo;
  $('record').textContent = m ? 'Il tuo migliore: ' + fmt(m) : 'Nessun tempo ancora.';
  // dietro il menu il paesaggio della prova scelta (la prima del campionato); in pausa l'auto resta dov'è
  const dietro = camp ? PROVE[0].id : $('scelta-prova').value;
  if (!inPausa && dietro !== idProva) {
    apriProva(dietro);
    mettiAlVia();
  }
}
for (const id of ['modo-prova', 'modo-campionato', 'scelta-prova', 'scelta-campionato'])
  $(id).addEventListener('change', aggiornaMenu);
for (const id of ['abs', 'trazione'])
  $(id).addEventListener('change', () => ((opzioni[id] = $(id).checked), scrivi(OPZIONI, opzioni)));
$('suono').addEventListener('change', () => {
  suoni.avvia();
  suoni.accendi($('suono').checked);
  opzioni.suono = $('suono').checked;
  scrivi(OPZIONI, opzioni);
});
function mostraMenu(pausaInCorsa) {
  inPausa = pausaInCorsa;
  $('riprendi').hidden = !pausaInCorsa;
  $('gioca').textContent = pausaInCorsa ? 'Ricomincia' : 'Gioca';
  $('arrivo').hidden = true;
  $('menu').hidden = false;
  $('cruscotto').hidden = $('comandi').hidden = true;
  leve.lascia();
  riempiMenu();
  suoni.pausa(true);
}
function pausa() {
  if (stato === 'prova' || stato === 'conto') mostraMenu(true);
}
function riprendi() {
  $('menu').hidden = true;
  inPausa = false;
  mostraCruscotto();
  suoni.pausa(false);
  if (stato === 'conto') contoFino = performance.now() + 3000;
}
function mostraCruscotto() {
  $('cruscotto').hidden = false;
  $('comandi').hidden = !(tocco || tocco2);
}
// Gioca: prova singola o campionato dal primo
function avvia() {
  suoni.avvia(); // dopo un tocco o un tasto: i browser fanno partire l'audio solo così
  suoni.pausa(false);
  const camp = $('modo-campionato').checked;
  const prove = camp
    ? PROVE.slice(0, CAMPIONATI[$('scelta-campionato').value]).map(p => p.id)
    : [$('scelta-prova').value];
  gara = { modo: camp ? 'campionato' : 'prova', tipo: $('scelta-campionato').value, prove, n: 0, tempi: [] };
  partiProva();
}
function partiProva() {
  apriProva(gara.prove[gara.n]);
  mettiAlVia();
  $('menu').hidden = $('arrivo').hidden = true;
  inPausa = false;
  mostraCruscotto();
  stato = 'conto';
  contoFino = performance.now() + 3000;
  contoSentito = null;
  scriviTempi();
}
function arrivo() {
  stato = 'arrivo';
  const finale = tempo + penalita;
  if (multi) {
    // online il tempo lo conta il server (con le penalità): la classifica arriva nella sala della corsa
    suoni.segnale('giro');
    avviso('Arrivato! ' + fmt(finale), 4000);
    return;
  }
  const m = migliori[idProva];
  const record = !m || finale < m.tempo;
  suoni.segnale(record ? 'record' : 'giro');
  if (record && !conPilota) {
    migliori[idProva] = { tempo: finale, intermedio: penalita ? null : intermedio };
    scrivi(MIGLIORI, migliori);
  }
  // tempo della prova all'app: record di tutti della prova, 5 gettoni (club-wallet.js)
  if (!conPilota) all('record', { prova: idProva, score: Math.round(finale * 1000) });
  gara.tempi.push({ id: idProva, tempo, penalita });
  setTimeout(() => stato === 'arrivo' && mostraArrivo(record, m), 1400);
}
function mostraArrivo(record, prima) {
  if (conPilota) {
    if (gara.n + 1 < gara.prove.length) gara.n++;
    else gara.tempi = [];
    return partiProva();
  }
  const camp = gara.modo === 'campionato',
    ultima = gara.n + 1 >= gara.prove.length;
  const t = gara.tempi.at(-1),
    finale = t.tempo + t.penalita;
  $('arrivo-titolo').textContent = camp
    ? 'CAMPIONATO · PROVA ' + (gara.n + 1) + '/' + gara.prove.length
    : 'ARRIVO · ' + strada.nome.toUpperCase();
  $('arrivo-tempo').textContent = fmt(finale);
  let nota = t.penalita ? 'Di cui ' + t.penalita + ' s di penalità. ' : '';
  nota += record
    ? prima
      ? 'Nuovo migliore! ' + (prima.tempo - finale).toFixed(2) + ' s meglio di prima.'
      : 'Primo tempo su questa prova.'
    : 'Il tuo migliore: ' + fmt(prima.tempo) + ' (+' + (finale - prima.tempo).toFixed(2) + ' s)';
  const elenco = $('arrivo-elenco');
  elenco.hidden = !camp;
  if (camp) {
    const totale = gara.tempi.reduce((s, x) => s + x.tempo + x.penalita, 0);
    elenco.replaceChildren(
      ...gara.tempi.map(x => {
        const li = document.createElement('li');
        li.textContent =
          datiProva(x.id).nome +
          ' · ' +
          fmt(x.tempo + x.penalita) +
          (x.penalita ? ' (+' + x.penalita + ' s)' : '');
        return li;
      })
    );
    const li = document.createElement('li');
    li.innerHTML = '<b>Totale ' + fmt(totale) + '</b>';
    li.style.listStyle = 'none';
    elenco.append(li);
    if (ultima) {
      const m = campionatiMigliori[gara.tipo];
      if (!m || totale < m) {
        campionatiMigliori[gara.tipo] = totale;
        scrivi(CAMPIONATO, campionatiMigliori);
        nota += ' Campionato finito: nuovo migliore!';
      } else nota += ' Campionato finito. Il tuo migliore: ' + fmt(m) + '.';
    }
  }
  $('arrivo-nota').textContent = nota;
  $('avanti').textContent = camp && !ultima ? 'Prossima prova' : 'Riparti';
  $('arrivo').hidden = false;
  $('cruscotto').hidden = $('comandi').hidden = true;
  leve.lascia();
}
$('avanti').onclick = () => {
  if (gara.modo === 'campionato' && gara.n + 1 < gara.prove.length) {
    gara.n++;
    partiProva();
  } else avvia();
};
$('al-menu').onclick = () => {
  stato = 'menu';
  mostraMenu(false);
};
$('gioca').onclick = avvia;
$('riprendi').onclick = riprendi;
$('t-rimetti').onclick = rimettiInStrada;
$('t-vista').onclick = cambiaVista;
$('t-menu').onclick = () => (multi ? ($('stanza').hidden = false) : pausa());
$('esci').hidden = !inApp;
$('esci').onclick = () => all('exit');

// ---------------------------------------------------------------- online (corsa.js)
const corsa = multi
  ? creaCorsa({ scena, effetti, suoni, invia: packet => all('send', { packet }), esci: () => all('exit') })
  : null;
// partenza online: tutti insieme dalla prova della stanza, nella fila del mio posto
function partiOnline(prova, posto) {
  suoni.avvia();
  suoni.pausa(false);
  gara = { modo: 'online', prove: [prova], n: 0, tempi: [] };
  apriProva(prova);
  mettiAlVia(posto);
  $('menu').hidden = $('arrivo').hidden = true;
  inPausa = false;
  mostraCruscotto();
  stato = 'conto'; // fermi fino alla luce verde (semaforo di corsa.js)
  scriviTempi();
}

// ---------------------------------------------------------------- dall'app (binotto-gt-link.js)
if (inApp) {
  addEventListener('message', e => {
    if (e.source !== parent || e.origin !== location.origin) return;
    const d = e.data,
      tipo = typeof d?.type === 'string' && d.type.startsWith('binotto-rally:') ? d.type.slice(14) : '';
    if (tipo === 'insets' && d.insets) {
      // margini di Telegram; a schermo intero sul computer la fascia dei tasti in alto è almeno 46 px
      for (const lato of ['top', 'right', 'bottom', 'left']) {
        const { system, content } = d.insets[lato] ?? {};
        let px = [system, content].reduce(
          (s, v) => s + (Number.isFinite(v) ? Math.max(0, Math.min(180, v)) : 0),
          0
        );
        if (lato === 'top' && d.pieno) px = Math.max(46, px);
        document.documentElement.style.setProperty('--inset-' + lato, px + 'px');
      }
    } else if (tipo === 'cabinato') {
      const si = !!d.si;
      if (si === alCabinato) return;
      alCabinato = si;
      mettiVista(si ? 3 : 0);
    } else if (tipo === 'state' && d.state && corsa) {
      const azioni = corsa.nuovoStato(d.state, d.player, d.connected);
      if (azioni.nuova) partiOnline(azioni.nuova.prova, azioni.nuova.posto);
    } else if (tipo === 'connection' && corsa) corsa.connessione(!!d.connected);
    else if (tipo === 'pose' && corsa) corsa.nuovaPosa(d.id, d.p);
  });
  all('ready');
}

// ---------------------------------------------------------------- guida, ogni fotogramma
let resto = 0,
  fermo = 0;
function passoAuto(a, c) {
  passo(a, c, fondoRally);
  aiutoDerapata(a, c, PASSO);
  const botta = urtaBarriere(strada, a);
  // capi della strada: oltre il primo e l'ultimo campione non si va
  const l = localizza(strada, a.x, a.z, a.indice),
    p = l.p,
    n = strada.punti.length;
  const avanti = (a.x - p.x) * p.tx + (a.z - p.z) * p.tz;
  if ((l.i === 0 && avanti < 0) || (l.i === n - 1 && avanti > 0)) {
    a.x -= p.tx * avanti;
    a.z -= p.tz * avanti;
    a.u *= 0.3;
  }
  return botta;
}
function guida(dt) {
  if (!auto) return;
  const ora = performance.now();
  if (multi) {
    // online: fermi fino alla luce verde del semaforo, poi il tempo è quello dalla luce verde (come per il server)
    corsa.semaforo();
    if (stato === 'conto' && corsa.pronti()) stato = 'prova';
  } else if (stato === 'conto' && !inPausa) {
    const manca = Math.ceil((contoFino - ora) / 1000);
    $('conto').textContent = manca > 0 ? manca : 'VIA!';
    if (manca !== contoSentito) suoni.segnale(manca > 0 ? 'semaforo' : 'via');
    contoSentito = manca;
    if (manca <= 0) {
      stato = 'prova';
      setTimeout(() => stato === 'prova' && ($('conto').textContent = ''), 700);
    }
  }
  const c = comandi();
  auto.frena = c.freno > 0.1; // per gli altri (online): luci dei freni
  const sPrima = localizza(strada, auto.x, auto.z, auto.indice).s;
  resto = Math.min(resto + dt, 0.1);
  let botta = 0;
  while (resto >= PASSO) {
    resto -= PASSO;
    if (stato === 'conto' || stato === 'menu' || inPausa) continue;
    botta = Math.max(botta, passoAuto(auto, c));
  }
  if (stato === 'prova' && !inPausa) {
    tempo = multi ? Math.max(0, (corsa.dalVia() ?? 0) / 1000) : tempo + dt;
    fermo = Math.hypot(auto.u, auto.v) < 1 ? fermo + dt : 0;
    if ((conPilota || guidaAutomatica) && fermo > 2) ((fermo = 0), rimettiInStrada());
    const s = localizza(strada, auto.x, auto.z, auto.indice).s;
    if (intermedio == null && sPrima < strada.intermedio && s >= strada.intermedio) {
      intermedio = tempo + penalita;
      suoni.segnale('settore');
      const m = migliori[idProva];
      const d = m?.intermedio ? intermedio - m.intermedio : null;
      avviso(
        'Intermedio ' +
          fmt(intermedio) +
          (d == null ? '' : ' (' + (d <= 0 ? '−' : '+') + Math.abs(d).toFixed(2) + ')')
      );
      scriviTempi();
    }
    if (sPrima < strada.arrivo && s >= strada.arrivo) arrivo();
  }
  disegno.aggiorna(auto);
  if (stato !== 'menu') effetti.scie(auto, tracce, dt);
  if (stato !== 'menu' && !inPausa) {
    const vel = Math.hypot(auto.u, auto.v);
    const scivola = Math.max(...auto.ruote.map(w => w.scivola));
    suoni.aggiorna(auto.giri, c.gas || 0, scivola * 0.6, true, vel, auto.marcia);
    if (botta > 1) suoni.urto(botta);
  }
}

// telecamera: dietro (insegue la direzione con un po' di ritardo, così la derapata si vede), cofano, alta; nel menu
// gira piano attorno all'auto al via
let camYaw = 0,
  giro = 0;
const camPos = new THREE.Vector3(),
  guarda = new THREE.Vector3(),
  bersaglio = new THREE.Vector3();
// online, chi entra a corsa partita guarda: la telecamera segue un'altra auto
function seguito() {
  if (multi && !corsa.inGara() && ['via', 'corsa'].includes(corsa.fase())) {
    const a = corsa.altreAuto().find(x => Number.isFinite(x.x));
    if (a) return a;
  }
  return auto;
}
function aggiornaCamera(dt) {
  if (!auto) return;
  const A = seguito(); // l'auto da seguire: la mia, o un'altra se guardo
  disegno.gruppo.visible = A === auto;
  if (stato === 'menu' && !inPausa && A === auto) {
    giro += dt * 0.15;
    camera.position.set(A.x + Math.sin(giro) * 7.5, 1.9, A.z + Math.cos(giro) * 7.5);
    camera.lookAt(A.x, 0.7, A.z);
    return;
  }
  let diff = A.h - camYaw;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  camYaw += diff * Math.min(1, dt * 3.2);
  const fx = Math.sin(camYaw),
    fz = Math.cos(camYaw);
  // vista dal cofano (anche sullo schermo del cabinato, vista 3, si usa la vista da dietro)
  if (vista === 1) {
    camera.position.set(A.x + Math.sin(A.h) * 0.4, 1.35, A.z + Math.cos(A.h) * 0.4);
    camera.lookAt(A.x + Math.sin(A.h) * 20, 0.9, A.z + Math.cos(A.h) * 20);
    return;
  }
  const dietro = vista === 2 ? 11 : 6.4,
    alto = vista === 2 ? 6.5 : 2.5;
  bersaglio.set(A.x - fx * dietro, alto, A.z - fz * dietro);
  if (camPos.lengthSq() === 0) camPos.copy(bersaglio);
  camPos.lerp(bersaglio, Math.min(1, dt * 12));
  camera.position.copy(camPos);
  guarda.set(A.x + fx * 3, 0.9, A.z + fz * 3);
  camera.lookAt(guarda);
}

// sullo schermo del cabinato: velocità e marcia a sinistra, tempo a destra (in alto: in basso c'è il volante)
function scritteVideo() {
  const g = videoG,
    W2 = video.width;
  g.fillStyle = 'rgba(8,9,12,0.62)';
  g.fillRect(0, 0, W2, 36);
  g.font = '700 17px ui-monospace, Menlo, monospace';
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  g.fillStyle = '#f3efe4';
  g.fillText($('velocita').textContent + ' km/h', 12, 18);
  g.fillStyle = '#e8c35a';
  g.fillText($('marcia').textContent, 114, 18);
  g.textAlign = 'right';
  g.fillStyle = '#f3efe4';
  g.fillText($('tempo').textContent, W2 - 12, 18);
}

// ---------------------------------------------------------------- misure (prove) e ciclo
let registro = null;
function misura(secondi = 5) {
  return new Promise(ok => (registro = { tempi: [], fine: performance.now() + secondi * 1000, ok }));
}
// non più di 60 disegni al secondo sugli schermi veloci (docs/prestazioni.md, «Giro 6 dell'Area 16»)
const ritmo = creaRitmo();
let prima = performance.now();
function ciclo(ora) {
  requestAnimationFrame(ciclo);
  if (!ritmo(ora)) return;
  const ms = ora - prima,
    dt = Math.min(0.05, ms / 1000);
  prima = ora;
  guida(dt);
  // (anche dopo l'arrivo: il server vede passare la linea solo con una posizione oltre)
  corsa?.aggiorna(dt, auto, stato === 'prova' || stato === 'arrivo');
  effetti.aggiorna(dt);
  aggiornaCamera(dt);
  if (!videoAcceso) renderer.render(scena, camera);
  else if (ora - videoAt > 33) {
    // sullo schermo del cabinato: la corsa piccola, 30 volte al secondo, con velocità, marcia e tempo in alto
    videoAt = ora;
    renderer.render(scena, camera);
    videoG.drawImage(renderer.domElement, 0, 0, video.width, video.height);
    scritteVideo();
    window.gtSchermo.nuovo++;
  }
  if (auto) window.gtSchermo.sterzo = Math.max(-1, Math.min(1, auto.sterzo / RALLY.sterzoMax));
  // al cabinato: la fotografia della corsa 15 volte al secondo per chi guarda lo schermo da vicino (anche a tutto
  // schermo), col numero della prova
  if (alCabinato && ['conto', 'prova', 'arrivo'].includes(stato) && ora - liveAt > 66) {
    liveAt = ora;
    const s = window.gtSchermo.fotografia();
    if (s) all('live', { s, p: PROVE.findIndex(p => p.id === idProva) });
  }
  if (inApp) davanti();
  window.rallyGioco.pronto = true; // primo fotogramma fatto (tests/pagine.test.mjs)
  if (auto && stato !== 'menu') {
    $('velocita').textContent = Math.round(Math.hypot(auto.u, auto.v) * 3.6);
    $('marcia').textContent = auto.marcia < 0 ? 'R' : auto.marcia;
    if (stato === 'prova') $('tempo').textContent = fmt(tempo + penalita);
    if (stato === 'prova' && penalita && intermedio == null) scriviTempi();
  }
  if (avvisoFino && ora > avvisoFino) ((avvisoFino = 0), ($('avviso').textContent = ''));
  if (registro) {
    registro.tempi.push(ms);
    if (ora >= registro.fine) {
      const t = registro.tempi.slice(1).sort((a, b) => a - b);
      const media = t.reduce((a, b) => a + b, 0) / t.length;
      registro.ok({
        fps: Math.round(1000 / media),
        peggioreMs: Math.round(t.at(-1)),
        disegni: renderer.info.render.calls,
        triangoli: renderer.info.render.triangles
      });
      registro = null;
    }
  }
}

// avvio: menu col paesaggio della prima prova dietro (o subito in gara col pilota automatico)
apriProva(provaEsiste(parametri.get('prova')) ? parametri.get('prova') : PROVA_BASE);
mettiAlVia();
riempiMenu();
// online: niente menu da soli, la sala della corsa arriva con lo stato della stanza
if (multi) $('menu').hidden = true;
if (conPilota) {
  $('scelta-prova').value = idProva;
  avvia();
}
requestAnimationFrame(ciclo);

// per le prove (tests/pagine.test.mjs e l'anteprima)
window.rallyGioco = {
  pronto: false,
  misura,
  automatico: si => (guidaAutomatica = !!si),
  // porta l'auto lanciata a `metri` dall'arrivo (per provare in fretta arrivo e campionato)
  salta(metri = 40) {
    const i = idx(strada.arrivo - metri),
      p = strada.punti[i];
    Object.assign(auto, { x: p.x, z: p.z, h: Math.atan2(p.tx, p.tz), u: 15, v: 0, r: 0, indice: i });
  },
  tasti,
  stato: () => ({
    stato,
    prova: idProva,
    tempo,
    penalita,
    s: auto && localizza(strada, auto.x, auto.z, auto.indice).s,
    arrivo: strada.arrivo,
    vel: auto && Math.hypot(auto.u, auto.v),
    gara: gara && { modo: gara.modo, n: gara.n, prove: gara.prove.length, tempi: gara.tempi.length }
  })
};
