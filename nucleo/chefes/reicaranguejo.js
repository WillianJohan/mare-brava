// Rei Caranguejo: anda de lado, martela (e solta uma onda em anel), varre com a garra menor, atira do castelo
// e, abaixo de metade da vida, vira bola dentro do casco até ficar tonto.
import { disparar, empurrarParaFora } from '../comportamentos.js';
import { circulo, faixa, furioso, perto, pressa } from '../chefes.js';
import { INIMIGOS } from '../dados/inimigos.js';
import { VOLTA, angulo, distancia, girar, limitar } from '../geometria.js';
import { criarInimigo, livre } from '../inimigos.js';
import { criarZona } from '../projetil.js';
import { duracaoDoAnel } from './anel.js';

export const REI = {
  martelo: { raio: 7, dano: 28, ate: 30, vao: 1.45, onda: 18 },
  varrida: { comprimento: 18, largura: 14, dano: 26 },
  canhoes: { levas: 3, entre: 0.9, aviso: 1.1, abre: 0.3, alcance: 30, dano: 11 },
  casco: { quiques: 3, mira: 1.15, velocidade: 28, largura: 9.6, dano: 26, resistencia: 0.25, tonto: 3.8, fraco: 1.6 },
};

const mudar = (i, acao, relogio = 0) => { i.acao = acao; i.relogio = relogio; i.aviso = 0; };
const descansar = (i, espera) => { mudar(i, ''); i.espera = espera; i.resistencia = 1; };

// dentro do mapa, para o corpo não parar em cima das minas
function noMar(mundo, x, z) {
  const limite = mundo.config.mapa.raio - 9;
  const d = Math.hypot(x, z);
  return d > limite ? { x: (x * limite) / d, z: (z * limite) / d } : { x, z };
}

function martelar(mundo, i) {
  const j = mundo.jogador;
  const futuro = { x: j.x + j.vx * 0.6, z: j.z + j.vz * 0.6 };
  i.rumo = angulo(i, futuro);
  const longe = Math.min(distancia(i, futuro), 17);
  const x = i.x + Math.cos(i.rumo) * longe;
  const z = i.z + Math.sin(i.rumo) * longe;
  const tempo = furioso(i) ? 1.45 : 1.65;
  circulo(mundo, i, x, z, REI.martelo.raio, REI.martelo.dano, tempo);
  mudar(i, 'martelo');
  i.alvo = { x, z, tempo };
  i.contatoEm = tempo + 0.5;
}

function ondaEmAnel(mundo, i) {
  const { x, z } = i.alvo;
  const { raio, ate, vao, onda } = REI.martelo;
  // o vão abre perto de quem está lá, mas não em cima: é preciso ir até ele
  const rumo = angulo(i.alvo, mundo.jogador) + (mundo.sorte.proximo() < 0.5 ? -1 : 1) * mundo.sorte.entre(0.75, 1.05);
  criarZona(mundo, { tipo: 'anel', dono: 'inimigo', x, z, raio: ate, comprimento: raio, rumo, largura: vao, dano: onda * i.fatorDano, duracao: duracaoDoAnel(raio, ate), fonte: i.tipo, pegos: [] });
}

function varrer(mundo, i) {
  const { comprimento, largura, dano } = REI.varrida;
  const tempo = furioso(i) ? 1.45 : 1.65;
  i.rumo = angulo(i, mundo.jogador);
  faixa(mundo, i, i.x, i.z, i.rumo, comprimento, largura, dano, tempo);
  mudar(i, 'varrida');
  i.alvo = { tempo };
  i.contatoEm = tempo + 0.5;
}

