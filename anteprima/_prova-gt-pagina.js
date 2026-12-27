// Pagina di prova della guida e dei suoni di Binotto GT (docs/binotto-gt.md): a sinistra si guida, a destra il pannello
// con veicolo, pista, cursori, aiuti e confronto con la guida di prima. Usa gli stessi file del gioco.
import * as THREE from 'three';
import { appoggio, fondo, localizza, partenza, terreno, urtaBarriere } from '/binotto-gt/pista.js';
import { PISTE, pistaDa } from '/binotto-gt/circuiti.js';
import { nuovoGiro, aggiornaGiro, sporca, scriviTempo } from '/binotto-gt/giro.js';
import { creaScena } from '/binotto-gt/scena.js';
import { TIPI } from '/binotto-gt/cordoli.js';
import { VEICOLI } from '/binotto-gt/veicoli.js';
import * as gioco from '/binotto-gt/guida.js';
import * as pistaF from '/_prova-gt-fisica.js';
import { conGhiaia } from '/_prova-gt-ghiaia.js';
import { creaSporco } from '/_prova-gt-sporco.js';
import { creaPausa } from '/_prova-gt-pausa.js';
import { EFFETTI, PRONTI, creaVelocita } from '/_prova-gt-velocita.js';
import { urtaMuri } from '/_prova-gt-urti.js';
import { TOCCATE, creaRivali } from '/_prova-gt-rivali.js';
import { traiettoria } from '/_prova-gt-pilota.js';
import { creaPad } from '/_prova-gt-pad.js';
import { creaBotti } from '/_prova-gt-botti.js';
import { creaCordolo } from '/_prova-gt-cordolo.js';
import { creaLuci, ORE, LIVELLI } from '/_prova-gt-luci.js';
import { creaSuoni } from '/binotto-gt/motori.js';
import { vestiAuto } from '/binotto-gt/modelli.js';
import { creaTracce, creaSguardo, creaSpecchio, creaPendio } from '/binotto-gt/viste.js';

const $ = id => document.getElementById(id);
// ogni veicolo ha i suoi valori: di base quelli scelti dal proprietario, poi quelli dei cursori
// due fisiche: quella del gioco (guida.js, tutti i veicoli) e quella nuova (_prova-gt-fisica.js, per ora solo la GT)
const valoriDi = k => ({
  gioco: { ...gioco.GUIDA, ...VEICOLI[k].guida },
  pista: { ...pistaF.VALORI }
});
const valori = Object.fromEntries(Object.keys(VEICOLI).map(k => [k, valoriDi(k)]));
const COLORI = {
  gt: '#c8102e',
  muscle: '#1f4fa3',
  utilitaria: '#e0b631',
  berlina: '#e9e9ea',
  furgone: '#5d7f63'
};
const parametri = new URLSearchParams(location.search);
const automatico = parametri.has('pilota');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(1.75, devicePixelRatio));
$('scena').prepend(renderer.domElement);
const camera = new THREE.PerspectiveCamera(62, 1, 0.3, 1800);
const suoni = creaSuoni(),
  botti = creaBotti(suoni),
  cordolo = creaCordolo(suoni),
  luci = creaLuci(renderer);
let chi = 'gt',
  vecchia = false,
  padVisto = false,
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
  pendio = creaPendio(),
  velocita = creaVelocita(renderer),
  sporco = creaSporco($('schizzi'));
let effetti = { ...PRONTI.Tuo },
  effettiSi = true;
const conEffetti = () => (effettiSi ? effetti : PRONTI.Niente);
velocita.monta(scena, pista);
sporco.monta(scena);
fumo = creaTracce(scena, sotto, false);

// quanto è curato il disegno e che ora è; il livello resta salvato su questo computer
const NITIDO = { basso: 1, medio: 1.5, alto: 2 },
  LIVELLO = 'binotto-gt-prova-livello';
for (const [k, O] of Object.entries(ORE)) $('ora').add(new Option(O.nome, k));
for (const [k, nome] of Object.entries(LIVELLI)) $('livello').add(new Option(nome, k));
$('livello').value = 'alto';
try {
  if (LIVELLI[localStorage.getItem(LIVELLO)]) $('livello').value = localStorage.getItem(LIVELLO);
} catch {
  // memoria del browser vietata
}
renderer.setPixelRatio(Math.min(NITIDO[$('livello').value], devicePixelRatio));
luci.metti({ livello: $('livello').value });
luci.monta(scena);
$('ora').onchange = () => (luci.metti({ ora: $('ora').value }), scriviFari(), $('ora').blur());
$('livello').onchange = () => {
  luci.metti({ livello: $('livello').value });
  renderer.setPixelRatio(Math.min(NITIDO[$('livello').value], devicePixelRatio));
  misura();
  // la vernice cambia col livello: le auto si rivestono
  vesti();
  while (vestiti.length) vestiti.pop().togli();
  vestiRivali();
  try {
    localStorage.setItem(LIVELLO, $('livello').value);
  } catch {
    // memoria del browser vietata
  }
  $('livello').blur();
};
const scriviFari = () =>
  ($('fari').textContent = 'Fari: ' + ['spenti', 'anabbaglianti', 'abbaglianti'][luci.accese]);
