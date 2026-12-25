// Zonas no mar: fogo, óleo, barril, mina, choque, redemoinho e o aviso de golpe.
import { foco } from '../foco.js';
import { THREE, toon, peca, juntar, boiar, alturaMar } from '../base.js';
import { MARCA, acaso, criarLote, criarMarcas } from './lote.js';
import { bola, caixa, cilindro, comBorda, cone, esfera, gota, toro } from './formas.js';

const cor = (c) => new THREE.Color(c);
const MAGENTA = cor('#ff2e88');
const OLEO = cor('#1a1030');
const BRASA = cor('#ff5a14');
const AGUA = cor('#e8fbff');
const BRANCO = cor('#ffffff');
const ROSA = cor('#ff8fc4');
const LUZ = cor('#ffd23a');

export function criarZonas(palco, tempo) {
  const { cena } = palco;
  const chao = criarMarcas(cena, tempo, 90, { ordem: 1 });
  const avisos = criarMarcas(cena, tempo, 40, { levantar: 0.24, ordem: 4, gomos: 12 });
  avisos.malha.material.depthTest = false; // golpe marcado não some atrás da onda gigante
  const chamas = criarLote(cena, gota('#ff6a12', '#ffe14a'), new THREE.MeshBasicMaterial({ vertexColors: true }), 220);

  const perfilBarril = [[0, -0.75], [0.52, -0.75], [0.68, -0.3], [0.68, 0.3], [0.52, 0.75], [0, 0.75]].map(([x, y]) => new THREE.Vector2(x, y));
  const barril = comBorda(juntar([
    peca(new THREE.LatheGeometry(perfilBarril, 9), '#c2742f'),
    peca(toro(0.62, 0.075, 4, 9), '#3a2a2a', { y: 0.45, rx: Math.PI / 2 }),
    peca(toro(0.62, 0.075, 4, 9), '#3a2a2a', { y: -0.45, rx: Math.PI / 2 }),
    peca(cilindro(0.06, 0.06, 0.4, 5), '#fff1c9', { y: 0.92, rz: -0.4 }),
    peca(bola(0.17), '#ffd23a', { x: 0.1, y: 1.14 }),
  ]), 0.07, '#1b1430');
  const barris = criarLote(cena, barril, toon(), 60);

  const espinhos = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1], [0.7, 0.7, 0], [-0.7, 0.7, 0], [0, 0.7, 0.7], [0, 0.7, -0.7]];
  const eixo = new THREE.Vector3(0, 1, 0);
  const mina = juntar([
    peca(bola(0.62, 1), '#e08a2e'),
    ...espinhos.map(([x, y, z]) => {
      const g = cone(0.17, 0.42, 5).translate(0, 0.74, 0);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(eixo, new THREE.Vector3(x, y, z).normalize()));
      return peca(g, '#6b4326');
    }),
  ]);
  const minas = criarLote(cena, mina, toon(), 60);
  const luzes = criarLote(cena, peca(esfera(1, 6, 4), '#ffffff'), new THREE.MeshBasicMaterial({ vertexColors: true }), 70);
  const faiscas = criarLote(cena, peca(caixa(1, 1, 1), '#ffffff'), new THREE.MeshBasicMaterial({ vertexColors: true }), 260);
  const lotes = [chao, avisos, chamas, barris, minas, luzes, faiscas];

  function zigzag(x0, y0, z0, x1, y1, z1, largura, c, semente) {
    const dx = x1 - x0;
    const dz = z1 - z0;
    let ax = x0; let ay = y0; let az = z0;
    for (let k = 1; k <= 3; k++) {
      const u = k / 3;
      const j = k < 3 ? (acaso(semente + k) - 0.5) * 1.3 : 0;
      const bx = x0 + dx * u - dz * j * 0.35;
      const bz = z0 + dz * u + dx * j * 0.35;
      const by = y0 + (y1 - y0) * u + Math.abs(j);
      const h = Math.hypot(bx - ax, bz - az);
      faiscas.por((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, Math.hypot(h, by - ay) + largura, largura, largura, -Math.atan2(bz - az, bx - ax), Math.atan2(by - ay, h), 0, c);
      ax = bx; ay = by; az = bz;
    }
  }
  const boia = new THREE.Object3D();

  return {
    atualizar(mundo, t) {
      for (const l of lotes) l.limpar();
      const j = foco(mundo);
      for (const z of mundo.zonas) {
        if (z.acabou || Math.abs(z.x - j.x) > 70 || Math.abs(z.z - j.z) > 70) continue;
        const resta = Math.max(0, z.duracao - z.idade);
        const surge = Math.min(1, z.idade * 5 + 0.15);
        const some = Math.min(1, resta * 2);
        const fase = acaso(z.id);
        if (z.tipo === 'aviso') {
          const p = z.duracao > 0 ? Math.min(1, z.idade / z.duracao) : 1;
          const entra = 0.9 + 0.1 * Math.min(1, z.idade * 8);
          if (z.forma === 'faixa') avisos.marca(MARCA.FAIXA, z.x, z.z, z.comprimento / 2, z.largura / 2 * entra, z.rumo, p, MAGENTA);
          else avisos.marca(MARCA.AVISO, z.x, z.z, z.raio * entra, z.raio * entra, 0, p, MAGENTA);
        } else if (z.tipo === 'fogo') {
          chao.marca(MARCA.BRASA, z.x, z.z, z.raio * surge, z.raio * surge, 0, fase, BRASA, some);
          const n = Math.min(14, Math.max(4, Math.round(z.raio * z.raio * 0.75)));
          for (let k = 0; k < n; k++) {
            const a = k * 2.39996 + fase * 6;
            const d = Math.sqrt((k + 0.4) / n) * z.raio * 0.85;
            const x = z.x + Math.cos(a) * d;
            const zz = z.z + Math.sin(a) * d;
            const pulo = 0.75 + 0.35 * Math.sin(t * (7 + (k % 3)) + k * 1.7);
            const s = (1.05 + acaso(z.id + k) * 0.75) * surge * some;
            chamas.por(x, alturaMar(x, zz, t) + s * 0.3, zz, s, s * pulo * 1.15, s, 0, Math.sin(t * 5 + k) * 0.18);
          }
        } else if (z.tipo === 'oleo') {
          chao.marca(MARCA.OLEO, z.x, z.z, z.raio * surge, z.raio * surge, 0, fase, OLEO, some);
        } else if (z.tipo === 'barril') {
          boiar(boia, z.x, z.z, fase * 6, t, { meioComprimento: 0.7, meiaLargura: 0.7, forca: 1.4 });
          const s = surge * (resta < 1.2 ? 1 + 0.12 * Math.sin(t * 25) : 1);
          barris.por(z.x, boia.position.y + 0.45, z.z, s, s, s, boia.rotation.y, boia.rotation.z + 0.22, boia.rotation.x);
          chao.marca(MARCA.ANEL, z.x, z.z, 1.25, 1.25, 0, 0.18, AGUA, 0.7 * surge);
          const f = 0.14 + 0.1 * acaso(Math.floor(t * 18) + z.id);
          luzes.por(z.x, boia.position.y + 1.62 * s, z.z, f, f, f, 0, 0, 0, LUZ);
        } else if (z.tipo === 'mina') {
          const y = alturaMar(z.x, z.z, t) + 0.15;
          minas.por(z.x, y, z.z, surge, surge, surge, fase * 6 + t * 0.4, Math.sin(t * 2 + fase * 9) * 0.15);
          chao.marca(MARCA.ANEL, z.x, z.z, 1.25, 1.25, 0, 0.18, AGUA, 0.6 * surge);
          if ((t * 1.6 + fase) % 1 < 0.35) luzes.por(z.x, y + 1.02 * surge, z.z, 0.25, 0.25, 0.25, 0, 0, 0, LUZ);
        } else if (z.tipo === 'choque') {
          chao.marca(MARCA.PERIGO, z.x, z.z, z.raio * surge, z.raio * surge, 0, 0, MAGENTA, some);
          const passo = Math.floor(t * 14);
          for (let k = 0; k < 6; k++) {
            const s = z.id * 13 + passo * 7 + k * 31;
            const a = k * 1.047 + acaso(s) * 0.9;
            const d = z.raio * (0.6 + 0.4 * acaso(s + 9));
            const x = z.x + Math.cos(a) * d;
            const zz = z.z + Math.sin(a) * d;
            zigzag(z.x, alturaMar(z.x, z.z, t) + 1.1, z.z, x, alturaMar(x, zz, t) + 0.3, zz, k % 2 ? 0.2 : 0.3, k % 2 ? BRANCO : ROSA, s);
          }
        } else if (z.tipo === 'redemoinho') {
          const r = z.raio * surge * (0.35 + 0.65 * some);
          chao.marca(MARCA.REDEMOINHO, z.x, z.z, r, r, 0, 0, MAGENTA, some);
          // gotas arrastadas para o centro
          for (let k = 0; k < 9; k++) {
            const u = (t * 0.45 + k / 9) % 1;
            const d = r * (1 - u);
            const a = k * 2.4 + t * 1.5 + u * 4;
            const x = z.x + Math.cos(a) * d;
            const zz = z.z + Math.sin(a) * d;
            const s = 0.28 * (1 - u * 0.6);
            luzes.por(x, alturaMar(x, zz, t) + 0.35, zz, s, s, s, 0, 0, 0, AGUA);
          }
        }
      }
      for (const l of lotes) l.fechar();
    },
  };
}
