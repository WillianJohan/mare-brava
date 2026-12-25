// Cores dos efeitos. `TEMAS` dá a cada arma evoluída a sua: [cor, miolo]. Nada aqui é magenta: isso é do perigo.
import { THREE } from '../base.js';

export const cor = (c) => new THREE.Color(c);
export const C = Object.fromEntries(Object.entries({
  branco: '#ffffff', creme: '#fff3c4', amarelo: '#ffd42a', ouro: '#ffb618', laranja: '#ff8a1c', vermelho: '#ee4520',
  fumaca: '#cfd3e0', fumacaEscura: '#8d8598', fumacaClara: '#f2f6fc', madeira: '#b5702f', madeiraEscura: '#6e3d1c', ferro: '#4d5268',
  agua: '#e9fdff', azul: '#35b6ff', azulEscuro: '#1667d9', ciano: '#8af4ff', gelo: '#c8f4ff', coracao: '#ff3540', verde: '#7dffa8', roxo: '#b98cff', violeta: '#7a54e0', rosa: '#ff9ac0', preto: '#1b1430',
  laranjaBicho: '#e8642c', verdeBicho: '#4f9a58', cinzaBicho: '#7b8aa0', azulTubarao: '#5f87ad', ardosia: '#3b4a6b', osso: '#fff6e0', espada: '#c9dde8', baiacu: '#eec33a', enguia: '#b6f22e', polvinho: '#ff8766', arraia: '#4b3f8f', fantasma: '#7dffc0', brasa: '#ff5a14', sapo: '#b4e51f', dragonete: '#12c4b4', dragao: '#8a3aa8',
}).map(([k, v]) => [k, cor(v)]));
export const OUROS = ['#ffcf2a', '#ffe566', '#ffab14'].map(cor);
export const CONFETE = [C.amarelo, C.laranja, C.ciano, C.verde, C.roxo, C.branco];

export const TEMAS = Object.fromEntries(Object.entries({
  canhao: ['#ffc71a', '#fff6b0'], balista: ['#14e0d0', '#d4fffb'], arpao: ['#8a5cff', '#e6dcff'], metralha: ['#ff6a12', '#ffd84a'],
  vigia: ['#2440c8', '#ffffff'], arqueiros: ['#8cf02a', '#efffd0'], morteiro: ['#ff7a12', '#ffe95c'], sifao: ['#ffb400', '#fff3a0'],
  ancora: ['#1ff0b8', '#d8fff2'], gaivotas: ['#ffd23a', '#fff8d8'], macarico: ['#35b6ff', '#8af4ff'], mago: ['#b07cff', '#ffffff'],
  bumerangue: ['#ffb618', '#fff08a'], tridente: ['#14b8ff', '#e0fbff'], coco: ['#8cd62a', '#f4ffc8'],
}).map(([k, v]) => [k, v.map(cor)]));
export const TEMA_PADRAO = [cor('#ffd84a'), cor('#fff6c8')];

// de que arma saiu um projétil (o retrato da rede não leva a arma, só o tipo e a velocidade)
const ARMA_DO_TIPO = { bala: 'canhao', virote: 'balista', arpao: 'arpao', flecha: 'arqueiros', granada: 'morteiro', jarro: 'sifao', ancora: 'ancora', ave: 'gaivotas', leme: 'bumerangue', tridente: 'tridente', coco: 'coco' };
export const armaDoTiro = (p) => (p.tipo === 'chumbo' ? (Math.hypot(p.vx, p.vz) > 45 ? 'vigia' : 'metralha') : ARMA_DO_TIPO[p.tipo]);
