// Binotto GT, il suono dei cordoli (docs/binotto-gt.md, «Fisica da pista»): per ora solo nella pagina di prova. Ogni dente
// del cordolo è un colpo sordo della gomma: più si va forte più i colpi sono fitti, forti e aperti. PROVVISORIO: i colpi
// sono registrazioni vere (_prova-gt-registrati.js), ma non di un cordolo; al loro posto va quella di un'auto sulle strisce.
import { REGISTRATI } from '/_prova-gt-registrati.js';

const limita = (x, a, b) => Math.max(a, Math.min(b, x));
export const DENTI = 0.4; // metri tra un dente e l'altro
// i giri di suono già pronti, uno per velocità (m/s): tra uno e l'altro si sfuma, così il colpo resta quello di una gomma e
// non diventa più acuto o più grave solo perché si va più forte
export const VELOCITA = [9, 18, 34, 62];

// un giro di cordolo alla velocità data: colpi presi dalle registrazioni, uno per dente, mai due uguali di fila; il cambio
// di colore, ogni 2 metri, batte un po' di più. Si fa girare in tondo
export function cuciCordolo(fonti, hz, vel, seme = 11) {
  const caso = () => (seme = (seme * 1664525 + 1013904223) >>> 0) / 4294967296,
    ogni = DENTI / vel,
    blocco = Math.round(2 / DENTI),
    denti = Math.ceil(1.6 / ogni / blocco) * blocco,
    n = Math.round(denti * ogni * hz),
    d = new Float32Array(n);
  let prima = -1;
  for (let k = 0; k < denti; k++) {
    let q = Math.floor(caso() * fonti.length);
    if (q === prima) q = (q + 1) % fonti.length;
    prima = q;
    const f = fonti[q],
      da = Math.round((k + 0.12 * (caso() - 0.5)) * ogni * hz),
      forte = (0.7 + 0.5 * caso()) * (k % blocco ? 1 : 1.35),
      // il colpo si spegne prima del dente dopo, se no a forte velocità diventa un rombo unico
      cala = Math.min(0.035, ogni * 1.1) * hz,
      lungo = Math.min(f.length, Math.round(cala * 5));
    for (let i = 0; i < lungo; i++) d[(da + i + n) % n] += f[i] * forte * Math.exp(-i / cala);
  }
  let e = 0;
  for (const x of d) e += x * x;
  e = Math.sqrt(e / n);
  for (let i = 0; i < n; i++) d[i] = 0.6 * Math.tanh(d[i] / (3 * e));
  return d;
}

// quanto pesa ogni giro alla velocità data (i due vicini, a potenza costante) e quanto va accelerato
export function pesi(vel) {
  const x = limita(vel, VELOCITA[0], VELOCITA.at(-1));
  let i = 0;
  while (i < VELOCITA.length - 2 && x > VELOCITA[i + 1]) i++;
  const t = Math.log(x / VELOCITA[i]) / Math.log(VELOCITA[i + 1] / VELOCITA[i]);
  return VELOCITA.map((v, k) => ({
    forte: k === i ? Math.cos((t * Math.PI) / 2) : k === i + 1 ? Math.sin((t * Math.PI) / 2) : 0,
    passo: limita(vel / v, 0.3, 2.2)
  }));
}

export function creaCordolo(suoni) {
  let giri = null,
    arriva = null,
    volume = 1;
  function prepara() {
    const ctx = suoni.contesto;
    if (arriva || !ctx || !suoni.uscita) return;
    arriva = (async () => {
      const fonti = await Promise.all(
        [...REGISTRATI.sordo, ...REGISTRATI.pieno].map(async testo => {
          const b = await ctx.decodeAudioData(Uint8Array.from(atob(testo), c => c.charCodeAt(0)).buffer),
            x = b.getChannelData(0),
            alto = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0.001);
          let da = 0;
          while (da < x.length && Math.abs(x[da]) < alto * 0.06) da++;
          return x.slice(da).map(v => v / alto);
        })
      );
      const taglio = ctx.createBiquadFilter(),
        lato = ctx.createStereoPanner(),
        forte = ctx.createGain();
      taglio.type = 'lowpass';
      forte.gain.value = 0;
      taglio.connect(forte).connect(lato).connect(suoni.uscita);
      const voci = VELOCITA.map((v, k) => {
        const dati = cuciCordolo(fonti, ctx.sampleRate, v, 11 + k),
          b = ctx.createBuffer(1, dati.length, ctx.sampleRate),
          s = ctx.createBufferSource(),
          g = ctx.createGain();
        b.copyToChannel(dati, 0);
        s.buffer = b;
        s.loop = true;
        g.gain.value = 0;
        s.connect(g).connect(taglio);
        s.start();
        return { g: g.gain, r: s.playbackRate };
      });
      giri = { voci, taglio: taglio.frequency, lato: lato.pan, forte: forte.gain };
    })();
    arriva.catch(e => console.warn('Binotto GT, suono dei cordoli non pronto', e));
  }
  return {
    prepara,
    get pronto() {
      return !!giri;
    },
    mescola: v => (volume = v),
    // ogni fotogramma: quante ruote sono sul cordolo, quanto sono cariche e da che parte
    aggiorna(auto) {
      if (!giri) return;
      const t = suoni.contesto.currentTime,
        vel = Math.hypot(auto.u, auto.v),
        sopra = auto.ruote.filter(w => w.fondo === 'cordolo' && w.carico > 0),
        peso = sopra.reduce((s, w) => s + w.carico, 0) / (auto.def.massa * 9.81),
        si = sopra.length && vel > 1.5;
      giri.forte.setTargetAtTime(
        si ? 1.1 * volume * Math.sqrt(limita(peso, 0.12, 1)) * (0.3 + 0.7 * Math.min(1, vel / 45)) : 0,
        t,
        si ? 0.012 : 0.04
      );
      if (!si) return;
      giri.taglio.setTargetAtTime(500 + 75 * Math.min(60, vel), t, 0.04);
      giri.lato.setTargetAtTime(
        limita((-0.5 * sopra.reduce((s, w) => s + Math.sign(w.dy), 0)) / 2, -0.5, 0.5),
        t,
        0.03
      );
      pesi(vel).forEach((p, k) => {
        giri.voci[k].g.setTargetAtTime(p.forte, t, 0.04);
        giri.voci[k].r.setTargetAtTime(p.passo, t, 0.03);
      });
    }
  };
}
