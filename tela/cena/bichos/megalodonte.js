// O Megalodonte: tubarão-chefe em cinco pedaços (cabeça, mandíbula, tronco e duas partes da cauda), para ondular.
import { THREE, alturaMar } from '../base.js';
import { P, unir, esfera, cupula, bola, caixa, cone, cilindro, olho, material, lote, por, compor, tinta, manchar } from './pecas.js';
import { afundado, criarEnfeites } from './entrada.js';
import { barbatana, caveira, em } from './piratas.js';

const lados = [-1, 1];
const PELE = '#587a9a', DORSO = '#38536f', BARRIGA = '#e9f1ee', GOELA = '#5c0f24', GENGIVA = '#c92f4c', DENTE = '#fff8e2', CICATRIZ = '#d9a9a6', MADEIRA = '#a7774a', FERRO = '#2a2b38';

// dentes em ferradura: duas fileiras em volta da ponta da boca
function dentes(p, cx, rx, rz, y, baixo) {
  for (const [fator, alt, n] of [[1, 0.27, 13], [0.78, 0.18, 9]]) {
    for (let k = 0; k < n; k++) {
      const a = (k / (n - 1) - 0.5) * 2.7;
      p.push(P(cone(alt * 0.3, alt, 3), DENTE, { x: cx + Math.cos(a) * rx * fator, y: y + (baixo ? 1 : -1) * alt * 0.42, z: Math.sin(a) * rz * fator, rx: baixo ? 0 : Math.PI, ry: -a }, { brilho: 0.3 }));
    }
  }
}

