// Freccette nella Lobby 3D (docs/freccette.md, «Giro 3»): l'angolo in sala biliardo (sala-freccette.js). Alla pedana
// «Da solo» (allenamento o contro il computer: principiante, da pub, campione; gratis, senza premi) o «Online» (sala
// d'attesa da 2 a 8, ognuno per sé o a squadre, 501 o 301; gratis, 5 gettoni a chi vince). Scelte del proprietario
// del 19 dicembre 2026. Il tiro è il modo 3 della pagina di prova (anteprima/_prova-freccette.html), «Un tocco»: il
// mirino gira a otto attorno al punto scelto (si sposta trascinando, o con le frecce), un tocco su «Tira» (o Spazio)
// lancia quando passa dove si vuole. Il volo è freccette-volo.js, i punti e i turni freccette-regole.js; online il
// punto in cui si pianta la freccia va al server (server/club/freccette-hub.js), che conta e lo manda a tutti: gli
// altri telefoni rifanno il volo fino a quel punto. Lo schermo della nicchia scrive i punti da solo.
// createFreccette(deps) → { spots, seat(i), update(dt, pos), view(), tap(x, y, rect), state(msg), leave(), copre(id) }
import * as THREE from 'three';
import * as R from '../freccette-regole.js?v=83eb097f83';
import * as V from '../freccette-volo.js?v=5ac5b2bf11';
import { ANGOLO } from './sala-freccette.js?v=53e30c21a4';

const { H_BULL, Z_FACCIA, Z_CONTORNO, Z_OCHE, G } = V;
const DOPO_TIRO = 1.6, // s: come il server (freccette-partita.js, DOPO_TIRO e CAMBIO), con un filo di margine
  CAMBIO = 3.6;
// il tiro scelto dal proprietario: giro del mirino, tremolio, errore della mano, rimbalzi sul filo (valori della
// pagina di prova)
// giro e tremolio: il proprietario sull'app, 19 dicembre 2026, prima «il mirino gira troppo veloce, rallentalo» (da 0,45 a
// 0,22 giri al secondo), poi «aumenta velocità e movimento» (0,32 giri al secondo, giro di 34 mm, tremolio di 7 mm)
const TIRO = { giroMm: 34, giroHz: 0.32, tremolio: 7, tremolioHz: 0.5, mano: 4, rimbalzo: 25, mmPx: 0.55, inquadra: 0.75 };
const COLORI = ['#d22a33', '#2a62d8', '#2fa35a', '#e8a21a', '#a24ad6', '#e05a9a', '#2fb8c4', '#f2f2f2'];
const NOMI_BRAVURE = { principiante: 'Principiante', pub: 'Da pub', campione: 'Campione' };
const SQUADRE = ['A', 'B', 'C', 'D'];
const CODA = new THREE.Vector3(0, 0, -1); // nel modello la freccia va dalla punta (origine) verso −z
const OCCHI = new THREE.Vector3(0.04, 1.65, Z_OCHE + 0.2); // dietro la pedana (coordinate dell'angolo)
const stringi = (v, a, b) => Math.max(a, Math.min(b, v));
const v3 = p => new THREE.Vector3(p.x, p.y, p.z);

const STILE = `
.l3d-frec-esito{position:absolute;left:0;right:0;top:22%;text-align:center;font:900 42px system-ui,sans-serif;color:#ffd257;
 text-shadow:0 3px 0 #000,0 0 22px rgba(0,0,0,.7);pointer-events:none;transition:opacity .3s;z-index:2}
.l3d-frec-esito small{display:block;font-size:16px;color:#f3efe4}
.l3d-frec-esito[hidden],.l3d-frec-tv[hidden]{display:none}
.l3d-frec-tv{position:absolute;top:calc(var(--st,0px) + 56px);right:calc(var(--sr,0px) + 8px);width:min(220px,36vw);
 border-radius:8px;border:2px solid #111;box-shadow:0 2px 10px rgba(0,0,0,.6);pointer-events:none;z-index:2}
.l3d-frec-misura{position:absolute;right:calc(var(--sr,0px) + 8px);bottom:calc(var(--sb,0px) + 150px);width:min(210px,52vw);box-sizing:border-box;
 padding:8px 12px;border-radius:12px;background:rgba(18,14,28,.82);color:#f3efe4;font:600 13px system-ui,sans-serif;
 text-align:right;pointer-events:auto;z-index:4}
.l3d-frec-misura[hidden]{display:none}
.l3d-frec-misura input{display:block;width:100%;height:32px;margin:2px 0 0;accent-color:#ffc24a;touch-action:none}
.l3d button.l3d-frec-sq{border-width:2px}
.l3d button.l3d-frec-sq.scelto{background:var(--c);color:#14151a}
`;

