# Gioco dei kart: il kart (docs/kart.md). Kart da pista a misure vere, forme semplici e colori pieni.
#   blender -b --factory-startup --python blender/kart_build.py
# Salva blender/kart.blend. Davanti verso -Y (diventa +z in three), ruote a terra (z = 0), centro in mezzo al passo.
# La sinistra di chi guida è +X. Il motore è a destra, il freno a sinistra, come nei kart veri.
# Pezzi che il gioco usa per nome:
# - ruota_ant_sx, ruota_ant_dx: origine nel mozzo; girano attorno a x e sterzano attorno a z;
# - assale: ruote dietro, corona e disco insieme, gira attorno a x;
# - volante: origine nel mozzo, gira attorno alla sua z locale; pedale_gas, pedale_freno: origine nella cerniera;
# - posto: punto vuoto dove si siede il pilota (le anche del personaggio);
# - materiali «carena» (maglietta), «striscia» (pantaloncini) e «dettaglio» prendono i colori del personaggio;
# - targa_davanti, targa_dietro, targa_sx, targa_dx: tabelle bianche per il numero.
import math
import os
import sys

import bpy
from mathutils import Euler, Matrix, Vector

QUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, QUI)
from kart_attrezzi import Pezzo, materiale, pulisci, raccolta, scritta  # noqa: E402

PASSO_AV, PASSO_DI = -0.54, 0.52  # assi delle ruote in y
R_AV, R_DI = 0.135, 0.145
X_AV, X_DI = 0.565, 0.575  # mezzo della ruota

pulisci()
M = {
    'carena': materiale('carena', '#d62828', 0.28),
    'striscia': materiale('striscia', '#f4f1ea', 0.3),
    'dettaglio': materiale('dettaglio', '#ffcf4a', 0.35),
    'telaio': materiale('telaio', '#2b2f36', 0.35, 0.6),
    'gomma': materiale('gomma', '#17181a', 0.85),
    'cerchio': materiale('cerchio', '#d9b45a', 0.3, 0.8),
    'metallo': materiale('metallo', '#aeb4bb', 0.3, 0.9),
    'motore': materiale('motore', '#3a3d42', 0.5, 0.5),
    'nero': materiale('nero', '#1d1f23', 0.6),
    'targa': materiale('targa', '#f7f7f2', 0.4),
    'numero': materiale('numero', '#15161a', 0.5),
    'serbatoio': materiale('serbatoio', '#e9e4d2', 0.35),
}
K = raccolta('Kart')
radice = bpy.data.objects.new('kart', None)
K.objects.link(radice)


def superellisse(cx, cz, a, b, y=None, x=None, n=16, e=3.2, taglio=None):
    # sezione arrotondata, sul piano xz (y dato) o yz (x dato)
    s = []
    for k in range(n):
        g = 2 * math.pi * (k + 0.5) / n
        c, d = math.cos(g), math.sin(g)
        u = a * math.copysign(abs(c) ** (2 / e), c)
        w = b * math.copysign(abs(d) ** (2 / e), d)
        s.append(Vector((cx + u, y, cz + w)) if x is None else Vector((x, cx + u, cz + w)))
    return s


def ruota(p, x, y, r, largo, verso):
    # gomma slick bombata, cerchio a conca con cinque razze, verso +1 = lato esterno verso +x
    h = largo / 2
    fila = [(-h * 0.86, r * 0.60), (-h, r * 0.72), (-h * 0.97, r * 0.90), (-h * 0.72, r), (h * 0.72, r),
            (h * 0.97, r * 0.90), (h, r * 0.72), (h * 0.86, r * 0.60)]
    p.tornio(fila, M['gomma'], (x, y, r), lati=24, chiuso=False)
    p.tornio([(-h * 0.86, r * 0.60), (-h * 0.8, r * 0.53), (h * 0.8, r * 0.53), (h * 0.86, r * 0.60)], M['cerchio'],
             (x, y, r), lati=24, chiuso=False)
    e = verso * h * 0.45
    p.tornio([(e - 0.012, r * 0.24), (e + 0.012, r * 0.24)], M['cerchio'], (x, y, r), lati=12)
    p.tornio([(e + verso * 0.012, r * 0.1), (e + verso * 0.03, r * 0.09)], M['metallo'], (x, y, r), lati=6)
    for k in range(5):
        R = Matrix.Rotation(2 * math.pi * k / 5, 3, 'X')
        c = Vector((x, y, r)) + R @ Vector((e, 0, r * 0.38))
        p.scatola(c, (0.014, r * 0.17, r * 0.36), M['cerchio'], R)


