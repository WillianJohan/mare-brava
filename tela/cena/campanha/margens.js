// O que fica nas margens do tabuleiro, um punhado por mundo. O alto é só fora de onde se navega (|z| > 44);
// no caminho só o que é rasteiro, para o barco não atravessar nada.
import { CASAS } from '../../../nucleo/campanha/tabuleiro.js';
import { THREE, juntar } from '../base.js';
import { acaso, p, palmeira, rocha } from '../ilhas.js';
import { DIVISAS } from './temas.js';

const VOLTA = Math.PI * 2;
const caixa = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const cil = (r0, r1, h, n = 7) => new THREE.CylinderGeometry(r0, r1, h, n);
const cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n);
const bola = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);

const chao = (pc, x, z, raio, cor, alto = 0.9) => pc.push(p(cil(raio * 0.8, raio, alto, 9), cor, { x, y: alto / 2 - 0.15, z, ry: x }));

// [alto, rasteiro]
const MARGENS = [
  [(pc, x, z, r) => { chao(pc, x, z, r(2.5, 4.5), '#f4cd74'); palmeira(pc, x, z, r(3.5, 5.5), r(0, VOLTA), r); rocha(pc, x + 2, z + 1, r(0.5, 1), r); },
    (pc, x, z, r, i) => {
      if (i % 3) { rocha(pc, x, z, r(0.3, 0.7), r, i % 2 ? '#b9a58a' : '#a09a9e'); if (i % 3 === 1) pc.push(p(cil(0.45, 0.45, 0.14, 5), i % 2 ? '#ff8a3d' : '#ff7a9a', { x: x + 1.1, y: 0.3, z: z + 0.5 })); }
      else { pc.push(p(new THREE.TorusGeometry(0.55, 0.22, 5, 10), '#ff5a4a', { x, y: 0.3, z, rx: Math.PI / 2 })); pc.push(p(new THREE.TorusGeometry(0.55, 0.23, 5, 10, 1), '#fff6e6', { x, y: 0.31, z, rx: Math.PI / 2 })); }
    }],
  [(pc, x, z, r) => {
    const h = r(4, 7);
    pc.push(p(cil(0.7, 1.4, h, 7), '#7a5030', { x, y: h / 2 - 0.5, z }));
    for (let k = 0; k < 5; k++) pc.push(p(cil(0.22, 0.5, 3.2, 5), '#8a5f38', { x: x + Math.cos(k * 1.26) * 1.7, y: 0.6, z: z + Math.sin(k * 1.26) * 1.7, rz: Math.cos(k * 1.26) * 0.9, rx: -Math.sin(k * 1.26) * 0.9 }));
    for (const [dx, dy, dz, s] of [[0, 0.8, 0, 2.8], [-2, 0, 0.6, 1.8], [2.1, 0.2, -0.4, 2]]) pc.push(p(bola(1, 1), ['#2f8f45', '#46ad48', '#237a46'][(s * 5 | 0) % 3], { x: x + dx, y: h + dy, z: z + dz, s, sy: s * 0.75 }, 0.2));
  },
  (pc, x, z, r, i) => {
    if (i % 2) pc.push(p(cil(1, 1, 0.1, 9), i % 4 === 1 ? '#6cc246' : '#4c9a38', { x, y: 0.34, z, s: r(0.5, 1.1), ry: r(0, 6) }, 0.05));
    else pc.push(p(cil(0.3, 0.5, 4.5, 6), '#8a5f38', { x, y: 0.1, z, rz: Math.PI / 2, ry: r(0, 3) }));
  }],
  [(pc, x, z, r) => {
    chao(pc, x, z, r(2, 3.5), '#5c5a2a', 0.7);
    const h = r(3, 6);
    pc.push(p(cil(0.2, 0.55, h, 6), '#4c4034', { x, y: h / 2, z, rz: r(-0.15, 0.15) }));
    for (const l of [-1, 1]) pc.push(p(cil(0.08, 0.18, 2.2, 5), '#4c4034', { x: x + l * 0.8, y: h * 0.75, z, rz: -l * 0.9 }));
    pc.push(p(new THREE.SphereGeometry(1, 8, 4, 0, VOLTA, 0, Math.PI / 2), r(0, 1) > 0.5 ? '#d8482f' : '#a64ac0', { x: x + 1.6, y: 1.1, z: z + 0.8, s: r(0.8, 1.4) }));
    pc.push(p(cil(0.25, 0.35, 0.9, 6), '#efe6c8', { x: x + 1.6, y: 0.8, z: z + 0.8 }));
  },
  (pc, x, z, r, i) => {
    if (i % 3) { pc.push(p(cil(1, 1, 0.1, 8), '#7c9a30', { x, y: 0.34, z, s: r(0.5, 1), ry: r(0, 6) }, 0.05)); if (i % 3 === 2) pc.push(p(bola(0.28), '#f6b8ff', { x, y: 0.55, z }, 0.05)); }
    else for (let k = 0; k < 4; k++) { const h = r(0.5, 1.1); pc.push(p(cil(0.04, 0.08, h, 4), '#a8aa40', { x: x + r(-0.5, 0.5), y: h / 2, z: z + r(-0.5, 0.5) }, 0.15)); }
  }],
  [(pc, x, z, r) => {
    const raio = r(2.5, 4.5);
    const h = r(3, 6);
    pc.push(p(cil(raio * 0.28, raio, h, 8), '#3d2a3a', { x, y: h / 2 - 0.4, z, ry: x }));
    pc.push(p(cil(raio * 0.3, raio * 0.34, 0.35, 8), '#ff7a2a', { x, y: h - 0.45, z, ry: x }));
    pc.push(p(new THREE.CircleGeometry(raio * 0.24, 8), '#ffc53d', { x, y: h - 0.26, z, rx: -Math.PI / 2 }));
    for (const l of [-0.5, 0.6]) pc.push(p(cil(0.08, 0.2, h * 0.5, 4), '#ff8a2a', { x: x + l * raio * 0.4, y: h * 0.62, z: z + raio * 0.48, rx: -Math.atan2(raio * 0.72, h), rz: l * 0.5 }));
    for (const l of [-1, 1]) pc.push(p(cone(0.9, r(2, 3.5), 5), '#4a3544', { x: x + l * raio, y: 0.8, z: z + r(-1, 2), rz: -l * 0.2 }));
  },
  (pc, x, z, r, i) => {
    if (i % 3) pc.push(p(new THREE.DodecahedronGeometry(1, 0), '#33232f', { x, y: 0.05, z, s: r(0.4, 0.9), sy: 0.45, ry: r(0, 3) }));
    else for (let k = 0; k < 3; k++) pc.push(p(new THREE.TorusGeometry(0.9 - k * 0.15, 0.13, 4, 8, Math.PI), '#e8dcc0', { x: x + k * 0.8, y: 0, z, ry: Math.PI / 2 }));
  }],
  [(pc, x, z, r) => {
    for (const [dx, dz, raio, h, cor] of [[0, 0, r(2, 3.5), r(4, 8), '#cfeaff'], [2.4, 1, r(1.2, 2.2), r(2, 5), '#8fc4f4'], [-2.2, 1.4, r(1, 2), r(1.5, 3.5), '#eaf7ff']]) pc.push(p(cone(raio, h, 5), cor, { x: x + dx, y: h / 2 - 0.3, z: z + dz, ry: x + dx }));
    chao(pc, x, z + 1, 3.8, '#f4fbff', 0.7);
  },
  (pc, x, z, r, i) => {
    pc.push(p(cil(1, 0.9, 0.4, 6), '#f4fbff', { x, y: 0.12, z, s: r(0.5, 1.2), sy: 1, ry: r(0, 3) }));
    if (i % 4 === 0) pc.push(p(cone(0.4, 1, 5), '#8fc4f4', { x, y: 0.75, z }));
  }],
];

export function enfeitesDoTabuleiro(material) {
  const cortes = [-50, ...DIVISAS, CASAS.at(-1).x + 60];
  return MARGENS.map(([alto, rasteiro], m) => {
    const r = acaso(m * 17 + 3);
    const pc = [];
    const de = cortes[m];
    const largo = cortes[m + 1] - de;
    for (let i = 0; i < 14; i++) {
      const x = de + ((i + r(0.2, 0.8)) / 14) * largo;
      const z = i % 2 ? r(48, 62) : -r(48, 66);
      alto(pc, x, z, r, i);
    }
    // no caminho, só longe das casas
    for (let i = 0, postos = 0; i < 200 && postos < 34; i++) {
      const x = de + r(0, 1) * largo;
      const z = r(-44, 44);
      if (CASAS.some((c) => Math.hypot(c.x - x, c.z - z) < c.raio + 8) || Math.hypot(x + 17, z + 13) < 14) continue;
      rasteiro(pc, x, z, r, postos++);
    }
    const malha = new THREE.Mesh(juntar(pc), material);
    return malha;
  });
}
