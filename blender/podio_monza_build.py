# Oggetti tipici delle piste (docs/oggetti-piste.md): il podio sospeso di Monza.
#   blender -b --factory-startup --python blender/podio_monza_build.py
# Scrive blender/podio-monza.blend. Pista verso -Y, box verso +Y, terra a z = 0, metri; origine ai piedi della colonna,
# che sta nel muretto. Il fondale guarda lungo il rettilineo (verso -X, un po' girato verso la pista), come quello vero.
import math
import os
import sys

import bpy
from mathutils import Matrix, Vector

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
from kart_attrezzi import Pezzo, luce_e_camera, materiale, pulisci, raccolta, scritta  # noqa: E402

PIANO = 6.0  # altezza del pavimento
R_PIANO, R_ANELLO, R_RINGHIERA = 5.55, 5.95, 5.75
Z_ANELLO = PIANO - 0.42
X_PASS, MEZZA_PASS, Y_BOX = -1.2, 0.95, 17.0  # la passerella e la parete dei box
GIRO = math.radians(-65)  # il fondale rispetto alla pista

pulisci()
PODIO = raccolta('Podio di Monza')
FISSO = raccolta('Struttura', PODIO)
FESTA = raccolta('Allestimento gran premio', PODIO)
ACCIAIO = materiale('podio_acciaio', '#7d868d', 0.42, 0.55)
SCURO = materiale('podio_sotto', '#3b4147', 0.6, 0.3)
LAMIERA = materiale('podio_pavimento', '#565b60', 0.85)
CAVI = materiale('podio_cavi', '#c3c9cd', 0.3, 0.8)
SOTTO_VOLTA = materiale('podio_sotto_volta', '#6f757b', 0.55, 0.2)
NERO = materiale('podio_nero', '#17191c', 0.5)
BIANCO = materiale('podio_bianco', '#eef0f1', 0.45)
ARGENTO = materiale('podio_argento', '#b9bfc4', 0.35, 0.5)
GRIGIO1 = materiale('podio_scacchi_chiari', '#8b9096', 0.6)
GRIGIO2 = materiale('podio_scacchi_scuri', '#5e646b', 0.6)
VERDE = materiale('podio_verde', '#0f6a3c', 0.55)
ROSSO = materiale('podio_rosso', '#b3141f', 0.4)
BLU = materiale('podio_blu', '#1b2f6b', 0.5)
GIALLO = materiale('podio_giallo', '#f6cf2f', 0.5)
OLANDA = materiale('podio_blu_olanda', '#23479c', 0.5)
VERDE_IT = materiale('podio_verde_bandiera', '#0c8f46', 0.55)
FOGLIE = materiale('podio_foglie', '#3c6b35', 0.9)
G = Matrix.Rotation(GIRO, 4, 'Z')


def tondo(r, a, z=0.0):
    return Vector((r * math.cos(a), r * math.sin(a), z))


def nel_varco(a, r=R_RINGHIERA, agio=0.1):  # dove la passerella entra nel disco la ringhiera si apre
    p = tondo(r, a)
    return p.y > 0 and abs(p.x - X_PASS) < MEZZA_PASS + agio


def sul_palco(p):  # da coordinate del fondale (davanti verso -y) a quelle della pista
    p.v = [G @ v for v in p.v]
    return p


# ---------------------------------------------------------------- A. colonna, disco e anello
c = Pezzo()
c.tornio([(0, 0.95), (0.1, 0.95), (0.1, 0.5), (PIANO - 1.35, 0.5), (PIANO - 0.95, 0.72), (PIANO - 0.3, 0.72)], ACCIAIO,
         asse='z', lati=28)
for k in range(12):
    a = 2 * math.pi * k / 12
    c.tornio([(0.1, 0.045), (0.19, 0.045)], CAVI, tondo(0.75, a), 'z', 6)
    c.scatola(tondo(0.62, a, 0.3), (0.26, 0.03, 0.4), ACCIAIO, Matrix.Rotation(a, 3, 'Z'))
c.oggetto('colonna', FISSO)

