import {renderScopa} from './scopa-ui.js';
import {renderNaval,renderBriscola} from './sea-cards-ui.js';
import {renderScarabeo} from './board-games-ui.js';
import {safeInsets,applyInsets,viewportHeight} from './safe-area.js';
import {campaignInfo} from './golf/courses.js?v=d38be2cad9';
import {readAppearance} from './appearance.js?v=784dba932c';
import './avatar-figure.js?v=431b9b840c';
import {initCatalog,renderCatalog,openGame,setPayGate,markCoinButtons} from './games-catalog.js?v=a684bcc034';
import {COIN_GAMES,INSERT_COIN} from './coin-games.js?v=4614cc3253';
import {installSwipe} from './swipe.js?v=1e6e396f97';
import {initWindowMode} from './window-mode.js?v=4861da0434';
import {pref,setPref,read,save} from './prefs.js?v=bd123656a4';
import {events,trace,initDebugLog} from './debug-log.js?v=16c37bf5dd';
import {gameTitle,staged,gameLimits,ongoing,isLongTurn,LONG_LIMIT} from './game-info.js?v=73bc3b30d6';
import {renderMyGames,myTables,timeLeft} from './my-games.js?v=1a702a0cd5';
import {pieceNames,pieceSvg,position,checkerSvg,unoNames,unoSymbols,unoCard} from './pieces.js?v=fa35e21be7';
import {initThemes} from './themes.js?v=b6682dff0c';
import {initSettings} from './settings.js?v=97a18f0314';
import {createLobbyLink} from './lobby-link.js?v=8830b3ec85';
import {initGamesFilter} from './games-filter.js?v=3118189233';
import {renderLeaders,createLeaderboardLoader} from './leaderboard.js?v=f16feaa641';
import {createCinemaLobby} from './cinema-lobby.js?v=45a50014c0';
import {makeAvatar} from './avatar.js?v=7a059821b4';
import {createChat} from './chat.js?v=f139a08339';
import {createLobbyChips} from './lobby-chips.js?v=34f547ad4a';
import {createNotices} from './notices.js?v=2da209359f';
import {renderUno as renderUnoTable} from './uno-ui.js?v=1ab74ee73d';
import {renderConnect4 as drawConnect4} from './connect4-ui.js?v=5be07b8991';
import {createChessBoard} from './chess-board.js?v=f92d78d981';
import {createMotoLink} from './moto-link.js?v=46205e47fb';
import {createZonaLink} from './zona-link.js?v=b8e8ed14d4';
import {createGolfLink} from './golf-link.js?v=3f3958e0a2';
import {createArcadeLink} from './arcade-link.js?v=c00e8f40dd';
import {createF1Link} from './f1-link.js?v=b8d752024d';
import {createBiliardoLink} from './biliardo-link.js?v=2b2c975586';
import {initTurnAlerts} from './turn-alerts.js?v=e295946a10';
import {initBackupPanel} from './backup-panel.js?v=916a596819';
import { MSG } from './messages.js?v=3be0dc6ab5';
import { createLunaparkBridge } from './lunapark-ponte.js?v=d965508710';
import { createZoneBridge } from './zona-ponte.js?v=f8cf1aa355';
import { createWallet } from './portafoglio-app.js?v=22a75420e4';
import { createPeopleList } from './presenze.js?v=250d030876';
import { createArchive } from './archivio.js?v=5d9e273050';
import { createTableCreation } from './creazione-tavoli.js?v=b3ef06edb8';
import { createTableView } from './tavolo-app.js?v=36ee3c627f';
import { createClassicLobby } from './lobby-classica.js?v=214b025937';
// The test environment (binottoland-motore-staging) shows a label, so it is never mistaken for the real app.
if(/-staging\./.test(location.hostname))document.documentElement.dataset.env='staging';
const tg=window.Telegram?.WebApp;tg?.ready();tg?.expand();
if(tg?.platform==='android')document.documentElement.dataset.telegramPlatform='android';
// Version shown in Informazioni, Debug and problem reports. Increase it at every release.
const APP_VERSION='1.0.88',APP_NAME='Binottoland Playground '+APP_VERSION;
const $=id=>document.getElementById(id);
// Cinema rooms, socket and iframe (see cinema-lobby.js). Dependencies are wrapped: some are defined further down.
const cinema=createCinemaLobby({projectionChanged:()=>lobby3d?.syncProjection(),tg,token:()=>sessionToken,readAppearance,safeInsets,enterFullscreen:()=>enterFullscreen(),leaveRoom:()=>leaveRoom(),selectPage:page=>selectPage(page),renderNow:()=>renderNow()});
// Stored notices (new table, win): 'Entra' while the table is open, opening it like its Lobby button.
const noticeGame=room=>games.find(g=>g.room===room&&ongoing(g));
const chat=createChat({me:()=>identity,request,onError:err,refresh:()=>renderSocial()});
// Lobby bell: personal notices (stored by the server, or made here), outside the chat (see notices.js).
// «Entra» from the 3D notice board: close the 3D first, like a cabinet does, or the game opens hidden under it (analisi 9.4)
const openGameRoom=target=>{const g=noticeGame(target);if(!g)return;if(lobby3d?.active){lobby3d.hide();lobby3dBack=Date.now();lobby3dIdle=0}if(g.game==='golf')golf.open(target);else if(g.game==='f1')f1.open(target);else if(g.game==='biliardo')biliardo.open(target);else if(g.game==='pong')arcade.openPong(target);else if(g.game==='moto-trial')moto.open(target);else openRoom(target,false).then(()=>{if(room===target)selectPage('game')})};
const notices=createNotices({me:()=>identity,isOpen:target=>!!noticeGame(target),open:openGameRoom});
// Lobby B: chips for games and rooms, game notices inside the chat (see lobby-chips.js).
createLobbyChips({notice:item=>notices.add(item)});
const board=createChessBoard({get:()=>({state,mine:state.players.findIndex(p=>p.id===credentials.player),active:canMove(),replayPly,frame:replayPly!==null&&replayFrames[replayPly]?replayFrames[replayPly]:null}),send:move=>sendMove(move),rerender:()=>renderBoard()});
// Overlays with their own iframe and socket (see *-link.js). Dependencies are wrapped: some are defined further down.
const linkBase={tg,token:()=>sessionToken,me:()=>identity,request,onError:err,enterFullscreen:()=>enterFullscreen(),sendPresence:()=>sendPresence(),safeInsets,away:()=>tgAway};
const moto=createMotoLink(linkBase);
// "Tocca a te" messages from the bot: Lobby invite, Settings switch, opening a table from the message (see turn-alerts.js).
const alerts=initTurnAlerts({tg,request:(path,data)=>request(path,data),onError:msg=>err(msg)});
const golf=createGolfLink({...linkBase,games:()=>games,roomClosed:selected=>{games=games.filter(game=>game.room!==selected);renderLobby();selectPage('lobby')}});
const arcade=createArcadeLink({...linkBase,readAppearance,refreshSession:()=>refreshSession(),renderNow:()=>renderNow(),selectPage:page=>selectPage(page)});
// F1 on paper! (public/gara/): draw a track and race it in 3D, vs the AI or on the same phone (see f1-link.js).
const f1=createF1Link({...linkBase,games:()=>games,roomClosed:selected=>{games=games.filter(game=>game.room!==selected);renderLobby();selectPage('lobby')}});
// Biliardo (public/biliardo/): sala giochi 3D, palla 8, snooker, 5 birilli e boccette; online a due (see biliardo-link.js).
const biliardo=createBiliardoLink({...linkBase,games:()=>games,roomClosed:selected=>{games=games.filter(game=>game.room!==selected);renderLobby();selectPage('lobby')}});
initCatalog();
// Lobby 3D (public/lobby3d/): è la Lobby principale. Lavagna = Settings, bacheca = chat, avvisi e classifica,
// tavoli = Biliardo, cabinati = giochi arcade: apre le schermate che ci sono già e torna da sola quando le chiudi.
// Il tasto "Lobby classica" passa al 2D: la scelta (2D o 3D) resta ricordata su questo telefono in ogni caso,
// anche entrando e uscendo dai giochi. Chiave: '0' = 2D; assente o '1' = 3D.
const LOBBY3D_KEY='binottoland-lobby3d';let sharedTableVolume=80,lobby3d=null,lobby3dBack=0,lobby3dIdle=0,lastLobby=null;
// la 3D non è partita su questo telefono (WebGL assente o rotto): per questa sessione si resta nella Lobby classica,
// senza riprovare da soli ogni secondo (si riprova solo dal tasto «Lobby 3D»)
let lobby3dFailed=false;try{lobby3dFailed=sessionStorage.getItem('binottoland-3d-failed')==='1'}catch{}
const want3D=()=>{if(lobby3dFailed)return false;try{return localStorage.getItem(LOBBY3D_KEY)!=='0'}catch{return true}};
// mini app ridotta a icona in Telegram (deactivated): come app nascosta, anche se il telefono non nasconde la pagina
let tgAway=false;
const lobbyIdle=()=>!$('page-game').hidden&&!$('lobby').hidden&&![...document.querySelectorAll('[id$="-overlay"]')].some(o=>!o.hidden)&&$('game-sheet')?.hidden!==false&&!document.querySelector('dialog[open]');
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
  const portafoglioApp = createWallet({ $, request, tg, get lobby3d() { return lobby3d; }, set lobby3d(v) { lobby3d = v; } });
  const { paidWallet, setCatInfo, setSecretDoor, setWallet } = portafoglioApp;
