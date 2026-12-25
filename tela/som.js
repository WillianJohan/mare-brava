// Todo o som é sintetizado aqui: efeitos curtos, mar ao fundo e uma marujada tocada nota a nota.
import { PESSOAIS, alheio, foco } from './cena/foco.js';
import { guardar, ler } from './memoria.js';

const VOZES = 28; // fontes tocando ao mesmo tempo; acima disso os efeitos comuns se calam
const hz = (nota) => 440 * 2 ** ((nota - 69) / 12);

// intervalo mínimo entre dois sons iguais: chegam centenas de eventos por segundo
const ESPERA = { acerto: 0.06, morte: 0.07, engoliu: 0.09, explosao: 0.11, raio: 0.12, nova: 0.2, chama: 0.14, 'dano-jogador': 0.18, coleta: 0.045, cura: 0.2, tiro: 0.09, relampago: 0.25, 'onda-gigante': 1.5 };

// cada música: compasso em seis (colcheias), um acorde por compasso, melodia em notas MIDI (0 = pausa, -1 = segura)
const MUSICAS = {
  porto: {
    colcheia: 0.2,
    acordes: ['D', 'D', 'G', 'D', 'D', 'G', 'A', 'D'],
    melodia: [
      69, -1, 69, 74, -1, 74, 78, -1, 76, 74, -1, 69, 71, -1, 74, 79, -1, 78, 76, 74, 76, 69, -1, 0,
      69, -1, 74, 78, -1, 81, 79, -1, 78, 76, -1, 71, 73, -1, 76, 81, 79, 76, 74, -1, -1, -1, -1, 0,
    ],
  },
  partida: {
    colcheia: 0.155,
    acordes: ['Dm', 'Dm', 'C', 'C', 'Dm', 'F', 'C', 'Dm'],
    melodia: [
      74, 74, 74, 74, 69, 74, 77, -1, 76, 74, -1, 69, 72, 72, 72, 72, 67, 72, 76, -1, 74, 72, -1, 67,
      74, -1, 74, 76, -1, 77, 81, -1, 81, 79, 77, 76, 72, -1, 76, 79, -1, 76, 74, 76, 72, 74, -1, 0,
    ],
  },
};
const ACORDES = { D: [50, 54, 57], G: [43, 47, 50], A: [45, 49, 52], Dm: [50, 53, 57], C: [48, 52, 55], F: [41, 45, 48] };

