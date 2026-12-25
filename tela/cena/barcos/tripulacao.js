// Quem vai a bordo (nucleo/campanha/catalogo.js): um bonequinho por tripulante e um enfeite por relíquia.
import { aro, bola, caixa, cil, cone, tubo } from '../cascos.js';
import { ESCURO, MADEIRA, OURO } from './comum.js';

const PELE = '#ffc9a0';
const DEITADO = { rz: -Math.PI / 2 };

// [roupa, o que identifica]; frente em +x, pés em y = 0, cabeça em y = 0.78
const GENTE = {
  artilheiro: ['#e8483f', (s, l) => {
    s.push(bola(0.3, '#d8262f', { y: 0.94, sy: 0.7 }, 1), cil(0.36, 0.36, 0.05, '#d8262f', { y: 0.93 }, 10), bola(0.08, OURO, { x: 0.27, y: 0.98 }));
    s.push(bola(0.21, '#2a2b38', { x: 0.36, y: 0.42, z: 0.24 }, 1), cil(0.03, 0.03, 0.16, '#f0d890', { x: 0.36, y: 0.66, z: 0.24, rz: -0.4 }, 5));
    l.push(bola(0.08, '#ffe45c', { x: 0.42, y: 0.76, z: 0.24 }));
  }],
  cozinheiro: ['#f4f4f4', (s) => {
    s.push(cil(0.19, 0.19, 0.36, '#ffffff', { y: 1.17 }, 9), bola(0.28, '#ffffff', { y: 1.4, sy: 0.65 }, 1), bola(0.1, '#6b3b2e', { x: 0.24, y: 0.68, sz: 2 }));
    s.push(cil(0.25, 0.2, 0.09, '#343a55', { x: 0.46, y: 0.47, z: 0.28 }, 10), cil(0.04, 0.04, 0.3, '#343a55', { x: 0.2, y: 0.47, z: 0.28, ...DEITADO }, 5), bola(0.12, '#ffd23f', { x: 0.46, y: 0.53, z: 0.28, sy: 0.5 }));
  }],
  timoneiro: ['#2d6fb0', (s) => {
    s.push(cil(0.27, 0.27, 0.13, '#1f3d70', { y: 0.99 }, 9), caixa(0.22, 0.05, 0.3, '#1f3d70', { x: 0.27, y: 0.95 }));
    s.push(aro(0.3, 0.05, '#b5763c', { x: 0.45, y: 0.46, ry: Math.PI / 2 }, 10), bola(0.08, OURO, { x: 0.45, y: 0.46 }));
    for (let k = 0; k < 4; k++) s.push(caixa(0.05, 0.82, 0.05, '#b5763c', { x: 0.45, y: 0.46, rx: (k * Math.PI) / 4 }));
  }],
  contador: ['#8e4fd0', (s) => {
    s.push(bola(0.25, '#c9c9d6', { x: -0.05, y: 0.93, sy: 0.75 }, 1), bola(0.14, '#c9c9d6', { x: -0.14, y: 1.17 }, 1));
    for (const z of [0.1, -0.1]) s.push(aro(0.085, 0.022, ESCURO, { x: 0.25, y: 0.8, z, ry: Math.PI / 2 }, 8));
    for (let k = 0; k < 5; k++) s.push(cil(0.16, 0.16, 0.07, k % 2 ? '#e8a93a' : OURO, { x: 0.42, y: 0.05 + k * 0.08, z: 0.3 }, 9));
    s.push(cil(0.19, 0.19, 0.06, OURO, { x: 0.32, y: 0.6, z: -0.3, ...DEITADO }, 10));
  }],
  vigilante: ['#3a3f5c', (s) => {
    s.push(bola(0.27, '#d8262f', { x: -0.03, y: 0.93, sy: 0.65 }, 1), cone(0.09, 0.3, '#d8262f', { x: -0.3, y: 0.9, rz: 2 }, 4));
    s.push(bola(0.085, ESCURO, { x: 0.24, y: 0.8, z: 0.1 }), caixa(0.04, 0.05, 0.46, ESCURO, { x: 0.2, y: 0.87 }));
    s.push(cil(0.09, 0.11, 0.42, '#b5763c', { x: 0.44, y: 0.79, z: -0.1, ...DEITADO }, 8), cil(0.13, 0.13, 0.22, OURO, { x: 0.74, y: 0.79, z: -0.1, ...DEITADO }, 8));
  }],
  carpinteiro: ['#3f8f5a', (s) => {
    s.push(bola(0.28, '#ffd23f', { y: 0.95, sy: 0.72 }, 1), cil(0.33, 0.33, 0.05, '#ffd23f', { y: 0.93 }, 10), bola(0.18, '#c9772e', { x: 0.14, y: 0.63 }, 1));
    s.push(cil(0.05, 0.05, 0.62, MADEIRA, { x: 0.22, y: 0.68, z: 0.34, rz: -0.35 }, 6), caixa(0.4, 0.2, 0.2, '#8fa0b8', { x: 0.33, y: 0.98, z: 0.34, rz: -0.35 }));
  }],
  cantora: ['#2fb0a0', (s, l) => {
    s.push(bola(0.3, '#2fd0c0', { x: -0.08, y: 0.84 }, 1), bola(0.22, '#2fd0c0', { x: -0.22, y: 0.55, sy: 1.5 }, 1));
    s.push(cone(0.2, 0.5, '#1f8f7a', { x: -0.42, y: 0.15, rz: 1.9, sz: 1.8 }, 4));
    l.push(bola(0.13, '#ff7ab8', { x: 0.3, y: 1.32, z: 0.22, sy: 0.8 }), caixa(0.04, 0.4, 0.04, '#ff7ab8', { x: 0.3, y: 1.52, z: 0.32 }), caixa(0.04, 0.1, 0.2, '#ff7ab8', { x: 0.3, y: 1.68, z: 0.4, rx: 0.5 }));
    s.push(bola(0.07, '#c22f3a', { x: 0.24, y: 0.69, sx: 0.6 }));
  }],
  relojoeiro: ['#8a5530', (s) => {
    s.push(cil(0.3, 0.3, 0.05, ESCURO, { y: 0.97 }, 10), cil(0.2, 0.2, 0.4, ESCURO, { y: 1.2 }, 10), cil(0.21, 0.21, 0.08, '#d8503a', { y: 1.04 }, 10));
    s.push(cil(0.3, 0.3, 0.09, OURO, { x: 0.36, y: 0.46, ...DEITADO }, 14), cil(0.24, 0.24, 0.1, '#ffffff', { x: 0.37, y: 0.46, ...DEITADO }, 14),
      caixa(0.03, 0.2, 0.035, ESCURO, { x: 0.43, y: 0.54 }), caixa(0.03, 0.035, 0.15, ESCURO, { x: 0.43, y: 0.46, z: 0.06 }), aro(0.08, 0.025, OURO, { x: 0.36, y: 0.79, ry: Math.PI / 2 }, 8));
  }],
};

