// Rei Caranguejo: castelo pirata em ruínas nas costas, coroa torta, garra enorme à direita e outra menor.
// Peças em "raios do chefe": frente em +x, direita em +z. Só lê `acao` e `aviso`, que viajam na rede.
import { THREE, alturaMar } from '../base.js';
import { P, unir, esfera, cupula, bola, caixa, cone, cilindro, material, lote, por, enviar, compor, tinta, manchar } from './pecas.js';
import { bandeira, canhao, caveira, em } from './piratas.js';
import { afundado, criarEnfeites } from './entrada.js';

const lados = [-1, 1];
const CASCA = '#e2662a', ESCURA = '#8f2f1f', CLARA = '#f7a44a', VENTRE = '#f4d9a0', PONTA = '#2a1420';
const PEDRA = '#9b97ad', SOMBRA = '#6d6887', MADEIRA = '#8a5a34', OURO = '#ffc421', CRACA = '#e9e2cf';
const CANHOES = [[0.42, 0.98, 0.5], [0.52, 1.0, 0], [0.42, 0.98, -0.5]];

const craca = (x, y, z, r) => [P(cilindro(r * 0.55, r, r, 6), CRACA, { x, y, z }), P(cilindro(r * 0.35, r * 0.35, r * 0.2, 6), PONTA, { x, y: y + r * 0.5, z })];

function carapaca() {
  const p = [
    P(esfera(0.92, 16, 9), CASCA, { y: 0.45, sx: 0.95, sy: 0.55, sz: 1.22 }),
    P(esfera(0.9, 14, 7), VENTRE, { y: 0.27, sx: 0.93, sy: 0.4, sz: 1.14 }),
    P(cilindro(0.93, 0.93, 0.1, 18), ESCURA, { y: 0.45, sx: 0.98, sz: 1.24 }),
    // testa e sobrancelhas de rei bravo
    P(cupula(0.5, 12, 4), CLARA, { x: 0.48, y: 0.66, sx: 0.85, sy: 0.55, sz: 1.3 }),
    // boca: placas que se fecham
    P(caixa(0.14, 0.16, 0.5), PONTA, { x: 0.86, y: 0.34 }),
  ];
  for (const s of lados) {
    p.push(P(caixa(0.12, 0.2, 0.22), CLARA, { x: 0.9, y: 0.34, z: s * 0.13, rx: s * 0.3 }));
    p.push(P(cone(0.045, 0.14, 4), '#fff6dc', { x: 0.93, y: 0.42, z: s * 0.07, rx: Math.PI }));
    // espinhos na borda
    for (let k = 0; k < 5; k++) {
      const a = 0.42 + k * 0.42;
      p.push(P(cone(0.11 - k * 0.008, 0.34 - k * 0.025, 5), k % 2 ? CLARA : ESCURA, { x: Math.cos(a) * 0.9, y: 0.5, z: s * Math.sin(a) * 1.15, rz: -1.35 * Math.cos(a), rx: s * 1.35 * Math.sin(a) }));
    }
    for (const [x, z, r] of [[0.12, 0.92, 0.13], [-0.42, 0.82, 0.1], [0.38, 0.82, 0.085], [-0.72, 0.42, 0.12]]) p.push(craca(x, 0.45 + 0.5 * Math.sqrt(Math.max(0.05, 1 - (x / 0.9) ** 2 - (z / 1.15) ** 2)), s * z, r));
    // bigode de alga
    p.push(P(cone(0.04, 0.38, 4), '#3f7a46', { x: 0.93, y: 0.2, z: s * 0.3, rz: Math.PI - 0.2, rx: s * 0.25 }, { mexe: [0, 0, 0.08] }));
  }
  // cicatrizes costuradas
  for (const [x, z, giro, n] of [[0.42, 0.72, 0.7, 4], [-0.1, -0.95, -0.4, 3]]) {
    const y = 0.47 + 0.5 * Math.sqrt(1 - (x / 0.9) ** 2 - (z / 1.15) ** 2);
    p.push(P(caixa(0.46, 0.04, 0.045), '#ffd0b0', { x, y, z, ry: giro }));
    for (let k = 0; k < n; k++) {
      const d = (k / (n - 1) - 0.5) * 0.36;
      p.push(P(caixa(0.035, 0.04, 0.17), PONTA, { x: x + Math.cos(giro) * d, y: y + 0.012, z: z - Math.sin(giro) * d, ry: giro }));
    }
  }
  // coroa torta, de um lado da testa
  const coroa = [P(cilindro(0.27, 0.23, 0.17, 10, true), OURO, {}, { brilho: 0.4 }), P(cilindro(0.23, 0.27, 0.17, 10, true), '#d99400', {}, { brilho: 0.3 }), P(esfera(0.06, 6, 4), '#35b6ff', { x: 0.27 }, { brilho: 0.9 })];
  for (let k = 0; k < 5; k++) {
    if (k === 3) continue; // ponta quebrada
    const a = (k / 5) * Math.PI * 2;
    coroa.push(P(cone(0.085, 0.24, 4), '#ffd84a', { x: Math.cos(a) * 0.245, y: 0.19, z: Math.sin(a) * 0.245 }, { brilho: 0.45 }), P(bola(0.045), '#fff7c0', { x: Math.cos(a) * 0.245, y: 0.33, z: Math.sin(a) * 0.245 }, { brilho: 0.8 }));
  }
  p.push(em(coroa, { x: 0.74, y: 1.05, z: -0.62, rz: -0.3, rx: -0.45, s: 1.5 }));
  return manchar(unir(p), 0.14);
}

