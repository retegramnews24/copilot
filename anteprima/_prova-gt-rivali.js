// Binotto GT, altre auto in pista per provare gli urti (docs/binotto-gt.md, «Fisica da pista»): per ora solo nella pagina di
// prova. Guidano da sole con la stessa fisica, si scansano se possono, e a comando vengono a toccare chi gioca. Solo conti.
import { localizza, terreno } from '/binotto-gt/pista.js';
import * as F from '/_prova-gt-fisica.js';
import { creaPilota, traiettoria } from '/_prova-gt-pilota.js';
import { mettiScia } from '/_prova-gt-scia.js';
import { urtaMuri, urtaAuto } from '/_prova-gt-urti.js';

const limita = (x, a, b) => Math.max(a, Math.min(b, x));
// toccate a comando: dove si mette l'altra auto (metri avanti e a sinistra, in proporzione alle misure) e da che parte spinge
export const TOCCATE = {
  dietroSx: 'Dietro, fiancata sinistra',
  dietroDx: 'Dietro, fiancata destra',
  tampona: 'Tamponata',
  fianco: 'Sportellata'
};

// chi guida da solo ha un aiuto contro il testacoda. Appena viene toccato lo perde per un secondo e lo ritrova piano nel
// mezzo dopo: con l'aiuto sempre acceso si scomponeva solo chi gioca, che non ce l'ha (proprietario, 27 dicembre)
const STABILE = 0.8,
  SENZA = 1,
  TORNA = 0.5;

