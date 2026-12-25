// Um pergaminho desenrola por cima de tudo e enrola de volta.
import { PAPEL, TINTA, caixa, caveira, cheio, circulo, estrela, navio, sair, texto, trecho, vaivem } from './pincel.js';

// o rolo de papel com as duas pontas de madeira
function rolo(g, w, y, r, u) {
  caixa(g, -30, y - r, w + 60, r * 2, r, '#e8c57e', 5 * u);
  g.fillStyle = '#fff3c8';
  g.fillRect(-30, y - r * 0.55, w + 60, r * 0.35);
  g.fillStyle = '#b98f4a';
  g.fillRect(-30, y + r * 0.35, w + 60, r * 0.4);
  for (const x of [10 * u, w - 10 * u]) { circulo(g, x, y, r * 1.25, '#8a5128', 5 * u); circulo(g, x, y, r * 0.55, '#d99a4e', 3 * u); }
}

export const mapa = {
  dura: 1.5, meio: 0.52, abre: 0.95,
  titulo: () => 'AO MAR!',
  desenhar(g, t, { w, h, u }) {
    const r = 30 * u;
    const desce = vaivem(trecho(t, 0, this.meio));
    const sobe = vaivem(trecho(t, this.abre, this.dura));
    const fundo = sobe > 0 ? (h + r * 3) * (1 - sobe) - r * 2 : -r * 2 + desce * (h + r * 4);
    g.save();
    g.beginPath();
    g.rect(-2, -2, w + 4, Math.max(0, fundo) + 2);
    g.clip();
    cheio(g, w, h, PAPEL);
    g.strokeStyle = '#d9b26a';
    g.lineWidth = 2 * u;
    for (let x = 30 * u; x < w; x += 74 * u) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 30 * u; y < h; y += 74 * u) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.fillStyle = '#e9c983';
    g.fillRect(0, 0, 14 * u, h);
    g.fillRect(w - 14 * u, 0, 14 * u, h);
    // ilhas e a trilha pontilhada até o X
    const ilhas = [[0.2, 0.8], [0.72, 0.68], [0.3, 0.27], [0.76, 0.17]];
    for (const [x, y] of ilhas) {
      g.beginPath(); g.ellipse(x * w, y * h, 50 * u, 28 * u, 0, 0, Math.PI * 2); g.fillStyle = '#8fd0c4'; g.fill();
      g.beginPath(); g.ellipse(x * w, y * h - 3 * u, 36 * u, 19 * u, 0, 0, Math.PI * 2); g.lineWidth = 6 * u; g.strokeStyle = TINTA; g.stroke(); g.fillStyle = '#7fbf6a'; g.fill();
    }
    g.setLineDash([2 * u, 18 * u]);
    g.lineCap = 'round';
    g.lineWidth = 9 * u;
    g.strokeStyle = '#a8321c';
    g.beginPath();
    g.moveTo(ilhas[0][0] * w, ilhas[0][1] * h);
    g.bezierCurveTo(w * 0.9, h * 0.85, w * 0.02, h * 0.4, ilhas[3][0] * w, ilhas[3][1] * h);
    g.stroke();
    g.setLineDash([]);
    texto(g, '✕', ilhas[3][0] * w, ilhas[3][1] * h, 62 * u, { cor: '#e5402a' });
    caveira(g, ilhas[2][0] * w, ilhas[2][1] * h - 30 * u, 56 * u);
    navio(g, w * 0.42, h * 0.84 + Math.sin(t * 8) * 3 * u, 70 * u, { nivel: 2, cor: '#c98a4a' });
    // rosa dos ventos
    const rx = w * (h > w ? 0.77 : 0.9);
    const ry = h * (h > w ? 0.87 : 0.76);
    circulo(g, rx, ry, 42 * u, '#fff8e4', 4 * u);
    estrela(g, rx, ry, 40 * u, '#e5402a', sair(trecho(t, 0.1, 1)) * Math.PI * 2, 3 * u, 4, 0.22);
    circulo(g, rx, ry, 6 * u, TINTA);
    texto(g, 'AO MAR!', w / 2, h * 0.47, 76 * u, { cor: '#ffab2e', max: w * 0.9, giro: -0.06, escala: 0.7 + 0.3 * sair(trecho(t, 0.2, 0.55)) });
    g.restore();
    rolo(g, w, sobe > 0 ? fundo : Math.min(h + r * 2, fundo), r, u);
  },
};
