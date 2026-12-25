// As ilhas de cada mundo. No tabuleiro cada casa tem o seu marco (o chefe, um bem grande); no mar da fase, um sorteio deles.
// Os marcos são modelados para raio 4,6 e esticados para o raio da ilha; a colisão continua a do mundo.
import { fasePorId, MUNDOS } from '../../../nucleo/campanha/fases.js';
import { casaDaVez } from '../../../nucleo/campanha/tabuleiro.js';
import { THREE, juntar } from '../base.js';
import { ENFEITES, acaso, monte, p, palmeira, rocha } from '../ilhas.js';

const VOLTA = Math.PI * 2;
const CHAO = 1.6;

const caixa = (x, y, z) => new THREE.BoxGeometry(x, y, z);
const cil = (r0, r1, h, n = 7, aberto = false) => new THREE.CylinderGeometry(r0, r1, h, n, 1, aberto);
const cone = (r, h, n = 7, aberto = false) => new THREE.ConeGeometry(r, h, n, 1, aberto);
const bola = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
const pedra = (r) => new THREE.DodecahedronGeometry(r, 0);
const toro = (r, t, a = 5, b = 12, arco) => new THREE.TorusGeometry(r, t, a, b, arco);

const eixo = new THREE.Vector3(0, 1, 0);
const de = new THREE.Vector3();
const para = new THREE.Vector3();
const giro = new THREE.Quaternion();
// um pau entre dois pontos
export function pau(pc, a, b, r0, r1, cor, lados = 5, balanco = 0) {
  de.fromArray(a); para.fromArray(b).sub(de);
  const n = para.length();
  const g = cil(r1, r0, n, lados, true).translate(0, n / 2, 0);
  g.applyQuaternion(giro.setFromUnitVectors(eixo, para.normalize()));
  pc.push(p(g.translate(a[0], a[1], a[2]), cor, {}, balanco));
}

// ---------- o que se repete ----------
function barril(pc, x, y, z, s = 1, rz = 0) {
  pc.push(p(cil(0.42, 0.42, 0.95, 8), '#a8622f', { x, y: y + 0.45 * s, z, rz, s }));
  for (const d of [-0.28, 0.28]) pc.push(p(cil(0.46, 0.46, 0.1, 8, true), '#4a3040', { x, y: y + (0.45 + d) * s, z, rz, s }));
}
function caixote(pc, x, y, z, s, ry, cor = '#c98a4b') {
  pc.push(p(caixa(1, 1, 1), cor, { x, y: y + s / 2, z, ry, s }));
  pc.push(p(caixa(1.08, 0.16, 1.08), '#7a4a2b', { x, y: y + s * 0.82, z, ry, s }));
}
function bandeirola(pc, x, y, z, cor, alto = 1.8) {
  pc.push(p(cil(0.06, 0.06, alto, 5), '#5d3820', { x, y: y + alto / 2, z }));
  pc.push(p(cone(0.34, 1, 3), cor, { x: x + 0.45, y: y + alto - 0.25, z, rz: -Math.PI / 2, sz: 0.2 }, 0.3));
}
function copa(pc, x, y, z, s, cores, r) {
  const bolhas = [[0, 0.35, 0, 1], [-0.95, -0.1, 0.25, 0.72], [0.95, 0, 0.1, 0.75], [0.15, -0.05, -0.85, 0.7], [-0.1, -0.25, 0.9, 0.62], [0.4, 0.95, 0.15, 0.55]];
  bolhas.forEach(([dx, dy, dz, t], i) => pc.push(p(bola(1, 1), cores[i % cores.length], { x: x + dx * s, y: y + dy * s, z: z + dz * s, sx: t * s * 1.1, sy: t * s * 0.82, sz: t * s * 1.05, ry: r(0, 3) }, 0.22)));
}
const VERDES = ['#2f8f45', '#46ad48', '#237a46', '#6cc246'];
function arvore(pc, x, z, alto, s, r) {
  pau(pc, [x, CHAO - 0.3, z], [x + r(-0.3, 0.3), CHAO + alto, z + r(-0.3, 0.3)], 0.34 * s, 0.2 * s, '#6e4a2e', 6);
  copa(pc, x, CHAO + alto + 0.3, z, s, VERDES, r);
}
// raízes grossas que descem do tronco e entram na água
function raizes(pc, n, de0, ate, alto, grossura, r) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * VOLTA + r(-0.25, 0.25);
    const c = Math.cos(a);
    const s = Math.sin(a);
    const meio = [c * (de0 + ate) * 0.5, alto * r(0.75, 1.05), s * (de0 + ate) * 0.5];
    pau(pc, [c * de0, alto, s * de0], meio, grossura, grossura * 0.72, '#8a5f38', 5);
    pau(pc, meio, [c * ate * r(0.95, 1.1), -0.5, s * ate * r(0.95, 1.1)], grossura * 0.72, grossura * 0.3, i % 2 ? '#7a5030' : '#8a5f38', 5);
  }
}
function cogumelo(pc, x, z, s, cor) {
  pc.push(p(cil(0.24, 0.36, 1.4, 7), '#efe6c8', { x, y: CHAO + 0.7 * s - 0.1, z, s }));
  pc.push(p(new THREE.SphereGeometry(1, 9, 5, 0, VOLTA, 0, Math.PI / 2), cor, { x, y: CHAO + 1.25 * s, z, sx: s, sy: s * 0.75, sz: s }, 0.05));
  pc.push(p(cil(0.98, 0.7, 0.1, 9), '#e8d8b0', { x, y: CHAO + 1.22 * s, z, s }));
  for (const [dx, dy, dz, t] of [[0, 0.76, 0, 0.22], [0.55, 0.52, 0.3, 0.17], [-0.5, 0.55, 0.35, 0.14], [0.1, 0.45, 0.75, 0.13], [-0.35, 0.5, -0.6, 0.16]]) pc.push(p(bola(t, 0), '#fff6e0', { x: x + dx * s, y: CHAO + (1.25 + dy * 0.93) * s, z: z + dz * s, s, sy: s * 0.5 }));
}
function junco(pc, x, z, s, r) {
  for (let i = 0; i < 6; i++) {
    const dx = r(-0.55, 0.55) * s;
    const dz = r(-0.55, 0.55) * s;
    const h = r(1.3, 2.5) * s;
    const topo = [x + dx * 1.5, h, z + dz * 1.5];
    pau(pc, [x + dx, -0.2, z + dz], topo, 0.07, 0.04, i % 2 ? '#8c9a34' : '#b3b44a', 4, 0.2);
    if (i % 2 === 0) pc.push(p(cil(0.14, 0.14, 0.55, 6), '#7a4a26', { x: topo[0], y: topo[1] - 0.1, z: topo[2] }, 0.2));
  }
}
function vitoria(pc, x, z, s, flor) {
  pc.push(p(cil(1, 1, 0.1, 9), '#6fa233', { x, y: 0.36, z, s, ry: x * 3 }, 0.05));
  if (flor) pc.push(p(bola(0.3, 0), '#f6b8ff', { x: x + 0.2, y: 0.55, z, s, sy: s * 0.7 }, 0.05));
}
function ovo(pc, x, y, z, s, rz = 0) {
  pc.push(p(bola(0.55, 1), '#fff0cf', { x, y: y + 0.6 * s, z, rz, sx: s, sy: s * 1.35, sz: s }));
  for (const [dx, dy, dz] of [[0.3, 0.3, 0.42], [-0.32, -0.1, 0.45], [0.05, 0.6, 0.3]]) pc.push(p(bola(0.14, 0), '#e5542f', { x: x + dx * s, y: y + (0.6 + dy) * s, z: z + dz * s, s }));
}
function chifre(pc, a, meio, b, grosso, cor) {
  pau(pc, a, meio, grosso, grosso * 0.65, cor, 5);
  pau(pc, meio, b, grosso * 0.65, 0.03, cor, 5);
}
function pinguim(pc, x, y, z, s, ry) {
  const base = pc.length;
  pc.push(p(bola(0.5, 1), '#263052', { y: 0.62, sx: 0.85, sy: 1.25, sz: 0.85 }));
  pc.push(p(bola(0.4, 1), '#ffffff', { y: 0.55, z: 0.17, sx: 0.8, sy: 1.15, sz: 0.75 }));
  pc.push(p(bola(0.32, 1), '#263052', { y: 1.4 }));
  pc.push(p(cone(0.11, 0.32, 4), '#ff9d2e', { y: 1.36, z: 0.36, rx: Math.PI / 2 }));
  for (const l of [-1, 1]) {
    pc.push(p(bola(0.09, 0), '#ffffff', { x: l * 0.14, y: 1.48, z: 0.27 }));
    pc.push(p(caixa(0.1, 0.55, 0.3), '#263052', { x: l * 0.47, y: 0.65, rz: l * 0.35 }));
    pc.push(p(caixa(0.24, 0.1, 0.4), '#ff9d2e', { x: l * 0.18, y: 0.05, z: 0.18 }));
  }
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(eixo, ry), new THREE.Vector3(s, s, s));
  for (let i = base; i < pc.length; i++) pc[i].applyMatrix4(m);
}
function bico(pc, x, z, raio, alto, cor, y = 0.8) {
  pc.push(p(cone(raio, alto, 5), cor, { x, y: y + alto / 2, z, ry: x * 1.7 + z, rz: x * 0.035, rx: -z * 0.035 }));
}
// casco inclinado, mastros e velas rasgadas
function navio(pc, { casco, faixa, vela, s = 1, x = 0, y = CHAO + 0.6, z = 0, ry = -0.35, rz = 0.14 }) {
  const base = pc.length;
  pc.push(p(cil(1.2, 0.8, 4.4, 8), casco, { rz: Math.PI / 2, sz: 1.05 }));
  pc.push(p(cone(1.2, 2, 8), casco, { x: 3.2, rz: -Math.PI / 2 }));
  pc.push(p(caixa(4.6, 0.18, 2.3), faixa, { y: 0.7 }));
  pc.push(p(caixa(1.3, 1, 2), casco, { x: -1.75, y: 1.2 }));
  pc.push(p(caixa(1.5, 0.18, 2.2), faixa, { x: -1.75, y: 1.75 }));
  for (const [mx, h] of [[0.9, 4.2], [-0.7, 3.4]]) {
    pc.push(p(cil(0.11, 0.16, h, 5), '#4a3040', { x: mx, y: 0.6 + h / 2 }));
    for (const [alto, larg] of [[h * 0.82, 2.4], [h * 0.5, 2]]) {
      pc.push(p(cil(0.07, 0.07, larg + 0.3, 4), '#4a3040', { x: mx, y: 0.6 + alto + 0.3, rx: Math.PI / 2 }));
      pc.push(p(caixa(0.08, h * 0.26, larg), vela, { x: mx + 0.12, y: 0.6 + alto - h * 0.1, rz: 0.12 }, 0.25));
    }
  }
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rz, ry, rz * 0.5, 'YXZ')), new THREE.Vector3(s, s, s));
  for (let i = base; i < pc.length; i++) pc[i].applyMatrix4(m);
}

