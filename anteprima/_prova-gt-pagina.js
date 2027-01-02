// Pagina di prova della guida e dei suoni di Binotto GT (docs/binotto-gt.md): a sinistra si guida, a destra il pannello
// con veicolo, pista, cursori, aiuti e confronto con la guida di prima. Usa gli stessi file del gioco.
import * as THREE from 'three';
import { appoggio, fondo, localizza, partenza, terreno, urtaBarriere } from '/binotto-gt/pista.js';
import { PISTE, pistaDa } from '/binotto-gt/circuiti.js';
import { nuovoGiro, aggiornaGiro, sporca, scriviTempo } from '/binotto-gt/giro.js';
import { creaScena } from '/binotto-gt/scena.js';
import * as oggi from '/binotto-gt/fisica.js';
import { VEICOLI } from '/binotto-gt/veicoli.js';
import { nuovaAuto, passo, PASSO, compressioni, GUIDA, CURSORI, pilota } from '/binotto-gt/guida.js';
import { creaSuoni } from '/binotto-gt/motori.js';
import { vestiAuto } from '/binotto-gt/modelli.js';
import { creaTracce, creaSguardo, creaSpecchio, creaPendio } from '/binotto-gt/viste.js';

const $ = id => document.getElementById(id);
// ogni veicolo ha i suoi valori: di base quelli scelti dal proprietario, poi quelli dei cursori
const valoriDi = k => ({ ...GUIDA, ...VEICOLI[k].guida });
const valori = Object.fromEntries(Object.keys(VEICOLI).map(k => [k, valoriDi(k)]));
const COLORI = {
  gt: '#c8102e',
  muscle: '#1f4fa3',
  utilitaria: '#e0b631',
  berlina: '#e9e9ea',
  furgone: '#5d7f63',
  f499: '#b01010',
  valkyrie: '#0c3a36',
  toyota: '#b3121c',
  genesis: '#d8431c'
};
const parametri = new URLSearchParams(location.search);
const automatico = parametri.has('pilota');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(1.75, devicePixelRatio));
$('scena').prepend(renderer.domElement);
const camera = new THREE.PerspectiveCamera(62, 1, 0.3, 1800);
const suoni = creaSuoni();
let chi = 'gt',
  vecchia = false,
  // si parte dalla pista con le salite vere, la novità da provare
  pista = pistaDa(PISTE.some(p => p.id === parametri.get('pista')) ? parametri.get('pista') : 'spa'),
  scena = creaScena(pista, renderer),
  auto,
  giro,
  disegno,
  vista = 0,
  accesa = automatico,
  fumo;

const sotto = (x, z) => terreno(pista, x, z, auto?.indice),
  pendio = creaPendio();
fumo = creaTracce(scena, sotto);

function vesti() {
  disegno?.togli();
  disegno = vestiAuto(chi, renderer, { scocca: COLORI[chi], striscia: '#14120f' });
  scena.add(disegno.gruppo);
}
function mettiAuto(posto = partenza(pista)) {
  auto = vecchia
    ? oggi.nuovaAuto(posto.x, posto.z, posto.h)
    : nuovaAuto(posto.x, posto.z, posto.h, VEICOLI[chi]);
  auto.indice = posto.indice;
  auto.guida = valori[chi];
  Object.assign(auto, { gx: 0, gz: 0 }, sotto(auto.x, auto.z), { i: undefined });
  pendio.riparti(auto);
  camPos.set(auto.x - Math.sin(auto.h) * 7, 2.6, auto.z - Math.cos(auto.h) * 7);
  camH = auto.h;
}
const camPos = new THREE.Vector3(),
  camGuarda = new THREE.Vector3();
let camH = 0;
function ricomincia() {
  mettiAuto();
  giro = nuovoGiro(pista, null);
  aggiornaGiro(giro, localizza(pista, auto.x, auto.z, auto.indice).s, 0);
  $('migliore').textContent = '–';
}
function rimetti() {
  const p = pista.punti[localizza(pista, auto.x, auto.z, auto.indice).i];
  mettiAuto({ x: p.x, z: p.z, h: Math.atan2(p.tx, p.tz), indice: pista.punti.indexOf(p) });
  sporca(giro);
}

