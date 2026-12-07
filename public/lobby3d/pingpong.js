// Ping pong della sala giochi (docs/ping-pong.md, «Si ricomincia: La fionda» e «In due»; pagina di prova
// anteprima/_prova-fionda.html). Tavolo e racchetta da models/pingpong.glb (blender/pingpong.blend), mosse fatte in
// Blender (models/pingpong-mosse.json, pingpong-mosse.js), tiro calcolato e volo semplice in pingpong-tiro.js.
// Due racchette sul tavolo, una per metà: chi si mette a una testa prende la sua. Da soli si gioca contro il computer,
// tutto nel telefono, e la partita non vale; quando un altro prende l'altra racchetta parte la partita vera, a 7, con
// chi vince che prende 5 gettoni (server/club/pingpong-hub.js). Chi è vicino al tavolo vede la partita in due.
// Il mio personaggio resta fermo e la pallina gli arriva di dritto, dove la racchetta della mossa la incontra; un clic
// (o un tocco) sul punto del tavolo dove mandarla quando il cerchio che si stringe tocca la pallina. All'inizio una
// prova guidata di tre palline (solo contro il computer).
// Tutto il gioco sta nel gruppo «campo», girato di mezzo giro per chi sta all'altra testa: lì dentro io sono sempre
// dalla parte x + («io») e l'altro dalla parte x - («bot»). Per chi guarda «io» è il posto 0 e «bot» il posto 1.
// createPingPong(gltf, deps) → { root, seat(i), update(dt, pos), view(), tap(x, y, rect), state(msg), leave(), copre() }
import * as THREE from 'three';
import { makeCharacter, setLook } from '../personaggio/personaggio.js?v=215aa887e0';
import { readLook } from '../appearance.js?v=784dba932c';
import * as FIS from '../pingpong-fisica.js?v=d697962d72';
import { creaMosse } from './pingpong-mosse.js?v=0be11573df';
import {
  TAVOLO,
  F,
  nuova,
  tiro,
  avanza,
  alPiano,
  tiroAPortata,
  tiroInDue,
  specchio
} from './pingpong-tiro.js?v=5270b951ac';

const { L2, W2, H } = TAVOLO;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const liscia = x => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const GIOCO = {
  punti: 7, // partita a 7 (scelta del proprietario)
  prima: 0.2, // si può cliccare fino a 0,2 s prima (il colpo aspetta la pallina) …
  dopo: 0.08, // … e fino a 0,08 s dopo; più presto o più tardi la racchetta va a vuoto
  cerchio: 0.7, // il cerchio comincia a stringersi 0,7 s prima
  sbaglio: 0.1, // il computer manda fuori una pallina ogni 10
  XBOT: -L2 - 0.2, // il piano dove colpisce il computer
  corsa: 3.2, // quanto corre il computer verso la pallina (m/s)
  vicino: 9 // chi è a meno di 9 m dal tavolo vede la partita in due
};
const YB_IO = Math.PI / 2,
  YB_BOT = -Math.PI / 2;
const PRESA = 0.22; // dal polso al centro della paletta (la mano tiene il fondo del manico)
const LOOK_BOT = { shirt: '#1e40af', shorts: '#111827', accent: '#f59e0b' };
const PERCHE = {
  fuori: () => 'fuori',
  'rimbalzo nella sua metà': mio => (mio ? 'rimbalzo nella sua metà' : 'rimbalzo nella tua metà'),
  presto: mio => (mio ? 'troppo presto' : 'sei stato troppo presto'),
  tardi: mio => (mio ? 'troppo tardi' : 'sei stato troppo tardi'),
  'non presa': mio => (mio ? "non l'ha presa" : "non l'hai presa"),
  battuta: () => 'battuta non colpita'
};

