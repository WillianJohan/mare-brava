// Geometrias pequenas usadas por tiros e efeitos.
import { THREE, peca, juntar, pintar } from '../base.js';
import { mergeGeometries, mergeVertices } from '../../../vendor/three/BufferGeometryUtils.js';

export const esfera = (r, a = 8, b = 6) => new THREE.SphereGeometry(r, a, b);
export const bola = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
export const caixa = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const cilindro = (r0, r1, h, n = 8, aberto = false) => new THREE.CylinderGeometry(r0, r1, h, n, 1, aberto);
export const cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n);
export const toro = (r, t, a = 6, b = 10, arco) => new THREE.TorusGeometry(r, t, a, b, arco);

// contorno embutido: uma casca do avesso em volta, tudo numa chamada de desenho só
export function comBorda(geometria, espessura, cor, ...mais) {
  const lisa = geometria.clone();
  for (const nome of Object.keys(lisa.attributes)) if (nome !== 'position') lisa.deleteAttribute(nome);
  const soldada = mergeVertices(lisa, 1e-3);
  soldada.computeVertexNormals();
  const miolo = geometria.clone();
  if (!miolo.attributes.normal) miolo.computeVertexNormals();
  const partes = [miolo];
  const bordas = [[espessura, cor]];
  for (let i = 0; i < mais.length; i += 2) bordas.push([mais[i], mais[i + 1]]);
  for (const [grossura, tinta] of bordas) {
    const g = soldada.clone();
    const p = g.attributes.position;
    const nor = g.attributes.normal;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + nor.getX(i) * grossura, p.getY(i) + nor.getY(i) * grossura, p.getZ(i) + nor.getZ(i) * grossura);
    const casca = pintar(g, tinta);
    const v = casca.attributes.position.array;
    for (let i = 0; i < v.length; i += 9) for (let k = 0; k < 3; k++) { const t = v[i + 3 + k]; v[i + 3 + k] = v[i + 6 + k]; v[i + 6 + k] = t; }
    casca.computeVertexNormals();
    partes.push(casca);
  }
  return mergeGeometries(partes);
}

// luz de desenho em 3 tons gravada nos vértices, para material sem iluminação
export function sombrear(geometria) {
  const n = geometria.attributes.normal;
  const c = geometria.attributes.color;
  for (let i = 0; i < c.count; i++) {
    const luz = n.getX(i) * -0.35 + n.getY(i) * 0.8 + n.getZ(i) * 0.45;
    const k = luz > 0.55 ? 1 : luz > 0 ? 0.82 : 0.62;
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
  }
  return geometria;
}

export function estrela(pontas, dentro) {
  const s = new THREE.Shape();
  for (let i = 0; i < pontas * 2; i++) {
    const a = (i / (pontas * 2)) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 ? dentro : 1;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  return new THREE.ShapeGeometry(s);
}

export function coracao(fundura) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.9);
  s.bezierCurveTo(-1.5, 0.1, -0.9, 1.25, 0, 0.45);
  s.bezierCurveTo(0.9, 1.25, 1.5, 0.1, 0, -0.9);
  return new THREE.ExtrudeGeometry(s, { depth: fundura, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -fundura / 2);
}

// gota de fogo: larga embaixo, ponta em cima
export function gota(cor, miolo) {
  const perfil = [[0, -0.45], [0.42, -0.25], [0.5, 0.05], [0.3, 0.45], [0, 1.1]].map(([x, y]) => new THREE.Vector2(x, y));
  const fora = new THREE.LatheGeometry(perfil, 6);
  if (!miolo) return juntar([peca(fora, cor)]);
  // o miolo sai pela frente (a câmera fica sempre em +z e acima)
  return juntar([peca(fora.clone(), cor), peca(fora, miolo, { y: -0.08, z: 0.3, sx: 0.58, sy: 0.62, sz: 0.58 })]);
}
