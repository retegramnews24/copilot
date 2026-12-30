import {avvisaRiquadri} from './riquadri.js?v=d45364a527';
import {renderScopa} from './scopa-ui.js?v=5b0e88d72b';
import {renderNaval,renderBriscola} from './sea-cards-ui.js?v=3fbf22acf5';
import {renderScarabeo} from './board-games-ui.js?v=c61c05266b';
import {safeInsets,applyInsets,viewportHeight} from './safe-area.js?v=befb02b009';
import {campaignInfo} from './golf/courses.js?v=9eeb7374f6';
import {readAppearance} from './appearance.js?v=44261e149e';
import './avatar-figure.js?v=d0d26f89e1';
import {initCatalog,renderCatalog,openGame,setPayGate,markCoinButtons,modiGioco,giocaModo} from './games-catalog.js?v=c3d59ede84';
import {COIN_GAMES,INSERT_COIN} from './coin-games.js?v=8eefaeaccc';
import {installSwipe} from './swipe.js?v=1e6e396f97';
import {initWindowMode} from './window-mode.js?v=4861da0434';
import {pref,setPref,read,save} from './prefs.js?v=bd123656a4';
import {events,trace,initDebugLog} from './debug-log.js?v=16c37bf5dd';
import {gameTitle,staged,gameLimits,ongoing,isLongTurn,LONG_LIMIT} from './game-info.js?v=1daa19ee97';
import {renderMyGames,myTables,timeLeft} from './my-games.js?v=7dc97694da';
import {pieceNames,pieceSvg,position,checkerSvg,unoNames,unoSymbols,unoCard} from './pieces.js?v=fa35e21be7';
import {initThemes} from './themes.js?v=b6682dff0c';
import {initSettings} from './settings.js?v=7a061adf91';
import {createLobbyLink} from './lobby-link.js?v=8830b3ec85';
import {initGamesFilter} from './games-filter.js?v=3118189233';
import {renderLeaders,createLeaderboardLoader} from './leaderboard.js?v=35334aa9f5';
import {createCinemaLobby} from './cinema-lobby.js?v=92793e6f9e';
import {makeAvatar} from './avatar.js?v=7a059821b4';
import {createChat} from './chat.js?v=f139a08339';
import {createLobbyChips} from './lobby-chips.js?v=e6f89f74bc';
import {createNotices} from './notices.js?v=2102e71fed';
import {renderUno as renderUnoTable} from './uno-ui.js?v=1ab74ee73d';
import {renderConnect4 as drawConnect4} from './connect4-ui.js?v=5be07b8991';
import {createChessBoard} from './chess-board.js?v=f92d78d981';
import {createGTLink} from './binotto-gt-link.js?v=009f53b45a';
import {createMotoLink} from './moto-link.js?v=cce55c3b64';
import {createRuggineLink} from './ruggine-link.js?v=e10c2fa86d';
import {createZonaLink} from './zona-link.js?v=b8e8ed14d4';
import {createGolfLink} from './golf-link.js?v=fd7f76d497';
import {createArcadeLink} from './arcade-link.js?v=6c75387d0a';
import {createF1Link} from './f1-link.js?v=2771448b21';
import {createRisikoLink} from './risiko-link.js?v=4b2593a958';
import {createBiliardoLink} from './biliardo-link.js?v=d71c860f90';
import {initTurnAlerts} from './turn-alerts.js?v=e295946a10';
import {initBackupPanel} from './backup-panel.js?v=916a596819';
import { createSession } from './sessione.js?v=30fdd6adf8';
import { createClub3D } from './club-3d.js?v=4d350ee716';
import { createLunaparkBridge } from './lunapark-ponte.js?v=572580292b';
import { createZoneBridge } from './zona-ponte.js?v=43ed9142df';
import { createWallet } from './portafoglio-app.js?v=1ee56c0d71';
import { createPeopleList } from './presenze.js?v=96f791a731';
import { createArchive } from './archivio.js?v=5890234f12';
import { createTableCreation } from './creazione-tavoli.js?v=68cc06f603';
import { createTableView } from './tavolo-app.js?v=e9267a50d3';
import { createClassicLobby } from './lobby-classica.js?v=a629be5b46';
// The test environment (binottoland-motore-staging) shows a label, so it is never mistaken for the real app.
if(/-staging\./.test(location.hostname))document.documentElement.dataset.env='staging';
const tg=window.Telegram?.WebApp;tg?.ready();tg?.expand();
if(tg?.platform==='android')document.documentElement.dataset.telegramPlatform='android';
// Version shown in Informazioni, Debug and problem reports. Increase it at every release.
const APP_VERSION='1.1.41',APP_NAME='Binottoland Playground '+APP_VERSION;
const $=id=>document.getElementById(id);
// Accesso, token e richieste al server (see sessione.js).
const session=createSession({tg,room:()=>room,playerToken:()=>credentials.token,joinLeague:()=>joinLeague(),onError:msg=>err(msg)});
const {request,api,refreshSession}=session;
// Cinema rooms, socket and iframe (see cinema-lobby.js). Dependencies are wrapped: some are defined further down.
const cinema=createCinemaLobby({projectionChanged:()=>lobby3d?.syncProjection(),tg,token:()=>session.token(),readAppearance,safeInsets,enterFullscreen:()=>enterFullscreen(),leaveRoom:()=>leaveRoom(),selectPage:page=>selectPage(page),renderNow:()=>renderNow()});
// Stored notices (new table, win): 'Entra' while the table is open, opening it like its Lobby button.
const noticeGame=room=>games.find(g=>g.room===room&&ongoing(g));
const chat=createChat({me:()=>identity,request,onError:err,refresh:()=>renderSocial()});
// Lobby bell: personal notices (stored by the server, or made here), outside the chat (see notices.js).
// «Entra» from the 3D notice board: close the 3D first, like a cabinet does, or the game opens hidden under it (analisi 9.4)
const openGameRoom=target=>{const g=noticeGame(target);if(!g)return;if(lobby3d?.active){lobby3d.hide();club.leave()}if(g.game==='golf')golf.open(target);else if(g.game==='f1')f1.open(target);else if(g.game==='biliardo')biliardo.open(target);else if(g.game==='risiko')risiko.open(target);else if(g.game==='pong')arcade.openPong(target);else if(g.game==='moto-trial')moto.open(target);else if(g.game==='binotto-gt')gt.open(target);else if(g.game==='binotto-rally')rally.open(target);else if(g.game==='sbinno-kart')kart.open(target);else if(g.game==='ruggine-89')ruggine.open(target);else openRoom(target,false).then(()=>{if(room===target)selectPage('game')})};
const notices=createNotices({me:()=>identity,isOpen:target=>!!noticeGame(target),open:openGameRoom});
// Lobby B: chips for games and rooms, game notices inside the chat (see lobby-chips.js).
createLobbyChips({notice:item=>notices.add(item)});
const board=createChessBoard({get:()=>({state,mine:state.players.findIndex(p=>p.id===credentials.player),active:canMove(),replayPly,frame:replayPly!==null&&replayFrames[replayPly]?replayFrames[replayPly]:null}),send:move=>sendMove(move),rerender:()=>renderBoard()});
// Overlays with their own iframe and socket (see *-link.js). Dependencies are wrapped: some are defined further down.
const linkBase={tg,token:()=>session.token(),me:()=>identity,request,onError:err,enterFullscreen:()=>enterFullscreen(),sendPresence:()=>sendPresence(),safeInsets,away:()=>tgAway};
const moto=createMotoLink(linkBase)
// Ruggine 89 in più giocatori (docs/ruggine-89.md): la gara nel suo riquadro; da soli resta nel riquadro arcade
const ruggine=createRuggineLink({...linkBase,games:()=>games});
const gt=createGTLink({...linkBase,lobby:()=>lobby3d,liveSend:msg=>{if(lobbyWS?.readyState===1)lobbyWS.send(JSON.stringify(msg))}});
// Binotto Rally: stesso collegamento di GT (cabinati da guida 3 e 4, docs/binotto-rally.md)
const rally=createGTLink({...linkBase,lobby:()=>lobby3d,liveSend:msg=>{if(lobbyWS?.readyState===1)lobbyWS.send(JSON.stringify(msg))},gioco:'binotto-rally'});
// Sbinno Kart: stesso collegamento, senza cabinati per ora (docs/kart.md)
const kart=createGTLink({...linkBase,lobby:()=>lobby3d,gioco:'sbinno-kart'});
// Binotto GT ai cabinati della Lobby 3D: la corsa di chi è già seduto a un altro cabinato (docs/binotto-gt.md, tappa 3)
// (cabinati 1 e 2 per GT, 3 e 4 per il rally: numeri 0-1 e 2-3 nella posa)
const vicini=(gioco,cab)=>{const me=String(identity?.id??''),u=(onlineUsers||[]).find(u=>u.clubPose?.station==='binotto-gt'&&cab.includes(u.clubPose.slot|0)&&String(u.id)!==me&&u.viewingRoom&&games.some(g=>g.room===u.viewingRoom&&g.game===gioco));return u?u.viewingRoom:null};
const gtVicini=()=>vicini('binotto-gt',[0,1]),rallyVicini=()=>vicini('binotto-rally',[2,3]);
// "Tocca a te" messages from the bot: Lobby invite, Settings switch, opening a table from the message (see turn-alerts.js).
const alerts=initTurnAlerts({tg,request:(path,data)=>request(path,data),onError:msg=>err(msg)});
const golf=createGolfLink({...linkBase,games:()=>games,roomClosed:selected=>{games=games.filter(game=>game.room!==selected);renderLobby();selectPage('lobby')}});
const arcade=createArcadeLink({...linkBase,readAppearance,refreshSession:()=>refreshSession(),renderNow:()=>renderNow(),selectPage:page=>selectPage(page)});
// F1 on paper! (public/gara/): draw a track and race it in 3D, vs the AI or on the same phone (see f1-link.js).
const f1=createF1Link({...linkBase,games:()=>games,roomClosed:selected=>{games=games.filter(game=>game.room!==selected);renderLobby();selectPage('lobby')}});
// Biliardo (public/biliardo/): sala giochi 3D, palla 8, snooker, 5 birilli e boccette; online a due (see biliardo-link.js).
const biliardo=createBiliardoLink({...linkBase,games:()=>games,roomClosed:selected=>{games=games.filter(game=>game.room!==selected);renderLobby();selectPage('lobby')}});
// Risiko (public/risiko/, docs/risiko.md): 26 mappe, contro il computer, sullo stesso telefono o online (risiko-link.js).
const risiko=createRisikoLink({...linkBase,lega:async()=>portafoglioApp.inLega()||joinLeague(),games:()=>games,roomClosed:selected=>{games=games.filter(game=>game.room!==selected);renderLobby();selectPage('lobby')}});
initCatalog();
// Lobby 3D (public/lobby3d/), la Lobby principale: preparazione, apertura e riapertura in club-3d.js; qui sotto
// (lobby3dOptions) cosa la collega al resto dell'app.
let sharedTableVolume=80,lobby3d=null,lastLobby=null;
// mini app ridotta a icona in Telegram (deactivated): come app nascosta, anche se il telefono non nasconde la pagina
let tgAway=false;
let clubStation=null;
// la radio del bancone suona nella Lobby 3D e nel Lunapark: la stessa, uguale dappertutto, con un volume solo (scelta
// del proprietario, 3 dicembre 2026). Nel parco la Lobby 3D è spenta e non può più abbassarla: torna piena
function clubAudio(){
 const r=window.binottolandClubRadio;
 r?.sync((!!lobby3d?.active||lunaparkPonte.lunaOpen) && !document.hidden && !tgAway,clubStation);
 if(lunaparkPonte.lunaOpen)r?.setClubGain?.(1);
}
function clubVisibility(){sendPresence();clubAudio()}
document.addEventListener('visibilitychange',clubVisibility);
// flipper: inizio e punteggio della partita. Se in quel momento la Lobby è scollegata restano in coda (lobby-link.js)
// e partono appena si ricollega, poco dopo la presenza; prima andavano persi.
  const portafoglioApp = createWallet({ $, request, tg, get lobby3d() { return lobby3d; }, set lobby3d(v) { lobby3d = v; }, me: () => identity, send: m => lobbyLink.send(m) });
  const { paidWallet, setCatInfo, setSecretDoor, setWallet } = portafoglioApp;
