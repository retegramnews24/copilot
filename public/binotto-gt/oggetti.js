// Binotto GT, gli oggetti famosi delle piste fatti in Blender (docs/oggetti-piste.md): dove stanno e come si caricano.
// Ogni file in models/ ha per ogni oggetto una forma da vicino e una da lontano (`nome_vicino`, `nome_lontano`), metri,
// terra a y = 0, davanti verso +z. Si caricano solo quelli della pista aperta. Solo da vedere: urti e guida non cambiano.
import * as THREE from 'three';
import { PASSO, R_MONZA, contorno, curveMonza, fuori, sitiDi } from './oggetti-posti.js?v=2d4fe5cb35';
import { scritta } from './disegni.js?v=59702b44c3';
import { nuovoCaricatore } from '../caricatore-3d.js?v=09e03110dd';

// quota(x, z): il piano della curva; ogni pezzo si inclina per seguirla
export function sopraelevata(K, quota) {
  const gruppi = new Map(),
    mezzo = (R_MONZA * PASSO) / 2;
  for (const { curva, specchio, nome, m } of curveMonza()) {
    const a = quota(...fuori(m, -mezzo, 0)),
      b = quota(...fuori(m, mezzo, 0));
    if (a === null || b === null) continue;
    const c = Math.cos(m.gira),
      s = Math.sin(m.gira),
      k = specchio ? -1 : 1,
      chi = curva + nome + k;
    if (!gruppi.has(chi)) gruppi.set(chi, { nome, specchio, posti: [] });
    gruppi
      .get(chi)
      .posti.push(
        new THREE.Matrix4().set(
          k * c,
          0,
          s,
          m.x,
          (k * (b - a)) / 2 / mezzo,
          1,
          0,
          (a + b) / 2,
          -k * s,
          0,
          c,
          m.z,
          0,
          0,
          0,
          1
        )
      );
  }
  carica('sopraelevata-monza').then(modello => {
    for (const { nome, specchio, posti } of gruppi.values())
      K.scena.add(new Branco(modello.get(nome), posti, 120, K.scena, specchio));
  }, avvisa);
}

// --- caricamento
const pronti = new Map(); // file → Promise di Map(nome → { vicino, lontano })
let caricatore;
const avvisa = e => console.warn('Binotto GT: oggetto non arrivato', e);
function carica(file) {
  if (!pronti.has(file)) {
    caricatore ??= nuovoCaricatore();
    const attesa = caricatore
      .loadAsync(new URL(`models/${file}.glb`, import.meta.url).href)
      .then(({ scene }) => {
        const nuovi = new Map(),
          tutti = new Map();
        scene.traverse(o => {
          if (!o.isMesh) return;
          // il gioco ha solo luce diffusa: stessi colori, materiali leggeri (quelli accesi restano com'erano)
          if (!nuovi.has(o.material)) nuovi.set(o.material, leggero(o.material));
          o.material = nuovi.get(o.material);
          schiarisci(o.geometry);
        });
        for (const o of [...scene.children]) {
          const [, nome, quale] = o.name.match(/^(.*)_(vicino|lontano)$/) || [];
          if (!nome) continue;
          o.position.set(0, 0, 0);
          if (!tutti.has(nome)) tutti.set(nome, {});
          tutti.get(nome)[quale] = o;
        }
        return tutti;
      });
    attesa.catch(() => pronti.delete(file)); // la prossima volta si riprova
    pronti.set(file, attesa);
  }
  return pronti.get(file);
}
// quello che guarda in basso di sbieco prenderebbe tutto il verde del prato: gli si toglie un po' di pendenza
const schiarite = new WeakSet();
function schiarisci(g) {
  const n = g.attributes.normal;
  if (!n || schiarite.has(g)) return;
  schiarite.add(g);
  for (let i = 0; i < n.count; i++) {
    const x = n.getX(i),
      y = n.getY(i),
      z = n.getZ(i),
      l = Math.hypot(x, z);
    if (y > -0.2 || l < 0.2) continue;
    n.setXYZ(i, (x / l) * 0.98, -0.2, (z / l) * 0.98);
  }
}
function leggero(m) {
  if (m.isMeshBasicMaterial) return m;
  return new THREE.MeshLambertMaterial({
    name: m.name,
    color: m.color,
    vertexColors: m.vertexColors,
    emissive: m.emissive,
    emissiveIntensity: 0.6,
    transparent: m.transparent,
    opacity: m.opacity,
    depthWrite: !m.transparent,
    side: m.side
  });
}
const oltreNebbia = scena => (scena.fog?.far || 1500) + 60; // più in là non si vede niente: non si disegna

