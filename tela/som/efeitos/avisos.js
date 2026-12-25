// Os avisos: têm de furar qualquer barulho.
import { entre, hz, varia } from '../instrumentos.js';

export function avisos(i) {
  const { tom, chiado, sino, pancada, arpejo } = i;

  // o estalo seco e, um instante depois, o trovão rolando
  const trovao = (forca, em = 0) => {
    chiado(varia(900), { para: 55, dur: 1.4 + forca * 0.7, volume: 0.5 * forca, em, ataque: 0.04, buf: 'grave' });
    chiado(420, { para: 90, dur: 0.8, volume: 0.3 * forca, em: em + entre(0.25, 0.5), ataque: 0.1, buf: 'grave', treme: 7 });
    tom(68, { para: 30, em: em + 0.06, dur: 1 + forca * 0.5, volume: 0.24 * forca, ataque: 0.06 });
  };
  const buzina = (em, notas, dur, volume = 0.17) => notas.forEach((n) => tom(hz(n), { em, dur, volume, tipo: 'sawtooth', corte: 800, q: 2, ataque: 0.1, sustenta: dur * 0.5, vib: 2, ritmo: 5 }));

  return {
    trovao,
    // o da nuvem de estimação cai toda hora: só um estalo
    relampago: (e) => {
      if (e.manso) { chiado(varia(5200), { para: 1500, dur: 0.09, volume: 0.24, filtro: 'highpass' }); chiado(3000, { dur: 0.12, volume: 0.22, buf: 'estalos', filtro: 'highpass' }); return; }
      chiado(7000, { para: 1500, dur: 0.1, volume: 0.45, filtro: 'highpass', ataque: 0.001 });
      chiado(2600, { dur: 0.25, volume: 0.4, buf: 'estalos', em: 0.03 });
      trovao(1, 0.07);
    },
    // o rugido cresce enquanto a onda se levanta
    'onda-gigante': () => {
      chiado(110, { para: 950, dur: 2.9, volume: 0.45, ataque: 2 });
      chiado(70, { para: 300, dur: 2.9, volume: 0.5, buf: 'grave', ataque: 1.6 });
      tom(46, { para: 92, dur: 2.7, volume: 0.22, tipo: 'sawtooth', corte: 280, ataque: 1.6 });
      buzina(0, [50, 56], 0.5, 0.13);
    },
    'elite-chegou': () => { buzina(0, [57], 0.22); buzina(0.24, [57, 63], 0.55); for (let k = 0; k < 2; k++) pancada(90, { dur: 0.25, volume: 0.4, em: k * 0.24 }); },
    // buzina de navio fantasma e tambor de guerra
    'chefe-chegou': (e) => {
      for (const em of [0, 0.8]) buzina(em, [38, 39, 50], 0.72);
      for (let k = 0; k < 4; k++) tom(95, { para: 40, dur: 0.28, volume: 0.5, em: 1.55 + k * 0.14 + (k === 3 ? 0.1 : 0) });
      chiado(200, { para: 60, dur: 2.2, volume: 0.3, buf: 'grave', ataque: 0.5 });
      if (e.final) { buzina(1.6, [33, 45, 46], 1.3, 0.15); sino(110, { razao: 1.4, indice: 3, dur: 2.4, volume: 0.22, em: 1.6 }); trovao(0.8, 1.7); }
    },
    'chefe-morto': () => { arpejo([62, 66, 69, 74], 0.13, { em: 0.35, dur: 0.45, volume: 0.17, tipo: 'square', corte: 2200 }); sino(hz(86), { razao: 2, indice: 1, dur: 1.2, volume: 0.1, em: 0.9 }); },
    // tambor avisando o cardume
    onda: () => { for (const em of [0, 0.16, 0.32]) { tom(135, { para: 58, em, dur: 0.15, volume: 0.42 }); chiado(1800, { para: 500, em, dur: 0.06, volume: 0.14 }); } },
    mare: () => { for (let k = 0; k < 3; k++) sino(hz(74), { razao: 2.4, indice: 1.6, dur: 0.5, volume: 0.13, em: k * 0.22 }); },
    // o coração batendo abafado com o casco por um fio
    coracao: () => { tom(72, { para: 40, dur: 0.16, volume: 0.55, ataque: 0.015 }); tom(62, { para: 36, dur: 0.2, volume: 0.4, em: 0.22, ataque: 0.015 }); },
  };
}
