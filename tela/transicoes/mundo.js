// Duas portas de madeira batem, o emblema do mundo estala no meio e elas abrem no lugar novo.
import { MUNDOS } from '../../nucleo/campanha/fases.js';
import { OURO, TINTA, caixa, circulo, emLinhas, emblema, entrar, estrela, nuvem, pintar, quicar, temaDoMundo, texto, tranco, trecho, vaivem } from './pincel.js';

function porta(g, x, w, h, u, lado) {
  g.save();
  g.translate(x, 0);
  g.beginPath();
  g.rect(0, -10, w, h + 20);
  pintar(g, '#8a5128', 6 * u);
  const tabua = w / 4;
  for (let k = 0; k < 4; k++) {
    g.fillStyle = k % 2 ? '#9c5e2f' : '#8a5128';
    g.fillRect(k * tabua, 0, tabua, h);
    g.fillStyle = TINTA;
    g.fillRect(k * tabua - 2 * u, 0, 4 * u, h);
    g.fillStyle = '#b4733c';
    g.fillRect(k * tabua + tabua * 0.18, ((k * 0.37) % 1) * h * 0.6 + h * 0.1, 5 * u, h * 0.16);
  }
  for (const y of [h * 0.14, h * 0.86]) {
    caixa(g, -10, y - 22 * u, w + 20, 44 * u, 8 * u, '#59636e', 5 * u);
    for (let k = 0; k < 4; k++) circulo(g, (k + 0.5) * tabua, y, 8 * u, '#c9d2da', 3 * u);
  }
  circulo(g, lado < 0 ? w - 40 * u : 40 * u, h * 0.66, 22 * u, OURO, 5 * u);
  circulo(g, lado < 0 ? w - 40 * u : 40 * u, h * 0.66, 10 * u, '#8a5128', 4 * u);
  g.restore();
}

const numeroDo = (m) => (typeof m === 'object' && m ? m.id : Number(m) || 1);

export const mundo = {
  dura: 2.2, meio: 0.5, abre: 1.6,
  titulo: (d) => MUNDOS[numeroDo(d.mundo) - 1]?.nome ?? '',
  desenhar(g, t, { w, h, u }, dados) {
    const n = numeroDo(dados.mundo);
    const m = MUNDOS[n - 1] ?? MUNDOS[0];
    const fecha = entrar(trecho(t, 0.05, this.meio));
    const abre = vaivem(trecho(t, this.abre, this.dura));
    const fora = (1 - fecha + abre) * (w / 2 + 40 * u);
    g.save();
    g.translate(0, tranco(t, this.meio, 14 * u, 0.3));
    porta(g, -fora, w / 2 + 1, h, u, -1);
    porta(g, w / 2 + fora, w / 2 + 1, h, u, 1);
    const s = t - this.meio;
    if (s >= 0 && abre < 0.2) {
      const some = 1 - abre * 5;
      const tema = temaDoMundo(n);
      const cy = h * 0.42;
      const r = Math.min(105 * u, h * 0.2);
      // poeira da batida
      for (let k = 0; k < 10; k++) {
        const p = trecho(s, 0, 0.4);
        const y = ((k + 0.5) / 10 + Math.sin(k * 7) * 0.04) * h;
        const x = w / 2 + (k % 2 ? 1 : -1) * p * (70 + (k % 3) * 55) * u;
        if (p < 1) nuvem(g, x, y - p * 40 * u, (1 - p) * (22 + (k % 3) * 12) * u, k, '#f6dca4');
      }
      const bate = quicar(trecho(s, 0.05, 0.32));
      if (s > 0.05) {
        estrela(g, w / 2, cy, r * 1.55 * bate * some, tema.faixa, s * 0.8, 6 * u, 12, 0.74);
        emblema(g, n, w / 2, cy, r * bate * some);
      }
      const p = quicar(trecho(s, 0.28, 0.55)) * some;
      if (p > 0) {
        const nome = emLinhas(m.nome.toUpperCase(), h > w ? 11 : 30);
        const base = cy + r * 1.5 + 36 * u;
        texto(g, `MUNDO ${n}`, w / 2, base, 30 * u, { cor: OURO, escala: p });
        nome.forEach((l, k) => texto(g, l, w / 2, base + (48 + k * 50) * u, 48 * u, { cor: '#fff', max: w * 0.92, escala: p }));
      }
    }
    g.restore();
  },
};
