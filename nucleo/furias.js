// A Fúria: a barra que enche brigando e o golpe de cada navio. `j.furia.t` é o tempo desde o toque (-1 = parada).
import { CARGA, FURIAS, PREPARO, furiaDe } from './dados/furias.js';
import { curva } from './dados/roteiro.js';
import { ritmoDaFuria } from './campanha/passivos.js';
import { emCoop, escolhendo } from './duelo.js';
import { cadaNavio, comNavio } from './frota.js';
import { abismo } from './furias/abismo.js';
import { frotaFantasma } from './furias/fantasmas.js';
import { martelo } from './furias/martelo.js';
import { meteoros } from './furias/meteoros.js';
import { tufao } from './furias/tufao.js';

const GOLPES = { tufao, fantasmas: frotaFantasma, meteoros, abismo, martelo };

export const criarFuria = () => ({ carga: 0, t: -1, x: 0, z: 0, rumo: 0, mem: {} });

// enquanto o golpe corre a barra não enche
export function carregar(mundo, pontos) {
  const j = mundo.jogador;
  const f = j.furia;
  if (!j.furiaDe || f.t >= 0 || f.carga >= 1 || j.afundado > 0) return;
  f.carga = Math.min(1, f.carga + (pontos * ritmoDaFuria(mundo, j)) / (curva(CARGA.cheia, mundo.tempo) * (emCoop(mundo) ? CARGA.coop : 1)));
  if (f.carga >= 1) mundo.eventos.push({ tipo: 'furia-pronta', quem: j.id });
}

export const carregarPorBicho = (mundo, i) => carregar(mundo, (i.chefe ? CARGA.chefe : i.elite ? CARGA.elite : i.engolido ? CARGA.engolido : CARGA.bicho) * (mundo.mar.carga ?? 1));
export const carregarPorDano = (mundo, dano) => carregar(mundo, (dano / mundo.jogador.vidaMax) * CARGA.dano * curva(CARGA.cheia, mundo.tempo));

export const podeSoltar = (mundo, j) => mundo.estado === 'jogando' && !!j.furiaDe && j.furia.carga >= 1 && j.furia.t < 0 && !(j.afundado > 0) && !j.saiu
  && !j.opcoes.length && !escolhendo(mundo).length;

export function soltarFuria(mundo, j = mundo.jogador) {
  if (!podeSoltar(mundo, j)) return false;
  comNavio(mundo, j, () => {
    const dados = furiaDe(j.furiaDe);
    const f = j.furia;
    Object.assign(f, { carga: 0, t: 0, x: j.x, z: j.z, rumo: j.rumo, mem: {} });
    GOLPES[dados.id].abrir?.(mundo, j, dados, f);
    mundo.eventos.push({ tipo: 'furia', furia: dados.id, x: j.x, z: j.z, rumo: j.rumo, quem: j.id });
  });
  return true;
}

// quem foi ao fundo (ou saiu) perde o golpe que estava no meio
export function passoFurias(mundo, dt) {
  cadaNavio(mundo, (j) => {
    const f = j.furia;
    if (f.t < 0) return;
    const dados = furiaDe(j.furiaDe);
    const golpe = GOLPES[dados.id];
    f.t += dt;
    const t = f.t - PREPARO;
    if (t < 0) return;
    if (t < dados.dura) return golpe.passo(mundo, j, dados, f, t, dt);
    golpe.fim?.(mundo, j, dados, f);
    f.t = -1; // `mem` fica: os últimos tiros ainda estão no ar
  });
}

export { FURIAS, PREPARO, furiaDe };
