// Cartas de poder. A raridade (1 comum, 2 incomum, 3 raro, 4 épico) É o nível do poder.
// `a`: atributos por raridade, somados aos de base (vetor de 4). O resto do comportamento está em nucleo/poderes/efeitos.js.
// `t`: o texto de cada raridade. `fora`: carta que não convive com esta.
// `tiro`: só vale para arma que dispara projétil reto; sem nenhuma a bordo, a carta não aparece.
export const PODERES = [
  // tiros
  { id: 'gorda', tiro: true, nome: 'Bala gorda', icone: '🎈', a: { tamanho: [0.6, 1, 1.5, 2.2], dano: [0.1, 0.18, 0.26, 0.35], perfura: [0, 0, 1, 2] },
    t: ['Tiros bem maiores.', 'Tiros enormes.', 'Tiros gigantes que atravessam 1 bicho.', 'Bolas colossais que atravessam 2 bichos.'] },
  { id: 'ligeira', nome: 'Mãos ligeiras', icone: '⏱️', a: { cadencia: [0.14, 0.25, 0.36, 0.5] },
    t: ['Todas as armas atiram mais rápido.', 'Todas as armas atiram bem mais rápido.', 'Tiro muito rápido. A cada 20 abates, 3 s de fúria.', 'Tiro rapidíssimo. A cada 10 abates, 3 s de fúria.'] },
  { id: 'extra', tiro: true, nome: 'Bala a mais', icone: '➕', a: { projeteis: [0, 1, 1, 2] },
    t: ['Um tiro extra a cada 2 disparos.', '+1 tiro em todas as armas.', '+1 tiro, e outro sai para trás.', '+2 tiros, e outros 2 saem para trás.'] },
  { id: 'ricochete', tiro: true, nome: 'Bala saltitante', icone: '🏓',
    t: ['O tiro pula para mais 1 bicho.', 'O tiro pula para mais 2 bichos.', 'O tiro pula em 3 bichos e dói mais a cada pulo.', 'O tiro pula em 5 bichos e dói mais a cada pulo.'] },
  { id: 'ponta', tiro: true, nome: 'Ponta de ferro', icone: '📌', a: { perfura: [1, 2, 3, 6], dano: [0.05, 0.08, 0.12, 0.2] },
    t: ['Tiros atravessam 1 bicho.', 'Tiros atravessam 2 bichos.', 'Tiros atravessam 3 bichos, ferindo mais a cada um.', 'Tiros atravessam 6 bichos, ferindo mais a cada um.'] },
  { id: 'eco', nome: 'Eco', icone: '📣',
    t: ['A cada 5 disparos, um se repete.', 'A cada 4 disparos, um se repete.', 'A cada 3 disparos, um se repete.', 'A cada 3 disparos, um se repete 2 vezes.'] },
  { id: 'caco', tiro: true, nome: 'Bala de caco', icone: '💥',
    t: ['O tiro que acerta solta 2 cacos.', 'O tiro que acerta solta 3 cacos.', 'O tiro que acerta solta 4 cacos em chamas.', 'O tiro que acerta solta 6 cacos em chamas.'] },
  { id: 'estouro', tiro: true, nome: 'Estouro grande', icone: '🧨', a: { area: [0.2, 0.35, 0.5, 0.7] },
    t: ['Explosões e ondas maiores.', 'Explosões e ondas bem maiores.', 'Explosões enormes, e 1 em 4 balas explode.', 'Explosões gigantes, e toda bala explode.'] },
  { id: 'olho', nome: 'Olho bom', icone: '🎯', a: { critico: [0.1, 0.17, 0.24, 0.32] },
    t: ['Às vezes o tiro dói em dobro.', 'Muitas vezes o tiro dói em dobro.', 'Muitas vezes o tiro dói o triplo.', 'Muitas vezes o tiro dói o triplo e explode.'] },
  { id: 'longe', tiro: true, nome: 'Vista de águia', icone: '🦅', a: { alcance: [0.2, 0.3, 0.4, 0.55], dano: [0.06, 0.1, 0.15, 0.2] },
    t: ['Tiros vão mais longe.', 'Tiros vão bem mais longe.', 'Os tiros fazem curva atrás do bicho.', 'Os tiros perseguem o bicho sem largar.'] },
  // efeitos
  { id: 'brasa', nome: 'Pólvora quente', icone: '🔥',
    t: ['Alguns tiros põem fogo.', 'Metade dos tiros põe fogo.', 'Todo tiro põe fogo.', 'Todo tiro põe fogo, e o mar queima junto.'] },
  { id: 'gelada', nome: 'Água gelada', icone: '🧊',
    t: ['Alguns tiros congelam.', 'Mais tiros congelam.', 'Tiros congelam, e o congelado estoura em 4 lascas.', 'Muitos tiros congelam, e estouram em 8 lascas.'] },
  { id: 'nuvem', nome: 'Nuvem de estimação', icone: '⛈️',
    t: ['Um raio a cada 3 s em quem está perto.', 'Dois raios a cada 3 s.', 'Três raios a cada 2 s.', 'Seis raios a cada 2 s.'] },
  { id: 'bomba', nome: 'Bicho-bomba', icone: '🐡',
    t: ['Alguns bichos explodem ao morrer.', 'Um em cada 4 bichos explode ao morrer.', 'Um em cada 3 bichos explode, e mais forte.', 'Metade dos bichos explode, em cadeia.'] },
  { id: 'fogos', nome: 'Fogos de artifício', icone: '🎇',
    t: ['A cada 25 abates, 4 foguetes.', 'A cada 25 abates, 7 foguetes.', 'A cada 20 abates, 10 foguetes.', 'A cada 15 abates, 14 foguetes em chamas.'] },
  { id: 'ralo', nome: 'Ralo do mar', icone: '🌀',
    t: ['A cada 12 s, um ralo junta os bichos.', 'A cada 10 s, um ralo grande junta os bichos.', 'Um ralo grande junta os bichos e machuca.', 'Um ralo enorme junta, machuca e explode no fim.'] },
  { id: 'canoa', nome: 'Canoa amiga', icone: '🛶',
    t: ['Uma canoa atira ao seu lado.', 'Duas canoas atiram ao seu lado.', 'Três canoas atiram rápido ao seu lado.', 'Quatro canoas com tiro explosivo.'] },
  { id: 'rastro', nome: 'Rastro de fogo', icone: '☄️',
    t: ['O navio deixa fogo por onde passa.', 'Deixa um fogo que dura mais.', 'Deixa um rastro largo de fogo.', 'Deixa um rio de fogo que dura muito.'] },
  // navio
  { id: 'gigante', nome: 'Navio gigante', icone: '🐋', fora: 'mini', a: { escala: [0.1, 0.18, 0.28, 0.42], vida: [0.2, 0.3, 0.42, 0.6], dano: [0.05, 0.1, 0.15, 0.25] },
    t: ['Navio maior, com mais vida.', 'Navio bem maior, com muito mais vida.', 'Enorme: encostou no casco, machuca.', 'Colossal: cada encostão solta uma onda.'] },
  { id: 'mini', nome: 'Barquinho', icone: '🐤', fora: 'gigante', a: { escala: [-0.12, -0.18, -0.25, -0.32], velocidade: [0.08, 0.12, 0.16, 0.2], giro: [0.1, 0.2, 0.3, 0.4] },
    t: ['Navio menor e mais rápido.', 'Bem menor, rápido, e vira num instante.', 'Minúsculo: escapa de 1 em cada 7 golpes.', 'Minúsculo: escapa de 1 em cada 4 golpes.'] },
  { id: 'bolha', nome: 'Bolha', icone: '🫧',
    t: ['Uma bolha segura 1 golpe a cada 12 s.', 'Uma bolha segura 1 golpe a cada 9 s.', 'A bolha segura 1 golpe e empurra os bichos.', 'Bolha a cada 5 s, que estoura congelando tudo.'] },
  { id: 'dentada', nome: 'Dentada', icone: '🧛',
    t: ['Afundar bichos conserta o navio.', 'Afundar bichos conserta bem mais.', 'Afundar bichos conserta, e a sobra vira escudo.', 'Afundar bichos conserta muito e dá um escudão.'] },
  { id: 'casco', nome: 'Casco grosso', icone: '🪵', a: { vida: [0.2, 0.32, 0.45, 0.6], armadura: [1, 2, 3, 4], regeneracao: [0.3, 0.6, 1, 1.6] },
    t: ['Mais vida, e o navio se conserta aos poucos.', 'Muito mais vida, e se conserta melhor.', 'Vida enorme. Sem apanhar, conserta o triplo.', 'Vida enorme, e nenhum golpe tira mais de 12%.'] },
  { id: 'boia', nome: 'Boia salva-vidas', icone: '🛟',
    t: ['Quase afundando? Cura 25%, 1 vez por minuto.', 'Quase afundando? Cura 40%, 1 vez por minuto.', 'Quase afundando? Cura 40% e fica 3 s imortal.', 'Cura no aperto e, 1 vez, volta do fundo do mar.'] },
  { id: 'espinho', nome: 'Casco de espinhos', icone: '🦔',
    t: ['Quem te machuca leva o troco.', 'O troco pega todos em volta.', 'Apanhou? Solta 8 espinhos em volta.', 'Apanhou? Solta 16 espinhos que atravessam.'] },
  { id: 'velas', nome: 'Velas novas', icone: '🌬️', a: { velocidade: [0.1, 0.16, 0.22, 0.28], giro: [0.12, 0.2, 0.28, 0.4] },
    t: ['Navio mais rápido.', 'Mais rápido e vira melhor.', 'Bem mais rápido, e dispara quando apanha.', 'Voando baixo: correndo, seu dano sobe 30%.'] },
  { id: 'ima', nome: 'Ímã de pérolas', icone: '🧲', a: { coleta: [0.5, 0.8, 1.2, 1.8], experiencia: [0.05, 0.1, 0.15, 0.2] },
    t: ['Puxa pérolas de mais longe.', 'Puxa pérolas de bem mais longe.', 'A cada 20 s, puxa todas as pérolas do mar.', 'Puxa tudo, e a cada 12 pérolas sai um tiro.'] },
  { id: 'papagaio', nome: 'Papagaio da sorte', icone: '🦜', a: { experiencia: [0.05, 0.08, 0.1, 0.15] },
    t: ['Cartas raras aparecem mais.', 'Cartas raras aparecem bem mais.', 'Mais raras, e você escolhe entre 4 cartas.', 'Escolhe entre 4, e subir de nível cura 20%.'] },
];
export const poderPorId = (id) => PODERES.find((p) => p.id === id);
// nível do navio até onde vale: pesos de comum, incomum, raro, épico
export const PESOS = [{ ate: 5, p: [58, 32, 10, 0] }, { ate: 11, p: [42, 35, 19, 4] }, { ate: 17, p: [28, 35, 27, 10] }, { ate: Infinity, p: [18, 32, 33, 17] }];
export const PESOS_BAU = [0, 0, 70, 30];
// tantas escolhas sem ver um: vem garantido (épico só a partir de um nível)
export const AZAR = { raro: 3, epico: 8, epicoDesde: 6 };
export const SORTE_DO_PAPAGAIO = [0, 0.4, 0.8, 1.1, 1.5]; // quanto a carta aumenta a chance de raro e épico
