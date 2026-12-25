// O tabuleiro: um mar pequeno onde se navega até a próxima fase. É um mundo comum, sem bichos (fase 'mapa').
import { FASES, MUNDOS } from './fases.js';

const PASSO = 34; // distância entre uma fase e a seguinte
// cada casa: { id, mundo, x, z, raio }. A trilha serpenteia para a direita
export const CASAS = FASES.map((f, k) => ({ id: f.id, mundo: f.mundo, x: k * PASSO * 0.82, z: Math.sin(k * 1.15) * 19, raio: 4.2 }));
export const FIM = CASAS.at(-1).x;
export const RAIO = FIM / 2 + 70;
export const casaPorId = (id) => CASAS.find((c) => c.id === id);
export const mundoEm = (x) => MUNDOS[CASAS.reduce((perto, c) => (Math.abs(c.x - x) < Math.abs(perto.x - x) ? c : perto)).mundo - 1];
export const ALCANCE = 7; // a quantos metros da margem a fase abre

// progresso: { id da fase vencida: estrelas }. A trilha abre uma casa por vez; dali para a frente é neblina
export const casaDaVez = (progresso) => CASAS.find((c) => !(c.id in progresso)) ?? CASAS.at(-1);
export const casaAberta = (progresso, id) => id in progresso || casaDaVez(progresso).id === id;
export const limiteDe = (progresso) => (CASAS.at(-1).id in progresso ? FIM : casaDaVez(progresso).x) + 16;
export const ONDE_COMECA = { x: -16, z: 0 };
const LADO = 42; // até onde dá para se afastar da trilha

// a casa em que o navio está encostado, ou null
export function casaPerto(j) {
  const c = CASAS.reduce((perto, o) => (Math.hypot(o.x - j.x, o.z - j.z) < Math.hypot(perto.x - j.x, perto.z - j.z) ? o : perto));
  return Math.hypot(c.x - j.x, c.z - j.z) <= c.raio + ALCANCE ? c : null;
}
// segura o navio dentro do pedaço aberto do tabuleiro; vale também para a previsão do convidado
export function segurarNoTabuleiro(j, limite) {
  const x = Math.max(-40, Math.min(limite, j.x));
  const z = Math.max(-LADO, Math.min(LADO, j.z));
  if (x !== j.x) { j.x = x; j.vx = 0; }
  if (z !== j.z) { j.z = z; j.vz = 0; }
}
