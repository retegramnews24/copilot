# Mosse del barman della sala poker (docs/poker.md, «Mosse del barman»): stile classico elegante (scelta del
# proprietario, 8 dicembre 2026). Si lancia in Blender col file blender/barman-mosse.blend aperto (la sala collegata
# da sala-poker.blend, il tavolo da poker.blend, il personaggio da personaggio.blend con gilet e papillon): prepara
# perni, colori e attrezzi, rifà tutte le chiavi delle mosse sulla linea del tempo (una dopo l'altra, un marcatore col
# nome) e scrive public/lobby3d/models/barman-mosse.json per il gioco (public/lobby3d/barman.js).
#
# Il personaggio guarda verso il suo +Y e la sua destra è +X: la mano destra vera è braccio_L / avambraccio_L (nel
# gioco arms[1], elbows[1]). Qui «dx» e «sx» sono la destra e la sinistra vere.
# Ogni mossa ha la sua base: il punto dove sta il barman all'inizio (piedi a terra) e la direzione in cui guarda.
# Le chiavi dicono, rispetto alla base (avanti, destra, su, in metri): la posa del corpo (gradi per pezzo; av, de, giu:
# quanto si sposta e quanto scende; gira: gradi verso sinistra), dove sta il pugno di ogni mano e dove punta il
# pollice. La cosa in mano sta lungo il pollice (una bottiglia è dritta col pollice in su). Braccio e avambraccio li
# calcola lo script (il gomito va in basso, in fuori e un po' indietro; l'avambraccio si gira sul suo asse).
import json
import math
import os

import bpy
from mathutils import Euler, Matrix, Quaternion, Vector

O = bpy.data.objects
D = math.radians
QUI = os.path.dirname(bpy.data.filepath)
REPO = os.path.dirname(QUI)
L1, L2 = 0.28, 0.245  # spalla-gomito, gomito-centro del pugno (la mano è un cubo da 17 cm in fondo all'avambraccio)
FPS = 30
PEZZI = ['busto', 'testa', 'braccio_L', 'braccio_R', 'avambraccio_L', 'avambraccio_R', 'coscia_L', 'coscia_R',
         'stinco_L', 'stinco_R']
LATO = {'dx': 'L', 'sx': 'R'}
PIANO = 0.9215  # piano di lavoro
BANCO = (3.32, -0.4)  # il posto del barman (nel gioco BANCO, z = -Y)
SCALA = dict(x=3.84, z=2.78, fuori=0.48, gradini=(0.35, 0.70, 1.05, 1.40), chiusa=-0.10)


def lato_scala(h):
    """x del montante della scala aperta all'altezza h da terra, rispetto alla barra"""
    return -SCALA['fuori'] * (1 - h / SCALA['z'])


def gradino(h):
    """centro del gradino all'altezza h (X della sala)"""
    return SCALA['x'] + lato_scala(h) - 0.075


# ---------------- le cose che il barman prende: copie locali (quelle della sala collegata si nascondono)
# nome nel gioco: (oggetto della sala da copiare, presa nel pugno). Presa: dove sta l'origine della cosa e come è
# girata nelle coordinate dell'avambraccio (pugno in (0, 0, -0,245), pollice +Y, dita -Z): (posizione, colonne X Y Z).
SU_POLLICE = ((1, 0, 0), (0, 0, -1), (0, 1, 0))  # la cosa dritta lungo il pollice: +Z della cosa → +Y dell'avambraccio
GIU_POLLICE = ((0, 1, 0), (1, 0, 0), (0, 0, -1))  # coricata (lungo X) che punta in giù: -X della cosa → -Y
PRESE = {
    'bottiglia': ('bottiglia_amaro', (0, -0.11, -0.245), SU_POLLICE),
    'bottiglia_media': ('bottiglia_vermouth', (0, -0.11, -0.245), SU_POLLICE),
    'bottiglia_alta': ('bottiglia_prosecco', (0, -0.11, -0.245), SU_POLLICE),
    'bicchiere': ('bicchiere_tumbler', (0, -0.045, -0.245), SU_POLLICE),
    'vecchio': ('bicchiere_tumbler', (0, -0.045, -0.245), SU_POLLICE),  # nel gioco: il whisky del tavolo
    'shaker': ('attrezzo_shaker', (0, -0.09, -0.245), SU_POLLICE),
    'mixing': ('attrezzo_mixing', (0, -0.07, -0.245), SU_POLLICE),
    'jigger': ('attrezzo_jigger', (0, -0.035, -0.245), SU_POLLICE),
    'colino': ('attrezzo_colino', (0, -0.0015, -0.325), ((0, 0, 1), (1, 0, 0), (0, 1, 0))),
    'cucchiaio': ('attrezzo_cucchiaio', (0, -0.08, -0.239), GIU_POLLICE),
    'pestello': ('attrezzo_pestello', (0, -0.03, -0.232), GIU_POLLICE),
    'paletta': ('attrezzo_paletta', (0, -0.02, -0.335), ((-1, 0, 0), (0, 0, 1), (0, 1, 0))),
    'panno': ('panno_barman', (0, 0, -0.245), SU_POLLICE),
    'guarnizione': ('fetta_arancia', (0, 0.02, -0.25), SU_POLLICE),
}


def presa(nome):
    _, p, c = PRESE[nome]
    m = Matrix((c[0], c[1], c[2])).transposed().to_4x4()
    m.translation = Vector(p)
    return m


def copia(nome_sala, nome):
    """copia locale di un pezzo della sala collegata, che invece si nasconde"""
    lib = next((o for o in O if o.name == nome_sala and o.library), None)
    if lib:
        lib.hide_set(True)
    loc = O.get('m_' + nome)
    if loc:
        return loc
    src = lib or O.get(nome_sala)
    if src is None:
        return None
    o = bpy.data.objects.new('m_' + nome, src.data)
    o.matrix_world = src.matrix_world.copy()
    bpy.data.collections['barman'].objects.link(o)
    o.rotation_mode = 'QUATERNION'
    return o


