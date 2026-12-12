// La città fuori dalle vetrate della sala poker, viva (docs/poker.md, «Città viva»). La foto a 360° della città di
// notte (models/poker-citta.jpg, blender/poker_citta_cartelloni.py) ha i cartelloni pubblicitari veri sui tetti
// (telaio e gambe, girati verso la sala) con lo schermo spento; la «mappa» (models/poker-citta-cartelloni.png) dice,
// punto per punto della foto, quale schermo si vede e dove (rosso e verde da 0 a 1 sullo schermo, blu = quale
// cartellone, trasparente dove non c'è: i palazzi davanti lo coprono). Il programma grafico delle vetrate
// (sala-poker.js, vetrate) ci disegna sopra:
// - le pubblicità (otto, inventate, dei giochi del club: disegnaPubblicita), ogni cartellone la sua, che cambia ogni
//   12 secondi circa con una passata da schermo a led; ogni tanto un riflesso di luce che scorre;
// - finestre che ogni tanto si spengono o si riaccendono (ognuna coi suoi tempi), qualcuna col tremolio azzurro di
//   una TV accesa;
// - le luci rosse sulla cima dei grattacieli che lampeggiano, come quelle per gli aerei.
import * as THREE from 'three';

const PUBBLICITA = 8,
  W = 640,
  H = 256; // ogni pubblicità 640 × 256 (lo schermo dei cartelloni è 2,5 : 1)

