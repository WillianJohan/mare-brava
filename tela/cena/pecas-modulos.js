// Um brinquedo para cada módulo. Frente em +x, apoiado em y = 0.
import { THREE } from './base.js';
import { aro, bola, caixa, cil, cone, tubo } from './cascos.js';

const PI = Math.PI;
const FERRO = '#3a3f5c';
const MADEIRA = '#8a5530';
const CLARO = '#e2a45c';
const OURO = '#ffc933';
const PELE = '#ffc9a0';
const ESCURO = '#2b1d33';
const DEITADO = { rz: -PI / 2 };

function olhos(s, x, y, z, r = 0.07) {
  for (const l of [1, -1]) s.push(bola(r, '#ffffff', { x, y, z: l * z }), bola(r * 0.55, ESCURO, { x: x + r * 0.7, y, z: l * z }));
}
function boneco(s, x, z, tunica, chapeu, escala = 1) {
  const e = escala;
  s.push(cil(0.12 * e, 0.22 * e, 0.38 * e, tunica, { x, y: 0.2 * e, z }), bola(0.19 * e, PELE, { x, y: 0.55 * e, z }, 1));
  for (const l of [1, -1]) s.push(bola(0.035 * e, ESCURO, { x: x + 0.175 * e, y: 0.58 * e, z: z + l * 0.075 * e }));
  if (chapeu) s.push(cone(0.22 * e, 0.3 * e, chapeu, { x: x - 0.05 * e, y: 0.79 * e, z, rz: 0.25 }));
}

