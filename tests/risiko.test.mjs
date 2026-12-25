// Risiko (docs/risiko.md): le mappe tornano, le partite dei computer finiscono, le mosse sbagliate si rifiutano, le
// carte e gli obiettivi degli altri non escono dal server, e la stanza online segue tempi, assenze e abbandoni.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { MAPPE } from '../public/risiko/mappe.js';
import * as R from '../public/risiko/regole.js';
import { mossaIA, probabilita } from '../public/risiko/ia.js';
import {
  nuovaSala,
  entra,
  lasciaPosto,
  comincia,
  muovi,
  abbandona,
  vaiAvanti,
  vistaSala,
  TEMPO,
  TEMPO_CARRO,
  PASSO,
  LONTANO,
  VUOTA
} from '../server/games/risiko-server.js';

const caso = s => () => (s = (s * 48271) % 2147483647) / 2147483647;

// --- le mappe
assert.equal(Object.keys(MAPPE).length, 26);
for (const [id, M] of Object.entries(MAPPE)) {
  const T = M.territori.length;
  assert.equal(new Set(M.territori).size, T, id + ': nomi doppi');
  assert.equal(M.zona.length, T);
  assert.equal(M.bonus.length, M.zone.length);
  assert.ok(
    M.zone.every((_, z) => M.zona.includes(z)),
    id + ': zona vuota'
  );
  M.vicini.forEach((l, t) => {
    assert.ok(l.length, id + ': ' + M.territori[t] + ' senza vicini');
    for (const v of l) assert.ok(v !== t && M.vicini[v].includes(t), id + ': confine a senso unico');
  });
  const visti = new Set([0]),
    fila = [0];
  while (fila.length) for (const v of M.vicini[fila.pop()]) if (!visti.has(v)) (visti.add(v), fila.push(v));
  assert.equal(visti.size, T, id + ': non si arriva dappertutto');
  const file = new URL(`../public/risiko/forme/${id}.json`, import.meta.url);
  assert.ok(existsSync(file), id + ': mancano le figure');
  const F = JSON.parse(readFileSync(file, 'utf8'));
  assert.equal(F.d.length, T);
  assert.equal(F.c.length, T);
  assert.ok(R.maxGiocatori(id) >= 2);
}

// --- le partite dei computer finiscono, e il conto delle armate e delle carte torna sempre
for (const [k, modo] of R.MODI.entries())
  for (const [mappa, n] of [
    ['mondo', 4],
    ['sicilia', 3],
    ['valle-aosta', 2]
  ]) {
    const rnd = caso(11 + k * 7 + n);
    let g = R.nuovaPartita(
      {
        mappa,
        modo,
        gioc: Array.from({ length: n }, (_, i) => ({ nome: 'P' + i, ia: R.LIVELLI[i % 3] }))
      },
      rnd
    );
    let mosse = 0;
    while (g.fase !== 'fine') {
      assert.ok(mosse++ < 40000, mappa + ' ' + modo + ': non finisce');
      g = R.gioca(g, g.turno, mossaIA(g, g.turno, g.gioc[g.turno].ia, rnd), rnd);
      assert.ok(g.ar.every(a => a >= 1));
      const carte = [...g.mazzo, ...g.scarti, ...g.gioc.flatMap(p => p.carte)];
      assert.equal(new Set(carte).size, MAPPE[mappa].territori.length + 2);
    }
    assert.ok(g.gioc[g.vince].vivo);
  }

