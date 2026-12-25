// Explosões: clarão, gomos de fogo que se rasgam, anel no mar, faíscas, lascas, água e um fiapo de fumaça.
import { MARCA } from './lote.js';
import { C, CONFETE, OUROS } from './cores.js';
import { TAU, r } from './motor.js';

export function criarExplosoes(motor) {
  // onde acabou de explodir: a segunda no mesmo lugar sai magra, senão vira parede
  const recentes = Array.from({ length: 16 }, () => ({ x: 0, z: 0, quando: -9 }));
  let proximo = 0;
  let relogio = 0;
  const quentes = [C.laranja, C.ouro, C.laranja, C.vermelho];
  const frios = [C.azul, C.ciano];

  function explosao(x, z, raio, elemento, atraso = 0) {
    const R = Math.min(9, Math.max(1.4, raio));
    const gelo = elemento === 'gelo';
    let vizinhas = 0;
    for (const e of recentes) if (relogio - e.quando < 0.2 && Math.abs(e.x - x) < R && Math.abs(e.z - z) < R) vizinhas++;
    const aqui = recentes[proximo];
    proximo = (proximo + 1) % recentes.length;
    aqui.x = x; aqui.z = z; aqui.quando = relogio;
    // estouro de canhão é miúdo e frequente; só os grandes ganham coluna e lascas
    const miudo = R < 3;
    const apertado = motor.carga > 320 || vizinhas > 1;

    if (vizinhas < 2) motor.clarao(x, 1.2, z, gelo ? C.gelo : C.creme, apertado ? R * 0.55 : R * 0.85, atraso);
    if (vizinhas < 2) motor.anel(x, z, R * 0.35, R * 1.2, 0.26, C.agua, miudo ? 0.13 : 0.18, apertado || miudo ? 0.45 : 0.8, MARCA.ANEL, atraso);
    const n = apertado ? (vizinhas > 1 ? 1 : 2) : miudo ? 4 : Math.min(9, Math.round(3 + R * 0.9));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + r(-0.4, 0.4);
      const d = i ? r(0.45, 0.75) * R : 0;
      const s = R * (i ? r(0.24, 0.36) : 0.46);
      const p = motor.fogo(x + Math.cos(a) * d * 0.25, 1 + r(0, R * 0.2), z + Math.sin(a) * d * 0.25, (gelo ? frios : quentes)[i % (gelo ? 2 : 4)], s * (miudo ? 1.15 : 1), r(0.26, 0.4) + R * 0.008, atraso + (i ? 0.02 : 0));
      p.vx = Math.cos(a) * d * 3.2; p.vz = Math.sin(a) * d * 3.2; p.vy = r(1, 3); p.arrasto = 6;
    }
    if (motor.carga > 480 || vizinhas > 1) return;
    motor.faiscas(x, 1.3, z, gelo ? C.branco : C.amarelo, apertado || miudo ? 4 : Math.min(12, Math.round(R * 2)), 8 + R * 3.2, 0.55 + R * 0.07, atraso);
    if (apertado) return;
    motor.respingo(x, z, Math.min(16, Math.round(R * (miudo ? 2 : 3))), 6 + R, 0.24 + R * 0.035, atraso);
    motor.fumaca(x, 1.6 + R * 0.15, z, gelo ? C.agua : C.fumaca, miudo ? 1 : 3, R * 0.35, R * 0.34, atraso + 0.14);
    if (miudo) return;
    motor.pedacos(gelo ? 'cristal' : 'lasca', x, 1.2, z, gelo ? C.gelo : C.madeiraEscura, 5, 6 + R, 0.22, atraso);
    const coluna = motor.novo('coluna', x, -0.2, z, C.agua, R * 0.14, R * 0.3, 0.38);
    coluna.ey = 4.2; coluna.alfa = 0.34; coluna.atraso = atraso + 0.03;
    if (!vizinhas) motor.anel(x, z, R * 0.3, R * 1.6, 0.42, gelo ? C.ciano : C.creme, 0.07, 0.55, MARCA.ANEL, atraso + 0.07);
  }

  // estouro das armas numa fase da campanha: anel e um punhado de faíscas, sem bola de fogo tampando o mar
  function leve(x, z, raio, elemento) {
    const R = Math.min(7, Math.max(1.4, raio));
    const tinta = elemento === 'gelo' ? C.ciano : C.laranja;
    motor.anel(x, z, R * 0.3, R, 0.24, tinta, 0.16, 0.5);
    if (motor.carga < 250) motor.faiscas(x, 1.2, z, tinta, 4, 6 + R * 2, 0.4);
  }

  return {
    explosao, leve,
    passar(dt) { relogio += dt; },
    // sequência de estouros encadeados que termina num grande
    grandeFinal(x, z, raio) {
      explosao(x, z, raio * 1.3);
      for (let i = 0; i < 6; i++) explosao(x + r(-raio, raio), z + r(-raio, raio), raio * r(0.4, 0.75), undefined, 0.12 + i * 0.13);
      explosao(x, z, raio * 1.8, undefined, 0.95);
      motor.pedacos('lasca', x, 1.5, z, C.madeira, 24, 13, 0.5, 0.95);
      motor.anel(x, z, 1, raio * 4, 0.8, C.agua, 0.1, 0.95, MARCA.ANEL, 1);
      motor.faiscas(x, 3, z, C.creme, 18, 30, 1.4, 0.95);
      const luz = motor.novo('coluna', x, 0, z, C.creme, raio * 0.5, 0.2, 0.9);
      luz.ey = 14; luz.alfa = 0.5; luz.atraso = 0.95;
      for (let i = 0; i < 22; i++) {
        const s = r(0.3, 0.55);
        const p = motor.girar(motor.novo('moeda', x, 3, z, OUROS[i % 3], s, s, r(1, 1.7)), 11);
        const a = r(0, TAU);
        const v = r(3, 11);
        p.vx = Math.cos(a) * v; p.vz = Math.sin(a) * v; p.vy = r(9, 18); p.g = 22; p.mar = true; p.atraso = 0.95 + r(0, 0.2); p.some = 0.2;
      }
      for (const c of CONFETE) motor.pedacos('papel', x, 4, z, c, 4, 11, 0.5, 0.95);
    },
    recomecar() { for (const e of recentes) e.quando = -9; },
  };
}
