// Ferramentas dos bichos: peças com pedaço que mexe (no shader) e que brilha, e o material que entende isso.
import { THREE, toon, peca, contorno } from '../base.js';
import { mergeGeometries, mergeVertices } from '../../../vendor/three/BufferGeometryUtils.js';

const PARADO = [0, 0, 0];

// mexe: deslocamento [x,y,z] (ou função do vértice) multiplicado pelo `aBate` da instância
export function P(geometria, cor, onde, { mexe = PARADO, brilho = 0 } = {}) {
  const g = peca(geometria, cor, onde);
  const p = g.attributes.position;
  const m = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) m.set(typeof mexe === 'function' ? mexe(p.getX(i), p.getY(i), p.getZ(i)) : mexe, i * 3);
  g.setAttribute('mexe', new THREE.BufferAttribute(m, 3));
  g.setAttribute('brilho', new THREE.BufferAttribute(new Float32Array(p.count).fill(brilho), 1));
  return g;
}
// textura sem textura: cada face um tom, pelo lugar dela
export function manchar(geometria, forca) {
  const p = geometria.attributes.position, c = geometria.attributes.color;
  const passo = geometria.index ? 1 : 3;
  for (let i = 0; i < p.count; i += passo) {
    let x = 0, y = 0, z = 0;
    for (let k = 0; k < passo; k++) { x += p.getX(i + k) / passo; y += p.getY(i + k) / passo; z += p.getZ(i + k) / passo; }
    const v = Math.sin(x * 12.9 + y * 78.2 + z * 37.7) * 43758.5;
    const f = 1 + (v - Math.floor(v) - 0.6) * forca + Math.min(0, y - 0.2) * forca;
    for (let k = 0; k < passo; k++) c.setXYZ(i + k, c.getX(i + k) * f, c.getY(i + k) * f, c.getZ(i + k) * f);
  }
  return geometria;
}
export function unir(pecas) {
  const g = mergeGeometries(pecas.flat());
  g.computeVertexNormals();
  return g;
}

export const esfera = (r, l = 8, a = 6) => new THREE.SphereGeometry(r, l, a);
export const cupula = (r, l = 10, a = 4, ate = Math.PI / 2) => new THREE.SphereGeometry(r, l, a, 0, Math.PI * 2, 0, ate);
export const bola = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
export const caixa = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const cone = (r, h, l = 6) => new THREE.ConeGeometry(r, h, l);
export const cilindro = (r1, r2, h, l = 8, aberto = false) => new THREE.CylinderGeometry(r1, r2, h, l, 1, aberto);

// olhão bravo, virado para cima e para a frente para ser lido de cima; lado = sinal de z
export function olho(x, y, z, s, lado, { branco = '#fffdf0', pupila = '#160f22', sobrancelha = '#160f22', brilho = 0, l = 6, a = 4 } = {}) {
  const pecas = [
    P(esfera(s, l, a), branco, { x, y, z }, { brilho }),
    P(bola(s * 0.5), pupila, { x: x + s * 0.6, y: y + s * 0.62, z: z - lado * s * 0.15 }),
  ];
  if (sobrancelha) pecas.push(P(caixa(s * 0.5, s * 0.34, s * 2.15), sobrancelha, { x: x - s * 0.08, y: y + s * 1.12, z, rx: -0.42 * lado, ry: -0.5 * lado }));
  return pecas;
}

