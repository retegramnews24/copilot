// Binotto GT dentro la Lobby (docs/binotto-gt.md, «Il gioco dentro la Lobby»; richiesta del proprietario,
// 10 dicembre 2026: «il gioco deve girare nei cabinet in lobby in live visibile a tutti allo stesso modo… uno che passa
// da fuori vede qualcuno che sta giocando come nella realtà»).
// - Ci si siede al cabinato come su una sedia, con la vista libera (sedute di lobby3d.js, posa del cabinato in
//   posa.js). Da seduti «Singolo · 1 gettone» (E) o «Corsa · gratis» (R): il gioco si apre dietro la Lobby
//   (binotto-gt-link.js) e la sua corsa va sullo schermo di questo cabinato; la tastiera passa al gioco, sul telefono
//   ci sono i tasti per guidare. C porta il gioco a tutto schermo (col visore 3D: vr nella posa) e di nuovo qui.
// - Entro 5 m tutti gli schermi dove gioca qualcuno sono accesi dal vivo, sempre, anche mentre giochi tu (scelta del
//   proprietario): il telefono riceve la fotografia di ogni corsa 15 volte al secondo (server/club/club-gt-live.js)
//   e ridisegna la pista con le auto sullo schermo di ogni cabinato, a turno; le braccia di chi gioca girano il
//   volante con lo sterzo.
// - Il visore 3D sugli occhi di chi gioca a tutto schermo lo vedono tutti.
import * as THREE from 'three';
import { roundBoxGeometry } from './shapes.js?v=acaec08552';
import { vedi } from './vedi.js?v=f5aa2c7c7c';
import { ARM_LEN } from '../personaggio/personaggio.js?v=000cb33fa4';

const VICINO = 5; // metri: entro qui tutti gli schermi dove gioca qualcuno sono accesi dal vivo
const RITARDO = 140; // ms: chi guarda disegna un attimo indietro, tra due fotografie

// pezzi del visore, in metri, attaccati alla testa del personaggio (perno a 1,32 m; occhi 24 cm sopra; testa larga
// 45 cm che guarda verso -z): [forma, materiale, x, y, z]
let pezzi = null;
function forme() {
  if (pezzi) return pezzi;
  const nero = new THREE.MeshStandardMaterial({ color: '#16161b', roughness: 0.32, metalness: 0.25 });
  const vetro = new THREE.MeshStandardMaterial({ color: '#07080c', roughness: 0.06, metalness: 0.7 });
  const oro = new THREE.MeshStandardMaterial({ color: '#c9a03a', roughness: 0.35, metalness: 0.8 });
  const luce = new THREE.MeshBasicMaterial({ color: '#f2c230', toneMapped: false });
  const fascia = new THREE.MeshStandardMaterial({ color: '#26262c', roughness: 0.85 });
  pezzi = [
    [roundBoxGeometry(0.42, 0.17, 0.13, 0.04), nero, 0, 0.24, -0.29], // corpo davanti agli occhi
    [roundBoxGeometry(0.37, 0.12, 0.02, 0.012), vetro, 0, 0.245, -0.36], // frontale lucido
    [new THREE.BoxGeometry(0.3, 0.012, 0.006), luce, 0, 0.19, -0.372], // riga di luce
    [new THREE.BoxGeometry(0.43, 0.012, 0.14), oro, 0, 0.33, -0.29], // filo d'oro sopra
    [new THREE.BoxGeometry(0.022, 0.05, 0.47), fascia, -0.238, 0.27, 0.005], // fascia a sinistra
    [new THREE.BoxGeometry(0.022, 0.05, 0.47), fascia, 0.238, 0.27, 0.005], // fascia a destra
    [new THREE.BoxGeometry(0.498, 0.05, 0.022), fascia, 0, 0.27, 0.238], // fascia dietro
    [new THREE.BoxGeometry(0.06, 0.022, 0.48), fascia, 0, 0.432, 0] // fascia sopra la testa
  ];
  return pezzi;
}

