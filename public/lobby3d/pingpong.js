// Ping pong della sala giochi (docs/ping-pong.md, «Si ricomincia: La fionda» e «In due»; pagina di prova
// anteprima/_prova-fionda.html). Tavolo e racchetta da models/pingpong.glb (blender/pingpong.blend), mosse fatte in
// Blender (models/pingpong-mosse.json, pingpong-mosse.js), tiro calcolato e volo semplice in pingpong-tiro.js.
// Due racchette sul tavolo, una per metà: chi si mette a una testa prende la sua. Si gioca solo in due (scelta del
// proprietario, 7 dicembre 2026: niente computer): quando un altro prende l'altra racchetta parte la partita, a 7, con
// chi vince che prende 5 gettoni (server/club/pingpong-hub.js). Chi è vicino al tavolo vede la partita in due. Da soli
// si palleggia: la pallina rimbalza dall'altra metà e torna indietro da sola, senza punti, tutto nel telefono.
// Il mio personaggio resta fermo e la pallina gli arriva di dritto, dove la racchetta della mossa la incontra; un clic
// (o un tocco) sul punto del tavolo dove mandarla quando il cerchio che si stringe tocca la pallina.
// Tutto il gioco sta nel gruppo «campo», girato di mezzo giro per chi sta all'altra testa: lì dentro io sono sempre
// dalla parte x + («io») e l'altro dalla parte x - («bot»). Per chi guarda «io» è il posto 0 e «bot» il posto 1.
// createPingPong(gltf, deps) → { root, seat(i), update(dt, pos), view(), tap(x, y, rect), state(msg), leave(), copre() }
import { allaFine } from '../vita.js?v=d8b7afe642';
import * as THREE from 'three';
import { makeCharacter, setLook } from '../personaggio/personaggio.js?v=f4c2496ba4';
import { readLook } from '../appearance.js?v=44261e149e';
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
  specchio,
  portaLarga
} from './pingpong-tiro.js?v=738baf6487';
import { correzioneBraccio, applicaBraccio } from './pingpong-braccio.js?v=27ea092991';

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
  // la mira conta (scelta del proprietario, 8 dicembre): più la pallina arriva lontana dal centro del tavolo, più è
  // stretto il tempo buono per il clic; fino a 15 cm dal centro tutto, a 70 cm e oltre il 55%
  stretta: 0.45,
  XBOT: -L2 - 0.2, // da soli: qui, oltre la fine del tavolo, la pallina torna indietro
  vicino: 9 // chi è a meno di 9 m dal tavolo vede la partita in due
};
const YB_IO = Math.PI / 2,
  YB_BOT = -Math.PI / 2;
