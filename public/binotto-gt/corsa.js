// Binotto GT, corsa in più giocatori dentro il gioco (docs/binotto-gt.md, «Tappa 2»). Riceve dall'app lo stato della
// stanza e le posizioni degli altri (binotto-gt-link.js), disegna le auto degli altri come fantasmi (si attraversano,
// un po' trasparenti da vicino, col nome sopra), manda 10 volte al secondo la mia posizione, tiene semaforo, posto in
// classifica, tempo che manca, stanza d'attesa e classifica finale. La guida resta in gioco.js.
import * as THREE from 'three';
import { localizza, postoGriglia } from './pista.js?v=8016fb0979';
import { creaAuto } from './auto3d.js?v=9a06b8ebda';
import { scriviTempo } from './giro.js?v=0722dc43dd';
import { PISTE, nomePista } from './circuiti.js?v=ba3c024494';

const $ = id => document.getElementById(id);
const RITARDO = 140; // ms: le auto degli altri si disegnano un attimo indietro, così il moto è morbido
const OGNI = 100; // ms tra due posizioni mandate

function etichetta(nome) {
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
  s.position.y = 2.6;
  return s;
}

export function creaCorsa(opzioni) {
  // scena e pista cambiano a ogni gara del campionato (cambia, qui sotto)
  let { scena, pista } = opzioni;
  const { invia, avvisa, suoni } = opzioni;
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
    collegato = false;
  const altri = new Map(); // id → { disegno, nome, campioni, giri, s, indice, angolo, x, z, h, st }

  function auto(id) {
    let a = altri.get(id);
    if (a) return a;
    const pil = stato?.piloti.find(p => p.id === id);
    const disegno = creaAuto(pil?.colori || {});
    const nome = etichetta(pil?.name || 'Pilota');
    disegno.gruppo.add(nome);
    disegno.gruppo.visible = false;
    scena.add(disegno.gruppo);
    a = { disegno, nome, campioni: [], giri: 0, indice: -1, angolo: 0 };
    altri.set(id, a);
    return a;
  }

  // stato della stanza arrivato: torna cosa deve fare il gioco ({ griglia: posto, box: true } a una corsa nuova)
  function nuovoStato(s, player) {
    const prima = stato;
    stato = s;
    const ora = performance.now();
    viaAt = Number.isFinite(s.viaTra) ? ora + s.viaTra : null;
    fineAt = Number.isFinite(s.fineTra) ? ora + s.fineTra : null;
    io = s.piloti.find(p => p.id === player) || null;
    // chi non c'è più sparisce
    for (const [id, a] of altri)
      if (id === player || !s.piloti.some(p => p.id === id)) {
        a.disegno.togli();
        altri.delete(id);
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

  function nuovaPosa(id, p) {
    if (!Array.isArray(p) || p.length < 7) return;
    const a = auto(id);
    a.campioni.push({ t: performance.now(), x: p[0], z: p[1], h: p[2], u: p[3], st: p[4], fr: p[5] });
    if (a.campioni.length > 12) a.campioni.shift();
    a.giri = p[6];
  }

  const angolo = (a, b, f) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * f;

  // ogni fotogramma: auto degli altri, invio della mia posizione, cruscotto della corsa
  function aggiorna(dt, mia, giro, inGioco) {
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
      a.h = angolo(pr.h, b.h, f);
      a.st = pr.st + (b.st - pr.st) * f;
      a.angolo += (b.u / 0.33) * dt;
      a.disegno.aggiorna({ x: a.x, z: a.z, h: a.h, sterzo: a.st * 0.3, angolo: a.angolo, frena: b.fr });
      a.disegno.gruppo.visible = ora - b.t < 5000; // chi non manda più niente sparisce
      const vicino = Math.hypot(a.x - mia.x, a.z - mia.z);
      a.disegno.trasparenza(inGioco && vicino < 12 ? 0.45 : 1);
      // il nome sfuma tra 16 e 10 m e sotto i 10 m sparisce: da vicino l'auto si vede già
      const chiaro = Math.max(0, Math.min(1, (vicino - 10) / 6));
      a.nome.visible = chiaro > 0;
      a.nome.material.opacity = chiaro;
      const l = localizza(pista, a.x, a.z, a.indice);
      a.indice = l.i;
      a.s = l.s;
    }
    if (inGioco && collegato && ora - ultimoInvio >= OGNI) {
      ultimoInvio = ora;
      invia({
        type: 'pose',
        seq: ++seq,
        x: mia.x,
        z: mia.z,
        h: mia.h,
        u: Math.hypot(mia.u, mia.v) * Math.sign(mia.u || 1),
        st: Math.max(-1, Math.min(1, mia.sterzo / 0.55)),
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
    if (!stato || fase() === 'attesa' || fase() === 'fine' || !io?.inGara) {
      info.textContent = spettatore() ? 'Guardi la corsa · corri la prossima' : '';
      info.hidden = !info.textContent;
      return;
    }
    // posto: giri fatti e strada nel giro, i miei dal mio cronometro e quelli degli altri dal server; prima del primo
    // passaggio sul traguardo (in griglia, dietro la linea) la strada conta in negativo
    const L = pista.lunghezza;
    const miaS = localizza(pista, mia.x, mia.z, mia.indice).s;
    const mie = giro.iniziato ? giro.giri * L + miaS : miaS > L / 2 ? miaS - L : miaS;
    let posto = 1,
      quanti = 1;
    for (const [id, a] of altri) {
      if (!stato.piloti.find(p => p.id === id)?.inGara) continue;
      quanti++;
      if (a.corsa !== stato.corsa) ((a.corsa = stato.corsa), (a.partito = false));
      if (fase() === 'corsa' && a.s < 300) a.partito = true;
      const sue = a.partito ? (a.giri || 0) * L + (a.s || 0) : (a.s || 0) > L / 2 ? a.s - L : a.s || 0;
      if (sue > mie) posto++;
    }
    let testo;
    if (stato.modo === 'giri')
      testo =
        'P' + posto + '/' + quanti + ' · Giro ' + Math.min(stato.giri, giro.giri + 1) + '/' + stato.giri;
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

  // stanza d'attesa e classifica (stessa scheda). Chi crea sceglie: gara singola (pista; gara a giri o miglior giro)
  // o campionato (dalla pista scelta, 3, 5 o tutte le gare a giri, punti F1); gli altri vedono cosa ha scelto.
  for (const p of PISTE) $('stanza-pista').add(new Option(p.nome, p.id));
  function campionatoScelto() {
    return $('tipo-campionato').checked;
  }
  function mostraScelte() {
    const c = campionatoScelto();
    $('riga-gare').hidden = !c;
    $('riga-tempo').hidden = c;
    if (c) $('modo-giri').checked = true;
    $('etichetta-pista').textContent = c ? 'Dalla pista' : 'Pista';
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
        li.style.setProperty('--colore', p.colori?.scocca || '#c8102e');
        if (p.id === player) li.className = 'io';
        lista.append(li);
      }
      $('stanza-nota').textContent = capo
        ? ''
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
    $('stanza-via').textContent = s.fase === 'fine' ? (c?.finito ? 'Nuovo campionato o gara' : 'Nuova corsa') : 'Via!';
    if (s.fase === 'attesa' || s.fase === 'fine') {
      const modo = s.modo === 'tempo' ? 'tempo' : 'giri';
      if (!box.dataset.toccato) {
        $('modo-' + modo).checked = true;
        $('scelta-giri').value = String(s.giri);
        $('scelta-minuti').value = String(s.minuti);
        $('stanza-pista').value = s.pista || 'autodromo';
        $('tipo-' + (s.tipo === 'campionato' ? 'campionato' : 'singola')).checked = true;
        mostraScelte();
      }
    }
    if (!capo && (s.fase === 'attesa' || s.fase === 'fine') && !pausa)
      $('stanza-nota').textContent +=
        (s.tipo === 'campionato' ? ' Campionato' : ' Gara singola') + ' · ' + nomePista(s.pista) + '.';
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
      gare: Number($('scelta-gare').value),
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
    'scelta-gare',
    'tipo-singola',
    'tipo-campionato'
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
    return a?.x === undefined ? null : a;
  }

  return {
    nuovoStato,
    nuovaPosa,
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
        a.campioni.length = 0;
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
    segnaRimessa: () => (rimessa = true),
    cambiaSeguito,
    autoSeguita
  };
}
