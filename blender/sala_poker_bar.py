# Bar di lusso della sala da poker (docs/poker.md, «Bevande»): tutte le bottiglie del menu sulle mensole, un bicchiere
# per ogni forma, guarnizioni, attrezzi del barman, macchina del caffè, secchiello dello champagne sul piedistallo.
# Si usa con sala_poker_build.py (stesse coordinate, stessa collezione «Sala poker»): importarlo aggiunge i pezzi a
# sala_poker_build.PEZZI.
# Pezzi che il barman usa, ognuno a parte con l'origine al centro del fondo (il gioco li copia, li muove, li riempie):
#   bottiglia_<nome> (una per bevanda del menu, al suo posto sulle mensole o sul mobile);
#   bicchiere_<forma> e liquido_<forma> (il liquido è pieno fino al livello giusto: il gioco lo colora e lo scala);
#   ghiaccio (tre cubetti), fetta_lime, fetta_limone, fetta_arancia, oliva, ciliegina, menta, chicchi_caffe, fragola.
import math

import bmesh
import bpy
from mathutils import Matrix, Vector

import poker_build as pb
import sala_poker_build as sp

T = 0.0018  # spessore del vetro dei bicchieri
MENSOLE = (1.45, 1.90, 2.35)  # altezza delle tre mensole di vetro


def mat_lusso(M):
    m = pb.materiale
    M.update({
        'giallo': m('sp_vetro_giallo', '#e8d24a', 0.0, 0.3, alfa=0.92),
        'arancio': m('sp_vetro_arancio', '#e0621a', 0.0, 0.1, alfa=0.85),
        'rosa': m('sp_vetro_rosa', '#e8a0a0', 0.0, 0.08, alfa=0.7),
        'blu': m('sp_vetro_blu', '#4a7ab8', 0.0, 0.08, alfa=0.6),
        'champagne': m('sp_vetro_champagne', '#0f2a16', 0.0, 0.1, alfa=0.95),
        'oro': m('sp_stagnola_oro', '#d4a640', 1.0, 0.3),
        'acciaio': m('sp_acciaio', '#d0d2d6', 1.0, 0.15),
        'rame': m('sp_rame', '#c26a3a', 1.0, 0.25),
        'liquido': m('sp_liquido', '#d0802a', 0.0, 0.08, alfa=0.85),
        'ghiaccio': m('sp_ghiaccio', '#eef6fa', 0.0, 0.05, alfa=0.55),
        'limone': m('sp_limone', '#f2d43a', 0.0, 0.5),
        'arancia': m('sp_arancia', '#f08a1c', 0.0, 0.5),
        'oliva': m('sp_oliva', '#6a7a2a', 0.0, 0.35),
        'ciliegia': m('sp_ciliegia', '#9a0a1a', 0.0, 0.2),
        'menta': m('sp_menta', '#3f8a3a', 0.0, 0.6),
        'caffe': m('sp_caffe', '#3a2010', 0.0, 0.4),
        'fragola': m('sp_fragola', '#d02a2a', 0.0, 0.4),
        'tagliere': m('sp_tagliere', '#8a6a44', 0.0, 0.6),
        'bianco': m('sp_tovagliolo', '#f4f2ec', 0.0, 0.9),
    })


# ---------------------------------------------------------------- bottiglie
FORME = {  # raggio, corpo, spalla, raggio del collo, cima, lati
    'tondo': (0.038, 0.17, 0.21, 0.012, 0.27, 10),
    'quadro': (0.042, 0.16, 0.20, 0.013, 0.26, 4),
    'alto': (0.033, 0.22, 0.25, 0.011, 0.31, 10),
    'basso': (0.045, 0.13, 0.17, 0.013, 0.25, 10),
    'gin': (0.040, 0.19, 0.22, 0.014, 0.26, 8),
    'sottile': (0.029, 0.23, 0.27, 0.010, 0.33, 10),
    'cognac': (0.058, 0.11, 0.15, 0.013, 0.21, 12),
    'vino': (0.037, 0.20, 0.24, 0.0125, 0.31, 10),
    'champagne': (0.045, 0.19, 0.27, 0.015, 0.31, 12),
    'acqua': (0.036, 0.19, 0.24, 0.013, 0.27, 10),
    'piccola': (0.028, 0.10, 0.13, 0.010, 0.17, 10),
    'mignon': (0.022, 0.07, 0.09, 0.007, 0.12, 8),
}

