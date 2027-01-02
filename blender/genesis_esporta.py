# Genesis GMR-001: dall'auto approvata (con le livree) alla versione leggera per il gioco. L'auto approvata non cambia.
#   blender -b genesis-gmr001.blend --python-exit-code 1 --python genesis_esporta.py -- <cartella di uscita>
# Esce genesis.glb con due versioni, da vicino e da lontano (nomi con «_lontana»). I disegni li fa genesis_disegni_gioco.py.
# Le linee fra i pannelli diventano un disegno (textures/genesis-fughe.png), che genesis_disegni_gioco.py mette sopra la livrea.
# Stesso metodo delle altre (attrezzi di valkyrie_esporta.py e toyota_esporta.py, da tenere accanto). 17 e 19 hanno la stessa forma: cambia solo
# il disegno; le quattro alette davanti, nere o bianche, prendono la tinta unita della presa sul tetto.
import ast
import json
import math
import os
import sys
import time

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

USCITA = os.path.abspath(sys.argv[sys.argv.index('--') + 1])
os.makedirs(USCITA, exist_ok=True)
QUI = os.path.dirname(os.path.abspath(__file__))
SCENA = bpy.context.scene.collection
AUTO = bpy.data.collections['GENESIS_nostra']
INIZIO = time.time()
L = {'__name__': 'livree', 'CARTELLA': QUI}
exec(compile(open(os.path.join(QUI, 'genesis_livree.py'), encoding='utf-8').read(), 'livree', 'exec'), L)
SERVE = {'valkyrie_esporta.py': {'Mucchio', 'unisci', 'leggi', 'forma', 'salda', 'alleggerisci', 'normali_vere', 'uv_carbonio', 'scuri', 'materiale', 'metti', 'colore', 'visibili'}, 'toyota_esporta.py': {'infittisci'}}
for f, nomi in SERVE.items():
    for n in ast.parse(open(os.path.join(QUI, f), encoding='utf-8').read()).body:
        if getattr(n, 'name', None) in nomi:
            exec(compile(ast.Module([n], []), f, 'exec'), globals())

VISTE, STRISCIA, PRESA = L['VISTE'], L['STRISCIA'], L['PRESA_POSTO']
MACCHIA = {'pinna': ((VISTE['pin_s'][8] + 30) / 8192, (VISTE['pin_s'][9] + 15) / 8192), 'bianco': ((PRESA[0] + PRESA[2] / 2) / 8192, (PRESA[1] + PRESA[2] / 2) / 8192), 'pannello': ((VISTE['ala'][8] + 30) / 8192, (VISTE['ala'][9] + 15) / 8192)}  # alette; vetro nero sul fianco
DOVE = {
    'livrea_17': 'carrozzeria', 'pannello': 'carrozzeria', 'carbonio': 'carbonio', 'dentro_fibra': 'carbonio', 'vetro': 'vetri', 'lente': 'vetri', 'led': 'fari', 'lama': 'fari', 'retro': 'stop', 'spia': 'spie', 'verde': 'spie',
    **{k: 'cromature' for k in ('cromo', 'specchio', 'scarico', 'ferro', 'faro', 'portamozzo', 'bracci', 'paratia', 'cambio', 'ammortizzatore', 'dentro_alluminio', 'dentro_ferro', 'dentro_ottone', 'dentro_specchio')},
}
TESSUTO = (.456, .292, .080)  # media dell'immagine del tessuto
# quanto resta di ogni pezzo; gli altri secondo quanti triangoli hanno
RESTA = {
    'pelle': .15, 'fascia': .25, 'carbonio': .12, 'fessure': .2, 'faro': .09, 'griglie': .22, 'led': .12, 'lama': .4, 'lenti': .16, 'nero': .16, 'pannello': .3, 'perni': .12, 'cromo_aste': .4, 'scarico': .12, 'retro': .8, 'vetro': .5,
    'spie': .3, 'verdi': .3, 'int_guscio': .07, 'int_sedile': .075, 'int_testa': .10, 'int_volante_volante': .06, 'int_volante_palette': .09, 'int_volante_ghiere': .25, 'int_volante_selettori': .35, 'int_volante_oro': .16,
    'sosp_cambio': .05, 'sosp_portaA': .05, 'sosp_portaP': .05, 'sosp_snodiA': .05, 'sosp_snodiP': .05, 'sosp_paratia': .12,
}
RUOTA = {'gomma_S': .045, 'gomma_D': .045, 'razza': .037, 'fascia': 1, 'canale': .16, 'campana': .09, 'disco': .10, 'mozzo': .16, 'dado': .09, 'dado_anello': .2, 'stelo': .25, 'pinza': .07, 'boccole': .12, 'perni': .2}
FERMI = ('pinza', 'pastiglie')  # sterzano con la ruota ma non girano
NUMERI = ('int_scritte_volante_schermo', 'int_volante_schermo_riquadri', 'int_scritte_tempi_dati', 'int_tempi_riquadri', 'int_scritte_radar_dati', 'int_radar_auto')  # finti: a parte, nel gioco li sostituisce il cruscotto vivo
DAVANTI = .477  # quanto peso sta davanti: da qui il baricentro, che nel gioco e' l'origine
CENTRO_V = np.array((.1688, -.545, .543))  # perno del volante: il centro del piantone, che e' dritto

