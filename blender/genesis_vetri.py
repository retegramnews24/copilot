# Binotto GT, Genesis GMR-001: vetri, luci, griglie, scarichi, specchi, tergicristallo, antenne e viti. Lo usa genesis_build.py.
# Le forme misurate sono in genesis_vetri.json (i pezzi piccoli sono misurati ingranditi, «scala»); aste e viti si fanno qui.
import json
import math
import os

import numpy as np

# antenna sul tetto, sonda e tubo di Pitot sul cofano (sul lato destro): punti dell'asse e raggio
ASTE = [('genesis_nero', [((-.1818, -.681, .970), .0032), ((-.1818, -.6822, .990), .0030), ((-.1818, -.6835, 1.000), .0012), ((-.1818, -.6978, 1.218), .0010)]),
        ('genesis_nero', [((-.2425, -1.3056, .600), .0066), ((-.2425, -1.3058, .640), .0060), ((-.2425, -1.3059, .669), .0034)]),
        ('genesis_cromo', [((-.2425, -1.3059, .668), .0024), ((-.2425, -1.3061, .761), .0024)]),
        ('genesis_nero', [((-.2425, -1.3061, .760), .0039), ((-.2425, -1.3061, .778), .0039), ((-.2425, -1.3061, .781), .0020)])]
# tergicristallo: al centro, appoggiato al vetro; (y, z) delle parti
BRACCIO = [(-1.2171, .7107), (-1.180, .7482), (-1.137, .7800), (-1.090, .8185), (-1.057, .8442)]
SPAZZOLA = [(-1.1812, .7223), (-1.143, .7567), (-1.100, .7915), (-1.055, .8245), (-1.000, .8600), (-.960, .8850), (-.9102, .9147)]


def curva(p, n):  # curva morbida per i punti
    p = np.asarray(p, float)
    t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    m = np.gradient(p, t, axis=0)
    x = np.linspace(0, t[-1], n)
    i = np.clip(np.searchsorted(t, x) - 1, 0, len(t) - 2)
    h = (t[i + 1] - t[i])[:, None]
    u = (x - t[i])[:, None] / h
    return (2 * u**3 - 3 * u**2 + 1) * p[i] + (u**3 - 2 * u**2 + u) * h * m[i] + (3 * u**2 - 2 * u**3) * p[i + 1] + (u**3 - u**2) * h * m[i + 1]


def sezioni(L):  # unisce anelli con lo stesso numero di punti, con i tappi
    n = len(L[0])
    V = np.vstack(L)
    F = [[j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i] for j in range(len(L) - 1) for i in range(n)]
    return V, F + [list(range(n))[::-1], [(len(L) - 1) * n + i for i in range(n)]]


def asta(P, lati=12):
    L = []
    for (p, r), q in zip(P, np.gradient(np.array([p for p, _ in P]), axis=0)):
        q = q / np.linalg.norm(q)
        a = np.cross(q, (1, 0, 0))
        a /= np.linalg.norm(a)
        b = np.cross(q, a)
        L.append(np.array(p) + r * np.array([a * math.cos(t) + b * math.sin(t) for t in np.arange(lati) * 2 * math.pi / lati]))
    return sezioni(L)


def lama(P, largo, sotto, sopra):  # barra lungo una curva sul piano centrale: larghezza e quanto sta sotto e sopra (numeri o file di numeri)
    P = np.asarray(P, float)
    t = np.gradient(P, axis=0)
    t /= np.linalg.norm(t, axis=1)[:, None]
    n = np.c_[-t[:, 1], t[:, 0]]
    largo, sotto, sopra = (np.broadcast_to(x, len(P)) for x in (largo, sotto, sopra))
    L = []
    for p, m, w, g, s in zip(P, n, largo, sotto, sopra):
        a, b = p - m * g, p + m * s
        L.append(np.array([(-w / 2, *a), (w / 2, *a), (w / 2 * .8, *b), (-w / 2 * .8, *b)]))
    return sezioni(L)


