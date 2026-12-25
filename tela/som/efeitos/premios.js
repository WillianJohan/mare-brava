// O que se ganha: pérolas, coração, baú, cartas, nível, evolução, tesouro.
import { entre, hz, varia } from '../instrumentos.js';

export function premios(i) {
  const { tom, chiado, sino, pancada, arpejo } = i;
  const ESCALA = [0, 2, 4, 7, 9];
  let serie = 0;
  let ultima = -9;

  const moedas = (n, em = 0) => { for (let k = 0; k < n; k++) sino(hz([91, 96, 93, 98, 95, 100][k % 6]) * varia(1, 0.01), { razao: 1.5, indice: 0.6, dur: 0.18, volume: 0.075, em: em + k * entre(0.05, 0.075) }); };
  // metais de fanfarra: duas ondas desafinadas que abrem
  const metais = (notas, em, dur, volume = 0.1) => notas.forEach((n) => { for (const d of [-7, 7]) tom(hz(n), { em, dur, volume, tipo: 'sawtooth', corte: 2400, desafina: d, ataque: 0.04, sustenta: dur * 0.5 }); });
  const brilho = (em, dur = 0.6) => chiado(6500, { dur, volume: 0.06, filtro: 'highpass', ataque: dur * 0.4, em });

  // quanto mais rara a carta, mais festa
  const carta = (raridade, em = 0) => {
    if (raridade >= 4) {
      metais([60, 67], em, 0.16); metais([60, 67], em + 0.17, 0.16); metais([65, 72], em + 0.34, 0.16); metais([67, 72, 76, 84], em + 0.52, 1.1, 0.085);
      arpejo([84, 88, 91, 96], 0.06, { em: em + 0.6, dur: 0.5, volume: 0.08, tipo: 'triangle' });
      tom(98, { dur: 0.7, volume: 0.3, em: em + 0.52 });
      chiado(7000, { dur: 1.1, volume: 0.13, filtro: 'highpass', em: em + 0.52, ataque: 0.01 });
      return;
    }
    const notas = [[72, 76], [72, 76, 79], [72, 76, 79, 83, 86]][Math.max(0, raridade - 1)];
    notas.forEach((n, k) => sino(hz(n), { razao: 2, indice: 0.5, dur: 0.4 + raridade * 0.08, volume: 0.11, em: em + k * 0.075 }));
    if (raridade >= 3) { brilho(em, 0.8); metais([60, 67], em + 0.1, 0.5, 0.05); }
  };

  return {
    moedas,
    carta,
    coleta: (e) => {
      if (e.item === 'xp') {
        const agora = i.ctx.currentTime;
        serie = agora - ultima < 0.7 ? Math.min(serie + 1, 19) : 0;
        ultima = agora;
        const nota = hz(74 + 12 * Math.floor(serie / 5) + ESCALA[serie % 5]);
        tom(nota, { dur: 0.11, volume: 0.19, tipo: 'triangle', ataque: 0.002 });
        sino(nota * 2, { razao: 1.5, indice: 0.35, dur: 0.14, volume: 0.07 });
      } else if (e.item === 'ima') { tom(280, { para: 1300, dur: 0.5, volume: 0.17, tipo: 'triangle', vib: 40, ritmo: 16 }); brilho(0.1, 0.45); }
      else if (e.item === 'vento') { chiado(350, { para: 3200, dur: 0.7, volume: 0.28, filtro: 'bandpass', q: 1.5, ataque: 0.25 }); arpejo([79, 83, 86], 0.06, { dur: 0.2, volume: 0.08 }); }
      else if (e.item === 'bomba') { tom(90, { para: 30, dur: 0.9, volume: 0.6 }); chiado(2600, { para: 80, dur: 1.1, volume: 0.45, buf: 'grave' }); chiado(5000, { para: 400, dur: 0.5, volume: 0.3 }); }
    },
    cura: () => { [72, 76, 79, 84].forEach((n, k) => sino(hz(n), { razao: 1, indice: 0.4, dur: 0.45, volume: 0.1, em: k * 0.065 })); tom(hz(48), { dur: 0.5, volume: 0.14, ataque: 0.08 }); },
    nivel: () => { arpejo([67, 72, 76, 79], 0.07, { dur: 0.22, volume: 0.15, tipo: 'square', corte: 2800 }); metais([72, 76, 79], 0.3, 0.45, 0.055); tom(131, { dur: 0.35, volume: 0.22, em: 0.3 }); brilho(0.3); },
    cartas: (e) => carta(e.raridade ?? 1),
    // tampa rangendo, ferrolho, moedas e o brilho; a raridade fecha
    bau: (e) => {
      pancada(130, { dur: 0.16, volume: 0.36 });
      tom(150, { para: 330, dur: 0.32, volume: 0.12, tipo: 'sawtooth', corte: 1100, q: 9, vib: 22, ritmo: 29, ataque: 0.08 });
      moedas(8, 0.28);
      brilho(0.3, 0.8);
      carta(Math.max(2, e.raridade ?? 2), 0.55);
    },
    // o navio cresce: o casco estica rangendo, a corneta sobe e a água assenta
    estagio: () => {
      tom(55, { para: 165, dur: 1.2, volume: 0.3, tipo: 'sawtooth', corte: 520, q: 6, ataque: 0.3 });
      chiado(1500, { dur: 1, volume: 0.3, buf: 'estalos' });
      for (let k = 0; k < 4; k++) pancada(120 + k * 45, { dur: 0.14, volume: 0.3, em: k * 0.19 });
      metais([55, 62], 0.55, 0.2); metais([60, 67], 0.76, 0.2); metais([64, 72, 76], 0.98, 0.9);
      chiado(500, { para: 2500, dur: 0.8, volume: 0.2, filtro: 'bandpass', q: 0.8, em: 0.9, ataque: 0.15 });
    },
    evolucao: () => {
      chiado(400, { para: 6000, dur: 0.55, volume: 0.22, filtro: 'bandpass', q: 1.2, ataque: 0.45 });
      arpejo([60, 64, 67, 72, 76, 79, 84], 0.06, { dur: 0.36, volume: 0.13, tipo: 'square', corte: 3200 });
      metais([48, 55, 64, 72], 0.46, 1.1, 0.075);
      sino(hz(96), { razao: 2, indice: 0.8, dur: 1.2, volume: 0.09, em: 0.46 });
      tom(80, { para: 40, dur: 0.6, volume: 0.45, em: 0.46 });
    },
    // a arma entrando no encaixe
    instalou: () => { pancada(230, { dur: 0.09, volume: 0.28 }); sino(820, { razao: 1.41, indice: 1.6, dur: 0.12, volume: 0.1, em: 0.09 }); pancada(170, { dur: 0.1, volume: 0.32, em: 0.16 }); },
    'bolha-estourou': () => {
      tom(320, { para: 1600, dur: 0.07, volume: 0.3 });
      chiado(5200, { para: 1800, dur: 0.14, volume: 0.22, filtro: 'highpass' });
      for (let k = 0; k < 6; k++) { const f = entre(700, 1800); tom(f, { para: f * 1.6, dur: 0.05, volume: 0.06, em: 0.05 + k * entre(0.02, 0.05) }); }
    },
    'tesouro-surgiu': () => { arpejo([69, 76, 81, 80, 76, 81], 0.11, { dur: 0.3, volume: 0.14, tipo: 'triangle' }); moedas(4, 0.6); brilho(0.4); },
    'tesouro-conquistado': () => { metais([55, 62], 0, 0.18); metais([60, 67], 0.19, 0.18); metais([64, 72, 79], 0.38, 0.8); moedas(16, 0.25); brilho(0.4, 0.9); },
    'tesouro-perdido': () => arpejo([64, 60, 55], 0.19, { dur: 0.34, volume: 0.15, tipo: 'triangle', vib: 6, ritmo: 5 }),
    tinido: (progresso) => sino(hz(64 + Math.round(progresso * 24)), { razao: 2, indice: 0.5, dur: 0.18, volume: 0.1 }),
    voltou: () => { [72, 79].forEach((n, k) => sino(hz(n), { razao: 1, indice: 0.8, dur: 0.7, volume: 0.16, em: k * 0.14 })); },
    // um navio amigo ou rival deixou o mar
    saiu: () => arpejo([67, 60], 0.14, { dur: 0.25, volume: 0.1, tipo: 'triangle' }),
    'mare-fugiu': () => arpejo([72, 68, 63], 0.1, { dur: 0.2, volume: 0.12, tipo: 'triangle' }),
  };
}
