// Níveis, cartas, encaixes e crescimento do navio.
import { curar } from './dano.js';
import { anotarConquistas, cartasDaFase, cartasDeRamo } from './campanha/cartas.js';
import { MODULOS, moduloPorId } from './dados/modulos.js';
import { ESCALA_ESTAGIO, VIDA_ESTAGIO, encaixesAte, navioPorId } from './dados/navios.js';
import { AZAR, PESOS, PESOS_BAU, PODERES, SORTE_DO_PAPAGAIO, poderPorId } from './dados/poderes.js';
import { efeitoDaMare } from './mares.js';
import { calcularAtributos, descreverNiveis } from './numeros.js';

// com amigos o mar para para todos enquanto alguém escolhe: segundos para escolher (depois vai a carta mais rara) e
// segundos de jogo até poder abrir outra, para as paradas não emendarem
export const PRAZO = 10;
const FOLGA = { coop: 3, versus: 5.5 }; // no versus sobra tempo para o rival acertar entre duas cartas
const ESCUDO = 3; // segundos imortal depois de escolher, em todos os modos
const POUCAS_ARMAS = 3; // até aqui, uma das cartas é sempre arma nova

export const xpParaSubir = (config, nivel) => Math.round((config.nivel.base + config.nivel.porNivel * (nivel - 1)) * config.nivel.crescimento ** (nivel - 1));

export function ganharXp(mundo, valor) {
  mundo.xp += valor * mundo.jogador.atributos.experiencia * efeitoDaMare(mundo, 'xp');
}

export function abrirBau(mundo) { mundo.bausPendentes++; }

// refaz tudo que depende de poderes e estágio, mantendo a proporção de vida
export function recalcular(mundo, j = mundo.jogador) {
  const navio = navioPorId(j.navio);
  const parte = j.vidaMax ? j.vida / j.vidaMax : 1;
  j.atributos = calcularAtributos(j.poderes, j.montagem);
  j.escala = ESCALA_ESTAGIO[j.estagio - 1] * j.atributos.escala;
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
  if (j.poderes.papagaio === 4) j.vida = Math.min(j.vidaMax, j.vida + j.vidaMax * 0.2);
  oferecer(mundo, 'nivel');
}

function oferecer(mundo, origem) {
  const opcoes = sortearOpcoes(mundo, origem);
  // navio completo: conserta na hora, sem parar para escolher
  if (!opcoes.length) { curar(mundo, mundo.jogador.vidaMax * 0.4); return; }
  mundo.origemOpcoes = origem;
  mundo.opcoes = opcoes;
  if (mundo.duelo) mundo.jogador.prazo = PRAZO;
  else mundo.estado = 'escolha';
  mundo.eventos.push({ tipo: origem === 'bau' ? 'bau' : 'cartas' });
}

function sortearPeso(sorte, lista, pesoDe) {
  let alvo = sorte.proximo() * lista.reduce((s, o) => s + pesoDe(o), 0);
  let k = 0;
  while (k < lista.length - 1 && (alvo -= pesoDe(lista[k])) > 0) k++;
  return k;
}

// 1 comum, 2 incomum, 3 raro, 4 épico
function sortearRaridade(mundo, origem) {
  const pesos = [...(origem === 'bau' ? PESOS_BAU : PESOS.find((f) => mundo.nivel <= f.ate).p)];
  const sorteExtra = 1 + SORTE_DO_PAPAGAIO[mundo.jogador.poderes.papagaio ?? 0];
  pesos[2] *= sorteExtra;
  pesos[3] *= sorteExtra;
  return sortearPeso(mundo.sorte, pesos, (p) => p) + 1;
}

const podeEvoluir = (m) => !m.evoluido && !!moduloPorId(m.id).evolucao;

// tudo que ainda dá para oferecer; arma nova só quando há lugar vago do tipo dela, e nunca uma repetida
function candidatas(mundo) {
  const { jogador: j, config: { nivel: { maximoModulo, tiposPoderes } } } = mundo;
  const instaladas = j.encaixes.filter((e) => e.modulo);
  const armas = instaladas.filter((e) => e.modulo.nivel < maximoModulo || podeEvoluir(e.modulo))
    .map((e) => ({ tipo: 'modulo-nivel', peso: 3, id: e.modulo.id, encaixe: e.id, modulo: e.modulo }));
  const novas = MODULOS.flatMap((m) => {
    const vago = j.encaixes.find((e) => e.tipo === m.encaixe && !e.modulo);
    if (!vago || instaladas.some((e) => e.modulo.id === m.id)) return [];
    return [{ tipo: 'modulo-novo', peso: instaladas.length < POUCAS_ARMAS ? 1.6 : 1, id: m.id, encaixe: vago.id }];
  });
  const cheio = Object.keys(j.poderes).length >= tiposPoderes;
  const atira = instaladas.some((e) => moduloPorId(e.modulo.id).forma === 'bala');
  const poderes = PODERES.flatMap((p) => {
    const tenho = j.poderes[p.id] ?? 0;
    if (tenho >= 4 || j.poderes[p.fora] || (p.tiro && !atira) || (cheio && !tenho)) return [];
    return [{ tipo: 'poder', peso: tenho ? 1.4 : 0.8, id: p.id, tenho }];
  });
  return [...armas, ...novas, ...poderes];
}