// ---------- os marcos ----------
const PRAIA = {
  cais(pc, r) {
    for (let i = 0; i < 8; i++) pc.push(p(caixa(2.4, 0.18, 0.62), i % 2 ? '#c98a4b' : '#b5763c', { x: -0.4, y: 1.55, z: 1.4 + i * 0.66 }));
    for (const x of [-1.5, 0.7]) for (const z of [3, 4.6, 6.1]) pc.push(p(cil(0.2, 0.2, 2.3, 6), '#7a4a2b', { x, y: 0.8, z }));
    barril(pc, -1.2, 1.55, 3.3, 0.9);
    barril(pc, -1.2, CHAO, -0.4, 1.1);
    caixote(pc, 0.8, CHAO, -0.2, 1.2, 0.5);
    bandeirola(pc, 0.7, 1.55, 6.1, '#ff5a4a', 2);
    ENFEITES.cabana(pc, 3.6, {});
    for (const [x, z] of [[-2.7, -1], [2.8, -0.6]]) palmeira(pc, x, z, 4, x, r);
  },
  carga(pc, r) {
    for (const [x, y, z, s, g] of [[-0.9, 0, 0, 1.6, 0.3], [0.9, 0, 0.4, 1.4, -0.2], [0, 1.5, 0.15, 1.2, 0.6], [2, 0, -0.9, 1, 0.9], [-2.1, 0, 1.2, 0.9, 0.2]]) caixote(pc, x, CHAO + y, z, s, g);
    barril(pc, 0.2, CHAO, 2, 1.1);
    barril(pc, 1.9, CHAO, 1.5, 1);
    barril(pc, -2.6, 0.9, 2.3, 0.9, 1.3);
    bandeirola(pc, 0, CHAO + 2.7, 0.15, '#ffd23f', 1.6);
    for (const [x, z] of [[-2.4, -1.9], [1.6, -2.4]]) palmeira(pc, x, z, 4.3, x, r);
  },
  castelo(pc, r) {
    const areia = '#f3b85c';
    pc.push(p(caixa(3.2, 1.3, 2.4), areia, { y: CHAO + 0.6 }));
    for (const [x, z] of [[-1.7, 1.2], [1.7, 1.2], [-1.7, -1.2], [1.7, -1.2]]) {
      pc.push(p(cil(0.55, 0.68, 2.1, 8), '#ffd27a', { x, y: CHAO + 1, z }));
      pc.push(p(cone(0.72, 0.9, 8), '#e8803a', { x, y: CHAO + 2.5, z }));
    }
    pc.push(p(cil(0.9, 1, 2.6, 8), '#ffd27a', { y: CHAO + 1.6, z: -0.3 }));
    pc.push(p(cone(1.15, 1.4, 8), '#e8803a', { y: CHAO + 3.6, z: -0.3 }));
    pc.push(p(caixa(0.8, 0.9, 0.2), '#7a4a2b', { y: CHAO + 0.45, z: 1.22 }));
    bandeirola(pc, 0, CHAO + 4.1, -0.3, '#ff5a4a', 1.4);
    // guarda-sol de gomos e boia
    pc.push(p(cil(0.07, 0.07, 2.4, 5), '#fff6e6', { x: -2.9, y: CHAO + 1, z: 1.7, rz: 0.18 }));
    for (let i = 0; i < 8; i++) pc.push(p(new THREE.ConeGeometry(1.5, 0.7, 2, 1, true, (i / 8) * VOLTA, VOLTA / 8), i % 2 ? '#ff5a4a' : '#fff6e6', { x: -3.12, y: CHAO + 2.3, z: 1.7, rz: 0.18 }, 0.05));
    pc.push(p(toro(0.6, 0.24, 6, 10), '#ff5a4a', { x: 2.7, y: 1.2, z: 2.2, rx: -1.3 }));
    palmeira(pc, 2.8, -1.4, 4.2, 0.4, r);
  },
  corsario(pc, r) {
    ENFEITES.naufragio(pc, 5, {});
    palmeira(pc, -2.6, -2, 4.4, 3.6, r);
    palmeira(pc, 2.9, -1.2, 3.6, 0.3, r);
    bandeirola(pc, 2.6, CHAO, 1.8, '#2b2440', 2.6);
  },
  // o chefe: a carcaça do Rei Caranguejo, de coroa e tudo
  carcaca(pc, r, extra) {
    const casco = '#e0603a';
    const escuro = '#b04028';
    pc.push(p(bola(1, 1), casco, { y: CHAO + 1.3, z: -0.6, sx: 3.4, sy: 1.9, sz: 2.6 }));
    pc.push(p(bola(1, 1), '#f5a05a', { y: CHAO + 0.55, z: -0.3, sx: 3.1, sy: 0.9, sz: 2.5 }));
    for (let i = -2; i <= 2; i++) pc.push(p(cone(0.3, 0.9, 5), escuro, { x: i * 1.15, y: CHAO + 3 - Math.abs(i) * 0.4, z: -0.9, rz: -i * 0.3 }));
    for (const l of [-1, 1]) {
      pau(pc, [l * 0.9, CHAO + 2, 1.2], [l * 1.2, CHAO + 3.3, 1.9], 0.22, 0.18, escuro, 6);
      pc.push(p(bola(0.5, 1), '#fff6e6', { x: l * 1.2, y: CHAO + 3.5, z: 2 }));
      pc.push(p(bola(0.22, 0), '#241c36', { x: l * 1.2, y: CHAO + 3.5, z: 2.46 }));
      pau(pc, [l * 2.6, CHAO + 1, 0.4], [l * 4, CHAO + 2.2, 1.6], 0.55, 0.45, casco, 6);
      pc.push(p(bola(1, 1), casco, { x: l * 4.3, y: CHAO + 3, z: 1.9, sx: 1.15, sy: 1.35, sz: 0.85, rz: -l * 0.3 }));
      pc.push(p(cone(0.6, 1.9, 6), '#f5a05a', { x: l * 3.75, y: CHAO + 4.5, z: 1.9, rz: -l * 0.25 }));
      pc.push(p(cone(0.45, 1.5, 6), escuro, { x: l * 4.95, y: CHAO + 4.3, z: 1.9, rz: -l * 0.6 }));
      for (let k = 0; k < 3; k++) chifre(pc, [l * 2.4, CHAO + 1, -0.4 - k * 0.8], [l * 4, CHAO + 1.4, -0.5 - k * 1.1], [l * 4.7, -0.3, -0.6 - k * 1.3], 0.32, escuro);
    }
    pc.push(p(cil(1.1, 0.95, 0.7, 8, true), '#ffd23f', { y: CHAO + 3.5, z: -0.4, rz: 0.12 }));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * VOLTA;
      pc.push(p(cone(0.28, 0.8, 4), '#ffd23f', { x: Math.cos(a) * 1, y: CHAO + 4.15, z: -0.4 + Math.sin(a) * 1 }));
    }
    extra.brasa = { x: 0, z: 0.7, y: CHAO + 3.5, s: 0.26, sy: 1, cor: '#ff5a7a', fraca: 1 };
  },
};

