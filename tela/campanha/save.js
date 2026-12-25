// Onde o save da campanha mora: no navegador, com a cópia anterior de reserva, e num texto curto para levar embora.
// O Safari apaga os dados de um site parado há 7 dias, e o atalho da tela de início guarda à parte: daí o código.
import { MODULOS_A_VENDA, RELIQUIAS, TRIPULACAO } from '../../nucleo/campanha/catalogo.js';
import { FASES } from '../../nucleo/campanha/fases.js';
import { VERSAO, lerSave } from '../../nucleo/campanha/progresso.js';
import { FURIAS } from '../../nucleo/dados/furias.js';
import { guardar, ler } from '../memoria.js';

const CHAVE = 'campanha';
const RESERVA = 'campanha-anterior';

// um save que nem dá para ler não pode impedir o jogo de abrir
const tentar = (cru) => { try { return lerSave(cru); } catch { return null; } };
let pediu = false;
export function abrirSave() {
  // sem promessa do navegador: se negar, o código de copiar resolve
  if (!pediu) { pediu = true; globalThis.navigator?.storage?.persist?.().catch(() => {}); }
  return tentar(ler(CHAVE, null)) ?? tentar(ler(RESERVA, null));
}
export function gravar(s) {
  const antes = ler(CHAVE, null);
  // o que está estragado não passa por cima da reserva boa
  if (tentar(antes)) guardar(RESERVA, antes);
  guardar(CHAVE, s);
}
export function apagar() {
  guardar(CHAVE, null);
  guardar(RESERVA, null);
}

// ---------- o código ----------
// Os itens vão pela posição no catálogo: item novo entra no FIM da lista, senão código antigo muda de sentido.
const MODULOS = Object.keys(MODULOS_A_VENDA);
const tripulantes = TRIPULACAO.map((i) => i.id);
const reliquias = RELIQUIAS.map((i) => i.id);
const furias = Object.keys(FURIAS);

const digitos = (ids, o) => ids.map((id) => o[id] ?? 0).join('').replace(/0+$/, '');
const niveis = (ids, texto) => Object.fromEntries(ids.map((id, k) => [id, Number(String(texto)[k]) || 0]).filter(([, n]) => n > 0));
const conferir = (texto) => {
  let h = 2166136261;
  for (let k = 0; k < texto.length; k++) h = Math.imul(h ^ texto.charCodeAt(k), 16777619);
  return (h >>> 0).toString(36);
};

export function exportar(s) {
  // fase vencida: 1 + as missões cumpridas em bits
  const fases = FASES.map((f) => (s.fases[f.id] ? 1 + s.fases[f.id].missoes.reduce((n, m, k) => n + (m ? 1 << k : 0), 0) : 0)).join('').replace(/0+$/, '');
  const dados = [s.nome, s.moedas, s.barco, fases, digitos(MODULOS, s.modulos), digitos(MODULOS, s.conquistas), digitos(tripulantes, s.tripulacao), digitos(reliquias, s.reliquias),
    s.furias.map((id) => furias.indexOf(id)), s.montagem, s.mapa && [Math.round(s.mapa.x), Math.round(s.mapa.z)], s.visto];
  const corpo = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(dados)))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
  return `MB${VERSAO}.${corpo}.${conferir(corpo)}`;
}

// null = não é um código inteiro. Aceita o código no meio de uma mensagem colada
export function importar(texto) {
  const [, corpo, soma] = String(texto).match(/MB1\.([\w-]+)\.([a-z0-9]+)/) ?? [];
  if (!corpo || conferir(corpo) !== soma) return null;
  try {
    const bytes = Uint8Array.from(atob(corpo.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
    const [nome, moedas, barco, fases, modulos, conquistas, trip, reli, fur, montagem, mapa, visto] = JSON.parse(new TextDecoder().decode(bytes));
    return lerSave({
      v: VERSAO, nome, moedas, barco, montagem, visto, mapa: mapa && { x: mapa[0], z: mapa[1] },
      fases: Object.fromEntries(FASES.map((f, k) => [f.id, Number(String(fases)[k]) || 0]).filter(([, n]) => n).map(([id, n]) => [id, { vezes: 1, missoes: [0, 1, 2].map((b) => !!((n - 1) & (1 << b))) }])),
      modulos: niveis(MODULOS, modulos), conquistas: niveis(MODULOS, conquistas), tripulacao: niveis(tripulantes, trip), reliquias: niveis(reliquias, reli),
      furias: Array.isArray(fur) ? fur.map((k) => furias[k]) : [],
    });
  } catch { return null; }
}
