// Barman della sala poker (docs/poker.md, «Bar» e «Mosse del barman»). Il personaggio del club vestito da barman
// (camicia bianca, gilet nero, papillon: pezzi barman_gilet e barman_papillon di models/sala-poker.glb) fa i gesti
// fatti in Blender (classico elegante, scelta del proprietario: blender/barman_mosse.py → models/barman-mosse.json),
// una bevanda alla volta, quello che si ordina col tasto «Chiedi al barman» (menu in barman-menu.js e ../bar-menu.js).
// La sequenza dei gesti (bar-menu.js, sequenza) è la stessa per server e telefono: ogni telefono calcola dalla fila
// del server (server/club/club-bar.js) e dall'ora del server gli stessi gesti negli stessi momenti. Prende il
// bicchiere, lo shaker o il mixing glass, il ghiaccio con la paletta; va alle bottiglie (in alto con la scaletta
// d'ottone), versa o dosa col jigger e le rimette; shakera o mescola, filtra, guarnisce; poi porta il bicchiere: al
// bancone lo appoggia sporgendosi davanti allo sgabello, al tavolo toglie il bicchiere di prima dal portabicchieri e ci
// mette il nuovo, in piedi te lo porge (evento binottoland-bar, lo prende macchinette.js come la cola). I bicchieri ai
// posti restano (posati nello stato del bar, mezz'ora) e si bevono a sorsi da seduti (tasto «Bevi»: il bicchiere sale
// alla bocca, tutti lo vedono). Quando nessuno ordina asciuga un bicchiere col panno. Suoni del bar: suoni-bar.js.
import * as THREE from 'three';
import { makeCharacter } from '../personaggio/personaggio.js?v=af4667a8de';
import {
  BANCO,
  BEVANDA,
  FPS_MOSSE,
  SCALA_CASA,
  SORSO,
  bicchiereDi,
  boccaPosto,
  consegna,
  cronologia,
  postoBicchiere,
  sequenza
} from '../bar-menu.js?v=226d4b6ead';
import { creaMenuBar } from './barman-menu.js?v=6281cd497e';

let modello = null; // i pezzi della sala (bicchieri, liquidi, guarnizioni, ghiaccio, bottiglie): li mette sala-poker.js
export const barModello = pezzi => (modello = pezzi);