function pinballSend(msg){lobbyLink.send(msg,m=>m.type===msg.type&&m.table===msg.table)}
const club=createClub3D({$,err,trace,options:()=>lobby3dOptions(),errAt:()=>errAt,accessFailed:()=>accessFailed,get lobby3d(){return lobby3d},set lobby3d(v){lobby3d=v}});
const {makeLobby3D}=club;
// cosa collega la Lobby 3D al resto dell'app (letto quando la 3D si costruisce)
function lobby3dOptions(){
 return{stoolLayout:()=>lastLobby?.stools||{},stoolSend:msg=>{if(lobbyWS?.readyState!==1)return false;lobbyWS.send(JSON.stringify(msg));return true},tableVolume:()=>sharedTableVolume,peers:()=>onlineUsers,poseChanged:()=>sendPresence(),me:()=>identity,balillaSend:msg=>{if(lobbyWS?.readyState===1)lobbyWS.send(JSON.stringify(msg))},rouletteSend:msg=>{if(lobbyWS?.readyState===1)lobbyWS.send(JSON.stringify(msg))},pinballLiveSend:msg=>{if(lobbyWS?.readyState===1)lobbyWS.send(JSON.stringify(msg))},gallery:arcade.gallery,enterGallery:arcade.enterGallery,clubVisibility,projection:()=>cinema.projection(),clubStream:cinema.clubStream,sit:id=>cinema.open(id),tune:()=>window.binottolandClubRadio?.choose(station=>{
 if(lobbyWS?.readyState!==1)return false;
 lobbyWS.send(JSON.stringify({type:'club-radio',station}));return true;
}),enterZone:()=>enterZone(),enterLunapark:()=>enterLunapark(),games:()=>[...document.querySelectorAll('#page-games .catalog-card')].filter(c=>!c.hidden).map(c=>c.dataset.game),open:key=>openGame(key,{paid:true}),modi:key=>modiGioco(key),gioca:(key,modo,paid)=>giocaModo(key,modo,paid),openGT:()=>{gt.daCabinato(gtVicini());openGame('binotto-gt')},gt:()=>gt,gtGioca:m=>gt.gioca(m,gtVicini()),rally:()=>rally,rallyGioca:m=>rally.gioca(m,rallyVicini()),gtLiveSend:msg=>{if(lobbyWS?.readyState===1)lobbyWS.send(JSON.stringify(msg))},openSettings:()=>$('tab-settings').click(),openGames:()=>$('tab-games').click(),board:()=>lastLobby,tables:()=>games,token:()=>session.token(),pinballTop:kind=>(kind==='gt'?lastLobby?.pinballTopGT:lastLobby?.pinballTop)||[],slotJackpot:()=>lastLobby?.slotJackpot,slotJackpots:()=>lastLobby?.slotJackpots,pinballStart:kind=>pinballSend({type:'pinball-start',table:kind==='gt'?'gt':'gp'}),pinballScore:(score,kind)=>pinballSend({type:'pinball-score',score,table:kind==='gt'?'gt':'gp'}),wallet:()=>portafoglioApp.walletState,secretDoor:()=>portafoglioApp.secretDoorState,catInfo:()=>portafoglioApp.catInfo,jukeboxSend:msg=>{if(lobbyWS?.readyState!==1)return false;lobbyWS.send(JSON.stringify(msg));return true},portaleAttivo:()=>true,portaleSend:k=>{if(lobbyWS?.readyState!==1)return false;lobbyWS.send(JSON.stringify({type:'portale',k}));return true},secretDoorSend:open=>lobbyLink.send({type:'secret-door',open:!!open}),salaPoker:()=>portafoglioApp.salaPokerState,salaPokerSend:m=>lobbyLink.send({...m,type:'sala-poker'},()=>false),salaPokerPref:m=>lobbyLink.send({...m,type:'sala-poker-pref'},()=>false),luciBase:()=>portafoglioApp.luciBaseState,luciBaseSend:valori=>lobbyLink.send({type:'luci-base',valori}),rigaComando:()=>portafoglioApp.commandLine,bar:()=>portafoglioApp.barState,cinemaPreferiti:()=>cinema.preferiti(),barSend:m=>lobbyLink.send({...m,type:'bar'},()=>false),walletSend:msg=>lobbyLink.send(msg,()=>false),league:()=>request('/api/league',{}).then(w=>{setWallet(w);return true}).catch(e=>{err(e.message);return false}),record:d=>request('/api/record',d.win===true?{game:d.game,win:true}:{game:d.game,score:d.score}).then(setWallet).catch(()=>{}),notices:()=>notices.items(),noticesSeen:()=>notices.seen(),awake:()=>tgBack(),launched:()=>{club.launched();sendPresence()},exit:()=>{club.exit();sendPresence()}};
}
  const { enterZone } = createZoneBridge({ $, clubAudio, err, makeLobby3D, sendPresence, get lobby3d() { return lobby3d; }, set lobby3d(v) { lobby3d = v; }, get lobby3dBack() { return club.back; }, set lobby3dBack(v) { club.back = v; }, get lobby3dIdle() { return club.idle; }, set lobby3dIdle(v) { club.idle = v; }, get sessionToken() { return session.token(); } });
  const lunaparkPonte = createLunaparkBridge({ $, clubAudio, err, makeLobby3D, paidWallet, request, sendPresence, get identity() { return identity; }, set identity(v) { identity = v; }, get lobby3d() { return lobby3d; }, set lobby3d(v) { lobby3d = v; }, get lobby3dBack() { return club.back; }, set lobby3dBack(v) { club.back = v; }, get lobby3dIdle() { return club.idle; }, set lobby3dIdle(v) { club.idle = v; }, get onlineUsers() { return onlineUsers; }, set onlineUsers(v) { onlineUsers = v; }, get walletState() { return portafoglioApp.walletState; }, set walletState(v) { portafoglioApp.walletState = v; } });
  const { enterLunapark, noteServerClock, sendLunaPeers } = lunaparkPonte;