// dá a raridade à carta: no poder ela é o nível; na arma, quantos níveis vêm de uma vez (épica: evolui)
function vestir(c, sorteada) {
  if (c.tipo === 'poder') {
    const raridade = Math.max(sorteada, c.tenho + 1);
    const p = poderPorId(c.id);
    return { tipo: 'poder', id: c.id, raridade, nivel: raridade, antes: c.tenho, nome: p.nome, icone: p.icone, texto: p.t[raridade - 1] };
  }
  const m = moduloPorId(c.id);
  const carta = { tipo: c.tipo, id: c.id, encaixe: c.encaixe, nome: m.nome, icone: m.icone };
  if (c.tipo === 'modulo-novo') return { ...carta, raridade: sorteada, nivel: sorteada, texto: m.texto };
  const { nivel } = c.modulo;
  if (podeEvoluir(c.modulo) && (sorteada === 4 || nivel >= m.niveis.length + 1)) return { ...carta, tipo: 'evolucao', raridade: 4, nome: m.evolucao.nome, texto: m.evolucao.texto };
  const sobe = Math.min(sorteada, m.niveis.length + 1 - nivel);
  return { ...carta, raridade: sobe, nivel: nivel + sobe, antes: nivel, texto: descreverNiveis(m.id, nivel, nivel + sobe) };
}

function sortearOpcoes(mundo, origem) {
  if (mundo.fase) return cartasDaFase(mundo, origem);
  const { jogador: j, config, sorte } = mundo;
  const quantas = config.nivel.opcoes + (j.poderes.papagaio >= 3 ? 1 : 0);
  let resto = candidatas(mundo);
  const saida = [];
  const servir = (c, raridade) => { saida.push(vestir(c, raridade)); resto = resto.filter((o) => o !== c); };

  // arma no nível máximo evolui no baú seguinte, garantido
  const pronta = origem === 'bau' && resto.find((c) => c.tipo === 'modulo-nivel' && c.modulo.nivel >= config.nivel.maximoModulo);
  if (pronta) servir(pronta, 4);
  // muitas escolhas sem carta boa: a próxima vem garantida
  let minimo = 1;
  if (j.azar.epico >= AZAR.epico && mundo.nivel >= AZAR.epicoDesde) minimo = 4;
  else if (j.azar.raro >= AZAR.raro) minimo = 3;
  const tirar = (serve) => {
    const lista = resto.filter(serve);
    if (saida.length >= quantas || !lista.length) return;
    servir(lista[sortearPeso(sorte, lista, (c) => c.peso)], Math.max(sortearRaridade(mundo, origem), saida.length ? 1 : minimo));
  };
  // sempre um poder; depois uma arma, nova enquanto forem poucas
  const poucas = j.encaixes.filter((e) => e.modulo).length < POUCAS_ARMAS;
  tirar((c) => c.tipo === 'poder');
  tirar((c) => (poucas ? c.tipo === 'modulo-novo' : c.tipo !== 'poder'));
  while (saida.length < quantas && resto.length) tirar(() => true);

  const melhor = Math.max(0, ...saida.map((o) => o.raridade));
  j.azar.raro = melhor >= 3 ? 0 : j.azar.raro + 1;
  j.azar.epico = melhor >= 4 ? 0 : j.azar.epico + 1;
  return saida;
}
// a que vale quando o prazo acaba
export const maisRara = (opcoes) => opcoes.reduce((melhor, o, k) => (o.raridade > opcoes[melhor].raridade ? k : melhor), 0);

const escolhendo = (mundo) => (mundo.duelo ? mundo.estado !== 'fim' && mundo.opcoes.length > 0 : mundo.estado === 'escolha');

export function trocarOpcoes(mundo) {
  if (!escolhendo(mundo) || mundo.trocas <= 0 || mundo.origemOpcoes === 'ramo') return false;
  mundo.trocas--;
  mundo.opcoes = sortearOpcoes(mundo, mundo.origemOpcoes);
  return true;
}

// indice em mundo.opcoes; arma nova vai sozinha para o lugar dela (`encaixe` da carta)
export function escolherOpcao(mundo, indice) {
  const o = escolhendo(mundo) ? mundo.opcoes[indice] : null;
  if (!o) return false;
  const j = mundo.jogador;
  // chegou ao 5: antes de subir, os dois caminhos
  if (o.abre) {
    mundo.origemOpcoes = 'ramo';
    mundo.opcoes = cartasDeRamo(mundo, o.encaixe);
    if (mundo.duelo) j.prazo = PRAZO;
    mundo.eventos.push({ tipo: 'cartas', quem: j.id });
    return true;
  }
  if (o.tipo === 'poder') {
    j.poderes[o.id] = o.nivel;
    recalcular(mundo);
  } else {
    const encaixe = j.encaixes.find((e) => e.id === o.encaixe);
    if (o.tipo === 'modulo-novo') instalar(encaixe, o.id);
    if (o.tipo === 'ramo') encaixe.modulo.ramo = o.ramo;
    if (o.tipo === 'evolucao') Object.assign(encaixe.modulo, { nivel: o.nivel ?? mundo.config.nivel.maximoModulo, evoluido: true });
    else encaixe.modulo.nivel = o.nivel;
    if (o.tipo === 'evolucao' || o.tipo === 'ramo') mundo.eventos.push({ tipo: 'evolucao', id: o.id, ramo: o.ramo, nivel: encaixe.modulo.nivel, x: j.x, z: j.z, quem: j.id });
    anotarConquistas(mundo, j);
    mundo.eventos.push({ tipo: 'instalou', id: o.id, encaixe: o.encaixe, nova: o.tipo === 'modulo-novo', x: j.x, z: j.z, quem: j.id });
  }
  mundo.opcoes = [];
  if (mundo.duelo) j.folga = FOLGA[mundo.duelo.modo];
  else mundo.estado = 'jogando';
  j.protegido = Math.max(j.protegido, ESCUDO); // o mar parou durante a leitura: o escudo conta daqui
  return true;
}
