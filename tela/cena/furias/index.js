// A Fúria na tela, para todos os navios: o preparo, o golpe e o estouro.
import { PREPARO, furiaDe } from '../../../nucleo/dados/furias.js';
import { MARCA } from '../efeitos/lote.js';
import { foco } from '../foco.js';
import { criarAbismo } from './abismo.js';
import { cor, criarKit } from './comum.js';
import { criarFantasmas } from './fantasmas.js';
import { criarMartelo } from './martelo.js';
import { criarTufao } from './tufao.js';

const OURO = cor('#ffd23f');
const CLARO = cor('#fff6c8');
const ROXO = cor('#8a5cff');
const CIANO = cor('#8af4ff');
const LONGE = 110;

export function criarFurias(palco) {
  const kit = criarKit(palco);
  const martelo = criarMartelo(kit);
  const golpes = { tufao: criarTufao(kit), fantasmas: criarFantasmas(kit), abismo: criarAbismo(kit), martelo };

  // o navio brilha antes de o golpe sair
  function preparo(j, f) {
    const u = Math.min(1, f.t / PREPARO);
    const r = j.comprimento * (2.1 - u * 1.3);
    kit.chao.marca(MARCA.ANEL, j.x, j.z, r, r, 0, 0.2, OURO, 0.5 + u * 0.5);
    kit.chao.marca(MARCA.GEADA, j.x, j.z, j.comprimento * 0.9, j.comprimento * 0.9, 0, 0, CLARO, u * 0.8);
    for (let k = 0; k < 2; k++) {
      const a = Math.random() * Math.PI * 2;
      kit.faisca(j.x + Math.cos(a) * r * 0.7, 0.5, j.z + Math.sin(a) * r * 0.7, k ? OURO : CLARO, 0.45, -Math.cos(a) * r * 1.6, 5 + Math.random() * 4, -Math.sin(a) * r * 1.6, 0.35, 0);
    }
  }

  return {
    atualizar(mundo, dt, t) {
      kit.limpar(t);
      const eu = foco(mundo);
      for (const j of mundo.jogadores) {
        const f = j.furia;
        if (f.t < 0 || !j.furiaDe || j.afundado > 0 || mundo.estado === 'fim') continue;
        const dados = furiaDe(j.furiaDe);
        if (Math.hypot(j.x - eu.x, j.z - eu.z) > LONGE && Math.hypot(f.x - eu.x, f.z - eu.z) > LONGE) continue;
        if (f.t < PREPARO) preparo(j, f);
        const desde = f.t - PREPARO;
        if (desde < dados.dura) golpes[dados.id]?.desenhar(j, dados, f, desde, t, dt);
      }
      kit.fechar(dt);
    },
    reagir(e) {
      if (e.tipo === 'furia') {
        kit.anel(e.x, e.z, 2, 12, 0.5, CLARO, 0.2);
        kit.jorro(e.x, 2, e.z, OURO, 22, 14, 0.6);
        palco.tremer(0.4);
      } else if (e.tipo === 'pancada') martelo.pancada(e, palco);
      else if (e.tipo === 'implosao') {
        kit.anel(e.x, e.z, 1, e.raio * 1.5, 0.6, CLARO, 0.3);
        kit.anel(e.x, e.z, 1, e.raio * 1.9, 0.8, ROXO, 0.16, 0.08);
        kit.anel(e.x, e.z, e.raio, 1, 0.25, CIANO, 0.4);
        kit.jorro(e.x, 2.5, e.z, CIANO, 40, 22, 0.9);
        kit.jorro(e.x, 2.5, e.z, ROXO, 36, 15, 1.1, 0.9);
        kit.jorro(e.x, 3, e.z, CLARO, 20, 9, 1.4, 0.5);
        palco.tremer(1.6);
      }
    },
    recomecar() { kit.apagar(); },
  };
}
