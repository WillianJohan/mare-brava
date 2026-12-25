// O que todo chefe tem: chegada (sobe do fundo com a água jorrando, pelo `i.idade` que viaja na rede)
// e o brilho magenta no ponto de onde sai o golpe.
import { THREE, alturaMar } from '../base.js';
import { P, unir, bola, material, lote, por, enviar, compor } from './pecas.js';

const DURA = 1.8;
const GOTAS = 56;
const matriz = new THREE.Matrix4();
const agua = new THREE.Color();
let mat = null;

// quanto ainda falta subir, de 1 a 0
export const afundado = (i) => (i.idade >= 1.3 ? 0 : (1 - i.idade / 1.3) ** 2);

export function criarEnfeites(cena) {
  mat ??= material({ transparent: true, opacity: 0.8 });
  const gotas = lote(cena, unir([P(bola(1), '#ffffff', {}, { brilho: 0.35 })]), mat, GOTAS * 2);
  const lumes = lote(cena, unir([P(bola(1, 1), '#ffffff', {}, { brilho: 1 })]), mat, 8);
  const magenta = new THREE.Color(1.6, 0.2, 0.75);
  const claro = new THREE.Color(2.5, 1.7, 2.1);
  return {
    zerar() { gotas.malha.count = lumes.malha.count = 0; },
    enviar() { enviar(lumes); },
    // bola de luz no ponto local de `referencia`; pisca cada vez mais forte com `forca` de 0 a 1
    lume(referencia, x, y, z, raio, forca, t) {
      if (forca <= 0.2) return;
      compor(matriz, x, y, z, t * 3, raio * (0.35 + forca * 0.65) * (1 + Math.sin(t * 24) * 0.12 * forca));
      matriz.premultiply(referencia);
      por(lumes, matriz, forca > 0.85 && Math.sin(t * 30) > 0 ? claro : magenta);
    },
    chegada(i, t) {
      if (i.idade >= DURA) return;
      const R = i.raio;
      for (let k = 0; k < GOTAS; k++) {
        const tau = i.idade - (k % 7) * 0.07;
        if (tau <= 0) continue;
        const a = k * 2.39996;
        const v = R * (2.4 + (k % 5) * 0.55);
        const y = v * tau - R * 3.6 * tau * tau;
        if (y < -0.5) continue;
        const d = R * (0.75 + (k % 4) * 0.18 + tau * 0.7);
        const x = i.x + Math.cos(a) * d, z = i.z + Math.sin(a) * d;
        const s = R * (0.035 + (k % 3) * 0.018) * (1 - i.idade / DURA * 0.6);
        agua.setRGB(k % 3 ? 0.8 : 0.3, k % 3 ? 0.97 : 0.75, 1);
        // gota esticada no sentido do voo
        compor(matriz, x, alturaMar(x, z, t) + y, z, a, s, s * (2.6 + Math.abs(v - R * 7.2 * tau) * 0.12), s);
        por(gotas, matriz, agua);
      }
      enviar(gotas);
    },
  };
}
