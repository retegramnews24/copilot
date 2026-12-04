import { COURSE_VERSION, makeCourse, ground } from '../../public/moto-trial/physics.js';

import { CAMPAIGN_LENGTH } from '../../public/moto-trial/courses.js';
import { userOf, json } from '../core/worker-shared.js';
import { MSG } from '../../public/messages.js';
import { SalaDalVivo } from './sala-dal-vivo.js';

const boundsFor = course => {
  const xs = course.tiers.flatMap(tier => tier.points.map(p => p.x));
  return { min: Math.min(...xs), max: Math.max(...xs), bottom: course.bottom };
};
const campaigns = new Map(
  [6, 7, COURSE_VERSION].map(version => [
    version,
    Array.from({ length: CAMPAIGN_LENGTH }, (_, i) => {
      const course = makeCourse(i + 1, version);
      return { course, bounds: boundsFor(course) };
    })
  ])
);
const LIMIT = 8;
export const MIN_STAGE = 5000; // un circuito non si finisce in meno di 5 secondi
// Corsa multiplayer (scelte del proprietario, docs/moto-trial.md): su ogni circuito punti in ordine d'arrivo; quando
// il primo pilota finisce il 10° circuito la serie è chiusa e chi ha più punti vince il premio in gettoni.
export const POINTS = [10, 8, 6, 5, 4, 3, 2, 1];
// classifica della serie: punti, poi più primi posti, poi più secondi e così via
export function standings(arrivals = {}) {
  const rows = new Map();
  for (const list of Object.values(arrivals))
    list.forEach(({ id, name }, place) => {
      const row = rows.get(id) ?? { id, name, points: 0, places: Array(LIMIT).fill(0) };
      row.name = name || row.name;
      row.points += POINTS[place] ?? 0;
      if (place < LIMIT) row.places[place]++;
      rows.set(id, row);
    });
  const cmp = (a, b) => b.points - a.points || a.places.reduce((d, n, i) => d || b.places[i] - n, 0);
  const sorted = [...rows.values()].sort(cmp);
  sorted.forEach((row, i) => {
    row.place = i && !cmp(sorted[i - 1], row) ? sorted[i - 1].place : i + 1;
  });
  return sorted;
}
const modes = new Set(['ready', 'ride', 'paused', 'crash', 'offCourse', 'finish']);

function readPose(packet, bounds) {
  const { x, y, angle, vx, facing, lean, roll, leftSpring = 0, rightSpring = 0, mode } = packet;
  if (
    ![x, y, angle, vx, lean, roll, leftSpring, rightSpring].every(Number.isFinite) ||
    !modes.has(mode) ||
    x < bounds.min - 60 ||
    x > bounds.max + 60 ||
    y < -70 ||
    y > bounds.bottom + 1 ||
    Math.abs(angle) > 4 ||
    Math.abs(vx) > 13.4 ||
    Math.abs(lean) > 1 ||
    Math.abs(roll) > 7 ||
    leftSpring < 0 ||
    leftSpring > 0.26 ||
    rightSpring < 0 ||
    rightSpring > 0.26 ||
    (facing !== -1 && facing !== 1)
  )
    return null;
  return { x, y, angle, vx, facing, lean, roll, leftSpring, rightSpring, mode };
}

// La sala sulla base comune delle sale dal vivo (sala-dal-vivo.js): qui la serie, i circuiti e le posizioni
export class MotoTrialRoom extends SalaDalVivo {
  constructor(ctx, env) {
    super(ctx, env, { tag: 'moto-trial', label: 'Moto Trial' });
  }

  players() {
    return this.connections().map(({ member: { id, name, color, pose, stage, complete } }) => ({
      id,
      name,
      color,
      pose,
      stage,
      complete
    }));
  }

  state(room) {
    const table = standings(room.arrivals).map(({ id, name, points, place }) => ({
      id,
      name,
      points,
      place
    }));
    return {
      room: room.room,
      number: room.number,
      seed: room.seed,
      courseVersion: room.courseVersion ?? 1,
      courseName: room.courseName,
      campaign: !!room.campaign,
      players: this.players(),
      standings: table,
      series: { done: !!room.series?.done, winners: room.series?.winners ?? [] }
    };
  }

  summary(room) {
    const players = this.players().map(({ id, name }) => ({ id, name }));
    return {
      room: room.room,
      number: room.number,
      game: 'moto-trial',
      phase: 'playing',
      players,
      online: players.length,
      courseName: room.courseName,
      capacity: LIMIT,
      expires: null,
      created: room.created,
      revision: room.revision
    };
  }

