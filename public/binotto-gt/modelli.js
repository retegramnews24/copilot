// Binotto GT, i modelli veri dei cinque veicoli (docs/binotto-gt.md, «Guida nuova»): fatti in Blender e approvati dal
// proprietario, in public/binotto-gt/models/. Davanti verso +z, ruote a terra (y = 0). Stessi nomi in tutti i file:
// carrozzeria, parti, cromature (se ci sono), vetri, scritte, fari, stop, volante, ruota_AS, ruota_AD, ruota_PS, ruota_PD.
// La GT ha in più proiettori, vetro_fari, posizione, pilota, pinza_… e disco_… (blender/gt_dettagli.py).
// Se un file non arriva si usa l'auto fatta nel codice (auto3d.js).
import * as THREE from 'three';
import { nuovoCaricatore } from '../caricatore-3d.js?v=a3ec3054ef';
import { creaAuto, appoggia } from './auto3d.js?v=84ba509145';
import { VEICOLI } from './veicoli.js?v=6da56f558b';

const RUOTE = ['ruota_AS', 'ruota_AD', 'ruota_PS', 'ruota_PD'];
const LUCIDI = ['carrozzeria', 'cromature', 'vetri']; // gli unici che riflettono: gli altri costano meno al telefono
const pronti = new Map(); // veicolo e livello -> modello caricato (una volta sola)
let caricatore, riflesso, ombra;

// Quanto è curato il disegno (docs/binotto-gt.md, «GT più bella»): 'basso' è quello di prima, 'medio' e 'alto' hanno la
// vernice lucida, i riflessi e l'alone delle luci. Per ora riguarda solo la GT. Chi cambia livello deve rivestire le auto;
// i riflessi (una mappa già pronta per three) si cambiano al volo.
let livello = 'basso',
  specchiato = null;
const lucidi = new Set(); // i materiali che riflettono, copie comprese
export function aspetto(nuovo) {
  if (nuovo.livello) livello = nuovo.livello;
  if (!('riflessi' in nuovo)) return;
  specchiato = nuovo.riflessi;
  for (const m of lucidi) if (specchiato) ((m.envMap = specchiato), (m.needsUpdate = true));
}
const VERNICE = {
  carrozzeria: { roughness: 0.38, metalness: 0, envMapIntensity: 1, clearcoat: 1, clearcoatRoughness: 0.03 },
  vetri: { roughness: 0.04, metalness: 0, envMapIntensity: 1.3 },
  vetro_fari: { roughness: 0.03, metalness: 0, envMapIntensity: 1.6 },
  parti: { roughness: 0.45, metalness: 0, envMapIntensity: 0.75 },
  ruota: { roughness: 0.62, metalness: 0.1, envMapIntensity: 0.5 },
  pinza: { roughness: 0.35, metalness: 0, envMapIntensity: 0.8 },
  disco: { roughness: 0.3, metalness: 0.9, envMapIntensity: 0.9 },
  pilota: { roughness: 0.3, metalness: 0, envMapIntensity: 0.7 },
  proiettori: { roughness: 0.1, metalness: 0.3, envMapIntensity: 1 }
};
function vernice(m, renderer) {
  const { clearcoat, clearcoatRoughness, ...base } = VERNICE[m.name],
    trasparente = m.name.startsWith('vetr'),
    n = new (clearcoat && livello === 'alto' ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({
      name: m.name,
      color: m.name === 'disco' ? 0xa9a59d : m.color,
      vertexColors: m.vertexColors && m.name !== 'disco',
      emissive: m.emissive,
      transparent: trasparente,
      opacity: m.opacity,
      depthWrite: !trasparente,
      side: m.side,
      ...base,
      envMap: specchiato || cieloRiflesso(renderer)
    });
  if (clearcoat)
    if (livello === 'alto') Object.assign(n, { clearcoat, clearcoatRoughness });
    else n.roughness = 0.22;
  lucidi.add(n);
  return n;
}
// una copia che resta nell'elenco di chi riflette, e ne esce quando si butta
function copiaDi(m) {
  const n = m.clone();
  if (lucidi.has(m)) {
    lucidi.add(n);
    n.addEventListener('dispose', () => lucidi.delete(n));
  }
  return n;
}

// --- l'alone delle luci: un tondo sfumato che si somma a quello che c'è dietro e si vede solo stando davanti alla luce
let tondo = null;
function alone(colore, grande, dove, verso, alto = grande) {
  if (!tondo) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d'),
      s = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [q, a] of [
      [0, 1],
      [0.08, 0.55],
      [0.25, 0.17],
      [0.55, 0.045],
      [1, 0]
    ])
      s.addColorStop(q, `rgba(255,255,255,${a})`);
    g.fillStyle = s;
    g.fillRect(0, 0, 128, 128);
    tondo = new THREE.CanvasTexture(c);
  }
  const m = new THREE.SpriteMaterial({
      name: 'alone',
      map: tondo,
      color: colore,
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      fog: false
    }),
    o = new THREE.Sprite(m),
    qui = new THREE.Vector3(),
    asse = new THREE.Vector3();
  o.position.set(...dove);
  o.scale.set(grande, alto, 1);
  o.visible = false;
  o.forza = 0;
  o.onBeforeRender = (r, s, camera) => {
    qui.setFromMatrixPosition(camera.matrixWorld).sub(asse.setFromMatrixPosition(o.matrixWorld)).normalize();
    asse.set(0, 0, verso).transformDirection(o.parent.matrixWorld);
    m.opacity = o.forza * Math.max(0, qui.dot(asse)) ** 1.5;
  };
  return o;
}

