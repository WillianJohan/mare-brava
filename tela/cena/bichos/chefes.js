// Os chefes: cada um com as próprias malhas (instâncias de um, para dividir o material dos bichos).
import { THREE, alturaMar } from '../base.js';
import { P, unir, esfera, cupula, bola, caixa, cone, cilindro, olho, casco, triangulos, material, lote, por, enviar, compor, tinta, manchar } from './pecas.js';
import { criarDragao } from './dragao.js';
import { afundado, criarEnfeites } from './entrada.js';
import { criarMegalodonte } from './megalodonte.js';
import { criarReiCaranguejo } from './reicaranguejo.js';

const lados = [-1, 1];
const base = new THREE.Matrix4();
const local = new THREE.Matrix4();
const final = new THREE.Matrix4();
const cor = new THREE.Color();

// junta os lotes de um chefe: contar do zero, enviar e ficar fantasma quando intangível
function corpo(lotes, mats, enfeites) {
  let fantasma = false;
  return {
    zerar() { for (const l of lotes) { l.malha.count = 0; if (l.casca) l.casca.count = 0; } enfeites.zerar(); },
    enviar(i) {
      for (const l of lotes) enviar(l);
      enfeites.enviar();
      if (i.intangivel !== fantasma) {
        fantasma = i.intangivel;
        for (const m of mats) { m.transparent = fantasma; m.opacity = fantasma ? 0.42 : 1; m.needsUpdate = true; }
        for (const l of lotes) if (l.casca) l.casca.visible = !fantasma;
      }
    },
  };
}

