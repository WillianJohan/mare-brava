// Os chefes (o Rei Caranguejo mora em chefes/) e o tentáculo do Kraken. Todo golpe é marcado no mar antes (zona 'aviso', pelo menos 0,9 s)
// e abaixo de metade da vida eles apressam o ritmo. O navio mais lento (8,6) tem que conseguir sair de todos.
import { disparar, navegar } from './comportamentos.js';
import { INIMIGOS } from './dados/inimigos.js';
import { VOLTA, angulo, distancia, girar, limitar } from './geometria.js';
import { criarInimigo, livre, pontoNoAnel } from './inimigos.js';
import { LENTO } from './jogador.js';
import { criarZona } from './projetil.js';

export const furioso = (i) => i.vida < i.vidaMax / 2;
export const pressa = (i) => (furioso(i) ? 1.35 : 1);
const depois = (mundo, segundos, fazer) => (mundo.roteiro.agenda ??= []).push({ em: mundo.tempo + segundos, fazer, presa: mundo.jogador });

export const circulo = (mundo, i, x, z, raio, dano, duracao) => criarZona(mundo, { tipo: 'aviso', dono: 'inimigo', forma: 'circulo', x, z, raio, dano: dano * i.fatorDano, duracao, fonte: i.tipo });
// a faixa sai de (x, z) e segue `comprimento` na direção `rumo`; a zona guarda o centro dela
export const faixa = (mundo, i, x, z, rumo, comprimento, largura, dano, duracao) => criarZona(mundo, {
  tipo: 'aviso', dono: 'inimigo', forma: 'faixa', x: x + (Math.cos(rumo) * comprimento) / 2, z: z + (Math.sin(rumo) * comprimento) / 2,
  rumo, comprimento, largura, raio: largura / 2, dano: dano * i.fatorDano, duracao, fonte: i.tipo,
});

// ponto em volta do jogador, puxado para longe das minas
export function perto(mundo, rumo, distanciaDoJogador) {
  const j = mundo.jogador;
  const limite = mundo.config.mapa.raio - mundo.config.mapa.avisoMinas;
  let x = j.x + Math.cos(rumo) * distanciaDoJogador;
  let z = j.z + Math.sin(rumo) * distanciaDoJogador;
  const d = Math.hypot(x, z);
  if (d > limite) { x *= limite / d; z *= limite / d; }
  return { x, z };
}

// sumir e voltar em outro lugar, com a chegada marcada no mar
function mergulhar(mundo, i, dt, destino, aoVoltar) {
  i.relogio += dt;
  if (i.acao === 'mergulhando') {
    i.submerso = Math.min(1, i.relogio / 0.8);
    i.intangivel = i.submerso > 0.5;
    if (i.relogio >= 1.4) {
      const p = destino();
      i.x = p.x; i.z = p.z; i.ex = i.ez = 0;
      i.rumo = angulo(i, mundo.jogador);
      i.acao = 'submerso'; i.relogio = 0;
      circulo(mundo, i, p.x, p.z, i.raio + 1.5, 20, 1.3);
    }
  } else if (i.acao === 'submerso') {
    i.vel = 0;
    if (i.relogio >= 1.3) { i.acao = 'emergindo'; i.relogio = 0; }
  } else {
    i.submerso = Math.max(0, 1 - i.relogio / 0.6);
    i.intangivel = i.submerso > 0.5;
    if (i.relogio >= 0.6) { i.acao = ''; i.relogio = 0; i.submerso = 0; i.intangivel = false; aoVoltar?.(); }
  }
}

const sumindo = (i) => i.acao === 'mergulhando' || i.acao === 'submerso' || i.acao === 'emergindo';

function cercar(mundo, i) {
  const n = furioso(i) ? 8 : 6;
  const inicio = mundo.sorte.entre(0, VOLTA);
  for (let k = 0; k < n; k++) {
    const p = perto(mundo, inicio + (k / n) * VOLTA, mundo.sorte.entre(14, 17));
    if (!livre(mundo, p.x, p.z)) continue;
    const t = criarInimigo(mundo, 'tentaculo', p.x, p.z, { fatorDano: i.fatorDano });
    t.submerso = 1;
    t.espera = 1 + (k % 3) * 0.8;
  }
}

