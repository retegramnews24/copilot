// Bowling nella Lobby 3D (docs/bowling.md, «Il gioco»). Al tablet di ogni pista: «Da solo» (allenamento: gratis,
// senza record) o «Online» (sala d'attesa: da 2 a 8, ognuno sulla sua pista o a squadre da 2 a 4, una partita a
// frame alterni per squadra; gratis, 5 gettoni a chi vince). Scelte del proprietario del 18 dicembre 2026.
// Il tiro è il modo 2 della pagina di prova (anteprima/_prova-bowling.html): «Vai», il personaggio corre da solo, un
// tocco sulla pista lascia la palla verso quel punto; la forza è quanto è avanti la rincorsa; il pallino dell'effetto
// si sposta col dito (o ← →). Il personaggio che tira è bowling-tiro.js, la fisica bowling-fisica.js: i numeri del
// lancio vanno al server (server/club/bowling-hub.js), che rifà il tiro e conta i birilli; gli altri telefoni in sala
// rifanno lo stesso tiro (stesso risultato al bit) e vedono rotolare la palla e cadere i birilli.
// createBowling(deps) → { spots, seat(i), update(dt, pos), view(), tap(x, y, rect), state(msg), leave(), copre(id) }
import { allaFine } from '../vita.js?v=d8b7afe642';
import * as THREE from 'three';
import { makeCharacter } from '../personaggio/personaggio.js?v=f4c2496ba4';
import { readLook } from '../appearance.js?v=44261e149e';
import { FISICA as F, TIRO, creaTiratore, misuraMano, preparaTiratore } from './bowling-tiro.js?v=a6cf15870a';
import { vedi } from './vedi.js?v=f5aa2c7c7c';
import { BOWL, postiBirilli, postiPalle } from './bowling-misure.js?v=7b46a3a3d0';
import { SALA_BOWLING } from './sala-bowling.js?v=3339198bcc';
import { aChePunto, finita, punteggio } from '../bowling-regole.js?v=c9fcf0cf0f';
import { disegnaSchermo, disegnaTablet } from './bowling-schermi.js?v=58f24fdcc4';

const XF = BOWL.xf,
  XP = BOWL.xa + 0.8; // il piatto del caricatore
const SQUADRE = ['A', 'B', 'C', 'D'];
export const COLORI = ['#ffd257', '#5fd0ff', '#ff7ab8', '#7be08a'];
const stringi = (v, a, b) => Math.max(a, Math.min(b, v));
const V = new THREE.Vector3(),
  Q = new THREE.Quaternion(),
  M4 = new THREE.Matrix4(),
  UNO = new THREE.Vector3(1, 1, 1),
  ZERO = new THREE.Vector3(0, 0, 0);
const conta = m => {
  let n = 0;
  for (let i = 0; i < 10; i++) n += (m >> i) & 1;
  return n;
};

const STILE = `
.l3d-bowl-tab{position:absolute;left:calc(var(--sl,0px) + 8px);top:calc(var(--st,0px) + 56px);z-index:2;pointer-events:none;
 background:rgba(14,12,22,.82);border:1px solid rgba(232,195,90,.45);border-radius:12px;padding:6px 8px;
 font:600 12px system-ui,sans-serif;color:#f3efe4;font-variant-numeric:tabular-nums;max-width:calc(100% - 16px);overflow:hidden}
.l3d-bowl-tab[hidden],.l3d-bowl-esito[hidden],.l3d-bowl-eff[hidden]{display:none}
.l3d-bowl-tab table{border-collapse:collapse}
.l3d-bowl-tab td{padding:1px 3px;text-align:center;border-left:1px solid rgba(255,255,255,.12);min-width:20px}
.l3d-bowl-tab td.n{text-align:left;border-left:0;max-width:120px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.l3d-bowl-tab td.t{color:#ffd257;font-weight:800;min-width:30px}
.l3d-bowl-tab tr.tocca td.n{color:#ffd257}
.l3d-bowl-tab tr.mio td.n:before{content:'▸ '}
.l3d-bowl-tab small{display:block;font-size:10px;color:#b9b3a3;font-weight:500}
.l3d-bowl-esito{position:absolute;left:0;right:0;top:24%;text-align:center;font:900 44px system-ui,sans-serif;color:#ffd257;
 text-shadow:0 3px 0 #000,0 0 22px rgba(0,0,0,.7);pointer-events:none;transition:opacity .3s;z-index:2}
.l3d-bowl-esito small{display:block;font-size:16px;color:#f3efe4}
.l3d-bowl-eff{order:2;position:relative;width:min(260px,60vw);height:14px;margin:32px 0 6px;border-radius:7px;
 border:2px solid rgba(232,195,90,.7);background:rgba(16,17,20,.6);touch-action:none;cursor:ew-resize}
.l3d-bowl-eff:before{content:'';position:absolute;left:50%;top:-3px;bottom:-3px;width:2px;background:rgba(255,255,255,.5)}
.l3d-bowl-eff:after{content:'';position:absolute;inset:-16px -14px}
.l3d-bowl-eff b{position:absolute;top:-8px;left:50%;width:26px;height:26px;margin-left:-13px;border-radius:50%;
 background:#ffd257;box-shadow:0 0 8px #000}
.l3d-bowl-eff span{position:absolute;top:-20px;left:0;right:0;text-align:center;font:600 11px system-ui,sans-serif;
 color:#d8d2c0;text-shadow:0 1px 0 #000;white-space:nowrap}
.l3d button.l3d-bowl-sq{border-width:2px}
.l3d button.l3d-bowl-sq.scelto{background:var(--c);color:#14151a}
`;