function cabeca() {
  const p = [
    P(esfera(0.7, 12, 9), PELE, { y: 0.12, sx: 0.8, sy: 0.9, sz: 1.04 }),
    P(cupula(0.7, 14, 6), PELE, { x: 0.3, y: 0.04, sx: 1.62, sy: 0.82, sz: 1.02 }),
    P(cupula(0.6, 10, 3), DORSO, { x: 0.12, y: 0.29, sx: 1.55, sy: 0.6, sz: 0.62 }),
    P(cilindro(0.66, 0.66, 0.05, 14), GENGIVA, { x: 0.3, y: 0.03, sx: 1.56, sz: 0.98 }),
    P(cilindro(0.42, 0.42, 0.05, 10), GOELA, { x: 0.05, y: 0.0, sx: 1.2 }),
  ];
  dentes(p, 0.32, 1.04, 0.65, 0.02, false);
  for (const s of lados) {
    p.push(olho(0.6, 0.5, s * 0.52, 0.17, s, { branco: '#ffe23a', brilho: 0.7, l: 8, a: 6, sobrancelha: '#1f3148' }));
    p.push(P(bola(0.05), '#101a28', { x: 1.3, y: 0.24, z: s * 0.22 }));
    p.push(P(bola(0.04), '#ffffff', { x: 0.76, y: 0.64, z: s * 0.55 }, { brilho: 1 }));
    // cracas no queixo de cima
    p.push(P(cilindro(0.04, 0.085, 0.09, 6), '#e9e2cf', { x: -0.14, y: 0.66, z: s * 0.42, rx: s * 0.6 }));
    for (let k = 0; k < 3; k++) p.push(P(caixa(0.05, 0.42, 0.04), '#22374f', { x: -0.1 - k * 0.15, y: 0.2, z: s * (0.725 - k * 0.012), rz: 0.25 }));
  }
  // cicatriz no focinho
  p.push(P(caixa(0.55, 0.035, 0.06), CICATRIZ, { x: 0.82, y: 0.515, z: 0.13, ry: 0.5, rz: -0.28 }));
  for (let k = 0; k < 3; k++) p.push(P(caixa(0.05, 0.035, 0.22), CICATRIZ, { x: 0.66 + k * 0.17, y: 0.55 - k * 0.045, z: 0.2 - k * 0.09, ry: 0.5, rz: -0.28 }));
  return manchar(unir(p), 0.2);
}
function mandibula() {
  const p = [
    P(cupula(0.62, 14, 5), BARRIGA, { x: 0.36, y: -0.02, sx: 1.5, sy: 0.7, sz: 1.02, rx: Math.PI }),
    P(cilindro(0.6, 0.6, 0.05, 14), GENGIVA, { x: 0.36, y: -0.03, sx: 1.47 }),
    P(cilindro(0.34, 0.34, 0.04, 10), GOELA, { x: 0.1, y: 0.0, sx: 1.2 }),
    P(esfera(0.3, 8, 5), '#e85a72', { x: 0.5, y: -0.02, sx: 1.5, sy: 0.22 }),
  ];
  dentes(p, 0.4, 0.84, 0.57, -0.02, true);
  return manchar(unir(p), 0.14);
}
function tronco() {
  const p = [
    P(esfera(0.76, 14, 10), PELE, { x: -0.15, y: 0.1, sx: 1.35, sy: 0.94, sz: 1.03 }),
    P(esfera(0.7, 12, 8), BARRIGA, { x: -0.1, y: -0.14, sx: 1.36, sy: 0.78, sz: 1.06 }),
    P(cupula(0.66, 12, 3), DORSO, { x: -0.2, y: 0.33, sx: 1.4, sy: 0.75, sz: 0.66 }),
    barbatana([[0.42, 0.66], [0.02, 1.45], [-0.55, 2.3], [-0.6, 1.62], [-0.5, 1.45], [-0.68, 1.36], [-0.6, 1.1], [-0.72, 0.66]], 0.3, DORSO),
    P(caixa(0.45, 0.05, 0.02), CICATRIZ, { x: -0.3, y: 1.25, z: 0.12, rz: 0.55 }),
    // pedaço de navio cravado: costado, mastro quebrado e bandeira rasgada
    em([
      P(caixa(0.62, 0.09, 0.2), MADEIRA, { x: 0, y: 0, z: -0.2 }),
      P(caixa(0.82, 0.09, 0.2), '#8a5a34', { x: 0.06, y: 0.01, z: 0.02 }),
      P(caixa(0.5, 0.09, 0.18), MADEIRA, { x: -0.05, y: 0, z: 0.23 }),
      P(caixa(0.09, 0.14, 0.72), FERRO, { x: -0.16, y: 0.03 }),
      P(cilindro(0.05, 0.08, 0.85, 6), MADEIRA, { x: 0.12, y: 0.4, z: 0.02, rz: -0.25 }),
      P(caixa(0.5, 0.34, 0.03), '#241d30', { x: -0.04, y: 0.62, z: 0.03, rz: -0.25 }, { mexe: [0, 0, 0.12] }),
      em(caveira({ ossos: false }), { x: -0.02, y: 0.62, z: 0.09, ry: -Math.PI / 2, s: 0.3 }),
    ], { x: 0.15, y: 0.74, z: -0.42, rx: -0.65, rz: 0.12 }),
  ];
  // arpões com cabo e aro
  for (const [x, y, z, rx, rz] of [[0.32, 0.98, 0.3, 0.45, -0.35], [-0.72, 0.9, 0.34, 0.6, 0.5], [-0.85, 0.82, -0.3, -0.7, 0.75]]) {
    p.push(em([
      P(cilindro(0.028, 0.028, 0.95, 5), '#d8b67a', { y: 0.2 }),
      P(cone(0.075, 0.18, 4), '#dfe8ef', { y: -0.2, rx: Math.PI }),
      P(new THREE.TorusGeometry(0.075, 0.022, 4, 8), '#d93a3a', { y: 0.72 }),
    ], { x, y, z, rx, rz }));
  }
  // corrente enrolada e cracas no lombo
  for (let k = 0; k < 7; k++) {
    const a = -1.2 + k * 0.4;
    p.push(P(new THREE.TorusGeometry(0.085, 0.028, 3, 6), FERRO, { x: 0.52, y: 0.1 + Math.cos(a) * 0.74, z: Math.sin(a) * 0.8, ry: k % 2 ? 0 : Math.PI / 2, rx: a }));
  }
  for (const [x, y, z, r] of [[-0.95, 0.68, 0.3, 0.11], [-0.78, 0.82, 0.1, 0.07], [0.05, 0.78, 0.55, 0.08]]) p.push(P(cilindro(r * 0.5, r, r, 6), '#e9e2cf', { x, y, z, rx: z * 0.9 }));
  for (const s of lados) {
    p.push(barbatana([[0.45, 0], [-0.45, 1.25], [-0.6, 1.2], [-0.35, 0]], 0.16, DORSO, { x: 0.05, y: -0.12, z: s * 0.68, rx: s * 1.82 }, { mexe: [0, 0.1, 0] }));
    for (let k = 0; k < 3; k++) p.push(P(caixa(0.05, 0.42, 0.05), CICATRIZ, { x: -0.4 - k * 0.14, y: 0.42, z: s * (0.73 - k * 0.012), rx: -s * 0.35, rz: -0.5 }));
  }
  return manchar(unir(p), 0.22);
}
function cauda1() {
  const p = [
    P(esfera(0.6, 12, 8), PELE, { x: -0.25, y: 0.1, sx: 1.25, sy: 0.92 }),
    P(esfera(0.54, 10, 6), BARRIGA, { x: -0.22, y: -0.08, sx: 1.27, sy: 0.76, sz: 1.04 }),
    P(cupula(0.5, 10, 3), DORSO, { x: -0.3, y: 0.32, sx: 1.3, sy: 0.6, sz: 0.62 }),
    barbatana([[-0.15, 0.55], [-0.6, 0.95], [-0.62, 0.5]], 0.12, DORSO),
    P(caixa(0.4, 0.04, 0.06), CICATRIZ, { x: -0.15, y: 0.62, z: 0.14, ry: -0.6 }),
  ];
  return manchar(unir(p), 0.22);
}
function cauda2() {
  const p = [
    P(esfera(0.34, 10, 7), PELE, { x: -0.15, y: 0.12, sx: 1.7, sy: 0.9 }),
    P(cone(0.22, 0.7, 8), PELE, { x: -0.72, y: 0.14, rz: Math.PI / 2 }),
    barbatana([[-0.65, 0.2], [-1.5, 1.55], [-1.3, 0.55], [-1.1, 0.15], [-1.3, -0.15], [-1.42, -0.65], [-0.8, 0]], 0.22, DORSO),
  ];
  return manchar(unir(p), 0.22);
}