function castelo() {
  const p = [P(cilindro(0.6, 0.68, 0.2, 8), SOMBRA, { x: -0.22, y: 0.9, sz: 1.12 })];
  // muralha da frente, com ameias faltando
  p.push(P(caixa(0.16, 0.26, 1.15), PEDRA, { x: 0.22, y: 1.06 }));
  for (const [z, h] of [[-0.48, 0.14], [-0.2, 0.07], [0.22, 0.14], [0.48, 0.14]]) p.push(P(caixa(0.18, h, 0.16), PEDRA, { x: 0.22, y: 1.19 + h / 2, z }));
  // torre alta à esquerda e torre quebrada à direita
  const torre = (x, z, r, h, inteira) => {
    p.push(P(cilindro(r, r * 1.12, h, 8), PEDRA, { x, y: 0.95 + h / 2, z }));
    p.push(P(cilindro(r * 1.16, r * 1.16, 0.07, 8), SOMBRA, { x, y: 0.95 + h * 0.45, z }));
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      if (inteira || k % 3 === 0) p.push(P(caixa(0.11, inteira ? 0.14 : 0.24 - k * 0.02, 0.11), k % 2 ? SOMBRA : PEDRA, { x: x + Math.cos(a) * r * 0.85, y: 1.01 + h, z: z + Math.sin(a) * r * 0.85, ry: -a }));
    }
    p.push(P(cilindro(r * 0.7, r * 0.7, 0.03, 8), PONTA, { x, y: 0.96 + h, z }));
    for (const a of [0, 1.6, -1.6]) p.push(P(caixa(0.05, 0.17, 0.11), '#ffd25a', { x: x + Math.cos(a) * r * 1.04, y: 0.95 + h * 0.68, z: z + Math.sin(a) * r * 1.04, ry: -a }, { brilho: 1 }));
  };
  torre(-0.3, -0.42, 0.25, 0.82, true);
  torre(-0.4, 0.45, 0.22, 0.5, false);
  // telhado furado da torre alta
  p.push(P(cone(0.34, 0.36, 8), '#3d5a8f', { x: -0.33, y: 2.04, z: -0.42, rz: 0.12 }));
  p.push(P(cilindro(0.022, 0.03, 0.62, 5), MADEIRA, { x: -0.36, y: 2.4, z: -0.42, rz: 0.1 }));
  p.push(bandeira(-0.39, 2.56, -0.42, 0.62, 0.36));
  // mastro partido com vela rasgada
  p.push(P(cilindro(0.04, 0.06, 0.85, 6), MADEIRA, { x: -0.66, y: 1.35, z: 0.06, rz: 0.35 }));
  p.push(P(caixa(0.04, 0.04, 0.72), MADEIRA, { x: -0.75, y: 1.6, z: 0.06 }));
  for (const [z, h] of [[-0.2, 0.36], [0.03, 0.22], [0.27, 0.42]]) p.push(P(caixa(0.03, h, 0.2), '#e8dcc0', { x: -0.72, y: 1.58 - h / 2, z: z + 0.04, rz: 0.2 }, { mexe: [0.07, 0, 0] }));
  // remendos de tábua e a caveira do portão
  p.push(P(caixa(0.05, 0.08, 0.5), MADEIRA, { x: 0.32, y: 1.05, z: 0.24, rx: 0.35 }), P(caixa(0.05, 0.07, 0.4), MADEIRA, { x: 0.32, y: 1.04, z: -0.3, rx: -0.45 }));
  p.push(em(caveira({ ossos: false }), { x: 0.33, y: 1.14, z: 0, s: 0.34 }));
  for (const [x, y, z] of CANHOES) p.push(em(canhao(), { x: x - 0.2, y: y - 0.06, z, s: 0.62 }));
  for (const [x, z, r] of [[-0.68, -0.5, 0.11], [-0.02, 0.62, 0.09]]) p.push(P(bola(r, 1), '#3f7a46', { x, y: 1, z, sy: 0.6 }));
  return manchar(unir(p), 0.2);
}