# (nome, forma, vetro, etichetta, tappo): una per bevanda del menu che serve una bottiglia
BOTTIGLIE = [
    ('scotch', 'tondo', 'ambra', 'etichetta', 'tappo'), ('bourbon', 'quadro', 'ambra', 'etichetta_nera', 'tappo'),
    ('torbato', 'tondo', 'scuro', 'etichetta_nera', 'oro'), ('amaro', 'basso', 'scuro', 'etichetta', 'tappo'),
    ('limoncello', 'sottile', 'giallo', 'etichetta', 'oro'), ('sambuca', 'alto', 'chiaro', 'etichetta_nera', 'tappo'),
    ('grappa', 'sottile', 'chiaro', 'etichetta', 'oro'), ('grappa_barricata', 'sottile', 'ambra', 'etichetta_nera', 'oro'),
    ('gin', 'gin', 'chiaro', 'etichetta', 'tappo'), ('vodka', 'alto', 'chiaro', 'etichetta_nera', 'tappo'),
    ('rum_bianco', 'tondo', 'chiaro', 'etichetta', 'tappo'), ('rum_scuro', 'tondo', 'scuro', 'etichetta', 'tappo'),
    ('tequila', 'basso', 'chiaro', 'etichetta_nera', 'tappo'), ('cognac', 'cognac', 'ambra', 'etichetta', 'oro'),
    ('brandy', 'cognac', 'ambra', 'etichetta_nera', 'tappo'), ('cachaca', 'alto', 'chiaro', 'etichetta', 'tappo'),
    ('vermouth', 'vino', 'rosso', 'etichetta', 'tappo'), ('bitter', 'vino', 'rosso', 'etichetta_nera', 'tappo'),
    ('aperitivo', 'vino', 'arancio', 'etichetta', 'tappo'), ('triple_sec', 'quadro', 'arancio', 'etichetta', 'tappo'),
    ('liquore_caffe', 'basso', 'scuro', 'etichetta', 'tappo'), ('angostura', 'mignon', 'scuro', 'etichetta', 'giallo'),
    ('sciroppo', 'piccola', 'chiaro', 'etichetta', 'tappo'), ('succo_lime', 'piccola', 'verde', 'etichetta', 'tappo'),
    ('passito', 'sottile', 'ambra', 'etichetta', 'oro'), ('porto', 'vino', 'scuro', 'etichetta_nera', 'tappo'),
    ('vino_rosso', 'vino', 'scuro', 'etichetta', 'tappo'), ('vino_bianco', 'vino', 'verde', 'etichetta', 'tappo'),
    ('vino_rosato', 'vino', 'rosa', 'etichetta', 'tappo'), ('prosecco', 'champagne', 'verde', 'etichetta', 'oro'),
    ('champagne', 'champagne', 'champagne', 'etichetta_nera', 'oro'),
    ('champagne_rose', 'champagne', 'rosa', 'etichetta', 'oro'),
    ('acqua_liscia', 'acqua', 'blu', 'etichetta', 'blu'), ('acqua_gassata', 'acqua', 'blu', 'etichetta', 'rosso'),
    ('tonica', 'piccola', 'verde', 'etichetta', 'oro'), ('soda', 'piccola', 'chiaro', 'etichetta', 'acciaio'),
    ('ginger_beer', 'piccola', 'ambra', 'etichetta', 'oro'), ('cola', 'piccola', 'scuro', 'etichetta', 'rosso'),
    ('chinotto', 'piccola', 'scuro', 'etichetta_nera', 'oro'), ('succo_pomodoro', 'piccola', 'rosso', 'etichetta', 'tappo'),
]
MAT_BOTTIGLIE = ['ambra', 'scuro', 'verde', 'chiaro', 'rosso', 'giallo', 'arancio', 'rosa', 'blu', 'champagne',
                 'etichetta', 'etichetta_nera', 'tappo', 'oro', 'acciaio']


# il colore di ogni bevanda dentro la sua bottiglia (None: trasparente, acqua e distillati bianchi)
LIQUIDI = {
    'scotch': '#b5651d', 'bourbon': '#9a4a12', 'torbato': '#a0601c', 'amaro': '#2a0f08', 'limoncello': '#f2e14a',
    'grappa_barricata': '#d9a441', 'rum_scuro': '#4a2008', 'tequila': '#e8d9a0', 'cognac': '#9c4a14',
    'brandy': '#8f4312', 'vermouth': '#6e1020', 'bitter': '#c4101c', 'aperitivo': '#ff5a14',
    'liquore_caffe': '#1e0c06', 'angostura': '#5a1408', 'succo_lime': '#c8d86a', 'passito': '#d49a2a',
    'porto': '#4a0a14', 'vino_rosso': '#40060e', 'vino_bianco': '#e8e09a', 'vino_rosato': '#f08a8a',
    'prosecco': '#ece8a8', 'champagne': '#e8d890', 'champagne_rose': '#f0a0a0', 'ginger_beer': '#d8b070',
    'cola': '#1a0804', 'chinotto': '#200a06', 'succo_pomodoro': '#a8140c',
}


def liquido_bottiglia(M, nome):
    """Il materiale della bevanda dentro la bottiglia (pieno, non trasparente: si vede attraverso il vetro)."""
    c = LIQUIDI.get(nome)
    return pb.materiale('sp_bevanda_' + nome, c or '#b9c6c6', 0.0, 0.05 if c is None else 0.12)


