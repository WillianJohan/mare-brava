// Botões, transições, moedas e missões: o barulho bom de fora da briga.
import { entre, hz, varia } from '../instrumentos.js';

// nome: [intervalo mínimo entre dois iguais, quanto a música abaixa (0 = nada), por quantos segundos]
export const UI = {
  toque: [0.05, 0], compra: [0.2, 0.5, 0.8], 'sem-dinheiro': [0.2, 0], moeda: [0.035, 0], contagem: [0.045, 0], carimbo: [0.08, 0], estrela: [0.08, 0],
  liberou: [0.2, 0.5, 0.7], 'barco-novo': [0.5, 0.25, 2], encaixou: [0.08, 0],
  'transicao-fase': [0.3, 0.3, 1.8], 'transicao-vitoria': [0.3, 0.2, 2], 'transicao-derrota': [0.3, 0.2, 2], 'transicao-mapa': [0.3, 0.6, 1],
  'transicao-mundo': [0.3, 0.3, 1.8], 'transicao-barco': [0.3, 0.2, 2.2], 'transicao-chefe': [0.3, 0.3, 1.2], 'transicao-simples': [0.3, 0],
};

export function interfaceSons(i, premio) {
  const { tom, chiado, sino, pancada, arpejo } = i;
  let serie = 0;
  let ultima = -9;
  const metais = (notas, em, dur, volume = 0.09) => notas.forEach((n) => { for (const d of [-7, 7]) tom(hz(n), { em, dur, volume, tipo: 'sawtooth', corte: 2400, desafina: d, ataque: 0.03, sustenta: dur * 0.5 }); });
  const brilho = (em, dur = 0.5) => chiado(6500, { dur, volume: 0.06, filtro: 'highpass', ataque: dur * 0.3, em });
  const assopro = (de, para, dur, em = 0, volume = 0.22) => chiado(de, { para, dur, volume, filtro: 'bandpass', q: 1.3, ataque: dur * 0.5, em });
  const baque = (em, forca = 1) => { tom(120, { para: 38, dur: 0.3, volume: 0.45 * forca, em, ataque: 0.003 }); chiado(1500, { para: 200, dur: 0.16, volume: 0.25 * forca, em }); pancada(110, { dur: 0.14, volume: 0.25 * forca, em }); };
  const bolha = (em) => { const f = entre(350, 800); tom(f, { para: f * 2.1, dur: 0.08, volume: 0.1, em }); };

  // cada moeda em sequência sobe um degrau
  function moeda(em = 0) {
    const agora = i.ctx.currentTime;
    serie = agora - ultima < 0.8 ? Math.min(serie + 1, 16) : 0;
    ultima = agora;
    const n = 83 + [0, 2, 4, 7, 9][serie % 5] + 12 * Math.floor(serie / 5) * 0.5;
    sino(hz(n), { razao: 1.5, indice: 0.6, dur: 0.16, volume: 0.13, em });
    sino(hz(n + 5), { razao: 1.5, indice: 0.6, dur: 0.22, volume: 0.1, em: em + 0.045 });
  }

  const sons = {
    toque: () => { tom(varia(520), { para: 800, dur: 0.07, volume: 0.22, tipo: 'triangle' }); },
    compra: () => { pancada(200, { dur: 0.1, volume: 0.3 }); premio.moedas(7, 0.05); metais([67, 72], 0.22, 0.14); metais([72, 76, 79], 0.36, 0.45); brilho(0.36); },
    'sem-dinheiro': () => { tom(160, { para: 140, dur: 0.14, volume: 0.22, tipo: 'sawtooth', corte: 700 }); tom(120, { para: 96, dur: 0.24, volume: 0.24, tipo: 'sawtooth', corte: 600, em: 0.16 }); },
    moeda: () => moeda(),
    contagem: (passo = 0) => tom(hz(72 + Math.round(passo * 24)), { dur: 0.05, volume: 0.13, tipo: 'square', corte: 3200, ataque: 0.002 }),
    carimbo: () => { baque(0, 0.8); chiado(3200, { dur: 0.05, volume: 0.2, filtro: 'bandpass' }); },
    estrela: () => { [88, 95, 100].forEach((n, k) => sino(hz(n), { razao: 2, indice: 0.5, dur: 0.4, volume: 0.09, em: k * 0.055 })); brilho(0.08, 0.35); },
    liberou: () => { assopro(500, 4000, 0.2); arpejo([72, 76, 79, 84], 0.055, { em: 0.18, dur: 0.3, volume: 0.13, tipo: 'square', corte: 3000 }); sino(hz(96), { razao: 2, indice: 0.7, dur: 0.6, volume: 0.09, em: 0.4 }); },
    'barco-novo': () => { metais([55, 62], 0, 0.18); metais([60, 67], 0.2, 0.18); metais([64, 72, 76, 79], 0.4, 1); tom(98, { dur: 0.6, volume: 0.3, em: 0.4 }); premio.moedas(10, 0.45); brilho(0.4, 0.9); },
    encaixou: () => { pancada(240, { dur: 0.08, volume: 0.3 }); sino(900, { razao: 1.41, indice: 1.6, dur: 0.14, volume: 0.12, em: 0.07 }); },
    // os tempos de cada vinheta acompanham o desenho em tela/transicoes/
    'transicao-fase': () => {
      assopro(250, 1800, 0.42);
      baque(0.44, 1.2); chiado(2500, { dur: 0.12, volume: 0.25, buf: 'estalos', em: 0.45 });
      metais([62, 69], 0.66, 0.14); metais([62, 69], 0.82, 0.14); metais([67, 74, 79], 0.98, 0.6);
      baque(0.66, 0.5); assopro(3000, 500, 0.35, 1.76);
    },
    'transicao-vitoria': () => {
      assopro(300, 5000, 0.38);
      for (let k = 0; k < 8; k++) tom(hz(72 + [0, 4, 7, 12, 7, 12, 16, 19][k]), { dur: 0.16, volume: 0.13, tipo: 'square', corte: 3200, em: 0.48 + k * 0.055 });
      metais([60, 64, 67, 72], 0.95, 0.9); tom(65, { dur: 0.7, volume: 0.35, em: 0.95 });
      premio.moedas(14, 0.9); brilho(0.95, 0.9);
    },
    'transicao-derrota': () => {
      chiado(200, { para: 900, dur: 0.65, volume: 0.35, buf: 'grave', ataque: 0.4 });
      for (let k = 0; k < 14; k++) bolha(0.25 + k * entre(0.07, 0.1));
      [[55, 0.55], [54, 0.83], [53, 1.11]].forEach(([n, em]) => tom(hz(n), { em, dur: 0.26, volume: 0.2, tipo: 'sawtooth', corte: 900, q: 3, ataque: 0.04, sustenta: 0.12 }));
      tom(hz(52), { para: hz(47), em: 1.39, dur: 0.6, volume: 0.22, tipo: 'sawtooth', corte: 800, q: 3, ataque: 0.04, sustenta: 0.3, vib: 5, ritmo: 6 });
    },
    'transicao-mapa': () => {
      chiado(900, { para: 3500, dur: 0.5, volume: 0.2, filtro: 'bandpass', q: 0.8, buf: 'estalos', ataque: 0.1 }); assopro(600, 2200, 0.5, 0, 0.16);
      arpejo([74, 79, 83], 0.09, { em: 0.42, dur: 0.3, volume: 0.13, tipo: 'triangle' });
      chiado(3500, { para: 900, dur: 0.45, volume: 0.18, filtro: 'bandpass', q: 0.8, buf: 'estalos', em: 0.95 });
    },
    'transicao-mundo': () => {
      assopro(400, 1200, 0.45);
      baque(0.5, 1.4); chiado(1200, { dur: 0.25, volume: 0.25, buf: 'estalos', em: 0.52 });
      metais([55, 62, 67], 0.78, 0.2); metais([60, 67, 72], 0.99, 0.55); sino(hz(84), { razao: 2, indice: 1, dur: 0.8, volume: 0.1, em: 0.78 });
      tom(95, { para: 210, em: 1.6, dur: 0.5, volume: 0.13, tipo: 'sawtooth', corte: 900, q: 9, vib: 25, ritmo: 27, ataque: 0.1 });
    },
    'transicao-barco': () => {
      assopro(200, 1500, 0.34);
      for (const em of [0.38, 0.54, 0.7, 0.86, 0.95, 1.02]) { pancada(entre(190, 330), { dur: 0.1, volume: 0.34, em }); sino(entre(1500, 2300), { razao: 1.41, indice: 1.6, dur: 0.09, volume: 0.07, em }); }
      for (let k = 0; k < 10; k++) tom(110, { dur: 0.05, volume: 0.1 + k * 0.012, em: 1.08 + k * 0.026, ataque: 0.002 });
      chiado(5000, { dur: 0.3, volume: 0.25, filtro: 'highpass', em: 1.36 }); tom(70, { para: 40, dur: 0.5, volume: 0.4, em: 1.36 });
      metais([60, 67], 1.38, 0.13); metais([65, 72], 1.52, 0.13); metais([67, 72, 76, 79], 1.66, 0.55);
      baque(1.64, 0.8); brilho(1.4, 0.7);
    },
    'transicao-chefe': () => {
      for (const em of [0.1, 0.46, 0.82]) { tom(hz(57), { em, dur: 0.17, volume: 0.17, tipo: 'sawtooth', corte: 1500, sustenta: 0.1 }); tom(hz(63), { em: em + 0.18, dur: 0.17, volume: 0.17, tipo: 'sawtooth', corte: 1500, sustenta: 0.1 }); }
      baque(0.16, 1.2); baque(0.3, 0.7);
    },
    'transicao-simples': () => { assopro(1600, 300, 0.36, 0, 0.18); assopro(300, 1600, 0.36, 0.45, 0.18); },
  };

  // o que a fase avisa
  const eventos = {
    moeda: () => moeda(),
    objetivo: () => { sino(hz(79), { razao: 2, indice: 0.6, dur: 0.35, volume: 0.15 }); sino(hz(86), { razao: 2, indice: 0.6, dur: 0.5, volume: 0.13, em: 0.09 }); },
    missao: (e) => {
      if (e.situacao === 'perdida') arpejo([65, 61], 0.12, { dur: 0.2, volume: 0.11, tipo: 'triangle' });
      else { sons.carimbo(); arpejo([76, 79, 84, 88], 0.06, { em: 0.08, dur: 0.3, volume: 0.13, tipo: 'square', corte: 3000 }); }
    },
    'fase-vencida': () => { metais([60, 67], 0, 0.14); metais([60, 67], 0.16, 0.14); metais([67, 72, 76, 79], 0.32, 1); tom(98, { dur: 0.6, volume: 0.3, em: 0.32 }); brilho(0.35, 0.8); },
  };
  return { sons, eventos };
}