export function visore(c, su) {
  if (!c?.head || (!su && !c.visore)) return;
  if (su && !c.visore) {
    const g = new THREE.Group();
    for (const [forma, mat, x, y, z] of forme()) {
      const m = new THREE.Mesh(forma, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      g.add(m);
    }
    c.head.add(g);
    c.visore = g;
  }
  c.visore.visible = su;
}

const GIU = new THREE.Vector3(0, -1, 0);
const avanti = new THREE.Vector3(),
  verso = new THREE.Vector3();
const centro = new THREE.Vector3(),
  asse = new THREE.Vector3(),
  mano = new THREE.Vector3(),
  punta = new THREE.Vector3();
// braccia sul volante girato: le mani (dove le mette persone.js) ruotano attorno al centro del volante, fino a 100°
function sterza(c, q, sterzo) {
  if (!c?.arms?.length || !q) return;
  const sn = Math.sin(q.yaw),
    cs = Math.cos(q.yaw);
  centro.copy(q.mani[0]).add(q.mani[1]).multiplyScalar(0.5);
  asse.set(-sn, -0.35, -cs).normalize(); // il volante guarda il pilota, un po' inclinato
  c.root.updateMatrixWorld(true);
  c.arms.forEach((arm, i) => {
    mano
      .copy(q.mani[i])
      .sub(centro)
      .applyAxisAngle(asse, -sterzo * 1.75)
      .add(centro);
    punta.copy(c.root.worldToLocal(mano)).sub(arm.position);
    arm.quaternion.setFromUnitVectors(GIU, punta.clone().normalize());
    arm.scale.y = punta.length() / ARM_LEN;
  });
}

function tasto(testo, titolo) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = testo;
  if (titolo) b.setAttribute('aria-label', titolo);
  return b;
}

// kit: { app, el, me, peers, pos, renderer, sedute, spots, touch, payGame, notice }
// cabinati da guida 3 e 4 (numeri 2 e 3): Binotto Rally (docs/binotto-rally.md, scelta del proprietario: due cabinati
// per gioco, col Link tra i due e le stesse viste di GT); 1 e 2 Binotto GT
export const RALLY_CAB = [2, 3];
const coppia = posto => (RALLY_CAB.includes(posto | 0) ? RALLY_CAB : [0, 1]);

