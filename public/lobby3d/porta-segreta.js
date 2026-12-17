import { buildSecurityRoom, SEC } from './security-room.js?v=a498de6ad0';
import { buildSalaPoker } from './sala-poker.js?v=456e633a80';
import { SVELA_BTN } from '../bar-menu.js?v=16ab3a6cf4';
import { H } from './costanti.js?v=ad27530f7e';
import * as THREE from 'three';

export function buildSecretDoor(kit) {
  const {
    TRIM,
    app,
    boiserie,
    box,
    colliders,
    finishKit,
    muri,
    scene,
    solid,
    spots,
    trimMeshes,
    wallMeshes,
    wallSide
  } = kit;
  // ========== SALA SICUREZZA: porta segreta nella parete sud della sala giochi (security-room.js) ==========
  // Il tasto fuori lo vede solo l'admin (app.me().security, dal server); aperta la vedono tutti e si entra. Da dentro
  // chiunque la chiude o la riapre (sd nella posa).
  const secRoom = buildSecurityRoom({
    scene,
    box,
    solid,
    colliders,
    wallMeshes,
    H,
    finish: muri.arcadeFinish,
    wallSide,
    trim: TRIM.arcade
  });
  // chi vede da fuori il tasto della porta segreta e la può aprire (scelta del proprietario, 8 dicembre 2026):
  // l'amministratore e chi ha almeno 150 BTN nel saldo (SVELA_BTN, controllato anche dal server)
  const isAdmin = () => app.me?.()?.security === true || (app.wallet?.()?.btn | 0) >= SVELA_BTN;
  let secServer = null; // l'ultimo stato della porta segreta arrivato dal server
  spots.push({
    x: SEC.x,
    z: SEC.wall - 0.35,
    hx: SEC.door,
    hz: 0.05,
    pad: 0.6,
    label: 'Porta segreta',
    secretDoor: 'fuori',
    adminOnly: true,
    act: () => {}
  });
  // da dentro: davanti alla porta (il pulsante sul muro non c'è più: a ovest c'è l'angolo, a est ci scorre la porta);
  // la porta si apre e si chiude anche dal tablet della sala (sala-poker.js)
  spots.push({
    x: SEC.x,
    z: SEC.z0 + 0.5,
    hx: SEC.door - 0.1,
    hz: 0.05,
    pad: 0.6,
    label: 'Porta segreta',
    secretDoor: 'dentro',
    act: () => {}
  });
  // la sala poker: modello, luci, tablet, caminetto, musica (sala-poker.js); si aggiorna insieme alla porta
  const sala = buildSalaPoker({ scene, spots, solid, app, secRoom });
  const muoviPorta = secRoom.update;
  secRoom.update = (dt, pos, t) => {
    muoviPorta(dt);
    if (pos) sala.update(dt, pos, t);
  };
  // pannelli di boiserie veri: tutti in un oggetto a istanze (uno da disegnare), ognuno alla misura del suo riquadro e
  // con il legno della sua stanza; i pannelli piatti di trimWall restano finché non arrivano
  finishKit.then(finiture => {
    const src = finiture?.getObjectByName('boiserie_pannello');
    const geo = src?.isMesh ? src.geometry : src?.children.find(c => c.isMesh)?.geometry;
    if (!geo || !boiserie.length) return;
    const panels = new THREE.InstancedMesh(
      geo,
      new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 }),
      boiserie.length
    );
    const q = new THREE.Quaternion(),
      up = new THREE.Vector3(0, 1, 0),
      m4 = new THREE.Matrix4();
    boiserie.forEach((b, i) => {
      const angle = b.axis === 'x' ? (b.n > 0 ? 0 : Math.PI) : b.n > 0 ? Math.PI / 2 : -Math.PI / 2;
      const at =
        b.axis === 'x' ? new THREE.Vector3(b.at, 0.14, b.face) : new THREE.Vector3(b.face, 0.14, b.at);
      m4.compose(at, q.setFromAxisAngle(up, angle), new THREE.Vector3(b.w, b.h, 1));
      panels.setMatrixAt(i, m4);
      panels.setColorAt(i, new THREE.Color(b.color));
    });
    panels.receiveShadow = true;
    scene.add(panels);
    for (const b of boiserie) if (trimMeshes.get(b.flat)) trimMeshes.get(b.flat).visible = false;
  });

  return {
    isAdmin,
    secRoom,
    salaPoker: sala,
    get secServer() {
      return secServer;
    },
    set secServer(v) {
      secServer = v;
    }
  };
}
