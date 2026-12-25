// O tornado em volta da Andorinha.
import { THREE, peca, juntar } from '../base.js';
import { caixa, cone, toro } from '../efeitos/formas.js';
import { MARCA } from '../efeitos/lote.js';
import { cor } from './comum.js';

const BRANCO = cor('#f4ffff');
const AGUA = cor('#7fe6ff');
const AZUL = cor('#2f9fe8');
const MADEIRA = cor('#c98a4b');
const PI = Math.PI;

export function criarTufao(kit) {
  // cada andar é uma fita quase fechada; o vão é o que se vê girar
  const fita = kit.vidro(juntar([
    peca(toro(1, 0.085, 3, 22, PI * 1.35), '#ffffff', { rx: PI / 2, sy: 1 }),
    peca(toro(0.86, 0.05, 3, 10, PI * 0.5), '#ffffff', { rx: PI / 2, ry: PI * 1.1 }),
  ]), 48);
  const funil = kit.vidro(juntar([peca(new THREE.CylinderGeometry(1, 0.34, 1, 14, 1, true).translate(0, 0.5, 0), '#ffffff')]), 4, 4);
  const lascas = kit.fosco(juntar([peca(caixa(1, 0.3, 0.45), '#ffffff')]), 48);
  const gotas = kit.vidro(juntar([peca(cone(0.3, 1.4, 4), '#ffffff', { rz: -PI / 2 })]), 120, 6);

  return {
    desenhar(j, dados, f, t, relogio) {
      const entra = Math.min(1, t / 0.35);
      const sai = Math.min(1, (dados.dura - t) / 0.5);
      const forca = Math.max(0, Math.min(entra, sai));
      const raio = dados.raio * j.atributos.area + j.raio;
      const y = kit.alturaMar(j.x, j.z, relogio);
      for (let k = 0; k < 8; k++) {
        const u = k / 7;
        const r = (raio * (0.32 + 0.6 * u * u) + Math.sin(relogio * 7 + k) * 0.3) * forca;
        const gira = -relogio * (13 - u * 5) + k * 2.2;
        const bx = j.x + Math.sin(relogio * 5 + k * 0.9) * u * 0.8;
        fita.por(bx, y + 0.6 + u * 7.5, j.z + Math.cos(relogio * 4 + k) * u * 0.6, r, r * 0.9, r, gira, 0, 0, k % 3 === 0 ? AZUL : k % 3 === 1 ? AGUA : BRANCO, (0.68 - u * 0.35) * forca);
      }
      funil.por(j.x, y, j.z, raio * 0.8 * forca, 7.5 * forca, raio * 0.8 * forca, -relogio * 9, 0, 0, AGUA, 0.16 * forca);
      kit.chao.marca(MARCA.ANEL, j.x, j.z, raio * forca, raio * forca, 0, 0.09, BRANCO, 0.9 * forca);
      kit.chao.marca(MARCA.GEADA, j.x, j.z, raio * 0.85 * forca, raio * 0.85 * forca, 0, 0, AGUA, 0.35 * forca);
      for (let k = 0; k < 14; k++) {
        const u = (k * 0.618 + relogio * 0.7) % 1;
        const a = k * 2.4 + relogio * (7 - u * 2);
        const d = raio * (0.45 + 0.5 * u) * forca;
        lascas.por(j.x + Math.cos(a) * d, y + 0.6 + u * 6, j.z + Math.sin(a) * d, 0.8 * forca, 0.8 * forca, 0.8 * forca, -a, relogio * 9 + k, k, MADEIRA);
      }
      for (let k = 0; k < 26; k++) {
        const a = k * 0.83 + relogio * 11;
        const d = raio * (0.55 + (k % 5) * 0.11) * forca;
        gotas.por(j.x + Math.cos(a) * d, y + 0.4 + (k % 4) * 0.7, j.z + Math.sin(a) * d, 1.3 * forca, 0.5, 0.5, -a - PI / 2, 0, 0, BRANCO, 0.75 * forca);
      }
    },
  };
}
