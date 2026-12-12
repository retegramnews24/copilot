"""Materiali veri della sala poker (docs/poker.md, «Materiali veri»; punto tre di «più realismo», 12 dicembre 2026).

Texture fotografiche di Poly Haven (licenza CC0, blender/textures/polyhaven/, a 1K) e due disegnate dal codice:
  parquet      wood_floor: colore, rilievo e ruvidità (colore portato alla tinta di prima, #4a2c1c)
  boiserie     dark_wood: colore, rilievo e ruvidità (tinta #2c1b12)
  velluto      velour_velvet: solo rilievo e ruvidità (il rosso resta quello scelto), sedute e tende
  marmo nero   le venature di prima (poker_marmo.png) e una ruvidità che segue le venature
  ottone       ruvidità «spazzolata» disegnata dal codice
  lacca nera   ruvidità con aloni leggeri disegnata dal codice
Le immagini pronte vanno in blender/textures/vero_*.jpg; i pezzi senza coordinate per le texture le prendono a
scatola (ogni faccia dal lato verso cui guarda). Si usa da blender/sala_poker_ricostruisci.py, dopo la costruzione.
"""

import math
import os

import bmesh
import bpy
import numpy as np

QUI = os.path.dirname(os.path.abspath(__file__))
TEX = os.path.join(QUI, "textures")
PH = os.path.join(TEX, "polyhaven")


def _srgb_lin(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def _lin_srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def _hex_lin(h):
    h = h.lstrip("#")
    return _srgb_lin(np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]))


def _leggi(f):
    im = bpy.data.images.load(f, check_existing=False)
    w, h = im.size
    px = np.empty(w * h * 4, dtype=np.float32)
    im.pixels.foreach_get(px)
    bpy.data.images.remove(im)
    return px.reshape(h, w, 4)


def _salva(nome, rgb, colore=True):
    """rgb: h×w×3 (o h×w) nello spazio della foto (sRGB per i colori, valori diretti per ruvidità e rilievo)."""
    if rgb.ndim == 2:
        rgb = np.repeat(rgb[..., None], 3, axis=2)
    h, w = rgb.shape[:2]
    im = bpy.data.images.new(nome, w, h, alpha=False)
    px = np.ones((h, w, 4), dtype=np.float32)
    px[..., :3] = np.clip(rgb, 0, 1)
    im.pixels.foreach_set(px.ravel())
    f = os.path.join(TEX, nome)
    im.filepath_raw = f
    im.file_format = "JPEG"
    bpy.context.scene.render.image_settings.quality = 90
    im.save()
    bpy.data.images.remove(im)
    return f


def _tinta(f, colore, nome):
    """La foto col colore medio portato a quello del materiale di prima (in luce lineare, canale per canale)."""
    px = _leggi(f)[..., :3]
    lin = _srgb_lin(px)
    lin = lin * (_hex_lin(colore) / lin.reshape(-1, 3).mean(0))
    return _salva(nome, _lin_srgb(lin))


def _ruvido(f, media, nome, ampiezza=1.0):
    """La ruvidità della foto con la media di prima (la variazione attorno alla media scalata da ampiezza)."""
    r = _leggi(f)[..., 0]
    r = media + (r - r.mean()) * ampiezza * media / max(r.mean(), 1e-3)
    return _salva(nome, np.clip(r, 0.02, 1.0))


def _rumore(n, scala, seme, sx=1.0, sy=1.0):
    """Rumore morbido ripetibile ai bordi (somma di onde), n×n, valori 0-1; sx, sy allungano le macchie."""
    rng = np.random.default_rng(seme)
    y, x = np.mgrid[0:n, 0:n] / n
    v = np.zeros((n, n))
    for k in range(1, 7):
        for _ in range(6):
            fx = int(rng.integers(1, scala * k + 1) / sx) or 1
            fy = int(rng.integers(1, scala * k + 1) / sy) or 1
            v += np.sin(2 * math.pi * (fx * x * rng.choice([-1, 1]) + fy * y) + rng.uniform(0, 6.3)) / k
    return (v - v.min()) / (v.max() - v.min())


