// Níveis, cartas, encaixes e crescimento do navio.
import { MODULOS, NOME_ENCAIXE, moduloPorId } from './dados/modulos.js';
import { ESCALA_ESTAGIO, VIDA_ESTAGIO, encaixesAte, navioPorId } from './dados/navios.js';
import { PASSIVOS, passivoPorId } from './dados/passivos.js';
import { efeitoDaMare } from './mares.js';
import { calcularAtributos, descreverNivel } from './numeros.js';

// com amigos o mar não para: segundos para escolher (depois vai a primeira carta) e até poder abrir outra
export const PRAZO = 5;
const FOLGA = { coop: 3, versus: 5.5 }; // no versus sobra tempo para o rival acertar entre duas cartas
// subir de nível deixa imortal: o tempo todo da escolha, um respiro depois dela e nunca menos que ESCUDO ao todo
const ESCUDO = 3;
const RESPIRO = 1.5;

export const xpParaSubir = (config, nivel) => Math.round((config.nivel.base + config.nivel.porNivel * (nivel - 1)) * config.nivel.crescimento ** (nivel - 1));

export function ganharXp(mundo, valor) {
  mundo.xp += valor * mundo.jogador.atributos.experiencia * efeitoDaMare(mundo, 'xp');
}

export function abrirBau(mundo) { mundo.bausPendentes++; }

// refaz tudo que depende de passivos e estágio, mantendo a proporção de vida
export function recalcular(mundo, j = mundo.jogador) {
  const navio = navioPorId(j.navio);
  const parte = j.vidaMax ? j.vida / j.vidaMax : 1;
  j.atributos = calcularAtributos(j.passivos);
  j.escala = ESCALA_ESTAGIO[j.estagio - 1];
  j.vidaMax = Math.round(navio.vida * VIDA_ESTAGIO[j.estagio - 1] * j.atributos.vida);
  j.vida = j.vidaMax * parte;
  j.armadura = navio.armadura + j.atributos.armadura;
  j.comprimento = navio.comprimento * j.escala;
  j.largura = navio.largura * j.escala;
  j.raio = (j.comprimento + j.largura) / 4;
  for (const e of encaixesAte(navio, j.estagio)) {
    const local = { x: (e.x * j.comprimento) / 2, z: (e.z * j.largura) / 2 };
    const atual = j.encaixes.find((a) => a.id === e.id);
    if (atual) atual.local = local;
    else j.encaixes.push({ id: e.id, tipo: e.tipo, angulo: e.angulo, ambos: !!e.ambos, local, modulo: null });
  }
}

export const instalar = (encaixe, id) => { encaixe.modulo = { id, nivel: 1, evoluido: false, recarga: 0.3, estado: {} }; };

// chamado ao fim de cada passo: abre no máximo uma escolha por vez
export function passoProgresso(mundo) {
  const { config, jogador: j } = mundo;
  if (mundo.estado !== 'jogando' || j.opcoes.length || j.folga > 0) return;
  if (mundo.bausPendentes > 0) {
    mundo.bausPendentes--;
    oferecer(mundo, 'bau');
    return;
  }
  const precisa = xpParaSubir(config, mundo.nivel);
  if (mundo.xp < precisa) return;
  mundo.xp -= precisa;
  mundo.nivel++;
  mundo.eventos.push({ tipo: 'nivel', nivel: mundo.nivel });
  if (config.estagios[j.estagio - 1] === mundo.nivel) {
    j.estagio++;
    recalcular(mundo);
    j.vida = Math.min(j.vidaMax, j.vida + j.vidaMax * 0.3);
    mundo.eventos.push({ tipo: 'estagio', estagio: j.estagio, x: j.x, z: j.z });
  }
  oferecer(mundo, 'nivel');
}

function oferecer(mundo, origem) {
  mundo.origemOpcoes = origem;
  mundo.opcoes = sortearOpcoes(mundo, origem);
  if (mundo.duelo) {
    const j = mundo.jogador;
    j.prazo = PRAZO;
    j.protegido = Math.max(j.protegido, PRAZO + RESPIRO);
  } else mundo.estado = 'escolha';
  mundo.eventos.push({ tipo: origem === 'bau' ? 'bau' : 'cartas' });
}

function evolucoesProntas(j, maximo) {
  return j.encaixes.filter(({ modulo: m }) => m && !m.evoluido && m.nivel >= maximo && moduloPorId(m.id).evolucao && j.passivos[moduloPorId(m.id).evolucao.passivo])
    .map((e) => {
      const m = moduloPorId(e.modulo.id);
      return { tipo: 'evolucao', id: m.id, encaixe: e.id, nome: m.evolucao.nome, icone: m.icone, rotulo: 'Evolução', texto: m.evolucao.texto };
    });
}

