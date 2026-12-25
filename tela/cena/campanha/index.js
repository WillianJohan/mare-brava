// O que só a campanha desenha por cima do mar. As ilhas saem daqui para o cenário (criarIlhaCampanha).
import { criarAr } from './ar.js';
import { criarDesenhos } from './marcas.js';
import { criarPerigos } from './perigos.js';
import { criarPontos } from './pontos.js';
import { criarTabuleiro } from './mapa.js';

export { criarIlhaCampanha } from './ilhas.js';
export { sinalDoProgresso } from './sinal.js';

export function criarCampanha(palco) {
  const desenhos = criarDesenhos(palco.cena, 60);
  const partes = [criarTabuleiro(palco.cena, desenhos), criarPerigos(palco.cena, desenhos), criarPontos(palco.cena, desenhos)];
  const ar = criarAr(palco.cena);
  return {
    atualizar(mundo, t) {
      desenhos.limpar();
      desenhos.tempo.value = t;
      if (mundo.fase) for (const parte of partes) parte.atualizar(mundo, t);
      desenhos.fechar();
      ar.atualizar(mundo, t);
    },
    recomecar() {
      desenhos.limpar();
      desenhos.fechar();
      for (const parte of partes) parte.recomecar();
      ar.recomecar();
    },
  };
}
