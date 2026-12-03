// Lunapark, tappa 6: il pugno forte (docs/lunapark.md, «Pugno forte rifatto come quelli veri»).
// Regole scelte da Claude su delega del proprietario (29 novembre, «vai tu»): si sale sulla pedana, 1 gettone: il pallone
// scende dall'alloggiamento e pende davanti a te. Un indicatore di forza sale e scende: «Colpisci» (E, clic o il tasto)
// quando è in alto. Il pugno parte (lo vedono tutti), il pallone schizza indietro con la fisica vera del pendolo e la
// macchina misura il colpo (punti = velocità del pugno × 80, fino a 999) sul display a LED: record, colpo, ultimo.
// Da 900 punti in su si vincono 5 gettoni (nel vassoio della macchinetta del cambio). Poi il pallone torna su.
// Fisica: pallone da 1,2 kg su un braccio di 0,5 m dal perno; il pugno (guantone e braccio, 4 kg) lo colpisce a
// 4…12,5 m/s e gli passa la quantità di moto (urto quasi anelastico, e = 0,3); poi pendolo con gravità e attrito del
// perno, finché si ferma.
// Misure dal modello (in Blender (x, y, z) → nella macchina (x, z, -y)): perno del braccio a (0, 2,12, 1,17), a riposo
// ripiegato su (+90°), pronto a 0°; pedana davanti da z 1,25 a 1,95; display a LED alto 1,33…1,61 m.
import * as THREE from 'three';
import { now as serverNow } from './orologio.js?v=aaca812a4e'; // ora del server (analisi Fable, area 12, M10)
import { sorgente, registraProva } from './sorgenti.js?v=479b3c37c3';

const L = 0.5; // dal perno al centro del pallone
const MB = 1.2; // pallone
const MF = 4; // pugno
const E = 0.3;
const G = 9.81;
const WIN = 900;
const TIRI = 3; // 1 gettone = 3 tiri (scelta del proprietario)