let simSummary=null,simSummaryAt=0;
// Binotto Simulator summary for "Adesso": at most once a minute, only with the Lobby visible.
async function loadSimSummary(force=false){
 if(!identity||!session.token()||document.hidden||(!force&&Date.now()-simSummaryAt<60000))return;
 simSummaryAt=Date.now();
 try{simSummary=await request('/api/simulator/summary');renderNow()}catch{}
}
setInterval(()=>{if(!$('page-game')?.hidden)loadSimSummary()},15000);
let identity=null,onlineUsers=[];
function seat(id){const old=read('binotto-'+id,{});return identity?{...old,player:identity.player}:old}
let replayFrames=[],replayPly=null,replayTimer=null,replayRevision=null,replayLoading=false;
let room=null,state=null,ws=null,retry=null,busy=false,credentials={},games=[],lobbyWS=null,roomEpoch=0;
$('name').textContent='Accesso Telegram…';
history.replaceState(null,'',location.pathname);
// gli errori si vedono anche dentro la Lobby 3D (prima finivano nella pagina sotto, coperta dalla 3D)
let errAt=0;
function err(s){$('error').textContent=s;if(s){trace('ERROR',s);errAt=Date.now();if(lobby3d?.active)lobby3d.notice?.(s)}}
async function joinLeague(){
 // nella Lobby 3D il riquadro della Lega (lobby3d.leaguePrompt), che si iscrive da solo; fuori la domanda del telefono
 if(lobby3d?.active&&lobby3d.leaguePrompt)return lobby3d.leaguePrompt();
 if(!confirm('Per giocare ai tavoli ci si iscrive alla Lega Giochi Binottoland: 1 BTN a settimana, pagato in anticipo, con rinnovo automatico ogni 7 giorni. Ti iscrivi?'))return false;
 try{setWallet(await request('/api/league',{}));return true}catch(e){err(e.message);return false}
}
const boardState=()=>state?.naval||state?.briscola||state?.scarabeo||state?.scopa||state?.uno||state?.connect4||state?.checkers||state?.chess;
// Long-turn tables: time left to move (after half of it the bot has sent a reminder: shown highlighted).
function renderTurnClock(){
 const el=$('turn-clock'),c=state?.clock;
 el.hidden=!c||state.phase!=='playing';if(el.hidden)return;
 el.textContent='⏳ Tempo per muovere: '+timeLeft(c.deadline-Date.now());el.classList.toggle('late',!!c.reminded);
}
setInterval(()=>{if(!$('table').hidden&&state?.clock)renderTurnClock()},60000);
  const { canSit, ownedGame, renderLobby, renderNow, renderProfile } = createClassicLobby({ $, arcade, biliardo, risiko, cinema, f1, golf, loadSimSummary, moto, gt, rally, kart, ruggine, notices, openGameRoom, refreshDebug, seat, selectPage, tg, get games() { return games; }, set games(v) { games = v; }, get identity() { return identity; }, set identity(v) { identity = v; }, get openRoom() { return openRoom; }, get renderArchive() { return renderArchive; }, get renderSocial() { return renderSocial; }, get room() { return room; }, set room(v) { room = v; }, get simSummary() { return simSummary; }, set simSummary(v) { simSummary = v; } });
  const { connect, discardResult, leaveRoom, openRoom, render, showLobby, stopRoom } = createTableView({ $, api, arcade, biliardo, risiko, board, boardState, canMove, canSit, chat, err, f1, golf, moto, gt, rally, kart, ruggine, refreshDebug, renderBoard, renderLobby, renderTurnClock, renderTutorial, request, seat, sendPresence, get busy() { return busy; }, set busy(v) { busy = v; }, get credentials() { return credentials; }, set credentials(v) { credentials = v; }, get games() { return games; }, set games(v) { games = v; }, get identity() { return identity; }, set identity(v) { identity = v; }, get loadReplay() { return loadReplay; }, get renderSeries() { return renderSeries; }, get renderSpectators() { return renderSpectators; }, get replayFrames() { return replayFrames; }, set replayFrames(v) { replayFrames = v; }, get replayLoading() { return replayLoading; }, set replayLoading(v) { replayLoading = v; }, get replayPly() { return replayPly; }, set replayPly(v) { replayPly = v; }, get replayRevision() { return replayRevision; }, set replayRevision(v) { replayRevision = v; }, get retry() { return retry; }, set retry(v) { retry = v; }, get room() { return room; }, set room(v) { room = v; }, get roomEpoch() { return roomEpoch; }, set roomEpoch(v) { roomEpoch = v; }, get sessionToken() { return session.token(); }, get state() { return state; }, set state(v) { state = v; }, get stopReplay() { return stopReplay; }, get ws() { return ws; }, set ws(v) { ws = v; } });
