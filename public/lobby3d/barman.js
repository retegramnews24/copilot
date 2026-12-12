// Barman della sala poker (docs/poker.md, «Bar» e «Mosse del barman»). Il personaggio del club vestito da barman
// (camicia bianca, gilet nero, papillon: pezzi barman_gilet e barman_papillon di models/sala-poker.glb) fa i gesti
// fatti in Blender (classico elegante, scelta del proprietario: blender/barman_mosse.py → models/barman-mosse.json),
// una bevanda alla volta, quello che si ordina col tasto «Chiedi al barman» (menu in barman-menu.js e ../bar-menu.js).
// La sequenza dei gesti e il giro per la sala (bar-menu.js: sequenza, cronologia) sono gli stessi per server e
// telefono: ogni telefono calcola dalla fila del server (server/club/club-bar.js) e dall'ora del server gli stessi
// gesti negli stessi momenti. Prende il bicchiere, lo shaker o il mixing glass; raffredda il bicchiere col ghiaccio;
// taglia l'agrume sul tagliere e lo spreme col spremiagrumi a mano; prende le bottiglie (sotto il piano di lavoro, o
// dalla mensola bassa vicina: la scaletta non c'è più), versa o dosa col jigger e le rimette; shakera o mescola, butta
// il ghiaccio del bicchiere raffreddato, filtra; scorza d'arancia e ultimo giro col cucchiaio; taglia la fetta e
// guarnisce. Poi porta il bicchiere dove si è deciso quando era pronto (scelta del proprietario, 12 dicembre 2026):
// al bancone lo appoggia sporgendosi davanti allo sgabello, al tavolo lo mette nel portabicchieri del posto (e toglie
// quello di prima), in piedi te lo porge (evento binottoland-bar, lo prende macchinette.js come la cola); se te ne sei
// andato lo mette al ripiego. Quando non ha bevande da fare ritira i bicchieri vuoti. I bicchieri ai posti restano
// (posati nello stato del bar) e si bevono a sorsi da seduti (tasto «Bevi»: il bicchiere sale alla bocca, tutti lo
// vedono). Quando è libero asciuga un bicchiere col panno. Suoni del bar: suoni-bar.js.
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/three/addons/loaders/GLTFLoader.js';
import { makeCharacter } from '../personaggio/personaggio.js?v=af4667a8de';
import {
  BANCO,
  BEVANDA,
  FPS_MOSSE,
  SORSO,
  bicchiereDi,
  boccaPosto,
  cronologia,
  posatiDa,
  postoBicchiere,
  postoDi,
  sequenza,
  serveDecidere,
  sottoBanco
} from '../bar-menu.js?v=16ab3a6cf4';
import { creaMenuBar } from './barman-menu.js?v=6529a266ed';

let modello = null; // i pezzi della sala (bicchieri, liquidi, guarnizioni, ghiaccio, bottiglie): li mette sala-poker.js
export const barModello = pezzi => (modello = pezzi);

// Il livello del liquido nel bicchiere (f: 0 vuoto, 1 come nel modello). Il liquido del modello è il «calco»
// dell'interno del bicchiere fino al suo livello (blender/sala_poker_bar.py, liquido): qui se ne prende il profilo
// (raggio e altezza lungo un lato) e lo si taglia all'altezza giusta, con la superficie piatta in cima. Prima si
// schiacciava il liquido verso il basso (scale.y): nei calici usciva dalle pareti dove il vetro si stringe e il fondo
// scendeva nel gambo (segnalato dal proprietario, 12 dicembre 2026).
const profili = new WeakMap(); // geometria del modello → { muro: [[r, y], …], giu, su }
function profilo(geo) {
  if (!profili.has(geo)) {
    const p = geo.getAttribute('position'),
      punti = new Map();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      if (Math.abs(z) < 1e-5 && x >= -1e-6) punti.set(y.toFixed(5) + ':' + x.toFixed(5), [Math.max(0, x), y]);
    }
    const tutti = [...punti.values()];
    const giu = Math.min(...tutti.map(q => q[1])),
      su = Math.max(...tutti.map(q => q[1]));
    // il muro: i punti fuori dall'asse, dal basso in alto (in cima il più largo)
    const muro = tutti.filter(q => q[0] > 1e-4).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    profili.set(geo, { muro, giu, su });
  }
  return profili.get(geo);
}
export function livelloLiquido(mesh, f) {
  f = Math.max(0, Math.min(1, f));
  mesh.visible = f > 0.02;
  const d = (mesh.userData.livello ??= { base: mesh.geometry, f: 1 });
  if (Math.abs(d.f - f) < 0.002 || !mesh.visible) return;
  d.f = f;
  if (mesh.geometry !== d.base) mesh.geometry.dispose();
  if (f > 0.998) return void (mesh.geometry = d.base);
  const { muro, giu, su } = profilo(d.base);
  const yl = giu + (su - giu) * f,
    punti = [new THREE.Vector2(0, giu)];
  // si parte dal centro del fondo: nei calici a cono il liquido si stringe fino alla punta
  let prima = [0, giu],
    chiuso = false;
  for (const [r, y] of muro) {
    if (y >= yl) {
      const rr = prima[0] + ((r - prima[0]) * (yl - prima[1])) / Math.max(1e-6, y - prima[1]);
      punti.push(new THREE.Vector2(rr, yl));
      chiuso = true;
      break;
    }
    punti.push(new THREE.Vector2(r, y));
    prima = [r, y];
  }
  if (!chiuso) punti.push(new THREE.Vector2(prima[0], yl));
  punti.push(new THREE.Vector2(0, yl));
  mesh.geometry = new THREE.LatheGeometry(punti, 24);
}