# --- telaio di tubi, pianale, paraurti
t = Pezzo()
for s in (1, -1):
    t.tubo([(s * 0.26, -0.76, 0.075), (s * 0.27, -0.45, 0.075), (s * 0.36, -0.2, 0.075), (s * 0.36, 0.25, 0.075),
            (s * 0.30, 0.45, 0.075), (s * 0.30, 0.66, 0.075)], 0.016, M['telaio'], dolce=2)
    # attacco del fusello e fusello
    t.tubo([(s * 0.27, -0.50, 0.075), (s * 0.42, PASSO_AV, 0.10)], 0.018, M['telaio'])
    t.tubo([(s * 0.43, PASSO_AV, 0.07), (s * 0.43, PASSO_AV, 0.20)], 0.017, M['metallo'])
    t.tubo([(s * 0.43, PASSO_AV, R_AV), (s * 0.55, PASSO_AV, R_AV)], 0.011, M['metallo'])
    t.tubo([(s * 0.42, PASSO_AV + 0.09, 0.115), (s * 0.05, -0.41, 0.13)], 0.008, M['metallo'])  # tirante
    # reggi-carena di lato
    t.tubo([(s * 0.36, -0.22, 0.09), (s * 0.60, -0.22, 0.10), (s * 0.60, 0.22, 0.10), (s * 0.36, 0.22, 0.09)], 0.011,
           M['metallo'], dolce=2)
    # supporto dell'assale
    t.scatola((s * 0.30, PASSO_DI, 0.125), (0.035, 0.10, 0.09), M['nero'], smusso=0.01)
for y in (-0.74, -0.36, 0.02, 0.62):
    t.tubo([(-(0.33 if y > -0.3 else 0.27), y, 0.072), ((0.33 if y > -0.3 else 0.27), y, 0.072)], 0.015, M['telaio'])
t.scatola((0, -0.42, 0.052), (0.54, 0.70, 0.008), M['metallo'])
# paraurti davanti sotto il muso
t.tubo([(-0.24, -0.74, 0.09), (-0.24, -0.92, 0.10), (0.24, -0.92, 0.10), (0.24, -0.74, 0.09)], 0.011, M['metallo'],
       dolce=2)
# piantone dello sterzo
t.tubo([(0, -0.43, 0.09), (0, -0.165, 0.535)], 0.011, M['metallo'])
t.tubo([(-0.17, -0.34, 0.08), (0, -0.235, 0.41), (0.17, -0.34, 0.08)], 0.010, M['telaio'], dolce=1)
# appoggi dei piedi
t.tubo([(-0.25, -0.66, 0.07), (-0.25, -0.70, 0.13), (0.25, -0.70, 0.13), (0.25, -0.66, 0.07)], 0.009, M['metallo'])
t.oggetto('telaio', K, genitore=radice)

# --- carena: muso, musetto col numero, fiancate, paraurti dietro
c = Pezzo()
sez = []
for i in range(15):
    u = -1 + 2 * i / 14
    a = abs(u)
    x = 0.63 * u
    y = -0.93 + 0.20 * a ** 2.6
    fondo_ = 0.115 - 0.045 * a ** 3
    sez.append(superellisse(y, fondo_ + 0.055, 0.105 - 0.035 * a ** 2, 0.095 - 0.035 * a ** 2, x=x, e=2.6))
