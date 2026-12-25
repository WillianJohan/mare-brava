// A mesa de som: um barramento por assunto, reverberação, abaixar um para o outro aparecer e, no fim, nada estoura.
const BARRAS = {
  // [volume, quanto vai para a reverberação, grupo que abaixa junto]
  musica: [0.22, 0.1, 'musica'],
  armas: [0.82, 0.07, 'briga'],
  impactos: [0.72, 0.12, 'briga'],
  avisos: [0.85, 0.16, ''],
  ambiente: [0.4, 0.05, 'ambiente'],
};
// três distâncias: o longe chega baixo e abafado
const FAIXAS = [{ volume: 1, corte: 0 }, { volume: 0.55, corte: 4800 }, { volume: 0.27, corte: 1900 }, { volume: 0.13, corte: 1100 }];
const PANS = [-0.75, -0.4, 0, 0.4, 0.75];

// o que passa daqui é dobrado macio: a saída nunca chega a 0 dBFS
function curvaMacia() {
  const curva = new Float32Array(2049);
  for (let i = 0; i < curva.length; i++) {
    const x = i / 1024 - 1;
    const a = Math.abs(x);
    curva[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.26 * Math.tanh((a - 0.7) / 0.26));
  }
  return curva;
}

// a sala é inventada: ruído que morre, cada vez mais abafado
function resposta(ctx, dura = 1.1) {
  const n = Math.floor(ctx.sampleRate * dura);
  const buffer = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buffer.getChannelData(c);
    let antes = 0;
    for (let i = 0; i < n; i++) {
      const k = i / n;
      antes += (Math.random() * 2 - 1 - antes) * (0.7 - 0.55 * k);
      d[i] = antes * Math.exp(-5 * k) * Math.min(1, i / 200);
    }
  }
  return buffer;
}

export function criarMesa(ctx, ligado) {
  const ganho = (valor, destino) => {
    const g = ctx.createGain();
    g.gain.value = valor;
    if (destino) g.connect(destino);
    return g;
  };
  const filtro = (tipo, f, destino) => {
    const no = ctx.createBiquadFilter();
    no.type = tipo;
    no.frequency.value = f;
    no.connect(destino);
    return no;
  };
  const mestre = ganho(ligado ? 1 : 0, ctx.destination);
  const teto = ctx.createWaveShaper();
  teto.curve = curvaMacia();
  teto.connect(mestre);
  const aparo = ganho(0.95, teto);
  const cola = ctx.createDynamicsCompressor();
  cola.threshold.value = -18;
  cola.knee.value = 10;
  cola.ratio.value = 4;
  cola.attack.value = 0.004;
  cola.release.value = 0.22;
  cola.connect(aparo);
  const soma = filtro('highpass', 28, cola);

  const sala = ctx.createConvolver();
  sala.buffer = resposta(ctx);
  sala.connect(ganho(0.7, soma));

  const grupos = {};
  for (const nome of ['musica', 'briga', 'ambiente']) grupos[nome] = { no: ganho(1, soma), ate: 0, valor: 1 };
  const barras = {};
  for (const [nome, [volume, eco, grupo]] of Object.entries(BARRAS)) {
    barras[nome] = ganho(volume, grupo ? grupos[grupo].no : soma);
    barras[nome].connect(ganho(eco, sala));
  }

  const lugares = new Map();
  return {
    barras,
    ganho,
    // uma saída para cada canto do mar, criada na primeira vez que se usa
    lugar(barra, x = 0, faixa = 0) {
      const p = Math.max(0, Math.min(4, Math.round(x * 2) + 2));
      const chave = `${barra} ${p} ${faixa}`;
      let no = lugares.get(chave);
      if (no) return no;
      const { volume, corte } = FAIXAS[faixa];
      let saida = barras[barra];
      if (p !== 2 && ctx.createStereoPanner) {
        const pan = ctx.createStereoPanner();
        pan.pan.value = PANS[p];
        pan.connect(saida);
        saida = pan;
      }
      if (corte) saida = filtro('lowpass', corte, saida);
      lugares.set(chave, (no = ganho(volume, saida)));
      return no;
    },
    abaixar(grupo, valor, por) {
      const g = grupos[grupo];
      const t = ctx.currentTime;
      if (t < g.ate && valor > g.valor) return;
      g.valor = valor;
      g.ate = t + por;
      g.no.gain.cancelScheduledValues(t);
      g.no.gain.setTargetAtTime(valor, t, 0.03);
      g.no.gain.setTargetAtTime(1, t + por, 0.35);
    },
    ligar(sim) { mestre.gain.setTargetAtTime(sim ? 1 : 0, ctx.currentTime, 0.02); },
  };
}
