// Programmi grafici rotti (12 dicembre 2026, il proprietario: «WebGL: INVALID_OPERATION: useProgram: program not
// valid» nella console di Telegram per computer e «il lampadario è sparito»). Su alcune schede video un materiale
// ricco (vetro vero, velluto, tante luci) può non montarsi: three.js non lo dice (il controllo degli errori è spento,
// luci.js) e il pezzo semplicemente non si disegna. Qui, ogni 3 secondi, si guardano i materiali già usati: se il loro
// programma non si è montato, il pezzo prende un materiale più semplice (stesso colore, immagine, lucidità) e nella
// console resta una riga col nome del pezzo e l'errore della scheda video, per sapere cosa correggere.
import * as THREE from 'three';

export function creaControlloProgrammi({ scene, renderer, isDestroyed }) {
  const gl = renderer.getContext();
  const parallelo = gl.getExtension('KHR_parallel_shader_compile');
  const visti = new WeakSet(), // programmi già guardati
    rotti = new WeakSet(), // materiali col programma rotto
    sostituti = new WeakMap();
  function semplice(m) {
    if (sostituti.has(m)) return sostituti.get(m);
    const s = new THREE.MeshStandardMaterial({
      name: (m.name || 'materiale') + ' (semplice)',
      color: m.color ?? 0xffffff,
      map: m.map ?? null,
      roughness: m.roughness ?? 0.5,
      metalness: m.metalness ?? 0,
      emissive: m.emissive ?? 0x000000,
      emissiveMap: m.emissiveMap ?? null,
      emissiveIntensity: m.emissiveIntensity ?? 1,
      transparent: m.transparent || (m.transmission ?? 0) > 0,
      opacity: (m.transmission ?? 0) > 0 ? Math.min(m.opacity ?? 1, 0.35) : (m.opacity ?? 1),
      side: m.side,
      envMap: m.envMap ?? null,
      envMapIntensity: m.envMapIntensity ?? 1
    });
    sostituti.set(m, s);
    return s;
  }
  // il materiale m ha il programma rotto? (si guarda ogni programma una volta sola)
  function rotto(m) {
    if (rotti.has(m)) return true;
    const p = renderer.properties.get(m)?.currentProgram?.program;
    if (!p || visti.has(p)) return false;
    // ancora in preparazione: si guarda la volta dopo (chiedere adesso fermerebbe la pagina)
    if (parallelo && !gl.getProgramParameter(p, parallelo.COMPLETION_STATUS_KHR)) return false;
    visti.add(p);
    if (gl.getProgramParameter(p, gl.LINK_STATUS)) return false;
    rotti.add(m);
    const sh = gl.getAttachedShaders(p) || [];
    console.warn(
      '[Lobby 3D] programma grafico non valido, materiale «' + (m.name || m.type) + '» sostituito con uno semplice:',
      gl.getProgramInfoLog(p) || '',
      sh.map(s => gl.getShaderInfoLog(s) || '').join(' | ')
    );
    return true;
  }
  const timer = setInterval(() => {
    if (isDestroyed()) return clearInterval(timer);
    scene.traverse(o => {
      if (!o.isMesh || !o.material) return;
      const lista = [].concat(o.material);
      if (!lista.some(rotto)) return;
      console.warn('[Lobby 3D] pezzo con materiale semplice:', o.name || o.parent?.name || '(senza nome)');
      const nuovi = lista.map(m => (rotti.has(m) ? semplice(m) : m));
      o.material = Array.isArray(o.material) ? nuovi : nuovi[0];
    });
  }, 3000);
}
