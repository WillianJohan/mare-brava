// As fases da campanha, em linha reta. Só dados: quem lê é nucleo/campanha/fase.js (regras) e a tela.
// objetivo: sobreviver {tempo} | cacar {n} (marcados) | catar {n} (cargas boiando) | dominar {n} (ilhas) | chefe {chefe}
// forca: 1..25, a dureza do mar (vida, dano e quantos vêm). bichos: pesos de quem aparece.
// missoes: [tipo, valor, parte a mais do dinheiro]. premio: moedas de base.
export const MUNDOS = [
  { id: 1, tema: 'praia', nome: 'Baía da Preguiça', icone: '🏝️', cor: '#19c0cc', texto: 'Água morna, coqueiro e pirata de férias.', perigo: '' },
  { id: 2, tema: 'floresta', nome: 'Mata Engolida', icone: '🌳', cor: '#3f9d58', texto: 'O mar subiu e a floresta não saiu do lugar.', perigo: 'correnteza' },
  { id: 3, tema: 'pantano', nome: 'Pântano do Resmungo', icone: '🐸', cor: '#7f8f3a', texto: 'Tudo aqui coaxa, gruda ou os dois.', perigo: 'lodo' },
  { id: 4, tema: 'dragao', nome: 'Ninho dos Dragões', icone: '🐉', cor: '#e5542f', texto: 'Se a água borbulhar, saia de cima.', perigo: 'erupcao' },
  { id: 5, tema: 'gelo', nome: 'Fim do Mundo', icone: '❄️', cor: '#7fb8ff', texto: 'Frio, fantasma e o que mora embaixo de tudo.', perigo: 'gelo' },
];

