// Risiko (docs/risiko.md): menu, turni e comandi. Le regole stanno in regole.js, il computer in ia.js, la mappa in
// mappa-vista.js. Da soli e sullo stesso telefono la partita vive qui e si salva su questo dispositivo. Online la
// tiene il server (server/games/risiko-server.js): l'app (risiko-link.js) manda qui lo stato e porta via le mosse coi
// messaggi «ris:…».
import { MAPPE } from './mappe.js?v=d80fc49ae6';
import * as R from './regole.js?v=55ebadf912';
import { mossaIA, probabilita } from './ia.js?v=c54da518c5';
import { creaMappa, anteprima, TINTE } from './mappa-vista.js?v=fb57c013db';
import { suona, acceso, accendi } from './suoni.js?v=d2ad02357a';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// dentro l'app solo se la pagina attorno è dello stesso sito: in un riquadro di altri (l'anteprima) si gioca da soli
const embedded = (() => {
  try {
    return window.parent !== window && location.origin !== 'null' && window.parent.location.origin === location.origin;
  } catch {
    return false;
  }
})();
const online = new URLSearchParams(location.search).has('online');
const toApp = (type, data = {}) => embedded && window.parent.postMessage({ type: 'ris:' + type, ...data }, location.origin);
const haptic = (kind, style) => toApp('haptic', { kind, style });

const leggi = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? d;
  } catch {
    return d;
  }
};
const scrivi = (k, v) => {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, JSON.stringify(v));
  } catch {}
};
const PARTITA = 'binottoland-risiko-partita',
  SCELTE = 'binottoland-risiko-scelte';

const cfg = {
  mappa: 'mondo', come: 'solo', persone: 2, computer: 3, livello: 'medio', modo: 'obiettivi', perc: 60,
  carte: 'fisse', difesa: 3, passo: 'normale',
  ...leggi(SCELTE, {})
};
if (!Object.hasOwn(MAPPE, cfg.mappa)) cfg.mappa = 'mondo';

// --- la partita
let g = null, // la partita (online: quello che posso vedere)
  come = 'solo',
  io = 0, // il giocatore di chi guarda (-1: spettatore)
  net = null, // online: lo stato della sala
  me = null, // online: { player, name }
  scarto = 0, // orologio del server meno il mio
  attesa = false, // una mossa mandata al server, senza risposta ancora
  visto = 0, // ultimo avvenimento mostrato
  giro = 0, // timer del computer
  finito = false,
  uscito = false; // eliminato: già detto
let U = nuovaU();
function nuovaU() {
  return { scelta: null, meta: null, piu: {}, ultimo: null, n: 0 };
}
const mia = () => g && g.fase !== 'fine' && g.turno === io && !attesa;
const nome = t => MAPPE[g.mappa].territori[t];
const tinta = i => TINTE[g.gioc[i].colore];
const vicini = t => MAPPE[g.mappa].vicini[t];
const umani = () => g.gioc.filter(p => !p.ia);
const messi = () => Object.values(U.piu).reduce((a, b) => a + b, 0);
const POSA = { lento: 420, normale: 190, veloce: 60 }; // un carro del computer, mentre si schiera
const PAUSE = { lento: 1500, normale: 800, veloce: 230 };

const mappa = creaMappa($('mappa'), { tocca: t => tocca(t) });

let avvisoT = 0;
function avviso(testo, male = false) {
  const a = $('avviso');
  a.textContent = testo;
  a.classList.toggle('male', male);
  a.classList.add('su');
  clearTimeout(avvisoT);
  avvisoT = setTimeout(() => a.classList.remove('su'), 2600);
}

function faccio(a) {
  if (!mia()) return;
  if (come === 'online') {
    attesa = true;
    toApp('action', { kind: 'mossa', payload: a });
    disegna();
    return;
  }
  try {
    g = R.gioca(g, io, a);
  } catch (e) {
    avviso(e.message, true);
    haptic('notification', 'error');
    return;
  }
  dopo();
}
// dopo ogni mossa, mia o di altri
function dopo() {
  const prima = visto;
  if (g.ultimo && g.ultimo.n !== prima) {
    visto = g.ultimo.n;
    racconta(g.ultimo);
  }
  // si resta sull'attacco cominciato, se si può andare avanti
  if (!(g.fase === 'attacco' && g.turno === io && U.scelta !== null && g.di[U.scelta] === io && g.ar[U.scelta] > 1)) U = nuovaU();
  else {
    if (U.meta !== null && g.di[U.meta] === io) {
      // conquistato: si riparte da lì se è il più forte dei due
      U.scelta = g.ar[U.meta] > g.ar[U.scelta] ? U.meta : U.scelta;
      U.meta = null;
    }
    if (!vicini(U.scelta).some(v => g.di[v] !== io)) U = nuovaU();
  }
  if (come !== 'online') scrivi(PARTITA, g.fase === 'fine' ? null : { g, come, io });
  disegna();
  prossimo();
}
// chi tocca adesso: il computer gioca da solo, una persona riceve il telefono
function prossimo() {
  clearTimeout(giro);
  if (g.fase === 'fine') return void (giro = setTimeout(fine, visto === g.ultimo?.n ? 1500 : 0));
  if (come === 'online') return controllaFuori();
  const p = g.gioc[g.turno];
  if (p.ia) {
    if (controllaFuori()) return;
    const lancio = ['attacca', 'conquista', 'fuori'].includes(g.ultimo?.tipo) ? 1.6 : 1;
    giro = setTimeout(computer, g.fase === 'schiera' ? POSA[cfg.passo] : PAUSE[cfg.passo] * lancio);
  } else if (io !== g.turno) {
    io = g.turno;
    U = nuovaU();
    // mentre si schiera il telefono resta in mezzo: niente passaggio a ogni carro
    if (umani().length > 1 && g.fase !== 'schiera') passaTelefono();
    else disegna();
  }
}
function computer() {
  const p = g.gioc[g.turno];
  if (!p.ia || g.fase === 'fine') return;
  g = R.gioca(g, g.turno, mossaIA(g, g.turno, p.ia));
  dopo();
}
// il resto del turno dei computer tutto insieme
function salta() {
  clearTimeout(giro);
  for (let i = 0; i < 20000 && g.fase !== 'fine' && g.gioc[g.turno].ia; i++) {
    g = R.gioca(g, g.turno, mossaIA(g, g.turno, g.gioc[g.turno].ia));
    if (io >= 0 && !g.gioc[io].vivo && !uscito) break;
  }
  $('battaglia').hidden = true;
  dopo();
}
function controllaFuori() {
  if (uscito || io < 0 || g.gioc[io].vivo || g.fase === 'fine') return false;
  if (come === 'insieme' && umani().some(p => p.vivo)) return false;
  uscito = true;
  suona('perde');
  foglio(
    `<h2>Sei fuori dalla partita</h2><p class="testo" style="text-align:center">${esc(g.gioc[g.gioc[io].da].nome)} ha preso il tuo ultimo territorio.</p>
     <button class="oro largo" data-f="guarda">Guarda come finisce</button><button class="largo" data-f="lascia">${come === 'online' ? 'Torna alla Lobby' : 'Torna al menu'}</button>`
  );
  return true;
}