export function createFreccette({
  scene,
  camera,
  el,
  dock,
  send = () => {},
  notice = () => {},
  nameOf = () => '',
  myId = () => null,
  exit = () => {}
}) {
  const stile = document.createElement('style');
  stile.textContent = STILE;
  document.head.append(stile);
  const manda = (action, b = {}) => send({ type: 'freccette', action, ...b });
  const nome = id => (String(id) === String(myId()) ? 'tu' : nameOf(id) || 'un amico');

  // ---------- stato ----------
  let seduto = false,
    modo = null, // 'menu' | 'soloMenu' | 'solo' | 'sala' | 'partita'
    srv = null, // l'ultimo stato del server
    adesso = 0,
    prontoAt = 0, // da quando posso tirare la prossima freccia
    computerAt = 0,
    togliAt = 0, // quando si tolgono le freccette dal bersaglio
    fovPrima = null;
  const solo = { P: null, avversario: '', gioco: 501, tirate: [0, 0], messaggio: '' };
  const MIRA = { x: 0, y: 0.103 }; // il centro del giro del mirino (metri dal centro del bersaglio): tripla 20
  let inMano = null; // la mia freccia, prima del tiro
  const voli = []; // freccette in volo: {f, vel, t, fine, mio, ev, chi}
  const piantate = []; // nel bersaglio (o nella gomma)
  const cadute = []; // rimbalzate, a terra
  const altrui = new Map(); // allenamento degli altri: id → [freccette] (per lo schermo)

  // ---------- le freccette ----------
  function nuovaFreccia(colore) {
    if (!ANGOLO.freccia) return null;
    const f = ANGOLO.freccia.clone(true);
    f.userData.mobile = true; // si muove: niente unione dei pezzi fermi né luci calcolate
    f.traverse(o => {
      if (!o.isMesh) return;
      const mats = [].concat(o.material).map(m => {
        if (m.name !== 'freccia_alette') return m;
        const c = m.clone();
        c.side = THREE.DoubleSide;
        c.color.set(colore);
        return c;
      });
      o.material = Array.isArray(o.material) ? mats : mats[0];
    });
    ANGOLO.root.add(f);
    return f;
  }
  function togliTutte() {
    for (const f of [...piantate, ...cadute]) f.removeFromParent();
    piantate.length = cadute.length = 0;
    togliAt = 0;
  }

  // ---------- la mira (solo la mia) ----------
  function miraVera() {
    const a = TIRO.tremolio / 1000,
      f = TIRO.tremolioHz * 2 * Math.PI,
      r = TIRO.giroMm / 1000,
      w = TIRO.giroHz * 2 * Math.PI;
    return {
      x: MIRA.x + a * (0.7 * Math.sin(f * adesso + 1.3) + 0.3 * Math.sin(f * adesso * 2.3 + 0.4)) + r * Math.sin(w * adesso),
      y:
        MIRA.y +
        a * (0.7 * Math.sin(f * adesso * 0.83 + 2.1) + 0.3 * Math.sin(f * adesso * 1.9 + 3.3)) +
        r * Math.sin(2 * w * adesso) * 0.55
    };
  }
  const mioLato = () => {
    const p = srv?.partita;
    return p ? p.lati.findIndex(l => l.membri.includes(myId()) && !l.usciti.includes(myId())) : -1;
  };
  const inPartita = () => modo === 'partita' && srv?.partita?.fase === 'gioco' && mioLato() >= 0;
  function toccaAMe() {
    if (modo === 'solo') return solo.P && R.chiTocca(solo.P)?.id === 'tu';
    return inPartita() && srv.partita.tocca === myId();
  }
  const possoTirare = () => seduto && toccaAMe() && !voli.some(v => v.mio) && adesso >= prontoAt && !!inMano;

  // ---------- il tiro ----------
  function lancia(f, vel, extra) {
    const fine = V.vola(vel);
    voli.push({ f, vel, t: 0, fine, ...extra });
    return fine;
  }
  function tira() {
    if (!possoTirare()) return;
    const m = miraVera();
    const d = Math.hypot(V.MANO.z - Z_FACCIA, V.MANO.y - H_BULL),
      e = ((TIRO.mano / 1000) / d) * (180 / Math.PI);
    const vel = V.lancio(m.x, m.y, 1, e * V.campana(), e * V.campana());
    const f = inMano;
    inMano = null;
    lancia(f, vel, { mio: true, chi: modo === 'solo' ? 0 : mioLato() });
  }
  // dove e come si è fermata una freccia: {cosa, pf, punto, resta}
  function esitoDi(fine, rimbalzo) {
    let cosa = fine.cosa,
      pf = R.ZERO;
    if (cosa === 'bersaglio') {
      pf = R.punti(R.decimi(fine.x), R.decimi(fine.y));
      if (rimbalzo) {
        cosa = 'rimbalzo';
        pf = R.ZERO;
      }
    }
    return { cosa, pf, resta: cosa === 'bersaglio' || cosa === 'contorno' };
  }
  const scritta = (cosa, pf) =>
    cosa === 'bersaglio'
      ? R.nome(pf)
      : { contorno: 'Fuori', luce: "Sull'anello di luce", doghe: 'Sul legno', terra: 'Corta', rimbalzo: 'Rimbalzata' }[cosa];
  // vicino a un filo (per il rimbalzo), in metri
  function vicinoAlFilo(x, y) {
    const A = Object.values(R.RAGGI).map(r => r / 10000);
    const r = Math.hypot(x, y);
    let d = Math.min(...A.map(a => Math.abs(r - a)));
    if (r > A[1] && r < A[5]) {
      const ang = (((90 - (Math.atan2(y, x) * 180) / Math.PI) % 360) + 360) % 360,
        dopo = (((ang - 9) % 18) + 18) % 18;
      d = Math.min(d, r * Math.sin((Math.min(dopo, 18 - dopo) * Math.PI) / 180));
    }
    return d;
  }
  function pianta(f, punto, vel, resta) {
    const dir = v3(vel).normalize();
    if (resta) {
      f.position.copy(punto).addScaledVector(dir, 0.009); // la punta entra di 9 mm
      f.quaternion.setFromUnitVectors(CODA, dir.clone().negate());
      piantate.push(f);
    } else cadute.push(Object.assign(f, { cade: { pos: punto.clone(), vel: new THREE.Vector3(vel.x * 0.1, 0.4, 0.9) } }));
  }
  // una freccia arrivata
  function atterra(v) {
    const { f, fine } = v;
    if (v.ev) {
      // il tiro di un altro (o il mio rimandato dal server): si pianta nel punto deciso da chi ha tirato
      const e = v.ev,
        resta = e.cosa === 'bersaglio' || e.cosa === 'contorno';
      const punto = new THREE.Vector3(e.x / 10000, H_BULL + e.y / 10000, e.cosa === 'contorno' ? Z_CONTORNO : Z_FACCIA);
      pianta(f, resta ? punto : v3(fine.punto), fine.vel, resta);
      if (seduto || vicinoOra) mostra(scritta(e.cosa, e.f), (e.solo ? '' : nome(e.id) + ' · ') + (e.f?.punti ? e.f.punti + ' punti' : ''), 1300);
      return;
    }
    const r = esitoDi(fine, fine.cosa === 'bersaglio' && vicinoAlFilo(fine.x, fine.y) < 0.0012 && Math.random() * 100 < TIRO.rimbalzo);
    pianta(f, v3(fine.punto), fine.vel, r.resta);
    const xy = { x: R.decimi(fine.x), y: R.decimi(fine.y), cosa: r.cosa };
    if (modo === 'solo') {
      const chi = v.chi;
      solo.tirate[chi]++;
      const esito = R.segna(solo.P, r.pf);
      manda('tiroAllena', xy);
      solo.messaggio =
        esito === 'sballato' ? 'SBALLATO' : esito === 'chiuso' ? (chi === 0 ? 'HAI VINTO!' : 'VINCE IL COMPUTER') : '';
      mostra(scritta(r.cosa, r.pf), (chi ? 'computer · ' : '') + (r.pf.punti ? r.pf.punti + ' punti' : ''), 1300);
      prontoAt = adesso + (esito === 'avanti' ? 0.9 : esito === 'chiuso' ? 3.4 : 2);
      computerAt = prontoAt + 0.5;
      if (esito !== 'avanti') togliAt = prontoAt - 0.2;
      if (esito === 'chiuso')
        mostra(chi === 0 ? 'HAI VINTO!' : 'Vince il computer', 'si ricomincia da ' + solo.gioco, 3200);
      if (esito === 'chiuso') solo.ricomincia = prontoAt - 0.1;
      scriviSchermo();
    } else {
      // online: il punto al server, che conta; la prossima quando lo dice lui (prima l'attesa, poi l'invio: la
      // risposta può arrivare subito e rimette lei il tempo giusto)
      prontoAt = adesso + 99;
      manda('tiro', xy);
      mostra(scritta(r.cosa, r.pf), r.pf.punti ? r.pf.punti + ' punti' : '', 1300);
    }
  }
  // il tiro del computer (da soli): mira alla zona giusta e sbaglia quanto la sua bravura
  function tiroDelComputer() {
    const t = R.chiTocca(solo.P),
      rimaste = R.FRECCETTE - solo.P.turno.freccette.length;
    const m = R.miraDelComputer(solo.P.lati[t.lato].resto, rimaste),
      q = R.puntoDiMira(m.numero, m.molt),
      s = R.BRAVURE[solo.avversario] / 1000;
    const f = nuovaFreccia(COLORI[1]);
    if (f) lancia(f, V.lancio(q.x + s * V.campana(), q.y + s * V.campana()), { mio: true, chi: 1 });
  }
  // il tiro di un altro, dal server
  function tiroDiUnAltro(e) {
    if (String(e.id) === String(myId())) return;
    const lato = e.lato ?? 0;
    const f = nuovaFreccia(e.solo ? COLORI[(altrui.size % 6) + 2] : COLORI[lato % COLORI.length]);
    if (!f) return;
    lancia(f, V.lancio(e.x / 10000, e.y / 10000), { ev: e });
    if (e.solo) {
      const lista = altrui.get(e.id) || [];
      lista.push(e.f);
      altrui.set(e.id, lista.slice(-3));
      if (lista.length >= 3) togliAt = adesso + 3;
      if (lista.length > 3) altrui.set(e.id, [e.f]);
    }
  }

  // ---------- scritte ----------
  const esito = document.createElement('div');
  esito.className = 'l3d-frec-esito';
  esito.hidden = true;
  // il mirino è disegnato sul bersaglio, dentro la scena (19 dicembre 2026: sopra la pagina, nell'app di Telegram non si
  // vedeva: la tela della scena non coincide col riquadro della Lobby): anello bianco col bordo nero, croce e puntino,
  // sempre davanti al bersaglio
  let mirino3d = null;
  function creaMirino() {
    const g = new THREE.Group();
    g.userData.mobile = g.userData.luciNo = true;
    const mat = c => new THREE.MeshBasicMaterial({ color: c, depthTest: false, depthWrite: false, transparent: true });
    const nero = mat('#000000'),
      bianco = mat('#ffffff');
    const pezzo = (geo, m, o) => {
      const x = new THREE.Mesh(geo, m);
      x.renderOrder = 999 + o;
      g.add(x);
    };
    pezzo(new THREE.RingGeometry(0.0255, 0.0345, 48), nero, 0);
    pezzo(new THREE.RingGeometry(0.0275, 0.0325, 48), bianco, 1);
    for (const [w, h] of [
      [0.1, 0.007],
      [0.007, 0.1]
    ]) {
      pezzo(new THREE.PlaneGeometry(w, h), nero, 0);
      pezzo(new THREE.PlaneGeometry(Math.max(0.003, w - 0.004), Math.max(0.003, h - 0.004)), bianco, 1);
    }
    g.visible = false;
    ANGOLO.root.add(g);
    return g;
  }
  const copiaTv = document.createElement('canvas'); // lo schermo piccolo in alto a destra mentre si gioca
  copiaTv.width = 1280; // si può ingrandire: con meno punti le scritte verrebbero sfocate
  copiaTv.height = 720;
  copiaTv.className = 'l3d-frec-tv';
  copiaTv.hidden = true;
  // DI PROVA (25 dicembre 2026, richiesta del proprietario: in più persone il tabellone è troppo piccolo): il cursore a
  // destra ne cambia la grandezza, in centesimi della larghezza della Lobby; scelta la misura si scrive nello STILE e il
  // cursore si toglie. La scelta resta nel telefono; senza una scelta vale la misura di sempre
  const CHIAVE_TV = 'binottoland-freccette-tv';
  const misura = document.createElement('label'),
    misuraTesto = document.createElement('span'),
    cursore = document.createElement('input');
  misura.className = 'l3d-frec-misura';
  misura.hidden = true;
  Object.assign(cursore, { type: 'range', min: '15', max: '100', step: '1' });
  cursore.setAttribute('aria-label', 'Grandezza del tabellone');
  misura.append(misuraTesto, cursore);
  function misuraTv(v) {
    // mai fuori dallo schermo: né di lato né sotto
    copiaTv.style.width = `min(${v}vw, 100% - var(--sl,0px) - var(--sr,0px) - 16px, (100vh - var(--st,0px) - 64px) * 16 / 9)`;
    misuraTesto.textContent = 'Tabellone ' + v + '%';
  }
  let sceltaTv = null;
  try {
    sceltaTv = Number(localStorage.getItem(CHIAVE_TV)) || null;
  } catch {}
  if (sceltaTv) misuraTv((sceltaTv = stringi(Math.round(sceltaTv), 15, 100)));
  cursore.oninput = () => {
    sceltaTv = Number(cursore.value);
    misuraTv(sceltaTv);
    try {
      localStorage.setItem(CHIAVE_TV, String(sceltaTv));
    } catch {}
  };
  // il dito sul cursore non sposta la mira
  for (const t of ['pointerdown', 'click']) misura.addEventListener(t, e => e.stopPropagation());
  function mostraTv(si) {
    if (copiaTv.hidden === !si) return;
    copiaTv.hidden = misura.hidden = !si;
    if (!si) return;
    const v = sceltaTv || Math.round((copiaTv.offsetWidth / innerWidth) * 100);
    cursore.value = String(v);
    misuraTesto.textContent = 'Tabellone ' + v + '%';
  }
  el.append(esito, copiaTv, misura);
  let esitoT = 0;
  function mostra(testo, sotto = '', ms = 2600) {
    esito.textContent = testo;
    if (sotto) {
      const s = document.createElement('small');
      s.textContent = sotto;
      esito.append(s);
    }
    esito.hidden = false;
    esito.style.opacity = 1;
    esitoT = ms / 1000;
  }
  const info = document.createElement('div');
  info.className = 'l3d-stato';
  info.hidden = true;
  const riga = () => {
    const r = document.createElement('div');
    r.className = 'l3d-mosse';
    r.hidden = true;
    return r;
  };
  const tasto = (testo, fai, cls = '') => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = testo;
    b.className = cls;
    b.onclick = e => {
      e.stopPropagation();
      fai();
    };
    return b;
  };
  const menu = riga(),
    bSolo = tasto('Da solo', () => scegli('soloMenu'), 'l3d-oro'),
    bOnline = tasto('Online', () => scegli('online'));
  menu.append(bSolo, bOnline, tasto('✕', () => exit(), 'tondo'));
  const soloRiga = riga(),
    soloGioco = riga();
  for (const a of ['', 'principiante', 'pub', 'campione'])
    soloRiga.append(tasto(a ? NOMI_BRAVURE[a] : 'Allenamento', () => avviaSolo(a), a ? '' : 'l3d-oro'));
  soloRiga.append(tasto('←', () => scegli('menu'), 'tondo'));
  const bSolo501 = tasto('501', () => ((solo.gioco = 501), scriviTasti())),
    bSolo301 = tasto('301', () => ((solo.gioco = 301), scriviTasti()));
  soloGioco.append(bSolo501, bSolo301);
  const salaGioco = riga(),
    salaFormato = riga(),
    salaSquadre = riga(),
    salaTasti = riga();
  const b501 = tasto('501', () => manda('gioco', { g: 501 })),
    b301 = tasto('301', () => manda('gioco', { g: 301 }));
  salaGioco.append(b501, b301);
  const bFormati = [0, 2, 3, 4].map(n => tasto(n ? n + ' squadre' : 'Ognuno per sé', () => manda('formato', { squadre: n })));
  salaFormato.append(...bFormati);
  const bSquadre = SQUADRE.map((s, k) => {
    const b = tasto('Squadra ' + s, () => manda('squadra', { s: k }), 'l3d-frec-sq');
    b.style.setProperty('--c', COLORI[k]);
    return b;
  });
  salaSquadre.append(...bSquadre);
  const bVia = tasto('Via!', () => manda('via'), 'l3d-oro');
  salaTasti.append(bVia, tasto('Esci dalla sala', () => (manda('esci'), (modo = 'menu'), scriviTutto())));
  const giocoRiga = riga(),
    bTira = tasto('Tira', () => tira(), 'l3d-oro');
  giocoRiga.append(bTira);
  dock.append(info, menu, soloGioco, soloRiga, salaGioco, salaFormato, salaSquadre, salaTasti, giocoRiga);
  const tutteLeRighe = [menu, soloGioco, soloRiga, salaGioco, salaFormato, salaSquadre, salaTasti, giocoRiga];

  function scriviTasti() {
    const s = srv?.sala,
      p = srv?.partita,
      mia = s?.da === myId();
    const vedi = new Set();
    if (seduto && modo === 'menu') vedi.add(menu);
    if (seduto && modo === 'soloMenu') vedi.add(soloRiga).add(soloGioco);
    if (seduto && modo === 'sala' && s) {
      if (mia) vedi.add(salaGioco).add(salaFormato);
      if (s.squadre) vedi.add(salaSquadre);
      vedi.add(salaTasti);
    }
    if (seduto && (modo === 'solo' || inPartita())) vedi.add(giocoRiga);
    for (const r of tutteLeRighe) r.hidden = !vedi.has(r);
    // il bersaglio occupato da un altro, o una partita a cui non partecipo
    const occupato = (srv?.bersaglio && srv.bersaglio !== myId()) || (p?.fase === 'gioco' && mioLato() < 0);
    bSolo.disabled = !!occupato;
    bOnline.disabled = p?.fase === 'gioco' && mioLato() < 0;
    bSolo501.classList.toggle('scelto', solo.gioco === 501);
    bSolo301.classList.toggle('scelto', solo.gioco === 301);
    if (s) {
      b501.classList.toggle('scelto', s.gioco === 501);
      b301.classList.toggle('scelto', s.gioco === 301);
      bFormati.forEach((b, i) => b.classList.toggle('scelto', [0, 2, 3, 4][i] === s.squadre));
      bSquadre.forEach((b, k) => {
        b.hidden = k >= s.squadre;
        b.classList.toggle('scelto', s.giocatori.find(g => g.id === myId())?.squadra === k);
      });
      bVia.hidden = !mia;
      bVia.disabled = !!s.perche;
    }
    bTira.disabled = !possoTirare();
    bTira.textContent = toccaAMe() ? 'Tira (Spazio)' : 'Aspetta…';
  }
  function scriviInfo() {
    info.hidden = !seduto;
    if (!seduto) return;
    let t = '';
    const s = srv?.sala,
      p = srv?.partita;
    if (modo === 'menu') {
      if (srv?.bersaglio && srv.bersaglio !== myId()) t = 'Si sta allenando ' + nome(srv.bersaglio);
      else if (p?.fase === 'gioco' && mioLato() < 0) t = 'Partita in corso: guarda lo schermo';
      else if (s) t = 'Sala d\'attesa aperta da ' + nome(s.da) + ' · «Online» per entrare';
      else t = 'Freccette · 501 e 301, chiusura sulla doppia';
    } else if (modo === 'soloMenu') t = 'Da solo: gratis, senza premi. Allenamento o contro il computer?';
    else if (modo === 'sala' && s)
      t =
        'Sala d\'attesa · ' + s.gioco + ' · ' + s.giocatori.length + ' giocatori' +
        (s.perche ? ' · ' + s.perche : s.da === myId() ? ' · premi «Via!»' : ' · aspetta il «Via!» di ' + nome(s.da));
    else if (modo === 'solo' && solo.P) {
      const l = solo.P.lati;
      t = solo.avversario ? 'Tu ' + l[0].resto + ' · computer ' + l[1].resto : 'Allenamento · resta ' + l[0].resto;
      t += toccaAMe() ? ' · trascina per mirare, tocca «Tira» quando il mirino passa' : ' · tira il computer';
    } else if (modo === 'partita' && p) {
      const k = mioLato();
      if (p.fase === 'fine') t = p.vincitori.includes(k) ? 'Hai vinto! +5 gettoni' : 'Partita finita';
      else t = 'Ti resta ' + (p.lati[k]?.resto ?? '') + (toccaAMe() ? ' · tocca a te' : ' · tocca a ' + nome(p.tocca));
    }
    if (info.textContent !== t) info.textContent = t;
  }

  // ---------- lo schermo della nicchia ----------
  let firma = '';
  function datiSchermo() {
    if (seduto && modo === 'solo' && solo.P) {
      const P = solo.P,
        t = R.chiTocca(P);
      return {
        titolo: solo.gioco + ' · ' + (solo.avversario ? 'CONTRO IL COMPUTER · ' + NOMI_BRAVURE[solo.avversario].toUpperCase() : 'ALLENAMENTO'),
        lati: P.lati.map((l, k) => ({ nome: k ? 'COMPUTER' : 'TU', resto: l.resto, media: R.media(l), tocca: t?.lato === k })),
        turno: (t ? P.turno.freccette : P.lati[P.vincitori[0] ?? 0].turni.at(-1) || []).map(R.sigla),
        messaggio: solo.messaggio
      };
    }
    const p = srv?.partita;
    if (p) {
      const nomi = l => (p.squadre ? 'SQUADRA ' + SQUADRE[p.lati.indexOf(l)] : nome(l.membri[0]).toUpperCase());
      const k = p.turno.lato;
      return {
        titolo: p.gioco + ' · DOPPIO IN USCITA · ONLINE',
        lati: p.lati.map((l, i) => ({ nome: nomi(l), resto: l.resto, media: l.media, tocca: p.fase === 'gioco' && i === k, fuori: l.fuori })),
        turno: (p.fase === 'gioco' ? p.turno.freccette : p.lati[p.vincitori[0] ?? k]?.ultimo || []).map(R.sigla),
        messaggio:
          p.fase === 'fine'
            ? p.vincitori.length
              ? 'VINCE ' + nomi(p.lati[p.vincitori[0]])
              : 'PARTITA FINITA'
            : p.tocca
              ? 'TOCCA A ' + nome(p.tocca).toUpperCase()
              : ''
      };
    }
    if (srv?.sala) {
      const s = srv.sala;
      return {
        titolo: 'SALA D\'ATTESA · ' + s.gioco,
        righe: s.giocatori.map(g => (s.squadre ? SQUADRE[g.squadra] + ' · ' : '') + nome(g.id).toUpperCase()),
        messaggio: s.perche ? s.perche.toUpperCase() : 'VIA! DI ' + nome(s.da).toUpperCase()
      };
    }
    if (srv?.bersaglio)
      return {
        titolo: 'ALLENAMENTO · ' + nome(srv.bersaglio).toUpperCase(),
        turno: (altrui.get(srv.bersaglio) || []).map(R.sigla)
      };
    return { titolo: 'FRECCETTE', righe: ['501 · 301 · DOPPIO IN USCITA', 'DA SOLO O ONLINE DA 2 A 8', 'AVVICINATI ALLA PEDANA'] };
  }
  function scriviSchermo() {
    const d = datiSchermo(),
      f = JSON.stringify(d);
    const tv = ANGOLO.schermo?.image;
    if (f === firma || !tv) return;
    firma = f;
    const g = tv.getContext('2d'),
      W = tv.width,
      H = tv.height,
      font = (peso, px) => `${peso} ${px}px Bahnschrift, "Segoe UI", sans-serif`;
    const sf = g.createLinearGradient(0, 0, 0, H);
    sf.addColorStop(0, '#0b1733');
    sf.addColorStop(1, '#050a18');
    g.fillStyle = sf;
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#13284f';
    g.fillRect(0, 0, W, 96);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#ffc24a';
    g.font = font(700, 44);
    g.fillText(d.titolo, W / 2, 50, W - 40);
    if (d.lati) {
      const n = d.lati.length;
      if (n <= 2)
        d.lati.forEach((l, k) => {
          const cx = n === 1 ? W / 2 : W * (k ? 0.73 : 0.27);
          if (n > 1 && l.tocca) {
            g.fillStyle = 'rgba(255,194,74,.12)';
            g.fillRect(cx - W * 0.22, 112, W * 0.44, 430);
          }
          g.fillStyle = l.tocca || n === 1 ? '#ffc24a' : '#9fb3d9';
          g.font = font(700, 40);
          g.fillText((l.tocca && n > 1 ? '› ' : '') + l.nome, cx, 150, W * 0.42);
          g.fillStyle = l.fuori ? '#5a6a8e' : '#f4f1e6';
          g.font = font(700, n === 1 ? 300 : 220);
          g.fillText(String(l.resto), cx, n === 1 ? 340 : 330);
          g.fillStyle = '#9fb3d9';
          g.font = font(600, 34);
          g.fillText('MEDIA ' + Number(l.media || 0).toFixed(1), cx, 500);
        });
      else {
        // da 3 a 8: una riga per lato
        const h = Math.min(60, 440 / n);
        d.lati.forEach((l, k) => {
          const y = 120 + h * k + h / 2;
          if (l.tocca) {
            g.fillStyle = 'rgba(255,194,74,.14)';
            g.fillRect(40, y - h / 2, W - 80, h);
          }
          g.font = font(700, Math.round(h * 0.62));
          g.textAlign = 'left';
          g.fillStyle = l.tocca ? '#ffc24a' : l.fuori ? '#5a6a8e' : '#dfe6f5';
          g.fillText((l.tocca ? '› ' : '') + l.nome, 70, y, W * 0.5);
          g.textAlign = 'right';
          g.fillText(String(l.resto), W - 300, y);
          g.fillStyle = '#9fb3d9';
          g.fillText(Number(l.media || 0).toFixed(1), W - 70, y);
          g.textAlign = 'center';
        });
      }
    }
    if (d.righe) {
      g.fillStyle = '#dfe6f5';
      g.font = font(700, 52);
      d.righe.slice(0, 8).forEach((r, i) => g.fillText(r, W / 2, 170 + i * 62, W - 60));
    }
    g.fillStyle = '#13284f';
    g.fillRect(0, H - 120, W, 120);
    if (d.turno) {
      for (let i = 0; i < 3; i++) {
        g.fillStyle = i < d.turno.length ? '#ffc24a' : '#3a4a6e';
        g.font = font(700, 60);
        g.fillText(i < d.turno.length ? d.turno[i] : '•', W * (0.2 + i * 0.2), H - 60);
      }
    }
    if (d.messaggio) {
      const grande = /HAI VINTO|VINCE|SBALLATO|FINITA/.test(d.messaggio);
      if (grande) {
        g.fillStyle = 'rgba(5,10,24,.85)';
        g.fillRect(0, 250, W, 170);
      }
      g.fillStyle = '#ffc24a';
      g.font = font(800, grande ? 88 : 44);
      g.fillText(d.messaggio, grande ? W / 2 : W * (d.turno ? 0.82 : 0.5), grande ? 337 : H - 60, grande ? W - 40 : W * 0.32);
    }
    ANGOLO.schermo.needsUpdate = true;
    copiaTv.getContext('2d').drawImage(tv, 0, 0, copiaTv.width, copiaTv.height);
  }
  function scriviTutto() {
    scriviInfo();
    scriviTasti();
    scriviSchermo();
  }

  // ---------- scelte ----------
  function scegli(cosa) {
    if (cosa === 'online') {
      modo = 'sala';
      manda(srv?.sala ? 'entra' : 'crea', { squadre: 0, gioco: 501 });
    } else modo = cosa;
    scriviTutto();
  }
  function avviaSolo(avversario) {
    solo.avversario = avversario;
    manda('allena');
    nuovaPartitaSolo();
    modo = 'solo';
    notice('Da solo: gratis. Trascina per mirare, tocca «Tira» quando il mirino passa dove vuoi', 'info');
    scriviTutto();
  }
  function nuovaPartitaSolo() {
    togliTutte();
    solo.P = R.nuovaPartita(solo.gioco, solo.avversario ? [['tu'], ['computer']] : [['tu']]);
    solo.tirate = [0, 0];
    solo.messaggio = '';
    solo.ricomincia = 0;
    prontoAt = adesso + 0.3;
    computerAt = adesso + 1;
  }

  // ---------- dal server ----------
  function state(msg) {
    if (msg.no) {
      if (msg.no === 'occupato') notice('Il bersaglio è occupato', 'info');
      if (msg.no === 'piena') notice('La sala è piena (8 giocatori)', 'info');
      if (modo === 'solo') modo = 'menu';
      scriviTutto();
      return;
    }
    const prima = srv;
    srv = msg;
    const p = msg.partita;
    for (const e of msg.ev || []) {
      if (e.e === 'tiro') {
        tiroDiUnAltro(e);
        if (!e.solo) {
          // la prossima freccia dopo il volo, o dopo il cambio a fine turno; a fine turno si tolgono
          const fine = e.esito !== 'avanti';
          prontoAt = adesso + (fine ? CAMBIO : DOPO_TIRO);
          if (fine) togliAt = adesso + CAMBIO - 0.4;
          if (e.esito === 'sballato' && (seduto || vicinoOra)) mostra('SBALLATO', nome(e.id), 1800);
        }
      }
      if (e.e === 'salto') {
        if (String(e.id) === String(myId())) notice('40 secondi senza tirare: la freccia vale zero', 'info');
        prontoAt = adesso + DOPO_TIRO;
      }
      if (e.e === 'via') togliTutte();
      if (e.e === 'fine' && mioLato() >= 0 && seduto) {
        const vinto = e.vincitori.includes(mioLato());
        mostra(vinto ? 'HAI VINTO!' : 'Partita finita', vinto ? '+5 gettoni nel vassoio del cambio' : '', 4000);
      }
    }
    if (seduto && p?.fase === 'gioco' && mioLato() >= 0 && modo !== 'partita') {
      modo = 'partita';
      if (prima?.partita?.n !== p.n) {
        mostra('Si gioca!', p.gioco + ' · chiusura sulla doppia');
        prontoAt = adesso + 1;
      }
    }
    if (seduto && modo === 'sala' && !msg.sala?.giocatori.some(g => g.id === myId()) && !(p?.fase === 'gioco' && mioLato() >= 0))
      modo = 'menu';
    if (seduto && modo === 'partita' && (!p || (p.fase === 'gioco' && mioLato() < 0))) modo = 'menu';
    if (seduto && modo === 'solo' && msg.bersaglio !== myId() && p?.fase === 'gioco') {
      modo = 'menu';
      notice('Comincia una partita online: il bersaglio serve a loro', 'info');
    }
    scriviTutto();
  }

  // ---------- telecamera ----------
  const occhio = new THREE.Vector3(),
    guarda = new THREE.Vector3(),
    occhioMondo = new THREE.Vector3(),
    guardaMondo = new THREE.Vector3();
  let primaVolta = true,
    vicinoA = null,
    vicinoT = 0;
  const gioca = () => modo === 'solo' || modo === 'partita';
  function telecamera(dt) {
    const vo = new THREE.Vector3(),
      vg = new THREE.Vector3();
    if (gioca()) {
      vo.copy(OCCHI);
      vg.set(0, H_BULL - 0.02, 0);
      // dopo il mio tiro: un momento vicino al bersaglio, dove si è piantata
      if (vicinoT > 0 && vicinoA) {
        vo.set(vicinoA.x * 0.6, H_BULL + vicinoA.y * 0.6 + 0.05, Z_FACCIA + 0.95);
        vg.set(vicinoA.x * 0.8, H_BULL + vicinoA.y * 0.8, 0);
      }
    } else {
      // al menu: la nicchia intera, lo schermo e l'insegna
      vo.set(0.45, 1.75, 3.4);
      vg.set(0.45, 1.75, 0);
    }
    const k = primaVolta ? 1 : Math.min(1, dt * 5);
    primaVolta = false;
    occhio.lerp(vo, k);
    guarda.lerp(vg, k);
    occhioMondo.copy(occhio);
    guardaMondo.copy(guarda);
    ANGOLO.root.localToWorld(occhioMondo);
    ANGOLO.root.localToWorld(guardaMondo);
    // giocando la vista si stringe sul bersaglio (si ridà com'era uscendo)
    if (gioca() && !vicinoT) {
      const d = OCCHI.z - Z_FACCIA,
        w = TIRO.inquadra;
      const fovH = 2 * Math.atan(w / 2 / d);
      const fov = (Math.max(2 * Math.atan(Math.tan(fovH / 2) / camera.aspect), fovH) * 180) / Math.PI;
      if (fovPrima == null) fovPrima = camera.fov;
      if (Math.abs(camera.fov - fov) > 0.01) {
        camera.fov += (fov - camera.fov) * Math.min(1, dt * 6);
        camera.updateProjectionMatrix();
      }
    } else if (fovPrima != null && !gioca()) rimettiFov();
  }
  function rimettiFov() {
    if (fovPrima == null) return;
    camera.fov = fovPrima;
    camera.updateProjectionMatrix();
    fovPrima = null;
  }
  const view = () => (seduto ? { eye: occhioMondo, look: guardaMondo } : null);

  // ---------- dita e tasti ----------
  let trascina = null;
  // il tocco sulla scena (da macchinette.js): comincia a spostare la mira
  function tap(x, y) {
    if (!seduto || !gioca()) return;
    trascina = { x, y };
  }
  addEventListener('pointermove', e => {
    if (!trascina || !e.buttons) return (trascina = null);
    const k = TIRO.mmPx / 1000;
    MIRA.x = stringi(MIRA.x + (e.clientX - trascina.x) * k, -0.35, 0.35);
    MIRA.y = stringi(MIRA.y - (e.clientY - trascina.y) * k, -0.35, 0.35);
    trascina = { x: e.clientX, y: e.clientY };
  });
  addEventListener('pointerup', () => (trascina = null));
  const tenuti = new Set();
  addEventListener(
    'keydown',
    e => {
      if (!seduto || !gioca()) return;
      const k = e.code;
      if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(k)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (k === 'Space' && !e.repeat) tira();
        if (k.startsWith('Arrow')) tenuti.add(k);
      }
    },
    true
  );
  addEventListener('keyup', e => tenuti.delete(e.code), true);

  // ---------- il ciclo (da macchinette.js, ogni fotogramma) ----------
  let watching = false,
    watchT = 0,
    vicinoOra = false;
  // vicino al bersaglio: la metà della sala biliardo verso il muro sud, dalla parte dell'arco
  const vicino = pos => !!pos && pos.x > 12.5 && pos.x < 19.2 && pos.z > 0.5 && pos.z < 6.2;
  function update(dt, pos) {
    dt = Math.min(0.05, dt);
    adesso += dt;
    vicinoOra = vicino(pos);
    const dentro = seduto || vicinoOra;
    watchT -= dt;
    if (dentro && watchT <= 0) {
      watchT = 3;
      watching = true;
      // da soli si ripete «allena»: se il telefono è rimasto fermo il server aveva liberato il bersaglio
      manda(seduto && modo === 'solo' ? 'allena' : 'watch');
    } else if (!dentro && watching) {
      watching = false;
      manda('unwatch');
      srv = null;
      altrui.clear();
      scriviSchermo();
    }
    if (!ANGOLO.pronto || (!dentro && !voli.length && !cadute.some(f => f.cade))) return;
    // la mia freccia in mano quando tocca a me
    if (seduto && gioca() && toccaAMe() && !inMano && !voli.some(v => v.mio) && adesso >= prontoAt - 0.6)
      inMano = nuovaFreccia(modo === 'solo' ? COLORI[0] : COLORI[mioLato() % COLORI.length]);
    if (inMano && (!seduto || !gioca() || !toccaAMe())) {
      inMano.removeFromParent();
      inMano = null;
    }
    if (inMano) {
      // davanti agli occhi, in basso a destra, punta verso il mirino
      const m = miraVera();
      const d = 0.5,
        mezzaV = Math.tan((camera.fov * Math.PI) / 360) * d,
        mezzaO = mezzaV * camera.aspect;
      const p = OCCHI.clone().add(new THREE.Vector3(Math.min(0.09, mezzaO * 0.45), -mezzaV * 0.5, -d));
      inMano.position.copy(p);
      inMano.quaternion.setFromUnitVectors(CODA, new THREE.Vector3(m.x, H_BULL + m.y, Z_FACCIA).sub(p).normalize().negate());
    }
    // le frecce della mira
    const lato = (tenuti.has('ArrowRight') ? 1 : 0) - (tenuti.has('ArrowLeft') ? 1 : 0),
      su = (tenuti.has('ArrowUp') ? 1 : 0) - (tenuti.has('ArrowDown') ? 1 : 0);
    if (lato || su) {
      MIRA.x = stringi(MIRA.x + lato * 0.05 * dt, -0.35, 0.35);
      MIRA.y = stringi(MIRA.y + su * 0.05 * dt, -0.35, 0.35);
    }
    // da soli: il computer, la partita che ricomincia
    if (seduto && modo === 'solo' && solo.P) {
      if (solo.ricomincia && adesso >= solo.ricomincia) nuovaPartitaSolo();
      const t = R.chiTocca(solo.P);
      if (t?.id === 'computer' && !voli.length && adesso >= computerAt) {
        computerAt = adesso + 99;
        tiroDelComputer();
      }
    }
    // il volo
    for (const v of [...voli]) {
      v.t += dt;
      if (v.t >= v.fine.t) {
        voli.splice(voli.indexOf(v), 1);
        atterra(v);
        if (v.mio && v.chi === 0 && modo === 'solo') {
          vicinoA = { x: v.fine.x, y: v.fine.y };
          vicinoT = 0.9;
        } else if (v.mio && modo === 'partita') {
          vicinoA = { x: v.fine.x, y: v.fine.y };
          vicinoT = 0.9;
        }
        continue;
      }
      const q = V.inVolo(v.vel, v.t);
      const pos2 = v3(q.pos),
        dir = v3(q.vel).normalize();
      v.f.position.copy(pos2);
      v.f.quaternion.setFromUnitVectors(CODA, dir.clone().negate());
      const asse = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
      v.f.quaternion.premultiply(
        new THREE.Quaternion().setFromAxisAngle(asse, 0.1 * Math.exp(-v.t / 0.12) * Math.sin(2 * Math.PI * 7 * v.t))
      );
      v.f.rotateOnAxis(new THREE.Vector3(0, 0, 1), v.t * 25);
    }
    // le rimbalzate cadono a terra
    for (const f of cadute) {
      const c = f.cade;
      if (!c) continue;
      c.vel.y -= G * dt;
      c.pos.addScaledVector(c.vel, dt);
      f.position.copy(c.pos);
      f.rotateX(9 * dt);
      if (c.pos.y <= 0.004) {
        f.position.y = 0.004;
        f.quaternion.setFromEuler(new THREE.Euler(0, Math.random() * 6, Math.PI / 2));
        f.cade = null;
      }
    }
    if (togliAt && adesso >= togliAt && !voli.length) togliTutte();
    if (vicinoT > 0) vicinoT = Math.max(0, vicinoT - dt);
    if (seduto) telecamera(dt);
    // il mirino sul bersaglio
    if (!mirino3d && ANGOLO.root) mirino3d = creaMirino();
    const vedoMirino = !!(seduto && gioca() && toccaAMe() && inMano);
    if (mirino3d) mirino3d.visible = vedoMirino;
    if (vedoMirino && mirino3d) {
      const m = miraVera();
      mirino3d.position.set(m.x, H_BULL + m.y, Z_FACCIA + 0.004);
    }
    mostraTv(seduto && gioca());
    if (esitoT > 0 && (esitoT -= dt) <= 0) esito.hidden = true;
    scriviTutto();
  }

  // ---------- il posto (per macchinette.js): uno alla pedana ----------
  const spots = [
    {
      x: 17.75,
      z: 3.3,
      hx: 0.45,
      hz: 0.3,
      pad: 0.5,
      label: 'Gioca a freccette',
      where: 'Sala biliardo',
      vend: true,
      machine: 'freccette-0',
      act: () => {}
    }
  ];
  const posto = {
    root: scene,
    freccette: true,
    seat: 0,
    enter() {
      seduto = true;
      primaVolta = true;
      modo =
        srv?.partita?.fase === 'gioco' && mioLato() >= 0
          ? 'partita'
          : srv?.sala?.giocatori.some(g => g.id === myId())
            ? 'sala'
            : 'menu';
      watchT = 0;
      scriviTutto();
    },
    state: () => 'scegli',
    reset() {},
    hit: () => null,
    play() {},
    land() {},
    typing() {},
    take: () => null,
    ready: () => null,
    collect() {},
    fill() {},
    update() {}
  };
  // per le pagine di prova (anteprima/_prova-freccette-lobby.html): il gioco senza dita
  if (location.pathname.includes('/_prova-'))
    globalThis.freccetteProva = {
      tira,
      mira: MIRA,
      miraVera,
      avviaSolo,
      scegli,
      salta(s) {
        for (let t = 0; t < s; t += 1 / 60) update(1 / 60, { x: 17.75, z: 3.3 });
      },
      stato: () => ({
        modo,
        seduto,
        tocca: toccaAMe(),
        possoTirare: possoTirare(),
        solo: solo.P && { resti: solo.P.lati.map(l => l.resto), tirate: [...solo.tirate] },
        piantate: piantate.length,
        voli: voli.length,
        srv
      })
    };
  function leave() {
    if (!seduto) return;
    if (modo === 'solo') manda('libera');
    if (modo === 'sala') manda('esci');
    if (inPartita()) {
      manda('lascia');
      notice('Sei uscito dalla partita di freccette', 'info');
    }
    seduto = false;
    modo = null;
    inMano?.removeFromParent();
    inMano = null;
    trascina = null;
    vicinoT = 0;
    rimettiFov();
    info.hidden = esito.hidden = true;
    mostraTv(false);
    if (mirino3d) mirino3d.visible = false;
    scriviTutto();
  }
  return {
    spots,
    seat: () => posto,
    update,
    view,
    tap,
    state,
    leave,
    copre: () => false, // chi gioca resta la sua figura della Lobby, in piedi alla pedana
    seduto: () => seduto
  };
}
