// 6. Terror dos Sete Mares: preto-roxo e ouro, caveira de olhos acesos, correntes e velas rasgadas.
import { bandeira, bola, caixa, cil, cone, estais, flamula, mastro, pendurada, tecido, tubo } from '../cascos.js';
import { ESCURO, OSSO, OURO, bracear, canhoneira, castelo, corrente, espinho } from './comum.js';

const ROXO = '#6a35a8';
const BRASA = '#7dff5a';

function caveira(o, m) {
  const { meio, conves } = m;
  const s = [];
  const aceso = [];
  // montada de frente para +x e depois levantada para o céu
  s.push(bola(0.92, OSSO, { sx: 0.92, sz: 1.05 }, 1), bola(0.5, OSSO, { x: 0.3, y: -0.52, sz: 1.15, sy: 0.75 }, 1), caixa(0.55, 0.22, 0.82, '#e8d5a8', { x: 0.35, y: -1.02 }));
  for (const l of [1, -1]) {
    s.push(bola(0.3, '#170f24', { x: 0.68, y: 0.06, z: l * 0.36, sx: 0.7 }, 1), caixa(0.26, 0.14, 0.62, OSSO, { x: 0.74, y: 0.4, z: l * 0.37, rx: -l * 0.42 }));
    aceso.push(bola(0.17, BRASA, { x: 0.86, y: 0.04, z: l * 0.35 }, 1), bola(0.075, '#f4ffd0', { x: 1.0, y: 0.05, z: l * 0.35 }));
    s.push(
      tubo([[-0.1, 0.55, l * 0.6], [-0.15, 0.95, l * 1.25], [0.4, 1.25, l * 1.5], [1.0, 1.2, l * 1.35]], 0.19, OURO, 12),
      cone(0.19, 0.55, OURO, { x: 1.18, y: 1.18, z: l * 1.28, rz: -1.7 }, 5),
    );
  }
  s.push(cone(0.12, 0.26, '#170f24', { x: 0.84, y: -0.3, rz: Math.PI }, 3));
  for (let k = -3; k <= 3; k++) s.push(cone(0.075, 0.26, OSSO, { x: 0.66, y: -0.82, z: k * 0.12, rz: Math.PI }, 4), cone(0.06, 0.18, OSSO, { x: 0.63, y: -0.9, z: k * 0.12 + 0.06 }, 4));
  const por = (lista, g) => lista.push(g.rotateZ(0.5).translate(meio + 1.05, conves(1) - 0.05, 0));
  for (const g of s) por(o.solido, g);
  for (const g of aceso) por(o.luz, g);
}

// vela grande de listras com a barra esfarrapada; a do mestre leva a caveira
function vela(o, x, y0, y1, larg, comCaveira) {
  const bojo = (u, v) => Math.sin(Math.PI * u) * Math.sin(Math.PI * (0.1 + v * 0.8));
  const nu = 18;
  const nv = 14;
  const dente = (u) => (Math.round(u * nu) % 2 ? 0.34 : 0) + (Math.round(u * nu) % 5 === 0 ? 0.18 : 0);
  const disco = (p, q, a, b, r) => Math.hypot(p - a, q - b) < r;
  tecido(o.pano, nu, nv, (u, v) => [x + 0.2 + bojo(u, v) * 0.42, y0 + (y1 - y0) * v + (v < 0.01 ? dente(u) : 0), (u - 0.5) * larg * (1 - v * 0.2)],
    (u, v, i, j) => {
      const p = (u - 0.5) * 3.2;
      const q = (v - 0.5) * 2.7;
      if (comCaveira) {
        const cranio = disco(p, q, 0, 0.22, 0.7) || (Math.abs(p) < 0.36 && q < 0 && q > -0.72);
        if (cranio) return disco(Math.abs(p), q, 0.3, 0.18, 0.21) || disco(p, q, 0, -0.14, 0.11) ? '#170f24' : OSSO;
        if (q < -0.55 && Math.abs(Math.abs(q + 0.75) - Math.abs(p) * 0.38) < 0.15) return OSSO;
        return i < 2 || i >= nu - 2 || j === nv - 1 ? OURO : ROXO;
      }
      return j === nv - 1 ? OURO : Math.floor(i / 3) % 2 ? ROXO : OURO;
    }, (u, v) => [bojo(u, v) * 0.3, 0, 0]);
  o.solido.push(cil(0.09, 0.09, larg * 0.95, ESCURO, { x: x + 0.14, y: y1, rx: Math.PI / 2 }, 6));
  for (const l of [1, -1]) o.solido.push(cone(0.13, 0.42, OURO, { x: x + 0.14, y: y1, z: l * larg * 0.52, rx: l * Math.PI / 2 }, 5));
}

