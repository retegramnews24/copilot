// Ping pong della sala giochi (docs/ping-pong.md, «Si ricomincia: La fionda»; pagina di prova anteprima/_prova-fionda.html).
// Tavolo e racchetta da models/pingpong.glb (blender/pingpong.blend), mosse fatte in Blender (models/pingpong-mosse.json,
// pingpong-mosse.js), tiro calcolato e volo semplice in pingpong-tiro.js. Da soli contro il computer, tutto nel telefono
// (niente server). Il mio personaggio resta fermo e la pallina gli arriva di dritto, dove la racchetta della mossa la
// incontra; un clic (o un tocco) sul punto del tavolo dove mandarla quando il cerchio che si stringe tocca la pallina.
// All'inizio una prova guidata di tre palline. Partita a 7.
// createPingPong(gltf, deps) → { root, seat(), update(dt), view(), tap(x, y, rect), leave() }
import * as THREE from 'three';
import { makeCharacter } from '../personaggio/personaggio.js?v=215aa887e0';
import { readLook } from '../appearance.js?v=784dba932c';
import * as FIS from '../pingpong-fisica.js?v=d697962d72';
import { creaMosse } from './pingpong-mosse.js?v=0be11573df';
import { TAVOLO, F, nuova, tiro, avanza, alPiano, tiroAPortata } from './pingpong-tiro.js?v=d4d4523f15';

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
  corsa: 3.2 // quanto corre il computer verso la pallina (m/s)
};
const YB_IO = Math.PI / 2,
  YB_BOT = -Math.PI / 2;
const PRESA = 0.22; // dal polso al centro della paletta (la mano tiene il fondo del manico)