// --- racconto: dadi, frecce, suoni e avvisi
let battagliaT = 0;
function racconta(u) {
  const mio = u.chi === io && !g.gioc[u.chi].ia,
    svelto = !mio && cfg.passo === 'veloce';
  if (u.tiri) {
    mappa.freccia(u.da, u.a, svelto ? 400 : 1000);
    mappa.mostra(u.da, u.a);
    if (!svelto) lancio(u);
    suona(u.preso ? 'conquista' : 'dadi');
    if (mio || u.dif === io) haptic('impact', u.preso ? 'medium' : 'light');
  }
  if (u.tipo === 'schiera' && mio) suona('metti');
  if (u.via) avviso('Tutti i carri armati sono sulla mappa: si comincia!');
  if (u.tipo === 'rinforza') {
    suona('metti');
    if (!mio) mappa.mostra(...u.dove.map(x => x[0]));
  }
  if (u.tipo === 'carte') {
    suona('carte');
    avviso(g.gioc[u.chi].nome + ' gioca un tris: ' + u.valore + ' armate');
  }
  const m = u.tipo === 'sposta' ? u : u.mossa;
  if (m) mappa.freccia(m.da, m.a, svelto ? 400 : 900);
  if (u.tipo === 'fuori') avviso(g.gioc[u.chi].nome + ' ha eliminato ' + g.gioc[u.fuori].nome);
  if (u.tipo === 'turno' && g.turno === io && !g.gioc[io]?.ia) {
    suona('turno');
    haptic('notification', 'success');
    if (come !== 'insieme' || umani().length < 2) avviso((u.via ? 'Si comincia! ' : '') + 'Tocca a te: ' + g.daMettere + ' armate nuove');
  }
}
const PALLINI = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const dado = (n, perso) => `<div class="dado${perso ? ' perso' : ''}">${Array.from({ length: 9 }, (_, i) => `<i${PALLINI[n].includes(i) ? ' class="p"' : ''}></i>`).join('')}</div>`;
function lancio(u) {
  const [A, D] = u.tiri.at(-1),
    persiA = u.prima[0] - (u.preso ? u.dopo[0] : u.dopo[0]),
    persiD = u.prima[1] - (u.preso ? 0 : u.dopo[1]);
  const b = $('battaglia');
  b.innerHTML = `<div class="lancio"><div class="dadi" style="--d:${tinta(u.chi)}">${A.map((n, i) => dado(n, i < D.length && n <= D[i])).join('')}</div>
    <div class="dadi" style="--d:${tinta(u.dif)}">${D.map((n, i) => dado(n, i < A.length && A[i] > n)).join('')}</div></div>
    <div class="esito">${u.preso ? esc(nome(u.a)) + ' conquistato' : 'Perse: attacco ' + persiA + ', difesa ' + persiD}${u.quanti > 1 ? '<br><small>' + u.quanti + ' lanci</small>' : ''}</div>`;
  b.hidden = false;
  $('avviso').classList.remove('su');
  clearTimeout(battagliaT);
  battagliaT = setTimeout(() => (b.hidden = true), g.gioc[u.chi].ia ? PAUSE[cfg.passo] * 1.5 : 1500);
}

