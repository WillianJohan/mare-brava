// Árvores dos módulos na campanha: no nível 5 a arma toma um de dois caminhos (`a` segura o mar, `b` derruba mais forte)
// e no 8 vira a forma final do caminho. A sobrevivência não passa por aqui: lá o módulo vai até o 5 e à `evolucao`.
// `muda`: como em dados/modulos.js (multiplica; `mais` soma). `niveis`: o que o ramo ganha no 6 e no 7.
// `t`: os tijolos de comportamento (nucleo/campanha/tijolos.js); o da forma final substitui o do ramo.
import { moduloPorId } from './modulos.js';

export const NIVEL_DO_RAMO = 5;
export const NIVEL_FINAL = 8;

const forma = (icone, nome, texto, muda, t) => ({ icone, nome, texto, muda, t });
const ramo = (icone, nome, texto, muda, t, niveis, final) => ({ ...forma(icone, nome, texto, muda, t), niveis, final });
// a evolução de sempre, como a forma final de um dos caminhos
const classica = (id, icone, texto, extra, t) => {
  const { nome, muda } = moduloPorId(id).evolucao;
  return forma(icone, nome, texto, { ...muda, ...extra, mais: { ...muda.mais, ...extra?.mais } }, t);
};

const forte = (v) => ({ dano: v });
const rapido = (v) => ({ recarga: v });
const mais = (o) => ({ mais: o });

