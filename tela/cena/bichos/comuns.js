// Os bichos comuns, o tentáculo e a tabela de todos os modelos. Frente em +x, raio 1, linha d'água em y = 0.
import { THREE } from '../base.js';
import { P, unir, esfera, cupula, bola, caixa, cone, cilindro, olho, casco, triangulos } from './pecas.js';
import { CAMPANHA } from './campanha.js';
import { NOVOS } from './novos.js';
import { PIRATAS, bandeira, em, piratinha, vela } from './piratas.js';

const DENTE = '#fff6dc';
const lados = [-1, 1];

function piranha() {
  const rabo = (x) => [0, 0, Math.max(0, -x - 0.6) * 0.7];
  const p = [
    P(esfera(1, 8, 6), '#33549c', { x: -0.05, y: 0.45, sx: 1, sy: 0.82, sz: 0.8 }),
    P(esfera(0.62, 8, 4), '#d9503f', { x: 0.52, y: 0.08, sy: 0.55, sz: 1.05 }),
    P(cone(0.55, 0.85, 4), '#1d2c60', { x: -0.3, y: 1.35, rz: 0.6, sz: 0.25 }),
    P(cone(0.5, 0.9, 4), '#d9503f', { x: -1.25, y: 0.75, rz: 1.05, sz: 0.25 }, { mexe: rabo }),
    P(cone(0.5, 0.9, 4), '#d9503f', { x: -1.25, y: 0.2, rz: 2.1, sz: 0.25 }, { mexe: rabo }),
  ];
  for (const s of lados) {
    p.push(olho(0.42, 0.98, s * 0.43, 0.32, s));
    p.push(P(cone(0.32, 0.65, 4), '#24386f', { x: -0.15, y: 0.3, z: s * 0.85, rx: s * 1.9, sz: 0.3 }, { mexe: [0, s * 0.12, 0] }));
  }
  for (const z of [-0.45, -0.16, 0.16, 0.45]) {
    const x = 1.13 - z * z * 0.55;
    p.push(P(cone(0.12, 0.34, 3), DENTE, { x, y: 0.4, z }));
    p.push(P(cone(0.1, 0.28, 3), DENTE, { x: x - 0.1, y: 0.62, z: z * 0.9, rx: Math.PI }));
  }
  return unir(p).scale(1.15, 1.15, 1.15);
}

function caranguejo() {
  const p = [P(esfera(0.82, 8, 4), '#8c2f52', { x: -0.15, y: 0.42, sx: 0.88, sy: 0.62, sz: 1.22 })];
  for (const s of lados) {
    p.push(P(cone(0.14, 0.6, 4), '#8c2f52', { x: 0.3, y: 0.85, z: s * 0.3 }));
    p.push(olho(0.36, 1.15, s * 0.3, 0.25, s, { l: 6, a: 4 }));
    for (let k = 0; k < 3; k++) p.push(P(cone(0.13, 0.8, 4), '#5e1d3c', { x: 0.1 - k * 0.38, y: 0.2, z: s * 1.1, rx: s * 2, ry: s * (k - 1) * 0.3 }, { mexe: [(k % 2 ? 1 : -1) * s * 0.2, 0, 0] }));
    // garra: braço, palma e duas pinças que abrem
    p.push(P(cone(0.24, 0.9, 4), '#8c2f52', { x: 0.45, y: 0.4, z: s * 0.95, rz: -1.1, ry: -s * 0.5 }));
    p.push(P(bola(0.41), '#d6545c', { x: 0.9, y: 0.5, z: s * 1.02, sy: 0.75 }, { mexe: [0.08, 0.16, 0] }));
    for (const d of lados) p.push(P(cone(0.19, 0.65, 4), d * s < 0 ? '#e8766a' : '#d6545c', { x: 1.38, y: 0.5, z: s * 1.02 + d * 0.21, rz: -Math.PI / 2, ry: d * 0.2 }, { mexe: [0.08, 0.16, d * 0.14] }));
  }
  return unir(p);
}