// un oggetto solo: vicino, lontano, niente. giro: secondi di un giro delle ruote panoramiche
class Oggetto extends THREE.LOD {
  constructor({ vicino, lontano }, { cambio, giro, centro }, scena) {
    super();
    this.addLevel(vicino.clone(), 0);
    this.addLevel(lontano.clone(), cambio);
    this.addLevel(new THREE.Group(), oltreNebbia(scena));
    if (centro) for (const l of this.levels.slice(0, 2)) l.object.position.set(-centro[0], 0, -centro[1]);
    this.giro = giro;
    this.ruote = giro ? this.levels.slice(0, 2).map(l => cabine(l.object)) : [];
  }
  update(camera) {
    super.update(camera);
    const r = this.ruote[this.getCurrentLevel()];
    if (!r) return;
    const t = ((performance.now() / 1000 / this.giro) % 1) * 2 * Math.PI;
    r.ruota.rotation.z = t;
    // le cabine restano dritte
    for (const { copie, posti } of r.gruppi) {
      posti.forEach((p, i) => copie.setMatrixAt(i, M4.makeRotationZ(-t).setPosition(p)));
      copie.instanceMatrix.needsUpdate = true;
    }
  }
}
// l'orizzonte: una striscia di monti tutto attorno a chi guarda, che gli va dietro e quindi non si avvicina mai. Si disegna per
// prima, senza nebbia né profondità: tutto il resto ci sta davanti
const ARIA_GIORNO = new THREE.Color(0xb7d3ec); // la nebbia di scena.js
class Orizzonte extends THREE.LOD {
  constructor(forma) {
    super();
    const copia = forma.clone();
    copia.scale.multiplyScalar(0.5); // così ci sta anche nello specchietto, che vede fino a 900 m
    copia.traverse(o => {
      if (!o.isMesh) return;
      // i colori dei vertici hanno già la luce e la foschia dentro
      o.material = new THREE.MeshBasicMaterial({
        vertexColors: true,
        fog: false,
        depthTest: false,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      o.material.userData.fisso = true; // l'ora del giorno la segue da sé, qui sotto (luci.js)
      this.tinta = o.material.color;
      o.renderOrder = -1000;
      o.frustumCulled = false;
    });
    this.addLevel(copia, 0);
  }
  update(camera) {
    this.position.setFromMatrixPosition(camera.matrixWorld);
    this.updateMatrixWorld();
    // i monti lontani hanno il colore dell'aria: arancioni al tramonto, quasi neri di notte
    const aria = this.parent?.fog?.color;
    if (aria) this.tinta.setRGB(aria.r / ARIA_GIORNO.r, aria.g / ARIA_GIORNO.g, aria.b / ARIA_GIORNO.b);
  }
}
const M4 = new THREE.Matrix4();
// le cabine di una ruota, uguali a gruppi: un disegno per forma invece di uno per cabina
function cabine(livello) {
  let ruota;
  livello.traverse(o => {
    if (/^ruota_(vicino|lontano)$/.test(o.name)) ruota = o;
  });
  const gruppi = new Map();
  for (const c of ruota.children.filter(o => o.name.startsWith('cabina_'))) {
    ruota.remove(c);
    c.traverse(o => {
      if (!o.isMesh) return;
      const chi = o.geometry.uuid + o.material.uuid;
      if (!gruppi.has(chi)) gruppi.set(chi, { o, posti: [] });
      gruppi.get(chi).posti.push(c.position.clone());
    });
  }
  return {
    ruota,
    gruppi: [...gruppi.values()].map(({ o, posti }) => {
      const copie = new THREE.InstancedMesh(o.geometry, o.material, posti.length);
      copie.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 30);
      ruota.add(copie);
      return { copie, posti };
    })
  };
}

// lo stesso oggetto ripetuto tante volte (barche, pezzi di curva): ogni copia sceglie da sola la forma, guardando
// quanto è lontana. Matrici già nelle coordinate della scena
class Branco extends THREE.LOD {
  constructor({ vicino, lontano }, posti, cambio, scena, specchio = false) {
    super();
    this.posti = posti;
    this.cambio = cambio;
    this.via = oltreNebbia(scena);
    this.scelta = new Uint8Array(posti.length).fill(9);
    const tutto = new THREE.Sphere(),
      raggio = new THREE.Box3().setFromObject(vicino).getSize(new THREE.Vector3()).length();
    new THREE.Box3()
      .setFromPoints(posti.map(p => new THREE.Vector3().setFromMatrixPosition(p)))
      .getBoundingSphere(tutto);
    tutto.radius += raggio;
    this.forme = [vicino, lontano].map(o => {
      const copie = [];
      o.traverse(m => {
        if (!m.isMesh) return;
        const c = new THREE.InstancedMesh(m.geometry, m.material, posti.length);
        c.boundingSphere = tutto;
        c.count = 0;
        // le copie specchiate hanno le facce al contrario: lo dice la scala dell'oggetto, che qui si toglie dalle matrici
        if (specchio) c.scale.x = -1;
        copie.push(c);
        this.add(c);
      });
      return copie;
    });
    this.specchio = specchio;
    if (specchio) this.traverse(o => o.isMesh && (o.boundingSphere = tutto.clone().applyMatrix4(SPECCHIO)));
  }
  update(camera) {
    const { x, y, z } = P1.setFromMatrixPosition(camera.matrixWorld);
    let cambiata = false;
    this.posti.forEach((m, i) => {
      const e = m.elements,
        d = Math.hypot(e[12] - x, e[13] - y, e[14] - z),
        q = d > this.via ? 2 : d > this.cambio ? 1 : 0;
      if (q !== this.scelta[i]) ((this.scelta[i] = q), (cambiata = true));
    });
    if (!cambiata) return;
    this.forme.forEach((copie, q) => {
      let n = 0;
      this.posti.forEach((m, i) => {
        if (this.scelta[i] !== q) return;
        const e = this.specchio ? M4.multiplyMatrices(SPECCHIO, m) : m;
        for (const c of copie) c.setMatrixAt(n, e);
        n++;
      });
      for (const c of copie) {
        c.count = n;
        c.visible = n > 0;
        c.instanceMatrix.needsUpdate = true;
      }
    });
  }
}
const P1 = new THREE.Vector3(),
  SPECCHIO = new THREE.Matrix4().makeScale(-1, 1, 1);

// barche a gruppi: posti [{ nome, x, y, z, gira, k }]
export function barche(K, file, posti, cambio) {
  const gruppi = new Map(),
    q = new THREE.Quaternion(),
    su = new THREE.Vector3(0, 1, 0);
  for (const { nome, x, y, z, gira, k = 1 } of posti) {
    if (!gruppi.has(nome)) gruppi.set(nome, []);
    gruppi
      .get(nome)
      .push(
        new THREE.Matrix4().compose(
          new THREE.Vector3(x, y, z),
          q.setFromAxisAngle(su, gira),
          new THREE.Vector3(k, k, k)
        )
      );
  }
  carica(file).then(modello => {
    for (const [nome, m] of gruppi) K.scena.add(new Branco(modello.get(nome), m, cambio, K.scena));
  }, avvisa);
}

// mette gli oggetti della pista: K è quello di particolari.js (scena, suolo, pieni)
export function mettiOggetti(K) {
  for (const s of sitiDi(K.pista)) {
    const q = contorno(s) || [s.x, s.z];
    let basso = Infinity,
      alto = -Infinity;
    for (let i = 0; i < q.length; i += 2) {
      const y = K.suolo(q[i], q[i + 1]);
      basso = Math.min(basso, y);
      alto = Math.max(alto, y);
    }
    const y = s.y ?? (s.piano ? alto : K.suolo(s.x, s.z)) + (s.su || 0);
    // dove il terreno scende, un basamento fino a terra
    if (s.base && basso < y - 0.15) basamento(K.pieni, q, basso - 1, y - 0.04, s.base);
    carica(s.file).then(modello => {
      const forme = modello.get(s.nome || s.file),
        o = s.orizzonte ? new Orizzonte(forme.vicino) : new Oggetto(forme, s, K.scena);
      if (s.giro) K.scena.userData.gira = true; // si muove da sé: in pausa si disegna più spesso (ritmo.js)
      o.name = s.nome || s.file;
      o.position.set(s.x, y, s.z);
      o.rotation.y = s.gira;
      if (s.targhe) o.add(...targhe(s.targhe, K.pista.nome));
      K.scena.add(o);
    }, avvisa);
  }
}
// il nome del circuito sopra le scritte di una tribuna, coi colori delle altre insegne
function targhe({ posti, largo, alto }, nome) {
  const forma = new THREE.PlaneGeometry(largo, alto),
    materiale = new THREE.MeshBasicMaterial({
      map: scritta(nome.toUpperCase(), null, '#14151a', '#f2c230', Math.round((128 * largo) / alto), 128)
    });
  return posti.map(p => {
    const t = new THREE.Mesh(forma, materiale);
    t.name = 'nome-tribuna';
    t.position.set(...p);
    return t;
  });
}
function basamento(pieni, q, giu, su, tinta) {
  const giro = [];
  for (let i = 0; i < q.length; i += 2) giro.push(new THREE.Vector2(q[i], q[i + 1]));
  if (THREE.ShapeUtils.isClockWise(giro)) giro.reverse();
  for (const f of THREE.ShapeUtils.triangulateShape(giro, []))
    pieni.faccia(f.map(i => [giro[i].x, su, giro[i].y]).reverse(), null, tinta);
  giro.forEach((a, i) => {
    const b = giro[(i + 1) % giro.length];
    pieni.faccia(
      [
        [a.x, su, a.y],
        [b.x, su, b.y],
        [b.x, giu, b.y],
        [a.x, giu, a.y]
      ],
      null,
      tinta
    );
  });
}
