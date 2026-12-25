// O mar em volta: onda, vento, chuva, gaivota ao longe, casco rangendo, areia da ilha e fogo na água.
import { entre, varia } from './instrumentos.js';

export function criarAmbiente(i, mesa) {
  const { ctx } = i;
  const saida = mesa.barras.ambiente;

  // ruído sem fim, filtrado; `vaivem` faz o volume respirar
  function laco(buf, tipo, f, volume, q = 0.7, vaivem = 0) {
    const s = ctx.createBufferSource();
    s.buffer = i.buffers[buf];
    s.loop = true;
    const filtro = ctx.createBiquadFilter();
    filtro.type = tipo;
    filtro.frequency.value = f;
    filtro.Q.value = q;
    const g = mesa.ganho(volume, saida);
    let fim = g;
    if (vaivem) {
      fim = mesa.ganho(0.6, g);
      const lfo = ctx.createOscillator();
      lfo.frequency.value = vaivem;
      lfo.connect(mesa.ganho(0.4)).connect(fim.gain);
      lfo.start();
    }
    s.connect(filtro).connect(fim);
    s.start(0, Math.random());
    return { g: g.gain, f: filtro.frequency };
  }

  const mar = laco('grave', 'lowpass', 480, 0.11, 0.7, 0.13);
  const espuma = laco('branco', 'bandpass', 1700, 0.008, 0.6, 0.21);
  const vento = laco('branco', 'bandpass', 420, 0, 1.6, 0.31);
  const chuva = laco('branco', 'highpass', 2400, 0);
  const areia = laco('branco', 'bandpass', 2600, 0, 0.8, 0.27);
  const fogo = laco('estalos', 'highpass', 900, 0);

  let gaivota = 0;
  let casco = 0;
  let trovoa = 0;
  const vai = (no, valor, tempo = 0.4) => no.setTargetAtTime(valor, ctx.currentTime, tempo);

  // cri-cri ao longe, de um lado ou de outro
  function piar() {
    i.porta = mesa.lugar('ambiente', entre(-0.9, 0.9), 1);
    const f = entre(1250, 1600);
    const n = 1 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k++) i.tom(f * varia(1), { para: f * 0.66, dur: 0.24, volume: 0.07, tipo: 'sawtooth', corte: 2600, em: k * entre(0.26, 0.34), ataque: 0.05, vib: 40, ritmo: 13 });
  }
  function ranger(forca) {
    i.porta = mesa.lugar('ambiente', entre(-0.3, 0.3), 0);
    const f = entre(95, 190);
    i.tom(f, { para: f * entre(0.7, 1.35), dur: entre(0.3, 0.6), volume: 0.05 * forca, tipo: 'sawtooth', corte: 820, q: 9, ataque: 0.12, vib: f * 0.12, ritmo: entre(17, 31) });
    if (Math.random() < 0.5) i.chiado(1900, { dur: 0.25, volume: 0.09 * forca, buf: 'estalos' });
  }

  return {
    // e: { andando, porto, chuva, tempestade, vel (0..1), curva, fogo (0..1), areia (0..1) }
    atualizar(e, trovao) {
      const agora = ctx.currentTime;
      const vel = e.andando ? e.vel : 0;
      vai(mar.g, 0.11 + vel * 0.04 + (e.tempestade ? 0.035 : 0));
      vai(mar.f, e.tempestade ? 750 : 480);
      vai(espuma.g, 0.008 + vel * 0.035);
      vai(vento.g, vel * vel * 0.16 + (e.tempestade ? 0.04 * e.chuva : 0), 0.6);
      vai(vento.f, 340 + vel * 800 + (e.tempestade ? 200 : 0), 0.6);
      vai(chuva.g, e.chuva * (e.tempestade ? 0.06 : 0.045));
      vai(chuva.f, e.tempestade ? 1100 : 2400, 0.6);
      vai(areia.g, e.andando || e.porto ? e.areia * 0.075 : 0, 0.7);
      vai(fogo.g, e.andando ? e.fogo * 0.55 : 0, 0.25);
      if (i.vozes > 24 || !(e.andando || e.porto)) return;
      if (!e.tempestade && !e.chuva && agora > gaivota) {
        if (gaivota) piar();
        gaivota = agora + entre(7, 18) * (e.porto ? 0.6 : 1);
      }
      if (agora > casco) {
        if (casco) ranger(1 + Math.abs(e.curva) * 1.2);
        casco = agora + entre(3.5, 9) * (1 - 0.6 * Math.min(1, Math.abs(e.curva)));
      }
      if (e.tempestade && agora > trovoa) {
        if (trovoa) { i.porta = mesa.lugar('ambiente', entre(-0.8, 0.8), 0); trovao(0.7); }
        trovoa = agora + entre(5, 12);
      }
    },
  };
}