// cada um recebe (s: peças foscas, l: peças que brilham, c: cores do nível)
const PECAS = {
  ariete(s, l, c) {
    s.push(cil(0.2, 0.22, 1.1, MADEIRA, { x: 0.1, y: 0.3, ...DEITADO }), aro(0.22, 0.06, FERRO, { x: 0.35, y: 0.3, ry: PI / 2 }));
    s.push(bola(0.36, c.bronze, { x: 0.82, y: 0.34, sx: 1.05 }, 1), bola(0.22, '#fff0d0', { x: 1.12, y: 0.24 }, 1));
    for (const z of [1, -1]) {
      s.push(aro(0.26, 0.11, c.chifre, { x: 0.72, y: 0.46, z: z * 0.37 }, 10), cone(0.1, 0.28, c.chifre, { x: 1.02, y: 0.4, z: z * 0.4, rz: -1.9 }));
    }
    olhos(s, 1.08, 0.48, 0.17, 0.08);
  },
  balista(s, l, c) {
    s.push(caixa(0.45, 0.3, 0.45, MADEIRA, { y: 0.15 }), caixa(1.3, 0.17, 0.22, CLARO, { x: 0.15, y: 0.43 }));
    for (const z of [1, -1]) {
      s.push(tubo([[0.7, 0.45, 0], [0.62, 0.45, z * 0.45], [0.3, 0.45, z * 0.82]], 0.085, c.arco, 8), tubo([[0.3, 0.45, z * 0.82], [-0.3, 0.55, 0]], 0.025, '#fff3d6', 1), bola(0.11, OURO, { x: 0.3, y: 0.45, z: z * 0.82 }));
    }
    s.push(cil(0.06, 0.06, 1.3, '#fff3d6', { x: 0.3, y: 0.58, ...DEITADO }), cone(0.16, 0.34, c.ponta, { x: 1.08, y: 0.58, ...DEITADO }, 4));
    for (const z of [1, -1]) s.push(caixa(0.3, 0.05, 0.16, '#ffd23f', { x: -0.3, y: 0.58, z: z * 0.1, ry: z * 0.4 }));
  },
  macarico(s, l, c) {
    s.push(tubo([[-0.35, 0.05, 0], [-0.1, 0.55, 0], [0.3, 0.65, 0]], 0.24, c.dragao, 8), bola(0.36, c.dragao, { x: 0.42, y: 0.72, sx: 1.1 }, 1));
    s.push(caixa(0.62, 0.2, 0.42, c.dragao, { x: 0.8, y: 0.74, rz: 0.18 }), caixa(0.5, 0.12, 0.36, '#ffd23f', { x: 0.76, y: 0.45, rz: -0.28 }));
    l.push(bola(0.15, c.fogo, { x: 0.82, y: 0.6, sx: 1.6 }, 1), cone(0.12, 0.4, '#ffe45c', { x: 1.14, y: 0.59, ...DEITADO }));
    for (const z of [1, -1]) {
      s.push(cone(0.09, 0.45, OURO, { x: 0.18, y: 1.06, z: z * 0.22, rz: 0.8, rx: z * 0.3 }), bola(0.06, ESCURO, { x: 1.1, y: 0.85, z: z * 0.12 }));
      s.push(cone(0.2, 0.5, '#ffd23f', { x: 0.15, y: 0.65, z: z * 0.38, rx: z * PI / 2, sx: 1.2, sz: 0.25 }, 3));
      for (const k of [0.85, 1]) s.push(cone(0.04, 0.12, '#ffffff', { x: k, y: 0.62, z: z * 0.15, rz: PI }, 4));
    }
    olhos(s, 0.66, 0.96, 0.21, 0.1);
    for (const x of [-0.3, -0.05]) s.push(cone(0.09, 0.22, OURO, { x, y: 0.75 + x * 0.5, rz: 0.6 }, 4));
  },
  arpao(s, l, c) {
    s.push(cil(0.2, 0.3, 0.45, MADEIRA, { y: 0.22 }), cil(0.24, 0.24, 0.8, c.carreta, { x: 0.05, y: 0.66, ...DEITADO }), aro(0.25, 0.06, OURO, { x: 0.42, y: 0.66, ry: PI / 2 }), aro(0.25, 0.06, OURO, { x: -0.3, y: 0.66, ry: PI / 2 }));
    s.push(cil(0.08, 0.08, 0.8, '#dfe8f5', { x: 0.82, y: 0.66, ...DEITADO }), cone(0.27, 0.55, c.ponta, { x: 1.42, y: 0.66, ...DEITADO, sx: 0.55 }, 4));
    for (const z of [1, -1]) s.push(cone(0.1, 0.52, c.ponta, { x: 1.14, y: 0.66, z: z * 0.24, rz: PI / 2, ry: z * 0.6 }, 4));
    for (const k of [0, 1, 2]) s.push(aro(0.24 - k * 0.025, 0.06, '#f0d890', { x: -0.34, y: 0.08 + k * 0.11, z: 0.42, rx: PI / 2 }, 10));
  },
  canhao(s, l, c) {
    s.push(caixa(0.7, 0.24, 0.52, c.carreta, { x: -0.05, y: 0.22 }), caixa(0.35, 0.16, 0.44, c.carreta, { x: -0.18, y: 0.4 }));
    for (const x of [-0.28, 0.2]) for (const z of [1, -1]) s.push(cil(0.17, 0.17, 0.12, CLARO, { x, y: 0.17, z: z * 0.32, rx: PI / 2 }), cil(0.05, 0.05, 0.15, ESCURO, { x, y: 0.17, z: z * 0.33, rx: PI / 2 }, 6));
    s.push(cil(0.19, 0.27, 1.05, c.ferro, { x: 0.18, y: 0.56, ...DEITADO }, 10), bola(0.27, c.ferro, { x: -0.34, y: 0.56 }, 1), bola(0.11, OURO, { x: -0.62, y: 0.56 }),
      cil(0.26, 0.26, 0.16, c.aro, { x: 0.72, y: 0.56, ...DEITADO }, 10), cil(0.26, 0.26, 0.1, c.aro, { x: 0.02, y: 0.56, ...DEITADO }, 10), cil(0.14, 0.14, 0.04, '#0d0a14', { x: 0.82, y: 0.56, ...DEITADO }, 10));
  },
  metralha(s, l, c) {
    s.push(cil(0.14, 0.22, 0.34, MADEIRA, { y: 0.17 }), cil(0.34, 0.34, 0.42, c.latao, { x: -0.12, y: 0.55, ...DEITADO }, 10), aro(0.34, 0.05, ESCURO, { x: -0.12, y: 0.55, ry: PI / 2 }));
    for (let k = 0; k < 6; k++) {
      const a = (k * PI) / 3;
      const y = 0.55 + Math.sin(a) * 0.21;
      const z = Math.cos(a) * 0.21;
      s.push(cil(0.085, 0.085, 0.75, c.ferro, { x: 0.42, y, z, ...DEITADO }, 6), cil(0.055, 0.055, 0.03, '#0d0a14', { x: 0.81, y, z, ...DEITADO }, 6));
    }
    s.push(aro(0.22, 0.06, c.aro, { x: 0.68, y: 0.55, ry: PI / 2 }), cil(0.04, 0.04, 0.3, ESCURO, { x: -0.3, y: 0.55, z: 0.45, rx: PI / 2 }, 5), bola(0.09, '#d8503a', { x: -0.3, y: 0.55, z: 0.6 }));
  },
  arqueiros(s, l, c) {
    for (const [x, z] of [[0.18, 0], [-0.12, 0.42], [-0.12, -0.42]]) {
      boneco(s, x, z, c.tunica, c.capuz, 1.05);
      s.push(tubo([[x + 0.25, 0.14, z], [x + 0.45, 0.45, z], [x + 0.25, 0.76, z]], 0.04, MADEIRA, 6), tubo([[x + 0.25, 0.14, z], [x + 0.25, 0.76, z]], 0.012, '#ffffff', 1),
        cil(0.025, 0.025, 0.5, '#fff3d6', { x: x + 0.35, y: 0.45, z, ...DEITADO }, 4), cone(0.07, 0.14, c.ponta, { x: x + 0.66, y: 0.45, z, ...DEITADO }, 4));
    }
  },
  sifao(s, l, c) {
    // catapultinha com um jarro aceso
    s.push(caixa(0.8, 0.18, 0.55, MADEIRA, { y: 0.12 }));
    for (const z of [1, -1]) s.push(caixa(0.14, 0.5, 0.1, CLARO, { x: 0.15, y: 0.4, z: z * 0.24 }));
    s.push(caixa(1.0, 0.11, 0.14, CLARO, { x: -0.05, y: 0.55, rz: -0.35 }), cil(0.04, 0.04, 0.58, ESCURO, { x: 0.15, y: 0.56, rx: PI / 2 }, 5));
    s.push(bola(0.34, c.jarro, { x: -0.45, y: 0.93, sy: 1.15 }, 1), cil(0.13, 0.17, 0.18, c.jarro, { x: -0.45, y: 1.34 }), aro(0.34, 0.045, ESCURO, { x: -0.45, y: 0.93, rx: PI / 2 }));
    l.push(cone(0.17, 0.45, c.fogo, { x: -0.45, y: 1.6 }), cone(0.09, 0.3, '#ffe45c', { x: -0.37, y: 1.55, z: 0.07, rz: -0.3 }));
    s.push(bola(0.2, c.jarro, { x: 0.45, y: 0.4, z: 0.02, sy: 1.2 }, 1), cil(0.07, 0.09, 0.1, ESCURO, { x: 0.45, y: 0.66 }));
  },
  barris(s, l, c) {
    const barril = (x, y, z, rx) => {
      s.push(cil(0.25, 0.25, 0.6, c.barril, { x, y, z, rx }, 9), cil(0.29, 0.29, 0.26, c.barril, { x, y, z, rx }, 9));
      for (const d of [-0.22, 0.22]) s.push(aro(0.265, 0.035, c.aro, { x, y: y + (rx ? 0 : d), z: z + (rx ? d : 0), rx: rx ? 0 : PI / 2 }, 9));
    };
    barril(0.2, 0.3, 0.29, 0);
    barril(0.2, 0.3, -0.29, 0);
    barril(-0.3, 0.3, 0, PI / 2);
    barril(0.08, 0.86, 0, PI / 2);
    s.push(tubo([[0.08, 1.12, 0], [0.2, 1.35, 0.05], [0.38, 1.3, 0.12]], 0.025, ESCURO, 6));
    l.push(bola(0.1, '#ffe45c', { x: 0.4, y: 1.3, z: 0.13 }));
  },
  oleo(s, l, c) {
    s.push(cil(0.4, 0.4, 0.7, c.tonel, { y: 0.55, x: 0.1, rz: PI / 2 }, 10), bola(0.4, c.tonel, { x: -0.25, y: 0.55, sx: 0.45 }, 1), bola(0.4, c.tonel, { x: 0.45, y: 0.55, sx: 0.45 }, 1));
    for (const x of [-0.1, 0.3]) s.push(aro(0.41, 0.045, c.aro, { x, y: 0.55, ry: PI / 2 }, 12), caixa(0.14, 0.2, 0.7, MADEIRA, { x, y: 0.1 }));
    s.push(tubo([[0.55, 0.45, 0], [0.82, 0.45, 0], [0.9, 0.2, 0]], 0.09, c.aro, 6), bola(0.11, '#17121f', { x: 0.9, y: 0.12, sy: 1.5 }, 1), cil(0.33, 0.36, 0.05, '#17121f', { x: 0.85, y: 0.03 }, 9));
    // lula pintada na tampa
    s.push(bola(0.17, '#b58cff', { x: 0.1, y: 0.98, sy: 0.6 }, 1));
    for (const z of [-0.12, 0, 0.12]) s.push(cone(0.04, 0.24, '#b58cff', { x: -0.1, y: 0.96, z, rz: PI / 2 }, 4));
    olhos(s, 0.2, 1.06, 0.08, 0.05);
  },
  minas(s, l, c) {
    s.push(caixa(0.85, 0.12, 0.85, MADEIRA, { y: 0.07 }));
    for (const [x, y, z] of [[0.18, 0.38, 0.24], [0.18, 0.38, -0.26], [-0.3, 0.4, 0.02], [-0.02, 0.82, 0]]) {
      s.push(bola(0.25, c.mina, { x, y, z }, 1));
      for (const [dx, dy, dz, rx, rz] of [[0, 1, 0, 0, 0], [1, 0, 0, 0, -PI / 2], [-1, 0, 0, 0, PI / 2], [0, 0, 1, PI / 2, 0], [0, 0, -1, -PI / 2, 0]]) s.push(cone(0.065, 0.17, c.espinho, { x: x + dx * 0.29, y: y + dy * 0.29, z: z + dz * 0.29, rx, rz }, 4));
    }
    l.push(bola(0.09, '#ff9d2e', { x: -0.02, y: 1.2 }));
  },
  ancora(s, l, c) {
    s.push(cil(0.24, 0.24, 0.55, CLARO, { x: -0.22, y: 0.36, rx: PI / 2 }, 9));
    for (const z of [1, -1]) s.push(cil(0.32, 0.32, 0.08, MADEIRA, { x: -0.22, y: 0.36, z: z * 0.32, rx: PI / 2 }, 9));
    for (let k = 0; k < 4; k++) s.push(aro(0.09, 0.03, '#b9c4d6', { x: 0.02 + k * 0.13, y: 0.5 - k * 0.09, rx: k % 2 ? PI / 2 : 0 }, 8));
    // âncora deitada, grandona
    s.push(cil(0.09, 0.09, 0.8, c.ancora, { x: 0.82, y: 0.2, ...DEITADO }), aro(0.15, 0.055, c.ancora, { x: 0.4, y: 0.2, rx: PI / 2 }, 9), cil(0.065, 0.065, 0.56, c.ancora, { x: 0.62, y: 0.2, rx: PI / 2 }, 6));
    s.push(tubo([[0.95, 0.2, -0.5], [1.2, 0.2, -0.33], [1.27, 0.2, 0], [1.2, 0.2, 0.33], [0.95, 0.2, 0.5]], 0.1, c.ancora, 10));
    for (const z of [1, -1]) s.push(cone(0.17, 0.3, c.ancora, { x: 0.86, y: 0.2, z: z * 0.53, rz: PI / 2, ry: -z * 0.5, sy: 1 }, 4));
  },
  morteiro(s, l, c) {
    s.push(cil(0.48, 0.55, 0.18, MADEIRA, { y: 0.09 }, 10));
    for (const z of [1, -1]) s.push(caixa(0.55, 0.4, 0.13, c.carreta, { y: 0.35, z: z * 0.36 }));
    s.push(cil(0.36, 0.28, 0.75, c.ferro, { x: 0.12, y: 0.6, rz: -0.5 }, 11), aro(0.37, 0.08, c.aro, { x: 0.3, y: 0.93, rz: -0.5, rx: PI / 2 }, 12), cil(0.29, 0.29, 0.04, '#0d0a14', { x: 0.31, y: 0.95, rz: -0.5 }, 10), bola(0.28, c.ferro, { x: -0.06, y: 0.28 }, 1));
    for (const [x, z] of [[-0.42, 0.14], [-0.38, -0.18]]) s.push(bola(0.14, ESCURO, { x, y: 0.3, z }, 1));
    l.push(bola(0.09, '#ffe45c', { x: 0.36, y: 1.02 }));
  },
  mago(s, l, c) {
    s.push(cone(0.36, 0.75, c.manto, { y: 0.38 }, 9), bola(0.23, PELE, { y: 0.83 }, 1), cone(0.18, 0.4, '#ffffff', { x: 0.16, y: 0.65, rz: PI - 0.35 }));
    s.push(cil(0.42, 0.42, 0.06, c.chapeu, { y: 0.99 }, 10), cone(0.28, 0.62, c.chapeu, { x: -0.04, y: 1.3, rz: 0.18 }, 9), aro(0.24, 0.045, OURO, { y: 1.07, rx: PI / 2 }));
    olhos(s, 0.19, 0.89, 0.09, 0.055);
    l.push(bola(0.07, '#ffe45c', { x: 0.17, y: 1.27, z: 0.1 }), bola(0.05, '#ffe45c', { x: 0.1, y: 1.46, z: -0.08 }));
    s.push(cil(0.04, 0.05, 1.3, MADEIRA, { x: 0.2, y: 0.68, z: 0.4 }, 6), bola(0.09, PELE, { x: 0.2, y: 0.66, z: 0.4 }));
    l.push(bola(0.19, c.orbe, { x: 0.2, y: 1.47, z: 0.4 }, 1));
    for (const [dy, dz, r] of [[0.28, 0.08, 1], [0.1, 0.27, -1.9], [0.12, -0.24, 2]]) l.push(cone(0.05, 0.22, '#ffe45c', { x: 0.2, y: 1.47 + dy, z: 0.4 + dz, rx: r > 0.5 && r < 1.5 ? 0.2 : r }, 4));
  },
  gelo(s, l, c) {
    s.push(cone(0.38, 0.75, c.neve, { y: 0.38 }, 9), aro(0.33, 0.07, '#ffffff', { y: 0.09, rx: PI / 2 }), bola(0.23, PELE, { y: 0.83 }, 1));
    s.push(bola(0.25, '#f4fbff', { x: -0.08, y: 0.82, sy: 1.3 }, 1), cone(0.3, 0.6, c.neveChapeu, { x: -0.08, y: 1.3, rz: 0.3 }, 9), aro(0.27, 0.07, '#ffffff', { x: -0.02, y: 1.04, rx: PI / 2 }), bola(0.09, '#ffffff', { x: -0.26, y: 1.57 }));
    olhos(s, 0.19, 0.87, 0.09, 0.055);
    s.push(cil(0.04, 0.05, 1.15, '#dff4ff', { x: 0.2, y: 0.6, z: -0.4 }, 6));
    l.push(cristal(0.22, c.cristal, 0.2, 1.38, -0.4));
    for (const [x, y, z] of [[0.45, 0.75, 0.3], [-0.15, 0.6, 0.48], [0.35, 1.3, 0.2]]) l.push(cristal(0.1, '#cdf6ff', x, y, z));
  },
  vigia(s, l, c) {
    boneco(s, -0.08, 0, c.casaca, null, 1.35);
    s.push(cil(0.32, 0.32, 0.06, ESCURO, { x: -0.1, y: 0.93 }, 3), cone(0.2, 0.22, ESCURO, { x: -0.1, y: 1.05 }), bola(0.06, OURO, { x: 0.08, y: 1.03 }));
    // luneta comprida
    s.push(cil(0.09, 0.09, 0.4, c.latao, { x: 0.32, y: 0.76, ...DEITADO }), cil(0.12, 0.12, 0.34, c.latao, { x: 0.68, y: 0.76, ...DEITADO }), cil(0.14, 0.14, 0.07, ESCURO, { x: 0.86, y: 0.76, ...DEITADO }), bola(0.08, PELE, { x: 0.3, y: 0.66, z: 0.1 }));
    l.push(cil(0.1, 0.1, 0.03, '#aef4ff', { x: 0.9, y: 0.76, ...DEITADO }));
    s.push(cil(0.04, 0.04, 0.9, FERRO, { x: 0.05, y: 0.55, z: 0.36, rz: -0.5 }, 5), caixa(0.14, 0.3, 0.09, MADEIRA, { x: -0.2, y: 0.22, z: 0.36, rz: -0.5 }));
  },
  gaivotas(s, l, c) {
    for (const [r, y] of [[0.45, 0.1], [0.5, 0.2], [0.44, 0.29]]) s.push(aro(r, 0.085, y > 0.15 && y < 0.25 ? '#b5813f' : '#d9a756', { y, rx: PI / 2 }, 11));
    for (const [x, z] of [[0.1, 0.06], [-0.12, -0.08]]) s.push(bola(0.11, '#fff7e0', { x, y: 0.22, z, sy: 1.3 }));
    const ave = (x, y, z, e, asa) => {
      s.push(bola(0.2 * e, c.ave, { x, y, z, sx: 1.35 }, 1), bola(0.14 * e, c.ave, { x: x + 0.2 * e, y: y + 0.18 * e, z }, 1), cone(0.065 * e, 0.22 * e, '#ff9d2e', { x: x + 0.4 * e, y: y + 0.16 * e, z, ...DEITADO }, 4), cone(0.11 * e, 0.3 * e, c.ave, { x: x - 0.33 * e, y: y + 0.03, z, rz: PI / 2, sz: 0.5 }, 4));
      for (const lado of [1, -1]) {
        s.push(bola(0.033 * e, ESCURO, { x: x + 0.3 * e, y: y + 0.23 * e, z: z + lado * 0.09 * e }));
        s.push(cone(0.15 * e, 0.55 * e, c.asa, { x: x - 0.04, y: y + asa * 0.24 * e, z: z + lado * 0.38 * e, rx: lado * (PI / 2 - asa), sz: 0.25 }, 4));
      }
    };
    ave(0, 0.78, 0, 1.25, 0.6);
    ave(0.12, 0.45, 0.46, 0.9, 0.15);
    ave(-0.3, 0.45, -0.42, 0.85, -0.1);
  },
  bumerangue(s, l, c) {
    // um leme de navio pronto para sair rodando num suporte inclinado
    s.push(cil(0.14, 0.24, 0.4, MADEIRA, { x: -0.2, y: 0.2 }), caixa(0.7, 0.12, 0.2, CLARO, { x: 0.05, y: 0.42, rz: 0.4 }));
    const x = 0.28;
    const y = 0.72;
    s.push(aro(0.4, 0.075, c.leme, { x, y, rx: PI / 2 }, 14), bola(0.14, OURO, { x, y }, 1));
    for (let k = 0; k < 8; k++) {
      const a = (k * PI) / 4;
      s.push(cil(0.04, 0.04, 0.62, c.leme, { x: x + Math.cos(a) * 0.31, y, z: Math.sin(a) * 0.31, rz: PI / 2, ry: -a }, 4), bola(0.07, c.pino, { x: x + Math.cos(a) * 0.62, y, z: Math.sin(a) * 0.62 }));
    }
    for (const z of [1, -1]) l.push(bola(0.07, '#8ff0ff', { x: x + 0.05, y: y + 0.13, z: z * 0.09 }));
  },
  tridente(s, l, c) {
    s.push(cil(0.26, 0.34, 0.3, c.pedra, { y: 0.15 }, 9), aro(0.3, 0.06, OURO, { y: 0.3, rx: PI / 2 }));
    for (const z of [1, -1]) s.push(caixa(0.14, 0.45, 0.1, MADEIRA, { x: 0.05, y: 0.5, z: z * 0.17 }));
    // o tridente apoiado, apontando para a frente e para cima
    s.push(cil(0.07, 0.07, 1.5, c.cabo, { x: 0.1, y: 0.78, rz: -1.15 }, 6));
    s.push(caixa(0.14, 0.12, 0.78, c.ponta, { x: 0.82, y: 1.1 }));
    for (const z of [-0.33, 0, 0.33]) {
      const comprido = z ? 0.34 : 0.52;
      s.push(cil(0.055, 0.055, comprido, c.ponta, { x: 0.82 + comprido * 0.45, y: 1.1 + comprido * 0.2, z, rz: -1.15 }, 5));
      s.push(cone(0.1, 0.26, c.ponta, { x: 0.86 + comprido * 0.95, y: 1.12 + comprido * 0.43, z, rz: -1.15 }, 4));
      l.push(bola(0.055, '#9ff6ff', { x: 0.92 + comprido * 1.05, y: 1.15 + comprido * 0.47, z }));
    }
    s.push(bola(0.1, c.cabo, { x: -0.6, y: 0.47 }));
  },
  coco(s, l, c) {
    // o macaco, sentado, com um coco na mão erguida e uma pilha do lado
    s.push(bola(0.27, c.pelo, { x: -0.1, y: 0.33, sy: 1.15 }, 1), bola(0.23, c.pelo, { x: -0.04, y: 0.79 }, 1), bola(0.15, PELE, { x: 0.12, y: 0.75, sy: 0.85 }, 1));
    for (const z of [1, -1]) s.push(bola(0.1, c.pelo, { x: -0.08, y: 0.85, z: z * 0.23 }), bola(0.055, PELE, { x: -0.04, y: 0.85, z: z * 0.24 }), bola(0.11, c.pelo, { x: 0.15, y: 0.11, z: z * 0.19, sx: 1.5 }));
    olhos(s, 0.19, 0.85, 0.075, 0.05);
    s.push(tubo([[-0.3, 0.2, 0], [-0.6, 0.25, 0], [-0.66, 0.55, 0], [-0.5, 0.68, 0]], 0.055, c.pelo, 8));
    s.push(tubo([[-0.02, 0.55, -0.2], [0.02, 0.8, -0.4], [0.02, 1.1, -0.38]], 0.065, c.pelo, 6), tubo([[-0.02, 0.52, 0.2], [0.2, 0.36, 0.32]], 0.065, c.pelo, 3));
    s.push(bola(0.18, c.casca, { x: 0.02, y: 1.25, z: -0.38 }, 1), cil(0.29, 0.29, 0.07, c.lenco, { x: -0.04, y: 0.99 }, 9), bola(0.19, c.lenco, { x: -0.04, y: 0.99, sy: 0.7 }, 1));
    for (const [x, y, z] of [[0.38, 0.16, 0.3], [0.45, 0.16, -0.02], [0.4, 0.16, -0.33], [0.4, 0.4, 0.13]]) s.push(bola(0.17, c.casca, { x, y, z }, 1), bola(0.035, ESCURO, { x: x + 0.14, y: y + 0.07, z }));
  },
};
function cristal(r, cor, x, y, z) { return bola(r, cor, { x, y, z, sy: 1.7 }, 0); }