// olhos em hastes, amarelos e acesos
function olhos() {
  const p = [];
  for (const s of lados) {
    p.push(P(cilindro(0.065, 0.1, 0.42, 7), CASCA, { x: 0.82, y: 0.83, z: s * 0.3, rz: -0.3, rx: s * 0.28 }));
    p.push(P(esfera(0.17, 10, 7), '#ffe23a', { x: 0.92, y: 1.07, z: s * 0.37 }, { brilho: 0.75 }));
    p.push(P(bola(0.08, 1), PONTA, { x: 1.04, y: 1.14, z: s * 0.35 }));
    p.push(P(bola(0.022), '#ffffff', { x: 1.1, y: 1.2, z: s * 0.39 }, { brilho: 1 }));
    p.push(P(caixa(0.12, 0.085, 0.38), ESCURA, { x: 0.93, y: 1.24, z: s * 0.37, rx: -s * 0.45, ry: -s * 0.4 }));
  }
  return unir(p);
}

// braço e mão com o dedo fixo (+z); a origem é o ombro
function garra() {
  const p = [
    P(cilindro(0.13, 0.17, 0.5, 8), ESCURA, { x: 0.24, rz: -Math.PI / 2 }),
    P(esfera(0.2, 9, 6), CLARA, { x: 0.5 }),
    P(cilindro(0.2, 0.14, 0.36, 8), CASCA, { x: 0.68, rz: -Math.PI / 2 }),
    P(esfera(0.42, 13, 9), CASCA, { x: 1.06, sx: 1.1, sy: 0.72, sz: 0.95 }),
    P(esfera(0.36, 10, 6), VENTRE, { x: 1.08, y: -0.09, sx: 1.12, sy: 0.6, sz: 0.95 }),
    P(cone(0.19, 0.72, 8), CASCA, { x: 1.68, z: 0.21, rz: -Math.PI / 2, ry: 0.16, sy: 1, sx: 0.75 }),
    P(cone(0.09, 0.26, 8), PONTA, { x: 1.95, z: 0.165, rz: -Math.PI / 2, ry: 0.22 }),
    P(caixa(0.3, 0.035, 0.05), '#ffd0b0', { x: 1.02, y: 0.3, z: 0.08, ry: 0.6 }),
  ];
  for (let k = 0; k < 4; k++) p.push(P(cone(0.05, 0.13, 4), '#fff6dc', { x: 1.45 + k * 0.12, z: 0.075 + k * 0.008, rx: -Math.PI / 2 }, { brilho: 0.2 }));
  for (const [x, z, h] of [[0.85, 0.24, 0.2], [1.05, 0.31, 0.22], [1.28, 0.27, 0.17]]) p.push(P(cone(0.065, h, 5), CLARA, { x, y: 0.14, z, rx: 0.8 }));
  p.push(craca(0.94, 0.3, -0.12, 0.11), craca(1.22, 0.29, -0.02, 0.07));
  return manchar(unir(p), 0.14);
}
// dedo que fecha contra o fixo; a origem é a junta
function dedo() {
  const p = [
    P(esfera(0.16, 8, 6), CLARA, {}),
    P(cone(0.16, 0.62, 8), CASCA, { x: 0.36, z: 0.02, rz: -Math.PI / 2, ry: -0.14, sx: 0.75 }),
    P(cone(0.078, 0.24, 8), PONTA, { x: 0.63, z: 0.055, rz: -Math.PI / 2, ry: -0.22 }),
  ];
  for (let k = 0; k < 3; k++) p.push(P(cone(0.045, 0.12, 4), '#fff6dc', { x: 0.2 + k * 0.13, z: 0.13 - k * 0.01, rx: Math.PI / 2 }, { brilho: 0.2 }));
  return manchar(unir(p), 0.14);
}

