// Os tijolos de comportamento dos ramos (nucleo/dados/arvores.js). Só valem em fase. Todo dano daqui leva `eco`,
// que não dispara tijolo nem poder de acerto: nada se alimenta sem fim. `dano` é o do golpe que puxou o tijolo.
import { bichosEm, disparar, maisPerto, semear } from '../armas/comum.js';
import { curar, ferirInimigo } from '../dano.js';
import { VOLTA } from '../geometria.js';

const ECO = { eco: true };
const POCAS = 5; // por navio: mais que isso vira tapete

// cada tijolo de cada arma descansa `cada` segundos entre um efeito e outro
function pronto(mundo, chave, cada = 0) {
  const pod = mundo.jogador.pod;
  if (mundo.tempo < (pod[chave] ?? 0)) return false;
  pod[chave] = mundo.tempo + cada;
  return true;
}
const avisar = (mundo, t, x, z, raio) => mundo.eventos.push({ tipo: 'tijolo', t, x, z, raio });
const chance = (mundo, p = 1) => p >= 1 || mundo.sorte.proximo() < p;
const vivo = (i) => i.vida > 0 && !i.navio;

function poca({ mundo, i, dano, p, chave }) {
  if (!pronto(mundo, chave, p.cada)) return;
  if (mundo.zonas.filter((z) => z.poca && z.autor === mundo.jogador.id).length >= POCAS) return;
  semear(mundo, { tipo: p.el, poca: true, eco: true, x: i.x, z: i.z, raio: p.raio, dano: Math.max(1, dano * p.parte), duracao: p.dur, lentidao: 0.45 });
}

const AO_FERIR = {
  brasa({ mundo, i, dano, p }) {
    if (!vivo(i)) return;
    i.fogo = Math.max(i.fogo, p.dur);
    i.danoFogo = Math.max(i.danoFogo, dano * p.parte * mundo.jogador.atributos.fogo);
    i.autorFogo = mundo.jogador.id;
  },
  poca(c) { if (!c.p.aoMatar) poca(c); },
  gelo({ mundo, i, p }) {
    if (vivo(i) && chance(mundo, p.chance)) ferirInimigo(mundo, i, 1, { ...ECO, silencioso: true, elemento: 'gelo', duracao: p.dur, lentidao: p.lentidao });
  },
  marca({ mundo, i, p }) {
    if (!vivo(i)) return;
    if (!(i.marca > mundo.tempo)) { i.marcaFator = 1; avisar(mundo, 'marca', i.x, i.z, i.raio); }
    i.marca = mundo.tempo + p.dur;
    i.marcaFator = Math.max(i.marcaFator, p.fator);
  },
  atordoa({ mundo, i, p }) {
    if (!vivo(i) || i.chefe || i.elite || mundo.tempo < (i.livreDoTonto ?? 0) || !chance(mundo, p.chance)) return;
    i.tonto = p.dur;
    i.livreDoTonto = mundo.tempo + p.dur + 1;
    avisar(mundo, 'atordoa', i.x, i.z, i.raio);
  },
  divide({ mundo, i, dano, p, chave }) {
    if (!pronto(mundo, chave, p.cada)) return;
    const giro = mundo.sorte.entre(0, VOLTA);
    for (let k = 0; k < p.n; k++) {
      const a = giro + (k * VOLTA) / p.n;
      disparar(mundo, { tipo: 'estilhaco', eco: true, x: i.x, z: i.z, rumo: a, vx: Math.cos(a) * 20, vz: Math.sin(a) * 20, dano: dano * p.parte, vida: 0.4, atingidos: [i.id] });
    }
  },
  elo({ mundo, i, dano, p, chave }) {
    if (!pronto(mundo, chave, p.cada)) return;
    const feridos = new Set([i.id]);
    const pontos = [{ x: i.x, z: i.z }];
    for (let de = i, k = 0; k < p.n; k++) {
      de = maisPerto(de.x, de.z, bichosEm(mundo, de.x, de.z, p.raio), feridos);
      if (!de) break;
      feridos.add(de.id);
      pontos.push({ x: de.x, z: de.z });
      ferirInimigo(mundo, de, dano * p.parte, { ...ECO, raio: true });
    }
    if (pontos.length > 1) mundo.eventos.push({ tipo: 'raio', pontos, evoluido: false });
  },
  onda({ mundo, i, dano, p, chave }) {
    if (!pronto(mundo, chave, p.cada)) return;
    const raio = p.raio * mundo.jogador.atributos.area;
    avisar(mundo, 'onda', i.x, i.z, raio);
    for (const o of bichosEm(mundo, i.x, i.z, raio)) if (o !== i) ferirInimigo(mundo, o, dano * p.parte, { ...ECO, empurrao: p.empurrao, de: i });
  },
  puxa({ mundo, i, p, chave }) {
    if (!pronto(mundo, chave, p.cada)) return;
    avisar(mundo, 'puxa', i.x, i.z, p.raio);
    for (const o of bichosEm(mundo, i.x, i.z, p.raio)) {
      if (o === i || o.chefe) continue;
      const d = Math.hypot(i.x - o.x, i.z - o.z) || 1;
      // o empurrão se dissipa a 5 por segundo: a velocidade inicial anda forca/5 metros
      const forca = Math.min(p.forca, Math.max(0, d - o.raio) * 5) * (o.elite ? 0.4 : 1);
      o.ex += ((i.x - o.x) / d) * forca;
      o.ez += ((i.z - o.z) / d) * forca;
    }
  },
};

const AO_MATAR = {
  poca(c) { if (c.p.aoMatar) poca(c); },
  cura({ mundo, p, chave }) {
    if (pronto(mundo, chave, p.cada)) curar(mundo, Math.max(1, mundo.jogador.vidaMax * p.v));
  },
};

function chamar(tabela, mundo, i, dano, t) {
  if (!mundo.fase) return;
  for (const nome in t) tabela[nome]?.({ mundo, i, dano, p: t[nome], chave: `${t.de}:${nome}` });
}
export const aoFerirComTijolo = (mundo, i, dano, t) => chamar(AO_FERIR, mundo, i, dano, t);
export const aoMatarComTijolo = (mundo, i, dano, t) => chamar(AO_MATAR, mundo, i, dano, t);
