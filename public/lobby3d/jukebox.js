// Il jukebox della sala biliardo (docs/jukebox.md, richiesta del proprietario del 24 dicembre 2026: «un vero jukebox
// con i dischi dentro che si muovono e si possono scegliere le canzoni», con lo schermo per il video). Il mobile viene
// da Blender (blender/jukebox_build.py); il movimento è public/jukebox-meccanica.js; canzone, coda e dischi li tiene il
// server, uguali per tutti (server/club/club-jukebox.js); il menu è jukebox-menu.js.
// La musica è il video di YouTube sullo schermo: un riquadro DIETRO la scena 3D messo in prospettiva, con lo schermo che
// «buca» la scena, come il cinema e il televisore della sala poker (film.js, tv-sala.js). Si sente
// uguale in tutte le sale, come la radio del bancone, che intanto tace; al cinema e nella sala poker no.
// creaJukebox(kit) → { tick(t, dt) } da chiamare a ogni fotogramma, dopo che la telecamera è al suo posto.
import * as THREE from 'three';
import { nuovoCaricatore } from '../caricatore-3d.js?v=a3ec3054ef';
import { embedYouTube } from '../cinema/youtube.js?v=c237aa9fc5';
import * as M from '../jukebox-meccanica.js?v=87c016ce4d';
import { parcheggia } from './film.js?v=b2fd2e2b91';
import { creaMenuJukebox } from './jukebox-menu.js?v=9b0fc58eaf';
import { suoniJukebox } from './jukebox-suoni.js?v=b829cbb68a';

export const POSTO = { x: 17.9, z: -5.66 };
const SALA = { x0: 7, x1: 19.2, z: 6.1 };
const NEON = ['#ff2bd6', '#ffd23f', '#22d3ee'];
// le etichette dei dischi, secondo il posto nella giostra
export const COLORI = ['#cf2f22', '#2a62a8', '#d98a1a', '#2c8a4e', '#8a3aa0', '#d0608a'];
const SW = 0.66,
  SH = 0.37125; // lo schermo (blender/jukebox_build.py)
const VOLUME = 'jukebox-volume';
const DESTRA = new THREE.Vector3(1, 0, 0);

