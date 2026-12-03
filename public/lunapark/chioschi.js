// Lunapark, tappa 6: i chioschi del cibo (docs/lunapark.md, «Chioschi del cibo e giochi a premio»).
// Scelte del proprietario (29 novembre): si compra al banco col tasto (E), 1 BTN (lo paga l'app: lunapark-buy →
// wallet-pay); si vede preparare (circa 8 s, gli amici lo vedono); poi il cibo è in mano e si mangia a morsi con F
// (o il tasto sul telefono), il braccio sale alla bocca come nella Lobby; al banco una persona alla volta.
// Ogni chiosco: davanti verso +z del modello (in Blender -Y), cliente a 0,9 m dal banco. In Blender (x, y, z) diventa
// (x, z, -y) nel chiosco.
import * as THREE from 'three';
import { now as serverNow } from './orologio.js?v=aaca812a4e'; // ora del server (analisi Fable, area 12, M10)
import { sorgente, registraProva } from './sorgenti.js?v=6b7424c388';
// morsi e sorsi con gli stessi suoni delle macchinette della Lobby (richiesta del proprietario)
import { vendingSounds } from '../personaggio/suoni-monete.js?v=24a44645d8';

const HELD_SCALE = 1; // il cibo è già fatto a misura del personaggio a blocchi
const NEAR = 1.4; // quanto vicino al punto del cliente per comprare

// ---------- i modelli fatti nel codice ----------
const mat = (color, rough = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
const M = {
  stecco: mat('#f1e6cf', 0.6),
  zucchero: mat('#ffb0d6', 1, { transparent: true, opacity: 0.93 }),
  cialda: mat('#d99a4d', 0.9),
  ciliegia: mat('#c8050d', 0.3)
};
// ---------- crêpe e waffle ----------
const CR = {
  impasto: new THREE.Color('#f3e3b5'),
  dorata: new THREE.Color('#dc9f52'),
  crema: mat('#4a2414', 0.5),
  tovagliolo: mat('#f7f4ee', 0.95),
  zucchero: mat('#ffffff', 0.9),
  ferro: mat('#2b2b2e', 0.55, { metalness: 0.6 })
};
// spicchio di cerchio (raggio r, angolo a) steso in piano, spesso d
function spicchio(r, a, d, m) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.absarc(0, 0, r, 0, a, false);
  s.lineTo(0, 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 20 });
  geo.rotateX(-Math.PI / 2); // in piano, spessore verso l'alto
  return new THREE.Mesh(geo, m);
}
// la crêpe piegata a triangolo, in un tovagliolo di carta, tenuta in piedi
function crepe() {
  const group = new THREE.Group();
  const pasta = mat(CR.dorata, 0.8);
  const tri = new THREE.Group();
  const p = spicchio(0.17, Math.PI / 2, 0.022, pasta);
  const c = spicchio(0.15, Math.PI / 2, 0.006, CR.crema);
  c.position.y = 0.022;
  tri.add(p, c);
  // in piedi, con la punta in basso nel tovagliolo
  tri.rotation.set(Math.PI / 2, 0, (3 * Math.PI) / 4);
  tri.position.set(0, 0.04, 0.011);
  const tov = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.1, 4, 1, true), CR.tovagliolo);
  tov.rotation.x = Math.PI;
  tov.position.y = 0.05;
  group.add(tri, tov);
  return { group, tri, mangia: tri };
}
// il waffle a griglia, con lo zucchero a velo, in un tovagliolo
function waffleGeo(m) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.015, 0.15), m);
  g.add(base);
  for (let i = -2; i <= 2; i++)
    for (const rot of [0, 1]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(rot ? 0.15 : 0.012, 0.012, rot ? 0.012 : 0.15), m);
      if (rot) b.position.set(0, 0.012, i * 0.032);
      else b.position.set(i * 0.032, 0.012, 0);
      g.add(b);
    }
  return g;
}
function waffle() {
  const group = new THREE.Group();
  const w = waffleGeo(mat(CR.dorata, 0.85));
  const zuc = new THREE.Group();
  for (let i = 0; i < 26; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.004, 4, 3), CR.zucchero);
    d.position.set((Math.random() - 0.5) * 0.14, 0.02, (Math.random() - 0.5) * 0.14);
    zuc.add(d);
  }
  w.add(zuc);
  // in piedi, tenuto per un angolo nel tovagliolo
  w.rotation.set(Math.PI / 2, 0, Math.PI / 4);
  w.position.y = 0.1;
  const tov = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.08, 4, 1, true), CR.tovagliolo);
  tov.rotation.x = Math.PI;
  tov.position.y = 0.04;
  group.add(w, tov);
  return { group, w, zuc, mangia: w };
}
// sulla piastra: l'impasto che si allarga e si dora, la crema, poi si piega (mezzo, poi un quarto)
function crepePiastra() {
  const group = new THREE.Group();
  const pasta = mat(CR.impasto.clone(), 0.85);
  const disco = spicchio(0.2, Math.PI * 2, 0.004, pasta);
  const mezzo = spicchio(0.2, Math.PI, 0.008, pasta);
  const quarto = spicchio(0.2, Math.PI / 2, 0.016, pasta);
  const crema = spicchio(0.17, Math.PI * 2, 0.002, CR.crema);
  crema.position.y = 0.004;
  group.add(disco, mezzo, quarto, crema);
  return { group, pasta, disco, mezzo, quarto, crema };
}
// sulla piastra dei waffle: il coperchio che si chiude, l'impasto che cuoce, si riapre col waffle dorato
function wafflePiastra() {
  const group = new THREE.Group();
  const pasta = mat(CR.impasto.clone(), 0.85);
  const w = waffleGeo(pasta);
  const zuc = new THREE.Group();
  for (let i = 0; i < 26; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.004, 4, 3), CR.zucchero);
    d.position.set((Math.random() - 0.5) * 0.14, 0.022, (Math.random() - 0.5) * 0.14);
    zuc.add(d);
  }
  w.add(zuc);
  // coperchio: cerniera dietro (verso -z), si apre girando attorno a x
  const cerniera = new THREE.Group();
  cerniera.position.set(0, 0.02, -0.12);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.24), CR.ferro);
  lid.position.set(0, 0.015, 0.12);
  const manico = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.06), CR.ferro);
  manico.position.set(0, 0.015, 0.27);
  cerniera.add(lid, manico);
  group.add(w, cerniera);
  return { group, pasta, w, zuc, cerniera };
}

