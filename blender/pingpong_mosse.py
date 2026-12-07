# Mosse del ping pong per il personaggio di Binottoland (docs/ping-pong.md, «Mosse del personaggio»).
# Si lancia in Blender col file blender/pingpong-mosse.blend aperto (personaggio da blender/personaggio.blend, tavolo e
# racchetta da blender/pingpong.blend): prepara i perni (braccia e testa figlie del busto, polso della mano destra con
# la racchetta in mano) e rifà tutte le chiavi delle mosse sulla linea del tempo, una dopo l'altra, con un marcatore
# col nome di ogni mossa.
#
# Il personaggio guarda verso il suo +Y; la sua destra è il suo +X, quindi il braccio destro vero (quello della
# racchetta) è braccio_L. Nel gioco è arms[1].
# Ogni chiave dice: la posa del corpo (gradi per pezzo, quanto si abbassa) e dove sta la racchetta: centro della
# paletta (avanti, destra, alto da terra, in metri, rispetto ai piedi), dove punta la testa della racchetta e dove guarda
# la faccia nera (avanti, destra, su). Braccio, gomito e polso destri li calcola lo script, così la racchetta sta sempre
# nel verso giusto.
import math

import bpy
from mathutils import Euler, Matrix, Quaternion, Vector

O = bpy.data.objects
D = math.radians
L1, L2 = 0.28, 0.31  # braccio (spalla-gomito) e avambraccio (gomito-polso), come nel gioco
PRESA = 0.22  # dal polso al centro della paletta, come nel gioco: la mano tiene il fondo del manico, così la paletta
# esce bene dal pugno a blocchi (scelta del proprietario: tutto a misura vera, racchetta più fuori dalla mano)
POSTO = 2.12  # il giocatore dietro la sua testa del tavolo, come nel gioco
FPS = 30
PEZZI = ['busto', 'testa', 'braccio_L', 'braccio_R', 'avambraccio_L', 'avambraccio_R', 'polso_L',
         'coscia_L', 'coscia_R', 'stinco_L', 'stinco_R']


def prepara():
    """perni come nel gioco: braccia e testa figlie del busto, polso_L con la racchetta in mano"""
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
    if 'polso_L' not in O:
        p = bpy.data.objects.new('polso_L', None)
        p.empty_display_type = 'SPHERE'
        p.empty_display_size = 0.03
        bpy.data.collections['personaggio'].objects.link(p)
    p = O['polso_L']
    p.parent = O['avambraccio_L']
    p.location = (0, 0, -0.31)
    r = O['racchetta']
    r.parent = p
    r.matrix_parent_inverse = Matrix.Identity(4)
    r.location = (0, 0, -PRESA)
    r.rotation_euler = (math.pi, 0, 0)  # la punta continua l'avambraccio, la faccia nera verso il +Y del polso
    for n in PEZZI:
        O[n].rotation_mode = 'QUATERNION'
    O['personaggio'].rotation_mode = 'XYZ'
    bpy.context.scene.render.fps = FPS


def assi():
    m = O['personaggio'].matrix_world.to_3x3()
    return m @ Vector((0, 1, 0)), m @ Vector((1, 0, 0)), Vector((0, 0, 1))


def nel_mondo(v, punto=True):
    av, de, su = assi()
    w = av * v[0] + de * v[1] + su * v[2]
    if not punto:
        return w.normalized()
    p = O['personaggio'].matrix_world.translation.copy()
    p.z = 0
    return p + w


def corpo(posa):
    for n in PEZZI:
        if n in ('braccio_L', 'avambraccio_L', 'polso_L'):
            continue
        O[n].rotation_quaternion = Euler(tuple(D(a) for a in posa.get(n, (0, 0, 0))), 'XYZ').to_quaternion()
    r = O['personaggio']
    r.location = (POSTO + posa.get('dietro', 0), posa.get('lato', 0), -posa.get('giu', 0))
    r.rotation_euler = (0, 0, D(90 + posa.get('gira', 0)))
    bpy.context.view_layer.update()