// cielo, orizzonte e prato in piccolo, da riflettere su vernice, vetri e cromature: senza, il cromo sarebbe nero
function cieloRiflesso(renderer) {
  if (riflesso) return riflesso;
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 128;
  const g = c.getContext('2d'),
    s = g.createLinearGradient(0, 0, 0, 128);
  for (const [dove, colore] of [
    [0, '#5f9ad8'],
    [0.44, '#dcebf8'],
    [0.5, '#f4f6f4'],
    [0.53, '#59704a'],
    [1, '#33402c']
  ])
    s.addColorStop(dove, colore);
  g.fillStyle = s;
  g.fillRect(0, 0, 4, 128);
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  const p = new THREE.PMREMGenerator(renderer);
  riflesso = p.fromEquirectangular(t).texture;
  p.dispose();
  t.dispose();
  return riflesso;
}
function ombraSotto() {
  if (ombra) return ombra;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d'),
    s = g.createRadialGradient(32, 32, 8, 32, 32, 32);
  s.addColorStop(0, 'rgba(0,0,0,0.6)');
  s.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = s;
  g.fillRect(0, 0, 64, 64);
  ombra = {
    forma: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    materiale: new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(c),
      transparent: true,
      depthWrite: false
    })
  };
  return ombra;
}

function materialeGioco(m, renderer, curato) {
  if (curato && VERNICE[m.name]) return vernice(m, renderer);
  if (LUCIDI.includes(m.name)) {
    m.envMap = cieloRiflesso(renderer);
    m.envMapIntensity = m.name === 'cromature' ? 1 : 0.55;
    return m;
  }
  return new THREE.MeshLambertMaterial({
    name: m.name,
    color: m.color,
    map: m.map,
    vertexColors: m.vertexColors,
    emissive: m.emissive,
    emissiveIntensity: m.emissiveIntensity,
    transparent: m.transparent,
    depthWrite: !m.transparent,
    side: m.side
  });
}

export function caricaVeicolo(chi, renderer) {
  const curato = chi === 'gt' && livello !== 'basso',
    chiave = curato ? `${chi} ${livello}` : chi;
  if (!pronti.has(chiave)) {
    caricatore ??= nuovoCaricatore();
    const attesa = caricatore
      .loadAsync(new URL(`models/${chi}.glb`, import.meta.url).href)
      .then(({ scene }) => {
        const pezzi = {};
        scene.updateMatrixWorld(true);
        scene.traverse(o => {
          if (!o.isMesh) return;
          o.material = materialeGioco(o.material, renderer, curato);
          pezzi[o.name] = o;
        });
        for (const n of [...RUOTE, 'carrozzeria', 'vetri', 'stop', 'volante'])
          if (!pezzi[n]) throw Error(`${chi}: manca il pezzo ${n}`);
        return pezzi;
      });
    pronti.set(chiave, attesa);
    attesa.catch(() => pronti.delete(chiave));
  }
  return pronti.get(chiave);
}

