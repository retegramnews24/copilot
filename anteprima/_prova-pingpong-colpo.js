// Previsioni e gesto per l'allenamento di ping pong (anteprima/_prova-pingpong.html, docs/ping-pong.md). Il colpo vero
// lo fanno le mosse di Blender (public/lobby3d/pingpong-mosse.js); qui restano le cose che servono attorno:
// - la strada della pallina, simulata con la fisica (rimbalzo compreso): i punti dove la si può colpire;
// - il punto più comodo davanti al corpo (per sapere se arriva di dritto o di rovescio);
// - la forza del gesto: quanto gira la vista negli ultimi 0,1 s (niente sotto 0,3 rad/s, piena a 4 rad/s).
// Niente three qui dentro, così si prova anche in node (tests/pingpong-colpo.test.mjs); la fisica
// (public/pingpong-fisica.js) si passa da fuori.

export function creaColpo(F) {
  const { TAVOLO, voloVeloce, vec } = F;
  const { H } = TAVOLO;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const C = {
    AVANTI: 0.45, // il punto del colpo: davanti al corpo (40 cm davanti agli occhi)
    ALTEZZA: H + 0.22, // 0,98 m
    MIN: H + 0.05,
    MAX: H + 0.55,
    // spalla destra del personaggio di Binottoland (misurata nella pagina: spalle larghe, a 1,20 m); il corpo sta 5 cm
    // dietro gli occhi
    SPALLA: { y: 1.2, destra: 0.33, dietro: 0.05 },
    PORTATA: 0.78, // dalla spalla al centro della paletta: braccio 57 cm, più 22 cm dalla mano al centro
    BATTUTA: { DA: 1.05, A: 0.92 } // in battuta si colpisce mentre scende fra 1,05 e 0,92 m
  };

  // il corpo guarda verso -x (la rete); la destra è -z. Spalla destra e punto del colpo «di partenza»
  const spalla = io => [io.x + C.SPALLA.dietro, C.SPALLA.y, io.z - C.SPALLA.destra];
  const nominale = io => [io.x - C.AVANTI, C.ALTEZZA, io.z - 0.08 + 0.7 * Math.sin(io.yaw)];

  // la strada della pallina, simulata col volo leggero: i punti dove la si può colpire (dopo il rimbalzo nella propria
  // metà; in battuta, mentre scende fra 1,05 e 0,92 m) e se tocca la propria metà. lato: 1 la metà x > 0, 0 l'altra.
  // adesso: orologio del gioco. saltaAltro: la battuta dell'altro, che rimbalza prima dalla sua parte
  function traccia(
    b,
    P,
    { lato = 1, giaRimbalzata = false, battuta = false, saltaAltro = false, adesso = 0 } = {}
  ) {
    const c = { p: [...b.p], v: [...b.v], w: [...b.w] };
    const punti = [];
    let rimbalzi = giaRimbalzata ? 1 : 0;
    let tocca = giaRimbalzata;
    let daSaltare = saltaAltro ? 1 : 0;
    // (3 secondi: la difesa alta rimbalza alta e ci mette tanto a scendere)
    for (let t = 0.004; t < 3; t += 0.004) {
      const ev = voloVeloce(c, 0.004, P);
      for (const e of ev)
        if (e.tipo === 'tavolo') {
          if (e.lato === lato) {
            rimbalzi++;
            tocca = true;
          } else if (daSaltare && !rimbalzi) daSaltare--;
          else if (!battuta) rimbalzi = 9; // rimbalza dall'altra parte: non è più per me
        }
      const punto = { t: adesso + t, p: [...c.p], v: [...c.v], w: [...c.w] };
      if (battuta) {
        if (rimbalzi) break;
        if (c.v[1] < 0 && c.p[1] <= C.BATTUTA.DA && c.p[1] >= C.BATTUTA.A) punti.push(punto);
        if (c.v[1] < 0 && c.p[1] < C.BATTUTA.A) break;
      } else {
        if (rimbalzi >= 2 || c.p[1] < 0.2) break;
        if (rimbalzi === 1) punti.push(punto);
      }
    }
    return { punti, tocca, battuta };
  }

  // il punto della strada della pallina più vicino al punto del colpo di partenza, alla portata del braccio
  function scegli(tr, io, adesso) {
    if (!tr) return null;
    const nom = nominale(io),
      sp = spalla(io);
    let meglio = null,
      d0 = Infinity;
    for (const q of tr.punti) {
      if (q.t < adesso + 0.02) continue;
      if (!tr.battuta && (q.p[1] < C.MIN || q.p[1] > C.MAX)) continue;
      if (vec.len(vec.sub(q.p, sp)) > C.PORTATA) continue;
      const d = vec.len(vec.sub(q.p, nom));
      if (d < d0) {
        d0 = d;
        meglio = q;
      }
    }
    return meglio;
  }

  // forza del gesto: giro della vista negli ultimi 0,1 s (storia: [{ t, yaw, pitch }], tempo vero in secondi)
  function forzaGesto(storia, ora, pieno = 4) {
    let giro = 0;
    for (let i = 1; i < storia.length; i++)
      if (storia[i].t > ora - 0.1)
        giro += Math.hypot(storia[i].yaw - storia[i - 1].yaw, storia[i].pitch - storia[i - 1].pitch);
    const w = giro / 0.1;
    return clamp((w - 0.3) / (pieno - 0.3), 0, 1);
  }

  return { C, spalla, nominale, traccia, scegli, forzaGesto };
}
