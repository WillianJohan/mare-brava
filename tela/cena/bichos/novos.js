// Os seis bichos da segunda leva: modelo (frente em +x, raio 1) e o jeito de cada um se mexer.
// `pose(i, t, p)` ajusta a pose já calculada: y, arfa, rola, bate (o pedaço que mexe) e esconde ('vulto' | 'some').
import { THREE } from '../base.js';
import { P, unir, esfera, cupula, bola, caixa, cone, cilindro, olho, casco, triangulos } from './pecas.js';
import { barbatana, caveira, em } from './piratas.js';

const lados = [-1, 1];
const DENTE = '#fff6dc';

function espada() {
  const rabo = (x) => [0, 0, Math.max(0, -x - 0.5) * 0.45];
  const PRATA = '#cfe4ee', DORSO = '#2b3a78';
  const p = [
    P(esfera(0.62, 9, 6), PRATA, { x: 0.05, y: 0.36, sx: 1.75, sy: 0.82, sz: 0.85 }),
    P(esfera(0.55, 8, 4), DORSO, { x: -0.02, y: 0.56, sx: 1.8, sy: 0.6, sz: 0.66 }),
    P(cone(0.34, 1.1, 6), PRATA, { x: -1.25, y: 0.38, rz: Math.PI / 2 }, { mexe: rabo }),
    // a espada: comprida, clara e com guarda dourada
    P(cone(0.2, 1.75, 4), '#f4fbff', { x: 1.82, y: 0.4, rz: -Math.PI / 2, sx: 0.7 }, { brilho: 0.35 }),
    P(cilindro(0.26, 0.26, 0.14, 6), '#f2b63a', { x: 1.02, y: 0.4, rz: Math.PI / 2 }),
    barbatana([[0.62, 0.72], [0.35, 1.55], [0.05, 1.28], [-0.2, 1.72], [-0.5, 1.3], [-0.95, 1.5], [-0.8, 0.7]], 0.2, '#ff9a2a', {}, { brilho: 0.15 }),
    barbatana([[-1.55, 0.4], [-2.35, 1.3], [-2.0, 0.42], [-2.3, -0.1], [-1.75, 0.3]], 0.16, DORSO, {}, { mexe: rabo }),
    // lenço de pirata
    P(cupula(0.36, 7, 2), '#d93a3a', { x: 0.58, y: 0.78, sy: 0.75, rz: -0.15 }),
  ];
  for (const s of lados) {
    p.push(olho(0.7, 0.68, s * 0.36, 0.24, s, { branco: '#fff2a0' }));
    p.push(P(cone(0.24, 0.95, 4), DORSO, { x: -0.05, y: 0.25, z: s * 0.82, rx: s * 1.85, rz: 0.5, sz: 0.25 }, { mexe: [0, s * 0.12, 0] }));
  }
  return unir(p);
}

function baiacu() {
  const PELE = '#efc53a';
  const p = [
    P(esfera(0.86, 12, 8), PELE, { y: 0.46, sy: 0.92 }),
    P(esfera(0.74, 10, 6), '#fff0c4', { x: 0.14, y: 0.24, sy: 0.72, sz: 1.04 }),
    P(cone(0.3, 0.55, 4), '#c9852a', { x: -1.0, y: 0.52, rz: -Math.PI / 2, sz: 0.3 }, { mexe: [0, 0, 0.18] }),
    // bico emburrado
    P(esfera(0.2, 7, 4), '#d9703c', { x: 0.93, y: 0.42, sx: 0.8, sz: 1.35 }),
    P(caixa(0.06, 0.05, 0.34), '#5a2418', { x: 1.1, y: 0.42 }),
  ];
  // espinhos recolhidos: só a pontinha; inchando, saem para fora
  const eixo = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (const [altura, n, giro] of [[1.35, 5, 0.5], [0.72, 9, 0.2], [0.08, 11, 0]]) {
    for (let k = 0; k < n; k++) {
      const a = giro + (k / n) * Math.PI * 2;
      if (altura < 1 && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.75) continue; // a cara fica livre
      dir.set(Math.cos(a) * Math.cos(altura), Math.sin(altura), Math.sin(a) * Math.cos(altura));
      e.setFromQuaternion(q.setFromUnitVectors(eixo, dir));
      p.push(P(cone(0.13, 0.46, 4), '#8a4a20', { x: dir.x * 0.7, y: 0.46 + dir.y * 0.66, z: dir.z * 0.7, rx: e.x, ry: e.y, rz: e.z }, { mexe: [dir.x * 0.45, dir.y * 0.45, dir.z * 0.45] }));
    }
  }
  for (const s of lados) {
    p.push(olho(0.6, 1.05, s * 0.36, 0.28, s));
    p.push(P(cone(0.26, 0.55, 4), '#c9852a', { x: -0.1, y: 0.38, z: s * 0.94, rx: s * 1.75, sz: 0.3 }, { mexe: [0, 0.14, s * 0.1] }));
  }
  return unir(p);
}

