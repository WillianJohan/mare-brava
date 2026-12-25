// Enfeites e prosa de pirata: a caveira, o mapa e o que se diz de quem afundou o navio.
const SVG = 'http://www.w3.org/2000/svg';
const TINTA = '#3a2213';
const OSSO = '#fff8e4';

function svg(nome, atributos, ...filhos) {
  const no = document.createElementNS(SVG, nome);
  for (const [k, v] of Object.entries(atributos)) no.setAttribute(k, v);
  no.append(...filhos);
  return no;
}
const traco = (d, cor, largura, extra = {}) => svg('path', { d, fill: 'none', stroke: cor, 'stroke-width': largura, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...extra });
const forma = (d, cor) => svg('path', { d, fill: cor, stroke: TINTA, 'stroke-width': 2.5, 'stroke-linejoin': 'round' });
const bola = (cx, cy, r, cor) => svg('circle', { cx, cy, r, fill: cor });

// caveira de tapa-olho e lenço, com os ossos cruzados atrás; o mesmo desenho do icone.svg
export function caveira(classe = 'caveira') {
  const ossos = 'M10 30L54 56M54 30L10 56';
  return svg('svg', { viewBox: '0 0 64 64', class: classe, 'aria-hidden': 'true' },
    traco(ossos, TINTA, 10), traco(ossos, OSSO, 5.5),
    forma('M32 9C18 9 12 19 12 29c0 7 3 11 7 13v7q0 5 5 5h16q5 0 5-5v-7c4-2 7-6 7-13C52 19 46 9 32 9z', OSSO),
    forma('M12 25C13 13 21 6 32 6s19 7 20 19q-20-9-40 0z', '#e5402f'),
    forma('M50 21l11 1-6 6 5 6-10-5z', '#e5402f'),
    bola(24, 15, 1.8, OSSO), bola(34, 12, 1.8, OSSO), bola(43, 16, 1.8, OSSO),
    traco('M13 26L47 38', TINTA, 2.5),
    bola(23, 33, 6, TINTA), bola(25, 31, 1.8, OSSO),
    forma('M34 31q8-4 13 2-1 9-7 8t-6-10z', TINTA),
    svg('path', { d: 'M32 39l-3 5h6z', fill: TINTA }),
    traco('M25 48q7 3 14 0M28 48v5M32 49v5M36 48v5', TINTA, 2));
}

// um pedaço de mapa: a rota pontilhada até o xis
export function mapa() {
  return svg('svg', { viewBox: '0 0 240 40', class: 'mapa', 'aria-hidden': 'true' },
    traco('M14 28C40 2 62 40 96 22s48-20 70-2 30 8 40-2', '#8a5128', 2.5, { 'stroke-dasharray': '5 6' }),
    traco('M212 10l16 16M228 10l-16 16', '#c93a24', 5),
    forma('M6 30q8-12 18 0z', '#45b85a'),
    traco('M15 25V14M15 14q-7-3-10 2M15 14q7-3 10 2', TINTA, 2));
}

const FALAS = {
  piranha: 'Roída até a quilha por piranhas. Nem o papagaio sobrou.',
  caranguejo: 'Um caranguejo beliscou o casco. Depois chamou a família.',
  gaivota: 'Derrubado por uma gaivota. Ninguém no porto pode saber disso.',
  aguaviva: 'Abraçou uma água-viva. Arde até a perna de pau.',
  bote: 'Um bote! Um mísero bote! Que vergonha, marujo.',
  tartaruga: 'Perdeu para uma tartaruga. E ela nem estava com pressa.',
  brulote: 'O navio-bomba fez o que o nome prometia.',
  sereia: 'Caiu na cantoria da sereia. Todo capitão jura que não vai cair.',
  canhoneira: 'A canhoneira tinha mais pólvora que juízo. E mais que você.',
  tubarao: 'O tubarão achou seu casco crocante.',
  jangada: 'Afundado por uma jangada. Seis troncos e muita ousadia.',
  corsario: 'O corsário levou o ouro, o rum e até a rede do imediato.',
  capitao: 'Barba de Sal manda lembranças e agradece o saque.',
  espada: 'Espetado por um peixe-espada. Ele avisou, com linha e tudo.',
  baiacu: 'O baiacu estufou o peito e o seu casco não aguentou.',
  enguia: 'A enguia ligou o mar na tomada.',
  polvinho: 'Um polvo deste tamanho. A tripulação jura sigilo.',
  arraia: 'Uma arraia caiu do céu bem no convés.',
  fantasma: 'O barco-fantasma achou mais uma tripulação.',
  tentaculo: 'Um tentáculo deu um abraço apertado demais.',
  kraken: 'O Kraken fez do seu navio um palito de dente.',
  megalodonte: 'O Megalodonte engoliu o navio e pediu a conta.',
  holandes: 'Agora você assombra o mar na tripulação do Holandês Voador.',
  reicaranguejo: 'O Rei Caranguejo decretou: seu navio agora é entulho real.',
  leviata: 'O Leviatã bocejou e lá se foi o seu navio.',
  jacare: 'Aquele tronco tinha dentes.',
  sapo: 'O sapo lambeu o casco e gostou do sabor.',
  dragonete: 'Um filhote de dragão fez churrasco do seu navio.',
  pinguim: 'O pinguim fez strike. O pino era você.',
  dragao: 'O Dragão do Vulcão assou seu navio ao ponto.',
  raio: 'Um raio bem no mastro. O céu também é pirata.',
  onda: 'A onda pegou de lado. Da próxima, encare de proa!',
  nota: 'A cantiga era bonita. Pena que afunda navio.',
  'bala-inimiga': 'Bala de canhão no porão. Entrou água e saiu o rum.',
  choque: 'Eletrizante! A tripulação ainda está de cabelo em pé.',
  redemoinho: 'O redemoinho girou até o navio ficar tonto.',
};
FALAS.relampago = FALAS.raio;
FALAS['onda-gigante'] = FALAS.onda;

export const falaDoAlgoz = (algoz, nome) => FALAS[algoz]
  ?? (nome ? `Seu navio afundou. Culpa de: ${nome}.` : 'O mar levou seu navio. Até o papagaio ficou sem palavras.');
