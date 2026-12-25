// O que o estaleiro vende. `pede`: o que libera a compra — { fase } vencida ou { modulo, nivel } alcançado numa fase.
// Subir o módulo no estaleiro (1 a 4) faz ele começar a fase nesse nível.
export const NIVEL_NO_ESTALEIRO = 4;
export const NIVEL_DE_PASSIVO = 3;

export const MODULOS_A_VENDA = {
  canhao: { preco: 0 },
  // depois da primeira praia
  ariete: { preco: 60, pede: { fase: '1-1' } }, balista: { preco: 90, pede: { fase: '1-2' } }, barris: { preco: 110, pede: { fase: '1-3' } },
  arqueiros: { preco: 120, pede: { fase: '1-4' } }, ancora: { preco: 160, pede: { fase: '1-5' } }, vigia: { preco: 220, pede: { fase: '2-1' } },
  metralha: { preco: 180, pede: { modulo: 'canhao', nivel: 5 } }, arpao: { preco: 200, pede: { modulo: 'balista', nivel: 5 } },
  morteiro: { preco: 280, pede: { modulo: 'canhao', nivel: 8 } }, oleo: { preco: 200, pede: { modulo: 'barris', nivel: 5 } },
  gaivotas: { preco: 300, pede: { fase: '2-3' } }, bumerangue: { preco: 320, pede: { fase: '2-4' } },
  coco: { preco: 340, pede: { fase: '2-5' } }, minas: { preco: 340, pede: { modulo: 'barris', nivel: 8 } },
  mago: { preco: 480, pede: { fase: '3-2' } }, gelo: { preco: 480, pede: { fase: '3-3' } },
  macarico: { preco: 560, pede: { modulo: 'ariete', nivel: 8 } }, sifao: { preco: 600, pede: { modulo: 'macarico', nivel: 5 } },
  tridente: { preco: 700, pede: { modulo: 'mago', nivel: 8 } },
};