export function creaRivali(pista, fondo, def, bravura) {
  let pilota = null; // la traiettoria costa un attimo: si calcola solo se serve
  let auto = [];
  const n = pista.punti.length;

  function nuova(i, lato = 0) {
    const p = pista.punti[((i % n) + n) % n];
    const q = F.nuovaAuto(p.x + p.sx * lato, p.z + p.sz * lato, Math.atan2(p.tx, p.tz), def);
    // chi guida da solo ha bisogno di qualche aiuto
    Object.assign(q.guida, { contro: 1, stabile: STABILE, limite: 1, coda: 1 });
    return Object.assign(q, {
      indice: ((i % n) + n) % n,
      lato,
      corsia: 0,
      persa: 0,
      y: p.y,
      libera: 0,
      toccata: 0, // secondi prima di riavere tutto l'aiuto
      frena: false
    });
  }
  // dove sta q rispetto ad a: metri avanti e a sinistra
  const rispetto = (a, q) => {
    const s = Math.sin(a.h),
      c = Math.cos(a.h),
      dx = q.x - a.x,
      dz = q.z - a.z;
    return [s * dx + c * dz, c * dx - s * dz];
  };

  function comandi(q, tutte) {
    // segue la sua traiettoria; per scansarsi o passare se ne sposta
    const c = pilota(q, q.corsia);
    let voglio = 0;
    // in curva veloce si resta in fila: ci si sposta solo dove l'auto ha presa d'avanzo
    const calmo = 1 - limita((Math.abs(q.r * q.u) - 5) / 6, 0, 1);
    for (const o of tutte) {
      if (o === q) continue;
      const [av, la] = rispetto(q, o);
      if (av < -4.8 || av > 28 || Math.abs(la) > 2.6) continue;
      const chiude = q.u - o.u;
      voglio = limita(q.corsia + (la > 0 ? -3 : 3), -3.6, 3.6);
      if (av < 6.5 + Math.max(0, chiude) * 0.8 && Math.abs(la) < 2.1 && chiude > -1) {
        c.gas = 0;
        c.freno = Math.max(c.freno, limita(chiude * 0.12, 0, 0.8));
      }
    }
    q.corsia += limita(voglio - q.corsia, -2.2 * F.PASSO, 2.2 * F.PASSO) * calmo;
    return { ...c, cambioAMano: false, aiuti: { abs: true, trazione: 2 } };
  }

  function rimetti(q, mia) {
    // un po' dietro a dov'era, se chi gioca non è lì
    let i = q.indice;
    if (mia && Math.hypot(pista.punti[i].x - mia.x, pista.punti[i].z - mia.z) < 25)
      i -= Math.round(40 / pista.passo);
    Object.assign(q, nuova(i, q.lato));
  }

  return {
    get auto() {
      return auto;
    },
    // quante auto, messe in fila davanti a chi gioca
    metti(quante, mia) {
      auto = auto.slice(0, quante);
      while (auto.length < quante) {
        const k = auto.length,
          q = nuova((mia?.indice || 0) + Math.round((16 + 13 * k) / pista.passo), k % 2 ? -2.3 : 2.3),
          v = Math.max(0, mia?.u || 0) * 0.9;
        q.u = v;
        q.marcia = v > 45 ? 5 : v > 32 ? 4 : v > 22 ? 3 : v > 12 ? 2 : 1;
        for (const w of q.ruote) w.giro = v / q.def.raggio;
        auto.push(q);
      }
    },
    // una sola auto davanti, a tanti metri e alla stessa velocità: per provare la scia
    davanti(mia, metri) {
      const i = (mia.indice + Math.round(metri / pista.passo)) % n,
        { e, verso } = traiettoria(pista);
      auto = [nuova(i, e[i])];
      const q = auto[0];
      q.h = verso[i];
      Object.assign(q, { u: mia.u, marcia: Math.max(1, mia.marcia) });
      for (const w of q.ruote) w.giro = mia.u / q.def.raggio;
    },
    // un'auto viene a toccare chi gioca, in quel punto e con quella differenza di velocità (m/s)
    tocca(mia, come, forza) {
      if (!auto.length) this.metti(1, mia);
      // quella più lontana, così non sparisce chi si sta battendo
      const q = auto.reduce((a, b) =>
        Math.hypot(b.x - mia.x, b.z - mia.z) > Math.hypot(a.x - mia.x, a.z - mia.z) ? b : a
      );
      const D = mia.def.sagoma,
        E = q.def.sagoma,
        lato = come === 'dietroDx' ? -1 : 1,
        fianco = (D.largo + E.largo) / 2 + 0.06;
      // muso contro la parte dietro della fiancata, oppure in coda, oppure porta contro porta
      const [av, la, du, dv] =
        come === 'tampona'
          ? [-(D.dietro + E.davanti + 0.08), 0.35, forza, 0]
          : come === 'fianco'
            ? [0.1, fianco, 0, -forza]
            : // il muso arriva all'altezza delle ruote dietro
              [-(D.dietro * 0.62 + E.davanti) + 0.9, lato * fianco, 0.6, -lato * forza];
      const s = Math.sin(mia.h),
        c = Math.cos(mia.h);
      const fresca = nuova(mia.indice, q.lato);
      Object.assign(fresca, {
        x: mia.x + s * av + c * la,
        z: mia.z + c * av - s * la,
        h: mia.h,
        // in curva va come se fosse attaccata a chi gioca, più la spinta
        u: mia.u - mia.r * la + du,
        v: mia.v + mia.r * av + dv,
        r: mia.r,
        y: mia.y,
        indice: mia.indice,
        marcia: Math.max(1, mia.marcia),
        // finché non è passata tiene il volante di chi gioca, se no in curva andrebbe dritta prima di toccare
        copia: 0.35
      });
      fresca.ruote.forEach((w, i) => (w.giro = mia.ruote[i].giro + du / q.def.raggio));
      Object.assign(q, fresca);
      return q;
    },
    // un passo per tutte. mia = l'auto di chi gioca; botta(b) = chi gioca è stato toccato
    passo(mia, c, botta) {
      if (auto.length) pilota ??= creaPilota(pista, bravura);
      const tutte = [mia, ...auto];
      for (const q of tutte) mettiScia(pista, q, tutte);
      for (const q of auto) {
        const lontana = Math.hypot(q.x - mia.x, q.z - mia.z);
        const k = q.copia > 0 ? { ...c, cambioAMano: false } : comandi(q, tutte);
        q.copia = Math.max(0, (q.copia || 0) - F.PASSO);
        q.guida.stabile = STABILE * (1 - limita(q.toccata / TORNA, 0, 1));
        q.toccata = Math.max(0, q.toccata - F.PASSO);
        F.passo(q, k, fondo, F.PASSO);
        q.frena = k.freno > 0.05;
        urtaMuri(pista, q);
        q.y = terreno(pista, q.x, q.z, q.indice).y;
        // girata o ferma da un pezzo: torna in strada, ma non sotto gli occhi di chi gioca
        const p = pista.punti[q.indice],
          verso = Math.sin(q.h) * p.tx + Math.cos(q.h) * p.tz;
        q.persa = q.u < 3 || verso < 0.2 ? q.persa + F.PASSO : 0;
        // lontanissima: torna poco più avanti di chi gioca, se no non la si rivede più
        if (lontana > 320) Object.assign(q, nuova(mia.indice + Math.round(150 / pista.passo), q.lato));
        else if (q.persa > (lontana < 30 ? 6 : 3)) rimetti(q, mia);
      }
      for (let i = 0; i < auto.length; i++) {
        const b = urtaAuto(mia, auto[i]);
        if (b) (botta(b), (auto[i].toccata = SENZA + TORNA));
        for (let k = i + 1; k < auto.length; k++)
          if (urtaAuto(auto[i], auto[k])) auto[i].toccata = auto[k].toccata = SENZA + TORNA;
      }
    }
  };
}
