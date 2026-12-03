export function buildPoster(kit) {
  const { poster } = kit;
  // Locandina fuori dal cinema, nell'atrio (parete della porta del cinema, tra la porta e l'applique). Mostra il
  // titolo di quello che si proietta (canale, file, finestra condivisa) e, dopo 10 secondi di film continui sullo
  // stesso canale, un fotogramma preso dal video (con YouTube la copertina, se il sito la lascia leggere). Resta così
  // anche uscendo dal cinema; torna quella di base quando non si proietta niente.
  const locMap = poster(
    3.3,
    5.94,
    Math.PI,
    'CINEMA',
    'PROIEZIONE IN SALA',
    ['#442333', '#ffe2ab', '#c58461'],
    'film'
  );
  const loc = { key: '', title: null, youtube: null, played: 0, shot: false, last: 0 };
  function drawLocandina(image) {
    const g = locMap.image.getContext('2d'),
      w = 384,
      h = 512,
      cream = '#ffe2ab';
    g.fillStyle = '#442333';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = cream;
    g.lineWidth = 3;
    g.strokeRect(14, 14, w - 28, h - 28);
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    if (image) {
      const bx = 32,
        by = 78,
        bw = 320,
        bh = 180,
        iw = image.videoWidth || image.naturalWidth || image.width,
        ih = image.videoHeight || image.naturalHeight || image.height;
      const s = Math.max(bw / iw, bh / ih);
      g.save();
      g.beginPath();
      g.rect(bx, by, bw, bh);
      g.clip();
      g.drawImage(image, bx + (bw - iw * s) / 2, by + (bh - ih * s) / 2, iw * s, ih * s);
      g.restore();
      g.strokeStyle = '#c58461';
      g.lineWidth = 4;
      g.strokeRect(bx, by, bw, bh);
    } else {
      // bobine, come la locandina di prima
      g.save();
      g.translate(192, loc.title ? 170 : 210);
      g.rotate(-0.17);
      for (const x of [-61, 61]) {
        g.fillStyle = cream;
        g.beginPath();
        g.arc(x, -22, 54, 0, 7);
        g.fill();
        for (let i = 0; i < 5; i++) {
          g.fillStyle = '#442333';
          g.beginPath();
          g.arc(x + 28 * Math.cos(i * 1.256), -22 + 28 * Math.sin(i * 1.256), 9, 0, 7);
          g.fill();
        }
      }
      g.fillStyle = '#c58461';
      g.fillRect(-90, 39, 177, 66);
      g.restore();
    }
    g.fillStyle = cream;
    if (!loc.title) {
      g.font = '900 44px Arial';
      g.fillText('CINEMA', 192, 378, 338);
      g.font = 'bold 21px monospace';
      g.fillText('PROIEZIONE IN SALA', 192, 430, 338);
    } else {
      g.font = 'bold 20px monospace';
      g.fillText('ORA IN PROIEZIONE', 192, image ? 56 : 62, 338);
      // titolo su due righe al massimo, il più grande che ci sta
      const words = String(loc.title).split(/\s+/);
      let size = 40,
        lines;
      for (; size >= 20; size -= 2) {
        g.font = '900 ' + size + 'px Arial';
        lines = [''];
        for (const word of words) {
          const t = (lines.at(-1) + ' ' + word).trim();
          if (g.measureText(t).width <= 330) lines[lines.length - 1] = t;
          else lines.push(word);
        }
        if (lines.length <= 2 && lines.every(l => g.measureText(l).width <= 330)) break;
      }
      lines = lines.slice(0, 2);
      lines.forEach((l, i) => g.fillText(l, 192, 330 + i * (size + 6) + (lines.length === 1 ? 18 : 0), 338));
      g.font = 'bold 18px monospace';
      g.fillText('SALA CINEMA · BINOTTOLAND', 192, 450, 338);
    }
    locMap.needsUpdate = true;
  }
  function locandina(data) {
    const key = data
      ? JSON.stringify([data.id, data.channel, data.screenId, data.projection?.url, data.projection?.youtube])
      : '';
    if (key === loc.key) return;
    loc.key = key;
    loc.title = data ? data.channel || 'Proiezione in sala' : null;
    loc.youtube = data?.projection?.youtube || null;
    loc.played = 0;
    loc.shot = false;
    loc.last = 0;
    drawLocandina(null);
  }
  // chiamata da projectorTick mentre il film è in proiezione: conta i secondi continui, poi il fotogramma
  function locandinaTick(now) {
    if (loc.shot || !loc.key) {
      loc.last = 0;
      return;
    }
    if (loc.last) loc.played += Math.min(now - loc.last, 250);
    loc.last = now;
    if (loc.played < 10000) return;
    loc.shot = true;
    if (kit.filmVideo && kit.filmReadable && kit.filmVideo.readyState >= 2) {
      try {
        drawLocandina(kit.filmVideo);
      } catch {
        drawLocandina(null);
      }
      return;
    }
    if (/^[\w-]{11}$/.test(loc.youtube || '')) {
      const img = new Image(),
        key = loc.key;
      img.crossOrigin = 'anonymous';
      // prima su una tela a parte: se l'immagine non si lascia leggere non tocca la locandina (resterebbe bloccata)
      img.onload = () => {
        if (loc.key !== key) return;
        try {
          const t = document.createElement('canvas').getContext('2d');
          t.drawImage(img, 0, 0, 2, 2);
          t.getImageData(0, 0, 1, 1);
          drawLocandina(img);
        } catch {}
      };
      img.src = 'https://i.ytimg.com/vi/' + loc.youtube + '/hqdefault.jpg';
    }
  }
  drawLocandina(null);

  return { loc, locandina, locandinaTick };
}
