// Os pontos do objetivo (mundo.objetivo.pontos): carga boiando, ilha a dominar e alvo caçado.
import { THREE, toon, juntar, peca, alturaMar } from '../base.js';
import { DESENHO } from './marcas.js';
import { fechar, geometriaFacho, instancias, materialFacho, por } from './comum.js';

const cor = (c) => new THREE.Color(c);
const OURO = cor('#ffd42a');
const VERDE = cor('#4dff8a');
const BRANCO = cor('#ffffff');
const NENHUM = [];

const carga = () => juntar([
  peca(new THREE.BoxGeometry(1.7, 1.5, 1.7), '#d08a44'),
  ...[-0.62, 0.62].map((y) => peca(new THREE.BoxGeometry(1.82, 0.24, 1.82), '#7a4a26', { y })),
  peca(new THREE.BoxGeometry(0.36, 1.56, 1.86), '#ffd23f'),
  peca(new THREE.BoxGeometry(1.86, 1.56, 0.36), '#ffd23f'),
  peca(new THREE.OctahedronGeometry(0.34), '#ffffff', { y: 0.85, sy: 0.6 }),
]);
// seta gorda apontando para baixo, deitada para trás para a câmera ver de frente
export function seta(clara, escura) {
  const forma = new THREE.Shape();
  [[0, -0.9], [1.1, 0.35], [0.48, 0.35], [0.48, 1.5], [-0.48, 1.5], [-0.48, 0.35], [-1.1, 0.35]].forEach(([x, y], i) => forma[i ? 'lineTo' : 'moveTo'](x, y));
  const g = juntar([
    peca(new THREE.ExtrudeGeometry(forma, { depth: 0.4, bevelEnabled: false }), clara, { z: -0.2 }),
    peca(new THREE.BoxGeometry(0.96, 0.24, 0.46), escura, { y: 1.3 }),
  ]);
  return g.rotateX(-0.85);
}
const mastro = () => juntar([
  peca(new THREE.CylinderGeometry(0.12, 0.12, 4.4, 5), '#5d3820', { y: 2.2 }),
  peca(new THREE.SphereGeometry(0.24, 6, 4), '#ffd23f', { y: 4.45 }),
  peca(new THREE.BoxGeometry(1.7, 1.05, 0.1), '#ffffff', { x: 0.9, y: 3.75 }),
]);

export function criarPontos(cena, desenhos) {
  const cargas = instancias(cena, carga(), toon({ emissive: '#4a3000' }), 14);
  const fachos = instancias(cena, geometriaFacho('#ffe680'), materialFacho(), 14, 6);
  const setas = instancias(cena, seta('#ffd42a', '#4a2a10'), new THREE.MeshBasicMaterial({ vertexColors: true }), 14);
  const bandeiras = instancias(cena, mastro(), toon(), 8);
  bandeiras.setColorAt(0, BRANCO);
  const todas = [cargas, fachos, setas, bandeiras];

  return {
    recomecar() { for (const m of todas) { m.count = 0; fechar(m); } },
    atualizar(mundo, t) {
      for (const m of todas) m.count = 0;
      const tipo = mundo.objetivo?.tipo;
      for (const q of mundo.objetivo?.pontos ?? NENHUM) {
        const { x, z, raio, id } = q;
        const n = typeof id === 'number' ? id : todas[0].count + todas[2].count;
        if (tipo === 'catar') {
          if (q.feito) continue;
          const y = alturaMar(x, z, t);
          desenhos.marca(DESENHO.BALIZA, x, z, 3.4, OURO, 0, 0, 0, 0.85);
          por(cargas, x, y + 0.55 + Math.sin(t * 2.2 + n) * 0.18, z, t * 0.6 + n, 1.1, 1.1, 1.1, Math.sin(t * 1.6 + n) * 0.16);
          por(fachos, x, y, z, t, 1.1, 8 + Math.sin(t * 3 + n), 1.1);
          por(setas, x, y + 4.2 + Math.sin(t * 4 + n) * 0.35, z, 0, 0.75);
        } else if (tipo === 'dominar') {
          const r = raio + 0.6;
          desenhos.marca(DESENHO.ENCHE, x, z, r, q.feito ? VERDE : OURO, q.feito ? 1 : q.progresso);
          const fx = x + r * 0.72;
          const fz = z + r * 0.62;
          // a bandeira sobe no mastro conforme a ilha é tomada
          por(bandeiras, fx, alturaMar(fx, fz, t) - 0.3, fz, Math.sin(t * 2 + n) * 0.25, 1, q.feito ? 1 : 0.6 + q.progresso * 0.4, 1, 0, q.feito ? VERDE : OURO);
        } else if (!q.feito) {
          const r = Math.max(2.6, raio * 1.5);
          desenhos.marca(DESENHO.MIRA, x, z, r + Math.sin(t * 5) * 0.2, OURO);
          por(setas, x, 4.6 + Math.min(3, raio) + Math.sin(t * 4 + n) * 0.4, z, Math.sin(t * 2) * 0.5, 1);
        }
      }
      for (const m of todas) fechar(m);
    },
  };
}