def bottiglia(bm, forma, vetro, etichetta, tappo, liquido=None, livello=0.8):
    """Bottiglia senza marchi (centro del fondo all'origine): vetro colorato, etichetta a fascia e tappo; lo
    champagne ha la stagnola lunga sul collo. liquido: indice del materiale della bevanda, che riempie la bottiglia
    fino a livello (frazione del corpo, sotto la spalla), 3 mm dentro il vetro."""
    r, h, s, rn, top, lati = FORME[forma]
    iv, ie, it = (MAT_BOTTIGLIE.index(x) for x in (vetro, etichetta, tappo))
    if liquido is not None:
        ri, zl = r - 0.003, max(0.02, h * livello)
        pb.tornio(bm, [(0.0, 0.005), (ri, 0.005), (ri, zl), (0.0, zl)], liquido, lati)
    pb.tornio(bm, [(0.0, 0.0), (r - 0.004, 0.0), (r, 0.006), (r, h), (rn + 0.004, s), (rn, s + 0.02), (rn, top),
                   (0.0, top)], iv, lati)
    pb.tornio(bm, [(r - 0.003, h * 0.3), (r + 0.0012, h * 0.3), (r + 0.0012, h * 0.75), (r - 0.003, h * 0.75)],
              ie, lati)
    if forma == 'champagne':
        pb.tornio(bm, [(0.0, s), (rn + 0.0035, s), (rn + 0.002, top + 0.012), (0.0, top + 0.012)], it, lati)
    else:
        pb.tornio(bm, [(0.0, top - 0.004), (rn + 0.003, top - 0.004), (rn + 0.003, top + 0.022),
                       (0.0, top + 0.022)], it, lati)


def bottiglie(M):
    """Tutte le bottiglie del menu: una fila per mensola (tre mensole) e le ultime sul piano del mobile verso nord."""
    for n in ('bottiglie',) + tuple('bottiglia_' + x for x in ('whisky', 'amaro', 'tonica')):
        pb.togli(n)
    mats = [M[x] for x in MAT_BOTTIGLIE]
    y0, y1 = sp.BAR['y0'] + 0.3, sp.BAR['y1'] - 0.45
    per = 13
    for i, (nome, forma, vetro, et, tappo) in enumerate(BOTTIGLIE):
        fila, k = divmod(i, per)
        if fila < 3:
            z = MENSOLE[fila] + 0.012 + 0.001
            y = y0 + (y1 - y0) * k / (per - 1)
            x = 3.965
        else:
            z, x = 0.931, 3.93
            y = 2.25 + 0.14 * k
        bm = bmesh.new()
        # piene a livelli diversi (sempre gli stessi: dal nome), tra il 55 e il 95% del corpo
        livello = 0.55 + 0.4 * ((sum(map(ord, nome)) * 0.618) % 1.0)
        bottiglia(bm, forma, vetro, et, tappo, len(mats), livello)
        sp.oggetto('bottiglia_' + nome, bm, mats + [liquido_bottiglia(M, nome)], loc=(x, y, z))


# ---------------------------------------------------------------- bicchieri
def calice(piede, gambo, coppa, livello):
    """Bicchiere a calice: piede tondo, gambo e coppa (punti di dentro (r, z) dal fondo all'orlo, z dalla cima del
    gambo). Ritorna il profilo del vetro e quello del liquido fino a livello (frazione dell'altezza della coppa)."""
    base = gambo + 0.006
    dentro = [(r, base + z) for r, z in coppa]
    vetro = [(0.0, 0.0), (piede, 0.0), (piede, 0.003), (0.006, 0.009), (0.0042, gambo)]
    # parete di fuori: la linea di dentro spostata di T lungo la sua normale (spessore uguale anche dove la coppa
    # si chiude verso l'orlo)
    for i in range(1, len(dentro)):
        n = Vector((0.0, 0.0))
        for a, b in ((i - 1, i), (i, i + 1)):
            if b < len(dentro):
                d = Vector(dentro[b]) - Vector(dentro[a])
                n += Vector((d.y, -d.x)).normalized()
        n.normalize()
        vetro.append((dentro[i][0] + n.x * T, dentro[i][1] + n.y * T))
    rr, zr = dentro[-1]
    vetro += [(rr + T / 2, zr + 0.0008)]
    vetro += list(reversed(dentro[1:])) + [(0.0, dentro[0][1])]
    return vetro, liquido(dentro, livello)


def dritto(r0, r1, h, fondo, livello):
    """Bicchiere senza gambo: fondo spesso, pareti da r0 (giù) a r1 (orlo)."""
    dentro = [(0.0, fondo), (r0 - T, fondo), (r1 - T, h)]
    vetro = [(0.0, 0.0), (r0 - 0.002, 0.0), (r0, 0.003), (r1, h), (r1 - T / 2, h + 0.0008)]
    vetro += list(reversed(dentro[1:])) + [(0.0, fondo)]
    return vetro, liquido(dentro, livello)


