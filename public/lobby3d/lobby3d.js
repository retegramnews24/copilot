// Lobby 3D: un "guscio" facoltativo della Lobby. Si cammina con il proprio personaggio tra
// l'atrio (la lavagna apre Settings, il cartellone apre Giochi), la sala biliardo (vicino a un tavolo "Apri" apre
// il Biliardo, con i tavoli veri del gioco) e la sala arcade (ogni cabinato apre il suo gioco).
// Non rifà nessuna schermata: chiede all'app di aprire quelle che ci sono già, e intanto il mondo 3D si ferma.
import {buildFlipper, FLIPPER_AT, GT_AT} from './flipper3d.js?v=4ee5124e52';
import {buildBalilla} from './balilla.js?v=e38b601ef4';
import {playBalillaSound} from './balilla-sounds.js?v=b6a48f4677';
import {helpFor, helpList} from './help.js?v=1e45bf9360';
import {soundAllowed} from '../sound-pref.js';
import {isTouchDevice} from '../touch-device.js';
import * as THREE from 'three';
import {BOARD_WIDTH,BOARD_HEIGHT,CHALKS,ERASER,DEFAULT_SIZE} from '../blackboard/chalk.js?v=4027e504f0';
import {embedYouTube} from '../cinema/youtube.js?v=c237aa9fc5';
import { RoomEnvironment } from '../vendor/three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from '../vendor/three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from '../vendor/three/addons/utils/BufferGeometryUtils.js';
import { Table3D, CLOTHS } from '../biliardo/scene3d.js?v=5022d34425';
import * as E from '../biliardo/engine.js?v=5d4ddc53d2';
import { readAppearance, readLook } from '../appearance.js?v=784dba932c';
import { buildCabinets } from './cabinets.js?v=11501d3893';
import { canvasTex, neonText, parquet, wallFinish, tiles, neonGrid, blackboard, gamesPoster, nameTag, blobTex } from './textures.js?v=0545bdbd8d';
import { makeCharacter, animateCharacter, actCharacter, setLook, SPEED, ARM_LEN, EYE_Y } from './character.js?v=a5078a2ed5';
import { createCat } from './gatto.js?v=023a5144b4';
import { gameTitle } from '../game-info.js?v=73bc3b30d6';
import { roundBoxGeometry } from './shapes.js?v=acaec08552';
import { SCARABEO_LAYOUT, buildScarabeoTable } from './table-scarabeo.js?v=ea7100a3a8';
import { CARD_LAYOUTS, cardParts, buildCardTable } from './table-cards.js?v=e5eb1ca41c';
import { NAVALE_LAYOUT, buildNavaleTable } from './table-navale.js?v=d3cd66386e';
import { CHESS_LAYOUT, DAMA_LAYOUT, buildChessTable, buildDamaTable } from './table-scacchi.js?v=7ecc7d5df1';
import { createTableLive } from './table-live.js?v=df2df46159';
import { createVending, makeHeld, vendingSounds, SNACKS, DRINKS } from './vending.js?v=80b5305961';
import { createPopcorn, makeHeldPopcorn, makeHeldCola } from './popcorn.js?v=6d7cb70a80';
import { createHotdog, makeHeldHotdog } from './hotdog.js?v=9f2b0aba6a';
import { COIN_GAMES as COIN_LIST, INSERT_COIN } from '../coin-games.js?v=4614cc3253';
import { createCoinChanger, COIN_RATE } from './gettoni.js?v=84a976be52';
import { createSlots } from './slot.js?v=205922c3b1';
import { drawCinemaSign } from './cinema-sign.js?v=3984411176';
import { buildCorridor, inZone, ZONE } from './corridor.js?v=d11fffe7f8';
import { buildLunaparkDoor, LUNA, inLuna } from './lunapark-door.js?v=cb774dc49b';
import { createCoinSlot } from './coin-slot.js?v=bfa041cf8b';
import { buildSecurityRoom, inSecurity, SEC, wallUV } from './security-room.js?v=663a859e8b';
import { H, CINEMA_H, CINEMA_END, CINEMA_DROP, SCREEN_W, SCREEN_H, SCREEN_Y, DOOR, DOOR_H, R, ARCADE, BOARD } from './costanti.js?v=9eac5b01a5';
import { CSS } from './stile.js?v=f5efaac727';
import { createWalls } from './muri.js?v=48463ab617';
import { createLights } from './luci.js?v=f201f0009a';
import { createStats } from './misure.js?v=216550c266';
import { buildBoard } from './bacheca.js?v=1b14859119';
import { buildAtrium } from './atrio.js?v=b5aa12878e';
import { buildCardRoom } from './sala-tavoli.js?v=93c8aee343';
import { buildBilliardRoom } from './sala-biliardo.js?v=5d8f6d1326';
import { buildPoster } from './locandina-cinema.js?v=ce53d2af94';
import { buildProjector } from './proiezione.js?v=7aa2ba074a';
import { buildCinemaRoom } from './sala-cinema.js?v=f3aba84778';
import { buildFilm } from './film.js?v=f286a46cd6';
import { buildNotices } from './avvisi.js?v=bcc821be27';
import { buildVolumes } from './mixer.js?v=6801af3060';
import { buildMachines } from './macchinette.js?v=7694cb09ae';
import { buildWallet } from './portafoglio.js?v=b0c3f0eb41';
import { buildSecretDoor } from './porta-segreta.js?v=7dbe48603e';
import { buildDoors } from './porte.js?v=136e76e3f3';
import { buildStools } from './sgabelli.js?v=238a8b4ec0';
import { buildArcade } from './sala-giochi.js?v=61cb9cdd21';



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
  el.innerHTML = `<div class="l3d-gl"></div><div class="l3d-load">Carico la Lobby 3D…</div>
<div class="l3d-top"><button class="l3d-exit" aria-label="Torna alla Lobby classica">✕ Lobby classica</button><span class="l3d-where">Lobby</span></div>
<button class="l3d-act" hidden></button><div class="l3d-stick" hidden><i></i></div><div class="l3d-stick l3d-look" hidden><i></i></div>`;
  document.body.append(el);
  const $ = (s) => el.querySelector(s);
  const host = $('.l3d-gl'), actB = $('.l3d-act'), whereEl = $('.l3d-where'), stick = $('.l3d-stick'), knob = stick.firstChild, lookStick = $('.l3d-look'), lookKnob = lookStick.firstChild, topBar = $('.l3d-top');
  const touch = isTouchDevice();
  if (touch) el.classList.add('l3d-touch');
  // telefono: colonna dei tasti in basso a sinistra sopra il joystick (dall'alto: volumi, sgabello, seduto, azione)
  const dock = document.createElement('div'); dock.className = 'l3d-dock';
  if (touch) { el.append(dock); dock.append(actB); }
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
  THREE.DefaultLoadingManager.onLoad = () => { loading.idle = true; setTimeout(() => Promise.resolve(prepareLights()).finally(() => { loading.warm = true; }), 0); };
  const dot = document.createElement('div');
  dot.style.cssText = 'position:absolute;left:50%;top:50%;width:3px;height:3px;margin:-1.5px 0 0 -1.5px;border-radius:50%;background:rgba(255,255,255,.4);box-shadow:0 0 1px rgba(0,0,0,.5);pointer-events:none;z-index:3';
  dot.hidden = touch; host.append(dot);

  // la grafica 3D può non partire (telefono vecchio, scheda grafica esclusa, memoria finita): si toglie quello che
  // è già stato aggiunto alla pagina e l'app passa alla Lobby classica (prima restava un pezzo di pagina a ogni tentativo)
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ alpha:true, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { el.remove(); style.remove(); throw Error('grafica 3D non disponibile su questo telefono'); }
  const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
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
  const { boardStyle, closeBoard, doorSign, focusBoard, paintBoard } = buildBilliardRoom({ app, bacheca, box, contact, finishPiece, glow, groundTint, plane, point, scene, solid, spots, std });

  // Card room beyond the north doorway. Aisles run between all nine tables.
  const avail = new Set(app.games ? app.games() : [...ARCADE,...BOARD].map(a=>a[0]).concat(['cinema-streamer','lavagna-spazio-libero','biliardo']));
  const walnut=std('#583828',.42), brassTrim=std('#c3a064',.32,.64), chairLeather=std('#773e36',.68);
  const sgabelli = buildStools({ actB, app, bacheca, box, brassTrim, collide, dock, el, launch, scene, spots, std, touch, get active() { return active; }, set active(v) { active = v; }, get cam() { return cam; }, get cinemaFloor() { return cinemaFloor; }, get keys() { return keys; }, get near() { return near; }, set near(v) { near = v; }, get playing() { return playing; }, get pos() { return pos; }, get seating() { return seating; }, set seating(v) { seating = v; } });
  const { bounceStool, stepStools, stoolRequest, stoolResult, stools, toggleCarry } = sgabelli;
  const darkWood=std('#2b211d',.55);
  box(2.89,.04,.45,brassTrim,0,.002,-6.16);
  const cardWall=std('#2f4a3a',.92); // verde bottiglia, come il panno dei tavoli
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
  const VEND={x:6.15,z:5.22},POP={x:-6.46,z:4.4},DOG={x:-6.45,z:2.3},HELD_SCALE=2.2,CUP_SCALE=1.4; // in mano più grandi del vero: i personaggi sono a blocchi
  let dog=null,dogGltf=null;
  let vend=null,vendGltf=null,pop=null,popGltf=null,vendMode=false,atMachine=null,held=null,heldBites=0,drink=null,drinkSips=0,mySip=9;
  let useN=0,useT=0,useK=''; // alla macchinetta che stai usando: ordini fatti, prodotti presi, ultima scelta
  const vendSound=vendingSounds(()=>soundAllowed()&&audioContext?.state==='running'?audioContext:null);
  const portafoglio = buildWallet({ app, el, notice, vendSound, get atMachine() { return atMachine; }, set atMachine(v) { atMachine = v; }, get machineOf() { return machineOf; }, get slotButtons() { return slotButtons; } });
  const { COIN_GAMES, leagueBox, leagueClose, leaguePrompt, payGame, spend, takeTray, trayAdd, trayOf, walletShow, walletUpdate } = portafoglio;
  const { COIN, COUNTER_THIRD, SLOTS, SLOT_SCALE, cupInHolder, drinkCola, eat, enterMachine, exitVend, heldPose, holderAt, isSlot, machineBusy, machineOf, mouth, peerDrink, peerMachines, peerSnack, seatedCup, slotBet, slotButtons, slotPull, slotZ, toHand } = buildMachines({ CUP_SCALE, DOG, HELD_SCALE, POP, VEND, actB, app, camera, cinemaSofas, dock, el, host, notice, resetMovement, restoreActivityView, scene, solid, spend, spots, stick, takeTray, touch, trayAdd, trayOf, vendSound, walletShow, get atMachine() { return atMachine; }, set atMachine(v) { atMachine = v; }, get audioContext() { return audioContext; }, set audioContext(v) { audioContext = v; }, get coinBox() { return portafoglio.coinBox; }, set coinBox(v) { portafoglio.coinBox = v; }, get dog() { return dog; }, set dog(v) { dog = v; }, get dogGltf() { return dogGltf; }, set dogGltf(v) { dogGltf = v; }, get drink() { return drink; }, set drink(v) { drink = v; }, get drinkSips() { return drinkSips; }, set drinkSips(v) { drinkSips = v; }, get held() { return held; }, set held(v) { held = v; }, get heldBites() { return heldBites; }, set heldBites(v) { heldBites = v; }, get me() { return me; }, get mySip() { return mySip; }, set mySip(v) { mySip = v; }, get near() { return near; }, set near(v) { near = v; }, get peerDt() { return peerDt; }, set peerDt(v) { peerDt = v; }, get peers() { return peers; }, get pop() { return pop; }, set pop(v) { pop = v; }, get popGltf() { return popGltf; }, set popGltf(v) { popGltf = v; }, get pos() { return pos; }, get seating() { return seating; }, set seating(v) { seating = v; }, get slotUi() { return portafoglio.slotUi; }, set slotUi(v) { portafoglio.slotUi = v; }, get slotWallet() { return portafoglio.slotWallet; }, set slotWallet(v) { portafoglio.slotWallet = v; }, get slots() { return portafoglio.slots; }, set slots(v) { portafoglio.slots = v; }, get useK() { return useK; }, set useK(v) { useK = v; }, get useN() { return useN; }, set useN(v) { useN = v; }, get useT() { return useT; }, set useT(v) { useT = v; }, get vend() { return vend; }, set vend(v) { vend = v; }, get vendGltf() { return vendGltf; }, set vendGltf(v) { vendGltf = v; }, get vendMode() { return vendMode; }, set vendMode(v) { vendMode = v; }, get wallet() { return portafoglio.wallet; }, set wallet(v) { portafoglio.wallet = v; } });
  // Reception counter and tabletop receiver on the east side of the atrium.
  const counterX=5.95,counterZ=-3.35;
  // il mobile della radio: credenza di noce anni '60 con ante a doghe, gambe affusolate e filo d'ottone
  // (blender/credenza_radio.blend → models/credenza_radio.glb, stile «Circolo»); finché non arriva, la scatola di prima
  const counterStandIn=[box(1.14,.9,2.15,walnut,counterX,.45,counterZ),box(1.25,.09,2.29,brassTrim,counterX,.94,counterZ)];
  new GLTFLoader().load(new URL('models/credenza_radio.glb',import.meta.url).href,gltf=>{
    const credenza=gltf.scene;credenza.position.set(counterX,0,counterZ);credenza.rotation.y=-Math.PI/2; // ante verso la stanza
    credenza.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
    scene.add(credenza);for(const o of counterStandIn)scene.remove(o);
  });
  solid(counterX-.63,counterX+.63,counterZ-1.15,counterZ+1.15);
  // la radio a due terzi del mobile; a un terzo, a sinistra guardando dall'atrio, la macchinetta dei gettoni
  const receiver=new THREE.Group();receiver.position.set(counterX,1.00,counterZ+COUNTER_THIRD);receiver.rotation.y=-Math.PI/2;scene.add(receiver);
  // radio vintage fatta in Blender (blender/radio.blend → models/radio.glb): cupola in legno, griglia in stoffa,
  // quadrante illuminato, manopole godronate e antenna; finché non arriva, una sagoma semplice
  const radioStandIn=box(.89,.44,.25,walnut,0,.22,0,receiver);
  new GLTFLoader().load(new URL('models/radio.glb',import.meta.url).href,gltf=>{
    gltf.scene.traverse(o=>{if(o.isMesh&&o.material.name==='rd_dial'){o.material.emissive=new THREE.Color('#ffa040');o.material.emissiveIntensity=1.4;o.material.toneMapped=false}});
    receiver.remove(radioStandIn);receiver.add(gltf.scene);
  });
  // (il terzo del mobile verso z -3,7 è della macchinetta dei gettoni)
  spots.push({x:counterX-.64,z:counterZ+COUNTER_THIRD,hx:.05,hz:.5,pad:.88,label:'Radio del bancone',radio:true,act:()=>app.tune?.()});
  const salaGiochi = buildArcade({ amber, app, avail, box, el, glow, groundTint, mixPanel, notice, plane, point, resetMovement, scene, shadeMap, solid, spots, std, unlockCinemaSound, vendSound, volumeControl, get active() { return active; }, set active(v) { active = v; }, get audioContext() { return audioContext; }, set audioContext(v) { audioContext = v; } });
  const { banks, demoMaterials, motes, pinball, pinballExit, pinballVolume, playing, reducedMotion, setTableVolume, speakers, tableFootball, tableVolume, tables } = salaGiochi;
  const porte = buildDoors({ box, colliders, notice, payGame, plane, scene, solid, spots, wallMeshes, wallX, wallZ, get active() { return active; }, set active(v) { active = v; }, get audioContext() { return audioContext; }, set audioContext(v) { audioContext = v; }, get peers() { return peers; }, get pos() { return pos; }, get t() { return t; }, set t(v) { t = v; } });
  const { COIN_SLOT, corridor, lunaButton, lunaDoor, lunaDoorOpen, zoneCoin, zoneDoorOpen, zoneSound, zoneUnlocked } = porte;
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
  trimWall(TRIM.pool, 'z', -6.0, 6.0, 19.0, -1);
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
  // Birzebugia, il gatto dell'atrio (gatto.js, docs/gatto.md): stesso programma per tutti, le carezze passano dalla posa
  const cat = createCat(scene, { audio: () => audioContext, soundOk: () => soundEnabled && soundAllowed() });
  spots.push(cat.spot);
  let catPets = 0, catGuide = false;
  // la guida della gatta: tra chi è nel club con la 3D (in giro o seduto), l'id più piccolo. Decide cosa fa la gatta
  // e lo manda agli altri nella sua posa («bbg»); se esce, la guida passa al prossimo da dove l'ha lasciata.
  const catBall = new THREE.Vector3();
  function catTick(dt) {
    const myId = String(app.me?.()?.id ?? '');
    // chi è seduto (divani, poltrone del cinema, sedie): la gatta ci va accanto o in braccio
    const seatOf = (p) => (p?.station === 'seat' && Number.isFinite(p.x) ? { x: p.x, z: p.z, y: p.y || 0, yaw: p.yaw || 0 } : null);
    const people = [{ id: myId, x: pos.x, z: pos.z, seat: seatOf(localPose) }];
    let guideId = myId, remote = null;
    const sights = [];
    // giochi in uso (scelta del proprietario, analisi Fable G8): la gatta non ci sale e, se c'è già, scende
    const busy = [];
    const flipperBusy = (gt) => busy.push(gt ? { x: GT_AT.x, z: GT_AT.z, hx: 0.85, hz: 0.55 } : { x: FLIPPER_AT.x, z: FLIPPER_AT.z, hx: 0.8, hz: 0.45 });
    const BALILLA_BOX = { x: -13, z: 0, hx: 0.85, hz: 0.6 };
    if (pinball.active) flipperBusy(salaGiochi.pinballKind === 'gt');
    if (tableFootball.seat) busy.push(BALILLA_BOX);
    for (const user of app.peers?.() || []) {
      const id = String(user.id), cp = user.clubPose, c = peers.get(user.id);
      if (id === myId || !cp || !c) continue;
      if (cp.station === 'flipper' || cp.station === 'flipper-gt') { sights.push({ ...(cp.station === 'flipper' ? FLIPPER_AT : GT_AT), y: 1.0, what: 'flipper' }); flipperBusy(cp.station === 'flipper-gt'); }
      if (cp.station === 'balilla') busy.push(BALILLA_BOX);
      if (cp.station !== 'walk' && cp.station !== 'seat') continue;
      people.push({ id, x: c.root.position.x, z: c.root.position.z, seat: seatOf(cp) });
      if (id < guideId) guideId = id;
    }
    // cose che si muovono e che la gatta guarda: lo schermo del cinema col film, il flipper, la pallina del balilla
    if (app.projection?.()) sights.push({ x: Math.sin(t * 0.7) * 2.2, y: SCREEN_Y + Math.sin(t * 1.3) * 0.7, z: CINEMA_END - 0.1, what: 'schermo' });
    if (pinball.active) sights.push({ ...(salaGiochi.pinballKind === 'gt' ? GT_AT : FLIPPER_AT), y: 1.0, what: 'flipper' });
    if (tableFootball.ballAt?.(catBall)) { sights.push({ x: catBall.x, y: catBall.y, z: catBall.z, what: 'balilla' }); busy.push(BALILLA_BOX); }
    // chi guida lo decide il server (lobby-hub.js, catPick: resta chi guida già, poi il più piccolo con la mappa
    // pronta); il suo ultimo stato serve alla guida nuova per ripartire da lì. Senza la risposta del server (server
    // vecchio) vale ancora l'id più piccolo tra chi si vede
    const info = app.catInfo?.();
    if (info) guideId = info.g ?? '';
    if (guideId !== myId) remote = (app.peers?.() || []).find((u) => String(u.id) === guideId)?.clubPose?.bbg || null;
    catGuide = guideId === myId && cat.ready();
    cat.update(dt, { people, me: pos, guide: catGuide, remote, sights, busy, last: info?.s || null });
  }
  // chiamarla (tasto «Chiama» o C): chi guida decide subito, gli altri mandano il contatore e decide la guida
  let catCalls = 0;
  function callCat() { if (catGuide) cat.call(String(app.me?.()?.id ?? ''), pos); else catCalls++; }
  // il gatto non si colpisce e non si prende: si può solo accarezzare (la reazione la sceglie gatto.js)
  // chi guida reagisce subito; gli altri mandano il contatore delle carezze e la guida reagisce per loro
  function petCat() { if (catGuide) cat.pet(String(app.me?.()?.id ?? ''), pos); else catPets++; }

  const pos = { x: 0, z: 1.8 }, cam = { yaw: 0, pitch: 0.42, dist: 4.6 };
  let heading = 0, near = null, last = 0, t = 0, raf = 0, active = false, moving = 0;
  const ray = new THREE.Raycaster(), tmp = new THREE.Vector3(), tgt = new THREE.Vector3();

  // ---------- comandi ----------
  const keys = new Set();
  let firstPerson=false,parked=null,pongAnchor=null,localPose=null,lastPoseKey='',lastPoseSent=0,peerList=null;
  // azioni (solo visive): Ctrl sinistro abbassato, clic sinistro colpo col braccio destro, tasto destro parata
  let crouching=false,guarding=false,punchCount=0,jumpCount=0,hitN=0,lastHit=null,fxNoise=null;
  const peers=new Map(),downArm=new THREE.Vector3(0,-1,0);
  const viewButton=document.createElement('button');
  $('.l3d-top').append(viewButton);
  function setFirst(value){
    // sul telefono niente "(V)": la tastiera non c'è e la barra in alto deve stare nella larghezza
    firstPerson=value;viewButton.textContent=(value?'Vista esterna':'Vista dagli occhi')+(touch?'':' (V)');
    viewButton.setAttribute('aria-pressed',String(value));
  }
  let activityView = null;
  function saveActivityView() {
    activityView ??= { firstPerson, cam: { ...cam } };
  }
  function restoreActivityView() {
    if (!activityView) return;
    setFirst(activityView.firstPerson);
    Object.assign(cam, activityView.cam);
    activityView = null;
  }
  setFirst(false);
  viewButton.onclick=()=>{if(!activityView)setFirst(!firstPerson)};
  function currentPose(){
    if(parked)return parked;
    if(!active)return null;
    if(tableFootball.seat)return tableFootball.seat;
    if(pinball.active)return {station:salaGiochi.pinballKind==='gt'?'flipper-gt':'flipper',slot:pinball.slot()};
    if(monitor&&pongAnchor&&Math.hypot(pos.x-pongAnchor.x,pos.z-pongAnchor.z)<.24)return {station:'pong',slot:pongAnchor.slot||0};
    // seduto al cinema: gli altri ti vedono seduto sul tuo posto del divano, con la testa che guarda dove guardi
    if(seating){
      const r=v=>Math.round(v*20)/20;
      let look=cam.yaw-Math.PI;look=Math.atan2(Math.sin(look),Math.cos(look));
      const yaw=seating.seat?seating.yaw:Math.PI;
      look=cam.yaw-yaw;look=Math.atan2(Math.sin(look),Math.cos(look));
      return {station:'seat',x:r(pos.x),z:r(pos.z),y:Math.round((cinemaFloor(pos.x,pos.z)+(stools[seating.stool]?.y??0))*1000)/1000,yaw:r(yaw),look:r(look),pitch:r(cam.pitch),...heldPose()};
    }
    // in giro per il club: posizione e direzione (arrotondate), così gli altri ti vedono camminare
    const r=v=>Math.round(v*20)/20;
    return {station:'walk',x:r(pos.x),z:r(pos.z),yaw:Math.round(heading*20)/20,...(Math.abs(me.lookYaw||0)>.05?{look:r(me.lookYaw)}:{}),...(crouching?{crouch:1}:{}),...(guarding?{guard:1}:{}),...(punchCount?{punch:punchCount}:{}),...(jumpCount?{jump:jumpCount}:{}),...(porte.myUnlock?{zc:porte.coinN}:{}),...(t-porte.lunaMine<8?{lb:porte.lunaN}:{}),...(lastHit?{hit:lastHit}:{}),...heldPose()};
  }
  function descriptor(){
    const pose=currentPose();if(!pose)return null;
    const look=readLook();return {...pose,...(catGuide?{bbg:cat.netState()}:{}),...(catCalls?{chiama:catCalls}:{}),...(catPets?{cat:catPets}:{}),...(cat.ready()?{gm:1}:{}),shirt:look.shirt,shorts:look.shorts,accent:look.accent,hair:look.hair,skin:look.skin};
  }
  // gli altri che camminano: il personaggio va verso l'ultima posizione ricevuta, gira piano e muove le gambe
  let peerDt=1/60;
  function walkPose(c,p){
    if(c===me)return null; // il tuo personaggio lo muovi tu
    const w=c.walk||(c.walk={x:p.x,z:p.z,yaw:p.yaw});
    const k=1-Math.exp(-peerDt*7);
    const ox=w.x,oz=w.z;
    w.x+=(p.x-w.x)*k;w.z+=(p.z-w.z)*k;
    let d=p.yaw-w.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));w.yaw+=d*Math.min(1,peerDt*10);
    const speed=Math.hypot(w.x-ox,w.z-oz)/Math.max(1e-3,peerDt);
    w.speed=(w.speed||0)+(speed-(w.speed||0))*Math.min(1,peerDt*8);
    c.root.position.set(w.x,0,w.z);c.root.rotation.set(0,w.yaw,0);
    for(const arm of c.arms){arm.quaternion.identity();arm.scale.y=1}
    c.lookYaw=Number(p.look)||0;c.lookPitch=0;
    animateCharacter(c,w.speed<.15?0:w.speed,peerDt,t);
    actCharacter(c,{crouch:p.crouch,guard:p.guard,hold:!!p.snack,hold2:!!p.drink&&!p.drink.cup},peerDt,t);
    peerJump(c);
    return {x:w.x,z:w.z,yaw:w.yaw};
  }
  function seatPose(c,p){
    if(c===me)return null;
    c.walk=null;
    c.root.position.set(p.x,(Number(p.y)||0)-.16,p.z);c.root.rotation.set(0,Number.isFinite(p.yaw)?p.yaw:Math.PI,0);
    sitJoints(c);
    const k=Math.min(1,peerDt*8);
    c.head.rotation.y+=(Math.max(-1.2,Math.min(1.2,Number(p.look)||0))-c.head.rotation.y)*k;
    c.head.rotation.x+=(-(Number(p.pitch)||0)*.8-c.head.rotation.x)*k;
    c.torso.rotation.y=0;c.root.updateMatrixWorld(true);
    return {x:p.x,z:p.z};
  }
  // seduto: cosce in avanti, ginocchia piegate ad angolo retto, mani appoggiate sulle gambe
  function sitJoints(c){
    for(const leg of c.legs)leg.rotation.set(Math.PI/2,0,0);
    for(const knee of c.knees)knee.rotation.set(-Math.PI/2,0,0);
    for(const arm of c.arms){arm.quaternion.identity();arm.scale.y=1;arm.rotation.set(.3,0,0)}
    for(const elbow of c.elbows)elbow.rotation.set(.85,0,0);
  }
  function modelPose(c,p){
    if(!p)return null;
    if(p.station==='seat')return Number.isFinite(p.x)&&Number.isFinite(p.z)?seatPose(c,p):null;
    if(p.station==='walk')return Number.isFinite(p.x)&&Number.isFinite(p.z)?walkPose(c,p):null;
    if(c!==me)c.walk=null;
    let anchor;
    if(p.station==='balilla')anchor=tableFootball.pose(p.slot,p.mode,p.pair);
    else if(p.station==='flipper'||p.station==='flipper-gt'){
      // mani sui pulsanti dei flipper (o la destra sul pomello della leva), braccia sempre attaccate
      const t=tables[p.station==='flipper-gt'?'gt':'gp'];
      const st=t.stand(),hs=t.hands(p.slot|0,c===me?t.plunger():0);if(!hs)return null;
      const lx=v=>(v.x-st.x)*Math.cos(st.yaw)-(v.z-st.z)*Math.sin(st.yaw);
      hs.sort((a,b)=>lx(a)-lx(b));
      anchor={x:st.x,z:st.z,yaw:st.yaw,handles:hs};
    }
    else{
      const station=spots.find(s=>s.station===p.station);if(!station)return null;
      const yaw=station.yaw,cs=Math.cos(yaw),sn=Math.sin(yaw);
      // cabinati a più posti: ognuno davanti alla sua pulsantiera
      const n=station.seats||1,slot=Math.min(n-1,Math.max(0,p.slot|0)),ox=(slot-(n-1)/2)*(station.gap||0);
      const hs=station.handles?.[slot]||[[-.18,1.15],[.12,1.07]];
      anchor={x:station.x+.13*sn+ox*cs,z:station.z+.13*cs-ox*sn,yaw,handles:hs.map(([x,y])=>new THREE.Vector3(station.x+x*cs-.25*sn,y,station.z-x*sn-.25*cs))};
    }
    c.root.position.set(anchor.x,0,anchor.z);c.root.rotation.y=anchor.yaw;
    for(const e of c.elbows)e.rotation.set(0,0,0); // braccia tese fino alle manopole
    for(const k of c.knees)k.rotation.set(0,0,0);
    c.root.updateMatrixWorld(true);
    c.arms.forEach((arm,i)=>{
      const tip=c.root.worldToLocal(anchor.handles[i].clone()).sub(arm.position);
      arm.quaternion.setFromUnitVectors(downArm,tip.clone().normalize());
      arm.scale.y=tip.length()/ARM_LEN;
    });
    return anchor;
  }
  // dove sta chi gioca: tavolo o cabinato del suo gioco (dalle partite aperte nella Lobby)
  const slugOf=t=>String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  function activityPose(user){
    const room=user.game||user.viewingRoom;if(!room)return null;
    const g=(app.board?.()?.games||[]).find(x=>x.room===room);if(!g)return null;
    const key=slugOf(gameTitle(g));
    let h=0;for(const ch of String(user.id))h=(h*31+ch.charCodeAt(0))>>>0;
    const seat=Math.max(0,(g.players||[]).findIndex(pl=>String(pl.id)===String(user.player)));
    const cab=spots.find(sp=>sp.station===key);
    if(cab)return {station:key,slot:seat%(cab.seats||1)};
    const tables=spots.filter(sp=>sp.key===key);if(!tables.length)return null;
    const sp=tables[h%tables.length];
    if(sp.where==='Sala tavoli'&&seat<2){
      // seduto su una delle due sedie, rivolto al tavolo
      const side=seat?1:-1;
      return {station:'seat',x:sp.x+side*1.24,z:sp.z,y:0,yaw:side*Math.PI/2,look:0,pitch:.35};
    }
    // in piedi lungo il lato lungo del tavolo, rivolto al tavolo
    const zs=(seat%2?1:-1),x=sp.x+(((seat>>1)%3)-1)*.6,z=sp.z+zs*(sp.hz+.45);
    return {station:'walk',x,z,yaw:Math.atan2(0,zs)};
  }
  // Colpo (solo un effetto): prende chi è davanti, vicino (entro un metro e poco più). Se si sta riparando è parato.
  function punch(){
    if(seating||bacheca.boardOpen||playing()||!active)return;
    (me.fx||(me.fx={crouch:0,guard:0,punch:9,starsUntil:0})).punch=0;punchCount++;
    const fx=-Math.sin(heading),fz=-Math.cos(heading);
    let best=null,bd=1.15;
    for(const [id,c] of peers){
      if(!c.root.visible||c.pose?.station!=='walk')continue;
      const dx=c.root.position.x-pos.x,dz=c.root.position.z-pos.z,d=Math.hypot(dx,dz);
      if(d<bd&&d>.01&&(dx*fx+dz*fz)/d>.45){bd=d;best=[id,c]}
    }
    // il colpo arriva quando il braccio cala (dopo circa 0,2 s), non al clic
    if(best)setTimeout(()=>{
      const blocked=!!best[1].pose?.guard;
      lastHit={id:String(best[0]),n:++hitN,blocked};
      struck(String(best[0]),blocked,me);
    },200);
  }
  // colpo arrivato a qualcuno (anche a te): stelline se non era parato, e il suo suono
  function struck(id,blocked,from){
    const mine=String(app.me?.()?.id??'')===id, target=mine?me:peers.get(id);
    if(!target)return;
    if(!blocked)(target.fx||(target.fx={crouch:0,guard:0,punch:9,starsUntil:0})).starsUntil=t+2.6;
    const near=Math.hypot(target.root.position.x-pos.x,target.root.position.z-pos.z);
    if(mine||from===me||near<6)fxSound(blocked?'block':'hit',mine||from===me?1:Math.max(.2,1-near/6));
  }
  function fxSound(kind,level=1){
    const ctx=audioContext;if(!active||!soundAllowed()||ctx?.state!=='running')return;
    if(!fxNoise){fxNoise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.25),ctx.sampleRate);const d=fxNoise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
    const now=ctx.currentTime,out=ctx.createGain();out.gain.value=.5*level;out.connect(ctx.destination);
    const burst=(freq,q,decay,lvl,delay=0)=>{const src=ctx.createBufferSource(),bp=ctx.createBiquadFilter(),g=ctx.createGain();src.buffer=fxNoise;bp.type='bandpass';bp.frequency.value=freq;bp.Q.value=q;g.gain.setValueAtTime(lvl,now+delay);g.gain.exponentialRampToValueAtTime(.0001,now+delay+decay);src.connect(bp).connect(g).connect(out);src.start(now+delay);src.stop(now+delay+decay+.02)};
    const tone=(hz,decay,lvl,end=hz*.6)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(hz,now);o.frequency.exponentialRampToValueAtTime(end,now+decay);g.gain.setValueAtTime(lvl,now);g.gain.exponentialRampToValueAtTime(.0001,now+decay);o.connect(g).connect(out);o.start(now);o.stop(now+decay+.02)};
    // colpo a segno: "pof" morbido e un piccolo tintinnio di stelline; parato: "tac" secco
    if(kind==='hit'){burst(170,1.2,.13,.9);tone(110,.12,.5);tone(1800,.25,.06,2600);tone(2400,.2,.04,3200)}
    else if(kind==='step'){burst(105+Math.random()*35,1,.1,.2);burst(210,1.6,.05,.05)}
    else if(kind==='land'){burst(150,1.1,.16,.9);tone(85,.12,.45,55)}
    else{burst(1500,5,.06,.6);tone(820,.05,.18,600)}
  }
  // nome sopra la testa degli altri (si legge da ogni lato)
  function headName(n){
    const tag=new THREE.Sprite(new THREE.SpriteMaterial({map:nameTag(String(n).slice(0,22)),depthWrite:false,transparent:true}));
    tag.scale.set(.9,.17,1);tag.position.y=2.05;return tag;
  }
  function placePeers(){
    const list=app.peers?.();if(!list)return;
    if(peerList!==list){
      peerList=list;const present=new Set();
      for(const user of list){
        if(String(user.id)===String(app.me?.()?.id))continue;
        // chi gioca senza la 3D aperta (dalla Lobby classica) compare accanto al suo gioco: seduto al tavolo della sala
        // tavoli, in piedi al tavolo del biliardo, alla pulsantiera del cabinato. Chi è nella Lobby classica e basta sta
        // in piedi nell'atrio, attorno al tappeto, rivolto al centro.
        let pose=user.clubPose||activityPose(user);
        if(!pose&&user.status==='In Lobby'&&!user.game&&!user.viewingRoom){
          let h=0;for(const ch of String(user.id))h=(h*31+ch.charCodeAt(0))>>>0;
          const a=(h%360)*Math.PI/180,x=Math.cos(a)*3.1,z=.6+Math.sin(a)*2.7;
          pose={station:'walk',x,z,yaw:Math.atan2(x,z-.6)};
        }
        if(!pose)continue;
        present.add(user.id);let c=peers.get(user.id);
        if(!c){c=makeCharacter(pose);c.root.add(shirtName(user.name||''));c.root.add(headName(user.name||''));scene.add(c.root);peers.set(user.id,c)}
        c.pose=pose;if(user.clubPose)setLook(c,user.clubPose);
        // un colpo nuovo di questo giocatore: si vede il braccio; se ha preso qualcuno, stelline e suono
        const cp=user.clubPose||{};
        if(c.seenPunch===undefined){c.seenPunch=cp.punch||0;c.seenHit=cp.hit?.n||0;c.seenJump=cp.jump||0;c.seenCat=cp.cat||0;c.seenCall=cp.chiama||0}
        // un amico chiama la gatta: decide chi la guida
        if((cp.chiama||0)!==c.seenCall){c.seenCall=cp.chiama||0;if(catGuide&&Number.isFinite(cp.x))cat.call(String(user.id),{x:cp.x,z:cp.z})}
        // un amico ha accarezzato il gatto: le fusa (o la pancia in su) si vedono anche qui
        if((cp.cat||0)!==c.seenCat){c.seenCat=cp.cat||0;if(catGuide&&Number.isFinite(cp.x))cat.pet(String(user.id),{x:cp.x,z:cp.z},pos)}
        // gettone nella gettoniera della Zona: si vede entrare, e la porta resta aperta finché c'è zc nella sua posa
        if(cp.zc&&cp.zc!==c.zoneCoin){porte.coinSlot?.insert(t);if(Math.hypot(pos.x-COIN_SLOT.x,pos.z-COIN_SLOT.z)<8)zoneSound('coin')}
        c.zoneCoin=cp.zc||0;
        // pulsante della porta del Lunapark premuto da un amico: la porta si apre anche qui
        if(cp.lb&&cp.lb!==c.lunaSeen){porte.lunaPress=t;porte.lunaUntil=Math.max(porte.lunaUntil,t+8)}
        c.lunaSeen=cp.lb||0;
        if((cp.jump||0)!==c.seenJump){c.seenJump=cp.jump||0;if(!c.jumping)c.jumping={prep:.12,h:0,v:0};c.landBend=.28}
        if((cp.punch||0)!==c.seenPunch){c.seenPunch=cp.punch||0;(c.fx||(c.fx={crouch:0,guard:0,punch:9,starsUntil:0})).punch=0}
        if(cp.hit&&cp.hit.n!==c.seenHit){c.seenHit=cp.hit.n;struck(String(cp.hit.id),!!cp.hit.blocked,c)}
        c.snackWanted=cp.snack||null; // prodotto della macchinetta o cartoccio in mano (peerSnack)
        c.drinkWanted=cp.drink||null;c.useWanted=cp.use||null;c.ordersWanted=cp.orders||null;c.userName=user.name||''; // cola (peerDrink), macchinetta in uso (peerMachines)
      }
      for(const [id,c] of peers)if(!present.has(id)){
        c.root.removeFromParent();c.snack?.group.removeFromParent();c.drink?.group.removeFromParent();
        const geometries=new Set(),materials=new Set();c.root.traverse(o=>{if(o.isMesh||o.isSprite){geometries.add(o.geometry);materials.add(o.material)}});
        for(const g of geometries)g.dispose();for(const m of materials){m.map?.dispose();m.dispose()}peers.delete(id);
      }
    }
    for(const c of peers.values()){c.root.visible=!!modelPose(c,c.pose);peerSnack(c);peerDrink(c)}
    peerMachines();
  }
  let jumpHeight = 0, verticalSpeed = 0, lastFoot = 0, jumpPrep = 0;
  // salto: prima le ginocchia si piegano un poco (0,12 s, la spinta) e poi si stacca da terra
  function startJump() {
    if (seating || jumpHeight !== 0 || verticalSpeed !== 0 || jumpPrep > 0) return;
    jumpPrep = 0.12;
    me.landBend = 0.28;
    jumpCount++; // gli altri lo vedono saltare (peerJump)
  }
  // gli altri che saltano: alla notizia di un salto nuovo il loro personaggio fa lo stesso salto (spinta, volo, atterraggio)
  function peerJump(c){
    const j=c.jumping;if(!j)return;
    if(j.prep>0){j.prep-=peerDt;if(j.prep<=0)j.v=4.1;return}
    j.h=Math.max(0,j.h+j.v*peerDt-.5*13*peerDt*peerDt);j.v-=13*peerDt;
    if(j.h===0&&j.v<0){c.jumping=null;c.landBend=.28;return}
    c.root.position.y+=j.h;
  }
  // Pong sul monitor del cabinato: la partita vinta contro il computer vince il premio in gettoni (docs/gettoni.md)
  addEventListener('message',e=>{if(e.origin===location.origin&&monitor&&e.source===monitor.frame.contentWindow&&e.data?.type==='arcade:record')app.record?.(e.data)});
  function resetMovement() {
    tableFootball.blur();
    crouching = false; guarding = false; // finestra persa (Alt+Tab): nessun tasto resta premuto
    monitor?.frame.contentWindow.cabinetMonitor?.clear();
    keys.clear();
    jumpHeight = verticalSpeed = moving = 0;
    me.root.position.y = 0;
  }
  const joy = { id: null, x: 0, y: 0, cx: 0, cy: 0 };
  const lookJoy = { id: null, x: 0, y: 0, cx: 0, cy: 0 }; // telefono: joystick a destra per girare la visuale
  const drags = new Map();
  let pinch = 0;
  const onKey = (e) => {
    if (!active || document.querySelector('dialog[open]')) return;
    // bacheca aperta: si scrive nella chat; Esc la chiude
    if (bacheca.boardOpen) { if (e.type === 'keydown' && e.code === 'Escape') closeBoard(); return; }
    // davanti alla macchinetta si usano solo i tasti sul pannello; Esc per andare via
    if (vendMode) {
      if (e.type === 'keydown' && e.code === 'Escape') exitVend();
      // slot: 1 · 2 · 3 la puntata, Spazio o Invio tira la leva
      else if (e.type === 'keydown' && e.code === 'KeyP' && (atMachine === 'coin' || isSlot(atMachine))) { takeTray(atMachine); slotButtons(); }
      else if (e.type === 'keydown' && isSlot(atMachine) && !e.repeat) {
        if (/^(Digit|Numpad)[123]$/.test(e.code)) slotBet(Number(e.code.slice(-1)));
        else if (e.code === 'Space' || e.code === 'Enter') slotPull();
      }
      e.preventDefault(); return;
    }
    if ((held || drink) && e.code === 'KeyF') { if (e.type === 'keydown' && !e.repeat) held ? eat() : drinkCola(); e.preventDefault(); return; }
    if(e.altKey||e.key==='Alt'){if(e.type==='keydown')return}
    if(e.code==='KeyV'){if(e.type==='keydown'&&!e.repeat&&!activityView)setFirst(!firstPerson);e.preventDefault();return}
    if(e.code==='KeyC'){if(e.type==='keydown'&&!e.repeat)callCat();e.preventDefault();return} // chiama Birzebugia
    if(e.code==='KeyH'){if(e.type==='keydown'&&!e.repeat)toggleHelp();e.preventDefault();return} // i comandi
    if(pinball.active){const r=pinball.input(e);if(r==='exit'){pinball.close();resetMovement()}else if(r)e.preventDefault();return}
    if(tableFootball.active){if(tableFootball.input(e))e.preventDefault();return}
    if (seating && e.type==='keydown' && e.code==='Escape'){e.preventDefault();stand();return}
    // Pong acceso sul monitor: Esc lo spegne (come «Spegni Pong»)
    if (monitor && e.type==='keydown' && e.code==='Escape'){e.preventDefault();stopMonitor();return}
    if(e.target?.matches?.('input,select'))return;
    if(e.code==='KeyG'&&!seating){if(e.type==='keydown'&&!e.repeat)toggleCarry();return}
    if(seating?.stool!=null&&e.code==='Space'){ // seduti sullo sgabello: Spazio fa molleggiare
      if(e.type==='keydown'&&!e.repeat)bounceStool();
      e.preventDefault();return;
    }
    if(monitor && ['KeyI','KeyK'].includes(e.code)){
      e.preventDefault();monitor.frame.contentWindow.cabinetMonitor?.key(e.code,e.type==='keydown');return;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      if (e.type === 'keydown' && !e.repeat) startJump();
      return;
    }
    if (e.code === 'ControlLeft') { crouching = e.type === 'keydown'; e.preventDefault(); return; }
    const k = e.code === 'ShiftLeft' ? 'sprint' : e.key.toLowerCase();
    if (e.type === 'keydown') {
      if ((k === 'e' || k === 'enter') && seating) { e.preventDefault(); if(!e.repeat)stand(); return; } // seduti: E per alzarsi
      if ((k === 'e' || k === 'enter') && near) { e.preventDefault(); if(!e.repeat)launch(near); return; }
      keys.add(k);
    } else keys.delete(k);
  };
  addEventListener('keydown', onKey); addEventListener('keyup', onKey);
  addEventListener('blur', resetMovement);
  const locked = () => document.pointerLockElement === host;
  // Esc seduti o con Pong acceso: col mouse agganciato il browser usa Esc per sganciarlo e la pagina può non ricevere
  // il tasto; lo sgancio fatto dal browser con la finestra attiva conta come Esc (un solo Esc: scelta del
  // proprietario, 2 dicembre 2026). Gli sganci fatti da qui (selfUnlockAt) e Alt+Tab (blur) non contano.
  let selfUnlockAt=-1e9,blurAt=-1e9;
  addEventListener('blur',()=>{blurAt=performance.now()});
  document.addEventListener('pointerlockchange',()=>{
    if(!active||locked()||performance.now()-selfUnlockAt<300)return;
    const at=performance.now();
    setTimeout(()=>{
      if(!document.hasFocus()||document.hidden||blurAt>=at)return;
      if(seating)stand();else if(monitor)stopMonitor();
    },80);
  });
  let lockFailed = false;
  document.addEventListener('pointerlockerror', () => { lockFailed = true; });
  host.addEventListener('pointerdown', (e) => {
    if (active && pinball.active) { if (pinball.pointer(e)) e.preventDefault(); return; } // flipper: tasti del mouse e leva
    if (!active || tableFootball.active) return;
    // primo clic col mouse: la vista si aggancia al mouse (Esc per liberarlo); quel clic non tira il colpo
    if (e.pointerType === 'mouse' && !locked() && !bacheca.boardOpen && !lockFailed && host.requestPointerLock && !e.target.closest?.('button,input,select,a,label')) {
      try { const r = host.requestPointerLock(); r?.catch?.(() => { lockFailed = true; }); } catch (err) { lockFailed = true; }
      if (e.button === 0) return;
    }
    const r = stick.getBoundingClientRect();
    const inStick = touch && e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.45 && e.clientY > innerHeight * 0.45 && joy.id === null;
    const lr = lookStick.getBoundingClientRect();
    const inLook = !inStick && !lookStick.hidden && e.pointerType !== 'mouse' && lookJoy.id === null && Math.hypot(e.clientX - (lr.left + lr.width / 2), e.clientY - (lr.top + lr.height / 2)) < lr.width * 0.75;
    try { host.setPointerCapture(e.pointerId); } catch (err) { /* puntatore finto */ }
    if (inLook) {
      lookJoy.id = e.pointerId; lookJoy.cx = lr.left + lr.width / 2; lookJoy.cy = lr.top + lr.height / 2;
      moveStick(lookJoy, lookKnob, e);
    } else if (inStick) {
      joy.id = e.pointerId; joy.cx = r.left + r.width / 2; joy.cy = r.top + r.height / 2;
      moveJoy(e);
    } else drags.set(e.pointerId, { x: e.clientX, y: e.clientY, startX:e.clientX,startY:e.clientY, moved:false, paddle:e.button===0&&aimAtMonitor(e) });
    if (e.pointerType === 'mouse' && e.button === 2) guarding = true;
  });
  const moveStick = (j, k, e) => {
    let dx = e.clientX - j.cx, dy = e.clientY - j.cy;
    const d = Math.hypot(dx, dy), max = 50;
    if (d > max) { dx *= max / d; dy *= max / d; }
    j.x = dx / max; j.y = dy / max;
    k.style.transform = `translate(${dx}px,${dy}px)`;
  };
  const moveJoy = (e) => moveStick(joy, knob, e);
  host.addEventListener('pointermove', (e) => {
    if(pinball.active){pinball.pointer(e);return}
    if(tableFootball.active){tableFootball.move(e,host.getBoundingClientRect());return}
    if (e.pointerId === joy.id) return moveJoy(e);
    if (e.pointerId === lookJoy.id) return moveStick(lookJoy, lookKnob, e);
    // mouse agganciato (dopo un clic): la vista lo segue; libero (Esc): si trascina per guardarsi intorno, come prima
    if (e.pointerType === 'mouse' && locked() && !bacheca.boardOpen) {
      cam.yaw -= e.movementX * 0.0035;
      cam.pitch = Math.max(firstPerson?-.95:seating?-.65:.08, Math.min(1.25, cam.pitch + e.movementY * 0.0025));
      if (drags.get(e.pointerId)?.paddle) aimAtMonitor(e);
      return;
    }
    const d = drags.get(e.pointerId);
    if (!d) return;
    if(Math.hypot(e.clientX-d.startX,e.clientY-d.startY)>5)d.moved=true;
    if(d.paddle){aimAtMonitor(e);return}
    if (drags.size === 2) {
      const [a, b] = [...drags.values()];
      d.x = e.clientX; d.y = e.clientY;
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) cam.dist = Math.max(1.8, Math.min(9, cam.dist * (pinch / dist)));
      pinch = dist;
      return;
    }
    const k = e.pointerType === 'mouse' ? 0.006 : 0.008;
    cam.yaw -= (e.clientX - d.x) * k;
    cam.pitch = Math.max(firstPerson?-.95:seating?-.65:.08, Math.min(1.25, cam.pitch + (e.clientY - d.y) * k * 0.7));
    d.x = e.clientX; d.y = e.clientY;
  });
  const up = (e) => {
    if (pinball.active) { pinball.pointer(e); return; }
    if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; knob.style.transform = ''; }
    if (e.pointerId === lookJoy.id) { lookJoy.id = null; lookJoy.x = lookJoy.y = 0; lookKnob.style.transform = ''; }
    const drag=drags.get(e.pointerId);
    // clic sinistro (senza trascinare): colpo; tasto destro lasciato: fine della parata
    if(e.type==='pointerup' && e.pointerType==='mouse' && drag && !drag.moved && e.button===0 && !drag.paddle)punch();
    if(e.pointerType==='mouse' && (e.button===2 || e.type!=='pointerup'))guarding=false;
    drags.delete(e.pointerId);
    if (drags.size < 2) pinch = 0;
  };
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) host.addEventListener(ev, up);
  host.addEventListener('wheel', (e) => { e.preventDefault(); cam.dist = Math.max(1.8, Math.min(9, cam.dist * Math.exp(e.deltaY * 0.0012))); }, { passive: false });
  host.addEventListener('contextmenu', (e) => e.preventDefault());
  actB.onclick = () => near && launch(near);
  // sul telefono: salto, colpo, parata e abbassarsi, su un arco attorno al joystick della visuale (in basso a
  // destra), dall'alto verso sinistra. Parata e abbassarsi valgono finché tieni premuto: lasciando ci si rialza.
  const moves = document.createElement('div');
  moves.className = 'l3d-moves'; moves.hidden = true;
  // in più, sopra a destra, «Chiama» la gatta Birzebugia (scelta del proprietario; sul computer il tasto C)
  const ARC = [['call', '🐈', 'Chiama Birzebugia', 52], ['jump', '⤒', 'Salta', 90], ['punch', '👊', 'Colpo', 128], ['guard', '🛡️', 'Parata (tieni premuto)', 166], ['crouch', '⬇️', 'Abbassati (tieni premuto)', 204]];
  // centro del joystick della visuale: 26 px dal bordo + metà dei suoi 120 px; tasti a 92 px dal centro, attaccati
  // al cerchio del joystick (38 gradi tra un tasto e l'altro: da 58 px non si toccano)
  moves.innerHTML = ARC.map(([m, icon, label, deg]) => {
    const a = (deg * Math.PI) / 180, right = 86 - Math.cos(a) * 92 - 29, bottom = 86 + Math.sin(a) * 92 - 29;
    return `<button data-m="${m}" aria-label="${label}" style="right:calc(var(--ui-safe-right,0px) + ${right.toFixed(0)}px);bottom:calc(var(--ui-safe-bottom,0px) + ${bottom.toFixed(0)}px)">${icon}</button>`;
  }).join('');
  el.append(moves);
  const movesCss = document.createElement('style');
  movesCss.textContent = '.l3d-moves{position:absolute;inset:0;pointer-events:none;z-index:3}.l3d-moves[hidden]{display:none}.l3d-moves button{position:absolute;pointer-events:auto;width:58px!important;height:58px;min-height:58px;padding:0!important;margin:0!important;border-radius:50%;font-size:26px!important;background:rgba(255,200,40,.5)!important;touch-action:none}.l3d-moves button.on{background:rgba(255,200,40,.95)!important}';
  document.head.append(movesCss);
  const holdMove = (m, on) => {
    if (m === 'guard') guarding = on;
    if (m === 'crouch') crouching = on;
    moves.querySelector(`[data-m="${m}"]`)?.classList.toggle('on', on);
  };
  moves.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-m]'); if (!b) return; e.stopPropagation(); e.preventDefault();
    try { b.setPointerCapture(e.pointerId); } catch {}
    const m = b.dataset.m;
    if (m === 'punch') punch();
    if (m === 'jump') startJump();
    if (m === 'call') callCat();
    if (m === 'guard' || m === 'crouch') holdMove(m, true);
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) moves.addEventListener(ev, (e) => {
    const b = e.target.closest?.('[data-m]'); if (b && (b.dataset.m === 'guard' || b.dataset.m === 'crouch')) holdMove(b.dataset.m, false);
  });
  $('.l3d-exit').onclick = () => { hide(); app.exit && app.exit(); };

  // ---------- movimento e collisioni ----------
  function collide(p) {
    for (let pass = 0; pass < 2; pass++) for (const b of colliders) {
      const cx = Math.max(b.x0, Math.min(b.x1, p.x)), cz = Math.max(b.z0, Math.min(b.z1, p.z));
      const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= R * R) continue;
      if (d2 > 1e-9) { const d = Math.sqrt(d2); p.x = cx + (dx / d) * R; p.z = cz + (dz / d) * R; }
      else {
        // dentro la scatola: fuori dal lato più vicino
        const o = [[p.x - b.x0, -1, 0], [b.x1 - p.x, 1, 0], [p.z - b.z0, 0, -1], [b.z1 - p.z, 0, 1]].sort((a, c) => a[0] - c[0])[0];
        p.x += o[1] * (o[0] + R); p.z += o[2] * (o[0] + R);
      }
    }
  }
  const rectDist = (s, x, z) => Math.hypot(Math.max(0, Math.abs(x - s.x) - s.hx), Math.max(0, Math.abs(z - s.z) - s.hz));
  function step(dt) {
    // joystick della visuale: destra/sinistra gira, su/giù alza e abbassa lo sguardo (più veloce verso il bordo)
    if (lookJoy.id !== null) {
      const lx = lookJoy.x * Math.abs(lookJoy.x), ly = lookJoy.y * Math.abs(lookJoy.y);
      cam.yaw -= lx * 2.6 * dt;
      cam.pitch = Math.max(firstPerson?-.95:seating?-.65:.08, Math.min(1.25, cam.pitch + ly * 1.6 * dt));
    }
    let ix = 0, iz = 0;
    if (keys.has('w') || keys.has('arrowup')) iz -= 1;
    if (keys.has('s') || keys.has('arrowdown')) iz += 1;
    if (keys.has('a') || keys.has('arrowleft')) ix -= 1;
    if (keys.has('d') || keys.has('arrowright')) ix += 1;
    if (joy.id !== null) { ix += joy.x; iz += joy.y; }
    const mag = Math.min(1, Math.hypot(ix, iz));
    let speed = 0;
    if (!seating && !playing() && mag > 0.12) {
      // avanti = lontano dalla telecamera
      const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw);
      const n = Math.hypot(ix, iz);
      const dx = ((ix * c + iz * s) / n) * mag, dz = ((-ix * s + iz * c) / n) * mag;
      const pace = (keys.has('sprint') ? SPEED * 1.75 : SPEED) * (crouching ? 0.45 : 1);
      speed = pace * mag;
      pos.x += dx * pace * dt; pos.z += dz * pace * dt;
      collide(pos);
      const want = Math.atan2(-dx, -dz);
      let d = want - heading; d = Math.atan2(Math.sin(d), Math.cos(d));
      heading += d * Math.min(1, dt * 12);
    }
    moving += (speed - moving) * Math.min(1, dt * 10);
    me.root.position.x = pos.x; me.root.position.z = pos.z; me.root.rotation.set(0,heading,0);
    // collo: in terza persona la testa guarda verso dove guarda la telecamera
    { let lk = cam.yaw - heading; lk = Math.atan2(Math.sin(lk), Math.cos(lk)); me.lookYaw = seating ? 0 : Math.max(-0.9, Math.min(0.9, lk)); me.lookPitch = 0; }
    animateCharacter(me, moving, dt, t);
    // un passo a ogni appoggio del piede (più piano abbassati, più forte correndo)
    { const foot = Math.floor(me.phase / Math.PI); if (foot !== lastFoot) { lastFoot = foot; if (moving > 0.4 && !seating && jumpHeight === 0) fxSound('step', Math.min(1.2, moving / SPEED) * (crouching ? 0.45 : 1)); } }
    actCharacter(me, { crouch: crouching && !seating, guard: guarding && !seating, hold: !!held, hold2: !!drink && !seatedCup() }, dt, t);
    if (jumpPrep > 0 && (jumpPrep -= dt) <= 0) { jumpPrep = 0; if (!seating) verticalSpeed = 4.1; } // finita la spinta: si salta
    if (verticalSpeed !== 0 || jumpHeight > 0) {
      const gravity = 13, inAir = jumpHeight > 0;
      jumpHeight = Math.max(0, jumpHeight + verticalSpeed * dt - .5 * gravity * dt * dt);
      verticalSpeed = jumpHeight > 0 ? verticalSpeed - gravity * dt : 0;
      if (inAir && jumpHeight === 0) { fxSound('land', 0.9); me.landBend = 0.28; } // si tocca terra: suono e ginocchia piegate
      me.root.position.y += jumpHeight;
    }
    const floor=cinemaFloor(pos.x,pos.z)+(stools[seating?.stool]?.y??0);
    me.root.position.y+=floor;
    blob.scale.setScalar(1 - jumpHeight * .24);
    if(seating){
      me.root.position.y=floor-.16;
      sitJoints(me);
    }
    blob.position.set(pos.x, floor+0.008, pos.z);
    // cosa c'è vicino
    let best = null, bd = 1e9;
    const admin = isAdmin();
    for (const s of spots) { if (s.adminOnly && !admin) continue; const d = rectDist(s, pos.x, pos.z); if (d < s.pad && d < bd) { bd = d; best = s; } }
    if (!touch && !best?.balilla) {
      const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw);
      let ba = 0.45;
      for (const s of spots) {
        if (s.adminOnly && !admin) continue;
        const d = rectDist(s, pos.x, pos.z); if (d > s.pad * 1.8) continue;
        const qx = Math.max(s.x - s.hx, Math.min(s.x + s.hx, pos.x + fx * 0.8)) - pos.x, qz = Math.max(s.z - s.hz, Math.min(s.z + s.hz, pos.z + fz * 0.8)) - pos.z;
        const l = Math.hypot(qx, qz); if (l < 0.05) continue;
        const a = Math.acos(Math.max(-1, Math.min(1, (qx * fx + qz * fz) / l)));
        if (a < ba) { ba = a; best = s; }
      }
    }
    // la gatta a portata vince sugli altri tasti (al cinema sta in mezzo al divanetto: prima vinceva «Siediti»)
    if (cat.spot.pad > 0 && rectDist(cat.spot, pos.x, pos.z) < cat.spot.pad) best = cat.spot;
    if (best !== near) {
      near = best;
      actB.hidden = !near;
      if (near?.pong) actB.textContent = monitor ? 'Spegni Pong · '+(touch?'tocca il monitor':'racchetta I/K') : 'Avvia Pong'+(touch?'':' (E)');
      else if (near?.balilla) actB.textContent = near.label + (touch ? ' · Gioca' : ' · Gioca (E)');
      else if (near) actB.textContent = (near.sit||near.seat?'':near.vend?'Usa · ':'Apri · ') + near.label + (touch ? '' : '  (E)') + (near.stool!=null&&!touch ? ' · Prendi (G)' : '');
    }
    // macchinetta che sta usando un altro: si vede chi, e non si può usare
    // giochi a gettone (cabinati, biliardo, flipper, balilla, Pong): il tasto dice sempre il costo, o che mancano i
    // gettoni (docs/gettoni.md); senza gettoni premerlo fa vedere «INSERT COIN» e non apre niente
    const coinGame = near && !near.machine && (near.pinball ? 'flipper-' + near.pinball : near.balilla ? null : near.pong ? 'pong' : near.station || near.key);
    if (coinGame && COIN_GAMES.has(coinGame) && !(near.pong && monitor)) {
      const what = near.pong ? 'Pong' : near.label,
        text = (portafoglio.wallet?.gettoni | 0) > 0 ? 'Gioca · ' + what + ' · 1 gettone' + (touch ? '' : ' (E)') : what + ' · INSERT COIN · servono gettoni';
      if (actB.textContent !== text) actB.textContent = text;
    }
    if (near?.coinSlot) {
      const text = zoneUnlocked() ? 'Porta della Zona aperta · passa pure' : (portafoglio.wallet?.gettoni | 0) > 0 ? 'Metti 1 gettone · Zona Operativa' + (touch ? '' : ' (E)') : 'Zona Operativa · INSERT COIN · servono gettoni';
      if (actB.textContent !== text) actB.textContent = text;
    }
    if (near?.cat) {
      const text = 'Accarezza Birzebugia' + (touch ? '' : ' (E)');
      if (actB.textContent !== text) actB.textContent = text;
    }
    if (near?.lunaButton) {
      const text = 'Premi il pulsante · porta del Lunapark' + (touch ? '' : ' (E)');
      if (actB.textContent !== text) actB.textContent = text;
    }
    if (near?.secretDoor) {
      const text = (secRoom.isOpen() ? 'Chiudi porta segreta' : near.secretDoor === 'fuori' ? 'Apri porta segreta' : 'Apri la porta') + (touch ? '' : ' (E)');
      if (actB.textContent !== text) actB.textContent = text;
    }
    if (near?.machine) { const who = machineBusy(near.machine), text = who ? near.label + ' · la sta usando ' + who : (machineOf(near.machine)?.state() === 'pronto' ? 'Ritira · ' : 'Usa · ') + near.label + (touch ? '' : '  (E)'); if (actB.textContent !== text) actB.textContent = text; }
    if (vendMode) { near = null; actB.hidden = true; } // davanti alla macchinetta c'è solo «Esci»
    ring.visible = !!near && !!near.mq;
    for (const s of spots) if (s.mq) s.mq.material.color.setScalar(s === near ? 1.25 + Math.sin(t * 6) * 0.15 : 1);
    if (near && near.mq) { ring.position.set(near.x, 0.012, near.z); ring.rotation.z = t; }
    if(!reducedMotion&&pos.x < -6){
      banks[0].emissiveIntensity=.85+.22*Math.sin(t*.84);
      banks[1].emissiveIntensity=.85+.22*Math.sin(t*.84+Math.PI);
    }
    if(!reducedMotion)for(const m of motes)m.rotation.y+=dt*.012;
    if(t-bacheca.boardAt>2){bacheca.boardAt=t;paintBoard()}
    for(const demo of demoMaterials){
      if(Math.abs(pos.x-demo.x)>12)continue;
      demo.coinText.visible=reducedMotion||(t*1.25+demo.offset)%1<.62; // «INSERT COIN» lampeggia
      if(reducedMotion)continue;
      if(demo.ready)demo.sweep.position.y=demo.lo+((t*.29+demo.offset)%1)*demo.span;
    }
    const where = roomOf(pos.x, pos.z);
    if (whereEl.textContent !== where) whereEl.textContent = where;
    // Lega Giochi: il riquadro compare appena entri nella sala tavoli (quando il saldo è arrivato), una volta per entrata
    if (where !== 'Sala tavoli') { portafoglio.leagueAsked = false; if (!leagueBox.hidden && !portafoglio.leagueBusy) leagueClose(false); }
    else if (!portafoglio.leagueAsked && Number.isInteger(portafoglio.wallet?.btn)) { portafoglio.leagueAsked = true; if (!portafoglio.wallet.lega) leaguePrompt(); }
    lightRoom(where);
    // Zona operativa: porta, neon e il nero che sale verso il fondo; in fondo la Lobby si spegne (app.enterZone)
    const zoneDepth=corridor.update(pos,dt,t,zoneDoorOpen());
    if(porte.coinSlot&&pos.x< -7)porte.coinSlot.update(t,zoneUnlocked(),reducedMotion);
    // tornando dal gioco si parte già in fondo al corridoio: si rientra solo dopo essere usciti dalla porta nella sala
    // giochi, così serve di nuovo il gettone (scelta del proprietario, analisi Fable, area 12, M6)
    if(!inZone(pos.x,pos.z))zoneArmed=true;
    // Lunapark: porta a vetri, vialetto e il nero che sale verso il fondo, come nella Zona
    const lunaDepth=lunaDoor.update(pos,dt,t,lunaDoorOpen(),porte.lunaPress,reducedMotion);
    // porta segreta: lo stato vero è sul server (secretDoor nell'elenco della Lobby, analisi Fable, area 12, M8)
    // (n: un numero nuovo a ogni elenco arrivato, così anche un cambio rifiutato rimette la porta com'è davvero)
    const doorState=app.secretDoor?.();
    if(doorState&&doorState.n!==portaSegreta.secServer){portaSegreta.secServer=doorState.n;secRoom.setOpen(doorState.open)}
    secRoom.update(dt);
    if(lunaDepth<.3)porte.lunaArmed=true;
    const fadeDepth=inLuna(pos.x,pos.z)?(porte.lunaArmed?lunaDepth:0):(zoneArmed?zoneDepth:0);
    if(!zoneLeaving)zoneFade.style.opacity=String(Math.max(0,fadeDepth-.55)/.45*.75);
    if(!zoneLeaving&&porte.lunaArmed&&pos.z<LUNA.end&&inLuna(pos.x,pos.z)){
      porte.lunaArmed=false;
      if(app.enterLunapark){
        zoneLeaving=true;resetMovement();zoneFade.style.transition='opacity .9s';zoneFade.style.opacity='1';
        zoneFade.textContent='Spengo la Lobby…';setTimeout(()=>app.enterLunapark(),950);
      }else{
        // il Lunapark nel gioco non c'è ancora: si torna un po' indietro
        resetMovement();notice('Il Lunapark arriva presto: per ora si vede da qui','info');
        place(pos.x,LUNA.end+2.2,0,cam.pitch);heading=0;
      }
    }
    if(!zoneLeaving&&zoneArmed&&pos.z<ZONE.end&&inZone(pos.x,pos.z)&&app.enterZone){
      // il gettone si è già messo nella gettoniera accanto alla porta (docs/gettoni.md)
      zoneLeaving=true;resetMovement();zoneFade.style.transition='opacity .9s';zoneFade.style.opacity='1';
      zoneFade.textContent='Spengo la Lobby…';setTimeout(()=>app.enterZone(),950);
    }
    // telecamera dietro il personaggio, che non passa i muri
    tgt.set(pos.x, floor+1.45 + jumpHeight * .42, pos.z);
    tmp.set(Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), Math.cos(cam.yaw) * Math.cos(cam.pitch));
    ray.set(tgt, tmp); ray.far = cam.dist;
    const hit = ray.intersectObjects(wallMeshes, false)[0];
    const d = hit ? Math.max(0.6, hit.distance - 0.25) : cam.dist;
    camera.position.copy(tgt).addScaledVector(tmp, d);
    camera.position.y = Math.min(H - 0.15, camera.position.y); // stessa altezza in tutte le sale, anche nel cinema più alto
    camera.lookAt(tgt);
    // macchinetta: davanti al pannello, a un metro, all'altezza degli occhi; si anima solo da vicino
    if(vendMode){
      // abbastanza lontano da vedere tutta la larghezza (1,1 m) anche su uno schermo stretto, almeno 1,15 m
      const half=Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*camera.aspect);
      const d=Math.max(1.15,.62/Math.tan(half));
      if(atMachine==='pop'){
        // carrello: largo 0,9 m col tetto, alto 1,9 m
        const dp=Math.max(1.25,.5/Math.tan(half));
        camera.position.set(POP.x+dp,1.32,POP.z);camera.lookAt(POP.x,1.08,POP.z);
      }else if(atMachine==='dog'){
        // hot dog: larga 1,15 m, dai tasti (60 cm) al tetto della vetrina (1,74 m); si guarda da +x
        const dd=Math.max(1.85,.68/Math.tan(half));
        camera.position.set(DOG.x+dd,1.35,DOG.z);camera.lookAt(DOG.x,1.22,DOG.z);
      }else if(atMachine==='coin'){
        // gettoni: larga 35 cm, alta 55, sul mobile a 1 m; si guarda da -x
        const dc=Math.max(.8,.3/Math.tan(half));
        camera.position.set(COIN.x-dc,1.42,COIN.z);camera.lookAt(COIN.x,1.27,COIN.z);
      }else if(isSlot(atMachine)){
        // slot: larga 68 cm con la leva, dal vassoio (70 cm) all'insegna (1,75 m); si guarda da +x
        // un po' dall'alto, così si vedono le monete che cadono nel vassoio
        const S=SLOT_SCALE,z=slotZ(atMachine.slice(5)),ds=Math.max(1.3*S,.42*S/Math.tan(half));
        camera.position.set(SLOTS.x+ds,1.62*S,z-.03*S);camera.lookAt(SLOTS.x+.1*S,1.12*S,z-.03*S);
      }else{camera.position.set(VEND.x-.05,1.3+.1*Math.min(1,d/2),VEND.z-d);camera.lookAt(VEND.x-.05,1.02,VEND.z)}
    }
    // da vicino si animano; mentre preparano vanno avanti anche da lontano (un ordine lasciato finisce lo stesso)
    if(vend&&(atMachine==='vend'||vend.state()!=='scegli'||Math.hypot(pos.x-VEND.x,pos.z-VEND.z)<9))vend.update(dt,performance.now());
    if(pop&&(atMachine==='pop'||pop.state()!=='scegli'||Math.hypot(pos.x-POP.x,pos.z-POP.z)<10))pop.update(dt);
    if(dog&&(atMachine==='dog'||dog.state()!=='scegli'||Math.hypot(pos.x-DOG.x,pos.z-DOG.z)<10))dog.update(dt);
    if(portafoglio.coinBox&&(atMachine==='coin'||portafoglio.coinBox.state()!=='scegli'||Math.hypot(pos.x-COIN.x,pos.z-COIN.z)<9))portafoglio.coinBox.update(dt);
    if(portafoglio.slots){
      if(isSlot(atMachine)||Math.hypot(pos.x-SLOTS.x,pos.z-SLOTS.z)<11)portafoglio.slots.update(dt);
      // jackpot dalla Lobby (non mentre i rulli girano: non si svela prima che si fermino)
      if((portafoglio.slotJackpotT-=dt)<0){portafoglio.slotJackpotT=1;if(!Object.values(portafoglio.slots.machines).some(m=>m.spinning()))portafoglio.slots.jackpot(app.slotJackpot?.())}
    }
    if(held){held.update(dt);toHand(me,held.group)}
    if(drink){
      drink.update(dt);mySip+=dt;
      // seduti al cinema la cola sta nel portabicchiere e a ogni sorso sale verso di te; se no in mano (sinistra)
      const at=seatedCup()?holderAt(pos.x,pos.z):null;
      if(at){mouth.copy(camera.position).y-=.18;cupInHolder(drink.group,at,mySip,mouth)}
      else{drink.group.scale.setScalar(HELD_SCALE);toHand(me,drink.group,1)}
    }
    if(seating){
      standButton.hidden=!touch;seatActions.hidden=!touch&&enterButton.hidden;
      actB.hidden=true;
      cam.yaw+=(Number(keys.has('arrowleft'))-Number(keys.has('arrowright')))*dt*1.7;
      cam.pitch=THREE.MathUtils.clamp(cam.pitch+(Number(keys.has('arrowdown'))-Number(keys.has('arrowup')))*dt,-.65,.8);
      stick.hidden=true;camera.position.set(pos.x,floor+1.12,pos.z+.06);
      camera.lookAt(pos.x-Math.sin(cam.yaw)*Math.cos(cam.pitch),floor+1.12-Math.sin(cam.pitch),camera.position.z-Math.cos(cam.yaw)*Math.cos(cam.pitch));
    }

  }

  // Fotogrammi: al massimo 60 al secondo (30 sui telefoni lenti) anche sugli schermi a 90-120 Hz; da fermi
  // (telecamera immobile da più di un secondo e mezzo, niente partita, niente film) 30. Prima sempre al massimo.
  const slowPhone = (navigator.deviceMemory && navigator.deviceMemory <= 3) || (navigator.hardwareConcurrency || 8) <= 4;
  let lastDraw = 0, frameGap = 0, stillSince = 0, drawnAt = 0;
  // guardia: con la 3D aperta e visibile, se per più di un secondo e mezzo non si è disegnato niente il ciclo riparte
  setInterval(() => { if (active && !document.hidden && !film.asleep && performance.now() - drawnAt > 1500) { cancelAnimationFrame(raf); lastDraw = 0; raf = requestAnimationFrame(frame); } }, 1000);
  // partite vere sui tavoli: collegate solo con la 3D visibile e tu nella sala tavoli o davanti alla porta (z < -4,5)
  setInterval(() => tableLive.watch(active && !document.hidden && !film.asleep && pos.z < -4.5 && pos.x > -7.3), 1000);
  const camWas = new THREE.Vector3(), camLook = new THREE.Quaternion();
  function frame(now) {
    if (!active) return;
    if (lastDraw && now >= lastDraw && now - lastDraw < frameGap - 2) { raf = requestAnimationFrame(frame); return; }
    lastDraw = now; drawnAt = performance.now();
    if (!seating && !playing() && !monitor && !bacheca.boardOpen) restoreActivityView();
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now; t += dt;
    stepStools(dt);
    step(dt);
    const listenerYaw=Math.atan2(-camera.matrixWorld.elements[2],camera.matrixWorld.elements[0]);
    window.binottolandClubRadio?.locate?.(speakers,pos,listenerYaw);
    for(const [index,demo] of demoMaterials.entries()){
      const dx=demo.ax-pos.x,dz=demo.az-pos.z;
      const distance=Math.hypot(dx,dz),fall=Math.max(0,1-distance);
      const gain=fall*fall*(3-2*fall);
      const pan=THREE.MathUtils.clamp((dx*Math.cos(listenerYaw)-dz*Math.sin(listenerYaw))/Math.max(.25,distance),-1,1);
      if(monitor?.spot.sweep===demo.sweep){monitor.frame.contentWindow.cabinetMonitor?.mix(gain,pan);continue}
      if(gain<=0||!soundAllowed()||audioContext?.state!=='running'||now<(demo.nextTone||0))continue;
      demo.nextTone=now+420+(index%5)*140;
      const ac=audioContext,note=ac.createOscillator(),amp=ac.createGain(),stereo=ac.createStereoPanner();
      note.type=index%2?'triangle':'sine';note.frequency.value=[196,262,330,392][(index+Math.floor(t*1.5))%4];
      stereo.pan.value=pan;const at=ac.currentTime;amp.gain.setValueAtTime(.0001,at);
      amp.gain.exponentialRampToValueAtTime(Math.max(.00011,gain*.034),at+.008);amp.gain.exponentialRampToValueAtTime(.0001,at+.10);
      note.connect(amp).connect(stereo).connect(ac.destination);note.start();note.stop(at+.11);
    }
    if(monitor?.texture && now-monitor.last>=32){monitor.texture.needsUpdate=true;monitor.last=now}
    if(!active)return;
    // la tenda si apre anche quando ci passa Birzebugia (scelta del proprietario, analisi Fable G7)
    const catAt=cat.root.visible?cat.root.position:null;
    const opening=Math.max(THREE.MathUtils.clamp(1-Math.hypot(pos.x,pos.z-6.22)/2.4,0,1),catAt?THREE.MathUtils.clamp(1-Math.hypot(catAt.x,catAt.z-6.22)/1.2,0,1):0);
    for(const panel of curtains)panel.scale.x=THREE.MathUtils.lerp(panel.scale.x,1-opening*.67,1-Math.exp(-dt*7));
    for(const d of doorCurtains)for(const p of d.panels)p.scale.x=.33; // tende delle sale sempre aperte (raccolte ai lati)
    const inRange=pos.z>6.15 || (pos.z>0 && Math.abs(pos.x)<1.65);
    film.clubInRange=inRange && Math.abs(pos.x)<7 && pos.z<CINEMA_END-.25;
    const depth=pos.z-6.23;
    const signedDistance=depth>0 && Math.abs(pos.x)<7 ? depth : -Math.hypot(Math.max(0,Math.abs(pos.x)-1.45),Math.min(0,depth));
    const blend=THREE.MathUtils.clamp((signedDistance+1)/2,0,1);
    const target=mixer.cinemaLevel*Math.sin(blend*Math.PI/2);
    mixer.heard=target;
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
    pinballExit.style.display=touch&&pinball.active?'':'none';
    // flipper: tabellone, lampadine e display solo se sei in sala giochi lì vicino (o ci stai giocando)
    peerDt=dt;tableFootball.update(camera,dt,salaGiochi.tableRoomGain>0);for(const t of Object.values(tables)){const s=t.stand();t.update(camera,dt,pinball.active||(salaGiochi.tableRoomGain>0&&Math.hypot(pos.x-s.x,pos.z-s.z)<9))}placePeers();
    catTick(dt);
    localPose=currentPose();const poseKey=JSON.stringify(localPose);
    // la posa va al server quando cambia, al massimo 5 volte al secondo (l'ultima arriva sempre)
    const nowMs=performance.now();
    // la posa parte anche quando si muove la gatta (se la guidi tu)
    const fullKey=poseKey+(catGuide?JSON.stringify(cat.netState()):'');
    if(fullKey!==lastPoseKey&&nowMs-lastPoseSent>=200){lastPoseKey=fullKey;lastPoseSent=nowMs;app.poseChanged?.()}
    if(!localPose||localPose.station==='walk')for(const arm of me.arms){arm.scale.y=1;arm.rotation.y=0}
    const anchor=modelPose(me,localPose);
    me.head.visible=!firstPerson;
    // al calcio balilla il tuo personaggio non copre il tavolo nella tua vista (gli altri lo vedono alle manopole)
    if(!seating&&!vendMode)me.root.visible=!playing()&&!bacheca.boardOpen;
    // al calcio balilla la telecamera la decide il tavolo (dal tuo lato, o dall'alto sullo stesso telefono)
    if(firstPerson&&!seating&&!playing()&&!bacheca.boardOpen){
      const yaw=anchor?.yaw??cam.yaw;
      if(!anchor)me.root.rotation.y=yaw;
      const eyeY=anchor?EYE_Y:me.root.position.y+EYE_Y;
      camera.position.set(me.root.position.x-.09*Math.sin(yaw),eyeY,me.root.position.z-.09*Math.cos(yaw));
      if(anchor){
        const target=localPose.station==='balilla'?new THREE.Vector3(-13,.74,0):new THREE.Vector3(anchor.x-.55*Math.sin(yaw),1.34,anchor.z-.55*Math.cos(yaw));
        camera.lookAt(target);
      }else camera.lookAt(camera.position.x-Math.sin(yaw),eyeY-Math.tan(cam.pitch),camera.position.z-Math.cos(yaw));
    }
    if(playing()){stick.hidden=true;actB.hidden=true}else if(!seating){stick.hidden=!touch||bacheca.boardOpen;actB.hidden=!near||bacheca.boardOpen}
    moves.hidden=!touch||seating||playing()||bacheca.boardOpen||!!parked;
    if(!helpPanel.hidden)renderHelp(); // l'elenco segue quello che stai facendo
    topBar.style.visibility=touch&&playing()?'hidden':''; // da telefono al calcio balilla e al flipper la barra in alto sparisce
    if(lookStick.hidden!==stick.hidden){lookStick.hidden=stick.hidden;if(stick.hidden){lookJoy.id=null;lookJoy.x=lookJoy.y=0;lookKnob.style.transform=''}}
    if(bacheca.boardOpen)focusBoard();alignProjection();projectorTick(now);
    renderer.render(scene, camera);
    if(camWas.distanceToSquared(camera.position)>1e-8||1-Math.abs(camLook.dot(camera.quaternion))>1e-8){camWas.copy(camera.position);camLook.copy(camera.quaternion);stillSince=now}
    const busy=playing()||pinball.active||tableFootball.active||!!monitor||bacheca.boardOpen||!projection.hidden||joy.id!==null||keys.size>0;
    frameGap=slowPhone||(!busy&&now-stillSince>1500)?1000/30:1000/60;
    countStats(now);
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
  let seating=null,returnPoint=null,monitor=null;
  function toggleMonitor(spot) {
    if(monitor){stopMonitor();return}
    const frame=document.createElement('iframe');
    frame.tabIndex=-1;frame.setAttribute('aria-hidden','true');
    frame.style.cssText='position:absolute;top:0;left:0;width:2px;height:2px;opacity:0;pointer-events:none;border:0';
    const session={frame,spot,idle:spot.screen.material.map,texture:null,last:-Infinity};
    monitor=session;pongAnchor={...pos,slot:freeSeat(spot)};setFirst(true);
    frame.onload=()=>{
      if(monitor!==session)return;
      const canvas=frame.contentWindow.cabinetMonitor?.canvas;
      if(!canvas){stopMonitor();return}
      const texture=new THREE.CanvasTexture(canvas);
      texture.colorSpace=THREE.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;
      session.texture=texture;spot.screen.material.map=texture;spot.sweep.visible=false;
    };
    frame.src='/arcade/pong.html?monitor=1';el.append(frame);near=null;
  }
  function stopMonitor(){
    if(!monitor)return;
    const {frame,spot,idle,texture}=monitor;monitor=null;pongAnchor=null;
    spot.screen.material.map=idle;spot.sweep.visible=true;texture?.dispose();frame.remove();near=null;
  }
  const monitorRay=new THREE.Raycaster(),pointerNDC=new THREE.Vector2();
  function aimAtMonitor(e){
    if(!monitor?.texture || Math.hypot(pos.x-monitor.spot.x,pos.z-monitor.spot.z)>2.4)return false;
    const bounds=host.getBoundingClientRect();
    if(locked())pointerNDC.set(0,0); // col mouse agganciato si mira con il centro della vista
    else pointerNDC.set(2*(e.clientX-bounds.left)/bounds.width-1,1-2*(e.clientY-bounds.top)/bounds.height);
    monitorRay.setFromCamera(pointerNDC,camera);
    const hit=monitorRay.intersectObject(monitor.spot.screen,false)[0];
    if(!hit)return false;
    monitor.frame.contentWindow.cabinetMonitor.aim(1-hit.uv.y);return true;
  }
  const seatActions=document.createElement('div');
  // seduti: "Entra nel cinema" / "Alzati"; sul telefono nella colonna in basso a sinistra, al posto del tasto d'azione
  seatActions.style.cssText=touch?'display:flex;gap:6px;flex-wrap:wrap;order:3':'position:absolute;bottom:calc(var(--ui-safe-bottom,0px) + 8px);left:50%;transform:translateX(-50%);white-space:nowrap';
  const enterButton=document.createElement('button'),standButton=document.createElement('button');
  enterButton.textContent='Entra nel cinema';standButton.textContent='Alzati';seatActions.append(enterButton,standButton);(touch?dock:el).append(seatActions);seatActions.hidden=true;
  function stand(){
    if(!seating)return;
    if(seating.stool!=null)app.stoolSend?.({type:'stool',action:'stand',id:seating.stool,height:stools[seating.stool].height});
    camera.up.set(0,1,0);seating=null;seatActions.hidden=true;Object.assign(pos,returnPoint);collide(pos);me.root.visible=true;
    stick.hidden=!touch;near=null;resetMovement();
  }
  // tasto «?»: i comandi di quello che stai facendo (camminare, sgabello, flipper, balilla, Pong), diversi per
  // telefono e computer; l'elenco completo è in Impostazioni. Stesse righe in help.js
  const helpButton=document.createElement('button');helpButton.textContent='?';
  helpButton.setAttribute('aria-label','Comandi');helpButton.setAttribute('aria-expanded','false');if(!touch)helpButton.title='Comandi (H)';
  helpButton.style.cssText='position:absolute;right:calc(var(--ui-safe-right,0px) + 12px);top:calc(var(--ui-safe-top,0px) + 64px);z-index:6;width:38px;min-width:38px;height:38px;min-height:38px;padding:0;margin:0;border-radius:50%;font-weight:700;font-size:17px';
  const helpPanel=document.createElement('div');helpPanel.setAttribute('role','dialog');helpPanel.setAttribute('aria-label','Comandi');helpPanel.hidden=true;
  helpPanel.style.cssText='position:absolute;right:calc(var(--ui-safe-right,0px) + 12px);top:calc(var(--ui-safe-top,0px) + 110px);z-index:6;width:min(340px,calc(100vw - 24px));max-height:60vh;overflow:auto;padding:10px 14px;border-radius:12px;background:rgba(10,8,16,.9);color:#fff;font:13px/1.45 system-ui,sans-serif;touch-action:pan-y;user-select:text';
  el.append(helpButton,helpPanel);
  let helpKey='';
  function helpContext(){return tableFootball.active?'balilla':pinball.active?'pinball':monitor?'pong':(seating?.stool!=null||sgabelli.carrying!==null||near?.stool!=null)?'stool':'walk'}
  function renderHelp(){
    const key=helpContext();if(key===helpKey)return;helpKey=key;
    const {title,rows}=helpFor(key,touch),head=document.createElement('b'),list=helpList(rows),more=document.createElement('p');
    head.style.cssText='display:block;font-size:15px;margin-bottom:4px';head.textContent=title;
    list.style.cssText='margin:0;padding-left:18px';
    more.style.cssText='margin:6px 0 0;color:#cfc6e6;font-size:12px';more.textContent='Tutti i comandi: Impostazioni → Personaggio e pallina';
    helpPanel.replaceChildren(head,list,more);
  }
  function toggleHelp(open=helpPanel.hidden){
    helpPanel.hidden=!open;helpButton.setAttribute('aria-expanded',String(open));helpButton.classList.toggle('on',open);
    if(open){helpKey='';renderHelp()}
  }
  helpButton.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();toggleHelp()});
  helpButton.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();toggleHelp()}});
  helpPanel.addEventListener('pointerdown',e=>e.stopPropagation());
  enterButton.onclick=()=>{if(seating){const seat=seating;parked=currentPose();hide();seat.act();app.launched?.(seat)}};
  standButton.onclick=stand;
  // primo posto libero al cabinato (gli altri giocatori del club lo occupano con la loro posa)
  function freeSeat(s){
    const mine=String(app.me?.()?.id??'');
    const taken=new Set((app.peers?.()||[]).filter(u=>u.clubPose?.station===s.station&&String(u.id)!==mine).map(u=>u.clubPose.slot|0));
    for(let k=0;k<(s.seats||1);k++)if(!taken.has(k))return k;
    return 0;
  }
  function launch(s,approved=false) {
    if(sgabelli.carrying!==null||sgabelli.requested)return;
    if(s.cat){petCat();return}
    if(s.coinSlot){zoneCoin();return}
    if(s.lunaButton){lunaButton();return}
    // la porta segreta si cambia sul server (la vedono tutti uguale); qui si muove subito, poi arriva lo stato vero
    if(s.secretDoor){if(s.secretDoor==='dentro'||isAdmin()){const open=!secRoom.isOpen();secRoom.setOpen(open);app.secretDoorSend?.(open);zoneSound('button')}return}
    if(s.stool!=null&&!approved){if(!seating)stoolRequest(s.stool,'sit');return}
    if(document.pointerLockElement&&!s?.balilla&&!s?.seat&&!s?.sit){selfUnlockAt=performance.now();document.exitPointerLock?.()}
    if(seating||playing())return;
    saveActivityView();
    if (s.board) { s.act(); return; }
    // giochi a gettone: 1 gettone per sedersi al balilla, per una partita al flipper, per accendere Pong
    if(s.balilla){resetMovement();// il gettone lo scala il server, solo a chi apre la partita (docs/balilla.md)
tableFootball.open(s.team,s.pair);return}
    if(s.pinball){if(!payGame('flipper-'+s.pinball))return;resetMovement();salaGiochi.pinballKind=s.pinball;pinball.open();near=null;return} // al flipper: si gioca dalla barra
    if(s.pong){if(!monitor&&!payGame('pong'))return;toggleMonitor(s);return}
    if(s.seat){
      // divani dell'atrio e sedie dei tavoli: ci si siede (se il posto è libero), "Alzati" per tornare a camminare
      const taken=(app.peers?.()||[]).some(u=>u.clubPose?.station==='seat'&&Math.abs(u.clubPose.x-s.px)<.15&&Math.abs(u.clubPose.z-s.pz)<.15);
      if(taken)return;
      resetMovement();returnPoint={...pos};seating=s;seatActions.hidden=false;enterButton.hidden=true;actB.hidden=true;stick.hidden=true;cam.pitch=.12;
      pos.x=s.px;pos.z=s.pz;heading=s.yaw;cam.yaw=s.yaw;me.root.visible=false;
      return;
    }
    if(s.sit){
      resetMovement();returnPoint={...pos};seating=s;seatActions.hidden=false;enterButton.hidden=false;actB.hidden=true;stick.hidden=true;cam.pitch=.03;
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
    if(!payGame(s.station||s.key))return;
    if(s.station)parked={station:s.station,slot:freeSeat(s)};
    hide();
    s.act();
    // anche Ruggine 89 passa da app.open (margini di Telegram, tasto Indietro, 3D ferma): analisi 10.7
    if (app.launched) app.launched(s);
  }
  function show() {
    if (active) return;
    restoreActivityView();
    parked=null;playProjection(app.projection?.());syncTransport(true);el.hidden = false; active = true; last = 0;
    classicPage(true);
    app.clubVisibility?.();setTag();
    // trascinare in giù (joystick, pad dei giochi) non deve chiudere o ridurre la mini app di Telegram
    try { const tg = window.Telegram?.WebApp; if (tg?.isVersionAtLeast?.('7.7')) tg.disableVerticalSwipes(); } catch {}
    // l'aspetto può essere cambiato in Settings
    const look = readAppearance();
    setLook(me, readLook());
    resize();
    lightRoom(roomOf(pos.x, pos.z));
    renderer.render(scene, camera);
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
    renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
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
  const { setStats, countStats } = createStats({ el, renderer, state: () => ({ frameGap, slowPhone, litRoom: luci.litRoom, roomLights: luci.roomLights }) });
  // place(): sposta il personaggio (per le prove), near(): cosa si può aprire adesso
  const place = (x, z, yaw = cam.yaw, pitch = cam.pitch) => { pos.x = x; pos.z = z; cam.yaw = yaw; cam.pitch = pitch; collide(pos); };
  // luci per stanza (luci.js)
  const luci = createLights({ scene, renderer, camera, isDestroyed: () => destroyed });
  const { roomOf, collectLights, lightRoom, prepareLights } = luci;
  // per lo splash: quanto è caricato, da 0 a 1. Modelli e texture, poi le luci di tutte le sale preparate, poi il
  // film del cinema se ce n'è uno in proiezione (la radio no: il browser la fa suonare solo dopo il primo tocco)
  function loadingState() {
    // il film non si prepara più durante lo splash: parte quando entri in sala cinema
    const models = loading.total ? loading.done / loading.total : 0;
    const lights = loading.warm || (loading.idle && !renderer.compileAsync);
    const film = !previewKey || film.projectionReady === previewKey;
    const progress = Math.min(models, 1) * 0.8 + (lights ? 0.12 : 0) + (film ? 0.08 : 0);
    return { progress, ready: loading.idle && lights && film };
  }
  // Impronta della Lobby (docs/pulizia-codice.md, tappa 14.5): quanti oggetti, luci e triangoli, i punti dove si
  // preme un tasto, gli urti, i muri e la posa in sei punti fissi. Dividendo lobby3d.js deve restare identica.
  function impronta() {
    let oggetti = 0, mesh = 0, luci = 0, triangoli = 0;
    scene.traverse(o => {
      oggetti++;
      if (o.isLight) luci++;
      if (!o.isMesh || !o.geometry) return;
      mesh++;
      const g = o.geometry;
      const n = (g.index ? g.index.count : g.attributes.position?.count || 0) / 3;
      triangoli += Math.round(n * (o.isInstancedMesh ? o.count : 1));
    });
    const r = v => Math.round(v * 100) / 100;
    // la gatta gira per il club: del suo punto conta solo che ci sia
    const punti = spots.map(s => (s.label === 'Birzebugia' ? [s.label, s.where] : [s.label, s.where, r(s.x), r(s.z)]).join(' '));
    const urti = colliders.map(c => [c.x0, c.x1, c.z0, c.z1].map(r).join(','));
    const prima = { x: pos.x, z: pos.z, heading };
    const pose = [[0, 0], [3, -3], [-4, 6], [6, 8], [-6, -4], [2, 15]].map(([x, z]) => {
      pos.x = x;
      pos.z = z;
      heading = 0;
      return currentPose();
    });
    pos.x = prima.x;
    pos.z = prima.z;
    heading = prima.heading;
    return { oggetti, mesh, luci, triangoli, muri: wallMeshes.length, punti, urti, pose };
  }
  const api = { loading: loadingState, impronta, stoolDisconnected(){sgabelli.carrying=null;sgabelli.requested=null;if(seating?.stool!=null)stand()}, stoolResult, setTableVolume, syncProjection:()=>playProjection(app.projection?.()), pose:descriptor, balillaState:data=>tableFootball.receive(data), lobbyReconnected(){tableFootball.reconnected?.()}, wallet:walletUpdate, leaguePrompt, stats:setStats, notice, connection, sleep(){film.asleep=true;sleep()}, wake(){film.asleep=false;wake()}, show, hide, destroy, fromZone, fromLunapark, place, cat, near: () => near && near.label, where: () => ({ ...pos }), dazed: () => (me.fx?.starsUntil || 0) > t, get active() { return active; }, el };
  el.lobby3d = api;
  return api;
}