def racchetta_in(C, punta, faccia):
    """braccio, gomito e polso destri perché il centro della paletta sia in C, con la punta e la faccia nera nelle
    direzioni date (nel mondo); il gomito sta in basso e un po' in fuori"""
    bpy.context.view_layer.update()
    punta = punta.normalized()
    W = C - punta * PRESA
    S = O['braccio_L'].matrix_world.translation.copy()
    d = W - S
    dist = min(d.length, L1 + L2 - 1e-3)
    dirn = d.normalized()
    _, destra, _ = assi()
    polo = (Vector((0, 0, -1)) + destra * 0.6).normalized()
    a = math.acos(max(-1, min(1, (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist))))
    asse = dirn.cross(polo)
    asse = asse.normalized() if asse.length > 1e-6 else Vector((1, 0, 0))
    u1 = (Matrix.Rotation(a, 3, asse) @ dirn).normalized()
    E = S + u1 * L1
    f = (W - E).normalized()
    zl = -u1
    yl = f - u1 * f.dot(u1)
    yl = yl.normalized() if yl.length > 1e-6 else polo.cross(u1).normalized()
    xl = yl.cross(zl)
    Rp = O['braccio_L'].parent.matrix_world.to_3x3().normalized()
    O['braccio_L'].rotation_quaternion = (Rp.inverted() @ Matrix((xl, yl, zl)).transposed()).to_quaternion()
    O['avambraccio_L'].rotation_quaternion = Quaternion((1, 0, 0), math.acos(max(-1, min(1, u1.dot(f)))))
    bpy.context.view_layer.update()
    zp = -punta
    yp = faccia - punta * faccia.dot(punta)
    yp.normalize()
    xp = yp.cross(zp)
    Rf = O['avambraccio_L'].matrix_world.to_3x3().normalized()
    O['polso_L'].rotation_quaternion = (Rf.inverted() @ Matrix((xp, yp, zp)).transposed()).to_quaternion()
    bpy.context.view_layer.update()
    return (O['racchetta'].matrix_world.translation - C).length


def con(base, **k):
    d = dict(base)
    d.update(k)
    return d


# ---------------- le mosse
GAMBE = {'coscia_L': (25, -12, 0), 'stinco_L': (-48, 0, 0), 'coscia_R': (30, 12, 0), 'stinco_R': (-45, 0, 0)}
# pronto: piedi larghi, ginocchia piegate, busto in avanti, racchetta davanti al corpo con la punta in avanti a
# sinistra e in su, la faccia nera verso la rete un po' a destra; il braccio libero davanti
PRONTO = con(GAMBE, giu=0.07, busto=(-18, 0, 0), testa=(14, 0, 0), braccio_R=(30, 20, 0), avambraccio_R=(75, 0, 0))
R_PRONTO = ((0.5, 0.05, 0.97), (0.5, -0.4, 0.75), (0.8, 0.5, 0.0))