const FLORESTA = {
  gigante(pc, r, extra, f = 1) {
    pau(pc, [0, 0.6, -0.3], [0.2, CHAO + 4.6 * f, -0.6], 1.7, 0.85, '#7a5030', 8);
    raizes(pc, 7, 0.9, 5.1, 2.9, 0.55, r);
    for (const [x, y, z] of [[-2.4, 4.4, 0.2], [2.5, 4.9, -0.4], [0.4, 3.9, -2.2]]) {
      pau(pc, [0.1, CHAO + 2.6 * f, -0.5], [x, CHAO + y * f - 0.8, z], 0.42, 0.24, '#7a5030', 6);
      copa(pc, x, CHAO + y * f - 0.3, z, 1.35, VERDES, r);
    }
    copa(pc, 0.2, CHAO + 5.6 * f, -0.7, 2.1, VERDES, r);
    for (const [x, y, z] of [[-3, 4.1, 0.9], [2.9, 4.5, 0.4], [-1.3, 4.9, 1], [1.5, 5.2, 0.9]]) {
      pau(pc, [x, CHAO + y * f - 2.4, z + 0.3], [x, CHAO + y * f - 0.3, z], 0.05, 0.08, '#8fd04a', 4, 0.25);
    }
    cogumelo(pc, 1.9, 1.7, 0.75, '#ff8a3d');
    cogumelo(pc, -2.2, 1.6, 0.55, '#ff5a7a');
    extra.brasa = { x: 0.1, z: 0.85, y: CHAO + 1.5, s: 0.32, sy: 1.5, cor: '#ffe27a', fraca: 1 };
  },
  viveiro(pc, r) {
    for (const [x, z, g] of [[-1.5, 1.4, 0.2], [1.4, 1.6, -0.25], [0.1, -0.4, 0]]) {
      pc.push(p(caixa(2.3, 0.55, 1.2), '#8a5a34', { x, y: CHAO + 0.2, z, ry: g }));
      for (let i = -1; i <= 1; i++) {
        pc.push(p(cil(0.07, 0.07, 0.7, 4), '#5d8f2e', { x: x + i * 0.68, y: CHAO + 0.75, z }));
        for (const l of [-1, 1]) pc.push(p(bola(0.34, 0), '#a5e04a', { x: x + i * 0.68 + l * 0.24, y: CHAO + 1.15, z, sy: 0.45, rz: l * 0.45 }, 0.2));
      }
    }
    arvore(pc, -2.1, -1.8, 3.4, 1.4, r);
    arvore(pc, 2.2, -1.6, 2.4, 1.1, r);
    raizes(pc, 6, 2.6, 5, 1.3, 0.35, r);
  },
  totem(pc, r, extra) {
    for (let i = 0; i < 3; i++) {
      const y = CHAO + 0.6 + i * 1.35;
      pc.push(p(caixa(1.9 - i * 0.22, 1.25, 1.5 - i * 0.16), i % 2 ? '#b9b58e' : '#9ea584', { y, ry: (i % 2) * 0.12 }));
      for (const l of [-1, 1]) pc.push(p(caixa(0.34, 0.26, 0.2), '#26351f', { x: l * 0.4, y: y + 0.2, z: 0.76 - i * 0.08 }));
      pc.push(p(caixa(0.7, 0.2, 0.2), '#26351f', { y: y - 0.3, z: 0.76 - i * 0.08 }));
    }
    for (const l of [-1, 1]) pc.push(p(cone(0.45, 1.8, 3), '#6cc246', { x: l * 1.35, y: CHAO + 3.4, rz: l * -1.2, sz: 0.35 }));
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * (0.85 + i * 0.33);
      const alt = [2.6, 1.3, 3, 0.9, 2][i];
      pc.push(p(cil(0.34, 0.42, alt, 7), '#c6c4a4', { x: Math.cos(a) * 3, y: CHAO + alt / 2, z: Math.sin(a) * 2.6 }));
      pc.push(p(bola(0.45, 0), '#5fae3e', { x: Math.cos(a) * 3, y: CHAO + alt + 0.1, z: Math.sin(a) * 2.6, sy: 0.5 }));
    }
    arvore(pc, 2.9, 1, 2.2, 1, r);
    extra.brasa = { x: 0, z: 0.7, y: CHAO + 3.9, s: 0.2, sy: 1.3, cor: '#7dffb0', fraca: 1 };
  },
  casa(pc, r, extra) {
    pau(pc, [-0.6, 0.6, -0.9], [-0.4, CHAO + 5.4, -1.2], 0.95, 0.5, '#7a5030', 8);
    raizes(pc, 6, 1.2, 4.9, 2.2, 0.4, r);
    pc.push(p(caixa(3.6, 0.25, 2.8), '#a8743e', { y: CHAO + 2.3, z: -0.1 }));
    pc.push(p(caixa(2.2, 1.5, 1.8), '#c98a4b', { x: 0.5, y: CHAO + 3.15, z: -0.1 }));
    pc.push(p(cone(1.9, 1.3, 4), '#e8803a', { x: 0.5, y: CHAO + 4.55, z: -0.1, ry: Math.PI / 4, sz: 0.85 }));
    pc.push(p(caixa(0.6, 0.6, 0.1), '#ffe36b', { x: 0.9, y: CHAO + 3.2, z: 0.82 }));
    for (const x of [-1.6, 1.6]) pc.push(p(cil(0.12, 0.12, 2.4, 5), '#6e4a2e', { x, y: CHAO + 1.1, z: 1.1 }));
    for (let i = 0; i < 5; i++) pc.push(p(caixa(0.7, 0.1, 0.12), '#e8c48a', { x: -0.6, y: CHAO + 0.4 + i * 0.42, z: 1.42 }));
    copa(pc, -0.6, CHAO + 6, -1.5, 1.7, VERDES, r);
    arvore(pc, 3, -1.4, 2.5, 1.1, r);
    extra.brasa = { x: 0.9, z: 0.9, y: CHAO + 3.2, s: 0.26, sy: 1, cor: '#ffd24a', fraca: 0 };
  },
  // o chefe: a mandíbula do que mora na correnteza, em pé feito um portão
  mandibula(pc, r, extra) {
    const osso = '#f4ecd2';
    for (const [t, y, z] of [[1, 0, 0], [0.9, -0.25, -0.35]]) pc.push(p(toro(3.5, 0.55, 6, 14, Math.PI), t === 1 ? osso : '#c04a5a', { y: CHAO + 0.4 + y, z, sy: 1.5, s: 1, sx: t }));
    for (let i = 1; i < 10; i++) {
      const a = (i / 10) * Math.PI;
      const x = Math.cos(a) * 2.95;
      const y = CHAO + 0.4 + Math.sin(a) * 2.95 * 1.5;
      pc.push(p(cone(0.36, 1.25, 4), '#ffffff', { x, y, z: 0.2, rz: a + Math.PI / 2 }));
    }
    pc.push(p(cil(0.45, 0.55, 7, 7), osso, { y: CHAO + 0.25, z: 0.6, rz: Math.PI / 2 }));
    for (let i = -3; i <= 3; i++) pc.push(p(cone(0.34, 1.1, 4), '#ffffff', { x: i * 0.8, y: CHAO + 1.1, z: 0.7 }));
    for (const l of [-1, 1]) arvore(pc, l * 3.2, -2.2, 3.4, 1.35, r);
    copa(pc, 0, CHAO + 0.8, -2.6, 1.6, VERDES, r);
    raizes(pc, 8, 2.8, 5.2, 1.4, 0.4, r);
    extra.brasa = { x: 0, z: -0.4, y: CHAO + 2.6, s: 0.55, sy: 1, cor: '#ff5a3a', fraca: 1 };
  },
};

