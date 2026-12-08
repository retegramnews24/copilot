// Poker della sala segreta (docs/poker.md): il torneo di Texas Hold'em al tavolo della sala poker. Il server è
// server/club/club-poker.js (messaggio {type: 'poker', action}), il torneo public/poker-torneo.js, le regole
// public/poker-rules.js. Qui: le carte (quelle del blackjack) e le fiches (della roulette) sul tavolo ai vuoti del modello
// (carte_k, puntata_k, pila_k, bottone_k, centro_carte, piatto), il bottone del mazziere, la riga e i tasti per chi è
// seduto a una poltroncina (iscriviti, pronto, lascia, check, chiama, punta o rilancia, all-in, rientra, mostra).
// Le mie carte coperte arrivano solo a me (mie); quelle degli altri sono dorsi finché non si scoprono.
// creaPoker({tavolo, app}) → {update(dt, posto, vicino), state(msg)}: posto è la poltroncina dove sono seduto (0-5) o
// -1; vicino: sono nella sala.
import * as THREE from 'three';
import { makeCard, ficheBlackjack } from './blackjack.js?v=0027fe9c50';
import { soundAllowed } from '../sound-pref.js?v=b00ce87801';
import {
  SEATS,
  QUOTE,
  CHIPS,
  TURNO,
  PAUSA,
  LIVELLO,
  RIENTRO,
  FINE_TORNEO,
  DEAL_STEP,
  mosse
} from '../poker-rules.js?v=57a099359e';

const CHIP_H = 0.0034;
const PERCHE = {
  occupato: 'Posto già preso',
  iscritto: 'Sei già iscritto',
  iniziato: 'Il torneo è già cominciato: aspetta il prossimo',
  sala: 'Per iscriverti devi essere nella sala',
  btn: 'Non hai abbastanza BTN',
  turno: 'Non tocca a te',
  check: 'Non puoi fare check: c’è da pagare',
  rilancio: 'Puntata non valida',
  rientro: 'Il rientro non si può più fare'
};
const mmss = ms => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
};

