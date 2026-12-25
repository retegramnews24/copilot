// Pagina di prova della guida e dei suoni nuovi di Binotto GT (docs/binotto-gt.md): a sinistra si guida, a destra il
// pannello con veicolo, pista, cursori, aiuti e confronto con la guida di oggi. Non tocca il gioco vero.
import * as THREE from 'three';
import { fondo, localizza, partenza, urtaBarriere } from '/binotto-gt/pista.js';
import { PISTE, pistaDa } from '/binotto-gt/circuiti.js';
import { nuovoGiro, aggiornaGiro, sporca, scriviTempo } from '/binotto-gt/giro.js';
import { creaScena } from '/binotto-gt/scena.js';
import { creaAuto } from '/binotto-gt/auto3d.js';
import * as oggi from '/binotto-gt/fisica.js';
import { VEICOLI } from './_prova-gt-veicoli.js';
import { nuovaAuto, passo, PASSO, compressioni, GUIDA, CURSORI, pilota } from './_prova-gt-guida.js';
import { creaSuoni } from './_prova-gt-suono.js';
import { creaVeicolo } from './_prova-gt-modelli.js';

const $ = id => document.getElementById(id);
// ogni veicolo ha i suoi valori: di base quelli scelti dal proprietario, poi quelli dei cursori
const valoriDi = k => ({ ...GUIDA, ...VEICOLI[k].guida });
const valori = Object.fromEntries(Object.keys(VEICOLI).map(k => [k, valoriDi(k)]));
const COLORI = {
  gt: '#c8102e',
  muscle: '#1f4fa3',
  utilitaria: '#e0b631',
  berlina: '#e9e9ea',
  furgone: '#5d7f63'
};
const automatico = new URLSearchParams(location.search).has('pilota');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(1.75, devicePixelRatio));
$('scena').prepend(renderer.domElement);
const camera = new THREE.PerspectiveCamera(62, 1, 0.3, 1800);
const suoni = creaSuoni();
// il prato sta 2 cm sotto l'asfalto e da vicino gli passava davanti: si disegna per primo e non copre niente
function nuovaScena() {
  const s = creaScena(pista, renderer);
  const prato = s.children.find(o => o.geometry?.parameters?.width >= 2800);
  if (prato) {
    prato.renderOrder = -10;
    prato.material.depthWrite = false;
  }
  return s;
}

let chi = 'gt',
  vecchia = false,
  pista = pistaDa(PISTE[0].id),
  scena = nuovaScena(),
  auto,
  giro,
  disegno,
  vista = 0,
  accesa = automatico,
  fumo;

// --- segni delle gomme e fumo: pochi pezzi che si riusano
function creaTracce(dove) {
  const N = 900,
    M = 60;
  const segni = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.24, 0.75).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0x0b0b0b,
      transparent: true,
      opacity: 0.33,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -8
    }),
    N
  );
  segni.frustumCulled = false;
  const nuvole = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.5, 1),
    new THREE.MeshLambertMaterial({ color: 0xe6e6e6, transparent: true, opacity: 0.16, depthWrite: false }),
    M
  );
  nuvole.frustumCulled = false;
  const O = new THREE.Object3D(),
    zero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < N; i++) segni.setMatrixAt(i, zero);
  for (let i = 0; i < M; i++) nuvole.setMatrixAt(i, zero);
  dove.add(segni, nuvole);
  const vive = Array.from({ length: M }, () => ({ t: 9 }));
  let s = 0,
    n = 0,
    prossima = 0;
  return {
    passo(a, dt) {
      const vel = Math.hypot(a.u, a.v),
        dir = a.h + (vel > 2 ? Math.atan2(a.v, a.u) : 0),
        sh = Math.sin(a.h),
        ch = Math.cos(a.h);
      prossima -= dt;
      for (const w of a.ruote) {
        const forte = w.scivola * Math.min(1, (vel + (a.slitta || 0) * 8) / 10);
        if (forte < 0.35 || w.fondo === 'erba') continue;
        const x = a.x + sh * w.dx + ch * w.dy,
          z = a.z + ch * w.dx - sh * w.dy;
        O.rotation.set(0, dir, 0);
        O.scale.set(1, 1, Math.max(1, vel * dt * 1.5));
        O.position.set(x, 0.045, z);
        O.updateMatrix();
        segni.setMatrixAt(s++ % N, O.matrix);
        segni.instanceMatrix.needsUpdate = true;
        if (forte > 0.6 && prossima < 0) Object.assign(vive[n++ % M], { x, z, t: 0 });
      }
      if (prossima < 0) prossima = 0.045;
      vive.forEach((v, i) => {
        if (v.t > 1.2) return;
        v.t += dt;
        O.rotation.set(0, i, 0);
        O.scale.setScalar(v.t > 1.2 ? 0 : 0.5 + v.t * 2.6 * (1.25 - v.t));
        O.position.set(v.x, 0.3 + v.t * 0.9, v.z);
        O.updateMatrix();
        nuvole.setMatrixAt(i, O.matrix);
      });
      nuvole.instanceMatrix.needsUpdate = true;
    }
  };
}
fumo = creaTracce(scena);

