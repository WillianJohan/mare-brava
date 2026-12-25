// Os quatro bichos da campanha: modelo (frente em +x, raio 1, linha d'água em y = 0) e o jeito de cada um se mexer.
import { THREE } from '../base.js';
import { P, unir, esfera, cupula, bola, caixa, cone, cilindro, olho, triangulos, manchar } from './pecas.js';
import { barbatana } from './piratas.js';

const lados = [-1, 1];
const DENTE = '#fff6dc', PRETO = '#160f22';

function jacare() {
  const CASCA = '#8a5a2c', ESCURA = '#5a3718', MUSGO = '#86b52c', BARRIGA = '#f2d98a', GOELA = '#e0473d';
  // o queixo de cima abre pela dobradiça em x = 0.55
  const boca = (x) => [-Math.max(0, x - 0.55) * 0.3, Math.max(0, x - 0.55) * 0.95, 0];
  const baixo = (x) => [0, -Math.max(0, x - 0.55) * 0.18, 0];
  const p = [
    P(esfera(0.6, 9, 6), CASCA, { x: -0.25, y: 0.34, sx: 1.7, sy: 0.82, sz: 0.95 }),
    P(esfera(0.52, 9, 4), BARRIGA, { x: -0.2, y: 0.18, sx: 1.7, sy: 0.55, sz: 1.02 }),
    P(cone(0.42, 1.5, 6), CASCA, { x: -1.85, y: 0.3, rz: Math.PI / 2, sz: 0.75 }),
    // cabeça
    P(esfera(0.46, 9, 6), CASCA, { x: 0.68, y: 0.46, sx: 1.05, sy: 0.9 }),
    // focinho comprido: em cima, a goela e o queixo
    P(esfera(0.34, 8, 5), CASCA, { x: 1.35, y: 0.5, sx: 2.1, sy: 0.55, sz: 0.95 }, { mexe: boca }),
    P(esfera(0.3, 8, 4), GOELA, { x: 1.3, y: 0.38, sx: 2.1, sy: 0.3, sz: 0.85 }),
    P(esfera(0.32, 8, 4), BARRIGA, { x: 1.3, y: 0.25, sx: 2.1, sy: 0.42, sz: 0.92 }, { mexe: baixo }),
  ];
  // costas de tronco: nós e brotos de musgo, o que fica de fora quando ele finge
  for (let k = 0; k < 6; k++) {
    const x = 0.2 - k * 0.36, alto = 0.82 - k * 0.055;
    for (const s of lados) p.push(P(cone(0.15, 0.3, 4), k % 2 ? ESCURA : CASCA, { x: x - (s > 0 ? 0 : 0.12), y: alto, z: s * (0.24 - k * 0.015), rx: s * 0.35 }));
    if (k % 2 === 0) p.push(P(bola(0.2), MUSGO, { x: x - 0.14, y: alto - 0.02, sy: 0.55, sx: 1.3 }));
  }
  // um raminho com folha, para enganar direito
  p.push(P(cilindro(0.045, 0.07, 0.55, 5), ESCURA, { x: -0.72, y: 0.92, z: 0.08, rz: 0.5 }));
  p.push(P(esfera(0.2, 6, 4), '#c6e53c', { x: -0.95, y: 1.18, z: 0.1, sx: 1.3, sy: 0.3, rz: -0.35 }, { brilho: 0.15 }));
  for (const s of lados) {
    // calombo dos olhos e narinas: aparecem mesmo submerso
    p.push(P(esfera(0.25, 8, 5), CASCA, { x: 0.72, y: 0.82, z: s * 0.3 }));
    p.push(olho(0.79, 0.99, s * 0.33, 0.21, s, { branco: '#ffe23a', brilho: 0.55, sobrancelha: ESCURA }));
    p.push(P(bola(0.11), ESCURA, { x: 1.95, y: 0.68, z: s * 0.13 }, { mexe: boca }));
    for (let k = 0; k < 4; k++) {
      const x = 1.05 + k * 0.27, z = s * (0.27 - k * 0.028);
      p.push(P(cone(0.075, 0.24, 3), DENTE, { x, y: 0.34, z, rx: Math.PI }, { mexe: boca }));
      p.push(P(cone(0.065, 0.2, 3), DENTE, { x: x + 0.13, y: 0.4, z }, { mexe: baixo }));
    }
    for (const x of [0.25, -0.9]) p.push(P(esfera(0.22, 6, 4), ESCURA, { x, y: 0.18, z: s * 0.66, sx: 1.2, sy: 0.55 }));
  }
  return manchar(unir(p), 0.16);
}

