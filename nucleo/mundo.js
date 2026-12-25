// A partida: cria o estado e chama cada sistema na ordem. Não conhece tela; deixa em `eventos` o que aconteceu.
import { ROTEIRO } from './dados/roteiro.js';
import { criarAleatorio } from './aleatorio.js';
import { passoArmas, passoProjeteis, passoZonas } from './armas.js';
import { passoClima } from './clima.js';
import { passoColeta } from './coleta.js';
import { anotarConquistas } from './campanha/cartas.js';
import { abrirFase, configDaFase, fecharPasso, marDaFase, passoFase } from './campanha/fase.js';
import { CONFIG } from './config.js';
import { armaValida, navioPorId, vagaDaArma } from './dados/navios.js';
import { COOP, DUELO, configDoDuelo, criarAlvo, encerrar, escolhendo, esperarEscolhas, lemeDe, passoDuelo } from './duelo.js';
import { cadaNavio } from './frota.js';
import { criarFuria, passoFurias } from './furias.js';
import { VOLTA } from './geometria.js';
import { montarGrade } from './grade.js';
import { passoInimigos, passoRoteiro } from './inimigos.js';
import { passoJogador } from './jogador.js';
import { passoPoderes } from './poderes.js';
import { passoMares } from './mares.js';
import { passoTesouro } from './tesouro.js';
import { instalar, passoProgresso, recalcular } from './progresso.js';

function criarIlhas(sorte, { raio, ilhas, livreNoCentro, avisoMinas }) {
  const saida = [];
  for (let tentativa = 0; saida.length < ilhas && tentativa < 400; tentativa++) {
    const a = sorte.entre(0, VOLTA);
    const d = sorte.entre(livreNoCentro, raio - avisoMinas - 12);
    const nova = { x: Math.cos(a) * d, z: Math.sin(a) * d, raio: sorte.entre(3.5, 8), forma: sorte.inteiro(1000) };
    // espaço para o maior navio passar entre duas ilhas
    if (saida.every((i) => Math.hypot(i.x - nova.x, i.z - nova.z) > i.raio + nova.raio + 14)) saida.push(nova);
  }
  return saida;
}

// o que é de cada navio; `mundo.xp`, `mundo.nivel`... são atalhos para os do navio da vez
const DO_NAVIO = ['nivel', 'xp', 'opcoes', 'origemOpcoes', 'trocas', 'bausPendentes', 'abates', 'danoCausado', 'perigoMinas', 'algoz'];
const ATALHOS = Object.fromEntries(DO_NAVIO.map((campo) => [campo, {
  enumerable: true, get() { return this.jogador[campo]; }, set(valor) { this.jogador[campo] = valor; },
}]));

function criarNavio({ id = 1, nome = '', navio, arma, montagem = null }, x = 0, z = 0) {
  const j = {
    id, nome, navio, arma: armaValida(navioPorId(navio), arma), estagio: 1,
    // campanha: módulos, tripulação e relíquia com que zarpou (nucleo/campanha/progresso.js, largada); furiaDe: de que navio é a Fúria
    montagem, furiaDe: montagem ? montagem.furia : navio,
    x, z, rumo: x || z ? Math.atan2(-z, -x) : 0, vel: 0, vx: 0, vz: 0, curva: 0, vida: 1, vidaMax: 0,
    invulneravel: 1, vento: 0, lento: 0, poderes: {}, pod: {}, azar: { raro: 0, epico: 0 }, encaixes: [],
    nivel: 1, xp: 0, opcoes: [], origemOpcoes: '', trocas: CONFIG.nivel.trocas, bausPendentes: 0, abates: 0, danoCausado: 0, perigoMinas: 0, algoz: '',
    // só no duelo: segundos até voltar ao mar, de proteção, para escolher a carta e até poder abrir outra; quantos rivais afundou
    vidas: 1, afundado: 0, protegido: 0, prazo: 0, folga: 0, afundou: 0, quedas: 0, saiu: false, agressor: null, entrada: { x: 0, z: 0 },
  };
  j.alvo = criarAlvo(j);
  j.furia = criarFuria();
  return j;
}

