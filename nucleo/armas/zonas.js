import { ferirInimigo, ferirJogador } from '../dano.js';
import { cadaNavio, navioDe } from '../frota.js';
import { VOLTA } from '../geometria.js';
import { LIMITE_ZONAS, alvos, bichosEm, disparar, explodir, incendiar, semear } from './comum.js';

const PULSO = 0.35;
const PULSO_INIMIGO = 0.8;
const ARMAR = 0.25; // segundos até barril e mina aceitarem toque
const PUXAO = 18;

// cada zona devolve false quando acaba
const ZONAS = {
  fogo(mundo, z, dt) {
    pulsar(mundo, z, dt, (i) => ferirInimigo(mundo, i, z.dano, { elemento: 'fogo', duracao: 1.5 }));
    return z.idade < z.duracao;
  },
  oleo(mundo, z, dt) {
    pulsar(mundo, z, dt, (i) => ferirInimigo(mundo, i, z.dano, { lentidao: z.lentidao, silencioso: true }));
    return z.idade < z.duracao;
  },
  barril(mundo, z) {
    if (z.idade < z.duracao && !encostou(mundo, z)) return true;
    estourar(mundo, z);
    return false;
  },
  mina(mundo, z) {
    if (!encostou(mundo, z)) return z.idade < z.duracao;
    estourar(mundo, z);
    return false;
  },
  choque(mundo, z, dt) {
    z.pulso -= dt;
    if (z.pulso <= 0) cadaNavio(mundo, () => { if (jogadorNoCirculo(mundo, z, z.raio) && ferirJogador(mundo, z.dano, z.fonte ?? 'choque')) z.pulso = PULSO_INIMIGO; });
    return z.idade < z.duracao;
  },
  redemoinho(mundo, z, dt) {
    z.pulso -= dt;
    const pronto = z.pulso <= 0;
    cadaNavio(mundo, (j) => {
      const d = Math.hypot(z.x - j.x, z.z - j.z);
      if (d < z.raio + j.raio) puxar(mundo, z, d, dt);
      if (pronto && d < z.raio * 0.3 && ferirJogador(mundo, z.dano, z.fonte ?? 'redemoinho')) z.pulso = PULSO_INIMIGO;
    });
    return z.idade < z.duracao;
  },
  aviso(mundo, z) {
    if (z.idade < z.duracao) return true;
    const faixa = z.forma === 'faixa';
    // o raio do céu fere também quem estiver embaixo
    if (z.relampago) {
      mundo.eventos.push({ tipo: 'relampago', x: z.x, z: z.z, raio: z.raio });
      for (const i of bichosEm(mundo, z.x, z.z, z.raio)) ferirInimigo(mundo, i, z.relampago);
    } else mundo.eventos.push({ tipo: 'explosao', x: z.x, z: z.z, raio: faixa ? z.largura / 2 : z.raio, elemento: z.elemento });
    cadaNavio(mundo, () => { if (faixa ? jogadorNaFaixa(mundo, z) : jogadorNoCirculo(mundo, z, z.raio)) ferirJogador(mundo, z.dano, z.fonte ?? 'aviso'); });
    return false;
  },
};

const jogadorNoCirculo = ({ jogador: j }, z, raio) => Math.hypot(j.x - z.x, j.z - z.z) <= raio + j.raio * 0.6;

// faixa: x/z é o centro; comprimento ao longo do rumo, largura de um lado ao outro
function jogadorNaFaixa({ jogador: j }, z) {
  const c = Math.cos(z.rumo);
  const s = Math.sin(z.rumo);
  const dx = j.x - z.x;
  const dz = j.z - z.z;
  const folga = j.raio * 0.6;
  return Math.abs(dx * c + dz * s) <= z.comprimento / 2 + folga && Math.abs(dz * c - dx * s) <= z.largura / 2 + folga;
}

