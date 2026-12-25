// Um estouro dourado, raios girando, VITÓRIA letra por letra e chuva de moedas.
import { OURO, TINTA, caveira, circulo, entrar, estrela, furo, letras, moeda, quicar, raios, sair, trecho, tranco } from './pincel.js';

export const vitoria = {
  dura: 2.2, meio: 0.4, abre: 1.8,
  titulo: () => 'VITÓRIA!',
  desenhar(g, t, { w, h, u }) {
    const cx = w / 2;
    const cy = h * 0.46;
    const longe = Math.hypot(w, h);
    const s = t - this.meio;
    g.save();
    if (t < this.meio) {
      // o estouro: três anéis que crescem um dentro do outro
      [[0, TINTA], [0.07, '#ff8a1c'], [0.14, OURO]].forEach(([de, cor]) => circulo(g, cx, cy, sair(trecho(t, de, this.meio)) * longe, cor));
      estrela(g, cx, cy, quicar(trecho(t, 0, 0.3)) * 150 * u, '#fff', t * 5, 8 * u, 8, 0.55);
      g.restore();
      return;
    }
    const abrindo = entrar(trecho(t, this.abre, this.dura));
    const buraco = abrindo * longe * 0.62;
    if (buraco > 0) {
      g.beginPath();
      g.rect(-2, -2, w + 4, h + 4);
      g.arc(cx, cy, buraco, 0, Math.PI * 2, true);
      g.clip('evenodd');
    }
    g.translate(0, tranco(t, this.meio + 0.42, 10 * u));
    circulo(g, cx, cy, longe, OURO);
    raios(g, cx, cy, longe, 16, s * 0.9, '#ffb51f');
    raios(g, cx, cy, 170 * u, 10, -s * 1.6, '#fff3a6');
    for (let k = 0; k < 26; k++) {
      const atraso = (k % 9) * 0.07;
      const p = s - atraso;
      if (p < 0) continue;
      const x = (((k * 0.618034) % 1) * 1.1 - 0.05) * w;
      const y = -40 * u + p * p * h * 0.9 + p * h * 0.25;
      if (y < h + 40) moeda(g, x, y, (15 + (k % 4) * 4) * u, p * 9 + k);
    }
    const pula = quicar(trecho(s, 0, 0.35));
    caveira(g, cx, cy - (h > w ? 150 : 118) * u, (h > w ? 120 : 100) * u * pula, 0.3 + Math.abs(Math.sin(s * 9)) * 0.4, '#ffb51f');
    letras(g, 'VITÓRIA!', cx, cy, 84 * u, s - 0.08, { cada: 0.055, cor: '#fff', max: w * 0.94, queda: h * 0.5 });
    [-1, 0, 1].forEach((d, k) => {
      const p = trecho(s, 0.6 + k * 0.14, 0.9 + k * 0.14);
      if (p) estrela(g, cx + d * 100 * u, cy + (d ? 112 : 124) * u, (d ? 40 : 54) * u * quicar(p), d ? '#ff7a3d' : '#ff5a3c', d * 0.3 + (1 - p) * 4, 7 * u);
    });
    g.restore();
    if (buraco > 0) furo(g, w, h, cx, cy, buraco, '#0000');
  },
};
