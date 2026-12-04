// Suono breve comune (public/suoni-brevi.js): con un contesto audio finto si controlla che faccia gli stessi passi
// delle vecchie funzioni tone (tono, discesa, attacco o partenza piena, spegnimento, coda).
import assert from 'node:assert/strict';
import { blip } from '../public/suoni-brevi.js';

function fakeAudio() {
  const log = [];
  const param = name => ({
    setValueAtTime: (v, t) => log.push([name, 'set', v, t]),
    exponentialRampToValueAtTime: (v, t) => log.push([name, 'exp', v, t])
  });
  const node = kind => ({
    kind,
    connect(to) {
      log.push([kind, 'connect', to.kind]);
      return to;
    },
    disconnect: () => log.push([kind, 'disconnect'])
  });
  const ac = {
    currentTime: 10,
    createOscillator: () =>
      Object.assign(node('osc'), {
        frequency: param('freq'),
        start: t => log.push(['osc', 'start', t]),
        stop: t => log.push(['osc', 'stop', t])
      }),
    createGain: () => Object.assign(node('gain'), { gain: param('gain') })
  };
  return { ac, log };
}
const round = log => log.map(r => r.map(v => (typeof v === 'number' ? +v.toFixed(6) : v)));

// partenza piena, discesa di tono, coda normale
{
  const { ac, log } = fakeAudio();
  blip(ac, { kind: 'out' }, { at: 1, hz: 400, to: 200, decay: 0.3, level: 0.5, type: 'square' });
  assert.deepEqual(round(log), [
    ['freq', 'set', 400, 1],
    ['freq', 'exp', 200, 1.3],
    ['gain', 'set', 0.5, 1],
    ['gain', 'exp', 0.0001, 1.3],
    ['osc', 'connect', 'gain'],
    ['gain', 'connect', 'out'],
    ['osc', 'start', 1],
    ['osc', 'stop', 1.32]
  ]);
}
// tono fisso, attacco morbido, coda lunga, ora del contesto
{
  const { ac, log } = fakeAudio();
  const osc = [];
  const make = ac.createOscillator;
  ac.createOscillator = () => {
    const o = make();
    osc.push(o);
    return o;
  };
  blip(ac, { kind: 'out' }, { hz: 300, decay: 0.2, level: 0.1, attack: 0.01, tail: 0.05 });
  assert.deepEqual(round(log), [
    ['freq', 'set', 300, 10],
    ['gain', 'set', 0.0001, 10],
    ['gain', 'exp', 0.1, 10.01],
    ['gain', 'exp', 0.0001, 10.2],
    ['osc', 'connect', 'gain'],
    ['gain', 'connect', 'out'],
    ['osc', 'start', 10],
    ['osc', 'stop', 10.25]
  ]);
  assert.equal(osc[0].type, 'sine');
  osc[0].onended();
  assert.deepEqual(log.slice(-2), [
    ['osc', 'disconnect'],
    ['gain', 'disconnect']
  ]);
}
// volume zero: non si parte da zero (la discesa esponenziale da zero non funziona)
{
  const { ac, log } = fakeAudio();
  blip(ac, { kind: 'out' }, { at: 0, hz: 100, decay: 0.1, level: 0 });
  assert.deepEqual(log[1], ['gain', 'set', 0.0002, 0]);
}

console.log(
  'PASS suoni brevi: tono, discesa, attacco, partenza piena, spegnimento e coda come le vecchie funzioni.'
);
