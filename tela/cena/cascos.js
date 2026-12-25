// Os cinco cascos, modelados em código, na escala do estágio 1 (frente +x, linha d'água em y = 0).
import { THREE, peca, pintar } from './base.js';

const { BoxGeometry: Caixa, CylinderGeometry: Cil, ConeGeometry: Cone, IcosahedronGeometry: Bola, TorusGeometry: Aro, TubeGeometry: Tubo, CatmullRomCurve3: Curva, Vector3 } = THREE;

export const caixa = (l, a, p, cor, t) => peca(new Caixa(l, a, p), cor, t);
export const cil = (r1, r2, a, cor, t, lados = 8) => peca(new Cil(r1, r2, a, lados), cor, t);
export const cone = (r, a, cor, t, lados = 7) => peca(new Cone(r, a, lados), cor, t);
export const bola = (r, cor, t, detalhe = 0) => peca(new Bola(r, detalhe), cor, t);
export const aro = (r, g, cor, t, lados = 12) => peca(new Aro(r, g, 5, lados), cor, t);
export const tubo = (pontos, raio, cor, partes = 16) => peca(new Tubo(new Curva(pontos.map((p) => new Vector3(...p))), partes, raio, 5), cor);

const MADEIRA = '#7a4a2b';
const ESCURO = '#3d2638';
const OURO = '#ffc933';

// planta do casco (s de -1 na popa a 1 na proa), seção e tosamento de cada navio
const FORMAS = {
  andorinha: { popa: 0.5, meio: -0.2, bico: 1.5, base: 0.5, sobeProa: 0.6, sobePopa: 0.2, borda: 0.2 },
  viralata: { popa: 0.7, meio: -0.05, bico: 2, base: 0.6, sobeProa: 0.45, sobePopa: 0.3, borda: 0.28 },
  touro: { popa: 0.82, meio: -0.05, bico: 2.3, base: 0.72, sobeProa: 0.4, sobePopa: 0.25, borda: 0.3, barriga: 1.12 },
  lanterna: { popa: 0.72, meio: 0, bico: 2.6, base: 0.55, sobeProa: 0.6, sobePopa: 0.75, borda: 0.24 },
  cascudo: { popa: 0.78, meio: 0.1, bico: 4, base: 0.55, sobeProa: 0.05, sobePopa: 0.05, borda: 0.26, bicoMin: 0.4 },
};

export function malha(lista, a, b, c, d, cor) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
  g.computeVertexNormals();
  lista.push(pintar(g, cor));
}

export function medidas(navio, f = FORMAS[navio.id] ?? FORMAS.viralata) {
  const meio = navio.comprimento / 2;
  const largo = (navio.largura / 2) * 1.06;
  const planta = (s) => {
    if (s > f.meio) return Math.max(f.bicoMin ?? 0.03, (1 - ((s - f.meio) / (1 - f.meio)) ** f.bico) ** 0.8 || 0);
    return f.popa + (1 - f.popa) * Math.sqrt(Math.max(0, 1 - ((f.meio - s) / (1 + f.meio)) ** 2));
  };
  const conves = (s) => f.base + f.sobeProa * Math.max(0, s) ** 3 + f.sobePopa * Math.max(0, -s) ** 3;
  return { f, meio, largo, planta, conves };
}

export function casco(solido, navio, cores, m = medidas(navio)) {
  const { f, meio, largo, planta, conves } = m;
  const barriga = f.barriga ?? 1;
  const N = 18;
  // [fração da largura, altura] do fundo até a borda
  const secao = (s) => {
    const h = conves(s);
    return [[0, -0.75], [0.62, -0.55], [0.94 * barriga, -0.12], [1.02 * barriga, 0.12], [1.04 * barriga, 0.27], [1.01 * barriga, h - 0.06], [1, h + f.borda]];
  };
  const faixas = [cores.fundo, cores.fundo, cores.faixa, cores.casco, cores.casco, cores.borda];
  const ponto = (s, j, lado) => {
    const [z, y] = secao(s)[j];
    const recuo = s > 0 ? 1 - Math.max(0, 0.6 - y) * 0.16 * s : 1 - Math.max(0, 0.6 - y) * 0.08 * -s;
    return [s * meio * recuo, y, lado * z * planta(s) * largo];
  };
  for (let i = 0; i < N; i++) {
    const a = -1 + (2 * i) / N;
    const b = -1 + (2 * (i + 1)) / N;
    for (const lado of [1, -1]) {
      for (let j = 0; j < 6; j++) {
        const q = [ponto(a, j, lado), ponto(b, j, lado), ponto(b, j + 1, lado), ponto(a, j + 1, lado)];
        if (lado < 0) q.reverse();
        malha(solido, ...q, faixas[j]);
      }
      // parede de dentro da amurada
      const q = [[a * meio, conves(a), lado * planta(a) * largo * 0.9], [a * meio, conves(a) + f.borda, lado * planta(a) * largo * 0.98], [b * meio, conves(b) + f.borda, lado * planta(b) * largo * 0.98], [b * meio, conves(b), lado * planta(b) * largo * 0.9]];
      if (lado < 0) q.reverse();
      malha(solido, ...q, cores.dentro);
    }
    // tábuas do convés
    const tabuas = 5;
    for (let k = 0; k < tabuas; k++) {
      const u = (-1 + (2 * k) / tabuas) * largo * 0.97;
      const v = (-1 + (2 * (k + 1)) / tabuas) * largo * 0.97;
      malha(solido, [a * meio, conves(a), u * planta(a)], [a * meio, conves(a), v * planta(a)], [b * meio, conves(b), v * planta(b)], [b * meio, conves(b), u * planta(b)], k % 2 ? cores.tabua2 : cores.tabua);
    }
  }
  // espelho de popa e fecho da proa
  for (const [s, inverte] of [[-1, false], [1, true]]) {
    for (let j = 0; j < 6; j++) {
      const q = [ponto(s, j, -1), ponto(s, j, 1), ponto(s, j + 1, 1), ponto(s, j + 1, -1)];
      if (inverte) q.reverse();
      malha(solido, ...q, faixas[j]);
    }
  }
  // corrimão gordinho
  for (const lado of [1, -1]) {
    const pts = [];
    for (let i = 0; i <= 10; i++) { const s = -1 + i / 5; pts.push([s * meio, conves(s) + f.borda, lado * planta(s) * largo]); }
    solido.push(tubo(pts, 0.085, cores.corrimao, 22));
  }
  solido.push(cil(0.085, 0.085, planta(-1) * largo * 2, cores.corrimao, { x: -meio, y: conves(-1) + f.borda, rx: Math.PI / 2 }, 6));
}