// --- pannello
function scegli(k) {
  chi = k;
  if (k !== 'gt') vecchia = false;
  scriviPannello();
  suoni.veicolo(VEICOLI[k].motore);
  vesti();
  ricomincia();
}
function scriviPannello() {
  const D = VEICOLI[chi];
  $('detto').textContent =
    `${D.nome}: ${D.detto}. ${D.massa} kg, trazione ${D.davanti === 1 ? 'davanti' : D.davanti ? 'su tutte e quattro' : 'dietro'}.`;
  for (const b of $('veicoli').children) b.classList.toggle('scelto', b.dataset.k === chi);
  $('nuova').classList.toggle('scelto', !vecchia);
  $('vecchia').classList.toggle('scelto', vecchia);
  $('valori').textContent = '';
  scritte.forEach(f => f());
}
for (const [k, D] of Object.entries(VEICOLI)) {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.k = k;
  b.textContent = D.nome;
  b.onclick = () => (scegli(k), b.blur());
  $('veicoli').append(b);
}
for (const p of PISTE) $('pista').add(new Option(p.nome, p.id));
$('pista').value = pista.id;
$('pista').onchange = () => {
  pista = pistaDa($('pista').value);
  // la pista di prima si libera: girandole tutte la memoria della scheda si riempirebbe
  disegno?.gruppo.removeFromParent();
  scena.traverse(o => {
    o.geometry?.dispose();
    for (const m of [o.material].flat()) (m?.map?.dispose(), m?.dispose());
  });
  scena = creaScena(pista, renderer);
  fumo = creaTracce(scena, sotto);
  disegnaProfilo();
  scriviPunti();
  if (disegno) scena.add(disegno.gruppo);
  ricomincia();
  $('pista').blur();
};
$('nuova').onclick = e => ((vecchia = false), scriviPannello(), ricomincia(), e.currentTarget.blur());
// la guida di oggi esiste solo per la GT
$('vecchia').onclick = e => (
  (vecchia = true),
  chi === 'gt' ? (scriviPannello(), ricomincia()) : ((chi = 'gt'), scegli('gt')),
  e.currentTarget.blur()
);
const scritte = [];
for (const [k, nome, da, a, passetto] of CURSORI) {
  const l = document.createElement('label');
  l.className = 'cursore';
  l.innerHTML = `<span>${nome} <b></b></span><input type="range" min="${da}" max="${a}" step="${passetto}">`;
  const i = l.querySelector('input'),
    scrivi = () => (
      (i.value = valori[chi][k]),
      (l.querySelector('b').textContent = Math.round(valori[chi][k] * 100) + '%')
    );
  i.oninput = () => ((valori[chi][k] = Number(i.value)), scrivi());
  i.onchange = () => i.blur();
  scritte.push(scrivi);
  scrivi();
  $('cursori').append(l);
}
$('base').onclick = e => (
  Object.assign(valori[chi], valoriDi(chi)),
  scritte.forEach(f => f()),
  e.currentTarget.blur()
);
$('copia').onclick = async e => {
  const b = e.currentTarget,
    testo =
      `Binotto GT, ${VEICOLI[chi].nome}: ` +
      CURSORI.map(([k, nome]) => `${nome} ${Math.round(valori[chi][k] * 100)}%`).join(', ');
  try {
    await navigator.clipboard.writeText(testo);
    b.textContent = 'Copiati';
  } catch {
    // appunti vietati (riquadro dell'app Claude): i valori si leggono e si copiano a mano
    $('valori').textContent = testo;
  }
  setTimeout(() => (b.textContent = 'Copia i valori'), 1500);
  b.blur();
};
$('volume').oninput = () => (
  suoni.regolaVolume($('volume').value),
  ($('vol').textContent = Math.round($('volume').value * 100) + '%')
);
$('volume').onchange = () => $('volume').blur();
for (const id of ['trazione', 'abs', 'mano', 'retro']) $(id).onchange = () => $(id).blur();