export function tentaculo(mundo, i, dt, ritmo) {
  i.relogio += dt;
  if (i.relogio > 12 || !mundo.inimigos.some((o) => o.tipo === 'kraken' && o.vida > 0)) { i.fora = true; return; }
  i.submerso = Math.max(0, 1 - i.relogio / 0.8);
  i.rumo = girar(i.rumo, angulo(i, mundo.jogador), dt);
  i.espera -= dt * ritmo;
  i.aviso = Math.max(0, i.aviso > 0 ? i.aviso + dt / 1.2 : 0);
  if (i.aviso >= 1) i.aviso = 0;
  if (i.espera <= 0) {
    i.espera = 3.6;
    if (distancia(i, mundo.jogador) < 20) {
      i.rumo = angulo(i, mundo.jogador);
      faixa(mundo, i, i.x, i.z, i.rumo, 15, 4, 13, 1.2);
      i.aviso = 0.01;
    }
  }
}

export function kraken(mundo, i, dt, ritmo) {
  const j = mundo.jogador;
  if (sumindo(i)) {
    mergulhar(mundo, i, dt, () => perto(mundo, j.rumo + i.lado * 0.8, 22), () => { i.espera = 1.5; });
    return;
  }
  const d = distancia(i, j);
  navegar(mundo, i, angulo(i, j), INIMIGOS.kraken.velocidade * pressa(i) * (d < 9 ? 0.3 : 1), dt, ritmo);
  i.espera -= dt * ritmo * pressa(i);
  if (i.acao === 'cuspindo') {
    i.aviso = Math.min(1, i.aviso + dt / 1.2);
    if (i.aviso >= 1) {
      const n = furioso(i) ? 11 : 8;
      const a = angulo(i, j);
      for (let k = 0; k < n; k++) disparar(mundo, i, a + (k - (n - 1) / 2) * 0.22, { velocidade: 9.5, dano: 11, alcance: 30 });
      i.acao = ''; i.aviso = 0; i.espera = 3;
    }
  } else if (i.espera <= 0) {
    i.golpe++;
    if (i.golpe % 3 === 0 || d > 40) {
      i.acao = 'mergulhando'; i.relogio = 0; i.lado = -i.lado;
      cercar(mundo, i);
    } else {
      i.acao = 'cuspindo';
      circulo(mundo, i, i.x, i.z, i.raio + 1.5, 18, 1.2);
    }
  }
}

// cinco balas lado a lado, pela faixa marcada
function salva(mundo, i) {
  const rumo = angulo(i, mundo.jogador);
  const { x, z } = i; // ele segue andando: as balas saem de onde a faixa foi marcada
  faixa(mundo, i, x, z, rumo, 34, 8, 14, 1.8);
  depois(mundo, 1.8, () => {
    if (i.vida <= 0) return;
    for (let k = -2; k <= 2; k++) {
      const lado = { ...i, x: x - Math.sin(rumo) * k * 1.7, z: z + Math.cos(rumo) * k * 1.7 };
      disparar(mundo, lado, rumo, { velocidade: 15, dano: 10, alcance: 34 });
    }
  });
}

export function holandes(mundo, i, dt, ritmo) {
  const j = mundo.jogador;
  if (sumindo(i)) {
    mergulhar(mundo, i, dt, () => perto(mundo, j.rumo + (i.lado * Math.PI) / 2, 19), () => { i.espera = 0.3; });
    return;
  }
  const d = distancia(i, j);
  const desvio = d > 26 ? 0 : d < 14 ? 2.4 : Math.PI / 2;
  navegar(mundo, i, angulo(i, j) + desvio * i.lado, INIMIGOS.holandes.velocidade * pressa(i), dt, ritmo);
  i.espera -= dt * ritmo * pressa(i);
  i.aviso = Math.max(0, i.aviso - dt);
  if (i.espera > 0) return;
  i.golpe++;
  if (i.golpe % 3 === 0 || d > 45) {
    i.acao = 'mergulhando'; i.relogio = 0; i.lado = -i.lado; i.aviso = 0;
    if (i.golpe % 6 === 0 && mundo.inimigos.filter((o) => o.tipo === 'bote').length < 8) {
      for (let k = -1; k <= 1; k++) {
        const x = i.x + k * 5;
        if (livre(mundo, x, i.z)) criarInimigo(mundo, 'bote', x, i.z, { fatorVida: 3, fatorDano: i.fatorDano });
      }
    }
  } else {
    salva(mundo, i);
    if (furioso(i)) depois(mundo, 0.8, () => { if (i.vida > 0 && !sumindo(i)) salva(mundo, i); });
    i.aviso = 1;
    i.espera = 3.4;
  }
}