// ---------- pano: velas e bandeiras numa malha só, com o sopro por vértice ----------
export function tecido(pano, nu, nv, ponto, cor, sopro, onda) {
  const pos = [];
  const cores = [];
  const vento = [];
  const ondas = [];
  const c = new THREE.Color();
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      c.set(cor((i + 0.5) / nu, (j + 0.5) / nv, i, j));
      for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
        const u = (i + a) / nu;
        const v = (j + b) / nv;
        pos.push(...ponto(u, v));
        cores.push(c.r, c.g, c.b);
        vento.push(...sopro(u, v));
        ondas.push(onda ? onda(u) : 0);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cores, 3));
  g.setAttribute('sopro', new THREE.Float32BufferAttribute(vento, 3));
  g.setAttribute('onda', new THREE.Float32BufferAttribute(ondas, 1));
  g.computeVertexNormals();
  pano.push(g);
}

export const tom = (cor, k) => `#${new THREE.Color(cor).multiplyScalar(k).getHexString()}`;

// vela redonda (atravessada), com as duas vergas
// emblemas das velas, em (p, q) de -1 a 1 no meio do pano
const disco = (p, q, x, y, r) => Math.hypot(p - x, q - y) < r;
const EMBLEMAS = {
  pata: (p, q) => disco(p, q * 1.15, 0, -0.32, 0.42) || disco(p, q, -0.5, 0.18, 0.2) || disco(p, q, -0.18, 0.48, 0.21) || disco(p, q, 0.18, 0.48, 0.21) || disco(p, q, 0.5, 0.18, 0.2),
  touro: (p, q) => (Math.abs(p) < 0.34 - Math.max(0, -q) * 0.22 && q < 0.22 && q > -0.62) || (disco(p, q, 0, 0.46, 0.72) && !disco(p, q, 0, 0.78, 0.68) && q > -0.05),
  escudo: (p, q) => Math.abs(p) < (q > 0 ? 0.55 : 0.55 + q * 0.7) && q < 0.6 && q > -0.75 && !(Math.abs(p) < 0.12 || Math.abs(q - 0.08) < 0.13),
};
export function velaRedonda(o, x, y0, y1, larg, cor, listra, emblema, tinta = '#3d2638') {
  const bojo = (u, v) => Math.sin(Math.PI * u) * Math.sin(Math.PI * (0.1 + v * 0.8));
  const desenho = typeof emblema === 'function' ? emblema : EMBLEMAS[emblema];
  const nu = desenho ? 16 : 8;
  const nv = desenho ? 12 : 6;
  tecido(o.pano, nu, nv, (u, v) => [x + 0.16 + bojo(u, v) * 0.34, y0 + (y1 - y0) * v + Math.sin(Math.PI * u) * 0.12 * (1 - v), (u - 0.5) * larg * (1 - v * 0.16)],
    (u, v, i, j) => {
      if (i === 0 || i === nu - 1 || j === 0 || j === nv - 1) return o.ouro ? OURO : tom(listra ?? cor, 0.72);
      if (desenho?.((u - 0.5) * 3.1, (v - 0.5) * 2.5)) return tinta;
      return listra && (desenho ? i === 2 || i === nu - 3 : i === 2 || i === 5) ? listra : cor;
    }, (u, v) => [bojo(u, v) * 0.3, 0, 0]);
  o.solido.push(cil(0.06, 0.06, larg * 1.06, MADEIRA, { x: x + 0.12, y: y0, rx: Math.PI / 2 }, 6), cil(0.06, 0.06, larg * 0.92, MADEIRA, { x: x + 0.12, y: y1, rx: Math.PI / 2 }, 6));
}

// vela latina: triângulo entre o mastro e a retranca, aberta para um bordo
export function velaTriangular(o, x, y0, y1, comp, giro, cor, listra) {
  const dx = -Math.cos(giro);
  const dz = Math.sin(giro);
  const bojo = (u, v) => Math.sin(Math.PI * u) * Math.sin(Math.PI * (0.08 + v * 0.8));
  const nu = listra ? 14 : 8;
  const ave = (u, v) => {
    const p = (u - 0.4) * 3.4, q = (v - 0.52) * 4.4;
    return Math.abs(q - Math.abs(p) * 0.75 + 0.15) < 0.34 * (1.15 - Math.abs(p)) || (Math.abs(p) < 0.17 && q < 0.2 && q > -0.62 - Math.abs(p));
  };
  tecido(o.pano, nu, nu, (u, v) => {
    const r = u * comp * (1 - v * 0.96);
    const b = bojo(u, v) * 0.45;
    return [x + dx * r + dz * b, y0 + (y1 - y0) * v, dz * r - dx * b];
  }, (u, v, i, j) => (i === nu - 1 || j === 0 ? (o.ouro ? OURO : tom(cor, 0.72)) : listra && ave(u, v) ? '#2d4f9e' : listra && v > 0.14 && v < 0.29 ? listra : cor), (u, v) => [dz * bojo(u, v) * 0.25, 0, -dx * bojo(u, v) * 0.25]);
  o.solido.push(tubo([[x, y0 - 0.04, 0], [x + dx * comp * 1.03, y0 - 0.04, dz * comp * 1.03]], 0.065, MADEIRA, 1));
}