function puxar(mundo, z, d, dt) {
  const j = mundo.jogador;
  const forca = (z.forca ?? PUXAO) * dt * Math.min(1, d / 2);
  let px = ((z.x - j.x) / (d || 1)) * forca;
  let pz = ((z.z - j.z) / (d || 1)) * forca;
  // perto das minas, tira a parte que levaria para fora
  const { raio, avisoMinas } = mundo.config.mapa;
  const longe = Math.hypot(j.x, j.z);
  if (longe + j.largura / 2 > raio - avisoMinas) {
    const fora = (px * j.x + pz * j.z) / longe;
    if (fora > 0) { px -= (j.x / longe) * fora; pz -= (j.z / longe) * fora; }
  }
  j.vx += px;
  j.vz += pz;
}

function pulsar(mundo, z, dt, ferir) {
  z.pulso -= dt;
  if (z.pulso > 0) return;
  z.pulso = PULSO;
  for (const i of alvos(mundo, z.x, z.z, z.raio)) ferir(i);
}

const encostou = (mundo, z) => z.idade >= ARMAR && alvos(mundo, z.x, z.z, z.raio).length > 0;

function estourar(mundo, z) {
  z.acabou = true;
  explodir(mundo, z.x, z.z, z.area ?? z.raio, z.dano, { empurrao: z.empurrao, elemento: z.elemento });
  const giro = mundo.sorte.entre(0, VOLTA);
  for (let k = 0; k < (z.filhos ?? 0); k++) {
    const a = giro + (k * VOLTA) / z.filhos;
    semear(mundo, {
      tipo: 'barril', x: z.x + Math.cos(a) * z.area * 0.9, z: z.z + Math.sin(a) * z.area * 0.9, raio: 0.8, area: z.area * 0.6,
      dano: z.dano * 0.4, duracao: 0.6 + k * 0.2, empurrao: z.empurrao, filhos: 0, evoluido: z.evoluido,
    });
  }
}

export function passoZonas(mundo, dt) {
  const fogos = mundo.zonas.filter((z) => z.tipo === 'fogo' && z.dono === 'jogador');
  if (fogos.length) incendiar(mundo, (o) => fogos.some((f) => Math.hypot(f.x - o.x, f.z - o.z) <= f.raio + o.raio));
  // estouros podem criar zonas durante o laço: as novas entram no fim e são vistas já
  const acabadas = new Set();
  for (const z of [...mundo.zonas]) {
    z.idade += dt;
    mundo.jogador = navioDe(mundo, z.autor);
    if (!ZONAS[z.tipo](mundo, z, dt)) { z.acabou = true; acabadas.add(z); }
  }
  let sobra = mundo.zonas.length - acabadas.size - LIMITE_ZONAS;
  mundo.zonas = mundo.zonas.filter((z) => !acabadas.has(z) && !(sobra > 0 && z.dono === 'jogador' && sobra-- > 0));
  estilhacar(mundo);
}

// quem morreu congelado pela maga evoluída solta estilhaços (antes de o mundo tirar os mortos)
function estilhacar(mundo) {
  for (const i of mundo.inimigos) {
    if (i.vida > 0 || !(i.estilhaca > 0) || !(i.gelo > 0)) continue;
    const dono = navioDe(mundo, i.autorGelo);
    const dano = i.danoLasca || danoDoEstilhaco(dono);
    const quantos = i.estilhaca;
    i.estilhaca = 0;
    const giro = mundo.sorte.entre(0, VOLTA);
    for (let k = 0; k < quantos; k++) {
      const a = giro + (k * VOLTA) / quantos;
      disparar(mundo, { tipo: 'estilhaco', eco: true, autor: dono.id, x: i.x, z: i.z, rumo: a, vx: Math.cos(a) * 22, vz: Math.sin(a) * 22, dano, vida: 0.4, evoluido: true, atingidos: [i.id] });
    }
  }
}

function danoDoEstilhaco(jogador) {
  const maga = jogador.encaixes.find((e) => e.modulo?.estado.numeros?.filhos && e.modulo.estado.numeros.elemento === 'gelo');
  return (maga?.modulo.estado.numeros.dano ?? 12) * 0.6;
}