// --- Kraken ---
function cabecaKraken() {
  const PELE = '#6b2d82', CLARA = '#9a4aa8';
  const p = [
    P(esfera(0.72, 14, 10), PELE, { x: -0.12, y: 0.32, sx: 1.05, sy: 0.95 }),
    P(esfera(0.55, 12, 8), PELE, { x: -0.55, y: 0.68, rz: 0.5, sx: 1.25, sy: 0.9 }),
    P(cone(0.17, 0.36, 5), '#f2b63a', { x: 0.73, y: 0.2, rz: -2.0 }),
    P(cone(0.12, 0.26, 5), '#d9902a', { x: 0.7, y: 0.07, rz: -1.3 }),
  ];
  for (const [x, y, z, r] of [[-0.75, 1.08, 0.2, 0.14], [-0.45, 1.12, -0.25, 0.1], [-0.95, 0.85, -0.3, 0.12], [-0.2, 0.97, 0.28, 0.08], [-0.55, 0.9, 0.46, 0.09]]) p.push(P(bola(r, 1), CLARA, { x, y, z, sy: 0.55 }));
  for (const s of lados) {
    p.push(P(esfera(0.29, 12, 8), '#fff3b0', { x: 0.36, y: 0.8, z: s * 0.34 }, { brilho: 0.25 }));
    // pálpebra-sobrancelha grossa, caindo para o meio
    p.push(P(esfera(0.3, 10, 5), '#451a5c', { x: 0.24, y: 1.08, z: s * 0.36, rx: -s * 0.42, ry: -s * 0.45, sx: 0.4, sy: 0.3, sz: 1.3 }));
    p.push(P(cone(0.11, 0.45, 5), '#e8d4f0', { x: -0.3, y: 1.0, z: s * 0.52, rx: s * 0.8 }));
    p.push(P(cone(0.075, 0.3, 5), '#e8d4f0', { x: -0.72, y: 0.98, z: s * 0.4, rx: s * 0.9, rz: 0.5 }));
    p.push(P(bola(0.035), '#ffffff', { x: 0.62, y: 0.95, z: s * 0.42 }, { brilho: 1 }));
    // papada com manchas acesas
    for (let k = 0; k < 4; k++) p.push(P(bola(0.07 - k * 0.008), '#7dffd8', { x: 0.3 - k * 0.3, y: 0.42 - k * 0.02, z: s * (0.66 - k * 0.02), sz: 0.55 }, { brilho: 0.85 }));
  }
  // cicatriz costurada na testa e cracas
  p.push(P(caixa(0.05, 0.04, 0.5), '#f0b6cf', { x: -0.08, y: 1.01, z: 0.02, ry: 0.5, rz: -0.25 }));
  for (let k = 0; k < 4; k++) p.push(P(caixa(0.2, 0.035, 0.035), '#2a0f38', { x: -0.17 + k * 0.06, y: 1.03, z: -0.14 + k * 0.11, ry: 0.5 }));
  for (const [x, y, z, r] of [[-0.9, 0.62, 0.34, 0.1], [-0.82, 0.55, -0.45, 0.12], [-0.6, 0.35, 0.62, 0.08]]) p.push(P(cilindro(r * 0.5, r, r, 6), '#e9e2cf', { x, y, z, rx: z > 0 ? 0.8 : -0.8 }));
  return manchar(unir(p), 0.18);
}
function gomo() {
  const p = [P(esfera(1, 6, 4), '#5c2674', { sx: 1.25 })];
  for (const s of lados) p.push(P(bola(0.3), '#f0b6cf', { x: s * 0.45, y: 0.86, z: s * 0.35, sy: 0.5 }));
  return manchar(unir(p), 0.2);
}
function criarKraken(cena) {
  const mat = material();
  const cabeca = lote(cena, cabecaKraken(), mat, 1, 0.022);
  const pupilas = lote(cena, unir([P(bola(1, 1), '#170b22', {}), P(bola(0.35), '#ffffff', { x: 0.55, y: 0.75, z: 0.35 }, { brilho: 0.6 })]), mat, 2);
  const BRACOS = 8, GOMOS = 11;
  const bracos = lote(cena, gomo(), mat, BRACOS * GOMOS, 0.13);
  const enfeites = criarEnfeites(cena);
  const { zerar, enviar: mandar } = corpo([cabeca, pupilas, bracos], [mat], enfeites);
  return {
    zerar,
    desenhar(i, jogador, t, sombra) {
      const R = i.raio * nascer(i);
      const fundo = (i.submerso + afundado(i)) * R * 1.9;
      const y = alturaMar(i.x, i.z, t) - fundo + Math.sin(t * 1.6) * 0.3;
      const treme = Math.sin(t * 57) * i.aviso * 0.2;
      tinta(cor, i, t);
      // a cabeça encara o jogador
      const olhar = Math.atan2(jogador.z - i.z, jogador.x - i.x);
      const cresce = 1 + i.aviso * 0.12;
      // de costas para a câmera, ergue a cara para os olhos continuarem à vista
      compor(base, i.x + treme, y, i.z, -olhar, R * cresce, R * cresce * (1 + Math.sin(t * 2.2) * 0.04), R * cresce, Math.max(0, -Math.sin(olhar)) * 0.4);
      por(cabeca, base, cor);
      if (i.acao === 'cuspindo') enfeites.lume(base, 0.84, 0.18, 0, 0.3, i.aviso, t);
      const dist = Math.hypot(jogador.x - i.x, jogador.z - i.z);
      const perto = Math.min(1, R * 4 / (dist + 0.1));
      for (let k = 0; k < 2; k++) {
        const s = k ? 1 : -1;
        // a pupila corre pelo olho atrás do navio
        const dz = Math.sin(t * 0.9) * 0.02 - s * 0.03 * perto;
        compor(local, 0.36 + 0.17 + perto * 0.02, 0.8 + 0.22 - perto * 0.05, s * 0.34 + dz, 0, 0.125, 0.125, 0.125);
        por(pupilas, final.multiplyMatrices(base, local), cor);
      }
      for (let a = 0; a < BRACOS; a++) {
        const ang = (a + 0.5) / BRACOS * Math.PI * 2 + Math.sin(t * 0.5 + a) * 0.08 ;
        for (let k = 0; k < GOMOS; k++) {
          const f = k / (GOMOS - 1);
          const onda = Math.sin(t * 2.4 - k * 0.45 + a * 1.7);
          const desvio = ang + onda * 0.17 * f;
          const d = R * (0.68 + f * 0.98 - f * f * 0.12);
          const bx = i.x + Math.cos(desvio) * d;
          const bz = i.z + Math.sin(desvio) * d;
          const alto = Math.sin(t * 1.7 - k * 0.55 + a * 2.3) * 0.11 * f + Math.max(0, f - 0.6) * (0.3 + i.aviso * 1.5) + i.aviso * f * 0.35;
          const g = R * 0.21 * (1 - f * 0.58);
          compor(local, bx, alturaMar(bx, bz, t) + alto * R - fundo - f * 0.1, bz, -desvio, g, g, g, Math.max(0, f - 0.6) * 0.9);
          por(bracos, local, cor);
        }
      }
      sombra(i.x, i.z, R * 1.5, R * 1.5, 0, 1 - i.submerso * 0.5);
      mandar(i);
      enfeites.chegada(i, t);
    },
  };
}