export function createBowling({
  scene,
  camera,
  el,
  dock,
  touch,
  send = () => {},
  notice = () => {},
  audio = () => null,
  lookOf = () => null,
  nameOf = () => '',
  myId = () => null,
  exit = () => {}
}) {
  const stile = document.createElement('style');
  stile.textContent = STILE;
  document.head.append(stile);
  allaFine(() => stile.remove());

  // ---------- le piste: palle (5 per pista dalla sua parte del caricatore), birilli, il tiro che rotola ----------
  const piste = BOWL.piste.map((ZP, i) => {
    const coppia = i >> 1,
      lato = i % 2 ? 1 : -1,
      ZC = BOWL.coppie[coppia];
    const POSTI = postiPalle(ZC)
      .filter(p => p.lato === lato)
      .map(p => new THREE.Vector3(...p.p));
    const palle = POSTI.map((p, j) => ({
      k: coppia * 10 + (lato < 0 ? 0 : 5) + j,
      p: p.clone(),
      q: new THREE.Quaternion(),
      via: false
    }));
    return {
      i,
      ZP,
      POSTI,
      palle,
      fila: [...palle],
      inMano: null,
      inPista: null,
      ritorno: null,
      tiro: null,
      inPiedi: 1023, // i birilli in piedi mostrati quando non rotola niente
      prima: 1023,
      fallo: false,
      chi: null, // il giocatore che sta tirando
      posti: postiBirilli(ZP),
      attivo: 0, // secondi in cui va ridisegnata
      luogo: {
        xf: XF,
        z: ZP,
        presa: { x: XP + 0.1, z: ZC + lato * 0.69, yaw: lato < 0 ? Math.PI : 0 },
        attesa: { x: BOWL.xa + 0.5, z: ZP - 0.1 }
      }
    };
  });
  const sala = () => SALA_BOWLING.sala;
  const pronta = () => !!(sala()?.palle && sala().birilli.length);

  function disegnaPista(P, dt) {
    const s = sala();
    P.fila.forEach((b, i) => {
      // le palle della fila scorrono fino al loro posto, rotolando
      const d = V.copy(P.POSTI[i]).sub(b.p),
        l = d.length();
      if (l > 1e-4) {
        const passo = Math.min(l, 0.9 * dt);
        b.p.addScaledVector(d, passo / l);
        b.q.premultiply(Q.setFromAxisAngle(V.set(0, 0, 1), passo / BOWL.raggioPalla));
        P.attivo = Math.max(P.attivo, 0.1);
      }
    });
    for (const b of P.palle) s.palle.setMatrixAt(b.k, M4.compose(b.p, b.q, b.via ? ZERO : UNO));
    for (let i = 0; i < 10; i++) {
      const b = P.tiro?.birilli[i];
      if (b)
        M4.compose(V.set(XF + b.px, b.py, P.ZP + b.pz), Q.set(b.qx, b.qy, b.qz, b.qw), b.via ? ZERO : UNO);
      else M4.compose(V.set(...P.posti[i]), Q.identity(), (P.inPiedi >> i) & 1 ? UNO : ZERO);
      for (const m of s.birilli) m.setMatrixAt(P.i * 10 + i, M4);
    }
  }

  // ---------- chi gioca: il personaggio (il mio e quelli degli altri), ognuno col suo tiratore ----------
  const giocatori = new Map(); // id → G {id, c, T, P, mio, replay, posto}
  let MANO = null; // dove sta la palla al rilascio rispetto ai piedi (uguale per tutti)
  function giocatore(id, P, posto = 0) {
    let G = giocatori.get(id);
    if (G && G.P === P && G.posto === posto) return G;
    if (G) togli(id);
    const mio = id === myId();
    G = { id, P, mio, c: null, T: null, luogo: P.luogo, replay: null, coda: [], posto };
    giocatori.set(id, G);
    const c = makeCharacter(mio ? readLook() : lookOf(id) || {});
    preparaTiratore(c).then(() => {
      if (giocatori.get(id) !== G) return;
      c.root.traverse(o => o.isMesh && (o.castShadow = true));
      scene.add(c.root);
      if (!MANO) MANO = misuraMano(c);
      // i compagni di squadra aspettano uno di fianco all'altro, sulla rincorsa
      const luogo = { ...P.luogo, attesa: { x: BOWL.xa + 0.35, z: P.ZP - 0.45 + 0.3 * posto } };
      G.luogo = luogo;
      G.c = c;
      G.T = creaTiratore(c, luogo, (e, d) => suTiratore(G, e, d));
      G.T.aggiorna(0);
    });
    return G;
  }
  function togli(id) {
    const G = giocatori.get(id);
    if (!G) return;
    giocatori.delete(id);
    G.c?.root.removeFromParent();
    const P = G.P;
    // la palla che aveva in mano torna nella fila
    if (P.inMano?.G === G) {
      P.fila.unshift(P.inMano.palla);
      P.inMano = null;
    }
    P.attivo = 1;
  }

  // ---------- il mio stato ----------
  let srv = null, // l'ultimo stato del server: {piste, sala, partita}
    seduto = false,
    pistaScelta = 0, // la pista del tablet dove sono entrato
    modo = null, // null | 'menu' | 'solo' | 'sala' | 'partita'
    soloTiri = [], // la mia partita da solo
    invio = null, // il mio tiro da mandare dopo la scivolata (un fallo arriva dopo il lancio)
    adesso = 0;
  const scelta = { mira: 0, forza: 0.6, effetto: 0 };
  const io = () => giocatori.get(myId());
  const mioLato = () =>
    srv?.partita?.lati.find(l => l.membri.includes(myId()) && !l.usciti.includes(myId())) || null;
  const latoDi = P =>
    srv?.partita?.fase === 'gioco' && srv.partita.lati.find(l => l.pista === P.i && !l.fuori);
  function toccaAMe() {
    if (modo === 'solo') return !finita(soloTiri);
    if (modo === 'partita') return mioLato()?.tocca === myId() && srv.partita.fase === 'gioco';
    return false;
  }

  // ---------- quello che fa il tiratore ----------
  function suTiratore(G, e, d) {
    const P = G.P;
    if (e === 'presa') {
      P.inMano = { palla: P.fila.shift(), da: 0.14, G };
      P.attivo = 1;
    }
    if (e === 'lancio') {
      const r = G.replay;
      const q = r ? r.q : d.q,
        fallo = r ? r.fallo : d.fallo;
      const prima = r ? r.prima : P.inPiedi;
      P.tiro = F.nuovoTiro({ birilli: prima });
      F.lancia(P.tiro, q);
      P.prima = prima;
      P.fallo = fallo;
      P.chi = G;
      P.inPista = P.inMano?.palla || P.fila.shift();
      P.inMano = null;
      G.replay = null;
      if (G.mio) invio = { q, fallo, prima, quando: adesso + 0.3 };
      suona('lancio', 0.6);
    }
    if (e === 'fallo') {
      // passata la linea scivolando dopo il lancio: il tiro rotola ma non vale
      if (d.lanciata && P.chi === G) P.fallo = true;
      if (G.mio && invio && d.lanciata) invio.fallo = true;
      if (G.mio && !d.tira) {
        // ha passato la linea con la palla in mano: il tiro è perso (fallo)
        mostra('FALLO', 'hai passato la linea con la palla in mano');
        manda({ q: F.rilascio({}), fallo: true, prima: P.inPiedi });
        if (modo === 'solo') segnaSolo(-1, P.inPiedi);
      }
    }
    if (e === 'libero') {
      const lontano = Math.hypot(G.T.x - G.luogo.attesa.x, G.T.z - G.luogo.attesa.z) > 0.1;
      if (G.mio && G.T.conPalla && toccaAMe()) G.T.torna();
      else if (G.T.conPalla) {
        // non tocca più a lui (o è un altro): la palla torna nella fila
        if (P.inMano?.G === G) {
          P.fila.unshift(P.inMano.palla);
          P.inMano = null;
        }
        G.T.conPalla = false;
        G.T.torna();
      } else if ((!G.mio || !toccaAMe()) && lontano) G.T.torna(); // al suo posto ad aspettare
    }
  }
  function manda({ q, fallo, prima }) {
    if (modo === 'partita') send({ type: 'bowling', action: 'tiro', q, fallo });
    else if (modo === 'solo') send({ type: 'bowling', action: 'tiroAllena', q, fallo, birilli: prima });
  }
  function segnaSolo(n, resto) {
    soloTiri.push(n);
    const P = piste[pistaScelta];
    P.inPiedi = aChePunto(soloTiri).nuovi ? 1023 : resto;
    P.attivo = 1;
    scriviTutto();
    if (finita(soloTiri)) mostra(punteggio(soloTiri).totale + ' punti', 'allenamento finito', 3500);
  }

  // il tiro finito: quanti birilli, la palla torna dal cofano
  function fineTiro(P) {
    const giu = P.fallo ? 0 : conta(P.prima) - conta(F.inPiedi(P.tiro));
    const resto = P.fallo ? P.prima : F.inPiedi(P.tiro);
    const mio = P.chi?.mio,
      vicino = P.i === pistaVista();
    if (vicino) {
      if (P.fallo) mostra('FALLO', 'oltre la linea: il tiro non conta');
      else if (resto === 0) mostra(P.prima === 1023 ? 'STRIKE!' : 'SPARE!', 'tutti giù');
      else if (P.tiro.canalina && giu === 0) mostra('Canalina', mio ? 'nessun birillo' : '');
      else mostra(giu + (giu === 1 ? ' birillo' : ' birilli'), 'ne restano ' + conta(resto));
    }
    P.ritorno = { palla: P.inPista, quando: adesso + 1.2 };
    P.inPista = null;
    P.tiro = null;
    P.chi = null;
    if (mio && modo === 'solo') segnaSolo(P.fallo ? -1 : giu, resto);
    else {
      // in partita i birilli del tiro dopo li dice il server; da soli (un altro) la spazzola dopo uno strike
      const l = latoDi(P);
      P.inPiedi = l ? l.birilli : resto === 0 ? 1023 : resto;
    }
    P.attivo = 1.5;
  }

  // ---------- gli altri: il loro tiro rifatto col loro personaggio ----------
  function tiroDiUnAltro(ev) {
    if (ev.id === myId()) return;
    const P = piste[ev.pista];
    if (!P) return;
    const l = srv?.partita?.lati.find(x => x.pista === ev.pista);
    const posto = l ? Math.max(0, l.membri.indexOf(ev.id)) : 0;
    const G = giocatore(ev.id, P, posto);
    G.coda.push({ q: ev.q, fallo: !!ev.fallo, prima: ev.prima ?? 1023 });
  }
  // il prossimo tiro in coda: prende la palla (se non ce l'ha), va alla partenza, corre e lascia quando la rincorsa è
  // avanti quanto la forza del tiro
  function rifai(G) {
    const T = G.T;
    if (!T || !G.coda.length || G.P.tiro) return;
    const r = G.coda[0];
    if (!G.replay) {
      if (T.fase === 'libero' && !T.conPalla) return void T.prendi();
      if (T.fase !== 'pronto') return;
      G.replay = r;
      G.coda.shift();
      const v = Math.sqrt(r.q.vx * r.q.vx + r.q.vz * r.q.vz) / 1000;
      r.forza = stringi((v - TIRO.forzaMin) / (TIRO.forzaMax - TIRO.forzaMin), 0, 1);
      T.parti(0);
    }
  }

  // ---------- schermi, tabellone, tasti ----------
  const tab = document.createElement('div');
  tab.className = 'l3d-bowl-tab';
  tab.hidden = true;
  const esito = document.createElement('div');
  esito.className = 'l3d-bowl-esito';
  esito.hidden = true;
  el.append(tab, esito);
  let esitoT = 0;
  function mostra(testo, sotto = '', ms = 2600) {
    esito.innerHTML = '';
    esito.append(testo);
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
  const effetto = document.createElement('div');
  effetto.className = 'l3d-bowl-eff';
  effetto.hidden = true;
  effetto.innerHTML = '<span>effetto</span><b></b>';
  const riga = cls => {
    const r = document.createElement('div');
    r.className = 'l3d-mosse ' + (cls || '');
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
  // il menu davanti al tablet
  const menu = riga();
  const bSolo = tasto('Da solo', () => scegli('solo'), 'l3d-oro'),
    bOnline = tasto('Online', () => scegli('online'));
  menu.append(
    bSolo,
    bOnline,
    tasto('✕', () => exit(), 'tondo')
  );
  // la sala d'attesa
  const salaFormato = riga(),
    salaSquadre = riga(),
    salaTasti = riga();
  const bVia = tasto('Via!', () => send({ type: 'bowling', action: 'via' }), 'l3d-oro');
  salaTasti.append(
    bVia,
    tasto('Esci dalla sala', () => esciDallaSala())
  );
  [0, 2, 3, 4].forEach(n =>
    salaFormato.append(
      tasto(n ? n + ' squadre' : 'Ognuno per sé', () =>
        send({ type: 'bowling', action: 'formato', squadre: n })
      )
    )
  );
  // i tasti del tiro: ◀ piedi, il tasto grande, piedi ▶
  const tiro = riga();
  const bSx = tasto('◀', () => passo(-0.1), 'tondo'),
    bTira = tasto('…', () => premi(), 'l3d-oro'),
    bDx = tasto('▶', () => passo(0.1), 'tondo');
  tiro.append(bSx, bTira, bDx);
  dock.append(info, effetto, menu, salaFormato, salaSquadre, salaTasti, tiro);
  const passo = d => {
    const T = io()?.T;
    if (T?.fase === 'pronto' && toccaAMe()) T.mettiPiedi(T.piedi + d);
  };
  function premi() {
    const T = io()?.T;
    if (!T || !toccaAMe()) return;
    if (T.fase === 'pronto') {
      scelta.mira = T.z - io().P.ZP + (MANO?.lato || 0);
      scelta.forza = 0;
      T.parti(0);
    } else if (T.fase === 'rincorsa') lascia();
  }
  const lascia = () => {
    const T = io()?.T;
    if (T?.fase === 'rincorsa') T.lascia({ ...scelta, forza: stringi(T.avanti(), 0, 1) });
  };
  // l'effetto col dito sulla barra
  const mettiEffetto = e => {
    const r = effetto.getBoundingClientRect();
    const v = stringi(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
    scelta.effetto = Math.abs(v) < 0.08 ? 0 : v;
  };
  effetto.addEventListener('pointerdown', e => {
    e.stopPropagation();
    try {
      effetto.setPointerCapture(e.pointerId);
    } catch {}
    mettiEffetto(e);
  });
  effetto.addEventListener('pointermove', e => e.buttons && mettiEffetto(e));

  // dal punto toccato sullo schermo alla mira ai birilli: la riga dalla mano al punto sulla pista, allungata fino ai
  // birilli (come mirando alle frecce); sopra l'orizzonte vale il punto sul piano dei birilli
  const raggio = new THREE.Raycaster(),
    PUNTO = new THREE.Vector2();
  function miraDa(x, y, rect) {
    const G = io();
    if (!G?.T) return;
    const T = G.T,
      P = G.P;
    PUNTO.set(((x - rect.left) / rect.width) * 2 - 1, 1 - ((y - rect.top) / rect.height) * 2);
    raggio.setFromCamera(PUNTO, camera);
    const o = raggio.ray.origin,
      d = raggio.ray.direction;
    const x0 = T.x + (MANO?.avanti || 0) - XF,
      z0 = T.z + (MANO?.lato || 0) - P.ZP;
    const L = F.PISTA.lunga;
    let xl = -1,
      zl = 0;
    if (d.y < -1e-4) {
      const t = -o.y / d.y;
      xl = o.x + d.x * t - XF;
      zl = o.z + d.z * t - P.ZP;
    }
    if (xl < x0 + 2 || xl > L) {
      if (d.x < 1e-4) return;
      const t = (XF + L - o.x) / d.x;
      scelta.mira = stringi(o.z + d.z * t - P.ZP, -TIRO.mira, TIRO.mira);
      return;
    }
    scelta.mira = stringi(z0 + ((zl - z0) * (L - x0)) / (xl - x0), -TIRO.mira, TIRO.mira);
  }
  const miaRincorsa = () => seduto && toccaAMe() && io()?.T?.fase === 'rincorsa';
  // il tocco sulla scena (da macchinette.js): nella rincorsa lascia la palla verso il punto toccato
  function tap(x, y, rect) {
    if (!miaRincorsa()) return;
    miraDa(x, y, rect);
    lascia();
  }
  // col mouse la riga della mira segue il puntatore
  el.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse' && miaRincorsa() && e.target.tagName === 'CANVAS')
      miraDa(e.clientX, e.clientY, e.target.getBoundingClientRect());
  });
  // tastiera: A D i piedi, ← → l'effetto, Spazio «Vai» e poi tira dove punta la riga
  const tenuti = new Set();
  addEventListener(
    'keydown',
    e => {
      if (!seduto || !io()) return;
      const k = e.code;
      if (['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight', 'Space'].includes(k) && toccaAMe()) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (e.repeat) return;
        if (k === 'KeyA') passo(-0.1);
        if (k === 'KeyD') passo(0.1);
        if (k === 'Space') premi();
        if (k.startsWith('Arrow')) tenuti.add(k);
      }
    },
    true
  );
  addEventListener('keyup', e => tenuti.delete(e.code), true);

  // la linea della mira sulla pista e la freccia
  const azzurro = new THREE.MeshBasicMaterial({
    color: '#12d8ff',
    transparent: true,
    opacity: 0.85,
    depthWrite: false
  });
  const linea = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.07), azzurro);
  linea.rotation.order = 'YXZ';
  const freccia = new THREE.Mesh(new THREE.BufferGeometry(), azzurro);
  freccia.geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([0.25, 0, 0, -0.2, 0, -0.11, -0.2, 0, 0.11], 3)
  );
  freccia.rotation.order = 'YXZ';
  linea.visible = freccia.visible = false;
  scene.add(linea, freccia);
  function rigaMira() {
    const G = io(),
      T = G?.T;
    const vedi = seduto && !!T && toccaAMe() && (T.fase === 'pronto' || T.fase === 'rincorsa');
    linea.visible = freccia.visible = vedi;
    if (!vedi) return;
    const z0 = T.z + (MANO?.lato || 0),
      x0 = XF + 0.1,
      x1 = XF + F.PISTA.lunga,
      z1 = T.fase === 'pronto' ? z0 : G.P.ZP + scelta.mira;
    linea.position.set((x0 + x1) / 2, 0.006, (z0 + z1) / 2);
    linea.scale.x = Math.hypot(x1 - x0, z1 - z0);
    linea.rotation.set(-Math.PI / 2, -Math.atan2(z1 - z0, x1 - x0), 0);
    const k = 4.5 / (x1 - x0);
    freccia.position.set(x0 + (x1 - x0) * k, 0.008, z0 + (z1 - z0) * k);
    freccia.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
  }

  // ---------- scritte: nome, tabellone, tasti ----------
  const nome = id => (id === myId() ? 'Tu' : nameOf(id) || 'Giocatore');
  const nomiLato = l => l.membri.map(nome).join(', ');
  function righeTabellone() {
    if (modo === 'solo')
      return [{ nome: 'Tu (allenamento)', tiri: soloTiri, mio: true, tocca: !finita(soloTiri) }];
    const p = srv?.partita;
    if (!p) return [];
    return p.lati.map((l, k) => ({
      nome: (p.squadre ? 'Squadra ' + SQUADRE[k] + ': ' : '') + nomiLato(l) + (l.fuori ? ' (uscito)' : ''),
      pista: l.pista,
      tiri: l.tiri,
      mio: l.membri.includes(myId()),
      tocca: !!l.tocca && p.fase === 'gioco',
      chi: l.tocca
    }));
  }
  function scriviTabellone() {
    const righe = righeTabellone();
    tab.hidden = !seduto || !righe.length || modo === 'menu' || modo === 'sala';
    if (tab.hidden) return;
    const t = document.createElement('table');
    for (const r of righe) {
      const p = punteggio(r.tiri);
      const tr = t.insertRow();
      tr.className = (r.mio ? 'mio ' : '') + (r.tocca ? 'tocca' : '');
      const n = tr.insertCell();
      n.className = 'n';
      n.textContent = r.nome;
      if (r.pista != null) {
        const s = document.createElement('small');
        s.textContent = 'pista ' + (r.pista + 1) + (r.tocca && r.chi ? ' · tira ' + nome(r.chi) : '');
        n.append(s);
      }
      for (let f = 0; f < 10; f++) {
        const c = tr.insertCell(),
          fr = p.frames[f];
        c.textContent = fr ? fr.segni.join(' ') : '';
        if (fr?.tot != null) {
          const s = document.createElement('small');
          s.textContent = fr.tot;
          c.append(s);
        }
      }
      const tot = tr.insertCell();
      tot.className = 't';
      tot.textContent = p.totale;
    }
    tab.replaceChildren(t);
  }
  let schermiFatti = '';
  function scriviSchermi() {
    const s = sala();
    if (!s?.schermi?.size) return;
    // ogni pista: chi ci gioca (partita, allenamento mio o di un altro)
    const dati = piste.map(P => {
      const p = srv?.partita,
        l = p?.lati.find(x => x.pista === P.i);
      if (l)
        return {
          nomi:
            (p.squadre ? 'Squadra ' + SQUADRE[p.lati.indexOf(l)] + ' · ' : '') +
            l.membri.map(nome).join(', '),
          tiri: l.tiri,
          tocca:
            p.fase === 'gioco' && l.tocca
              ? 'tocca a ' + nome(l.tocca)
              : p.fase === 'fine'
                ? 'partita finita'
                : ''
        };
      if (modo === 'solo' && seduto && P.i === pistaScelta)
        return { nomi: 'Tu · allenamento', tiri: soloTiri, tocca: finita(soloTiri) ? 'finito' : '' };
      const chi = srv?.piste?.[P.i];
      if (chi) return { nomi: nome(chi) + ' · allenamento', tiri: null, tocca: '' };
      return null;
    });
    const firma = JSON.stringify(dati);
    if (firma === schermiFatti) return;
    schermiFatti = firma;
    dati.forEach((d, i) => {
      const t = s.schermi.get('schermo_punti_' + (i + 1));
      if (t) disegnaSchermo(t, i + 1, d);
      const tb = s.schermi.get('schermo_tablet_' + (i + 1));
      if (tb) disegnaTablet(tb, i + 1, d ? 'pista occupata' : 'pista pronta');
    });
  }
  function scriviTasti() {
    const T = io()?.T;
    // il menu: davanti al tablet, e a partita finita per giocarne un'altra
    vedi(menu, !(seduto && (modo === 'menu' || (modo === 'partita' && srv?.partita?.fase === 'fine'))));
    if (!menu.hidden) {
      const p = srv?.partita,
        s = srv?.sala;
      const occupata = srv?.piste?.[pistaScelta] && srv.piste[pistaScelta] !== myId();
      const inGioco = p?.fase === 'gioco' && p.lati.some(l => l.pista === pistaScelta);
      bSolo.disabled = !!(occupata || inGioco);
      bOnline.disabled = p?.fase === 'gioco';
      bOnline.textContent = s
        ? 'Online · entra (' + s.giocatori.length + '/8)'
        : p?.fase === 'gioco'
          ? 'Partita in corso'
          : 'Online';
    }
    const s = srv?.sala,
      creo = s?.da === myId();
    const inSala = seduto && modo === 'sala' && !!s;
    vedi(salaTasti, !inSala);
    vedi(salaFormato, !(inSala && creo));
    vedi(salaSquadre, !(inSala && s.squadre));
    if (inSala) {
      vedi(bVia, !creo);
      bVia.disabled = !!s.perche;
      [...salaFormato.children].forEach((b, k) =>
        b.classList.toggle('l3d-oro', [0, 2, 3, 4][k] === s.squadre)
      );
      if (s.squadre) {
        const mia = s.giocatori.find(g => g.id === myId())?.squadra;
        if (salaSquadre.children.length !== s.squadre)
          salaSquadre.replaceChildren(
            ...SQUADRE.slice(0, s.squadre).map((n, k) => {
              const b = tasto(
                'Squadra ' + n,
                () => send({ type: 'bowling', action: 'squadra', s: k }),
                'l3d-bowl-sq'
              );
              b.style.setProperty('--c', COLORI[k]);
              b.style.borderColor = COLORI[k];
              return b;
            })
          );
        [...salaSquadre.children].forEach((b, k) => b.classList.toggle('scelto', k === mia));
      }
    }
    const gioco = seduto && (modo === 'solo' || modo === 'partita') && !!T;
    const mioTurno = gioco && toccaAMe();
    vedi(tiro, !mioTurno || !(T.fase === 'pronto' || T.fase === 'rincorsa'));
    vedi(effetto, tiro.hidden);
    if (!tiro.hidden) {
      vedi(bSx, T.fase !== 'pronto');
      vedi(bDx, T.fase !== 'pronto');
      bTira.textContent =
        T.fase === 'pronto'
          ? 'Vai' + (touch ? '' : ' (Spazio)')
          : touch
            ? 'Tocca la pista!'
            : 'Clic sulla pista!';
      effetto.querySelector('b').style.left = 50 + scelta.effetto * 46 + '%';
      effetto.querySelector('span').textContent =
        'effetto' +
        (scelta.effetto < -0.07
          ? ': curva a sinistra'
          : scelta.effetto > 0.07
            ? ': curva a destra'
            : ': dritta (sposta il pallino)');
    }
  }
  function scriviInfo() {
    vedi(info, !seduto);
    if (!seduto) return;
    let t = 'Bowling · pista ' + (pistaScelta + 1);
    const s = srv?.sala,
      p = srv?.partita;
    if (modo === 'menu') t += ' · scegli come giocare';
    else if (modo === 'sala' && s) {
      const chi = s.giocatori
        .map(g => nome(g.id) + (s.squadre ? ' (' + SQUADRE[g.squadra] + ')' : ''))
        .join(', ');
      t =
        "Sala d'attesa · " +
        chi +
        (s.perche ? ' · ' + s.perche : s.da === myId() ? ' · pronti: premi «Via!»' : ' · aspetta il «Via!»');
    } else if (modo === 'solo') {
      const a = aChePunto(soloTiri);
      t += a.finita ? ' · allenamento finito' : ' · allenamento · frame ' + a.frame + ', tiro ' + a.tiro;
    } else if (modo === 'partita' && p) {
      const l = mioLato();
      if (p.fase === 'fine') {
        const vinto = p.vincitori.some(k => p.lati[k].membri.includes(myId()));
        t = p.vincitori.length ? (vinto ? 'Hai vinto! +5 gettoni' : 'Partita finita') : 'Partita finita';
      } else if (l && finita(l.tiri)) t += ' · hai finito: aspetta gli altri';
      else if (toccaAMe()) {
        const a = aChePunto(l.tiri);
        t += ' · tocca a te · frame ' + a.frame + ', tiro ' + a.tiro;
      } else if (l?.tocca) t += ' · tocca a ' + nome(l.tocca);
    }
    if (info.textContent !== t) info.textContent = t;
  }
  function scriviTutto() {
    scriviInfo();
    scriviTasti();
    scriviTabellone();
    scriviSchermi();
  }

  // ---------- scelte del menu ----------
  function scegli(cosa) {
    if (cosa === 'solo') {
      modo = 'solo';
      soloTiri = [];
      send({ type: 'bowling', action: 'allena', pista: pistaScelta });
      const P = piste[pistaScelta];
      P.inPiedi = 1023;
      P.attivo = 1;
      giocatore(myId(), P);
      notice('Allenamento: gratis. «Vai» e poi tocca la pista dove vuoi mandare la palla', 'info');
    } else {
      modo = 'sala';
      const s = srv?.sala;
      send({ type: 'bowling', action: s ? 'entra' : 'crea', squadre: 0 });
    }
    scriviTutto();
  }
  function esciDallaSala() {
    send({ type: 'bowling', action: 'esci' });
    modo = 'menu';
    scriviTutto();
  }

  // ---------- dal server ----------
  function state(msg) {
    if (msg.no) {
      if (msg.no === 'occupata') notice('Questa pista è occupata', 'info');
      if (msg.no === 'piena') notice('La sala è piena (8 giocatori)', 'info');
      if (modo === 'solo') modo = 'menu';
      scriviTutto();
      return;
    }
    const prima = srv;
    srv = msg;
    for (const e of msg.ev || []) {
      if (e.e === 'tiro') tiroDiUnAltro(e);
      if (e.e === 'salto' && e.id === myId()) notice('Un minuto senza tirare: il tiro vale zero', 'info');
      if (e.e === 'fine' && mioLato()) {
        const vinto = e.vincitori.some(k => msg.partita?.lati[k]?.membri.includes(myId()));
        mostra(
          vinto ? 'HAI VINTO!' : 'Partita finita',
          vinto ? '+5 gettoni nel vassoio del cambio' : '',
          4000
        );
      }
    }
    // la partita: chi gioca ci entra, gli altri vedono le piste
    const p = msg.partita;
    if (seduto && p?.fase === 'gioco' && mioLato() && modo !== 'partita') {
      modo = 'partita';
      if (prima?.partita?.n !== p.n) mostra('Si gioca!', 'pista ' + (mioLato().pista + 1));
    }
    if (
      seduto &&
      modo === 'sala' &&
      !msg.sala?.giocatori.some(g => g.id === myId()) &&
      !(p?.fase === 'gioco' && mioLato())
    )
      modo = 'menu';
    // il server mi ha tolto dalla partita (telefono fermo per più di 20 secondi)
    if (seduto && modo === 'partita' && p?.fase === 'gioco' && !mioLato()) {
      modo = 'menu';
      notice('Sei uscito dalla partita di bowling (telefono fermo troppo a lungo)', 'info');
    }
    if (seduto && modo === 'partita' && !p) modo = 'menu';
    // i personaggi della partita al loro posto; quelli che non ci sono più via
    const voglio = new Map();
    if (p?.fase === 'gioco' || p?.fase === 'fine')
      for (const l of p.lati)
        l.membri.forEach((id, j) => !l.usciti.includes(id) && voglio.set(id, { P: piste[l.pista], j }));
    msg.piste?.forEach((id, i) => id && !voglio.has(id) && voglio.set(id, { P: piste[i], j: 0 }));
    if (seduto && modo === 'solo') voglio.set(myId(), { P: piste[pistaScelta], j: 0 });
    if (!seduto) voglio.delete(myId()); // lontano dal tablet mi disegna la Lobby
    for (const id of [...giocatori.keys()]) if (!voglio.has(id)) togli(id);
    for (const [id, { P, j }] of voglio) giocatore(id, P, j);
    // i birilli delle piste della partita, quando lì non rotola niente
    if (p) for (const l of p.lati) if (!piste[l.pista].tiro) piste[l.pista].inPiedi = l.birilli;
    scriviTutto();
  }

  // ---------- telecamera ----------
  const occhio = new THREE.Vector3(),
    guarda = new THREE.Vector3(),
    versoOcchio = new THREE.Vector3(),
    versoGuarda = new THREE.Vector3();
  let finoA = 0,
    seguiva = null,
    pzVista = 0,
    primaVolta = true;
  // la pista che guardo: la mia nella partita, se no quella del tablet
  const pistaVista = () => (modo === 'partita' && mioLato() ? mioLato().pista : pistaScelta);
  function telecamera(dt) {
    const P = piste[pistaVista()];
    const G = P.chi || (P.inMano && P.inMano.G) || io() || [...giocatori.values()].find(g => g.P === P);
    const T = G?.T,
      p = P.tiro?.palla;
    if (P.tiro) finoA = adesso + 1.6;
    const segue = !!(p && p.px > 2.6) || (adesso < finoA && !P.tiro);
    if (p && p.px > 2.6) {
      // dietro la palla, vicina e bassa; si ferma a 3,2 m dai birilli
      const px = Math.min(p.via ? 99 : p.px, F.PISTA.lunga - 0.6);
      if (!p.via) pzVista = p.pz;
      const su = 0.85 + 0.35 * stringi((px - 11) / 5, 0, 1);
      versoOcchio.set(XF + Math.max(0.5, Math.min(px - 2.3, F.PISTA.lunga - 3.2)), su, P.ZP + pzVista * 0.6);
      versoGuarda.set(XF + Math.max(px + 2.5, F.PISTA.lunga + 0.3), 0.12, P.ZP + pzVista * 0.7);
    } else if (adesso < finoA && !P.tiro) {
      versoOcchio.set(XF + F.PISTA.lunga - 3.2, 1.2, P.ZP + pzVista * 0.6);
      versoGuarda.set(XF + F.PISTA.lunga + 0.3, 0.12, P.ZP + pzVista * 0.7);
    } else if (T && (modo === 'solo' || modo === 'partita')) {
      // sopra la spalla destra di chi tira (o di chi aspetta)
      const stretto = camera.aspect < 1;
      versoOcchio.set(T.x - (stretto ? 4.4 : 3.2), stretto ? 2.35 : 1.9, T.z + (stretto ? 0.8 : 0.7));
      versoGuarda.set(T.x + 8, 0.3, P.ZP + 0.1 + (T.z - P.ZP) * 0.3);
    } else {
      // davanti al tablet: la pista dall'alto, dietro la rincorsa
      versoOcchio.set(BOWL.xa - 1.4, 2.4, P.ZP);
      versoGuarda.set(BOWL.xh, 0.4, P.ZP);
    }
    const k = primaVolta || segue !== seguiva ? 1 : Math.min(1, dt * 4.5);
    primaVolta = false;
    seguiva = segue;
    occhio.lerp(versoOcchio, k);
    guarda.lerp(versoGuarda, k);
  }
  const view = () => (seduto ? { eye: occhio, look: guarda } : null);

  // ---------- suoni piccoli: rotolare, birilli, canalina (come la pagina di prova) ----------
  let rombo = null,
    acRombo = null;
  function suona(cosa, forza) {
    const ac = audio();
    if (!ac) return;
    const t = ac.currentTime,
      g = ac.createGain(),
      o = ac.createOscillator();
    const [tono, lungo, vol] =
      cosa === 'birillo'
        ? [650 + Math.random() * 500, 0.09, 0.22]
        : cosa === 'lancio'
          ? [90, 0.18, 0.5]
          : [120, 0.3, 0.4];
    o.type = cosa === 'birillo' ? 'triangle' : 'sine';
    o.frequency.setValueAtTime(tono, t);
    o.frequency.exponentialRampToValueAtTime(tono * 0.6, t + lungo);
    g.gain.setValueAtTime(vol * stringi(forza, 0.15, 1), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + lungo);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + lungo);
  }
  function rotola(v) {
    const ac = audio();
    if (!ac) return rombo && (rombo.gain.value = 0);
    if (acRombo !== ac) {
      acRombo = ac;
      const n = ac.sampleRate * 2,
        buf = ac.createBuffer(1, n, ac.sampleRate),
        d = buf.getChannelData(0);
      let b = 0;
      for (let i = 0; i < n; i++) d[i] = b = (b + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      const src = ac.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const f = ac.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 260;
      rombo = ac.createGain();
      rombo.gain.value = 0;
      src.connect(f).connect(rombo).connect(ac.destination);
      src.start();
    }
    rombo.gain.value = v;
  }

  // ---------- il ciclo (da macchinette.js, ogni fotogramma) ----------
  let watching = false,
    watchT = 0;
  const vicino = pos => pos && pos.x > BOWL.x0 - 0.5 && Math.abs(pos.z) < BOWL.lato + 0.5;
  function update(dt, pos) {
    dt = Math.min(0.05, dt);
    adesso += dt;
    // chi è in sala riceve la sala dal server ogni 3 secondi; chi va via smette
    const dentro = seduto || vicino(pos);
    watchT -= dt;
    if (dentro && watchT <= 0) {
      watchT = 3;
      watching = true;
      // da soli si ripete la pista: se il telefono è rimasto fermo (app in sottofondo) il server l'aveva liberata
      send(
        seduto && modo === 'solo'
          ? { type: 'bowling', action: 'allena', pista: pistaScelta }
          : { type: 'bowling', action: 'watch' }
      );
    } else if (!dentro && watching) {
      watching = false;
      send({ type: 'bowling', action: 'unwatch' });
      srv = null;
      for (const id of [...giocatori.keys()]) togli(id);
      scriviSchermi();
    }
    if (!pronta() || (!dentro && !giocatori.size)) return;
    // il mio tiro: prende la palla da solo quando tocca a me e la pista è libera
    const G = io();
    if (G?.T && seduto) {
      const T = G.T,
        P = G.P;
      if (toccaAMe() && T.fase === 'libero' && !T.conPalla && !P.tiro && !P.inMano && P.fila.length) {
        P.inPiedi = modo === 'partita' ? (latoDi(P)?.birilli ?? P.inPiedi) : P.inPiedi;
        T.prendi();
      }
      if (T.fase === 'rincorsa') scelta.forza = stringi(T.avanti(), 0, 1);
      const lato = (tenuti.has('ArrowRight') ? 1 : 0) - (tenuti.has('ArrowLeft') ? 1 : 0);
      if (lato && toccaAMe() && (T.fase === 'pronto' || T.fase === 'rincorsa'))
        scelta.effetto = stringi(scelta.effetto + lato * 1.4 * dt, -1, 1);
    }
    if (invio && adesso >= invio.quando) {
      manda(invio);
      invio = null;
    }
    // gli altri: il loro tiro in coda
    for (const g of giocatori.values()) {
      if (g.mio) continue;
      rifai(g);
      if (g.replay && g.T?.fase === 'rincorsa' && g.T.avanti() >= g.replay.forza)
        g.T.lascia({ mira: 0, forza: g.replay.forza, effetto: 0 });
    }
    for (const g of giocatori.values()) g.T?.aggiorna(dt);
    // le piste: fisica, palla in mano, ritorno delle palle
    const s = sala();
    let rombe = 0,
      mosso = false; // una pista è cambiata in questo giro
    const vista = pistaVista();
    for (const P of piste) {
      if (P.tiro) {
        F.avanza(P.tiro, dt);
        const vista2 = P.i === vista && (seduto || vicino(pos));
        for (const e of P.tiro.eventi.splice(0)) if (vista2) suona(e.e, e.forza / 6);
        const p = P.tiro.palla;
        if (P.inPista) {
          P.inPista.via = p.via;
          P.inPista.p.set(XF + p.px, p.py, P.ZP + p.pz);
          P.inPista.q.set(p.qx, p.qy, p.qz, p.qw);
        }
        if (vista2 && !p.via && p.py <= F.PALLA.r + 0.01) rombe = Math.min(0.5, Math.hypot(p.vx, p.vz) / 14);
        if (P.tiro.fase === 'fine') fineTiro(P);
        P.attivo = 0.5;
      }
      if (P.ritorno && adesso >= P.ritorno.quando) {
        const b = P.ritorno.palla;
        P.ritorno = null;
        if (b) {
          b.via = false;
          b.p.copy(P.POSTI[4]).add(V.set(0.75, 0.05, 0));
          P.fila.push(b);
        }
        P.attivo = 1;
      }
      if (P.inMano) {
        const c = P.inMano.G.c;
        if (c?.mano) {
          c.mano.getWorldPosition(V);
          P.inMano.da = Math.max(0, P.inMano.da - dt);
          P.inMano.palla.p.lerp(V, P.inMano.da > 0 ? Math.min(1, dt / P.inMano.da) : 1);
        }
        P.attivo = 0.5;
      }
      if (P.attivo > 0) {
        P.attivo -= dt;
        disegnaPista(P, dt);
        mosso = true;
      }
    }
    if (mosso) {
      s.palle.instanceMatrix.needsUpdate = true;
      for (const m of s.birilli) m.instanceMatrix.needsUpdate = true;
      // le 40 palle sono un pezzo solo: three lo disegna solo se la sfera che le contiene è in vista, e quella sfera
      // va rifatta quando una palla rotola lontano dal caricatore (se no vicino ai birilli la palla spariva)
      s.palle.computeBoundingSphere();
    }
    rotola(rombe);
    rigaMira();
    if (seduto) telecamera(dt);
    if (esitoT > 0 && (esitoT -= dt) <= 0) esito.hidden = true;
    // in piedi non c'è niente da scrivere (alzandosi un'ultima volta, per nascondere tutto)
    if (seduto || scritto) {
      scriviInfo();
      scriviTasti();
    }
    scritto = seduto;
  }
  let scritto = true;

  // ---------- i posti (per macchinette.js): uno al tablet di ogni pista ----------
  const spots = piste.map(P => ({
    x: BOWL.xa + 0.45,
    z: P.ZP,
    hx: 0.35,
    hz: 0.45,
    pad: 0.5,
    label: 'Gioca a bowling · pista ' + (P.i + 1),
    where: 'Sala bowling',
    vend: true,
    machine: 'bowling-' + P.i,
    act: () => {}
  }));
  const posto = i => ({
    root: scene,
    bowling: true,
    seat: i,
    enter() {
      seduto = true;
      pistaScelta = i;
      primaVolta = true;
      // se sono già in una partita (o nella sala) ci torno, se no il menu
      modo =
        srv?.partita?.fase === 'gioco' && mioLato()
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
  });
  const posti = piste.map(P => posto(P.i));
  // per le pagine di prova (anteprima/_prova-bowling-lobby.html): il gioco senza dita
  if (location.pathname.includes('/_prova-'))
    globalThis.bowlingProva = {
      piste,
      giocatori,
      scelta,
      io,
      premi,
      tap,
      stato: () => ({ modo, seduto, pistaScelta, soloTiri, srv })
    };
  function leave() {
    if (!seduto) return;
    if (modo === 'solo') send({ type: 'bowling', action: 'libera' });
    if (modo === 'sala') send({ type: 'bowling', action: 'esci' });
    // andando via dal tablet a partita in corso si esce dalla partita (la squadra continua coi compagni)
    if (modo === 'partita' && srv?.partita?.fase === 'gioco' && mioLato() && !finita(mioLato().tiri)) {
      send({ type: 'bowling', action: 'lascia' });
      notice('Sei uscito dalla partita di bowling', 'info');
    }
    seduto = false;
    togli(myId());
    modo = null;
    invio = null;
    linea.visible = freccia.visible = false;
    tab.hidden = info.hidden = esito.hidden = true;
    scriviTutto();
  }
  return {
    spots,
    seat: i => posti[i] || posti[0],
    update,
    view,
    tap,
    state,
    leave,
    // la persona la disegna il bowling (partita o allenamento): la sua figura della Lobby non si vede
    copre: id => giocatori.has(String(id)) && String(id) !== String(myId()),
    seduto: () => seduto
  };
}
