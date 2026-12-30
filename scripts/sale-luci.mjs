// Luci calcolate di una sala fatta nel codice (docs/finiture-lobby.md, «Luci calcolate nelle altre sale»).
//   node scripts/sale-luci.mjs biliardo [lato] [campioni]      (di base 2048 punti e 256 campioni)
// 1. apre la Lobby dell'anteprima in Chrome o Edge senza finestra, con la grafica Bassa (pezzi come nel codice);
// 2. prende i pezzi fermi della sala (pezziDaCuocere di public/lobby3d/luci-calcolate.js), le strisce LED e le luci,
//    tutto nelle coordinate del mondo, e li scrive in un file di passaggio;
// 3. lancia Blender in sottofondo (blender/sale_luci.py), che calcola le luci con Cycles e scrive
//    public/lobby3d/models/<sala>-luci.webp, .json e .gz;
// 4. rimpicciolisce l'immagine a 1024 punti per lato (scripts/luci-1024.mjs);
// 5. fa le versioni leggere, senza perdita, e toglie .png e .bin di Blender (scripts/luci-leggere.mjs).
// Va rifatto quando cambia la forma della sala nel codice (un pezzo che non torna resta con le luci del gioco).
// --luci-codice: le luci con la forza scritta nel codice, senza i valori base del pannello delle luci (luci-base.js).
//   Serve per rifare una sala calcolata prima di quei valori senza cambiarle la tinta (sala giochi, 17 dicembre 2026:
//   spostato un quadro, la luce ambra raddoppiata dopo il calcolo scaldava tutti i muri).
// --finale: il calcolo pulito (blender/sale_luci.py, tutto(..., finale=True): 8 volte i raggi per faretti e luci della
//   sala, il doppio per LED e ombra d'ambiente). Giro 4 delle prestazioni, 19 dicembre 2026: con 1024 campioni.
// Blender: quello in «C:\Program Files\Blender Foundation», o il percorso in BLENDER.
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { rimpicciolisci } from './luci-1024.mjs';
import { alleggerisci } from './luci-leggere.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [sala = 'biliardo', lato = '2048', campioni = '128'] = process.argv
  .slice(2)
  .filter(a => !a.startsWith('--'));
const PORT = 8797;

function blender() {
  if (process.env.BLENDER) return process.env.BLENDER;
  const base = 'C:\\Program Files\\Blender Foundation';
  const dir = existsSync(base) ? readdirSync(base).sort().reverse() : [];
  for (const d of dir) if (existsSync(join(base, d, 'blender.exe'))) return join(base, d, 'blender.exe');
  return 'blender';
}

const server = spawn(process.execPath, [join(root, 'scripts/anteprima.mjs'), String(PORT)], {
  stdio: ['ignore', 'pipe', 'inherit']
});
await new Promise((ok, ko) => {
  server.stdout.on('data', d => String(d).includes('Anteprima') && ok());
  server.on('exit', code => ko(Error("server dell'anteprima uscito: " + code)));
});
let browser;
for (const channel of ['chrome', 'msedge'])
  try {
    browser = await chromium.launch({ channel, headless: true, args: ['--mute-audio'] });
    break;
  } catch (e) {
    if (channel === 'msedge') throw e;
  }
let dati;
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.addInitScript(() => {
    localStorage.setItem('binottoland-sound', 'off');
    localStorage.setItem('binottoland-lobby3d-grafica', 'bassa');
  });
  // nonunire: i pezzi come sono nel codice, non uniti per materiale (unisci-sale.js): le luci si legano a ogni pezzo
  await page.goto(`http://localhost:${PORT}/_prova-lobby.html?avvio&nonunire`);
  await page.waitForFunction(() => window.provaAvvio?.pronta && window.provaLuci?.scene, null, {
    timeout: 180000
  });
  await page.waitForTimeout(3000); // i modelli arrivati per ultimi al loro posto
  dati = await page.evaluate(esporta, [sala, process.argv.includes('--luci-codice')]);
} finally {
  await browser.close();
  server.kill();
}
const file = join(tmpdir(), `sale-luci-${sala}.json`);
writeFileSync(file, JSON.stringify(dati));
console.log(
  `${dati.pezzi.length} pezzi, ${dati.ombre.length} solo ombra, ${dati.emettitori.length} strisce LED, ` +
    `${dati.luci.length} luci → ${file}`
);
// --solo-pezzi: il calcolo lo si fa nel Blender aperto (blender/sale_luci.py, tutto(file, sala), in una scena a parte)
if (process.argv.includes('--solo-pezzi')) process.exit(0);

