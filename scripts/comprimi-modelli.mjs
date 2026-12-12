// Comprime i modelli 3D del gioco (docs/prestazioni.md, «Compressione»): immagini in KTX2 (ETC1S, salgono sulla scheda
// video già compresse) e forme in Draco. Toglie solo le immagini doppie: materiali, pezzi e nomi restano come sono,
// perché il codice li cerca per nome e ne cambia i colori uno per uno.
// Serve KTX-Software (toktx/ktx) installato: https://github.com/KhronosGroup/KTX-Software (Windows: C:\Program Files\KTX-Software).
// Va rifatto ogni volta che un modello si riesporta da Blender (l'esportazione lo riscrive non compresso).
//   node scripts/comprimi-modelli.mjs public/lobby3d/models/sala-poker.glb [altri.glb]
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, renameSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const ktx = 'C:\\Program Files\\KTX-Software\\bin';
const env = { ...process.env, PATH: (existsSync(ktx) ? ktx + ';' : '') + process.env.PATH };
const cli = resolve('node_modules/@gltf-transform/cli/bin/cli.js');
const passo = (...a) =>
  execFileSync(process.execPath, [cli, ...a], { env, stdio: ['ignore', 'pipe', 'inherit'] });
const mb = f => (statSync(f).size / 1048576).toFixed(2) + ' MB';

const file = process.argv.slice(2);
if (!file.length) {
  console.error('Uso: node scripts/comprimi-modelli.mjs <modello.glb> [...]');
  process.exit(1);
}
for (const f of file) {
  const j = (() => {
    const b = readFileSync(f);
    return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  })();
  if ((j.extensionsUsed || []).includes('KHR_texture_basisu')) {
    console.log('già compresso:', f);
    continue;
  }
  const d = mkdtempSync(join(tmpdir(), 'comprimi-'));
  const prima = mb(f);
  passo('dedup', f, join(d, 'a.glb'), '--accessors', 'false', '--materials', 'false', '--meshes', 'false');
  passo('etc1s', join(d, 'a.glb'), join(d, 'b.glb'), '--quality', '192');
  // ultima la forma: i passi sulle immagini decomprimono il Draco
  passo('draco', join(d, 'b.glb'), join(d, 'c.glb'));
  renameSync(join(d, 'c.glb'), f);
  rmSync(d, { recursive: true, force: true });
  console.log(f, prima, '→', mb(f));
}
