// Binotto GT (docs/binotto-gt.md): da soli col cronometro, o corsa in più giocatori dentro l'app (?multiplayer=1).
// Qui: ciclo del gioco a passo fisso, comandi (tastiera, joypad, tasti a schermo), tre viste, cruscotto e menu.
// La GT ha la sua fisica (fisica-pista.js, urti-pista.js), gli altri veicoli guida.js e contatti.js: sceglie fisiche.js. I
// veicoli sono in veicoli.js, la pista in pista.js, il cronometro in giro.js, la corsa con gli altri in corsa.js, le
// regolazioni del menu di pausa in impostazioni.js. Da soli il veicolo lo sceglie chi gioca; in corsa è uguale per tutti, lo
// sceglie chi la crea;
// ?pilota fa guidare il pilota automatico.
import * as THREE from 'three';
import { appoggio, fondo, localizza, partenza, terreno, urtaBarriere } from './pista.js?v=1d5206eb67';
import {
  PISTE,
  PISTA_BASE,
  pistaDa,
  pistaEsiste,
  tieniPiste,
  conSalite,
  nomePista
} from './circuiti.js?v=12eea7c720';
import { PASSO } from './guida.js?v=62886e7833';
import { creaAuto, eNuova, fisicaDi } from './fisiche.js?v=bdcd6d28ed';
import { vibra } from './fisica-pista.js?v=ffecbd10f4';
import { urtaMuri } from './urti-pista.js?v=c0a643faf0';
import { mettiScia, preparaScia } from './scia.js?v=4dc65c8c36';
import { VEICOLI, ELENCO_VEICOLI, VEICOLO_BASE, veicoloEsiste } from './veicoli.js?v=94dddd2b22';
import { nuovoGiro, aggiornaGiro, sporca, scriviTempo, scriviDelta } from './giro.js?v=0722dc43dd';
import { buttaAsfalto } from './asfalto.js?v=c3fe5b7c9d';
import { creaScena } from './scena.js?v=3b0b640b7f';
import { vestiAuto } from './modelli.js?v=764a7f33bc';
import { LIVREE, LIVREA_BASE, LIVREE_UGUALI, fotoLivrea, livreaEsiste } from './livree.js?v=a1d213b986';
import { creaConfronto, leggiStrumenti } from './strumenti.js?v=310c19739c';
import { creaSuoni } from './motori.js?v=856b70a2ed';
import { creaTracce, creaSguardo, creaSpecchio, creaPendio } from './viste.js?v=c6067f4e2e';
import { LIVELLI, NITIDO, ORE, absAttacca, creaLuci } from './luci.js?v=5eceaacef1';
import { creaMezzo, creaRiposo, creaRitmo } from './ritmo.js?v=6490502050';
import { creaNitidezza } from '../nitidezza.js?v=4f88246fb0';
import { creaVelocita } from './velocita.js?v=ddc6214ed7';
import { creaSporco } from './sporco.js?v=e4056a469d';
import { creaBotti } from './botti.js?v=fe9e0b7505';
import { creaCordolo } from './cordolo-suono.js?v=44348c7c42';
import { creaPad } from './pad.js?v=4e350b600b';
import { creaImpostazioni } from './impostazioni.js?v=d59acaf1a0';
import { creaCorsa } from './corsa.js?v=b9ec8f988c';
import { creaLeve } from '../leve-guida.js?v=b5f475f66d';
import { readAppearance } from '../appearance.js?v=44261e149e';

const $ = id => document.getElementById(id);
// giro migliore ricordato sul dispositivo, per veicolo e per pista. Quelli della guida di prima (chiavi
// «binotto-gt-migliore-<pista>») e quelli delle piste ancora piane (senza «-salite») restano lì ma non si confrontano: i
// tempi nuovi sono altri. Lo stesso per la GT con la sua fisica («-pista»: record da zero, 27 dicembre 2026)
const chiaveRecord = () =>
  'binotto-gt-giro-' +
  autoId +
  '-' +
  pistaId +
  (conSalite(pistaId) ? '-salite' : '') +
  (eNuova(autoId) ? '-pista' : '');
const CHIAVE_AUTO = 'binotto-gt-auto';
const CHIAVE_LIVREA = 'binotto-gt-livrea';
const CHIAVE_PISTA = 'binotto-gt-pista';
const CHIAVE_AIUTI = 'binotto-gt-aiuti';
const CHIAVE_LIVELLO = 'binotto-gt-livello';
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
$('scena').append(renderer.domElement);
// la pista: quella dell'indirizzo (?pista=), se no l'ultima scelta (le 16 piste: circuiti.js)
// (in corsa decide la stanza: si parte dall'Autodromo finché non arriva lo stato)
let pistaId =
  [parametri.get('pista'), multi ? null : leggi(CHIAVE_PISTA, null)].find(pistaEsiste) || PISTA_BASE;
let pista = pistaDa(pistaId);
let scena = creaScena(pista, renderer);
const sotto = (x, z) => terreno(pista, x, z, auto?.indice); // il terreno vicino alla mia auto
let tracce = creaTracce(scena, sotto, false); // il fumo lo fa sporco.js
const velocita = creaVelocita(renderer),
  sporco = creaSporco($('schizzi'));
velocita.monta(scena);
sporco.monta(scena);
// il veicolo: come la pista
let autoId =
  [parametri.get('auto'), multi ? null : leggi(CHIAVE_AUTO, null)].find(veicoloEsiste) || VEICOLO_BASE;
