// Modelos de navio. Navio novo é um item aqui (e um casco em tela/cena/navio.js, se quiser forma própria).
// Encaixe: tipo define que módulo cabe; angulo é para onde ele aponta em relação à proa; x/z é a posição no convés
// em fração do meio-comprimento e da meia-largura. `ambos` atira para o bordo que tiver alvo.
import { BARCOS } from './barcos.js';
import { MODULOS, moduloPorId } from './modulos.js';

const PI = Math.PI;
const proa = (id = 'proa', z = 0) => ({ id, tipo: 'proa', x: 0.78, z, angulo: 0 });
const popa = (id = 'popa') => ({ id, tipo: 'popa', x: -0.8, z: 0, angulo: PI });
const bombordo = (id = 'bombordo', x = 0) => ({ id, tipo: 'lateral', x, z: -0.8, angulo: -PI / 2 });
const estibordo = (id = 'estibordo', x = 0) => ({ id, tipo: 'lateral', x, z: 0.8, angulo: PI / 2 });
const ambos = (id = 'bordos') => ({ id, tipo: 'lateral', x: 0, z: 0, angulo: PI / 2, ambos: true });
const mastro = (id = 'mastro', x = 0.1) => ({ id, tipo: 'mastro', x, z: 0, angulo: 0 });

export const NAVIOS = [
  { id: 'andorinha', nome: 'Andorinha', classe: 'Chalupa', icone: '⛵', texto: 'Veloz e ágil, mas frágil. Um só canhoneiro cobre os dois bordos.',
    velocidade: 13, giro: 3.4, vida: 98, armadura: 0, comprimento: 4.6, largura: 1.9, cor: '#ff8a3d', vela: '#fff3d6', inicial: ['bordos', 'canhao'],
    estagios: [[proa(), ambos(), popa()], [mastro()], [mastro('mastro2', -0.35)]] },
  { id: 'viralata', nome: 'Vira-Lata', classe: 'Brigue', icone: '🚢', texto: 'Equilibrado: bom em tudo, sem ponto fraco.',
    velocidade: 11, giro: 2.7, vida: 118, armadura: 1, comprimento: 5.4, largura: 2.2, cor: '#3aa7a3', vela: '#ffe9b8', inicial: ['estibordo', 'canhao'],
    estagios: [[proa(), bombordo(), estibordo()], [mastro()], [popa()]] },
  { id: 'touro', nome: 'Touro do Mar', classe: 'Galeão', icone: '🏴‍☠️', texto: 'Lento e pesado, com lugar para arma por todo lado.',
    velocidade: 8.6, giro: 1.9, vida: 160, armadura: 2, comprimento: 6.4, largura: 2.8, cor: '#a8452f', vela: '#f7dcc0', inicial: ['mastro', 'morteiro'],
    estagios: [[proa(), bombordo('bombordo', 0.25), estibordo('estibordo', 0.25), popa(), mastro('mastro', 0.3), mastro('mastro2', -0.35)], [estibordo('estibordo2', -0.35)], [bombordo('bombordo2', -0.35)]] },
  { id: 'lanterna', nome: 'Lanterna', classe: 'Junco', icone: '🏮', texto: 'O barco dos magos: três mastros e quase nenhum canhão.',
    velocidade: 10.4, giro: 2.8, vida: 105, armadura: 0, comprimento: 5.2, largura: 2.2, cor: '#7a4fb5', vela: '#ffb35c', inicial: ['mastro', 'mago'],
    estagios: [[mastro('mastro', 0.35), mastro('mastro2', -0.3), popa()], [proa()], [mastro('mastro3', 0)]] },
  { id: 'cascudo', nome: 'Cascudo', classe: 'Encouraçado', icone: '🛡️', texto: 'Casco de ferro com duas proas armadas. Feito para bater de frente.',
    velocidade: 9.4, giro: 2.2, vida: 160, armadura: 3, comprimento: 5.6, largura: 2.7, cor: '#5d6f86', vela: '#d9e4ee', inicial: ['proa', 'ariete'],
    estagios: [[proa('proa', -0.4), proa('proa2', 0.4), popa()], [ambos()], [mastro()]] },
];
// serve para os da sobrevivência e os da campanha
export const navioPorId = (id) => NAVIOS.find((n) => n.id === id) ?? BARCOS.find((n) => n.id === id);
// a arma de largada: a do navio (`inicial`) ou outra que caiba num encaixe aberto desde o começo, menos as de `apoio`
export const armasDe = (navio) => MODULOS.filter((m) => !m.apoio && navio.estagios[0].some((e) => e.tipo === m.encaixe));
export const armaValida = (navio, arma) => (armasDe(navio).some((m) => m.id === arma) ? arma : navio.inicial[1]);
// em que encaixe ela vai: o de costume, se servir
export function vagaDaArma(navio, arma) {
  const { encaixe } = moduloPorId(arma);
  const cabem = navio.estagios[0].filter((e) => e.tipo === encaixe);
  return (cabem.find((e) => e.id === navio.inicial[0]) ?? cabem[0]).id;
}
// cada estágio aumenta o casco e a vida
export const ESCALA_ESTAGIO = [1, 1.2, 1.42];
export const VIDA_ESTAGIO = [1, 1.35, 1.8];
export const encaixesAte = (navio, estagio) => navio.estagios.slice(0, estagio).flat();
