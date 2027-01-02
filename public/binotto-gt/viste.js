// Binotto GT, quello che si vede intorno all'auto (docs/binotto-gt.md, «Guida nuova»): segni delle gomme e fumo, sguardo
// (ci si guarda intorno) e specchietto. Lo usano il gioco (gioco.js) e la pagina di prova.
import * as THREE from 'three';

// segni delle gomme e fumo: pochi pezzi che si riusano
// terreno(x, z): { y, gx, gz } sotto un punto
// conFumo = false: solo i segni
export function creaTracce(dove, terreno = () => ({ y: 0, gx: 0, gz: 0 }), conFumo = true) {
  const N = 900,
    M = 60;
  const segni = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.24, 0.75).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0x0b0b0b,
      transparent: true,
      opacity: 0.33,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -8
    }),
    N
  );
  segni.frustumCulled = false;
  const nuvole = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.5, 1),
    new THREE.MeshLambertMaterial({ color: 0xe6e6e6, transparent: true, opacity: 0.16, depthWrite: false }),
    M
  );
  nuvole.frustumCulled = false;
  const O = new THREE.Object3D(),
    zero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < N; i++) segni.setMatrixAt(i, zero);
  for (let i = 0; i < M; i++) nuvole.setMatrixAt(i, zero);
  dove.add(segni);
  if (conFumo) dove.add(nuvole);
  const vive = Array.from({ length: M }, () => ({ t: 9 })),
    ultimi = [];
  let s = 0,
    n = 0,
    prossima = 0;
  return {
    passo(a, dt) {
      const vel = Math.hypot(a.u, a.v),
        dir = a.h + (vel > 2 ? Math.atan2(a.v, a.u) : 0),
        sh = Math.sin(a.h),
        ch = Math.cos(a.h);
      prossima -= dt;
      for (const w of a.ruote) {
        const forte = w.scivola * Math.min(1, (vel + (a.slitta || 0) * 8) / 10);
        if (forte < 0.35 || w.fondo === 'erba' || w.fondo === 'ghiaia') continue;
        const x = a.x + sh * w.dx + ch * w.dy,
          z = a.z + ch * w.dx - sh * w.dy;
        // slittando sul posto un segno basta: se no si mangerebbe tutti quelli lasciati prima
        const k = a.ruote.indexOf(w);
        if (ultimi[k] && Math.hypot(x - ultimi[k][0], z - ultimi[k][1]) < 0.05) continue;
        ultimi[k] = [x, z];
        const T = terreno(x, z);
        O.rotation.set(-Math.atan(Math.sin(dir) * T.gx + Math.cos(dir) * T.gz), dir, 0, 'YXZ');
        O.scale.set(1, 1, Math.max(1, vel * dt * 1.5));
        O.position.set(x, T.y + 0.045, z);
        O.updateMatrix();
        segni.setMatrixAt(s++ % N, O.matrix);
        segni.instanceMatrix.needsUpdate = true;
        if (forte > 0.6 && prossima < 0) Object.assign(vive[n++ % M], { x, y: T.y, z, t: 0 });
      }
      if (prossima < 0) prossima = 0.045;
      let mosse = false;
      vive.forEach((v, i) => {
        if (v.t > 1.2) return;
        mosse = true;
        v.t += dt;
        O.rotation.set(0, i, 0, 'YXZ');
        O.scale.setScalar(v.t > 1.2 ? 0 : 0.5 + v.t * 2.6 * (1.25 - v.t));
        O.position.set(v.x, v.y + 0.3 + v.t * 0.9, v.z);
        O.updateMatrix();
        nuvole.setMatrixAt(i, O.matrix);
      });
      if (mosse) nuvole.instanceMatrix.needsUpdate = true;
    }
  };
}

// guardarsi intorno: mouse premuto e trascinato (o dito), un tasto per guardare dietro, levetta destra del controller.
// Positivo = a sinistra; lasciando si torna avanti
export function creaSguardo(tela, { dietro, controller }) {
  let trascina = null,
    mouse = 0,
    sguardo = 0;
  tela.addEventListener('pointerdown', e => {
    trascina = e.clientX;
    mouse = sguardo;
    tela.setPointerCapture(e.pointerId);
  });
  tela.addEventListener('pointermove', e => {
    if (trascina === null) return;
    // un terzo della scena = guardare di lato; due terzi = dietro
    mouse = Math.max(-Math.PI, Math.min(Math.PI, mouse - ((e.clientX - trascina) / tela.clientWidth) * 4.7));
    trascina = e.clientX;
  });
  for (const nome of ['pointerup', 'pointercancel']) tela.addEventListener(nome, () => (trascina = null));
  tela.addEventListener('contextmenu', e => e.preventDefault());
  return {
    get angolo() {
      return sguardo;
    },
    muovi(dt) {
      const p = controller(),
        x = p?.axes[2] || 0,
        y = p?.axes[3] || 0;
      let voluto = 0;
      if (trascina !== null) voluto = mouse;
      else if (dietro()) voluto = Math.PI;
      // la levetta si punta dove si vuole guardare: sinistra, destra, giù = dietro
      else if (Math.hypot(x, y) > 0.35) voluto = Math.atan2(-x, -y);
      // da un lato all'altro passando per dietro si prende la strada corta
      let manca = voluto - sguardo;
      if (Math.abs(manca) > Math.PI && voluto) manca -= Math.sign(manca) * 2 * Math.PI;
      sguardo += manca * (1 - Math.exp(-dt * 11));
      if (Math.abs(sguardo) > Math.PI) sguardo -= Math.sign(sguardo) * 2 * Math.PI;
    }
  };
}

