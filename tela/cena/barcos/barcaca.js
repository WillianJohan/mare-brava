// 3. Barcaça Rabugenta: um caixote de mau humor, com pneus nos lados e chaminé de fogão.
import { aro, bandeira, bola, caixa, cil, cone, pendurada, barrilete, tubo } from '../cascos.js';
import { ESCURO, MADEIRA, OURO, cara, chapa, remendo } from './comum.js';

export default {
  forma: { popa: 0.9, meio: 0.1, bico: 7, bicoMin: 0.82, base: 0.55, sobeProa: 0.1, sobePopa: 0.1, borda: 0.28, barriga: 1.04 },
  paleta: { faixa: '#ffe9b8', borda: '#2f6b4b', corrimao: '#8a5530', fundo: '#3a3048' },
  balanco: { forca: 0.7, torto: 0, rolo: 0.035, arfa: 0.012, ritmo: 1.8 },
  desenho(o, navio, m) {
    const { meio, largo, conves, planta } = m;
    const larg = planta(1) * largo * 2;
    // a testa: um para-choque de madeira com a cara emburrada
    o.solido.push(
      caixa(0.7, 0.66, larg * 0.92, '#6bbd88', { x: meio + 0.3, y: 0.38 }),
      caixa(0.82, 0.14, larg * 1.04, '#2f6b4b', { x: meio + 0.3, y: 0.06 }),
    );
    cara(o, meio + 0.66, 0.7, 0, 1.6, 'bravo', '#6bbd88', 1.05);
    // pneus velhos nos costados
    for (const l of [1, -1]) {
      for (const s of [-0.6, -0.1, 0.42]) {
        o.solido.push(aro(0.25, 0.11, '#2a2b38', { x: s * meio, y: 0.3, z: l * (planta(s) * largo * 1.13) }, 9), bola(0.09, '#c9d6e6', { x: s * meio, y: 0.3, z: l * (planta(s) * largo * 1.13) }));
      }
    }
    chapa(o, m, 0.16, 0.45, -1, 0.6, 0.4, '#c98a4a', 0.1);
    remendo(o, meio * 0.5, conves(0.5), -0.05, 0.4, 0.5, '#c98a4a', 0.2);
    // fogão com a portinha acesa e o cano torto
    const xf = -meio * 0.42;
    const zf = -largo * 0.56;
    const y = conves(-0.4);
    o.solido.push(
      caixa(0.62, 0.62, 0.62, '#343a55', { x: xf, y: y + 0.31, z: zf }), caixa(0.72, 0.09, 0.72, '#5a6284', { x: xf, y: y + 0.66, z: zf }),
      cil(0.19, 0.19, 0.95, '#2a2b38', { x: xf, y: y + 1.15, z: zf }, 9), bola(0.23, '#2a2b38', { x: xf, y: y + 1.66, z: zf }, 0),
      cil(0.19, 0.19, 0.5, '#2a2b38', { x: xf - 0.24, y: y + 1.72, z: zf, rz: Math.PI / 2 - 0.2 }, 9), cil(0.19, 0.19, 0.55, '#2a2b38', { x: xf - 0.48, y: y + 2.05, z: zf }, 9),
      cone(0.36, 0.22, '#d8503a', { x: xf - 0.48, y: y + 2.46, z: zf }, 9), aro(0.21, 0.05, '#8fa0b8', { x: xf, y: y + 1.0, z: zf, rx: Math.PI / 2 }, 9),
    );
    o.luz.push(caixa(0.07, 0.28, 0.3, '#ff8a2e', { x: xf + 0.32, y: y + 0.28, z: zf }));
    // mastro curto com o pano de mau humor
    const xm = -meio * 0.62;
    o.solido.push(cil(0.07, 0.09, 2.1, MADEIRA, { x: xm, y: y + 1.05, z: largo * 0.62 }, 6), bola(0.11, OURO, { x: xm, y: y + 2.14, z: largo * 0.62 }));
    for (const g of [0, 1]) {
      const antes = o.pano.length;
      bandeira(o, xm, y + 1.85 - g * 0.55, 1.0 - g * 0.25, 0.5, g ? '#ffe9b8' : '#d8503a', g ? '' : '#2b1d33');
      o.pano[antes].translate(0, 0, largo * 0.62);
    }
    for (const l of [1, -1]) pendurada(o, -meio - 0.24, conves(-1) + 0.3, l * planta(-1) * largo, '#ffcf4a', 0.15);
    o.solido.push(caixa(0.5, 0.42, 0.5, '#b5763c', { x: meio * 0.42, y: conves(0.4) + 0.21, z: -largo * 0.62, ry: 0.3 }), caixa(0.34, 0.3, 0.34, '#d49a55', { x: meio * 0.42, y: conves(0.4) + 0.57, z: -largo * 0.62, ry: -0.3 }));
    barrilete(o, -meio * 0.62, y, largo * 0.15);
    o.solido.push(tubo([[-meio, conves(-1) + 0.34, -largo * 0.7], [-meio - 0.3, 0.2, -largo * 0.5]], 0.04, '#f0d890', 4));
    return {
      chamine: { x: xf - 0.48, y: y + 2.55, z: zf },
      capitao: { x: -meio * 0.45, z: largo * 0.45 },
      tripulante: { x: meio * 0.42, z: largo * 0.55 },
      reliquia: { x: meio * 0.44, z: -0.05 },
    };
  },
};