def immagini():
    """Prepara le immagini vero_*.jpg (si rifanno ogni volta: pochi secondi)."""
    out = {}
    out["parquet_col"] = _tinta(os.path.join(PH, "wood_floor_Diffuse.jpg"), "#4a2c1c", "vero_parquet.jpg")
    out["parquet_ruv"] = _ruvido(os.path.join(PH, "wood_floor_Rough.jpg"), 0.32, "vero_parquet_ruv.jpg")
    out["legno_col"] = _tinta(os.path.join(PH, "dark_wood_Diffuse.jpg"), "#2c1b12", "vero_boiserie.jpg")
    out["legno_ruv"] = _ruvido(os.path.join(PH, "dark_wood_Rough.jpg"), 0.38, "vero_boiserie_ruv.jpg")
    out["velluto_ruv"] = _ruvido(os.path.join(PH, "velour_velvet_Rough.jpg"), 0.82, "vero_velluto_ruv.jpg", 0.6)
    # marmo: più ruvido dove ci sono le venature chiare
    m = _leggi(os.path.join(TEX, "poker_marmo.png"))[..., :3].mean(2)
    out["marmo_ruv"] = _salva("vero_marmo_ruv.jpg", np.clip(0.09 + 0.3 * (m - m.min()) / (np.ptp(m) or 1), 0, 1))
    # ottone spazzolato: righe sottili lungo un verso, qualche graffio, ruvidità attorno a 0,28
    n = 512
    righe = _rumore(n, 3, 7, sx=40.0)
    rng = np.random.default_rng(3)
    graffi = np.zeros((n, n))
    for _ in range(60):
        y0, x0, lun = rng.integers(0, n), rng.integers(0, n), rng.integers(20, 120)
        graffi[y0, (x0 + np.arange(lun)) % n] = rng.uniform(0.3, 1.0)
    out["ottone_ruv"] = _salva("vero_ottone_ruv.jpg", np.clip(0.22 + 0.12 * righe + 0.15 * graffi, 0, 1))
    # lacca nera: aloni larghi e leggeri, ruvidità attorno a 0,14
    out["lacca_ruv"] = _salva("vero_lacca_ruv.jpg", np.clip(0.11 + 0.08 * _rumore(n, 2, 11), 0, 1))
    return out


