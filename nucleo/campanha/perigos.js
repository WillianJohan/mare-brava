// O perigo de cada mundo, em `mundo.perigos`. O que mexe no navio (correnteza, lodo, gelo) são as três funções puras
// do fim: quem as chama é passoJogador, então a previsão do convidado sente o mesmo, desde que tenha os `perigos`.
import { ferirJogador } from '../dano.js';
import { cadaNavio, revezar, vivos } from '../frota.js';
import { VOLTA } from '../geometria.js';
import { livre } from '../inimigos.js';
import { criarZona } from '../projetil.js';

export const CORRENTEZA = { quantas: 3, raio: 6, comprimento: 44, forca: 3.6 };
export const LODO = { quantas: 7, forca: 0.35 }; // parte da velocidade que se perde
export const GELO = { quantas: 8, derrapa: 0.22, dura: 2.6, volta: 5, forma: 2 }; // `dura`: segundos com navio em cima
export const ERUPCAO = { primeira: 10, cada: [4.5, 7], raio: 5, aviso: 2, quente: 4, dano: 22, fervura: 6 };

// centro longe da largada e da faixa das minas
function lugar(mundo, raioDele, de = 22, ate = mundo.config.mapa.raio - mundo.config.mapa.avisoMinas - 6) {
  for (let k = 0; ; k++) {
    const a = mundo.sorte.entre(0, VOLTA);
    const d = mundo.sorte.entre(de, ate);
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    const folgado = mundo.perigos.every((p) => Math.hypot(p.x - x, p.z - z) > p.raio + raioDele + 3);
    if ((folgado && livre(mundo, x, z, raioDele * 0.5)) || k > 30) return { x, z };
  }
}

function criar(mundo, perigo, campos) {
  const p = { id: mundo.novoId(), tipo: perigo, x: 0, z: 0, raio: 5, rumo: 0, comprimento: 0, forca: 0, aviso: 0, idade: 0, ...campos };
  mundo.perigos.push(p);
  return p;
}

const placa = (mundo, aviso) => {
  const raio = mundo.sorte.entre(5, 8);
  criar(mundo, 'gelo', { ...lugar(mundo, raio, 16), raio, forca: 1, aviso });
};

export function abrirPerigos(mundo, tipo) {
  if (tipo === 'correnteza') {
    for (let k = 0; k < CORRENTEZA.quantas; k++) {
      const p = lugar(mundo, CORRENTEZA.raio * 2, 28, 66);
      // corre de lado em relação ao centro: empurra sem jogar nas minas
      const rumo = Math.atan2(p.z, p.x) + (mundo.sorte.proximo() < 0.5 ? 1 : -1) * (Math.PI / 2);
      criar(mundo, tipo, { ...p, rumo, raio: CORRENTEZA.raio, comprimento: CORRENTEZA.comprimento, forca: CORRENTEZA.forca });
    }
  } else if (tipo === 'lodo') {
    for (let k = 0; k < LODO.quantas; k++) {
      const raio = mundo.sorte.entre(6, 10);
      criar(mundo, tipo, { ...lugar(mundo, raio), raio, forca: LODO.forca });
    }
  } else if (tipo === 'gelo') for (let k = 0; k < GELO.quantas; k++) placa(mundo, 0);
}

// a zona 'aviso' marca o mar e fere quem ficar; o perigo é o que a tela do mundo desenha e a água que fica quente
function erupcao(mundo) {
  revezar(mundo);
  const { jogador: j, sorte } = mundo;
  const nele = sorte.proximo() < 0.5;
  const a = sorte.entre(0, VOLTA);
  const d = nele ? sorte.entre(0, 3) : sorte.entre(9, 24);
  const x = j.x + (nele ? j.vx * ERUPCAO.aviso * 0.7 : 0) + Math.cos(a) * d;
  const z = j.z + (nele ? j.vz * ERUPCAO.aviso * 0.7 : 0) + Math.sin(a) * d;
  const forca = mundo.mar.dano[0][1];
  criar(mundo, 'erupcao', { x, z, raio: ERUPCAO.raio, forca, aviso: ERUPCAO.aviso });
  criarZona(mundo, { tipo: 'aviso', dono: 'inimigo', x, z, raio: ERUPCAO.raio, dano: ERUPCAO.dano * forca, duracao: ERUPCAO.aviso, fonte: 'erupcao' });
}

const sobre = (p, j) => Math.hypot(j.x - p.x, j.z - p.z) <= p.raio;
const estourar = (mundo, p) => mundo.eventos.push({ tipo: 'perigo', perigo: p.tipo, x: p.x, z: p.z, raio: p.raio });

export function passoPerigos(mundo, dt, tipo) {
  if (tipo === 'erupcao' && mundo.tempo >= (mundo.roteiro.erupcao ??= ERUPCAO.primeira)) {
    mundo.roteiro.erupcao = mundo.tempo + mundo.sorte.entre(...ERUPCAO.cada);
    erupcao(mundo);
  }
  let quebradas = 0;
  for (const p of mundo.perigos) {
    p.idade += dt;
    if (p.aviso > 0) {
      p.aviso = Math.max(0, p.aviso - dt);
      if (!p.aviso && p.tipo === 'erupcao') {
        estourar(mundo, p);
        mundo.eventos.push({ tipo: 'explosao', x: p.x, z: p.z, raio: p.raio });
      }
      continue;
    }
    if (p.tipo === 'erupcao') {
      cadaNavio(mundo, (j) => {
        if (!sobre(p, j) || mundo.tempo < (j.fervendo ?? 0)) return;
        j.fervendo = mundo.tempo + 1;
        ferirJogador(mundo, ERUPCAO.fervura * p.forca, 'erupcao');
      });
      if (p.idade >= ERUPCAO.aviso + ERUPCAO.quente) p.fora = true;
    } else if (p.tipo === 'gelo' && vivos(mundo).some((j) => sobre(p, j))) {
      p.forca = Math.max(0, p.forca - dt / GELO.dura);
      if (!p.forca) { p.fora = true; quebradas++; estourar(mundo, p); }
    }
  }
  if (mundo.perigos.some((p) => p.fora)) mundo.perigos = mundo.perigos.filter((p) => !p.fora);
  // placa nova se forma longe dali (o `aviso` é o tempo de formar)
  while (quebradas--) placa(mundo, GELO.volta);
}

function naFaixa(p, j) {
  const c = Math.cos(p.rumo);
  const s = Math.sin(p.rumo);
  return Math.abs((j.x - p.x) * c + (j.z - p.z) * s) <= p.comprimento / 2 && Math.abs((j.z - p.z) * c - (j.x - p.x) * s) <= p.raio;
}

// quanto da velocidade máxima sobra (lodo)
export function freioDoMar(perigos, j) {
  let fator = 1;
  for (const p of perigos) if (p.tipo === 'lodo' && sobre(p, j)) fator = Math.min(fator, 1 - p.forca);
  return fator;
}
// quanto do leme pega (gelo: o casco segue reto e demora a obedecer)
export function aderenciaDoMar(perigos, j) {
  for (const p of perigos) if (p.tipo === 'gelo' && !p.aviso && sobre(p, j)) return GELO.derrapa;
  return 1;
}
export function arrastar(perigos, j, dt) {
  for (const p of perigos) {
    if (p.tipo !== 'correnteza' || !naFaixa(p, j)) continue;
    j.x += Math.cos(p.rumo) * p.forca * dt;
    j.z += Math.sin(p.rumo) * p.forca * dt;
  }
}