// vela de junco: leque com talas, a beirada de trás em gomos
function velaLeque(o, x, y0, alt, comp, giro, cor) {
  const dx = -Math.cos(giro);
  const dz = Math.sin(giro);
  const lugar = (u, v) => {
    const gomo = Math.abs(Math.sin(v * Math.PI * 4));
    const atras = comp * (0.75 + 0.35 * Math.sin(Math.PI * (0.15 + v * 0.7)) + gomo * 0.12);
    const r = -0.35 * (1 - v * 0.5) + u * atras * (1 - Math.max(0, v - 0.75) * 1.6);
    const b = Math.sin(Math.PI * u) * 0.22 + 0.07;
    return [x + dx * r + dz * b, y0 + alt * v * (1 + u * 0.12) + u * u * 0.3 * v, dz * r - dx * b];
  };
  const lua = (u, v) => disco((u - 0.48) * 2.6, (v - 0.5) * 3.2, 0, 0, 0.82) && !disco((u - 0.48) * 2.6, (v - 0.5) * 3.2, 0.38, 0.28, 0.66);
  tecido(o.pano, 12, 16, lugar, (u, v, i, j) => (i >= 10 ? (o.ouro ? OURO : '#4a2350') : lua(u, v) ? '#fff6dc' : j % 4 === 0 ? '#b8402a' : Math.floor(j / 4) % 2 ? '#ffe08a' : cor), (u) => [dz * Math.sin(Math.PI * u) * 0.2, 0, -dx * Math.sin(Math.PI * u) * 0.2]);
  for (let k = 0; k <= 4; k++) {
    const v = k / 4;
    o.solido.push(tubo([lugar(0, v), lugar(0.5, v), lugar(1, v)], 0.04, ESCURO, 6));
  }
}

export function bandeira(o, x, y, comp, alt, cor, emblema) {
  tecido(o.pano, 8, 3, (u, v) => [x - u * comp, y + (v - 0.5) * alt * (1 - u * 0.25), 0],
    (u, v, i, j) => (emblema && j === 1 && i > 1 && i < 5 ? emblema : cor), () => [0, 0, 0], (u) => u);
}
export function flamula(o, x, y, comp, cor) {
  tecido(o.pano, 8, 1, (u, v) => [x - u * comp, y + (v - 0.5) * 0.28 * (1 - u), 0], () => cor, () => [0, 0, 0], (u) => u * 1.2);
}

export function mastro(o, x, pe, topo, grosso = 0.13, cor = MADEIRA) {
  o.solido.push(cil(grosso * 0.7, grosso, topo - pe, cor, { x, y: (pe + topo) / 2 }, 7));
  o.solido.push(cil(grosso * 1.5, grosso * 1.7, 0.16, ESCURO, { x, y: pe + 0.08 }, 8));
}

// lanterna de gancho: quem a desenha e balança é o navio.js
export function pendurada(o, x, y, z, cor = '#ffcf4a', r = 0.16, pe) {
  o.pendentes.push({ x, y: y + r * 1.9, z, r, cor });
  if (pe !== undefined) o.solido.push(cil(0.035, 0.045, y + r * 2 - pe, ESCURO, { x, y: (pe + y + r * 2) / 2, z }, 5));
  else o.solido.push(caixa(0.3, 0.05, 0.05, ESCURO, { x: x + 0.13, y: y + r * 1.95, z }));
}

// cordame: sem contorno e sem sombra, para ficar fino
const corda = (o, a, b, cor = '#4a3022') => o.luz.push(tubo([a, b], 0.018, cor, 1));
export function estais(o, x, topo, m) {
  const { meio, conves, largo, planta, f } = m;
  const alto = topo - 0.18;
  corda(o, [x, alto, 0], [meio * 0.97, conves(1) + f.borda, 0]);
  for (const l of [1, -1]) {
    for (const d of [-0.5, 0]) {
      const s = (x + d) / meio;
      corda(o, [x, alto, 0], [s * meio, conves(s) + f.borda, l * planta(s) * largo]);
    }
    // degraus da enxárcia
    const s = (x - 0.25) / meio;
    const chao = conves(s) + f.borda;
    for (const k of [0.25, 0.5]) {
      const z = l * planta(s) * largo * (1 - k);
      corda(o, [x - 0.5 * (1 - k), chao + (alto - chao) * k, z], [x, chao + (alto - chao) * k, z]);
    }
  }
}

// castelo de popa: uma varanda por fora do espelho, sem tomar lugar no convés
function galeria(o, navio, m, est) {
  const { meio, conves, largo, planta, f } = m;
  const w = planta(-1) * largo * 2;
  const topo = conves(-1) + f.borda;
  const x = -meio - 0.17;
  o.solido.push(caixa(0.34, 0.42, w * 0.88, navio.cor, { x, y: topo - 0.25 }), caixa(0.44, 0.08, w * 0.98, OURO, { x: x - 0.02, y: topo - 0.01 }), caixa(0.3, 0.09, w * 0.7, ESCURO, { x: x + 0.02, y: topo - 0.5 }));
  for (let k = -1; k <= 1; k++) o.luz.push(caixa(0.05, 0.22, w * 0.18, '#ffe98a', { x: x - 0.18, y: topo - 0.24, z: k * w * 0.26 }));
  if (est < 3) return;
  o.solido.push(caixa(0.26, 0.34, w * 0.66, navio.cor, { x: x - 0.04, y: topo + 0.2 }), caixa(0.36, 0.08, w * 0.76, OURO, { x: x - 0.05, y: topo + 0.4 }), bola(0.15, OURO, { x: x - 0.06, y: topo + 0.55 }, 0));
  for (const k of [-1, 1]) {
    o.luz.push(caixa(0.05, 0.18, w * 0.17, '#ffe98a', { x: x - 0.18, y: topo + 0.2, z: k * w * 0.17 }));
    o.solido.push(cone(0.11, 0.42, OURO, { x: x - 0.05, y: topo + 0.62, z: k * w * 0.36 }, 5), cil(0.05, 0.08, 0.66, OURO, { x: x - 0.14, y: topo - 0.14, z: k * w * 0.47 }, 6));
  }
}

export function olho(o, x, y, z, lado) {
  o.solido.push(bola(0.17, '#ffffff', { x, y, z, sz: 0.55 }, 1), bola(0.09, ESCURO, { x: x + 0.05, y, z: z + lado * 0.09 }, 0));
}

export function barrilete(o, x, y, z) {
  o.solido.push(cil(0.2, 0.2, 0.42, '#b5763c', { x, y: y + 0.21, z }, 8), aro(0.2, 0.025, ESCURO, { x, y: y + 0.1, z, rx: Math.PI / 2 }, 8), aro(0.2, 0.025, ESCURO, { x, y: y + 0.32, z, rx: Math.PI / 2 }, 8));
}