corto = lambda m: m.name.replace('genesis_', '') if m else ''


def slega(P, T):  # dove su un lato si toccano tre o piu' facce lo strumento di Blender si ferma: li' le facce si staccano
    lati = np.sort(np.stack([T, np.roll(T, -1, 1)], -1).reshape(-1, 2), 1)
    _, di, quanti = np.unique(lati, axis=0, return_inverse=True, return_counts=True)
    di = di.ravel()
    if (quanti < 3).all():
        return P, T
    o = np.argsort(di, kind='stable')
    o = o[quanti[di[o]] == 2].reshape(-1, 2)  # coppie di lati uguali, numero del lato = angolo da cui parte
    dopo = lambda e: e // 3 * 3 + (e + 1) % 3  # noqa: E731
    a, b = np.r_[o[:, 0], dopo(o[:, 0])], np.r_[o[:, 1], dopo(o[:, 1])]
    V = T.ravel()
    gira = V[a] != V[b]
    b[gira] = np.r_[dopo(o[:, 1]), o[:, 1]][gira]
    chi = np.arange(len(V))
    while True:
        m = np.minimum(chi[a], chi[b])
        nuovo = chi.copy()
        np.minimum.at(nuovo, a, m)
        np.minimum.at(nuovo, b, m)
        if (nuovo == chi).all():
            break
        chi = nuovo
    _, primo, T2 = np.unique(chi, return_index=True, return_inverse=True)
    return P[V[primo]], T2.reshape(-1, 3)


def riduci(P, T, resta):  # alleggerisci, e se si ferma troppo presto stacca prima le facce a tre a tre
    a = alleggerisci(P, T, resta)
    if resta < 1 and len(a[1]) > 1.15 * resta * len(T) + 20:
        a = alleggerisci(*slega(P, T), resta)
    if resta < 1:  # a volte un punto scappa lontano dalla forma: torna sul posto piu' vicino
        bv, V = BVHTree.FromPolygons(P.tolist(), T.tolist()), a[0]
        for i, v in enumerate(V):
            dove, _, _, lontano_ = bv.find_nearest(Vector(v))
            if lontano_ > .006:
                V[i] = dove
    return a


def alleggerisci_bordo(P, T, resta, fermi):  # come alleggerisci, ma i punti dove vernice e fibra si toccano restano tutti: niente fessure
    ob = forma('tmp', P, T)
    g = ob.vertex_groups.new(name='g')
    g.add(np.flatnonzero(~fermi).tolist(), 1, 'REPLACE')
    d = ob.modifiers.new('d', 'DECIMATE')
    d.ratio, d.use_collapse_triangulate, d.vertex_group, d.vertex_group_factor = resta, True, 'g', 1000
    me = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    co, ve, _, _ = leggi(me)
    co, ve = co.copy(), ve.copy()
    me = ob.data
    bpy.data.objects.remove(ob)
    bpy.data.meshes.remove(me)
    return co, ve


def versi(Q):
    f = np.cross(Q[:, 1] - Q[:, 0], Q[:, 2] - Q[:, 0])
    return f / np.maximum(np.linalg.norm(f, axis=1), 1e-12)[:, None]


