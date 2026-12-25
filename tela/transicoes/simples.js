import { TINTA, entrar, furo, sair, trecho } from './pincel.js';

export const simples = {
  dura: 0.9, meio: 0.36, abre: 0.5,
  desenhar(g, t, { w, h }) {
    const longe = Math.hypot(w, h) / 2 + 10;
    const r = t < this.meio ? longe * (1 - sair(trecho(t, 0, this.meio))) : longe * entrar(trecho(t, this.abre, this.dura));
    furo(g, w, h, w / 2, h / 2, r, TINTA);
  },
};
