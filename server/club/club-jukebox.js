// Jukebox della sala biliardo (docs/jukebox.md): il brano che suona, la coda e i dischi nella giostra, uguali per tutti.
// La musica è un video di YouTube: qui non passa niente, solo quale video e da quando suona. Il disco parte quando il
// primo telefono nella sala ha finito di caricarlo (messaggio «parte», con la durata); gli altri si mettono in pari.
// Gratis e per tutti; sceglie, salta e spegne chi è dentro la sala biliardo.
// Chiave «jukebox» = { n, brano, coda, dischi, conta }.
import { DISCHI } from '../../public/jukebox-meccanica.js';
import { DISCHI_BASE } from './jukebox-dischi.js';

export const CODA = 20,
  CODA_A_TESTA = 3,
  MAX_DURATA = 3 * 3600;
const VIDEO = /^[\w-]{11}$/;
const pulisci = (v, n) =>
  String(v ?? '')
    .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, n);

export const inSalaBiliardo = p =>
  !!p && Number.isFinite(p.x) && Number.isFinite(p.z) && p.x > 6.9 && p.x < 19.4 && Math.abs(p.z) < 6.3;

export const nuovo = () => ({
  n: 0,
  conta: DISCHI_BASE.length,
  brano: null,
  coda: [],
  // p: posto nella giostra; u: quando è stato scelto l'ultima volta (esce quello fermo da più tempo)
  dischi: DISCHI_BASE.slice(0, DISCHI).map(([id, titolo, autore], p) => ({ p, id, titolo, autore, u: p }))
});

// Titolo e autore veri, e se il video si può vedere fuori da YouTube. null: YouTube non risponde (vale il titolo del
// telefono); { no }: il video non si può usare
export async function chiediVideo(id, scarica = fetch) {
  try {
    const r = await scarica(
      'https://www.youtube.com/oembed?format=json&url=' +
        encodeURIComponent('https://www.youtube.com/watch?v=' + id),
      { signal: AbortSignal.timeout(5000) }
    );
    if (r.status === 401 || r.status === 403) return { no: 'Questo video si può vedere solo su YouTube.' };
    if (r.status === 400 || r.status === 404) return { no: 'Video non trovato.' };
    if (!r.ok) return null;
    const d = await r.json();
    return { titolo: pulisci(d.title, 100), autore: pulisci(d.author_name, 60) };
  } catch {
    return null;
  }
}

// il disco nella giostra: se non c'è prende un posto libero o quello del disco fermo da più tempo
function disco(s, v) {
  s.conta++;
  const c = s.dischi.find(d => d.id === v.id);
  if (c) return Object.assign(c, { u: s.conta });
  const usati = new Set(s.dischi.map(d => d.p));
  let p = 0;
  while (usati.has(p)) p++;
  if (p >= DISCHI) {
    const servono = new Set([s.brano?.id, ...s.coda.map(b => b.id)]);
    const via = s.dischi.filter(d => !servono.has(d.id)).sort((a, b) => a.u - b.u)[0];
    p = via.p;
    s.dischi = s.dischi.filter(d => d !== via);
  }
  const nuovo = { p, id: v.id, titolo: v.titolo, autore: v.autore, u: s.conta };
  s.dischi.push(nuovo);
  return nuovo;
}
function avanti(s) {
  const b = s.coda.shift();
  s.brano = b ? { ...b, n: ++s.n, inizio: null, s: null } : null;
}