export function createPingPong(
  gltf,
  { notice = () => {}, audio = () => null, el, dock, touch, camera, host } = {}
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

  // ---------- quello che serve solo per giocare: si prepara la prima volta che ci si mette al tavolo ----------
  let G = null; // { MO, io, bot, CC, ZONA, palla, ombra, riga, cerchio, alone }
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
    root.add(c.root);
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
        c: await personaggio({ shirt: '#1e40af', shorts: '#111827', accent: '#f59e0b' }),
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
        root.add(o);
      }
      G = { MO, io, bot, CC, ZONA, palla, ombra, riga, cerchio, alone };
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

  // ---------- la partita ----------
  let seduto = false;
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
  function messaggio(t, s = 1.8) {
    messaggioTesto = t;
    messaggioT = s;
    scrivi();
  }
  function scrivi() {
    info.hidden = !seduto;
    salta.hidden = !seduto || !guida.attiva;
    if (!seduto) return;
    const cosa =
      stato === 'fine'
        ? (touch ? 'Tocca' : 'Clicca') + " per un'altra partita"
        : stato === 'attesa' && gara.battente === 'io' && !guida.attiva
          ? (touch ? 'Tocca' : 'Clicca') + ' per lanciare la pallina della battuta'
          : 'Quando il cerchio tocca la pallina, ' + (touch ? 'tocca' : 'clicca') + ' dove vuoi mandarla';
    const testo =
      (guida.attiva ? 'Prova' : 'Tu ' + gara.io + ' · ' + gara.bot + ' Computer') +
      ' · ' +
      (messaggioT > 0 ? messaggioTesto : cosa);
    if (info.textContent !== testo) info.textContent = testo;
  }
  let guidaScritta = null;
  function scriviGuida() {
    let t = '';
    if (seduto && guida.attiva) {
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
      messaggio('Bene! Ora la partita a 7', 3);
    } else
      messaggio(buona ? 'Bene! ' + guida.buone + ' su 3' : 'Riprova' + (perche ? ': ' + perche : ''), 1.6);
  }
  function ricomincia() {
    gara.io = gara.bot = 0;
    gara.battente = 'io';
    stato = 'attesa';
    attesa = 1;
    b = null;
    mioColpo = suoColpo = suoPrevisto = null;
    tiratore = null;
    if (G) G.io.mira = null;
    messaggioT = 0;
    scrivi();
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
          ? 'Hai vinto ' + gara.io + ' a ' + gara.bot + '!'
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
  function miaBattuta() {
    // la pallina sale alta davanti alla racchetta (fino a 1,75 m) e ricade: il colpo quando passa dove la racchetta del
    // dritto la incontra
    const CC = G.CC;
    const da = [CC[0], H + 0.1, CC[2]];
    const vy = Math.sqrt(2 * F.G * (1.75 - da[1]));
    b = nuova(da, [0, vy, 0]);
    tiratore = null;
    rimbalzato = false;
    stato = 'volo';
    mioColpo = { t: orologio + vy / F.G + Math.sqrt((2 * (1.75 - CC[1])) / F.G), battuta: true, p: [...CC] };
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
    const t = tiro(b.p, mira, tempoDi(b.p, mira));
    G.io.mira = null;
    parte('io', t.v);
    mioColpo = null;
    const c = alPiano(b, GIOCO.XBOT, -1);
    suoPrevisto = c ? { tC: orologio + c.t, p: V(...c.p) } : null;
  }
  function regole(e) {
    if (stato !== 'volo') return;
    if (e.tipo === 'tavolo') suono('tavolo');
    if (e.tipo === 'rete') return messaggio('Rete!', 1);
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
    return dentroTavolo(root.worldToLocal(hitP.clone()));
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
  // un tocco (lo manda macchinette.js, o il clic a mouse bloccato): battuta, o il colpo quando il cerchio tocca la
  // pallina
  function tap(x, y, rect) {
    if (!seduto || !G) return;
    // col mouse libero il primo clic lo blocca di nuovo (quel clic non tira)
    if (!touch && !bloccato() && !bloccoNo && host?.requestPointerLock) return blocca();
    if (rect) Object.assign(dito, { x, y, rect, visto: true });
    if (stato === 'fine') return ricomincia();
    if (stato === 'attesa' && gara.battente === 'io' && !guida.attiva) return miaBattuta();
    if (!tocca()) return;
    const mira = puntoPuntato();
    const d = orologio - mioColpo.t;
    if (d < -GIOCO.prima || d > GIOCO.dopo) {
      // a vuoto: la mossa parte, la pallina passa (il punto lo danno le regole quando cade)
      avviaColpo(G.io, 'dritto top', orologio + 0.08);
      mioColpo = null;
      return messaggio(d < 0 ? 'Troppo presto!' : 'Troppo tardi!', 1.2);
    }
    // la mossa del dritto arriva sulla pallina: al punto del colpo se ho cliccato prima, subito se dopo
    const tC = Math.max(mioColpo.t, orologio + 0.05);
    avviaColpo(G.io, 'dritto top', tC);
    G.io.mira = mira;
    G.io.tFuoco = tC;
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
    // il cerchio arancione: dove andrà la pallina (a mouse bloccato è il mirino, sempre visibile); la riga di puntini solo
    // quando la pallina arriva
    const arriva = G.io.mira || tocca();
    const mira = G.io.mira || ((arriva || bloccato()) && dito.visto ? puntoPuntato() : null);
    riga.visible = cerchio.visible = false;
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
      alone.lookAt(root.worldToLocal(camera.getWorldPosition(_occhio)));
      alone.scale.setScalar(1 + 5 * clamp(manca / GIOCO.cerchio, 0, 1));
      alone.material.color.set(manca <= GIOCO.prima ? '#3ee06a' : '#ffffff');
    }
  }

  // ---------- il ciclo (da macchinette.js, ogni fotogramma) ----------
  function update(dt) {
    if (!seduto || !G) return;
    dt = Math.min(0.05, dt);
    if (stato === 'attesa' && gara.battente === 'bot' && (attesa -= dt) <= 0) suaBattuta();
    if (stato === 'punto' && (attesa -= dt) <= 0) {
      stato = 'attesa';
      attesa = 1;
      b = null;
      tiratore = null;
    }
    if (G.io.mira && b && stato === 'volo' && orologio >= G.io.tFuoco) spara(G.io.mira);
    if (G.io.mira && stato !== 'volo') G.io.mira = null;
    if (tocca() && orologio > mioColpo.t + GIOCO.dopo) mioColpo = null;
    if (b && (stato === 'volo' || stato === 'punto')) for (const e of avanza(b, dt)) regole(e);
    orologio += dt;
    if (stato === 'volo' && suoColpo && !G.bot.colpo && orologio >= suoColpo.t - G.MO.C.T_AVANTI)
      avviaColpo(G.bot, G.bot.nome, suoColpo.t);
    if (stato === 'volo' && suoColpo && orologio >= suoColpo.t) tiraBot();
    corriBot(dt, suoPrevisto ? suoPrevisto.p : null);
    mettiQuadro(G.io, quadroGiocatore(G.io, mioColpo && !mioColpo.cliccato ? { tC: mioColpo.t } : null));
    mettiQuadro(G.bot, quadroGiocatore(G.bot, suoPrevisto));
    disegna();
    if (messaggioT > 0 && (messaggioT -= dt) <= 0) messaggioT = 0;
    scrivi();
    scriviGuida();
  }

  // ---------- il posto (per macchinette.js) e la visuale ----------
  const posto = {
    root,
    pingpong: true,
    enter() {
      seduto = true;
      guida.attiva = guida.buone < 3;
      ricomincia();
      if (guida.attiva) gara.battente = 'bot';
      attesa = 1.5;
      prepara().then(() => {
        if (seduto) mostraGiocatori(true);
      });
      // il mouse si blocca poco dopo (la Lobby lo ha appena liberato entrando al tavolo)
      entrataT = performance.now();
      Object.assign(mirino, { x: -0.9, z: 0 });
      setTimeout(() => seduto && blocca(), 150);
      notice(
        touch
          ? 'Tocca il tavolo dove vuoi mandare la pallina'
          : 'Muovi il mouse: il cerchio arancione è dove manderai la pallina',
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
  };
  function leave() {
    seduto = false;
    if (bloccato()) document.exitPointerLock?.();
    b = null;
    mioColpo = suoColpo = suoPrevisto = null;
    mostraGiocatori(false);
    scrivi();
    scriviGuida();
  }
  // telecamera ferma dietro di me, alta, come una partita in TV (scelta del proprietario): si vede tutto il tavolo e il
  // mio personaggio di spalle; sul telefono in verticale un po' più indietro
  const eye = V(),
    look = V();
  function view() {
    const stretto = camera && camera.aspect < 1;
    eye.copy(root.localToWorld(V(L2 + (stretto ? 2.6 : 1.9), 3.15, 0)));
    look.copy(root.localToWorld(V(-0.35, H, 0)));
    return { eye, look };
  }
  return { root, seat: () => posto, update, view, tap, leave, seduto: () => seduto };
}