function estacas(pc, x, z, s, extra) {
  const base = pc.length;
  for (const dx of [-1.3, 1.3]) for (const dz of [-1, 1]) pau(pc, [dx * 1.15, -0.4, dz * 1.15], [dx * 0.85, 2.9, dz * 0.85], 0.17, 0.13, '#4f3a26', 5);
  pc.push(p(caixa(3.4, 0.24, 2.8), '#8a6a3c', { y: 2.95 }));
  pc.push(p(caixa(2.3, 1.7, 1.8), '#a3854e', { y: 3.9, z: -0.2, rz: 0.04 }));
  pc.push(p(cone(2.15, 1.7, 7), '#7a5a7e', { y: 5.55, z: -0.2, rz: -0.08 }));
  pc.push(p(cone(1.3, 1.1, 7), '#94708e', { x: 0.1, y: 6.2, z: -0.2, rz: -0.14 }));
  pc.push(p(caixa(0.65, 0.65, 0.1), '#ffe36b', { x: 0.45, y: 4, z: 0.72, rz: 0.1 }));
  pc.push(p(caixa(0.6, 1.2, 0.1), '#3c2a1e', { x: -0.55, y: 3.7, z: 0.72 }));
  for (let i = 0; i < 5; i++) pc.push(p(caixa(0.9, 0.12, 0.3), '#8a6a3c', { y: 2.7 - i * 0.5, z: 1.55 + i * 0.3 }));
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s));
  for (let i = base; i < pc.length; i++) pc[i].applyMatrix4(m);
  extra.brasa = { x: x + 0.45 * s, z: z + 0.78 * s, y: 4 * s, s: 0.3 * s, sy: 1, cor: '#ffdc4a', fraca: 0 };
}
function arvoreSeca(pc, x, z, s) {
  pau(pc, [x, CHAO - 0.3, z], [x + 0.3 * s, CHAO + 3 * s, z], 0.4 * s, 0.2 * s, '#4c4034', 6);
  for (const [a, b, c] of [[1.4, 4, 0.2], [-1.1, 4.3, -0.3], [0.5, 4.6, 0.5]]) chifre(pc, [x + 0.25 * s, CHAO + 2.4 * s, z], [x + a * 0.6 * s, CHAO + 3.1 * s, z + c * s], [x + a * s, CHAO + b * s, z + c * s], 0.2 * s, '#4c4034');
  pc.push(p(bola(0.9, 0), '#7f9440', { x: x - 1 * s, y: CHAO + 3.9 * s, z: z - 0.3 * s, s, sy: s * 0.4 }, 0.3));
}