// ---------- granite e bibite ----------
// gusti delle tre macchine (colori dal modello, granita_0…2): fragola, menta-blu, limone; le lattine del frigo
const GRANITE = ['#e0283c', '#2f7fe6', '#f5cf2a'].map(c => mat(c, 0.6));
const GR_X = [-0.6, 0, 0.6]; // dove sta la macchina di ogni gusto, sul banco
const LATTINE = ['#c8102e', '#1f5fbf', '#2e9e4a'].map(c => mat(c, 0.35, { metalness: 0.6 }));
const PLASTICA = mat('#ffffff', 0.1, { transparent: true, opacity: 0.28 });
const ALLU = mat('#d9dde2', 0.3, { metalness: 0.9 });
// il bicchiere di granita: plastica trasparente, la granita dentro, coperchio a cupola e cannuccia del colore
function granita(g = '0') {
  const group = new THREE.Group();
  const gusto = +g[0] % 3 || 0;
  const bic = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.036, 0.13, 16, 1, true), PLASTICA);
  bic.position.y = 0.065;
  const dentro = new THREE.Group(); // si alza e si abbassa col livello (scala in y dal fondo)
  const gr = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.034, 0.12, 16), GRANITE[gusto]);
  gr.position.y = 0.06;
  dentro.add(gr);
  const cupola = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), PLASTICA);
  cupola.position.y = 0.13;
  const cann = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.22, 6), GRANITE[gusto]);
  cann.position.set(0.012, 0.16, 0);
  cann.rotation.z = -0.15;
  group.add(bic, dentro, cupola, cann);
  return { group, dentro, cupola, cann, gusto };
}
// la lattina (colore a caso: g)
function lattina(g = '0') {
  const group = new THREE.Group();
  const corpo = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.12, 16), LATTINE[+g[0] % 3 || 0]);
  corpo.position.y = 0.06;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.033, 0.008, 16), ALLU);
  top.position.y = 0.124;
  const fondo = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.03, 0.006, 16), ALLU);
  fondo.position.y = 0.003;
  group.add(corpo, top, fondo);
  return { group };
}
// sul banco: il bicchiere sotto il rubinetto della macchina del gusto, il getto, poi coperchio e cannuccia
function granitaBanco(g = '0') {
  const group = new THREE.Group();
  const it = granita(g);
  it.group.position.x = GR_X[it.gusto];
  const getto = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1, 6), GRANITE[it.gusto]);
  getto.position.set(GR_X[it.gusto], 0.17, 0);
  group.add(it.group, getto);
  return { group, it, getto };
}
// dal frigo: la lattina scivola fino al banco
function lattinaBanco(g = '0') {
  const group = new THREE.Group();
  const it = lattina(g);
  group.add(it.group);
  return { group, it };
}