d = Pezzo()
d.tornio([(PIANO - 0.1, 0.01), (PIANO - 0.1, R_PIANO), (PIANO, R_PIANO), (PIANO, 0.01)], LAMIERA, asse='z', lati=72,
         chiuso=False)
d.tornio([(PIANO - 0.24, R_PIANO - 0.02), (PIANO - 0.24, R_PIANO + 0.05), (PIANO + 0.03, R_PIANO + 0.05),
          (PIANO + 0.03, R_PIANO - 0.02)], ACCIAIO, asse='z', lati=72, chiuso=False)
RAGGI = 16
for k in range(RAGGI):  # travi a doppia T che si assottigliano verso il bordo
    a = 2 * math.pi * k / RAGGI
    t, n = tondo(1, a), tondo(1, a + math.pi / 2)
    for z0, z1, mezzo in ((-0.86, -0.82, 0.09), (-0.82, -0.14, 0.012), (-0.14, -0.1, 0.09)):
        V = []
        for r, su in ((0.6, 0.0), (R_PIANO - 0.03, 0.56)):
            for z in (z0, z1):
                zz = z if z > -0.5 else z + su
                V += [t * r - n * mezzo + Vector((0, 0, PIANO + zz)), t * r + n * mezzo + Vector((0, 0, PIANO + zz))]
        d.aggiungi(V, [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]], SCURO)
for r, z in ((2.2, PIANO - 0.33), (3.9, PIANO - 0.24)):  # cerchi di mezzo
    d.tubo([tondo(r, 2 * math.pi * k / 48, z) for k in range(48)], 0.055, SCURO, 6, chiuso=True)
d.oggetto('disco', FISSO)

a = Pezzo()
a.tubo([tondo(R_ANELLO, 2 * math.pi * k / 96, Z_ANELLO) for k in range(96)], 0.2, ACCIAIO, 14, chiuso=True)
for k in range(8):  # giunti flangiati e mensole che lo reggono
    g = 2 * math.pi * (k + 0.5) / 8
    a.tubo([tondo(R_ANELLO, g - 0.012, Z_ANELLO), tondo(R_ANELLO, g + 0.012, Z_ANELLO)], 0.255, ACCIAIO, 14)
for k in range(RAGGI * 2):
    g = math.pi * k / RAGGI
    a.tubo([tondo(R_PIANO - 0.12, g, PIANO - 0.2), tondo(R_ANELLO, g, Z_ANELLO)], 0.045, ACCIAIO, 6)
a.oggetto('anello', FISSO)


# ---------------------------------------------------------------- B. ringhiere: montanti piegati in fuori, cavi, corrimano
def ringhiera(p, punti, fuori, chiuso=False, passo=1):
    alti = (0.3, 0.52, 0.74, 0.96)
    for q, n in list(zip(punti, fuori))[::passo]:
        lato = Vector((-n.y, n.x, 0))
        V = []
        for z, sp, prof in ((-0.3, 0.02, 0.07), (0.55, 0.02, 0.055), (1.16, 0.02, 0.03)):
            o = q + n * (0.12 * max(z, 0) ** 2) + Vector((0, 0, z))
            V += [o - lato * sp - n * prof, o + lato * sp - n * prof, o + lato * sp + n * prof, o - lato * sp + n * prof]
        p.aggiungi(V, [[j + k, j + (k + 1) % 4, j + 4 + (k + 1) % 4, j + 4 + k] for j in (0, 4) for k in range(4)]
                   + [[3, 2, 1, 0], [8, 9, 10, 11]], ACCIAIO)
    for z in alti:
        p.tubo([q + n * (0.12 * z * z) + Vector((0, 0, z)) for q, n in zip(punti, fuori)], 0.009, CAVI, 4)
    p.tubo([q + n * 0.16 + Vector((0, 0, 1.17)) for q, n in zip(punti, fuori)], 0.03, CAVI, 8)


