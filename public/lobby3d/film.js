import * as THREE from 'three';
import { embedYouTube } from '../cinema/youtube.js?v=c237aa9fc5';
import { hlsRecovery, nativeHls } from '../cinema/media.js?v=688003b16c';
import { SCREEN_W, SCREEN_H } from './costanti.js?v=ad27530f7e';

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
      const live = p.live || kit.hls?.latestLevelDetails?.live;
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
  let clubInRange = false;
  let projectionReady = '',
    filmAwayAt = 0,
    asleep = false;
  // Il film si scarica e si decodifica solo in sala cinema o davanti alla porta (clubInRange), con la 3D aperta e
  // l'app in primo piano; uscendo resta 3 secondi (per non ripartire da capo sulla soglia) e poi si ferma e si libera.
  // Prima girava ovunque nella Lobby, già durante lo splash, e con l'app nascosta era solo azzittito.
  function filmWanted() {
    if (!kit.active || document.hidden || asleep) {
      filmAwayAt = 0;
      return false;
    }
    if (clubInRange) {
      filmAwayAt = 0;
      return true;
    }
    if (!kit.previewKey) return false;
    const now = performance.now();
    if (!filmAwayAt) filmAwayAt = now;
    return now - filmAwayAt < 3000;
  }
  function playProjection(data) {
    if (!filmWanted()) data = null;
    const share = data?.screenId;
    const stream = app.clubStream?.(share && kit.active && clubInRange && !document.hidden ? data : null);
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
    const v = document.createElement('video');
    kit.previewVideo = v;
    v.volume = kit.heard;
    v.muted = !(kit.soundEnabled && kit.audibleZone);
    v.playsInline = true;
    v.autoplay = play?.playing !== false;
    v.style.cssText = 'width:100%;height:100%;object-fit:contain';
    projection.append(v);
    v.onloadeddata = () => {
      if (v === kit.previewVideo) {
        ready();
        syncTransport(true);
      }
    };
    if (stream) {
      v.srcObject = stream;
      return;
    }
    const canMix = () => {
      kit.mixEligible = true;
      try {
        if (kit.audioContext?.state === 'running') cinemaMix(v);
      } catch {}
    };
    if (new URL(p.url, location.href).origin === location.origin) canMix();
    if (/\.m3u8?(?:[?#]|$)/i.test(p.url) && !nativeHls(v)) {
      // stesso lettore della pagina del cinema; se hls.js non c'è, il lettore del browser (se sa leggere HLS)
      const plain = () => {
        if (kit.previewVideo === v && v.canPlayType('application/vnd.apple.mpegurl')) v.src = p.url;
      };
      Promise.resolve(window.binottolandClubRadio?.loadHls())
        .then(Hls => {
          if (kit.previewVideo !== v) return;
          if (!Hls?.isSupported()) return plain();
          canMix();
          kit.hls = new Hls({ liveSyncDurationCount: 3, backBufferLength: 20 });
          hlsRecovery(kit.hls, () => {
            if (kit.previewVideo === v) screenMesh.material = standby;
          });
          kit.hls.loadSource(p.url);
          kit.hls.attachMedia(v);
        })
        .catch(plain);
    } else v.src = p.url;
  }
  const mediaTransform = new THREE.Matrix4(),
    pixelPlane = new THREE.Matrix4(),
    viewport = new THREE.Matrix4();
  function alignProjection() {
    if (projection.hidden) return;
    const w = host.clientWidth / 2,
      h = host.clientHeight / 2;
    screenMesh.getWorldPosition(kit.tmp);
    kit.tmp.project(camera);
    // schermo alle spalle: il film continua (si sente) ma non si vede da nessuna parte (niente riquadro piccolo)
    const behind = kit.tmp.z > 1 || kit.tmp.z < -1;
    projection.style.visibility = behind ? 'hidden' : '';
    if (behind) return;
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
    get projectionReady() {
      return projectionReady;
    },
    set projectionReady(v) {
      projectionReady = v;
    }
  };
}
