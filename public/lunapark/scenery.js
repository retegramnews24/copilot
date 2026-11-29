// Lunapark: quello che sta lontano, fino all'orizzonte (richiesta del proprietario: «dall'alto la vista è spezzata»).
// Mare che arriva all'orizzonte e riflette il cielo della sera e il sole (al posto del piano `mare` che finiva a
// 600 m), terra sotto tutto (niente vuoto oltre la città), catene di montagne a più file sempre più chiare nella foschia
// con le lucine dei paesi, e il vetro delle cabine della ruota quasi trasparente (prima faceva un alone grigio).
import * as THREE from 'three';

// colori del cielo (gli stessi di main.js): l'orizzonte e la foschia si fondono con il cielo
export const SKY = { top: [0.03, 0.05, 0.16], mid: [0.16, 0.1, 0.32], low: [0.55, 0.25, 0.3], haze: '#3a2548' };
const SKY_GLSL = `
  vec3 skyCol(vec3 d, vec3 sun){
    float h = clamp(d.y, -0.2, 1.0);
    vec3 c = mix(vec3(${SKY.low}), vec3(${SKY.mid}), smoothstep(0.0, 0.18, h));
    c = mix(c, vec3(${SKY.top}), smoothstep(0.18, 0.7, h));
    float s = max(dot(d, sun), 0.0);
    c += vec3(1.0, 0.45, 0.15) * pow(s, 6.0) * 0.55 * (1.0 - smoothstep(0.0, 0.35, h));
    c += vec3(1.0, 0.7, 0.4) * pow(s, 300.0) * 2.0;
    return c;
  }`;

// rumore semplice e ripetibile (niente Math.random: le montagne sono sempre le stesse)
function hash(n) {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
}
function noise1(x) {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return hash(i) * (1 - u) + hash(i + 1) * u;
}
const ridge = x => {
  let v = 0;
  let a = 1;
  let f = 1;
  for (let o = 0; o < 5; o++) {
    v += a * (1 - Math.abs(noise1(x * f) * 2 - 1));
    a *= 0.5;
    f *= 2.1;
  }
  return v / 1.94;
};