function gaivota() {
  const asa = (x, y, z) => [0, Math.max(0, Math.abs(z) - 0.3) * 0.65, 0];
  const p = [
    P(esfera(0.62, 8, 5), '#eef3f8', { x: -0.1, sx: 1.25, sy: 0.85 }),
    P(esfera(0.46, 8, 5), '#ffffff', { x: 0.62, y: 0.35 }),
    P(cone(0.22, 0.65, 5), '#f2a51f', { x: 1.25, y: 0.26, rz: -1.65 }),
    P(cone(0.4, 0.8, 4), '#8fa0b8', { x: -1.05, rz: 1.57, sy: 1, sx: 0.2, sz: 1.2 }),
    // chapéu de pirata
    P(cilindro(0.5, 0.52, 0.09, 8), '#17111f', { x: 0.55, y: 0.76, sx: 0.8, sz: 1.15 }),
    P(cupula(0.33, 7, 3), '#17111f', { x: 0.55, y: 0.78, sy: 1.15 }),
    P(bola(0.11), '#fff6dc', { x: 0.84, y: 0.96 }),
    olho(0.91, 0.52, 0.24, 0.17, 1),
    // tapa-olho
    P(bola(0.2), '#17111f', { x: 0.95, y: 0.55, z: -0.23, sy: 0.9 }),
    P(caixa(0.07, 0.07, 0.75), '#17111f', { x: 0.88, y: 0.66, z: -0.02, rx: 0.15 }),
  ];
  for (const s of lados) {
    const v = [0.45, 0.15, s * 0.35, -0.45, 0.15, s * 0.35, 0.3, 0.2, s * 1.35, 0.3, 0.2, s * 1.35, -0.45, 0.15, s * 0.35, -0.4, 0.2, s * 1.35];
    const ponta = [0.3, 0.2, s * 1.35, -0.4, 0.2, s * 1.35, -0.45, 0.2, s * 2.15];
    p.push(P(triangulos(v, true), '#c3cede', {}, { mexe: asa }));
    p.push(P(triangulos(ponta, true), '#2c3350', {}, { mexe: asa }));
  }
  return unir(p);
}

function aguaviva() {
  const solto = (x, y) => [Math.min(0, y - 0.3) * -0.35, 0, Math.min(0, y - 0.3) * 0.3];
  const p = [
    P(cupula(1.08, 11, 4), '#8d7bff', { y: 0.35, sy: 0.95 }, { brilho: 0.18 }),
    P(cilindro(1.08, 0.95, 0.2, 11, true), '#c9bfff', { y: 0.27 }, { brilho: 0.3 }),
    P(cupula(0.42, 6, 2), '#d8d2ff', { x: -0.4, y: 1.22, sy: 0.35 }, { brilho: 0.4 }),
  ];
  for (let k = 0; k < 7; k++) {
    const a = (k + 0.5) / 7 * Math.PI * 2;
    p.push(P(cone(0.17, 1.3, 4), k % 2 ? '#a48fff' : '#6f5ad8', { x: Math.cos(a) * 0.95, y: 0.08, z: Math.sin(a) * 0.95, rx: Math.PI - Math.sin(a) * 0.9, rz: -Math.cos(a) * 0.9 }, { mexe: solto, brilho: 0.2 }));
  }
  for (const s of lados) p.push(olho(0.68, 1.12, s * 0.34, 0.26, s, { sobrancelha: '#2a1c6b' }));
  return unir(p);
}

function bote() {
  const remo = (x) => [x > -5 ? 0.45 : 0, 0, 0];
  const p = [
    casco([[1.45, 0], [0.8, 0.68], [-0.4, 0.8], [-1.15, 0.6], [-1.2, 0]], 0.62, -0.12, '#5b3a30', '#a7774a'),
    P(caixa(0.16, 0.1, 1.7), '#3b2620', { x: 0.55, y: 0.5 }),
    em(piratinha({ barba: '#4a2b22' }), { x: -0.28, y: 0.42, s: 1.15 }),
    P(cilindro(0.05, 0.06, 1.7, 5), '#c79a62', { x: -1.02, y: 1.3 }),
    bandeira(-1.02, 1.9, 0, 0.9, 0.62),
    // canhãozinho na proa
    P(cilindro(0.16, 0.22, 0.75, 7), '#22232f', { x: 1.0, y: 0.72, rz: -1.4 }),
  ];
  for (const s of lados) {
    p.push(P(cilindro(0.06, 0.06, 1.5, 4), '#c79a62', { x: -0.05, y: 0.42, z: s * 1.25, rx: s * 1.35 }, { mexe: (x, y, z) => remo(x).map((v) => v * Math.max(0, Math.abs(z) - 0.6)) }));
    p.push(P(caixa(0.3, 0.08, 0.5), '#c79a62', { x: -0.05, y: 0.26, z: s * 2.0, rx: s * -0.2 }, { mexe: [0.6, 0, 0] }));
    p.push(olho(0.92, 0.36, s * 0.5, 0.17, s));
  }
  return unir(p);
}