const NORMAL = { bronze: '#d98b3a', chifre: '#ffe0a0', arco: '#4f8f5a', ponta: '#dfe8f5', dragao: '#4cae4f', fogo: '#ff8a1f', ferro: FERRO, carreta: '#c9552e', aro: OURO, latao: '#e0a640', tunica: '#4f9e4a', capuz: '#2f7a46', jarro: '#d97a45', barril: '#d9602f', tonel: '#59486e', mina: '#4a4560', espinho: '#cfd6e6', ancora: '#56607e', manto: '#5b4bd1', chapeu: '#4334a8', orbe: '#8ff0ff', neve: '#7ccfff', neveChapeu: '#3f8fe0', cristal: '#bff3ff', casaca: '#d8503a', ave: '#ffffff', asa: '#aeb9cc', leme: '#b5763c', pino: '#e2a45c', pedra: '#8fb3c9', cabo: '#2f8f9a', pelo: '#8a5a38', casca: '#6e4526', lenco: '#d8503a' };
const EVOLUIDO = { ...NORMAL, bronze: '#ffd23f', chifre: '#fff6c8', arco: '#27d3d9', ponta: '#ffe45c', dragao: '#2f7de0', fogo: '#3fe8ff', ferro: '#ffbe2e', carreta: '#2f5fc9', aro: '#fff0a8', latao: '#ffd23f', tunica: '#ffb000', capuz: '#ff7a1a', jarro: '#3fae9c', barril: '#ffb000', tonel: '#ffb000', mina: '#2f5fc9', espinho: '#ffe45c', ancora: '#ffc933', manto: '#1fb5c9', chapeu: '#ffb000', orbe: '#fff27a', neve: '#d8f8ff', neveChapeu: '#27d3d9', cristal: '#ffffff', casaca: '#ffb000', ave: '#fff0b0', asa: '#ffc933', leme: '#ffc933', pino: '#fff0a8', pedra: '#2f5fc9', cabo: '#ffc933', pelo: '#e0a030', casca: '#3b2a55', lenco: '#2f5fc9' };