function enguia() {
  // onda de corpo inteiro: parada no desenho, balançando no `mexe`
  const curva = (x) => Math.sin(x * 2.4) * 0.34;
  const nada = (x) => [0, 0, Math.cos(x * 2.4) * Math.max(0, 0.9 - x) * 0.24];
  const COURO = '#1f3a34', LUZ = '#c8ff2e';
  const p = [];
  for (let k = 0; k < 11; k++) {
    const x = 0.75 - k * 0.27;
    const r = 0.46 * (1 - k * 0.062);
    p.push(P(esfera(r, 7, 4), k % 2 ? LUZ : COURO, { x, y: 0.3, z: curva(x), sx: k % 2 ? 0.6 : 1.1, sy: 0.85 }, { mexe: nada, brilho: k % 2 ? 0.55 : 0 }));
    if (k % 2 === 0 && k < 9) p.push(P(cone(r * 0.4, r * 1.3, 3), LUZ, { x: x - 0.05, y: 0.3 + r * 1.05, z: curva(x), rz: 0.7 }, { mexe: nada, brilho: 0.8 }));
  }
  const z = curva(1.15);
  p.push(P(esfera(0.55, 9, 6), COURO, { x: 1.15, y: 0.42, z, sx: 1.15, sy: 0.8 }));
  p.push(P(esfera(0.42, 8, 4), LUZ, { x: 1.28, y: 0.22, z, sx: 1.15, sy: 0.45 }, { brilho: 0.35 }));
  for (const s of lados) {
    p.push(olho(1.38, 0.82, z + s * 0.25, 0.21, s, { branco: '#fff24a', brilho: 0.5 }));
    p.push(P(cone(0.07, 0.24, 3), DENTE, { x: 1.72, y: 0.32, z: z + s * 0.17, rx: Math.PI }));
    p.push(P(cone(0.16, 0.7, 4), LUZ, { x: 0.85, y: 0.3, z: z + s * 0.58, rx: s * 1.9, sz: 0.3 }, { brilho: 0.4, mexe: [0, 0.15, 0] }));
  }
  return unir(p).scale(1.08, 1.08, 1.08);
}

function polvinho() {
  const PELE = '#ff8766', CLARA = '#ffc2a8';
  const p = [
    P(esfera(0.72, 11, 8), PELE, { x: -0.12, y: 0.92, sy: 1.08 }),
    P(cilindro(0.52, 0.7, 0.45, 9, true), PELE, { x: -0.05, y: 0.36 }),
    // bico de cuspir
    P(cilindro(0.2, 0.14, 0.4, 7, true), '#c9503f', { x: 0.72, y: 0.62, rz: -1.45 }),
    P(esfera(0.13, 6, 4), '#3a1260', { x: 0.88, y: 0.65 }),
    // lenço azul
    P(cupula(0.75, 11, 2, 0.95), '#2f6be0', { x: -0.14, y: 0.96, sy: 1.12, rz: 0.2 }),
    P(cone(0.15, 0.55, 3), '#2f6be0', { x: -0.92, y: 1.15, rz: 1.9 }, { mexe: [0, 0.1, 0.14] }),
  ];
  for (let k = 0; k < 8; k++) {
    const a = ((k + 0.5) / 8) * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a), vez = k % 2 ? 1 : -1;
    p.push(P(cone(0.24, 0.85, 6), PELE, { x: c * 0.82, y: 0.14, z: s * 0.82, rz: -c * 1.45, rx: s * 1.45 }, { mexe: [-s * vez * 0.14, 0.05 * vez, c * vez * 0.14] }));
    p.push(P(bola(0.17), CLARA, { x: c * 1.27, y: 0.22, z: s * 1.27 }, { mexe: [-s * vez * 0.34, 0.2 * vez, c * vez * 0.34] }));
  }
  for (const s of lados) p.push(olho(0.46, 1.16, s * 0.34, 0.29, s));
  return unir(p);
}

// contorno da asa visto de cima, lado z positivo
const ASA = [[1.05, 0], [0.82, 0.42], [0.25, 1.05], [-0.25, 1.55], [-0.45, 1.0], [-0.72, 0.4], [-1.0, 0]];

