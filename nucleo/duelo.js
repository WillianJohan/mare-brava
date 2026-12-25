// Partidas com amigos. Versus: vidas, dano entre navios e o anel de minas que se fecha. Coop: todos contra o mar.
import { CONFIG } from './config.js';
import { soltar } from './coleta.js';
import { VOLTA, limitar } from './geometria.js';
import { comNavio, navioDe, vivos } from './frota.js';
import { carregarPorDano } from './furias.js';
import { antesDeSofrer, aoSofrer, danoExtra, vezesDoCritico } from './poderes.js';
import { escolherOpcao, maisRara, xpParaSubir } from './progresso.js';

export const DUELO = {
  raio: 160, ilhas: 9, largada: 0.42, // onde cada um começa, em parte do raio
  vidas: 3, retorno: 4, protecao: 3, // segundos fora do mar e protegido ao voltar
  fator: 0.18, crescimento: 60, // parte do dano que passa para outro navio; depois do anel fechar, dobra a cada tanto
  encolhe: [300, 450], raioFinal: 36,
  credito: 6, // segundos em que o último a acertar leva o afundamento
  chefes: [{ t: 240, vida: 2600, dano: 1 }, { t: 360, vida: 4000, dano: 1.05 }], // quem vem é sorteado
};

export const COOP = {
  largada: 9, retorno: 10, maisPorQueda: 4, retornoMaximo: 30, // perto uns dos outros; segundos no fundo
  xpPorAmigo: 0.1, // com n navios vêm mais bichos: cada um leva (1 + 0.1 (n - 1)) / n de cada pérola
  vidaPorAmigo: 0.9, vidaDoComum: 0.4, danoPorAmigo: 0.1, // o quanto chefes e elites, os comuns e os golpes engrossam
};
export const emCoop = (mundo) => mundo.duelo?.modo === 'coop';
const amigos = (mundo) => mundo.jogadores.filter((j) => !j.saiu).length;
export const engrossar = (mundo, quanto) => (emCoop(mundo) ? 1 + COOP[quanto] * (amigos(mundo) - 1) : 1);

// o que um navio colhe vale para o time: `receber` roda para cada um, com a parte dele
export function repartirColheita(mundo, receber) {
  if (!emCoop(mundo)) { receber(1); return; }
  const n = amigos(mundo);
  const eu = mundo.jogador;
  for (const j of mundo.jogadores) {
    if (j.saiu) continue;
    mundo.jogador = j;
    receber((1 + COOP.xpPorAmigo * (n - 1)) / n);
  }
  mundo.jogador = eu;
}

// escolhendo carta não dá para pilotar: o navio para, ou se afasta sozinho das minas
const PARADO = { x: 0, z: 0 };
export function lemeDe(j, entrada) {
  if (!j.opcoes.length) return entrada;
  if (!(j.perigoMinas > 0)) return PARADO;
  const d = Math.hypot(j.x, j.z) || 1;
  return { x: -j.x / d, z: -j.z / d };
}

// cada duelo tem a sua configuração: o raio do mapa muda durante a partida
export const configDoDuelo = (modo) => (modo === 'coop' ? CONFIG : { ...CONFIG, mapa: { ...CONFIG.mapa, raio: DUELO.raio, ilhas: DUELO.ilhas } });

// o navio visto pelas armas dos outros: um alvo como qualquer inimigo
export const criarAlvo = (j) => ({
  id: -j.id, tipo: 'navio', navio: j, chefe: false, elite: false, intangivel: false, fora: false, ex: 0, ez: 0, gelo: 0, submerso: 0,
  lento: 0, get rumo() { return j.rumo; }, get vel() { return j.vel; },
  get x() { return j.x; }, get z() { return j.z; }, get raio() { return j.raio; }, get vida() { return j.vida; }, get vidaMax() { return j.vidaMax; },
});

const protegido = (j) => j.afundado > 0 || j.protegido > 0;