r = Pezzo()
N = 120
angoli = [math.pi / 2 + 2 * math.pi * k / N for k in range(N)]
liberi = [not nel_varco(x) for x in angoli]
i0 = next(k for k in range(N) if liberi[k] and not liberi[k - 1])
arco = [angoli[(i0 + k) % N] for k in range(sum(liberi))]
assert all(not nel_varco(x) for x in arco), 'ringhiera davanti alla passerella'
ringhiera(r, [tondo(R_RINGHIERA, x, PIANO) for x in arco], [tondo(1, x) for x in arco], passo=4)
r.oggetto('ringhiera', FISSO, liscio=30)

# ---------------------------------------------------------------- C. passerella sopra la corsia dei box
w = Pezzo()
y0 = math.sqrt(R_PIANO ** 2 - (abs(X_PASS) + MEZZA_PASS) ** 2)
w.scatola((X_PASS, (y0 + Y_BOX) / 2, PIANO - 0.06), (MEZZA_PASS * 2, Y_BOX - y0, 0.1), LAMIERA)
for s in (-1, 1):
    x = X_PASS + s * MEZZA_PASS
    w.tubo([(x, R_ANELLO - 0.5, Z_ANELLO), (x, Y_BOX, Z_ANELLO)], 0.17, ACCIAIO, 12)
    w.scatola((x, (y0 + Y_BOX) / 2, PIANO - 0.1), (0.06, Y_BOX - y0, 0.26), ACCIAIO)
    q = [Vector((x, 5.75 + 1.02 * k, PIANO)) for k in range(12)]
    ringhiera(w, q, [Vector((s, 0, 0))] * 12)
    # striscione sul fianco
    w.scatola((x + s * 0.27, 12.0, PIANO + 0.56), (0.03, 8.4, 0.86), NERO)
    for g in range(4):
        y = 12.0 - s * (3.75 - g * 0.17)
        w.scatola((x + s * 0.29, y, PIANO + 0.56), (0.012, 0.08, 0.56), BIANCO, Matrix.Rotation(-0.35, 3, 'X') if s > 0
                  else Matrix.Rotation(0.35, 3, 'X'))
    rot = (math.pi / 2, 0, s * math.pi / 2)
    scritta(f'striscione_{s}', 'AUTODROMO NAZIONALE MONZA', BIANCO, FISSO, (x + s * 0.291, 12 + s * 0.35, PIANO + 0.7), rot, 0.27, 6.4)
    scritta(f'striscione_sotto_{s}', 'THE TEMPLE OF SPEED', BIANCO, FISSO, (x + s * 0.291, 12 + s * 0.35, PIANO + 0.36), rot, 0.17, 5)
for k in range(11):
    y = 6.4 + k * 1.02
    w.tubo([(X_PASS - MEZZA_PASS, y, Z_ANELLO), (X_PASS + MEZZA_PASS, y, Z_ANELLO)], 0.06, SCURO, 6)
    if k < 10:
        s = 1 if k % 2 else -1
        w.tubo([(X_PASS - s * MEZZA_PASS, y, Z_ANELLO), (X_PASS + s * MEZZA_PASS, y + 1.02, Z_ANELLO)], 0.035, SCURO, 5)
w.oggetto('passerella', FISSO)

# ---------------------------------------------------------------- D. fondale, torri e volta
YF, LARGO, ALTO = 1.55, 3.05, 2.75  # il fondale: distanza dal centro, mezza larghezza, altezza
f = Pezzo()
f.scatola((0, YF + 0.1, PIANO + 0.1 + ALTO / 2), (LARGO * 2, 0.12, ALTO), BIANCO)
nx, nz = 14, 7
for i in range(nx):
    for j in range(nz):
        x, z = -LARGO + LARGO * 2 * i / nx, PIANO + 0.1 + ALTO * j / nz
        m = VERDE if j < 2 else (GRIGIO1 if (i + j) % 2 else GRIGIO2)
        dx, dz = LARGO * 2 / nx, ALTO / nz
        f.aggiungi([(x, YF + 0.03, z), (x + dx, YF + 0.03, z), (x + dx, YF + 0.03, z + dz), (x, YF + 0.03, z + dz)],
                   [[0, 1, 2, 3]], m)
