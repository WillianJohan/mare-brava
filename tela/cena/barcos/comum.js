// Peças que mais de um barco da campanha usa.
import { THREE, peca } from '../base.js';
import { aro, bola, caixa, cil, cone, malha, pendurada, tubo } from '../cascos.js';

export const ESCURO = '#2b1d33';
export const MADEIRA = '#7a4a2b';
export const OURO = '#ffc933';
export const OSSO = '#fff1d0';

// vira em torno do mastro o que `desenhar` puser e deita o alto para trás: vela atravessada e de pé vira um risco
// visto de cima
export function bracear(o, x, ang, base, deita, desenhar) {
  const s = o.solido.length;
  const p = o.pano.length;
  desenhar();
  for (const g of [...o.solido.slice(s), ...o.pano.slice(p)]) {
    const v = g.attributes.position;
    for (let i = 0; i < v.count; i++) v.setX(i, v.getX(i) - deita * Math.max(0, v.getY(i) - base));
    g.translate(-x, 0, 0).rotateY(ang).translate(x, 0, 0);
  }
}

// lugar sem arma: roda tracejada com um "+"
export function vazia(noMastro) {
  const y = noMastro ? 0.04 : 0.05;
  const s = [];
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    s.push(caixa(0.12, 0.07, 0.25, '#fff3d6', { x: Math.cos(a) * 0.43, y, z: Math.sin(a) * 0.43, ry: -a }));
  }
  s.push(caixa(0.4, 0.07, 0.11, '#fff3d6', { y }), caixa(0.11, 0.07, 0.4, '#fff3d6', { y }));
  return s;
}

// chapa pregada no costado, acompanhando a curva do casco
export function chapa(o, m, s, y, lado, larg, alt, cor, torta = 0) {
  const { meio, largo, planta, f } = m;
  const x = s * meio;
  const z = lado * planta(s) * largo * 1.06 * (f.barriga ?? 1);
  const ry = lado * Math.atan2((planta(s - 0.12) - planta(s + 0.12)) * largo, meio * 0.24);
  o.solido.push(caixa(larg, alt, 0.07, cor, { x, y, z, ry, rz: torta }));
  for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) o.solido.push(bola(0.045, ESCURO, { x: x + a * larg * 0.36, y: y + b * alt * 0.32, z: z + lado * 0.045 - Math.sin(ry) * a * larg * 0.36 }));
}

// remendo no chão do convés, com os pontos em volta
export function remendo(o, x, y, z, larg, prof, cor, giro = 0) {
  o.solido.push(caixa(larg, 0.05, prof, cor, { x, y: y + 0.03, z, ry: giro }));
  const c = Math.cos(giro);
  const s = Math.sin(giro);
  for (const [a, b] of [[-0.5, -0.5], [0, -0.5], [0.5, -0.5], [-0.5, 0.5], [0, 0.5], [0.5, 0.5], [-0.5, 0], [0.5, 0]]) {
    o.solido.push(caixa(0.07, 0.06, 0.07, ESCURO, { x: x + a * larg * c + b * prof * s, y: y + 0.04, z: z - a * larg * s + b * prof * c, ry: giro }));
  }
}

// cara na frente de um bloco, levantada para quem olha de cima; humor: 'sono' | 'bravo'
export function cara(o, x, y, z, t, humor, pele, levanta = 0.75) {
  const s = [];
  for (const l of [1, -1]) {
    s.push(bola(0.17, '#ffffff', { y: 0.08, z: l * 0.24, sx: 0.5 }, 1), bola(0.085, ESCURO, { x: 0.08, y: humor === 'sono' ? 0.02 : 0.06, z: l * 0.21 }, 0));
    if (humor === 'sono') {
      // pálpebra caída e o risco dos cílios
      s.push(caixa(0.14, 0.17, 0.38, pele, { x: 0.07, y: 0.18, z: l * 0.24 }), caixa(0.05, 0.05, 0.38, ESCURO, { x: 0.14, y: 0.09, z: l * 0.24 }));
    } else s.push(caixa(0.14, 0.12, 0.5, ESCURO, { x: 0.1, y: 0.27, z: l * 0.24, rx: -l * 0.45 }));
  }
  if (humor === 'sono') s.push(aro(0.085, 0.045, ESCURO, { x: 0.06, y: -0.22, ry: Math.PI / 2 }, 8));
  else s.push(tubo([[0.09, -0.34, -0.3], [0.12, -0.18, 0], [0.09, -0.34, 0.3]], 0.05, ESCURO, 6));
  for (const g of s) o.solido.push(g.scale(t, t, t).rotateZ(levanta).translate(x, y, z));
}