// i sei gusti della vetrina (colori dal modello, gelato_0…5): crema, cioccolato, fragola, pistacchio, limone, puffo
const GUSTI = ['#fff2cc', '#734026', '#f2738c', '#8cd966', '#ffd933', '#99bfff'].map(c => mat(c, 0.75));
// il cono gelato: cialda, due palline (gusti: due cifre da 0 a 5) e la ciliegia
function gelato(gusti = '02') {
  const group = new THREE.Group();
  const cono = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.17, 12, 1, true), M.cialda);
  cono.rotation.x = Math.PI; // punta in giù
  cono.position.y = 0.085;
  const palla = i => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), GUSTI[+gusti[i] % 6] || GUSTI[0]);
    m.scale.y = 0.9;
    return m;
  };
  const p1 = palla(0);
  p1.position.y = 0.19;
  const p2 = palla(1);
  p2.position.y = 0.285;
  const cil = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), M.ciliegia);
  cil.position.y = 0.35;
  group.add(cono, p1, p2, cil);
  return { group, cono, p1, p2, cil };
}
// la nuvola di zucchero filato: tante palline morbide attorno alla cima del bastoncino
function nuvola() {
  const g = new THREE.Group();
  const geo = new THREE.IcosahedronGeometry(1, 2);
  const rnd = (a, b) => a + Math.random() * (b - a);
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(geo, M.zucchero);
    const a = (i / 14) * Math.PI * 2;
    const y = rnd(-0.07, 0.09);
    const r = 0.075 * Math.cos(y * 6);
    m.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    m.scale.setScalar(rnd(0.055, 0.075));
    g.add(m);
  }
  return g;
}
function zuccheroFilato() {
  const group = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.42, 6), M.stecco);
  stick.position.y = 0.21;
  const cloud = nuvola();
  cloud.position.y = 0.36;
  group.add(stick, cloud);
  return { group, cloud };
}

