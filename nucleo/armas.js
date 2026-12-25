// O navio briga sozinho: cada encaixe com módulo dispara, e aqui andam os projéteis e as zonas.
import { moduloPorId } from './dados/modulos.js';
import { numerosDoModulo } from './numeros.js';
import { FORMAS } from './armas/formas.js';

export { FORMAS };
export { LIMITE_PROJETEIS, LIMITE_ZONAS } from './armas/comum.js';
export { passoProjeteis } from './armas/projeteis.js';
export { passoZonas } from './armas/zonas.js';

// os números só mudam com nível, evolução ou atributos (recalcular cria um objeto novo)
function numeros(modulo, atributos) {
  const e = modulo.estado;
  if (e.nivel !== modulo.nivel || e.evoluido !== modulo.evoluido || e.ramo !== modulo.ramo || e.atributos !== atributos) {
    Object.assign(e, { nivel: modulo.nivel, evoluido: modulo.evoluido, ramo: modulo.ramo, atributos, numeros: numerosDoModulo(modulo, atributos) });
  }
  return e.numeros;
}

export function passoArmas(mundo, dt) {
  for (const encaixe of mundo.jogador.encaixes) {
    const { modulo } = encaixe;
    if (!modulo) continue;
    const dados = moduloPorId(modulo.id);
    FORMAS[dados.forma]({ mundo, encaixe, modulo, dados, n: numeros(modulo, mundo.jogador.atributos) }, dt);
  }
}