// --- disegno
function disegna() {
  if (!g) return;
  const bersagli = new Set();
  if (mia() && U.scelta !== null && U.meta === null)
    for (const v of vicini(U.scelta))
      if (g.fase === 'attacco' ? g.di[v] !== io : g.fase === 'sposta' && g.di[v] === io) bersagli.add(v);
  if (U.meta !== null) bersagli.add(U.meta);
  if (g.occupa) bersagli.add(g.occupa.a);
  mappa.disegna({
    di: g.di, ar: g.ar, tinte: g.gioc.map((_, i) => tinta(i)), piu: U.piu, scelta: U.scelta, bersagli, posa: g.fase === 'schiera' || !!g.ultimo?.via,
    capitali: g.modo === 'capitali' ? new Set(g.gioc.map(p => p.cap)) : null,
    soloZone: $('zoneB').classList.contains('attivo')
  });
  $('giocatori').innerHTML = g.gioc
    .map((p, i) => {
      const terre = g.di.filter(d => d === i).length,
        arm = g.ar.reduce((s, a, t) => s + (g.di[t] === i ? a : 0), 0);
      return `<div class="pers${i === g.turno && g.fase !== 'fine' ? ' tocca' : ''}${p.vivo ? '' : ' fuori'}" style="--c:${tinta(i)}"><b>${esc(p.nome)}${i === io && come !== 'insieme' && p.nome !== 'Tu' ? ' (tu)' : ''}</b>${
        p.vivo ? `<span title="Territori">⚑ ${terre}</span><span title="Armate">♟ ${arm}</span>${g.fase === 'schiera' ? `<span title="Carri da mettere">+${g.riserve[i]}</span>` : g.opz.carte === 'no' ? '' : `<span title="Carte">🂠 ${R.quanteCarte(p)}</span>`}` : 'eliminato'
      }</div>`;
    })
    .join('');
  $('giocatori').children[g.turno]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  $('obB').hidden = io < 0;
  $('plancia').innerHTML = plancia();
  conto();
  misura();
}
const pt = i => `<span class="pt" style="background:${tinta(i)}"></span>`;
function testata(fase, cosa, numero = '') {
  const k = { schiera: -1, rinforzi: 0, attacco: 1, occupa: 1, sposta: 2 }[g.fase] ?? -1;
  return `${k < 0 ? '' : `<div class="passi" aria-hidden="true">${[0, 1, 2].map(i => `<i class="${i <= k ? 'on' : ''}"></i>`).join('')}</div>`}
    <div class="su">${numero === '' ? '' : `<span class="numero">${numero}</span>`}<div><div class="fase">${fase}</div><div class="cosa">${cosa}</div></div></div>`;
}
const cursore = (min, max, v) => `<div class="manda"><button data-a="meno" aria-label="Una in meno">−</button><input type="range" id="quante" min="${min}" max="${max}" value="${v}" aria-label="Quante armate"><button data-a="piuUna" aria-label="Una in più">+</button><span class="numero" id="quanteN">${v}</span></div>`;
function plancia() {
  if (g.fase === 'fine') return testata('Partita finita', 'Ha vinto ' + esc(g.gioc[g.vince].nome) + '.') + '<div class="tasti"><button data-a="fine" class="oro">Risultati</button></div>';
  if (!mia()) {
    const p = g.gioc[g.turno],
      resta = net?.turnAt && !p.ia ? ` · <span id="tempo"></span>` : '';
    return (
      testata(pt(g.turno) + ' ' + esc(p.nome), attesa ? 'Mando la mossa…' : ({ schiera: 'mette un carro armato', rinforzi: 'mette i rinforzi', attacco: 'attacca', occupa: 'entra nel territorio', sposta: 'sposta le armate' }[g.fase] || '') + resta) +
      (come !== 'online' && p.ia ? '<div class="tasti"><button data-a="salta">Vai avanti ▸▸</button></div>' : '')
    );
  }
  const resta = net?.turnAt ? ' · <span id="tempo"></span>' : '',
    carte = g.gioc[io].carte.length,
    tastoCarte = g.opz.carte !== 'no' && carte ? `<button data-a="carte">Carte · ${carte}</button>` : '';
  switch (g.fase) {
    case 'schiera': {
      const n = g.riserve[io];
      return testata((come === 'insieme' ? pt(io) + ' ' + esc(g.gioc[io].nome) + ': ' : '') + 'metti un carro armato', 'Tocca un tuo territorio. Uno a testa, a giro' + resta, n) +
        `<div class="tasti"><button data-a="resto">Metti da soli i ${n} che restano</button></div>`.replace('i 1 che restano', 'l’ultimo');
    }
    case 'rinforzi': {
      const n = g.daMettere - messi(),
        r = R.rinforziDi(g, io);
      if (R.devePosare(g)) return testata('Rinforzi', 'Hai ' + carte + ' carte: prima gioca un tris' + resta, n) + '<div class="tasti"><button data-a="carte" class="oro">Apri le carte</button></div>';
      return testata('Rinforzi', (n ? 'Tocca i tuoi territori per mettere le armate' : 'Tutte a posto: conferma') + (r.bonus && !messi() ? ` (${r.bonus} per le zone)` : '') + resta, n) +
        `<div class="tasti">${tastoCarte}<button data-a="togli" ${messi() ? '' : 'disabled'}>Togli</button>${
          n && U.ultimo !== null ? `<button data-a="tutte" class="oro">Tutte a ${esc(nome(U.ultimo))}</button>` : `<button data-a="confermaR" class="oro" ${n ? 'disabled' : ''}>Conferma</button>`
        }</div>`;
    }
    case 'attacco': {
      const basta = '<button data-a="basta">Fine attacchi</button>';
      if (U.meta !== null) {
        const a = U.scelta, b = U.meta, p = probabilita(g.ar[a] - 1, g.ar[b], g.opz.difesa);
        return testata('Attacco', `Conquisti con ${Math.min(99, Math.round(p * 100))} probabilità su 100` + resta) +
          `<div class="conto"><span>${pt(io)} ${esc(nome(a))} <b>${g.ar[a]}</b></span><span>contro</span><span><b>${g.ar[b]}</b> ${esc(nome(b))} ${pt(g.di[b])}</span></div>
           <div class="tasti"><button data-a="annulla">Annulla</button><button data-a="uno">Un lancio</button><button data-a="fino" class="oro">Fino in fondo</button></div>`;
      }
      if (U.scelta !== null) return testata('Attacco', 'Da ' + esc(nome(U.scelta)) + ': tocca un nemico confinante' + resta) + `<div class="tasti"><button data-a="annulla">Annulla</button>${basta}</div>`;
      return testata('Attacco', 'Tocca un tuo territorio, poi quello da attaccare' + (g.preso && g.opz.carte !== 'no' ? '. Carta già presa' : '') + resta) + `<div class="tasti">${basta}</div>`;
    }
    case 'occupa': {
      const o = g.occupa;
      U.n = U.n || o.max;
      return testata(esc(nome(o.a)) + ' è tuo', 'Quante armate entrano da ' + esc(nome(o.da)) + '?' + resta) + cursore(o.min, o.max, U.n) + '<div class="tasti"><button data-a="occupa" class="oro">Entra</button></div>';
    }
    case 'sposta': {
      if (U.meta !== null) {
        const max = g.ar[U.scelta] - 1;
        U.n = U.n || max;
        return testata('Spostamento', 'Da ' + esc(nome(U.scelta)) + ' a ' + esc(nome(U.meta)) + ', poi finisce il turno' + resta) + cursore(1, max, U.n) + '<div class="tasti"><button data-a="annulla">Annulla</button><button data-a="sposta" class="oro">Sposta e finisci</button></div>';
      }
      return testata('Spostamento', (U.scelta === null ? 'Tocca da dove spostare (una volta sola), oppure finisci' : 'Da ' + esc(nome(U.scelta)) + ': tocca un tuo territorio confinante') + resta) +
        `<div class="tasti">${U.scelta === null ? '' : '<button data-a="annulla">Annulla</button>'}<button data-a="passa" class="oro">Finisci il turno</button></div>`;
    }
  }
  return '';
}
// quanto spazio lasciano libero le strisce
let misurato = '';
function misura() {
  const H = innerHeight, basso = H <= 480,
    giu = basso ? 14 : H - $('plancia').getBoundingClientRect().top + 8,
    su = $('giocatori').getBoundingClientRect().bottom + 8;
  // l'altezza della striscia di sotto cambia a ogni fase: si tiene la più alta vista, così la mappa non balla
  const tieni = Math.max(giu, misurato.startsWith(innerWidth + 'x' + H) ? +misurato.split(':')[1] : 0);
  const ora = innerWidth + 'x' + H + ':' + tieni;
  if (ora === misurato) return;
  misurato = ora;
  mappa.margini({ su, giu: Math.min(tieni, H * 0.4), destra: basso ? innerWidth - $('plancia').getBoundingClientRect().left + 6 : 10 });
  mappa.intera();
}
function conto() {
  const t = $('tempo');
  if (!t || !net?.turnAt) return;
  const s = Math.max(0, Math.round((net.turnAt - Date.now() - scarto) / 1000));
  t.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
setInterval(conto, 300);

// --- il dito sulla mappa
function informa(t) {
  const M = MAPPE[g.mappa], z = M.zona[t];
  avviso(M.territori[t] + ' · ' + g.gioc[g.di[t]].nome + ' · ' + M.zone[z] + ' (+' + M.bonus[z] + ')');
}
function tocca(t) {
  if (!g || t === null) {
    if (g && mia() && U.scelta !== null && g.fase !== 'rinforzi') {
      U.scelta = U.meta = null;
      disegna();
    }
    return;
  }
  if (!mia()) return informa(t);
  const mio = g.di[t] === io;
  if (g.fase === 'schiera' || g.fase === 'rinforzi') {
    if (!mio) return informa(t);
    if (g.fase === 'schiera') {
      haptic('selection');
      return faccio({ tipo: 'schiera', t });
    }
    if (R.devePosare(g)) return apriCarte();
    const tot = g.daMettere;
    if (messi() >= tot) return avviso('Le hai già messe tutte: conferma, oppure togli.');
    U.piu[t] = (U.piu[t] || 0) + 1;
    U.ultimo = t;
    haptic('selection');
    suona('metti');
    return disegna();
  }
  if (g.fase === 'attacco') {
    if (mio) {
      if (g.ar[t] < 2) return avviso('Servono almeno 2 armate per attaccare.');
      if (!vicini(t).some(v => g.di[v] !== io)) return avviso('Qui attorno non ci sono nemici.');
      U.meta = null;
      U.scelta = U.scelta === t ? null : t;
    } else {
      // nemico toccato senza scegliere da dove: si parte dal vicino più forte
      if (U.scelta === null || !vicini(U.scelta).includes(t))
        U.scelta = vicini(t).filter(v => g.di[v] === io && g.ar[v] > 1).sort((a, b) => g.ar[b] - g.ar[a])[0] ?? null;
      if (U.scelta === null) {
        informa(t);
        return disegna();
      }
      U.meta = t;
    }
    haptic('selection');
    return disegna();
  }
  if (g.fase === 'sposta') {
    if (!mio) return informa(t);
    if (U.scelta !== null && t !== U.scelta && vicini(U.scelta).includes(t)) {
      U.meta = t;
      U.n = 0;
    } else {
      U.meta = null;
      if (g.ar[t] < 2) return avviso('Deve restare almeno un’armata.');
      U.scelta = U.scelta === t ? null : t;
    }
    haptic('selection');
    disegna();
  }
}
const quante = v => {
  const q = $('quante');
  if (!q) return;
  if (v !== undefined) q.value = v;
  U.n = +q.value;
  $('quanteN').textContent = U.n;
};
$('plancia').addEventListener('input', () => quante());
$('plancia').addEventListener('click', e => {
  const a = e.target.closest('button')?.dataset.a;
  if (!a) return;
  const dove = Object.entries(U.piu).map(([t, n]) => [+t, n]);
  ({
    salta, carte: apriCarte, fine,
    meno: () => quante(U.n - 1),
    piuUna: () => quante(U.n + 1),
    togli() {
      U.piu = {};
      U.ultimo = null;
      disegna();
    },
    tutte() {
      U.piu[U.ultimo] = (U.piu[U.ultimo] || 0) + g.daMettere - messi();
      disegna();
    },
    confermaR: () => faccio({ tipo: 'rinforza', dove }),
    resto: () => faccio({ tipo: 'schiera', resto: true }),
    annulla() {
      if (U.meta !== null) U.meta = null;
      else U.scelta = null;
      U.n = 0;
      disegna();
    },
    uno: () => faccio({ tipo: 'attacca', da: U.scelta, a: U.meta }),
    fino: () => faccio({ tipo: 'attacca', da: U.scelta, a: U.meta, fino: true }),
    basta: () => faccio({ tipo: 'basta' }),
    occupa: () => faccio({ tipo: 'occupa', n: U.n }),
    sposta: () => faccio({ tipo: 'sposta', da: U.scelta, a: U.meta, n: U.n }),
    passa: () => faccio({ tipo: 'passa' })
  })[a]?.();
});

// --- fogli sopra la mappa
let suFoglio = {};
function foglio(html, azioni = {}, bloccato = false) {
  suFoglio = { ...azioni, bloccato };
  $('foglioC').innerHTML = html;
  $('foglio').hidden = false;
  $('foglioC').scrollTop = 0;
}
const chiudi = () => ($('foglio').hidden = true);
$('foglio').addEventListener('click', e => {
  if (e.target === $('foglio') && !suFoglio.bloccato) return chiudi();
  const b = e.target.closest('[data-f]');
  if (!b) return;
  const f = b.dataset.f;
  if (suFoglio[f]) return suFoglio[f](b);
  if (f === 'chiudi') chiudi();
  else if (f === 'guarda') {
    chiudi();
    prossimo();
  } else if (f === 'lascia') lascia();
});
const CHIUDI = '<button class="largo" data-f="chiudi">Chiudi</button>';

const SEGNI = ['🚶', '🐎', '💣', '★'];
const NOMI = ['Fante', 'Cavaliere', 'Cannone', 'Jolly'];
function apriCarte() {
  const mie = g.gioc[io].carte,
    pronti = R.trisPossibili(g, io),
    puo = mia() && g.fase === 'rinforzi';
  let scelte = puo && pronti[0] ? [...pronti[0].carte] : [];
  const mostra = () => {
    const v = scelte.length === 3 ? R.valoreTris(g, scelte) : 0,
      extra = scelte.filter(c => c >= 0 && g.di[c] === io).length * 2;
    foglio(
      `<h2>Le tue carte</h2>
       <div class="carte">${mie.map(c => `<button class="carta${scelte.includes(c) ? ' on' : ''}" data-f="carta" data-c="${c}" aria-pressed="${scelte.includes(c)}"><span class="sim">${SEGNI[R.simbolo(c)]}</span><b>${NOMI[R.simbolo(c)]}</b><span${c >= 0 && g.di[c] === io ? ' class="mia"' : ''}>${c < 0 ? 'vale tutto' : esc(nome(c)) + (g.di[c] === io ? ' +2' : '')}</span></button>`).join('') || '<p class="fioco">Nessuna carta: ne prendi una a ogni turno in cui conquisti almeno un territorio.</p>'}</div>
       <p class="fioco">${g.opz.carte === 'crescenti' ? 'Il prossimo tris vale ' + (R.valoreTris(g, [0, 3, 6])) + ' armate, poi sempre di più.' : 'Tre cannoni 4 armate, tre fanti 6, tre cavalieri 8, tutti diversi 10, jolly con due uguali 12.'} Se un territorio della carta è tuo, 2 armate in più lì.</p>
       ${puo && mie.length > 2 ? `<button class="oro largo" data-f="tris" ${v ? '' : 'disabled'}>${v ? 'Gioca il tris: ' + v + ' armate' + (extra ? ' e ' + extra + ' sui tuoi territori' : '') : 'Scegli un tris'}</button>` : ''}${CHIUDI}`,
      {
        carta(b) {
          if (!puo) return;
          const c = +b.dataset.c;
          scelte = scelte.includes(c) ? scelte.filter(x => x !== c) : [...scelte, c].slice(-3);
          mostra();
        },
        tris() {
          chiudi();
          faccio({ tipo: 'carte', carte: scelte });
        }
      }
    );
  };
  mostra();
}
function testoModo(p = g) {
  if (p.modo === 'dominio') return p.opz.perc === 100 ? 'Conquista tutta la mappa' : 'Conquista il ' + p.opz.perc + '% dei territori';
  if (p.modo === 'capitali') return 'Tieni la tua capitale e prendine altre';
  return 'Porta a termine il tuo obiettivo segreto';
}
$('obB').onclick = () => {
  const [a, b] = R.avanzamento(g, io),
    M = MAPPE[g.mappa],
    r = R.rinforziDi(g, io);
  const testo =
    g.modo === 'obiettivi' ? R.testoObiettivo(g, io)
    : g.modo === 'capitali' ? `Tieni la tua capitale, ${nome(g.gioc[io].cap)}, e conquista ${b === 1 ? 'un’altra capitale' : 'altre ' + b + ' capitali'}`
    : testoModo() + ': ' + b + ' territori';
  foglio(
    `<h2>${g.modo === 'obiettivi' ? 'Il tuo obiettivo segreto' : 'Come si vince'}</h2><p class="grande">${esc(testo)}</p>
     <p class="testo" style="text-align:center">Sei a ${Math.min(a, b)} su ${b}</p>
     <p class="fioco">Al prossimo turno: ${r.totale} armate (${r.terre} per i territori${r.bonus ? ', ' + r.bonus + ' per le zone' : ''}).</p>
     <ul class="elenco">${M.zone
       .map((z, k) => {
         const ts = g.di.filter((_, t) => M.zona[t] === k),
           miei = ts.filter(d => d === io).length;
         return `<li><b>${esc(z)}</b> <span>${miei} su ${ts.length} · +${M.bonus[k]}</span></li>`;
       })
       .join('')}</ul>${CHIUDI}`
  );
};
$('zoneB').onclick = () => {
  $('zoneB').classList.toggle('attivo');
  disegna();
};
$('tuttaB').onclick = () => mappa.intera();
$('menuB').onclick = apriMenu;
function apriMenu() {
  const seg = (nomeS, voci, v) => `<div class="seg piccolo">${voci.map(([k, t]) => `<button data-f="${nomeS}" data-v="${k}" class="${k === v ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  foglio(
    `<h2>Risiko</h2><p class="fioco" style="text-align:center">${esc(MAPPE[g.mappa].nome)} · giro ${g.giro} · ${esc(testoModo())}</p>
     ${come === 'online' ? '' : `<div class="riga"><span>Computer</span>${seg('passo', [['lento', 'Lento'], ['normale', 'Normale'], ['veloce', 'Veloce']], cfg.passo)}</div>`}
     <div class="riga"><span>Suoni</span>${seg('suoni', [['si', 'Accesi'], ['no', 'Spenti']], acceso() ? 'si' : 'no')}</div>
     <button class="largo" data-f="cosa">Cosa è successo</button><button class="largo" data-f="regole">Regole</button>
     <button class="largo" data-f="via">${come !== 'online' ? 'Salva e torna al menu' : io < 0 || !g.gioc[io].vivo ? 'Torna alla Lobby' : 'Abbandona la partita'}</button>
     <button class="oro largo" data-f="chiudi">Continua a giocare</button>`,
    {
      passo(b) {
        cfg.passo = b.dataset.v;
        scrivi(SCELTE, cfg);
        apriMenu();
      },
      suoni(b) {
        accendi(b.dataset.v === 'si');
        apriMenu();
      },
      cosa: registro,
      regole: () => regole(apriMenu),
      via() {
        if (come !== 'online' || io < 0 || !g.gioc[io].vivo) return lascia();
        foglio(
          `<h2>Abbandoni la partita?</h2><p class="testo">Le tue armate le guida il computer fino alla fine. Non puoi rientrare a giocare.</p>
           <button class="largo" data-f="si">Abbandona</button><button class="oro largo" data-f="chiudi">Resta</button>`,
          { si: () => toApp('action', { kind: 'abandon' }) }
        );
      }
    }
  );
}
function registro() {
  const riga = u => {
    const p = g.gioc[u.chi].nome;
    if (u.tipo === 'conquista') return `${esc(p)} prende ${esc(nome(u.a))} a ${esc(g.gioc[u.dif].nome)}`;
    if (u.tipo === 'fuori') return `${esc(p)} elimina ${esc(g.gioc[u.fuori].nome)}`;
    if (u.tipo === 'carte') return `${esc(p)} gioca un tris da ${u.valore}`;
    if (u.tipo === 'turno') return `Turno di ${esc(p)}: ${u.armate} armate`;
    return `${esc(p)} vince`;
  };
  foglio(`<h2>Cosa è successo</h2><ul class="elenco">${g.log.slice().reverse().map(u => `<li>${pt(u.chi)}<span style="margin:0;text-align:left">${riga(u)}</span></li>`).join('') || '<li>Ancora niente.</li>'}</ul>${CHIUDI}`);
}
function regole(torna) {
  foglio(
    `<h2>Regole</h2><ul class="testo">
      <li><b>Schieramento.</b> I territori si danno a caso. Poi ognuno mette un carro armato alla volta, a giro, su un suo territorio: quando sono tutti sulla mappa si parte.</li>
      <li><b>Rinforzi.</b> A ogni turno un’armata ogni 3 territori (almeno 3), più il bonus delle zone tutte tue. Il tasto 🗺️ mostra zone e bonus.</li>
      <li><b>Attacco.</b> Da un territorio con almeno 2 armate a uno confinante, anche lungo le rotte di mare tratteggiate. Fino a 3 dadi contro 3 (o 2, se scelto): si confrontano dal più alto, a parità vince chi difende.</li>
      <li><b>Conquista.</b> Entrano almeno le armate che hanno tirato i dadi.</li>
      <li><b>Spostamento.</b> Uno solo, tra due tuoi territori confinanti, e chiude il turno.</li>
      <li><b>Carte.</b> Una per ogni turno in cui conquisti qualcosa. Tre cannoni 4 armate, tre fanti 6, tre cavalieri 8, tutti diversi 10, jolly con due uguali 12; 2 in più sui territori delle carte che sono tuoi. Con 5 carte il tris è obbligatorio. Chi elimina un avversario prende le sue carte.</li>
      <li><b>Obiettivo segreto.</b> Vince chi completa il suo nel proprio turno. Se il colore da eliminare lo elimina un altro, bastano i territori.</li>
      <li><b>Conquista.</b> Vince chi arriva alla parte di mappa scelta. In due si parte da 80%.</li>
      <li><b>Capitali.</b> Ognuno ha una capitale, col bordo d’oro. Vince chi tiene la sua e prende metà delle capitali in gioco (arrotondata in su).</li>
    </ul><p class="fioco">Confini: ISTAT (CC BY 3.0) e Natural Earth.</p><button class="oro largo" data-f="ok">Ho capito</button>`,
    { ok: () => (torna ? torna() : chiudi()) }
  );
}
function passaTelefono() {
  disegna();
  foglio(`<h2>Tocca a ${esc(g.gioc[io].nome)}</h2><p class="testo" style="text-align:center">Passa il telefono. Carte e obiettivo si vedono solo dopo aver toccato il tasto.</p><button class="oro largo" data-f="ok">Sono ${esc(g.gioc[io].nome)}</button>`, { ok: chiudi }, true);
}
function fine() {
  const v = g.gioc[g.vince],
    vinto = g.vince === io && !v.ia;
  if (!finito) {
    finito = true;
    suona(vinto || come === 'insieme' ? 'vince' : 'perde');
    haptic('notification', vinto ? 'success' : 'warning');
    toApp('racing', { on: false });
  }
  const ordine = g.gioc
    .map((p, i) => ({ p, i, t: g.di.filter(d => d === i).length }))
    .sort((a, b) => (b.i === g.vince) - (a.i === g.vince) || b.t - a.t || (b.p.giro || 0) - (a.p.giro || 0));
  foglio(
    `<h2>${vinto && come !== 'insieme' ? 'Hai vinto!' : 'Vince ' + esc(v.nome)}</h2>
     <p class="grande">${esc(g.modo === 'obiettivi' ? (R.vivi(g).length === 1 ? 'Ha eliminato tutti gli altri' : R.testoObiettivo(g, g.vince)) : testoModo())}</p>
     <ul class="elenco">${ordine.map(({ p, i, t }) => `<li>${pt(i)}<b>${esc(p.nome)}</b><span>${p.vivo ? t + ' territori' : 'eliminato al giro ' + p.giro}${g.modo === 'obiettivi' && p.ob ? '<br>' + esc(R.testoObiettivo(g, i)) : ''}</span></li>`).join('')}</ul>
     <button class="oro largo" data-f="lascia">${come === 'online' ? 'Torna alla Lobby' : 'Nuova partita'}</button><button class="largo" data-f="chiudi">Guarda la mappa</button>`
  );
}