const cambiaFari = () => (luci.cambiaFari(), scriviFari());
$('fari').onclick = () => (cambiaFari(), $('fari').blur());
scriviFari();

function vesti() {
  sporco.vesti();
  disegno?.togli();
  disegno = vestiAuto(chi, renderer, { scocca: COLORI[chi], striscia: '#14120f' });
  scena.add(disegno.gruppo);
}
function mettiAuto(posto = partenza(pista)) {
  auto = (vecchia ? gioco : pistaF).nuovaAuto(posto.x, posto.z, posto.h, VEICOLI[chi], chi);
  auto.indice = posto.indice;
  auto.guida = valori[chi][vecchia ? 'gioco' : 'pista'];
  Object.assign(auto, { gx: 0, gz: 0 }, sotto(auto.x, auto.z), { i: undefined });
  pendio.riparti(auto);
  camPos.set(auto.x - Math.sin(auto.h) * 7, 2.6, auto.z - Math.cos(auto.h) * 7);
  camH = auto.h;
  mettiRivali();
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
// --- le altre auto: guidano da sole con la fisica nuova, e a comando vengono a toccare chi gioca
const TINTE = ['#3f7fe0', '#f0c030', '#3f9a5a', '#8d5bb5'];
let rivali = null,
  rivaliSu = null, // la pista dove girano
  vestiti = [];
function mettiRivali() {
  if (rivaliSu !== pista)
    ((rivaliSu = pista), (rivali = creaRivali(pista, sotto4, VEICOLI.gt, () => Number($('bravura').value))));
  const quante = vecchia || automatico ? 0 : Number($('quante').value);
  rivali.metti(0);
  rivali.metti(quante, auto);
  vestiRivali();
}
function vestiRivali() {
  while (vestiti.length > rivali.auto.length) vestiti.pop().togli();
  while (vestiti.length < rivali.auto.length) {
    const tinta = TINTE[vestiti.length],
      d = vestiAuto('gt', renderer, { scocca: tinta, striscia: '#14120f' });
    // il modello è uno solo: la tinta copre il bianco della carrozzeria
    d.pronta.then(() =>
      d.gruppo.traverse(o => {
        if (o.material?.name === 'carrozzeria') (o.material = o.material.clone()).color.set(tinta);
      })
    );
    vestiti.push(d);
  }
  for (const d of vestiti) scena.add(d.gruppo);
}
function toccami(come) {
  if (vecchia || !accesa) return;
  rivali.tocca(auto, come, 1.6 * Number($('tocca').value));
  vestiRivali();
}
$('quante').onchange = () => (mettiRivali(), $('quante').blur());
for (const [k, nome] of Object.entries(TOCCATE)) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = nome;
  b.onclick = () => (toccami(k), b.blur());
  $('toccate').append(b);
}
$('tocca').oninput = () => ($('toccan').textContent = Math.round($('tocca').value * 100) + '%');
$('tocca').onchange = () => $('tocca').blur();
$('tocca').oninput();
// ascolto dei suoni uno per uno
// --- scia sul Kemmel: si parte lanciati, e in fondo si legge la velocità di staccata
for (const [id, dice] of [
  ['bravura', 'braven'],
  ['sciaquanta', 'scian']
]) {
  $(id).oninput = () => ($(dice).textContent = Math.round($(id).value * 100) + '%');
  $(id).onchange = () => $(id).blur();
  $(id).oninput();
}
let qualeCordolo = -1; // il cordolo scelto col tasto (pista.cordoli)
let provaKemmel = null;
function kemmel(conScia) {
  if (vecchia) cambiaFisica(false);
  if (pista.id !== 'spa') (($('pista').value = 'spa'), $('pista').onchange());
  if (!accesa) $('via').onclick();
  // sul rettilineo prima dell'Eau Rouge, tutti e due già lanciati a 180 e sulla traiettoria giusta
  const { e, verso } = traiettoria(pista),
    i = Math.round(520 / pista.passo),
    p = pista.punti[i];
  mettiAuto({ x: p.x + p.sx * e[i], z: p.z + p.sz * e[i], h: verso[i], indice: i });
  sporca(giro);
  auto.u = 50;
  auto.marcia = 4;
  for (const w of auto.ruote) w.giro = auto.u / auto.def.raggio;
  if (conScia) rivali.davanti(auto, 35);
  else rivali.metti(0);
  vestiRivali();
  provaKemmel = { conScia, max: 0, scia: 0 };
}
function guardaKemmel() {
  if (!provaKemmel || pista.id !== 'spa') return;
  const s = pista.punti[auto.indice].s;
  if (s > 1500) provaKemmel.max = Math.max(provaKemmel.max, auto.u);
  if (s > 1500 && s < 2300 && (auto.freno > 0.2 || s > 2200)) {
    $('staccata').textContent =
      `Staccata del Kemmel ${provaKemmel.conScia ? 'in scia' : 'da soli'}: ${Math.round(provaKemmel.max * 3.6)} km/h`;
    provaKemmel = null;
  } else if (s < 450 || s > 2300) provaKemmel = null;
}
$('kemmel').onclick = () => (kemmel(true), $('kemmel').blur());
$('kemmelsolo').onclick = () => (kemmel(false), $('kemmelsolo').blur());
let provaRaschio = null;
for (const [nome, tipo, forza, striscia] of [
  ['Tocco', 'auto', 1.5],
  ['Botta', 'auto', 5],
  ['Botto', 'auto', 14],
  ['Schianto', 'muro', 28],
  ['Gomme piano', 'gomme', 4],
  ['Gomme forte', 'gomme', 18],
  ['Raschio lamiera', 'auto', 0, 20],
  ['Raschio gomme', 'gomme', 0, 25]
]) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = nome;
  b.onclick = () => {
    if (forza) botti.colpo({ tipo, forza, lato: 0 });
    else provaRaschio = { tipo, striscia, lato: 0, fino: performance.now() + 1800 };
    b.blur();
  };
  $('ascolta').append(b);
}
// quello che un urto lascia per un attimo a telecamera e pad
let scuote = 0,
  colpoPad = 0;
