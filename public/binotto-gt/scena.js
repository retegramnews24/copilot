// Binotto GT: l'autodromo in 3D (docs/binotto-gt.md, «Pista»). Tutto fatto nel codice con poche geometrie e
// disegni su canvas: asfalto con le righe bianche, cordoli, erba tagliata a strisce, barriere di gomme, traguardo a
// scacchi col portale, tribune, box, cartelloni del circolo e alberi ripetuti (un disegno solo per tutti).
// Niente ombre vere: sul telefono costano troppo.
import * as THREE from 'three';
import { tela, caso, scritta, pubblico as disegnaPubblico } from './disegni.js?v=59702b44c3';
import { aggiungiLuoghi, luoghiDi, postiAlberi, stileDi } from './particolari.js?v=3f5f04a853';
import { LARGHEZZA, CORDOLO } from './pista.js?v=136881bcd0';
import { creaRilievo, largoPrato, seguiPista } from './rilievo.js?v=2169c17b32';

const M = LARGHEZZA / 2;

function asfalto(anisotropia) {
  const t = tela(
    256,
    256,
    (g, w, h) => {
      g.fillStyle = '#4a4c50';
      g.fillRect(0, 0, w, h);
      const r = caso(3);
      for (let i = 0; i < 5000; i++) {
        const v = 60 + r() * 40;
        g.fillStyle = `rgb(${v},${v},${v + 3})`;
        g.fillRect(r() * w, r() * h, 1.5, 1.5);
      }
      // segno più scuro delle gomme nel mezzo delle traiettorie
      g.fillStyle = 'rgba(20,20,22,0.18)';
      g.fillRect(w * 0.3, 0, w * 0.4, h);
      // righe bianche ai bordi, a 25 cm dal bordo
      g.fillStyle = '#e8e8e2';
      g.fillRect(5, 0, 4, h);
      g.fillRect(w - 9, 0, 4, h);
    },
    true
  );
  t.anisotropy = anisotropia;
  return t;
}

// muri di sostegno: cemento a pannelli di 4 m, con le fughe e le colature
function cementoArmato() {
  return tela(
    128,
    128,
    (g, w, h) => {
      g.fillStyle = '#a3a49f';
      g.fillRect(0, 0, w, h);
      const r = caso(9);
      for (let i = 0; i < 1200; i++) {
        g.fillStyle = r() > 0.5 ? 'rgba(70,70,66,0.12)' : 'rgba(230,230,222,0.12)';
        g.fillRect(r() * w, r() * h, 2, 2);
      }
      for (let i = 0; i < 9; i++) {
        g.fillStyle = 'rgba(60,60,54,0.1)';
        g.fillRect(r() * w, 0, 2 + r() * 5, h);
      }
      g.fillStyle = '#7d7e7a';
      g.fillRect(0, 0, 2, h);
      g.fillRect(0, 0, w, 2);
    },
    true
  );
}

// terreno della città (Monaco), quasi bianco: la tinta la dà il punto
function selciato() {
  return tela(
    128,
    128,
    (g, w, h) => {
      g.fillStyle = '#f4f2ee';
      g.fillRect(0, 0, w, h);
      const r = caso(13);
      for (let i = 0; i < 1500; i++) {
        g.fillStyle = r() > 0.5 ? 'rgba(90,84,74,0.14)' : 'rgba(255,255,255,0.4)';
        g.fillRect(r() * w, r() * h, 2, 2);
      }
    },
    true
  );
}

// asfalto e cordoli si fermano alla barriera: conta solo nel tornante di Monaco, dove il muro interno entra nella strada
const entro = (p, lat) => Math.max(-M - p.erbaDx, Math.min(M + p.erbaSx, lat));

