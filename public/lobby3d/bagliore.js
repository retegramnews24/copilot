// Bagliore (bloom) della Lobby 3D, solo con la grafica Alta (grafica.js, docs/finiture-lobby.md, «Grafica»): le cose
// molto luminose (lampadine, neon, fuoco, riflessi forti) si allargano in un alone morbido, come negli occhi e
// nelle macchine fotografiche. Le altre grafiche disegnano come prima, senza passaggi in più. I pezzi di three.js
// per il bagliore si scaricano la prima volta che serve.
import * as THREE from 'three';

// quanto deve essere luminoso un punto per fare alone (luce prima della resa «da cinema»), quanto è forte e largo
// (12 dicembre: prima 1 · 0,35 · 0,45, troppo alone per il proprietario: «non è realistico»)
const SOGLIA = 2.2,
  FORZA = 0.14,
  RAGGIO = 0.15;

// colori da film (sui colori dello schermo, dopo la resa «da cinema»): un po' di contrasto con la curva morbida delle
// pellicole, ombre appena fredde e luci appena calde, colori un filo più pieni, i bordi dello schermo un po' più scuri
// come in un obiettivo vero. Tutto leggero: CONTRASTO 0 · TONI 0 · SATURA 1 · VIGNETTA 0 = come prima.
const CONTRASTO = 0.12,
  TONI = 0.035,
  SATURA = 1.06,
  VIGNETTA = 0.22;
