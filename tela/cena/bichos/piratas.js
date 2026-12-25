// Tubarão, jangada e navios piratas, mais as miudezas de pirata que os outros modelos também usam.
import { THREE } from '../base.js';
import { P, unir, esfera, cupula, bola, caixa, cone, cilindro, olho, casco, triangulos } from './pecas.js';

const lados = [-1, 1];
const DENTE = '#fff6dc', PRETO = '#17111f', OSSO = '#fff6dc', MADEIRA = '#c79a62', FERRO = '#22232f', OURO = '#f2b63a', VERMELHO = '#d93a3a';

// leva um conjunto de peças já pintadas para o lugar
const m4 = new THREE.Matrix4();
export function em(pecas, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1 }) {
  m4.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YZX')), new THREE.Vector3(s, s, s));
  return pecas.flat(3).map((g) => g.applyMatrix4(m4));
}

// barbatana de verdade: o perfil [x,y] (em pé) com espessura, que afina para a ponta
export function barbatana(perfil, espessura, cor, onde, opcoes) {
  let pts = perfil.map(([x, y]) => new THREE.Vector2(x, y));
  if (THREE.ShapeUtils.isClockWise(pts)) pts = pts.reverse();
  const ys = pts.map((p) => p.y);
  const de = Math.min(...ys), ate = Math.max(...ys);
  const meia = (p) => espessura / 2 * (1 - 0.75 * (p.y - de) / (ate - de || 1));
  const f = (p) => [p.x, p.y, meia(p)];
  const tras = (p) => [p.x, p.y, -meia(p)];
  const v = [];
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(pts, [])) {
    v.push(...f(pts[a]), ...f(pts[b]), ...f(pts[c]), ...tras(pts[a]), ...tras(pts[c]), ...tras(pts[b]));
  }
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length];
    v.push(...f(a), ...tras(a), ...tras(b), ...f(a), ...tras(b), ...f(b));
  });
  return P(triangulos(v), cor, onde, opcoes);
}

// caveira com ossos cruzados, olhando para +x, raio ~0.5
export function caveira({ ossos = true, brilho = 0.25 } = {}) {
  const p = [
    P(esfera(0.4, 7, 4), OSSO, { y: 0.08, sx: 0.55 }, { brilho }),
    P(caixa(0.2, 0.24, 0.38), OSSO, { x: 0.02, y: -0.3 }, { brilho }),
    P(cone(0.06, 0.12, 3), PRETO, { x: 0.23, y: -0.1 }),
  ];
  for (const s of lados) {
    p.push(P(new THREE.OctahedronGeometry(0.14), PRETO, { x: 0.18, y: 0.08, z: s * 0.15, sx: 0.6 }));
    if (ossos) {
      p.push(P(caixa(0.07, 0.12, 1.25), OSSO, { x: -0.1, y: -0.12, rx: s * 0.62 }, { brilho }));
      for (const k of lados) p.push(P(new THREE.OctahedronGeometry(0.13), OSSO, { x: -0.1, y: -0.12 - s * k * 0.36, z: k * 0.51 }, { brilho }));
    }
  }
  return p;
}

// vela preta com caveira, inclinada para a câmera ler de cima
export function vela(x, y, alt, larg, { listra = null, mexe = 0.1, giro = 0.55 } = {}) {
  const pano = (px, py) => [Math.max(0, 1 - Math.abs(py - y) / alt * 1.6) * mexe, 0, 0];
  const p = [P(caixa(0.07, alt, larg), '#241d30', {}, {})];
  if (listra) for (const s of lados) p.push(P(caixa(0.09, alt * 1.02, larg * 0.13), listra, { z: s * larg * 0.4 }));
  p.push(em(caveira(), { x: 0.07, s: Math.min(alt, larg) * 0.72 }));
  for (const s of lados) p.push(P(cilindro(0.055, 0.055, larg * 1.12, 4, true), MADEIRA, { y: s * alt / 2, rx: Math.PI / 2 }));
  return em(p, { x, y, rz: giro }).map((g) => {
    const a = g.attributes.position, m = g.attributes.mexe;
    for (let i = 0; i < a.count; i++) m.setX(i, m.getX(i) + pano(a.getX(i), a.getY(i))[0]);
    return g;
  });
}

