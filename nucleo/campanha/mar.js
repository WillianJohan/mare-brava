// O mar de cada fase, na mesma forma do ROTEIRO: poucos bichos, cada um mais duro e valendo mais.
// Sem marés, Ilha do Tesouro, tubarões de visita nem chefes sorteados.
import { ROTEIRO } from '../dados/roteiro.js';
import { fasePorId } from './fases.js';

// Botões de cada fase, medidos com scripts/medir-campanha.mjs: [dano do mar, xp por bicho, vida do mar].
export const AJUSTE = {
  '1-1': [2.74, 4.35, 2], '1-2': [3.3, 7.16, 2.5], '1-3': [2.55, 3.97, 2.5], '1-4': [0.92, 3.64, 3.5], '1-5': [1.07, 3.03, 1.59],
  '2-1': [1.64, 2.98, 3.67], '2-2': [2.45, 6.88, 4.2], '2-3': [1.35, 2.42, 1.67], '2-4': [0.74, 2.06, 2.04], '2-5': [2.35, 1.56, 2.47],
  '3-1': [1.82, 1.52, 4.07], '3-2': [2.15, 3.55, 1.95], '3-3': [1.13, 1.37, 1.5], '3-4': [0.63, 1.13, 1.88], '3-5': [1.11, 1.99, 2.82],
  '4-1': [2.29, 0.89, 3.3], '4-2': [1.87, 1.23, 1.59], '4-3': [0.68, 0.89, 1.5], '4-4': [0.62, 0.69, 1.45], '4-5': [1.56, 0.89, 3.2],
  '5-1': [1.43, 0.6, 1.78], '5-2': [1.3, 1.76, 3.38], '5-3': [1.65, 1.57, 2.46], '5-4': [0.61, 0.79, 1.26], '5-5': [1.15, 1.6, 2.55],
};

const TEXTOS = {
  piranha: 'Cardume de piranhas!', caranguejo: 'Cerco de caranguejos!', gaivota: 'Revoada de gaivotas!', aguaviva: 'Anel de águas-vivas!',
  tubarao: 'Tubarões!', espada: 'Peixes-espada!', jacare: 'Jacarés à vista!', sapo: 'Chuva de sapos!', dragonete: 'Dragonetes!', pinguim: 'Pinguins em fila!',
};
const FORMACAO = { piranha: 'linha', caranguejo: 'circulo', gaivota: 'revoada', aguaviva: 'circulo', espada: 'linha', tartaruga: 'linha' };
const RARO = ['corsario', 'canhoneira', 'fantasma', 'brulote', 'sereia', 'tartaruga']; // em onda, vem pouco

const EM_DUPLA = 1.35; // dois navios se salvam um ao outro: o mar morde mais

export function marDaFase(id, dupla = false) {
  const fase = fasePorId(id);
  if (!fase) return ROTEIRO;
  const { forca, objetivo } = fase;
  const parte = (forca - 1) / 24;
  const [golpe = 1, xp = 1, casca = 1.5] = AJUSTE[id] ?? [];
  const duro = golpe * (dupla ? EM_DUPLA : 1);
  const { bichos } = fase;
  const vivos = 10 + 24 * parte;
  const vida = (0.9 + 2.4 * parte) * casca;
  const dano = (0.7 + 0.9 * parte) * duro;
  const tipos = Object.keys(bichos);
  const grupo = Math.round(5 + 5 * parte);
  const ataques = [...tipos, tipos[0]].map((tipo, k) => ({
    de: 0, tipo, formacao: FORMACAO[tipo] ?? 'flotilha', texto: k < tipos.length ? TEXTOS[tipo] ?? 'Lá vem mais!' : 'Lá vem mais!',
    n: [[0, RARO.includes(tipo) ? 2 : grupo]],
  }));
  const pedidas = fase.missoes.find(([t]) => t === 'elite')?.[1] ?? 0;
  const deElite = [...new Set([...tipos.filter((t) => t !== 'brulote'), 'caranguejo', 'espada', 'tubarao'])];
  const elites = Array.from({ length: Math.max(1, pedidas) }, (_, k) => ({ t: 45 + 28 * k, tipos: deElite, vida: (220 + 90 * forca) * casca }));
  const chefe = objetivo.tipo === 'chefe' ? objetivo.chefe : null;
  return {
    vivos: [[0, vivos * 0.7], [40, vivos], [200, vivos * 1.3]],
    vida: [[0, vida], [200, vida * 1.5]],
    dano: [[0, dano], [200, dano * 1.15]],
    janelas: [{ ate: Infinity, tipos: bichos, intervalo: 1.1, leva: 3 }],
    teto: ROTEIRO.teto,
    respiros: [[48, 54], [102, 108], [162, 170]],
    tubaroes: { de: Infinity, ate: 0, folga: [1, 1], quantos: [0, 0] },
    fluxoComChefe: 0.45,
    anel: [36, 46],
    longe: 72,
    horarios: [22, 40, 70, 90, 125, 145, 185, 215, 245].map((t) => ({ t })),
    ataques,
    elites,
    chefes: chefe ? [{ t: 28, tipo: chefe, vida: (1100 + 420 * forca) * casca, dano: (0.65 + 0.8 * parte) * duro, final: true }] : [],
    tiposDeChefe: [],
    danoDeChefe: { [chefe]: 1, ...ROTEIRO.danoDeChefe },
    esperaDoChefe: 45,
    mares: {},
    janelasDeMare: [],
    cacada: ROTEIRO.cacada,
    // só das fases: quanto cada pérola vale a mais, quanto a Fúria enche mais rápido, a vida de um alvo marcado e as moedas
    xp,
    carga: 3,
    alvo: (200 + 75 * forca) * casca,
    moedas: { teto: Math.round(12 + 1.3 * forca), chance: 0.16, valor: 1 + Math.floor(forca / 9) },
  };
}
