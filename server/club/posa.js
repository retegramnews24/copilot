// Posa del club (Lobby 3D, Lunapark, gatta): il server tiene solo i campi che conosce, nei loro limiti, e scarta
// il resto (docs/pulizia-codice.md, tappa 14.10: prima stava dentro worker.js, webSocketMessage).
import { heldDrink, heldSnack, machineOrders } from './club-machines.js';

// Lunapark (analisi Fable, area 12, M10): le ore nella posa (partenze, tiro, pugno, chioschi, macchinine libere)
// valgono solo vicino ad adesso, da 10 minuti fa a tra un minuto; e ogni giostra ha i suoi posti: [cabine, posti]
export const nearNow = v => Number.isInteger(v) && v > Date.now() - 600000 && v < Date.now() + 60000;
// Birzebugia, la gatta del club: lo stato che manda il telefono guida (public/lobby3d/gatto.js): posizione,
// direzione, azione, velocità, contatori di miagolii e annusate, fusa
const catNumber = (v, lo, hi) =>
  Number.isFinite(v) ? Math.round(Math.max(lo, Math.min(hi, v)) * 100) / 100 : 0;
export const catState = c =>
  c && typeof c === 'object' && typeof c.c === 'string' && /^[a-z_]{1,20}$/.test(c.c)
    ? {
        x: catNumber(c.x, -30, 30),
        z: catNumber(c.z, -30, 30),
        y: catNumber(c.y, -1, 2),
        r: catNumber(c.r, -20, 20),
        c: c.c,
        v: catNumber(c.v, 0, 3),
        m: Number.isInteger(c.m) ? Math.max(0, c.m) % 1e9 : 0,
        a: Number.isInteger(c.a) ? Math.max(0, c.a) % 1e9 : 0,
        b: Number.isInteger(c.b) ? Math.max(0, c.b) % 1e9 : 0,
        ...(c.u === 1 || c.u === 2 ? { u: c.u } : {}),
        ...(c.p ? { p: 1 } : {})
      }
    : null;
export const RIDE_LIMITS = { ruota: [16, 8], calcinculo: [1, 24], montagne: [1, 8], autoscontri: [8, 1] };