// --- profilo della pista: quota lungo il giro, dove sta l'auto e quanto sale lì
function disegnaProfilo() {
  $('salite').hidden = !pista.salite;
  if (!pista.salite) return;
  const P = pista.punti,
    W = 270,
    H = 90,
    y = P.map(p => p.y),
    basso = Math.min(...y),
    alto = Math.max(...y);
  const linea = P.filter((_, i) => i % 6 === 0)
    .map(
      p =>
        `${((p.s / pista.lunghezza) * W).toFixed(1)},${(H - 6 - ((p.y - basso) / (alto - basso)) * (H - 14)).toFixed(1)}`
    )
    .join(' ');
  $('profilo').setAttribute('viewBox', `0 0 ${W} ${H}`);
  $('profilo').innerHTML =
    `<polygon points="0,${H} ${linea} ${W},${H}" fill="#c9a24a44"/><polyline points="${linea}" fill="none" stroke="#e8c46b" stroke-width="1.5"/><line id="qui" y1="0" y2="${H}" stroke="#fff" stroke-width="1.5"/>`;
  $('dislivello').textContent =
    `Dislivello ${Math.round(alto - basso)} m, dal più basso (${Math.round(basso + pista.altitudine)} m sul mare) al più alto (${Math.round(alto + pista.altitudine)} m). Clicca sul profilo per andare in quel punto.`;
}
function segnaProfilo() {
  if (!pista.salite) return;
  const x = ((localizza(pista, auto.x, auto.z, auto.indice).s / pista.lunghezza) * 270).toFixed(1);
  $('qui').setAttribute('x1', x);
  $('qui').setAttribute('x2', x);
  const sale = (Math.sin(auto.h) * auto.gx + Math.cos(auto.h) * auto.gz) * 100;
  $('pendenza').textContent =
    `${Math.round(auto.y + pista.altitudine)} m · ${sale > 0.5 ? 'salita' : sale < -0.5 ? 'discesa' : 'piano'} ${Math.abs(sale).toFixed(1).replace('.', ',')}%`;
}
$('profilo').onclick = e => {
  const r = $('profilo').getBoundingClientRect();
  vaiA(((e.clientX - r.left) / r.width) * pista.lunghezza);
};
function vaiA(s) {
  const n = pista.punti.length,
    i = ((Math.round(s / pista.passo) % n) + n) % n,
    p = pista.punti[i];
  mettiAuto({ x: p.x, z: p.z, h: Math.atan2(p.tx, p.tz), indice: i });
  sporca(giro);
}
// i punti da guardare di ogni pista: un tasto porta lì, 60 m prima
const PUNTI = {
  spa: [
    ['Uscita box GT', 644],
    ['Frenata Source', 36],
    ['Ghiaia Source', 244],
    ['Ponte', 704],
    ['Tribuna Raidillon', 986],
    ['Raidillon', 1036]
  ],
  monza: [
    ['Uscita box', 328],
    ['Frenata 1', 388],
    ['Sopraelevata', 3222],
    ['Podio e box', 5505],
    ['Discesa', 3110]
  ],
  imola: [
    ['Uscita box', 400],
    ['Ghiaia Tosa', 1244],
    ['Ponte', 3928],
    ['Torre e tribune', 4740],
    ['Discesa', 2542],
    ['Salita', 2892]
  ],
  suzuka: [
    ['Uscita box', 134],
    ['Ghiaia curva 1', 334],
    ['Ruota e tribuna', 5507],
    ['Sotto il ponte', 2248],
    ['Sopra il ponte', 4615],
    ['Discesa 13%', 5477]
  ],
  canada: [
    ['Entrata box', 3806],
    ['Frenata tornante', 1776],
    ['Ponte e Biosfera', 1930],
    ['Bacino', 3254],
    ['Dosso', 450],
    ['Tornante', 2706]
  ],
  melbourne: [
    ['Uscita box', 158],
    ['Ghiaia curva 3', 1034],
    ['Lago', 2962],
    ['Grattacieli', 3564],
    ['Dosso', 1052]
  ],
  barcellona: [
    ['Uscita box', 502],
    ['Ghiaia curva 4', 1490],
    ['Torre', 332],
    ['Stadio', 3638],
    ['Salita', 2518],
    ['Discesa', 4534]
  ],
  silverstone: [
    ['Entrata box', 5474],
    ['Frenata', 5154],
    ['La Wing', 5876],
    ['Ponte', 4370],
    ['Discesa', 5118]
  ],
  hockenheim: [
    ['Uscita box', 332],
    ['Frenata tornante', 1862],
    ['Stadio', 4252],
    ['Ponte', 552],
    ['Tornante', 2110]
  ],
  nurburgring: [
    ['Uscita box', 130],
    ['Frenata 1', 150],
    ['Ponte coperto', 4889],
    ['Discesa', 1574],
    ['Salita', 2586]
  ],
  lusail: [
    ['Partenza e box', 60],
    ['Curva 1 e palazzo', 400],
    ['Arancio curva 4', 1300],
    ['Ghiaia curva 6', 1860],
    ['Blu curva 7', 2300],
    ['Ghiaia curva 10', 2800],
    ['Blu curva 12', 3380],
    ['Ghiaia curva 14', 3860],
    ['Ultima curva', 4620],
    ['Entrata box', 4920]
  ],
  austin: [
    ['Partenza e box', 5480],
    ['Curva 1, Big Red', 200],
    ['Le esse', 820],
    ['Stelle curva 6', 980],
    ['Curva 11', 2180],
    ['Dritto', 2700],
    ['Bandiera curva 12', 3400],
    ['Stadio, curva 15', 3900],
    ['Stelle e torre', 4180],
    ['Curva 19', 4660],
    ['Ultima curva e box', 4930]
  ],
  fuji: [
    ['Partenza e tribuna', 4400],
    ['Fine rettilineo', 200],
    ['Curva 1', 400],
    ['Curva 3', 950],
    ['100R', 1250],
    ['Tornante', 1640],
    ['300R', 2100],
    ['Dunlop', 2460],
    ['Curva 13', 3080],
    ['Ultima curva', 3300],
    ['Entrata box', 3780],
    ['Frecce rosse', 4050]
  ],
  brandshatch: [
    ['Partenza e box', 3780],
    ['Palazzo e torre', 3880],
    ['Paddock Hill, curva 1', 100],
    ['Discesa di Paddock Hill', 250],
    ['Druids, curva 2', 500],
    ['Graham Hill, curva 3', 760],
    ['Cooper Straight', 950],
    ['Surtees, curva 4', 1130],
    ['Rettilineo nel bosco', 1600],
    ['Hawthorn, curva 5', 1920],
    ['Westfield, curva 6', 2300],
    ['Sheene, curva 7', 2690],
    ['Stirlings, curva 8', 2920],
    ['Clark Curve, curva 9', 3380],
    ['Entrata box', 3500]
  ],
  magnycours: [
    ['Partenza e box', 4400],
    ['Passerella', 120],
    ['Grande Courbe, curve 1 e 2', 300],
    ['Estoril, curva 3', 520],
    ['Golf, curva 4', 1200],
    ['Adelaide, curva 5', 1690],
    ['Rettilineo', 1960],
    ['Nürburgring, curve 6 e 7', 2270],
    ['180°, curva 8', 2570],
    ['Curve 9 e 10', 2790],
    ['Imola, curve 11 e 12', 3220],
    ["Château d'Eau, curva 13", 3510],
    ['Curva 14', 3830],
    ['Lycée, curva 15', 4120],
    ['Ultima chicane, curve 16 e 17', 4260],
    ['Entrata box', 4290]
  ],
  misano: [
    ['Partenza e box', 4130],
    ['Passerella', 60],
    ['Curve 1 e 2', 170],
    ['Curva 3', 440],
    ['Curva 4', 720],
    ['Curve 5 e 6', 900],
    ['Curva 7', 1250],
    ['Quercia, curva 8', 1590],
    ['Curva 9', 1980],
    ['Tramonto, curva 10', 2130],
    ['Rettilineo', 2450],
    ['Curvone, curva 11', 2740],
    ['Curva 12', 3040],
    ['Curva 13', 3190],
    ['Carro, curva 14', 3360],
    ['Curva 15', 3560],
    ['Misano, curva 16', 3820],
    ['Entrata box', 3780]
  ],
  paulricard: [
    ['Partenza e box', 5680],
    ['Passerelle', 236],
    ['Curve 1 e 2', 576],
    ['Strisce rosse', 916],
    ['Curve 4 e 5', 1356],
    ['Curva 7', 1856],
    ['Mistral', 2076],
    ['Chicane saltata', 2736],
    ['Signes, curva 10', 3656],
    ['Curva 11', 4136],
    ['Curva 12 e ghiaia', 4616],
    ['Curva 13', 4856],
    ['Curva 14', 5176],
    ['Curva 15', 5356]
  ],
  bahrain: [
    ['Partenza e box', 5300],
    ['Fine rettilineo', 300],
    ['Curva 1 e torre', 560],
    ['Curva 4', 1330],
    ['Murale turchese', 1900],
    ['Curva 8', 2130],
    ['Curva 10', 2560],
    ['Murali blu', 2950],
    ['Curva 11', 3290],
    ['Curva 13', 3980],
    ['Murali rossi', 4400],
    ['Ultime curve', 4720],
    ['Entrata box', 5080]
  ],
  lemans: [
    ['Box e tribune', 60],
    ['Curva e ponte Dunlop', 480],
    ['Tertre Rouge', 1550],
    ['Prima chicane', 3650],
    ['Seconda chicane', 5600],
    ['Mulsanne', 7250],
    ['Indianapolis e Arnage', 9400],
    ['Curve Porsche', 11150],
    ['Curve Ford', 12950]
  ],
  'nurburgring-intero': [
    ['Box e tribune', 60],
    ['Taglio verso la Nord', 380],
    ['Punto più basso', 12138],
    ['Karussell', 16202],
    ['Salita 15%', 16924],
    ['Discesa 14%', 19836],
    ['Rettilineo lungo', 22018]
  ],
  nordschleife: [
    ['T13', 60],
    ['Punto più basso', 7980],
    ['Karussell', 12044],
    ['Salita 15%', 12766],
    ['Discesa 14%', 15678],
    ['Rettilineo lungo', 17860]
  ],
  interlagos: [
    ['Entrata box', 3801],
    ['Uscita box', 440],
    ['Ponte', 254],
    ['Discesa 15%', 346],
    ['Salita', 3381]
  ],
  redbullring: [
    ['Uscita box', 218],
    ['Ghiaia', 2459],
    ['Toro', 2220],
    ['Tribune', 4231],
    ['Salita 13%', 1234],
    ['Discesa 14%', 4181]
  ],
  monaco: [
    ['Frenata Dévote', 3279],
    ['Tunnel', 1490],
    ['Chicane del porto', 1992],
    ['Sainte-Dévote', 122],
    ['Casinò', 750],
    ['Tornante', 1238],
    ['Sotto il muro', 2239],
    ['Salita', 472]
  ]
};
const girate = new Set();
function scriviPunti() {
  girate.add(pista.id);
  $('viste').textContent = `Piste aperte: ${girate.size} di ${PISTE.length}`;
  $('punti').replaceChildren(
    ...(PUNTI[pista.id] || []).map(([nome, s]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = nome;
      b.onclick = () => (vaiA(s - 60), b.blur());
      return b;
    })
  );
}
$('dopo').onclick = e => {
  $('pista').selectedIndex = ($('pista').selectedIndex + 1) % PISTE.length;
  $('pista').onchange();
  e.currentTarget.blur();
};
disegnaProfilo();
scriviPunti();

