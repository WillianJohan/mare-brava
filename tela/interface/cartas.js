// As cartas de subir de nível e do baú. A cor e os losangos dizem a raridade; o casco pequeno diz onde a arma vai.
import { RARIDADES, cascoDoNavio } from './carga.js';
import { el } from './comum.js';
import { NIVEL_FINAL } from '../../nucleo/dados/arvores.js';

function selo(o) {
  if (o.abre) return ['evolui', `Nível ${o.antes} ▸ ${o.nivel}`];
  if (o.tipo === 'evolucao') return ['evolui', '★ Evolui!'];
  if (o.tipo === 'modulo-novo') return ['novo', o.nivel > 1 ? `Arma nova · nível ${o.nivel}` : 'Arma nova'];
  if (o.tipo === 'modulo-nivel') return ['nivel', `Nível ${o.antes} ▸ ${o.nivel}`];
  return o.antes ? ['nivel', `${RARIDADES[o.antes]} ▸ ${RARIDADES[o.nivel]}`] : ['novo', 'Poder novo'];
}

export function desenharCarta(o, j, botao, ao) {
  // os dois caminhos, lado a lado: o que muda agora e no que a arma vira depois
  if (o.tipo === 'ramo') {
    return botao('carta caminho raridade-3', [
      el('span', { class: 'faixa-raridade' }, `Caminho ${o.ramo === 'a' ? 1 : 2}`),
      el('span', { class: 'figura' }, o.icone),
      el('span', { class: 'corpo' }, el('b', {}, o.nome), el('span', {}, o.texto)),
      el('span', { class: 'destino' }, el('small', {}, `vira no nível ${NIVEL_FINAL}`), el('b', {}, `${o.final.icone} ${o.final.nome}`)),
    ], ao);
  }
  const [classe, texto] = selo(o);
  return botao(`carta raridade-${o.raridade}`, [
    el('span', { class: 'faixa-raridade' }, el('i', { 'aria-hidden': 'true' }, '◆'.repeat(o.raridade)), RARIDADES[o.raridade]),
    el('span', { class: 'figura' }, o.icone),
    el('span', { class: 'corpo' },
      el('b', {}, o.nome),
      el('span', {}, o.texto),
      el('em', { class: `selo-carta ${classe}` }, texto)),
    o.encaixe && cascoDoNavio(j, { altura: 70, bolinha: 15, aceso: o.encaixe }),
  ], ao);
}
