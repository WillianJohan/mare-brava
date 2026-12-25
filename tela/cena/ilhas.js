// As ilhas: areia, grama, palmeiras, pedras e o enfeite de cada uma. O raio e a colisão são os do mundo.
import { THREE, pintar, juntar } from './base.js';

const VOLTA = Math.PI * 2;
export function acaso(semente) {
  let s = semente * 9301 + 49297;
  return (a = 0, b = 1) => {
    s = (s * 233280 + 12345) % 2147483647;
    return a + ((s % 100000) / 100000) * (b - a);
  };
}

const m4 = new THREE.Matrix4();
const quat = new THREE.Quaternion();
const euler = new THREE.Euler();
const v3 = new THREE.Vector3();
const e3 = new THREE.Vector3();

// pinta, posiciona e marca o quanto o vértice balança com o vento
export function p(geometria, cor, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, sx = s, sy = s, sz = s } = {}, balanco = 0) {
  const g = pintar(geometria, cor);
  const n = g.attributes.position.count;
  const b = new Float32Array(n);
  if (typeof balanco === 'function') for (let i = 0; i < n; i++) b[i] = balanco(g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i));
  else b.fill(balanco);
  g.setAttribute('balanco', new THREE.BufferAttribute(b, 1));
  return g.applyMatrix4(m4.compose(v3.set(x, y, z), quat.setFromEuler(euler.set(rx, ry, rz, 'YXZ')), e3.set(sx, sy, sz)));
}