// --- le regole
{
  const rnd = caso(3);
  let g = R.nuovaPartita({ mappa: 'mondo', gioc: [{ nome: 'A' }, { nome: 'B' }, { nome: 'C' }] }, rnd);
  const io = g.turno,
    altro = (io + 1) % 3,
    mio = g.di.indexOf(io),
    suo = g.di.indexOf(altro);
  // lo schieramento: un carro alla volta, a giro, e si parte solo quando sono tutti sulla mappa
  assert.equal(g.fase, 'schiera');
  assert.throws(() => R.gioca(g, io, { tipo: 'basta' }));
  assert.throws(() => R.gioca(g, io, { tipo: 'schiera', t: suo }), /tuo territorio/);
  assert.throws(() => R.gioca(g, altro, { tipo: 'schiera', t: suo }), /Non tocca a te/);
  const carri = g.riserve.reduce((a, b) => a + b),
    inTutto = g.ar.reduce((a, b) => a + b);
  for (let k = 0; k < carri; k++) {
    assert.equal(g.fase, 'schiera');
    assert.equal(g.turno, (io + k) % 3);
    g = R.gioca(g, g.turno, { tipo: 'schiera', t: g.di.indexOf(g.turno) }, rnd);
    assert.equal(
      g.ar.reduce((a, b) => a + b),
      inTutto + k + 1
    );
  }
  assert.equal(g.fase, 'rinforzi');
  assert.equal(g.turno, io);
  assert.throws(() => R.gioca(g, altro, { tipo: 'basta' }), /Non tocca a te/);
  assert.throws(() => R.gioca(g, io, { tipo: 'rinforza', t: suo, n: 1 }), /tuo territorio/);
  assert.throws(() => R.gioca(g, io, { tipo: 'rinforza', t: mio, n: g.daMettere + 1 }), /armate/);
  assert.throws(() => R.gioca(g, io, { tipo: 'rinforza', t: mio, n: -1 }));
  assert.throws(() => R.gioca(g, io, null));
  assert.throws(() => R.gioca(g, io, { tipo: 'attacca', da: mio, a: suo }), /Prima metti/);
  g = R.gioca(g, io, { tipo: 'rinforza', t: mio, n: g.daMettere });
  assert.equal(g.fase, 'attacco');
  const lontano = g.di.findIndex((d, t) => d !== io && !MAPPE.mondo.vicini[mio].includes(t));
  assert.throws(() => R.gioca(g, io, { tipo: 'attacca', da: mio, a: lontano }), /confinano/);
  // tris: i valori della scatola
  assert.equal(R.valoreTris(g, [0, 3, 6]), 6); // tre fanti
  assert.equal(R.valoreTris(g, [1, 4, 7]), 8); // tre cavalieri
  assert.equal(R.valoreTris(g, [2, 5, 8]), 4); // tre cannoni
  assert.equal(R.valoreTris(g, [0, 1, 2]), 10);
  assert.equal(R.valoreTris(g, [-1, 1, 4]), 12);
  assert.equal(R.valoreTris(g, [0, 1, 4]), 0);
  // la vista: i segreti degli altri non escono
  g.gioc[altro].carte = [4, 5];
  const v = R.vista(g, io);
  assert.equal(v.gioc[altro].carte, 2);
  assert.equal(v.gioc[altro].ob, undefined);
  assert.ok(v.gioc[io].ob);
  assert.equal(typeof v.mazzo, 'number');
}
// un’armata che attacca contro una: vince 15 volte su 36
assert.ok(Math.abs(probabilita(1, 1, 3) - 15 / 36) < 1e-9);

// --- la stanza online
const A = { player: 'a', name: 'Anna' },
  B = { player: 'b', name: 'Bea' },
  conf = { mappa: 'sicilia', persone: 2, computer: 1, livello: 'facile', modo: 'obiettivi' };
