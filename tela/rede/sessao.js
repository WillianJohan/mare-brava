// A sala e a partida em rede. O anfitrião roda a simulação; o convidado manda o direcional e desenha os retratos.
import { NAVIOS, armaValida, navioPorId } from '../../nucleo/dados/navios.js';
import { abandonar } from '../../nucleo/duelo.js';
import { soltarFuria } from '../../nucleo/furias.js';
import { comNavio } from '../../nucleo/frota.js';
import { limitar } from '../../nucleo/geometria.js';
import { criarMundo, passo as simular } from '../../nucleo/mundo.js';
import { escolherOpcao, trocarOpcoes } from '../../nucleo/progresso.js';
import { campanhaDoAnfitriao, faseValida, largadaValida, lerProgresso, lerSalaDeCampanha, posicionar, posicoes, VAGAS_DA_CAMPANHA } from './campanha.js';
import { criarConvidado } from './convidado.js';
import { criarEmissor, interessa } from './retrato.js';
import * as peerjs from './transporte.js';

const VAGAS = 4;
const SILENCIO = 8000; // ms sem notícia até dar por perdido
const PACIENCIA = 90000; // na sala, ou com aviso de ausência: a pessoa saiu para mandar o link e volta
const RECUSA = 15000;
const RECUSAS = ['cheia', 'em-partida', 'tirado', 'ocupado'];
const PARADO = { x: 0, z: 0 };
const POR_RETRATO = 1 / 15;
const VAGA_GUARDADA = 30000; // quem cai no meio da partida tem esse tempo para voltar ao mesmo navio
const CALADO = 0.5; // segundos sem direcional até o navio parar
const SUMIDO = 3; // e até as cartas dele não segurarem mais o mar dos outros
const PEDIDOS = 8; // por segundo e por convidado, dos que mexem na sala
const LIMITADOS = ['navio', 'aposto', 'ausente', 'trocar', 'furia', 'propor', 'cancelar', 'equipar', 'voltar'];

const RELOGIO = {
  agora: () => performance.now(),
  repetir(fn, ms) { const id = setInterval(fn, ms); return () => clearInterval(id); },
};

const limparNome = (nome) => (typeof nome === 'string' ? nome.replace(/\p{C}/gu, '').trim().slice(0, 20) : '') || 'Pirata';
const navioValido = (id) => (navioPorId(id) ? id : NAVIOS[0].id);
const armado = (navio, arma) => { const id = navioValido(navio); return { navio: id, arma: armaValida(navioPorId(id), arma) }; };
const eixo = (v) => (Number.isFinite(v) ? limitar(v, -1, 1) : 0);
const sortearChave = () => [...crypto.getRandomValues(new Uint32Array(3))].map((n) => n.toString(36)).join('');
const erro = (motivo) => Object.assign(new Error(motivo), { motivo });

const ilhasValidas = (l) => Array.isArray(l) && l.length <= 40 && l.every((i) => i && [i.x, i.z, i.raio, i.forma].every((v) => Number.isFinite(v) && Math.abs(v) < 5000));

// batimento de 1 s; `voltou` avisa que o aparelho ficou congelado e o silêncio não conta
function bater(relogio, fazer) {
  let antes = relogio.agora();
  return relogio.repetir(() => {
    const agora = relogio.agora();
    fazer(agora, agora - antes > 3000);
    antes = agora;
  }, 1000);
}