# punte arrotondate
def punte(sez, avanti):
    def stretta(s, k, dx):
        m = sum(s, Vector()) / len(s)
        return [m + (p - m) * k + Vector((dx, avanti * abs(dx), 0)) for p in s]
    return ([stretta(sez[0], 0.35, -0.035), stretta(sez[0], 0.75, -0.024)] + sez +
            [stretta(sez[-1], 0.75, 0.024), stretta(sez[-1], 0.35, 0.035)])


c.pelle(punte(sez, 0.4), M['carena'])
# labbro chiaro sotto il muso
sez = []
for i in range(15):
    u = -1 + 2 * i / 14
    a = abs(u)
    sez.append(superellisse(-0.955 + 0.20 * a ** 2.6, 0.068, 0.095 - 0.03 * a ** 2, 0.016, x=0.60 * u, e=4))
c.pelle(sez, M['striscia'])
# musetto (il pannello davanti al volante): scudo curvo che sale verso il pilota
def musetto(largo, dentro, mat, u0=0.0, u1=1.0):
    righe = []
    for i in range(9):
        u = u0 + (u1 - u0) * i / 8
        w = (0.105 + 0.075 * math.sin(math.pi * min(u * 1.12, 1) ** 0.9)) * largo
        y, z = -0.70 + 0.34 * u, 0.20 + 0.42 * u ** 0.85
        nrm = Vector((0, -0.78, 0.62))
        r = []
        for k in range(9):
            q = -1 + 2 * k / 8
            r.append(Vector((w * q, y + 0.075 * q * q, z - 0.02 * q * q)) + nrm * dentro)
        r += [p - nrm * 0.018 for p in reversed(r)]
        righe.append(r)
    c.pelle(righe, mat)


musetto(1.0, 0.0, M['carena'])
musetto(0.30, 0.004, M['striscia'], 0.0, 0.34)
# fiancate: bombate, più alte dietro, scavate verso le ruote
for s in (1, -1):
    sez = []
    for i in range(13):
        u = i / 12
        y = -0.365 + 0.69 * u
        giro = math.sin(math.pi * min(1, max(0, (u + 0.10) / 1.2))) ** 0.45
        a = 0.055 + 0.085 * giro
        b = 0.045 + 0.075 * giro + 0.02 * u
        sez.append(superellisse(s * (0.655 - 0.095 - 0.03 * (1 - giro)), 0.075 + b, a, b, y=y, e=3.0))
    c.pelle(sez, M['carena'])
    # freccia di colore sul fianco
    sez = []
    for i in range(9):
        u = 0.12 + 0.76 * i / 8
        y = -0.365 + 0.69 * u
        giro = math.sin(math.pi * min(1, max(0, (u + 0.10) / 1.2))) ** 0.45
        b = 0.045 + 0.075 * giro + 0.02 * u
        xx = 0.655 - 0.095 - 0.03 * (1 - giro) + 0.055 + 0.085 * giro
        sez.append([Vector((s * (xx + d), y, 0.075 + b + z)) for d, z in
                    ((-0.02, -0.045 * u), (0.004, -0.045 * u), (0.004, 0.012 + 0.012 * u), (-0.02, 0.012 + 0.012 * u))])
    c.pelle(sez, M['striscia'])
# paraurti dietro di plastica, dietro le ruote
sez = []
for i in range(15):
    u = -1 + 2 * i / 14
    a = abs(u)
    sez.append(superellisse(0.765 - 0.03 * a ** 4, 0.15, 0.05, 0.085 + 0.015 * a ** 2, x=0.68 * u, e=3.4))
c.pelle(punte(sez, 0), M['nero'])
for s in (1, -1):
    c.scatola((s * 0.42, 0.818, 0.155), (0.24, 0.012, 0.085), M['carena'], smusso=0.005)
c.oggetto('carena', K, genitore=radice)

