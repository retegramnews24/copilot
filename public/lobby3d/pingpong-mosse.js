// Le mosse del personaggio nel ping pong (docs/ping-pong.md, «Mosse del personaggio»): fatte in Blender
// (blender/pingpong-mosse.blend, script blender/pingpong_mosse.py) ed esportate in lobby3d/models/pingpong-mosse.json.
// Scelta del proprietario: i movimenti li decide il personaggio. La racchetta che tocca la pallina è quella della mossa,
// con la sua velocità; il gioco aggiunge solo tre cose del corpo e un piccolo aiuto:
// - il corpo si sposta (fino a 35 cm di lato e in avanti, si abbassa fino a 25 cm o si alza di 8) perché al contatto
//   la paletta sia sulla pallina;
// - il corpo gira (fino a 35°) perché il colpo vada dove deve; lo sbaglio di tempo del clic lo gira ancora (presto
//   incrociato, tardi lungolinea, 10° ogni 30 millesimi);
// - l'aiuto gira il polso di pochi gradi (al massimo 25, scelta del proprietario) perché la pallina cada sul tavolo
//   dell'altro.
// Tempo: dal clic al contatto 0,12 s, come prima: la corsa in avanti della mossa (dalla carica al contatto) dura 0,12 s
// e il resto della mossa va alla stessa velocità. Prima del clic, quando la pallina arriva, il personaggio si prepara da
// solo: va verso la carica della mossa e verso la pallina.
// Niente three qui dentro: si prova anche in node (tests/pingpong-mosse.test.mjs). La fisica e il file delle mosse si
// passano da fuori.