export function construirModulo(id, evoluido) {
  const solido = [];
  const luz = [];
  PECAS[id]?.(solido, luz, evoluido ? EVOLUIDO : NORMAL);
  return { solido, luz };
}

// cesto da gávea (o piso fica em y = 0)
export function cesto() {
  const s = [cil(0.52, 0.34, 0.16, MADEIRA, { y: -0.08 }, 10), aro(0.55, 0.07, CLARO, { y: 0.26, rx: PI / 2 }, 12)];
  for (let k = 0; k < 8; k++) { const a = (k * PI) / 4; s.push(caixa(0.09, 0.32, 0.09, '#b5763c', { x: Math.cos(a) * 0.52, y: 0.12, z: Math.sin(a) * 0.52, ry: -a })); }
  return s;
}
export const baseVazia = () => [cil(0.34, 0.38, 0.07, '#8a5a38', { y: 0.035 }, 10), aro(0.24, 0.035, '#5c3a2a', { y: 0.08, rx: PI / 2 }, 10)];
// plataforma sob a peça: melhor conforme o nível
export function plataforma(nivel, evoluido) {
  if (evoluido) return { solido: [cil(0.56, 0.62, 0.1, '#ffc933', { y: 0.02 }, 10)], luz: [aro(0.66, 0.06, '#7ff7ff', { y: 0.1, rx: PI / 2 }, 18), ...[0, 1, 2, 3].map((k) => bola(0.09, '#fff7a0', { x: Math.cos(k * PI / 2 + PI / 4) * 0.66, y: 0.12, z: Math.sin(k * PI / 2 + PI / 4) * 0.66 }))] };
  const cor = nivel >= 5 ? '#ffc933' : nivel >= 3 ? '#c9d6e6' : '#8a5a38';
  const solido = [cil(0.46, 0.52, 0.09, cor, { y: 0.02 }, 10)];
  // um pino dourado por nível acima do primeiro
  for (let k = 1; k < nivel; k++) { const a = PI + (k - (nivel) / 2) * 0.42; solido.push(bola(0.075, '#ffd23f', { x: Math.cos(a) * 0.5, y: 0.1, z: Math.sin(a) * 0.5 })); }
  return { solido, luz: [] };
}