function sapo() {
  const PELE = '#b4e51f', ESCURA = '#5f9a12', BARRIGA = '#fff3a8', PAPO = '#ff9d2e', PINTA = '#6a2fa8';
  const papo = (x, y) => [0.22, -0.05, 0];
  const p = [
    P(esfera(0.78, 11, 8), PELE, { x: -0.12, y: 0.52, sy: 0.78, sz: 1.08 }),
    P(esfera(0.66, 10, 6), BARRIGA, { x: 0.14, y: 0.36, sy: 0.7, sz: 1.08 }),
    // papo que incha antes da língua
    P(esfera(0.34, 9, 6), PAPO, { x: 0.64, y: 0.34, sz: 1.35, sy: 0.75 }, { mexe: papo, brilho: 0.2 }),
    // bocão
    P(cupula(0.62, 12, 3), PELE, { x: 0.22, y: 0.66, sx: 1.05, sy: 0.42, sz: 1.12 }),
    P(caixa(0.06, 0.06, 0.8), '#3c2a10', { x: 0.84, y: 0.63 }),
  ];
  for (const s of lados) {
    p.push(P(caixa(0.3, 0.055, 0.06), '#3c2a10', { x: 0.71, y: 0.64, z: s * 0.47, ry: s * 0.75 }));
    // olhões no alto da cabeça
    p.push(P(esfera(0.34, 9, 6), PELE, { x: 0.24, y: 1.08, z: s * 0.42 }));
    p.push(P(esfera(0.27, 10, 7), '#fffdf0', { x: 0.37, y: 1.18, z: s * 0.43 }, { brilho: 0.25 }));
    p.push(P(bola(0.15, 1), PRETO, { x: 0.55, y: 1.3, z: s * 0.42 }));
    p.push(P(bola(0.045), '#ffffff', { x: 0.64, y: 1.4, z: s * 0.47 }, { brilho: 1 }));
    p.push(P(bola(0.05), ESCURA, { x: 0.9, y: 0.82, z: s * 0.12 }));
    // coxas dobradas e pés de pato
    p.push(P(esfera(0.42, 8, 5), ESCURA, { x: -0.5, y: 0.34, z: s * 0.82, sx: 1.25, sy: 0.75, ry: s * 0.5 }, { mexe: [-0.55, -0.05, s * 0.12] }));
    for (let k = 0; k < 3; k++) {
      p.push(P(cone(0.11, 0.5, 4), PAPO, { x: -0.25 + k * 0.05, y: 0.1, z: s * (1.12 + k * 0.02), rz: -Math.PI / 2, ry: -s * (k - 1) * 0.55, sy: 1, sz: 0.55 }, { mexe: [-0.75, -0.08, s * 0.1] }));
      p.push(P(cone(0.09, 0.36, 4), PAPO, { x: 0.78, y: 0.1, z: s * 0.6, rz: -Math.PI / 2, ry: -s * (0.35 + (k - 1) * 0.55), sz: 0.55 }));
    }
    p.push(P(cilindro(0.13, 0.11, 0.55, 6), PELE, { x: 0.56, y: 0.3, z: s * 0.55, rz: -0.5 }));
  }
  for (const [x, y, z, r] of [[-0.55, 1.02, 0.18, 0.17], [-0.3, 1.1, -0.32, 0.13], [-0.8, 0.78, -0.2, 0.12], [-0.05, 0.98, 0.62, 0.1], [-0.65, 0.82, 0.5, 0.1]]) p.push(P(bola(r, 1), PINTA, { x, y, z, sy: 0.45 }));
  return unir(p).scale(1.18, 1.18, 1.18);
}

