// Bichos e navios inimigos. xp é o valor do tesouro que deixam; contato é o dano ao encostar.
// indigesto: o navio não engole, por maior que seja.
export const INIMIGOS = {
  piranha: { nome: 'Piranha', vida: 9, velocidade: 6.6, giro: 3, raio: 0.7, contato: 5, xp: 0.8 },
  caranguejo: { nome: 'Caranguejo', vida: 20, velocidade: 3.8, giro: 4, raio: 0.95, contato: 8, xp: 0.9 },
  gaivota: { nome: 'Gaivota pirata', vida: 14, velocidade: 8.6, giro: 1.7, raio: 0.8, contato: 6, xp: 0.9, voa: true },
  aguaviva: { nome: 'Água-viva', vida: 34, velocidade: 2.5, giro: 2, raio: 1.1, contato: 11, xp: 1.3, aoMorrer: true },
  bote: { nome: 'Bote pirata', vida: 46, velocidade: 4.9, giro: 1.8, raio: 1.4, contato: 9, xp: 2, tiro: { dano: 8, recarga: 3, alcance: 17, velocidade: 10 } },
  tartaruga: { nome: 'Tartaruga blindada', vida: 130, velocidade: 2.8, giro: 1.2, raio: 1.7, contato: 15, xp: 3 },
  brulote: { nome: 'Navio-bomba', vida: 38, velocidade: 7, giro: 1.3, raio: 1.3, contato: 0, xp: 2, explosao: { dano: 26, area: 5 }, aoMorrer: true, indigesto: true },
  sereia: { nome: 'Sereia', vida: 60, velocidade: 4.3, giro: 2.5, raio: 1, contato: 8, xp: 2.5, tiro: { dano: 6, recarga: 3.6, alcance: 20, velocidade: 8, lentidao: 1.6 } },
  canhoneira: { nome: 'Canhoneira', vida: 170, velocidade: 4.1, giro: 1.1, raio: 2, contato: 14, xp: 5, tiro: { dano: 11, recarga: 4, alcance: 21, velocidade: 11, quantidade: 3 } },
  tubarao: { nome: 'Tubarão', vida: 42, velocidade: 6.8, giro: 2.2, raio: 1.2, contato: 10, xp: 2.5 },
  jangada: { nome: 'Jangada pirata', vida: 55, velocidade: 4.6, giro: 1.6, raio: 1.4, contato: 8, xp: 2.2, tiro: { dano: 9, recarga: 3.4, alcance: 18, velocidade: 10 } },
  corsario: { nome: 'Corsário', vida: 210, velocidade: 5.4, giro: 1.2, raio: 2.1, contato: 14, xp: 6, tiro: { dano: 10, recarga: 4.2, alcance: 20, velocidade: 11, quantidade: 3 } },
  capitao: { nome: 'Capitão Barba de Sal', vida: 1500, velocidade: 6, giro: 1.3, raio: 2.3, contato: 18, xp: 30, indigesto: true, tiro: { dano: 12, recarga: 3.4, alcance: 23, velocidade: 12, quantidade: 5 } },
  tentaculo: { nome: 'Tentáculo', vida: 220, velocidade: 0, giro: 0, raio: 1.4, contato: 14, xp: 1, indigesto: true },
  kraken: { nome: 'Kraken', chefe: true, vida: 2600, velocidade: 3.4, giro: 1.5, raio: 4.6, contato: 22, xp: 40 },
  megalodonte: { nome: 'Megalodonte', chefe: true, vida: 4000, velocidade: 7.2, giro: 1.5, raio: 4.2, contato: 26, xp: 80 },
  holandes: { nome: 'Holandês Voador', chefe: true, vida: 5500, velocidade: 7, giro: 1.1, raio: 3.6, contato: 25, xp: 70 },
  leviata: { nome: 'Leviatã', chefe: true, vida: 10000, velocidade: 6.5, giro: 1.3, raio: 5, contato: 32, xp: 80 },
};
