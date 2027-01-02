// Binotto GT (docs/binotto-gt.md): da soli col cronometro, o corsa in più giocatori dentro l'app (?multiplayer=1).
// Qui: ciclo del gioco a passo fisso, comandi (tastiera, joypad, tasti a schermo), quattro viste, cruscotto e menu.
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
} from './circuiti.js?v=b5eaaeb0d8';
import { PASSO } from './guida.js?v=7f982df477';
import { creaAuto, eNuova, fisicaDi } from './fisiche.js?v=f07b6e6adf';
import { vibra } from './fisica-pista.js?v=5559e12850';
import { urtaMuri } from './urti-pista.js?v=c0a643faf0';
import { mettiScia, preparaScia } from './scia.js?v=5a1e841735';
import { VEICOLI, VEICOLO_BASE, veicoloEsiste } from './veicoli.js?v=1829b6accf';
import { nuovoGiro, aggiornaGiro, sporca, scriviTempo, scriviDelta } from './giro.js?v=0722dc43dd';
import { buttaAsfalto } from './asfalto.js?v=c3fe5b7c9d';
import { creaScena } from './scena.js?v=3b0b640b7f';
import { vestiAuto } from './modelli.js?v=067617c92e';
import { cronometroInAlto } from './cruscotto.js?v=6b0dcce0c7';
import {
  LIVREE_DI,
  autoDiLivrea,
  fotoLivrea,
  gruppoDi,
  livreaBase,
  livreaEsiste,
  livreeDi,
  numeriDi,
  schedeDi,
  sottoLivrea
} from './livree.js?v=d94fdb56ef';
import { creaConfronto, leggiStrumenti } from './strumenti.js?v=f9d6e625d2';
import { creaSuoni } from './motori.js?v=c999dbd5df';
import { creaTracce, creaSguardo, creaSpecchio, creaPendio } from './viste.js?v=90667ea6fc';
import { LIVELLI, NITIDO, ORE, absAttacca, creaLuci } from './luci.js?v=106e024969';
import { creaMezzo, creaRiposo, creaRitmo } from './ritmo.js?v=6490502050';
import { creaNitidezza } from '../nitidezza.js?v=4f88246fb0';
import { creaVelocita } from './velocita.js?v=ddc6214ed7';
import { creaSporco } from './sporco.js?v=e4056a469d';
import { creaBotti } from './botti.js?v=fe9e0b7505';
import { creaCordolo } from './cordolo-suono.js?v=44348c7c42';
import { creaPad } from './pad.js?v=4e350b600b';
import { creaImpostazioni } from './impostazioni.js?v=dfeafe6e54';
import { creaMenuAuto, mettiFoto } from './menu-auto.js?v=5d25a36727';
import { creaCorsa } from './corsa.js?v=02f4da7741';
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
const chiaveLivrea = auto => 'binotto-gt-livrea' + (auto === 'gt' ? '' : '-' + auto); // come in binotto-gt-link.js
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
let autoId = [parametri.get('auto'), leggi(CHIAVE_AUTO, null)].find(veicoloEsiste) || VEICOLO_BASE;
// le mie livree, una per ogni auto che le ha (livree.js). In corsa le dà il server: la preferita, o un'altra se è già presa
const livreeMie = Object.fromEntries(
  Object.keys(LIVREE_DI).map(a => [
    a,
    [leggi(chiaveLivrea(a), null)].find(l => livreaEsiste(l, a)) || livreaBase(a)
  ])
);
const livreaMia = () => livreeMie[autoId] ?? livreaBase(autoId);
// colori del personaggio: servono all'auto di riserva (auto3d.js), se il modello non arriva
let look = {};
try {
  look = readAppearance();
} catch {
  /* niente personaggio salvato: colori di base */
}
let disegno;
let inGioco = false,
  inPausa = false;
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
  disegno = vestiAuto(autoId, renderer, { scocca: look.shirt, striscia: look.shorts }, livreaMia());
  scena.add(disegno.gruppo);
}
vesti();
const camera = new THREE.PerspectiveCamera(60, 1, 0.3, 1600);
camera.layers.enable(1); // i nomi sopra le auto (corsa.js): nello specchietto non si vedono, sarebbero al contrario
// Seduti a un cabinato della Lobby 3D (docs/binotto-gt.md, «Il gioco dentro la Lobby») si gioca a tutto schermo; la Lobby
// (lobby3d/gt-cabinato.js) legge da qui lo sterzo per le braccia sul volante e la fotografia della corsa per chi guarda
const gtSchermo = (window.gtSchermo = {
  sterzo: 0,
  // tastiera della Lobby (seduti al cabinato la pagina del gioco non ha il fuoco): come un tasto vero qui
  tastiera(tipo, code, key, repeat = false) {
    dispatchEvent(new KeyboardEvent(tipo, { code, key, repeat }));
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
let liveAt = 0;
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
// le quattro viste, nell'ordine in cui girano (i numeri li usa anche impostazioni.js)
const ESTERNA = 0,
  INTERNA = 1,
  CRUSCOTTO = 2, // da dentro ma più avanti, senza volante
  COFANO = 3; // da fuori, davanti al parabrezza: si vedono solo il cofano e la strada
let vista = ESTERNA;
const daDentro = () => vista === INTERNA || vista === CRUSCOTTO;
const confronto = creaConfronto(); // distacco dal giro migliore metro per metro, per il Racelogic sulla plancia
let vistaMia = null; // in pausa, mentre si regola la visuale il menu ne mostra un'altra: qui resta la sua
let fuoriAvvisato = false;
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
  menuAuto.mostra(autoId, livreaMia());
  mostraMenuAuto();
  mostraFila();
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
// cambio di veicolo: da soli subito, in corsa quando il server dice di sì (stato della stanza)
function cambiaAuto(id) {
  if (!veicoloEsiste(id) || id === autoId) return false;
  autoId = id;
  vesti();
  disegno.dentro(daDentro(), vista === CRUSCOTTO);
  scriviStrumenti();
  suoni.veicolo(VEICOLI[id].motore);
  regola.conAiuti(eNuova(id));
  corsa?.guido(id);
  if (!multi) {
    scrivi(CHIAVE_AUTO, id);
    nuovaPartenza();
  }
  scriviPista();
  return true;
}
// dal menu: una carta può essere di certe livree soltanto (la Ferrari gialla sta da sola)
function scegliAuto(id, livree = []) {
  if (multi) {
    if (corsa.inGara()) return;
    scrivi(CHIAVE_AUTO, id);
    // prima la mia preferita, poi le altre di quella carta, nell'ordine del menu
    const vanno = livree.length ? livree : livreeDi(id).map(l => l.id),
      mia = vanno.filter(l => l === livreeMie[id]);
    return all('send', { packet: { type: 'auto', id, livree: [...new Set([...mia, ...vanno])] } });
  }
  if (livree.length && !livree.includes(livreeMie[id])) cambiaLivrea(livree[0]);
  cambiaAuto(id);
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
  disegno.dentro(daDentro(), vista === CRUSCOTTO);
  corsa?.vesti();
});
// menu del Singolo: le 16 piste con la lunghezza; in corsa la sceglie chi crea, nella stanza
for (const p of PISTE)
  $('scelta-pista').add(new Option(p.nome + ' · ' + p.km.toFixed(1).replace('.', ',') + ' km', p.id));
const prese = new Set(); // in corsa: livree e hypercar già degli altri
const menuAuto = creaMenuAuto({
  scegli: scegliAuto,
  cambiaLivrea: livree => cambiaLivrea(livree.find(l => !prese.has(l))),
  inPausa: () => inPausa && !multi,
  mostraLivrea,
  resta: multi,
  libera: livree => !livree.length || livree.some(l => !prese.has(l))
});
$('riga-pista').hidden = multi;
// in corsa lo stesso menu sta nella stanza, per tutti (il proprietario, 1° gennaio 2027); in gara non c'è, non si cambia
if (multi) {
  $('stanza-testata').append($('classi'));
  $('stanza-testata').after($('vetrina'));
  $('stanza-nota').after($('scelta-auto'));
}
function mostraMenuAuto() {
  if (!multi) return;
  const si = !corsa.inGara();
  $('stanza').classList.toggle('grande', si);
  for (const id of ['classi', 'vetrina', 'scelta-auto']) $(id).hidden = !si;
}
// le livree della GT e delle hypercar: una fila di foto che scorre, una per livrea, e sotto i suoi numeri; il cambio si vede subito
// e resta su questo dispositivo. In corsa si cambia fino al via. Si vedono solo quelle della carta e della squadra scelte
function mostraFila() {
  $('riga-livree').hidden = !livreeDi(autoId).length;
  const carta = schedeDi(autoId).find(s => s.livree.includes(livreeMie[autoId]))?.livree;
  for (const l of $('riga-livree').children)
    l.hidden =
      l.dataset.auto !== autoId ||
      (!!carta &&
        !(carta.includes(l.querySelector('input').value) && l.dataset.squadra === gruppoDi(livreaMia())));
  const mia = livreeDi(autoId).length && livreaMia(),
    fuoco = $('riga-numeri').contains(document.activeElement) && document.activeElement.value; // i bottoni si rifanno
  $('riga-numeri').replaceChildren(
    ...(mia ? numeriDi(mia) : []).map(({ id, numero }) => {
      const b = Object.assign(document.createElement('button'), {
        type: 'button',
        value: id,
        textContent: numero,
        disabled: id !== mia && prese.has(id)
      });
      b.setAttribute('aria-pressed', String(id === mia));
      b.addEventListener('click', () => cambiaLivrea(id));
      return b;
    })
  );
  if (fuoco) $('riga-numeri').querySelector(`[value="${fuoco}"]`)?.focus();
}
// la foto di una livrea nella fila: una per i suoi due numeri
const fotoNellaFila = id => $('riga-livree').querySelector(`[value="${numeriDi(id)[0].id}"]`);
function cambiaLivrea(id) {
  const auto = autoDiLivrea(id);
  if (corsa?.inGara() || !auto || id === livreeMie[auto]) return false;
  scrivi(chiaveLivrea(auto), id);
  // in corsa cambia quando il server dice di sì (portaLivrea, dallo stato della stanza)
  if (multi) all('send', { packet: { type: 'livrea', id } });
  else portaLivrea(id);
  return true;
}
function portaLivrea(id) {
  const auto = autoDiLivrea(id);
  livreeMie[auto] = id;
  fotoNellaFila(id).checked = true;
  if (auto !== autoId) return; // in corsa arriva insieme all'auto nuova, che si veste subito dopo
  menuAuto.mostra(autoId, id);
  mostraFila();
  mostraLivrea('smooth');
  // in pausa la si guarda da fuori (riprendendo torna la propria vista), e appena arriva si ridisegna
  if (inPausa && vista !== ESTERNA) mettiVista(ESTERNA);
  disegno.livrea(id).then(() => riposo.tocca(performance.now()));
}
// la foto scelta in mezzo alla fila; si muove solo la fila, non il menu
function mostraLivrea(behavior = 'auto') {
  const fila = $('riga-livree'),
    foto = fila.querySelector('label:not([hidden]) :checked')?.closest('label');
  if (foto) fila.scrollTo({ left: foto.offsetLeft - (fila.clientWidth - foto.offsetWidth) / 2, behavior });
}
// stato della stanza: la livrea che mi ha dato il server, e quelle già prese dagli altri
function livreeDaStanza(piloti, io) {
  const mia = piloti.find(p => p.id === io)?.livrea;
  prese.clear();
  for (const { id } of Object.values(LIVREE_DI).flat())
    if (piloti.some(p => p.id !== io && p.livrea === id)) prese.add(id);
  if (livreaEsiste(mia) && mia !== livreeMie[autoDiLivrea(mia)]) portaLivrea(mia);
  for (const i of $('riga-livree').querySelectorAll('input')) {
    const due = numeriDi(i.value).map(l => l.id);
    i.disabled = due.every(l => prese.has(l));
    i.checked = due.includes(livreeMie[autoDiLivrea(i.value)]) && !i.disabled;
  }
  mostraFila();
}
for (const [auto, livrea] of Object.entries(LIVREE_DI).flatMap(([a, L]) =>
  L.filter(l => numeriDi(l.id)[0] === l).map(l => [a, l])
)) {
  const { id } = livrea,
    l = document.createElement('label');
  l.dataset.auto = auto;
  l.dataset.squadra = gruppoDi(id);
  l.innerHTML = `<input type="radio" name="livrea-${auto}" value="${id}"><img alt="" width="400" height="225" draggable="false"><span>${sottoLivrea(livrea)}</span>`;
  const i = l.querySelector('input');
  i.checked = id === numeriDi(livreeMie[auto])[0].id;
  // il primo numero libero di quella livrea
  i.addEventListener('change', () => cambiaLivrea(numeriDi(id).find(l => !prese.has(l.id))?.id));
  mettiFoto(l.querySelector('img'), fotoLivrea(id));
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
// i joystick a schermo del telefono (leve-guida.js), qui sotto: sterzo -1..1, gas e freno 0..1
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

// Viste, come in Assetto Corsa Competizione (scelta del proprietario, 2 gennaio 2027): esterna, interna, cruscotto (da
// dentro, vicino alla plancia, senza volante) e cofano (davanti al parabrezza, si vede solo il cofano). «Gioca» porta sempre nell'abitacolo (scelta del proprietario, 30 dicembre 2026). Anche seduti a un
// cabinato della Lobby (lo dice l'app) si gioca sempre a tutto schermo: la vista sullo schermo del cabinato non la usava
// nessuno (tolta dal proprietario, 30 dicembre 2026). Chi è vicino vede la corsa lo stesso.
const VISTE = ['Vista esterna', 'Vista interna', 'Vista cruscotto', 'Vista cofano'];
let alCabinato = false;
function mettiVista(v) {
  vista = v;
  disegno.dentro(daDentro(), vista === CRUSCOTTO);
  scriviStrumenti();
  camera.near = vista === ESTERNA ? 0.3 : 0.06; // plancia, montanti e cofano sono vicini
  camera.updateProjectionMatrix();
}
// velocità e marcia in basso: nella vista cruscotto coprirebbero lo schermo dell'auto, che le dice già
function scriviStrumenti() {
  $('strumenti').hidden = !inGioco || (vista === CRUSCOTTO && eNuova(autoId));
}
function cambiaVista() {
  mettiVista((vista + 1) % VISTE.length);
  avvisa(VISTE[vista]);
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
  mettiVista(INTERNA); // si parte dal posto di guida, anche al cabinato (scelta del proprietario, 30 dicembre 2026)
  $('cruscotto').hidden = false;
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
    else if (event.data?.type === 'binotto-gt:cabinato') alCabinato = !!event.data.si;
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
        io = d.state.piloti.find(p => p.id === d.player);
      livreeDaStanza(d.state.piloti, d.player);
      const altraAuto = cambiaAuto(io?.auto ?? d.state.auto);
      const azioni = corsa.nuovoStato(d.state, d.player);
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
// Lo specchietto sta in alto al centro; se lì c'è il cronometro dell'auto (Toyota, da dentro) gli si mette di fianco, sopra lo
// specchio vero. Il conto si rifà solo quando cambia qualcosa, sull'auto ferma: in corsa la cornice non balla
let specchioPer = '';
function postoSpecchio() {
  const c = $('specchio'),
    { dentro, alto, avanti } = regola.valori,
    quale = [vista, autoId, innerWidth, innerHeight, dentro, alto, avanti].join();
  if (c.hidden || quale === specchioPer) return;
  specchioPer = quale;
  c.style.cssText = '';
  specchio.spostato();
  if (!daDentro()) return;
  const V = VEICOLI[autoId],
    tela = renderer.domElement.getBoundingClientRect(),
    occhio = new THREE.Vector3(...V.occhi).add(
      vista === CRUSCOTTO ? new THREE.Vector3(...V.plancia) : new THREE.Vector3(0, alto / 100, avanti / 100)
    ),
    q = cronometroInAlto(autoId, occhio, dentro + (camera.aspect < 1 ? 8 : 0), tela.width, tela.height),
    r = c.getBoundingClientRect();
  if (!q || r.bottom - tela.top < q.su || r.right - tela.left < q.sx || r.left - tela.left > q.dx) return;
  const largo = Math.min(r.width, q.radar - q.dx - 12);
  if (largo < 120) return; // troppo piccolo per servire: resta al centro
  Object.assign(c.style, {
    left: tela.left + q.dx + 6 + 'px',
    top: tela.top + (q.su + q.giu) / 2 - largo / 6.6 + 'px',
    width: largo + 'px',
    transform: 'none'
  });
}
function daDietro(a, dt, sguardo) {
  const vel = Math.hypot(a.u, a.v),
    verso = a.h + (vel > 4 && a.u > 0 ? Math.atan2(a.v, a.u) * 0.65 : 0);
  camH += Math.atan2(Math.sin(verso - camH), Math.cos(verso - camH)) * (1 - Math.exp(-dt * 6));
  avanti.set(Math.sin(camH + sguardo), 0, Math.cos(camH + sguardo));
  const t = velocita.daDietro(
    1.5 + a.def.alto * 0.85,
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
    fuori = seguita || vista === ESTERNA;
  let campo = velocita.campoDentro(effetti, regola.valori.dentro + (camera.aspect < 1 ? 8 : 0));
  if (fuori) campo = daDietro(seguita || auto, dt, sguardo);
  else {
    // dagli occhi di chi guida o dal cofano: la vista si muove con la scocca
    disegno.gruppo.updateMatrixWorld(true);
    // il sedile si alza, si abbassa e scorre: gli occhi vanno con lui. Cruscotto e cofano hanno un posto loro per ogni auto
    if (vista === CRUSCOTTO) camPos.set(...VEICOLI[autoId].plancia);
    else if (vista === COFANO) camPos.set(...VEICOLI[autoId].cofano).sub(disegno.testa.position);
    else camPos.set(0, regola.valori.alto / 100, regola.valori.avanti / 100);
    disegno.testa.localToWorld(camPos);
    avanti.set(Math.sin(auto.h + sguardo), 0, Math.cos(auto.h + sguardo));
    camGuarda.copy(camPos).addScaledVector(pendio.lungo(auto, avanti), 20);
    camGuarda.y -= 1.2 + auto.pitch * 20;
  }
  camera.position.copy(camPos);
  camera.lookAt(camGuarda);
  if (!fuori) camera.rotateZ(-auto.roll * 0.6 * Math.cos(sguardo) - pendio.fianco(auto, sguardo));
  if (!seguita) velocita.trema(camera, auto, effetti, vista !== ESTERNA);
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
  if (inGioco && !riposa && nitidezza.guarda(passato, ora)) renderer.setPixelRatio(nitidezza.punti);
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
  // prima di partire l'auto si vede nella foto del menu
  disegno.gruppo.visible = (inGioco || multi) && !guarda;
  auto.luci = luci.accese;
  auto.fari = luci.lampo;
  disegno.aggiorna(auto, compressioni(auto));
  // da dentro la GT e le hypercar: il cruscotto coi valori veri
  if (corre) confronto.segna(giro);
  if (nuova && daDentro() && !guarda)
    disegno.strumenti(
      leggiStrumenti(auto, giro, aiuti, ora / 1000, confronto.distacco(giro), corsa?.altreAuto()),
      ora
    );
  if (corre && !fermo) tracce.passo(auto, dt);
  if (corre)
    sporco.passo(auto, disegno.gruppo, dt, {
      quanto: regola.quota('schizzi'),
      alza: regola.quota('alza'),
      gomme: regola.quota('fumo')
    });
  occhi.muovi(dt);
  const soggetto = (guarda && corsa.autoSeguita()) || auto;
  velocita.muovi(soggetto, dt, effetti, !corre && !guarda);
  muoviCamera(dt);
  camera.updateMatrixWorld();
  const conSpecchio = aiuti.specchio && inGioco && !guarda && !fermo && Math.abs(occhi.angolo) < 1.2;
  turno = !turno;
  luci.aggiorna(
    soggetto,
    (soggetto === auto ? disegno : soggetto.disegno).gruppo,
    daDentro() && !guarda,
    // dall'abitacolo i riflessi si vedono appena: metà lavoro, mai insieme allo specchietto
    daDentro() && !guarda ? (conSpecchio && turno ? 0 : 1) : riposa || (conSpecchio && turno) ? 1 : 2
  );
  const altre = corsa ? corsa.altreAuto().filter(a => a !== soggetto) : [];
  velocita.disegna(scena, camera, soggetto, effetti, altre);
  postoSpecchio();
  specchio.disegna(scena, auto, disegno.gruppo, conSpecchio, turno);
  mezzo.rimetti(auto);
  gtSchermo.sterzo = auto.volante;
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
    suoni.abitacolo(daDentro());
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
    livrea: livreaMia()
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