const DOVE = b =>
  (b.avanti > 0.35 ? 'davanti' : b.avanti < -0.35 ? 'dietro' : 'in mezzo') +
  (Math.abs(b.lato) < 0.5 ? '' : b.lato > 0 ? ' a sinistra' : ' a destra');
function sentiUrto(b) {
  botti.colpo(b);
  if (b.forza < 0.6) return;
  scuote = Math.max(scuote, Math.min(1, b.forza / 14));
  colpoPad = Math.max(colpoPad, Math.min(1, 0.25 + b.forza / 9));
  $('botta').textContent = `Ultimo urto: ${Math.round(b.forza * 3.6)} km/h, ${DOVE(b)}`;
}
function rimetti() {
  const p = pista.punti[localizza(pista, auto.x, auto.z, auto.indice).i];
  mettiAuto({ x: p.x, z: p.z, h: Math.atan2(p.tx, p.tz), indice: pista.punti.indexOf(p) });
  sporca(giro);
}

// --- pannello
function scegli(k) {
  chi = k;
  vecchia = !pistaF.PISTA[k]; // gli altri veicoli hanno per ora solo la guida del gioco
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
  $('nuova').disabled = !pistaF.PISTA[chi];
  $('confronto').textContent = pistaF.PISTA[chi]
    ? 'X sul pad o F sulla tastiera: si passa dall’una all’altra mentre si guida.'
    : 'Per ora la fisica nuova c’è solo sulla GT.';
  mettiCursori();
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
  qualeCordolo = -1;
  $('cordolo').textContent = '';
  // la pista di prima si libera: girandole tutte la memoria della scheda si riempirebbe
  disegno?.gruppo.removeFromParent();
  for (const d of vestiti) d.gruppo.removeFromParent();
  luci.smonta();
  scena.traverse(o => {
    o.geometry?.dispose();
    for (const m of [o.material].flat()) (m?.map?.dispose(), m?.dispose());
  });
  scena = creaScena(pista, renderer);
  fumo = creaTracce(scena, sotto, false);
  velocita.monta(scena, pista);
  sporco.monta(scena);
  luci.monta(scena);
  disegnaProfilo();
  scriviPunti();
  if (disegno) scena.add(disegno.gruppo);
  ricomincia();
  $('pista').blur();
};
// si cambia fisica restando dove si è, con la stessa velocità: così si confronta la stessa curva
function cambiaFisica(v) {
  if (v === vecchia || !pistaF.PISTA[chi]) return;
  vecchia = v;
  const p = auto,
    cam = [camPos.clone(), camH];
  mettiAuto(p);
  camPos.copy(cam[0]);
  camH = cam[1];
  for (const k of ['u', 'v', 'r', 'marcia', 'giri', 'sterzo', 'volante']) auto[k] = p[k];
  auto.ruote.forEach((w, i) => {
    w.giro = auto.u / auto.def.raggio;
    w.vista = p.ruote[i].vista;
  });
  scriviPannello();
}
$('nuova').onclick = e => (cambiaFisica(false), e.currentTarget.blur());
$('vecchia').onclick = e => (cambiaFisica(true), e.currentTarget.blur());
const manopole = () => (vecchia ? gioco.CURSORI : pistaF.MANOPOLE),
  ora = () => valori[chi][vecchia ? 'gioco' : 'pista'];