for k in range(7):  # dietro: costole e puntoni
    x = -LARGO + 0.1 + (LARGO * 2 - 0.2) * k / 6
    f.scatola((x, YF + 0.22, PIANO + 0.1 + ALTO / 2), (0.06, 0.12, ALTO), ARGENTO)
    if k in (1, 3, 5):
        f.tubo([(x, YF + 0.25, PIANO + 2.3), (x, YF + 1.5, PIANO + 0.02)], 0.04, ARGENTO, 6)
sul_palco(f).oggetto('fondale', FESTA)

t = Pezzo()
for s in (-1, 1):  # le due torri bianche: in alto si piegano in avanti
    sez = []
    for z, y, pr in ((0.02, YF - 0.25, 0.5), (1.6, YF - 0.25, 0.5), (2.3, YF - 0.33, 0.5), (2.9, YF - 0.52, 0.48),
                     (3.35, YF - 0.82, 0.4), (3.62, YF - 1.15, 0.26)):
        xa, xb = s * LARGO, s * (LARGO + 0.95)
        sez.append([(xa, y, PIANO + z), (xb, y - 0.12, PIANO + z), (xb, y + pr, PIANO + z), (xa, y + pr, PIANO + z)])
    t.pelle(sez, BIANCO)
    x = s * (LARGO + 0.475)
    for z in (0.75, 1.65, 2.5):  # le aperture scure sul retro
        t.scatola((x, YF + 0.26, PIANO + z), (0.5, 0.03, 0.6), NERO)
sul_palco(t).oggetto('torri', FESTA, liscio=30)

LV, HV, H0 = LARGO + 0.95, 2.05, 2.95  # la volta: mezza luce, freccia, quota delle punte
def volta(u, dietro):
    z = H0 + HV * math.sqrt(max(0, 1 - u * u)) ** 0.9
    if not dietro:
        return Vector((u * LV, YF - 1.35 - 0.5 * (1 - u * u), PIANO + z))
    giu = 0.12 + 0.5 * (1 - u * u) + 1.62 * math.exp(-(u / 0.3) ** 2)
    return Vector((u * LV * 0.985, YF + 0.05 - 0.15 * (1 - u * u), PIANO + max(z - giu, H0 - 0.15)))


v = Pezzo()
nu, nv = 48, 8
for su, m in ((0.0, SOTTO_VOLTA), (0.07, ARGENTO)):  # sotto scura, sopra d'argento
    V, F = [], []
    for i in range(nu + 1):
        u = -1 + 2 * i / nu
        a0, b0 = volta(u, False), volta(u, True)
        for j in range(nv + 1):
            k = j / nv
            p = a0.lerp(b0, k)
            p.z += math.sin(k * math.pi) * 0.3 * (1 - u * u) + su
            V.append(p)
    F = [[i * (nv + 1) + j, i * (nv + 1) + j + 1, (i + 1) * (nv + 1) + j + 1, (i + 1) * (nv + 1) + j]
         for i in range(nu) for j in range(nv)]
    v.aggiungi(V, F, m)
v.tubo([volta(-1 + 2 * i / 40, False) + Vector((0, 0, 0.035)) for i in range(41)], 0.065, ARGENTO, 8)
v.tubo([volta(-1 + 2 * i / 60, True) + Vector((0, 0, 0.035)) for i in range(61)], 0.05, ARGENTO, 8)
for s in (-1, 1):  # puntoni della volta, dietro
    v.tubo([volta(s * 0.62, True), (s * LARGO * 0.62, YF + 1.5, PIANO + 0.02)], 0.05, ARGENTO, 6)
    v.tubo([volta(s * 0.62, True), (s * (LARGO + 0.4), YF + 0.2, PIANO + 2.6)], 0.04, ARGENTO, 6)
sul_palco(v).oggetto('volta', FESTA, liscio=50)


def scritta_palco(nome, testo, mat, luogo, alto, largo=None):
    scritta(nome, testo, mat, FESTA, G @ Vector(luogo), (math.pi / 2, 0, GIRO), alto, largo)


