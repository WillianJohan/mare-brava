// O que as armas fazem na hora: clarão na boca, faísca no acerto, fogo do dragão e a nova de gelo.
import { MARCA } from './lote.js';
import { C, TEMAS, TEMA_PADRAO } from './cores.js';
import { PI, TAU, r } from './motor.js';
import { navioDe } from '../../../nucleo/frota.js';

const POLVORA = { canhao: 2, metralha: 2, morteiro: 3, sifao: 1, vigia: 2 }; // quanta fumaça cada arma solta
const CORDA = new Set(['arqueiros', 'balista', 'arpao', 'gaivotas', 'ancora', 'bumerangue', 'tridente', 'coco']); // sem pólvora: só um sopro
const SEM_BOCA = new Set(['barris', 'oleo', 'minas']);

export function criarDisparos(motor, numeros) {
  let estalos = 0;
  return {
    passar() { estalos = 0; },
    tiro(e, mundo) {
      if (SEM_BOCA.has(e.arma)) return;
      const j = navioDe(mundo, e.quem);
      const y = 1.3 * (j.escala ?? 1);
      const dx = Math.cos(e.rumo);
      const dz = Math.sin(e.rumo);
      const x = e.x + dx * 0.6;
      const z = e.z + dz * 0.6;
      const [tinta, miolo] = e.evoluido ? TEMAS[e.arma] ?? TEMA_PADRAO : [C.ouro, C.creme];
      // o aríete não atira: é uma pancada, em leque na proa
      if (e.arma === 'ariete') {
        motor.clarao(x + dx, y, z + dz, tinta, e.evoluido ? 3 : 2);
        motor.faiscas(x, y, z, miolo, e.evoluido ? 8 : 5, 22, 0.8, 0, e.rumo, 2.2);
        motor.respingo(x + dx, z + dz, 6, 7, 0.3);
        motor.anel(x + dx, z + dz, 0.5, e.evoluido ? 4 : 2.6, 0.3, tinta, 0.18, 0.9);
        return;
      }
      const leve = CORDA.has(e.arma);
      const porte = (leve ? 0.6 : 1) * (e.evoluido ? 1.5 : 1);
      // língua de fogo para a frente, em dois tons
      for (let k = 0; k < 2; k++) {
        const s = (k ? 0.55 : 1) * porte;
        const p = motor.novo('risco', x + dx * s * 0.8, y + k * 0.15, z + dz * s * 0.8, k ? miolo : tinta, s, s * 1.2, 0.08);
        p.ex = 1.5; p.ey = p.ez = 0.42; p.vx = dx * 3 + j.vx; p.vz = dz * 3 + j.vz; p.alfa = leve ? 0.7 : 0.95;
      }
      const clarao = motor.novo('estalo', x, y, z, miolo, porte * (leve ? 0.6 : 1), porte * 1.3, 0.07);
      clarao.alfa = 0.9; clarao.rz = r(0, TAU);
      if (motor.carga > 260) return;
      if (!leve) motor.faiscas(x, y, z, tinta, e.evoluido ? 5 : 2, e.evoluido ? 18 : 12, 0.45 * porte, 0, e.rumo, 1.1);
      for (let i = 0; i < (POLVORA[e.arma] ?? 0); i++) {
        const p = motor.novo('luz', x + dx * i * 0.4, y, z + dz * i * 0.4, C.fumacaClara, 0.25, r(0.5, 0.75), r(0.22, 0.4));
        p.vx = dx * r(3, 7) + r(-1, 1) + j.vx * 0.6; p.vz = dz * r(3, 7) + r(-1, 1) + j.vz * 0.6; p.vy = r(0.4, 1.4); p.arrasto = 4; p.alfa = 0.42; p.some = 0.8;
      }
    },
    acerto(e, mundo, tremer) {
      numeros.somar(e);
      if (e.critico) {
        const j = navioDe(mundo, e.quem);
        const rumo = Math.atan2(e.z - j.z, e.x - j.x);
        if (motor.parar(0.05)) tremer(0.22, Math.cos(rumo), Math.sin(rumo));
      }
      if (estalos >= 6 || motor.carga > 380) return;
      estalos++;
      const x = e.x + r(-0.4, 0.4);
      const z = e.z + r(-0.4, 0.4);
      const s = motor.novo('estalo', x, 1.6, z, e.critico ? C.laranja : C.creme, e.critico ? 1.3 : 0.65, e.critico ? 2 : 0.95, e.critico ? 0.14 : 0.08);
      s.alfa = 0.9; s.rz = r(0, TAU);
      if (e.critico) {
        motor.clarao(x, 1.7, z, C.amarelo, 1.5);
        motor.faiscas(x, 1.6, z, C.amarelo, 6, 22, 0.85);
      } else motor.faiscas(x, 1.5, z, C.creme, 2, 10, 0.4);
    },
    chama(e, mundo) {
      const j = navioDe(mundo, e.quem);
      const n = motor.carga > 320 ? 5 : 13;
      const fora = e.evoluido ? C.azul : C.laranja;
      const meio = e.evoluido ? C.ciano : C.amarelo;
      const fim = e.evoluido ? C.azulEscuro : C.vermelho;
      for (let i = 0; i < n; i++) {
        const a = e.rumo + r(-0.5, 0.5) * e.arco;
        const vida = r(0.22, 0.34);
        const v = e.alcance / vida;
        const u = i / n;
        const miolo = i % 3 === 0;
        const s = r(1.25, 1.9) * (e.evoluido ? 1.35 : 1) * (miolo ? 0.6 : 1);
        // cada língua já nasce adiantada no caminho, para o jato não ter buraco entre os pulsos
        const andou = u * 0.14;
        const p = motor.novo('chama', e.x + Math.cos(a) * v * andou, miolo ? 1.55 : 1.3, e.z + Math.sin(a) * v * andou, miolo ? C.creme : i % 2 ? fora : meio, s * 0.6, s * 1.25, vida);
        p.vx = Math.cos(a) * v + j.vx; p.vz = Math.sin(a) * v + j.vz; p.ry = -a; p.rz = PI / 2; p.wz = r(-3, 3); p.mole = 0.22; p.ey = 1.6; p.alfa = 0.85; p.some = 0.45;
        p.depois = miolo ? meio : fim; p.quando = 0.55; p.idade = andou;
      }
      // corpo do jato: gomos de fogo que incham pelo caminho e se rasgam na ponta
      if (motor.carga > 420) return;
      for (let i = 0; i < 3; i++) {
        const b = e.rumo + r(-0.35, 0.35) * e.arco;
        const vida = r(0.26, 0.34);
        const v = (e.alcance * r(0.75, 0.95)) / vida;
        const d = 1 + i * 1.1;
        const p = motor.fogo(e.x + Math.cos(b) * d, 1.3, e.z + Math.sin(b) * d, i ? fora : meio, (e.evoluido ? 1.5 : 1.15) * (1 + i * 0.12), vida);
        p.vx = Math.cos(b) * v + j.vx; p.vz = Math.sin(b) * v + j.vz; p.arrasto = 1.5;
      }
      if (motor.carga > 260) return;
      const a = e.rumo + r(-0.4, 0.4) * e.arco;
      motor.faiscas(e.x + Math.cos(e.rumo) * 1.5, 1.5, e.z + Math.sin(e.rumo) * 1.5, meio, e.evoluido ? 3 : 1, 24, 0.45, 0, a, e.arco);
    },
    nova(e) {
      const R = e.raio;
      motor.clarao(e.x, 1.5, e.z, C.gelo, 3.5);
      motor.anel(e.x, e.z, R * 0.2, R, 0.26, C.branco, 0.08, 0.9);
      motor.anel(e.x, e.z, R * 0.15, R * 1.06, 0.5, C.ciano, 0.08, 0.9, MARCA.ANEL, 0.08);
      motor.anel(e.x, e.z, R * 0.3, R, 1, C.ciano, 1, 0.5, MARCA.GEADA);
      const n = Math.min(30, Math.round(R * 2.2));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + r(-0.1, 0.1);
        const d = R * r(0.72, 0.97);
        const s = r(0.3, 0.6);
        const p = motor.novo('cristal', e.x + Math.cos(a) * d, 0.6, e.z + Math.sin(a) * d, i % 3 ? C.gelo : C.azul, s * 1.5, s, r(0.55, 0.8));
        p.ey = 2.8; p.ry = -a; p.rz = -0.45; p.atraso = 0.2 * (d / R); p.some = 0.25;
        if (i % 3 === 0) motor.pedacos('cristal', p.x, 1.2, p.z, C.branco, 1, 4, 0.18, p.atraso + p.vida * 0.8);
      }
      motor.faiscas(e.x, 1.5, e.z, C.branco, 14, R * 4.5, 0.8);
      for (let i = 0; i < 10; i++) {
        const a = r(0, TAU);
        const d = r(1, R);
        const p = motor.novo('estrela', e.x + Math.cos(a) * d, r(0.6, 2), e.z + Math.sin(a) * d, C.branco, 0.6, 0.1, r(0.4, 0.7));
        p.atraso = r(0.1, 0.5); p.vy = 1; p.wz = 3;
      }
    },
  };
}
