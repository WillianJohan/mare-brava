// A voz dos bichos: como morrem, como são engolidos e o que fazem antes de atacar.
import { entre, hz, varia } from '../instrumentos.js';
import { familia } from './familias.js';

export function bichos(i, { estouro, agua }) {
  const { tom, chiado, sino, pancada } = i;

  const MORTES = {
    carne: () => { tom(varia(420, 0.2), { para: 90, dur: 0.13, volume: 0.2, tipo: 'square', corte: 1500 }); chiado(1700, { para: 300, dur: 0.12, volume: 0.17 }); },
    // peixe: um "blup" e o rabo batendo na água
    peixe: () => { const f = varia(300, 0.22); tom(f, { para: f * 2.4, dur: 0.08, volume: 0.22 }); chiado(varia(2400), { para: 700, dur: 0.14, volume: 0.17, filtro: 'bandpass', q: 1, em: 0.03 }); },
    casco: () => { pancada(varia(520, 0.18), { dur: 0.09, volume: 0.24, parciais: [1, 1.42, 2.7] }); chiado(3000, { dur: 0.14, volume: 0.34, buf: 'estalos' }); tom(varia(210), { para: 80, dur: 0.1, volume: 0.15, em: 0.04 }); },
    ave: () => { const f = varia(1250, 0.15); tom(f, { para: f * 0.55, dur: 0.17, volume: 0.11, tipo: 'sawtooth', corte: 3200, vib: 90, ritmo: 26 }); chiado(3400, { para: 1500, dur: 0.18, volume: 0.09, filtro: 'highpass', em: 0.05, treme: 30 }); },
    gosma: () => { const f = varia(150, 0.2); tom(f, { para: f * 3.4, dur: 0.11, volume: 0.22 }); chiado(600, { para: 2400, dur: 0.11, volume: 0.15, filtro: 'bandpass', q: 5, em: 0.02 }); tom(f * 2.2, { para: f, dur: 0.1, volume: 0.1, em: 0.08 }); },
    madeira: () => { pancada(varia(190, 0.2), { dur: 0.14, volume: 0.32 }); chiado(2400, { para: 700, dur: 0.25, volume: 0.3, buf: 'estalos' }); chiado(1200, { para: 300, dur: 0.25, volume: 0.12, em: 0.06 }); },
    canto: () => { [81, 76, 72].forEach((n, k) => tom(hz(n) * varia(1, 0.02), { dur: 0.16, volume: 0.09, em: k * 0.06, vib: 12, ritmo: 7 })); chiado(2000, { para: 500, dur: 0.18, volume: 0.08 }); },
    fantasma: () => { const f = varia(520, 0.15); tom(f, { para: f * 0.45, dur: 0.5, volume: 0.11, vib: 30, ritmo: 8, ataque: 0.05 }); chiado(1800, { para: 600, dur: 0.45, volume: 0.07, filtro: 'bandpass', q: 6, ataque: 0.1 }); },
    monstro: () => { tom(varia(120), { para: 40, dur: 0.6, volume: 0.4, tipo: 'sawtooth', corte: 600, q: 5 }); chiado(900, { para: 100, dur: 0.6, volume: 0.3, buf: 'grave' }); },
  };

  let combo = 0;
  let ultima = -9;
  // nhac: os dentes batem, a mandíbula fecha e engole; mordida em cima de mordida sobe de tom
  const engoliu = (e) => {
    const agora = i.ctx.currentTime;
    combo = agora - ultima < 1.3 ? Math.min(combo + 1, 12) : 0;
    ultima = agora;
    const sobe = 2 ** (combo / 14) / Math.sqrt(Math.max(0.8, e.raio ?? 1));
    chiado(3200 * sobe, { para: 700, dur: 0.045, volume: 0.3, ataque: 0.001 });
    pancada(340 * sobe, { dur: 0.05, volume: 0.22, parciais: [1, 1.9] });
    tom(150 * sobe, { para: 90 * sobe, dur: 0.08, volume: 0.3, tipo: 'square', corte: 800, em: 0.045 });
    chiado(2400 * sobe, { para: 500, dur: 0.05, volume: 0.2, em: 0.075, ataque: 0.001 });
    tom(230 * sobe, { para: 640 * sobe, dur: 0.11, volume: 0.24, em: 0.11 });
    if (combo >= 3) sino(hz(79 + combo), { razao: 2, indice: 0.5, dur: 0.14, volume: 0.06, em: 0.12 });
  };

  // o que se ouve quando o inimigo troca de ação (lido do mundo pela vigia)
  const ACOES = {
    mordida: () => {
      chiado(2400, { para: 300, dur: 0.1, volume: 0.4, filtro: 'bandpass', q: 1.2, ataque: 0.001 });
      tom(190, { para: 55, em: 0.05, dur: 0.16, volume: 0.36, tipo: 'square', corte: 900 });
      pancada(300, { dur: 0.06, volume: 0.2, em: 0.05 });
    },
    estocada: () => { chiado(1200, { para: 5000, dur: 0.22, volume: 0.5, filtro: 'bandpass', q: 2, ataque: 0.04 }); sino(1400, { razao: 1.5, indice: 0.6, dur: 0.16, volume: 0.14 }); },
    zonzo: () => { tom(420, { para: 300, dur: 0.55, volume: 0.13, tipo: 'triangle', vib: 60, ritmo: 8 }); [88, 91, 95].forEach((n, k) => sino(hz(n), { razao: 2, indice: 0.3, dur: 0.14, volume: 0.05, em: 0.1 + k * 0.13 })); },
    inflar: () => { tom(180, { para: 620, dur: 0.6, volume: 0.15, tipo: 'triangle', vib: 14, ritmo: 19, ataque: 0.1 }); chiado(600, { para: 2200, dur: 0.6, volume: 0.1, filtro: 'bandpass', q: 3, ataque: 0.3 }); },
    espinhos: () => { tom(400, { para: 90, dur: 0.12, volume: 0.3 }); for (let k = 0; k < 4; k++) chiado(entre(2600, 5200), { dur: 0.05, volume: 0.14, filtro: 'bandpass', q: 4, em: k * 0.025 }); },
    cuspe: () => { for (let k = 0; k < 4; k++) { const f = entre(140, 300); tom(f, { para: f * 2, dur: 0.07, volume: 0.13, em: k * 0.08 }); } },
    jato: () => { chiado(500, { para: 2800, dur: 0.4, volume: 0.45, filtro: 'bandpass', q: 1.4, ataque: 0.03 }); tom(200, { para: 700, dur: 0.14, volume: 0.1 }); },
    tinta: () => { chiado(900, { para: 200, dur: 0.22, volume: 0.3 }); tom(220, { para: 70, dur: 0.18, volume: 0.24 }); },
    salto: () => { agua(0.8); chiado(300, { para: 1800, dur: 0.6, volume: 0.18, filtro: 'bandpass', q: 1.5, ataque: 0.35 }); },
    mergulho: () => agua(1),
    emerge: () => { agua(1.1); chiado(100, { para: 500, dur: 0.6, volume: 0.3, buf: 'grave', ataque: 0.3 }); },
    sumir: () => { tom(700, { para: 180, dur: 0.6, volume: 0.09, vib: 25, ritmo: 9, ataque: 0.08 }); chiado(3000, { para: 700, dur: 0.6, volume: 0.08, filtro: 'bandpass', q: 5, ataque: 0.1 }); },
    assombrar: () => { for (const f of [233, 247]) tom(f, { para: f * 1.12, dur: 0.8, volume: 0.09, tipo: 'triangle', vib: 6, ritmo: 5, ataque: 0.25 }); },
    'choque-eletrico': () => { tom(110, { dur: 0.22, volume: 0.2, tipo: 'sawtooth', corte: 2400, vib: 60, ritmo: 47 }); chiado(3800, { dur: 0.2, volume: 0.2, buf: 'estalos', filtro: 'highpass' }); },
    coaxo: () => { for (const [f, em] of [[190, 0], [150, 0.13]]) tom(varia(f), { para: f * 0.7, dur: 0.12, volume: 0.2, tipo: 'square', corte: 900, q: 8, vib: 40, ritmo: 38, em }); },
    // Dragão do Vulcão
    rugido: () => { tom(varia(150), { para: 60, dur: 1.1, volume: 0.34, tipo: 'sawtooth', corte: 900, q: 6, vib: 16, ritmo: 23, ataque: 0.12 }); chiado(700, { para: 200, dur: 1.1, volume: 0.28, buf: 'grave', ataque: 0.15 }); },
    bafo: () => { chiado(500, { para: 2600, dur: 0.9, volume: 0.5, filtro: 'bandpass', q: 0.8, ataque: 0.08 }); chiado(2600, { dur: 0.8, volume: 0.3, buf: 'estalos', filtro: 'highpass' }); tom(70, { para: 120, dur: 0.8, volume: 0.16, tipo: 'sawtooth', corte: 300 }); },
    ventania: () => { for (let k = 0; k < 5; k++) chiado(300, { para: 1100, dur: 0.55, volume: 0.3, filtro: 'bandpass', q: 1.2, ataque: 0.25, em: k * 0.78 }); },
    // Rei Caranguejo
    erguer: () => { tom(90, { para: 210, dur: 0.9, volume: 0.2, tipo: 'sawtooth', corte: 700, q: 7, vib: 8, ritmo: 17, ataque: 0.3 }); for (let k = 0; k < 3; k++) pancada(700, { dur: 0.05, volume: 0.16, em: k * 0.22 }); },
    martelada: () => { estouro(1.3); pancada(95, { dur: 0.4, volume: 0.5 }); agua(1, 0.1); },
    tesoura: () => { chiado(500, { para: 3200, dur: 0.45, volume: 0.3, filtro: 'bandpass', q: 1.8, ataque: 0.2 }); pancada(520, { dur: 0.07, volume: 0.28, em: 0.4 }); },
    encolher: () => { for (let k = 0; k < 4; k++) pancada(520 - k * 80, { dur: 0.09, volume: 0.26, em: k * 0.07 }); },
    rolar: () => { chiado(220, { para: 420, dur: 1, volume: 0.42, buf: 'grave', treme: 11, ataque: 0.06, sustenta: 0.6 }); chiado(1500, { dur: 1, volume: 0.24, buf: 'estalos' }); },
    bordada: () => { pancada(150, { dur: 0.12, volume: 0.22 }); tom(1100, { para: 1500, dur: 0.09, volume: 0.07, tipo: 'square', corte: 2600, em: 0.08 }); },
  };

  return {
    engoliu,
    acoes: ACOES,
    morte: (e) => {
      if (e.chefe) {
        estouro(1.4);
        MORTES[familia(e.inimigo)]?.();
        i.arpejo([50, 45, 38], 0.16, { dur: 0.6, volume: 0.26, tipo: 'sawtooth', corte: 900, q: 4 });
        return;
      }
      (MORTES[familia(e.inimigo)] ?? MORTES.carne)();
      if (e.congelado) [99, 94, 104].forEach((n, k) => sino(hz(n) * varia(1), { razao: 3.5, dur: 0.18, volume: 0.05, em: k * 0.025 }));
      if (e.elite) { estouro(0.9); agua(0.7, 0.1); }
    },
    // canhão pirata: mais longe e abafado que o nosso
    canhaoInimigo: () => { tom(varia(130), { para: 42, dur: 0.28, volume: 0.26 }); chiado(700, { para: 130, dur: 0.3, volume: 0.18, buf: 'grave' }); },
    canto: () => [76, 79, 83].forEach((n, k) => tom(hz(n), { dur: 0.22, volume: 0.07, em: k * 0.09, vib: 10, ritmo: 6 })),
    espinho: () => chiado(varia(3600), { para: 1800, dur: 0.07, volume: 0.13, filtro: 'bandpass', q: 3 }),
    // um alvo pintado perto do casco
    perigo: () => { tom(620, { para: 930, dur: 0.12, volume: 0.3, tipo: 'square', corte: 2600 }); tom(620, { para: 930, dur: 0.12, volume: 0.25, tipo: 'square', corte: 2600, em: 0.13 }); },
  };
}
