// 4. Escuna Metida: fina, de vela penteada e um cisne de nariz empinado na proa.
import { bandeira, bola, caixa, cil, cone, estais, mastro, pendurada, tecido, tubo, velaTriangular } from '../cascos.js';
import { ESCURO, OURO, bracear } from './comum.js';

const PENA = '#ffffff';

function cisne(o, m) {
  const antes = o.solido.length;
  const { conves, largo, planta } = m;
  const meio = m.meio + 0.45; // à frente, para não bater na arma de proa
  const y = conves(1) - 0.15;
  const pescoco = [[meio - 0.6, y - 0.1, 0], [meio + 0.55, y + 0.25, 0], [meio + 0.55, y + 0.95, 0], [meio + 0.4, y + 1.45, 0], [meio + 0.7, y + 1.75, 0]];
  o.solido.push(tubo(pescoco, 0.2, PENA, 14), bola(0.33, PENA, { x: meio + 0.78, y: y + 1.8, sx: 1.15 }, 1), bola(0.34, PENA, { x: meio - 0.45, y: y - 0.05, sx: 1.4, sy: 0.9 }, 1));
  // bico para o céu
  o.solido.push(cone(0.17, 0.62, '#ff9d2e', { x: meio + 1.24, y: y + 2.1, rz: -0.95 }, 6), bola(0.15, ESCURO, { x: meio + 1.02, y: y + 1.94, sz: 1.15 }, 0));
  // olhos fechados de quem não se mistura
  for (const l of [1, -1]) {
    o.solido.push(tubo([[meio + 0.72, y + 1.94, l * 0.3], [meio + 0.86, y + 1.87, l * 0.32], [meio + 1.0, y + 1.97, l * 0.24]], 0.035, ESCURO, 6));
    // topete e asas
    o.solido.push(tubo([[meio + 0.72, y + 2.05, l * 0.06], [meio + 0.45, y + 2.38, l * 0.12], [meio + 0.15, y + 2.22, l * 0.2]], 0.06, OURO, 8));
    for (let k = 0; k < 4; k++) {
      const s = 0.72 - k * 0.17;
      o.solido.push(cone(0.24 - k * 0.025, 1.25 - k * 0.14, k % 2 ? '#e8f1ff' : PENA, { x: s * m.meio - 0.3, y: conves(s) + 0.2 + k * 0.05, z: l * (planta(s) * largo * 1.08 + 0.06), rz: Math.PI / 2 - 0.22, ry: l * 0.14, sz: 0.3 }, 4));
    }
  }
  // o ego: tudo um palmo maior, a partir da base do pescoço
  for (const g of o.solido.slice(antes)) g.translate(-m.meio, -y, 0).scale(1.18, 1.18, 1.18).translate(m.meio, y, 0);
}

// topete: mecha de pano que sobe e enrola para a frente no alto do mastro
function topete(o, x, y, cor) {
  tecido(o.pano, 16, 1, (u, v) => {
    const a = u * Math.PI * 1.6;
    const r = 0.55 * (1 - u * 0.55);
    return [x - 0.55 + Math.cos(Math.PI - a) * r, y + Math.sin(a) * r, (v - 0.5) * 0.5 * (1 - u * 0.8)];
  }, () => cor, () => [0, 0, 0], (u) => u * 0.3);
}

export default {
  forma: { popa: 0.55, meio: -0.1, bico: 1.6, base: 0.55, sobeProa: 0.5, sobePopa: 0.35, borda: 0.22 },
  paleta: { faixa: '#ffffff', borda: '#ffc933', corrimao: '#2f6fd0', fundo: '#1f3d70', tabua: '#f0c98a', tabua2: '#e2b36c' },
  balanco: { forca: 0.6, torto: 0, rolo: 0.028, arfa: 0.018, ritmo: 1.9 },
  desenho(o, navio, m) {
    const { meio, largo, conves, planta } = m;
    cisne(o, m);
    for (const l of [1, -1]) o.solido.push(tubo([-1, -0.5, 0, 0.45, 0.85].map((s) => [s * meio * 0.98, conves(s) * 0.55, l * planta(s) * largo * 1.075]), 0.05, OURO, 14));
    const x = meio * 0.2;
    const x2 = -meio * 0.42;
    mastro(o, x, conves(0.2), 3.9, 0.14, '#e8d8b0');
    mastro(o, x2, conves(-0.4), 3.7, 0.12, '#e8d8b0');
    bracear(o, x, 0, 1.75, 0.3, () => velaTriangular(o, x - 0.08, 1.75, 3.55, meio * 0.68, 0.8, navio.vela, navio.cor));
    bracear(o, x2, 0, 1.5, 0.3, () => velaTriangular(o, x2 - 0.06, 1.5, 3.4, meio * 0.62, 0.8, navio.vela, navio.cor));
    topete(o, x2 + 0.5, 3.75, navio.vela);
    estais(o, x, 3.9, m);
    // bujarrona da mastreação ao pescoço do cisne
    tecido(o.pano, 6, 6, (u, v) => [x + 0.12 + (meio + 0.3 - x) * u * (1 - v), conves(1) + 0.9 + (3.4 - conves(1) - 0.9) * v, -Math.sin(Math.PI * u) * (1 - v) * 0.35],
      (u, v, i, j) => (j === 0 ? navio.cor : navio.vela), (u, v) => [0, 0, -Math.sin(Math.PI * u) * (1 - v) * 0.2]);
    // popa de gente fina: arco dourado e lanternas
    o.solido.push(tubo([[-meio, conves(-1) + 0.2, -planta(-1) * largo], [-meio - 0.45, conves(-1) + 0.7, 0], [-meio, conves(-1) + 0.2, planta(-1) * largo]], 0.09, OURO, 14), bola(0.16, OURO, { x: -meio - 0.45, y: conves(-1) + 0.78 }, 1));
    for (const l of [1, -1]) pendurada(o, -meio - 0.28, conves(-1) + 0.32, l * planta(-1) * largo * 1.02, '#fff0a0', 0.15);
    o.solido.push(cil(0.2, 0.14, 0.3, '#d8503a', { x: -meio * 0.62, y: conves(-0.6) + 0.15, z: -largo * 0.3 }, 9), bola(0.24, '#58c46b', { x: -meio * 0.62, y: conves(-0.6) + 0.46, z: -largo * 0.3 }, 0));
    o.solido.push(caixa(0.9, 0.04, 0.55, '#8e4fd0', { x: meio * 0.45, y: conves(0.45) + 0.02 }), caixa(0.98, 0.03, 0.63, OURO, { x: meio * 0.45, y: conves(0.45) + 0.01 }));
    return {
      mastros: { mastro: { x, topo: 3.9 } },
      capitao: { x: -meio * 0.52, z: largo * 0.4 },
      tripulante: { x: meio * 0.46, z: largo * 0.42 },
      reliquia: { x: meio * 0.45, z: -largo * 0.45 },
    };
  },
};