// ---------- il bicchiere di una bevanda (vuoto, pieno, col ghiaccio e le guarnizioni) ----------
// freddo: col ghiaccio per raffreddarlo (si vede solo finché il barman non lo butta)
function bicchiereDiBevanda(b, ghiaccio, freddo = false) {
  if (!modello) return null;
  const forma = bicchiereDi(b, ghiaccio);
  const vetro = modello.get('bicchiere_' + forma),
    liquido = modello.get('liquido_' + forma);
  if (!vetro || !liquido) return null;
  const g = new THREE.Group();
  const v = vetro.clone();
  v.position.set(0, 0, 0);
  g.add(v);
  const l = liquido.clone();
  l.position.set(0, 0, 0);
  l.material = new THREE.MeshStandardMaterial({
    color: b.c,
    roughness: 0.15,
    transparent: true,
    opacity: 0.86
  });
  g.add(l);
  const ghiacci = [],
    guarnizioni = [];
  const cubetti = scala => {
    const gh = modello.get('ghiaccio').clone();
    gh.position.set(0, 0.02, 0);
    gh.scale.setScalar(scala);
    g.add(gh);
    return gh;
  };
  if (ghiaccio && modello.get('ghiaccio'))
    ghiacci.push(cubetti(forma === 'highball' || forma === 'tazza_rame' ? 0.9 : 0.75));
  const fresco = freddo && modello.get('ghiaccio') ? cubetti(0.6) : null;
  if (fresco) fresco.visible = false;
  const top = new THREE.Box3().setFromObject(v).max.y;
  for (const [i, nome] of b.u.entries()) {
    const src = modello.get(nome);
    if (!src) continue;
    const u = src.clone();
    u.rotation.set(nome.startsWith('fetta') ? Math.PI / 2 : 0, 0, nome.startsWith('fetta') ? 0.4 : 0);
    u.position.set(0.02 - i * 0.02, top - 0.005, 0.01);
    g.add(u);
    guarnizioni.push(u);
  }
  return { g, liquido: l, ghiacci, guarnizioni, fresco, extra: [...ghiacci, ...guarnizioni] };
}

// in mano: lo usano macchinette.js (il mio bicchiere) e le persone che lo tengono (id: bar-<bevanda>, -g col ghiaccio)
export function heldBar(id) {
  const k = id.slice(4).replace(/-g$/, ''),
    b = BEVANDA.get(k);
  if (!b) return null;
  const parti = bicchiereDiBevanda(b, id.endsWith('-g'));
  if (!parti) return null;
  const group = new THREE.Group();
  group.add(parti.g);
  let left = b.sorsi,
    pulse = 0;
  return {
    group,
    product: { id, name: b.nome, bites: b.sorsi },
    left: () => left,
    bite() {
      if (left <= 0) return 0;
      left--;
      pulse = 1;
      livelloLiquido(parti.liquido, Math.max(0.05, left / b.sorsi));
      return left;
    },
    update(dt) {
      pulse = Math.max(0, pulse - dt * 2.2);
      parti.g.rotation.x = -Math.sin(pulse * Math.PI) * 0.8;
    }
  };
}

