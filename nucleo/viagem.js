// Sorteia o que cada partida tem de diferente: chefes, elites, ataques e marés. Os números vêm de dados/roteiro.js.
import { ROTEIRO, curva } from './dados/roteiro.js';
import { INIMIGOS } from './dados/inimigos.js';

export function embaralhar(sorte, lista) {
  const saida = [...lista];
  for (let k = saida.length - 1; k > 0; k--) {
    const o = sorte.inteiro(k + 1);
    [saida[k], saida[o]] = [saida[o], saida[k]];
  }
  return saida;
}

// a vaga dá a força; o sorteio, quem vem nela
// vaga com `tipo` já diz quem vem (campanha)
export function sortearChefes(sorte, mar = ROTEIRO, vagas = mar.chefes) {
  const sorteados = embaralhar(sorte, mar.tiposDeChefe);
  const tipos = vagas.map((vaga, k) => vaga.tipo ?? sorteados[k]);
  return vagas.map((vaga, k) => ({
    t: vaga.t, tipo: tipos[k], final: !!vaga.final,
    fatorVida: vaga.vida / INIMIGOS[tipos[k]].vida, fatorDano: vaga.dano / mar.danoDeChefe[tipos[k]],
  }));
}

function sortearElites(sorte, mar) {
  const usados = new Set();
  return mar.elites.map((e) => {
    const livres = e.tipos.filter((t) => !usados.has(t));
    const tipo = livres[sorte.inteiro(livres.length)];
    usados.add(tipo);
    return { t: e.t + sorte.entre(-12, 12), tipo, vida: e.vida };
  });
}

function sortearAtaques(sorte, mar) {
  let anterior = '';
  return mar.horarios.map(({ t: marcado, pirata }) => {
    const t = marcado + sorte.entre(-8, 8);
    const servem = mar.ataques.filter((a) => (pirata ? a.pirata : t >= a.de && a.texto !== anterior && !a.pirata));
    const a = servem[sorte.inteiro(servem.length)];
    anterior = a.texto;
    const n = Math.round(curva(a.n, t));
    return { t, formacao: a.formacao, tipo: a.tipo, n, texto: a.texto, junto: a.junto && { tipo: a.junto.tipo, n: n + a.junto.mais } };
  }).sort((a, b) => a.t - b.t);
}

function sortearMares(sorte, mar) {
  const tipos = embaralhar(sorte, Object.keys(mar.mares));
  const janelas = mar.janelasDeMare.filter(() => sorte.proximo() < 0.85);
  return janelas.map(([de, ate], k) => ({ t: sorte.entre(de, ate), tipo: tipos[k % tipos.length] }));
}

export const sortearViagem = (sorte, mar = ROTEIRO, vagas = mar.chefes) => ({ chefes: sortearChefes(sorte, mar, vagas), elites: sortearElites(sorte, mar), ondas: sortearAtaques(sorte, mar), mares: sortearMares(sorte, mar) });