def prepara():
    def figlio(o, padre):
        if o.parent == padre:
            return
        mw = o.matrix_world.copy()
        o.parent = padre
        o.matrix_parent_inverse = Matrix.Identity(4)
        o.matrix_world = mw
    bpy.context.view_layer.update()
    for n in ('braccio_L', 'braccio_R', 'testa'):
        figlio(O[n], O['busto'])
    for lato in 'LR':  # gomiti e ginocchia: perno senza correzioni, come nel gioco
        for figlio_, padre in (('avambraccio_', 'braccio_'), ('stinco_', 'coscia_')):
            o = O[figlio_ + lato]
            o.parent = None
            figlio(o, O[padre + lato])
    # nella sala collegata c'è il barman fermo di prova (per vedere le misure): qui c'è quello vero, quello si nasconde
    for o in O:
        if o.library and o.name.startswith('barman_'):
            o.hide_set(True)
    t = O.get('tavolo (collegato)')  # il tavolo c'è già nella sala collegata
    if t:
        bpy.data.objects.remove(t, do_unlink=True)
    for n in PEZZI:
        O[n].rotation_mode = 'QUATERNION'
    O['personaggio'].rotation_mode = 'XYZ'
    # colori del barman come nel gioco: camicia bianca, pantaloni e dettagli neri
    for nome, col in (('pg_hoodie', '#f4f2ec'), ('pg_pants', '#16161a'), ('pg_accent', '#16161a'),
                      ('pg_hair', '#2a1a10'), ('pg_skin', '#c98d62')):
        m = bpy.data.materials.get((nome, None))
        if m and m.node_tree:
            b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
            h = col.lstrip('#')
            rgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
            rgb = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
            b.inputs['Base Color'].default_value = (*rgb, 1)
    for nome, (sala, _, _) in PRESE.items():
        copia(sala, nome)
    copia('scala_bar', 'scala')
    sc = bpy.context.scene
    sc.render.fps = FPS


# ---------------- basi, assi e cinematica delle braccia
BASE = {'x': BANCO[0], 'y': BANCO[1], 'giro': 90.0}  # la base della mossa che si sta facendo (giro: gradi su Z)


def assi_base():
    g = D(BASE['giro'])
    av = Vector((-math.sin(g), math.cos(g), 0))
    de = Vector((math.cos(g), math.sin(g), 0))
    return av, de, Vector((0, 0, 1))


def nel_mondo(p, punto=True):
    av, de, su = assi_base()
    v = av * p[0] + de * p[1] + su * p[2]
    return Vector((BASE['x'], BASE['y'], 0)) + v if punto else v.normalized()


def nella_base(v, punto=True):
    av, de, su = assi_base()
    if punto:
        v = v - Vector((BASE['x'], BASE['y'], 0))
    return (v.dot(av), v.dot(de), v.dot(su))


def corpo(posa):
    for n in PEZZI:
        if n.startswith(('braccio', 'avambraccio')):
            continue
        O[n].rotation_quaternion = Euler(tuple(D(a) for a in posa.get(n, (0, 0, 0))), 'XYZ').to_quaternion()
    r = O['personaggio']
    r.location = nel_mondo((posa.get('av', 0), posa.get('de', 0), -posa.get('giu', 0)))
    r.rotation_euler = (0, 0, D(BASE['giro'] + posa.get('gira', 0)))
    bpy.context.view_layer.update()


def giu_braccio(lato, avanti=8, gomito=14):
    O['braccio_' + LATO[lato]].rotation_quaternion = Euler((D(avanti), 0, 0)).to_quaternion()
    O['avambraccio_' + LATO[lato]].rotation_quaternion = Euler((D(gomito), 0, 0)).to_quaternion()


def mano(lato, G, A, polo=None):
    """pugno della mano in G (mondo), pollice verso A (mondo, si usa la parte di traverso all'avambraccio)"""
    b, a = O['braccio_' + LATO[lato]], O['avambraccio_' + LATO[lato]]
    bpy.context.view_layer.update()
    m = O['personaggio'].matrix_world.to_3x3()
    avr, der = m @ Vector((0, 1, 0)), m @ Vector((1, 0, 0))
    fuori = der if lato == 'dx' else -der
    if polo is None:
        polo = (Vector((0, 0, -1)) + fuori * 0.45 - avr * 0.3).normalized()
    S = b.matrix_world.translation.copy()
    d = G - S
    dist = max(abs(L1 - L2) + 1e-3, min(d.length, L1 + L2 - 1e-3))
    dirn = d.normalized()
    ang = math.acos(max(-1, min(1, (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist))))
    asse = dirn.cross(polo)
    asse = asse.normalized() if asse.length > 1e-6 else fuori.normalized()
    u1 = (Matrix.Rotation(ang, 3, asse) @ dirn).normalized()
    E = S + u1 * L1
    f = (S + dirn * dist - E).normalized()
    zl = -u1
    yl = f - u1 * f.dot(u1)
    yl = yl.normalized() if yl.length > 1e-6 else polo.cross(u1).normalized()
    xl = yl.cross(zl)
    Rb = Matrix((xl, yl, zl)).transposed()
    Rp = b.parent.matrix_world.to_3x3().normalized()
    b.rotation_quaternion = (Rp.inverted() @ Rb).to_quaternion()
    piega = math.acos(max(-1, min(1, u1.dot(f))))
    Rx = Matrix.Rotation(piega, 3, 'X')
    Rf0 = Rb @ Rx
    A = Vector(A)
    yd = A - f * A.dot(f)
    giro = 0.0
    if yd.length > 1e-4:
        loc = Rf0.inverted() @ yd.normalized()
        giro = math.atan2(-loc.x, loc.y)
    a.rotation_quaternion = (Rx @ Matrix.Rotation(giro, 3, 'Z')).to_quaternion()
    bpy.context.view_layer.update()
    return (pugno(lato) - G).length


def pugno(lato):
    return O['avambraccio_' + LATO[lato]].matrix_world @ Vector((0, 0, -0.245))


def con(base, **k):
    d = dict(base)
    d.update(k)
    return d


def sopra(p, dz):
    return (p[0], p[1], p[2] + dz)


