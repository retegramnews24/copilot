// Le schermate della gara in più giocatori dentro Ruggine 89 (docs/ruggine-89.md, esempio approvato in
// anteprima/_prova-ruggine-sala.html): scelta della gara, «Nuova gara», sala d'attesa e arrivo. Solo disegno: cosa
// succede ai tasti lo decide main.js. I nomi delle persone passano sempre da textContent.
import { trackFor, MAX_LEVEL } from './world.js?v=0de256b499';

export const GIRI = [3, 5, 10];
export const MAX_BOT = 5;
export const BOT_NOMI = ['Scorpione', 'Avvoltoio', 'Iena', 'Coyote', 'Sciacallo'];
export const nomePista = l => (l === 1 ? 'GP della Raffineria' : 'Livello ' + l);
export const nomeCorsa = s =>
  nomePista(s.livello) + ' · ' + s.giri + ' giri · sparo ' + (s.sparo ? 'acceso' : 'spento');
export const tempo = ms => Math.floor(ms / 60000) + ':' + ((ms % 60000) / 1000).toFixed(1).padStart(4, '0');

const el = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props))
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e[k] = v;
    else if (k === 'text') e.textContent = v;
    else e.setAttribute(k, v);
  e.append(...kids);
  return e;
};
const button = (text, onclick, cls = 'alt') => el('button', { type: 'button', class: cls, text, onclick });
// due o tre tasti di scelta, uno acceso
function choice(values, labels, current, pick, cls = '') {
  return el(
    'div',
    { class: 'scelta ' + cls },
    ...values.map((v, i) => {
      const b = button(labels[i], () => pick(v), v === current ? 'on' : '');
      return b;
    })
  );
}
// la pista vista dall'alto, piccola
function drawPista(canvas, level) {
  const P = trackFor(level),
    g = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height;
  let x0 = Infinity,
    x1 = -Infinity,
    z0 = Infinity,
    z1 = -Infinity;
  for (const p of P) {
    x0 = Math.min(x0, p.x);
    x1 = Math.max(x1, p.x);
    z0 = Math.min(z0, p.z);
    z1 = Math.max(z1, p.z);
  }
  const s = Math.min((w - 20) / (x1 - x0), (h - 20) / (z1 - z0)),
    map = p => [w / 2 + (p.x - (x0 + x1) / 2) * s, h / 2 + (p.z - (z0 + z1) / 2) * s];
  g.clearRect(0, 0, w, h);
  g.lineJoin = 'round';
  for (const [col, lw] of [
    ['rgba(0,0,0,0.55)', 9],
    ['#d9c9a6', 5]
  ]) {
    g.beginPath();
    P.forEach((p, i) => (i ? g.lineTo(...map(p)) : g.moveTo(...map(p))));
    g.closePath();
    g.strokeStyle = col;
    g.lineWidth = lw;
    g.stroke();
  }
  const [sx, sy] = map(P[0]);
  g.fillStyle = '#ffba4a';
  g.fillRect(sx - 3, sy - 6, 6, 12);
}