// ---------- il bicchiere di una bevanda (vuoto, pieno, col ghiaccio e le guarnizioni) ----------
function bicchiereDiBevanda(b, ghiaccio) {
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
  if (ghiaccio && modello.get('ghiaccio')) {
    const gh = modello.get('ghiaccio').clone();
    gh.position.set(0, 0.02, 0);
    gh.scale.setScalar(forma === 'highball' || forma === 'tazza_rame' ? 0.9 : 0.75);
    g.add(gh);
    ghiacci.push(gh);
  }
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
  return { g, liquido: l, ghiacci, guarnizioni, extra: [...ghiacci, ...guarnizioni] };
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
      parti.liquido.scale.y = Math.max(0.05, left / b.sorsi);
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
const SUONI = { tappo: 'tappo', ghiaccio: 'ghiaccio', macina: 'caffe' };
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
  const attrezzo = n => pezzi.get('attrezzo_' + n);
  for (const n of ['shaker', 'mixing', 'jigger', 'colino', 'cucchiaio', 'pestello', 'paletta'])
    ricorda(attrezzo(n));
  const panno = pezzi.get('panno_barman');
  const scala = pezzi.get('scala_bar');
  ricorda(panno);
  ricorda(scala);
  const chiusa = scala ? scala.rotation.z : 0;
  const bottiglia = n => {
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
    pq = new THREE.Quaternion(),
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
  const verso = (dx, dz) => Math.atan2(-dx, -dz); // giro per guardare nella direzione (dx, dz)

  // ---------- i bicchieri appoggiati ai posti (bancone e tavolo), e i sorsi ----------
  const posati = new Map(); // posto → { id, parti, b, ts }
  let mano1 = null; // il bicchiere di prima, nella sinistra mentre lo porta via: { chi, g }
  function primaDi(o, lista) {
    let v = null;
    for (const p of lista) if (p.posto === o.d.posto && p.id < o.id && !(v?.id > p.id)) v = p;
    return v;
  }
  const lv = new THREE.Vector3();
  function posatiQui(s, fila, adesso, o) {
    const lista = [
      ...(s?.posati || []),
      ...fila
        .filter(x => x.d?.posto && adesso >= x.consegna)
        .map(x => ({
          id: x.id,
          k: x.k,
          g: x.g,
          u: x.u,
          posto: x.d.posto,
          r: BEVANDA.get(x.k)?.sorsi ?? 4,
          ts: 0
        }))
    ];
    const voluti = new Map();
    for (const p of lista) if (!(voluti.get(p.posto)?.id >= p.id)) voluti.set(p.posto, p);
    // l'ordine in consegna al tavolo: il bicchiere di prima passa nella sinistra finché il barman torna al banco
    const preso = o?.d?.posto && o.d.posto[0] === 't' && adesso >= o.arriva + (16 / FPS_MOSSE) * 1000;
    const vecchio = preso ? primaDi(o, lista) : null;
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
      v.parti.liquido.scale.y = Math.max(0.04, pieno);
      v.parti.liquido.visible = p.r > 0;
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
      v.parti.g.visible = !(preso && vecchio?.id === p.id && o.d.posto === posto);
    }
    for (const [posto, v] of posati)
      if (!voluti.has(posto)) {
        v.parti.g.removeFromParent();
        posati.delete(posto);
      }
    const chi = preso && adesso < o.fine && vecchio ? 'c' + vecchio.id : null;
    if (mano1?.chi !== chi) {
      mano1?.g.removeFromParent();
      mano1 = null;
      const b = chi && BEVANDA.get(vecchio.k);
      const parti = b && bicchiereDiBevanda(b, vecchio.g);
      if (parti) {
        parti.liquido.scale.y = 0.04;
        for (const e of parti.extra) e.visible = false;
        root.add(parti.g);
        mano1 = { chi, g: parti.g };
      }
    }
    return voluti;
  }

  // ---------- l'ordine che si sta preparando: il suo bicchiere ----------
  let corrente = null; // { id, parti, b, seq, recipiente }
  function ordineCorrente(o) {
    if (corrente?.id === o.id) return corrente;
    if (corrente) corrente.parti?.g.removeFromParent();
    const b = BEVANDA.get(o.k);
    const parti = b && bicchiereDiBevanda(b, o.g);
    if (parti) {
      root.add(parti.g);
      parti.g.visible = false;
    }
    const seq = b ? sequenza(b, o.g) : { passi: [], durata: 0 };
    const recipiente = b?.tipo === 'shake' ? 'shaker' : b?.tipo === 'mescola' ? 'mixing' : null;
    corrente = { id: o.id, parti, b, seq, recipiente };
    return corrente;
  }
  function fineOrdine() {
    if (corrente) corrente.parti?.g.removeFromParent();
    corrente = null;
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
  // info: pos (dove sono io, coordinate della stanza) e seduto
  function update(dt, t, info = {}) {
    const s = app.bar?.();
    const adesso = Date.now() + (s ? s.ora - s.qui : 0);
    const fila = s ? cronologia(s.ordini || []) : [];
    const io = String(app.me?.()?.id ?? '');
    // il mio bicchiere arriva in mano quando il barman me lo porge (in piedi; al bancone e al tavolo resta al posto)
    for (const o of fila)
      if (o.u === io && adesso >= o.consegna && o.id > ultimo && !ricevuti.has(o.id)) {
        ricevuti.add(o.id);
        ultimo = o.id;
        localStorage.setItem('bar-ricevuto', String(o.id));
        if (!o.d?.posto)
          window.dispatchEvent(
            new CustomEvent('binottoland-bar', { detail: { id: 'bar-' + o.k + (o.g ? '-g' : '') } })
          );
      }
    const o = fila.find(x => adesso >= x.start && adesso < x.fine);
    const voluti = posatiQui(s, fila, adesso, o);
    // «Bevi»: seduto al posto dove c'è il mio bicchiere, con ancora da bere
    const mio = info.seduto && info.pos ? voluti.get(consegna(info.pos).posto) : null;
    menu.bevi(
      mio && mio.u === io && mio.r > 0 ? '🍸 Bevi · ' + (BEVANDA.get(mio.k)?.nome || '') + ' (F)' : ''
    );
    if (!M || !preparaPerni()) return;
    // tutto al suo posto, poi si sposta solo quello che serve adesso
    for (const ob of riposo.keys()) if (ob !== scala) aRiposo(ob);
    if (asciuga) asciuga.g.visible = false;
    let scalaZ = SCALA_CASA,
      apertura = 0;
    if (!o) {
      fineOrdine();
      // libero: dietro il bancone asciuga un bicchiere col panno
      const n = M.asciuga.quadri.length - 1;
      const fr = quadro('asciuga', (t * FPS_MOSSE) % n);
      posa(fr, BANCO_BASE);
      if (asciuga) inMano(asciuga.g, 'sx', 'bicchiere');
      inMano(panno, 'dx', 'panno');
      metti(scala, scalaZ, apertura);
      return;
    }
    const cur = ordineCorrente(o);
    const g = cur.parti?.g;
    if (adesso < o.pronto) {
      prepara(o, cur, (adesso - o.start) / 1000);
      return;
    }
    // ---- porta il bicchiere: cammina, lo appoggia (o lo porge), torna
    metti(scala, scalaZ, apertura);
    if (cur.recipiente) aRiposo(attrezzo(cur.recipiente));
    if (g) {
      g.visible = adesso < o.consegna;
      for (const e of cur.parti.extra) e.visible = true;
      cur.parti.liquido.scale.y = 1;
    }
    const via = o.via,
      lungo = via.slice(1).reduce((a, p, i) => a + Math.hypot(p.x - via[i].x, p.z - via[i].z), 0);
    const andata = o.arriva - o.pronto,
      dare = o.fine - o.arriva - andata;
    const punto = d => {
      let resto = Math.max(0, Math.min(lungo, d));
      for (let i = 1; i < via.length; i++) {
        const a = via[i - 1],
          b = via[i],
          l = Math.hypot(b.x - a.x, b.z - a.z);
        if (resto <= l || i === via.length - 1) {
          const k = l ? Math.min(1, resto / l) : 1;
          return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, dx: b.x - a.x, dz: b.z - a.z };
        }
        resto -= l;
      }
      return { x: via[0].x, z: via[0].z, dx: 0, dz: 1 };
    };
    if (adesso < o.arriva) {
      const d = ((adesso - o.pronto) / andata) * lungo,
        p = punto(d);
      cammina(quadro('porta', 0), p.x, p.z, verso(p.dx, p.dz), d);
      if (g) inMano(g, 'dx', 'bicchiere');
      return;
    }
    if (adesso < o.arriva + dare) {
      const f = ((adesso - o.arriva) / 1000) * FPS_MOSSE;
      const fine = via[via.length - 1],
        prima = via[via.length - 2] || via[0];
      if (o.d.banco) {
        posa(quadro('porge_bancone', f), { x: fine.x, z: fine.z, giro: 90 });
        if (g && adesso < o.consegna) inMano(g, 'dx', 'bicchiere');
      } else if (o.d.posto) {
        const giro = (verso(-1.075 - fine.x, 0.25 - fine.z) * 180) / Math.PI; // verso il centro del tavolo
        posa(quadro('appoggia_tavolo', f), { x: fine.x, z: fine.z, giro });
        if (g && adesso < o.consegna) inMano(g, 'dx', 'bicchiere');
        if (mano1) inMano(mano1.g, 'sx', 'vecchio');
      } else {
        // in piedi: si gira verso di te e te lo porge
        posa(quadro('porta', 0), {
          x: fine.x,
          z: fine.z,
          giro: (verso(fine.x - prima.x, fine.z - prima.z) * 180) / Math.PI
        });
        if (g && adesso < o.consegna) inMano(g, 'dx', 'bicchiere');
      }
      return;
    }
    // ritorno al banco (col bicchiere vecchio in mano, se c'era)
    const d = lungo - ((adesso - o.arriva - dare) / andata) * lungo,
      p = punto(d);
    cammina(quadro(mano1 ? 'porta_vecchio' : 'riposo', 0), p.x, p.z, verso(-p.dx, -p.dz), d);
    if (mano1) inMano(mano1.g, 'sx', 'vecchio');
  }

  // la scala: lungo il mobile (z della stanza) e aperta da 0 (chiusa) a 1 (appoggiata)
  function metti(s, z, apertura) {
    if (!s) return;
    s.position.z = z;
    s.rotation.z = chiusa * (1 - apertura);
  }

  // ---------- la preparazione: il passo della sequenza adesso ----------
  function prepara(o, cur, tl) {
    const { passi } = cur.seq;
    let i = passi.findIndex(p => tl >= p.s && tl < p.s + p.d);
    if (i < 0) i = passi.length - 1;
    const p = passi[i];
    // stato delle cose fino a qui: scala, bottiglia in mano, versate finite, bicchiere e recipiente al posto
    let scalaZ = SCALA_CASA,
      portata = null,
      versate = 0,
      bicchiereFuori = false,
      recipienteFuori = false,
      ghiaccio = false,
      guarnito = false;
    for (let j = 0; j < i; j++) {
      const q = passi[j];
      if (q.m === 'spingi') scalaZ = q.z1;
      if (q.m.startsWith('sali_')) scalaZ = q.base.z;
      if (q.bott && (q.m === 'prendi_bassa' || q.m.startsWith('sali_'))) portata = q.indietro ? null : q.bott;
      if (q.versata !== undefined) versate = q.versata + 1;
      if (q.m.startsWith('bicchiere')) bicchiereFuori = true;
      if (q.m.startsWith('prendi_shaker') || q.m.startsWith('prendi_mixing')) recipienteFuori = true;
      if (q.m === 'ghiaccio') ghiaccio = true;
      if (q.m.startsWith('guarnisce')) guarnito = true;
    }
    const k = Math.max(0, Math.min(1, (tl - p.s) / p.d));
    const g = cur.parti?.g;
    const posto = cur.recipiente ? POSTO_DX : POSTO;
    const rec = cur.recipiente && attrezzo(cur.recipiente);
    if (g) g.visible = bicchiereFuori;
    if (g && bicchiereFuori) qui(g, posto);
    if (rec && recipienteFuori) qui(rec, POSTO);
    let apertura = 0;
    let mani = [null, null];
    if (p.m === 'cammina' || p.m === 'spingi') {
      // camminando lungo il corridoio dietro il bancone; con la scala la spinge con sé
      const z = p.z0 + (p.z1 - p.z0) * k;
      const prima = [...passi.slice(0, i)].reverse().find(q => q.m !== 'cammina' && q.m !== 'spingi');
      const fr = prima
        ? quadro(prima.m, prima.indietro ? 0 : M[prima.m].quadri.length - 1)
        : quadro('riposo', 0);
      cammina(fr, BANCO.x, z, verso(0, p.z1 - p.z0), Math.abs(z - p.z0));
      if (p.m === 'spingi') scalaZ = z;
      mani = fr.mani;
    } else {
      const n = M[p.m].quadri.length - 1;
      const f = p.indietro ? n * (1 - k) : n * k;
      const fr = quadro(p.m, f);
      posa(fr, p.base);
      mani = fr.mani;
      if (fr.scala) {
        const gb = (p.base.giro * Math.PI) / 180;
        scalaZ = p.base.z - Math.sin(gb) * fr.scala[0];
        apertura = fr.scala[1];
      }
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
        cur.parti.liquido.scale.y = Math.max(0.02, liv);
        cur.parti.liquido.visible = liv > 0.02;
        if (p.m.startsWith('guarnisce') && f >= 32) guarnito = true;
      }
      // in giro: lo shaker e il ghiaccio che gira nel mixing glass
      if (p.m === 'shaker') suono('shaker', POSTO, f > 20 && f < 66);
      if (p.m === 'mescola') suono('mescola', POSTO, f > 20 && f < 62);
      // il versare: un suono solo, lungo quanto la versata (prima durava 2,7 s e si accavallava: sembrava doppio)
      suono('versa', POSTO, !p.indietro && tratti(M[p.m].eventi).some(([a, b]) => f >= a && f < b));
    }
    if (g) {
      for (const e of cur.parti.ghiacci) e.visible = ghiaccio || p.m === 'ghiaccio';
      for (const e of cur.parti.guarnizioni) e.visible = guarnito;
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
    if ((p.m === 'cammina' || p.m === 'spingi') && portata && !mani[0])
      inMano(bottiglia(portata), 'dx', 'bottiglia');
    metti(scala, scalaZ, apertura);
  }

  return {
    update,
    mostraTasto: qui => menu.mostraTasto(qui),
    consegnaTra: () => 1.2
  };
}