# --- targhe del numero
def targa(nome, luogo, rot, largo, alto, numero=True):
    p = Pezzo()
    p.scatola((0, 0, 0), (largo, alto, 0.008), M['targa'], smusso=0.003)
    o = p.oggetto(nome, K, genitore=radice)
    o.location, o.rotation_euler = luogo, rot
    if numero:
        scritta('numero_' + nome[6:], '7', M['numero'], K, (0, 0, 0.0055), (0, 0, 0), alto * 0.72, genitore=o)
    return o


targa('targa_davanti', (0, -0.470, 0.527), Euler((math.radians(52), 0, 0)), 0.19, 0.17)
targa('targa_dietro', (0, 0.822, 0.155), Euler((math.radians(90), 0, math.radians(180))), 0.17, 0.13)
targa('targa_sx', (0.704, 0.17, 0.175), Euler((math.radians(90), 0, math.radians(90))), 0.13, 0.12)
targa('targa_dx', (-0.704, 0.17, 0.175), Euler((math.radians(90), 0, math.radians(-90))), 0.13, 0.12)

# --- sedile avvolgente (guscio con spessore), serbatoio tra le gambe
s_ = Pezzo()
prof = [(-0.10, 0.125, 0.17, 0.05), (0.0, 0.10, 0.215, 0.085), (0.12, 0.092, 0.24, 0.13), (0.23, 0.12, 0.25, 0.17),
        (0.31, 0.20, 0.25, 0.20), (0.355, 0.32, 0.245, 0.185), (0.39, 0.45, 0.23, 0.14), (0.42, 0.57, 0.20, 0.07),
        (0.435, 0.625, 0.15, 0.02)]
righe = []
for i, (y, z, w, sponda) in enumerate(prof):
    a = prof[max(i - 1, 0)]
    b = prof[min(i + 1, len(prof) - 1)]
    d = Vector((0, b[0] - a[0], b[1] - a[1])).normalized()
    su = Vector((0, -d.z, d.y))  # verso il pilota
    dentro, fuori_ = [], []
    for k in range(13):
        q = -1 + 2 * k / 12
        alza = sponda * abs(q) ** 3.2
        base = Vector((w * math.copysign(abs(q) ** 0.85, q), y, z)) + su * alza
        dentro.append(base)
        lato = Vector((q * 0.014, 0, 0)) - su * 0.014 * (1 - abs(q) ** 3)
        fuori_.append(base + lato)
    righe.append(dentro + fuori_[::-1])
s_.pelle(righe, M['nero'])
s_.oggetto('sedile', K, genitore=radice)
b = Pezzo()
b.pelle([superellisse(0, 0.14, 0.085 * k, 0.075 * k, y=y, e=3.5) for y, k in
         ((-0.35, 0.8), (-0.335, 1), (-0.19, 1), (-0.175, 0.8))], M['serbatoio'])
b.tornio([(0, 0.026), (0.028, 0.026)], M['dettaglio'], (0, -0.265, 0.21), 'z', 12)
b.oggetto('serbatoio', K, genitore=radice)

# --- motore a destra: basamento, cilindro con le alette, testata, carburatore, filtro, marmitta, catena; radiatore a
#     sinistra
g = Pezzo()
mx = -0.40
g.scatola((mx, 0.27, 0.15), (0.17, 0.20, 0.13), M['motore'], smusso=0.02)
for k in range(5):
    g.scatola((mx, 0.25, 0.232 + k * 0.022), (0.145, 0.15, 0.011), M['metallo'], smusso=0.003)
g.tornio([(0.21, 0.05), (0.335, 0.05)], M['motore'], (mx, 0.25, 0), 'z', 14)
g.scatola((mx, 0.25, 0.35), (0.12, 0.12, 0.03), M['dettaglio'], smusso=0.008)
g.tubo([(mx, 0.25, 0.365), (mx, 0.25, 0.40), (mx + 0.02, 0.29, 0.41), (mx + 0.05, 0.40, 0.25)], 0.006, M['nero'],
       dolce=2)
