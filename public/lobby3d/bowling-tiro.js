// Bowling (docs/bowling.md, «Il tiro»): il personaggio che tira. Il proprietario: «il personaggio deve poter prendere
// una palla e deve correre, abbassarsi e tirare». Qui ci sono le pose (palla al petto, spinta, discesa, braccio
// dietro, affondo e rilascio, braccio in alto) e la sequenza: va al caricatore, prende la palla, va al punto di
// partenza, fa la rincorsa, al «lascia» si abbassa scivolando e la palla parte quando il braccio passa in basso.
// Come si danno mira, forza ed effetto lo decide chi chiama (la pagina di prova anteprima/_prova-bowling.html coi tre
// modi, poi il gioco): qui arrivano già scelti, in lascia({ mira, forza, effetto }).
// Il personaggio è quello della Lobby (public/personaggio/personaggio.js): guarda verso il suo −z, il braccio e la
// gamba destri sono arms[1] e legs[1]; rotation.x positivo porta braccio e coscia in avanti, il ginocchio si piega
// col segno meno. Si tira con la destra, si scivola sul piede sinistro.
import * as THREE from 'three';
import * as FISICA from '../bowling-fisica.js?v=ca8c95201f';

// la fisica, per chi usa il tiratore: una copia sola del modulo (la pagina di prova la prende da qui)
export { FISICA };
const { PALLA, rilascio } = FISICA;

// valori del tiro (la pagina di prova li cambia coi cursori; quelli scelti dal proprietario restano qui)
export const TIRO = {
  corsa: 3.4, // velocità massima della rincorsa (m/s)
  lunga: 3.6, // metri di rincorsa fino al punto dove ci si deve fermare
  forzaMin: 4.5, // la palla più piano (m/s)
  forzaMax: 9, // e più forte
  giri: 5.5, // giri al secondo con tutto l'effetto
  lato: 0.45, // quanto è girato l'asse con tutto l'effetto (0,5 = metà)
  giriDritta: 1.5, // senza effetto la palla rotola appena
  mira: 0.6, // quanto si può mirare di lato ai birilli (m dal centro)
  lascio: 0.26, // secondi dal «lascia» a quando la palla parte
  frenata: 0.5, // secondi di scivolata dopo il «lascia»
  piede: 0.32, // il piede davanti sta più avanti dei fianchi (m): è lui che non deve passare la linea
  piedi0: -0.25, // dove ci si mette all'inizio, dal centro della pista: a sinistra, così la mano destra è sulla tasca
  passo: 1.7 // velocità camminando (m/s)
};

const liscia = x => {
  const t = x < 0 ? 0 : x > 1 ? 1 : x;
  return t * t * (3 - 2 * t);
};
const tra = (a, b, k) => a + (b - a) * k;

// ---------- pose: angoli in radianti. Braccia e testa rispetto alla verticale (il busto piegato si toglie da sé) ----
// sx, sz, g: spalla destra (avanti, di lato) e gomito; lx, lz, lg: sinistra; bx, by: busto (meno = in avanti, torsione);
// tx: testa (più = guarda in su)
const POSA = o => ({ sx: 0, sz: 0.04, g: 0.12, lx: 0, lz: -0.04, lg: 0.12, bx: 0, by: 0, tx: 0, ...o });
export const POSE = {
  fermo: POSA({}),
  palla: POSA({ sx: 0.25, sz: -0.25, g: 1.45, lx: 0.3, lz: 0.32, lg: 1.5, bx: -0.06 }),
  // si china sul piatto del caricatore e mette le mani sulla palla
  china: POSA({ sx: 1.05, sz: -0.2, g: 0.35, lx: 1.05, lz: 0.2, lg: 0.35, bx: -0.62, tx: -0.1 }),
  spinta: POSA({ sx: 0.9, sz: -0.1, g: 0.5, lx: 0.8, lz: 0.2, lg: 0.6, bx: -0.14 }),
  giu: POSA({ sx: 0, sz: 0.05, g: 0.05, lx: 0.15, lz: -0.6, lg: 0.25, bx: -0.24, by: -0.1 }),
  dietro: POSA({ sx: -1.25, sz: 0.06, g: 0, lx: 0.1, lz: -1.1, lg: 0.2, bx: -0.45, by: -0.22, tx: 0.2 }),
  rilascio: POSA({ sx: 0.12, sz: 0.02, g: 0, lx: -0.1, lz: -1.3, lg: 0.15, bx: -0.95, by: 0.05, tx: 0.5 }),
  dopo: POSA({ sx: 2.35, sz: -0.2, g: 0.4, lx: -0.2, lz: -1.2, lg: 0.2, bx: -0.6, by: 0.18, tx: 0.35 })
};
// l'affondo della scivolata: gamba sinistra avanti piegata, destra dietro e di traverso
const AFFONDO = { asx: 1.05, ks: -1.25, adx: -0.6, kd: -0.75, adz: -0.3 };
const mescola = (a, b, k) => {
  const o = {};
  for (const n in a) o[n] = tra(a[n], b[n], k);
  return o;
};

