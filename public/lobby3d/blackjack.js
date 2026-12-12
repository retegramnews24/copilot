// Blackjack della sala giochi (docs/blackjack.md). Modello models/blackjack.glb (blender/blackjack.blend), regole in
// ../blackjack-rules.js; il server è server/club/club-blackjack.js (messaggio {type: 'blackjack', action}). Qui: il
// tavolo nella sala, gli sgabelli che girano, le carte che escono dal sabot e arrivano sul panno una alla volta, le
// fiches nei cerchi e la pila davanti a ogni posto, i tasti (fiche, togli, dai le carte, carta, stai, raddoppia,
// dividi, resa, assicurazione). Dopo una divisione le mani di un posto stanno una accanto all'altra (le carte scivolano
// al loro posto), l'assicurazione è una pila a sinistra del cerchio, verso il banco.
// createBlackjack(gltf, deps) → {root, seat(i) (il controllo di un posto per le macchinette), update(dt), state(msg),
// view(i) (dove guarda la visuale da seduti), tap(hit), leave(), key(code), seatPose(), mySeat()}.
import * as THREE from 'three';
import {
  SEATS,
  CHIPS,
  BUY,
  MAX_BET,
  DEAL_STEP,
  END_TIME,
  RANKS,
  SUITS,
  isRed,
  handValue,
  isBlackjack,
  canHit,
  canDouble,
  canSplit,
  canSurrender,
  canInsure,
  insuranceCost
} from '../blackjack-rules.js?v=b75a9bb4c6';
import { compraFiches, targhette } from './plancia.js?v=30f0f0f653';
import { unisciPerMateriale } from './unisci.js?v=21c43f63d6';

const FZ = 0.86; // altezza del panno
const CHIP_H = 0.0034;
const CARD_W = 0.063,
  CARD_H = 0.088;
// da coordinate del tavolo di Blender (x, y, z in alto) a quelle del modello in three (x, y in alto, z = -y)
const v3 = (x, y, z) => new THREE.Vector3(x, z, -y);
// dal modello (blender/blackjack_build.py, PUNTATE): i cerchi delle puntate, posti da sinistra a destra guardando dai
// giocatori; il sabot; dove il banco mette le sue carte
const BETS = [
  [-0.488, 0.006],
  [-0.27, -0.153],
  [0, -0.21],
  [0.27, -0.153],
  [0.488, 0.006]
];
const SHOE = [0.47, 0.25];
const DEALER = [-0.1, 0.2];
// per ogni posto: u verso il banco, r alla destra di chi è seduto
const AXES = BETS.map(([x, y]) => {
  const ux = -x,
    uy = 0.55 - y,
    l = Math.hypot(ux, uy);
  return { u: [ux / l, uy / l], r: [uy / l, -ux / l] };
});

