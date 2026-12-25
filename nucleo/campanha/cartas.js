// As cartas numa fase (progresso.js chama daqui quando há `mundo.fase`): a arma sobe de um em um até o 8, no 5 escolhe
// um de dois caminhos (origem 'ramo'), arma nova só do arsenal e poucos poderes. Sem baú: a elite dá uma carta boa.
import { ARVORES, NIVEL_DO_RAMO, NIVEL_FINAL } from '../dados/arvores.js';
import { MODULOS, moduloPorId } from '../dados/modulos.js';
import { poderPorId } from '../dados/poderes.js';
import { descreverNiveis } from '../numeros.js';

// só os que não enchem a tela
export const PODERES_DA_FASE = ['ligeira', 'olho', 'extra', 'ponta', 'ricochete', 'brasa', 'gelada', 'bomba', 'casco', 'bolha', 'dentada', 'velas', 'ima', 'estouro'];
export const TIPOS_DE_PODER = 4;
const POUCAS_ARMAS = 3;

function sortear(sorte, lista) {
  let alvo = sorte.proximo() * lista.reduce((s, c) => s + c.peso, 0);
  return lista.find((c) => (alvo -= c.peso) <= 0) ?? lista.at(-1);
}

// `boa`: a da elite, que vale por dois níveis
function cartaDeArma({ id: encaixe, modulo }, boa) {
  const { id, nivel, ramo } = modulo;
  const dados = moduloPorId(id);
  const base = { tipo: 'modulo-nivel', id, encaixe, antes: nivel, nome: dados.nome, icone: dados.icone };
  if (!ramo) {
    const ate = nivel + (boa ? 2 : 1);
    if (ate >= NIVEL_DO_RAMO) return { ...base, abre: true, nivel: NIVEL_DO_RAMO, raridade: 3, texto: 'A arma muda: escolha o caminho.' };
    return { ...base, nivel: ate, raridade: boa ? 3 : 2, texto: descreverNiveis(id, nivel, ate) };
  }
  const caminho = ARVORES[id][ramo];
  const ate = Math.min(NIVEL_FINAL, nivel + (boa ? 2 : 1));
  if (ate === NIVEL_FINAL) return { ...base, tipo: 'evolucao', ramo, nivel: ate, raridade: 4, nome: caminho.final.nome, icone: caminho.final.icone, texto: caminho.final.texto };
  return { ...base, ramo, nivel: ate, raridade: boa ? 3 : 2, nome: caminho.nome, icone: caminho.icone, texto: descreverNiveis(id, nivel, ate, ramo) };
}

// os dois caminhos de um módulo, lado a lado
export function cartasDeRamo(mundo, encaixe) {
  const { id, nivel } = mundo.jogador.encaixes.find((e) => e.id === encaixe).modulo;
  return ['a', 'b'].map((ramo) => {
    const { nome, icone, texto, final } = ARVORES[id][ramo];
    return { tipo: 'ramo', id, ramo, encaixe, antes: nivel, nivel: NIVEL_DO_RAMO, raridade: 3, nome, icone, texto, final: { nome: final.nome, icone: final.icone } };
  });
}

const subindo = (j) => j.encaixes.filter((e) => e.modulo && !e.modulo.evoluido);

function armasNovas(j) {
  const arsenal = j.montagem?.arsenal ?? [];
  return MODULOS.flatMap((m) => {
    const vago = arsenal.includes(m.id) && j.encaixes.find((e) => e.tipo === m.encaixe && !e.modulo);
    if (!vago || j.encaixes.some((e) => e.modulo?.id === m.id)) return [];
    return [{ peso: 1.6, carta: () => ({ tipo: 'modulo-novo', id: m.id, encaixe: vago.id, nome: m.nome, icone: m.icone, raridade: 2, nivel: 1, texto: m.texto }) }];
  });
}

function poderes(mundo, boa) {
  const { jogador: j, sorte } = mundo;
  const cheio = Object.keys(j.poderes).length >= TIPOS_DE_PODER;
  const atira = j.encaixes.some((e) => e.modulo && moduloPorId(e.modulo.id).forma === 'bala');
  return PODERES_DA_FASE.flatMap((id) => {
    const p = poderPorId(id);
    const tenho = j.poderes[id] ?? 0;
    if (tenho >= 4 || (p.tiro && !atira) || (cheio && !tenho)) return [];
    return [{ peso: tenho ? 1.4 : 0.8, carta: () => {
      const s = sorte.proximo();
      const raridade = Math.max(tenho + 1, boa ? 3 : s < 0.6 ? 1 : s < 0.9 ? 2 : 3);
      const n = Math.min(4, raridade);
      return { tipo: 'poder', id, raridade: n, nivel: n, antes: tenho, nome: p.nome, icone: p.icone, texto: p.t[n - 1] };
    } }];
  });
}

export function cartasDaFase(mundo, origem) {
  const { jogador: j, sorte } = mundo;
  const boa = origem === 'bau';
  const armas = subindo(j).map((e) => ({ peso: 2, encaixe: e, carta: () => cartaDeArma(e, boa) }));
  const novas = armasNovas(j);
  const extras = poderes(mundo, boa);
  const saida = [];
  const tirar = (lista) => {
    const resto = lista.filter((c) => !c.usada);
    if (!resto.length || saida.length >= mundo.config.nivel.opcoes) return;
    const c = sortear(sorte, resto);
    c.usada = true;
    saida.push(c.carta());
  };
  // a arma mais adiantada sempre aparece: quem quiser chegar ao fim dela consegue
  const adiantada = Math.max(0, ...armas.map((c) => c.encaixe.modulo.nivel));
  tirar(armas.filter((c) => c.encaixe.modulo.nivel === adiantada));
  tirar(extras);
  if (j.encaixes.filter((e) => e.modulo).length < POUCAS_ARMAS) tirar(novas);
  while (saida.length < mundo.config.nivel.opcoes && [...armas, ...novas, ...extras].some((c) => !c.usada)) tirar([...armas, ...novas, ...extras]);
  return saida;
}

// o maior nível a que cada módulo do navio deste aparelho chegou: o estaleiro libera coisas por isso
export function anotarConquistas(mundo, j) {
  if (!mundo.fase || j.id !== mundo.eu) return;
  for (const { modulo: m } of j.encaixes) if (m) mundo.conquistas[m.id] = Math.max(mundo.conquistas[m.id] ?? 0, m.nivel);
}