// una mossa sullo stato: { cambiato, no, avviso }. chi: { id, nome }
export function mossa(s, chi, b, now) {
  const suona = s.brano;
  switch (b.fa) {
    case 'metti': {
      if (suona?.id === b.id || s.coda.some(x => x.id === b.id))
        return { no: 'Questa canzone è già in coda.' };
      if (s.coda.length >= CODA) return { no: 'La coda è piena: aspetta che finisca una canzone.' };
      if (s.coda.filter(x => x.chi === chi.id).length >= CODA_A_TESTA)
        return { no: `Hai già ${CODA_A_TESTA} canzoni in coda: lascia scegliere anche gli altri.` };
      const d = disco(s, b);
      s.coda.push({ k: s.conta, id: d.id, titolo: d.titolo, autore: d.autore, chi: chi.id, nome: chi.nome });
      if (!suona) avanti(s);
      return { cambiato: true };
    }
    case 'togli': {
      const i = s.coda.findIndex(x => x.k === b.k && x.chi === chi.id);
      if (i < 0) return {};
      s.coda.splice(i, 1);
      return { cambiato: true };
    }
    case 'salta':
      if (!suona || suona.n !== b.n) return {};
      avanti(s);
      return { cambiato: true };
    case 'spegni':
      if (!suona && !s.coda.length) return {};
      s.coda = [];
      avanti(s);
      return { cambiato: true };
    // il primo telefono che ha il video pronto e il disco sul piatto fa partire il tempo
    case 'parte':
      if (!suona || suona.n !== b.n || suona.inizio !== null) return {};
      if (!Number.isFinite(b.s) || b.s < 1 || b.s > MAX_DURATA) return {};
      suona.inizio = now;
      suona.s = Math.round(b.s);
      return { cambiato: true };
    case 'fine':
      if (!suona || suona.n !== b.n || suona.inizio === null) return {};
      if (now < suona.inizio + suona.s * 1000 - 3000) return {};
      avanti(s);
      return { cambiato: true };
    // il video non parte per nessuno (prima ancora di cominciare): si passa al prossimo e il disco esce
    case 'rotto': {
      if (!suona || suona.n !== b.n || suona.inizio !== null) return {};
      s.dischi = s.dischi.filter(d => d.id !== suona.id);
      avanti(s);
      return { cambiato: true, avviso: `«${suona.titolo}» non si può sentire fuori da YouTube.` };
    }
  }
  return {};
}

// quello che vedono i telefoni: da quanti secondi suona (non l'ora: gli orologi dei telefoni sono diversi). Di chi ha
// messo la canzone va il nome; «tua» solo a lui
export function vista(s, now, id = null) {
  const b = s.brano;
  return {
    type: 'jukebox',
    brano: b && {
      n: b.n,
      id: b.id,
      titolo: b.titolo,
      autore: b.autore,
      nome: b.nome,
      s: b.s,
      da: b.inizio === null ? null : Math.max(0, (now - b.inizio) / 1000)
    },
    coda: s.coda.map(({ chi, ...x }) => ({ ...x, tua: chi === id })),
    dischi: s.dischi.map(({ u, ...d }) => d)
  };
}

// messaggio dal telefono (messaggi.js). fuori: { send(m), ognuno(id => m) }
export async function jukeboxMessage(ctx, a, b, { send, ognuno }, { now = Date.now, scarica } = {}) {
  const leggi = async () => (await ctx.storage.get('jukebox')) ?? nuovo();
  const io = String(a.user?.id ?? '');
  if (!io) return;
  if (b.fa === 'stato') return send(vista(await leggi(), now(), io));
  // si sente in tutte le sale: partenza, fine e guasti li dice chiunque è nella Lobby 3D; le scelte solo da davanti
  if (!a.clubPose || (!['parte', 'fine', 'rotto'].includes(b.fa) && !inSalaBiliardo(a.clubPose))) return;
  let m = b;
  if (b.fa === 'metti') {
    if (!VIDEO.test(b.id ?? '')) return;
    const gia = (await leggi()).dischi.find(d => d.id === b.id);
    const v = gia || (await chiediVideo(b.id, scarica));
    if (v?.no) return send({ type: 'jukebox-no', testo: v.no });
    m = {
      fa: 'metti',
      id: b.id,
      titolo: v?.titolo || pulisci(b.titolo, 100) || 'Video YouTube',
      autore: v?.autore || pulisci(b.autore, 60)
    };
  }
  const s = await leggi();
  const esito = mossa(s, { id: io, nome: pulisci(a.user?.name, 40) || 'Un amico' }, m, now());
  if (esito.no) return send({ type: 'jukebox-no', testo: esito.no });
  if (!esito.cambiato) return m.fa === 'fine' || m.fa === 'parte' ? send(vista(s, now(), io)) : undefined;
  await ctx.storage.put('jukebox', s);
  const ora = now();
  ognuno(id => ({ ...vista(s, ora, id), ...(esito.avviso ? { avviso: esito.avviso } : {}) }));
}
