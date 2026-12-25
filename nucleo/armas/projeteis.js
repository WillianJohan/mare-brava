import { ferirInimigo, ferirJogador } from '../dano.js';
import { aoTocarAlvo, guiar } from '../poderes.js';
import { atrair } from '../coleta.js';
import { cadaNavio, navioDe } from '../frota.js';
import { VOLTA } from '../geometria.js';
import { LIMITE_PROJETEIS, alvos, explodir, semear } from './comum.js';

const ALCANCE_DA_AVE = 4;
const LENTIDAO_DA_NOTA = 1.6;

export function passoProjeteis(mundo, dt) {
  const vivos = [];
  for (const p of mundo.projeteis) {
    p.idade += dt;
    mundo.jogador = navioDe(mundo, p.autor);
    const mover = p.orbita ? orbitar : p.arco ? cair : voar;
    if (mover(mundo, p, dt)) vivos.push(p);
  }
  // os inimigos criam os deles sem olhar o limite: os mais antigos saem
  let sobra = vivos.length - LIMITE_PROJETEIS;
  mundo.projeteis = sobra > 0 ? vivos.filter((p) => p.orbita || sobra-- <= 0) : vivos;
}

function orbitar(mundo, p, dt) {
  const j = mundo.jogador;
  const { encaixe, modulo, indice, quantidade } = p.orbita;
  // arma trocada ou quantidade reduzida: some
  if (j.afundado > 0 || indice >= quantidade || j.encaixes.find((e) => e.id === encaixe)?.modulo?.id !== modulo) return false;
  // cada encaixe começa num ponto da volta, para duas armas iguais não voarem uma sobre a outra
  const fase = j.encaixes.findIndex((e) => e.id === encaixe) * 0.9;
  const a = mundo.tempo * p.giro + fase + (indice * VOLTA) / quantidade;
  const d = p.distancia + (j.comprimento - 4.6) / 2; // casco maior, volta maior
  p.x = j.x + Math.cos(a) * d;
  p.z = j.z + Math.sin(a) * d;
  p.rumo = a + Math.PI / 2;
  const agora = mundo.tempo;
  for (const i of alvos(mundo, p.x, p.z, p.raio)) {
    if (p.batidas.get(i.id) > agora) continue;
    p.batidas.set(i.id, agora + p.espera);
    ferirInimigo(mundo, i, p.dano, { empurrao: p.empurrao, de: j, elemento: p.elemento });
  }
  if (p.batidas.size > 48) for (const [id, ate] of p.batidas) if (ate <= agora) p.batidas.delete(id);
  if (p.coleta) {
    for (const c of mundo.coletaveis) {
      if (c.tipo !== 'bau' && Math.abs(c.x - p.x) < ALCANCE_DA_AVE && Math.abs(c.z - p.z) < ALCANCE_DA_AVE) atrair(c, j);
    }
  }
  return true;
}

function cair(mundo, p) {
  const a = p.arco;
  a.t = Math.min(1, p.idade / p.vida);
  p.x = a.de.x + (a.para.x - a.de.x) * a.t;
  p.z = a.de.z + (a.para.z - a.de.z) * a.t;
  if (a.t < 1) return true;
  if (p.dono !== 'jogador') {
    mundo.eventos.push({ tipo: 'explosao', x: p.x, z: p.z, raio: p.area });
    cadaNavio(mundo, () => { if (tocaJogador(mundo, p.x, p.z, p.area)) ferirJogador(mundo, p.dano, p.fonte ?? p.tipo); });
  } else if (p.zona) {
    semear(mundo, { tipo: p.zona, x: p.x, z: p.z, raio: p.area, dano: p.dano, duracao: p.duracao, evoluido: p.evoluido });
    mundo.eventos.push({ tipo: 'explosao', x: p.x, z: p.z, raio: p.area, elemento: p.elemento });
  } else explodir(mundo, p.x, p.z, p.area, p.dano, { empurrao: p.empurrao, elemento: p.elemento, duracao: p.duracao || undefined, eco: p.eco });
  return false;
}

const tocaJogador = (mundo, x, z, raio) => Math.hypot(mundo.jogador.x - x, mundo.jogador.z - z) <= mundo.jogador.raio + raio;

// distância do ponto ao trecho percorrido neste passo, para tiro rápido não atravessar ninguém
function doTrecho(x, z, x0, z0, x1, z1) {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - x0 - dx * t, z - z0 - dz * t);
}

function voar(mundo, p, dt) {
  if (p.idade >= p.vida) return false;
  const x0 = p.x;
  const z0 = p.z;
  if (p.dono === 'jogador') guiar(mundo, p, dt);
  p.x += p.vx * dt;
  p.z += p.vz * dt;
  if (p.vx || p.vz) p.rumo = Math.atan2(p.vz, p.vx);
  for (const i of mundo.ilhas) if (Math.hypot(p.x - i.x, p.z - i.z) < i.raio) return false;

  if (p.dono !== 'jogador') {
    let segue = true;
    cadaNavio(mundo, (j) => {
      if (!segue || doTrecho(j.x, j.z, x0, z0, p.x, p.z) > j.raio + p.raio) return;
      segue = false;
      ferirJogador(mundo, p.dano, p.fonte ?? p.tipo);
      if (p.tipo === 'nota') j.lento = Math.max(j.lento, p.duracao || LENTIDAO_DA_NOTA);
    });
    return segue;
  }

  const meio = Math.hypot(p.x - x0, p.z - z0) / 2;
  const perto = alvos(mundo, (x0 + p.x) / 2, (z0 + p.z) / 2, meio + p.raio);
  for (const i of perto) {
    if (i.vida <= 0 || p.atingidos?.includes(i.id) || doTrecho(i.x, i.z, x0, z0, p.x, p.z) > p.raio + i.raio) continue;
    (p.atingidos ??= []).push(i.id);
    // negativo puxa para o navio; positivo empurra no sentido do tiro
    const de = p.empurrao < 0 ? mundo.jogador : { x: i.x - p.vx, z: i.z - p.vz };
    const efeito = { empurrao: p.empurrao, de, elemento: p.elemento, duracao: p.duracao || undefined, eco: p.eco };
    ferirInimigo(mundo, i, p.dano, efeito);
    if (p.area) explodir(mundo, p.x, p.z, p.area, p.dano, { elemento: p.elemento, poupar: p.atingidos, eco: p.eco });
    if (!aoTocarAlvo(mundo, p, i)) return false;
  }
  return true;
}
