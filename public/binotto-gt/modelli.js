// Binotto GT, i modelli veri dei cinque veicoli (docs/binotto-gt.md, «Guida nuova»): fatti in Blender e approvati dal
// proprietario, in public/binotto-gt/models/. Davanti verso +z, ruote a terra (y = 0). Stessi nomi in tutti i file:
// carrozzeria, parti, cromature (se ci sono), vetri, scritte, fari, stop, volante, ruota_AS, ruota_AD, ruota_PS, ruota_PD.
// La GT nuova (blender/gt_nuova_esporta.py) ha in più: carbonio, cromature, spie, pinza_AS…, i disegni a parte (livrea, trama
// del carbonio, scritte delle gomme) e una versione leggera di ogni pezzo per quando è lontana (nomi con «_lontana»).
// Se un file non arriva si usa l'auto fatta nel codice (auto3d.js).
import * as THREE from 'three';
import { nuovoCaricatore } from '../caricatore-3d.js?v=09e03110dd';
import { creaAuto, appoggia } from './auto3d.js?v=b3ba7b387a';
import { creaCruscotto } from './cruscotto.js?v=6b0dcce0c7';
import { VEICOLI } from './veicoli.js?v=80e2ee82fd';
import { LIVREA_BASE, disegnoLivrea, livreaBase, livreaDa, livreeDi } from './livree.js?v=ba173f7473';

const RUOTE = ['ruota_AS', 'ruota_AD', 'ruota_PS', 'ruota_PD'];
const LUCIDI = ['carrozzeria', 'cromature', 'vetri']; // gli unici che riflettono: gli altri costano meno al telefono
// materiale -> disegno. La livrea è un disegno solo: le altre (livree.js) prendono il posto della menta
const DISEGNI = {
  gt: { carrozzeria: 'gt-livrea-menta', carbonio: 'gt-carbonio', ruota: 'gt-gomma' },
  f499: { carbonio: 'gt-carbonio', ruota: 'gt-gomma', schermi: 'f499-abitacolo' }, // la livrea arriva sempre a parte
  valkyrie: { carbonio: 'gt-carbonio', ruota: 'gt-gomma' },
  toyota: { carbonio: 'gt-carbonio', ruota: 'gt-gomma', metallo: 'toyota-metallo' }, // metallo: dov'è argento vero (il tetto)
  genesis: { carbonio: 'gt-carbonio', ruota: 'gt-gomma' }
};
const PROVVISORIO = { valkyrie: '#0c3a36', genesis: '#d8431c' }; // colore della carrozzeria finché il disegno non arriva
const conLivree = chi => livreeDi(chi).length > 0; // le auto curate: GT e hypercar
const LONTANA = '_lontana',
  METRI = { basso: 14, medio: 22, alto: 30 }; // da qui in poi si disegna la versione leggera
const pronti = new Map(); // veicolo e livello -> modello caricato (una volta sola)
let caricatore, riflesso, ombra;