def vicine(Q, P, T):  # per ogni triangolo nuovo quello pieno da cui viene: il piu' vicino che guarda dalla stessa parte (pinna e ala sono sottili)
    bv, F, FQ = BVHTree.FromPolygons(P.tolist(), T.tolist()), versi(P[T]), versi(Q)
    esce = np.empty(len(Q), int)
    for i, (c, n) in enumerate(zip(Q.mean(1), FQ)):
        k = bv.find_nearest(Vector(c))[2]
        if F[k] @ n < .3:
            altri = [h for h in bv.find_nearest_range(Vector(c), .03) if F[h[2]] @ n > .3]
            k = min(altri, key=lambda h: h[3])[2] if altri else k
        esce[i] = k
    return esce


def ridai(Q, U0):  # ogni triangolo resta sul riquadro del disegno dove stava quello pieno; U0 = il suo disegno
    U = U0.mean(1)[:, None].repeat(3, 1).astype(np.float32)  # le tinte unite
    u, v = U[:, 0].T * 8192
    a, b, w, h = STRISCIA
    t = (u > a) & (u < a + w) & (v > b) & (v < b + h)
    U[t, :, 0] = (a + np.clip((Q[t][..., 1] + 2.5) / 5.02, .001, .999) * w) / 8192
    unita = np.ptp(U0.reshape(len(U0), -1, 2), axis=1).max(1) < 1e-7
    for asse, verso, ua, va, u0, v0, lu, lv, px, py in VISTE.values():
        t = ~unita & (u >= px) & (u <= px + lu * 1400) & (v >= py) & (v <= py + lv * 1400)
        U[t, :, 0] = (px + np.clip(Q[t][..., ua] - u0, .001, lu - .001) * 1400) / 8192
        U[t, :, 1] = (py + np.clip(Q[t][..., va] - v0, .001, lv - .001) * 1400) / 8192
    return U


def stendi(P, T):
    ob = forma('genesis_pelle_prova', P, T, bpy.data.materials['genesis_livrea_17'])
    L['stendi'](ob)
    me = ob.data
    uv = np.empty(len(me.loops) * 2, np.float32)
    me.uv_layers.active.data.foreach_get('uv', uv)
    bpy.data.objects.remove(ob)
    bpy.data.meshes.remove(me)
    return uv.reshape(-1, 3, 2)


def fai(nome, me, M, mats, resta, scelti=None, disegno=None):  # -> {pezzo del gioco: [Mucchio]}
    co, ve, no, mi = leggi(me)
    co, no = co + M, no / np.maximum(np.linalg.norm(no, axis=-1, keepdims=True), 1e-9)
    if scelti is not None:  # un lato solo, e girato
        s, gira = scelti(co[ve])
        ve, no, mi = ve[s], no[s] @ gira[0].T, mi[s]
        co = (co - gira[1]) @ gira[0].T + gira[1]
    if nome == 'fessure':
        ve, no, mi = ve[~FUGHE], no[~FUGHE], mi[~FUGHE]
    if nome == 'retro':  # un filo piu' in fuori: la fibra alleggerita non la copre
        co = co + np.array((0, .0025, 0), np.float32)
    esce, chiave, due = {}, lambda p: [tuple(q) for q in np.round(p, 5).tolist()], set()
    if nome == 'pelle':
        due = set(chiave(co[np.unique(ve[mi == 0])])) & set(chiave(co[np.unique(ve[mi == 1])]))
    for i in np.unique(mi):
        n, s = corto(mats[i]), mi == i
        P, T, buoni = salda(co, ve[s])
        if not len(T):
            continue
        dest, C = DOVE.get(n, 'parti'), TESSUTO if n == 'dentro_tessuto' else colore(mats[i])
        P2, T2 = alleggerisci_bordo(P, T, resta, np.array([p in due for p in chiave(P)])) if due else riduci(P, T, resta)
        if nome == 'pelle' and dest == 'carrozzeria':
            n0 = len(T2)
            P2, T2 = infittisci(P2, T2, (P, T, no[s][buoni]), 4.5)
            print('PELLE', n0, '->', len(T2), flush=True)
        Q = P2[T2]
        N = normali_vere(Q, (P, T, no[s][buoni]))
        U = np.zeros((len(Q), 3, 2), np.float32)
        if nome.startswith('int_volante_luci'):
            dest = 'spie'
            C = (.012, .014, .018)  # spente: le accende il gioco
        elif nome.startswith(NUMERI):
            dest = 'numeri'
        elif n.startswith('dentro_luce_'):
            dest = 'spie'
        elif nome == 'carbonio' and i == 1:
            dest = 'carrozzeria'
            U[:] = MACCHIA['bianco']
        elif n in MACCHIA:
            U[:] = MACCHIA[n]
        elif dest == 'carrozzeria':
            U0 = disegno[s][buoni][vicine(Q, P, T)]
            U = ridai(Q, U0)
            if nome == 'pelle':  # qui la vernice si stende di nuovo, come fa genesis_livree.py; pinna, paratie e ala restano dove sono
                u, v = U0.mean(1).T * 8192
                fibra = np.zeros(len(Q), bool)
                for k in ('pin_s', 'pin_d', 'par_s', 'par_d', 'ala'):
                    lu, lv, px, py = VISTE[k][6:]
                    fibra |= (u >= px) & (u <= px + lu * 1400) & (v >= py) & (v <= py + lv * 1400)
                dove = ~fibra & (Q[:, :, 1].mean(1) > .2) & (Q[:, :, 1].mean(1) < 1.8)  # solo dietro l'abitacolo: altrove taglia le scritte sugli angoli
                U[dove] = stendi(P2, T2)[dove]
        elif dest == 'carbonio':
            U = uv_carbonio(Q, N)
            c = Q.mean(1)
            p = (c[:, 1] > .85) & (c[:, 1] < 2.2) & ((abs(c[:, 0]) < .08) & (c[:, 2] > .60) | (abs(c[:, 0]) < .02) & (c[:, 2] > .42)) if nome in ('pelle', 'carbonio') else np.zeros(len(Q), bool)
            if p.any():  # il resto della pinna: lo stesso nero del suo disegno, se no si vede la giunta
                esce.setdefault('carrozzeria', []).append(Mucchio(Q[p], N[p], np.full((p.sum(), 3, 2), MACCHIA['pinna'], np.float32), np.repeat(np.array(C, np.float32)[None], p.sum(), 0)))
                Q, N, U = Q[~p], N[~p], U[~p]
        esce.setdefault(dest, []).append(Mucchio(Q, N, U, np.repeat(np.array(C, np.float32)[None], len(Q), 0)))
    return esce