function mettiCursori() {
  $('cursori').textContent = '';
  for (const [k, nome, da, a, passetto] of manopole()) {
    const l = document.createElement('label');
    l.className = 'cursore';
    l.innerHTML = `<span>${nome} <b></b></span><input type="range" min="${da}" max="${a}" step="${passetto}">`;
    const i = l.querySelector('input'),
      scrivi = () => (l.querySelector('b').textContent = Math.round(ora()[k] * 100) + '%');
    i.value = ora()[k];
    i.oninput = () => ((ora()[k] = Number(i.value)), scrivi());
    i.onchange = () => i.blur();
    scrivi();
    $('cursori').append(l);
  }
}
// --- sensazione di velocità: un cursore per effetto e quattro scelte pronte
function mettiEffetti() {
  $('pronti').textContent = $('effetti').textContent = '';
  for (const nome of Object.keys(PRONTI)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = nome;
    b.classList.toggle(
      'scelto',
      EFFETTI.every(([k]) => conEffetti()[k] === PRONTI[nome][k])
    );
    b.onclick = () => ((effetti = { ...PRONTI[nome] }), (effettiSi = true), mettiEffetti());
    $('pronti').append(b);
  }
  for (const [k, nome, massimo] of EFFETTI) {
    const l = document.createElement('label');
    l.className = 'cursore';
    l.innerHTML = `<span>${nome} <b></b></span><input type="range" id="ef-${k}" min="0" max="${massimo}" step="0.05">`;
    const i = l.querySelector('input'),
      scrivi = () => (l.querySelector('b').textContent = Math.round(i.value * 100) + '%');
    i.value = conEffetti()[k];
    i.oninput = () => {
      if (!effettiSi) ((effetti = { ...PRONTI.Niente }), (effettiSi = true));
      effetti[k] = Number(i.value);
      scrivi();
    };
    i.onchange = () => (i.blur(), mettiEffetti());
    scrivi();
    $('effetti').append(l);
  }
}
const alternaEffetti = () => ((effettiSi = !effettiSi), mettiEffetti());
mettiEffetti();
$('base').onclick = e => (
  Object.assign(ora(), valoriDi(chi)[vecchia ? 'gioco' : 'pista']),
  mettiCursori(),
  e.currentTarget.blur()
);
$('copia').onclick = async e => {
  const b = e.currentTarget,
    testo =
      `Binotto GT, ${VEICOLI[chi].nome}, ${vecchia ? 'com’è nel gioco' : 'fisica nuova'}: ` +
      manopole()
        .map(([k, nome]) => `${nome} ${Math.round(ora()[k] * 100)}%`)
        .join(', ') +
      '. Velocità: ' +
      EFFETTI.map(([k, nome]) => `${nome} ${Math.round(conEffetti()[k] * 100)}%`).join(', ') +
      `. Gomme ${$('volgommen').textContent}, fuori pista ${$('volfuorin').textContent}, sporco sullo schermo ${$('sporcon').textContent}, sassi e polvere ${$('alzan').textContent}, fumo ${$('fumon').textContent}` +
      `. Campo visivo da dietro ${pausa.valori.fuori}°, da dentro ${pausa.valori.dentro}°, sedile alto ${pausa.valori.alto} cm, avanti ${pausa.valori.avanti} cm`;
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
// volumi delle gomme e del fuori pista, e quanto sporco arriva sullo schermo
const scriviMisti = () => {
  for (const k of ['volgomme', 'volfuori', 'volcordoli', 'volurti', 'sporco', 'alza', 'fumo'])
    $(k + 'n').textContent = Math.round($(k).value * 100) + '%';
  suoni.mescola({ gomme: Number($('volgomme').value), fuori: Number($('volfuori').value), cordolo: 0 });
  cordolo.mescola(Number($('volcordoli').value));
  botti.mescola(Number($('volurti').value));
};
for (const k of ['volgomme', 'volfuori', 'volcordoli', 'volurti', 'sporco', 'alza', 'fumo']) {
  $(k).oninput = scriviMisti;
  $(k).onchange = () => $(k).blur();
}
scriviMisti();
$('vibrazione').oninput = () => ($('vib').textContent = Math.round($('vibrazione').value * 100) + '%');
$('vibrazione').onchange = () => $('vibrazione').blur();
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
// i cordoli uno per uno: si parte 90 m prima, alla velocità che la curva permette
function vaiAlCordolo(di) {
  const C = pista.cordoli;
  if (!C.length) return;
  qualeCordolo = (((qualeCordolo + di) % C.length) + C.length) % C.length;
  const q = C[qualeCordolo],
    cm = Math.round(TIPI[q.tipo].at(-1)[1] * 1000) / 10;
  vaiA(q.da - 90);
  const { punti, passo } = pista,
    n = punti.length;
  let piega = 0;
  for (let s = q.da - 60; s < q.a; s += passo)
    piega = Math.max(piega, Math.abs(punti[((Math.round(s / passo) % n) + n) % n].curva));
  auto.u = Math.min(60, Math.max(15, Math.sqrt(11 / Math.max(0.001, piega))));
  auto.marcia = auto.u > 50 ? 5 : auto.u > 38 ? 4 : auto.u > 27 ? 3 : 2;
  for (const w of auto.ruote) w.giro = auto.u / auto.def.raggio;
  $('cordolo').textContent =
    `${qualeCordolo + 1} di ${C.length}: ${q.dove}, a ${q.lato > 0 ? 'sinistra' : 'destra'}, lungo ${Math.round(q.a - q.da)} m, ` +
    `largo ${q.largo.toFixed(1).replace('.', ',')} m, ${cm > 0 ? 'sale' : 'scende'} di ${String(Math.abs(cm)).replace('.', ',')} cm`;
}
for (const [id, di] of [
  ['cordoloprima', -1],
  ['cordolodi', 0],
  ['cordolodopo', 1]
])
  $(id).onclick = () => (accesa || $('via').onclick(), vaiAlCordolo(qualeCordolo < 0 ? 1 : di), $(id).blur());
addEventListener('keydown', e => {
  if (e.key === '[' || e.key === ']') vaiAlCordolo(e.key === ']' ? 1 : qualeCordolo < 0 ? 0 : -1);
});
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
  if (!iniziata || pausa.aperto) return;
  accesa = false;
  tasti.clear();
  vistaMia = vista;
  suoni.pausa(true);
  pausa.apri(true);
}
let iniziata = automatico,
  vistaMia = 0; // regolando la visuale il menu ne mostra un'altra: riprendendo torna la sua