// specchietto: quello che c'è dietro, disegnato a parte e rovesciato come in uno specchio vero. cornice = il riquadro
// della pagina dove va messo
export function creaSpecchio(renderer, cornice) {
  const immagine = new THREE.WebGLRenderTarget(924, 280, { samples: 4, type: THREE.HalfFloatType });
  const dietro = new THREE.PerspectiveCamera(24, 3.3, 0.3, 900);
  const vetro = new THREE.Scene(),
    piatta = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const forma = new THREE.PlaneGeometry(2, 2),
    uv = forma.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
  vetro.add(new THREE.Mesh(forma, new THREE.MeshBasicMaterial({ map: immagine.texture, depthTest: false })));
  let pari = false,
    fatta = false,
    dove = null, // il posto della cornice: si rilegge due volte al secondo, chiederlo sempre fa rifare i conti della pagina
    largo = 0,
    alto0 = 0,
    lettoAt = 0,
    intera = [0, 0];
  return {
    // la cornice è stata spostata: il posto si rilegge subito
    spostato() {
      dove = null;
    },
    // turno: se tocca a lui (chi non lo dice: un fotogramma sì e uno no)
    disegna(scena, auto, mia, si, turno = (pari = !pari)) {
      if (cornice.hidden === si) cornice.hidden = !si;
      if (!si) return void ((fatta = false), (dove = null));
      // un fotogramma sì e uno no: in uno specchietto non si nota e costa metà
      if (turno || !fatta) {
        fatta = true;
        const sh = Math.sin(auto.h),
          ch = Math.cos(auto.h),
          sale = sh * (auto.gx || 0) + ch * (auto.gz || 0),
          alto = (auto.y || 0) + 1.15 * Math.max(1, (auto.def?.alto ?? 1) * 0.9);
        dietro.position.set(auto.x - sh * 1.2, alto - sale * 1.2, auto.z - ch * 1.2);
        dietro.lookAt(auto.x - sh * 20, alto - 0.9 - sale * 20, auto.z - ch * 20);
        const vista = mia?.visible;
        if (mia) mia.visible = false;
        // le ombre sono quelle appena fatte per la scena: non si rifanno
        const ombreSi = renderer.shadowMap.autoUpdate;
        renderer.shadowMap.autoUpdate = false;
        renderer.setRenderTarget(immagine);
        renderer.render(scena, dietro);
        renderer.setRenderTarget(null);
        renderer.shadowMap.autoUpdate = ombreSi;
        if (mia) mia.visible = vista;
      }
      const adesso = performance.now();
      if (!dove || adesso - lettoAt > 500 || largo !== innerWidth || alto0 !== innerHeight) {
        const s = renderer.domElement.getBoundingClientRect(),
          r = cornice.getBoundingClientRect();
        dove = [r.left - s.left + 3, s.bottom - r.bottom + 3, r.width - 6, r.height - 6];
        [largo, alto0, lettoAt] = [innerWidth, innerHeight, adesso];
        intera = [s.width, s.height];
      }
      renderer.autoClear = false;
      renderer.setScissorTest(true);
      renderer.setScissor(...dove);
      renderer.setViewport(...dove);
      renderer.render(vetro, piatta);
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, ...intera);
      renderer.autoClear = true;
    }
  };
}

// la telecamera in salita e in discesa. Le auto hanno y (quota) e gx, gz (quanto sale il terreno verso x e z)
export function creaPendio() {
  const sale = (a, v) => v.x * (a.gx || 0) + v.z * (a.gz || 0);
  let gx = 0,
    gz = 0;
  return {
    riparti(a) {
      gx = a.gx || 0;
      gz = a.gz || 0;
    },
    // da dietro la telecamera si inclina un attimo dopo l'auto: arrivando a una salita la si vede alzarsi davanti.
    // camPos e camGuarda arrivano come se fosse in piano; suolo = quota sotto la telecamera
    daDietro(a, dt, camPos, camGuarda, suolo) {
      const k = 1 - Math.exp(-dt * 4);
      gx += ((a.gx || 0) - gx) * k;
      gz += ((a.gz || 0) - gz) * k;
      for (const v of [camPos, camGuarda]) v.y += (a.y || 0) + (v.x - a.x) * gx + (v.z - a.z) * gz;
      camPos.y = Math.max(camPos.y, suolo + 1);
    },
    // una direzione in piano, piegata come la strada sotto l'auto
    lungo(a, v) {
      v.y = sale(a, v);
      return v;
    },
    // quanto è inclinata di lato l'auto per chi guarda da dentro
    fianco: (a, sguardo) =>
      Math.atan(Math.cos(a.h + sguardo) * (a.gx || 0) - Math.sin(a.h + sguardo) * (a.gz || 0))
  };
}