export function criarSom() {
  let ligado = ler('som', true) !== false;
  let ctx = null;
  let saida, efeitos, musicas, mar, ruido;
  let porta = null; // por onde saem os efeitos: os do rival vão por uma mais baixa
  let distantes = [];
  let vozes = 0;
  const ultimo = new Map();
  let faixa = null; // porto | partida | fim
  let passo = 0;
  let quando = 0;
  let chefe = false;
  let sequencia = 0; // pérolas seguidas sobem de tom
  let ultimaColeta = 0;
  // o que não vem por evento (chuva, megalodonte, canhões inimigos, tesouro) é lido do mundo
  let visto = null;
  let tempoVisto = -1;
  let chuva, filtroChuva;
  let ultimoTiro = 0; // maior id de projétil inimigo já ouvido
  let acoes = new Map(); // id do bicho -> última ação
  let tema = 0; // quando tocar o próximo par de notas do megalodonte
  let enche = 0;
  let trovoa = 0;

  function montar() {
    const Contexto = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Contexto) return;
    // 'ambient' obedece a chave do silencioso do iPhone e não corta a música de quem está ouvindo outra coisa
    try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* aparelho sem escolha */ }
    ctx = new Contexto();
    const limite = ctx.createDynamicsCompressor();
    limite.threshold.value = -14;
    limite.ratio.value = 6;
    limite.connect(ctx.destination);
    const canal = (volume, destino = saida) => {
      const g = ctx.createGain();
      g.gain.value = volume;
      g.connect(destino);
      return g;
    };
    saida = canal(ligado ? 1 : 0, limite);
    efeitos = canal(0.8);
    porta = efeitos;
    distantes = [canal(0.36), canal(0.17), canal(0.07)]; // rival perto, à vista e longe
    musicas = canal(0.3);
    mar = canal(0.05);
    ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const dados = ruido.getChannelData(0);
    for (let i = 0; i < dados.length; i++) dados[i] = Math.random() * 2 - 1;
    ondas();
    chover();
    setInterval(() => { agendar(); vigiar(); }, 90);
  }

  // o mar: ruído grave que vai e vem
  function ondas() {
    const fonte = ctx.createBufferSource();
    fonte.buffer = ruido;
    fonte.loop = true;
    const filtro = ctx.createBiquadFilter();
    filtro.type = 'lowpass';
    filtro.frequency.value = 520;
    const vaivem = ctx.createGain();
    vaivem.gain.value = 0.6;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.13;
    const fundo = ctx.createGain();
    fundo.gain.value = 0.4;
    lfo.connect(fundo).connect(vaivem.gain);
    fonte.connect(filtro).connect(vaivem).connect(mar);
    fonte.start();
    lfo.start();
  }

  // a chuva é outro ruído sem fim, mudo até o tempo fechar
  function chover() {
    const fonte = ctx.createBufferSource();
    fonte.buffer = ruido;
    fonte.loop = true;
    filtroChuva = ctx.createBiquadFilter();
    filtroChuva.type = 'highpass';
    filtroChuva.frequency.value = 2400;
    const teto = ctx.createBiquadFilter();
    teto.type = 'lowpass';
    teto.frequency.value = 7500;
    chuva = ctx.createGain();
    chuva.gain.value = 0;
    fonte.connect(filtroChuva).connect(teto).connect(chuva).connect(saida);
    fonte.start();
  }

  function envelope(t, dur, volume, ataque, destino) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(destino);
    return g;
  }
  function soltar(fonte, nos, t, dur) {
    vozes++;
    fonte.onended = () => { vozes--; for (const n of nos) n.disconnect(); };
    fonte.start(t);
    fonte.stop(t + dur + 0.02);
  }
  // uma nota que pode escorregar de `de` até `para` (Hz)
  function tom(de, { para = de, dur = 0.15, volume = 0.3, tipo = 'sine', em = 0, ataque = 0.008, destino = porta, corte = 0 } = {}) {
    const t = ctx.currentTime + em;
    const o = ctx.createOscillator();
    o.type = tipo;
    o.frequency.setValueAtTime(de, t);
    if (para !== de) o.frequency.exponentialRampToValueAtTime(para, t + dur);
    const g = envelope(t, dur, volume, ataque, destino);
    const nos = [o, g];
    if (corte) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = corte;
      o.connect(f).connect(g);
      nos.push(f);
    } else o.connect(g);
    soltar(o, nos, t, dur);
  }
  function chiado(de, { para = de, dur = 0.2, volume = 0.3, filtro = 'lowpass', q = 1, em = 0, ataque = 0.005, destino = porta } = {}) {
    const t = ctx.currentTime + em;
    const s = ctx.createBufferSource();
    s.buffer = ruido;
    s.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = filtro;
    f.Q.value = q;
    f.frequency.setValueAtTime(de, t);
    if (para !== de) f.frequency.exponentialRampToValueAtTime(para, t + dur);
    const g = envelope(t, dur, volume, ataque, destino);
    s.connect(f).connect(g);
    soltar(s, [s, f, g], t, dur);
  }
  const arpejo = (notas, intervalo, opcoes) => notas.forEach((n, i) => tom(hz(n), { ...opcoes, em: (opcoes.em ?? 0) + i * intervalo }));
  const estouro = (forca) => {
    chiado(1400 * forca, { para: 90, dur: 0.22 + forca * 0.3, volume: 0.35 + forca * 0.3 });
    tom(140, { para: 42, dur: 0.2 + forca * 0.25, volume: 0.35 + forca * 0.25 });
  };

  const trovao = (forca, em = 0) => {
    chiado(900 * forca, { para: 60, dur: 1.1 + forca * 0.5, volume: 0.3 * forca, em, ataque: 0.04 });
    tom(70, { para: 32, em: em + 0.08, dur: 1 + forca * 0.4, volume: 0.25 * forca, ataque: 0.06 });
  };
  const moedas = (n, em = 0) => { for (let i = 0; i < n; i++) tom(hz([91, 96, 93, 98, 95, 100][i % 6]), { em: em + i * 0.065, dur: 0.16, volume: 0.11, tipo: 'triangle' }); };

  const TIROS = {
    canhao: () => { tom(170, { para: 55, dur: 0.2, volume: 0.45 }); chiado(1100, { para: 200, dur: 0.18, volume: 0.3 }); },
    metralha: () => { chiado(3200, { para: 700, dur: 0.11, volume: 0.32 }); tom(210, { para: 80, dur: 0.08, volume: 0.2 }); },
    arqueiros: () => chiado(2600, { para: 5200, dur: 0.07, volume: 0.13, filtro: 'bandpass', q: 3 }),
    balista: () => { tom(330, { para: 90, dur: 0.16, volume: 0.25, tipo: 'sawtooth', corte: 1500 }); chiado(2000, { para: 4000, dur: 0.14, volume: 0.1, filtro: 'bandpass', q: 2 }); },
    arpao: () => tom(240, { para: 700, dur: 0.14, volume: 0.2, tipo: 'triangle' }),
    sifao: () => chiado(500, { para: 1500, dur: 0.25, volume: 0.2, filtro: 'bandpass', q: 2 }),
    barris: () => tom(180, { para: 70, dur: 0.16, volume: 0.3, tipo: 'triangle' }),
    oleo: () => tom(130, { para: 320, dur: 0.13, volume: 0.18 }),
    minas: () => tom(900, { para: 600, dur: 0.06, volume: 0.14, tipo: 'square', corte: 2500 }),
    morteiro: () => { tom(110, { para: 40, dur: 0.3, volume: 0.45 }); tom(500, { para: 1100, dur: 0.3, volume: 0.07 }); },
    vigia: () => { chiado(4200, { para: 900, dur: 0.12, volume: 0.3 }); tom(520, { para: 140, dur: 0.09, volume: 0.15 }); },
    gaivotas: () => tom(1500, { para: 1050, dur: 0.1, volume: 0.07, tipo: 'triangle' }),
    ancora: () => chiado(300, { para: 800, dur: 0.18, volume: 0.14, filtro: 'bandpass', q: 3 }),
    ariete: () => { tom(120, { para: 60, dur: 0.14, volume: 0.4 }); chiado(600, { para: 200, dur: 0.1, volume: 0.25 }); },
  };

  const EFEITOS = {
    // o da nuvem de estimação cai toda hora: só um estalo
    relampago: (e) => { if (e.manso) { chiado(5200, { para: 1500, dur: 0.08, volume: 0.1, filtro: 'highpass' }); return; } chiado(7000, { para: 1200, dur: 0.12, volume: 0.4, filtro: 'highpass' }); trovao(1, 0.05); },
    // o rugido cresce enquanto a onda se levanta
    'onda-gigante': () => {
      chiado(120, { para: 900, dur: 2.8, volume: 0.45, ataque: 1.9 });
      tom(48, { para: 90, dur: 2.6, volume: 0.25, tipo: 'sawtooth', corte: 260, ataque: 1.6 });
    },
    'onda-surfada': () => {
      chiado(500, { para: 3200, dur: 0.8, volume: 0.35, filtro: 'bandpass', q: 0.8, ataque: 0.2 });
      arpejo([67, 74, 79, 83], 0.07, { em: 0.15, dur: 0.22, volume: 0.15, tipo: 'square', corte: 2600 });
    },
    'onda-bateu': () => { estouro(1.4); chiado(2400, { para: 250, dur: 1, volume: 0.45, ataque: 0.04 }); },
    'tesouro-surgiu': () => { arpejo([69, 76, 81, 80, 76, 81], 0.11, { dur: 0.3, volume: 0.17, tipo: 'triangle' }); moedas(3, 0.6); },
    'tesouro-conquistado': () => { arpejo([67, 71, 74, 79], 0.09, { dur: 0.35, volume: 0.18, tipo: 'square', corte: 2600 }); moedas(12, 0.2); },
    'tesouro-perdido': () => arpejo([64, 60, 55], 0.17, { dur: 0.32, volume: 0.17, tipo: 'triangle' }),
    tiro: (e) => (TIROS[e.arma] ?? TIROS.canhao)(),
    acerto: (e) => tom(e.critico ? 900 : 260 + Math.random() * 90, { para: e.critico ? 1500 : 130, dur: 0.06, volume: e.critico ? 0.16 : 0.12, tipo: 'triangle' }),
    morte: (e) => {
      if (e.chefe) { estouro(1.4); arpejo([50, 45, 38], 0.14, { dur: 0.5, volume: 0.3, tipo: 'sawtooth', corte: 900 }); return; }
      tom(380 + Math.random() * 160, { para: 90, dur: 0.11, volume: 0.2, tipo: 'square', corte: 1400 });
      chiado(1800, { para: 300, dur: 0.1, volume: 0.14 });
      if (e.elite) estouro(0.9);
    },
    // nhac: a boca fecha (estalo) e engole (glup)
    engoliu: (e) => {
      const grave = 1 / Math.max(0.7, e.raio ?? 1);
      chiado(2600, { para: 500, dur: 0.07, volume: 0.2 });
      tom(240 * grave, { para: 620 * grave, dur: 0.12, volume: 0.24, tipo: 'triangle' });
    },
    explosao: (e) => estouro(Math.min(1.2, (e.raio ?? 4) / 8)),
    raio: () => { chiado(6000, { para: 1500, dur: 0.16, volume: 0.25, filtro: 'highpass' }); tom(1300, { para: 90, dur: 0.14, volume: 0.12, tipo: 'sawtooth' }); },
    nova: (e) => {
      if (e.elemento === 'gelo') { arpejo([88, 93, 96], 0.035, { dur: 0.3, volume: 0.09 }); chiado(5000, { para: 2000, dur: 0.3, volume: 0.1, filtro: 'highpass' }); } else estouro(0.6);
    },
    chama: () => chiado(700, { para: 1400, dur: 0.2, volume: 0.13, filtro: 'bandpass', q: 0.8, ataque: 0.05 }),
    'dano-jogador': () => { tom(220, { para: 70, dur: 0.22, volume: 0.45, tipo: 'sawtooth', corte: 800 }); chiado(900, { para: 150, dur: 0.16, volume: 0.3 }); },
    cura: () => arpejo([72, 76, 79], 0.07, { dur: 0.25, volume: 0.16 }),
    coleta: (e) => {
      if (e.item === 'xp') {
        const agora = ctx.currentTime;
        sequencia = agora - ultimaColeta < 0.6 ? Math.min(sequencia + 1, 14) : 0;
        ultimaColeta = agora;
        const escala = [0, 2, 4, 7, 9];
        tom(hz(76 + 12 * Math.floor(sequencia / 5) + escala[sequencia % 5]), { dur: 0.09, volume: 0.14, tipo: 'triangle' });
      } else if (e.item === 'ima') tom(300, { para: 1200, dur: 0.4, volume: 0.2, tipo: 'triangle' });
      else if (e.item === 'vento') chiado(400, { para: 3000, dur: 0.5, volume: 0.25, filtro: 'bandpass', q: 1.5, ataque: 0.2 });
      else if (e.item === 'bomba') estouro(1.3);
    },
    nivel: () => arpejo([67, 72, 76, 79], 0.075, { dur: 0.24, volume: 0.2, tipo: 'square', corte: 2600 }),
    bau: () => { arpejo([72, 76, 79, 84, 88], 0.07, { dur: 0.35, volume: 0.18, tipo: 'triangle' }); chiado(7000, { dur: 0.5, volume: 0.06, filtro: 'highpass', ataque: 0.2 }); },
    estagio: () => arpejo([55, 62, 67, 71], 0.12, { dur: 0.4, volume: 0.2, tipo: 'sawtooth', corte: 1500 }),
    evolucao: () => {
      arpejo([60, 64, 67, 72, 76, 79, 84], 0.065, { dur: 0.4, volume: 0.17, tipo: 'square', corte: 3000 });
      arpejo([48, 55, 60], 0, { em: 0.46, dur: 0.9, volume: 0.18, tipo: 'sawtooth', corte: 1200 });
    },
    'elite-chegou': () => arpejo([57, 63], 0.18, { dur: 0.35, volume: 0.25, tipo: 'sawtooth', corte: 1100 }),
    'chefe-chegou': () => {
      // buzina de navio fantasma
      for (const em of [0, 0.75]) for (const n of [38, 39, 50]) tom(hz(n), { em, dur: 0.65, volume: 0.22, tipo: 'sawtooth', corte: 700, ataque: 0.12 });
    },
    'chefe-morto': () => arpejo([62, 66, 69, 74], 0.13, { em: 0.3, dur: 0.4, volume: 0.2, tipo: 'square', corte: 2000 }),
    onda: () => { for (const em of [0, 0.16, 0.32]) tom(130, { para: 60, em, dur: 0.14, volume: 0.35 }); },
    // um navio vai ao fundo: estrondo, madeira partindo e o casco gemendo
    afundou: () => {
      estouro(1.5);
      chiado(2600, { para: 400, dur: 0.5, volume: 0.35, filtro: 'bandpass', q: 1.4, em: 0.12 });
      tom(220, { para: 38, em: 0.25, dur: 1.3, volume: 0.3, tipo: 'sawtooth', corte: 500, ataque: 0.1 });
      for (let i = 0; i < 4; i++) tom(300 - i * 40, { para: 520 - i * 40, em: 0.6 + i * 0.16, dur: 0.1, volume: 0.09 });
    },
    voltou: () => arpejo([72, 79], 0.14, { dur: 0.5, volume: 0.18, tipo: 'triangle' }),
    fim: (e) => {
      if (e.resultado === 'duelo' && e.venceu) {
        arpejo([67, 67, 67, 72, 76, 79, 76, 79, 84], 0.11, { dur: 0.26, volume: 0.22, tipo: 'square', corte: 2800 });
        arpejo([48, 55, 60, 64, 72], 0, { em: 1, dur: 1.6, volume: 0.15, tipo: 'sawtooth', corte: 1400 });
        moedas(10, 1.05);
        return;
      }
      if (e.resultado === 'vitoria') {
        arpejo([67, 72, 76, 79, 76, 79, 84], 0.13, { dur: 0.3, volume: 0.22, tipo: 'square', corte: 2600 });
        arpejo([48, 55, 64, 72], 0, { em: 0.95, dur: 1.4, volume: 0.16, tipo: 'sawtooth', corte: 1400 });
        return;
      }
      if (e.resultado === 'minas') estouro(1.5);
      arpejo([62, 58, 55, 50], 0.28, { em: 0.3, dur: 0.55, volume: 0.22, tipo: 'sawtooth', corte: 900 });
    },
  };
  // os raros e importantes tocam mesmo com tudo ocupado
  const SEMPRE = new Set(['nivel', 'bau', 'estagio', 'evolucao', 'elite-chegou', 'chefe-chegou', 'chefe-morto', 'fim', 'afundou', 'voltou', 'dano-jogador', 'relampago', 'onda-gigante', 'onda-surfada', 'onda-bateu', 'tesouro-surgiu', 'tesouro-conquistado', 'tesouro-perdido']);

  function nota(midi, t, dur, volume, tipo, corte) {
    tom(hz(midi), { em: Math.max(0, t - ctx.currentTime), dur, volume, tipo, corte, destino: musicas, ataque: 0.02 });
  }
  function batida(t, tipo) {
    const em = Math.max(0, t - ctx.currentTime);
    if (tipo === 'bumbo') tom(120, { para: 48, em, dur: 0.14, volume: 0.5, destino: musicas });
    else chiado(6500, { em, dur: tipo === 'palma' ? 0.09 : 0.045, volume: tipo === 'palma' ? 0.22 : 0.09, filtro: 'highpass', destino: musicas });
  }

  function tocarColcheia(m, t) {
    const i = passo % m.melodia.length;
    const tempo = i % 6;
    const [fundamental, terca, quinta] = ACORDES[m.acordes[Math.floor(i / 6)]];
    const n = m.melodia[i];
    if (n > 0) {
      let dura = 1;
      while (m.melodia[i + dura] === -1) dura++;
      // duas palhetas um tiquinho desafinadas: a sanfona
      nota(n, t, m.colcheia * dura * 0.95, 0.12, 'square', 2200);
      nota(n + 0.12, t, m.colcheia * dura * 0.95, 0.09, 'sawtooth', 1800);
    }
    if (tempo === 0 || tempo === 3) nota((tempo ? quinta : fundamental) - 12, t, m.colcheia * 2.2, 0.34, 'triangle', 0);
    if (tempo === 2 || tempo === 5) for (const x of [fundamental, terca, quinta]) nota(x + 12, t, m.colcheia * 0.8, 0.05, 'sawtooth', 1300);
    if (faixa === 'partida') {
      if (tempo === 0) batida(t, 'bumbo');
      else if (tempo === 3) batida(t, 'palma');
      else batida(t, 'chocalho');
    } else if (tempo === 3) batida(t, 'chocalho');
    if (chefe && faixa === 'partida') {
      // com chefe vivo: tambor em toda colcheia e um baixo que range meio tom acima
      batida(t, tempo % 3 === 0 ? 'bumbo' : 'palma');
      nota(fundamental - 24 + (tempo >= 3 ? 1 : 0), t, m.colcheia * 0.9, 0.22, 'sawtooth', 500);
      if (tempo === 0) nota(fundamental + 25, t, m.colcheia * 5, 0.035, 'sawtooth', 2500);
    }
  }

  // agenda um pouco à frente para o ritmo não depender do laço do jogo
  function agendar() {
    const m = MUSICAS[faixa];
    if (!m || !ligado || ctx.state !== 'running') return;
    if (quando < ctx.currentTime) quando = ctx.currentTime + 0.05;
    while (quando < ctx.currentTime + 0.25) {
      tocarColcheia(m, quando);
      quando += m.colcheia;
      passo++;
    }
  }

  // canhão pirata: mais longe e abafado que o nosso
  const canhaoInimigo = () => { tom(130, { para: 45, dur: 0.24, volume: 0.22 }); chiado(700, { para: 130, dur: 0.22, volume: 0.17 }); };
  const mordida = () => {
    chiado(2200, { para: 300, dur: 0.09, volume: 0.4, filtro: 'bandpass', q: 1.2 });
    tom(190, { para: 55, em: 0.05, dur: 0.14, volume: 0.35, tipo: 'square', corte: 900 });
  };

  function vigiar() {
    if (!ctx || ctx.state !== 'running') return;
    const agora = ctx.currentTime;
    // com o jogo parado (pausa, cartas, fim) o relógio dele não anda
    const andando = !!visto && visto.estado === 'jogando' && visto.tempo !== tempoVisto;
    tempoVisto = visto?.tempo ?? -1;
    const tempestade = andando && visto.clima?.tipo === 'tempestade';
    const molhado = andando && visto.clima?.tipo ? visto.clima.forca : 0;
    chuva.gain.setTargetAtTime(molhado * (tempestade ? 0.11 : 0.065), agora, 0.4);
    filtroChuva.frequency.setTargetAtTime(tempestade ? 1100 : 2400, agora, 0.6);
    if (!andando || !ligado) return;
    const livre = vozes < VOZES;

    // trovão distante de vez em quando
    if (tempestade && livre && agora > trovoa) {
      if (trovoa) trovao(0.55);
      trovoa = agora + 5 + Math.random() * 7;
    }

    let novo = ultimoTiro;
    for (const p of visto.projeteis) if (p.dono === 'inimigo' && p.tipo === 'bala-inimiga' && p.id > novo) novo = p.id;
    if (novo > ultimoTiro) {
      ultimoTiro = novo;
      if (livre && agora - (ultimo.get('canhao-inimigo') ?? -1) > 0.4) { ultimo.set('canhao-inimigo', agora); canhaoInimigo(); }
    }

    const agoraVai = new Map();
    let ronda = null;
    for (const i of visto.inimigos) {
      if (i.tipo !== 'tubarao' && i.tipo !== 'megalodonte') continue;
      agoraVai.set(i.id, i.acao);
      if ((i.acao === 'bote' || i.acao === 'mordida') && acoes.get(i.id) !== i.acao && vozes < VOZES && agora - (ultimo.get('mordida') ?? -1) > 0.25) {
        ultimo.set('mordida', agora);
        mordida();
      }
      if (i.tipo === 'megalodonte' && (i.acao === 'rondando' || i.acao === 'mirando')) ronda = i;
    }
    acoes = agoraVai;

    // duas notas graves que apertam o passo quando a barbatana chega perto
    if (ronda && livre && agora >= tema) {
      const perto = Math.max(0, Math.min(1, 1 - (Math.hypot(ronda.x - foco(visto).x, ronda.z - foco(visto).z) - 8) / 30));
      const passo = ronda.acao === 'mirando' ? 0.22 : 0.62 - perto * 0.3;
      const nota = { dur: passo * 0.9, tipo: 'sawtooth', corte: 520, ataque: 0.04, destino: efeitos };
      tom(hz(38), { ...nota, volume: 0.3 });
      tom(hz(44), { ...nota, em: passo, volume: 0.36 });
      tema = agora + passo * 2 + 0.08;
    }

    // o tesouro enchendo: um tinido que sobe junto
    const t = visto.tesouro;
    if (t?.estado === 'ativa' && t.dentro && livre && agora >= enche) {
      tom(hz(64 + Math.round(t.progresso * 24)), { dur: 0.14, volume: 0.13, tipo: 'triangle' });
      enche = agora + 0.45;
    }
  }

  const retomar = () => { if (ctx && ligado && ctx.state !== 'running') ctx.resume()?.catch(() => {}); };
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend()?.catch(() => {});
    else retomar();
  });

  return {
    ligado: () => ligado,
    alternar() {
      ligado = !ligado;
      guardar('som', ligado);
      if (!ctx) { if (ligado) montar(); return; }
      saida.gain.setTargetAtTime(ligado ? 1 : 0, ctx.currentTime, 0.02);
      retomar();
    },
    // chamado em todo toque: o navegador só libera o áudio depois de um gesto
    acordar() {
      if (!ctx) { if (ligado) montar(); }
      retomar();
    },
    tocar(evento, mundo) {
      if (mundo && mundo !== visto) {
        visto = mundo;
        ultimoTiro = 0;
        trovoa = 0;
        acoes.clear();
      }
      if (evento.tipo === 'chefe-chegou') chefe = true;
      else if (evento.tipo === 'chefe-morto') chefe = !!mundo?.inimigos.some((i) => i.chefe && i.vida > 0);
      const efeito = EFEITOS[evento.tipo];
      if (!efeito || !ctx || !ligado || ctx.state !== 'running') return;
      // o 'fim' é de todos: o `quem` dele é de quem perdeu
      const doRival = evento.tipo !== 'fim' && !!mundo?.duelo && alheio(evento, mundo);
      // cartas, pérolas e que tais do rival não se ouvem (o casco apanhando, sim)
      if (doRival && evento.tipo !== 'dano-jogador' && (PESSOAIS.has(evento.tipo) || evento.tipo === 'voltou')) return;
      if (!SEMPRE.has(evento.tipo) && vozes >= VOZES) return;
      let chave = evento.tipo === 'tiro' ? `tiro ${evento.arma}` : evento.tipo === 'coleta' ? `coleta ${evento.item}` : evento.tipo;
      const agora = ctx.currentTime;
      if (doRival) chave += ' rival';
      if (agora - (ultimo.get(chave) ?? -1) < (ESPERA[evento.tipo] ?? 0.05)) return;
      ultimo.set(chave, agora);
      porta = efeitos;
      // o que é do rival chega mais baixo com a distância; um navio afundando se ouve sempre bem
      if (doRival && evento.x !== undefined) {
        const eu = foco(mundo);
        const d = Math.hypot(evento.x - eu.x, evento.z - eu.z);
        porta = evento.tipo === 'afundou' ? (d < 45 ? efeitos : distantes[0]) : distantes[d < 18 ? 0 : d < 45 ? 1 : 2];
      }
      efeito(mundo?.duelo && evento.tipo === 'fim' ? { ...evento, venceu: mundo.duelo.vencedor === mundo.jogador.id } : evento);
      porta = efeitos;
    },
    musica(estado) {
      if (estado === faixa && estado !== 'partida') return;
      faixa = estado;
      passo = 0;
      chefe = false;
      if (estado === 'porto') visto = null;
      if (ctx) quando = ctx.currentTime + 0.1;
    },
  };
}