function tartaruga() {
  const nada = (lado, frente) => [frente * 0.28, 0, lado * 0.05];
  const p = [
    P(cupula(1.08, 10, 3), '#2f6b5c', { x: -0.1, y: 0.28, sx: 1.05, sy: 0.82, sz: 0.95 }),
    P(cilindro(1.2, 1.05, 0.28, 10), '#c2a86a', { x: -0.1, y: 0.22, sx: 1.02, sz: 0.93 }),
    P(cone(0.26, 0.65, 5), '#efe6c4', { x: -0.1, y: 1.3 }),
    // cabeça
    P(esfera(0.5, 8, 6), '#6fa872', { x: 1.3, y: 0.5, sx: 1.1 }),
    P(cone(0.3, 0.4, 5), '#d9b45a', { x: 1.85, y: 0.38, rz: -1.75, sy: 1 }),
    P(cone(0.2, 0.55, 4), '#2f6b5c', { x: -1.35, y: 0.2, rz: 1.57 }),
  ];
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * Math.PI * 2 + 0.52;
    const c = Math.cos(a), s = Math.sin(a);
    p.push(P(cone(0.22, 0.6, 5), '#efe6c4', { x: -0.1 + c * 0.75, y: 0.95, z: s * 0.66, rx: s * 0.75, rz: -c * 0.75 }));
    p.push(P(cupula(0.27, 6, 1), '#47907a', { x: -0.1 + Math.cos(a + 0.52) * 0.56, y: 0.94, z: Math.sin(a + 0.52) * 0.5, rx: Math.sin(a + 0.52) * 0.5, rz: -Math.cos(a + 0.52) * 0.5, sy: 0.6 }));
  }
  for (const s of lados) {
    p.push(olho(1.52, 0.9, s * 0.27, 0.21, s));
    p.push(P(esfera(0.45, 6, 4), '#6fa872', { x: 0.75, y: 0.12, z: s * 1.25, ry: s * 0.6, sx: 0.55, sy: 0.3, sz: 1.3 }, { mexe: nada(s, s) }));
    p.push(P(esfera(0.35, 6, 4), '#6fa872', { x: -0.95, y: 0.1, z: s * 0.95, ry: -s * 0.7, sx: 0.55, sy: 0.3, sz: 1.2 }, { mexe: nada(s, -s) }));
  }
  return unir(p);
}

function brulote() {
  const chama = (x, y) => [Math.max(0, y - 2) * 0.3, Math.max(0, y - 1.9) * 0.45, 0];
  const p = [casco([[1.4, 0], [0.85, 0.7], [-0.5, 0.82], [-1.15, 0.65], [-1.2, 0]], 0.65, -0.12, '#2b2533', '#7c5537')];
  for (const [x, y, z] of [[-0.65, 0.85, 0.34], [-0.65, 0.85, -0.34], [0.05, 0.85, 0], [-0.4, 1.4, 0]]) {
    p.push(P(cilindro(0.31, 0.31, 0.7, 8), '#a8382c', { x, y, z }));
    p.push(P(cilindro(0.355, 0.355, 0.16, 8, true), '#2a2230', { x, y, z }));
  }
  p.push(
    P(cilindro(0.05, 0.05, 0.55, 4), '#e8d9a8', { x: -0.3, y: 1.95, rz: -0.45 }),
    P(cone(0.32, 0.75, 6), '#ff8a1e', { x: -0.18, y: 2.4 }, { mexe: chama, brilho: 0.9 }),
    P(cone(0.18, 0.5, 5), '#fff06a', { x: -0.05, y: 2.35, z: 0.08 }, { mexe: chama, brilho: 1 }),
    P(bola(0.2), '#ffd23a', { x: -0.18, y: 2.15 }, { brilho: 1 }),
  );
  for (const s of lados) {
    p.push(olho(0.78, 0.66, s * 0.34, 0.27, s, { branco: '#fff2a0' }));
    p.push(P(cone(0.1, 0.25, 3), DENTE, { x: 1.28, y: 0.26, z: s * 0.2, rx: Math.PI, rz: -0.2 }));
  }
  return unir(p);
}