def _rilievo_da_altezza(alt, forza):
    """Immagine di rilievo (normali, come quelle di Poly Haven «nor_gl») da una mappa di altezze che si ripete."""
    gx = (np.roll(alt, -1, 1) - np.roll(alt, 1, 1)) * forza
    gy = (np.roll(alt, -1, 0) - np.roll(alt, 1, 0)) * forza
    n = np.stack([-gx, gy, np.ones_like(alt)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return n * 0.5 + 0.5


def tappeto(N=2048):
    """Tappeto tondo (come disegna_texture di sala_poker_build, ma a 2048 e coi bordi smussati: prima le righe d'oro
    venivano a scalini) e il rilievo della lana (fili corti e fitti, a ciuffi)."""
    v, u = (np.mgrid[0:N, 0:N] + 0.5) / N * 2 - 1
    r = np.sqrt(u * u + v * v)
    px = 2.0 / N  # un punto, in unità dell'immagine

    def riga(d, mezza):  # copertura morbida di una riga di mezza larghezza «mezza» a distanza d
        return np.clip((mezza - np.abs(d)) / px + 0.5, 0, 1)

    lin = lambda h: _srgb_lin(np.array([int(h.lstrip("#")[i:i + 2], 16) / 255 for i in (0, 2, 4)]))  # noqa: E731
    col = np.broadcast_to(lin("#2a0f12"), (N, N, 3)).copy()
    rombi = np.maximum(riga((((u + v) * 9) % 1 - 0.5) / 9, 0.03 / 9), riga((((u - v) * 9) % 1 - 0.5) / 9, 0.03 / 9))
    col *= (1 + 0.35 * rombi)[..., None]
    fascia = np.clip(np.minimum(r - 0.86, 0.97 - r) / px + 0.5, 0, 1)[..., None]
    col = col * (1 - fascia) + lin("#161012") * fascia
    for rr in (0.875, 0.955):
        c = riga(r - rr, 0.006)[..., None]
        col = col * (1 - c) + lin("#a8823a") * c
    rng = np.random.default_rng(5)
    lana = np.clip(rng.normal(0.5, 0.18, (N, N)), 0, 1)
    ciuffi = _rumore(N // 4, 24, 9)
    ciuffi = np.kron(ciuffi, np.ones((4, 4)))[:N, :N]
    alt = 0.6 * lana + 0.4 * ciuffi
    col *= (0.9 + 0.2 * alt)[..., None]
    f_col = _salva("vero_tappeto.jpg", _lin_srgb(col))
    f_ril = _salva("vero_tappeto_ril.jpg", _rilievo_da_altezza(alt, 1.6))
    return f_col, f_ril


def feltro(N=1024):
    """Rilievo del panno del tavolo: feltro, peluria fine e irregolare."""
    rng = np.random.default_rng(13)
    alt = 0.7 * np.clip(rng.normal(0.5, 0.2, (N, N)), 0, 1) + 0.3 * _rumore(N, 40, 4)
    return _salva("vero_feltro_ril.jpg", _rilievo_da_altezza(alt, 0.9))


VETRI = ("pk_vetro", "sp_vetro_", "sp_gocce")  # non sp_vetro_scuro: le vetrate (dietro c'è la foto della città)


def vetro_vero():
    """Bicchieri, bottiglie e gocce del lampadario di vetro vero (trasmissione: KHR_materials_transmission e
    KHR_materials_ior nel glb), non più solo semitrasparenti: in Blender si vede attraverso, e il gioco con la Alta lo
    usa così (sala-poker-vetri.js; con Bassa e Media decide il gioco). L'alfa di prima resta per Bassa e Media."""
    for m in bpy.data.materials:
        if m.name.startswith(VETRI) and m.name != "sp_vetro_scuro" and m.use_nodes:
            b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
            b.inputs["Transmission Weight"].default_value = 1.0
            b.inputs["IOR"].default_value = 1.5
            b.inputs["Roughness"].default_value = min(b.inputs["Roughness"].default_value, 0.05)


def velluto(m, tinta="#b02030", forza=0.55):
    """Il riflesso del velluto (sheen, KHR_materials_sheen nel glb): una luce morbida e più chiara ai bordi e dove la
    stoffa gira, come il velluto vero."""
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Sheen Weight"].default_value = forza
    b.inputs["Sheen Roughness"].default_value = 0.45
    b.inputs["Sheen Tint"].default_value = (*_srgb_lin(np.array([int(tinta[i:i + 2], 16) / 255 for i in (1, 3, 5)])), 1)


def _nodo_immagine(nt, f, colore):
    tn = nt.nodes.new("ShaderNodeTexImage")
    tn.image = bpy.data.images.load(f, check_existing=True)
    tn.image.colorspace_settings.name = "sRGB" if colore else "Non-Color"
    return tn


def collega(m, colore=None, ruvido=None, rilievo=None, forza=1.0):
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    for n in [n for n in nt.nodes if n.type in ("TEX_IMAGE", "NORMAL_MAP")]:
        if colore and n.type == "TEX_IMAGE" and n.label != "rilievo":
            nt.nodes.remove(n)
    if colore:
        nt.links.new(_nodo_immagine(nt, colore, True).outputs["Color"], b.inputs["Base Color"])
        b.inputs["Base Color"].default_value = (1, 1, 1, 1)
    if ruvido:
        nt.links.new(_nodo_immagine(nt, ruvido, False).outputs["Color"], b.inputs["Roughness"])
    if rilievo:
        tn = _nodo_immagine(nt, rilievo, False)
        tn.label = "rilievo"
        nm = nt.nodes.new("ShaderNodeNormalMap")
        nm.inputs["Strength"].default_value = forza
        nt.links.new(tn.outputs["Color"], nm.inputs["Color"])
        nt.links.new(nm.outputs["Normal"], b.inputs["Normal"])


def uv_scatola(o, materiali, scala):
    """Coordinate a scatola (un'immagine ogni «scala» metri) sulle facce coi materiali dati, nella prima mappa UV;
    le altre facce restano come sono."""
    idx = {i for i, s in enumerate(o.material_slots) if s.material and s.material.name in materiali}
    if not idx:
        return
    if not o.data.uv_layers:
        o.data.uv_layers.new(name="UVMap")
    bm = bmesh.new()
    bm.from_mesh(o.data)
    uv = bm.loops.layers.uv[0]
    for f in bm.faces:
        if f.material_index not in idx:
            continue
        nx, ny, nz = (abs(c) for c in f.normal)
        for lp in f.loops:
            x, y, z = lp.vert.co
            lp[uv].uv = (y / scala, z / scala) if nx >= ny and nx >= nz else \
                (x / scala, z / scala) if ny >= nz else (x / scala, y / scala)
    bm.to_mesh(o.data)
    bm.free()


def uv_etichette(o):
    """Coordinate «a giro» sulle etichette delle bottiglie (materiali sp_etichetta e sp_etichetta_nera): u attorno alla
    bottiglia con 0,5 verso -X (verso la sala: le bottiglie stanno sul mobile del bar a est), v dal basso all'alto
    della fascia. Il gioco ci scrive il nome della bevanda (sala-poker-etichette.js)."""
    idx = {i for i, s in enumerate(o.material_slots) if s.material and s.material.name.startswith("sp_etichetta")}
    if not idx:
        return
    if not o.data.uv_layers:
        o.data.uv_layers.new(name="UVMap")
    bm = bmesh.new()
    bm.from_mesh(o.data)
    uv = bm.loops.layers.uv[0]
    facce = [f for f in bm.faces if f.material_index in idx]
    zs = [v.co.z for f in facce for v in f.verts]
    z0, z1 = min(zs), max(zs)
    for f in facce:
        us = [0.5 + math.atan2(-lp.vert.co.y, -lp.vert.co.x) / (2 * math.pi) for lp in f.loops]
        if max(us) - min(us) > 0.5:  # la faccia a cavallo della cucitura (dietro la bottiglia)
            us = [u + 1 if u < 0.5 else u for u in us]
        for lp, u in zip(f.loops, us):
            lp[uv].uv = (u, (lp.vert.co.z - z0) / max(z1 - z0, 1e-6))
    bm.to_mesh(o.data)
    bm.free()


def applica(oggetti):
    """Sui materiali della sala (dopo sala_poker_build/bar/arredi.costruisci): immagini e coordinate."""
    f = immagini()
    mat = bpy.data.materials
    collega(mat["sp_parquet"], f["parquet_col"], f["parquet_ruv"], os.path.join(PH, "wood_floor_nor_gl.jpg"))
    collega(mat["sp_boiserie"], f["legno_col"], f["legno_ruv"], os.path.join(PH, "dark_wood_nor_gl.jpg"))
    for nome in ("pk_velluto_rosso", "sp_tenda"):
        collega(mat[nome], None, f["velluto_ruv"], os.path.join(PH, "velour_velvet_nor_gl.jpg"), 0.6)
    collega(mat["sp_marmo_nero"], None, f["marmo_ruv"])
    collega(mat["pk_ottone"], None, f["ottone_ruv"])
    collega(mat["pk_nero_lucido"], None, f["lacca_ruv"])
    vetro_vero()
    t_col, t_ril = tappeto()
    collega(mat["sp_tappeto"], t_col, None, t_ril, 0.8)
    velluto(mat["pk_velluto_rosso"])
    velluto(mat["sp_tenda"], "#901828")
    for o in oggetti:
        if o.type != "MESH":
            continue
        uv_scatola(o, {"sp_boiserie"}, 1.2)
        uv_scatola(o, {"pk_velluto_rosso", "sp_tenda"}, 0.35)
        uv_scatola(o, {"pk_ottone", "pk_nero_lucido"}, 0.5)
        uv_etichette(o)
    return f


def applica_tavolo(oggetti):
    """Sui materiali del tavolo da poker (dopo poker_build.costruisci): velluto vero sulle poltroncine (sheen e trama;
    il trapuntato tiene i suoi rombi), feltro sul panno, pelle vera sul bordo imbottito."""
    f = immagini()
    mat = bpy.data.materials
    collega(mat["pk_velluto_rosso"], None, f["velluto_ruv"], os.path.join(PH, "velour_velvet_nor_gl.jpg"), 0.6)
    velluto(mat["pk_velluto_rosso"])
    velluto(mat["pk_velluto_trapuntato"])
    collega(mat["pk_panno"], None, None, feltro(), 0.5)
    collega(mat["pk_pelle_nera"], None, _ruvido(os.path.join(PH, "brown_leather_Rough.jpg"), 0.5, "vero_pelle_ruv.jpg"),
            os.path.join(PH, "brown_leather_nor_gl.jpg"), 0.7)
    collega(mat["pk_ottone"], None, f["ottone_ruv"])
    collega(mat["pk_nero_lucido"], None, f["lacca_ruv"])
    for o in oggetti:
        if o.type != "MESH":
            continue
        uv_scatola(o, {"pk_velluto_rosso", "pk_pelle_nera"}, 0.35)
        uv_scatola(o, {"pk_ottone", "pk_nero_lucido"}, 0.5)