# ---------------- pose e posti (nella base della mossa: avanti, destra, su)
SU = (0, 0, 1)
FERMO = {'busto': (-5, 0, 0), 'testa': (6, 0, 0)}
CHINO = {'busto': (-22, 0, 0), 'testa': (14, 0, 0)}
GINOCCHIA = {'coscia_L': (28, 0, 0), 'stinco_L': (-52, 0, 0), 'coscia_R': (28, 0, 0), 'stinco_R': (-52, 0, 0)}
POSTO = (0.36, 0.0, PIANO)  # dove si fa la bevanda (BICCHIERE_QUI nel gioco)
POSTO_DX = (0.36, 0.2, PIANO)  # il bicchiere accanto, quando si shakera o si mescola
RIPOSO_DX = ((0.3, 0.14, 0.97), SU)
RIPOSO_SX = ((0.3, -0.14, 0.97), SU)
IN_MANO = ((0.25, 0.16, 1.1), SU)  # bottiglia o bicchiere pronto, davanti a destra
VERSA = (0.0, -0.6, -0.8)  # pollice (e collo della bottiglia) in giù verso sinistra


def attrezzo(nome, alto=0.0):
    """dove sta il pugno per prendere un attrezzo dal piano (la sua presa, nella base)"""
    o = O['m_' + nome]
    p = o.matrix_world @ presa(nome).inverted() @ Vector((0, 0, -0.245))
    return nella_base(p + Vector((0, 0, alto)))


