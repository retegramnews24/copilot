// Luci per stanza della Lobby 3D (prima in lobby3d.js; docs/pulizia-codice.md, tappa 14.14).
import * as THREE from 'three';
import { inZone } from './corridor.js?v=d11fffe7f8';
import { inLuna } from './lunapark-door.js?v=cb774dc49b';
import { inSecurity } from './security-room.js?v=a498de6ad0';
import { creaControlloProgrammi } from './programmi-rotti.js?v=7921a505cf';
import { livelloGrafica } from './grafica.js?v=612bf61d9c';

// Un punto dentro ogni sala per il giro di prova sotto la schermata di caricamento (prepara, qui sotto). Zona e
// Lunapark no: si caricano quando si entra (scelta del proprietario). La sala poker è al centro della stanza segreta.
const GIRO = [
  ['Lobby', 0, 0],
  ['Sala biliardo', 10.5, 0],
  ['Sala giochi', -13, 0],
  ['Sala tavoli', 0, -10],
  ['Sala cinema', 0, 10],
  ['Sala poker', -14.7, 9.6]
];

export function createLights({
  scene,
  renderer,
  camera,
  isDestroyed,
  isShown = () => false,
  bersaglio = () => null,
  attendi = () => null // con la Alta: i pezzi del bagliore, prima di preparare (bagliore.js)
}) {
  let preparataSu; // l'immagine (o null: lo schermo) per cui è finita l'ultima preparazione; mai finita: undefined
  let onlyRoom = livelloGrafica() === 'bassa',
    voluto = onlyRoom; // cambio di grafica a tappe: le luci nuove si mettono quando i programmi sono pronti
  // Con la grafica Alta si disegna in un'immagine intermedia (bagliore.js) e i programmi grafici sono diversi da quelli
  // per lo schermo: si preparano per quella (12 dicembre 2026, il proprietario: «entrando in ogni stanza la prima volta
  // si blocca»; con Alta ogni sala li rifaceva al primo ingresso).
  function suBersaglio(fn) {
    const rt = bersaglio(),
      prima = renderer.getRenderTarget();
    if (rt) renderer.setRenderTarget(rt);
    try {
      return fn();
    } finally {
      if (rt) renderer.setRenderTarget(prima);
    }
  }
  // accende le luci di una sala come saranno col livello voluto (per preparare), non come sono adesso
  function accendiPer(room) {
    const adesso = onlyRoom;
    onlyRoom = voluto;
    litRoom = '';
    lightRoom(room);
    onlyRoom = adesso;
  }
  function rimetti(keep) {
    litRoom = '';
    lightRoom(keep);
  }
  // Niente controllo degli errori dei programmi grafici (docs/finiture-lobby.md, «Primo disegno»): al primo uso di
  // ogni programma three.js chiedeva il registro degli errori alla scheda video e la pagina restava ferma finché
  // quella non aveva finito di prepararlo (primo disegno della Lobby da 240 a 40 ms su un computer, di più sul
  // telefono). Per cercare un errore in un programma si apre la Lobby con «?shader» nell'indirizzo.
  renderer.debug.checkShaderErrors = /[?&]shader/.test(location.search);
  creaControlloProgrammi({ scene, renderer, isDestroyed }); // se un programma non si monta: materiale semplice
  // Luci per stanza: ogni luce in più pesa su ogni oggetto disegnato (sui telefoni si sente). Si accendono solo
  // quelle della stanza dove sei e dell'atrio; dall'atrio, che vede tutte le porte, la luce principale di ogni sala.
  // Le combinazioni si preparano subito dopo l'apertura, così cambiare stanza non dà scatti.
  // Con la grafica Bassa (onlyRoom, grafica.js) dall'atrio niente luci principali delle sale: solo quelle dell'atrio.
  const roomOf = (x, z) =>
    inZone(x, z)
      ? 'Zona operativa'
      : inLuna(x, z)
        ? 'Lunapark'
        : inSecurity(x, z)
          ? 'Sala poker'
          : z > 6.15
            ? 'Sala cinema'
            : z < -6.15
              ? 'Sala tavoli'
              : x > 7
                ? 'Sala biliardo'
                : x < -7
                  ? 'Sala giochi'
                  : 'Lobby';
  const roomLights = [];
  const mainLight = new Map();
  let litRoom = '',
    pari = false; // luci segnaposto in uso (qui sotto), deciso da lightRoom
  // Luci segnaposto (12 dicembre 2026 notte, misurato nell'anteprima con la Alta: 873 programmi grafici). three.js fa
  // un programma per ogni materiale e per ogni numero di luci accese: le sale ne hanno 6, 7, 8, 9, 12 o 13 e ogni
  // materiale aveva fino a 6 programmi (12 con quelli per l'immagine del bagliore), tutti da preparare sotto la
  // schermata di caricamento e di nuovo quando si accende il bagliore. Con Media e Alta ogni sala ha lo stesso numero
  // di luci: quelle che mancano sono luci spente (forza 0, lontane, nessun effetto) e i programmi si preparano una volta.
  // La sala poker no (6 luci, la sala più pesante: niente lavoro in più), e la Bassa no (sul telefono ogni luce pesa).
  const segnaposto = { p: [], s: [] };
  const tetto = { p: 0, s: 0 };
  // quante luci di ogni tipo si accendono in ogni sala (contate come se tutto fosse in vista: il massimo possibile)
  function calcolaTetto() {
    tetto.p = tetto.s = 0;
    for (const where of [...GIRO.map(g => g[0]), 'Zona operativa', 'Lunapark']) {
      if (where === 'Sala poker') continue;
      let p = 0,
        s = 0;
      for (const { light, room } of roomLights)
        if (accesaPer(light, room, where, false)) light.isSpotLight ? s++ : p++;
      tetto.p = Math.max(tetto.p, p);
      tetto.s = Math.max(tetto.s, s);
    }
    for (const [tipo, lista] of [
      ['p', segnaposto.p],
      ['s', segnaposto.s]
    ])
      while (lista.length < tetto[tipo]) {
        const l = tipo === 'p' ? new THREE.PointLight(0, 0, 0.01) : new THREE.SpotLight(0, 0, 0.01);
        l.position.set(0, -60, 0);
        l.visible = false;
        l.userData.segnaposto = true;
        lista.push(l);
        scene.add(l);
      }
  }
  // accesa davvero per three.js in questo disegno: lei, i suoi genitori in vista, e sul livello che la telecamera guarda
  function accesa(light, cam) {
    if (cam && !light.layers.test(cam.layers)) return false;
    for (let o = light; o; o = o.parent) if (!o.visible) return false;
    return true;
  }
  // prima di ogni disegno (scene.onBeforeRender) e di ogni preparazione: tante luci segnaposto quante ne mancano
  function pareggia(cam) {
    let p = 0,
      s = 0;
    if (pari) for (const { light } of roomLights) if (accesa(light, cam)) light.isSpotLight ? s++ : p++;
    segnaposto.p.forEach((l, i) => (l.visible = pari && i < tetto.p - p));
    segnaposto.s.forEach((l, i) => (l.visible = pari && i < tetto.s - s));
  }
  scene.onBeforeRender = (r, s, cam) => pareggia(cam);
  // l'elenco si rifà quando arrivano i modelli: le luci dei flipper nascono dopo e prima restavano accese ovunque
  function collectLights() {
    roomLights.length = 0;
    mainLight.clear();
    const at = new THREE.Vector3();
    scene.traverse(o => {
      if (o.isLight && !o.isHemisphereLight && !o.userData.segnaposto) {
        o.getWorldPosition(at);
        roomLights.push({ light: o, room: roomOf(at.x, at.z) });
      }
    });
    for (const r of roomLights)
      if (
        r.room !== 'Lobby' &&
        !r.light.isSpotLight &&
        r.light.intensity > 0 &&
        (!mainLight.has(r.room) || r.light.intensity > mainLight.get(r.room).intensity)
      )
        mainLight.set(r.room, r.light);
    calcolaTetto();
    const keep = litRoom;
    litRoom = '';
    if (keep) lightRoom(keep);
  }
  // nella sala poker anche le luci dell'atrio si spengono: passano attraverso i muri e lì il buio deve essere buio
  // (luci spente, camino spento e tende chiuse = tutto nero, scelta del proprietario)
  function accesaPer(light, room, where, soloSala) {
    return (
      room === where ||
      (room === 'Lobby' && where !== 'Sala poker') ||
      (where === 'Lobby' && !soloSala && mainLight.get(room) === light)
    );
  }
  collectLights();
  // per le prove delle luci (pannello-luci.js, solo l'amministratore su staging): tutte le luci accese sempre, così
  // passando da una sala all'altra non si accendono e spengono (13 dicembre 2026, il proprietario). La sala poker resta
  // chiusa: dentro solo le sue luci, e le sue non passano i muri verso le altre sale
  // chiuse: le sale con la porta chiusa (la sala poker sempre; la sala giochi quando il pannello chiude la sua porta):
  // da dentro solo le loro luci, da fuori le loro luci spente
  let sempre = false;
  const chiuse = new Set(['Sala poker']);
  function sempreAccese(v, altreChiuse = []) {
    sempre = !!v;
    chiuse.clear();
    for (const r of ['Sala poker', ...altreChiuse]) chiuse.add(r);
    const keep = litRoom;
    litRoom = '';
    lightRoom(keep || 'Lobby');
  }
  function lightRoom(where) {
    if (where === litRoom) return;
    litRoom = where;
    pari = !onlyRoom && where !== 'Sala poker';
    for (const { light, room } of roomLights)
      light.visible = sempre
        ? chiuse.has(where)
          ? room === where
          : !chiuse.has(room)
        : accesaPer(light, room, where, onlyRoom);
  }
  // La preparazione si rifà quando nella scena è arrivato qualcosa di nuovo (prima si faceva una volta sola: se a quel
  // punto un modello non era ancora arrivato, i suoi programmi e le sue immagini si preparavano entrando nella sala,
  // tutti insieme; analisi di Fable, 10 dicembre 2026). firma: quanti pezzi e immagini c'erano l'ultima volta.
  let preparata = '',
    inCorso = null,
    ancora = false;
  // a che punto è (per la schermata di caricamento): sale e immagini fatte su quante
  const avanzamento = { fatti: 0, totale: 0 };
  // la scena serve anche a scripts/sale-luci.mjs, che ne prende i pezzi per il calcolo delle luci in Blender
  if (location.pathname.includes('/_prova')) window.provaLuci = { avanzamento, giro: [], scene };
  function firma() {
    let pezzi = 0;
    const immagini = new Set();
    scene.traverse(o => {
      pezzi++;
      for (const m of [].concat(o.material || []))
        for (const v of Object.values(m)) if (v?.isTexture && !v.isVideoTexture) immagini.add(v);
    });
    return { chiave: pezzi + ':' + immagini.size + ':' + voluto + ':' + !!bersaglio(), immagini };
  }
  // cambio di grafica dalle Impostazioni (lo fa show() in lobby3d.js): le combinazioni si preparano in sottofondo con le
  // luci nuove e solo alla fine si accendono, così tornando nella Lobby non si ferma (prima si accendevano subito e il
  // primo disegno preparava tutto di colpo)
  function setOnlyRoom(on) {
    if (on === voluto) return;
    voluto = on;
    preparata = '';
    if (!renderer.compileAsync) {
      onlyRoom = on;
      rimetti(litRoom);
    }
  }
  // tutto da preparare di nuovo (il bagliore è appena pronto: bagliore.js)
  async function ripara() {
    preparata = '';
    // se una preparazione è già in corso si rifà subito dopo: si aspetta anche quella
    for (let k = 0; k < 3 && !isDestroyed(); k++) {
      await prepareLights();
      if (!inCorso && preparata === firma().chiave) break;
      await inCorso;
    }
  }
  async function prepareLights() {
    if (isDestroyed()) return;
    // Con la Alta si aspettano i pezzi del bagliore, così i programmi si fanno solo per la sua immagine intermedia e
    // non anche per lo schermo, che con la Alta non si usa (12 dicembre 2026 notte: erano il doppio)
    try {
      await attendi();
    } catch (e) {
      /* senza bagliore: per lo schermo */
    }
    if (isDestroyed()) return;
    collectLights();
    if (!renderer.compileAsync) return;
    // già in corso: si rifà subito dopo, se nel frattempo è arrivato altro
    if (inCorso) {
      ancora = true;
      return inCorso;
    }
    const { chiave, immagini } = firma();
    if (chiave === preparata) return;
    const su = bersaglio();
    inCorso = prepara(immagini);
    try {
      await inCorso;
      preparata = chiave;
      preparataSu = su;
    } finally {
      inCorso = null;
    }
    // programmi pronti: adesso le luci del livello nuovo
    if (onlyRoom !== voluto && !isDestroyed()) {
      onlyRoom = voluto;
      rimetti(litRoom);
    }
    if (ancora) {
      ancora = false;
      return prepareLights();
    }
  }
  // si lascia respirare la pagina (lo splash anima la barra, o la Lobby disegna) ogni 25 ms di lavoro
  let lena = 0;
  async function respira() {
    if (performance.now() - lena < 25) return;
    await new Promise(r => setTimeout(r, 0));
    lena = performance.now();
  }
  async function prepara(immagini) {
    lena = performance.now();
    const fotoDaPreparare = [];
    scene.traverse(o => {
      if (o.userData?.prepara) fotoDaPreparare.push(o.userData.prepara);
    });
    avanzamento.fatti = 0;
    avanzamento.totale = 8 + 2 * fotoDaPreparare.length + immagini.size + (isShown() ? 0 : GIRO.length);
    const mostraNascosti = () => {
      const lista = [];
      scene.traverse(o => {
        if (!o.visible && !o.isLight) lista.push(o);
      });
      for (const o of lista) o.visible = true;
      return lista;
    };
    // prima di tutto la foto dei riflessi della sala poker (sala-poker.js, userData.prepara): finché non c'è, i
    // materiali della sala si preparano senza riflessi e arrivata la foto andrebbero rifatti. Prima i programmi per
    // disegnare dentro la foto (senza fermare la pagina), poi la foto vera, con le luci della sala e tutto in vista.
    for (const p of fotoDaPreparare) {
      if (isDestroyed()) return;
      let keep = litRoom;
      accendiPer(p.room);
      let lista = mostraNascosti();
      let c = null;
      try {
        pareggia(camera); // compile non passa da scene.onBeforeRender: le luci segnaposto si mettono qui
        c = p.compila(renderer);
      } catch (e) {
        /* si prepara alla prima foto */
      }
      for (const o of lista) o.visible = false;
      rimetti(keep);
      try {
        await c;
      } catch (e) {
        /* idem */
      }
      avanzamento.fatti++;
      await respira();
      if (isDestroyed()) return;
      keep = litRoom;
      accendiPer(p.room);
      lista = mostraNascosti();
      try {
        p.foto(renderer);
      } catch (e) {
        /* si fa entrando */
      }
      for (const o of lista) o.visible = false;
      rimetti(keep);
      avanzamento.fatti++;
      await respira();
    }
    // anche i pezzi nascosti adesso (smoking, porta segreta aperta, stelline, oggetti che compaiono dopo): per un
    // attimo visibili, così il loro programma grafico è pronto prima di entrare nella sala (10 dicembre 2026, il
    // proprietario: «controlla che tutta la Lobby e la stanza segreta carichino all'avvio»)
    // (la lista si rifà a ogni sala, subito prima: tra una sala e l'altra qualcosa può comparire davvero)
    const nascosti = [];
    for (const room of [
      'Lobby',
      'Sala biliardo',
      'Sala giochi',
      'Sala tavoli',
      'Sala cinema',
      'Zona operativa',
      'Lunapark',
      'Sala poker'
    ]) {
      if (isDestroyed()) return;
      // (anche la sala dove sei: i suoi pezzi nascosti non sono ancora stati disegnati)
      // compileAsync legge le luci subito: si rimettono quelle giuste prima di aspettare, così non si vede niente
      // (quelle della sala dove sei adesso: dopo lo splash, tra una sala e l'altra, puoi aver cambiato sala)
      const keep = litRoom;
      accendiPer(room);
      nascosti.length = 0;
      scene.traverse(o => {
        if (!o.visible && !o.isLight) nascosti.push(o);
      });
      for (const o of nascosti) o.visible = true;
      pareggia(camera);
      const done = [suBersaglio(() => renderer.compileAsync(scene, camera))];
      // i disegni fuori dallo schermo della sala (la foto dei riflessi della sala poker: userData.prepara,
      // sala-poker.js) usano altri programmi: si preparano qui, con le stesse luci e gli stessi pezzi in vista
      for (const p of fotoDaPreparare)
        if (p.room === room)
          try {
            const c = p.compila(renderer);
            if (c) done.push(c);
          } catch (e) {
            /* si prepara alla prima foto */
          }
      for (const o of nascosti) o.visible = false;
      rimetti(keep);
      try {
        await Promise.all(done);
      } catch (e) {
        /* si compila al primo passaggio */
      }
      avanzamento.fatti++;
      await respira();
    }
    // le immagini salgono sulla scheda video solo al primo disegno: si mandano adesso, sotto lo splash, così entrando
    // per la prima volta in una sala la Lobby non si ferma; a gruppi (25 ms di lavoro e poi una pausa), non tutte in
    // un colpo (572 immagini = 1 s fermo su un computer). Quelle già mandate non costano niente.
    for (const tx of immagini) {
      if (isDestroyed()) return;
      try {
        renderer.initTexture(tx);
      } catch (e) {
        /* si carica al primo disegno */
      }
      avanzamento.fatti++;
      await respira();
    }
    // Giro di prova: un disegno vero sullo schermo da dentro ogni sala, in quattro direzioni, con le sue luci e i pezzi
    // nascosti in vista. Sul telefono la scheda video finisce di prepararsi solo al primo disegno vero (compilare i
    // programmi non basta): il proprietario, 10 dicembre 2026, «se la porta è chiusa e la devo aprire si blocca per un
    // po'; se la lascio aperta e rientro funziona», perché così la sala si disegnava già sotto la schermata di
    // caricamento. Solo finché la Lobby non si vede (sotto la schermata): dopo, si vedrebbe.
    if (!isShown() && !isDestroyed()) {
      const occhio = camera.clone();
      for (const [room, x, z] of GIRO) {
        const keep = litRoom;
        accendiPer(room);
        const lista = [];
        scene.traverse(o => {
          if (!o.visible && !o.isLight) lista.push(o);
        });
        for (const o of lista) o.visible = true;
        try {
          for (let k = 0; k < 4; k++) {
            const a = (k * Math.PI) / 2;
            occhio.position.set(x, 1.6, z);
            occhio.lookAt(x - Math.sin(a), 1.45, z - Math.cos(a));
            occhio.updateMatrixWorld();
            suBersaglio(() => renderer.render(scene, occhio));
          }
        } catch (e) {
          /* si disegna entrando */
        }
        for (const o of lista) o.visible = false;
        rimetti(keep);
        if (window.provaLuci) window.provaLuci.giro.push(room); // nelle pagine di prova: quali sale ha fatto
        avanzamento.fatti++;
        await respira();
        if (isDestroyed() || isShown()) break;
      }
    }
  }
  return {
    avanzamento,
    roomOf,
    collectLights,
    lightRoom,
    prepareLights,
    setOnlyRoom,
    sempreAccese,
    ripara,
    preparataPer: () => preparataSu,
    roomLights,
    get litRoom() {
      return litRoom;
    }
  };
}