export function createPingPong(
  gltf,
  {
    notice = () => {},
    audio = () => null,
    el,
    dock,
    touch,
    camera,
    host,
    send = () => {},
    lookOf = () => null,
    nameOf = () => '',
    exit = () => {}
  } = {}
) {
  const root = new THREE.Group();
  const tavolo = gltf.scene.getObjectByName('pingpong');
  tavolo.traverse(o => {
    if (o.isMesh) {
      o.receiveShadow = true;
      o.castShadow = /gambe|rete|reggirete/.test(o.name + (o.parent?.name || ''));
    }
  });
  root.add(tavolo);
  const modello = gltf.scene.getObjectByName('racchetta');
  const campo = new THREE.Group(); // il gioco, girato di mezzo giro per chi sta all'altra testa
  root.add(campo);
  let girato = false;
  const gira = p => (girato ? specchio(p) : [...p]); // dal campo al tavolo e ritorno

  // ---------- le due racchette posate sul tavolo, una per metà, col manico verso la sua testa ----------
  const sulTavolo = [0, 1].map(s => {
    const r = modello.clone();
    r.rotation.set(-Math.PI / 2, s ? -Math.PI / 2 : Math.PI / 2, 0, 'YXZ');
    r.position.set(s ? -0.85 : 0.85, 0, s ? 0.3 : -0.3);
    r.traverse(o => {
      if (o.isMesh) o.castShadow = true;
    });
    root.add(r);
    r.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(r);
    r.position.y = H + 0.001 - box.min.y;
    return r;
  });

  // ---------- quello che serve solo per giocare: si prepara la prima volta che ci si mette al tavolo ----------
  let G = null; // { MO, io, bot, CC, CCB, ZONA, palla, ombra, riga, cerchio, alone }
  let preparando = null;
  const PEZZI = {
    busto: c => c.torso,
    testa: c => c.head,
    braccio_L: c => c.arms[1],
    braccio_R: c => c.arms[0],
    avambraccio_L: c => c.elbows[1],
    avambraccio_R: c => c.elbows[0],
    polso_L: c => c.polso,
    coscia_L: c => c.legs[1],
    coscia_R: c => c.legs[0],
    stinco_L: c => c.knees[1],
    stinco_R: c => c.knees[0]
  };
  // il personaggio di Binottoland con la racchetta in mano: un polso sulla mano destra (braccio_L in Blender, arms[1]),
  // la racchetta 22 cm oltre, con la punta che continua l'avambraccio (come in Blender); braccia e testa seguono il busto
  async function personaggio(look) {
    const c = makeCharacter(look);
    for (let i = 0; i < 400 && !c.elbows[1].name; i++) await new Promise(ok => setTimeout(ok, 25));
    c.root.traverse(o => {
      if (o.isMesh) o.castShadow = true;
    });
    c.polso = new THREE.Group();
    c.polso.position.set(0, -0.31, 0);
    c.elbows[1].add(c.polso);
    const presa = new THREE.Group();
    presa.rotation.x = Math.PI;
    presa.position.set(0, -PRESA, 0);
    const r = modello.clone();
    r.position.set(0, 0, 0);
    r.rotation.set(0, 0, 0);
    r.traverse(o => {
      if (o.isMesh) o.castShadow = true;
    });
    presa.add(r);
    c.polso.add(presa);
    c.root.updateMatrixWorld(true);
    for (const o of [c.arms[0], c.arms[1], c.head]) c.torso.attach(o);
    campo.add(c.root);
    return c;
  }
  function prepara() {
    if (G) return Promise.resolve(G);
    if (preparando) return preparando;
    preparando = (async () => {
      const M = await (await fetch(new URL('models/pingpong-mosse.json', import.meta.url).href)).json();
      const MO = creaMosse(FIS, M);
      const cc0 = MO.contattoDi('dritto top', [0, 0, 0], YB_IO);
      const io = {
        c: await personaggio(readLook()),
        yb: YB_IO,
        base: [L2 - 0.1 - cc0[0], 0, 0],
        nome: 'dritto top'
      };
      const bot = {
        c: await personaggio(LOOK_BOT),
        yb: YB_BOT,
        base: [GIOCO.XBOT - 0.5, 0, 0],
        nome: 'dritto top'
      };
      // dove la mia racchetta del dritto incontra la pallina: la pallina del computer passa di lì (4-5 cm di margine)
      const CC = MO.contattoDi('dritto top', io.base, YB_IO);
      const ZONA = {
        X: CC[0],
        yMin: CC[1] - 0.04,
        yMax: CC[1] + 0.04,
        zMin: CC[2] - 0.05,
        zMax: CC[2] + 0.05
      };
      const palla = new THREE.Mesh(
        new THREE.SphereGeometry(F.R, 28, 18),
        new THREE.MeshStandardMaterial({ color: '#f4f4f0', roughness: 0.35, emissive: '#222' })
      );
      palla.castShadow = true;
      const ombra = new THREE.Mesh(
        new THREE.CircleGeometry(F.R * 1.1, 24),
        new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.45, depthWrite: false })
      );
      ombra.rotation.x = -Math.PI / 2;
      ombra.renderOrder = 2;
      const riga = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.011, 10, 6),
        new THREE.MeshBasicMaterial({ color: '#ffffff', depthTest: false, transparent: true, opacity: 0.95 }),
        36
      );
      riga.renderOrder = 3;
      riga.frustumCulled = false;
      const cerchio = new THREE.Mesh(
        new THREE.RingGeometry(0.06, 0.09, 40),
        new THREE.MeshBasicMaterial({ color: '#f08a1c', transparent: true, depthWrite: false })
      );
      cerchio.rotation.x = -Math.PI / 2;
      cerchio.renderOrder = 3;
      const alone = new THREE.Mesh(
        new THREE.RingGeometry(0.05, 0.062, 48),
        new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthTest: false })
      );
      alone.renderOrder = 4;
      for (const o of [palla, ombra, riga, cerchio, alone]) {
        o.visible = false;
        campo.add(o);
      }
      // in due l'altro sta fermo dall'altra parte, come me: la sua racchetta incontra la pallina nel punto girato
      G = { MO, io, bot, CC, CCB: specchio(CC), ZONA, palla, ombra, riga, cerchio, alone };
      mostraGiocatori(false);
      return G;
    })();
    return preparando;
  }
  function mostraGiocatori(si) {
    if (!G) return;
    G.io.c.root.visible = G.bot.c.root.visible = si;
    if (!si) for (const o of [G.palla, G.ombra, G.riga, G.cerchio, G.alone]) o.visible = false;
  }

  // ---------- scritte: punteggio e cosa fare (in alto), la prova guidata ----------
  const info = document.createElement('div');
  info.hidden = true;
  info.style.cssText = touch
    ? 'order:1;width:100%;text-align:center;color:#ffe9a8;font:600 14px system-ui,sans-serif;text-shadow:0 1px 3px #000'
    : 'position:absolute;bottom:calc(var(--ui-safe-bottom,0px) + 60px);left:50%;transform:translateX(-50%);color:#ffe9a8;font:600 15px system-ui,sans-serif;text-shadow:0 1px 3px #000;white-space:nowrap';
  const guidaBox = document.createElement('div');
  guidaBox.hidden = true;
  guidaBox.style.cssText =
    'position:absolute;left:12px;top:calc(var(--ui-safe-top,0px) + 64px);max-width:min(62%,420px);box-sizing:border-box;background:#000000b0;border:2px solid #f08a1c;border-radius:14px;padding:10px 14px;color:#fff;font:700 18px system-ui,sans-serif;line-height:1.3;pointer-events:none;z-index:4';
  const salta = document.createElement('button');
  salta.hidden = true;
  salta.textContent = 'Salta la prova';
  salta.style.cssText = touch
    ? 'order:2'
    : 'position:absolute;bottom:calc(var(--ui-safe-bottom,0px) + 96px);left:50%;transform:translateX(-50%)';
  salta.onclick = () => {
    guida.attiva = false;
    ricomincia();
  };
  (touch ? dock : el)?.append(info, salta);
  el?.append(guidaBox);
  // il punteggio sopra il tavolo, per chi guarda la partita in due
  const tabella = document.createElement('canvas');
  tabella.width = 512;
  tabella.height = 96;
  const tabellaTex = new THREE.CanvasTexture(tabella);
  tabellaTex.colorSpace = THREE.SRGBColorSpace;
  const cartello = new THREE.Sprite(new THREE.SpriteMaterial({ map: tabellaTex, depthWrite: false }));
  cartello.scale.set(1.6, 0.3, 1);
  cartello.position.set(0, 2.05, 0);
  cartello.visible = false;
  root.add(cartello);
  let cartelloScritto = '';
  function scriviCartello() {
    const t = nameOf(posti[0]) + '  ' + gara.io + ' · ' + gara.bot + '  ' + nameOf(posti[1]);
    if (t === cartelloScritto) return;
    cartelloScritto = t;
    const c = tabella.getContext('2d');
    c.clearRect(0, 0, 512, 96);
    c.fillStyle = '#05060acc';
    c.beginPath();
    c.roundRect(4, 8, 504, 80, 20);
    c.fill();
    c.fillStyle = '#ffe9a8';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    let px = 44;
    do c.font = 'bold ' + px + 'px system-ui, sans-serif';
    while (c.measureText(t).width > 480 && (px -= 2) > 16);
    c.fillText(t, 256, 50);
    tabellaTex.needsUpdate = true;
  }

  // ---------- la partita ----------
  let seduto = false;
  let modo = 'solo'; // 'solo' (contro il computer, non vale), 'due' (partita vera), 'guarda' (la partita degli altri)
  let mioPosto = -1;
  let posti = [null, null]; // chi ha le racchette (dal server)
  const guida = { attiva: true, buone: 0 };
  const gara = { io: 0, bot: 0, battente: 'bot' };
  let stato = 'attesa',
    b = null,
    orologio = 0,
    attesa = 1.5,
    tiratore = null,
    attesoLato = null,
    rimbalzato = false,
    mioColpo = null,
    suoColpo = null,
    suoPrevisto = null,
    messaggioT = 0,
    messaggioTesto = '';
  // in due e per chi guarda: chi deve colpire adesso, quando la pallina arriva alla sua racchetta, il suo colpo arrivato
  // dalla rete (che parte quando la pallina è lì), il mio colpo deciso al clic, se ho già detto che l'ho persa
  let atteso = null,
    previstoAtteso = null,
    inArrivo = null,
    fermoT = 0,
    mioTiro = null,
    persoDetto = false;
  const chiDi = s => (modo === 'due' ? (s === mioPosto ? 'io' : 'bot') : s === 0 ? 'io' : 'bot');
  const postoDi = chi => (modo === 'due' ? (chi === 'io' ? mioPosto : 1 - mioPosto) : chi === 'io' ? 0 : 1);
  const nomeDi = chi => nameOf(posti[postoDi(chi)]) || 'un amico';
  function messaggio(t, s = 1.8) {
    messaggioTesto = t;
    messaggioT = s;
    scrivi();
  }
  function scrivi() {
    info.hidden = !seduto;
    salta.hidden = !seduto || !guida.attiva;
    if (!seduto) return;
    const dito = touch ? 'Tocca' : 'Clicca';
    const cosa =
      stato === 'fine'
        ? dito + (modo === 'due' ? ' per la rivincita' : " per un'altra partita")
        : stato === 'attesa' && gara.battente === 'io' && !guida.attiva
          ? dito + ' per lanciare la pallina della battuta'
          : stato === 'attesa' && modo === 'due'
            ? 'Batte ' + nomeDi('bot')
            : 'Quando il cerchio tocca la pallina, ' + dito.toLowerCase() + ' dove vuoi mandarla';
    const punti =
      modo === 'due'
        ? 'Tu ' + gara.io + ' · ' + gara.bot + ' ' + nomeDi('bot')
        : guida.attiva
          ? 'Prova'
          : 'Allenamento · Tu ' + gara.io + ' · ' + gara.bot + ' Computer';
    const testo = punti + ' · ' + (messaggioT > 0 ? messaggioTesto : cosa);
    if (info.textContent !== testo) info.textContent = testo;
  }
  let guidaScritta = null;
  function scriviGuida() {
    let t = '';
    if (seduto && guida.attiva && modo === 'solo') {
      const manca = tocca() ? mioColpo.t - orologio : null;
      if (manca === null)
        t = stato === 'punto' ? '' : 'Prova ' + (guida.buone + 1) + ' di 3: arriva una pallina facile';
      else if (manca <= GIOCO.prima) t = 'ORA! ' + (touch ? 'Tocca' : 'Clicca') + ' dove vuoi mandarla';
      else if (manca < GIOCO.cerchio)
        t = 'Il cerchio si stringe… ' + (touch ? 'tocca' : 'clicca') + ' quando tocca la pallina';
      else
        t = 'La pallina arriva alla tua racchetta. Tu scegli dove mandarla: il cerchio arancione sul tavolo';
    }
    if (t !== guidaScritta) {
      guidaScritta = t;
      guidaBox.textContent = t;
      guidaBox.hidden = !t;
    }
  }
  function finePallinaGuida(buona, perche = '') {
    stato = 'punto';
    attesa = 1.6;
    mioColpo = suoColpo = suoPrevisto = null;
    if (buona) guida.buone++;
    if (guida.buone >= 3) {
      guida.attiva = false;
      gara.io = gara.bot = 0;
      gara.battente = 'io';
      messaggio('Bene! Ora la partita a 7 col computer', 3);
    } else
      messaggio(buona ? 'Bene! ' + guida.buone + ' su 3' : 'Riprova' + (perche ? ': ' + perche : ''), 1.6);
  }
  // pallina e colpi in sospeso via: si riparte dalla battuta
  function svuota() {
    stato = 'attesa';
    attesa = 1;
    b = null;
    mioColpo = suoColpo = suoPrevisto = null;
    tiratore = atteso = previstoAtteso = inArrivo = mioTiro = null;
    persoDetto = false;
    if (G) {
      G.io.mira = null;
      for (const P of [G.io, G.bot]) P.colpo = P.ritorno = P.scelto = null;
    }
  }
  function ricomincia() {
    svuota();
    gara.io = gara.bot = 0;
    gara.battente = 'io';
    messaggioT = 0;
    scrivi();
  }
  // il computer al posto dell'altro (da soli), o l'altro fermo dall'altra parte come me (in due e per chi guarda)
  function giocatori() {
    if (!G) return;
    const solo = modo === 'solo';
    G.bot.base = solo ? [GIOCO.XBOT - 0.5, 0, 0] : specchio(G.io.base);
    G.bot.nome = 'dritto top';
    setLook(G.io.c, modo === 'guarda' ? lookOf(posti[0]) || {} : readLook());
    setLook(G.bot.c, solo ? LOOK_BOT : lookOf(posti[modo === 'guarda' ? 1 : 1 - mioPosto]) || LOOK_BOT);
  }
  function punto(chi, perche) {
    if (stato !== 'volo') return;
    suono('punto');
    if (guida.attiva) return finePallinaGuida(false, perche);
    gara[chi]++;
    stato = 'punto';
    attesa = 1.4;
    mioColpo = suoColpo = suoPrevisto = null;
    messaggio((chi === 'io' ? 'Punto tuo: ' : 'Punto al computer: ') + perche);
    if (gara.io >= GIOCO.punti || gara.bot >= GIOCO.punti) {
      stato = 'fine';
      messaggio(
        gara.io > gara.bot
          ? 'Hai vinto ' + gara.io + ' a ' + gara.bot + '! (contro il computer non vale)'
          : 'Ha vinto il computer ' + gara.bot + ' a ' + gara.io,
        99
      );
    }
    gara.battente = Math.floor((gara.io + gara.bot) / 2) % 2 === 0 ? 'io' : 'bot'; // due battute a testa
  }
  const altro = c => (c === 'io' ? 'bot' : 'io');
  function parte(chi, v) {
    b.v = [...v];
    tiratore = chi;
    attesoLato = chi === 'io' ? 0 : 1;
    rimbalzato = false;
    suono('colpo');
  }

  // ---------- suoni fatti al volo: colpo di racchetta, rimbalzo sul tavolo ----------
  function suono(cosa) {
    const ctx = audio();
    if (!ctx) return;
    const t = ctx.currentTime;
    const [f, q, vol, dur] =
      cosa === 'colpo'
        ? [1800, 3, 0.5, 0.04]
        : cosa === 'tavolo'
          ? [1100, 4, 0.4, 0.035]
          : [500, 1.5, 0.2, 0.12];
    const n = Math.floor(ctx.sampleRate * dur),
      buf = ctx.createBuffer(1, n, ctx.sampleRate),
      d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    const src = ctx.createBufferSource(),
      bp = ctx.createBiquadFilter(),
      g = ctx.createGain();
    src.buffer = buf;
    bp.type = 'bandpass';
    bp.frequency.value = f;
    bp.Q.value = q;
    g.gain.value = vol;
    src.connect(bp).connect(g).connect(ctx.destination);
    src.start(t);
  }

  // ---------- le mosse sul personaggio ----------
  function mettiQuadro(P, fr) {
    const c = P.c;
    for (const [nome, ogg] of Object.entries(PEZZI)) {
      const q = fr.q[nome];
      ogg(c).quaternion.set(q[1], q[2], q[3], q[0]);
    }
    const off = G.MO.inMondo([fr.corpo[0], fr.corpo[1], 0], P.yb);
    c.root.position.set(P.base[0] + off[0], -fr.corpo[2], P.base[2] + off[2]);
    c.root.rotation.set(0, P.yb + (fr.corpo[3] * Math.PI) / 180, 0);
  }
  // il colpo: dalla carica al contatto in 0,12 s (meno se si clicca tardi), poi la mossa fino in fondo, poi pronto
  function avviaColpo(P, nome, tC) {
    const m = G.MO.mossa(nome);
    const tAv = clamp(tC - orologio, 0.04, G.MO.C.T_AVANTI);
    P.colpo = { nome, tC, tS: tC - tAv, scala: (m.contatto - m.carica) / G.MO.FPS / tAv };
  }
  function quadroGiocatore(P, previsto) {
    const MO = G.MO,
      S = P.colpo;
    if (S) {
      const m = MO.mossa(S.nome),
        ultimo = m.quadri.length - 1;
      const f =
        orologio < S.tS ? m.carica : Math.min(ultimo, m.carica + (orologio - S.tS) * MO.FPS * S.scala);
      const fr = MO.quadro(S.nome, f);
      if (f >= ultimo) {
        P.colpo = null;
        P.ritorno = { fr, t: orologio };
      }
      return fr;
    }
    let fr = MO.quadro('pronto', 0);
    if (previsto) {
      const k = liscia(1 - (previsto.tC - orologio - MO.C.T_AVANTI) / 0.5);
      fr = MO.quadro(P.nome, MO.mossa(P.nome).carica * k);
    }
    if (P.ritorno) {
      const k = (orologio - P.ritorno.t) / 0.3;
      if (k >= 1) P.ritorno = null;
      else fr = MO.mescola(P.ritorno.fr, fr, liscia(k));
    }
    return fr;
  }
  // il computer va da solo verso la pallina: dritto o rovescio, quello che gli fa fare meno strada
  function corriBot(dt, p) {
    const { bot, MO } = G;
    if (bot.colpo) return;
    let tx = GIOCO.XBOT - 0.5,
      tz = 0,
      v = 1.5;
    if (p) {
      if (!bot.scelto)
        bot.scelto = ['dritto top', 'rovescio top']
          .map(n => {
            const c = MO.contattoDi(n, [0, 0, 0], YB_BOT);
            return { n, x: p.x - c[0], z: p.z - c[2] };
          })
          .sort((a, c) => Math.abs(a.z - bot.base[2]) - Math.abs(c.z - bot.base[2]))[0];
      bot.nome = bot.scelto.n;
      tx = bot.scelto.x;
      tz = bot.scelto.z;
      v = GIOCO.corsa;
    } else bot.scelto = null;
    bot.base[0] += clamp(tx - bot.base[0], -v * dt, v * dt);
    bot.base[2] += clamp(tz - bot.base[2], -v * dt, v * dt);
  }

  // ---------- battute e tiri ----------
  // la pallina della battuta sale alta davanti alla racchetta (fino a 1,75 m) e ricade: il colpo quando passa dove la
  // racchetta del dritto la incontra. Restituisce quando e dove.
  function lancio(chi) {
    const cc = chi === 'io' ? G.CC : G.CCB;
    const da = [cc[0], H + 0.1, cc[2]];
    const vy = Math.sqrt(2 * F.G * (1.75 - da[1]));
    b = nuova(da, [0, vy, 0]);
    tiratore = null;
    rimbalzato = false;
    stato = 'volo';
    return { t: orologio + vy / F.G + Math.sqrt((2 * (1.75 - cc[1])) / F.G), p: [...cc] };
  }
  function miaBattuta() {
    mioColpo = { ...lancio('io'), battuta: true };
    persoDetto = false;
    if (modo === 'due') {
      atteso = 'io';
      send({ type: 'pingpong', action: 'lancio' });
    }
  }
  function suaBattuta() {
    G.bot.nome = 'dritto top';
    b = nuova(G.MO.contattoDi('dritto top', G.bot.base, YB_BOT), [0, 0, 0]);
    stato = 'volo';
    tiraBot(true);
  }
  // il computer: colpisce sul suo piano; sceglie un punto della mia metà (che passa dalla mia racchetta) e ogni tanto la
  // manda fuori
  function tiraBot(battuta = false) {
    const da = [...b.p];
    let v;
    if (!battuta && !guida.attiva && Math.random() < GIOCO.sbaglio) {
      const fuori =
        Math.random() < 0.5
          ? { x: L2 + 0.25, z: (Math.random() - 0.5) * 0.8 }
          : { x: 0.6 + Math.random() * 0.5, z: (Math.random() < 0.5 ? -1 : 1) * (W2 + 0.15) };
      v = tiro(da, fuori, 0.85).v;
      mioColpo = null;
    } else {
      const voluto = guida.attiva
        ? { x: 0.8, z: G.CC[2] }
        : { x: 0.5 + Math.random() * 0.7, z: -0.6 + Math.random() * 1.2 };
      const s = tiroAPortata(da, voluto, Math.random, G.ZONA) || {
        v: tiro(da, { x: 0.85, z: G.CC[2] }, 0.9).v,
        colpo: null
      };
      v = s.v;
      mioColpo = s.colpo ? { t: orologio + s.colpo.t, p: s.colpo.p } : null;
    }
    parte('bot', v);
    if (!G.bot.colpo) avviaColpo(G.bot, G.bot.nome, orologio + 0.04);
    suoColpo = suoPrevisto = null;
    G.bot.scelto = null;
  }
  // da dove parte il mio tiro: il punto del colpo (prima che la pallina ci arrivi) o la pallina adesso
  function origineTiro() {
    if (!b) return null;
    if (mioColpo && orologio < mioColpo.t) {
      if (mioColpo.p) return [...mioColpo.p];
      const c = alPiano(b, G.ZONA.X, 1);
      return c ? c.p : [...b.p];
    }
    return [...b.p];
  }
  const tempoDi = (o, mira) => Math.hypot(mira.x - o[0], mira.z - o[2]) / 4.2;
  const tocca = () => stato === 'volo' && mioColpo && !mioColpo.cliccato && tiratore !== 'io' && b;
  function spara(mira) {
    G.io.mira = null;
    if (mioTiro) {
      // in due: il colpo deciso al clic (e già mandato all'altro)
      b = nuova(mioTiro.p, mioTiro.v);
      parte('io', mioTiro.v);
      mioTiro = mioColpo = null;
      atteso = 'bot';
      previstoAtteso = previsto('bot');
      return;
    }
    const t = tiro(b.p, mira, tempoDi(b.p, mira));
    parte('io', t.v);
    mioColpo = null;
    const c = alPiano(b, GIOCO.XBOT, -1);
    suoPrevisto = c ? { tC: orologio + c.t, p: V(...c.p) } : null;
  }
  // quando la pallina arriva alla racchetta di «chi» (fermo al suo posto): { t, p }
  function previsto(chi) {
    const c = alPiano(b, chi === 'io' ? G.ZONA.X : -G.ZONA.X, chi === 'io' ? 1 : -1);
    return c ? { t: orologio + c.t, p: c.p } : null;
  }
  function regole(e) {
    if (stato !== 'volo') return;
    if (e.tipo === 'tavolo') suono('tavolo');
    if (e.tipo === 'rete') return messaggio('Rete!', 1);
    if (modo !== 'solo') return regoleInDue(e);
    if (!tiratore) {
      if (e.tipo === 'terra' || e.tipo === 'tavolo') punto('bot', 'battuta non colpita');
      return;
    }
    const ricevente = altro(tiratore);
    if (e.tipo === 'tavolo') {
      if (!rimbalzato) {
        if (e.lato !== attesoLato)
          return punto(ricevente, tiratore === 'io' ? 'rimbalzo nella tua metà' : 'rimbalzo nella sua metà');
        rimbalzato = true;
        if (guida.attiva && tiratore === 'io') return finePallinaGuida(true);
        if (ricevente === 'bot') {
          const c = alPiano(b, GIOCO.XBOT, -1);
          suoColpo = c ? { t: orologio + c.t, p: c.p } : null;
          suoPrevisto = suoColpo ? { tC: suoColpo.t, p: V(...suoColpo.p) } : null;
        }
        return;
      }
      return punto(tiratore, ricevente === 'io' ? "non l'hai presa" : "il computer non l'ha presa");
    }
    if (e.tipo === 'terra') {
      if (!rimbalzato) return punto(ricevente, 'fuori');
      return punto(tiratore, ricevente === 'io' ? "non l'hai presa" : "il computer non l'ha presa");
    }
  }
  // in due i punti li dà il server; qui solo: la pallina buona dell'altro che mi passa senza che la colpisca
  function regoleInDue(e) {
    if (e.tipo !== 'tavolo' && e.tipo !== 'terra') return;
    const buona = rimbalzato;
    if (tiratore && e.tipo === 'tavolo' && !rimbalzato) rimbalzato = e.lato === attesoLato ? 'buona' : 'no';
    if (modo === 'due' && atteso === 'io' && tiratore === 'bot' && buona === 'buona' && !G.io.mira)
      perso('non presa');
  }
  function perso(why) {
    if (modo !== 'due' || persoDetto) return;
    persoDetto = true;
    send({ type: 'pingpong', action: 'perso', why });
  }

  // ---------- in due: i messaggi del server ----------
  let avversario = '';
  function iniziaDue() {
    modo = seduto ? 'due' : 'guarda';
    guida.attiva = false;
    svuota();
    gara.io = gara.bot = 0;
    attesa = 1.4;
    giocatori();
    avversario = nomeDi('bot');
  }
  function evento(e) {
    if (e.e === 'via') {
      if (!seduto && modo !== 'guarda') entraGuarda();
      iniziaDue();
      gara.battente = chiDi(e.first);
      if (modo === 'due')
        messaggio('Partita vera contro ' + nomeDi('bot') + ': a 7, chi vince prende 5 gettoni', 4);
      return;
    }
    if (e.e === 'stop') return seduto ? tornaSolo(true) : esciGuarda();
    if (modo === 'solo' || !G) return;
    const chi = chiDi(e.s);
    if (e.e === 'lancio') {
      if (modo === 'due' && chi === 'io') return; // l'ho lanciata io
      previstoAtteso = lancio(chi);
      atteso = chi;
      inArrivo = null;
    } else if (e.e === 'colpo') {
      if (modo === 'due' && chi === 'io') return; // l'ho colpita io
      inArrivo = { chi, p: gira(e.p), v: gira(e.v), t: orologio + (e.dt || 0) };
      if (!G[chi].colpo) avviaColpo(G[chi], 'dritto top', inArrivo.t);
    } else if (e.e === 'punto') {
      const vince = chiDi(e.s);
      const [a, c] = e.score;
      gara.io = modo === 'due' ? (mioPosto === 0 ? a : c) : a;
      gara.bot = modo === 'due' ? (mioPosto === 0 ? c : a) : c;
      stato = e.fine ? 'fine' : 'punto';
      attesa = 1.4;
      mioColpo = mioTiro = null;
      atteso = previstoAtteso = inArrivo = null;
      if (G.io.mira) G.io.mira = null;
      suono('punto');
      const perche = (PERCHE[e.why] || PERCHE['non presa'])(vince === 'io');
      if (modo === 'guarda') messaggio('Punto a ' + nomeDi(vince) + ': ' + perche);
      else messaggio((vince === 'io' ? 'Punto tuo: ' : 'Punto a ' + nomeDi('bot') + ': ') + perche);
      if (e.fine && modo === 'due')
        messaggio(
          vince === 'io'
            ? 'Hai vinto ' + gara.io + ' a ' + gara.bot + '! +5 gettoni alla macchinetta del cambio'
            : 'Ha vinto ' + nomeDi('bot') + ' ' + gara.bot + ' a ' + gara.io,
          99
        );
    }
  }
  // l'altro è andato via (o non c'è più la partita): da soli contro il computer, partite che non valgono
  function tornaSolo(avvisa) {
    const chi = avversario || "L'altro";
    modo = 'solo';
    guida.attiva = false;
    giocatori();
    ricomincia();
    if (avvisa) messaggio(chi + ' è andato via: partita annullata. Ora col computer (non vale)', 4);
  }
  function entraGuarda() {
    modo = 'guarda';
    girato = false;
    campo.rotation.y = 0;
    svuota();
    prepara().then(() => {
      if (modo !== 'guarda') return;
      giocatori();
      mostraGiocatori(true);
    });
  }
  function esciGuarda() {
    modo = 'solo';
    svuota();
    mostraGiocatori(false);
    cartello.visible = false;
  }
  let srv = null;
  function state(msg) {
    // per le prove automatiche (un giocatore finto nella pagina): com'è la partita adesso, senza cambiare niente
    if (typeof msg.prova === 'function')
      return msg.prova({
        modo,
        stato,
        mioPosto,
        gara: { ...gara },
        manca: tocca() ? mioColpo.t - orologio : null,
        batto: stato === 'attesa' && gara.battente === 'io' && attesa <= 0,
        palla: b ? [...b.p] : null,
        vede: !!G && G.io.c.root.visible,
        scritta: info.textContent
      });
    if (msg.no === 'occupato') {
      notice('Racchetta già presa', 'info');
      exit();
      return;
    }
    posti = Array.isArray(msg.posti) ? msg.posti : [null, null];
    srv = msg.game || null;
    for (const e of msg.ev || []) evento(e);
    // chi arriva a partita iniziata, o un messaggio perso
    if (seduto && srv && modo === 'solo') {
      iniziaDue();
      gara.battente = chiDi(srv.serve);
    } else if (seduto && !srv && modo === 'due') tornaSolo(false);
    else if (!seduto && srv && modo !== 'guarda') entraGuarda();
    else if (!seduto && !srv && modo === 'guarda') esciGuarda();
    if (srv && modo !== 'solo' && stato !== 'volo' && stato !== 'punto') {
      const [a, c] = srv.score;
      gara.io = modo === 'due' && mioPosto === 1 ? c : a;
      gara.bot = modo === 'due' && mioPosto === 1 ? a : c;
      if (srv.phase === 'attesa') gara.battente = chiDi(srv.serve);
      if (srv.phase === 'fine' && stato !== 'fine') stato = 'fine';
    }
  }

  // ---------- il dito o il mouse: dove punta sul tavolo ----------
  const ray = new THREE.Raycaster(),
    ndc = new THREE.Vector2(),
    pianoTavolo = new THREE.Plane(),
    hitP = V();
  const dito = { x: 0, y: 0, rect: null, visto: false };
  // il mirino non esce dal tavolo dell'avversario (al massimo 15 cm oltre il bordo: il fuori resta possibile ma non
  // succede più per sbaglio, quando il mouse esce dal tavolo)
  const dentroTavolo = p => ({ x: clamp(p.x, -L2 - 0.15, -0.15), z: clamp(p.z, -W2 - 0.15, W2 + 0.15) });
  function puntoPuntato() {
    if (bloccato()) return { ...mirino };
    if (!dito.rect || !camera) return { x: -0.8, z: 0 };
    const r = dito.rect;
    ndc.set(((dito.x - r.left) / r.width) * 2 - 1, -((dito.y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    pianoTavolo.setFromNormalAndCoplanarPoint(V(0, 1, 0), root.localToWorld(V(0, H, 0)));
    if (!ray.ray.intersectPlane(pianoTavolo, hitP)) return dentroTavolo({ x: -2.5, z: 0 });
    return dentroTavolo(campo.worldToLocal(hitP.clone()));
  }
  // col mouse (sul computer) il mouse si blocca nella finestra, come nei giochi, e muove il mirino sul tavolo
  // dell'avversario: non esce mai e non si perde (il proprietario: «il mouse non si blocca, perde il riferimento e
  // sballa»). Esc lo libera (poi un clic sul tavolo lo riprende, un altro Esc esce dal tavolo, come al calcio balilla).
  // Se il blocco non si può, il mirino segue il puntatore ma resta sul tavolo.
  const mirino = { x: -0.9, z: 0 };
  const bloccato = () => !!host && document.pointerLockElement === host;
  let bloccoNo = false,
    entrataT = -1e9;
  function blocca() {
    if (touch || !host?.requestPointerLock || bloccato() || bloccoNo) return;
    try {
      host.requestPointerLock()?.catch?.(() => (bloccoNo = true));
    } catch {
      bloccoNo = true;
    }
  }
  document.addEventListener('pointerlockerror', () => {
    if (seduto) bloccoNo = true;
  });
  document.addEventListener('pointerlockchange', () => {
    if (seduto && !bloccato() && !touch && !bloccoNo && performance.now() - entrataT > 600)
      messaggio('Mouse libero: clicca sul tavolo per riprenderlo, Esc per alzarti', 3);
  });
  // a mouse bloccato i movimenti e i clic vanno solo al ping pong (la Lobby girerebbe la vista)
  host?.addEventListener(
    'pointermove',
    e => {
      if (!seduto || !bloccato()) return;
      e.stopImmediatePropagation();
      // a destra sullo schermo = -z (si guarda verso -x); in su = più lontano
      mirino.z -= e.movementX * 0.0035;
      mirino.x += e.movementY * 0.0035;
      Object.assign(mirino, dentroTavolo(mirino));
      dito.visto = true;
    },
    true
  );
  host?.addEventListener(
    'pointerdown',
    e => {
      if (!seduto || !bloccato()) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      if (e.button === 0) tap(0, 0, null);
    },
    true
  );
  addEventListener('pointermove', e => {
    if (!seduto || bloccato() || e.target?.tagName !== 'CANVAS') return;
    Object.assign(dito, { x: e.clientX, y: e.clientY, rect: e.target.getBoundingClientRect(), visto: true });
  });
  // dove sarà la pallina fra un po' (per il mio colpo in due, deciso al clic)
  function pallaA(t) {
    const c = nuova(b.p, b.v);
    avanza(c, Math.max(0, t - orologio));
    return c.p;
  }
  // un tocco (lo manda macchinette.js, o il clic a mouse bloccato): battuta, o il colpo quando il cerchio tocca la
  // pallina
  function tap(x, y, rect) {
    if (!seduto || !G) return;
    // col mouse libero il primo clic lo blocca di nuovo (quel clic non tira)
    if (!touch && !bloccato() && !bloccoNo && host?.requestPointerLock) return blocca();
    if (rect) Object.assign(dito, { x, y, rect, visto: true });
    if (stato === 'fine') return modo === 'due' ? send({ type: 'pingpong', action: 'again' }) : ricomincia();
    if (stato === 'attesa' && gara.battente === 'io' && !guida.attiva && (modo !== 'due' || attesa <= 0))
      return miaBattuta();
    if (!tocca()) return;
    const mira = puntoPuntato();
    const d = orologio - mioColpo.t;
    if (d < -GIOCO.prima || d > GIOCO.dopo) {
      // a vuoto: la mossa parte, la pallina passa (il punto lo danno le regole quando cade, in due il server)
      avviaColpo(G.io, 'dritto top', orologio + 0.08);
      perso(mioColpo.battuta ? 'battuta' : d < 0 ? 'presto' : 'tardi');
      mioColpo = null;
      return messaggio(d < 0 ? 'Troppo presto!' : 'Troppo tardi!', 1.2);
    }
    // la mossa del dritto arriva sulla pallina: al punto del colpo se ho cliccato prima, subito se dopo
    const tC = Math.max(mioColpo.t, orologio + 0.05);
    avviaColpo(G.io, 'dritto top', tC);
    G.io.mira = mira;
    G.io.tFuoco = tC;
    if (modo === 'due') {
      // il colpo si decide adesso e va subito all'altro, che lo vede partire quando la pallina è sulla mia racchetta
      const p = tC === mioColpo.t && mioColpo.p ? [...mioColpo.p] : pallaA(tC);
      const s = tiroInDue(p, mira, G.ZONA) || { v: tiro(p, { x: -0.85, z: -G.CC[2] }, 0.9).v };
      const r = a => a.map(n => Math.round(n * 1000) / 1000);
      send({ type: 'pingpong', action: 'colpo', p: r(gira(p)), v: r(gira(s.v)), dt: tC - orologio });
      mioTiro = { p: r(p), v: r(s.v) };
    }
    mioColpo.cliccato = true;
  }

  // ---------- riga, cerchio sul tavolo, cerchio che si stringe ----------
  const _m = new THREE.Matrix4(),
    _occhio = V();
  function disegna() {
    const { palla, ombra, riga, cerchio, alone } = G;
    palla.visible = !!b;
    if (b) {
      palla.position.set(...b.p);
      const sopra = Math.abs(b.p[0]) <= L2 && Math.abs(b.p[2]) <= W2 && b.p[1] >= H;
      ombra.position.set(b.p[0], sopra ? H + 0.003 : 0.003, b.p[2]);
      ombra.material.opacity = clamp(0.5 - (b.p[1] - (sopra ? H : 0)) * 0.4, 0.1, 0.5);
    }
    ombra.visible = !!b;
    riga.visible = cerchio.visible = alone.visible = false;
    if (!seduto) return;
    // il cerchio arancione: dove andrà la pallina (a mouse bloccato è il mirino, sempre visibile); la riga di puntini solo
    // quando la pallina arriva
    const arriva = G.io.mira || tocca();
    const mira = G.io.mira || ((arriva || bloccato()) && dito.visto ? puntoPuntato() : null);
    if (mira) {
      const dentro = mira.x < 0 && mira.x > -L2 && Math.abs(mira.z) < W2;
      cerchio.position.set(mira.x, dentro ? H + 0.004 : 0.004, mira.z);
      cerchio.material.color.set(dentro ? '#f08a1c' : '#ff3b3b');
      cerchio.visible = true;
      const o = arriva ? origineTiro() : null;
      const t = o && tiro(o, mira, tempoDi(o, mira));
      if (t) {
        const scorre = (performance.now() / 1000) % 1;
        for (let i = 0; i < 36; i++) {
          const s = (t.T * (i + scorre)) / 36;
          _m.makeTranslation(o[0] + t.v[0] * s, o[1] + t.v[1] * s - 0.5 * F.G * s * s, o[2] + t.v[2] * s);
          riga.setMatrixAt(i, _m);
        }
        riga.instanceMatrix.needsUpdate = true;
        riga.visible = true;
      }
    }
    const manca = tocca() ? mioColpo.t - orologio : 99;
    alone.visible = !!(b && manca < GIOCO.cerchio && manca > -GIOCO.dopo);
    if (alone.visible) {
      alone.position.set(...b.p);
      alone.lookAt(camera.getWorldPosition(_occhio));
      alone.scale.setScalar(1 + 5 * clamp(manca / GIOCO.cerchio, 0, 1));
      alone.material.color.set(manca <= GIOCO.prima ? '#3ee06a' : '#ffffff');
    }
  }

  // ---------- il ciclo (da macchinette.js, ogni fotogramma) ----------
  let watching = false,
    watchT = 0;
  function guarda(dt, pos) {
    // chi è vicino al tavolo (o ci gioca) riceve il tavolo dal server: ogni 3 secondi; chi va via smette
    const vicino =
      seduto || (pos && Math.hypot(pos.x - root.position.x, pos.z - root.position.z) < GIOCO.vicino);
    watchT -= dt;
    if (vicino && watchT <= 0) {
      watchT = 3;
      watching = true;
      send(
        seduto ? { type: 'pingpong', action: 'join', slot: mioPosto } : { type: 'pingpong', action: 'watch' }
      );
    } else if (!vicino && watching) {
      watching = false;
      send({ type: 'pingpong', action: 'unwatch' });
      posti = [null, null];
      srv = null;
      if (modo === 'guarda') esciGuarda();
    }
    // le racchette sul tavolo: quella di chi gioca è in mano sua (da soli anche quella del computer)
    for (const s of [0, 1])
      sulTavolo[s].visible = !(posti[s] != null || (seduto && (s === mioPosto || modo === 'solo')));
  }
  function update(dt, pos) {
    guarda(dt, pos);
    if ((!seduto && modo !== 'guarda') || !G) return;
    dt = Math.min(0.05, dt);
    const solo = modo === 'solo';
    if (solo && stato === 'attesa' && gara.battente === 'bot' && (attesa -= dt) <= 0) suaBattuta();
    if (!solo && stato === 'attesa') attesa -= dt;
    if (stato === 'punto' && (attesa -= dt) <= 0) {
      stato = 'attesa';
      attesa = solo ? 1 : 0;
      b = null;
      tiratore = null;
      if (!solo && srv?.phase === 'attesa') gara.battente = chiDi(srv.serve);
    }
    if (G.io.mira && b && stato === 'volo' && orologio >= G.io.tFuoco) spara(G.io.mira);
    if (G.io.mira && stato !== 'volo') G.io.mira = null;
    if (tocca() && orologio > mioColpo.t + GIOCO.dopo) {
      perso(mioColpo.battuta ? 'battuta' : 'non presa');
      mioColpo = null;
    }
    // in due: il colpo dell'altro parte quando la pallina è sulla sua racchetta; se il suo messaggio è in ritardo la
    // pallina aspetta lì (al massimo 3 secondi)
    const lì = previstoAtteso && orologio >= previstoAtteso.t;
    if (inArrivo && orologio >= inArrivo.t && (lì || !previstoAtteso)) {
      const { chi, p, v } = inArrivo;
      inArrivo = null;
      b = nuova(p, v);
      parte(chi, v);
      atteso = altro(chi);
      persoDetto = false;
      fermoT = 0;
      if (modo === 'due' && atteso === 'io') {
        previstoAtteso = null;
        mioColpo = previsto('io');
      } else previstoAtteso = previsto(atteso);
    }
    const aspetta = !solo && stato === 'volo' && lì && atteso && !(modo === 'due' && atteso === 'io');
    if (!aspetta) fermoT = 0;
    const fermo = aspetta && (fermoT += dt) < 3;
    if (b && !fermo && (stato === 'volo' || stato === 'punto' || stato === 'fine'))
      for (const e of avanza(b, dt)) regole(e);
    orologio += dt;
    if (solo) {
      if (stato === 'volo' && suoColpo && !G.bot.colpo && orologio >= suoColpo.t - G.MO.C.T_AVANTI)
        avviaColpo(G.bot, G.bot.nome, suoColpo.t);
      if (stato === 'volo' && suoColpo && orologio >= suoColpo.t) tiraBot();
      corriBot(dt, suoPrevisto ? suoPrevisto.p : null);
    }
    const prep = chi =>
      stato === 'volo' && atteso === chi && previstoAtteso && !inArrivo ? { tC: previstoAtteso.t } : null;
    mettiQuadro(
      G.io,
      quadroGiocatore(
        G.io,
        modo === 'guarda' ? prep('io') : mioColpo && !mioColpo.cliccato ? { tC: mioColpo.t } : null
      )
    );
    mettiQuadro(G.bot, quadroGiocatore(G.bot, solo ? suoPrevisto : prep('bot')));
    disegna();
    if (messaggioT > 0 && (messaggioT -= dt) <= 0) messaggioT = 0;
    cartello.visible = modo === 'guarda';
    if (modo === 'guarda') scriviCartello();
    scrivi();
    scriviGuida();
  }

  // ---------- i posti (per macchinette.js) e la visuale ----------
  const posto = i => ({
    root,
    pingpong: true,
    seat: i,
    enter() {
      if (modo === 'guarda') esciGuarda();
      seduto = true;
      mioPosto = i;
      girato = i === 1;
      campo.rotation.y = girato ? Math.PI : 0;
      modo = 'solo';
      guida.attiva = guida.buone < 3;
      ricomincia();
      if (guida.attiva) gara.battente = 'bot';
      attesa = 1.5;
      prepara().then(() => {
        if (!seduto) return;
        giocatori();
        mostraGiocatori(true);
      });
      watchT = 0; // la racchetta al server subito: se dall'altra parte c'è qualcuno parte la partita vera
      // il mouse si blocca poco dopo (la Lobby lo ha appena liberato entrando al tavolo)
      entrataT = performance.now();
      Object.assign(mirino, { x: -0.9, z: 0 });
      setTimeout(() => seduto && blocca(), 150);
      notice(
        (touch
          ? 'Tocca il tavolo dove vuoi mandare la pallina'
          : 'Muovi il mouse: il cerchio arancione è dove manderai la pallina') +
          ". Col computer non vale: la partita vera quando un altro prende l'altra racchetta",
        'info'
      );
      scrivi();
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
  const posti2 = [posto(0), posto(1)];
  function leave() {
    if (seduto) send({ type: 'pingpong', action: 'leave' });
    seduto = false;
    mioPosto = -1;
    if (bloccato()) document.exitPointerLock?.();
    modo = 'solo';
    svuota();
    girato = false;
    campo.rotation.y = 0;
    mostraGiocatori(false);
    watchT = 0;
    scrivi();
    scriviGuida();
  }
  // telecamera ferma dietro di me, alta, come una partita in TV (scelta del proprietario): si vede tutto il tavolo e il
  // mio personaggio di spalle; sul telefono in verticale un po' più indietro
  const eye = V(),
    look = V();
  function view() {
    const stretto = camera && camera.aspect < 1;
    eye.copy(campo.localToWorld(V(L2 + (stretto ? 2.6 : 1.9), 3.15, 0)));
    look.copy(campo.localToWorld(V(-0.35, H, 0)));
    return { eye, look };
  }
  // la partita in due si vede coi personaggi del ping pong: le persone della Lobby ai due posti non si disegnano
  const copre = () => (modo === 'due' || modo === 'guarda') && !!G && G.io.c.root.visible;
  return {
    root,
    seat: i => posti2[i === 1 ? 1 : 0],
    update,
    view,
    tap,
    state,
    leave,
    copre,
    seduto: () => seduto
  };
}