// --- comandi
const tasti = new Set();
function ferma() {
  if (automatico) return;
  accesa = false;
  tasti.clear();
  $('via').hidden = false;
  suoni.pausa(true);
}
$('via').onclick = () => {
  $('via').hidden = accesa = true;
  $('via').blur();
  suoni.pausa(false);
  suoni.avvia();
};
$('via').hidden = automatico;
addEventListener('blur', ferma);
addEventListener('keydown', e => {
  if (!accesa || e.target.matches?.('select')) return;
  if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
  if (e.repeat) return;
  tasti.add(e.code);
  if (e.code === 'KeyC') vista = (vista + 1) % 4;
  if (e.code === 'KeyR') rimetti();
  if (e.code === 'KeyE') auto.chiesta = 1;
  if (e.code === 'KeyQ') auto.chiesta = -1;
  if (e.code === 'Escape') ferma();
});
addEventListener('keyup', e => tasti.delete(e.code));
for (const b of document.querySelectorAll('#dita button')) {
  b.onpointerdown = e => (b.setPointerCapture(e.pointerId), tasti.add(b.dataset.t));
  b.onpointerup = b.onpointercancel = () => tasti.delete(b.dataset.t);
}
const giu = (...k) => k.some(x => tasti.has(x));
let padPrima = [];
// nel riquadro dell'app Claude il controller è vietato e il browser dà errore: si guida coi tasti
function controller() {
  try {
    return [...(navigator.getGamepads?.() || [])].find(Boolean);
  } catch {
    return null;
  }
}
function comandi() {
  const aiuti = { trazione: $('trazione').checked, abs: $('abs').checked };
  const comune = { aiuti, cambioAMano: $('mano').checked };
  if (automatico) return { ...pilota(pista, auto, localizza), ...comune };
  const p = controller();
  const c = {
    sterzo: (giu('ArrowLeft', 'KeyA') ? 1 : 0) - (giu('ArrowRight', 'KeyD') ? 1 : 0),
    gas: giu('ArrowUp', 'KeyW') ? 1 : 0,
    freno: giu('ArrowDown', 'KeyS') ? 1 : 0,
    manoFreno: giu('Space')
  };
  if (p) {
    const x = p.axes[0] || 0,
      morta = 0.1,
      s = Math.abs(x) < morta ? 0 : (x - Math.sign(x) * morta) / (1 - morta);
    const premuti = p.buttons.map(b => b.pressed),
      appena = i => premuti[i] && !padPrima[i];
    if (appena(3)) vista = (vista + 1) % 4;
    if (appena(8)) rimetti();
    if (appena(5)) auto.chiesta = 1;
    if (appena(4)) auto.chiesta = -1;
    padPrima = premuti;
    const gas = p.buttons[7]?.value || 0,
      freno = p.buttons[6]?.value || 0;
    if (s || gas || freno || premuti[0])
      return { sterzo: -Math.sign(s) * Math.abs(s) ** 1.4, gas, freno, manoFreno: premuti[0], ...comune };
  }
  return { ...c, ...comune, aiuti: { ...aiuti, sterzoDolce: true } };
}

