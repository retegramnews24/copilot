import bmesh, math, numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
def controlla():
    O = bpy.data.objects; bpy.context.view_layer.update(); r = {}
    dg = bpy.context.evaluated_depsgraph_get()
    D = {}
    for ob in bpy.data.collections['GT_NUOVA'].objects:
        ev = ob.evaluated_get(dg); m = ev.to_mesh()
        D[ob.name] = ([ob.matrix_world @ v.co for v in m.vertices], [tuple(p.vertices) for p in m.polygons]); ev.to_mesh_clear()
    B = {n: BVHTree.FromPolygons(*d) for n, d in D.items()}
    r['triangoli'] = {n[4:]: sum(len(f) - 2 for f in d[1]) for n, d in D.items()}
    r['totale'] = sum(r['triangoli'].values())
    r['pulizia'] = {}
    for n in D:
        if 'ruota_' in n or 'pinza' in n or 'fari' in n: continue
        bm = bmesh.new(); bm.from_mesh(O[n].data)
        k = [sum(f.calc_area() < 1e-11 for f in bm.faces), sum(len(e.link_faces) > 2 for e in bm.edges)]
        if any(k): r['pulizia'][n[4:]] = k
        bm.free()
    r['tocchi'] = {}
    nomi = [n for n in D if 'ruota_' not in n and 'pinza' not in n]
    for i, a in enumerate(nomi):
        for b in nomi[i + 1:]:
            k = len(B[a].overlap(B[b]))
            if k: r['tocchi'][a[4:] + '-' + b[4:]] = k
    c = O['gtn_ruota_as'].matrix_world.translation; V, F = D['gtn_ruota_as']
    for s in (0, 18, -18):
        R = Matrix.Rotation(math.radians(s), 3, 'Z'); W = [c + R @ (v - c) for v in V]; T = BVHTree.FromPolygons(W, F)
        r[f'ruota_{s}'] = [sum(len(T.overlap(B[n])) for n in nomi), round(1000 * min(B[n].find_nearest(v)[3] for v in W[::9] for n in ('gtn_parafanghi', 'gtn_paraurti', 'gtn_alette_sotto', 'gtn_passaruota', 'gtn_sfoghi')), 1)]
    return r