# ogni mossa: base (x, y, giro), cosa c'è in mano all'inizio, chiavi, eventi, giro da ripetere (fotogrammi)
# chiave: (fotogramma, posa, dx, sx, scala) — mano: (pugno, pollice) oppure None (braccio giù); scala: (destra,
# apertura 0 chiusa .. 1 aperta) oppure None
# eventi: (fotogramma, 'prendi', mano, cosa) · (fotogramma, 'lascia', mano, 'qui' | 'riposo') · (fotogramma, nome)
def mosse():
    M = []
    b0 = (BANCO[0], BANCO[1], 90.0)
    # riposo: in piedi dietro il bancone, i pugni appoggiati al piano, respira
    M.append(('riposo', b0, {}, [
        (0, FERMO, RIPOSO_DX, RIPOSO_SX, None),
        (20, con(FERMO, busto=(-6, 0, 0), giu=0.004), RIPOSO_DX, RIPOSO_SX, None),
        (40, FERMO, RIPOSO_DX, RIPOSO_SX, None)], [], (0, 40)))
    # asciuga un bicchiere col panno (sinistra il bicchiere, destra il panno che gira dentro)
    g = (0.27, -0.04, 1.12)
    kk = []
    for i, f in enumerate(range(0, 49, 6)):
        a = i * math.pi / 2
        kk.append((f, con(FERMO, testa=(14, 0, 0)), ((g[0] + 0.02 * math.cos(a), g[1] + 0.05 + 0.02 * math.sin(a),
                                                     g[2] + 0.06), (0.0, -0.3, -0.95)),
                   ((g[0], g[1] - 0.04, g[2] - 0.04), (0.0, 0.3, 0.95)), None))
    M.append(('asciuga', b0, {'sx': 'bicchiere', 'dx': 'panno'}, kk, [], (0, 48)))
    # prende un bicchiere dalla rastrelliera sotto il piano e lo mette al posto (o accanto, a destra)
    for nome, dove in (('bicchiere', POSTO), ('bicchiere_destra', POSTO_DX)):
        M.append((nome, b0, {}, [
            (0, FERMO, RIPOSO_DX, RIPOSO_SX, None),
            (10, con(CHINO, busto=(-38, 0, 0), giu=0.16, **GINOCCHIA), ((0.3, 0.06, 0.55), SU), None, None),
            (14, con(CHINO, busto=(-38, 0, 0), giu=0.16, **GINOCCHIA), ((0.31, 0.06, 0.57), SU), None, None),
            (24, con(FERMO, busto=(-10, 0, 0)), ((0.3, 0.12, 1.05), SU), None, None),
            (32, con(CHINO, busto=(-16, 0, 0)), (sopra(dove, 0.045), SU), RIPOSO_SX, None),
            (40, FERMO, RIPOSO_DX, RIPOSO_SX, None)],
            [(14, 'prendi', 'dx', 'bicchiere'), (32, 'lascia', 'dx', 'qui')], None))
    # prende lo shaker o il mixing glass dal piano (alla sua sinistra) e lo mette al posto, dove si fa la bevanda
    for nome, cosa, alto in (('prendi_shaker', 'shaker', 0.09), ('prendi_mixing', 'mixing', 0.07)):
        rp = attrezzo(cosa)
        M.append((nome, b0, {}, [
            (0, FERMO, RIPOSO_DX, RIPOSO_SX, None),
            (8, con(CHINO, busto=(-22, 0, 8)), RIPOSO_DX, (rp, SU), None),
            (10, con(CHINO, busto=(-22, 0, 8)), RIPOSO_DX, (rp, SU), None),
            (20, con(CHINO), RIPOSO_DX, (sopra(POSTO, alto), SU), None),
            (22, con(CHINO), RIPOSO_DX, (sopra(POSTO, alto), SU), None),
            (30, FERMO, RIPOSO_DX, RIPOSO_SX, None)],
            [(10, 'prendi', 'sx', cosa), (22, 'lascia', 'sx', 'qui')], None))
    # ghiaccio: un passo a destra, paletta nel pozzetto, versa nel recipiente al posto, la rimette
    pal = attrezzo('paletta')
    M.append(('ghiaccio', b0, {}, [
        (0, FERMO, RIPOSO_DX, RIPOSO_SX, None),
        (10, con(CHINO, de=0.2), (pal, (0, -0.2, 1)), RIPOSO_SX, None),
        (13, con(CHINO, de=0.2), (pal, (0, -0.2, 1)), RIPOSO_SX, None),
        (22, con(CHINO, de=0.2, busto=(-26, 0, 0)), ((0.36, 0.5, 1.0), (0.4, -0.3, 0.85)), RIPOSO_SX, None),
        (28, con(CHINO, de=0.2), ((0.34, 0.48, 1.1), (0, -0.2, 1)), RIPOSO_SX, None),
        (36, con(CHINO, de=0.05), ((0.36, 0.16, 1.14), (0, -0.2, 1)), RIPOSO_SX, None),
        (42, con(CHINO, de=0.05), ((0.36, 0.14, 1.12), (0, -0.85, 0.3)), RIPOSO_SX, None),
        (50, con(CHINO, de=0.2), (pal, (0, -0.2, 1)), RIPOSO_SX, None),
        (60, FERMO, RIPOSO_DX, RIPOSO_SX, None)],
        [(13, 'prendi', 'dx', 'paletta'), (42, 'ghiaccio'), (50, 'lascia', 'dx', 'riposo')], None))
    # bottiglie della mensola bassa: si gira, fa un passo verso il mobile, prende la bottiglia e torna
    # (la bottiglia sta 25 cm alla destra del barman girato: nella base, destra -0,25, dietro 0,645)
    bb = (BANCO[0], -0.45, 90.0)
    for nome, alto in (('prendi_bassa', 1.463),):
        bot = (-0.645, -0.25, alto + 0.11)
        M.append((nome, bb, {}, [
            (0, FERMO, RIPOSO_DX, RIPOSO_SX, None),
            (10, con(FERMO, gira=180, av=-0.1), ((-0.15, -0.2, 1.2), SU), None, None),
            (18, con(CHINO, gira=180, av=-0.14, busto=(-20, 0, 0), testa=(-6, 0, 0)), (bot, SU), None, None),
            (22, con(CHINO, gira=180, av=-0.14, busto=(-20, 0, 0), testa=(-6, 0, 0)), (bot, SU), None, None),
            (30, con(FERMO, gira=180, av=-0.1), ((-0.35, -0.2, 1.3), SU), None, None),
            (40, FERMO, IN_MANO, RIPOSO_SX, None),
            (44, FERMO, IN_MANO, RIPOSO_SX, None)],
            [(22, 'prendi', 'dx', 'bottiglia')], None))
    # mensole in mezzo e in alto, con la scala: girato verso il mobile la apre, sale, prende, scende, la chiude
    for nome, alto, passi in (('sali_media', 1.913, 2), ('sali_alta', 2.363, 3)):
        bot = (-0.645, -0.25, alto + 0.11)
        cosa = 'bottiglia_media' if passi == 2 else 'bottiglia_alta'
        stile = lambda h, s: (-(SCALA['x'] + lato_scala(h) - BANCO[0]), s, h)  # montante (s = ±0,2)
        kk = [(0, FERMO, RIPOSO_DX, RIPOSO_SX, (0, 0)),
              (8, con(FERMO, gira=180, av=0.18), (stile(1.2, -0.2), SU), (stile(1.2, 0.2), SU), (0, 0)),
              (16, con(FERMO, gira=180, av=0.16, busto=(4, 0, 0)), (stile(1.2, -0.2), SU), (stile(1.2, 0.2), SU),
               (0, 1))]
        f = 16
        for p in range(1, passi + 1):
            h = SCALA['gradini'][p - 1]
            av = -(gradino(h) - BANCO[0]) + 0.02
            gamba = 'coscia_L' if p % 2 else 'coscia_R'
            stinco = gamba.replace('coscia', 'stinco')
            kk.append((f + 4, con(FERMO, gira=180, av=av + 0.05, giu=-(h - 0.2), **{gamba: (60, 0, 0),
                                                                                 stinco: (-80, 0, 0)}),
                       (stile(h + 1.25, -0.2), SU), (stile(h + 1.15, 0.2), SU), (0, 1)))
            kk.append((f + 8, con(FERMO, gira=180, av=av, giu=-h), (stile(h + 1.3, -0.2), SU),
                       (stile(h + 1.2, 0.2), SU), (0, 1)))
            f += 8
        su_ = SCALA['gradini'][passi - 1]
        av = -(gradino(su_) - BANCO[0]) + 0.02
        presa_f = f + 10
        kk += [(f + 8, con(FERMO, gira=180, av=av, giu=-su_, busto=(-14, 0, 0), testa=(-10, 0, 0)), (bot, SU),
                (stile(su_ + 1.2, 0.2), SU), (0, 1)),
               (presa_f, con(FERMO, gira=180, av=av, giu=-su_, busto=(-14, 0, 0), testa=(-10, 0, 0)), (bot, SU),
                (stile(su_ + 1.2, 0.2), SU), (0, 1)),
               (f + 18, con(FERMO, gira=180, av=av, giu=-su_), ((bot[0] + 0.3, -0.2, bot[2] - 0.1), SU),
                (stile(su_ + 1.2, 0.2), SU), (0, 1))]
        f += 18
        for p in range(passi, 0, -1):
            h = SCALA['gradini'][p - 2] if p > 1 else 0.0
            av = -(gradino(h) - BANCO[0]) + 0.02 if p > 1 else 0.16
            kk.append((f + 8, con(FERMO, gira=180, av=av, giu=-h), ((-0.25, -0.18, h + 1.1), SU),
                       (stile(h + 1.2, 0.2), SU), (0, 1)))
            f += 8
        kk += [(f + 8, con(FERMO, gira=180, av=0.18), ((-0.1, -0.18, 1.15), SU), (stile(1.2, 0.2), SU), (0, 0)),
               (f + 18, FERMO, IN_MANO, RIPOSO_SX, (0, 0)),
               (f + 22, FERMO, IN_MANO, RIPOSO_SX, (0, 0))]
        M.append((nome, bb, {}, kk, [(presa_f, 'prendi', 'dx', cosa)], None))
    # versa dalla bottiglia nel recipiente al posto (col beccuccio: il collo sopra il bordo)
    M.append(('versa', b0, {'dx': 'bottiglia'}, [
        (0, FERMO, IN_MANO, RIPOSO_SX, None),
        (10, con(CHINO), ((0.36, 0.14, 1.22), SU), ((0.36, -0.08, 0.97), SU), None),
        (16, con(CHINO), ((0.36, 0.13, 1.22), VERSA), ((0.36, -0.08, 0.97), SU), None),
        (28, con(CHINO), ((0.36, 0.12, 1.21), VERSA), ((0.36, -0.08, 0.97), SU), None),
        (34, con(CHINO), ((0.36, 0.14, 1.22), SU), ((0.36, -0.08, 0.97), SU), None),
        (42, FERMO, IN_MANO, RIPOSO_SX, None)], [(16, 'versa'), (28, 'basta')], None))
    # dosa col jigger: la sinistra lo tiene sopra il recipiente, la destra versa dalla bottiglia, poi la sinistra lo
    # rovescia nel recipiente e lo rimette
    jig = attrezzo('jigger')
    sopra_posto = (0.36, -0.05, 1.12)
    M.append(('dosa', b0, {'dx': 'bottiglia'}, [
        (0, FERMO, IN_MANO, RIPOSO_SX, None),
        (8, con(CHINO), IN_MANO, (jig, SU), None),
        (10, con(CHINO), IN_MANO, (jig, SU), None),
        (18, con(CHINO), ((0.33, 0.12, 1.26), SU), (sopra_posto, SU), None),
        (22, con(CHINO), ((0.35, 0.11, 1.27), VERSA), (sopra_posto, SU), None),
        (34, con(CHINO), ((0.35, 0.10, 1.26), VERSA), (sopra_posto, SU), None),
        (38, con(CHINO), IN_MANO, (sopra_posto, SU), None),
        (44, con(CHINO), IN_MANO, ((0.36, -0.03, 1.09), (0, 0.8, -0.6)), None),
        (50, con(CHINO), IN_MANO, (sopra_posto, SU), None),
        (56, con(CHINO), IN_MANO, (jig, SU), None),
        (62, FERMO, IN_MANO, RIPOSO_SX, None)],
        [(10, 'prendi', 'sx', 'jigger'), (22, 'versa'), (34, 'basta'), (44, 'versa'), (56, 'lascia', 'sx', 'riposo')],
        None))
    # stappa le bollicine (la sinistra gira il tappo, botto) e versa piano nel flute
    M.append(('stappa', b0, {'dx': 'bottiglia_alta'}, [
        (0, FERMO, IN_MANO, RIPOSO_SX, None),
        (8, FERMO, ((0.3, 0.12, 1.12), (0, -0.5, 0.85)), ((0.32, -0.05, 1.32), (0, 0, 1)), None),
        (16, FERMO, ((0.3, 0.12, 1.12), (0, -0.5, 0.85)), ((0.32, -0.06, 1.32), (0.5, 0, 0.85)), None),
        (24, FERMO, ((0.3, 0.12, 1.12), (0, -0.5, 0.85)), ((0.32, -0.06, 1.32), (-0.5, 0, 0.85)), None),
        (30, FERMO, ((0.3, 0.12, 1.12), (0, -0.5, 0.85)), ((0.32, -0.08, 1.36), (0, 0, 1)), None),
        (36, FERMO, ((0.3, 0.12, 1.12), (0, -0.5, 0.85)), ((0.3, -0.25, 1.2), SU), None),
        (44, con(CHINO), ((0.36, 0.14, 1.24), VERSA), ((0.36, -0.08, 0.97), SU), None),
        (60, con(CHINO), ((0.36, 0.13, 1.23), VERSA), ((0.36, -0.08, 0.97), SU), None),
        (66, con(CHINO), ((0.36, 0.14, 1.24), SU), RIPOSO_SX, None),
        (74, FERMO, IN_MANO, RIPOSO_SX, None)],
        [(32, 'tappo'), (44, 'versa'), (60, 'basta')], None))
    # shakera: lo shaker (al posto) a due mani davanti alla spalla destra, il coperchio verso di sé (la destra sul
    # corpo, la sinistra sul coperchio), avanti e indietro; poi lo rimette giù
    asse = Vector((-0.5, -0.1, 0.85)).normalized()
    sh = lambda p: (((p[0], p[1], p[2]), tuple(asse)), (tuple(Vector(p) + asse * 0.16), tuple(asse)))
    kk = [(0, FERMO, RIPOSO_DX, RIPOSO_SX, None),
          (8, con(CHINO), (sopra(POSTO, 0.09), SU), (sopra(POSTO, 0.24), (0, 0.3, 1)), None),
          (10, con(CHINO), (sopra(POSTO, 0.09), SU), (sopra(POSTO, 0.24), (0, 0.3, 1)), None),
          (20, con(FERMO, busto=(-4, 0, -8), testa=(8, 0, 6)), *sh((0.26, 0.08, 1.36)), None)]
    for i, f in enumerate(range(26, 59, 4)):
        k = i % 2
        kk.append((f, con(FERMO, busto=(-4, 0, -8), testa=(8, 0, 6)),
                   *sh((0.3 - 0.12 * k, 0.08, 1.33 + 0.08 * k)), None))
    kk += [(66, con(CHINO), (sopra(POSTO, 0.09), SU), (sopra(POSTO, 0.24), (0, 0.3, 1)), None),
           (68, con(CHINO), (sopra(POSTO, 0.09), SU), (sopra(POSTO, 0.24), (0, 0.3, 1)), None),
           (76, FERMO, RIPOSO_DX, RIPOSO_SX, None)]
    M.append(('shaker', b0, {}, kk, [(10, 'prendi', 'dx', 'shaker'), (68, 'lascia', 'dx', 'qui')], (26, 58)))
    # mescola col cucchiaio nel mixing glass (la sinistra lo tiene fermo)
    cuc = attrezzo('cucchiaio')
    tieni = ((0.36, -0.06, 0.99), SU)
    girato = con(CHINO, busto=(-26, 0, 20), testa=(14, 0, -12))  # il busto girato a sinistra verso il cucchiaio
    kk = [(0, FERMO, RIPOSO_DX, RIPOSO_SX, None),
          (8, girato, (cuc, (-1, 0, 0.2)), tieni, None),
          (10, girato, (cuc, (-1, 0, 0.2)), tieni, None),
          (20, con(CHINO), ((0.36, 0.0, 1.24), SU), tieni, None)]
    for i, f in enumerate(range(24, 57, 3)):
        a = i * math.pi / 2
        kk.append((f, con(CHINO), ((0.36 + 0.015 * math.cos(a), 0.015 * math.sin(a), 1.22), SU), tieni, None))
    kk += [(62, con(CHINO), ((0.36, 0.0, 1.26), SU), tieni, None),
           (70, girato, (cuc, (-1, 0, 0.2)), tieni, None),
           (72, girato, (cuc, (-1, 0, 0.2)), tieni, None),
           (80, FERMO, RIPOSO_DX, RIPOSO_SX, None)]
    M.append(('mescola', b0, {}, kk, [(10, 'prendi', 'dx', 'cucchiaio'), (72, 'lascia', 'dx', 'riposo')], (24, 57)))
    # pesta: un passo a sinistra a prendere il pestello, pesta nel bicchiere (la destra lo tiene), lo rimette
    pes = attrezzo('pestello')
    kk = [(0, FERMO, RIPOSO_DX, RIPOSO_SX, None),
          (8, con(CHINO, de=-0.35), RIPOSO_DX, ((pes[0], pes[1], pes[2]), (-1, 0, 0.3)), None),
          (10, con(CHINO, de=-0.35), RIPOSO_DX, ((pes[0], pes[1], pes[2]), (-1, 0, 0.3)), None),
          (18, con(CHINO), ((0.36, 0.06, 0.97), SU), ((0.36, -0.02, 1.2), SU), None)]
    for i, f in enumerate(range(22, 53, 5)):
        k = i % 2
        kk.append((f, con(CHINO, busto=(-24 - 4 * k, 0, 0)), ((0.36, 0.06, 0.97), SU),
                   ((0.36, -0.02, 1.2 - 0.08 * k), (0.1 * k, 0, 1)), None))
    kk += [(58, con(CHINO, de=-0.35), RIPOSO_DX, ((pes[0], pes[1], pes[2]), (-1, 0, 0.3)), None),
           (60, con(CHINO, de=-0.35), RIPOSO_DX, ((pes[0], pes[1], pes[2]), (-1, 0, 0.3)), None),
           (68, FERMO, RIPOSO_DX, RIPOSO_SX, None)]
    M.append(('pesta', b0, {}, kk, [(10, 'prendi', 'sx', 'pestello'), (60, 'lascia', 'sx', 'riposo')], (22, 52)))
    # filtra: la sinistra mette il colino sul recipiente, la destra lo inclina verso il bicchiere accanto
    col = attrezzo('colino')
    M.append(('filtra', b0, {}, [
        (0, FERMO, RIPOSO_DX, RIPOSO_SX, None),
        (8, con(CHINO), RIPOSO_DX, (col, (0, 0, 1)), None),
        (10, con(CHINO), RIPOSO_DX, (col, (0, 0, 1)), None),
        (18, con(CHINO), ((0.36, 0.04, 1.0), SU), ((0.34, -0.06, 1.12), (0, 0.2, 1)), None),
        (20, con(CHINO), ((0.36, 0.04, 1.0), SU), ((0.34, -0.06, 1.12), (0, 0.2, 1)), None),
        (30, con(CHINO), ((0.36, 0.06, 1.16), (0, 0.85, -0.45)), ((0.36, 0.14, 1.2), (0, 0.85, -0.45)), None),
        (44, con(CHINO), ((0.36, 0.07, 1.15), (0, 0.9, -0.5)), ((0.36, 0.15, 1.19), (0, 0.9, -0.5)), None),
        (50, con(CHINO), ((0.36, 0.04, 1.0), SU), ((0.34, -0.06, 1.12), (0, 0.2, 1)), None),
        (52, con(CHINO), ((0.36, 0.04, 1.0), SU), ((0.34, -0.06, 1.12), (0, 0.2, 1)), None),
        (58, con(CHINO), RIPOSO_DX, (col, (0, 0, 1)), None),
        (60, con(CHINO), RIPOSO_DX, (col, (0, 0, 1)), None),
        (68, FERMO, RIPOSO_DX, RIPOSO_SX, None)],
        [(10, 'prendi', 'sx', 'colino'), (20, 'prendi', 'dx', 'recipiente'), (30, 'versa'), (44, 'basta'),
         (52, 'lascia', 'dx', 'qui'), (60, 'lascia', 'sx', 'riposo')], None))
    # guarnisce: passo a destra al vassoio delle guarnizioni, la mette sul bordo del bicchiere (al posto o accanto)
    for nome, dove in (('guarnisce', POSTO), ('guarnisce_destra', POSTO_DX)):
        M.append((nome, b0, {}, [
            (0, FERMO, RIPOSO_DX, RIPOSO_SX, None),
            (12, con(CHINO, de=0.6), ((0.37, 1.12, 0.99), SU), RIPOSO_SX, None),
            (15, con(CHINO, de=0.6), ((0.37, 1.12, 0.99), SU), RIPOSO_SX, None),
            (28, con(CHINO), ((dove[0], dove[1] + 0.05, 1.08), SU), RIPOSO_SX, None),
            (32, con(CHINO), ((dove[0], dove[1] + 0.04, 1.06), SU), RIPOSO_SX, None),
            (42, FERMO, RIPOSO_DX, RIPOSO_SX, None)],
            [(15, 'prendi', 'dx', 'guarnizione'), (32, 'lascia', 'dx', 'bicchiere')], None))
    # pronto: prende il bicchiere finito (al posto o accanto) e lo tiene davanti a destra per portarlo
    for nome, dove in (('pronto', POSTO), ('pronto_destra', POSTO_DX)):
        M.append((nome, b0, {}, [
            (0, FERMO, RIPOSO_DX, RIPOSO_SX, None),
            (8, con(CHINO), (sopra(dove, 0.045), SU), RIPOSO_SX, None),
            (10, con(CHINO), (sopra(dove, 0.045), SU), RIPOSO_SX, None),
            (20, FERMO, IN_MANO, None, None)], [(10, 'prendi', 'dx', 'bicchiere')], None))
    # pose da tenere camminando: col bicchiere a destra, col bicchiere vecchio a sinistra, la mano sulla scala
    M.append(('porta', b0, {'dx': 'bicchiere'}, [(0, FERMO, IN_MANO, None, None), (1, FERMO, IN_MANO, None, None)],
              [], None))
    M.append(('porta_vecchio', b0, {'sx': 'vecchio'},
              [(0, FERMO, None, ((0.24, -0.16, 1.02), SU), None), (1, FERMO, None, ((0.24, -0.16, 1.02), SU), None)],
              [], None))
    # al bancone: si sporge sul piano e lo appoggia davanti allo sgabello (X 2,55: postoBicchiere nel gioco)
    M.append(('porge_bancone', b0, {'dx': 'bicchiere'}, [
        (0, FERMO, IN_MANO, None, None),
        (10, con(FERMO, av=0.17, busto=(-26, 0, 0), testa=(18, 0, 0)), ((0.6, 0.04, 1.2), SU), RIPOSO_SX, None),
        (20, con(FERMO, av=0.17, busto=(-28, 0, 0), testa=(20, 0, 0)), ((0.77, 0.0, 1.101 + 0.045), SU),
         RIPOSO_SX, None),
        (22, con(FERMO, av=0.17, busto=(-28, 0, 0), testa=(20, 0, 0)), ((0.77, 0.0, 1.101 + 0.045), SU),
         RIPOSO_SX, None),
        (32, con(FERMO, av=0.1, busto=(-12, 0, 0)), ((0.45, 0.12, 1.1), SU), RIPOSO_SX, None),
        (42, FERMO, RIPOSO_DX, RIPOSO_SX, None)], [(22, 'lascia', 'dx', 'qui')], None))
    # al tavolo (posto 4): girato verso il centro del tavolo, la sinistra toglie il bicchiere dal portabicchieri, la
    # destra ci mette il nuovo, si raddrizza col vecchio in mano
    bt = (-2.275, -0.246, -90.0)
    coppa = (0.58, -0.073, 0.7285)
    M.append(('appoggia_tavolo', bt, {'dx': 'bicchiere'}, [
        (0, FERMO, IN_MANO, None, None),
        (12, con(FERMO, busto=(-36, 0, 0), testa=(24, 0, 0), giu=0.08, **GINOCCHIA), IN_MANO,
         (sopra(coppa, 0.045), SU), None),
        (16, con(FERMO, busto=(-36, 0, 0), testa=(24, 0, 0), giu=0.08, **GINOCCHIA), IN_MANO,
         (sopra(coppa, 0.045), SU), None),
        (26, con(FERMO, busto=(-30, 0, 0), testa=(20, 0, 0), giu=0.08, de=-0.12, **GINOCCHIA),
         ((0.45, 0.0, 0.95), SU), ((0.32, -0.3, 0.98), SU), None),
        (34, con(FERMO, busto=(-36, 0, 0), testa=(24, 0, 0), giu=0.08, de=-0.12, **GINOCCHIA),
         (sopra(coppa, 0.045), SU), ((0.3, -0.32, 1.0), SU), None),
        (36, con(FERMO, busto=(-36, 0, 0), testa=(24, 0, 0), giu=0.08, de=-0.12, **GINOCCHIA),
         (sopra(coppa, 0.045), SU), ((0.3, -0.32, 1.0), SU), None),
        (48, con(FERMO, de=-0.05), RIPOSO_DX, ((0.24, -0.16, 1.02), SU), None),
        (56, FERMO, None, ((0.24, -0.16, 1.02), SU), None)],
        [(16, 'prendi', 'sx', 'vecchio'), (36, 'lascia', 'dx', 'qui')], None))
    # caffè: alla macchina dell'espresso (Y 2,78), girato verso il mobile: gira il portafiltro, preme, aspetta
    bc = (BANCO[0], 2.89, 90.0)
    pf = (-0.21, 0.11, 1.13)
    M.append(('caffe', bc, {}, [
        (0, FERMO, RIPOSO_DX, RIPOSO_SX, None),
        (10, con(FERMO, gira=180, av=-0.06), ((-0.15, 0.05, 1.1), SU), None, None),
        (18, con(CHINO, gira=180, av=-0.06), (pf, (-1, 0, 0.3)), None, None),
        (28, con(CHINO, gira=180, av=-0.06), (pf, (-0.7, 0.7, 0.3)), None, None),
        (36, con(CHINO, gira=180, av=-0.06), ((-0.2, 0.0, 1.05), SU), ((-0.36, -0.0, 1.3), (-1, 0, 0)), None),
        (40, con(CHINO, gira=180, av=-0.06), ((-0.2, 0.0, 1.05), SU), ((-0.38, -0.0, 1.29), (-1, 0, 0)), None),
        (48, con(FERMO, gira=180, av=-0.06), ((-0.2, 0.0, 1.05), SU), None, None),
        (86, con(FERMO, gira=180, av=-0.06, testa=(12, 0, 0)), ((-0.2, 0.0, 1.05), SU), None, None),
        (96, con(CHINO, gira=180, av=-0.06), (pf, (-0.7, 0.7, 0.3)), None, None),
        (104, con(CHINO, gira=180, av=-0.06), (pf, (-1, 0, 0.3)), None, None),
        (114, FERMO, RIPOSO_DX, RIPOSO_SX, None)], [(40, 'macina'), (86, 'caffe_pronto')], None))
    return M