export function criarMegalodonte(cena) {
  const mat = material();
  const lotes = [cabeca(), mandibula(), tronco(), cauda1(), cauda2()].map((g, k) => lote(cena, g, mat, 1, k === 2 ? 0.024 : 0.022));
  const [lCabeca, lQueixo, lTronco, lCauda1, lCauda2] = lotes;
  const base = new THREE.Matrix4(), junta = new THREE.Matrix4(), m = new THREE.Matrix4(), c1 = new THREE.Matrix4(), passo = new THREE.Matrix4();
  const cor = new THREE.Color();
  let fantasma = false, abre = 0;
  const enfeites = criarEnfeites(cena);
  return {
    zerar() { for (const l of lotes) l.malha.count = l.casca.count = 0; enfeites.zerar(); },
    desenhar(i, jogador, t, sombra, aura, rastro, nascer) {
      const R = i.raio * 0.92 * nascer(i) * (1 + i.aviso * 0.08);
      const salto = i.acao === 'salto';
      const arco = salto ? Math.sin(Math.PI * i.salto) : 0;
      const mira = i.acao === 'mirando' ? Math.min(1, i.aviso) : 0;
      // submerso 0.45 deixa só a barbatana; mirando ele vem à tona para mostrar os dentes
      const fundo = salto ? 0 : (i.submerso * (1 - mira * 0.75) + afundado(i)) * R * 2.4;
      const treme = Math.sin(t * 57) * i.aviso * 0.22;
      const alvo = salto || i.acao === 'mordida' ? 1 : mira ? 0.35 + mira * 0.65 : 0.12 + Math.max(0, Math.sin(t * 1.9)) * 0.12;
      abre += (alvo - abre) * 0.25;
      // de boca aberta ergue a cabeça, senão a mandíbula fica debaixo d'água
      const ergue = salto ? 0 : Math.max(0, abre - 0.25);
      const y = alturaMar(i.x, i.z, t) * 0.7 + 0.2 - fundo + 7 * arco + ergue * R * 0.55;
      const arfa = salto ? Math.cos(Math.PI * i.salto) * 0.85 : ergue * 0.34;
      const ritmo = t * (salto ? 9 : i.acao === 'rondando' ? 4.2 : 5.5);
      const nada = i.gelo > 0 || salto ? 0.35 : 1;
      tinta(cor, i, t);
      compor(base, i.x + treme, y, i.z - treme * 0.5, -i.rumo, R, R, R, arfa, Math.sin(t * 1.3) * 0.05);
      // a onda do corpo cresce da cabeça para o rabo
      junta.multiplyMatrices(base, passo.makeRotationY(Math.sin(ritmo) * 0.04 * nada));
      por(lTronco, junta, cor, Math.sin(ritmo));
      compor(m, 0.62, 0.04, 0, -Math.sin(ritmo + 0.9) * 0.09 * nada, 1, 1, 1, abre * 0.3);
      m.premultiply(base);
      por(lCabeca, m, cor);
      if (i.acao === 'mirando') enfeites.lume(m, 1.0, 0.06, 0, 0.36, i.aviso, t);
      enfeites.enviar();
      compor(passo, -0.08, -0.03, 0, 0, 1, 1, 1, -0.06 - abre * 0.85);
      por(lQueixo, junta.multiplyMatrices(m, passo), cor);
      compor(c1, -0.82, 0.02, 0, Math.sin(ritmo - 1.1) * 0.22 * nada, 1, 1, 1);
      c1.premultiply(base);
      por(lCauda1, c1, cor);
      compor(passo, -0.72, 0, 0, Math.sin(ritmo - 2.2) * 0.34 * nada, 1, 1, 1);
      por(lCauda2, junta.multiplyMatrices(c1, passo), cor);

      if (salto) sombra(i.x, i.z, R * 2.1, R * 1.1, -i.rumo, 1 - arco * 0.35);
      else {
        const meio = Math.min(1, Math.max(0, (i.submerso - 0.15) * 4)) * (i.submerso < 0.8 ? 1 - mira : Math.max(0, 1 - (i.submerso - 0.8) * 5));
        rastro(i.x, i.z, -i.rumo, R * 0.8, meio, !i.intangivel);
        if (i.submerso < 0.9) sombra(i.x, i.z, R * 2, R, -i.rumo, 1 - i.submerso * 0.5);
        // espumarada em volta de quem está à tona
        if (i.submerso < 0.2 || mira > 0.4) rastro(i.x, i.z, -i.rumo, R * 1.15, 0.8, false);
      }

      for (const l of lotes) {
        if (!l.malha.count) continue;
        l.malha.instanceMatrix.needsUpdate = l.malha.instanceColor.needsUpdate = l.bate.needsUpdate = true;
      }
      enfeites.chegada(i, t);
      const some = i.intangivel && !salto;
      if (some !== fantasma) {
        fantasma = some;
        mat.transparent = some;
        mat.opacity = some ? 0.45 : 1;
        mat.needsUpdate = true;
        for (const l of lotes) l.casca.visible = !some;
      }
    },
  };
}
