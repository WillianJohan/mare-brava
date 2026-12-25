// Projéteis, zonas e coletáveis. Só lê o estado.
import { navioDe } from '../../nucleo/frota.js';
import { foco } from './foco.js';
import { THREE, toon, peca, juntar, alturaMar } from './base.js';
import { criarColetaveis } from './efeitos/coletaveis.js';
import { bola, caixa, cilindro, comBorda, cone, esfera, sombrear, toro } from './efeitos/formas.js';
import { MARCA, criarLote, criarMarcas } from './efeitos/lote.js';
import { criarRastros } from './efeitos/rastros.js';
import { criarZonas } from './efeitos/zonas.js';

const cor = (c) => new THREE.Color(c);
const MAGENTA = cor('#ff2e88');
const SOMBRA = cor('#06283d');
const RASTRO = cor('#fff0c0');
const BRASA = cor('#ff8a1c');
const RASTRO_INIMIGO = cor('#ff4a9c');
const EVOLUIDO = cor('#fff08a');
const FOGO = cor('#ffb21e');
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

  // rastro do tiro inimigo: cone deitado que afina para trás
  const cauda = cone(0.5, 1, 5).rotateZ(PI / 2).translate(-0.5, 0, 0);
  const rastros = lote(juntar([peca(cauda, '#ffffff')]), 300, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false }), { ordem: 3 });
  const efeitos = criarRastros(cena, palco.camera);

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
  // Leme bumerangue: deitado, rodando
  const lemes = lote(comBorda(juntar([
    peca(toro(0.72, 0.15, 4, 12), '#c98a4b', { rx: PI / 2 }),
    peca(bola(0.26, 1), '#ffd23f'),
    ...[0, 1, 2, 3].map((k) => peca(caixa(2.2, 0.14, 0.14), '#e2a45c', { ry: (k * PI) / 4 })),
    ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => peca(bola(0.16), '#fff0c0', { x: Math.cos((k * PI) / 4) * 1.14, z: Math.sin((k * PI) / 4) * 1.14 })),
  ]), 0.08, '#4a2408'), 16);
  const tridentes = lote(comBorda(juntar([
    haste(2.2, 0.13, '#2fb5b9'), peca(caixa(0.2, 0.18, 1.1), '#ffe27a', { x: 1.05 }),
    ...[-0.46, 0, 0.46].map((z) => peca(cone(0.17, z ? 0.7 : 1, 4), '#ffe27a', { x: z ? 1.45 : 1.6, z, rz: -PI / 2 })),
    peca(bola(0.22), '#ffd23f', { x: -1.15 }),
  ]), 0.08, '#0b3550'), 16);
  const cocos = lote(comBorda(juntar([
    peca(bola(0.62, 1), '#8a5a34'),
    ...[[0.55, 0.2, 0], [0.45, 0.2, 0.34], [0.45, 0.2, -0.34]].map(([x, y, z]) => peca(bola(0.13), '#2b1608', { x, y, z })),
  ]), 0.1, '#fff0d0'), 60);
  const rochas = lote(comBorda(juntar([
    peca(new THREE.DodecahedronGeometry(1, 0), '#5a2a1a'),
    peca(bola(0.45), '#ffb21e', { x: 0.62, y: 0.35 }), peca(bola(0.36), '#ff6a12', { x: -0.3, y: 0.7, z: 0.4 }), peca(bola(0.36), '#ffe14a', { y: -0.2, z: -0.75 }),
  ]), 0.14, '#ff8a1c'), 30, plano());
  // tiro dos fantasmas
  const espectros = lote(comBorda(redonda('#e9feff', bola(1, 0)), 0.4, '#35b6ff'), 140, plano());
  // labaredas do rastro do meteoro, sem contorno
  const brasas = lote(redonda('#ffffff', bola(1, 1)), 200, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }), { alfa: true, ordem: 4 });
  const chao = criarMarcas(cena, tempo, 300, { ordem: 2, gomos: 2 });
  const lotes = [balas, inimigas, notas, rastros, virotes, arpoes, flechas, estilhacos, jarros, granadas, ancoras, elos, aves, asas, lemes, tridentes, cocos, rochas, espectros, brasas, chao, ...efeitos.lotes];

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
    if (p.tipo === 'meteoro' && p.arco) return meteoro(p, t);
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
    const rastro = (comprimento, grosso, recuo) => {
      if (vel < 2 || p.arco) return;
      const c = Math.min(comprimento, 0.3 + p.idade * vel);
      rastros.por(x - Math.cos(rumo) * recuo, y, z - Math.sin(rumo) * recuo, c, grosso, grosso, -rumo, 0, 0, RASTRO_INIMIGO);
    };
    if (!inimigo) efeitos.desenhar(p, x, y, z, rumo, vel, j, t);
    const reto = (l, s = k * nasce) => l.por(x, y, z, s * longo, s * g, s * g, -rumo, inclina);

    switch (p.tipo) {
      case 'bala-inimiga': {
        const s = Math.max(0.58, p.raio * 1.5) * (1 + 0.09 * Math.sin(t * 16 + p.id));
        inimigas.por(x, y, z, s, s, s, -rumo);
        rastro(1.6, s * 1.1, s);
        chao.marca(MARCA.SOMBRA, x, z, s, s, 0, 0, MAGENTA, 0.38);
        break;
      }
      case 'espinho': {
        inimigas.por(x, y, z, 1.5, 0.45, 0.45, -rumo);
        chao.marca(MARCA.SOMBRA, x, z, 0.5, 0.5, 0, 0, MAGENTA, 0.38);
        break;
      }
      case 'nota': {
        const s = Math.max(0.8, p.raio * 1.8);
        notas.deFrente(palco.camera, x, y + 0.3 + Math.sin(t * 9 + p.id) * 0.2, z, s, s, Math.sin(t * 7 + p.id) * 0.3);
        chao.marca(MARCA.SOMBRA, x, z, s * 0.8, s * 0.8, 0, 0, MAGENTA, 0.38);
        break;
      }
      case 'virote': reto(virotes); break;
      case 'arpao': reto(arpoes); break;
      case 'flecha': reto(flechas, 1.05 * k * nasce); break;
      case 'estilhaco': reto(estilhacos, 0.8); break;
      case 'leme': {
        const s = (p.raio / 1.9) * nasce; // do tamanho do que fere
        lemes.por(x, y, z, s, s, s, t * 13 + p.id);
        chao.marca(MARCA.ANEL, x, z, 1.5 * s, 1.5 * s, 0, 0.2, p.evoluido ? EVOLUIDO : RASTRO, 0.5);
        break;
      }
      case 'tridente': reto(tridentes); break;
      case 'coco': {
        const s = (p.evoluido ? 1.1 : 0.78) * nasce * g;
        cocos.por(x, y, z, s, s, s, -rumo, -t * 14);
        break;
      }
      case 'espectro':
        espectros.por(x, y, z, 0.5, 0.5, 0.5, -rumo);
        break;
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
        // brasa do metralha evoluído: a bala também muda de cor
        balas.por(x, y, z, s * g, s * g, s * g, -rumo, 0, 0, chumbo && p.evoluido && vel < 45 ? BRASA : null);
      }
    }
  }

  // cai do alto, em chamas, deixando um rastro
  function meteoro(p, t) {
    const { de, para } = p.arco;
    const u = Math.min(1, Math.max(0, p.arco.t));
    const ponto = (v) => [de.x + (para.x - de.x) * v, alturaMar(para.x, para.z, t) + 26 * (1 - v ** 1.6), de.z + (para.z - de.z) * v];
    const [x, y, z] = ponto(u);
    rochas.por(x, y, z, 1.5, 1.5, 1.5, t * 6 + p.id, t * 4, 0);
    brasas.por(x, y, z, 2.3, 2.3, 2.3, t * 8, 0, 0, FOGO, 0.5);
    for (let k = 1; k <= 9; k++) {
      const [rx, ry, rz] = ponto(Math.max(0, u - k * 0.028));
      const g = 1.6 - k * 0.14 + Math.sin(t * 30 + k * 2 + p.id) * 0.18;
      const treme = Math.sin(t * 23 + k * 5) * 0.25;
      brasas.por(rx + treme, ry, rz - treme, g, g, g, t * 9 + k, k, 0, k < 3 ? EVOLUIDO : k < 6 ? FOGO : BRASA, 0.9 - k * 0.08);
    }
    chao.marca(MARCA.SOMBRA, para.x, para.z, p.area * u * 0.7, p.area * u * 0.7, 0, 0, SOMBRA, 0.35);
    chao.marca(MARCA.ANEL, para.x, para.z, p.area * (1.4 - u * 0.5), p.area * (1.4 - u * 0.5), 0, 0.12, FOGO, 0.4 + u * 0.5);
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