g.tornio([(0.33, 0.032), (0.40, 0.032)], M['metallo'], (mx, 0, 0.20), 'y', 12)
g.tornio([(-0.05, 0.03), (-0.04, 0.055), (0.05, 0.055), (0.06, 0.03)], M['dettaglio'], (mx, 0.44, 0.27), 'x', 14)
# marmitta che passa dietro il sedile
g.tubo([(mx, 0.16, 0.27), (mx - 0.02, 0.10, 0.29), (mx - 0.085, 0.13, 0.30), (mx - 0.085, 0.30, 0.31)], 0.02,
       M['metallo'], dolce=2, lati=10)
g.tornio([(0.28, 0.02), (0.34, 0.042), (0.56, 0.05), (0.63, 0.022), (0.72, 0.018)], M['metallo'],
         (mx - 0.085, 0, 0.31), 'y', 14)
# paracatena
g.tubo([(-0.285, 0.24, 0.15), (-0.285, 0.30, 0.20), (-0.285, 0.52, 0.245), (-0.285, 0.60, 0.20)], 0.017, M['nero'],
       dolce=2)
# radiatore
rx = Euler((math.radians(-14), 0, math.radians(8))).to_matrix()
g.scatola((0.40, 0.18, 0.31), (0.19, 0.045, 0.27), M['metallo'], rx, 0.008)
g.scatola((0.40, 0.155, 0.31), (0.155, 0.02, 0.21), M['nero'], rx)
g.tubo([(0.34, 0.20, 0.42), (0.28, 0.42, 0.46), (0.0, 0.50, 0.40), (mx + 0.05, 0.36, 0.36)], 0.011, M['dettaglio'],
       dolce=2)
g.tubo([(0.40, 0.18, 0.18), (0.36, 0.16, 0.08)], 0.01, M['telaio'])
g.oggetto('motore', K, genitore=radice)

# --- ruote
for s, nome in ((1, 'ruota_ant_sx'), (-1, 'ruota_ant_dx')):
    p = Pezzo()
    ruota(p, s * X_AV, PASSO_AV, R_AV, 0.135, s)
    p.oggetto(nome, K, (s * X_AV, PASSO_AV, R_AV), radice)
p = Pezzo()
for s in (1, -1):
    ruota(p, s * X_DI, PASSO_DI, R_DI, 0.215, s)
p.tornio([(-0.62, 0.021), (0.62, 0.021)], M['metallo'], (0, PASSO_DI, R_DI), lati=12)
p.tornio([(-0.289, 0.088), (-0.281, 0.088)], M['dettaglio'], (0, PASSO_DI, R_DI), lati=26)
p.tornio([(0.19, 0.085), (0.202, 0.085)], M['metallo'], (0, PASSO_DI, R_DI), lati=22)
p.oggetto('assale', K, (0, PASSO_DI, R_DI), radice)
q = Pezzo()
q.scatola((0.196, 0.445, 0.17), (0.055, 0.05, 0.07), M['dettaglio'], smusso=0.008)
q.oggetto('pinza', K, genitore=radice)

# --- volante a farfalla, pedali
v = Pezzo()
n = 28
anello = []
for k in range(n):
    a = 2 * math.pi * k / n
    y = 0.125 * math.sin(a)
    anello.append((0.155 * math.cos(a), max(min(y, 0.088), -0.105), 0.0))
v.tubo(anello, 0.0145, M['nero'], chiuso=True, lati=10)
v.scatola((0, 0, -0.012), (0.10, 0.085, 0.018), M['nero'], smusso=0.006)
v.scatola((0, 0.012, 0.002), (0.075, 0.042, 0.012), M['motore'], smusso=0.003)
for a in (200, 340, 90):
    d = Vector((math.cos(math.radians(a)), math.sin(math.radians(a)), 0))
    v.scatola(d * 0.085 + Vector((0, 0, -0.012)), (0.12 if a != 90 else 0.07, 0.022, 0.006), M['dettaglio'],
              Matrix.Rotation(math.radians(a), 3, 'Z'))
