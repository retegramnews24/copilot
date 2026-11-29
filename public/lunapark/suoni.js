// Suoni del Lunapark (docs/lunapark.md, «Suoni»; file CC0 in suoni/, elenco in suoni/LEGGIMI.txt).
// Ogni suono sta alla sua sorgente e cala con la distanza in modo naturale (richiesta del proprietario): il mare sulla
// riva, nel punto più vicino a te; i gabbiani sopra il mare. Il vento è dappertutto, più forte in alto.
// Musica (la prima canzoncina era troppo ripetitiva, tolta): tre pezzi diversi a rotazione con una pausa tra uno e
// l'altro, bassa, dagli altoparlanti del calcinculo e degli autoscontri, ognuno col suo ordine.
// In three il mare è verso -z: la riva sta a z ≈ -91.
import { soundAllowed } from '../sound-pref.js';

const FILES = { onde: 'onde.mp3', vento: 'vento.mp3', g1: 'gabbiano_1.wav', g2: 'gabbiano_2.wav', g3: 'gabbiano_3.wav', g4: 'gabbiano_4.wav' };
const MUSIC = ['musica_circo.mp3', 'musica_valzer.mp3', 'musica_bossa.mp3'];
const SPEAKERS = [
  { at: [-38, 3, -12], next: 0 }, // calcinculo
  { at: [-36, 3, 30], next: 1 } // autoscontri
];
const MUSIC_GAIN = 0.22; // bassa (richiesta del proprietario); gli ambientali stanno sopra
// Il brusio della gente (nella registrazione vera di riferimento è il suono principale di un luna park): dove la
// gente si ferma (piazza e fontana, viale, chioschi, file delle giostre, lungomare), tre «voci» per posto fatte di
// rumore filtrato sulle formanti della voce, che parlano a sillabe con pause; ognuna cala con la distanza.
const CROWD = [
  [2, 1.6, 10], // piazza della fontana
  [0, 1.6, 45], // viale verso l'arco
  [-17, 1.6, -2], // chioschi del viale ovest
  [-23, 1.6, -12], // fila del calcinculo
  [-11, 1.6, 25], // fila degli autoscontri
  [32, 1.6, 30], // fila delle montagne russe
  [0, 1.6, -58], // fila della ruota e lungomare
  [14, 1.6, -20] // giochi a premio del viale est
];
const SHORE_Z = -91;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// sorgente nello spazio: forte vicino, cala con la distanza (modello «inverse» del Web Audio, come nella realtà)
function panner(ctx, ref, rolloff, model = 'inverse') {
  const p = ctx.createPanner();
  p.panningModel = 'equalpower';
  p.distanceModel = model;
  p.refDistance = ref;
  p.maxDistance = 1000;
  p.rolloffFactor = rolloff;
  return p;
}

