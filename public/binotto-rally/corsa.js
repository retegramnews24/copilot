// Binotto Rally online (docs/binotto-rally.md; scelte del proprietario, 17 dicembre 2026: tutti partono insieme e le
// auto si attraversano, anche il campionato, 5 gettoni a chi vince come Binotto GT). Riceve dall'app lo stato della
// stanza e le posizioni degli altri (binotto-gt-link.js col gioco «binotto-rally», server/games/binotto-rally-server.js),
// disegna le auto degli altri come fantasmi (un attimo indietro, trasparenti da vicino, col nome piccolo sopra che
// sparisce da vicino), manda 10 volte al secondo la mia posizione, tiene sala d'attesa, semaforo e classifica.
// La guida resta in gioco.js.
import * as THREE from 'three';
import { PROVE, datiProva, nomeProva } from './prove.js?v=d2f999ef4a';
import { creaAuto } from './auto3d.js?v=452bda3986';
import { tela } from './grafica.js?v=de5f3a054b';

const $ = id => document.getElementById(id);
const RITARDO = 140; // ms: le auto degli altri si disegnano un attimo indietro, così il moto è morbido
const OGNI = 100; // ms tra due posizioni mandate
const fmt = ms => {
  if (ms == null) return '–';
  const t = ms / 1000,
    m = Math.floor(t / 60),
    s = t - m * 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2);
};

// nome sopra l'auto: grandezza fissa sullo schermo, piccolo, come in Binotto GT
function etichetta(nome) {
  const t = tela(256, 64, (g, w, h) => {
    g.font = '800 30px system-ui, sans-serif';
    const lw = Math.min(240, g.measureText(nome).width + 28);
    g.fillStyle = 'rgba(16,17,20,0.8)';
    g.beginPath();
    g.roundRect((w - lw) / 2, 8, lw, h - 16, 14);
    g.fill();
    g.fillStyle = '#e8c35a';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(nome, w / 2, h / 2 + 1, 224);
  });
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: t,
      depthWrite: false,
      transparent: true,
      fog: false,
      sizeAttenuation: false
    })
  );
  s.scale.set(0.24, 0.06, 1);
  s.position.y = 2.6;
  s.renderOrder = 3;
  return s;
}