function sortearOpcoes(mundo, origem) {
  const { jogador: j, config, sorte } = mundo;
  const { maximoModulo, maximoPassivo, tiposPassivos, opcoes: quantas } = config.nivel;
  const evolucoes = origem === 'bau' ? evolucoesProntas(j, maximoModulo) : [];
  const melhorias = j.encaixes.filter((e) => e.modulo && e.modulo.nivel < maximoModulo).map((e) => {
    const m = moduloPorId(e.modulo.id);
    return { peso: 3, tipo: 'modulo-nivel', id: m.id, encaixe: e.id, nome: m.nome, icone: m.icone, nivel: e.modulo.nivel + 1, rotulo: NOME_ENCAIXE[m.encaixe], texto: descreverNivel(m.id, e.modulo.nivel + 1) };
  });
  const novos = MODULOS.flatMap((m) => {
    const lugares = j.encaixes.filter((e) => e.tipo === m.encaixe);
    const vagos = lugares.filter((e) => !e.modulo);
    if (!lugares.length) return [];
    // sem vaga, a carta ainda aparece às vezes, como troca
    if (!vagos.length && lugares.some((e) => e.modulo.id === m.id)) return [];
    return [{ peso: vagos.length ? 2.2 : 0.25, tipo: 'modulo-novo', id: m.id, encaixes: (vagos.length ? vagos : lugares).map((e) => e.id), troca: !vagos.length, nome: m.nome, icone: m.icone, nivel: 1, rotulo: NOME_ENCAIXE[m.encaixe], texto: m.texto }];
  });
  const cheio = Object.keys(j.passivos).length >= tiposPassivos;
  const passivos = PASSIVOS.filter((p) => (j.passivos[p.id] ?? 0) < maximoPassivo && (!cheio || j.passivos[p.id])).map((p) => {
    // passivo que destrava a evolução de uma arma instalada aparece mais
    const par = j.encaixes.some((e) => e.modulo && moduloPorId(e.modulo.id).evolucao?.passivo === p.id);
    return { peso: par && !j.passivos[p.id] ? 2.4 : 1.1, tipo: 'passivo', id: p.id, nome: p.nome, icone: p.icone, nivel: (j.passivos[p.id] ?? 0) + 1, rotulo: 'Navio', texto: p.texto };
  });
  const saida = evolucoes.slice(0, quantas);
  const resto = [...melhorias, ...novos, ...passivos];
  while (saida.length < quantas && resto.length) {
    let alvo = sorte.proximo() * resto.reduce((s, o) => s + o.peso, 0);
    let k = 0;
    while (k < resto.length - 1 && (alvo -= resto[k].peso) > 0) k++;
    saida.push(...resto.splice(k, 1));
  }
  if (!saida.length) saida.push({ tipo: 'reparo', id: 'reparo', nome: 'Reparo geral', icone: '🧰', rotulo: 'Navio', texto: 'Recupera 40% da vida.' });
  return saida;
}

const escolhendo = (mundo) => (mundo.duelo ? mundo.estado !== 'fim' && mundo.opcoes.length > 0 : mundo.estado === 'escolha');

export function trocarOpcoes(mundo) {
  if (!escolhendo(mundo) || mundo.trocas <= 0) return false;
  mundo.trocas--;
  mundo.opcoes = sortearOpcoes(mundo, mundo.origemOpcoes);
  return true;
}

// indice em mundo.opcoes; encaixe só importa em módulo novo com mais de um lugar possível
export function escolherOpcao(mundo, indice, encaixeId) {
  const o = escolhendo(mundo) ? mundo.opcoes[indice] : null;
  if (!o) return false;
  const j = mundo.jogador;
  const achar = (id) => j.encaixes.find((e) => e.id === id);
  if (o.tipo === 'modulo-novo') {
    const destino = encaixeId ?? o.encaixes[0];
    if (!o.encaixes.includes(destino)) return false;
    instalar(achar(destino), o.id);
  } else if (o.tipo === 'modulo-nivel') achar(o.encaixe).modulo.nivel++;
  else if (o.tipo === 'evolucao') {
    achar(o.encaixe).modulo.evoluido = true;
    mundo.eventos.push({ tipo: 'evolucao', id: o.id, x: j.x, z: j.z });
  } else if (o.tipo === 'passivo') {
    j.passivos[passivoPorId(o.id).id] = o.nivel;
    recalcular(mundo);
  } else j.vida = Math.min(j.vidaMax, j.vida + j.vidaMax * 0.4);
  mundo.opcoes = [];
  if (mundo.duelo) {
    j.folga = FOLGA[mundo.duelo.modo];
    j.protegido = Math.max(RESPIRO, ESCUDO - (PRAZO - j.prazo));
  } else {
    mundo.estado = 'jogando';
    j.protegido = ESCUDO; // no solo o mar parou durante a leitura: o escudo conta daqui
  }
  return true;
}