// bandeira de caveira num pau na popa: fora dos encaixes e igual nos cinco cascos
function jolly(o, m) {
  const { meio, conves, largo, planta } = m;
  const x = -meio * 0.97;
  const z = planta(-1) * largo * 0.6;
  const base = conves(-1);
  const comp = 1.45, alt = 0.95;
  const topo = base + 2.45;
  o.solido.push(cil(0.045, 0.065, topo - base, MADEIRA, { x, y: (base + topo) / 2, z }, 6), bola(0.1, OURO, { x, y: topo + 0.06, z }, 0));
  const desenho = (u, v) => {
    const px = (u - 0.47) * comp, py = (v - 0.5) * alt;
    const olhos = Math.hypot(Math.abs(px) - 0.1, py - 0.11) < 0.075 || Math.hypot(px, py - 0.02) < 0.04;
    const cranio = Math.hypot(px, (py - 0.1) * 1.1) < 0.24 || (Math.abs(px) < 0.13 && py > -0.19 && py < 0);
    const osso = py < -0.08 && Math.abs(px) < 0.44 && Math.abs(Math.abs(py + 0.27) - Math.abs(px) * 0.34) < 0.052;
    return cranio ? (olhos ? '#1b1430' : '#fff6dc') : osso ? '#fff6dc' : '#241d30';
  };
  tecido(o.pano, 22, 16, (u, v) => [x - u * comp, topo - alt + v * alt * (1 - u * 0.08), z], desenho, () => [0, 0, 0], (u) => u * 0.6);
}

// o capitãozinho atrás do leme, com o baú ao lado
export function capitaozinho(o, x, y, z) {
  const antes = o.solido.length;
  const casaca = '#c22f3a';
  o.solido.push(
    cil(0.09, 0.09, 0.24, ESCURO, { x, y: y + 0.12, z: z - 0.1 }, 6), cil(0.09, 0.09, 0.24, ESCURO, { x, y: y + 0.12, z: z + 0.1 }, 6),
    cil(0.17, 0.29, 0.45, casaca, { x, y: y + 0.45, z }, 8), aro(0.22, 0.035, OURO, { x, y: y + 0.4, z, rx: Math.PI / 2 }, 10),
    bola(0.26, '#f0bc92', { x: x + 0.03, y: y + 0.87, z }, 1), bola(0.19, '#3a2418', { x: x + 0.14, y: y + 0.72, z, sy: 1.15, sx: 0.8 }, 1),
    bola(0.05, ESCURO, { x: x + 0.27, y: y + 0.92, z: z + 0.1 }), bola(0.085, ESCURO, { x: x + 0.25, y: y + 0.92, z: z - 0.11 }),
    cil(0.33, 0.36, 0.06, ESCURO, { x: x - 0.07, y: y + 1.1, z, sx: 0.8, sz: 1.3 }, 10), cil(0.17, 0.24, 0.26, casaca, { x: x - 0.07, y: y + 1.24, z }, 8),
    cil(0.25, 0.25, 0.06, OURO, { x: x - 0.07, y: y + 1.15, z }, 8), bola(0.07, '#fff6dc', { x: x + 0.15, y: y + 1.25, z }),
    cone(0.09, 0.55, '#ff5a4a', { x: x - 0.32, y: y + 1.34, z: z + 0.2, rz: 0.9, sz: 0.4 }, 4),
    cil(0.055, 0.055, 0.36, casaca, { x: x + 0.14, y: y + 0.54, z: z + 0.3, rx: -0.5, rz: 1.0 }, 5),
    cil(0.055, 0.055, 0.36, casaca, { x: x + 0.14, y: y + 0.54, z: z - 0.3, rx: 0.5, rz: 1.0 }, 5),
    aro(0.1, 0.03, '#e8eef4', { x: x + 0.34, y: y + 0.45, z: z - 0.4, ry: 0.5 }, 8),
    // leme
    aro(0.23, 0.035, MADEIRA, { x: x + 0.42, y: y + 0.5, z, ry: Math.PI / 2 }, 10), cil(0.05, 0.07, 0.45, MADEIRA, { x: x + 0.45, y: y + 0.22, z }, 6),
  );
  for (let k = 0; k < 3; k++) o.solido.push(caixa(0.04, 0.62, 0.045, MADEIRA, { x: x + 0.42, y: y + 0.5, z, rx: (k * Math.PI) / 3 }));
  // um pouco maior, sem tirar os pés do lugar
  for (const g of o.solido.slice(antes)) g.translate(-x, -y, -z).scale(1.15, 1.15, 1.15).translate(x, y, z);
}

export function bau(o, x, y, z) {
  o.solido.push(caixa(0.3, 0.2, 0.44, '#8a5530', { x, y: y + 0.1, z }), caixa(0.32, 0.21, 0.07, OURO, { x, y: y + 0.1, z }),
    caixa(0.1, 0.26, 0.44, '#8a5530', { x: x - 0.2, y: y + 0.3, z, rz: 0.3 }));
  for (const [dx, dz] of [[0, -0.12], [0.05, 0.03], [-0.04, 0.12], [0.02, -0.02]]) o.luz.push(bola(0.075, '#ffd94a', { x: x + dx, y: y + 0.22, z: z + dz }));
}

// onde fica o capitão em cada casco, em fração de meio-comprimento e meia-largura, longe dos encaixes
const CAPITAO = {
  andorinha: { x: -0.5, z: 0.3 },
  viralata: { x: -0.62, z: -0.4 },
  touro: { x: -0.62, z: 0.42, castelo: true },
  lanterna: { x: -0.56, z: 0.38 },
  cascudo: { x: -0.2, z: 0, sobe: 0.66 },
};

