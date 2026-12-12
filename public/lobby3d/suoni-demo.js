// Suoni dei cabinati in dimostrazione: vicino a un cabinato acceso suona una notina ogni tanto, a destra o a
// sinistra secondo dove sta; al monitor del cabinato il volume e il lato li decide il gioco (cabinetMonitor.mix).
// Spostato qui da lobby3d.js così com'era (12 dicembre 2026 notte, per stare sotto il tetto di grandezza del file).
import * as THREE from 'three';

export function suonaDemo({ demoMaterials, pos, camera, monitor, suonoOk, ac, now, t }) {
  const listenerYaw = Math.atan2(-camera.matrixWorld.elements[2], camera.matrixWorld.elements[0]);
  for (const [index, demo] of demoMaterials.entries()) {
    const dx = demo.ax - pos.x,
      dz = demo.az - pos.z;
    const distance = Math.hypot(dx, dz),
      fall = Math.max(0, 1 - distance);
    const gain = fall * fall * (3 - 2 * fall);
    const pan = THREE.MathUtils.clamp(
      (dx * Math.cos(listenerYaw) - dz * Math.sin(listenerYaw)) / Math.max(0.25, distance),
      -1,
      1
    );
    if (monitor?.spot.sweep === demo.sweep) {
      monitor.frame.contentWindow.cabinetMonitor?.mix(gain, pan);
      continue;
    }
    if (gain <= 0 || !suonoOk() || ac?.state !== 'running' || now < (demo.nextTone || 0)) continue;
    demo.nextTone = now + 420 + (index % 5) * 140;
    const note = ac.createOscillator(),
      amp = ac.createGain(),
      stereo = ac.createStereoPanner();
    note.type = index % 2 ? 'triangle' : 'sine';
    note.frequency.value = [196, 262, 330, 392][(index + Math.floor(t * 1.5)) % 4];
    stereo.pan.value = pan;
    const at = ac.currentTime;
    amp.gain.setValueAtTime(0.0001, at);
    amp.gain.exponentialRampToValueAtTime(Math.max(0.00011, gain * 0.034), at + 0.008);
    amp.gain.exponentialRampToValueAtTime(0.0001, at + 0.1);
    note.connect(amp).connect(stereo).connect(ac.destination);
    note.start();
    note.stop(at + 0.11);
  }
}
