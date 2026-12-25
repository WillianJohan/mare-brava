// A sala de campanha: o anfitrião joga sozinho ('esperando') até o colega entrar; dali em diante o tabuleiro ('mapa') e
// as fases são um mundo só. O comum (ligação, retratos, cartas, quem cai) está em sessao.js.
import { FASES, fasePorId } from '../../nucleo/campanha/fases.js';
import { lerLargada } from '../../nucleo/campanha/progresso.js';
import { casaAberta, limiteDe } from '../../nucleo/campanha/tabuleiro.js';
import { criarMundo } from '../../nucleo/mundo.js';
import { instalar, recalcular } from '../../nucleo/progresso.js';

export const VAGAS_DA_CAMPANHA = 2;
const ESPERA_DO_FIM = 25000; // ms até voltar ao tabuleiro mesmo sem os dois tocarem

export function largadaValida(cru) {
  try { return lerLargada(cru); } catch { return lerLargada(null); }
}
// { id da fase vencida: estrelas }, só com fases que existem
export function lerProgresso(cru) {
  const saida = {};
  for (const { id } of FASES) if (cru && Object.hasOwn(cru, id)) saida[id] = Math.max(0, Math.min(3, Math.floor(cru[id]) || 0));
  return saida;
}
export const faseValida = (id) => id === 'mapa' || !!fasePorId(id);

// troca o barco e os módulos de um navio que está no tabuleiro, sem refazer o mundo
export function vestir(mundo, j, { navio, montagem }) {
  Object.assign(j, { navio, montagem, furiaDe: montagem.furia, encaixes: [], vidaMax: 0 });
  recalcular(mundo, j);
  j.vida = j.vidaMax;
  for (const [vaga, m] of Object.entries(montagem.modulos)) {
    const encaixe = j.encaixes.find((e) => e.id === vaga);
    if (!encaixe) continue;
    instalar(encaixe, m.id);
    encaixe.modulo.nivel = m.nivel;
  }
}
const mesmaLargada = (j, o) => j.navio === o.navio && JSON.stringify(j.montagem) === JSON.stringify(o.montagem);
export function atualizarNavios(mundo, jogadores) {
  for (const o of jogadores) {
    const j = mundo.jogadores.find((n) => n.id === o.id);
    if (j && !mesmaLargada(j, o)) vestir(mundo, j, o);
  }
}
export function atualizarTabuleiro(mundo, progresso) {
  Object.assign(mundo.fase, { progresso, limite: limiteDe(progresso) });
}

export const posicoes = (mundo) => mundo.jogadores.map((j) => [j.id, j.x, j.z, j.rumo]);
export function posicionar(mundo, onde) {
  if (!Array.isArray(onde)) return;
  for (const p of onde.slice(0, VAGAS_DA_CAMPANHA)) {
    if (!Array.isArray(p) || !p.slice(1, 4).every((v) => Number.isFinite(v) && Math.abs(v) < 5000)) continue;
    const j = mundo.jogadores.find((o) => o.id === p[0]);
    if (j) Object.assign(j, { x: p[1], z: p[2], rumo: p[3] });
  }
}

