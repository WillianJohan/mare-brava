// A Fúria de cada navio: a arrancada, o que dura com o golpe e o arremate.
import { entre, hz, varia } from '../instrumentos.js';

export const NAVIO_DA_FURIA = { tufao: 'andorinha', fantasmas: 'viralata', meteoros: 'touro', abismo: 'lanterna', martelo: 'cascudo' };

export function furias(i, { estouro, agua, trovao }) {
  const { tom, chiado, sino, pancada, arpejo } = i;

  const arrancada = () => {
    chiado(300, { para: 4000, dur: 0.34, volume: 0.3, filtro: 'bandpass', q: 1.2, ataque: 0.26 });
    for (const n of [50, 57, 62, 69]) tom(hz(n), { em: 0.28, dur: 0.6, volume: 0.085, tipo: 'sawtooth', corte: 2400, ataque: 0.02, sustenta: 0.2 });
    tom(70, { para: 36, dur: 0.6, volume: 0.45, em: 0.28 });
  };
  const INICIO = {
    // o vento dando voltas
    andorinha: () => {
      for (let k = 0; k < 9; k++) chiado(varia(380), { para: varia(1900), dur: 0.55, volume: 0.26, filtro: 'bandpass', q: 2.2, em: 0.3 + k * 0.43, ataque: 0.28 });
      chiado(240, { dur: 4.2, volume: 0.28, buf: 'grave', em: 0.3, ataque: 0.3, sustenta: 3.4, treme: 4.5 });
    },
    // coro de almas e canhões de além
    viralata: () => {
      for (const n of [57, 60, 64, 69]) tom(hz(n), { em: 0.3, dur: 2.8, volume: 0.06, tipo: 'triangle', desafina: entre(-12, 12), vib: 5, ritmo: entre(4, 6), ataque: 0.6, sustenta: 1.4 });
      for (let k = 0; k < 8; k++) { tom(varia(150), { para: 45, dur: 0.3, volume: 0.2, em: 0.5 + k * 0.28 }); chiado(1500, { para: 300, dur: 0.3, volume: 0.12, filtro: 'bandpass', q: 4, em: 0.5 + k * 0.28 }); }
    },
    // dez assobios caindo do céu
    touro: () => {
      chiado(160, { dur: 2.6, volume: 0.3, buf: 'grave', em: 0.3, ataque: 0.5, sustenta: 1.6 });
      for (let k = 0; k < 10; k++) tom(varia(1900, 0.12), { para: varia(320), dur: 0.72, volume: 0.06, em: 0.3 + k * 0.14, ataque: 0.2 });
    },
    // o buraco puxando: tudo sobe e aperta
    lanterna: () => {
      tom(38, { para: 110, dur: 2.7, volume: 0.3, tipo: 'sawtooth', corte: 420, q: 5, em: 0.2, ataque: 0.8, sustenta: 1.5, vib: 6, ritmo: 9 });
      chiado(200, { para: 5200, dur: 2.6, volume: 0.24, filtro: 'bandpass', q: 3, em: 0.3, ataque: 2.3 });
      for (let k = 0; k < 12; k++) tom(entre(500, 900), { para: 90, dur: 0.3, volume: 0.055, em: 0.4 + k * (0.24 - k * 0.009) });
    },
    // o céu fechando para o martelo
    cascudo: () => {
      trovao(0.8, 0.1);
      chiado(2800, { dur: 2.2, volume: 0.34, buf: 'estalos', filtro: 'highpass', em: 0.2 });
      tom(55, { dur: 2.2, volume: 0.14, tipo: 'sawtooth', corte: 600, vib: 4, ritmo: 30, ataque: 0.4, sustenta: 1.4 });
    },
  };
  const GOLPE = {
    cascudo: () => { pancada(70, { dur: 0.55, volume: 0.6 }); sino(196, { razao: 1.41, indice: 3, dur: 0.9, volume: 0.17 }); estouro(1.3); trovao(0.9, 0.1); },
    lanterna: () => { chiado(5000, { para: 100, dur: 0.22, volume: 0.34, filtro: 'lowpass' }); tom(420, { para: 28, dur: 0.5, volume: 0.45 }); estouro(1.4); agua(1.2, 0.25); },
    touro: () => estouro(1.1),
  };
  const FIM = () => arpejo([69, 62, 57], 0.09, { dur: 0.3, volume: 0.09, tipo: 'triangle' });

  return {
    // fase: 'inicio' | 'golpe' | 'fim' | 'pronta'
    furia(navio, fase = 'inicio') {
      if (fase === 'inicio') { arrancada(); (INICIO[navio] ?? INICIO.andorinha)(); }
      else if (fase === 'golpe') (GOLPE[navio] ?? (() => estouro(1.1)))();
      else if (fase === 'pronta') { [74, 81, 86].forEach((n, k) => sino(hz(n), { razao: 2, indice: 1.2, dur: 0.6, volume: 0.13, em: k * 0.09 })); chiado(500, { para: 3000, dur: 0.4, volume: 0.12, filtro: 'bandpass', ataque: 0.3 }); } else FIM();
    },
  };
}
