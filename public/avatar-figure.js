import {CLOTHES, ACCENTS, HAIRS, SKINS, ACCESSORI, CAPI, OUTFIT_KEY, BALL_STYLE_KEY, BALL_KEY, readAppearance, readLook, normalizeAppearance, readGolfStyle, golfColors} from './appearance.js?v=44261e149e';
export {readAppearance};

// Pagina «Personaggio e pallina» (13 dicembre 2026, scelta del proprietario: «due colonne»): sul computer a sinistra
// il personaggio grande (lo stesso della Lobby 3D, anteprima-personaggio.js; si gira col dito) che resta fermo mentre
// si scorre, a destra le scelte in gruppi che si aprono e chiudono (Vestiti, Colori, Pallina); sul telefono una
// colonna sola. Ogni riga: il nome a sinistra, i tasti piccoli che vanno a capo.
const styles=`
.lab-avatar{display:grid;grid-template-columns:1fr;gap:14px;align-items:start}
.lab-avatar-previews{display:flex;flex-direction:row;justify-content:center;align-items:flex-end;gap:14px}
@media (min-width:640px){.lab-avatar{grid-template-columns:minmax(190px,240px) minmax(0,1fr)}.lab-avatar-previews{position:sticky;top:10px;flex-direction:column;align-items:center;gap:12px}}
.lab-avatar-preview{display:grid;justify-items:center;gap:4px;margin:0}
.lab-avatar-preview figcaption{font-size:11px;opacity:.75;text-align:center}
.lab-avatar-figura{width:190px;height:290px;border-radius:14px;background:radial-gradient(ellipse at 50% 92%,#ffffff1c 0,transparent 55%),#00000024;touch-action:pan-y;cursor:grab;overflow:hidden;display:grid;place-items:center}
.lab-avatar-figura:active{cursor:grabbing}
.lab-avatar-figura canvas{display:block;width:100%;height:100%}
.lab-avatar-figura svg{display:block;width:96px;height:160px}
.lab-avatar-controls{min-width:0}
.lab-avatar details{border:1px solid #ffffff1f;border-radius:12px;padding:0 12px;margin:0 0 10px}
.lab-avatar summary{cursor:pointer;padding:11px 2px;font-weight:600}
.lab-avatar details[open]>summary{border-bottom:1px solid #ffffff17;margin-bottom:10px}
.lab-avatar .lab-riga{display:grid;grid-template-columns:88px minmax(0,1fr);gap:6px 10px;align-items:center;margin:0 0 10px}
.lab-avatar .lab-riga>small{font-size:12px;opacity:.85}
.lab-avatar .lab-swatches{display:flex;gap:5px;flex-wrap:wrap;margin:0}
.lab-avatar button.lab-swatch{width:24px;height:24px;min-height:24px;padding:0;border:2px solid transparent;border-radius:50%;background:var(--cloth);box-shadow:inset 0 0 0 1px #ffffff25}
.lab-avatar button.lab-swatch[aria-pressed=true]{border-color:currentColor;outline:1px solid #777}
.lab-avatar button.lab-swatch:focus-visible{outline:2px solid currentColor;outline-offset:2px}
.lab-avatar small{font-size:11px}
.lab-avatar .lab-capi{display:flex;gap:5px;flex-wrap:wrap;margin:0}
.lab-avatar button.lab-capo{width:auto;min-height:28px;padding:3px 10px;border:1px solid #ffffff30;border-radius:14px;background:transparent;color:inherit;font-size:12px}
.lab-avatar button.lab-capo[aria-pressed=true]{border-color:currentColor;background:#ffffff1f;font-weight:600}
.lab-avatar button.lab-capo:focus-visible{outline:2px solid currentColor;outline-offset:2px}
.lab-avatar-ball{display:block;width:52px;height:52px;margin:0 0 15px;border-radius:50%;background:radial-gradient(circle at 31% 24%,#fffc 0,transparent 43%),linear-gradient(var(--ball-top) 50%,var(--ball-bottom) 50%);box-shadow:inset -4px -5px 10px #12162588,0 4px 10px #0004}
.lab-avatar label.lab-golf-toggle{display:flex;align-items:center;gap:6px;margin:4px 0;font-size:12px}
.lab-golf-toggle input{margin:0;accent-color:var(--accent);width:16px;height:16px}
.lab-golf-colors{padding-top:5px}
`;

