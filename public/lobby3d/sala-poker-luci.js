// Luci calcolate della sala poker (docs/poker.md, «Luci calcolate»), solo con la grafica Media e Alta (grafica.js):
// la Bassa resta la sala di prima. Blender (blender/sala_poker_luci.py) ha calcolato quanta luce arriva su ogni punto
// dei pezzi fermi della sala da ogni gruppo di luci, con ombre morbide e luce che rimbalza, e l'ha salvata in
// models/sala-poker-luci.webp: R lampadario, G applique e bar, B caminetto (radice quadrata della luce, il bianco
// vale «massimi» di sala-poker-luci.json), A ombra d'ambiente. Il gioco moltiplica ogni canale per il colore e
// l'intensità scelti dal tablet (e per il tremolio del fuoco) e lo mette al posto della luce diretta delle lampade
// sui pezzi fermi. Il riflesso lucido delle lampade (vernice, ottone, marmo) resta quello del gioco.
import * as THREE from 'three';
import { livelloGrafica } from './grafica.js?v=fb7efd13bc';

// i pezzi calcolati in Blender (FERMI di blender/sala_poker_luci.py)
const FERMI = new Set([
  'pavimento',
  'soffitto',
  'boiserie',
  'vetrate',
  'tappeto',
  'bancone',
  'mobile_bar',
  'credenza',
  'mobiletto',
  'caminetto',
  'quadro_0',
  'quadro_1',
  'quadro_2',
  'televisore',
  'bastoni_tende',
  'macchina_caffe',
  'specchio',
  ...[0, 1, 2, 3, 4, 5].flatMap(k => [`sgabello_bar_${k}`, `sgabello_bar_base_${k}`])
]);
// quanta luce generale della Lobby (cielo e riflessi d'ambiente) resta sui pezzi calcolati: il rimbalzo della luce
// adesso c'è già nel calcolo
const AMBIENTE = 0.5;
// in Blender la luce cala col quadrato della distanza, nel gioco più piano: un po' più forte, per una sala
// luminosa come quella della grafica Bassa
const FORZA = 1.4;