// bandeirinha com a caveira dos dois lados, tremulando para trás
export function bandeira(x, y, z, comp = 0.8, alt = 0.55) {
  const tremula = (px) => [0, 0, Math.max(0, x - px) * 0.35];
  const p = [P(caixa(comp, alt, 0.05), '#241d30', { x: x - comp / 2, y, z }, { mexe: tremula })];
  for (const s of lados) {
    p.push(P(new THREE.OctahedronGeometry(alt * 0.27), OSSO, { x: x - comp / 2, y: y + alt * 0.07, z: z + s * 0.05, sz: 0.4 }, { mexe: tremula, brilho: 0.3 }));
    for (const k of lados) p.push(P(caixa(comp * 0.6, alt * 0.1, 0.03), OSSO, { x: x - comp / 2, y: y - alt * 0.22, z: z + s * 0.045, rz: k * 0.4 }, { mexe: tremula, brilho: 0.3 }));
  }
  return p;
}

// piratinha de pé na origem, olhando para +x, altura ~1.3
export function piratinha({ camisa = '#2d3f74', lenco = VERMELHO, barba = null, espada = true } = {}) {
  const p = [
    P(cilindro(0.22, 0.34, 0.55, 5), camisa, { y: 0.3 }),
    P(esfera(0.36, 6, 4), '#e8b48a', { x: 0.04, y: 0.82 }),
    P(cupula(0.39, 6, 2), lenco, { x: 0, y: 0.91, rz: 0.2 }),
    P(cone(0.12, 0.42, 3), lenco, { x: -0.48, y: 0.95, rz: 1.9 }),
    P(new THREE.OctahedronGeometry(0.085), PRETO, { x: 0.37, y: 0.87, z: 0.14 }),
    P(new THREE.OctahedronGeometry(0.14), PRETO, { x: 0.35, y: 0.88, z: -0.15, sx: 0.6 }),
    P(caixa(0.05, 0.05, 0.56), PRETO, { x: 0.33, y: 0.99, rx: 0.18 }),
  ];
  if (barba) p.push(P(bola(0.26), barba, { x: 0.2, y: 0.6, sx: 0.8, sy: 0.8 }));
  for (const s of lados) p.push(P(cilindro(0.07, 0.07, 0.42, 3, true), camisa, { x: 0.1, y: 0.42, z: s * 0.36, rx: -s * 0.8, rz: 0.5 }));
  if (espada) p.push(P(caixa(0.07, 0.75, 0.15), '#eaf2f8', { x: 0.4, y: 0.68, z: 0.55, rz: -0.55 }, { brilho: 0.2 }), P(caixa(0.12, 0.1, 0.3), OURO, { x: 0.22, y: 0.38, z: 0.55 }));
  return p;
}

// canhão deitado apontando para +x (gire com `em`)
export function canhao() {
  return [
    P(cilindro(0.13, 0.2, 0.72, 6), FERRO, { x: 0.12, y: 0.12, rz: -1.45 }),
    P(cilindro(0.17, 0.17, 0.1, 5, true), OURO, { x: 0.45, y: 0.16, rz: -1.45 }),
    P(caixa(0.36, 0.14, 0.36), '#6b4630', {}),
  ];
}

function barril(x, y, z, deitado = false) {
  const g = deitado ? { rz: Math.PI / 2 } : {};
  return [P(cilindro(0.24, 0.24, 0.52, 8), '#b5763c', { x, y, z, ...g }), P(cilindro(0.265, 0.265, 0.09, 8, true), PRETO, { x, y, z, ...g })];
}

