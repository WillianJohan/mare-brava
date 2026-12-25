// A banda: baixo, sanfona, rabeca, percussão e, na briga, tambores e metais. Troca de tema sempre no compasso.
import { hz } from './instrumentos.js';
import { ACORDES, PARTIDAS, TEMAS } from './musicas.js';

export function criarMusica(i, mesa) {
  const { ctx } = i;
  const naipe = (tipo, f, volume = 1) => {
    const filtro = ctx.createBiquadFilter();
    filtro.type = tipo;
    filtro.frequency.value = f;
    const g = mesa.ganho(volume, mesa.barras.musica);
    filtro.connect(g);
    return filtro;
  };
  const sanfona = naipe('lowpass', 2300);
  const rabeca = naipe('lowpass', 3200);
  const baixo = naipe('lowpass', 1100);
  const metal = naipe('lowpass', 1500);
  const couro = mesa.barras.musica;

  let base = null; // o que a tela pediu
  let atual = null; // o que está tocando
  let passo = 0;
  let quando = 0;
  let ultimaPartida = '';
  let chefe = ''; // '' | chefe | ultimo
  let tensao = 0; // 0 calmo · 1 bichos por perto · 2 mar fervendo ou casco por um fio
  let camada = 0; // a que está valendo neste compasso

  const nota = (midi, dur, volume, tipo, destino, extra) => i.tom(hz(midi), { dur, volume, tipo, destino, musical: true, ataque: 0.012, ...extra });
  const ruido = (f, dur, volume, filtro, extra) => i.chiado(f, { dur, volume, filtro, destino: couro, musical: true, ataque: 0.002, ...extra });
  const bumbo = (v = 0.55) => i.tom(150, { para: 55, dur: 0.14, volume: v * 0.6, destino: couro, musical: true, ataque: 0.003 });
  const tambor = (f, v) => { i.tom(f, { para: f * 0.6, dur: 0.14, volume: v, destino: couro, musical: true, ataque: 0.002 }); ruido(f * 8, 0.05, v * 0.3, 'bandpass'); };
  const palma = (v = 0.17) => { ruido(1700, 0.09, v, 'bandpass'); ruido(1900, 0.06, v * 0.6, 'bandpass', { em: 0.012 }); };
  const chocalho = (v = 0.06) => ruido(7500, 0.05, v, 'highpass', { ataque: 0.01 });
  // duas palhetas desafinadas e um fole que incha: a sanfona
  const fole = (midi, dur, volume) => {
    const o = { sustenta: dur * 0.6, ataque: 0.025 };
    nota(midi, dur, volume, 'square', sanfona, { ...o, desafina: -6 });
    nota(midi, dur, volume * 0.85, 'sawtooth', sanfona, { ...o, desafina: 9 });
  };
  const arco = (midi, dur, volume) => nota(midi, dur, volume, 'sawtooth', rabeca, { ataque: Math.min(0.09, dur / 3), sustenta: dur * 0.55, vib: hz(midi) * 0.009, ritmo: 5.6 });

  function colcheia(m) {
    const c = m.colcheia;
    const n = passo % m.melodia.length;
    const tempo = n % 6;
    const compasso = Math.floor(n / 6);
    const [fundamental, terca, quinta] = ACORDES[m.acordes[compasso]];
    const batalha = m.estilo === 'batalha';
    const lamento = m.estilo === 'lamento';
    const segunda = compasso >= m.acordes.length / 2;

    const nt = m.melodia[n];
    if (nt > 0) {
      let dura = 1;
      while (m.melodia[n + dura] === -1) dura++;
      const d = c * dura * 0.96;
      // na segunda metade a rabeca toma a frente
      if (lamento || segunda) { arco(nt, d, 0.19); if (!lamento) nota(nt - 12, d, 0.04, 'square', sanfona); }
      else fole(nt, d, 0.13);
      if (batalha) nota(nt - 12, d, 0.075, 'sawtooth', metal, { ataque: 0.03, sustenta: d * 0.5 });
    }

    // baixo: tônica e quinta, com um passo de passagem na marujada
    if (tempo === 0 || tempo === 3) {
      const b = (tempo ? quinta : fundamental) - 12;
      nota(b, c * (lamento ? 3 : 2.1), 0.2, 'triangle', baixo, { sustenta: c });
      nota(b - 12 < 28 ? b : b - 12, c * 2, 0.06, 'sine', baixo, { sustenta: c * 0.8 });
    } else if (tempo === 5 && m.estilo === 'marujada') nota(terca - 12, c * 0.8, 0.2, 'triangle', baixo);

    // acordes: no contratempo, ou longos quando o clima é de despedida
    if (lamento) { if (tempo === 0) for (const x of [fundamental, terca, quinta]) nota(x + 12, c * 5.6, 0.045, 'sawtooth', sanfona, { ataque: 0.3, sustenta: c * 3 }); }
    else if (tempo === 2 || tempo === 5) for (const x of [fundamental, terca, quinta]) nota(x + 12, c * 0.75, 0.058, 'sawtooth', sanfona);

    // contracanto: entra com a tensão (no porto, na segunda metade)
    if (!lamento && (batalha || camada >= 1 || segunda) && (tempo === 0 || tempo === 3)) {
      const x = (tempo ? (segunda ? fundamental + 12 : quinta) : terca) + 12;
      if (segunda) fole(x, c * 2.8, 0.028);
      else arco(x, c * 2.8, 0.05);
    }

    if (m.estilo === 'taverna') {
      if (tempo === 0) bumbo(0.3);
      else if (tempo === 3) palma(0.08);
      else if (tempo === 2 || tempo === 5) chocalho(0.04);
    } else if (m.estilo === 'marujada') {
      if (tempo === 0) bumbo();
      else if (tempo === 3) palma();
      else chocalho(tempo === 2 || tempo === 5 ? 0.075 : 0.045);
      if (camada >= 1 && tempo === 5) bumbo(0.3);
      if (camada >= 2) {
        tambor(tempo % 3 === 0 ? 95 : 160, tempo % 3 === 0 ? 0.24 : 0.13);
        if (tempo === 0 && compasso % 2 === 0) for (const x of [fundamental, quinta]) nota(x, c * 4, 0.06, 'sawtooth', metal, { ataque: 0.08, sustenta: c * 2 });
      }
    } else if (batalha) {
      if (tempo === 0 || tempo === 3) bumbo(0.65);
      tambor(tempo % 3 === 0 ? 90 : tempo === 5 ? 190 : 140, tempo % 3 === 0 ? 0.2 : 0.16);
      if (tempo === 3) palma(0.2);
      // ostinato rangendo meio tom acima
      nota(fundamental - 12 + (tempo === 4 ? 1 : 0), c * 0.8, 0.09, 'sawtooth', baixo);
      if (tempo === 0) for (const x of [fundamental, terca, quinta]) nota(x + 12, c * 2.4, 0.04, 'sawtooth', metal, { desafina: 11, ataque: 0.05, sustenta: c });
      if (compasso % 4 === 3 && tempo >= 3) tambor(230 - tempo * 25, 0.3); // virada
      if (m.sinos && tempo === 0) {
        i.sino(hz(fundamental + 24), { razao: 1.4, indice: 2, dur: c * 6, volume: 0.07, destino: couro, musical: true });
        if (compasso % 2 === 0) for (const x of [fundamental, quinta]) nota(x + 24, c * 11, 0.028, 'triangle', rabeca, { ataque: 0.4, sustenta: c * 8, vib: 6 });
      }
    }
  }

  const alvo = () => (chefe && PARTIDAS.includes(base) ? chefe : base);

  return {
    // a tela pede a cena; as partidas saem por sorteio, nunca a mesma duas vezes seguidas
    pedir(cena) {
      if (cena === 'partida') {
        const resto = PARTIDAS.filter((p) => p !== ultimaPartida);
        cena = ultimaPartida = resto[Math.floor(Math.random() * resto.length)];
      }
      base = cena;
      atual = base;
      chefe = '';
      tensao = camada = passo = 0;
      quando = ctx.currentTime + 0.1;
    },
    tensao(nivel, quem) { tensao = nivel; chefe = quem; },
    tema: () => atual,
    // agenda um pouco à frente para o ritmo não depender do laço do jogo
    agendar() {
      if (!atual) return;
      if (quando < ctx.currentTime) quando = ctx.currentTime + 0.05;
      while (atual && quando < ctx.currentTime + 0.25) {
        i.em = quando - ctx.currentTime;
        if (passo % 6 === 0) {
          const novo = alvo();
          if (novo !== atual && !TEMAS[atual].uma) {
            // o rufo que anuncia a virada
            if (novo === chefe) for (let k = 0; k < 6; k++) tambor(80 + k * 22, 0.2 + k * 0.05);
            atual = novo;
            passo = 0;
          }
          // sobe na hora, desce um degrau por vez
          camada = tensao >= camada ? tensao : passo % 24 === 0 ? camada - 1 : camada;
        }
        const m = TEMAS[atual];
        colcheia(m);
        quando += m.colcheia;
        passo++;
        if (m.uma && passo >= m.melodia.length) atual = null;
      }
      i.em = 0;
    },
  };
}