# ---------------- costruzione sulla linea del tempo
def scala_in(st):
    """la scala (copia locale) nella base: destra st[0], apertura st[1] (0 chiusa, 1 aperta)"""
    s = O.get('m_scala')
    if not s or st is None:
        return
    s.location = nel_mondo((-(SCALA['x'] - BANCO[0]), st[0], SCALA['z']))
    s.rotation_mode = 'XYZ'
    s.rotation_euler = (0, SCALA['chiusa'] * (1 - st[1]), 0)


def costruisci():
    prepara()
    sc = bpy.context.scene
    for n in PEZZI + ['personaggio']:
        O[n].animation_data_clear()
    for o in O:
        if o.name.startswith('m_'):
            o.animation_data_clear()
    for m in list(sc.timeline_markers):
        sc.timeline_markers.remove(m)
    ultimo = {}
    inizio = 1
    elenco = mosse()
    for nome, base, _, chiavi, eventi, _ in elenco:
        BASE.update(x=base[0], y=base[1], giro=base[2])
        sc.timeline_markers.new(nome, frame=inizio)
        for f, posa, dx, sx, st in chiavi:
            corpo(posa)
            for lato, h in (('dx', dx), ('sx', sx)):
                if h is None:
                    giu_braccio(lato)
                else:
                    err = mano(lato, nel_mondo(h[0]), nel_mondo(h[1], False))
                    if err > 0.01:
                        print('attenzione:', nome, f, lato, 'il pugno non arriva, scarto', round(err, 3))
            scala_in(st)
            for n in PEZZI:
                q = O[n].rotation_quaternion
                if n in ultimo and ultimo[n].dot(q) < 0:
                    q.negate()
                    O[n].rotation_quaternion = q
                ultimo[n] = q.copy()
                O[n].keyframe_insert('rotation_quaternion', frame=inizio + f)
            O['personaggio'].keyframe_insert('location', frame=inizio + f)
            O['personaggio'].keyframe_insert('rotation_euler', frame=inizio + f)
            if st is not None and O.get('m_scala'):
                O['m_scala'].keyframe_insert('location', frame=inizio + f)
                O['m_scala'].keyframe_insert('rotation_euler', frame=inizio + f)
        inizio += chiavi[-1][0] + 6
    sc.frame_start, sc.frame_end = 1, inizio
    cose_in_mano(elenco)
    print('mosse:', [m[0] for m in elenco], 'fotogrammi 1 -', inizio)
    return elenco


