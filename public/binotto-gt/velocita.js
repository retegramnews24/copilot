// Binotto GT, la sensazione di velocità (docs/binotto-gt.md, «Fisica da pista»): la
// telecamera NON si allontana (richiesta del proprietario): la velocità la danno il mondo e la scena. Ogni effetto ha il
// suo cursore e a zero non costa niente.
import * as THREE from 'three';

const limita = (x, a, b) => Math.max(a, Math.min(b, x));

export function creaVelocita(renderer) {
  let s = 0, // quanto si va forte: 0 fino a 40 km/h, 1 a 250
    tempo = 0;

  // --- sfocatura: ogni punto del mondo si allunga di quanto si sposta mentre l'otturatore è aperto. Il punto lontano in
  // cui si va resta fermo, l'asfalto vicino scorre. Quello che sta nella scatola dell'auto resta nitido
  const quadro = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  quadro.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const u = {
    immagine: { value: quadro.texture },
    punti: { value: new THREE.Vector2() },
    fondo: { value: quadro.depthTexture },
    versoMondo: { value: new THREE.Matrix4() },
    versoAuto: { value: new THREE.Matrix4() },
    versoSchermo: { value: new THREE.Matrix4() },
    mossa: { value: new THREE.Vector3() },
    scatola: { value: new THREE.Vector3() },
    mezzo: { value: new THREE.Vector3() },
    // le altre auto vicine: si sfocano solo di quanto si muovono rispetto a chi gioca
    altre: { value: [0, 1, 2, 3].map(() => new THREE.Matrix4()) },
    mosse: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) },
    quante: { value: 0 }
  };
  const foglio = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: u,
      depthFunc: THREE.AlwaysDepth,
      vertexShader: 'varying vec2 q; void main() { q = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `
        varying vec2 q;
        uniform sampler2D immagine;
        uniform vec2 punti;
        uniform highp sampler2D fondo;
        uniform mat4 versoMondo, versoAuto, versoSchermo;
        uniform vec3 mossa, scatola, mezzo, mosse[4];
        uniform mat4 altre[4];
        uniform int quante;
        int qualeAltra(vec2 p, float d) {
          for (int i = 0; i < 4; i++) {
            if (i >= quante) break;
            vec4 a = altre[i] * vec4(vec3(p, d) * 2.0 - 1.0, 1.0);
            if (all(lessThan(abs(a.xyz / a.w - mezzo), scatola))) return i;
          }
          return -1;
        }
        bool sullAuto(vec2 p, float d) {
          vec4 a = versoAuto * vec4(vec3(p, d) * 2.0 - 1.0, 1.0);
          return all(lessThan(abs(a.xyz / a.w - mezzo), scatola));
        }
        void main() {
          vec4 mio = texture2D(immagine, q);
          float d = texture2D(fondo, q).r;
          gl_FragDepth = d; // i nomi, disegnati dopo, restano dietro alle cose vicine
          gl_FragColor = mio;
          if (d < 0.99999 && !sullAuto(q, d)) {
            vec4 w = versoMondo * vec4(vec3(q, d) * 2.0 - 1.0, 1.0);
            vec4 c = versoSchermo * vec4(w.xyz / w.w, 1.0);
            int altra = qualeAltra(q, d);
            vec3 passo = mossa;
            for (int i = 0; i < 4; i++) if (i == altra) passo = mosse[i];
            vec4 m = versoSchermo * vec4(passo, 0.0);
            vec2 v = 0.5 * (m.xy * c.w - c.xy * m.w) / (c.w * c.w);
            v *= min(1.0, 0.11 / max(1e-5, length(v)));
            // si legge un punto ogni 8, tra 4 e 10: dove il mondo è quasi fermo non serve di più
            float lungo = length(v * punti);
            if (lungo > 0.75) {
            int quanti = int(clamp(ceil(lungo / 8.0), 4.0, 10.0));
            float sparso = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
            vec4 somma = vec4(mio.rgb, 1.0);
            for (int i = 0; i < 10; i++) {
              if (i >= quanti) break;
              vec2 p = q + v * ((float(i) + sparso) / float(quanti) - 0.5);
              if (p.x < 0.0 || p.y < 0.0 || p.x > 1.0 || p.y > 1.0) continue;
              float dp = texture2D(fondo, p).r;
              if (sullAuto(p, dp) || (quante > 0 && qualeAltra(p, dp) != altra)) continue;
              somma += vec4(texture2D(immagine, p).rgb, 1.0);
            }
            gl_FragColor = vec4(somma.rgb / somma.a, 1.0);
            }
          }
          #include <colorspace_fragment>
        }`
    })
  );
  foglio.frustumCulled = false;
  const piatta = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    posa = new THREE.Matrix4(),
    grande = new THREE.Vector2(),
    assi = [0, 1, 2].map(() => new THREE.Vector3()),
    corsa = new THREE.Vector3(); // velocità dell'auto nel mondo

  // --- scie nell'aria: pulviscolo fermo nel mondo che si allunga passando accanto
  const N = 130,
    GIRO = 44,
    CODA = 2.4; // metri dal centro dell'auto alla coda: è la coda che deve restare grande uguale
  const forma = new THREE.BufferGeometry(),
    punti = new Float32Array(N * 6),
    granelli = Array.from({ length: N }, () => [
      Math.random() * GIRO,
      0.25 + Math.random() * 1.7, // basse: contro il cielo sembrerebbero pioggia
      Math.random() * GIRO
    ]);
  forma.setAttribute('position', new THREE.BufferAttribute(punti, 3).setUsage(THREE.DynamicDrawUsage));
  const scie = new THREE.LineSegments(
    forma,
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })
  );
  scie.frustumCulled = false;
  const giro = (x, c) => c + ((((x - c) % GIRO) + GIRO * 1.5) % GIRO) - GIRO / 2;

  return {
    get forte() {
      return s;
    },
    // scena o pista nuova
    monta(scena) {
      scena.add(scie);
    },
    muovi(auto, dt, K, ferma) {
      const vel = Math.hypot(auto.u, auto.v),
        x = limita((vel - 11) / 58, 0, 1);
      s += (x - s) * Math.min(1, dt * 5);
      tempo += dt;
      const sh = Math.sin(auto.h),
        ch = Math.cos(auto.h);
      corsa.set(sh * auto.u + ch * auto.v, 0, ch * auto.u - sh * auto.v);
      corsa.y = corsa.x * (auto.gx || 0) + corsa.z * (auto.gz || 0);
      if (ferma) corsa.set(0, 0, 0);
      scie.visible = K.aria > 0 && s > 0.25 && !ferma;
      if (!scie.visible) return;
      scie.material.opacity = 0.4 * K.aria * limita((s - 0.25) / 0.6, 0, 1);
      const cx = auto.x + sh * 14,
        cz = auto.z + ch * 14,
        lungo = 0.02 + 0.02 * K.aria;
      granelli.forEach(([gx, gy, gz], i) => {
        const px = giro(gx, cx),
          pz = giro(gz, cz),
          y = (auto.y || 0) + gy + (px - auto.x) * (auto.gx || 0) + (pz - auto.z) * (auto.gz || 0);
        // vicino all'auto niente: le righe le passerebbero attraverso
        const l = Math.hypot(px - auto.x, pz - auto.z) < 3.5 ? 0 : lungo;
        punti.set([px, y, pz, px - corsa.x * l, y - corsa.y * l, pz - corsa.z * l], i * 6);
      });
      forma.attributes.position.needsUpdate = true;
    },
    // telecamera da dietro: distanza fissa. Più bassa col cursore, uguale a ogni velocità. «Il mondo si allarga»: l'obiettivo
    // si apre e la telecamera si avvicina quanto basta perché l'auto resti grande uguale
    // base = campo visivo scelto da chi gioca
    daDietro(alta, K, base = 60) {
      const campo = base + 15 * K.campo * s,
        k = Math.tan((base * Math.PI) / 360) / Math.tan((campo * Math.PI) / 360);
      const bassa = alta - 0.6 * K.bassa;
      return {
        campo,
        dietro: CODA + (5.9 - CODA) * k,
        alta: 1 + (bassa - 1) * k,
        guarda: 1 + 0.12 * K.bassa
      };
    },
    campoDentro: (K, base = 62) => base + 13 * K.campo * s,
    // piccoli colpi della strada, più svelti e più forti con la velocità; cordoli ed erba di più
    trema(camera, auto, K, dentro) {
      if (!K.trema || s < 0.02) return;
      const sotto = auto.ruote.filter(w => !['asfalto', 'cemento', 'fuga'].includes(w.fondo)).length / 4;
      const f = K.trema * (s * s + sotto * s * 1.5) * (dentro ? 0.35 : 1),
        t = tempo;
      camera.position.y += f * 0.016 * (Math.sin(t * 83) + 0.7 * Math.sin(t * 127 + 1));
      camera.position.x += f * 0.007 * Math.sin(t * 71 + 2);
      camera.rotateZ(f * 0.0022 * Math.sin(t * 61 + 0.5));
      camera.rotateX(f * 0.0016 * Math.sin(t * 97));
    },
    disegna(scena, camera, auto, K, altre = []) {
      if (!(K.scia > 0)) return void renderer.render(scena, camera);
      // anche da fermi si passa di qui, senza sfocare: passare da una strada all'altra appena partiti faceva preparare
      // in quel momento tutti i materiali (un blocco a circa 10 km/h)
      const mosso = corsa.lengthSq() < 9 ? 0 : 1;
      renderer.getDrawingBufferSize(grande);
      if (quadro.width !== grande.x || quadro.height !== grande.y) quadro.setSize(grande.x, grande.y);
      u.punti.value.copy(grande);
      // i nomi sopra le auto (strato 1) si disegnano dopo, se no la sfocatura li renderebbe illeggibili
      const strati = camera.layers.mask,
        nomi = camera.layers.isEnabled(1) && altre.length;
      if (nomi) camera.layers.disable(1);
      renderer.setRenderTarget(quadro);
      renderer.render(scena, camera);
      renderer.setRenderTarget(null);
      u.versoMondo.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
      u.versoSchermo.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      // gli assi dell'auto, inclinati come la strada
      const mette = q => {
        const sh = Math.sin(q.h),
          ch = Math.cos(q.h),
          gx = auto.gx || 0,
          gz = auto.gz || 0;
        assi[1].set(-gx, 1, -gz).normalize();
        assi[2].set(sh, sh * gx + ch * gz, ch).normalize();
        assi[0].crossVectors(assi[1], assi[2]);
        return posa
          .makeBasis(...assi)
          .setPosition(q.x, q.y || 0, q.z)
          .invert();
      };
      mette(auto);
      u.versoAuto.value.multiplyMatrices(posa, u.versoMondo.value);
      const D = auto.def.sagoma;
      u.scatola.value.set(D.largo / 2 + 0.2, 1.2, (D.davanti + D.dietro) / 2 + 0.15);
      u.mezzo.value.set(0, 1.25, (D.davanti - D.dietro) / 2);
      // otturatore aperto fino a un trentesimo di secondo, uguale a ogni numero di fotogrammi
      const apre = mosso * (K.scia / 30) * (0.35 + 0.65 * s),
        vicine = altre.filter(q => (q.x - auto.x) ** 2 + (q.z - auto.z) ** 2 < 1600).slice(0, 4);
      u.mossa.value.copy(corsa).multiplyScalar(apre);
      u.quante.value = vicine.length;
      vicine.forEach((q, i) => {
        u.altre.value[i].multiplyMatrices(mette(q), u.versoMondo.value);
        const sh = Math.sin(q.h),
          ch = Math.cos(q.h);
        u.mosse.value[i]
          .set(corsa.x - sh * q.u - ch * q.v, 0, corsa.z - ch * q.u + sh * q.v)
          .multiplyScalar(apre);
      });
      renderer.render(foglio, piatta);
      if (!nomi) return;
      const cielo = scena.background;
      scena.background = null;
      camera.layers.set(1);
      renderer.autoClear = false;
      const ombreSi = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false; // già fatte
      renderer.render(scena, camera);
      renderer.shadowMap.autoUpdate = ombreSi;
      renderer.autoClear = true;
      camera.layers.mask = strati;
      scena.background = cielo;
    }
  };
}