export function creaPoker({ tavolo, app }) {
  const send = m => app.rouletteSend?.({ type: 'poker', ...m });
  const touch = matchMedia?.('(pointer: coarse)')?.matches;
  // ---------- i punti del tavolo (coordinate del tavolo, in three) ----------
  const punto = n => {
    const o = tavolo.getObjectByName(n);
    if (!o) return null;
    tavolo.updateMatrixWorld(true);
    return tavolo.worldToLocal(o.getWorldPosition(new THREE.Vector3()));
  };
  const P = {
    carte: [],
    puntata: [],
    pila: [],
    bottone: [],
    sedia: [],
    centro: punto('centro_carte') || new THREE.Vector3(0, 0.76, 0),
    piatto: punto('piatto') || new THREE.Vector3(0, 0.76, -0.13)
  };
  for (let k = 0; k < SEATS; k++) {
    for (const n of ['carte', 'puntata', 'pila', 'bottone']) P[n][k] = punto(n + '_' + k);
    P.sedia[k] = punto('sedia_' + k) || new THREE.Vector3(0, 0.36, 1.1);
  }
  const FZ = P.centro.y;
  // il giro verso il posto k: la cima delle carte verso il centro (le legge chi è seduto lì)
  const giroVerso = k => Math.atan2(P.sedia[k].x, P.sedia[k].z);
  const bottone = tavolo.getObjectByName('bottone');
  const gruppoFiches = new THREE.Group();
  const gruppoCarte = new THREE.Group();
  tavolo.add(gruppoFiches, gruppoCarte);
  let chipGeo = null;
  ficheBlackjack.then(g => {
    chipGeo = g;
    disegnaFiches();
  });

  let st = null,
    mie = null,
    clockOff = 0,
    mioPosto = -1, // la poltroncina dove sono seduto
    sedutoDetto = -2,
    tempoMandato = 0,
    avviso = '',
    avvisoFino = 0,
    finitaVista = null,
    chiesto = 0;
  const now = () => Date.now() + clockOff;
  const ioId = () => String(app.me?.()?.id ?? '');
  const mioIscritto = () => (st?.posti || []).findIndex(p => p && String(p.id) === ioId());

  // ---------- suoni: la carta che scivola, la fiche ----------
  let actx = null;
  function fruscio(dur = 0.12, f = 2400, gain = 0.16) {
    if (!soundAllowed() || document.hidden) return;
    try {
      actx ||= new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume().catch(() => {});
      const n = Math.floor(actx.sampleRate * dur);
      const buf = actx.createBuffer(1, n, actx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
      const src = actx.createBufferSource();
      src.buffer = buf;
      const bp = actx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = f;
      const g = actx.createGain();
      g.gain.value = gain;
      src.connect(bp).connect(g).connect(actx.destination);
      src.start();
    } catch {}
  }

  // ---------- la riga e i tasti (solo seduti al tavolo; la riga anche in piedi vicino) ----------
  const box = document.createElement('div');
  box.className = 'poker-tasti';
  box.hidden = true;
  box.style.cssText =
    'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(var(--ui-safe-bottom,0px) + ' +
    (touch ? 150 : 64) +
    'px);z-index:2147482000;display:flex;flex-direction:column;align-items:center;gap:6px;max-width:96vw;pointer-events:none';
  const riga = document.createElement('div');
  riga.style.cssText =
    'color:#ffe9a8;font:600 14px system-ui,sans-serif;text-shadow:0 1px 3px #000;text-align:center;background:#0008;padding:4px 10px;border-radius:10px';
  const tasti = document.createElement('div');
  tasti.style.cssText =
    'display:flex;gap:6px;flex-wrap:wrap;justify-content:center;align-items:center;pointer-events:auto';
  const rilancioBox = document.createElement('div');
  rilancioBox.style.cssText =
    'display:flex;gap:6px;align-items:center;pointer-events:auto;background:#151216ee;border:1px solid #8a6d32;border-radius:12px;padding:6px 10px';
  box.append(riga, rilancioBox, tasti);
  document.body.append(box);
  const STILE =
    'width:auto;margin:0;padding:9px 14px;border-radius:999px;border:1px solid #8a6d32;background:#151216ee;color:#eee3cc;font:600 14px system-ui,sans-serif;cursor:pointer';
  const tasto = (fn, oro = false) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.style.cssText = STILE + (oro ? ';background:#d9b45a;color:#111' : '');
    b.onclick = () => {
      fn();
      fruscio(0.05, 5200, 0.12);
    };
    return b;
  };
  const scorri = document.createElement('input');
  scorri.type = 'range';
  scorri.setAttribute('aria-label', 'Quanto puntare');
  scorri.style.cssText = 'width:min(46vw,220px);accent-color:#d9b45a';
  const quanto = document.createElement('span');
  quanto.style.cssText = 'color:#ffe9a8;font:600 14px system-ui,sans-serif;min-width:3.5em;text-align:right';
  const meno = tasto(() => passo(-1)),
    piu = tasto(() => passo(1)),
    metaPiatto = tasto(() => scegli(piatto() / 2)),
    tuttoPiatto = tasto(() => scegli(piatto()));
  meno.textContent = '−';
  piu.textContent = '+';
  metaPiatto.textContent = '½ piatto';
  tuttoPiatto.textContent = 'Piatto';
  rilancioBox.append(meno, scorri, piu, quanto, metaPiatto, tuttoPiatto);
  scorri.oninput = () => mostraQuanto();
  const piatto = () => Object.values(st?.mano?.messe || {}).reduce((a, b) => a + b, 0);
  function scegli(a) {
    const mv = mieMosse();
    if (!mv?.rilancio) return;
    // la puntata di «½ piatto» e «Piatto»: quanto c'è nel piatto contando anche quello che devo chiamare
    const base = (st.mano.alto || 0) + Math.round(a + mv.chiama);
    scorri.value = String(Math.max(mv.rilancio.min, Math.min(mv.rilancio.max, base)));
    mostraQuanto();
  }
  function passo(d) {
    const bb = st?.bui?.[1] || 2;
    scorri.value = String(Number(scorri.value) + d * bb);
    mostraQuanto();
  }
  const kb = s => (touch ? '' : ' (' + s + ')');
  const tLascia = tasto(() => send({ action: 'lascia' }));
  const tChiama = tasto(() => send({ action: 'chiama' }));
  const tPunta = tasto(() => send({ action: 'punta', a: Number(scorri.value) }), true);
  const tAllin = tasto(() => send({ action: 'allin' }));
  const tPronto = tasto(() => send({ action: 'pronto', si: !st.posti[mioIscritto()]?.pronto }), true);
  const tRientra = tasto(() => send({ action: 'rientra' }), true);
  const tMostra = tasto(() => send({ action: 'mostra' }));
  const tIscrivi = QUOTE.map(q => tasto(() => send({ action: 'iscriviti', seat: mioPosto, btn: q }), true));
  tLascia.textContent = 'Lascia' + kb('X');
  tAllin.textContent = 'All-in' + kb('A');
  tRientra.textContent = 'Rientra';
  tMostra.textContent = 'Mostra le carte';
  tasti.append(...tIscrivi, tPronto, tRientra, tLascia, tChiama, tPunta, tAllin, tMostra);
  function mostraQuanto() {
    const mv = mieMosse();
    const a = Number(scorri.value);
    quanto.textContent = String(a);
    tPunta.textContent =
      (mv?.punta ? 'Punta ' : 'Rilancia a ') +
      (mv?.rilancio && a >= mv.rilancio.max ? a + ' (all-in)' : a) +
      kb('R');
  }
  const mieMosse = () => {
    const k = mioIscritto();
    if (k < 0 || !st?.mano || st.mano.fine || st.mano.turno !== k) return null;
    return mosse(st.mano, k, st.posti[k].fiches);
  };
  const tocca = () => !!mieMosse() && now() >= st.mano.scade - TURNO;

  // ---------- la riga ----------
  const nomeDi = k => st?.posti?.[k]?.name || '?';
  function testoRiga() {
    if (!st) return 'Poker: collegamento…';
    const io = mioIscritto();
    const t = now();
    if (st.fase === 'iscrizioni') {
      const iscritti = st.posti.filter(Boolean);
      const lista = iscritti.map(p => p.name + (p.pronto ? ' ✓' : '')).join(', ');
      const quota = st.quota ? st.quota + ' BTN' : 'la sceglie il primo';
      let r = 'Torneo di poker · iscrizione ' + quota;
      if (iscritti.length) r += ' · ' + lista + ' · premio ' + st.premio + ' BTN';
      if (io >= 0 && iscritti.length < 2) r += ' · aspetta almeno un altro giocatore';
      else if (io >= 0) r += ' · si comincia quando sono tutti pronti';
      else if (mioPosto >= 0 && !st.posti[mioPosto])
        r += ' · iscriviti per giocare (200 fiches, tutto al vincitore)';
      return r;
    }
    if (st.fase === 'finito')
      return st.vincitore
        ? '🏆 ' + st.vincitore.name + ' vince il torneo e ' + st.vincitore.btn + ' BTN'
        : 'Torneo finito';
    const m = st.mano;
    const prossimo = st.inizio + (st.livello + 1) * LIVELLO - t;
    let r =
      'Bui ' +
      st.bui[0] +
      '/' +
      st.bui[1] +
      ' (salgono tra ' +
      mmss(prossimo) +
      ') · premio ' +
      st.premio +
      ' BTN';
    if (!m) {
      if (st.attesa) return r + ' · si aspetta un rientro: ' + mmss(st.attesa - t);
      return r;
    }
    if (m.fine && t >= m.fine.at) {
      const v = Object.entries(m.fine.vinto).filter(([, f]) => f > 0);
      const nomi = v.map(
        ([k, f]) => nomeDi(k) + ' vince ' + f + (m.fine.nomi?.[k] ? ' con ' + m.fine.nomi[k] : '')
      );
      return nomi.join(' · ');
    }
    r += ' · piatto ' + piatto();
    if (m.turno != null && !m.fine) {
      const resta = mmss(m.scade - t);
      if (t < m.scade - TURNO) r += ' · arrivano le carte';
      else if (io === m.turno) {
        const mv = mieMosse();
        r += ' · tocca a te (' + resta + ')' + (mv.chiama ? ' · da chiamare ' + mv.chiama : '');
      } else r += ' · tocca a ' + nomeDi(m.turno) + ' (' + resta + ')';
    }
    if (io >= 0) {
      const p = st.posti[io];
      r += ' · le tue fiches ' + p.fiches;
      if (p.fiches === 0 && !p.fuori && t < st.inizio + RIENTRO && !p.rientri)
        r += ' · puoi rientrare entro ' + mmss(st.inizio + RIENTRO - t);
    }
    return r;
  }
  function tastiera() {
    const io = mioIscritto();
    const seduto = mioPosto >= 0;
    for (const b of [...tIscrivi, tPronto, tRientra, tLascia, tChiama, tPunta, tAllin, tMostra])
      b.hidden = true;
    rilancioBox.hidden = true;
    if (!seduto || !st) return;
    const t = now();
    if (st.fase === 'iscrizioni') {
      if (io < 0 && !st.posti[mioPosto]) {
        const qs = st.quota ? [st.quota] : QUOTE;
        tIscrivi.forEach((b, i) => {
          b.hidden = !qs.includes(QUOTE[i]);
          b.textContent = (st.quota ? 'Iscriviti · ' : '') + QUOTE[i] + ' BTN';
        });
      } else if (io >= 0) {
        tPronto.hidden = false;
        tPronto.textContent = st.posti[io].pronto ? 'Non sono pronto' : 'Pronto';
      }
      return;
    }
    if (st.fase !== 'torneo' || io < 0) return;
    const p = st.posti[io];
    if (p.fiches === 0 && !p.fuori && !p.rientri && t < st.inizio + RIENTRO) {
      tRientra.hidden = false;
      tRientra.textContent = 'Rientra · ' + st.quota + ' BTN';
    }
    const m = st.mano;
    if (m?.fine && !m.fine.showdown && m.fine.vinto[io] && !m.fine.mostra?.[io]) tMostra.hidden = false;
    if (!tocca()) return;
    const mv = mieMosse();
    tLascia.hidden = false;
    tChiama.hidden = false;
    tChiama.textContent = (mv.check ? 'Check' : 'Chiama ' + mv.chiama) + kb('K');
    tAllin.hidden = false;
    if (mv.rilancio) {
      tPunta.hidden = false;
      rilancioBox.hidden = false;
      scorri.min = String(mv.rilancio.min);
      scorri.max = String(mv.rilancio.max);
      scorri.step = '1';
      const v = Number(scorri.value);
      if (
        !(v >= mv.rilancio.min && v <= mv.rilancio.max) ||
        scorri.dataset.mano !== m.n + ':' + m.giro + ':' + m.alto
      ) {
        scorri.value = String(mv.rilancio.min);
        scorri.dataset.mano = m.n + ':' + m.giro + ':' + m.alto;
      }
      mostraQuanto();
    }
  }
  addEventListener(
    'keydown',
    e => {
      if (mioPosto < 0 || !st || e.repeat || document.querySelector('dialog[open]')) return;
      if (/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '') && e.target !== scorri) return;
      const fai = {
        KeyX: () => tocca() && send({ action: 'lascia' }),
        KeyK: () => tocca() && send({ action: 'chiama' }),
        KeyR: () => tocca() && mieMosse()?.rilancio && send({ action: 'punta', a: Number(scorri.value) }),
        KeyA: () => tocca() && send({ action: 'allin' })
      }[e.code];
      if (!fai) return;
      fai();
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    true
  );

  // ---------- fiches: pila davanti a ogni posto, puntate del giro, piatto ----------
  // una pila di amount fiches: colonne (da 20) delle più grosse e poi delle più piccole, una accanto all'altra lungo dir
  function pila(at, amount, dir, seed) {
    if (!chipGeo || !at || amount <= 0) return;
    let rest = amount,
      col = 0;
    for (let ci = CHIPS.length - 1; ci >= 0; ci--) {
      let n = Math.floor(rest / CHIPS[ci]);
      rest -= n * CHIPS[ci];
      while (n > 0 && col < 8) {
        const h = Math.min(20, n);
        n -= h;
        const g = chipGeo[ci];
        for (let i = 0; i < h && g; i++) {
          const m = new THREE.Mesh(g.geometry, g.material);
          m.position.set(at.x + dir.x * col * 0.042, FZ + 0.0003 + i * CHIP_H, at.z + dir.z * col * 0.042);
          m.rotation.y = (i * 2.3 + seed) % 6;
          gruppoFiches.add(m);
        }
        col++;
      }
    }
  }
  // quanto mostrare nella pila di k: finché la mano non è finita sul tavolo, senza le vincite
  function fichesDi(k) {
    const p = st.posti[k];
    const f = st.mano?.fine;
    return p.fiches - (f && now() < f.at ? f.vinto[k] || 0 : 0);
  }
  function disegnaFiches() {
    gruppoFiches.clear();
    if (!st || st.fase !== 'torneo') return;
    const m = st.mano;
    const fine = m?.fine;
    const mostrataFine = fine && now() >= fine.at;
    for (let k = 0; k < SEATS; k++) {
      const p = st.posti[k];
      if (!p || p.fuori || !P.pila[k]) continue;
      // le colonne vanno di lato rispetto a chi è seduto
      const s = P.sedia[k];
      const lato = new THREE.Vector3(-s.z, 0, s.x).normalize();
      pila(P.pila[k], fichesDi(k), lato.clone().negate(), k); // le colonne lontano dalle carte
      if (m && !fine && m.puntate?.[k]) pila(P.puntata[k], m.puntate[k], lato, k + 3);
    }
    // il piatto: quello che è già nel piatto (le puntate dei giri finiti); a mano finita fino alla fine
    if (m && !mostrataFine) {
      const tot = piatto() - Object.values(fine ? {} : m.puntate || {}).reduce((a, b) => a + b, 0);
      pila(P.piatto, tot, new THREE.Vector3(1, 0, 0), 9);
    }
  }

  // ---------- carte ----------
  // chiave «k:i» (coperte del posto k) o «b:i» (comuni) → {g, carta, t0, da, a, su}
  const carte = new Map();
  const centro = () => new THREE.Vector3(P.centro.x, FZ + 0.05, P.centro.z);
  function posCoperta(k, i) {
    const c = P.carte[k] || P.centro;
    const s = P.sedia[k];
    const lato = new THREE.Vector3(-s.z, 0, s.x).normalize();
    return new THREE.Vector3(
      c.x + lato.x * (i - 0.5) * 0.068,
      FZ + 0.0006 + i * 0.0005,
      c.z + lato.z * (i - 0.5) * 0.068
    );
  }
  function posComune(i) {
    const k = mioPosto >= 0 ? mioPosto : 0;
    const s = P.sedia[k];
    const lato = new THREE.Vector3(-s.z, 0, s.x).normalize();
    return new THREE.Vector3(
      P.centro.x + lato.x * (i - 2) * 0.072,
      FZ + 0.0006,
      P.centro.z + lato.z * (i - 2) * 0.072
    );
  }
  function togli(chiave) {
    const o = carte.get(chiave);
    if (!o) return;
    gruppoCarte.remove(o.g);
    o.g.traverse(x => x.material?.dispose?.());
    carte.delete(chiave);
  }
  // una carta: c il valore (o -1 coperta), t0 quando arriva sul tavolo
  function carta(chiave, c, t0, a, giro, su) {
    let o = carte.get(chiave);
    if (o && o.carta !== c) {
      // la carta si scopre (era un dorso): la stessa, ma girata
      togli(chiave);
      o = null;
      t0 = Math.min(t0, now() - 1000);
    }
    if (!o) {
      const g = makeCard(c < 0 ? 0 : c);
      g.visible = false;
      gruppoCarte.add(g);
      o = { g, carta: c, t0, a, giro, su, suono: false };
      carte.set(chiave, o);
    }
    o.a = a;
    o.giro = giro;
    o.su = su;
  }
  function sincronizzaCarte() {
    const vuole = new Set();
    const m = st?.fase === 'torneo' ? st.mano : null;
    if (m) {
      const fine = m.fine;
      // le coperte: a chi è in mano e non ha lasciato; le mie scoperte (solo io le vedo), quelle mostrate a fine mano
      const ordine = [];
      for (let j = m.sb, i = 0; i < SEATS && ordine.length < m.inMano.length; i++, j = (j + 1) % SEATS)
        if (m.inMano.includes(j)) ordine.push(j);
      for (const k of m.inMano) {
        if (m.lasciato?.[k] && !fine?.mostra?.[k]) continue;
        const pos = ordine.indexOf(k);
        for (let i = 0; i < 2; i++) {
          const chiave = k + ':' + i;
          const mostra = fine?.mostra?.[k] && (now() >= fine.at || !fine.showdown) ? fine.mostra[k][i] : null;
          const mia = mie && mie.n === m.n && mie.posto === k ? mie.carte[i] : null;
          const c = mostra ?? mia ?? -1;
          const su = mostra != null || mia != null;
          vuole.add(chiave);
          carta(
            chiave,
            c,
            m.dateAt + (i * ordine.length + pos) * DEAL_STEP,
            posCoperta(k, i),
            giroVerso(k),
            su
          );
        }
      }
      m.board.forEach((c, i) => {
        const chiave = 'b:' + i;
        vuole.add(chiave);
        carta(chiave, c, m.boardAt[i], posComune(i), giroVerso(mioPosto >= 0 ? mioPosto : 0), true);
      });
    }
    for (const chiave of [...carte.keys()]) if (!vuole.has(chiave)) togli(chiave);
  }
  const VOLO = 0.35;
  function muoviCarte() {
    const t = now();
    for (const o of carte.values()) {
      const a = (t - o.t0) / 1000;
      if (a < 0) {
        o.g.visible = false;
        continue;
      }
      o.g.visible = true;
      if (!o.suono) {
        o.suono = true;
        if (a < 0.5) fruscio();
      }
      const k = Math.min(1, a / VOLO);
      const e = k * k * (3 - 2 * k);
      o.g.position.lerpVectors(centro(), o.a, e);
      o.g.position.y += Math.sin(Math.PI * k) * 0.05;
      o.g.rotation.y = o.giro;
      // coperte: il dorso in su; scoperte (le mie, le comuni, quelle mostrate) si girano arrivando
      o.g.userData.flip.rotation.z = o.su ? Math.PI * (1 - e) : Math.PI;
    }
  }

  // ---------- il bottone del mazziere ----------
  const bottoneVa = new THREE.Vector3();
  function muoviBottone(dt) {
    if (!bottone) return;
    const k = st?.fase === 'torneo' ? st.bottone : null;
    bottone.visible = k != null && !!P.bottone[k];
    if (!bottone.visible) return;
    bottoneVa.set(P.bottone[k].x, bottone.position.y, P.bottone[k].z);
    bottone.position.lerp(bottoneVa, Math.min(1, dt * 4));
  }
  if (bottone) bottone.visible = false;

  // ---------- stato dal server ----------
  function state(msg) {
    if (msg.type === 'poker-no') {
      avviso = msg.why === 'btn' && msg.quota ? 'Servono ' + msg.quota + ' BTN' : PERCHE[msg.why] || '';
      avvisoFino = Date.now() + 3500;
      return;
    }
    clockOff = (msg.now || Date.now()) - Date.now();
    st = msg;
    if (msg.mie !== undefined) mie = msg.mie;
    sincronizzaCarte();
    disegnaFiches();
  }

  // ---------- ogni passo ----------
  let fineVista = false;
  function update(dt, posto, vicino) {
    // seduto o alzato: il server lo sa (nel torneo chi si alza è assente)
    if (posto !== mioPosto) mioPosto = posto;
    if (vicino && (!st || Date.now() - chiesto > 20000) && Date.now() - chiesto > 4000) {
      chiesto = Date.now();
      send({ action: 'stato' });
    }
    if (st && sedutoDetto !== mioPosto) {
      if (mioPosto >= 0) send({ action: 'siedi', seat: mioPosto });
      else if (sedutoDetto >= 0) send({ action: 'alzati' });
      sedutoDetto = mioPosto;
    }
    if (!vicino) {
      box.hidden = true;
      return;
    }
    muoviCarte();
    muoviBottone(dt);
    // a fine mano, quando l'ultima carta è sul tavolo: le vincite nelle pile, le carte mostrate
    const fine = st?.mano?.fine;
    const vista = !!fine && now() >= fine.at;
    if (vista !== fineVista) {
      fineVista = vista;
      sincronizzaCarte();
      disegnaFiches();
      if (vista && finitaVista !== st.mano.n && mioIscritto() >= 0) {
        finitaVista = st.mano.n;
        if (fine.vinto[mioIscritto()]) fruscio(0.3, 4200, 0.2);
      }
    }
    // tempi finiti: un telefono nella sala qualsiasi lo dice al server
    const t = now();
    const m = st?.mano;
    const scaduto =
      st &&
      ((st.fase === 'torneo' &&
        ((m && !m.fine && m.turno != null && t >= m.scade) ||
          (m?.fine && t >= m.fine.at + PAUSA) ||
          (!m && (!st.attesa || t >= st.attesa)))) ||
        (st.fase === 'finito' && t >= st.finitoAt + FINE_TORNEO));
    if (scaduto && Date.now() - tempoMandato > 1500 + Math.random() * 1000) {
      tempoMandato = Date.now();
      send({ action: 'tempo' });
    }
    // la riga: seduti al tavolo, o vicini se c'è un torneo
    box.hidden = !(mioPosto >= 0 || (st && st.fase !== 'iscrizioni'));
    if (!box.hidden) {
      riga.textContent = Date.now() < avvisoFino ? avviso : testoRiga();
      tastiera();
    }
  }
  addEventListener('binottoland-poker', e => state(e.detail));
  if (location.pathname.includes('/_prova')) window.pokerProva = { st: () => st, mie: () => mie, carte, P };
  return { update, state };
}