// la livrea della mia GT (livree.js). In corsa la dà il server: la preferita, o un'altra se due l'hanno già presa
let livreaId = [leggi(CHIAVE_LIVREA, null)].find(livreaEsiste) || LIVREA_BASE;
// colori del personaggio: servono all'auto di riserva (auto3d.js), se il modello non arriva
let look = {};
try {
  look = readAppearance();
} catch {
  /* niente personaggio salvato: colori di base */
}
let disegno;
// luci, ora del giorno e quanto è curato il disegno (luci.js). Al computer si parte da Alto, approvato dal proprietario; col
// dito (telefono) da Basso, il disegno di sempre
const luci = creaLuci(renderer);
let livello = leggi(CHIAVE_LIVELLO, null);
if (!Object.hasOwn(LIVELLI, livello ?? ''))
  livello = matchMedia('(pointer: coarse)').matches ? 'basso' : 'alto';
luci.metti({ livello });
luci.monta(scena);
function vesti() {
  sporco.vesti();
  disegno?.togli();
  disegno = vestiAuto(autoId, renderer, { scocca: look.shirt, striscia: look.shorts }, livreaId);
  scena.add(disegno.gruppo);
}
vesti();
const camera = new THREE.PerspectiveCamera(60, 1, 0.3, 1600);
camera.layers.enable(1); // i nomi sopra le auto (corsa.js): nello specchietto non si vedono, sarebbero al contrario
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
  // joystick a schermo della Lobby (leve-guida.js): { sterzo } oppure { gas, freno }
  leva(c) {
    Object.assign(leva, c);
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
// col menu davanti si disegna di meno (ritmo.js, creaRiposo)
const riposo = creaRiposo(),
  nitidezza = creaNitidezza(); // se il computer fatica si disegnano meno punti (nitidezza.js)
for (const nome of ['pointerdown', 'pointerup', 'wheel', 'keydown', 'input', 'change', 'message'])
  addEventListener(nome, () => riposo.tocca(performance.now()), { capture: true, passive: true });
addEventListener('pointermove', e => e.buttons && riposo.tocca(performance.now()), {
  capture: true,
  passive: true
});
function misura() {
  riposo.rifai();
  if (videoAcceso) {
    renderer.setPixelRatio(1);
    renderer.setSize(video.width, video.height, false);
    camera.aspect = video.width / video.height;
    camera.updateProjectionMatrix();
    return;
  }
  nitidezza.tetto(Math.min(devicePixelRatio, NITIDO[livello]));
  renderer.setPixelRatio(nitidezza.punti);
  const w = innerWidth,
    h = innerHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', misura);
misura();

// --- stato
const suoni = creaSuoni(),
  botti = creaBotti(suoni),
  cordolo = creaCordolo(suoni);
suoni.veicolo(VEICOLI[autoId].motore);
const aiuti = {
  abs: true,
  trazione: 1, // 0 spento, 1 leggero, 2 pieno (gli altri veicoli: spento o acceso)
  cambioAMano: false,
  specchio: !matchMedia('(pointer: coarse)').matches, // sul telefono spento: lo schermo è piccolo e costa
  ...leggi(CHIAVE_AIUTI, {})
};
aiuti.trazione = Math.min(2, Number(aiuti.trazione) || 0); // chi l'aveva salvato come acceso o spento
let auto, giro;
let vista = 0; // 0 dietro, 1 cofano, 2 abitacolo, 3 schermo del cabinato
const confronto = creaConfronto(); // distacco dal giro migliore metro per metro, per il Racelogic sulla plancia
let vistaMia = null; // in pausa, mentre si regola la visuale il menu ne mostra un'altra: qui resta la sua
let inGioco = false,
  inPausa = false,
  fuoriAvvisato = false;
const camPos = new THREE.Vector3(),
  camGuarda = new THREE.Vector3();
let camH = 0;

let avvisoFino = 0;
function avvisa(testo, tipo = '') {
  const a = $('avviso');
  a.textContent = testo;
  a.className = 'visto ' + tipo;
  avvisoFino = performance.now() + 2600;
}

// le regolazioni del menu di pausa, e quello che cambia quando se ne sposta una
const regola = creaImpostazioni($('opzioni'), {
  mostra: v => inPausa && vista !== (v ?? vistaMia) && mettiVista(v ?? vistaMia),
  cambiato: applica
});
let effetti;
function applica() {
  effetti = Object.fromEntries(['scia', 'bassa', 'campo', 'trema', 'aria'].map(k => [k, regola.quota(k)]));
  suoni.mescola({ gomme: regola.quota('gomme'), fuori: regola.quota('terra'), cordolo: 0 });
  cordolo.mescola(regola.quota('cordoli'));
  botti.mescola(regola.quota('urti'));
  mettiAiuti();
}
applica();
regola.conAiuti(eNuova(autoId));

const corsa = multi
  ? creaCorsa({
      scena,
      pista,
      renderer,
      veicolo: autoId,
      invia: packet => all('send', { packet }),
      avvisa,
      suoni,
      luci: () => Math.min(1, luci.accese)
    })
  : null;

// gli aiuti scelti nel menu (solo la fisica nuova li ha regolabili); il pilota automatico non sa controsterzare
function mettiAiuti() {
  if (!auto || !eNuova(autoId)) return;
  if (automatico) return void Object.assign(auto.guida, { contro: 1, stabile: 1, limite: 1 });
  auto.guida.contro = regola.quota('contro');
  auto.guida.stabile = regola.quota('stabile');
}
function mettiAuto(posto) {
  auto = creaAuto(autoId, posto.x, posto.z, posto.h);
  mettiAiuti();
  auto.indice = posto.indice;
  giro = nuovoGiro(pista, leggi(chiaveRecord(), null));
  aggiornaGiro(giro, localizza(pista, auto.x, auto.z, auto.indice).s, 0);
  camH = auto.h;
  Object.assign(auto, sotto(auto.x, auto.z), { i: undefined });
  pendio.riparti(auto);
  fuoriAvvisato = false;
  scriviCruscotto();
}
const nuovaPartenza = () => mettiAuto(partenza(pista));

// --- cambio di pista (menu del Singolo; in corsa la decide la stanza, anche gara per gara nel campionato): scena nuova,
// auto e altre auto spostate lì, la vecchia liberata, giro migliore di quella pista
function liberaScena(s) {
  buttaAsfalto(s);
  s.traverse(o => {
    if (o.isInstancedMesh) o.dispose();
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
  $('scelta-pista').value = pistaId;
  $('scelta-auto').value = autoId;
  $('riga-livree').hidden = !conLivree();
  // in alto, sotto i tasti: il circuito di adesso (in corsa anche la gara del campionato)
  $('circuito').textContent = (multi && corsa?.scrittaGara()) || nomePista(pistaId);
  // (in corsa lo stato arriva spesso: la fila che uno sta scorrendo non si sposta)
  if (!multi || !$('riga-livree').scrollLeft) mostraLivrea();
}
function cambiaPista(id) {
  if (!pistaEsiste(id) || id === pistaId) return false;
  const pistaPrima = pistaId;
  pistaId = id;
  pista = pistaDa(id);
  tieniPiste([pistaId, pistaPrima]);
  const vecchia = scena;
  scena = creaScena(pista, renderer);
  tracce = creaTracce(scena, sotto, false);
  velocita.monta(scena);
  sporco.monta(scena);
  luci.smonta();
  scena.add(disegno.gruppo);
  corsa?.cambia(scena, pista);
  luci.monta(scena);
  liberaScena(vecchia);
  if (!multi) {
    scrivi(CHIAVE_PISTA, id);
    nuovaPartenza();
  }
  scriviPista();
  return true;
}
// cambio di veicolo: nel menu del Singolo, o quando chi crea la corsa ne ha scelto un altro (per tutti)
function cambiaAuto(id) {
  if (!veicoloEsiste(id) || id === autoId) return false;
  autoId = id;
  vesti();
  disegno.dentro(vista === 2);
  suoni.veicolo(VEICOLI[id].motore);
  regola.conAiuti(eNuova(id));
  corsa?.vesti(id);
  if (!multi) {
    scrivi(CHIAVE_AUTO, id);
    nuovaPartenza();
  }
  scriviPista();
  return true;
}
window.binottoGTPista = () => pistaId; // per le prove

// --- luci e dettaglio grafico, nel menu
for (const [k, nome] of Object.entries(LIVELLI)) $('livello').add(new Option(nome, k));
for (const [k, O] of Object.entries(ORE)) $('ora').add(new Option(O.nome, k));
$('livello').value = livello;
const scriviFari = () =>
  ($('fari').textContent = 'Fari: ' + ['spenti', 'anabbaglianti', 'abbaglianti'][luci.accese]);
function cambiaFari() {
  luci.cambiaFari();
  scriviFari();
}
$('fari').addEventListener('click', cambiaFari);
$('ora').addEventListener('change', () => {
  luci.metti({ ora: $('ora').value }); // col buio i fari si accendono da soli
  scriviFari();
});
$('livello').addEventListener('change', () => {
  livello = $('livello').value;
  scrivi(CHIAVE_LIVELLO, livello);
  luci.metti({ livello });
  misura();
  // la vernice cambia col livello: le auto si rivestono
  vesti();
  disegno.dentro(vista === 2);
  corsa?.vesti(autoId);
});
// menu del Singolo: le 16 piste con la lunghezza; in corsa la sceglie chi crea, nella stanza
for (const p of PISTE)
  $('scelta-pista').add(new Option(p.nome + ' · ' + p.km.toFixed(1).replace('.', ',') + ' km', p.id));
for (const id of ELENCO_VEICOLI)
  $('scelta-auto').add(new Option(VEICOLI[id].nome + ' · ' + VEICOLI[id].detto, id));
$('riga-pista').hidden = $('riga-auto').hidden = multi;
$('scelta-auto').addEventListener('change', e => {
  cambiaAuto(e.target.value);
  e.target.blur();
});
// le livree della GT: una fila di foto che scorre; il cambio si vede subito e resta su questo dispositivo. In corsa la
// fila sta nella stanza e si cambia fino al via
function conLivree() {
  if (!multi) return autoId === 'gt';
  const suaScelta = !$('stanza-scelte').hidden && $('stanza-auto').value === 'gt';
  return !corsa.inGara() && (autoId === 'gt' || suaScelta);
}
function cambiaLivrea(id) {
  if (corsa?.inGara() || !livreaEsiste(id) || id === livreaId) return false;
  scrivi(CHIAVE_LIVREA, id);
  // in corsa cambia quando il server dice di sì (portaLivrea, dallo stato della stanza)
  if (multi) all('send', { packet: { type: 'livrea', id } });
  else portaLivrea(id);
  return true;
}
function portaLivrea(id) {
  livreaId = id;
  const scelta = $('riga-livree').querySelector(`[value="${id}"]`);
  scelta.checked = true;
  mostraLivrea('smooth');
  // in pausa la si guarda da fuori (riprendendo torna la propria vista), e appena arriva si ridisegna
  if (inPausa && vista !== 3 && vista !== 0) mettiVista(0);
  disegno.livrea(id).then(() => riposo.tocca(performance.now()));
}
// la foto scelta in mezzo alla fila; si muove solo la fila, non il menu
function mostraLivrea(behavior = 'auto') {
  const fila = $('riga-livree'),
    foto = fila.querySelector(':checked')?.closest('label');
  if (foto) fila.scrollTo({ left: foto.offsetLeft - (fila.clientWidth - foto.offsetWidth) / 2, behavior });
}
// stato della stanza: la livrea che mi ha dato il server, e quelle già prese da due altri
function livreeDaStanza(piloti, io) {
  const mia = piloti.find(p => p.id === io)?.livrea;
  if (livreaEsiste(mia) && mia !== livreaId) portaLivrea(mia);
  for (const i of $('riga-livree').querySelectorAll('input')) {
    i.checked = i.value === livreaId;
    i.disabled = piloti.filter(p => p.id !== io && p.livrea === i.value).length >= LIVREE_UGUALI;
  }
}
if (multi) {
  $('stanza-nota').after($('riga-livree'));
  $('stanza-auto').addEventListener('change', scriviPista);
}
for (const { id, nome, numero } of LIVREE) {
  const l = document.createElement('label');
  l.innerHTML = `<input type="radio" name="livrea" value="${id}"><img src="${fotoLivrea(id)}" alt="" width="400" height="225" draggable="false"><span>${nome} <b>${numero}</b></span>`;
  const i = l.querySelector('input');
  i.checked = id === livreaId;
  i.addEventListener('change', () => cambiaLivrea(id));
  $('riga-livree').append(l);
}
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
  if (eNuova(autoId)) {
    Object.assign(auto, creaAuto(autoId, p.x, p.z, Math.atan2(p.tx, p.tz)), { indice: l.i });
    mettiAiuti();
  }
  Object.assign(auto, { x: p.x, z: p.z, h: Math.atan2(p.tx, p.tz), u: 0, v: 0, r: 0, indice: l.i });
  if (auto.marcia < 1) auto.marcia = 1;
  auto.pitch = auto.pitchV = auto.roll = auto.rollV = auto.sterzo = auto.volante = 0;
  auto.voglia = auto.uscita = auto.slitta = auto.traverso = 0;
  sporca(giro);
  corsa?.segnaRimessa();
  avvisa('Rimesso in pista\ngiro non valido per il record', 'peggio');
}

// --- comandi
const tasti = new Set();
// i joystick a schermo del telefono (leve-guida.js), qui sotto o nella Lobby: sterzo -1..1, gas e freno 0..1
const leva = { sterzo: 0, gas: 0, freno: 0 };
let joypad = null;
const premuti = new Map(); // tasti del joypad già premuti (per agire una volta sola)
function cambiaMarcia(verso) {
  // con la fisica nuova la folle si mette e si toglie a mano anche col cambio automatico
  if (!aiuti.cambioAMano && !eNuova(autoId)) return;
  auto.chiesta = verso;
}
addEventListener('keydown', e => {
  if (e.repeat) return void (inPausa && regola.tasto(e));
  tasti.add(e.code);
  suoni.avvia();
  if (e.code === 'Escape' || e.code === 'KeyP') pausa(!inPausa);
  else if (inPausa) regola.tasto(e);
  else if (!inGioco || inPausa) return;
  else if (e.code === 'KeyR') rimetti();
  else if (e.code === 'KeyC') cambiaVista();
  else if (e.code === 'KeyE') cambiaMarcia(1);
  else if (e.code === 'KeyQ') cambiaMarcia(-1);
  else if (e.code === 'KeyL') cambiaFari();
  else if (e.code === 'KeyF') luci.lampeggia();
  else if (corsa?.spettatore() && (e.code === 'ArrowLeft' || e.code === 'ArrowRight'))
    corsa.cambiaSeguito(e.code === 'ArrowLeft' ? -1 : 1);
  if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
});
addEventListener('keyup', e => tasti.delete(e.code));
addEventListener('blur', () => tasti.clear());
for (const b of document.querySelectorAll('[data-tasto]')) {
  const giu = e => {
    e.preventDefault();
    suoni.avvia();
    b.classList.add('premuto');
    cambiaMarcia(b.dataset.tasto === 'su' ? 1 : -1);
  };
  const su = () => b.classList.remove('premuto');
  b.addEventListener('pointerdown', giu);
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, su);
}
addEventListener('contextmenu', e => e.preventDefault());
// i due joystick; chi guarda la corsa cambia auto con quello di sinistra (una volta per spinta)
let spinto = false;
const leve = creaLeve(c => {
  suoni.avvia();
  if (corsa?.spettatore()) {
    if ('sterzo' in c) {
      const forte = Math.abs(c.sterzo) > 0.5;
      if (forte && !spinto) corsa.cambiaSeguito(c.sterzo > 0 ? -1 : 1);
      spinto = forte;
    }
    return;
  }
  Object.assign(leva, c);
});
$('comandi').prepend(leve.sterzo);
$('comandi').lastElementChild.append(leve.pedali);

// il DualSense si legge anche da pad.js: una volta acceso via Bluetooth il browser può non vederlo più
const pad = creaPad((si, detto) => {
  $('vibra').textContent = si ? 'Vibrazione accesa: prova' : 'Accendi la vibrazione del DualSense';
  avvisa(si ? 'Vibrazione accesa\n' + detto : detto);
});
$('vibra').hidden = !pad.possibile;
$('vibra').addEventListener('click', () => pad.collega());
function trovaJoypad() {
  let pads = [];
  try {
    pads = navigator.getGamepads?.() || [];
  } catch {
    /* controller vietato in questo riquadro */
  }
  return (joypad = pad.leggi() || [...pads].find(p => p && p.connected) || null);
}
// il pad trema quando le gomme arrivano al limite, sui cordoli, sull'erba e negli urti
let colpoPad = 0,
  tremaDopo = 0;
function tremaPad(ora) {
  const forza = regola.quota('vibrazione');
  if (!forza || !eNuova(autoId) || ora < tremaDopo) return;
  tremaDopo = ora + 60;
  const [strongMagnitude, weakMagnitude] = vibra(auto).map((x, i) =>
    Math.min(1, Math.max(x, colpoPad * (i ? 0.7 : 1)) * forza)
  );
  colpoPad = colpoPad > 0.1 ? colpoPad * 0.78 : 0;
  if (pad.acceso) return pad.scuoti(strongMagnitude, weakMagnitude);
  if (strongMagnitude > 0.02 || weakMagnitude > 0.02)
    joypad?.vibrationActuator
      ?.playEffect?.('dual-rumble', { duration: 90, strongMagnitude, weakMagnitude })
      ?.catch(() => {});
}

function leggiJoypad() {
  if (!trovaJoypad()) return null;
  const b = i => joypad.buttons[i] || { value: 0, pressed: false };
  const una = (i, fai) => {
    const giu = b(i).pressed;
    if (giu && !premuti.get(i)) fai();
    premuti.set(i, giu);
  };
  if (inGioco && !inPausa) {
    una(3, cambiaVista);
    una(8, rimetti);
    una(2, luci.lampeggia); // Quadrato (X)
    una(10, cambiaFari); // levetta sinistra premuta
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
  if (automatico)
    return { ...fisicaDi(autoId).pilota(pista, auto, localizza), aiuti: { ...aiuti, trazione: 2 } };
  const sulTelefono = leva.sterzo || leva.gas || leva.freno ? { ...leva, manoFreno: false } : null;
  const pad = sulTelefono || leggiJoypad();
  const k = c => tasti.has(c);
  const sx = k('ArrowLeft') || k('KeyA'),
    dx = k('ArrowRight') || k('KeyD');
  const gas = k('ArrowUp') || k('KeyW') ? 1 : 0;
  const freno = k('ArrowDown') || k('KeyS') ? 1 : 0;
  const digitale = { sterzo: (sx ? 1 : 0) - (dx ? 1 : 0), gas, freno, manoFreno: k('Space') };
  const a = { ...aiuti, cambioAMano: aiuti.cambioAMano };
  // il joypad (o i joystick del telefono) vale quando lo si usa; i tasti restano buoni insieme
  if (pad && (pad.sterzo || pad.gas || pad.freno || pad.manoFreno) && !digitale.sterzo && !gas && !freno)
    return { ...pad, aiuti: a, cambioAMano: aiuti.cambioAMano };
  return { ...digitale, aiuti: { ...a, sterzoDolce: true }, cambioAMano: aiuti.cambioAMano };
}

// Viste. «Gioca» porta sempre nell'abitacolo (scelta del proprietario, 30 dicembre 2026). Seduti a un cabinato della
// Lobby (lo dice l'app) c'è anche la vista 3, «sullo schermo del cabinato»: la pagina del gioco sta dietro la Lobby e si
// guida guardando lo schermo; ci si arriva con C, che poi torna a tutto schermo (da dietro, dal cofano, dall'abitacolo,
// col visore 3D sul personaggio). Chi è vicino vede la corsa sullo schermo del cabinato in tutte le viste.
const VISTE = ['Vista da dietro', 'Vista dal cofano', "Vista dall'abitacolo", 'Schermo del cabinato'];
let alCabinato = false;
function mettiVista(v) {
  vista = v;
  disegno.dentro(vista === 2);
  camera.near = vista === 2 ? 0.06 : 0.3; // dentro, volante e montanti sono vicini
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
  if (d === davantiDetto) return;
  all('vista', { davanti: (davantiDetto = d) });
  leva.sterzo = leva.gas = leva.freno = 0; // i joystick della Lobby spariscono, anche col dito ancora giù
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
          scrivi(chiaveRecord(), giro.migliore); // il pilota automatico non fa record
          // da soli: il giro migliore va al record di tutti (5 gettoni a chi lo batte, docs/gettoni.md)
          if (multi) dichiara();
          else
            all('record', {
              score: Math.round(e.tempo * 1000),
              pista: pistaId,
              auto: autoId,
              salite: conSalite(pistaId),
              fisica: eNuova(autoId)
            });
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
  if (si === inPausa) return;
  if (si) vistaMia = vista;
  else if (vista !== vistaMia) mettiVista(vistaMia);
  inPausa = si;
  $('menu').hidden = !si;
  $('menu').classList.add('in-pausa');
  if (si) {
    regola.aperto();
    $('via').focus();
  } else document.activeElement?.blur();
  $('opzioni').hidden = false;
  $('ricomincia').hidden = multi;
  $('via').textContent = 'Riprendi';
  scriviPista();
  if (!multi) suoni.pausa(si);
  if (!si) suoni.avvia();
  tasti.clear();
  leve.lascia();
  leva.sterzo = leva.gas = leva.freno = 0;
}
function inizia() {
  suoni.avvia();
  inGioco = true;
  mettiVista(2); // si parte dal posto di guida, anche al cabinato (scelta del proprietario, 30 dicembre 2026)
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
$('opzioni-rimetti').addEventListener('click', () => {
  pausa(false);
  rimetti();
});
$('di-base').addEventListener('click', () => regola.base());
$('abs').checked = aiuti.abs;
$('trazione').value = String(aiuti.trazione);
$('trazione').addEventListener('change', () => {
  aiuti.trazione = Number($('trazione').value);
  scrivi(CHIAVE_AIUTI, aiuti);
});
$('cambio-mano').checked = aiuti.cambioAMano;
$('retro').checked = aiuti.specchio;
$('suono').checked = suoni.acceso;
function mostraMarce() {
  $('marce').hidden = !aiuti.cambioAMano || $('comandi').hidden;
}
for (const [id, chiave] of [
  ['abs', 'abs'],
  ['cambio-mano', 'cambioAMano'],
  ['retro', 'specchio']
])
  $(id).addEventListener('change', () => {
    aiuti[chiave] = $(id).checked;
    scrivi(CHIAVE_AIUTI, aiuti);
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
      mettiVista(!si ? 0 : inGioco ? 2 : 3);
    }
  });

// --- corsa in più giocatori: stanza, griglia, auto degli altri
// il mio giro migliore con la pista e il veicolo della stanza (serve per la griglia)
function dichiara() {
  const tempo = leggi(chiaveRecord(), null)?.tempo;
  all('send', { packet: { type: 'ciao', migliore: tempo ? Math.round(tempo * 1000) : null } });
}
let dichiarato = null;
if (multi) {
  $('bandiera').hidden = false;
  $('bandiera').addEventListener('click', () => {
    $('stanza').hidden = false;
    scriviPista();
  });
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
      const nuovaPista = pistaEsiste(d.state.pista) && cambiaPista(d.state.pista),
        altraAuto = cambiaAuto(d.state.auto);
      const azioni = corsa.nuovoStato(d.state, d.player);
      livreeDaStanza(d.state.piloti, d.player);
      corsa.collegato(d.connected !== false);
      if (d.connected !== false && dichiarato !== chiaveRecord()) {
        dichiarato = chiaveRecord();
        dichiara();
      }
      if ((nuovaPista || altraAuto) && !azioni.nuova) nuovaPartenza();
      if (azioni.nuova) {
        mettiAuto(azioni.griglia || partenza(pista));
        $('stanza').hidden = true;
        if (!inGioco) inizia();
        if (inPausa) pausa(false);
      }
      if (azioni.fine) $('stanza').hidden = false;
      scriviPista();
      $('guardi').hidden = !corsa.spettatore();
      all('racing', { on: corsa.inGara() });
    } else if (tipo === 'pose') corsa.nuovaPosa(d.id, d.p);
    else if (tipo === 'ora' && d.d) corsa.ora(d.d);
    else if (tipo === 'urto' && d.d) {
      // l'altro telefono ha visto che mi ha toccato
      sentiUrto(corsa.urtoDaFuori(auto, d.d));
    } else if (tipo === 'connection') corsa.collegato(!!d.connected);
  });
  $('menu').hidden = true;
  $('stanza').hidden = false;
}

