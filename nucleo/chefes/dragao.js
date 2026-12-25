// O Dragão do Vulcão: passa rasante soprando fogo numa faixa marcada, pousa e abana as asas empurrando o navio
// (é a hora de bater) e faz chover brasas. Abaixo de metade da vida apressa e junta dois golpes.
import { furioso, perto, pressa } from '../chefes.js';
import { INIMIGOS } from '../dados/inimigos.js';
import { cadaNavio } from '../frota.js';
import { VOLTA, angulo, distancia, girar, limitar } from '../geometria.js';
import { livre } from '../inimigos.js';
import { criarZona } from '../projetil.js';

export const DRAGAO = {
  rasante: { mira: 1.6, largura: 9, dano: 28, voo: 1 },
  asas: { desce: 1, dura: 4.4, empurra: 24, alcance: 26, fraco: 1.4, sobe: 0.7 },
  brasas: { rugido: 1.1, quantas: 9, raio: 4, dano: 22, aviso: 1.6, cada: 0.16 },
  cansado: 1.6,
  furia: 1.5,
};

const mudar = (i, acao) => { i.acao = acao; i.relogio = 0; i.aviso = 0; i.salto = 0; };
const descansar = (i, espera) => { mudar(i, ''); i.espera = espera; i.resistencia = 1; };

function noMar(mundo, x, z, folga = 10) {
  const limite = mundo.config.mapa.raio - folga;
  const d = Math.hypot(x, z);
  return d > limite ? { x: (x * limite) / d, z: (z * limite) / d } : { x, z };
}

// a faixa do sopro: queima no meio do voo, quando ele está passando
function mirarRasante(mundo, i, mira) {
  const j = mundo.jogador;
  const futuro = { x: j.x + j.vx * 0.7, z: j.z + j.vz * 0.7 };
  i.rumo = angulo(i, futuro);
  const longe = limitar(distancia(i, futuro) + 16, 24, 46);
  const para = noMar(mundo, i.x + Math.cos(i.rumo) * longe, i.z + Math.sin(i.rumo) * longe);
  const comprimento = Math.max(8, distancia(i, para));
  i.rumo = angulo(i, para);
  const { largura, dano, voo } = DRAGAO.rasante;
  criarZona(mundo, {
    tipo: 'aviso', dono: 'inimigo', forma: 'faixa', x: (i.x + para.x) / 2, z: (i.z + para.z) / 2, rumo: i.rumo, comprimento, largura, raio: largura / 2,
    dano: dano * i.fatorDano, duracao: mira + voo / 2, elemento: 'fogo', fonte: i.tipo,
  });
  const voltas = i.alvo?.voltas ?? 0;
  mudar(i, 'mirando');
  i.alvo = { mira, de: { x: i.x, z: i.z }, para, voltas, chama: 0 };
  i.contatoEm = mira + voo + 0.4;
}

// brasas: a primeira em cima de onde o navio vai, as outras em volta, com vão entre elas
function chover(mundo, i, quantas, espera = 0) {
  const j = mundo.jogador;
  const { raio, dano, aviso, cada } = DRAGAO.brasas;
  const feitos = [];
  for (let k = 0; feitos.length < quantas && k < 80; k++) {
    const a = mundo.sorte.entre(0, VOLTA);
    const r = k ? mundo.sorte.entre(5, 18) : 0;
    const p = { x: j.x + j.vx + Math.cos(a) * r, z: j.z + j.vz + Math.sin(a) * r };
    if (feitos.every((o) => Math.hypot(o.x - p.x, o.z - p.z) > 9)) feitos.push(p);
  }
  feitos.forEach((p, k) => (mundo.roteiro.agenda ??= []).push({
    em: mundo.tempo + espera + k * cada, presa: j,
    fazer: () => {
      if (i.vida <= 0) return;
      criarZona(mundo, { tipo: 'aviso', dono: 'inimigo', ...p, raio, dano: dano * i.fatorDano, duracao: aviso, elemento: 'fogo', fonte: i.tipo });
      criarZona(mundo, { tipo: 'bola', dono: 'inimigo', ...p, raio: 0.1, duracao: aviso, comprimento: 0, fonte: i.tipo });
    },
  }));
}

function pousar(mundo, i) {
  mudar(i, 'pousando');
  const { desce } = DRAGAO.asas;
  criarZona(mundo, { tipo: 'aviso', dono: 'inimigo', x: i.x, z: i.z, raio: i.raio + 2, dano: 18 * i.fatorDano, duracao: desce, fonte: i.tipo });
}

// o vento das asas empurra para longe (sem jogar ninguém nas minas)
function abanar(mundo, i, dt) {
  const { empurra, alcance } = DRAGAO.asas;
  const batida = 0.65 + 0.35 * Math.sin(i.relogio * 8);
  cadaNavio(mundo, (j) => {
    const d = distancia(i, j) || 1;
    if (d > alcance) return;
    const forca = empurra * batida * dt * Math.min(1, (alcance - d) / 8);
    let px = ((j.x - i.x) / d) * forca;
    let pz = ((j.z - i.z) / d) * forca;
    const { raio, avisoMinas } = mundo.config.mapa;
    const longe = Math.hypot(j.x, j.z);
    if (longe + j.largura / 2 > raio - avisoMinas - 2) {
      const fora = (px * j.x + pz * j.z) / longe;
      if (fora > 0) { px -= (j.x / longe) * fora; pz -= (j.z / longe) * fora; }
    }
    j.vx += px;
    j.vz += pz;
  });
}