// ---------- i chioschi ----------
const CHIOSCHI = {
  zucchero: {
    obj: 'chiosco_zucchero',
    name: 'Zucchero filato',
    m: 'luna-zucchero',
    morsi: 5,
    prep: 8,
    vasca: new THREE.Vector3(0, 1.45, -0.7), // sopra la vasca, in coordinate del chiosco
    make: zuccheroFilato,
    // in preparazione: il bastoncino gira nella vasca e la nuvola cresce (k da 0 a 1)
    prepara(it, k, t) {
      it.cloud.scale.setScalar(0.08 + 0.92 * k);
      it.group.rotation.y = t * 9;
    },
    // a ogni morso la nuvola si rimpicciolisce
    morso(it, left, tot) {
      const f = left / tot;
      it.cloud.scale.setScalar(0.35 + 0.65 * f);
      it.cloud.position.y = 0.33 + 0.03 * f;
      it.cloud.visible = left > 0;
    }
  },
  // crêpe e waffle, stesso chiosco (scelte del proprietario): si sceglie al banco (E crêpe, F waffle), si cuoce sulla
  // piastra in 10 s con lo sfrigolio, 5 morsi. La crêpe sulla piastra tonda libera (a destra), il waffle sulla sua
  // piastra col coperchio.
  crepe: {
    obj: 'chiosco_crepes',
    name: 'Crêpe alla crema',
    short: 'Crêpe alla crema',
    m: 'luna-crepe',
    morsi: 5,
    prep: 10,
    sfrigolio: true,
    vasca: new THREE.Vector3(0.55, 1.226, -0.55),
    make: crepe,
    makePrep: crepePiastra,
    prepara(it, k) {
      const u = (a, b) => THREE.MathUtils.clamp((k - a) / (b - a), 0, 1);
      it.disco.visible = k < 0.75;
      it.disco.scale.setScalar(0.3 + 0.7 * u(0, 0.15));
      it.pasta.color.copy(CR.impasto).lerp(CR.dorata, u(0.15, 0.55));
      it.crema.visible = k >= 0.55 && k < 0.75;
      it.crema.scale.setScalar(0.2 + 0.8 * u(0.55, 0.7));
      it.mezzo.visible = k >= 0.75 && k < 0.87;
      it.quarto.visible = k >= 0.87;
    },
    morso(it, left, tot) {
      it.tri.scale.setScalar(0.45 + 0.55 * (left / tot));
      it.tri.visible = left > 0;
    }
  },
  waffle: {
    obj: 'chiosco_crepes',
    name: 'Waffle',
    short: 'Waffle',
    m: 'luna-waffle',
    morsi: 5,
    prep: 10,
    sfrigolio: true,
    vasca: new THREE.Vector3(1.0, 1.31, -0.54),
    make: waffle,
    makePrep: wafflePiastra,
    prepara(it, k) {
      const u = (a, b) => THREE.MathUtils.clamp((k - a) / (b - a), 0, 1);
      // aperto (girato all'indietro), si chiude, cuoce, si riapre
      const open = k < 0.1 ? 1 - u(0.02, 0.1) : u(0.85, 0.95);
      it.cerniera.rotation.x = -1.7 * open;
      it.w.visible = k > 0.02;
      it.pasta.color.copy(CR.impasto).lerp(CR.dorata, u(0.15, 0.85));
      it.zuc.visible = k > 0.96;
    },
    morso(it, left, tot) {
      const f = left / tot;
      it.w.scale.set(0.45 + 0.55 * f, 1, 0.45 + 0.55 * f);
      it.zuc.visible = left >= tot - 1;
      it.w.visible = left > 0;
    }
  },
  // granita e bibita, stesso chiosco (scelte del proprietario): E granita di un gusto a caso tra le tre macchine,
  // riempita sotto il rubinetto in 6 s, coperchio e cannuccia; F bibita in lattina dal frigo (2 s). 5 sorsi; la granita
  // bevuta tutta in meno di 3 s fa girare le stelline (il freddo alla testa), la bibita no.
  granita: {
    obj: 'chiosco_granite',
    name: 'Granita',
    short: 'Granita',
    m: 'luna-granita',
    morsi: 5,
    prep: 6,
    gelo: 3,
    bevi: true,
    gusti: () => String(Math.floor(Math.random() * 3)),
    vasca: new THREE.Vector3(0, 1.11, -0.32), // sul banco, davanti alle macchine (x secondo il gusto)
    rubinetti: true,
    make: granita,
    makePrep: granitaBanco,
    prepara(p, k) {
      const u = (a, b) => THREE.MathUtils.clamp((k - a) / (b - a), 0, 1);
      const fill = u(0.1, 0.75);
      p.it.dentro.scale.y = Math.max(0.001, fill);
      p.it.dentro.visible = fill > 0;
      // il getto dal rubinetto (a 19 cm dal banco) fino alla granita
      const top = 0.19;
      const bottom = 0.12 * fill;
      p.getto.visible = k > 0.08 && k < 0.76;
      p.getto.scale.y = top - bottom;
      p.getto.position.y = (top + bottom) / 2;
      p.it.cupola.visible = k > 0.8;
      p.it.cann.visible = k > 0.9;
    },
    morso(it, left, tot) {
      it.dentro.scale.y = Math.max(0.001, left / tot);
      it.dentro.visible = left > 0;
    }
  },
  bibita: {
    obj: 'chiosco_granite',
    name: 'Bibita',
    short: 'Bibita',
    m: 'luna-bibita',
    morsi: 5,
    prep: 2,
    bevi: true,
    gusti: () => String(Math.floor(Math.random() * 3)),
    vasca: new THREE.Vector3(1.0, 1.11, -0.3), // sul banco davanti al frigo
    make: lattina,
    makePrep: lattinaBanco,
    // dal frigo (in fondo, 1,15 m più indietro e più in basso) al banco, con un piccolo arco
    prepara(p, k) {
      const e = k * k * (3 - 2 * k);
      p.it.group.position.set(0, -0.11 * (1 - e) + Math.sin(e * Math.PI) * 0.12, -1.15 * (1 - e));
      p.it.group.visible = true;
    },
    morso() {}
  },
  // gelato (scelte del proprietario): due palline di gusti a caso, si prepara pallina dopo pallina (circa 6 s), 6 morsi;
  // tutto in meno di 3 s e girano le stelline, come per un colpo in testa (il freddo alla testa)
  gelati: {
    obj: 'chiosco_gelati',
    name: 'Gelato',
    m: 'luna-gelato',
    morsi: 6,
    prep: 6,
    gelo: 3,
    gusti: () => String(Math.floor(Math.random() * 6)) + String(Math.floor(Math.random() * 6)),
    vasca: new THREE.Vector3(0, 1.76, -0.43), // nel porta-cono sul bordo alto del vetro della vetrina
    supporto: true,
    make: gelato,
    // il cono compare, cade la prima pallina, poi la seconda, poi la ciliegia
    prepara(it, k) {
      const drop = (m, y, a, b) => {
        const u = THREE.MathUtils.clamp((k - a) / (b - a), 0, 1);
        m.visible = u > 0;
        m.position.y = y + (1 - u * u) * 0.35;
      };
      it.cono.visible = k > 0.02;
      drop(it.p1, 0.19, 0.15, 0.4);
      drop(it.p2, 0.285, 0.45, 0.7);
      drop(it.cil, 0.35, 0.78, 0.92);
    },
    // prima la ciliegia, poi le palline si consumano, per ultimo il cono
    morso(it, left) {
      it.cil.visible = left >= 6;
      it.p2.visible = left >= 4;
      it.p2.scale.setScalar(left >= 5 ? 1 : 0.65);
      it.p1.visible = left >= 2;
      it.p1.scale.setScalar(left >= 3 ? 1 : 0.65);
      it.cono.visible = left >= 1;
      it.cono.scale.set(1, left >= 2 ? 1 : 0.55, 1);
    }
  }
};