// i pezzi del personaggio coi nomi di Blender (la destra vera è braccio_L: arms[1], come nel ping pong)
const PEZZI = {
  busto: c => c.torso,
  testa: c => c.head,
  braccio_L: c => c.arms[1],
  braccio_R: c => c.arms[0],
  avambraccio_L: c => c.elbows[1],
  avambraccio_R: c => c.elbows[0],
  coscia_L: c => c.legs[1],
  coscia_R: c => c.legs[0],
  stinco_L: c => c.knees[1],
  stinco_R: c => c.knees[0]
};
const PIANO = 0.9215;
const POSTO = { x: 2.96, z: BANCO.z }; // dove si fa la bevanda (sul piano di lavoro)
const POSTO_DX = { x: 2.96, z: BANCO.z - 0.2 }; // il bicchiere accanto, quando si shakera o si mescola
const BANCO_BASE = { x: BANCO.x, z: BANCO.z, giro: 90 };
// eventi delle mosse che fanno un suono (nome dell'evento nel file → suono del bar)
// (il versare no: suona solo mentre versa davvero, da «versa» a «basta», vedi prepara)
const SUONI = { tappo: 'tappo', ghiaccio: 'ghiaccio', svuota: 'ghiaccio', macina: 'caffe' };
// gli agrumi sul tagliere (attrezzo_agrume di models/barman-attrezzi.glb): colore della buccia e grandezza
const FRUTTI = { lime: ['#6fae2e', 1], limone: ['#e9cf3a', 1.12], arancia: ['#f08a1a', 1.35] };
// i tratti in cui versa (fotogrammi): da ogni «versa» al «basta» dopo; senza «basta» (il jigger rovesciato) 6 fotogrammi
function tratti(eventi) {
  const t = [];
  let da = null;
  for (const e of eventi) {
    if (e[1] === 'versa') {
      if (da !== null) t.push([da, da + 6]);
      da = e[0];
    } else if (e[1] === 'basta' && da !== null) {
      t.push([da, e[0]]);
      da = null;
    }
  }
  if (da !== null) t.push([da, da + 6]);
  return t;
}
const verso = (dx, dz) => Math.atan2(-dx, -dz); // giro per guardare nella direzione (dx, dz)

