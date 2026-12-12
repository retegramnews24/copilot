# Sala da poker nella stanza segreta (docs/poker.md, docs/sala-sicurezza.md): blender/sala-poker.blend →
# public/lobby3d/models/sala-poker.glb. Il tavolo è a parte (poker_build.py, poker.glb): qui viene solo copiato per
# vederlo al suo posto, non si esporta.
# Scelte del proprietario (8 dicembre 2026), come la sua foto: parquet di legno scuro, boiserie scura a riquadri fino a
# 1,1 m con il filetto d'ottone e sopra stoffa antracite, vetrate scure col telaio nero e tende di velluto rosso scuro,
# tappeto tondo sotto il tavolo, mobile bar con 3 sgabelli e il barman, mobili bassi neri con le maniglie d'ottone,
# quadri disegnati da noi, piante, lampadario di cristallo sopra il tavolo e 4 applique d'ottone; pannello delle luci e
# della musica accanto alla porta.
# Misure in metri, Z in alto, origine al centro della stanza a terra. Coordinate: X = x della Lobby + 14,725,
# Y = -(z della Lobby - 9,65). Muro della porta a Y +3,35 (porta al centro X -1,575, larga 1,2 m), muro di fondo a
# Y -3,35 (le vetrate), muro ovest a X -4,125, muro est a X +4,125 (il bar). I muri veri (spessi 30 cm) li disegna il
# gioco: qui solo quello che ci sta davanti, dentro la stanza.
#   blender -b --factory-startup --python blender/sala_poker_build.py -- salva
# costruisce in un file vuoto, salva blender/sala-poker.blend ed esporta il GLB.
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

QUI = os.path.dirname(os.path.abspath(__file__)) if '__file__' in dir() else \
    r'C:\Users\User\Documents\GitHub\copilot\blender'
if QUI not in sys.path:
    sys.path.insert(0, QUI)
import poker_build as pb  # noqa: E402

REPO = os.path.dirname(QUI)
TEX = os.path.join(QUI, 'textures')
W2, D2, H = 4.125, 3.35, 3.4  # mezza larghezza, mezza profondità, altezza
CX, CZ = -14.725, 9.65  # centro della stanza nella Lobby
# centro e mezza larghezza della porta (larga 1 m): nell'angolo ovest, dietro la roulette della sala giochi (da fuori ci
# si arriva tra la roulette e il muro), così camino e TV stanno al centro del muro (scelta del proprietario, 8 dicembre)
PORTA = (-3.475, 0.5)
TAVOLO = (-1.075, -0.25)  # centro del tavolo da poker
FINESTRE = (-2.6, 0.0, 2.6)  # centri delle vetrate sul muro di fondo
FIN = dict(w2=0.7, z0=0.2, z1=3.05, telaio=0.08)
BOIS = dict(zoccolo=0.12, alto=1.10, fondo=0.02, cornice=0.045)


def lobby(X, Y):
    """Da coordinate della stanza (Blender) a x, z della Lobby."""
    return round(X + CX, 3), round(-Y + CZ, 3)


# ---------------------------------------------------------------- materiali
def mat():
    m = pb.materiale
    M = {
        'parquet': m('sp_parquet', '#4a2c1c', 0.0, 0.32),
        'legno': m('sp_boiserie', '#2c1b12', 0.0, 0.38),  # boiserie
        'legno_scuro': m('sp_zoccolo', '#170f0b', 0.0, 0.45),
        'ottone': m('pk_ottone', '#c9a04a', 1.0, 0.28),
        'stoffa': m('sp_stoffa', '#2a2a2d', 0.0, 0.92),
        'soffitto': m('sp_soffitto', '#161618', 0.0, 0.9),
        'nero': m('pk_nero_lucido', '#0b0b0d', 0.0, 0.14),
        'telaio': m('sp_telaio', '#0d0d0f', 0.3, 0.35),
        'vetro': m('sp_vetro_scuro', '#3a4650', 0.0, 0.02, alfa=0.1),  # limpido: la città si vede, la sala si riflette appena
        'notte': m('sp_notte', '#0a1020', 0.0, 0.9),
        'tenda': m('sp_tenda', '#5a0d16', 0.0, 0.8),
        'tappeto': m('sp_tappeto', '#2a0f12', 0.0, 0.95),
    }
    for chiave, file in (('parquet', 'poker_parquet.png'), ('tappeto', 'poker_tappeto.png')):
        f = os.path.join(TEX, file)
        if os.path.exists(f):
            pb.collega_immagine(M[chiave], f)
    f = os.path.join(TEX, 'poker_notte.png')
    if os.path.exists(f):
        pb.collega_immagine(M['notte'], f)
        nt = M['notte'].node_tree
        b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
        tn = next(n for n in nt.nodes if n.type == 'TEX_IMAGE')
        nt.links.new(tn.outputs['Color'], b.inputs['Emission Color'])
        b.inputs['Emission Strength'].default_value = 1.0
    return M


# ---------------------------------------------------------------- aiuti
def collezione(nome='Sala poker', dentro=None):
    col = bpy.data.collections.get(nome)
    if not col:
        col = bpy.data.collections.new(nome)
        (dentro or bpy.context.scene.collection).children.link(col)
    return col


def oggetto(nome, bm, materiali, loc=(0, 0, 0), liscio=True, col=None, doppi=True):
    pb.togli(nome)
    if doppi:  # i pezzi messi insieme da più blocchi (boiserie) restano separati: negli angoli si toccano
        bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6)
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    for m in materiali:
        me.materials.append(m)
    if liscio:
        for p in me.polygons:
            p.use_smooth = True
        try:
            me.set_sharp_from_angle(angle=math.radians(38))
        except AttributeError:
            pass
    o = bpy.data.objects.new(nome, me)
    (col or collezione()).objects.link(o)
    o.location = loc
    return o


def scatola(bm, c, s, mi, smusso=0.0, giro=0.0, seg=2):
    """Parallelepipedo di centro c e misure s, girato di giro attorno a Z, con gli spigoli smussati."""
    t = bmesh.new()
    bmesh.ops.create_cube(t, size=1.0)
    bmesh.ops.scale(t, vec=Vector(s), verts=t.verts[:])
    if smusso:
        bmesh.ops.bevel(t, geom=t.edges[:], offset=smusso, segments=seg, profile=0.5, affect='EDGES',
                        clamp_overlap=True)
    if giro:
        bmesh.ops.rotate(t, verts=t.verts[:], cent=Vector(), matrix=Matrix.Rotation(giro, 3, 'Z'))
    bmesh.ops.translate(t, vec=Vector(c), verts=t.verts[:])
    pb.unisci(bm, t, mi)


class Muro:
    """Un muro visto da dentro: u lungo il muro (da a a b), w verso la stanza (0 = faccia del muro), z in alto."""

    def __init__(self, nome, a, b, n):
        self.nome, self.a, self.b, self.n = nome, Vector(a), Vector(b), Vector(n)
        self.t = (self.b - self.a).normalized()
        self.L = (self.b - self.a).length

    def punto(self, u, w, z):
        p = self.a + self.t * u + self.n * w
        return Vector((p.x, p.y, z))

    def giro(self):
        return math.atan2(self.t.y, self.t.x)

    def blocco(self, bm, u0, u1, w0, w1, z0, z1, mi, smusso=0.0):
        c = self.punto((u0 + u1) / 2, (w0 + w1) / 2, (z0 + z1) / 2)
        scatola(bm, c, (u1 - u0, w1 - w0, z1 - z0), mi, smusso, self.giro())


