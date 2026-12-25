// A porta do som: tudo é sintetizado em tela/som/, sem arquivo. Aqui se decide o que toca, onde, quão alto e quando.
import { PESSOAIS, alheio, foco } from './cena/foco.js';
import { guardar, ler } from './memoria.js';
import { criarAmbiente } from './som/ambiente.js';
import { armas } from './som/efeitos/armas.js';
import { avisos } from './som/efeitos/avisos.js';
import { bichos } from './som/efeitos/bichos.js';
import { familia } from './som/efeitos/familias.js';
import { NAVIO_DA_FURIA, furias } from './som/efeitos/furias.js';
import { impactos } from './som/efeitos/impactos.js';
import { UI, interfaceSons } from './som/efeitos/interface.js';
import { premios } from './som/efeitos/premios.js';
import { criarInstrumentos, hz } from './som/instrumentos.js';
import { criarMesa } from './som/mesa.js';
import { criarMusica } from './som/musica.js';
import { criarVigia } from './som/vigia.js';

// fontes de efeito vivas a partir das quais cada prioridade se cala: 0 miudeza · 1 armas · 2 estouros e prêmios · 3 avisos
const TETO = [22, 30, 42, 72];
// evento: [barramento, prioridade, intervalo mínimo entre dois iguais] — chegam centenas por segundo
const EVENTOS = {
  acerto: ['impactos', 0, 0.06], morte: ['impactos', 0, 0.065], engoliu: ['impactos', 2, 0.085],
  tiro: ['armas', 1, 0.09], chama: ['armas', 1, 0.14], raio: ['armas', 1, 0.13], nova: ['armas', 1, 0.2], 'nova-gelo': ['armas', 1, 0.2],
  explosao: ['impactos', 2, 0.1], 'dano-jogador': ['impactos', 3, 0.18], 'onda-surfada': ['impactos', 3, 0.3], 'onda-bateu': ['impactos', 3, 0.3],
  afundou: ['impactos', 3, 0.3], 'bolha-estourou': ['impactos', 3, 0.2], instalou: ['impactos', 3, 0.1], coleta: ['impactos', 2, 0.045], cura: ['impactos', 2, 0.2],
  nivel: ['avisos', 3, 0.3], cartas: ['avisos', 3, 0.3], bau: ['avisos', 3, 0.3], estagio: ['avisos', 3, 0.5], evolucao: ['avisos', 3, 0.3],
  relampago: ['avisos', 3, 0.25], 'onda-gigante': ['avisos', 3, 1.5], 'elite-chegou': ['avisos', 3, 0.5], 'chefe-chegou': ['avisos', 3, 1], 'chefe-morto': ['avisos', 3, 0.5],
  onda: ['avisos', 3, 0.5], mare: ['avisos', 3, 0.5], 'mare-fugiu': ['avisos', 3, 0.2], 'tesouro-surgiu': ['avisos', 3, 0.5], 'tesouro-conquistado': ['avisos', 3, 0.5],
  'tesouro-perdido': ['avisos', 3, 0.5], voltou: ['avisos', 3, 0.3], saiu: ['avisos', 3, 0.3],
  // campanha
  moeda: ['impactos', 2, 0.05], missao: ['avisos', 3, 0.2], objetivo: ['avisos', 3, 0.15], 'fase-vencida': ['avisos', 3, 1],
};
// quanto a música e a briga se abaixam para o momento aparecer: [música, briga, segundos]
const ABAIXA = {
  'chefe-chegou': [0.2, 0.45, 2.4], 'fase-vencida': [0.25, 0.6, 1.8], missao: [0.5, 1, 0.8], 'elite-chegou': [0.45, 0.65, 0.9], onda: [0.5, 0.7, 0.6], 'onda-gigante': [0.35, 0.65, 2.6], mare: [0.5, 0.75, 0.8],
  relampago: [0.55, 0.75, 0.5], nivel: [0.5, 1, 0.8], estagio: [0.3, 0.7, 1.9], evolucao: [0.3, 0.6, 1.7], bau: [0.35, 0.65, 1.5], cartas: [0.55, 1, 0.8],
  afundou: [0.4, 0.7, 1.5], 'dano-jogador': [0.7, 0.85, 0.25], 'tesouro-surgiu': [0.45, 0.8, 1], 'tesouro-conquistado': [0.35, 0.7, 1.2],
};
// sons do próprio navio que não vêm de um lugar do mar
const NA_MAO = new Set(['nivel', 'cartas', 'bau', 'coleta', 'cura', 'estagio', 'evolucao', 'instalou', 'dano-jogador', 'onda-surfada', 'onda-bateu', 'moeda', 'missao', 'objetivo', 'fase-vencida']);
const DAS_ARMAS = new Set(['tiro', 'chama', 'raio', 'nova', 'nova-gelo']);

