# Studio della fisica degli autoscontri (docs/lunapark.md, «Autoscontri»): simula 8 macchinine guidate sulla piastra
# e mette il moto come animazione su copie delle macchinine (raccolta `studio_autoscontri`, non si esporta), così in
# Blender si vede come si muovono e come rimbalzano. Stampa i valori misurati (velocità, urti, accelerazioni).
# Uso in Blender: exec(open(r"...\blender\autoscontri_studio.py", encoding='utf-8').read())
# Coordinate di Blender: piastra x -56..-16, y -42..-18 (40 x 24 m); macchinine con il davanti verso -Y del modello.
import bpy
import math
import random

random.seed(5)

# ---------- valori (fonti in docs/lunapark.md) ----------
M_CAR = 220.0  # macchinina vuota, kg
M_RIDER = 75.0
M = M_CAR + M_RIDER
L, W = 1.95, 1.25  # paraurti compreso
IZ = M * (L * L + W * W) / 12
G = 9.81
F_MAX = 300.0  # spinta del motore da fermo (N): circa 1 m/s² di accelerazione
V_MOT = 3.4  # velocità a cui il motore non spinge più (m/s): in pratica si arriva a ~2,4 m/s (8-9 km/h)
CRR = 0.03  # resistenza al rotolamento
MU_LAT = 0.35  # aderenza laterale delle ruote (gomma dura su acciaio: si slitta e si gira su se stessi)
C_LAT = 2500.0  # rigidezza laterale delle ruote (N per m/s di slittamento)
X_FRONT, X_REAR = 0.55, -0.55  # ruota motrice davanti, ruote dietro (m dal centro, verso il davanti)
R_CIRC = 0.62  # il paraurti come due cerchi
C_OFF = 0.355
K_BUMP = 60000.0  # rigidezza del paraurti di gomma (N/m): urto di circa 0,15 s
E_BUMP = 0.65  # coefficiente di restituzione (gomma a bassa velocità)
MU_BUMP = 0.5  # attrito tra i paraurti (fa girare le macchinine colpite di striscio)
X0, X1, Y0, Y1 = -56.0, -16.0, -42.0, -18.0
DT = 1 / 1000
T_ON, T_OFF, T_END = 2.0, 36.0, 40.0
FPS = 24

zeta = -math.log(E_BUMP) / math.sqrt(math.pi ** 2 + math.log(E_BUMP) ** 2)


class Car:
    def __init__(s, i, o):
        s.i, s.o = i, o
        s.x, s.y = o.location.x, o.location.y
        s.th = o.rotation_euler.z  # davanti = (sin th, -cos th)
        s.vx = s.vy = s.w = 0.0
        s.target = None
        s.t_retarget = 0.0
        s.reverse = 0.0
        s.stuck = 0.0
        s.ax = s.ay = 0.0
        s.peak = 0.0
        s.vmax = 0.0
        s.keys = []

    def fwd(s):
        return math.sin(s.th), -math.cos(s.th)

    def circles(s):
        fx, fy = s.fwd()
        return [(s.x + fx * C_OFF, s.y + fy * C_OFF), (s.x - fx * C_OFF, s.y - fy * C_OFF)]


cars = [Car(i, bpy.data.objects[f'autoscontri_auto_{i}']) for i in range(1, 9)]
hits = []  # urti: tempo, macchine, velocità di avvicinamento, Δv, durata, picco, dove


def drive(c, t, F, Tq):
    """Pilota: insegue un'altra macchinina (di lato o da dietro) o gira libero; se si incastra va indietro."""
    if t < T_ON or t > T_OFF:
        return 0.0, 0.0
    if t > c.t_retarget or c.target is None:
        c.t_retarget = t + 3 + random.random() * 5
        c.target = random.choice([o for o in cars if o is not c]) if random.random() < 0.65 else (random.uniform(X0 + 3, X1 - 3), random.uniform(Y0 + 3, Y1 - 3))
    if isinstance(c.target, Car):
        o = c.target
        ofx, ofy = o.fwd()
        tx, ty = o.x - ofx * 0.6 + o.vx * 0.6, o.y - ofy * 0.6 + o.vy * 0.6  # un po' dietro e dove sarà
    else:
        tx, ty = c.target
    fx, fy = c.fwd()
    want = math.atan2(tx - c.x, -(ty - c.y))
    d = (want - c.th + math.pi) % (2 * math.pi) - math.pi
    speed = math.hypot(c.vx, c.vy)
    # incastrato: spinge ma non si muove -> retromarcia
    c.stuck = c.stuck + DT if speed < 0.15 and c.reverse <= 0 else 0
    if c.stuck > 1.2:
        c.reverse, c.stuck = 1.0 + random.random(), 0
    if c.reverse > 0:
        c.reverse -= DT
        return -0.8, -d * 0.5
    return 1.0, max(-1.4, min(1.4, d * 1.5))  # gas, angolo della ruota motrice (rad)