vo = v.oggetto('volante', K, genitore=radice)
vo.location = (0, -0.158, 0.548)
# faccia del volante verso il pilota (che guarda verso -Y): la z locale va indietro e in su, lungo il piantone
z = (Vector((0, -0.165, 0.535)) - Vector((0, -0.43, 0.09))).normalized()
x_ = Vector((1, 0, 0))
vo.rotation_euler = Matrix((x_, z.cross(x_), z)).transposed().to_euler()
for nome, s in (('pedale_gas', -1), ('pedale_freno', 1)):
    p = Pezzo()
    x = s * 0.17
    p.tubo([(x, -0.60, 0.07), (x, -0.615, 0.15), (x, -0.60, 0.215)], 0.008, M['metallo'], dolce=1)
    p.scatola((x, -0.593, 0.20), (0.075, 0.014, 0.06), M['dettaglio'] if s < 0 else M['metallo'], smusso=0.005)
    p.oggetto(nome, K, (x, -0.60, 0.07), radice)
posto = bpy.data.objects.new('posto', None)
K.objects.link(posto)
posto.parent, posto.location, posto.empty_display_size = radice, (0, 0.13, 0.20), 0.1


# --- il personaggio del club seduto, col casco: serve a vedere le misure, nel gioco c'è quello vero di chi gioca
def pilota():
    R = raccolta('Pilota di prova')
    prima = set(bpy.data.objects)
    with bpy.data.libraries.load(os.path.join(QUI, 'personaggio.blend')) as (da, a):
        a.objects = [n for n in da.objects if n not in ('Camera', 'Light')]
    nuovi = {o.name: o for o in set(bpy.data.objects) - prima}
    parti = ('personaggio', 'busto', 'testa', 'braccio_', 'avambraccio_', 'coscia_', 'stinco_')
    for nome, o in list(nuovi.items()):
        # solo il vestito base: capi col numero 0 e senza capelli (c'è il casco)
        base = nome.startswith(parti)
        capo = nome.split('_')[0]
        if base or (capo[-1:] == '0' and not capo.startswith(('capelli', 'cappello'))):
            R.objects.link(o)
        else:
            bpy.data.objects.remove(o)
            del nuovi[nome]
    return R, nuovi


def casco():
    # casco integrale attorno alla testa a blocchi (origine nel collo, come la testa): spazio per la testa da 47 cm
    A, B, C, cz, e = 0.285, 0.30, 0.285, 0.255, 2.7
    pot = lambda v: math.copysign(abs(v) ** (2 / e), v)  # noqa: E731
    nu, nv = 40, 22
    V = []
    for j in range(nv + 1):
        la = math.pi * (j / nv - 0.5)
        for i in range(nu):
            lo = 2 * math.pi * i / nu - math.pi / 2  # i = 0 guarda verso -Y (davanti)
            x, y, z = A * pot(math.cos(la)) * pot(math.cos(lo)), B * pot(math.cos(la)) * pot(math.sin(lo)), C * pot(math.sin(la))
            if y < 0 and z < -0.02:  # mentoniera un po' in fuori
                y *= 1 + 0.10 * min(1, -z / 0.12)
            V.append((x, y, max(z, -0.235) + cz))
    gruppi = {'carena': [], 'striscia': [], 'visiera': [], 'dettaglio': []}
    for j in range(nv):
        for i in range(nu):
            f = [j * nu + i, j * nu + (i + 1) % nu, (j + 1) * nu + (i + 1) % nu, (j + 1) * nu + i]
            zz = sum(V[k][2] for k in f) / 4 - cz
            da = min(i + 0.5, nu - i - 0.5)  # colonne dal davanti
            if da < 8 and -0.075 < zz < 0.125:
                gr = 'visiera'
            elif (da < 9 and -0.1 < zz < 0.15) or zz < -0.215:
                gr = 'dettaglio'
            elif (da < 2 or da > 18) and zz > 0:
                gr = 'striscia'
            else:
                gr = 'carena'
            gruppi[gr].append(f)
    p = Pezzo()
    M['visiera'] = materiale('visiera', '#10151c', 0.08, 0.4)
    p.aggiungi(V, [], M['carena'])
    for gr, ff in gruppi.items():
        i = p._mat(M[gr])
        p.f += ff
        p.m += [i] * len(ff)
    return p.oggetto('casco', K, genitore=None, liscio=50)