const occhi = creaSguardo(renderer.domElement, { dietro: () => giu('KeyB'), controller }),
  specchio = creaSpecchio(renderer, $('specchio'));

// --- telecamera: guarda dove va l'auto, non dove punta il muso, così il traverso si vede
const avanti = new THREE.Vector3();
function muoviCamera(dt) {
  const sguardo = occhi.angolo;
  const vel = Math.hypot(auto.u, auto.v);
  if (vista === 0) {
    const verso = auto.h + (vel > 4 && auto.u > 0 ? Math.atan2(auto.v, auto.u) * 0.65 : 0);
    camH += Math.atan2(Math.sin(verso - camH), Math.cos(verso - camH)) * (1 - Math.exp(-dt * 6));
    avanti.set(Math.sin(camH + sguardo), 0, Math.cos(camH + sguardo));
    const alta = 1.5 + VEICOLI[chi].alto * 0.85;
    camPos.set(auto.x, alta, auto.z).addScaledVector(avanti, -5.9 - vel * 0.022);
    camGuarda.set(auto.x, 1, auto.z).addScaledVector(avanti, 4 * Math.max(0, Math.cos(sguardo)));
    pendio.daDietro(auto, dt, camPos, camGuarda, terreno(pista, camPos.x, camPos.z, auto.indice).y);
  } else if (vista === 3 && disegno) {
    // dal posto di guida: gli occhi stanno dentro la scocca e si muovono con lei
    disegno.gruppo.updateMatrixWorld(true);
    disegno.testa.getWorldPosition(camPos);
    avanti.set(Math.sin(auto.h + sguardo), 0, Math.cos(auto.h + sguardo));
    camGuarda.copy(camPos).addScaledVector(pendio.lungo(auto, avanti), 20);
    camGuarda.y -= 1.2 + auto.pitch * 20;
  } else {
    avanti.set(Math.sin(auto.h), 0, Math.cos(auto.h));
    const su = vista === 1 ? 1.15 : 1.3;
    camPos
      .set(auto.x, auto.y + (su - auto.pitch) * Math.max(1, VEICOLI[chi].alto * 0.95), auto.z)
      .addScaledVector(pendio.lungo(auto, avanti), vista === 1 ? 1.2 : 2.35);
    // guardandosi intorno dal cofano la testa sta in mezzo all'auto
    avanti.set(Math.sin(auto.h + sguardo), 0, Math.cos(auto.h + sguardo));
    camGuarda.copy(camPos).addScaledVector(pendio.lungo(auto, avanti), 20);
    camGuarda.y -= 0.6 + auto.pitch * 20;
  }
  camera.position.copy(camPos);
  camera.lookAt(camGuarda);
  if (vista) camera.rotateZ(-auto.roll * 0.6 * Math.cos(sguardo) - pendio.fianco(auto, sguardo));
  camera.fov += (60 + Math.min(16, vel * 0.22) - camera.fov) * Math.min(1, dt * 4);
  camera.near = vista === 3 ? 0.06 : 0.3; // dentro, volante e montanti sono vicini
  camera.updateProjectionMatrix();
}
function misura() {
  const r = $('scena').getBoundingClientRect();
  renderer.setSize(r.width, r.height, false);
  camera.aspect = r.width / Math.max(1, r.height);
}
new ResizeObserver(misura).observe($('scena'));

