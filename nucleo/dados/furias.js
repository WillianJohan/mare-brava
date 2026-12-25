// A Fúria: um golpe por navio. Só dados; as regras ficam em nucleo/furias/.
// dano: o que um bicho comum leva no golpe inteiro, no começo da partida (cresce junto com a vida do mar)
// elite, chefe: parte da vida máxima deles que o golpe inteiro tira · rival: dano no versus, antes dos cortes de sempre
export const PREPARO = 0.3; // o navio brilha antes do golpe sair

export const CARGA = {
  // pontos para encher, por segundo de partida: sobem junto com o número de bichos no mar
  cheia: [[0, 125], [75, 150], [180, 225], [300, 340], [420, 500], [600, 760], [720, 950]],
  bicho: 1, engolido: 2.5, elite: 8, chefe: 20,
  dano: 0.2, // parte da barra que vale uma vida inteira perdida
  coop: 1.4, // são várias Fúrias no mesmo mar: cada uma demora mais
};

export const FURIAS = {
  andorinha: {
    id: 'tufao', nome: 'Tufão', icone: '🌪️', texto: 'gira invulnerável e mói em volta',
    dura: 4, dano: 130, elite: 0.3, chefe: 0.05, rival: 110,
    raio: 9, pulso: 0.25, embalo: 1.35, puxaPerolas: 20,
  },
  viralata: {
    id: 'fantasmas', nome: 'Frota Fantasma', icone: '👻', texto: 'três navios cruzam atirando',
    dura: 2.8, dano: 110, elite: 0.3, chefe: 0.055, rival: 100,
    navios: 3, lado: 11, atras: 26, velocidade: 27, casco: 3.6, salva: 0.28, tiro: 30,
  },
  touro: {
    id: 'meteoros', nome: 'Chuva de Meteoros', icone: '☄️', texto: 'dez bolas de fogo nos bandos',
    dura: 2.3, dano: 110, elite: 0.3, chefe: 0.055, rival: 100,
    quantos: 10, intervalo: 0.14, queda: 0.75, area: 4.6, alcance: 32, fogo: 3,
  },
  lanterna: {
    id: 'abismo', nome: 'Olho do Abismo', icone: '🌀', texto: 'puxa tudo e implode',
    dura: 2.5, dano: 140, elite: 0.35, chefe: 0.06, rival: 110,
    adiante: 10, raio: 17, puxao: 20, miolo: 10,
  },
  cascudo: {
    id: 'martelo', nome: 'Martelo do Trovão', icone: '🔨', texto: 'três pancadas com raios',
    dura: 2, dano: 150, elite: 0.35, chefe: 0.06, rival: 110,
    pancadas: [[0, 10, 0.4], [0.65, 15, 0.3], [1.3, 21, 0.3]], // [quando, raio, parte do dano]
    atordoa: 1.6, raios: 5,
  },
};
export const furiaDe = (navio) => FURIAS[navio];