def fughe():  # le fessure fra i pannelli, disegnate nei riquadri della livrea -> quali facce del pezzo bastano cosi'
    L['misura']()
    F = L['FONDI']
    co, ve, _, _ = leggi(bpy.data.objects['genesis_fessure'].data)
    Q = co[ve]
    A = np.zeros((8192, 8192), np.uint8)
    lungo = np.linalg.norm(Q - np.roll(Q, -1, 1), axis=2).max(1)
    n = np.ceil(lungo / .0006).astype(int) + 1
    bastano = np.zeros(len(Q), int)
    for k in np.unique(n):  # punti fitti su ogni faccia
        quali = np.flatnonzero(n == k)
        i, j = np.meshgrid(np.arange(k + 1), np.arange(k + 1))
        i, j = i[i + j <= k] / k, j[i + j <= k] / k
        P = (Q[quali, 0][:, None] * (1 - i - j)[:, None] + Q[quali, 1][:, None] * i[:, None] + Q[quali, 2][:, None] * j[:, None])
        di = np.repeat(quali, len(i))
        P = P.reshape(-1, 3)
        ok = np.zeros(len(P), bool)
        for v in ('sin', 'des', 'alto', 'dav', 'die', 'den_s', 'den_d'):
            asse, verso, ua, va, u0, v0, lu, lv, px, py = VISTE[v]
            a, b = P[:, ua] - u0, P[:, va] - v0
            t = (a > 0) & (a < lu) & (b > 0) & (b < lv)
            t[t] = abs((P[t, asse] - L['leggi_fondo'](F[v], a[t], b[t])) * (verso or 1) - .0022) < .0032  # quelle sotto la pelle non si vedono
            A[(py + b[t] * 1400).astype(int), (px + a[t] * 1400).astype(int)] = 255
            ok |= t
        bastano += np.bincount(di[ok], minlength=len(Q)) > len(i) * .5
    c = Q.mean(1)
    bastano += (abs(c[:, 0]) < .012) & (c[:, 1] > 1.4)  # sulla pinna: alleggerite diventano schegge
    L['scrivi_png'](os.path.join(QUI, 'textures', 'genesis-fughe.png'), np.repeat(A[:, :, None], 3, 2))
    print('FUGHE', len(Q), 'disegnate', int((bastano > 0).sum()), 'punti', int((A > 0).sum()), round(time.time() - INIZIO), 's', flush=True)
    return bastano > 0


