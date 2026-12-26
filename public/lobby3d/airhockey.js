// Air hockey della sala giochi (docs/air-hockey.md). Modello models/airhockey.glb (blender/airhockey_build.py), regole e
// fisica in ../airhockey-fisica.js, partita sul server (server/club/airhockey-hub.js, messaggio {type: 'airhockey'}).
// Qui: il tavolo nella sala, disco e piattelli che si muovono come dice il server, il proprio piattello che segue
// subito il dito o il mouse (o le frecce), il segnapunti sui due display, i suoni, la visuale da dietro la propria porta.
// createAirHockey(gltf, deps) → {root, seat(i), update(dt, pos), state(msg), view(i), leave(), mySlot()}.
import * as THREE from 'three';
import { TABLE, PUCK, MALLET, TARGET, TARGETS, malletBox, mano, step, unpack } from '../airhockey-fisica.js?v=3daccca271';
import { creaAnticipo, adesso, RIPETI } from './anticipo.js?v=3279d0611f';
import { creaEffetti, creaTabellone, creaSensibilita, vibra, TINTE } from './effetti-tavolo.js?v=f55866b4e1';
import { targhette } from './plancia.js?v=30f0f0f653';

const COLORS = TINTE;
const NAMES = ['Rosso', 'Blu'];
const SEND_EVERY = 0.014; // il piattello al server: al massimo 60 volte al secondo
const BEHIND = 0.08; // chi guarda vede il tavolo 80 ms indietro, mosso tra due messaggi

