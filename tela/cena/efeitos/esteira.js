// Espuma da proa e da popa de cada navio.
import { C } from './cores.js';
import { r } from './motor.js';

export function criarEsteira(motor) {
  const proas = [0, 0, 0, 0];
  const popas = [0, 0, 0, 0];
  return function esteira(j, dt, n) {
    let proa = proas[n];
    let popa = popas[n];
    const vel = Math.hypot(j.vx, j.vz);
    if (vel < 3) return;
    const c = Math.cos(j.rumo);
    const s = Math.sin(j.rumo);
    const comp = j.comprimento ?? 5;
    const larg = j.largura ?? 2;
    proa += dt * vel * 2.2;
    for (; proa >= 1; proa--) {
      const lado = Math.random() < 0.5 ? -1 : 1;
      const lx = comp * r(0.3, 0.46);
      const lz = lado * larg * 0.42;
      const p = motor.novo('gotinha', j.x + c * lx - s * lz, 0.5, j.z + s * lx + c * lz, C.agua, r(0.14, 0.3), 0.05, r(0.3, 0.55));
      const fora = r(1.5, 4) * lado;
      p.vx = -s * fora + j.vx * 0.45; p.vz = c * fora + j.vz * 0.45; p.vy = r(1.5, 3.5) * Math.min(1.4, vel / 10); p.g = 16; p.alfa = 0.8; p.mar = true;
    }
    popa += dt * vel * 0.8;
    for (; popa >= 1; popa--) {
      const lx = -comp * 0.55;
      const lz = r(-0.35, 0.35) * larg;
      const p = motor.novo('luz', j.x + c * lx - s * lz, 0.2, j.z + s * lx + c * lz, C.agua, r(0.25, 0.45), r(0.6, 0.9), r(0.4, 0.7));
      p.ey = 0.4; p.alfa = 0.45; p.some = 0.8; p.mar = true;
    }
    proas[n] = proa;
    popas[n] = popa;
  };
}
