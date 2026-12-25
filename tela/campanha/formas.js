// Os nomes das duas formas finais de uma arma (as pontas da árvore de poderes).
import { ARVORES } from '../../nucleo/dados/arvores.js';
import { moduloPorId } from '../../nucleo/dados/modulos.js';

export function formasFinais(id) {
  const arvore = ARVORES[id];
  return arvore ? [arvore.a.final.nome, arvore.b.final.nome] : [moduloPorId(id).evolucao.nome];
}