// ---------- il barman ----------
export function creaBarman({ root, app, pezzi, notice, suono = () => {} }) {
  const c = makeCharacter({
    shirt: '#f4f2ec',
    shorts: '#16161a',
    accent: '#16161a',
    hair: '#2a1a10',
    skin: '#c98d62'
  });
  root.add(c.root);
  c.senzaSmoking = true; // il barman ha la sua divisa (smoking.js veste solo i clienti)
  c.root.position.set(BANCO.x, 0, BANCO.z);
  c.root.rotation.y = Math.PI / 2;
  for (const n of ['barman_gilet', 'barman_papillon']) {
    const p = pezzi.get(n);
    if (!p) continue;
    p.removeFromParent();
    p.position.set(0, 0, 0);
    p.rotation.set(0, 0, 0);
    p.visible = true;
    c.torso.add(p);
  }
  // la scaletta per le mensole alte non c'è più (scelta del proprietario, 12 dicembre 2026): resta la barra d'ottone
  if (pezzi.get('scala_bar')) pezzi.get('scala_bar').visible = false;
  const menu = creaMenuBar({ app, notice });

  // le mosse di Blender
  let M = null;
  const prese = {};
  fetch(new URL('models/barman-mosse.json', import.meta.url).href)
    .then(r => r.json())
    .then(j => {
      for (const [n, v] of Object.entries(j.prese))
        prese[n] = new THREE.Matrix4().compose(
          new THREE.Vector3(v[0], v[1], v[2]),
          new THREE.Quaternion(v[4], v[5], v[6], v[3]),
          new THREE.Vector3(1, 1, 1)
        );
      M = j.mosse;
    })
    .catch(() => {});
  // braccia e testa figlie del busto, come in Blender (quando il modello del personaggio è arrivato)
  let perni = false;
  function preparaPerni() {
    if (perni || !c.elbows[1].name) return perni;
    c.root.updateMatrixWorld(true);
    for (const o of [c.arms[0], c.arms[1], c.head]) c.torso.attach(o);
    return (perni = true);
  }

  // ---------- le cose che prende: dove stanno a riposo ----------
  const riposo = new Map();
  const ricorda = o =>
    o && !riposo.has(o) && riposo.set(o, { p: o.position.clone(), q: o.quaternion.clone() });
  const aRiposo = o => {
    const r = o && riposo.get(o);
    if (!r) return;
    o.position.copy(r.p);
    o.quaternion.copy(r.q);
  };
  // gli attrezzi nuovi (coltellino, spremiagrumi a mano, mezzo agrume, scorza): models/barman-attrezzi.glb
  // (blender/barman_attrezzi.py), nelle stesse coordinate della sala
  const nuovi = new Map();
  const NASCOSTI = ['agrume', 'scorza']; // si vedono solo mentre servono
  new GLTFLoader().load(new URL('models/barman-attrezzi.glb', import.meta.url).href, gltf => {
    gltf.scene.traverse(o => o.name.startsWith('attrezzo_') && nuovi.set(o.name, o));
    root.add(gltf.scene);
    for (const o of nuovi.values()) ricorda(o);
    for (const n of NASCOSTI) if (nuovi.get('attrezzo_' + n)) nuovi.get('attrezzo_' + n).visible = false;
    const ag = nuovi.get('attrezzo_agrume');
    ag?.traverse(o => {
      if (o.isMesh && o.material?.name === 'agrume_buccia') buccia = o.material = o.material.clone();
    });
  });
  let buccia = null;
  const attrezzo = n => pezzi.get('attrezzo_' + n) || nuovi.get('attrezzo_' + n);
  for (const n of ['shaker', 'mixing', 'jigger', 'colino', 'cucchiaio', 'pestello', 'paletta'])
    ricorda(attrezzo(n));
  const panno = pezzi.get('panno_barman');
  ricorda(panno);
  // le bottiglie: quelle della mensola bassa vicina dal mobile; le altre sono sotto il piano (una copia uguale, che si
  // vede solo in mano: quella sulla mensola resta al suo posto)
  const copie = new Map();
  const bottiglia = n => {
    if (sottoBanco(n)) {
      if (!copie.has(n) && pezzi.get('bottiglia_' + n)) {
        const b = pezzi.get('bottiglia_' + n).clone();
        b.visible = false;
        pezzi.get('bottiglia_' + n).parent.add(b);
        copie.set(n, b);
      }
      return copie.get(n);
    }
    const b = pezzi.get('bottiglia_' + n);
    ricorda(b);
    return b;
  };
  // il bicchiere da asciugare quando è libero
  const asciuga = bicchiereDiBevanda(BEVANDA.get('scotch'), false);
  if (asciuga) {
    asciuga.liquido.visible = false;
    root.add(asciuga.g);
  }

  // mettere una cosa nel pugno: la presa (dal file delle mosse) sull'avambraccio
  const mw = new THREE.Matrix4(),
    inv = new THREE.Matrix4(),
    ps = new THREE.Vector3();
  function inMano(o, lato, presa) {
    if (!o || !prese[presa]) return;
    const av = c.elbows[lato === 'dx' ? 1 : 0];
    av.updateWorldMatrix(true, false);
    mw.multiplyMatrices(av.matrixWorld, prese[presa]);
    o.parent.updateWorldMatrix(true, false);
    inv.copy(o.parent.matrixWorld).invert();
    mw.premultiply(inv);
    mw.decompose(o.position, o.quaternion, ps);
    o.visible = true;
  }
  const qui = (o, p, y = PIANO) => {
    if (!o) return;
    o.position.set(p.x, y, p.z);
    o.quaternion.identity();
    o.visible = true;
  };

  // ---------- la posa: un fotogramma di una mossa, dalla sua base (x, z della stanza, giro in gradi) ----------
  const tq = new THREE.Quaternion();
  function posa(fr, base) {
    for (const [nome, pezzo] of Object.entries(PEZZI)) {
      const q = fr.q[nome];
      pezzo(c).quaternion.copy(tq.set(q[1], q[2], q[3], q[0]));
    }
    const g = (base.giro * Math.PI) / 180;
    const [av, de, giu, gira] = fr.corpo;
    c.root.position.set(
      base.x - Math.sin(g) * av + Math.cos(g) * de,
      -giu,
      base.z - Math.cos(g) * av - Math.sin(g) * de
    );
    c.root.rotation.set(0, g + (gira * Math.PI) / 180, 0);
  }
  const quadro = (m, f) => {
    const q = M[m].quadri;
    return q[Math.max(0, Math.min(q.length - 1, Math.round(f)))];
  };
  // camminando: il busto e le braccia come nell'ultimo fotogramma di una mossa, le gambe che vanno
  function cammina(fr, x, z, yaw, strada) {
    posa(fr, { x, z, giro: (yaw * 180) / Math.PI });
    c.root.position.set(x, 0, z);
    c.root.rotation.set(0, yaw, 0);
    const f = (strada / 1.3) * Math.PI * 2;
    for (let i = 0; i < 2; i++) {
      const s = Math.sin(f + i * Math.PI);
      c.legs[i].rotation.set(0.45 * s, 0, 0);
      c.knees[i].rotation.set(-0.7 * Math.max(0, -s), 0, 0);
    }
    c.root.position.y = 0.015 * Math.abs(Math.cos(f));
  }

  // ---------- i bicchieri appoggiati ai posti (bancone e tavolo), e i sorsi ----------
  const posati = new Map(); // posto → { id, parti, b, ts }
  const lv = new THREE.Vector3();
  function posatiQui(s, adesso, inMano) {
    const voluti = new Map(posatiDa(s?.ordini || [], s?.posati || [], adesso).map(p => [p.posto, p]));
    for (const [posto, p] of voluti) {
      let v = posati.get(posto);
      const dove = postoBicchiere(posto);
      if (v?.id !== p.id) {
        v?.parti.g.removeFromParent();
        posati.delete(posto);
        const b = BEVANDA.get(p.k);
        const parti = b && dove && bicchiereDiBevanda(b, p.g);
        if (!parti) continue;
        root.add(parti.g);
        posati.set(posto, (v = { id: p.id, parti, b, ts: p.ts || 0 }));
        suono('bicchiere', dove); // appena appoggiato
      }
      // quanto ne resta; a ogni sorso sale alla bocca di chi è seduto lì e torna giù
      const pieno = p.r / (v.b.sorsi || 4);
      livelloLiquido(v.parti.liquido, p.r > 0 ? Math.max(0.04, pieno) : 0);
      for (const e of v.parti.ghiacci) e.visible = p.r > 0;
      if (p.ts && p.ts !== v.ts) {
        v.ts = p.ts;
        suono('sorso', dove);
      }
      v.parti.g.position.set(dove.x, dove.y, dove.z);
      const sorso = (adesso - (p.ts || 0)) / 1000;
      const bocca = boccaPosto(posto);
      if (sorso >= 0 && sorso < SORSO && bocca)
        v.parti.g.position.lerp(
          lv.set(bocca.x, bocca.y - 0.08, bocca.z),
          Math.sin((sorso / SORSO) * Math.PI) * 0.85
        );
      v.parti.g.visible = p.id !== inMano; // quello che il barman ha già preso in mano
    }
    for (const [posto, v] of posati)
      if (!voluti.has(posto)) {
        v.parti.g.removeFromParent();
        posati.delete(posto);
      }
    return voluti;
  }

  // ---------- l'ordine che si sta preparando o portando: il suo bicchiere ----------
  let corrente = null; // { id, parti, b, seq, recipiente }
  function ordineCorrente(o) {
    if (corrente?.id === o.id) return corrente;
    if (corrente) corrente.parti?.g.removeFromParent();
    const b = BEVANDA.get(o.k);
    const seq = b ? sequenza(b, o.g) : { passi: [], durata: 0, versate: 0 };
    const parti = b && bicchiereDiBevanda(b, o.g, seq.freddo);
    if (parti) {
      root.add(parti.g);
      parti.g.visible = false;
    }
    const recipiente = b?.tipo === 'shake' ? 'shaker' : b?.tipo === 'mescola' ? 'mixing' : null;
    corrente = { id: o.id, parti, b, seq, recipiente };
    return corrente;
  }
  function fineOrdine() {
    if (corrente) corrente.parti?.g.removeFromParent();
    corrente = null;
  }
  // il bicchiere di prima (tolto dal tavolo o ritirato vuoto), che il barman porta al banco: { chi, g, id }
  let vecchio = null;
  function vecchioDi(o, s) {
    const chi = 'v' + o.id;
    if (vecchio?.chi === chi) return vecchio;
    vecchio?.g.removeFromParent();
    vecchio = null;
    let dati = null;
    if (o.rit) dati = { id: o.bic, k: o.bk, g: o.bg };
    else if (o.posto?.[0] === 't') {
      // quello che c'era al posto un attimo prima che il barman lo prendesse
      const f = o.fasi.find(x => x.tipo === 'mossa' && !x.ritiro);
      if (f) dati = posatiDa(s?.ordini || [], s?.posati || [], f.t0).find(p => p.posto === o.posto);
    }
    const b = dati && BEVANDA.get(dati.k);
    const parti = b && bicchiereDiBevanda(b, dati.g);
    if (parti) {
      livelloLiquido(parti.liquido, 0);
      for (const e of parti.extra) e.visible = false;
      parti.g.visible = false;
      root.add(parti.g);
    }
    vecchio = { chi, g: parti?.g || null, id: dati?.id ?? null };
    return vecchio;
  }
  function senzaVecchio() {
    vecchio?.g?.removeFromParent();
    vecchio = null;
  }

  // ---------- suoni delle mosse: ogni evento una volta sola ----------
  const suonati = new Set();
  function eventi(chiave, m, f, dove) {
    for (const e of M[m].eventi || []) {
      const nome = e[1] === 'prendi' && m.startsWith('pronto') ? 'cin' : SUONI[e[1]];
      const k = chiave + ':' + e[0] + e[1];
      if (!nome || f < e[0] || f > e[0] + 20 || suonati.has(k)) continue;
      suonati.add(k);
      suono(nome, dove);
    }
    if (suonati.size > 400) suonati.clear();
  }

  // ---------- ogni passo ----------
  const ricevuti = new Set();
  let ultimo = Number(localStorage.getItem('bar-ricevuto') || 0);
  let chiestoAt = 0;
  // info: pos (dove sono io, coordinate della stanza), seduto, dentro (sono nella sala)
  function update(dt, t, info = {}) {
    const s = app.bar?.();
    const adesso = Date.now() + (s ? s.ora - s.qui : 0);
    const ordini = s?.ordini || [];
    const fila = cronologia(ordini);
    const io = String(app.me?.()?.id ?? '');
    app.barQui?.(info); // solo la pagina di prova: dove sono e se sono seduto (il server lo sa dalla posa)
    // è ora che il server decida (bevanda pronta, barman arrivato da chi era in piedi): lo chiede chi è nella sala
    if (info.dentro && s && serveDecidere(ordini, adesso) && Date.now() - chiestoAt > 700) {
      chiestoAt = Date.now();
      app.barSend?.({ action: 'tempo' });
    }
    // il mio bicchiere arriva in mano quando il barman me lo porge (in piedi; al bancone e al tavolo resta al posto)
    for (const o of fila)
      if (o.u === io && !o.rit && adesso >= o.consegna && o.id > ultimo && !ricevuti.has(o.id)) {
        ricevuti.add(o.id);
        ultimo = o.id;
        localStorage.setItem('bar-ricevuto', String(o.id));
        if (!o.posto)
          window.dispatchEvent(
            new CustomEvent('binottoland-bar', { detail: { id: 'bar-' + o.k + (o.g ? '-g' : '') } })
          );
      }
    const o = fila.find(x => adesso >= x.start && adesso < x.fine);
    // il bicchiere che il barman ha già in mano (tolto dal tavolo o ritirato) non sta più al suo posto
    const v = o && (o.rit || o.posto?.[0] === 't') ? vecchioDi(o, s) : null;
    const preso = o?.rit ? adesso >= o.preso : v && manoVecchio(o, adesso);
    const voluti = posatiQui(s, adesso, preso ? v?.id : null);
    // «Bevi»: seduto al posto dove c'è il mio bicchiere, con ancora da bere
    const mio = info.seduto && info.pos ? voluti.get(postoDi(info.pos)) : null;
    menu.bevi(
      mio && mio.u === io && mio.r > 0 ? '🍸 Bevi · ' + (BEVANDA.get(mio.k)?.nome || '') + ' (F)' : ''
    );
    if (!M || !preparaPerni()) return;
    // tutto al suo posto, poi si sposta solo quello che serve adesso
    for (const ob of riposo.keys()) aRiposo(ob);
    for (const n of NASCOSTI) if (attrezzo(n)) attrezzo(n).visible = false;
    for (const b of copie.values()) b.visible = false;
    if (asciuga) asciuga.g.visible = false;
    if (v?.g) v.g.visible = false;
    if (!v) senzaVecchio();
    if (!o) {
      fineOrdine();
      // libero: dietro il bancone asciuga un bicchiere col panno
      const n = M.asciuga.quadri.length - 1;
      const fr = quadro('asciuga', (t * FPS_MOSSE) % n);
      posa(fr, BANCO_BASE);
      if (asciuga) inMano(asciuga.g, 'sx', 'bicchiere');
      inMano(panno, 'dx', 'panno');
      return;
    }
    if (o.rit) {
      fineOrdine();
      fuori(o, null, v, adesso);
      return;
    }
    const cur = ordineCorrente(o);
    if (adesso < o.pronto) {
      prepara(o, cur, (adesso - o.start) / 1000);
      return;
    }
    // ---- pronto: lo porta dove si è deciso (finché il server non decide, lo tiene in mano al banco)
    if (cur.recipiente) aRiposo(attrezzo(cur.recipiente));
    const g = cur.parti?.g;
    if (g) {
      g.visible = adesso < o.consegna;
      for (const e of cur.parti.extra) e.visible = true;
      if (cur.parti.fresco) cur.parti.fresco.visible = false;
      livelloLiquido(cur.parti.liquido, 1);
    }
    if (!o.fasi.length || adesso < o.fasi[0].t0) {
      posa(quadro('porta', 0), BANCO_BASE);
      if (g) inMano(g, 'dx', 'bicchiere');
      return;
    }
    fuori(o, g, v, adesso);
  }
  // il bicchiere di prima al tavolo è in mano dal fotogramma 16 della mossa che appoggia il nuovo
  function manoVecchio(o, adesso) {
    const f = o.fasi.find(x => x.tipo === 'mossa' && !x.ritiro);
    return !!f && adesso >= f.t0 + (16 / FPS_MOSSE) * 1000;
  }

  // ---------- il giro per la sala: le fasi calcolate da bar-menu.js (cronologia) ----------
  // g: il bicchiere nuovo (o null, nel ritiro), v: quello di prima ({g}), in mano dopo averlo preso
  function fuori(o, g, v, adesso) {
    const f = o.fasi.find(x => adesso < x.t1) || o.fasi[o.fasi.length - 1];
    if (!f) return;
    const k = f.t1 > f.t0 ? Math.max(0, Math.min(1, (adesso - f.t0) / (f.t1 - f.t0))) : 1;
    const nuovo = g && adesso < o.consegna ? g : null;
    const vg = v?.g || null;
    if (f.tipo === 'via') {
      const via = f.via,
        lungo = via.slice(1).reduce((a, p, i) => a + Math.hypot(p.x - via[i].x, p.z - via[i].z), 0);
      let resto = k * lungo,
        p = { x: via[0].x, z: via[0].z, dx: 0, dz: 1 };
      for (let i = 1; i < via.length; i++) {
        const a = via[i - 1],
          b = via[i],
          l = Math.hypot(b.x - a.x, b.z - a.z);
        if (resto <= l || i === via.length - 1) {
          const q = l ? Math.min(1, resto / l) : 1;
          p = { x: a.x + (b.x - a.x) * q, z: a.z + (b.z - a.z) * q, dx: b.x - a.x, dz: b.z - a.z };
          break;
        }
        resto -= l;
      }
      const tiene = f.mano === 'nuovo' ? nuovo : f.mano ? vg : null;
      const presa = f.mano === 'vecchio' && tiene ? 'porta_vecchio' : tiene ? 'porta' : 'riposo';
      cammina(quadro(presa, 0), p.x, p.z, verso(p.dx, p.dz), k * lungo);
      if (tiene)
        inMano(tiene, f.mano === 'vecchio' ? 'sx' : 'dx', f.mano === 'vecchio' ? 'vecchio' : 'bicchiere');
      return;
    }
    if (f.tipo === 'porge') {
      // in piedi: girato verso di te, te lo porge
      posa(quadro('porta', 0), f.base);
      if (nuovo) inMano(nuovo, 'dx', 'bicchiere');
      return;
    }
    const n = M[f.m].quadri.length - 1;
    const fr = quadro(f.m, f.indietro ? n * (1 - k) : n * k);
    posa(fr, f.base);
    const [dx, sx] = fr.mani;
    if (dx === 'bicchiere') {
      const cosa = f.ritiro ? (f.indietro ? vg : null) : nuovo;
      if (cosa) inMano(cosa, 'dx', 'bicchiere');
    }
    if (sx === 'vecchio' && vg) inMano(vg, 'sx', 'vecchio');
  }

  // ---------- la preparazione: il passo della sequenza adesso ----------
  function prepara(o, cur, tl) {
    const { passi } = cur.seq;
    let i = passi.findIndex(p => tl >= p.s && tl < p.s + p.d);
    if (i < 0) i = passi.length - 1;
    const p = passi[i];
    // stato delle cose fino a qui: bottiglia in mano, versate finite, bicchiere e recipiente al posto
    let portata = null,
      versate = 0,
      bicchiereFuori = false,
      recipienteFuori = false,
      ghiaccio = false,
      freddo = false,
      guarnito = false,
      frutto = null;
    for (let j = 0; j < i; j++) {
      const q = passi[j];
      if (q.bott && (q.m === 'prendi_bassa' || q.m === 'prendi_sotto')) portata = q.indietro ? null : q.bott;
      if (q.versata !== undefined) versate = q.versata + 1;
      if (q.m.startsWith('bicchiere')) bicchiereFuori = true;
      if (q.m.startsWith('prendi_shaker') || q.m.startsWith('prendi_mixing')) recipienteFuori = true;
      if (q.m === 'ghiaccio') ghiaccio = true;
      if (q.m === 'raffredda') freddo = true;
      if (q.m === 'svuota') freddo = false;
      if (q.m.startsWith('guarnisce')) guarnito = true;
      if (q.frutto) frutto = q.frutto;
    }
    if (p.frutto) frutto = p.frutto;
    const k = Math.max(0, Math.min(1, (tl - p.s) / p.d));
    const g = cur.parti?.g;
    const posto = cur.recipiente ? POSTO_DX : POSTO;
    const rec = cur.recipiente && attrezzo(cur.recipiente);
    if (g) g.visible = bicchiereFuori;
    if (g && bicchiereFuori) qui(g, posto);
    if (rec && recipienteFuori) qui(rec, POSTO);
    // il mezzo agrume: colore e grandezza del frutto di adesso
    const agrume = attrezzo('agrume');
    if (agrume && frutto && FRUTTI[frutto]) {
      buccia?.color.set(FRUTTI[frutto][0]);
      agrume.scale.setScalar(FRUTTI[frutto][1]);
    }
    let mani = [null, null];
    let f = 0;
    if (p.m === 'cammina') {
      // camminando lungo il corridoio dietro il bancone
      const z = p.z0 + (p.z1 - p.z0) * k;
      const prima = [...passi.slice(0, i)].reverse().find(q => q.m !== 'cammina');
      const fr = prima
        ? quadro(prima.m, prima.indietro ? 0 : M[prima.m].quadri.length - 1)
        : quadro('riposo', 0);
      cammina(fr, BANCO.x, z, verso(0, p.z1 - p.z0), Math.abs(z - p.z0));
      mani = fr.mani;
    } else {
      const n = M[p.m].quadri.length - 1;
      f = p.indietro ? n * (1 - k) : n * k;
      const fr = quadro(p.m, f);
      posa(fr, p.base);
      mani = fr.mani;
      if (!p.indietro) eventi(o.id + ':' + i, p.m, f, p.m === 'caffe' ? { x: 3.9, z: p.base.z } : POSTO);
      // il liquido sale mentre versa (nel bicchiere; con shaker o mixing glass si riempie filtrando)
      if (g) {
        const giro = M[p.m].eventi.find(e => e[1] === 'versa'),
          basta = M[p.m].eventi.find(e => e[1] === 'basta');
        let liv = cur.recipiente ? 0 : versate / Math.max(1, cur.seq.versate);
        if (!cur.recipiente && p.versata !== undefined && giro && basta) {
          const da = p.m === 'dosa' ? 44 : giro[0],
            a = p.m === 'dosa' ? 50 : basta[0];
          liv = (versate + Math.max(0, Math.min(1, (f - da) / (a - da)))) / Math.max(1, cur.seq.versate);
        }
        if (cur.recipiente && p.m === 'filtra' && giro && basta)
          liv = Math.max(0, Math.min(1, (f - giro[0]) / (basta[0] - giro[0])));
        livelloLiquido(cur.parti.liquido, liv);
        if (p.m.startsWith('guarnisce') && f >= 32) guarnito = true;
      }
      if (p.m === 'raffredda' && f >= 42) freddo = true;
      if (p.m === 'svuota') freddo = f < 26;
      // in giro: lo shaker e il ghiaccio che gira nel mixing glass (e l'ultimo giro col cucchiaio)
      if (p.m === 'shaker') suono('shaker', POSTO, f > 20 && f < 66);
      suono(
        'mescola',
        POSTO,
        (p.m === 'mescola' && f > 20 && f < 62) || (p.m.startsWith('scorza') && f > 62 && f < 86)
      );
      // il versare: un suono solo, lungo quanto la versata (prima durava 2,7 s e si accavallava: sembrava doppio)
      suono('versa', POSTO, !p.indietro && tratti(M[p.m].eventi).some(([a, b]) => f >= a && f < b));
      // sul tagliere il mezzo agrume si vede dall'inizio del taglio
      if (p.m.startsWith('taglia') && agrume) agrume.visible = true;
    }
    if (g) {
      for (const e of cur.parti.ghiacci) e.visible = ghiaccio || p.m === 'ghiaccio';
      for (const e of cur.parti.guarnizioni) e.visible = guarnito;
      if (cur.parti.fresco) cur.parti.fresco.visible = freddo;
    }
    // le cose in mano (dx, sx)
    ['dx', 'sx'].forEach((lato, j) => {
      const cosa = mani[j];
      if (!cosa) return;
      if (cosa.startsWith('bottiglia')) inMano(bottiglia(p.bott || portata), lato, cosa);
      else if (cosa === 'bicchiere') inMano(g, lato, 'bicchiere');
      else if (cosa === 'recipiente') inMano(rec, lato, cur.recipiente);
      else if (cosa === 'guarnizione') {
        const gu = cur.parti?.guarnizioni[0];
        if (gu) inMano(gu, lato, 'guarnizione');
      } else if (cosa === 'panno') inMano(panno, lato, 'panno');
      else inMano(attrezzo(cosa), lato, cosa);
    });
    // spremendo: il mezzo agrume sta nella coppa dello spremiagrumi (da quando la sinistra ce lo mette)
    const spr = attrezzo('spremino');
    if (p.m === 'spreme' && f >= 24 && f < 76 && agrume && spr) {
      agrume.position.copy(spr.position);
      agrume.quaternion.copy(spr.quaternion);
      agrume.visible = true;
    }
    // la guarnizione in mano sta nel gruppo del bicchiere: quando torna sul bordo si rimette al suo posto
    if (cur.parti && !mani.includes('guarnizione'))
      cur.parti.guarnizioni.forEach((u, n) => {
        u.position.set(0.02 - n * 0.02, u.userData.alto ?? (u.userData.alto = u.position.y), 0.01);
        u.quaternion.setFromEuler(
          new THREE.Euler(
            u.name.startsWith('fetta') ? Math.PI / 2 : 0,
            0,
            u.name.startsWith('fetta') ? 0.4 : 0
          )
        );
      });
    // la bottiglia portata in giro camminando (tra presa e rimessa)
    if (p.m === 'cammina' && portata && !mani[0]) inMano(bottiglia(portata), 'dx', 'bottiglia');
  }

  return {
    update,
    mostraTasto: qui => menu.mostraTasto(qui),
    consegnaTra: () => 1.2
  };
}