export default {
  forma: { popa: 0.8, meio: 0, bico: 2.5, base: 0.9, sobeProa: 0.45, sobePopa: 0.35, borda: 0.34, barriga: 1.12 },
  paleta: { faixa: '#ffc933', borda: '#1f1430', corrimao: '#ffc933', fundo: '#160f26', tabua: '#7a5478', tabua2: '#684668', dentro: '#3d2a52' },
  balanco: { forca: 0.25, torto: 0, rolo: 0.006, arfa: 0.005, ritmo: 1.1 },
  desenho(o, navio, m) {
    const { meio, largo, conves, planta, f } = m;
    const y1 = castelo(o, m, -0.6, 0.95, { parede: navio.cor, frente: '#2e1b4a', moldura: OURO, luz: BRASA, lanterna: '#a6ff5a' });
    caveira(o, m);
    const borda = (s) => planta(s) * largo * f.barriga;
    for (const l of [1, -1]) {
      for (const s of [-0.46, -0.2, 0.08, 0.36, 0.6]) canhoneira(o, m, s, 0.5, l, '#2e1b4a', OURO);
      for (const s of [-0.33, -0.06, 0.22, 0.49, 0.72]) espinho(o, s * meio, conves(s) + f.borda + 0.12, l * planta(s) * largo * 1.08, l * 0.7, 0, OSSO, 1.2);
      // correntes em festão no costado e do focinho ao casco
      for (const [a, b] of [[-0.62, -0.2], [-0.2, 0.22], [0.22, 0.66]]) corrente(o, [a * meio, conves(a) + 0.2, l * (borda(a) + 0.2)], [b * meio, conves(b) + 0.2, l * (borda(b) + 0.2)], 0.55, 6, '#c3cde0', 0.17);
      corrente(o, [0.68 * meio, conves(0.68) + 0.15, l * (borda(0.68) + 0.15)], [meio + 1.4, conves(1) - 0.45, l * 0.6], 0.55, 5, '#aeb8cc', 0.16);
      o.solido.push(tubo([-1, -0.5, 0, 0.45, 0.85].map((s) => [s * meio * 0.98, 0.14, l * borda(s) * 1.05]), 0.07, OURO, 14));
      // braseiros na amurada da proa
      const s = 0.62;
      o.solido.push(cil(0.2, 0.1, 0.3, ESCURO, { x: s * meio, y: conves(s) + 0.55, z: l * planta(s) * largo * 0.86 }, 7));
      o.luz.push(cone(0.18, 0.55, BRASA, { x: s * meio, y: conves(s) + 0.95, z: l * planta(s) * largo * 0.86 }, 6), cone(0.09, 0.34, '#eaffb0', { x: s * meio + 0.07, y: conves(s) + 0.85, z: l * planta(s) * largo * 0.86 }, 5));
    }
    const x = meio * 0.2;
    const x2 = -meio * 0.38;
    mastro(o, x, conves(0.2), 4.9, 0.24, '#3d2638');
    mastro(o, x2, conves(-0.38), 5.4, 0.24, '#3d2638');
    bracear(o, x, 0.45, 2.6, 0.6, () => vela(o, x, 2.6, 4.4, largo * 1.75, false));
    bracear(o, x2, 0.45, 2.85, 0.6, () => vela(o, x2, 2.85, 5.0, largo * 1.95, true));
    estais(o, x, 4.9, m);
    estais(o, x2, 5.4, m);
    bandeira(o, x2, 5.95, 1.6, 0.8, ESCURO, OURO);
    o.solido.push(cil(0.05, 0.05, 0.8, ESCURO, { x: x2, y: 5.75 }, 5));
    flamula(o, x, 5.35, 1.7, '#a6ff5a');
    // trono de popa: coroa de pontas sobre o espelho
    const xp = -meio - 0.2;
    o.solido.push(caixa(0.3, 0.6, planta(-1) * largo * 1.7, navio.cor, { x: xp, y: y1 }), caixa(0.4, 0.12, planta(-1) * largo * 1.85, OURO, { x: xp, y: y1 + 0.34 }), bola(0.27, OSSO, { x: xp - 0.14, y: y1 + 0.62 }, 1));
    for (const k of [-0.8, -0.4, 0.4, 0.8]) o.solido.push(cone(0.14, 0.7 - Math.abs(k) * 0.2, OURO, { x: xp, y: y1 + 0.7, z: k * planta(-1) * largo * 0.9 }, 5));
    for (const l of [1, -1]) {
      o.luz.push(bola(0.07, BRASA, { x: xp - 0.37, y: y1 + 0.66, z: l * 0.11 }));
      pendurada(o, meio * 0.45, conves(0.45) + 0.75, l * planta(0.45) * largo, '#a6ff5a', 0.17, conves(0.45));
    }
    return {
      mastros: { mastro: { x, topo: 4.9 }, mastro2: { x: x2, topo: 5.4 } },
      popaY: y1,
      capitao: { x: -meio * 0.62, z: largo * 0.55, y: y1 },
      tripulante: { x: meio * 0.44, z: largo * 0.5 },
      reliquia: { x: meio * 0.44, z: -largo * 0.5 },
    };
  },
};