# le cose in mano fotogramma per fotogramma (per vederle in Blender e per il gioco): stato di ogni cosa
def stati(nome, base, inizio_mano, chiavi, eventi):
    fine = chiavi[-1][0]
    mani = {'dx': inizio_mano.get('dx'), 'sx': inizio_mano.get('sx')}
    per_f = []
    ev = {}
    for e in eventi:
        ev.setdefault(e[0], []).append(e)
    for f in range(fine + 1):
        for e in ev.get(f, []):
            if e[1] == 'prendi':
                mani[e[2]] = e[3]
            elif e[1] == 'lascia':
                mani[e[2]] = None
        per_f.append(dict(mani))
    return per_f


def cose_in_mano(elenco):
    sc = bpy.context.scene
    riposo = {o.name: o.matrix_world.copy() for o in O if o.name.startswith('m_') and o.name != 'm_scala'}
    inizio = 1
    for nome, base, ini, chiavi, eventi, _ in elenco:
        BASE.update(x=base[0], y=base[1], giro=base[2])
        per_f = stati(nome, base, ini, chiavi, eventi)
        lasciate = {}
        prima = {'dx': ini.get('dx'), 'sx': ini.get('sx')}
        for f, mani in enumerate(per_f):
            sc.frame_set(inizio + f)
            for e in eventi:  # chi lascia «riposo» in questo fotogramma torna al suo posto
                if e[0] == f and e[1] == 'lascia' and e[3] == 'riposo':
                    lasciate.pop(prima[e[2]], None)
            prima = dict(mani)
            for n in riposo:
                cosa = n[2:]
                o = O[n]
                in_mano = next((l for l, c in mani.items() if c and (c == cosa or (c == 'recipiente' and
                                                                                  cosa == 'shaker'))), None)
                if in_mano:
                    av = O['avambraccio_' + LATO[in_mano]]
                    o.matrix_world = av.matrix_world @ presa(cosa)
                    lasciate[cosa] = o.matrix_world.copy()
                elif cosa in lasciate:
                    o.matrix_world = lasciate[cosa]
                else:
                    o.matrix_world = riposo[n]
                o.keyframe_insert('location', frame=inizio + f)
                o.keyframe_insert('rotation_quaternion', frame=inizio + f)
        inizio += chiavi[-1][0] + 6


