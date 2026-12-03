// Bots receive the same private view as their seat; never the complete room state.
import { Chess } from 'chess.js';
import { playConnect4 } from './connect4.js';
import { playCheckers, checkersMoves } from './checkers.js';
import { playScarabeo } from './scarabeo.js';
import { randomFleet } from '../../../public/naval-data.js';
import { POINTS, ORDER, trickWinner, cardName, DENARI } from '../../../public/briscola-data.js';
import {
  strongChess,
  strongCheckers,
  strongConnect4,
  strongUno,
  strongNaval,
  strongScopa,
  strongBriscola,
  strongWordMove
} from './table-strategy.js';
const strongerActions = {
  chess: strongChess,
  checkers: strongCheckers,
  connect4: strongConnect4,
  uno: (v, seat) =>
    v.chooseColor || v.decidePenalty || v.canCatch ? chooseAction('uno', v, seat) : strongUno(v, seat),
  naval: strongNaval,
  scopa: strongScopa,
  briscola: strongBriscola,
  briscola5: strongBriscola,
  scarabeo: view => (view.pending ? null : strongWordMove(view, WORDS))
};
export const WORDS = new Set(
  'AI AL DA DI DO FA FO FU IL IN IO LA LE LI LO MA MI NE NO OD OH OI OR OS PO RE SE SI SO SU TE TI TO TU UN VA VI VO AD ED OD AH EH OI AIA AIE ALI ALA AMO AMI AMA AME ANO ANI APE API ARA ARE ARI ARCO ARCA ARTE ARTI ARIA ARIE ASI ASO ASSE ASSI ATTO ATTI AUTO AVE AVEVA BACI BACIO BACIA BADA BADO BANA BENE BENI BEVE BEVI BEVO BICI BOA BOE BUE BUI BUOI BUCO BUCA BUCHI CALA CALI CALO CANE CANI CAPO CAPI CARA CARE CARI CARO CASA CASE CASO CASI CAVA CAVE CAVI CAVO CENA CENE CENO CERA CERE CERI CERO CIMA CIME CINA CINE CIBO CIBI CODA CODE COLA COLI COLO COME CON CONI CONO CORO CORI CORA COSA COSE COSTA COSTE COVO COVI COVA COVE CUBO CUBI CUI CURE CURA CURO CURVI DADI DADO DAI DAL DARE DATO DATA DATE DATI DAVA DEI DEL DIO DICA DICE DICI DICO DITA DITO DIVA DIVE DIVI DIVO DONA DONI DONO DOTE DOTI DOVE DUE DUNA DUNE DURA DURE DURI DURO ECO ECHI EGO ELI ELMO ELMI ERA ERE ERI ERO ESCA ESCO ESCE ESCI ESSA ESSE ESSI ESSO EST ETA EVI EVO FAI FAME FAMA FANA FARE FARI FARO FASE FASI FATA FATE FATI FATO FAVA FAVE FEDE FEDI FERA FERE FERI FERO FICO FICA FIDA FIDO FILA FILE FILI FILO FINE FINI FINO FIORE FIORI FOCA FOCHE FOGA FOGLI FOLA FOLE FOLLA FOLLE FOLLI FORA FORI FORO FOTO FRA FRENO FRENI FRIGO FUCO FUGA FUGHE FUMA FUMI FUMO FUSA FUSI FUSO GARA GARE GATTO GATTI GELA GELI GELO GENE GENI GENTE GENTI GIRA GIRI GIRO GITA GITE GODE GODI GODO GOLA GOLE GORA GORE GRANO GRANI GRAVE GRAVI GRIDA GRIDO IDA IDEE IDEA IERI IRA IRE ISOLA ISOLE LAGO LAGHI LAMA LAME LANA LANE LATO LATI LAVA LAVE LAVI LAVO LEGA LEGHE LEI LENA LENE LEO LESA LESE LESI LESO LEVA LEVE LEVI LEVO LIDO LIDI LIMA LIME LIMI LIMO LINO LINI LIRA LIRE LISA LISE LISI LISO LITE LITI LODE LODI LODO LORO LUNA LUNE LUME LUMI LUPO LUPI LUCE LUCI MADRE MADRI MAGO MAGHI MAI MALE MALI MANA MANI MANO MARE MARI MELA MELE MENO MENTE MENTI MENTO MERA MERE MERI MERO META METE METRI METRO MIA MIE MIEI MIO MIRA MIRE MIRI MIRO MITE MITI MITO MODA MODE MODI MODO MOLE MOLI MOLO MORA MORE MORI MORO MOTO MURA MURI MURO MUSA MUSE MUSI MUSO NANA NANE NANI NANO NATA NATE NATI NATO NAVE NAVI NERA NERE NERI NERO NEVE NEVI NIDO NIDI NODO NODI NOI NOIA NOIE NOME NOMI NON NORA NORE NOTA NOTE NOTI NOTO NOVE NOVI NUDO NUDA NUDE NUDI OCA OCHE ODE ODI ODO OGGI OGNI OLA OLE OLIO OLII OMO ONDA ONDE ONTA ONTE ORA ORE ORI ORO ORMA ORME ORSO ORSI ORTO ORTI OSO OSA OSI OVA OVE OVVIO PACE PACI PAGA PAGHI PAGO PALA PALE PALI PALO PANE PANI PARI PARO PARE PARTE PARTI PASSO PASSI PASTA PASTE PATO PAVE PELO PELI PENA PENE PER PERA PERE PERI PERO PESO PESI PESA PESE PIA PIE PIO PIOVE PIPA PIPE PISTA PISTE POCO POCA POCHI POI POLO POLI PONE PONI PONGO PORO PORI PORTA PORTE PORTI PORTO POSA POSE POSI POSO POSTA POSTE PRATO PRATI PRIMO PRIMA PRIME PRIMI PROVA PROVE PROVI PROVO PUMA PUNTO PUNTI PUNTA PUNTE PURO PURA PURE PURI QUASI QUI QUA RADA RADE RADI RADO RAMO RAMI RANA RANE RARA RARE RARI RARO RATA RATE RAZA REALI REALE REMA REMI REMO RENA RENE RESA RESE RESI RESO RETE RETI RIA RIE RIO RIGA RIGHE RIMA RIME RISA RISO RIVA RIVE ROBA ROBE ROMA ROSA ROSE ROSI ROSO ROTA ROTE ROVO ROVI RUA RUE RUGA RUGHE RUOTA RUOTE SAI SALA SALE SALI SALO SANA SANE SANI SANO SARA SARE SASSO SASSI SEDE SEDI SEGA SEGHE SEI SELA SELLE SEMA SEME SEMI SENA SENO SENTI SENTO SERA SERE SERI SERO SETA SETE SIAMO SIA SIE SII SINO SITO SITI SODA SODE SODI SODO SOIA SOLA SOLE SOLI SOLO SOMA SOME SONO SOPRA SORA SORO SOSTA SOSTE SOTTO SPADA SPADE SPESA SPESE SPINA SPINE STAI STATO STATI STATA STATE STERE STILE STILI STIMA STIME STIVA STIVE STO STOA SUO SUA SUE SUOI TACE TACI TACO TALE TALI TANA TANE TANO TARA TARE TARI TARO TASSO TASSI TELA TELE TELI TELO TEMA TEME TEMI TEMO TENE TENGO TERRA TERRE TESA TESE TESI TESO TESTA TESTE TIRO TIRI TIRA TIRE TITO TITOLO TOGA TOGHE TONO TONI TORO TORI TOSA TOSE TOSI TOSO TOTA TOTE TOTO TRA TRE TRAMA TRAME TRAVE TRAVI TUA TUE TUO TUOI UDITO UDITI UDITA UDITE UGO UMI UNA UNE UNI UNO USA USE USI USO UVA UVE VADA VADO VAGA VAGHE VAGO VAI VALE VALI VALLE VALLI VANA VANE VANI VANO VASO VASI VEDE VEDI VEDO VELA VELE VELI VELO VENA VENE VENTO VENTI VERA VERE VERI VERO VERSO VERSI VESTE VESTI VETA VETE VIA VIE VICO VIDI VILE VILI VINO VINI VIRA VIRE VIRI VIRO VISO VISI VITA VITE VIVA VIVE VIVI VIVO VOCE VOCI VOI VOLA VOLE VOLI VOLO VOTO VOTI VOTA VOTE ZIA ZIE ZII ZIO ZONA ZONE'.split(
    /\s+/
  )
);
export function wordMove(v) {
  const first = v.board.every(c => !c),
    anchors = first ? [144] : v.board.flatMap((c, i) => (c ? [i] : []));
  let best = null,
    bestScore = -Infinity,
    trials = 0;
  const fake = {
    ...v,
    racks: Array.from({ length: v.counts.length }, (_, i) => (i === v.turn ? v.rack : [])),
    bag: [],
    passes: 0,
    pending: null
  };
  for (const word of WORDS) {
    if (word.length > 8) continue;
    for (const index of anchors)
      for (let k = 0; k < word.length; k++) {
        if (!first && v.board[index].letter !== word[k]) continue;
        for (const direction of ['horizontal', 'vertical']) {
          const row = Math.floor(index / 17) - (direction === 'vertical' ? k : 0),
            col = (index % 17) - (direction === 'horizontal' ? k : 0);
          if (row < 0 || col < 0 || (direction === 'vertical' ? row : col) + word.length > 17) continue;
          const rack = v.rack.map(t => t.letter);
          let fits = true,
            added = 0;
          for (let j = 0; j < word.length; j++) {
            const cell =
              v.board[
                (row + (direction === 'vertical' ? j : 0)) * 17 + col + (direction === 'horizontal' ? j : 0)
              ];
            if (cell) {
              if (cell.letter !== word[j]) {
                fits = false;
                break;
              }
            } else {
              let at = rack.indexOf(word[j]);
              if (at < 0) at = rack.indexOf('?');
              if (at < 0) {
                fits = false;
                break;
              }
              rack.splice(at, 1);
              added++;
            }
          }
          if (!fits || !added) continue;
          if (++trials > 900) return best || { kind: 'pass' };
          try {
            const a = { kind: 'place', word, row, col, direction },
              g = playScarabeo(fake, v.turn, a);
            if (g.pending.words.every(w => WORDS.has(w)) && g.pending.score > bestScore) {
              best = a;
              bestScore = g.pending.score;
            }
          } catch {}
        }
      }
  }
  return best || { kind: 'pass' };
}
const value = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };
function chessScore(g) {
  if (g.isCheckmate()) return -100000;
  const turn = g.turn();
  return g
    .board()
    .flat()
    .filter(Boolean)
    .reduce(
      (s, p) =>
        s +
        (p.color === turn ? 1 : -1) *
          (value[p.type] +
            (p.type === 'p' ? Math.min(p.square.charCodeAt(0) - 97, 104 - p.square.charCodeAt(0)) * 3 : 0)),
      0
    );
}
function chessSearch(g, depth, alpha, beta) {
  if (!depth || g.isGameOver()) return chessScore(g);
  let best = -Infinity;
  const moves = g
    .moves({ verbose: true })
    .sort((a, b) => (value[b.captured] || 0) - (value[a.captured] || 0));
  for (const m of moves) {
    g.move(m);
    const s = -chessSearch(g, depth - 1, -beta, -alpha);
    g.undo();
    best = Math.max(best, s);
    alpha = Math.max(alpha, s);
    if (alpha >= beta) break;
  }
  return best;
}
export function chooseAction(game, v, seat, strong = false) {
  if (strong) {
    const move = strongerActions[game]?.(v, seat);
    if (move) return move;
  }
  if (game === 'chess') {
    const g = new Chess(v.fen);
    let best = null,
      score = -Infinity;
    for (const m of g.moves({ verbose: true })) {
      g.move(m);
      const s = -chessSearch(g, 1, -Infinity, Infinity);
      g.undo();
      if (s > score) {
        score = s;
        best = { from: m.from, to: m.to, promotion: m.promotion || 'q' };
      }
    }
    return best;
  }
  if (game === 'checkers') {
    let best = null,
      score = -Infinity;
    for (const m of v.legalMoves) {
      const next = playCheckers(v, m.path).game,
        enemy = checkersMoves(next.board, next.turn),
        s =
          m.captures.length * 20 +
          Number(m.path.at(-1)[1] === (seat === 0 ? '8' : '1')) * 7 -
          Math.max(0, ...enemy.map(m => m.captures.length)) * 25;
      if (s > score) {
        score = s;
        best = { path: m.path };
      }
    }
    return best;
  }
  if (game === 'connect4') {
    const available = [3, 2, 4, 1, 5, 0, 6].filter(c => v.legalMoves.includes(c));
    for (const c of available) if (playConnect4(v, c).result) return { column: c };
    for (const c of available) {
      const enemy = { ...v, turn: 1 - seat };
      if (playConnect4(enemy, c).result) return { column: c };
    }
    return { column: available[0] };
  }
  if (game === 'uno') {
    if (v.canCatch) return { kind: 'catch-uno' };
    if (v.decidePenalty) return { kind: 'accept-four' };
    if (v.chooseColor)
      return {
        kind: 'color',
        color: ['red', 'yellow', 'green', 'blue'].sort(
          (a, b) => v.hand.filter(c => c.color === b).length - v.hand.filter(c => c.color === a).length
        )[0]
      };
    const legal = v.hand
      .filter(
        c =>
          v.legalMoves.includes(c.id) &&
          (c.value !== 'wild4' || !v.hand.some(other => other.color === v.color))
      )
      .sort((a, b) => Number(!a.color) - Number(!b.color));
    if (legal.length) {
      const c = legal[0],
        color = ['red', 'yellow', 'green', 'blue'].sort(
          (a, b) => v.hand.filter(c => c.color === b).length - v.hand.filter(c => c.color === a).length
        )[0];
      return { kind: 'play', card: c.id, color, uno: true };
    }
    return { kind: v.canPass ? 'pass' : 'draw' };
  }
  if (game === 'scarabeo') {
    if (v.pending) return { kind: 'vote', accept: v.pending.words.every(w => WORDS.has(w)) };
    return wordMove(v);
  }
  if (game === 'naval') {
    if (v.phase === 'placement') return { kind: 'deploy', fleet: randomFleet() };
    const tried = new Set(v.shots[seat].map(s => s.cell)),
      resolved = new Set(v.shots[seat].flatMap(s => s.sunkCells || []));
    for (const s of v.shots[seat])
      if (s.hit && !resolved.has(s.cell))
        for (const d of [-10, 10, -1, 1]) {
          const cell = s.cell + d;
          if (
            cell >= 0 &&
            cell < 100 &&
            (Math.abs(d) === 10 || Math.floor(cell / 10) === Math.floor(s.cell / 10)) &&
            !tried.has(cell)
          )
            return { kind: 'fire', cell };
        }
    const cells = Array.from({ length: 100 }, (_, i) => i)
      .filter(i => !tried.has(i))
      .sort((a, b) => (((a % 10) + Math.floor(a / 10)) % 2) - (((b % 10) + Math.floor(b / 10)) % 2));
    return { kind: 'fire', cell: cells[0] };
  }
  if (game === 'scopa') {
    let best = null,
      score = -Infinity;
    for (const m of v.legalMoves) {
      const cards = v.table.filter(c => m.take.includes(c.id)),
        s =
          cards.length * 3 +
          cards.filter(c => c.suit === DENARI).length * 2 +
          cards.filter(c => c.suit === DENARI && c.rank === 7).length * 30 +
          cards.filter(c => c.rank === 7).length * 5 +
          (cards.length && cards.length === v.table.length ? 15 : 0);
      if (s > score) {
        score = s;
        best = m;
      }
    }
    return best;
  }
  if (game === 'briscola' || game === 'briscola5') {
    if (v.phase === 'auction') return v.bid ? { kind: 'bid-pass' } : { kind: 'bid', rank: 7, target: 61 };
    if (v.phase === 'call') {
      const suit = [0, 1, 2, 3].sort(
        (a, b) =>
          v.hand.filter(c => c.suit === b).reduce((s, c) => s + POINTS[c.rank] + 1, 0) -
          v.hand.filter(c => c.suit === a).reduce((s, c) => s + POINTS[c.rank] + 1, 0)
      )[0];
      return { kind: 'call', suit, rank: v.callOptions.find(o => o.suit === suit).ranks[0] };
    }
    let best = null,
      score = -Infinity;
    for (const card of v.hand) {
      const trick = [...v.trick, { seat, card }],
        winner = trickWinner(trick, v.trump),
        points = trick.reduce((s, p) => s + POINTS[p.card.rank], 0),
        s =
          (v.trick.length && winner === seat ? points * 4 : 0) -
          POINTS[card.rank] * 2 -
          (card.suit === v.trump ? 7 : 0) +
          ORDER.indexOf(card.rank) * 0.1;
      if (s > score) {
        score = s;
        best = { kind: 'play', card: card.id };
      }
    }
    return best;
  }
  return null;
}
export function tutorial(game, v, seat, plies) {
  const a = chooseAction(game, v, seat),
    intro = {
      chess:
        'Proteggi il re, sviluppa i pezzi e cerca lo scaccomatto. Tocca un pezzo per vedere le caselle consentite.',
      checkers: 'Muovi sulle caselle scure. Le prese e le precedenze della dama italiana sono obbligatorie.',
      connect4: 'Scegli una colonna: la pedina cade in basso. Collega quattro pedine in linea.',
      uno: 'Abbina colore, numero o simbolo. Dichiara UNO quando resti con una carta. Le manche assegnano punti fino al traguardo di 500.',
      scarabeo:
        'Componi parole usando il tuo leggio. La prima copre il centro; poi collega le parole. Controlla riga, colonna e direzione. In singolo l’AI usa un piccolo lessico, non un dizionario completo.',
      naval:
        'Disponi le cinque navi, conferma la flotta, poi scegli una casella avversaria. I tiri si alternano anche dopo un centro.',
      briscola:
        'Asso e Tre sono le carte di maggior valore. Vince la briscola più alta o il seme di uscita; non devi rispondere al seme.',
      briscola5:
        'L’asta stabilisce la carta chiamata; chi la possiede è il socio segreto. Poi gioca per arrivare ai punti del contratto.',
      scopa:
        'La carta uguale ha precedenza sulla somma. Scegli una carta in mano e, se necessario, la combinazione da prendere. Si vince a 11 punti.'
    }[game];
  let reason = '';
  if (a) {
    if (game === 'chess')
      reason = 'Prova ' + a.from + ' → ' + a.to + ': una mossa valutata considerando la risposta avversaria.';
    if (game === 'checkers') reason = 'Prova ' + a.path.join(' → ') + ': rispetta le prese disponibili.';
    if (game === 'connect4')
      reason = 'Prova la colonna ' + (a.column + 1) + ': cerca quattro in fila e blocca le minacce.';
    if (game === 'uno')
      reason =
        a.kind === 'play'
          ? 'Questa carta è compatibile con quella sul tavolo. Scegli il colore se è un jolly.'
          : {
              draw: 'Pesca una carta. Puoi giocarla subito se è compatibile.',
              pass: 'Puoi passare dopo la pesca.',
              color: 'La prima carta è un jolly. Scegli il colore iniziale.',
              'accept-four':
                'Puoi pescare quattro carte o contestare se pensi che l’avversario avesse il colore attivo.',
              'catch-uno': 'L’avversario ha una carta e ha dimenticato di dichiarare UNO. Puoi segnalarlo.'
            }[a.kind] || '';
    if (game === 'scarabeo')
      reason =
        a.kind === 'place'
          ? 'Prova «' +
            a.word +
            '», riga ' +
            (a.row + 1) +
            ', colonna ' +
            (a.col + 1) +
            '. La proposta viene poi convalidata.'
          : a.kind === 'vote'
            ? 'Convalida solo parole riconosciute dal lessico del tutorial.'
            : 'Non trovo parole nel piccolo lessico: puoi passare o comporne una tu.';
    if (game === 'naval')
      reason =
        a.kind === 'deploy'
          ? 'Puoi sistemare le navi a mano oppure usare questa flotta casuale. Conferma per iniziare.'
          : 'Prova ' +
            String.fromCharCode(65 + Math.floor(a.cell / 10)) +
            ((a.cell % 10) + 1) +
            ': dopo un centro cerca le caselle adiacenti.';
    if (game === 'scopa')
      reason = a.take.length
        ? 'Con questa carta prendi ' +
          a.take.length +
          ' carte' +
          (a.take.length === v.table.length ? ' e svuoti il tavolo (salvo l’ultima giocata).' : '.')
        : 'Nessuna presa con questa carta: resta sul tavolo.';
    if (game.startsWith('briscola'))
      reason =
        a.kind === 'play'
          ? 'Prova ' +
            cardName(v.hand.find(c => c.id === a.card)) +
            ': valuta i punti nella presa e conserva le briscole utili.'
          : a.kind === 'bid'
            ? 'Apri l’asta con un Sette. Le chiamate successive devono scendere.'
            : a.kind === 'bid-pass'
              ? 'Puoi passare: uscirai dall’asta.'
              : 'Scegli il seme più sostenuto dalla tua mano; il socio resta segreto.';
  }
  return {
    title: plies < 2 ? 'Primi passi' : 'Il tuo turno · mossa ' + (plies + 1),
    text: intro,
    reason,
    action: a
  };
}