// le pubblicità, una sotto l'altra in una tela sola
export function disegnaPubblicita() {
  const tela = document.createElement('canvas');
  tela.width = W;
  tela.height = H * PUBBLICITA;
  const g = tela.getContext('2d');
  const scritta = (
    testo,
    y,
    px,
    colore,
    stile = '900',
    font = 'Arial Black, Arial, sans-serif',
    ombra = null
  ) => {
    g.font = `${stile} ${px}px ${font}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let s = px;
    while (g.measureText(testo).width > W * 0.9 && s > 10) g.font = `${stile} ${--s}px ${font}`;
    if (ombra) {
      g.shadowColor = ombra;
      g.shadowBlur = 18;
    }
    g.fillStyle = colore;
    g.fillText(testo, W / 2, y);
    g.shadowBlur = 0;
  };
  const sfondo = (a, b) => {
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, a);
    gr.addColorStop(1, b);
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
  };
  const disegni = [
    () => {
      // Binotto Cola
      sfondo('#d0101e', '#7a0610');
      g.strokeStyle = '#fff';
      g.lineWidth = 14;
      g.beginPath();
      g.moveTo(0, 200);
      g.bezierCurveTo(200, 150, 420, 250, 640, 190);
      g.stroke();
      scritta('Binotto Cola', 105, 96, '#fff', 'italic 900');
      scritta('FRESCA COME UNA VITTORIA', 222, 26, '#ffe9a8', '700', 'Arial, sans-serif');
    },
    () => {
      // Binotto GT
      sfondo('#111', '#000');
      for (let i = 0; i < 32; i++)
        for (let j = 0; j < 2; j++) {
          g.fillStyle = (i + j) % 2 ? '#fff' : '#000';
          g.fillRect(i * 20, 10 + j * 20, 20, 20);
        }
      scritta('BINOTTO GT', 135, 110, '#ffd400', 'italic 900', undefined, '#ff9d00');
      scritta('14 PISTE · SFIDA GLI AMICI', 222, 28, '#fff', '700', 'Arial, sans-serif');
    },
    () => {
      // Lunapark
      sfondo('#1a0b3d', '#06021a');
      const col = ['#ff3b8d', '#ffd400', '#3ddcff', '#7dff5a', '#ff8a1e'];
      for (let i = 0; i < 40; i++) {
        g.fillStyle = col[i % 5];
        g.beginPath();
        g.arc(10 + i * 16, 12, 6, 0, 7);
        g.arc(10 + i * 16, H - 12, 6, 0, 7);
        g.fill();
      }
      g.font = '900 104px Arial Black, Arial, sans-serif';
      g.textBaseline = 'middle';
      const parola = 'LUNAPARK';
      let x = (W - g.measureText(parola).width) / 2;
      for (const [i, l] of [...parola].entries()) {
        g.fillStyle = col[i % 5];
        g.shadowColor = col[i % 5];
        g.shadowBlur = 16;
        g.textAlign = 'left';
        g.fillText(l, x, 112);
        x += g.measureText(l).width;
      }
      g.shadowBlur = 0;
      scritta('APERTO TUTTA LA NOTTE', 200, 30, '#fff', '700', 'Arial, sans-serif');
    },
    () => {
      // Casinò
      sfondo('#0c0c0c', '#000');
      g.strokeStyle = '#d4a84a';
      g.lineWidth = 6;
      g.strokeRect(12, 12, W - 24, H - 24);
      scritta('♠  ♥  ♦  ♣', 52, 34, '#d4a84a', '700', 'Arial, sans-serif');
      scritta('CASINÒ BINOTTOLAND', 128, 64, '#f2d27a', '900', 'Georgia, serif', '#a07020');
      scritta('POKER · BLACKJACK · ROULETTE', 200, 28, '#fff', '700', 'Arial, sans-serif');
    },
    () => {
      // Zona Operativa
      sfondo('#3b4224', '#1c2010');
      g.fillStyle = '#c9b23a';
      for (let i = -2; i < 20; i++) {
        g.beginPath();
        g.moveTo(i * 40, H);
        g.lineTo(i * 40 + 20, H);
        g.lineTo(i * 40 + 50, H - 30);
        g.lineTo(i * 40 + 30, H - 30);
        g.fill();
      }
      scritta('ZONA OPERATIVA', 100, 80, '#e8e4d0', '900', 'Impact, Arial Black, sans-serif');
      scritta('8 GIOCATORI · 5 MINUTI', 180, 30, '#c9b23a', '700', 'Arial, sans-serif');
    },
    () => {
      // Radio del club
      const gr = g.createLinearGradient(0, 0, W, H);
      gr.addColorStop(0, '#5a1a9a');
      gr.addColorStop(1, '#1a0640');
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);
      g.strokeStyle = '#c99bff';
      g.lineWidth = 4;
      for (let k = 0; k < 4; k++) {
        g.beginPath();
        g.arc(70, 128, 30 + k * 22, -0.8, 0.8);
        g.stroke();
      }
      scritta('RADIO DEL CLUB', 108, 76, '#fff', '900', undefined, '#b070ff');
      scritta('JAZZ TUTTA LA NOTTE', 192, 32, '#e6d0ff', '700', 'Arial, sans-serif');
    },
    () => {
      // F1 on paper!
      sfondo('#f6f2e6', '#e6dfc8');
      g.strokeStyle = '#9fb7d8';
      g.lineWidth = 1;
      for (let x = 0; x < W; x += 16) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, H);
        g.stroke();
      }
      for (let y = 0; y < H; y += 16) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(W, y);
        g.stroke();
      }
      scritta('F1 ON PAPER!', 112, 96, '#c01020', 'italic 900');
      scritta('CORRI CON LA MATITA', 200, 30, '#1a2a50', '700', 'Arial, sans-serif');
    },
    () => {
      // Birzebugia
      sfondo('#ff7ab8', '#c2337a');
      g.fillStyle = '#2a1020'; // la gatta: testa con le orecchie
      g.beginPath();
      g.arc(90, 140, 52, 0, 7);
      g.moveTo(48, 108);
      g.lineTo(58, 58);
      g.lineTo(88, 92);
      g.moveTo(132, 108);
      g.lineTo(122, 58);
      g.lineTo(92, 92);
      g.fill();
      g.fillStyle = '#ffe14a';
      g.beginPath();
      g.arc(72, 135, 8, 0, 7);
      g.arc(108, 135, 8, 0, 7);
      g.fill();
      g.save();
      g.translate(60, 0);
      scritta('BIRZEBUGIA', 108, 82, '#fff', '900', undefined, '#7a1040');
      scritta('LA GATTA DEL CLUB TI ASPETTA', 190, 26, '#fff4fa', '700', 'Arial, sans-serif');
      g.restore();
    }
  ];
  disegni.forEach((d, i) => {
    g.save();
    g.translate(0, i * H);
    g.beginPath();
    g.rect(0, 0, W, H);
    g.clip();
    d();
    g.restore();
  });
  const tex = new THREE.CanvasTexture(tela);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export const cittaFrammento = `uniform sampler2D citta,mappa,pubblicita;uniform float forza,tempo;varying vec3 vMondo;
  float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  void main(){vec3 d=normalize(vMondo-cameraPosition);
    vec2 uv=vec2(.5+atan(-d.x,d.z)/6.2831853,.5+asin(clamp(d.y,-1.,1.))/3.1415927);
    vec3 c=texture2D(citta,uv).rgb;float t=tempo;
    float lum=dot(c,vec3(.3,.59,.11));
    if(uv.x>.25&&uv.x<.75&&uv.y>.33&&uv.y<.68){
      // luci rosse in cima: lampeggiano (ognuna un po' sfasata)
      if(c.r>.25&&c.r>c.g*1.8&&c.r>c.b*1.8){
        float s=h1(floor(uv*vec2(400.,200.)));
        c*=.15+1.3*step(.55,fract(t*.55+s));
      }else if(lum>.22){
        // finestre: ognuna a volte spenta (12%), coi suoi tempi; qualcuna con la TV accesa
        vec2 cella=floor(uv*vec2(1365.,683.));float s=h1(cella);
        float periodo=25.+70.*s;float passo=floor(t/periodo+s*13.);
        c*=1.-.85*step(h1(cella+passo*1.7),.12);
        if(h1(cella*1.3+7.)<.025){float tv=.5+.5*sin(t*(5.+9.*s)+sin(t*2.3+s*40.)*3.);c=mix(c,vec3(.35,.55,1.)*lum*1.6*(.6+.6*tv),.75);}
      }
      // cartelloni: la mappa dice quale schermo e dove (valori moltiplicati per la copertura, che fa da bordo morbido)
      vec4 m=texture2D(mappa,uv);
      if(m.a>.02){
        vec3 r=m.rgb/m.a;
        r=mix(r/12.92,pow((r+.055)/1.055,vec3(2.4)),step(.04045,r)); // la mappa è salvata coi colori dello schermo
        float k=floor(r.b*16.+.5)-1.;
        float giro=t/12.+k*.61;
        float n=mod(k+floor(giro),${PUBBLICITA}.);
        float f=fract(giro);
        vec2 p=clamp(vec2(1.-r.r,r.g),.002,.998); // nella mappa u va da destra a sinistra
        vec3 col=texture2D(pubblicita,vec2(p.x,1.-(n+1.-p.y)/${PUBBLICITA}.)).rgb;
        col*=1.-step(f,.04)*step(p.y,f/.04); // il cambio: la nuova pubblicità entra dall'alto, riga per riga
        float riflesso=smoothstep(.06,0.,abs(p.x+p.y*.4-fract(t*.09+k*.23)*2.4+.4));
        col=col*1.25+riflesso*.25;
        c=mix(c,col,smoothstep(0.,1.,m.a));
      }
    }
    gl_FragColor=vec4(c*forza,1.);
    #include <colorspace_fragment>
  }`;