function arraia() {
  const bate = (x, y, z) => [0, Math.max(0, Math.abs(z) - 0.35) * 0.55, 0];
  const volta = [...ASA, ...ASA.slice(1, -1).reverse().map(([x, z]) => [x, -z])];
  const cima = [], baixo = [];
  for (let k = 0; k < volta.length; k++) {
    const [ax, az] = volta[k], [bx, bz] = volta[(k + 1) % volta.length];
    cima.push(-0.05, 0.55, 0, bx, 0.22, bz, ax, 0.22, az);
    baixo.push(-0.05, 0.08, 0, ax, 0.2, az, bx, 0.2, bz);
  }
  const p = [
    P(triangulos(cima), '#4b3f96', {}, { mexe: bate }),
    P(triangulos(baixo), '#f4e6c8', {}, { mexe: bate }),
    P(cone(0.13, 1.9, 4), '#2a2158', { x: -1.85, y: 0.25, rz: Math.PI / 2 }, { mexe: (x) => [0, 0, Math.max(0, -x - 1) * 0.3] }),
    P(cone(0.14, 0.45, 3), '#ffd23a', { x: -2.45, y: 0.42, rz: 0.9 }, { mexe: [0, 0, 0.42] }),
    // chapéu de capitão
    P(cilindro(0.25, 0.27, 0.06, 8), '#d93a3a', { x: -0.05, y: 0.6, sz: 1.25 }),
    P(cupula(0.17, 7, 3), '#d93a3a', { x: -0.05, y: 0.62 }),
  ];
  for (const s of lados) {
    p.push(olho(0.68, 0.55, s * 0.3, 0.25, s, { branco: '#fff2a0', sobrancelha: '#f4e6c8' }));
    p.push(P(cone(0.14, 0.55, 4), '#4b3f96', { x: 1.15, y: 0.25, z: s * 0.25, rz: -1.55, ry: -s * 0.25 }));
    for (const [x, z, r] of [[-0.2, 0.55, 0.15], [-0.15, 1.05, 0.11], [0.28, 0.72, 0.09], [-0.55, 0.3, 0.09]]) {
      p.push(P(bola(r), '#8af4ff', { x, y: 0.55 - z * 0.2, z: s * z, sy: 0.3 }, { brilho: 0.35, mexe: bate(0, 0, z) }));
    }
  }
  return unir(p).scale(1.05, 1.05, 1.05);
}
// o que se vê dela por baixo d'água
export function vultoArraia() {
  const volta = [...ASA, [-2.4, 0.04], [-2.4, -0.04], ...ASA.slice(1).reverse().map(([x, z]) => [x, -z])];
  return new THREE.ShapeGeometry(new THREE.Shape(volta.map(([x, z]) => new THREE.Vector2(x, z)))).rotateX(-Math.PI / 2);
}

function esqueleto(x, y, z, s = 1) {
  const OSSO = '#f4fff0';
  const p = [
    em(caveira({ ossos: false, brilho: 0.5 }), { y: 0.82 }),
    P(caixa(0.12, 0.5, 0.1), OSSO, { y: 0.35 }, { brilho: 0.4 }),
    ...[0.26, 0.44].map((h) => P(caixa(0.16, 0.07, 0.46), OSSO, { y: h }, { brilho: 0.4 })),
    ...lados.map((l) => P(caixa(0.09, 0.45, 0.09), OSSO, { x: 0.08, y: 0.42, z: l * 0.33, rx: -l * 0.8, rz: 0.7 }, { brilho: 0.4, mexe: [0.08, 0.06, 0] })),
    P(cupula(0.34, 6, 2), '#1c3a3a', { y: 1.05, sy: 0.8 }),
  ];
  return em(p, { x, y, z, s });
}
// pano rasgado, atravessado no mastro e inclinado para a câmera ler de cima
function farrapo(x, y, alt, larg) {
  const dentes = [-0.5, -0.3, -0.12, 0.08, 0.26, 0.5];
  const v = [];
  for (let k = 0; k + 1 < dentes.length; k++) {
    const a = dentes[k] * larg, b = dentes[k + 1] * larg;
    const pa = k % 2 ? -alt / 2 : -alt / 4, pb = k % 2 ? -alt / 4 : -alt / 2;
    v.push(0, alt / 2, a, 0, pa, a, 0, alt / 2, b, 0, alt / 2, b, 0, pa, a, 0, pb, b);
  }
  return [
    P(triangulos(v, true), '#1d5f52', { x, y, rz: 0.55 }, { brilho: 0.15, mexe: (px, py) => [Math.max(0, y + 0.3 - py) * 0.2, 0, 0] }),
    P(cilindro(0.06, 0.06, larg * 1.1, 4), '#2c7a63', { x: x - Math.sin(0.55) * alt / 2, y: y + Math.cos(0.55) * alt / 2, rx: Math.PI / 2 }),
  ];
}

