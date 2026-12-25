// Touro do Mar: meteoros nos bandos.
import { bichosEm, alvos, disparar } from '../armas/comum.js';
import { VOLTA } from '../geometria.js';

const AMOSTRAS = 18;

// o ponto mais cheio que ainda não levou meteoro
function alvoDaVez(mundo, j, dados, marcados) {
  const perto = alvos(mundo, j.x, j.z, dados.alcance);
  let melhor = null;
  let maior = 0;
  const salto = Math.max(1, Math.ceil(perto.length / AMOSTRAS));
  for (let k = 0; k < perto.length; k += salto) {
    const i = perto[k];
    if (marcados.some((m) => Math.hypot(m.x - i.x, m.z - i.z) < dados.area * 1.3)) continue;
    const valor = bichosEm(mundo, i.x, i.z, dados.area).length + (i.chefe ? 6 : i.elite ? 4 : 1);
    if (valor > maior) { maior = valor; melhor = i; }
  }
  // sem bando novo: chefe leva mais de um; senão cai em qualquer lugar em volta
  melhor ??= perto.find((i) => i.chefe);
  if (melhor) return { x: melhor.x, z: melhor.z };
  const a = mundo.sorte.entre(0, VOLTA);
  const d = mundo.sorte.entre(8, 20);
  return { x: j.x + Math.cos(a) * d, z: j.z + Math.sin(a) * d };
}

export const meteoros = {
  passo(mundo, j, dados, f, t) {
    const marcados = (f.mem.marcados ??= []);
    while (marcados.length < dados.quantos && t >= marcados.length * dados.intervalo) {
      const para = alvoDaVez(mundo, j, dados, marcados);
      marcados.push(para);
      const de = { x: para.x - 7, z: para.z - 9 };
      disparar(mundo, {
        tipo: 'meteoro', eco: true, x: de.x, z: de.z, dano: 0, golpe: 0.22, vida: dados.queda, area: dados.area, elemento: 'fogo',
        arco: { de, para, t: 0, altura: 24 },
      });
    }
  },
};
