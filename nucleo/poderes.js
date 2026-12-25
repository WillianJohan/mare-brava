// Liga as cartas de poder ao resto do jogo. O que cada uma faz está em poderes/efeitos.js.
import { alvos, maisPerto } from './armas/comum.js';
import { diferenca, limitar } from './geometria.js';
import { EFEITOS } from './poderes/efeitos.js';
import { tem } from './poderes/forca.js';

export { canoasDe, RAIO_DO_RALO } from './poderes/efeitos.js';
export { tem };

function chamar(gancho, mundo, ...dados) {
  const j = mundo.jogador;
  for (const id in j.poderes) EFEITOS[id]?.[gancho]?.({ mundo, j, s: j.pod, n: j.poderes[id] }, ...dados);
}

export const aoAcertar = (mundo, i, dano, critico) => chamar('acertar', mundo, i, dano, critico);
export const aoMatar = (mundo, i, elo = 0) => chamar('matar', mundo, i, elo);
export const aoSofrer = (mundo, dano) => chamar('sofrer', mundo, dano);
export const aoColher = (mundo) => { if (mundo.jogador.afundado <= 0) chamar('colher', mundo); };
export const passoPoderes = (mundo, dt) => chamar('passo', mundo, dt);

// esquiva, bolha e teto do casco, nesta ordem; por último o escudo. 0 = nada passou
export function antesDeSofrer(mundo, dano, miudo = false) {
  const j = mundo.jogador;
  for (const id of miudo ? ['casco'] : ['mini', 'bolha', 'casco']) if (dano > 0 && tem(j, id)) dano = EFEITOS[id].aparar({ mundo, j, s: j.pod, n: j.poderes[id] }, dano);
  const segura = Math.min(j.pod.escudo ?? 0, dano);
  if (segura > 0) j.pod.escudo -= segura;
  return dano - segura;
}

// o projétil encostou em alguém: devolve true se segue voando (atravessou ou pulou para outro)
export function aoTocarAlvo(mundo, p, i) {
  if (p.eco || (!p.vx && !p.vz)) return p.perfura-- > 0;
  const j = mundo.jogador;
  chamar('tocar', mundo, p, i);
  if (p.perfura-- > 0) {
    if (tem(j, 'ponta') >= 3) p.dano *= 1.15;
    return true;
  }
  const n = tem(j, 'ricochete');
  p.pulos ??= [0, 1, 2, 3, 5][n];
  const outro = p.pulos > 0 && maisPerto(p.x, p.z, alvos(mundo, p.x, p.z, 13), new Set(p.atingidos));
  if (!outro) return false;
  const vel = Math.hypot(p.vx, p.vz);
  const rumo = Math.atan2(outro.z - p.z, outro.x - p.x);
  Object.assign(p, { pulos: p.pulos - 1, perfura: 0, vx: Math.cos(rumo) * vel, vz: Math.sin(rumo) * vel, rumo, idade: 0, vida: Math.min(p.vida, 0.8), dano: p.dano * (n >= 3 ? 1.15 : 0.85) });
  return true;
}

// Vista de águia (e os tiros teleguiados): o projétil faz curva atrás do bicho mais perto
export function guiar(mundo, p, dt) {
  const n = p.guiado ?? (p.eco ? 0 : tem(mundo.jogador, 'longe'));
  if (n < 3) return;
  p.busca = (p.busca ?? 0) - dt;
  if (p.busca <= 0) { p.busca = 0.12; p.alvo = maisPerto(p.x, p.z, alvos(mundo, p.x, p.z, 11), new Set(p.atingidos)); }
  if (!p.alvo || p.alvo.vida <= 0) return;
  const rumo = Math.atan2(p.vz, p.vx);
  const giro = (n === 4 ? 7 : 2.5) * dt;
  const novo = rumo + limitar(diferenca(rumo, Math.atan2(p.alvo.z - p.z, p.alvo.x - p.x)), -giro, giro);
  const vel = Math.hypot(p.vx, p.vz);
  p.vx = Math.cos(novo) * vel;
  p.vz = Math.sin(novo) * vel;
}

export const ritmo = (j) => (j.pod.furioso > 0 ? 1.8 : 1);
export const danoExtra = (j) => (tem(j, 'velas') === 4 && j.vel > 7 ? 1.3 : 1);
export const vezesDoCritico = (j) => (tem(j, 'olho') >= 3 ? 3 : 2);
