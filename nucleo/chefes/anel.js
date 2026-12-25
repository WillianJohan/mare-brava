// A onda em anel da martelada: cresce a partir de onde a garra bateu e tem um vão para passar.
// Na zona: raio = até onde vai, comprimento = de onde sai, rumo = meio do vão, largura = abertura do vão (radianos).
import { diferenca } from '../geometria.js';

export const ANEL = { parado: 0.6, velocidade: 9, faixa: 1.8 };

// parado no começo, para dar tempo de achar o vão
export const raioDoAnel = (z, idade = z.idade) => Math.min(z.raio, z.comprimento + Math.max(0, idade - ANEL.parado) * ANEL.velocidade);
export const duracaoDoAnel = (de, ate) => ANEL.parado + (ate - de) / ANEL.velocidade;

export function noAnel(z, x, zz, folga = 0, idade = z.idade) {
  if (idade < ANEL.parado) return false;
  const d = Math.hypot(x - z.x, zz - z.z);
  if (Math.abs(d - raioDoAnel(z, idade)) > ANEL.faixa / 2 + folga) return false;
  return Math.abs(diferenca(z.rumo, Math.atan2(zz - z.z, x - z.x))) > z.largura / 2;
}