const PRESA = 0.22; // dal polso al centro della paletta (la mano tiene il fondo del manico)
const LOOK_BOT = { shirt: '#1e40af', shorts: '#111827', accent: '#f59e0b' }; // l'altro, finché non arriva il suo aspetto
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
    c.paletta = r; // gira sul manico: verso il tavolo la gomma nera (attacco) o la rossa (difesa)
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
      // dove la mia racchetta del dritto incontra la pallina; la pallina che mi arriva passa dal piano del colpo dentro
      // la porta larga (docs/ping-pong.md, «Mira che conta»): la racchetta ci va da sola, di dritto o di rovescio
      const CC = MO.contattoDi('dritto top', io.base, YB_IO);
      const ZONA = portaLarga(CC[0]);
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
  // si prepara già all'avvio, sotto la schermata di caricamento (il proprietario, 10 dicembre 2026: «tutti i
  // caricamenti a parte Zona e Lunapark all'inizio»): la Lobby aspetta che sia pronto (è una voce del
  // DefaultLoadingManager), così i pezzi nascosti del gioco (personaggi con la racchetta, pallina, riga, cerchio)
  // passano dalla preparazione delle sale (luci.js) e sedendosi al tavolo la prima volta non c'è niente da fare.
  // I colori dei personaggi si rimettono a ogni partita (giocatori()).
  THREE.DefaultLoadingManager.itemStart('pingpong-gioco');
  prepara()
    .catch(() => {
      preparando = null; // si riprova sedendosi
    })
    .finally(() => THREE.DefaultLoadingManager.itemEnd('pingpong-gioco'));
  function mostraGiocatori(si) {
    if (!G) return;
    G.io.c.root.visible = G.bot.c.root.visible = si;
    if (!si) for (const o of [G.palla, G.ombra, G.riga, G.cerchio, G.alone]) o.visible = false;
  }

  // ---------- scritte: punteggio e cosa fare ----------
  // nella Plancia (plancia.js, docs/tasti.md): la scritta è la riga dello stato, la gomma una mossa
  const info = document.createElement('div');
  info.hidden = true;
  info.className = 'l3d-stato';
  // attacco (gomma nera: tiro teso e veloce) o difesa (gomma rossa: alto e lento); col tasto destro o col tasto
  // (scelta del proprietario, 7 dicembre 2026)
  let faccia = 'attacco';
  const gomma = document.createElement('button');
  gomma.hidden = true;
  gomma.style.order = '3';
  gomma.onclick = e => {
    e.stopPropagation();
    cambiaFaccia();
  };
  function cambiaFaccia() {
    if (!seduto) return;
    faccia = faccia === 'attacco' ? 'difesa' : 'attacco';
    scriviGomma();
  }
  function scriviGomma() {
    gomma.hidden = !seduto;
    gomma.textContent =
      (faccia === 'attacco' ? '⚫ Attacco: gomma nera, tiro veloce' : '🔴 Difesa: gomma rossa, tiro lento') +
      (touch ? '' : ' (tasto destro)');
  }
  dock?.append(info, gomma);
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
  let modo = 'solo'; // 'solo' (palleggio da soli, aspettando l'altro), 'due' (la partita), 'guarda' (quella degli altri)
  let mioPosto = -1;
  let posti = [null, null]; // chi ha le racchette (dal server)
  const gara = { io: 0, bot: 0, battente: 'io' };
  const palleggio = { colpi: 0, meglio: 0 }; // da soli: colpi di fila e il massimo
  let stato = 'attesa',
    b = null,
    orologio = 0,
    attesa = 1.5,
    tiratore = null,
    attesoLato = null,
    rimbalzato = false,
    mioColpo = null,
    suoColpo = null, // da soli: quando la pallina torna indietro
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
    if (!seduto) return;
    const dito = touch ? 'Tocca' : 'Clicca';
    const cosa =
      stato === 'fine'
        ? dito + (modo === 'due' ? ' per la rivincita' : " per un'altra partita")
        : stato === 'attesa' && gara.battente === 'io'
          ? modo === 'solo'
            ? dito + (touch ? '' : ' o Spazio') + ' per battere · la partita quando arriva un altro'
            : dito + (touch ? '' : ' o Spazio') + ' per lanciare la pallina della battuta'
          : stato === 'attesa' && modo === 'due'
            ? 'Batte ' + nomeDi('bot')
            : 'Quando il cerchio tocca la pallina, ' + dito.toLowerCase() + ' dove vuoi mandarla';
    const punti =
      modo === 'due'
        ? 'Tu ' + gara.io + ' · ' + gara.bot + ' ' + nomeDi('bot')
        : 'Palleggio: ' + palleggio.colpi + (palleggio.meglio ? ' (meglio ' + palleggio.meglio + ')' : '');
    const testo = punti + ' · ' + (messaggioT > 0 ? messaggioTesto : cosa);
    if (info.textContent !== testo) info.textContent = testo;
  }
  // pallina e colpi in sospeso via: si riparte dalla battuta
  function svuota() {
    stato = 'attesa';
    attesa = 1;
    b = null;
    mioColpo = suoColpo = null;
    tiratore = atteso = previstoAtteso = inArrivo = mioTiro = null;
    persoDetto = false;
    if (G) {
      G.io.mira = null;
      for (const P of [G.io, G.bot]) P.colpo = P.ritorno = null;
    }
  }
  function ricomincia() {
    svuota();
    gara.io = gara.bot = 0;
    gara.battente = 'io';
    messaggioT = 0;
    scrivi();
  }
  // l'altro fermo dall'altra parte come me (in due e per chi guarda); da soli non c'è
  function giocatori() {
    if (!G) return;
    G.bot.base = specchio(G.io.base);
    G.bot.nome = 'dritto top';
    setLook(G.io.c, modo === 'guarda' ? lookOf(posti[0]) || {} : readLook());
    setLook(G.bot.c, lookOf(posti[modo === 'guarda' ? 1 : 1 - mioPosto]) || LOOK_BOT);
  }
  // da soli: il palleggio finisce (pallina fuori, corta, non presa); si ribatte
  function finePalleggio(perche) {
    if (stato !== 'volo') return;
    suono('punto');
    stato = 'punto';
    attesa = 1;
    mioColpo = suoColpo = null;
    const colpi = palleggio.colpi
      ? ' · ' + palleggio.colpi + (palleggio.colpi > 1 ? ' colpi' : ' colpo')
      : '';
    messaggio(perche[0].toUpperCase() + perche.slice(1) + colpi, 1.6);
    palleggio.colpi = 0;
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
  // la racchetta va da sola dove arriva la pallina, coi piedi fermi (docs/ping-pong.md, «Mira che conta»): dritto o
  // rovescio dalla parte dove arriva (vista da chi colpisce), poi la correzione di busto, spalla e gomito sulla posa
  // del contatto, una volta per pallina (pingpong-braccio.js)
  const _qa = new THREE.Quaternion(),
    _av = V();
  function braccioVerso(P, p) {
    if (!p || P.verso === p) return;
    P.verso = p;
    const io = P === G.io;
    P.nome = (io ? p[2] : -p[2]) < -0.25 ? 'dritto top' : 'rovescio top';
    mettiQuadro(P, G.MO.quadro(P.nome, G.MO.mossa(P.nome).contatto));
    P.c.root.updateMatrixWorld(true);
    _av.set(io ? -1 : 1, 0, 0).transformDirection(campo.matrixWorld);
    P.corr = correzioneBraccio(THREE, P.c, campo.localToWorld(V(...p)), _av);
  }
  // quanto stretto è il tempo buono per il clic: più la pallina arriva lontana dal centro, meno (la battuta no)
  const finestra = c =>
    c?.battuta || !c?.p ? 1 : 1 - GIOCO.stretta * clamp((Math.abs(c.p[2]) - 0.15) / 0.55, 0, 1);
  // la posa di adesso; in P.kb quanto conta la correzione del braccio (tutta fino al contatto, poi sparisce col finale)
  function quadroGiocatore(P, previsto) {
    const MO = G.MO,
      S = P.colpo;
    P.kb = 0;
    if (S) {
      const m = MO.mossa(S.nome),
        ultimo = m.quadri.length - 1;
      const f =
        orologio < S.tS ? m.carica : Math.min(ultimo, m.carica + (orologio - S.tS) * MO.FPS * S.scala);
      const fr = MO.quadro(S.nome, f);
      P.kb = f <= m.contatto ? 1 : 1 - liscia((f - m.contatto) / Math.max(1, ultimo - m.contatto));
      if (f >= ultimo) {
        P.colpo = null;
        P.ritorno = { fr, t: orologio };
        P.kb = 0;
      }
      return fr;
    }
    let fr = MO.quadro('pronto', 0);
    if (previsto) {
      braccioVerso(P, previsto.p);
      const k = liscia(1 - (previsto.tC - orologio - MO.C.T_AVANTI) / 0.5);
      fr = MO.quadro(P.nome, MO.mossa(P.nome).carica * k);
      P.kb = k;
    }
    if (P.ritorno) {
      const k = (orologio - P.ritorno.t) / 0.3;
      if (k >= 1) P.ritorno = null;
      else fr = MO.mescola(P.ritorno.fr, fr, liscia(k));
    }
    return fr;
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
  // da soli: oltre la fine del tavolo la pallina torna indietro da sola, verso un punto della mia metà, a portata
  function ritorno() {
    const da = [...b.p];
    const voluto = { x: 0.5 + Math.random() * 0.7, z: -0.6 + Math.random() * 1.2 };
    const s = tiroAPortata(da, voluto, Math.random, G.ZONA) || {
      v: tiro(da, { x: 0.85, z: G.CC[2] }, 0.9).v,
      colpo: null
    };
    parte('bot', s.v);
    mioColpo = s.colpo ? { t: orologio + s.colpo.t, p: s.colpo.p } : null;
    suoColpo = null;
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
  // attacco teso e veloce, difesa alta e lenta (in metri al secondo, in avanti)
  const tempoDi = (o, mira) => Math.hypot(mira.x - o[0], mira.z - o[2]) / (faccia === 'attacco' ? 5.4 : 3);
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
    // da soli, il palleggio
    if (!tiratore) {
      if (e.tipo === 'terra' || e.tipo === 'tavolo') finePalleggio('battuta non colpita');
      return;
    }
    if (e.tipo === 'tavolo') {
      if (!rimbalzato) {
        if (e.lato !== attesoLato) return finePalleggio('rimbalzo nella tua metà');
        rimbalzato = true;
        if (tiratore === 'io') {
          palleggio.colpi++;
          palleggio.meglio = Math.max(palleggio.meglio, palleggio.colpi);
          const c = alPiano(b, GIOCO.XBOT, -1);
          suoColpo = c ? { t: orologio + c.t } : null;
        }
        return;
      }
      return finePalleggio(tiratore === 'io' ? 'pallina corta' : "non l'hai presa");
    }
    if (e.tipo === 'terra') finePalleggio(rimbalzato ? "non l'hai presa" : 'fuori');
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
      G[chi].faccia = e.f === 'd' ? 'difesa' : 'attacco';
      if (!G[chi].colpo) {
        braccioVerso(G[chi], inArrivo.p);
        avviaColpo(G[chi], G[chi].nome, inArrivo.t);
      }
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
      // un mio punto: 1 volta su 3 mi guardo la racchetta da vicino (la battuta aspetta che finisca)
      if (modo === 'due' && vince === 'io' && !e.fine && Math.random() < 1 / 3) {
        vicino = { t: 0, k: 0 };
        attesa = Math.max(attesa, VICINO + 0.2);
      }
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
  // l'altro è andato via (o non c'è più la partita): da soli si palleggia, aspettando un altro
  function tornaSolo(avvisa) {
    const chi = avversario || "L'altro";
    modo = 'solo';
    palleggio.colpi = 0;
    giocatori();
    ricomincia();
    if (avvisa)
      messaggio(chi + ' è andato via: partita annullata. Palleggi da solo finché arriva un altro', 4);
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
        batto: stato === 'attesa' && gara.battente === 'io' && (modo !== 'due' || attesa <= 0),
        palleggio: { ...palleggio },
        mira: seduto && G ? puntoPuntato() : null,
        faccia,
        occhi,
        vicino: vicino ? vicino.k : null,
        bloccato: bloccato(),
        palla: b ? [...b.p] : null,
        vede: !!G && G.io.c.root.visible,
        finestra: tocca() ? finestra(mioColpo) : null,
        arrivo: tocca() && mioColpo.p ? [...mioColpo.p] : null,
        contatti: G ? { io: G.io.ultimo || null, bot: G.bot.ultimo || null } : null,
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
    // vista dall'alto a mouse bloccato: la mira sul tavolo, mossa direttamente dal mouse
    if (bloccato() && !occhi) return { ...miraAlto };
    if (!dito.rect || !camera) return { x: -0.8, z: 0 };
    const r = dito.rect;
    ndc.set(((dito.x - r.left) / r.width) * 2 - 1, -((dito.y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    pianoTavolo.setFromNormalAndCoplanarPoint(V(0, 1, 0), root.localToWorld(V(0, H, 0)));
    if (!ray.ray.intersectPlane(pianoTavolo, hitP)) return dentroTavolo({ x: -2.5, z: 0 });
    return dentroTavolo(campo.worldToLocal(hitP.clone()));
  }
  // col mouse (sul computer) il mouse si blocca nella finestra, come nei giochi: non esce mai e non si perde (il
  // proprietario: «il mouse non si blocca, perde il riferimento e sballa»). A mouse bloccato un puntatore finto (un
  // cerchietto bianco) gira per tutto lo schermo come quello vero e il cerchio arancione sta sul tavolo proprio sotto di
  // lui (prima il mirino si muoveva in metri dentro la metà dell'altro: il proprietario, 7 dicembre: «si aggancia in un
  // riquadro più piccolo dello schermo e la mira sballa»). Esc lo libera (poi un clic sul tavolo lo riprende, un altro
  // Esc esce dal tavolo, come al calcio balilla). Se il blocco non si può, il cerchio segue il puntatore vero.
  const bloccato = () => !!host && document.pointerLockElement === host;
  const puntatore = document.createElement('div');
  puntatore.hidden = true;
  puntatore.style.cssText =
    'position:fixed;left:0;top:0;width:14px;height:14px;margin:-9px 0 0 -9px;border:2px solid #fff;border-radius:50%;box-shadow:0 0 3px #000;pointer-events:none;z-index:6';
  document.body.append(puntatore);
  allaFine(() => puntatore.remove());
  const superficie = () => (host?.querySelector('canvas') || host)?.getBoundingClientRect();
  // vista dall'alto (7 dicembre, il proprietario: «da fuori la mira si muove solo verso destra e sinistra, non in avanti e
  // indietro»: da lassù la metà dell'altro è una striscia sottile dello schermo): a mouse bloccato il mouse muove la mira
  // direttamente sul tavolo, destra e sinistra di lato, su e giù avanti e indietro; dagli occhi il puntatore finto
  const miraAlto = { x: -0.9, z: 0 };
  function mettiPuntatore() {
    puntatore.hidden = !(seduto && bloccato() && occhi);
    if (!puntatore.hidden) puntatore.style.transform = 'translate(' + dito.x + 'px,' + dito.y + 'px)';
  }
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
    // appena bloccato il puntatore finto parte da dov'era quello vero (o dal tavolo dell'altro)
    if (seduto && bloccato()) {
      const r = superficie();
      if (r && !(dito.rect && dito.x >= r.left && dito.x <= r.right && dito.y >= r.top && dito.y <= r.bottom))
        Object.assign(dito, { x: r.left + r.width / 2, y: r.top + r.height * 0.38 });
      if (r) Object.assign(dito, { rect: r, visto: true });
    }
    mettiPuntatore();
    if (seduto && !bloccato() && !touch && !bloccoNo && performance.now() - entrataT > 600)
      messaggio('Mouse libero: clicca sul tavolo per riprenderlo, Esc per alzarti', 3);
  });
  // a mouse bloccato i movimenti e i clic vanno solo al ping pong (la Lobby girerebbe la vista)
  host?.addEventListener(
    'pointermove',
    e => {
      if (!seduto || !bloccato()) return;
      e.stopImmediatePropagation();
      if (!occhi) {
        // dall'alto: a destra sullo schermo = -z (si guarda verso -x), in su = più lontano
        miraAlto.z -= e.movementX * 0.004;
        miraAlto.x += e.movementY * 0.005;
        Object.assign(miraAlto, dentroTavolo(miraAlto));
        dito.visto = true;
        return;
      }
      // dagli occhi il puntatore finto si muove come quello vero, dentro il disegno
      const r = superficie();
      if (!r) return;
      dito.x = clamp(dito.x + e.movementX, r.left, r.right);
      dito.y = clamp(dito.y + e.movementY, r.top, r.bottom);
      Object.assign(dito, { rect: r, visto: true });
      mettiPuntatore();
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
      else if (e.button === 2) cambiaFaccia();
    },
    true
  );
  addEventListener('pointermove', e => {
    if (!seduto || bloccato() || e.target?.tagName !== 'CANVAS') return;
    Object.assign(dito, { x: e.clientX, y: e.clientY, rect: e.target.getBoundingClientRect(), visto: true });
  });
  // al tavolo il tasto destro cambia attacco e difesa: niente menù del browser
  addEventListener('contextmenu', e => seduto && e.preventDefault(), true);
  // dove sarà la pallina fra un po' (per il mio colpo in due, deciso al clic)
  function pallaA(t) {
    const c = nuova(b.p, b.v);
    avanza(c, Math.max(0, t - orologio));
    return c.p;
  }
  // un tocco (lo manda macchinette.js, o il clic a mouse bloccato): battuta, o il colpo quando il cerchio tocca la
  // pallina
  function tap(x, y, rect, tasto = 0) {
    if (!seduto || !G) return;
    if (tasto === 2) return cambiaFaccia(); // tasto destro: attacco o difesa
    // col mouse libero il primo clic lo blocca di nuovo (quel clic non tira)
    if (!touch && !bloccato() && !bloccoNo && host?.requestPointerLock) return blocca();
    if (rect) Object.assign(dito, { x, y, rect, visto: true });
    if (stato === 'fine') return modo === 'due' ? send({ type: 'pingpong', action: 'again' }) : ricomincia();
    if (stato === 'attesa' && gara.battente === 'io' && (modo !== 'due' || attesa <= 0)) return miaBattuta();
    if (!tocca()) return;
    const mira = puntoPuntato();
    const d = orologio - mioColpo.t,
      w = finestra(mioColpo);
    braccioVerso(G.io, mioColpo.p);
    if (d < -GIOCO.prima * w || d > GIOCO.dopo * w) {
      // a vuoto: la mossa parte, la pallina passa (il punto lo danno le regole quando cade, in due il server)
      avviaColpo(G.io, G.io.nome, orologio + 0.08);
      perso(mioColpo.battuta ? 'battuta' : d < 0 ? 'presto' : 'tardi');
      mioColpo = null;
      return messaggio(d < 0 ? 'Troppo presto!' : 'Troppo tardi!', 1.2);
    }
    // la mossa del dritto arriva sulla pallina: al punto del colpo se ho cliccato prima, subito se dopo
    const tC = Math.max(mioColpo.t, orologio + 0.05);
    avviaColpo(G.io, G.io.nome, tC);
    G.io.mira = mira;
    G.io.tFuoco = tC;
    if (modo === 'due') {
      // il colpo si decide adesso e va subito all'altro, che lo vede partire quando la pallina è sulla mia racchetta
      const p = tC === mioColpo.t && mioColpo.p ? [...mioColpo.p] : pallaA(tC);
      // sempre il tiro migliore, quello che mostra la riga (scelta del proprietario, 8 dicembre)
      const s = tiroInDue(p, mira, G.ZONA, undefined, faccia === 'attacco' ? 'veloce' : 'lento') || {
        v: tiro(p, { x: -0.85, z: -G.CC[2] }, 0.9).v
      };
      const r = a => a.map(n => Math.round(n * 1000) / 1000);
      send({
        type: 'pingpong',
        action: 'colpo',
        p: r(gira(p)),
        v: r(gira(s.v)),
        dt: tC - orologio,
        f: faccia === 'attacco' ? 'a' : 'd'
      });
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
    // il cerchio arancione: dove andrà la pallina (a mouse bloccato sotto il puntatore finto); la riga di puntini solo
    // quando la pallina arriva
    const arriva = G.io.mira || tocca();
    const mira = G.io.mira || ((arriva || bloccato()) && dito.visto ? puntoPuntato() : null);
    if (mira) {
      const dentro = mira.x < 0 && mira.x > -L2 && Math.abs(mira.z) < W2;
      cerchio.position.set(mira.x, dentro ? H + 0.004 : 0.004, mira.z);
      cerchio.material.color.set(dentro ? '#f08a1c' : '#ff3b3b');
      cerchio.visible = true;
      const o = arriva ? origineTiro() : null;
      const t = o && tiroDaMostrare(o, mira);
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
    const manca = tocca() ? mioColpo.t - orologio : 99,
      w = tocca() ? finestra(mioColpo) : 1;
    alone.visible = !!(b && manca < GIOCO.cerchio && manca > -GIOCO.dopo * w);
    if (alone.visible) {
      alone.position.set(...b.p);
      alone.lookAt(camera.getWorldPosition(_occhio));
      alone.scale.setScalar(1 + 5 * clamp(manca / GIOCO.cerchio, 0, 1));
      alone.material.color.set(manca <= GIOCO.prima * w ? '#3ee06a' : '#ffffff');
    }
  }
  // la riga mostra il tiro che partirà davvero: in due quello di tiroInDue (che rimbalza dove finisce la riga), rifatto
  // solo quando cambiano mira, punto del colpo o gomma
  let rigaCache = null;
  function tiroDaMostrare(o, mira) {
    if (modo !== 'due') return tiro(o, mira, tempoDi(o, mira));
    const c = rigaCache;
    if (
      c &&
      c.faccia === faccia &&
      Math.abs(c.mira.x - mira.x) < 0.01 &&
      Math.abs(c.mira.z - mira.z) < 0.01 &&
      Math.hypot(c.o[0] - o[0], c.o[1] - o[1], c.o[2] - o[2]) < 0.01
    )
      return c.s;
    const s = tiroInDue(o, mira, G.ZONA, undefined, faccia === 'attacco' ? 'veloce' : 'lento');
    rigaCache = { o: [...o], mira: { ...mira }, faccia, s };
    return s;
  }

  // ---------- la racchetta vista da vicino: dopo un mio punto, 1 volta su 3 (scelta del proprietario, 7 dicembre) ----
  // Il personaggio si porta la racchetta davanti agli occhi e la vista va nei suoi occhi: si vede la gomma che usa,
  // la gira un poco, poi torna giù. Al posto della racchetta in mano se ne muove una uguale (vista).
  const VICINO = 2.2; // secondi in tutto: 0,45 per portarla su, ferma a guardarla, 0,45 per tornare
  let vicino = null; // { t, k (0 lontano … 1 davanti agli occhi) }
  let vista = null; // si fa la prima volta che serve
  const _q = new THREE.Quaternion(),
    _qc = new THREE.Quaternion(),
    _e = new THREE.Euler(),
    _p = V(),
    occhio = V(),
    davanti = V();
  function racchettaDaVicino(dt) {
    if (!vicino || !G) return;
    const c = G.io.c;
    vicino.t += dt;
    if (vicino.t >= VICINO || !seduto) {
      vicino = null;
      if (vista) vista.visible = false;
      c.paletta.visible = c.head.visible = true;
      return;
    }
    const k = liscia(Math.min(vicino.t, VICINO - vicino.t) / 0.45);
    // la racchetta 40 cm davanti agli occhi, un po' sotto
    davanti.set(occhio.x - 0.4, occhio.y - 0.05, occhio.z);
    campo.worldToLocal(c.paletta.getWorldPosition(_p));
    if (!vista) {
      vista = modello.clone();
      campo.add(vista);
    }
    vista.position.lerpVectors(_p, davanti, k);
    // davanti agli occhi: la punta in su e la gomma che uso verso di me (nera +Z), girata piano di qua e di là
    c.paletta.getWorldQuaternion(_q).premultiply(campo.getWorldQuaternion(_qc).invert());
    _e.set(0.15, ((faccia === 'difesa' ? -1 : 1) * Math.PI) / 2 + Math.sin(vicino.t * 3) * 0.3, 0);
    vista.quaternion.slerpQuaternions(_q, _qc.setFromEuler(_e), k);
    vista.visible = true;
    c.paletta.visible = false;
    vicino.k = k;
  }

  // ---------- vista dagli occhi (richiesta del proprietario, 7 dicembre 2026) ----------
  // Al tavolo il tondo «👁» della Lobby (che qui non serviva; sta nella Plancia, plancia.js) e il tasto V passano dalla
  // vista dall'alto, dietro di me, a quella dagli occhi del mio personaggio, e ritorno. Il disegno del tondo non cambia
  // (una scritta lunga non ci sta): cambia solo il nome letto (aria-label). Alzandosi il tasto torna com'era.
  let occhi = false,
    vistaLobby = null;
  const tastoVista = () => (el || document).querySelector('.l3d-pdx button[aria-pressed]');
  function scriviVista() {
    const b = tastoVista();
    if (!b) return;
    b.setAttribute('aria-label', occhi ? "Vista dall'alto" : 'Vista dagli occhi');
    b.setAttribute('aria-pressed', String(occhi));
  }
  function cambiaVista() {
    if (!seduto) return;
    // a mouse bloccato la mira resta dov'era: dall'alto parte dal punto sotto il puntatore finto
    if (bloccato() && occhi) Object.assign(miraAlto, puntoPuntato());
    occhi = !occhi;
    // … e dagli occhi il puntatore finto parte proprio sopra la mira di prima
    const r = superficie();
    if (bloccato() && occhi && camera && r) {
      const v = view(),
        cam = camera.clone();
      cam.position.copy(v.eye);
      cam.lookAt(v.look);
      cam.updateMatrixWorld();
      const p = campo.localToWorld(V(miraAlto.x, H, miraAlto.z)).project(cam);
      Object.assign(dito, {
        x: clamp(r.left + ((p.x + 1) / 2) * r.width, r.left, r.right),
        y: clamp(r.top + ((1 - p.y) / 2) * r.height, r.top, r.bottom),
        rect: r
      });
    }
    mettiPuntatore();
    scriviVista();
  }
  addEventListener(
    'click',
    e => {
      // (sul computer il clic può cadere sulla targhetta «V» dentro il tasto)
      if (!seduto || !tastoVista()?.contains(e.target)) return;
      e.stopImmediatePropagation();
      cambiaVista();
    },
    true
  );
  addEventListener(
    'keydown',
    e => {
      if (!seduto || e.repeat || /INPUT|TEXTAREA/.test(e.target?.tagName || '')) return;
      if (e.code === 'Space') {
        // barra spaziatrice: lancia la pallina della battuta (anche a mouse bloccato)
        e.stopImmediatePropagation();
        e.preventDefault();
        if (G && stato === 'attesa' && gara.battente === 'io' && (modo !== 'due' || attesa <= 0))
          miaBattuta();
        return;
      }
      if (e.code !== 'KeyV') return;
      e.stopImmediatePropagation();
      cambiaVista();
    },
    true
  );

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
    // le racchette sul tavolo: quella di chi gioca è in mano sua
    for (const s of [0, 1]) sulTavolo[s].visible = !(posti[s] != null || (seduto && s === mioPosto));
  }
  function update(dt, pos) {
    guarda(dt, pos);
    if ((!seduto && modo !== 'guarda') || !G) return;
    dt = Math.min(0.05, dt);
    const solo = modo === 'solo';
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
    if (tocca() && orologio > mioColpo.t + GIOCO.dopo * finestra(mioColpo)) {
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
    if (solo && stato === 'volo' && suoColpo && orologio >= suoColpo.t) ritorno();
    const prep = chi =>
      stato === 'volo' && atteso === chi && previstoAtteso && !inArrivo
        ? { tC: previstoAtteso.t, p: previstoAtteso.p }
        : null;
    // la mossa e poi il braccio che va verso la pallina
    const posa = (P, fr) => {
      mettiQuadro(P, fr);
      applicaBraccio(P.c, P.corr, P.kb, _qa);
      // per le prove: nel fotogramma che passa il contatto, la paletta nella posa del contatto (con la correzione) e la
      // pallina riportata a quell'istante: quanto sono lontane
      if (P.colpo && b && !P.colpo.misurato && orologio >= P.colpo.tC) {
        P.colpo.misurato = true;
        mettiQuadro(P, G.MO.quadro(P.colpo.nome, G.MO.mossa(P.colpo.nome).contatto));
        applicaBraccio(P.c, P.corr, 1, _qa);
        P.c.root.updateMatrixWorld(true);
        const q = campo.worldToLocal(P.c.paletta.getWorldPosition(V()));
        const t = orologio - P.colpo.tC;
        P.ultimo = { nome: P.colpo.nome, d: q.distanceTo(V(...b.p.map((x, i) => x - b.v[i] * t))) };
        mettiQuadro(P, fr);
        applicaBraccio(P.c, P.corr, P.kb, _qa);
      }
    };
    posa(
      G.io,
      quadroGiocatore(
        G.io,
        modo === 'guarda'
          ? prep('io')
          : mioColpo && !mioColpo.cliccato
            ? { tC: mioColpo.t, p: mioColpo.p }
            : null
      )
    );
    // da soli dall'altra parte non c'è nessuno
    G.bot.c.root.visible = G.io.c.root.visible && !solo;
    if (!solo) posa(G.bot, quadroGiocatore(G.bot, prep('bot')));
    // la racchetta in mano gira sul manico: gomma nera o rossa verso il tavolo (la mia, e quella dell'altro dai colpi)
    for (const P of [G.io, G.bot]) {
      const voglio = (P === G.io && modo !== 'guarda' ? faccia : P.faccia) === 'difesa' ? Math.PI : 0;
      const r = P.c.paletta;
      r.rotation.y += clamp(voglio - r.rotation.y, -12 * dt, 12 * dt);
    }
    // gli occhi del mio personaggio: 27 cm sopra il perno della testa (al collo)
    campo.worldToLocal(G.io.c.head.getWorldPosition(occhio));
    occhio.y += 0.27;
    racchettaDaVicino(dt);
    // la mia testa non si disegna quando la vista è nei miei occhi
    if (seduto) G.io.c.head.visible = !occhi && !(vicino && vicino.k >= 0.5);
    disegna();
    if (messaggioT > 0 && (messaggioT -= dt) <= 0) messaggioT = 0;
    cartello.visible = modo === 'guarda';
    if (modo === 'guarda') scriviCartello();
    scrivi();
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
      ricomincia();
      palleggio.colpi = 0;
      faccia = 'attacco';
      scriviGomma();
      // il tasto della vista della Lobby, al tavolo, cambia la vista del ping pong
      const tv = tastoVista();
      vistaLobby = tv ? { nome: tv.getAttribute('aria-label'), premuto: tv.getAttribute('aria-pressed') } : null;
      scriviVista();
      prepara().then(() => {
        if (!seduto) return;
        giocatori();
        mostraGiocatori(true);
      });
      watchT = 0; // la racchetta al server subito: se dall'altra parte c'è qualcuno parte la partita vera
      // il mouse si blocca poco dopo (la Lobby lo ha appena liberato entrando al tavolo)
      entrataT = performance.now();
      setTimeout(() => seduto && blocca(), 150);
      notice(
        (touch
          ? 'Tocca il tavolo dove vuoi mandare la pallina'
          : 'Muovi il mouse: il cerchio arancione è dove manderai la pallina') +
          ". Da solo palleggi: la partita parte quando un altro prende l'altra racchetta",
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
    vicino = null;
    if (vista) vista.visible = false;
    const tv = tastoVista();
    if (tv && vistaLobby) {
      tv.setAttribute('aria-label', vistaLobby.nome);
      tv.setAttribute('aria-pressed', vistaLobby.premuto);
    }
    vistaLobby = null;
    if (G) G.io.c.paletta.visible = G.io.c.head.visible = true;
    scrivi();
    scriviGomma();
    mettiPuntatore();
  }
  // telecamera ferma dietro di me, alta, come una partita in TV (scelta del proprietario): si vede tutto il tavolo e il
  // mio personaggio di spalle; sul telefono in verticale un po' più indietro
  const eye = V(),
    look = V();
  function view() {
    const stretto = camera && camera.aspect < 1;
    if (occhi && G) {
      // dagli occhi: verso il mezzo della metà dell'altro
      eye.copy(campo.localToWorld(occhio.clone()));
      look.copy(campo.localToWorld(V(-0.95, H, 0)));
    } else {
      eye.copy(campo.localToWorld(V(L2 + (stretto ? 2.6 : 1.9), 3.15, 0)));
      look.copy(campo.localToWorld(V(-0.35, H, 0)));
    }
    // la racchetta da vicino: la vista va negli occhi del personaggio, verso la racchetta
    if (vicino?.k > 0) {
      eye.lerp(campo.localToWorld(occhio.clone()), vicino.k);
      look.lerp(campo.localToWorld(davanti.clone()), vicino.k);
    }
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