// La posa pulita che vedono gli altri, o null.
// - closed: app nascosta (niente posa);
// - canGuideCat(): se chi manda può guidare la gatta (lo decide la Lobby, lobby-hub.js, catPick);
// - machineUse(pose): la macchinetta in uso, una persona alla volta (club-machines.js).
export function clubPose(pose, { closed, canGuideCat, machineUse }) {
  return !closed && pose && typeof pose.station === 'string' && /^[a-z0-9-]{1,48}$/.test(pose.station)
    ? {
        station: pose.station,
        slot: Number.isInteger(pose.slot) && pose.slot >= 0 && pose.slot < 5 ? pose.slot : 0,
        mode: pose.mode === 4 ? 4 : 2,
        pair: pose.pair === 0 ? 0 : 1,
        shirt: /^#[0-9a-f]{6}$/i.test(pose.shirt) ? pose.shirt : '#35618a',
        shorts: /^#[0-9a-f]{6}$/i.test(pose.shorts) ? pose.shorts : '#303745',
        // personaggio a blocchi della Lobby 3D: dettagli, capelli, pelle
        accent: /^#[0-9a-f]{6}$/i.test(pose.accent) ? pose.accent : '#d62828',
        hair: /^#[0-9a-f]{6}$/i.test(pose.hair) ? pose.hair : '#4a2a17',
        skin: /^#[0-9a-f]{6}$/i.test(pose.skin) ? pose.skin : '#d79a6b',
        // guardaroba: colore degli accessori e una cifra per categoria di capi (public/appearance.js, CAPI)
        accessori: /^#[0-9a-f]{6}$/i.test(pose.accessori) ? pose.accessori : '#1d1f23',
        capi: typeof pose.capi === 'string' && /^\d{8}$/.test(pose.capi) ? pose.capi : '00000000',
        // in giro per il club (station 'walk') o seduti al cinema ('seat'): posizione e direzione, arrotondate
        ...((pose.station === 'walk' || pose.station === 'seat') &&
        Number.isFinite(pose.x) &&
        Number.isFinite(pose.z)
          ? {
              x: Math.round(Math.max(-30, Math.min(30, pose.x)) * 20) / 20,
              z: Math.round(Math.max(-30, Math.min(30, pose.z)) * 20) / 20,
              yaw: Number.isFinite(pose.yaw) ? Math.round(pose.yaw * 20) / 20 : 0
            }
          : {}),
        // nel Lunapark (public/lunapark/): posizione nel parco, che è più grande del club
        ...(pose.station === 'lunapark' && Number.isFinite(pose.x) && Number.isFinite(pose.z)
          ? {
              x: Math.round(Math.max(-200, Math.min(200, pose.x)) * 20) / 20,
              z: Math.round(Math.max(-200, Math.min(200, pose.z)) * 20) / 20,
              yaw: Number.isFinite(pose.yaw) ? Math.round(pose.yaw * 20) / 20 : 0,
              // come nella Lobby: abbassato, salti fatti (contatore), testa, parata, colpi dati e a chi
              ...(pose.crouch ? { crouch: 1 } : {}),
              ...(Number.isInteger(pose.jump) && pose.jump > 0 ? { jump: pose.jump % 1e9 } : {}),
              ...(Number.isFinite(pose.look) && pose.look !== 0
                ? { look: Math.round(Math.max(-0.9, Math.min(0.9, pose.look)) * 20) / 20 }
                : {}),
              ...(pose.guard ? { guard: 1 } : {}),
              ...(Number.isInteger(pose.punch) && pose.punch > 0 ? { punch: pose.punch % 1e9 } : {}),
              ...(pose.hit &&
              typeof pose.hit.id === 'string' &&
              /^[\w:-]{1,64}$/.test(pose.hit.id) &&
              Number.isInteger(pose.hit.n)
                ? { hit: { id: pose.hit.id, n: pose.hit.n % 1e9, blocked: pose.hit.blocked === true } }
                : {}),
              // chioschi del cibo: al banco (e quando è pronto) o il cibo in mano coi morsi rimasti
              ...(typeof pose.banco === 'string' && /^[a-z]{1,16}$/.test(pose.banco) && nearNow(pose.pronto)
                ? { banco: pose.banco, pronto: pose.pronto }
                : {}),
              ...(typeof pose.cibo === 'string' && /^[a-z]{1,16}$/.test(pose.cibo)
                ? {
                    cibo: pose.cibo,
                    morsi: Number.isInteger(pose.morsi) && pose.morsi >= 0 && pose.morsi < 20 ? pose.morsi : 0
                  }
                : {}),
              // pugno forte: quando è sceso il pallone, quando è partito il colpo e la velocità del pugno
              ...(nearNow(pose.pgs) ? { pgs: pose.pgs } : {}),
              ...(nearNow(pose.pgc) ? { pgc: pose.pgc } : {}),
              ...(Number.isFinite(pose.pgv) && pose.pgv > 0 && pose.pgv < 20
                ? { pgv: Math.round(pose.pgv * 100) / 100 }
                : {}),
              // gusti del gelato (due cifre) e le volte che è venuto il freddo alla testa (contatore)
              ...(typeof pose.gusto === 'string' && /^[0-9]{1,3}$/.test(pose.gusto)
                ? { gusto: pose.gusto }
                : {}),
              ...(Number.isInteger(pose.brr) && pose.brr > 0 ? { brr: pose.brr % 1e9 } : {}),
              // su una giostra: quale (ride), in che cabina (cab, -1 = pagato e in fila), dove dentro la
              // cabina (cx, cz) e su che posto (seat, -1 = in piedi)
              ...(typeof pose.ride === 'string' && /^[a-z]{1,16}$/.test(pose.ride)
                ? {
                    ride: pose.ride,
                    // posti veri di ogni giostra (un numero che non c'è dava errore agli altri, M10)
                    cab:
                      Number.isInteger(pose.cab) &&
                      pose.cab >= -1 &&
                      pose.cab < (RIDE_LIMITS[pose.ride]?.[0] ?? 64)
                        ? pose.cab
                        : -1,
                    cx: Number.isFinite(pose.cx)
                      ? Math.round(Math.max(-5, Math.min(5, pose.cx)) * 50) / 50
                      : 0,
                    cz: Number.isFinite(pose.cz)
                      ? Math.round(Math.max(-5, Math.min(5, pose.cz)) * 50) / 50
                      : 0,
                    seat:
                      Number.isInteger(pose.seat) &&
                      pose.seat >= -1 &&
                      pose.seat < (RIDE_LIMITS[pose.ride]?.[1] ?? 32)
                        ? pose.seat
                        : -1,
                    // calcinculo: spinte date (contatore sp, al seggiolino spT) e la coda presa nel giro cd
                    ...(Number.isInteger(pose.sp) && pose.sp > 0 ? { sp: pose.sp % 1e9 } : {}),
                    ...(Number.isInteger(pose.spT) && pose.spT >= 0 && pose.spT < 32
                      ? { spT: pose.spT }
                      : {}),
                    ...(Number.isInteger(pose.cd) && pose.cd > 0 ? { cd: pose.cd } : {}),
                    // autoscontri: direzione e velocità della macchinina (per portarla avanti tra una posa
                    // e l'altra) e i punti del giro
                    ...(Number.isFinite(pose.cy) ? { cy: Math.round(pose.cy * 100) / 100 } : {}),
                    ...(Number.isFinite(pose.vx)
                      ? { vx: Math.round(Math.max(-8, Math.min(8, pose.vx)) * 20) / 20 }
                      : {}),
                    ...(Number.isFinite(pose.vz)
                      ? { vz: Math.round(Math.max(-8, Math.min(8, pose.vz)) * 20) / 20 }
                      : {}),
                    ...(Number.isInteger(pose.pt) && pose.pt >= 0 && pose.pt < 1e5 ? { pt: pose.pt } : {}),
                    // autoscontri: sceso a piedi durante il giro, la macchinina che resta sua
                    ...(Number.isInteger(pose.res) &&
                    pose.res >= 0 &&
                    pose.res < (RIDE_LIMITS[pose.ride]?.[0] ?? 64)
                      ? { res: pose.res }
                      : {}),
                    // macchinine libere spinte negli urti, calcolate da chi le ha toccate per ultimo:
                    // [numero, x, z, direzione, vx, vz, giro, ora in cui le ha prese]
                    // (dentro la pista, velocità fino a 10 m/s, l'ora vicina a adesso: M10)
                    ...(Array.isArray(pose.lib) &&
                    pose.lib.length <= 8 &&
                    pose.lib.every(
                      e =>
                        Array.isArray(e) &&
                        e.length === 8 &&
                        Number.isInteger(e[0]) &&
                        e[0] >= 0 &&
                        e[0] < 8 &&
                        e.every(v => Number.isFinite(v)) &&
                        Math.abs(e[1] + 36) <= 22 &&
                        Math.abs(e[2] - 30) <= 14 &&
                        Math.abs(e[4]) <= 10 &&
                        Math.abs(e[5]) <= 10 &&
                        Math.abs(e[6]) <= 20 &&
                        nearNow(Math.round(e[7]))
                    )
                      ? { lib: pose.lib.map(e => e.map(v => Math.round(v * 100) / 100)) }
                      : {}),
                    // tiro a segno: partita (ora d'inizio), tappi sparati e mira dell'ultimo [yaw, pitch]
                    ...(nearNow(pose.tg) ? { tg: pose.tg } : {}),
                    ...(Number.isInteger(pose.ts) && pose.ts >= 0 && pose.ts < 100 ? { ts: pose.ts } : {}),
                    ...(Array.isArray(pose.ta) &&
                    pose.ta.length === 2 &&
                    pose.ta.every(v => Number.isFinite(v) && Math.abs(v) < 2)
                      ? { ta: pose.ta.map(v => Math.round(v * 1000) / 1000) }
                      : {}),
                    // montagne russe: l'ora della partenza del treno (ms), la più vecchia vince
                    ...(nearNow(pose.dep) ? { dep: pose.dep } : {})
                  }
                : {})
            }
          : {}),
        // seduti: altezza del posto e dove guarda la testa
        ...(pose.station === 'seat'
          ? {
              y: Number.isFinite(pose.y) ? Math.round(Math.max(-1, Math.min(3, pose.y)) * 1000) / 1000 : 0,
              look: Number.isFinite(pose.look)
                ? Math.round(Math.max(-3.2, Math.min(3.2, pose.look)) * 20) / 20
                : 0,
              pitch: Number.isFinite(pose.pitch)
                ? Math.round(Math.max(-1.6, Math.min(1.6, pose.pitch)) * 20) / 20
                : 0
            }
          : {}),
        // seduti a un cabinato di Binotto GT mentre si corre: [x, z, giri, pista] dell'auto, per la pianta sugli
        // schermi dei cabinati (public/lobby3d/cabinati-gt.js; pista: indice in public/binotto-gt/circuiti.js)
        ...(pose.station === 'binotto-gt' &&
        Array.isArray(pose.gt) &&
        pose.gt.length === 4 &&
        pose.gt.every(Number.isFinite) &&
        Math.abs(pose.gt[0]) < 10000 &&
        Math.abs(pose.gt[1]) < 10000 &&
        Number.isInteger(pose.gt[3]) &&
        pose.gt[3] >= 0 &&
        pose.gt[3] < 100
          ? {
              gt: [
                Math.round(pose.gt[0]),
                Math.round(pose.gt[1]),
                Math.max(0, Math.min(99, Math.round(pose.gt[2]))),
                pose.gt[3]
              ]
            }
          : {}),
        // seduti a un cabinato di Binotto GT nelle viste di gioco: il visore 3D sugli occhi (public/lobby3d/visore.js)
        ...(pose.station === 'binotto-gt' && pose.vr === 1 ? { vr: 1 } : {}),
        // seduti a un cabinato di Binotto GT col «🔗 Link» premuto: pronti a correre con gli altri seduti (gt-cabinato.js)
        ...(pose.station === 'binotto-gt' && pose.link === 1 ? { link: 1 } : {}),
        // prodotto della macchinetta o del carrello in mano e la bibita nell'altra (club-machines.js)
        ...((pose.station === 'walk' || pose.station === 'seat') && heldSnack(pose.snack)
          ? { snack: heldSnack(pose.snack) }
          : {}),
        ...((pose.station === 'walk' || pose.station === 'seat') && heldDrink(pose.drink)
          ? { drink: heldDrink(pose.drink) }
          : {}),
        // la gatta del club, da chi la guida (in qualsiasi posto del club)
        // (solo da chi la guida adesso, deciso dal server: lobby-hub.js, catPick; analisi Fable G3)
        // (dopo una pausa del server la guida non si sa ancora: si tiene, così catPick la ritrova)
        ...(catState(pose.bbg) && canGuideCat() ? { bbg: catState(pose.bbg) } : {}),
        // la mappa della gatta è pronta su questo telefono: può guidarla (la guida la sceglie lobby-hub.js)
        ...(pose.gm === 1 ? { gm: 1 } : {}),
        // chiamate alla gatta (contatore): chi la guida la fa venire, o no
        ...(Number.isInteger(pose.chiama) && pose.chiama > 0 ? { chiama: pose.chiama % 1e9 } : {}),
        // carezze alla gatta (contatore), in giro o seduti: chi la guida reagisce per chi l'ha accarezzata
        // (prima passava solo in giro e da seduti non succedeva niente: analisi Fable, G6)
        ...(Number.isInteger(pose.cat) && pose.cat > 0 ? { cat: pose.cat % 1e9 } : {}),
        // ordini lasciati alle macchinette (finiscono di preparare, chiunque può ritirare)
        ...((pose.station === 'walk' || pose.station === 'seat') && machineOrders(pose.orders)
          ? { orders: machineOrders(pose.orders) }
          : {}),
        // macchinetta in uso: una persona alla volta, gli altri vedono quello che fa
        ...(() => {
          const use = machineUse(pose);
          return use ? { use } : {};
        })(),
        // azioni solo visive mentre si cammina: abbassato, in parata, colpi dati e a chi (niente salute)
        ...(pose.station === 'walk'
          ? {
              ...(Number.isFinite(pose.look) && pose.look !== 0
                ? { look: Math.round(Math.max(-0.9, Math.min(0.9, pose.look)) * 20) / 20 }
                : {}),
              ...(pose.crouch ? { crouch: 1 } : {}),
              ...(pose.guard ? { guard: 1 } : {}),
              ...(Number.isInteger(pose.punch) && pose.punch > 0 ? { punch: pose.punch % 1e9 } : {}),
              // salti fatti (contatore): chi guarda fa saltare il personaggio a ogni numero nuovo
              ...(Number.isInteger(pose.jump) && pose.jump > 0 ? { jump: pose.jump % 1e9 } : {}),
              // giri di cuori mandati ai quadri di William e Nike (contatore): tutti vedono i cuori salire
              ...(Number.isInteger(pose.cuori) && pose.cuori > 0 ? { cuori: pose.cuori % 1e9 } : {}),
              // gettone messo nella gettoniera della Zona (contatore, c'è finché la porta è aperta per lui)
              ...(Number.isInteger(pose.zc) && pose.zc > 0 ? { zc: pose.zc % 1e9 } : {}),
              // pulsante della porta del Lunapark premuto (contatore, per 8 s): gli amici vedono la porta aprirsi
              // (prima non passava: analisi Fable, area 12, M12)
              ...(Number.isInteger(pose.lb) && pose.lb > 0 ? { lb: pose.lb % 1e9 } : {}),
              ...(pose.hit &&
              typeof pose.hit.id === 'string' &&
              /^[\w:-]{1,64}$/.test(pose.hit.id) &&
              Number.isInteger(pose.hit.n)
                ? { hit: { id: pose.hit.id, n: pose.hit.n % 1e9, blocked: pose.hit.blocked === true } }
                : {})
            }
          : {})
      }
    : null;
}