def step(t):
    for c in cars:
        c.fx_ = c.fy_ = c.tq_ = 0.0
    # motore e ruote
    for c in cars:
        gas, delta = drive(c, t, 0, 0)
        fx, fy = c.fwd()
        lx, ly = -fy, fx  # sinistra
        vfwd = c.vx * fx + c.vy * fy
        # ruota motrice davanti, girata di delta
        wx, wy = fx * math.cos(delta) + lx * math.sin(delta), fy * math.cos(delta) + ly * math.sin(delta)
        vwheel = c.vx * wx + c.vy * wy
        drive_f = gas * F_MAX * max(0.0, 1 - abs(vwheel) / V_MOT) if gas else 0.0
        for xa, nx, ny, fdrive in ((X_FRONT, wx, wy, drive_f), (X_REAR, fx, fy, 0.0)):
            # velocità del punto della ruota
            px, py = fx * xa, fy * xa
            pvx, pvy = c.vx - c.w * py, c.vy + c.w * px
            # laterale: slittamento limitato dall'attrito
            lnx, lny = -ny, nx
            vl = pvx * lnx + pvy * lny
            N = M * G / 2
            flat = max(-MU_LAT * N, min(MU_LAT * N, -C_LAT * vl))
            # rotolamento
            vn = pvx * nx + pvy * ny
            froll = -CRR * N * math.tanh(vn / 0.05)
            fxw = lnx * flat + nx * (froll + fdrive)
            fyw = lny * flat + ny * (froll + fdrive)
            c.fx_ += fxw
            c.fy_ += fyw
            c.tq_ += px * fyw - py * fxw
    # urti tra paraurti (molla e smorzatore, con attrito)
    for a in range(8):
        A = cars[a]
        for b in range(a + 1, 8):
            B = cars[b]
            if abs(A.x - B.x) > 2.6 or abs(A.y - B.y) > 2.6:
                continue
            for (ax, ay) in A.circles():
                for (bx, by) in B.circles():
                    dx, dy = bx - ax, by - ay
                    dist = math.hypot(dx, dy)
                    pen = 2 * R_CIRC - dist
                    if pen <= 0 or dist < 1e-6:
                        continue
                    nx, ny = dx / dist, dy / dist
                    cx, cy = ax + nx * R_CIRC, ay + ny * R_CIRC  # punto di contatto
                    rax, ray, rbx, rby = cx - A.x, cy - A.y, cx - B.x, cy - B.y
                    va = (A.vx - A.w * ray, A.vy + A.w * rax)
                    vb = (B.vx - B.w * rby, B.vy + B.w * rbx)
                    rvx, rvy = vb[0] - va[0], vb[1] - va[1]
                    vn = rvx * nx + rvy * ny
                    mr = M / 2
                    c_d = 2 * zeta * math.sqrt(K_BUMP * mr)
                    fn = max(0.0, K_BUMP * pen - c_d * vn)
                    tx, ty = -ny, nx
                    vt = rvx * tx + rvy * ty
                    ft = max(-MU_BUMP * fn, min(MU_BUMP * fn, -2000 * vt))
                    Fx, Fy = nx * fn + tx * ft, ny * fn + ty * ft  # su B
                    B.fx_ += Fx; B.fy_ += Fy; B.tq_ += rbx * Fy - rby * Fx
                    A.fx_ -= Fx; A.fy_ -= Fy; A.tq_ -= rax * Fy - ray * Fx
                    key = (a, b)
                    h = live.get(key)
                    if h is None:
                        # dove ha preso B e dove ha preso A (davanti, dietro, fianco), rispetto a ciascuna
                        def side(C, px, py):
                            fx, fy = C.fwd()
                            u, v = (px - C.x) * fx + (py - C.y) * fy, (px - C.x) * -fy + (py - C.y) * fx
                            return 'davanti' if u > 0.5 else 'dietro' if u < -0.5 else 'fianco'
                        h = live[key] = {'t0': t, 'vclose': -vn, 'va0': (A.vx, A.vy), 'vb0': (B.vx, B.vy), 'peak': 0, 'dove': (side(A, cx, cy), side(B, cx, cy)), 'cars': (A.i, B.i)}
                    h['last'] = t
                    h['peak'] = max(h['peak'], fn / M)
    # bordo di gomma della piastra
    for c in cars:
        for (px, py) in c.circles():
            for (pen, nx, ny) in ((X0 + R_CIRC - px, 1, 0), (px - (X1 - R_CIRC), -1, 0), (Y0 + R_CIRC - py, 0, 1), (py - (Y1 - R_CIRC), 0, -1)):
                if pen <= 0:
                    continue
                rx, ry = px - nx * R_CIRC - c.x, py - ny * R_CIRC - c.y
                vx, vy = c.vx - c.w * ry, c.vy + c.w * rx
                vn = vx * nx + vy * ny
                c_d = 2 * zeta * math.sqrt(K_BUMP * M)
                fn = max(0.0, K_BUMP * pen - c_d * vn)
                c.fx_ += nx * fn; c.fy_ += ny * fn; c.tq_ += rx * ny * fn - ry * nx * fn
    # integrazione
    for c in cars:
        ax, ay = c.fx_ / M, c.fy_ / M
        c.vx += ax * DT; c.vy += ay * DT
        c.w += c.tq_ / IZ * DT
        c.x += c.vx * DT; c.y += c.vy * DT; c.th += c.w * DT
        c.ax, c.ay = ax, ay
        c.peak = max(c.peak, math.hypot(ax, ay))
        c.vmax = max(c.vmax, math.hypot(c.vx, c.vy))
    # urti finiti
    for key, h in list(live.items()):
        if t - h['last'] > 0.02:
            A, B = cars[key[0]], cars[key[1]]
            dva = math.hypot(A.vx - h['va0'][0], A.vy - h['va0'][1])
            dvb = math.hypot(B.vx - h['vb0'][0], B.vy - h['vb0'][1])
            if h['vclose'] > 0.3:
                hits.append(dict(t=h['t0'], cars=h['cars'], vclose=h['vclose'], dv=(dva, dvb), dur=h['last'] - h['t0'], peak=h['peak'] / G, dove=h['dove']))
            del live[key]