function investir(mundo, i) {
  const j = mundo.jogador;
  const d = distancia(i, j);
  i.rumo = angulo(i, j);
  const comprimento = limitar(d + 18, 25, 55);
  const duracao = furioso(i) ? 1.85 : 2;
  faixa(mundo, i, i.x, i.z, i.rumo, comprimento, 10, 30, duracao);
  i.acao = 'mirando'; i.relogio = duracao; i.alvo = { comprimento };
  // o golpe é a faixa: o corpo não fere de novo enquanto passa
  i.contatoEm = duracao + comprimento / 32 + 0.3;
}

function redemoinhos(mundo, i) {
  const base = mundo.sorte.entre(0, VOLTA);
  for (let k = 0; k < (furioso(i) ? 3 : 2); k++) {
    const p = perto(mundo, base + (k * VOLTA) / (furioso(i) ? 3 : 2), 13);
    circulo(mundo, i, p.x, p.z, 3, 10, 1.1);
    depois(mundo, 1.1, () => criarZona(mundo, { tipo: 'redemoinho', dono: 'inimigo', x: p.x, z: p.z, raio: 8, dano: 5, duracao: 5.5, fonte: i.tipo }));
  }
}

function chuva(mundo, i) {
  const j = mundo.jogador;
  const n = furioso(i) ? 14 : 10;
  const feitos = [];
  for (let k = 0; feitos.length < n && k < 80; k++) {
    // um pouco à frente de onde o navio vai estar; os vãos garantem a saída
    const a = mundo.sorte.entre(0, VOLTA);
    const r = k === 0 ? 0 : mundo.sorte.entre(5, 20);
    const p = { x: j.x + j.vx * 1.1 + Math.cos(a) * r, z: j.z + j.vz * 1.1 + Math.sin(a) * r };
    if (feitos.every((o) => Math.hypot(o.x - p.x, o.z - p.z) > 9)) feitos.push(p);
  }
  feitos.forEach((p, k) => depois(mundo, k * 0.12, () => circulo(mundo, i, p.x, p.z, 4, 24, k === 0 ? 2 : 1.6)));
}

export function leviata(mundo, i, dt, ritmo) {
  const j = mundo.jogador;
  if (i.acao === 'mirando') {
    i.vel = 0;
    i.relogio -= dt;
    i.aviso = Math.min(1, i.aviso + dt / 1.5);
    if (i.relogio <= 0) { i.acao = 'investida'; i.relogio = i.alvo.comprimento / 32; i.aviso = 0; }
    return;
  }
  if (i.acao === 'investida') {
    i.vel = 32;
    i.x += Math.cos(i.rumo) * i.vel * dt;
    i.z += Math.sin(i.rumo) * i.vel * dt;
    i.relogio -= dt;
    if (i.relogio <= 0) {
      if (--i.alvo.restam > 0) { const restam = i.alvo.restam; investir(mundo, i); i.alvo.restam = restam; } else { i.acao = ''; i.espera = 2.5; }
    }
    return;
  }
  const d = distancia(i, j);
  navegar(mundo, i, angulo(i, j) + (d < 16 ? (i.lado * Math.PI) / 2 : 0), INIMIGOS.leviata.velocidade * pressa(i) * (d > 35 ? 2.5 : 1), dt, ritmo);
  i.espera -= dt * ritmo * pressa(i);
  if (i.espera > 0) return;
  const golpe = i.golpe++ % 3;
  i.lado = -i.lado;
  if (golpe === 0) { investir(mundo, i); i.alvo.restam = furioso(i) ? 3 : 1; }
  else if (golpe === 1) { chuva(mundo, i); i.espera = 4.5; }
  else { redemoinhos(mundo, i); i.espera = 4; }
}

// salto em arco: a faixa marca o caminho e o círculo, onde a onda de choque estoura na queda
const VOO = 0.9;
function prepararSalto(mundo, i) {
  const j = mundo.jogador;
  // onde o navio vai estar, se seguir como vai
  const futuro = { x: j.x + j.vx * 1.2, z: j.z + j.vz * 1.2 };
  const rumo = angulo(i, futuro);
  const comprimento = limitar(distancia(i, futuro), 16, 44);
  const limite = mundo.config.mapa.raio - 8;
  let x = i.x + Math.cos(rumo) * comprimento;
  let z = i.z + Math.sin(rumo) * comprimento;
  const d = Math.hypot(x, z);
  if (d > limite) { x *= limite / d; z *= limite / d; }
  // navio lento ganha mira mais longa, na medida do que perdeu; as zonas seguem o mesmo tempo
  const tempo = (furioso(i) ? 1.75 : 1.9) / (j.lento > 0 ? LENTO : 1);
  i.rumo = angulo(i, { x, z });
  faixa(mundo, i, i.x, i.z, i.rumo, Math.hypot(x - i.x, z - i.z), 8, 22, tempo + VOO / 2);
  circulo(mundo, i, x, z, 9, 30, tempo + VOO);
  i.acao = 'mirando'; i.relogio = tempo; i.aviso = 0;
  Object.assign(i.alvo, { golpe: 'salto', tempo, de: { x: i.x, z: i.z }, para: { x, z } });
  i.contatoEm = tempo + VOO + 0.6;
}