// Collegamento della Lobby: apertura, «ping», riapertura solo se chiuso o muto e coda dei messaggi stanno in
// lobby-link.js (provato in tests/lobby-link.test.mjs); qui solo cosa fa l'app quando succede.
const lobbyLink=createLobbyLink({
 open:()=>new WebSocket(location.origin.replace(/^http/,'ws')+'/api/lobby/ws',['checkmate',session.token()]),
 enabled:()=>!!session.token(),
 visible:()=>!document.hidden,
 hooks:{
  beat:()=>{sendPresence();lobbyLink.send({type:'wallet'})}, // anche il saldo: premi arrivati dal server
  before:()=>cinema.connect(),
  created:socket=>{lobbyWS=socket},
  // il server dimentica sgabello e posto al balilla del collegamento vecchio: il telefono si rimette d'accordo
  dropped:()=>lobby3d?.stoolDisconnected(),
  opened:()=>{bootStep('sala','');$('lobby-connection').textContent='● In diretta';lobbyLink.send({type:'wallet'});trace('WS','Sala partite collegata');$('lobby-connection').dataset.live='true';sendPresence();lobby3d?.lobbyReconnected?.();lobby3d?.connection?.(true);renderSocial()},
  message:lobbyMessage,
  error:()=>trace('ERROR','Connessione sala partite'),
  closed:()=>{lobby3d?.stoolDisconnected();lobby3d?.connection?.(false);clubStation=null;clubAudio();trace('WS','Sala disconnessa · nuovo tentativo tra 4 s');$('lobby-connection').textContent='Riconnessione…';$('lobby-connection').dataset.live='false';renderSocial()},
  trace:text=>trace('WS',text)
 }
});
const lobbyAlive=()=>lobbyLink.alive(),connectLobby=()=>lobbyLink.connect();
// colori del personaggio e posto: arrivano con l'elenco intero, non con i movimenti (lobby-hub.js POSE_LOOK, stessa lista)
const POSE_LOOK=['shirt','shorts','accent','hair','skin','accessori','capi','slot','mode','pair'];
const poseLook=p=>p?Object.fromEntries(POSE_LOOK.filter(k=>k in p).map(k=>[k,p[k]])):{};
function lobbyMessage(raw){
 const e={data:raw};try{const data=JSON.parse(e.data);if(data.type==='stool-result'){lobby3d?.stoolResult(data);return}if(data.type==='club-back'){if(!data.stool)lobby3d?.stoolDisconnected();lobby3d?.lobbyReconnected?.();return}if(data.type==='balilla'){lobby3d?.balillaState(data);return}if(data.type==='roulette'||data.type==='roulette-no'){window.dispatchEvent(new CustomEvent('binottoland-roulette',{detail:data}));return}if(data.type==='blackjack'||data.type==='blackjack-no'){window.dispatchEvent(new CustomEvent('binottoland-blackjack',{detail:data}));return}if(data.type==='poker'||data.type==='poker-no'){window.dispatchEvent(new CustomEvent('binottoland-poker',{detail:data}));return}if(data.type==='airhockey'){window.dispatchEvent(new CustomEvent('binottoland-airhockey',{detail:data}));return}if(data.type==='jukebox'||data.type==='jukebox-no'){window.dispatchEvent(new CustomEvent('binottoland-jukebox',{detail:data}));return}if(data.type==='portale'){window.dispatchEvent(new CustomEvent('binottoland-portale',{detail:data}));return}if(data.type==='pingpong'){window.dispatchEvent(new CustomEvent('binottoland-pingpong',{detail:data}));return}if(data.type==='bowling'){window.dispatchEvent(new CustomEvent('binottoland-bowling',{detail:data}));return}if(data.type==='freccette'){window.dispatchEvent(new CustomEvent('binottoland-freccette',{detail:data}));return}if(data.type==='pinball-live'){lobby3d?.pinballLive?.(data);return}if(data.type==='gt-live'){window.dispatchEvent(new CustomEvent('binottoland-gt-live',{detail:data}));return}if(data.type==='sala-poker-pref'){window.dispatchEvent(new CustomEvent('binottoland-sala-pref',{detail:data}));return}if(data.type==='wallet'){setWallet(data);return}if(data.type==='users'){noteServerClock(data.now);setCatInfo(data.cat);onlineUsers=data.users||[];if(lastLobby)lastLobby.users=onlineUsers;sendLunaPeers();if(lobby3d?.active)socialStale=true;else renderSocial();return}
   // movimenti: solo le pose cambiate (analisi Fable, area 12, M13); la lista delle persone non cambia, niente da ridisegnare
   if(data.type==='moves'){noteServerClock(data.now);setCatInfo(data.cat);if(Array.isArray(data.moves)){onlineUsers=(onlineUsers||[]).map(u=>{const m=data.moves.find(x=>x[0]===u.id);return m?{...u,clubPose:m[1]?{...poseLook(u.clubPose),...m[1]}:null}:u});if(lastLobby)lastLobby.users=onlineUsers;sendLunaPeers()}return}
   // un messaggio con un tipo che l'app non conosce non è l'elenco della Lobby: si ignora (analisi Fable, area 13, R2)
   if(typeof data.type==='string'||!Array.isArray(data.games))return;if(Number.isInteger(data.tableVolume)&&data.tableVolume!==sharedTableVolume){sharedTableVolume=data.tableVolume;lobby3d?.setTableVolume(sharedTableVolume)}clubStation=data.clubRadio??null;setSecretDoor(data);if(Number.isInteger(data.portale))window.dispatchEvent(new CustomEvent('binottoland-portale',{detail:{k:data.portale,tuo:false}}));setCatInfo(data.cat);clubAudio();games=data.games;renderLeaders(data);onlineUsers=data.users||[];sendLunaPeers();lastLobby=data;chat.set(data.messages);notices.set(data.notices);renderLobby();renderSocial()}catch{err('Elenco non valido.')}
}
function action(id,fn){$(id).onclick=async()=>{if(busy)return;busy=true;$(id).disabled=true;err('');try{await fn()}catch(e){err(e.message)}finally{busy=false;$(id).disabled=false;if(state)render(state)}}}
$('open-debug').onclick=()=>{show3DStats();selectPage('debug')};
// Debug → misure della Lobby 3D (fotogrammi, disegni, texture): restano accese su questo telefono finché le spegni
function show3DStats(){let on=false;try{on=localStorage.getItem('binottoland-3d-stats')==='1'}catch{}$('debug-3d-stats').textContent='Misure della Lobby 3D: '+(on?'accese':'spente');$('debug-3d-stats').setAttribute('aria-pressed',String(on));return on}
$('debug-3d-stats').onclick=()=>{const on=!show3DStats();try{localStorage.setItem('binottoland-3d-stats',on?'1':'0')}catch{}lobby3d?.stats?.(on);show3DStats()};
$('back-settings').onclick=()=>selectPage('settings');
// Settings: secondary pages, preferences, live preview, problem report, developer mode.
document.querySelectorAll('[data-back-settings]').forEach(b=>b.onclick=()=>selectPage('settings'));
$('open-archive').onclick=()=>{renderArchive();selectPage('archive')};
$('open-info').onclick=()=>selectPage('info');
const {renderThemePreview}=initSettings({appName:APP_NAME,tg,trace,events});
// Impostazioni → Backup: compare solo al proprietario (il server dice chi è); si aggiorna aprendo Impostazioni
const backupPanel=initBackupPanel({tg,request:(path,data)=>request(path,data)});
$('tab-settings')?.addEventListener('click',()=>{if(session.token())backupPanel.refresh()});
initGamesFilter(); // pagina Giochi: ricerca e filtri
  const { createGame, renderSeries } = createTableCreation({ $, action, api, cinema, connect, leaveRoom, lobbyAlive, render, renderLobby, selectPage, sendMove, sendPresence, staleTable, stopRoom, get busy() { return busy; }, set busy(v) { busy = v; }, get credentials() { return credentials; }, set credentials(v) { credentials = v; }, get room() { return room; }, set room(v) { room = v; }, get state() { return state; }, set state(v) { state = v; }, get stopReplay() { return stopReplay; }, get ws() { return ws; }, set ws(v) { ws = v; } });