function pinballSend(msg){lobbyLink.send(msg,m=>m.type===msg.type&&m.table===msg.table)}
// la Lobby 3D si prepara (modelli, texture, luci) anche nascosta: parte già durante lo splash, poi si mostra
async function makeLobby3D(){
 try{return await buildLobby3D()}catch(e){
  lobby3dFailed=true;try{sessionStorage.setItem('binottoland-3d-failed','1')}catch{}
  document.documentElement.classList.remove('boot');trace('3D','Lobby 3D non disponibile: '+e.message);throw e
 }
}
async function buildLobby3D(){
 if(!lobby3d){const m=await import('./lobby3d/lobby3d.js?v=886e8d84ed');lobby3d=m.createLobby3D({stoolLayout:()=>lastLobby?.stools||{},stoolSend:msg=>{if(lobbyWS?.readyState!==1)return false;lobbyWS.send(JSON.stringify(msg));return true},tableVolume:()=>sharedTableVolume,peers:()=>onlineUsers,poseChanged:()=>sendPresence(),me:()=>identity,balillaSend:msg=>{if(lobbyWS?.readyState===1)lobbyWS.send(JSON.stringify(msg))},gallery:arcade.gallery,enterGallery:arcade.enterGallery,clubVisibility,projection:()=>cinema.projection(),clubStream:cinema.clubStream,sit:id=>cinema.open(id),tune:()=>window.binottolandClubRadio?.choose(station=>{
 if(lobbyWS?.readyState!==1)return false;
 lobbyWS.send(JSON.stringify({type:'club-radio',station}));return true;
}),enterZone:()=>enterZone(),enterLunapark:()=>enterLunapark(),games:()=>[...document.querySelectorAll('#page-games .catalog-card')].filter(c=>!c.hidden).map(c=>c.dataset.game),open:key=>openGame(key,{paid:true}),openSettings:()=>$('tab-settings').click(),openGames:()=>$('tab-games').click(),board:()=>lastLobby,tables:()=>games,token:()=>sessionToken,pinballTop:kind=>(kind==='gt'?lastLobby?.pinballTopGT:lastLobby?.pinballTop)||[],slotJackpot:()=>lastLobby?.slotJackpot,pinballStart:kind=>pinballSend({type:'pinball-start',table:kind==='gt'?'gt':'gp'}),pinballScore:(score,kind)=>pinballSend({type:'pinball-score',score,table:kind==='gt'?'gt':'gp'}),wallet:()=>portafoglioApp.walletState,secretDoor:()=>portafoglioApp.secretDoorState,catInfo:()=>portafoglioApp.catInfo,secretDoorSend:open=>lobbyLink.send({type:'secret-door',open:!!open}),walletSend:msg=>lobbyLink.send(msg,()=>false),league:()=>request('/api/league',{}).then(w=>{setWallet(w);return true}).catch(e=>{err(e.message);return false}),record:d=>request('/api/record',d.win===true?{game:d.game,win:true}:{game:d.game,score:d.score}).then(setWallet).catch(()=>{}),notices:()=>notices.items(),noticesSeen:()=>notices.seen(),awake:()=>tgBack(),launched:()=>{lobby3dBack=Date.now();lobby3dIdle=0;fromGame3D=true;gameSeen3D=!lobbyIdle();sendPresence()},exit:()=>{lobby3dBack=0;try{localStorage.setItem(LOBBY3D_KEY,'0')}catch{}document.documentElement.classList.remove('boot');sendPresence()}})}
 return lobby3d;
}
  const { enterZone } = createZoneBridge({ $, clubAudio, err, makeLobby3D, sendPresence, get lobby3d() { return lobby3d; }, set lobby3d(v) { lobby3d = v; }, get lobby3dBack() { return lobby3dBack; }, set lobby3dBack(v) { lobby3dBack = v; }, get lobby3dIdle() { return lobby3dIdle; }, set lobby3dIdle(v) { lobby3dIdle = v; }, get sessionToken() { return sessionToken; }, set sessionToken(v) { sessionToken = v; } });
  const lunaparkPonte = createLunaparkBridge({ $, clubAudio, err, makeLobby3D, paidWallet, request, sendPresence, get identity() { return identity; }, set identity(v) { identity = v; }, get lobby3d() { return lobby3d; }, set lobby3d(v) { lobby3d = v; }, get lobby3dBack() { return lobby3dBack; }, set lobby3dBack(v) { lobby3dBack = v; }, get lobby3dIdle() { return lobby3dIdle; }, set lobby3dIdle(v) { lobby3dIdle = v; }, get onlineUsers() { return onlineUsers; }, set onlineUsers(v) { onlineUsers = v; }, get walletState() { return portafoglioApp.walletState; }, set walletState(v) { portafoglioApp.walletState = v; } });
  const { enterLunapark, noteServerClock, sendLunaPeers } = lunaparkPonte;