// `contexto` é para o medidor renderizar fora do tempo real (aí quem chama passo() é ele); `semMar` o deixa medir um som só
export function criarSom({ contexto, semMar = false } = {}) {
  let ligado = ler('som', true) !== false;
  let ctx = null;
  let mesa, inst, efeitos, ambiente, musica, vigia, bicho, imp, aviso, premio, furiosos, ui;
  let visto = null;
  let ventos = []; // golpes da Fúria soando: { saida, quem, parado }
  let cena = null; // porto | partida | fim | mapa | estaleiro | fase1..5
  let final = false; // o chefe vivo é o último
  let venceu = false;
  const ultimo = new Map();

  const rodando = () => !!ctx && (!!contexto || ctx.state === 'running');

  function montar() {
    const Contexto = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!contexto && !Contexto) return;
    // 'ambient' obedece a chave do silencioso do iPhone e não corta a música de quem está ouvindo outra coisa
    try { if (!contexto && navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* aparelho sem escolha */ }
    ctx = contexto ?? new Contexto();
    mesa = criarMesa(ctx, ligado);
    inst = criarInstrumentos(ctx);
    imp = impactos(inst);
    bicho = bichos(inst, imp);
    premio = premios(inst);
    aviso = avisos(inst);
    furiosos = furias(inst, { ...imp, trovao: aviso.trovao });
    ui = interfaceSons(inst, premio);
    efeitos = { ...armas(inst), ...imp, ...premio, ...aviso, ...ui.eventos, engoliu: bicho.engoliu, morte: bicho.morte };
    ambiente = semMar ? null : criarAmbiente(inst, mesa);
    musica = criarMusica(inst, mesa);
    vigia = criarVigia(tocarDaVigia);
    if (cena) pedirTema(cena);
    if (!contexto) setInterval(passo, 90);
  }

  // há quem espere a vez: o mesmo som só volta depois de um tempinho
  function vez(chave, espera, prioridade) {
    if (inst.vozes >= TETO[prioridade]) return false;
    const agora = ctx.currentTime;
    if (agora - (ultimo.get(chave) ?? -9) < espera) return false;
    ultimo.set(chave, agora);
    return true;
  }

  // põe a saída no canto do mar de onde o som vem; devolve false quando é longe demais para importar
  function apontar(barra, onde, doRival, prioridade) {
    let x = 0;
    let faixa = doRival ? 1 : 0;
    if (onde?.x !== undefined && visto) {
      const eu = foco(visto);
      const d = Math.hypot(onde.x - eu.x, onde.z - eu.z);
      x = Math.max(-1, Math.min(1, (onde.x - eu.x) / 24));
      faixa += d < 17 ? 0 : d < 34 ? 1 : d < 60 ? 2 : 3;
      if (barra === 'avisos') { faixa = Math.min(faixa, 1); x *= 0.5; }
    }
    faixa = Math.min(3, faixa);
    if (faixa === 3 && prioridade < 2) return false;
    inst.porta = mesa.lugar(barra, x, faixa);
    return true;
  }

  const ACAO_BARRA = { coracao: 'avisos', perigo: 'avisos', barbatana: 'avisos', tinido: 'avisos' };
  function tocarDaVigia(nome, onde, prioridade, espera = 0.25, valor = 0) {
    if (!vez(`vigia ${nome}`, espera, prioridade) || !apontar(ACAO_BARRA[nome] ?? 'impactos', onde, false, prioridade)) return;
    if (nome === 'coracao') aviso.coracao();
    else if (nome === 'tinido') premio.tinido(valor);
    else if (nome === 'barbatana') {
      const o = { dur: valor * 0.9, tipo: 'sawtooth', corte: 520, ataque: 0.04 };
      inst.tom(hz(38), { ...o, volume: 0.26 });
      inst.tom(hz(44), { ...o, em: valor, volume: 0.32 });
    } else {
      if (nome === 'perigo') mesa.abaixar('briga', 0.75, 0.3);
      if (nome === 'martelada') mesa.abaixar('musica', 0.45, 0.6);
      (bicho.acoes[nome] ?? bicho[nome])?.();
    }
  }

  function passo() {
    if (!rodando() || !ligado) return;
    const eu = visto ? foco(visto) : null;
    const agora = ctx.currentTime;
    const e = vigia.olhar(eu && visto, eu, agora);
    e.porto = cena === 'porto' || cena === 'estaleiro';
    if (e.porto) { e.areia = 0.35; e.andando = false; }
    musica.tensao(e.tensao, e.chefe ? (final ? 'ultimo' : 'chefe') : '');
    ambiente?.atualizar(e, aviso.trovao);
    calarVentos(e.andando, agora);
    musica.agendar();
  }

  // jogo parado (cartas, pausa, porto) ou golpe acabado: o resto do som da Fúria some
  function calarVentos(andando, agora) {
    ventos = ventos.filter((v) => {
      const passou = agora - v.desde;
      const j = visto?.jogadores?.find((n) => n.id === v.quem) ?? visto?.jogador;
      const parou = !andando || !j || (passou > 0.6 && j.furia?.t < 0);
      v.parado = parou ? v.parado + 1 : 0;
      if (v.parado < 3 && passou < 6) return true;
      v.saida.gain.setTargetAtTime(0, agora, 0.12);
      setTimeout(() => v.saida.disconnect(), 5000);
      return false;
    });
  }

  function pedirTema(nova) {
    musica.pedir(nova === 'fim' ? (venceu ? 'vitoria' : 'derrota') : nova);
  }

  // o mais perto de um tiro é o dono dele
  function deOutro(e, mundo) {
    if (alheio(e, mundo)) return true;
    if (!DAS_ARMAS.has(e.tipo)) return false;
    const p = e.pontos?.[0] ?? e;
    let dono = null;
    let menor = Infinity;
    for (const j of mundo.jogadores) {
      const d = Math.hypot(p.x - j.x, p.z - j.z);
      if (d < menor) { menor = d; dono = j; }
    }
    return !!dono && dono !== foco(mundo);
  }

  const navioDe = (e, mundo) => e.navio ?? NAVIO_DA_FURIA[e.furia] ?? (mundo?.jogadores?.find((j) => j.id === e.quem) ?? mundo?.jogador)?.navio;

  function furia(navio, fase = 'inicio', onde, doRival = false) {
    if (!rodando() || !ligado || !vez(`furia ${fase} ${navio}`, fase === 'golpe' ? 0.12 : 0.5, 3)) return;
    apontar('impactos', onde, doRival, 3);
    if (fase === 'inicio' && onde?.quem !== undefined) {
      // o golpe inteiro é agendado de uma vez: sai por uma torneira que dá para fechar
      const saida = ctx.createGain();
      saida.connect(inst.porta);
      inst.porta = saida;
      ventos.push({ saida, quem: onde.quem, desde: ctx.currentTime, parado: 0 });
    }
    furiosos.furia(navio, fase);
    if (fase === 'inicio') mesa.abaixar('musica', 0.45, 2);
    else if (fase === 'golpe') mesa.abaixar('musica', 0.5, 0.5);
  }

  // botões, transições e a festa: sempre no meio, sem lugar no mar
  function tocarUi({ nome, passo }) {
    const ficha = Object.hasOwn(UI, nome) && UI[nome];
    if (!ficha || !rodando() || !ligado) return;
    const [espera, musicaBaixa, por] = ficha;
    if (!vez(`ui ${nome}`, espera, 3)) return;
    inst.porta = mesa.lugar('avisos', 0, 0);
    ui.sons[nome](passo);
    if (musicaBaixa) mesa.abaixar('musica', musicaBaixa, por);
  }

  function tocar(evento, mundo) {
    if (evento.tipo === 'ui') return tocarUi(evento);
    if (mundo && mundo !== visto) {
      visto = mundo;
      final = false;
      vigia?.recomecar();
    }
    const { tipo } = evento;
    if (tipo === 'chefe-chegou') final = !!evento.final;
    else if (tipo === 'chefe-morto') final = false;
    else if (tipo === 'fim') venceu = mundo?.duelo && evento.resultado === 'duelo' ? mundo.duelo.vencedor === mundo.jogador.id : evento.resultado === 'vitoria';
    if (!rodando() || !ligado) return;

    // o 'fim' é de todos: o `quem` dele é de quem perdeu
    const doRival = tipo !== 'fim' && !!mundo?.duelo && deOutro(evento, mundo);
    if (tipo === 'fim') { if (evento.resultado === 'minas' && apontar('impactos', null, false, 3)) imp.estouro(1.5); return; }
    if (tipo === 'furia') return furia(navioDe(evento, mundo), evento.fase ?? 'inicio', evento, doRival);
    if (tipo === 'furia-pronta') return doRival ? undefined : furia(navioDe(evento, mundo), 'pronta');
    if (tipo === 'pancada') return furia('cascudo', 'golpe', evento, doRival);
    if (tipo === 'implosao') return furia('lanterna', 'golpe', evento, doRival);
    // cartas, pérolas e que tais do rival não se ouvem (o casco apanhando, sim)
    if (doRival && tipo !== 'dano-jogador' && (PESSOAIS.has(tipo) || tipo === 'voltou' || tipo === 'instalou')) return;

    const nome = tipo === 'nova' && evento.elemento === 'gelo' ? 'nova-gelo' : tipo;
    let ficha = EVENTOS[nome];
    if (!ficha) return;
    let [barra, prioridade, espera] = ficha;
    let chave = nome;
    if (tipo === 'tiro') chave += ` ${evento.arma}`;
    else if (tipo === 'coleta') chave += ` ${evento.item}`;
    else if (tipo === 'acerto' || tipo === 'morte') chave += ` ${familia(evento.inimigo)}`;
    if (tipo === 'morte' && (evento.chefe || evento.elite)) { prioridade = 3; chave += ' grande'; }
    if (tipo === 'relampago' && evento.manso) { barra = 'armas'; prioridade = 1; chave += ' manso'; }
    if (doRival) chave += ' rival';
    if (!vez(chave, espera, prioridade)) return;
    // um navio afundando se ouve sempre bem
    if (!apontar(barra, NA_MAO.has(tipo) && !doRival ? null : evento.pontos?.[evento.pontos.length >> 1] ?? evento, doRival && tipo !== 'afundou', prioridade)) return;

    let e = evento;
    if (tipo === 'cartas' || tipo === 'bau') e = { ...evento, raridade: (mundo?.opcoes ?? []).reduce((r, o) => Math.max(r, o.raridade), 1) };
    efeitos[nome](e);

    let abaixa = ABAIXA[tipo];
    if (tipo === 'relampago' && evento.manso) abaixa = null;
    if (tipo === 'explosao' && evento.raio >= 7) abaixa = [0.55, 1, 0.35];
    if ((tipo === 'cartas' || tipo === 'bau') && e.raridade >= 4) abaixa = [0.2, 0.55, 2.2];
    if (abaixa && !(doRival && tipo !== 'afundou')) {
      mesa.abaixar('musica', abaixa[0], abaixa[2]);
      if (abaixa[1] < 1) mesa.abaixar('briga', abaixa[1], abaixa[2]);
      mesa.abaixar('ambiente', Math.max(0.5, abaixa[1]), abaixa[2]);
    }
  }

  // o iPhone só solta o áudio se algo tocar dentro do próprio toque
  function retomar() {
    if (!ctx || contexto || !ligado || ctx.state === 'running' || document.hidden) return;
    ctx.resume()?.catch(() => {});
    const s = ctx.createBufferSource();
    s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
    s.connect(ctx.destination);
    s.start();
  }
  const dormir = () => { if (!contexto) ctx.suspend()?.catch(() => {}); };
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) dormir();
    else retomar();
  });

  return {
    ligado: () => ligado,
    alternar() {
      ligado = !ligado;
      guardar('som', ligado);
      if (!ctx) { if (ligado) montar(); return; }
      mesa.ligar(ligado);
      if (ligado) retomar();
      // desligado não gasta bateria
      else setTimeout(() => { if (!ligado) dormir(); }, 150);
    },
    // chamado em todo toque: o navegador só libera o áudio depois de um gesto
    acordar() {
      if (!ctx) { if (ligado) montar(); }
      retomar();
    },
    tocar,
    // a Fúria de um navio: fase 'inicio' | 'golpe' | 'fim' | 'pronta'
    furia: (navio, fase) => furia(navio, fase),
    // 'porto' | 'partida' | 'fim' | 'mapa' | 'estaleiro' | 'fase' (com o mundo, 1..5)
    musica(estado, { mundo } = {}) {
      if (estado === 'fase') estado = `fase${Math.max(1, Math.min(5, mundo || 1))}`;
      if (estado === cena && estado !== 'partida') return;
      cena = estado;
      final = false;
      if (estado === 'porto' || estado === 'estaleiro') visto = null;
      if (ctx) pedirTema(estado);
    },
    passo,
    // para o medidor: um tema pelo nome, sem sorteio
    ensaiar: (tema) => musica?.pedir(tema),
    medida: () => ({ vozes: inst?.vozes ?? 0, musicais: inst?.musicais ?? 0, tema: musica?.tema() ?? null }),
  };
}
