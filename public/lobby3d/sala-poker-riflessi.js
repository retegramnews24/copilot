// Riflessi della sala poker con la grafica Media e Alta (docs/poker.md, «Riflessi più veri»); la Bassa resta come
// prima. Tre cose:
// - Riflessi al loro posto: la foto a 360° della sala (sala-poker.js, riflessi) è fatta da un punto solo; prima ogni
//   cosa lucida la leggeva come se la stanza fosse infinitamente lontana e i riflessi «scivolavano». Ora la direzione
//   del riflesso si fa arrivare sulle pareti della stanza (una scatola: pavimento, soffitto e muri) e da lì si guarda
//   nella foto: nello specchio, sulla lacca e sul marmo le cose stanno dove sono davvero.
// - Foto più nitida: 256 punti per lato invece di 128 (fotoLato).
// - Specchi veri, solo con la Alta: il parquet e lo specchio dietro il barman riflettono la sala disegnata una seconda
//   volta dalla camera specchiata (a metà risoluzione), al posto della foto, con la loro lucidità.
import * as THREE from 'three';
import { livelloGrafica } from './grafica.js?v=cdbe513da0';
import { programmiIntermediPronti } from './bagliore.js?v=113e5d1c58';

// quanto riflette il pavimento rispetto alla foto (il parquet ha i riflessi della foto al 35%: lucidi in sala-poker.js)
const SPECCHIO = 1;

export const fotoLato = () => (livelloGrafica() === 'bassa' ? 128 : 256);