async function openLobby3D(){
 try{localStorage.setItem(LOBBY3D_KEY,'1')}catch{}
 const recent=Date.now()-errAt<10000?$('error').textContent:'';
 await makeLobby3D();
 lobby3d.show();
 if(recent)lobby3d.notice?.(recent);
 document.documentElement.classList.remove('boot');
}
// splash: legge quanto manca al caricamento della Lobby 3D (null se non si usa la 3D)
// pronta = caricata e già aperta (sotto lo splash): così finito lo splash si è subito dentro, senza altre attese
const pageFree=()=>!$('page-game').hidden&&!$('lobby').hidden&&![...document.querySelectorAll('[id$="-overlay"]')].some(o=>!o.hidden)&&$('game-sheet')?.hidden!==false;
window.binottolandLobbyLoading=()=>{if(!want3D()||accessFailed)return null;const s=lobby3d?.loading?.()??{progress:lobbyImport,ready:false};if(s.ready&&!lobby3d.active&&pageFree())openLobby3D().catch(()=>{});return{progress:s.progress,ready:s.ready&&!!lobby3d?.active}};
let lobbyImport=0;if(want3D()){const t0=Date.now(),tick=setInterval(()=>{lobbyImport=Math.min(.12,(Date.now()-t0)/25000);if(lobby3d)clearInterval(tick)},200);makeLobby3D().catch(()=>{})}