// as linhas no mar mostram por onde as balas passam; não ferem (quem fere é a bala)
function mirarLeva(mundo, i, k) {
  const { abre, alcance, aviso } = REI.canhoes;
  const n = furioso(i) ? 9 : 7;
  // a do meio sai entre os vãos das outras
  const meio = angulo(i, mundo.jogador) + (k === 1 ? abre / 2 : 0);
  const rumos = Array.from({ length: n }, (_, q) => meio + (q - (n - 1) / 2) * abre);
  for (const r of rumos) faixa(mundo, i, i.x, i.z, r, alcance, 0.9, 0, aviso);
  i.rumo = angulo(i, mundo.jogador);
  i.alvo.prontas.push({ em: i.relogio + aviso, rumos });
  i.alvo.feitas++;
}

function atirar(mundo, i) {
  mudar(i, 'canhoes');
  i.alvo = { feitas: 0, prontas: [] };
  mirarLeva(mundo, i, 0);
}

function chamarCaranguejos(mundo, i) {
  if (mundo.inimigos.filter((o) => o.tipo === 'caranguejo' && o.vida > 0).length >= 10) return;
  const inicio = mundo.sorte.entre(0, VOLTA);
  for (let k = 0; k < 4; k++) {
    const x = i.x + Math.cos(inicio + (k * VOLTA) / 4) * (i.raio + 4);
    const z = i.z + Math.sin(inicio + (k * VOLTA) / 4) * (i.raio + 4);
    if (livre(mundo, x, z)) criarInimigo(mundo, 'caranguejo', x, z, { fatorVida: 2.5, fatorDano: i.fatorDano });
  }
}

function encolher(mundo, i) {
  mudar(i, 'casco');
  i.alvo = { quiques: REI.casco.quiques };
  i.resistencia = REI.casco.resistencia;
}

function mirarQuique(mundo, i) {
  empurrarParaFora(mundo, i); // parou numa ilha: sai antes de marcar, para a faixa valer
  const j = mundo.jogador;
  const { largura, dano, mira } = REI.casco;
  const futuro = { x: j.x + j.vx * 0.8, z: j.z + j.vz * 0.8 };
  const rumo = angulo(i, futuro) + mundo.sorte.entre(-0.15, 0.15);
  const longe = limitar(distancia(i, futuro) + 12, 20, 40);
  const fim = noMar(mundo, i.x + Math.cos(rumo) * longe, i.z + Math.sin(rumo) * longe);
  const comprimento = Math.max(1, distancia(i, fim));
  i.rumo = angulo(i, fim);
  faixa(mundo, i, i.x, i.z, i.rumo, comprimento, largura, dano, mira);
  const tempo = comprimento / REI.casco.velocidade;
  mudar(i, 'mirando', mira);
  i.aviso = 1;
  Object.assign(i.alvo, { fim, tempo });
  i.contatoEm = mira + tempo + 0.3;
}