export function creaRiflessi({ soloSala }) {
  const u = {
    scatolaAccesa: { value: 0 },
    scatolaMin: { value: new THREE.Vector3() },
    scatolaMax: { value: new THREE.Vector3() },
    scatolaCentro: { value: new THREE.Vector3() }
  };
  let livello = '',
    controllo = 0,
    dentro = false,
    disegnando = false;
  const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

  // il riflesso dalla scatola della stanza (parallasse): dal punto del pezzo, lungo la direzione del riflesso, fino
  // alla parete; poi la direzione dal centro della foto a quel punto
  const scatola = `
    if (scatolaAccesa > 0.5) {
      vec3 d = normalize(reflectVec);
      vec3 a = (scatolaMax - vMondoR) / d, b = (scatolaMin - vMondoR) / d;
      vec3 f = max(a, b);
      reflectVec = vMondoR + d * min(min(f.x, f.y), f.z) - scatolaCentro;
    }`;

  function aggiungi(m, chiave, fn) {
    const prima = m.onBeforeCompile,
      k = m.customProgramCacheKey();
    m.onBeforeCompile = (sh, r) => {
      prima.call(m, sh, r);
      fn(sh);
    };
    m.customProgramCacheKey = () => k + '|' + chiave;
    m.needsUpdate = true;
  }

  function base(sh) {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMondoR;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvMondoR = worldPosition.xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vMondoR; uniform float scatolaAccesa; uniform vec3 scatolaMin, scatolaMax, scatolaCentro;`
      )
      .replace(
        '#include <envmap_physical_pars_fragment>',
        THREE.ShaderChunk.envmap_physical_pars_fragment.replace(
          'reflectVec = inverseTransformDirection( reflectVec, viewMatrix );',
          'reflectVec = inverseTransformDirection( reflectVec, viewMatrix );' + scatola
        )
      );
  }

  // superfici a specchio (solo Alta, da dentro la sala): il parquet e lo specchio dietro il barman. Per ognuna, a ogni
  // fotogramma in cui si vede, la sala si disegna una seconda volta dalla camera specchiata nel suo piano (a metà
  // risoluzione, come il Reflector di three.js) e il materiale la usa al posto della foto, sfocata secondo la sua
  // lucidità. onde: quanto il parquet, che non è piatto come un vetro, piega un po' il riflesso.
  const piani = [];
  function piano(onde) {
    const p = {
      u: {
        specchioMappa: { value: null },
        specchioMatrice: { value: new THREE.Matrix4() },
        specchioForza: { value: 0 },
        specchioOnde: { value: onde }
      },
      rt: null,
      pezzo: null,
      punto: new THREE.Vector3(),
      normale: new THREE.Vector3()
    };
    piani.push(p);
    return p;
  }
  const pav = piano(0.02),
    vetro = piano(0);

  function specchio(p) {
    return sh => {
      Object.assign(sh.uniforms, p.u);
      sh.vertexShader = sh.vertexShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform mat4 specchioMatrice; varying vec4 vSpecchio;'
        )
        .replace(
          '#include <worldpos_vertex>',
          '#include <worldpos_vertex>\nvSpecchio = specchioMatrice * worldPosition;'
        );
      sh.fragmentShader = sh.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform sampler2D specchioMappa; uniform float specchioForza, specchioOnde; varying vec4 vSpecchio;`
        )
        .replace(
          '#include <lights_fragment_maps>',
          `#include <lights_fragment_maps>
          if (specchioForza > 0.0) {
            vec2 sUv = vSpecchio.xy / vSpecchio.w + normal.xz * specchioOnde;
            radiance = textureLod(specchioMappa, sUv, material.roughness * 4.0).rgb * specchioForza;
          }`
        );
    };
  }

  // i materiali della sala con la foto dei riflessi (sala-poker.js, riflessi); parquet e vetro dello specchio anche
  // il riflesso vero
  function prepara(materiale, pezzo) {
    if (materiale.userData.scatola) return;
    materiale.userData.scatola = true;
    aggiungi(materiale, 'scatola', base);
    if (pezzo === 'pavimento') aggiungi(materiale, 'specchio', specchio(pav));
    if (materiale.name === 'sp_specchio') aggiungi(materiale, 'specchio', specchio(vetro));
  }

  // la scatola della stanza (da pavimento e soffitto), il centro della foto e i due specchi, in coordinate della Lobby
  function stanza(pavimento, soffitto, centro, vetroSpecchio) {
    const box = new THREE.Box3().setFromObject(pavimento).union(new THREE.Box3().setFromObject(soffitto));
    u.scatolaMin.value.copy(box.min);
    u.scatolaMax.value.copy(box.max);
    centro.getWorldPosition(u.scatolaCentro.value);
    pav.pezzo = pavimento;
    pav.punto.set(0, box.min.y, 0);
    pav.normale.set(0, 1, 0);
    // lo specchio: il lato più sottile della sua scatola è la normale, girata verso il centro della stanza
    if (vetroSpecchio) {
      vetro.pezzo = vetroSpecchio;
      const b = new THREE.Box3().setFromObject(vetroSpecchio),
        s = b.getSize(new THREE.Vector3());
      b.getCenter(vetro.punto);
      const asse = s.x < s.y && s.x < s.z ? 'x' : s.y < s.z ? 'y' : 'z';
      vetro.normale.set(0, 0, 0)[asse] = Math.sign(u.scatolaCentro.value[asse] - vetro.punto[asse]) || 1;
    }
    for (const p of piani) {
      if (!p.pezzo) continue;
      // lo specchio si disegna subito prima del pezzo, cioè solo quando il pezzo è inquadrato
      const prima = p.pezzo.onBeforeRender;
      p.pezzo.onBeforeRender = (r, s, c, ...resto) => {
        prima.call(p.pezzo, r, s, c, ...resto);
        // non durante la foto a 360° (si disegna in un cubo) né dentro un altro specchio
        const cubo = r.getRenderTarget()?.isWebGLCubeRenderTarget;
        // (12 dicembre 2026, «dentro la sala poker scatta tanto in Alta»): ogni specchio si ridisegna al massimo 30
        // volte al secondo (a 60 fotogrammi, uno sì e uno no: il riflesso resta, costa la metà) e solo quando i
        // programmi per le immagini intermedie sono pronti (bagliore.js), se no il primo disegno li preparava di colpo
        const ora = performance.now();
        if (
          p.u.specchioForza.value > 0 &&
          dentro &&
          !disegnando &&
          !cubo &&
          c.isPerspectiveCamera &&
          programmiIntermediPronti() &&
          ora - (p.ultimo || 0) > 30
        ) {
          p.ultimo = ora;
          disegnaSpecchio(p, r, s, c);
        }
      };
    }
  }

  const cam = new THREE.PerspectiveCamera(),
    misura = new THREE.Vector2(),
    occhio = new THREE.Vector3(),
    vista = new THREE.Vector3(),
    mira = new THREE.Vector3(),
    giro = new THREE.Matrix4(),
    taglio = new THREE.Plane(),
    clip = new THREE.Vector4(),
    q = new THREE.Vector4();
  cam.userData.specchio = true; // la telecamera dei riflessi: non è quella di chi guarda (sala-poker.js, televisore)
  // i pezzi visibili col vetro vero (transmission), cercati ogni 3 secondi (bicchieri e bottiglie vanno e vengono)
  let vetriLista = [],
    vetriQuando = 0;
  function vetriVeri(scena) {
    const ora = performance.now();
    if (ora - vetriQuando > 3000) {
      vetriQuando = ora;
      vetriLista = [];
      scena.traverseVisible(o => {
        if (o.isMesh && [].concat(o.material).some(m => m?.transmission > 0)) vetriLista.push(o);
      });
    }
    return vetriLista.filter(o => o.visible);
  }
  // come Reflector.onBeforeRender di three.js (examples/jsm/objects/Reflector.js), col piano dato
  function disegnaSpecchio(p, r, scena, camera) {
    occhio.setFromMatrixPosition(camera.matrixWorld);
    vista.subVectors(p.punto, occhio);
    if (vista.dot(p.normale) > 0) return; // lo guardo da dietro
    vista.reflect(p.normale).negate().add(p.punto);
    giro.extractRotation(camera.matrixWorld);
    mira.set(0, 0, -1).applyMatrix4(giro).add(occhio);
    mira.subVectors(p.punto, mira).reflect(p.normale).negate().add(p.punto);
    cam.position.copy(vista);
    cam.up.set(0, 1, 0).applyMatrix4(giro).reflect(p.normale);
    cam.lookAt(mira);
    cam.far = camera.far;
    cam.updateMatrixWorld();
    cam.projectionMatrix.copy(camera.projectionMatrix);
    p.u.specchioMatrice.value.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    // piano vicino obliquo: si disegna solo quello che sta davanti allo specchio (non il muro dietro)
    taglio.setFromNormalAndCoplanarPoint(p.normale, p.punto).applyMatrix4(cam.matrixWorldInverse);
    clip.set(taglio.normal.x, taglio.normal.y, taglio.normal.z, taglio.constant);
    const e = cam.projectionMatrix.elements;
    q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    clip.multiplyScalar(2 / clip.dot(q));
    e[2] = clip.x;
    e[6] = clip.y;
    e[10] = clip.z + 1 - 0.003;
    e[14] = clip.w;
    // il parquet a metà risoluzione (il riflesso è comunque sfocato), il vetro dello specchio intero; tutti e due coi
    // bordi smussati (12 dicembre: a metà e senza smussare, nello specchio del bar le mensole facevano gli «scalini»)
    r.getDrawingBufferSize(misura);
    const scala = p.u.specchioOnde.value > 0 ? 0.5 : 1;
    const w = Math.max(1, Math.round(misura.x * scala)),
      h = Math.max(1, Math.round(misura.y * scala));
    if (!p.rt) {
      p.rt = new THREE.WebGLRenderTarget(w, h, {
        type: THREE.HalfFloatType,
        samples: 4,
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter
      });
      p.u.specchioMappa.value = p.rt.texture;
    } else if (p.rt.width !== w || p.rt.height !== h) p.rt.setSize(w, h);
    const prima = r.getRenderTarget(),
      faccia = r.getActiveCubeFace(),
      liv = r.getActiveMipmapLevel(),
      vis = p.pezzo.visible;
    disegnando = true;
    p.pezzo.visible = false;
    // niente vetro vero dentro gli specchi: three.js lì rifaceva da capo le immagini del vetro a ogni disegno (224
    // in 2 secondi su Telegram per computer, gli scatti della sala poker con la Alta; 12 dicembre 2026). Nel riflesso
    // mancano solo bicchieri e bottiglie
    const vetri = vetriVeri(scena);
    for (const v of vetri) v.visible = false;
    try {
      r.setRenderTarget(p.rt);
      r.clear();
      soloSala(() => r.render(scena, cam));
    } finally {
      for (const v of vetri) v.visible = true;
      p.pezzo.visible = vis;
      disegnando = false;
      r.setRenderTarget(prima, faccia, liv);
    }
  }

  // a ogni fotogramma (sala-poker.js, update): la grafica scelta e se sono dentro la sala
  function aggiorna(dt, qui) {
    dentro = qui;
    controllo -= dt;
    if (controllo <= 0) {
      controllo = 0.5;
      livello = livelloGrafica();
    }
    u.scatolaAccesa.value = livello !== 'bassa' ? 1 : 0;
    const specchiPronti = livello === 'alta' && programmiIntermediPronti();
    for (const p of piani) p.u.specchioForza.value = specchiPronti && qui && p.pezzo ? SPECCHIO : 0;
  }

  function libera() {
    for (const p of piani) {
      p.rt?.dispose();
      p.rt = null;
    }
  }

  return { prepara, stanza, aggiorna, libera };
}
