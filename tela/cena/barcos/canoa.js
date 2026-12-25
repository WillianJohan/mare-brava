// 1. Canoa Cansada: torta, remendada, fazendo água e dormindo em pé.
import { aro, bola, caixa, cil, cone, tubo } from '../cascos.js';
import { ESCURO, MADEIRA, cara, chapa, remendo } from './comum.js';

// letra "z" do ronco
function z(o, x, y, pz, t) {
  for (const g of [caixa(0.34, 0.1, 0.1, '#ffffff', { y: 0.17 }), caixa(0.46, 0.1, 0.1, '#ffffff', { rz: 0.8 }), caixa(0.34, 0.1, 0.1, '#ffffff', { y: -0.17 })]) {
    // deitado, para ler de cima em qualquer rumo
    o.luz.push(g.scale(t, t, t).rotateX(-Math.PI / 2).translate(x, y, pz));
  }
}

export default {
  forma: { popa: 0.08, meio: 0, bico: 1.9, base: 0.34, sobeProa: 0.42, sobePopa: 0.42, borda: 0.2 },
  porte: 0.72,
  paleta: { faixa: '#8f5f35', borda: '#6b4428', corrimao: '#c99a5e', fundo: '#4d3524', tabua: '#c69256', tabua2: '#a9743f', dentro: '#7d5130' },
  balanco: { forca: 1.15, torto: 0.09, rolo: 0.11, arfa: 0.035, ritmo: 2.4 },
  desenho(o, navio, m) {
    const { meio, largo, conves } = m;
    const chao = conves(0);
    // cabeça sonolenta na proa
    const cy = conves(1) + 0.28;
    o.solido.push(cil(0.13, 0.17, 0.4, '#8f5f35', { x: meio - 0.02, y: cy - 0.25, rz: -0.2 }, 7), bola(0.45, '#d9aa6e', { x: meio + 0.1, y: cy + 0.1 }, 1));
    cara(o, meio + 0.33, cy + 0.55, 0, 1.45, 'sono', '#c99a5e', 1.05);
    z(o, meio + 0.5, cy + 0.9, -0.5, 0.8);
    z(o, meio + 0.35, cy + 1.4, -0.95, 1.1);
    z(o, meio + 0.1, cy + 1.95, -1.45, 1.45);
    // remendos
    chapa(o, m, 0.3, 0.3, 1, 0.6, 0.36, '#d8503a', 0.2);
    chapa(o, m, -0.35, 0.28, -1, 0.5, 0.34, '#5b8fc9', -0.25);
    remendo(o, meio * 0.36, chao, 0.05, 0.42, 0.34, '#d8503a', 0.5);
    // poça de água no fundo
    o.luz.push(cil(0.34, 0.34, 0.03, '#6fd0ee', { x: -meio * 0.3, y: conves(-0.3) + 0.03, sx: 1.3 }, 9));
    // remo quebrado: o cabo atravessado e a pá largada na frente
    o.solido.push(tubo([[-meio * 0.34, chao + 0.3, -largo * 0.4], [-meio * 0.18, chao + 0.36, largo * 1.75]], 0.06, '#e2b36c', 1));
    for (const [dx, dz, r] of [[0, 0.02, 0], [-0.07, -0.03, 0.4], [0.07, -0.02, -0.4]]) o.solido.push(cone(0.045, 0.2, '#f5d9a0', { x: -meio * 0.18 + dx, y: chao + 0.36, z: largo * 1.82 + dz, rx: Math.PI / 2, rz: r }, 4));
    o.solido.push(caixa(0.55, 0.06, 0.26, '#e2b36c', { x: meio * 0.62, y: conves(0.62) + 0.06, z: -0.12, ry: 0.5 }), caixa(0.3, 0.07, 0.1, '#c99a5e', { x: meio * 0.45, y: conves(0.45) + 0.06, z: -0.03, ry: 0.5 }));
    // o coitado tirando água com o balde
    const x = -meio * 0.62;
    const y = conves(-0.62);
    o.solido.push(
      cil(0.17, 0.27, 0.42, '#6f9ec4', { x, y: y + 0.28, z: 0, rz: -0.25 }, 8), bola(0.24, '#f0bc92', { x: x + 0.1, y: y + 0.66 }, 1),
      bola(0.05, ESCURO, { x: x + 0.32, y: y + 0.66, z: 0.09 }), bola(0.05, ESCURO, { x: x + 0.32, y: y + 0.66, z: -0.09 }),
      cone(0.42, 0.28, '#e8c65a', { x: x + 0.07, y: y + 0.9, rz: 0.12 }, 9),
      tubo([[x, y + 0.45, 0.2], [x + 0.2, y + 0.4, 0.5]], 0.06, '#6f9ec4', 1),
      cil(0.2, 0.14, 0.28, '#b9c4d6', { x: x + 0.2, y: y + 0.45, z: 0.62, rx: 0.9 }, 9), aro(0.2, 0.025, ESCURO, { x: x + 0.2, y: y + 0.54, z: 0.73, rx: 0.9 + Math.PI / 2 }, 9),
      cil(0.03, 0.03, 0.5, MADEIRA, { x: -meio - 0.02, y: conves(-1) + 0.35 }, 5),
    );
    o.solido.push(caixa(0.28, 0.2, 0.03, '#f0e4c8', { x: -meio - 0.16, y: conves(-1) + 0.46, rz: -0.35 }));
    return {
      agua: { x: x + 0.2, z: largo + 0.35 },
      // empenada: as pontas puxam para um lado
      entortar(tudo) {
        for (const lista of [tudo.solido, tudo.luz]) {
          for (const g of lista) {
            const p = g.attributes.position;
            for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 0.26 * (p.getX(i) / meio) ** 2 - 0.07);
          }
        }
      },
    };
  },
};