const pausa = creaPausa($('pausa'), {
  mostra: v => (vista = v ?? vistaMia),
  // gli stessi cursori del pannello a destra
  gruppi: [
    [
      'Scia e altre auto',
      [
        ['sciaquanta', 'Forza della scia'],
        ['bravura', 'Bravura delle altre auto']
      ]
    ],
    [
      'Effetti',
      [
        ...EFFETTI.map(([k, nome]) => ['ef-' + k, nome]),
        ['sporco', 'Schizzi sullo schermo'],
        ['alza', 'Sassi, zolle e polvere'],
        ['fumo', 'Fumo delle gomme'],
        ['vibrazione', 'Vibrazione del pad']
      ]
    ],
    [
      'Volume',
      [
        ['volume', 'Tutto'],
        ['volgomme', 'Stridolio delle gomme'],
        ['volfuori', 'Rumore fuori pista'],
        ['volcordoli', 'Rumore dei cordoli'],
        ['volurti', 'Rumore degli urti']
      ]
    ]
  ],
  scelte: [
    ['ora', 'Ora del giorno'],
    ['livello', 'Dettaglio grafico']
  ],
  riprendi,
  rimetti: () => (rimetti(), riprendi()),
  vibra: () => pad.collega()
});
function riprendi() {
  if (!pausa.aperto) return;
  pausa.apri(false);
  vista = vistaMia;
  accesa = true;
  padPrima = controller()?.buttons.map(b => b.pressed) || []; // la A che conferma non deve fare altro
  suoni.pausa(false);
  suoni.avvia();
}
$('via').onclick = () => {
  $('via').hidden = $('vibraqui').hidden = accesa = iniziata = true;
  $('via').blur();
  suoni.pausa(false);
  suoni.avvia();
};
$('via').hidden = automatico;
addEventListener('blur', ferma);
addEventListener('keydown', e => {
  if (pausa.aperto) {
    if (e.code === 'Escape' || e.code === 'KeyP') riprendi();
    return pausa.tasto(e);
  }
  if (!accesa || e.target.matches?.('select')) return;
  if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
  if (e.repeat) return;
  tasti.add(e.code);
  if (e.code === 'KeyC') vista = (vista + 1) % 4;
  if (e.code === 'KeyR') rimetti();
  if (e.code === 'KeyV') alternaEffetti();
  if (e.code === 'KeyL') cambiaFari();
  if (e.code === 'KeyF') cambiaFisica(!vecchia);
  if (/^Digit[1-4]$/.test(e.code)) toccami(Object.keys(TOCCATE)[e.code.at(-1) - 1]);
  if (e.code === 'KeyE') auto.chiesta = 1;
  if (e.code === 'KeyQ') auto.chiesta = -1;
  if (e.code === 'Escape' || e.code === 'KeyP') ferma();
});
addEventListener('keyup', e => tasti.delete(e.code));
for (const b of document.querySelectorAll('#dita button')) {
  b.onpointerdown = e => (b.setPointerCapture(e.pointerId), tasti.add(b.dataset.t));
  b.onpointerup = b.onpointercancel = () => tasti.delete(b.dataset.t);
}
const giu = (...k) => k.some(x => tasti.has(x));
let padPrima = [];
// nel riquadro dell'app Claude il controller è vietato e il browser dà errore: si guida coi tasti
const pad = creaPad((si, detto) => {
  $('vibradetto').textContent = si
    ? `Vibrazione accesa (${detto}). Il tasto dà un colpo di prova.`
    : detto || 'Serve per il DualSense: Chrome da solo non lo fa vibrare.';
  for (const id of ['vibra', 'vibraqui'])
    $(id).textContent = si ? 'Vibrazione accesa: prova' : 'Accendi la vibrazione del DualSense';
});
$('vibra').onclick = $('vibraqui').onclick = e => (pad.collega(), e.currentTarget.blur());
$('vibraqui').hidden = $('via').hidden || !pad.possibile;
$('vibra').disabled = !pad.possibile;
$('vibradetto').textContent = pad.possibile
  ? 'Serve per il DualSense: Chrome da solo non lo fa vibrare. Premi il tasto e scegli il pad.'
  : 'Questo browser non può far vibrare il DualSense: usa Chrome o Edge.';
