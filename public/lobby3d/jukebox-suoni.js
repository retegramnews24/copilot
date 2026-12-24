// I rumori del meccanismo del jukebox (docs/jukebox.md), fatti sul momento: il motorino della giostra, la pinza, il mozzo
// che entra nel disco e la puntina che si appoggia. ac(): l'AudioContext della Lobby (o null); forza(): da 0 a 1.
export function suoniJukebox(ac, forza) {
  let rumore = null;
  function soffio(c) {
    if (rumore?.sampleRate !== c.sampleRate) {
      rumore = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      const d = rumore.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = c.createBufferSource();
    s.buffer = rumore;
    return s;
  }
  // un colpo di rumore filtrato: frequenza, durata, volume, quando
  function colpo(hz, durata, volume, dopo = 0, q = 3) {
    const c = ac(),
      v = volume * forza();
    if (c?.state !== 'running' || v < 0.002) return;
    const s = soffio(c),
      f = c.createBiquadFilter(),
      g = c.createGain(),
      t = c.currentTime + dopo;
    f.type = 'bandpass';
    f.frequency.value = hz;
    f.Q.value = q;
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + durata);
    s.connect(f).connect(g).connect(c.destination);
    s.start(t, Math.random());
    s.stop(t + durata);
  }
  return {
    giostra() {
      for (let i = 0; i < 14; i++) colpo(420 + (i % 2) * 90, 0.05, 0.16, 0.1 + i * 0.125, 6);
    },
    pinza() {
      colpo(1500, 0.06, 0.5);
      colpo(620, 0.09, 0.45, 0.02);
    },
    clic() {
      colpo(900, 0.07, 0.6);
      colpo(210, 0.14, 0.8);
    },
    puntina() {
      colpo(260, 0.12, 0.7);
      for (let i = 0; i < 9; i++)
        colpo(2600 + Math.random() * 1500, 0.02, 0.22, 0.12 + Math.random() * 0.9, 1);
    }
  };
}
