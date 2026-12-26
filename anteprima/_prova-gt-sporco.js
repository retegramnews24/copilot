// Binotto GT, terra e ghiaia (docs/binotto-gt.md, «Fisica da pista»): per ora solo nella pagina di prova. Pezzetti
// attaccati alle gomme che se ne vanno piano piano tornando in pista (auto.ruote[].sporca e .sassi, li conta la fisica),
// quello che le ruote alzano e qualche schizzo leggero sullo schermo.
import * as THREE from 'three';

const RUOTE = ['ruota_AS', 'ruota_AD', 'ruota_PS', 'ruota_PD'],
  PEZZI = 150, // per ruota
  VOLO = 400,
  NUVOLE = 300;
const TERRA = ['#4a3420', '#5d4228', '#3a2918', '#6b4e30', '#56682f'], // l'ultimo è erba
  GHIAIA = ['#a89a80', '#8d8069', '#c2b69c', '#77705f', '#988d78'];
const limita = (x, a, b) => Math.max(a, Math.min(b, x));
const caso = (a, b) => a + (b - a) * Math.random();
const uno = lista => lista[Math.floor(Math.random() * lista.length)];

export function creaSporco(tela) {
  const O = new THREE.Object3D(),
    tinta = new THREE.Color(),
    zero = new THREE.Matrix4().makeScale(0, 0, 0),
    forma = new THREE.DodecahedronGeometry(1, 0),
    opaco = new THREE.MeshLambertMaterial({ color: 0xffffff });

  // --- sulle gomme: ogni pezzetto ha la sua soglia, quindi spariscono uno per volta e non tutti insieme
  const raggioLuce = new THREE.Raycaster(),
    partenza = new THREE.Vector3(),
    verso = new THREE.Vector3(),
    chiaro = new THREE.Color('#a89a80');
  let montate = null;
  function attacca(gruppo) {
    const ruote = RUOTE.map(n => gruppo.getObjectByName(n));
    if (ruote.some(r => !r)) return null;
    return ruote.map(r => {
      r.geometry.computeBoundingBox();
      const b = r.geometry.boundingBox,
        raggio = (b.max.y - b.min.y) / 2,
        mezzo = (b.max.x + b.min.x) / 2,
        largo = (b.max.x - b.min.x) / 2;
      const m = new THREE.InstancedMesh(forma, opaco, PEZZI);
      m.frustumCulled = false;
      // il punto della gomma dove sta il pezzetto si trova con un raggio da fuori: battistrada e spalle sono curvi
      const nuda = new THREE.Mesh(r.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })),
        tocca = (x, y, z, verso) => {
          raggioLuce.set(partenza.set(x, y, z), verso);
          return raggioLuce.intersectObject(nuda, false)[0]?.point;
        };
      const pezzi = Array.from({ length: PEZZI }, (_, i) => {
        const giro = caso(0, Math.PI * 2),
          cy = Math.cos(giro),
          cz = Math.sin(giro),
          fianco = i % 3 === 0, // un terzo sulla spalla della gomma, il resto sul battistrada
          lato = Math.random() < 0.5 ? -1 : 1,
          d = raggio * caso(0.8, 0.96);
        const p = fianco
          ? tocca(mezzo + lato * largo * 2, cy * d, cz * d, verso.set(-lato, 0, 0))
          : tocca(
              mezzo + caso(-0.85, 0.85) * largo,
              cy * raggio * 2,
              cz * raggio * 2,
              verso.set(0, -cy, -cz)
            );
        return {
          posto: p ? [p.x, p.y, p.z] : [mezzo, cy * raggio * 0.98, cz * raggio * 0.98],
          giro,
          grande: caso(0.009, 0.016) + 0.015 * Math.random() ** 3,
          piatto: caso(0.45, 0.9),
          soglia: (i + 0.5) / PEZZI,
          sasso: Math.random(),
          colori: [uno(TERRA), uno(GHIAIA)]
        };
      });
      nuda.material.dispose();
      pezzi.forEach((_, i) => (m.setMatrixAt(i, zero), m.setColorAt(i, tinta.set('#000'))));
      r.add(m); // gira e sterza con la ruota
      const pulita = r.material; // velo di polvere: un colore appena acceso su tutta la ruota
      r.material = pulita.clone();
      return { r, pulita, m, pezzi, livello: -1, sassi: -1 };
    });
  }
  function ridisegna(R, livello, sassi) {
    if (Math.abs(livello - R.livello) < 0.004 && Math.abs(sassi - R.sassi) < 0.02) return;
    R.livello = livello;
    R.sassi = sassi;
    R.pezzi.forEach((p, i) => {
      const c = limita((livello - p.soglia * 0.93) / 0.07, 0, 1), // si rimpicciolisce, poi si stacca
        ghiaia = p.sasso < sassi;
      O.position.set(...p.posto);
      O.rotation.set(p.giro, p.sasso * 6, 0);
      const g = p.grande * c * (ghiaia ? 0.95 : 1.2);
      O.scale.set(g * 1.2, g * p.piatto, g);
      O.updateMatrix();
      R.m.setMatrixAt(i, O.matrix);
      R.m.setColorAt(i, tinta.set(p.colori[ghiaia ? 1 : 0]));
    });
    R.r.material.emissive?.copy(tinta.set('#6b4e30').lerp(chiaro, sassi)).multiplyScalar(0.17 * livello);
    R.m.visible = livello > 0.001;
    R.m.instanceMatrix.needsUpdate = R.m.instanceColor.needsUpdate = true;
  }

  // --- quello che le ruote alzano: sassi, zolle e una nuvola di polvere
  const volo = new THREE.InstancedMesh(forma, opaco, VOLO);
  volo.frustumCulled = false;
  const voli = Array.from({ length: VOLO }, () => ({ t: 9 }));
  for (let i = 0; i < VOLO; i++) (volo.setMatrixAt(i, zero), volo.setColorAt(i, tinta.set('#000')));
  const nuvole = new THREE.Points(
    new THREE.BufferGeometry(),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { alto: { value: 600 } },
      vertexShader: `attribute vec3 tinta; attribute vec2 stato; varying vec4 c; uniform float alto;
        void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); c = vec4(tinta, stato.y);
          gl_Position = projectionMatrix * p;
          // un po' più vicina di dov'è: se no l'asfalto la taglia con una riga netta
          vec4 q = projectionMatrix * vec4(p.xy, min(-0.4, p.z + stato.x * 0.45), 1.0); gl_Position.z = q.z / q.w * gl_Position.w;
          gl_PointSize = min(alto * 0.6, stato.x * alto * projectionMatrix[1][1] / max(0.5, -p.z)); }`,
      fragmentShader: `varying vec4 c;
        void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = c.a * (1.0 - smoothstep(0.1, 1.0, d));
          if (a < 0.004) discard; gl_FragColor = vec4(c.rgb, a);
          #include <colorspace_fragment>
        }`
    })
  );
  nuvole.frustumCulled = false;
  for (const [nome, n] of [
    ['position', 3],
    ['tinta', 3],
    ['stato', 2]
  ])
    nuvole.geometry.setAttribute(nome, new THREE.BufferAttribute(new Float32Array(NUVOLE * n), n));
  const fumi = Array.from({ length: NUVOLE }, () => ({ t: 9, dura: 1 }));
  const bianco = new THREE.Color('#dcdcdc');
  let nv = 0,
    nf = 0;

  // --- schizzi sullo schermo: pochi, trasparenti, più ai bordi che in mezzo
  const pennello = tela.getContext('2d');
  let macchie = [],
    pulito = true,
    prossima = 0;
  function macchia(ghiaia) {
    let x, y;
    do {
      x = Math.random();
      y = Math.random();
    } while (Math.hypot(x - 0.5, (y - 0.5) * 1.1) < 0.3); // la strada davanti resta libera
    const grande = ghiaia ? caso(0.002, 0.005) : caso(0.003, 0.009) + 0.012 * Math.random() ** 5;
    macchie.push({
      x,
      y,
      grande,
      colore: uno(ghiaia ? GHIAIA : TERRA.slice(0, 4)),
      t: 0,
      dura: caso(1.8, 4.5),
      forza: ghiaia ? 0.5 : 0.62,
      // bordo storto: un cerchio perfetto sembrerebbe un bottone
      bordo: Array.from({ length: 9 }, () => caso(0.55, 1.15)),
      gocce: Array.from({ length: ghiaia ? 1 : 3 }, () => [caso(-3, 3), caso(-3, 3), caso(0.15, 0.4)])
    });
    if (macchie.length > 90) macchie.shift();
  }
  function schermo(dt, quanto) {
    if (!macchie.length) {
      if (!pulito) pennello.clearRect(0, 0, tela.width, tela.height);
      pulito = true;
      return;
    }
    pulito = false;
    const W = Math.round(tela.clientWidth),
      H = Math.round(tela.clientHeight);
    if (tela.width !== W || tela.height !== H) ((tela.width = W), (tela.height = H));
    pennello.clearRect(0, 0, W, H);
    macchie = macchie.filter(m => (m.t += dt) < m.dura);
    for (const m of macchie) {
      const resta = 1 - m.t / m.dura,
        r = m.grande * W,
        x = m.x * W,
        y = m.y * H + 14 * (m.t / m.dura); // cola appena
      pennello.globalAlpha =
        Math.min(1, quanto) * m.forza * Math.min(1, m.t / 0.05) * Math.min(1, resta * 1.6);
      pennello.fillStyle = m.colore;
      pennello.beginPath();
      const punti = m.bordo.map((b, i) => {
          const a = (i / m.bordo.length) * Math.PI * 2;
          return [x + Math.cos(a) * r * b, y + Math.sin(a) * r * b];
        }),
        meta = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      pennello.moveTo(...meta(punti.at(-1), punti[0]));
      punti.forEach((p, i) => pennello.quadraticCurveTo(...p, ...meta(p, punti[(i + 1) % punti.length])));
      for (const [gx, gy, g] of m.gocce) {
        pennello.moveTo(x + gx * r + g * r, y + gy * r);
        pennello.arc(x + gx * r, y + gy * r, g * r, 0, 7);
      }
      pennello.fill();
    }
    pennello.globalAlpha = 1;
  }

  function lancia(a, w, ghiaia, forza, sh, ch) {
    const v = voli[nv++ % VOLO],
      gira = Math.max(0, w.giro * a.def.raggio); // la gomma butta indietro quanto gira
    const px = a.x + sh * (w.dx - 0.2) + ch * (w.dy + caso(-0.12, 0.12)),
      pz = a.z + ch * (w.dx - 0.2) - sh * (w.dy + caso(-0.12, 0.12));
    const avanti = a.u * caso(0.35, 0.8) - Math.max(0, gira - a.u) * caso(0.2, 0.5),
      lato = a.v * 0.5 + caso(-1.4, 1.4);
    Object.assign(v, {
      t: 0,
      dura: caso(0.5, 0.9),
      x: px,
      y: a.y + 0.08,
      z: pz,
      terra: a.y,
      vx: sh * avanti + ch * lato,
      vy: caso(0.8, 1.6) + forza * caso(0.5, 2.6),
      vz: ch * avanti - sh * lato,
      grande: ghiaia ? caso(0.012, 0.028) : caso(0.014, 0.042),
      gira: caso(-14, 14)
    });
    volo.setColorAt((nv - 1) % VOLO, tinta.set(uno(ghiaia ? GHIAIA : TERRA)));
    volo.instanceColor.needsUpdate = true;
  }
  function polvere(a, w, ghiaia, forza, sh, ch) {
    Object.assign(fumi[nf++ % NUVOLE], {
      t: 0,
      dura: caso(0.7, 1.3) * (ghiaia ? 1.2 : 0.8),
      x: a.x + sh * w.dx + ch * w.dy + caso(-0.2, 0.2),
      y: a.y + 0.25,
      z: a.z + ch * w.dx - sh * w.dy + caso(-0.2, 0.2),
      vx: sh * a.u * 0.25,
      vz: ch * a.u * 0.25,
      forza: (ghiaia ? 0.22 : 0.15) * forza,
      largo: 0.7,
      cresce: 1.9,
      sale: 0.5,
      tinta: new THREE.Color(ghiaia ? '#b3a68b' : '#7a6448')
    });
  }
  // fumo bianco delle gomme che strisciano: più slittano, più è fitto. Nel burnout riempie tutto dietro l'auto
  function fumo(a, w, forza, sh, ch) {
    const indietro = a.burnout ? -caso(0.5, 2.6) : a.u * 0.3,
      lato = caso(-0.7, 0.7);
    Object.assign(fumi[nf++ % NUVOLE], {
      t: 0,
      dura: caso(1.1, 1.9) * (a.burnout ? 1.5 : 1),
      x: a.x + sh * (w.dx - 0.25) + ch * (w.dy + caso(-0.15, 0.15)),
      y: a.y + 0.2,
      z: a.z + ch * (w.dx - 0.25) - sh * (w.dy + caso(-0.15, 0.15)),
      vx: sh * indietro + ch * lato,
      vz: ch * indietro - sh * lato,
      forza: 0.19 * forza,
      largo: 0.5,
      cresce: a.burnout ? 3.4 : 2.3,
      sale: a.burnout ? 1.5 : 0.8,
      tinta: bianco
    });
  }

  return {
    monta(scena) {
      scena.add(volo, nuvole);
    },
    // l'auto è cambiata: le ruote nuove arrivano appena il modello è pronto
    vesti() {
      montate?.forEach(R => {
        R.m.removeFromParent();
        R.m.dispose();
        R.r.material.dispose();
        R.r.material = R.pulita;
      });
      montate = null;
    },
    // quanto = schizzi sullo schermo, alza = sassi, zolle e polvere, gomme = fumo delle gomme (0-2, 1 = normale)
    passo(a, gruppo, dt, { quanto, alza, gomme }) {
      montate ??= gruppo && a.ruote[0].sporca !== undefined ? attacca(gruppo) : null;
      const vel = Math.hypot(a.u, a.v),
        sh = Math.sin(a.h),
        ch = Math.cos(a.h);
      let fuori = 0,
        sassi = 0;
      a.ruote.forEach((w, i) => {
        const sporca = w.sporca || 0;
        if (montate) ridisegna(montate[i], sporca, w.sassi || 0);
        const ghiaia = w.fondo === 'ghiaia',
          vuoto = Math.max(0, Math.abs(w.giro) * a.def.raggio - Math.abs(a.u)),
          corre = Math.min(1, (vel + vuoto) / 22);
        if (ghiaia || w.fondo === 'erba') {
          fuori += corre / 4;
          if (ghiaia) sassi++;
          const forza = Math.min(1, corre * (0.5 + 0.5 * Math.max(w.scivola, w.slitta)));
          if (Math.random() < dt * 48 * forza * alza) lancia(a, w, ghiaia, forza, sh, ch);
          if (Math.random() < dt * (ghiaia ? 20 : 10) * forza * alza) polvere(a, w, ghiaia, forza, sh, ch);
        } else if (sporca > 0.02 && Math.random() < dt * 0.5 * (vel + (w.striscia || 0)) * sporca * alza)
          lancia(a, w, Math.random() < w.sassi, 0.35 * corre, sh, ch); // si stacca dalla gomma
      });

      for (const w of a.ruote) {
        const forte = (w.scivola || 0) * Math.min(1, (w.striscia ?? vel) / 9);
        if (
          gomme &&
          forte > 0.45 &&
          w.fondo !== 'erba' &&
          w.fondo !== 'ghiaia' &&
          Math.random() < dt * 38 * forte
        )
          fumo(a, w, Math.min(2.2, forte * gomme), sh, ch);
      }

      let mosse = false;
      voli.forEach((v, i) => {
        if (v.t > v.dura || v.t > 8) return;
        mosse = true;
        v.t += dt;
        v.vy -= 9.81 * dt;
        v.x += v.vx * dt;
        v.y += v.vy * dt;
        v.z += v.vz * dt;
        if (v.y < v.terra + 0.02 && v.vy < 0) {
          v.y = v.terra + 0.02;
          v.vy *= -0.3;
          v.vx *= 0.6;
          v.vz *= 0.6;
        }
        O.position.set(v.x, v.y, v.z);
        O.rotation.set(v.gira * v.t, i, v.gira * 0.6 * v.t);
        O.scale.setScalar(v.t > v.dura ? 0 : v.grande * Math.min(1, (v.dura - v.t) / 0.15));
        O.updateMatrix();
        volo.setMatrixAt(i, O.matrix);
      });
      if (mosse) volo.instanceMatrix.needsUpdate = true;

      const { position, tinta: colore, stato } = nuvole.geometry.attributes;
      nuvole.material.uniforms.alto.value = tela.clientHeight * Math.min(1.75, devicePixelRatio);
      nuvole.visible = false;
      fumi.forEach((f, i) => {
        if (f.t > f.dura) return void stato.setXY(i, 0, 0);
        nuvole.visible = true;
        f.t += dt;
        const k = f.t / f.dura;
        f.x += f.vx * dt * (1 - k);
        f.z += f.vz * dt * (1 - k);
        position.setXYZ(i, f.x, f.y + f.sale * k, f.z);
        colore.setXYZ(i, f.tinta.r, f.tinta.g, f.tinta.b);
        stato.setXY(i, f.largo + f.cresce * Math.sqrt(k), f.forza * Math.min(1, k * 8) * Math.max(0, 1 - k));
      });
      position.needsUpdate = colore.needsUpdate = stato.needsUpdate = true;

      prossima -= dt * fuori * quanto;
      if (fuori > 0.1 && quanto > 0 && prossima < 0) {
        macchia(Math.random() * 4 * fuori < sassi * fuori);
        prossima = caso(0.04, 0.16);
      }
      schermo(dt, quanto);
    },
    get macchie() {
      return macchie.length;
    }
  };
}