const GOLPES = {
  martelo(mundo, i, dt) {
    const { x, z, tempo } = i.alvo;
    i.relogio += dt;
    i.aviso = Math.min(1, i.relogio / tempo);
    // chega perto enquanto ergue a garra, para ela cair onde o círculo está
    const falta = distancia(i, i.alvo) - i.raio * 1.7;
    i.vel = falta > 0 ? Math.min(falta / Math.max(dt, tempo - i.relogio), 9) : 0;
    const a = Math.atan2(z - i.z, x - i.x);
    i.x += Math.cos(a) * i.vel * dt;
    i.z += Math.sin(a) * i.vel * dt;
    if (i.relogio < tempo) return;
    ondaEmAnel(mundo, i);
    mudar(i, 'batida');
  },
  batida(mundo, i, dt) {
    i.relogio += dt;
    if (i.relogio >= 0.9) descansar(i, furioso(i) ? 2 : 2.4);
  },
  varrida(mundo, i, dt) {
    i.relogio += dt;
    i.aviso = Math.min(1, i.relogio / i.alvo.tempo);
    if (i.relogio >= i.alvo.tempo) mudar(i, 'varrendo');
  },
  varrendo(mundo, i, dt) {
    i.relogio += dt;
    if (i.relogio >= 0.6) descansar(i, 1.8);
  },
  canhoes(mundo, i, dt) {
    const { levas, entre, aviso, alcance, dano } = REI.canhoes;
    i.relogio += dt;
    if (i.alvo.feitas < levas && i.relogio >= i.alvo.feitas * entre) mirarLeva(mundo, i, i.alvo.feitas);
    const proxima = i.alvo.prontas[0];
    i.aviso = proxima ? limitar(1 - (proxima.em - i.relogio) / aviso, 0, 1) : 0;
    if (proxima && i.relogio >= proxima.em) {
      i.alvo.prontas.shift();
      for (const r of proxima.rumos) disparar(mundo, i, r, { velocidade: 10.5, dano, alcance });
    }
    if (i.alvo.feitas >= levas && !i.alvo.prontas.length) descansar(i, 2);
  },
  casco(mundo, i, dt) {
    i.relogio += dt;
    i.aviso = Math.min(1, i.relogio);
    if (i.relogio >= 1) mirarQuique(mundo, i);
  },
  mirando(mundo, i, dt) {
    i.relogio -= dt;
    i.aviso = 1;
    if (i.relogio <= 0) mudar(i, 'investida', i.alvo.tempo);
  },
  investida(mundo, i, dt) {
    const passo = Math.min(dt, i.relogio);
    i.vel = REI.casco.velocidade;
    i.x += Math.cos(i.rumo) * i.vel * passo;
    i.z += Math.sin(i.rumo) * i.vel * passo;
    i.relogio -= dt;
    if (i.relogio > 0) return;
    if (--i.alvo.quiques > 0) { mirarQuique(mundo, i); return; }
    mudar(i, 'tonto', REI.casco.tonto);
    i.resistencia = REI.casco.fraco;
  },
  tonto(mundo, i, dt) {
    i.vel = 0;
    i.relogio -= dt;
    // tonto não machuca quem encosta: é a hora de bater
    i.contatoEm = Math.max(i.contatoEm, 0.5);
    if (i.relogio <= 0) descansar(i, 1.6);
  },
};

export function reicaranguejo(mundo, i, dt, ritmo) {
  const j = mundo.jogador;
  if (GOLPES[i.acao]) {
    if (i.acao !== 'martelo' && i.acao !== 'investida') i.vel = 0;
    GOLPES[i.acao](mundo, i, dt);
    return;
  }
  const d = distancia(i, j);
  // de frente para o navio, andando de lado
  i.rumo = girar(i.rumo, angulo(i, j), INIMIGOS.reicaranguejo.giro * ritmo * dt);
  const desvio = d > 24 ? 0.6 : d < 13 ? 2.2 : Math.PI / 2;
  const para = angulo(i, j) + desvio * i.lado;
  i.vel = INIMIGOS.reicaranguejo.velocidade * pressa(i) * (d > 34 ? 2 : 1) * ritmo;
  i.x += Math.cos(para) * i.vel * dt;
  i.z += Math.sin(para) * i.vel * dt;
  Object.assign(i, noMar(mundo, i.x, i.z));
  i.espera -= dt * ritmo * pressa(i);
  if (i.espera > 0) return;
  // ficou muito para trás: aparece de novo mais perto
  if (d > 60) { Object.assign(i, perto(mundo, j.rumo + (i.lado * Math.PI) / 2, 26)); i.idade = 0; i.espera = 1.5; return; }
  i.lado = -i.lado;
  // a primeira vez que passa da metade, entra no casco logo
  if (furioso(i) && !i.encascou) { i.encascou = true; i.golpe = 0; encolher(mundo, i); return; }
  const golpe = i.golpe++ % 5;
  if (golpe === 4 && furioso(i)) { encolher(mundo, i); return; }
  if (golpe === 4 || golpe === 2) chamarCaranguejos(mundo, i);
  if (d > 30 || golpe === 1 || golpe === 4) atirar(mundo, i);
  else if (golpe === 2 && d < REI.varrida.comprimento + 2) varrer(mundo, i);
  else martelar(mundo, i);
}