// --- menu d'inizio
const GRUPPI = ['Mondo', 'Italia', 'Regioni'];
let gruppo = MAPPE[cfg.mappa].gruppo;
function menu() {
  const M = MAPPE[cfg.mappa],
    max = R.maxGiocatori(M.id);
  const solo = cfg.come === 'solo';
  cfg.persone = Math.max(2, Math.min(cfg.persone, max));
  cfg.computer = Math.max(solo ? 1 : 0, Math.min(cfg.computer, max - (solo ? 1 : cfg.persone)));
  $('gruppi').innerHTML = GRUPPI.map(x => `<button role="tab" aria-selected="${x === gruppo}" class="${x === gruppo ? 'on' : ''}" data-v="${x}">${x}</button>`).join('');
  $('mappe').innerHTML = Object.values(MAPPE).filter(m => m.gruppo === gruppo).map(m => `<button class="${m.id === M.id ? 'on' : ''}" data-v="${m.id}">${esc(m.nome)}</button>`).join('');
  if ($('anteprima').dataset.id !== M.id) {
    $('anteprima').dataset.id = M.id;
    anteprima($('anteprima'), M.id).catch(e => ($('mappaInfo').textContent = e.message));
  }
  $('mappaInfo').textContent = `${M.nome}: ${M.territori.length} territori in ${M.zone.length} zone, da 2 a ${max} giocatori`;
  for (const k of ['come', 'modo', 'livello', 'perc', 'carte', 'difesa'])
    for (const b of $(k).children) b.classList.toggle('on', b.dataset.v === String(cfg[k]));
  const passo = (k, v) => ($(k).innerHTML = `<button data-d="-1" aria-label="Uno in meno">−</button><b>${v}</b><button data-d="1" aria-label="Uno in più">+</button>`);
  passo('persone', cfg.persone);
  passo('computer', cfg.computer);
  disegnaSale();
  $('rPersone').hidden = solo;
  $('rLivello').hidden = !solo && !cfg.computer;
  $('rPerc').hidden = cfg.modo !== 'dominio';
  $('modoInfo').textContent = {
    obiettivi: 'Ognuno riceve un obiettivo che gli altri non vedono: vince chi lo completa per primo.',
    dominio: 'Vince chi conquista la parte di mappa scelta. Con «Tutti» la partita è lunga.',
    capitali: 'Ognuno ha una capitale: tieni la tua e prendi quelle degli altri. Le partite sono brevi.'
  }[cfg.modo];
  const salvata = leggi(PARTITA, null);
  $('riprendi').hidden = !salvata;
  if (salvata) $('riprendi').textContent = 'Riprendi: ' + (MAPPE[salvata.g.mappa]?.nome || '') + ', giro ' + salvata.g.giro;
  $('gioca').textContent = cfg.come === 'online' ? 'Crea la partita online' : 'Gioca';
  scrivi(SCELTE, cfg);
}
$('gruppi').onclick = e => {
  const v = e.target.closest('button')?.dataset.v;
  if (!v) return;
  gruppo = v;
  if (MAPPE[cfg.mappa].gruppo !== v) cfg.mappa = Object.values(MAPPE).find(m => m.gruppo === v).id;
  menu();
};
$('mappe').onclick = e => {
  const v = e.target.closest('button')?.dataset.v;
  if (v) cfg.mappa = v;
  menu();
};
for (const k of ['come', 'modo', 'livello', 'perc', 'carte', 'difesa'])
  $(k).onclick = e => {
    const v = e.target.closest('button')?.dataset.v;
    if (!v) return;
    if (k === 'come' && v === 'online' && !embedded) return ($('modoInfo').textContent = 'Online si gioca da Binottoland.');
    cfg[k] = k === 'perc' || k === 'difesa' ? +v : v;
    if (k === 'come' && v !== 'solo') cfg.computer = 0;
    if (k === 'come' && v === 'solo') cfg.computer = 3;
    menu();
  };
