// Attrezzi per costruire la Lobby 3D (materiali, scatole, piani, urti), muri e porte, le stanze e le finiture
// delle pareti. Prima in lobby3d.js (docs/pulizia-codice.md, tappa 14.14): lobby3d.js li riceve da createWalls.
import * as THREE from 'three';
import { nuovoCaricatore } from '../caricatore-3d.js?v=a3ec3054ef';
import { roundBoxGeometry } from './shapes.js?v=acaec08552';
import { wallFinish } from './textures.js?v=0545bdbd8d';
import { ZONE } from './corridor.js?v=d11fffe7f8';
import { LUNA } from './lunapark-door.js?v=39fe36dbfb';
import { SEC, wallUV } from './security-room.js?v=a498de6ad0';
import { H, DOOR, DOOR_H } from './costanti.js?v=92ebdb680b';

export function createWalls({ scene, colliders, wallMeshes }) {
  const std = (c, r = 0.7, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const glow = (c, k = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });
  // come box, ma con gli spigoli arrotondati (raggio r)
  const rbox = (sx, sy, sz, r, m, x, y, z, parent = scene) => {
    const o = new THREE.Mesh(roundBoxGeometry(sx, sy, sz, r), m);
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };
  const box = (sx, sy, sz, m, x, y, z, parent = scene) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m);
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };
  // Cornici dei quadri fatte in Blender (blender/cornici.blend → models/cornici.glb, stile «Circolo»): cassetta dorata,
  // ottone sottile e neon, ognuna alla misura del suo quadro. Si caricano una volta; finché non arrivano resta la
  // cornice semplice (standIn), poi la si sostituisce.
  const frameKit = new Promise(done =>
    nuovoCaricatore().load(
      new URL('models/cornici.glb', import.meta.url).href,
      g => done(g.scene),
      undefined,
      () => done(null)
    )
  );
  // name: cornice_panorama, _dorata, _ottone, _neon; x, y, z: centro della cornice semplice, spessa depth; angle: dove guarda
  const frameFor = (name, standIn, x, y, z, angle, depth) =>
    frameKit.then(kit => {
      const src = kit?.getObjectByName(name);
      if (!src) return;
      const f = src.clone();
      f.position.set(x - (depth / 2) * Math.sin(angle), y, z - (depth / 2) * Math.cos(angle));
      f.rotation.y = angle;
      f.traverse(o => {
        if (o.isMesh && o.material.name === 'cf_neon') o.material = glow('#ff4fd8', 1.6);
      });
      scene.add(f);
      scene.remove(standIn);
    });
  const solid = (x0, x1, z0, z1) =>
    colliders.push({
      x0: Math.min(x0, x1),
      x1: Math.max(x0, x1),
      z0: Math.min(z0, z1),
      z1: Math.max(z0, z1)
    });
  const plane = (w, h, m, x, y, z, ry = 0, rx = 0) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    o.position.set(x, y, z);
    o.rotation.set(rx, ry, 0);
    scene.add(o);
    return o;
  };
  // muro lungo x (nord/sud) o lungo z (est/ovest), con la collisione
  // i fianchi del muro (dove finisce, alle porte) di colore unito: col murale schiacciato in 30 cm facevano i puntini
  const wallSide = std('#15111f', 0.9);
  // mNord: la faccia verso -z, se è un'altra stanza (la sala tavoli dietro l'atrio)
  const wallX = (x0, x1, z, m, t = 0.3, mNord = m) => {
    const o = box(x1 - x0, H, t, [wallSide, wallSide, m, m, m, mNord], (x0 + x1) / 2, H / 2, z);
    wallMeshes.push(o);
    solid(x0, x1, z - t / 2, z + t / 2);
  };
  // muro tra l'atrio e la sala a nord o a sud (z = ±6,15): due mezzi muri da 15 cm, uno per stanza, così ognuno prende
  // le luci calcolate della sua (luci-calcolate.js: un pezzo sta in una sala sola, quella del suo centro; 13 dicembre
  // 2026, l'atrio). mAtrio dal lato dell'atrio, mAltra dall'altro
  const wallX2 = (x0, x1, z, mAtrio, mAltra) => {
    const s = Math.sign(z); // l'atrio è dal lato verso z = 0
    for (const [m, dz] of [
      [mAtrio, -s * 0.075],
      [mAltra, s * 0.075]
    ])
      wallMeshes.push(box(x1 - x0, H, 0.15, [wallSide, wallSide, m, m, m, m], (x0 + x1) / 2, H / 2, z + dz));
    solid(x0, x1, z - 0.15, z + 0.15);
  };
  const architrave2 = (w, z, mAtrio, mAltra) => {
    const s = Math.sign(z);
    for (const [m, dz] of [
      [mAtrio, -s * 0.075],
      [mAltra, s * 0.075]
    ])
      wallMeshes.push(box(w, H - DOOR_H, 0.15, m, 0, (H + DOOR_H) / 2, z + dz));
  };
  const wallZ = (z0, z1, x, m, t = 0.3) => {
    const o = box(t, H, z1 - z0, m, x, H / 2, (z0 + z1) / 2);
    wallMeshes.push(o);
    solid(x - t / 2, x + t / 2, z0, z1);
  };
  // muro lungo z tra due sale (il fondo del biliardo: dietro c'è il bowling): due mezzi muri da 15 cm, uno per sala,
  // come wallX2, così ognuno prende le luci calcolate della sua. mOvest dal lato verso −x, mEst dall'altro
  const wallZ2 = (z0, z1, x, mOvest, mEst) => {
    for (const [m, dx] of [
      [mOvest, -0.075],
      [mEst, 0.075]
    ])
      wallMeshes.push(box(0.15, H, z1 - z0, m, x + dx, H / 2, (z0 + z1) / 2));
    solid(x - 0.15, x + 0.15, z0, z1);
  };
  // parete tra due stanze con la porta in mezzo: due facce, una per stanza
  const doorWall = (x, mA, mB) => {
    for (const [m, off] of [
      [mA, -0.08],
      [mB, 0.08]
    ]) {
      for (const [z0, z1] of [
        [-6, -DOOR],
        [DOOR, 6]
      ]) {
        const o = box(0.16, H, z1 - z0, m, x + off, H / 2, (z0 + z1) / 2);
        wallMeshes.push(o);
      }
      wallMeshes.push(box(0.16, H - DOOR_H, DOOR * 2, m, x + off, DOOR_H + (H - DOOR_H) / 2, 0));
    }
    solid(x - 0.16, x + 0.16, -6, -DOOR);
    solid(x - 0.16, x + 0.16, DOOR, 6);
    const frame = std('#3b2416', 0.5);
    // stipiti e architrave arrotondati, con il filo d'ottone all'interno
    for (const z of [-DOOR, DOOR]) {
      rbox(0.42, DOOR_H, 0.09, 0.022, frame, x, DOOR_H / 2, z);
      box(
        0.43,
        DOOR_H - 0.04,
        0.012,
        std('#b8925a', 0.35, 0.7),
        x,
        DOOR_H / 2 - 0.02,
        z - Math.sign(z) * 0.047
      );
    }
    rbox(0.44, 0.12, DOOR * 2 + 0.1, 0.022, frame, x, DOOR_H + 0.02, 0);
  };
  let arcadeFinish = null; // murale della sala giochi: serve anche alla porta segreta
  const room = (x0, x1, floorTex, rep, wallM, ceilC) => {
    floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(rep[0], rep[1]);
    const f = plane(
      x1 - x0,
      12,
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.45, metalness: 0.05 }),
      (x0 + x1) / 2,
      0,
      0,
      0,
      -Math.PI / 2
    );
    f.receiveShadow = true;
    plane(x1 - x0, 12, std(ceilC, 1), (x0 + x1) / 2, H, 0, 0, Math.PI / 2);
    const finish = new THREE.MeshStandardMaterial({
      map: wallFinish(x0 === -7 ? 'atrium' : x0 > 0 ? 'pool' : 'arcade'),
      roughness: 0.84
    });
    if (x0 === -7) {
      // dal lato della sala tavoli la parete è come le altre tre: carta da parati crema coi simboli dei giochi
      // marroncini (luci-calcolate.js; 13 dicembre 2026, il proprietario)
      const tavoli = std('#e3d7bc', 0.92);
      wallX2(x0, -DOOR, -6.15, finish, tavoli);
      wallX2(DOOR, x1, -6.15, finish, tavoli);
      // architrave della porta della sala tavoli: anche lui ferma la telecamera
      architrave2(2 * DOOR, -6.15, wallM, tavoli);
    } else if (x0 === -19) {
      // sala giochi: la porta blindata della Zona operativa (corridor.js) accanto al quadro «INSERT COIN»
      // i pezzi di muro finiscono 2 cm prima del vano: il fianco resta dietro lo stipite (prima coincidevano e
      // facevano i puntini sugli stipiti della Zona e del Lunapark)
      const J = 0.02;
      wallX(x0, ZONE.x - ZONE.door - J, -6.15, finish);
      wallX(ZONE.x + ZONE.door + J, LUNA.x - LUNA.door - J, -6.15, finish);
      wallX(LUNA.x + LUNA.door + J, x1, -6.15, finish);
      wallMeshes.push(box(2 * ZONE.door, H - ZONE.doorH, 0.3, wallM, ZONE.x, (H + ZONE.doorH) / 2, -6.15));
      // e a destra la porta del Lunapark (lunapark-door.js)
      wallMeshes.push(box(2 * LUNA.door, H - LUNA.doorH, 0.3, finish, LUNA.x, (H + LUNA.doorH) / 2, -6.15));
    } else wallX(x0, x1, -6.15, finish);
    if (x0 === -7) {
      // porte della sala tavoli (nord) e del cinema (sud): stipiti e architrave arrotondati che attraversano il muro
      const jamb = std('#3b2416', 0.5);
      for (const [hw, zz] of [
        [DOOR, -6.15],
        [1.65, 6.15]
      ]) {
        for (const sx of [-1, 1]) rbox(0.1, DOOR_H, 0.38, 0.02, jamb, sx * (hw + 0.03), DOOR_H / 2, zz);
        rbox(hw * 2 + 0.16, 0.1, 0.38, 0.02, jamb, 0, DOOR_H + 0.03, zz);
      }
    }
    if (x0 === -7) {
      wallX2(-7, -1.65, 6.15, finish, finish);
      wallX2(1.65, 7, 6.15, finish, finish);
      architrave2(3.3, 6.15, wallM, wallM);
    } else if (x0 === -19) {
      // sala giochi, parete sud: dopo il muretto di Binotto Simulator la porta segreta della sala sicurezza
      // (security-room.js); i due pezzi e la porta hanno il murale continuo, così da fuori non si vede niente
      arcadeFinish = finish;
      for (const [a, b] of [
        [x0, SEC.x - SEC.door],
        [SEC.x + SEC.door, x1]
      ]) {
        wallX(a, b, 6.15, finish);
        wallUV(wallMeshes.at(-1).geometry, (a + b) / 2, x0, x1);
      }
    } else wallX(x0, x1, 6.15, finish);
    // zoccolo, boiserie, battisedia e cornice sotto il soffitto: trimWall più sotto, per tutte le stanze
  };

  // ---------- rifiniture delle pareti: stile «Circolo italiano anni '60» (docs/finiture-lobby.md) ----------
  // Lungo ogni parete, saltando le porte: zoccoletto, parte bassa (boiserie di noce, velluto nel cinema, una riga di
  // neon nella sala giochi), battisedia e cornice sotto il soffitto. I pezzi con lo stesso materiale si uniscono alla
  // fine in un solo oggetto (mergeTrim): poche cose da disegnare anche sul telefono.
  const trimGeo = new Map(),
    trimMeshes = new Map(),
    boiserie = [];
  // pannello di boiserie, rastrelliera delle stecche e applique (blender/arredi_lobby.blend → models/finiture.glb)
  const finishKit = new Promise(done =>
    nuovoCaricatore().load(
      new URL('models/finiture.glb', import.meta.url).href,
      g => done(g.scene),
      undefined,
      () => done(null)
    )
  );
  // un pezzo di finishKit appoggiato a una parete: x, y, z sul muro, angle dove guarda; standIn sparisce quando arriva
  const finishPiece = (name, x, y, z, angle, standIn = []) =>
    finishKit.then(kit => {
      const src = kit?.getObjectByName(name);
      if (!src) return;
      const o = src.clone();
      o.position.set(x, y, z);
      o.rotation.y = angle;
      o.traverse(m => {
        if (m.isMesh && m.material.name === 'ap_vetro') m.material = glow('#ffd2a0', 1.28);
      });
      scene.add(o);
      for (const s of standIn) s.parent?.remove(s);
    });
  const trimPiece = (m, sx, sy, sz, x, y, z) => {
    const g = new THREE.BoxGeometry(sx, sy, sz);
    g.translate(x, y, z);
    if (!trimGeo.has(m)) trimGeo.set(m, []);
    trimGeo.get(m).push(g);
  };
  // axis 'x': parete lungo x, con la faccia verso la stanza a z = face; 'z': parete lungo z, faccia a x = face.
  // n: verso la stanza (+1 o -1). gaps: porte, come [centro, mezza larghezza].
  // coperti: come gaps, ma solo per la parte bassa (boiserie, montanti, battisedia): zoccolo e cornice continuano
  // (la rastrelliera delle stecche del biliardo è aperta dietro e lasciava vedere battisedia e pannelli)
  const trimWall = (T, axis, a, b, face, n, gaps = [], coperti = []) => {
    const taglia = (lista, buchi) => {
      for (const [c, w] of buchi)
        lista = lista.flatMap(([s, e]) =>
          c + w <= s || c - w >= e
            ? [[s, e]]
            : [
                [s, c - w],
                [c + w, e]
              ].filter(([p, q]) => q - p > 0.05)
        );
      return lista;
    };
    const cuts = taglia([[a, b]], gaps);
    if (coperti.length && !T.neon) {
      // prima zoccolo e cornice per tutta la parete, poi il resto saltando i pezzi coperti
      trimWall({ ...T, soloBordi: true }, axis, a, b, face, n, gaps);
      return trimWall({ ...T, senzaBordi: true }, axis, a, b, face, n, [...gaps, ...coperti]);
    }
    // T.base: dove parte la parete (nel cinema il pavimento davanti è più in basso della Lobby)
    const base = T.base ?? 0;
    const put = (m, len, h, depth, y, at, out) =>
      axis === 'x'
        ? trimPiece(m, len, h, depth, at, y + base, face + n * out)
        : trimPiece(m, depth, h, len, face + n * out, y + base, at);
    for (const [s, e] of cuts) {
      const len = e - s,
        mid = (s + e) / 2,
        low = (T.railH - 0.14) / 2 + 0.14;
      // i pezzi lunghi: negli angoli quelli delle pareti lungo z si fermano dove comincia il pezzo dell'altra parete
      // (prima entravano uno nell'altro e, con le luci calcolate, la parte nascosta tremolava nera; 13 dicembre 2026)
      const lungo = (m, h, depth, y, out) => {
        const p = axis === 'z' && s === a ? depth : 0,
          q = axis === 'z' && e === b ? depth : 0;
        put(m, len - p - q, h, depth, y, mid + (p - q) / 2, out);
      };
      if (!T.senzaBordi) {
        lungo(T.skirt, 0.14, 0.035, 0.07, 0.0175);
        lungo(T.crown, 0.1, 0.07, (T.top ?? H) - base - 0.05, 0.035);
      }
      if (T.soloBordi) continue;
      if (T.neon) {
        lungo(T.neon, 0.035, 0.02, T.railH, 0.01);
        continue;
      }
      lungo(T.lower, T.railH - 0.14, 0.02, low, 0.01);
      lungo(T.rail, 0.05, 0.045, T.railH, 0.0225);
      // montanti della boiserie: un riquadro ogni 0,9 m circa
      const panels = Math.max(1, Math.round(len / 0.9));
      for (let k = 0; k <= panels; k++)
        put(T.lower, 0.045, T.railH - 0.2, 0.03, low, s + (len * k) / panels, 0.02);
      // pannelli di Blender (boiserie_pannello) al posto di questi, quando arrivano: uno per riquadro
      if (T.wood)
        for (let k = 0; k < panels; k++)
          boiserie.push({
            axis,
            face,
            n,
            at: s + (len * (k + 0.5)) / panels,
            w: len / panels,
            h: T.railH - 0.14,
            color: T.wood,
            flat: T.lower
          });
      // lucine di cortesia nello zoccolo (cinema)
      if (T.lights)
        for (let p = s + 0.6; p < e - 0.3; p += 1.2) put(T.lights, 0.06, 0.03, 0.012, 0.1, p, 0.04);
    }
  };
  return {
    std,
    glow,
    rbox,
    box,
    frameFor,
    solid,
    plane,
    wallSide,
    wallX,
    wallZ,
    wallZ2,
    doorWall,
    room,
    trimGeo,
    trimMeshes,
    boiserie,
    finishKit,
    finishPiece,
    trimPiece,
    trimWall,
    // murale della sala giochi: lo decide room(), serve alla porta segreta
    get arcadeFinish() {
      return arcadeFinish;
    }
  };
}