# ---------------- esportazione per il gioco: public/lobby3d/models/barman-mosse.json
# Ogni mossa, fotogramma per fotogramma (30 al secondo): la rotazione di ogni pezzo (quaternione già nelle coordinate
# del gioco, y in alto), dove sta il corpo rispetto alla base (avanti, destra, quanto scende, quanto gira a sinistra in
# gradi), la scala (destra, apertura) se c'è, e cosa c'è in ogni mano. Prese: dove sta ogni cosa nel pugno (posizione e
# quaternione nelle coordinate dell'avambraccio del gioco). Eventi: (fotogramma, cosa succede). giro: fotogrammi da
# ripetere per allungare la mossa (shaker, mescola, pesta, riposo, asciuga).
USCITA = os.path.join(REPO, 'public', 'lobby3d', 'models', 'barman-mosse.json')


def in_gioco_q(q):
    w, x, y, z = q.normalized()
    return [round(w, 5), round(x, 5), round(z, 5), round(-y, 5)]


def esporta(elenco):
    sc = bpy.context.scene
    prese = {}
    for n in PRESE:
        m = presa(n)
        p = m.translation
        prese[n] = [round(p.x, 4), round(p.z, 4), round(-p.y, 4)] + in_gioco_q(m.to_quaternion())
    uscita = {'fps': FPS, 'prese': prese,
              'scala': {'x': SCALA['x'], 'z': SCALA['z'], 'chiusa': SCALA['chiusa'], 'gradini': SCALA['gradini']},
              'mosse': {}}
    inizio = 1
    for nome, base, ini, chiavi, eventi, giro in elenco:
        BASE.update(x=base[0], y=base[1], giro=base[2])
        per_f = stati(nome, base, ini, chiavi, eventi)
        quadri = []
        usa_scala = any(k[4] is not None for k in chiavi)
        for f in range(chiavi[-1][0] + 1):
            sc.frame_set(inizio + f)
            r = O['personaggio']
            av, de, su = nella_base(r.location)
            gira = math.degrees(r.rotation_euler.z) - base[2]
            q = {n: in_gioco_q(O[n].rotation_quaternion) for n in PEZZI}
            qd = {'q': q, 'corpo': [round(av, 4), round(de, 4), round(-su, 4), round(gira, 3)],
                  'mani': [per_f[f]['dx'], per_f[f]['sx']]}
            if usa_scala and O.get('m_scala'):
                s = O['m_scala']
                apertura = 1 - s.rotation_euler.y / SCALA['chiusa']
                qd['scala'] = [round(nella_base(s.location)[1], 4), round(apertura, 4)]
            quadri.append(qd)
        uscita['mosse'][nome] = {
            'base': {'x': base[0], 'y': base[1], 'giro': base[2]},
            'eventi': [[e[0]] + list(e[1:]) for e in eventi],
            'giro': list(giro) if giro else None,
            'quadri': quadri}
        inizio += chiavi[-1][0] + 6
    with open(USCITA, 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(uscita, fh, ensure_ascii=False, separators=(',', ':'))
    print('esportato', USCITA, os.path.getsize(USCITA) // 1024, 'KB')


if __name__ == '__main__' or True:
    esporta(costruisci())
