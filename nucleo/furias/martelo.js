// Cascudo: três pancadas no mar, cada anel maior.
import { alvos, bichosEm } from '../armas/comum.js';
import { golpear } from './comum.js';

export const martelo = {
  passo(mundo, j, dados, f, t) {
    f.mem.n ??= 0;
    const pancada = dados.pancadas[f.mem.n];
    if (!pancada || t < pancada[0]) return;
    f.mem.n++;
    const [, raio, parte] = pancada;
    mundo.eventos.push({ tipo: 'pancada', x: j.x, z: j.z, raio });
    for (const i of alvos(mundo, j.x, j.z, raio)) {
      golpear(mundo, dados, i, parte, { empurrao: 7, de: j });
      // chefe só fica um tico mais lento; rival já leva o freio curto de sempre
      if (i.navio || i.vida <= 0) continue;
      i.lento = Math.max(i.lento, i.chefe ? 0.6 : dados.atordoa);
      i.fatorLento = i.chefe ? 0.6 : 0.08;
    }
    const restam = bichosEm(mundo, j.x, j.z, raio + 4);
    for (let k = 0; k < dados.raios && restam.length; k++) {
      const i = restam.splice(mundo.sorte.inteiro(restam.length), 1)[0];
      mundo.eventos.push({ tipo: 'raio', pontos: [{ x: j.x, z: j.z }, { x: i.x, z: i.z }], evoluido: true });
      golpear(mundo, dados, i, 0.12);
    }
  },
};