// disco de anéis com a borda irregular: areia, grama
export function monte(raio, perfil, lados, r, folga) {
  const forma = Array.from({ length: lados }, () => 1 + r(-folga, folga));
  const ponto = (anel, i) => {
    const [f, y] = perfil[anel];
    const a = (i / lados) * VOLTA;
    const d = raio * f * forma[i % lados];
    return [Math.cos(a) * d, y, Math.sin(a) * d];
  };
  return perfil.slice(1).map(([, , cor], k) => {
    const pos = [];
    for (let i = 0; i < lados; i++) {
      const a = ponto(k, i);
      const b = ponto(k, i + 1);
      const c = ponto(k + 1, i);
      const d = ponto(k + 1, i + 1);
      pos.push(...a, ...c, ...b, ...b, ...c, ...d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return p(g, cor);
  });
}

// folha de palmeira: larga, serrilhada, caindo na ponta; aponta para +x
function folha(comp, larg) {
  const pos = [];
  const passos = 6;
  const no = (i) => {
    const f = i / passos;
    const w = larg * Math.sin(Math.PI * Math.min(0.93, f * 0.85 + 0.08)) * (i % 2 ? 1 : 0.72);
    return { x: comp * f, y: comp * (0.42 * f - 0.72 * f * f), w };
  };
  for (let i = 0; i < passos; i++) {
    const a = no(i);
    const b = no(i + 1);
    for (const lado of [1, -1]) {
      const tri = [[a.x, a.y + 0.14, 0], [a.x, a.y - 0.1, a.w * lado], [b.x, b.y - 0.1, b.w * lado], [a.x, a.y + 0.14, 0], [b.x, b.y - 0.1, b.w * lado], [b.x, b.y + 0.14, 0]];
      if (lado > 0) tri.reverse();
      for (const v of tri) pos.push(...v);
      for (let k = tri.length - 1; k >= 0; k--) pos.push(tri[k][0], tri[k][1] - 0.03, tri[k][2]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

export function palmeira(pecas, x, z, altura, inclina, r) {
  const base = 0.7;
  const gomos = 5;
  const ponto = (f) => [x + Math.cos(inclina) * f * f * altura * 0.32, base + f * altura, z + Math.sin(inclina) * f * f * altura * 0.32];
  const peso = (y) => Math.max(0, (y - base) / altura) ** 2 * 0.55;
  for (let i = 0; i < gomos; i++) {
    const a = ponto(i / gomos);
    const b = ponto((i + 1) / gomos);
    const dx = b[0] - a[0];
    const dz = b[2] - a[2];
    const h = altura / gomos;
    const g = new THREE.CylinderGeometry(0.27 - i * 0.022, 0.4 - i * 0.025, Math.hypot(dx, h, dz) + 0.06, 6, 1, true);
    g.applyQuaternion(quat.setFromUnitVectors(v3.set(0, 1, 0), e3.set(dx, h, dz).normalize()));
    g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    pecas.push(p(g, i % 2 ? '#b57440' : '#8d5230', {}, (_x, y) => peso(y)));
  }
  const [tx, ty, tz] = ponto(1);
  const giro = r(0, VOLTA);
  const n = 9;
  for (let i = 0; i < n; i++) {
    // as de cima são menores, claras e mais erguidas
    const alta = i >= 6;
    const comp = altura * (alta ? r(0.36, 0.44) : r(0.54, 0.68));
    const g = folha(comp, comp * 0.23);
    const forca = (vx) => 0.55 + (Math.abs(vx) / comp) * 0.6;
    pecas.push(p(g, alta ? '#8fe04a' : ['#2a9e48', '#46c043', '#35b04e'][i % 3], { x: tx, y: ty + (alta ? 0.3 : (i % 2) * 0.14), z: tz, ry: giro + (i / (alta ? 3 : 6)) * VOLTA + (alta ? 0.5 : 0), rz: alta ? r(0.35, 0.6) : r(-0.1, 0.25) }, (vx) => forca(vx)));
  }
  for (let i = 0; i < 3; i++) pecas.push(p(new THREE.IcosahedronGeometry(0.27, 0), '#6b3b24', { x: tx + Math.cos(giro + i * 2.1) * 0.26, y: ty - 0.16, z: tz + Math.sin(giro + i * 2.1) * 0.26 }, 0.55));
}

export function rocha(pecas, x, z, s, r, cor = '#8f93a8') {
  pecas.push(p(new THREE.DodecahedronGeometry(1, 0), cor, { x, y: s * 0.35 + 0.15, z, rx: r(0, 3), ry: r(0, 3), sx: s * r(0.8, 1.3), sy: s * r(0.7, 1.2), sz: s * r(0.8, 1.2) }));
}

export const ENFEITES = {
  farol(pecas, raio, extra) {
    const s = Math.min(1.25, raio / 4.6);
    for (let i = 0; i < 5; i++) pecas.push(p(new THREE.CylinderGeometry(1.2 - (i + 1) * 0.11, 1.2 - i * 0.11, 1.15, 9), i % 2 ? '#fff6e6' : '#ef4b3c', { y: 1.2 * s + (i + 0.5) * 1.15 * s, s }));
    const topo = 1.2 * s + 5.75 * s;
    pecas.push(p(new THREE.CylinderGeometry(1, 0.9, 0.22, 9), '#33304a', { y: topo + 0.1, s }));
    for (let i = 0; i < 6; i++) pecas.push(p(new THREE.BoxGeometry(0.1, 0.9, 0.1), '#33304a', { x: Math.cos(i * 1.047) * 0.62 * s, y: topo + 0.6 * s, z: Math.sin(i * 1.047) * 0.62 * s, s }));
    pecas.push(p(new THREE.ConeGeometry(0.95, 0.85, 9), '#ef4b3c', { y: topo + 1.45 * s, s }));
    extra.luz = { y: topo + 0.62 * s, s: 0.55 * s };
    rocha(pecas, 1.6 * s, 0.9 * s, s, () => 1);
  },
  caveira(pecas, raio) {
    const s = raio * 0.34;
    const osso = '#d9d6c3';
    const escuro = '#241c36';
    const y = 1 + s * 0.9;
    pecas.push(p(new THREE.IcosahedronGeometry(1, 1), osso, { y, sx: s * 1.1, sy: s, sz: s }));
    pecas.push(p(new THREE.BoxGeometry(1.2, 0.6, 0.9), osso, { y: y - s * 0.8, z: s * 0.35, s }));
    for (const lado of [-1, 1]) pecas.push(p(new THREE.IcosahedronGeometry(0.33, 1), escuro, { x: lado * s * 0.42, y: y + s * 0.12, z: s * 0.82, sx: s, sy: s * 1.15, sz: s * 0.6 }));
    pecas.push(p(new THREE.ConeGeometry(0.16, 0.3, 3), escuro, { y: y - s * 0.3, z: s * 0.99, rx: 0.25, s }));
    for (let i = -2; i <= 2; i++) pecas.push(p(new THREE.BoxGeometry(0.17, 0.3, 0.12), '#f3efda', { x: i * s * 0.22, y: y - s * 0.66, z: s * 0.82, s }));
  },
  cabana(pecas, raio, extra) {
    // chão alto e telhado pequeno: de cima ainda se vê porta e janela
    const s = Math.min(1.3, raio / 4.5);
    const chao = 1.5;
    pecas.push(p(new THREE.BoxGeometry(3.3, 0.25, 3), '#8d5230', { y: chao + 0.15, z: 0.25 * s, sx: s, sz: s }));
    pecas.push(p(new THREE.BoxGeometry(2.6, 2.1, 2), '#c98a4b', { y: chao + 0.2 + 1.05 * s, s }));
    pecas.push(p(new THREE.ConeGeometry(2.05, 1.7, 8), '#c9772f', { y: chao + 0.2 + 2.85 * s, s }));
    pecas.push(p(new THREE.ConeGeometry(1.3, 1.2, 8), '#e9a23f', { y: chao + 0.2 + 3.4 * s, ry: 0.4, s }));
    pecas.push(p(new THREE.BoxGeometry(0.8, 1.35, 0.14), '#4a2a1c', { x: -0.4 * s, y: chao + 0.2 + 0.68 * s, z: 1.02 * s, s }));
    pecas.push(p(new THREE.BoxGeometry(0.65, 0.65, 0.14), '#ffe36b', { x: 0.65 * s, y: chao + 0.2 + 1.05 * s, z: 1.02 * s, s }));
    extra.brasa = { x: 0.65 * s, z: 1.1 * s, y: chao + 0.2 + 1.05 * s, s: 0.3 * s, sy: 1, cor: '#ffd24a', fraca: 0 };
    for (let i = 0; i < 2; i++) pecas.push(p(new THREE.CylinderGeometry(0.42, 0.42, 0.9, 8), '#a8622f', { x: (-2.1 + i * 0.2) * s, y: chao + 0.2, z: (0.5 + i * 0.95) * s, s }));
    pecas.push(p(new THREE.CylinderGeometry(0.07, 0.07, 3.4, 5), '#6b3b24', { x: 2.1 * s, y: chao + 1.5 * s, z: 0.8 * s, s }));
    pecas.push(p(new THREE.BoxGeometry(1.2, 0.75, 0.08), '#33304a', { x: 2.75 * s, y: chao + 2.85 * s, z: 0.8 * s, s }, 0.3));
    pecas.push(p(new THREE.OctahedronGeometry(0.2, 0), '#fff6e6', { x: 2.75 * s, y: chao + 2.85 * s, z: 0.86 * s, s }, 0.3));
  },
  vulcao(pecas, raio, extra) {
    const s = raio / 5;
    pecas.push(p(new THREE.CylinderGeometry(0.95, 3.1, 4, 10, 1, true), '#6d5566', { y: 0.8 + 2 * s, s }));
    pecas.push(p(new THREE.CylinderGeometry(1.08, 1.2, 0.5, 10, 1, true), '#ff7a2a', { y: 0.8 + 3.95 * s, s }));
    pecas.push(p(new THREE.CircleGeometry(1.05, 10), '#ffc53d', { y: 0.8 + 4.1 * s, rx: -Math.PI / 2, s }));
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + 0.4;
      pecas.push(p(new THREE.BoxGeometry(0.34, 2.1, 0.2), '#ff7a2a', { x: Math.cos(a) * 1.62 * s, y: 0.8 + 2.75 * s, z: Math.sin(a) * 1.62 * s, ry: Math.PI / 2 - a, rx: -0.49, s }));
    }
    extra.fumaca = { y: 0.8 + 4.4 * s, s };
    extra.brasa = { x: 0, z: 0, y: 0.8 + 4.2 * s, s: 0.7 * s, sy: 0.35, cor: '#ffae2b', fraca: 1 };
  },
  // colunas de um templo afundado, uma caída, e um ídolo de pedra
  ruina(pecas, raio, extra) {
    const s = Math.min(1.25, raio / 4.6);
    const pedra = '#d8d2c0';
    const musgo = '#7fa86a';
    pecas.push(p(new THREE.CylinderGeometry(2.7, 2.9, 0.35, 8), '#b7b0a0', { y: 1.7, s: 1, sx: s, sz: s }));
    [2.9, 1.6, 3.4, 0.8, 2.2].forEach((alt, i) => {
      const a = Math.PI * (0.8 + i * 0.35);
      const x = Math.cos(a) * 2.1 * s;
      const z = Math.sin(a) * 2.1 * s;
      pecas.push(p(new THREE.CylinderGeometry(0.33, 0.4, alt * s, 7), i % 2 ? '#c6bfac' : pedra, { x, y: 1.8 + (alt * s) / 2, z }));
      pecas.push(p(new THREE.BoxGeometry(0.95, 0.24, 0.95), alt > 2.5 ? pedra : musgo, { x, y: 1.9 + alt * s, z, ry: alt, rz: alt > 2.5 ? 0 : 0.25, s }));
    });
    pecas.push(p(new THREE.CylinderGeometry(0.36, 0.36, 2.6, 7), '#c6bfac', { x: 0.7 * s, y: 2.15, z: 1.5 * s, rz: Math.PI / 2, ry: 0.45, s }));
    pecas.push(p(new THREE.BoxGeometry(1.2, 1.5, 0.9), '#8f9a94', { y: 2.5, z: -0.3 * s, s }));
    for (const lado of [-1, 1]) pecas.push(p(new THREE.BoxGeometry(0.3, 0.2, 0.1), '#2e2842', { x: lado * 0.28 * s, y: 2.55 + 0.25 * s, z: 0.18 * s, s }));
    pecas.push(p(new THREE.BoxGeometry(0.24, 0.55, 0.3), '#767f7c', { y: 2.45, z: 0.2 * s, s }));
    extra.brasa = { x: 0, z: -0.3 * s, y: 2.55 + 1.05 * s, s: 0.34 * s, sy: 1.3, cor: '#5cf0d0', fraca: 1 };
  },
  // esqueleto de baleia estirado na praia
  baleia(pecas, raio) {
    const s = raio / 5;
    const osso = '#f1ead2';
    const y = 1.75;
    const base = pecas.length;
    pecas.push(p(new THREE.BoxGeometry(5.6 * s, 0.22, 0.22), '#ddd4b6', { x: 0.1 * s, y: y - 0.25 }));
    for (let i = 0; i < 6; i++) {
      const x = (-2.2 + i * 0.85) * s;
      const r = (1.15 - Math.abs(i - 3) * 0.17) * s;
      pecas.push(p(new THREE.TorusGeometry(r, 0.13 * s, 4, 9, Math.PI), osso, { x, y: y - 0.15, ry: Math.PI / 2, rx: (i % 2) * 0.08 }));
      pecas.push(p(new THREE.IcosahedronGeometry(0.24, 0), '#ddd4b6', { x, y: y - 0.15 + r, s }));
    }
    pecas.push(p(new THREE.IcosahedronGeometry(1, 1), osso, { x: 3.2 * s, y: y + 0.1, sx: 1.25 * s, sy: 0.6 * s, sz: 0.85 * s }));
    for (const lado of [-1, 1]) {
      pecas.push(p(new THREE.ConeGeometry(0.22, 1.7, 5), osso, { x: 4.4 * s, y: y - 0.1, z: lado * 0.42 * s, rz: -Math.PI / 2, ry: lado * 0.16, s }));
      pecas.push(p(new THREE.IcosahedronGeometry(0.26, 0), '#2e2842', { x: 3.35 * s, y: y + 0.45 * s, z: lado * 0.55 * s, s }));
    }
    for (let i = 0; i < 4; i++) pecas.push(p(new THREE.IcosahedronGeometry(0.2 - i * 0.03, 0), osso, { x: (-2.75 - i * 0.36) * s, y: y - 0.25, z: i * i * 0.07 * s, s }));
    // de viés para a câmera: as costelas aparecem em arco
    for (let i = base; i < pecas.length; i++) pecas[i].applyMatrix4(m4.makeRotationY(-1));
  },
  // um navio encalhado, de banda, com o mastro quebrado e a carga espalhada
  naufragio(pecas, raio, extra) {
    const s = Math.min(1.3, raio / 4.8);
    const base = pecas.length;
    const casco = '#7a4a2b';
    // meio casco: tábuas, costelas expostas na popa e proa erguida
    pecas.push(p(new THREE.CylinderGeometry(1.25, 1.25, 3.4, 8, 1, true, Math.PI, Math.PI), casco, { x: 0.3, rz: Math.PI / 2 }));
    pecas.push(p(new THREE.CylinderGeometry(1.12, 1.12, 3.3, 8, 1, true, Math.PI, Math.PI), '#3f2618', { x: 0.3, rz: Math.PI / 2, sz: -1 }));
    pecas.push(p(new THREE.ConeGeometry(1.25, 1.8, 8), casco, { x: 2.85, rz: -Math.PI / 2 }));
    for (const lado of [-1, 1]) pecas.push(p(new THREE.BoxGeometry(3.5, 0.2, 0.2), '#e9a23f', { x: 0.3, z: lado * 1.22 }));
    for (let i = 0; i < 3; i++) pecas.push(p(new THREE.TorusGeometry(1.15, 0.11, 4, 8, Math.PI), '#9c6238', { x: -1.75 - i * 0.55, ry: Math.PI / 2, rz: Math.PI, sx: 1 - i * 0.12 }));
    pecas.push(p(new THREE.CylinderGeometry(0.14, 0.18, 3.1, 6), '#5d3820', { x: 0.5, y: 1.1, rz: 0.2 }));
    pecas.push(p(new THREE.CylinderGeometry(0.09, 0.09, 2.2, 5), '#5d3820', { x: 0.3, y: 1.9, rx: Math.PI / 2 + 0.2 }));
    pecas.push(p(new THREE.BoxGeometry(0.08, 1.15, 1.5), '#efe3c4', { x: 0.45, y: 1.3, z: 0.25, rx: 0.2 }, 0.35));
    const casca = new THREE.Matrix4().compose(v3.set(-0.3 * s, 2.35, -0.2 * s), quat.setFromEuler(euler.set(0.32, -0.45, 0.14)), e3.set(s, s, s));
    for (let i = base; i < pecas.length; i++) pecas[i].applyMatrix4(casca);
    for (const [x, z, a] of [[-2.2, 1.7, 0.4], [1.8, 1.9, 1.3]]) pecas.push(p(new THREE.CylinderGeometry(0.4, 0.4, 0.85, 8), '#a8622f', { x: x * s, y: 1.6, z: z * s, rz: a, s }));
    pecas.push(p(new THREE.BoxGeometry(0.85, 0.5, 0.65), '#8a5530', { x: 0.2 * s, y: 1.6, z: 2.1 * s, ry: 0.5, s }));
    for (let i = 0; i < 5; i++) pecas.push(p(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 7), '#ffd23f', { x: (0.55 + i * 0.22) * s, y: 1.55 + (i % 2) * 0.1, z: (2.4 - (i % 3) * 0.25) * s, s }));
  },
};
const TIPOS = ['farol', 'caveira', 'cabana', 'vulcao', 'ruina', 'baleia', 'naufragio', 'mata'];

export function criarIlha({ raio, forma }, indice) {
  const r = acaso(forma + 1);
  const tipo = TIPOS[(forma + indice) % TIPOS.length];
  const pecas = [];
  const extra = {};
  pecas.push(...monte(raio, [[1.04, -1.4], [1, 0.05, '#b9854a'], [0.93, 0.5, '#d29c55'], [0.77, 0.85, '#f7cf7c'], [0.42, 1.2, '#eebd68'], [0, 1.35, '#f7cf7c']], 20, r, 0.035));
  const grama = tipo === 'vulcao' || tipo === 'caveira' ? ['#4f8f4a', '#66a84f'] : ['#3fae4f', '#72cf4c'];
  pecas.push(...monte(raio * r(0.58, 0.66), [[1.1, 0.8], [1, 1.35, grama[0]], [0.6, 1.62, grama[1]], [0, 1.72, grama[1]]], 13, r, 0.14));

  // o que fica no meio
  ENFEITES[tipo]?.(pecas, raio, extra);

  const palmas = tipo === 'mata' ? 3 + Math.floor(raio / 2.5) : tipo === 'farol' || tipo === 'cabana' ? 3 : 2;
  const giro = r(0, VOLTA);
  for (let i = 0; i < palmas; i++) {
    let a = giro + (i / palmas) * VOLTA + r(-0.35, 0.35);
    // a frente (sul) fica livre para se ver o enfeite
    if (tipo !== 'mata' && Math.sin(a) > 0.55) a = -a;
    const d = raio * (tipo === 'mata' && i === 0 ? 0.1 : r(0.5, 0.7));
    palmeira(pecas, Math.cos(a) * d, Math.sin(a) * d, r(3, 4.6) * Math.min(1.2, 0.65 + raio / 14), a + r(-0.7, 0.7), r);
  }
  const pedras = 3 + Math.floor(r(0, 4));
  for (let i = 0; i < pedras; i++) {
    const a = r(0, VOLTA);
    const s = r(0.4, 0.95);
    const d = raio * r(0.74, 0.92) - s * 0.3;
    rocha(pecas, Math.cos(a) * d, Math.sin(a) * d, s, r, i % 2 ? '#8f93a8' : '#767a94');
  }
  for (let i = 0; i < 9; i++) {
    const a = r(0, VOLTA);
    const d = raio * r(0.3, 0.62);
    pecas.push(p(new THREE.IcosahedronGeometry(1, 0), i % 4 ? grama[i % 2] : '#ff8fb0', { x: Math.cos(a) * d, y: 1.5, z: Math.sin(a) * d, s: i % 4 ? r(0.4, 0.8) : 0.28, ry: r(0, 3) }, 0.12));
  }
  // estrela-do-mar na praia
  const a = r(0.4, 2.7);
  pecas.push(p(new THREE.CylinderGeometry(0.5, 0.5, 0.14, 5), '#ff8a3d', { x: Math.cos(a) * raio * 0.82, y: 0.8, z: Math.sin(a) * raio * 0.82, sx: 0.8, sz: 0.8 }));
  return { geometria: juntar(pecas), extra };
}

// a mesma ilha limpa para a caçada: areia plana no alto, palmeiras só atrás e dos lados
export function criarIlhaTesouro({ raio, forma }) {
  const r = acaso(forma + 1);
  const pecas = [];
  pecas.push(...monte(raio, [[1.04, -1.4], [1, 0.05, '#c9903f'], [0.95, 0.55, '#e0a951'], [0.86, 1, '#ffd977'], [0.74, 1.18, '#f4c866'], [0, 1.2, '#ffe08a']], 20, r, 0.035));
  for (const a of [Math.PI * 0.93, Math.PI * 1.72, Math.PI * 0.07]) {
    palmeira(pecas, Math.cos(a) * raio * 0.74, Math.sin(a) * raio * 0.74, r(3.4, 4.4) * Math.min(1.2, 0.65 + raio / 14), a, r);
  }
  for (let i = 0; i < 6; i++) {
    const a = r(0, VOLTA);
    rocha(pecas, Math.cos(a) * raio * 0.88, Math.sin(a) * raio * 0.88, r(0.35, 0.7), r, i % 2 ? '#8f93a8' : '#767a94');
  }
  return juntar(pecas);
}

