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

// HLS con hls.js o col lettore del browser? I Chromium recenti (Chrome, Edge, il WebView2 di Telegram Desktop) dicono
// di saper leggere HLS da soli, ma il loro lettore si ferma per sempre al primo pezzo rovinato del canale (visto il 5
// dicembre 2026): lì sempre hls.js, che si riprende (hlsRecovery). Il lettore del browser resta per Safari e iPhone
// (niente navigator.userAgentData) e dove hls.js non funziona.
export const nativeHls=video=>!!video.canPlayType('application/vnd.apple.mpegurl')&&!navigator.userAgentData;

// Canali TV in HLS: ogni tanto arriva un pezzo rovinato (audio che il browser non decodifica), il video va in errore
// e hls.js si ferma per sempre. Su un errore grave del video si riprende il lettore (la parte rovinata dura pochi
// secondi, poi il canale riparte); oltre 30 riprese in un minuto, o su un altro errore grave, si arrende con giveUp.
export function hlsRecovery(hls,giveUp){
  const times=[];
  hls.on('hlsError',(_event,data)=>{
    if(!data?.fatal)return;
    if(data.type==='mediaError'){
      const now=Date.now();
      while(times.length&&now-times[0]>60000)times.shift();
      if(times.length<30){times.push(now);hls.recoverMediaError();return;}
    }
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