// casco de barco: contorno visto de cima (meia boca), fundo mais estreito, convés
export function casco(pontos, altura, y, corLado, corConves, afina = 0.65) {
  const volta = [...pontos, ...pontos.slice(1, -1).reverse().map(([x, z]) => [x, -z])];
  const lados = [];
  const conves = [];
  for (let i = 0; i < volta.length; i++) {
    const [ax, az] = volta[i];
    const [bx, bz] = volta[(i + 1) % volta.length];
    const a = [ax, y + altura, az], b = [bx, y + altura, bz];
    const c = [ax * 0.9, y, az * afina], d = [bx * 0.9, y, bz * afina];
    lados.push(...a, ...b, ...c, ...b, ...d, ...c);
    conves.push(0, y + altura * 0.86, 0, bx * 0.86, y + altura * 0.86, bz * 0.82, ax * 0.86, y + altura * 0.86, az * 0.82);
    // borda grossa entre o costado e o convés
    const e = [ax * 0.86, y + altura, az * 0.82], f = [bx * 0.86, y + altura, bz * 0.82];
    lados.push(...a, ...e, ...b, ...b, ...e, ...f);
    lados.push(...e, ax * 0.86, y + altura * 0.86, az * 0.82, ...f, ...f, ax * 0.86, y + altura * 0.86, az * 0.82, bx * 0.86, y + altura * 0.86, bz * 0.82);
  }
  return [P(triangulos(lados), corLado), P(triangulos(conves), corConves)];
}
// triângulos soltos; `frenteVerso` para pano
export function triangulos(v, frenteVerso = false) {
  if (frenteVerso) {
    const n = v.length;
    for (let i = 0; i < n; i += 9) v.push(v[i], v[i + 1], v[i + 2], v[i + 6], v[i + 7], v[i + 8], v[i + 3], v[i + 4], v[i + 5]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}

function comMexe(s) {
  s.vertexShader = 'attribute vec3 mexe;\nattribute float aBate;\n' + s.vertexShader;
}
// instanceColor acima de 1 também clareia: (8,8,8) é o clarão branco de dano
export function material(opcoes) {
  const m = toon(opcoes);
  m.onBeforeCompile = (s) => {
    comMexe(s);
    s.vertexShader = 'attribute float brilho;\nvarying float vBrilho;\n' + s.vertexShader
      .replace('#include <begin_vertex>', 'vec3 transformed = position + mexe * aBate;\nvBrilho = brilho;')
      .replace('#include <color_vertex>', `#include <color_vertex>
#ifdef USE_INSTANCING_COLOR
  vColor.rgb = color.rgb * instanceColor.rgb + max(instanceColor.rgb - 1.0, 0.0) * 0.3;
#endif`);
    s.fragmentShader = 'varying float vBrilho;\n' + s.fragmentShader
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vBrilho;');
  };
  m.customProgramCacheKey = () => 'bicho';
  return m;
}

const cascas = new Map();
// o mesmo contorno de base.js, mas acompanhando o que mexe
export function casca(geometria, espessura) {
  const lisa = new THREE.BufferGeometry();
  lisa.setAttribute('position', geometria.attributes.position);
  lisa.setAttribute('mexe', geometria.attributes.mexe);
  const g = mergeVertices(lisa, 1e-3);
  g.computeVertexNormals();
  if (!cascas.has(espessura)) {
    const m = contorno(new THREE.BoxGeometry(), espessura).material.clone();
    m.onBeforeCompile = (s) => {
      comMexe(s);
      s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + mexe * aBate + normalize(normal) * ${espessura.toFixed(3)};`);
    };
    m.customProgramCacheKey = () => `casca${espessura}`;
    cascas.set(espessura, m);
  }
  return { geometria: g, material: cascas.get(espessura) };
}

// InstancedMesh com cor e bate por instância; `casca` divide matrizes e bate com o corpo
export function lote(cena, geometria, mat, max, espessura = 0) {
  geometria.setAttribute('aBate', new THREE.InstancedBufferAttribute(new Float32Array(max), 1).setUsage(THREE.DynamicDrawUsage));
  const malha = new THREE.InstancedMesh(geometria, mat, max);
  malha.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  malha.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3).fill(1), 3).setUsage(THREE.DynamicDrawUsage);
  malha.frustumCulled = false;
  malha.count = 0;
  cena.add(malha);
  const l = { malha, bate: geometria.attributes.aBate, max, casca: null };
  if (espessura) {
    const c = casca(geometria, espessura);
    c.geometria.setAttribute('aBate', l.bate);
    l.casca = new THREE.InstancedMesh(c.geometria, c.material, max);
    l.casca.instanceMatrix = malha.instanceMatrix;
    l.casca.frustumCulled = false;
    l.casca.count = 0;
    cena.add(l.casca);
  }
  return l;
}
export function por(l, matriz, cor, bate = 0) {
  const i = l.malha.count;
  if (i >= l.max) return;
  matriz.toArray(l.malha.instanceMatrix.array, i * 16);
  const c = l.malha.instanceColor.array;
  c[i * 3] = cor.r; c[i * 3 + 1] = cor.g; c[i * 3 + 2] = cor.b;
  l.bate.array[i] = bate;
  l.malha.count = i + 1;
  if (l.casca) l.casca.count = i + 1;
}
export function enviar(l) {
  if (!l.malha.count) return;
  l.malha.instanceMatrix.needsUpdate = true;
  l.malha.instanceColor.needsUpdate = true;
  l.bate.needsUpdate = true;
}

const q = new THREE.Quaternion();
const e = new THREE.Euler();
const pos = new THREE.Vector3();
const esc = new THREE.Vector3();
// matriz sem alocar; ordem YZX: primeiro o rumo, depois arfagem (rz) e rolagem (rx)
export function compor(saida, x, y, z, ry, sx, sy = sx, sz = sx, rz = 0, rx = 0) {
  return saida.compose(pos.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz, 'YZX')), esc.set(sx, sy, sz));
}

export function tinta(cor, i, t) {
  if (i.piscar > 0) return cor.setRGB(8, 8, 8);
  cor.setRGB(1, 1, 1);
  if (i.fogo > 0) { const f = 0.85 + Math.sin(t * 17 + i.id) * 0.15; cor.setRGB(1 + 1.6 * f, 1.3, 0.25); }
  if (i.gelo > 0) cor.setRGB(0.55, 1.15, 2);
  if (i.aviso > 0) { const a = i.aviso * (0.75 + Math.sin(t * 30) * 0.25); cor.r += 1.3 * a; cor.g *= 1 - 0.65 * a; cor.b *= 1 - 0.65 * a; }
  return cor;
}
