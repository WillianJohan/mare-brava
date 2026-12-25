// Zonas no mar: fogo, óleo, barril, mina, choque, redemoinho e o aviso de golpe.
import { ligados, pontaDaLingua } from '../../../nucleo/armas/zonas.js';
import { foco } from '../foco.js';
import { THREE, toon, peca, juntar, boiar, alturaMar } from '../base.js';
import { criarAneis } from './anel.js';
import { MARCA, acaso, criarLote, criarMarcas } from './lote.js';
import { bola, caixa, cilindro, comBorda, cone, esfera, estrela, gota, toro } from './formas.js';

const cor = (c) => new THREE.Color(c);
const MAGENTA = cor('#ff2e88');
const OLEO = cor('#1a1030');
const BRASA = cor('#ff5a14');
const AGUA = cor('#e8fbff');
const BRANCO = cor('#ffffff');
const ROSA = cor('#ff8fc4');
const LUZ = cor('#ffd23a');
const AMARELO = cor('#ffdc3a');
const LARANJA = cor('#ff8a1c');
const BOLHA = cor('#8b62d6');
const TINTA = cor('#4a1260');
const CHOQUE = cor('#5fe8ff');
const BREU = cor('#06233a');
const LINGUA = cor('#ff5f7e');
const FOGO = cor('#ff7a14');