// avvio scuro (classe boot): finisce quando la 3D è aperta, scegliendo il 2D, o al massimo dopo 26 secondi
setTimeout(()=>document.documentElement.classList.remove('boot'),26000);
$('lobby3d-open').onclick=()=>{lobby3dFailed=false;try{sessionStorage.removeItem('binottoland-3d-failed')}catch{}openLobby3D().catch(e=>err('Lobby 3D: '+e.message))};
// In 3D: ogni volta che la Lobby è libera (all'avvio dopo lo splash, uscendo da un gioco, tornando da Settings o
// da Giochi) dopo due controlli tranquilli la 3D si riapre da sola. Appena aperto un gioco si aspetta un attimo.
// la 3D non si riapre da sola sopra un errore appena mostrato: prima lo copriva dopo un secondo e mezzo
// uscendo da un gioco aperto dalla 3D si torna SUBITO nella 3D (scelta del proprietario): prima si vedeva la Lobby
// classica per un paio di secondi, finché il controllo qui sotto non la riapriva. Si guarda quando una pagina o un
// riquadro di gioco si chiude (attributo hidden), e si riapre appena la Lobby è libera.
// (solo dopo aver visto il gioco aperto: mentre si apre la Lobby è ancora libera)
let fromGame3D=false,gameSeen3D=false;
new MutationObserver(()=>{if(!fromGame3D)return;if(!lobbyIdle()){gameSeen3D=true;return}if(gameSeen3D&&want3D()&&lobby3d&&!lobby3d.active&&!document.hidden){fromGame3D=gameSeen3D=false;lobby3dIdle=0;openLobby3D().catch(e=>err('Lobby 3D: '+e.message))}}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['hidden','open']});setInterval(()=>{if(!want3D()||lobby3d?.active||document.hidden||Date.now()-lobby3dBack<2500||Date.now()-errAt<4000)return;lobby3dIdle=lobbyIdle()?lobby3dIdle+1:0;if(lobby3dIdle>=2){lobby3dIdle=0;openLobby3D().catch(e=>err('Lobby 3D: '+e.message))}},700);
let simSummary=null,simSummaryAt=0;
// Binotto Simulator summary for "Adesso": at most once a minute, only with the Lobby visible.
async function loadSimSummary(force=false){
 if(!identity||!sessionToken||document.hidden||(!force&&Date.now()-simSummaryAt<60000))return;
 simSummaryAt=Date.now();
 try{simSummary=await request('/api/simulator/summary');renderNow()}catch{}
}
setInterval(()=>{if(!$('page-game')?.hidden)loadSimSummary()},15000);
let sessionRefresh=null;
async function refreshSession(){if(!sessionToken)return;if(sessionRefresh)return sessionRefresh;const payload=JSON.parse(atob(sessionToken.split('.')[1].replaceAll('-','+').replaceAll('_','/')));if(payload.expires>Date.now()+3600000)return;sessionRefresh=(async()=>{const r=await fetch('/api/session/refresh',{method:'POST',headers:{Authorization:'Bearer '+sessionToken}});const value=await r.json();if(!r.ok)throw Error(value.error);sessionToken=value.token;})().finally(()=>sessionRefresh=null);return sessionRefresh;}
setInterval(()=>refreshSession().catch(e=>err(e.message)),60000);
let sessionToken='',identity=null,onlineUsers=[];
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
async function request(path,data,keepalive=false){
 if(!sessionToken)throw Error(MSG.openFromTelegram);
 await refreshSession();
 const started=performance.now();trace('HTTP',(data?'POST ':'GET ')+path);
 try{
  const response=await fetch(path,{method:data?'POST':'GET',headers:{'Content-Type':'application/json',Authorization:'Bearer '+sessionToken,'X-Player-Token':credentials.token||''},...(data?{body:JSON.stringify(data)}:{}),keepalive,signal:AbortSignal.timeout(15000)});
  const result=await response.json();trace(response.ok?'OK':'ERROR',response.status+' '+path+' · '+Math.round(performance.now()-started)+' ms');
  // sala tavoli senza Lega Giochi: si chiede se iscriversi (1 BTN a settimana) e si riprova (docs/gettoni.md)
  if(response.status===402&&result.league&&path!=='/api/league'&&await joinLeague())return request(path,data,keepalive);
  if(!response.ok)throw Object.assign(Error(result.error||'Errore server'),{status:response.status});return result;
 }catch(error){trace('ERROR',error.message);throw error}
}
function api(action,data){return request(action==='create'?'/api/create':'/api/room/'+room+'/'+action,data)}
const boardState=()=>state?.naval||state?.briscola||state?.scarabeo||state?.scopa||state?.uno||state?.connect4||state?.checkers||state?.chess;
// Long-turn tables: time left to move (after half of it the bot has sent a reminder: shown highlighted).
function renderTurnClock(){
 const el=$('turn-clock'),c=state?.clock;
 el.hidden=!c||state.phase!=='playing';if(el.hidden)return;
 el.textContent='⏳ Tempo per muovere: '+timeLeft(c.deadline-Date.now());el.classList.toggle('late',!!c.reminded);
}
setInterval(()=>{if(!$('table').hidden&&state?.clock)renderTurnClock()},60000);
  const { canSit, ownedGame, renderLobby, renderNow, renderProfile } = createClassicLobby({ $, arcade, biliardo, cinema, f1, golf, loadSimSummary, moto, notices, openGameRoom, refreshDebug, seat, selectPage, tg, get games() { return games; }, set games(v) { games = v; }, get identity() { return identity; }, set identity(v) { identity = v; }, get openRoom() { return openRoom; }, get renderArchive() { return renderArchive; }, get renderSocial() { return renderSocial; }, get room() { return room; }, set room(v) { room = v; }, get simSummary() { return simSummary; }, set simSummary(v) { simSummary = v; } });
  const { connect, discardResult, leaveRoom, openRoom, render, showLobby, stopRoom } = createTableView({ $, api, arcade, biliardo, board, boardState, canMove, canSit, chat, err, f1, golf, moto, refreshDebug, renderBoard, renderLobby, renderTurnClock, renderTutorial, request, seat, sendPresence, get busy() { return busy; }, set busy(v) { busy = v; }, get credentials() { return credentials; }, set credentials(v) { credentials = v; }, get games() { return games; }, set games(v) { games = v; }, get identity() { return identity; }, set identity(v) { identity = v; }, get loadReplay() { return loadReplay; }, get renderSeries() { return renderSeries; }, get renderSpectators() { return renderSpectators; }, get replayFrames() { return replayFrames; }, set replayFrames(v) { replayFrames = v; }, get replayLoading() { return replayLoading; }, set replayLoading(v) { replayLoading = v; }, get replayPly() { return replayPly; }, set replayPly(v) { replayPly = v; }, get replayRevision() { return replayRevision; }, set replayRevision(v) { replayRevision = v; }, get retry() { return retry; }, set retry(v) { retry = v; }, get room() { return room; }, set room(v) { room = v; }, get roomEpoch() { return roomEpoch; }, set roomEpoch(v) { roomEpoch = v; }, get sessionToken() { return sessionToken; }, set sessionToken(v) { sessionToken = v; }, get state() { return state; }, set state(v) { state = v; }, get stopReplay() { return stopReplay; }, get ws() { return ws; }, set ws(v) { ws = v; } });
