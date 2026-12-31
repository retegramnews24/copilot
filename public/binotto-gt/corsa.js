// Binotto GT, corsa in più giocatori dentro il gioco (docs/binotto-gt.md, «Tappa 2»). Riceve dall'app lo stato della
// stanza e le posizioni degli altri (binotto-gt-link.js), manda 10 volte al secondo la mia, tiene semaforo, posto in
// classifica coi nomi, tempo che manca, stanza d'attesa e classifica finale. Tutti hanno la stessa auto, scelta da chi
// crea la corsa; con la GT e le hypercar ognuno la sua livrea (livree.js). In gara le auto si toccano (contatti.js; richiesta del proprietario, 25 dicembre 2026): per questo
// quelle degli altri si mettono dove sono ADESSO, non dov'erano, e chi vede un urto lo racconta all'altro. Si
// attraversano ancora (un po' trasparenti) fuori gara, appena rimesse in pista e dopo l'arrivo. La guida è in gioco.js.
import * as THREE from 'three';
import { appoggio, localizza, postoGriglia } from './pista.js?v=1d5206eb67';
import { livreaBase, livreaDa, livreeDi, uguali } from './livree.js?v=1b998e9740';
import { vestiAuto } from './modelli.js?v=7e31d828a0';
import { VEICOLI, ELENCO_VEICOLI, nomeVeicolo } from './veicoli.js?v=834cec0f6e';
import { defDi, eNuova } from './fisiche.js?v=0877ee69c5';
import { urtaAuto, riceviUrto, GIRA_MAX } from './urti-pista.js?v=c0a643faf0';
import { prevedi, tocco, contatto, nelMondo, nellAuto, AVANTI } from './contatti.js?v=d198c13e41';
import { scriviTempo } from './giro.js?v=0722dc43dd';
import {
  NURBURGRING,
  PISTA_BASE,
  PISTE,
  calendario,
  giriDi,
  giriSu,
  nomePista
} from './circuiti.js?v=fd475cc59f';

const $ = id => document.getElementById(id);
const OGNI = 100; // ms tra due posizioni mandate
const LIBERA = 2500; // ms: chi è stato appena rimesso in pista non si tocca
const limita = (x, a, b) => Math.max(a, Math.min(b, x));
const tondo = (x, k = 100) => Math.round(x * k) / k;

function etichetta(nome, colore) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const g = c.getContext('2d');
  g.font = '700 30px system-ui, sans-serif';
  const w = Math.min(240, g.measureText(nome).width + 28);
  g.fillStyle = 'rgba(12,13,16,0.7)';
  g.beginPath();
  g.roundRect((256 - w) / 2, 10, w, 44, 14);
  g.fill();
  // le auto sono tutte uguali: il filo intorno al nome ha il colore del personaggio
  g.strokeStyle = colore || '#f2c230';
  g.lineWidth = 4;
  g.stroke();
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(nome, 128, 33, 224);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  // grandezza fissa sullo schermo (piccola, non cresce da vicino) e più in alto del tetto, così non copre la strada
  // davanti; da vicino sfuma e sparisce (aggiorna)
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: t, depthWrite: false, transparent: true, sizeAttenuation: false })
  );
  s.scale.set(0.24, 0.06, 1);
  s.layers.set(1);
  return s;
}

