import { ferirInimigo, ferirJogador } from '../dano.js';
import { aoTocarAlvo, guiar } from '../poderes.js';
import { atrair } from '../coleta.js';
import { cadaNavio, navioDe } from '../frota.js';
import { VOLTA, limitar } from '../geometria.js';
import { golpear, golpearEm } from '../furias/comum.js';
import { furiaDe } from '../dados/furias.js';
import { LIMITE_PROJETEIS, alvos, explodir, maisPerto, semear } from './comum.js';

const ALCANCE_DA_AVE = 4;
const LENTIDAO_DA_NOTA = 1.6;
const SALTO_DO_COCO = 14;

export function passoProjeteis(mundo, dt) {
  const vivos = [];
  for (const p of mundo.projeteis) {
    p.idade += dt;
    mundo.jogador = navioDe(mundo, p.autor);
    const mover = p.orbita ? orbitar : p.arco ? cair : p.volta ? voltear : voar;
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
    ferirInimigo(mundo, i, p.dano, { empurrao: p.empurrao, de: j, elemento: p.elemento, t: p.t });
  }
  if (p.batidas.size > 48) for (const [id, ate] of p.batidas) if (ate <= agora) p.batidas.delete(id);
  if (p.coleta) {
    for (const c of mundo.coletaveis) {
      if (c.tipo !== 'bau' && Math.abs(c.x - p.x) < ALCANCE_DA_AVE && Math.abs(c.z - p.z) < ALCANCE_DA_AVE) atrair(c, j);
    }
  }
  return true;
}

const VAI = 0.2; // no leme evoluído, a parte do tempo para sair e para voltar

// onde o leme está em `u` (0 a 1) do caminho: uma gota que abre para um lado e volta até o navio
function noCaminho(j, v, u) {
  if (v.roda) {
    const raio = v.alcance * Math.min(1, u / VAI, (1 - u) / VAI);
    const a = v.rumo + v.lado * VOLTA * limitar((u - VAI) / (1 - 2 * VAI), 0, 1);
    return { x: j.x + Math.cos(a) * raio, z: j.z + Math.sin(a) * raio };
  }
  const frente = v.alcance * Math.sin(Math.PI * u);
  const lado = v.lado * v.alcance * 0.14 * Math.sin(VOLTA * u);
  const c = Math.cos(v.rumo);
  const s = Math.sin(v.rumo);
  const k = u * u; // o ponto de partida vai escorregando até onde o navio está agora
  return { x: v.de.x + (j.x - v.de.x) * k + c * frente - s * lado, z: v.de.z + (j.z - v.de.z) * k + s * frente + c * lado };
}

function voltear(mundo, p, dt) {
  const j = mundo.jogador;
  if (p.idade >= p.vida || j.afundado > 0) return false;
  const u = p.idade / p.vida;
  const q = noCaminho(j, p.volta, u);
  p.vx = (q.x - p.x) / dt;
  p.vz = (q.z - p.z) / dt;
  p.x = q.x;
  p.z = q.z;
  p.rumo = Math.atan2(p.vz, p.vx);
  // na volta todo mundo pode apanhar de novo
  if (!p.meia && u >= 0.5) { p.meia = true; p.batidas.clear(); }
  for (const i of alvos(mundo, p.x, p.z, p.raio)) {
    if (p.batidas.get(i.id) > p.idade) continue;
    p.batidas.set(i.id, p.idade + (p.volta.roda ? 0.6 : 9));
    ferirInimigo(mundo, i, p.dano, { empurrao: p.empurrao, de: { x: i.x - p.vx, z: i.z - p.vz }, t: p.t });
  }
  return true;
}

// o coco bate e sai atrás de outro; sem outro por perto, volta a quem sobrar
function quicar(mundo, p, i) {
  const perto = alvos(mundo, p.x, p.z, SALTO_DO_COCO);
  p.atingidos ??= [];
  const outro = maisPerto(p.x, p.z, perto, new Set(p.atingidos)) ?? maisPerto(p.x, p.z, perto, new Set([i.id]));
  if (!outro) return false;
  if (p.atingidos.includes(outro.id)) p.atingidos = [i.id];
  const vel = Math.hypot(p.vx, p.vz);
  const rumo = Math.atan2(outro.z - p.z, outro.x - p.x);
  Object.assign(p, { quiques: p.quiques - 1, vx: Math.cos(rumo) * vel, vz: Math.sin(rumo) * vel, rumo, idade: 0, vida: (SALTO_DO_COCO * 1.2) / vel });
  return true;
}

function cair(mundo, p) {
  const a = p.arco;
  a.t = Math.min(1, p.idade / p.vida);
  p.x = a.de.x + (a.para.x - a.de.x) * a.t;
  p.z = a.de.z + (a.para.z - a.de.z) * a.t;
  if (a.t < 1) return true;
  if (p.golpe) {
    // meteoro da Fúria: estoura e deixa fogo
    const dados = furiaDe(mundo.jogador.furiaDe);
    mundo.eventos.push({ tipo: 'explosao', x: p.x, z: p.z, raio: p.area, elemento: 'fogo' });
    golpearEm(mundo, dados, p.x, p.z, p.area, p.golpe, { empurrao: 5, de: p, elemento: 'fogo' });
    semear(mundo, { tipo: 'fogo', x: p.x, z: p.z, raio: p.area * 0.75, dano: 4 + mundo.tempo / 40, duracao: dados.fogo });
  } else if (p.dono !== 'jogador') {
    mundo.eventos.push({ tipo: 'explosao', x: p.x, z: p.z, raio: p.area });
    cadaNavio(mundo, () => { if (tocaJogador(mundo, p.x, p.z, p.area)) ferirJogador(mundo, p.dano, p.fonte ?? p.tipo); });
  } else if (p.zona) {
    // o tridente também fere quem está embaixo ao cravar
    if (p.impacto) explodir(mundo, p.x, p.z, 2.2, p.impacto, { t: p.t });
    semear(mundo, { tipo: p.zona, x: p.x, z: p.z, raio: p.area, dano: p.dano, duracao: p.duracao, evoluido: p.evoluido, saltos: p.saltos, t: p.t });
    // o tridente só mostra o baque de onde cravou, não o alcance inteiro dos raios
    if (!p.impacto) mundo.eventos.push({ tipo: 'explosao', x: p.x, z: p.z, raio: p.area, elemento: p.elemento });
  } else explodir(mundo, p.x, p.z, p.area, p.dano, { empurrao: p.empurrao, elemento: p.elemento, duracao: p.duracao || undefined, eco: p.eco, t: p.t });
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
    const efeito = { empurrao: p.empurrao, de, elemento: p.elemento, duracao: p.duracao || undefined, eco: p.eco, t: p.t };
    if (p.golpe) golpear(mundo, furiaDe(mundo.jogador.furiaDe), i, p.golpe, { ...efeito, empurrao: 3 });
    else ferirInimigo(mundo, i, p.dano, efeito);
    if (p.area) explodir(mundo, p.x, p.z, p.area, p.dano, { elemento: p.elemento, poupar: p.atingidos, eco: p.eco, t: p.t });
    if (p.quiques > 0) return quicar(mundo, p, i);
    if (!aoTocarAlvo(mundo, p, i)) return false;
  }
  return true;
}
