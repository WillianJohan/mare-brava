// De proa, o navio engole quem cabe na boca dele. O tamanho da boca segue o do casco.
import { INIMIGOS } from './dados/inimigos.js';
import { engolir } from './dano.js';
import { angulo, diferenca } from './geometria.js';

const ARCO = 1.05; // para cada lado da proa: 60 graus
const ANDANDO = 2; // parado não morde
const PAUSA = 0.08; // entre uma mordida e outra, mais um tanto pelo tamanho da presa
const MASTIGA = 0.12;

// casco 1 -> 1,1 (até água-viva) · casco 2 -> 1,6 (tubarão, bote, jangada) · casco 3 -> 2,15 (tartaruga, canhoneira, corsário)
export const boca = (j) => 1.1 + (j.escala - 1) * 2.5;

export const cabeNaBoca = (j, i) => !i.elite && !i.chefe && !i.marcado && !INIMIGOS[i.tipo].indigesto && i.acao !== 'inchado' && i.raio <= boca(j) + 1e-6;

export const naProa = (j, i) => Math.abs(diferenca(j.rumo, angulo(j, i))) <= ARCO;

// o maior bicho que o navio já engole, para contar a quem joga
export function maiorPresa(j) {
  let melhor = null;
  for (const [tipo, d] of Object.entries(INIMIGOS)) {
    if (cabeNaBoca(j, { tipo, raio: d.raio, chefe: d.chefe }) && (!melhor || d.raio > melhor.raio)) melhor = d;
  }
  return melhor;
}

// encostou de proa e cabe: engole. Devolve true também enquanto mastiga, porque quem está na fila não fere.
export function abocanhar(mundo, i) {
  const j = mundo.jogador;
  if (j.vel < ANDANDO || !cabeNaBoca(j, i) || !naProa(j, i)) return false;
  if (mundo.tempo >= (j.mastiga ?? 0)) {
    j.mastiga = mundo.tempo + PAUSA + i.raio * MASTIGA;
    engolir(mundo, i);
  }
  return true;
}