export function criarZonas(palco, tempo) {
  const { cena } = palco;
  const chao = criarMarcas(cena, tempo, 90, { ordem: 1 });
  // perigo tem lote só dele: as minas e o fogo do jogador podem encher o outro
  const perigos = criarMarcas(cena, tempo, 90, { ordem: 1 });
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
  // brilho translúcido: brasas, halos e bolhas
  const halos = criarLote(cena, peca(esfera(1, 8, 6), '#ffffff'), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }), 200, { alfa: true, ordem: 5 });
  const estalos = criarLote(cena, peca(estrela(6, 0.3), '#ffffff'), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }), 60, { alfa: true, ordem: 7 });
  const tridentes = criarLote(cena, comBorda(juntar([
    peca(cilindro(0.16, 0.16, 3, 6), '#2fb5b9', { y: 1.3 }),
    peca(caixa(1.4, 0.24, 0.24), '#ffe27a', { y: 2.8 }),
    ...[-0.6, 0, 0.6].map((x) => peca(cone(0.22, x ? 0.95 : 1.35, 4), '#ffe27a', { x, y: x ? 3.35 : 3.55 })),
    peca(bola(0.26), '#ffd23f', { y: -0.1 }),
  ]), 0.09, '#0b3550'), toon(), 24);
  const lotes = [chao, perigos, avisos, chamas, barris, minas, luzes, faiscas, halos, estalos, tridentes];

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
  const aneis = criarAneis(cena, tempo);

  return {
    atualizar(mundo, t) {
      const camera = palco.camera;
      for (const l of lotes) l.limpar();
      aneis.limpar();
      const j = foco(mundo);
      for (const z of mundo.zonas) {
        if (z.acabou || Math.abs(z.x - j.x) > 70 || Math.abs(z.z - j.z) > 70) continue;
        const resta = Math.max(0, z.duracao - z.idade);
        const surge = Math.min(1, z.idade * 5 + 0.15);
        const some = Math.min(1, resta * 2);
        const fase = acaso(z.id);
        if (z.tipo === 'anel') aneis.por(z);
        else if (z.tipo === 'sombra') {
          // a sombra cresce enquanto o sapo desce
          const p = Math.min(1, z.idade / (z.duracao || 1));
          const r = z.raio * (0.6 + p * 0.7);
          chao.marca(MARCA.OLEO, z.x, z.z, r, r, 0, fase, BREU, 0.55);
          chao.marca(MARCA.ANEL, z.x, z.z, r * (2.2 - p), r * (2.2 - p), 0, 0.12, BRANCO, 0.9);
        } else if (z.tipo === 'lingua') {
          const ate = pontaDaLingua(z);
          const c = Math.cos(z.rumo), s = Math.sin(z.rumo);
          const x0 = z.x - (c * z.comprimento) / 2, z0 = z.z - (s * z.comprimento) / 2;
          const x1 = x0 + c * ate, z1 = z0 + s * ate;
          const y = alturaMar(x1, z1, t) + 1.1;
          faiscas.por((x0 + x1) / 2, y, (z0 + z1) / 2, ate + 0.2, 0.3, 0.55, -z.rumo, 0, 0, LINGUA);
          luzes.por(x1, y, z1, 0.62, 0.45, 0.62, 0, 0, 0, LINGUA);
          luzes.por(x1 + c * 0.2, y + 0.25, z1 + s * 0.2, 0.24, 0.18, 0.24, 0, 0, 0, ROSA);
        } else if (z.tipo === 'bola') {
          const p = Math.min(1, z.idade / (z.duracao || 1));
          // cuspida em arco de onde saiu; sem comprimento, é brasa que cai do céu
          const d = z.comprimento * (1 - p);
          const x = z.x + Math.cos(z.rumo) * d + (z.comprimento ? 0 : (1 - p) * 4);
          const zz = z.z + Math.sin(z.rumo) * d;
          const y = alturaMar(x, zz, t) + (z.comprimento ? 3.2 * (1 - p) + Math.sin(p * Math.PI) * 6 : 0.4 + 17 * (1 - p * p));
          const r = 0.72 * (1 + Math.sin(t * 30 + z.id) * 0.1);
          luzes.por(x, y, zz, r, r, r, t * 7, t * 5, 0, FOGO);
          halos.por(x, y, zz, r * 1.7, r * 1.7, r * 1.7, 0, 0, 0, LARANJA, 0.45);
          luzes.por(x - 0.1, y + 0.4, zz, r * 0.55, r * 0.55, r * 0.55, 0, 0, 0, AMARELO);
          for (let k = 1; k <= 4; k++) {
            const q = Math.max(0, p - k * 0.045);
            const dq = z.comprimento * (1 - q);
            const xq = z.x + Math.cos(z.rumo) * dq + (z.comprimento ? 0 : (1 - q) * 4);
            const zq = z.z + Math.sin(z.rumo) * dq;
            const yq = alturaMar(xq, zq, t) + (z.comprimento ? 3.2 * (1 - q) + Math.sin(q * Math.PI) * 6 : 0.4 + 17 * (1 - q * q));
            const e = r * (0.6 - k * 0.11);
            luzes.por(xq, yq, zq, e, e, e, k, 0, 0, k < 3 ? LARANJA : AMARELO);
          }
        } else if (z.tipo === 'aviso') {
          const p = z.duracao > 0 ? Math.min(1, z.idade / z.duracao) : 1;
          const entra = 0.9 + 0.1 * Math.min(1, z.idade * 8);
          if (z.forma === 'faixa') avisos.marca(MARCA.FAIXA, z.x, z.z, z.comprimento / 2, z.largura / 2 * entra, z.rumo, p, MAGENTA);
          else avisos.marca(MARCA.AVISO, z.x, z.z, z.raio * entra, z.raio * entra, 0, p, MAGENTA);
        } else if (z.tipo === 'geada') {
          // poça de gelo dos ramos: mancha clara e rala, sem tampar o que anda em cima
          chao.marca(MARCA.GEADA, z.x, z.z, z.raio * surge, z.raio * surge, 0, fase, CHOQUE, 0.4 * some);
        } else if (z.tipo === 'fogo' && z.poca) {
          // fogo de ramo: brasa rasa e três labaredas, para não virar tapete
          const R = z.raio * surge;
          chao.marca(MARCA.BRASA, z.x, z.z, R, R, 0, fase, BRASA, 0.55 * some);
          for (let k = 0; k < 3; k++) {
            const a = k * 2.1 + fase * 6;
            const x = z.x + Math.cos(a) * R * 0.45;
            const zz = z.z + Math.sin(a) * R * 0.45;
            const s = (0.6 + 0.3 * Math.sin(t * 7 + k * 2)) * surge * some;
            chamas.por(x, alturaMar(x, zz, t) + s * 0.35, zz, s, s * 1.2, s, 0, Math.sin(t * 6 + k) * 0.28);
          }
        } else if (z.tipo === 'fogo') {
          const R = z.raio * surge;
          chao.marca(MARCA.BRASA, z.x, z.z, R, R, 0, fase, BRASA, some);
          chao.marca(MARCA.ANEL, z.x, z.z, R * (1.02 + 0.04 * Math.sin(t * 9 + fase * 9)), R * 1.02, 0, 0.14, z.evoluido ? AMARELO : LARANJA, 0.85 * some);
          const n = Math.min(14, Math.max(5, Math.round(z.raio * z.raio * 0.75)));
          for (let k = 0; k < n; k++) {
            const a = k * 2.39996 + fase * 6;
            const d = Math.sqrt((k + 0.4) / n) * z.raio * 0.85;
            const x = z.x + Math.cos(a) * d;
            const zz = z.z + Math.sin(a) * d;
            // cada labareda nasce, estica, tomba e se apaga no seu tempo
            const u = (t * (1.1 + (k % 4) * 0.17) + acaso(z.id + k * 3)) % 1;
            const alto = Math.sin(u * Math.PI);
            const s = (0.95 + acaso(z.id + k) * 0.85) * surge * some * (0.55 + 0.45 * alto) * (z.evoluido ? 1.2 : 1);
            const y = alturaMar(x, zz, t);
            chamas.por(x, y + s * 0.35, zz, s * 0.95, s * (0.8 + alto * 0.85), s * 0.95, 0, Math.sin(t * 6 + k) * 0.28);
            // brasa subindo
            if (k % 2 === 0) {
              const v = (t * 0.8 + acaso(z.id + k * 7)) % 1;
              const e = 0.2 * (1 - v) * some * surge;
              luzes.por(x + Math.sin(t * 3 + k) * 0.5, y + 0.8 + v * 3.4, zz, e, e * 1.7, e, 0, 0, 0, v < 0.5 ? AMARELO : LARANJA);
            }
          }
        } else if (z.tipo === 'oleo') {
          chao.marca(MARCA.OLEO, z.x, z.z, z.raio * surge, z.raio * surge, 0, fase, OLEO, some);
          // bolhas grossas que incham e estouram
          for (let k = 0; k < 4; k++) {
            const volta = t * 0.7 + k * 0.27 + fase;
            const u = volta % 1;
            const s2 = z.id * 5 + k * 11 + Math.floor(volta);
            const a = acaso(s2) * 6.28;
            const d = acaso(s2 + 4) * z.raio * 0.65;
            const x = z.x + Math.cos(a) * d;
            const zz = z.z + Math.sin(a) * d;
            const y = alturaMar(x, zz, t) + 0.25;
            const e = 0.12 + 0.42 * u;
            if (u < 0.82) halos.por(x, y, zz, e * surge, e * 0.7 * surge, e * surge, 0, 0, 0, BOLHA, 0.75 * some);
            else chao.marca(MARCA.ANEL, x, zz, e * 1.7, e * 1.7, 0, 0.3, BOLHA, (1 - u) * 5 * some);
          }
        } else if (z.tipo === 'barril') {
          boiar(boia, z.x, z.z, fase * 6, t, { meioComprimento: 0.7, meiaLargura: 0.7, forca: 1.4 });
          const s = surge * (resta < 1.2 ? 1 + 0.12 * Math.sin(t * 25) : 1);
          barris.por(z.x, boia.position.y + 0.45, z.z, s, s, s, boia.rotation.y, boia.rotation.z + 0.22, boia.rotation.x);
          chao.marca(MARCA.ANEL, z.x, z.z, 1.25, 1.25, 0, 0.18, AGUA, 0.7 * surge);
          const u = (t * 0.7 + fase) % 1;
          chao.marca(MARCA.ANEL, z.x, z.z, 1 + u * 1.3, 1 + u * 1.3, 0, 0.1, AGUA, 0.5 * (1 - u) * surge);
          const y = boia.position.y + 1.62 * s;
          const f = 0.12 + 0.1 * acaso(Math.floor(t * 18) + z.id);
          luzes.por(z.x, y, z.z, f, f, f, 0, 0, 0, BRANCO);
          estalos.deFrente(camera, z.x, y, z.z + 0.1, f * 3.6, f * 3.6, t * 9, LUZ, 0.95);
        } else if (z.tipo === 'mina') {
          const y = alturaMar(z.x, z.z, t) + 0.15;
          minas.por(z.x, y, z.z, surge, surge, surge, fase * 6 + t * 0.4, Math.sin(t * 2 + fase * 9) * 0.15);
          chao.marca(MARCA.ANEL, z.x, z.z, 1.25, 1.25, 0, 0.18, AGUA, 0.6 * surge);
          const pisca = (t * 1.6 + fase) % 1;
          if (pisca < 0.35) {
            luzes.por(z.x, y + 1.02 * surge, z.z, 0.25, 0.25, 0.25, 0, 0, 0, LUZ);
            halos.por(z.x, y + 1.02 * surge, z.z, 0.6, 0.6, 0.6, 0, 0, 0, LUZ, 0.4);
          }
          chao.marca(MARCA.ANEL, z.x, z.z, 0.9 + pisca, 0.9 + pisca, 0, 0.12, LUZ, 0.6 * (1 - pisca) * surge);
        } else if (z.tipo === 'choque') {
          perigos.marca(MARCA.PERIGO, z.x, z.z, z.raio * surge, z.raio * surge, 0, 0, MAGENTA, some);
          const passo = Math.floor(t * 14);
          const meio = alturaMar(z.x, z.z, t) + 1.1;
          const pulsa = 0.55 + 0.25 * acaso(passo + z.id);
          halos.por(z.x, meio, z.z, pulsa * 1.7, pulsa * 1.7, pulsa * 1.7, 0, 0, 0, ROSA, 0.45 * some);
          luzes.por(z.x, meio, z.z, pulsa * 0.7, pulsa * 0.7, pulsa * 0.7, 0, 0, 0, BRANCO);
          for (let k = 0; k < 6; k++) {
            const s = z.id * 13 + passo * 7 + k * 31;
            const a = k * 1.047 + acaso(s) * 0.9;
            const d = z.raio * (0.6 + 0.4 * acaso(s + 9));
            const x = z.x + Math.cos(a) * d;
            const zz = z.z + Math.sin(a) * d;
            const y = alturaMar(x, zz, t) + 0.3;
            zigzag(z.x, meio, z.z, x, y, zz, k % 2 ? 0.2 : 0.3, k % 2 ? BRANCO : ROSA, s);
            if (k % 2) estalos.deFrente(camera, x, y + 0.2, zz, 0.7, 0.7, s, ROSA, 0.95);
          }
        } else if (z.tipo === 'mira') {
          avisos.marca(MARCA.FAIXA, z.x, z.z, z.comprimento / 2, z.largura / 2, z.rumo, z.duracao > 0 ? Math.min(1, z.idade / z.duracao) : 1, MAGENTA);
        } else if (z.tipo === 'tinta') {
          const voo = Math.min(1, z.idade / 0.7);
          if (voo < 1) {
            const x = z.x + Math.cos(z.rumo) * z.comprimento * (1 - voo);
            const zz = z.z + Math.sin(z.rumo) * z.comprimento * (1 - voo);
            luzes.por(x, alturaMar(x, zz, t) + 1 + voo * (1 - voo) * 14, zz, 0.6, 0.6, 0.6, 0, 0, 0, TINTA);
            perigos.marca(MARCA.ANEL, z.x, z.z, z.raio, z.raio, 0, 0.12, MAGENTA, 0.8);
          } else {
            const r = z.raio * Math.min(1, 0.6 + (z.idade - 0.7) * 2);
            perigos.marca(MARCA.OLEO, z.x, z.z, r, r, 0, fase, TINTA, some * 0.85);
            perigos.marca(MARCA.ANEL, z.x, z.z, r, r, 0, 0.09, MAGENTA, some * 0.9);
          }
        } else if (z.tipo === 'tridente') {
          const y = alturaMar(z.x, z.z, t);
          const s = (z.evoluido ? 1.35 : 1) * some;
          // cai cravando e treme enquanto descarrega
          const cai = Math.max(0, 1 - z.idade * 7) * 3;
          tridentes.por(z.x, y + cai, z.z, s, s, s, fase * 6, Math.sin(t * 38 + z.id) * 0.03, 0.14);
          chao.marca(MARCA.ANEL, z.x, z.z, z.raio * surge, z.raio * surge, 0, 0.07, CHOQUE, 0.75 * some);
          chao.marca(MARCA.ANEL, z.x, z.z, z.raio * ((t * 1.7 + fase) % 1), z.raio * ((t * 1.7 + fase) % 1), 0, 0.14, AGUA, 0.5 * some);
          const passo = Math.floor(t * 16);
          for (let k = 0; k < 3; k++) {
            const semente = z.id * 17 + passo * 5 + k * 29;
            const a = acaso(semente) * 6.28;
            zigzag(z.x, y + 3.4 * s, z.z, z.x + Math.cos(a) * 2, y + 0.3, z.z + Math.sin(a) * 2, 0.14, k ? CHOQUE : BRANCO, semente);
          }
          if (z.evoluido) for (const o of mundo.zonas) if (ligados(z, o)) {
            const yo = alturaMar(o.x, o.z, t);
            zigzag(z.x, y + 3.6, z.z, o.x, yo + 3.6, o.z, 0.4, CHOQUE, z.id * 7 + passo);
            zigzag(z.x, y + 3.6, z.z, o.x, yo + 3.6, o.z, 0.16, BRANCO, z.id * 7 + passo);
          }
        } else if (z.tipo === 'redemoinho') {
          const r = z.raio * surge * (0.35 + 0.65 * some);
          perigos.marca(MARCA.REDEMOINHO, z.x, z.z, r, r, 0, 0, MAGENTA, some);
          // espuma arrastada em espiral para o fundo
          for (let k = 0; k < 16; k++) {
            const u = (t * 0.55 + k / 16) % 1;
            const d = r * (1 - u);
            const a = k * 2.4 + t * 1.8 + u * 4;
            const x = z.x + Math.cos(a) * d;
            const zz = z.z + Math.sin(a) * d;
            const s = 0.32 * (1 - u * 0.7);
            // esticada no sentido do giro
            luzes.por(x, alturaMar(x, zz, t) + 0.35, zz, s * 2.2, s * 0.6, s * 0.6, -a - 1.9, 0, 0, AGUA);
          }
        }
      }
      for (const l of lotes) l.fechar();
    },
  };
}