// ---------- carte disegnate (una immagine per carta, fatte quando servono) ----------
const faces = new Map();
let backTex = null;
function cardCanvas() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 358;
  const g = c.getContext('2d');
  g.beginPath();
  g.roundRect(4, 4, 248, 350, 22);
  return { c, g };
}
function faceTex(card) {
  if (faces.has(card)) return faces.get(card);
  const { c, g } = cardCanvas();
  g.fillStyle = '#fbf8f0';
  g.fill();
  g.lineWidth = 3;
  g.strokeStyle = '#c9c2b0';
  g.stroke();
  const rank = RANKS[card % 13],
    suit = SUITS[Math.floor(card / 13) % 4];
  g.fillStyle = isRed(card) ? '#c21d2a' : '#16161a';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const corner = () => {
    g.font = 'bold 62px Georgia, serif';
    g.fillText(rank, 44, 54);
    g.font = '50px Georgia, serif';
    g.fillText(suit, 44, 110);
  };
  corner();
  g.save();
  g.translate(256, 358);
  g.rotate(Math.PI);
  corner();
  g.restore();
  // in mezzo: il seme grande, o la lettera della figura dentro una cornice
  if (card % 13 >= 10) {
    g.lineWidth = 4;
    g.strokeStyle = g.fillStyle;
    g.strokeRect(70, 70, 116, 218);
    g.font = 'bold 120px Georgia, serif';
    g.fillText(rank, 128, 160);
    g.font = '70px Georgia, serif';
    g.fillText(suit, 128, 250);
  } else {
    g.font = (card % 13 === 0 ? 170 : 130) + 'px Georgia, serif';
    g.fillText(suit, 128, 186);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  faces.set(card, t);
  return t;
}
function backTexture() {
  if (backTex) return backTex;
  const { c, g } = cardCanvas();
  g.fillStyle = '#fbf8f0';
  g.fill();
  g.fillStyle = '#a3202c';
  g.beginPath();
  g.roundRect(18, 18, 220, 322, 12);
  g.fill();
  g.strokeStyle = 'rgba(255,230,200,0.55)';
  g.lineWidth = 3;
  for (let k = -360; k < 600; k += 22) {
    g.beginPath();
    g.moveTo(k, 0);
    g.lineTo(k + 358, 358);
    g.moveTo(k + 358, 0);
    g.lineTo(k, 358);
    g.stroke();
  }
  g.fillStyle = '#fbf8f0';
  g.font = 'bold 90px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('B', 128, 182);
  backTex = new THREE.CanvasTexture(c);
  backTex.colorSpace = THREE.SRGBColorSpace;
  return backTex;
}
const cardGeo = new THREE.PlaneGeometry(CARD_W, CARD_H);
// le fiches del modello (1 · 5 · 10 · 25), anche per il poker della sala segreta (poker.js): arrivano col tavolo
let fichePronte = null;
export const ficheBlackjack = new Promise(r => (fichePronte = r));
// una carta: fronte in su, la cima verso -z del gruppo (cioè verso +y del tavolo di Blender); la usa anche il poker
export function makeCard(card) {
  const g = new THREE.Group();
  const flip = new THREE.Group();
  const front = new THREE.Mesh(
    cardGeo,
    new THREE.MeshStandardMaterial({ map: faceTex(card), roughness: 0.55 })
  );
  front.rotation.x = -Math.PI / 2;
  const back = new THREE.Mesh(
    cardGeo,
    new THREE.MeshStandardMaterial({ map: backTexture(), roughness: 0.55 })
  );
  back.rotation.x = Math.PI / 2;
  back.position.y = -0.0002;
  flip.add(front, back);
  g.add(flip);
  g.userData.flip = flip;
  return g;
}

export function createBlackjack(
  gltf,
  {
    send = () => {},
    notice = () => {},
    sound = () => {},
    audio = () => null, // l'AudioContext se si può suonare (suoni accesi, vicino al tavolo)
    el,
    dock,
    touch,
    me = () => null,
    wallet = () => null,
    refresh = () => {}
  } = {}
) {
  const root = gltf.scene;
  const part = n => root.getObjectByName(n);
  const panno = part('panno');
  root.traverse(o => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true;
  });
  panno?.traverse(o => {
    const map = o.isMesh && o.material?.map;
    if (map) {
      map.anisotropy = 16;
      map.needsUpdate = true;
    }
  });
  const chipGeo = CHIPS.map(v => {
    const o = part('fiche_' + v);
    if (o) o.visible = false;
    let g = null;
    o?.traverse(x => x.isMesh && !g && (g = x));
    return g;
  });
  fichePronte(chipGeo);
  // sgabelli girevoli: si girano verso il tavolo da occupati, un po' storti da liberi
  const stools = Array.from({ length: SEATS }, (_, i) => {
    const o = part('sgabello_' + i);
    return (
      o && { o, base: o.rotation.y, a: o.rotation.y, v: 0, rest: (((i * 37) % 9) - 4) * 0.08, busy: false }
    );
  });
  const chipsGroup = new THREE.Group();
  const cardsGroup = new THREE.Group();
  root.add(chipsGroup, cardsGroup);
  // i pezzi fermi del tavolo: un pezzo per materiale (unisci.js; 12 dicembre 2026 notte, da 39 a 30 disegni,
  // immagine identica). Restano a parte il panno (si tocca per puntare), gli sgabelli girevoli, le fiches da copiare,
  // fiches e carte in gioco e i pezzi del tappeto (macchinette.js li cerca per nome)
  unisciPerMateriale(root, {
    lascia: [panno, chipsGroup, cardsGroup, ...stools.map(s => s?.o), ...CHIPS.map(v => part('fiche_' + v))],
    tranne: o => o.name.startsWith('tappeto')
  });

  let st = null,
    clockOff = 0,
    mySeat = -1,
    chip = 5,
    tickSent = 0,
    toldRound = null;
  const now = () => Date.now() + clockOff;

  // ---------- suoni: la carta che scivola, la fiche ----------
  function swish(ctx, t0, dur = 0.12, f = 2400, gain = 0.18) {
    const n = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = f;
    bp.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(bp).connect(g).connect(ctx.destination);
    src.start(t0);
  }
  const cardSound = () => {
    const ctx = audio();
    if (ctx) swish(ctx, ctx.currentTime);
  };
  const chipSound = () => {
    const ctx = audio();
    if (ctx) swish(ctx, ctx.currentTime, 0.05, 5200, 0.25);
  };

  // ---------- tasti ----------
  const mk = (txt, fn) => {
    const b = document.createElement('button');
    b.textContent = txt;
    b.onclick = fn;
    targhette(b);
    return b;
  };
  // Plancia (plancia.js, docs/tasti.md): dall'alto la scritta dello stato, le fiches (scelte), le mosse della fase e
  // «Compra fiches», un tasto solo che apre le scelte
  const row = cls => {
    const d = document.createElement('div');
    d.hidden = true;
    d.className = cls;
    return d;
  };
  const scelte = row('l3d-scelte'),
    bar = row('l3d-mosse');
  const chipBtns = CHIPS.map((v, i) =>
    mk('Fiche ' + v + (touch ? '' : ' (' + (i + 1) + ')'), () => setChip(v))
  );
  const clearBtn = mk('Togli' + (touch ? '' : ' (T)'), () => send({ type: 'blackjack', action: 'togli' }));
  const dealBtn = mk('Dai le carte' + (touch ? '' : ' (Spazio)'), () => act('dai'));
  const hitBtn = mk('Carta' + (touch ? '' : ' (Spazio)'), () => act('carta'));
  const standBtn = mk('Stai' + (touch ? '' : ' (S)'), () => act('stai'));
  const doubleBtn = mk('Raddoppia' + (touch ? '' : ' (D)'), () => act('raddoppia'));
  const splitBtn = mk('Dividi' + (touch ? '' : ' (P)'), () => act('dividi'));
  const giveUpBtn = mk('Resa' + (touch ? '' : ' (R)'), () => act('resa'));
  const insureBtn = mk('', () => act('assicura'));
  scelte.append(...chipBtns);
  bar.append(clearBtn, dealBtn, hitBtn, standBtn, doubleBtn, splitBtn, giveUpBtn, insureBtn);
  const buyBar = document.createElement('div');
  const buyLabel = document.createElement('span');
  buyLabel.textContent = 'Compra fiches:';
  buyLabel.style.cssText = 'flex-basis:100%;text-align:center;color:#ffe9a8;font-weight:600';
  const buyBtns = BUY.map(n => mk(n + ' BTN', () => send({ type: 'blackjack', action: 'compra', btn: n })));
  const coinBtn = mk('', () => send({ type: 'blackjack', action: 'compra', gettoni: true }));
  buyBar.append(buyLabel, ...buyBtns, coinBtn);
  const compra = el ? compraFiches(buyBar, el) : { btn: document.createElement('button'), mostra() {} };
  bar.append(compra.btn);
  const info = document.createElement('div');
  info.hidden = true;
  info.className = 'l3d-stato';
  dock?.append(info, scelte, bar);
  function setChip(v) {
    chip = v;
    buttons();
  }
  function act(a) {
    if (mySeat < 0 || !st) return;
    send({ type: 'blackjack', action: a });
  }
  const seated = () => (st?.seats || []).filter(Boolean).length;
  // le carte iniziali: n giocatori, poi il banco, poi la seconda a ognuno (una ogni DEAL_STEP da dealtAt)
  const dealtEnd = () => (st?.dealtAt || 0) + (2 * (st?.order?.length || 0) + 1) * DEAL_STEP;
  // il banco ha finito di prendere carte: i risultati si possono far vedere
  const shown = () => st?.fase === 'fine' && now() >= st.finishAt;
  const pileOf = i =>
    (st?.fase === 'fine' && !shown() ? (st.prima?.[i] ?? st.fiches?.[i]) : st?.fiches?.[i]) || 0;
  const ESITO = {
    blackjack: 'Blackjack!',
    vinta: 'Vinta',
    pari: 'Pari',
    persa: 'Persa',
    sballata: 'Sballata',
    resa: 'Resa'
  };
  // gli esiti delle mani di un posto («Vinta · Persa»), l'assicurazione e quanto torna
  function results(hand) {
    if (!hand) return '';
    let t = hand.mani.map(m => ESITO[m.esito] || '').join(' · ');
    if (hand.ins) t += ' · assicurazione ' + (hand.insBack ? '+' + hand.insBack : 'persa');
    return t + (hand.back ? ' · +' + hand.back + ' fiches' : '');
  }
  function buttons() {
    const at = mySeat >= 0;
    bar.hidden = info.hidden = !at;
    if (!at) {
      scelte.hidden = true;
      compra.mostra(false);
      return;
    }
    const w = wallet();
    buyBtns.forEach((b, i) => (b.disabled = Number.isInteger(w?.btn) && w.btn < BUY[i]));
    const coins = w?.gettoni | 0;
    coinBtn.hidden = !coins;
    coinBtn.textContent = coins + (coins === 1 ? ' gettone' : ' gettoni');
    chipBtns.forEach((b, i) => b.classList.toggle('scelto', CHIPS[i] === chip));
    const betting = st?.fase === 'puntate';
    // le fiches e «Compra fiches» solo mentre si punta: quando tocca a te restano le mosse (la pila è più bassa)
    scelte.hidden = !betting;
    compra.mostra(betting);
    const mine = st?.bets?.[mySeat] || 0;
    const hand = st?.hands?.[mySeat];
    const part = hand?.mani?.[hand.cur]; // la mano che si gioca
    const myTurn = st?.fase === 'gioco' && st.turn === mySeat && now() >= dealtEnd() && !!part;
    const pile = pileOf(mySeat);
    clearBtn.hidden = !betting;
    clearBtn.disabled = !mine;
    dealBtn.hidden = !betting || seated() > 1;
    dealBtn.disabled = !mine;
    standBtn.hidden = !myTurn;
    hitBtn.hidden = !myTurn || !canHit(part);
    doubleBtn.hidden = !myTurn || !canDouble(part);
    splitBtn.hidden = !myTurn || !canSplit(hand, part);
    giveUpBtn.hidden = !myTurn || !canSurrender(hand, part);
    insureBtn.hidden = !myTurn || !canInsure(hand, part, st.dealer);
    if (myTurn) {
      doubleBtn.disabled = splitBtn.disabled = pile < part.bet;
      const cost = insuranceCost(part.bet);
      insureBtn.disabled = pile < cost;
      // col blackjack in mano l'assicurazione è il «pari soldi»
      insureBtn.textContent =
        (isBlackjack(part.cards) ? 'Pari soldi' : 'Assicurazione ' + cost) + (touch ? '' : ' (A)');
    }
    let txt;
    if (betting) {
      txt = 'Fiches ' + pile + ' · puntata ' + mine + ' / ' + MAX_BET + ' · fiche ' + chip;
      if (!pile && !mine) txt = 'Compra le fiches per giocare (1 BTN = 5 fiches)';
      else if (st.endsAt)
        txt = 'Carte tra ' + Math.max(0, Math.ceil((st.endsAt - now()) / 1000)) + ' s · ' + txt;
      else if (seated() > 1) txt = 'Tocca il panno per puntare: alla prima fiche partono 20 secondi · ' + txt;
      else txt = 'Tocca il panno per puntare · ' + txt;
    } else if (st?.fase === 'gioco') {
      const n = hand?.mani.length || 0;
      // i punteggi delle mie mani (le carte già arrivate sul tavolo)
      const vals = hand ? hand.mani.map((_, p) => handValue(visibleCards(mySeat, p)).total) : [];
      const who = st.seats[st.turn]?.name || st.hands[st.turn]?.name || 'un giocatore';
      if (now() < dealtEnd()) txt = 'Il banco dà le carte…';
      else if (myTurn)
        txt =
          'Tocca a te · ' +
          (n > 1 ? 'mano ' + (hand.cur + 1) + ' di ' + n + ': ' : 'hai ') +
          vals[hand.cur] +
          ' · ' +
          Math.max(0, Math.ceil((st.endsAt - now()) / 1000)) +
          ' s (poi stai)';
      else txt = (hand ? 'Hai ' + vals.join(' e ') + ' · ' : '') + 'tocca a ' + who;
      if (hand?.ins) txt += ' · assicurato';
      txt += ' · fiches ' + pile;
    } else if (st?.fase === 'fine') {
      const bank = handValue(visibleDealer()).total;
      if (!shown()) txt = 'Gioca il banco: ' + bank;
      else {
        const e = results(hand);
        txt = 'Banco ' + (bank > 21 ? 'sballato' : bank) + (e ? ' · ' + e : '') + ' · fiches ' + pile;
      }
    } else txt = '';
    info.textContent = txt;
  }

  // ---------- fiches: nel cerchio la puntata, accanto la pila del posto ----------
  function stack(x, y, amount, seed, max = 40) {
    let rest = amount,
      h = 0;
    for (let ci = CHIPS.length - 1; ci >= 0; ci--)
      while (rest >= CHIPS[ci] && h < max) {
        rest -= CHIPS[ci];
        const g = chipGeo[ci];
        if (!g) continue;
        const m = new THREE.Mesh(g.geometry, g.material);
        m.position.copy(v3(x, y, FZ + h * CHIP_H + 0.0003));
        m.rotation.y = (h * 1.7 + seed) % 6;
        chipsGroup.add(m);
        h++;
      }
  }
  function drawChips() {
    chipsGroup.clear();
    for (let i = 0; i < SEATS; i++) {
      if (!st?.seats?.[i]) continue;
      const [bx, by] = BETS[i];
      const { u, r } = AXES[i];
      // la pila: colonne da 25, 10, 5 e 1 accanto al cerchio, verso il bordo
      let rest = pileOf(i);
      for (let ci = CHIPS.length - 1, col = 0; ci >= 0; ci--, col++) {
        const many = Math.min(20, Math.floor(rest / CHIPS[ci]));
        rest -= Math.floor(rest / CHIPS[ci]) * CHIPS[ci];
        const off = -0.1 - col * 0.042;
        const px = bx + r[0] * off - u[0] * 0.04,
          py = by + r[1] * off - u[1] * 0.04;
        for (let h = 0; h < many; h++) {
          const g = chipGeo[ci];
          if (!g) continue;
          const m = new THREE.Mesh(g.geometry, g.material);
          m.position.copy(v3(px, py, FZ + h * CHIP_H + 0.0003));
          m.rotation.y = (h * 2.3 + i) % 6;
          chipsGroup.add(m);
        }
      }
    }
    // le puntate: nel cerchio (in gioco: quella di ogni mano, raddoppio compreso, una pila per mano dopo una divisione);
    // a mano finita le vincite restano lì finché non si punta di nuovo. L'assicurazione a sinistra, verso il banco.
    for (let i = 0; i < SEATS; i++) {
      const [bx, by] = BETS[i];
      const { u, r } = AXES[i];
      const hand = st?.hands?.[i];
      if (st?.fase === 'puntate' || !hand) {
        if (st?.fase === 'puntate' && st.bets?.[i]) stack(bx, by, st.bets[i], i);
        continue;
      }
      const n = hand.mani.length;
      hand.mani.forEach((m, p) => {
        const amount = shown() ? m.back || 0 : m.bet;
        const off = spread(p, n) * 0.8;
        if (amount) stack(bx + r[0] * off, by + r[1] * off, amount, i + p);
      });
      const ins = shown() ? hand.insBack || 0 : hand.ins || 0;
      if (ins) stack(bx - r[0] * 0.1 + u[0] * 0.07, by - r[1] * 0.1 + u[1] * 0.07, ins, i + 7);
    }
  }
  // dopo una divisione: quanto si sposta di lato la mano p di n (verso la destra di chi è seduto)
  const spread = (p, n) => (p - (n - 1) / 2) * 0.072;

  // ---------- carte: arrivano dal sabot ----------
  // «posto:mano:indice:carta» o «b:0:indice:carta» → {g, key, card, from, to, t0}; from: da dove scivola (una carta che
  // cambia posto dopo una divisione), se no arriva dal sabot
  const cardObjs = new Map();
  // quando arriva la carta k della mano p (le prime due seguono il giro del banco, le altre quando il server le manda)
  function arrival(seatOrBank, p, k) {
    if (!st?.dealtAt) return 0;
    const n = st.order?.length || 0;
    if (seatOrBank === 'b') {
      if (k === 0) return st.dealtAt + n * DEAL_STEP;
      return (st.dealerAt || 0) + (k - 1) * DEAL_STEP;
    }
    const j = st.order.indexOf(seatOrBank);
    if (p === 0 && k === 0) return st.dealtAt + j * DEAL_STEP;
    // la seconda carta del giro, se la mano non è stata divisa (dopo, al suo posto c'è una carta nuova)
    if (p === 0 && k === 1 && st.hands?.[seatOrBank]?.mani.length === 1)
      return st.dealtAt + (n + 1 + j) * DEAL_STEP;
    return 0;
  }
  const cardId = (key, p, k, c) => key + ':' + p + ':' + k + ':' + c;
  const arrived = (key, p, k, c) => now() >= (cardObjs.get(cardId(key, p, k, c))?.t0 ?? arrival(key, p, k));
  const visibleCards = (i, p) => (st?.hands?.[i]?.mani[p]?.cards || []).filter((c, k) => arrived(i, p, k, c));
  const visibleDealer = () => (st?.dealer || []).filter((c, k) => arrived('b', 0, k, c));
  // dove sta la carta k della mano p di n: le mani divise una accanto all'altra, le carte più strette
  function cardPlace(key, p, k, n) {
    if (key === 'b') return { x: DEALER[0] + k * 0.05, y: DEALER[1], yaw: 0, h: k };
    const [bx, by] = BETS[key];
    const { u, r } = AXES[key];
    const side = n > 1 ? spread(p, n) + k * 0.012 : k * 0.022,
      up = 0.115 + k * (n > 1 ? 0.02 : 0.012);
    return {
      x: bx + u[0] * up + r[0] * side,
      y: by + u[1] * up + r[1] * side,
      yaw: Math.atan2(-u[0], u[1]),
      h: k
    };
  }
  function syncCards() {
    const want = new Map();
    for (const [k, h] of Object.entries(st?.hands || {}))
      h.mani.forEach((m, p) =>
        m.cards.forEach((c, i) => want.set(cardId(Number(k), p, i, c), [Number(k), p, i, c, h.mani.length]))
      );
    (st?.dealer || []).forEach((c, i) => want.set(cardId('b', 0, i, c), ['b', 0, i, c, 1]));
    const gone = [...cardObjs].filter(([id]) => !want.has(id));
    for (const [id, [key, p, k, card, n]] of want) {
      const to = cardPlace(key, p, k, n);
      let o = cardObjs.get(id);
      if (!o) {
        // la stessa carta dello stesso posto in un'altra mano (una divisione): la si sposta invece di farne una nuova
        const j = gone.findIndex(([, x]) => x.key === key && x.card === card && x.round === st.round);
        if (j >= 0) {
          o = gone[j][1];
          cardObjs.delete(gone[j][0]);
          gone.splice(j, 1);
          cardObjs.set(id, o);
        }
      }
      if (!o) {
        const g = makeCard(card);
        g.visible = false;
        cardsGroup.add(g);
        const t0 = arrival(key, p, k) || now();
        cardObjs.set(id, { g, key, card, round: st.round, to, from: null, t0, sounded: false });
      } else if (o.to.x !== to.x || o.to.y !== to.y || o.to.h !== to.h) {
        // già sul tavolo: scivola al posto nuovo
        if (now() >= o.t0 + FLY * 1000) {
          o.from = o.g.position.clone();
          o.t0 = now();
        }
        o.to = to;
      }
    }
    for (const [id, o] of gone) {
      cardsGroup.remove(o.g);
      o.g.traverse(x => x.material?.dispose?.());
      cardObjs.delete(id);
    }
  }
  const FLY = 0.38; // secondi di volo dal sabot al posto
  const shoeAt = v3(SHOE[0], SHOE[1], FZ + 0.06);
  function moveCards() {
    const t = now();
    for (const o of cardObjs.values()) {
      const a = (t - o.t0) / 1000;
      if (a < 0) {
        o.g.visible = false;
        continue;
      }
      o.g.visible = true;
      if (!o.sounded) {
        o.sounded = true;
        if (a < 0.5) cardSound();
      }
      const k = Math.min(1, a / FLY);
      const e = k * k * (3 - 2 * k);
      const to = v3(o.to.x, o.to.y, FZ + 0.0006 + o.to.h * 0.0007);
      o.g.position.lerpVectors(o.from || shoeAt, to, e);
      o.g.position.y += Math.sin(Math.PI * k) * (o.from ? 0.015 : 0.05);
      o.g.rotation.y = o.to.yaw;
      // esce coperta dal sabot e si gira in volo (quella che scivola è già girata)
      o.g.userData.flip.rotation.z = o.from ? 0 : Math.PI * (1 - e);
    }
  }

  // ---------- stato dal server ----------
  function state(msg) {
    if (msg.type === 'blackjack-no') {
      const why = {
        occupato: 'Posto occupato',
        fiches: 'Non hai abbastanza fiches: comprale con i BTN',
        btn: 'Non hai abbastanza BTN',
        gettoni: 'Non hai gettoni nel saldo',
        massimo: 'Al massimo ' + MAX_BET + ' fiches a mano',
        raddoppio: 'Si raddoppia solo sulle prime due carte',
        dividi: 'Si divide solo una coppia sulle prime due carte, fino a 4 mani',
        resa: 'La resa solo sulle prime due carte, prima di dividere',
        assicura: "L'assicurazione solo con l'asso del banco, sulle prime due carte",
        cambio:
          'Fiches cambiate: ' +
          msg.fiches +
          ' fiches = ' +
          [msg.btn ? msg.btn + ' BTN' : '', msg.gettoni ? msg.gettoni + ' gettoni' : '']
            .filter(Boolean)
            .join(' e ')
      }[msg.why];
      if (why) notice(why, 'info');
      return;
    }
    clockOff = (msg.now || Date.now()) - Date.now();
    st = msg;
    const id = String(me()?.id ?? '');
    mySeat = st.seats.findIndex(p => p && String(p.id) === id);
    stools.forEach((c, i) => {
      if (!c) return;
      const busy = !!st.seats[i];
      if (c.busy && !busy) c.v += (i % 2 ? 1 : -1) * (2.5 + Math.random() * 1.5);
      c.busy = busy;
    });
    syncCards();
    drawChips();
    buttons();
    refresh();
  }

  // ---------- animazione ----------
  let wasShown = false;
  function update(dt) {
    for (const c of stools) {
      if (!c) continue;
      const target = c.base + (c.busy ? 0 : c.rest);
      c.v += (-(c.a - target) * 6 - c.v * 2.2) * dt;
      c.a += c.v * dt;
      c.o.rotation.y = c.a;
    }
    moveCards();
    // a fine mano, quando l'ultima carta del banco è arrivata: le vincite nei cerchi e nella pila, e l'avviso
    const sh = shown();
    if (sh !== wasShown) {
      wasShown = sh;
      drawChips();
      const hand = st?.hands?.[mySeat];
      if (sh && hand && toldRound !== st.round) {
        toldRound = st.round;
        notice(results(hand), 'info');
      }
    }
    // tempi finiti (puntate in compagnia, turno di qualcuno, risultati): un telefono seduto qualsiasi lo dice al server
    const t = now();
    const due =
      st &&
      ((st.fase === 'puntate' && st.endsAt && t >= st.endsAt) ||
        (st.fase === 'gioco' && st.endsAt && t >= st.endsAt) ||
        (st.fase === 'fine' && t >= st.finishAt + END_TIME));
    if (due && mySeat >= 0 && Date.now() - tickSent > 1500) {
      tickSent = Date.now();
      send({ type: 'blackjack', action: 'tempo' });
    }
    if (mySeat >= 0) buttons();
  }

  // ---------- un tocco sul panno: la fiche nel proprio cerchio ----------
  function tap(hit) {
    if (mySeat < 0 || !hit || st?.fase !== 'puntate') return false;
    let o = hit.object;
    while (o && o !== panno) o = o.parent;
    if (!o) return false;
    if (drag) pendingBet = true;
    else bet();
    return true;
  }
  function bet() {
    send({ type: 'blackjack', action: 'punta', amount: chip });
    chipSound();
  }
  // ---------- vista libera da seduti (come alla roulette) ----------
  let yawOff = 0,
    pitchOff = 0,
    drag = null,
    pendingBet = false,
    seatedHere = false;
  function turn(dx, dy) {
    yawOff = (yawOff - dx) % (2 * Math.PI);
    pitchOff = Math.max(-1.1, Math.min(1.1, pitchOff - dy));
  }
  function resetLook() {
    yawOff = pitchOff = 0;
    drag = null;
    pendingBet = false;
  }
  addEventListener(
    'pointerdown',
    e => {
      if ((mySeat < 0 && !seatedHere) || e.target?.tagName !== 'CANVAS') return;
      drag = { x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
    },
    true
  );
  addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 8) return;
    drag.moved = true;
    turn(dx * 0.006, dy * 0.006);
    drag.x = e.clientX;
    drag.y = e.clientY;
  });
  const endDrag = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const tapped = !drag.moved && e.type === 'pointerup' && pendingBet;
    drag = null;
    pendingBet = false;
    if (tapped && mySeat >= 0) bet();
  };
  addEventListener('pointerup', endDrag);
  addEventListener('pointercancel', endDrag);
  function key(code) {
    const d = /^(Digit|Numpad)([1-4])$/.exec(code);
    const arrows = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] };
    const playing = st?.fase === 'gioco';
    if (arrows[code]) turn(...arrows[code]);
    else if (d) setChip(CHIPS[Number(d[2]) - 1]);
    else if (code === 'Space' || code === 'Enter') act(playing ? 'carta' : 'dai');
    else if (code === 'KeyS' && playing) act('stai');
    else if (code === 'KeyD' && playing) act('raddoppia');
    else if (code === 'KeyP' && playing) act('dividi');
    else if (code === 'KeyR' && playing) act('resa');
    else if (code === 'KeyA' && playing) act('assicura');
    else if (code === 'KeyT') send({ type: 'blackjack', action: 'togli' });
    else return false;
    return true;
  }
  // il controllo di un posto, con i comandi che le macchinette si aspettano
  const seatCtl = Array.from({ length: SEATS }, (_, i) => ({
    root,
    blackjack: true,
    seat: i,
    enter() {
      resetLook();
      seatedHere = true;
      notice(
        touch
          ? 'Trascina il dito per guardarti intorno'
          : 'Trascina col mouse o usa le frecce per guardarti intorno',
        'info'
      );
      send({ type: 'blackjack', action: 'siedi', seat: i });
      if (stools[i]) stools[i].v += 1.5;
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
  // la posa che vedono gli altri: seduti sullo sgabello (la seduta è a 68 cm, la posa «seat» è fatta per 44 cm:
  // 24 cm più su; anche gli occhi della visuale da seduti, 85 cm sopra la seduta come in movimento.js)
  const SEAT_Y = 0.24;
  function seatPose() {
    const c = mySeat >= 0 && stools[mySeat]?.o;
    if (!c) return null;
    const p = c.getWorldPosition(new THREE.Vector3());
    const center = root.localToWorld(v3(0, 0.0, FZ));
    const r = v => Math.round(v * 20) / 20;
    const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
    return {
      station: 'seat',
      x: r(p.x),
      z: r(p.z),
      y: SEAT_Y,
      yaw: r(Math.atan2(p.x - center.x, p.z - center.z)),
      look: r(wrap(yawOff)),
      pitch: r(-pitchOff)
    };
  }
  function leave() {
    camReady = false;
    resetLook();
    seatedHere = false;
    send({ type: 'blackjack', action: 'alzati' });
    mySeat = -1;
    buttons();
  }
  // dove guarda la visuale da seduti: dagli occhi sullo sgabello verso il centro del panno
  const camEye = new THREE.Vector3(),
    camLook = new THREE.Vector3(),
    lookDir = new THREE.Vector3(),
    outLook = new THREE.Vector3();
  let camReady = false;
  function view(i) {
    const c = stools[i]?.o;
    if (!c) return null;
    const seatPos = c.getWorldPosition(new THREE.Vector3());
    const center = root.localToWorld(v3(0, 0.05, FZ));
    const d = seatPos.clone().sub(center).setY(0).normalize();
    const eye = seatPos
      .clone()
      .sub(d.multiplyScalar(0.06))
      .setY(SEAT_Y + 1.29);
    if (!camReady) {
      camEye.copy(eye);
      camLook.copy(center);
      camReady = true;
    }
    camEye.lerp(eye, 0.08);
    camLook.lerp(center, 0.08);
    lookDir.copy(camLook).sub(camEye);
    const len = lookDir.length() || 1;
    const yaw = Math.atan2(lookDir.x, lookDir.z) + yawOff,
      pitch = Math.max(-1.45, Math.min(1.45, Math.asin(lookDir.y / len) + pitchOff));
    outLook.set(
      camEye.x + Math.sin(yaw) * Math.cos(pitch) * len,
      camEye.y + Math.sin(pitch) * len,
      camEye.z + Math.cos(yaw) * Math.cos(pitch) * len
    );
    return { eye: camEye, look: outLook };
  }
  send({ type: 'blackjack', action: 'stato' });
  return {
    root,
    seat: i => seatCtl[i],
    update,
    state,
    tap,
    key,
    leave,
    view,
    mySeat: () => mySeat,
    buttons,
    seatPose
  };
}
