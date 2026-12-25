// As contas e frases do estaleiro e da montagem, sem tela.
import { MODULOS_A_VENDA, RELIQUIAS, TRIPULACAO, itemPorId } from '../../nucleo/campanha/catalogo.js';
import { TEXTO_DA_MISSAO, fasePorId } from '../../nucleo/campanha/fases.js';
import { oferta } from '../../nucleo/campanha/progresso.js';
import { BARCOS } from '../../nucleo/dados/barcos.js';
import { INIMIGOS } from '../../nucleo/dados/inimigos.js';
import { moduloPorId } from '../../nucleo/dados/modulos.js';

export const ABAS = [
  { id: 'barco', nome: 'Barco', icone: '⛵' },
  { id: 'proa', nome: 'Frente', icone: '🐏' },
  { id: 'lateral', nome: 'Lados', icone: '💣' },
  { id: 'popa', nome: 'Traseira', icone: '🛢️' },
  { id: 'mastro', nome: 'Centro', icone: '☸️' },
  { id: 'tripulacao', nome: 'Tripulação', icone: '🧑‍✈️' },
  { id: 'reliquia', nome: 'Relíquias', icone: '🏺' },
];
export const VAGA = { proa: 'Frente', bordos: 'Lados', bombordo: 'Esquerda', estibordo: 'Direita', popa: 'Traseira', mastro: 'Centro', mastro2: 'Centro 2' };

// o que a aba vende: [{ tipo, id }] na ordem em que libera
export function itensDaAba(aba) {
  if (aba === 'barco') return [{ tipo: 'barco', id: '' }];
  if (aba === 'tripulacao') return TRIPULACAO.map((i) => ({ tipo: aba, id: i.id }));
  if (aba === 'reliquia') return RELIQUIAS.map((i) => ({ tipo: aba, id: i.id }));
  return Object.keys(MODULOS_A_VENDA).filter((id) => moduloPorId(id).encaixe === aba).map((id) => ({ tipo: 'modulo', id }));
}
export const chaveDe = ({ tipo, id }) => `${tipo}:${id}`;
export const podeComprar = (s, aba) => itensDaAba(aba).some(({ tipo, id }) => oferta(s, tipo, id).pode);
export const temCompra = (s) => ABAS.some((a) => podeComprar(s, a.id));
// liberado por alguma conquista, ainda não comprado nem visto
export function ehNovo(s, item, vistos = s.visto) {
  if (item.tipo === 'barco') return false;
  const o = oferta(s, item.tipo, item.id);
  return o.liberado && !o.nivel && !!o.pede && !vistos.includes(chaveDe(item));
}

const ARTIGO = {
  ariete: 'o', balista: 'a', macarico: 'a', arpao: 'o', tridente: 'o', bumerangue: 'o', canhao: 'o', metralha: 'a', arqueiros: 'os', sifao: 'o',
  barris: 'os', oleo: 'a', minas: 'as', ancora: 'a', coco: 'o', morteiro: 'a', mago: 'o', gelo: 'a', vigia: 'o', gaivotas: 'as',
};
// o que falta para liberar, em uma frase
export function faltaPara(pede, s) {
  if (!pede) return '';
  if (pede.fase) return `Vença ${fasePorId(pede.fase).nome}`;
  const recorde = s?.conquistas[pede.modulo] ?? 0;
  return `Leve ${ARTIGO[pede.modulo]} ${moduloPorId(pede.modulo).nome} ao nível ${pede.nivel} numa fase${recorde ? ` (recorde: ${recorde})` : ''}`;
}