# ogni mossa: elenco di chiavi (fotogramma dall'inizio della mossa, posa del corpo, racchetta); il marcatore della
# mossa segna l'inizio, «contatto» il fotogramma in cui la paletta tocca la pallina
MOSSE = [
    ('pronto', None, [(0, PRONTO, R_PRONTO), (15, PRONTO, R_PRONTO)]),
    ('dritto top', 16, [
        (0, PRONTO, R_PRONTO),
        # carica: busto girato a destra di 40°, peso sul piede destro, racchetta bassa fuori dal fianco destro, punta di
        # lato in giù, faccia chiusa verso il basso
        (10, con(PRONTO, giu=0.10, busto=(-22, 0, -40), testa=(14, 0, 32), coscia_L=(35, -12, 0), stinco_L=(-62, 0, 0),
                 braccio_R=(45, 25, 0), avambraccio_R=(70, 0, 0)),
         ((0.0, 0.62, 0.78), (0.0, 0.85, -0.5), (0.6, 0.0, -0.8))),
        # contatto: davanti a destra, punta verso destra un po' in giù, faccia chiusa di 25°
        (16, con(PRONTO, giu=0.08, busto=(-16, 0, -6), testa=(14, 0, 5), braccio_R=(35, 22, 0), avambraccio_R=(80, 0, 0)),
         ((0.45, 0.55, 1.0), (0.25, 0.9, -0.25), (0.98, -0.15, -0.14))),
        # finale: busto girato a sinistra, racchetta alta davanti alla fronte, punta in su
        (24, con(PRONTO, giu=0.04, busto=(-8, 0, 30), testa=(10, 0, -24), coscia_R=(32, 12, 0), stinco_R=(-50, 0, 0),
                 braccio_R=(15, 20, 0), avambraccio_R=(95, 0, 0)),
         ((0.2, 0.0, 1.5), (-0.1, 0.4, 0.9), (0.75, -0.65, 0.1))),
        (37, PRONTO, R_PRONTO),
    ]),
    # ---- attacco
    # rovescio top: busto di fronte (appena girato a sinistra in carica), gomito avanti; carica davanti alla pancia con la
    # punta a sinistra in giù e la rossa chiusa verso il basso, contatto davanti sulla linea di mezzo con la punta a
    # sinistra, finale all'altezza del mento un po' a destra con la punta in su. (La faccia data è sempre la nera: di
    # rovescio colpisce la rossa, dall'altra parte.)
    ('rovescio top', 14, [
        (0, PRONTO, R_PRONTO),
        (8, con(PRONTO, giu=0.10, busto=(-24, 0, 15), testa=(16, 0, -12), braccio_R=(35, 25, 0)),
         ((0.25, -0.05, 0.85), (0.1, -0.85, -0.5), (-0.6, 0.0, 0.8))),
        (14, con(PRONTO, giu=0.08, busto=(-18, 0, 4), testa=(16, 0, -3)),
         ((0.55, 0.0, 1.0), (0.2, -0.95, 0.1), (-1.0, -0.1, 0.0))),
        # subito dopo il contatto la racchetta continua in avanti (non solo in su)
        (17, con(PRONTO, giu=0.07, busto=(-16, 0, -2), testa=(14, 0, 2)),
         ((0.66, 0.04, 1.06), (0.25, -0.85, 0.4), (-0.97, 0.0, 0.1))),
        (22, con(PRONTO, giu=0.04, busto=(-10, 0, -12), testa=(12, 0, 10), braccio_R=(25, 20, 0)),
         ((0.65, 0.12, 1.15), (0.35, -0.3, 0.88), (-0.9, 0.25, 0.2))),
        (34, PRONTO, R_PRONTO),
    ]),
    # schiacciata di dritto (pallina alta): carica alta dietro la spalla destra, punta in su, busto girato di 45°;
    # contatto alto davanti a destra, faccia appena chiusa; finale in basso a sinistra davanti al corpo
    ('schiacciata', 14, [
        (0, PRONTO, R_PRONTO),
        (8, con(PRONTO, giu=0.05, busto=(-10, 0, -45), testa=(14, 0, 36), braccio_R=(80, 30, 0), avambraccio_R=(40, 0, 0)),
         ((-0.05, 0.60, 1.45), (-0.2, 0.3, 0.93), (0.95, 0.0, -0.3))),
        (14, con(PRONTO, giu=0.06, busto=(-18, 0, -5), testa=(14, 0, 4), braccio_R=(50, 25, 0), avambraccio_R=(60, 0, 0)),
         ((0.50, 0.40, 1.35), (0.3, 0.85, 0.4), (0.95, -0.2, -0.25))),
        (22, con(PRONTO, giu=0.10, busto=(-28, 0, 40), testa=(20, 0, -32), coscia_R=(36, 12, 0), stinco_R=(-58, 0, 0),
                 braccio_R=(15, 20, 0), avambraccio_R=(95, 0, 0)),
         ((0.35, -0.35, 0.85), (0.2, -0.6, -0.75), (0.5, -0.8, -0.3))),
        (36, PRONTO, R_PRONTO),
    ]),
    # battuta a pendolo: di fianco al tavolo (corpo girato di 45° a destra, spalla sinistra verso il tavolo), la mano
    # libera lancia la pallina; la racchetta va in fuori a destra con la punta in giù (manico alzato) e torna verso il
    # corpo come un pendolo, colpendo la pallina col dritto basso davanti
    ('battuta a pendolo', 16, [
        (0, con(PRONTO, gira=-45, giu=0.05, busto=(-15, 0, 0), braccio_R=(55, 15, 0), avambraccio_R=(40, 0, 0)),
         ((0.40, 0.25, 1.05), (0.3, 0.1, -0.95), (0.45, -0.9, 0.0))),
        (8, con(PRONTO, gira=-45, giu=0.04, busto=(-12, 0, -15), testa=(14, 0, 12), braccio_R=(115, 10, 0), avambraccio_R=(10, 0, 0)),
         ((0.30, 0.55, 1.18), (0.0, 0.2, -0.98), (0.45, -0.9, 0.0))),
        (16, con(PRONTO, gira=-45, giu=0.07, busto=(-20, 0, 5), testa=(18, 0, -4), braccio_R=(60, 15, 0), avambraccio_R=(40, 0, 0)),
         ((0.48, 0.15, 0.96), (0.3, 0.0, -0.95), (0.65, -0.7, -0.3))),
        (22, con(PRONTO, gira=-45, giu=0.06, busto=(-16, 0, 15), testa=(16, 0, -12), braccio_R=(35, 20, 0), avambraccio_R=(70, 0, 0)),
         ((0.50, -0.2, 0.86), (0.2, -0.4, -0.9), (0.55, -0.65, -0.5))),
        (36, PRONTO, R_PRONTO),
    ]),
    # ---- difesa
    # spinta di dritto (taglio): quasi senza girare il busto, la racchetta va un poco indietro e fuori, faccia aperta
    # (nera in su e avanti), contatto di lato al corpo, avanti e sotto la pallina, finale corto
    ('spinta di dritto', 10, [
        (0, PRONTO, R_PRONTO),
        (6, con(PRONTO, giu=0.12, busto=(-26, 0, -10), testa=(20, 0, 8)),
         ((0.40, 0.33, 0.95), (0.55, 0.6, 0.55), (0.7, 0.0, 0.7))),
        (10, con(PRONTO, giu=0.13, dietro=-0.06, busto=(-30, 0, -4), testa=(22, 0, 3), coscia_R=(38, 12, 0), stinco_R=(-58, 0, 0)),
         ((0.65, 0.33, 0.92), (0.6, 0.75, 0.25), (0.7, -0.05, 0.7))),
        (16, con(PRONTO, giu=0.12, dietro=-0.06, busto=(-28, 0, 2), testa=(20, 0, -2)),
         ((0.85, 0.30, 0.94), (0.7, 0.5, 0.5), (0.7, -0.05, 0.7))),
        (28, PRONTO, R_PRONTO),
    ]),
    # spinta di rovescio (taglio): di fronte al tavolo, la racchetta torna verso la pancia (il gomito si chiude) con la
    # rossa aperta, contatto davanti sulla linea di mezzo, avanti e sotto; il gomito si apre
    ('spinta di rovescio', 10, [
        (0, PRONTO, R_PRONTO),
        (6, con(PRONTO, giu=0.12, busto=(-26, 0, 6), testa=(20, 0, -5)),
         ((0.35, 0.0, 0.92), (0.3, -0.9, 0.3), (-0.7, 0.0, -0.7))),
        (10, con(PRONTO, giu=0.13, dietro=-0.06, busto=(-30, 0, 2), testa=(22, 0, -2), coscia_R=(38, 12, 0), stinco_R=(-58, 0, 0)),
         ((0.62, 0.0, 0.92), (0.45, -0.85, 0.25), (-0.7, 0.0, -0.7))),
        (16, con(PRONTO, giu=0.12, dietro=-0.06, busto=(-28, 0, -2), testa=(20, 0, 2)),
         ((0.85, 0.02, 0.95), (0.55, -0.7, 0.45), (-0.7, 0.05, -0.7))),
        (28, PRONTO, R_PRONTO),
    ]),
    # bloccata di dritto e di rovescio: contro i top forti, racchetta davanti quasi ferma, faccia chiusa; la pallina
    # rimbalza sulla gomma
    ('bloccata di dritto', 4, [
        (0, PRONTO, R_PRONTO),
        (3, con(PRONTO, giu=0.09, busto=(-20, 0, -12), testa=(16, 0, 10)), ((0.35, 0.45, 0.99), (0.3, 0.9, 0.1), (0.99, -0.1, 0.14))),
        (4, con(PRONTO, giu=0.09, busto=(-20, 0, -10), testa=(16, 0, 8)), ((0.55, 0.43, 1.03), (0.3, 0.9, 0.1), (0.99, -0.1, 0.14))),
        (8, con(PRONTO, giu=0.08, busto=(-20, 0, -6), testa=(16, 0, 5)), ((0.70, 0.40, 1.08), (0.3, 0.9, 0.15), (0.99, -0.1, 0.14))),
        (18, PRONTO, R_PRONTO),
    ]),
    ('bloccata di rovescio', 4, [
        (0, PRONTO, R_PRONTO),
        (3, con(PRONTO, giu=0.09, busto=(-20, 0, 5), testa=(16, 0, -4)), ((0.33, 0.0, 0.99), (0.2, -0.95, 0.2), (-0.99, 0.0, -0.14))),
        (4, con(PRONTO, giu=0.09, busto=(-20, 0, 4), testa=(16, 0, -3)), ((0.53, 0.0, 1.03), (0.2, -0.95, 0.2), (-0.99, 0.0, -0.14))),
        (8, con(PRONTO, giu=0.08, busto=(-20, 0, 2), testa=(16, 0, -2)), ((0.68, 0.02, 1.08), (0.2, -0.95, 0.25), (-0.99, 0.0, -0.14))),
        (18, PRONTO, R_PRONTO),
    ]),
    # difesa alta (pallonetto di dritto): lontano dal tavolo, quando la pallina è già scesa; faccia aperta di circa 50° e la
    # racchetta che spinge piano in avanti e in su (provato coi conti del lancio: la pallina esce a 5-6 m/s, a 50°)
    ('difesa alta', 14, [
        (0, PRONTO, R_PRONTO),
        (8, con(PRONTO, giu=0.14, busto=(-26, 0, -35), testa=(18, 0, 28), coscia_L=(40, -12, 0), stinco_L=(-70, 0, 0),
                braccio_R=(40, 25, 0), avambraccio_R=(70, 0, 0)),
         ((0.38, 0.45, 0.86), (0.25, 0.9, -0.25), (0.65, 0.0, 0.76))),
        (14, con(PRONTO, giu=0.10, busto=(-18, 0, -12), testa=(14, 0, 10), braccio_R=(35, 22, 0)),
         ((0.45, 0.45, 0.95), (0.3, 0.9, 0.15), (0.65, 0.0, 0.76))),
        (22, con(PRONTO, giu=0.02, busto=(-4, 0, 15), testa=(6, 0, -12), braccio_R=(15, 20, 0), avambraccio_R=(95, 0, 0)),
         ((0.56, 0.42, 1.12), (0.25, 0.6, 0.75), (0.6, -0.1, 0.79))),
        (36, PRONTO, R_PRONTO),
    ]),
    # ---- spostamenti: passo laterale a destra e a sinistra (prima il piede dalla parte dove si va, poi l'altro; 40 cm)
    ('passo a destra', None, [
        (0, PRONTO, R_PRONTO),
        (5, con(PRONTO, lato=0.15, giu=0.09, coscia_L=(25, -28, 0), stinco_L=(-40, 0, 0), coscia_R=(30, 20, 0)), R_PRONTO),
        (10, con(PRONTO, lato=0.32, giu=0.08, coscia_L=(25, -16, 0), coscia_R=(30, 4, 0), stinco_R=(-38, 0, 0)), R_PRONTO),
        (14, con(PRONTO, lato=0.40), R_PRONTO),
    ]),
    ('passo a sinistra', None, [
        (0, PRONTO, R_PRONTO),
        (5, con(PRONTO, lato=-0.15, giu=0.09, coscia_R=(30, 28, 0), stinco_R=(-40, 0, 0), coscia_L=(25, -20, 0)), R_PRONTO),
        (10, con(PRONTO, lato=-0.32, giu=0.08, coscia_R=(30, 16, 0), coscia_L=(25, -4, 0), stinco_L=(-38, 0, 0)), R_PRONTO),
        (14, con(PRONTO, lato=-0.40), R_PRONTO),
    ]),
]


