// Os disparos do navio, em três camadas quando pesa: estalo (ataque), corpo e cauda.
import { entre, varia } from '../instrumentos.js';

export function armas(i) {
  const { tom, chiado, sino, pancada } = i;
  // pólvora: o estalo, o murro grave e o ronco que fica no ar
  const polvora = (grave, forca) => {
    chiado(varia(5200), { para: 900, dur: 0.045, volume: 0.3 * forca, ataque: 0.002 });
    tom(varia(grave * 2.6), { para: grave * 0.55, dur: 0.26, volume: 0.55 * forca, ataque: 0.003 });
    tom(varia(grave * 3.2), { para: grave * 1.2, dur: 0.17, volume: 0.24 * forca, tipo: 'sawtooth', corte: 1100 });
    chiado(varia(1500), { para: 500, dur: 0.11, volume: 0.3 * forca, filtro: 'bandpass', q: 0.8 });
    chiado(varia(900), { para: 110, dur: varia(0.42, 0.15), volume: 0.26 * forca, buf: 'grave', em: 0.02, ataque: 0.02 });
  };
  const elos = (n, em) => { for (let k = 0; k < n; k++) sino(varia(1900, 0.18), { razao: 1.41, indice: 1.5, dur: 0.04, volume: 0.085, em: em + k * entre(0.028, 0.04) }); };
  const TIROS = {
    canhao: () => polvora(62, 1),
    metralha: () => {
      for (let k = 0; k < 3; k++) chiado(varia(4200, 0.25), { para: 600, dur: 0.07, volume: 0.24, em: k * entre(0.014, 0.026), ataque: 0.001 });
      tom(varia(190), { para: 70, dur: 0.11, volume: 0.3 });
      chiado(1400, { para: 300, dur: 0.22, volume: 0.09, em: 0.03 });
    },
    arqueiros: () => {
      tom(varia(520, 0.12), { para: 260, dur: 0.05, volume: 0.2, tipo: 'triangle' });
      chiado(varia(2400), { para: 6000, dur: 0.11, volume: 0.45, filtro: 'bandpass', q: 3, ataque: 0.02 });
    },
    balista: () => {
      pancada(varia(150), { dur: 0.09, volume: 0.34 });
      tom(varia(330), { para: 88, dur: 0.22, volume: 0.24, tipo: 'sawtooth', corte: 1400, vib: 24, ritmo: 38 });
      chiado(1800, { para: 4600, dur: 0.24, volume: 0.1, filtro: 'bandpass', q: 2, em: 0.03, ataque: 0.05 });
    },
    arpao: () => {
      pancada(varia(120), { dur: 0.1, volume: 0.32 });
      tom(varia(230), { para: 740, dur: 0.16, volume: 0.13, tipo: 'triangle' });
      elos(6, 0.05);
    },
    sifao: () => {
      chiado(varia(420), { para: 1700, dur: 0.34, volume: 0.45, filtro: 'bandpass', q: 1.6, ataque: 0.07 });
      sino(varia(820), { razao: 3.1, indice: 0.8, dur: 0.09, volume: 0.09 });
      chiado(3000, { dur: 0.3, volume: 0.16, buf: 'estalos', filtro: 'highpass', em: 0.12 });
    },
    barris: () => { pancada(varia(130), { dur: 0.16, volume: 0.42, parciais: [1, 1.57, 2.4] }); chiado(700, { para: 200, dur: 0.14, volume: 0.16, em: 0.1 }); },
    oleo: () => { tom(varia(120), { para: 340, dur: 0.14, volume: 0.24 }); tom(varia(90), { para: 210, dur: 0.12, volume: 0.18, em: 0.09 }); },
    minas: () => { sino(varia(760), { razao: 1.52, indice: 1.2, dur: 0.11, volume: 0.22 }); chiado(500, { para: 1400, dur: 0.14, volume: 0.22, filtro: 'bandpass', q: 1.5, em: 0.03 }); },
    morteiro: () => {
      polvora(46, 0.9);
      // o assobio da granada subindo e caindo
      tom(varia(700), { para: 1500, dur: 0.26, volume: 0.07, em: 0.05, ataque: 0.05 });
      tom(varia(1600), { para: 620, dur: 0.36, volume: 0.075, em: 0.3, ataque: 0.08, vib: 14, ritmo: 11 });
    },
    vigia: () => {
      chiado(varia(6000), { para: 1200, dur: 0.06, volume: 0.45, ataque: 0.001 });
      tom(varia(560), { para: 120, dur: 0.11, volume: 0.22, tipo: 'triangle' });
      chiado(1800, { para: 600, dur: 0.34, volume: 0.06, filtro: 'bandpass', q: 2, em: 0.05 });
    },
    gaivotas: () => {
      const f = varia(1500, 0.14);
      tom(f, { para: f * 1.18, dur: 0.05, volume: 0.13, tipo: 'sawtooth', corte: 3400 });
      tom(f * 1.15, { para: f * 0.7, dur: 0.12, volume: 0.13, tipo: 'sawtooth', corte: 3000, em: 0.05 });
    },
    ancora: () => { chiado(varia(280), { para: 900, dur: 0.24, volume: 0.36, filtro: 'bandpass', q: 3, ataque: 0.1 }); elos(3, 0.02); },
    ariete: () => { tom(varia(110), { para: 46, dur: 0.2, volume: 0.48 }); sino(varia(330), { razao: 1.6, indice: 1.4, dur: 0.22, volume: 0.1 }); chiado(700, { para: 180, dur: 0.14, volume: 0.24 }); },
    // as das armas novas
    bumerangue: () => {
      chiado(varia(900), { para: 1500, dur: 0.46, volume: 0.55, filtro: 'bandpass', q: 3.5, ataque: 0.05, treme: varia(15) });
      pancada(varia(420), { dur: 0.07, volume: 0.14 });
    },
    tridente: () => {
      sino(varia(620), { razao: 1.5, indice: 1.8, dur: 0.42, volume: 0.13 });
      sino(varia(930), { razao: 2.01, indice: 0.7, dur: 0.34, volume: 0.07, em: 0.02 });
      chiado(1400, { para: 4200, dur: 0.2, volume: 0.15, filtro: 'bandpass', q: 1.4, ataque: 0.06 });
    },
    coco: () => { pancada(varia(360, 0.12), { dur: 0.1, volume: 0.34, parciais: [1, 1.48, 2.9] }); tom(varia(500), { para: 820, dur: 0.14, volume: 0.07, em: 0.02 }); },
  };

  return {
    tiro: (e) => (TIROS[e.arma] ?? TIROS.canhao)(e),
    // sopro contínuo: os pulsos se sobrepõem e o filtro vai e volta, como quem respira
    chama: (e) => {
      const f = 650 + 300 * Math.sin(i.ctx.currentTime * 7);
      chiado(varia(f), { para: f * 1.8, dur: 0.46, volume: e.evoluido ? 0.2 : 0.17, filtro: 'bandpass', q: 0.7, ataque: 0.1 });
      chiado(180, { dur: 0.42, volume: 0.17, buf: 'grave', ataque: 0.1 });
      chiado(2600, { dur: 0.3, volume: 0.2, buf: 'estalos', filtro: 'highpass', ataque: 0.04 });
      if (e.evoluido) tom(varia(90), { para: 130, dur: 0.4, volume: 0.08, tipo: 'sawtooth', corte: 300, ataque: 0.1 });
    },
    raio: () => {
      chiado(varia(5000), { para: 1500, dur: 0.05, volume: 0.34, filtro: 'highpass', ataque: 0.001 });
      tom(varia(1500), { para: 80, dur: 0.15, volume: 0.13, tipo: 'sawtooth' });
      chiado(3200, { dur: 0.22, volume: 0.22, buf: 'estalos', filtro: 'highpass', em: 0.02 });
      chiado(500, { para: 80, dur: 0.45, volume: 0.3, buf: 'grave', em: 0.05, ataque: 0.03 });
    },
    'nova-gelo': () => {
      chiado(2500, { para: 8000, dur: 0.38, volume: 0.11, filtro: 'highpass', ataque: 0.08 });
      [88, 93, 96, 100].forEach((n, k) => sino(varia(440 * 2 ** ((n - 69) / 12), 0.01), { razao: 3.5, indice: 0.7, dur: 0.5, volume: 0.055, em: k * 0.035 }));
      tom(130, { para: 70, dur: 0.25, volume: 0.22 });
    },
  };
}