E = 0.001  # i muri dei lati corti cominciano 1 mm dopo l'angolo: niente facce sovrapposte negli angoli
MURI = [
    Muro('porta', (-W2 + E, D2), (W2 - E, D2), (0, -1)),
    Muro('fondo', (W2 - E, -D2), (-W2 + E, -D2), (0, 1)),
    Muro('ovest', (-W2, -D2 + E), (-W2, D2 - E), (1, 0)),
    Muro('est', (W2, D2 - E), (W2, -D2 + E), (-1, 0)),
]


def aperture(m):
    """Tratti del muro senza boiserie né stoffa: la porta e le vetrate (u0, u1)."""
    if m.nome == 'porta':
        u = PORTA[0] - m.a.x
        return [(u - PORTA[1], u + PORTA[1])]
    if m.nome == 'fondo':
        return sorted((m.a.x - x - FIN['w2'] - FIN['telaio'], m.a.x - x + FIN['w2'] + FIN['telaio']) for x in FINESTRE)
    return []


def tratti(m):
    out, u = [], 0.0
    for u0, u1 in aperture(m):
        if u0 > u + 0.01:
            out.append((u, u0))
        u = u1
    if m.L > u + 0.01:
        out.append((u, m.L))
    return out


# ---------------------------------------------------------------- texture
def disegna_texture():
    """Parquet a listoni (1,8 m per immagine), tappeto tondo e notte dietro le vetrate, fatti coi numeri."""
    import numpy as np
    rng = np.random.default_rng(7)

    def salva(nome, rgb):
        h, w = rgb.shape[:2]
        rgb = np.clip(rgb, 0, 1)
        rgb = np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * np.power(rgb, 1 / 2.4) - 0.055)
        img = bpy.data.images.new(nome, w, h, alpha=False)
        img.pixels.foreach_set(np.concatenate([rgb, np.ones((h, w, 1))], axis=-1).astype(np.float32).ravel())
        img.filepath_raw = os.path.join(TEX, nome)
        img.file_format = 'PNG'
        img.save()
        bpy.data.images.remove(img)

    # parquet: listoni larghi 12 cm e lunghi 90 cm, sfalsati; venature lungo il listone, fughe scure
    N = 1024
    y, x = np.mgrid[0:N, 0:N] / N * 1.8  # metri
    riga = np.floor(y / 0.12).astype(int)
    sfas = (riga * 0.37) % 0.9
    col_i = np.floor((x + sfas) / 0.9).astype(int)
    seme = (riga * 31 + col_i * 17) % 97
    tono = 0.75 + 0.5 * ((seme * 0.6180339) % 1.0)
    fy = (y % 0.12) / 0.12
    fx = ((x + sfas) % 0.9) / 0.9
    ven = 0.5 + 0.5 * np.sin(fy * 40 + np.sin(fx * 9 + seme) * 2.5 + seme)
    ven = ven ** 3
    base = np.array(pb.srgb('#4a2c1c'))
    rgb = base * (tono * (0.82 + 0.25 * ven))[..., None]
    fuga = (np.minimum(fy, 1 - fy) < 0.012) | (np.minimum(fx, 1 - fx) < 0.0035)
    rgb[fuga] *= 0.35
    rgb *= (0.96 + 0.08 * rng.random((N, N)))[..., None]
    salva('poker_parquet.png', rgb)

    # tappeto tondo: fondo bordeaux scurissimo con un disegno leggero a rombi, bordo con due righe d'oro
    N = 1024
    v, u = (np.mgrid[0:N, 0:N] + 0.5) / N * 2 - 1
    r = np.sqrt(u * u + v * v)
    fondo = np.array(pb.srgb('#2a0f12'))
    rombi = (np.abs(((u + v) * 9) % 1 - 0.5) < 0.03) | (np.abs(((u - v) * 9) % 1 - 0.5) < 0.03)
    rgb = np.broadcast_to(fondo, (N, N, 3)).copy()
    rgb[rombi] *= 1.35
    oro = np.array(pb.srgb('#a8823a'))
    fascia = (r > 0.86) & (r < 0.97)
    rgb[fascia] = np.array(pb.srgb('#161012'))
    for rr in (0.875, 0.955):
        rgb[np.abs(r - rr) < 0.006] = oro
    rgb *= (0.92 + 0.12 * rng.random((N, N)))[..., None]
    salva('poker_tappeto.png', rgb)

    # notte: cielo blu scurissimo che sale, palazzi neri con qualche finestra calda accesa
    W, Hh = 1024, 1024
    yy, xx = np.mgrid[0:Hh, 0:W] / Hh
    cielo = np.array([0.006, 0.010, 0.030]) * (1 - yy[..., None]) + np.array([0.0015, 0.002, 0.006]) * yy[..., None]
    rgb = cielo.copy()
    x0 = 0
    while x0 < W:
        largo = int(rng.integers(60, 170))
        alto = rng.uniform(0.25, 0.7)
        sel = (xx * W >= x0) & (xx * W < x0 + largo) & (yy < alto)
        rgb[sel] = np.array([0.004, 0.004, 0.006])
        for fx_ in range(x0 + 8, x0 + largo - 8, 14):
            for fz in np.arange(0.04, alto - 0.03, 0.035):
                if rng.random() < 0.28:
                    s = (xx * W >= fx_) & (xx * W < fx_ + 6) & (yy >= fz) & (yy < fz + 0.015)
                    rgb[s] = np.array([0.9, 0.55, 0.2]) * rng.uniform(0.35, 1.0)
        x0 += largo + int(rng.integers(0, 30))
    salva('poker_notte.png', rgb)