const PANTANO = {
  cabana(pc, r, extra) {
    estacas(pc, 0, 0.2, 1.05, extra);
    junco(pc, -3.8, 1.8, 1, r);
    junco(pc, 3.9, -0.6, 1.15, r);
    arvoreSeca(pc, -2.7, -1.9, 0.9);
  },
  caldeirao(pc, r, extra) {
    pc.push(p(bola(1.8, 1), '#33283e', { y: CHAO + 1.4, sy: 0.85 }));
    pc.push(p(toro(1.45, 0.24, 5, 12), '#4b3c58', { y: CHAO + 2.55, rx: Math.PI / 2 }));
    pc.push(p(cil(1.4, 1.4, 0.1, 12), '#b6ff3a', { y: CHAO + 2.55 }));
    for (const [x, y, z, s] of [[0.4, 2.75, 0.3, 0.4], [-0.6, 2.7, -0.2, 0.3], [0.1, 3.2, -0.4, 0.22], [-0.2, 3.8, 0.2, 0.16]]) pc.push(p(bola(s, 1), '#d8ff7a', { x, y: CHAO + y, z }, 0.15));
    for (const [x, z, s, cor] of [[-2.7, 1.4, 1, '#b5662f'], [2.6, 1.5, 1.15, '#8a5a9a'], [2.2, 2.7, 0.7, '#c98a4b'], [-1.6, 2.7, 0.75, '#5a7f8a']]) {
      pc.push(p(bola(0.62, 1), cor, { x, y: CHAO + 0.45 * s, z, s }));
      pc.push(p(cil(0.3, 0.26, 0.4, 8), cor, { x, y: CHAO + 1.05 * s, z, s }));
      pc.push(p(cil(0.36, 0.36, 0.12, 8), '#efe6c8', { x, y: CHAO + 1.28 * s, z, s }));
    }
    arvoreSeca(pc, -2.6, -1.8, 1.1);
    cogumelo(pc, 2.6, -1.6, 1.3, '#a64ac0');
    junco(pc, 4.1, 0.5, 1, r);
    extra.brasa = { x: 0, z: 0, y: CHAO + 2.65, s: 0.75, sy: 0.3, cor: '#c8ff4a', fraca: 1 };
  },
  cogumelos(pc, r, extra) {
    cogumelo(pc, -1.1, -0.6, 2.4, '#d8482f');
    cogumelo(pc, 1.9, 0.2, 1.7, '#a64ac0');
    cogumelo(pc, 0.4, 1.9, 1, '#e8803a');
    cogumelo(pc, -2.6, 1.6, 0.8, '#d8482f');
    junco(pc, 3.6, 1.8, 1, r);
    junco(pc, -3.8, -0.4, 0.9, r);
    extra.brasa = { x: 0.4, z: 1.9, y: CHAO + 0.9, s: 0.18, sy: 1, cor: '#e8f58c', fraca: 1 };
  },
  vila(pc, r, extra) {
    estacas(pc, 1.6, -0.8, 0.82, extra);
    estacas(pc, -2.2, 0.9, 0.66, {});
    for (let i = 0; i < 6; i++) pc.push(p(caixa(0.5, 0.14, 1), '#8a6a3c', { x: -1.2 + i * 0.42, y: 2 + i * 0.09, z: 0.5 - i * 0.22, ry: 0.45 }));
    junco(pc, 0.2, 3.6, 1.1, r);
    junco(pc, -3.6, -2, 1, r);
  },
  // o chefe: a toca do Resmungão, com o dono espiando
  toca(pc, r, extra) {
    pc.push(p(bola(1, 1), '#5a5a3c', { y: CHAO + 1.2, z: -1.2, sx: 3.6, sy: 3.4, sz: 2.6 }));
    for (let i = 0; i < 9; i++) {
      const a = (i / 8) * Math.PI;
      pc.push(p(pedra(1), i % 2 ? '#75714a' : '#636040', { x: Math.cos(a) * 2.5, y: CHAO + 0.4 + Math.sin(a) * 2.7, z: 1.1, s: 0.95, rx: i, ry: i * 2 }));
    }
    pc.push(p(bola(1, 1), '#160c22', { y: CHAO + 1.1, z: 0.9, sx: 2, sy: 2.1, sz: 0.7 }));
    for (const l of [-1, 1]) {
      pc.push(p(bola(0.5, 1), '#ffd23f', { x: l * 0.75, y: CHAO + 1.9, z: 1.55 }));
      pc.push(p(caixa(0.16, 0.6, 0.1), '#241c36', { x: l * 0.75, y: CHAO + 1.9, z: 2.04 }));
      for (const [z0, alto] of [[1.6, 2.2], [-1, 3.6]]) {
        for (let k = 0; k < 9; k++) {
          const u = k / 8;
          pc.push(p(bola(0.72 - u * 0.52, 0), k % 2 ? '#8a4a9e' : '#a35cb0', { x: l * (3.2 + u * 1.7 - Math.max(0, u - 0.6) * 3), y: 0.3 + Math.sin(u * 2.6) * alto, z: z0 + u * 0.8 }, u * 0.45));
        }
      }
    }
    cogumelo(pc, -1.4, -2.6, 1.1, '#d8482f');
    arvoreSeca(pc, 1.2, -2.8, 1.2);
    junco(pc, -3.9, 2.4, 1, r);
    junco(pc, 4, -1.6, 1.2, r);
    extra.brasa = { x: 0, z: 1.3, y: CHAO + 0.6, s: 0.4, sy: 0.4, cor: '#9dff5a', fraca: 1 };
  },
};

