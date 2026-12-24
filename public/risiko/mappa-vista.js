// La mappa di Risiko sullo schermo: figure SVG, segnalini delle armate, dito per spostare, pizzico e rotella per
// ingrandire (docs/risiko.md). Non sa niente delle regole: le dicono cosa mostrare e avvisa su cosa si è toccato.
import { MAPPE } from './mappe.js?v=d80fc49ae6';

export const TINTE = {
  rosso: '#b93a2c',
  blu: '#2f5fb0',
  verde: '#3b8444',
  giallo: '#c99a1f',
  viola: '#80489f',
  nero: '#45454d',
  arancio: '#d66f22',
  azzurro: '#2d98ad'
};
const ZONE = ['#b5533f', '#4a7f9e', '#8a9a3f', '#a8763c', '#7b5c93', '#3f8f76', '#c39a3a', '#9b4a68', '#5f73a8', '#6f8f5a', '#b0664e', '#4d8c94', '#94834a', '#7d6a5a', '#8c5aa0'];
export const tintaZona = z => ZONE[z % ZONE.length];
const NS = 'http://www.w3.org/2000/svg';
const el = (tipo, attr = {}, padre) => {
  const e = document.createElementNS(NS, tipo);
  for (const [k, v] of Object.entries(attr)) e.setAttribute(k, v);
  padre?.append(e);
  return e;
};
const pronte = new Map();
export async function forme(id) {
  if (!pronte.has(id)) {
    const r = await fetch('/risiko/forme/' + id + '.json');
    if (!r.ok) throw Error('La mappa non si è scaricata: riprova.');
    pronte.set(id, await r.json());
  }
  return pronte.get(id);
}

// il disegno piccolo del menu, coi colori delle zone
export async function anteprima(dove, id) {
  const F = await forme(id),
    M = MAPPE[id];
  if (dove.dataset.id !== id) return;
  const s = el('svg', { viewBox: `0 0 ${F.w} ${F.h}`, role: 'img', 'aria-label': 'Mappa: ' + M.nome });
  el('path', { d: F.s, class: 'fuori', 'fill-rule': 'evenodd' }, s);
  F.d.forEach((d, i) => el('path', { d, class: 'terra', fill: tintaZona(M.zona[i]) }, s));
  el('path', { d: F.z, class: 'confini' }, s);
  dove.replaceChildren(s);
}

