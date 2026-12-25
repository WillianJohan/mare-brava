// A hora do dia pelo relógio da partida (todos veem igual): manhã, tarde dourada, pôr do sol e noite de lua.
// Nada fica escuro de verdade: os bichos têm de continuar nítidos.
import { THREE } from './base.js';
import { PESOS, marcarTema } from './campanha/temas.js';

// fundo/ceu/chao/luz = céu e lâmpadas; agua* = o mar do fundo ao raso; brilho = lantejoulas do sol ou da lua
const CORES = ['fundo', 'ceu', 'chao', 'luz', 'abismo', 'agua', 'meio', 'claro', 'raso', 'espuma', 'sombra', 'brilho'];
const NUMEROS = ['hemi', 'forca', 'noite'];

const MANHA = { fundo: '#a4e4f2', ceu: '#ffffff', chao: '#3b7fa8', luz: '#fff2d2', hemi: 1.6, forca: 2.4, noite: 0,
  abismo: '#0a4f9e', agua: '#0c6fc0', meio: '#0f98cf', claro: '#1fc4cf', raso: '#7ff0d8', espuma: '#f4fffc', sombra: '#0a4a94', brilho: '#fffdf0' };
const DIA = { fundo: '#8fdcf0', ceu: '#ffffff', chao: '#3b7fa8', luz: '#fff0cf', hemi: 1.6, forca: 2.45, noite: 0,
  abismo: '#08479a', agua: '#0b69bd', meio: '#0d93cc', claro: '#19c0cc', raso: '#76efd9', espuma: '#f2fffc', sombra: '#09448f', brilho: '#ffffff' };
const DOURADA = { fundo: '#ffd9a0', ceu: '#fff0d6', chao: '#4a6f9c', luz: '#ffd28a', hemi: 1.45, forca: 2.7, noite: 0,
  abismo: '#1a4a8c', agua: '#15679f', meio: '#1d8cac', claro: '#3db6ae', raso: '#a6ecc2', espuma: '#fff6e2', sombra: '#2a3f86', brilho: '#ffd97a' };
const POENTE = { fundo: '#f59a6c', ceu: '#ffd9c4', chao: '#4d4f94', luz: '#ff9d52', hemi: 1.4, forca: 2.6, noite: 0.25,
  abismo: '#24316f', agua: '#2b4788', meio: '#356396', claro: '#52879c', raso: '#9fd2bc', espuma: '#ffe8d6', sombra: '#2c2a6e', brilho: '#ffa547' };
const NOITE = { fundo: '#27447c', ceu: '#c4d6ff', chao: '#3a4a86', luz: '#c2d6ff', hemi: 1.5, forca: 1.75, noite: 1,
  abismo: '#112a60', agua: '#173a76', meio: '#1f508c', claro: '#2a6a9e', raso: '#5cb6c0', espuma: '#cfe6ff', sombra: '#101f52', brilho: '#dcebff' };

// [segundo da partida, paleta]
const ROTEIRO = [[0, MANHA], [150, DIA], [260, DIA], [370, DOURADA], [450, DOURADA], [525, POENTE], [565, POENTE], [650, NOITE]]
  .map(([t, p]) => [t, { ...p, ...Object.fromEntries(CORES.map((k) => [k, new THREE.Color(p[k])])) }]);

export const hora = { ...Object.fromEntries(CORES.map((k) => [k, new THREE.Color()])), ...Object.fromEntries(NUMEROS.map((k) => [k, 0])) };

// só a campanha mexe nestes (cena/campanha/temas.js)
const AREIA = new THREE.Color('#e9d58e');
hora.areia = AREIA.clone();

export function marcarHora(tempo, mundo) {
  if (mundo?.fase) return marcarTema(hora, mundo);
  hora.areia.copy(AREIA);
  hora.tema = '';
  for (const p of PESOS) hora[p] = 0;
  let i = ROTEIRO.length - 1;
  while (i > 0 && ROTEIRO[i][0] > tempo) i--;
  const [t0, a] = ROTEIRO[i];
  const [t1, b] = ROTEIRO[i + 1] ?? ROTEIRO[i];
  const k = t1 > t0 ? Math.min(1, Math.max(0, (tempo - t0) / (t1 - t0))) : 0;
  for (const c of CORES) hora[c].copy(a[c]).lerp(b[c], k);
  for (const n of NUMEROS) hora[n] = a[n] + (b[n] - a[n]) * k;
  return hora;
}
marcarHora(0);