function rochedo(pc, x, z, s, r) {
  pc.push(p(pedra(1), r(0, 1) > 0.5 ? '#3a2b3c' : '#4a3544', { x, y: 0.8, z, sx: s, sy: s * r(1, 2), sz: s, rx: r(0, 1), ry: r(0, 3) }));
}
const DRAGAO = {
  vulcaozinho(pc, r, extra) {
    ENFEITES.vulcao(pc, 5.4, extra);
    for (const [x, z] of [[-3.2, 1.4], [3.3, 0.6], [2.4, -2.6]]) rochedo(pc, x, z, 0.8, r);
  },
  ninho(pc, r, extra) {
    pc.push(p(toro(2.5, 0.62, 6, 14), '#7a4a30', { y: CHAO + 0.45, rx: Math.PI / 2 }));
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * VOLTA;
      pau(pc, [Math.cos(a) * 2.2, CHAO + 0.3, Math.sin(a) * 2.2], [Math.cos(a + 0.9) * 3.1, CHAO + r(0.8, 1.3), Math.sin(a + 0.9) * 3.1], 0.14, 0.09, i % 2 ? '#a8743e' : '#c99a5a', 4);
    }
    pc.push(p(cil(2.2, 2.2, 0.2, 12), '#4a2c28', { y: CHAO + 0.2 }));
    ovo(pc, -0.8, CHAO + 0.2, 0, 1.35, 0.15);
    ovo(pc, 0.9, CHAO + 0.2, -0.4, 1.55, -0.1);
    ovo(pc, 0.4, CHAO + 0.2, 1.1, 1.05, -0.35);
    for (const [x, z, s] of [[-3.3, -1.6, 1.1], [3.4, -1, 0.9]]) {
      rochedo(pc, x, z, s, r);
      bico(pc, x + 0.4, z - 0.6, 0.6, 3.6, '#4a3544', 1);
    }
    extra.brasa = { x: 0, z: 0, y: CHAO + 0.6, s: 1.1, sy: 0.25, cor: '#ff8a2a', fraca: 1 };
  },
  obeliscos(pc, r, extra) {
    for (const [x, z, h, s] of [[0, -0.6, 5.4, 1.1], [-2.1, 0.7, 3.4, 0.85], [2, 0.3, 4, 0.9], [-0.6, 1.9, 2, 0.7], [1.6, -2.2, 2.8, 0.7]]) {
      pc.push(p(cil(0.55 * s, 0.85 * s, h, 5), '#3d2e42', { x, y: CHAO + h / 2, z, ry: x }));
      pc.push(p(cone(0.55 * s, 0.9, 5), '#ff7a2a', { x, y: CHAO + h + 0.45, z, ry: x }));
      for (let k = 0; k < 3; k++) pc.push(p(caixa(0.16, h * 0.2, 0.12), '#ff9d2e', { x: x + (k % 2 ? 0.14 : -0.12) * s, y: CHAO + h * (0.2 + k * 0.28), z: z + 0.68 * s, rz: k % 2 ? 0.5 : -0.5, rx: -0.06 }));
    }
    extra.brasa = { x: 0, z: -0.6, y: CHAO + 6.6, s: 0.4, sy: 1.4, cor: '#ffc53d', fraca: 1 };
    extra.fumaca = { y: CHAO + 6.8, s: 0.6 };
  },
  ossada(pc, r) {
    ENFEITES.baleia(pc, 5);
    const osso = '#f4ecd2';
    pc.push(p(bola(1, 1), osso, { x: -2.6, y: CHAO + 0.8, z: 2.2, sx: 1, sy: 0.8, sz: 1.2 }));
    pc.push(p(caixa(0.8, 0.5, 1), osso, { x: -2.6, y: CHAO + 0.4, z: 3.2 }));
    for (const l of [-1, 1]) {
      pc.push(p(bola(0.24, 0), '#241c36', { x: -2.6 + l * 0.45, y: CHAO + 1.05, z: 3.2 }));
      chifre(pc, [-2.6 + l * 0.6, CHAO + 1.3, 1.9], [-2.6 + l * 1.4, CHAO + 2.3, 1.4], [-2.6 + l * 1.3, CHAO + 3.2, 0.6], 0.3, '#d9c9a0');
    }
    rochedo(pc, 3, -2.2, 1.2, r);
    bico(pc, 3.6, -1.6, 0.6, 3.2, '#4a3544', 1);
  },
  // o chefe: o vulcão com o dono dormindo na beirada
  vulcao(pc, r, extra) {
    pc.push(p(cil(1.7, 5, 6, 11, true), '#4a3040', { y: CHAO + 2.6, z: -0.6 }));
    pc.push(p(cil(1.95, 2.1, 0.7, 11, true), '#ff6a22', { y: CHAO + 5.7, z: -0.6 }));
    pc.push(p(new THREE.CircleGeometry(1.9, 11), '#ffc53d', { y: CHAO + 5.9, z: -0.6, rx: -Math.PI / 2 }));
    for (const [a, larg] of [[0.5, 0.6], [1.45, 0.9], [2.5, 0.5], [4, 0.6]]) {
      const c = Math.cos(a);
      const s = Math.sin(a);
      pau(pc, [c * 2, CHAO + 5.6, s * 2 - 0.6], [c * 3.4, CHAO + 2.7, s * 3.4 - 0.6], larg * 0.45, larg * 0.3, '#ff8a2a', 4);
      pau(pc, [c * 3.4, CHAO + 2.7, s * 3.4 - 0.6], [c * 4.9, CHAO - 0.2, s * 4.9 - 0.6], larg * 0.6, larg * 0.45, '#ff6a22', 4);
    }
    // o dragão enrolado no alto
    const pele = '#2f8f7a';
    const barriga = '#ffd27a';
    for (let i = 0; i < 14; i++) {
      const u = i / 13;
      const a = 3.6 - u * 3.5;
      pc.push(p(bola(1, 1), pele, { x: Math.cos(a) * 2.3, y: CHAO + 6 + Math.sin(u * Math.PI) * 0.35, z: Math.sin(a) * 2.3 - 0.6, s: 0.25 + u * 0.65 }));
      if (i > 5) pc.push(p(cone(0.22, 0.65, 4), '#ff7a4a', { x: Math.cos(a) * 2.3, y: CHAO + 6.5 + u * 0.5, z: Math.sin(a) * 2.3 - 0.6 }));
    }
    pc.push(p(bola(1, 1), pele, { x: 2.5, y: CHAO + 6.7, z: 0.3, sx: 0.95, sy: 0.85, sz: 1.1 }));
    pc.push(p(caixa(0.9, 0.55, 1.2), barriga, { x: 2.6, y: CHAO + 6.45, z: 1.4 }));
    for (const l of [-1, 1]) {
      pc.push(p(bola(0.2, 0), '#ffe96b', { x: 2.55 + l * 0.45, y: CHAO + 7.1, z: 1.15 }));
      chifre(pc, [2.5 + l * 0.5, CHAO + 7.2, 0.2], [2.5 + l * 0.9, CHAO + 7.9, -0.4], [2.5 + l * 0.8, CHAO + 8.5, -1.2], 0.24, '#f4ecd2');
      const asa = new THREE.BufferGeometry();
      asa.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, l * 3.6, 2.6, -0.4, l * 3, 0.5, 0.2, 0, 0, 0, l * 3, 0.5, 0.2, l * 1.8, -0.2, 0.9, 0, 0, 0, l * 3, 0.5, 0.2, l * 3.6, 2.6, -0.4, 0, 0, 0, l * 1.8, -0.2, 0.9, l * 3, 0.5, 0.2], 3));
      asa.computeVertexNormals();
      pc.push(p(asa, '#ff7a4a', { x: l * 0.7, y: CHAO + 6.6, z: -2 }, (x) => Math.abs(x) * 0.09));
      pau(pc, [l * 0.7, CHAO + 6.6, -2], [l * 4.3, CHAO + 9.2, -2.4], 0.2, 0.08, pele, 5);
    }
    for (const [x, z] of [[-4.2, 1.8], [4.3, 1.2], [3.4, -3.4]]) bico(pc, x, z, 0.8, 3, '#3a2b3c', 0.5);
    extra.fumaca = { y: CHAO + 6.6, s: 1.2 };
    extra.brasa = { x: 0, z: -0.6, y: CHAO + 6, s: 1.3, sy: 0.3, cor: '#ffae2b', fraca: 1 };
  },
};

