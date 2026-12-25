// O que cai no mar e o que acontece ao pegar.
import { distancia } from './geometria.js';
import { inimigosEm } from './grade.js';
import { curar, ferirInimigo } from './dano.js';
import { repartirColheita } from './duelo.js';
import { efeitoDaMare } from './mares.js';
import { aoColher } from './poderes.js';
import { abrirBau, ganharXp } from './progresso.js';

export function soltar(mundo, tipo, x, z, valor = 0) {
  const { limite } = mundo.config.coleta;
  if (tipo === 'xp' && mundo.coletaveis.length >= limite) {
    // mar cheio: soma no tesouro mais antigo em vez de criar outro
    const velho = mundo.coletaveis.find((c) => c.tipo === 'xp');
    if (velho) { velho.valor += valor; return; }
  }
  mundo.coletaveis.push({ id: mundo.novoId(), tipo, x: x + mundo.sorte.entre(-0.8, 0.8), z: z + mundo.sorte.entre(-0.8, 0.8), valor, puxado: false, idade: 0 });
}

// vem até o navio de quem chamou, mesmo que ele se afaste
export function atrair(c, j) { c.puxado = true; c.para = j.id; }

const EFEITOS = {
  xp: (mundo, c) => repartirColheita(mundo, (parte) => { ganharXp(mundo, c.valor * parte); aoColher(mundo); }),
  cura: (mundo) => curar(mundo, mundo.jogador.vidaMax * 0.25),
  ima: (mundo) => { for (const c of mundo.coletaveis) if (c.tipo === 'xp') atrair(c, mundo.jogador); },
  vento: (mundo) => { mundo.jogador.vento = 7; },
  bomba: (mundo, c) => {
    mundo.eventos.push({ tipo: 'explosao', x: c.x, z: c.z, raio: 22 });
    for (const i of inimigosEm(mundo, c.x, c.z, 22)) ferirInimigo(mundo, i, 120 + mundo.tempo * 0.4, { empurrao: 10, de: c });
  },
  bau: (mundo) => repartirColheita(mundo, () => abrirBau(mundo)),
  moeda: (mundo, c) => { // campanha: o total é do time
    mundo.moedas += c.valor;
    mundo.eventos.push({ tipo: 'moeda', valor: c.valor, x: c.x, z: c.z });
  },
};

export function passoColeta(mundo, dt) {
  const j = mundo.jogador;
  const { raio, puxao } = mundo.config.coleta;
  const alcance = raio * j.atributos.coleta * efeitoDaMare(mundo, 'alcance') + j.raio;
  const pegos = new Set();
  for (const c of [...mundo.coletaveis]) {
    const d = distancia(c, j);
    if (d < j.raio + 0.8) {
      pegos.add(c);
      mundo.eventos.push({ tipo: 'coleta', item: c.tipo, x: c.x, z: c.z, valor: c.valor });
      EFEITOS[c.tipo](mundo, c);
      if (mundo.estado === 'fim') break;
    } else if ((c.puxado && (c.para ?? j.id) === j.id) || d < alcance) {
      if (c.tipo !== 'bau') atrair(c, j);
      const passo = Math.min(d, (puxao + j.vel) * dt);
      c.x += ((j.x - c.x) / d) * passo;
      c.z += ((j.z - c.z) / d) * passo;
    }
  }
  if (pegos.size) mundo.coletaveis = mundo.coletaveis.filter((c) => !pegos.has(c));
}
