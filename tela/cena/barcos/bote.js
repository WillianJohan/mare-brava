// 2. Bote Remendado: cada tábua de uma cor, dois remos e um guarda-chuva fazendo de vela.
import { bandeira, bola, caixa, cil, cone, malha, tubo } from '../cascos.js';
import { ESCURO, MADEIRA, OURO, chapa, remendo } from './comum.js';

function guardaChuva(o, x, pe, topo, r) {
  const cores = ['#e8483f', '#ffd23f', '#3fa3e8', '#fff3d6', '#e8483f', '#ffd23f', '#58c46b', '#fff3d6'];
  const inclina = 0.45; // para trás
  const c = Math.cos(inclina);
  const s = Math.sin(inclina);
  const cx = x - Math.sin(inclina) * (topo - pe);
  const ponto = (dx, dy, dz) => [cx + dx * c - dy * s, topo + dx * s + dy * c, dz];
  o.solido.push(tubo([[x, pe, 0], ponto(0, 0.55, 0)], 0.055, MADEIRA, 1));
  cores.forEach((cor, k) => {
    const a = (k * Math.PI) / 4;
    const b = ((k + 1) * Math.PI) / 4;
    const meio = (a + b) / 2;
    const beira = (g, raio, y) => ponto(Math.cos(g) * raio, y, Math.sin(g) * raio);
    const topoDoPano = ponto(0, 0.45, 0);
    malha(o.solido, topoDoPano, beira(b, r, 0), beira(meio, r * 0.88, 0.04), beira(a, r, 0), cor);
    o.solido.push(cone(0.04, 0.14, ESCURO, { x: beira(a, r, 0)[0], y: beira(a, r, 0)[1] - 0.04, z: beira(a, r, 0)[2], rx: Math.PI }, 4));
  });
  o.solido.push(bola(0.09, OURO, { x: ponto(0, 0.56, 0)[0], y: ponto(0, 0.56, 0)[1] }));
}

export default {
  forma: { popa: 0.72, meio: -0.05, bico: 2.1, base: 0.42, sobeProa: 0.3, sobePopa: 0.16, borda: 0.27, barriga: 1.08 },
  porte: 0.82,
  paleta: { faixa: '#e2a45c', borda: '#7a4a2b', corrimao: '#f0c27a', fundo: '#4a3a55' },
  balanco: { forca: 0.95, torto: 0.02, rolo: 0.07, arfa: 0.025, ritmo: 2.7 },
  desenho(o, navio, m) {
    const { meio, largo, conves, planta } = m;
    chapa(o, m, 0.35, 0.34, 1, 0.75, 0.46, '#e8483f', 0.12);
    chapa(o, m, -0.45, 0.3, 1, 0.6, 0.5, '#ffd23f', -0.18);
    chapa(o, m, 0.1, 0.32, -1, 0.85, 0.44, '#3fa3e8', -0.1);
    chapa(o, m, -0.62, 0.36, -1, 0.5, 0.4, '#58c46b', 0.22);
    remendo(o, meio * 0.45, conves(0.45), largo * 0.28, 0.55, 0.42, '#3fa3e8', 0.35);
    remendo(o, -meio * 0.28, conves(-0.3), -largo * 0.1, 0.5, 0.5, '#e8483f', -0.4);
    // os dois remos na água
    for (const l of [1, -1]) {
      const x = -meio * 0.32;
      const y = conves(-0.3) + 0.3;
      o.solido.push(
        tubo([[x + 0.25, y + 0.15, l * largo * 0.55], [x - 0.55, 0.12, l * (largo + 1.05)]], 0.06, '#e2b36c', 1),
        caixa(0.34, 0.07, 0.62, l > 0 ? '#e8483f' : '#3fa3e8', { x: x - 0.68, y: 0.06, z: l * (largo + 1.22), ry: -l * 0.66 }),
        bola(0.09, ESCURO, { x, y, z: l * planta(-0.3) * largo }),
      );
    }
    guardaChuva(o, -meio * 0.68, conves(-0.7), 2.2, 1.0);
    // bandeirona para um barquinho desses
    const xb = meio * 0.48;
    const zb = -largo * 0.8;
    o.solido.push(cil(0.035, 0.045, 1.6, MADEIRA, { x: xb, y: conves(0.5) + 0.8, z: zb }, 5), bola(0.08, OURO, { x: xb, y: conves(0.5) + 1.63, z: zb }));
    const antes = o.pano.length;
    bandeira(o, xb, conves(0.5) + 1.36, 0.85, 0.46, '#8e4fd0', OURO);
    o.pano[antes].translate(0, 0, zb);
    return {
      capitao: { x: -meio * 0.7, z: 0.3 },
      tripulante: { x: -meio * 0.36, z: -0.3, tam: 1 },
    };
  },
};
