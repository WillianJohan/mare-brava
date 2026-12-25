// As fontes de som: tom, ruído, sino de metal e pancada de madeira. Tudo com rampa (sem clique) e solto ao acabar.
export const hz = (nota) => 440 * 2 ** ((nota - 69) / 12);
export const entre = (a, b) => a + Math.random() * (b - a);
// um tiquinho diferente a cada toque, para não cansar
export const varia = (x, p = 0.07) => x * (1 + (Math.random() * 2 - 1) * p);

function ruidos(ctx) {
  const criar = (dura, gerar) => {
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dura), ctx.sampleRate);
    const d = buffer.getChannelData(0);
    gerar(d);
    let media = 0;
    for (const v of d) media += v;
    media /= d.length;
    for (let i = 0; i < d.length; i++) d[i] -= media;
    return buffer;
  };
  return {
    branco: criar(2, (d) => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }),
    // ruído grosso: mar, trovão, ronco
    grave: criar(3, (d) => { let y = 0; for (let i = 0; i < d.length; i++) { y = y * 0.985 + (Math.random() * 2 - 1) * 0.12; d[i] = y; } }),
    // estalos soltos: lenha no fogo, madeira rachando
    estalos: criar(2, (d) => {
      for (let i = 0; i < d.length; i += 60 + Math.floor(Math.random() * 900)) {
        const forca = Math.random() * (Math.random() < 0.5 ? -1 : 1);
        for (let k = 0; k < 40 && i + k < d.length; k++) d[i + k] = forca * Math.exp(-k / 9) * (k % 2 ? -0.6 : 1);
      }
    }),
  };
}

export function criarInstrumentos(ctx) {
  const buffers = ruidos(ctx);
  const i = {
    ctx,
    porta: null, // por onde sai o que se toca agora
    buffers,
    vozes: 0, // fontes de efeito vivas
    musicais: 0,
    em: 0, // atraso somado a tudo o que se toca (quem agenda é a música)
  };

  function soltar(fonte, nos, t, fim, musical, desvio) {
    if (musical) i.musicais++;
    else i.vozes++;
    fonte.onended = () => {
      if (musical) i.musicais--;
      else i.vozes--;
      for (const n of nos) n.disconnect();
    };
    fonte.start(t, desvio);
    fonte.stop(fim + 0.03);
  }
  function envelope(t, dur, volume, ataque, sustenta, destino) {
    const g = ctx.createGain();
    g.gain.value = 0;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), t + ataque);
    if (sustenta) g.gain.setValueAtTime(Math.max(0.0002, volume), t + ataque + sustenta);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, ataque + sustenta + 0.01));
    g.gain.linearRampToValueAtTime(0, t + Math.max(dur, ataque + sustenta + 0.01) + 0.012);
    g.connect(destino);
    return g;
  }
  function filtrar(tipo, f, q) {
    const no = ctx.createBiquadFilter();
    no.type = tipo;
    no.frequency.value = f;
    no.Q.value = q;
    return no;
  }
  function oscilar(forma, f, t) {
    const o = ctx.createOscillator();
    o.type = forma;
    o.frequency.value = f;
    o.frequency.setValueAtTime(f, t);
    return o;
  }

  // uma nota que pode escorregar de `de` até `para` (Hz); `vib` treme a altura
  i.tom = (de, { para = de, dur = 0.15, volume = 0.3, tipo = 'sine', em = 0, ataque = 0.006, sustenta = 0, destino = i.porta, corte = 0, q = 0.7, vib = 0, ritmo = 6, desafina = 0, musical = false } = {}) => {
    const t = ctx.currentTime + i.em + em;
    const fim = t + Math.max(dur, ataque + sustenta + 0.01);
    const o = oscilar(tipo, de, t);
    if (desafina) o.detune.value = desafina;
    if (para !== de) o.frequency.exponentialRampToValueAtTime(para, fim);
    const g = envelope(t, dur, volume, ataque, sustenta, destino);
    const nos = [o, g];
    if (corte) {
      const f = filtrar('lowpass', corte, q);
      o.connect(f).connect(g);
      nos.push(f);
    } else o.connect(g);
    if (vib) {
      const lfo = oscilar('sine', ritmo, t);
      const fundo = ctx.createGain();
      fundo.gain.value = vib;
      lfo.connect(fundo).connect(o.frequency);
      soltar(lfo, [lfo, fundo], t, fim, musical);
    }
    soltar(o, nos, t, fim + 0.012, musical);
  };

  // ruído filtrado; `treme` faz o volume pulsar (pá girando, coisa rolando)
  i.chiado = (de, { para = de, dur = 0.2, volume = 0.3, filtro = 'lowpass', q = 1, em = 0, ataque = 0.004, sustenta = 0, destino = i.porta, buf = 'branco', treme = 0, musical = false } = {}) => {
    const t = ctx.currentTime + i.em + em;
    const fim = t + Math.max(dur, ataque + sustenta + 0.01);
    const s = ctx.createBufferSource();
    s.buffer = buffers[buf];
    s.loop = true;
    const f = filtrar(filtro, de, q);
    f.frequency.setValueAtTime(de, t);
    if (para !== de) f.frequency.exponentialRampToValueAtTime(para, fim);
    const g = envelope(t, dur, volume, ataque, sustenta, destino);
    s.connect(f);
    const nos = [s, f, g];
    if (treme) {
      const pulso = ctx.createGain();
      pulso.gain.value = 0.55;
      const lfo = oscilar('sine', treme, t);
      const fundo = ctx.createGain();
      fundo.gain.value = 0.45;
      lfo.connect(fundo).connect(pulso.gain);
      f.connect(pulso).connect(g);
      nos.push(pulso);
      soltar(lfo, [lfo, fundo], t, fim, musical);
    } else f.connect(g);
    soltar(s, nos, t, fim + 0.012, musical, Math.random() * (s.buffer.duration - 0.05));
  };

  // metal, sino e gelo: uma onda entorta a outra
  i.sino = (f, { razao = 2.76, indice = 2, dur = 0.4, volume = 0.2, em = 0, ataque = 0.003, destino = i.porta, musical = false } = {}) => {
    const t = ctx.currentTime + i.em + em;
    const o = oscilar('sine', f, t);
    const m = oscilar('sine', f * razao, t);
    const fundo = ctx.createGain();
    fundo.gain.value = f * indice;
    fundo.gain.setValueAtTime(f * indice, t);
    fundo.gain.exponentialRampToValueAtTime(f * 0.05, t + dur);
    m.connect(fundo).connect(o.frequency);
    const g = envelope(t, dur, volume, ataque, 0, destino);
    o.connect(g);
    soltar(m, [m, fundo], t, t + dur, musical);
    soltar(o, [o, g], t, t + dur + 0.012, musical);
  };

  // madeira e casco: poucos parciais que morrem depressa
  i.pancada = (f, { dur = 0.12, volume = 0.3, em = 0, destino = i.porta, parciais = [1, 2.32, 3.9] } = {}) => {
    parciais.forEach((p, k) => i.tom(varia(f * p, 0.03), { para: f * p * 0.92, dur: dur / (1 + k * 0.7), volume: volume / (1 + k * 1.3), em, ataque: 0.002, destino }));
    i.chiado(f * 5, { dur: 0.018, volume: volume * 0.5, filtro: 'bandpass', q: 1.4, em, ataque: 0.001, destino });
  };

  i.arpejo = (notas, intervalo, opcoes = {}) => notas.forEach((n, k) => i.tom(hz(n), { ...opcoes, em: (opcoes.em ?? 0) + k * intervalo }));
  return i;
}
