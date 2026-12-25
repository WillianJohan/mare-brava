// Números gerais da partida. Navios, módulos, poderes e inimigos têm os seus em `dados/`.
export const TITULO = 'Maré Brava';
export const CONFIG = {
  mapa: { raio: 230, avisoMinas: 32, ilhas: 15, livreNoCentro: 32 },
  partida: { duracao: 720 }, // o último chefe chega aqui; vencê-lo encerra a partida
  jogador: { invulneravel: 0.4, freio: 1.6, aceleracao: 3.2, deriva: 3.5 },
  coleta: { raio: 5, puxao: 26, limite: 260 },
  nivel: { base: 6, porNivel: 5, crescimento: 1.09, opcoes: 3, trocas: 2, maximoModulo: 5, tiposPoderes: 7 },
  estagios: [7, 14], // níveis em que o navio cresce
  inimigos: { limite: 220 },
};
