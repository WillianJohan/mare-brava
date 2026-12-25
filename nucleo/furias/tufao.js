// Andorinha: o navio vira um pião dentro de um tornado.
import { atrair } from '../coleta.js';
import { golpearEm } from './comum.js';

export const tufao = {
  passo(mundo, j, dados, f, t) {
    j.invulneravel = Math.max(j.invulneravel, 0.1);
    for (const c of mundo.coletaveis) if (c.tipo === 'xp' && Math.hypot(c.x - j.x, c.z - j.z) < dados.puxaPerolas) atrair(c, j);
    if (t < (f.mem.proximo ?? 0)) return;
    f.mem.proximo = (f.mem.proximo ?? 0) + dados.pulso;
    golpearEm(mundo, dados, j.x, j.z, dados.raio * j.atributos.area + j.raio, dados.pulso / dados.dura, { empurrao: 2, de: j });
  },
};