def costruisci():
    prepara()
    sc = bpy.context.scene
    for n in PEZZI + ['personaggio']:
        O[n].animation_data_clear()
    for m in list(sc.timeline_markers):
        sc.timeline_markers.remove(m)
    ultimo = {}
    inizio = 1
    for nome, contatto, chiavi in MOSSE:
        sc.timeline_markers.new(nome, frame=inizio)
        if contatto is not None:
            sc.timeline_markers.new(nome + ' · contatto', frame=inizio + contatto)
        for f, posa, (C, punta, faccia) in chiavi:
            corpo(posa)
            err = racchetta_in(nel_mondo(C), nel_mondo(punta, False), nel_mondo(faccia, False))
            if err > 0.005:
                print('attenzione:', nome, f, 'la racchetta non arriva, scarto', round(err, 3))
            for n in PEZZI:
                q = O[n].rotation_quaternion
                if n in ultimo and ultimo[n].dot(q) < 0:
                    q.negate()
                    O[n].rotation_quaternion = q
                ultimo[n] = q.copy()
                O[n].keyframe_insert('rotation_quaternion', frame=inizio + f)
            O['personaggio'].keyframe_insert('location', frame=inizio + f)
            O['personaggio'].keyframe_insert('rotation_euler', frame=inizio + f)
        inizio += chiavi[-1][0] + 5
    sc.frame_start, sc.frame_end = 1, inizio
    print('mosse:', [m[0] for m in MOSSE], 'fotogrammi 1 -', inizio)