  broadcast(packet, except) {
    this.sendAll(packet, undefined, except);
  }

  fetch(req) {
    return this.ctx.blockConcurrencyWhile(async () => {
      const path = new URL(req.url).pathname;
      const user = userOf(req);
      if (!user?.player) return json({ error: MSG.login }, 401);
      let room = await this.ctx.storage.get('moto-trial');
      if (path === '/moto-trial/init' && req.method === 'POST' && !room) {
        const { room: id, number, seed } = await req.json(),
          course = makeCourse(seed);
        room = {
          room: id,
          number,
          seed,
          courseName: 'Campagna Moto Trial',
          courseVersion: COURSE_VERSION,
          campaign: true,
          created: Date.now(),
          revision: 0,
          bounds: boundsFor(course)
        };
        await this.ctx.storage.put('moto-trial', room);
        await this.emptyLater();
        return json({ state: this.state(room), summary: this.summary(room) });
      }
      if (!room) return json({ error: 'Questa corsa è terminata.' }, 404);
      if (path === '/moto-trial/state' && req.method === 'GET') return json({ state: this.state(room) });
      if (path !== '/moto-trial/ws' || req.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
        return json({ error: MSG.live }, 426);
      }
      const peers = this.connections(),
        previous = peers.find(({ member }) => member.id === user.player);
      if (!previous && peers.length >= LIMIT) return json({ error: 'Corsa al completo.' }, 409);
      const color =
        previous?.member.color ??
        Array.from({ length: LIMIT }, (_, i) => i).find(i => peers.every(({ member }) => member.color !== i));
      if (previous) this.replace(previous, 'Corsa aperta in un’altra finestra');
      const progress = room.campaign && (await this.ctx.storage.get('progress:' + user.player));
      const reply = this.accept({
        kind: 'moto-trial',
        expires: Number(req.headers.get('X-Session-Expires')),
        accessTag: req.headers.get('X-Access-Tag'),
        id: user.player,
        name: user.name.slice(0, 45),
        color,
        pose: previous?.member.pose ?? null,
        stage: room.campaign ? (progress?.stage ?? 1) : undefined,
        complete: !!progress?.complete,
        seq: 0,
        sentAt: 0,
        // piani passati e inizio del circuito restano con la persona: chi si ricollega a metà circuito non li perde
        // (analisi Fable, area 13, R7)
        stageAt: Number.isFinite(progress?.stageAt) ? progress.stageAt : Date.now(),
        tiers: Number.isInteger(progress?.tiers) ? progress.tiers : 0
      });
      this.broadcast({ type: 'state', state: this.state(room) });
      await this.ctx.storage.deleteAlarm();
      await this.updateLobby(room);
      return reply;
    });
  }

  async updateLobby(room) {
    room.revision++;
    await this.ctx.storage.put('moto-trial', room);
    await this.lobby('update', this.summary(room));
  }