scritta_palco('gran_premio', "GRAN PREMIO D'ITALIA", BIANCO, (0, YF + 0.02, PIANO + 1.02), 0.3, 5.2)
scritta_palco('monza', 'MONZA', BIANCO, (0, YF + 0.02, PIANO + 0.55), 0.32)
for s in (-1, 1):
    scritta(f'torre_{s}', 'MONZA', NERO, FESTA, G @ Vector((s * (LARGO + 0.475), YF - 0.325, PIANO + 1.45)),
            (math.pi / 2, 0, GIRO + s * math.atan(0.12 / 0.95) * -1), 0.17, 0.72)

# ---------------------------------------------------------------- E. gradini 1, 2, 3, bandiere, fiori
g = Pezzo()
for x, y, alto, rx, n in ((0, 0.15, 0.62, 0.85, '1'), (-1.62, 0.2, 0.42, 0.85, '2'), (1.62, 0.2, 0.3, 0.85, '3')):
    V = []
    for z, k in ((0, 1.04), (0.07, 1.04), (0.07, 1), (alto - 0.03, 1), (alto, 0.97)):
        V.append([(x + rx * k * math.cos(2 * math.pi * i / 40), y + 0.62 * k * math.sin(2 * math.pi * i / 40), PIANO + z)
                  for i in range(40)])
    g.pelle(V, ROSSO)
    g.scatola((x, y - 0.6, PIANO + alto * 0.56), (0.42, 0.1, alto * 0.72), ROSSO)
    scritta_palco('numero_' + n, n, BIANCO, (x, y - 0.655, PIANO + alto * 0.56), alto * 0.52)
sul_palco(g).oggetto('gradini', FESTA, liscio=40)

b = Pezzo()


def stesa(p, x, largo, y, z, alto, colori, verticale):  # bandiera distesa contro il fondale
    for i, m in enumerate(colori):
        if verticale:
            q = (x + largo * i / 3, x + largo * (i + 1) / 3, z, z + alto)
        else:
            q = (x, x + largo, z + alto * (2 - i) / 3, z + alto * (3 - i) / 3)
        p.scatola(((q[0] + q[1]) / 2, y, (q[2] + q[3]) / 2), (q[1] - q[0], 0.02, q[3] - q[2]), m)


stesa(b, -0.55, 1.1, YF - 0.04, PIANO + 1.92, 0.72, (VERDE_IT, BIANCO, ROSSO), True)
stesa(b, -2.15, 1.1, YF - 0.04, PIANO + 1.68, 0.72, (NERO, ROSSO, GIALLO), False)
stesa(b, 1.05, 1.1, YF - 0.04, PIANO + 1.68, 0.72, (ROSSO, BIANCO, OLANDA), False)
sul_palco(b).oggetto('bandiere_vincitori', FESTA)


def al_vento(p, base, alto, largo, h, colore, fase, davanti):  # telo che sventola, attaccato all'asta
    nx_, nz_ = 18, 6
    V = []
    for i in range(nx_ + 1):
        for j in range(nz_ + 1):
            u, k = i / nx_, j / nz_
            onda = math.sin(u * 7.5 + fase + k * 0.9) * 0.17 * u ** 0.7
            V.append(base + Vector((-u * largo * 0.93, onda - u * 0.25, alto - h * (1 - k) - 0.24 * u * u
                                    + math.sin(u * 5 + fase) * 0.05 * u)))
    for i in range(nx_):
        for j in range(nz_):
            k = i * (nz_ + 1) + j
            p.aggiungi([V[k], V[k + nz_ + 1], V[k + nz_ + 2], V[k + 1]], [[0, 1, 2, 3]], colore(i / nx_))
    if davanti:
        davanti(p, V, nx_, nz_)


