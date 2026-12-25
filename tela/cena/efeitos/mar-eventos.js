// O que o mar e o casco fazem: pancada no navio, raio do céu, ondas gigantes, volta à tona.
import { MARCA } from './lote.js';
import { C } from './cores.js';
import { TAU, r } from './motor.js';
import { navioDe } from '../../../nucleo/frota.js';
import { foco } from '../foco.js';

export function criarMarEventos(motor, explosoes, tremer, tremerSempre) {
  return {
    'dano-jogador'(e) {
      motor.pedacos('lasca', e.x, 1.6, e.z, C.madeira, 8, 9, 0.3);
      motor.pedacos('lasca', e.x, 1.6, e.z, C.madeiraEscura, 5, 8, 0.25);
      motor.clarao(e.x, 2.4, e.z, C.branco, 2.2);
      motor.faiscas(e.x, 2, e.z, C.creme, 6, 18, 0.8);
      motor.fumaca(e.x, 1.6, e.z, C.fumaca, 2, 0.8, 0.6);
      tremer(0.6);
    },
    relampago(e) {
      const R = Math.max(2, e.raio ?? 3);
      motor.clarao(e.x, 1.6, e.z, C.amarelo, R * 1.3, 0, 0.1);
      motor.anel(e.x, e.z, R * 0.3, R * 1.3, 0.35, C.amarelo, 0.22, 1);
      motor.anel(e.x, e.z, R * 0.4, R * 1.8, 0.6, C.agua, 0.12, 0.8, MARCA.ANEL, 0.08);
      motor.faiscas(e.x, 1.6, e.z, C.amarelo, 12, 28, 1.1);
      motor.respingo(e.x, e.z, 14, 9, 0.4);
      motor.fumaca(e.x, 1, e.z, C.fumacaClara, 2, 1.2, 0.8, 0.12);
    },
    'onda-gigante'(e) {
      motor.anel(e.x, e.z, 2, 16, 0.9, C.agua, 0.14, 0.85);
      motor.respingo(e.x, e.z, 20, 10, 0.55);
    },
    'onda-surfada'(e, mundo) {
      const y = 6;
      const j = navioDe(mundo, e.quem);
      const s = motor.novo('estalo', e.x, y, e.z, C.creme, 2.5, 4.5, 0.22);
      s.alfa = 0.75; s.segue = true;
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU;
        const p = motor.novo('estrela', e.x + Math.cos(a) * 3, y + r(-1, 2), e.z + Math.sin(a) * 3, i % 3 ? C.branco : C.amarelo, r(0.7, 1.3), 0.1, r(0.6, 1.1));
        p.vx = Math.cos(a) * 6 + j.vx * 0.5; p.vz = Math.sin(a) * 6 + j.vz * 0.5; p.vy = r(1, 6); p.arrasto = 2; p.wz = r(-5, 5); p.atraso = r(0, 0.2);
      }
      for (let i = 0; i < 26; i++) {
        const p = motor.novo('luz', e.x + r(-3.5, 3.5), r(0.5, 3), e.z + r(-3.5, 3.5), C.agua, r(0.3, 0.5), r(0.8, 1.4), r(0.5, 1));
        p.vy = r(1, 5); p.g = 7; p.alfa = 0.7; p.atraso = r(0, 0.35);
      }
      motor.respingo(e.x, e.z, 36, 13, 0.55);
      motor.anel(e.x, e.z, 2, 11, 0.6, C.agua, 0.2, 0.95);
      motor.anel(e.x, e.z, 2, 14, 0.8, C.ciano, 0.1, 0.85, MARCA.ANEL, 0.15);
    },
    'onda-bateu'(e) {
      const coluna = motor.novo('coluna', e.x, -0.2, e.z, C.agua, 1.6, 3.2, 0.7);
      coluna.ey = 3.5; coluna.alfa = 0.6;
      motor.respingo(e.x, e.z, 50, 14, 0.7);
      for (let i = 0; i < 14; i++) {
        const p = motor.novo('bola', e.x + r(-3, 3), r(1, 4), e.z + r(-3, 3), C.agua, r(0.5, 0.9), r(1, 1.7), r(0.5, 0.9));
        p.vy = r(2, 8); p.g = 18; p.some = 0.5;
      }
      motor.pedacos('lasca', e.x, 2, e.z, C.madeira, 10, 10, 0.35);
      motor.anel(e.x, e.z, 1, 10, 0.55, C.agua, 0.3, 0.95);
      tremer(1.5);
    },
    afundou(e, mundo) {
      explosoes.grandeFinal(e.x, e.z, 3.5);
      motor.pedacos('lasca', e.x, 2, e.z, C.madeiraEscura, 20, 11, 0.45);
      const perto = 1 - Math.hypot(e.x - foco(mundo).x, e.z - foco(mundo).z) / 60;
      if (perto > 0) tremerSempre(2.2 * perto);
    },
    voltou(e) {
      motor.respingo(e.x, e.z, 30, 10, 0.4);
      motor.anel(e.x, e.z, 2, 10, 0.7, C.ciano, 0.2, 0.9);
      motor.faiscas(e.x, 3, e.z, C.creme, 10, 20, 0.8);
    },
  };
}