// Il personaggio pronto a tirare: braccia e testa seguono il busto (nella Lobby stanno sul corpo, e col busto piegato
// in avanti resterebbero indietro), un punto «mano» dove sta la palla, la misura delle gambe per tenere i piedi a
// terra. Aspetta che il modello del personaggio sia caricato.
export async function preparaTiratore(c) {
  for (let i = 0; i < 600 && !c.elbows[1].name; i++) await new Promise(ok => setTimeout(ok, 25));
  c.root.updateMatrixWorld(true);
  for (const o of [c.arms[0], c.arms[1], c.head]) c.torso.attach(o);
  c.mano = new THREE.Object3D();
  c.mano.position.set(0, -0.41, 0); // il centro della palla, appesa alla mano
  c.elbows[1].add(c.mano);
  // dal ginocchio alla suola
  const y0 = c.root.position.y;
  c.root.position.y = 0;
  c.root.updateMatrixWorld(true);
  const ginocchio = c.knees[0].getWorldPosition(new THREE.Vector3());
  c.suola = ginocchio.y - new THREE.Box3().setFromObject(c.knees[0]).min.y;
  c.root.position.y = y0;
  return c;
}
// Dove sta la palla nel momento del rilascio rispetto ai piedi: { avanti, lato (+ a destra), alto } in metri
export function misuraMano(c) {
  const prima = { p: c.root.position.clone(), r: c.root.rotation.clone() };
  c.root.position.set(0, 0, 0);
  c.root.rotation.set(0, -Math.PI / 2, 0);
  mettiPosa(c, POSE.rilascio, { affondo: 1 });
  const m = c.mano.getWorldPosition(new THREE.Vector3());
  c.root.position.copy(prima.p);
  c.root.rotation.copy(prima.r);
  return { avanti: m.x, lato: m.z, alto: m.y };
}
export function liberaTiratore(c) {
  for (const o of [c.arms[0], c.arms[1], c.head]) c.root.attach(o);
  c.mano?.removeFromParent();
}

const _v = new THREE.Vector3();
// Mette la posa sul personaggio. p: una delle pose (o una mescola); gambe: { fase, quanto } il passo della camminata
// (quanto: 0 fermo, 1 cammina, di più corre) e affondo da 0 a 1. Poi appoggia i piedi a terra.
export function mettiPosa(c, p, { fase = 0, quanto = 0, affondo = 0, t = 0 } = {}) {
  const respiro = (1 - Math.min(1, quanto)) * Math.sin(t * 2) * 0.012;
  c.torso.rotation.set(p.bx + respiro, p.by + Math.sin(fase) * 0.05 * Math.min(1, quanto), 0);
  c.arms[1].rotation.set(p.sx - p.bx, 0, p.sz);
  c.elbows[1].rotation.set(p.g, 0, 0);
  c.arms[0].rotation.set(p.lx - p.bx, 0, p.lz);
  c.elbows[0].rotation.set(p.lg, 0, 0);
  c.head.rotation.set(p.tx - p.bx, -p.by, 0);
  // gambe: il passo di animateCharacter, più ampio di corsa, mescolato con l'affondo
  const s = Math.sin(fase),
    q = Math.min(1.25, quanto);
  const passo = {
    asx: s * 0.7 * q,
    ks: -(Math.max(0, -s) * 1.1 + 0.08) * q,
    adx: -s * 0.7 * q,
    kd: -(Math.max(0, s) * 1.1 + 0.08) * q,
    adz: 0
  };
  const g = affondo > 0 ? mescola(passo, AFFONDO, affondo) : passo;
  c.legs[0].rotation.set(g.asx, 0, 0);
  c.knees[0].rotation.set(g.ks, 0, 0);
  c.legs[1].rotation.set(g.adx, 0, g.adz);
  c.knees[1].rotation.set(g.kd, 0, 0);
  // i piedi a terra: il piede più basso tocca il pavimento
  c.root.position.y = 0;
  c.root.updateMatrixWorld(true);
  let basso = 9;
  for (const k of c.knees)
    for (const z of [-0.1, 0.06]) basso = Math.min(basso, k.localToWorld(_v.set(0, -c.suola, z)).y);
  c.root.position.y = -basso + Math.abs(Math.cos(fase)) * 0.03 * Math.min(1, quanto) * (1 - affondo);
  c.root.updateMatrixWorld(true);
}

