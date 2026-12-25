// A partida: cria o estado e chama cada sistema na ordem. Não conhece tela; deixa em `eventos` o que aconteceu.
import { criarAleatorio } from './aleatorio.js';
import { passoArmas, passoProjeteis, passoZonas } from './armas.js';
import { passoClima } from './clima.js';
import { passoColeta } from './coleta.js';
import { CONFIG } from './config.js';
import { navioPorId } from './dados/navios.js';
import { VOLTA } from './geometria.js';
import { montarGrade } from './grade.js';
import { passoInimigos, passoRoteiro } from './inimigos.js';
import { passoJogador } from './jogador.js';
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

export function criarMundo({ semente = Date.now(), navio = 'andorinha' } = {}) {
  let ultimoId = 0;
  const sorte = criarAleatorio(semente);
  const dados = navioPorId(navio);
  const mundo = {
    config: CONFIG, sorte, novoId: () => ++ultimoId,
    estado: 'jogando', // jogando | escolha | fim
    resultado: null, algoz: '', // resultado: vitoria | naufragio | minas
    tempo: 0, nivel: 1, xp: 0, opcoes: [], origemOpcoes: '', trocas: CONFIG.nivel.trocas, bausPendentes: 0,
    abates: 0, chefesVencidos: 0, danoCausado: 0, perigoMinas: 0,
    jogador: {
      navio, estagio: 1, x: 0, z: 0, rumo: 0, vel: 0, vx: 0, vz: 0, curva: 0, vida: 1, vidaMax: 0,
      invulneravel: 1, vento: 0, lento: 0, passivos: {}, encaixes: [],
    },
    inimigos: [], projeteis: [], zonas: [], coletaveis: [], ilhas: criarIlhas(sorte, CONFIG.mapa),
    clima: { tipo: '', forca: 0 }, ondas: [], tesouro: null, mare: null, // nucleo/clima.js, tesouro.js e mares.js
    roteiro: {}, // memória do roteiro de ondas
    grade: null, eventos: [],
  };
  recalcular(mundo);
  mundo.jogador.vida = mundo.jogador.vidaMax;
  instalar(mundo.jogador.encaixes.find((e) => e.id === dados.inicial[0]), dados.inicial[1]);
  mundo.grade = montarGrade([]);
  return mundo;
}

// entrada: { x, z } de -1 a 1 no plano do mundo (z negativo é "para cima" na tela)
export function passo(mundo, entrada, dt) {
  if (mundo.estado !== 'jogando') return;
  mundo.tempo += dt;
  passoJogador(mundo, entrada, dt);
  if (mundo.estado !== 'jogando') return;
  passoRoteiro(mundo, dt);
  passoInimigos(mundo, dt);
  mundo.grade = montarGrade(mundo.inimigos);
  passoArmas(mundo, dt);
  passoProjeteis(mundo, dt);
  passoZonas(mundo, dt);
  mundo.inimigos = mundo.inimigos.filter((i) => i.vida > 0 && !i.fora);
  if (mundo.estado !== 'jogando') return;
  passoClima(mundo, dt);
  passoTesouro(mundo, dt);
  passoMares(mundo, dt);
  if (mundo.estado !== 'jogando') return;
  passoColeta(mundo, dt);
  passoProgresso(mundo);
}