export async function criarSala({ nome, navio, arma, modo = 'versus', largada: minha, progresso, ao = {}, transporte = peerjs, relogio = RELOGIO }) {
  const sala = await transporte.abrirSala();
  const convidados = new Map(); // id -> { ligacao, ... }
  const guardadas = new Map(); // chave -> { id, ate }: navios de quem caiu
  let largada = null; // o que quem volta precisa para remontar o mundo
  const soltas = new Set(); // ligaram e ainda não disseram quem são
  const lotes = new Map(); // id -> { opcoes, n }: cada leva de cartas tem um número
  const vistos = new WeakSet(); // eventos já repartidos
  let s = 0; // segundos simulados, o relógio dos retratos
  let acumulado = 0;
  let encerrada = false;
  const deCampanha = modo === 'campanha';

  const sessao = {
    codigo: sala.codigo, modo: deCampanha || modo === 'coop' ? modo : 'versus', chave: '', anfitriao: true, eu: 1, fase: deCampanha ? 'esperando' : 'sala', parada: '', mundo: null,
    jogadores: [{ id: 1, nome: limparNome(nome), ...(deCampanha ? { ...largadaValida(minha), voltou: false } : armado(navio, arma)), pronto: true, aposto: false }], // pronto: está com o jogo aberto; aposto: marcou que pode zarpar,
    ...(deCampanha ? { progresso: lerProgresso(progresso) } : {}),
  };

  const mudou = () => ao.mudou?.(sessao);
  const paraTodos = (m) => { for (const c of convidados.values()) c.ligacao.enviar(m); };
  function enviarSala() {
    const { modo, jogadores, fase, parada, proposta, quem, progresso } = sessao; // os três últimos, só na campanha
    for (const [id, c] of convidados) c.ligacao.enviar({ t: 'sala', eu: id, modo, chave: c.chave, jogadores, fase, parada, proposta, quem, progresso });
  }
  function contarSala() {
    enviarSala();
    mudou();
  }

  function loteDe(j) {
    let l = lotes.get(j.id);
    if (!l) lotes.set(j.id, (l = { opcoes: null, n: 0 }));
    if (l.opcoes !== j.opcoes) { l.opcoes = j.opcoes; l.n++; }
    return l;
  }
  const navioNoMar = (id) => sessao.mundo?.jogadores.find((j) => j.id === id);

  // reparte os eventos novos: cada um só leva o que lhe interessa
  function repartir() {
    const { mundo } = sessao;
    const novos = mundo.eventos.filter((e) => !vistos.has(e));
    if (!novos.length) return;
    for (const e of novos) vistos.add(e);
    for (const [id, c] of convidados) {
      const j = navioNoMar(id);
      if (j) c.eventos.push(...novos.filter((e) => interessa(mundo, e, j)));
      if (c.eventos.length > 400) c.eventos.splice(0, c.eventos.length - 400);
    }
    const meu = navioNoMar(1);
    const fica = mundo.eventos.filter((e) => interessa(mundo, e, meu));
    mundo.eventos.length = 0;
    mundo.eventos.push(...fica);
  }

  function mandarRetratos() {
    for (const [id, c] of convidados) {
      if (!c.emissor || c.ligacao.cheia()) continue;
      const j = navioNoMar(id);
      const r = c.emissor(sessao.mundo, c.eventos.splice(0), loteDe(j).n);
      r.s = Math.round(s * 1000) / 1000;
      if (c.entrada !== undefined) r.a = [c.entrada, Math.round((s - c.entradaEm) * 1000) / 1000];
      c.ligacao.enviar({ t: 'r', r });
    }
  }

  function conferirFim() {
    if (sessao.fase !== 'jogando' || sessao.mundo.estado !== 'fim') return;
    sessao.fase = 'fim';
    campanha?.acabou();
    repartir();
    mandarRetratos();
    mudou();
  }

  // `volta`: caiu sem querer; no meio da partida o navio espera por ele, parado
  function perder(id, volta = false) {
    const c = convidados.get(id);
    if (!c) return;
    convidados.delete(id);
    c.ligacao.fechar();
    const j = navioNoMar(id);
    if (volta && (sessao.fase === 'jogando' || (deCampanha && sessao.fase === 'fim')) && j && !j.saiu) {
      j.entrada = PARADO;
      guardadas.set(c.chave, { id, ate: relogio.agora() + VAGA_GUARDADA });
      sessao.jogadores.find((o) => o.id === id).pronto = false;
      contarSala();
      return;
    }
    sessao.jogadores = sessao.jogadores.filter((o) => o.id !== id);
    if (sessao.mundo) abandonar(sessao.mundo, id);
    contarSala();
    campanha?.saiu(id);
  }

  function desistir(chave) {
    const { id } = guardadas.get(chave);
    guardadas.delete(chave);
    sessao.jogadores = sessao.jogadores.filter((o) => o.id !== id);
    if (sessao.mundo) abandonar(sessao.mundo, id);
    contarSala();
    campanha?.saiu(id);
  }

  function largar(id, c) {
    Object.assign(c, { emissor: criarEmissor(id), eventos: [], entrada: undefined, entradaEm: s });
    c.ligacao.enviar({ t: 'comecar', ...largada, eu: id, ...(deCampanha ? { onde: posicoes(sessao.mundo) } : {}) });
  }

  // o mundo novo vai para todos; `dados` é o que o convidado precisa para montar o dele
  function zarpar(mundo, dados) {
    sessao.mundo = mundo;
    largada = dados;
    guardadas.clear();
    lotes.clear();
    s = acumulado = 0;
    if (deCampanha) enviarSala();
    for (const [id, c] of convidados) largar(id, c);
    mandarRetratos();
    ao.comecou?.(mundo);
    mudou();
  }
  const campanha = deCampanha ? campanhaDoAnfitriao(sessao, ao, relogio, { zarpar, contar: contarSala, guardadas, desistir }) : null;

  function recusar(ligacao, motivo) {
    ligacao.enviar({ t: 'nao', motivo });
    soltas.delete(ligacao);
    ligacao.fechar();
  }

  function ouvir(id, c, m) {
    c.visto = relogio.agora();
    const { mundo } = sessao;
    const dele = sessao.jogadores.find((o) => o.id === id);
    const j = navioNoMar(id);
    if (LIMITADOS.includes(m.t) && ++c.pedidos > PEDIDOS) return;
    if (campanha) {
      const { acoes } = campanha;
      if (m.t === 'propor') return acoes.propor(id, m.fase);
      if (m.t === 'cancelar') return acoes.cancelar(id);
      if (m.t === 'equipar') return acoes.equipar(id, m.largada);
      if (m.t === 'aposto') return acoes.marcar(id, m.sim);
      if (m.t === 'voltar') return acoes.voltar(id);
    }
    switch (m.t) {
      case 'e':
        if (!j || !Number.isInteger(m.n)) return;
        j.entrada = c.ausente ? { x: 0, z: 0 } : { x: eixo(m.x), z: eixo(m.z) };
        c.entrada = m.n;
        c.entradaEm = s;
        return;
      case 'navio': {
        if (sessao.fase !== 'sala' || !navioPorId(m.navio)) return;
        const novo = armado(m.navio, m.arma);
        if (dele.navio === novo.navio && dele.arma === novo.arma) return;
        Object.assign(dele, novo);
        contarSala();
        return;
      }
      case 'aposto':
        if (sessao.fase !== 'sala' || dele.aposto === !!m.sim) return;
        dele.aposto = !!m.sim;
        contarSala();
        return;
      case 'escolher': {
        if (!j || !Number.isInteger(m.i) || m.i < 0 || !Number.isInteger(m.lote)) return;
        const l = loteDe(j);
        if (m.lote !== l.n) return;
        // recusada: ganha número novo, para as cartas reaparecerem lá
        if (!comNavio(mundo, j, () => escolherOpcao(mundo, m.i))) l.n++;
        return;
      }
      case 'trocar':
        if (!j || m.lote !== loteDe(j).n) return;
        comNavio(mundo, j, () => {
          if (trocarOpcoes(mundo)) mundo.eventos.push({ tipo: mundo.origemOpcoes === 'bau' ? 'bau' : 'cartas' });
        });
        return;
      case 'furia':
        if (j && sessao.fase === 'jogando' && !c.ausente) soltarFuria(mundo, j);
        return;
      case 'ausente':
        if (c.ausente === !!m.sim) return;
        c.ausente = !!m.sim;
        dele.pronto = !c.ausente;
        if (j && c.ausente) j.entrada = { x: 0, z: 0 };
        contarSala();
        return;
      case 'sair':
        perder(id);
    }
  }

  function receber(ligacao) {
    if (encerrada) return ligacao.fechar();
    soltas.add(ligacao);
    const chegada = relogio.agora();
    ligacao.prazo = chegada + SILENCIO;
    let id = 0;
    ligacao.aoReceber((m) => {
      if (encerrada || !m || typeof m.t !== 'string') return;
      if (id) { const c = convidados.get(id); if (c?.ligacao === ligacao) ouvir(id, c, m); return; }
      if (m.t !== 'oi' || !soltas.has(ligacao)) return;
      const vaga = (sessao.fase === 'jogando' || (deCampanha && sessao.fase === 'fim')) && typeof m.chave === 'string' ? guardadas.get(m.chave) : null;
      if (vaga) {
        soltas.delete(ligacao);
        guardadas.delete(m.chave);
        id = vaga.id;
        const c = { ligacao, chave: m.chave, visto: relogio.agora(), ausente: false, pedidos: 0, emissor: null, eventos: [] };
        convidados.set(id, c);
        sessao.jogadores.find((o) => o.id === id).pronto = true;
        contarSala();
        largar(id, c);
        mandarRetratos();
        return;
      }
      const motivo = campanha ? campanha.recusa() : sessao.fase !== 'sala' ? 'em-partida' : sessao.jogadores.length >= VAGAS ? 'cheia' : '';
      if (motivo) return recusar(ligacao, motivo);
      soltas.delete(ligacao);
      id = 1;
      while (sessao.jogadores.some((o) => o.id === id)) id++;
      convidados.set(id, { ligacao, chave: sortearChave(), pedidos: 0, visto: relogio.agora(), ausente: false, emissor: null, eventos: [] });
      sessao.jogadores.push({ id, nome: limparNome(m.nome), ...(campanha ? { ...largadaValida(m.largada), voltou: false } : armado(m.navio, m.arma)), pronto: true, aposto: false });
      sessao.jogadores.sort((a, b) => a.id - b.id);
      if (campanha) campanha.entrou();
      else contarSala();
    });
    ligacao.aoCair(() => {
      soltas.delete(ligacao);
      if (id && convidados.get(id)?.ligacao === ligacao) perder(id, true);
    });
  }
  sala.aoEntrar(receber);

  const parar = bater(relogio, (agora, congelado) => {
    for (const l of soltas) if (agora > l.prazo) { soltas.delete(l); l.fechar(); }
    for (const [id, c] of convidados) {
      c.pedidos = 0;
      if (congelado) c.visto = agora;
      if (agora - c.visto > (c.ausente || sessao.fase === 'sala' ? PACIENCIA : SILENCIO)) perder(id, true);
      else c.ligacao.enviar({ t: 'bat' });
    }
    for (const [chave, v] of guardadas) if (agora > v.ate) desistir(chave);
    campanha?.bater();
  });

  return Object.assign(sessao, {
    escolherNavio(id, arma) {
      if (sessao.fase !== 'sala' || !navioPorId(id)) return;
      Object.assign(sessao.jogadores[0], armado(id, arma));
      contarSala();
    },
    comecar() {
      if (encerrada || sessao.fase !== 'sala' || sessao.jogadores.length < 2 || sessao.jogadores.some((o) => !o.pronto)) return false;
      const semente = crypto.getRandomValues(new Uint32Array(1))[0];
      const lista = sessao.jogadores.map(({ id, nome, navio, arma }) => ({ id, nome, navio, arma }));
      const mundo = criarMundo({ semente, eu: 1, duelo: lista, modo: sessao.modo });
      sessao.fase = 'jogando';
      zarpar(mundo, { semente, lista, modo: sessao.modo, ilhas: mundo.ilhas });
      return true;
    },
    passo(entrada, dt) {
      const { mundo } = sessao;
      if (encerrada || !mundo || sessao.parada) return;
      // rede engasgada: o navio não segue sozinho até as minas
      for (const [id, c] of convidados) if (s - (c.entradaEm ?? 0) > CALADO) navioNoMar(id).entrada = PARADO;
      for (const j of mundo.jogadores) {
        const c = convidados.get(j.id);
        j.ausente = j.id !== 1 && (!c || !!c.ausente || s - (c.entradaEm ?? 0) > SUMIDO);
      }
      simular(mundo, { x: eixo(entrada.x), z: eixo(entrada.z) }, dt);
      s += dt;
      repartir();
      conferirFim();
      acumulado += dt;
      if (acumulado < POR_RETRATO - 1e-6) return;
      acumulado = Math.min(acumulado - POR_RETRATO, POR_RETRATO);
      mandarRetratos();
    },
    escolher(indice) {
      const { mundo } = sessao;
      return !!mundo && comNavio(mundo, mundo.jogador, () => escolherOpcao(mundo, indice));
    },
    trocar() {
      const { mundo } = sessao;
      return !!mundo && comNavio(mundo, mundo.jogador, () => trocarOpcoes(mundo));
    },
    furia() {
      const { mundo } = sessao;
      return !!mundo && !sessao.parada && soltarFuria(mundo, mundo.jogador);
    },
    ausente(sim) {
      const parada = sim ? 'anfitriao-ausente' : '';
      if (encerrada || parada === sessao.parada) return;
      sessao.parada = parada;
      paraTodos({ t: 'ausente', sim: !!sim }); // quem chamou já sabe: não avisa `mudou` aqui
    },
    tirar(id) {
      const c = convidados.get(id);
      if (!c) return;
      c.ligacao.enviar({ t: 'nao', motivo: 'tirado' });
      perder(id);
    },
    novaPartida() {
      if (encerrada || campanha || sessao.fase === 'sala') return;
      for (const chave of [...guardadas.keys()]) desistir(chave);
      sessao.fase = 'sala';
      sessao.mundo = null;
      for (const o of sessao.jogadores) o.aposto = false;
      for (const c of convidados.values()) { c.emissor = null; c.eventos = []; }
      contarSala();
    },
    sair() {
      if (encerrada) return;
      encerrada = true;
      parar();
      paraTodos({ t: 'adeus' });
      for (const c of convidados.values()) c.ligacao.fechar();
      for (const l of soltas) l.fechar();
      convidados.clear();
      sala.fechar();
    },
    ...campanha?.metodos,
  });
}