const pct = (f) => Math.round((f - 1) * 100);
const MUDANCA = {
  dano: (f) => `+${pct(f)}% de dano`, recarga: (f) => `${pct(1 / f)}% mais rápido`, alcance: (f) => `+${pct(f)}% de alcance`,
  area: (f) => `+${pct(f)}% de área`, arco: (f) => `mira ${pct(f)}% mais larga`, empurrao: (f) => `empurra ${pct(f)}% mais`,
  velocidade: (f) => `+${pct(f)}% de velocidade`, duracao: (f) => `dura ${pct(f)}% mais`, lentidao: (f) => `atrasa ${pct(f)}% mais`,
};
const SOMA = { quantidade: (n) => `+${n} de cada vez`, perfura: (n) => `atravessa +${n}`, saltos: (n) => `+${n} ${n > 1 ? 'pulos' : 'pulo'}` };
// o que muda ao subir a arma do nível `de` para o seguinte
export function resumoDoNivel(id, de) {
  const muda = moduloPorId(id).niveis[de - 1] ?? {};
  return Object.entries(muda).flatMap(([campo, v]) => (campo === 'mais' ? Object.entries(v).map(([c, n]) => SOMA[c]?.(n)) : MUDANCA[campo]?.(v))).filter(Boolean).join(', ');
}
export const passivaDe = (tipo, id) => itemPorId(tipo === 'tripulacao' ? TRIPULACAO : RELIQUIAS, id);

// o que o barco `nivel` traz a mais que o anterior
export function trazDoBarco(nivel) {
  const [antes, depois] = [BARCOS[nivel - 2], BARCOS[nivel - 1]];
  if (!antes || !depois) return [];
  const conta = (b, tipo) => b.estagios[0].filter((v) => v.tipo === tipo).length;
  const lugares = [['proa', 'na frente'], ['lateral', 'nos lados'], ['popa', 'atrás'], ['mastro', 'no centro']]
    .flatMap(([tipo, onde]) => { const n = conta(depois, tipo) - conta(antes, tipo); return n > 0 ? [`+${n} arma ${onde}`] : []; });
  const novos = [['tripulacao', 'Tripulação'], ['reliquia', 'Relíquia'], ['furia', 'Fúria']].filter(([k]) => depois.passivos[k] && !antes.passivos[k]).map(([, n]) => `Vaga de ${n}`);
  return [...lugares, ...novos,
    `+${depois.vida - antes.vida} de vida`,
    depois.armadura > antes.armadura && `+${depois.armadura - antes.armadura} de armadura`,
    depois.velocidade > antes.velocidade && 'Mais veloz'].filter(Boolean);
}
// em que barco esse lugar aparece
export function ondeAbre(passivo) {
  const { classe } = BARCOS.find((b) => b.passivos[passivo]);
  return `${classe.endsWith('a') ? 'na' : 'no'} ${classe}`;
}

const tempo = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
export function textoDoObjetivo(o) {
  if (o.tipo === 'sobreviver') return `Sobreviva ${tempo(o.tempo)}`;
  if (o.tipo === 'cacar') return `Cace ${o.n} alvos marcados`;
  if (o.tipo === 'catar') return `Pesque ${o.n} cargas boiando`;
  if (o.tipo === 'dominar') return `Domine ${o.n} ilhas`;
  return `Derrube o chefe: ${INIMIGOS[o.chefe]?.nome ?? 'o guardião'}`;
}
export function missoesDaFase(s, id) {
  return fasePorId(id).missoes.map(([tipo, valor], k) => ({ texto: TEXTO_DA_MISSAO[tipo](valor), feita: !!s.fases[id]?.missoes[k] }));
}

// põe a arma `id` na vaga ('' esvazia). Se ela estava em outra vaga, as duas trocam
export function trocarArma(montagem, vaga, id) {
  const modulos = { ...montagem.modulos };
  const outra = Object.keys(modulos).find((v) => v !== vaga && modulos[v] === id);
  if (id && outra) {
    if (modulos[vaga]) modulos[outra] = modulos[vaga];
    else delete modulos[outra];
  }
  if (id) modulos[vaga] = id;
  else delete modulos[vaga];
  return { ...montagem, modulos };
}