export function makeSuoni(getAudio) {
  let ready = null;
  let ctx = null;
  let master = null;
  let sea = null;
  let seaP = null;
  let wind = null;
  let music = [];
  const crowd = []; // le voci del brusio
  const buf = {};
  let nextGull = 0;

  async function start(ac) {
    ctx = ac;
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    const base = new URL('suoni/', import.meta.url).href;
    await Promise.all(
      Object.entries(FILES).map(async ([k, f]) => {
        try {
          buf[k] = await ctx.decodeAudioData(await (await fetch(base + f)).arrayBuffer());
        } catch {}
      })
    );
    const loop = (b, g, dest = master) => {
      if (!b) return null;
      const s = ctx.createBufferSource();
      s.buffer = b;
      s.loop = true;
      const gain = ctx.createGain();
      gain.gain.value = g;
      s.connect(gain).connect(dest);
      s.start(ctx.currentTime, Math.random() * b.duration);
      return gain;
    };
    // il mare: una sorgente sulla riva che ti segue lungo la costa (la riva è lunga: è sempre il punto più vicino)
    // richiesta del proprietario: il mare si sente bene appena si arriva verso la riva. Pieno entro 30 m dall'acqua
    // (spiaggia e lungomare), un quarto a 60 m (parte nord del parco), quasi niente all'arrivo dal vialetto
    seaP = panner(ctx, 30, 2, 'exponential');
    seaP.positionY.value = 0;
    seaP.positionZ.value = SHORE_Z;
    seaP.connect(master);
    sea = loop(buf.onde, 0.2, seaP); // molto più basso (richiesta del proprietario: «lo sento dentro le orecchie»)
    wind = loop(buf.vento, 0);
    nextGull = ctx.currentTime + 3;
    // il brusio: rumore bianco → due formanti (F1, F2) → volume a sillabe → la sua posizione
    const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    for (const at of CROWD) {
      const p = panner(ctx, 3, 1);
      [p.positionX.value, p.positionY.value, p.positionZ.value] = at;
      p.connect(master);
      for (let k = 0; k < 3; k++) {
        const src = ctx.createBufferSource();
        src.buffer = nb;
        src.loop = true;
        const f1 = ctx.createBiquadFilter();
        f1.type = 'bandpass';
        f1.Q.value = 5;
        f1.frequency.value = 450 + Math.random() * 350;
        const f2 = ctx.createBiquadFilter();
        f2.type = 'bandpass';
        f2.Q.value = 3;
        f2.frequency.value = 1300 + Math.random() * 900;
        const g = ctx.createGain();
        g.gain.value = 0;
        const mix = ctx.createGain();
        mix.gain.value = 1;
        src.connect(f1).connect(g);
        src.connect(f2).connect(g);
        g.connect(mix).connect(p);
        src.start(0, Math.random() * 2);
        crowd.push({ g, f1, f2, next: 0, base: 0.5 + Math.random() * 0.5 });
      }
    }
    // la musica si carica dopo, senza far aspettare il mare
    for (const s of SPEAKERS) {
      s.p = panner(ctx, 6, 1); // come nella realtà: −6 dB ogni volta che la distanza raddoppia
      [s.p.positionX.value, s.p.positionY.value, s.p.positionZ.value] = s.at;
      s.p.connect(master);
      s.at0 = ctx.currentTime + 2 + Math.random() * 8;
    }
    music = await Promise.all(
      MUSIC.map(async f => {
        try {
          return await ctx.decodeAudioData(await (await fetch(base + f)).arrayBuffer());
        } catch {
          return null;
        }
      })
    );
  }

  // un pezzo dopo l'altro, con 20-45 s di silenzio in mezzo
  function playNext(s) {
    const list = music.filter(Boolean);
    if (!list.length) return;
    const b = list[s.next % list.length];
    s.next++;
    const src = ctx.createBufferSource();
    src.buffer = b;
    const g = ctx.createGain();
    g.gain.value = MUSIC_GAIN;
    src.connect(g).connect(s.p);
    src.start();
    s.at0 = ctx.currentTime + b.duration + 20 + Math.random() * 25;
  }

  function gull(cam) {
    const keys = ['g1', 'g2', 'g3', 'g4'].filter(k => buf[k]);
    if (!keys.length) return;
    const s = ctx.createBufferSource();
    s.buffer = buf[keys[Math.floor(Math.random() * keys.length)]];
    s.playbackRate.value = 0.9 + Math.random() * 0.25;
    // sopra il mare e la spiaggia (non sopra il parco): vicino alla riva li senti forti, dal vialetto appena
    const p = panner(ctx, 8, 1.5, 'exponential');
    p.positionX.value = cam.x + (Math.random() - 0.5) * 70;
    p.positionY.value = 8 + Math.random() * 12;
    p.positionZ.value = -70 - Math.random() * 40;
    const g = ctx.createGain();
    g.gain.value = 0.9 + Math.random() * 0.5;
    s.connect(g).connect(p).connect(master);
    s.start();
  }

  return {
    // ogni fotogramma: telecamera (ascoltatore) e quanto sei in alto
    update(camera) {
      const ac = getAudio();
      if (!ac || ac.state !== 'running') return;
      if (!ready) {
        ready = start(ac);
        return;
      }
      if (!master) return;
      const now = ctx.currentTime;
      master.gain.setTargetAtTime(soundAllowed() ? 1 : 0, now, 0.3);
      const c = camera.position;
      const L = ctx.listener;
      const f = camera.getWorldDirection(camera.userData.dir || (camera.userData.dir = c.clone()));
      if (L.positionX) {
        L.positionX.setTargetAtTime(c.x, now, 0.05);
        L.positionY.setTargetAtTime(c.y, now, 0.05);
        L.positionZ.setTargetAtTime(c.z, now, 0.05);
        L.forwardX.setTargetAtTime(f.x, now, 0.05);
        L.forwardY.setTargetAtTime(f.y, now, 0.05);
        L.forwardZ.setTargetAtTime(f.z, now, 0.05);
        L.upX.value = 0;
        L.upY.value = 1;
        L.upZ.value = 0;
      } else {
        L.setPosition(c.x, c.y, c.z);
        L.setOrientation(f.x, f.y, f.z, 0, 1, 0);
      }
      // mare: la sorgente sulla riva davanti a te; il volume lo fa la distanza
      const toShore = Math.max(0, c.z - SHORE_Z);
      seaP?.positionX.setTargetAtTime(clamp(c.x, -2000, 2000), now, 0.2);
      // vento: dappertutto, un po' a terra e forte in cima alla ruota e alle montagne russe
      // (abbassato, richiesta del proprietario: «il vento mi pare troppo forte»: −10 dB a terra, −8 in alto)
      wind?.gain.setTargetAtTime(0.04 + 0.2 * clamp(c.y / 45, 0, 1), now, 0.5);
      // gabbiani: ogni 6-18 s, più di rado lontano dal mare
      if (now > nextGull) {
        nextGull = now + (6 + Math.random() * 12) * (toShore > 120 ? 2 : 1);
        gull(c);
      }
      for (const s of SPEAKERS) if (s.p && music.length && now > s.at0) playNext(s);
      // il brusio: ogni voce cambia sillaba ogni 0,1-0,35 s (a volte una pausa), e le formanti si spostano un poco
      for (const v of crowd) {
        if (now < v.next) continue;
        const pausa = Math.random() < 0.18;
        v.g.gain.setTargetAtTime(pausa ? 0 : 0.35 * v.base * (0.4 + Math.random() * 0.6), now, 0.035);
        v.f1.frequency.setTargetAtTime(400 + Math.random() * 450, now, 0.05);
        v.f2.frequency.setTargetAtTime(1200 + Math.random() * 1100, now, 0.05);
        v.next = now + (pausa ? 0.4 + Math.random() * 1.2 : 0.1 + Math.random() * 0.25);
      }
    }
  };
}