// opzioni: scena, effetti, invia(packet), avvisa(testo), suoni, esci(), apriProva(id), partenza(posto, stanza)
export function creaCorsa(o) {
  let stato = null,
    io = null,
    corsaVista = null,
    viaAt = null, // luce verde, nell'orologio di questa pagina
    fineAt = null,
    ultimoInvio = 0,
    rimessa = false,
    luciSentite = -1,
    collegato = false;
  const altri = new Map(); // id → { disegno, nome, campioni, tracce, x, z, h }

  function auto(id) {
    let a = altri.get(id);
    if (a) return a;
    const pil = stato?.piloti.find(p => p.id === id);
    const c = pil?.colori || {};
    const n = 2 + altri.size;
    const disegno = creaAuto({
      livrea: {
        scocca: c.scocca || '#2f6fb5',
        striscia: c.striscia || '#e8c35a',
        tetto: c.scocca || '#2f6fb5'
      },
      numero: n,
      fantasma: true
    });
    const nome = etichetta(pil?.name || 'Pilota');
    disegno.gruppo.add(nome);
    disegno.gruppo.visible = false;
    o.scena.add(disegno.gruppo);
    a = { disegno, nome, campioni: [], tracce: o.effetti.tracce() };
    altri.set(id, a);
    return a;
  }
  function togliTutti() {
    for (const a of altri.values()) a.disegno.togli();
    altri.clear();
  }

  // ---- sala d'attesa
  const piena = () => !!stato && (stato.fase === 'attesa' || stato.fase === 'fine');
  const creo = () => stato && (stato.creatore === io?.id || !stato.piloti.some(p => p.id === stato.creatore));
  $('stanza-prova').replaceChildren(
    ...PROVE.map(p => {
      const op = document.createElement('option');
      op.value = p.id;
      op.textContent = p.nome;
      return op;
    })
  );
  const scegli = () => {
    const camp = $('stanza-campionato').checked;
    $('stanza-riga-prove').hidden = !camp;
    $('stanza-etichetta').textContent = camp ? 'Dalla prova' : 'Prova';
  };
  for (const id of ['stanza-singola', 'stanza-campionato']) $(id).addEventListener('change', scegli);
  $('stanza-via').onclick = () => {
    if (!creo()) return;
    o.invia({
      type: 'via',
      tipo: $('stanza-campionato').checked ? 'campionato' : 'singola',
      prova: $('stanza-prova').value,
      prove: Number($('stanza-prove').value)
    });
  };
  $('stanza-esci').onclick = () => o.esci();
  $('t-stanza').hidden = false;
  $('t-stanza').onclick = () => ($('stanza').hidden = false);

  function disegnaStanza() {
    if (!stato) return;
    const c = stato.campionato;
    const proveCamp = c?.prove?.length;
    $('stanza-marchio').textContent =
      'BINOTTO RALLY · CORSA ' +
      stato.number +
      (stato.tipo === 'campionato' && proveCamp ? ' · CAMPIONATO ' + ((c.n ?? 0) + 1) + '/' + proveCamp : '');
    const f = stato.fase;
    $('stanza-titolo').textContent =
      f === 'attesa'
        ? "Sala d'attesa"
        : f === 'fine'
          ? c?.finito
            ? 'Campionato finito'
            : 'Arrivo · ' + nomeProva(stato.prova)
          : 'In corsa · ' + nomeProva(stato.prova);
    $('stanza-piloti').replaceChildren(
      ...stato.piloti.map(p => {
        const li = document.createElement('li');
        li.textContent =
          p.name +
          (p.id === stato.creatore ? ' · ha creato la corsa' : '') +
          (f === 'via' || f === 'corsa'
            ? p.inGara
              ? p.arrivo != null
                ? ' · arrivato ' + fmt(p.arrivo)
                : ''
              : ' · guarda'
            : '');
        return li;
      })
    );
    const scelte = piena() && creo();
    $('stanza-scelte').hidden = !scelte;
    $('stanza-via').hidden = !scelte;
    $('stanza-via').textContent = f === 'fine' ? 'Nuova corsa' : 'Via!';
    // classifica: della prova e (nel campionato) del campionato
    const cl = $('stanza-classifica');
    const righe = [];
    if (stato.classifica?.length)
      for (const r of stato.classifica)
        righe.push(
          r.posto +
            '. ' +
            r.name +
            ' · ' +
            (r.tempo != null ? fmt(r.tempo) + (r.penalita ? ' (+' + r.penalita + ' s)' : '') : 'non arrivato')
        );
    if (c?.classifica?.length) {
      righe.push('Campionato:');
      for (const r of c.classifica)
        righe.push(r.posto + '. ' + r.name + ' · ' + fmt(r.totale) + ' (' + r.prove + ' prove)');
    }
    cl.hidden = !righe.length;
    cl.replaceChildren(
      ...righe.map(t => {
        const li = document.createElement('li');
        li.textContent = t;
        if (t === 'Campionato:') li.style.cssText = 'list-style:none;color:#e8c35a;margin-top:6px';
        return li;
      })
    );
    const vince = stato.vincitori?.length
      ? 'Vince ' + stato.piloti.find(p => p.id === stato.vincitori[0])?.name + ' · 5 gettoni. '
      : '';
    $('stanza-nota').textContent = !collegato
      ? 'Collegamento…'
      : f === 'attesa'
        ? scelte
          ? 'Scegli la prova o il campionato e premi «Via!»: si parte tutti insieme.'
          : 'Aspetta che ' + (stato.creatoreNome || 'chi ha creato la corsa') + ' prema «Via!».'
        : f === 'fine'
          ? vince +
            (c && !c.finito && c.prossimaTra > 0
              ? 'Prossima prova tra ' + Math.ceil(c.prossimaTra / 1000) + ' s.'
              : '')
          : io?.inGara
            ? 'Si corre: tutti insieme, le auto si attraversano.'
            : 'Corsa in corso: guardi e corri la prossima.';
  }

  return {
    // stato della stanza: torna { nuova: { prova, posto } } a una partenza in cui corro
    nuovoStato(s, player, conn) {
      const prima = stato;
      stato = s;
      collegato = conn !== false;
      io = s.piloti.find(p => p.id === player) || null;
      const ora = performance.now();
      viaAt = Number.isFinite(s.viaTra) ? ora + s.viaTra : null;
      fineAt = Number.isFinite(s.fineTra) ? ora + s.fineTra : null;
      for (const [id, a] of altri)
        if (id === player || !s.piloti.some(p => p.id === id)) {
          a.disegno.togli();
          altri.delete(id);
        }
      const azioni = {};
      const inCorsa = s.fase === 'via' || s.fase === 'corsa';
      if (inCorsa && corsaVista !== s.corsa) {
        corsaVista = s.corsa;
        togliTutti();
        luciSentite = -1;
        if (io?.inGara) {
          const inGara = s.piloti.filter(p => p.inGara);
          azioni.nuova = {
            prova: s.prova,
            posto: Math.max(
              0,
              inGara.findIndex(p => p.id === player)
            )
          };
          $('stanza').hidden = true;
        }
      }
      if (s.fase === 'fine' && prima?.fase !== 'fine') {
        azioni.fine = true;
        $('stanza').hidden = false;
      }
      if (piena() && !prima) $('stanza').hidden = false;
      disegnaStanza();
      return azioni;
    },
    connessione(si) {
      collegato = si;
      disegnaStanza();
    },
    nuovaPosa(id, p) {
      if (!Array.isArray(p) || p.length < 6 || id === io?.id) return;
      const a = auto(id);
      a.campioni.push({ t: performance.now(), x: p[0], z: p[1], h: p[2], u: p[3], st: p[4], fr: p[5] });
      if (a.campioni.length > 12) a.campioni.shift();
    },
    rimessa: () => (rimessa = true),
    // millisecondi dalla luce verde (per il tempo e per il server), null prima
    dalVia: () => (viaAt == null ? null : performance.now() - viaAt),
    semaforo() {
      const el = $('semaforo');
      if (viaAt == null || !stato || stato.fase === 'fine') return void (el.hidden = true);
      const manca = viaAt - performance.now();
      if (manca > 5000 || manca < -1200) return void (el.hidden = true);
      el.hidden = false;
      const luci = manca > 0 ? Math.min(5, 5 - Math.floor(manca / 1000)) : 5;
      el.classList.toggle('verde', manca <= 0);
      el.querySelectorAll('i').forEach((l, i) => l.classList.toggle('on', i < luci));
      if (luci !== luciSentite) {
        luciSentite = luci;
        o.suoni.segnale(manca <= 0 ? 'via' : 'semaforo');
      }
      if (manca <= 0 && luciSentite !== 6) luciSentite = 6;
    },
    pronti: () => viaAt != null && performance.now() >= viaAt,
    fase: () => stato?.fase,
    inGara: () => !!io?.inGara,
    finiscePrima: () => (fineAt == null ? null : Math.max(0, fineAt - performance.now())),
    // ogni fotogramma: auto degli altri e invio della mia posizione
    aggiorna(dt, mia, inGioco) {
      const ora = performance.now(),
        quando = ora - RITARDO;
      for (const a of altri.values()) {
        const c = a.campioni;
        if (!c.length) continue;
        let k = c.length - 1;
        while (k > 0 && c[k - 1].t > quando) k--;
        const b = c[k],
          pr = c[k - 1] || b;
        const f = b.t > pr.t ? Math.max(0, Math.min(1.5, (quando - pr.t) / (b.t - pr.t))) : 1;
        a.x = pr.x + (b.x - pr.x) * f;
        a.z = pr.z + (b.z - pr.z) * f;
        a.h = pr.h + Math.atan2(Math.sin(b.h - pr.h), Math.cos(b.h - pr.h)) * f;
        a.angolo = (a.angolo || 0) + (b.u / 0.3) * dt;
        a.disegno.aggiorna({
          x: a.x,
          z: a.z,
          h: a.h,
          sterzo: (pr.st + (b.st - pr.st) * f) * 0.4,
          angolo: a.angolo
        });
        a.disegno.gruppo.visible = ora - b.t < 5000; // chi non manda più niente sparisce
        // da vicino trasparente (si attraversa) e sotto i 3 m sparisce; il nome sfuma tra 16 e 10 m
        const vicino = mia ? Math.hypot(a.x - mia.x, a.z - mia.z) : 99;
        a.disegno.trasparenza(vicino < 12 ? 0.25 + 0.3 * Math.max(0, (vicino - 3) / 9) : 1);
        if (vicino < 3) a.disegno.gruppo.visible = false;
        const chiaro = Math.max(0, Math.min(1, (vicino - 10) / 6));
        a.nome.visible = chiaro > 0;
        a.nome.material.opacity = chiaro;
        // polvere anche dalle loro ruote (finte: senza fisica, dalla velocità)
        o.effetti.polvereFinta?.(a, b.u, dt);
      }
      if (
        inGioco &&
        mia &&
        ora - ultimoInvio >= OGNI &&
        stato &&
        (stato.fase === 'corsa' || stato.fase === 'via')
      ) {
        ultimoInvio = ora;
        o.invia({
          type: 'pose',
          x: mia.x,
          z: mia.z,
          h: mia.h,
          u: Math.hypot(mia.u, mia.v) * Math.sign(mia.u || 1),
          st: Math.max(-1, Math.min(1, mia.sterzo / 0.6)),
          fr: mia.frena ? 1 : 0,
          t: Math.max(0, Math.round(performance.now() - (viaAt ?? performance.now()))),
          r: rimessa ? 1 : 0
        });
        rimessa = false;
      }
      if (stato?.fase === 'fine' && stato.campionato && !stato.campionato.finito && !$('stanza').hidden)
        disegnaStanza(); // il conto della prossima prova
    },
    // per chi guarda: le auto degli altri
    altreAuto: () => [...altri.values()].filter(a => a.disegno.gruppo.visible || a.campioni.length),
    datiProva
  };
}
