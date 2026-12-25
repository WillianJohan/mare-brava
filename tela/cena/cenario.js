// Ilhas, anel de minas, boias de aviso e os enfeites (gaivotas, peixes, fumaça).
import { THREE, toon, pintar, juntar, contorno, alturaMar } from './base.js';
import { criarTesouro } from './efeitos/tesouro.js';
import { ehCoop, foco } from './foco.js';
import { DUELO } from '../../nucleo/duelo.js';

const VOLTA = Math.PI * 2;

function acaso(semente) {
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
function p(geometria, cor, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, sx = s, sy = s, sz = s } = {}, balanco = 0) {
  const g = pintar(geometria, cor);
  const n = g.attributes.position.count;
  const b = new Float32Array(n);
  if (typeof balanco === 'function') for (let i = 0; i < n; i++) b[i] = balanco(g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i));
  else b.fill(balanco);
  g.setAttribute('balanco', new THREE.BufferAttribute(b, 1));
  return g.applyMatrix4(m4.compose(v3.set(x, y, z), quat.setFromEuler(euler.set(rx, ry, rz, 'YXZ')), e3.set(sx, sy, sz)));
}

// disco de anéis com a borda irregular: areia, grama
function monte(raio, perfil, lados, r, folga) {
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

function palmeira(pecas, x, z, altura, inclina, r) {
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
    pecas.push(p(g, i % 2 ? '#a9693a' : '#8d5230', {}, (_x, y) => peso(y)));
  }
  const [tx, ty, tz] = ponto(1);
  const giro = r(0, VOLTA);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const comp = altura * r(0.52, 0.66);
    const g = folha(comp, comp * 0.24);
    const forca = (vx) => 0.55 + (Math.abs(vx) / comp) * 0.6;
    pecas.push(p(g, ['#2fae4a', '#57cc45', '#3fbd52'][i % 3], { x: tx, y: ty + (i % 2) * 0.16, z: tz, ry: giro + (i / n) * VOLTA, rz: r(-0.1, 0.25) }, (vx) => forca(vx)));
  }
  for (let i = 0; i < 3; i++) pecas.push(p(new THREE.IcosahedronGeometry(0.27, 0), '#6b3b24', { x: tx + Math.cos(giro + i * 2.1) * 0.26, y: ty - 0.16, z: tz + Math.sin(giro + i * 2.1) * 0.26 }, 0.55));
}

function rocha(pecas, x, z, s, r, cor = '#8f93a8') {
  pecas.push(p(new THREE.DodecahedronGeometry(1, 0), cor, { x, y: s * 0.35 + 0.15, z, rx: r(0, 3), ry: r(0, 3), sx: s * r(0.8, 1.3), sy: s * r(0.7, 1.2), sz: s * r(0.8, 1.2) }));
}

const ENFEITES = {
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
  cabana(pecas, raio) {
    // chão alto e telhado pequeno: de cima ainda se vê porta e janela
    const s = Math.min(1.3, raio / 4.5);
    const chao = 1.5;
    pecas.push(p(new THREE.BoxGeometry(3.3, 0.25, 3), '#8d5230', { y: chao + 0.15, z: 0.25 * s, sx: s, sz: s }));
    pecas.push(p(new THREE.BoxGeometry(2.6, 2.1, 2), '#c98a4b', { y: chao + 0.2 + 1.05 * s, s }));
    pecas.push(p(new THREE.ConeGeometry(2.05, 1.7, 8), '#c9772f', { y: chao + 0.2 + 2.85 * s, s }));
    pecas.push(p(new THREE.ConeGeometry(1.3, 1.2, 8), '#e9a23f', { y: chao + 0.2 + 3.4 * s, ry: 0.4, s }));
    pecas.push(p(new THREE.BoxGeometry(0.8, 1.35, 0.14), '#4a2a1c', { x: -0.4 * s, y: chao + 0.2 + 0.68 * s, z: 1.02 * s, s }));
    pecas.push(p(new THREE.BoxGeometry(0.65, 0.65, 0.14), '#ffe36b', { x: 0.65 * s, y: chao + 0.2 + 1.05 * s, z: 1.02 * s, s }));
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
  },
};
const TIPOS = ['farol', 'caveira', 'cabana', 'vulcao', 'mata', 'mata'];