export function creaJukebox(kit) {
  const { app, camera, el, host, me, notice, scene, solid, spots, touch } = kit;
  const root = new THREE.Group();
  root.name = 'jukebox';
  root.position.set(POSTO.x, 0, POSTO.z);
  root.userData.mobile = true; // si muove: niente unione dei pezzi fermi né luci calcolate
  scene.add(root);
  solid(POSTO.x - 0.5, POSTO.x + 0.5, -6, -5.2);

  // ---------- stato del server ----------
  let stato = null, // l'ultimo messaggio «jukebox»
    arrivato = 0, // quando (performance.now)
    chiestoAt = -1e9;
  const manda = m => app.jukeboxSend?.({ type: 'jukebox', ...m });
  // a che secondo è il brano; null se non è ancora partito
  const secondi = () =>
    stato?.brano?.da == null ? null : stato.brano.da + (performance.now() - arrivato) / 1000;
  addEventListener('binottoland-jukebox', e => {
    const d = e.detail;
    if (d.type === 'jukebox-no') return menu.avviso(d.testo);
    stato = d;
    arrivato = performance.now();
    if (d.avviso && vicino > 0) (menu.aperto ? menu.avviso : notice)(d.avviso);
    menu.aggiorna();
    disegnaScritte();
    vestiDischi();
  });

  // ---------- il modello ----------
  const pezzi = {};
  let giostraDischi = null, // { vinile, etichetta }: InstancedMesh
    etichetta = null; // materiale dell'etichetta del disco che gira
  const tubi = [];
  let scritta = null;
  nuovoCaricatore().load(new URL('models/jukebox.glb', import.meta.url).href, gltf => {
    const m = gltf.scene;
    m.traverse(o => {
      pezzi[o.name] ??= o;
      if (!o.isMesh) return;
      const nome = o.material.name;
      const neon = nome.match(/^jb_neon_(\d)/);
      if (neon) {
        o.material = new THREE.MeshBasicMaterial({ color: NEON[neon[1]] });
        tubi[neon[1]] = o.material;
      } else if (nome === 'jb_scritta') {
        o.material = new THREE.MeshBasicMaterial({ color: '#ff9a2e' });
        scritta = o.material;
      } else if (nome === 'jb_lampada')
        o.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.7, 1.1) });
      else if (nome === 'jb_vetro') o.material.depthWrite = false;
      // la luce delle lampade nascoste nell'arco, senza una luce in più nella sala
      else if (nome === 'jb_raggi' || nome === 'jb_fondo') {
        o.material.emissive = o.material.color.clone();
        o.material.emissiveIntensity = nome === 'jb_raggi' ? 0.5 : 0.22;
      } else if (nome === 'jb_solchi') {
        o.material.emissive = new THREE.Color('#3a3630');
        o.material.emissiveIntensity = 0.12;
      } else if (nome === 'jb_etichetta') {
        o.material = etichetta = new THREE.MeshStandardMaterial({ roughness: 0.5, emissiveIntensity: 0.35 });
      }
    });
    pezzi.disco.rotation.order = 'XYZ'; // prima il giro sul mozzo (z), poi l'inclinazione (x)
    pezzi.schermo.material = quadro;
    pezzi.schermo.renderOrder = 5;
    pezzi.schermo.onBeforeRender = (r, s, cam) => {
      if (
        !cam.parent?.isCubeCamera &&
        !cam.userData.specchio &&
        !r.getRenderTarget()?.isWebGLCubeRenderTarget
      )
        allinea(cam);
    };
    pezzi.cartoncini.material = cartoncini;
    faiDischi();
    root.add(m);
    vestiDischi();
    disegnaScritte();
    metti();
  });

  // i dischi fermi nella giostra: due disegni in tutto, uno per il vinile e uno per le etichette
  function faiDischi() {
    const forma = (r, h) => new THREE.CylinderGeometry(r, r, h, 32).rotateX(Math.PI / 2);
    const vinile = new THREE.InstancedMesh(
      forma(M.R_DISCO, 0.0022),
      new THREE.MeshStandardMaterial({
        color: '#0d0d10',
        roughness: 0.3,
        emissive: '#2a2622',
        emissiveIntensity: 0.25
      }),
      M.DISCHI
    );
    const tondo = new THREE.InstancedMesh(
      forma(0.044, 0.0036),
      new THREE.MeshStandardMaterial({ roughness: 0.5, emissive: '#6a5a48', emissiveIntensity: 0.25 }),
      M.DISCHI
    );
    pezzi.giostra.add(vinile, tondo);
    giostraDischi = { vinile, tondo };
  }
  const colore = new THREE.Color(),
    posa = new THREE.Object3D();
  // i dischi al loro posto: quelli che il server conosce, meno quello che è uscito
  function vestiDischi() {
    if (!giostraDischi) return;
    const { vinile, tondo } = giostraDischi;
    const pieni = new Set((stato?.dischi || []).map(d => d.p));
    for (let p = 0; p < M.DISCHI; p++) {
      const a = (p * 2 * Math.PI) / M.DISCHI;
      posa.position.set(M.GIOSTRA.r * Math.cos(a), 0, -M.GIOSTRA.r * Math.sin(a));
      posa.rotation.set(0, a, 0);
      posa.scale.setScalar(pieni.has(p) && p !== fuori ? 1 : 0);
      posa.updateMatrix();
      vinile.setMatrixAt(p, posa.matrix);
      tondo.setMatrixAt(p, posa.matrix);
      tondo.setColorAt(p, colore.set(COLORI[p % COLORI.length]));
    }
    vinile.instanceMatrix.needsUpdate = tondo.instanceMatrix.needsUpdate = true;
    if (tondo.instanceColor) tondo.instanceColor.needsUpdate = true;
    vinile.computeBoundingSphere();
    tondo.computeBoundingSphere();
  }

  // ---------- il meccanismo ----------
  let t = 0, // dove è il giro del disco: 0 nella giostra, M.DURATA con la puntina giù
    su = null, // il brano del disco preso: { n, p }
    fuori = -1, // il posto vuoto nella giostra
    angolo = 0,
    da = 0,
    verso = 0,
    giro = 0;
  const suoni = suoniJukebox(
    () => kit.ac,
    () => vicino * vol()
  );
  const posto = id => stato?.dischi.find(d => d.id === id)?.p ?? 0;
  function muovi(dt) {
    const b = stato?.brano;
    const prima = t;
    if (su && su.n !== b?.n) {
      t = Math.max(0, t - dt * 1.5); // indietro un po' più svelto
      if (t === 0) su = null;
    } else if (b) {
      if (!su) {
        su = { n: b.n, p: posto(b.id) };
        da = angolo %= 2 * Math.PI;
        verso = M.giroGiostra(angolo, su.p);
        // canzone già cominciata (sono appena arrivato): il disco è già sul piatto
        if ((secondi() ?? 0) > 3) t = M.DURATA;
        if (etichetta) {
          etichetta.color.set(COLORI[su.p % COLORI.length]);
          etichetta.emissive.copy(etichetta.color);
        }
      }
      t = Math.min(M.DURATA, t + dt);
      const k = Math.min(1, t / M.TEMPI.cerca);
      angolo = da + (verso - da) * k * k * (3 - 2 * k);
    }
    const T = M.TEMPI;
    for (const [quando, quale] of [
      [0.05, 'giostra'],
      [T.prende, 'pinza'],
      [T.mozzo, 'clic'],
      [T.puntina - 0.1, 'puntina']
    ])
      if (
        (prima < quando && t >= quando) ||
        (prima >= quando && t < quando && quale !== 'giostra' && quale !== 'puntina')
      )
        suoni[quale]();
    const ora = t > T.prende && su ? su.p : -1;
    if (ora !== fuori) {
      fuori = ora;
      vestiDischi();
    }
  }
  function metti(dt = 0) {
    if (!pezzi.disco) return;
    const b = stato?.brano;
    const m = M.meccanica(t, b?.s ? (secondi() ?? 0) / b.s : 0);
    giro -= dt * m.gira * 0.75 * 2 * Math.PI; // 45 giri al minuto, in senso orario
    pezzi.giostra.rotation.y = angolo;
    pezzi.braccio.position.x = m.braccio;
    pezzi.dito_a.position.z = 0.006 * m.dita;
    pezzi.dito_b.position.z = -0.006 * m.dita;
    pezzi.piatto.position.z = -0.024 + 0.022 * m.mozzo;
    pezzi.piatto.rotation.z = giro;
    pezzi.culla.rotation.x = -m.inclina;
    pezzi.puntina.rotation.z = m.puntina;
    pezzi.disco.visible = fuori >= 0;
    pezzi.disco.position.set(m.disco.x, m.disco.y, m.disco.z);
    pezzi.disco.rotation.set(-m.inclina, 0, giro);
  }
  const pronto = () => !!su && su.n === stato?.brano?.n && t >= M.DURATA;

  // ---------- lo schermo e il video ----------
  const tela = document.createElement('canvas');
  tela.width = 640;
  tela.height = 360;
  const telaMappa = new THREE.CanvasTexture(tela);
  const foglio = document.createElement('canvas');
  foglio.width = 1480;
  foglio.height = 148;
  const foglioMappa = new THREE.CanvasTexture(foglio);
  for (const m of [telaMappa, foglioMappa]) {
    m.colorSpace = THREE.SRGBColorSpace;
    m.flipY = false; // le UV del modello
    m.anisotropy = 8;
  }
  const quadro = new THREE.MeshBasicMaterial({ map: telaMappa, toneMapped: false });
  const cartoncini = new THREE.MeshBasicMaterial({ map: foglioMappa });
  const buco = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0,
    blending: THREE.NoBlending,
    depthWrite: false
  });
  const riquadro = document.createElement('div');
  riquadro.style.cssText =
    'position:absolute;left:0;top:0;width:640px;height:360px;background:black;overflow:hidden;transform-origin:0 0;pointer-events:none';
  riquadro.hidden = true;
  host.prepend(riquadro);

  function riga(g, testo, x, y, largo) {
    let s = String(testo);
    if (g.measureText(s).width > largo) {
      while (s && g.measureText(s + '…').width > largo) s = s.slice(0, -1);
      s = s.trimEnd() + '…';
    }
    g.fillText(s, x, y);
  }
  // lo schermo senza video (spento o mentre il disco va sul piatto) e i cartoncini coi titoli
  function disegnaScritte() {
    const g = tela.getContext('2d'),
      b = stato?.brano;
    const sfondo = g.createLinearGradient(0, 0, 0, 360);
    sfondo.addColorStop(0, '#2a0b2e');
    sfondo.addColorStop(1, '#0b0716');
    g.fillStyle = sfondo;
    g.fillRect(0, 0, 640, 360);
    g.textAlign = 'center';
    g.fillStyle = '#ffd257';
    g.font = '800 30px system-ui,sans-serif';
    g.fillText(b ? 'Sta arrivando il disco' : 'Jukebox', 320, 110);
    g.fillStyle = '#fff';
    g.font = '800 40px system-ui,sans-serif';
    riga(g, b ? b.titolo : 'Scegli una canzone', 320, 185, 590);
    g.fillStyle = '#d9c8ee';
    g.font = '600 26px system-ui,sans-serif';
    riga(
      g,
      b
        ? [b.autore, b.nome && 'messa da ' + b.nome].filter(Boolean).join(' · ')
        : 'Si sente in tutto il club',
      320,
      240,
      590
    );
    telaMappa.needsUpdate = true;
    const c = foglio.getContext('2d');
    c.fillStyle = '#efe5c8';
    c.fillRect(0, 0, 1480, 148);
    const dischi = [...(stato?.dischi || [])].sort((x, y) => x.p - y.p).slice(0, 10);
    for (let i = 0; i < 10; i++) {
      const x = (i % 5) * 296,
        y = Math.floor(i / 5) * 74;
      c.fillStyle = i % 2 ? '#fffaf0' : '#f6ecd4';
      c.fillRect(x + 4, y + 4, 288, 66);
      c.strokeStyle = '#b3352a';
      c.lineWidth = 3;
      c.strokeRect(x + 5, y + 5, 286, 64);
      const d = dischi[i];
      if (!d) continue;
      c.textAlign = 'left';
      c.fillStyle = '#b3352a';
      c.font = '800 28px system-ui,sans-serif';
      c.fillText(M.sigla(d.p), x + 14, y + 46);
      c.fillStyle = '#2a211a';
      c.font = '700 22px system-ui,sans-serif';
      riga(c, d.titolo, x + 74, y + 32, 208);
      c.font = '500 18px system-ui,sans-serif';
      riga(c, d.autore, x + 74, y + 56, 208);
    }
    foglioMappa.needsUpdate = true;
  }

  let livello = 0, // quanto si sente dove sono, da 0 a 1 (0 al cinema e nella sala poker)
    vicino = 0, // i rumori del meccanismo: solo in sala biliardo
    lontano = false, // fuori dalla vista del jukebox: il video suona e basta
    radio = 1, // la radio del bancone: 0 mentre c'è una canzone
    video = null, // { n, chiudi, player, si, muto, partitoAt, corretto, voluto }
    volume = Number(localStorage.getItem(VOLUME) ?? 60);
  if (!Number.isFinite(volume)) volume = 60;
  const vol = () => Math.max(0, Math.min(1, volume / 100)) ** 1.6;
  function spegniVideo() {
    video?.chiudi?.();
    video = null;
    riquadro.hidden = true;
    if (pezzi.schermo) pezzi.schermo.material = quadro;
  }
  function accendiVideo(b) {
    spegniVideo();
    const v = (video = {
      n: b.n,
      player: null,
      si: false,
      livello: -1,
      muto: true,
      parteAt: 0,
      corretto: 0,
      bloccato: false
    });
    v.chiudi = embedYouTube(riquadro, b.id, {
      ready(player) {
        v.player = player;
        const f = riquadro.querySelector('iframe');
        if (f) f.style.cssText = 'width:100%;height:100%;border:0';
      },
      state(s) {
        v.stato = s;
        if (s === 1) v.si = true;
        if (s === 0 && v.si) manda({ fa: 'fine', n: v.n });
      },
      // il telefono non lo fa partire col suono senza un tocco: parte muto, al primo tocco si sente
      blocked() {
        v.bloccato = true;
        v.livello = -1;
        v.player?.mute();
        v.player?.playVideo();
      },
      error(codice) {
        // 100, 101, 150: il video non c'è o non si vede fuori da YouTube. Gli altri sono guai di questo telefono
        if ([100, 101, 150].includes(codice) && stato?.brano?.da == null) manda({ fa: 'rotto', n: v.n });
        else if (video === v) {
          v.guasto = true;
          riquadro.hidden = true;
          if (pezzi.schermo) pezzi.schermo.material = quadro;
        }
      }
    });
  }
  const sblocca = () => {
    if (!video?.bloccato) return;
    video.bloccato = false;
    video.livello = -1;
  };
  for (const tipo of ['pointerup', 'touchend', 'keydown']) document.addEventListener(tipo, sblocca, true);

  let controlloAt = 0,
    risparmia = false; // brano in corso ma video spento apposta
  function curaVideo(ora) {
    const b = stato?.brano;
    risparmia = false;
    if (!b || livello <= 0) {
      if (video) spegniVideo();
      return;
    }
    // volume a zero e jukebox fuori dalla vista: il video non si scarica (il tempo del brano lo tiene il server, chi torna
    // riparte da lì). Solo a brano già partito: il primo telefono pronto lo fa partire per tutti
    risparmia = lontano && vol() === 0 && secondi() !== null;
    if (risparmia) {
      if (video) spegniVideo();
      return;
    }
    if (video?.n !== b.n) {
      // il disco di prima deve ancora tornare al suo posto: intanto il video si ferma subito
      accendiVideo(b);
    }
    const v = video,
      p = v.player;
    if (!p || v.guasto) return;
    const forte = Math.round(100 * livello * vol());
    if (forte !== v.livello) {
      v.livello = forte;
      p.setVolume(forte);
      if (forte > 0 && !v.bloccato) p.unMute();
      else p.mute();
    }
    if (!pronto() || ora < controlloAt) return;
    controlloAt = ora + 400;
    const qui = secondi();
    if (riquadro.hidden) {
      riquadro.hidden = false;
      pezzi.schermo.material = buco;
      if (qui !== null) p.seekTo(qui, true);
      p.playVideo();
      v.corretto = ora;
      return;
    }
    if (v.stato === 2 || v.stato === 5) p.playVideo(); // messo in pausa dal telefono
    if (v.stato !== 1) return;
    if (qui === null) {
      // il primo telefono pronto fa partire il tempo per tutti
      const s = p.getDuration?.() || 0;
      if (s > 0 && ora - v.parteAt > 2000) {
        v.parteAt = ora;
        manda({ fa: 'parte', n: b.n, s });
      }
    } else if (ora - v.corretto > 8000) {
      v.corretto = ora;
      if (Math.abs((p.getCurrentTime?.() || 0) - qui) > 2.5) p.seekTo(qui, true);
    }
  }

  const mondo = new THREE.Matrix4(),
    vista = new THREE.Matrix4(),
    centro = new THREE.Vector3(),
    pixel = new THREE.Matrix4().set(SW / 640, 0, 0, -SW / 2, 0, -SH / 360, 0, SH / 2, 0, 0, 1, 0, 0, 0, 0, 1);
  function allinea(cam) {
    if (riquadro.hidden || !pezzi.schermo) return;
    const o = pezzi.schermo;
    o.updateMatrixWorld();
    centro.set(0, 0.992, 0.297).applyMatrix4(o.matrixWorld);
    mondo.copy(o.matrixWorld).multiply(new THREE.Matrix4().makeTranslation(0, 0.992, 0.297));
    if (lontano || centro.project(cam).z > 1) return parcheggia(riquadro);
    riquadro.style.opacity = '';
    const w = host.clientWidth / 2,
      h = host.clientHeight / 2;
    vista.set(w, 0, 0, w, 0, -h, 0, h, 0, 0, 1, 0, 0, 0, 0, 1);
    cam.updateMatrixWorld();
    vista.multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse).multiply(mondo).multiply(pixel);
    riquadro.style.transform = 'matrix3d(' + vista.elements.join(',') + ')';
  }

  // ---------- menu e visuale davanti ----------
  const menu = creaMenuJukebox({
    app,
    el,
    touch,
    manda,
    stato: () => stato,
    volume: () => volume,
    setVolume(v) {
      volume = v;
      try {
        localStorage.setItem(VOLUME, String(v));
      } catch {}
    }
  });
  spots.push({
    x: POSTO.x,
    z: -5.05,
    hx: 0.4,
    hz: 0.1,
    pad: 0.9,
    label: 'Jukebox',
    where: 'Sala biliardo',
    radio: true, // come la radio del bancone: si apre un foglio, la 3D resta accesa
    act: () => menu.apri()
  });
  const dove = new THREE.Vector3(),
    gira = new THREE.Quaternion();
  let davanti = 0,
    spostata = false;
  // col menu aperto la telecamera va davanti al jukebox, nella parte di schermo che il menu lascia libera
  function inquadra(dt) {
    davanti = Math.max(0, Math.min(1, davanti + (menu.aperto ? dt : -dt) * 2.2));
    if (!davanti) {
      if (spostata) camera.clearViewOffset();
      spostata = false;
      return;
    }
    const inAlto = menu.sotto(); // menu in basso (telefono in verticale) o a destra
    const [x0, x1, y0, y1] = inAlto ? [-0.5, 0.5, 0.66, 1.94] : [-0.52, 0.52, -0.02, 1.96];
    const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2),
      to = tv * camera.aspect,
      f = menu.quota();
    const largo = inAlto ? 1 : 1 - f,
      alto = inAlto ? 1 - f : 1;
    const d = Math.max((x1 - x0) / (2 * to * largo), (y1 - y0) / (2 * tv * alto)) * 1.06;
    dove.set(POSTO.x, (y0 + y1) / 2, POSTO.z + 0.3 + d);
    // un po' dall'alto, per vedere dentro la giostra
    const su = d * 0.2;
    dove.y += su;
    gira.setFromAxisAngle(DESTRA, -Math.atan2(su, d));
    const k = davanti * davanti * (3 - 2 * davanti);
    camera.position.lerp(dove, k);
    camera.quaternion.slerp(gira, k);
    // si sposta l'immagine e non la telecamera: di lato finirebbe dentro la parete
    const w = host.clientWidth,
      h = host.clientHeight;
    camera.setViewOffset(w, h, inAlto ? 0 : (k * f * w) / 2, inAlto ? (k * f * h) / 2 : 0, w, h);
    spostata = true;
    camera.updateMatrixWorld();
    if (k > 0.35) me.root.visible = false;
  }

  // ---------- ogni fotogramma ----------
  let tickAt = 0;
  // la Lobby si ferma (app nascosta, un altro gioco): il video non resta acceso da solo
  setInterval(() => {
    if (performance.now() - tickAt < 1500) return;
    if (video) spegniVideo();
    radio = 1; // nel Lunapark e nei giochi a tutto schermo torna la radio
    window.binottolandClubRadio?.setJukeGain?.(1);
  }, 700);

  function tick(tempo, dt) {
    const ora = performance.now();
    tickAt = ora;
    const { x, z } = kit.pos;
    const via = Math.hypot(Math.max(0, SALA.x0 - x, x - SALA.x1), Math.max(0, Math.abs(z) - SALA.z));
    vicino = Math.max(0, 1 - via / 3);
    lontano = via > 10;
    livello = window.binottolandClubRadio?.ambiente?.() ?? 1;
    // lo stato si chiede entrando e ogni tanto: un messaggio perso o un ricollegamento si recupera
    if (ora - chiestoAt > (stato ? 20000 : 3000)) {
      chiestoAt = ora;
      manda({ fa: 'stato' });
    }
    // brano finito senza nessuno nella sala: lo dice il primo telefono che se ne accorge
    const b = stato?.brano;
    if (b?.s && secondi() > b.s + 2 && ora - finitoAt > 4000) {
      finitoAt = ora;
      manda({ fa: 'fine', n: b.n });
    }
    if (menu.aperto && via > 0) menu.chiudi();
    muovi(dt); // anche da lontano: il video aspetta che il disco sia sul piatto
    if (!lontano) metti(dt);
    curaVideo(ora);
    const suona = risparmia || (!!video && !riquadro.hidden && !video.guasto);
    // appena c'è una canzone la radio tace, e torna quando il jukebox ha finito
    radio = Math.max(0, Math.min(1, radio + (stato?.brano && !video?.guasto ? -dt : dt) * 2));
    window.binottolandClubRadio?.setJukeGain?.(radio);
    // neon: respirano piano, con la musica si rincorrono
    for (let i = 0; i < tubi.length; i++)
      tubi[i]?.color
        .set(NEON[i])
        .multiplyScalar(
          suona ? 1.7 + 1.1 * Math.sin(tempo * 4.2 - i * 2.1) : 1.9 + 0.25 * Math.sin(tempo * 0.8 + i)
        );
    scritta?.color.set('#ff9a2e').multiplyScalar(suona ? 1.6 + 0.35 * Math.sin(tempo * 4.2) : 1.5);
    inquadra(dt);
    allinea(camera);
  }
  let finitoAt = 0;
  disegnaScritte();
  // per le prove
  return {
    tick,
    menu,
    prova: () => ({
      t,
      su,
      fuori,
      livello,
      video: video && { n: video.n, stato: video.stato, livello: video.livello, visto: !riquadro.hidden },
      davanti
    })
  };
}