function refreshDebug(){
 const entries=[['Interfaccia',APP_NAME],['Identità',identity?identity.name+' · Telegram verificato':'Non autenticato'],['Online',onlineUsers.length],['Partita',state?.number||'Sala partite'],['Partite elencate',games.length],['Stato',state?.phase||'Ingresso'],['Revisione',state?.revision??'—'],['Ruolo',state?(state.players.some(p=>p.id===credentials.player)?'Giocatore':'Spettatore'):'—'],['Connessione',(ws||lobbyWS)?(['In apertura','Connessa','In chiusura','Chiusa'][(ws||lobbyWS).readyState]):'Non attiva'],['Motore',state?.naval?'Battaglia navale':state?.briscola?'Briscola':state?.scarabeo?'Scarabeo':state?.scopa?'Scopa':state?.uno?'UNO':state?.connect4?'Forza 4':state?.checkers?'Dama italiana':state?.chess?'Scacchi':'Lobby'],['Viewport',innerWidth+' × '+innerHeight]];
 $('debug-info').replaceChildren();
 for(const [label,value] of entries){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=String(value);$('debug-info').append(dt,dd)}
}
function selectPage(page){
 $('draw-dialog').hidden=true;
 const activeTab=['debug','archive','info'].includes(page)?'settings':page;
 document.querySelectorAll('.tab').forEach(tab=>{const selected=tab.dataset.page===activeTab;tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1});
 document.querySelectorAll('.page').forEach(section=>section.hidden=section.id!=='page-'+page);
 if(page!=='game')stopReplay();trace('UI','Pagina '+page);
 if(page==='games'){loadLeaders();renderCatalog()}if(page==='debug')refreshDebug();if(page==='settings')renderThemePreview();if(page==='game'){loadSimSummary(true);chat.limit()}if(page==='game')requestAnimationFrame(fitBoard);
}
function navigate(page){
 if(busy)return;
 if(page==='game'||(state&&!ongoing(state)&&!state.archived))leaveRoom();
 selectPage(page);
}
document.querySelectorAll('.tab').forEach((tab,index,tabs)=>{
 tab.onclick=()=>navigate(tab.dataset.page);
 tab.onkeydown=event=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  event.preventDefault();
  const next=event.key==='Home'?0:event.key==='End'?tabs.length-1:(index+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
  tabs[next].focus();
  navigate(tabs[next].dataset.page);
 };
});
initThemes({onError:err,trace});
$('debug-refresh').onclick=async()=>{
 $('debug-result').textContent='Aggiornamento…';
 try{const health=await request('/api/health');trace('HEALTH','Server '+health.version);if(room){render(await api('state'));connect();$('debug-result').textContent='Stato aggiornato. Riconnessione avviata.'}else{connectLobby();$('debug-result').textContent='Riconnessione alla sala partite avviata.'}}catch(e){$('debug-result').textContent=e.message}refreshDebug();
};
function fitViewport(){
 const height=viewportHeight(tg,{innerHeight,visualHeight:window.visualViewport?.height,fullscreen:!!document.fullscreenElement});
 const insets=safeInsets(tg);applyInsets(document.documentElement,insets);
 moto.insets(insets);
 ruggine.insets(insets);
 gt.insets(insets);rally.insets(insets);kart.insets(insets);
 arcade.insets(insets);
 golf.insets(insets);
 f1.insets(insets);
 biliardo.insets(insets);
 risiko.insets(insets);
 cinema.post('insets',{insets});
 document.documentElement.style.setProperty('--app-height',height+'px');requestAnimationFrame(fitBoard);
}
for(const event of ['viewportChanged','safeAreaChanged','contentSafeAreaChanged','fullscreenChanged'])tg?.onEvent(event,fitViewport);
// Telegram 8.0+: mini app ridotta a icona o coperta. La 3D si ferma, la radio del club tace, il server ti segna assente.
// Su Telegram Desktop l'avviso arriva anche quando si clicca dentro la mini app (la pagina ha il fuoco): lì non vale.
// E qualunque tasto o tocco la risveglia, nel caso «activated» non arrivi mai.
function tgBack(){if(!tgAway)return;tgAway=false;avvisaRiquadri(false);lobby3d?.wake?.();sendPresence();clubAudio();lobbyAlive()}
tg?.onEvent('deactivated',()=>setTimeout(()=>{if(document.hasFocus()||document.hidden)return;tgAway=true;avvisaRiquadri(true,tgBack);stopReplay();sendPresence(true);clubAudio();lobby3d?.sleep?.()},400));
tg?.onEvent('activated',tgBack);
for(const type of ['pointerdown','keydown','focus'])window.addEventListener(type,tgBack,true);window.addEventListener('resize',fitViewport);document.addEventListener('fullscreenchange',fitViewport);document.addEventListener('webkitfullscreenchange',fitViewport);window.visualViewport?.addEventListener('resize',fitViewport);
fitViewport();refreshDebug();


