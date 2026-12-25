// O martelo do Cascudo: sobe ao lado do navio e desce a cada pancada.
import { peca, juntar } from '../base.js';
import { caixa, cilindro, comBorda, toro, bola } from '../efeitos/formas.js';
import { MARCA } from '../efeitos/lote.js';
import { cor } from './comum.js';

const OURO = cor('#ffd23f');
const CLARO = cor('#fff6c8');
const PI = Math.PI;
const ALTO = -0.5; // ângulo do cabo erguido e batendo (0 = em pé)
const BAIXO = 1.55;

export function criarMartelo(kit) {
  // o cabo nasce na origem e sobe; a cabeça fica na ponta, com a face virada para +x
  const geo = comBorda(juntar([
    peca(cilindro(0.32, 0.4, 5.6, 7), '#8a5530', { y: 2.8 }),
    peca(toro(0.44, 0.13, 4, 9), '#ffd23f', { y: 0.5, rx: PI / 2 }),
    peca(toro(0.44, 0.13, 4, 9), '#ffd23f', { y: 4.4, rx: PI / 2 }),
    peca(caixa(3.6, 2.1, 2.3), '#9fb0c8', { y: 6 }),
    peca(caixa(0.5, 2.5, 2.7), '#ffd23f', { x: 1.75, y: 6 }),
    peca(caixa(0.5, 2.5, 2.7), '#ffd23f', { x: -1.75, y: 6 }),
    peca(bola(0.55), '#8af4ff', { y: 6, z: 1.15, sz: 0.5 }),
    peca(bola(0.55), '#8af4ff', { y: 6, z: -1.15, sz: 0.5 }),
  ]), 0.13, '#1b1430');
  const martelos = kit.fosco(geo, 4);

  return {
    desenhar(j, dados, f, t, relogio) {
      const some = Math.max(0, Math.min(1, (t + 0.3) / 0.25, (dados.dura - t) / 0.35));
      let angulo = ALTO;
      for (const [quando] of dados.pancadas) {
        const d = t - quando;
        // desce em 0,12 s, fica um instante e volta devagar
        if (d >= -0.12 && d < 0) angulo = ALTO + (BAIXO - ALTO) * ((d + 0.12) / 0.12) ** 2;
        else if (d >= 0 && d < 0.14) angulo = BAIXO;
        else if (d >= 0.14 && d < 0.45) angulo = BAIXO + (ALTO - BAIXO) * ((d - 0.14) / 0.31);
      }
      const lado = j.rumo + PI / 2;
      const x = j.x + Math.cos(lado) * (j.largura / 2 + 1.2);
      const z = j.z + Math.sin(lado) * (j.largura / 2 + 1.2);
      const y = kit.alturaMar(x, z, relogio) + 0.6;
      martelos.por(x, y, z, some, some, some, -j.rumo, -angulo, 0);
      kit.chao.marca(MARCA.ANEL, j.x, j.z, j.comprimento * 0.8, j.comprimento * 0.8, 0, 0.14, OURO, some);
      if (Math.random() < 0.6) kit.faisca(x, y + 6 * Math.cos(angulo), z, Math.random() < 0.5 ? OURO : CLARO, 0.35, (Math.random() - 0.5) * 8, Math.random() * 4, (Math.random() - 0.5) * 8, 0.35);
    },
    pancada(e, palco) {
      const R = e.raio;
      kit.anel(e.x, e.z, 2, R, 0.55, CLARO, 0.22);
      kit.anel(e.x, e.z, 1, R, 0.75, OURO, 0.12, 0.05);
      kit.anel(e.x, e.z, 1, R * 0.7, 0.6, cor('#bff6ff'), 0.35, 0.02);
      for (let k = 0; k < 30; k++) {
        const a = (k / 30) * PI * 2;
        const x = e.x + Math.cos(a) * R * 0.55;
        const z = e.z + Math.sin(a) * R * 0.55;
        kit.faisca(x, 0.6, z, k % 3 ? cor('#e9fdff') : OURO, 0.7, Math.cos(a) * R * 0.6, 7 + Math.random() * 6, Math.sin(a) * R * 0.6, 0.8, 26);
      }
      palco.tremer(0.9 + R * 0.05);
    },
  };
}
