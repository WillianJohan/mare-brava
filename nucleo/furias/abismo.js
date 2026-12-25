// Lanterna: o buraco negro puxa tudo e implode.
import { bichosEm } from '../armas/comum.js';
import { golpearEm } from './comum.js';

export const abismo = {
  // o olho se abre adiante da proa e fica lá
  abrir(mundo, j, dados, f) {
    f.x = j.x + Math.cos(j.rumo) * dados.adiante;
    f.z = j.z + Math.sin(j.rumo) * dados.adiante;
  },
  passo(mundo, j, dados, f, t, dt) {
    for (const i of bichosEm(mundo, f.x, f.z, dados.raio)) {
      if (i.chefe || i.tipo === 'tentaculo') continue;
      const d = Math.hypot(f.x - i.x, f.z - i.z) || 1;
      const passo = Math.min(d * 0.9, dados.puxao * (i.elite ? 0.4 : 1) * dt);
      i.x += ((f.x - i.x) / d) * passo;
      i.z += ((f.z - i.z) / d) * passo;
    }
    if (t < (f.mem.proximo ?? 0.5)) return;
    f.mem.proximo = (f.mem.proximo ?? 0.5) + 0.5;
    golpearEm(mundo, dados, f.x, f.z, dados.miolo * 0.6, 0.07);
  },
  fim(mundo, j, dados, f) {
    mundo.eventos.push({ tipo: 'implosao', x: f.x, z: f.z, raio: dados.miolo });
    golpearEm(mundo, dados, f.x, f.z, dados.miolo, 0.8, { empurrao: 9, de: f });
  },
};
