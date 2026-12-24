import { BOARD, H } from './costanti.js?v=92ebdb680b';
import { nuovoCaricatore } from '../caricatore-3d.js?v=a3ec3054ef';
import { createTableLive } from './table-live.js?v=df2df46159';
import { canvasTex } from './textures.js?v=0545bdbd8d';
import { CARD_LAYOUTS, cardParts, buildCardTable } from './table-cards.js?v=a3515bbfe4';
import * as THREE from 'three';
import { buildScarabeoTable, SCARABEO_LAYOUT } from './table-scarabeo.js?v=f4a851f251';
import { buildNavaleTable, NAVALE_LAYOUT } from './table-navale.js?v=d3cd66386e';
import { buildChessTable, CHESS_LAYOUT, buildDamaTable, DAMA_LAYOUT } from './table-scacchi.js?v=7ecc7d5df1';
import { buildRisikoTable } from './table-risiko.js?v=5c76ddd7be';
import { creaLuciCalcolate } from './luci-calcolate.js?v=865c4c5040';

export function buildCardRoom(kit) {
  const {
    app,
    avail,
    box,
    brassTrim,
    chairLeather,
    contact,
    darkWood,
    finishPiece,
    groundTint,
    opal,
    plane,
    scene,
    solid,
    spots,
    walnut
  } = kit;
  // applique d'ottone sulle pareti laterali, a metà sala
  finishPiece('applique', -7.0, 2.05, -12.2, Math.PI / 2);
  finishPiece('applique', 7.0, 2.05, -12.2, -Math.PI / 2);
  for (const x of [-4, 0, 4]) {
    box(0.025, 0.23, 0.025, brassTrim, x, H - 0.115, -12.1);
    box(1.6, 0.09, 0.18, opal, x, H - 0.27, -12.1);
  }
  const tabletop = (key, title) =>
    canvasTex(512, 384, (g, w, h) => {
      g.fillStyle = '#255348';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#e1c995';
      g.textAlign = 'center';
      g.font = 'bold 26px Georgia';
      if (title !== 'Risiko') g.fillText(title, w / 2, 360); // Risiko ha già il nome sul tabellone
      // sul panno solo il nome del gioco: su ogni tavolo ci sono i pezzi veri (modelli di Blender, più sotto)
    });
  // rettangolo w × h con gli angoli tondi di raggio r, centrato
  const tondo = (w, h, r) => {
    const s = new THREE.Shape(),
      a = w / 2,
      b = h / 2;
    s.moveTo(-a + r, -b);
    s.lineTo(a - r, -b);
    s.absarc(a - r, -b + r, r, -Math.PI / 2, 0);
    s.lineTo(a, b - r);
    s.absarc(a - r, b - r, r, 0, Math.PI / 2);
    s.lineTo(-a + r, b);
    s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI);
    s.lineTo(-a, -b + r);
    s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5);
    return s;
  };
  // il panno steso, con la scritta come prima (coordinate dell'immagine da 0 a 1 su tutto il rettangolo)
  const pannoTondo = (w, h, r) => {
    const g = new THREE.ShapeGeometry(tondo(w, h, r), 8);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / w + 0.5, uv.getY(i) / h + 0.5);
    g.rotateX(-Math.PI / 2);
    return g;
  };
  // tavoli e sedie moderni di Blender (blender/sala_tavoli.blend → models/sala_tavoli.glb), più sotto: queste liste
  // dicono dove vanno; i blocchi di prima (cardStandIns) restano finché il modello non arriva
  const cardTables = [],
    cardChairs = [],
    cardStandIns = [];
  let connectFour = null; // [x, z] del tavolo di Forza 4, se c'è
  const cardGames = []; // [gioco, x, z] dei tavoli di carte
  let wordTable = null; // [x, z] del tavolo di Scarabeo, se c'è
  let navalTable = null; // [x, z] del tavolo di Battaglia navale, se c'è
  let chessTable = null,
    damaTable = null; // [x, z] dei tavoli di Scacchi e Dama, se ci sono
  let risikoTable = null; // [x, z] del tavolo di Risiko, se c'è
  BOARD.forEach(([key, title], i) => {
    if (!avail.has(key)) return;
    // tre file da tre e, in fondo sotto la locandina, Risiko da solo al centro (24 dicembre 2026: per fargli posto le
    // file sono passate da 3,55 a 2,8 m l'una dall'altra; tra un tavolo e l'altro si cammina in 1,36 m)
    const x = key === 'risiko' ? 0 : ((i % 3) - 1) * 4.1,
      z = -8 - Math.floor(i / 3) * 2.8;
    groundTint(x, z, 2.75, 2.35, contact);
    cardStandIns.push(box(0.48, 0.63, 0.48, darkWood, x, 0.34, z), box(1.98, 0.13, 1.4, walnut, x, 0.74, z));
    cardTables.push([x, z, 0]);
    if (key === 'forza-4') connectFour = [x, z];
    if (CARD_LAYOUTS[key]) cardGames.push([key, x, z]);
    if (key === 'scarabeo') wordTable = [x, z];
    if (key === 'battaglia-navale') navalTable = [x, z];
    if (key === 'checkmate') chessTable = [x, z];
    if (key === 'dama-italiana') damaTable = [x, z];
    if (key === 'risiko') risikoTable = [x, z];
    // filo d'ottone e panno con gli angoli tondi come il piano del tavolo (raggio 12 cm): prima erano rettangoli e
    // negli angoli sbordavano (13 dicembre 2026, il proprietario)
    const filo = new THREE.Mesh(
      new THREE.ExtrudeGeometry(tondo(1.91, 1.33, 0.1), {
        depth: 0.022,
        bevelEnabled: false,
        curveSegments: 8
      }),
      brassTrim
    );
    filo.geometry.rotateX(-Math.PI / 2);
    filo.position.set(x, 0.805, z);
    scene.add(filo);
    const panno = new THREE.Mesh(
      pannoTondo(1.84, 1.27, 0.07),
      new THREE.MeshStandardMaterial({ map: tabletop(key, title), roughness: 0.86 })
    );
    panno.position.set(x, 0.834, z);
    scene.add(panno);
    for (const side of [-1, 1]) {
      cardStandIns.push(
        box(0.46, 0.39, 0.4, walnut, x + side * 1.24, 0.2, z),
        box(0.52, 0.09, 0.49, chairLeather, x + side * 1.24, 0.44, z),
        box(0.07, 0.39, 0.49, chairLeather, x + side * 1.47, 0.63, z)
      );
      cardChairs.push([x + side * 1.24, z, (-side * Math.PI) / 2]); // la sedia guarda il tavolo
      spots.push({
        x: x + side * 1.24,
        z: z + 0.62,
        hx: 0.2,
        hz: 0.12,
        pad: 0.5,
        label: 'Siediti',
        where: 'Sala tavoli',
        seat: true,
        px: x + side * 1.24,
        pz: z,
        yaw: (side * Math.PI) / 2
      });
    }
    solid(x - 1.51, x + 1.51, z - 0.72, z + 0.72);
    spots.push({
      x,
      z,
      hx: 1.5,
      hz: 0.72,
      pad: 0.81,
      label: title,
      key,
      where: 'Sala tavoli',
      act: () => app.open(key)
    });
  });
  // tavolo su colonna centrale e sedia a guscio girevole: tutti a istanze, un oggetto per materiale (pochi da disegnare)
  nuovoCaricatore().load(new URL('models/sala_tavoli.glb', import.meta.url).href, gltf => {
    gltf.scene.updateMatrixWorld(true);
    const up = new THREE.Vector3(0, 1, 0),
      one = new THREE.Vector3(1, 1, 1),
      q = new THREE.Quaternion(),
      m = new THREE.Matrix4();
    const place = (name, list) => {
      const src = gltf.scene.getObjectByName(name);
      if (!src || !list.length) return;
      src.traverse(o => {
        if (!o.isMesh) return;
        const set = new THREE.InstancedMesh(o.geometry, o.material, list.length);
        list.forEach(([x, z, a], i) =>
          set.setMatrixAt(
            i,
            m.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(up, a), one).multiply(o.matrixWorld)
          )
        );
        set.castShadow = true;
        set.receiveShadow = true;
        set.userData.ombra = true; // tavoli e sedie: fanno ombra nel calcolo delle luci (scripts/sale-luci.mjs)
        scene.add(set);
      });
    };
    place('tavolo_carte', cardTables);
    place('sedia_carte', cardChairs);
    for (const o of cardStandIns) scene.remove(o);
  });
  // Forza 4 sul suo tavolo (blender/forza4.blend → models/forza4.glb): la griglia in piedi al centro, di taglio, così
  // ognuno dei due giocatori la vede dal suo lato; i gettoni della partita nei fori e quelli di riserva nel vassoio
  // davanti a ciascuno (rossi a sinistra, gialli a destra). Nella griglia la partita vera (table-live.js): la tua, se
  // no quella con l'ultima mossa; senza partite la griglia è vuota. Un solo oggetto: 12 di riserva, poi fino a 42.
  // i pezzi dei giochi sui tavoli cambiano con le partite: luci del gioco, niente luci calcolate (luci-calcolate.js)
  const metti = o => {
    o.userData.mobile = true;
    scene.add(o);
  };
  let connectFourBoard = null,
    paintConnectFour = () => {};
  if (connectFour)
    nuovoCaricatore().load(new URL('models/forza4.glb', import.meta.url).href, gltf => {
      const [tx, tz] = connectFour,
        top = 0.834,
        P = 0.06,
        ROW0 = 0.079; // passo dei fori e centro della riga più bassa (forza4.blend)
      const grid = gltf.scene.getObjectByName('f4_griglia'),
        disc = gltf.scene.getObjectByName('f4_gettone'),
        tray = gltf.scene.getObjectByName('f4_vassoio');
      if (grid) {
        const g = grid.clone();
        g.position.set(tx, top, tz);
        g.rotation.y = Math.PI / 2;
        g.traverse(o => {
          if (o.isMesh) o.castShadow = true;
        });
        metti(g);
      }
      for (const side of [-1, 1])
        if (tray) {
          const t = tray.clone();
          t.position.set(tx + side * 0.62, top, tz);
          metti(t);
        }
      const discMesh = disc?.isMesh ? disc : disc?.children.find(o => o.isMesh);
      if (!discMesh) return;
      const COLORS = [new THREE.Color('#d9372f'), new THREE.Color('#f2c230')]; // Rosso (giocatore 0), Giallo (giocatore 1)
      const SPARE = 12,
        set = new THREE.InstancedMesh(discMesh.geometry, discMesh.material, SPARE + 42);
      const m = new THREE.Matrix4(),
        q = new THREE.Quaternion(),
        one = new THREE.Vector3(1, 1, 1);
      // nel vassoio: distesi, in fila
      q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
      for (let i = 0; i < SPARE; i++) {
        const side = i < 6 ? -1 : 1;
        set.setMatrixAt(
          i,
          m.compose(new THREE.Vector3(tx + side * 0.62, top + 0.012, tz - 0.11 + (i % 6) * 0.044), q, one)
        );
        set.setColorAt(i, COLORS[i < 6 ? 0 : 1]);
      }
      // nella griglia: il disco guarda i giocatori (asse lungo x). board: 42 caselle, riga 0 in alto (connect4.js)
      const face = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
      paintConnectFour = board => {
        let n = SPARE;
        (board || []).forEach((who, at) => {
          if (who !== 0 && who !== 1) return;
          const col = at % 7,
            row = 5 - Math.floor(at / 7);
          set.setMatrixAt(
            n,
            m.compose(new THREE.Vector3(tx, top + ROW0 + row * P, tz - (col - 3) * P), face, one)
          );
          set.setColorAt(n, COLORS[who]);
          n++;
        });
        set.count = n;
        set.instanceMatrix.needsUpdate = true;
        if (set.instanceColor) set.instanceColor.needsUpdate = true;
      };
      paintConnectFour(connectFourBoard);
      set.castShadow = true;
      metti(set);
    });
  // collegamento alle partite vere, solo nella sala tavoli o davanti alla sua porta (watch, vicino a frame più sotto)
  const tableLive = createTableLive({
    games: () => app.tables?.() || [],
    player: () => app.me?.()?.player,
    token: () => app.token?.(),
    onState: (game, s) => {
      if (game === 'connect4') {
        connectFourBoard = s?.connect4?.board || null;
        paintConnectFour(connectFourBoard);
      }
    }
  });
  // carte sui tavoli di UNO, Scopa, Briscola e Briscola in cinque (blender/carte.blend → models/carte.glb): le
  // posizioni sono dati in table-cards.js; per tavolo un atlante delle facce e tre oggetti soltanto
  if (cardGames.length)
    nuovoCaricatore().load(new URL('models/carte.glb', import.meta.url).href, gltf => {
      const parts = cardParts(gltf);
      for (const [key, x, z] of cardGames)
        for (const mesh of buildCardTable(parts, CARD_LAYOUTS[key], x, z)) metti(mesh);
    });
  // Scarabeo (blender/scarabeo.blend → models/scarabeo.glb): plancia al centro con le parole, un leggio con le tessere
  // davanti a ciascun giocatore, sacchetto in un angolo; le tessere sono dati in table-scarabeo.js
  if (wordTable)
    nuovoCaricatore().load(new URL('models/scarabeo.glb', import.meta.url).href, gltf => {
      for (const o of buildScarabeoTable(gltf, SCARABEO_LAYOUT, ...wordTable)) metti(o);
    });
  // Battaglia navale (blender/navale.blend → models/navale.glb): una valigetta aperta davanti a ciascun giocatore,
  // blu e rossa, con i coperchi in piedi schiena contro schiena; flotte e colpi sono dati in table-navale.js
  if (navalTable)
    nuovoCaricatore().load(new URL('models/navale.glb', import.meta.url).href, gltf => {
      for (const o of buildNavaleTable(gltf, NAVALE_LAYOUT, ...navalTable)) metti(o);
    });
  // Scacchi e Dama (blender/scacchi.blend → models/scacchi.glb): scacchiera di legno intarsiato, pezzi Staunton e
  // pedine bianche e nere; due partite a metà, come dati in table-scacchi.js. Il Bianco siede a x positivo
  if (chessTable || damaTable)
    nuovoCaricatore().load(new URL('models/scacchi.glb', import.meta.url).href, gltf => {
      if (chessTable) for (const o of buildChessTable(gltf, CHESS_LAYOUT, ...chessTable)) metti(o);
      if (damaTable) for (const o of buildDamaTable(gltf, DAMA_LAYOUT, ...damaTable)) metti(o);
    });
  // Risiko: tabellone, armate, dadi e carte (table-risiko.js). Senza rete il tavolo resta col solo panno
  if (risikoTable)
    buildRisikoTable(...risikoTable).then(
      pezzi => pezzi.forEach(metti),
      () => {}
    );
  // luci calcolate in Blender con Media e Alta (luci-calcolate.js); con la Bassa la sala resta com'era
  creaLuciCalcolate(scene, 'tavoli');
  return { tableLive };
}