// ---------- os navios ----------
const DESENHOS = {
  andorinha(o, navio, est, m) {
    const { meio, conves, largo, planta } = m;
    // gurupés e cabeça de andorinha
    o.solido.push(tubo([[meio * 0.8, conves(0.8), 0], [meio + 0.75, conves(1) + 0.55, 0]], 0.08, MADEIRA, 1));
    o.solido.push(bola(0.27, '#2d4f9e', { x: meio + 0.08, y: conves(1) + 0.05, sx: 1.25 }, 1), bola(0.17, '#fff3d6', { x: meio + 0.2, y: conves(1) - 0.08 }, 1),
      cone(0.1, 0.32, OURO, { x: meio + 0.48, y: conves(1) + 0.03, rz: -Math.PI / 2 }, 5));
    for (const l of [1, -1]) {
      olho(o, meio + 0.18, conves(1) + 0.15, l * 0.2, l);
      o.solido.push(cone(0.16, 1.1, '#2d4f9e', { x: meio - 0.45, y: conves(0.8) - 0.08, z: l * planta(0.75) * largo * 1.05, rz: Math.PI / 2 + 0.2, ry: -l * 0.35, sz: 0.35 }, 4));
    }
    const x = meio * 0.1;
    mastro(o, x, conves(0), 3.45);
    velaTriangular(o, x - 0.08, 1.15, 3.1, meio * 0.95, 0.42, navio.vela, navio.cor);
    estais(o, x, 3.45, m);
    // bujarrona
    tecido(o.pano, 6, 6, (u, v) => [x + 0.12 + (meio + 0.6 - x) * u * (1 - v), conves(1) + 0.55 + (3.0 - conves(1) - 0.55) * v - u * (1 - v) * 0.02 + (1 - u) * (1 - v) * -0.25, -Math.sin(Math.PI * u) * (1 - v) * 0.3],
      (u, v, i, j) => (j === 0 ? tom(navio.vela, 0.72) : navio.vela), (u, v) => [0, 0, -Math.sin(Math.PI * u) * (1 - v) * 0.2]);
    bandeira(o, x, 3.75, 0.8, 0.42, navio.cor, '#ffffff');
    if (est >= 2) {
      flamula(o, meio + 0.75, conves(1) + 0.75, 0.6, OURO);
      for (const l of [1, -1]) o.solido.push(cone(0.13, 0.75, OURO, { x: meio - 0.2, y: conves(0.9) + 0.02, z: l * planta(0.85) * largo, rz: Math.PI / 2 + 0.35, ry: -l * 0.45, sz: 0.35 }, 4));
    }
    if (est >= 3) {
      const x2 = -meio * 0.35;
      mastro(o, x2, conves(-0.35), 2.7, 0.1);
      velaTriangular(o, x2 - 0.06, 1.3, 2.4, meio * 0.62, -0.5, navio.vela, OURO);
      flamula(o, x2, 2.95, 1.1, '#ffffff');
    }
    o.solido.push(caixa(0.5, 0.3, 0.14, MADEIRA, { x: -meio - 0.15, y: 0.1 }));
    barrilete(o, -meio * 0.55, conves(-0.55), largo * 0.4);
    return { mastro: { x, topo: 3.45 }, mastro2: { x: -meio * 0.35, topo: 2.7 } };
  },

  viralata(o, navio, est, m) {
    const { meio, conves, largo, planta } = m;
    o.solido.push(tubo([[meio * 0.8, conves(0.8), 0], [meio + 0.95, conves(1) + 0.65, 0]], 0.1, MADEIRA, 1));
    // carranca de cachorro
    const cy = conves(1) - 0.02;
    o.solido.push(bola(0.34, '#d99a52', { x: meio + 0.12, y: cy }, 1), bola(0.2, '#fff0d0', { x: meio + 0.42, y: cy - 0.08, sx: 1.2 }, 1),
      bola(0.09, ESCURO, { x: meio + 0.66, y: cy - 0.02 }), caixa(0.2, 0.06, 0.16, '#ff7a6b', { x: meio + 0.5, y: cy - 0.3, rz: -0.4 }));
    for (const l of [1, -1]) {
      olho(o, meio + 0.33, cy + 0.14, l * 0.22, l);
      o.solido.push(bola(0.17, '#8a5530', { x: meio - 0.02, y: cy + 0.08, z: l * 0.38, sy: 1.6, sz: 0.55, rx: l * -0.5 }, 1));
    }
    const x = meio * 0.1;
    const x2 = -meio * 0.42;
    mastro(o, x, conves(0), 3.6, 0.15);
    mastro(o, x2, conves(-0.4), 3.0, 0.13);
    const w = navio.largura;
    velaRedonda(o, x, 1.95, 2.95, w * 0.92, navio.vela, navio.cor, 'pata', '#8a5530');
    velaRedonda(o, x2, 1.75, 2.5, w * 0.8, navio.vela);
    estais(o, x, 3.6, m);
    estais(o, x2, 3.0, m);
    // coleira da carranca
    o.solido.push(aro(0.31, 0.06, '#d8503a', { x: meio - 0.06, y: cy - 0.03, ry: Math.PI / 2 }, 10), bola(0.09, OURO, { x: meio + 0.02, y: cy - 0.36 }, 0));
    if (est >= 2) {
      velaRedonda(o, x2, 2.6, 3.0, w * 0.55, navio.vela, navio.cor);
    }
    bandeira(o, x2, 3.35, 0.95, 0.55, ESCURO, '#ffffff');
    if (est >= 3) {
      velaRedonda(o, x, 3.05, 3.4, w * 0.62, navio.vela, OURO);
      flamula(o, meio + 0.95, conves(1) + 0.85, 0.8, OURO);
      flamula(o, x, 3.85, 1.3, navio.cor);
    }
    o.solido.push(caixa(0.55, 0.45, 0.14, MADEIRA, { x: -meio - 0.15, y: 0.12 }), caixa(0.5, 0.3, 0.5, '#b5763c', { x: -meio * 0.15, y: conves(0) + 0.15, z: -largo * 0.25, ry: 0.4 }));
    barrilete(o, meio * 0.45, conves(0.45), -largo * 0.3);
    barrilete(o, meio * 0.34, conves(0.34), -largo * 0.42);
    return { mastro: { x, topo: 3.6 } };
  },

  touro(o, navio, est, m) {
    const { meio, conves, largo, planta } = m;
    const ouro = est >= 2 ? OURO : '#e8a93a';
    // castelo de popa com janelas acesas
    const s0 = -0.55;
    const alto = 0.72;
    const y0 = conves(-0.8);
    const y1 = y0 + alto;
    for (let i = 0; i < 4; i++) {
      const a = -1.02 + (i * (s0 + 1.02)) / 4;
      const b = -1.02 + ((i + 1) * (s0 + 1.02)) / 4;
      const za = planta(a) * largo * 1.02;
      const zb = planta(b) * largo * 1.02;
      malha(o.solido, [a * meio, y0 - 0.1, za], [b * meio, y0 - 0.1, zb], [b * meio, y1, zb], [a * meio, y1, za], navio.cor);
      malha(o.solido, [a * meio, y1, -za], [b * meio, y1, -zb], [b * meio, y0 - 0.1, -zb], [a * meio, y0 - 0.1, -za], navio.cor);
      malha(o.solido, [a * meio, y1, -za], [a * meio, y1, za], [b * meio, y1, zb], [b * meio, y1, -zb], i % 2 ? '#d9a05b' : '#e6b06a');
      for (const l of [1, -1]) {
        const xm = ((a + b) / 2) * meio;
        const zm = (l * (za + zb)) / 2;
        o.solido.push(caixa(0.3, 0.38, 0.06, ouro, { x: xm, y: y0 + 0.34, z: zm }));
        o.luz.push(caixa(0.2, 0.27, 0.06, '#ffe98a', { x: xm, y: y0 + 0.34, z: zm + l * 0.025 }));
      }
    }
    const xp = -1.02 * meio;
    const zp = planta(-1) * largo;
    malha(o.solido, [xp, y0 - 0.1, -zp], [xp, y0 - 0.1, zp], [xp, y1, zp], [xp, y1, -zp], navio.cor);
    const xf = s0 * meio;
    const zf = planta(s0) * largo * 1.02;
    malha(o.solido, [xf, y0 - 0.1, zf], [xf, y0 - 0.1, -zf], [xf, y1, -zf], [xf, y1, zf], '#8c3526');
    o.solido.push(caixa(0.08, 0.5, 0.36, ESCURO, { x: xf + 0.02, y: y0 + 0.25 }));
    for (const z of [-0.6, 0, 0.6]) {
      o.solido.push(caixa(0.06, 0.4, 0.42, ouro, { x: xp - 0.02, y: y0 + 0.3, z: z * zp * 1.2 }));
      o.luz.push(caixa(0.06, 0.28, 0.3, '#ffe98a', { x: xp - 0.05, y: y0 + 0.3, z: z * zp * 1.2 }));
    }
    for (const l of [1, -1]) o.solido.push(tubo([[xf, y1 + 0.06, l * zf], [(xf + xp) / 2, y1 + 0.06, l * planta(-0.8) * largo * 1.02], [xp, y1 + 0.06, l * zp]], 0.085, ouro, 8));
    o.solido.push(cil(0.085, 0.085, zp * 2, ouro, { x: xp, y: y1 + 0.06, rx: Math.PI / 2 }, 6));
    for (const l of [1, -1]) pendurada(o, xp - 0.42, y1 + 0.2, l * zp * 0.9, '#ffcf4a', 0.21);
    // cintas e portinholas na barriga
    for (const l of [1, -1]) {
      for (const s of [-0.62, -0.35, -0.08, 0.19, 0.46]) {
        o.solido.push(caixa(0.3, 0.26, 0.09, ouro, { x: s * meio, y: 0.45, z: l * planta(s) * largo * 1.13 }), caixa(0.18, 0.15, 0.1, ESCURO, { x: s * meio, y: 0.45, z: l * planta(s) * largo * 1.15 }));
      }
    }
    // carranca de touro
    const cy = conves(1) - 0.12;
    o.solido.push(bola(0.42, '#6b3b2e', { x: meio + 0.05, y: cy, sx: 1.1 }, 1), bola(0.25, '#d9a58a', { x: meio + 0.42, y: cy - 0.14 }, 1));
    for (const l of [1, -1]) {
      olho(o, meio + 0.34, cy + 0.14, l * 0.28, l);
      o.solido.push(tubo([[meio, cy + 0.25, l * 0.3], [meio + 0.12, cy + 0.36, l * 0.75], [meio + 0.5, cy + 0.62, l * 0.82]], 0.1, ouro, 6), cone(0.1, 0.28, '#fff3d6', { x: meio + 0.6, y: cy + 0.72, z: l * 0.82, rz: -0.8 }, 5));
    }
    o.solido.push(aro(0.13, 0.04, OURO, { x: meio + 0.66, y: cy - 0.2, ry: Math.PI / 2 }, 9));
    const x = meio * 0.3;
    const x2 = -meio * 0.35;
    const w = navio.largura;
    mastro(o, x, conves(0.3), 3.9, 0.18);
    mastro(o, x2, conves(-0.35), 4.2, 0.19);
    velaRedonda(o, x, 2.1, 3.1, w * 0.9, navio.vela, navio.cor);
    velaRedonda(o, x2, 2.3, 3.4, w * 0.95, navio.vela, navio.cor, 'touro', '#5a2018');
    estais(o, x, 3.9, m);
    estais(o, x2, 4.2, m);
    bandeira(o, x2, 4.75, 1.15, 0.65, ESCURO, '#ffffff');
    o.solido.push(cil(0.05, 0.05, 0.6, MADEIRA, { x: x2, y: 4.65 }, 5));
    if (est >= 2) {
      velaRedonda(o, x, 3.2, 3.7, w * 0.65, navio.vela);
      velaRedonda(o, x2, 3.5, 4.0, w * 0.68, navio.vela);
      o.solido.push(tubo([[meio * 0.8, conves(0.8), 0], [meio + 1.2, conves(1) + 0.75, 0]], 0.1, MADEIRA, 1));
      flamula(o, meio + 1.2, conves(1) + 0.95, 0.8, navio.cor);
    }
    if (est >= 3) {
      flamula(o, x, 4.25, 1.6, OURO);
      bandeira(o, xp - 0.05, y1 + 1.05, 0.75, 0.45, navio.cor, OURO);
      o.solido.push(cil(0.04, 0.04, 1.3, MADEIRA, { x: xp - 0.02, y: y1 + 0.65 }, 5));
      for (const l of [1, -1]) o.solido.push(tubo([[-meio, 0.55, l * planta(-1) * largo * 1.12], [0, 0.3, l * largo * 1.19], [meio * 0.9, 0.75, l * planta(0.9) * largo * 1.12]], 0.06, OURO, 16));
    }
    barrilete(o, meio * 0.55, conves(0.55), largo * 0.2);
    return { mastro: { x, topo: 3.9 }, mastro2: { x: x2, topo: 4.2 }, popaY: y1 };
  },

  lanterna(o, navio, est, m) {
    const { meio, conves, largo, planta } = m;
    // olhos pintados e cabeça de dragãozinho na proa
    for (const l of [1, -1]) {
      olho(o, meio * 0.68, 0.45, l * planta(0.68) * largo * 1.05, l);
      o.solido.push(aro(0.22, 0.05, OURO, { x: meio * 0.68, y: 0.45, z: l * planta(0.68) * largo * 1.05, ry: l * 0.45 }, 10));
      o.solido.push(tubo([[meio * 0.9, conves(0.9) + 0.25, l * planta(0.9) * largo], [meio + 0.35, conves(1) + 0.55, l * 0.3], [meio + 0.25, conves(1) + 0.9, l * 0.45]], 0.09, OURO, 8));
    }
    o.solido.push(caixa(0.2, 0.5, planta(0.93) * largo * 2.4, '#c2405a', { x: meio * 0.97, y: conves(1) }), bola(0.17, OURO, { x: meio * 0.97 + 0.16, y: conves(1) }, 1));
    // cabine com telhado de pagode na popa
    const xc = -meio * 0.95;
    const yc = conves(-0.9);
    for (const l of [1, -1]) {
      o.solido.push(cil(0.06, 0.06, 0.75, '#c2405a', { x: xc, y: yc + 0.35, z: l * largo * 0.55 }, 6));
      pendurada(o, xc - 0.15, yc + 0.42, l * largo * 0.86, '#ff9d3c', 0.22);
    }
    o.solido.push(cone(0.6, 0.35, '#2f8f7a', { x: xc - 0.12, y: yc + 0.9, sz: largo * 1.25, sx: 0.65, ry: Math.PI / 4 }, 4), bola(0.11, OURO, { x: xc - 0.12, y: yc + 1.14 }, 0));
    const x = meio * 0.35;
    const x2 = -meio * 0.3;
    mastro(o, x, conves(0.35), 3.3);
    mastro(o, x2, conves(-0.3), 2.9);
    velaLeque(o, x - 0.02, 1.35, 1.7, meio * 0.5, 1.15, navio.vela);
    velaLeque(o, x2 - 0.02, 1.3, 1.4, meio * 0.5, 1.15, navio.vela);
    bandeira(o, x, 3.7, 0.75, 0.4, '#ffd23f', navio.cor);
    for (const l of [1, -1]) pendurada(o, meio * 0.55, conves(0.55) + 0.55, l * planta(0.55) * largo, '#ffcf4a', 0.15, conves(0.55));
    estais(o, x, 3.3, m);
    estais(o, x2, 2.9, m);
    // juba e bigodes do dragão
    for (const l of [1, -1]) o.solido.push(tubo([[meio * 0.97 + 0.12, conves(1) - 0.08, l * 0.12], [meio + 0.55, conves(1) - 0.2, l * 0.42], [meio + 0.5, conves(1) + 0.12, l * 0.68]], 0.035, OURO, 8), cone(0.13, 0.42, '#2f8f7a', { x: meio * 0.9, y: conves(1) + 0.34, z: l * 0.16, rz: 0.7 }, 4));
    if (est >= 2) {
      flamula(o, x2, 3.2, 1.2, OURO);
      for (const l of [1, -1]) for (const s of [-0.5, 0.05]) pendurada(o, s * meio, conves(s) + 0.53, l * planta(s) * largo, s < 0 ? '#ff9d3c' : '#ffe27a', 0.16, conves(s));
    }
    if (est >= 3) {
      mastro(o, 0, conves(0), 4.3, 0.15, '#c2405a');
      velaLeque(o, -0.02, 2.55, 1.35, meio * 0.45, -1.15, '#ff8a3d');
      flamula(o, 0, 4.7, 1.6, navio.cor);
      for (const l of [1, -1]) o.solido.push(tubo([[-meio, 0.6, l * planta(-1) * largo * 1.07], [0, 0.35, l * largo * 1.09], [meio * 0.85, 0.75, l * planta(0.85) * largo * 1.07]], 0.06, OURO, 14));
    }
    return { mastro: { x, topo: 3.3 }, mastro2: { x: x2, topo: 2.9 }, mastro3: { x: 0, topo: 4.3 } };
  },

  cascudo(o, navio, est, m) {
    const { meio, conves, largo, planta } = m;
    const ferro = '#9fb0c6';
    const latao = est >= 2 ? OURO : '#c9d6e6';
    // cintura blindada e rebites
    for (const l of [1, -1]) {
      for (let k = 0; k < 6; k++) {
        const s = -0.82 + k * 0.29;
        const z = l * planta(s) * largo * 1.05;
        o.solido.push(caixa(meio * 0.27, 0.42, 0.14, k % 2 ? '#46566e' : '#51627c', { x: s * meio, y: 0.3, z, ry: l * Math.atan2((planta(s - 0.14) - planta(s + 0.14)) * largo, meio * 0.28) }));
        for (const [dx, dy] of [[-0.25, 0.14], [0.25, 0.14], [-0.25, -0.14], [0.25, -0.14]]) o.solido.push(bola(0.055, latao, { x: s * meio + dx, y: 0.3 + dy, z: z + l * 0.08 }));
      }
      for (let k = 0; k < 9; k++) { const s = -0.9 + k * 0.22; o.solido.push(bola(0.075, latao, { x: s * meio, y: conves(s) + 0.34, z: l * planta(s) * largo })); }
    }
    // aríete de proa na linha d'água
    o.solido.push(cone(0.42, 1.3, ferro, { x: meio + 0.5, y: 0.08, rz: -Math.PI / 2, sz: 1.3 }, 6), caixa(0.25, 0.85, planta(1) * largo * 2.15, '#46566e', { x: meio - 0.02, y: 0.3 }));
    for (const l of [-0.6, 0, 0.6]) o.solido.push(bola(0.07, latao, { x: meio + 0.13, y: 0.55, z: l * planta(1) * largo * 1.3 }));
    // carranca de tartaruga de ferro
    const ty = conves(1) + 0.34;
    o.solido.push(bola(0.36, '#5f9c6c', { x: meio + 0.22, y: ty, sx: 1.2, sy: 0.85 }, 1), bola(0.34, '#46566e', { x: meio + 0.02, y: ty + 0.16, sx: 0.9, sy: 0.7, sz: 1.25 }, 1), bola(0.09, latao, { x: meio + 0.08, y: ty + 0.44 }, 0));
    for (const l of [1, -1]) olho(o, meio + 0.45, ty + 0.1, l * 0.23, l);
    // chaminés
    const chamine = (x, z, alt, r) => {
      const y = conves(0);
      o.solido.push(cil(r, r * 1.15, alt, '#2f3448', { x, y: y + alt / 2, z }, 10), cil(r * 1.25, r * 1.25, 0.2, '#d8503a', { x, y: y + alt * 0.72, z }, 10), cil(r * 1.22, r * 1.22, 0.16, latao, { x, y: y + alt, z }, 10), cil(r * 0.85, r * 0.85, 0.05, '#14101c', { x, y: y + alt + 0.085, z }, 10));
    };
    chamine(-meio * 0.42, 0, 1.55, 0.36);
    if (est >= 3) for (const l of [1, -1]) chamine(-meio * 0.62, l * largo * 0.42, 1.15, 0.2);
    // ponte de comando
    o.solido.push(caixa(0.5, 0.55, largo * 0.8, '#7e8fa8', { x: -meio * 0.18, y: conves(0) + 0.27 }), caixa(0.62, 0.12, largo * 0.9, '#46566e', { x: -meio * 0.18, y: conves(0) + 0.6 }));
    for (const z of [-0.45, 0, 0.45]) o.luz.push(cil(0.09, 0.09, 0.06, '#ffe98a', { x: -meio * 0.18 + 0.26, y: conves(0) + 0.33, z: z * largo * 0.6, rz: Math.PI / 2 }, 8));
    const x = meio * 0.1;
    mastro(o, x, conves(0), 3.2, 0.13, '#46566e');
    velaRedonda(o, x, 1.75, 2.65, navio.largura * 0.72, navio.vela, navio.cor, 'escudo', '#c0392b');
    estais(o, x, 3.2, m);
    bandeira(o, x, 3.55, 0.85, 0.5, '#d8503a', '#ffffff');
    if (est >= 2) {
      flamula(o, -meio * 0.42, conves(0) + 1.9, 0.9, latao);
    }
    if (est >= 3) {
      flamula(o, x, 3.9, 1.5, OURO);
      for (const l of [1, -1]) {
        o.solido.push(tubo([[-meio, 0.6, l * planta(-1) * largo * 1.12], [0, 0.6, l * largo * 1.14], [meio * 0.92, 0.65, l * planta(0.92) * largo * 1.12]], 0.07, OURO, 14));
        for (const s of [-0.5, 0.1, 0.65]) o.solido.push(cone(0.13, 0.42, latao, { x: s * meio, y: 0.3, z: l * (planta(s) * largo * 1.12 + 0.2), rx: l * Math.PI / 2 }, 5));
      }
    }
    return { mastro: { x, topo: 3.2 }, chamine: { x: -meio * 0.42, y: conves(0) + 1.7 } };
  },
};

