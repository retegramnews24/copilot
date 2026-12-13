// Lobby 3D: un "guscio" facoltativo della Lobby. Si cammina con il proprio personaggio tra
// l'atrio (la lavagna apre Settings, il cartellone apre Giochi), la sala biliardo (vicino a un tavolo "Apri" apre
// il Biliardo, con i tavoli veri del gioco) e la sala arcade (ogni cabinato apre il suo gioco).
// Non rifà nessuna schermata: chiede all'app di aprire quelle che ci sono già, e intanto il mondo 3D si ferma.
import {buildFlipper, FLIPPER_AT, GT_AT} from './flipper3d.js?v=e93902b92e';
import { nuovoCaricatore, preparaDecodificatori } from '../caricatore-3d.js?v=a3ec3054ef';
import {buildBalilla} from './balilla.js?v=8949411c63';
import {playBalillaSound} from './balilla-sounds.js?v=b6a48f4677';
import {helpFor, helpList} from './help.js?v=1e45bf9360';
import {soundAllowed} from '../sound-pref.js?v=b00ce87801';
import {isTouchDevice} from '../touch-device.js?v=5806c563b0';
import * as THREE from 'three';
import {BOARD_WIDTH,BOARD_HEIGHT,CHALKS,ERASER,DEFAULT_SIZE} from '../blackboard/chalk.js?v=4027e504f0';
import {embedYouTube} from '../cinema/youtube.js?v=c237aa9fc5';
import { RoomEnvironment } from '../vendor/three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from '../vendor/three/addons/utils/BufferGeometryUtils.js';
import { Table3D, CLOTHS } from '../biliardo/scene3d.js?v=e437a05d73';
import * as E from '../biliardo/engine.js?v=d0a5b07be1';
import { readAppearance, readLook } from '../appearance.js?v=44261e149e';
import { buildCabinets } from './cabinets.js?v=8bd21d0840';
import { canvasTex, neonText, parquet, wallFinish, tiles, neonGrid, blackboard, gamesPoster, nameTag, blobTex } from './textures.js?v=0545bdbd8d';
import { makeCharacter, animateCharacter, actCharacter, setLook, SPEED, ARM_LEN, EYE_Y } from '../personaggio/personaggio.js?v=000cb33fa4';
import { createCat } from './gatto.js?v=74d13ab1a3';
import { gameTitle } from '../game-info.js?v=a5c9f00cef';
import { roundBoxGeometry } from './shapes.js?v=acaec08552';
import { SCARABEO_LAYOUT, buildScarabeoTable } from './table-scarabeo.js?v=f4a851f251';
import { CARD_LAYOUTS, cardParts, buildCardTable } from './table-cards.js?v=a3515bbfe4';
import { NAVALE_LAYOUT, buildNavaleTable } from './table-navale.js?v=d3cd66386e';
import { CHESS_LAYOUT, DAMA_LAYOUT, buildChessTable, buildDamaTable } from './table-scacchi.js?v=7ecc7d5df1';
import { createTableLive } from './table-live.js?v=df2df46159';
import { createVending, makeHeld, SNACKS, DRINKS } from './vending.js?v=4118ab40e8';
import { vendingSounds } from '../personaggio/suoni-monete.js?v=7d1f169d5c';
import { createPopcorn, makeHeldPopcorn, makeHeldCola } from './popcorn.js?v=cf8524e9a4';
import { createHotdog, makeHeldHotdog } from './hotdog.js?v=4d466d3216';
import { COIN_GAMES as COIN_LIST, INSERT_COIN } from '../coin-games.js?v=52bdb21b55';
import { createCoinChanger, COIN_RATE } from './gettoni.js?v=3cac40c83c';
import { createSlots } from './slot.js?v=5bc86cf13a';
import { drawCinemaSign } from './cinema-sign.js?v=3984411176';
import { buildCorridor, inZone, ZONE } from './corridor.js?v=d11fffe7f8';
import { buildLunaparkDoor, LUNA, inLuna } from './lunapark-door.js?v=cb774dc49b';
import { createCoinSlot } from '../personaggio/gettoniera.js?v=48d47ba852';
import { buildSecurityRoom, SEC, wallUV } from './security-room.js?v=a498de6ad0';
import { H, CINEMA_H, CINEMA_END, CINEMA_DROP, SCREEN_W, SCREEN_H, SCREEN_Y, DOOR, DOOR_H, R, ARCADE, BOARD } from './costanti.js?v=ad27530f7e';
import { collideBoxes } from './urti.js?v=46a6400a12';
import { CSS, HTML } from './stile.js?v=66767f36f6';
import { buildPlancia } from './plancia.js?v=30f0f0f653';
import { quadriNellaLobby } from './quadri-memoria.js?v=ee759b0703';
import { createWalls } from './muri.js?v=f98976c46b';
import { createLights } from './luci.js?v=8f782f369a';
import { applicaGrafica, adattaRisoluzione, toccaDisegnare } from './grafica.js?v=612bf61d9c';
import { creaBagliore } from './bagliore.js?v=113e5d1c58';
import { creaPortali } from './portali.js?v=0a41f2df7a';
import { suonaDemo } from './suoni-demo.js?v=20f332dd24';
import { createStats } from './misure.js?v=c65e35014f';
import { buildBoard } from './bacheca.js?v=73e7d83605';
import { buildAtrium } from './atrio.js?v=68f0d66bb4';
import { buildCardRoom } from './sala-tavoli.js?v=1e164a0ee2';
import { buildBilliardRoom } from './sala-biliardo.js?v=f885d692ca';
import { buildPoster } from './locandina-cinema.js?v=6da9f6b4c1';
import { buildProjector } from './proiezione.js?v=6733dbf921';
import { buildCinemaRoom } from './sala-cinema.js?v=13d04c7ae7';
import { buildFilm } from './film.js?v=d5a71a3a24';
import { buildOlogramma, inSalaGiochi } from './ologramma.js?v=91d0c999cf';
import { buildNotices } from './avvisi.js?v=82c8779215';
import { buildVolumes } from './mixer.js?v=fdba82b7e4';
import { buildMachines } from './macchinette.js?v=fc65b4cf2b';
import { buildWallet } from './portafoglio.js?v=557253b7b9';
import { buildSecretDoor } from './porta-segreta.js?v=32697f6471';
import { buildDoors } from './porte.js?v=5649bf9b1a';
import { buildStools } from './sgabelli.js?v=758262a5db';
import { buildArcade } from './sala-giochi.js?v=b56dac77ed';
import { buildPeers } from './persone.js?v=a445b6c1dd';
import { buildPose } from './posa.js?v=117f6d61ff';
import { buildCat } from './gatta-lobby.js?v=5033dfba5d';
import { buildSeats } from './sedute.js?v=85d8d58a73';
import { buildMovement } from './movimento.js?v=9513011fb1';
import { buildControls } from './comandi.js?v=7e912781d5';
import { misuraImpronta } from './impronta.js?v=a9e76efe48';
import { creaGtCabinato } from './gt-cabinato.js?v=680ee7ad72';
import { creaPannelloLuci } from './pannello-luci.js?v=c9cd763abe';
import { creaLuciCalcolate } from './luci-calcolate.js?v=4dfe2c1701';



