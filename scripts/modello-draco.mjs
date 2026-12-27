// Modelli della GT tra Blender e il gioco, senza KTX-Software (docs/binotto-gt.md, «GT più bella»):
//   node scripts/modello-draco.mjs apri <compresso.glb> <aperto.glb>     Blender qui non legge Draco
//   node scripts/modello-draco.mjs chiudi <aperto.glb> <compresso.glb>   i nomi dei materiali restano, il gioco li usa
import { statSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, draco, weld } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';

const [cosa, entra, esce] = process.argv.slice(2);
if (!['apri', 'chiudi'].includes(cosa) || !esce) throw new Error('uso: apri|chiudi <entra.glb> <esce.glb>');
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.encoder': await draco3d.createEncoderModule(),
  'draco3d.decoder': await draco3d.createDecoderModule()
});
const modello = await io.read(entra);
if (cosa === 'apri') {
  for (const e of modello.getRoot().listExtensionsUsed())
    if (e.extensionName === 'KHR_draco_mesh_compression') e.dispose();
} else await modello.transform(dedup({ keepUniqueNames: true }), weld(), draco());
await io.write(esce, modello);
console.log(`${esce}: ${Math.round(statSync(esce).size / 1024)} KB`);