const PALETAS = {
  andorinha: { faixa: '#fff3d6', borda: '#ffc933', corrimao: '#fff3d6', fundo: '#8a3f36' },
  viralata: { faixa: '#ffe9b8', borda: '#8a5530', corrimao: '#ffc15a', fundo: '#214a5c' },
  touro: { faixa: '#ffc933', borda: '#6b2c24', corrimao: '#ffc933', fundo: '#4a2230' },
  lanterna: { faixa: '#ffb35c', borda: '#c2405a', corrimao: '#ffc933', fundo: '#3f2a66' },
  cascudo: { faixa: '#d8503a', borda: '#46566e', corrimao: '#8fa0b8', fundo: '#2c2f42', tabua: '#a9b4c4', tabua2: '#97a3b5', dentro: '#5d6f86' },
};

// devolve as peças por material e onde ficam os mastros e a altura de cada encaixe
export function construirCasco(navio, estagio) {
  const m = medidas(navio);
  const o = { solido: [], luz: [], pano: [], pendentes: [], ouro: estagio >= 3 };
  const cores = { casco: navio.cor, tabua: '#e6b06a', tabua2: '#d49a55', dentro: '#9c6238', ...(PALETAS[navio.id] ?? PALETAS.viralata) };
  // o último estágio ganha corrimão e velas de ouro, sem perder a cor do navio
  if (o.ouro) cores.corrimao = '#ffd95a';
  casco(o.solido, navio, cores);
  const { meio, conves, largo, planta, f } = m;
  // lanternas de popa em todos; mais altas e para fora quando há varanda
  if (navio.id !== 'touro') {
    for (const l of [1, -1]) pendurada(o, -meio - (estagio >= 2 ? 0.52 : 0.24), conves(-1) + f.borda + (estagio >= 3 ? 0.2 : 0), l * planta(-1) * largo * 1.02, '#ffcf4a', 0.15);
    if (estagio >= 2) galeria(o, navio, m, estagio);
  }
  if (estagio >= 2) {
    // cinta dourada: bronze no segundo, ouro grosso no terceiro
    for (const l of [1, -1]) {
      const pts = [-1, -0.5, 0, 0.45, 0.85].map((s) => [s * meio * 0.98, conves(s) * 0.55, l * planta(s) * largo * 1.075 * (f.barriga ?? 1)]);
      o.solido.push(tubo(pts, estagio >= 3 ? 0.06 : 0.045, estagio >= 3 ? OURO : '#c98a3a', 14));
    }
  }
  const extra = (DESENHOS[navio.id] ?? DESENHOS.viralata)(o, navio, estagio, m);
  jolly(o, m);
  const c = CAPITAO[navio.id] ?? CAPITAO.viralata;
  const chao = c.castelo && extra.popaY ? extra.popaY : m.conves(c.x) + (c.sobe ?? 0);
  capitaozinho(o, c.x * m.meio, chao, c.z * m.largo);
  bau(o, m.meio * 0.5, m.conves(0.5), m.largo * 0.3);
  for (const [dx, dz, dy] of [[0, 0, 0], [0.2, 0, 0], [0.1, 0.17, 0], [0.1, 0.06, 0.15]]) o.solido.push(bola(0.11, '#2a2b38', { x: m.meio * 0.42 + dx, y: m.conves(0.45) + 0.11 + dy, z: -m.largo * 0.34 + dz }, 1));
  const alturaEm = (x, tipo) => (tipo === 'popa' && extra.popaY ? extra.popaY : m.conves(Math.max(-1, Math.min(1, x / m.meio))));
  return { ...o, mastros: extra, chamine: extra.chamine, alturaEm };
}