// as regras do anfitrião. `sala`: o que sessao.js empresta (zarpar, contar, convidados, guardadas, desistir)
export function campanhaDoAnfitriao(sessao, ao, relogio, sala) {
  let ocupado = false;
  let onde = []; // por onde cada um estava no tabuleiro
  let fimEm = 0;
  sessao.proposta = null;
  const jogador = (id) => sessao.jogadores.find((o) => o.id === id);

  function propostaNova(proposta, quem) {
    Object.assign(sessao, { proposta, quem });
    for (const o of sessao.jogadores) o.aposto = false;
    sala.contar();
    ao.proposta?.(proposta?.fase ?? null, quem);
  }

  function zarpar(fase) {
    const lista = sessao.jogadores.map(({ id, nome, navio, montagem }) => ({ id, nome, navio, montagem }));
    const semente = crypto.getRandomValues(new Uint32Array(1))[0];
    const mundo = criarMundo({ semente, eu: 1, duelo: lista, modo: 'coop', fase, progresso: sessao.progresso });
    if (fase === 'mapa') posicionar(mundo, onde);
    sessao.fase = fase === 'mapa' ? 'mapa' : 'jogando';
    sessao.proposta = null;
    for (const o of sessao.jogadores) o.aposto = o.voltou = false;
    ocupado = false;
    // o tabuleiro o convidado monta igual: só o mar das fases vai junto
    sala.zarpar(mundo, { semente, lista, modo: 'coop', fase, progresso: sessao.progresso, ...(fase === 'mapa' ? {} : { ilhas: mundo.ilhas }) });
  }

  function sozinho() {
    Object.assign(sessao, { fase: 'esperando', mundo: null, proposta: null });
    for (const o of sessao.jogadores) o.aposto = o.voltou = false;
    sala.contar();
    ao.sozinho?.();
  }

  function talvezComecar() {
    const todos = sessao.jogadores;
    if (sessao.fase !== 'mapa' || sessao.parada || !sessao.proposta || todos.length < 2 || !todos.every((o) => o.aposto && o.pronto)) return;
    onde = posicoes(sessao.mundo);
    zarpar(sessao.proposta.fase);
  }

  function talvezVoltar() {
    if (sessao.fase !== 'fim') return;
    // quem caiu ou fechou o jogo não segura o outro
    if (relogio.agora() - fimEm < ESPERA_DO_FIM && !sessao.jogadores.every((o) => o.voltou || !o.pronto)) return;
    for (const chave of [...sala.guardadas.keys()]) sala.desistir(chave);
    if (sessao.fase !== 'fim') return; // desistir já pode ter voltado
    if (sessao.jogadores.length < 2) sozinho();
    else zarpar('mapa');
  }

  const acoes = {
    propor(quem, fase) {
      if (sessao.fase !== 'mapa' || sessao.proposta?.fase === fase || !fasePorId(fase) || !casaAberta(sessao.progresso, fase)) return;
      propostaNova({ fase, quem }, quem);
    },
    cancelar(quem) {
      if (sessao.fase === 'mapa' && sessao.proposta) propostaNova(null, quem);
    },
    marcar(id, sim) {
      const o = jogador(id);
      if (sessao.fase !== 'mapa' || !sessao.proposta || o.aposto === !!sim) return;
      o.aposto = !!sim;
      sala.contar();
      talvezComecar();
    },
    equipar(id, largada) {
      if (sessao.fase === 'jogando') return;
      const o = jogador(id);
      const nova = largadaValida(largada);
      if (mesmaLargada(o, nova)) return;
      Object.assign(o, nova);
      if (sessao.fase === 'mapa') atualizarNavios(sessao.mundo, [o]);
      sala.contar();
    },
    voltar(id) {
      const o = jogador(id);
      if (sessao.fase !== 'fim' || o.voltou) return;
      o.voltou = true;
      sala.contar();
      talvezVoltar();
    },
  };

  return {
    acoes,
    // alguém bateu na porta: devolve o motivo da recusa, ou ''
    recusa: () => (sessao.jogadores.length >= VAGAS_DA_CAMPANHA ? 'cheia' : sessao.fase !== 'esperando' || ocupado ? 'ocupado' : ''),
    // o colega entrou com o anfitrião no tabuleiro
    entrou() {
      const eu = ao.onde?.();
      onde = eu ? [[1, eu.x, eu.z, eu.rumo ?? 0], [sessao.jogadores[1].id, eu.x, eu.z + 5, eu.rumo ?? 0]] : [];
      zarpar('mapa');
    },
    saiu(id) {
      if (sessao.fase === 'mapa') {
        if (sessao.proposta) { propostaNova(null, id); }
        if (sessao.jogadores.length < 2) sozinho();
      } else talvezVoltar();
    },
    acabou() {
      fimEm = relogio.agora();
    },
    bater() {
      talvezComecar(); // alguém que estava fora voltou
      talvezVoltar();
    },
    metodos: {
      propor: (fase) => acoes.propor(1, fase),
      cancelar: () => acoes.cancelar(1),
      marcar: (sim) => acoes.marcar(1, sim),
      equipar: (largada) => acoes.equipar(1, largada),
      voltarAoMapa: () => acoes.voltar(1),
      progredir(progresso) {
        sessao.progresso = lerProgresso(progresso);
        if (sessao.fase === 'mapa') atualizarTabuleiro(sessao.mundo, sessao.progresso);
        sala.contar();
      },
      // o anfitrião sozinho saiu do tabuleiro (true) ou voltou a ele (false)
      ocupado(sim) { ocupado = !!sim; },
    },
  };
}

// o que a mensagem 'sala' traz a mais; devolve se a proposta mudou
export function lerSalaDeCampanha(sessao, m) {
  const antes = sessao.proposta?.fase ?? null;
  sessao.progresso = lerProgresso(m.progresso);
  sessao.proposta = fasePorId(m.proposta?.fase) ? { fase: m.proposta.fase, quem: m.proposta.quem | 0 } : null;
  if (sessao.mundo?.fase?.id === 'mapa') {
    atualizarNavios(sessao.mundo, sessao.jogadores);
    atualizarTabuleiro(sessao.mundo, sessao.progresso);
  }
  return antes !== (sessao.proposta?.fase ?? null);
}