function sereia() {
  const cauda = (x) => [0, Math.max(0, -x - 0.5) * 0.3, Math.max(0, -x - 0.3) * 0.35];
  const PELE = '#a9d8c2', CABELO = '#3b1f5c';
  const p = [
    // cauda que sai d'água atrás
    P(cilindro(0.48, 0.55, 0.9, 7), '#1f8c86', { y: 0.25 }),
    P(esfera(0.48, 7, 4), '#1f8c86', { x: -0.55, y: 0.12, sx: 1.4, sy: 0.7 }, { mexe: cauda }),
    P(cilindro(0.16, 0.34, 0.8, 6), '#176d72', { x: -1.25, y: 0.32, rz: 1.2 }, { mexe: cauda }),
    P(cilindro(0.3, 0.42, 0.75, 7), PELE, { y: 0.95 }),
    P(caixa(0.2, 0.22, 0.72), '#5b3f8f', { x: 0.28, y: 0.98 }),
    P(esfera(0.52, 8, 6), PELE, { x: 0.08, y: 1.65 }),
    P(cupula(0.6, 8, 3, 1.75), CABELO, { x: -0.02, y: 1.7, rz: 0.55 }),
    P(cone(0.55, 1.5, 6), CABELO, { x: -0.5, y: 1.15, rz: -0.55, sz: 1.25 }, { mexe: cauda }),
    P(cilindro(0.29, 0.24, 0.25, 7, true), '#d8b64a', { x: -0.05, y: 2.3, rz: 0.15 }),
    P(caixa(0.06, 0.08, 0.3), '#2a1630', { x: 0.58, y: 1.45 }),
  ];
  for (let k = 0; k < 5; k++) {
    const a = k / 5 * Math.PI * 2;
    p.push(P(cone(0.09, 0.3, 4), '#f2cf52', { x: -0.05 + Math.cos(a) * 0.26, y: 2.52, z: Math.sin(a) * 0.26 }, { brilho: 0.3 }));
  }
  for (const s of lados) {
    p.push(olho(0.45, 1.82, s * 0.22, 0.17, s, { branco: '#d6ff6a', brilho: 0.6 }));
    p.push(P(cone(0.13, 1.1, 5), PELE, { x: 0.35, y: 0.95, z: s * 0.55, rx: s * 0.5, rz: -2.0 }, { mexe: [0, 0.12, 0] }));
    p.push(P(cone(0.34, 1, 4), '#27a89a', { x: -1.75, y: 0.62, z: s * 0.38, rx: s * 1.57, rz: 0.35, ry: -s * 0.5, sx: 1, sz: 0.25 }, { mexe: [0, 0.35, 0.45] }));
  }
  return unir(p);
}

