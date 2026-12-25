// 5. Galeão Encrenqueiro: canhões para os lados, cicatrizes por todo canto e um touro valentão na frente.
import { aro, bandeira, barrilete, bola, caixa, cil, cone, estais, flamula, mastro, tubo, velaRedonda } from '../cascos.js';
import { ESCURO, MADEIRA, OURO, OSSO, bracear, canhoneira, castelo, chapa, espinho } from './comum.js';

const FERRO = '#8fa0b8';

// corte costurado, deitado no chão
function cicatriz(o, x, y, z, comp, giro) {
  o.solido.push(caixa(comp, 0.05, 0.08, '#5a2018', { x, y: y + 0.03, z, ry: giro }));
  for (let k = -2; k <= 2; k++) o.solido.push(caixa(0.07, 0.06, 0.34, ESCURO, { x: x + Math.cos(giro) * k * comp * 0.2, y: y + 0.035, z: z - Math.sin(giro) * k * comp * 0.2, ry: giro + 0.25 }));
}

function touro(o, m) {
  const { meio, conves } = m;
  const x = meio + 0.65;
  const y = conves(1) - 0.2;
  o.solido.push(
    bola(0.62, '#6b3b2e', { x, y, sx: 1.05 }, 1), bola(0.38, '#d9a58a', { x: x + 0.45, y: y - 0.2, sz: 1.2 }, 1),
    aro(0.19, 0.055, OURO, { x: x + 0.82, y: y - 0.34, ry: Math.PI / 2 }, 10), caixa(0.12, 0.07, 0.5, ESCURO, { x: x + 0.74, y: y - 0.4 }),
  );
  for (const l of [1, -1]) {
    o.solido.push(
      tubo([[x - 0.1, y + 0.4, l * 0.4], [x - 0.05, y + 0.45, l * 1.05], [x + 0.45, y + 0.75, l * 1.3], [x + 0.9, y + 1.05, l * 1.15]], 0.14, OSSO, 12),
      cone(0.14, 0.4, OSSO, { x: x + 1.02, y: y + 1.14, z: l * 1.1, rz: -0.9 }, 5),
      bola(0.16, '#ffffff', { x: x + 0.42, y: y + 0.27, z: l * 0.33 }, 1), bola(0.085, '#c22f2f', { x: x + 0.55, y: y + 0.28, z: l * 0.31 }),
      caixa(0.22, 0.13, 0.5, ESCURO, { x: x + 0.45, y: y + 0.47, z: l * 0.3, rx: -l * 0.5 }),
      bola(0.075, ESCURO, { x: x + 0.8, y: y - 0.13, z: l * 0.19 }), cone(0.07, 0.24, OSSO, { x: x + 0.72, y: y - 0.34, z: l * 0.3 }, 4),
    );
  }
  o.solido.push(tubo([[x + 0.5, y + 0.55, 0.12], [x + 0.62, y + 0.14, 0.52]], 0.035, '#f0a0a0', 1));
}

export default {
  forma: { popa: 0.82, meio: -0.05, bico: 2.3, base: 0.72, sobeProa: 0.4, sobePopa: 0.25, borda: 0.3, barriga: 1.1 },
  paleta: { faixa: '#4a2230', borda: '#3d2638', corrimao: '#d9973a', fundo: '#2c1a2c' },
  balanco: { forca: 0.5, torto: 0, rolo: 0.018, arfa: 0.01, ritmo: 1.5 },
  desenho(o, navio, m) {
    const { meio, largo, conves, planta } = m;
    const y1 = castelo(o, m, -0.58, 0.75, { parede: navio.cor, frente: '#7c2f22', moldura: '#d9973a', luz: '#ffe98a', lanterna: '#ffb03a' });
    touro(o, m);
    for (const l of [1, -1]) {
      for (const s of [-0.42, -0.14, 0.16, 0.45]) canhoneira(o, m, s, 0.45, l, '#7c2f22', OURO);
      for (const s of [0.66, 0.8]) espinho(o, s * meio, conves(s) + 0.2, l * planta(s) * largo * 1.2, l * Math.PI / 2, 0, FERRO, 1.1);
    }
    chapa(o, m, 0.66, 0.6, 1, 0.8, 0.5, FERRO, 0.3);
    chapa(o, m, -0.68, 0.7, -1, 0.7, 0.55, FERRO, -0.2);
    cicatriz(o, meio * 0.5, conves(0.5), -largo * 0.1, 1.1, 0.6);
    cicatriz(o, -meio * 0.28, conves(-0.3), largo * 0.18, 0.9, -0.8);
    const x = meio * 0.2;
    const x2 = -meio * 0.38;
    mastro(o, x, conves(0.2), 4.2, 0.19);
    mastro(o, x2, conves(-0.35), 4.6, 0.19);
    // um X de briga numa vela, remendos na outra
    bracear(o, x, 0.45, 2.25, 0.55, () => velaRedonda(o, x, 2.25, 3.65, largo * 1.75, navio.vela, navio.cor, (p, q) => Math.abs(Math.abs(p) - Math.abs(q) * 1.05) < 0.25 && Math.abs(q) < 0.85, '#8c2b1e'));
    bracear(o, x2, 0.45, 2.55, 0.55, () => velaRedonda(o, x2, 2.55, 4.05, largo * 1.65, navio.cor, null, (p, q) => (p > 0.35 && p < 1.05 && q < -0.15 && q > -0.85) || (p < -0.3 && p > -1.0 && q > 0.25 && q < 0.8), navio.vela));
    estais(o, x, 4.2, m);
    estais(o, x2, 4.6, m);
    bandeira(o, x2, 5.15, 1.35, 0.75, ESCURO, '#ffffff');
    o.solido.push(cil(0.05, 0.05, 0.7, MADEIRA, { x: x2, y: 5.0 }, 5), tubo([[meio * 0.8, conves(0.8) + 0.3, 0], [meio + 0.1, conves(1) + 1.5, 0]], 0.11, MADEIRA, 1));
    flamula(o, meio + 0.1, conves(1) + 1.6, 0.9, navio.cor);
    barrilete(o, meio * 0.56, conves(0.55), largo * 0.28);
    for (const [dx, dz, dy] of [[0, 0, 0], [0.24, 0, 0], [0.12, 0.2, 0], [0.12, 0.07, 0.18]]) o.solido.push(bola(0.13, '#2a2b38', { x: -meio * 0.26 + dx, y: conves(-0.25) + 0.13 + dy, z: -largo * 0.36 + dz }, 1));
    return {
      mastros: { mastro: { x, topo: 4.2 } },
      popaY: y1,
      capitao: { x: -meio * 0.62, z: largo * 0.55, y: y1 },
      tripulante: { x: meio * 0.44, z: largo * 0.5 },
      reliquia: { x: meio * 0.42, z: -largo * 0.48 },
    };
  },
};
