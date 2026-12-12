import { readLook } from '../appearance.js?v=44261e149e';
import { cuoriMiei } from './quadri-memoria.js?v=7b47aad8c0';

export function buildPose(kit) {
  const { cam, cat, cinemaFloor, heldPose, me, pinball, porte, pos, salaGiochi, stools, tableFootball } = kit;
  function currentPose() {
    if (kit.parked) return kit.parked;
    if (!kit.active) return null;
    if (tableFootball.seat) return tableFootball.seat;
    if (pinball.active)
      return { station: salaGiochi.pinballKind === 'gt' ? 'flipper-gt' : 'flipper', slot: pinball.slot() };
    if (
      kit.monitor &&
      kit.pongAnchor &&
      Math.hypot(pos.x - kit.pongAnchor.x, pos.z - kit.pongAnchor.z) < 0.24
    )
      return { station: 'pong', slot: kit.pongAnchor.slot || 0 };
    // seduti a un cabinato di Binotto GT: gli altri ti vedono sul sedile con le mani sul volante (persone.js, posti)
    // (col «🔗 Link» premuto anche link: 1, gt-cabinato.js)
    if (kit.seating?.station && Number.isInteger(kit.seating.posto))
      return {
        station: kit.seating.station,
        slot: kit.seating.posto,
        ...(kit.seating.linkOn ? { link: 1 } : {})
      };
    // seduto al cinema: gli altri ti vedono seduto sul tuo posto del divano, con la testa che guarda dove guardi
    if (kit.seating) {
      const r = v => Math.round(v * 20) / 20;
      let look = cam.yaw - Math.PI;
      look = Math.atan2(Math.sin(look), Math.cos(look));
      const yaw = kit.seating.seat ? kit.seating.yaw : Math.PI;
      look = cam.yaw - yaw;
      look = Math.atan2(Math.sin(look), Math.cos(look));
      return {
        station: 'seat',
        x: r(pos.x),
        z: r(pos.z),
        // altezza della seduta vera (movimento.js, altezzaSeduta): gli altri ti vedono seduto sopra, non dentro
        y:
          Math.round((me.sedutaY ?? cinemaFloor(pos.x, pos.z) + (stools[kit.seating.stool]?.y ?? 0)) * 1000) /
          1000,
        yaw: r(yaw),
        look: r(look),
        pitch: r(cam.pitch),
        ...heldPose()
      };
    }
    // in giro per il club: posizione e direzione (arrotondate), così gli altri ti vedono camminare
    const r = v => Math.round(v * 20) / 20;
    return {
      station: 'walk',
      x: r(pos.x),
      z: r(pos.z),
      yaw: Math.round(kit.heading * 20) / 20,
      ...(Math.abs(me.lookYaw || 0) > 0.05 ? { look: r(me.lookYaw) } : {}),
      ...(kit.crouching ? { crouch: 1 } : {}),
      ...(kit.guarding ? { guard: 1 } : {}),
      ...(kit.punchCount ? { punch: kit.punchCount } : {}),
      ...(kit.jumpCount ? { jump: kit.jumpCount } : {}),
      // giri di cuori mandati a William e Nike (contatore): gli altri li vedono salire dai quadri (quadri-memoria.js)
      ...(cuoriMiei.n ? { cuori: cuoriMiei.n } : {}),
      ...(porte.myUnlock ? { zc: porte.coinN } : {}),
      ...(kit.t - porte.lunaMine < 8 ? { lb: porte.lunaN } : {}),
      ...(kit.lastHit ? { hit: kit.lastHit } : {}),
      ...heldPose()
    };
  }
  function descriptor() {
    const pose = currentPose();
    if (!pose) return null;
    const look = readLook();
    return {
      ...pose,
      ...(kit.catGuide ? { bbg: cat.netState() } : {}),
      ...(kit.catCalls ? { chiama: kit.catCalls } : {}),
      ...(kit.catPets ? { cat: kit.catPets } : {}),
      ...(cat.ready() ? { gm: 1 } : {}),
      shirt: look.shirt,
      shorts: look.shorts,
      accent: look.accent,
      hair: look.hair,
      skin: look.skin,
      accessori: look.accessori,
      capi: look.capi
    };
  }
  return { currentPose, descriptor };
}