// Quanto è curato il disegno (docs/binotto-gt.md, «GT più bella»): 'basso' è quello di prima, 'medio' e 'alto' hanno la
// vernice lucida, i riflessi e l'alone delle luci. Riguarda la GT e le hypercar. Chi cambia livello deve rivestire le auto;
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
  parti: { roughness: 0.5, metalness: 0, envMapIntensity: 0.6 },
  carbonio: { roughness: 0.36, metalness: 0, envMapIntensity: 0.8 },
  cromature: { roughness: 0.28, metalness: 0.85, envMapIntensity: 1 },
  cerchio: { roughness: 0.34, metalness: 0.35, envMapIntensity: 0.9 },
  ruota: { roughness: 0.62, metalness: 0.1, envMapIntensity: 0.5 }
};
function vernice(m, renderer) {
  const { clearcoat, clearcoatRoughness, ...base } = VERNICE[m.name],
    trasparente = m.name === 'vetri',
    n = new (clearcoat && livello === 'alto' ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({
      name: m.name,
      color: m.color,
      map: m.map,
      vertexColors: m.vertexColors,
      emissive: m.emissive,
      transparent: trasparente,
      opacity: m.opacity,
      depthWrite: !trasparente,
      side: m.side,
      ...base,
      ...(m.metalnessMap && { metalnessMap: m.metalnessMap, metalness: 1 }),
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
  // tasti e schermate: accesi da soli, anche di notte
  if (m.name === 'spie' || m.name === 'schermi')
    return Object.assign(
      new THREE.MeshBasicMaterial({
        name: m.name,
        map: m.map,
        vertexColors: m.name === 'spie',
        side: m.side
      }),
      { userData: { fisso: true } }
    );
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

// i disegni di un veicolo, una volta sola: { materiale: immagine }
const disegniPronti = {};
function caricaDisegni(chi, renderer) {
  return (disegniPronti[chi] ??= Promise.all(
    Object.entries(DISEGNI[chi] || {}).map(async ([materiale, file]) => {
      const t = await new THREE.TextureLoader().loadAsync(
        new URL(`models/${file}.webp`, import.meta.url).href
      );
      t.flipY = false; // come nei file glb
      if (materiale !== 'metallo') t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      if (materiale === 'carbonio') t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return [materiale, t];
    })
  ).then(Object.fromEntries, e => {
    delete disegniPronti[chi];
    throw e;
  }));
}

// una livrea diversa dalla menta: resta in memoria finché un'auto la porta, poi si libera
const livreePronte = new Map(); // id e misura -> { quante, attesa }
function prendiLivrea(id, piccola, renderer) {
  const chiave = id + (piccola ? '-piccola' : '');
  let l = livreePronte.get(chiave);
  if (!l) {
    const file = disegnoLivrea(id, piccola);
    const carica = dopo => new THREE.TextureLoader().loadAsync(new URL(file + dopo, import.meta.url).href);
    l = {
      quante: 0,
      // se non arriva si richiede una volta
      attesa: carica('')
        .catch(() => new Promise(ok => setTimeout(ok, 1200)).then(() => carica('?r=1')))
        .then(t => {
          t.flipY = false;
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
          return t;
        })
    };
    livreePronte.set(chiave, l);
  }
  l.quante++;
  return { chiave, attesa: l.attesa };
}
function lasciaLivrea(chiave) {
  const l = livreePronte.get(chiave);
  if (!l || --l.quante > 0) return;
  livreePronte.delete(chiave);
  l.attesa.then(
    t => t.dispose(),
    () => {}
  );
}

// i cerchi di un altro colore: stessa forma, cambiano solo i punti neri del cerchio (non dado, freni, pinza e gomma)
const CERCHIO = [0.022, 0.022, 0.025];
const cerchiTinti = new Map(); // forma e colore -> forma tinta
function tingiCerchio(forma, colore) {
  const chiave = forma.uuid + colore;
  if (!cerchiTinti.has(chiave)) {
    const c = forma.attributes.color,
      nuovo = new Float32Array(c.count * 3);
    for (let i = 0; i < c.count; i++) {
      const v = [c.getX(i), c.getY(i), c.getZ(i)];
      nuovo.set(v.every((q, k) => Math.abs(q - CERCHIO[k]) < 0.004) ? colore : v, i * 3);
    }
    const tinta = forma.clone();
    tinta.setAttribute('color', new THREE.BufferAttribute(nuovo, 3));
    cerchiTinti.set(chiave, tinta);
  }
  return cerchiTinti.get(chiave);
}

export function caricaVeicolo(chi, renderer) {
  const curato = conLivree(chi) && livello !== 'basso',
    chiave = curato ? `${chi} ${livello}` : chi;
  if (!pronti.has(chiave)) {
    caricatore ??= nuovoCaricatore();
    const attesa = Promise.all([
      caricatore.loadAsync(new URL(`models/${chi}.glb`, import.meta.url).href),
      caricaDisegni(chi, renderer)
    ]).then(([{ scene }, disegni]) => {
      const pezzi = {},
        fatti = new Map(); // da vicino e da lontano lo stesso materiale
      scene.updateMatrixWorld(true);
      scene.traverse(o => {
        if (!o.isMesh) return;
        const m = o.material;
        if (!fatti.has(m)) {
          if (disegni[m.name]) m.map = disegni[m.name];
          if (m.name === 'carrozzeria' && disegni.metallo)
            Object.assign(m, { metalnessMap: disegni.metallo, metalness: 1 });
          fatti.set(m, materialeGioco(m, renderer, curato));
        }
        o.material = fatti.get(m);
        // un pezzo attaccato a un altro (il cerchio alla gomma, i tasti al volante) viaggia con lui
        if (!o.parent?.isMesh) pezzi[o.name] = o;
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

// il mezzo di una luce dalla parte sinistra (x > 0), per metterci l'alone: davanti = il punto più avanti, se no più indietro
function mezzoLuce(o, davanti) {
  const p = o.geometry.attributes.position,
    v = new THREE.Vector3(),
    somma = new THREE.Vector3();
  let n = 0,
    z = davanti ? -Infinity : Infinity;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(o.matrix);
    if (v.x < 0.3) continue;
    somma.add(v);
    n++;
    z = davanti ? Math.max(z, v.z) : Math.min(z, v.z);
  }
  return [somma.x / n, somma.y / n, z];
}

// da vicino il pezzo intero, da lontano quello leggero: sceglie three per ogni telecamera (specchietto e riflessi compresi)
function dueDettagli(vicino, lontano) {
  if (!lontano) return vicino;
  const l = new THREE.LOD();
  l.addLevel(vicino, 0);
  l.addLevel(lontano, METRI[livello], 0.1);
  return l;
}

async function creaVeicolo(chi, def, renderer) {
  const curato = conLivree(chi) && livello !== 'basso',
    pezzi = await caricaVeicolo(chi, renderer);
  const gruppo = new THREE.Group(),
    corpo = new THREE.Group(), // beccheggia e rolla
    testa = new THREE.Object3D(); // gli occhi di chi guida
  gruppo.add(corpo);
  testa.position.set(...def.occhi);
  corpo.add(testa);
  const copia = {},
    vicina = new THREE.Group(),
    lontana = new THREE.Group();
  for (const [nome, o] of Object.entries(pezzi)) {
    if (/^(ruota|pinza)_/.test(nome)) continue;
    (nome.endsWith(LONTANA) ? lontana : vicina).add((copia[nome] = o.clone()));
  }
  corpo.add(dueDettagli(vicina, lontana.children.length ? lontana : null));
  const stop = (copia.stop.material = copia.stop.material.clone()),
    vetri = (copia.vetri.material = copiaDi(copia.vetri.material)),
    fari = copia.fari && (copia.fari.material = copia.fari.material.clone()),
    spento = stop.emissiveIntensity,
    diurne = fari?.emissiveIntensity;
  for (const nome of ['stop', 'vetri', 'fari'])
    if (copia[nome + LONTANA]) copia[nome + LONTANA].material = copia[nome].material;
  // il volante gira sul suo perno: l'inclinazione è nel modello o, se la forma è già inclinata, in def.volante
  const fermo = copia.volante.quaternion.clone(),
    asse = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(1, 0, 0), def.volante || 0),
    gira = new THREE.Quaternion();
  const ruote = RUOTE.map(nome => {
    const perno = new THREE.Group(), // sterza
      sola = n => {
        const o = pezzi[n]?.clone();
        o?.position.set(0, 0, 0);
        return o;
      },
      ruota = dueDettagli(sola(nome), sola(nome + LONTANA)),
      pinza = sola(nome.replace('ruota', 'pinza')), // sterza con la ruota ma non gira
      pende = (nome.endsWith('S') ? 1 : -1) * (def.campanatura?.[nome[6] === 'A' ? 0 : 1] || 0);
    perno.position.copy(pezzi[nome].position);
    ruota.rotation.set(0, 0, pende, 'ZXY'); // prima gira, poi si inclina: così non balla
    if (pinza) pinza.rotation.z = pende;
    perno.add(ruota);
    if (pinza) perno.add(dueDettagli(pinza, new THREE.Group()));
    gruppo.add(perno);
    return { perno, ruota };
  });
  // gli aloni delle luci
  const aloni = { davanti: [], dietro: [], frena: [] };
  if (conLivree(chi) && fari) {
    const [fx, fy, fz] = mezzoLuce(copia.fari, true),
      [sx, sy, sz] = mezzoLuce(copia.stop, false);
    for (const lato of [-1, 1]) {
      aloni.davanti.push(alone('#dbe9ff', 1.9, [lato * fx, fy, fz], 1));
      aloni.dietro.push(alone('#ff1a0c', 0.7, [lato * sx, sy, sz - 0.02], -1));
      aloni.frena.push(alone('#ff2412', 1.5, [lato * sx, sy, sz - 0.03], -1));
    }
    for (const o of Object.values(aloni).flat()) corpo.add(o);
  }
  const accendi = (lista, forza) => {
    for (const o of lista) ((o.forza = forza), (o.visible = forza > 0.01));
  };
  // luci: 0 spente, 1 anabbaglianti, 2 abbaglianti; di giorno restano le luci diurne. fari: come luci ma solo davanti,
  // durante il lampeggio (null = non lampeggia). stopSpento: l'ABS lavora e gli stop pulsano
  function luci(stato) {
    const quali = stato.luci || 0,
      lampo = stato.fari ?? null,
      davanti = lampo ?? quali,
      frena = stato.frena && !stato.stopSpento;
    stop.emissiveIntensity = frena ? 2.2 : quali ? Math.max(0.45, spento * 0.4) : spento * 0.4;
    if (fari) fari.emissiveIntensity = lampo === 0 ? 0.05 : diurne * [1, 1.4, 2.2][davanti];
    accendi(aloni.davanti, [0, 0.75, 1][davanti]);
    accendi(aloni.dietro, quali ? 0.4 : 0);
    accendi(aloni.frena, frena && curato ? (quali ? 0.95 : 0.6) : 0);
  }
  if (curato)
    gruppo.traverse(o => {
      if (o.isMesh)
        o.castShadow = o.receiveShadow =
          !/^(vetri|fari|stop|spie|volante_spie|numeri|volante_numeri|schermi|volante_schermi)(_lontana)?$/.test(
            o.name
          );
    });
  // l'auto si disegna prima della pista: quello che copre (dall'abitacolo mezzo schermo) non si calcola per niente
  gruppo.traverse(o => {
    if (o.isMesh && !o.material.transparent) o.renderOrder = -1;
  });
  let staccato = false; // vista cruscotto: niente volante
  let cruscotto = null; // lo schermo coi valori veri: nasce la prima volta che servono, quindi solo sull'auto di chi guida
  const sotto = new THREE.Mesh(ombraSotto().forma, ombraSotto().materiale),
    misura = new THREE.Box3().setFromObject(corpo),
    lungo = misura.getSize(new THREE.Vector3());
  sotto.scale.set(lungo.x * 1.3, 1, lungo.z * 1.18);
  sotto.position.set(0, 0.03, (misura.min.z + misura.max.z) / 2);
  sotto.renderOrder = 1;
  if (curato) sotto.material = Object.assign(sotto.material.clone(), { opacity: 0.6 }); // sotto l'ombra vera
  gruppo.add(sotto);
  // auto che si attraversa: un po' trasparente. Forme e colori sono in comune, quindi si cambia una copia dei colori
  let velata = null,
    alfaOra = 1;
  function trasparenza(alfa) {
    alfaOra = alfa;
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
      o.material = copiaDi(o.material);
      o.material.transparent = true;
      o.material.opacity *= alfa;
    });
  }

  // --- la livrea (livree.js), solo sulla GT e sulle hypercar: il disegno della carrozzeria, il colore dei fari e, se serve, dei cerchi. Si
  // cambia anche in corsa d'opera: finché il disegno nuovo non è arrivato resta quello di prima
  const pelle = conLivree(chi) ? copiaDi(copia.carrozzeria.material) : null,
    menta = pelle?.map, // solo la GT ne ha una già nel modello
    sole = Object.keys(copia).filter(n => n.startsWith('solo_')), // pezzi che ha una livrea sola
    cerchi = []; // [pezzo, forma di base]
  let addosso = menta ? LIVREA_BASE : null,
    voluta = addosso,
    presa = null, // il disegno in prestito da livreePronte (niente per la menta)
    tolto = false;
  if (pelle) {
    if (!menta) pelle.color.set(PROVVISORIO[chi] || '#b01010');
    for (const nome of ['carrozzeria', 'carrozzeria' + LONTANA, ...sole])
      if (copia[nome]) copia[nome].material = pelle;
    gruppo.traverse(o => {
      if (o.isMesh && /^(cerchio_..|ruota_.._lontana)$/.test(o.name)) cerchi.push([o, o.geometry]);
    });
  }
  async function livrea(id, piccola) {
    const L = livreaDa(id, chi);
    voluta = L.id;
    if (!pelle || L.id === addosso) return;
    let disegno = menta,
      nuova = null;
    if (!menta || L.id !== LIVREA_BASE) {
      const { chiave, attesa } = prendiLivrea(L.id, piccola, renderer);
      nuova = chiave;
      try {
        disegno = await attesa;
      } catch (e) {
        lasciaLivrea(nuova);
        throw e;
      }
    }
    // intanto ne è stata scelta un'altra, o l'auto non c'è più
    if (tolto || voluta !== L.id || addosso === L.id) {
      lasciaLivrea(nuova);
      return;
    }
    const alfa = alfaOra;
    trasparenza(1); // i colori di chi è velato sono copie
    if (!pelle.map) (pelle.color.set('#ffffff'), (pelle.needsUpdate = true));
    pelle.map = disegno;
    for (const n of sole) copia[n].visible = L.id.endsWith('-' + n.slice(5));
    if (fari) {
      fari.color.setRGB(...L.fari);
      fari.emissive.setRGB(...L.fari.map(q => q * 0.9));
    }
    for (const [o, forma] of cerchi) o.geometry = L.cerchi ? tingiCerchio(forma, L.cerchi) : forma;
    trasparenza(alfa);
    lasciaLivrea(presa);
    presa = nuova;
    addosso = L.id;
  }

  return {
    gruppo,
    corpo,
    testa,
    ruote,
    trasparenza,
    livrea,
    // i valori veri (strumenti.js) sul cruscotto; ora in millisecondi
    strumenti(dati, ora) {
      if (!conLivree(chi) || !copia.spie) return;
      if (!cruscotto) {
        cruscotto = creaCruscotto(chi, copia, vicina);
        cruscotto.stacca(staccato);
      }
      cruscotto.mostra(dati, ora);
    },
    // dal posto di guida i vetri non si disegnano: la strada si vedrebbe scura, e costano quanto tutto lo schermo
    // senzaVolante: la vista cruscotto
    dentro(si, senzaVolante = false) {
      copia.vetri.visible = !si;
      copia.volante.visible = !senzaVolante;
      staccato = senzaVolante;
      cruscotto?.stacca(staccato);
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
      cruscotto?.togli();
      tolto = true;
      lasciaLivrea(presa);
      pelle?.dispose();
      stop.dispose();
      vetri.dispose();
      fari?.dispose();
      if (curato) sotto.material.dispose();
      for (const o of Object.values(aloni).flat()) o.material.dispose();
    }
  };
}

// un'auto pronta da mettere in scena: il file arriva da solo, intanto il gruppo è vuoto. colori: solo per l'auto di
// riserva fatta nel codice. livrea: per la GT e le hypercar (livree.js); piccola: il disegno leggero, sul telefono e per le auto
// degli altri (in otto, coi disegni grandi, sarebbero 700 MB di memoria della scheda video)
const telefono = () => matchMedia('(pointer: coarse)').matches;
export function vestiAuto(chi, renderer, colori = {}, livrea = livreaBase(chi), piccola = telefono()) {
  const def = VEICOLI[chi],
    gruppo = new THREE.Group(),
    occhi = new THREE.Object3D();
  occhi.position.set(...def.occhi);
  gruppo.add(occhi);
  let d = null,
    tolta = false,
    dentro = [false, false],
    alfa = 1;
  // se il disegno non arriva l'auto resta con la livrea che ha
  const conLivrea = async nuova => {
    let questa;
    do {
      questa = livrea; // può cambiare mentre il disegno arriva
      try {
        await nuova.livrea?.(questa, piccola);
      } catch (e) {
        console.warn('Binotto GT, livrea non arrivata: ' + questa, e);
      }
    } while (questa !== livrea);
    return nuova;
  };
  const pronta = creaVeicolo(chi, def, renderer)
    .catch(e => {
      console.warn('Binotto GT, modello non arrivato: ' + chi, e);
      return creaAuto({ ...colori, abitacolo: true });
    })
    .then(conLivrea)
    .then(nuova => {
      if (tolta) return nuova.togli();
      d = nuova;
      d.dentro(...dentro);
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
    dentro(si, senzaVolante = false) {
      dentro = [si, senzaVolante];
      d?.dentro(...dentro);
    },
    trasparenza(a) {
      alfa = a;
      d?.trasparenza(a);
    },
    // un'altra livrea sull'auto che c'è già: la promessa finisce quando si vede
    livrea(id) {
      livrea = id;
      return d ? conLivrea(d) : pronta;
    },
    aggiorna: (stato, molle) => d?.aggiorna(stato, molle),
    strumenti: (dati, ora) => d?.strumenti?.(dati, ora),
    togli() {
      tolta = true;
      gruppo.removeFromParent();
      d?.togli();
    }
  };
}