const GELO = {
  iceberg(pc, r) {
    bico(pc, -0.3, -0.8, 2.2, 6.2, '#cfeaff');
    bico(pc, 1.9, 0, 1.5, 4, '#8fc4f4');
    bico(pc, -2.3, 0.3, 1.3, 3, '#eaf7ff');
    bico(pc, 0.6, -2.4, 1.2, 3.4, '#6fa8e8');
    pinguim(pc, -0.9, CHAO, 2.4, 1.05, 0.3);
    pinguim(pc, 0.5, CHAO, 2.9, 0.85, -0.5);
    pinguim(pc, 2.4, CHAO, 1.8, 0.95, -0.2);
  },
  reliquias(pc, r, extra) {
    for (const [x, z, s, g] of [[0, -0.6, 2.2, 0.4], [-2.2, 0.8, 1.3, -0.3], [2.1, 0.5, 1.5, 0.8]]) {
      pc.push(p(caixa(1, 1, 1), '#8fd0f4', { x, y: CHAO + s * 0.45, z, ry: g, s }));
      pc.push(p(caixa(1.05, 0.2, 1.05), '#f4fcff', { x, y: CHAO + s * 0.96, z, ry: g, s }));
    }
    // o baú no alto, uma âncora e um ídolo
    pc.push(p(caixa(1.3, 0.75, 0.95), '#a4561f', { y: CHAO + 2.75, z: -0.6, ry: 0.4 }));
    pc.push(p(cil(0.48, 0.48, 1.34, 8), '#c46d27', { y: CHAO + 3.1, z: -0.6, rz: Math.PI / 2, ry: 0.4 }));
    pc.push(p(caixa(0.24, 1.2, 1.02), '#ffd23f', { y: CHAO + 2.85, z: -0.6, ry: 0.4 }));
    pc.push(p(cil(0.13, 0.13, 1.8, 5), '#4d5268', { x: -2.2, y: CHAO + 2.1, z: 0.8, rz: 0.25 }));
    pc.push(p(toro(0.65, 0.15, 5, 10, Math.PI), '#4d5268', { x: -2.05, y: CHAO + 1.9, z: 0.8, rz: Math.PI + 0.25 }));
    pc.push(p(bola(0.6, 0), '#ffd23f', { x: 2.1, y: CHAO + 2, z: 0.5, sy: 1.3 }));
    bico(pc, -2.6, -2, 1, 3.6, '#cfeaff');
    pinguim(pc, 0.8, CHAO, 2.6, 1, -0.3);
    extra.brasa = { x: 2.1, z: 0.5, y: CHAO + 3, s: 0.22, sy: 1.3, cor: '#8affff', fraca: 1 };
  },
  iglu(pc, r, extra) {
    pc.push(p(new THREE.SphereGeometry(2.3, 10, 5, 0, VOLTA, 0, Math.PI / 2), '#eef8ff', { x: -0.6, y: CHAO, z: -0.6 }));
    for (const y of [0.7, 1.45]) pc.push(p(toro(Math.sqrt(5.29 - y * y), 0.07, 4, 16), '#8fc4f4', { x: -0.6, y: CHAO + y, z: -0.6, rx: Math.PI / 2 }));
    pc.push(p(new THREE.CylinderGeometry(0.95, 0.95, 1.6, 9, 1, false, Math.PI / 2, Math.PI), '#d6eeff', { x: -0.6, y: CHAO, z: 1.6, rx: -Math.PI / 2 }));
    pc.push(p(new THREE.CircleGeometry(0.62, 9, 0, Math.PI), '#1f2a52', { x: -0.6, y: CHAO, z: 2.42 }));
    bico(pc, 2.6, -1.4, 1.4, 4.4, '#a8d8ff');
    pinguim(pc, 1.6, CHAO, 1.5, 1.15, -0.4);
    pinguim(pc, 2.8, CHAO, 0.7, 0.9, 0.2);
    pinguim(pc, -3, CHAO, 1.5, 0.95, 0.7);
    bandeirola(pc, -0.6, CHAO + 2.2, -0.6, '#ff5a4a', 1.6);
    extra.brasa = { x: -0.6, z: 2.45, y: CHAO + 0.2, s: 0.3, sy: 0.8, cor: '#ffc56b', fraca: 0 };
  },
  preso(pc, r, extra) {
    navio(pc, { casco: '#8a5530', faixa: '#e9a23f', vela: '#f4ecd8' });
    for (const [x, z, h, s] of [[2.8, 1.9, 2.4, 0.9], [-2.6, 1.8, 2, 1], [0.2, 2.2, 1.3, 1.1], [3.5, -1, 3, 0.9], [-3.3, -0.8, 3.4, 1.1]]) bico(pc, x, z, s, h, h > 2.4 ? '#8fc4f4' : '#cfeaff', 0.9);
  },
  // chefe do meio: o navio do Holandês, verde de alma penada
  holandes(pc, r, extra) {
    navio(pc, { casco: '#28525a', faixa: '#5cf0c0', vela: '#a8ffd8', s: 1.35, y: CHAO + 1.6, z: 0, ry: -0.5, rz: 0.1 });
    for (const [x, z, h, s] of [[3.6, 2.4, 3, 1.1], [-3, 2.6, 2.4, 1.2], [1, 3, 1.6, 1.2], [4, -1.6, 4.6, 1.2], [-4, -1, 4, 1.3], [-1, -3, 3, 1.1]]) bico(pc, x, z, s, h, h > 2.8 ? '#8fc4f4' : '#cfeaff', 0.8);
    extra.brasa = { x: -2.6, z: -1.2, y: CHAO + 4.9, s: 0.45, sy: 1.3, cor: '#6dffc0', fraca: 1 };
  },
  cemiterio(pc, r) {
    for (const [x, z, h, rz] of [[-1.8, -0.8, 5, 0.3], [0.8, -1.8, 4, -0.2], [2.4, 0.6, 3.2, -0.45]]) {
      pau(pc, [x, CHAO - 0.5, z], [x - rz * h, CHAO + h, z], 0.22, 0.13, '#5d4050');
      pau(pc, [x - rz * h * 0.75 - 1.1, CHAO + h * 0.75, z], [x - rz * h * 0.75 + 1.1, CHAO + h * 0.75 + 0.2, z], 0.09, 0.09, '#5d4050');
      pc.push(p(caixa(1.7, 1.1, 0.07), '#b9b4d6', { x: x - rz * h * 0.75, y: CHAO + h * 0.75 - 0.6, z, rz: rz * 0.4 }, 0.25));
    }
    for (let i = 0; i < 4; i++) pc.push(p(toro(1.3, 0.13, 4, 8, Math.PI), '#7a5060', { x: -1.6 + i * 0.85, y: CHAO, z: 1.6, ry: Math.PI / 2 + 0.2 }));
    bico(pc, 3.2, -1.6, 1.1, 3, '#cfeaff');
    bico(pc, -3.2, 0.9, 1, 2.2, '#8fc4f4');
    pinguim(pc, 1.7, CHAO, 2.3, 0.95, -0.3);
  },
  // o último chefe: a fortaleza de gelo
  fortaleza(pc, r, extra) {
    pc.push(p(caixa(5.8, 2.8, 3.4), '#8fc4f4', { y: CHAO + 1.3, z: -0.8 }));
    for (let i = 0; i < 6; i++) pc.push(p(caixa(0.6, 0.6, 0.5), '#eaf7ff', { x: -2.5 + i, y: CHAO + 3, z: 0.75 }));
    for (const [x, z, h, s] of [[-3.3, 0.8, 4.6, 1], [3.3, 0.8, 4.6, 1], [-2.8, -2.6, 5.4, 0.9], [2.8, -2.6, 5.4, 0.9], [0, -1.6, 7.4, 1.35]]) {
      pc.push(p(cil(0.9 * s, 1.05 * s, h, 8), '#cfeaff', { x, y: CHAO + h / 2, z }));
      pc.push(p(cil(1.15 * s, 1.05 * s, 0.45, 8), '#eaf7ff', { x, y: CHAO + h, z }));
      pc.push(p(cone(1.15 * s, 2.3 * s, 6), '#5468d8', { x, y: CHAO + h + 0.2 + 1.15 * s, z }));
      pc.push(p(caixa(0.36, 0.75, 0.15), '#c88aff', { x, y: CHAO + h * 0.68, z: z + 0.93 * s }));
    }
    pc.push(p(new THREE.CircleGeometry(1.1, 10, 0, Math.PI), '#2a2456', { y: CHAO + 0.9, z: 0.93 }));
    pc.push(p(caixa(2.2, 1.6, 0.1), '#2a2456', { y: CHAO + 0.1, z: 0.9 }));
    for (const x of [-4.2, 4.2]) bico(pc, x, -1, 0.9, 3.8, '#a8d8ff', 0.6);
    bandeirola(pc, 0, CHAO + 10, -1.6, '#c88aff', 2.2);
    extra.brasa = { x: 0, z: 1, y: CHAO + 4.2, s: 0.55, sy: 1.4, cor: '#d49cff', fraca: 1 };
  },
};

// casas: o marco de cada número (o quinto é sempre o chefe); arena: o que se sorteia no mar da fase
const TEMAS = {
  praia: { marcos: PRAIA, casas: ['cais', 'carga', 'castelo', 'corsario', 'carcaca'], arena: ['cais', 'castelo', 'corsario', 'carga'], mais: ['farol', 'cabana', 'baleia', 'mata'] },
  floresta: { marcos: FLORESTA, casas: ['gigante', 'viveiro', 'totem', 'casa', 'mandibula'], arena: ['gigante', 'viveiro', 'totem', 'casa'] },
  pantano: { marcos: PANTANO, casas: ['cabana', 'caldeirao', 'cogumelos', 'vila', 'toca'], arena: ['cabana', 'caldeirao', 'cogumelos', 'vila'] },
  dragao: { marcos: DRAGAO, casas: ['vulcaozinho', 'ninho', 'obeliscos', 'ossada', 'vulcao'], arena: ['vulcaozinho', 'ninho', 'obeliscos', 'ossada'] },
  gelo: { marcos: GELO, casas: ['iglu', 'reliquias', 'holandes', 'cemiterio', 'fortaleza'], arena: ['iceberg', 'reliquias', 'iglu', 'preso', 'cemiterio'] },
};

