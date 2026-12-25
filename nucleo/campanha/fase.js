// Uma fase da campanha: o mapa menor, o mar dela (mar.js), o objetivo, as missões, as moedas, o perigo e o fim.
import { atrair, passoColeta, soltar } from '../coleta.js';
import { CONFIG } from '../config.js';
import { terminar } from '../dano.js';
import { cadaNavio, vivos } from '../frota.js';
import { fasePorId, mundoDaFase } from './fases.js';
import { abrirMissoes, conferirMoedas, passoMissoes } from './missoes.js';
import { abrirObjetivo, passoObjetivo } from './objetivos.js';
import { abrirPerigos, passoPerigos } from './perigos.js';
import { CASAS, ONDE_COMECA, limiteDe, segurarNoTabuleiro } from './tabuleiro.js';

export { marDaFase } from './mar.js';

const COMEMORA = 1.5; // segundos entre cumprir o objetivo e o fim
const CLIMA = { pantano: ['chuva', 0.35] }; // o clima fixo de cada mundo
// quantas moedas soltas cada um deixa
const BOLADA = { elite: 3, marcado: 2, chefe: 8 };

const FASE = {
  ...CONFIG, estagios: [], mapa: { raio: 130, avisoMinas: 26, ilhas: 7, livreNoCentro: 24 }, inimigos: { limite: 46 },
  // fase curta: nível sobe em linha reta, uns 12 por partida
  nivel: { ...CONFIG.nivel, base: 8, porNivel: 4, crescimento: 1, tiposPoderes: 4 },
};
export const configDaFase = (id) => (id === 'mapa'
  ? { ...CONFIG, estagios: [], mapa: { raio: 5000, avisoMinas: 1, ilhas: 0, livreNoCentro: 0 } }
  : FASE);

export function abrirFase(mundo, id, progresso) {
  if (id === 'mapa') {
    mundo.fase = { id, dados: null, progresso, limite: limiteDe(progresso) };
    mundo.ilhas = CASAS.map((c, k) => ({ x: c.x, z: c.z, raio: c.raio, forma: k * 37 + 5, fase: c.id }));
    mundo.jogadores.forEach((j, k) => Object.assign(j, { x: ONDE_COMECA.x, z: ONDE_COMECA.z + k * 5, rumo: 0 }));
    return;
  }
  const dados = fasePorId(id);
  const { tema, perigo } = mundoDaFase(id);
  mundo.fase = { id, dados, perigo };
  const clima = CLIMA[tema];
  if (clima) Object.assign(mundo.clima, { tipo: clima[0], forca: clima[1] });
  mundo.missoes = abrirMissoes(mundo);
  abrirObjetivo(mundo);
  abrirPerigos(mundo, perigo);
}

// logo depois de os navios andarem
export function passoFase(mundo, dt) {
  if (mundo.fase.id === 'mapa') { cadaNavio(mundo, (j) => segurarNoTabuleiro(j, mundo.fase.limite)); return; }
  mundo.roteiro.desde = mundo.eventos.length;
  if (mundo.vencida) comemorar(mundo, dt);
  else passoPerigos(mundo, dt, mundo.fase.perigo);
}

function moeda(mundo, x, z, quantas = 1) {
  for (let k = 0; k < quantas; k++) soltar(mundo, 'moeda', x + (k ? mundo.sorte.entre(-3, 3) : 0), z + (k ? mundo.sorte.entre(-3, 3) : 0), mundo.mar.moedas.valor);
}

function soltarMoedas(mundo, novos) {
  const { teto, chance, valor } = mundo.mar.moedas;
  for (const e of novos) {
    if (e.tipo === 'objetivo' && mundo.objetivo.tipo !== 'sobreviver' && mundo.objetivo.tipo !== 'chefe') moeda(mundo, e.x, e.z, mundo.objetivo.tipo === 'cacar' ? BOLADA.marcado : 1);
    else if (e.tipo !== 'morte' && e.tipo !== 'engoliu') continue;
    else if (e.chefe) moeda(mundo, e.x, e.z, BOLADA.chefe);
    else if (e.elite) moeda(mundo, e.x, e.z, BOLADA.elite);
    else if ((mundo.roteiro.pingadas ?? 0) < teto && mundo.sorte.proximo() < chance) {
      mundo.roteiro.pingadas = (mundo.roteiro.pingadas ?? 0) + valor;
      moeda(mundo, e.x, e.z);
    }
  }
}

// ao fim de cada passo, antes das cartas
export function fecharPasso(mundo, dt) {
  if (mundo.fase.id === 'mapa' || mundo.vencida) return;
  const venceu = passoObjetivo(mundo, dt);
  const novos = mundo.eventos.slice(mundo.roteiro.desde);
  soltarMoedas(mundo, novos);
  passoMissoes(mundo, novos, venceu);
  if (venceu) vencer(mundo);
}

// o mar para: os bichos somem, o que voava cai e as moedas boiando vêm para casa
function vencer(mundo) {
  mundo.vencida = COMEMORA;
  mundo.feito = 1;
  mundo.inimigos = [];
  mundo.projeteis = [];
  mundo.zonas = [];
  mundo.perigos = mundo.perigos.filter((p) => p.tipo !== 'erupcao');
  Object.assign(mundo.roteiro, { agenda: [], pendentes: [] });
  for (const j of mundo.jogadores) { j.opcoes = []; j.furia.t = -1; }
  mundo.eventos.push({ tipo: 'fase-vencida', x: mundo.jogador.x, z: mundo.jogador.z });
}

function comemorar(mundo, dt) {
  for (const c of mundo.coletaveis) {
    c.idade += dt;
    if (c.tipo !== 'moeda') continue;
    const [j] = vivos(mundo);
    if (!j) break;
    atrair(c, j);
    // as distantes voam: têm de chegar antes do fim
    const d = Math.hypot(j.x - c.x, j.z - c.z);
    const anda = Math.min(d, (d / Math.max(dt, mundo.vencida - 0.5)) * dt);
    if (d) { c.x += ((j.x - c.x) / d) * anda; c.z += ((j.z - c.z) / d) * anda; }
  }
  cadaNavio(mundo, (j) => { j.protegido = Math.max(j.protegido, 1); passoColeta(mundo, dt); });
  conferirMoedas(mundo);
  if ((mundo.vencida -= dt) <= 0) {
    mundo.vencida = 1e-9; // continua marcada como vencida
    terminar(mundo, 'vitoria');
  }
}
