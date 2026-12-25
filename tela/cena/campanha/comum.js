// O que as peças da campanha têm em comum.
import { THREE, ONDAS } from '../base.js';

export function instancias(cena, geometria, material, n, ordem = 0) {
  const m = new THREE.InstancedMesh(geometria, material, n);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.frustumCulled = false;
  m.renderOrder = ordem;
  m.count = 0;
  m.visible = false;
  cena.add(m);
  return m;
}

const boneco = new THREE.Object3D();
boneco.rotation.order = 'YZX';
export function por(malha, x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rz = 0, cor = null) {
  if (malha.count >= malha.instanceMatrix.count) return;
  boneco.position.set(x, y, z);
  boneco.rotation.set(0, ry, rz);
  boneco.scale.set(sx, sy, sz);
  boneco.updateMatrix();
  if (cor) malha.setColorAt(malha.count, cor);
  malha.setMatrixAt(malha.count++, boneco.matrix);
}

export function fechar(malha) {
  malha.visible = malha.count > 0;
  malha.instanceMatrix.needsUpdate = true;
  if (malha.instanceColor) malha.instanceColor.needsUpdate = true;
}

export const MAR_GLSL = `float alturaMar(vec2 p) { float y = 0.0; ${ONDAS.map(([dx, dz, k, a, w]) => `y += ${a.toFixed(4)} * sin((${dx.toFixed(4)} * p.x + ${dz.toFixed(4)} * p.y) * ${k.toFixed(4)} + ${w.toFixed(4)} * uT);`).join(' ')} return y; }`;

// facho de luz que some para cima
export function geometriaFacho(cor, raio = 1) {
  const g = new THREE.CylinderGeometry(raio * 1.15, raio * 0.75, 1, 10, 1, true).translate(0, 0.5, 0).toNonIndexed();
  g.deleteAttribute('uv');
  const c = new THREE.Color(cor);
  const tom = new Float32Array(g.attributes.position.count * 4);
  for (let i = 0; i < g.attributes.position.count; i++) tom.set([c.r, c.g, c.b, g.attributes.position.getY(i) < 0.5 ? 0.6 : 0], i * 4);
  g.setAttribute('color', new THREE.BufferAttribute(tom, 4));
  return g;
}
export const materialFacho = () => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