// quem está protegido não apanha e também não acerta ninguém
export function rivaisEm(mundo, x, z, raio) {
  const eu = mundo.jogador;
  if (emCoop(mundo) || protegido(eu)) return [];
  return mundo.jogadores.filter((j) => j !== eu && !protegido(j) && Math.hypot(j.x - x, j.z - z) <= raio + j.raio).map((j) => j.alvo);
}

export function ferirNavio(mundo, j, dano, { empurrao = 0, de, elemento, lentidao, silencioso } = {}) {
  const autor = mundo.jogador;
  // dentro do tufão não se toca
  if (j === autor || protegido(j) || mundo.estado !== 'jogando' || (j.furia.t >= 0 && j.furiaDe === 'andorinha')) return;
  const critico = mundo.sorte.proximo() < autor.atributos.critico;
  const tarde = Math.max(0, mundo.tempo - DUELO.encolhe[1]) / DUELO.crescimento;
  let final = dano * danoExtra(autor) * (critico ? vezesDoCritico(autor) : 1) * DUELO.fator * (1 + tarde) * (10 / (10 + j.armadura));
  // golpe miúdo (fogo, chumbinho) não gasta a bolha nem a esquiva
  final = comNavio(mundo, j, () => antesDeSofrer(mundo, final, silencioso || final < 2));
  if (final <= 0) return;
  j.vida -= final;
  j.agressor = { id: autor.id, em: mundo.tempo };
  autor.danoCausado += final;
  if (elemento === 'gelo' || lentidao) j.lento = Math.max(j.lento, 0.5);
  if (empurrao && de) {
    const origem = empurrao < 0 ? autor : de;
    const d = Math.hypot(j.x - origem.x, j.z - origem.z) || 1;
    const forca = limitar(empurrao * 0.35, -5, 5);
    j.vx += ((j.x - origem.x) / d) * forca;
    j.vz += ((j.z - origem.z) / d) * forca;
  }
  if (!silencioso) mundo.eventos.push({ tipo: 'acerto', x: j.x, z: j.z, dano: final, critico, inimigo: 'navio', alvo: j.id, quem: autor.id });
  mundo.eventos.push({ tipo: 'dano-jogador', dano: final, x: j.x, z: j.z, fonte: 'navio', quem: j.id });
  comNavio(mundo, j, () => { aoSofrer(mundo, final); carregarPorDano(mundo, final); });
  if (j.vida <= 0) comNavio(mundo, j, () => afundar(mundo, 'navio'));
}

// o navio da vez vai ao fundo; quem decide se acabou é `encerrar`, no fim do passo
export function afundar(mundo, motivo) {
  const j = mundo.jogador;
  if (j.afundado > 0) return;
  const { agressor } = j;
  const por = agressor && mundo.tempo - agressor.em <= DUELO.credito ? agressor.id : 0;
  j.vida = 0;
  j.vel = j.vx = j.vz = j.perigoMinas = 0;
  j.agressor = null;
  j.pod.ralo = null;
  j.furia.t = -1;
  j.quedas++;
  if (emCoop(mundo)) j.afundado = Math.min(COOP.retornoMaximo, COOP.retorno + COOP.maisPorQueda * (j.quedas - 1));
  else {
    j.vidas--;
    j.afundado = j.vidas > 0 ? DUELO.retorno : Infinity;
    // a carga que boia vale um nível de quem afundou
    const total = xpParaSubir(mundo.config, j.nivel);
    for (let k = 0; k < 8; k++) soltar(mundo, 'xp', j.x + mundo.sorte.entre(-4, 4), j.z + mundo.sorte.entre(-4, 4), total / 8);
  }
  if (por) navioDe(mundo, por).afundou++;
  mundo.eventos.push({ tipo: 'afundou', x: j.x, z: j.z, quem: j.id, por, motivo, vidas: j.vidas });
}

function acabar(mundo, resultado, vencedor = 0) {
  mundo.estado = 'fim';
  mundo.resultado = resultado;
  mundo.duelo.vencedor = vencedor;
  mundo.eventos.push({ tipo: 'fim', resultado, vencedor, x: mundo.jogador.x, z: mundo.jogador.z });
}
export const vencerJuntos = (mundo) => acabar(mundo, 'vitoria');