// un urto { tipo, forza, striscia, avanti, lato }: suono, telecamera e pad. Finché si struscia si sente il raschio
let scuote = 0,
  raschio = null,
  raschiaDa = -1e9;
function sentiUrto(b) {
  if (!b) return;
  if (!eNuova(autoId)) {
    if (b.forza > 1) suoni.urto(b.forza);
    return;
  }
  botti.colpo(b);
  if (b.forza < 0.6) return;
  scuote = Math.max(scuote, Math.min(1, b.forza / 14));
  colpoPad = Math.max(colpoPad, Math.min(1, 0.25 + b.forza / 9));
}

// --- telecamera: da dietro guarda dove va l'auto, non dove punta il muso, così il traverso si vede. Ci si guarda
// intorno trascinando sulla scena, con B (dietro) o con la levetta destra; lo specchietto si spegne dal menu. Andando
// forte l'auto non si allontana (richiesta del proprietario): la velocità la danno gli effetti di velocita.js
const occhi = creaSguardo(renderer.domElement, { dietro: () => tasti.has('KeyB'), controller: () => joypad }),
  specchio = creaSpecchio(renderer, $('specchio')),
  avanti = new THREE.Vector3(),
  pendio = creaPendio();
function daDietro(a, dt, sguardo) {
  const vel = Math.hypot(a.u, a.v),
    verso = a.h + (vel > 4 && a.u > 0 ? Math.atan2(a.v, a.u) * 0.65 : 0);
  camH += Math.atan2(Math.sin(verso - camH), Math.cos(verso - camH)) * (1 - Math.exp(-dt * 6));
  avanti.set(Math.sin(camH + sguardo), 0, Math.cos(camH + sguardo));
  const t = velocita.daDietro(
    1.5 + VEICOLI[autoId].alto * 0.85,
    effetti,
    regola.valori.fuori + (camera.aspect < 1 ? 18 : 0) // col telefono in verticale di più, per vedere le curve
  );
  camPos.set(a.x, t.alta, a.z).addScaledVector(avanti, -t.dietro);
  camGuarda.set(a.x, t.guarda, a.z).addScaledVector(avanti, 4 * Math.max(0, Math.cos(sguardo)));
  pendio.daDietro(a, dt, camPos, camGuarda, terreno(pista, camPos.x, camPos.z, a.indice).y);
  return t.campo;
}
function muoviCamera(dt) {
  const seguita = corsa?.spettatore() ? corsa.autoSeguita() : null,
    sguardo = occhi.angolo,
    fuori = seguita || vista === 0 || vista === 3;
  let campo = velocita.campoDentro(effetti, regola.valori.dentro + (camera.aspect < 1 ? 8 : 0));
  if (fuori) campo = daDietro(seguita || auto, dt, sguardo);
  else {
    if (vista === 1) {
      avanti.set(Math.sin(auto.h), 0, Math.cos(auto.h));
      camPos
        .set(auto.x, auto.y + (1.15 - auto.pitch) * Math.max(1, VEICOLI[autoId].alto * 0.95), auto.z)
        .addScaledVector(pendio.lungo(auto, avanti), 1.2);
    } else {
      // dagli occhi di chi guida: la vista si muove con la scocca
      disegno.gruppo.updateMatrixWorld(true);
      // il sedile si alza, si abbassa e scorre: gli occhi vanno con lui
      disegno.testa.localToWorld(camPos.set(0, regola.valori.alto / 100, regola.valori.avanti / 100));
    }
    avanti.set(Math.sin(auto.h + sguardo), 0, Math.cos(auto.h + sguardo));
    camGuarda.copy(camPos).addScaledVector(pendio.lungo(auto, avanti), 20);
    camGuarda.y -= (vista === 1 ? 0.6 : 1.2) + auto.pitch * 20;
  }
  camera.position.copy(camPos);
  camera.lookAt(camGuarda);
  if (!fuori) camera.rotateZ(-auto.roll * 0.6 * Math.cos(sguardo) - pendio.fianco(auto, sguardo));
  if (!seguita) velocita.trema(camera, auto, effetti, vista === 2);
  // il contraccolpo di un urto: forte e corto
  if (scuote > 0.01) {
    const t = performance.now() / 1000;
    camera.rotateZ(scuote * 0.035 * Math.sin(t * 58));
    camera.rotateX(scuote * 0.025 * Math.sin(t * 47 + 1));
    camera.position.y += scuote * 0.05 * Math.sin(t * 66);
    scuote *= Math.exp(-dt * 7);
  } else scuote = 0;
  if (Math.abs(camera.fov - campo) > 0.02) {
    camera.fov = campo;
    camera.updateProjectionMatrix();
  }
}

