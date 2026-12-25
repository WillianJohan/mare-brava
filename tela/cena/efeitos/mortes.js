// Cada família de bicho se desfaz do seu jeito; elite e chefe ganham sequência própria.
import { MARCA } from './lote.js';
import { C } from './cores.js';
import { TAU, r } from './motor.js';
import { navioDe } from '../../../nucleo/frota.js';

export const NAVIOS = new Set(['bote', 'brulote', 'canhoneira', 'holandes', 'jangada', 'corsario', 'capitao', 'fantasma']);
const CARNE = { piranha: C.cinzaBicho, caranguejo: C.laranjaBicho, gaivota: C.fumacaClara, aguaviva: C.roxo, tartaruga: C.verdeBicho, sereia: C.verdeBicho, tentaculo: C.violeta, kraken: C.violeta, leviata: C.verdeBicho, tubarao: C.azulTubarao, megalodonte: C.ardosia, reicaranguejo: C.laranjaBicho,
  jacare: C.verdeBicho, sapo: C.sapo, dragonete: C.dragonete, pinguim: C.fumacaClara, dragao: C.dragao,
  espada: C.espada, baiacu: C.baiacu, enguia: C.enguia, polvinho: C.polvinho, arraia: C.arraia, fantasma: C.fantasma };
// pelo nome, para bicho novo cair numa família sem precisar de cadastro
const FAMILIAS = [
  ['ave', /pinguim|dragonete|gaivota|pelicano|albatroz|morcego/],
  ['gelatina', /sapo|agua|polv|lula|kraken|tentaculo|medusa|geleia/],
  ['casca', /carangu|tartaruga|lagost|ostra|concha|siri|caracol/],
  ['peixe', /piranha|tubar|peixe|baiacu|enguia|arraia|raia|megalodonte|espada|moreia/],
];
const familiaDe = (tipo = '') => (NAVIOS.has(tipo) ? 'navio' : FAMILIAS.find(([, re]) => re.test(tipo))?.[0] ?? 'carne');

