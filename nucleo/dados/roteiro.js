// O que aparece no mar e quando. Só dados: quem lê é nucleo/inimigos.js.
// Curvas são pares [segundo, valor], ligados em linha reta.
export const ROTEIRO = {
  // quantos inimigos comuns o fluxo tenta manter vivos
  vivos: [[0, 8], [60, 14], [120, 25], [240, 50], [420, 80], [600, 108], [700, 130], [960, 130]],
  // multiplicadores de vida e de dano de quem nasce
  vida: [[0, 1], [60, 1], [120, 1.25], [240, 1.8], [360, 2.5], [480, 3.6], [600, 5.2], [720, 7.2]],
  dano: [[0, 0.7], [90, 0.9], [360, 1.18], [720, 1.55]],
  // vale a primeira janela com `ate` maior que o tempo: pesos dos tipos, segundos entre levas e tamanho máximo da leva
  janelas: [
    { ate: 25, tipos: { piranha: 1 }, intervalo: 1.1, leva: 3 },
    { ate: 60, tipos: { piranha: 1 }, intervalo: 1.2, leva: 3 },
    { ate: 120, tipos: { piranha: 3, caranguejo: 2 }, intervalo: 1, leva: 3 },
    { ate: 180, tipos: { piranha: 4, caranguejo: 3, gaivota: 2, tubarao: 0.25 }, intervalo: 0.9, leva: 4 },
    { ate: 240, tipos: { piranha: 3, caranguejo: 3, gaivota: 2, aguaviva: 2, bote: 1, jangada: 0.5, tubarao: 0.25 }, intervalo: 0.8, leva: 4 },
    { ate: 330, tipos: { piranha: 3, caranguejo: 3, gaivota: 2, aguaviva: 2, bote: 1.5, brulote: 0.7, tartaruga: 0.5, jangada: 0.8, corsario: 0.2, tubarao: 0.3 }, intervalo: 0.7, leva: 5 },
    { ate: 420, tipos: { piranha: 3, caranguejo: 3, gaivota: 2, aguaviva: 2, bote: 1.5, brulote: 1, tartaruga: 0.8, sereia: 0.8, jangada: 1, corsario: 0.3, tubarao: 0.3 }, intervalo: 0.65, leva: 5 },
    { ate: 540, tipos: { piranha: 3, caranguejo: 3, gaivota: 2, aguaviva: 2, bote: 2, brulote: 1, tartaruga: 1, sereia: 0.8, canhoneira: 0.5, jangada: 1.1, corsario: 0.35, tubarao: 0.3 }, intervalo: 0.6, leva: 6 },
    { ate: Infinity, tipos: { piranha: 3, caranguejo: 3, gaivota: 2.5, aguaviva: 2, bote: 2, brulote: 1.2, tartaruga: 1.2, sereia: 1, canhoneira: 0.8, jangada: 1.2, corsario: 0.5, tubarao: 0.35 }, intervalo: 0.5, leva: 7 },
  ],
  // no máximo tantos vivos ao mesmo tempo
  teto: { brulote: 7, sereia: 8, canhoneira: 6, bote: 16, tartaruga: 14, tubarao: 7, jangada: 9, corsario: 4 },
  respiros: [[225, 240], [345, 360], [465, 480], [705, 720]],
  // visitas de tubarões em horários sorteados por partida, além dos que vêm no fluxo
  tubaroes: { de: 80, ate: 690, folga: [65, 120], quantos: [2, 5] },
  fluxoComChefe: 0.4,
  anel: [38, 48],
  longe: 75,
  // formacao: linha (cardume vindo de um lado) | circulo (cerco) | revoada (cruza o mar) | flotilha (grupo junto)
  ondas: [
    { t: 45, formacao: 'linha', tipo: 'piranha', n: 9, texto: 'Cardume de piranhas!' },
    { t: 95, formacao: 'circulo', tipo: 'caranguejo', n: 14, texto: 'Cerco de caranguejos!' },
    { t: 150, formacao: 'revoada', tipo: 'gaivota', n: 10, texto: 'Revoada de gaivotas!' },
    { t: 195, formacao: 'armada', tipo: 'corsario', n: 2, junto: { tipo: 'jangada', n: 4 }, texto: 'Ataque pirata!' },
    { t: 280, formacao: 'linha', tipo: 'piranha', n: 22, texto: 'Cardume faminto!' },
    { t: 360, formacao: 'circulo', tipo: 'caranguejo', n: 24, texto: 'Cerco de caranguejos!' },
    { t: 385, formacao: 'flotilha', tipo: 'brulote', n: 4, texto: 'Navios-bomba!' },
    { t: 410, formacao: 'armada', tipo: 'corsario', n: 3, junto: { tipo: 'jangada', n: 5 }, texto: 'Ataque pirata!' },
    { t: 440, formacao: 'revoada', tipo: 'gaivota', n: 20, texto: 'O céu escureceu!' },
    { t: 530, formacao: 'linha', tipo: 'piranha', n: 30, texto: 'Mar de dentes!' },
    { t: 555, formacao: 'armada', tipo: 'corsario', n: 4, junto: { tipo: 'jangada', n: 6 }, texto: 'Ataque pirata!' },
    { t: 590, formacao: 'flotilha', tipo: 'canhoneira', n: 3, texto: 'Canhoneiras à vista!' },
    { t: 640, formacao: 'circulo', tipo: 'aguaviva', n: 22, texto: 'Anel de águas-vivas!' },
    { t: 680, formacao: 'revoada', tipo: 'gaivota', n: 26, texto: 'O céu escureceu!' },
  ],
  // vida é a total do elite
  elites: [
    { t: 120, tipo: 'caranguejo', vida: 380 },
    { t: 300, tipo: 'sereia', vida: 1300 },
    { t: 600, tipo: 'capitao', vida: 4800 },
  ],
  chefes: [{ t: 240, tipo: 'kraken' }, { t: 360, tipo: 'megalodonte' }, { t: 480, tipo: 'holandes' }, { t: 720, tipo: 'leviata' }],
  // segundos que um chefe aguarda o anterior afundar
  esperaDoChefe: 45,
};