// il modello arriva da un file: finché non c'è resta quello di prima; se il file manca si usa l'auto fatta nel codice
async function vestiAuto() {
  const k = chi;
  let nuovo;
  try {
    nuovo = await creaVeicolo(k, VEICOLI[k], renderer);
  } catch (e) {
    console.error(e);
    nuovo = creaAuto({ scocca: COLORI[k], striscia: '#14120f', abitacolo: true });
  }
  if (k !== chi) return nuovo.togli(); // intanto si è scelto un altro veicolo
  disegno?.togli();
  disegno = nuovo;
  scena.add(disegno.gruppo);
}
function mettiAuto(posto = partenza(pista)) {
  auto = vecchia
    ? oggi.nuovaAuto(posto.x, posto.z, posto.h)
    : nuovaAuto(posto.x, posto.z, posto.h, VEICOLI[chi]);
  auto.indice = posto.indice;
  auto.guida = valori[chi];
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
  const p = pista.punti[localizza(pista, auto.x, auto.z).i];
  mettiAuto({ x: p.x, z: p.z, h: Math.atan2(p.tx, p.tz), indice: pista.punti.indexOf(p) });
  sporca(giro);
}

// --- pannello
function scegli(k) {
  chi = k;
  if (k !== 'gt') vecchia = false;
  scriviPannello();
  suoni.veicolo(VEICOLI[k].motore);
  vestiAuto();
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
$('pista').onchange = () => {
  pista = pistaDa($('pista').value);
  scena = nuovaScena();
  fumo = creaTracce(scena);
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
  suoni.volume(Number($('volume').value)),
  ($('vol').textContent = Math.round($('volume').value * 100) + '%')
);
$('volume').onchange = () => $('volume').blur();
for (const id of ['trazione', 'abs', 'mano', 'retro']) $(id).onchange = () => $(id).blur();

// --- comandi
const tasti = new Set();
function ferma() {
  if (automatico) return;
  accesa = false;
  tasti.clear();
  $('via').hidden = false;
  suoni.zitto(true);
}
$('via').onclick = () => {
  $('via').hidden = accesa = true;
  $('via').blur();
  suoni.avvia();
  suoni.zitto(false);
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

// --- guardarsi intorno: mouse premuto e trascinato (o dito), B per guardare dietro, levetta destra del controller.
// Positivo = a sinistra; lasciando si torna avanti
let trascina = null,
  mouse = 0,
  sguardo = 0;
renderer.domElement.addEventListener('pointerdown', e => {
  trascina = e.clientX;
  mouse = sguardo;
  renderer.domElement.setPointerCapture(e.pointerId);
});
renderer.domElement.addEventListener('pointermove', e => {
  if (trascina === null) return;
  // un terzo della scena = guardare di lato; due terzi = dietro
  mouse = Math.max(
    -Math.PI,
    Math.min(Math.PI, mouse - ((e.clientX - trascina) / renderer.domElement.clientWidth) * 4.7)
  );
  trascina = e.clientX;
});
for (const nome of ['pointerup', 'pointercancel'])
  renderer.domElement.addEventListener(nome, () => (trascina = null));
renderer.domElement.addEventListener('contextmenu', e => e.preventDefault());
function muoviSguardo(dt) {
  const p = controller(),
    x = p?.axes[2] || 0,
    y = p?.axes[3] || 0;
  let voluto = 0;
  if (trascina !== null) voluto = mouse;
  else if (giu('KeyB')) voluto = Math.PI;
  // la levetta si punta dove si vuole guardare: sinistra, destra, giù = dietro
  else if (Math.hypot(x, y) > 0.35) voluto = Math.atan2(-x, -y);
  // da un lato all'altro passando per dietro si prende la strada corta
  let manca = voluto - sguardo;
  if (Math.abs(manca) > Math.PI && voluto) manca -= Math.sign(manca) * 2 * Math.PI;
  sguardo += manca * (1 - Math.exp(-dt * 11));
  if (Math.abs(sguardo) > Math.PI) sguardo -= Math.sign(sguardo) * 2 * Math.PI;
}

// --- specchietto: quello che c'è dietro, disegnato a parte e rovesciato come in uno specchio vero
const RS = 3.3;
const immagine = new THREE.WebGLRenderTarget(924, 280, { samples: 4, type: THREE.HalfFloatType });
const dietro = new THREE.PerspectiveCamera(24, RS, 0.3, 900);
const vetro = new THREE.Scene(),
  piatta = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
{
  const forma = new THREE.PlaneGeometry(2, 2),
    uv = forma.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
  vetro.add(new THREE.Mesh(forma, new THREE.MeshBasicMaterial({ map: immagine.texture, depthTest: false })));
}
let pari = false;
function disegnaSpecchio() {
  const si = $('retro').checked && Math.abs(sguardo) < 1.2;
  $('specchio').hidden = !si;
  if (!si) return;
  // un fotogramma sì e uno no: in uno specchietto non si nota e costa metà
  if ((pari = !pari)) {
    const sh = Math.sin(auto.h),
      ch = Math.cos(auto.h),
      alto = 1.15 * Math.max(1, VEICOLI[chi].alto * 0.9);
    dietro.position.set(auto.x - sh * 1.2, alto, auto.z - ch * 1.2);
    dietro.lookAt(auto.x - sh * 20, alto - 0.9, auto.z - ch * 20);
    const vista3d = disegno?.gruppo.visible;
    if (disegno) disegno.gruppo.visible = false;
    renderer.setRenderTarget(immagine);
    renderer.render(scena, dietro);
    renderer.setRenderTarget(null);
    if (disegno) disegno.gruppo.visible = vista3d;
  }
  const s = $('scena').getBoundingClientRect(),
    r = $('specchio').getBoundingClientRect(),
    dove = [r.left - s.left + 3, s.bottom - r.bottom + 3, r.width - 6, r.height - 6];
  renderer.autoClear = false;
  renderer.setScissorTest(true);
  renderer.setScissor(...dove);
  renderer.setViewport(...dove);
  renderer.render(vetro, piatta);
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, s.width, s.height);
  renderer.autoClear = true;
}

// --- telecamera: guarda dove va l'auto, non dove punta il muso, così il traverso si vede
const avanti = new THREE.Vector3();
function muoviCamera(dt) {
  const vel = Math.hypot(auto.u, auto.v);
  if (vista === 0) {
    const verso = auto.h + (vel > 4 && auto.u > 0 ? Math.atan2(auto.v, auto.u) * 0.65 : 0);
    camH += Math.atan2(Math.sin(verso - camH), Math.cos(verso - camH)) * (1 - Math.exp(-dt * 6));
    avanti.set(Math.sin(camH + sguardo), 0, Math.cos(camH + sguardo));
    const alta = 1.5 + VEICOLI[chi].alto * 0.85;
    camPos.set(auto.x, alta, auto.z).addScaledVector(avanti, -5.9 - vel * 0.022);
    camGuarda.set(auto.x, 1, auto.z).addScaledVector(avanti, 4 * Math.max(0, Math.cos(sguardo)));
  } else if (vista === 3 && disegno) {
    // dal posto di guida: gli occhi stanno dentro la scocca e si muovono con lei
    disegno.gruppo.updateMatrixWorld(true);
    disegno.testa.getWorldPosition(camPos);
    avanti.set(Math.sin(auto.h + sguardo), 0, Math.cos(auto.h + sguardo));
    camGuarda.copy(camPos).addScaledVector(avanti, 20);
    camGuarda.y -= 1.2 + auto.pitch * 20;
  } else {
    avanti.set(Math.sin(auto.h), 0, Math.cos(auto.h));
    const su = vista === 1 ? 1.15 : 1.3;
    camPos
      .set(auto.x, (su - auto.pitch) * Math.max(1, VEICOLI[chi].alto * 0.95), auto.z)
      .addScaledVector(avanti, vista === 1 ? 1.2 : 2.35);
    // guardandosi intorno dal cofano la testa sta in mezzo all'auto
    avanti.set(Math.sin(auto.h + sguardo), 0, Math.cos(auto.h + sguardo));
    camGuarda.copy(camPos).addScaledVector(avanti, 20);
    camGuarda.y -= 0.6 + auto.pitch * 20;
  }
  camera.position.copy(camPos);
  camera.lookAt(camGuarda);
  if (vista) camera.rotateZ(-auto.roll * 0.6 * Math.cos(sguardo));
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
      if (auto.ruote.every(w => w.fondo === 'erba')) sporca(giro);
      for (const e of aggiornaGiro(giro, localizza(pista, auto.x, auto.z, auto.indice).s, PASSO))
        if (e.tipo === 'giro') $('migliore').textContent = scriviTempo(giro.migliore?.tempo);
    }
    auto.frena = c.freno > 0.05;
    if (vecchia) Object.assign(auto, { gas: c.gas, slitta: 0 });
    suoni.aggiorna(auto);
    fumo.passo(auto, dt);
  }
  const vel = Math.hypot(auto.u, auto.v);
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
  muoviSguardo(dt);
  muoviCamera(dt);
  renderer.render(scena, camera);
  disegnaSpecchio();
}
vestiAuto();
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
  suoni,
  get sguardo() {
    return sguardo;
  },
  get auto() {
    return auto;
  }
};