function tubarao() {
  const nada = (x) => [0, 0, Math.max(0, -x - 0.35) * 0.55];
  const PELE = '#5f7f9e', ESCURA = '#3f5a78', BARRIGA = '#eef5f3';
  const p = [
    P(esfera(0.72, 9, 6), PELE, { x: 0.05, y: 0.42, sx: 1.45, sy: 0.95, sz: 1.02 }),
    P(esfera(0.66, 8, 4), BARRIGA, { x: 0, y: 0.24, sx: 1.4, sy: 0.75, sz: 1.04 }),
    // focinho arrebitado, por cima da bocarra
    P(cupula(0.6, 8, 2), PELE, { x: 0.83, y: 0.57, sx: 1.2, sy: 0.6, sz: 1.04, rz: 0.2 }),
    P(cilindro(0.5, 0.5, 0.06, 7), '#8f1f33', { x: 0.86, y: 0.55, sx: 1.2, sz: 1.04, rz: 0.2 }),
    P(cupula(0.52, 8, 2), BARRIGA, { x: 0.82, y: 0.3, sx: 1.15, sy: 0.55, rx: Math.PI, rz: 0.2 }),
    P(cilindro(0.47, 0.47, 0.05, 7), '#c22f48', { x: 0.83, y: 0.3, sx: 1.12, rz: -0.14 }),
    P(cone(0.34, 1.0, 6), PELE, { x: -1.22, y: 0.45, rz: Math.PI / 2 }, { mexe: nada }),
    barbatana([[0.55, 0.85], [0.1, 1.75], [-0.55, 2.45], [-0.62, 1.7], [-0.9, 0.85]], 0.46, PELE),
    barbatana([[0.6, 0.86], [0.12, 1.82], [-0.55, 2.47], [-0.12, 1.65], [0.28, 0.86]], 0.5, '#b7cedd'),
    barbatana([[-1.45, 0.45], [-2.2, 1.45], [-1.95, 0.55], [-2.1, -0.05], [-1.7, 0.3]], 0.2, ESCURA, {}, { mexe: nada }),
  ];
  for (let k = 0; k < 7; k++) {
    const a = (k / 6 - 0.5) * 2.5;
    const x = 0.83 + Math.cos(a) * 0.66, z = Math.sin(a) * 0.57;
    p.push(P(cone(0.1, 0.34, 3), DENTE, { x, y: 0.45 + (x - 0.83) * 0.2, z, rx: Math.PI }, { brilho: 0.25 }));
    if (k > 0 && k < 6) p.push(P(cone(0.085, 0.28, 3), DENTE, { x: 0.82 + Math.cos(a) * 0.52, y: 0.4 - Math.cos(a) * 0.07, z: z * 0.84 }, { brilho: 0.25 }));
  }
  for (const s of lados) {
    p.push(olho(0.72, 0.9, s * 0.42, 0.2, s, { l: 5, a: 3 }));
    p.push(barbatana([[0.3, 0], [-0.6, 0.85], [-0.45, 0]], 0.13, ESCURA, { x: 0.05, y: 0.25, z: s * 0.6, rx: s * 1.75 }));
    for (let k = 0; k < 3; k++) p.push(P(caixa(0.05, 0.4, 0.05), ESCURA, { x: 0.18 - k * 0.17, y: 0.55, z: s * 0.71, rz: 0.2 }));
  }
  return unir(p);
}

function jangada() {
  const p = [];
  for (let k = 0; k < 5; k++) {
    const z = (k - 2) * 0.38, c = k % 2;
    p.push(P(cilindro(0.2, 0.2, c ? 2.35 : 2.6, 7), c ? '#a7774a' : '#8a5a34', { x: c ? 0.06 : -0.04, y: 0.08, z, rz: Math.PI / 2 }));
  }
  for (const x of [-0.85, 0.75]) p.push(P(caixa(0.16, 0.12, 1.95), '#e8d9a8', { x, y: 0.29 }));
  p.push(barril(-0.85, 0.55, 0.52), barril(-0.9, 0.55, -0.5), barril(-0.35, 0.45, 0.62, true));
  p.push(em(piratinha(), { x: -0.2, y: 0.25, s: 1.02 }));
  p.push(em(canhao(), { x: 0.85, y: 0.38, s: 1.15 }));
  for (const z of [-0.45, -0.62, -0.53]) p.push(P(bola(0.11), FERRO, { x: z === -0.53 ? 0.62 : 0.75, y: 0.36, z }));
  // mastro torto com bandeira
  p.push(P(cilindro(0.05, 0.07, 2.1, 5), MADEIRA, { x: -1.02, y: 1.2, z: -0.05, rz: 0.08 }), bandeira(-1.1, 2.0, -0.05, 0.85, 0.6));
  return unir(p);
}

