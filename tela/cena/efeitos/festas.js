// Coisa boa: subir de nível, evoluir, baú, coleta, cura, tesouro e o fim da partida.
import { C, CONFETE, OUROS, TEMAS, TEMA_PADRAO } from './cores.js';
import { TAU, r } from './motor.js';
import { MARCA } from './lote.js';
import { navioDe } from '../../../nucleo/frota.js';

export function criarFestas(motor, explosoes, tremer) {
  function festa(x, z, grande, c = C.amarelo) {
    motor.clarao(x, 2.5, z, c, grande ? 6 : 4, 0, 0.1);
    const luz = motor.novo('coluna', x, 0, z, c, grande ? 2.4 : 1.7, grande ? 0.6 : 0.4, grande ? 1.1 : 0.75);
    luz.ey = grande ? 9 : 7; luz.alfa = 0.36; luz.segue = true;
    motor.pedacos('papel', x, 3, z, C.amarelo, grande ? 14 : 6, 9, 0.45);
    for (const k of CONFETE) motor.pedacos('papel', x, 3, z, k, grande ? 8 : 2, 8, 0.4);
    motor.faiscas(x, 2.5, z, C.creme, grande ? 20 : 12, grande ? 32 : 24, grande ? 1.4 : 1);
    // estrelas subindo em espiral em volta do navio
    const n = grande ? 18 : 10;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU * 2;
      const p = motor.novo('estrela', x + Math.cos(a) * 3, 0.6, z + Math.sin(a) * 3, i % 3 ? c : C.branco, r(0.7, 1.1), 0.2, 0.75);
      p.vx = -Math.sin(a) * 4; p.vz = Math.cos(a) * 4; p.vy = r(5, 7); p.atraso = i * 0.028; p.segue = true; p.wz = 5;
    }
    motor.anel(x, z, 1, grande ? 13 : 8, 0.6, c, grande ? 0.08 : 0.12, 0.95);
    motor.anel(x, z, 1, grande ? 10 : 6, 0.55, C.branco, 0.07, 0.8, MARCA.ANEL, 0.14);
  }
  function moedas(x, y, z, n, forca, sobe) {
    for (let i = 0; i < n; i++) {
      const a = r(0, TAU);
      const v = r(2, forca);
      const s = r(0.35, 0.65);
      const p = motor.girar(motor.novo('moeda', x, y, z, OUROS[i % 3], s, s, r(1.1, 2)), 11);
      p.vx = Math.cos(a) * v; p.vz = Math.sin(a) * v; p.vy = r(8, sobe); p.g = 22; p.mar = true; p.atraso = r(0, 0.35); p.some = 0.2;
    }
  }
  function fogos(x, z) {
    for (let i = 0; i < 10; i++) {
      const fx = x + r(-14, 14);
      const fz = z + r(-11, 7);
      const y = r(5, 10);
      const c = CONFETE[i % (CONFETE.length - 1)];
      const t = i * 0.28;
      motor.clarao(fx, y, fz, c, 3, t, 0.12);
      for (let k = 0; k < 18; k++) {
        const a = (k / 18) * TAU;
        const v = k % 2 ? 11 : 7;
        const p = motor.novo('estrela', fx, y, fz, k % 3 ? c : C.branco, 0.9, 0.15, r(0.8, 1.2));
        p.vx = Math.cos(a) * v; p.vz = Math.sin(a) * v * 0.7; p.vy = Math.sin(a * 3) * 3 + 2; p.arrasto = 2.2; p.g = 5; p.atraso = t;
      }
    }
  }

  return {
    nivel(e, mundo) { const j = navioDe(mundo, e.quem); festa(j.x, j.z, false); },
    estagio(e) { festa(e.x, e.z, true); motor.respingo(e.x, e.z, 24, 11, 0.45); },
    // a festa da evolução sai na cor que a arma passa a ter
    evolucao(e) {
      const [c, m] = TEMAS[e.id] ?? TEMA_PADRAO;
      festa(e.x, e.z, true, c);
      const luz = motor.novo('coluna', e.x, 0, e.z, m, 2.2, 0.3, 0.9);
      luz.ey = 10; luz.alfa = 0.22; luz.segue = true;
      motor.anel(e.x, e.z, 2, 16, 0.9, c, 0.1, 1, MARCA.ANEL, 0.3);
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * TAU;
        const p = motor.novo('cristal', e.x + Math.cos(a) * 4.5, 1, e.z + Math.sin(a) * 4.5, i % 2 ? c : m, 0.45, 0.2, 0.8);
        p.vx = -Math.cos(a) * 5; p.vz = -Math.sin(a) * 5; p.vy = r(3, 8); p.ey = 2.2; p.wy = 8; p.segue = true; p.atraso = r(0, 0.25);
      }
      motor.parar(0.1);
      tremer(0.8);
    },
    bau(e, mundo) {
      const j = navioDe(mundo, e.quem);
      festa(j.x, j.z, false);
      moedas(j.x, 2.5, j.z, 26, 9, 17);
    },
    cura(e) {
      for (let i = 0; i < 6; i++) {
        const p = motor.novo('coracao', e.x + r(-1.8, 1.8), r(1.5, 3), e.z + r(-1.2, 1.2), C.coracao, 0.2, r(0.45, 0.75), r(0.8, 1.2));
        p.vy = r(2, 4); p.atraso = i * 0.07; p.rx = -0.6; p.segue = true;
      }
      for (let i = 0; i < 9; i++) {
        const p = motor.novo('cruz', e.x + r(-2.4, 2.4), r(0.8, 2.5), e.z + r(-1.6, 1.6), i % 3 ? C.verde : C.branco, r(0.55, 0.9), 0.3, r(0.55, 0.9));
        p.vy = r(3, 5); p.atraso = r(0, 0.35); p.segue = true;
      }
      motor.anel(e.x, e.z, 1, 5.5, 0.5, C.verde, 0.18, 0.95);
    },
    coleta(e) {
      if (motor.carga > 260) return;
      const xp = e.item === 'xp';
      const c = xp ? (e.valor >= 40 ? C.amarelo : C.ciano) : C.creme;
      const s = motor.novo('estrela', e.x, 1.4, e.z, c, xp ? 0.65 : 2.2, 0.1, xp ? 0.2 : 0.3);
      s.alfa = 0.85; s.wz = 6;
      if (xp) return;
      motor.clarao(e.x, 1.6, e.z, c, 2);
      motor.faiscas(e.x, 1.4, e.z, c, 9, 20, 0.8);
      motor.anel(e.x, e.z, 0.6, 4, 0.35, c, 0.18, 0.9);
      if (e.item === 'bau') moedas(e.x, 1.5, e.z, 30, 10, 18);
    },
    'tesouro-surgiu'(e) {
      motor.anel(e.x, e.z, 2, 20, 1.1, C.amarelo, 0.1, 0.95);
      motor.anel(e.x, e.z, 2, 20, 1.1, C.amarelo, 0.1, 0.8, MARCA.ANEL, 0.35);
      for (let i = 0; i < 20; i++) {
        const p = motor.novo('estrela', e.x + r(-5, 5), r(2, 9), e.z + r(-5, 5), i % 2 ? C.amarelo : C.creme, r(0.7, 1.4), 0.1, r(0.6, 1.2));
        p.vy = r(1, 4); p.atraso = r(0, 0.8); p.wz = r(-4, 4);
      }
    },
    'tesouro-conquistado'(e) {
      moedas(e.x, 4, e.z, 110, 13, 21);
      for (const c of CONFETE) motor.pedacos('papel', e.x, 6, e.z, c, 16, 13, 0.6);
      motor.faiscas(e.x, 5, e.z, C.amarelo, 24, 36, 1.5);
      motor.clarao(e.x, 5, e.z, C.creme, 7, 0, 0.12);
      motor.anel(e.x, e.z, 2, (e.raio ?? 14) * 1.4, 0.9, C.amarelo, 0.14, 1);
      tremer(0.8);
    },
    'tesouro-perdido'(e) {
      motor.respingo(e.x, e.z, 40, 9, 0.5, 0.3);
      for (let i = 0; i < 18; i++) {
        const p = motor.novo('luz', e.x + r(-5, 5), 0.6, e.z + r(-5, 5), C.agua, 0.2, r(0.5, 1.1), r(0.5, 0.9));
        p.vy = r(0.5, 2); p.alfa = 0.65; p.atraso = r(0, 1.3);
      }
      motor.fumaca(e.x, 2, e.z, C.fumacaEscura, 8, 3, 1.4);
    },
    fim(e, mundo) {
      // no duelo os fogos são de quem venceu; o naufrágio já teve a sua explosão
      if (e.resultado === 'duelo') { const j = navioDe(mundo, e.vencedor ?? mundo.duelo.vencedor); e = { ...e, resultado: 'vitoria', x: j.x, z: j.z }; }
      if (e.resultado !== 'vitoria') { explosoes.grandeFinal(e.x, e.z, 5); tremer(2.2); return; }
      fogos(e.x, e.z);
    },
  };
}