// --- Holandês Voador ---
const CANHOES_HOLANDES = [0.28, -0.18, -0.64];
function cascoHolandes() {
  const p = [
    casco([[1.2, 0], [0.85, 0.36], [0.25, 0.52], [-0.65, 0.5], [-1.05, 0.38], [-1.08, 0]], 0.42, -0.06, '#2f6f62', '#4f9a7e'),
    casco([[-0.45, 0], [-0.55, 0.42], [-0.85, 0.42], [-1.12, 0.34], [-1.15, 0]], 0.34, 0.33, '#245a55', '#3d8170'),
    P(cilindro(0.015, 0.035, 0.7, 5), '#7fd8b0', { x: 1.3, y: 0.46, rz: -1.15 }),
    // caveira de proa
    P(bola(0.14, 1), '#d8ffe4', { x: 1.14, y: 0.3 }, { brilho: 0.45 }),
  ];
  for (const s of lados) {
    p.push(P(bola(0.04), '#07221c', { x: 1.24, y: 0.36, z: s * 0.065 }));
    p.push(olho(0.74, 0.43, s * 0.22, 0.12, s, { branco: '#c8ff5a', brilho: 0.9, l: 8, a: 6, sobrancelha: '#123b35' }));
    for (let k = 0; k < 5; k++) p.push(P(bola(0.055), '#aaffc8', { x: 0.4 - k * 0.24, y: 0.17, z: s * (0.45 + Math.sin(k / 4 * Math.PI) * 0.04), sz: 0.6 }, { brilho: 1 }));
    p.push(P(bola(0.085), '#d0ff70', { x: -1.08, y: 0.86, z: s * 0.3 }, { brilho: 1 }));
  }
  for (const [x, h] of [[0.45, 1.35], [-0.12, 1.65], [-0.75, 1.3]]) p.push(P(cilindro(0.025, 0.045, h, 6), '#8fb59a', { x, y: h / 2 + 0.3 }));
  // canhões de bordo, tábuas arrancadas e algas penduradas
  for (const s of lados) {
    for (const x of CANHOES_HOLANDES) p.push(P(cilindro(0.045, 0.065, 0.3, 5), '#14261f', { x, y: 0.3, z: s * 0.55, rx: s * Math.PI / 2 }), P(cilindro(0.06, 0.06, 0.04, 5, true), '#d0ff70', { x, y: 0.3, z: s * 0.69, rx: s * Math.PI / 2 }, { brilho: 0.8 }));
    for (const [x, rz] of [[0.58, 0.5], [-0.3, -0.35]]) p.push(P(caixa(0.22, 0.045, 0.03), '#07221c', { x, y: 0.12, z: s * 0.52, rz }));
    for (const x of [0.82, 0.05, -0.92]) p.push(P(cone(0.035, 0.32, 3), '#5fae5a', { x, y: 0.12, z: s * (x > 0.5 ? 0.33 : 0.5), rx: Math.PI }, { mexe: [0, 0, 0.06] }));
  }
  return manchar(unir(p), 0.22);
}
function velasHolandes() {
  const p = [];
  const pano = (x, y) => [Math.sin(y * 5) * 0.05 + 0.03, 0, 0];
  // cada vela é uma grade com buracos e a barra de baixo em farrapos
  const vela = (x, y, alt, larg, semente) => {
    const COL = 6, LIN = 3;
    const clara = [], listrada = [];
    const ponto = (c, l) => {
      const z = (c / COL - 0.5) * larg * (1 - l / LIN * 0.12);
      const farrapo = l === 0 ? ((c * 7 + semente) % 3) * alt * 0.13 : 0;
      const h = y + l / LIN * alt + farrapo;
      const bojo = Math.sin(c / COL * Math.PI) * 0.13 + Math.sin(l / LIN * Math.PI) * 0.06;
      return [x + bojo - (h - y) * 0.45, h, z];
    };
    for (let c = 0; c < COL; c++) for (let l = 0; l < LIN; l++) {
      const furo = (c * 5 + l * 3 + semente) % 7 === 0;
      const a = ponto(c, l), b = ponto(c + 1, l), d = ponto(c, l + 1), e = ponto(c + 1, l + 1);
      const v = c % 2 ? listrada : clara;
      v.push(...a, ...b, ...d);
      if (!furo) v.push(...b, ...e, ...d);
    }
    p.push(P(triangulos(clara, true), '#a6f2c6', {}, { mexe: pano, brilho: 0.25 }));
    p.push(P(triangulos(listrada, true), '#4fbd97', {}, { mexe: pano, brilho: 0.2 }));
    p.push(P(caixa(0.05, 0.05, larg * 1.02), '#8fb59a', { x: x - alt * 0.45, y: y + alt }));
  };
  vela(0.62, 0.85, 0.72, 0.9, 1);
  vela(0.12, 0.8, 0.62, 1.2, 4);
  vela(-0.1, 1.5, 0.45, 0.85, 7);
  vela(-0.58, 0.9, 0.7, 0.85, 2);
  p.push(P(caixa(0.02, 0.22, 0.45), '#16302c', { x: -0.3, y: 2.08 }, { mexe: [0, 0, 0.12] }), P(bola(0.06), '#d8ffe4', { x: -0.28, y: 2.08 }, { brilho: 0.8 }));
  return unir(p);
}
function criarHolandes(cena) {
  const matCasco = material();
  const matVela = material();
  const navio = lote(cena, cascoHolandes(), matCasco, 1, 0.022);
  const velas = lote(cena, velasHolandes(), matVela, 1);
  const enfeites = criarEnfeites(cena);
  const { zerar, enviar: mandar } = corpo([navio, velas], [matCasco, matVela], enfeites);
  return {
    zerar,
    desenhar(i, jogador, t, sombra, aura) {
      const R = i.raio * nascer(i) * 1.08;
      const fundo = (i.submerso + afundado(i)) * R * 2.4;
      const y = alturaMar(i.x, i.z, t) * 0.6 + 0.25 - fundo + Math.sin(t * 1.8) * 0.18;
      const treme = Math.sin(t * 57) * i.aviso * 0.18;
      tinta(cor, i, t);
      compor(base, i.x + treme, y, i.z, -i.rumo, R, R, R, Math.sin(t * 1.3) * 0.05, Math.sin(t * 0.9) * 0.07);
      por(navio, base, cor);
      por(velas, base, cor, Math.sin(t * 3));
      // os canhões acendem no bordo virado para o navio
      const bordo = (jogador.z - i.z) * Math.cos(i.rumo) - (jogador.x - i.x) * Math.sin(i.rumo) > 0 ? 1 : -1;
      for (const x of CANHOES_HOLANDES) enfeites.lume(base, x, 0.3, bordo * 0.72, 0.16, i.aviso, t);
      const pulso = 1 + Math.sin(t * 3) * 0.06;
      if (i.submerso < 0.9) aura(i.x, i.z, R * 1.75 * pulso, R * 1.05 * pulso, -i.rumo, 0.25, 1, 0.55);
      sombra(i.x, i.z, R * 1.4, R * 0.85, -i.rumo, i.intangivel ? 0.4 : 1);
      mandar(i);
      enfeites.chegada(i, t);
    },
  };
}