// Collegamento della Lobby: apertura, «ping», riapertura solo se chiuso o muto e coda dei messaggi stanno in
// lobby-link.js (provato in tests/lobby-link.test.mjs); qui solo cosa fa l'app quando succede.
const lobbyLink=createLobbyLink({
 open:()=>new WebSocket(location.origin.replace(/^http/,'ws')+'/api/lobby/ws',['checkmate',sessionToken]),
 enabled:()=>!!sessionToken,
 visible:()=>!document.hidden,
 hooks:{
  beat:()=>{sendPresence();lobbyLink.send({type:'wallet'})}, // anche il saldo: premi arrivati dal server
  before:()=>cinema.connect(),
  created:socket=>{lobbyWS=socket},
  // il server dimentica sgabello e posto al balilla del collegamento vecchio: il telefono si rimette d'accordo
  dropped:()=>lobby3d?.stoolDisconnected(),
  opened:()=>{$('lobby-connection').textContent='● In diretta';lobbyLink.send({type:'wallet'});trace('WS','Sala partite collegata');$('lobby-connection').dataset.live='true';sendPresence();lobby3d?.lobbyReconnected?.();lobby3d?.connection?.(true);renderSocial()},
  message:lobbyMessage,
  error:()=>trace('ERROR','Connessione sala partite'),
  closed:()=>{lobby3d?.stoolDisconnected();lobby3d?.connection?.(false);clubStation=null;clubAudio();trace('WS','Sala disconnessa · nuovo tentativo tra 4 s');$('lobby-connection').textContent='Riconnessione…';$('lobby-connection').dataset.live='false';renderSocial()},
  trace:text=>trace('WS',text)
 }
});
const lobbyAlive=()=>lobbyLink.alive(),connectLobby=()=>lobbyLink.connect();
// colori del personaggio e posto: arrivano con l'elenco intero, non con i movimenti (lobby-hub.js POSE_LOOK, stessa lista)
const POSE_LOOK=['shirt','shorts','accent','hair','skin','slot','mode','pair'];
const poseLook=p=>p?Object.fromEntries(POSE_LOOK.filter(k=>k in p).map(k=>[k,p[k]])):{};
function lobbyMessage(raw){
 const e={data:raw};try{const data=JSON.parse(e.data);if(data.type==='stool-result'){lobby3d?.stoolResult(data);return}if(data.type==='club-back'){if(!data.stool)lobby3d?.stoolDisconnected();lobby3d?.lobbyReconnected?.();return}if(data.type==='balilla'){lobby3d?.balillaState(data);return}if(data.type==='wallet'){setWallet(data);return}if(data.type==='users'){noteServerClock(data.now);setCatInfo(data.cat);onlineUsers=data.users||[];if(lastLobby)lastLobby.users=onlineUsers;sendLunaPeers();if(lobby3d?.active)socialStale=true;else renderSocial();return}
   // movimenti: solo le pose cambiate (analisi Fable, area 12, M13); la lista delle persone non cambia, niente da ridisegnare
   if(data.type==='moves'){noteServerClock(data.now);setCatInfo(data.cat);if(Array.isArray(data.moves)){onlineUsers=(onlineUsers||[]).map(u=>{const m=data.moves.find(x=>x[0]===u.id);return m?{...u,clubPose:m[1]?{...poseLook(u.clubPose),...m[1]}:null}:u});if(lastLobby)lastLobby.users=onlineUsers;sendLunaPeers()}return}
   // un messaggio con un tipo che l'app non conosce non è l'elenco della Lobby: si ignora (analisi Fable, area 13, R2)
   if(typeof data.type==='string'||!Array.isArray(data.games))return;if(Number.isInteger(data.tableVolume)&&data.tableVolume!==sharedTableVolume){sharedTableVolume=data.tableVolume;lobby3d?.setTableVolume(sharedTableVolume)}clubStation=data.clubRadio??null;setSecretDoor(data);setCatInfo(data.cat);clubAudio();games=data.games;renderLeaders(data);onlineUsers=data.users||[];sendLunaPeers();lastLobby=data;chat.set(data.messages);notices.set(data.notices);renderLobby();renderSocial()}catch{err('Elenco non valido.')}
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
$('tab-settings')?.addEventListener('click',()=>{if(sessionToken)backupPanel.refresh()});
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
 arcade.insets(insets);
 golf.insets(insets);
 f1.insets(insets);
 biliardo.insets(insets);
 cinema.post('insets',{insets});
 document.documentElement.style.setProperty('--app-height',height+'px');requestAnimationFrame(fitBoard);
}
for(const event of ['viewportChanged','safeAreaChanged','contentSafeAreaChanged','fullscreenChanged'])tg?.onEvent(event,fitViewport);
// Telegram 8.0+: mini app ridotta a icona o coperta. La 3D si ferma, la radio del club tace, il server ti segna assente.
// Su Telegram Desktop l'avviso arriva anche quando si clicca dentro la mini app (la pagina ha il fuoco): lì non vale.
// E qualunque tasto o tocco la risveglia, nel caso «activated» non arrivi mai.
function tgBack(){if(!tgAway)return;tgAway=false;lobby3d?.wake?.();sendPresence();clubAudio();lobbyAlive()}
tg?.onEvent('deactivated',()=>setTimeout(()=>{if(document.hasFocus()||document.hidden)return;tgAway=true;stopReplay();sendPresence(true);clubAudio();lobby3d?.sleep?.()},400));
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
initDebugLog({report:error=>{if(sessionToken)fetch('/api/client-error',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json',Authorization:'Bearer '+sessionToken},body:JSON.stringify({...error,page:document.querySelector('.page:not([hidden])')?.id||'',version:APP_VERSION,platform:tg?.platform||'browser'})}).catch(()=>{})}});

  const { loadReplay, renderArchive, stopReplay, updateReplayControls } = createArchive({ $, APP_NAME, action, api, board, err, openRoom, render, renderBoard, renderLobby, request, selectPage, sendMove, showLobby, get games() { return games; }, set games(v) { games = v; }, get replayFrames() { return replayFrames; }, set replayFrames(v) { replayFrames = v; }, get replayLoading() { return replayLoading; }, set replayLoading(v) { replayLoading = v; }, get replayPly() { return replayPly; }, set replayPly(v) { replayPly = v; }, get replayRevision() { return replayRevision; }, set replayRevision(v) { replayRevision = v; }, get replayTimer() { return replayTimer; }, set replayTimer(v) { replayTimer = v; }, get room() { return room; }, set room(v) { room = v; }, get roomEpoch() { return roomEpoch; }, set roomEpoch(v) { roomEpoch = v; }, get state() { return state; }, set state(v) { state = v; } });
// Full screen, and on PC the Lobby button for window mode (see window-mode.js).
const {enterFullscreen}=initWindowMode(tg,$('window-mode'));
// accesso non riuscito: il messaggio (con Riprova / Apri in Telegram) compare dentro lo splash
let accessFailed=false;
async function startSession(){
 enterFullscreen();
 accessFailed=false;
 try{
  if(!tg?.initData)throw Error(MSG.openFromTelegram);
  const response=await fetch('/api/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData:tg.initData})});
  const data=await response.json();if(!response.ok)throw Error(data.error||'Accesso non riuscito.');
  identity=data.user;sessionToken=data.token;$('name').textContent=identity.name;renderProfile();$('auth-notice').hidden=true;
  trace('AUTH','Identità Telegram verificata');
  const payload=await request('/api/lobby');setSecretDoor(payload);games=payload.games;onlineUsers=payload.users||[];chat.set(payload.messages);notices.set(payload.notices);renderLeaders(payload);setTimeout(()=>loadLeaders(),0);
  renderLobby();$('app-shell').hidden=false;connectLobby();arcade.connectBlackboard();
  alerts.refresh();
  // Launched from a "tocca a te" message: straight to that table.
  const startRoom=alerts.startRoom();if(startRoom){try{await openRoom(startRoom);if(room===startRoom)selectPage('game')}catch(e){err(e.message)}}
 }catch(e){$('app-shell').hidden=true;accessFailed=true;window.binottolandAccessError?.(e.message,tg?.initData?startSession:null);trace('AUTH','Accesso non completato')}
}
// dopo un errore il tavolo si ricarica; se anche questo fallisce lo si dice (prima restava com'era, senza avvisi)
function staleTable(e){trace('ERROR','Stato del tavolo non aggiornato: '+e.message);err('Tavolo non aggiornato: controlla la connessione, riprovo da solo.')}
// lista delle persone della Lobby classica: con la 3D aperta è coperta, si ridisegna quando si torna (analisi Fable,
// area 12, M13); sendPresence parte anche quando la 3D si apre o si chiude
let socialStale=false;
function sendPresence(away=document.hidden||tgAway){
 if(socialStale&&!lobby3d?.active){socialStale=false;renderSocial()}
 if(lobbyWS?.readyState===1)lobbyWS.send(JSON.stringify({type:'presence',inClub:!!lobby3d?.active,pose:lobby3d?.pose()??lunaparkPonte.lunaPose??null,room:arcade.pongRoom()||golf.room()||f1.room()||biliardo.room()||moto.room()||room,away}));
}

  const { renderSocial, renderSpectators } = createPeopleList({ $, boardState, chat, discardResult, lobbyLink, openRoom, ownedGame, renderThemePreview, request, selectPage, sendPresence, tg, get identity() { return identity; }, set identity(v) { identity = v; }, get lobbyWS() { return lobbyWS; }, set lobbyWS(v) { lobbyWS = v; }, get onlineUsers() { return onlineUsers; }, set onlineUsers(v) { onlineUsers = v; }, get room() { return room; }, set room(v) { room = v; }, get state() { return state; }, set state(v) { state = v; } });
// Telegram Back: closes whichever overlay is open (the Binotto Simulator handles it itself once ready).
tg?.onEvent('backButtonClicked',()=>{
 if(arcade.visible())arcade.back();
 else if(f1.visible())f1.back();
 else if(biliardo.visible())biliardo.back();
 else if(cinema.visible())cinema.leave();
 else if(golf.visible())golf.close();
 else if(moto.visible())moto.close();
});

function renderTutorial(s){const box=$('tutorial-panel'),hint=s.tutorial;box.hidden=!hint;if(!hint)return;$('tutorial-title').textContent=hint.title;$('tutorial-text').textContent=hint.text;$('tutorial-reason').textContent=hint.reason;$('tutorial-move').hidden=!hint.action;$('tutorial-move').disabled=busy;$('tutorial-move').onclick=()=>sendMove({...hint.action,revision:state.revision});}
const loadLeaders=createLeaderboardLoader({request,onError:err,ready:()=>!!sessionToken});



startSession();
