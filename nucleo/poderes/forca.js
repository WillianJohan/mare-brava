// O que os efeitos de poder dividem.
import { disparar, bichosEm, maisPerto } from '../armas/comum.js';
import { VOLTA } from '../geometria.js';

export const tem = (j, id) => j.poderes[id] ?? 0;
// dano dos poderes que não são arma: cresce com o nível do navio
export const forca = (j) => (10 + 1.6 * j.nivel) * j.atributos.dano;
// dano vindo de poder leva esta marca e não dispara outro poder ao acertar; sem ela eles se alimentam sem fim
export const ECO = { eco: true };

// `quantos` tiros em volta de um ponto
export function espalhar(mundo, { x, z }, quantos, velocidade, campos, inicio = 0) {
  for (let k = 0; k < quantos; k++) {
    const a = inicio + (k * VOLTA) / quantos;
    disparar(mundo, { tipo: 'estilhaco', eco: true, x, z, rumo: a, vx: Math.cos(a) * velocidade, vz: Math.sin(a) * velocidade, ...campos });
  }
}

export function tiroGuiado(mundo, { x, z }, dano, extra = {}) {
  const alvo = maisPerto(x, z, bichosEm(mundo, x, z, 24));
  if (!alvo) return;
  const rumo = Math.atan2(alvo.z - z, alvo.x - x);
  disparar(mundo, { tipo: 'bala', eco: true, guiado: 4, x, z, rumo, vx: Math.cos(rumo) * 26, vz: Math.sin(rumo) * 26, dano, vida: 1.1, ...extra });
}

// true uma vez a cada `segundos`; o relógio fica em j.pod
export function cada(j, nome, segundos, dt) {
  j.pod[nome] = (j.pod[nome] ?? segundos) - dt;
  if (j.pod[nome] > 0) return false;
  j.pod[nome] = segundos;
  return true;
}
