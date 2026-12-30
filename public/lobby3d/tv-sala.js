// Televisore sopra il caminetto della sala poker (docs/poker.md, «Televisore»): il canale scelto dal tablet tra i
// preferiti del cinema, uguale per tutti nella sala; volume di ognuno, separato da quello del cinema (come la musica
// della sala). Come lo schermo della sala cinema (proiezione.js, film.js): il lettore della pagina del cinema
// (cinema/lettore.html) sta in un riquadro DIETRO la scena 3D, messo in prospettiva sullo schermo del televisore, e lo
// schermo «buca» la scena (materiale che scrive trasparente), così chi passa davanti lo copre davvero. Spento, lo schermo
// mostra il quadro della mano di poker. Il canale si carica solo dentro la sala.
import * as THREE from 'three';
import { parcheggia } from './film.js?v=b2fd2e2b91';

const W = 1.6,
  H = 0.9; // schermo del televisore (blender/sala_poker_arredi.py, TV)
const VOLUME_KEY = 'sala-poker-tv-volume';

export function creaTv({ schermo, volumeDaCursore }) {
  const quadro = schermo.material;
  const buco = new THREE.MeshBasicMaterial({
    color: 0x000000,
    transparent: true,
    opacity: 0,
    blending: THREE.NoBlending,
    depthWrite: false
  });
  const riquadro = document.createElement('div');
  riquadro.style.cssText =
    'position:absolute;left:0;top:0;width:960px;height:540px;background:black;overflow:hidden;transform-origin:0 0;pointer-events:none';
  riquadro.hidden = true;
  let host = null,
    lettore = null,
    frame = null,
    canale = null, // quello che suona adesso: { nome, url }
    tentativi = [], // quando il canale si è fermato (per non riprovare all'infinito)
    rinunciato = null, // indirizzo del canale lasciato stare
    volume = Number(localStorage.getItem(VOLUME_KEY) ?? 40);
  if (!Number.isFinite(volume)) volume = 40;

  function ferma() {
    lettore?.stop();
    frame?.remove();
    frame = lettore = null;
    canale = null;
    riquadro.hidden = true;
    schermo.material = quadro;
  }
  function suona(c) {
    ferma();
    canale = c;
    frame = document.createElement('iframe');
    frame.src = new URL('../cinema/lettore.html', import.meta.url).href;
    frame.allow = 'autoplay';
    frame.title = 'Televisore della sala poker';
    frame.style.cssText = 'width:100%;height:100%;border:0;pointer-events:none;background:#000';
    const questo = frame;
    // se il canale si ferma (pezzi di audio rovinati, come al cinema) si riapre da capo dopo mezzo secondo; dopo 3
    // tentativi in un minuto si lascia stare (canale spento o irraggiungibile): torna il quadro finché non si cambia
    const riparti = () =>
      setTimeout(() => {
        if (canale !== c || frame !== questo) return;
        const ora = Date.now();
        tentativi = tentativi.filter(t => ora - t < 60000);
        tentativi.push(ora);
        if (tentativi.length > 3) {
          ferma();
          rinunciato = c.url;
          return;
        }
        suona(c);
      }, 500);
    frame.onload = () => {
      if (frame !== questo) return;
      lettore = frame.contentWindow?.binottolandLettore || null;
      if (!lettore) return;
      lettore.video.muted = false;
      lettore.play(c.url, { autoplay: true, failed: riparti });
    };
    riquadro.append(frame);
    riquadro.hidden = false;
    schermo.material = buco;
  }

  const mondo = new THREE.Matrix4(),
    pixel = new THREE.Matrix4().set(W / 960, 0, 0, -W / 2, 0, -H / 540, 0, H / 2, 0, 0, 1, 0, 0, 0, 0, 1),
    vista = new THREE.Matrix4(),
    centro = new THREE.Vector3();
  function allinea(camera) {
    if (!host || riquadro.hidden) return;
    schermo.updateMatrixWorld();
    schermo.getWorldPosition(centro);
    // schermo alle spalle: il riquadro non si vede, ma il canale continua (parcheggia, film.js)
    if (centro.clone().project(camera).z > 1) return parcheggia(riquadro);
    riquadro.style.opacity = '';
    const w = host.clientWidth / 2,
      h = host.clientHeight / 2;
    vista.set(w, 0, 0, w, 0, -h, 0, h, 0, 0, 1, 0, 0, 0, 0, 1);
    camera.updateMatrixWorld();
    // la faccia davanti dello schermo (1 mm davanti al centro della lastra)
    mondo.copy(schermo.matrixWorld).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.0012));
    const m = vista
      .multiply(camera.projectionMatrix)
      .multiply(camera.matrixWorldInverse)
      .multiply(mondo)
      .multiply(pixel);
    riquadro.style.transform = 'matrix3d(' + m.elements.join(',') + ')';
  }

  // allineato anche nel momento in cui lo schermo si disegna, con la telecamera già al suo posto per questo
  // fotogramma: allineato prima (update), il video restava indietro di un fotogramma e camminando «scivolava» un poco
  // sullo schermo (12 dicembre 2026, il proprietario). Solo con la telecamera di chi guarda (non specchi né foto a 360°).
  const primaSchermo = schermo.onBeforeRender;
  schermo.onBeforeRender = function (r, s, cam, ...resto) {
    primaSchermo?.call(this, r, s, cam, ...resto);
    if (!cam.parent?.isCubeCamera && !cam.userData.specchio && !r.getRenderTarget()?.isWebGLCubeRenderTarget)
      allinea(cam);
  };

  return {
    ferma, // la Lobby non disegna più: il canale tace (al prossimo passo riparte)
    // ogni passo: tv (canale dello stato comune o null), qui (dentro la sala), quanto (0-1 dentro), camera e host
    update(tv, qui, quanto, camera, contenitore) {
      if (contenitore && host !== contenitore) {
        host = contenitore;
        host.prepend(riquadro);
      }
      const vuole = qui && tv && !document.hidden ? tv : null;
      // canale cambiato, spento o uscendo dalla sala: si riprova da capo
      if (!vuole || vuole.url !== rinunciato) {
        rinunciato = null;
        if (!vuole) tentativi = [];
      }
      if (!vuole && canale) ferma();
      else if (vuole && vuole.url !== rinunciato && (!canale || canale.url !== vuole.url)) suona(vuole);
      if (lettore?.video) lettore.video.volume = Math.max(0, Math.min(1, volumeDaCursore(volume) * quanto));
      if (camera) allinea(camera);
    },
    volume: () => volume,
    acceso: () => !!canale && !riquadro.hidden, // un canale sullo schermo (per la luce del televisore)
    setVolume(v) {
      volume = v;
      localStorage.setItem(VOLUME_KEY, String(v));
    }
  };
}
