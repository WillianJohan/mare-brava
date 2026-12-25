// prefers-reduced-motion: a mesma transição vira um esmaecer com o título parado.
import { PAPEL, TINTA, cheio, texto, trecho } from './pincel.js';

export const reduzida = (ficha) => ({
  dura: 0.9, meio: 0.3, abre: 0.6,
  desenhar(g, t, m, dados) {
    g.globalAlpha = t < this.meio ? trecho(t, 0, this.meio) : 1 - trecho(t, this.abre, this.dura);
    cheio(g, m.w, m.h, TINTA);
    const titulo = ficha.titulo?.(dados);
    if (titulo) texto(g, titulo, m.w / 2, m.h / 2, 44 * m.u, { cor: PAPEL, max: m.w * 0.9 });
    g.globalAlpha = 1;
  },
});