export function makeScenery(scene, park, sunDir) {
  // ---------- mare ----------
  const old = park.getObjectByName('mare');
  if (old) old.visible = false;
  const seaUniforms = { time: { value: 0 }, sun: { value: sunDir } };
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(9000, 6000, 1, 1),
    new THREE.ShaderMaterial({
      uniforms: seaUniforms,
      fog: false,
      vertexShader: `varying vec3 wp; void main(){ vec4 w = modelMatrix * vec4(position,1.0); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec3 wp; uniform float time; uniform vec3 sun;
        ${SKY_GLSL}
        void main(){
          vec3 toEye = cameraPosition - wp;
          float dist = length(toEye);
          vec3 V = toEye / dist;
          // onde: somma di seni in direzioni diverse, più calme lontano
          // tante onde piccole in direzioni diverse (niente righe regolari), che lontano si calmano
          float k = 1.0 / (1.0 + dist * 0.012);
          vec2 p = wp.xz;
          vec2 g = vec2(0.0);
          float amp = 0.22, fr = 0.21;
          for (int i = 0; i < 9; i++) {
            float a = float(i) * 2.399 + 0.7;
            vec2 d = vec2(cos(a), sin(a) * 0.6 + 0.4 * sign(sin(a)));
            d = normalize(d);
            g += d * cos(dot(p, d) * fr + time * sqrt(fr * 9.8) + float(i) * 1.7) * amp;
            amp *= 0.72;
            fr *= 1.53;
          }
          vec3 N = normalize(vec3(-g.x * 0.18 * k, 1.0, -g.y * 0.18 * k));
          float fres = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
          vec3 R = reflect(-V, N);
          R.y = abs(R.y);
          vec3 deep = vec3(0.015, 0.03, 0.07);
          vec3 c = mix(deep, skyCol(R, sun), fres);
          // la scia del sole sull'acqua
          c += vec3(1.0, 0.6, 0.3) * pow(max(dot(R, sun), 0.0), 120.0) * 1.6;
          // foschia: lontano il mare diventa il cielo all'orizzonte
          vec3 hz = skyCol(normalize(vec3(-V.x, 0.0, -V.z)), sun);
          c = mix(c, hz, 1.0 - exp(-dist * 0.0009));
          gl_FragColor = vec4(c, 1.0);
        }`
    })
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, -0.22, -91 - 3000);
  scene.add(sea);

  // ---------- terra sotto tutto, dalla riva verso sud (niente vuoto oltre la città) ----------
  const land = new THREE.Mesh(
    new THREE.PlaneGeometry(9000, 4500),
    new THREE.MeshStandardMaterial({ color: '#1c1a22', roughness: 1 })
  );
  land.rotation.x = -Math.PI / 2;
  // ben sotto il marciapiede della città (−0,363) e la sabbia (fino a −0,6): a −0,35 da lontano sfarfallava
  land.position.set(0, -0.9, -91 + 2250);
  scene.add(land);

  // ---------- montagne: tre file attorno al lato di terra, sempre più chiare nella foschia ----------
  const hills = park.getObjectByName('citta_colline');
  hills?.traverse(m => {
    if (m.isMesh) m.material = new THREE.MeshStandardMaterial({ color: '#2b2a3a', roughness: 1 });
  });
  const rows = [
    { r: 520, h: 120, col: '#2a2338', seed: 3, lights: true },
    { r: 820, h: 210, col: '#3a2c4e', seed: 11 },
    { r: 1250, h: 330, col: '#4d3a5e', seed: 23 }
  ];
  for (const row of rows) {
    // un arco da ovest a est passando per sud (il nord è il mare), poi le punte scendono fino alla riva
    const N = 260;
    const pos = [];
    const idx = [];
    for (let i = 0; i <= N; i++) {
      const a = Math.PI * 0.03 + (i / N) * Math.PI * 0.94; // da est (0) a ovest (π) passando per sud
      const x = Math.cos(a) * row.r * 1.25;
      const z = -91 + Math.sin(a) * row.r;
      const edge = Math.min(1, Math.min(i, N - i) / 22); // verso la riva le montagne si abbassano
      const h = row.h * (0.25 + 0.75 * ridge(i * 0.09 + row.seed)) * (0.35 + 0.65 * edge);
      pos.push(x, -2, z, x, h, z);
      if (i < N) {
        const b = i * 2;
        idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    // colore che sfuma verso la cima, con la foschia della sera
    const m = new THREE.MeshBasicMaterial({ color: row.col, side: THREE.DoubleSide, fog: false });
    scene.add(new THREE.Mesh(g, m));
    // lucine dei paesi sulle pendici della prima fila
    if (row.lights) {
      const lp = [];
      for (let k = 0; k < 420; k++) {
        const i = Math.floor(hash(k * 3.1 + 7) * N);
        const a = Math.PI * 0.03 + (i / N) * Math.PI * 0.94;
        const top = pos[(i * 2 + 1) * 3 + 1];
        const y = top * (0.05 + 0.45 * hash(k * 1.7));
        const rr = row.r * (0.97 - 0.02 * hash(k));
        lp.push(Math.cos(a) * rr * 1.25, y, -91 + Math.sin(a) * rr);
      }
      const lg = new THREE.BufferGeometry();
      lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
      scene.add(new THREE.Points(lg, new THREE.PointsMaterial({ color: '#ffd49a', size: 2.2, sizeAttenuation: false, fog: false })));
    }
  }

  // ---------- lontano, dalla ruota (richiesta del proprietario: «confondiamo meglio gli estremi della mappa») ----------
  // Dove finisce la città del modello (circa 160-230 m) comincia una periferia: palazzi bassi con le finestre accese,
  // sempre più radi verso le montagne, e i lampioni delle strade. La costa continua a destra e a sinistra con la
  // spiaggia e le luci del lungomare fino all'orizzonte. Tutto leggero (un solo InstancedMesh, punti per le luci).
  {
    // facciata con le finestre (accese e spente), disegnata una volta
    const cv = document.createElement('canvas');
    cv.width = 64;
    cv.height = 128;
    const g = cv.getContext('2d');
    g.fillStyle = '#26222e';
    g.fillRect(0, 0, 64, 128);
    for (let y = 4; y < 124; y += 10)
      for (let x = 4; x < 60; x += 8) {
        const k = hash(x * 13.1 + y * 7.7);
        g.fillStyle = k > 0.55 ? (k > 0.85 ? '#ffe2a8' : '#f4b86a') : '#141219';
        g.fillRect(x, y, 5, 6);
      }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    const mat = new THREE.MeshStandardMaterial({ color: '#8a8396', map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.55, roughness: 0.9 });
    const geo = new THREE.BoxGeometry(1, 1, 1);
    geo.translate(0, 0.5, 0);
    const list = [];
    // anelli attorno al centro della città (0, 60), solo dal lato di terra (z > −70) e fuori dalla città del modello
    for (let k = 0; k < 2600 && list.length < 1500; k++) {
      const a = Math.PI * (-0.06 + 1.12 * hash(k * 1.31 + 0.5));
      const r = 200 + 300 * Math.pow(hash(k * 2.77 + 1.9), 0.8);
      const x = Math.cos(a) * r * 1.2;
      const z = 60 + Math.sin(a) * r;
      if (z < -75) continue;
      if (Math.abs(x) < 175 && z < 200) continue; // lì c'è la città del modello
      if ((x / 1.25) ** 2 + (z + 91) ** 2 > 470 * 470) continue; // davanti alle montagne, non dentro
      const far = (r - 200) / 300;
      const w = 7 + 10 * hash(k * 5.3);
      const d = 7 + 10 * hash(k * 6.1);
      const h = (6 + 26 * hash(k * 3.7) ** 2) * (1 - 0.5 * far);
      list.push({ x, z, w, d, h, rot: hash(k * 9.9) * 0.4 - 0.2 + Math.atan2(x, z - 60) });
    }
    const inst = new THREE.InstancedMesh(geo, mat, list.length);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const Y = new THREE.Vector3(0, 1, 0);
    list.forEach((b, i) => {
      q.setFromAxisAngle(Y, b.rot);
      m4.compose(new THREE.Vector3(b.x, -0.3, b.z), q, new THREE.Vector3(b.w, b.h, b.d));
      inst.setMatrixAt(i, m4);
    });
    inst.frustumCulled = false;
    scene.add(inst);
    // lampioni delle strade della periferia: file di luci lungo strade a raggiera e ad anello
    const lp = [];
    for (let s = 0; s < 14; s++) {
      const a = Math.PI * (-0.05 + (1.1 * s) / 13);
      for (let r = 190; r < 520; r += 12) {
        const x = Math.cos(a) * r * 1.2;
        const z = 60 + Math.sin(a) * r;
        if (z > -75 && !(Math.abs(x) < 175 && z < 200) && (x / 1.25) ** 2 + (z + 91) ** 2 < 470 * 470) lp.push(x, 5, z);
      }
    }
    for (const r of [240, 330, 430]) {
      for (let a = -0.05 * Math.PI; a < 1.05 * Math.PI; a += 14 / r) {
        const x = Math.cos(a) * r * 1.2;
        const z = 60 + Math.sin(a) * r;
        if (z > -75 && !(Math.abs(x) < 175 && z < 200) && (x / 1.25) ** 2 + (z + 91) ** 2 < 470 * 470) lp.push(x, 5, z);
      }
    }
    // la costa: lungomare con le luci a destra e a sinistra del parco, fino a 2 km
    for (const side of [-1, 1])
      for (let x = 85; x < 2200; x += 9) lp.push(side * x, 4, -58 - 6 * Math.sin(x * 0.004));
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    scene.add(new THREE.Points(lg, new THREE.PointsMaterial({ color: '#ffcf8f', size: 2, sizeAttenuation: false, fog: true })));
    // la spiaggia che continua lungo la costa
    const sandM = new THREE.MeshStandardMaterial({ color: '#8a7358', roughness: 1 });
    for (const side of [-1, 1]) {
      const sand = new THREE.Mesh(new THREE.PlaneGeometry(2200, 36), sandM);
      sand.rotation.x = -Math.PI / 2;
      // da dove finisce la spiaggia del modello (x ±230), così non si sovrappone e non sfarfalla
      sand.position.set(side * (230 + 1100), -0.3, -78);
      scene.add(sand);
    }
  }

  // ---------- vetro delle cabine della ruota: quasi trasparente, una faccia sola (niente alone grigio) ----------
  // senza luci: il sole basso sopra il mare faceva un alone chiaro sul vetro dalla parte del mare (richiesta del
  // proprietario, 29 novembre: toglierlo)
  const glass = new THREE.MeshBasicMaterial({
    color: '#dfeefa',
    transparent: true,
    opacity: 0.06,
    depthWrite: false,
    side: THREE.FrontSide
  });
  park.traverse(o => {
    if (o.isMesh && o.material?.name === 'vetro_cabina') {
      o.material = glass;
      o.renderOrder = 2;
    }
  });

  return {
    update(t) {
      seaUniforms.time.value = t;
    }
  };
}