function dragonete() {
  const PELE = '#12c4b4', ESCURA = '#0a6f78', BARRIGA = '#ffe27a', ASA = '#ffab1e';
  const asa = (x, y, z) => [0, Math.max(0, Math.abs(z) - 0.35) * 0.75, 0];
  const rabo = (x) => [0, 0, Math.max(0, -x - 0.6) * 0.35];
  const p = [
    P(esfera(0.5, 10, 7), PELE, { x: -0.05, y: 0.35, sx: 1.25, sy: 0.9, sz: 0.95 }),
    P(esfera(0.42, 9, 5), BARRIGA, { x: 0.08, y: 0.22, sx: 1.2, sy: 0.7, sz: 0.95 }),
    // cabeçona de filhote
    P(esfera(0.5, 11, 8), PELE, { x: 0.82, y: 0.72 }),
    P(esfera(0.3, 9, 6), PELE, { x: 1.28, y: 0.58, sx: 1.15, sy: 0.75 }),
    P(esfera(0.22, 7, 4), BARRIGA, { x: 1.3, y: 0.46, sx: 1.2, sy: 0.5 }),
    P(cone(0.24, 1.15, 6), PELE, { x: -1.15, y: 0.34, rz: Math.PI / 2 }, { mexe: rabo }),
    P(new THREE.OctahedronGeometry(0.26), ASA, { x: -1.85, y: 0.34, sy: 0.45, sx: 1.3 }, { mexe: rabo, brilho: 0.3 }),
  ];
  for (let k = 0; k < 4; k++) p.push(P(cone(0.12, 0.3 - k * 0.03, 4), ASA, { x: 0.3 - k * 0.36, y: 0.84 - k * 0.08, rz: 0.5, sz: 0.4 }, { brilho: 0.2 }));
  for (const s of lados) {
    p.push(olho(0.98, 1.0, s * 0.27, 0.23, s, { sobrancelha: ESCURA }));
    p.push(P(cone(0.11, 0.52, 5), BARRIGA, { x: 0.55, y: 1.2, z: s * 0.27, rz: 0.85, rx: s * 0.35 }));
    p.push(P(bola(0.055), PRETO, { x: 1.57, y: 0.68, z: s * 0.11 }));
    p.push(P(cone(0.05, 0.14, 3), DENTE, { x: 1.45, y: 0.4, z: s * 0.15, rx: Math.PI }));
    p.push(P(cone(0.12, 0.4, 4), ESCURA, { x: -0.3, y: 0.02, z: s * 0.3, rx: Math.PI, rz: -0.4 }));
    // asa de morcego: três dedos e a membrana recortada
    const q = (x, z) => [x, 0.55 + Math.abs(z) * 0.08, s * z];
    const contorno = [[0.3, 0.35], [0.55, 1.2], [0.4, 2.0], [0.0, 1.78], [-0.4, 1.82], [-0.58, 1.45], [-0.92, 1.18], [-0.72, 0.7], [-0.55, 0.3]];
    const v = [];
    for (let k = 0; k + 1 < contorno.length; k++) v.push(...q(0, 0.35), ...q(...contorno[k]), ...q(...contorno[k + 1]));
    p.push(P(triangulos(v, true), ASA, {}, { mexe: asa, brilho: 0.15 }));
    const osso = (ax, az, bx, bz, r) => {
      const c = Math.hypot(bx - ax, bz - az);
      return P(cilindro(r * 0.6, r, c, 5), ESCURA, { x: (ax + bx) / 2, y: 0.57 + (az + bz) * 0.04, z: (s * (az + bz)) / 2, rz: Math.PI / 2, ry: Math.atan2(s * (bz - az), ax - bx) }, { mexe: asa });
    };
    p.push(osso(0.2, 0.3, 0.55, 1.2, 0.11), osso(0.55, 1.2, 0.4, 2.0, 0.08), osso(0.55, 1.2, -0.4, 1.82, 0.065), osso(0.55, 1.2, -0.92, 1.18, 0.055));
  }
  return unir(p).scale(1.08, 1.08, 1.08);
}

function pinguim() {
  const COSTA = '#1c2250', BARRIGA = '#fffdf2', BICO = '#ff9d1e', LENCO = '#e5342f';
  const nadadeira = (x, y, z) => [0, Math.max(0, Math.abs(z) - 0.55) * 1.1, Math.sign(z) * Math.max(0, Math.abs(z) - 0.55) * 0.5];
  const p = [
    P(esfera(0.66, 11, 9), COSTA, { x: -0.06, y: 0.8, sy: 1.25 }),
    P(esfera(0.56, 10, 8), BARRIGA, { x: 0.17, y: 0.72, sy: 1.22, sz: 0.98 }),
    P(esfera(0.52, 11, 8), COSTA, { x: 0.06, y: 1.68 }),
    // cachecol pirata com ponta voando
    P(cilindro(0.5, 0.55, 0.22, 11, true), LENCO, { x: 0.02, y: 1.34 }, { brilho: 0.15 }),
    P(caixa(0.6, 0.1, 0.26), LENCO, { x: -0.62, y: 1.34, z: 0.22, ry: 0.35 }, { mexe: [0, 0.25, 0.2] }),
    P(cone(0.2, 0.55, 5), BICO, { x: 0.72, y: 1.62, rz: -Math.PI / 2, sz: 1.25 }, { brilho: 0.15 }),
    P(cone(0.14, 0.3, 4), '#d9701a', { x: 0.62, y: 1.48, rz: -Math.PI / 2 - 0.25, sz: 1.2 }),
    P(cone(0.14, 0.4, 4), COSTA, { x: -0.7, y: 0.3, rz: 2.1, sz: 0.5 }),
    // topete
    P(cone(0.09, 0.34, 4), COSTA, { x: 0.02, y: 2.24, rz: 0.5 }),
  ];
  for (const s of lados) {
    p.push(P(esfera(0.24, 9, 6), BARRIGA, { x: 0.33, y: 1.8, z: s * 0.22, sx: 0.8 }));
    p.push(olho(0.45, 1.85, s * 0.23, 0.17, s));
    p.push(P(esfera(0.42, 8, 5), COSTA, { x: -0.04, y: 0.86, z: s * 0.76, sx: 0.62, sy: 1.2, sz: 0.22, rx: -s * 0.45 }, { mexe: nadadeira }));
    p.push(P(esfera(0.27, 8, 4), BICO, { x: 0.36, y: 0.08, z: s * 0.34, sx: 1.4, sy: 0.4 }));
  }
  return unir(p).scale(1.15, 1.15, 1.15);
}