// passivas: `a` soma aos atributos por nível (1..3), como os poderes; `t` é o texto de cada nível.
// Comportamento que não é atributo fica em nucleo/campanha/passivos.js, pelo id.
export const TRIPULACAO = [
  { id: 'artilheiro', nome: 'Dona Pólvora', icone: '👩‍🚒', cargo: 'Artilheira', preco: 80, pede: { fase: '1-2' }, a: { dano: [0.1, 0.17, 0.25] }, t: ['+10% de dano', '+17% de dano', '+25% de dano'] },
  { id: 'cozinheiro', nome: 'Seu Panela', icone: '👨‍🍳', cargo: 'Cozinheiro', preco: 100, pede: { fase: '1-3' }, a: { regeneracao: [0.5, 1, 1.7] }, t: ['Conserta o barco aos poucos', 'Conserta melhor', 'Conserta muito bem'] },
  { id: 'timoneiro', nome: 'Zé Leme', icone: '🧭', cargo: 'Timoneiro', preco: 140, pede: { fase: '1-5' }, a: { velocidade: [0.08, 0.13, 0.18], giro: [0.12, 0.2, 0.3] }, t: ['Mais rápido e vira melhor', 'Bem mais rápido', 'Voa baixo'] },
  { id: 'contador', nome: 'Tia Moedinha', icone: '🧮', cargo: 'Contadora', preco: 220, pede: { fase: '2-2' }, a: {}, t: ['+10% de moedas no fim', '+17% de moedas no fim', '+25% de moedas no fim'] },
  { id: 'vigilante', nome: 'Olho Só', icone: '🏴‍☠️', cargo: 'Mira', preco: 300, pede: { fase: '2-4' }, a: { critico: [0.08, 0.14, 0.2] }, t: ['Às vezes o tiro dói em dobro', 'Mais tiros em dobro', '1 em cada 5 dói em dobro'] },
  { id: 'carpinteiro', nome: 'Mestre Prego', icone: '🔨', cargo: 'Carpinteiro', preco: 380, pede: { fase: '3-1' }, a: { vida: [0.15, 0.25, 0.38], armadura: [0, 1, 2] }, t: ['+15% de vida', '+25% de vida e casco duro', '+38% de vida e casco duríssimo'] },
  { id: 'cantora', nome: 'Voz de Maré', icone: '🧜‍♀️', cargo: 'Cantora', preco: 520, pede: { fase: '3-4' }, a: {}, t: ['Fúria enche 20% mais rápido', 'Fúria enche 35% mais rápido', 'Fúria enche 50% mais rápido'] },
  { id: 'relojoeiro', nome: 'Tique-Taque', icone: '⏱️', cargo: 'Relojoeiro', preco: 800, pede: { fase: '4-3' }, a: { cadencia: [0.1, 0.17, 0.25] }, t: ['Armas 10% mais rápidas', 'Armas 17% mais rápidas', 'Armas 25% mais rápidas'] },
];
export const RELIQUIAS = [
  { id: 'gemea', nome: 'Bala Gêmea', icone: '🎱', preco: 200, pede: { fase: '2-1' }, a: {}, t: ['1 em cada 4 tiros se divide em dois', '1 em cada 2 se divide', 'Todo tiro se divide em dois'] },
  { id: 'escama', nome: 'Escama de Dragão', icone: '🔥', preco: 240, pede: { fase: '2-3' }, a: { fogo: [0.2, 0.35, 0.5] }, t: ['+20% de dano de fogo', '+35% de dano de fogo', '+50% de dano de fogo'] },
  { id: 'bussola', nome: 'Bússola Teimosa', icone: '🧲', preco: 180, pede: { fase: '2-2' }, a: { coleta: [0.4, 0.7, 1.1], experiencia: [0.06, 0.1, 0.15] }, t: ['Puxa pérolas de mais longe', 'Puxa de bem mais longe', 'Puxa de longe demais'] },
  { id: 'coral', nome: 'Coral Teimoso', icone: '🪸', preco: 360, pede: { fase: '3-2' }, a: {}, t: ['1 vez por fase, segura a vida em 1', 'E ainda cura 20%', 'E ainda cura 40%'] },
  { id: 'geleira', nome: 'Lasca Eterna', icone: '🧊', preco: 420, pede: { fase: '3-3' }, a: { gelo: [0.25, 0.45, 0.7] }, t: ['Gelo dura 25% mais', 'Gelo dura 45% mais', 'Gelo dura 70% mais'] },
  { id: 'faisca', nome: 'Dente de Enguia', icone: '⚡', preco: 460, pede: { fase: '3-5' }, a: { raio: [0.2, 0.35, 0.5] }, t: ['+20% de dano de raio', '+35% de dano de raio', '+50% de dano de raio'] },
  { id: 'estilhaco', nome: 'Pólvora Velha', icone: '💥', preco: 640, pede: { fase: '4-2' }, a: { area: [0.15, 0.25, 0.4] }, t: ['Explosões 15% maiores', 'Explosões 25% maiores', 'Explosões 40% maiores'] },
  { id: 'coroa', nome: 'Coroa Torta', icone: '👑', preco: 1200, pede: { fase: '5-3' }, a: { dano: [0.12, 0.2, 0.3], vida: [-0.1, -0.1, -0.1] }, t: ['+12% de dano, −10% de vida', '+20% de dano, −10% de vida', '+30% de dano, −10% de vida'] },
];
// a Fúria não se compra: cada guardião vencido entrega a dele (chave = navio de quem a Fúria é, em dados/furias.js)
export const FURIA_DO_CHEFE = { '1-5': 'cascudo', '2-5': 'andorinha', '3-5': 'lanterna', '4-5': 'touro', '5-3': 'viralata' };

export const itemPorId = (lista, id) => lista.find((i) => i.id === id);
// preço de subir do nível `de` para o seguinte
export const precoDoModulo = (id, de) => Math.round((Math.max(80, MODULOS_A_VENDA[id].preco) * [0, 0.7, 1.3, 2.2][de]) / 5) * 5;
export const precoDaPassiva = (item, de) => Math.round((item.preco * [1, 1.2, 2.2][de]) / 5) * 5;
