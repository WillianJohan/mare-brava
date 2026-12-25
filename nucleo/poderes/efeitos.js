// O que cada carta faz além de mexer em atributo (os atributos ficam em dados/poderes.js). Carta nova é um item lá e,
// se tiver comportamento, um item aqui. Ganchos, todos com `n` = raridade 1..4 e `s` = j.pod, a memória do navio:
//   acertar(c, i, dano, critico)  o tiro de uma arma feriu `i`
//   matar(c, i, elo)              `i` afundou; `elo` conta explosões em cadeia
//   tocar(c, p, i)                um projétil de arma encostou em alguém
//   aparar(c, dano)               antes de perder vida; devolve o dano que sobra
//   sofrer(c, dano)               depois de perder vida
//   colher(c)                     pegou uma pérola
//   passo(c, dt)                  a cada passo
// c = { mundo, j, s, n }. As listas entre colchetes são por raridade.
import { bichosEm, disparar, explodir, maisPerto, semear } from '../armas/comum.js';
import { atrair } from '../coleta.js';
import { curar, ferirInimigo } from '../dano.js';
import { VOLTA } from '../geometria.js';
import { ECO, cada, espalhar, forca, tiroGuiado } from './forca.js';

const chance = (mundo, p) => mundo.sorte.proximo() < p;
export const RAIO_DO_RALO = [7, 9, 9, 11];

// as canoas giram em volta do navio, sempre fora do casco
export function canoasDe(mundo, j) {
  const n = j.poderes.canoa ?? 0;
  const raio = Math.max(5, j.comprimento * 0.5 + 2);
  return Array.from({ length: n }, (_, k) => {
    const a = mundo.tempo * 0.8 + (k * VOLTA) / n;
    return { x: j.x + Math.cos(a) * raio, z: j.z + Math.sin(a) * raio, rumo: a + Math.PI / 2 };
  });
}