export function makeChioschi({ park, buy, notice, audio, soundOk }) {
  const list = [];
  for (const [id, k] of Object.entries(CHIOSCHI)) {
    const o = park.getObjectByName(k.obj);
    if (!o) continue;
    o.updateWorldMatrix(true, false);
    const at = p => p.clone().applyMatrix4(o.matrixWorld);
    const c = { id, k, o, cliente: at(new THREE.Vector3(0, 0, 0.9)), vasca: at(k.vasca), prep: null };
    // porta-cono cromato: un anello su un piedino, appoggiato sul vetro
    if (k.supporto) {
      const cromo = mat('#d8dde2', 0.25, { metalness: 0.9 });
      const g = new THREE.Group();
      // l'anello stringe il cono a 12 cm dalla punta; il piedino scende fino al vetro (8 cm sotto la punta)
      const anello = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.005, 6, 16), cromo);
      anello.rotation.x = Math.PI / 2;
      anello.position.y = 0.12;
      const asta = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.2, 6), cromo);
      asta.position.set(0.042, 0.02, 0);
      const piede = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.01, 14), cromo);
      piede.position.set(0.042, -0.08, 0);
      g.add(asta);
      g.add(anello, piede);
      g.position.copy(c.vasca);
      park.parent?.add(g);
    }
    // rubinetti cromati sotto le tre macchine delle granite (il getto parte da qui)
    if (k.rubinetti) {
      const cromo = mat('#d8dde2', 0.25, { metalness: 0.9 });
      for (const x of GR_X) {
        const r = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.05, 10), cromo);
        r.position.copy(at(new THREE.Vector3(x, 1.325, -0.44)));
        park.parent?.add(r);
      }
    }
    list.push(c);
  }
  if (!list.length) return null;
  const byId = new Map(list.map(c => [c.id, c]));
  // io: libero, prepara (al banco, pronto all'ora «pronto»), pronto (aspetta che lo prendi), mano (morsi rimasti)
  const s = { stato: 'libero', banco: null, pronto: 0, morsi: 0, held: null };
  const tmp = new THREE.Vector3();
  const hand = new THREE.Vector3();
  const q = new THREE.Quaternion();

  // ---------- suoni (sintetici, alla loro sorgente) ----------
  function ctx() {
    const a = audio?.();
    return a?.state === 'running' && soundOk?.() ? a : null;
  }
  // motore unico dei suoni del parco (sorgenti.js)
  function panner(a, p) {
    return sorgente(a, 'chiosco', p);
  }
  let noise = null;
  function noiseBuf(a) {
    if (!noise) {
      noise = a.createBuffer(1, a.sampleRate, a.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return noise;
  }
  // il ronzio della macchina mentre prepara (si ferma da solo dopo «sec» secondi); sulla piastra lo sfrigolio
  // prova d'ascolto (pagina di ascolto locale): la macchina che prepara, con lo sfrigolio della piastra
  registraProva('chiosco', () => list[0] && ronzio(list[0].vasca, 3, true)); // il primo chiosco
  function ronzio(p, sec, sfrigolio = false) {
    const a = ctx();
    if (!a || sec <= 0) return;
    const out = panner(a, p);
    if (sfrigolio) {
      const t0 = a.currentTime;
      const n = a.createBufferSource();
      n.buffer = noiseBuf(a);
      n.loop = true;
      const hp = a.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 3200;
      const g = a.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.045, t0 + 0.3);
      g.gain.setValueAtTime(0.045, t0 + Math.max(0.4, sec - 0.5));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + sec);
      // scoppiettii: il volume che trema a caso
      for (let x = 0.4; x < sec - 0.5; x += 0.07 + Math.random() * 0.12)
        g.gain.setValueAtTime(0.02 + Math.random() * 0.05, t0 + x);
      n.connect(hp).connect(g).connect(out);
      n.start(t0);
      n.stop(t0 + sec + 0.05);
      return;
    }
    const o = a.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = 118;
    const f = a.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 420;
    const g = a.createGain();
    const t0 = a.currentTime;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.05, t0 + 0.4);
    g.gain.setValueAtTime(0.05, t0 + Math.max(0.5, sec - 0.4));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + sec);
    o.connect(f).connect(g).connect(out);
    o.start(t0);
    o.stop(t0 + sec + 0.05);
    // il fruscio dello zucchero che vola
    const n = a.createBufferSource();
    n.buffer = noiseBuf(a);
    n.loop = true;
    const bp = a.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2600;
    bp.Q.value = 0.8;
    const ng = a.createGain();
    ng.gain.setValueAtTime(0.0001, t0);
    ng.gain.exponentialRampToValueAtTime(0.02, t0 + 0.6);
    ng.gain.setValueAtTime(0.02, t0 + Math.max(0.7, sec - 0.4));
    ng.gain.exponentialRampToValueAtTime(0.0001, t0 + sec);
    n.connect(bp).connect(ng).connect(out);
    n.start(t0);
    n.stop(t0 + sec + 0.05);
  }
  const lobbySound = vendingSounds(ctx);
  function suono(kind, p) {
    const a = ctx();
    if (!a) return;
    // morsi e sorsi: i suoni della Lobby (tuoi, o degli amici vicini)
    if (kind === 'morso' || kind === 'sorso') {
      const l = a.listener;
      const lx = l.positionX?.value ?? 0;
      const lz = l.positionZ?.value ?? 0;
      if (Math.hypot(p.x - lx, p.z - lz) < 8) lobbySound(kind);
      return;
    }
    const out = panner(a, p);
    const t0 = a.currentTime;
    if (kind === 'pronto') {
      // un «din» di campanello
      for (const [hz, d] of [
        [1320, 0],
        [1760, 0.12]
      ]) {
        const o = a.createOscillator();
        const g = a.createGain();
        o.type = 'sine';
        o.frequency.value = hz;
        g.gain.setValueAtTime(0.0001, t0 + d);
        g.gain.exponentialRampToValueAtTime(0.12, t0 + d + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.6);
        o.connect(g).connect(out);
        o.start(t0 + d);
        o.stop(t0 + d + 0.65);
      }
    }
  }

  // ---------- chi sta comprando (tu o un amico): il cibo che si prepara sul banco ----------
  function showPrep(c, pronto, t, gusto = '') {
    const k = c.k;
    if (c.prep && c.prepGusto !== gusto) {
      c.prep.group.removeFromParent();
      c.prep = null;
    }
    if (!c.prep) {
      c.prep = (k.makePrep || k.make)(gusto || undefined);
      c.prepGusto = gusto;
      c.prep.group.position.copy(c.vasca);
      c.prep.group.quaternion.copy(c.o.getWorldQuaternion(q));
      park.parent?.add(c.prep.group);
    }
    const left = (pronto - serverNow()) / 1000;
    k.prepara(c.prep, THREE.MathUtils.clamp(1 - left / k.prep, 0, 1), t);
    c.prep.group.visible = true;
  }
  function hidePrep(c) {
    if (c.prep) c.prep.group.visible = false;
  }
  // il banco è occupato da un amico? (un chiosco può fare più cose: crêpe e waffle stanno allo stesso banco)
  function busyBy(c, peers) {
    for (const p of peers.values()) if (byId.get(p.goal?.banco)?.o === c.o) return p;
    return null;
  }
  // tu stai comprando a questo banco (anche l'altra cosa dello stesso chiosco)?
  const mine = c => s.banco && byId.get(s.banco)?.o === c.o;
  // il cibo segue la mano destra del personaggio (come nella Lobby)
  function toHand(person, group) {
    const el = person.ch.elbows[0];
    el.updateWorldMatrix(true, false);
    hand.set(0, -0.3, 0.12);
    el.localToWorld(hand);
    group.position.set(hand.x, hand.y - 0.1, hand.z);
    person.root.getWorldQuaternion(q);
    group.quaternion.copy(q);
    group.visible = person.root.visible;
  }
  // il tasto per comprare una cosa di un chiosco
  function buyAct(c, peers) {
    return {
      label: (c.k.short || 'Compra ' + c.k.name) + ' · 1 BTN',
      act: async () => {
        if (s.stato !== 'libero' || busyBy(c, peers)) return;
        if (!(await buy(c.k.m))) return;
        s.stato = 'prepara';
        s.banco = c.id;
        s.gusto = c.k.gusti?.() || '';
        s.pronto = serverNow() + c.k.prep * 1000;
        ronzio(c.vasca, c.k.prep, c.k.sfrigolio);
      }
    };
  }
  function dropHeld() {
    if (s.held) s.held.group.removeFromParent();
    s.held = null;
  }
  function prendi(c) {
    s.stato = 'mano';
    s.morsi = c.k.morsi;
    s.firstBite = 0;
    s.held = c.k.make(s.gusto || undefined);
    s.held.group.scale.setScalar(HELD_SCALE);
    park.parent?.add(s.held.group);
    hidePrep(c);
    s.banco = null;
  }

  return {
    id: 'chioschi',
    riding: () => false,
    allowed: () => null,
    ground: () => null,
    holding: () => s.stato === 'mano',
    // E: al banco (la prima cosa del chiosco; la seconda, se c'è, col tasto F)
    action(pos, peers) {
      for (const c of list) {
        if (Math.hypot(pos.x - c.cliente.x, pos.z - c.cliente.z) > NEAR) continue;
        if (mine(c)) {
          const m = byId.get(s.banco);
          if (s.stato === 'prepara')
            return { label: m.k.name + ' in preparazione… ' + Math.max(0, Math.ceil((s.pronto - serverNow()) / 1000)) + ' s', act: null };
          if (s.stato === 'pronto') return { label: 'Prendi · ' + m.k.name, act: () => prendi(m) };
        }
        const other = busyBy(c, peers);
        if (other) return { label: 'Aspetta: ' + (other.name || 'un amico') + ' sta comprando', act: null };
        if (s.stato === 'mano') return { label: 'Prima finisci quello che hai in mano', act: null };
        if (s.stato !== 'libero') return null;
        return buyAct(c, peers);
      }
      return null;
    },
    // F: un morso; al banco, senza niente in mano, la seconda cosa del chiosco (il waffle)
    action2(pos, peers) {
      if (s.stato === 'libero' && pos)
        for (const c of list) {
          if (Math.hypot(pos.x - c.cliente.x, pos.z - c.cliente.z) > NEAR) continue;
          const second = list.find(x => x.o === c.o && x !== c);
          if (!second || list.indexOf(second) < list.indexOf(c) || busyBy(c, peers)) return null;
          return buyAct(second, peers);
        }
      if (s.stato !== 'mano' || !s.held) return null;
      const k = CHIOSCHI[s.heldId] || Object.values(CHIOSCHI)[0];
      return {
        label: (k.bevi ? 'Bevi · ' : 'Mangia · ') + k.name,
        act: () => {
          if (s.stato !== 'mano' || s.morsi <= 0) return;
          s.morsi--;
          if (!s.firstBite) s.firstBite = performance.now();
          k.morso(s.held, s.morsi, k.morsi);
          if (s.me) suono(k.bevi ? 'sorso' : 'morso', s.me.root.position);
          if (s.me) (s.me.ch.fx ||= { crouch: 0, guard: 0, punch: 9, starsUntil: 0 }).bite = 0;
          // il freddo alla testa: tutto il gelato in meno di 3 s e girano le stelline (anche per gli amici: brr)
          if (s.morsi <= 0 && k.gelo && performance.now() - s.firstBite < k.gelo * 1000 && s.me) {
            (s.me.ch.fx ||= { crouch: 0, guard: 0, punch: 9, starsUntil: 0 }).starsUntil = s.t + 2.6;
            s.brr = (s.brr || 0) + 1;
            notice?.('Brrr! Il freddo alla testa: troppo in fretta');
          }
          if (s.morsi <= 0) {
            const g = s.held;
            setTimeout(() => g.group.removeFromParent(), 450);
            s.held = null;
            s.stato = 'libero';
          }
        }
      };
    },
    pose() {
      const g = s.gusto ? { gusto: s.gusto } : {};
      const b = s.brr ? { brr: s.brr } : {};
      if (s.stato === 'prepara' || s.stato === 'pronto') return { banco: s.banco, pronto: s.pronto, ...g, ...b };
      if (s.stato === 'mano') return { cibo: s.heldId, morsi: s.morsi, ...g, ...b };
      return b;
    },
    // me: il tuo personaggio (per la mano); peers: gli amici (il loro cibo e il banco occupato)
    update(t, dt, pos, peers, me) {
      s.me = me;
      s.t = t;
      const now = serverNow();
      // il mio: pronto quando è finito; se sono vicino al banco passa in mano da solo
      if (s.stato === 'prepara' && now >= s.pronto) {
        const c = byId.get(s.banco);
        s.stato = 'pronto';
        suono('pronto', c.vasca);
        if (Math.hypot(pos.x - c.cliente.x, pos.z - c.cliente.z) < 2.5) {
          s.heldId = c.id;
          prendi(c);
        }
      }
      if (s.stato === 'pronto') s.heldId = s.banco;
      // sul banco: il cibo che si prepara (mio o di un amico)
      for (const c of list) {
        let pronto = 0;
        let gusto = '';
        if (s.banco === c.id && (s.stato === 'prepara' || s.stato === 'pronto')) {
          pronto = s.pronto;
          gusto = s.gusto;
        } else {
          const p = [...peers.values()].find(x => x.goal?.banco === c.id);
          if (p && Number.isFinite(p.goal.pronto)) {
            pronto = p.goal.pronto;
            gusto = p.goal.gusto || '';
            // il ronzio anche per chi guarda, una volta per acquisto
            if (p.seenPronto !== pronto) {
              p.seenPronto = pronto;
              ronzio(c.vasca, (pronto - now) / 1000, c.k.sfrigolio);
            }
          }
        }
        if (pronto) showPrep(c, pronto, t, gusto);
        else hidePrep(c);
      }
      // stelline degli amici che hanno mangiato il gelato troppo in fretta
      for (const p of peers.values()) {
        const b = p.goal?.brr || 0;
        if (p.seenBrr === undefined) p.seenBrr = b;
        if (b !== p.seenBrr) {
          p.seenBrr = b;
          (p.ch.fx ||= { crouch: 0, guard: 0, punch: 9, starsUntil: 0 }).starsUntil = t + 2.6;
        }
      }
      // in mano: il mio
      if (s.held && me) toHand(me, s.held.group);
      // in mano: quello degli amici; a ogni morso nuovo il braccio sale alla bocca
      for (const p of peers.values()) {
        const id = p.goal?.cibo;
        const k = id && CHIOSCHI[id];
        if (!k) {
          if (p.cibo) {
            p.cibo.it.group.removeFromParent();
            p.cibo = null;
          }
          continue;
        }
        if (!p.cibo || p.cibo.id !== id) {
          p.cibo?.it.group.removeFromParent();
          p.cibo = { id, it: k.make(p.goal.gusto || undefined), morsi: k.morsi };
          park.parent?.add(p.cibo.it.group);
        }
        const m = Number.isInteger(p.goal.morsi) ? p.goal.morsi : k.morsi;
        if (m !== p.cibo.morsi) {
          if (m < p.cibo.morsi) {
            (p.ch.fx ||= { crouch: 0, guard: 0, punch: 9, starsUntil: 0 }).bite = 0;
            suono(k.bevi ? 'sorso' : 'morso', p.root.position);
          }
          p.cibo.morsi = m;
          k.morso(p.cibo.it, m, k.morsi);
        }
        toHand(p, p.cibo.it.group);
      }
    },
    // si esce dal parco: niente più cibo in mano
    reset: dropHeld
  };
}
