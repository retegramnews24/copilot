// Fuoco del caminetto della sala poker (docs/poker.md): le lingue di fuoco, le braci, le scintille e la luce che
// tremola, con tutti i valori regolabili (FUOCO). Lo usano la sala (sala-poker.js) e la pagina di prova
// anteprima/_prova-fuoco.html, dove il proprietario cerca l'effetto giusto coi cursori; i valori scelti si copiano qui.
// Le lingue di fuoco stanno sulle lamine del modello (caminetto_fiamme: sei lamine incrociate, UV da 0 a 1, base in
// basso). Due modi: 0 = il disegno delle fiamme (la trama del materiale sp_fiamme del modello) deformato dal rumore; 1 = fiamme fatte
// tutte dal rumore (niente disegno), con la scala di colori dal bianco-giallo della base al rosso in punta.
import * as THREE from 'three';

export const FUOCO = {
  modo: 1, // 0 disegno deformato, 1 fiamme di rumore
  altezza: 1.0, // quanto salgono le fiamme (1 = tutta la lamina)
  larghezza: 0.75, // quanto sono larghe alla base
  velocita: 1.6, // quanto salgono veloci le onde
  turbolenza: 0.55, // quanto si piegano e si spezzano
  luminosita: 1.6,
  base: '#fff1b0', // colore alla base (il più caldo)
  mezzo: '#ff8a1e',
  punta: '#c0200a',
  braci: 1.0, // quanto brillano le braci
  pulsoBraci: 0.5, // quanto pulsano
  luce: 4.2, // forza della luce del camino
  tremolio: 0.18, // quanto tremola la luce
  scintille: 40, // quante scintille (0 = niente)
  velScintille: 0.55
};

