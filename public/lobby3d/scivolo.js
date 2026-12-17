// Portale e scivolo (docs/portale.md). Ogni 3-10 minuti un portale a colori si apre in un punto a caso della Lobby,
// sul pavimento o su un muro: lo stesso per tutti, deciso dall'ora (public/portale-orario.js, posti in
// scivolo-posti.js); niente nome, niente avvisi. Il primo che ci entra lo prende (il server fa da arbitro,
// server/club/club-portale.js) e cade nello scivolo: il tubo colorato scelto dal proprietario in
// blender/portale-scivolo.blend, con la stessa fisica (scivolo-percorso.js). Il tubo sta sotto la Lobby su un livello
// suo della telecamera (la Lobby intanto non si disegna) e si costruisce la prima volta che serve. Nel tubo ci si
// sposta sulle pareti con destra e sinistra; alla fine si esce da un altro portale, in un altro punto a caso. Gli altri
// intanto non ti vedono (posa «scivolo»).
import * as THREE from 'three';
import { APERTO, eventoAdesso } from '../portale-orario.js?v=40ca64e936';
import {
  GIUNTO,
  PARTENZA,
  PASSO,
  R,
  SOPRA_FONDO,
  VELOCITA,
  avanza,
  durata,
  percorso
} from './scivolo-percorso.js?v=8e4c77d8ba';
import { MURI, PAVIMENTO } from './scivolo-posti.js?v=14bc4318cc';

const LIVELLO = 4; // livello della telecamera del tubo (1 e 3 li usano stanza-chiusa.js e portali.js)
const SOTTO = new THREE.Vector3(0, -400, 0); // dove sta il tubo
const G = 9.81;
const ALTO_MURO = 1.0; // centro del portale sui muri
// i quattro colori del tubo e del vortice, come in Blender (valori lineari)
const COLORI = [
  [0.85, 0.08, 0.06],
  [0.95, 0.62, 0.04],
  [0.05, 0.32, 0.85],
  [0.1, 0.62, 0.2]
];

const VERTICE =
  'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