function canMove(){if(replayPly!==null||state?.archived||state?.phase!=='playing'||busy)return false;const me=state.players.findIndex(p=>p.id===credentials.player);if(me<0)return false;if(state.scarabeo?.pending)return state.scarabeo.pending.by!==me&&!Object.hasOwn(state.scarabeo.pending.votes,me);if(state.naval?.phase==='placement')return !state.naval.ready[me];return state.turn===me}
function renderBoard(){
 $('naval-area').hidden=!state?.naval;$('briscola-area').hidden=!state?.briscola;
 if(state?.naval||state?.briscola){$('chess-area').hidden=true;$('uno-area').hidden=true;$('scarabeo-area').hidden=true;$('scopa-area').hidden=true;const ctx={active:canMove(),playing:state.phase==='playing',seat:state.players.findIndex(p=>p.id===credentials.player),players:state.players,room:state.matchId||room,round:state.series?.round||1,player:identity?.id,busy,game:state.game,move:a=>sendMove({...a,revision:state.revision})};if(state.naval)renderNaval(state.naval,ctx);else renderBriscola(state.briscola,ctx);return}
 $('scarabeo-area').hidden=!state?.scarabeo;$('scopa-area').hidden=!state?.scopa;
 if(state?.scarabeo||state?.scopa){$('chess-area').hidden=true;$('uno-area').hidden=true;const ctx={active:canMove(),playing:state.phase==='playing',seat:state.players.findIndex(p=>p.id===credentials.player),players:state.players,room:state.matchId||room,round:state.series?.round||1,player:identity?.id,busy,move:a=>sendMove({...a,revision:state.revision})};if(state.scarabeo)renderScarabeo(state.scarabeo,ctx);else renderScopa(state.scopa,ctx);return}
 $('uno-area').hidden=!state?.uno;if(state?.uno){$('chess-area').hidden=true;renderUno();return}
 $('move-strip').hidden=!!state?.checkers||!!state?.connect4;
 $('board').classList.toggle('connect4-board',!!state?.connect4);$('flip-board').hidden=!!state?.connect4;
 $('chess-area').hidden=!boardState();if(!boardState())return;
 if(state.connect4){renderConnect4();return;}
 $('board').setAttribute('aria-label',state.checkers?'Damiera italiana':'Scacchiera');
 if(state.checkers){board.renderCheckers();renderMoveStrip();return;}
 board.renderChess();
 renderMoveStrip();
}
function renderMoveStrip(){
 const strip=$('move-history'),atBottom=strip.scrollHeight-strip.scrollTop-strip.clientHeight<20;strip.replaceChildren();
 if(!state.moves.length)strip.textContent='Nessuna mossa.';
 for(let i=0;i<state.moves.length;i+=2){const span=document.createElement('span');span.textContent=(i/2+1)+'. '+state.moves[i].san+(state.moves[i+1]?' '+state.moves[i+1].san:'');if(replayPly!==null&&replayPly>i&&replayPly<=i+2)span.className='move-current';strip.append(span)}
 if(atBottom)strip.scrollTop=strip.scrollHeight;
 updateReplayControls();requestAnimationFrame(fitBoard);
}
function renderUno(){
 renderUnoTable(state,{mine:state.players.findIndex(p=>p.id===credentials.player),active:canMove(),busy,move:a=>sendMove({...a,revision:state.revision})});
}
function renderConnect4(){
 const view=replayPly!==null&&replayFrames[replayPly]?replayFrames[replayPly]:state.connect4;
 $('cancel-capture').hidden=true;
 drawConnect4($('board'),$('board-hint'),view,{phase:state.phase,replaying:replayPly!==null,active:canMove(),move:a=>sendMove({...a,revision:state.revision})});
 updateReplayControls();requestAnimationFrame(fitBoard);
}