export function creaLuciCalcolate() {
  const nero = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  nero.channel = 1; // la seconda mappa UV (uv1), come la mappa vera
  nero.needsUpdate = true;
  const u = {
    luciMappa: { value: nero },
    luciAccese: { value: 0 }, // 0 = sala di prima (Bassa), 1 = luci calcolate
    luciL: { value: new THREE.Color(0, 0, 0) },
    luciA: { value: new THREE.Color(0, 0, 0) },
    luciF: { value: new THREE.Color(0, 0, 0) },
    // la luce del televisore acceso: cambia di continuo, quindi non è nel calcolo di Blender ma fatta qui, dal vivo
    luciTvPos: { value: new THREE.Vector3() },
    luciTvCol: { value: new THREE.Color(0, 0, 0) }
  };
  let massimi = null,
    carica = null,
    cadute = 0,
    controllo = 0,
    livello = '';
  const clonati = new Map();

  // il pezzo del programma grafico: dopo le luci del gioco, la luce diretta diffusa dei pezzi fermi lascia il posto
  // a quella calcolata; la luce generale si abbassa e prende l'ombra d'ambiente
  function cambia(sh) {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMondoL;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvMondoL = (modelMatrix * vec4(transformed, 1.0)).xyz;'
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <lights_fragment_maps>',
        `#include <lights_fragment_maps>
        vec4 luciT = texture2D(luciMappa, vLightMapUv);`
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        {
          vec3 cotta = luciL * luciT.r * luciT.r + luciA * luciT.g * luciT.g + luciF * luciT.b * luciT.b;
          // televisore: come una luce puntiforme di three (cala col quadrato della distanza), con l'ombra d'ambiente
          vec3 tvL = luciTvPos - vMondoL;
          float tvD2 = max(dot(tvL, tvL), 0.04);
          vec3 nMondo = inverseTransformDirection(geometryNormal, viewMatrix);
          cotta += luciTvCol * max(dot(nMondo, tvL * inversesqrt(tvD2)), 0.0) / tvD2 * RECIPROCAL_PI * luciT.a;
          float ombra = mix(1.0, ${AMBIENTE.toFixed(2)} * luciT.a, luciAccese);
          reflectedLight.indirectDiffuse *= ombra;
          reflectedLight.indirectSpecular *= mix(1.0, luciT.a, luciAccese);
          reflectedLight.directDiffuse *= 1.0 - luciAccese;
          reflectedLight.indirectDiffuse += luciAccese * cotta * material.diffuseColor;
        }`
      )
      .replace(
        '#include <lightmap_pars_fragment>',
        `#include <lightmap_pars_fragment>
        uniform sampler2D luciMappa; uniform float luciAccese; uniform vec3 luciL, luciA, luciF, luciTvPos, luciTvCol;
        varying vec3 vMondoL;`
      );
  }

  // i pezzi fermi della sala prendono una copia dei loro materiali con le luci calcolate (gli stessi materiali
  // servono anche a pezzi che si muovono, come le bottiglie, che restano con le luci del gioco)
  function prepara(sala) {
    sala.traverse(o => {
      // un pezzo con più materiali arriva come gruppo col nome del pezzo e un pezzo per materiale (bancone_1, …)
      const fermo = FERMI.has(o.name) || (!o.parent?.isMesh && FERMI.has(o.parent?.name));
      if (!o.isMesh || !fermo) return;
      const g = o.geometry;
      // dove il modello non aveva una mappa per le texture, quella delle luci è la prima
      if (!g.getAttribute('uv1') && g.getAttribute('uv')) g.setAttribute('uv1', g.getAttribute('uv'));
      const copia = m => {
        if (!clonati.has(m)) {
          const c = m.clone();
          c.lightMap = nero; // solo per avere la seconda mappa UV nel programma: la luce la mette cambia()
          c.lightMapIntensity = 0;
          c.onBeforeCompile = cambia;
          c.customProgramCacheKey = () => 'luci-calcolate';
          clonati.set(m, c);
        }
        return clonati.get(m);
      };
      o.material = Array.isArray(o.material) ? o.material.map(copia) : copia(o.material);
    });
  }

  function caricaMappa() {
    const qui = u => new URL('models/' + u, import.meta.url).href;
    carica = Promise.all([
      fetch(qui('sala-poker-luci.json')).then(r => r.json()),
      new THREE.TextureLoader().loadAsync(qui('sala-poker-luci.webp'))
    ])
      .then(([j, tex]) => {
        tex.flipY = false; // come le texture del glb
        tex.colorSpace = THREE.NoColorSpace;
        tex.channel = 1;
        tex.needsUpdate = true;
        massimi = j.massimi;
        u.luciMappa.value = tex;
        for (const c of clonati.values()) c.lightMap = tex;
      })
      .catch(() => {
        // senza la mappa la sala resta quella di prima; si richiede come in luci-calcolate.js
        if (++cadute <= 5) setTimeout(() => (carica = null), cadute * 10000);
      });
  }

  // a ogni fotogramma: colori e intensità come le luci del gioco (luce bianca di Blender = 1)
  function aggiorna({ lampadario, applique, fuoco, fuocoBase, tv }, dt) {
    if (tv) {
      tv.getWorldPosition(u.luciTvPos.value);
      u.luciTvCol.value.copy(tv.color).multiplyScalar(tv.visible ? tv.intensity : 0);
    }
    controllo -= dt;
    if (controllo <= 0) {
      controllo = 0.5; // la grafica si cambia dalle Impostazioni: basta guardarla ogni mezzo secondo
      livello = livelloGrafica();
      if (livello !== 'bassa' && !carica) caricaMappa();
    }
    const acceso = livello !== 'bassa' && massimi ? 1 : 0;
    u.luciAccese.value = acceso;
    if (!acceso) return;
    // le luci del gioco (sala-poker.js) danno l'intensità: lampadario 24 a 100, applique 5, fuoco 4,2 col tremolio
    u.luciL.value
      .copy(lampadario.color)
      .multiplyScalar((lampadario.intensity / 24) * massimi.lampadario * FORZA);
    u.luciA.value.copy(applique.color).multiplyScalar((applique.intensity / 5) * massimi.applique * FORZA);
    u.luciF.value
      .copy(fuoco.color)
      .multiplyScalar(fuoco.visible ? (fuoco.intensity / fuocoBase) * massimi.fuoco * FORZA : 0);
  }

  return { prepara, aggiorna };
}