// spirale a tre bracci che gira, buia al centro come un buco (il «portale a colori» scelto in Blender)
const FRAMMENTO = `uniform float tempo;varying vec2 vUv;
vec3 rampa(float x){
  vec3 a=vec3(${COLORI[0]}),b=vec3(${COLORI[1]}),c=vec3(${COLORI[3]}),d=vec3(${COLORI[2]});
  x=fract(x)*4.;
  if(x<1.)return mix(a,b,x);
  if(x<2.)return mix(b,c,x-1.);
  if(x<3.)return mix(c,d,x-2.);
  return mix(d,a,x-3.);
}
void main(){
  vec2 p=vUv*2.-1.;
  float r=length(p);
  float onda=atan(p.y,p.x)/6.2831853*3.+r*2.2-tempo*.7;
  vec3 col=rampa(onda)*(.75+.25*cos(fract(onda*2.)*6.2831853));
  gl_FragColor=vec4(col*smoothstep(.03,.6,r)*.95,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function creaPortale(raggio = 0.85) {
  const g = new THREE.Group();
  const mat = new THREE.ShaderMaterial({
    uniforms: { tempo: { value: 0 } },
    vertexShader: VERTICE,
    fragmentShader: FRAMMENTO,
    side: THREE.DoubleSide
  });
  const disco = new THREE.Mesh(new THREE.CircleGeometry(raggio, 48), mat);
  const bordo = new THREE.Mesh(
    new THREE.TorusGeometry(raggio + 0.03, 0.035, 8, 64),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.5, 1.5) })
  );
  g.add(disco, bordo);
  g.userData.mat = mat;
  return g;
}

// il tubo: anelli ogni PASSO lungo il percorso, pezzi da 2 m nei quattro colori con la flangia più scura
function creaTubo(perc) {
  const LATI = 32;
  const n = perc.p.length;
  const pos = new Float32Array(n * (LATI + 1) * 3);
  const nor = new Float32Array(pos.length);
  const col = new Float32Array(pos.length);
  const idx = [];
  const T = new THREE.Vector3(),
    N = new THREE.Vector3(1, 0, 0),
    B = new THREE.Vector3(),
    d = new THREE.Vector3();
  let v = 0;
  for (let i = 0; i < n; i++) {
    T.fromArray(perc.t[i]);
    N.addScaledVector(T, -N.dot(T)).normalize();
    B.crossVectors(T, N);
    const s = i * PASSO;
    const giunto = s % GIUNTO < 0.08 || s % GIUNTO > GIUNTO - 0.08;
    const c = COLORI[Math.floor(s / GIUNTO) % 4].map(x => x * (giunto ? 0.35 : 1));
    for (let j = 0; j <= LATI; j++, v++) {
      const a = (2 * Math.PI * j) / LATI;
      d.copy(N).multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a));
      pos[v * 3] = perc.p[i][0] + d.x * R;
      pos[v * 3 + 1] = perc.p[i][1] + d.y * R;
      pos[v * 3 + 2] = perc.p[i][2] + d.z * R;
      nor.set([-d.x, -d.y, -d.z], v * 3); // le facce guardano dentro il tubo (si vede solo da dentro)
      col.set(c, v * 3);
    }
  }
  for (let i = 0; i < n - 1; i++)
    for (let j = 0; j < LATI; j++) {
      const a = i * (LATI + 1) + j,
        b = a + LATI + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(idx);
  const tubo = new THREE.Group();
  tubo.position.copy(SOTTO);
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.3,
      metalness: 0,
      envMapIntensity: 0.25
    })
  );
  // in fondo, da dentro, si vede arrivare il vortice d'uscita
  const fine = creaPortale(R * 0.97);
  const ultimo = new THREE.Vector3().fromArray(perc.p[n - 1]);
  const dir = new THREE.Vector3().fromArray(perc.t[n - 1]);
  fine.position.copy(ultimo).addScaledVector(dir, 0.1);
  fine.lookAt(fine.position.clone().sub(dir)); // prima di entrare nel gruppo: guarda verso chi arriva
  const cielo = new THREE.HemisphereLight(0xfff6ea, 0x3a332c, 0.7);
  tubo.add(mesh, fine, cielo);
  tubo.traverse(o => o.layers.set(LIVELLO));
  return tubo;
}

export function creaScivolo(kit) {
  const { app, scene, camera, me, pos, keys, joy, zoneFade } = kit;
  const perc = percorso();
  // velocità di prova (cursore che compare con forza(), richiesta del proprietario per sceglierla): resta salvata sul
  // telefono finché non si sceglie quella per tutti (VELOCITA in scivolo-percorso.js)
  const CHIAVE = 'binottoland-scivolo-velocita';
  let vel = Number(localStorage.getItem(CHIAVE)) || VELOCITA;
  let cursore = null;
  function mostraCursore() {
    if (cursore) return (cursore.hidden = false);
    cursore = document.createElement('div');
    cursore.style.cssText =
      'position:absolute;left:50%;top:58px;transform:translateX(-50%);z-index:5;display:flex;flex-wrap:wrap;justify-content:center;white-space:nowrap;max-width:94vw;gap:10px;align-items:center;padding:8px 12px;border-radius:12px;background:#141210e6;border:1px solid #c9a24a;color:#f2e6c4;font:600 14px/1.2 system-ui;touch-action:none';
    const scritta = document.createElement('span');
    const barra = document.createElement('input');
    barra.type = 'range';
    barra.setAttribute('aria-label', 'Velocità dello scivolo');
    barra.min = '0.5';
    barra.max = '9';
    barra.step = '0.25';
    barra.value = String(vel);
    barra.style.cssText = 'width:min(46vw,260px);accent-color:#c9a24a';
    const chiudi = document.createElement('button');
    chiudi.textContent = '✕';
    chiudi.setAttribute('aria-label', 'Chiudi il cursore della velocità');
    chiudi.style.cssText = 'background:none;border:0;color:#f2e6c4;font:600 16px system-ui;cursor:pointer';
    const scrivi = () =>
      (scritta.textContent = `Velocità ×${vel.toFixed(2).replace('.', ',')} · ${durata(perc, vel).toFixed(1).replace('.', ',')} s`);
    barra.oninput = () => {
      vel = Number(barra.value);
      localStorage.setItem(CHIAVE, String(vel));
      scrivi();
    };
    for (const tipo of ['pointerdown', 'keydown', 'wheel'])
      cursore.addEventListener(tipo, e => e.stopPropagation());
    chiudi.onclick = () => (cursore.hidden = true);
    const riprova = document.createElement('button');
    riprova.textContent = 'Riprova';
    riprova.style.cssText =
      'background:#c9a24a;border:0;border-radius:8px;padding:6px 10px;color:#141210;font:700 13px system-ui;cursor:pointer';
    riprova.onclick = () => forza();
    scrivi();
    cursore.append(scritta, barra, riprova, chiudi);
    zoneFade.parentElement.append(cursore);
  }
  const portale = creaPortale();
  const uscita = creaPortale();
  const lampada = new THREE.PointLight(0xfff0dc, 2.5, 9, 2);
  lampada.layers.set(LIVELLO);
  let tubo = null;
  let stato = 'fuori'; // fuori · attesa (aspetta il sì del server) · entra · giu · esce
  let k = null; // il turno del portale aperto adesso
  let chiuso = null; // l'ultimo turno preso da qualcuno
  let posto = null;
  let apertura = 0;
  let attesaFino = 0;
  let t0 = 0;
  let tempo = 0;
  let forzato = null;
  let nForza = 0;
  let salvato = null;
  let uscitaFino = 0;
  let aperturaUscita = 0;
  let spinta = null;
  let phi = 0;
  let raggio = 0;
  const corsa = { s: 0, v: 0 };
  const giu = new THREE.Vector3(-1, 0, 0);
  const P = new THREE.Vector3(),
    Q = new THREE.Vector3(),
    T = new THREE.Vector3(),
    K = new THREE.Vector3(),
    a = new THREE.Vector3(),
    dir = new THREE.Vector3();

  // il server: «tuo» a chi entra, agli altri che il portale si è chiuso (anche nel pacchetto della Lobby, a chi arriva)
  window.addEventListener('binottoland-portale', e => {
    const d = e.detail;
    if (!Number.isInteger(d?.k)) return;
    if (d.tuo && stato === 'attesa' && d.k === k) return parti();
    chiuso = d.k;
    if (stato === 'attesa' && d.k === k) stato = 'fuori';
  });

  const postoDi = e => {
    if (e.fisso) return e.fisso;
    const elenco = (e.muro && MURI.length) || !PAVIMENTO.length ? MURI : PAVIMENTO;
    const p = elenco[Math.floor(e.posto * elenco.length)];
    return p && { x: p[0], z: p[1], nx: p[2] || 0, nz: p[3] || 0 };
  };
  const aperto = ora => {
    if (forzato && ora < forzato.fine) return forzato;
    return app.portaleAttivo?.() === true ? eventoAdesso(ora) : null;
  };
  function metti(g, p) {
    if (p.nx || p.nz) {
      g.position.set(p.x + p.nx * 0.02, ALTO_MURO, p.z + p.nz * 0.02);
      g.lookAt(p.x + p.nx * 2, ALTO_MURO, p.z + p.nz * 2);
    } else {
      g.position.set(p.x, 0.05, p.z); // sopra i tappeti
      g.rotation.set(-Math.PI / 2, 0, 0);
    }
  }
  // dentro il portale: sul pavimento al centro, sul muro andandoci contro
  function dentro(p) {
    const dx = pos.x - p.x,
      dz = pos.z - p.z;
    if (!p.nx && !p.nz) return Math.hypot(dx, dz) < 0.5;
    return dx * p.nx + dz * p.nz < 0.5 && Math.abs(dx * -p.nz + dz * p.nx) < 0.55;
  }
  const verso = (attuale, voluto, passo) =>
    voluto > attuale ? Math.min(voluto, attuale + passo) : Math.max(voluto, attuale - passo);
  function scala(g, f) {
    g.visible = f > 0;
    g.scale.setScalar(Math.max(0.001, 1 - (1 - f) * (1 - f)));
    if (f > 0 && !g.parent) scene.add(g);
    if (f === 0 && g.parent) scene.remove(g);
  }

  function parti() {
    stato = 'entra';
    t0 = performance.now();
    chiuso = k;
    kit.parked = { station: 'scivolo' };
    kit.near = null;
    kit.resetMovement();
    salvato = { fov: camera.fov, mask: camera.layers.mask, da: camera.position.clone() };
    zoneFade.textContent = '';
    zoneFade.style.transition = 'opacity .35s';
    zoneFade.style.opacity = '1';
  }
  // risucchio: la vista va verso il centro del portale mentre lo schermo diventa nero, poi giù nel tubo
  function entra() {
    const f = Math.min(1, (performance.now() - t0) / 380);
    camera.position.lerpVectors(salvato.da, portale.position, f * f * 0.8);
    camera.lookAt(portale.position);
    if (f < 1) return;
    tubo ??= creaTubo(perc);
    scene.add(tubo, lampada);
    camera.layers.set(LIVELLO);
    camera.fov = 72;
    camera.updateProjectionMatrix();
    me.root.visible = false;
    corsa.s = 0;
    corsa.v = PARTENZA;
    phi = 0;
    raggio = 0;
    giu.set(-1, 0, 0);
    stato = 'giu';
    zoneFade.style.opacity = '0';
  }
  function punto(s, out) {
    const f = Math.min(Math.max(s / PASSO, 0), perc.p.length - 1.001);
    const i = Math.floor(f);
    return out.fromArray(perc.p[i]).lerp(Q.fromArray(perc.p[i + 1]), f - i);
  }
  function scendi(dt) {
    kit.parked = { station: 'scivolo' };
    const i = Math.min(Math.round(corsa.s / PASSO), perc.t.length - 1);
    T.fromArray(perc.t[i]);
    avanza(corsa, dt, -T.y, vel);
    if (corsa.s >= perc.lunghezza - 0.2) {
      stato = 'esce';
      t0 = performance.now();
      zoneFade.style.transition = 'opacity .25s';
      zoneFade.style.opacity = '1';
      return;
    }
    // dove ti spinge il tubo: la gravità più la forza della curva (in curva si sale sulla parete di fuori)
    K.fromArray(perc.k[i]);
    a.set(0, -G, 0).addScaledVector(K, -corsa.v * corsa.v);
    a.addScaledVector(T, -a.dot(T));
    const forza = a.length();
    const dts = dt * vel; // il tempo dello scivolo (più svelto di quello vero)
    if (forza > 1) giu.lerp(a.divideScalar(forza), 1 - Math.exp(-dts * 4));
    giu.addScaledVector(T, -giu.dot(T)).normalize();
    // destra e sinistra: ci si sposta sulle pareti; lasciando, si torna giù piano
    const lr =
      (keys.has('d') || keys.has('arrowright') ? 1 : 0) -
      (keys.has('a') || keys.has('arrowleft') ? 1 : 0) +
      (joy.id !== null ? joy.x || 0 : 0);
    if (Math.abs(lr) > 0.1) phi = THREE.MathUtils.clamp(phi - lr * 2.2 * dt, -1.25, 1.25);
    else phi *= Math.exp(-dt * 0.7);
    dir.copy(giu).applyAxisAngle(T, phi);
    raggio = THREE.MathUtils.lerp(raggio, (R - SOPRA_FONDO) * Math.min(forza / G, 1), 1 - Math.exp(-dts * 3));
    punto(corsa.s, P).add(SOTTO).addScaledVector(dir, raggio);
    camera.position.copy(P);
    punto(corsa.s + 3.5, P)
      .add(SOTTO)
      .addScaledVector(dir, raggio * 0.6);
    camera.up.copy(dir).negate();
    camera.lookAt(P);
    lampada.position.copy(camera.position);
  }
  // fuori da un altro portale, in un altro posto a caso; ti spinge fuori per mezzo secondo
  function esci() {
    if (performance.now() - t0 < 260) return;
    scene.remove(tubo, lampada);
    camera.layers.mask = salvato.mask;
    camera.fov = salvato.fov;
    camera.updateProjectionMatrix();
    camera.up.set(0, 1, 0);
    const tutti = [...PAVIMENTO, ...MURI].map(p => ({ x: p[0], z: p[1], nx: p[2] || 0, nz: p[3] || 0 }));
    const altri = tutti.filter(p => !posto || Math.hypot(p.x - posto.x, p.z - posto.z) > 3);
    const p = altri[Math.floor(Math.random() * altri.length)] || posto;
    const muro = p.nx || p.nz;
    const ang = Math.random() * Math.PI * 2;
    const nx = muro ? p.nx : Math.sin(ang),
      nz = muro ? p.nz : Math.cos(ang);
    const yaw = Math.atan2(-nx, -nz);
    kit.place(p.x + nx * (muro ? 0.45 : 0), p.z + nz * (muro ? 0.45 : 0), yaw, 0.15);
    kit.heading = yaw;
    metti(uscita, p);
    uscitaFino = performance.now() + 2600;
    spinta = { nx, nz, resta: 0.5 };
    kit.parked = null;
    stato = 'fuori';
    zoneFade.style.transition = 'opacity .5s';
    zoneFade.style.opacity = '0';
  }

  function tick(dt) {
    tempo += dt;
    portale.userData.mat.uniforms.tempo.value = tempo;
    uscita.userData.mat.uniforms.tempo.value = tempo;
    if (tubo) tubo.children[1].userData.mat.uniforms.tempo.value = tempo;
    if (stato === 'entra') return (entra(), true);
    if (stato === 'giu') return (scendi(dt), true);
    if (stato === 'esce') return (esci(), true);
    // il portale nella Lobby
    const ora = Date.now();
    const e = aperto(ora);
    const vuoi = !!e && e.k !== chiuso;
    if (vuoi && k !== e.k) {
      posto = postoDi(e);
      k = e.k;
      if (posto) metti(portale, posto);
    }
    apertura = verso(apertura, vuoi && posto ? 1 : 0, dt * 1.6);
    scala(portale, apertura);
    // il portale d'uscita, solo per chi esce
    aperturaUscita = verso(aperturaUscita, performance.now() < uscitaFino - 700 ? 1 : 0, dt * 2.5);
    scala(uscita, aperturaUscita);
    if (spinta) {
      pos.x += spinta.nx * 2.6 * dt;
      pos.z += spinta.nz * 2.6 * dt;
      kit.collide(pos);
      spinta.resta -= dt;
      if (spinta.resta <= 0) spinta = null;
    }
    if (stato === 'attesa') {
      if (performance.now() > attesaFino) stato = 'fuori';
      return stato === 'attesa';
    }
    if (vuoi && posto && apertura > 0.6 && kit.libero() && dentro(posto)) {
      // il portale di prova (forza, turno sotto zero) non lo conosce il server: si parte subito, solo per te
      if (k < 0) return (parti(), true);
      stato = 'attesa';
      attesaFino = performance.now() + 3000;
      kit.resetMovement();
      if (!app.portaleSend?.(k)) stato = 'fuori';
      return stato === 'attesa';
    }
    return false;
  }

  // per le prove (anteprima o console dell'app): lobby.portale.forza() apre un portale adesso, solo sul tuo telefono:
  // senza numeri sul pavimento 1,8 m davanti a te, con n il posto n dell'elenco (muro: sul muro). Entrandoci lo
  // scivolo parte senza chiedere al server. Compare anche il cursore della velocità, col tasto «Riprova»
  function forza(n, muro = false) {
    const elenco = muro ? MURI : PAVIMENTO;
    const v = camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize(); // dove guardi
    const p =
      n === undefined ? [pos.x + v.x * 1.8, pos.z + v.z * 1.8] : elenco[n % Math.max(elenco.length, 1)];
    const ora = Date.now();
    forzato = {
      k: -++nForza,
      inizio: ora,
      fine: ora + APERTO,
      fisso: p && { x: p[0], z: p[1], nx: p[2] || 0, nz: p[3] || 0 }
    };
    k = null;
    mostraCursore();
    return forzato.fisso;
  }
  // per rifare scivolo-posti.js: posti lontani da mobili, porte e punti d'azione; muri pieni
  function cercaPosti() {
    const { colliders, spots, wallMeshes, roomOf } = kit;
    const SALE = [
      ['Lobby', -6.8, 6.8, -6, 6],
      ['Sala giochi', -19.4, -7, -6.15, 6.15],
      ['Sala biliardo', 7, 19.4, -6.15, 6.15],
      ['Sala tavoli', -7.4, 7.4, -18.6, -6.15]
    ];
    const PORTE = [
      [-7, 0],
      [7, 0],
      [0, -6.1],
      [0, 6.1]
    ];
    const r = v => Math.round(v * 100) / 100;
    // muro = il pezzo di muro su cui sta il portale (sottile e lungo): non conta come ostacolo
    const distanza = (c, x, z) =>
      Math.hypot(Math.max(c.x0 - x, 0, x - c.x1), Math.max(c.z0 - z, 0, z - c.z1));
    const eMuro = (c, w) =>
      w &&
      distanza(c, w[0], w[1]) < 0.25 &&
      (w[2] ? c.x1 - c.x0 < 0.5 && c.z1 - c.z0 > 2.5 : c.z1 - c.z0 < 0.5 && c.x1 - c.x0 > 2.5);
    const libero = (x, z, m, w) =>
      colliders.every(c => eMuro(c, w) || distanza(c, x, z) >= m) &&
      spots.every(s => s.label === 'Birzebugia' || Math.hypot(s.x - x, s.z - z) >= 1.5) &&
      PORTE.every(([px, pz]) => Math.hypot(px - x, pz - z) >= 2.2);
    const raggio = new THREE.Raycaster();
    raggio.far = 5;
    raggio.layers.enableAll(); // i muri delle altre sale portali.js li tiene su un altro livello
    const colpo = (x, y, z, dx, dz) => {
      raggio.set(new THREE.Vector3(x, y, z), new THREE.Vector3(dx, 0, dz));
      return raggio.intersectObjects(wallMeshes, false)[0]?.distance ?? null;
    };
    const pavimento = [],
      muri = [];
    for (const [nome, x0, x1, z0, z1] of SALE) {
      for (let x = x0 + 1.1; x <= x1 - 1.1; x += 1.4)
        for (let z = z0 + 1.1; z <= z1 - 1.1; z += 1.4)
          if (roomOf(x, z) === nome && libero(x, z, 1.1)) pavimento.push([r(x), r(z)]);
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ]) {
        const [u0, u1] = dz ? [x0, x1] : [z0, z1];
        for (let u = u0 + 1; u <= u1 - 1; u += 1.3) {
          const sx = dz ? u : dx > 0 ? x1 - 1.5 : x0 + 1.5;
          const sz = dz ? (dz > 0 ? z1 - 1.5 : z0 + 1.5) : u;
          if (roomOf(sx, sz) !== nome) continue;
          const d = colpo(sx, ALTO_MURO, sz, dx, dz);
          if (d === null) continue;
          const pieno = [
            [0, 0.2],
            [0, 1.85],
            [0.95, ALTO_MURO],
            [-0.95, ALTO_MURO],
            [0.95, 0.2],
            [-0.95, 0.2],
            [0.95, 1.85],
            [-0.95, 1.85]
          ].every(([l, y]) => {
            const e = colpo(sx + (dz ? l : 0), y, sz + (dz ? 0 : l), dx, dz);
            return e !== null && Math.abs(e - d) < 0.04;
          });
          const wx = sx + dx * d,
            wz = sz + dz * d;
          if (pieno && libero(wx - dx * 0.6, wz - dz * 0.6, 0.75, [wx, wz, dx]))
            muri.push([r(wx), r(wz), -dx, -dz]);
        }
      }
    }
    return { pavimento, muri };
  }

  return {
    tick,
    forza,
    cercaPosti,
    get attivo() {
      return stato === 'entra' || stato === 'giu' || stato === 'esce';
    },
    // per le prove: a che punto è la discesa
    get corsa() {
      return {
        stato,
        s: corsa.s,
        v: corsa.v,
        phi,
        raggio,
        apertura,
        posto,
        inScena: !!portale.parent,
        y: portale.position.y
      };
    }
  };
}