const pulo = (i) => Math.sin(Math.PI * i.salto);

export const CAMPANHA = {
  jacare: {
    criar: jacare, ritmo: 3, alto: 1.7, sombra: [2.2, 0.9], pulo: 0.03, ginga: 0.02, fundo: 1.15, max: 24, barra: true,
    // o `mexe` dele é a boca: 0 fechada, 1 escancarada
    pose(i, t, p) {
      p.bate = 0;
      if (i.acao === 'tronco') { p.arfa = 0; p.rola = Math.sin(t * 1.3 + i.id) * 0.04; }
      else if (i.acao === 'mirando') { p.bate = Math.min(1, i.aviso * 1.4); p.arfa = 0.08; }
      else if (i.acao === 'bote') { p.bate = 0.5 + Math.sin(t * 26) * 0.5; p.y += i.raio * 0.25; p.rola = Math.sin(t * 20) * 0.14; }
      else if (i.acao === 'boiando') { p.bate = 0.12 + Math.max(0, Math.sin(t * 5 + i.id)) * 0.15; p.rola = 0.22; }
    },
  },
  sapo: {
    criar: sapo, ritmo: 4, alto: 2, sombra: [1.25, 1.35], pulo: 0.01, ginga: 0.01, max: 32,
    // o `mexe` são o papo e as pernas, esticadas para trás no pulo
    pose(i, t, p) {
      p.bate = Math.max(0, Math.sin(t * 3.2 + i.id * 2)) * 0.25;
      p.y += 0.05 * i.raio;
      if (i.acao === 'salto') { p.y += pulo(i) * 4.5; p.arfa = Math.cos(Math.PI * i.salto) * 0.5; p.bate = Math.min(1, pulo(i) * 1.6); p.sy *= 1 + pulo(i) * 0.12; }
      else if (i.acao === 'mirando') { p.bate = i.aviso; p.sy *= 1 + i.aviso * 0.15; p.arfa = -0.06; }
      else if (i.acao === 'lingua') { p.bate = 0.2; p.arfa = 0.14; }
      else if (i.acao === '') { const amassa = Math.sin(t * 3.2 + i.id * 2) * 0.03; p.sy *= 1 + amassa; p.lado *= 1 - amassa; }
    },
  },
  dragonete: {
    criar: dragonete, ritmo: 9, alto: 1.7, sombra: [1.1, 1.5], voa: 3.2, max: 32, barra: true,
    pose(i, t, p) {
      if (i.acao === 'cuspindo') { p.arfa = i.aviso * 0.55; p.lado *= 1 + i.aviso * 0.12; p.bate *= 0.6; }
      else if (i.acao === 'mirando') { p.y += i.aviso * 1.2; p.arfa = -0.35 * i.aviso; p.bate = Math.sin(t * 24 + i.id); }
      else if (i.acao === 'rasante') { p.y -= 2.4; p.arfa = -0.1; p.bate = 0.15; }
      else if (i.acao === 'baixo') { p.y -= 2.7; p.arfa = 0.1; p.rola = Math.sin(t * 6) * 0.3; p.bate = Math.sin(t * 5 + i.id) * 0.4; }
    },
  },
  pinguim: {
    criar: pinguim, ritmo: 8, alto: 2.4, sombra: [1.05, 1.05], max: 32,
    pose(i, t, p) {
      p.arfa = 0;
      const anda = Math.sin(t * 8 + i.id);
      if (i.acao === 'deslizando') {
        // deitado de barriga, bico na frente
        p.arfa = -1.42; p.y += i.raio * 0.55; p.rola = Math.sin(t * 17) * 0.09; p.bate = -0.35;
      } else if (i.acao === 'mirando') { p.arfa = -i.aviso * 0.7; p.y += i.aviso * i.raio * 0.2; p.bate = i.aviso * (0.7 + Math.sin(t * 30) * 0.3); p.rola = 0; }
      else if (i.acao === 'tonto') { p.rola = Math.sin(t * 6) * 0.35; p.bate = 0.45; p.arfa = 0.12; }
      else { p.rola = anda * 0.2; p.bate = Math.max(0, anda) * 0.35; }
    },
  },
};