  message(socket, message) {
    return this.ctx.blockConcurrencyWhile(async () => {
      if (typeof message !== 'string' || message.length > 420) return;
      const member = socket.deserializeAttachment(),
        now = Date.now();
      if (!member || member.closed || now - member.sentAt < 60) return;
      let packet;
      try {
        packet = JSON.parse(message);
      } catch {
        return;
      }
      if (packet?.type !== 'pose' || !Number.isSafeInteger(packet.seq) || packet.seq <= member.seq) return;
      this.room ??= await this.ctx.storage.get('moto-trial');
      if (!this.room) return;
      const campaign = this.room.campaign,
        stage = member.stage;
      if (campaign && (packet.courseId !== stage || member.complete)) return;
      const circuit = campaign ? campaigns.get(this.room.courseVersion)[stage - 1] : null;
      const pose = readPose(packet, circuit?.bounds ?? this.room.bounds);
      if (!pose) return;
      let progress,
        tiers = member.tiers || 0;
      if (campaign) {
        const { course } = circuit,
          last = course.tiers.at(-1);
        pose.courseId = stage;
        // i piani da cui è passato in questo circuito (analisi Fable, area 12, M7)
        if (Number.isInteger(packet.tier) && packet.tier >= 0 && packet.tier < course.tiers.length)
          tiers |= 1 << packet.tier;
        // i piani nuovi si salvano con il progresso della persona (pochi per circuito)
        if (tiers !== (member.tiers || 0))
          await this.ctx.storage.put('progress:' + member.id, {
            stage,
            complete: !!member.complete,
            stageAt: member.stageAt,
            tiers
          });
        if (pose.mode === 'finish') {
          const pastGate = (pose.x - course.finish) * last.direction;
          const finishY = ground(last, pose.x) ?? ground(last, course.finish);
          const nearGate =
            course.version >= 8 ? Math.abs(pastGate) < 0.5 : pastGate >= -0.001 && pastGate <= 6.4;
          if (packet.tier !== course.tiers.length - 1 || !nearGate || Math.abs(pose.y - finishY) > 3.05)
            return;
          // un traguardo vero: passato dai piani (uno si può saltare cadendo lungo) e almeno MIN_STAGE dall'inizio del
          // circuito (prima bastava un messaggio col punto giusto: dieci circuiti in un secondo)
          let seen = 0;
          for (let i = 0; i < course.tiers.length; i++) if (tiers & (1 << i)) seen++;
          if (seen < course.tiers.length - 1) {
            // il server lo dice (una volta per circuito): il telefono scrive «rifai il circuito» (R7)
            if (member.toldStage !== stage) {
              socket.serializeAttachment({ ...member, tiers, toldStage: stage });
              try {
                socket.send(JSON.stringify({ type: 'finish-no', courseId: stage }));
              } catch {}
            }
            return;
          }
          if (now - (member.stageAt || now) < MIN_STAGE) return;
          progress = {
            stage: Math.min(CAMPAIGN_LENGTH, stage + 1),
            complete: stage === CAMPAIGN_LENGTH,
            stageAt: now,
            tiers: 0
          };
          tiers = 0;
          await this.ctx.storage.put('progress:' + member.id, progress);
          await this.arrive(stage, member);
        }
      }
      // toldStage: si riparte a correre, al prossimo traguardo rifiutato il server lo ridice
      socket.serializeAttachment({
        ...member,
        ...progress,
        pose,
        seq: packet.seq,
        sentAt: now,
        tiers,
        toldStage: pose.mode === 'finish' ? member.toldStage : null
      });
      this.broadcast({ type: 'pose', id: member.id, pose }, socket);
      if (progress) this.broadcast({ type: 'state', state: this.state(this.room) });
    });
  }

  // traguardo di un circuito in una corsa multiplayer: l'ordine d'arrivo dà i punti; al primo che finisce il 10°
  // la serie si chiude e chi è primo in classifica vince il premio (solo se in serie c'erano almeno due piloti)
  async arrive(stage, member) {
    const room = (this.room = (await this.ctx.storage.get('moto-trial')) ?? this.room); // quella salvata: revisione giusta
    if (room.series?.done) return;
    const arrivals = (room.arrivals ??= {});
    const list = (arrivals[stage] ??= []);
    if (list.some(r => r.id === member.id)) return;
    list.push({ id: member.id, name: member.name });
    if (stage === CAMPAIGN_LENGTH) {
      const table = standings(arrivals);
      // premio solo se almeno due piloti hanno finito almeno metà dei circuiti (analisi Fable, area 12, M7)
      const done = id => Object.values(arrivals).filter(l => l.some(r => r.id === id)).length;
      const racers = table.filter(r => done(r.id) >= CAMPAIGN_LENGTH / 2).length;
      const winners =
        racers >= 2 ? table.filter(r => r.place === 1).map(({ id, name }) => ({ id, name })) : [];
      room.series = { done: true, winners };
      await this.ctx.storage.put('moto-trial', room);
      if (winners.length)
        await this.reportResult({
          key: room.room + ':moto-trial',
          game: 'moto-trial',
          mode: 'people',
          winners
        });
      return;
    }
    await this.ctx.storage.put('moto-trial', room);
  }

  close(socket) {
    return this.ctx.blockConcurrencyWhile(async () => {
      if (!this.markClosed(socket)) return;
      const room = await this.ctx.storage.get('moto-trial');
      if (!room) return;
      const state = this.state(room);
      this.broadcast({ type: 'state', state });
      if (!state.players.length) await this.emptyLater();
      await this.updateLobby(room);
    });
  }

  alarm() {
    return this.ctx.blockConcurrencyWhile(async () => {
      const room = await this.ctx.storage.get('moto-trial');
      if (await this.closeIfEmpty(room, room && this.summary(room))) await this.ctx.storage.deleteAll();
    });
  }
}