def liquido(dentro, livello):
    """Liquido che segue il vetro di dentro (0,7 mm staccato) fino a livello (0-1 dell'altezza)."""
    z0, z1 = dentro[0][1], dentro[-1][1]
    zl = z0 + (z1 - z0) * livello
    out = [(0.0, z0 + 0.0006)]
    for (ra, za), (rb, zb) in zip(dentro, dentro[1:]):
        if za >= zl:
            break
        if za > z0 or ra > 0:
            out.append((max(ra - 0.0007, 0.0005), za + 0.0006))
        if zb >= zl:
            t = (zl - za) / (zb - za)
            out.append((max(ra + (rb - ra) * t - 0.0007, 0.0005), zl))
            break
    if out[-1][1] < zl - 1e-6:
        out.append((max(dentro[-1][0] - 0.0007, 0.0005), zl))
    out.append((0.0, zl))
    return out


BICCHIERI = {  # forma: (profili, a cosa serve)
    'tumbler': (dritto(0.030, 0.0325, 0.085, 0.012, 0.45), 'whisky, Old Fashioned, Negroni, amari e lisci col ghiaccio'),
    'highball': (dritto(0.029, 0.031, 0.15, 0.014, 0.75), 'Americano, Mojito, Paloma, Caipirinha, analcolici, acqua'),
    'calice_gin': (calice(0.036, 0.10, [(0.0, 0.0), (0.024, 0.006), (0.040, 0.04), (0.045, 0.06), (0.042, 0.11)],
                          0.6), 'gin tonic, Spritz, Gin Basil Smash'),
    'coppa_martini': (calice(0.036, 0.10, [(0.0, 0.0), (0.03, 0.03), (0.056, 0.065)], 0.75),
                      'Martini, Manhattan, Cosmopolitan, Espresso Martini, Margarita'),
    'coupette': (calice(0.035, 0.09, [(0.0, 0.0), (0.03, 0.006), (0.047, 0.02), (0.05, 0.038)], 0.7),
                 'Daiquiri, Whisky Sour'),
    'flute': (calice(0.033, 0.08, [(0.0, 0.0), (0.012, 0.01), (0.024, 0.06), (0.026, 0.12), (0.024, 0.15)], 0.8),
              'champagne, prosecco, Bellini, Rossini'),
    'calice_vino': (calice(0.040, 0.085, [(0.0, 0.0), (0.03, 0.012), (0.044, 0.05), (0.042, 0.09), (0.035, 0.12)],
                           0.4), 'vini al calice'),
    'calice_piccolo': (calice(0.028, 0.06, [(0.0, 0.0), (0.02, 0.008), (0.03, 0.035), (0.029, 0.06), (0.024, 0.08)],
                              0.5), 'passito, porto'),
    'napoleone': (calice(0.035, 0.035, [(0.0, 0.0), (0.035, 0.012), (0.055, 0.045), (0.05, 0.08), (0.035, 0.105)],
                         0.25), 'cognac, brandy, rum scuro'),
    'tulipano': (calice(0.028, 0.07, [(0.0, 0.0), (0.018, 0.012), (0.025, 0.04), (0.02, 0.07), (0.018, 0.085)], 0.4),
                 'grappa, limoncello, sambuca'),
    'bicchierino': (dritto(0.022, 0.026, 0.07, 0.01, 0.6), 'amaro'),
    'shot': (dritto(0.019, 0.022, 0.06, 0.014, 0.75), 'tequila, vodka liscia'),
}


def bicchieri(M):
    """Un bicchiere per forma col suo liquido, in fila sul piano del mobile (dove il barman li prende), più la tazza
    di rame del Moscow Mule e la caraffa della spremuta."""
    for n in ('bicchiere_whisky', 'liquido_whisky', 'bicchiere_amaro', 'liquido_amaro', 'bicchiere_gin',
              'liquido_gin'):
        pb.togli(n)
    y = sp.BAR['y0'] + 0.15
    for forma, ((vetro, liq), _uso) in BICCHIERI.items():
        bm = bmesh.new()
        pb.tornio(bm, vetro, 0, 20)
        sp.oggetto('bicchiere_' + forma, bm, [M['vetro']], loc=(3.79, y, 0.931))
        bm = bmesh.new()
        pb.tornio(bm, liq, 0, 20)
        sp.oggetto('liquido_' + forma, bm, [M['liquido']], loc=(3.79, y, 0.931))
        y += 0.15
    # tazza di rame col manico
    bm = bmesh.new()
    pb.tornio(bm, [(0.0, 0.0), (0.04, 0.0), (0.043, 0.004), (0.043, 0.095), (0.0415, 0.0958), (0.040, 0.095),
                   (0.0395, 0.008), (0.0, 0.008)], 0, 20)
    for z in (0.025, 0.075):
        sp.scatola(bm, (0.052, 0.0, z), (0.024, 0.012, 0.008), 0, 0.003)
    sp.scatola(bm, (0.064, 0.0, 0.05), (0.008, 0.012, 0.058), 0, 0.003)
    sp.oggetto('bicchiere_tazza_rame', bm, [M['rame']], loc=(3.79, y, 0.931))
    bm = bmesh.new()
    pb.tornio(bm, [(0.0, 0.0088), (0.0388, 0.0088), (0.0388, 0.07), (0.0, 0.07)], 0, 20)
    sp.oggetto('liquido_tazza_rame', bm, [M['liquido']], loc=(3.79, y, 0.931))
    y += 0.15
    # caraffa della spremuta e dell'acqua
    bm = bmesh.new()
    pb.tornio(bm, [(0.0, 0.0), (0.045, 0.0), (0.048, 0.005), (0.05, 0.12), (0.04, 0.2), (0.042, 0.22),
                   (0.0402, 0.2205), (0.0382, 0.22), (0.0362, 0.2), (0.0462, 0.12), (0.0442, 0.012), (0.0, 0.012)],
              0, 20)
    sp.oggetto('caraffa', bm, [M['vetro']], loc=(3.79, y, 0.931))


