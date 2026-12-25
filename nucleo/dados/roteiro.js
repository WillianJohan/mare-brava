// O que aparece no mar e quando. Só dados: quem lê é nucleo/inimigos.js.
// Curvas são pares [segundo, valor], ligados em linha reta.
export const ROTEIRO = {
  // quantos inimigos comuns o fluxo tenta manter vivos
  vivos: [[0, 8], [60, 14], [120, 25], [240, 50], [420, 80], [600, 108], [700, 130], [960, 130]],
  // multiplicadores de vida e de dano de quem nasce
  vida: [[0, 1], [60, 1], [120, 1.25], [240, 2], [360, 3.6], [480, 6.5], [600, 11], [720, 17]],
  dano: [[0, 0.7], [90, 0.9], [240, 1.1], [360, 1.35], [480, 1.7], [720, 2.5]],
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
  // `ataques` são sorteados para estes horários (mais ou menos 8 s); os piratas vêm sempre nos deles
  horarios: [
    { t: 45 }, { t: 95 }, { t: 150 }, { t: 195, pirata: true }, { t: 280 }, { t: 315 }, { t: 385 }, { t: 410, pirata: true }, { t: 440 },
    { t: 530 }, { t: 555, pirata: true }, { t: 590 }, { t: 640 }, { t: 680 },
  ],
  // `de` é o segundo a partir do qual pode vir; `n`, a curva de quantos vêm
  ataques: [
    { de: 0, formacao: 'linha', tipo: 'piranha', n: [[45, 9], [280, 22], [530, 30]], texto: 'Cardume de piranhas!' },
    { de: 80, formacao: 'circulo', tipo: 'caranguejo', n: [[95, 14], [360, 24], [680, 32]], texto: 'Cerco de caranguejos!' },
    { de: 0, formacao: 'revoada', tipo: 'gaivota', n: [[45, 5], [150, 10], [440, 20], [680, 26]], texto: 'Revoada de gaivotas!' },
    { de: 270, formacao: 'circulo', tipo: 'aguaviva', n: [[270, 12], [640, 22]], texto: 'Anel de águas-vivas!' },
    { de: 270, formacao: 'linha', tipo: 'tartaruga', n: [[270, 5], [680, 9]], texto: 'Muralha de cascos!' },
    { de: 300, formacao: 'flotilha', tipo: 'brulote', n: [[300, 3], [385, 4], [680, 6]], texto: 'Navios-bomba!' },
    { de: 370, formacao: 'flotilha', tipo: 'sereia', n: [[370, 3], [680, 5]], texto: 'Canto das sereias!' },
    { de: 520, formacao: 'flotilha', tipo: 'canhoneira', n: [[520, 2], [590, 3], [680, 4]], texto: 'Canhoneiras à vista!' },
    { de: 0, pirata: true, formacao: 'armada', tipo: 'corsario', n: [[195, 2], [410, 3], [555, 4]], junto: { tipo: 'jangada', mais: 2 }, texto: 'Ataque pirata!' },
  ],
  // vida é a total do elite; o tipo sai no sorteio, mais ou menos 12 s em volta da hora
  elites: [
    { t: 120, tipos: ['caranguejo', 'jangada', 'tubarao'], vida: 380 },
    { t: 300, tipos: ['sereia', 'tartaruga', 'corsario', 'bote'], vida: 1300 },
    { t: 600, tipos: ['capitao', 'capitao', 'canhoneira', 'corsario'], vida: 4800 },
  ],
  // a hora diz a força do chefe; quem vem nela é sorteado, até o último, que encerra a partida
  chefes: [{ t: 240, vida: 2600, dano: 1 }, { t: 360, vida: 5500, dano: 1.15 }, { t: 480, vida: 10000, dano: 1.35 }, { t: 720, vida: 26000, dano: 1.7, final: true }],
  tiposDeChefe: ['kraken', 'megalodonte', 'holandes', 'leviata'],
  danoDeChefe: { kraken: 1, megalodonte: 1.05, holandes: 1.1, leviata: 1.25 }, // o quanto os golpes de cada um já são fortes
  // segundos que um chefe aguarda o anterior afundar
  esperaDoChefe: 45,
  mares: {
    frenesi: { dura: 25, ritmo: 1.2, xp: 2, nome: 'Frenesi!', texto: 'Bichos mais rápidos, pérolas em dobro' },
    fartura: { dura: 25, xp: 1.4, alcance: 3, nome: 'Maré de fartura!', texto: 'As pérolas vêm de longe' },
    cacada: { dura: 45, nome: 'Cabeça a prêmio!', texto: 'Afunde o marcado antes que ele fuja' },
    carga: { dura: 20, nome: 'Carga perdida!', texto: 'Tem barril boiando em volta' },
  },
  janelasDeMare: [[60, 85], [165, 185], [262, 275], [505, 520], [615, 660]],
  cacada: { tipos: ['corsario', 'bote', 'tartaruga', 'jangada'], vida: [[60, 260], [180, 650], [300, 1200], [520, 3000], [660, 4500]] },
};

export function curva(pontos, t) {
  let [t0, v0] = pontos[0];
  for (const [t1, v1] of pontos) {
    if (t <= t1) return t1 === t0 ? v1 : v0 + ((v1 - v0) * (t - t0)) / (t1 - t0);
    [t0, v0] = [t1, v1];
  }
  return v0;
}
