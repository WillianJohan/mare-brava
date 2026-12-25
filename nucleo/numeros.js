// Transforma dados + níveis + passivos nos números que valem agora.
import { moduloPorId } from './dados/modulos.js';
import { passivoPorId } from './dados/passivos.js';

export function calcularAtributos(passivos) {
  const a = { dano: 1, velocidade: 1, giro: 1, vida: 1, armadura: 0, coleta: 1, regeneracao: 0, alcance: 1, recarga: 1, critico: 0.03, experiencia: 1 };
  for (const [id, n] of Object.entries(passivos)) passivoPorId(id).aplicar(a, n);
  return a;
}

function mudar(b, m) {
  for (const [k, v] of Object.entries(m)) {
    if (k === 'mais') for (const [c, soma] of Object.entries(v)) b[c] = (b[c] ?? 0) + soma;
    else b[k] = typeof v === 'number' && typeof b[k] === 'number' ? b[k] * v : v;
  }
}

// números de um módulo instalado ({ id, nivel, evoluido }), já com os atributos do jogador
export function numerosDoModulo(modulo, atributos) {
  const dados = moduloPorId(modulo.id);
  const b = { elemento: dados.elemento, ...dados.base };
  for (let n = 2; n <= modulo.nivel; n++) mudar(b, dados.niveis[n - 2]);
  if (modulo.evoluido) mudar(b, dados.evolucao.muda);
  b.dano *= atributos.dano;
  b.recarga *= atributos.recarga;
  if (b.alcance && (dados.forma === 'bala' || dados.forma === 'lob' || dados.forma === 'raio')) b.alcance *= atributos.alcance;
  if (dados.forma === 'bala') b.velocidade *= atributos.alcance;
  return b;
}

const ROTULO = { dano: 'dano', recarga: 'recarga', alcance: 'alcance', area: 'área', arco: 'abertura', duracao: 'duração', empurrao: 'empurrão', velocidade: 'velocidade', lentidao: 'lentidão' };
const EXTRA = { quantidade: 'projétil', perfura: 'perfuração', saltos: 'salto' };
// "+30% dano, +1 projétil": o que o nível seguinte traz
export function descreverNivel(id, nivel) {
  const partes = [];
  for (const [k, v] of Object.entries(moduloPorId(id).niveis[nivel - 2])) {
    if (k === 'mais') for (const [c, n] of Object.entries(v)) partes.push(`+${n} ${EXTRA[c]}`);
    else if (k === 'recarga') partes.push(`recarga ${Math.round((1 - v) * 100)}% menor`);
    else partes.push(`+${Math.round((v - 1) * 100)}% ${ROTULO[k]}`);
  }
  return partes.join(', ');
}