// vP: il punto della lamina, così ogni lamina ha le sue onde (le sei lamine sono un pezzo solo con le stesse UV)
const vert = `varying vec2 vUv;varying vec3 vP;void main(){vUv=uv;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const frag = `uniform sampler2D mappa;uniform float tempo,modo,altezza,larghezza,velocita,turbolenza,luminosita,seme,mappaGiu;
  uniform vec3 cBase,cMezzo,cPunta;varying vec2 vUv;varying vec3 vP;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}
  void main(){
    vec2 uv=vUv;
    float t=tempo*velocita+seme*7.+(vP.x*3.1+vP.z*5.3);
    if(modo<.5){
      vec2 q=uv*vec2(3.,2.)-vec2(0.,t);
      float r=n(q)*.6+n(q*2.1)*.4;
      vec2 d=vec2(uv.x+(r-.5)*.3*turbolenza*uv.y,uv.y*(.88+.24*r)/max(.2,altezza)-.04*sin(t*4.4+uv.x*9.));
      vec4 c=texture2D(mappa,vec2(d.x,mix(d.y,1.-d.y,mappaGiu)));
      float a=c.a*smoothstep(1.,.55,d.y+r*.25);
      gl_FragColor=vec4(c.rgb*(1.+.6*r)*a*luminosita,a);
      return;
    }
    // fiamme di rumore: il rumore sale, la forma si stringe verso l'alto, i bordi si strappano
    float y=uv.y/max(.2,altezza);
    float x=(uv.x-.5)/max(.1,larghezza);
    float r=fbm(vec2(uv.x*4.,uv.y*2.6-t));
    float r2=fbm(vec2(uv.x*9.+3.,uv.y*5.-t*1.7));
    x+=(r-.5)*turbolenza*y*1.4;
    float forma=1.-y-abs(x)*(1.6+y*1.2);
    float f=forma+(r2-.5)*turbolenza*.9+(r-.5)*.35;
    float a=smoothstep(0.,.35,f)*smoothstep(0.,.06,uv.y);
    vec3 col=mix(cPunta,cMezzo,smoothstep(.0,.35,f));
    col=mix(col,cBase,smoothstep(.35,.8,f));
    gl_FragColor=vec4(col*a*luminosita,a);
  }`;

export function createFuoco({ fiamme, braci, luce, mappa, scena }) {
  const p = { ...FUOCO };
  const tempo = { value: 0 };
  // le fiamme vanno dal basso (v 0) in alto (v 1); il modello glb arriva con le v girate (0 in alto): si raddrizzano
  // qui una volta, e la trama del glb (che non si gira da sola, flipY falso) si legge capovolta per restare giusta
  const uvGeo = fiamme?.geometry?.attributes?.uv;
  const posGeo = fiamme?.geometry?.attributes?.position;
  if (uvGeo && posGeo && !fiamme.userData.uvDritte) {
    let basso = 0,
      alto = 0;
    for (let i = 1; i < posGeo.count; i++) {
      if (posGeo.getY(i) < posGeo.getY(basso)) basso = i;
      if (posGeo.getY(i) > posGeo.getY(alto)) alto = i;
    }
    if (uvGeo.getY(basso) > uvGeo.getY(alto)) {
      for (let i = 0; i < uvGeo.count; i++) uvGeo.setY(i, 1 - uvGeo.getY(i));
      uvGeo.needsUpdate = true;
    }
    fiamme.userData.uvDritte = true;
  }
  const u = () => ({
    mappa: { value: mappa || null },
    mappaGiu: { value: mappa && !mappa.flipY ? 1 : 0 },
    tempo,
    seme: { value: 0 },
    modo: { value: p.modo },
    altezza: { value: p.altezza },
    larghezza: { value: p.larghezza },
    velocita: { value: p.velocita },
    turbolenza: { value: p.turbolenza },
    luminosita: { value: p.luminosita },
    cBase: { value: new THREE.Color(p.base) },
    cMezzo: { value: new THREE.Color(p.mezzo) },
    cPunta: { value: new THREE.Color(p.punta) }
  });
  const uni = u();
  if (fiamme)
    fiamme.material = new THREE.ShaderMaterial({
      uniforms: uni,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: vert,
      fragmentShader: frag
    });
  // scintille: puntini che salgono dal fuoco e si spengono (Points, nella scena del caminetto)
  const MAX = 120;
  const pos = new Float32Array(MAX * 3),
    vita = new Float32Array(MAX),
    vel = new Float32Array(MAX * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const punti = new THREE.Points(
    geo,
    new THREE.PointsMaterial({
      color: '#ffb050',
      size: 0.018,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  punti.frustumCulled = false;
  let centro = new THREE.Vector3(),
    acceso = true;
  if (fiamme && scena) {
    fiamme.updateWorldMatrix(true, false);
    const box = new THREE.Box3().setFromObject(fiamme);
    box.getCenter(centro);
    centro.y = box.min.y + 0.03;
    scena.updateWorldMatrix(true, false);
    scena.worldToLocal(centro); // le scintille stanno nella scena del caminetto, non per forza all'origine
    scena.add(punti);
  }
  const nasci = i => {
    pos[i * 3] = centro.x + (Math.random() - 0.5) * 0.4;
    pos[i * 3 + 1] = centro.y + Math.random() * 0.05;
    pos[i * 3 + 2] = centro.z + (Math.random() - 0.5) * 0.15;
    vel[i * 3] = (Math.random() - 0.5) * 0.12;
    vel[i * 3 + 1] = p.velScintille * (0.6 + Math.random() * 0.8);
    vel[i * 3 + 2] = (Math.random() - 0.5) * 0.08;
    vita[i] = 0.6 + Math.random() * 1.2;
  };
  for (let i = 0; i < MAX; i++) vita[i] = Math.random() * 1.5;
  function update(t, dt) {
    tempo.value = t;
    if (luce) {
      const tr =
        1 -
        p.tremolio +
        p.tremolio * (0.55 * Math.sin(t * 13.1) + 0.3 * Math.sin(t * 29.7) + 0.15 * Math.sin(t * 5.3) + 0.5);
      luce.intensity = acceso ? p.luce * tr : 0;
    }
    if (braci)
      braci.emissiveIntensity = acceso
        ? p.braci * 4 * (1 + p.pulsoBraci * (0.5 * Math.sin(t * 2.3) + 0.3 * Math.sin(t * 7.1)))
        : 0;
    const n = acceso ? Math.min(MAX, Math.round(p.scintille)) : 0;
    for (let i = 0; i < MAX; i++) {
      if (i >= n) {
        pos[i * 3 + 1] = -100;
        continue;
      }
      vita[i] -= dt;
      if (vita[i] <= 0) nasci(i);
      pos[i * 3] += vel[i * 3] * dt + Math.sin(t * 3 + i) * 0.002;
      pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
      pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
    }
    geo.attributes.position.needsUpdate = true;
  }
  function set(nuovi) {
    Object.assign(p, nuovi);
    uni.modo.value = p.modo;
    uni.altezza.value = p.altezza;
    uni.larghezza.value = p.larghezza;
    uni.velocita.value = p.velocita;
    uni.turbolenza.value = p.turbolenza;
    uni.luminosita.value = p.luminosita;
    uni.cBase.value.set(p.base);
    uni.cMezzo.value.set(p.mezzo);
    uni.cPunta.value.set(p.punta);
  }
  return {
    update,
    set,
    valori: () => ({ ...p }),
    acceso(on) {
      acceso = on;
      if (fiamme) fiamme.visible = on;
      punti.visible = on;
    }
  };
}
