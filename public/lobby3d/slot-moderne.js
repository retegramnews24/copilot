// Slot moderne della sala giochi (docs/slot.md, «Slot moderne»): Golden Pitstop (doppio schermo da bar), Mappa del
// Deserto (schermo verticale) e Forziere del Capitano (schermo curvo), accanto alle tre slot classiche. Regole in
// ../slot-moderne-rules.js; il giro lo fa il server (club-wallet.js, messaggio wallet-slot), qui si vedono i rulli
// sullo schermo, le linee vinte, i giri gratis e le monete che cadono nella vaschetta.
// Modello: blender/slot-moderne.blend → models/slot-moderne.glb (tre vuoti slot_<nome> all'origine, davanti +z).
// createModernSlots(gltf, {sound, audio, pay}) restituisce {root, machines: {pitstop, deserto, forziere},
// jackpot({nome: BTN}), update(dt)}. Ogni macchina ha gli stessi comandi delle slot classiche (slot.js), così le
// macchinette della Lobby la usano allo stesso modo, più bets (le puntate), freeLeft() (giri gratis che restano),
// pullKey() e isPull(k) per la posa.
import * as THREE from 'three';
import {
  MODERN_MACHINES,
  MODERN_NAMES,
  MODERN_BETS,
  MODERN_JACKPOT_START,
  STRIPS,
  LINES,
  PAY,
  SCATTER,
  SPECIAL,
  TOP,
  FREE_SPINS,
  BONUS,
  TRACK,
  TRACK_FINISH,
  WHEEL,
  bonusPlay,
  modernWin
} from '../slot-moderne-rules.js?v=c0bc017803';
import { THEMES, LAYOUT, canvasTexture, fitFont, rr, tile } from './slot-moderne-disegni.js?v=19d053f975';

// da centro a centro: larghe 70 cm (coi led), 10 cm tra una e l'altra come le slot classiche
export const MODERN_SPACING = 0.8;
const ROWS = 3;
const MOUTH = new THREE.Vector3(0, 0.53, 0.33); // bocca da cui escono le monete
const TRAY = { x: 0.15, z0: 0.325, z1: 0.39, y: 0.452 }; // fondo della vaschetta
const MAX_IN_TRAY = 50;

// ---------- suoni sintetizzati (brevi) ----------
function modernSounds(audio) {
  const tone = (ac, t, f, d, l, type = 'square') => {
    const o = ac.createOscillator(),
      g = ac.createGain();
    o.type = type;
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(l, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + d + 0.02);
  };
  return {
    play(name, k = 0) {
      const ac = audio();
      if (!ac) return;
      const t = ac.currentTime;
      if (name === 'gira') {
        tone(ac, t, 520, 0.08, 0.05);
        tone(ac, t + 0.06, 780, 0.1, 0.05);
      } else if (name === 'stop') tone(ac, t, 180 + k * 30, 0.09, 0.06, 'triangle');
      else if (name === 'attesa') tone(ac, t, 300 + k * 60, 0.18, 0.04, 'sawtooth');
      else if (name === 'vinci')
        [0, 4, 7, 12].forEach((s, i) => tone(ac, t + i * 0.07, 523 * 2 ** (s / 12), 0.14, 0.05));
      else if (name === 'speciale')
        [0, 7, 12, 19].forEach((s, i) => tone(ac, t + i * 0.09, 392 * 2 ** (s / 12), 0.2, 0.05, 'triangle'));
      else if (name === 'gratis')
        [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => tone(ac, t + i * 0.08, 440 * 2 ** (s / 12), 0.18, 0.05));
      else if (name === 'tasto') tone(ac, t, 900, 0.04, 0.03);
    }
  };
}

const b36 = n => Number(n).toString(36);
const ease = t => t * t * (3 - 2 * t);
// Il giro nella posa di chi gioca (use.k, server/club/club-machines.js: al massimo 12 lettere e numeri):
// «p5» leva con puntata 5 (pa = 10, pf = giro gratis), risultato non ancora arrivato; «m5abcde4z09» = giro pagato
// (f = giro gratis), puntata in base 36, dove si fermano i 5 rulli (base 36), simbolo che si allarga (z = nessuno),
// giri gratis che restano (1 cifra in base 36, al massimo 35), e se c'è il minigioco il suo seme (3 cifre in base 36).
// Chi guarda vede gli stessi rulli, le stesse linee e lo stesso minigioco.
const encode = s =>
  (s.free ? 'f' : 'm') +
  b36(s.bet) +
  s.r.map(b36).join('') +
  (s.sym >= 0 ? b36(s.sym) : 'z') +
  b36(Math.min(35, s.giri | 0)) +
  (s.bonus >= 0 ? b36(s.bonus).padStart(3, '0') : '');
function decodeFor(machine, k) {
  const m = /^([mf])([0-9a-z])([0-9a-z]{5})([0-9z])([0-9a-z])([0-9a-z]{3})?$/.exec(String(k || ''));
  if (!m) return null;
  const bet = parseInt(m[2], 36),
    r = [...m[3]].map(c => parseInt(c, 36));
  if (!MODERN_BETS.includes(bet) || r.some((x, i) => !(x < STRIPS[i].length))) return null;
  const sym = m[4] === 'z' ? -1 : Number(m[4]),
    free = m[1] === 'f',
    bonus = m[6] ? parseInt(m[6], 36) : -1;
  const w = modernWin(r, free ? sym : -1),
    bonusWin = bonus >= 0 ? bonusPlay(machine, bonus).total * bet : 0;
  return {
    bet,
    r,
    free,
    sym,
    bonus,
    bonusWin,
    giri: parseInt(m[5], 36),
    gettoni: w.total * bet + bonusWin,
    btn: 0,
    watched: true,
    combo: w.jackpot ? 'jackpot' : bonus >= 0 ? 'bonus' : w.free ? 'gratis' : ''
  };
}
const isPull = k => /^p[0-9a-z]$/.test(String(k || ''));