live = {}
n = int(T_END / DT)
every = int(1 / FPS / DT)
speeds = []
for k in range(n + 1):
    t = k * DT
    step(t)
    if k % every == 0:
        for c in cars:
            fx, fy = c.fwd()
            along = c.ax * fx + c.ay * fy
            lat = c.ax * -fy + c.ay * fx
            c.keys.append((c.x, c.y, c.th, along, lat))
            if T_ON + 3 < t < T_OFF:
                speeds.append(math.hypot(c.vx, c.vy))

# ---------- animazione su copie ----------
coll = bpy.data.collections.get('studio_autoscontri')
if coll:
    for o in list(coll.objects):
        bpy.data.objects.remove(o)
else:
    coll = bpy.data.collections.new('studio_autoscontri')
    bpy.context.scene.collection.children.link(coll)
for c in cars:
    o = c.o.copy()
    o.name = f'studio_auto_{c.i}'
    o.animation_data_clear()
    coll.objects.link(o)
    for ch in c.o.children:
        d = ch.copy()
        d.parent = o
        coll.objects.link(d)
    c.o.hide_set(True)
    for ch in c.o.children:
        ch.hide_set(True)
    # lo scossone: la macchinina si inclina un poco con le accelerazioni (0,5° per m/s², filtrato)
    pt = rl = 0.0
    for f, (x, y, th, along, lat) in enumerate(c.keys):
        pt += (max(-25, min(25, along)) * 0.0087 - pt) * 0.5
        rl += (max(-25, min(25, lat)) * 0.0087 - rl) * 0.5
        o.location = (x, y, 0.3)
        o.rotation_euler = (-pt, rl, th)
        o.keyframe_insert('location', frame=f)
        o.keyframe_insert('rotation_euler', frame=f)

# ---------- valori ----------
speeds.sort()
print('velocità in pista: media %.2f m/s (%.1f km/h), 90%% sotto %.2f m/s, massima %.2f m/s (%.1f km/h)' % (
    sum(speeds) / len(speeds), sum(speeds) / len(speeds) * 3.6, speeds[int(len(speeds) * 0.9)], max(c.vmax for c in cars), max(c.vmax for c in cars) * 3.6))
print('urti: %d in %.0f s' % (len(hits), T_OFF - T_ON))
big = sorted(hits, key=lambda h: -h['peak'])
for h in big[:12]:
    print('  t %5.1f  macchine %s  avvicinamento %.2f m/s  Δv %.2f / %.2f m/s  durata %.2f s  picco %.1f g  colpo: %s' % (
        h['t'], h['cars'], h['vclose'], h['dv'][0], h['dv'][1], h['dur'], h['peak'], h['dove']))
if hits:
    print('media: avvicinamento %.2f m/s, durata %.2f s, picco %.2f g, Δv %.2f m/s' % (
        sum(h['vclose'] for h in hits) / len(hits), sum(h['dur'] for h in hits) / len(hits),
        sum(h['peak'] for h in hits) / len(hits), sum(max(h['dv']) for h in hits) / len(hits)))
print('frame 0-%d a %d fps: premi Play in Blender (le macchinine vere sono nascoste, le copie stanno in studio_autoscontri)' % (len(cars[0].keys) - 1, FPS))