export const EFEITOS = {
  brasa: {
    acertar({ mundo, j, n }, i, dano) {
      if (!chance(mundo, [0.25, 0.5, 1, 1][n - 1])) return;
      i.fogo = Math.max(i.fogo, 2.5);
      i.autorFogo = j.id;
      i.danoFogo = Math.max(i.danoFogo, dano * 0.35 * j.atributos.fogo, forca(j) * 0.25 * j.atributos.fogo);
    },
    matar({ mundo, j, n }, i) {
      if (n === 4 && i.fogo > 0 && chance(mundo, 0.3)) semear(mundo, { tipo: 'fogo', x: i.x, z: i.z, raio: 2.2, dano: forca(j) * 0.3, duracao: 2.5 });
    },
  },
  gelada: {
    acertar({ mundo, j, n }, i) {
      if (!chance(mundo, [0.05, 0.09, 0.13, 0.2][n - 1])) return;
      ferirInimigo(mundo, i, 1, { ...ECO, elemento: 'gelo', duracao: 1.6, lentidao: 0.4, silencioso: true, filhos: [0, 0, 4, 8][n - 1], danoFilhos: forca(j) * 0.8 });
    },
  },
  olho: {
    acertar({ mundo, n }, i, dano, critico) {
      if (critico && n === 4) explodir(mundo, i.x, i.z, 2.6, dano * 0.4, { ...ECO, poupar: [i.id] });
    },
  },
  dentada: {
    matar({ mundo, j, s, n }, i) {
      const cura = [0.25, 0.4, 0.5, 0.7][n - 1] * (i.elite || i.chefe ? 12 : 1);
      const sobra = j.vida + cura - j.vidaMax;
      curar(mundo, cura);
      if (n >= 3 && sobra > 0) s.escudo = Math.min(j.vidaMax * [0, 0, 0.12, 0.2][n - 1], (s.escudo ?? 0) + sobra);
    },
  },
  bomba: {
    matar({ mundo, j, n }, i, elo) {
      if (elo >= (n === 4 ? 4 : 1) || !chance(mundo, [0.15, 0.25, 0.33, 0.5][n - 1])) return;
      explodir(mundo, i.x, i.z, [2.6, 3, 3.8, 4.4][n - 1] * j.atributos.area, forca(j) * [1.2, 1.6, 2, 2.4][n - 1], { ...ECO, elo: elo + 1, poupar: [i.id] });
    },
  },
  fogos: {
    matar({ mundo, j, s, n }) {
      s.fogos = (s.fogos ?? 0) + 1;
      if (s.fogos < [25, 25, 20, 15][n - 1]) return;
      s.fogos = 0;
      const perto = bichosEm(mundo, j.x, j.z, 26);
      for (let k = 0; k < [4, 7, 10, 14][n - 1]; k++) {
        const a = mundo.sorte.entre(0, VOLTA);
        const alvo = perto.length ? perto[mundo.sorte.inteiro(perto.length)] : { x: j.x + Math.cos(a) * 12, z: j.z + Math.sin(a) * 12 };
        disparar(mundo, { tipo: 'granada', ...ECO, x: j.x, z: j.z, dano: forca(j) * 1.2, vida: 0.6 + k * 0.05, area: 2.8 * j.atributos.area, elemento: n === 4 ? 'fogo' : undefined,
          arco: { de: { x: j.x, z: j.z }, para: { x: alvo.x, z: alvo.z }, t: 0, altura: 8 } });
      }
    },
  },
  ligeira: {
    matar({ s, n }) {
      if (n < 3) return;
      s.furia = (s.furia ?? 0) + 1;
      if (s.furia >= (n === 4 ? 10 : 20)) { s.furia = 0; s.furioso = 3; }
    },
    passo({ s }, dt) { s.furioso = Math.max(0, (s.furioso ?? 0) - dt); },
  },
  caco: {
    tocar({ mundo, n }, p, i) {
      if (p.cacou) return;
      p.cacou = true;
      espalhar(mundo, i, [2, 3, 4, 6][n - 1], 22, { dano: p.dano * 0.45, vida: 0.45, elemento: n >= 3 ? 'fogo' : undefined, atingidos: [i.id] }, mundo.sorte.entre(0, VOLTA));
    },
  },
  estouro: {
    tocar({ mundo, j, n }, p) {
      if (p.area || n < 3 || (n === 3 && !chance(mundo, 0.25))) return;
      explodir(mundo, p.x, p.z, 2.2 * j.atributos.area, p.dano * 0.45, { ...ECO, poupar: p.atingidos });
    },
  },
  mini: {
    aparar({ mundo, j, n }, dano) {
      if (n < 3 || !chance(mundo, n === 4 ? 0.25 : 0.15)) return dano;
      j.invulneravel = 0.3;
      return 0;
    },
  },
  bolha: {
    aparar({ mundo, j, s, n }, dano) {
      if (dano <= 0 || s.bolha > 0) return dano;
      s.bolha = [12, 9, 8, 5][n - 1];
      j.invulneravel = 0.6;
      mundo.eventos.push({ tipo: 'bolha-estourou', x: j.x, z: j.z, quem: j.id });
      const gelo = n === 4 && { elemento: 'gelo', duracao: 2, lentidao: 0.5 };
      if (n >= 3) for (const i of bichosEm(mundo, j.x, j.z, 9)) ferirInimigo(mundo, i, forca(j), { ...ECO, empurrao: 14, de: j, ...gelo });
      return 0;
    },
    passo({ s }, dt) { s.bolha = Math.max(0, (s.bolha ?? 0) - dt); },
  },
  casco: {
    aparar: ({ j, n }, dano) => (n === 4 ? Math.min(dano, j.vidaMax * 0.12) : dano),
    sofrer({ mundo, s }) { s.golpe = mundo.tempo; },
    passo({ mundo, j, s, n }, dt) {
      if (n >= 3 && mundo.tempo - (s.golpe ?? 0) > 4) j.vida = Math.min(j.vidaMax, j.vida + j.atributos.regeneracao * 2 * dt);
    },
  },
  espinho: {
    sofrer({ mundo, j, s, n }, dano) {
      if (mundo.tempo < (s.troco ?? 0)) return;
      s.troco = mundo.tempo + 0.6;
      const troco = forca(j) * 1.5 + dano;
      for (const i of bichosEm(mundo, j.x, j.z, n === 1 ? j.raio + 2 : 7)) ferirInimigo(mundo, i, troco, { ...ECO, empurrao: 5, de: j });
      if (n >= 3) espalhar(mundo, j, n === 4 ? 16 : 8, 24, { dano: troco * 0.6, vida: 0.7, perfura: n === 4 ? 5 : 0 });
    },
  },
  velas: {
    sofrer({ j, n }) { if (n >= 3) j.vento = Math.max(j.vento, 1.5); },
  },
  boia: {
    sofrer({ mundo, j, s, n }) {
      if (j.vida <= 0) {
        if (n < 4 || s.voltou) return;
        s.voltou = true;
        j.vida = j.vidaMax * 0.5;
        j.protegido = 3;
      } else if (j.vida < j.vidaMax * 0.3 && mundo.tempo >= (s.boia ?? 0)) {
        s.boia = mundo.tempo + 60;
        curar(mundo, j.vidaMax * [0.25, 0.4, 0.4, 0.5][n - 1]);
        if (n >= 3) j.protegido = Math.max(j.protegido, 3);
      }
    },
  },
  ima: {
    colher({ mundo, j, s, n }) {
      if (n < 4) return;
      s.perolas = (s.perolas ?? 0) + 1;
      if (s.perolas >= 12) { s.perolas = 0; tiroGuiado(mundo, j, forca(j) * 1.5); }
    },
    passo({ mundo, j, n }, dt) {
      if (n >= 3 && cada(j, 'ima', 20, dt)) for (const c of mundo.coletaveis) if (c.tipo === 'xp') atrair(c, j);
    },
  },
  nuvem: {
    passo({ mundo, j, n }, dt) {
      if (!cada(j, 'nuvem', n >= 3 ? 2 : 3, dt)) return;
      const feridos = new Set();
      const perto = bichosEm(mundo, j.x, j.z, 22);
      for (let k = 0; k < [1, 2, 3, 6][n - 1]; k++) {
        const i = maisPerto(j.x, j.z, perto, feridos);
        if (!i) break;
        feridos.add(i.id);
        mundo.eventos.push({ tipo: 'relampago', x: i.x, z: i.z, raio: 2.4, manso: true });
        explodir(mundo, i.x, i.z, 2.4 * j.atributos.area, forca(j) * 2.4, { ...ECO, raio: true });
      }
    },
  },
  rastro: {
    passo({ mundo, j, n }, dt) {
      if (j.vel <= 2 || !cada(j, 'rastro', 0.45, dt)) return;
      const atras = j.comprimento * 0.5;
      semear(mundo, { tipo: 'fogo', x: j.x - Math.cos(j.rumo) * atras, z: j.z - Math.sin(j.rumo) * atras, raio: [1.6, 1.8, 2.5, 3.3][n - 1], dano: forca(j) * [0.3, 0.4, 0.5, 0.65][n - 1], duracao: [2.2, 3.5, 3.5, 5][n - 1] });
    },
  },
  canoa: {
    passo({ mundo, j, n }, dt) {
      if (cada(j, 'canoa', [1.1, 1.1, 0.8, 0.7][n - 1], dt)) for (const c of canoasDe(mundo, j)) tiroGuiado(mundo, c, forca(j) * 0.85, n === 4 ? { area: 2 } : {});
    },
  },
  gigante: {
    passo({ mundo, j, s, n }, dt) {
      if (n < 3 || !cada(j, 'encostao', 0.5, dt)) return;
      const encostados = bichosEm(mundo, j.x, j.z, j.raio + 1.2);
      for (const i of encostados) ferirInimigo(mundo, i, forca(j) * 1.2, { ...ECO, empurrao: 5, de: j });
      if (n < 4 || !encostados.length || mundo.tempo < (s.onda ?? 0)) return;
      s.onda = mundo.tempo + 2.5;
      explodir(mundo, j.x, j.z, 9, forca(j) * 1.5, { ...ECO, empurrao: 10 });
    },
  },
  ralo: {
    passo({ mundo, j, s, n }, dt) {
      const r = s.ralo;
      if (!r) {
        if (!cada(j, 'raloEm', [12, 10, 10, 8][n - 1], dt)) return;
        const i = maisPerto(j.x, j.z, bichosEm(mundo, j.x, j.z, 20));
        if (i) s.ralo = { x: j.x + (i.x - j.x) * 1.3, z: j.z + (i.z - j.z) * 1.3, resta: 2.5 };
        return;
      }
      const raio = RAIO_DO_RALO[n - 1];
      for (const i of bichosEm(mundo, r.x, r.z, raio)) {
        if (i.chefe) continue;
        const d = Math.hypot(i.x - r.x, i.z - r.z) || 1;
        const puxa = Math.min(d, 9 * dt);
        i.x -= ((i.x - r.x) / d) * puxa;
        i.z -= ((i.z - r.z) / d) * puxa;
      }
      if (n >= 3 && cada(j, 'mordida', 0.4, dt)) for (const i of bichosEm(mundo, r.x, r.z, raio * 0.6)) ferirInimigo(mundo, i, forca(j) * 0.6, ECO);
      r.resta -= dt;
      if (r.resta > 0) return;
      if (n === 4) explodir(mundo, r.x, r.z, 6, forca(j) * 3, ECO);
      s.ralo = null;
    },
  },
};