export function createNetUI(card) {
  // ogni schermata riparte dall'alto (prima la sala d'attesa restava scorsa dove era la scheda di prima)
  const show = (...kids) => {
    card.replaceChildren(...kids);
    card.hidden = false;
    card.scrollTop = 0;
  };
  return {
    hide: () => (card.hidden = true),
    attesa(text) {
      card.dataset.vista = 'attesa';
      show(el('h2', { text: 'Gara in più giocatori' }), el('p', { text }));
    },
    // gare che aspettano piloti, più «Nuova gara»
    scelta(list, { entra, nuova, errore }) {
      card.dataset.vista = 'scelta';
      show(
        el('h2', { text: 'Gare in più giocatori' }),
        ...(errore ? [el('p', { class: 'errore', text: errore })] : []),
        el(
          'div',
          { class: 'gare' },
          ...list.map(g =>
            el(
              'button',
              { type: 'button', class: 'alt', onclick: () => entra(g.room) },
              'Sala ' + g.number + ' · ' + g.courseName,
              el('span', {
                text: (g.nomi.length ? g.nomi.join(', ') + ' · ' : '') + g.online + '/8 piloti in sala'
              })
            )
          )
        ),
        ...(list.length ? [] : [el('p', { text: 'Nessuna gara aspetta piloti: creane una.' })]),
        button('Nuova gara', nuova, 'go')
      );
    },
    // nuova gara (o la gara da cambiare, in sala d'attesa): pista, giri, sparo, bot
    nuova(init, { conferma, indietro, testo }) {
      const s = { ...init };
      const canvas = el('canvas', { width: 300, height: 180, class: 'mappa' });
      const draw = () => {
        card.dataset.vista = 'nuova';
        show(
          el('h2', { text: testo === 'cambia' ? 'Cambia la gara' : 'Nuova gara' }),
          el(
            'div',
            { class: 'pista' },
            button('◀', () => ((s.livello = s.livello > 1 ? s.livello - 1 : MAX_LEVEL), draw()), 'freccia'),
            canvas,
            button('▶', () => ((s.livello = s.livello < MAX_LEVEL ? s.livello + 1 : 1), draw()), 'freccia')
          ),
          el('p', { class: 'centro', text: nomePista(s.livello) + ' · tutte le piste aperte' }),
          el('label', { text: 'GIRI' }),
          choice(GIRI, ['3', '5', '10'], s.giri, v => ((s.giri = v), draw()), 'tre'),
          el('label', { text: 'SPARO' }),
          choice([true, false], ['Acceso', 'Spento · corsa pulita'], s.sparo, v => ((s.sparo = v), draw())),
          el(
            'div',
            { class: 'riga' },
            el('label', { text: 'BOT' }),
            el(
              'span',
              {},
              button('◀', () => ((s.bot = Math.max(0, s.bot - 1)), draw()), 'freccia'),
              el('b', { text: ' ' + s.bot + ' ' }),
              button('▶', () => ((s.bot = Math.min(MAX_BOT, s.bot + 1)), draw()), 'freccia')
            )
          ),
          button(testo === 'cambia' ? 'Cambia' : "Apri la sala d'attesa", () => conferma({ ...s }), 'go'),
          ...(indietro ? [button('Indietro', indietro)] : [])
        );
        drawPista(canvas, s.livello);
      };
      draw();
    },
    // sala d'attesa: chi c'è, chi è pronto, i bot; «Pronto», «Cambia la gara» (solo il capo), «Esci dalla sala»
    sala(st, me, { pronto, cambia, esci }) {
      card.dataset.vista = 'sala';
      const io = st.piloti.find(p => p.id === me),
        bots = Math.max(0, Math.min(st.bot, 8 - st.piloti.length));
      show(
        el('h2', { text: 'Sala ' + st.number + ' · in attesa' }),
        el('p', { text: nomeCorsa(st) + ' · al massimo 8 auto' }),
        el(
          'ul',
          { class: 'piloti' },
          ...st.piloti.map(p =>
            el(
              'li',
              {},
              el('span', {
                text: (p.id === me ? 'Tu' : p.name) + (p.id === st.creatore ? ' (ha creato)' : '')
              }),
              el('i', { class: p.pronto ? 'ok' : 'no', text: p.pronto ? '✓ pronto' : '… non pronto' })
            )
          ),
          ...BOT_NOMI.slice(0, bots).map(n =>
            el(
              'li',
              {},
              el('span', { class: 'bot', text: '🤖 ' + n }),
              el('i', { class: 'bot', text: 'bot' })
            )
          )
        ),
        button(io?.pronto ? 'Non sono pronto' : 'Pronto', () => pronto(!io?.pronto), 'go'),
        ...(st.capo === me ? [button('Cambia la gara', cambia)] : []),
        button('Esci dalla sala', esci),
        el('p', {
          class: 'nota',
          text: 'Si parte quando sono pronti tutti. Chi entra a gara partita guarda e corre la prossima.'
        })
      );
    },
    // arrivo: classifica del server, premio a chi vince; «Pronto per la rivincita» riporta in sala d'attesa
    arrivo(st, me, { pronto, cambia, esci }) {
      card.dataset.vista = 'arrivo';
      const io = st.piloti.find(p => p.id === me),
        vinto = new Set((st.vincitori || []).map(v => v.id));
      show(
        el('h2', { text: 'Arrivo · Sala ' + st.number }),
        el('p', { text: nomeCorsa(st) }),
        el(
          'ol',
          {},
          ...(st.classifica || []).map(r =>
            el('li', {
              class: r.id === me ? 'me' : '',
              text:
                (r.id === me ? 'Tu' : r.name) +
                ' · ' +
                (r.arrivo != null ? tempo(r.arrivo) : 'in gara') +
                (vinto.has(r.id) ? ' · +5 gettoni' : '')
            })
          )
        ),
        el('p', {
          class: 'nota',
          text: st.piloti.filter(p => p.pronto).length + '/' + st.piloti.length + ' pronti per la rivincita'
        }),
        button(io?.pronto ? 'Non sono pronto' : 'Pronto per la rivincita', () => pronto(!io?.pronto), 'go'),
        ...(st.capo === me ? [button('Cambia la gara', cambia)] : []),
        button('Esci dalla sala', esci)
      );
    }
  };
}