function controller() {
  const diretto = pad.leggi();
  if (diretto) return diretto;
  try {
    return [...(navigator.getGamepads?.() || [])].find(Boolean);
  } catch {
    return null;
  }
}
function comandi() {
  const livello = Number($('trazione').value);
  const aiuti = { trazione: vecchia ? livello > 0 : livello, abs: $('abs').checked };
  const comune = { aiuti, cambioAMano: $('mano').checked && !automatico };
  if (automatico) return { ...(vecchia ? gioco : pistaF).pilota(pista, auto, localizza), ...comune };
  const p = controller();
  if (!!p !== padVisto) {
    padVisto = !!p;
    $('pad').textContent = p
      ? 'Pad collegato: ' + p.id.split('(')[0].trim()
      : 'Nessun pad: premi un tasto qualsiasi del pad.';
  }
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
    if (appena(10)) cambiaFari();
    if (appena(1)) alternaEffetti();
    if (appena(2)) cambiaFisica(!vecchia);
    if (appena(5)) auto.chiesta = 1;
    if (appena(4)) auto.chiesta = -1;
    ['fianco', 'tampona', 'dietroSx', 'dietroDx'].forEach((k, i) => appena(12 + i) && toccami(k));
    padPrima = premuti;
    const gas = p.buttons[7]?.value || 0,
      freno = p.buttons[6]?.value || 0;
    if (s || gas || freno || premuti[0])
      return { sterzo: -Math.sign(s) * Math.abs(s) ** 1.4, gas, freno, manoFreno: premuti[0], ...comune };
  }
  return { ...c, ...comune, aiuti: { ...aiuti, sterzoDolce: true } };
}

// il pad trema quando le gomme arrivano al limite, sui cordoli e sull'erba
let tremaDopo = 0;
function trema(ora) {
  const forza = Number($('vibrazione').value);
  if (vecchia || !forza || ora < tremaDopo) return;
  tremaDopo = ora + 60;
  const motore = controller()?.vibrationActuator;
  const [strongMagnitude, weakMagnitude] = pistaF
    .vibra(auto)
    .map((x, i) => Math.min(1, Math.max(x, colpoPad * (i ? 0.7 : 1)) * forza));
  colpoPad = colpoPad > 0.1 ? colpoPad * 0.78 : 0;
  if (pad.acceso) return pad.scuoti(strongMagnitude, weakMagnitude);
  if (motore?.playEffect && (strongMagnitude > 0.02 || weakMagnitude > 0.02))
    motore.playEffect('dual-rumble', { duration: 90, strongMagnitude, weakMagnitude }).catch(() => {});
}

