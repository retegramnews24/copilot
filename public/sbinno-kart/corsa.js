// Sbinno Kart online (docs/kart.md, «Multiplayer»): sala d'attesa, orologio comune e rete. Ogni telefono guida il suo
// kart; quelli degli altri si mettono dove sono ADESSO (dall'ultima posizione, velocità e giro ricevuti), così gli
// urti si sentono nel posto giusto. L'arbitro guida anche i kart del computer. Il server: server/games/sbinno-kart-server.js.
import { PISTE, nomePista } from './piste.js?v=84c1a8e9ee';

const $ = id => document.getElementById(id);
const OGNI = 80; // ms tra due posizioni mandate
const AVANTI = 0.5; // secondi: più in là di così non si indovina (una rete lenta arriva a 0,4)
const limita = (x, a, b) => Math.max(a, Math.min(b, x));
const angolo = a => Math.atan2(Math.sin(a), Math.cos(a));
const tondo = (x, k = 100) => Math.round(x * k) / k;
const fmt = ms => {
  if (ms == null) return '–';
  const d = Math.floor(ms / 10);
  return (
    Math.floor(d / 6000) +
    ':' +
    String(Math.floor(d / 100) % 60).padStart(2, '0') +
    ',' +
    String(d % 100).padStart(2, '0')
  );
};

// un kart lontano: posizione prevista all'istante t dall'ultimo pacchetto
export function prevedi(q, t) {
  const dt = limita(t - q.t, -0.1, AVANTI),
    passi = 4,
    d = dt / passi;
  let { x, z, h, vx, vz } = q,
    r = q.r;
  for (let i = 0; i < passi; i++) {
    const a = r * d,
      c = Math.cos(a),
      s = Math.sin(a);
    // girando gira anche la strada che fa
    [vx, vz] = [vx * c + vz * s, vz * c - vx * s];
    h += a;
    x += vx * d;
    z += vz * d;
    r *= 1 - Math.min(0.9, Math.abs(d) * 1.5);
  }
  return { x, z, h, vx, vz };
}

