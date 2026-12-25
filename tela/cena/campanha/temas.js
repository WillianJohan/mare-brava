// A luz e a água de cada mundo da campanha, no lugar da hora do dia. No tabuleiro, uma vira a outra conforme se navega.
import { MUNDOS } from '../../../nucleo/campanha/fases.js';
import { CASAS } from '../../../nucleo/campanha/tabuleiro.js';
import { THREE } from '../base.js';
import { foco } from '../foco.js';

// mesmas chaves de hora.js, mais a areia do raso
const PALETAS = {
  praia: { fundo: '#aeeef2', ceu: '#ffffff', chao: '#3b8fb0', luz: '#ffefc4', hemi: 1.6, forca: 2.55, noite: 0,
    abismo: '#0a62a8', agua: '#0a86c2', meio: '#10a9c6', claro: '#2bd0c4', raso: '#98f7d2', espuma: '#f6fffb', sombra: '#0a5596', brilho: '#ffffff', areia: '#f2da8c' },
  floresta: { fundo: '#3d7a55', ceu: '#eaffd2', chao: '#245c3a', luz: '#fff0a8', hemi: 1.55, forca: 2.5, noite: 0,
    abismo: '#083630', agua: '#0e4a40', meio: '#16634c', claro: '#27855a', raso: '#86d684', espuma: '#e2ffd6', sombra: '#062b2c', brilho: '#f6ffa8', areia: '#a8b866' },
  pantano: { fundo: '#98a276', ceu: '#f0ecc4', chao: '#55522c', luz: '#eee6a4', hemi: 1.55, forca: 2.1, noite: 0.15,
    abismo: '#2b2e14', agua: '#43471d', meio: '#565c25', claro: '#6f762e', raso: '#a9ac55', espuma: '#dce2ac', sombra: '#23250f', brilho: '#e8f58c', areia: '#8a7a42' },
  dragao: { fundo: '#8e2426', ceu: '#ffc4ac', chao: '#6a2236', luz: '#ffb484', hemi: 1.55, forca: 2.45, noite: 0.22,
    abismo: '#150c19', agua: '#241521', meio: '#351b28', claro: '#4f242c', raso: '#b04a30', espuma: '#ffcfa6', sombra: '#0e0812', brilho: '#ff8426', areia: '#7a3428' },
  gelo: { fundo: '#d6ecfc', ceu: '#f4f8ff', chao: '#6a86c4', luz: '#f2f6ff', hemi: 1.5, forca: 2.1, noite: 0,
    abismo: '#315f98', agua: '#4680b4', meio: '#5e9cc8', claro: '#80bedb', raso: '#cbf0f4', espuma: '#ffffff', sombra: '#2c5290', brilho: '#ffffff', areia: '#e4f2fa' },
};
export const TEMAS = MUNDOS.map((m) => m.tema);
// pesos que o mar e o ar leem: quanto de cada enfeite
export const PESOS = ['mata', 'brejo', 'brasa', 'gelo'];
const DO_TEMA = { praia: '', floresta: 'mata', pantano: 'brejo', dragao: 'brasa', gelo: 'gelo' };

const NUMEROS = ['hemi', 'forca', 'noite'];
const prontas = TEMAS.map((t) => Object.fromEntries(Object.entries(PALETAS[t]).map(([k, v]) => [k, typeof v === 'string' ? new THREE.Color(v) : v])));
const CORES = Object.keys(PALETAS.praia).filter((k) => !NUMEROS.includes(k));

// no tabuleiro, a divisa fica no meio do caminho entre a última casa de um mundo e a primeira do outro
export const DIVISAS = CASAS.slice(1).flatMap((c, k) => (c.mundo !== CASAS[k].mundo ? [(c.x + CASAS[k].x) / 2] : []));
const LARGURA = 15;

// em que mundo se está em x, 0..4, com a passagem suave entre um e o outro
export function misturaEm(x) {
  let m = 0;
  for (const d of DIVISAS) {
    const u = Math.min(1, Math.max(0, (x - d + LARGURA) / (LARGURA * 2)));
    m += u * u * (3 - 2 * u);
  }
  return m;
}

export function marcarTema(hora, mundo) {
  const f = mundo.fase.id === 'mapa' ? misturaEm(foco(mundo).x + 5) : mundo.fase.dados.mundo - 1;
  const i = Math.min(TEMAS.length - 1, Math.floor(f));
  const j = Math.min(TEMAS.length - 1, i + 1);
  const k = f - i;
  const a = prontas[i];
  const b = prontas[j];
  for (const c of CORES) hora[c].copy(a[c]).lerp(b[c], k);
  for (const n of NUMEROS) hora[n] = a[n] + (b[n] - a[n]) * k;
  for (const p of PESOS) hora[p] = (DO_TEMA[TEMAS[i]] === p ? 1 - k : 0) + (DO_TEMA[TEMAS[j]] === p && j !== i ? k : 0);
  hora.tema = TEMAS[k < 0.5 ? i : j];
  return hora;
}
