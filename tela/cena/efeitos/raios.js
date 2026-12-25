// O raio do mago: miolo branco, capa colorida, galhos e um estouro em cada bicho.
import { C, TEMAS } from './cores.js';

const acaso = (n) => { const v = Math.sin(n * 91.7) * 43758.5; return v - Math.floor(v); };

export function criarRaios(motor) {
  const raios = Array.from({ length: 16 }, () => ({ vivo: false, pontos: null, evoluido: false, idade: 0 }));
  let cursor = 0;
  const lote = motor.lotes.raio;

  function trecho(ax, ay, az, bx, by, bz, grosso, capa, galho) {
    const h = Math.hypot(bx - ax, bz - az);
    const l = Math.hypot(h, by - ay);
    const ry = -Math.atan2(bz - az, bx - ax);
    const rz = Math.atan2(by - ay, h);
    const x = (ax + bx) / 2; const y = (ay + by) / 2; const z = (az + bz) / 2;
    lote.por(x, y, z, l + 0.3 * grosso, 0.7 * grosso, 0.7 * grosso, ry, rz, 0, capa, galho ? 0.55 : 0.62);
    lote.por(x, y + 0.34 * grosso, z, l + 0.1, 0.24 * grosso, 0.24 * grosso, ry, rz, 0, C.branco, 1);
  }

  return {
    soltar(e) {
      const q = raios[cursor];
      cursor = (cursor + 1) % raios.length;
      q.vivo = true; q.pontos = e.pontos; q.evoluido = e.evoluido; q.idade = 0;
      const capa = e.evoluido ? TEMAS.mago[0] : C.azul;
      for (let i = 1; i < e.pontos.length; i++) {
        const p = e.pontos[i];
        if (motor.carga > 300 && i > 2) break;
        motor.clarao(p.x, 1.8, p.z, capa, e.evoluido ? 2 : 1.4);
        motor.faiscas(p.x, 1.6, p.z, C.ciano, e.evoluido ? 5 : 3, 15, 0.65);
        if (e.evoluido) motor.anel(p.x, p.z, 0.4, 2.8, 0.3, capa, 0.18, 0.9);
      }
    },
    atualizar(dt, t) {
      for (const q of raios) {
        if (!q.vivo) continue;
        q.idade += dt;
        if (q.idade > 0.24) { q.vivo = false; continue; }
        if (q.idade > 0.11 && q.idade < 0.15) continue; // piscada
        const grosso = (q.evoluido ? 1.55 : 1) * (1 - q.idade * 2);
        const capa = q.evoluido ? TEMAS.mago[0] : C.azul;
        const passo = Math.floor(t * 30);
        for (let i = 1; i < q.pontos.length; i++) {
          const de = q.pontos[i - 1];
          const para = q.pontos[i];
          const dx = para.x - de.x;
          const dz = para.z - de.z;
          const comp = Math.hypot(dx, dz) || 1;
          const n = Math.max(3, Math.min(7, Math.round(comp / 1.8)));
          let ax = de.x; let ay = 1.8; let az = de.z;
          for (let k = 1; k <= n; k++) {
            const u = k / n;
            const semente = passo + i * 17 + k * 5;
            const j = k < n ? (acaso(semente) - 0.5) * 2 + (k % 2 ? 0.55 : -0.55) : 0;
            const bx = de.x + dx * u - (dz / comp) * j;
            const bz = de.z + dz * u + (dx / comp) * j;
            const by = 1.8 + (k < n ? Math.abs(j) * 0.4 : 0);
            trecho(ax, ay, az, bx, by, bz, grosso, capa, false);
            // galho curto saindo de lado
            if (k < n && acaso(semente + 3) > (q.evoluido ? 0.45 : 0.68)) {
              const lado = acaso(semente + 7) > 0.5 ? 1 : -1;
              const gx = bx + (dx / comp) * 0.9 - (dz / comp) * lado * 1.3;
              const gz = bz + (dz / comp) * 0.9 + (dx / comp) * lado * 1.3;
              trecho(bx, by, bz, gx, by - 0.6, gz, grosso * 0.5, capa, true);
            }
            ax = bx; ay = by; az = bz;
          }
        }
      }
    },
    recomecar() { for (const q of raios) q.vivo = false; },
  };
}
