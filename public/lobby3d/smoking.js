// Smoking della sala poker (docs/poker.md, «Smoking»; scelta del proprietario, 8 dicembre 2026): chi entra nella sala
// si veste da solo in smoking nero classico (giacca e pantaloni neri, revers di raso, camicia bianca coi bottoncini,
// papillon, niente lupo sul petto); uscendo tornano i colori scelti. Vale per tutti i personaggi della Lobby (il mio e
// quelli degli altri, ognuno lo vede su ogni telefono dalla posizione), non per il barman. Pezzi dal modello della sala
// (models/sala-poker.glb): smoking (pettino, revers, bottone) e barman_papillon, attaccati al busto.
import * as THREE from 'three';
import { personaggi, setLook } from '../personaggio/personaggio.js?v=c9e924cead';

// capi: lo smoking va sopra la felpa e i pantaloni lunghi, con le scarpe eleganti (guardaroba, personaggio.js)
const ABITO = { shirt: '#111114', shorts: '#111114', accent: '#0b0b0d', capi: { maglia: 0, pantaloni: 0, collo: 0, scarpe: 1 } };
let forme = null; // [smoking, papillon] dal modello della sala
const qui = new THREE.Vector3();

export function formeSmoking(pezzi) {
  const f = ['smoking', 'barman_papillon'].map(n => pezzi.get(n)).filter(Boolean);
  forme = f.length === 2 ? f : null;
  if (forme) forme[0].visible = false;
}

function veste(c, su) {
  c.abito = su ? ABITO : null;
  setLook(c, c.look);
  if (c.emblem) c.emblem.visible = !su;
  if (su && !c.smoking && forme && c.torso) {
    c.smoking = forme.map(f => {
      const o = f.clone();
      o.position.set(0, 0, 0);
      o.rotation.set(0, 0, 0);
      o.scale.set(1, 1, 1);
      o.visible = true;
      o.traverse(m => {
        if (m.isMesh) m.castShadow = true;
      });
      c.torso.add(o);
      return o;
    });
  }
  for (const o of c.smoking || []) o.visible = su;
}

// a ogni passo: dentro(x, z) dice se un punto della Lobby è nella sala poker
export function vestiSmoking(dentro) {
  for (const c of personaggi) {
    if (!c.root.parent) {
      personaggi.delete(c); // uscito dalla scena (chi lascia la Lobby)
      continue;
    }
    if (c.senzaSmoking) continue;
    c.root.getWorldPosition(qui);
    const su = dentro(qui.x, qui.z);
    // il modello della sala arriva dopo: chi è già vestito prende anche revers e papillon
    if (su !== !!c.abito || (su && !c.smoking && forme)) veste(c, su);
  }
}