def osso(o, da, a, polo, l1, l2, figlio):
    # due ossa: porta la punta in «a» piegando verso «polo»; a riposo le ossa scendono lungo -z
    v = a - da
    d = min(v.length, (l1 + l2) * 0.998)
    u = v.normalized()
    k = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
    lato = (polo - u * polo.dot(u)).normalized()
    mezzo = da + u * k + lato * math.sqrt(max(0, l1 * l1 - k * k))
    punta = da + u * d

    def verso(p0, p1):
        z = (p0 - p1).normalized()
        x = Vector((-1, 0, 0))
        x = (x - z * x.dot(z)).normalized()
        return Matrix.Translation(p0) @ Matrix((x, z.cross(x), z)).transposed().to_4x4()

    bpy.context.view_layer.update()
    o.matrix_world = verso(da, mezzo)
    bpy.context.view_layer.update()
    figlio.matrix_world = verso(mezzo, punta)


R, P_ = pilota()
CASCO = casco()
bpy.context.view_layer.update()
anche = posto.matrix_world.translation
g_ = P_['personaggio']
g_.rotation_euler = (0, 0, math.pi)
g_.location = anche - Vector((0, 0, 0.66))
INDIETRO = math.radians(13)
P_['busto'].rotation_euler = (INDIETRO, 0, 0)
su = Vector((0, math.sin(INDIETRO), math.cos(INDIETRO)))  # schiena, nel mondo
P_['testa'].location = Vector((0, 0, 0.66)) + Vector((0, -su.y, su.z)) * 0.66
P_['testa'].rotation_euler = (math.radians(-3), 0, 0)
bpy.context.view_layer.update()
for o in P_['testa'].children_recursive + [P_['testa']]:  # dentro il casco la testa non si vede
    o.hide_render = True
    o.hide_set(True) if o.name in bpy.context.view_layer.objects else None
CASCO.location = P_['testa'].matrix_world.translation
CASCO.rotation_euler = (math.radians(3), 0, 0)
MV = vo.matrix_world.copy()
for lato, s in (('L', -1), ('R', 1)):
    spalla = anche + su * 0.60 + Vector((s * 0.30, 0, 0))
    mano = MV @ Vector((s * 0.165, 0.03, 0.03))
    osso(P_['braccio_' + lato], spalla, mano, Vector((s * 0.9, 0.1, -0.5)), 0.28, 0.27, P_['avambraccio_' + lato])
    piede = Vector((s * 0.17, -0.52, 0.135))
    osso(P_['coscia_' + lato], anche + Vector((s * 0.12, 0, 0)), piede, Vector((s * 0.25, 0, 1)), 0.32, 0.30,
         P_['stinco_' + lato])
for m in list(bpy.data.materials):
    if not m.users:
        bpy.data.materials.remove(m)


def esporta(percorso):
    # il solo kart col casco, senza il pilota di prova: si userà quando si fa il gioco
    bpy.ops.object.select_all(action='DESELECT')
    for o in K.objects:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=percorso, export_format='GLB', use_selection=True, export_yup=True,
                              export_apply=True)


if __name__ == '__main__':
    from kart_attrezzi import luce_e_camera
    luce_e_camera((2.3, -2.5, 1.55), (0, -0.05, 0.42), 45, pavimento='#8d9296')
    tri = sum(len(p.vertices) - 2 for o in K.objects if o.type == 'MESH' for p in o.data.polygons)
    dis = sum(len(o.data.materials) for o in K.objects if o.type == 'MESH')
    print(f'kart: {tri} triangoli, {dis} disegni')
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(QUI, 'kart.blend'), compress=True)