# ---------------------------------------------------------------- ghiaccio e guarnizioni
def cubetto(bm, c, l, mi, giro=0.0):
    sp.scatola(bm, c, (l, l, l), mi, l * 0.18, giro, 1)


def guarnizioni(M):
    """Pezzi da mettere nei bicchieri (ognuno a parte, origine al centro): ghiaccio, fette di agrumi, oliva sullo
    stecchino, ciliegina, rametto di menta, chicchi di caffè, fragola. Qui stanno nel vassoio delle guarnizioni."""
    for n in ('fetta_lime',):
        pb.togli(n)
    xv, yv, zv = 2.95, 0.75, 0.9215  # vassoio sul piano di lavoro del barman
    bm = bmesh.new()
    sp.scatola(bm, (0, 0, 0.02), (0.16, 0.42, 0.04), 0, 0.004)
    for k in range(6):
        sp.scatola(bm, (0, -0.175 + 0.07 * k, 0.0335), (0.14, 0.058, 0.03), 1, 0.003)
    o = sp.oggetto('vassoio_guarnizioni', bm, [M['acciaio'], M['gomma']], loc=(xv, yv, zv))
    pezzi = {}
    bm = bmesh.new()
    for c, g in (((0.0, 0.0, 0.012), 0.2), ((0.02, 0.012, 0.03), 0.9), ((-0.016, 0.014, 0.028), 0.5)):
        cubetto(bm, c, 0.022, 0, g)
    pezzi['ghiaccio'] = (bm, [M['ghiaccio']])
    for nome, colore in (('fetta_lime', 'lime'), ('fetta_limone', 'limone'), ('fetta_arancia', 'arancia')):
        bm = bmesh.new()
        t = bmesh.new()
        r = 0.024 if nome == 'fetta_lime' else 0.03
        bmesh.ops.create_cone(t, cap_ends=True, segments=16, radius1=r, radius2=r, depth=0.006)
        bmesh.ops.rotate(t, verts=t.verts[:], cent=Vector(), matrix=Matrix.Rotation(math.pi / 2, 3, 'X'))
        pb.unisci(bm, t, 0)
        pezzi[nome] = (bm, [M[colore]])
    bm = bmesh.new()
    sp.sfera(bm, (0, 0, 0), 0.009, 0, 10, 6)
    sp.cilindro(bm, (0, 0, -0.03), (0, 0, 0.04), 0.0015, 1, 6)
    pezzi['oliva'] = (bm, [M['oliva'], M['tagliere']])
    bm = bmesh.new()
    sp.sfera(bm, (0, 0, 0), 0.01, 0, 10, 6)
    sp.cilindro(bm, (0, 0, 0.008), (0.004, 0, 0.035), 0.0012, 1, 5)
    pezzi['ciliegina'] = (bm, [M['ciliegia'], M['menta']])
    bm = bmesh.new()
    sp.cilindro(bm, (0, 0, -0.02), (0, 0, 0.03), 0.0015, 0, 5)
    for k in range(5):  # foglie: lamine sottili attorno al rametto
        a = k * 2.4
        sp.scatola(bm, (0.011 * math.cos(a), 0.011 * math.sin(a), 0.012 + 0.004 * k), (0.022, 0.011, 0.0012), 0,
                   0.0, a)
    pezzi['menta'] = (bm, [M['menta']])
    bm = bmesh.new()
    for k in range(3):
        t = bmesh.new()
        bmesh.ops.create_uvsphere(t, u_segments=8, v_segments=5, radius=0.006)
        bmesh.ops.scale(t, vec=Vector((1.0, 0.7, 0.5)), verts=t.verts[:])
        bmesh.ops.translate(t, vec=Vector((0.012 * (k - 1), 0.003 * (k % 2), 0)), verts=t.verts[:])
        pb.unisci(bm, t, 0)
    pezzi['chicchi_caffe'] = (bm, [M['caffe']])
    bm = bmesh.new()
    pb.tornio(bm, [(0.0, 0.0), (0.008, 0.004), (0.012, 0.016), (0.009, 0.026), (0.0, 0.028)], 0, 10)
    pezzi['fragola'] = (bm, [M['fragola']])
    for k, (nome, (bm, mats)) in enumerate(pezzi.items()):
        # a terra nel vassoio: le fette coricate, il resto dritto (2 mm sopra il fondo dello scomparto)
        yk = yv - 0.175 + 0.07 * (k % 6)
        xk = xv + (0.03 if k >= 6 else -0.02)
        o = sp.oggetto(nome, bm, mats, loc=(xk, yk, zv + 0.065))
        if nome.startswith('fetta'):
            o.rotation_euler = (math.pi / 2, 0, 0)