// striscia lungo la pista tra due distanze dal mezzo (lat: positivo a sinistra), alta y sopra la pista; v = metri / lungo
function striscia(pista, da, a, latA, latB, y, lungo) {
  const P = pista.punti,
    n = P.length;
  const pos = [],
    uv = [],
    idx = [];
  const fine = a < da ? a + n : a;
  let k = 0;
  for (let j = da; j <= fine; j++) {
    const p = P[j % n];
    const s = j >= n ? p.s + pista.lunghezza : p.s;
    const la = typeof latA === 'function' ? latA(p) : latA,
      lb = typeof latB === 'function' ? latB(p) : latB;
    pos.push(p.x + p.sx * la, p.y + y, p.z + p.sz * la, p.x + p.sx * lb, p.y + y, p.z + p.sz * lb);
    uv.push(0, s / lungo, 1, s / lungo);
    if (k) idx.push(2 * k - 2, 2 * k - 1, 2 * k, 2 * k - 1, 2 * k + 1, 2 * k);
    k++;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// muro verticale lungo la pista a una distanza dal mezzo
function muro(pista, lat, alto) {
  const P = pista.punti,
    n = P.length;
  const pos = [],
    uv = [],
    idx = [];
  for (let j = 0; j <= n; j++) {
    const p = P[j % n];
    const l = lat(p);
    const x = p.x + p.sx * l,
      z = p.z + p.sz * l;
    const s = j === n ? pista.lunghezza : p.s;
    pos.push(x, p.y - 0.05, z, x, p.y + alto, z);
    uv.push(s / 4, 0, s / 4, 1);
    if (j) idx.push(2 * j - 2, 2 * j, 2 * j - 1, 2 * j - 1, 2 * j, 2 * j + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export function creaScena(pista, renderer) {
  const scena = new THREE.Scene();
  const cielo = new THREE.Color(0x9cc7ee);
  scena.background = cielo;
  scena.fog = new THREE.Fog(0xb7d3ec, 250, 1100);
  scena.add(new THREE.HemisphereLight(0xdcecff, 0x5b7a45, 1.5));
  const sole = new THREE.DirectionalLight(0xfff3dd, 1.7);
  sole.position.set(-300, 500, 200);
  scena.add(sole);
  const anis = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const davanti = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 };

  // erba tagliata a strisce
  const erba = tela(
    128,
    128,
    (g, w, h) => {
      g.fillStyle = '#4f8a3a';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#5a9744';
      g.fillRect(0, 0, w / 2, h);
      const r = caso(11);
      for (let i = 0; i < 900; i++) {
        g.fillStyle = r() > 0.5 ? 'rgba(30,70,25,0.25)' : 'rgba(150,190,90,0.18)';
        g.fillRect(r() * w, r() * h, 1, 2);
      }
    },
    true
  );
  // prato grande quanto la pista più un chilometro di margine (le piste vere arrivano a 2,2 km di lato)
  const R = pista.riquadro || { x0: -1000, x1: 1000, z0: -1000, z1: 1000 };
  const lato = Math.max(2800, Math.max(R.x1 - R.x0, R.z1 - R.z0) + 2000);
  erba.anisotropy = anis;
  // tribune e box solo se il rettilineo del traguardo è abbastanza lungo (Monaco e Imola non ce l'hanno: lì solo il
  // portale)
  const rett = pista.rettilineo || { da: -250, a: 250 },
    conCase = rett.a - rett.da >= 100;
  const veri = luoghiDi(pista); // edifici, tribune, acqua e boschi delle mappe (particolari.js)
  let livelli = [];
  let suolo = () => 0; // quota del terreno fuori dalla pista
  if (pista.salite) {
    const rilievo = creaRilievo(pista, largoPrato(conCase));
    suolo = rilievo.quota;
    livelli = rilievo.livelli;
    const verde = new THREE.MeshLambertMaterial({ map: erba });
    scena.add(
      new THREE.Mesh(
        rilievo.colline,
        rilievo.colline.attributes.color
          ? new THREE.MeshLambertMaterial({ map: selciato(), vertexColors: true })
          : verde
      )
    );
    for (const g of rilievo.prati) scena.add(new THREE.Mesh(g, verde));
    // il ponte di Suzuka e i muri tra due pezzi di pista vicini a quote diverse
    if (rilievo.muri.attributes.position.count)
      scena.add(
        new THREE.Mesh(
          rilievo.muri,
          new THREE.MeshLambertMaterial({ map: cementoArmato(), side: THREE.DoubleSide })
        )
      );
  } else pratoPiano();
  function pratoPiano() {
    erba.repeat.set(lato / 20, lato / 20);
    const prato = new THREE.Mesh(
      new THREE.PlaneGeometry(lato, lato),
      new THREE.MeshLambertMaterial({ map: erba })
    );
    prato.rotation.x = -Math.PI / 2;
    prato.position.set((R.x0 + R.x1) / 2, 0, (R.z0 + R.z1) / 2);
    // sta poco sotto l'asfalto e da vicino gli passava davanti: si disegna per primo e non copre niente
    prato.renderOrder = -10;
    prato.material.depthWrite = false;
    scena.add(prato);
  }

  // asfalto
  const n = pista.punti.length;
  const strada = new THREE.Mesh(
    striscia(
      pista,
      0,
      n,
      p => entro(p, M),
      p => entro(p, -M),
      0.02,
      10
    ),
    new THREE.MeshLambertMaterial({ map: asfalto(anis), ...davanti })
  );
  scena.add(strada);

  // cordoli bianchi e rossi, dove la curva è stretta
  const cordoli = tela(
    16,
    64,
    (g, w, h) => {
      g.fillStyle = '#d42a24';
      g.fillRect(0, 0, w, h / 2);
      g.fillStyle = '#f2f0ea';
      g.fillRect(0, h / 2, w, h / 2);
    },
    true
  );
  const matCordolo = new THREE.MeshLambertMaterial({ map: cordoli, ...davanti });
  const P = pista.punti;
  for (let i = 0; i < n; i++) {
    if (!P[i].cordolo || P[(i - 1 + n) % n].cordolo) continue;
    let j = i;
    while (P[(j + 1) % n].cordolo && j - i < n) j++;
    for (const verso of [1, -1])
      scena.add(
        new THREE.Mesh(
          striscia(
            pista,
            i,
            j % n,
            p => entro(p, verso > 0 ? M + CORDOLO : -M),
            p => entro(p, verso > 0 ? M : -M - CORDOLO),
            0.035,
            3
          ),
          matCordolo
        )
      );
  }

  // traguardo a scacchi
  const scacchi = tela(64, 16, (g, w, h) => {
    for (let x = 0; x < 16; x++)
      for (let y = 0; y < 4; y++) {
        g.fillStyle = (x + y) % 2 ? '#111' : '#f4f4f4';
        g.fillRect(x * 4, y * 4, 4, 4);
      }
  });
  scacchi.magFilter = THREE.NearestFilter;
  const linea = new THREE.Mesh(
    new THREE.PlaneGeometry(LARGHEZZA, 1.5),
    new THREE.MeshLambertMaterial({ map: scacchi, ...davanti })
  );
  const p0 = P[0];
  linea.rotation.set(-Math.PI / 2 - Math.atan(p0.pend), Math.atan2(p0.tx, p0.tz), 0, 'YXZ');
  linea.position.set(p0.x, p0.y + 0.04, p0.z);
  scena.add(linea);

  // barriere di gomme dove finisce l'erba
  const gomme = tela(
    128,
    32,
    (g, w, h) => {
      g.fillStyle = '#18191b';
      g.fillRect(0, 0, w, h);
      for (let x = 0; x < 8; x++) {
        g.fillStyle = x % 4 === 0 ? '#c8302a' : x % 4 === 2 ? '#e9e6df' : '#26282b';
        g.beginPath();
        g.arc(x * 16 + 8, h / 2, 7, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = 'rgba(255,255,255,0.07)';
      g.fillRect(0, 0, w, 4);
    },
    true
  );
  gomme.repeat.set(1, 1);
  const matGomme = new THREE.MeshLambertMaterial({ map: gomme, side: THREE.DoubleSide });
  scena.add(
    new THREE.Mesh(
      muro(pista, p => M + p.erbaSx, 1.0),
      matGomme
    )
  );
  scena.add(
    new THREE.Mesh(
      muro(pista, p => -M - p.erbaDx, 1.0),
      matGomme
    )
  );

  // rettilineo: tribune a sinistra (verso -z), box a destra, lunghi quanto il rettilineo del traguardo
  const lontanoSx = -(M + 9),
    lontanoDx = M + 14;
  if (conCase && !veri) {
    const case_ = new THREE.Group();
    tribune(case_, lontanoSx, rett);
    box(case_, lontanoDx, rett, pista.nome);
    if (pista.salite) seguiPista(case_, pista);
    scena.add(case_);
  }
  if (veri) aggiungiLuoghi(scena, pista, suolo, livelli);
  portale(scena, p0);
  cartelloni(scena, pista);
  alberi(scena, pista, suolo);
  return scena;
}

function tribune(scena, z0, rett) {
  const pubblico = disegnaPubblico();
  // u corre lungo la salita (16 m, 8 file ogni 7,2 m), v lungo la tribuna (64 persone ogni 32 m)
  pubblico.repeat.set(1 / 7.2, 1 / 32);
  const forma = new THREE.Shape();
  // profilo della tribuna: z verso l'esterno, y in su (gradinate da 1 a 9 m)
  forma.moveTo(0, 0);
  forma.lineTo(0, 1.2);
  forma.lineTo(16, 9);
  forma.lineTo(16.5, 9);
  forma.lineTo(16.5, 0);
  const geo = new THREE.ExtrudeGeometry(forma, { depth: 80, bevelEnabled: false });
  // estruso lungo z: lo giro perché vada lungo x, col profilo verso -z (fuori pista)
  geo.rotateY(Math.PI / 2);
  const grigio = new THREE.MeshLambertMaterial({ color: 0x8a9098 });
  const gradinate = new THREE.MeshLambertMaterial({ map: pubblico });
  const tetto = new THREE.MeshLambertMaterial({ color: 0xe9ecef, side: THREE.DoubleSide });
  // tribune da 80 m, al massimo 4, in mezzo al rettilineo (sull'Autodromo da -135 a 135 come prima)
  const quante = Math.max(1, Math.min(4, Math.floor((rett.a - rett.da - 10) / 90)));
  const mezzo = (rett.da + rett.a) / 2;
  for (let k = 0; k < quante; k++) {
    const cx = mezzo + (k - (quante - 1) / 2) * 90;
    // pezzi dell'estrusione: 0 le due testate, 1 i fianchi (le gradinate sono il fianco in pendenza)
    const t = new THREE.Mesh(geo, [grigio, gradinate]);
    t.position.set(cx - 40, 0, z0 - 1);
    scena.add(t);
    const copertura = new THREE.Mesh(new THREE.BoxGeometry(80, 0.3, 14), tetto);
    copertura.position.set(cx, 13, z0 - 10);
    copertura.rotation.x = 0.08;
    scena.add(copertura);
    for (const dx of [-36, 0, 36]) {
      const palo = new THREE.Mesh(new THREE.BoxGeometry(0.5, 13, 0.5), grigio);
      palo.position.set(cx + dx, 6.5, z0 - 17);
      scena.add(palo);
    }
    const insegna = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 2.6),
      new THREE.MeshBasicMaterial({ map: scritta('BINOTTOLAND', null, '#14151a', '#f2c230', 1024, 64) })
    );
    insegna.position.set(cx, 12.4, z0 - 3.05);
    scena.add(insegna);
  }
}

function box(scena, z0, rett, nome = 'Autodromo Binotto') {
  // lunghi quanto il rettilineo (al massimo 300 m, sull'Autodromo come prima)
  const lungo = Math.min(300, rett.a - rett.da),
    cx = (rett.da + rett.a) / 2,
    pezzi = Math.ceil(lungo / 15); // per seguire la salita del rettilineo
  const porte = tela(
    128,
    64,
    (g, w, h) => {
      g.fillStyle = '#d9dde2';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#3a3f47';
      g.fillRect(10, 14, w - 20, h - 14);
      g.fillStyle = '#4a515b';
      for (let y = 18; y < h; y += 6) g.fillRect(10, y, w - 20, 2);
      g.fillStyle = '#c8102e';
      g.fillRect(0, 0, w, 6);
    },
    true
  );
  porte.repeat.set(Math.max(1, Math.round((16 * lungo) / 300)), 1);
  const muro = new THREE.MeshLambertMaterial({ color: 0xd9dde2 });
  const davanti = new THREE.MeshLambertMaterial({ map: porte });
  // pezzi del cubo: +x, -x, +y, -y, +z, -z (la faccia -z guarda la pista)
  const edificio = new THREE.Mesh(new THREE.BoxGeometry(lungo, 7, 14, pezzi), [
    muro,
    muro,
    muro,
    muro,
    muro,
    davanti
  ]);
  edificio.position.set(cx, 3.5, z0 + 14 + 7);
  scena.add(edificio);
  const terrazza = new THREE.Mesh(
    new THREE.BoxGeometry(lungo, 0.4, 6, pezzi),
    new THREE.MeshLambertMaterial({ color: 0x30343b })
  );
  terrazza.position.set(cx, 7.2, z0 + 14 - 1);
  scena.add(terrazza);
  const scrittaBox = new THREE.Mesh(
    new THREE.PlaneGeometry(Math.min(60, lungo * 0.8), 3.2),
    new THREE.MeshBasicMaterial({ map: scritta(nome.toUpperCase(), null, '#14151a', '#ffffff', 1024, 64) })
  );
  scrittaBox.position.set(cx, 8.6, z0 + 14 - 4.05);
  scrittaBox.rotation.y = Math.PI;
  scena.add(scrittaBox);
  // corsia dei box in asfalto più chiaro
  const corsia = new THREE.Mesh(
    new THREE.PlaneGeometry(lungo, 13, pezzi),
    new THREE.MeshLambertMaterial({ color: 0x5b5e63, polygonOffset: true, polygonOffsetFactor: -1 })
  );
  corsia.rotation.x = -Math.PI / 2;
  corsia.position.set(cx, 0.015, z0 + 7.5);
  scena.add(corsia);
}

function portale(scena, p) {
  const h = Math.atan2(p.tx, p.tz);
  const gruppo = new THREE.Group();
  const grigio = new THREE.MeshLambertMaterial({ color: 0x2a2d33 });
  for (const lato of [-1, 1]) {
    const palo = new THREE.Mesh(new THREE.BoxGeometry(0.6, 7.5, 0.6), grigio);
    palo.position.set(lato * (M + 2), 3.75, 0);
    gruppo.add(palo);
  }
  const trave = new THREE.Mesh(new THREE.BoxGeometry(LARGHEZZA + 5, 1.8, 0.8), grigio);
  trave.position.set(0, 7.2, 0);
  gruppo.add(trave);
  const tex = scritta('BINOTTO GT', 'TRAGUARDO', '#c8102e', '#ffffff', 512, 96);
  for (const verso of [1, -1]) {
    const cartello = new THREE.Mesh(
      new THREE.PlaneGeometry(LARGHEZZA + 4, 1.6),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    cartello.position.set(0, 7.2, verso * 0.42);
    if (verso < 0) cartello.rotation.y = Math.PI;
    gruppo.add(cartello);
  }
  gruppo.position.set(p.x, p.y, p.z);
  gruppo.rotation.y = h;
  scena.add(gruppo);
}

function cartelloni(scena, pista) {
  const testi = [
    ['BINOTTOLAND', 'il circolo', '#14151a', '#f2c230'],
    ['BINOTTO GT', null, '#c8102e', '#ffffff'],
    ['CIRCOLO BINOTTO', 'dal 1998 in pista', '#f2f0ea', '#14151a'],
    ['GETTONI', 'alla cassa', '#1f5fbf', '#ffffff']
  ].map(t => scritta(...t));
  const P = pista.punti,
    n = P.length;
  const grigio = new THREE.MeshLambertMaterial({ color: 0x2a2d33 });
  let fatti = 0;
  for (let i = 0; i < n && fatti < 10; i += 5) {
    const p = P[i];
    if (Math.abs(p.curva) < 1 / 90 || p.rettilineo) continue;
    // fuori dalla curva, dietro la barriera
    const fuori = p.curva > 0 ? -1 : 1;
    const lat = fuori * (M + (fuori > 0 ? p.erbaSx : p.erbaDx) + 3);
    const c = new THREE.Group();
    const tavola = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 3),
      new THREE.MeshLambertMaterial({ map: testi[fatti % testi.length], side: THREE.DoubleSide })
    );
    tavola.position.y = 3.2;
    c.add(tavola);
    for (const x of [-4.5, 4.5]) {
      const palo = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.2, 0.25), grigio);
      palo.position.set(x, 1.6, 0);
      c.add(palo);
    }
    c.position.set(p.x + p.sx * lat, p.y, p.z + p.sz * lat);
    // guarda verso la pista
    c.lookAt(p.x, p.y, p.z);
    scena.add(c);
    fatti++;
    i += 60; // un cartellone ogni tanto
  }
}

function alberi(scena, pista, suolo) {
  const r = caso(21);
  const P = pista.punti;
  const posti = luoghiDi(pista) ? postiAlberi(pista, suolo) : [];
  // nel riquadro della pista con 250 m attorno (sull'Autodromo quasi come prima); più alberi sulle piste grandi
  const R = pista.riquadro || { x0: -400, x1: 380, z0: -30, z1: 570 };
  const rett = pista.rettilineo || { da: -250, a: 250 };
  const X0 = R.x0 - 250,
    W = R.x1 - R.x0 + 500,
    Z0 = R.z0 - 250,
    H = R.z1 - R.z0 + 500;
  const quanti = luoghiDi(pista) ? 0 : Math.round(Math.min(600, Math.max(260, (W * H) / 5000)));
  for (let tentativi = 0; posti.length < quanti && tentativi < quanti * 15; tentativi++) {
    const x = X0 + r() * W,
      z = Z0 + r() * H;
    if (x > rett.da - 30 && x < rett.a + 30 && z > -70 && z < 70) continue; // tribune e box
    let ok = true;
    for (let i = 0; i < P.length && ok; i += 3) {
      const p = P[i];
      const lim = M + Math.max(p.erbaSx, p.erbaDx) + 8;
      if ((p.x - x) ** 2 + (p.z - z) ** 2 < lim * lim) ok = false;
    }
    if (ok) posti.push([x, z, 0.8 + r() * 0.6, suolo(x, z)]);
  }
  // t: tondi (latifoglie), c: conifere, p: palme
  const forme = {
    c: [new THREE.ConeGeometry(2.6, 8, 6, 1, true), 7, [0.3, 0.45, 0.24]],
    t: [new THREE.OctahedronGeometry(3.4, 1).scale(1, 0.95, 1), 5.6, [0.26, 0.42, 0.27]],
    p: [palma(), 7.4, [0.27, 0.4, 0.3]]
  };
  const tipi = stileDi(pista)?.alberi || 'c';
  const gruppi = {};
  posti.forEach((a, i) => (gruppi[tipi[(i * 7) % tipi.length]] ||= []).push(a));
  const m = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    s = new THREE.Vector3(),
    v = new THREE.Vector3(),
    su = new THREE.Vector3(0, 1, 0);
  const colore = new THREE.Color();
  for (const [t, questi] of Object.entries(gruppi)) {
    const [forma, alta, [tinta, forza, chiara]] = forme[t],
      fusto = t === 'p' ? 7.4 : 3;
    const tronco = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(t === 'p' ? 0.2 : 0.25, 0.35, fusto, 4, 1, true),
      new THREE.MeshLambertMaterial({ color: t === 'p' ? 0x8d7250 : 0x6b4a2f }),
      questi.length
    );
    const chioma = new THREE.InstancedMesh(
      forma,
      new THREE.MeshLambertMaterial({
        color: 0xffffff,
        flatShading: t !== 'c',
        side: t === 'p' ? THREE.DoubleSide : THREE.FrontSide
      }),
      questi.length
    );
    questi.forEach(([x, z, k, y], i) => {
      s.set(k, k, k);
      q.identity();
      tronco.setMatrixAt(i, m.compose(v.set(x, y + (fusto / 2) * k, z), q, s));
      if (t !== 'c') q.setFromAxisAngle(su, r() * 6.3);
      chioma.setMatrixAt(i, m.compose(v.set(x, y + alta * k, z), q, s));
      chioma.setColorAt(i, colore.setHSL(tinta + r() * 0.06, forza, chiara + r() * 0.1));
    });
    scena.add(tronco, chioma);
  }
}

// ciuffo di otto foglie che ricadono
function palma() {
  const pos = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      p = (d, y, l) => [Math.cos(a) * d - Math.sin(a) * l, y, Math.sin(a) * d + Math.cos(a) * l];
    pos.push(...p(0, 0, 0), ...p(1.7, 0.7, 0.45), ...p(1.7, 0.7, -0.45));
    pos.push(...p(1.7, 0.7, -0.45), ...p(1.7, 0.7, 0.45), ...p(3.5, -0.9, 0));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