export function creaMosse(F, M) {
  const { TAVOLO, PALLINA, RACCHETTA, voloVeloce, urto, vec } = F;
  const { H, L2, W2 } = TAVOLO;
  const FPS = M.fps,
    PRESA = M.presa,
    RAD = Math.PI / 180;
  const C = {
    T_AVANTI: 0.12, // dal clic al contatto
    PRIMA: 0.35, // clic buono fino a 0,35 s prima (il colpo aspetta da solo) e fino a 0,05 dopo (gioco più facile)
    DOPO: 0.05,
    MARGINE: 0.15, // sbaglio oltre il quale la racchetta non incontra più la pallina
    GRADI_PER_30MS: 10,
    SPOSTA: 0.35, // quanto si sposta il corpo per arrivare sulla pallina (scelta del punto e preparazione)
    SPOSTA_COLPO: 0.6, // al colpo, col giro del corpo (la racchetta gira su un arco)
    // oltre CIMA sopra il tavolo un tiro costa CIMA_PESO per metro: niente palloni al soffitto, ma la difesa alta deve
    // poter salire abbastanza da cadere in mezzo (provato: più bassa va lunga)
    CIMA: 1.2,
    CIMA_PESO: 1,
    ABBASSA: 0.25,
    ALZA: 0.08,
    GIRO: 35, // quanto gira il corpo per mandare la pallina dove deve (gradi)
    POLSO: 25, // l'aiuto: quanto gira il polso (gradi; scelta del proprietario, per me e per il computer)
    SOPRA_RETE: 0.07,
    RITORNO: 0.25 // dalla fine della mossa al pronto
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const liscia = x => {
    const t = clamp(x, 0, 1);
    return t * t * (3 - 2 * t);
  };
  const lerp = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  const nlerp = (a, b, t) => {
    const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1;
    const q = a.map((x, i) => x + (s * b[i] - x) * t);
    const l = Math.hypot(...q);
    return q.map(x => x / l);
  };
  // giro attorno a un asse (Rodrigues)
  const ruota = (v, k, a) => {
    const c = Math.cos(a),
      s = Math.sin(a);
    return vec.add(vec.add(vec.mul(v, c), vec.mul(vec.cross(k, v), s)), vec.mul(k, vec.dot(k, v) * (1 - c)));
  };
  // il verso del giocatore: yb è il giro del corpo attorno all'alto (come la rotazione del personaggio nel gioco);
  // con yb = 90° guarda verso -x (la mia parte), con yb = -90° verso +x (il computer)
  const assi = yb => ({ av: [-Math.sin(yb), 0, -Math.cos(yb)], de: [Math.cos(yb), 0, -Math.sin(yb)] });
  const inMondo = (v, yb) => {
    const { av, de } = assi(yb);
    return [av[0] * v[0] + de[0] * v[1], v[2], av[2] * v[0] + de[2] * v[1]];
  };
  const giroY = (v, a) => [
    v[0] * Math.cos(a) + v[2] * Math.sin(a),
    v[1],
    -v[0] * Math.sin(a) + v[2] * Math.cos(a)
  ];
  const angoloY = (a, b) => Math.atan2(a[2] * b[0] - a[0] * b[2], a[0] * b[0] + a[2] * b[2]);

  const mossa = nome => M.mosse[nome];
  const ultimo = nome => M.mosse[nome].quadri.length - 1;
  // quanto dura la corsa in avanti (dal clic al contatto)
  // (la battuta va 2,5 volte più svelta della mossa di Blender: circa 0,11 s; provato con la fisica, più piano finisce in
  // rete, più forte va lunga)
  const tAvanti = (nome, battuta) =>
    battuta ? (mossa(nome).contatto - mossa(nome).carica) / FPS / 2.5 : C.T_AVANTI;
  // un fotogramma della mossa (anche a metà fra due)
  function quadro(nome, f) {
    const Q = M.mosse[nome].quadri;
    f = clamp(f, 0, Q.length - 1);
    const i = Math.floor(f),
      j = Math.min(Q.length - 1, i + 1),
      t = f - i;
    const a = Q[i],
      b = Q[j];
    const q = {};
    for (const k in a.q) q[k] = nlerp(a.q[k], b.q[k], t);
    return {
      q,
      corpo: lerp(a.corpo, b.corpo, t),
      c: lerp(a.c, b.c, t),
      punta: vec.norm(lerp(a.punta, b.punta, t)),
      nera: vec.norm(lerp(a.nera, b.nera, t))
    };
  }
  // a metà fra due fotogrammi (anche di mosse diverse): per passare da una mossa all'altra senza salti
  function mescola(a, b, t) {
    const q = {};
    for (const k in a.q) q[k] = nlerp(a.q[k], b.q[k], t);
    return {
      q,
      corpo: lerp(a.corpo, b.corpo, t),
      c: lerp(a.c, b.c, t),
      punta: vec.norm(lerp(a.punta, b.punta, t)),
      nera: vec.norm(lerp(a.nera, b.nera, t))
    };
  }
  // la racchetta nel mondo: base = dove stanno i piedi da fermo; yb = giro del corpo; spost = spostamento del corpo;
  // delta = giro del polso (gradi, + = faccia più aperta)
  function racchetta(fr, base, yb, spost = [0, 0, 0], delta = 0) {
    let p = vec.add(vec.add(base, inMondo(fr.c, yb)), spost);
    let u = inMondo(fr.punta, yb),
      n = inMondo(fr.nera, yb);
    if (delta) {
      const { de } = assi(yb);
      const polso = vec.sub(p, vec.mul(u, PRESA));
      u = vec.norm(ruota(u, de, delta * RAD));
      n = vec.norm(ruota(n, de, delta * RAD));
      p = vec.add(polso, vec.mul(u, PRESA));
    }
    return { p, u, n };
  }
  const velocita = (nome, f, base, yb, spost, delta, scala) => {
    const a = racchetta(quadro(nome, f - 0.5), base, yb, spost, delta).p,
      b = racchetta(quadro(nome, f + 0.5), base, yb, spost, delta).p;
    return vec.mul(vec.sub(b, a), FPS * scala);
  };
  // dove sta la paletta al contatto della mossa (corpo fermo, niente giri)
  const contattoDi = (nome, base, yb) => racchetta(quadro(nome, mossa(nome).contatto), base, yb).p;

  // il punto della strada della pallina più comodo per la mossa: il più vicino a dove la mossa porta la paletta, entro
  // quanto si può spostare il corpo
  function puntoColpo(tr, nome, base, yb, adesso) {
    if (!tr || !mossa(nome).contatto) return null;
    const cc = contattoDi(nome, base, yb);
    let meglio = null,
      d0 = Infinity;
    for (const q of tr.punti) {
      if (q.t < adesso + 0.02) continue;
      const d = vec.sub(q.p, cc);
      if (Math.hypot(d[0], d[2]) > C.SPOSTA || d[1] < -C.ABBASSA || d[1] > C.ALZA) continue;
      const l = vec.len(d);
      if (l < d0) {
        d0 = l;
        meglio = q;
      }
    }
    return meglio;
  }

  // quale mossa: battuta a pendolo; col polso chiuso (top) bloccata se il gesto è quasi fermo, schiacciata se la
  // pallina è alta (di dritto), sennò top; col polso aperto (taglio) difesa alta se si è lontani dal tavolo (di
  // dritto), sennò spinta
  function scegliMossa({ battuta, dritto, chiuso, forza = 0.5, alta = 0, lontano = 0 }) {
    if (battuta) return 'battuta a pendolo';
    const lato = dritto ? 'dritto' : 'rovescio';
    if (chiuso) {
      if (forza < 0.2) return 'bloccata di ' + lato;
      if (dritto && alta > 0.35) return 'schiacciata';
      return lato + ' top';
    }
    if (dritto && lontano > 0.5) return 'difesa alta';
    return 'spinta di ' + lato;
  }

  // l'aiuto del polso: prova l'urto (volo leggero) per i gradi del polso fra -15 e +15 e sceglie quello che fa cadere
  // la pallina più vicino alla meta sul tavolo dell'altro, sopra la rete col margine. verso: +1 per chi sta dalla parte
  // x > 0 (io), -1 per l'altro. metaX: distanza dalla rete dove mandarla. Restituisce { delta, buona, x }.
  // Cerca insieme il giro del corpo (da -35° a +35° rispetto a yb) e il polso; zT: dove deve cadere di lato.
  // Restituisce { delta, giro, buona, x, z }.
  function aiutoPolso({
    q,
    nome,
    base,
    yb,
    scala,
    verso,
    metaX,
    zT = 0,
    battuta,
    alta = 0,
    P,
    stimaEffetto = 1,
    polsoMax = C.POLSO,
    miraBattuta = false,
    kMin = 0
  }) {
    const fK = mossa(nome).contatto;
    const sopraRete = H + TAVOLO.RETE_H + (alta || (battuta ? 0.03 : C.SOPRA_RETE));
    const qq = stimaEffetto === 1 ? q : { ...q, w: vec.mul(q.w, stimaEffetto) };
    // il corpo si sposta perché al contatto la faccia tocchi la pallina
    const sposta = (y, d, sc) => spostamento(q, nome, base, y, d, sc);
    // sc: velocità della mossa (in battuta l'aiuto prova anche più piano o più forte)
    const vola = (delta, giro, sc = scala) => {
      const y = yb + giro * RAD;
      const spost = sposta(y, delta, sc);
      // se girando così la racchetta non arriva alla pallina, questo colpo non vale
      if (!spost.arriva) return { x: 9, z: 0, buona: false, cima: 0, primoX: 0 };
      const r = racchetta(quadro(nome, fK), base, y, spost, delta);
      const v = velocita(nome, fK, base, y, spost, delta, sc);
      // la faccia che colpisce: quella che va incontro alla pallina
      const fuori = vec.dot(r.n, vec.sub(qq.v, v)) < 0 ? r.n : vec.mul(r.n, -1);
      const b = { p: [...qq.p], v: [...qq.v], w: [...qq.w] };
      urto(b, fuori, v, P.gomme[fuori === r.n ? 'nera' : 'rossa']);
      let primo = null,
        cima = b.p[1];
      for (let t = 0; t < 1.8; t += 0.004) {
        const x0 = b.p[0];
        const ev = voloVeloce(b, 0.004, P);
        cima = Math.max(cima, b.p[1]);
        if (
          ev.some(e => e.tipo === 'rete') ||
          (Math.sign(x0) === verso && Math.sign(b.p[0]) !== verso && b.p[1] < sopraRete)
        )
          // (anche qui z: senza, il costo diventerebbe NaN e la ricerca resterebbe ferma sulla prima prova)
          // primoX (battuta): dove cade il primo rimbalzo nella propria metà; 0 = troppo corto (rete), 9 = troppo lungo
          return { x: 0.05, z: b.p[2], buona: false, cima, primoX: primo ? primo.x * verso : 0 };
        const tav = ev.find(e => e.tipo === 'tavolo');
        if (tav) {
          const xx = tav.x * verso,
            dentro = Math.abs(tav.z) < W2 - 0.03;
          if (!battuta) return { x: -xx, z: tav.z, buona: dentro && xx < -0.1 && xx > -L2 + 0.05, cima };
          if (!primo) {
            if (!(dentro && xx > 0.15 && xx < L2 - 0.05))
              return { x: -xx, z: tav.z, buona: false, cima, primoX: xx < 0 ? 9 : xx };
            primo = tav;
            // in battuta conta il primo rimbalzo, nella propria metà
          } else
            return {
              x: primo.x * verso,
              x2: -xx,
              z: tav.z,
              buona: dentro && xx < -0.1 && xx > -L2 + 0.05,
              cima,
              primoX: primo.x * verso
            };
        }
        if (b.p[1] < H - 0.05) {
          const xf = b.p[0] * verso;
          // caduta senza toccare il tavolo: dietro la propria linea di fondo è corta, oltre è lunga
          return { x: -xf, z: b.p[2], buona: false, cima, primoX: primo ? primo.x * verso : xf > L2 ? 0 : 9 };
        }
      }
      return { x: 9, z: 0, buona: false, cima, primoX: 9 };
    };
    if (miraBattuta) return cercaBattuta(vola, { scala, metaX, zT, polsoMax, kMin });
    let meglio = null;
    const prova = (d, g) => {
      if (Math.abs(d) > polsoMax + 1e-9 || Math.abs(g) > C.GIRO + 1e-9) return;
      const e = vola(d, g);
      // la battuta mirata: conta il secondo rimbalzo (nella metà dell'altro) sul punto mirato, e un poco il primo vicino
      // alla propria linea di fondo (così rimbalza alto e passa la rete)
      const lungo = miraBattuta
        ? Math.abs((e.x2 ?? 9) - metaX) + 0.3 * Math.abs(e.x - 1.05)
        : Math.abs(e.x - metaX);
      const costo =
        (e.buona ? 0 : 10) +
        lungo +
        0.5 * Math.abs(e.z - zT) +
        0.002 * (Math.abs(d) + Math.abs(g)) +
        // niente palloni fino al soffitto: oltre CIMA sopra il tavolo il tiro costa
        C.CIMA_PESO * Math.max(0, e.cima - (H + C.CIMA));
      if (!meglio || costo < meglio.costo)
        meglio = { delta: d, giro: g, costo, buona: e.buona, x: e.x, x2: e.x2, z: e.z };
    };
    for (let g = -C.GIRO; g <= C.GIRO; g += 7)
      for (let d = -polsoMax; d <= polsoMax + 1e-9; d += polsoMax / 3) prova(d, g);
    for (const [pd, pg] of [
      [2.5, 3.5],
      [1.2, 1.7],
      [0.6, 0.8]
    ]) {
      const { delta: d0, giro: g0 } = meglio;
      for (const [d, g] of [
        [d0 - pd, g0],
        [d0 + pd, g0],
        [d0, g0 - pg],
        [d0, g0 + pg]
      ])
        prova(d, g);
    }
    return meglio;
  }
  // la battuta mirata (scelta del proprietario: la pallina va dove si guarda). La battuta a pendolo ha un polso buono
  // stretto (3-4°: più chiuso va in rete, più aperto vola lungo) e la sua velocità decide quanto va lunga: si cercano
  // insieme il giro del corpo (dove va di lato), la forza della mossa k (da 0,75 a 1,5 volte, quanto va lunga) e, per
  // ognuno, il polso che fa cadere il primo rimbalzo a PRIMO dalla rete (dicotomia). Conta il secondo rimbalzo sul
  // punto mirato. Restituisce { delta, giro, k, costo, buona, x, x2, z }.
  function cercaBattuta(vola, { scala, metaX, zT, polsoMax, kMin }) {
    const PRIMO = 1.1;
    let meglio = null;
    const valuta = (g, k) => {
      if (Math.abs(g) > C.GIRO + 1e-9 || k < kMin || k > 1.5 + 1e-9) return;
      let lo = -polsoMax,
        hi = polsoMax * 0.4;
      for (let i = 0; i < 7; i++) {
        const d = (lo + hi) / 2;
        const e = vola(d, g, scala * k);
        const costo =
          (e.buona ? 0 : 10) +
          Math.abs((e.x2 ?? 9) - metaX) +
          0.5 * Math.abs(e.z - zT) +
          0.3 * Math.abs(e.primoX - PRIMO);
        if (!meglio || costo < meglio.costo)
          meglio = { delta: d, giro: g, k, costo, buona: e.buona, x: e.x, x2: e.x2, z: e.z };
        // più chiuso (d più basso) va più lungo
        if (e.primoX > PRIMO) lo = d;
        else hi = d;
      }
    };
    for (const k of [0.75, 0.9, 1.05, 1.2, 1.35, 1.5])
      for (let g = -C.GIRO; g <= C.GIRO; g += 7) valuta(g, k);
    for (const [pg, pk] of [
      [3.5, 0.07],
      [1.7, 0.035]
    ]) {
      const { giro: g0, k: k0 } = meglio;
      for (const [g, k] of [
        [g0 - pg, k0],
        [g0 + pg, k0],
        [g0, k0 - pk],
        [g0, k0 + pk]
      ])
        valuta(g, k);
    }
    return meglio;
  }
  // lo spostamento del corpo perché al contatto la faccia della paletta tocchi la pallina (il centro 2,7 cm indietro),
  // entro quanto si può spostare
  function spostamento(q, nome, base, yb, delta, scala) {
    const fK = mossa(nome).contatto;
    const r = racchetta(quadro(nome, fK), base, yb, [0, 0, 0], delta);
    const v = velocita(nome, fK, base, yb, [0, 0, 0], delta, scala);
    const fuori = vec.dot(r.n, vec.sub(q.v, v)) < 0 ? r.n : vec.mul(r.n, -1);
    const s = vec.sub(vec.sub(q.p, vec.mul(fuori, RACCHETTA.T + PALLINA.r)), r.p);
    // (girando il corpo la racchetta fa un arco: si arriva fino a SPOSTA_COLPO; oltre, la racchetta non ci arriva)
    const oriz = Math.hypot(s[0], s[2]),
      k = oriz > C.SPOSTA_COLPO ? C.SPOSTA_COLPO / oriz : 1;
    const out = [s[0] * k, clamp(s[1], -C.ABBASSA, C.ALZA), s[2] * k];
    out.arriva = k === 1 && s[1] >= -C.ABBASSA - 1e-9 && s[1] <= C.ALZA + 1e-9;
    return out;
  }

  // il clic: prepara il colpo con la mossa «nome». base, yb: dove sta il corpo e dove guarda; q: il punto della pallina
  // (o null); verso: +1 io, -1 l'altro; dh: dove deve andare la pallina (orizzontale; se manca, indietro lungo la sua
  // linea); mira: { x, z } punto del tavolo (vince su dh); alta: tiro alto di difesa; per il computer stimaEffetto ed
  // erroreFaccia (gradi).
  function piano({
    nome,
    base,
    yb,
    adesso,
    q,
    verso = 1,
    dh = null,
    mira = null,
    alta = 0,
    P,
    battuta = false,
    stimaEffetto = 1,
    erroreFaccia = 0,
    metaX = 1,
    polsoMax = C.POLSO
  }) {
    const m = mossa(nome);
    const fC = m.carica,
      fK = m.contatto;
    // la corsa in avanti dura 0,12 s (la battuta circa 0,11)
    const tAv = tAvanti(nome, battuta);
    const scala = (fK - fC) / FPS / tAv;
    let tc = adesso + tAv,
      sbaglio = 0,
      contatto = false;
    if (q) {
      const a = q.t - adesso - tAv;
      if (a > C.PRIMA) sbaglio = a - C.PRIMA;
      else if (a < -C.DOPO) sbaglio = a + C.DOPO;
      if (Math.abs(sbaglio) <= C.MARGINE && q.t - adesso >= 0.02) {
        contatto = true;
        tc = q.t;
      } else if (sbaglio > 0) tc = adesso + tAv + C.PRIMA;
    }
    // l'aiuto: giro del corpo e polso perché la pallina cada dove deve (la mira; sennò a metaX dalla rete, in mezzo); poi
    // lo sbaglio di tempo gira ancora il corpo (presto incrociato, tardi lungolinea) e il polso sbaglia di erroreFaccia
    const dritto = !nome.includes('rovescio');
    let giro = 0,
      delta = 0,
      aiutato = null;
    if (q && contatto) {
      // in battuta senza mira il primo rimbalzo vicino alla propria linea di fondo (così rimbalza alto e passa la rete);
      // con la mira il secondo rimbalzo sul punto mirato
      const meta = mira ? Math.abs(mira.x) : battuta ? 1.05 : metaX;
      const zT = mira ? mira.z : 0;
      const miraBattuta = battuta && !!mira;
      aiutato = aiutoPolso({
        q,
        nome,
        base,
        yb,
        scala,
        verso,
        metaX: meta,
        zT,
        battuta,
        alta,
        P,
        stimaEffetto,
        polsoMax,
        miraBattuta,
        // più piano di così la corsa partirebbe prima del clic
        kMin: tAv / Math.max(1e-3, tc - adesso)
      });
      // il tiro alto non riesce: un po' meno alto
      if (alta && !aiutato.buona)
        aiutato = aiutoPolso({
          q,
          nome,
          base,
          yb,
          scala,
          verso,
          metaX: meta,
          zT,
          battuta,
          alta: 0.12,
          P,
          stimaEffetto,
          polsoMax,
          miraBattuta
        });
      giro = aiutato.giro * RAD;
      delta = aiutato.delta + erroreFaccia;
    }
    void dh;
    // la battuta mirata sceglie anche la forza della mossa: la corsa è più veloce o più lenta, il contatto resta lì
    const k = aiutato?.k || 1;
    const scalaK = scala * k;
    giro += clamp((sbaglio / 0.03) * C.GRADI_PER_30MS, -35, 35) * RAD * (dritto ? 1 : -1) * verso;
    const ybG = yb + giro;
    const spost = q ? spostamento(q, nome, base, ybG, delta, scalaK) : [0, 0, 0];
    const tS = tc - tAv / k;
    return {
      nome,
      base: [...base],
      yb: ybG,
      giro,
      spost,
      delta,
      adesso,
      tc,
      tS,
      scala: scalaK,
      fC,
      fK,
      contatto,
      sbaglio,
      aiutato,
      dritto,
      battuta,
      fine: tS + (ultimo(nome) - fC) / (FPS * scalaK)
    };
  }

  // dove sta tutto all'istante t: il fotogramma della mossa (per il personaggio), la racchetta (p centro, n faccia nera,
  // u punta, v velocità), viva (può toccare la pallina: dalla partenza della corsa a poco dopo il contatto)
  function posa(pi, t) {
    const f = t < pi.tS ? pi.fC : Math.min(ultimo(pi.nome), pi.fC + (t - pi.tS) * FPS * pi.scala);
    const fr = quadro(pi.nome, f);
    const r = racchetta(fr, pi.base, pi.yb, pi.spost, pi.delta);
    const v = t < pi.tS ? [0, 0, 0] : velocita(pi.nome, f, pi.base, pi.yb, pi.spost, pi.delta, pi.scala);
    return { fr, ...r, v, f, viva: t >= pi.tS - 1e-6 && t <= pi.tc + 0.06, finito: t >= pi.fine };
  }
  // prima del clic: verso la carica della mossa (k da 0, pronto, a 1, carica) e verso la pallina q (se c'è)
  function preparazione(nome, base, yb, k, q = null) {
    const m = mossa(nome);
    const f = m.carica ? m.carica * liscia(k) : 0;
    let spost = [0, 0, 0];
    if (q && m.contatto) {
      const s = vec.sub(q.p, contattoDi(nome, base, yb));
      const oriz = Math.hypot(s[0], s[2]),
        kk = oriz > C.SPOSTA ? C.SPOSTA / oriz : 1;
      spost = vec.mul([s[0] * kk, clamp(s[1], -C.ABBASSA, C.ALZA), s[2] * kk], liscia(k));
    }
    const fr = quadro(nome, f);
    return { fr, ...racchetta(fr, base, yb, spost, 0), spost, yb, f };
  }

  return {
    C,
    FPS,
    PRESA,
    nomi: Object.keys(M.mosse),
    mossa,
    tAvanti,
    quadro,
    mescola,
    racchetta,
    velocita,
    contattoDi,
    puntoColpo,
    scegliMossa,
    aiutoPolso,
    piano,
    posa,
    preparazione,
    inMondo,
    assi
  };
}