def stelle(p, V, nx_, nz_):  # dodici stelle in cerchio, sui due lati del telo
    def punto(u, k):
        x, z = min(max(u, 0), 0.999) * nx_, min(max(k, 0), 0.999) * nz_
        i, j = int(x), int(z)
        q = lambda a_, b_: V[a_ * (nz_ + 1) + b_]
        return q(i, j).lerp(q(i + 1, j), x - i).lerp(q(i, j + 1).lerp(q(i + 1, j + 1), x - i), z - j)
    for s in range(12):
        an = 2 * math.pi * s / 12
        cu, ck = 0.5 + 0.21 * math.cos(an), 0.5 + 0.32 * math.sin(an)
        P = [(cu, ck)] + [(cu + math.sin(math.pi * e / 5) * (0.052 if e % 2 == 0 else 0.021) * 0.66,
                           ck + math.cos(math.pi * e / 5) * (0.052 if e % 2 == 0 else 0.021)) for e in range(10)]
        for lato in (-0.012, 0.012):
            p.aggiungi([punto(*q) + Vector((0, lato, 0)) for q in P], [[0, 1 + e, 1 + (e + 1) % 10] for e in range(10)], GIALLO)


p = Pezzo()
for x, alto, fase, colore, extra in (
        (-1.9, 8.4, 0.4, lambda u: BIANCO, None),
        (0.0, 8.7, 1.7, lambda u: VERDE_IT if u < 0.33 else BIANCO if u < 0.66 else ROSSO, None),
        (1.9, 8.4, 3.0, lambda u: BLU, stelle)):
    base = G @ Vector((x, 3.55, PIANO))
    p.tornio([(0, 0.16), (0.05, 0.16), (0.05, 0.055), (alto, 0.028), (alto + 0.05, 0.05), (alto + 0.1, 0.0)], CAVI, base, 'z', 10)
    al_vento(p, base, alto - 0.05, 2.1, 1.4, colore, fase, extra)
p.oggetto('aste_e_bandiere', FISSO, liscio=60)

# fascia nera coi tricolori e fioriere, sull'arco davanti
A0, A1 = math.radians(150), math.radians(318)
h = Pezzo()
passi = 60
for i in range(passi):
    a0, a1 = A0 + (A1 - A0) * i / passi, A0 + (A1 - A0) * (i + 1) / passi
    q = [tondo(ra, an, PIANO + z) for z in (-0.12, 0.42) for ra, an in ((6.02, a0), (6.02, a1), (5.98, a1), (5.98, a0))]
    h.aggiungi(q, [[0, 1, 5, 4], [2, 3, 7, 6], [0, 3, 2, 1], [4, 5, 6, 7]] + ([[3, 0, 4, 7]] if not i else [])
               + ([[1, 2, 6, 5]] if i == passi - 1 else []), NERO)
for i in range(13):
    an = A0 + (A1 - A0) * (i + 0.5) / 13
    for k, m in enumerate((VERDE_IT, BIANCO, ROSSO)):
        h.scatola(tondo(6.035, an + (k - 1) * 0.025, PIANO + 0.2), (0.012, 0.151, 0.27), m, Matrix.Rotation(an, 3, 'Z'))
h.oggetto('fascia_tricolore', FESTA)

import random  # noqa: E402
caso = random.Random(4)
fi = Pezzo()
for i in range(18):
    an = A0 + (A1 - A0) * (i + 0.5) / 18
    fi.scatola(tondo(5.42, an, PIANO + 0.13), (0.24, 0.84, 0.24), BIANCO, Matrix.Rotation(an, 3, 'Z'))
    for k in range(15):
        q = an + caso.uniform(-0.072, 0.072)
        z = caso.uniform(0.26, 0.44)
        m = FOGLIE if k < 7 else (ROSSO if caso.random() < 0.7 else BIANCO)
        s = caso.uniform(0.07, 0.1) if k < 7 else caso.uniform(0.04, 0.06)
        fi.sfera(tondo(5.42 + caso.uniform(-0.1, 0.1), q, PIANO + z), (s, s, s * 0.8), m)
fi.oggetto('fioriere', FESTA)

# ---------------------------------------------------------------- vista: pista, muretto, box e una persona (non si esporta)
luce_e_camera((-13, -14.5, 3.4), (0.4, 1.4, 6.6), 28, cielo='#8fbbe4', forza=3.2, inclina=(50, 0, -42))
vista = bpy.data.collections['Vista']


def piano(nome, x0, x1, ya, yb, z, m):
    Pezzo().aggiungi([(x0, ya, z), (x1, ya, z), (x1, yb, z), (x0, yb, z)], [[0, 1, 2, 3]], m).oggetto(nome, vista)