export function tripulante(o, id, x, y, z, tam = 1.15) {
  const quem = GENTE[id];
  if (!quem) return;
  const [roupa, adereco] = quem;
  const s = [cil(0.17, 0.3, 0.55, roupa, { y: 0.3 }, 8), bola(0.25, PELE, { y: 0.78 }, 1)];
  const l = [];
  for (const k of [1, -1]) {
    s.push(bola(0.045, ESCURO, { x: 0.23, y: 0.8, z: k * 0.095 }), tubo([[0, 0.5, k * 0.2], [0.24, 0.42, k * 0.29]], 0.065, roupa, 1), bola(0.07, PELE, { x: 0.27, y: 0.42, z: k * 0.29 }));
  }
  adereco(s, l);
  // de olho na proa, um pouco virado para fora, para mostrar a cara
  const giro = z > 0 ? -0.5 : 0.5;
  for (const g of s) o.solido.push(g.scale(tam, tam, tam).rotateY(giro).translate(x, y, z));
  for (const g of l) o.luz.push(g.scale(tam, tam, tam).rotateY(giro).translate(x, y, z));
}

const RELIQUIAS = {
  gemea: (s) => {
    for (const z of [0.18, -0.18]) s.push(bola(0.19, '#23222e', { y: 0.2, z }, 1), bola(0.09, '#ffffff', { y: 0.36, z, sy: 0.5 }), bola(0.035, '#23222e', { y: 0.41, z }));
  },
  escama: (s, l) => {
    l.push(cone(0.28, 0.6, '#ff5a2e', { y: 0.34, sx: 0.35 }, 5), cone(0.16, 0.34, '#ffd23f', { x: 0.07, y: 0.24, sx: 0.35 }, 5));
  },
  bussola: (s) => {
    s.push(aro(0.22, 0.085, '#e8483f', { y: 0.36, ry: Math.PI / 2 }, 12));
    for (const z of [0.22, -0.22]) s.push(caixa(0.18, 0.16, 0.18, '#dfe8f5', { y: 0.12, z }));
  },
  coral: (s) => {
    for (const [z, a, h] of [[0, 0, 0.62], [0.18, 0.6, 0.44], [-0.18, -0.7, 0.48]]) s.push(cil(0.06, 0.09, h, '#ff6f8f', { y: h / 2, z: z * 0.8, rx: a }, 6), bola(0.11, '#ff9ab0', { y: h, z: z * 1.7 }));
  },
  geleira: (s, l) => {
    l.push(cone(0.18, 0.62, '#bff6ff', { y: 0.32 }, 5), cone(0.12, 0.38, '#7fd8ff', { y: 0.2, z: 0.18, rx: 0.5 }, 5), cone(0.1, 0.32, '#e6fbff', { y: 0.18, z: -0.18, rx: -0.5 }, 5));
  },
  faisca: (s, l) => {
    l.push(caixa(0.12, 0.36, 0.2, '#fff04a', { y: 0.5, z: 0.08, rx: 0.5 }), caixa(0.12, 0.14, 0.34, '#fff04a', { y: 0.34 }), cone(0.11, 0.38, '#fff04a', { y: 0.17, z: -0.08, rx: 0.5 + Math.PI }, 4));
  },
  estilhaco: (s, l) => {
    s.push(cil(0.2, 0.2, 0.4, '#7a4a2b', { y: 0.2 }, 9), aro(0.21, 0.03, ESCURO, { y: 0.2, rx: Math.PI / 2 }, 9), tubo([[0, 0.4, 0], [0.1, 0.55, 0.05]], 0.025, '#f0d890', 1));
    l.push(bola(0.1, '#ff9d2e', { x: 0.12, y: 0.6, z: 0.06 }));
  },
  coroa: (s) => {
    s.push(cil(0.26, 0.23, 0.18, OURO, { y: 0.24, rx: 0.3 }, 10), bola(0.07, '#e8483f', { x: 0.25, y: 0.24 }));
    for (let k = 0; k < 5; k++) { const a = (k * Math.PI * 2) / 5; s.push(cone(0.08, 0.24, OURO, { x: Math.cos(a) * 0.21, y: 0.43 - Math.sin(a) * 0.06, z: Math.sin(a) * 0.21, rx: 0.3 }, 4)); }
  },
};

export function enfeite(o, id, x, y, z) {
  const desenho = RELIQUIAS[id];
  if (!desenho) return;
  const s = [];
  const l = [];
  desenho(s, l);
  // almofada em cima de um toco, para ler como troféu
  o.solido.push(cil(0.2, 0.26, 0.3, '#8a5530', { x, y: y + 0.15, z }, 8), cil(0.32, 0.32, 0.09, '#8e4fd0', { x, y: y + 0.34, z }, 10), aro(0.32, 0.035, OURO, { x, y: y + 0.34, z, rx: Math.PI / 2 }, 10));
  for (const g of s) o.solido.push(g.translate(x, y + 0.38, z));
  for (const g of l) o.luz.push(g.translate(x, y + 0.38, z));
}
