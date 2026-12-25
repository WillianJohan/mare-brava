// O que o navio carrega, desenhado sempre do mesmo jeito: o casco com cada arma no lugar dela, e os poderes.
import { ARVORES, NIVEL_FINAL } from '../../nucleo/dados/arvores.js';
import { moduloPorId } from '../../nucleo/dados/modulos.js';
import { encaixesAte, navioPorId } from '../../nucleo/dados/navios.js';
import { poderPorId } from '../../nucleo/dados/poderes.js';
import { casco } from './casco.js';
import { descreverModulo, el } from './comum.js';

export const RARIDADES = ['', 'Comum', 'Incomum', 'Raro', 'Épico'];
export const LUGAR = { proa: 'na proa', lateral: 'na lateral', popa: 'na popa', mastro: 'no mastro' };

// `aceso`: encaixe em destaque, com o desenho de para onde ele atira
export function cascoDoNavio(j, { altura, bolinha, aceso = '', icone = '' }) {
  const n = navioPorId(j.navio);
  const vagas = encaixesAte(n, j.estagio).map((v) => ({ ...v, modulo: j.encaixes.find((e) => e.id === v.id)?.modulo }));
  return casco({ largura: Math.round(altura * (0.42 + (n.largura / n.comprimento) * 0.45)), altura, bolinha, cor: n.cor, vagas, tiro: vagas.find((v) => v.id === aceso) }, (v) => {
    const m = v.modulo && descreverModulo(v.modulo);
    if (v.id === aceso) return el('span', { class: 'ja acesa' }, icone);
    if (aceso) return el('span', { class: m ? 'ja apagada' : 'depois apagada' });
    return el('span', { class: `${m ? 'ja' : 'depois'}${v.modulo?.evoluido ? ' evoluida' : ''}` }, m ? m.icone : '', m && el('small', {}, v.modulo.evoluido ? '★' : v.modulo.nivel));
  });
}

function situacao(m) {
  const maximo = moduloPorId(m.id).niveis.length + 1;
  if (m.evoluido) return '★ evoluída';
  if (m.ramo) return `nível ${m.nivel} · vira ${ARVORES[m.id][m.ramo].final.nome} no ${NIVEL_FINAL}`;
  if (m.nivel >= maximo) return 'evolui no próximo baú';
  const faltam = maximo - m.nivel;
  return `nível ${m.nivel} · ${faltam === 1 ? 'falta 1' : `faltam ${faltam}`} para o máximo`;
}

// a pausa, o menu e o fim: casco grande, armas por extenso e poderes com a cor da raridade
export function resumoDaCarga(j) {
  const armas = j.encaixes.filter((e) => e.modulo).map(({ tipo, modulo: m }) => {
    const d = descreverModulo(m);
    return el('li', {}, el('b', {}, `${d.icone} ${d.nome}`), el('small', {}, `${LUGAR[tipo]} · ${situacao(m)}`));
  });
  const poderes = Object.entries(j.poderes).map(([id, n]) => {
    const p = poderPorId(id);
    return el('li', { class: `raridade-${n}` }, el('b', {}, `${p.icone} ${p.nome}`), el('small', {}, p.t[n - 1]));
  });
  return el('div', { class: 'resumo-carga' },
    el('div', { class: 'carga-armas' }, cascoDoNavio(j, { altura: 150, bolinha: 30 }), el('ul', {}, armas)),
    poderes.length > 0 && el('ul', { class: 'carga-poderes' }, poderes));
}