function prepararMordida(mundo, i) {
  const comprimento = limitar(distancia(i, mundo.jogador) + 6, 14, 26);
  const tempo = furioso(i) ? 1.3 : 1.45;
  i.rumo = angulo(i, mundo.jogador);
  faixa(mundo, i, i.x, i.z, i.rumo, comprimento, 7, 26, tempo + comprimento / 52);
  i.acao = 'mirando'; i.relogio = tempo; i.aviso = 0;
  Object.assign(i.alvo, { golpe: 'mordida', tempo, comprimento });
  i.contatoEm = tempo + comprimento / 26 + 0.6;
}

function chamarTubaroes(mundo, i) {
  if (mundo.inimigos.filter((o) => o.tipo === 'tubarao' && o.vida > 0).length >= 8) return;
  const n = 3 + mundo.sorte.inteiro(2);
  const inicio = mundo.sorte.entre(0, VOLTA);
  for (let k = 0; k < n; k++) {
    const p = perto(mundo, inicio + (k / n) * VOLTA, 18);
    if (livre(mundo, p.x, p.z)) criarInimigo(mundo, 'tubarao', p.x, p.z, { fatorVida: 2.5, fatorDano: i.fatorDano });
  }
}

export function megalodonte(mundo, i, dt, ritmo) {
  const j = mundo.jogador;
  i.alvo ??= {};
  if (sumindo(i)) {
    mergulhar(mundo, i, dt, () => perto(mundo, j.rumo + (i.lado * Math.PI) / 2, 20), () => { i.espera = 0.8; });
    return;
  }
  if (i.acao === 'mirando') {
    i.vel = 0;
    i.relogio -= dt;
    i.aviso = Math.min(1, i.aviso + dt / i.alvo.tempo);
    i.submerso = 0.45 * (1 - i.aviso);
    if (i.relogio > 0) return;
    i.aviso = 0; i.submerso = 0;
    i.acao = i.alvo.golpe;
    i.relogio = i.acao === 'salto' ? 0 : i.alvo.comprimento / 26;
    return;
  }
  if (i.acao === 'salto') {
    const { de, para } = i.alvo;
    i.relogio += dt;
    i.salto = Math.min(1, i.relogio / VOO);
    i.x = de.x + (para.x - de.x) * i.salto;
    i.z = de.z + (para.z - de.z) * i.salto;
    i.vel = Math.hypot(para.x - de.x, para.z - de.z) / VOO;
    if (i.salto < 1) return;
    i.salto = 0; i.acao = 'rondando';
    if (i.alvo.restam > 0) { i.alvo.restam--; prepararSalto(mundo, i); } else i.espera = 2.2;
    return;
  }
  if (i.acao === 'mordida') {
    i.vel = 26;
    i.x += Math.cos(i.rumo) * i.vel * dt;
    i.z += Math.sin(i.rumo) * i.vel * dt;
    i.relogio -= dt;
    if (i.relogio <= 0) { i.acao = 'rondando'; i.espera = 1.8; }
    return;
  }
  i.acao = 'rondando';
  i.submerso += limitar(0.45 - i.submerso, -dt, dt);
  const d = distancia(i, j);
  const desvio = d > 24 ? 0 : d < 13 ? 2.3 : Math.PI / 2;
  navegar(mundo, i, angulo(i, j) + desvio * i.lado, INIMIGOS.megalodonte.velocidade * pressa(i) * (d > 32 ? 1.8 : 1), dt, ritmo);
  i.espera -= dt * ritmo * pressa(i);
  if (i.espera > 0) return;
  if (d > 45) { i.acao = 'mergulhando'; i.relogio = 0; return; }
  i.lado = -i.lado;
  const golpe = i.golpe++ % 4;
  if (golpe === 1) prepararMordida(mundo, i);
  else if (golpe === 3) { chamarTubaroes(mundo, i); i.espera = 2.5; }
  else { prepararSalto(mundo, i); i.alvo.restam = furioso(i) ? 1 : 0; }
}
