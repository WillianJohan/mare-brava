// O que cai no mar: gira, boia e salta ao nascer.
import { foco } from '../foco.js';
import { THREE, toon, peca, juntar, alturaMar } from '../base.js';
import { MARCA, criarLote, criarMarcas } from './lote.js';
import { bola, caixa, cilindro, comBorda, coracao, esfera, sombrear, toro } from './formas.js';

const cor = (c) => new THREE.Color(c);
// pérolas: [valor mínimo, cor, tamanho]
const PEROLAS = [[40, cor('#ffd23a'), 0.82], [8, cor('#c59bff'), 0.66], [3, cor('#6dffa0'), 0.52], [0, cor('#aaf4ff'), 0.4]];
const OURO = cor('#ffcf3a');
const HALO = cor('#fff6c8');
const HALOS = { cura: cor('#ffffff'), ima: cor('#ffffff'), vento: cor('#d9fff2'), bomba: cor('#ffd9a0'), bau: OURO, xp: OURO };

export function criarColetaveis(palco, tempo) {
  const { cena } = palco;
  const plano = new THREE.MeshBasicMaterial({ vertexColors: true });
  const perola = juntar([peca(bola(1, 0), '#ffffff')]);
  const perolaGeo = comBorda(sombrear(perola), 0.24, '#12496b');
  const perolas = criarLote(cena, perolaGeo, plano, 280);
  const brilhos = criarLote(cena, peca(new THREE.OctahedronGeometry(1, 0), '#ffffff'), plano.clone(), 290);

  const cura = comBorda(juntar([
    peca(cilindro(0.95, 0.95, 0.32, 14), '#ffffff', { rx: Math.PI / 2 }),
    peca(coracao(0.56), '#ff2f3d', { sx: 0.64, sy: 0.64 }),
  ]), 0.09, '#7a1420');
  const ima = comBorda(juntar([
    peca(toro(0.6, 0.25, 6, 12, Math.PI), '#ff3b30', { y: 0.12 }),
    peca(cilindro(0.25, 0.25, 0.4, 7), '#ff3b30', { x: -0.6, y: -0.08 }),
    peca(cilindro(0.25, 0.25, 0.4, 7), '#ff3b30', { x: 0.6, y: -0.08 }),
    peca(cilindro(0.26, 0.26, 0.34, 7), '#eef4ff', { x: -0.6, y: -0.45 }),
    peca(cilindro(0.26, 0.26, 0.34, 7), '#eef4ff', { x: 0.6, y: -0.45 }),
  ]), 0.09, '#2a1030');
  // três lufadas com a ponta enrolada
  const lufada = (y, x, comprimento, c) => [
    peca(caixa(comprimento, 0.22, 0.22), c, { x: x - comprimento / 2, y }),
    peca(toro(0.24, 0.11, 4, 8, Math.PI * 1.5), c, { x, y: y + 0.24, rz: -Math.PI / 2 }),
  ];
  const vento = comBorda(juntar([...lufada(0.3, 0.45, 1.2, '#ffffff'), ...lufada(-0.18, 0.75, 1.5, '#9dffd8'), ...lufada(-0.66, 0.25, 0.9, '#ffffff')]), 0.08, '#0f5c63');
  const bomba = comBorda(juntar([
    peca(bola(0.72, 1), '#2b2c44'),
    peca(cilindro(0.24, 0.28, 0.3, 7), '#8b8fa8', { y: 0.75 }),
    peca(toro(0.3, 0.07, 4, 7, 2), '#e8c48a', { x: 0.3, y: 0.85, rz: 0.6 }),
    peca(bola(0.19), '#ffd23a', { x: 0.42, y: 1.22 }),
    peca(bola(0.16), '#ffffff', { x: -0.28, y: 0.3, z: 0.56 }),
  ]), 0.08, '#fff0d0');
  const meiaLua = new THREE.CylinderGeometry(0.62, 0.62, 1.9, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2);
  const bau = comBorda(juntar([
    peca(caixa(1.9, 0.85, 1.24), '#a4561f', { y: -0.2 }),
    peca(meiaLua, '#c46d27', { y: 0.22 }),
    peca(caixa(2, 0.16, 1.34), '#ffcf3a', { y: 0.22 }),
    peca(caixa(0.22, 0.9, 1.34), '#ffcf3a', { x: -0.66, y: -0.2 }),
    peca(caixa(0.22, 0.9, 1.34), '#ffcf3a', { x: 0.66, y: -0.2 }),
    peca(toro(0.62, 0.09, 4, 10, Math.PI), '#ffcf3a', { x: -0.66, y: 0.22, ry: Math.PI / 2 }),
    peca(toro(0.62, 0.09, 4, 10, Math.PI), '#ffcf3a', { x: 0.66, y: 0.22, ry: Math.PI / 2 }),
    peca(caixa(0.4, 0.45, 0.16), '#fff0a0', { y: 0.1, z: 0.66 }),
  ]), 0.09, '#3a1a08');
  // a moeda da campanha: gira em pé, de frente a cada meia volta
  const moeda = comBorda(juntar([
    peca(cilindro(0.72, 0.72, 0.22, 14), '#ffd23a', { rx: Math.PI / 2 }),
    peca(toro(0.5, 0.09, 4, 14), '#e8930a', { z: 0.12 }),
    peca(toro(0.5, 0.09, 4, 14), '#e8930a', { z: -0.12 }),
    peca(bola(0.24, 0), '#fff3a0', { sz: 0.9 }),
  ]), 0.09, '#5a3300');
  const especiais = {
    moeda: criarLote(cena, moeda, plano.clone(), 60),
    cura: criarLote(cena, cura, toon(), 24),
    ima: criarLote(cena, ima, toon(), 12),
    vento: criarLote(cena, vento, toon(), 12),
    bomba: criarLote(cena, bomba, toon(), 12),
    bau: criarLote(cena, bau, toon(), 12),
  };
  // facho que some para cima: a transparência vai nos vértices
  const tubo = new THREE.CylinderGeometry(1.15, 0.75, 1, 12, 1, true).translate(0, 0.5, 0).toNonIndexed();
  tubo.deleteAttribute('uv');
  const tom = new Float32Array(tubo.attributes.position.count * 4);
  for (let i = 0; i < tubo.attributes.position.count; i++) tom.set([OURO.r, OURO.g, OURO.b, tubo.attributes.position.getY(i) < 0.5 ? 0.7 : 0], i * 4);
  tubo.setAttribute('color', new THREE.BufferAttribute(tom, 4));
  const fachos = criarLote(cena, tubo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }), 12, { ordem: 6 });
  const chao = criarMarcas(cena, tempo, 50, { ordem: 2, gomos: 6 });
  const lotes = [perolas, brilhos, ...Object.values(especiais), fachos, chao];

  return {
    atualizar(mundo, t) {
      for (const l of lotes) l.limpar();
      const j = foco(mundo);
      for (const c of mundo.coletaveis) {
        if (Math.abs(c.x - j.x) > 65 || Math.abs(c.z - j.z) > 65) continue;
        const salto = Math.min(1, c.idade / 0.45);
        const pop = 0.4 + 0.6 * salto;
        const y = alturaMar(c.x, c.z, t) + Math.sin(salto * Math.PI) * 2.4 + Math.sin(t * 3 + c.id) * 0.14;
        if (c.tipo === 'xp') {
          let k = 0;
          while (c.valor < PEROLAS[k][0]) k++;
          const [, tinta, tamanho] = PEROLAS[k];
          const s = tamanho * pop;
          perolas.por(c.x, y + 0.2 + s * 0.8, c.z, s, s, s, t * 1.4 + c.id, 0, 0, tinta);
          const pisca = s * (0.24 + 0.08 * Math.max(0, Math.sin(t * 4 + c.id * 2.1)));
          brilhos.por(c.x - s * 0.35, y + 0.2 + s * 1.5, c.z + s * 0.55, pisca, pisca, pisca);
          continue;
        }
        const lote = especiais[c.tipo];
        if (!lote) continue;
        if (c.tipo === 'moeda') {
          lote.por(c.x, y + 1.1, c.z, pop, pop, pop, t * 3.2 + c.id);
          const u = 0.16 * Math.max(0, Math.sin(t * 5 + c.id * 1.7));
          brilhos.por(c.x + 0.5, y + 1.7, c.z + 0.4, u, u * 1.8, u, 0, 0, 0, HALO);
          chao.marca(MARCA.ANEL, c.x, c.z, 1.15, 1.15, 0, 0.16, OURO, 0.6);
          continue;
        }
        const bauzao = c.tipo === 'bau';
        const s = pop * (bauzao ? 1.25 : 1.05);
        const giro = bauzao ? Math.sin(t * 1.3 + c.id) * 0.5 : Math.sin(t * 1.8 + c.id) * 0.9;
        lote.por(c.x, y + (bauzao ? 0.8 : 1.2), c.z, s, s, s, giro, bauzao ? Math.sin(t * 2.2) * 0.06 : 0, bauzao ? 0 : -0.45);
        const pulsa = 1.5 + Math.sin(t * 5 + c.id) * 0.2 + (bauzao ? 0.6 : 0);
        chao.marca(MARCA.ANEL, c.x, c.z, pulsa, pulsa, 0, 0.14, HALOS[c.tipo], 0.65);
        if (bauzao) {
          fachos.por(c.x, y - 0.3, c.z, 1.25, 9 + Math.sin(t * 3) * 0.8, 1.25, t);
          chao.marca(MARCA.SOMBRA, c.x, c.z, 1.6, 1.6, 0, 0, HALO, 0.3);
          for (let k = 0; k < 4; k++) {
            const u = (t * 0.6 + k / 4) % 1;
            const a = k * 1.9 + c.id + t;
            const e = 0.18 * Math.sin(u * Math.PI);
            brilhos.por(c.x + Math.cos(a) * 1.3, y + 0.6 + u * 3.4, c.z + Math.sin(a) * 1.3, e, e * 1.8, e, 0, 0, 0, HALO);
          }
        }
      }
      for (const l of lotes) l.fechar();
    },
  };
}