const FILM = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader:
    'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;varying vec2 vUv;
    void main(){vec4 t=texture2D(tDiffuse,vUv);vec3 c=t.rgb;
      c=mix(c,c*c*(3.-2.*c),${CONTRASTO.toFixed(3)});
      float l=dot(c,vec3(.2126,.7152,.0722));
      c+=vec3(-1.,.15,1.)*${TONI.toFixed(3)}*(1.-l)*(1.-l)+vec3(1.,.4,-.6)*${TONI.toFixed(3)}*l*l;
      c=mix(vec3(l),c,${SATURA.toFixed(3)});
      vec2 d=vUv-.5;c*=1.-${VIGNETTA.toFixed(3)}*smoothstep(.25,.75,dot(d,d)*2.);
      gl_FragColor=vec4(clamp(c,0.,1.),t.a);}`
};

// scalda(): prepara di nuovo i programmi grafici di tutte le sale per l'immagine intermedia (luci.js, ripara). Finché
// non ha finito si disegna come la Media: il bagliore si accende quando è pronto, senza fermare la Lobby (12 dicembre
// 2026: al primo disegno col bagliore tutta la scena rifaceva i suoi programmi di colpo, 4,4 s fermi su un computer).
// pronti i programmi per le immagini intermedie (bagliore e specchi della sala poker usano la stessa specie di
// immagine): gli specchi aspettano questo, se no il loro primo disegno li preparava di colpo (6 s fermi su un computer)
let intermediPronti = false;
export const programmiIntermediPronti = () => intermediPronti;

// livello: la grafica scelta (anche prima del primo disegno); pronti: per quale immagine sono pronti i programmi
// (luci.js, preparataPer: l'immagine intermedia, null per lo schermo)
export function creaBagliore({
  renderer,
  scene,
  camera,
  scalda = () => null,
  livello = () => '',
  pronti = () => undefined
}) {
  let composer = null,
    fxaa = null,
    carica = null,
    lato = '',
    caldo = false,
    scaldando = null,
    livelloOra = '';
  const misura = new THREE.Vector2();

  function prepara() {
    carica = Promise.all([
      import('../vendor/three/addons/postprocessing/EffectComposer.js'),
      import('../vendor/three/addons/postprocessing/RenderPass.js'),
      import('../vendor/three/addons/postprocessing/UnrealBloomPass.js'),
      import('../vendor/three/addons/postprocessing/OutputPass.js'),
      import('../vendor/three/addons/postprocessing/ShaderPass.js'),
      import('../vendor/three/addons/shaders/FXAAShader.js')
    ])
      .then(
        ([
          { EffectComposer },
          { RenderPass },
          { UnrealBloomPass },
          { OutputPass },
          { ShaderPass },
          { FXAAShader }
        ]) => {
          // disegno in mezzi decimali (la luce sopra 1 resta) e con lo smussamento dei bordi, come lo schermo
          const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
          composer = new EffectComposer(renderer, rt);
          composer.addPass(new RenderPass(scene, camera));
          composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), FORZA, RAGGIO, SOGLIA));
          composer.addPass(new OutputPass()); // resa «da cinema» e colori dello schermo, come renderer.render
          composer.addPass(new ShaderPass(FILM)); // colori da film e vignettatura (punto 4, 12 dicembre)
          // bordi smussati alla fine (12 dicembre: «scalini» sulle righe molto luminose, come il bordo delle mensole: lo
          // smussamento del disegno in mezzi decimali fa la media prima della resa «da cinema» e lì non basta)
          fxaa = new ShaderPass(FXAAShader);
          composer.addPass(fxaa);
          // La scena si disegna sempre nella seconda immagine, l'unica con lo smussamento: nella prima passa solo un foglio
          // grande quanto lo schermo, che non ha bordi (30 dicembre 2026; prima i passaggi erano dispari, le due immagini si
          // scambiavano a ogni fotogramma e lo smussamento, 48 byte a punto, serviva a tutte e due)
          fxaa.needsSwap = false;
          composer.renderTarget1.samples = 0;
          composer.renderTarget1.depthBuffer = false;
        }
      )
      .catch(() => {}); // senza i pezzi si disegna come la grafica Media
  }

  function misuraGiusta() {
    renderer.getSize(misura);
    const k = misura.x + 'x' + misura.y + '@' + renderer.getPixelRatio();
    if (k === lato) return;
    lato = k;
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(misura.x, misura.y);
    const pr = renderer.getPixelRatio();
    fxaa?.material.uniforms.resolution.value.set(1 / (misura.x * pr), 1 / (misura.y * pr));
  }

  // Con la Alta scelta i pezzi del bagliore si scaricano subito: la preparazione sotto la schermata di caricamento li
  // aspetta (luci.js) e fa i programmi solo per l'immagine intermedia, non anche per lo schermo (12 dicembre 2026
  // notte: con la Alta si preparavano tutti due volte, e la seconda faceva i primi 20 secondi a scatti)
  function attendi() {
    if (livello() !== 'alta') return null;
    if (!carica) prepara();
    return carica;
  }

  // al posto di renderer.render(scene, camera)
  function disegna(liv) {
    livelloOra = liv;
    if (liv !== 'alta') {
      // dalla Alta a un'altra grafica: si disegna ancora col bagliore finché i programmi per lo schermo non sono
      // pronti (se la Lobby è partita con la Alta non ci sono), poi senza
      if (caldo && composer) {
        if (!scaldando)
          scaldando = Promise.resolve(scalda())
            .catch(() => {})
            .finally(() => {
              scaldando = null;
              if (livelloOra !== 'alta') caldo = intermediPronti = false; // tornando alla Alta si preparano di nuovo
            });
        misuraGiusta();
        return composer.render();
      }
      caldo = intermediPronti = false;
      return renderer.render(scene, camera);
    }
    if (!carica) prepara();
    // programmi già pronti per l'immagine intermedia (preparati sotto la schermata di caricamento): subito acceso
    if (composer && !caldo && !scaldando && pronti() === composer.renderTarget2)
      caldo = intermediPronti = true;
    if (composer && !caldo && !scaldando) {
      // la misura giusta subito (i programmi si preparano su questa immagine), poi i programmi delle sale
      misuraGiusta();
      scaldando = Promise.resolve(scalda())
        .catch(() => {})
        .finally(() => {
          scaldando = null;
          caldo = livelloOra === 'alta';
          intermediPronti = caldo;
        });
    }
    if (!composer || !caldo) return renderer.render(scene, camera);
    misuraGiusta();
    composer.render();
  }

  // l'immagine intermedia su cui si disegna con la Alta (luci.js ci prepara sopra i programmi), o null
  function bersaglio() {
    return (livelloOra || livello()) === 'alta' && composer ? composer.renderTarget2 : null;
  }

  function libera() {
    composer?.renderTarget1.dispose();
    composer?.renderTarget2.dispose();
    for (const p of composer?.passes || []) p.dispose?.();
    composer = null;
  }

  return { disegna, libera, bersaglio, attendi };
}
