import { createCat } from './gatto.js?v=f06766f927';
import * as THREE from 'three';
import { soundAllowed } from '../sound-pref.js?v=b00ce87801';
import { SCREEN_Y, CINEMA_END } from './costanti.js?v=ad27530f7e';
import { GT_AT, FLIPPER_AT } from './flipper3d.js?v=cf67aae423';

export function buildCat(kit) {
  const { app, pinball, salaGiochi, scene, spots, tableFootball } = kit;
  // Birzebugia, il gatto dell'atrio (gatto.js, docs/gatto.md): stesso programma per tutti, le carezze passano dalla posa
  const cat = createCat(scene, {
    audio: () => kit.audioContext,
    soundOk: () => kit.soundEnabled && soundAllowed()
  });
  spots.push(cat.spot);
  let catPets = 0,
    catGuide = false;
  // la guida della gatta: tra chi è nel club con la 3D (in giro o seduto), l'id più piccolo. Decide cosa fa la gatta
  // e lo manda agli altri nella sua posa («bbg»); se esce, la guida passa al prossimo da dove l'ha lasciata.
  const catBall = new THREE.Vector3();
  function catTick(dt) {
    const myId = String(app.me?.()?.id ?? '');
    // chi è seduto (divani, poltrone del cinema, sedie): la gatta ci va accanto o in braccio
    const seatOf = p =>
      p?.station === 'seat' && Number.isFinite(p.x) ? { x: p.x, z: p.z, y: p.y || 0, yaw: p.yaw || 0 } : null;
    const people = [{ id: myId, x: kit.pos.x, z: kit.pos.z, seat: seatOf(kit.localPose) }];
    let guideId = myId,
      remote = null;
    const sights = [];
    // giochi in uso (scelta del proprietario, analisi Fable G8): la gatta non ci sale e, se c'è già, scende
    const busy = [];
    // il flipper è lungo 1,7 m nel verso in cui guarda (ry): di lato o di fronte, il riquadro si gira con lui
    const flipperBusy = gt => {
      const at = gt ? GT_AT : FLIPPER_AT,
        [long, wide] = gt ? [0.85, 0.55] : [0.8, 0.45],
        side = Math.abs(Math.sin(at.ry)) > 0.5;
      busy.push({ x: at.x, z: at.z, hx: side ? long : wide, hz: side ? wide : long });
    };
    const BALILLA_BOX = { x: -11.16, z: -1.67, hx: 0.6, hz: 0.85 }; // girato di 90 gradi (BALILLA_AT di balilla.js)
    const AIRHOCKEY_BOX = { x: -14.86, z: -0.42, hx: 1.08, hz: 0.58 }; // AH di macchinette.js
    const PINGPONG_BOX = { x: -14.84, z: -3.28, hx: 1.4, hz: 0.8 }; // PP di macchinette.js
    if (pinball.active) flipperBusy(salaGiochi.pinballKind === 'gt');
    // ping pong: si gioca nel telefono, anche da soli; la gatta non sale sul tavolo mentre io ci gioco (la mia posa dice
    // la macchina che sto usando: «use» di macchinette.js)
    if (/^pingpong-/.test(kit.localPose?.use?.m || '')) busy.push(PINGPONG_BOX);
    if (tableFootball.seat) busy.push(BALILLA_BOX);
    for (const user of app.peers?.() || []) {
      const id = String(user.id),
        cp = user.clubPose,
        c = kit.peers.get(user.id);
      if (id === myId || !cp || !c) continue;
      if (cp.station === 'flipper' || cp.station === 'flipper-gt') {
        sights.push({ ...(cp.station === 'flipper' ? FLIPPER_AT : GT_AT), y: 1.0, what: 'flipper' });
        flipperBusy(cp.station === 'flipper-gt');
      }
      if (cp.station === 'balilla') busy.push(BALILLA_BOX);
      // air hockey: qualcuno gioca (posa «use» del posto, club-machines.js), la gatta non sale sul tavolo
      if (/^airhockey-/.test(cp.use?.m || '')) busy.push(AIRHOCKEY_BOX);
      if (/^pingpong-/.test(cp.use?.m || '')) busy.push(PINGPONG_BOX);
      if (cp.station !== 'walk' && cp.station !== 'seat') continue;
      people.push({ id, x: c.root.position.x, z: c.root.position.z, seat: seatOf(cp) });
      if (id < guideId) guideId = id;
    }
    // cose che si muovono e che la gatta guarda: lo schermo del cinema col film, il flipper, la pallina del balilla
    if (app.projection?.())
      sights.push({
        x: Math.sin(kit.t * 0.7) * 2.2,
        y: SCREEN_Y + Math.sin(kit.t * 1.3) * 0.7,
        z: CINEMA_END - 0.1,
        what: 'schermo'
      });
    if (pinball.active)
      sights.push({ ...(salaGiochi.pinballKind === 'gt' ? GT_AT : FLIPPER_AT), y: 1.0, what: 'flipper' });
    if (tableFootball.ballAt?.(catBall)) {
      sights.push({ x: catBall.x, y: catBall.y, z: catBall.z, what: 'balilla' });
      busy.push(BALILLA_BOX);
    }
    // chi guida lo decide il server (lobby-hub.js, catPick: resta chi guida già, poi il più piccolo con la mappa
    // pronta); il suo ultimo stato serve alla guida nuova per ripartire da lì. Senza la risposta del server (server
    // vecchio) vale ancora l'id più piccolo tra chi si vede
    const info = app.catInfo?.();
    if (info) guideId = info.g ?? '';
    if (guideId !== myId)
      remote = (app.peers?.() || []).find(u => String(u.id) === guideId)?.clubPose?.bbg || null;
    catGuide = guideId === myId && cat.ready();
    cat.update(dt, { people, me: kit.pos, guide: catGuide, remote, sights, busy, last: info?.s || null });
  }
  // chiamarla (tasto «Chiama» o C): chi guida decide subito, gli altri mandano il contatore e decide la guida
  let catCalls = 0;
  function callCat() {
    if (catGuide) cat.call(String(app.me?.()?.id ?? ''), kit.pos);
    else catCalls++;
  }
  // il gatto non si colpisce e non si prende: si può solo accarezzare (la reazione la sceglie gatto.js)
  // chi guida reagisce subito; gli altri mandano il contatore delle carezze e la guida reagisce per loro
  function petCat() {
    if (catGuide) cat.pet(String(app.me?.()?.id ?? ''), kit.pos);
    else catPets++;
  }

  return {
    callCat,
    cat,
    catTick,
    petCat,
    get catCalls() {
      return catCalls;
    },
    set catCalls(v) {
      catCalls = v;
    },
    get catGuide() {
      return catGuide;
    },
    set catGuide(v) {
      catGuide = v;
    },
    get catPets() {
      return catPets;
    },
    set catPets(v) {
      catPets = v;
    }
  };
}