// pata apontando para +z: coxa que sobe e canela que desce em ponta
function pata() {
  return manchar(unir([
    P(cilindro(0.085, 0.13, 0.55, 7), CASCA, { y: 0.14, z: 0.24, rx: 1.12 }),
    P(esfera(0.12, 7, 5), CLARA, { y: 0.26, z: 0.5 }),
    P(cilindro(0.1, 0.075, 0.34, 7), CASCA, { y: 0.15, z: 0.63, rx: 2.27 }),
    P(cone(0.09, 0.5, 6), ESCURA, { y: -0.18, z: 0.78, rx: Math.PI - 0.22 }),
  ]), 0.12);
}

function estrela() {
  const p = [];
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    p.push(P(cone(0.42, 1, 4), '#ffe23a', { x: Math.cos(a) * 0.5, z: Math.sin(a) * 0.5, rz: -Math.PI / 2, ry: -a, sz: 0.5 }, { brilho: 0.9 }));
  }
  p.push(P(bola(0.4), '#fff7c0', {}, { brilho: 1 }));
  return unir(p);
}

const suave = (f) => { const x = Math.min(1, Math.max(0, f)); return x * x * (3 - 2 * x); };
const mistura = (a, b, f) => a + (b - a) * f;

export function criarReiCaranguejo(cena) {
  const mat = material();
  const corpo = lote(cena, carapaca(), mat, 1, 0.022);
  const forte = lote(cena, castelo(), mat, 1, 0.022);
  const vista = lote(cena, olhos(), mat, 1, 0.02);
  const garras = lote(cena, garra(), mat, 2, 0.026);
  const dedos = lote(cena, dedo(), mat, 2, 0.026);
  const patas = lote(cena, pata(), mat, 6, 0.022);
  const estrelas = lote(cena, estrela(), mat, 5, 0.1);
  const enfeites = criarEnfeites(cena);
  const lotes = [corpo, forte, vista, garras, dedos, patas, estrelas];
  const base = new THREE.Matrix4(), junta = new THREE.Matrix4(), m = new THREE.Matrix4();
  const cor = new THREE.Color(), corGarra = new THREE.Color(), corEstrela = new THREE.Color(1, 1, 1);
  const semAviso = { id: 0, piscar: 0, fogo: 0, gelo: 0, aviso: 0 };
  // quando a ação atual começou, para as descidas secas
  let acao = '', desde = 0, giro = 0, antes = 0;

  // braço: ombro em (x,y,z), `vira` abre para os lados e `ergue` levanta; devolve a matriz do braço em `m`
  function braco(x, y, z, vira, ergue, tam, abre, c) {
    compor(m, x, y, z, vira, tam, tam, tam, ergue);
    m.premultiply(base);
    por(garras, m, c);
    compor(junta, 1.28, 0, -0.23, abre, 1);
    junta.premultiply(m);
    por(dedos, junta, c);
  }
  return {
    zerar() { for (const l of lotes) { l.malha.count = 0; if (l.casca) l.casca.count = 0; } enfeites.zerar(); },
    desenhar(i, jogador, t, sombra, aura, rastro, nascer) {
      if (i.acao !== acao) { acao = i.acao; desde = t; }
      const dt = Math.min(0.1, Math.max(0, t - antes));
      antes = t;
      const ha = t - desde;
      const R = i.raio * nascer(i);
      const a = Math.min(1, i.aviso);
      const enrola = acao === 'casco' ? suave(a * 1.6) : acao === 'mirando' || acao === 'investida' ? 1 : 0;
      const tonto = acao === 'tonto' ? suave(ha * 4) : 0;
      const parado = i.gelo > 0;
      const passo = parado ? 0 : t * (i.vel > 8 ? 13 : 8);
      giro = enrola ? giro + dt * (acao === 'investida' ? 17 : acao === 'mirando' ? 9 : 2 + a * 6) * (parado ? 0.3 : 1) : 0;

      tinta(cor, i, t);
      // o corpo avisa de leve; quem fica vermelho é a arma do golpe
      semAviso.id = i.id; semAviso.piscar = i.piscar; semAviso.fogo = i.fogo; semAviso.gelo = i.gelo;
      semAviso.aviso = acao === 'casco' ? a : a * 0.25;
      tinta(corGarra, semAviso, t);

      const treme = Math.sin(t * 61) * (acao === 'casco' ? a * 0.07 : acao === 'martelo' ? a * a * 0.03 : 0) * R;
      const sobe = afundado(i);
      const y = alturaMar(i.x, i.z, t) * 0.7 + 0.25 - sobe * R * 1.9 - enrola * R * 0.1 - tonto * R * 0.12;
      // de costas para a câmera, empina para a cara continuar à vista
      const empina = Math.max(0, -Math.sin(i.rumo)) * 0.22 * (1 - enrola);
      const tranco = acao === 'batida' ? Math.max(0, 1 - ha * 4) : 0;
      const recuo = acao === 'canhoes' ? Math.max(0, 1 - a * 6) * 0.06 : 0;
      compor(base, i.x + treme, y - tranco * R * 0.14, i.z - treme * 0.6, -i.rumo + giro, R, R, R,
        empina - tranco * 0.1 + Math.sin(t * 7) * tonto * 0.07, Math.sin(passo * 0.5) * 0.035 + Math.sin(t * 4.3) * tonto * 0.13);
      por(corpo, base, corGarra);
      compor(m, -recuo, 0, 0, 0, 1);
      m.premultiply(base);
      por(forte, m, corGarra);

      if (enrola < 0.6) {
        const caido = tonto * 0.14;
        compor(m, 0, -caido, Math.sin(t * 5) * tonto * 0.12, 0, 1);
        m.premultiply(base);
        por(vista, m, corGarra);
      }

      // patas: três de cada lado, levantando em fila
      for (let k = 0; k < 6; k++) {
        const s = k < 3 ? 1 : -1;
        const n = k % 3;
        const alto = Math.max(0, Math.sin(passo + n * 2.1 + (s > 0 ? 0 : Math.PI))) * (i.vel > 0.5 ? 0.42 : 0.06) * (1 - tonto);
        const leque = (n - 1) * -0.42 * s;
        compor(m, 0.22 - n * 0.42, 0.34, s * (0.82 - n * 0.05), (s > 0 ? 0 : Math.PI) + leque, 1 - enrola * 0.65, 1 - enrola * 0.5, 1 - enrola * 0.65, 0, -alto + tonto * 0.3);
        m.premultiply(base);
        por(patas, m, corGarra);
      }

      // garra grande (direita): ergue devagar, desce seca
      let ergue = 0.2 + Math.sin(t * 2) * 0.06, vira = -0.42, abre = 0.18 + Math.max(0, Math.sin(t * 2.7)) * 0.25, tam = 1;
      let corG = corGarra;
      if (acao === 'martelo') {
        ergue = mistura(0.2, 1.42, suave(a * 1.15));
        vira = mistura(-0.42, 0.24, suave(a));
        abre = 0.5; tam = 1 + suave(a) * 0.18; corG = cor;
      } else if (acao === 'batida') {
        const cai = suave(ha / 0.11), volta = suave((ha - 0.55) / 0.35);
        ergue = mistura(mistura(1.42, -0.16, cai), 0.2, volta);
        vira = mistura(0.24, -0.42, volta);
        abre = 0.1; tam = mistura(1.18, 1, volta);
      }
      if (tonto) { ergue = -0.08; vira = -0.8; abre = 0.55; }
      const some = 1 - enrola * 0.72;
      braco(0.5 - enrola * 0.3, 0.4, 0.86 - enrola * 0.35, vira - enrola * 0.6, ergue * (1 - enrola) , tam * some, abre, corG);
      if (acao === 'martelo') enfeites.lume(m, 1.65, 0.05, 0, 0.24, a, t);

      // garra menor (esquerda): puxa para fora e varre a frente
      let e2 = 0.3 + Math.sin(t * 2.3 + 1) * 0.08, v2 = 0.3, a2 = 0.2 + Math.max(0, Math.sin(t * 3.4 + 2)) * 0.3, t2 = 0.68;
      let c2 = corGarra;
      if (acao === 'varrida') {
        v2 = mistura(0.3, 1.9, suave(a * 1.3)); e2 = 0.3 + a * 0.25; a2 = 0.6; t2 = 0.68 + a * 0.3; c2 = cor;
      } else if (acao === 'varrendo') {
        const f = suave(ha / 0.22), volta = suave((ha - 0.4) / 0.2);
        v2 = mistura(mistura(1.9, -1.2, f), 0.3, volta); e2 = 0.12; a2 = 0.5; t2 = mistura(1.12, 0.68, volta); c2 = cor;
      }
      if (tonto) { e2 = -0.05; v2 = 0.75; a2 = 0.55; }
      braco(0.62 - enrola * 0.4, 0.38, -0.82 + enrola * 0.35, v2 + enrola * 0.6, e2 * (1 - enrola), t2 * some, a2, c2);
      if (acao === 'varrida') enfeites.lume(m, 1.65, 0.05, 0, 0.3, a, t);

      if (acao === 'canhoes') for (const [x, yc, z] of CANHOES) enfeites.lume(base, x + 0.22, yc + 0.04, z, 0.16, a, t);

      if (tonto) {
        for (let k = 0; k < 5; k++) {
          const ang = t * 4.2 + (k / 5) * Math.PI * 2;
          compor(m, i.x + Math.cos(ang) * R * 0.95, y + R * (2.15 + Math.sin(ang * 2) * 0.12), i.z + Math.sin(ang) * R * 0.95, ang * 2, R * 0.2);
          por(estrelas, m, semAviso.piscar > 0 ? cor : corEstrela);
        }
      }

      for (const l of lotes) enviar(l);
      enfeites.enviar();
      enfeites.chegada(i, t);
      sombra(i.x, i.z, R * 1.35, R * 1.75, -i.rumo, 1 - sobe);
      if (i.vel > 3 || enrola) rastro(i.x, i.z, -i.rumo, R * (enrola ? 1.45 : 1.15), acao === 'investida' ? 1 : 0.7, false);
      if (enrola) rastro(i.x, i.z, giro, R * 1.2, 0.8, false);
    },
  };
}