FUGHE = fughe()
dg = bpy.context.evaluated_depsgraph_get()
pezzi, ruote, prima = {}, {}, 0
# le ruote sono inclinate (campanatura): escono dritte, e l'inclinazione la mette il gioco
MOZZI = {}
for o in AUTO.objects:
    if o.name.startswith('genesis_ruota_') and '_gomma' in o.name:
        P = np.array([v.co[:] for v in o.data.vertices])
        c = (P.min(0) + P.max(0)) / 2
        w, E = np.linalg.eigh(np.cov((P - c).T))
        a = E[:, np.argmax([min(abs(w[i] - w[j]) for j in range(3) if j != i) for i in range(3)])]
        a = a * np.sign(a[0])
        chi = o.name[14] + ('S' if c[0] > 0 else 'D')  # S = sinistra, x positivo
        MOZZI[chi] = c, np.array(((a[0], 0, a[2]), (0, 1, 0), (-a[2], 0, a[0])))
        print('MOZZO', chi, c.round(4).tolist(), 'campanatura', round(abs(math.asin(a[2])), 4), 'punta', round(a[1], 5), flush=True)
for o in sorted(AUTO.objects, key=lambda o: o.name):
    nome = o.name.split('.')[0].replace('genesis_', '', 1)
    if o.type != 'MESH':
        continue
    e = o.evaluated_get(dg)
    me = e.to_mesh()
    me.calc_loop_triangles()
    n = len(me.loop_triangles)
    prima += n
    mats = [s.material for s in o.material_slots]
    M = np.zeros(3, np.float32)  # le forme sono gia' al loro posto: la posizione dell'oggetto serve solo ad affiancarle
    if nome.startswith('ruota_'):
        cosa = nome.split('_', 2)[2]
        for lato in 'SD':
            chi = nome[6] + lato
            dove, R = MOZZI[chi]
            m = [m for v in fai(nome, me, M, mats, RUOTA.get(cosa, .18 if n > 1000 else .4 if n > 300 else 1), lambda Q: ((Q[:, :, 0].mean(1) > 0) == (lato == 'S'), (R, dove))).values() for m in v] if n else []
            if not m:
                continue
            if cosa == 'fascia':  # un filo piu' in fuori: la razza alleggerita non la copre
                for q in m:
                    q.P = q.P + np.array((.0015 if lato == 'S' else -.0015, 0, 0))
            r = ruote.setdefault(chi, {'fermi': [], 'girano': [], 'dove': dove})
            if cosa.startswith('gomma'):
                r['gomma'] = unisci(m)
            else:
                r['fermi' if cosa.startswith(FERMI) else 'girano'] += m
    else:
        gruppo = 'volante_' if nome.startswith(('int_volante', 'int_scritte_volante')) else ''
        piano = any(k in nome for k in ('scritte', 'segni', 'segno', 'riquadri', 'tacche', 'radar', 'targa'))  # lettere e disegnini: non si toccano
        disegno = None
        if nome in ('pelle', 'fascia'):
            lo, uv = np.empty(n * 3, int), np.empty(len(me.loops) * 2, np.float32)
            me.loop_triangles.foreach_get('loops', lo)
            me.uv_layers.active.data.foreach_get('uv', uv)
            disegno = uv.reshape(-1, 2)[lo.reshape(-1, 3)]
        for k, v in fai(nome, me, M, mats, 1 if piano else RESTA.get(nome, .06 if n > 20000 else .09 if n > 10000 else .15 if n > 4000 else .22 if n > 1500 else .32 if n > 900 else .5 if n > 300 else 1), disegno=disegno).items():
            if gruppo and k in ('parti', 'cromature'):
                k = 'parti'
            if nome.startswith(('faro', 'sosp_')) and k == 'cromature':
                k = 'minuti'  # specchietti dei fari e ferri delle sospensioni: da lontano non servono
            pezzi.setdefault(gruppo + k, []).extend(v)
    e.to_mesh_clear()