for (const k of ['persone', 'computer'])
  $(k).onclick = e => {
    const d = +e.target.closest('button')?.dataset.d;
    if (!d) return;
    const max = R.maxGiocatori(cfg.mappa);
    if (k === 'persone' && d > 0 && cfg.persone + cfg.computer >= max && cfg.computer) cfg.computer--;
    cfg[k] += d;
    menu();
  };
let sale = [];
function disegnaSale() {
  const b = $('sale');
  b.hidden = cfg.come !== 'online' || !sale.length;
  b.innerHTML = '<p class="fioco">Sale che aspettano giocatori</p>' + sale.map(s => `<button data-r="${esc(s.room)}"><b>Sala ${+s.number} · ${esc(s.mappa || '')}</b><span>${esc(s.chi || '')} · ${esc(s.posti)}</span></button>`).join('') + '<p class="fioco">Oppure creane una tu</p>';
}
$('sale').onclick = e => {
  const room = e.target.closest('button')?.dataset.r;
  if (room) toApp('entra', { room });
};
$('esci').hidden = !embedded && window.parent !== window; // nel riquadro di altri non c'è dove uscire
$('esci').onclick = () => (embedded ? toApp('exit') : history.back());
$('regoleB').onclick = () => regole();
$('riprendi').onclick = () => {
  const s = leggi(PARTITA, null);
  if (s) inizia(s.g, s.come, s.io);
};
$('gioca').onclick = async () => {
  if (cfg.come === 'online') {
    $('gioca').disabled = true;
    setTimeout(() => ($('gioca').disabled = false), 4000);
    const { mappa, persone, computer, livello, modo, perc, carte, difesa } = cfg;
    return toApp('create', { conf: { mappa, persone, computer, livello, modo, perc, carte, difesa } });
  }
  const n = cfg.come === 'solo' ? 1 : cfg.persone;
  const gioc = [
    ...Array.from({ length: n }, (_, i) => ({ nome: cfg.come === 'solo' ? me?.name || 'Tu' : i ? 'Giocatore ' + (i + 1) : me?.name || 'Giocatore 1' })),
    ...R.NOMI_PC.slice(0, cfg.computer).map(nomeP => ({ nome: nomeP, ia: cfg.livello }))
  ];
  await inizia(R.nuovaPartita({ ...cfg, gioc }), cfg.come, 0, true);
};

