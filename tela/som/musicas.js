// As partituras: compasso em seis colcheias, um acorde por compasso, melodia em notas MIDI (0 = pausa, -1 = segura).
export const ACORDES = {
  D: [50, 54, 57], G: [43, 47, 50], A: [45, 49, 52], Bm: [47, 50, 54], Dm: [50, 53, 57], C: [48, 52, 55], F: [41, 45, 48], Bb: [46, 50, 53],
  Am: [45, 48, 52], E: [40, 44, 47], Em: [40, 43, 47], B: [47, 51, 54], Cm: [48, 51, 55], Ab: [44, 48, 51], Fm: [41, 44, 48],
};
const compassos = (texto) => texto.trim().split(/[\s|]+/).map(Number);

export const TEMAS = {
  // porto: balanço preguiçoso de taverna
  porto: {
    colcheia: 0.2, estilo: 'taverna',
    acordes: 'D D G D D G A D G D A D G D A D'.split(' '),
    melodia: compassos(`
      69 -1 69 74 -1 74 | 78 -1 76 74 -1 69 | 71 -1 74 79 -1 78 | 76 74 76 69 -1 0 |
      69 -1 74 78 -1 81 | 79 -1 78 76 -1 71 | 73 -1 76 81 79 76 | 74 -1 -1 -1 -1 0 |
      79 -1 79 83 -1 79 | 78 -1 81 74 -1 -1 | 76 -1 73 69 -1 73 | 74 76 78 81 -1 0 |
      83 -1 81 79 -1 76 | 78 -1 74 69 -1 74 | 76 78 79 76 -1 73 | 74 -1 -1 74 -1 0`),
  },
  // três marujadas de partida: cada viagem sorteia uma
  partida1: {
    colcheia: 0.155, estilo: 'marujada',
    acordes: 'Dm Dm C C Dm F C Dm F C Dm A Dm C A Dm'.split(' '),
    melodia: compassos(`
      74 74 74 74 69 74 | 77 -1 76 74 -1 69 | 72 72 72 72 67 72 | 76 -1 74 72 -1 67 |
      74 -1 74 76 -1 77 | 81 -1 81 79 77 76 | 72 -1 76 79 -1 76 | 74 76 72 74 -1 0 |
      77 -1 81 84 -1 81 | 79 -1 76 72 -1 76 | 77 76 74 81 -1 77 | 76 -1 73 69 -1 0 |
      74 77 81 86 -1 81 | 79 -1 76 72 74 76 | 73 76 81 79 76 73 | 74 -1 -1 74 -1 0`),
  },
  partida2: {
    colcheia: 0.15, estilo: 'marujada',
    acordes: 'Am Am G G Am F E Am C G Am E F G E Am'.split(' '),
    melodia: compassos(`
      69 -1 72 76 -1 76 | 76 74 72 74 72 69 | 67 -1 71 74 -1 74 | 74 72 71 72 71 67 |
      69 72 76 81 -1 79 | 77 -1 76 72 -1 69 | 71 -1 68 71 -1 76 | 69 -1 -1 69 -1 0 |
      72 -1 72 76 79 76 | 74 -1 74 79 -1 74 | 76 -1 72 69 -1 72 | 71 68 64 68 71 76 |
      77 -1 77 81 -1 77 | 79 -1 79 83 -1 79 | 80 -1 76 71 74 71 | 69 -1 -1 -1 -1 0`),
  },
  partida3: {
    colcheia: 0.145, estilo: 'marujada',
    acordes: 'G G C G Em C D G C G D Em C G D G'.split(' '),
    melodia: compassos(`
      67 71 74 79 -1 74 | 71 74 71 67 -1 62 | 64 67 72 76 -1 72 | 74 71 67 71 -1 0 |
      76 -1 76 79 76 71 | 72 -1 76 79 -1 76 | 74 -1 78 81 78 74 | 79 -1 -1 67 -1 0 |
      76 79 76 72 76 79 | 74 79 74 71 74 79 | 78 81 78 74 -1 69 | 71 -1 76 79 -1 76 |
      72 -1 72 76 -1 72 | 71 -1 74 79 -1 83 | 81 78 74 72 69 66 | 67 -1 -1 -1 -1 0`),
  },
  // tabuleiro: assobiando de ilha em ilha
  mapa: {
    colcheia: 0.19, estilo: 'taverna', solista: 'flauta', tempero: 'concha',
    acordes: 'G C D G Em C D G C G D Em C D G G'.split(' '),
    melodia: compassos(`
      67 -1 71 74 -1 71 | 72 -1 76 79 -1 76 | 74 -1 78 81 -1 78 | 79 -1 74 71 -1 0 |
      76 -1 79 76 -1 71 | 72 74 76 72 -1 67 | 69 -1 74 78 76 74 | 79 -1 -1 -1 -1 0 |
      76 -1 76 79 -1 76 | 74 -1 71 67 -1 71 | 74 -1 74 78 -1 81 | 79 -1 76 71 -1 0 |
      72 -1 76 79 81 79 | 78 -1 76 74 -1 69 | 71 74 79 83 -1 79 | 79 -1 -1 -1 -1 0`),
  },
  // estaleiro: balanço de oficina, com bigorna
  estaleiro: {
    colcheia: 0.2, estilo: 'oficina', solista: 'marimba',
    acordes: 'F Bb C F Dm Bb C F'.split(' '),
    melodia: compassos(`
      69 -1 72 69 -1 65 | 70 -1 74 70 -1 65 | 72 76 79 76 -1 72 | 77 -1 72 69 -1 0 |
      74 -1 77 74 -1 69 | 74 70 74 77 -1 74 | 76 -1 72 67 72 76 | 77 -1 -1 77 -1 0`),
  },
  // um por mundo: escala, solista e tempero próprios; seguem a tensão como as partidas
  fase1: {
    colcheia: 0.15, estilo: 'marujada', solista: 'marimba', tempero: 'concha',
    acordes: 'C F C G Am F G C'.split(' '),
    melodia: compassos(`
      72 76 79 76 -1 72 | 77 -1 81 77 -1 72 | 76 79 84 79 -1 76 | 74 -1 79 74 -1 0 |
      72 -1 76 81 -1 76 | 77 81 84 81 -1 77 | 79 -1 74 71 74 79 | 72 -1 -1 72 -1 0`),
  },
  fase2: {
    colcheia: 0.155, estilo: 'marujada', solista: 'flauta', tempero: 'madeira',
    acordes: 'Am D Am G Am D E Am'.split(' '),
    melodia: compassos(`
      69 -1 72 76 74 72 | 74 -1 78 81 -1 78 | 76 -1 72 69 -1 72 | 71 74 71 67 -1 0 |
      69 72 76 81 -1 76 | 78 -1 74 69 74 78 | 80 -1 76 71 -1 68 | 69 -1 -1 69 -1 0`),
  },
  fase3: {
    colcheia: 0.165, estilo: 'marujada', solista: 'palheta', tempero: 'coaxo',
    acordes: 'Em Em Am Em Em C B Em'.split(' '),
    melodia: compassos(`
      64 -1 67 70 71 -1 | 67 -1 64 62 64 0 | 69 -1 72 75 76 -1 | 71 -1 67 64 -1 0 |
      64 67 71 70 71 74 | 72 -1 67 64 -1 67 | 71 -1 75 78 -1 75 | 76 -1 -1 64 -1 0`),
  },
  fase4: {
    colcheia: 0.145, estilo: 'marujada', solista: 'corneta', tempero: 'guerra',
    acordes: 'E F E Dm E F Dm E'.split(' '),
    melodia: compassos(`
      64 -1 64 68 -1 71 | 72 -1 69 65 -1 69 | 71 68 64 71 -1 76 | 74 -1 69 65 -1 0 |
      76 -1 76 80 -1 83 | 84 -1 81 77 -1 72 | 74 77 74 69 65 69 | 64 -1 -1 64 -1 0`),
  },
  fase5: {
    colcheia: 0.17, estilo: 'marujada', solista: 'sininho', tempero: 'gelo',
    acordes: 'Cm Ab Fm Cm Ab Fm Bb Cm'.split(' '),
    melodia: compassos(`
      72 -1 -1 75 -1 79 | 80 -1 -1 75 -1 72 | 77 -1 80 84 -1 80 | 79 -1 -1 -1 -1 0 |
      75 -1 80 84 -1 87 | 84 -1 80 77 -1 72 | 74 -1 77 82 -1 77 | 72 -1 -1 72 -1 0`),
  },
  chefe: {
    colcheia: 0.135, estilo: 'batalha',
    acordes: 'Em Em F Em Em C B Em'.split(' '),
    melodia: compassos(`
      64 -1 64 67 -1 71 | 76 -1 75 76 -1 71 | 77 -1 76 72 -1 69 | 71 -1 -1 64 -1 0 |
      76 -1 76 79 -1 83 | 84 -1 83 79 -1 76 | 78 -1 75 71 -1 75 | 76 -1 -1 -1 -1 0`),
  },
  ultimo: {
    colcheia: 0.128, estilo: 'batalha', sinos: true,
    acordes: 'Cm Cm Ab B Cm Fm B Cm Ab Fm Cm B Ab Fm B Cm'.split(' '),
    melodia: compassos(`
      72 -1 72 75 -1 79 | 84 -1 83 79 -1 75 | 80 -1 79 75 -1 72 | 74 -1 75 71 -1 0 |
      72 75 79 84 -1 87 | 86 -1 84 80 -1 77 | 83 -1 79 74 -1 71 | 72 -1 -1 -1 -1 0 |
      84 -1 -1 80 -1 -1 | 84 -1 -1 89 -1 -1 | 87 -1 86 84 -1 79 | 83 -1 -1 -1 -1 0 |
      80 79 80 84 -1 80 | 77 75 77 80 -1 84 | 86 -1 83 79 -1 83 | 84 -1 -1 -1 -1 0`),
  },
  vitoria: {
    colcheia: 0.15, estilo: 'marujada', uma: true,
    acordes: 'D D G D G A D D'.split(' '),
    melodia: compassos(`
      74 74 74 78 -1 81 | 86 -1 -1 81 -1 -1 | 83 -1 79 83 86 83 | 81 -1 -1 78 -1 74 |
      79 -1 83 86 -1 83 | 85 -1 81 76 79 85 | 86 -1 81 78 -1 74 | 86 -1 -1 -1 -1 0`),
  },
  derrota: {
    colcheia: 0.27, estilo: 'lamento', uma: true,
    acordes: 'Dm Bb F C Bb Dm A Dm'.split(' '),
    melodia: compassos(`
      69 -1 -1 74 -1 -1 | 77 -1 -1 74 -1 70 | 72 -1 -1 69 -1 -1 | 67 -1 -1 -1 -1 0 |
      70 -1 -1 74 -1 -1 | 69 -1 -1 65 -1 -1 | 64 -1 -1 61 -1 -1 | 62 -1 -1 -1 -1 -1`),
  },
};
export const PARTIDAS = ['partida1', 'partida2', 'partida3'];