const occhi = creaSguardo(renderer.domElement, { dietro: () => giu('KeyB'), controller }),
  specchio = creaSpecchio(renderer, $('specchio'));

// --- telecamera: guarda dove va l'auto, non dove punta il muso, così il traverso si vede
const avanti = new THREE.Vector3();
function muoviCamera(dt) {
  const sguardo = occhi.angolo;
  const vel = Math.hypot(auto.u, auto.v);
  let campo = velocita.campoDentro(conEffetti(), pausa.valori.dentro);
  if (vista === 0) {
    const verso = auto.h + (vel > 4 && auto.u > 0 ? Math.atan2(auto.v, auto.u) * 0.65 : 0);
    camH += Math.atan2(Math.sin(verso - camH), Math.cos(verso - camH)) * (1 - Math.exp(-dt * 6));
    avanti.set(Math.sin(camH + sguardo), 0, Math.cos(camH + sguardo));
    const t = velocita.daDietro(1.5 + VEICOLI[chi].alto * 0.85, conEffetti(), pausa.valori.fuori);
    campo = t.campo;
    camPos.set(auto.x, t.alta, auto.z).addScaledVector(avanti, -t.dietro);
    camGuarda.set(auto.x, t.guarda, auto.z).addScaledVector(avanti, 4 * Math.max(0, Math.cos(sguardo)));
    pendio.daDietro(auto, dt, camPos, camGuarda, terreno(pista, camPos.x, camPos.z, auto.indice).y);
  } else if (vista === 3 && disegno) {
    // dal posto di guida: gli occhi stanno dentro la scocca e si muovono con lei
    disegno.gruppo.updateMatrixWorld(true);
    // il sedile si alza, si abbassa e scorre: gli occhi vanno con lui
    disegno.testa.localToWorld(camPos.set(0, pausa.valori.alto / 100, pausa.valori.avanti / 100));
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
  velocita.trema(camera, auto, conEffetti(), vista === 3);
  // il contraccolpo: forte e corto
  if (scuote > 0.01) {
    const t = performance.now() / 1000;
    camera.rotateZ(scuote * 0.035 * Math.sin(t * 58));
    camera.rotateX(scuote * 0.025 * Math.sin(t * 47 + 1));
    camera.position.y += scuote * 0.05 * Math.sin(t * 66);
    scuote *= Math.exp(-dt * 7);
  } else scuote = 0;
  camera.fov = campo;
  camera.near = vista === 3 ? 0.06 : 0.3; // dentro, volante e montanti sono vicini
  camera.updateProjectionMatrix();
}
function misura() {
  const r = $('scena').getBoundingClientRect();
  renderer.setSize(r.width, r.height, false);
  camera.aspect = r.width / Math.max(1, r.height);
}
new ResizeObserver(misura).observe($('scena'));

// il fondo sotto una ruota, con le vie di fuga in ghiaia
function sotto4(x, z, i) {
  const f = fondo(pista, x, z, i),
    lat = (x - f.p.x) * f.p.sx + (z - f.p.z) * f.p.sz;
  return conGhiaia(pista, f, Math.abs(lat) - f.p.mezza, lat > 0 ? 0 : 1);
}
let prima = performance.now(),
  resto = 0,
  startPrima = false,
  raschio = null,
  raschiaDa = -1e9;
function quadro(ora) {
  requestAnimationFrame(quadro);
  const dt = Math.min(0.05, (ora - prima) / 1000);
  prima = ora;
  // Options (o Start) apre e chiude il menu di pausa in qualsiasi momento
  const p = controller(),
    start = !!p?.buttons[9]?.pressed;
  if (start && !startPrima) (pausa.aperto ? riprendi : ferma)();
  startPrima = start;
  if (pausa.aperto) pausa.pad(p, ora);
  if (accesa) {
    const c = comandi();
    resto += dt;
    const F = vecchia ? gioco : pistaF,
      PASSO = F.PASSO;
    let forte = null;
    const toccato = b => {
      if (!forte || b.forza > forte.forza) forte = b;
      if (b.striscia > 1.5) ((raschio = b), (raschiaDa = ora));
    };
    // la scia vale uguale per tutti
    for (const q of [auto, ...rivali.auto]) q.guida.scia = Number($('sciaquanta').value);
    while (resto >= PASSO) {
      resto -= PASSO;
      F.passo(auto, c, sotto4, PASSO);
      if (vecchia) {
        const botta = urtaBarriere(pista, auto);
        if (botta > 1) suoni.urto(botta);
      } else {
        const b = urtaMuri(pista, auto);
        if (b) toccato(b);
        rivali.passo(auto, c, toccato);
      }
      if (auto.ruote.every(w => !['asfalto', 'cemento', 'cordolo'].includes(w.fondo))) sporca(giro);
      for (const e of aggiornaGiro(giro, localizza(pista, auto.x, auto.z, auto.indice).s, PASSO))
        if (e.tipo === 'giro') $('migliore').textContent = scriviTempo(giro.migliore?.tempo);
    }
    auto.frena = c.freno > 0.05;
    guardaKemmel();
    if (forte) sentiUrto(forte);
    // strusciando si stacca e riattacca di continuo: il raschio non si interrompe per così poco
    botti.prepara();
    botti.raschia(ora - raschiaDa < 90 ? raschio : provaRaschio?.fino > ora ? provaRaschio : null);
    trema(ora);
    suoni.galleria(pista.punti[auto.indice]?.chiuso || 0);
    suoni.aggiorna(auto);
    cordolo.prepara();
    cordolo.aggiorna(auto);
    fumo.passo(auto, dt);
    sporco.passo(auto, disegno?.gruppo, dt, {
      quanto: Number($('sporco').value),
      alza: Number($('alza').value),
      gomme: Number($('fumo').value)
    });
  }
  const vel = Math.hypot(auto.u, auto.v);
  // la guida di prima non conosce le salite: si vedono e basta
  if (vecchia) Object.assign(auto, sotto(auto.x, auto.z), { corre: 0, piega: 0 });
  else {
    const { y, corre, piega } = appoggio(pista, auto);
    Object.assign(auto, { y, corre, piega });
  }
  segnaProfilo();
  auto.luci = luci.accese;
  for (const q of rivali.auto) q.luci = Math.min(1, luci.accese);
  if (disegno) {
    disegno.aggiorna(auto, (vecchia ? gioco : pistaF).compressioni(auto));
    disegno.gruppo.visible = vista === 0 || vista === 3;
    disegno.dentro(vista === 3);
  }
  rivali.auto.forEach((q, i) => vestiti[i].aggiorna(q, pistaF.compressioni(q)));
  $('scia').hidden = !(auto.scia > 0.08);
  $('tempo').textContent = scriviTempo(giro.tempo);
  $('kmh').textContent = Math.round(vel * 3.6);
  $('marcia').textContent = auto.marcia < 0 ? 'R' : auto.marcia;
  const gradi = vel > 4 && auto.u > 0 ? Math.abs(Math.atan2(auto.v, auto.u)) * 57.3 : 0;
  // trail braking: verde quando il freno portato in curva dà presa, rosso quando è troppo
  const curva = Math.abs(auto.volante) > 0.25 && vel > 8,
    errore = auto.esagera > 0.3,
    bene = curva && auto.freno > 0.02 && auto.trail > 0.3 && !errore;
  $('angolo').textContent = auto.burnout
    ? 'burnout'
    : errore
      ? 'troppo freno'
      : bene
        ? 'trail braking'
        : gradi > 9
          ? `di traverso ${Math.round(gradi)}°`
          : 'in linea';
  $('angolo').style.color = errore ? '#ff7a66' : bene ? '#7fd88a' : '';
  const limite = auto.def.limitatore;
  $('barra').firstChild.style.width = Math.min(100, (auto.giri / limite) * 100) + '%';
  occhi.muovi(dt);
  velocita.muovi(auto, dt, conEffetti(), pista, !accesa);
  muoviCamera(dt);
  camera.updateMatrixWorld();
  luci.aggiorna(auto, disegno?.gruppo, vista === 3);
  velocita.disegna(scena, camera, auto, conEffetti(), rivali.auto);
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
  cambiaFisica,
  velocita,
  sporco,
  pausa,
  effetti(k) {
    effetti = { ...PRONTI.Niente, ...(PRONTI[k] || k) };
    effettiSi = true;
    mettiEffetti();
  },
  vaiA,
  suoni,
  botti,
  cordolo,
  luci,
  toccami,
  kemmel,
  vaiAlCordolo,
  get pista() {
    return pista;
  },
  pad,
  get rivali() {
    return rivali;
  },
  get sguardo() {
    return occhi.angolo;
  },
  get auto() {
    return auto;
  }
};