export async function entrarSala({ codigo, nome, navio, arma, largada: minha, chave = '', ao = {}, transporte = peerjs, relogio = RELOGIO }) {
  const ligacao = await transporte.entrarNaSala(codigo);
  let convidado = null;
  let encerrada = false;
  let entrou = null; // resolve a promessa de entrada
  let visto = relogio.agora();
  let numero = 0;
  let passos = 0;
  let escondido = false;
  let tortos = 0;
  const chegada = visto;

  const sessao = {
    codigo: peerjs.limparCodigo(codigo), modo: 'versus', chave: '', anfitriao: false, eu: 0, fase: 'sala', parada: '', mundo: null, jogadores: [],
  };
  const mudou = () => ao.mudou?.(sessao);

  function encerrar() {
    encerrada = true;
    parar();
    ligacao.fechar();
  }
  let recusar = null;
  function cair(motivo = 'anfitriao') {
    if (encerrada) return;
    encerrar();
    if (entrou) recusar(erro(RECUSAS.includes(motivo) ? motivo : 'sem-caminho'));
    else ao.caiu?.(motivo);
  }

  function voltarASala() {
    sessao.mundo = null;
    convidado = null;
    sessao.fase = 'sala';
  }

  function ouvir(m) {
    switch (m.t) {
      case 'nao':
        cair(RECUSAS.includes(m.motivo) ? m.motivo : 'anfitriao');
        return;
      case 'adeus':
        cair();
        return;
      case 'sala': {
        if (!Array.isArray(m.jogadores) || !Number.isInteger(m.eu)) return;
        sessao.eu = m.eu;
        sessao.modo = ['coop', 'campanha'].includes(m.modo) ? m.modo : 'versus';
        const deCampanha = sessao.modo === 'campanha';
        if (typeof m.chave === 'string') sessao.chave = m.chave.slice(0, 40);
        sessao.jogadores = m.jogadores.slice(0, deCampanha ? VAGAS_DA_CAMPANHA : VAGAS).map((o) => ({ id: o?.id | 0, nome: limparNome(o?.nome), ...(deCampanha ? { ...largadaValida(o), voltou: !!o?.voltou } : armado(o?.navio, o?.arma)), pronto: !!o?.pronto, aposto: !!o?.aposto }));
        sessao.parada = m.parada === 'anfitriao-ausente' ? m.parada : '';
        if (m.fase === 'sala') voltarASala();
        const nova = deCampanha && lerSalaDeCampanha(sessao, m);
        if (deCampanha && !sessao.mundo) sessao.fase = m.fase === 'mapa' ? 'mapa' : 'jogando';
        if (entrou) { const ok = entrou; entrou = null; ok(sessao); } else mudou();
        // ao começar a fase a proposta só some: quem avisa é `comecou`
        if (nova && m.fase === 'mapa') ao.proposta?.(sessao.proposta?.fase ?? null, m.quem | 0);
        return;
      }
      case 'comecar': {
        const fase = sessao.modo === 'campanha' ? m.fase : null;
        const lista = Array.isArray(m.lista) ? m.lista.slice(0, fase ? VAGAS_DA_CAMPANHA : VAGAS) : [];
        if (entrou || !Number.isFinite(m.semente) || (fase !== null && !faseValida(fase)) || !lista.some((o) => o?.id === m.eu) || !lista.every((o) => navioPorId(o?.navio))) return;
        const mundo = criarMundo({
          semente: m.semente, eu: m.eu, modo: fase || m.modo === 'coop' ? 'coop' : 'versus', fase, progresso: fase ? lerProgresso(m.progresso) : undefined,
          duelo: lista.map((o) => ({ id: o.id | 0, nome: limparNome(o.nome), ...(fase ? largadaValida(o) : { navio: o.navio, arma: o.arma }) })),
        });
        // o mapa vai junto: conta de navegador para navegador pode diferir na última casa
        if (ilhasValidas(m.ilhas)) mundo.ilhas.splice(0, mundo.ilhas.length, ...m.ilhas.map(({ x, z, raio, forma }) => ({ x, z, raio, forma })));
        if (fase) posicionar(mundo, m.onde);
        sessao.eu = m.eu;
        sessao.mundo = mundo;
        sessao.fase = fase === 'mapa' ? 'mapa' : 'jogando';
        if (fase) sessao.proposta = null;
        convidado = criarConvidado(mundo, m.eu);
        ao.comecou?.(mundo);
        mudou();
        return;
      }
      case 'r':
        convidado?.receber(m.r);
        return;
      case 'ausente':
        sessao.parada = m.sim ? 'anfitriao-ausente' : '';
        mudou();
    }
  }

  const parar = bater(relogio, (agora, congelado) => {
    if (congelado) visto = agora;
    if (entrou && agora - chegada > RECUSA) cair('sem-caminho');
    else if (agora - visto > (sessao.parada || sessao.fase === 'sala' ? PACIENCIA : SILENCIO)) cair('sumiu');
    else ligacao.enviar({ t: 'bat' });
  });

  Object.assign(sessao, {
    escolherNavio(id, arma) {
      if (sessao.fase !== 'sala' || !navioPorId(id)) return;
      ligacao.enviar({ t: 'navio', navio: id, arma });
    },
    // na sala é só um sinal para o anfitrião; na campanha, os dois prontos começam a fase
    marcar(sim) {
      if (sessao.fase === 'sala' || sessao.fase === 'mapa') ligacao.enviar({ t: 'aposto', sim: !!sim });
    },
    // campanha
    propor(fase) { ligacao.enviar({ t: 'propor', fase }); },
    cancelar() { ligacao.enviar({ t: 'cancelar' }); },
    equipar(largada) { ligacao.enviar({ t: 'equipar', largada }); },
    voltarAoMapa() { ligacao.enviar({ t: 'voltar' }); },
    progredir() {},
    ocupado() {},
    comecar: () => false,
    passo(entrada, dt) {
      const { mundo } = sessao;
      if (encerrada || !mundo || sessao.parada) return;
      const direcional = { x: Math.round(eixo(entrada.x) * 100) / 100, z: Math.round(eixo(entrada.z) * 100) / 100 };
      // 30 vezes por segundo basta
      if (passos++ % 2 === 0 && mundo.estado !== 'fim' && !ligacao.cheia()) {
        ligacao.enviar({ t: 'e', n: ++numero, ...direcional });
        convidado.enviou(numero);
      }
      // retrato torto não pode travar a tela: alguns seguidos encerram a sessão
      try { convidado.passo(direcional, dt); } catch (e) {
        console.warn('rede:', e);
        if (++tortos > 20) cair();
        return;
      }
      if (sessao.fase === 'jogando' && mundo.estado === 'fim') { sessao.fase = 'fim'; mudou(); }
    },
    escolher(indice) {
      if (!sessao.mundo?.opcoes[indice]) return false;
      ligacao.enviar({ t: 'escolher', lote: convidado.escolheu(), i: indice });
      return true;
    },
    // as cartas novas chegam com o próximo retrato, junto do evento 'cartas' ou 'bau'
    trocar() {
      if (!sessao.mundo?.opcoes.length || sessao.mundo.trocas <= 0) return false;
      ligacao.enviar({ t: 'trocar', lote: convidado.lote });
      return true;
    },
    // só o pedido: quem decide é o anfitrião
    furia() {
      if (encerrada || sessao.fase !== 'jogando' || !(sessao.mundo?.jogador.furia.carga >= 1)) return false;
      ligacao.enviar({ t: 'furia' });
      return true;
    },
    // a tela chama isto a cada toque: só vai quando muda
    ausente(sim) {
      if (encerrada || escondido === !!sim) return;
      escondido = !!sim;
      ligacao.enviar({ t: 'ausente', sim: escondido });
    },
    novaPartida() {},
    tirar() {},
    sair() {
      if (encerrada) return;
      ligacao.enviar({ t: 'sair' });
      encerrar();
    },
  });

  return new Promise((ok, falha) => {
    entrou = ok;
    recusar = falha;
    ligacao.aoReceber((m) => {
      if (encerrada || !m || typeof m.t !== 'string') return;
      visto = relogio.agora();
      // mensagem torta não derruba o jogo
      try { ouvir(m); } catch (e) { console.warn('rede:', e); }
    });
    ligacao.aoCair(() => cair('sumiu'));
    ligacao.enviar({ t: 'oi', nome: limparNome(nome), ...armado(navio, arma), largada: minha, chave });
  });
}