async function inizia(partita, modoC, chi, nuova = false) {
  try {
    await mappa.carica(partita.mappa);
  } catch (e) {
    $('mappaInfo').textContent = e.message;
    return;
  }
  g = partita;
  come = modoC;
  io = chi;
  visto = g.ultimo?.n || 0;
  U = nuovaU();
  finito = uscito = attesa = false;
  misurato = '';
  $('menu').hidden = true;
  $('hud').hidden = false;
  $('zoneB').classList.remove('attivo');
  chiudi();
  disegna();
  mappa.intera();
  toApp('racing', { on: true });
  if (come === 'online') return;
  if (!g.gioc[g.turno].ia && umani().length > 1) {
    io = g.turno;
    passaTelefono();
  } else if (nuova && g.modo !== 'dominio') $('obB').click();
  prossimo();
}
function lascia() {
  clearTimeout(giro);
  chiudi();
  toApp('racing', { on: false });
  if (come === 'online' || online) return toApp('exit');
  g = null;
  $('hud').hidden = true;
  $('battaglia').hidden = true;
  $('menu').hidden = false;
  menu();
}

// --- online: lo stato arriva dall'app
const opzioniTesto = c => [MAPPE[c.mappa].nome, testoModo(R.opzioni(c)), { fisse: 'tris fissi', crescenti: 'tris crescenti', no: 'senza carte' }[c.carte]].join(' · ');
function sala() {
  const s = net,
    dentro = s.players.some(p => p.id === me?.player),
    capo = s.owner === me?.player,
    pieni = s.players.length >= s.capacity;
  $('menu').hidden = true;
  foglio(
    `<h2>Risiko · sala ${s.number}</h2><p class="fioco" style="text-align:center">${esc(opzioniTesto(s.conf))}</p>
     <ul class="elenco">${s.players.map((p, i) => `<li><span class="pt" style="background:${TINTE[R.COLORI[i]]}"></span><b>${esc(p.name)}</b><span>${p.id === s.owner ? 'ha creato la partita' : 'c’è'}</span></li>`).join('')}
     ${Array.from({ length: s.capacity - s.players.length }, () => '<li><span class="fioco" style="margin:0">Posto libero</span></li>').join('')}
     ${s.bots ? `<li><b>${s.bots === 1 ? 'Un computer' : s.bots + ' computer'}</b><span>${esc(s.conf.livello)}</span></li>` : ''}</ul>
     ${!dentro ? `<button class="oro largo" data-f="join" ${pieni ? 'disabled' : ''}>${pieni ? 'La sala è piena' : 'Entra'}</button>` : ''}
     ${capo ? `<button class="oro largo" data-f="start" ${s.players.length + s.bots < 2 ? 'disabled' : ''}>${pieni ? 'Gioca' : s.players.length + s.bots < 2 ? 'Aspetto altri giocatori' : 'Gioca senza aspettare gli altri'}</button>` : dentro ? '<p class="testo" style="text-align:center">Comincia chi ha creato la partita, o da sola quando la sala è piena.</p>' : ''}
     ${dentro ? `<button class="largo" data-f="${capo ? 'close' : 'leave'}">${capo ? 'Chiudi la sala' : 'Lascia il posto'}</button>` : ''}
     <button class="largo" data-f="esco">Torna alla Lobby${dentro ? ' (il posto resta tuo)' : ''}</button>`,
    {
      join: () => toApp('action', { kind: 'join' }),
      start: () => toApp('action', { kind: 'start' }),
      close: () => toApp('action', { kind: 'close' }),
      leave: () => toApp('action', { kind: 'leave' }),
      esco: () => toApp('exit')
    },
    true
  );
}
let caricando = false;
async function arriva(d) {
  if (typeof d.skew === 'number') scarto = d.skew;
  if (d.player) me = { ...me, player: d.player };
  const nuovaSala = net?.room !== d.state.room;
  net = d.state;
  if (d.ack) attesa = false;
  if (net.phase === 'waiting') return sala();
  const chi = net.match.gioc.findIndex(p => p.id === me?.player);
  if (!g || come !== 'online' || nuovaSala) {
    if (caricando) return;
    caricando = true;
    await inizia(net.match, 'online', chi);
    caricando = false;
    if (g?.fase === 'fine') return fine();
    if (g?.gioc[io] && g.modo !== 'dominio' && g.giro === 1) $('obB').click();
    return;
  }
  io = chi;
  const cambiato = g.n !== net.match.n;
  g = net.match;
  // con le armate appoggiate e non confermate lo stato uguale non deve cancellarle
  if (cambiato) dopo();
  else disegna();
}
addEventListener('message', e => {
  if (e.origin !== location.origin || e.source !== window.parent) return;
  const d = e.data;
  if (typeof d?.type !== 'string' || !d.type.startsWith('ris:')) return;
  const t = d.type.slice(4);
  if (t === 'insets' && d.insets)
    for (const [k, v] of [['--st', d.insets.top], ['--sb', d.insets.bottom], ['--sl', d.insets.left], ['--sr', d.insets.right]])
      document.documentElement.style.setProperty(k, (Number(v?.system) || 0) + (Number(v?.content) || 0) + 'px');
  else if (t === 'identity') me = { player: d.player, name: d.name };
  else if (t === 'sale' && Array.isArray(d.sale)) {
    sale = d.sale;
    if (!g && !net) disegnaSale();
  } else if (t === 'state' && d.state) arriva(d);
  else if (t === 'back') {
    if (!$('foglio').hidden && !suFoglio.bloccato) chiudi();
    else if (g && g.fase !== 'fine' && $('foglio').hidden) apriMenu();
    else toApp('exit');
  } else if (t === 'net') avviso(d.message || '', !!d.lost);
  else if (t === 'error') {
    attesa = false;
    $('gioca').disabled = false;
    if (g) {
      avviso(d.message, true);
      disegna();
    } else if (net) avviso(d.message, true);
    else $('mappaInfo').textContent = d.message;
  }
});
addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (!$('foglio').hidden && !suFoglio.bloccato) chiudi();
    else if (g && $('foglio').hidden) apriMenu();
  }
});

if (online) $('menu').hidden = true;
else menu();
toApp('ready');
// per le prove (anteprima/_prova-risiko.html, tests/pagine.test.mjs)
window.risiko = { get g() { return g; }, get io() { return io; }, get net() { return net; }, mappa, pronto: true };