// ---------- il mondo ----------
// Per lo spegnimento vero (destroy, Zona operativa): mentre la 3D si costruisce, ogni ascoltatore messo su window o
// document e ogni setInterval vengono annotati, così destroy() li toglie tutti, anche quelli dei moduli dei flipper e
// del balilla. Si annota solo durante la costruzione: lì ci sono tutte queste chiamate.
export function createLobby3D(app) {
  const life = [], every = window.setInterval;
  window.addEventListener = (type, fn, opt) => { life.push(() => window.removeEventListener(type, fn, opt)); EventTarget.prototype.addEventListener.call(window, type, fn, opt); };
  document.addEventListener = (type, fn, opt) => { life.push(() => document.removeEventListener(type, fn, opt)); EventTarget.prototype.addEventListener.call(document, type, fn, opt); };
  window.setInterval = (...args) => { const id = every(...args); life.push(() => clearInterval(id)); return id; };
  try { return buildLobby3D(app, life); }
  finally { delete window.addEventListener; delete document.addEventListener; window.setInterval = every; }
}
function buildLobby3D(app, life) {
  const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
  const el = document.createElement('div');
  el.className = 'l3d'; el.hidden = true;
  el.innerHTML = HTML;
  document.body.append(el);
  const $ = (s) => el.querySelector(s);
  const host = $('.l3d-gl'), actB = $('.l3d-act'), whereEl = $('.l3d-where'), stick = $('.l3d-stick'), knob = stick.firstChild, lookStick = $('.l3d-look'), lookKnob = lookStick.firstChild, topBar = $('.l3d-top');
  const touch = isTouchDevice();
  if (touch) el.classList.add('l3d-touch');
  // la colonna del gioco al centro della Plancia, con l'azione in fondo (plancia.js)
  const dock = document.createElement('div'); dock.className = 'l3d-dock'; el.append(dock);
  stick.hidden = !touch;
  // nero della Zona operativa: sale in fondo al corridoio e copre lo spegnimento della Lobby
  const zoneFade = document.createElement('div');
  zoneFade.style.cssText = 'position:absolute;inset:0;z-index:4;background:#000;opacity:0;pointer-events:none;display:flex;align-items:center;justify-content:center;color:#c9c2b0;font:600 16px/1.3 ui-monospace,monospace;letter-spacing:.08em';
  el.append(zoneFade);
  let zoneArmed = true, zoneLeaving = false, destroyed = false;
  // caricamento: modelli e texture passano tutti dal gestore predefinito di three.js. Lo splash ne mostra
  // l'avanzamento; finito tutto si preparano subito le luci di ogni sala, così aprendo la Lobby non scatta
  const loading = { done: 0, total: 0, idle: false, warm: false };
  THREE.DefaultLoadingManager.onProgress = (_, done, total) => { loading.done = done; loading.total = total; loading.idle = false; };
  THREE.DefaultLoadingManager.onLoad = () => { loading.idle = true; setTimeout(() => Promise.resolve(prepareLights()).finally(() => { loading.warm = true; rememberFiles(); }), 0); };
  // quanti file sono serviti l'ultima volta: il conto («3 di 66») resta fermo dall'inizio, invece di crescere man
  // mano che i file partono (prima la barra tornava indietro e poi si fermava)
  const FILES_KEY = 'binottoland-lobby3d-file';
  let lastFiles = 0;
  try { lastFiles = Number(localStorage.getItem(FILES_KEY)) || 0; } catch {}
  function rememberFiles() {
    if (THREE.DefaultLoadingManager.contati) return; // solo la prima Lobby della pagina: dopo i conti si sommano
    THREE.DefaultLoadingManager.contati = true;
    try { localStorage.setItem(FILES_KEY, String(loading.total)); } catch {}
  }
  // i file partiti e non ancora arrivati: lo splash ne scrive uno (si aggancia una volta sola, anche se la
  // Lobby si ricrea tornando dalla Zona o dal Lunapark)
  const manager = THREE.DefaultLoadingManager;
  if (!manager.inCorso) {
    const inCorso = (manager.inCorso = new Set()), start = manager.itemStart, end = manager.itemEnd;
    manager.itemStart = url => { inCorso.add(url); start(url); };
    manager.itemEnd = url => { inCorso.delete(url); end(url); };
  }
  // nome del file da mostrare: «balilla.glb» da «lobby3d/models/balilla.glb?v=…» (i pezzi interni dei modelli no)
  const fileName = url => (/^(blob|data):/.test(url) ? '' : decodeURIComponent(url.split(/[?#]/)[0].split('/').pop() || ''));
  const dot = document.createElement('div');
  dot.style.cssText = 'position:absolute;left:50%;top:50%;width:3px;height:3px;margin:-1.5px 0 0 -1.5px;border-radius:50%;background:rgba(255,255,255,.4);box-shadow:0 0 1px rgba(0,0,0,.5);pointer-events:none;z-index:3';
  dot.hidden = touch; host.append(dot);

  // la grafica 3D può non partire (telefono vecchio, scheda grafica esclusa, memoria finita): si toglie quello che
  // è già stato aggiunto alla pagina e l'app passa alla Lobby classica (prima restava un pezzo di pagina a ogni tentativo)
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ alpha:true, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { el.remove(); style.remove(); throw Error('grafica 3D non disponibile su questo telefono'); }
  let grafica = applicaGrafica(renderer);
  preparaDecodificatori(renderer);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  host.append(renderer.domElement);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0b0810');
  // un filo di foschia: le sale lontane sfumano e la luce sembra più calda
  scene.fog = new THREE.FogExp2('#120c16', 0.014);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;
  pm.dispose();
  const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 80);
  const portali = creaPortali(scene);
  const bagliore = creaBagliore({ renderer, scene, camera, scalda: () => luci.ripara(), livello: () => grafica, pronti: () => luci.preparataPer() });

  const colliders = [], spots = [], wallMeshes = [], anim = [];
  // attrezzi per costruire, stanze e finiture delle pareti (muri.js)
  const muri = createWalls({ scene, colliders, wallMeshes });
  const { std, glow, rbox, box, frameFor, solid, plane, wallSide, wallX, wallZ, doorWall, room, trimGeo, trimMeshes, boiserie, finishKit, finishPiece, trimPiece, trimWall } = muri;

  // --- luci di base
  scene.add(new THREE.HemisphereLight('#fff4e6', '#1a1020', 0.55));
  const point = (c, i, x, y, z, d = 12) => { const l = new THREE.PointLight(c, i, d, 1.5); l.position.set(x, y, z); scene.add(l); return l; };
  const { contact, gpX, groundTint, shadeMap } = buildAtrium({ app, box, doorWall, finishPiece, frameFor, glow, plane, point, rbox, room, scene, spots, std, wallZ });
  spots.push({ x: gpX, z: -5.6, hx: 0.75, hz: 0.3, pad: 1.1, label: 'Tutti i giochi', where: 'Lobby', act: () => app.openGames() });
  const bacheca = buildBoard({ actB, app, box, camera, contact, el, glow, groundTint, host, plane, rbox, renderer, resetMovement, scene, solid, spots, std });
  const { boardStyle, closeBoard, doorSign, focusBoard, paintBoard } = bacheca;
  buildBilliardRoom({ app, box, contact, finishPiece, glow, groundTint, plane, point, scene, solid, spots, std });

  // Card room beyond the north doorway. Aisles run between all nine tables.
  const avail = new Set(app.games ? app.games() : [...ARCADE,...BOARD].map(a=>a[0]).concat(['cinema-streamer','lavagna-spazio-libero','biliardo','binotto-gt']));
  const walnut=std('#583828',.42), brassTrim=std('#c3a064',.32,.64), chairLeather=std('#773e36',.68);
  const sgabelli = buildStools({ actB, app, bacheca, box, brassTrim, collide, dock, el, launch, scene, spots, std, touch, get active() { return active; }, set active(v) { active = v; }, get cam() { return cam; }, get cinemaFloor() { return cinemaFloor; }, get keys() { return keys; }, get near() { return near; }, set near(v) { near = v; }, get playing() { return playing; }, get pos() { return pos; }, get seating() { return sedute.seating; }, set seating(v) { sedute.seating = v; } });
  const { bounceStool, stepStools, stoolRequest, stoolResult, stools, toggleCarry } = sgabelli;
  const darkWood=std('#2b211d',.55);
  box(2.89,.04,.45,brassTrim,0,.002,-6.16);
  const cardWall=std('#e3d7bc',.92); // crema: carta da parati coi simboli dei giochi (13 dicembre 2026)
  const carpet=tiles(157,23,24);carpet.wrapS=carpet.wrapT=THREE.RepeatWrapping;carpet.repeat.set(3,3);
  plane(14,11.85,new THREE.MeshStandardMaterial({map:carpet,roughness:.96}),0,0,-12.2,0,-Math.PI/2);
  plane(14,12,std('#d0bfa6',1),0,H,-12.2,0,Math.PI/2);
  wallZ(-18.3,-6.13,-7.15,cardWall);wallZ(-18.3,-6.13,7.15,cardWall);
  wallX(-7.3,7.3,-18.28,cardWall);
  point('#ffe0af',16,0,2.95,-11.2,14);
  const opal=glow('#ffe6bc',1.45);
  const { tableLive } = buildCardRoom({ app, avail, box, brassTrim, chairLeather, contact, darkWood, finishPiece, groundTint, opal, plane, scene, solid, spots, walnut });
  // frameName: la cornice di Blender per la stanza (dorata nel biliardo, neon nella sala giochi, ottone altrove)
  // y: altezza del centro (nel biliardo più su: il battisedia è a 1,2 m e la cornice dorata è più grande)
  function poster(x,z,angle,title,subtitle,palette,motif,frameName='cornice_ottone',y=1.92){
    const map=canvasTex(384,512,(g,w,h)=>{
      g.fillStyle=palette[0];g.fillRect(0,0,w,h);g.strokeStyle=palette[1];g.lineWidth=3;g.strokeRect(14,14,w-28,h-28);
      g.save();g.translate(192,210);g.rotate(-.17);
      if(motif==='film'){
        for(const x of [-61,61]){g.fillStyle=palette[1];g.beginPath();g.arc(x,-22,54,0,7);g.fill();for(let i=0;i<5;i++){g.fillStyle=palette[0];g.beginPath();g.arc(x+28*Math.cos(i*1.256),-22+28*Math.sin(i*1.256),9,0,7);g.fill()}}
        g.fillStyle=palette[2];g.fillRect(-90,39,177,66);
      }else if(motif==='cards'){for(let i=0;i<3;i++){g.rotate(.18);g.fillStyle=i%2?palette[2]:palette[1];g.fillRect(-100+i*37,-100,91,151);g.fillStyle=palette[0];g.font='38px Georgia';g.fillText('♦',-84+i*37,-48)}}
      else if(motif==='chalk'){g.strokeStyle=palette[1];g.lineWidth=8;for(let i=0;i<4;i++){g.beginPath();g.moveTo(-102,78-i*28);g.quadraticCurveTo(-30,-125+i*30,105,42-i*29);g.stroke()}}
      else if(motif==='pool'){for(let i=0;i<3;i++){g.beginPath();g.arc(-60+i*54,-43+(i%2)*63,44,0,7);g.fillStyle=[palette[1],palette[2],'#9c4736'][i];g.fill();g.fillStyle='#fff1c9';g.beginPath();g.arc(-73+i*54,-55+(i%2)*63,8,0,7);g.fill()}}
      else {g.strokeStyle=palette[2];g.lineWidth=6;for(let i=0;i<6;i++)g.strokeRect(-95+i*9,-105+i*9,185-i*18,185-i*18)}
      g.restore();g.fillStyle=palette[1];g.textAlign='center';g.font='900 44px Arial';g.fillText(title,192,378,338);g.font='bold 21px monospace';g.fillText(subtitle,192,430,338);
    });
    const frame=box(1.25,1.66,.055,brassTrim,x,y,z);frame.rotation.y=angle;
    frameFor(frameName,frame,x,y,z,angle,.055);
    plane(1.19,1.59,new THREE.MeshBasicMaterial({map}),x+.033*Math.sin(angle),y,z+.033*Math.cos(angle),angle);
    return map;
  }
  poster(0,-18.09,0,'SALA TAVOLI','BINOTTOLAND',['#263e38','#efcf98','#bd6749'],'cards');
  doorSign('Sala tavoli','#f5ce86',0,0).position.set(0,2.92,-5.96);
  let boardRoom=null,boardEpoch=-1,boardSeq=0,nextBoard=0;
  const artwork=canvasTex(576,432,g=>{g.fillStyle='#233f37';g.fillRect(0,0,576,432)});
  const paint=artwork.image.getContext('2d');
  function drawGallery(packet){
    if(!active)return;
    if(boardRoom!==packet.room||boardEpoch!==packet.epoch){
      boardSeq=0;paint.fillStyle='#233f37';paint.fillRect(0,0,576,432);artwork.needsUpdate=true;
    }
    boardRoom=packet.room;boardEpoch=packet.epoch;
    if(!boardRoom){
      paint.fillStyle='#233f37';paint.fillRect(0,0,576,432);
      paint.fillStyle='#ecd7ad';paint.textAlign='center';paint.font='italic 44px Georgia';paint.fillText('Lavagna',288,224);artwork.needsUpdate=true;return;
    }
    paint.save();paint.scale(576/BOARD_WIDTH,432/BOARD_HEIGHT);
    for(const stroke of packet.strokes){
      if(stroke.seq<=boardSeq)continue;
      const color=stroke.color===ERASER?'#233f37':CHALKS[stroke.color]?.[1];
      if(!color||!stroke.points.length)continue;
      paint.strokeStyle=color;paint.lineWidth=(stroke.size||DEFAULT_SIZE)*(stroke.color===ERASER?3:.72);paint.lineCap=paint.lineJoin='round';paint.beginPath();
      const [x,y]=stroke.points[0];paint.moveTo(x,y);paint.lineTo(x+.01,y);
      for(const [px,py] of stroke.points.slice(1))paint.lineTo(px,py);
      paint.stroke();boardSeq=stroke.seq;artwork.needsUpdate=true;
    }
    paint.restore();if(packet.more)nextBoard=0;
  }
  if(avail.has('lavagna-spazio-libero')){
    box(.075,1.52,2.00,brassTrim,6.78,1.75,3.6);
    plane(1.91,1.433,new THREE.MeshBasicMaterial({map:artwork}),6.73,1.75,3.6,-Math.PI/2);
    spots.push({x:6.65,z:3.6,hx:.12,hz:.95,pad:1,label:'Lavagna',act:()=>app.enterGallery?app.enterGallery(boardRoom):app.open('lavagna-spazio-libero')});
  }
  poster(-17.85,-5.95,0,'INSERT COIN','ARCADE CLUB',['#18182e','#8bd9d5','#d16699'],'vector','cornice_neon');
  poster(16.2,5.94,Math.PI,'CARAMBOLA','SALA BILIARDO',['#23433d','#eadaad','#bd8f50'],'pool','cornice_dorata',2.15);
  const salaCinema = buildCinemaRoom({ app, box, brassTrim, darkWood, doorSign, glow, plane, point, scene, solid, spots, std, wallMeshes, get proiezione() { return proiezione; }, get setProjector() { return setProjector; } });
  const { BOOTH_Y, amber, aperture, cinemaFloor, cinemaShade, cinemaSofas, cinemaWall, curtains, dark, doorCurtains, hallLights, screenMesh, standby, washMat } = salaCinema;
  const proiezione = buildProjector({ BOOTH_Y, cinemaShade, cinemaWall, hallLights, host, scene, washMat, get loc() { return loc; }, get locandinaTick() { return locandinaTick; }, get sconceLight() { return salaCinema.sconceLight; }, set sconceLight(v) { salaCinema.sconceLight = v; } });
  const { projection, projectorTick, setProjector, useFilm } = proiezione;
  let previewKey='',hls=null,previewVideo=null,yt=null,disposeYT=null;
  let soundEnabled=true, audioContext=null, mediaNodes=[], audibleZone=false, mixEligible=false, cinemaGain=null;
  function unlockCinemaSound(){
    if(!active)return;
    try{audioContext??=new AudioContext();if(audioContext.state==='suspended')audioContext.resume().then(()=>{if(mixEligible&&previewVideo)cinemaMix(previewVideo)}).catch(()=>{});else if(mixEligible&&previewVideo)cinemaMix(previewVideo)}catch{}
  }
  el.addEventListener('pointerdown',unlockCinemaSound);
  el.addEventListener('pointerup',unlockCinemaSound); // sul telefono l'audio si sblocca solo quando il dito si alza
  window.addEventListener('keydown',unlockCinemaSound);
  const mixer = buildVolumes({ dock, el, touch, unlockCinemaSound });
  const { cinemaVolume, mixPanel, radioVolume, volumeControl } = mixer;
  const { connection, notice } = buildNotices({ el, radioVolume, touch, get active() { return active; }, set active(v) { active = v; } });
  const film = buildFilm({ aperture, app, camera, host, projection, screenMesh, setProjector, standby, useFilm, get active() { return active; }, set active(v) { active = v; }, get audibleZone() { return audibleZone; }, set audibleZone(v) { audibleZone = v; }, get audioContext() { return audioContext; }, set audioContext(v) { audioContext = v; }, get cinemaGain() { return cinemaGain; }, set cinemaGain(v) { cinemaGain = v; }, get disposeYT() { return disposeYT; }, set disposeYT(v) { disposeYT = v; }, get heard() { return mixer.heard; }, set heard(v) { mixer.heard = v; }, get hls() { return hls; }, set hls(v) { hls = v; }, get lastYT() { return mixer.lastYT; }, set lastYT(v) { mixer.lastYT = v; }, get mediaNodes() { return mediaNodes; }, set mediaNodes(v) { mediaNodes = v; }, get mixEligible() { return mixEligible; }, set mixEligible(v) { mixEligible = v; }, get previewKey() { return previewKey; }, set previewKey(v) { previewKey = v; }, get previewVideo() { return previewVideo; }, set previewVideo(v) { previewVideo = v; }, get soundEnabled() { return soundEnabled; }, set soundEnabled(v) { soundEnabled = v; }, get tmp() { return tmp; }, get yt() { return yt; }, set yt(v) { yt = v; } });
  const { alignProjection, cinemaMix, playProjection, quietProjection, syncTransport } = film;
  const { loc, locandina, locandinaTick } = buildPoster({ poster, get filmReadable() { return proiezione.filmReadable; }, set filmReadable(v) { proiezione.filmReadable = v; }, get filmVideo() { return proiezione.filmVideo; }, set filmVideo(v) { proiezione.filmVideo = v; } });
  // Macchinette dell'atrio (docs/macchinetta.md): contro la parete del cinema, a destra della porta, caffè e snack
  // (vending.js, models/macchinetta.glb); nell'angolo, sulla parete della sala giochi, il carrello dei popcorn e della
  // Binotto Cola (popcorn.js, models/popcorn.glb). «Usa (E)»: la visuale va davanti e si toccano i tasti; il prodotto pronto si
  // prende toccandolo. Una persona alla volta: chi la usa lo dice nella posa (use: macchinetta, scelta, ordini, prese),
  // il server la lascia al primo (club-machines.js) e tutti vedono sulla loro macchinetta quello che fa.
  // In mano: lo snack o il cartoccio nella destra («Mangia»), la cola nella sinistra («Bevi»); tutto con la F, prima
  // quello nella destra, poi la cola; seduti al cinema
  // la cola sta nel portabicchiere del bracciolo. Anche questo viaggia nella posa (snack, drink).
  // sulla stessa parete (x -6,84), tra l'applique e la porta, la macchinetta degli hot dog (hotdog.js,
  // models/hotdog.glb): larga 1,15 m, profonda 0,72. Tutte e due girate verso l'atrio (+x); POP e DOG sono i centri.
  const VEND={x:6.19,z:5.22},POP={x:-6.46,z:4.4},DOG={x:-6.45,z:2.3},HELD_SCALE=2.2,CUP_SCALE=1.4; // in mano più grandi del vero: i personaggi sono a blocchi
  let dog=null,dogGltf=null;
  let vend=null,vendGltf=null,pop=null,popGltf=null,vendMode=false,atMachine=null,held=null,heldBites=0,drink=null,drinkSips=0,mySip=9;
  let useN=0,useT=0,useK=''; // alla macchinetta che stai usando: ordini fatti, prodotti presi, ultima scelta
  const vendSound=vendingSounds(()=>soundAllowed()&&audioContext?.state==='running'?audioContext:null);
  const portafoglio = buildWallet({ app, el, notice, vendSound, get atMachine() { return atMachine; }, set atMachine(v) { atMachine = v; }, get machineOf() { return machineOf; }, get slotButtons() { return slotButtons; } });
  const { COIN_GAMES, leagueBox, leagueClose, leaguePrompt, payGame, spend, takeTray, trayAdd, trayOf, walletShow, walletUpdate } = portafoglio;
  const { COIN, COUNTER_THIRD, SLOTS, SLOT_SCALE, cupInHolder, drinkCola, eat, enterMachine, exitVend, heldPose, holderAt, isSlot, machineBusy, machineOf, mouth, peerDrink, peerMachines, peerSnack, seatedCup, slotBet, slotButtons, slotPull, slotZ, toHand } = buildMachines({ CUP_SCALE, DOG, HELD_SCALE, POP, VEND, actB, app, camera, cinemaSofas, dock, el, host, notice, resetMovement, restoreActivityView, scene, solid, spend, spots, stick, takeTray, touch, trayAdd, trayOf, vendSound, walletShow, get atMachine() { return atMachine; }, set atMachine(v) { atMachine = v; }, get audioContext() { return audioContext; }, set audioContext(v) { audioContext = v; }, get coinBox() { return portafoglio.coinBox; }, set coinBox(v) { portafoglio.coinBox = v; }, get dog() { return dog; }, set dog(v) { dog = v; }, get dogGltf() { return dogGltf; }, set dogGltf(v) { dogGltf = v; }, get drink() { return drink; }, set drink(v) { drink = v; }, get drinkSips() { return drinkSips; }, set drinkSips(v) { drinkSips = v; }, get held() { return held; }, set held(v) { held = v; }, get heldBites() { return heldBites; }, set heldBites(v) { heldBites = v; }, get me() { return me; }, get mySip() { return mySip; }, set mySip(v) { mySip = v; }, get near() { return near; }, set near(v) { near = v; }, get peerDt() { return persone.peerDt; }, set peerDt(v) { persone.peerDt = v; }, get peers() { return peers; }, get pop() { return pop; }, set pop(v) { pop = v; }, get popGltf() { return popGltf; }, set popGltf(v) { popGltf = v; }, get pos() { return pos; }, get seating() { return sedute.seating; }, set seating(v) { sedute.seating = v; }, get slotUi() { return portafoglio.slotUi; }, set slotUi(v) { portafoglio.slotUi = v; }, get slotWallet() { return portafoglio.slotWallet; }, set slotWallet(v) { portafoglio.slotWallet = v; }, get slots() { return portafoglio.slots; }, set slots(v) { portafoglio.slots = v; }, get useK() { return useK; }, set useK(v) { useK = v; }, get useN() { return useN; }, set useN(v) { useN = v; }, get useT() { return useT; }, set useT(v) { useT = v; }, get vend() { return vend; }, set vend(v) { vend = v; }, get vendGltf() { return vendGltf; }, set vendGltf(v) { vendGltf = v; }, get vendMode() { return vendMode; }, set vendMode(v) { vendMode = v; }, get wallet() { return portafoglio.wallet; }, set wallet(v) { portafoglio.wallet = v; } });
  // mobile della radio sulla parete della sala tavoli (spostato dal proprietario il 9 dicembre 2026, sala-giochi.blend)
  const counterX=2.576,counterZ=-5.443;
  // il mobile della radio: credenza di noce anni '60 con ante a doghe, gambe affusolate e filo d'ottone
  // (blender/credenza_radio.blend → models/credenza_radio.glb, stile «Circolo»); finché non arriva, la scatola di prima
  const counterStandIn=[box(2.15,.9,1.14,walnut,counterX,.45,counterZ),box(2.29,.09,1.25,brassTrim,counterX,.94,counterZ)];
  nuovoCaricatore().load(new URL('models/credenza_radio.glb',import.meta.url).href,gltf=>{
    const credenza=gltf.scene;credenza.position.set(counterX,0,counterZ);credenza.rotation.y=0; // ante verso la stanza
    credenza.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
    scene.add(credenza);for(const o of counterStandIn)scene.remove(o);
  });
  solid(counterX-1.15,counterX+1.15,counterZ-.63,counterZ+.63);
  // la radio sul mobile, girata di 9 gradi, dove l'ha messa il proprietario; la macchinetta dei gettoni a sinistra
  const receiver=new THREE.Group();receiver.name='radio_bancone';receiver.position.set(3.062,1.00,-5.405);receiver.rotation.y=-.157;scene.add(receiver);
  // radio vintage fatta in Blender (blender/radio.blend → models/radio.glb): cupola in legno, griglia in stoffa,
  // quadrante illuminato, manopole godronate e antenna; finché non arriva, una sagoma semplice
  const radioStandIn=box(.89,.44,.25,walnut,0,.22,0,receiver);
  nuovoCaricatore().load(new URL('models/radio.glb',import.meta.url).href,gltf=>{
    gltf.scene.traverse(o=>{if(o.isMesh&&o.material.name==='rd_dial'){o.material.emissive=new THREE.Color('#ffa040');o.material.emissiveIntensity=1.4;o.material.toneMapped=false}});
    receiver.remove(radioStandIn);receiver.add(gltf.scene);
  });
  spots.push({x:3.062,z:counterZ+.64,hx:.5,hz:.05,pad:.88,label:'Radio del bancone',radio:true,act:()=>app.tune?.()});
  quadriNellaLobby({THREE,nuovoCaricatore,scene,spots,actB,near:()=>near}); // William, Nike e Milky, coi lumini e il cuore
  const ologramma = buildOlogramma({ scene });
  const salaGiochi = buildArcade({ amber, app, avail, box, el, glow, groundTint, mixPanel, notice, plane, point, resetMovement, scene, shadeMap, solid, spots, std, unlockCinemaSound, vendSound, volumeControl, get active() { return active; }, set active(v) { active = v; }, get audioContext() { return audioContext; }, set audioContext(v) { audioContext = v; } });
  const { banks, demoMaterials, motes, pinball, pinballExit, pinballVolume, playing, reducedMotion, setTableVolume, tableFootball, tableVolume, tables } = salaGiochi;
  const porte = buildDoors({ box, colliders, notice, payGame, plane, scene, solid, spots, wallMeshes, wallX, wallZ, get active() { return active; }, set active(v) { active = v; }, get audioContext() { return audioContext; }, set audioContext(v) { audioContext = v; }, get peers() { return peers; }, get pos() { return pos; }, get t() { return t; }, set t(v) { t = v; } });
  const { COIN_SLOT, corridor, lunaButton, lunaDoor, lunaDoorOpen, zoneCoin, zoneDoorOpen, zoneSound, zoneUnlocked } = porte;
  // atrio: luci calcolate in Blender con Media e Alta (luci-calcolate.js), dopo tutto quello che ci sta dentro
  creaLuciCalcolate(scene, 'atrio');
  creaLuciCalcolate(scene, 'giochi'); // sala giochi: come l'atrio
  // ========== rifiniture delle pareti, stanza per stanza (trimWall, stile «Circolo») ==========
  const TRIM = {
    // atrio: crema sopra, boiserie di noce sotto, battisedia d'ottone, cornice avorio
    atrium: { wood: '#5a3a28', lower: std('#5a3a28', 0.5), rail: std('#b8925a', 0.32, 0.7), skirt: std('#2e1d14', 0.55), crown: std('#f2e8d5', 0.7), railH: 1.0 },
    // sala tavoli: verde bottiglia, boiserie di noce, filo d'ottone
    cards: { wood: '#583828', lower: std('#583828', 0.5), rail: std('#c3a064', 0.32, 0.64), skirt: std('#2e1d14', 0.55), crown: std('#5a3a28', 0.5), railH: 1.0 },
    // biliardo: rosso pompeiano, boiserie scura più alta (le stecche ci si appoggiano), oro brunito
    pool: { wood: '#3e2519', lower: std('#3e2519', 0.5), rail: std('#8a6a3a', 0.35, 0.6), skirt: std('#22140d', 0.55), crown: std('#8a6a3a', 0.4, 0.5), railH: 1.2 },
    // sala giochi: niente legno, una riga di neon azzurro a metà parete e lo zoccolo che brilla
    arcade: { neon: glow('#33e1ff', 1.6), skirt: glow('#ff4fd8', 1.3), crown: std('#0b0a18', 0.6), railH: 1.0 },
    // cinema: pannelli in velluto come le poltrone, lucine di cortesia nello zoccolo
    cinema: { lower: dark(std('#6f2033', 0.97)), rail: dark(std('#a5535f', 0.89)), skirt: dark(std('#14161f', 0.8)), crown: dark(std('#14161f', 0.8)), railH: 1.0, lights: glow('#e7b866', 1.4), top: CINEMA_H, base: -CINEMA_DROP }
  };
  // atrio (x -7…7): porte a nord (sala tavoli), a sud (cinema), a est (biliardo) e a ovest (giochi)
  trimWall(TRIM.atrium, 'x', -6.84, 6.84, -6.0, 1, [[0, DOOR]]);
  trimWall(TRIM.atrium, 'x', -6.84, 6.84, 6.0, -1, [[0, 1.65]]);
  trimWall(TRIM.atrium, 'z', -6.0, 6.0, 6.84, -1, [[0, DOOR]]);
  trimWall(TRIM.atrium, 'z', -6.0, 6.0, -6.84, 1, [[0, DOOR]]);
  // sala biliardo (x 7…19)
  trimWall(TRIM.pool, 'x', 7.16, 19, -6.0, 1);
  trimWall(TRIM.pool, 'x', 7.16, 19, 6.0, -1);
  trimWall(TRIM.pool, 'z', -6.0, 6.0, 19.0, -1, [], [[0, .68]]); // dietro la rastrelliera solo zoccolo e cornice
  trimWall(TRIM.pool, 'z', -6.0, 6.0, 7.16, 1, [[0, DOOR]]);
  // sala giochi (x -19…-7)
  trimWall(TRIM.arcade, 'x', -19, -7.16, -6.0, 1, [[ZONE.x, ZONE.door + 0.14], [LUNA.x, LUNA.door + 0.16], [LUNA.button.x, 0.09]]);
  trimWall(TRIM.arcade, 'x', -19, -7.16, 6.0, -1, [[SEC.x, SEC.door]]); // sulla porta segreta lo portano i suoi pezzi
  trimWall(TRIM.arcade, 'z', -6.0, 6.0, -19.0, 1);
  trimWall(TRIM.arcade, 'z', -6.0, 6.0, -7.16, -1, [[0, DOOR]]);
  // sala tavoli (z -18…-6)
  trimWall(TRIM.cards, 'z', -18.13, -6.3, -7.0, 1);
  trimWall(TRIM.cards, 'z', -18.13, -6.3, 7.0, -1);
  trimWall(TRIM.cards, 'x', -7.0, 7.0, -18.13, 1);
  trimWall(TRIM.cards, 'x', -7.0, 7.0, -6.3, -1, [[0, DOOR]]);
  // cinema (z 6…20,5): pareti laterali e quella d'ingresso; la parete dello schermo resta libera
  trimWall(TRIM.cinema, 'z', 6.375, CINEMA_END - 0.15, -7.0, 1);
  trimWall(TRIM.cinema, 'z', 6.375, CINEMA_END - 0.15, 7.0, -1);
  trimWall({ ...TRIM.cinema, base: 0 }, 'x', -7.0, 7.0, 6.375, 1, [[0, 1.65]]); // l'ingresso è in piano
  // un oggetto per materiale
  for (const [m, list] of trimGeo) {
    const mesh = new THREE.Mesh(mergeGeometries(list), m);
    mesh.receiveShadow = true;
    scene.add(mesh);
    trimMeshes.set(m, mesh);
    for (const g of list) g.dispose();
  }
  trimGeo.clear();
  const portaSegreta = buildSecretDoor({ TRIM, app, boiserie, box, colliders, finishKit, muri, scene, solid, spots, trimMeshes, wallMeshes, wallSide });
  const { isAdmin, secRoom } = portaSegreta;
  // ========== il personaggio ==========
  const me = makeCharacter(readLook());
  scene.add(me.root);
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; scene.add(blob);
  let tag = null, tagName = '';
  function shirtName(n){
    // nome stampato sulla schiena della felpa (busto a blocchi: dietro è piatto)
    const cloth=new THREE.PlaneGeometry(.38,.08);cloth.translate(0,1.17,.1145);
    return new THREE.Mesh(cloth,new THREE.MeshBasicMaterial({map:nameTag(n),transparent:true,depthWrite:false}));
  }
  const setTag = () => {
    const n = (app.me && app.me()?.name) || '';
    if (n === tagName) return;
    tagName = n;
    if (tag) { me.root.remove(tag); tag.geometry.dispose(); tag.material.map.dispose(); tag.material.dispose(); }
    tag = null;
    if (!n) return;
    tag=shirtName(n);
    me.root.add(tag);
  };
  // anello che indica cosa si può aprire
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.38, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffcf4a').multiplyScalar(1.6), transparent: true, opacity: 0.85, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.visible = false; scene.add(ring);
  const gattaLobby = buildCat({ app, pinball, salaGiochi, scene, spots, tableFootball, get audioContext() { return audioContext; }, set audioContext(v) { audioContext = v; }, get localPose() { return localPose; }, set localPose(v) { localPose = v; }, get peers() { return peers; }, get pos() { return pos; }, get soundEnabled() { return soundEnabled; }, set soundEnabled(v) { soundEnabled = v; }, get t() { return t; }, set t(v) { t = v; } });
  const { callCat, cat, catTick, petCat } = gattaLobby;
  const pos = { x: 0, z: 1.8 }, cam = { yaw: 0, pitch: 0.42, dist: 4.6 };
  let heading = 0, near = null, last = 0, t = 0, raf = 0, active = false, moving = 0;
  const ray = new THREE.Raycaster(), tmp = new THREE.Vector3(), tgt = new THREE.Vector3();

  function restoreActivityView() {
    if (!activityView) return;
    setFirst(activityView.firstPerson);
    Object.assign(cam, activityView.cam);
    activityView = null;
  }
  function resetMovement() {
    tableFootball.blur();
    crouching = false; guarding = false; // finestra persa (Alt+Tab): nessun tasto resta premuto
    sedute.monitor?.frame.contentWindow.cabinetMonitor?.clear();
    keys.clear();
    jumpHeight = verticalSpeed = moving = 0;
    me.root.position.y = 0;
  }
  // ---------- movimento e collisioni ----------
  // (resta una function: i pezzi la ricevono mentre la Lobby si costruisce, prima di questa riga; il conto è in urti.js)
  function collide(p) { collideBoxes(p, colliders, R); }
  function launch(s,approved=false) {
    if(sgabelli.carrying!==null||sgabelli.requested)return;
    if(s.cat){petCat();return}
    if(s.coinSlot){zoneCoin();return}
    if(s.lunaButton){lunaButton();return}
    // la porta segreta si cambia sul server (la vedono tutti uguale); qui si muove subito, poi arriva lo stato vero
    if(s.secretDoor){if(s.secretDoor==='dentro'||isAdmin()){const open=!secRoom.isOpen();secRoom.setOpen(open);app.secretDoorSend?.(open);zoneSound('button')}return}
    if(s.stool!=null&&!approved){if(!sedute.seating)stoolRequest(s.stool,'sit');return}
    if(document.pointerLockElement&&!s?.balilla&&!s?.seat&&!s?.sit){comandi.selfUnlockAt=performance.now();document.exitPointerLock?.()}
    if(sedute.seating||playing())return;
    saveActivityView();
    if (s.board) { s.act(); return; }
    // gioco occupato da altri (flipper, balilla, cabinati, Pong): non si entra e non si paga (sedute.js, gameBusy)
    {const busy=!(s.pong&&sedute.monitor)&&sedute.gameBusy(s);if(busy){notice('Sta giocando '+busy,'info');return}}
    // giochi a gettone: 1 gettone per sedersi al balilla, per una partita al flipper, per accendere Pong
    if(s.balilla){resetMovement();// il gettone lo scala il server, solo a chi apre la partita (docs/balilla.md)
tableFootball.open(s.team,s.pair);return}
    if(s.pinball){if(!payGame('flipper-'+s.pinball))return;resetMovement();salaGiochi.pinballKind=s.pinball;pinball.open();near=null;return} // al flipper: si gioca dalla barra
    if(s.pong){if(!sedute.monitor&&!payGame('pong'))return;toggleMonitor(s);return}
    if(s.seat){
      // divani dell'atrio e sedie dei tavoli: ci si siede (se il posto è libero), "Alzati" per tornare a camminare
      const taken=(app.peers?.()||[]).some(u=>u.clubPose?.station==='seat'&&Math.abs(u.clubPose.x-s.px)<.15&&Math.abs(u.clubPose.z-s.pz)<.15);
      if(taken)return;
      resetMovement();sedute.returnPoint={...pos};sedute.seating=s;seatActions.hidden=false;enterButton.hidden=true;actB.hidden=true;stick.hidden=true;cam.pitch=.12;
      pos.x=s.px;pos.z=s.pz;heading=s.yaw;cam.yaw=s.yaw;me.root.visible=false;
      return;
    }
    if(s.sit){
      resetMovement();sedute.returnPoint={...pos};sedute.seating=s;seatActions.hidden=false;enterButton.hidden=false;actB.hidden=true;stick.hidden=true;cam.pitch=.03;
      pos.x=s.x;pos.z=s.z;heading=Math.PI;cam.yaw=Math.PI;
      // posto libero sul divano da due: a sinistra se non c'è già qualcuno
      const free=[-.3,.3].find(off=>!(app.peers?.()||[]).some(u=>u.clubPose?.station==='seat'&&Math.abs(u.clubPose.x-(s.x+off))<.12&&Math.abs(u.clubPose.z-s.z)<.3));
      if(free===undefined){stand();return}
      s.side=free;pos.x=s.x+s.side;
      me.root.visible=false;
      return;
    }
    if(s.radio){resetMovement();s.act();return}
    if(s.vend){enterMachine(s.machine);return} // macchinetta: visuale davanti al pannello, la 3D resta aperta
    // cabinati e biliardo: il gettone si paga PRIMA di chiudere la 3D; senza gettoni si resta qui e si vede «INSERT
    // COIN» (prima la 3D si chiudeva lo stesso e si finiva nella Lobby classica senza avviso)
    if(!s.gratis&&!payGame(s.station||s.key))return;
    if(s.station)parked={station:s.station,slot:freeSeat(s)};
    hide();
    s.act();
    // anche Ruggine 89 passa da app.open (margini di Telegram, tasto Indietro, 3D ferma): analisi 10.7
    if (app.launched) app.launched(s);
  }
  // ---------- comandi ----------
  const keys = new Set();
  let firstPerson=false,parked=null,pongAnchor=null,localPose=null,lastPoseKey='',lastPoseSent=0,peerList=null;
  // azioni (solo visive): Ctrl sinistro abbassato, clic sinistro colpo col braccio destro, tasto destro parata
  let crouching=false,guarding=false,punchCount=0,jumpCount=0,hitN=0,lastHit=null,fxNoise=null;
  const peers=new Map(),downArm=new THREE.Vector3(0,-1,0);
  const viewButton=document.createElement('button');
  function setFirst(value){
    // un tondo «👁» nella Plancia (plancia.js); sul computer con la targhetta V
    firstPerson=value;viewButton.textContent=touch?'👁':'👁 (V)';viewButton.setAttribute('aria-label',value?'Vista esterna':'Vista dagli occhi');
    viewButton.setAttribute('aria-pressed',String(value));
  }
  let activityView = null;
  function saveActivityView() {
    activityView ??= { firstPerson, cam: { ...cam } };
  }
  setFirst(false);
  viewButton.onclick=()=>{if(!activityView)setFirst(!firstPerson)};
  const { currentPose, descriptor } = buildPose({ cam, cat, cinemaFloor, heldPose, me, pinball, porte, pos, salaGiochi, stools, tableFootball, get active() { return active; }, set active(v) { active = v; }, get catCalls() { return gattaLobby.catCalls; }, set catCalls(v) { gattaLobby.catCalls = v; }, get catGuide() { return gattaLobby.catGuide; }, set catGuide(v) { gattaLobby.catGuide = v; }, get catPets() { return gattaLobby.catPets; }, set catPets(v) { gattaLobby.catPets = v; }, get crouching() { return crouching; }, set crouching(v) { crouching = v; }, get guarding() { return guarding; }, set guarding(v) { guarding = v; }, get heading() { return heading; }, set heading(v) { heading = v; }, get jumpCount() { return jumpCount; }, set jumpCount(v) { jumpCount = v; }, get lastHit() { return lastHit; }, set lastHit(v) { lastHit = v; }, get monitor() { return sedute.monitor; }, set monitor(v) { sedute.monitor = v; }, get parked() { return parked; }, set parked(v) { parked = v; }, get pongAnchor() { return pongAnchor; }, set pongAnchor(v) { pongAnchor = v; }, get punchCount() { return punchCount; }, set punchCount(v) { punchCount = v; }, get seating() { return sedute.seating; }, set seating(v) { sedute.seating = v; }, get t() { return t; }, set t(v) { t = v; } });
  const persone = buildPeers({ COIN_SLOT, app, bacheca, cat, cinemaFloor, downArm, me, peerDrink, peerJump, peerMachines, peerSnack, peers, playing, porte, pos, scene, shirtName, spots, tableFootball, tables, zoneSound, get active() { return active; }, set active(v) { active = v; }, get audioContext() { return audioContext; }, set audioContext(v) { audioContext = v; }, get catGuide() { return gattaLobby.catGuide; }, set catGuide(v) { gattaLobby.catGuide = v; }, get fxNoise() { return fxNoise; }, set fxNoise(v) { fxNoise = v; }, get heading() { return heading; }, set heading(v) { heading = v; }, get hitN() { return hitN; }, set hitN(v) { hitN = v; }, get lastHit() { return lastHit; }, set lastHit(v) { lastHit = v; }, get peerList() { return peerList; }, set peerList(v) { peerList = v; }, get punchCount() { return punchCount; }, set punchCount(v) { punchCount = v; }, get seating() { return sedute.seating; }, set seating(v) { sedute.seating = v; }, get t() { return t; }, set t(v) { t = v; } });
  const { fxSound, modelPose, placePeers, punch, sitJoints } = persone;
  let jumpHeight = 0, verticalSpeed = 0, lastFoot = 0, jumpPrep = 0;
  // salto: prima le ginocchia si piegano un poco (0,12 s, la spinta) e poi si stacca da terra
  function startJump() {
    if (sedute.seating || jumpHeight !== 0 || verticalSpeed !== 0 || jumpPrep > 0) return;
    jumpPrep = 0.12;
    me.landBend = 0.28;
    jumpCount++; // gli altri lo vedono saltare (peerJump)
  }
  // gli altri che saltano: alla notizia di un salto nuovo il loro personaggio fa lo stesso salto (spinta, volo, atterraggio)
  function peerJump(c){
    const j=c.jumping;if(!j)return;
    if(j.prep>0){j.prep-=persone.peerDt;if(j.prep<=0)j.v=4.1;return}
    j.h=Math.max(0,j.h+j.v*persone.peerDt-.5*13*persone.peerDt*persone.peerDt);j.v-=13*persone.peerDt;
    if(j.h===0&&j.v<0){c.jumping=null;c.landBend=.28;return}
    c.root.position.y+=j.h;
  }
  // Pong sul monitor del cabinato: la partita vinta contro il computer vince il premio in gettoni (docs/gettoni.md)
  addEventListener('message',e=>{if(e.origin===location.origin&&sedute.monitor&&e.source===sedute.monitor.frame.contentWindow&&e.data?.type==='arcade:record')app.record?.(e.data)});
  const comandi = buildControls({ $, actB, app, bacheca, bounceStool, callCat, cam, closeBoard, drinkCola, eat, el, exitVend, hide, host, isSlot, keys, knob, launch, lookKnob, lookStick, pinball, punch, resetMovement, setFirst, slotBet, slotButtons, slotPull, startJump, stick, tableFootball, takeTray, toggleCarry, touch, get active() { return active; }, set active(v) { active = v; }, get activityView() { return activityView; }, set activityView(v) { activityView = v; }, get aimAtMonitor() { return aimAtMonitor; }, get atMachine() { return atMachine; }, set atMachine(v) { atMachine = v; }, get crouching() { return crouching; }, set crouching(v) { crouching = v; }, get drink() { return drink; }, set drink(v) { drink = v; }, get firstPerson() { return firstPerson; }, set firstPerson(v) { firstPerson = v; }, get guarding() { return guarding; }, set guarding(v) { guarding = v; }, get held() { return held; }, set held(v) { held = v; }, get near() { return near; }, set near(v) { near = v; }, get sedute() { return sedute; }, get stand() { return stand; }, get stopMonitor() { return stopMonitor; }, get toggleHelp() { return toggleHelp; }, get vendMode() { return vendMode; }, set vendMode(v) { vendMode = v; } });
  const { drags, joy, locked, lookJoy, moves } = comandi;
  const { slowPhone, step } = buildMovement({ COIN, COIN_GAMES, DOG, HELD_SCALE, POP, SLOTS, SLOT_SCALE, VEND, actB, app, bacheca, banks, blob, cam, camera, cat, cinemaFloor, collide, corridor, cupInHolder, demoMaterials, fxSound, holderAt, isAdmin, isSlot, joy, keys, leagueBox, leagueClose, leaguePrompt, lookJoy, lunaDoor, lunaDoorOpen, machineBusy, machineOf, me, motes, mouth, notice, paintBoard, playing, portaSegreta, portafoglio, porte, pos, ray, reducedMotion, resetMovement, ring, seatedCup, secRoom, sitJoints, slotZ, spots, stick, stools, tgt, tmp, toHand, touch, wallMeshes, whereEl, zoneDoorOpen, zoneFade, zoneUnlocked, get atMachine() { return atMachine; }, set atMachine(v) { atMachine = v; }, get crouching() { return crouching; }, set crouching(v) { crouching = v; }, get dog() { return dog; }, set dog(v) { dog = v; }, get drink() { return drink; }, set drink(v) { drink = v; }, get enterButton() { return enterButton; }, get firstPerson() { return firstPerson; }, set firstPerson(v) { firstPerson = v; }, get guarding() { return guarding; }, set guarding(v) { guarding = v; }, get heading() { return heading; }, set heading(v) { heading = v; }, get held() { return held; }, set held(v) { held = v; }, get jumpHeight() { return jumpHeight; }, set jumpHeight(v) { jumpHeight = v; }, get jumpPrep() { return jumpPrep; }, set jumpPrep(v) { jumpPrep = v; }, get lastFoot() { return lastFoot; }, set lastFoot(v) { lastFoot = v; }, get lightRoom() { return lightRoom; }, get moving() { return moving; }, set moving(v) { moving = v; }, get mySip() { return mySip; }, set mySip(v) { mySip = v; }, get near() { return near; }, set near(v) { near = v; }, get place() { return place; }, get pop() { return pop; }, set pop(v) { pop = v; }, get roomOf() { return roomOf; }, get seatActions() { return seatActions; }, get sedute() { return sedute; }, get standButton() { return standButton; }, get t() { return t; }, set t(v) { t = v; }, get vend() { return vend; }, set vend(v) { vend = v; }, get vendMode() { return vendMode; }, set vendMode(v) { vendMode = v; }, get verticalSpeed() { return verticalSpeed; }, set verticalSpeed(v) { verticalSpeed = v; }, get zoneArmed() { return zoneArmed; }, set zoneArmed(v) { zoneArmed = v; }, get zoneLeaving() { return zoneLeaving; }, set zoneLeaving(v) { zoneLeaving = v; } });
  let lastDraw = 0, frameGap = 0, stillSince = 0, drawnAt = 0;
  // guardia: 3D aperta e visibile ma niente disegnato da 1,5 s: il ciclo riparte
  setInterval(() => { if (active && !document.hidden && !film.asleep && performance.now() - drawnAt > 1500) { cancelAnimationFrame(raf); lastDraw = 0; raf = requestAnimationFrame(frame); } }, 1000);
  // partite vere sui tavoli: solo con la 3D visibile e tu in sala tavoli o davanti alla porta
  setInterval(() => tableLive.watch(active && !document.hidden && !film.asleep && pos.z < -4.5 && pos.x > -7.3), 1000);
  const camWas = new THREE.Vector3(), camLook = new THREE.Quaternion();
  function frame(now) {
    if (!active) return;
    if (lastDraw && !toccaDisegnare(now, frameGap)) { raf = requestAnimationFrame(frame); return; }
    if (lastDraw) adattaRisoluzione(renderer, now - lastDraw, frameGap, now);
    lastDraw = now; drawnAt = performance.now();
    if (!sedute.seating && !playing() && !sedute.monitor && !bacheca.boardOpen) restoreActivityView();
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now; t += dt;
    stepStools(dt);
    step(dt);
    suonaDemo({ demoMaterials, pos, camera, monitor: sedute.monitor, suonoOk: soundAllowed, ac: audioContext, now, t });
    if(sedute.monitor?.texture && now-sedute.monitor.last>=32){sedute.monitor.texture.needsUpdate=true;sedute.monitor.last=now}
    if(!active)return;
    // la tenda si apre anche quando ci passa Birzebugia (scelta del proprietario, analisi Fable G7)
    const catAt=cat.root.visible?cat.root.position:null;
    const opening=Math.max(THREE.MathUtils.clamp(1-Math.hypot(pos.x,pos.z-6.22)/2.4,0,1),catAt?THREE.MathUtils.clamp(1-Math.hypot(catAt.x,catAt.z-6.22)/1.2,0,1):0);
    for(const panel of curtains)panel.scale.x=THREE.MathUtils.lerp(panel.scale.x,1-opening*.67,1-Math.exp(-dt*7));
    for(const d of doorCurtains)for(const p of d.panels)p.scale.x=.33; // tende delle sale sempre aperte (raccolte ai lati)
    const inRange=pos.z>6.15 || (Math.abs(pos.x)<1.65 && Math.hypot(pos.x,pos.z-6.22)<4);
    film.clubInRange=inRange && Math.abs(pos.x)<7 && pos.z<CINEMA_END-.25;film.arcadeInRange=inSalaGiochi(pos);
    const depth=pos.z-6.23;
    const signedDistance=depth>0 && Math.abs(pos.x)<7 ? depth : -Math.hypot(Math.max(0,Math.abs(pos.x)-1.45),Math.min(0,depth));
    const blend=THREE.MathUtils.clamp((signedDistance+1)/2,0,1);
    const target=mixer.cinemaLevel*Math.sin(blend*Math.PI/2);
    mixer.heard=Math.max(target,mixer.cinemaLevel*ologramma.livello(pos));
    window.binottolandClubRadio?.setClubGain?.(blend===1?0:Math.cos(blend*Math.PI/2));
    if(previewVideo){const v=THREE.MathUtils.clamp(mixer.heard,0,1);if(mediaNodes.length&&cinemaGain){cinemaGain.gain.value=v;previewVideo.volume=1}else previewVideo.volume=v}
    const ytLevel=Math.round(mixer.heard*100);
    if(yt&&ytLevel!==mixer.lastYT){yt.setVolume(ytLevel);mixer.lastYT=ytLevel}
    const audible=mixer.heard>.001 || target>.001;
    cinemaVolume.wrap.style.display=depth>0&&Math.abs(pos.x)<7&&previewKey?'flex':'none'; // solo dentro la Sala Cinema
    // volumi solo quando sei dentro (scelta del proprietario): la radio quando la stai scegliendo, il balilla e il
    // flipper mentre ci giochi; passandoci vicino non compaiono
    radioVolume.wrap.style.display=window.binottolandClubRadio?.choosing?.()?'flex':'none';
    if(avail.has('lavagna-spazio-libero')&&t>nextBoard&&Math.abs(pos.x)<7&&Math.abs(pos.z)<6.3){
      nextBoard=t+2;app.gallery?.({room:boardRoom,epoch:boardEpoch,since:boardSeq},drawGallery);
    }
    if(audibleZone!==audible){
      audibleZone=audible;
      if(previewVideo)previewVideo.muted=!(audible&&soundEnabled);
      if(yt){if(audible&&soundEnabled)yt.unMute();else yt.mute()}
    }
    locandina(app.projection?.());playProjection(app.projection?.());
    const insideArcade=pos.x< -7&&Math.abs(pos.z)<6.15;
    const doorDepth=insideArcade?-7-pos.x:-Math.hypot(Math.max(0,pos.x+7),Math.max(0,Math.abs(pos.z)-1.3));
    const mix=THREE.MathUtils.clamp((doorDepth+1)/2,0,1);
    salaGiochi.tableRoomGain=mix*mix*(3-2*mix);
    if(salaGiochi.tableBus)salaGiochi.tableBus.gain.value=salaGiochi.tableLevel*salaGiochi.tableRoomGain;
    tableVolume.wrap.style.display=tableFootball.active&&!pinball.active?'flex':'none'; // al calcio balilla
    pinballVolume.wrap.style.display=pinball.active&&!tableFootball.active?'flex':'none'; // al flipper
    pinballExit.style.display=pinball.active?'':'none';
    // flipper: tabellone, lampadine e display solo se sei in sala giochi lì vicino (o ci stai giocando)
    persone.peerDt=dt;tableFootball.update(camera,dt,salaGiochi.tableRoomGain>0);for(const t of Object.values(tables)){const s=t.stand();t.update(camera,dt,pinball.active||(salaGiochi.tableRoomGain>0&&Math.hypot(pos.x-s.x,pos.z-s.z)<9))}placePeers();
    catTick(dt);
    localPose=currentPose();const poseKey=JSON.stringify(localPose);
    // la posa va al server quando cambia, al massimo 5 volte al secondo (l'ultima arriva sempre)
    const nowMs=performance.now();
    // la posa parte anche quando si muove la gatta (se la guidi tu)
    const fullKey=poseKey+(gattaLobby.catGuide?JSON.stringify(cat.netState()):'');
    if(fullKey!==lastPoseKey&&nowMs-lastPoseSent>=200){lastPoseKey=fullKey;lastPoseSent=nowMs;app.poseChanged?.()}
    if(!localPose||localPose.station==='walk')for(const arm of me.arms){arm.scale.y=1;arm.rotation.y=0}
    const anchor=modelPose(me,localPose);
    me.head.visible=!firstPerson;
    // al calcio balilla il tuo personaggio non copre il tavolo nella tua vista (gli altri lo vedono alle manopole)
    if(!sedute.seating&&!vendMode)me.root.visible=!playing()&&!bacheca.boardOpen;
    // al calcio balilla la telecamera la decide il tavolo (dal tuo lato, o dall'alto sullo stesso telefono)
    if(firstPerson&&!sedute.seating&&!playing()&&!bacheca.boardOpen){
      const yaw=anchor?.yaw??cam.yaw;
      if(!anchor)me.root.rotation.y=yaw;
      const eyeY=anchor?EYE_Y:me.root.position.y+EYE_Y;
      camera.position.set(me.root.position.x-.09*Math.sin(yaw),eyeY,me.root.position.z-.09*Math.cos(yaw));
      if(anchor){
        const target=localPose.station==='balilla'?tableFootball.center:new THREE.Vector3(anchor.x-.55*Math.sin(yaw),1.34,anchor.z-.55*Math.cos(yaw));
        camera.lookAt(target);
      }else camera.lookAt(camera.position.x-Math.sin(yaw),eyeY-Math.tan(cam.pitch),camera.position.z-Math.cos(yaw));
    }
    if(playing()){stick.hidden=true;actB.hidden=true}else if(!sedute.seating){stick.hidden=!touch||bacheca.boardOpen||vendMode;actB.hidden=!near||bacheca.boardOpen}
    moves.hidden=!touch||sedute.seating||playing()||bacheca.boardOpen||!!parked||vendMode; // a una macchinetta niente cerchi, come seduti
    if(!helpPanel.hidden)renderHelp(); // l'elenco segue quello che stai facendo
    el.classList.toggle('l3d-gioca',touch&&playing()); // da telefono al calcio balilla e al flipper la Plancia sparisce
    if(lookStick.hidden!==stick.hidden){lookStick.hidden=stick.hidden;if(stick.hidden){lookJoy.id=null;lookJoy.x=lookJoy.y=0;lookKnob.style.transform=''}}
    if(bacheca.boardOpen)focusBoard();alignProjection();projectorTick(now);gtCab.tick();ologramma.tick(t,proiezione,previewKey);
    portali.passo(camera, false, now);
    bagliore.disegna(grafica);
    if(camWas.distanceToSquared(camera.position)>1e-8||1-Math.abs(camLook.dot(camera.quaternion))>1e-8){camWas.copy(camera.position);camLook.copy(camera.quaternion);stillSince=now}
    const busy=playing()||pinball.active||tableFootball.active||!!sedute.monitor||bacheca.boardOpen||!projection.hidden||joy.id!==null||keys.size>0;
    frameGap=slowPhone||(!busy&&now-stillSince>1500)?1000/30:1000/60;
    countStats(now, drawnAt);
  }
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < h ? 68 : 55;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);

  // ---------- apri, mostra, nascondi ----------
  const sedute = buildSeats({ app, camera, collide, currentPose, dock, el, hide, host, locked, me, pinball, pos, resetMovement, setFirst, sgabelli, stick, stools, tableFootball, touch, get near() { return near; }, set near(v) { near = v; }, get parked() { return parked; }, set parked(v) { parked = v; }, get pongAnchor() { return pongAnchor; }, set pongAnchor(v) { pongAnchor = v; } });
  const { aimAtMonitor, enterButton, freeSeat, helpPanel, renderHelp, seatActions, stand, standButton, stopMonitor, toggleHelp, toggleMonitor } = sedute;
  buildPlancia({ el, touch, dock, actB, topBar, viewButton, mixPanel, helpPanel, toggleHelp });
  // Binotto GT dentro la Lobby: seduti al cabinato, il gioco sullo schermo, chi guarda da vicino (gt-cabinato.js)
  const gtCab = creaGtCabinato({ app, camera, el, me, peers, pos, renderer, sedute, spots, touch, payGame, seatActions });
  function show() {
    if (active) return;
    // niente testo selezionato rimasto da prima (13 dicembre 2026, il proprietario: «passando alla 2D o ai menu trovo
    // sempre tutto selezionato»: i tocchi veloci sui tasti dei fogli selezionavano la pagina)
    window.getSelection?.()?.removeAllRanges();
    restoreActivityView();
    parked=null;playProjection(app.projection?.());syncTransport(true);el.hidden = false; active = true; last = 0;
    classicPage(true);
    app.clubVisibility?.();setTag();
    // trascinare in giù (joystick, pad dei giochi) non deve chiudere o ridurre la mini app di Telegram
    try { const tg = window.Telegram?.WebApp; if (tg?.isVersionAtLeast?.('7.7')) tg.disableVerticalSwipes(); } catch {}
    // l'aspetto può essere cambiato in Settings
    const look = readAppearance();
    setLook(me, readLook());
    grafica = applicaGrafica(renderer, luci, grafica);
    resize();
    lightRoom(roomOf(pos.x, pos.z));
    portali.mostraTutto();
    bagliore.disegna(grafica);
    $('.l3d-load').hidden = true;
    raf = requestAnimationFrame(frame);
    // prepara subito le luci di tutte le sale: entrando per la prima volta in una sala non si blocca
    setTimeout(() => { prepareLights(); }, 1200);
    setTimeout(prepareLights, 1500);
  }
  // la pagina classica sotto la 3D si spegne (inert): con Tab il fuoco resta nella 3D invece di finire su tasti che
  // non si vedono. Solo le schede e le pagine, non i riquadri dei giochi e i dialoghi che si aprono sopra
  function classicPage(off){
    for(const node of document.querySelectorAll('#app-shell>nav.tabs,#app-shell>section.page'))node.inert=off;
  }
  function hide() {
    window.getSelection?.()?.removeAllRanges();
    classicPage(false);toggleHelp(false);
    if (document.pointerLockElement) document.exitPointerLock?.();
    if(sgabelli.carrying!==null||sgabelli.requested)app.stoolSend?.({type:'stool',action:'cancel',id:sgabelli.carrying??sgabelli.requested.id});
    sgabelli.carrying=null;sgabelli.requested=null;closeBoard();
    salaGiochi.tableRoomGain=0;if(salaGiochi.tableBus)salaGiochi.tableBus.gain.value=0;tableFootball.close();if(pinball.active)pinball.close();stand();stopMonitor();mixer.heard=0;
    try { const tg = window.Telegram?.WebApp; if (tg?.isVersionAtLeast?.('7.7')) tg.enableVerticalSwipes(); } catch {}
    active = false;film.clubInRange=false;app.clubStream?.(null);audibleZone=false;app.clubVisibility?.();quietProjection();cancelAnimationFrame(raf);
    resetMovement(); drags.clear(); joy.id = null; joy.x = joy.y = 0; knob.style.transform = '';
    el.hidden = true;
  }
  // Spegnimento vero (in fondo al corridoio della Zona operativa): via tutto, perché il gioco abbia il telefono per
  // sé. Ascoltatori e intervalli (annotati in createLobby3D), collegamenti, film, audio, poi geometrie, materiali e
  // texture e infine la grafica stessa (contesto WebGL perso apposta). Dopo, questa Lobby non si usa più: per
  // tornare app.js ne costruisce una nuova. Restituisce quanta memoria grafica c'era e quanta ne resta.
  function destroy() {
    if (destroyed) return null;
    hide(); destroyed = true; active = false;
    cancelAnimationFrame(raf); tableLive.close(); playProjection(null);
    for (const undo of life.splice(0)) try { undo(); } catch {}
    THREE.DefaultLoadingManager.onProgress = THREE.DefaultLoadingManager.onLoad = () => {};
    const before = { geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures };
    const freeMaterial = m => { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); };
    scene.traverse(o => {
      o.geometry?.dispose();
      for (const m of [].concat(o.material || [])) freeMaterial(m);
      if (o.isInstancedMesh) o.dispose();
    });
    scene.environment?.dispose(); scene.clear();
    const after = { geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures };
    try { audioContext?.close(); } catch {}
    bagliore.libera(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
    el.remove(); style.remove(); boardStyle.remove();
    return { before, after };
  }
  // di ritorno dal gioco: in fondo al corridoio, rivolto verso la sala giochi, con i neon che si riaccendono
  function fromZone() {
    place(ZONE.x, ZONE.end + 0.9, Math.PI, 0.12); heading = Math.PI;
    zoneArmed = false; corridor.wake(t);
  }
  // di ritorno dal Lunapark: in fondo al vialetto, rivolto verso la sala giochi
  function fromLunapark() {
    place(LUNA.x, LUNA.end + 1.2, Math.PI, 0.12); heading = Math.PI;
    porte.lunaArmed = false;
  }
  // app nascosta, o mini app ridotta a icona in Telegram (sleep/wake chiamati da app.js): niente disegno, niente film
  function sleep(){app.clubStream?.(null);quietProjection();playProjection(null);resetMovement();cancelAnimationFrame(raf);last=0}
  function wake(){if(document.hidden||film.asleep)return;playProjection(app.projection?.());syncTransport(true);if(active){cancelAnimationFrame(raf);raf=requestAnimationFrame(frame)}}
  document.addEventListener('visibilitychange', () => { if(document.hidden)sleep();else wake() });
  // addormentata da Telegram ma qualcuno tocca o preme un tasto: chiaramente la mini app è davanti, si riparte
  const rouse = () => { if (film.asleep && !document.hidden) { film.asleep = false; wake(); app.awake?.(); } };
  for (const type of ['pointerdown', 'keydown']) addEventListener(type, rouse, true);
  // Misure (Debug → Misure della Lobby 3D, misure.js)
  const { setStats, countStats } = createStats({ el, renderer, state: () => ({ frameGap, slowPhone, grafica, litRoom: luci.litRoom, roomLights: luci.roomLights }) });
  // place(): sposta il personaggio (per le prove), near(): cosa si può aprire adesso
  const place = (x, z, yaw = cam.yaw, pitch = cam.pitch) => { pos.x = x; pos.z = z; cam.yaw = yaw; cam.pitch = pitch; collide(pos); };
  // luci per stanza (luci.js)
  const luci = createLights({ scene, renderer, camera, isDestroyed: () => destroyed, isShown: () => active, bersaglio: bagliore.bersaglio, attendi: bagliore.attendi });
  const { roomOf, collectLights, lightRoom, prepareLights } = luci;
  // il pannello delle luci: solo l'amministratore su staging (pannello-luci.js)
  creaPannelloLuci({ el, scene, roomOf, pos: () => pos, salaPoker: portaSegreta.salaPoker, isAdmin, sempreAccese: luci.sempreAccese });
  // per lo splash: quanto è caricato, da 0 a 1. Il primo 10% è il codice (lo conta lo splash), poi modelli e
  // texture, le luci di tutte le sale preparate e il film del cinema se ce n'è uno in proiezione (la radio no: il
  // browser la fa suonare solo dopo il primo tocco). next: dove arriva la barra quando il passo in corso finisce
  // (lo splash ci si avvicina piano mentre aspetta, senza mai superarlo)
  function loadingState() {
    // il film non si prepara più durante lo splash: parte quando entri in sala cinema
    const pending = manager.inCorso?.size || 0;
    const total = Math.max(loading.total, loading.done + pending, lastFiles);
    const models = loading.idle ? 1 : total ? Math.min(1, loading.done / total) : 0;
    const modelsNext = loading.idle ? 1 : total ? Math.min(1, (loading.done + Math.max(1, pending)) / total) : 0.1;
    const lights = loading.warm || (loading.idle && !renderer.compileAsync);
    // la preparazione delle sale avanza a pezzi (sale e immagini, luci.js): la barra la segue, così la schermata di
    // caricamento vede che si lavora ancora e aspetta (splash/intro.js)
    const av = luci.avanzamento, lightsPart = lights ? 1 : loading.idle && av.totale ? Math.min(0.99, av.fatti / av.totale) : 0;
    // filmReady, non «film»: «film» è l'oggetto di film.js (un nome uguale qui lo nascondeva e lo splash si
    // fermava al 99% con un film in proiezione; tests/nomi-oscurati.test.mjs)
    const filmReady = !previewKey || film.projectionReady === previewKey;
    const progress = 0.1 + models * 0.7 + lightsPart * 0.12 + (filmReady ? 0.08 : 0);
    // cosa si sta caricando adesso, nello stesso ordine dei pezzi qui sopra
    // next = quanto è caricato più il peso del passo in corso (il film, se pronto, è già contato in progress)
    let step = '', next = 1;
    if (!loading.idle) {
      // il primo partito tra quelli non arrivati: gli ultimi partiti spesso aspettano ancora in coda
      const name = [...(manager.inCorso || [])].map(fileName).find(Boolean);
      step = 'Modelli e immagini 3D' + (total ? ': ' + loading.done + ' di ' + total : '') + (name ? ' · ' + name : '');
      next = progress + (modelsNext - models) * 0.7;
    } else if (!lights) {
      step = 'Preparo le sale' + (av.totale ? ': ' + av.fatti + ' di ' + av.totale : '');
      next = progress + 0.12 * (1 - lightsPart);
    } else if (!filmReady) step = 'Preparo il film del cinema';
    return { progress, next, ready: loading.idle && lights && filmReady, step };
  }
  // impronta della Lobby (impronta.js)
  const impronta = () => misuraImpronta({ scene, spots, colliders, wallMeshes, pos, currentPose, get heading() { return heading; }, set heading(v) { heading = v; } });
  const api = { loading: loadingState, impronta, stoolDisconnected(){sgabelli.carrying=null;sgabelli.requested=null;if(sedute.seating?.stool!=null)stand()}, stoolResult, setTableVolume, syncProjection:()=>playProjection(app.projection?.()), pose:descriptor, balillaState:data=>tableFootball.receive(data),pinballLive:data=>tables[data.table]?.receive(data), lobbyReconnected(){tableFootball.reconnected?.()}, wallet:walletUpdate, leaguePrompt, stats:setStats, notice, connection, sleep(){film.asleep=true;sleep()}, wake(){film.asleep=false;wake()}, show, hide, destroy, fromZone, fromLunapark, place, cat, near: () => near && near.label, where: () => ({ ...pos }), dazed: () => (me.fx?.starsUntil || 0) > t, get active() { return active; }, el };
  el.lobby3d = api;
  return api;
}