// una riga: il nome a sinistra (con la spiegazione nel suggerimento), i tasti a destra
function riga(container,label,hint){
 const line=document.createElement('div'),title=document.createElement('small');
 line.className='lab-riga';title.textContent=label;if(hint)title.title=hint;
 line.append(title);container.append(line);return line;
}
function swatches(container,label,choose,palette=CLOTHES,hint){
 const line=riga(container,label,hint),row=document.createElement('div');
 row.className='lab-swatches';row.setAttribute('role','group');row.setAttribute('aria-label',label);
 const add=(name,color)=>{
  const button=document.createElement('button');button.type='button';button.className='lab-swatch';
  button.dataset.color=color;button.style.setProperty('--cloth',color);
  button.title=label+' · '+name;button.setAttribute('aria-label',button.title);
  button.onclick=()=>choose(color);row.append(button);
  return button;
 };
 const buttons=palette.map(([name,color])=>add(name,color));
 let previous=null;
 line.append(row);
 return selected=>{
  const listed=buttons.some(button=>button.dataset.color===selected);
  if(previous&&(listed||previous.dataset.color!==selected)){previous.remove();previous=null;}
  if(!listed&&!previous)previous=add('Colore precedente',selected);
  for(const button of row.children)button.setAttribute('aria-pressed',String(button.dataset.color===selected));
 };
}
// una fila di tasti col nome dei capi di una categoria del guardaroba
function capoRow(container,label,names,choose){
 const line=riga(container,label),row=document.createElement('div');
 row.className='lab-capi';row.setAttribute('role','group');row.setAttribute('aria-label',label);
 const buttons=names.map((name,n)=>{
  const button=document.createElement('button');button.type='button';button.className='lab-capo';
  button.textContent=name;button.onclick=()=>choose(n);row.append(button);
  return button;
 });
 line.append(row);
 return selected=>buttons.forEach((button,n)=>button.setAttribute('aria-pressed',String(n===selected)));
}
function figure(label,preview){
 const element=document.createElement('figure'),caption=document.createElement('figcaption');
 element.className='lab-avatar-preview';caption.textContent=label;
 element.append(preview,caption);return element;
}
function save(key,value){
 try{localStorage.setItem(key,JSON.stringify(value));}catch{}
}
export function avatarSVG(appearance){
 const outfit=normalizeAppearance(appearance);
 return `<svg viewBox="0 0 90 150" role="img" aria-label="Personaggio Binottoland"><ellipse cx="45" cy="145" rx="28" ry="4" fill="#0003"/><rect x="26" y="105" width="15" height="34" rx="7" fill="#e5ab99"/><rect x="49" y="105" width="15" height="34" rx="7" fill="#e5ab99"/><rect x="12" y="58" width="14" height="44" rx="7" fill="#e5ab99"/><rect x="64" y="58" width="14" height="44" rx="7" fill="#e5ab99"/><rect x="21" y="49" width="48" height="49" rx="16" fill="${outfit.shirt}"/><path d="M25 89H65V115H48V101H42V115H25Z" fill="${outfit.shorts}"/><rect x="35" y="36" width="20" height="21" rx="8" fill="#e5ab99"/><ellipse cx="24" cy="29" rx="4" ry="7" fill="#dfaa96"/><ellipse cx="66" cy="29" rx="4" ry="7" fill="#dfaa96"/><ellipse cx="45" cy="28" rx="21" ry="25" fill="#efb9a8"/><path d="M24 24Q21 1 43 1Q68 -1 66 25L61 18Q49 20 36 13L27 26Z" fill="#49382b"/><path d="M33 23Q38 20 42 23M48 23Q53 20 57 23" fill="none" stroke="#584032" stroke-width="2" stroke-linecap="round"/><ellipse cx="38" cy="29" rx="4" ry="3" fill="#f5eadd"/><ellipse cx="52" cy="29" rx="4" ry="3" fill="#f5eadd"/><circle cx="38" cy="29" r="1.8" fill="#392f29"/><circle cx="52" cy="29" r="1.8" fill="#392f29"/><path d="M45 30L43 36L47 36" fill="none" stroke="#c68d79" stroke-width="1.6" stroke-linecap="round"/><path d="M38 41Q45 46 52 41" fill="none" stroke="#8d6253" stroke-width="1.5" stroke-linecap="round"/><path d="M35 53Q45 63 55 53" fill="none" stroke="#eee8d6" stroke-width="2"/><rect x="25" y="135" width="18" height="7" rx="3" fill="#293c38"/><rect x="48" y="135" width="18" height="7" rx="3" fill="#293c38"/><path d="M26 142H42M49 142H65" stroke="#dfddce" stroke-width="2"/></svg>`;
}