function fitBoard(){
 if($('board'))$('board').style.width='100%';
}
async function sendMove(move){
 const unoCall=state?.phase==='playing'&&!busy&&!state.archived&&replayPly===null&&(move.kind==='uno'&&state.uno?.canDeclare||move.kind==='catch-uno'&&state.uno?.canCatch);
 if(!canMove()&&!unoCall)return;
 busy=true;board.clear();renderBoard();trace('MOVE',move.kind|| (move.path?move.path.join(' → '):move.from+' → '+move.to+(move.promotion?' = '+move.promotion:'')));
 const current=room;
 try{const result=await api('move',move);if(room===current)render(result)}
 catch(e){err(e.message);if(room===current)try{render(await api('state'))}catch(e2){staleTable(e2)}}
 finally{busy=false;if(room===current&&state)render(state)}
}
// Unexpected errors also reach the server logs (only once signed in; keepalive survives closing the app).
initDebugLog({report:error=>{if(session.token())fetch('/api/client-error',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.token()},body:JSON.stringify({...error,page:document.querySelector('.page:not([hidden])')?.id||'',version:APP_VERSION,platform:tg?.platform||'browser'})}).catch(()=>{})}});

  const { loadReplay, renderArchive, stopReplay, updateReplayControls } = createArchive({ $, APP_NAME, action, api, board, err, openRoom, render, renderBoard, renderLobby, request, selectPage, sendMove, showLobby, get games() { return games; }, set games(v) { games = v; }, get replayFrames() { return replayFrames; }, set replayFrames(v) { replayFrames = v; }, get replayLoading() { return replayLoading; }, set replayLoading(v) { replayLoading = v; }, get replayPly() { return replayPly; }, set replayPly(v) { replayPly = v; }, get replayRevision() { return replayRevision; }, set replayRevision(v) { replayRevision = v; }, get replayTimer() { return replayTimer; }, set replayTimer(v) { replayTimer = v; }, get room() { return room; }, set room(v) { room = v; }, get roomEpoch() { return roomEpoch; }, set roomEpoch(v) { roomEpoch = v; }, get state() { return state; }, set state(v) { state = v; } });