function corsario() {
  const p = [casco([[1.5, 0], [1.1, 0.55], [0.35, 0.8], [-0.85, 0.78], [-1.35, 0.56], [-1.4, 0]], 0.62, -0.14, '#33232b', '#9a6c45')];
  p.push(
    P(caixa(0.6, 0.34, 1.1), '#5a2530', { x: -1.0, y: 0.6 }),
    P(cilindro(0.06, 0.09, 1.1, 5), MADEIRA, { x: 1.75, y: 0.66, rz: -1.25 }),
    P(cilindro(0.07, 0.1, 2.5, 6), MADEIRA, { x: 0.42, y: 1.55 }),
    P(cilindro(0.07, 0.1, 2.5, 6), MADEIRA, { x: -0.68, y: 1.7 }),
    vela(0.55, 1.85, 0.95, 1.45),
    vela(-0.52, 2.2, 1.1, 1.65),
    bandeira(-0.68, 3.15, 0, 0.9, 0.55),
    em(caveira({ ossos: false }), { x: 1.5, y: 0.42, s: 0.65, rz: 0.4 }),
    em(piratinha({ lenco: VERMELHO }), { x: 1.02, y: 0.4, s: 0.62 }),
    em(piratinha({ camisa: '#7a2a33', lenco: '#2a9d6a', barba: '#4a2b22' }), { x: -1.0, y: 0.75, s: 0.65 }),
  );
  for (const s of lados) {
    p.push(P(caixa(2.1, 0.11, 0.09), VERMELHO, { x: -0.2, y: 0.32, z: s * 0.76 }));
    for (const x of [0.4, -0.45]) p.push(em(canhao(), { x, y: 0.55, z: s * 0.76, ry: -s * Math.PI / 2, s: 0.82 }));
    if (s > 0) p.push(em(piratinha({ lenco: '#e8a83c' }), { x: 0.02, y: 0.4, z: 0.4, ry: -1.2, s: 0.58 }));
    p.push(P(bola(0.1), '#ffcf4a', { x: -1.36, y: 0.85, z: s * 0.42 }, { brilho: 1 }));
  }
  return unir(p);
}