export function encerrar(mundo) {
  if (mundo.estado === 'fim' || mundo.vencida) return; // fase vencida não vira naufrágio na comemoração
  if (emCoop(mundo)) {
    if (!vivos(mundo).length) acabar(mundo, 'naufragio');
    return;
  }
  const restam = mundo.jogadores.filter((j) => j.vidas > 0);
  if (restam.length <= 1) acabar(mundo, 'duelo', restam[0]?.id);
}

// desistiu ou caiu a ligação
export function abandonar(mundo, id) {
  const j = mundo.jogadores.find((o) => o.id === id);
  if (!j || j.saiu) return;
  Object.assign(j, { saiu: true, vidas: 0, vida: 0, afundado: Infinity, opcoes: [] });
  j.pod.ralo = null;
  mundo.eventos.push({ tipo: 'saiu', quem: id, x: j.x, z: j.z });
  encerrar(mundo);
}

function voltar(mundo, j) {
  const coop = emCoop(mundo);
  const [amigo] = coop ? vivos(mundo) : [];
  const limite = mundo.config.mapa.raio - mundo.config.mapa.avisoMinas * 0.5;
  let melhor = { x: 0, z: 0 };
  let folga = -Infinity;
  for (let k = 0; k < 16; k++) {
    const a = mundo.sorte.entre(0, VOLTA);
    const d = amigo ? mundo.sorte.entre(8, 16) : Math.sqrt(mundo.sorte.proximo()) * Math.max(6, limite - 8);
    const p = { x: (amigo?.x ?? 0) + Math.cos(a) * d, z: (amigo?.z ?? 0) + Math.sin(a) * d };
    if (Math.hypot(p.x, p.z) > limite) continue;
    if (mundo.ilhas.some((i) => Math.hypot(i.x - p.x, i.z - p.z) < i.raio + 5)) continue;
    // longe dos rivais, mas não do outro lado do mapa; no coop, junto do amigo e longe dos bichos
    const evitar = coop ? mundo.inimigos : vivos(mundo);
    const longe = evitar.reduce((m, o) => Math.min(m, Math.hypot(o.x - p.x, o.z - p.z)), 70);
    if (longe > folga) { folga = longe; melhor = p; }
  }
  Object.assign(j, melhor, { vida: j.vidaMax, afundado: 0, protegido: DUELO.protecao, rumo: Math.atan2(-melhor.z, -melhor.x), vel: 0, vx: 0, vz: 0, lento: 0 });
  mundo.eventos.push({ tipo: 'voltou', x: j.x, z: j.z, quem: j.id });
}

function fecharAnel(mundo) {
  const [de, ate] = DUELO.encolhe;
  const parte = limitar((mundo.tempo - de) / (ate - de), 0, 1);
  mundo.config.mapa.raio = DUELO.raio + (DUELO.raioFinal - DUELO.raio) * parte;
  // com o mar apertado a faixa de aviso também aperta
  mundo.config.mapa.avisoMinas = CONFIG.mapa.avisoMinas * (1 - parte * 0.65);
}

// quem está com as cartas abertas; enquanto houver alguém, o mar fica parado para todos
export const escolhendo = (mundo) => (mundo.duelo && mundo.estado === 'jogando' ? mundo.jogadores.filter((j) => j.opcoes.length && !j.saiu && j.afundado < Infinity) : []);

// só o relógio das cartas anda; quem caiu da sala não segura os outros
export function esperarEscolhas(mundo, lista, dt) {
  for (const j of lista) if (j.ausente || (j.prazo -= dt) <= 0) comNavio(mundo, j, () => escolherOpcao(mundo, maisRara(j.opcoes)));
}

export function passoDuelo(mundo, dt) {
  if (!emCoop(mundo)) fecharAnel(mundo);
  for (const j of mundo.jogadores) {
    j.protegido = Math.max(0, j.protegido - dt);
    j.folga = Math.max(0, j.folga - dt);
    if (j.afundado > 0 && !j.saiu && j.afundado < Infinity && (j.afundado -= dt) <= 0) voltar(mundo, j);
  }
}