// Full screen, and on PC the Lobby button for window mode (see window-mode.js).
const {enterFullscreen}=initWindowMode(tg,$('window-mode'));
// accesso non riuscito: il messaggio (con Riprova / Apri in Telegram) compare dentro lo splash
let accessFailed=false;
// passi dell'avvio per lo splash (splash/intro.js li scrive sotto la barra): accesso e sala partite vanno in parallelo
function bootStep(key,text){(window.binottolandAvvio??={})[key]=text}
async function startSession(){
 enterFullscreen();
 accessFailed=false;
 try{
  bootStep('accesso','Accesso con Telegram');
  identity=await session.signIn();$('name').textContent=identity.name;renderProfile();$('auth-notice').hidden=true;
  trace('AUTH','Identità Telegram verificata');
  bootStep('accesso','Partite, chat e avvisi');
  const payload=await request('/api/lobby');setSecretDoor(payload);games=payload.games;onlineUsers=payload.users||[];chat.set(payload.messages);notices.set(payload.notices);renderLeaders(payload);setTimeout(()=>loadLeaders(),0);
  bootStep('accesso','');bootStep('sala','Collego la sala partite');
  renderLobby();$('app-shell').hidden=false;connectLobby();arcade.connectBlackboard();
  alerts.refresh();
  // Launched from a "tocca a te" message: straight to that table.
  const startRoom=alerts.startRoom();if(startRoom){bootStep('accesso','Apro il tavolo');try{await openRoom(startRoom);if(room===startRoom)selectPage('game')}catch(e){err(e.message)}finally{bootStep('accesso','')}}
 }catch(e){bootStep('accesso','');$('app-shell').hidden=true;accessFailed=true;window.binottolandAccessError?.(e.message,tg?.initData?startSession:null);trace('AUTH','Accesso non completato')}
}
// dopo un errore il tavolo si ricarica; se anche questo fallisce lo si dice (prima restava com'era, senza avvisi)
function staleTable(e){trace('ERROR','Stato del tavolo non aggiornato: '+e.message);err('Tavolo non aggiornato: controlla la connessione, riprovo da solo.')}
// lista delle persone della Lobby classica: con la 3D aperta è coperta, si ridisegna quando si torna (analisi Fable,
// area 12, M13); sendPresence parte anche quando la 3D si apre o si chiude
let socialStale=false;
function sendPresence(away=document.hidden||tgAway){
 if(socialStale&&!lobby3d?.active){socialStale=false;renderSocial()}
 if(lobbyWS?.readyState===1)lobbyWS.send(JSON.stringify({type:'presence',inClub:!!lobby3d?.active,pose:rally.conPosa(gt.conPosa(lobby3d?.pose()??lunaparkPonte.lunaPose??null)),room:arcade.pongRoom()||golf.room()||f1.room()||biliardo.room()||risiko.room()||moto.room()||gt.room()||rally.room()||kart.room()||ruggine.room()||room,away}));
}

  const { renderSocial, renderSpectators } = createPeopleList({ $, boardState, chat, discardResult, lobbyLink, openRoom, ownedGame, renderThemePreview, request, selectPage, sendPresence, tg, get identity() { return identity; }, set identity(v) { identity = v; }, get lobbyWS() { return lobbyWS; }, set lobbyWS(v) { lobbyWS = v; }, get onlineUsers() { return onlineUsers; }, set onlineUsers(v) { onlineUsers = v; }, get room() { return room; }, set room(v) { room = v; }, get state() { return state; }, set state(v) { state = v; } });
// Telegram Back: closes whichever overlay is open (the Binotto Simulator handles it itself once ready).
tg?.onEvent('backButtonClicked',()=>{
 if(arcade.visible())arcade.back();
 else if(f1.visible())f1.back();
 else if(biliardo.visible())biliardo.back();
 else if(risiko.visible())risiko.back();
 else if(cinema.visible())cinema.leave();
 else if(golf.visible())golf.close();
 else if(moto.visible())moto.close();
 else if(gt.visible())gt.close();else if(rally.visible())rally.close();else if(kart.visible())kart.close();
 else if(ruggine.visible())ruggine.close();
});

function renderTutorial(s){const box=$('tutorial-panel'),hint=s.tutorial;box.hidden=!hint;if(!hint)return;$('tutorial-title').textContent=hint.title;$('tutorial-text').textContent=hint.text;$('tutorial-reason').textContent=hint.reason;$('tutorial-move').hidden=!hint.action;$('tutorial-move').disabled=busy;$('tutorial-move').onclick=()=>sendMove({...hint.action,revision:state.revision});}
const loadLeaders=createLeaderboardLoader({request,onError:err,ready:()=>!!session.token()});



startSession();