function capitao() {
  const p = [casco([[1.6, 0], [1.2, 0.55], [0.4, 0.85], [-0.8, 0.86], [-1.4, 0.68], [-1.45, 0]], 0.66, -0.14, '#2c1b26', '#8a5a3c')];
  // castelo de popa, onde o capitão manda
  p.push(
    P(caixa(0.78, 0.45, 1.3), '#6e1f2e', { x: -1.02, y: 0.68 }),
    P(caixa(0.82, 0.08, 1.34), '#c98f58', { x: -1.02, y: 0.93 }),
    P(caixa(0.06, 0.1, 1.36), OURO, { x: -0.62, y: 0.93 }, { brilho: 0.3 }),
    P(cilindro(0.07, 0.11, 1.0, 5), OURO, { x: 1.85, y: 0.66, rz: -1.2 }),
    P(cilindro(0.08, 0.11, 2.6, 6), MADEIRA, { x: 0.55, y: 1.6 }),
    P(cilindro(0.08, 0.11, 2.9, 6), MADEIRA, { x: -0.3, y: 1.9 }),
    vela(0.72, 1.95, 0.95, 1.55, { listra: '#b3232f' }),
    vela(-0.12, 2.55, 1.0, 1.75, { listra: '#b3232f' }),
    bandeira(-0.3, 3.55, 0, 1.15, 0.7),
    // caveirão de proa
    em(caveira({ brilho: 0.4 }), { x: 1.55, y: 0.55, s: 0.95, rz: 0.5 }),
  );
  // o capitão: chapelão, barba e gancho, atrás do leme
  const cap = [
    piratinha({ camisa: '#a8242f', lenco: PRETO, barba: '#2b1a14', espada: false }),
    P(bola(0.33), '#2b1a14', { x: 0.2, y: 0.45, sx: 0.7, sy: 1.1 }),
    P(cilindro(0.64, 0.68, 0.08, 9), PRETO, { y: 1.16, sx: 0.8, sz: 1.15 }),
    P(cilindro(0.29, 0.4, 0.42, 7), PRETO, { y: 1.38 }),
    P(cilindro(0.41, 0.41, 0.08, 7, true), OURO, { y: 1.24 }, { brilho: 0.3 }),
    P(cone(0.13, 0.75, 4), '#ff4a4a', { x: -0.45, y: 1.55, z: 0.25, rz: 0.9, sz: 0.4 }, { mexe: [0, 0, 0.15] }),
    em(caveira({ ossos: false }), { x: 0.34, y: 1.36, s: 0.34 }),
    P(new THREE.TorusGeometry(0.16, 0.05, 4, 8, 4.4), '#dfe8ef', { x: 0.42, y: 0.55, z: -0.56, rz: -0.6 }, { brilho: 0.3 }),
  ];
  p.push(em(cap, { x: -1.12, y: 0.95, s: 0.82 }));
  p.push(P(new THREE.TorusGeometry(0.25, 0.045, 4, 10), MADEIRA, { x: -0.72, y: 1.3, ry: Math.PI / 2 }));
  for (let k = 0; k < 3; k++) p.push(P(caixa(0.04, 0.68, 0.05), MADEIRA, { x: -0.72, y: 1.3, rx: k * Math.PI / 3 }));
  p.push(em(piratinha({ lenco: VERMELHO }), { x: 1.1, y: 0.42, s: 0.6 }));
  for (const s of lados) {
    p.push(P(caixa(2.2, 0.1, 0.09), OURO, { x: -0.1, y: 0.34, z: s * 0.83 }, { brilho: 0.25 }));
    p.push(P(caixa(2.0, 0.09, 0.09), '#b3232f', { x: -0.15, y: 0.13, z: s * 0.79 }));
    for (const x of [0.6, 0, -0.6]) p.push(em(canhao(), { x, y: 0.58, z: s * 0.82, ry: -s * Math.PI / 2, s: 0.8 }));
    for (const [x, y, z] of [[-1.42, 1.3, 0.58], [1.15, 0.85, 0.5]]) {
      p.push(P(bola(0.15, 1), '#ffd25a', { x, y, z: s * z }, { brilho: 1 }), P(cone(0.14, 0.14, 5), FERRO, { x, y: y + 0.19, z: s * z }), P(cilindro(0.035, 0.035, 0.4, 4), FERRO, { x, y: y - 0.3, z: s * z }));
    }
    if (s > 0) p.push(em(piratinha({ camisa: '#3a4d34', lenco: '#e8a83c', barba: '#8a5a2c' }), { x: 0.2, y: 0.42, z: 0.42, ry: -1.2, s: 0.55 }));
  }
  return unir(p);
}

// linha: contorno próprio; nobre: sempre com coroa e aura; fundo: o quanto submerge
export const PIRATAS = {
  tubarao: { criar: tubarao, ritmo: 11, alto: 2.6, sombra: [2, 1], fundo: 2.8, nada: true },
  jangada: { criar: jangada, ritmo: 4, alto: 2.5, sombra: [1.7, 1.3], navio: true },
  corsario: { criar: corsario, ritmo: 3.2, alto: 3.5, sombra: [2, 1.2], navio: true, barra: true },
  capitao: { criar: capitao, ritmo: 2.6, alto: 3.9, sombra: [2.1, 1.3], navio: true, barra: true, linha: 0.04, nobre: true, max: 8 },
};
