// Transforma dados + níveis + poderes nos números que valem agora.
import { moduloPorId } from './dados/modulos.js';
import { ARVORES, NIVEL_DO_RAMO } from './dados/arvores.js';
import { RELIQUIAS, TRIPULACAO, itemPorId } from './campanha/catalogo.js';
import { poderPorId } from './dados/poderes.js';

const somar = (a, extra, n) => { for (const [campo, porNivel] of Object.entries(extra ?? {})) a[campo] += porNivel[n - 1]; };
// `montagem`: a tripulação e a relíquia da campanha somam aos atributos como um poder
export function calcularAtributos(poderes, montagem = null) {
  const a = { dano: 1, velocidade: 1, giro: 1, vida: 1, armadura: 0, coleta: 1, regeneracao: 0, alcance: 1, recarga: 1, critico: 0.03, experiencia: 1, tamanho: 1, cadencia: 1, projeteis: 0, perfura: 0, area: 1, escala: 1, fogo: 1, gelo: 1, raio: 1 };
  for (const [id, n] of Object.entries(poderes)) {
    somar(a, poderPorId(id).a, n);
  }
  for (const [lista, m] of [[TRIPULACAO, montagem?.tripulacao], [RELIQUIAS, montagem?.reliquia]]) if (m) somar(a, itemPorId(lista, m.id).a, m.nivel);
  a.recarga = 1 / a.cadencia;
  return a;
}

function mudar(b, m) {
  for (const [k, v] of Object.entries(m)) {
    if (k === 'mais') for (const [c, soma] of Object.entries(v)) b[c] = (b[c] ?? 0) + soma;
    else b[k] = typeof v === 'number' && typeof b[k] === 'number' ? b[k] * v : v;
  }
}

// o que cada nível acrescenta, do 2 em diante; com ramo, vai até o 8
const niveisDe = (id, ramo) => (ramo ? [...moduloPorId(id).niveis, ...ARVORES[id][ramo].niveis] : moduloPorId(id).niveis);

// números de um módulo instalado ({ id, nivel, evoluido, ramo }), já com os atributos do jogador
export function numerosDoModulo(modulo, atributos) {
  const dados = moduloPorId(modulo.id);
  const b = { elemento: dados.elemento, ...dados.base };
  const ramo = modulo.ramo && ARVORES[modulo.id][modulo.ramo];
  const niveis = niveisDe(modulo.id, modulo.ramo);
  for (let n = 2; n <= Math.min(modulo.nivel, niveis.length + 1); n++) {
    mudar(b, niveis[n - 2]);
    if (ramo && n === NIVEL_DO_RAMO) mudar(b, ramo.muda);
  }
  if (modulo.evoluido) mudar(b, ramo ? ramo.final.muda : dados.evolucao.muda);
  if (ramo) b.t = { de: modulo.id, ...(modulo.evoluido ? ramo.final.t : ramo.t) };
  b.dano *= atributos.dano;
  b.recarga *= atributos.recarga;
  if (b.alcance && (dados.forma === 'bala' || dados.forma === 'lob' || dados.forma === 'raio' || dados.forma === 'volta' || dados.forma === 'quique')) b.alcance *= atributos.alcance;
  if (dados.forma === 'bala') { b.velocidade *= atributos.alcance; b.perfura = (b.perfura ?? 0) + atributos.perfura; }
  // o que não tem projétil ou raio de explosão ganha alcance no lugar
  if (b.quantidade) b.quantidade += atributos.projeteis; else if (b.alcance) b.alcance *= 1 + 0.12 * atributos.projeteis;
  if (b.area) b.area *= atributos.area; else if (b.alcance && dados.forma !== 'bala' && dados.forma !== 'raio') b.alcance *= 1 + (atributos.area - 1) * 0.6;
  return b;
}

const EXTRA = { quantidade: ['projétil', 'projéteis'], perfura: ['bicho atravessado', 'bichos atravessados'], saltos: ['salto', 'saltos'] };
const PALAVRA = { dano: 'forte', recarga: 'rápido', alcance: 'longe', area: 'largo', arco: 'aberto', duracao: 'duradouro', empurrao: 'bruto', velocidade: 'veloz', lentidao: 'grudento' };
// o que muda de um nível a outro, em palavras: "+1 projétil, muito mais forte, mais rápido"
export function descreverNiveis(id, de, ate, ramo) {
  const vezes = {};
  const mais = {};
  for (const nivel of niveisDe(id, ramo).slice(de - 1, ate - 1)) {
    for (const [k, v] of Object.entries(nivel)) {
      if (k === 'mais') for (const [c, n] of Object.entries(v)) mais[c] = (mais[c] ?? 0) + n;
      else vezes[k] = (vezes[k] ?? 1) * (k === 'recarga' ? 1 / v : v);
    }
  }
  const quanto = (v) => (v >= 1.7 ? 'muito mais' : v >= 1.28 ? 'bem mais' : 'mais');
  const partes = [...Object.entries(mais).map(([c, n]) => `+${n} ${EXTRA[c][n > 1 ? 1 : 0]}`), ...Object.entries(vezes).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${quanto(v)} ${PALAVRA[k]}`)];
  const texto = partes.slice(0, 3).join(', '); // o que mais muda basta
  return `${texto[0].toUpperCase()}${texto.slice(1)}.`;
}