// --- ciclo
let prima = performance.now(),
  resto = 0,
  guardava = false,
  startPrima = false,
  ultimoCruscotto = 0;
const suolo = (x, z, i) => fondo(pista, x, z, i),
  mezzo = creaMezzo(),
  tocca = creaRitmo(); // a 144 Hz si disegna un giro sì e uno no, sempre a passi uguali
let turno = false; // lo specchietto un fotogramma sì e uno no; quando tocca a lui i riflessi fanno una direzione invece di due
function ciclo(ora) {
  requestAnimationFrame(ciclo);
  if (!tocca(ora)) return;
  const guarda = corsa?.spettatore();
  const fermo = corsa?.ferma();
  const corre = inGioco && (!inPausa || multi) && !guarda;
  if (!!guarda !== guardava) suoni.zitto((guardava = !!guarda));
  // Options (o Start) apre e chiude il menu in qualsiasi momento; aperto, il pad lo comanda
  const start = !!trovaJoypad()?.buttons[9]?.pressed;
  if (start && !startPrima) pausa(!inPausa);
  startPrima = start;
  if (inPausa) regola.pad(joypad, ora);
  // menu davanti e nessuno che corre: la scena è ferma, si disegna di meno
  const riposa = !guarda && (!inGioco || (inPausa && !multi));
  if (riposa && (joypad?.buttons.some(b => b.pressed) || joypad?.axes.some(a => Math.abs(a) > 0.35)))
    riposo.tocca(ora);
  if (!riposo.disegna(ora, riposa, multi || scena.userData.gira)) return;
  const passato = ora - riposo.daQuando(prima, riposa),
    dt = Math.min(0.1, passato / 1000);
  prima = ora;
  if (inGioco && !riposa && !videoAcceso && nitidezza.guarda(passato, ora))
    renderer.setPixelRatio(nitidezza.punti);
  const nuova = eNuova(autoId),
    { passo, compressioni } = fisicaDi(autoId);
  if (corre) {
    resto += dt;
    let passi = 0,
      botta = null; // la più forte del fotogramma
    // la scia di chi sta davanti: con la fisica nuova, solo in corsa
    const vicine = nuova && corsa && preparaScia(pista) ? [auto, ...corsa.solide()] : null;
    // tasti e joypad letti una volta per disegno; in pausa durante una corsa l'auto va avanti da sola senza comandi
    const fissi = automatico
      ? null
      : inPausa
        ? { sterzo: 0, gas: 0, freno: 0, aiuti, cambioAMano: aiuti.cambioAMano }
        : comandi();
    while (resto >= PASSO && passi < 48) {
      const c = fissi || comandi();
      mezzo.segna(auto);
      if (fermo) {
        // in griglia col semaforo: l'auto sta ferma, il motore si sente
        auto.u = auto.v = auto.r = 0;
        auto.gas = c.gas;
        const D = auto.def;
        auto.giri +=
          (D.minimo + c.gas * (D.limitatore * 0.75 - D.minimo) - auto.giri) * Math.min(1, PASSO * 8);
      } else {
        if (vicine) mettiScia(pista, auto, vicine);
        passo(auto, c, suolo);
      }
      auto.frena = c.freno > 0.1 && auto.marcia > 0;
      // prima le altre auto, poi le barriere: chi viene spinto fuori si ferma contro il muro
      const colpi = [fermo ? null : corsa?.urti(auto, ora / 1000 - resto)];
      if (nuova) colpi.push(urtaMuri(pista, auto));
      else colpi.push({ forza: urtaBarriere(pista, auto) });
      for (const b of colpi) {
        if (!b) continue;
        if (b.forza > (botta?.forza ?? 0)) botta = b;
        if (nuova && b.striscia > 1.5) ((raschio = b), (raschiaDa = ora));
      }
      // limiti della pista: quattro ruote oltre il cordolo, il giro non vale per il record
      if (giro.iniziato && auto.ruote.every(w => !['asfalto', 'cemento', 'cordolo'].includes(w.fondo))) {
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
    auto.stopSpento = nuova && absAttacca(auto, aiuti.abs, ora / 1000);
    sentiUrto(botta);
  }
  // cordoli, e le fughe tra le lastre del Karussell (con la fisica nuova la scocca salta da sé)
  auto.trema =
    (nuova ? 0 : 1) *
    (auto.ruote.some(w => w.fondo === 'cordolo')
      ? 0.02
      : auto.ruote.some(w => w.fondo === 'cemento')
        ? 0.012
        : 0) *
    (Math.random() - 0.5) *
    Math.min(1, Math.abs(auto.u) / 15);
  corsa?.aggiorna(dt, auto, giro, inGioco && !guarda);
  // da qui si disegna: l'auto sta tra gli ultimi due passi della fisica (ritmo.js), in fondo torna dov'è davvero
  mezzo.sposta(auto, resto / PASSO);
  // coi cordoli sotto le ruote l'auto sale e si inclina di quanto sono alti
  const A = appoggio(pista, auto);
  Object.assign(auto, { y: A.y, corre: A.corre, piega: A.piega });
  // dal cofano la propria auto non si disegna
  disegno.gruppo.visible = !guarda && vista !== 1;
  auto.luci = luci.accese;
  auto.fari = luci.lampo;
  disegno.aggiorna(auto, compressioni(auto));
  // dall'abitacolo della GT: il cruscotto coi valori veri
  if (corre) confronto.segna(giro);
  if (nuova && vista === 2 && !guarda)
    disegno.strumenti(leggiStrumenti(auto, giro, aiuti, ora / 1000, confronto.distacco(giro)), ora);
  if (corre && !fermo) tracce.passo(auto, dt);
  if (corre)
    sporco.passo(auto, disegno.gruppo, dt, {
      quanto: videoAcceso || vista === 3 ? 0 : regola.quota('schizzi'),
      alza: regola.quota('alza'),
      gomme: regola.quota('fumo')
    });
  occhi.muovi(dt);
  const soggetto = (guarda && corsa.autoSeguita()) || auto;
  velocita.muovi(soggetto, dt, effetti, videoAcceso || (!corre && !guarda));
  muoviCamera(dt);
  camera.updateMatrixWorld();
  const conSpecchio =
    !videoAcceso && aiuti.specchio && inGioco && !guarda && !fermo && Math.abs(occhi.angolo) < 1.2;
  turno = !turno;
  luci.aggiorna(
    soggetto,
    (soggetto === auto ? disegno : soggetto.disegno).gruppo,
    vista === 2 && !guarda,
    videoAcceso,
    // dall'abitacolo i riflessi si vedono appena: metà lavoro, mai insieme allo specchietto
    vista === 2 && !guarda ? (conSpecchio && turno ? 0 : 1) : riposa || (conSpecchio && turno) ? 1 : 2
  );
  if (!videoAcceso) {
    const altre = corsa ? corsa.altreAuto().filter(a => a !== soggetto) : [];
    velocita.disegna(scena, camera, soggetto, effetti, altre);
    specchio.disegna(scena, auto, disegno.gruppo, conSpecchio, turno);
  } else if (ora - videoAt > 33) {
    // sullo schermo del cabinato: la corsa piccola, 30 volte al secondo, con velocità, marcia e tempo in alto
    videoAt = ora;
    renderer.render(scena, camera);
    videoG.drawImage(renderer.domElement, 0, 0, video.width, video.height);
    scritteVideo();
    gtSchermo.nuovo++;
  }
  if (videoAcceso) $('specchio').hidden = true;
  mezzo.rimetti(auto);
  gtSchermo.sterzo = auto.volante;
  if (inApp) davanti();
  corsa?.contoStanza();
  // al cabinato: la fotografia della corsa 15 volte al secondo, per chi guarda lo schermo da vicino (anche a tutto
  // schermo; la manda l'app, binotto-gt-link.js)
  if (alCabinato && inGioco && ora - liveAt > 66) {
    liveAt = ora;
    all('live', { s: gtSchermo.fotografia(), c: pistaId });
  }

  const vel = Math.hypot(auto.u, auto.v);
  if (corre) {
    suoni.galleria(pista.punti[auto.indice]?.chiuso || 0);
    suoni.aggiorna(auto);
    cordolo.prepara();
    cordolo.aggiorna(auto);
    if (nuova) {
      botti.prepara();
      tremaPad(ora);
    }
    // strusciando si stacca e riattacca di continuo: il raschio non si interrompe per così poco
    botti.raschia(nuova && ora - raschiaDa < 90 ? raschio : null);
  }
  if (ora - ultimoCruscotto > 50) {
    ultimoCruscotto = ora;
    $('tempo').textContent = scriviTempo(giro.iniziato ? giro.tempo : 0);
    $('velocita').textContent = Math.round(vel * 3.6);
    $('marcia').textContent = auto.marcia < 0 ? 'R' : auto.marcia || 'N';
    $('lancetta').classList.toggle('limite', auto.limita > 0);
    $('in-scia').hidden = !(auto.scia > 0.08);
    $('lancetta').style.width = Math.min(100, (auto.giri / auto.def.limitatore) * 100) + '%';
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
    inGioco,
    auto: autoId,
    livrea: livreaId
  }),
  auto: () => auto,
  corsa,
  cambiaAuto,
  cambiaLivrea,
  modello: () => disegno.pronta,
  disegni: () => ({ ...renderer.info.render }),
  punti: () => renderer.getPixelRatio(),
  gioca: () => $('via').click(),
  vista: cambiaVista
};
nuovaPartenza();
if (automatico) $('via').click();
if (inApp) all('ready');
requestAnimationFrame(ciclo);
