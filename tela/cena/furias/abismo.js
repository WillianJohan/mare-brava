// O buraco negro da Lanterna.
import { THREE, peca, juntar } from '../base.js';
import { bola, toro } from '../efeitos/formas.js';
import { MARCA } from '../efeitos/lote.js';
import { cor } from './comum.js';

const NEGRO = cor('#0d0524');
const ROXO = cor('#7a4dff');
const CIANO = cor('#6ff3ff');
const BRANCO = cor('#ffffff');
const PI = Math.PI;

export function criarAbismo(kit) {
  const nucleo = kit.vidro(juntar([peca(bola(1, 2), '#ffffff')]), 4, 4);
  const argola = kit.vidro(juntar([
    peca(toro(1, 0.11, 3, 26, PI * 1.4), '#ffffff', { rx: PI / 2 }),
    peca(toro(1, 0.05, 3, 10, PI * 0.4), '#ffffff', { rx: PI / 2, ry: PI * 1.3 }),
  ]), 16, 6);
  const riscos = kit.vidro(juntar([peca(new THREE.OctahedronGeometry(1, 0), '#ffffff', { sx: 1.6, sy: 0.18, sz: 0.18 })]), 200, 6);

  return {
    desenhar(j, dados, f, t, relogio) {
      const abre = Math.max(0, Math.min(1, (t + 0.25) / 0.45));
      // no fim ele se encolhe antes de estourar
      const fecha = Math.min(1, (dados.dura - t) / 0.3);
      const s = abre * (0.35 + 0.65 * Math.max(0, fecha));
      const y = kit.alturaMar(f.x, f.z, relogio) + 2.4;
      const raio = dados.raio;
      nucleo.por(f.x, y, f.z, 2.4 * s, 2.4 * s, 2.4 * s, relogio, 0, 0, NEGRO, 0.93);
      nucleo.por(f.x, y, f.z, 3 * s, 3 * s, 3 * s, -relogio, 0, 0, ROXO, 0.28);
      for (let k = 0; k < 4; k++) {
        const r = (3.4 + k * 1.25) * s * (1 + Math.sin(relogio * 9 + k) * 0.05);
        argola.por(f.x, y - k * 0.45, f.z, r, r, r, relogio * (9 - k * 1.6) + k * 1.7, Math.sin(k + relogio * 2) * 0.16, 0.12, k % 2 ? CIANO : k ? ROXO : BRANCO, 0.9 - k * 0.14);
      }
      kit.chao.marca(MARCA.ANEL, f.x, f.z, raio * abre, raio * abre, 0, 0.05, CIANO, 0.7);
      kit.chao.marca(MARCA.GEADA, f.x, f.z, 8 * s, 8 * s, 0, 0, NEGRO, 0.55);
      for (let k = 0; k < 44; k++) {
        const u = (k * 0.618 + relogio * 0.95) % 1;
        const a = k * 2.4 + u * 3.6 + relogio * 2;
        const d = 2.2 + (raio - 2.2) * (1 - u) * (1 - u);
        const x = f.x + Math.cos(a) * d;
        const z = f.z + Math.sin(a) * d;
        const yy = kit.alturaMar(x, z, relogio) + 0.4 + u * u * 2.2;
        const g = (0.35 + u * 0.55) * abre;
        riscos.por(x, yy, z, g * 1.5, g, g, -a - PI * 0.62, 0, 0, k % 3 ? CIANO : ROXO, 0.85);
      }
    },
  };
}