export function creaMappa(dove, { tocca, muove }) {
  const svg = el('svg', { 'aria-label': 'Mappa di gioco' });
  dove.replaceChildren(svg);
  let F, M, terre, gettoni, velo, sopra, zone, vista, scelta = null, scala = 1, margini = { su: 70, giu: 150, lato: 10, destra: 10 };

  // k: quanti punti dello schermo per un punto della mappa
  function applica() {
    const W = dove.clientWidth || 1, H = dove.clientHeight || 1;
    scala = W / vista.w;
    vista.h = H / scala;
    svg.setAttribute('viewBox', [vista.x, vista.y, vista.w, vista.h].map(v => v.toFixed(1)).join(' '));
    // i segnalini non diventano mai più piccoli di così, né enormi
    const lato = Math.min(17, Math.max(8.5, F.r * scala)) / 12;
    gettoni.forEach((g, i) => g.setAttribute('transform', `translate(${F.c[i][0]} ${F.c[i][1]}) scale(${(lato / scala).toFixed(3)})`));
    zone.forEach(t => t.setAttribute('transform', `translate(${t.dataset.x} ${t.dataset.y}) scale(${(1 / scala).toFixed(3)})`));
    nomi(lato);
    muove?.();
  }
  // i nomi: sotto il segnalino, o sopra se sotto non c'è posto; se non sta da nessuna parte non si scrive
  function nomi(lato) {
    const presi = F.c.map(c => [c[0] * scala - 12 * lato, c[1] * scala - 12 * lato, c[0] * scala + 12 * lato, c[1] * scala + 12 * lato]);
    const libero = q => !presi.some(p => q[0] < p[2] && q[2] > p[0] && q[1] < p[3] && q[3] > p[1]);
    const ordine = F.c.map((_, i) => i);
    if (scelta != null) ordine.sort((a, b) => (b === scelta) - (a === scelta));
    for (const i of ordine) {
      const t = gettoni[i].lastChild, mezzo = t.textContent.length * 2.85 * lato, x = F.c[i][0] * scala, y = F.c[i][1] * scala;
      const posto = [21, -21].find(d => libero([x - mezzo, y + (d - 5) * lato, x + mezzo, y + (d + 5) * lato]));
      t.style.display = posto && lato > 0.8 ? '' : 'none';
      if (!posto) continue;
      t.setAttribute('y', posto);
      presi.push([x - mezzo, y + (posto - 5) * lato, x + mezzo, y + (posto + 5) * lato]);
    }
  }
  function limiti() {
    const W = dove.clientWidth || 1, H = dove.clientHeight || 1;
    const libero = Math.max(120, H - margini.su - margini.giu), largo = Math.max(120, W - margini.lato - margini.destra);
    const tutta = Math.min(largo / F.w, libero / F.h);
    return { W, H, tutta, massimo: Math.max(tutta * 1.2, 2.4) };
  }
  function ferma() {
    const { W, H, tutta, massimo } = limiti();
    const k = Math.min(massimo, Math.max(tutta, W / vista.w));
    const cx = vista.x + vista.w / 2, cy = vista.y + vista.h / 2;
    vista.w = W / k;
    vista.h = H / k;
    vista.x = cx - vista.w / 2;
    vista.y = cy - vista.h / 2;
    // la mappa non esce dallo spazio libero tra le strisce di sopra e di sotto
    const asse = (v, l, prima, dopo, tot) => {
      const min = -prima / k, max = tot + dopo / k - l;
      return min > max ? (min + max) / 2 : Math.min(max, Math.max(min, v));
    };
    vista.x = asse(vista.x, vista.w, margini.lato, margini.destra + (W / k < F.w ? 50 : 0), F.w);
    vista.y = asse(vista.y, vista.h, margini.su, margini.giu, F.h);
  }
  function intera() {
    const { W, H, tutta } = limiti();
    vista = { w: W / tutta, h: H / tutta, x: 0, y: 0 };
    ferma();
    applica();
  }
  function zoom(f, px, py) {
    const mx = vista.x + px / scala, my = vista.y + py / scala, { W, H, tutta, massimo } = limiti();
    const k = Math.min(massimo, Math.max(tutta, scala * f));
    vista = { w: W / k, h: H / k, x: mx - px / k, y: my - py / k };
    ferma();
    applica();
  }

  // --- dita e mouse
  const dita = new Map();
  let mosso = 0, pizzico = 0;
  const punto = e => {
    const r = dove.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const distanza = () => {
    const [a, b] = [...dita.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  svg.addEventListener('pointerdown', e => {
    if (!F || e.button > 0) return;
    svg.setPointerCapture(e.pointerId);
    dita.set(e.pointerId, punto(e));
    if (dita.size === 1) mosso = 0;
    else {
      mosso = 99;
      pizzico = distanza();
    }
  });
  svg.addEventListener('pointermove', e => {
    const prima = dita.get(e.pointerId);
    if (!prima) return;
    const ora = punto(e);
    dita.set(e.pointerId, ora);
    if (dita.size === 1) {
      mosso += Math.hypot(ora.x - prima.x, ora.y - prima.y);
      if (mosso < 9) return;
      vista.x -= (ora.x - prima.x) / scala;
      vista.y -= (ora.y - prima.y) / scala;
      ferma();
      applica();
    } else if (dita.size === 2) {
      const [a, b] = [...dita.values()], d = distanza();
      vista.x -= (ora.x - prima.x) / 2 / scala;
      vista.y -= (ora.y - prima.y) / 2 / scala;
      zoom(d / (pizzico || d), (a.x + b.x) / 2, (a.y + b.y) / 2);
      pizzico = d;
    }
  });
  const su = e => {
    if (!dita.delete(e.pointerId)) return;
    if (dita.size === 1) mosso = 99;
    if (e.type === 'pointerup' && !dita.size && mosso < 9) tocca(sotto(punto(e)));
  };
  svg.addEventListener('pointerup', su);
  svg.addEventListener('pointercancel', su);
  svg.addEventListener('wheel', e => {
    if (!F) return;
    e.preventDefault();
    const p = punto(e);
    zoom(Math.exp(-e.deltaY * 0.0016), p.x, p.y);
  }, { passive: false });
  // il segnalino vicino al dito vince sulla figura sotto (le isole piccole si toccano così)
  function sotto(p) {
    const x = vista.x + p.x / scala, y = vista.y + p.y / scala;
    let meglio = null, d = 17 / scala;
    F.c.forEach((c, i) => {
      const q = Math.hypot(c[0] - x, c[1] - y);
      if (q < d) [d, meglio] = [q, i];
    });
    if (meglio !== null) return meglio;
    const r = dove.getBoundingClientRect(),
      t = document.elementsFromPoint(p.x + r.left, p.y + r.top).find(e => e.classList.contains('terra'));
    return t && svg.contains(t) ? +t.dataset.t : null;
  }
  new ResizeObserver(() => F && (ferma(), applica())).observe(dove);

  // le terre attorno, che non si giocano, dove finisce il disegno sfumano nel mare invece di restare tagliate
  function sfuma(terra) {
    const q = terra.getBBox(), b = Math.min(q.width, q.height) * 0.13, defs = el('defs', {}, svg);
    if (!b) return;
    const X = q.x + q.width, Y = q.y + q.height;
    [['a', q.x - 2, q.y - 2, b, q.height + 4, 1, 0, 0, 0], ['b', X - b + 2, q.y - 2, b, q.height + 4, 0, 0, 1, 0], ['c', q.x - 2, q.y - 2, q.width + 4, b, 0, 1, 0, 0], ['d', q.x - 2, Y - b + 2, q.width + 4, b, 0, 0, 0, 1]].forEach(([n, x, y, width, height, x1, y1, x2, y2]) => {
      const g = el('linearGradient', { id: 'sfuma' + n, x1, y1, x2, y2 }, defs);
      el('stop', { offset: 0, class: 'mare', 'stop-opacity': 0 }, g);
      el('stop', { offset: 0.92, class: 'mare' }, g);
      el('rect', { x, y, width, height, fill: `url(#sfuma${n})` }, svg);
    });
  }
  async function carica(id) {
    F = await forme(id);
    M = MAPPE[id];
    svg.replaceChildren();
    sfuma(el('path', { d: F.s, class: 'fuori', 'fill-rule': 'evenodd' }, svg));
    const tutte = F.d.join('');
    el('path', { d: tutte, class: 'costa a' }, svg);
    el('path', { d: tutte, class: 'costa b' }, svg);
    F.m.forEach(([x1, y1, x2, y2]) => el('line', { x1, y1, x2, y2, class: 'rotta' }, svg));
    terre = F.d.map((d, i) => el('path', { d, class: 'terra', 'data-t': i }, svg));
    el('path', { d: F.z, class: 'confini' }, svg);
    el('path', { d: F.z, class: 'confini oro' }, svg);
    velo = el('g', {}, svg);
    gettoni = F.c.map((_, i) => {
      const g = el('g', { class: 'gettone' }, svg);
      el('circle', { r: 12 }, g);
      el('text', { y: 0.5 }, g);
      el('text', { y: 21, class: 'nome' }, g).textContent = M.territori[i];
      return g;
    });
    sopra = el('g', {}, svg);
    zone = [];
    intera();
  }

  // stato: { di, ar, tinte: [per giocatore], piu: {t: n}, capitali: Set, scelta, bersagli: Set, soloZone }
  function disegna(s) {
    terre.forEach((p, i) => {
      p.style.fill = s.soloZone ? tintaZona(M.zona[i]) : s.tinte[s.di[i]];
      p.classList.toggle('spenta', !!s.bersagli?.size && s.scelta != null && i !== s.scelta && !s.bersagli.has(i));
    });
    gettoni.forEach((g, i) => {
      const [c, n] = g.children, piu = s.piu?.[i], testo = String(s.ar[i] + (piu || 0));
      c.style.fill = s.tinte[s.di[i]];
      c.style.stroke = s.capitali?.has(i) ? '#ffd766' : '#fff';
      c.style.strokeWidth = s.capitali?.has(i) ? 3.6 : 1.5;
      if (s.posa && n.textContent && +testo > +n.textContent) carro(g, s.tinte[s.di[i]]);
      else if (n.textContent && n.textContent !== testo) {
        g.classList.remove('colpo');
        void g.getBoundingClientRect();
        g.classList.add('colpo');
      }
      n.textContent = testo;
      n.setAttribute('class', piu ? 'piu' : '');
      n.style.fontSize = testo.length > 2 ? '10px' : '';
    });
    velo.replaceChildren();
    for (const t of s.bersagli || []) el('path', { d: F.d[t], class: 'velo bersaglio' }, velo);
    if (s.scelta != null) el('path', { d: F.d[s.scelta], class: 'velo scelta' }, velo);
    zone.forEach(z => z.remove());
    zone = !s.soloZone ? [] : M.zone.map((nome, z) => {
      const c = F.c.filter((_, i) => M.zona[i] === z);
      const x = c.reduce((a, b) => a + b[0], 0) / c.length, y = c.reduce((a, b) => a + b[1], 0) / c.length;
      const t = el('text', { class: 'etiZona', 'data-x': x, 'data-y': y }, svg);
      t.textContent = nome + ' +' + M.bonus[z];
      return t;
    });
    if (s.soloZone || scelta !== s.scelta) {
      scelta = s.scelta;
      applica();
    }
  }
  // un carro armato che scende sul territorio (schieramento)
  function carro(g, tinta) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = el('g', { class: 'carro' }, g);
    el('path', { d: 'M-13 3h26l-3 7h-20zM-10-3h19l3 6h-24zM-5-9h9l2 6h-12zM5-8h12v2.6h-12z', fill: tinta }, c);
    c.animate(
      [{ transform: 'translateY(-46px) scale(1.5)', opacity: 0 }, { transform: 'translateY(-4px) scale(1.25)', opacity: 1, offset: 0.4 }, { transform: 'translateY(-4px) scale(1.25)', opacity: 1, offset: 0.7 }, { transform: 'translateY(0) scale(0.6)', opacity: 0 }],
      { duration: 620, easing: 'ease-out' }
    ).onfinish = () => c.remove();
  }
  // una freccia da un territorio all'altro, che sparisce da sola
  function freccia(da, a, tempo = 900) {
    if (da == null || a == null || !F) return;
    const [x1, y1] = F.c[da], [x2, y2] = F.c[a];
    let q = [(x1 + x2) / 2 + (y2 - y1) * 0.18, (y1 + y2) / 2 - (x2 - x1) * 0.18];
    // Alaska e Kamchatka: la freccia esce dal bordo
    if (Math.abs(x1 - x2) > F.w * 0.7) q = [(x1 + x2) / 2, Math.min(y1, y2) - F.h * 0.15];
    const p = el('path', { d: `M${x1} ${y1}Q${q[0]} ${q[1]} ${x2} ${y2}`, class: 'freccia', 'stroke-width': 5 / scala }, sopra),
      l = p.getTotalLength();
    p.style.strokeDasharray = l;
    p.animate([{ strokeDashoffset: l, opacity: 1 }, { strokeDashoffset: 0, opacity: 1, offset: 0.45 }, { strokeDashoffset: 0, opacity: 0 }], { duration: tempo, fill: 'forwards' }).onfinish = () => p.remove();
  }
  // se la mappa è ingrandita, porta quel punto in vista
  function mostra(...ts) {
    if (!F || dita.size) return;
    const c = ts.filter(t => t != null).map(t => F.c[t]), W = dove.clientWidth, H = dove.clientHeight;
    const fuori = c.some(([x, y]) => {
      const px = (x - vista.x) * scala, py = (y - vista.y) * scala;
      return px < 24 || px > W - 60 || py < margini.su || py > H - margini.giu;
    });
    if (!fuori || !c.length) return;
    vista.x = c.reduce((s, p) => s + p[0], 0) / c.length - vista.w / 2;
    vista.y = c.reduce((s, p) => s + p[1], 0) / c.length - vista.h / 2 + (margini.giu - margini.su) / 2 / scala;
    ferma();
    applica();
  }
  return {
    carica, disegna, freccia, mostra, intera,
    margini(m) {
      margini = { ...margini, ...m };
    },
    // dov'è sullo schermo un territorio (per le prove)
    dove: t => {
      const r = dove.getBoundingClientRect();
      return { x: r.left + (F.c[t][0] - vista.x) * scala, y: r.top + (F.c[t][1] - vista.y) * scala };
    }
  };
}