function fantasma() {
  const CASCO = '#14805f';
  const p = [
    casco([[1.6, 0], [1.0, 0.66], [-0.2, 0.82], [-1.0, 0.7], [-1.25, 0]], 0.62, -0.1, CASCO, '#46d99c'),
    P(caixa(0.55, 0.42, 1.1), CASCO, { x: -0.92, y: 0.72 }, { brilho: 0.15 }),
    P(cilindro(0.08, 0.1, 2.3, 5), '#2c7a63', { x: -0.05, y: 1.5 }),
    farrapo(0.08, 1.95, 1.05, 1.5),
    em(caveira({ brilho: 0.8 }), { x: 0.17, y: 1.98, rz: 0.55, s: 0.7 }),
    esqueleto(0.68, 0.45, 0.02, 1),
    esqueleto(-0.92, 0.9, 0.28, 0.9),
    // canhões e lanternas
    ...lados.map((s) => P(cilindro(0.13, 0.18, 0.7, 6), '#0f3a34', { x: 0.1, y: 0.62, z: s * 0.82, rx: s * 1.45 })),
    ...lados.map((s) => P(bola(0.17, 1), '#eaffb0', { x: -1.15, y: 1.15, z: s * 0.52 }, { brilho: 1 })),
    P(bola(0.2, 1), '#eaffb0', { x: 1.62, y: 0.68 }, { brilho: 1 }),
  ];
  for (const s of lados) {
    p.push(olho(1.0, 0.56, s * 0.42, 0.23, s, { branco: '#eaffb0', brilho: 0.9 }));
    for (const x of [0.75, 0.15, -0.5]) p.push(P(bola(0.13), '#063d30', { x, y: 0.3, z: s * (0.82 - Math.max(0, x) * 0.2), sz: 0.4 }));
  }
  return unir(p);
}

const salto = (i) => Math.sin(Math.PI * i.salto);

export const NOVOS = {
  espada: {
    criar: espada, ritmo: 12, alto: 1.8, sombra: [1.9, 0.7], max: 48,
    pose(i, t, p) {
      if (i.acao === 'estocada') { p.y += 0.25; p.bate = Math.sin(t * 38); p.rola = Math.sin(t * 24) * 0.08; }
      else if (i.acao === 'mirando') { p.bate = Math.sin(t * 24) * 0.6; p.arfa = 0.04; }
      else if (i.acao === 'tonto') { p.rola = Math.sin(t * 7) * 0.55; p.arfa = -0.15; p.bate = 0.2; }
    },
  },
  baiacu: {
    criar: baiacu, ritmo: 4, alto: 1.9, sombra: [1.15, 1.15], max: 48,
    // o `mexe` dele são os espinhos: 0 recolhidos, 1 para fora
    pose(i, t, p) {
      p.bate = i.acao === 'inchado' ? 1 + Math.sin(t * 12 + i.id) * 0.05 : i.acao === 'inchando' ? i.aviso : Math.sin(t * 4 + i.id) * 0.06;
      if (i.acao === 'inchado') { p.y += i.raio * 0.2; p.rola = Math.sin(t * 5 + i.id) * 0.1; }
    },
  },
  enguia: { criar: enguia, ritmo: 10, alto: 1.5, sombra: [1.7, 0.8], pulo: 0.02, ginga: 0.02, max: 48 },
  polvinho: {
    criar: polvinho, ritmo: 5, alto: 2.1, sombra: [1.3, 1.3], pulsa: 0.07, max: 32,
    pose(i, t, p) {
      if (i.acao === 'jato') { p.arfa = -0.55; p.bate = 0; p.sy *= 0.85; p.y += 0.2; }
      else if (i.acao === 'cuspindo') { p.arfa = i.aviso * 0.4; p.lado *= 1 + i.aviso * 0.12; }
    },
  },
  arraia: {
    criar: arraia, ritmo: 4.5, alto: 1.4, sombra: [1.3, 1.6], max: 32, linha: 0.06,
    pose(i, t, p) {
      if (i.acao === 'planando') p.esconde = 'vulto';
      else if (i.acao === 'salto') { p.y += salto(i) * 5.5; p.arfa = Math.cos(Math.PI * i.salto) * 0.6; p.bate = Math.sin(t * 14 + i.id); }
      else p.bate = Math.sin(t * 3 + i.id) * 0.4;
    },
  },
  fantasma: {
    criar: fantasma, ritmo: 3, alto: 3.2, sombra: [1.6, 1.0], navio: true, barra: true, opacidade: 0.86, max: 32,
    pose(i, t, p) {
      if (i.intangivel) p.esconde = 'some';
      p.y += 0.12 + Math.sin(t * 2.3 + i.id) * 0.12;
      // sobe do fundo enquanto começa a mirar
      if (i.acao === 'mirando') p.sy *= Math.min(1, 0.25 + i.aviso * 2.5);
    },
  },
};

export function estrelaTonta() {
  return unir([0, 1, 2].map((k) => P(new THREE.OctahedronGeometry(0.26), '#ffe14a', { x: Math.cos(k * 2.09) * 0.75, z: Math.sin(k * 2.09) * 0.75, sy: 0.6 }, { brilho: 0.8 })));
}