function criarIlha({ raio, forma }, indice) {
  const r = acaso(forma + 1);
  const tipo = TIPOS[(forma + indice) % TIPOS.length];
  const pecas = [];
  const extra = {};
  pecas.push(...monte(raio, [[1.04, -1.4], [1, 0.05, '#b9854a'], [0.93, 0.5, '#d29c55'], [0.77, 0.85, '#f7cf7c'], [0.42, 1.2, '#eebd68'], [0, 1.35, '#f7cf7c']], 20, r, 0.035));
  const grama = tipo === 'vulcao' || tipo === 'caveira' ? ['#4f8f4a', '#66a84f'] : ['#3fae4f', '#72cf4c'];
  pecas.push(...monte(raio * r(0.58, 0.66), [[1.1, 0.8], [1, 1.35, grama[0]], [0.6, 1.62, grama[1]], [0, 1.72, grama[1]]], 13, r, 0.14));

  // o que fica no meio
  ENFEITES[tipo]?.(pecas, raio, extra);

  const palmas = tipo === 'mata' ? 3 + Math.floor(raio / 2.5) : tipo === 'vulcao' || tipo === 'caveira' ? 2 : 3;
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
function criarIlhaTesouro({ raio, forma }) {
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

function geometriaMina() {
  const pecas = [p(new THREE.IcosahedronGeometry(1, 1), '#3d3560')];
  const eixos = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0.7, 0.7, 0], [-0.7, 0.7, 0], [0, 0.7, 0.7], [0, 0.7, -0.7]];
  for (const [x, y, z] of eixos) {
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, y, z).normalize());
    const haste = new THREE.ConeGeometry(0.26, 0.7, 5, 1, true);
    haste.translate(0, 1.22, 0);
    haste.applyQuaternion(q);
    pecas.push(p(haste, '#b9b4d6'));
  }
  pecas.push(p(new THREE.CylinderGeometry(1.02, 1.02, 0.26, 10, 1, true), '#ff2e88', { y: 0.05 }));
  pecas.push(p(new THREE.CylinderGeometry(0.3, 0.4, 0.45, 6), '#b9b4d6', { y: 1.05 }));
  return juntar(pecas);
}

function geometriaBoia() {
  return juntar([
    p(new THREE.CylinderGeometry(0.9, 0.75, 0.6, 8), '#ff2e88', { y: 0.15 }),
    p(new THREE.CylinderGeometry(0.58, 0.8, 0.55, 8), '#fff6e6', { y: 0.7 }),
    p(new THREE.CylinderGeometry(0.3, 0.55, 0.65, 8), '#ff2e88', { y: 1.3 }),
    p(new THREE.CylinderGeometry(0.06, 0.06, 1.3, 4), '#33304a', { y: 2.1 }),
    p(new THREE.ConeGeometry(0.42, 1, 3), '#ffd23f', { x: 0.45, y: 2.45, rz: -Math.PI / 2, sz: 0.25 }),
  ]);
}

function geometriaGaivota() {
  const g = new THREE.BufferGeometry();
  const asa = (l) => [0.35, 0, 0, -0.25, 0, 0, -0.1, 0.45, l * 0.9, -0.1, 0.45, l * 0.9, -0.25, 0, 0, -0.45, 0.35, l * 1.8];
  g.setAttribute('position', new THREE.Float32BufferAttribute([...asa(1), ...asa(-1)], 3));
  g.computeVertexNormals();
  return juntar([p(g, '#ffffff'), p(new THREE.OctahedronGeometry(0.3), '#fff1d0', { sx: 2.2, sy: 0.7, sz: 0.7 }), p(new THREE.ConeGeometry(0.1, 0.35, 4), '#ffa630', { x: 0.82, rz: -Math.PI / 2 })]);
}