const b = spawn(
  blender(),
  [
    '-b',
    '--factory-startup',
    '-P',
    join(root, 'blender/sale_luci.py'),
    '--',
    file,
    sala,
    lato,
    campioni,
    ...(process.argv.includes('--finale') ? ['finale'] : [])
  ],
  { stdio: 'inherit' }
);
// poi l'immagine a 1024 punti per lato (scripts/luci-1024.mjs, scelta del proprietario del 19 dicembre 2026)
b.on('exit', async code => {
  if (!code) {
    console.log(await rimpicciolisci(sala));
    console.log(await alleggerisci(sala));
  }
  process.exit(code || 0);
});

// --- nella pagina: i pezzi della sala nelle coordinate del mondo
async function esporta([sala, luciCodice]) {
  const THREE = await import('three');
  const L = await import('/lobby3d/luci-calcolate.js');
  const scene = window.provaLuci.scene;
  const { zona } = L.SALE_CALCOLATE[sala];
  const [x0, x1, z0, z1] = zona;
  const r5 = v => Math.round(v * 1e5) / 1e5;
  // colore «vero» (lineare) di un materiale, con la media della sua immagine se si può leggere
  const tela = document.createElement('canvas');
  tela.width = tela.height = 8;
  const g2 = tela.getContext('2d', { willReadFrequently: true });
  function media(tex) {
    try {
      const im = tex?.image;
      if (!im || !(im.width > 0) || tex.isCompressedTexture || tex.isDataTexture) return null;
      g2.clearRect(0, 0, 8, 8);
      g2.drawImage(im, 0, 0, 8, 8);
      const d = g2.getImageData(0, 0, 8, 8).data;
      const c = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) c[k] += d[i + k] / 255 / 64;
      return new THREE.Color().setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace);
    } catch {
      return null;
    }
  }
  function albedo(m) {
    const c = m.color.clone();
    const t = media(m.map);
    if (t) c.multiply(t);
    c.multiplyScalar(1 - (m.metalness || 0) * 0.85);
    return [r5(c.r), r5(c.g), r5(c.b)];
  }
  function forma(o) {
    const g = o.geometry,
      p = g.attributes.position,
      n = g.attributes.normal;
    const v = new THREE.Vector3(),
      nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
    const pos = [],
      nor = [];
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      pos.push(r5(v.x), r5(v.y), r5(v.z));
      if (n) {
        v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize();
        nor.push(r5(v.x), r5(v.y), r5(v.z));
      }
    }
    const tri = g.index ? Array.from(g.index.array) : Array.from({ length: p.count }, (_, i) => i);
    return { pos, nor, tri };
  }
  const pezzi = L.pezziDaCuocere(scene, zona, L.SALE_CALCOLATE[sala].escludi)
    .filter(o => {
      for (let p = o; p; p = p.parent) if (!p.visible) return false;
      return true;
    })
    .map(o => {
      const mats = [].concat(o.material);
      const f = forma(o);
      // i gruppi dei materiali: triangolo d'inizio, quanti, colore
      const gruppi = o.geometry.groups.length
        ? o.geometry.groups.map(gr => ({
            da: gr.start / 3,
            n: gr.count / 3,
            c: albedo(mats[gr.materialIndex] || mats[0])
          }))
        : [{ da: 0, n: f.tri.length / 3, c: albedo(mats[0]) }];
      return { k: L.chiave(o), ...f, gruppi };
    });
  // pezzi a istanze segnati userData.ombra (tavoli e sedie della sala tavoli): solo ombra, ogni istanza a parte
  const ombre = [];
  const im = new THREE.Matrix4(),
    tutto = new THREE.Matrix4();
  scene.traverse(o => {
    if (!o.isInstancedMesh || !o.userData.ombra) return;
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, im);
      tutto.multiplyMatrices(o.matrixWorld, im);
      const p = new THREE.Vector3().setFromMatrixPosition(tutto);
      if (p.x < x0 || p.x > x1 || p.z < z0 || p.z > z1) continue;
      const finto = { geometry: o.geometry, matrixWorld: tutto };
      const f = forma(finto);
      ombre.push({ pos: f.pos, tri: f.tri, c: albedo(o.material) });
    }
  });
  // strisce LED sotto il soffitto: fanno luce nel calcolo (gruppo B)
  const emettitori = [];
  const box = new THREE.Box3();
  const tutti = L.SALE_CALCOLATE[sala].emettitori === 'tutti'; // cinema: anche quelle in basso
  scene.traverse(o => {
    if (
      !o.isMesh ||
      o.isInstancedMesh ||
      !o.material?.isMeshBasicMaterial ||
      o.material.transparent ||
      o.material.map
    )
      return;
    for (let p = o; p; p = p.parent) if (!p.visible) return;
    box.setFromObject(o);
    if ((!tutti && box.min.y < 3.0) || box.max.x < x0 || box.min.x > x1 || box.max.z < z0 || box.min.z > z1)
      return;
    const c = o.material.color;
    emettitori.push({ ...forma(o), c: [r5(c.r), r5(c.g), r5(c.b)] });
  });
  // a istanze che brillano (le applique del cinema: materiale «luce_…»), ogni istanza a parte
  if (tutti)
    scene.traverse(o => {
      if (!o.isInstancedMesh || !/^luce/.test(o.material?.name || '')) return;
      const m = o.material,
        c =
          m.emissive && m.emissiveIntensity > 0
            ? m.emissive.clone().multiplyScalar(m.emissiveIntensity)
            : m.color;
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, im);
        tutto.multiplyMatrices(o.matrixWorld, im);
        const p = new THREE.Vector3().setFromMatrixPosition(tutto);
        if (p.x < x0 || p.x > x1 || p.z < z0 || p.z > z1) continue;
        emettitori.push({
          ...forma({ geometry: o.geometry, matrixWorld: tutto }),
          c: [r5(c.r), r5(c.g), r5(c.b)]
        });
      }
    });
  // luci del gioco nella sala: faretti dei tavoli (R), luci della sala (G), lumini (B, con i LED)
  const luci = [];
  const at = new THREE.Vector3(),
    to = new THREE.Vector3();
  scene.traverse(o => {
    // fuoriCalcolo: luce di riempimento senza lampada (atrio.js), che nel calcolo lascerebbe una chiazza dal nulla
    // --luci-codice: la forza scritta nel codice (userData.forzaPannello, pannello-luci.js), non quella dei valori base
    // scelti dopo: una luce sola più forte sposta il colore medio di tutta la sala
    const cd = luciCodice ? (o.userData.forzaPannello ?? o.intensity) : o.intensity;
    if (!o.isLight || o.isHemisphereLight || o.userData.segnaposto || o.userData.fuoriCalcolo || !(cd > 0))
      return;
    o.getWorldPosition(at);
    if (at.x < x0 || at.x > x1 || at.z < z0 || at.z > z1) return;
    const l = { pos: at.toArray().map(r5), c: [o.color.r, o.color.g, o.color.b].map(r5), cd };
    if (o.isSpotLight) {
      o.target.getWorldPosition(to);
      Object.assign(l, {
        tipo: 'faretto',
        gruppo: 0,
        dir: to.sub(at).normalize().toArray().map(r5),
        angolo: o.angle,
        penombra: o.penumbra
      });
    } else Object.assign(l, { tipo: 'punto', gruppo: o.distance && o.distance < 3 ? 2 : 1 });
    luci.push(l);
  });
  return { sala, zona, pezzi, ombre, emettitori, luci };
}