pezzi = {k: unisci(v) for k, v in pezzi.items()}
for s, r in ruote.items():
    r['fermi'], r['girano'] = unisci(r['fermi']), unisci(r['girano'])
    g, lato = r['gomma'], 1 if s[1] == 'S' else -1  # le scritte: stesso conto di genesis_ruote.py
    f = np.cross(g.P[:, 1] - g.P[:, 0], g.P[:, 2] - g.P[:, 0])
    f /= np.maximum(np.linalg.norm(f, axis=1), 1e-12)[:, None]
    X = g.P - r['dove']
    g.U = np.where((f[:, 0] * lato > .35)[:, None, None], np.stack([X[..., 1] * lato, X[..., 2]], -1) / .731 + .5, 2 / 2048).astype(np.float32)
print('ALLEGGERITA', prima, {k: len(m.P) for k, m in pezzi.items()}, {s: [len(r[k].P) for k in ('gomma', 'girano', 'fermi')] for s, r in ruote.items()}, round(time.time() - INIZIO), 's', flush=True)

# --- via i triangoli che non si vedono ne' da fuori ne' dal posto di guida (i vetri lasciano vedere dentro)
ostacoli = np.concatenate([m.P for k, m in pezzi.items() if k != 'vetri' and not k.startswith('volante')])
BV = BVHTree.FromPolygons(ostacoli.reshape(-1, 3).tolist(), np.arange(len(ostacoli) * 3).reshape(-1, 3).tolist())
X0 = CENTRO_V[0]
OCCHI = [Vector(p) for p in ((X0, -.10, .83), (X0, -.02, .84), (X0, -.20, .82), (X0 - .08, -.10, .83), (X0 + .08, -.10, .83))]
DIR = []
for i in range(110):
    z = 1 - 2 * (i + .5) / 110
    if z > -.08:
        r, g = math.sqrt(1 - z * z), i * 2.399963
        DIR.append((r * math.cos(g), r * math.sin(g), z))
DIR = np.array(DIR)


fuori, lavori = {}, []
for k, m in pezzi.items():
    if k not in ('vetri', 'spie', 'numeri') and not k.startswith('volante'):
        lavori += [(k, a) for a in range(0, len(m.P), 1500)]


def lavora(q):
    return visibili(pezzi[q[0]].P[q[1]:q[1] + 1500])


if sys.platform == 'linux':
    from multiprocessing import get_context

    with get_context('fork').Pool(min(4, os.cpu_count() or 1)) as pool:
        esiti = pool.map(lavora, lavori, chunksize=1)
else:
    esiti = [lavora(q) for q in lavori]
for k in {k for k, _ in lavori}:
    si = np.concatenate([e for (q, _), e in zip(lavori, esiti) if q == k])
    fuori[k] = pezzi[k].tieni(si == 2)
    pezzi[k] = pezzi[k].tieni(si > 0)
print('VISIBILE', {k: len(m.P) for k, m in pezzi.items()}, 'DA FUORI', {k: len(m.P) for k, m in fuori.items()}, round(time.time() - INIZIO), 's', flush=True)

pezzi['cromature'] = unisci([pezzi['cromature'], pezzi.pop('minuti')])


# --- versione da lontano: quello che si vede da fuori, molto piu' leggero, tutto in pochi pezzi
def lontano(m, quanti, livrea=False):
    P, T, buoni = salda(m.P.reshape(-1, 3), np.arange(len(m.P) * 3).reshape(-1, 3), 1e-4)
    N0, C0, U0 = m.N[buoni], m.C[buoni], m.U[buoni]
    P2, T2 = riduci(P, T, min(1, quanti / max(1, len(T))))
    Q = P2[T2]
    N = normali_vere(Q, (P, T, N0))
    da = vicine(Q, P, T)
    U = ridai(Q, U0[da]) if livrea else np.zeros((len(Q), 3, 2), np.float32)
    return Mucchio(Q, N, U, C0[da])


lontani = {
    'carrozzeria': lontano(fuori['carrozzeria'], 9500, True),
    'parti': unisci([lontano(fuori['parti'], 2600), scuri(lontano(fuori['carbonio'], 4600), (.022, .022, .025)), lontano(fuori['cromature'], 700)]),
    'vetri': lontano(pezzi['vetri'], 700),
    'fari': lontano(pezzi['fari'], 450),
    'stop': lontano(pezzi['stop'], 200),
}

# --- file per il gioco
for m in [m for m in bpy.data.materials if not m.library]:
    m.name = 'g_' + m.name
for o in [o for o in bpy.data.objects if not o.library] + [q for q in bpy.data.meshes if not q.library]:  # i nomi liberi servono ai pezzi del gioco
    o.name = 'g_' + o.name