// o: { invia(pacchetto), parti(stato, giocatore), fine(stato), arbitro(si), esci(), avvisa(testo) }
export function creaCorsa(o) {
  let stato = null,
    io = null,
    collegato = false,
    corsaVista = 0,
    viaAt = null, // luce verde, nell'orologio di questa pagina
    rttMigliore = Infinity,
    chiestoAt = 0,
    inviatoAt = 0;

  // ---- sala d'attesa
  const creo = () => !!stato && (stato.creatore === io || !stato.piloti.some(p => p.id === stato.creatore));
  const ferma = () => stato?.fase === 'attesa' || stato?.fase === 'fine';
  $('stanza-pista').replaceChildren(
    ...PISTE.map(p => Object.assign(document.createElement('option'), { value: p.id, textContent: p.nome }))
  );
  $('stanza-computer').addEventListener(
    'change',
    () => ($('stanza-bravura').disabled = !$('stanza-computer').checked)
  );
  $('stanza-via').addEventListener('click', () => {
    if (creo() && ferma())
      o.invia({
        type: 'via',
        pista: $('stanza-pista').value,
        giri: Number($('stanza-giri').value),
        computer: $('stanza-computer').checked,
        bravura: Number($('stanza-bravura').value)
      });
  });
  $('stanza-esci').addEventListener('click', () => o.esci());
  $('stanza-chiudi').addEventListener('click', () => ($('stanza').hidden = true));

  function riga(...pezzi) {
    const li = document.createElement('li');
    for (const [testo, classe] of pezzi)
      li.append(
        Object.assign(document.createElement('span'), { textContent: testo, className: classe || '' })
      );
    return li;
  }
  function disegna() {
    if (!stato) return;
    const f = stato.fase,
      scelte = ferma() && creo();
    $('stanza-titolo').textContent =
      f === 'attesa' ? "Sala d'attesa" : f === 'fine' ? 'Classifica' : 'In gara · ' + nomePista(stato.pista);
    const piloti = $('stanza-piloti'),
      cl = $('stanza-classifica');
    piloti.hidden = f === 'fine' && !!stato.classifica;
    piloti.replaceChildren(
      ...stato.piloti.map(p =>
        riga(
          ['●', 'colore'],
          [p.name],
          [p.id === stato.creatore ? 'ha creato la gara' : !ferma() && !p.inGara ? 'guarda' : '']
        )
      )
    );
    [...piloti.children].forEach(
      (li, i) => (li.firstChild.style.color = stato.piloti[i].colori?.scocca || '#d62828')
    );
    cl.hidden = !(f === 'fine' && stato.classifica);
    if (!cl.hidden)
      cl.replaceChildren(
        ...stato.classifica.map(r => {
          const li = riga(
            [r.posto + '°'],
            [r.name],
            [r.tempo != null ? fmt(r.tempo) : r.giri + (r.giri === 1 ? ' giro' : ' giri')]
          );
          if (r.id === io) li.className = 'io';
          return li;
        })
      );
    $('stanza-scelte').hidden = $('stanza-via').hidden = !scelte;
    $('stanza-via').textContent = f === 'fine' ? 'Ancora' : 'Via!';
    $('stanza-chiudi').hidden = ferma();
    const vince = stato.vincitori?.length
      ? stato.classifica?.find(r => r.id === stato.vincitori[0])?.name + ' vince 5 gettoni. '
      : '';
    $('stanza-nota').textContent = !collegato
      ? 'Collegamento…'
      : ferma()
        ? vince +
          (scelte
            ? stato.piloti.length < 2
              ? 'Gli altri entrano dalla Lobby. Puoi anche partire subito.'
              : ''
            : 'Aspetta che ' + (stato.creatoreNome || 'chi ha creato la gara') + ' prema «Via!».')
        : inGara()
          ? ''
          : 'Guardi questa gara e corri la prossima.';
  }
  const inGara = () => !!stato?.piloti.find(p => p.id === io)?.inGara;

  function chiediOra(ora) {
    chiestoAt = ora;
    o.invia({ type: 'ora', c: Math.round(ora) });
  }

  return {
    nuovoStato(s, giocatore, conn) {
      const prima = stato;
      stato = s;
      io = giocatore;
      collegato = conn !== false;
      const ora = performance.now();
      const corre = s.fase === 'via' || s.fase === 'corsa';
      if (corre && corsaVista !== s.corsa) {
        corsaVista = s.corsa;
        viaAt = ora + s.viaTra; // provvisorio: lo corregge «ora»
        rttMigliore = Infinity;
        chiediOra(ora);
        $('stanza').hidden = true;
        o.parti(s, giocatore);
      } else if (corre) o.aggiorna(s);
      if (!prima) $('stanza').hidden = corre;
      if (s.fase === 'fine' && prima && prima.fase !== 'fine') {
        viaAt = null;
        o.fine(s);
        $('stanza').hidden = false;
      }
      if (ferma() && (!prima || prima.fase !== s.fase)) {
        $('stanza-pista').value = s.pista;
        $('stanza-giri').value = s.giri;
        $('stanza-computer').checked = s.computer;
        $('stanza-bravura').value = s.bravura;
        $('stanza-bravura').disabled = !s.computer;
      }
      disegna();
    },
    connessione(si) {
      collegato = si;
      disegna();
      if (!si && !ferma()) o.avvisa('Collegamento perso, riprovo');
    },
    // risposta del server: a metà del viaggio di andata e ritorno erano passati v millesimi dalla luce verde. Vale la
    // misura col viaggio più corto
    ora({ c, v }) {
      const adesso = performance.now(),
        rtt = adesso - c;
      if (v == null || rtt < 0 || rtt > rttMigliore + 4) return;
      rttMigliore = rtt;
      viaAt = adesso - rtt / 2 - v;
    },
    // secondi dalla luce verde, null se non si corre
    adesso: () => (viaAt == null ? null : (performance.now() - viaAt) / 1000),
    apri: () => ($('stanza').hidden = false),
    fase: () => stato?.fase,
    ultimo: () => stato,
    rete: () => (Number.isFinite(rttMigliore) ? Math.round(rttMigliore) : null),
    // posizione di un altro kart arrivata dal server: si tiene lo scarto da dove lo si vedeva, che poi sfuma
    ricevi(c, p, t, tempo) {
      if (c.rete && t <= c.rete.t) return;
      const k = c.k,
        primaVolta = !c.rete;
      c.rete = { t, x: p[0], z: p[1], h: p[2], vx: p[3], vz: p[4], r: p[5], st: p[6], f: p[7] };
      const q = prevedi(c.rete, tempo);
      c.scarto = { x: k.x - q.x, z: k.z - q.z, h: angolo(k.h - q.h) };
      if (primaVolta || Math.hypot(c.scarto.x, c.scarto.z) > 5) c.scarto = { x: 0, z: 0, h: 0 };
    },
    // a ogni passo: il kart lontano dov'è adesso
    muovi(c, tempo, dt) {
      const k = c.k,
        q = c.rete;
      if (!q) return;
      const n = prevedi(q, tempo),
        s = c.scarto,
        via = Math.exp(-dt * 7);
      s.x *= via;
      s.z *= via;
      s.h *= via;
      k.x = n.x + s.x;
      k.z = n.z + s.z;
      k.h = n.h + s.h;
      k.vx = n.vx;
      k.vz = n.vz;
      const fx = Math.sin(k.h),
        fz = Math.cos(k.h);
      k.u = k.vx * fx + k.vz * fz;
      k.v = k.vx * fz - k.vz * fx;
      k.r = q.r;
      k.ay = limita(q.r * k.u, -20, 20);
      k.sterzo += (q.st - k.sterzo) * Math.min(1, dt * 12);
      k.gas = q.f & 1 ? 1 : 0;
      k.freno = q.f & 2 ? 1 : 0;
      k.ax = k.freno ? -9 : k.gas ? 3 : -1;
      k.abbassato += ((q.f & 4 ? 1 : 0) - k.abbassato) * Math.min(1, dt * 7);
      k.scivola += ((q.f & 8 ? 0.8 : 0) - k.scivola) * Math.min(1, dt * 12);
      k.carico = 1;
      k.y = 0;
      // chi non manda più niente non fa da muro
      c.muto = tempo - q.t > 1.5;
    },
    // dopo un urto tra un kart mio (a) e uno lontano (b): la spinta che ha preso si vede subito e si racconta a lui
    urtato(a, b, prima) {
      const k = b.k,
        dx = k.vx - prima.vx,
        dz = k.vz - prima.vz,
        dr = k.r - prima.r;
      b.scarto.x += k.x - prima.x;
      b.scarto.z += k.z - prima.z;
      if (Math.hypot(dx, dz) < 0.25) return;
      const ora = performance.now();
      (a.toccato ??= {})[b.id] = ora;
      b.rete.vx += dx;
      b.rete.vz += dz;
      const manca = limita(o.tempo() - b.rete.t, -0.1, AVANTI);
      b.scarto.x -= dx * manca;
      b.scarto.z -= dz * manca;
      o.invia({
        type: 'urto',
        ...(a.io ? {} : { da: a.id }),
        a: b.id,
        x: tondo(dx),
        z: tondo(dz),
        r: tondo(limita(dr, -3, 3))
      });
    },
    // l'altro telefono ha visto un urto con un kart mio: se qui l'ho già sentito non lo si conta due volte
    urtoDaFuori(c, da, d) {
      if (!c || performance.now() - (c.toccato?.[da] ?? -1e9) < 300) return 0;
      (c.toccato ??= {})[da] = performance.now();
      c.k.vx += d.x;
      c.k.vz += d.z;
      c.k.r = limita(c.k.r + d.r, -4, 4);
      return Math.hypot(d.x, d.z);
    },
    // ogni fotogramma: la mia posizione (e i kart del computer, se sono l'arbitro)
    manda(miei, tempo) {
      const ora = performance.now();
      if (viaAt != null && ora - chiestoAt > (tempo < 0 ? 700 : 5000)) chiediOra(ora);
      if (viaAt == null || !inGara() || ora - inviatoAt < OGNI) return;
      inviatoAt = ora;
      const posa = ({ k }) => [
        tondo(k.x),
        tondo(k.z),
        tondo(angolo(k.h), 1000),
        tondo(k.vx),
        tondo(k.vz),
        tondo(limita(k.r, -10, 10)),
        tondo(limita(k.sterzo, -1, 1)),
        (k.gas > 0.1 ? 1 : 0) +
          (k.freno > 0.1 ? 2 : 0) +
          (k.abbassato > 0.5 ? 4 : 0) +
          (k.scivola > 0.35 ? 8 : 0)
      ];
      const mio = miei.find(c => c.io),
        computer = miei.filter(c => !c.io);
      o.invia({
        type: 'pose',
        t: Math.round(tempo * 1000),
        ...(mio ? { p: posa(mio) } : {}),
        ...(computer.length ? { c: Object.fromEntries(computer.map(c => [c.id, posa(c)])) } : {})
      });
    }
  };
}