function canhoneira() {
  const p = [
    casco([[1.45, 0], [1.05, 0.55], [0.3, 0.78], [-0.8, 0.76], [-1.25, 0.55], [-1.3, 0]], 0.68, -0.14, '#39294a', '#8a6242'),
    P(caixa(0.55, 0.35, 1.05), '#4f3a62', { x: -0.92, y: 0.7 }),
    P(cilindro(0.08, 0.1, 2.3, 6), '#c79a62', { x: -0.15, y: 1.5 }),
    P(caixa(0.1, 0.1, 1.7), '#c79a62', { x: -0.14, y: 2.45 }),
    vela(0.06, 1.95, 1.2, 1.6, { mexe: 0.14 }),
    bandeira(-0.17, 2.85, 0, 0.8, 0.5),
    em(piratinha({ camisa: '#7a2a33' }), { x: -0.9, y: 0.86, s: 0.72 }),
    em(piratinha({ lenco: '#2a9d6a', barba: '#4a2b22', espada: false }), { x: 0.62, y: 0.42, s: 0.52 }),
    P(cilindro(0.22, 0.3, 0.85, 8), '#1c1d28', { x: 1.15, y: 0.78, rz: -1.45 }),
  ];
  for (const s of lados) {
    for (const x of [0.15, -0.55]) {
      p.push(P(cilindro(0.15, 0.2, 0.8, 7), '#1c1d28', { x, y: 0.7, z: s * 0.82, rx: s * 1.45 }));
      p.push(P(cilindro(0.2, 0.2, 0.12, 7, true), '#e0a83c', { x, y: 0.74, z: s * 1.16, rx: s * 1.45 }));
    }
    p.push(olho(1.0, 0.68, s * 0.33, 0.24, s, { branco: '#fff2a0' }));
    p.push(P(cone(0.09, 0.25, 3), DENTE, { x: 1.36, y: 0.25, z: s * 0.17, rx: Math.PI, rz: -0.2 }));
  }
  return unir(p);
}

// braço que sai do mar: balança mais quanto mais alto
function tentaculo() {
  const p = [P(cilindro(1.05, 1.2, 0.12, 10, true), '#eafcff', { y: 0.08 })];
  const n = 8;
  let x = -0.15, y = -0.3, ang = 0.15;
  const balanco = (px, py) => [0, 0, (py * py) * 0.07];
  for (let k = 0; k < n; k++) {
    const r = 0.72 * (1 - k / n * 0.8);
    const h = 0.55;
    const nx = x + Math.sin(ang) * h, ny = y + Math.cos(ang) * h;
    p.push(P(cilindro(r * 0.84, r, h * 1.15, 7, true), k % 2 ? '#6d2f86' : '#5c2674', { x: (x + nx) / 2, y: (y + ny) / 2, rz: -ang }, { mexe: balanco }));
    for (const s of lados) p.push(P(bola(r * 0.3), '#f0b6cf', { x: (x + nx) / 2 + r * 0.82, y: (y + ny) / 2, z: s * r * 0.4, sx: 0.6 }, { mexe: balanco }));
    x = nx; y = ny;
    ang += k < 4 ? -0.08 : 0.42;
  }
  p.push(P(bola(0.16), '#5c2674', { x, y }, { mexe: balanco }));
  return unir(p);
}

// alto: altura da coroa; voa: altura do voo; sombra: raios relativos [frente, lado]; ritmo: batidas por segundo (rad)
export const MODELOS = {
  piranha: { criar: piranha, ritmo: 13, alto: 1.9, sombra: [1.4, 1], pulo: 0.35 },
  caranguejo: { criar: caranguejo, ritmo: 9, alto: 1.8, sombra: [1.3, 1.6], pulo: 0.12, ginga: 0.22 },
  gaivota: { criar: gaivota, ritmo: 11, alto: 1.5, sombra: [1, 1.4], voa: 3.5 },
  aguaviva: { criar: aguaviva, ritmo: 3.2, alto: 2.0, sombra: [1.4, 1.4], pulsa: 0.14, opacidade: 0.82 },
  bote: { criar: bote, ritmo: 5, alto: 2.3, sombra: [1.6, 1.1], navio: true },
  tartaruga: { criar: tartaruga, ritmo: 3.5, alto: 1.9, sombra: [1.6, 1.4], barra: true },
  brulote: { criar: brulote, ritmo: 21, alto: 2.9, sombra: [1.6, 1.1], navio: true },
  sereia: { criar: sereia, ritmo: 4, alto: 3.0, sombra: [1.4, 1.1] },
  canhoneira: { criar: canhoneira, ritmo: 3, alto: 3.3, sombra: [1.7, 1.2], navio: true, barra: true },
  ...PIRATAS,
  ...NOVOS,
  ...CAMPANHA,
  tentaculo: { criar: tentaculo, ritmo: 2.4, alto: 3.9, sombra: [1.6, 1.6], contorno: true },
};