def materiali(M):
    m = M['materiale']
    R = dict(vetro=m('genesis_vetro', (.02, .03, .035), .03, alfa=.42), lenti=m('genesis_lente', (.75, .82, .88), .02, alfa=.14), faro=m('genesis_faro', (.16, .17, .18), .22, 1),
             led=m('genesis_led', (.92, .96, 1), .15, acceso=2.2), lama=m('genesis_lama', (.95, .97, 1), .3, acceso=1.2), retro=m('genesis_retro', (.75, .004, .003), .25, acceso=1.2),
             griglie=m('genesis_griglia', (.03, .03, .032), .6), perni=m('genesis_cromo', (.32, .33, .34), .3, 1), scarico=m('genesis_scarico', (.13, .115, .10), .38, 1),
             specchio=m('genesis_specchio', (.75, .78, .8), .03, 1), pannello=m('genesis_pannello', (.012, .013, .015), .08),
             spie=m('genesis_spia', (1, .95, .85), .2, acceso=.5), verdi=m('genesis_verde', (.01, .6, .03), .2, acceso=.5))
    # rete delle prese: fili sottili sul fondo nero
    t = R['griglie'].node_tree
    for n in list(t.nodes):
        if n.name.startswith('rete'):
            t.nodes.remove(n)
    c = t.nodes.new('ShaderNodeTexCoord')
    v = t.nodes.new('ShaderNodeTexVoronoi')
    r = t.nodes.new('ShaderNodeValToRGB')
    c.name, v.name, r.name = 'rete1', 'rete2', 'rete3'
    v.feature = 'DISTANCE_TO_EDGE'
    v.inputs['Scale'].default_value = 190
    v.inputs['Randomness'].default_value = 0
    r.color_ramp.elements[0].position, r.color_ramp.elements[0].color = .10, (.10, .10, .105, 1)
    r.color_ramp.elements[1].position, r.color_ramp.elements[1].color = .16, (.002, .002, .002, 1)
    t.links.new(c.outputs['Object'], v.inputs['Vector'])
    t.links.new(v.outputs['Distance'], r.inputs[0])
    t.links.new(r.outputs[0], next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'])
    return R


def costruisci(M):
    bpy, mat = M['bpy'], materiali(M)
    with open(os.path.join(M['QUI'], 'genesis_vetri.json'), encoding='utf-8') as f:
        J = json.load(f)
    for nome, G in J['pezzi'].items():
        L, C = M['apri'](G, J['unita'])
        M['superficie'](nome, L, C, mat[nome], (), G['scala'])
        if nome == 'retro':  # la striscia sporge un millimetro dal bordo di coda
            M['raccolta'].objects['genesis_retro'].location.y = .0012
    pezzi = {}

    def metti(nome, V, F):
        v, f = pezzi.setdefault(nome, ([], []))
        k = sum(len(x) for x in v)
        v.append(np.asarray(V))
        f += [[i + k for i in q] for q in F]

    for nome, P in ASTE:
        metti(nome, *asta(P))
    b, s = curva(BRACCIO, 26), curva(SPAZZOLA, 50)
    u = np.linspace(0, 1, 26)
    metti('genesis_nero', *lama(b, .0135 - .004 * u, .0035, .0035 - .001 * u))
    metti('genesis_nero', *lama(s, .0080, -.0028, .0062))  # portaspazzola
    metti('genesis_gomma', *lama(s, .0022, .0030, .0030))
    metti('genesis_nero', *asta([((0, -1.2330, .6930), .0071), ((0, -1.2125, .7125), .0071), ((0, -1.2105, .7145), .0045)], 20))
    for q in (.16, .40, .60, .84):  # ganci che tengono la spazzola
        i = int(q * 49)
        metti('genesis_nero', *lama(s[i - 2:i + 3], .0100, -.0020, .0085))
    for x, y, z, a, e, c, r in J['viti']:  # teste esagonali
        n = np.array((a, e, c)) / math.sqrt(a * a + e * e + c * c)
        t = np.cross(n, (0, 1, 0) if abs(n[1]) < .9 else (1, 0, 0))
        t /= np.linalg.norm(t)
        g = np.cross(n, t)
        for v in (1, -1):
            o = [np.array((x, y, z)) + n * h + k * r * np.array([t * math.cos(w) + g * math.sin(w) for w in np.arange(6) * math.pi / 3]) for h, k in ((-.002, 1), (.0012, 1), (.0018, .85))]
            V, F = sezioni([w * (v, 1, 1) for w in o])
            metti('genesis_cromo', V, [q[::v] for q in F])
    M['materiale']('genesis_gomma', (.012, .012, .012), .8)
    for nome, (V, F) in pezzi.items():
        me = bpy.data.meshes.new(nome + '_aste')
        me.from_pydata(np.vstack(V).tolist(), [], F)
        bm = M['bmesh'].new()
        bm.from_mesh(me)
        M['bmesh'].ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
        me.shade_smooth()
        me.set_sharp_from_angle(angle=.7)
        me.materials.append(bpy.data.materials[nome])
        o = bpy.data.objects.new(nome + '_aste', me)
        o.location.x = M['ACCANTO']
        M['raccolta'].objects.link(o)