// Il tiratore: la sequenza del tiro su una pista. luogo: { xf: x della linea di fallo, z: centro della pista,
// presa: { x, z, yaw } dove si mette per prendere la palla, attesa: { x, z } dove aspetta }. su: (evento, dati) viene
// chiamato per «presa» (la palla passa in mano), «pronto», «lancio» ({ q: i numeri per bowling-fisica, da, fallo }),
// «fallo» ({ lanciata, tira }: tira falso = ha passato la linea senza tirare, la palla gli resta in mano), «libero».
export function creaTiratore(c, luogo, su = () => {}) {
  const VERSO_PISTA = -Math.PI / 2; // guarda verso i birilli (+x)
  const T = {
    c,
    fase: 'libero',
    x: luogo.attesa.x,
    z: luogo.attesa.z,
    yaw: VERSO_PISTA,
    conPalla: false,
    piedi: TIRO.piedi0, // dove si mette di traverso, dal centro della pista
    passo: 0, // fase del passo
    v: 0,
    t: 0,
    t0: 0,
    scelta: null,
    fallo: false,
    lanciata: false,
    posa: POSE.fermo
  };
  let meta = null; // dove sta andando: { x, z, yaw, poi }
  const partenzaX = () => luogo.xf - TIRO.piede - TIRO.lunga;
  const vai = (x, z, yaw, poi) => {
    meta = { x, z, yaw, poi };
    T.fase = 'cammina';
  };
  // comandi
  T.prendi = () => {
    if (T.fase !== 'libero' || T.conPalla) return false;
    vai(luogo.presa.x, luogo.presa.z, luogo.presa.yaw, () => {
      T.fase = 'prende';
      T.t0 = T.t;
      T.presa = false;
    });
    return true;
  };
  // di traverso sulla rincorsa (prima della rincorsa)
  T.mettiPiedi = z => (T.piedi = Math.max(-0.45, Math.min(0.45, z)));
  // parte la rincorsa; mira (z ai birilli dal centro della pista) serve a girare il personaggio verso il tiro
  T.parti = (mira = 0) => {
    if (T.fase !== 'pronto') return false;
    T.fase = 'rincorsa';
    T.v = 0.6;
    T.fallo = T.lanciata = false;
    T.mira = mira;
    return true;
  };
  // quanto è avanti la rincorsa: 0 alla partenza, 1 nel punto più avanti da cui ci si ferma prima della linea
  T.avanti = () => (T.x - partenzaX()) / (TIRO.lunga - T.frenata());
  // metri che servono per fermarsi alla velocità di adesso
  T.frenata = () => (TIRO.corsa * TIRO.frenata) / 2;
  // lascia la palla: mira (z ai birilli), forza da 0 a 1, effetto da −1 (curva a sinistra) a 1 (a destra)
  T.lascia = scelta => {
    if (T.fase !== 'rincorsa') return false;
    T.fase = 'lascia';
    T.t0 = T.t;
    T.v0 = T.v;
    T.scelta = scelta;
    T.posa0 = T.posa;
    return true;
  };
  T.torna = () => {
    if (T.fase !== 'libero') return;
    if (T.conPalla)
      vai(partenzaX(), luogo.z + T.piedi, VERSO_PISTA, () => ((T.fase = 'pronto'), su('pronto')));
    else vai(luogo.attesa.x, luogo.attesa.z, VERSO_PISTA, () => ((T.fase = 'libero'), su('libero')));
  };
  // i numeri del lancio dalla mano com'è adesso
  function lancio() {
    const m = c.mano.getWorldPosition(new THREE.Vector3());
    const s = T.scelta,
      e = Math.max(-1, Math.min(1, s.effetto || 0));
    return {
      da: m,
      q: rilascio({
        x0: m.x - luogo.xf,
        y0: Math.max(PALLA.r + 0.002, Math.min(0.35, m.y)),
        z0: m.z - luogo.z,
        mira: Math.max(-TIRO.mira, Math.min(TIRO.mira, s.mira || 0)),
        v: tra(TIRO.forzaMin, TIRO.forzaMax, Math.max(0, Math.min(1, s.forza ?? 0.5))),
        giri: tra(TIRO.giriDritta, TIRO.giri, Math.abs(e)),
        lato: e * TIRO.lato
      })
    };
  }
  const passaLinea = () => T.x + TIRO.piede > luogo.xf;

  T.aggiorna = dt => {
    T.t += dt;
    let quanto = 0,
      affondo = 0,
      posa = T.conPalla ? POSE.palla : POSE.fermo;
    if (T.fase === 'cammina') {
      const dx = meta.x - T.x,
        dz = meta.z - T.z,
        d = Math.hypot(dx, dz);
      let voglio = meta.yaw;
      if (d > 0.04) {
        const k = Math.min(1, (TIRO.passo * dt) / d);
        T.x += dx * k;
        T.z += dz * k;
        voglio = Math.atan2(-dx, -dz);
        quanto = 0.6;
        T.passo += dt * 8;
      }
      let g = voglio - T.yaw;
      g = Math.atan2(Math.sin(g), Math.cos(g));
      T.yaw += g * Math.min(1, dt * 10);
      if (d <= 0.04 && Math.abs(g) < 0.06) {
        T.yaw = meta.yaw;
        const poi = meta.poi;
        meta = null;
        poi();
      }
    } else if (T.fase === 'prende') {
      // si china (0,45 s), prende, si rialza con la palla (0,55 s)
      const k = T.t - T.t0;
      if (k < 0.45) posa = mescola(POSE.fermo, POSE.china, liscia(k / 0.45));
      else {
        if (!T.presa) {
          T.presa = T.conPalla = true;
          su('presa');
        }
        posa = mescola(POSE.china, POSE.palla, liscia((k - 0.45) / 0.55));
      }
      if (k >= 1.0) {
        T.fase = 'libero';
        T.torna();
      }
    } else if (T.fase === 'pronto') {
      // passi di lato fino a dove si vuole partire
      const dz = luogo.z + T.piedi - T.z;
      if (Math.abs(dz) > 0.005) {
        T.z += Math.sign(dz) * Math.min(Math.abs(dz), 0.9 * dt);
        quanto = 0.25;
        T.passo += dt * 9;
      }
      T.x = partenzaX();
    } else if (T.fase === 'rincorsa') {
      // accelera fino alla velocità di corsa a metà rincorsa
      T.v = Math.min(TIRO.corsa, T.v + ((TIRO.corsa * TIRO.corsa) / TIRO.lunga) * dt);
      T.x += T.v * dt;
      T.passo += dt * (5 + 2.2 * T.v);
      quanto = 0.5 + 0.7 * (T.v / TIRO.corsa);
      // il braccio: dal petto alla spinta, giù, dietro, lungo la rincorsa
      const u = (T.x - partenzaX()) / TIRO.lunga;
      posa =
        u < 0.22
          ? mescola(POSE.palla, POSE.spinta, liscia(u / 0.22))
          : u < 0.45
            ? mescola(POSE.spinta, POSE.giu, liscia((u - 0.22) / 0.23))
            : mescola(POSE.giu, POSE.dietro, liscia((u - 0.45) / 0.27));
      // gira appena verso il tiro
      T.yaw = VERSO_PISTA - Math.atan2(T.mira - (T.z - luogo.z), 18.29) * liscia(u * 3);
      if (passaLinea()) {
        // oltre la linea con la palla in mano
        T.fase = 'fermata';
        T.t0 = T.t;
        T.v0 = T.v;
        T.fallo = true;
        su('fallo', { lanciata: false, tira: false });
      }
    } else if (T.fase === 'lascia') {
      const k = T.t - T.t0;
      // scivola: la velocità scende a zero
      T.v = T.v0 * Math.max(0, 1 - k / TIRO.frenata);
      T.x += T.v * dt;
      T.passo += dt * 2.2 * T.v;
      affondo = liscia(k / (TIRO.lascio * 0.9));
      quanto = 1;
      const a = k / TIRO.lascio;
      // il braccio scende accelerando come un pendolo, passa in basso (la palla parte) e sale
      if (a < 1) posa = mescola(T.posa0, POSE.rilascio, a * a);
      else {
        if (!T.lanciata) {
          T.lanciata = true;
          T.conPalla = false;
          su('lancio', { ...lancio(), fallo: T.fallo });
        }
        posa = mescola(POSE.rilascio, POSE.dopo, liscia((k - TIRO.lascio) / 0.3));
      }
      if (!T.fallo && passaLinea()) {
        T.fallo = true;
        su('fallo', { lanciata: T.lanciata, tira: true });
      }
      // resta a guardare, poi si rialza
      const fine = TIRO.lascio + 1.6;
      if (k > fine) {
        const r = liscia((k - fine) / 0.6);
        posa = mescola(POSE.dopo, POSE.fermo, r);
        affondo = 1 - r;
        if (r >= 1) {
          T.fase = 'libero';
          su('libero');
        }
      }
    } else if (T.fase === 'fermata') {
      // fallo senza tirare: frena e si ferma con la palla al petto
      const k = (T.t - T.t0) / 0.45;
      T.v = T.v0 * Math.max(0, 1 - k);
      T.x += T.v * dt;
      T.passo += dt * 2.2 * T.v;
      quanto = Math.max(0, 1 - k);
      posa = mescola(T.posa, POSE.palla, Math.min(1, dt * 8));
      if (k > 2) {
        T.fase = 'libero';
        su('libero');
      }
    }
    T.posa = posa;
    c.root.position.x = T.x;
    c.root.position.z = T.z;
    c.root.rotation.set(0, T.yaw, 0);
    mettiPosa(c, posa, { fase: T.passo, quanto, affondo, t: T.t });
  };
  return T;
}