MAT = {
    'carrozzeria': materiale('carrozzeria', (1, 1, 1), ruvido=.3), 'carbonio': materiale('carbonio', (1, 1, 1), ruvido=.38), 'parti': materiale('parti'), 'cromature': materiale('cromature', ruvido=.3, metallo=.85),
    'spie': materiale('spie'), 'vetri': materiale('vetri', (.10, .12, .14), alfa=.24, ruvido=.03), 'fari': materiale('fari', (1, .95, .86), (1, .95, .86), .9),
    'stop': materiale('stop', (.75, .03, .025), (1, .02, .01), 1), 'volante': materiale('volante'), 'ruota': materiale('ruota', (1, 1, 1), ruvido=.85), 'cerchio': materiale('cerchio', ruvido=.35, metallo=.3),
}
conti, gioco = {}, []
CON_DISEGNO = ('carrozzeria', 'carbonio')
for k, m in pezzi.items():
    if not k.startswith('volante_'):
        metti(k, m, 'spie' if k == 'numeri' else k, disegno=k in CON_DISEGNO)
v = metti('volante', pezzi['volante_parti'], 'volante', CENTRO_V)
for k, m in pezzi.items():
    if k.startswith('volante_') and k != 'volante_parti':
        m.P = m.P - CENTRO_V
        metti(k, m, 'spie' if k[8:] == 'numeri' else k[8:], padre=v, disegno=k[8:] in CON_DISEGNO)
for k, m in lontani.items():
    metti(k + '_lontana', m, k, disegno=k == 'carrozzeria')
for s, r in ruote.items():
    dove = r['dove']
    g = metti('ruota_' + s, r['gomma'], 'ruota', dove, disegno=True)
    r['girano'].P = r['girano'].P - dove
    metti('cerchio_' + s, r['girano'], 'cerchio', padre=g)
    metti('pinza_' + s, r['fermi'], 'cerchio', dove)
    nero = scuri(Mucchio(r['gomma'].P - dove, r['gomma'].N, r['gomma'].U, r['gomma'].C), (.018, .018, .02))
    a, x = np.linspace(0, 2 * math.pi, 25), (-.115 if s[1] == 'S' else .115)  # fondo nero dietro ai raggi: da lontano niente fessure
    D = np.array([[(x, 0, 0), (x, .262 * math.cos(u), .262 * math.sin(u)), (x, .262 * math.cos(v), .262 * math.sin(v))] for u, v in zip(a, a[1:])], np.float32)
    D = D if s[1] == 'S' else D[:, ::-1]
    fondo = Mucchio(D, np.tile(np.array((1 if s[1] == 'S' else -1, 0, 0), np.float32), (24, 3, 1)), np.zeros((24, 3, 2), np.float32), np.full((24, 3), .006, np.float32))
    metti(f'ruota_{s}_lontana', unisci([lontano(nero, 560), lontano(r['girano'], 1000), fondo]), 'cerchio').location = dove

# il gioco vuole l'asfalto a zero e il baricentro nell'origine
ya, yp = (np.mean([ruote[k + l]['dove'][1] for l in 'SD']) for k in 'AP')
AVANTI = ya + (yp - ya) * (1 - DAVANTI)
for o in gioco:
    if not o.parent:
        o.location.y -= AVANTI
for o in bpy.context.view_layer.objects:
    o.select_set(o in gioco)
file = os.path.join(USCITA, 'genesis.glb')
bpy.ops.export_scene.gltf(filepath=file, export_format='GLB', use_selection=True, export_yup=True, export_apply=False, export_animations=False, export_cameras=False, export_lights=False, export_normals=True, export_texcoords=True,
                          export_vertex_color='MATERIAL', export_draco_mesh_compression_enable=True, export_draco_position_quantization=15, export_draco_normal_quantization=10, export_draco_color_quantization=10,
                          export_draco_texcoord_quantization=15)
vicino = sum(n for k, n in conti.items() if 'lontana' not in k)
print('ESITO', json.dumps({'prima': prima, 'vicino': vicino, 'lontano': sum(conti.values()) - vicino, 'volante': CENTRO_V.round(4).tolist(), 'avanti': round(AVANTI, 4), 'passo': round(yp - ya, 4), 'pezzi': conti, 'KB': round(os.path.getsize(file) / 1024), 'secondi': round(time.time() - INIZIO)}), flush=True)