# ---------------------------------------------------------------- pezzi
def pavimento(M):
    """Parquet a terra fino ai muri (UV: un'immagine ogni 1,8 m)."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.verify()
    f = bm.faces.new([bm.verts.new((x, y, 0.0)) for x, y in ((-W2, -D2), (W2, -D2), (W2, D2), (-W2, D2))])
    for l in f.loops:
        l[uv].uv = (l.vert.co.x / 1.8, l.vert.co.y / 1.8)
    oggetto('pavimento', bm, [M['parquet']], liscio=False)


def soffitto(M):
    """Soffitto scuro (rivolto in giù) e cornice nera in cima ai muri."""
    bm = bmesh.new()
    f = bm.faces.new([bm.verts.new((x, y, H)) for x, y in ((-W2, -D2), (-W2, D2), (W2, D2), (W2, -D2))])
    oggetto('soffitto', bm, [M['soffitto']], liscio=False)


def muri(M):
    """Boiserie a riquadri fino a 1,1 m (zoccolo, fondo, cornici, cappello col filetto d'ottone), stoffa antracite
    sopra fino alla cornice del soffitto. Pezzi che si accavallano di qualche millimetro: niente facce a filo."""
    bm = bmesh.new()
    porta = bmesh.new()  # la boiserie sulla porta: pezzo a parte che si muove con la lastra
    z0, z1, fo = BOIS['zoccolo'], BOIS['alto'], BOIS['fondo']
    for m in MURI:
        if m.nome == 'porta':
            # muro della porta: boiserie e riquadri disegnati come se la porta non ci fosse, poi tagliati sul bordo
            # della porta (la porta è larga 1,2 m meno 2 mm, come la lastra del gioco)
            up = PORTA[0] - m.a.x
            pa, pb_ = up - PORTA[1], up + PORTA[1]
            orig = Vector((PORTA[0], D2, 0.0))

            def blocco(_bm, u0, u1, w0, w1, za_, zb_, mi, smusso=0.0, m=m):
                for a, b, dest in ((u0, min(u1, pa), bm), (max(u0, pb_), u1, bm),
                                   (max(u0, pa + 0.001), min(u1, pb_ - 0.001), porta)):
                    if b - a < 1e-6:
                        continue
                    tagliato = a > u0 + 1e-6 or b < u1 - 1e-6  # i pezzi tagliati sul bordo della porta: spigoli vivi
                    c = m.punto((a + b) / 2, (w0 + w1) / 2, (za_ + zb_) / 2)
                    if dest is porta:
                        c = c - orig
                    scatola(dest, c, (b - a, w1 - w0, zb_ - za_), mi, 0.0 if tagliato else smusso, m.giro())
            runs = [(0.0, m.L)]
        else:
            def blocco(_bm, u0, u1, w0, w1, za_, zb_, mi, smusso=0.0, m=m):
                m.blocco(_bm, u0, u1, w0, w1, za_, zb_, mi, smusso)
            runs = tratti(m)
        for u0, u1 in runs:
            blocco(bm, u0, u1, 0.0, 0.035, 0.001, z0 + 0.004, 1, 0.003)  # zoccolo (1 mm sopra il parquet)
            blocco(bm, u0, u1, 0.001, fo, z0, z1 + 0.003, 0)  # fondo della boiserie
            blocco(bm, u0, u1, 0.002, BOIS['cornice'], z1, z1 + 0.035, 0, 0.006)  # cappello
            blocco(bm, u0, u1, 0.003, BOIS['cornice'] + 0.006, z1 + 0.032, z1 + 0.042, 2, 0.003)  # filetto d'ottone
            blocco(bm, u0, u1, 0.0, 0.012, z1 + 0.04, H - 0.11, 3)  # stoffa
            blocco(bm, u0, u1, 0.001, 0.07, H - 0.112, H - 0.001, 1, 0.006)  # cornice del soffitto
            # riquadri: cornici in rilievo larghe 4 cm, uno ogni 80-95 cm circa
            L = u1 - u0
            n = max(1, round(L / 0.88))
            passo = L / n
            for k in range(n):
                a, b = u0 + k * passo + 0.09, u0 + (k + 1) * passo - 0.09
                if b - a < 0.15:
                    continue
                za, zb = z0 + 0.09, z1 - 0.09
                cw = 0.04
                for (ua, ub, zz0, zz1) in ((a, b, za, za + cw), (a, b, zb - cw, zb), (a + 0.002, a + cw - 0.002, za + cw - 0.004, zb - cw + 0.004),
                                           (b - cw + 0.002, b - 0.002, za + cw - 0.004, zb - cw + 0.004)):
                    blocco(bm, ua, ub, fo - 0.005, fo + 0.014, zz0, zz1, 0)  # spigoli vivi: pesa meno
    # boiserie della porta: origine sulla faccia del muro al centro della porta, a terra (il gioco la attacca alla
    # lastra che si apre: chiusa combacia col resto del muro, da dentro la porta non si vede)
    oggetto('porta_boiserie', porta, [M['legno'], M['legno_scuro'], M['ottone'], M['stoffa']],
            loc=(PORTA[0], D2, 0.0), doppi=False)
    # sopra le vetrate: stoffa e cornice del soffitto (2 mm dentro i tratti accanto)
    m = MURI[1]
    for u0, u1 in aperture(m):
        m.blocco(bm, u0 - 0.002, u1 + 0.002, 0.0, 0.012, FIN['z1'] + FIN['telaio'] - 0.003, H - 0.11, 3)
        m.blocco(bm, u0 - 0.002, u1 + 0.002, 0.001, 0.07, H - 0.112, H - 0.001, 1, 0.006)
    oggetto('boiserie', bm, [M['legno'], M['legno_scuro'], M['ottone'], M['stoffa']], doppi=False)


def vetrate(M):
    """Tre vetrate scure sul muro di fondo: telaio nero con un montante e un traverso, vetro scuro, e dietro la notte
    (un pannello che fa da città lontana). Cornice anche nei tratti tagliati della boiserie."""
    bm = bmesh.new()
    vetri = bmesh.new()
    notte = bmesh.new()
    uvn = notte.loops.layers.uv.verify()
    m = MURI[1]
    w2, za, zb, tl = FIN['w2'], FIN['z0'], FIN['z1'], FIN['telaio']
    for i, x in enumerate(FINESTRE):
        u = m.a.x - x
        # telaio: quattro lati, montante e traverso
        m.blocco(bm, u - w2 - tl - 0.005, u - w2, 0.0015, 0.07, 0.001, zb + tl, 0, 0.004)
        m.blocco(bm, u + w2, u + w2 + tl + 0.005, 0.0015, 0.07, 0.001, zb + tl, 0, 0.004)
        m.blocco(bm, u - w2 - 0.001, u + w2 + 0.001, 0.0015, 0.07, zb, zb + tl, 0, 0.004)
        m.blocco(bm, u - w2 - 0.001, u + w2 + 0.001, 0.0015, 0.07, za - tl, za, 0, 0.004)
        m.blocco(bm, u - 0.02, u + 0.02, 0.01, 0.06, za - 0.001, zb + 0.001, 0, 0.003)
        m.blocco(bm, u - w2 - 0.001, u - 0.019, 0.01, 0.06, 2.3, 2.34, 0, 0.003)
        m.blocco(bm, u + 0.019, u + w2 + 0.001, 0.01, 0.06, 2.3, 2.34, 0, 0.003)
        # parapetto sotto la vetrata: legno scuro come lo zoccolo
        m.blocco(bm, u - w2 - 0.001, u + w2 + 0.001, 0.0015, 0.03, 0.001, za - tl + 0.003, 1)
        # vetro (lastra sottile) e notte dietro, un'immagine sola per le tre vetrate
        m.blocco(vetri, u - w2 - 0.002, u + w2 + 0.002, 0.033, 0.037, za - 0.002, zb + 0.002, 0)
        q = [m.punto(u + du, 0.004, z) for du, z in ((-w2, za), (w2, za), (w2, zb), (-w2, zb))]
        f = notte.faces.new([notte.verts.new(p) for p in q])
        for l, (du, z) in zip(f.loops, ((-w2, za), (w2, za), (w2, zb), (-w2, zb))):
            l[uvn].uv = ((i + (du + w2) / (2 * w2)) / 3, (z - za) / (zb - za))
    oggetto('vetrate', bm, [M['telaio'], M['legno_scuro']])
    oggetto('vetri', vetri, [M['vetro']], liscio=False)
    oggetto('notte', notte, [M['notte']], liscio=False)


def tende(M):
    """Tende di velluto rosso scuro ai lati delle vetrate, con le pieghe, appese a un bastone d'ottone. Ogni tenda è
    una lastra spessa 1 cm (chiusa) e un oggetto a parte, tenda_0…5, con l'origine sul lato esterno a terra: il gioco
    le chiude allargandole lungo X fino al centro della vetrata (TENDA_CHIUSA volte), dal tablet della sala."""
    bm = bmesh.new()
    m = MURI[1]
    larga, nu, nz = 0.42, 14, 4
    n_tenda = 0
    for x in FINESTRE:
        u = m.a.x - x
        for lato in (-1, 1):
            uc = u + lato * (FIN['w2'] + FIN['telaio'] + 0.03 + larga / 2)
            esterno = m.punto(uc + lato * larga / 2, 0.0, 0.0)  # lato lontano dalla vetrata, sul muro, a terra
            t = bmesh.new()
            griglie = []
            for spess in (0.0, 0.01):
                g = []
                for j in range(nz + 1):
                    z = 0.01 + (H - 0.2 - 0.01) * j / nz
                    riga = []
                    for i in range(nu + 1):
                        s = i / nu
                        ampio = 0.035 + 0.012 * (1 - j / nz)
                        w = 0.12 + ampio * math.sin(s * math.pi * 7) + spess
                        riga.append(t.verts.new(m.punto(uc - larga / 2 + larga * s, w, z)))
                    g.append(riga)
                griglie.append(g)
            a, b = griglie
            for j in range(nz):
                for i in range(nu):
                    t.faces.new((a[j][i], a[j][i + 1], a[j + 1][i + 1], a[j + 1][i]))
                    t.faces.new((b[j][i], b[j + 1][i], b[j + 1][i + 1], b[j][i + 1]))
            for j in range(nz):
                for i in (0, nu):
                    t.faces.new((a[j][i], a[j + 1][i], b[j + 1][i], b[j][i]))
            for j in (0, nz):
                for i in range(nu):
                    t.faces.new((a[j][i], b[j][i], b[j][i + 1], a[j][i + 1]))
            bmesh.ops.recalc_face_normals(t, faces=t.faces[:])
            bmesh.ops.translate(t, vec=-esterno, verts=t.verts[:])
            oggetto('tenda_%d' % n_tenda, t, [M['tenda']], loc=tuple(esterno))
            n_tenda += 1
    pb.togli('tende')
    # bastone d'ottone sopra ogni vetrata, coi pomelli
    for x in FINESTRE:
        u = m.a.x - x
        lungo = FIN['w2'] + FIN['telaio'] + 0.03 + larga
        c = m.punto(u, 0.13, H - 0.17)
        cil = bmesh.new()
        bmesh.ops.create_cone(cil, cap_ends=True, segments=12, radius1=0.014, radius2=0.014, depth=2 * lungo)
        bmesh.ops.rotate(cil, verts=cil.verts[:], cent=Vector(), matrix=Matrix.Rotation(math.pi / 2, 3, 'Y'))
        bmesh.ops.translate(cil, vec=c, verts=cil.verts[:])
        pb.unisci(bm, cil, 1)
        for lato in (-1, 1):
            p = m.punto(u + lato * (lungo + 0.02), 0.13, H - 0.17)
            sf = bmesh.new()
            bmesh.ops.create_uvsphere(sf, u_segments=12, v_segments=8, radius=0.028)
            bmesh.ops.translate(sf, vec=p, verts=sf.verts[:])
            pb.unisci(bm, sf, 1)
        # due reggi al muro
        for lato in (-1, 1):
            m.blocco(bm, u + lato * (lungo - 0.06) - 0.01, u + lato * (lungo - 0.06) + 0.01, 0.0015, 0.13, H - 0.18,
                     H - 0.16, 1)
    oggetto('bastoni_tende', bm, [M['tenda'], M['ottone']])


def tappeto(M):
    """Tappeto tondo da 3,6 m sotto tavolo e poltroncine, spesso 1 cm col bordo arrotondato (UV dall'alto)."""
    bm = bmesh.new()
    pb.tornio(bm, [(0.0, 0.0), (1.79, 0.0), (1.8, 0.004), (1.795, 0.01), (0.0, 0.01)], 0, 96)
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for l in f.loops:
            l[uv].uv = (l.vert.co.x / 3.6 + 0.5, l.vert.co.y / 3.6 + 0.5)
    oggetto('tappeto', bm, [M['tappeto']], loc=(TAVOLO[0], TAVOLO[1], 0.001))


def tavolo_da_vedere():
    """Copia del tavolo da poker (da blender/poker.blend) al suo posto, solo per vederlo: non si esporta."""
    col = collezione('Tavolo da poker (solo da vedere)', bpy.context.scene.collection)
    if col.objects:
        return
    f = os.path.join(QUI, 'poker.blend')
    with bpy.data.libraries.load(f, link=False) as (src, dst):
        dst.collections = [c for c in src.collections if c == 'Tavolo da poker']
    for c in dst.collections:
        for o in c.all_objects:
            col.objects.link(o)
        c.use_fake_user = False
    radice = bpy.data.objects.get('poker')
    if radice:
        radice.location = (TAVOLO[0], TAVOLO[1], 0.0)


def luci_di_prova():
    """Luci calde per guardare la stanza in Blender (non si esportano: le luci vere le mette il gioco)."""
    col = collezione('Luci di prova (non esportate)', bpy.context.scene.collection)
    try:  # riflessi veri di specchio, vetri e lacca nell'anteprima di Blender
        bpy.context.scene.eevee.use_raytracing = True
    except AttributeError:
        pass
    for o in list(col.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for nome, p, e, colore in (('lampadario', (TAVOLO[0], TAVOLO[1], 2.4), 180, (1.0, 0.78, 0.5)),
                               ('stanza_1', (-2.8, 1.5, 2.9), 40, (1.0, 0.7, 0.45)),
                               ('stanza_2', (2.6, 1.5, 2.9), 40, (1.0, 0.7, 0.45)),
                               ('stanza_3', (0.0, -0.5, 2.9), 40, (1.0, 0.7, 0.45)),
                               ('caminetto', (0.0, 2.98, 0.35), 30, (1.0, 0.5, 0.2))):
        ld = bpy.data.lights.new(nome, 'POINT')
        ld.energy = e
        ld.color = colore
        ld.shadow_soft_size = 0.3
        o = bpy.data.objects.new(nome, ld)
        o.location = p
        col.objects.link(o)


# ---------------------------------------------------------------- il bar (muro est)
BAR = dict(y0=-2.2, y1=D2 - 0.0005, fronte=2.30, dietro=2.85, lavoro=3.05, mobile=3.70)  # a nord fino al muro della porta; il barman entra da sud
# sgabelli davanti al bancone (X, Y) e perno della seduta
SGABELLI = [(1.86, -1.7 + 0.85 * k) for k in range(6)]  # 6 sgabelli (scelta del proprietario)
PERNO_SG = 0.66


def mat_bar(M):
    m = pb.materiale
    M.update({
        'piano_bar': m('sp_piano_bar', '#3a2216', 0.0, 0.28),
        'specchio': m('sp_specchio', '#a6a6ac', 1.0, 0.02),  # fumé chiaro: riflette davvero
        'mensola': m('sp_mensola', '#d8e4e6', 0.0, 0.03, alfa=0.3),
        'pelle': m('pk_pelle_nera', '#141416', 0.0, 0.5),
        'gomma': m('sp_gomma', '#101012', 0.0, 0.9),
        'ambra': m('sp_vetro_ambra', '#8a4a12', 0.0, 0.08, alfa=0.88),
        'scuro': m('sp_vetro_bottiglia_scura', '#2a1408', 0.0, 0.08, alfa=0.92),
        'verde': m('sp_vetro_verde', '#1f4a26', 0.0, 0.08, alfa=0.85),
        'chiaro': m('sp_vetro_chiaro', '#c8dde0', 0.0, 0.05, alfa=0.4),
        'rosso': m('sp_vetro_rosso', '#6a1018', 0.0, 0.08, alfa=0.9),
        'etichetta': m('sp_etichetta', '#e6d9bb', 0.0, 0.6),
        'etichetta_nera': m('sp_etichetta_nera', '#1b1a1a', 0.2, 0.4),
        'tappo': m('sp_tappo', '#151515', 0.2, 0.4),
        'vetro': m('pk_vetro', '#e8eef2', 0.0, 0.05, alfa=0.22),
        'whisky': m('pk_whisky', '#b8661a', 0.0, 0.1, alfa=0.82),
        'amaro': m('sp_amaro', '#3a1206', 0.0, 0.1, alfa=0.92),
        'gintonic': m('sp_gintonic', '#e4f0ea', 0.0, 0.05, alfa=0.45),
        'lime': m('sp_lime', '#7fb83a', 0.0, 0.5),
        'velluto': m('pk_velluto_rosso', '#8c1420', 0.0, 0.82),
        'marmo': m('sp_marmo_nero', '#141416', 0.0, 0.12),
        'panno': m('sp_panno_barman', '#efeae0', 0.0, 0.9),
        'luce_mensole': m('sp_luce_mensole', '#ffb060', 0.0, 0.5, luce=4.0),
    })
    f = os.path.join(TEX, 'poker_marmo.png')
    if not os.path.exists(f):
        disegna_marmo()
    pb.collega_immagine(M['marmo'], f)


def cilindro(bm, a, b, r, mi, seg=12):
    """Tubo chiuso dal punto a al punto b."""
    a, b = Vector(a), Vector(b)
    t = bmesh.new()
    seg = pb.lati(seg, r)
    bmesh.ops.create_cone(t, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=(b - a).length)
    rot = Vector((0, 0, 1)).rotation_difference((b - a).normalized()).to_matrix()
    bmesh.ops.rotate(t, verts=t.verts[:], cent=Vector(), matrix=rot)
    bmesh.ops.translate(t, vec=(a + b) / 2, verts=t.verts[:])
    pb.unisci(bm, t, mi)


def sfera(bm, c, r, mi, u=12, v=8):
    t = bmesh.new()
    bmesh.ops.create_uvsphere(t, u_segments=u, v_segments=v, radius=r)
    bmesh.ops.translate(t, vec=Vector(c), verts=t.verts[:])
    pb.unisci(bm, t, mi)


def bancone(M):
    """Bancone lungo il muro est: corpo nero lucido con le strisce d'ottone, piano di legno scuro che sporge verso i
    clienti, zoccolo rientrato, poggiapiedi d'ottone; dietro un piano di lavoro più basso per il barman."""
    bm = bmesh.new()
    # a nord si ferma 6 cm prima del muro, davanti alla boiserie (che sporge al massimo 5 cm)
    y0, y1, xf, xd, xl = BAR['y0'], D2 - 0.06, BAR['fronte'], BAR['dietro'], BAR['lavoro']
    yc, yl = (y0 + y1) / 2, y1 - y0
    scatola(bm, ((xf + 0.06 + xd) / 2, yc, 0.051), (xd - xf - 0.06, yl - 0.06, 0.1), 1)  # zoccolo
    scatola(bm, ((xf + xd) / 2, yc, 0.576), (xd - xf, yl, 0.952), 0, 0.004)  # corpo
    n = round(yl / 0.6)
    for k in range(n + 1):
        y = min(max(y0 + k * yl / n, y0 + 0.03), y1 - 0.03)
        scatola(bm, (xf - 0.002, y, 0.575), (0.012, 0.016, 0.9), 2, 0.002)  # strisce d'ottone
    # piano di marmo nero venato (UV dall'alto, un'immagine ogni 1,2 m) col bordo d'ottone verso i clienti
    pm = bmesh.new()
    scatola(pm, ((xf - 0.14 + xd + 0.02) / 2, yc, 1.075), (xd + 0.02 - (xf - 0.14), yl + 0.04, 0.05), 4, 0.008, seg=2)
    uvp = pm.loops.layers.uv.verify()
    for f in pm.faces:
        for lo in f.loops:
            lo[uvp].uv = (lo.vert.co.y / 1.2, (lo.vert.co.x + lo.vert.co.z) / 1.2)
    pb.unisci(bm, pm, 4)
    scatola(bm, (xf - 0.14 - 0.0015, yc, 1.075), (0.011, yl + 0.02, 0.03), 2, 0.002)
    # dietro: mobiletto basso e piano di lavoro del barman
    scatola(bm, ((xd - 0.01 + xl - 0.02) / 2, yc, 0.4415), (xl - 0.02 - (xd - 0.01), yl - 0.04, 0.881), 0, 0.003)
    scatola(bm, ((xd - 0.012 + xl) / 2, yc, 0.9), (xl - (xd - 0.012), yl - 0.02, 0.04), 3, 0.006)
    # poggiapiedi: tubo d'ottone con i reggi e i pomelli alle punte
    xp, zp = xf - 0.09, 0.22
    cilindro(bm, (xp, y0 + 0.08, zp), (xp, y1 - 0.08, zp), 0.02, 2, 16)
    for y in (y0 + 0.08, y1 - 0.08):
        sfera(bm, (xp, y, zp), 0.024, 2)
    for k in range(7):
        y = y0 + 0.3 + (yl - 0.6) * k / 6
        scatola(bm, ((xp + xf + 0.004) / 2, y, zp), (xf + 0.004 - xp, 0.018, 0.018), 2, 0.003)
    oggetto('bancone', bm, [M['nero'], M['legno_scuro'], M['ottone'], M['piano_bar'], M['marmo']])


def mobile_bar(M):
    """Mobile basso nero lucido contro il muro con otto ante (maniglie d'ottone), piano di legno; sopra lo specchio fumé
    con la cornice d'ottone e due mensole di vetro coi reggi d'ottone."""
    bm = bmesh.new()
    y0, y1, xm = BAR['y0'], BAR['y1'], BAR['mobile']
    yc, yl = (y0 + y1) / 2, y1 - y0
    xb = W2 - 0.007  # dietro del mobile, staccato dalla boiserie
    scatola(bm, ((xm + 0.04 + xb) / 2, yc, 0.0415), (xb - xm - 0.04, yl - 0.04, 0.079), 1)  # zoccolo
    scatola(bm, ((xm + xb) / 2, yc, 0.491), (xb - xm, yl, 0.822), 0, 0.004)  # corpo
    scatola(bm, ((xm - 0.02 + xb) / 2, yc, 0.915), (xb - xm + 0.02, yl + 0.02, 0.03), 3, 0.008)  # piano
    for k in range(8):
        ya, yb = y0 + yl * k / 8 + 0.004, y0 + yl * (k + 1) / 8 - 0.004
        scatola(bm, (xm - 0.002, (ya + yb) / 2, 0.49), (0.012, yb - ya, 0.78), 0, 0.003)  # anta
        yh = yb - 0.06 if k % 2 == 0 else ya + 0.06  # maniglie vicine al centro di ogni coppia di ante
        scatola(bm, (xm - 0.026, yh, 0.6), (0.012, 0.012, 0.18), 2, 0.003)
        for z in (0.53, 0.67):
            scatola(bm, (xm - 0.016, yh, z), (0.022, 0.008, 0.008), 2)
    # mensole di vetro: reggi d'ottone (dentro la cornice dello specchio)
    vetro = bmesh.new()
    luci = bmesh.new()
    for z in (1.45, 1.90, 2.35):  # tre mensole (MENSOLE di sala_poker_bar.py)
        scatola(vetro, (3.965, yc - 0.05, z + 0.006), (0.21, yl - 0.4, 0.012), 0, 0.002)
        for y in (y0 + 0.25, yc - 0.05, y1 - 0.35):
            scatola(bm, (3.99, y, z - 0.0135), (0.2, 0.012, 0.028), 2, 0.002)
        # striscia di luce calda sotto la mensola, verso lo specchio: illumina le bottiglie (il gioco ne cambia il colore)
        scatola(luci, (4.05, yc - 0.05, z - 0.006), (0.018, yl - 0.5, 0.006), 0)
    scatola(luci, (4.06, yc, 0.936), (0.018, yl - 0.3, 0.006), 0)  # e sul piano del mobile, contro lo specchio
    oggetto('mobile_bar', bm, [M['nero'], M['legno_scuro'], M['ottone'], M['piano_bar']])
    oggetto('mensole', vetro, [M['mensola']])
    oggetto('luci_mensole', luci, [M['luce_mensole']], liscio=False)
    # specchio fumé con la cornice d'ottone
    sp = bmesh.new()
    ys = (y0 + 0.1 + y1 - 0.2) / 2  # lo specchio si ferma 20 cm prima del muro della porta
    yl = y1 - 0.2 - (y0 + 0.1)
    scatola(sp, (4.0925, ys, 1.94), (0.015, yl, 1.52), 0)
    cor = 0.04
    for c, s in (((4.09, ys, 1.18 + 0.01), (0.03, yl + 2 * cor, cor)),
                 ((4.09, ys, 2.70 - 0.01), (0.03, yl + 2 * cor, cor)),
                 ((4.09, y0 + 0.1 - cor / 2 + 0.01, 1.94), (0.03, cor, 1.52 - 0.04)),
                 ((4.09, y1 - 0.2 + cor / 2 - 0.01, 1.94), (0.03, cor, 1.52 - 0.04))):
        scatola(sp, c, s, 1, 0.004)
    oggetto('specchio', sp, [M['specchio'], M['ottone']])


BOTTIGLIE = {  # (raggio, corpo, spalla, raggio del collo, cima): misure di una bottiglia a terra
    'tondo': (0.038, 0.17, 0.21, 0.012, 0.27),
    'alto': (0.033, 0.22, 0.25, 0.011, 0.31),
    'basso': (0.045, 0.13, 0.17, 0.013, 0.25),
    'gin': (0.040, 0.19, 0.22, 0.014, 0.26),
    'tonica': (0.028, 0.10, 0.13, 0.010, 0.17),
}


def bottiglia(bm, tipo, c, vetro, etichetta, seg=10):
    """Bottiglia senza marchi: vetro colorato, etichetta a fascia e tappo; c = centro del fondo."""
    r, h, s, rn, top = BOTTIGLIE[tipo]
    pb.tornio(bm, [(0.0, 0.0), (r - 0.004, 0.0), (r, 0.006), (r, h), (rn + 0.004, s), (rn, s + 0.02), (rn, top),
                   (0.0, top)], vetro, seg, c)
    pb.tornio(bm, [(r - 0.003, h * 0.3), (r + 0.0012, h * 0.3), (r + 0.0012, h * 0.75), (r - 0.003, h * 0.75)],
              etichetta, seg, c)
    pb.tornio(bm, [(0.0, top - 0.004), (rn + 0.003, top - 0.004), (rn + 0.003, top + 0.022), (0.0, top + 0.022)],
              etichetta + 2, seg, c)


def bottiglie(M):
    """Bottiglie da guardare sulle mensole e ai lati del mobile (senza marchi)."""
    bm = bmesh.new()
    mats = [M['ambra'], M['scuro'], M['verde'], M['chiaro'], M['rosso'], M['etichetta'], M['etichetta_nera'],
            M['tappo'], M['ottone']]
    tipi = ['tondo', 'alto', 'basso', 'gin', 'tondo', 'alto', 'basso', 'tondo', 'gin', 'alto', 'tondo']
    y0, y1 = BAR['y0'], BAR['y1']
    k = 0
    for z in (1.512 + 0.001, 2.032 + 0.001):
        n = 10
        for i in range(n):
            y = y0 + 0.35 + (y1 - y0 - 0.85) * i / (n - 1)
            tipo = tipi[(i + k) % len(tipi)]
            vetro = {'tondo': 0, 'alto': 1, 'basso': 4, 'gin': 3}[tipo] if (i + k) % 3 else 2
            bottiglia(bm, tipo, (3.965, y, z), vetro, 5 + (i + k) % 2)
        k += 4
    for i, y in enumerate((y1 - 0.12, y1 - 0.3, y0 + 0.12, y0 + 0.3)):
        bottiglia(bm, ('tondo', 'basso', 'alto', 'gin')[i], (3.93, y, 0.931), (0, 4, 1, 3)[i], 5 + i % 2)
    oggetto('bottiglie', bm, mats)


def prodotti(M):
    """Quello che usa il barman, ognuno a parte con l'origine al centro del fondo: tre bottiglie e la tonica sul mobile,
    tre bicchieri (tumbler, bicchierino dell'amaro, calice del gin tonic) col loro liquido e la fetta di lime sul piano
    di lavoro. Il gioco li prende, li versa e li porta sul bancone."""
    mats = [M['ambra'], M['scuro'], M['verde'], M['chiaro'], M['rosso'], M['etichetta'], M['etichetta_nera'],
            M['tappo'], M['ottone']]
    for nome, tipo, vetro, et, y in (('bottiglia_whisky', 'tondo', 0, 6, -0.75), ('bottiglia_amaro', 'basso', 1, 5, -0.5),
                                     ('bottiglia_gin', 'gin', 3, 6, -0.25), ('bottiglia_tonica', 'tonica', 2, 5, -0.05)):
        bm = bmesh.new()
        bottiglia(bm, tipo, (0, 0, 0), vetro, et, 14)
        oggetto(nome, bm, mats, loc=(3.88, y, 0.931))
    z = 0.921
    bicchieri = {
        'whisky': ([(0.0, 0.0), (0.030, 0.0), (0.0315, 0.003), (0.0325, 0.085), (0.0318, 0.0858), (0.0305, 0.085),
                    (0.029, 0.012), (0.0, 0.012)], [(0.0, 0.0125), (0.02895, 0.0125), (0.0294, 0.042), (0.0, 0.042)],
                   'whisky', -0.7),
        'amaro': ([(0.0, 0.0), (0.022, 0.0), (0.023, 0.003), (0.026, 0.07), (0.0254, 0.0708), (0.0244, 0.07),
                   (0.0212, 0.01), (0.0, 0.01)], [(0.0, 0.0105), (0.0207, 0.0105), (0.0226, 0.045), (0.0, 0.045)],
                  'amaro', -0.45),
        'gin': ([(0.0, 0.0), (0.035, 0.0), (0.036, 0.004), (0.006, 0.01), (0.005, 0.10), (0.03, 0.115),
                 (0.047, 0.16), (0.044, 0.215), (0.0432, 0.2158), (0.0424, 0.215), (0.0452, 0.16), (0.0292, 0.118),
                 (0.0, 0.106)], [(0.0, 0.1068), (0.0285, 0.1188), (0.0438, 0.16), (0.0425, 0.18), (0.0, 0.18)],
                'gintonic', -0.15),
    }
    for nome, (vetro, liquido, ml, y) in bicchieri.items():
        bm = bmesh.new()
        pb.tornio(bm, vetro, 0, 24)
        oggetto('bicchiere_' + nome, bm, [M['vetro']], loc=(2.96, y, z))
        bm = bmesh.new()
        pb.tornio(bm, liquido, 0, 24)
        oggetto('liquido_' + nome, bm, [M[ml]], loc=(2.96, y, z))
    bm = bmesh.new()
    t = bmesh.new()
    bmesh.ops.create_cone(t, cap_ends=True, segments=16, radius1=0.022, radius2=0.022, depth=0.006)
    bmesh.ops.rotate(t, verts=t.verts[:], cent=Vector(), matrix=Matrix.Rotation(math.pi / 2, 3, 'X'))
    pb.unisci(bm, t, 0)
    oggetto('fetta_lime', bm, [M['lime']], loc=(2.96 + 0.045, -0.15, z + 0.2))


def sul_bancone(M):
    """Sul bancone: tappetino di gomma con quattro bicchieri capovolti, secchiello del ghiaccio e shaker d'ottone."""
    bm = bmesh.new()
    xc = 2.62
    scatola(bm, (xc, -1.75, 1.1035), (0.26, 0.42, 0.006), 1, 0.002)
    for i in range(4):
        x, y = xc + (i % 2 - 0.5) * 0.1, -1.75 + (i // 2 - 0.5) * 0.17
        pb.tornio(bm, [(0.0, 0.085), (0.0325, 0.085), (0.0315, 0.003), (0.030, 0.0), (0.029, 0.0),
                       (0.0305, 0.073), (0.0, 0.073)], 2, 20, (x, y, 1.1072))
    pb.tornio(bm, [(0.0, 0.0), (0.07, 0.0), (0.085, 0.18), (0.09, 0.185), (0.085, 0.19), (0.078, 0.186),
                   (0.064, 0.012), (0.0, 0.012)], 0, 24, (xc, 0.95, 1.1005))
    pb.tornio(bm, [(0.0, 0.0), (0.04, 0.0), (0.045, 0.14), (0.03, 0.17), (0.02, 0.2), (0.012, 0.205),
                   (0.0, 0.205)], 0, 20, (xc, 0.65, 1.1005))
    oggetto('bancone_oggetti', bm, [M['ottone'], M['gomma'], M['vetro']])


def sgabelli_bar(M):
    """Tre sgabelli alti: base tonda nera col bordo d'ottone, colonna e poggiapiedi d'ottone (fermi); seduta girevole
    di pelle nera con lo schienale basso (origine sul perno, il davanti +Y locale verso il bancone)."""
    for k, (x, y) in enumerate(SGABELLI):
        bm = bmesh.new()
        pb.tornio(bm, [(0.0, 0.001), (0.22, 0.001), (0.225, 0.008), (0.22, 0.02), (0.1, 0.032), (0.045, 0.042),
                       (0.0, 0.042)], 1, 16)
        pb.tornio(bm, [(0.219, 0.005), (0.227, 0.005), (0.227, 0.015), (0.219, 0.015)], 0, 16)
        pb.tornio(bm, [(0.0, 0.036), (0.028, 0.036), (0.026, PERNO_SG + 0.005), (0.0, PERNO_SG + 0.005)], 0, 20)
        rr, tr, nA, nB = 0.17, 0.011, pb.lati(16, 0.17), (8 if pb.LISCIO else 5)
        tor = bmesh.new()
        an = [[tor.verts.new(((rr + tr * math.cos(b)) * math.cos(a), (rr + tr * math.cos(b)) * math.sin(a),
                              0.3 + tr * math.sin(b))) for b in (2 * math.pi * j / nB for j in range(nB))]
              for a in (2 * math.pi * i / nA for i in range(nA))]
        for i in range(nA):
            for j in range(nB):
                tor.faces.new((an[i][j], an[(i + 1) % nA][j], an[(i + 1) % nA][(j + 1) % nB], an[i][(j + 1) % nB]))
        bmesh.ops.recalc_face_normals(tor, faces=tor.faces[:])
        pb.unisci(bm, tor, 0)
        for i in range(3):
            a = 2 * math.pi * i / 3 + math.pi / 2
            scatola(bm, (0.095 * math.cos(a), 0.095 * math.sin(a), 0.3), (0.15, 0.012, 0.01), 0, 0.003, a)
        oggetto('sgabello_bar_base_%d' % k, bm, [M['ottone'], M['nero']], loc=(x, y, 0))
        bm = bmesh.new()
        pb.tornio(bm, [(0.0, 0.0), (0.06, 0.0), (0.06, 0.022), (0.0, 0.022)], 1, 20)
        # cuscino tondo di velluto rosso, gonfio, senza schienale (scelta del proprietario), con l'anello d'ottone
        if pb.LISCIO:
            # fianco tondo (mezza ellisse da sotto a sopra), senza la piega che si vedeva come uno spigolo
            fianco = [(0.172 + 0.03 * math.cos(t), 0.0665 + 0.0465 * math.sin(t))
                      for t in (math.pi * (k / 12 - 0.5) for k in range(13))]
            pb.tornio(bm, [(0.0, 0.02)] + fianco + [(0.12, 0.1155), (0.08, 0.117), (0.0, 0.118)], 2, 28)
        else:
            pb.tornio(bm, [(0.0, 0.02), (0.17, 0.02), (0.196, 0.03), (0.202, 0.065), (0.194, 0.1), (0.165, 0.113),
                           (0.08, 0.117), (0.0, 0.118)], 2, 28)
        pb.tornio(bm, [(0.17, 0.012), (0.203, 0.012), (0.203, 0.026), (0.17, 0.026)], 0, 28)
        o = oggetto('sgabello_bar_%d' % k, bm, [M['ottone'], M['nero'], M['velluto']], loc=(x, y, PERNO_SG))
        o.rotation_euler = (0, 0, -math.pi / 2)


def disegna_marmo(N=1024):
    """Marmo nero lucido con venature chiare sottili (un'immagine ogni 1,2 m, si ripete): textures/poker_marmo.png."""
    import numpy as np
    rng = np.random.default_rng(11)

    def rumore(celle):
        # rumore liscio che si ripete: griglia di numeri a caso interpolata
        g = rng.random((celle, celle))
        x = np.arange(N) * celle / N
        i0 = np.floor(x).astype(int)
        t = x - i0
        t = t * t * (3 - 2 * t)
        i1 = (i0 + 1) % celle
        a = g[i0][:, i0] * (1 - t)[None, :] + g[i0][:, i1] * t[None, :]
        b = g[i1][:, i0] * (1 - t)[None, :] + g[i1][:, i1] * t[None, :]
        return a * (1 - t)[:, None] + b * t[:, None]

    turb = sum(rumore(c) * 0.5 ** k for k, c in enumerate((2, 4, 8, 16, 32)))
    turb = (turb - turb.min()) / (turb.max() - turb.min())
    y, x = np.mgrid[0:N, 0:N] / N
    # poche vene lunghe e storte: righe dove il seno passa per zero, spostate dal rumore
    vena = np.abs(np.sin((x * 1 + y * 1 + turb * 0.9) * np.pi * 2))
    vena2 = np.abs(np.sin((x * 2 - y * 1 + turb * 1.3) * np.pi * 2 + 1.3))
    v = np.clip(1 - vena / 0.03, 0, 1) * 0.75 + np.clip(1 - vena2 / 0.015, 0, 1) * 0.35
    v *= 0.55 + 0.45 * rumore(8)
    base = np.array(pb.srgb('#141416')) * (0.85 + 0.3 * rumore(16))[..., None]
    chiaro = np.array(pb.srgb('#b8b4aa'))
    rgb = base * (1 - v[..., None]) + chiaro * v[..., None]
    rgb = np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * np.power(np.clip(rgb, 0, 1), 1 / 2.4) - 0.055)
    img = bpy.data.images.new('poker_marmo.png', N, N, alpha=False)
    img.pixels.foreach_set(np.concatenate([rgb, np.ones((N, N, 1))], axis=-1).astype(np.float32).ravel())
    img.filepath_raw = os.path.join(TEX, 'poker_marmo.png')
    img.file_format = 'PNG'
    img.save()
    bpy.data.images.remove(img)


BARMAN = (3.38, -0.4)  # dove sta il barman di solito, dietro il bancone, girato verso la sala


def panno_barman(M):
    """Panno bianco per asciugare i bicchieri: piegato in due e un po' cascante, sul piano di lavoro accanto al
    barman (origine al centro: il gioco lo mette in mano al barman)."""
    bm = bmesh.new()
    nu, nv = 8, 4
    lati = []
    for sp_ in (0.0, 0.006):
        g = [[bm.verts.new((-0.14 + 0.28 * i / nu, -0.06 + 0.12 * j / nv,
                            sp_ + 0.006 * math.sin(math.pi * i / nu)))
              for i in range(nu + 1)] for j in range(nv + 1)]
        lati.append(g)
    a, b = lati
    for j in range(nv):
        for i in range(nu):
            bm.faces.new((a[j][i], a[j][i + 1], a[j + 1][i + 1], a[j + 1][i]))
            bm.faces.new((b[j][i], b[j + 1][i], b[j + 1][i + 1], b[j][i + 1]))
    for j in range(nv):
        for i in (0, nu):
            bm.faces.new((a[j][i], a[j + 1][i], b[j + 1][i], b[j][i]))
    for j in (0, nv):
        for i in range(nu):
            bm.faces.new((a[j][i], b[j][i], b[j][i + 1], a[j][i + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    oggetto('panno_barman', bm, [M['panno']], loc=(2.97, -1.28, 0.9215))  # tra il pestello e il tagliere


def barman(M):
    """Gilet nero col collo a V e tre bottoni d'ottone, e papillon nero, da mettere sul busto del personaggio del club
    (camicia = felpa bianca). Coordinate del busto: origine sul suo perno (a 66 cm da terra), davanti +Y; qui stanno sul
    barman al suo posto (girato verso la sala), il gioco prende solo la forma e la attacca al busto."""
    raso = pb.materiale('sp_raso_nero', '#121214', 0.0, 0.35)
    loc, giro = (BARMAN[0], BARMAN[1], 0.66), math.pi / 2
    bm = bmesh.new()
    scatola(bm, (0.0, 0.005, 0.31), (0.466, 0.262, 0.50), 0, 0.03, seg=3)
    o = oggetto('barman_gilet', bm, [raso, M['ottone']], loc=loc)
    o.rotation_euler = (0, 0, giro)
    v = bmesh.new()  # collo a V: un taglio solo
    pts = [(-0.085, 0.60), (0.085, 0.60), (0.0, 0.30)]
    a = [v.verts.new((x, 0.04, z)) for x, z in pts]
    b = [v.verts.new((x, 0.25, z)) for x, z in pts]
    v.faces.new(list(reversed(a)))
    v.faces.new(b)
    for i in range(3):
        j = (i + 1) % 3
        v.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(v, faces=v.faces[:])
    bpy.context.view_layer.update()
    bmesh.ops.transform(v, matrix=o.matrix_world, verts=v.verts[:])  # il taglio sta dove sta il gilet
    pb.taglia(o, v)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    for z in (0.25, 0.18, 0.11):
        sfera(bm, (0.0, 0.1355, z), 0.009, 1, 10, 6)
    bm.to_mesh(o.data)
    bm.free()
    # papillon: due ali a cuneo e il nodo, sotto il mento
    bm = bmesh.new()
    for lato in (-1, 1):
        w = bmesh.new()
        prof = [(lato * 0.006, -0.012), (lato * 0.006, 0.012), (lato * 0.055, 0.024), (lato * 0.06, 0.0), (lato * 0.055, -0.024)]
        a = [w.verts.new((x, 0.0, z)) for x, z in prof]
        b = [w.verts.new((x, 0.016, z)) for x, z in prof]
        w.faces.new(a)
        w.faces.new(list(reversed(b)))
        for i in range(len(prof)):
            j = (i + 1) % len(prof)
            w.faces.new((a[i], a[j], b[j], b[i]))
        bmesh.ops.recalc_face_normals(w, faces=w.faces[:])
        bmesh.ops.translate(w, vec=Vector((0.0, 0.122, 0.585)), verts=w.verts[:])
        pb.unisci(bm, w, 0)
    scatola(bm, (0.0, 0.131, 0.585), (0.022, 0.02, 0.028), 0, 0.004)
    o = oggetto('barman_papillon', bm, [raso], loc=loc)
    o.rotation_euler = (0, 0, giro)


def smoking(M):
    """Smoking di chi entra nella sala (scelta del proprietario, 8 dicembre 2026: classico): sul busto del personaggio
    (felpa nera = giacca) il pettino bianco della camicia a V coi tre bottoncini neri, i revers di raso lucido lungo la V
    e il bottone della giacca; il papillon è quello del barman. Coordinate del busto come il gilet (origine sul perno a
    66 cm, davanti +Y, il davanti della felpa a Y 0,126); il gioco prende la forma e la attacca al busto."""
    raso = pb.materiale('sp_raso_lucido', '#0c0c0e', 0.0, 0.16)
    bianco = pb.materiale('sp_camicia', '#f4f2ec', 0.0, 0.55)
    loc, giro = (BARMAN[0], BARMAN[1], 0.66), math.pi / 2
    bm = bmesh.new()

    def lastra(punti, y0, y1, mi):
        w = bmesh.new()
        a = [w.verts.new((x, y0, z)) for x, z in punti]
        b = [w.verts.new((x, y1, z)) for x, z in punti]
        w.faces.new(list(reversed(a)))
        w.faces.new(b)
        for i in range(len(punti)):
            j = (i + 1) % len(punti)
            w.faces.new((a[i], a[j], b[j], b[i]))
        bmesh.ops.recalc_face_normals(w, faces=w.faces[:])
        pb.unisci(bm, w, mi)

    # pettino della camicia: la V dal collo fin sotto il petto
    lastra([(-0.1, 0.66), (0.1, 0.66), (0.0, 0.24)], 0.1266, 0.1292, 1)
    for z in (0.52, 0.44, 0.36):
        sfera(bm, (0.0, 0.131, z), 0.007, 2, 8, 5)
    # revers: due strisce di raso lungo i lati della V, un po' più in fuori del pettino
    for s in (-1, 1):
        lastra([(s * 0.1, 0.672), (s * 0.165, 0.672), (s * 0.03, 0.235), (s * 0.002, 0.235)], 0.1276, 0.1352, 0)
    sfera(bm, (0.0, 0.1335, 0.205), 0.012, 2, 10, 6)  # bottone della giacca
    o = oggetto('smoking', bm, [raso, bianco, M['nero']], loc=loc)
    o.rotation_euler = (0, 0, giro)


PEZZI = {'pavimento': pavimento, 'soffitto': soffitto, 'muri': muri, 'vetrate': vetrate, 'tende': tende,
         'tappeto': tappeto, 'bancone': bancone, 'mobile_bar': mobile_bar, 'sul_bancone': sul_bancone, 'sgabelli_bar': sgabelli_bar, 'barman': barman, 'panno_barman': panno_barman, 'smoking': smoking}


def costruisci(pezzi=None):
    M = mat()
    mat_bar(M)
    for nome in pezzi or PEZZI:
        PEZZI[nome](M)
    return pb.controlla(collezione())


def esporta():
    glb = os.path.join(REPO, 'public', 'lobby3d', 'models', 'sala-poker.glb')
    for o in bpy.context.scene.objects:
        o.select_set(False)
    for o in collezione().all_objects:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=glb, export_format='GLB', use_selection=True, export_yup=True,
                              export_apply=True, export_image_format='JPEG', export_jpeg_quality=88)
    return glb, os.path.getsize(glb)


if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    if 'salva' in argv:
        for o in list(bpy.data.objects):
            bpy.data.objects.remove(o, do_unlink=True)
        if 'texture' in argv or not os.path.exists(os.path.join(TEX, 'poker_parquet.png')):
            disegna_texture()
        costruisci()
        import sala_poker_bar  # bottiglie del menu, bicchieri, guarnizioni, attrezzi (bar di lusso)
        esito = sala_poker_bar.costruisci()
        print('CONTROLLO', esito)
        tavolo_da_vedere()
        luci_di_prova()
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(QUI, 'sala-poker.blend'))
        print('GLB', esporta())
    else:
        print(costruisci())
