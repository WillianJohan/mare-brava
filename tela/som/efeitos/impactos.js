// Pancadas, estouros e o que acontece com o casco: cada material soa diferente.
import { entre, varia } from '../instrumentos.js';
import { familia } from './familias.js';

export function impactos(i) {
  const { tom, chiado, sino, pancada } = i;

  const estouro = (forca) => {
    chiado(varia(3800), { para: 500, dur: 0.07, volume: 0.28 + forca * 0.12, ataque: 0.002 });
    tom(varia(125), { para: 34, dur: 0.24 + forca * 0.3, volume: 0.36 + forca * 0.24 });
    chiado(varia(1300 * forca + 300), { para: 70, dur: 0.3 + forca * 0.45, volume: 0.22 + forca * 0.24, buf: 'grave', ataque: 0.008 });
    if (forca > 0.7) chiado(2200, { dur: 0.3 + forca * 0.4, volume: 0.22, buf: 'estalos', em: 0.08 });
  };
  const agua = (forca, em = 0) => {
    chiado(varia(900), { para: 2600, dur: 0.18 + forca * 0.25, volume: 0.16 + forca * 0.14, filtro: 'bandpass', q: 0.8, em, ataque: 0.03 });
    chiado(4200, { para: 1600, dur: 0.3 + forca * 0.4, volume: 0.07 + forca * 0.06, filtro: 'highpass', em: em + 0.06, ataque: 0.05 });
    for (let k = 0; k < 3; k++) { const f = entre(500, 1100); tom(f, { para: f * 1.7, dur: 0.05, volume: 0.035, em: em + 0.12 + k * entre(0.04, 0.09) }); }
  };
  // como cada família soa ao levar um tiro
  const ACERTOS = {
    carne: () => { tom(varia(260, 0.18), { para: 110, dur: 0.07, volume: 0.19, tipo: 'triangle' }); chiado(1100, { para: 400, dur: 0.05, volume: 0.13 }); },
    casco: () => pancada(varia(620, 0.14), { dur: 0.08, volume: 0.21, parciais: [1, 1.42] }),
    madeira: () => pancada(varia(240, 0.16), { dur: 0.1, volume: 0.24 }),
    gosma: () => { tom(varia(190, 0.2), { para: 420, dur: 0.08, volume: 0.17 }); chiado(700, { para: 1800, dur: 0.05, volume: 0.09, filtro: 'bandpass', q: 4 }); },
    fantasma: () => sino(varia(760, 0.2), { razao: 1.33, indice: 1, dur: 0.14, volume: 0.14 }),
  };

  return {
    estouro,
    agua,
    acerto: (e) => {
      (ACERTOS[{ ave: 'carne', canto: 'carne', monstro: 'carne', peixe: 'carne' }[familia(e.inimigo)] ?? familia(e.inimigo)] ?? ACERTOS.carne)();
      if (e.critico) { sino(varia(1500), { razao: 1.5, indice: 1, dur: 0.16, volume: 0.1 }); tom(varia(1100), { para: 2200, dur: 0.06, volume: 0.08, tipo: 'triangle' }); }
    },
    explosao: (e) => {
      const forca = Math.min(1.3, (e.raio ?? 4) / 8);
      estouro(forca);
      if (e.elemento === 'gelo') [96, 101].forEach((n, k) => sino(440 * 2 ** ((n - 69) / 12), { razao: 3.5, dur: 0.3, volume: 0.06, em: k * 0.04 }));
      else if (e.elemento === 'fogo') chiado(1500, { para: 500, dur: 0.6, volume: 0.24, buf: 'estalos', em: 0.05 });
      else if (forca < 0.6) agua(forca, 0.08);
    },
    // as ondas de choque das armas sem elemento
    nova: () => estouro(0.6),
    // o casco apanhando: o murro e a madeira rangendo
    'dano-jogador': () => {
      tom(varia(150), { para: 45, dur: 0.3, volume: 0.6 });
      pancada(varia(210), { dur: 0.16, volume: 0.4 });
      chiado(2200, { para: 500, dur: 0.22, volume: 0.3, buf: 'estalos' });
      tom(varia(160), { para: varia(105), dur: 0.42, volume: 0.13, tipo: 'sawtooth', corte: 750, q: 8, em: 0.06, ataque: 0.05, vib: 14, ritmo: 23 });
    },
    'onda-bateu': () => { estouro(1.3); agua(1.4, 0.05); chiado(2600, { para: 250, dur: 1.2, volume: 0.42, ataque: 0.05 }); },
    'onda-surfada': () => {
      chiado(500, { para: 3400, dur: 0.9, volume: 0.34, filtro: 'bandpass', q: 0.8, ataque: 0.25 });
      i.arpejo([67, 74, 79, 83], 0.07, { em: 0.15, dur: 0.24, volume: 0.13, tipo: 'square', corte: 2600 });
    },
    // um navio vai ao fundo: estrondo, madeira partindo, o casco gemendo e as bolhas
    afundou: () => {
      estouro(1.4);
      chiado(2600, { para: 350, dur: 0.7, volume: 0.38, buf: 'estalos', em: 0.1 });
      for (let k = 0; k < 4; k++) pancada(entre(130, 320), { dur: 0.13, volume: 0.24, em: 0.15 + k * entre(0.09, 0.16) });
      tom(230, { para: 40, em: 0.25, dur: 1.5, volume: 0.26, tipo: 'sawtooth', corte: 520, q: 6, ataque: 0.12, vib: 9, ritmo: 7 });
      agua(1, 0.5);
      for (let k = 0; k < 7; k++) { const f = entre(180, 520); tom(f, { para: f * 1.8, dur: 0.09, volume: 0.1, em: 0.8 + k * entre(0.1, 0.17) }); }
    },
  };
}