const PERFIS = {
  praia: [[[1.04, -1.4], [1, 0.05, '#c9903f'], [0.93, 0.5, '#e2ab58'], [0.77, 0.85, '#ffd97f'], [0.42, 1.2, '#f4c970'], [0, 1.35, '#ffd97f']], ['#3fae4f', '#72cf4c']],
  floresta: [[[1.02, -1.4], [0.97, 0.05, '#4c3a26'], [0.9, 0.7, '#66502f'], [0.78, 1.1, '#5f8a30'], [0.4, 1.3, '#4c7a2a'], [0, 1.4, '#5a8c30']], ['#2f7a34', '#4c9a38']],
  pantano: [[[1.08, -1.4], [1.03, 0.05, '#3a331c'], [0.92, 0.45, '#554a26'], [0.7, 0.9, '#6e6a2e'], [0.4, 1.25, '#5d6428'], [0, 1.4, '#6f7a30']], ['#7c8c30', '#98a53e']],
  dragao: [[[1.04, -1.4], [1, 0.2, '#241a28'], [0.94, 0.8, '#43303e'], [0.8, 1.1, '#5c3a42'], [0.45, 1.4, '#4c2f3a'], [0, 1.55, '#61404a']], ['#6e3a34', '#824438']],
  gelo: [[[1.04, -1.4], [1, 0.1, '#3f74c0'], [0.95, 0.85, '#6fb0ea'], [0.9, 1.25, '#bfe6ff'], [0.5, 1.45, '#eef8ff'], [0, 1.55, '#ffffff']], ['#f4fbff', '#ffffff']],
};

// o chão de cada mundo, com o que se espalha pela beirada
function chao(pc, tema, raio, r) {
  const [perfil, relva] = PERFIS[tema];
  pc.push(...monte(raio, perfil, tema === 'gelo' || tema === 'dragao' ? 11 : 20, r, tema === 'gelo' ? 0.08 : 0.04));
  if (tema !== 'gelo') pc.push(...monte(raio * r(0.58, 0.66), [[1.1, 0.8], [1, 1.35, relva[0]], [0.6, 1.62, relva[1]], [0, 1.72, relva[1]]], 13, r, 0.14));
  const volta = r(0, VOLTA);
  for (let i = 0; i < 10; i++) {
    const a = volta + (i / 10) * VOLTA + r(-0.2, 0.2);
    const x = Math.cos(a) * raio * r(0.78, 0.95);
    const z = Math.sin(a) * raio * r(0.78, 0.95);
    if (tema === 'praia') { if (i % 3 === 0) rocha(pc, x, z, r(0.35, 0.7), r); else if (i === 1) pc.push(p(cil(0.5, 0.5, 0.14, 5), '#ff8a3d', { x, y: 0.85, z })); }
    else if (tema === 'floresta') { if (i % 2) pc.push(p(bola(1, 0), VERDES[i % 4], { x, y: 1, z, s: r(0.45, 0.8), sy: 0.45 }, 0.1)); else pau(pc, [x * 0.8, 1.2, z * 0.8], [x * 1.35, -0.4, z * 1.35], 0.3, 0.1, '#7a5030'); }
    else if (tema === 'pantano') { if (i % 3 === 0) junco(pc, x, z, r(0.6, 0.9), r); else if (i % 3 === 1) vitoria(pc, x * 1.45, z * 1.45, r(0.55, 0.95), i === 4); else pc.push(p(bola(1, 0), '#8c9a34', { x, y: 0.9, z, s: r(0.4, 0.7), sy: 0.35 }, 0.1)); }
    else if (tema === 'dragao') { rochedo(pc, x, z, r(0.4, 0.85), r); if (i % 2) pc.push(p(caixa(0.16, 0.12, raio * 0.45), '#ff8a2a', { x: x * 0.68, y: 1.62, z: z * 0.68, ry: Math.PI / 2 - a + r(-0.5, 0.5) })); }
    else if (i % 2) bico(pc, x, z, r(0.4, 0.8), r(0.8, 1.9), i % 4 === 1 ? '#cfeaff' : '#8fc4f4', 0.7);
    else pc.push(p(pedra(1), '#ffffff', { x: x * 0.85, y: 1.3, z: z * 0.85, s: r(0.4, 0.8), sy: 0.35, ry: r(0, 3) }));
  }
}

const esticar = new THREE.Matrix4();
const NEVOA = new THREE.Color('#8b9cba');
// casa trancada: a mesma ilha, desbotada
function apagar(geometria) {
  const c = geometria.attributes.color;
  for (let i = 0; i < c.count; i++) {
    const cinza = c.getX(i) * 0.3 + c.getY(i) * 0.55 + c.getZ(i) * 0.15;
    c.setXYZ(i, (c.getX(i) * 0.35 + cinza * 0.65) * 0.5 + NEVOA.r * 0.5, (c.getY(i) * 0.35 + cinza * 0.65) * 0.5 + NEVOA.g * 0.5, (c.getZ(i) * 0.35 + cinza * 0.65) * 0.5 + NEVOA.b * 0.5);
  }
}

export function criarIlhaCampanha(mundo, ilha, indice) {
  const casa = ilha.fase ? fasePorId(ilha.fase) : null;
  const tema = MUNDOS[(casa?.mundo ?? mundo.fase.dados.mundo) - 1].tema;
  const { marcos, casas, arena, mais = [] } = TEMAS[tema];
  const opcoes = [...arena, ...mais];
  const tipo = casa ? casas[casa.numero - 1] : opcoes[(indice + mundo.ilhas[0].forma) % opcoes.length];
  const r = acaso(ilha.forma + 1);
  const pecas = [];
  const extra = {};
  chao(pecas, tema, ilha.raio, r);
  const inicio = pecas.length;
  if (marcos[tipo]) marcos[tipo](pecas, r, extra);
  else {
    // enfeites que a sobrevivência já tem, com palmeiras atrás
    ENFEITES[tipo]?.(pecas, 4.6, extra);
    for (let i = 0; i < (tipo === 'mata' ? 5 : 3); i++) palmeira(pecas, Math.cos(3.4 + i * 1.2) * 2.8, Math.sin(3.4 + i * 1.2) * 2.6, r(3, 4.6), 3.4 + i * 1.2, r);
  }
  // no tabuleiro os marcos crescem um pouco, para se lerem de longe
  const k = (ilha.raio / 4.6) * (casa ? (casa.objetivo.tipo === 'chefe' ? 1.38 : 1.25) : 1);
  const alto = casa ? 1.3 : Math.min(1.3, Math.max(0.85, k));
  // o chão fica onde está: só o que passa dele estica em altura
  esticar.makeScale(k, alto, k).setPosition(0, CHAO * (1 - alto), 0);
  for (let i = inicio; i < pecas.length; i++) pecas[i].applyMatrix4(esticar);
  for (const e of [extra.luz, extra.brasa, extra.fumaca]) if (e) { e.y = CHAO + (e.y - CHAO) * alto; e.x *= k; e.z *= k; e.s *= k; }
  const geometria = juntar(pecas);
  if (casa && !(ilha.fase in mundo.fase.progresso) && ilha.fase !== casaDaVez(mundo.fase.progresso).id) {
    apagar(geometria);
    return { geometria, extra: {} };
  }
  return { geometria, extra };
}