export function criarCenario(palco) {
  const vento = { value: 0 };
  const material = toon();
  material.onBeforeCompile = (s) => {
    s.uniforms.uT = vento;
    s.vertexShader = `attribute float balanco;\nuniform float uT;\n${s.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 origem = modelMatrix[3].xyz;
      float fase = uT * 1.8 + origem.x * 0.13 + (position.x + position.z) * 0.22;
      transformed.x += sin(fase) * balanco * 0.32;
      transformed.z += cos(fase * 0.8) * balanco * 0.2;
      transformed.y += sin(fase * 1.7) * balanco * 0.1;`);
  };
  material.customProgramCacheKey = () => 'ilha';

  const instancias = (geometria, mat, n) => {
    const m = new THREE.InstancedMesh(geometria, mat, n);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    m.count = 0;
    palco.cena.add(m);
    return m;
  };
  const gMina = geometriaMina();
  const casca = contorno(new THREE.IcosahedronGeometry(1, 1), 0.14);
  const MINAS = 130;
  const minas = instancias(gMina, toon(), MINAS);
  const cascas = instancias(casca.geometry, casca.material, MINAS);
  const luzes = instancias(new THREE.IcosahedronGeometry(0.34, 1), new THREE.MeshBasicMaterial({ color: '#ffffff' }), MINAS);
  const apagada = new THREE.Color('#8a1650');
  const acesa = new THREE.Color('#ff5a7a');
  for (let i = 0; i < MINAS; i++) luzes.setColorAt(i, apagada);
  const boias = instancias(geometriaBoia(), toon(), 30);
  const gaivotas = instancias(geometriaGaivota(), toon({ side: THREE.DoubleSide }), 9);
  const PEIXES = 7;
  const peixes = instancias(juntar([
    p(new THREE.OctahedronGeometry(0.5), '#dff6ff', { sx: 1.8, sy: 0.75, sz: 0.45 }),
    p(new THREE.ConeGeometry(0.35, 0.5, 4), '#ffc53d', { x: -1.05, rz: -Math.PI / 2, sz: 0.3 }),
    p(new THREE.ConeGeometry(0.2, 0.4, 3), '#ffc53d', { y: 0.42, sz: 0.3 }),
  ]), toon(), PEIXES);
  const salto = Array.from({ length: PEIXES }, () => ({ inicio: -9, x: 0, z: 0, a: 0 }));
  const luzFarol = instancias(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffe96b' }), 15);
  const fumaca = instancias(new THREE.IcosahedronGeometry(1, 1), toon({ vertexColors: false, color: '#e4d9e6', emissive: '#4a3f52' }), 24);

  const boneco = new THREE.Object3D();
  boneco.rotation.order = 'YZX';
  function por(malha, i, x, y, z, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, rx = 0) {
    boneco.position.set(x, y, z);
    boneco.rotation.set(rx, ry, rz);
    boneco.scale.set(sx, sy, sz);
    boneco.updateMatrix();
    malha.setMatrixAt(i, boneco.matrix);
  }
  function fechar(malha, n) {
    malha.count = n;
    malha.instanceMatrix.needsUpdate = true;
  }

  let ilhas = [];
  let desenhado = null;

  const tesouro = criarTesouro(palco);
  // a ilha marcada troca de geometria enquanto durar a caçada
  let marcada = null;
  let normal = null;
  function desmarcar() {
    if (!marcada) return;
    marcada.malha.geometry.dispose();
    marcada.malha.geometry = normal;
    marcada.limpa = false;
    marcada = normal = null;
  }
  function cacada(mundo, dt, t) {
    const em = tesouro.atualizar(mundo, dt, t);
    const dado = mundo.tesouro;
    if (em && dado?.estado === 'ativa') {
      if (marcada && marcada.x === dado.x && marcada.z === dado.z) return;
      desmarcar();
      marcada = ilhas.find((i) => i.x === dado.x && i.z === dado.z) ?? null;
      if (!marcada) return;
      normal = marcada.malha.geometry;
      marcada.malha.geometry = criarIlhaTesouro(marcada);
      marcada.limpa = true;
    } else if (!em) desmarcar();
  }

  function recomecar(mundo) {
    desmarcar();
    tesouro.recomecar();
    for (const i of ilhas) { palco.cena.remove(i.malha); i.malha.geometry.dispose(); }
    ilhas = mundo.ilhas.map((ilha, indice) => {
      const { geometria, extra } = criarIlha(ilha, indice);
      const malha = new THREE.Mesh(geometria, material);
      malha.position.set(ilha.x, 0, ilha.z);
      palco.cena.add(malha);
      return { ...ilha, ...extra, malha };
    });
    desenhado = mundo;
    for (const s of salto) s.inicio = -9;
  }

  // só as peças do anel que estão perto do navio
  function anel(mundo, raio, espaco, giro, alcance, maximo, desde, cada) {
    const j = foco(mundo);
    let total = Math.floor((VOLTA * raio) / espaco);
    let resto = 1; // tamanho das peças ímpares
    if (mundo.duelo && !ehCoop(mundo)) {
      // o anel fechando: a quantidade só muda pela metade, para as peças não saltarem de lugar
      let cheio = Math.floor((VOLTA * DUELO.raio) / espaco / 8) * 8;
      while (VOLTA * raio < cheio * espaco * 0.5) cheio /= 2;
      total = cheio;
      resto = Math.min(1, Math.max(0, (VOLTA * raio) / (cheio * espaco) * 2 - 1));
    }
    const passoA = VOLTA / total;
    if (Math.hypot(j.x, j.z) < raio - alcance) return desde;
    const meio = Math.round((Math.atan2(j.z, j.x) - giro * passoA) / passoA);
    const lado = Math.min(Math.floor(total / 2) - 1, Math.ceil(alcance / espaco) + 1);
    let n = desde;
    for (let k = meio - lado; k <= meio + lado && n < maximo; k++) {
      const a = (k + giro) * passoA;
      const x = Math.cos(a) * raio;
      const z = Math.sin(a) * raio;
      if ((x - j.x) ** 2 + (z - j.z) ** 2 > alcance * alcance) continue;
      const indice = ((k % total) + total) % total;
      tamanho = indice % 2 ? resto : 1;
      if (tamanho > 0.05) cada(n++, x, z, indice, a);
    }
    return n;
  }

  let relogio = 0;
  let tamanho = 1;
  function mina(i, x, z, k) {
    const y = alturaMar(x, z, relogio) + 0.3 + Math.sin(relogio * 2.1 + k * 1.7) * 0.12;
    const rz = Math.sin(relogio * 1.3 + k) * 0.14;
    const rx = Math.cos(relogio * 1.1 + k * 2.3) * 0.14;
    const s = 1.15 * tamanho;
    por(minas, i, x, y, z, k, rz, s, s, s, rx);
    cascas.setMatrixAt(i, boneco.matrix);
    // as luzes correm pelo anel
    const acende = Math.sin(relogio * 6 - k * 0.8) > 0.35;
    luzes.setColorAt(i, acende ? acesa : apagada);
    por(luzes, i, x, y + 1.65 * tamanho, z, 0, 0, (acende ? 1.3 : 0.85) * tamanho);
  }
  function boia(i, x, z, k) {
    por(boias, i, x, alturaMar(x, z, relogio) - 0.05, z, k, Math.sin(relogio * 1.7 + k) * 0.18, tamanho, tamanho, tamanho, Math.cos(relogio * 1.4 + k) * 0.12);
  }

  function atualizar(mundo, dt, t) {
    if (mundo !== desenhado) recomecar(mundo);
    relogio = t;
    vento.value = t;
    const j = foco(mundo);
    const { raio } = mundo.config.mapa;

    let n = anel(mundo, raio + 1, 5.4, 0, 80, MINAS, 0, mina);
    n = anel(mundo, raio + 5.6, 5.4, 0.5, 80, MINAS, n, mina);
    fechar(minas, n);
    fechar(cascas, n);
    fechar(luzes, n);
    luzes.instanceColor.needsUpdate = true;
    fechar(boias, anel(mundo, raio - 21, 14, 0, 80, 30, 0, boia));

    let farois = 0;
    let puffs = 0;
    let aves = 0;
    for (const ilha of ilhas) {
      const d2 = (ilha.x - j.x) ** 2 + (ilha.z - j.z) ** 2;
      if (ilha.luz && !ilha.limpa) por(luzFarol, farois++, ilha.x, ilha.luz.y, ilha.z, 0, 0, ilha.luz.s * (1 + 0.18 * Math.sin(t * 4)));
      if (d2 > 120 * 120) continue;
      if (ilha.fumaca && !ilha.limpa && puffs <= 20) {
        for (let k = 0; k < 4; k++) {
          const f = (t * 0.22 + k / 4) % 1;
          const s = ilha.fumaca.s * Math.sin(Math.PI * Math.min(1, f * 0.9 + 0.06)) * (0.55 + f * 0.55);
          por(fumaca, puffs++, ilha.x + f * f * 3.4 + Math.sin(k * 7 + t) * 0.2, ilha.fumaca.y + f * 4.5, ilha.z - f * 1.2, k + f, f, s);
        }
      }
      if (aves < 9 && d2 < 70 * 70) {
        for (let k = 0; k < 3; k++) {
          const sentido = k % 2 ? 1 : 0.8;
          const a = t * 0.42 * sentido + k * 2.2 + ilha.forma;
          const r = ilha.raio * 0.9 + k * 1.4;
          const bate = Math.sin(t * 7 + k * 2 + ilha.forma);
          // planam a maior parte do tempo e batem asa em rajadas
          const asa = Math.sin(t * 0.9 + k * 3) > 0.2 ? bate : 0.35;
          por(gaivotas, aves++, ilha.x + Math.cos(a) * r, 9.5 + k * 1.3 + Math.sin(t + k) * 0.5, ilha.z + Math.sin(a) * r, -a - Math.PI / 2, 0, 0.62, 0.62 * asa * 1.5, 0.62);
        }
      }
    }
    fechar(luzFarol, farois);
    fechar(fumaca, puffs);
    fechar(gaivotas, aves);

    let pulando = 0;
    for (const s of salto) {
      let f = (t - s.inicio) / 0.95;
      if (f > 1) {
        // próximo pulo daqui a pouco, fora do caminho e da terra
        const a = Math.random() * VOLTA;
        const d = 11 + Math.random() * 18;
        s.x = j.x + Math.cos(a) * d;
        s.z = j.z + Math.sin(a) * d;
        s.a = Math.random() * VOLTA;
        const seco = ilhas.some((i) => (i.x - s.x) ** 2 + (i.z - s.z) ** 2 < (i.raio + 3) ** 2);
        s.inicio = t + 0.6 + Math.random() * 5 + (seco || Math.hypot(s.x, s.z) > raio - 20 ? 9 : 0);
        continue;
      }
      if (f < 0) continue;
      const avanco = (f - 0.5) * 3.4;
      const x = s.x + Math.cos(s.a) * avanco;
      const z = s.z + Math.sin(s.a) * avanco;
      por(peixes, pulando++, x, alturaMar(x, z, t) - 0.4 + Math.sin(f * Math.PI) * 2.2, z, -s.a, Math.cos(f * Math.PI) * 1.1, 0.85);
    }
    fechar(peixes, pulando);

    cacada(mundo, dt, t);
  }

  return { atualizar, reagir(e) { if (e.tipo === 'tesouro-conquistado') tesouro.vencer(); }, recomecar };
}
