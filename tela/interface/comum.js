// Pedaços que o painel e as telas dividem.
import { formaDe } from '../../nucleo/dados/arvores.js';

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

// nome e ícone de um módulo instalado, já contando o ramo e a evolução
export function descreverModulo(modulo) {
  const { icone, nome } = formaDe(modulo);
  return { icone, nome };
}