# ---------------- esportazione per il gioco: public/lobby3d/models/pingpong-mosse.json
# Ogni mossa, fotogramma per fotogramma (30 al secondo): la rotazione di ogni pezzo (quaternione già nelle coordinate
# del gioco, y in alto), dove sta il corpo (avanti, destra, quanto si abbassa, quanto gira) e la racchetta (centro della
# paletta, punta e faccia nera) nel verso del giocatore, rispetto al punto dove sta coi piedi quando è fermo.
# «carica» e «contatto» sono i fotogrammi della carica e del contatto (dall'inizio della mossa).
USCITA = bpy.path.abspath('//../public/lobby3d/models/pingpong-mosse.json')


def esporta():
    import json
    sc = bpy.context.scene
    base = Vector((POSTO, 0, 0))
    avanti, destra, su = Vector((-1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
    nel_verso = lambda v: [round(v.dot(avanti), 4), round(v.dot(destra), 4), round(v.dot(su), 4)]
    uscita = {'fps': FPS, 'presa': PRESA, 'mosse': {}}
    inizio = 1
    for nome, contatto, chiavi in MOSSE:
        fine = chiavi[-1][0]
        carica = None
        if contatto is not None:
            k = [c[0] for c in chiavi].index(contatto)
            carica = chiavi[k - 1][0]
        quadri = []
        for f in range(fine + 1):
            sc.frame_set(inizio + f)
            q = {}
            for n in PEZZI:
                w, x, y, z = O[n].rotation_quaternion.normalized()
                q[n] = [round(w, 5), round(x, 5), round(z, 5), round(-y, 5)]  # Blender (z in alto) → gioco (y in alto)
            r = O['personaggio']
            off = r.location - base
            gira = math.degrees(r.rotation_euler.z) - 90
            m = O['racchetta'].matrix_world
            quadri.append({
                'q': q,
                'corpo': [round(off.dot(avanti), 4), round(off.dot(destra), 4), round(-r.location.z, 4), round(gira, 3)],
                'c': nel_verso(m.translation - base),
                'punta': nel_verso(m.to_3x3() @ Vector((0, 0, 1))),
                'nera': nel_verso(m.to_3x3() @ Vector((0, -1, 0))),
            })
        uscita['mosse'][nome] = {'carica': carica, 'contatto': contatto, 'quadri': quadri}
        inizio += fine + 5
    with open(USCITA, 'w', encoding='utf-8', newline='\n') as fh:
        json.dump(uscita, fh, ensure_ascii=False, separators=(',', ':'))
    print('esportato', USCITA)


costruisci()
esporta()