// fase: null (sobrevivência), o id de uma fase da campanha ou 'mapa' (o tabuleiro); progresso: { id da fase vencida: estrelas }
// duelo: null ou [{ id (1..4), nome, navio, arma }]; `eu` é o id de quem joga neste aparelho
export function criarMundo({ semente = Date.now(), navio = 'andorinha', arma = '', duelo = null, modo = 'versus', eu = 1, fase = null, montagem = null, progresso = {} } = {}) {
  let ultimoId = 0;
  const sorte = criarAleatorio(semente);
  const config = fase ? configDaFase(fase) : duelo ? configDoDuelo(modo) : CONFIG;
  const jogadores = duelo ? duelo.map((d, k) => {
    const a = (k * VOLTA) / duelo.length;
    const longe = modo === 'coop' ? COOP.largada : DUELO.raio * DUELO.largada;
    return criarNavio(d, Math.cos(a) * longe, Math.sin(a) * longe);
  }) : [criarNavio({ navio, arma, montagem })];
  const mundo = {
    config, mar: fase ? marDaFase(fase, !!duelo) : ROTEIRO, sorte, novoId: () => ++ultimoId,
    estado: 'jogando', // jogando | escolha | fim
    resultado: null, // vitoria | naufragio | minas | duelo
    tempo: 0, chefesVencidos: 0,
    duelo: duelo && { modo, vez: 0, vencedor: 0 },
    jogadores, jogador: jogadores.find((j) => j.id === eu) ?? jogadores[0], eu, conquistas: {}, // conquistas: { modulo: maior nível } deste aparelho
    inimigos: [], projeteis: [], zonas: [], coletaveis: [], ilhas: criarIlhas(sorte, config.mapa),
    clima: { tipo: '', forca: 0 }, ondas: [], tesouro: null, mare: null, // nucleo/clima.js, tesouro.js e mares.js
    fase: null, objetivo: null, missoes: [], moedas: 0, feito: 0, perigos: [], vencida: 0, // nucleo/campanha/fase.js
    roteiro: {}, // memória do roteiro de ondas
    grade: null, eventos: [],
  };
  Object.defineProperties(mundo, ATALHOS);
  for (const j of jogadores) {
    recalcular(mundo, j);
    j.vida = j.vidaMax;
    if (j.montagem) {
      for (const [vaga, m] of Object.entries(j.montagem.modulos)) {
        const encaixe = j.encaixes.find((e) => e.id === vaga);
        instalar(encaixe, m.id);
        encaixe.modulo.nivel = m.nivel;
      }
    } else instalar(j.encaixes.find((e) => e.id === vagaDaArma(navioPorId(j.navio), j.arma)), j.arma);
    if (duelo) Object.assign(j, { vidas: DUELO.vidas, protegido: DUELO.protecao });
  }
  mundo.grade = montarGrade([]);
  if (fase) abrirFase(mundo, fase, progresso);
  for (const j of jogadores) anotarConquistas(mundo, j);
  return mundo;
}

// entrada: { x, z } de -1 a 1 no plano do mundo (z negativo é "para cima" na tela)
export function passo(mundo, entrada, dt) {
  if (mundo.estado !== 'jogando') return;
  const eu = mundo.jogador;
  eu.entrada = entrada;
  const parados = escolhendo(mundo);
  if (parados.length) return esperarEscolhas(mundo, parados, dt);
  andar(mundo, dt);
  if (mundo.duelo) encerrar(mundo); // depois de tudo, para dois que afundam juntos empatarem
  mundo.jogador = eu; // os sistemas trocam de navio pelo caminho
}

function andar(mundo, dt) {
  mundo.tempo += dt;
  if (mundo.duelo) passoDuelo(mundo, dt);
  else mundo.jogador.protegido = Math.max(0, mundo.jogador.protegido - dt);
  cadaNavio(mundo, (j) => passoJogador(mundo, lemeDe(j, j.entrada), dt));
  if (mundo.estado !== 'jogando') return;
  if (mundo.fase) passoFase(mundo, dt);
  if (mundo.estado !== 'jogando' || mundo.fase?.id === 'mapa' || mundo.vencida) return;
  passoRoteiro(mundo, dt);
  passoInimigos(mundo, dt);
  mundo.grade = montarGrade(mundo.inimigos);
  cadaNavio(mundo, () => passoArmas(mundo, dt));
  cadaNavio(mundo, () => passoPoderes(mundo, dt));
  passoFurias(mundo, dt);
  passoProjeteis(mundo, dt);
  passoZonas(mundo, dt);
  mundo.inimigos = mundo.inimigos.filter((i) => i.vida > 0 && !i.fora);
  if (mundo.estado !== 'jogando') return;
  // nas fases não há marés nem ilha do tesouro, e o clima é fixo
  if (!mundo.fase) {
    passoClima(mundo, dt);
    passoTesouro(mundo, dt);
    passoMares(mundo, dt);
  }
  if (mundo.estado !== 'jogando') return;
  for (const c of mundo.coletaveis) c.idade += dt;
  cadaNavio(mundo, () => passoColeta(mundo, dt));
  if (mundo.fase) fecharPasso(mundo, dt);
  if (!mundo.vencida) cadaNavio(mundo, () => passoProgresso(mundo));
}