async function creaVeicolo(chi, def, renderer) {
  const pezzi = await caricaVeicolo(chi, renderer);
  const gruppo = new THREE.Group(),
    corpo = new THREE.Group(), // beccheggia e rolla
    testa = new THREE.Object3D(); // gli occhi di chi guida
  gruppo.add(corpo);
  testa.position.set(...def.occhi);
  corpo.add(testa);
  const copia = {},
    curato = chi === 'gt' && livello !== 'basso';
  for (const [nome, o] of Object.entries(pezzi)) {
    if (RUOTE.includes(nome) || /^(pinza|disco)_/.test(nome)) continue;
    corpo.add((copia[nome] = o.clone()));
  }
  const stop = (copia.stop.material = copia.stop.material.clone()),
    vetri = (copia.vetri.material = copiaDi(copia.vetri.material)),
    spento = stop.emissiveIntensity,
    scuro = vetri.opacity;
  // il volante gira sul suo perno: l'inclinazione è nel modello o, se la forma è già inclinata, in def.volante
  const fermo = copia.volante.quaternion.clone(),
    asse = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(1, 0, 0), def.volante || 0),
    gira = new THREE.Quaternion();
  const ruote = RUOTE.map(nome => {
    const perno = new THREE.Group(), // sterza
      ruota = pezzi[nome].clone();
    perno.position.copy(ruota.position);
    ruota.position.set(0, 0, 0);
    perno.add(ruota);
    gruppo.add(perno);
    // pinza e disco sterzano ma non girano: il disco è tondo, e si arroventa per conto suo
    let disco = null;
    for (const quale of ['pinza', 'disco']) {
      const o = pezzi[quale + nome.slice(5)]?.clone();
      if (!o) continue;
      o.position.set(0, 0, 0);
      perno.add(o);
      if (quale === 'disco') disco = o.material = copiaDi(o.material);
    }
    return { perno, ruota, disco };
  });
  // le altre luci, se il modello le ha: ognuna si accende per conto suo
  const luce = nome => copia[nome] && (copia[nome].material = copiaDi(copia[nome].material)),
    fari = curato ? luce('fari') : null,
    proiettori = luce('proiettori'),
    posizione = luce('posizione'),
    aloni = { davanti: [], dietro: [], frena: [] };
  if (proiettori) proiettori.emissive.set('#eaf3ff');
  if (posizione) stop.emissive.setRGB(1, 0.09, 0.05);
  if (copia.vetro_fari && !curato) copia.vetro_fari.visible = false; // senza riflessi sarebbe solo un velo bianco
  if (curato && proiettori) {
    for (const x of [-0.68, 0.68]) {
      aloni.davanti.push(alone('#dbe9ff', 1.9, [x, 0.7, 1.88], 1));
      aloni.dietro.push(alone('#ff1a0c', 0.7, [x * 0.93, 0.67, -2.06], -1));
      aloni.frena.push(alone('#ff2412', 1.5, [x * 0.93, 0.67, -2.07], -1));
    }
    aloni.frena.push(
      alone('#ff2412', 1.9, [0, 0.675, -2.2], -1, 0.3), // la linea rossa da lato a lato
      alone('#ff2412', 0.8, [0, 0.385, -2.3], -1)
    );
    for (const o of Object.values(aloni).flat()) corpo.add(o);
  }
  const accendi = (lista, forza) => {
    for (const o of lista) ((o.forza = forza), (o.visible = forza > 0.01));
  };
  let calore = 0,
    prima = 0;
  // luci: 0 spente, 1 anabbaglianti, 2 abbaglianti; di giorno restano solo le luci diurne. fari: come luci ma solo davanti,
  // durante il lampeggio. stopSpento: l'ABS lavora e gli stop pulsano
  function luci(stato) {
    const quali = stato.luci || 0,
      davanti = stato.fari ?? quali,
      frena = stato.frena && !stato.stopSpento;
    if (!posizione) {
      stop.emissiveIntensity = stato.frena ? 2.2 : spento * 0.4;
      return;
    }
    stop.emissiveIntensity = frena ? 3 : quali ? 0.12 : 0.02;
    posizione.emissiveIntensity = frena ? 1.6 : quali ? 0.6 : 0.05;
    proiettori.emissiveIntensity = [0, 2.5, 4][davanti];
    if (fari) fari.emissiveIntensity = davanti ? 0.45 : 0.75;
    accendi(aloni.davanti, [0, 0.75, 1][davanti]);
    accendi(aloni.dietro, quali ? 0.4 : 0);
    accendi(aloni.frena, frena ? (quali ? 0.95 : 0.6) : 0);
    // i dischi si arroventano frenando da forte e si raffreddano piano
    const ora = performance.now() / 1000,
      dt = Math.min(0.1, ora - prima);
    prima = ora;
    calore += stato.frena ? (Math.abs(stato.u || 0) / 60) * 0.75 * dt : -calore * 0.55 * dt;
    calore = Math.min(1, Math.max(0, calore));
    ruote.forEach((r, i) => r.disco && (r.disco.emissiveIntensity = calore ** 1.7 * (i < 2 ? 1.5 : 0.8)));
  }
  if (curato)
    gruppo.traverse(o => {
      if (o.isMesh) o.castShadow = o.receiveShadow = !/^(vetr|fari|proiettori|stop|posizione)/.test(o.name);
    });
  const sotto = new THREE.Mesh(ombraSotto().forma, ombraSotto().materiale),
    misura = new THREE.Box3().setFromObject(corpo),
    lungo = misura.getSize(new THREE.Vector3());
  sotto.scale.set(lungo.x * 1.3, 1, lungo.z * 1.18);
  sotto.position.set(0, 0.03, (misura.min.z + misura.max.z) / 2);
  sotto.renderOrder = 1;
  if (curato) sotto.material = Object.assign(sotto.material.clone(), { opacity: 0.6 }); // sotto l'ombra vera
  gruppo.add(sotto);
  // auto che si attraversa: un po' trasparente. Forme e colori sono in comune, quindi si cambia una copia dei colori
  let velata = null;
  function trasparenza(alfa) {
    if (alfa < 1 === !!velata) return;
    if (velata) {
      for (const [o, m] of velata) (o.material.dispose(), (o.material = m));
      velata = null;
      return;
    }
    velata = [];
    gruppo.traverse(o => {
      if (!o.isMesh || o === sotto) return;
      velata.push([o, o.material]);
      if (o.isSprite) return;
      o.material = copiaDi(o.material);
      o.material.transparent = true;
      o.material.opacity *= alfa;
    });
  }

  return {
    gruppo,
    corpo,
    testa,
    ruote,
    trasparenza,
    // dal posto di guida i vetri quasi spariscono, se no la strada si vede scura
    dentro(si) {
      vetri.opacity = si ? 0.08 : scuro;
      if (copia.pilota) copia.pilota.visible = !si; // gli occhi stanno dentro il casco
    },
    aggiorna(stato, compressioni) {
      appoggia(gruppo, stato);
      // la scocca si piega un po' più del vero, così si vede il peso che si sposta
      corpo.rotation.set((stato.pitch || 0) * 1.4, 0, (stato.roll || 0) * 1.4, 'YXZ');
      const media = compressioni ? compressioni.reduce((a, b) => a + b, 0) / 4 : 0;
      corpo.position.y = -media * 0.6 + (stato.trema || 0);
      ruote.forEach((r, i) => {
        r.perno.rotation.y = i < 2 ? stato.sterzo || 0 : 0;
        r.ruota.rotation.x = stato.ruote
          ? (stato.ruote[i].vista ?? stato.ruote[i].angolo)
          : (stato.angolo ?? 0);
      });
      gira.setFromAxisAngle(asse, -Math.max(-2.4, Math.min(2.4, (stato.sterzo || 0) * 12)));
      copia.volante.quaternion.copy(fermo).multiply(gira);
      luci(stato);
    },
    // forme e colori restano in memoria: tornando a quel veicolo è già pronto
    togli() {
      gruppo.removeFromParent();
      trasparenza(1);
      stop.dispose();
      vetri.dispose();
      if (curato) sotto.material.dispose();
      for (const m of [fari, proiettori, posizione, ...ruote.map(r => r.disco)]) m?.dispose();
      for (const o of Object.values(aloni).flat()) o.material.dispose();
    }
  };
}

