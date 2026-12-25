// Os três navios-fantasma da Vira-Lata, azulados e transparentes.
import { THREE, peca, juntar } from '../base.js';
import { bola, caixa, cilindro, comBorda, sombrear } from '../efeitos/formas.js';
import { MARCA } from '../efeitos/lote.js';
import { fantasmas } from '../../../nucleo/furias/fantasmas.js';
import { cor } from './comum.js';

const LUZ = cor('#b9fbff');
const VULTO = cor('#3fb8ff');
const PI = Math.PI;

// o casco visto de cima: popa reta, bojo largo e proa em ponta
function tabua(comprimento, boca, altura) {
  const c = comprimento / 2;
  const b = boca / 2;
  const s = new THREE.Shape();
  s.moveTo(-c, -b * 0.75);
  s.quadraticCurveTo(c * 0.1, -b * 1.25, c, 0);
  s.quadraticCurveTo(c * 0.1, b * 1.25, -c, b * 0.75);
  return new THREE.ExtrudeGeometry(s, { depth: altura, bevelEnabled: false, curveSegments: 5 }).rotateX(-PI / 2);
}
// vela enfunada, um pouco de lado para a câmera ver o pano
const vela = (x, y, largura, altura) => peca(new THREE.CylinderGeometry(largura * 0.62, largura * 0.62, altura, 8, 1, true, PI * 0.2, PI * 0.6), '#f2feff', { x: x - largura * 0.5, y, ry: -0.35 });

export function criarFantasmas(kit) {
  const casco = sombrear(comBorda(juntar([
    peca(tabua(6.4, 2.6, 1.1), '#2f8fd0'),
    peca(tabua(6.8, 3, 0.25), '#d5f8ff', { y: 1.05 }),
    peca(tabua(5.2, 1.9, 0.12), '#1f63a8', { y: 1.3 }),
    peca(caixa(1.5, 0.9, 2.1), '#5cc4ee', { x: -2.3, y: 1.8 }),
    peca(cilindro(0.14, 0.18, 5.2, 5), '#1f63a8', { x: 0.8, y: 3.8 }),
    peca(cilindro(0.14, 0.18, 4.2, 5), '#1f63a8', { x: -1.3, y: 3.3 }),
    vela(1.3, 4, 3.4, 2.8), vela(-0.8, 3.5, 2.7, 2.2),
    peca(caixa(1.2, 0.7, 0.08), '#1f63a8', { x: 0.2, y: 6.2 }),
    peca(bola(0.5, 1), '#ffffff', { x: 3.6, y: 1.5 }),
    peca(bola(0.17), '#0b2a4a', { x: 3.95, y: 1.72, z: 0.22 }), peca(bola(0.17), '#0b2a4a', { x: 3.95, y: 1.72, z: -0.22 }),
    peca(bola(0.3), '#fff7a8', { x: -3, y: 2.6 }),
  ]), 0.09, '#8ff6ff'));
  // escreve a profundidade: sem isso as faces de trás aparecem por cima e vira um borrão
  const navios = kit.lote(casco, 12, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true }), { alfa: true, ordem: 4 });

  return {
    desenhar(j, dados, f, t, relogio, dt) {
      const forca = Math.max(0, Math.min(1, t / 0.3, (dados.dura - t) / 0.45));
      for (const n of fantasmas(dados, f, Math.max(0, t))) {
        const y = kit.alturaMar(n.x, n.z, relogio) + 0.2 + Math.sin(relogio * 6 + n.x) * 0.15;
        const s = 1.25;
        navios.por(n.x, y - (1 - forca) * 1.5, n.z, s, s, s, -f.rumo, Math.sin(relogio * 5) * 0.04, 0, null, 0.78 * forca);
        kit.chao.marca(MARCA.GEADA, n.x, n.z, 5, 5, 0, 0, VULTO, 0.3 * forca);
        if (Math.random() < dt * 30) {
          const atras = 2 + Math.random() * 3;
          kit.faisca(n.x - Math.cos(f.rumo) * atras + (Math.random() - 0.5) * 2, y + Math.random() * 2, n.z - Math.sin(f.rumo) * atras + (Math.random() - 0.5) * 2,
            Math.random() < 0.5 ? LUZ : VULTO, 0.55, 0, 1 + Math.random() * 2, 0, 0.8, 0);
        }
      }
    },
  };
}
