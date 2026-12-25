// Binotto GT, i modelli veri dei cinque veicoli (docs/binotto-gt.md, «Guida nuova»): fatti in Blender e approvati dal
// proprietario, in public/binotto-gt/models/. Davanti verso +z, ruote a terra (y = 0). Stessi nomi in tutti i file:
// carrozzeria, parti, cromature (se ci sono), vetri, scritte, fari, stop, volante, ruota_AS, ruota_AD, ruota_PS, ruota_PD.
// Se un file non arriva si usa l'auto fatta nel codice (auto3d.js).
import * as THREE from 'three';
import { nuovoCaricatore } from '../caricatore-3d.js?v=a3ec3054ef';
import { creaAuto } from './auto3d.js?v=9a06b8ebda';
import { VEICOLI } from './veicoli.js?v=6da56f558b';

const RUOTE = ['ruota_AS', 'ruota_AD', 'ruota_PS', 'ruota_PD'];
const LUCIDI = ['carrozzeria', 'cromature', 'vetri']; // gli unici che riflettono: gli altri costano meno al telefono
const pronti = new Map(); // veicolo -> modello caricato (una volta sola)
let caricatore, riflesso, ombra;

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

function materialeGioco(m, renderer) {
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
  if (!pronti.has(chi)) {
    caricatore ??= nuovoCaricatore();
    const attesa = caricatore
      .loadAsync(new URL(`models/${chi}.glb`, import.meta.url).href)
      .then(({ scene }) => {
        const pezzi = {};
        scene.updateMatrixWorld(true);
        scene.traverse(o => {
          if (!o.isMesh) return;
          o.material = materialeGioco(o.material, renderer);
          pezzi[o.name] = o;
        });
        for (const n of [...RUOTE, 'carrozzeria', 'vetri', 'stop', 'volante'])
          if (!pezzi[n]) throw Error(`${chi}: manca il pezzo ${n}`);
        return pezzi;
      });
    pronti.set(chi, attesa);
    attesa.catch(() => pronti.delete(chi));
  }
  return pronti.get(chi);
}

async function creaVeicolo(chi, def, renderer) {
  const pezzi = await caricaVeicolo(chi, renderer);
  const gruppo = new THREE.Group(),
    corpo = new THREE.Group(), // beccheggia e rolla
    testa = new THREE.Object3D(); // gli occhi di chi guida
  gruppo.add(corpo);
  testa.position.set(...def.occhi);
  corpo.add(testa);
  const copia = {};
  for (const [nome, o] of Object.entries(pezzi)) {
    if (RUOTE.includes(nome)) continue;
    corpo.add((copia[nome] = o.clone()));
  }
  const stop = (copia.stop.material = copia.stop.material.clone()),
    vetri = (copia.vetri.material = copia.vetri.material.clone()),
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
    return { perno, ruota };
  });
  const sotto = new THREE.Mesh(ombraSotto().forma, ombraSotto().materiale),
    misura = new THREE.Box3().setFromObject(corpo),
    lungo = misura.getSize(new THREE.Vector3());
  sotto.scale.set(lungo.x * 1.3, 1, lungo.z * 1.18);
  sotto.position.set(0, 0.03, (misura.min.z + misura.max.z) / 2);
  sotto.renderOrder = 1;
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
      o.material = o.material.clone();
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
    },
    aggiorna(stato, compressioni) {
      gruppo.position.set(stato.x, 0, stato.z);
      gruppo.rotation.y = stato.h;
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
      copia.stop.material.emissiveIntensity = stato.frena ? 2.2 : spento * 0.4;
    },
    // forme e colori restano in memoria: tornando a quel veicolo è già pronto
    togli() {
      gruppo.removeFromParent();
      trasparenza(1);
      stop.dispose();
      vetri.dispose();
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