ASFALTO, RIGA = materiale('asfalto', '#4c4f53', 0.95), materiale('riga', '#e9eaea', 0.8)
piano('prato', -300, 300, -300, 300, -0.06, materiale('prato', '#6f8f4e', 0.95))
piano('pista', -150, 150, -15.5, -0.6, -0.02, ASFALTO)
piano('corsia_box', -150, 150, 0.6, 17, -0.02, ASFALTO)
piano('cordolo', -150, 150, -0.6, 0.6, 0.0, materiale('cemento', '#a9a7a0', 0.9))
for y in (-14.9, -2.6, 4.6, 8.6):
    piano('riga', -150, 150, y, y + 0.15, 0.0, RIGA)
muro = Pezzo()
for s in (-1, 1):
    muro.scatola((s * 41, 0, 0.55), (80, 0.35, 1.1), RIGA)
    muro.scatola((s * 41, -0.19, 0.7), (80, 0.02, 0.5), VERDE)
muro.oggetto('muretto', vista)
box = Pezzo()
box.scatola((0, 21, 2.5), (110, 8, 5), materiale('box_muro', '#c9ccce', 0.8))
box.scatola((0, 21, 5.75), (110, 8, 0.35), RIGA)
for i in range(18):
    box.scatola((-51 + i * 6, 16.98, 1.7), (5, 0.06, 3.2), materiale('box_serranda', '#5a6570', 0.6))
box.scatola((0, 24, 7.6), (110, 2, 3.4), materiale('box_vetro', '#3d5562', 0.2))
box.scatola((0, 20.5, 9.5), (110, 9.5, 0.3), RIGA)
box.oggetto('box', vista)
stoffa = materiale('persona', '#2d4d7c', 0.8)
for nome, px, py, pz in (('persona_1m75', -4.4, -4.0, 0), ('persona_sul_podio', *(G @ Vector((2.9, -0.9, 0))).xy, PIANO)):
    uomo = Pezzo()
    for l in (-1, 1):
        uomo.tubo([(px + l * 0.11, py, pz + 0.02), (px + l * 0.09, py, pz + 0.92)], 0.085, stoffa)
        uomo.tubo([(px + l * 0.23, py, pz + 1.44), (px + l * 0.3, py, pz + 0.87)], 0.055, stoffa)
    uomo.sfera((px, py, pz + 1.17), (0.22, 0.14, 0.36), stoffa, 2).sfera((px, py, pz + 1.63), (0.1, 0.11, 0.125), stoffa, 2)
    uomo.oggetto(nome, vista)

# ---------------------------------------------------------------- controlli
bpy.context.view_layer.update()
tri = {}
for o in PODIO.all_objects:
    o.data.calc_loop_triangles()
    tri[o.name] = len(o.data.loop_triangles)
    if o.name in ('fondale', 'torri', 'volta', 'gradini', 'aste_e_bandiere'):
        for q in o.data.vertices:
            z = (o.matrix_world @ q.co)
            if z.z < PIANO + 1.2:
                assert z.xy.length < R_PIANO, f'{o.name} fuori dal disco'
                assert not (z.y > 0 and abs(z.x - X_PASS) < MEZZA_PASS and z.xy.length > 4.6), f'{o.name} chiude la passerella'
cima = max((o.matrix_world @ q.co).z for o in PODIO.all_objects for q in o.data.vertices)
sotto = min((o.matrix_world @ q.co).z for o in PODIO.all_objects if o.name in ('passerella', 'anello') for q in o.data.vertices)
assert sotto > 5, 'troppo basso per la corsia dei box'
print('triangoli', sum(tri.values()), tri, 'alto', round(cima, 2), 'luce sotto', round(sotto, 2))
for schermo in bpy.data.screens:
    for area in schermo.areas:
        if area.type == 'VIEW_3D':
            area.spaces[0].shading.type = 'MATERIAL'
            area.spaces[0].region_3d.view_perspective = 'CAMERA'
            area.spaces[0].clip_end = 2000
if '--prova' not in sys.argv:
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(QUI, 'podio-monza.blend'), compress=True)