const GOLPES = {
  mirando(mundo, i, dt) {
    i.relogio += dt;
    i.aviso = Math.min(1, i.relogio / i.alvo.mira);
    if (i.relogio < i.alvo.mira) return;
    const { voltas, de, para, mira } = i.alvo;
    mudar(i, 'rasante');
    i.alvo = { voltas, de, para, mira, chama: 0 };
  },
  rasante(mundo, i, dt) {
    const { voo } = DRAGAO.rasante;
    const { de, para } = i.alvo;
    i.relogio += dt;
    i.salto = Math.min(1, i.relogio / voo);
    i.x = de.x + (para.x - de.x) * i.salto;
    i.z = de.z + (para.z - de.z) * i.salto;
    i.vel = distancia(de, para) / voo;
    if (i.relogio >= i.alvo.chama) {
      i.alvo.chama += 0.09;
      mundo.eventos.push({ tipo: 'chama', x: i.x + Math.cos(i.rumo) * i.raio * 1.3, z: i.z + Math.sin(i.rumo) * i.raio * 1.3, rumo: i.rumo, alcance: 11, arco: 1.1, evoluido: false });
    }
    if (i.salto < 1) return;
    if (i.alvo.voltas > 0) { i.alvo.voltas--; mirarRasante(mundo, i, 1.15); return; }
    mudar(i, 'cansado');
  },
  cansado(mundo, i, dt) {
    i.vel = 0;
    i.relogio += dt;
    i.contatoEm = Math.max(i.contatoEm, 0.3);
    if (i.relogio >= DRAGAO.cansado) descansar(i, furioso(i) ? 1.2 : 1.8);
  },
  pousando(mundo, i, dt) {
    i.relogio += dt;
    i.aviso = Math.min(1, i.relogio / DRAGAO.asas.desce);
    if (i.relogio < DRAGAO.asas.desce) return;
    mudar(i, 'batendo');
    i.resistencia = DRAGAO.asas.fraco;
    // furioso, abana e faz chover ao mesmo tempo
    if (furioso(i)) chover(mundo, i, 6, 0.9);
  },
  batendo(mundo, i, dt) {
    i.vel = 0;
    i.relogio += dt;
    i.contatoEm = Math.max(i.contatoEm, 0.3);
    i.rumo = girar(i.rumo, angulo(i, mundo.jogador), 1.2 * dt);
    abanar(mundo, i, dt);
    if (i.relogio >= DRAGAO.asas.dura) { mudar(i, 'decolando'); i.resistencia = 1; }
  },
  decolando(mundo, i, dt) {
    i.relogio += dt;
    if (i.relogio >= DRAGAO.asas.sobe) descansar(i, 1.2);
  },
  rugindo(mundo, i, dt) {
    i.vel = 0;
    i.relogio += dt;
    i.aviso = Math.min(1, i.relogio / DRAGAO.brasas.rugido);
    if (i.relogio < DRAGAO.brasas.rugido) return;
    chover(mundo, i, DRAGAO.brasas.quantas + (furioso(i) ? 4 : 0));
    mudar(i, 'brasas');
  },
  brasas(mundo, i, dt) {
    i.vel = 0;
    i.relogio += dt;
    if (i.relogio >= 2.6) descansar(i, furioso(i) ? 1 : 1.6);
  },
  furia(mundo, i, dt) {
    i.vel = 0;
    i.relogio += dt;
    i.aviso = Math.min(1, i.relogio / DRAGAO.furia);
    if (i.relogio >= DRAGAO.furia) descansar(i, 0.4);
  },
};

export function dragao(mundo, i, dt, ritmo) {
  if (GOLPES[i.acao]) { GOLPES[i.acao](mundo, i, dt); return; }
  const j = mundo.jogador;
  const d = distancia(i, j);
  i.rumo = girar(i.rumo, angulo(i, j), INIMIGOS.dragao.giro * ritmo * dt);
  const desvio = d > 22 ? 0.3 : d < 13 ? 2.3 : Math.PI / 2;
  const para = angulo(i, j) + desvio * i.lado;
  i.vel = INIMIGOS.dragao.velocidade * pressa(i) * (d > 32 ? 2 : 1) * ritmo;
  i.x += Math.cos(para) * i.vel * dt;
  i.z += Math.sin(para) * i.vel * dt;
  Object.assign(i, noMar(mundo, i.x, i.z));
  i.espera -= dt * ritmo * pressa(i);
  if (i.espera > 0) return;
  if (d > 55) { Object.assign(i, perto(mundo, j.rumo + (i.lado * Math.PI) / 2, 24)); i.idade = 0; i.espera = 1.5; return; }
  i.lado = -i.lado;
  if (furioso(i) && !i.enfurecido) { i.enfurecido = true; i.golpe = 0; mudar(i, 'furia'); return; }
  const golpe = i.golpe++ % 3;
  if (golpe === 0) { i.alvo = { voltas: furioso(i) ? 1 : 0 }; mirarRasante(mundo, i, DRAGAO.rasante.mira); }
  else if (golpe === 1) {
    // pousa em água livre, para o corpo não parar em cima de ilha
    if (!livre(mundo, i.x, i.z, i.raio)) Object.assign(i, perto(mundo, mundo.sorte.entre(0, VOLTA), 16));
    pousar(mundo, i);
  } else mudar(i, 'rugindo');
}