// --- Leviatã ---
const ESCAMA = '#127a72', VENTRE = '#d9c46a', CRISTA = '#e0553a';
function cabecaLeviata() {
  const p = [
    P(esfera(0.42, 12, 8), ESCAMA, { x: -0.1, y: 0.2, sx: 1.25, sz: 1.05 }),
    P(esfera(0.3, 10, 7), ESCAMA, { x: 0.42, y: 0.2, sx: 1.6, sy: 0.65, sz: 1.05 }),
    P(esfera(0.13, 8, 5), '#1b9488', { x: 0.82, y: 0.27, sx: 1.2, sy: 0.7, sz: 1.7 }),
  ];
  for (const s of lados) {
    p.push(P(bola(0.04), '#05231f', { x: 0.93, y: 0.33, z: s * 0.11 }));
    p.push(olho(0.18, 0.52, s * 0.25, 0.15, s, { branco: '#ffe23a', brilho: 0.7, l: 8, a: 6, sobrancelha: '#08463f' }));
    p.push(P(cone(0.11, 0.85, 6), '#f1e8c4', { x: -0.5, y: 0.6, z: s * 0.35, rz: 1.1, rx: s * 0.45 }));
    p.push(P(cone(0.07, 0.4, 5), '#f1e8c4', { x: -0.28, y: 0.68, z: s * 0.2, rz: 0.8 }));
    // barbatanas das faces
    p.push(P(cone(0.28, 0.6, 4), CRISTA, { x: -0.35, y: 0.2, z: s * 0.55, rx: s * 1.57, ry: s * 0.7, sz: 0.18 }, { mexe: [0, 0.1, 0] }));
    for (let k = 0; k < 5; k++) p.push(P(cone(0.04, 0.17, 4), '#fff6dc', { x: 0.38 + k * 0.12, y: 0.0, z: s * (0.27 - k * 0.028), rx: Math.PI }));
  }
  for (let k = 0; k < 3; k++) p.push(P(cone(0.1, 0.34 - k * 0.04, 4), CRISTA, { x: -0.12 - k * 0.2, y: 0.64 - k * 0.04, rz: 0.6, sz: 0.4 }));
  for (const s of lados) {
    // bigodes de dragão, guelras acesas e brilho no olho
    for (let k = 0; k < 4; k++) p.push(P(cone(0.04 - k * 0.007, 0.28, 4), '#f1e8c4', { x: 0.82 - k * 0.2, y: 0.24 + k * 0.02, z: s * (0.28 + k * 0.13), rz: Math.PI / 2 - 0.2, ry: -s * (0.5 + k * 0.1) }, { mexe: [0, 0.05 * k, 0.04 * k] }));
    for (let k = 0; k < 3; k++) p.push(P(caixa(0.05, 0.22, 0.03), '#7dffd8', { x: -0.14 - k * 0.11, y: 0.24, z: s * (0.44 - k * 0.012), rz: 0.35 }, { brilho: 0.9 }));
    p.push(P(bola(0.035), '#ffffff', { x: 0.34, y: 0.66, z: s * 0.3 }, { brilho: 1 }));
  }
  // cicatriz atravessando o focinho
  p.push(P(caixa(0.05, 0.035, 0.46), '#d9a9a6', { x: 0.56, y: 0.4, ry: 0.6 }));
  for (let k = 0; k < 4; k++) p.push(P(caixa(0.14, 0.03, 0.03), '#05231f', { x: 0.45 + k * 0.075, y: 0.415, z: -0.16 + k * 0.105, ry: 0.6 }));
  return manchar(unir(p), 0.2);
}
function queixoLeviata() {
  // pivô na articulação
  const p = [P(esfera(0.26, 10, 6), VENTRE, { x: 0.5, y: -0.05, sx: 1.9, sy: 0.4, sz: 0.95 }), P(caixa(0.6, 0.03, 0.26), '#8f2c3c', { x: 0.5, y: 0.05 })];
  for (const s of lados) for (let k = 0; k < 4; k++) p.push(P(cone(0.035, 0.15, 4), '#fff6dc', { x: 0.55 + k * 0.13, y: 0.1, z: s * (0.21 - k * 0.025) }));
  return manchar(unir(p), 0.16);
}
function gomoLeviata() {
  const p = [
    P(esfera(1, 10, 7), ESCAMA, { sx: 1.15 }),
    P(esfera(0.9, 9, 6), VENTRE, { y: -0.3, sx: 1.1, sy: 0.8 }),
    P(cone(0.55, 0.95, 4), CRISTA, { x: -0.15, y: 1.15, rz: 0.55, sz: 0.25 }),
  ];
  for (const s of lados) {
    p.push(P(bola(0.32), '#1fa595', { x: 0.2, y: 0.66, z: s * 0.55, sy: 0.45 }));
    p.push(P(cone(0.4, 0.9, 4), CRISTA, { x: -0.25, y: 0.1, z: s * 1.1, rx: s * 1.57, ry: s * 0.6, sz: 0.2 }, { mexe: [0, 0.25, 0] }));
    p.push(P(bola(0.17), '#7dffd8', { x: 0.45, y: 0.42, z: s * 0.86, sz: 0.5 }, { brilho: 0.9 }));
  }
  return manchar(unir(p), 0.24);
}
function caudaLeviata() {
  const p = [P(cone(0.8, 2.2, 7), ESCAMA, { x: -0.2, rz: Math.PI / 2 })];
  for (const s of lados) p.push(P(cone(0.8, 2.3, 4), CRISTA, { x: -1.7, z: s * 0.8, rz: Math.PI / 2, ry: -s * 0.75, sz: 0.9 }, { mexe: [0, 0.5, 0] }));
  return unir(p);
}
function criarLeviata(cena) {
  const mat = material();
  const cabeca = lote(cena, cabecaLeviata(), mat, 1, 0.022);
  const queixo = lote(cena, queixoLeviata(), mat, 1, 0.022);
  const GOMOS = 17;
  const gomos = lote(cena, gomoLeviata(), mat, GOMOS, 0.09);
  const cauda = lote(cena, caudaLeviata(), mat, 1, 0.09);
  const enfeites = criarEnfeites(cena);
  const { zerar, enviar: mandar } = corpo([cabeca, queixo, gomos, cauda], [mat], enfeites);
  // rastro da cabeça: anel de pontos a cada PASSO metros, para o corpo passar por onde ela passou
  const PONTOS = 160, PASSO = 0.4;
  const rastro = new Float32Array(PONTOS * 2);
  let topo = 0;
  let dono = -1;
  const ponto = { x: 0, z: 0 };
  function iniciar(i) {
    dono = i.id;
    topo = 0;
    // começa enrolado num arco atrás da cabeça
    let x = i.x, z = i.z, a = i.rumo + Math.PI;
    for (let k = 0; k < PONTOS; k++) {
      const j = (PONTOS - k) % PONTOS;
      rastro[j * 2] = x; rastro[j * 2 + 1] = z;
      a += PASSO / (i.raio * 3.2);
      x += Math.cos(a) * PASSO; z += Math.sin(a) * PASSO;
    }
  }
  function registrar(i) {
    let x = rastro[topo * 2], z = rastro[topo * 2 + 1];
    let d = Math.hypot(i.x - x, i.z - z);
    if (d > 25) return iniciar(i);
    while (d >= PASSO) {
      x += (i.x - x) / d * PASSO;
      z += (i.z - z) / d * PASSO;
      d -= PASSO;
      topo = (topo + 1) % PONTOS;
      rastro[topo * 2] = x; rastro[topo * 2 + 1] = z;
    }
  }
  // ponto a `dist` metros da cabeça, pelo caminho
  function noRastro(i, dist) {
    const resto = Math.hypot(i.x - rastro[topo * 2], i.z - rastro[topo * 2 + 1]);
    let ax = i.x, az = i.z, comprimento = resto, falta = dist, k = 0;
    let b = topo;
    while (falta > comprimento && k < PONTOS - 2) {
      falta -= comprimento;
      ax = rastro[b * 2]; az = rastro[b * 2 + 1];
      b = (b + PONTOS - 1) % PONTOS;
      comprimento = PASSO;
      k++;
    }
    const f = comprimento > 1e-4 ? Math.min(1, falta / comprimento) : 0;
    ponto.x = ax + (rastro[b * 2] - ax) * f;
    ponto.z = az + (rastro[b * 2 + 1] - az) * f;
  }
  return {
    zerar,
    esquecer() { dono = -1; },
    desenhar(i, jogador, t, sombra) {
      if (dono !== i.id) iniciar(i);
      registrar(i);
      const R = i.raio * nascer(i);
      const fundo = (i.submerso + afundado(i)) * R * 1.9;
      tinta(cor, i, t);
      const treme = Math.sin(t * 57) * i.aviso * 0.2;
      const y = alturaMar(i.x, i.z, t) + R * (0.22 + Math.sin(t * 2.2) * 0.06 + i.aviso * 0.25) - fundo;
      const tam = R * 0.95 * (1 + i.aviso * 0.12);
      compor(base, i.x + treme, y, i.z, -i.rumo, tam, tam, tam, i.aviso * 0.3, Math.sin(t * 1.4) * 0.08);
      por(cabeca, base, cor);
      compor(local, -0.05, 0.05, 0, 0, 1, 1, 1, -0.16 - i.aviso * 0.6 - Math.max(0, Math.sin(t * 2.6)) * 0.12);
      por(queixo, final.multiplyMatrices(base, local), cor);
      if (i.acao === 'mirando') enfeites.lume(base, 0.8, 0.08, 0, 0.3, i.aviso, t);
      let dist = R * 0.55;
      let px = i.x, pz = i.z;
      for (let k = 0; k <= GOMOS; k++) {
        const g = R * 0.36 * (1 - (k / GOMOS) * 0.68);
        dist += k ? g * 1.3 : 0;
        noRastro(i, dist);
        const dx = px - ponto.x, dz = pz - ponto.z;
        const rumo = Math.atan2(dz, dx);
        const d = Math.hypot(dx, dz) || 1;
        // serpenteia de lado mesmo parado, e as corcovas saem e entram na água
        const lado = Math.sin(t * 3 - k * 0.55) * R * 0.14 * Math.min(1, k / 4);
        const x = ponto.x - dz / d * lado, z = ponto.z + dx / d * lado;
        const corcova = Math.sin(t * 3.2 - k * 0.8);
        const alto = alturaMar(x, z, t) + g * 0.2 + corcova * g * 0.6 + R * 0.16 * Math.max(0, 1 - k / 3) - fundo;
        const pico = Math.cos(t * 3.2 - k * 0.8) * -0.3;
        if (k < GOMOS) {
          compor(local, x, alto, z, -rumo, g, g, g, pico);
          por(gomos, local, cor, Math.sin(t * 5 - k));
          sombra(x, z, g * 1.6, g * 1.6, 0, 1 - i.submerso * 0.5);
        } else {
          compor(local, x, alto, z, -rumo, g * 1.5, g * 1.5, g * 1.5, pico);
          por(cauda, local, cor, Math.sin(t * 5));
        }
        px = ponto.x; pz = ponto.z;
      }
      sombra(i.x, i.z, R * 0.8, R * 0.6, -i.rumo, 1 - i.submerso * 0.5);
      mandar(i);
      enfeites.chegada(i, t);
    },
  };
}

export const nascer = (i) => {
  const f = Math.min(1, i.idade / 0.3);
  return Math.max(0.001, f * (1 + Math.sin(f * Math.PI) * 0.25));
};

export const criarChefes = (cena) => ({ kraken: criarKraken(cena), megalodonte: criarMegalodonte(cena), holandes: criarHolandes(cena), leviata: criarLeviata(cena), reicaranguejo: criarReiCaranguejo(cena), dragao: criarDragao(cena) });
