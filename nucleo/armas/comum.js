// O que formas, projéteis e zonas dividem: limites, busca de alvo, explosão e óleo que pega fogo.
import { ferirInimigo } from '../dano.js';
import { dividirTiro } from '../campanha/passivos.js';
import { moduloPorId } from '../dados/modulos.js';
import { rivaisEm } from '../duelo.js';
import { angulo, diferenca } from '../geometria.js';
import { inimigosEm } from '../grade.js';
import { criarProjetil, criarZona } from '../projetil.js';

export const LIMITE_PROJETEIS = 380;
export const LIMITE_ZONAS = 90;
const RESERVA_ORBITA = 20; // vagas que tiro comum não ocupa, para âncoras e aves nunca faltarem

export function disparar(mundo, campos) {
  const limite = campos.orbita ? LIMITE_PROJETEIS : LIMITE_PROJETEIS - RESERVA_ORBITA;
  if (mundo.projeteis.length >= limite) return null;
  const p = criarProjetil(mundo, campos);
  if (mundo.fase) dividirTiro(mundo, p, (outro) => mundo.projeteis.push(outro));
  return p;
}

// zona do jogador: com o mar cheio, a mais antiga dele dá lugar
export function semear(mundo, campos) {
  if (mundo.zonas.length >= LIMITE_ZONAS) {
    const velha = mundo.zonas.findIndex((z) => z.dono === 'jogador');
    if (velha < 0) return null;
    mundo.zonas.splice(velha, 1);
  }
  return criarZona(mundo, campos);
}

export const bichosEm = (mundo, x, z, raio) => inimigosEm(mundo, x, z, raio).filter((i) => !i.intangivel && !i.fora);
// tudo que a arma do navio da vez pode acertar, contando os navios rivais
export const alvos = (mundo, x, z, raio) => (mundo.duelo ? [...bichosEm(mundo, x, z, raio), ...rivaisEm(mundo, x, z, raio)] : bichosEm(mundo, x, z, raio));

// encostão de quem está na frente de um aríete não fere o navio (bala e golpe continuam ferindo)
export const aparadoNaProa = (j, i) => j.encaixes.some((e) => {
  const m = e.modulo && moduloPorId(e.modulo.id);
  return m?.forma === 'contato' && Math.abs(diferenca(j.rumo + e.angulo, angulo(j, i))) <= m.base.arco / 2;
});

export function maisPerto(x, z, lista, fora) {
  let melhor = null;
  let menor = Infinity;
  for (const i of lista) {
    if (fora?.has(i.id)) continue;
    const d = Math.hypot(i.x - x, i.z - z) - i.raio;
    if (d < menor) { menor = d; melhor = i; }
  }
  return melhor;
}

// óleo encostado em fogo vira fogo; `toca(zona)` diz o que o fogo, a chama ou a explosão alcançam
export function incendiar(mundo, toca) {
  for (const z of mundo.zonas) {
    if (z.tipo !== 'oleo' || z.acabou || !toca(z)) continue;
    z.tipo = 'fogo';
    z.dano *= 3;
    z.idade = 0;
    z.duracao = Math.max(3, z.duracao * 0.6);
    z.pulso = 0;
    mundo.eventos.push({ tipo: 'explosao', x: z.x, z: z.z, raio: z.raio, elemento: 'fogo' });
  }
}

// opcoes: t (tijolos), elemento, duracao, empurrao, filhos (estilhaços do gelo), poupar (ids já feridos)
export function explodir(mundo, x, z, raio, dano, opcoes = {}) {
  // em fase o estouro das armas é desenhado leve, para o perigo continuar na frente
  mundo.eventos.push({ tipo: 'explosao', x, z, raio, elemento: opcoes.elemento, ...(mundo.fase && { leve: true }) });
  const de = { x, z };
  for (const i of alvos(mundo, x, z, raio)) {
    if (!opcoes.poupar?.includes(i.id)) ferirInimigo(mundo, i, dano, { ...opcoes, de });
  }
  incendiar(mundo, (o) => Math.hypot(o.x - x, o.z - z) <= raio + o.raio);
}
