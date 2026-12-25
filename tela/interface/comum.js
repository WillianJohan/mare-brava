// Pedaços que o painel e as telas dividem.
import { MODULOS, moduloPorId } from '../../nucleo/dados/modulos.js';
import { passivoPorId } from '../../nucleo/dados/passivos.js';

// texto entra sempre como nó de texto, nunca como HTML: o nome do jogador passa por aqui
export function el(nome, atributos = {}, ...filhos) {
  const no = document.createElement(nome);
  for (const [k, v] of Object.entries(atributos)) {
    if (k === 'ao') no.addEventListener('click', v);
    else if (v !== false && v != null) no.setAttribute(k, v === true ? '' : v);
  }
  no.append(...filhos.flat().filter((f) => f !== false && f != null && f !== ''));
  return no;
}

export const relogio = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// nome e ícone de um módulo instalado, já contando a evolução
export function descreverModulo({ id, evoluido }) {
  const m = moduloPorId(id);
  return { icone: m.icone, nome: evoluido ? m.evolucao.nome : m.nome };
}

export const moduloEvolui = (id) => {
  const m = MODULOS.find((x) => x.id === id);
  return m?.evolucao ? passivoPorId(m.evolucao.passivo) : null;
};

export function fichas(jogador) {
  const passivos = Object.entries(jogador.passivos).map(([id, n]) => {
    const p = passivoPorId(id);
    return el('span', { class: 'ficha' }, `${p.icone} ${p.nome} `, el('b', {}, n));
  });
  return passivos.length ? el('div', { class: 'fichas' }, passivos) : null;
}