let prima = performance.now(),
  resto = 0;
function quadro(ora) {
  requestAnimationFrame(quadro);
  const dt = Math.min(0.05, (ora - prima) / 1000);
  prima = ora;
  if (accesa) {
    const c = comandi();
    resto += dt;
    const F = vecchia ? oggi : { passo, PASSO };
    while (resto >= PASSO) {
      resto -= PASSO;
      F.passo(auto, c, (x, z, i) => fondo(pista, x, z, i), PASSO);
      const botta = urtaBarriere(pista, auto);
      if (botta > 1) suoni.urto(botta);
      if (auto.ruote.every(w => !['asfalto', 'cemento', 'cordolo'].includes(w.fondo))) sporca(giro);
      for (const e of aggiornaGiro(giro, localizza(pista, auto.x, auto.z, auto.indice).s, PASSO))
        if (e.tipo === 'giro') $('migliore').textContent = scriviTempo(giro.migliore?.tempo);
    }
    auto.frena = c.freno > 0.05;
    if (vecchia) Object.assign(auto, { gas: c.gas, slitta: 0 });
    suoni.galleria(pista.punti[auto.indice]?.chiuso || 0);
    suoni.aggiorna(auto);
    fumo.passo(auto, dt);
  }
  const vel = Math.hypot(auto.u, auto.v);
  // la guida di prima non conosce le salite: si vedono e basta
  if (vecchia) Object.assign(auto, sotto(auto.x, auto.z));
  else {
    const { y, corre, piega } = appoggio(pista, auto);
    Object.assign(auto, { y, corre, piega });
  }
  segnaProfilo();
  if (disegno) {
    disegno.aggiorna(auto, vecchia ? oggi.compressioni(auto) : compressioni(auto));
    disegno.gruppo.visible = vista === 0 || vista === 3;
    disegno.dentro(vista === 3);
  }
  $('tempo').textContent = scriviTempo(giro.tempo);
  $('kmh').textContent = Math.round(vel * 3.6);
  $('marcia').textContent = auto.marcia < 0 ? 'R' : auto.marcia;
  const gradi = vel > 4 && auto.u > 0 ? Math.abs(Math.atan2(auto.v, auto.u)) * 57.3 : 0;
  $('angolo').textContent = gradi > 9 ? `di traverso ${Math.round(gradi)}°` : 'in linea';
  const limite = vecchia ? oggi.GT.limitatore : auto.def.limitatore;
  $('barra').firstChild.style.width = Math.min(100, (auto.giri / limite) * 100) + '%';
  occhi.muovi(dt);
  muoviCamera(dt);
  renderer.render(scena, camera);
  specchio.disegna(scena, auto, disegno?.gruppo, $('retro').checked && Math.abs(occhi.angolo) < 1.2);
}
vesti();
ricomincia();
scriviPannello();
misura();
requestAnimationFrame(quadro);
window.provaGT = {
  pronto: true,
  renderer,
  camera,
  VEICOLI,
  set vista(n) {
    vista = n;
  },
  get disegno() {
    return disegno;
  },
  get scena() {
    return scena;
  },
  scegli,
  vaiA,
  suoni,
  get sguardo() {
    return occhi.angolo;
  },
  get auto() {
    return auto;
  }
};