export function makePugno({ park, pay, win, notice, audio, soundOk, punchAnim }) {
  const mac = park.getObjectByName('gioco_pugno_forte');
  if (!mac) return null;
  const arm = park.getObjectByName('gioco_pugno_braccio');
  mac.updateWorldMatrix(true, true);
  const Mw = mac.matrixWorld.clone();
  const Minv = Mw.clone().invert();
  const toLocal = v => v.clone().applyMatrix4(Minv);
  const toWorld = v => v.clone().applyMatrix4(Mw);
  const rest = arm ? arm.rotation.x : Math.PI / 2;
  // il display a LED: tre righe disegnate su una tela
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 160;
  const g2 = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  // il display del modello non ha la mappa per un'immagine: un pannello uguale (44 × 28 cm) appoggiato davanti
  {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.28), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    panel.position.set(0, 1.47, 0.153);
    mac.add(panel);
  }
  let record = 0;
  try {
    record = +localStorage.getItem('luna-pugno-record') || 0;
  } catch {}
  const disp = { colpo: 0, ultimo: 0 };
  function drawDisplay() {
    g2.fillStyle = '#0a0000';
    g2.fillRect(0, 0, 256, 160);
    g2.font = 'bold 34px monospace';
    g2.textBaseline = 'middle';
    const row = (label, v, y, col) => {
      g2.fillStyle = '#5a1010';
      g2.fillText(label, 10, y);
      g2.fillStyle = col;
      g2.textAlign = 'right';
      g2.fillText(String(v).padStart(3, '0'), 246, y);
      g2.textAlign = 'left';
    };
    row('REC', record, 28, '#ff3b2f');
    row('PUN', disp.colpo, 80, '#ffd33a');
    row('ULT', disp.ultimo, 132, '#ff3b2f');
    tex.needsUpdate = true;
  }
  drawDisplay();

  // ---------- suoni ----------
  function ctx() {
    const a = audio?.();
    return a?.state === 'running' && soundOk?.() ? a : null;
  }
  // prova d'ascolto (pagina di ascolto locale): colpo, punti, motore, record
  registraProva('pugno-colpo', () => {
    play('colpo', 1);
    setTimeout(() => play('punti', 0.8), 700);
    setTimeout(() => play('motore', 1), 1600);
  });
  function play(kind, level = 1, where = null) {
    const a = ctx();
    if (!a) return;
    const p = where || toWorld(new THREE.Vector3(0, 1.6, 1.2));
    const out = sorgente(a, 'pugno-colpo', p); // motore unico dei suoni del parco (sorgenti.js)
    const t0 = a.currentTime;
    const tone = (f, dec, lvl, type = 'square', d = 0) => {
      const o = a.createOscillator();
      const g = a.createGain();
      o.type = type;
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0 + d);
      g.gain.exponentialRampToValueAtTime(lvl * level, t0 + d + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + dec);
      o.connect(g).connect(out);
      o.start(t0 + d);
      o.stop(t0 + d + dec + 0.05);
    };
    if (kind === 'colpo') {
      // il tonfo del pallone di cuoio
      const n = a.createBuffer(1, a.sampleRate * 0.3, a.sampleRate);
      const d = n.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (a.sampleRate * 0.04));
      const s = a.createBufferSource();
      s.buffer = n;
      const f = a.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 500;
      const g = a.createGain();
      g.gain.value = 0.9 * level;
      s.connect(f).connect(g).connect(out);
      s.start(t0);
      tone(70, 0.2, 0.3, 'sine');
    } else if (kind === 'punti') {
      // la macchina conta: bip che salgono
      for (let i = 0; i < 6; i++) tone(500 + i * 120 * level, 0.07, 0.05, 'square', i * 0.08);
    } else if (kind === 'record') {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 0.06, 'square', i * 0.12));
    } else if (kind === 'motore') {
      tone(90, 1.2, 0.04, 'sawtooth');
    }
  }

  // ---------- l'indicatore di forza ----------
  const meter = document.createElement('div');
  meter.style.cssText =
    'position:fixed;right:24px;top:50%;width:26px;height:180px;margin-top:-90px;border-radius:13px;background:rgba(20,12,40,.7);border:2px solid rgba(255,255,255,.6);overflow:hidden;display:none;pointer-events:none';
  meter.innerHTML =
    '<i style="position:absolute;left:0;right:0;bottom:0;height:0;background:linear-gradient(0deg,#3bd16f,#ffd33a 70%,#ff3b2f)"></i><b style="position:absolute;left:0;right:0;bottom:90.6%;height:2px;background:#fff"></b>';
  document.body.append(meter);
  const fill = meter.firstElementChild;

  // ---------- la partita e il pallone ----------
  // fase: fuori, scende (il pallone scende), pronto (indicatore), volo (pallone colpito), torna
  const s = { phase: 'fuori', t0: 0, meterT: 0, power: 0, th: rest, w: 0, colpo: 0, pv: 0, pgs: 0, pgc: 0, tiri: 0, best: 0, vinto: false, agganciato: true, mostrato: false };
  const onPedana = pos => {
    const p = toLocal(new THREE.Vector3(pos.x, 0, pos.z));
    return Math.abs(p.x) < 0.6 && p.z > 1.2 && p.z < 2.1;
  };
  // occupata: un amico sta giocando (pgs c'è nella sua posa finché ha tiri)
  const busy = peers => [...peers.values()].find(c => c.goal?.pgs);
  // il colpo: velocità del pugno → velocità del pallone (urto con rimbalzo e), poi velocità angolare
  function hit(v) {
    const vb = (MF * v * (1 + E)) / (MF + MB);
    s.w = vb / L;
    s.colpo = Math.min(999, Math.round(v * 80));
    play('colpo', Math.min(1, v / 10));
  }
  function stepBall(h) {
    // pendolo con attrito del perno; θ cresce verso la macchina (all'indietro e in su)
    const a = -(G / L) * Math.sin(s.th) - 0.6 * s.w;
    s.w += a * h;
    s.th += s.w * h;
    // arrivato su all'alloggiamento (90°) il pallone resta agganciato (correzione del proprietario)
    if (s.th >= rest) {
      s.th = rest;
      s.w = 0;
      s.agganciato = true;
      play('colpo', 0.3);
    }
  }
  // il pulsante: il pallone scende per il tiro dopo
  function scendi(now) {
    s.phase = 'scende';
    s.t0 = now;
    s.th = rest;
    s.w = 0;
    s.pgs = serverNow();
    s.pgc = 0;
    s.agganciato = false;
    play('motore');
  }
  function start(now) {
    s.tiri = TIRI;
    s.vinto = false;
    s.best = 0;
    scendi(now);
    notice?.('3 tiri: colpisci quando la barra è in alto');
  }

  return {
    id: 'pugno',
    // la colonna (e il braccio sopra la pedana è in alto) non si attraversa; sulla pedana si sale
    allowed(x, z) {
      const p = toLocal(new THREE.Vector3(x, 0, z));
      if (Math.abs(p.x) < 1.15 && p.z > -0.75 && p.z < 1.05) return false;
      return null;
    },
    ground: (x, z) => (onPedana({ x, z }) ? 0.11 : null),
    riding: () => false,
    in: () => s.phase !== 'fuori', // c'è una partita tua in corso (per Esc e «Scendi»)
    // Esc (o «Scendi» sul telefono): lasci i tiri che restano; il pallone torna su e la macchina è libera per gli altri
    scendi() {
      if (s.phase === 'fuori') return false;
      s.tiri = 0;
      if (s.phase === 'su') s.phase = 'fuori';
      else if (s.phase === 'scende' || s.phase === 'pronto') {
        s.phase = 'torna';
        s.t0 = performance.now();
        s.thFrom = s.th;
        s.agganciato = false;
      }
      meter.style.display = 'none';
      return true;
    },
    _prova: () => ({ s, hit, get record() { return record; } }),
    action(pos, peers) {
      if (!onPedana(pos)) return null;
      if (s.phase === 'scende') return { label: 'Il pallone scende…', act: null };
      if (s.phase === 'pronto')
        return {
          label: 'Colpisci! · ' + s.tiri + (s.tiri === 1 ? ' tiro' : ' tiri'),
          act: () => {
            if (s.phase !== 'pronto') return;
            s.power = s.meter;
            // il pugno: 4…12,5 m/s secondo la barra
            s.pv = 4 + 8.5 * s.power;
            s.phase = 'volo';
            s.tiri--;
            s.pgc = serverNow();
            punchAnim?.();
            setTimeout(() => hit(s.pv), 200); // il colpo arriva quando il braccio cala
          }
        };
      if (s.phase === 'volo' || s.phase === 'torna') return { label: 'Il pallone torna su…', act: null };
      if (s.phase === 'su')
        return { label: 'Premi il pulsante · ancora ' + s.tiri + (s.tiri === 1 ? ' tiro' : ' tiri'), act: () => scendi(performance.now()) };
      const other = busy(peers);
      if (other) return { label: 'Aspetta: sta giocando ' + (other.name || 'un amico'), act: null };
      return {
        label: 'Pugno forte · 1 gettone',
        act: async () => {
          if (busy(peers) || !(await pay('luna-pugno'))) return;
          start(performance.now());
        }
      };
    },
    pose() {
      if (s.phase === 'fuori') return {};
      return { pgs: s.pgs, ...(s.pgc ? { pgc: s.pgc, pgv: Math.round(s.pv * 100) / 100 } : {}) };
    },
    update(t, dt, pos, peers) {
      const now = performance.now();
      // gli amici: il loro pallone scende, il colpo arriva alla velocità del loro pugno
      if (s.phase === 'fuori') {
        const p = busy(peers);
        if (p) {
          const g = p.goal;
          if (s.peerPgs !== g.pgs) {
            s.peerPgs = g.pgs;
            s.peerHit = 0;
            s.th = rest;
            s.w = 0;
          }
          const since = (serverNow() - g.pgs) / 1000;
          if (!g.pgc) s.th = rest * (1 - THREE.MathUtils.smoothstep(since, 0, 1.5));
          else if (s.peerHit !== g.pgc) {
            s.peerHit = g.pgc;
            s.agganciato = false;
            hit(g.pgv || 6);
            disp.ultimo = disp.colpo;
            disp.colpo = s.colpo;
            drawDisplay();
          } else if (!s.agganciato && s.w < 0) {
            // colpo debole: il motore lo riporta su
            s.w = 0;
            s.th += (rest - s.th) * Math.min(1, dt * 2.5);
            if (rest - s.th < 0.01) s.agganciato = true;
          }
        } else if (s.peerPgs) {
          s.th += (rest - s.th) * Math.min(1, dt * 2);
          if (Math.abs(s.th - rest) < 0.01) s.peerPgs = 0;
        }
      }
      if (s.phase === 'scende') {
        const k = THREE.MathUtils.smoothstep((now - s.t0) / 1000, 0, 1.5);
        s.th = rest * (1 - k);
        if (k >= 1) {
          s.phase = 'pronto';
          s.meterT = 0;
        }
      }
      if (s.phase === 'pronto') {
        // la barra sale e scende (un giro ogni 1,2 s), più veloce in cima
        s.meterT += dt;
        const u = (s.meterT / 1.2) % 1;
        s.meter = Math.sin(u * Math.PI) ** 0.8;
        fill.style.height = (s.meter * 100).toFixed(1) + '%';
      }
      meter.style.display = s.phase === 'pronto' && onPedana(pos) ? 'block' : 'none';
      // il pallone colpito: pendolo
      if (s.phase === 'volo' || (s.phase === 'fuori' && s.peerHit)) {
        const n = Math.ceil(dt / 0.002);
        for (let i = 0; i < n; i++) stepBall(dt / n);
      }
      // la macchina misura il colpo appena arriva e lo mostra sul display
      if (s.phase === 'volo' && s.colpo && !s.mostrato) {
        s.mostrato = true;
        disp.ultimo = disp.colpo;
        disp.colpo = s.colpo;
        s.best = Math.max(s.best, s.colpo);
        play('punti', s.colpo / 999);
        if (s.colpo > record) {
          record = s.colpo;
          try {
            localStorage.setItem('luna-pugno-record', String(record));
          } catch {}
          setTimeout(() => play('record'), 600);
        }
        drawDisplay();
        if (s.colpo >= WIN && !s.vinto) {
          s.vinto = true;
          win('luna-pugno');
          notice?.(s.colpo + ' punti! 5 gettoni nel vassoio della macchinetta del cambio');
        } else notice?.(s.colpo + ' punti' + (s.vinto ? '' : ': ne servono ' + WIN + ' per il premio'));
      }
      // il pallone resta su agganciato; se il colpo era debole e ricade, il motore lo riporta su
      if (s.phase === 'volo' && s.colpo && !s.agganciato && s.w < 0) {
        s.phase = 'torna';
        s.t0 = now;
        s.thFrom = s.th;
      }
      if (s.phase === 'torna') {
        const k = THREE.MathUtils.smoothstep((now - s.t0) / 1000, 0, 1.2);
        s.th = s.thFrom + (rest - s.thFrom) * k;
        if (k >= 1) s.agganciato = true;
      }
      if ((s.phase === 'volo' || s.phase === 'torna') && s.agganciato) {
        s.colpo = 0;
        s.mostrato = false;
        s.phase = s.tiri > 0 ? 'su' : 'fuori';
        if (!s.tiri) notice?.('Fine dei tiri · il colpo migliore: ' + s.best + (s.vinto ? '' : ' (il premio da ' + WIN + ')'));
      }
      if (arm) arm.rotation.x = s.th;
    }
  };
}