export function creaGtCabinato(kit) {
  // il gioco del cabinato dove si è seduti (GT o Rally; da in piedi GT, per chi guarda da vicino)
  const gt = () => {
    const s = kit.sedute.seating;
    return s?.station === 'binotto-gt' && RALLY_CAB.includes(s.posto) ? kit.app.rally?.() : kit.app.gt?.();
  };
  const seduto = () => {
    const s = kit.sedute.seating;
    return s?.station === 'binotto-gt' && s.posti ? s : null;
  };
  const alRally = () => RALLY_CAB.includes(seduto()?.posto);
  const cabinati = () => kit.spots.filter(s => s.station === 'binotto-gt' && s.posti);

  // ---- da seduti (accanto ad «Alzati» nella Plancia; scelte del proprietario, 10 dicembre 2026): «Singolo · gratis»
  // e, quando a un altro cabinato è seduto qualcuno, «🔗 Link». Chi preme Link è pronto (link: 1 nella posa, posa.js);
  // quando sono pronti almeno in due, chi è al cabinato col numero più basso crea la corsa e gli altri ci entrano: per
  // tutti si apre la sala d'attesa (gara singola o campionato). Se ai cabinati c'è già una corsa aperta, Link entra lì.
  const singolo = tasto('Singolo · gratis' + (kit.touch ? '' : ' (E)')),
    link = tasto('🔗 Link' + (kit.touch ? '' : ' (L)'));
  link.style.cssText = 'border-color:#f2c230';
  function gioca(modo) {
    if (!seduto() || gt()?.visible?.()) return;
    if (alRally()) kit.app.rallyGioca?.(modo);
    else kit.app.gtGioca?.(modo);
  }
  // gli altri seduti ai cabinati dello stesso gioco (dall'elenco del club: posa e corsa aperta)
  const altriSeduti = () => {
    const io = String(kit.app.me?.()?.id ?? ''),
      miei = coppia(seduto()?.posto);
    return (kit.app.peers?.() || []).filter(
      u => u.clubPose?.station === 'binotto-gt' && miei.includes(u.clubPose.slot | 0) && String(u.id) !== io
    );
  };
  function premiLink() {
    const s = seduto();
    if (!s || gt()?.visible?.()) return;
    s.linkOn = !s.linkOn;
    kit.app.poseChanged?.();
  }
  singolo.hidden = link.hidden = true;
  singolo.onclick = () => gioca('singolo');
  link.onclick = premiLink;
  kit.seatActions.prepend(singolo, link);
  // Link che chiama: qualcuno è pronto e aspetta me
  const stileLink = document.createElement('style');
  stileLink.textContent =
    '.l3d-gt-chiama{animation:l3dGtChiama 1s ease-in-out infinite;background:rgba(242,194,48,.28)!important}' +
    '@keyframes l3dGtChiama{50%{box-shadow:0 0 0 4px rgba(242,194,48,.45)}}';
  document.head.append(stileLink);
  // Link fatto? Pronti almeno in due (io e un altro), o un altro seduto ha già la sua corsa aperta (sala d'attesa)
  let linkAt = 0;
  function controllaLink(s, ora) {
    const altri = altriSeduti();
    vedi(link, !altri.length || !!gt()?.visible?.());
    if (link.hidden) {
      s.linkOn = false;
      return;
    }
    const pronti = altri.filter(u => u.clubPose.link === 1);
    // (chi ha creato la corsa spegne il suo Link: gli altri pronti entrano nella sua sala d'attesa)
    const inCorsa = altri.find(u => u.viewingRoom);
    const nomi = l => l.map(u => u.name || 'un amico').join(' e ');
    if (!s.linkOn) {
      link.textContent = pronti.length
        ? '🔗 Link con ' + nomi(pronti) + '!'
        : '🔗 Link' + (kit.touch ? '' : ' (L)');
      link.classList.toggle('l3d-gt-chiama', pronti.length > 0);
      return;
    }
    link.classList.remove('l3d-gt-chiama');
    link.textContent = inCorsa
      ? '🔗 Entro nella corsa di ' + nomi([inCorsa]) + '…'
      : pronti.length
        ? '🔗 Link con ' + nomi(pronti) + '…'
        : '🔗 In attesa del Link…';
    if ((!pronti.length && !inCorsa) || ora - linkAt < 1500) return;
    // chi crea: il cabinato col numero più basso tra quelli pronti (se nessuno ha già la corsa aperta)
    const crea = !inCorsa && pronti.every(u => (u.clubPose.slot | 0) > s.posto);
    if (inCorsa || crea) {
      linkAt = ora;
      s.linkOn = false;
      kit.app.poseChanged?.();
      gioca('corsa');
    }
  }

  // ---- sul telefono, col gioco sullo schermo del cabinato: sterzo a sinistra, gas e freno a destra, vista e menu
  const guida = document.createElement('div');
  guida.className = 'l3d-gt-guida';
  guida.hidden = true;
  guida.style.cssText =
    'position:absolute;left:0;right:0;bottom:calc(var(--ui-safe-bottom,0px) + 74px);z-index:7;display:flex;justify-content:space-between;padding:0 calc(var(--ui-safe-right,0px) + 12px) 0 calc(var(--ui-safe-left,0px) + 12px);pointer-events:none';
  const gruppo = () => {
    const g = document.createElement('div');
    g.style.cssText = 'display:flex;gap:10px;align-items:flex-end;pointer-events:auto';
    return g;
  };
  const sx = gruppo(),
    dx = gruppo(),
    alto = document.createElement('div');
  alto.style.cssText =
    'position:absolute;right:calc(var(--ui-safe-right,0px) + 12px);top:calc(var(--ui-safe-top,0px) + 110px);z-index:7;display:flex;gap:8px';
  const stile = (b, w, h, fondo) =>
    (b.style.cssText = `width:${w}px;height:${h}px;border-radius:16px;border:1px solid rgba(255,255,255,.25);background:${fondo};color:#fff;font:800 15px system-ui;touch-action:none`);
  for (const [testo, nome, gr, w, h, fondo] of [
    ['◀', 'sinistra', sx, 70, 70, 'rgba(12,13,16,.55)'],
    ['▶', 'destra', sx, 70, 70, 'rgba(12,13,16,.55)'],
    ['FRENO', 'freno', dx, 70, 70, 'rgba(176,40,32,.6)'],
    ['GAS', 'gas', dx, 70, 100, 'rgba(46,125,62,.6)']
  ]) {
    const b = tasto(testo, nome);
    stile(b, w, h, fondo);
    const giu = e => {
      e.preventDefault();
      e.stopPropagation();
      gt()?.schermo?.()?.tasto(nome, true);
      try {
        b.setPointerCapture(e.pointerId);
      } catch {}
    };
    const su = () => gt()?.schermo?.()?.tasto(nome, false);
    b.addEventListener('pointerdown', giu);
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, su);
    gr.append(b);
  }
  for (const [testo, code, titolo] of [
    ['🎥', 'KeyC', 'A tutto schermo'],
    ['❚❚', 'Escape', 'Menu del gioco']
  ]) {
    const b = tasto(testo, titolo);
    stile(b, 46, 46, 'rgba(12,13,16,.7)');
    b.addEventListener('pointerdown', e => {
      e.preventDefault();
      e.stopPropagation();
      const g = gt()?.schermo?.();
      g?.tastiera('keydown', code, '');
      g?.tastiera('keyup', code, '');
    });
    alto.append(b);
  }
  guida.append(sx, dx, alto);
  kit.el.append(guida);

  // ---- tastiera da seduti (comandi.js chiama seating.tasti): col gioco acceso tutto al gioco; spento E e L
  for (const s of cabinati()) s.inGioco = () => !!gt()?.schermo?.();
  for (const s of cabinati())
    s.tasti = e => {
      const g = gt()?.schermo?.();
      if (g) {
        g.tastiera(e.type, e.code, e.key, e.repeat);
        return true;
      }
      if (e.type !== 'keydown' || e.repeat) return e.code === 'KeyE' || e.code === 'KeyL';
      if (e.code === 'KeyE') gioca('singolo');
      else if (e.code === 'KeyL' && !link.hidden) premiLink();
      else return false;
      return true;
    };

  // ---- il mio schermo: la tela del gioco
  let mio = null; // { spot, tex, nuovo }
  function spegniMio() {
    mio?.spot.video?.(null);
    mio = null;
  }

  // ---- chi guarda da vicino: fotografie per cabinato e pista ridisegnata
  const dalVivo = new Map(); // cabinato → { from, campioni: [{ t, s }] }
  addEventListener('binottoland-gt-live', e => {
    const d = e.detail;
    if (!Number.isInteger(d?.cab)) return;
    if (d.end) {
      dalVivo.delete(d.cab);
      return;
    }
    if (!Array.isArray(d.s) || d.s.length < 8) return;
    let v = dalVivo.get(d.cab);
    if (!v || v.from !== d.from) dalVivo.set(d.cab, (v = { from: d.from, campioni: [] }));
    v.p = Number.isInteger(d.p) ? d.p : 0; // la prova del rally (cabinati 3 e 4) o il veicolo di GT (1 e 2)
    v.campioni.push({ t: performance.now(), s: d.s });
    if (v.campioni.length > 8) v.campioni.shift();
  });
  let pista = null, // { scena, camera, vestiAuto, veicoli }: la pista del gioco, una sola per tutti gli schermi
    caricando = false;
  const schermi = new Map(); // cabinato → { spot, rt, auto (solo rally), colori, pos, guarda, angolo, at, chi }
  const guardati = new Map(); // cabinato → ultimo «gt-watch» mandato
  // le auto sono le stesse per tutti gli schermi (si disegnano uno alla volta): veicolo → [auto]. Prima ogni schermo aveva la
  // sua più tutte le altre: con 4 in corsa 16 auto invece di 4. Quella del rally coi colori del personaggio resta sua (S.auto)
  const parco = new Map();
  function dalParco(chi, i, nuova) {
    if (!parco.has(chi)) parco.set(chi, []);
    const lista = parco.get(chi);
    while (lista.length <= i) lista.push(nuova());
    return lista[i];
  }
  function svuotaParco() {
    for (const lista of parco.values()) for (const a of lista) a.togli();
    parco.clear();
  }
  async function caricaPista() {
    caricando = true;
    try {
      const [{ costruisciPista }, { creaScena }, { vestiAuto }, veicoli] = await Promise.all([
        import('../binotto-gt/pista.js?v=5f07d9dea0'),
        import('../binotto-gt/scena.js?v=becc2ac1ab'),
        import('../binotto-gt/modelli.js?v=98b706b8a8'),
        import('../binotto-gt/veicoli.js?v=94dddd2b22')
      ]);
      const scena = creaScena(costruisciPista(), kit.renderer);
      pista = { scena, camera: new THREE.PerspectiveCamera(60, 336 / 288, 0.3, 1600), vestiAuto, veicoli };
      // disegnata una volta subito, in piccolo: programmi e immagini pronti prima che qualcuno si sieda a giocare
      const prova = new THREE.WebGLRenderTarget(8, 8),
        r = kit.renderer,
        prima = r.getRenderTarget();
      pista.camera.position.set(0, 3, -10);
      pista.camera.lookAt(0, 0, 0);
      r.setRenderTarget(prova);
      r.render(scena, pista.camera);
      r.setRenderTarget(prima);
      prova.dispose();
    } catch {
      /* si riprova alla prossima occasione */
    }
    caricando = false;
  }
  // la prova del rally per chi guarda i cabinati 3 e 4 (docs/binotto-rally.md, tappa 3): una scena sola, col paesaggio
  // leggero della prova di chi gioca (rifatto quando cambia la prova), luci e contorni come nel gioco
  let rally = null,
    caricandoRally = false;
  async function caricaRally() {
    caricandoRally = true;
    try {
      const [prove, mondo, auto3d, grafica] = await Promise.all([
        import('../binotto-rally/prove.js?v=d2f999ef4a'),
        import('../binotto-rally/mondo.js?v=bb4134ed73'),
        import('../binotto-rally/auto3d.js?v=ad158c8d7c'),
        import('../binotto-rally/grafica.js?v=de5f3a054b')
      ]);
      const scena = new THREE.Scene();
      const cielo = new THREE.HemisphereLight(0xffffff, 0x8a7a60, 1.3),
        sole = new THREE.DirectionalLight(0xfff4e0, 2.4);
      sole.position.set(-0.55, 1, 0.35);
      scena.add(cielo, sole);
      grafica.contorno.uniforms.schermo.value.set(336, 288);
      grafica.contorno.uniforms.spessore.value = 2;
      rally = { scena, cielo, prove, mondo, auto3d, id: null, paesaggio: null };
      rally.camera = new THREE.PerspectiveCamera(62, 336 / 288, 0.3, 1600);
    } catch {
      /* si riprova alla prossima occasione */
    }
    caricandoRally = false;
  }
  function provaRally(p) {
    const { prove } = rally;
    const id = prove.PROVE[p]?.id || prove.PROVA_BASE;
    if (rally.id === id) return;
    rally.paesaggio?.togli();
    rally.id = id;
    rally.paesaggio = rally.mondo.creaMondo(
      rally.scena,
      prove.costruisciStrada(id),
      prove.datiProva(id).tavolozza,
      {
        leggero: true
      }
    );
    rally.cielo.color.set(rally.paesaggio.tavolozza.cielo).lerp(new THREE.Color('#ffffff'), 0.6);
  }
  const angolo = (a, b, f) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * f;
  // la fotografia del momento (un attimo indietro, tra le due più vicine)
  function adesso(v) {
    const quando = performance.now() - RITARDO,
      c = v.campioni;
    let k = c.length - 1;
    while (k > 0 && c[k - 1].t > quando) k--;
    const b = c[k],
      a = c[k - 1] || b;
    const f = b.t > a.t ? Math.max(0, Math.min(1.3, (quando - a.t) / (b.t - a.t))) : 1;
    return b.s.map((x, i) =>
      i === 2 || (i >= 8 && (i - 8) % 3 === 2)
        ? angolo(a.s[i] ?? x, x, f)
        : (a.s[i] ?? x) + (x - (a.s[i] ?? x)) * f
    );
  }
  function spegniSchermo(cab) {
    const S = schermi.get(cab);
    if (!S) return;
    S.spot.video?.(null);
    S.auto?.togli();
    S.rt.dispose();
    schermi.delete(cab);
  }
  // una corsa sullo schermo del suo cabinato: la sua auto e le altre si mostrano solo durante il suo disegno
  function disegnaPista(S, v, ora) {
    const s = adesso(v),
      R = RALLY_CAB.includes(S.spot.posto), // cabinati 3 e 4: la prova del rally
      P = R ? rally : pista,
      dt = Math.min(0.15, (ora - (S.at || ora)) / 1000);
    if (R) provaRally(v.p);
    // auto: il veicolo di GT (uguale per tutti quelli in corsa) o quella del rally coi colori del personaggio
    const { ELENCO_VEICOLI, VEICOLI } = pista?.veicoli || {},
      veicolo = R ? null : ELENCO_VEICOLI[v.p] || ELENCO_VEICOLI[0];
    const nuovaAuto = (scocca, striscia) =>
      R
        ? rally.auto3d.creaAuto({
            livrea: scocca ? { scocca, striscia: striscia || '#e8c35a', tetto: scocca } : 'azzurro',
            numero: 21
          })
        : pista.vestiAuto(veicolo, kit.renderer, { scocca, striscia });
    S.at = ora;
    const chi = S.chi;
    const colori = (chi?.pose?.shirt || '') + (chi?.pose?.shorts || '');
    if (R && (!S.auto || S.colori !== colori)) {
      S.auto?.togli();
      S.auto = nuovaAuto(chi?.pose?.shirt, chi?.pose?.shorts);
      S.colori = colori;
    }
    const n = (s.length - 8) / 3,
      tipo = veicolo || 'rally',
      prime = R ? 0 : 1, // in GT la prima del parco è quella di chi gioca
      mia = R ? S.auto : dalParco(tipo, 0, nuovaAuto),
      altre = Array.from({ length: n }, (_, i) => dalParco(tipo, i + prime, nuovaAuto));
    // in vista solo le auto di questo schermo
    for (const lista of parco.values()) for (const a of lista) a.gruppo.visible = false;
    for (const T of schermi.values()) if (T.auto) T.auto.gruppo.visible = false;
    for (const a of [mia, ...altre]) {
      if (a.gruppo.parent !== P.scena) P.scena.add(a.gruppo);
      a.gruppo.visible = true;
    }
    S.angolo += (s[3] / 0.33) * dt;
    mia.aggiorna({
      x: s[0],
      z: s[1],
      h: s[2],
      sterzo: s[4] * 0.3,
      angolo: S.angolo,
      frena: s[5],
      roll: s[6],
      pitch: s[7]
    });
    altre.forEach((a, i) =>
      a.aggiorna({ x: s[8 + i * 3], z: s[9 + i * 3], h: s[10 + i * 3], angolo: S.angolo })
    );
    // telecamera da dietro, come la vista del gioco sullo schermo del cabinato
    const sn = Math.sin(s[2]),
      cs = Math.cos(s[2]);
    const voluto = new THREE.Vector3(
      s[0] - (R ? 6.4 : 6.6) * sn,
      R ? 2.5 : 1.5 + VEICOLI[veicolo].alto * 0.85,
      s[1] - (R ? 6.4 : 6.6) * cs
    );
    if (S.pos.distanceTo(voluto) > 40) S.pos.copy(voluto);
    S.pos.lerp(voluto, 1 - Math.exp(-dt * 7));
    S.guarda.set(s[0] + 3 * sn, 1, s[1] + 3 * cs);
    P.camera.position.copy(S.pos);
    P.camera.lookAt(S.guarda);
    const r = kit.renderer,
      prima = r.getRenderTarget();
    r.setRenderTarget(S.rt);
    r.render(P.scena, P.camera);
    r.setRenderTarget(prima);
    S.spot.video?.(S.rt.texture);
  }

  let prima = performance.now(),
    turno = 0;
  // la pista si carica all'avvio insieme alla Lobby (scelta del proprietario: tutto pronto all'inizio)
  caricaPista();
  return {
    // a ogni disegno della Lobby, prima di disegnare
    tick() {
      const ora = performance.now();
      prima = ora;
      // visori: chi gioca a tutto schermo
      for (const c of kit.peers.values())
        visore(c, c.root.visible && c.pose?.station === 'binotto-gt' && c.pose.vr === 1);
      const s = seduto(),
        partita = gt(),
        g = s ? partita?.schermo?.() : null;
      // alzati mentre il gioco era acceso (Esc, «✕ Esci»): il gioco si chiude (GT o Rally)
      for (const p of [kit.app.gt?.(), kit.app.rally?.()])
        if (p && p !== partita && p.cabinato?.() != null && p.visible?.()) p.close();
      if (!s && partita?.cabinato?.() != null && partita.visible?.()) partita.close();
      // (vedi.js: solo quando cambia, se no a ogni fotogramma si ricalcolavano gli stili della pagina)
      vedi(singolo, !s || !!partita?.visible?.());
      if (s) controllaLink(s, ora);
      else vedi(link, true);
      vedi(guida, !kit.touch || !g);
      // il mio schermo: la corsa del mio gioco
      if (s && g?.canvas) {
        if (!mio || mio.spot !== s) {
          spegniMio();
          const tex = s.video?.(g.canvas);
          if (tex) mio = { spot: s, tex, nuovo: -1 };
        }
        if (mio && mio.nuovo !== g.nuovo) {
          mio.nuovo = g.nuovo;
          mio.tex.needsUpdate = true;
        }
      } else if (mio) spegniMio();
      // entro 5 m tutti gli schermi dove gioca un altro sono accesi dal vivo, sempre (anche mentre giochi tu e
      // girando la testa: scelta del proprietario)
      const vicini = [];
      for (const sp of cabinati()) {
        if (sp === s && g) continue; // il mio schermo ha già il mio gioco
        const q = sp.posti[sp.posto];
        if (Math.hypot(kit.pos.x - q.x, kit.pos.z - q.z) >= VICINO) continue;
        const chi = [...kit.peers.values()].find(
          p => p.root.visible && p.pose?.station === 'binotto-gt' && (p.pose.slot | 0) === sp.posto
        );
        if (chi) vicini.push({ sp, chi });
      }
      // al server: quali cabinati guardo (ogni 3 secondi), e quali non più
      for (const { sp } of vicini)
        if (ora - (guardati.get(sp.posto) ?? -1e9) > 3000) {
          guardati.set(sp.posto, ora);
          kit.app.gtLiveSend?.({ type: 'gt-watch', cab: sp.posto });
        }
      for (const cab of [...guardati.keys()])
        if (!vicini.some(x => x.sp.posto === cab)) {
          guardati.delete(cab);
          kit.app.gtLiveSend?.({ type: 'gt-watch', cab, off: true });
        }
      // schermi accesi: quelli vicini con una corsa fresca; gli altri tornano alla pianta
      const accesi = [];
      for (const { sp, chi } of vicini) {
        const v = dalVivo.get(sp.posto);
        if (!v || ora - v.campioni[v.campioni.length - 1].t > 2000) continue;
        accesi.push({ sp, chi, v });
        // le braccia di chi gioca girano il volante
        sterza(chi, sp.posti[sp.posto], adesso(v)[4]);
      }
      for (const cab of [...schermi.keys()]) if (!accesi.some(x => x.sp.posto === cab)) spegniSchermo(cab);
      if (!accesi.length) {
        if (parco.size) svuotaParco();
        return;
      }
      // la pista di GT o la prova del rally, secondo i cabinati accesi (si caricano la prima volta che servono)
      const vuoleRally = accesi.some(x => RALLY_CAB.includes(x.sp.posto)),
        vuoleGT = accesi.some(x => !RALLY_CAB.includes(x.sp.posto));
      if (vuoleRally && !rally && !caricandoRally) caricaRally();
      if (vuoleGT && !pista && !caricando) caricaPista();
      if ((vuoleRally && !rally) || (vuoleGT && !pista)) return;
      for (const { sp, chi } of accesi) {
        let S = schermi.get(sp.posto);
        if (!S) {
          const rt = new THREE.WebGLRenderTarget(336, 288);
          rt.texture.colorSpace = THREE.SRGBColorSpace;
          S = {
            spot: sp,
            rt,
            auto: null,
            colori: '',
            pos: new THREE.Vector3(),
            guarda: new THREE.Vector3(),
            angolo: 0,
            at: 0
          };
          schermi.set(sp.posto, S);
        }
        S.chi = chi;
      }
      // a turno, uno schermo per disegno della Lobby: ognuno circa 20 volte al secondo (con tre schermi, 60 / 3)
      const quale = accesi[turno++ % accesi.length];
      const S = schermi.get(quale.sp.posto);
      if (ora - S.at > 40) disegnaPista(S, quale.v, ora);
    }
  };
}