export function mountAppearance(root){
 if(!root)return;
 const withGolf=root.hasAttribute('data-golf-appearance');
 const style=document.createElement('style'),wrap=document.createElement('div');
 style.textContent=styles;wrap.className='lab-avatar';
 const previews=document.createElement('div'),avatar=document.createElement('div'),controls=document.createElement('div');
 previews.className='lab-avatar-previews';controls.className='lab-avatar-controls';avatar.className='lab-avatar-figura';
 previews.append(figure('Trascina per girarlo',avatar));wrap.append(previews,controls);root.append(style,wrap);
 // gruppi che si aprono e chiudono: Vestiti aperto, gli altri chiusi
 const gruppo=(titolo,aperto)=>{
  const d=document.createElement('details'),s=document.createElement('summary');
  s.textContent=titolo;d.open=aperto;d.append(s);controls.append(d);return d;
 };
 const vestiti=gruppo('Vestiti',true),colori=gruppo('Colori',false);
 // il personaggio vero (anteprima-personaggio.js) quando la figurina si vede la prima volta; prima, il disegno piatto
 let anteprima=null;
 new IntersectionObserver((voci,osserva)=>{
  if(!voci.some(v=>v.isIntersecting))return;
  osserva.disconnect();
  import('./anteprima-personaggio.js?v=f5cac30242').then(m=>m.creaAnteprima(avatar,outfit)).then(a=>{if(a){anteprima=a;a.aggiorna(outfit);}}).catch(()=>{});
 }).observe(avatar);
 // readLook: anche i colori del personaggio della Lobby 3D (dettagli, capelli, pelle), salvati insieme
 let outfit=readLook(),golf=readGolfStyle();
 function chooseOutfit(part,color){
  // si salvano maglietta e pantaloncini più solo i colori della Lobby 3D scelti davvero (niente valori predefiniti)
  let stored={};try{stored=JSON.parse(localStorage.getItem(OUTFIT_KEY))||{};}catch{}
  const next={shirt:outfit.shirt,shorts:outfit.shorts};
  for(const key of ['accent','hair','skin','accessori','capi'])if(stored[key])next[key]=stored[key];
  next[part]=color;save(OUTFIT_KEY,next);outfit=readLook();paint();
  window.dispatchEvent(new CustomEvent('labyrinth:appearance'));
 }
 // guardaroba: un capo per categoria (una cifra per categoria in «capi»)
 function chooseCapo(i,n){
  const capi=[...outfit.capi];capi[i]=String(n);chooseOutfit('capi',capi.join(''));
 }
 const capi=CAPI.map(([,label,names],i)=>capoRow(vestiti,label,names,n=>chooseCapo(i,n)));
 const shirt=swatches(colori,'Maglia',color=>chooseOutfit('shirt',color),CLOTHES,'Felpa, gilet, canotta, giubbotto, cardigan');
 const shorts=swatches(colori,'Pantaloni',color=>chooseOutfit('shorts',color));
 const accent=swatches(colori,'Dettagli',color=>chooseOutfit('accent',color),ACCENTS,'Lacci, righe, polsini, scarpe, fasce dei cappelli');
 const hair=swatches(colori,'Capelli',color=>chooseOutfit('hair',color),HAIRS,'Capelli e barba');
 const skin=swatches(colori,'Pelle',color=>chooseOutfit('skin',color),SKINS);
 const accessori=swatches(colori,'Accessori',color=>chooseOutfit('accessori',color),ACCESSORI,'Cappelli, sciarpe, papillon, cravatte, montature');
 const ball=document.createElement('span'),toggle=document.createElement('input'),separate=document.createElement('div');
 let ballTop,ballBottom;
 if(withGolf){
  const pallina=gruppo('Pallina',false);
  ball.className='lab-avatar-ball';ball.id='golf-ball-preview';ball.setAttribute('aria-hidden','true');
  previews.append(figure('Pallina',ball));
  const label=document.createElement('label');label.className='lab-golf-toggle';
  toggle.type='checkbox';toggle.id='golf-ball-separate';
  separate.id='golf-ball-colors';separate.className='lab-golf-colors';
  toggle.setAttribute('aria-controls',separate.id);
  label.append(toggle,'Colori separati per la pallina');
  pallina.append(label,separate);
  toggle.onchange=()=>{
   golf={separate:toggle.checked,colors:golf.colors??golfColors(outfit,golf)};
   save(BALL_STYLE_KEY,golf);paint();
  };
  const chooseBall=(part,color)=>{
   const colors=[...golfColors(outfit,golf)];colors[part]=color;
   golf={separate:true,colors};save(BALL_STYLE_KEY,golf);paint();
  };
  ballTop=swatches(separate,'Pallina · Sopra',color=>chooseBall(0,color));
  ballBottom=swatches(separate,'Pallina · Sotto',color=>chooseBall(1,color));
 }
 function paint(){
  if(anteprima)anteprima.aggiorna(outfit);else avatar.innerHTML=avatarSVG(outfit);
  shirt(outfit.shirt);shorts(outfit.shorts);accent(outfit.accent);hair(outfit.hair);skin(outfit.skin);
  accessori(outfit.accessori);capi.forEach((row,i)=>row(+outfit.capi[i]));
  if(withGolf){
   const [top,bottom]=golfColors(outfit,golf);
   ball.style.setProperty('--ball-top',top);ball.style.setProperty('--ball-bottom',bottom);
   toggle.checked=golf.separate;separate.hidden=!golf.separate;
   if(golf.separate){ballTop(top);ballBottom(bottom);}
  }
 }
 paint();
  window.addEventListener('storage',e=>{
  if(e.key===null||[OUTFIT_KEY,BALL_STYLE_KEY,BALL_KEY].includes(e.key)){
   outfit=readLook();golf=readGolfStyle();paint();
  }
 });
}
for(const root of document.querySelectorAll('[data-labyrinth-avatar]'))mountAppearance(root);