export function createAirHockey(
  gltf,
  { send = () => {}, notice = () => {}, audio = () => null, el, dock, touch, camera, host, exit = () => {} } = {}
) {
  const root = gltf.scene;
  const part = n => root.getObjectByName(n);
  root.traverse(o => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true;
  });
  const disco = part('disco'),
    mallets = [part('piattello_rosso'), part('piattello_blu')];
  // il piano visto di sbieco resta nitido
  part('piano')?.traverse(o => {
    if (o.isMesh && o.material?.map) o.material.map.anisotropy = 16;
  });
  // ---------- segnapunti: un disegno sui due display ----------
  const board = document.createElement('canvas');
  board.width = 1024;
  board.height = 192;
  const boardTex = new THREE.CanvasTexture(board);
  boardTex.colorSpace = THREE.SRGBColorSpace;
  boardTex.flipY = false; // come le immagini dei modelli glTF: altrimenti scritte e numeri vengono sottosopra
  for (const n of ['schermo_a', 'schermo_b']) {
    const o = part(n);
    if (o) o.material = new THREE.MeshBasicMaterial({ map: boardTex, toneMapped: false });
  }
  let shownScore = '';
  function drawBoard(g, occupied) {
    const key = g.score.join('-') + g.phase + g.winner + g.target + occupied.join();
    if (key === shownScore) return;
    shownScore = key;
    const c = board.getContext('2d');
    c.fillStyle = '#05060a';
    c.fillRect(0, 0, 1024, 192);
    for (const s of [0, 1]) {
      const cx = s ? 842 : 182,
        fondo = c.createRadialGradient(cx, 96, 10, cx, 96, 190);
      fondo.addColorStop(0, s ? 'rgba(59,139,255,.22)' : 'rgba(255,75,62,.22)');
      fondo.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = fondo;
      c.fillRect(s ? 512 : 0, 0, 512, 192);
      const cifre = String(g.score[s]).padStart(2, '0');
      [...cifre].forEach((n, i) => cifra(c, cx - 82 + i * 94, 36, 120, Number(n), COLORS[s]));
    }
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'bold 46px system-ui, sans-serif';
    c.fillStyle = g.phase === 'end' ? COLORS[g.winner] : '#ffe9a8';
    const who = occupied.length === 2 ? 'IN DUE' : occupied.length === 1 ? 'COMPUTER' : 'AIR HOCKEY';
    c.fillText(g.phase === 'end' ? 'VINCE ' + NAMES[g.winner].toUpperCase() : who, 512, 66);
    c.fillStyle = '#9fb3c8';
    c.font = 'bold 40px system-ui, sans-serif';
    c.fillText('A ' + g.target, 512, 134);
    boardTex.needsUpdate = true;
  }

  // cifre a sette segmenti, anche quelli spenti come sui segnapunti veri
  function cifra(c, x, y, h, n, colore) {
    const w = h * 0.52,
      s = h * 0.1,
      m = h / 2;
    const acceso = [0x77, 0x24, 0x5d, 0x6d, 0x2e, 0x6b, 0x7b, 0x25, 0x7f, 0x6f][n];
    const segmenti = [
      [0, 0, 1],
      [0, 0, 0],
      [w, 0, 0],
      [0, m, 1],
      [0, m, 0],
      [w, m, 0],
      [0, h, 1]
    ]; // alto, alto sx, alto dx, mezzo, basso sx, basso dx, basso
    segmenti.forEach(([a, b, steso], i) => {
      const su = (acceso >> i) & 1;
      c.fillStyle = su ? colore : 'rgba(255,255,255,.055)';
      c.shadowBlur = su ? 18 : 0;
      c.shadowColor = colore;
      c.beginPath();
      const l = (steso ? w : m) - s * 0.5,
        p = (u, v) => (steso ? [x + a + s * 0.25 + u, y + b + v] : [x + a + v, y + b + s * 0.25 + u]);
      [
        [0, 0],
        [s / 2, -s / 2],
        [l - s / 2, -s / 2],
        [l, 0],
        [l - s / 2, s / 2],
        [s / 2, s / 2]
      ].forEach(([u, v], j) => c[j ? 'lineTo' : 'moveTo'](...p(u, v)));
      c.fill();
    });
    c.shadowBlur = 0;
  }

  // ---------- stato dal server ----------
  let snaps = [], // ultimi messaggi {t (ora del server in s), g}
    clockOff = 0,
    mySlot = -1,
    dentro = false, // seduto o in attesa del posto
    pending = -1, // posto chiesto, in attesa della risposta
    occupied = [],
    aim = null, // dove vuole andare il proprio piattello (campo)
    lastSend = 0,
    mossa = 0, // s da quando la mano ha cominciato il pezzo da mandare
    sentKey = '',
    watching = false,
    watchT = 0;
  const now = () => (Date.now() + clockOff) / 1000;
  function state(msg) {
    if (msg.no === 'occupato') {
      notice('Posto occupato', 'info');
      pending = -1;
      exit();
      return;
    }
    if (msg.premio) return notice('Hai vinto ' + msg.premio + ' gettoni: sono nel vassoio della macchinetta del cambio', 'info');
    if (!msg.game) return;
    clockOff = (msg.t || Date.now()) - Date.now();
    const g = unpack(msg.game);
    const nuovo = { t: (msg.t || Date.now()) / 1000, g };
    occupied = msg.occupied || [];
    const was = mySlot;
    // un messaggio partito prima dell'uscita e arrivato dopo non rimette seduti (restava il punteggio sullo schermo)
    mySlot = dentro ? msg.slot : -1;
    if (mySlot >= 0) pending = -1;
    scelta = !!msg.scelta;
    next = msg.next || g.target;
    if (was < 0 && mySlot >= 0) {
      aim = { ...g.m[mySlot] };
      Object.assign(mio, aim);
      fatto = adesso();
    }
    if (mySlot >= 0) {
      // il disco non salta quando il server corregge la previsione: la differenza si riassorbe in un attimo
      const ora = adesso(),
        prima = snaps.length && snaps.at(-1).g.phase === g.phase && was >= 0 ? prevedi(ora) : null;
      snaps.push(nuovo);
      da = ant.arrivato(msg, ora);
      if (prima) {
        const dopo = prevedi(ora);
        errore.x += prima.x - dopo.x;
        errore.y += prima.y - dopo.y;
        if (Math.hypot(errore.x, errore.y) > 0.7) errore = { x: 0, y: 0 };
      } else errore = { x: 0, y: 0 };
    } else snaps.push(nuovo);
    if (snaps.length > 6) snaps.shift();
    drawBoard(g, occupied);
    for (const e of msg.ev || []) {
      if ((e.e === 'rail' || (e.e === 'hit' && e.s === mySlot)) && mySlot >= 0 && ant.giaSentito(e.e)) continue;
      if (e.e === 'goal') segnato(e.s, g);
      else colpo(e, g.puck);
    }
    buttons();
  }

  // ---------- colpi e gol: suono, cerchio, luci del tavolo, vibrazione ----------
  const fx = creaEffetti(root, { y: TABLE.Z, largo: PUCK.r * 0.9, colore: '#e8202c' });
  // le strisce blu lungo le sponde: si ravvivano coi colpi e lampeggiano del colore di chi segna
  const strisce = [];
  root.traverse(o => {
    if (o.isMesh && o.material?.name === 'led_blu') strisce.push({ o, colore: o.material.emissive.clone(), forza: o.material.emissiveIntensity });
  });
  let botta = 0,
    festa = 0,
    segna = 0;
  const tintaGol = COLORS.map(c => new THREE.Color(c));
  function accendi(dt) {
    if (!botta && !festa) return;
    botta = botta < 0.01 ? 0 : botta * Math.exp(-dt * 7);
    festa = Math.max(0, festa - dt);
    const lampo = festa > 0 && Math.sin(festa * 26) > -0.2;
    for (const { o, colore, forza } of strisce) {
      o.material.emissive.copy(lampo ? tintaGol[segna] : colore);
      o.material.emissiveIntensity = forza * (festa > 0 ? (lampo ? 1.8 : 0.15) : 1 + botta * 1.2);
    }
  }
  function colpo(e, puck) {
    play(e);
    const p = e.p || 0;
    botta = Math.max(botta, p);
    if (p > 0.12) fx.colpo(puck.x, -puck.y, p, e.e === 'hit' ? COLORS[e.s] || '#ffffff' : '#8fb4e8');
    if (e.e === 'hit' && e.s === mySlot && p > 0.1) vibra('impact', p > 0.5 ? 'medium' : 'light');
  }
  function segnato(chi, g) {
    segna = chi;
    festa = g.phase === 'end' ? 2.6 : 1.3;
    play({ e: 'goal' });
    fx.gol((chi ? -1 : 1) * TABLE.PX, 0, COLORS[chi]);
    if (mySlot < 0) return;
    const io = chi === mySlot;
    vibra('notification', io ? 'success' : 'warning');
    if (g.phase === 'end') {
      play({ e: io ? 'vinto' : 'perso' });
      tab.grida(io ? 'HAI VINTO!' : 'HAI PERSO', g.score[mySlot] + ' a ' + g.score[1 - mySlot], COLORS[chi], 2800);
    } else tab.grida('GOL!', io ? 'Punto tuo' : 'Punto ' + (occupied.length > 1 ? 'dell’altro' : 'del computer'), COLORS[chi], 1200);
  }

  // ---------- suoni (fatti al volo): plastica contro plastica, sponda di gomma, gol con la sirena, soffio dell'aria ----------
  let lontano = 0; // m dal tavolo: chi guarda sente più piano
  let scoppio = null;
  function play(e) {
    const ctx = audio();
    if (!ctx) return;
    const t = ctx.currentTime,
      p = Math.max(0.08, Math.min(1, e.p || 0.5)),
      vol = seated() ? 1 : Math.max(0.1, 1 - lontano / 9);
    if (!scoppio || scoppio.sampleRate !== ctx.sampleRate) {
      scoppio = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.4), ctx.sampleRate);
      const d = scoppio.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const via = (src, nodo, g, quanto, dur, dopo) => {
      g.gain.setValueAtTime(quanto * vol, t + dopo);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dopo + dur);
      nodo.connect(g).connect(ctx.destination);
      src.start(t + dopo);
      src.stop(t + dopo + dur + 0.02);
      src.onended = () => g.disconnect();
    };
    const rumore = (dur, f, q, quanto, dopo = 0) => {
      const src = ctx.createBufferSource(),
        bp = ctx.createBiquadFilter();
      src.buffer = scoppio;
      src.playbackRate.value = 0.9 + Math.random() * 0.2;
      bp.type = 'bandpass';
      bp.frequency.value = f;
      bp.Q.value = q;
      via(src, src.connect(bp), ctx.createGain(), quanto, dur, dopo);
    };
    const nota = (f, dur, quanto, dopo = 0, tipo = 'triangle', fine = f) => {
      const o = ctx.createOscillator();
      o.type = tipo;
      o.frequency.setValueAtTime(f, t + dopo);
      o.frequency.exponentialRampToValueAtTime(fine, t + dopo + dur);
      via(o, o, ctx.createGain(), quanto, dur, dopo);
    };
    if (e.e === 'hit') {
      rumore(0.045, 2600 + 1500 * p, 2.2, 0.75 * p);
      nota(1150 + 500 * p + Math.random() * 90, 0.06, 0.2 * p, 0, 'triangle', 800);
      nota(230, 0.07, 0.24 * p * p, 0, 'sine', 120);
    } else if (e.e === 'rail') {
      rumore(0.07, 850 + 500 * p, 1.6, 0.6 * p);
      nota(310 + 80 * p, 0.09, 0.2 * p, 0, 'sine', 170);
    } else if (e.e === 'goal') {
      rumore(0.12, 1500, 1.4, 0.6);
      rumore(0.3, 260, 1.1, 0.9, 0.07);
      for (const [i, f] of [523, 659, 784].entries()) nota(f, 0.24, 0.09, 0.2 + i * 0.11, 'square');
      nota(1046, 0.5, 0.08, 0.53, 'square');
    } else if (e.e === 'vinto')
      for (const [i, f] of [523, 659, 784, 1046, 784, 1046, 1318].entries())
        nota(f, 0.26, 0.09, 0.9 + i * 0.13, 'square');
    else if (e.e === 'perso') for (const [i, f] of [440, 392, 330, 262].entries()) nota(f, 0.3, 0.08, 0.9 + i * 0.2);
  }
  // il soffio del cuscino d'aria, solo per chi gioca
  let soffio = null;
  function aria() {
    const ctx = seated() && last()?.g.phase !== 'end' ? audio() : null;
    if (ctx && !soffio && scoppio) {
      const src = ctx.createBufferSource(),
        f = ctx.createBiquadFilter(),
        g = ctx.createGain();
      src.buffer = scoppio;
      src.loop = true;
      f.type = 'lowpass';
      f.frequency.value = 520;
      g.gain.value = 0.014;
      src.connect(f).connect(g).connect(ctx.destination);
      src.start();
      soffio = { src, g };
    } else if (!ctx && soffio) {
      soffio.src.stop();
      soffio.g.disconnect();
      soffio = null;
    }
  }

  // ---------- comandi: il piattello segue il dito o il mouse sul piano, o le frecce ----------
  const ray = new THREE.Raycaster(),
    ndc = new THREE.Vector2(),
    plane = new THREE.Plane(),
    hitP = new THREE.Vector3();
  const tela = el?.querySelector('.l3d-gl canvas');
  const seated = () => mySlot >= 0 || pending >= 0;
  const side = () => (mySlot >= 0 ? mySlot : pending);
  function toField(world) {
    const p = root.worldToLocal(world.clone());
    return { x: p.x, y: -p.z };
  }
  function clampAim(a) {
    const b = malletBox(side());
    a.x = Math.max(b.x0, Math.min(b.x1, a.x));
    a.y = Math.max(-b.y, Math.min(b.y, a.y));
    return a;
  }
  // Il mouse porta il piattello dov'è lui sul piano; la sensibilità allarga o stringe i movimenti attorno alla propria
  // porta (100%: esattamente sotto il mouse). Col dito il piattello sta un po' più su, così non resta coperto.
  const SU = new THREE.Vector3(0, 1, 0);
  function pointer(e) {
    if (!seated() || !camera || e.target?.tagName !== 'CANVAS') return;
    const r = e.target.getBoundingClientRect(),
      dito = e.pointerType === 'touch' ? 40 : 0;
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - dito - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    plane.setFromNormalAndCoplanarPoint(SU, root.localToWorld(new THREE.Vector3(0, TABLE.Z + 0.02, 0)));
    if (!ray.ray.intersectPlane(plane, hitP)) return;
    const p = toField(hitP),
      casa = (side() ? 1 : -1) * (TABLE.PX - 0.18),
      k = sens.valore('mano');
    aim = clampAim({ x: casa + (p.x - casa) * k, y: p.y * k });
  }
  addEventListener('pointermove', pointer);
  addEventListener('pointerdown', pointer);
  const keys = new Set();
  addEventListener('keydown', e => {
    if (!seated()) return;
    if (/^(Arrow|Key[WASD])/.test(e.code)) keys.add(e.code);
    if (e.key === '+' || e.key === '-') sens.passo('mano', e.key === '+' ? 0.1 : -0.1);
    if ((e.code === 'Space' || e.code === 'Enter') && last()?.g.phase === 'end') send({ type: 'airhockey', action: 'again' });
  });
  addEventListener('keyup', e => keys.delete(e.code));

  // ---------- tasti e scritte ----------
  // in alto il punteggio (effetti-tavolo.js); nella Plancia (plancia.js, docs/tasti.md) la scelta dei gol, finché la
  // partita non è cominciata davvero, e «Di nuovo», l'azione oro in fondo
  const tab = creaTabellone(el);
  const sens = creaSensibilita(el, {
    voci: [{ id: 'mano', nome: 'Sensibilità', chiave: 'airhockey.sensibilita' }],
    avviso: t => notice(t, 'info')
  });
  let scelta = false,
    next = TARGET;
  const gol = document.createElement('div');
  gol.className = 'l3d-scelte';
  gol.hidden = true;
  const dice = Object.assign(document.createElement('span'), { className: 'l3d-stato', textContent: 'Si arriva a' });
  dice.style.order = '-1';
  gol.append(dice);
  const quanti = TARGETS.map(n => {
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: String(n) });
    b.setAttribute('aria-label', 'Si vince a ' + n + ' gol');
    b.onclick = () => {
      send({ type: 'airhockey', action: 'target', target: n });
      try {
        localStorage.setItem('airhockey.gol', String(n));
      } catch {}
    };
    gol.append(b);
    return b;
  });
  const again = document.createElement('button');
  again.hidden = true;
  again.className = 'l3d-oro';
  again.style.order = '4';
  again.textContent = 'Di nuovo' + (touch ? '' : ' (Spazio)');
  targhette(again);
  again.onclick = () => send({ type: 'airhockey', action: 'again' });
  dock?.append(gol, again);
  const last = () => snaps[snaps.length - 1];
  function buttons() {
    const g = last()?.g,
      qui = seated() && !!g;
    tab.mostra(qui);
    sens.mostra(seated());
    again.hidden = !qui || g.phase !== 'end';
    gol.hidden = !qui || !scelta;
    if (!qui) return;
    quanti.forEach((b, i) => {
      b.classList.toggle('scelto', TARGETS[i] === next);
      b.setAttribute('aria-pressed', String(TARGETS[i] === next));
    });
    const s = side(),
      due = occupied.includes(1 - s),
      nomi = [0, 1].map(i => (i === s ? 'Tu' : due ? NAMES[i] : 'Computer'));
    tab.scrivi(
      nomi,
      g.score,
      g.phase === 'end'
        ? g.winner === s
          ? 'Hai vinto!'
          : 'Hai perso'
        : 'Si vince a ' + g.target + (due ? ' · chi vince prende 5 gettoni' : ' · allenamento col computer, senza premio')
    );
  }

  // ---------- animazione ----------
  const place = (o, x, y, z = TABLE.Z) => o?.position.set(x, z, -y);
  // Il disco di chi gioca (anticipo.js): dall'ultimo messaggio si rifà la stessa fisica del server fino ad adesso, coi
  // propri movimenti che lui non ha ancora visto; così il colpo si vede quando il piattello tocca il disco. Nella metà
  // dell'altro si mostra invece un po' indietro, dove il suo piattello è già arrivato.
  const ant = creaAnticipo();
  const PASSO = 1 / 120;
  let da = 0, // a che momento di qui corrisponde l'ultimo messaggio
    fatto = 0, // fin dove i suoni previsti si sono già sentiti
    vicino = 1, // 1: il disco è dalla mia parte
    errore = { x: 0, y: 0 };
  const mio = { x: 0, y: 0, v: 0 }; // il mio piattello disegnato: insegue il dito come fa sul server
  function prevedi(ora, suoni = false) {
    const top = last(),
      g = {
        ...top.g,
        puck: { ...top.g.puck },
        m: top.g.m.map(m => ({ ...m, vx: 0, vy: 0, tx: m.x, ty: m.y, vmax: MALLET.vmax })),
        score: [...top.g.score],
        wait: 9,
        still: 0,
        events: []
      };
    if (g.phase !== 'play') return g.puck;
    const c = ant.comandi;
    let i = c.findLastIndex(x => x.c <= da);
    if (i >= 0) mano(g, mySlot, c[i].x, c[i].y, c[i].d / 1000);
    const vista = ora - ant.anticipo * (1 - vicino);
    let qui = null;
    for (let t = da; t < ora - 1e-4; ) {
      const h = Math.min(PASSO, ora - t);
      while (c[i + 1] && c[i + 1].c <= t) mano(g, mySlot, c[++i].x, c[i].y, c[i].d / 1000);
      if (!c[i + 1] && aim && t > ora - PASSO * 2) mano(g, mySlot, aim.x, aim.y);
      if (g.phase === 'play') step(g, h);
      t += h;
      if (!qui && t >= vista) qui = { x: g.puck.x, y: g.puck.y };
      for (const e of g.events.splice(0))
        if (suoni && t > fatto && (e.e === 'rail' || (e.e === 'hit' && e.side === mySlot)))
          if (ant.previsto(e.e, ora)) colpo({ e: e.e, p: e.power, s: e.side }, g.puck);
    }
    if (suoni) fatto = ora;
    return { ...(qui || g.puck), dopo: g.puck };
  }
  function between(t) {
    if (!snaps.length) return null;
    let a = snaps[0],
      b = snaps[snaps.length - 1];
    for (let i = 0; i < snaps.length - 1; i++)
      if (snaps[i].t <= t && snaps[i + 1].t >= t) {
        a = snaps[i];
        b = snaps[i + 1];
        break;
      }
    const k = b.t > a.t ? Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))) : 1;
    const mix = (u, v) => u + (v - u) * k;
    return {
      puck: { x: mix(a.g.puck.x, b.g.puck.x), y: mix(a.g.puck.y, b.g.puck.y) },
      m: [0, 1].map(i => ({ x: mix(a.g.m[i].x, b.g.m[i].x), y: mix(a.g.m[i].y, b.g.m[i].y) })),
      phase: b.g.phase
    };
  }
  function update(dt, pos) {
    // chi è vicino al tavolo riceve la partita (watch ogni 3 secondi), chi va via smette
    lontano = pos ? Math.hypot(pos.x - root.position.x, pos.z - root.position.z) : 0;
    const near = seated() || (pos && lontano < 9);
    watchT -= dt;
    if (near && watchT <= 0) {
      watchT = 3;
      watching = true;
      send({ type: 'airhockey', action: 'watch' });
    } else if (!near && watching) {
      watching = false;
      send({ type: 'airhockey', action: 'unwatch' });
      snaps = [];
    }
    // frecce o WASD: il piattello si muove a 2,5 m/s (dal punto di vista di chi gioca: avanti verso l'altra porta)
    if (seated() && keys.size && aim) {
      const fwd = side() === 0 ? 1 : -1,
        v = 2.5 * dt,
        k = c => keys.has(c);
      aim.x += fwd * v * ((k('ArrowUp') || k('KeyW') ? 1 : 0) - (k('ArrowDown') || k('KeyS') ? 1 : 0));
      aim.y += fwd * v * ((k('ArrowLeft') || k('KeyA') ? 1 : 0) - (k('ArrowRight') || k('KeyD') ? 1 : 0));
      clampAim(aim);
    }
    // il proprio piattello al server
    lastSend -= dt;
    mossa += dt;
    if (lastSend < -0.03) mossa = dt; // era ferma: conta solo l'ultimo fotogramma
    if (mySlot >= 0 && aim && lastSend <= 0) {
      const key = Math.round(aim.x * 500) + ',' + Math.round(aim.y * 500);
      if (key !== sentKey || lastSend < -RIPETI) {
        sentKey = key;
        lastSend = SEND_EVERY;
        const x = Math.round(aim.x * 1000) / 1000,
          y = Math.round(aim.y * 1000) / 1000,
          d = Math.round(1000 * Math.min(0.05, mossa || dt)); // in quanto tempo la mano ha fatto questo pezzo
        mossa = 0;
        send({ type: 'airhockey', action: 'input', x, y, d, n: ant.manda({ x, y, d }) });
      }
    }
    fx.update(dt);
    if (!snaps.length) return aria();
    const top = last(),
      ora = adesso();
    let px, py;
    if (mySlot >= 0) {
      const s = mySlot ? 1 : -1,
        p = prevedi(ora, true);
      vicino += ((p.dopo && s * p.dopo.x < -0.12 ? 0 : 1) - vicino) * (1 - Math.exp(-dt * 10));
      const cala = Math.exp(-dt * 20);
      errore.x *= cala;
      errore.y *= cala;
      px = p.x + errore.x;
      py = p.y + errore.y;
      if (top.g.phase === 'play') py = Math.max(-TABLE.PY + PUCK.r, Math.min(TABLE.PY - PUCK.r, py));
      const other = between(now() - 0.05),
        o = 1 - mySlot;
      if (other) place(mallets[o], other.m[o].x, other.m[o].y);
      // il mio piattello insegue il dito in 2 centesimi di secondo, come sul server
      const m = aim || top.g.m[mySlot],
        k = 1 - Math.exp(-dt / 0.012);
      mio.x += (m.x - mio.x) * k;
      mio.y += (m.y - mio.y) * k;
      place(mallets[mySlot], mio.x, mio.y);
      // mai uno dentro l'altro
      const dx = px - mio.x,
        dy = py - mio.y,
        d = Math.hypot(dx, dy),
        R = PUCK.r + MALLET.r;
      if (top.g.phase === 'play' && d < R && d > 1e-6) {
        px = mio.x + (dx / d) * R;
        py = mio.y + (dy / d) * R;
      }
    } else {
      const v = between(now() - BEHIND);
      if (!v) return;
      px = v.puck.x;
      py = v.puck.y;
      for (const i of [0, 1]) place(mallets[i], v.m[i].x, v.m[i].y);
    }
    place(disco, px, py, TABLE.Z + 0.0004);
    if (disco) disco.visible = Math.abs(px) < TABLE.PX + 0.05;
    if (top.g.phase === 'play') fx.segui(px, -py);
    else fx.segui(null);
    accendi(dt);
    aria();
  }

  // ---------- posti (per le macchinette) e visuale ----------
  const seatCtl = [0, 1].map(i => ({
    root,
    airhockey: true,
    seat: i,
    enter() {
      pending = i;
      dentro = true;
      aim = { x: (i ? 1 : -1) * (TABLE.PX - 0.18), y: 0 };
      let target = TARGET;
      try {
        target = Number(localStorage.getItem('airhockey.gol')) || TARGET;
      } catch {}
      ant.azzera();
      errore = { x: 0, y: 0 };
      Object.assign(mio, aim);
      el.dataset.gioco = 'airhockey'; // per il «?» (sedute.js)
      senzaArco(true);
      if (tela && !touch) tela.style.cursor = 'none'; // si guarda il piattello, non la freccia
      send({ type: 'airhockey', action: 'join', slot: i, target });
      notice(touch ? 'Muovi il dito sul tavolo' : 'Muovi il mouse sul tavolo (o le frecce)', 'info');
      buttons();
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
  }));
  function leave() {
    if (seated()) send({ type: 'airhockey', action: 'leave' });
    if (seated()) delete el.dataset.gioco;
    senzaArco(false);
    if (tela) tela.style.cursor = '';
    mySlot = pending = -1;
    dentro = false;
    aim = null;
    keys.clear();
    buttons();
  }
  // Da seduti l'arco col segnapunti non si disegna (il punteggio è in alto sullo schermo): starebbe davanti al campo, e
  // così si può guardare il tavolo più dall'alto. Agli altri non cambia niente. Il modello resta com'è (le luci
  // calcolate riconoscono i pezzi dalla forma): si toglie solo dall'elenco delle facce, finché si gioca.
  let tolti = [];
  function senzaArco(si) {
    for (const { o, intera, ridotta } of tolti) if (o.geometry === ridotta) o.geometry = intera;
    for (const n of ['schermo_a', 'schermo_b']) if (part(n)) part(n).visible = !si;
    for (const { ridotta } of tolti) ridotta.dispose();
    tolti = [];
    if (!si) return;
    root.updateMatrixWorld(true);
    const inv = root.matrixWorld.clone().invert(),
      v = new THREE.Vector3(),
      m = new THREE.Matrix4();
    part('tavolo')?.traverse(o => {
      if (!o.isMesh || !o.geometry.index) return;
      m.multiplyMatrices(inv, o.matrixWorld);
      const g = o.geometry,
        pos = g.attributes.position,
        alto = i => v.fromBufferAttribute(pos, i).applyMatrix4(m).y > TABLE.Z + 0.14,
        tieni = [];
      for (let i = 0; i < g.index.count; i += 3) {
        const f = [0, 1, 2].map(j => g.index.getX(i + j));
        if (!f.some(alto)) tieni.push(...f);
      }
      if (tieni.length === g.index.count) return;
      const ridotta = new THREE.BufferGeometry();
      for (const k in g.attributes) ridotta.setAttribute(k, g.attributes[k]);
      ridotta.setIndex(tieni);
      tolti.push({ o, intera: g, ridotta });
      o.geometry = ridotta;
    });
  }
  // Da dietro la propria porta, dall'alto. La distanza si calcola: tutto il tavolo nello schermo, sotto il punteggio e
  // sopra i tasti, con qualunque finestra (più in alto quando è stretta).
  const eye = new THREE.Vector3(),
    look = new THREE.Vector3(),
    prova = new THREE.PerspectiveCamera(),
    punto = new THREE.Vector3();
  let misura = '';
  function view(i) {
    const w = innerWidth,
      h = innerHeight,
      s = i ? 1 : -1,
      chi = [i, w, h, camera?.fov, root.position.x, root.position.z].join();
    if (chi === misura) return { eye, look };
    misura = chi;
    const aspetto = w / h,
      gradi = THREE.MathUtils.clamp(64 - (aspetto - 0.5) * 14, 48, 64),
      a = THREE.MathUtils.degToRad(gradi);
    prova.fov = camera?.fov || 60;
    prova.aspect = aspetto;
    prova.updateProjectionMatrix();
    const su = Math.min(0.24, (touch ? 70 : 122) / h),
      giu = Math.min(0.16, 66 / h);
    let dist = 2.5,
      cx = 0;
    for (let k = 0; k < 40; k++) {
      prova.position.set(s * (cx + dist * Math.cos(a)), TABLE.Z + dist * Math.sin(a), 0);
      prova.lookAt(s * cx, TABLE.Z, 0);
      prova.updateMatrixWorld();
      let x1 = 0,
        y0 = 9,
        y1 = -9;
      for (const ax of [-1.07, 1.07]) {
        punto.set(ax, TABLE.Z + 0.06, 0.57).project(prova);
        x1 = Math.max(x1, Math.abs(punto.x));
        y0 = Math.min(y0, punto.y);
        y1 = Math.max(y1, punto.y);
      }
      dist *= Math.max(x1 / 0.97, (y1 - y0) / 2 / (1 - su - giu)) ** 0.6;
      // il tavolo al centro dello spazio libero (in su sullo schermo = guardare più vicino a sé)
      cx += (giu - su - (y0 + y1) / 2) * 0.25 * dist;
    }
    eye.copy(root.localToWorld(prova.position.clone()));
    look.copy(root.localToWorld(new THREE.Vector3(s * cx, TABLE.Z, 0)));
    return { eye, look };
  }
  return { root, seat: i => seatCtl[i], update, state, view, leave, mySlot: () => mySlot, MALLET };
}