const F = (id, nome, forca, premio, objetivo, bichos, missoes, extra = {}) => ({ id, mundo: Number(id[0]), numero: Number(id[2]), nome, forca, premio, objetivo, bichos, missoes, ...extra });
export const FASES = [
  F('1-1', 'Primeira Remada', 1, 60, { tipo: 'sobreviver', tempo: 90 }, { piranha: 3 }, [['abates', 120, 0.15], ['engolir', 8, 0.15], ['vida', 70, 0.2]]),
  F('1-2', 'Carga ao Mar', 2, 75, { tipo: 'catar', n: 6 }, { piranha: 3, caranguejo: 1.5 }, [['abates', 90, 0.15], ['tempo', 110, 0.2], ['moedas', 18, 0.15]]),
  F('1-3', 'Praia Disputada', 3, 90, { tipo: 'dominar', n: 2 }, { piranha: 2.5, caranguejo: 2.5, gaivota: 1 }, [['engolir', 14, 0.15], ['elite', 1, 0.2], ['vida', 40, 0.2]]),
  F('1-4', 'Caça ao Corsário', 4, 110, { tipo: 'cacar', n: 3 }, { piranha: 2, caranguejo: 2, jangada: 1, gaivota: 1 }, [['tempo', 135, 0.2], ['abates', 90, 0.15], ['ilesa', 25, 0.2]]),
  F('1-5', 'Majestade de Casca', 5, 180, { tipo: 'chefe', chefe: 'reicaranguejo' }, { piranha: 2, caranguejo: 3 }, [['tempo', 150, 0.2], ['vida', 30, 0.2], ['engolir', 5, 0.15]]),

  F('2-1', 'Entre as Raízes', 6, 180, { tipo: 'sobreviver', tempo: 130 }, { piranha: 2.5, jacare: 1, gaivota: 1.5 }, [['abates', 105, 0.15], ['ilesa', 30, 0.2], ['engolir', 10, 0.15]]),
  F('2-2', 'Mudas Perdidas', 7, 210, { tipo: 'catar', n: 8 }, { piranha: 2.5, jacare: 1, espada: 0.6 }, [['tempo', 105, 0.2], ['moedas', 24, 0.15], ['vida', 50, 0.2]]),
  F('2-3', 'Clareira Tomada', 8, 250, { tipo: 'dominar', n: 3 }, { caranguejo: 2.5, jacare: 1.2, aguaviva: 1, gaivota: 1 }, [['abates', 110, 0.15], ['elite', 1, 0.2], ['tempo', 140, 0.2]]),
  F('2-4', 'Contrabando na Mata', 9, 280, { tipo: 'cacar', n: 4 }, { jacare: 1.2, bote: 1.2, jangada: 1, piranha: 2 }, [['vida', 40, 0.2], ['engolir', 6, 0.15], ['tempo', 120, 0.2]]),
  F('2-5', 'Dentes na Correnteza', 10, 430, { tipo: 'chefe', chefe: 'megalodonte' }, { piranha: 2.5, tubarao: 0.8 }, [['tempo', 150, 0.2], ['vida', 30, 0.2], ['ilesa', 25, 0.2]]),

  F('3-1', 'Bem-vindo ao Lodo', 11, 410, { tipo: 'sobreviver', tempo: 150 }, { sapo: 1.5, piranha: 2, polvinho: 0.6 }, [['abates', 265, 0.15], ['furia', 3, 0.15], ['vida', 60, 0.2]]),
  F('3-2', 'Potes de Bruxa', 12, 460, { tipo: 'catar', n: 9 }, { sapo: 1.5, enguia: 0.8, aguaviva: 1.5 }, [['tempo', 120, 0.2], ['moedas', 42, 0.15], ['ilesa', 30, 0.2]]),
  F('3-3', 'Ilhotas Coaxantes', 13, 530, { tipo: 'dominar', n: 3 }, { sapo: 2, baiacu: 0.8, tartaruga: 0.6, piranha: 1.5 }, [['engolir', 10, 0.15], ['elite', 2, 0.2], ['vida', 40, 0.2]]),
  F('3-4', 'Cobradores do Brejo', 14, 600, { tipo: 'cacar', n: 5 }, { sapo: 1.5, canhoneira: 0.4, sereia: 0.8, bote: 1.2 }, [['tempo', 140, 0.2], ['abates', 190, 0.15], ['furia', 3, 0.15]]),
  F('3-5', 'O Resmungão', 15, 910, { tipo: 'chefe', chefe: 'kraken' }, { sapo: 1.5, polvinho: 0.8 }, [['tempo', 145, 0.2], ['vida', 30, 0.2], ['abates', 170, 0.15]]),

  F('4-1', 'Água Fervendo', 16, 780, { tipo: 'sobreviver', tempo: 160 }, { dragonete: 1.5, piranha: 2, espada: 0.8 }, [['abates', 390, 0.15], ['ilesa', 30, 0.2], ['vida', 65, 0.2]]),
  F('4-2', 'Ovos Alheios', 17, 880, { tipo: 'catar', n: 10 }, { dragonete: 1.8, brulote: 0.8, gaivota: 1.5 }, [['tempo', 125, 0.2], ['moedas', 55, 0.15], ['furia', 3, 0.15]]),
  F('4-3', 'Pedras Quentes', 18, 1000, { tipo: 'dominar', n: 4 }, { dragonete: 1.6, tartaruga: 1, caranguejo: 2 }, [['elite', 2, 0.2], ['engolir', 12, 0.15], ['tempo', 200, 0.2]]),
  F('4-4', 'Caçadores de Escama', 19, 1140, { tipo: 'cacar', n: 6 }, { dragonete: 1.6, corsario: 0.4, canhoneira: 0.5, brulote: 0.8 }, [['vida', 40, 0.2], ['abates', 250, 0.15], ['tempo', 135, 0.2]]),
  F('4-5', 'Bafo de Vulcão', 20, 1720, { tipo: 'chefe', chefe: 'dragao' }, { dragonete: 1.6 }, [['tempo', 135, 0.2], ['vida', 30, 0.2], ['ilesa', 25, 0.2]]),

  F('5-1', 'Quebra-gelo', 21, 1350, { tipo: 'sobreviver', tempo: 170 }, { pinguim: 1.6, espada: 1, arraia: 0.6 }, [['abates', 340, 0.15], ['vida', 50, 0.2], ['furia', 3, 0.15]]),
  F('5-2', 'Relíquias Congeladas', 22, 1530, { tipo: 'catar', n: 10 }, { pinguim: 1.8, fantasma: 0.5, enguia: 1 }, [['tempo', 118, 0.2], ['moedas', 68, 0.15], ['ilesa', 30, 0.2]]),
  F('5-3', 'O Holandês Não Descansa', 23, 1950, { tipo: 'chefe', chefe: 'holandes' }, { fantasma: 0.6, pinguim: 1.5 }, [['tempo', 135, 0.2], ['vida', 35, 0.2], ['engolir', 8, 0.15]]),
  F('5-4', 'Cemitério de Navios', 24, 1950, { tipo: 'cacar', n: 7 }, { fantasma: 0.8, corsario: 0.6, canhoneira: 0.6, pinguim: 1.5 }, [['elite', 3, 0.2], ['tempo', 125, 0.2], ['abates', 215, 0.15]]),
  F('5-5', 'O Que Mora no Fundo', 25, 3750, { tipo: 'chefe', chefe: 'leviata' }, { pinguim: 1.5, arraia: 0.8, fantasma: 0.5 }, [['tempo', 120, 0.2], ['vida', 30, 0.2], ['furia', 2, 0.15]]),
];
export const fasePorId = (id) => FASES.find((f) => f.id === id);
export const mundoDaFase = (id) => MUNDOS[Number(String(id)[0]) - 1];

// o que cada missão pede, por extenso
export const TEXTO_DA_MISSAO = {
  abates: (n) => `Afunde ${n} inimigos`, engolir: (n) => `Engula ${n} de proa`, vida: (n) => `Não deixe a vida cair de ${n}%`,
  tempo: (n) => `Termine em menos de ${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`, moedas: (n) => `Pegue ${n} moedas no mar`,
  elite: (n) => (n > 1 ? `Afunde ${n} elites` : 'Afunde uma elite'), ilesa: (n) => `Fique ${n} s seguidos sem apanhar`, furia: (n) => `Solte a Fúria ${n} vezes`,
};
