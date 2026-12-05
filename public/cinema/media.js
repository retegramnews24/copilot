export function youtubeId(value){
  try{
    const url=new URL(value);
    if(url.protocol!=='https:'||url.username||url.password)return null;
    const parts=url.pathname.split('/').filter(Boolean);
    const id=url.hostname==='youtu.be'?parts[0]:
      ['youtube.com','www.youtube.com','m.youtube.com','www.youtube-nocookie.com'].includes(url.hostname)?
        (parts[0]==='watch'?url.searchParams.get('v'):['live','shorts','embed'].includes(parts[0])?parts[1]:null):null;
    return /^[\w-]{11}$/.test(id??'')?id:null;
  }catch{return null;}
}

export function positionAt(playback,now){
  if(!playback)return 0;
  return playback.position+(playback.playing?Math.max(0,now-playback.updated)/1000:0);
}

// Il lettore dei canali della pagina del cinema, usato uguale anche nella sala cinema della Lobby 3D (lettore.html in
// un riquadro sullo schermo): HLS col lettore del browser se lo sa leggere, altrimenti hls.js; ogni altro indirizzo
// direttamente nel video. started: il canale può partire; failed: hls.js si è arreso. Restituisce hls.js, se usato.
export function playStream(video,url,{started,failed}={}){
  if(/\.m3u8?(?:[?#]|$)/i.test(url)&&!video.canPlayType('application/vnd.apple.mpegurl')&&window.Hls?.isSupported()){
    const hls=new window.Hls({liveSyncDurationCount:3,backBufferLength:20});
    hls.on(window.Hls.Events.MANIFEST_PARSED,()=>started?.());
    hlsRecovery(hls,data=>failed?.(data));
    hls.loadSource(url);hls.attachMedia(video);
    return hls;
  }
  video.src=url;started?.();
  return null;
}

// Canali TV in HLS: ogni tanto arriva un pezzo rovinato (audio che il browser non decodifica), il video va in errore
// e hls.js si ferma per sempre. Su un errore grave del video si riprende il lettore (la parte rovinata dura pochi
// secondi, poi il canale riparte); su un errore grave di rete si riprende a scaricare. Oltre 30 riprese in un minuto,
// o su un altro errore grave, si arrende con giveUp. Ogni ripresa scrive una riga nella Console.
export function hlsRecovery(hls,giveUp){
  const times=[];
  hls.on('hlsError',(_event,data)=>{
    if(!data?.fatal)return;
    if(data.type==='mediaError'||data.type==='networkError'){
      const now=Date.now();
      while(times.length&&now-times[0]>60000)times.shift();
      if(times.length<30){
        times.push(now);
        console.info('[Cinema] ripresa del lettore:',data.details);
        if(data.type==='mediaError')hls.recoverMediaError();else hls.startLoad();
        return;
      }
    }
    console.warn('[Cinema] lettore arreso:',data.details);
    giveUp?.(data);
  });
}

export const validYouTubeChannelId=value=>/^UC[\w-]{22}$/.test(value??'');
export function youtubeChannelId(value){
  if(validYouTubeChannelId(value))return value;
  try{
    const url=new URL(value);
    if(url.protocol!=='https:'||url.username||url.password||!['youtube.com','www.youtube.com','m.youtube.com'].includes(url.hostname))return null;
    const match=url.pathname.match(/^\/channel\/(UC[\w-]{22})(?:\/|$)/);
    return match?.[1]??null;
  }catch{return null;}
}
