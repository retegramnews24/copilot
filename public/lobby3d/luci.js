// Luci per stanza della Lobby 3D (prima in lobby3d.js; docs/pulizia-codice.md, tappa 14.14).
import * as THREE from 'three';
import { inZone } from './corridor.js?v=d11fffe7f8';
import { inLuna } from './lunapark-door.js?v=cb774dc49b';
import { inSecurity } from './security-room.js?v=a498de6ad0';
import { livelloGrafica } from './grafica.js?v=922e751318';

export function createLights({ scene, renderer, camera, isDestroyed }) {
  let onlyRoom = livelloGrafica() === 'bassa';
  // Niente controllo degli errori dei programmi grafici (docs/finiture-lobby.md, «Primo disegno»): al primo uso di
  // ogni programma three.js chiedeva il registro degli errori alla scheda video e la pagina restava ferma finché
  // quella non aveva finito di prepararlo (primo disegno della Lobby da 240 a 40 ms su un computer, di più sul
  // telefono). Per cercare un errore in un programma si apre la Lobby con «?shader» nell'indirizzo.
  renderer.debug.checkShaderErrors = /[?&]shader/.test(location.search);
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
  let litRoom = '';
  // l'elenco si rifà quando arrivano i modelli: le luci dei flipper nascono dopo e prima restavano accese ovunque
  function collectLights() {
    roomLights.length = 0;
    mainLight.clear();
    const at = new THREE.Vector3();
    scene.traverse(o => {
      if (o.isLight && !o.isHemisphereLight) {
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
    const keep = litRoom;
    litRoom = '';
    if (keep) lightRoom(keep);
  }
  collectLights();
  function lightRoom(where) {
    if (where === litRoom) return;
    litRoom = where;
    // nella sala poker anche le luci dell'atrio si spengono: passano attraverso i muri e lì il buio deve essere buio
    // (luci spente, camino spento e tende chiuse = tutto nero, scelta del proprietario)
    for (const { light, room } of roomLights)
      light.visible =
        room === where ||
        (room === 'Lobby' && where !== 'Sala poker') ||
        (where === 'Lobby' && !onlyRoom && mainLight.get(room) === light);
  }
  let lightsReady = false;
  // cambio di grafica dalle Impostazioni: luci rifatte e combinazioni da preparare di nuovo (lo fa show() in lobby3d.js)
  function setOnlyRoom(on) {
    if (on === onlyRoom) return;
    onlyRoom = on;
    const keep = litRoom;
    litRoom = '';
    if (keep) lightRoom(keep);
    lightsReady = false;
  }
  async function prepareLights() {
    if (isDestroyed()) return;
    collectLights();
    if (lightsReady || !renderer.compileAsync) return;
    lightsReady = true;
    const keep = litRoom;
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
      lightRoom(room);
      nascosti.length = 0;
      scene.traverse(o => {
        if (!o.visible && !o.isLight) nascosti.push(o);
      });
      for (const o of nascosti) o.visible = true;
      const done = renderer.compileAsync(scene, camera);
      for (const o of nascosti) o.visible = false;
      lightRoom(keep);
      try {
        await done;
      } catch (e) {
        /* si compila al primo passaggio */
      }
    }
    // le immagini salgono sulla scheda video solo al primo disegno: si mandano tutte adesso, sotto lo splash, così
    // entrando per la prima volta in sala giochi, sala poker o biliardo la Lobby non si ferma (prima 0,3-0,8 s)
    const immagini = new Set();
    scene.traverse(o => {
      for (const m of [].concat(o.material || []))
        for (const v of Object.values(m)) if (v?.isTexture && !v.isVideoTexture) immagini.add(v);
    });
    for (const tx of immagini) {
      if (isDestroyed()) return;
      try {
        renderer.initTexture(tx);
      } catch (e) {
        /* si carica al primo disegno */
      }
    }
    // i disegni fuori dallo schermo (la foto dei riflessi della sala poker: userData.prepara, sala-poker.js) usano
    // altri programmi grafici, che compileAsync non prepara: si fanno una volta adesso, con le luci della loro sala
    const prepara = [];
    scene.traverse(o => {
      if (o.userData?.prepara) prepara.push(o.userData.prepara);
    });
    for (const p of prepara) {
      if (isDestroyed()) return;
      lightRoom(p.room);
      try {
        p.fn(renderer);
      } catch (e) {
        /* si fa al primo ingresso */
      }
      lightRoom(keep);
    }
  }
  return {
    roomOf,
    collectLights,
    lightRoom,
    prepareLights,
    setOnlyRoom,
    roomLights,
    get litRoom() {
      return litRoom;
    }
  };
}
