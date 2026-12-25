import * as THREE from 'three';
import { embedYouTube } from '../cinema/youtube.js?v=c237aa9fc5';
import { SCREEN_W, SCREEN_H } from './costanti.js?v=92ebdb680b';

// Un riquadro col video che non si deve vedere (schermo alle spalle, fuori dalla sala): resta «visibile» ma piccolo
// nell'angolo, trasparente e dietro la scena 3D. Con visibility:hidden o fuori dallo schermo i telefoni possono mettere
// in pausa il video muto (risparmio), e tornando a guardarlo ripartiva da nero (12 dicembre 2026). Lo usa anche il
// televisore della sala poker (tv-sala.js).
export function parcheggia(el) {
  el.style.visibility = '';
  el.style.opacity = '0';
  el.style.transform = 'matrix(0.01,0,0,0.01,0,0)';
}

export function buildFilm(kit) {
  const { aperture, app, camera, host, projection, screenMesh, setProjector, standby, useFilm } = kit;
  // Keep direct sound in stereo; short, asymmetric reflections widen the room.
  function cinemaMix(video) {
    if (!kit.audioContext || kit.mediaNodes.length) return;
    const ctx = kit.audioContext;
    const source = ctx.createMediaElementSource(video),
      bass = ctx.createBiquadFilter(),
      limiter = ctx.createDynamicsCompressor();
    // volume del film come regolatore di Web Audio: su iPhone il volume dell'elemento video resta sempre al massimo
    kit.cinemaGain = ctx.createGain();
    kit.cinemaGain.gain.value = THREE.MathUtils.clamp(kit.heard, 0, 1);
    video.volume = 1;
    bass.type = 'lowshelf';
    bass.frequency.value = 145;
    bass.gain.value = 3;
    limiter.threshold.value = -9;
    limiter.ratio.value = 5;
    source.connect(kit.cinemaGain);
    kit.cinemaGain.connect(bass);
    bass.connect(limiter);
    limiter.connect(ctx.destination);
    kit.mediaNodes.push(source, kit.cinemaGain, bass, limiter);
    for (const [seconds, pan, level] of [
      [0.023, -0.83, 0.18],
      [0.037, 0.84, 0.15],
      [0.067, -0.4, 0.07]
    ]) {
      const delay = ctx.createDelay(0.1),
        gain = ctx.createGain(),
        speaker = ctx.createStereoPanner();
      delay.delayTime.value = seconds;
      gain.gain.value = level;
      speaker.pan.value = pan;
      bass.connect(delay);
      delay.connect(gain);
      gain.connect(speaker);
      speaker.connect(limiter);
      kit.mediaNodes.push(delay, gain, speaker);
    }
  }
  let filmPlayer = null; // il lettore del cinema nel riquadro (cinema/lettore.js), se c'è
  function stopProjection() {
    kit.mixEligible = false;
    kit.disposeYT?.();
    kit.disposeYT = null;
    kit.yt = null;
    kit.mediaNodes.forEach(node => node.disconnect());
    kit.mediaNodes = [];
    projection.style.zIndex = '';
    kit.lastYT = -1;
    kit.previewKey = '';
    screenMesh.material = standby;
    projection.hidden = true;
    setProjector(false);
    kit.hls?.destroy();
    kit.hls = null;
    if (kit.previewVideo) {
      kit.previewVideo.pause();
      kit.previewVideo.srcObject = null;
      kit.previewVideo.removeAttribute('src');
      kit.previewVideo.load();
      kit.previewVideo = null;
    }
    filmPlayer?.stop();
    filmPlayer = null;
    projection.replaceChildren();
  }
  let currentProgram = null,
    playbackVersion = '';
  function syncTransport(force = false) {
    const p = currentProgram;
    if (!p) return;
    const play = p.playback;
    const version = JSON.stringify([play?.playing, play?.seek, play?.playRevision, play?.updated]);
    if (!force && playbackVersion === version) return;
    const seconds =
      (play?.position || 0) +
      (play?.playing && play.updated ? Math.max(0, (Date.now() - play.updated) / 1000) : 0);
    if (kit.yt) {
      if (play && !p.live && Math.abs((kit.yt.getCurrentTime?.() || 0) - seconds) > 0.8)
        kit.yt.seekTo(seconds, true);
      if (play?.playing === false) kit.yt.pauseVideo();
      else kit.yt.playVideo();
    } else if (kit.previewVideo?.readyState >= 2) {
      const v = kit.previewVideo;
      // i canali TV in HLS sono dirette anche se il cinema non li segna «live» (lo fa solo per YouTube): saltare alla
      // posizione della sala li portava in fondo alla diretta, senza riserva, e il film si inceppava
      const live = p.live || filmPlayer?.live();
      if (play && !live && Math.abs(v.currentTime - seconds) > 0.8 && Number.isFinite(v.duration))
        v.currentTime = Math.min(seconds, v.duration);
      if (play?.playing === false) v.pause();
      else if (v.paused)
        v.play().catch(() => {
          if (v === kit.previewVideo) {
            v.muted = true;
            v.play().catch(() => {});
          }
        });
    } else return;
    playbackVersion = version;
  }
  function quietProjection() {
    kit.heard = 0;
    kit.audibleZone = false;
    if (kit.previewVideo) {
      kit.previewVideo.volume = 0;
      kit.previewVideo.muted = true;
    }
    if (kit.yt) {
      kit.yt.setVolume(0);
      kit.yt.mute();
      kit.lastYT = 0;
    }
  }
  let clubInRange = false,
    arcadeInRange = false;
  let projectionReady = '',
    asleep = false,
    vicino = false;
  // Il film del cinema gira in tutta la Lobby 3D aperta con l'app in primo piano, anche per l'ologramma della sala
  // giochi; lontano dal cinema (vicino, deciso da lobby3d.js: entro 5 m dalla porta, oltre 7 lontano) i canali passano
  // alla qualità più bassa (cinema/lettore.js, qualita). Scelta del proprietario, 17 dicembre 2026: prima (1.1.23) il
  // film si fermava lontano dal cinema per i circa 1,2 GB l'ora misurati sull'app vera, ma così si spegneva l'ologramma.
  // Fuori dalla sala si sente solo dove si sentiva prima (quietProjection, audibleZone).
  function filmWanted() {
    return kit.active && !document.hidden && !asleep;
  }
  function playProjection(data) {
    if (!filmWanted()) data = null;
    const share = data?.screenId;
    const stream = app.clubStream?.(share ? data : null); // data è già null se il film non serve (filmWanted)
    const p = share ? (stream ? { live: true, share, stream } : null) : data?.projection;
    const play = p?.playback;
    currentProgram = p;
    const key = p ? JSON.stringify([data.id, p.share, p.url, p.youtube]) : '';
    if (key === kit.previewKey && (!stream || kit.previewVideo?.srcObject === stream)) {
      syncTransport();
      return;
    }
    playbackVersion = '';
    stopProjection();
    if (!key) return;
    kit.previewKey = key;
    const ready = () => {
      if (kit.previewKey === key) {
        projection.hidden = false;
        screenMesh.material = aperture;
        screenMesh.renderOrder = 5;
        projectionReady = key;
        setProjector(true);
        useFilm(kit.previewVideo);
      }
    };
    if (p.youtube && /^[\w-]{11}$/.test(p.youtube)) {
      kit.disposeYT = embedYouTube(projection, p.youtube, {
        ready(player) {
          kit.yt = player;
          const frame = projection.querySelector('iframe');
          if (frame) frame.style.cssText = 'width:100%;height:100%;border:0';
          ready();
          player.setVolume(Math.round(kit.heard * 100));
          if (kit.soundEnabled && kit.audibleZone) player.unMute();
          else player.mute();
          syncTransport(true);
        },
        state() {},
        blocked() {
          if (!kit.soundEnabled) return;
          kit.soundEnabled = false;
          kit.yt?.mute();
          if (currentProgram?.playback?.playing !== false) kit.yt?.playVideo();
        },
        error() {
          screenMesh.material = standby;
        }
      });
      return;
    }
    // il video del film: la Lobby ne regola volume, muto, pausa e posizione e ne legge le immagini (proiettore, locandina)
    const setup = v => {
      kit.previewVideo = v;
      v.volume = kit.heard;
      v.muted = !(kit.soundEnabled && kit.audibleZone);
      v.playsInline = true;
      v.autoplay = play?.playing !== false;
      v.onloadeddata = () => {
        if (v === kit.previewVideo) {
          ready();
          syncTransport(true);
        }
      };
    };
    if (stream) {
      const v = document.createElement('video');
      v.style.cssText = 'width:100%;height:100%;object-fit:contain';
      projection.append(v);
      setup(v);
      v.srcObject = stream;
      return;
    }
    // Canali e video da un indirizzo: il lettore della pagina del cinema (cinema/lettore.html, stesso codice di
    // cinema.js) in un riquadro sullo schermo, come YouTube (scelta del proprietario, 5 dicembre 2026; prima la Lobby
    // aveva un lettore suo, col suono passato per Web Audio). Alcuni canali TV mandano pezzi di audio rovinati che
    // fermano qualunque lettore: se il lettore si arrende, dopo mezzo secondo il film si riapre da capo (previewKey
    // vuota). Prima 3 secondi: con pezzi rovinati anche a pochi secondi l'uno dall'altro il nero durava troppo.
    let restarting = false;
    const restart = why => {
      if (restarting || kit.previewKey !== key) return;
      restarting = true;
      console.warn('[Cinema] film riaperto da capo:', why);
      setTimeout(() => {
        if (kit.previewKey === key) kit.previewKey = '';
      }, 500);
    };
    const frame = document.createElement('iframe');
    frame.src = new URL('../cinema/lettore.html', import.meta.url).href;
    frame.allow = 'autoplay';
    frame.title = 'Film del cinema';
    frame.style.cssText = 'width:100%;height:100%;border:0;pointer-events:none;background:#000';
    frame.onload = () => {
      if (kit.previewKey !== key) return;
      const lettore = frame.contentWindow?.binottolandLettore;
      if (!lettore) return restart('lettore non caricato');
      filmPlayer = lettore;
      setup(lettore.video);
      lettore.qualita?.(!vicino);
      lettore.play(p.url, { autoplay: play?.playing !== false, failed: restart });
    };
    projection.append(frame);
  }
  const mediaTransform = new THREE.Matrix4(),
    pixelPlane = new THREE.Matrix4(),
    viewport = new THREE.Matrix4();
  function alignProjection() {
    if (projection.hidden) return;
    // in sala giochi il film gira per l'ologramma: il riquadro dello schermo del cinema non si vede (sarebbe sopra i muri)
    if (!clubInRange) return parcheggia(projection);
    const w = host.clientWidth / 2,
      h = host.clientHeight / 2;
    screenMesh.getWorldPosition(kit.tmp);
    kit.tmp.project(camera);
    // schermo alle spalle: il film continua (si sente) ma non si vede da nessuna parte (niente riquadro piccolo)
    if (kit.tmp.z > 1 || kit.tmp.z < -1) return parcheggia(projection);
    projection.style.opacity = '';
    pixelPlane.set(
      SCREEN_W / 960,
      0,
      0,
      -SCREEN_W / 2,
      0,
      -SCREEN_H / 540,
      0,
      SCREEN_H / 2,
      0,
      0,
      1,
      0,
      0,
      0,
      0,
      1
    );
    viewport.set(w, 0, 0, w, 0, -h, 0, h, 0, 0, 1, 0, 0, 0, 0, 1);
    camera.updateMatrixWorld();
    screenMesh.updateMatrixWorld();
    mediaTransform
      .copy(viewport)
      .multiply(camera.projectionMatrix)
      .multiply(camera.matrixWorldInverse)
      .multiply(screenMesh.matrixWorld)
      .multiply(pixelPlane);
    projection.style.transform = 'matrix3d(' + mediaTransform.elements.join(',') + ')';
  }

  return {
    alignProjection,
    cinemaMix,
    playProjection,
    quietProjection,
    syncTransport,
    get asleep() {
      return asleep;
    },
    set asleep(v) {
      asleep = v;
    },
    get clubInRange() {
      return clubInRange;
    },
    set clubInRange(v) {
      clubInRange = v;
    },
    get vicino() {
      return vicino;
    },
    set vicino(v) {
      if (v !== vicino) filmPlayer?.qualita?.(!v);
      vicino = v;
    },
    get arcadeInRange() {
      return arcadeInRange;
    },
    set arcadeInRange(v) {
      arcadeInRange = v;
    },
    get projectionReady() {
      return projectionReady;
    },
    set projectionReady(v) {
      projectionReady = v;
    }
  };
}