// corrente de elos alternados, caindo em barriga entre dois pontos
export function corrente(o, a, b, cai, elos, cor = '#aeb8cc', r = 0.14) {
  const p = new THREE.Vector3();
  const q = new THREE.Vector3(...b);
  for (let k = 0; k <= elos; k++) {
    const u = k / elos;
    p.set(...a).lerp(q, u);
    p.y -= Math.sin(Math.PI * u) * cai;
    const rumo = -Math.atan2(b[2] - a[2], b[0] - a[0]);
    o.solido.push(peca(new THREE.TorusGeometry(r, r * 0.3, 3, 6), cor, { x: p.x, y: p.y, z: p.z, ry: rumo, rx: k % 2 ? Math.PI / 2 : 0 }));
  }
}

// castelo de popa do casco até `s0`, com janelas acesas e amurada; devolve a altura do piso
export function castelo(o, m, s0, alto, cores) {
  const { meio, largo, planta, conves } = m;
  const y0 = conves(-0.8);
  const y1 = y0 + alto;
  const z = (s) => planta(s) * largo * 1.02;
  for (let i = 0; i < 4; i++) {
    const a = -1.02 + (i * (s0 + 1.02)) / 4;
    const b = -1.02 + ((i + 1) * (s0 + 1.02)) / 4;
    malha(o.solido, [a * meio, y0 - 0.1, z(a)], [b * meio, y0 - 0.1, z(b)], [b * meio, y1, z(b)], [a * meio, y1, z(a)], cores.parede);
    malha(o.solido, [a * meio, y1, -z(a)], [b * meio, y1, -z(b)], [b * meio, y0 - 0.1, -z(b)], [a * meio, y0 - 0.1, -z(a)], cores.parede);
    malha(o.solido, [a * meio, y1, -z(a)], [a * meio, y1, z(a)], [b * meio, y1, z(b)], [b * meio, y1, -z(b)], i % 2 ? '#c98d52' : '#dca466');
    for (const l of [1, -1]) {
      const x = ((a + b) / 2) * meio;
      const zm = (l * (z(a) + z(b))) / 2;
      o.solido.push(caixa(0.28, 0.36, 0.06, cores.moldura, { x, y: y0 + alto * 0.5, z: zm }));
      o.luz.push(caixa(0.18, 0.25, 0.06, cores.luz, { x, y: y0 + alto * 0.5, z: zm + l * 0.025 }));
    }
  }
  const xp = -1.02 * meio;
  const xf = s0 * meio;
  malha(o.solido, [xp, y0 - 0.1, -z(-1)], [xp, y0 - 0.1, z(-1)], [xp, y1, z(-1)], [xp, y1, -z(-1)], cores.parede);
  malha(o.solido, [xf, y0 - 0.1, z(s0)], [xf, y0 - 0.1, -z(s0)], [xf, y1, -z(s0)], [xf, y1, z(s0)], cores.frente);
  o.solido.push(caixa(0.08, alto * 0.7, 0.4, ESCURO, { x: xf + 0.02, y: y0 + alto * 0.35 }));
  for (const k of [-0.62, 0, 0.62]) {
    o.solido.push(caixa(0.06, 0.4, 0.4, cores.moldura, { x: xp - 0.02, y: y0 + alto * 0.45, z: k * z(-1) }));
    o.luz.push(caixa(0.06, 0.28, 0.28, cores.luz, { x: xp - 0.05, y: y0 + alto * 0.45, z: k * z(-1) }));
  }
  for (const l of [1, -1]) {
    o.solido.push(tubo([[xf, y1 + 0.08, l * z(s0)], [(xf + xp) / 2, y1 + 0.08, l * z((s0 - 1) / 2)], [xp, y1 + 0.08, l * z(-1)]], 0.09, cores.moldura, 8));
    pendurada(o, xp - 0.42, y1 + 0.2, l * z(-1) * 0.9, cores.lanterna, 0.22);
  }
  o.solido.push(cil(0.09, 0.09, z(-1) * 2, cores.moldura, { x: xp, y: y1 + 0.08, rx: Math.PI / 2 }, 6));
  return y1;
}

// boca de canhão para fora da portinhola, com a tampa levantada
export function canhoneira(o, m, s, y, lado, tampa, aro_) {
  const { meio, largo, planta, f } = m;
  const z = lado * planta(s) * largo * 1.08 * (f.barriga ?? 1);
  const x = s * meio;
  o.solido.push(
    caixa(0.42, 0.34, 0.1, ESCURO, { x, y, z }),
    caixa(0.46, 0.07, 0.34, tampa, { x, y: y + 0.27, z: z + lado * 0.13, rx: lado * 0.35 }),
    cil(0.12, 0.14, 0.55, '#343a55', { x, y: y - 0.02, z: z + lado * 0.24, rx: Math.PI / 2 }, 8),
    cil(0.16, 0.16, 0.1, aro_, { x, y: y - 0.02, z: z + lado * 0.5, rx: Math.PI / 2 }, 8),
    cil(0.085, 0.085, 0.03, '#0d0a14', { x, y: y - 0.02, z: z + lado * 0.56, rx: Math.PI / 2 }, 8),
  );
}

export const espinho = (o, x, y, z, rx, rz, cor = OSSO, t = 1) => o.solido.push(cone(0.13 * t, 0.5 * t, cor, { x, y, z, rx, rz }, 5));