export function criarMortes(motor, explosoes, tremer) {
  const bolhas = (x, z, R, n, c = C.agua) => {
    for (let i = 0; i < n; i++) {
      const p = motor.novo('luz', x + r(-R, R) * 0.8, r(0.2, 1), z + r(-R, R) * 0.8, c, R * 0.08, R * r(0.18, 0.34), r(0.35, 0.7));
      p.vy = r(1.2, 3); p.alfa = 0.6; p.atraso = r(0, 0.18); p.some = 0.2; p.mole = 0.15;
    }
  };
  const carne = (x, z, R, c, n) => motor.pedacos('bola', x, 0.9, z, c, n, 8, R * 0.22);
  // um pedaço só, grande, que sobe girando para se ler o que era
  const trofeu = (nome, x, z, c, s, giro = 9) => {
    const p = motor.novo(nome, x, 1.4, z, c, s, s, r(0.7, 0.9));
    p.vy = r(8, 11); p.vx = r(-2.5, 2.5); p.vz = r(-2.5, 2.5); p.g = 24; p.wy = giro; p.wx = r(-3, 3); p.some = 0.25;
    return p;
  };

  const FIM = {
    peixe(x, z, R, c, n, tipo) {
      const s = Math.min(2.2, R * 0.95);
      trofeu('espinha', x, z, C.osso, s);
      bolhas(x, z, R, n(5));
      carne(x, z, R, c, n(3));
      motor.respingo(x, z, n(6), 7, R * 0.26);
    },
    casca(x, z, R, c, n) {
      trofeu('casco', x, z, c, R * 0.75, 4).wx = r(6, 10);
      motor.pedacos('lasca', x, 1, z, c, n(5), 9, R * 0.24);
      motor.pedacos('lasca', x, 1, z, C.osso, n(2), 7, R * 0.18);
      motor.respingo(x, z, n(5), 7, R * 0.26);
    },
    gelatina(x, z, R, c, n) {
      for (let i = 0; i < n(7); i++) {
        const a = r(0, TAU);
        const v = r(2, 7);
        const s = R * r(0.18, 0.36);
        const p = motor.novo('luz', x, 0.9, z, i % 3 ? c : C.roxo, s, s * 0.7, r(0.45, 0.7));
        p.vx = Math.cos(a) * v; p.vz = Math.sin(a) * v; p.vy = r(3, 8); p.g = 20; p.alfa = 0.82; p.mole = 0.4; p.mar = true;
      }
      motor.anel(x, z, R * 0.3, R * 2, 0.45, c, 0.5, 0.7);
      motor.respingo(x, z, n(5), 6, R * 0.24);
    },
    ave(x, z, R, c, n) {
      for (let i = 0; i < n(12); i++) {
        const a = r(0, TAU);
        const v = r(2, 7);
        const s = r(0.3, 0.6);
        const p = motor.girar(motor.novo('papel', x, 1.8, z, i % 4 ? C.branco : C.fumaca, s, s, r(0.8, 1.2)), 7);
        p.vx = Math.cos(a) * v; p.vz = Math.sin(a) * v; p.vy = r(1, 6); p.g = 6; p.arrasto = 2.5; p.ey = 0.6;
      }
      motor.respingo(x, z, n(4), 6, R * 0.22);
    },
    navio(x, z, R, c, n, tipo) {
      motor.pedacos('lasca', x, 1, z, C.madeira, n(6), 9, R * 0.26);
      motor.pedacos('lasca', x, 1, z, C.madeiraEscura, n(4), 7, R * 0.22);
      // chapéu voando e um barril rolando
      if (tipo !== 'jangada' || Math.random() < 0.5) trofeu('chapeu', x, z, C.branco, Math.min(1.5, R * 0.6), 11).vy = r(11, 14);
      motor.fumaca(x, 1.2, z, C.fumaca, n(2), R * 0.4, R * 0.45);
      motor.respingo(x, z, n(7), 7, 0.3);
      if (tipo === 'brulote') explosoes.explosao(x, z, R * 2);
    },
    carne(x, z, R, c, n) {
      carne(x, z, R, c, n(6));
      bolhas(x, z, R, n(3));
      motor.respingo(x, z, n(8), 7.5, R * 0.28);
    },
  };

  function elite(x, z, R) {
    motor.parar(0.09);
    motor.clarao(x, 1.8, z, C.amarelo, R * 2.2, 0, 0.1);
    explosoes.explosao(x, z, R * 1.5);
    motor.faiscas(x, 2, z, C.amarelo, 14, 30, 1.2);
    motor.anel(x, z, R, R * 4.5, 0.6, C.amarelo, 0.1, 1);
    motor.anel(x, z, R, R * 3.5, 0.7, C.creme, 0.06, 0.9, MARCA.ANEL, 0.16);
    const luz = motor.novo('coluna', x, 0, z, C.ouro, R * 0.8, R * 0.2, 0.7);
    luz.ey = 9; luz.alfa = 0.45;
    for (let i = 0; i < 14; i++) {
      const p = motor.novo('estrela', x + r(-R, R) * 1.3, r(0.5, 2), z + r(-R, R) * 1.3, i % 3 ? C.amarelo : C.branco, r(0.4, 0.9), 0.1, r(0.5, 0.9));
      p.vy = r(3, 8); p.arrasto = 1.5; p.wz = r(-5, 5); p.atraso = r(0.08, 0.3);
    }
  }

  return {
    morte(e) {
      const R = Math.max(0.7, e.raio);
      const grande = e.chefe || e.elite;
      const porte = e.chefe ? 2.2 : e.elite ? 1.5 : 1;
      // mar cheio: só o estalo e as bolhas
      if (motor.carga > 420 && !grande) { motor.clarao(e.x, 1.2, e.z, C.creme, R * 0.8); bolhas(e.x, e.z, R, 1); return; }
      const poupa = motor.carga > 220 ? 0.45 : 1;
      const n = (q) => Math.max(1, Math.round(q * porte * poupa));
      motor.clarao(e.x, 1.4, e.z, C.creme, R * 1.15, 0, 0.06);
      motor.anel(e.x, e.z, R * 0.5, R * 2.3, 0.34, C.agua, 0.2, 0.8);
      if (e.congelado) {
        motor.pedacos('cristal', e.x, 1, e.z, C.gelo, n(10), 10, R * 0.34);
        motor.faiscas(e.x, 1.4, e.z, C.branco, n(5), 16, 0.7);
        motor.respingo(e.x, e.z, n(4), 6, 0.3);
      } else FIM[familiaDe(e.inimigo)](e.x, e.z, R, CARNE[e.inimigo] ?? C.cinzaBicho, n, e.inimigo);
      if (e.elite && !e.chefe) { elite(e.x, e.z, R); tremer(0.9); }
      if (e.chefe) {
        motor.parar(0.16);
        explosoes.grandeFinal(e.x, e.z, Math.min(7, R * 1.2));
        tremer(1.8);
      }
    },
    // some para dentro da proa: respingo, migalhas puxadas para o navio e um estalo
    engoliu(e, mundo) {
      const j = navioDe(mundo, e.quem);
      const R = Math.max(0.7, e.raio);
      motor.clarao(e.x, 1.5, e.z, C.creme, R * 1.3);
      if (motor.carga > 420) return;
      motor.respingo(e.x, e.z, Math.round(5 + R * 4), 6, R * 0.28);
      const c = NAVIOS.has(e.inimigo) ? C.madeira : CARNE[e.inimigo] ?? C.cinzaBicho;
      for (let i = 0; i < 5 + R * 3; i++) {
        const t = R * r(0.14, 0.26);
        const p = motor.girar(motor.novo(NAVIOS.has(e.inimigo) ? 'lasca' : 'bola', e.x + r(-R, R), r(0.6, 1.8), e.z + r(-R, R), c, t, t * 0.3, r(0.25, 0.45)), 12);
        p.vx = (j.x - p.x) * 1.8 + j.vx; p.vz = (j.z - p.z) * 1.8 + j.vz; p.vy = r(3, 6); p.g = 16;
      }
      motor.anel(e.x, e.z, R * 0.5, R * 2, 0.35, C.agua, 0.2, 0.7);
    },
  };
}