# ---------------------------------------------------------------- attrezzi e macchine
# Il posto di lavoro del barman (scelta del proprietario, 8 dicembre 2026: gesti veri fatti in Blender): lui sta a
# Y -0,4 dietro il bancone e gli attrezzi che prende in mano stanno attorno, a portata di braccio. Ognuno è un pezzo a
# parte (attrezzo_<nome>, origine al centro del fondo, o al centro per quelli coricati): il gioco lo prende dal piano
# e lo rimette. Il pozzetto del ghiaccio sta alla sua destra (+Y), mixing glass, shaker e il resto alla sinistra.
PIANO_Z = 0.9215  # piano di lavoro dietro il bancone
ATTREZZI = {  # nome: (X, Y) sul piano di lavoro
    'shaker': (2.93, -1.02),
    'mixing': (2.93, -0.82),
    'jigger': (2.88, -0.66),
    'colino': (2.99, -0.67),
    'cucchiaio': (2.95, -0.56),  # coricato, il manico verso il barman (+X)
    'pestello': (2.95, -1.15),  # coricato, verso il barman
    'paletta': (2.98, 0.24),  # sul ghiaccio del pozzetto
}
POZZETTO = (2.95, 0.12)  # pozzetto del ghiaccio (18 × 42 cm)


def attrezzi(M):
    """Sul piano di lavoro del barman: tagliere col coltello e spremiagrumi (fermi, un pezzo solo), pozzetto del
    ghiaccio coi cubetti (fermo) e gli attrezzi che il barman prende in mano, ognuno a parte: shaker, mixing glass,
    jigger, colino, cucchiaio da bar, pestello, paletta del ghiaccio."""
    bm = bmesh.new()
    z = PIANO_Z
    x = 2.95
    sp.scatola(bm, (x, -1.5, z + 0.01), (0.16, 0.3, 0.02), 4, 0.004)  # tagliere
    sp.scatola(bm, (x - 0.02, -1.48, z + 0.021), (0.016, 0.2, 0.003), 0, 0.001)  # lama
    sp.scatola(bm, (x - 0.02, -1.63, z + 0.0285), (0.022, 0.1, 0.018), 2, 0.005)  # manico
    pb.tornio(bm, [(0.0, 0.0), (0.05, 0.0), (0.05, 0.03), (0.046, 0.03), (0.02, 0.05), (0.0, 0.065)], 0, 16,
              (x, -1.85, z))  # spremiagrumi
    sp.oggetto('attrezzi', bm, [M['acciaio'], M['gomma'], M['nero'], M['ghiaccio'], M['tagliere'], M['vetro']])
    # pozzetto del ghiaccio d'acciaio coi cubetti
    bm = bmesh.new()
    px, py = POZZETTO
    sp.scatola(bm, (px, py, z + 0.06), (0.18, 0.42, 0.12), 0, 0.006)
    sp.scatola(bm, (px, py, z + 0.1205), (0.15, 0.39, 0.002), 1, 0.0)
    for i in range(14):
        cubetto(bm, (px - 0.05 + 0.035 * (i % 4), py - 0.15 + 0.045 * (i // 4) + 0.01 * (i % 2), z + 0.128), 0.022,
                1, i * 0.7)
    sp.oggetto('pozzetto_ghiaccio', bm, [M['acciaio'], M['ghiaccio']])

    def pezzo(nome, bm, mats, giro=0.0, alto=0.0):
        ax, ay = ATTREZZI[nome]
        o = sp.oggetto('attrezzo_' + nome, bm, mats, loc=(ax, ay, z + alto))
        o.rotation_euler = (0, 0, giro)
        return o

    # shaker (cobbler): bicchiere d'acciaio, coperchio col filtro e il tappino
    bm = bmesh.new()
    pb.tornio(bm, [(0.0, 0.0), (0.04, 0.0), (0.043, 0.004), (0.05, 0.15), (0.051, 0.152), (0.051, 0.16),
                   (0.048, 0.16), (0.047, 0.158), (0.0, 0.158)], 0, 20)
    pb.tornio(bm, [(0.0, 0.155), (0.052, 0.155), (0.053, 0.175), (0.03, 0.23), (0.016, 0.235), (0.0, 0.235)], 0, 20)
    pb.tornio(bm, [(0.0, 0.236), (0.019, 0.236), (0.02, 0.262), (0.012, 0.268), (0.0, 0.268)], 0, 16)
    pezzo('shaker', bm, [M['acciaio']])
    # mixing glass di vetro spesso
    bm = bmesh.new()
    pb.tornio(bm, [(0.0, 0.0), (0.042, 0.0), (0.044, 0.15), (0.0425, 0.1508), (0.041, 0.15), (0.0395, 0.012),
                   (0.0, 0.012)], 0, 18)
    pezzo('mixing', bm, [M['vetro']])
    # jigger a due coppe (in piedi sulla coppa grande)
    bm = bmesh.new()
    pb.tornio(bm, [(0.0, 0.0), (0.022, 0.0), (0.013, 0.045), (0.022, 0.08), (0.021, 0.081), (0.012, 0.046),
                   (0.0205, 0.002), (0.0, 0.002)], 0, 14)
    pezzo('jigger', bm, [M['acciaio']])
    # colino (hawthorne): disco forato, molla e manico, coricato col manico verso il barman
    bm = bmesh.new()
    pb.tornio(bm, [(0.0, 0.0), (0.04, 0.0), (0.04, 0.003), (0.0, 0.003)], 0, 18)
    sp.cilindro(bm, (0.0, 0.0, 0.0015), (0.1, 0.0, 0.0015), 0.006, 0, 8)
    pezzo('colino', bm, [M['acciaio']])
    # cucchiaio da bar a spirale (lungo 30 cm), coricato col manico verso il barman
    bm = bmesh.new()
    sp.cilindro(bm, (-0.13, 0.0, 0.006), (0.15, 0.0, 0.006), 0.003, 0, 6)
    sp.sfera(bm, (-0.142, 0.0, 0.006), 0.012, 0, 8, 5)
    pezzo('cucchiaio', bm, [M['acciaio']])
    # pestello di legno scuro col fondo di gomma, coricato
    bm = bmesh.new()
    sp.cilindro(bm, (-0.11, 0.0, 0.013), (0.1, 0.0, 0.013), 0.012, 0, 10)
    sp.cilindro(bm, (-0.125, 0.0, 0.013), (-0.107, 0.0, 0.013), 0.015, 1, 10)  # il legno entra 3 mm nella gomma
    pezzo('pestello', bm, [M['tagliere'], M['gomma']])
    # paletta del ghiaccio, appoggiata sui cubetti
    bm = bmesh.new()
    sp.scatola(bm, (0.0, 0.0, 0.015), (0.07, 0.11, 0.03), 0, 0.006)
    sp.cilindro(bm, (0.0, 0.055, 0.015), (0.0, 0.13, 0.02), 0.008, 0, 8)
    pezzo('paletta', bm, [M['acciaio']], alto=0.13)


# ---------------------------------------------------------------- scala da bar (scelta del proprietario)
# Il barman non arriva alle mensole alte: c'è una scaletta d'ottone appesa a una barra lungo il mobile, che scorre.
# Pezzo scala_bar: origine sul gancio della barra (si sposta lungo Y e si gira attorno all'asse della barra, Y);
# fatta aperta (appoggiata, le ruote a terra 48 cm fuori); chiusa si gira di SCALA['chiusa'] verso le mensole (le
# ruote scendono di 3 cm: dietro il bancone il pavimento non si vede).
SCALA = dict(x=3.84, z=2.78, fuori=0.48, largo=0.2, gradini=(0.35, 0.70, 1.05, 1.40), chiusa=-0.10, casa=-1.95,
             y0=-2.0, y1=3.1)


def scala_bar(M, col=None):
    """Barra d'ottone lungo il mobile del bar (staffe al muro) e scaletta con quattro gradini di mogano."""
    bm = bmesh.new()
    x, z = SCALA['x'], SCALA['z']
    sp.cilindro(bm, (x, SCALA['y0'] - 0.15, z), (x, SCALA['y1'] + 0.05, z), 0.012, 0, 12)
    for y in (SCALA['y0'] - 0.1, 0.55, SCALA['y1']):
        sp.cilindro(bm, (x, y, z), (4.12, y, z), 0.007, 0, 8)
        sp.cilindro(bm, (4.112, y, z - 0.03), (4.112, y, z + 0.03), 0.02, 0, 10)
    sp.oggetto('barra_scala', bm, [M['ottone']], col=col)
    bm = bmesh.new()
    f, h0, w = SCALA['fuori'], SCALA['z'], SCALA['largo']
    lato = lambda h: -f * (1 - h / h0)  # x del montante all'altezza h da terra
    for s in (-w, w):
        sp.cilindro(bm, (lato(0.03), s, 0.03 - h0), (-0.004, s, -0.03), 0.014, 0, 10)
        sp.cilindro(bm, (-0.004, s, -0.03), (0.0, s, 0.028), 0.01, 0, 8)  # gancio sulla barra
        sp.cilindro(bm, (0.0, s, 0.028), (0.03, s, 0.012), 0.008, 0, 8)
        sp.cilindro(bm, (lato(0.0), s - 0.012, 0.03 - h0), (lato(0.0), s + 0.012, 0.03 - h0), 0.03, 2, 14)  # ruota
    for h in SCALA['gradini']:
        cx = lato(h) - 0.075
        sp.scatola(bm, (cx, 0.0, h - 0.0125 - h0), (0.17, 2 * w - 0.03, 0.025), 1, 0.004)
        sp.cilindro(bm, (cx - 0.087, -w + 0.015, h - 0.012 - h0), (cx - 0.087, w - 0.015, h - 0.012 - h0), 0.006, 0, 8)
    o = sp.oggetto('scala_bar', bm, [M['ottone'], M['piano_bar'], M['gomma']], loc=(x, SCALA['casa'], z), col=col)
    o.rotation_euler = (0, SCALA['chiusa'], 0)
    return o


def macchina_caffe(M):
    """Macchina dell'espresso da bar (per l'Espresso Martini), acciaio e ottone, con due gruppi, sul mobile a nord."""
    bm = bmesh.new()
    x, y, z = 3.89, 2.78, 0.931  # dietro a 4,07: davanti alla boiserie (4,08)
    sp.scatola(bm, (x, y, z + 0.2), (0.36, 0.5, 0.4), 0, 0.02, seg=3)
    sp.scatola(bm, (x - 0.181, y, z + 0.38), (0.004, 0.48, 0.03), 1, 0.0)
    for dy in (-0.11, 0.11):
        sp.cilindro(bm, (x - 0.2, y + dy, z + 0.25), (x - 0.25, y + dy, z + 0.25), 0.03, 1, 14)
        sp.cilindro(bm, (x - 0.26, y + dy, z + 0.23), (x - 0.26, y + dy, z + 0.17), 0.024, 2, 12)
        sp.cilindro(bm, (x - 0.26, y + dy, z + 0.2), (x - 0.36, y + dy, z + 0.2), 0.006, 2, 8)
    sp.scatola(bm, (x - 0.24, y, z + 0.006), (0.1, 0.42, 0.012), 0, 0.002)  # griglia
    sp.scatola(bm, (x + 0.03, y, z + 0.405), (0.26, 0.44, 0.012), 1, 0.003)  # piano scaldatazze
    sp.oggetto('macchina_caffe', bm, [M['acciaio'], M['ottone'], M['nero']])


def secchiello_champagne(M):
    """Secchiello d'acciaio col ghiaccio e lo champagne, su un piedistallo d'ottone accanto al bancone, dalla parte
    dei clienti, col tovagliolo bianco appeso."""
    bm = bmesh.new()
    pb.tornio(bm, [(0.0, 0.0), (0.18, 0.0), (0.18, 0.012), (0.03, 0.03), (0.0, 0.03)], 0, 20)
    sp.cilindro(bm, (0, 0, 0.02), (0, 0, 0.605), 0.016, 0, 10)
    pb.tornio(bm, [(0.0, 0.6), (0.1, 0.6), (0.1, 0.612), (0.0, 0.612)], 0, 20)
    pb.tornio(bm, [(0.0, 0.614), (0.09, 0.614), (0.11, 0.82), (0.115, 0.825), (0.11, 0.83), (0.103, 0.826),
                   (0.084, 0.624), (0.0, 0.624)], 1, 24)
    for i in range(10):
        a = i * 0.63
        cubetto(bm, (0.06 * math.cos(a), 0.06 * math.sin(a), 0.8), 0.024, 2, a)
    sp.scatola(bm, (0.1, 0.0, 0.74), (0.006, 0.12, 0.17), 3, 0.002, 0.3)  # tovagliolo
    sp.oggetto('secchiello_champagne', bm, [M['ottone'], M['acciaio'], M['ghiaccio'], M['bianco']],
               loc=(1.95, -2.5, 0.001))
    bm = bmesh.new()
    bottiglia(bm, 'champagne', 'champagne', 'etichetta_nera', 'oro')
    o = sp.oggetto('champagne_nel_secchiello', bm, [M[x] for x in MAT_BOTTIGLIE], loc=(1.95, -2.5, 0.65))
    o.rotation_euler = (0.25, 0, 0)


def ghiaccio_secchiello(M):
    """Cubetti nel secchiello del ghiaccio sul bancone."""
    bm = bmesh.new()
    for i in range(9):
        a = i * 0.7
        r = 0.035 * (i % 3)
        cubetto(bm, (2.62 + r * math.cos(a), 0.95 + r * math.sin(a), 1.1005 + 0.16 + 0.006 * (i % 2)), 0.024, 0, a)
    sp.oggetto('ghiaccio_bancone', bm, [M['ghiaccio']])


PEZZI = {'bottiglie': bottiglie, 'bicchieri': bicchieri, 'guarnizioni': guarnizioni, 'attrezzi': attrezzi,
         'macchina_caffe': macchina_caffe, 'secchiello_champagne': secchiello_champagne,
         'ghiaccio_secchiello': ghiaccio_secchiello, 'scala_bar': scala_bar}


def costruisci(pezzi=None):
    M = sp.mat()
    sp.mat_bar(M)
    mat_lusso(M)
    for nome in pezzi or PEZZI:
        PEZZI[nome](M)
    return pb.controlla(sp.collezione())