export function createModernSlots(gltf, { sound = () => {}, audio = () => null, pay = () => false } = {}) {
  const root = new THREE.Group();
  const coinMat = new THREE.MeshStandardMaterial({ color: '#d8a64a', metalness: 1, roughness: 0.3 });
  const coinGeo = new THREE.CylinderGeometry(0.0175, 0.0175, 0.003, 20);
  const btnMat = new THREE.MeshStandardMaterial({ color: '#f2c14a', metalness: 1, roughness: 0.22 });
  const btnGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.0035, 24);
  const machines = {};
  MODERN_MACHINES.forEach((name, idx) => {
    const src = gltf.scene.getObjectByName('slot_' + name);
    if (!src) return;
    const m = makeMachine(name, src.clone(true));
    // in fila: la prima accanto alla slot rossa (verso -x guardandole, che nella Lobby è verso il quadro)
    m.root.position.set(-idx * MODERN_SPACING, 0, 0);
    root.add(m.root);
    machines[name] = m;
  });

  function makeMachine(name, group) {
    const T = THEMES[name],
      LY = LAYOUT[name];
    const sfx = modernSounds(audio);
    group.position.set(0, 0, 0);
    const parts = {};
    group.traverse(o => {
      const base = o.name.replace(new RegExp('_' + name + '$'), '');
      if (o !== group && !parts[base]) parts[base] = o;
      if (!o.isMesh) return;
      o.castShadow = o.receiveShadow = true;
      o.material = Array.isArray(o.material) ? o.material.map(x => x.clone()) : o.material.clone();
    });
    const noRay = o => o?.traverse(x => (x.raycast = () => {}));
    const setFace = (obj, tex) =>
      obj?.traverse(o => {
        if (o.isMesh) o.material = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
      });
    // led: si accendono di più mentre gira e lampeggiano alla vincita
    const ledMats = [];
    parts.led?.traverse(o => o.isMesh && ledMats.push(o.material));
    ledMats.forEach(m => (m.toneMapped = false));

    let jackpot = MODERN_JACKPOT_START,
      state = 'scegli',
      bet = 1,
      wallet = null,
      spin = null,
      clock = 0,
      free = { n: 0, sym: -1, bet: 1 }, // giri gratis che restano (dal portafoglio o dall'ultimo giro)
      shownWin = null, // l'ultima vincita, per lo schermo
      intro = 0; // tempo della scritta «giri gratis»
    // dove sono fermi i rulli (indice della riga in alto sulla striscia)
    const pos = STRIPS.map((s, i) => (MODERN_MACHINES.indexOf(name) * 7 + i * 5) % s.length);

    // ---------- schermo dei rulli ----------
    const screenTex = canvasTexture(LY.W, LY.H);
    setFace(parts.schermo, screenTex);
    noRay(parts.schermo);
    const topTex = parts.schermo_alto ? canvasTexture(640, 480) : null;
    if (topTex) {
      setFace(parts.schermo_alto, topTex);
      noRay(parts.schermo_alto);
    }
    const signTex = canvasTexture(768, name === 'pitstop' ? 274 : name === 'deserto' ? 212 : 186);
    setFace(parts.insegna, signTex);
    const panelTex = canvasTexture(512, 296);
    setFace(parts.pannello, panelTex);

    function background(g, x, y, w, h) {
      const l = g.createLinearGradient(0, y, 0, y + h);
      l.addColorStop(0, T.bg[0]);
      l.addColorStop(1, T.bg[1]);
      g.fillStyle = l;
      g.fillRect(x, y, w, h);
    }
    function title(g, x, y, w, h, big = true) {
      background(g, x, y, w, h);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const n = MODERN_NAMES[name].toUpperCase();
      fitFont(g, n, w - 40, Math.round(h * (big ? 0.26 : 0.36)), T.font);
      g.lineWidth = 8;
      g.strokeStyle = '#000';
      g.strokeText(n, x + w / 2, y + h * 0.27);
      const l = g.createLinearGradient(0, y + h * 0.12, 0, y + h * 0.42);
      l.addColorStop(0, '#fffbe0');
      l.addColorStop(1, T.accent);
      g.fillStyle = l;
      g.fillText(n, x + w / 2, y + h * 0.27);
      g.fillStyle = T.frame;
      fitFont(g, 'JACKPOT', w - 40, Math.round(h * 0.13), T.font);
      g.fillText('JACKPOT', x + w / 2, y + h * 0.53);
      const jp = jackpot + ' BTN',
        blink = spin?.done && spin.res.btn && Math.floor(clock * 5) % 2;
      g.fillStyle = blink ? '#ffffff' : '#ffe27a';
      fitFont(g, jp, w - 80, Math.round(h * 0.25), T.font);
      g.strokeText(jp, x + w / 2, y + h * 0.77);
      g.fillText(jp, x + w / 2, y + h * 0.77);
      // i simboli del jackpot ai lati
      const s = Math.min(h * 0.17, w * 0.1);
      g.drawImage(tile(name, TOP), x + s * 0.3, y + h * 0.77 - s, s * 2, s * 2);
      g.drawImage(tile(name, TOP), x + w - s * 2.3, y + h * 0.77 - s, s * 2, s * 2);
    }
    function drawReels(g) {
      const [x, y, w, h] = LY.reels,
        cw = w / 5,
        ch = h / ROWS;
      g.save();
      rr(g, x - 4, y - 4, w + 8, h + 8, 12);
      g.fillStyle = T.frame;
      g.fill();
      g.beginPath();
      g.rect(x, y, w, h);
      g.clip();
      for (let i = 0; i < 5; i++) {
        const rx = x + i * cw;
        const l = g.createLinearGradient(rx, 0, rx + cw, 0);
        l.addColorStop(0, '#d8d4c8');
        l.addColorStop(0.5, '#fffdf4');
        l.addColorStop(1, '#d8d4c8');
        g.fillStyle = l;
        g.fillRect(rx, y, cw - 2, h);
        const P = spin ? spin.reels[i].p : pos[i],
          L = STRIPS[i].length,
          top = Math.floor(P),
          frac = P - top;
        const blur = spin && spin.reels[i].phase === 'gira';
        // simbolo che si allarga: copre tutto il rullo
        const ex = spin?.done && spin.expand && spin.expand.reels.includes(i);
        for (let r = -1; r <= ROWS; r++) {
          const sym = STRIPS[i][(((top + r) % L) + L) % L],
            sy = y + (r - frac) * ch;
          if (sy > y + h || sy + ch < y) continue;
          if (blur) g.globalAlpha = 0.75;
          const s = Math.min(cw, ch) * 0.92;
          g.drawImage(tile(name, sym), rx + (cw - s) / 2, sy + (ch - s) / 2, s, s);
          g.globalAlpha = 1;
        }
        if (ex) {
          const u = Math.min(1, (spin.t - spin.done - 0.4) / 0.4);
          if (u > 0) {
            g.fillStyle = 'rgba(0,0,0,' + 0.75 * u + ')';
            g.fillRect(rx, y, cw - 2, h);
            const s = Math.min(cw * 1.1, h * u);
            g.drawImage(
              tile(name, spin.expand.sym),
              rx + (cw - s) / 2,
              y + (h - s * u * 2.6) / 2,
              s,
              s * u * 2.6
            );
          }
        }
      }
      // ombra sopra e sotto, come un rullo che gira
      for (const [y0, a, b] of [
        [y, 'rgba(0,0,0,0.45)', 'rgba(0,0,0,0)'],
        [y + h - ch * 0.35, 'rgba(0,0,0,0)', 'rgba(0,0,0,0.45)']
      ]) {
        const l = g.createLinearGradient(0, y0, 0, y0 + ch * 0.35);
        l.addColorStop(0, a);
        l.addColorStop(1, b);
        g.fillStyle = l;
        g.fillRect(x, y0, w, ch * 0.35);
      }
      // linea vinta: una alla volta, coi simboli cerchiati
      const lines = spin?.done ? spin.win.lines : [];
      if (lines.length && spin.t - spin.done > (spin.expand ? 1.0 : 0.15)) {
        const k = Math.floor((spin.t - spin.done) / 0.9) % lines.length,
          ln = lines[k],
          col = T.line[ln.line];
        g.strokeStyle = col;
        g.lineWidth = 6;
        g.shadowColor = col;
        g.shadowBlur = 12;
        g.beginPath();
        LINES[ln.line].forEach((row, i) => g.lineTo(x + (i + 0.5) * cw, y + (row + 0.5) * ch));
        g.stroke();
        g.shadowBlur = 0;
        g.lineWidth = 4;
        for (let i = 0; i < ln.n; i++) {
          rr(g, x + i * cw + 4, y + LINES[ln.line][i] * ch + 4, cw - 10, ch - 8, 10);
          g.stroke();
        }
      }
      // speciali in vista: cerchiati (3 o più = giri gratis)
      // speciali (3 o più = giri gratis) e bonus (3 = minigioco) in vista: cerchiati
      const ring =
        spin?.done && [spin.win.specials >= 3 && SPECIAL, spin.win.bonus && BONUS].filter(x => x !== false);
      if (ring?.length && Math.floor(clock * 4) % 2) {
        g.strokeStyle = '#ffffff';
        g.lineWidth = 5;
        const grid = spin.res.r.map((stop, i) =>
          [0, 1, 2].map(r => STRIPS[i][(stop + r) % STRIPS[i].length])
        );
        grid.forEach((col, i) =>
          col.forEach((s, r) => {
            if (!ring.includes(s)) return;
            rr(g, x + i * cw + 3, y + r * ch + 3, cw - 8, ch - 6, 12);
            g.stroke();
          })
        );
      }
      g.restore();
    }
    function infoText() {
      if (intro > 0) return [FREE_SPINS + ' GIRI GRATIS!', 'il simbolo si allarga'];
      if (spin && !spin.done)
        return free.n > 0 || spin.res?.free
          ? ['GIRO GRATIS', 'restano ' + Math.max(0, free.n)]
          : ['BUONA FORTUNA!', ''];
      if (spin?.done) {
        if (spin.res.btn || spin.win.jackpot)
          return ['JACKPOT!', spin.res.btn ? '+' + spin.res.btn + ' BTN' : ''];
        if (spin.res.gettoni)
          return [
            'VINCITA ' + spin.res.gettoni,
            spin.win.free ? '+' + FREE_SPINS + ' giri gratis' : 'gettoni nella vaschetta'
          ];
        if (spin.win.free) return ['+' + FREE_SPINS + ' GIRI GRATIS', ''];
      }
      if (free.n > 0) return ['GIRI GRATIS: ' + free.n, 'premi GIRA'];
      if (shownWin) return ['ULTIMA VINCITA ' + shownWin, 'PUNTA E GIRA'];
      return ['PUNTA E GIRA', '10 LINEE'];
    }
    function drawInfo(g, x, y, w, h) {
      background(g, x, y, w, h);
      g.fillStyle = T.frame;
      g.fillRect(x, y, w, 3);
      const [a, b] = infoText();
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const tall = h > 150;
      g.fillStyle = T.accent;
      fitFont(g, a, w - 30, tall ? 48 : 34, T.font);
      g.fillText(a, x + w / 2, y + (tall ? 42 : 24));
      g.fillStyle = T.text;
      fitFont(g, b, w - 30, tall ? 26 : 20, T.font);
      g.fillText(b, x + w / 2, y + (tall ? 82 : 50));
      const credit = wallet && Number.isInteger(wallet.btn) ? String(wallet.gettoni | 0) : '…',
        shownBet = free.n > 0 ? free.bet : bet;
      g.font = 'bold ' + (tall ? 22 : 18) + 'px Arial';
      g.textAlign = 'left';
      g.fillStyle = T.text;
      g.fillText('GETTONI ' + credit, x + 14, y + (tall ? 116 : 70));
      g.textAlign = 'right';
      g.fillText('PUNTATA ' + shownBet, x + w - 14, y + (tall ? 116 : 70));
      if (tall) drawPays(g, x, y + 136, w, h - 140);
    }
    // tabella delle vincite (volte la puntata)
    function drawPays(g, x, y, w, h) {
      const rows = [
        [TOP, 'JACKPOT · ' + PAY[TOP][4] + ' · ' + PAY[TOP][3]],
        [7, PAY[7][5] + ' · ' + PAY[7][4] + ' · ' + PAY[7][3]],
        [6, PAY[6][5] + ' · ' + PAY[6][4] + ' · ' + PAY[6][3]],
        [5, PAY[5][5] + ' · ' + PAY[5][4] + ' · ' + PAY[5][3]],
        [4, PAY[4][5] + ' · ' + PAY[4][4] + ' · ' + PAY[4][3]],
        [SPECIAL, SCATTER[5] + ' · ' + SCATTER[4] + ' · ' + SCATTER[3] + ' + GIRI'],
        [BONUS, '1 · 3 · 5 = MINIGIOCO']
      ];
      const rh = Math.min(40, (h - 30) / rows.length);
      g.textAlign = 'center';
      g.fillStyle = T.frame;
      g.font = 'bold 15px Arial';
      g.fillText('5 · 4 · 3 IN LINEA, × LA PUNTATA', x + w / 2, y + 8);
      rows.forEach(([s, t], i) => {
        const yy = y + 24 + i * rh;
        g.drawImage(tile(name, s), x + 30, yy, rh, rh);
        g.fillStyle = T.text;
        g.textAlign = 'left';
        fitFont(g, t, w - rh - 60, Math.round(rh * 0.5), 'Arial');
        g.fillText(t, x + 40 + rh, yy + rh / 2);
      });
      if (free.n > 0 && free.sym >= 0) {
        g.textAlign = 'center';
        g.fillStyle = T.accent;
        g.font = 'bold 16px Arial';
        g.fillText('SIMBOLO CHE SI ALLARGA', x + w / 2, y + h - 54);
        g.drawImage(tile(name, free.sym), x + w / 2 - 22, y + h - 44, 44, 44);
      }
    }
    function drawScreen() {
      const g = screenTex.userData.canvas.getContext('2d');
      g.fillStyle = '#000';
      g.fillRect(0, 0, LY.W, LY.H);
      if (LY.top) title(g, ...LY.top);
      if (spin?.game) {
        // il minigioco prende lo schermo dei rulli e delle scritte (sotto il titolo col jackpot)
        const y = LY.top ? LY.reels[1] - 8 : 0;
        drawGame(g, 0, y, LY.W, LY.H - y);
      } else {
        drawReels(g);
        drawInfo(g, ...LY.info);
      }
      if (intro > 0) banner(g, 0, LY.reels[1] + LY.reels[3] * 0.25, LY.W, LY.reels[3] * 0.5);
      screenTex.needsUpdate = true;
      if (topTex) {
        const t = topTex.userData.canvas.getContext('2d');
        title(t, 0, 0, 640, 300);
        background(t, 0, 300, 640, 180);
        if (intro > 0 || free.n > 0) {
          t.textAlign = 'center';
          t.fillStyle = T.accent;
          t.font = 'bold 34px ' + T.font;
          t.fillText(free.n > 0 ? 'GIRI GRATIS: ' + free.n : FREE_SPINS + ' GIRI GRATIS!', 320, 330);
          if (free.sym >= 0) t.drawImage(tile(name, free.sym), 260, 352, 120, 120);
        } else drawPays(t, 40, 300, 560, 180);
        topTex.needsUpdate = true;
      }
    }
    // ---------- minigiochi (docs/slot.md): il risultato è già deciso dal seme, qui si gioca e si vede ----------
    const VERB = { pista: 'TIRA IL SEMAFORO', vasi: 'APRI IL VASO', ruota: 'GIRA IL TIMONE' };
    function newGame(seed) {
      sfx.play('gratis');
      const play = bonusPlay(name, seed);
      return {
        play,
        kind: play.kind,
        t: 0,
        i: 0,
        sum: 0,
        phase: 'intro',
        idle: 0,
        busy: false,
        over: false,
        endIn: -1,
        note: '',
        // pista
        at: -1,
        hop: null,
        roll: 0,
        // vasi
        vases: Array(12).fill(null),
        cursor: 0,
        cursorT: 0,
        // ruota
        angle: 0,
        turn: null
      };
    }
    function gameStep() {
      const G = spin?.game;
      if (!G || G.over || G.phase !== 'gioco' || G.busy || G.endIn >= 0) return false;
      G.idle = 0;
      press('gira');
      const step = G.play.steps[G.i];
      if (G.kind === 'pista') {
        // l'auto salta di casella in casella fino a dove si ferma (col turbo anche le 3 dopo)
        const path = [];
        for (let c = G.at + 1; c <= step.at; c++) path.push(c);
        G.roll = step.roll;
        G.hop = { path, k: 0, t: 0, step };
        G.busy = true;
        sfx.play('tasto');
      } else if (G.kind === 'vasi') {
        const x = step;
        G.vases[G.cursor] = x;
        G.i++;
        if (x === 'scorpione') {
          sfx.play('attesa', 0);
          G.note = 'LO SCORPIONE!';
          // si scoprono gli altri vasi
          let r = 0;
          G.vases = G.vases.map(v => (v === null ? { rest: G.play.rest[r++] } : v));
          G.endIn = 2.4;
        } else {
          G.sum += x;
          sfx.play('vinci');
          G.note = '+' + x * spin.res.bet;
          const closed = G.vases.map((v, k) => (v === null ? k : -1)).filter(k => k >= 0);
          G.cursor = closed[0] ?? 0;
        }
      } else {
        // il timone gira 2,6 secondi e si ferma con lo spicchio giusto sotto la freccia
        const seg = (Math.PI * 2) / WHEEL.length,
          want = -step * seg;
        let to = G.angle + Math.PI * 2 * 3;
        to += (((want - to) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        G.turn = { from: G.angle, to, t: 0, k: step };
        G.busy = true;
        sfx.play('gira');
      }
      return true;
    }
    function gameUpdate(dt) {
      const G = spin.game;
      G.t += dt;
      if (G.phase === 'intro') {
        if (G.t > 1.8) G.phase = 'gioco';
        return;
      }
      if (G.endIn >= 0) {
        G.endIn -= dt;
        if (G.endIn < 0) G.over = true;
        return;
      }
      if (G.kind === 'pista' && G.hop) {
        const h = G.hop;
        h.t += dt;
        if (h.t > 0.16) {
          h.t = 0;
          h.k++;
          if (h.k <= h.path.length) G.at = h.path[h.k - 1];
          if (h.k >= h.path.length) {
            const st = h.step;
            G.hop = null;
            G.busy = false;
            G.i++;
            G.sum += st.prize;
            G.note =
              st.extra === 'traguardo'
                ? 'TRAGUARDO! +' + st.prize * spin.res.bet
                : st.extra === 'box'
                  ? 'BOX: UN TIRO IN PIÙ'
                  : (st.extra === 'turbo' ? 'TURBO! ' : '') + '+' + st.prize * spin.res.bet;
            sfx.play(st.prize ? 'vinci' : 'speciale');
            if (G.i >= G.play.steps.length) G.endIn = 2;
          } else sfx.play('stop', h.k % 5);
        }
      }
      if (G.kind === 'ruota' && G.turn) {
        const r = G.turn;
        r.t += dt;
        const u = Math.min(1, r.t / 2.6);
        G.angle = r.from + (r.to - r.from) * (1 - Math.pow(1 - u, 3));
        if (u >= 1) {
          G.turn = null;
          G.busy = false;
          G.i++;
          const v = WHEEL[r.k];
          if (v === 'ancora') {
            G.note = 'GIRA ANCORA!';
            sfx.play('speciale');
          } else {
            G.sum += v;
            G.note = '+' + v * spin.res.bet;
            sfx.play('gratis');
          }
          if (G.i >= G.play.steps.length) G.endIn = 2;
        }
      }
      if (G.kind === 'vasi' && G.endIn < 0) {
        // il cursore passa da un vaso chiuso all'altro: GIRA apre quello illuminato
        G.cursorT += dt;
        if (G.cursorT > 0.45) {
          G.cursorT = 0;
          const closed = G.vases.map((v, k) => (v === null ? k : -1)).filter(k => k >= 0);
          if (closed.length) G.cursor = closed[(closed.indexOf(G.cursor) + 1) % closed.length];
        }
      }
      // chi gioca ha 8 secondi per premere, poi va avanti da solo; chi guarda vede andare avanti da solo
      G.idle += dt;
      if (!G.busy && G.idle > (spin.watched ? 1.3 : 8)) gameStep();
    }
    function drawGame(g, x, y, w, h) {
      const G = spin.game,
        bet = spin.res.bet;
      background(g, x, y, w, h);
      g.fillStyle = T.frame;
      g.fillRect(x, y, w, 4);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = T.accent;
      fitFont(g, T.game, w - 40, Math.min(44, h * 0.08), T.font);
      g.fillText(T.game, x + w / 2, y + 34);
      if (G.phase === 'intro') {
        const s = Math.min(w, h) * 0.4;
        g.drawImage(tile(name, BONUS), x + (w - s) / 2, y + h * 0.22, s, s);
        g.fillStyle = T.text;
        fitFont(g, 'MINIGIOCO BONUS!', w - 40, 40, T.font);
        g.fillText('MINIGIOCO BONUS!', x + w / 2, y + h * 0.22 + s + 40);
        return;
      }
      const top = y + 64,
        bottom = y + h - 70,
        area = [x + 14, top, w - 28, bottom - top];
      if (G.kind === 'pista') drawTrack(g, G, ...area, bet);
      else if (G.kind === 'vasi') drawVases(g, G, ...area, bet);
      else drawWheel(g, G, ...area, bet);
      // in basso: quanto hai vinto e cosa premere
      g.fillStyle = 'rgba(0,0,0,0.5)';
      g.fillRect(x, bottom + 4, w, y + h - bottom - 4);
      g.fillStyle = T.accent;
      fitFont(g, 'VINTI ' + G.sum * bet + ' GETTONI', w / 2 - 20, 30, T.font);
      g.textAlign = 'left';
      g.fillText('VINTI ' + G.sum * bet + ' GETTONI', x + 16, bottom + 34);
      g.textAlign = 'right';
      g.fillStyle = T.text;
      const hint = G.over || G.endIn >= 0 ? 'FINE' : G.busy ? '' : 'GIRA: ' + VERB[G.kind];
      fitFont(g, hint, w / 2 - 20, 22, 'Arial');
      g.fillText(hint, x + w - 16, bottom + 34);
      if (G.note) {
        g.textAlign = 'center';
        g.fillStyle = '#ffffff';
        fitFont(g, G.note, w - 60, 40, T.font);
        g.lineWidth = 6;
        g.strokeStyle = '#000';
        g.strokeText(G.note, x + w / 2, top + (bottom - top) * 0.5);
        g.fillText(G.note, x + w / 2, top + (bottom - top) * 0.5);
      }
    }
    // la pista: caselle attorno al bordo (in senso orario dal basso a sinistra), il traguardo per ultimo
    function drawTrack(g, G, x, y, w, h, bet) {
      const N = TRACK.length + 1,
        cols = 7,
        rows = Math.ceil((N - 2 * cols) / 2) + 2,
        cw = w / cols,
        ch = h / rows;
      const cell = i => {
        // giro: in basso da sinistra a destra, su a destra, in alto da destra a sinistra, giù a sinistra
        const per = [];
        for (let c = 0; c < cols; c++) per.push([c, rows - 1]);
        for (let r = rows - 2; r > 0; r--) per.push([cols - 1, r]);
        for (let c = cols - 1; c >= 0; c--) per.push([c, 0]);
        for (let r = 1; r < rows - 1; r++) per.push([0, r]);
        const [c, r] = per[i % per.length];
        return [x + c * cw, y + r * ch];
      };
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (let i = 0; i < N; i++) {
        const [cx, cy] = cell(i),
          v = TRACK[i],
          fin = i === N - 1;
        rr(g, cx + 3, cy + 3, cw - 6, ch - 6, 8);
        g.fillStyle = fin
          ? '#ffffff'
          : v === 'box'
            ? '#2a6ad8'
            : v === 'turbo'
              ? '#d0201a'
              : i <= G.at
                ? '#3a3a3a'
                : '#2a2a30';
        g.fill();
        if (fin)
          for (let a = 0; a < 4; a++)
            for (let b = 0; b < 3; b++)
              if ((a + b) % 2) {
                g.fillStyle = '#111';
                g.fillRect(
                  cx + 3 + (a * (cw - 6)) / 4,
                  cy + 3 + (b * (ch - 6)) / 3,
                  (cw - 6) / 4,
                  (ch - 6) / 3
                );
              }
        g.fillStyle = fin ? '#d0201a' : '#fff4d2';
        const label = fin
          ? String(TRACK_FINISH * bet)
          : v === 'box'
            ? 'BOX'
            : v === 'turbo'
              ? 'TURBO'
              : String(v * bet);
        fitFont(g, label, cw - 14, Math.min(26, ch * 0.4), 'Arial');
        g.fillText(label, cx + cw / 2, cy + ch / 2);
      }
      // l'auto
      // (la griglia di partenza è il traguardo: la pista è un giro)
      const [ax, ay] = cell(G.at < 0 ? N - 1 : Math.min(G.at, N - 1));
      const cx = ax + cw / 2,
        cy = ay + ch / 2;
      g.fillStyle = '#d0201a';
      rr(g, cx - cw * 0.3, cy - ch * 0.16, cw * 0.6, ch * 0.32, 6);
      g.fill();
      g.fillStyle = '#111';
      for (const [dx, dy] of [
        [-0.2, -0.2],
        [0.2, -0.2],
        [-0.2, 0.2],
        [0.2, 0.2]
      ])
        g.fillRect(cx + dx * cw - 5, cy + dy * ch - 4, 10, 8);
      g.fillStyle = '#ffd24a';
      g.fillRect(cx - 3, cy - ch * 0.12, 6, ch * 0.24);
      // in mezzo il semaforo col tiro
      const mx = x + w / 2,
        my = y + h / 2 - ch * 0.4;
      g.fillStyle = '#111';
      rr(g, mx - cw, my - ch * 0.45, cw * 2, ch * 0.9, 10);
      g.fill();
      for (let k = 0; k < 6; k++) {
        const on = k < G.roll;
        g.beginPath();
        g.arc(mx - cw * 0.75 + k * cw * 0.3, my, Math.min(cw, ch) * 0.11, 0, Math.PI * 2);
        g.fillStyle = on ? '#3aff4a' : '#401010';
        g.fill();
      }
      g.fillStyle = T.text;
      g.font = 'bold 20px Arial';
      g.fillText('TIRI: ' + Math.max(0, G.play.steps.length - G.i), mx, my + ch * 0.7);
    }
    // i vasi: 4 × 3; il cursore illumina quello che si apre
    function drawVases(g, G, x, y, w, h, bet) {
      const cw = w / 4,
        ch = h / 3;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      G.vases.forEach((v, k) => {
        const cx = x + (k % 4) * cw,
          cy = y + Math.floor(k / 4) * ch,
          s = Math.min(cw, ch) * 0.8;
        const lit = v === null && k === G.cursor && !G.over && G.endIn < 0;
        if (lit) {
          rr(g, cx + 4, cy + 4, cw - 8, ch - 8, 12);
          g.fillStyle = 'rgba(255,220,120,0.35)';
          g.fill();
        }
        if (v === null) {
          g.drawImage(tile(name, 7), cx + (cw - s) / 2, cy + (ch - s) / 2, s, s);
          return;
        }
        const x0 = v?.rest !== undefined ? v.rest : v;
        g.globalAlpha = v?.rest !== undefined ? 0.45 : 1;
        if (x0 === 'scorpione') drawScorpion(g, cx + cw / 2, cy + ch / 2, s * 0.4);
        else {
          g.fillStyle = '#ffd870';
          fitFont(g, String(x0 * bet), cw - 16, s * 0.4, T.font);
          g.fillText(String(x0 * bet), cx + cw / 2, cy + ch / 2);
        }
        g.globalAlpha = 1;
      });
    }
    function drawScorpion(g, x, y, s) {
      g.save();
      g.translate(x, y);
      g.fillStyle = '#1a0c04';
      g.strokeStyle = '#1a0c04';
      g.lineWidth = s * 0.12;
      g.beginPath();
      g.ellipse(0, s * 0.2, s * 0.35, s * 0.5, 0, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.moveTo(0, -s * 0.2);
      g.quadraticCurveTo(s * 0.1, -s * 1.0, s * 0.6, -s * 0.8);
      g.stroke();
      for (const sx of [-1, 1]) {
        g.beginPath();
        g.moveTo(sx * s * 0.3, s * 0.5);
        g.lineTo(sx * s * 0.8, s * 0.9);
        g.moveTo(sx * s * 0.3, 0);
        g.lineTo(sx * s * 0.9, -s * 0.2);
        g.stroke();
      }
      g.restore();
    }
    // la ruota del timone: 12 spicchi, la freccia in alto
    function drawWheel(g, G, x, y, w, h, bet) {
      const cx = x + w / 2,
        cy = y + h / 2 + 10,
        R = Math.min(w, h) * 0.45,
        seg = (Math.PI * 2) / WHEEL.length;
      g.save();
      g.translate(cx, cy);
      g.rotate(G.angle);
      WHEEL.forEach((v, k) => {
        const a0 = -Math.PI / 2 + k * seg - seg / 2;
        g.beginPath();
        g.moveTo(0, 0);
        g.arc(0, 0, R, a0, a0 + seg);
        g.closePath();
        g.fillStyle = v === 'ancora' ? '#d0201a' : k % 2 ? '#14305a' : '#a0602a';
        g.fill();
        g.strokeStyle = '#ffd870';
        g.lineWidth = 3;
        g.stroke();
        g.save();
        g.rotate(a0 + seg / 2);
        g.textAlign = 'right';
        g.textBaseline = 'middle';
        g.fillStyle = '#fff';
        fitFont(g, v === 'ancora' ? 'ANCORA' : String(v * bet), R * 0.55, R * 0.13, 'Arial');
        g.fillText(v === 'ancora' ? 'ANCORA' : String(v * bet), R * 0.92, 0);
        g.restore();
      });
      // maniglie del timone fuori dal bordo
      for (let k = 0; k < 8; k++) {
        g.save();
        g.rotate((k * Math.PI) / 4);
        g.fillStyle = '#7a4a1a';
        rr(g, -R * 0.04, -R * 1.16, R * 0.08, R * 0.18, 4);
        g.fill();
        g.restore();
      }
      g.beginPath();
      g.arc(0, 0, R * 0.16, 0, Math.PI * 2);
      g.fillStyle = '#ffd870';
      g.fill();
      g.restore();
      // freccia
      g.beginPath();
      g.moveTo(cx - 16, cy - R - 26);
      g.lineTo(cx + 16, cy - R - 26);
      g.lineTo(cx, cy - R + 6);
      g.closePath();
      g.fillStyle = '#ffffff';
      g.fill();
      g.strokeStyle = '#000';
      g.lineWidth = 2;
      g.stroke();
    }
    function banner(g, x, y, w, h) {
      g.fillStyle = 'rgba(0,0,0,0.75)';
      g.fillRect(x, y, w, h);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = T.accent;
      fitFont(g, FREE_SPINS + ' GIRI GRATIS!', w - 40, h * 0.3, T.font);
      g.fillText(FREE_SPINS + ' GIRI GRATIS!', x + w / 2, y + h * 0.25);
      if (free.sym >= 0)
        g.drawImage(tile(name, free.sym), x + w / 2 - h * 0.3, y + h * 0.42, h * 0.55, h * 0.55);
    }
    function drawSign() {
      const c = signTex.userData.canvas,
        g = c.getContext('2d');
      title(g, 0, 0, c.width, c.height, false);
      signTex.needsUpdate = true;
    }
    function drawPanel() {
      const g = panelTex.userData.canvas.getContext('2d');
      background(g, 0, 0, 512, 296);
      g.drawImage(tile(name, SPECIAL), 20, 40, 200, 200);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = T.accent;
      fitFont(g, MODERN_NAMES[name], 260, 40, T.font);
      g.fillText(MODERN_NAMES[name], 370, 90);
      g.fillStyle = T.text;
      g.font = 'bold 22px Arial';
      g.fillText('10 LINEE · GIRI · BONUS', 370, 150);
      g.fillText('PUNTA 1 · 2 · 5 · 10', 370, 190);
      g.fillStyle = T.frame;
      g.fillText('BINOTTOLAND', 370, 240);
      panelTex.needsUpdate = true;
    }
    // fianchi disegnati, come i cabinati della sala giochi (cabinet-art.js): stesso disegno sui due lati
    const sideTex = canvasTexture(300, 1280);
    function drawSide() {
      const g = sideTex.userData.canvas.getContext('2d'),
        W = 300,
        H = 1280;
      const vtext = (txt, x, y, size, color) => {
        g.save();
        g.translate(x, y);
        g.rotate(-Math.PI / 2);
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        fitFont(g, txt, H * 0.62, size, T.font);
        g.lineWidth = 8;
        g.strokeStyle = '#000';
        g.strokeText(txt, 0, 0);
        g.fillStyle = color;
        g.fillText(txt, 0, 0);
        g.restore();
      };
      const sym = (idx, x, y, s) => g.drawImage(tile(name, idx), x - s / 2, y - s / 2, s, s);
      if (name === 'pitstop') {
        // fibra di carbonio, banda d'oro, bandiera a scacchi in cima, linee della velocità
        g.fillStyle = '#121214';
        g.fillRect(0, 0, W, H);
        for (let y = 0; y < H; y += 12)
          for (let x = 0; x < W; x += 12) {
            g.fillStyle = (x + y) % 24 ? '#1c1c20' : '#0e0e10';
            g.fillRect(x, y, 12, 12);
          }
        for (let r = 0; r < 3; r++)
          for (let c = 0; c < 10; c++) {
            g.fillStyle = (r + c) % 2 ? '#111' : '#f4f4f4';
            g.fillRect(c * 30, r * 30, 30, 30);
          }
        const gold = g.createLinearGradient(0, 0, W, 0);
        gold.addColorStop(0, '#8a6010');
        gold.addColorStop(0.5, '#ffe27a');
        gold.addColorStop(1, '#8a6010');
        g.fillStyle = gold;
        g.fillRect(W * 0.62, 90, 26, H - 90);
        g.strokeStyle = 'rgba(255,210,74,0.35)';
        g.lineWidth = 4;
        for (let k = 0; k < 9; k++) {
          g.beginPath();
          g.moveTo(10, 300 + k * 90);
          g.lineTo(W * 0.5, 260 + k * 90);
          g.stroke();
        }
        sym(TOP, W / 2, 240, 220);
        sym(SPECIAL, W / 2, H - 190, 240);
        vtext(MODERN_NAMES[name].toUpperCase(), W * 0.3, H * 0.55, 64, '#ffd24a');
      } else if (name === 'deserto') {
        // tramonto sulle dune, il sole, la piramide e lo scarabeo
        const sky = g.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#2a1440');
        sky.addColorStop(0.45, '#c0502a');
        sky.addColorStop(0.7, '#ffb04a');
        sky.addColorStop(1, '#e8a050');
        g.fillStyle = sky;
        g.fillRect(0, 0, W, H);
        g.fillStyle = 'rgba(255,255,255,0.7)';
        for (let k = 0; k < 30; k++) g.fillRect((k * 97) % W, (k * 61) % 380, 3, 3);
        g.beginPath();
        g.arc(W * 0.55, H * 0.6, 90, 0, Math.PI * 2);
        g.fillStyle = '#ffe07a';
        g.fill();
        g.fillStyle = '#6a3a18';
        g.beginPath();
        g.moveTo(W * 0.1, H * 0.78);
        g.lineTo(W * 0.5, H * 0.58);
        g.lineTo(W * 0.95, H * 0.78);
        g.closePath();
        g.fill();
        for (const [y, c] of [
          [0.8, '#c88a3a'],
          [0.88, '#b0702a'],
          [0.95, '#8a5018']
        ]) {
          g.fillStyle = c;
          g.beginPath();
          g.moveTo(0, H * y);
          for (let x = 0; x <= W; x += 20) g.lineTo(x, H * y - Math.sin(x / 40 + y * 9) * 22);
          g.lineTo(W, H);
          g.lineTo(0, H);
          g.closePath();
          g.fill();
        }
        sym(TOP, W / 2, 200, 220);
        sym(5, W * 0.7, H - 120, 150);
        sym(SPECIAL, W * 0.3, H - 110, 150);
        vtext(MODERN_NAMES[name].toUpperCase(), W * 0.22, H * 0.4, 60, '#fff0c0');
      } else {
        // mare di notte, la luna, la nave, l'isola con la palma e il forziere
        const sky = g.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#02081a');
        sky.addColorStop(0.6, '#0c2a5a');
        sky.addColorStop(1, '#0a3a6a');
        g.fillStyle = sky;
        g.fillRect(0, 0, W, H);
        g.fillStyle = '#fff';
        for (let k = 0; k < 40; k++) g.fillRect((k * 89) % W, (k * 53) % 700, 2, 2);
        g.beginPath();
        g.arc(W * 0.7, 150, 55, 0, Math.PI * 2);
        g.fillStyle = '#fff6d0';
        g.fill();
        g.beginPath();
        g.arc(W * 0.78, 135, 50, 0, Math.PI * 2);
        g.fillStyle = '#02081a';
        g.fill();
        // isola e palma
        g.fillStyle = '#d8b070';
        g.beginPath();
        g.ellipse(W * 0.3, H * 0.86, 130, 40, 0, Math.PI, Math.PI * 2);
        g.fill();
        g.strokeStyle = '#6a4018';
        g.lineWidth = 12;
        g.beginPath();
        g.moveTo(W * 0.3, H * 0.86 - 30);
        g.quadraticCurveTo(W * 0.25, H * 0.76, W * 0.35, H * 0.7);
        g.stroke();
        g.fillStyle = '#2a8a3a';
        for (let k = 0; k < 5; k++) {
          g.beginPath();
          g.ellipse(W * 0.35, H * 0.7, 80, 16, -0.6 + k * 0.5, 0, Math.PI * 2);
          g.fill();
        }
        g.strokeStyle = 'rgba(120,200,255,0.5)';
        g.lineWidth = 4;
        for (let y = H * 0.88; y < H; y += 26) {
          g.beginPath();
          for (let x = 0; x <= W; x += 15) g.lineTo(x, y + Math.sin(x / 25 + y) * 6);
          g.stroke();
        }
        sym(7, W / 2, H * 0.5, 230);
        sym(TOP, W / 2, 330, 200);
        sym(SPECIAL, W * 0.72, H - 120, 150);
        vtext(MODERN_NAMES[name].toUpperCase(), W * 0.18, H * 0.45, 56, '#ffd870');
      }
      // cornice
      g.strokeStyle = T.frame;
      g.lineWidth = 10;
      g.strokeRect(5, 5, W - 10, H - 10);
      sideTex.needsUpdate = true;
    }
    drawSide();
    for (const side of [parts.fianco_dx, parts.fianco_sx])
      side?.traverse(o => {
        if (o.isMesh)
          o.material = new THREE.MeshStandardMaterial({
            map: sideTex,
            emissiveMap: sideTex,
            emissive: 0xffffff,
            emissiveIntensity: 0.3,
            roughness: 0.45
          });
      });
    drawPanel();
    drawSign();
    drawScreen();

    // ---------- tasti: etichette e luce ----------
    const buttons = {};
    for (const k of ['1', '2', '5', '10', 'gira']) {
      const o = parts['tasto_' + k];
      if (!o) continue;
      const tex = canvasTexture(128, k === 'gira' ? 128 : 72);
      const g = tex.userData.canvas.getContext('2d');
      const W = tex.userData.canvas.width,
        H = tex.userData.canvas.height;
      g.fillStyle = k === 'gira' ? '#1aa84a' : '#e8b53a';
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#111';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      // nel modello la v dell'etichetta cresce verso chi gioca: si scrive capovolto in verticale
      g.translate(0, H);
      g.scale(1, -1);
      fitFont(g, k === 'gira' ? 'GIRA' : k, W - 16, k === 'gira' ? 40 : 46, '"Arial Black", Arial');
      g.fillText(k === 'gira' ? 'GIRA' : k, W / 2, H / 2 + 2);
      tex.needsUpdate = true;
      const mats = [];
      o.traverse(x => {
        if (!x.isMesh) return;
        const list = Array.isArray(x.material) ? x.material : [x.material];
        const out = list.map(m => {
          if (m.name === 'etichetta') {
            const mm = new THREE.MeshStandardMaterial({
              map: tex,
              emissiveMap: tex,
              emissive: 0xffffff,
              emissiveIntensity: 0.4,
              roughness: 0.3
            });
            mm.name = 'etichetta';
            mats.push(mm);
            return mm;
          }
          if (m.name === 'tasto') {
            m.color.set(k === 'gira' ? '#1aa84a' : '#e8b53a');
            m.emissive?.set(k === 'gira' ? '#1aa84a' : '#e8b53a');
            mats.push(m);
          }
          return m;
        });
        x.material = Array.isArray(x.material) ? out : out[0];
      });
      buttons[k] = { o, mats, z0: o.position.clone(), press: 9 };
    }
    function lightButtons() {
      const ready = state === 'scegli';
      for (const [k, b] of Object.entries(buttons)) {
        const on =
          k === 'gira'
            ? ready && (Math.floor(clock * 2) % 2 || free.n > 0)
            : Number(k) === (free.n > 0 ? free.bet : bet);
        b.mats.forEach(m => (m.emissiveIntensity = on ? 1.1 : k === 'gira' || ready ? 0.25 : 0.08));
      }
    }
    const press = k => buttons[k] && (buttons[k].press = 0);

    // ---------- vaschetta ----------
    const tray = new THREE.Group();
    group.add(tray);
    let mine = null,
      filled = '',
      lifting = [];
    function fill(t) {
      mine = t || null;
      const gN = Math.min(MAX_IN_TRAY, t?.gettoni | 0),
        bN = Math.min(20, t?.btn | 0),
        key = gN + ':' + bN;
      if (state !== 'scegli' || key === filled) return;
      filled = key;
      for (const c of [...tray.children]) c.removeFromParent();
      for (let i = 0; i < gN + bN; i++) {
        const c = new THREE.Mesh(i < bN ? btnGeo : coinGeo, i < bN ? btnMat : coinMat);
        c.position.set(
          (Math.random() - 0.5) * 2 * TRAY.x,
          TRAY.y + Math.floor(i / 14) * 0.003,
          TRAY.z0 + Math.random() * (TRAY.z1 - TRAY.z0)
        );
        c.rotation.y = Math.random() * 6;
        tray.add(c);
      }
    }
    function collect() {
      for (const o of tray.children)
        lifting.push({ obj: o, t: -Math.random() * 0.3, from: o.position.clone() });
      filled = '0:0';
      mine = null;
    }
    function dropCoin(isBtn) {
      if (tray.children.length >= MAX_IN_TRAY) tray.remove(tray.children[0]);
      const c = new THREE.Mesh(isBtn ? btnGeo : coinGeo, isBtn ? btnMat : coinMat);
      c.position.copy(MOUTH);
      c.position.x += (Math.random() - 0.5) * 0.14;
      tray.add(c);
      const x = Math.max(-TRAY.x, Math.min(TRAY.x, c.position.x * 1.5 + (Math.random() - 0.5) * 0.08)),
        z = TRAY.z0 + Math.random() * (TRAY.z1 - TRAY.z0);
      spin.coins.push({
        obj: c,
        t: 0,
        from: c.position.clone(),
        to: new THREE.Vector3(x, TRAY.y + Math.random() * 0.006, z),
        yaw: Math.random() * 6
      });
    }

    // ---------- il giro ----------
    const listeners = [];
    const emit = (st, key = null) => listeners.forEach(fn => fn({ state: st, key }));
    function start(res, shownBet) {
      state = 'gira';
      intro = 0;
      spin = {
        t: 0,
        res,
        known: res ? 0 : null,
        bet: shownBet,
        done: 0,
        coins: [],
        out: 0,
        next: 0,
        reels: pos.map((p, i) => ({ p, v: 0, phase: 'gira', stopAt: 0.7 + i * 0.28, w: 16 + i * 0.6 }))
      };
      if (res) plan();
      sfx.play('gira');
      press('gira');
    }
    // quando il risultato è arrivato: si fermano uno alla volta; con due speciali già fermi gli altri girano di più
    function plan() {
      const s = spin,
        r = s.res.r;
      let wait = 0;
      let specials = 0;
      s.reels.forEach((x, i) => {
        const see = [0, 1, 2].some(k => STRIPS[i][(r[i] + k) % STRIPS[i].length] === SPECIAL);
        x.stopAt = Math.max(x.stopAt, (s.known || 0) + 0.35 + i * 0.28 + wait);
        if (specials >= 2) {
          x.slow = true; // attesa: gira più a lungo
          x.stopAt += 0.9;
          wait += 0.9;
        }
        if (see) specials++;
      });
    }
    function pull() {
      if (state !== 'scegli') return false;
      const isFree = free.n > 0,
        b = isFree ? free.bet : bet;
      if (!pay(b, name, isFree)) {
        sound('errore');
        return false;
      }
      start(null, b);
      if (isFree) free = { ...free, n: free.n - 1 };
      emit('gira');
      return true;
    }
    function result(slot) {
      if (!spin || spin.res) return false;
      spin.res = {
        bet: slot.bet,
        r: slot.r,
        free: !!slot.free,
        sym: slot.sym ?? -1,
        giri: slot.giri | 0,
        bonus: Number.isInteger(slot.bonus) ? slot.bonus : -1,
        gettoni: slot.gettoni | 0,
        btn: slot.btn | 0,
        combo: slot.combo
      };
      spin.known = spin.t;
      plan();
      emit('risultato', encode(spin.res));
      return true;
    }
    function play(k) {
      const res = decodeFor(name, k);
      if (res && spin && !spin.res) {
        spin.watched = true;
        return result(res);
      }
      if (!res && !isPull(k)) return false;
      if (state !== 'scegli') reset();
      const b = res ? res.bet : String(k)[1] === 'f' ? free.bet : parseInt(String(k)[1], 36);
      start(res, b);
      spin.watched = true; // il giro di un altro: il minigioco va avanti da solo
      return true;
    }
    function land(k) {
      const res = decodeFor(name, k);
      if (!res || state !== 'scegli') return false;
      res.r.forEach((s, i) => (pos[i] = s));
      if (res.giri > 0) free = { n: res.giri, sym: res.sym, bet: res.bet };
      drawScreen();
      return true;
    }
    function reset() {
      if (!spin && state === 'scegli') return;
      if (spin) {
        if (spin.res) spin.res.r.forEach((s, i) => (pos[i] = s));
        else spin.reels.forEach((x, i) => (pos[i] = Math.round(x.p) % STRIPS[i].length));
        spin.coins.forEach(c => c.obj.removeFromParent());
      }
      spin = null;
      intro = 0;
      state = 'scegli';
      filled = '';
      fill(mine);
      drawScreen();
    }

    let redraw = 0;
    function update(dt) {
      clock += dt;
      lightButtons();
      for (const b of Object.values(buttons)) {
        b.press += dt;
        const d = b.press < 0.08 ? b.press / 0.08 : b.press < 0.2 ? 1 - (b.press - 0.08) / 0.12 : 0;
        b.o.position.copy(b.z0);
        b.o.translateY(-0.006 * Math.max(0, d)); // la z di Blender, nel GLB è la y
      }
      const win = spin?.done && (spin.res.gettoni || spin.res.btn || spin.win.jackpot);
      const ledOn = win
        ? Math.floor(clock * 8) % 2
          ? 3.5
          : 0.6
        : state === 'gira'
          ? 2 + Math.sin(clock * 14)
          : 1.2 + 0.3 * Math.sin(clock * 2);
      ledMats.forEach(m => (m.emissiveIntensity = ledOn));
      liftUpdate(dt);
      if (intro > 0) {
        intro -= dt;
        if (intro <= 0) {
          redraw = 0;
          emit('scegli');
        }
      }
      if (!spin) {
        // fermo: lo schermo si ridisegna piano (saldo e giri gratis che arrivano)
        if ((redraw -= dt) < 0) {
          redraw = 1;
          drawScreen();
        }
        return;
      }
      const s = spin;
      s.t += dt;
      s.reels.forEach((x, i) => {
        const L = STRIPS[i].length;
        if (x.phase === 'gira') {
          x.v = Math.min(x.w * (x.slow && s.t > x.stopAt - 1.2 ? 0.55 : 1), x.v + dt * x.w * 5);
          x.p -= x.v * dt; // i simboli scendono
          if (s.res && s.t >= x.stopAt) {
            // frena in Tb secondi e si ferma sul simbolo giusto: mentre gira veloce la striscia salta al punto giusto
            // (non si vede), così ogni rullo si ferma quando deve
            x.Tb = x.slow ? 0.8 : 0.45;
            const d = (x.v * x.Tb) / 3,
              T = s.res.r[i] + L * Math.round((x.p - d - s.res.r[i]) / L);
            x.from = T + d;
            x.to = T;
            x.p0 = s.t;
            x.phase = 'frena';
            if (x.slow) sfx.play('attesa', i);
          }
        } else if (x.phase === 'frena') {
          const u = Math.min(1, (s.t - x.p0) / x.Tb);
          x.p = x.from + (x.to - x.from) * (1 - Math.pow(1 - u, 3));
          if (u >= 1) {
            x.phase = 'rimbalzo';
            x.p0 = s.t;
            sfx.play('stop', i);
            const see = [0, 1, 2].some(k => STRIPS[i][(s.res.r[i] + k) % L] === SPECIAL);
            if (see) sfx.play('speciale');
          }
        } else if (x.phase === 'rimbalzo') {
          const u = Math.min(1, (s.t - x.p0) / 0.15);
          x.p = x.to + 0.12 * Math.sin(u * Math.PI);
          if (u >= 1) {
            x.phase = 'fermo';
            x.p = x.to;
            pos[i] = ((x.to % L) + L) % L;
          }
        }
      });
      drawScreen();
      if (!s.res && s.t > 15) {
        // nessuna risposta dal server: si ferma dov'è
        reset();
        return;
      }
      if (!s.reels.every(x => x.phase === 'fermo')) return;
      const res = s.res;
      if (!s.done) {
        s.done = s.t;
        s.win = modernWin(res.r, res.free ? res.sym : -1);
        s.expand = s.win.expand;
        shownWin = res.gettoni || shownWin;
        if (res.giri > 0) free = { n: res.giri, sym: res.sym, bet: res.bet };
        else free = { n: 0, sym: -1, bet: res.bet };
        if (res.btn || s.win.jackpot) sfx.play('gratis');
        else if (res.gettoni) sfx.play('vinci');
        emit('fermo');
      }
      // minigioco: dopo le linee vinte si apre quello della macchina; le monete cadono alla fine
      if (res.bonus >= 0 && !s.bonusDone) {
        if (!s.game && s.t - s.done > 1.6) {
          s.game = newGame(res.bonus);
          emit('bonus');
        }
        if (s.game) gameUpdate(dt);
        if (!s.game?.over) return;
        s.bonusDone = true;
        s.game = null;
        emit('bonus');
        s.done = s.t; // da qui monete e attesa finale
        drawScreen();
      }
      // monete: prima i BTN del jackpot, poi i gettoni
      const total = res.gettoni,
        btnCoins = Math.min(res.btn, 20),
        shown = Math.min(total, 60) + btnCoins,
        after = s.expand ? 1.2 : 0.3;
      if (s.t - s.done > after && s.out < shown) {
        s.next -= dt;
        while (s.next <= 0 && s.out < shown) {
          dropCoin(s.out < btnCoins);
          s.out++;
          s.next += total > 20 ? 0.05 : 0.1;
        }
      }
      for (const c of s.coins) {
        c.t += dt;
        const t = Math.min(1, c.t / 0.25);
        c.obj.position.lerpVectors(c.from, c.to, t);
        c.obj.position.y = c.from.y + (c.to.y - c.from.y) * t * t;
        c.obj.rotation.set(2 * (1 - t), c.yaw * t, 1.5 * (1 - t));
        if (t >= 1 && !c.done) {
          c.done = true;
          sound('gettone');
        }
      }
      s.coins = s.coins.filter(c => !c.done);
      const lines = s.win.lines.length;
      const hold =
        res.btn || s.win.jackpot
          ? 4
          : s.win.free
            ? 2.6
            : total
              ? Math.max(1.4, Math.min(3, lines * 0.9)) + after
              : 0.7;
      if (s.out >= shown && !s.coins.length && s.t - s.done > hold) {
        // giri gratis appena vinti (non durante): la scritta, poi si comincia
        const newFree = s.win.free && !res.free;
        spin = null;
        state = 'scegli';
        filled = '';
        fill(mine);
        if (newFree) {
          intro = 2.4;
          sfx.play('gratis');
        } else emit('scegli');
        drawScreen();
      }
    }
    function liftUpdate(dt) {
      for (const l of lifting) {
        l.t += dt;
        const t = Math.max(0, Math.min(1, l.t / 0.35));
        l.obj.position.set(l.from.x * (1 - t), l.from.y + 0.3 * ease(t), l.from.z + 0.4 * ease(t));
        if (t >= 1 && !l.done) {
          l.done = true;
          l.obj.removeFromParent();
        }
      }
      lifting = lifting.filter(l => !l.done);
    }

    const bonusActive = () => !!spin?.game && !spin.game.over;
    function hit(obj) {
      // GIRA fa girare, i tasti 1 · 2 · 5 · 10 cambiano la puntata, la vaschetta dà le monete
      for (let o = obj; o; o = o.parent) {
        if (o === buttons.gira?.o)
          return bonusActive() ? (gameStep(), { type: 'bonus' }) : state === 'scegli' ? pull() : null;
        for (const k of ['1', '2', '5', '10'])
          if (o === buttons[k]?.o) {
            setBet(Number(k));
            return { type: 'bet' };
          }
        if (o === parts.vassoio || o === tray) return { type: 'tray' };
      }
      return null;
    }
    function setBet(n) {
      if (MODERN_BETS.includes(n) && state === 'scegli' && free.n <= 0) {
        bet = n;
        press(String(n));
        sfx.play('tasto');
      }
      drawScreen();
      return bet;
    }
    return {
      root: group,
      modern: true,
      bets: MODERN_BETS,
      hit,
      pull,
      play,
      land,
      reset,
      update,
      result,
      bet: setBet,
      betNow: () => (free.n > 0 ? free.bet : bet),
      freeLeft: () => free.n,
      bonusActive,
      bonusStep: gameStep,
      bonusVerb: () => (bonusActive() ? VERB[spin.game.kind] : ''),
      pullKey: () => 'p' + (free.n > 0 || spin?.res?.free ? 'f' : b36(bet)),
      isPull,
      typing: () => {},
      take: () => null,
      ready: () => null,
      typed: () => '',
      state: () => (intro > 0 ? 'gratis' : state),
      spinning: () => !!spin,
      waiting: () => !!spin && !spin.res,
      fill,
      collect,
      wallet: w => {
        wallet = w;
        const f = w?.gratis?.[name];
        if (state === 'scegli' && !spin && f && Number.isInteger(f.n))
          free = { n: f.n, sym: f.sym, bet: f.bet };
        else if (state === 'scegli' && !spin && w?.gratis && !f) free = { n: 0, sym: -1, bet };
      },
      jackpot(n) {
        if (!Number.isInteger(n) || n === jackpot) return;
        jackpot = n;
        drawSign();
      },
      sign: () => {},
      onChange: fn => listeners.push(fn)
    };
  }

  return {
    root,
    machines,
    jackpot(list) {
      if (!list || typeof list !== 'object') return;
      for (const [k, n] of Object.entries(list)) machines[k]?.jackpot(n);
    },
    update(dt) {
      for (const m of Object.values(machines)) m.update(dt);
    }
  };
}
