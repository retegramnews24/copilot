// Ologramma a 360 gradi (prova; docs/finiture-lobby.md, «Monitor olografico a 360 gradi»), usato da
// _prova-olografico.html (da solo) e _prova-olografico-sala.html (dentro la Lobby 3D, appeso nella sala giochi).
//
// Il film riempie sempre tutta la sagoma del cilindro, da qualunque lato e altezza lo si guardi (richiesta del
// proprietario). Si disegna sulle facce davanti di un cilindro chiuso, quindi ogni punto della sagoma una volta sola;
// il film si prende dalla posizione sullo schermo dentro il riquadro della sagoma, ingrandito finché la copre tutta
// (16:9, tagliando quello che avanza). Così il film sembra stare dentro il volume e non sulle pareti, senza linea di
// chiusura. Righe sottili, tremolio, ogni tanto un piccolo strappo, un bordo di luce azzurra lungo i lati; si somma
// alla luce (additivo). Il riquadro si ricalcola prima di ogni disegno con la camera che sta disegnando
// (onBeforeRender), quindi funziona con qualunque camera e qualunque scena.
//
// creaOlogramma(THREE, video, { raggio, altezza }) -> Mesh: il centro del cilindro è l'origine della mesh.

export function creaOlogramma(THREE, video, { raggio = 0.6, altezza = 0.36 } = {}) {
  const tex = new THREE.VideoTexture(video);
  tex.colorSpace = THREE.SRGBColorSpace;
  const uniforms = {
    film: { value: tex },
    tempo: { value: 0 },
    riqMin: { value: new THREE.Vector2() },
    riqDim: { value: new THREE.Vector2(1, 1) }
  };
  const materiale = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    // scrive la profondità: quello che si disegna dopo (il filo, vedi copertoDallOlogramma) dietro l'ologramma non si
    // vede attraverso il film. Le facce dietro non si disegnano, quindi non si copre da solo.
    depthWrite: true,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    toneMapped: false,
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main(){
        vec4 p = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - p.xyz);
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: `
      uniform sampler2D film; uniform float tempo; uniform vec2 riqMin, riqDim; varying vec3 vN; varying vec3 vV;
      float caso(float x){ return fract(sin(x * 91.7) * 4375.85); }
      void main(){
        vec2 p = (gl_FragCoord.xy - riqMin) / riqDim;          // 0..1 dentro la sagoma
        float a = riqDim.x / riqDim.y, f = 16.0 / 9.0;
        vec2 uv = a > f ? vec2(p.x, 0.5 + (p.y - 0.5) * f / a) : vec2(0.5 + (p.x - 0.5) * a / f, p.y);
        float fascia = floor(uv.y * 40.0 + floor(tempo * 8.0) * 7.0);           // strappo: una fascia si sposta di lato
        if (caso(floor(tempo * 8.0)) > 0.93 && caso(fascia) > 0.8) uv.x += (caso(fascia + 3.0) - 0.5) * 0.04;
        vec3 c = texture2D(film, clamp(uv, 0.0, 1.0)).rgb;
        c = mix(c, c * vec3(0.7, 0.95, 1.15), 0.25);                              // tinta azzurra leggera
        c *= 0.85 + 0.15 * sin(gl_FragCoord.y * 1.6 - tempo * 6.0);               // righe sottili
        c *= 0.94 + 0.06 * sin(tempo * 37.0);                                     // tremolio
        float lato = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 3.0);      // bordo di luce sui lati
        c += vec3(0.05, 0.22, 0.32) * lato;
        gl_FragColor = vec4(c * 1.1, 1.0);
      }`
  });

  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(raggio, raggio, altezza, 96, 1, false), materiale);
  mesh.name = 'Ologramma';
  mesh.renderOrder = 2;
  mesh.frustumCulled = false;

  // punti del bordo in alto e in basso, per trovare il riquadro della sagoma sullo schermo
  const bordo = [];
  for (let i = 0; i < 48; i++)
    for (const y of [-altezza / 2, altezza / 2]) {
      const a = (i / 48) * Math.PI * 2;
      bordo.push(new THREE.Vector3(Math.cos(a) * raggio, y, Math.sin(a) * raggio));
    }
  const punto = new THREE.Vector3(), pixel = new THREE.Vector2(), vista = new THREE.Vector4();
  mesh.onBeforeRender = (renderer, _scena, camera) => {
    uniforms.tempo.value = performance.now() / 1000;
    // area del disegno in pixel: quella del bersaglio se si disegna su una texture, altrimenti la tela
    const bersaglio = renderer.getRenderTarget();
    if (bersaglio) vista.set(0, 0, bersaglio.width, bersaglio.height);
    else {
      renderer.getCurrentViewport(vista);
      renderer.getDrawingBufferSize(pixel);
      if (!vista.z) vista.set(0, 0, pixel.x, pixel.y);
    }
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const q of bordo) {
      punto.copy(q).applyMatrix4(mesh.matrixWorld).project(camera);
      x0 = Math.min(x0, punto.x); x1 = Math.max(x1, punto.x);
      y0 = Math.min(y0, punto.y); y1 = Math.max(y1, punto.y);
    }
    uniforms.riqMin.value.set(vista.x + ((x0 + 1) / 2) * vista.z, vista.y + ((y0 + 1) / 2) * vista.w);
    uniforms.riqDim.value.set(Math.max(1, ((x1 - x0) / 2) * vista.z), Math.max(1, ((y1 - y0) / 2) * vista.w));
  };
  mesh.userData.uniforms = uniforms;
  return mesh;
}

// Il filo (e ogni pezzo vicino all'ologramma) si disegna dopo l'ologramma, così il pezzo che gli sta dietro resta
// nascosto invece di vedersi attraverso il film (richiesta del proprietario: «la linea dentro non si deve vedere»).
// Diventa «trasparente» solo per entrare nel giro dei disegni dopo l'ologramma: resta pieno (opacità 1).
export function copertoDallOlogramma(oggetto) {
  oggetto.traverse(o => {
    if (!o.isMesh) return;
    o.renderOrder = 3;
    for (const m of [o.material].flat()) {
      m.transparent = true;
      m.opacity = 1;
      m.depthWrite = true;
    }
  });
}