export function creaCorsa(opzioni) {
  // scena e pista cambiano a ogni gara del campionato (cambia, qui sotto)
  let { scena, pista, veicolo } = opzioni;
  const { invia, avvisa, suoni, renderer, luci } = opzioni; // luci() = 1 se è buio: le hanno accese tutti
  let luciSentite = -1; // semaforo: un bip a ogni luce che si accende e uno più alto al via
  let stato = null,
    io = null,
    viaAt = null, // luce verde, nell'orologio di questa pagina
    fineAt = null,
    seq = 0,
    ultimoInvio = 0,
    fuori = false,
    rimessa = false,
    corsaVista = null,
    seguito = null,
    collegato = false,
    miaLibera = 0, // fino a quando la mia auto non si tocca (rimessa in pista)
    orologio = null, // corsa di cui si è misurato l'orologio
    viaggio = Infinity, // andata e ritorno più corto di un messaggio «ora»
    chiestoAt = -1e9,
    ordineAt = 0,
    ordineScritto = '';
  // id → l'auto di un altro: { x, z, h, vx, vz, u, v, r, def } dov'è adesso, q l'ultimo pacchetto, scarto quanto la si
  // vedeva lontana da lì (sfuma), solida se si tocca, disegno, nome, giri, s, indice, angolo, st, fr
  const altri = new Map();

  function auto(id) {
    let a = altri.get(id);
    if (a) return a;
    const pil = stato?.piloti.find(p => p.id === id);
    a = {
      nome: etichetta(pil?.name || 'Pilota', pil?.colori?.scocca),
      colori: pil?.colori || {},
      livrea: pil?.livrea || livreaBase(veicolo),
      q: null,
      scarto: { x: 0, z: 0, h: 0 },
      visto: 0,
      libera: 0,
      toccato: -1e9,
      detto: -1e9,
      solida: false,
      giri: 0,
      indice: -1,
      angolo: 0,
      st: 0
    };
    mettiDisegno(a);
    altri.set(id, a);
    return a;
  }

  function mettiDisegno(a) {
    a.nome.removeFromParent();
    a.disegno?.togli();
    a.def = defDi(veicolo);
    a.disegno = vestiAuto(veicolo, renderer, a.colori, a.livrea, true);
    a.disegno.gruppo.add(a.nome);
    a.disegno.gruppo.visible = false;
    scena.add(a.disegno.gruppo);
  }

  // stato della stanza arrivato: torna cosa deve fare il gioco ({ griglia: posto, box: true } a una corsa nuova)
  function nuovoStato(s, player) {
    const prima = stato;
    stato = s;
    const ora = performance.now();
    // luce verde: provvisoria finché non risponde l'orologio del server (ora, qui sotto)
    if (orologio !== s.corsa) ((orologio = s.corsa), (viaggio = Infinity), (chiestoAt = -1e9));
    if (!Number.isFinite(s.viaTra)) viaAt = null;
    else if (viaggio === Infinity) viaAt = ora + s.viaTra;
    fineAt = Number.isFinite(s.fineTra) ? ora + s.fineTra : null;
    io = s.piloti.find(p => p.id === player) || null;
    // chi non c'è più sparisce
    for (const [id, a] of altri)
      if (id === player || !s.piloti.some(p => p.id === id)) {
        a.disegno.togli();
        a.nome.material.map.dispose();
        a.nome.material.dispose();
        altri.delete(id);
      }
    // chi ha cambiato livrea
    for (const p of s.piloti) {
      const a = altri.get(p.id),
        livrea = p.livrea || livreaBase(veicolo);
      if (a && a.livrea !== livrea) a.disegno.livrea((a.livrea = livrea));
    }
    const azioni = {};
    const inCorsa = s.fase === 'via' || s.fase === 'corsa';
    if (inCorsa && io?.inGara && corsaVista !== s.corsa) {
      corsaVista = s.corsa;
      azioni.nuova = true;
      if (io.griglia !== null) azioni.griglia = postoGriglia(pista, io.griglia);
      else azioni.box = true;
    }
    if (s.fase === 'fine' && prima?.fase !== 'fine' && prima) azioni.fine = true;
    disegnaStanza(player);
    return azioni;
  }

  // risposta del server: a metà del viaggio di andata e ritorno erano passati v millesimi dalla luce verde. Vale la
  // misura col viaggio più corto (come Sbinno Kart)
  function oraDalServer({ c, v }) {
    const adesso = performance.now(),
      quanto = adesso - c;
    if (!Number.isFinite(v) || !(quanto >= 0) || quanto > viaggio + 4) return;
    viaggio = quanto;
    viaAt = adesso - quanto / 2 - v;
  }

  const angolo = x => Math.atan2(Math.sin(x), Math.cos(x));
  // posizione arrivata: [x, z, h, u, sterzo, freno, giri, v, rotazione, millisecondi dalla luce verde, rimessa]
  function nuovaPosa(id, p) {
    if (!Array.isArray(p) || p.length < 7) return;
    const a = auto(id),
      ora = performance.now(),
      suo = viaAt === null || !Number.isFinite(p[9]) ? NaN : viaAt + p[9],
      t = (Math.abs(ora - suo) < 1500 ? suo : ora - 60) / 1000;
    if (a.q && t <= a.q.t && a.q.t - t < 1) return; // arrivata in ritardo
    const nuova = !a.q || ora / 1000 - a.q.t > 1.5;
    a.q = nelMondo({ t, x: p[0], z: p[1], h: p[2], u: p[3], v: p[7] || 0, r: p[8] || 0 });
    a.st = p[4];
    a.fr = p[5];
    a.giri = p[6];
    // si tiene lo scarto da dove la si vedeva, che poi sfuma: niente scatti
    const n = prevedi(a.q, ora / 1000);
    a.scarto = nuova ? { x: 0, z: 0, h: 0 } : { x: a.x - n.x, z: a.z - n.z, h: angolo(a.h - n.h) };
    const salto = Math.hypot(a.scarto.x, a.scarto.z) > 8;
    if (salto) a.scarto = { x: 0, z: 0, h: 0 };
    if (salto || p[10]) a.libera = ora + LIBERA;
    a.visto = ora / 1000;
    muovi(a, ora / 1000);
  }
  // l'auto di un altro dov'è all'istante t (secondi)
  function muovi(a, t) {
    const n = prevedi(a.q, t),
      via = Math.exp(-Math.max(0, t - a.visto) * 7),
      s = a.scarto;
    a.visto = Math.max(a.visto, t);
    s.x *= via;
    s.z *= via;
    s.h *= via;
    a.x = n.x + s.x;
    a.z = n.z + s.z;
    a.h = n.h + s.h;
    a.vx = n.vx;
    a.vz = n.vz;
    a.r = a.q.r;
    nellAuto(a);
  }

  // --- urti. A ogni passo della guida: la mia auto contro quelle che si toccano. Torna la botta più forte
  // { tipo, forza (m/s), striscia, avanti, lato } o null. Con la fisica nuova conta il punto toccato (urti-pista.js)
  const corre = p => !!p?.inGara && p.arrivo == null && !p.finito;
  function urti(mia, t) {
    const nuova = eNuova(veicolo);
    let forte = null;
    for (const [id, a] of altri) {
      if (!a.solida || (a.x - mia.x) ** 2 + (a.z - mia.z) ** 2 > 400) continue;
      muovi(a, t);
      const { x, z, vx, vz, r } = a;
      let b;
      if (nuova) {
        b = urtaAuto(mia, a);
        nelMondo(a);
      } else {
        nelMondo(mia);
        b = { tipo: 'auto', forza: contatto(mia, a), striscia: 0 };
        nellAuto(mia);
      }
      if (b && b.forza > (forte?.forza ?? 0)) forte = b;
      a.scarto.x += a.x - x;
      a.scarto.z += a.z - z;
      const dx = a.vx - vx,
        dz = a.vz - vz;
      if (Math.hypot(dx, dz) < 0.25) continue;
      // la spinta che ha preso l'altro si vede subito qui e gliela si racconta
      const ora = performance.now(),
        manca = limita(t - a.q.t, -0.1, AVANTI);
      a.toccato = ora;
      a.q.vx += dx;
      a.q.vz += dz;
      a.scarto.x -= dx * manca;
      a.scarto.z -= dz * manca;
      if (ora - a.detto < 120) continue;
      a.detto = ora;
      const gira = nuova ? GIRA_MAX : 3;
      invia({ type: 'urto', a: id, x: tondo(dx), z: tondo(dz), r: tondo(limita(a.r - r, -gira, gira)) });
    }
    return forte;
  }
  // l'altro telefono ha visto un urto con me: se l'ho già sentito qui non si conta due volte. Torna la botta o null
  function urtoDaFuori(mia, d) {
    const a = altri.get(d.da),
      ora = performance.now();
    if (!a || fase() !== 'corsa' || !corre(io) || ora < miaLibera || ora - a.toccato < 300) return null;
    if (![d.x, d.z, d.r].every(Number.isFinite)) return null;
    a.toccato = ora;
    if (eNuova(veicolo)) return riceviUrto(mia, d, a);
    nelMondo(mia);
    mia.vx += d.x;
    mia.vz += d.z;
    mia.r = limita(mia.r + d.r, -4, 4);
    nellAuto(mia);
    return { tipo: 'auto', forza: Math.hypot(d.x, d.z), striscia: 0 };
  }

  // ogni fotogramma: auto degli altri, invio della mia posizione, cruscotto della corsa
  function aggiorna(dt, mia, giro, inGioco) {
    const ora = performance.now();
    if (viaAt !== null && collegato && inGara() && ora - chiestoAt > (ora < viaAt ? 700 : 5000)) {
      chiestoAt = ora;
      invia({ type: 'ora', c: Math.round(ora) });
    }
    for (const [id, a] of altri) {
      if (!a.q) continue;
      muovi(a, ora / 1000);
      const eta = ora / 1000 - a.q.t;
      // si tocca chi è in gara come me e manda la posizione; mai da un momento all'altro mentre si è uno sull'altro
      const puo =
        inGioco &&
        fase() === 'corsa' &&
        corre(io) &&
        corre(stato.piloti.find(p => p.id === id)) &&
        eta < 1.5 &&
        ora > miaLibera &&
        ora > a.libera;
      a.solida = puo && (a.solida || !tocco(mia, a));
      a.angolo += (a.u / a.def.raggio) * dt;
      const T = appoggio(pista, a);
      a.y = T.y;
      a.gx = T.gx;
      a.gz = T.gz;
      a.disegno.aggiorna({
        x: a.x,
        y: a.y,
        z: a.z,
        gx: a.gx,
        gz: a.gz,
        corre: T.corre,
        piega: T.piega,
        h: a.h,
        sterzo: a.st * a.def.sterzoMax,
        angolo: a.angolo,
        frena: a.fr,
        luci: luci(),
        roll: limita((a.r * a.u) / 9.81, -1, 1) * a.def.molle.piega * (a.def.guida?.peso ?? 1)
      });
      a.disegno.gruppo.visible = eta < 5; // chi non manda più niente sparisce
      const vicino = Math.hypot(a.x - mia.x, a.z - mia.z);
      a.disegno.trasparenza(inGioco && !a.solida && !ferma() && vicino < 12 ? 0.45 : 1);
      // il nome sfuma tra 16 e 10 m e sotto i 10 m sparisce: da vicino l'auto si vede già
      const chiaro = Math.max(0, Math.min(1, (vicino - 10) / 6));
      a.nome.visible = chiaro > 0;
      a.nome.position.set(a.x, a.y + 1.6 + a.def.alto, a.z);
      a.nome.material.opacity = chiaro;
      const l = localizza(pista, a.x, a.z, a.indice);
      // se dopo un vuoto della rete è finita altrove si ricerca su tutta la pista, se no resterebbe alla quota di lì
      a.indice = Math.hypot(a.x - l.p.x, a.z - l.p.z) > 45 ? -1 : l.i;
      a.s = l.s;
    }
    if (inGioco && collegato && ora - ultimoInvio >= OGNI) {
      ultimoInvio = ora;
      invia({
        type: 'pose',
        seq: ++seq,
        x: tondo(mia.x),
        z: tondo(mia.z),
        h: tondo(angolo(mia.h), 1000),
        u: tondo(mia.u),
        v: tondo(mia.v),
        w: tondo(limita(mia.r, -9, 9)),
        st: tondo(limita(mia.sterzo / mia.def.sterzoMax, -1, 1)),
        fr: mia.frena ? 1 : 0,
        t: Math.round(tempoCorsa()),
        f: fuori ? 1 : 0,
        r: rimessa ? 1 : 0
      });
      fuori = rimessa = false;
    }
    cruscotto(mia, giro);
  }

  // millisecondi dalla luce verde (prima della corsa: negativi o tempo di prova)
  function tempoCorsa() {
    return viaAt === null ? performance.now() : performance.now() - viaAt;
  }

  // la luce verde la vede ognuno col suo orologio: il server non rimanda lo stato a quel momento
  const fase = () =>
    stato?.fase === 'via' && viaAt !== null && performance.now() >= viaAt
      ? 'corsa'
      : (stato?.fase ?? 'attesa');
  const inGara = () => !!io?.inGara && (fase() === 'via' || fase() === 'corsa');
  const spettatore = () => !io?.inGara && (fase() === 'via' || fase() === 'corsa');
  // ferma in griglia finché il semaforo non si spegne
  const ferma = () => inGara() && viaAt !== null && performance.now() < viaAt && io?.griglia !== null;

  function cruscotto(mia, giro) {
    const sem = $('semaforo');
    const ora = performance.now();
    const daVia = viaAt === null ? null : (viaAt - ora) / 1000;
    if (fase() === 'via' || (daVia !== null && daVia > -1.5 && fase() === 'corsa')) {
      sem.hidden = false;
      const accese = daVia > 5 ? 0 : daVia > 0 ? Math.min(5, Math.floor(6 - daVia)) : 0;
      sem.querySelectorAll('i').forEach((l, i) => l.classList.toggle('acceso', daVia > 0 && i < accese));
      sem.dataset.testo = daVia > 5 ? 'In griglia' : daVia > 0 ? '' : 'VIA!';
      const luci = daVia > 0 ? accese : 6;
      if (luci !== luciSentite) {
        if (luci > 0 && luci <= 5) suoni?.segnale('semaforo');
        else if (luci === 6 && luciSentite >= 1 && luciSentite <= 5) suoni?.segnale('via');
        luciSentite = luci;
      }
    } else sem.hidden = true;
    const info = $('posto');
    const gara = !!stato && (fase() === 'via' || fase() === 'corsa');
    if (!gara || ora - ordineAt > 200) scriviOrdine(gara ? ordine(mia, giro) : [], ora);
    if (!gara || !io?.inGara) {
      info.textContent = spettatore() ? 'Guardi la corsa · corri la prossima' : '';
      info.hidden = !info.textContent;
      return;
    }
    let testo;
    if (stato.modo === 'giri')
      testo =
        mioPosto + '° su ' + quanti + ' · giro ' + Math.min(stato.giri, giro.giri + 1) + ' di ' + stato.giri;
    else {
      const resta = fineAt === null ? 0 : Math.max(0, (fineAt - ora) / 1000);
      testo =
        resta > 0
          ? 'Mancano ' + Math.floor(resta / 60) + ':' + String(Math.floor(resta % 60)).padStart(2, '0')
          : 'Ultimo giro!';
    }
    info.textContent = testo;
    info.hidden = false;
  }

  // chi è davanti e chi dietro. Gara a giri: chi è arrivato, poi giri fatti e strada nel giro (i miei dal mio
  // cronometro, quelli degli altri dal server); prima del primo passaggio sul traguardo (in griglia, dietro la linea) la
  // strada conta in negativo. Miglior giro: dal tempo più basso, contato dal server
  let mioPosto = 1,
    quanti = 1;
  function ordine(mia, giro) {
    const L = pista.lunghezza,
      righe = [];
    for (const p of stato.piloti) {
      if (!p.inGara) continue;
      const a = altri.get(p.id);
      let strada = -L;
      if (p.id === io?.id) {
        const s = localizza(pista, mia.x, mia.z, mia.indice).s;
        strada = giro.iniziato ? giro.giri * L + s : s > L / 2 ? s - L : s;
      } else if (a?.s !== undefined) {
        if (a.corsa !== stato.corsa) ((a.corsa = stato.corsa), (a.partito = false));
        if (a.giri > 0 || (fase() === 'corsa' && a.s < 300)) a.partito = true;
        strada = a.partito ? (a.giri || 0) * L + a.s : a.s > L / 2 ? a.s - L : a.s;
      }
      righe.push({
        id: p.id,
        name: p.name,
        strada,
        arrivo: p.arrivo ?? Infinity,
        migliore: p.migliore ?? Infinity
      });
    }
    const meno = (a, b) => (a === b ? 0 : a - b);
    righe.sort((a, b) =>
      stato.modo === 'tempo' ? meno(a.migliore, b.migliore) : meno(a.arrivo, b.arrivo) || b.strada - a.strada
    );
    return righe;
  }
  function scriviOrdine(righe, ora) {
    ordineAt = ora;
    quanti = righe.length;
    mioPosto = righe.findIndex(r => r.id === io?.id) + 1 || 1;
    const tempo = r =>
        stato.modo === 'tempo' && r.migliore < Infinity ? scriviTempo(r.migliore / 1000) : '',
      scritto = righe.map(r => r.id + tempo(r)).join('|') + '|' + io?.id;
    if (scritto === ordineScritto) return;
    ordineScritto = scritto;
    const lista = $('ordine');
    lista.hidden = !righe.length;
    lista.replaceChildren(
      ...righe.map((r, i) => {
        const li = document.createElement('li');
        for (const [tipo, testo] of [
          ['span', i + 1 + '°'],
          ['b', r.name],
          ['small', tempo(r)]
        ])
          if (testo) li.append(Object.assign(document.createElement(tipo), { textContent: testo }));
        if (r.id === io?.id) li.className = 'io';
        return li;
      })
    );
  }

  // stanza d'attesa e classifica (stessa scheda). Chi crea sceglie: gara singola (pista; gara a giri o miglior giro)
  // o campionato (dalla pista scelta, 3, 5 o tutte le gare a giri, punti F1); gli altri vedono cosa ha scelto.
  for (const p of PISTE) $('stanza-pista').add(new Option(p.nome, p.id));
  for (const id of ELENCO_VEICOLI)
    $('stanza-auto').add(new Option(VEICOLI[id].nome + ' · ' + VEICOLI[id].detto, id));
  // le hypercar sono una per pilota: chi crea la corsa sa prima del via chi resta a guardare
  function notaAuto() {
    const auto = $('stanza-auto').value;
    if (!livreeDi(auto).length || uguali(auto) > 1) return '';
    const senza = (stato?.piloti || []).filter(p => p.livree?.[auto] === null).map(p => p.name);
    return (
      `${VEICOLI[auto].nome}: ${livreeDi(auto).length} auto, un pilota ciascuna.` +
      (senza.length ? ` ${senza.join(', ')} ${senza.length > 1 ? 'guardano' : 'guarda'}.` : '')
    );
  }
  function campionatoScelto() {
    return $('tipo-campionato').checked;
  }
  const configurazioni = () => NURBURGRING.filter(id => $('conf-' + id).checked);
  function mostraScelte() {
    if (stato?.fase === 'attesa' && !$('stanza-scelte').hidden) $('stanza-nota').textContent = notaAuto();
    const c = campionatoScelto();
    $('riga-gare').hidden = !c;
    $('riga-tempo').hidden = c;
    if (c) $('modo-giri').checked = true;
    $('riga-nurburgring').hidden = $('stanza-calendario').hidden = !c;
    // sulle piste lunghe (Nürburgring intero e Nordschleife) 1, 2 o 3 giri; nel campionato si sceglie per tutte le altre
    const pista = $('stanza-pista').value,
      giri = giriDi(c ? PISTA_BASE : pista),
      sceltaGiri = $('scelta-giri');
    if (String(giri) !== [...sceltaGiri.options].map(o => o.value).join()) {
      sceltaGiri.replaceChildren(...giri.map(g => new Option(g + (g === 1 ? ' giro' : ' giri'), g)));
      sceltaGiri.value = String(giri[0]);
    }
    $('etichetta-pista').textContent = c ? 'Dalla pista' : 'Pista';
    if (!c) return;
    // la pista da cui si parte c'è sempre; sotto, le gare che vengono fuori
    for (const id of NURBURGRING) {
      const q = $('conf-' + id);
      if (q.disabled && id !== pista) q.checked = q.dataset.mia === '1';
      else if (!q.disabled) q.dataset.mia = q.checked ? '1' : '';
      if ((q.disabled = id === pista)) q.checked = true;
    }
    const scelti = Number(sceltaGiri.value);
    $('stanza-calendario').textContent = calendario(pista, Number($('scelta-gare').value), configurazioni())
      .map(
        id =>
          nomePista(id) +
          (giriSu(id, scelti) === scelti
            ? ''
            : ' (' + giriSu(id, scelti) + (giriSu(id, scelti) === 1 ? ' giro)' : ' giri)'))
      )
      .join(' → ');
  }
  const scrittaGara = s =>
    (s.tipo === 'campionato' && s.campionato
      ? 'Campionato · gara ' + (s.campionato.gara + 1) + '/' + s.campionato.piste.length + ' · '
      : '') + nomePista(s.pista);
  let prossimaAt = null; // campionato: quando parte la gara dopo (nell'orologio di questa pagina)
  function disegnaStanza(player) {
    const s = stato;
    if (!s) return;
    const box = $('stanza');
    const capo = s.creatore === player || !s.piloti.some(p => p.id === s.creatore);
    const lista = $('stanza-piloti');
    const c = s.tipo === 'campionato' ? s.campionato : null;
    const pausa = !!(c && !c.finito && s.fase === 'fine');
    prossimaAt = pausa && Number.isFinite(c.prossimaTra) ? performance.now() + c.prossimaTra : null;
    lista.replaceChildren();
    if (s.fase === 'fine' && s.classifica) {
      $('stanza-titolo').textContent = 'Classifica · ' + scrittaGara(s);
      for (const r of s.classifica) {
        const li = document.createElement('li');
        const dato =
          s.modo === 'tempo'
            ? scriviTempo(r.migliore === null ? null : r.migliore / 1000)
            : r.arrivo !== null
              ? scriviTempo(r.arrivo / 1000)
              : r.giri + (r.giri === 1 ? ' giro' : ' giri');
        li.textContent = r.posto + '. ' + r.name + ' · ' + dato;
        if (r.id === player) li.className = 'io';
        lista.append(li);
      }
      $('stanza-nota').textContent = c
        ? c.finito
          ? s.vincitori.length
            ? '🏆 ' + s.vincitori.map(v => v.name).join(', ') + ' vince il campionato e 5 gettoni'
            : 'Campionato finito · per i 5 gettoni servono due piloti a punti e un primo solo'
          : 'Classifica del campionato:'
        : s.vincitori.length
          ? '🏆 ' + s.vincitori.map(v => v.name).join(', ') + ' vince 5 gettoni'
          : 'Per i 5 gettoni servono almeno due piloti con un giro fatto.';
    } else {
      $('stanza-titolo').textContent = 'Corsa n. ' + s.number + ' · in attesa';
      for (const p of s.piloti) {
        const li = document.createElement('li');
        li.textContent = p.name + (p.id === s.creatore ? ' (ha creato la corsa)' : '');
        if (livreeDi(veicolo).length) {
          const { nome, numero } = livreaDa(p.livrea, veicolo);
          const sua = p.livrea === null ? 'guarda, auto finite' : nome + ' ' + numero;
          li.append(Object.assign(document.createElement('small'), { textContent: ' · ' + sua }));
        }
        li.style.setProperty('--colore', p.colori?.scocca || '#c8102e');
        if (p.id === player) li.className = 'io';
        lista.append(li);
      }
      $('stanza-nota').textContent = capo
        ? notaAuto()
        : 'Aspetta il via di ' + (s.creatoreNome || 'chi ha creato la corsa') + '.';
    }
    // classifica del campionato (punti), durante e alla fine
    const camp = $('stanza-campionato');
    camp.hidden = !(c && s.fase === 'fine');
    camp.replaceChildren(
      ...(c?.classifica || []).map(r => {
        const li = document.createElement('li');
        li.textContent = r.name + ' · ' + r.punti + (r.punti === 1 ? ' punto' : ' punti');
        if (r.id === player) li.className = 'io';
        return li;
      })
    );
    $('stanza-prossima').hidden = !pausa;
    // in pausa tra due gare del campionato niente scelte: la gara dopo parte da sola
    $('stanza-scelte').hidden = !capo || pausa;
    $('stanza-via').hidden = !capo || pausa;
    $('stanza-via').textContent =
      s.fase === 'fine' ? (c?.finito ? 'Nuovo campionato o gara' : 'Nuova corsa') : 'Via!';
    if (s.fase === 'attesa' || s.fase === 'fine') {
      const modo = s.modo === 'tempo' ? 'tempo' : 'giri';
      if (!box.dataset.toccato) {
        $('modo-' + modo).checked = true;
        $('scelta-minuti').value = String(s.minuti);
        $('stanza-pista').value = s.pista || 'autodromo';
        $('stanza-auto').value = veicolo;
        $('tipo-' + (s.tipo === 'campionato' ? 'campionato' : 'singola')).checked = true;
        mostraScelte();
        if (giriDi($('stanza-pista').value).includes(s.giri)) $('scelta-giri').value = String(s.giri);
      }
    }
    if (!capo && (s.fase === 'attesa' || s.fase === 'fine') && !pausa)
      $('stanza-nota').textContent +=
        (s.tipo === 'campionato' ? ' Campionato' : ' Gara singola') +
        ' · ' +
        nomePista(s.pista) +
        ' · tutti con: ' +
        nomeVeicolo(s.auto) +
        '.';
  }
  // conto alla rovescia della gara dopo del campionato (a ogni fotogramma, dal ciclo del gioco)
  function contoStanza() {
    if (prossimaAt === null || !stato?.campionato) return;
    const c = stato.campionato;
    const resta = Math.max(0, Math.ceil((prossimaAt - performance.now()) / 1000));
    $('stanza-prossima').textContent =
      'Prossima gara: ' + nomePista(c.piste[c.gara + 1]) + ' · tra ' + resta + ' secondi';
  }

  function via() {
    const campionato = campionatoScelto();
    invia({
      type: 'via',
      tipo: campionato ? 'campionato' : 'singola',
      pista: $('stanza-pista').value,
      auto: $('stanza-auto').value,
      gare: Number($('scelta-gare').value),
      nurburgring: campionato ? configurazioni() : [],
      modo: !campionato && $('modo-tempo').checked ? 'tempo' : 'giri',
      giri: Number($('scelta-giri').value),
      minuti: Number($('scelta-minuti').value)
    });
  }
  $('stanza-via').addEventListener('click', via);
  for (const id of [
    'modo-giri',
    'modo-tempo',
    'scelta-giri',
    'scelta-minuti',
    'stanza-pista',
    'stanza-auto',
    'scelta-gare',
    'tipo-singola',
    'tipo-campionato',
    ...NURBURGRING.map(id => 'conf-' + id)
  ])
    $(id).addEventListener('change', () => {
      $('stanza').dataset.toccato = '1';
      mostraScelte();
    });
  // chi guarda segue un'auto: avanti e indietro tra quelle in gara
  function cambiaSeguito(passo = 1) {
    const ids = [...altri.keys()].filter(id => stato?.piloti.find(p => p.id === id)?.inGara);
    if (!ids.length) return (seguito = null);
    const i = ids.indexOf(seguito);
    seguito = ids[(i + passo + ids.length) % ids.length];
    const nome = stato.piloti.find(p => p.id === seguito)?.name || '';
    $('guardi-nome').textContent = nome;
    return seguito;
  }
  function autoSeguita() {
    if (!seguito || !altri.has(seguito)) cambiaSeguito(1);
    const a = altri.get(seguito);
    return a?.q ? a : null;
  }

  return {
    nuovoStato,
    nuovaPosa,
    ora: oraDalServer,
    urti,
    urtoDaFuori,
    // le auto che si toccano adesso (per la scia)
    solide: () => [...altri.values()].filter(a => a.solida && a.indice >= 0),
    // chi crea la corsa ha scelto un altro veicolo: cambiano le auto di tutti
    vesti(id) {
      veicolo = id;
      for (const a of altri.values()) mettiDisegno(a);
    },
    aggiorna,
    contoStanza,
    scrittaGara: () => (stato ? scrittaGara(stato) : ''),
    // pista nuova (gara singola su un'altra pista o gara dopo del campionato): le auto degli altri passano alla scena
    // nuova e si ricercano sulla pista
    cambia(s, p) {
      for (const a of altri.values()) {
        a.disegno.gruppo.removeFromParent();
        s.add(a.disegno.gruppo);
        a.indice = -1;
        a.q = null;
        a.s = undefined;
        a.disegno.gruppo.visible = false;
      }
      scena = s;
      pista = p;
    },
    // le auto degli altri come si vedono adesso (per lo schermo del cabinato di chi guarda, lobby3d/gt-cabinato.js)
    altreAuto: () => [...altri.values()].filter(a => a.disegno.gruppo.visible && Number.isFinite(a.x)),
    tempoCorsa,
    ferma,
    inGara,
    spettatore,
    fase,
    stato: () => stato,
    collegato: si => {
      if (si && !collegato) avvisa?.('Collegato alla corsa');
      collegato = si;
    },
    segnaFuori: () => (fuori = true),
    segnaRimessa: () => ((rimessa = true), (miaLibera = performance.now() + LIBERA)),
    cambiaSeguito,
    autoSeguita
  };
}