export const ARVORES = {
  ariete: {
    a: ramo('🌊', 'Proa Trovoada', 'Cada batida solta uma onda que empurra', {}, { onda: { raio: 5, parte: 0.5, empurrao: 14, cada: 0.6 } }, [{ alcance: 1.2 }, forte(1.2)],
      classica('ariete', '🐂', 'Onda enorme: joga o bando para longe', {}, { onda: { raio: 6, parte: 0.6, empurrao: 22, cada: 0.7 } })),
    b: ramo('🪚', 'Proa de Serra', 'Quem leva a batida passa a doer mais', { recarga: 0.8, area: 3 }, { marca: { fator: 1.3, dur: 3 } }, [forte(1.2), rapido(0.85)],
      forma('🦈', 'Dentadura do Abismo', 'Morde sem parar e cada abate conserta', { recarga: 0.65, alcance: 1.2, area: 1.2 }, { marca: { fator: 1.45, dur: 4 }, cura: { v: 0.02, cada: 0.8 } })),
  },
  balista: {
    a: ramo('⛓️', 'Virote Acorrentado', 'O acerto salta em choque para os vizinhos', { arco: 1.8, mais: { quantidade: 2 } }, { elo: { n: 2, parte: 0.55, raio: 8, cada: 0.25 } }, [mais({ perfura: 2 }), rapido(0.85)],
      forma('🕸️', 'Varal de Trovões', 'Choque em cinco, e quem leva fica tonto', { mais: { perfura: 4 } }, { elo: { n: 5, parte: 0.55, raio: 10, cada: 0.2 }, atordoa: { dur: 0.6, chance: 0.5 } })),
    b: ramo('🪵', 'Virote de Tronco', 'Um dardão que caça o mais forte e marca', { arco: 1.6, area: 3.5, preferencia: 'forte', mais: { quantidade: 1 } }, { marca: { fator: 1.3, dur: 4 } }, [forte(1.2), rapido(0.85)],
      classica('balista', '🔱', 'Três dardões que atravessam tudo', {}, { marca: { fator: 1.35, dur: 4 } })),
  },
  macarico: {
    a: ramo('♨️', 'Bafo de Caldeirão', 'Sopro largo que deixa brasa no mar', { arco: 1.4 }, { poca: { el: 'fogo', raio: 2.4, dur: 2.5, parte: 0.8, cada: 0.9 } }, [{ arco: 1.15 }, { alcance: 1.15 }],
      forma('🦖', 'Dragão Pai', 'Cospe para todo lado um mar de brasa', { arco: 1.8, alcance: 1.2 }, { poca: { el: 'fogo', raio: 3.2, dur: 3.5, parte: 0.8, cada: 0.7 } })),
    b: ramo('🔵', 'Maçarico Fino', 'Chama fina e comprida que amolece o alvo', { arco: 0.6, alcance: 1.35 }, { marca: { fator: 1.25, dur: 2 } }, [forte(1.2), { alcance: 1.15 }],
      classica('macarico', '🐲', 'Chama azul e longa que derrete o grandão', {}, { marca: { fator: 1.35, dur: 2.5 } })),
  },
  arpao: {
    a: ramo('🥅', 'Arpão de Rede', 'Ao fisgar, arrasta os vizinhos junto', { arco: 1.4, area: 3, mais: { quantidade: 1, perfura: 2 } }, { puxa: { raio: 7, forca: 14, cada: 0.3 } }, [mais({ quantidade: 1 }), rapido(0.85)],
      classica('arpao', '🐙', 'Três arpões e um puxão em cada um', {}, { puxa: { raio: 8, forca: 18, cada: 0.15 }, atordoa: { dur: 0.7, chance: 1 } })),
    b: ramo('🗡️', 'Arpão Dentado', 'Crava fundo: o fisgado apanha muito mais', { recarga: 0.85, area: 3, mais: { perfura: 3 } }, { marca: { fator: 1.5, dur: 5 } }, [forte(1.2), rapido(0.85)],
      forma('🐟', 'Ferrão do Marlim', 'Ferrão enorme que cura ao matar', { recarga: 0.75 }, { marca: { fator: 1.7, dur: 5 }, cura: { v: 0.03, cada: 0.5 } })),
  },
  tridente: {
    a: ramo('🧊', 'Garfo Geada', 'Os raios deixam o bando lento e frio', { area: 1.15 }, { gelo: { dur: 1, lentidao: 0.45, chance: 0.6 } }, [{ duracao: 1.2 }, mais({ saltos: 1 })],
      forma('⛄', 'Garfo do Inverno', 'Crava uma nevasca que congela em volta', { area: 1.3, duracao: 1.3 }, { gelo: { dur: 1.6, lentidao: 0.55, chance: 1 }, poca: { el: 'geada', raio: 3, dur: 3, parte: 0.2, cada: 1.4 } })),
    b: ramo('🌩️', 'Garfo Turbinado', 'Raios mais fortes, direto no grandão', { preferencia: 'forte' }, {}, [forte(1.2), mais({ saltos: 1 })],
      classica('tridente', '👑', 'Três tridentes ligados por raios', { liga: true })),
  },
  bumerangue: {
    a: ramo('🌪️', 'Leme de Ventania', 'O leme empurra o bando por onde passa', { area: 1.2 }, { onda: { raio: 3.5, parte: 0.4, empurrao: 12, cada: 0.35 } }, [{ area: 1.15 }, rapido(0.85)],
      classica('bumerangue', '🎡', 'Lemes enormes que rodam o navio todo', { roda: true }, { onda: { raio: 4, parte: 0.4, empurrao: 14, cada: 0.35 } })),
    b: ramo('🪓', 'Leme Afiado', 'Cada corte solta duas lascas', {}, { divide: { n: 2, parte: 0.45, cada: 0.2 } }, [forte(1.2), { alcance: 1.15 }],
      forma('⚙️', 'Serra de Timão', 'Serras que soltam lascas e marcam o alvo', { mais: { quantidade: 1 } }, { divide: { n: 4, parte: 0.45, cada: 0.18 }, marca: { fator: 1.25, dur: 2 } })),
  },
  canhao: {
    a: ramo('🎈', 'Bala Estufada', 'Estouro largo que empurra o bando', { area: 1.15 }, { onda: { raio: 4, parte: 0.35, empurrao: 12, cada: 0.5 } }, [mais({ quantidade: 1 }), { area: 1.1 }],
      classica('canhao', '🎖️', 'Cortina de balas que empurra tudo', { area: 1.1 }, { onda: { raio: 4.5, parte: 0.35, empurrao: 14, cada: 0.45 } })),
    b: ramo('🎯', 'Bala de Ferro', 'Mira o mais forte, fura e marca', { area: 0.7, preferencia: 'forte', mais: { perfura: 1 } }, { marca: { fator: 1.25, dur: 3 } }, [forte(1.2), rapido(0.85)],
      forma('☄️', 'Dedo do Capitão', 'Balaços que racham em seis no alvo', { mais: { perfura: 2 } }, { marca: { fator: 1.35, dur: 3 }, divide: { n: 6, parte: 0.3, cada: 0.3 } })),
  },
  metralha: {
    a: ramo('🌶️', 'Chumbo Pimenta', 'O chumbo põe o bando para arder', {}, { brasa: { dur: 2.5, parte: 0.6 } }, [mais({ quantidade: 2 }), { alcance: 1.15 }],
      classica('metralha', '👹', 'Leque de brasa que deixa o mar ardendo', {}, { brasa: { dur: 3, parte: 0.6 }, poca: { el: 'fogo', raio: 2.2, dur: 2, parte: 1.2, cada: 0.8 } })),
    b: ramo('📌', 'Chumbo de Prego', 'Leque fechado: prego que fura e marca', { leque: 0.55, alcance: 1.2, mais: { perfura: 1 } }, { marca: { fator: 1.2, dur: 2 } }, [forte(1.2), rapido(0.85)],
      forma('🦔', 'Porco-Espinho', 'Saraivada de pregos que atravessa a fila', { recarga: 0.75, mais: { quantidade: 4, perfura: 2 } }, { marca: { fator: 1.3, dur: 2.5 } })),
  },
  arqueiros: {
    a: ramo('🍯', 'Flecha Melada', 'Flechada gruda: o bando fica lento', {}, { gelo: { dur: 1.2, lentidao: 0.45, chance: 0.5 } }, [mais({ quantidade: 1 }), rapido(0.85)],
      classica('arqueiros', '🌧️', 'Um temporal de flechas que segura tudo', {}, { gelo: { dur: 1.4, lentidao: 0.55, chance: 0.6 } })),
    b: ramo('💘', 'Flecha do Cupido', 'Cada flechada faz o alvo doer mais', { preferencia: 'forte' }, { marca: { fator: 1.3, dur: 3 } }, [forte(1.2), mais({ perfura: 1 })],
      forma('🦅', 'Flechas de Águia', 'Flechas que se partem no alvo marcado', { recarga: 0.7, mais: { quantidade: 1 } }, { marca: { fator: 1.45, dur: 3 }, divide: { n: 2, parte: 0.4, cada: 0.25 } })),
  },
  sifao: {
    a: ramo('🫕', 'Fogo Grudento', 'Poças maiores que seguram quem pisa', { area: 1.25 }, { gelo: { dur: 0.6, lentidao: 0.4, chance: 1 } }, [{ duracao: 1.2 }, mais({ quantidade: 1 })],
      classica('sifao', '🔥', 'Um mar de fogo que não deixa ninguém sair', {}, { gelo: { dur: 0.8, lentidao: 0.5, chance: 1 } })),
    b: ramo('💠', 'Fogo Azul', 'Poça pequena e braba no mais forte', { area: 0.85, preferencia: 'forte' }, { brasa: { dur: 3, parte: 1 } }, [forte(1.2), rapido(0.85)],
      forma('🌞', 'Sol de Bolso', 'Derrete o grandão e quem estiver colado', { recarga: 0.8 }, { brasa: { dur: 4, parte: 1.2 }, marca: { fator: 1.3, dur: 2 } })),
  },
  barris: {
    a: ramo('🐣', 'Barril Parideiro', 'Cada estouro solta barrizinhos', { filhos: 2 }, {}, [{ area: 1.15 }, mais({ quantidade: 1 })],
      classica('barris', '🛢️', 'Paiol que espalha barris por todo lado', { filhos: 1.5 }, {})),
    b: ramo('😈', 'Barril do Capeta', 'Um estouro só, forte e com fogo no mar', {}, { poca: { el: 'fogo', raio: 3, dur: 3, parte: 0.15, cada: 0.8 } }, [forte(1.2), rapido(0.85)],
      forma('🎇', 'Tonel do Juízo', 'Estouro gigante que deixa um vulcão', { area: 1.35 }, { poca: { el: 'fogo', raio: 4.5, dur: 4, parte: 0.18, cada: 0.6 }, onda: { raio: 7, parte: 0.3, empurrao: 14, cada: 1 } })),
  },
  oleo: {
    a: ramo('🐡', 'Cola de Baiacu', 'Mancha maior em que o bando quase para', { area: 1.3, lentidao: 1.35 }, {}, [{ duracao: 1.2 }, { area: 1.15 }],
      classica('oleo', '🦑', 'Uma maré que prende e corrói o casco', {}, { atordoa: { dur: 0.5, chance: 0.06 } })),
    b: ramo('🫒', 'Óleo Fervendo', 'A mancha queima e deixa o bicho mole', {}, { marca: { fator: 1.3, dur: 1.5 } }, [forte(1.3), rapido(0.85)],
      forma('🍳', 'Fritadeira do Diabo', 'Frita quem pisa e estoura em chamas', { area: 1.2 }, { marca: { fator: 1.45, dur: 2 }, poca: { el: 'fogo', raio: 3, dur: 3, parte: 1, cada: 1, aoMatar: true } })),
  },
  minas: {
    a: ramo('❄️', 'Mina Picolé', 'O estouro congela quem sobrar', { area: 1.15 }, { gelo: { dur: 2, lentidao: 0.55, chance: 1 } }, [mais({ quantidade: 1 }), { area: 1.15 }],
      classica('minas', '🏔️', 'Um campo que explode e vira geleira', {}, { gelo: { dur: 2.2, lentidao: 0.6, chance: 1 }, poca: { el: 'geada', raio: 3.5, dur: 3, parte: 0.08, cada: 0.7 } })),
    b: ramo('🐗', 'Mina Gorda', 'Estouro bem mais forte, que marca', { recarga: 0.9 }, { marca: { fator: 1.25, dur: 4 } }, [forte(1.2), rapido(0.85)],
      forma('💣', 'Ouriço Atômico', 'Explode e solta espinhos para todo lado', { area: 1.25 }, { marca: { fator: 1.35, dur: 4 }, divide: { n: 8, parte: 0.3, cada: 0.3 } })),
  },
  ancora: {
    a: ramo('🧲', 'Âncora Puxona', 'A volta arrasta os bichos para a corrente', { alcance: 1.15 }, { puxa: { raio: 4.5, forca: 9, cada: 0.3 } }, [mais({ quantidade: 1 }), { alcance: 1.15 }],
      classica('ancora', '🌀', 'Quatro âncoras que sugam e moem', {}, { puxa: { raio: 5.5, forca: 11, cada: 0.25 } })),
    b: ramo('🥵', 'Âncora em Brasa', 'Ferro quente: quem leva sai pegando fogo', {}, { brasa: { dur: 3, parte: 0.8 } }, [forte(1.2), { velocidade: 1.15 }],
      forma('🗻', 'Âncora do Vulcão', 'Bigorna em chamas que pinga lava', { area: 1.5 }, { brasa: { dur: 3, parte: 1 }, poca: { el: 'fogo', raio: 2.2, dur: 2, parte: 0.3, cada: 0.6 } })),
  },
  coco: {
    a: ramo('🍧', 'Coco Gelado', 'Cada quique deixa o bicho congelado', { mais: { saltos: 1 } }, { gelo: { dur: 1.4, lentidao: 0.5, chance: 0.7 } }, [mais({ saltos: 1 }), mais({ quantidade: 1 })],
      forma('🍨', 'Sorveteria do Macaco', 'Quica sem fim e deixa rastro de geada', { mais: { saltos: 3, quantidade: 1 } }, { gelo: { dur: 1.6, lentidao: 0.6, chance: 1 }, poca: { el: 'geada', raio: 2.6, dur: 2.5, parte: 0.15, cada: 0.6 } })),
    b: ramo('💥', 'Coco Bomba', 'Coco estoura a cada quique', { area: 2.2 }, {}, [forte(1.2), rapido(0.85)],
      classica('coco', '🦍', 'Cocos explosivos com o dobro de quiques', { area: 1.15 }, {})),
  },
  morteiro: {
    a: ramo('🫧', 'Granada Ralo', 'O estouro chupa o bando para o meio', { area: 1.15 }, { puxa: { raio: 8, forca: 16, cada: 0.5 } }, [mais({ quantidade: 1 }), { area: 1.15 }],
      forma('🕳️', 'Buraco no Mar', 'Suga tudo e deixa o bando tonto', { area: 1.35, mais: { quantidade: 1 } }, { puxa: { raio: 11, forca: 24, cada: 0.3 }, atordoa: { dur: 0.8, chance: 0.7 } })),
    b: ramo('🌶️', 'Granada em Brasa', 'Onde cai, o mar fica pegando fogo', {}, { poca: { el: 'fogo', raio: 2.8, dur: 3, parte: 0.2, cada: 0.6 } }, [forte(1.2), rapido(0.85)],
      classica('morteiro', '☄️', 'O céu desaba em pedaços flamejantes', {}, { poca: { el: 'fogo', raio: 3.4, dur: 3.5, parte: 0.2, cada: 0.35 } })),
  },
  mago: {
    a: ramo('🔥', 'Raio em Brasa', 'Deixa fogo onde cai', {}, { brasa: { dur: 3, parte: 0.6 }, poca: { el: 'fogo', raio: 2.2, dur: 2.5, parte: 0.25, cada: 0.8 } }, [mais({ saltos: 1 }), forte(1.2)],
      forma('🌋', 'Tempestade de Fogo', 'Chove raio e o mar vira fogueira', { mais: { quantidade: 1, saltos: 2 } }, { brasa: { dur: 4, parte: 0.8 }, poca: { el: 'fogo', raio: 3, dur: 3, parte: 0.3, cada: 0.45 } })),
    b: ramo('😵', 'Raio Teimoso', 'O choque atordoa: o bicho para', {}, { atordoa: { dur: 0.7, chance: 0.6 } }, [forte(1.2), rapido(0.85)],
      classica('mago', '🌀', 'Dois raios que saltam quase sem parar', {}, { atordoa: { dur: 0.8, chance: 0.7 } })),
  },
  gelo: {
    a: ramo('🌨️', 'Nevasca', 'Onda maior que deixa o mar congelando', { alcance: 1.2 }, { poca: { el: 'geada', raio: 3, dur: 3, parte: 0.2, cada: 0.7 } }, [{ duracao: 1.2 }, rapido(0.85)],
      classica('gelo', '❄️', 'Quem morre congelado estilhaça', {}, { poca: { el: 'geada', raio: 3.5, dur: 3.5, parte: 0.2, cada: 0.5 } })),
    b: ramo('🍡', 'Picolé Pontudo', 'Quem pega o frio quebra mais fácil', {}, { marca: { fator: 1.35, dur: 3 } }, [forte(1.2), rapido(0.85)],
      forma('👸', 'Rainha do Gelo', 'Coroa de lascas que racha os grandões', { recarga: 0.75 }, { marca: { fator: 1.55, dur: 3 }, divide: { n: 3, parte: 0.3, cada: 0.2 } })),
  },
  vigia: {
    a: ramo('🏓', 'Tiro Pingue-Pongue', 'A bala salta para os bichos do lado', {}, { elo: { n: 3, parte: 0.6, raio: 9, cada: 0.2 } }, [rapido(0.85), mais({ perfura: 2 })],
      forma('🕷️', 'Teia do Vigia', 'Cada tiro amarra seis e deixa tonto', { recarga: 0.75 }, { elo: { n: 6, parte: 0.6, raio: 11, cada: 0.2 }, atordoa: { dur: 0.6, chance: 0.6 } })),
    b: ramo('🐱', 'Olho de Lince', 'Acha o mais forte e marca para todos', { recarga: 0.75, mais: { perfura: 4, quantidade: 1 } }, { marca: { fator: 1.4, dur: 4 } }, [forte(1.2), rapido(0.85)],
      classica('vigia', '👁️', 'Tiro sem parar que estoura no caminho', { area: 3.2 }, { marca: { fator: 1.45, dur: 4 } })),
  },
  gaivotas: {
    a: ramo('📢', 'Gaivotas Barulhentas', 'A gritaria atordoa quem leva bicada', { alcance: 1.1 }, { atordoa: { dur: 0.8, chance: 0.35 } }, [mais({ quantidade: 1 }), { alcance: 1.15 }],
      classica('gaivotas', '🕊️', 'Aves enormes que limpam o mar em volta', {}, { atordoa: { dur: 0.9, chance: 0.4 } })),
    b: ramo('🦃', 'Urubus de Estimação', 'Bicam o marcado e devolvem vida', {}, { marca: { fator: 1.25, dur: 2 }, cura: { v: 0.01, cada: 1.2 } }, [forte(1.2), { velocidade: 1.15 }],
      forma('🐓', 'Fênix de Galinheiro', 'Aves em chamas que curam ao matar', { area: 1.3, mais: { quantidade: 1 } }, { brasa: { dur: 3, parte: 0.8 }, cura: { v: 0.015, cada: 0.8 } })),
  },
};