// un'auto pronta da mettere in scena: il file arriva da solo, intanto il gruppo è vuoto. colori: solo per l'auto di
// riserva fatta nel codice
export function vestiAuto(chi, renderer, colori = {}) {
  const def = VEICOLI[chi],
    gruppo = new THREE.Group(),
    occhi = new THREE.Object3D();
  occhi.position.set(...def.occhi);
  gruppo.add(occhi);
  let d = null,
    tolta = false,
    dentro = false,
    alfa = 1;
  const pronta = creaVeicolo(chi, def, renderer)
    .catch(e => {
      console.warn('Binotto GT, modello non arrivato: ' + chi, e);
      return creaAuto({ ...colori, abitacolo: true });
    })
    .then(nuova => {
      if (tolta) return nuova.togli();
      d = nuova;
      d.dentro(dentro);
      d.trasparenza(alfa);
      gruppo.add(d.gruppo);
    });
  return {
    chi,
    def,
    gruppo,
    pronta,
    get testa() {
      return d?.testa ?? occhi;
    },
    get corpo() {
      return d?.corpo ?? gruppo;
    },
    // ricordati anche se il modello non è ancora arrivato
    dentro(si) {
      dentro = si;
      d?.dentro(si);
    },
    trasparenza(a) {
      alfa = a;
      d?.trasparenza(a);
    },
    aggiorna: (stato, molle) => d?.aggiorna(stato, molle),
    togli() {
      tolta = true;
      gruppo.removeFromParent();
      d?.togli();
    }
  };
}
