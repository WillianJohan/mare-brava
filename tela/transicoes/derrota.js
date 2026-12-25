// A água sobe até encher a tela, com bolhas e o chapéu do capitão boiando. Depois escoa.
import { OURO, PAPEL, TINTA, caixa, caveira, cheio, circulo, emLinhas, entrar, ondas, pintar, sair, texto, trecho, vaivem } from './pincel.js';

function chapeu(g, x, y, s, giro) {
  g.save();
  g.translate(x, y);
  g.rotate(giro);
  g.beginPath();
  g.moveTo(-s, 0);
  g.quadraticCurveTo(-s * 0.55, -s * 0.2, -s * 0.5, -s * 0.5);
  g.quadraticCurveTo(0, -s * 1.15, s * 0.5, -s * 0.5);
  g.quadraticCurveTo(s * 0.55, -s * 0.2, s, 0);
  g.quadraticCurveTo(0, s * 0.42, -s, 0);
  pintar(g, '#4a2a1c', s * 0.07);
  caixa(g, -s * 0.5, -s * 0.18, s, s * 0.14, s * 0.06, OURO, s * 0.04);
  caveira(g, 0, -s * 0.52, s * 0.42);
  g.restore();
}

export const derrota = {
  dura: 2.2, meio: 0.6, abre: 1.7,
  titulo: () => 'GLUB...',
  desenhar(g, t, { w, h, u }) {
    const enche = vaivem(trecho(t, 0, this.meio));
    const escoa = entrar(trecho(t, this.abre, this.dura));
    const fora = 70 * u;
    // a linha d'água: sobe até passar do topo; na saída, desce levando tudo
    const linha = escoa > 0 ? -fora + escoa * (h + fora * 2) : h + fora - enche * (h + fora * 2);
    if (t >= this.meio && escoa === 0) cheio(g, w, h, '#15628a');
    ondas(g, w, h, linha - 14 * u, 26 * u, 150 * u, t * 120 * u, '#2a9cc0', 5 * u);
    ondas(g, w, h, linha + 16 * u, 22 * u, 110 * u, -t * 150 * u, '#15628a', 5 * u);
    // o fundo vai escurecendo em faixas chapadas
    ondas(g, w, h, linha + h * 0.62, 20 * u, 190 * u, t * 40 * u, '#0f4a6d');
    ondas(g, w, h, linha + h * 0.84, 16 * u, 130 * u, -t * 60 * u, '#0a3452');
    for (let k = 0; k < 22; k++) {
      const x = (((k * 0.618034) % 1) * w) + Math.sin(t * 6 + k) * 8 * u;
      const y = h + 30 * u - ((t * (0.35 + (k % 5) * 0.09) * h + k * 97) % (h + 60 * u));
      if (y <= linha + 30 * u) continue;
      const r = (6 + (k % 6) * 3.5) * u;
      circulo(g, x, y, r, '#8fdcf0', 2.5 * u);
      circulo(g, x - r * 0.3, y - r * 0.3, r * 0.28, '#fff');
    }
    const cy = h * 0.42;
    const sobe = sair(trecho(t, 0.25, 0.9));
    // sem cobrir a tela ainda, o chapéu boia na crista
    const chapeuY = escoa > 0 ? Math.max(cy - 40 * u, linha) : Math.max(cy - 40 * u, linha - 12 * u) + Math.sin(t * 5) * 9 * u;
    chapeu(g, w / 2 + Math.sin(t * 2.6) * 18 * u, chapeuY - (1 - sobe) * 10, 92 * u, Math.sin(t * 4) * 0.16);
    const p = sair(trecho(t, 0.55, 0.9)) * (1 - escoa);
    if (p > 0) {
      texto(g, 'GLUB, GLUB...', w / 2, cy + 68 * u, 52 * u, { cor: PAPEL, max: w * 0.92, escala: p, giro: Math.sin(t * 3) * 0.05 });
      emLinhas('o mar levou essa', h > w ? 24 : 40).forEach((l, k) => texto(g, l, w / 2, cy + (120 + k * 30) * u, 24 * u, { cor: '#bfeaf5', linha: 3 * u, escala: p, max: w * 0.9 }));
      circulo(g, w / 2 + 130 * u, chapeuY - 40 * u - (t % 0.5) * 60 * u, 7 * u, '#8fdcf0', 2 * u);
    }
    if (t < 0.08) return;
    if (linha < h) { g.fillStyle = TINTA; g.fillRect(0, h - 2, w, 2); }
  },
};