// O dano de cada forma, medido por scripts/medir-poderes.js para nenhuma ficar muito acima ou abaixo das outras:
// [ramo a, ramo b, final a, final b], cada um multiplicando o que veio antes.
const DANO = {
  ariete: [0.45, 0.42, 0.62, 1.5],
  balista: [1.6, 1.03, 1.52, 2.63],
  macarico: [0.74, 3, 1.09, 0.9],
  arpao: [0.4, 2.3, 2.93, 0.98],
  tridente: [1, 2.08, 1.59, 0.61],
  bumerangue: [0.74, 0.98, 1.08, 1.84],
  canhao: [0.55, 0.84, 1.6, 1.8],
  metralha: [0.95, 1.2, 1.85, 1.5],
  arqueiros: [2.74, 2.77, 0.73, 1.31],
  sifao: [0.46, 0.75, 0.95, 1.85],
  barris: [0.9, 0.8, 1.17, 3.66],
  oleo: [1, 1.78, 1.5, 2.1],
  minas: [1.12, 1.57, 1.4, 1.9],
  ancora: [1.16, 1.01, 2.39, 2.75],
  coco: [1.28, 1, 1.4, 1.7],
  morteiro: [0.7, 0.55, 1.03, 1.1],
  mago: [0.45, 1.76, 1.3, 1.35],
  gelo: [1.88, 2.47, 1.33, 4.89],
  vigia: [1.73, 1.45, 0.91, 0.8],
  gaivotas: [1.53, 1.25, 2.18, 2.27],
};
for (const [id, [a, b, fa, fb]] of Object.entries(DANO)) {
  const { a: ra, b: rb } = ARVORES[id];
  for (const [alvo, v] of [[ra, a], [rb, b], [ra.final, fa], [rb.final, fb]]) alvo.muda.dano = v;
}

// Nome, ícone e texto de um módulo instalado ({ id, ramo, evoluido }) conforme a forma que ele tem agora.
export function formaDe({ id, ramo: caminho, evoluido }) {
  const m = moduloPorId(id);
  const r = caminho && ARVORES[id][caminho];
  if (r) return evoluido ? r.final : r;
  return evoluido ? { nome: m.evolucao.nome, icone: m.icone, texto: m.evolucao.texto } : m;
}