assert.throws(() => nuovaSala('r', 1, A, 0, { ...conf, mappa: '__proto__' }), /Mappa/);
assert.throws(() => nuovaSala('r', 1, A, 0, { ...conf, persone: 9 }), /giocatori|gioca/);
assert.throws(() => nuovaSala('r', 1, A, 0, { ...conf, computer: 7 }), /computer/);
assert.throws(() => nuovaSala('r', 1, A, 0, undefined));
const qui = () => 0;
{
  const rnd = caso(5),
    m = nuovaSala('r', 1, A, 0, conf);
  assert.equal(entra(m, B), true);
  assert.equal(entra(m, B), false);
  assert.throws(() => entra(m, { player: 'c', name: 'C' }), /piena/);
  assert.equal(lasciaPosto(m, 'b'), true);
  assert.throws(() => lasciaPosto(m, 'a'), /chiude/);
  entra(m, B);
  assert.throws(() => comincia(m, 'b', 0), /creata/);
  comincia(m, 'a', 0, rnd);
  assert.deepEqual(
    m.match.gioc.map(p => !!p.ia),
    [false, false, true]
  );
  const vb = vistaSala(m, 'b').match,
    vx = vistaSala(m, 'x').match;
  assert.ok(vb.gioc[1].ob && !vb.gioc[0].ob);
  assert.ok(vx.gioc.every(p => !p.ob && typeof p.carte === 'number'));
  assert.throws(() => muovi(m, 'x', { tipo: 'basta' }, 0), /Non sei/);
  // il computer aspetta il suo momento, poi muove; chi non muove in tempo viene guidato fino a fine turno
  let ora = 0,
    guidato = 0;
  // schieramento: mai fermi sul computer; chi non mette il suo carro in tempo se li vede mettere tutti
  muovi(m, m.match.gioc[m.match.turno].id, { tipo: 'schiera', t: m.match.di.indexOf(m.match.turno) }, 0, rnd);
  assert.equal(m.turnAt, TEMPO_CARRO);
  for (let k = 0; k < 2; k++) {
    const chi = m.match.turno;
    assert.ok(!m.match.gioc[chi].ia && m.match.fase === 'schiera');
    vaiAvanti(m, (ora = m.turnAt), qui, true, rnd);
    vaiAvanti(m, (ora += PASSO), qui, true, rnd);
    assert.equal(m.match.riserve[chi], 0);
  }
  assert.equal(m.match.fase, 'rinforzi');
  assert.equal(m.guida, false);
  for (let i = 0; i < 4000 && m.phase === 'playing' && guidato < 3; i++) {
    const p = m.match.gioc[m.match.turno],
      n = m.match.n;
    if (p.ia) {
      assert.equal(vaiAvanti(m, m.nextAt - 1, qui, true, rnd), false);
      ora = m.nextAt;
      vaiAvanti(m, ora, qui, true, rnd);
      assert.ok(m.match.n > n);
    } else {
      assert.equal(vaiAvanti(m, m.turnAt - 1, qui, true, rnd), false);
      ora = m.turnAt;
      assert.equal(vaiAvanti(m, ora, qui, true, rnd), true);
      const chi = m.match.turno,
        giro = m.match.giro;
      while (m.phase === 'playing' && m.match.turno === chi && m.match.giro === giro) {
        assert.equal(m.guida, true);
        vaiAvanti(m, (ora += PASSO), qui, true, rnd);
      }
      assert.equal(m.guida, false);
      guidato++;
    }
  }
  assert.ok(guidato === 3 || m.phase === 'finished');
}
{
  // lontano da un minuto: guida subito il computer; nessuno guarda: tutto fermo, poi si chiude senza vincitori
  const rnd = caso(9),
    m = nuovaSala('r', 1, A, 0, { ...conf, computer: 0 });
  entra(m, B);
  comincia(m, 'a', 0, rnd);
  const chi = m.match.gioc[m.match.turno].id;
  assert.equal(
    vaiAvanti(m, PASSO - 1, id => (id === chi ? LONTANO : 0), true, rnd),
    true
  );
  assert.ok(m.guida);
  assert.equal(vaiAvanti(m, 5000, qui, false, rnd), true);
  const n = m.match.n;
  assert.equal(vaiAvanti(m, 5000 + VUOTA - 1, qui, false, rnd), false);
  assert.equal(vaiAvanti(m, 9000, qui, true, rnd), true); // qualcuno torna
  assert.equal(m.turnAt, 9000 + TEMPO_CARRO);
  assert.equal(m.match.n, n);
  vaiAvanti(m, 10000, qui, false, rnd);
  vaiAvanti(m, 10000 + VUOTA, qui, false, rnd);
  assert.equal(m.phase, 'finished');
  assert.deepEqual(m.winners, []);
}
{
  // abbandoni: chi se ne va non muove più e non vince; se se ne vanno tutti finisce
  const m = nuovaSala('r', 1, A, 0, { ...conf, computer: 0 });
  entra(m, B);
  comincia(m, 'a', 0, caso(2));
  assert.equal(abbandona(m, 'b', 1), true);
  assert.equal(abbandona(m, 'b', 1), false);
  assert.throws(() => muovi(m, 'b', { tipo: 'basta' }, 1), /abbandonato/);
  abbandona(m, 'a', 2);
  assert.equal(m.phase, 'finished');
  assert.deepEqual(m.winners, []);
}
{
  // il premio: solo con almeno due persone
  for (const persone of [1, 2]) {
    const rnd = caso(4),
      m = nuovaSala('r', 1, A, 0, { ...conf, mappa: 'valle-aosta', persone: 2, computer: 1 });
    if (persone === 2) entra(m, B);
    comincia(m, 'a', 0, rnd);
    let ora = 0;
    for (let i = 0; i < 20000 && m.phase === 'playing'; i++) {
      const p = m.match.gioc[m.match.turno];
      if (p.ia) vaiAvanti(m, (ora = m.nextAt), qui, true, rnd);
      else muovi(m, p.id, mossaIA(vistaSala(m, p.id).match, m.match.turno, 'difficile', rnd), ora, rnd);
    }
    assert.equal(m.phase, 'finished');
    const umano = m.match.vince < persone;
    assert.equal(m.winners.length, persone === 2 && umano ? 1 : 0);
  }
}
console.log('PASS Risiko: 26 mappe, regole, partite dei computer, segreti e stanza online.');
