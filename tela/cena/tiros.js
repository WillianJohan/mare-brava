// Projéteis, zonas e coletáveis. Só lê o estado.
import { navioDe } from '../../nucleo/frota.js';
import { foco } from './foco.js';
import { THREE, toon, peca, juntar, alturaMar } from './base.js';
import { criarColetaveis } from './efeitos/coletaveis.js';
import { bola, caixa, cilindro, comBorda, cone, esfera, sombrear, toro } from './efeitos/formas.js';
import { MARCA, criarLote, criarMarcas } from './efeitos/lote.js';
import { criarZonas } from './efeitos/zonas.js';

const cor = (c) => new THREE.Color(c);
const MAGENTA = cor('#ff2e88');
const SOMBRA = cor('#06283d');
const RASTRO = cor('#fff0c0');
const RASTRO_INIMIGO = cor('#ff4a9c');
const EVOLUIDO = cor('#fff08a');
const PI = Math.PI;
const BASE = 1.2; // altura de voo

export function criarTiros(palco) {
  const { cena } = palco;
  const tempo = { value: 0 };
  const zonas = criarZonas(palco, tempo);
  const coletaveis = criarColetaveis(palco, tempo);
  const plano = () => new THREE.MeshBasicMaterial({ vertexColors: true });
  const lote = (geo, n, material = toon(), opcoes) => criarLote(cena, geo, material, n, opcoes);

  const redonda = (tinta, geo) => sombrear(juntar([peca(geo, tinta)]));
  // bala do jogador: quente e clara, com borda laranja
  const balas = lote(comBorda(redonda('#fff3b8', bola(1, 0)), 0.3, '#f0760f'), 400, plano());
  // bala inimiga: magenta vivo, maior, contorno claro
  const inimigas = lote(comBorda(redonda('#ff2e88', new THREE.OctahedronGeometry(1, 1)), 0.24, '#ffeaf5', 0.38, '#7a0a45'), 300, plano());
  const notas = lote(comBorda(sombrear(juntar([
    peca(esfera(0.62, 6, 4), '#ff2e88', { x: -0.3, y: -0.45, sy: 0.82 }),
    peca(caixa(0.22, 1.5, 0.22), '#ff2e88', { x: 0.2, y: 0.32 }),
    peca(caixa(0.75, 0.3, 0.2), '#ff2e88', { x: 0.52, y: 0.88, rz: -0.55 }),
  ])), 0.16, '#ffeaf5', 0.26, '#7a0a45'), 120, plano());

  // rastro: cone deitado que afina para trás
  const cauda = cone(0.5, 1, 5).rotateZ(PI / 2).translate(-0.5, 0, 0);
  const rastros = lote(juntar([peca(cauda, '#ffffff')]), 420, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false }), { ordem: 3 });

  const haste = (l, r, tinta, lados = 6) => peca(cilindro(r, r, l, lados), tinta, { rz: PI / 2 });
  const ponta = (x, r, h, tinta) => peca(cone(r, h, 5), tinta, { x, rz: -PI / 2 });
  const pena = (x, t, tinta) => [peca(caixa(0.5, t * 2, 0.07), tinta, { x }), peca(caixa(0.5, 0.07, t * 2), tinta, { x })];
  const virotes = lote(comBorda(juntar([haste(2.1, 0.16, '#a8652c'), ponta(1.35, 0.42, 0.8, '#ffe27a'), ...pena(-0.85, 0.34, '#fff3d6')]), 0.07, '#4a2408'), 80);
  const arpoes = lote(comBorda(juntar([
    haste(2.3, 0.12, '#d9a45a'), ponta(1.45, 0.36, 0.75, '#e8f0ff'),
    peca(caixa(0.6, 0.12, 0.12), '#e8f0ff', { x: 0.95, z: 0.26, ry: 0.65 }),
    peca(caixa(0.6, 0.12, 0.12), '#e8f0ff', { x: 0.95, z: -0.26, ry: -0.65 }),
    peca(toro(0.24, 0.09, 3, 6), '#ff9a2a', { x: -1.25 }),
  ]), 0.06, '#27304a'), 40);
  const flechas = lote(comBorda(juntar([haste(1.3, 0.07, '#ffdf9a', 3), ponta(0.8, 0.2, 0.4, '#ffffff'), ...pena(-0.55, 0.22, '#ffae34')]), 0.05, '#6b3207'), 160);
  const estilhacos = lote(juntar([peca(new THREE.OctahedronGeometry(1, 0), '#d8fbff', { sx: 0.8, sy: 0.28, sz: 0.28 })]), 80, plano());
  const jarros = lote(comBorda(juntar([
    peca(esfera(0.6, 7, 5), '#d9743a'),
    peca(cilindro(0.22, 0.3, 0.45, 7), '#e8935a', { y: 0.68 }),
    peca(toro(0.6, 0.08, 3, 8), '#7a3318', { rx: PI / 2 }),
    peca(cone(0.3, 0.7, 6), '#ffb21e', { y: 1.22 }),
    peca(cone(0.16, 0.45, 5), '#fff07a', { y: 1.12, z: 0.16 }),
  ]), 0.07, '#3a1408'), 40);
  const granadas = lote(comBorda(juntar([
    peca(esfera(0.65, 7, 5), '#3b3550'),
    peca(toro(0.66, 0.11, 3, 8), '#ff9a2a', { rx: PI / 2 }),
    peca(cilindro(0.2, 0.2, 0.25, 6), '#c9ced8', { y: 0.68 }),
    peca(bola(0.22), '#ffe25a', { y: 0.95 }),
  ]), 0.09, '#fff0d0'), 60);
  const ancoras = lote(comBorda(juntar([
    // a haste aponta para o navio (-x) e os braços para fora
    peca(caixa(1.7, 0.34, 0.34), '#6c7a94', { x: -0.25 }),
    peca(toro(0.8, 0.2, 5, 10, PI), '#8a9ab8', { x: -0.05, rz: -PI / 2, rx: PI / 2 }),
    peca(cone(0.34, 0.6, 4), '#e4ebf7', { x: -0.05, z: 0.8, rz: PI / 2 }),
    peca(cone(0.34, 0.6, 4), '#e4ebf7', { x: -0.05, z: -0.8, rz: PI / 2 }),
    peca(caixa(0.26, 0.26, 1.2), '#8a9ab8', { x: -0.8 }),
    peca(toro(0.32, 0.11, 5, 9), '#e4ebf7', { x: -1.3, rx: PI / 2 }),
  ]), 0.1, '#1b1430'), 12);
  const elos = lote(juntar([peca(toro(0.27, 0.09, 4, 7), '#b9c4da', { rx: PI / 2, sx: 1.35 })]), 160);
  const aves = lote(comBorda(juntar([
    peca(bola(0.5, 1), '#ffffff', { sx: 1.35, sy: 0.8, sz: 0.8 }),
    peca(bola(0.33, 1), '#ffffff', { x: 0.65, y: 0.24 }),
    peca(cone(0.14, 0.42, 5), '#ff9a1f', { x: 1.08, y: 0.2, rz: -PI / 2 }),
    peca(cone(0.3, 0.6, 4), '#dfe8f2', { x: -0.85, rz: PI / 2, sz: 1.4, sy: 0.35 }),
    peca(bola(0.08), '#1b1430', { x: 0.86, y: 0.36, z: 0.22 }),
    peca(bola(0.08), '#1b1430', { x: 0.86, y: 0.36, z: -0.22 }),
  ]), 0.06, '#4a3a2a'), 24);
  // asa do lado +z, dobradiça na origem; a outra é espelhada
  const asas = lote(comBorda(juntar([
    peca(caixa(0.62, 0.12, 0.75), '#ffffff', { z: 0.38 }),
    peca(caixa(0.4, 0.1, 0.55), '#ffb347', { x: -0.14, z: 0.98, ry: -0.3 }),
  ]), 0.05, '#4a3a2a'), 48);
  const chao = criarMarcas(cena, tempo, 300, { ordem: 2, gomos: 2 });
  const lotes = [balas, inimigas, notas, rastros, virotes, arpoes, flechas, estilhacos, jarros, granadas, ancoras, elos, aves, asas, chao];

  function corrente(j, x, y, z) {
    const x0 = j.x;
    const z0 = j.z;
    const y0 = alturaMar(x0, z0, tempo.value) + 1.3 * (j.escala ?? 1);
    const dx = x - x0;
    const dz = z - z0;
    const d = Math.hypot(dx, dz);
    const rumo = Math.atan2(dz, dx);
    const inicio = (j.largura ?? 2) * 0.45;
    const n = Math.min(24, Math.floor((d - inicio - 1.2) / 0.52));
    for (let k = 0; k < n; k++) {
      const u = (inicio + k * 0.52) / d;
      elos.por(x0 + dx * u, y0 + (y - y0) * u - Math.sin(u * PI) * 0.45, z0 + dz * u, 1, 1, 1, -rumo, 0, k % 2 ? PI / 2 : 0);
    }
  }

  function projetil(p, mundo, t) {
    // corrente e aves saem do navio de quem atirou; o que se desenha é o que está perto da câmera
    const j = mundo.duelo && p.autor ? navioDe(mundo, p.autor) : mundo.jogador;
    const perto = foco(mundo);
    let { x, z } = p;
    let y;
    let inclina = 0;
    const rumo = p.vx || p.vz ? Math.atan2(p.vz, p.vx) : p.rumo;
    if (p.arco) {
      const { de, para, altura = 6 } = p.arco;
      const u = Math.min(1, Math.max(0, p.arco.t));
      x = de.x + (para.x - de.x) * u;
      z = de.z + (para.z - de.z) * u;
      y = alturaMar(x, z, t) + BASE + altura * 4 * u * (1 - u);
      inclina = Math.atan2(altura * 4 * (1 - 2 * u), Math.hypot(para.x - de.x, para.z - de.z) || 1);
      const s = 0.5 + 0.7 * u;
      chao.marca(MARCA.SOMBRA, x, z, s, s, 0, 0, p.dono === 'inimigo' ? MAGENTA : SOMBRA, p.dono === 'inimigo' ? 0.6 : 0.35);
      // onde vai cair
      chao.marca(MARCA.ANEL, para.x, para.z, 1.6 - u * 0.6, 1.6 - u * 0.6, 0, 0.22, p.dono === 'inimigo' ? MAGENTA : RASTRO, 0.3 + u * 0.45);
    } else y = alturaMar(x, z, t) * 0.5 + BASE;
    if (Math.abs(x - perto.x) > 70 || Math.abs(z - perto.z) > 70) return;
    const vel = Math.hypot(p.vx, p.vz);
    const inimigo = p.dono === 'inimigo';
    const k = p.evoluido ? 1.25 : 1;
    // carta Bala gorda: 1 no tiro normal. Os compridos engrossam mais do que esticam
    const g = Math.max(1, (p.raio || 0.35) / 0.35);
    const longo = 1 + (g - 1) * 0.4;
    const nasce = Math.min(1, 0.45 + p.idade * 7);
    const rastro = (comprimento, grosso, tinta = RASTRO, recuo = 0.2) => {
      if (vel < 2 || p.arco) return;
      const c = Math.min(comprimento, 0.3 + p.idade * vel);
      rastros.por(x - Math.cos(rumo) * recuo, y, z - Math.sin(rumo) * recuo, c, grosso, grosso, -rumo, 0, 0, tinta);
    };
    const reto = (l, s = k * nasce) => l.por(x, y, z, s * longo, s * g, s * g, -rumo, inclina);

    switch (p.tipo) {
      case 'bala-inimiga': {
        const s = Math.max(0.58, p.raio * 1.5) * (1 + 0.09 * Math.sin(t * 16 + p.id));
        inimigas.por(x, y, z, s, s, s, -rumo);
        rastro(1.6, s * 1.1, RASTRO_INIMIGO, s);
        chao.marca(MARCA.SOMBRA, x, z, s, s, 0, 0, MAGENTA, 0.38);
        break;
      }
      case 'nota': {
        const s = Math.max(0.8, p.raio * 1.8);
        notas.deFrente(palco.camera, x, y + 0.3 + Math.sin(t * 9 + p.id) * 0.2, z, s, s, Math.sin(t * 7 + p.id) * 0.3);
        chao.marca(MARCA.SOMBRA, x, z, s * 0.8, s * 0.8, 0, 0, MAGENTA, 0.38);
        break;
      }
      case 'virote': reto(virotes); rastro(3.5, 0.5 * k * g, p.evoluido ? EVOLUIDO : RASTRO, longo); break;
      case 'arpao': reto(arpoes); rastro(2.6, 0.3 * g, RASTRO, 1.3 * longo); break;
      case 'flecha': reto(flechas, 1.05 * k * nasce); rastro(1.6, 0.18 * g, RASTRO, 0.6 * longo); break;
      case 'estilhaco': reto(estilhacos, 0.8); break;
      case 'jarro': jarros.por(x, y, z, 1, 1, 1, -rumo, -t * 6 - p.id); break;
      case 'granada': granadas.por(x, y, z, k, k, k, t * 5, t * 7 + p.id); break;
      case 'ancora': {
        const fora = Math.atan2(z - j.z, x - j.x);
        const s = Math.max(1, (p.area || p.raio) * 0.85) * k;
        ancoras.por(x, y, z, s, s, s, -fora);
        corrente(j, x - Math.cos(fora) * 1.35 * s, y, z - Math.sin(fora) * 1.35 * s);
        chao.marca(MARCA.ANEL, x, z, 1.5 * s, 1.5 * s, 0, 0.2, RASTRO, 0.45);
        break;
      }
      case 'ave': {
        const frente = vel > 0.5 ? rumo : Math.atan2(x - j.x, j.z - z);
        const s = (p.evoluido ? 1.5 : 1.05) * nasce;
        const ya = y + 1.2 + Math.sin(t * 3 + p.id) * 0.35;
        const bate = Math.sin(t * 13 + p.id * 2) * 0.75;
        aves.por(x, ya, z, s, s, s, -frente);
        const lx = -Math.sin(frente) * 0.3 * s;
        const lz = Math.cos(frente) * 0.3 * s;
        asas.por(x + lx, ya + 0.05, z + lz, s, s, s, -frente, 0, -bate);
        asas.por(x - lx, ya + 0.05, z - lz, s, s, s, PI - frente, 0, -bate);
        chao.marca(MARCA.SOMBRA, x, z, 0.65 * s, 0.65 * s, 0, 0, SOMBRA, 0.25);
        break;
      }
      default: {
        if (inimigo) {
          const s = Math.max(0.58, p.raio * 1.5);
          inimigas.por(x, y, z, s, s, s, -rumo);
          break;
        }
        const chumbo = p.tipo === 'chumbo';
        const s = (chumbo ? 0.23 : 0.42) * k * nasce;
        balas.por(x, y, z, s * g, s * g, s * g, -rumo);
        rastro(chumbo ? 0.9 : 1.7, s * g * 1.5, p.evoluido ? EVOLUIDO : RASTRO, s * g);
      }
    }
  }

  return {
    atualizar(mundo, dt, t) {
      tempo.value = t;
      for (const l of lotes) l.limpar();
      for (const p of mundo.projeteis) projetil(p, mundo, t);
      for (const l of lotes) l.fechar();
      zonas.atualizar(mundo, t);
      coletaveis.atualizar(mundo, t);
    },
    reagir() {},
    recomecar() {},
  };
}
