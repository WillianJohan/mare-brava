// O save da campanha: um objeto simples e as contas sobre ele. Nada aqui conhece navegador; quem guarda é tela/campanha/save.js.
// As funções que mudam devolvem um save novo.
import { BARCOS, barcoDoNivel } from '../dados/barcos.js';
import { FURIAS } from '../dados/furias.js';
import { moduloPorId } from '../dados/modulos.js';
import { FURIA_DO_CHEFE, MODULOS_A_VENDA, NIVEL_DE_PASSIVO, NIVEL_NO_ESTALEIRO, RELIQUIAS, TRIPULACAO, itemPorId, precoDaPassiva, precoDoModulo } from './catalogo.js';
import { FASES, fasePorId } from './fases.js';

export const VERSAO = 1;
const CONSOLO = 0.3; // parte da base para quem perde, conforme o quanto do objetivo cumpriu
const REPETIDA = 0.5; // parte da base numa fase já vencida

export const novoSave = (nome) => ({
  v: VERSAO, nome, moedas: 0, barco: 1, fases: {}, modulos: { canhao: 1 }, conquistas: {}, tripulacao: {}, reliquias: {}, furias: [],
  montagem: { modulos: { bordos: 'canhao' }, tripulacao: '', reliquia: '', furia: '' }, mapa: null, visto: [],
});

const inteiro = (v, de, ate) => (Number.isFinite(v) ? Math.max(de, Math.min(ate, Math.floor(v))) : de);
const niveis = (o, existe, maximo) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([id, n]) => existe(id) && n >= 1).map(([id, n]) => [id, inteiro(n, 1, maximo)]));

// save de fora (navegador, código colado): o que não presta volta ao padrão. null = não é um save
export function lerSave(cru) {
  if (!cru || typeof cru !== 'object' || cru.v !== VERSAO || typeof cru.nome !== 'string') return null;
  const s = novoSave(cru.nome.replace(/\p{C}/gu, '').trim().slice(0, 20) || 'Pirata');
  s.moedas = inteiro(cru.moedas, 0, 1e9);
  s.barco = inteiro(cru.barco, 1, BARCOS.length);
  for (const f of FASES) {
    const c = cru.fases?.[f.id];
    if (c) s.fases[f.id] = { vezes: inteiro(c.vezes, 1, 1e6), missoes: f.missoes.map((_, k) => !!c.missoes?.[k]) };
  }
  s.modulos = { canhao: 1, ...niveis(cru.modulos, (id) => Object.hasOwn(MODULOS_A_VENDA, id), NIVEL_NO_ESTALEIRO) };
  s.conquistas = niveis(cru.conquistas, (id) => Object.hasOwn(MODULOS_A_VENDA, id), 8);
  s.tripulacao = niveis(cru.tripulacao, (id) => !!itemPorId(TRIPULACAO, id), NIVEL_DE_PASSIVO);
  s.reliquias = niveis(cru.reliquias, (id) => !!itemPorId(RELIQUIAS, id), NIVEL_DE_PASSIVO);
  s.furias = Array.isArray(cru.furias) ? [...new Set(cru.furias.filter((id) => Object.hasOwn(FURIAS, id)))] : [];
  const m = cru.mapa;
  if (m && Number.isFinite(m.x) && Number.isFinite(m.z)) s.mapa = { x: m.x, z: m.z };
  s.visto = Array.isArray(cru.visto) ? cru.visto.filter((v) => typeof v === 'string').slice(0, 60) : [];
  s.montagem = arrumarMontagem(s, cru.montagem);
  return s;
}

export const venceu = (s, id) => !!s.fases[id];
export const liberada = (s, id) => { const k = FASES.findIndex((f) => f.id === id); return k === 0 || (k > 0 && venceu(s, FASES[k - 1].id)); };
export const proximaFase = (s) => FASES.find((f) => !venceu(s, f.id)) ?? null;
export const estrelas = (s, id) => s.fases[id]?.missoes.filter(Boolean).length ?? 0;

export function cumpriu(s, pede) {
  if (!pede) return true;
  return pede.fase ? venceu(s, pede.fase) : (s.conquistas[pede.modulo] ?? 0) >= pede.nivel;
}

// ---------- estaleiro ----------
// tipo: 'barco' | 'modulo' | 'tripulacao' | 'reliquia'. Devolve { nivel, maximo, preco (null no máximo), liberado, pede, pode }
export function oferta(s, tipo, id = '') {
  if (tipo === 'barco') {
    const proximo = BARCOS[s.barco];
    return { nivel: s.barco, maximo: BARCOS.length, preco: proximo?.preco ?? null, liberado: true, pede: null, pode: !!proximo && s.moedas >= proximo.preco };
  }
  const modulo = tipo === 'modulo';
  const item = modulo ? MODULOS_A_VENDA[id] : itemPorId(tipo === 'tripulacao' ? TRIPULACAO : RELIQUIAS, id);
  if (!item) return null;
  const nivel = (modulo ? s.modulos : tipo === 'tripulacao' ? s.tripulacao : s.reliquias)[id] ?? 0;
  const maximo = modulo ? NIVEL_NO_ESTALEIRO : NIVEL_DE_PASSIVO;
  const preco = nivel >= maximo ? null : modulo ? (nivel ? precoDoModulo(id, nivel) : item.preco) : precoDaPassiva(item, nivel);
  const liberado = nivel > 0 || cumpriu(s, item.pede);
  return { nivel, maximo, preco, liberado, pede: item.pede ?? null, pode: liberado && preco !== null && s.moedas >= preco };
}

// null quando não dá para comprar
export function comprar(s, tipo, id = '') {
  const o = oferta(s, tipo, id);
  if (!o?.pode) return null;
  const novo = { ...s, moedas: s.moedas - o.preco };
  if (tipo === 'barco') novo.barco = s.barco + 1;
  else {
    const campo = { modulo: 'modulos', tripulacao: 'tripulacao', reliquia: 'reliquias' }[tipo];
    novo[campo] = { ...s[campo], [id]: o.nivel + 1 };
  }
  novo.montagem = arrumarMontagem(novo, s.montagem, true);
  return novo;
}

// ---------- montagem ----------
export const vagasDe = (s) => barcoDoNivel(s.barco).estagios[0];
export const cabeNaVaga = (s, vaga) => Object.keys(s.modulos).filter((id) => moduloPorId(id).encaixe === vaga.tipo);

// tira o que não cabe ou não é da pessoa. O canhão guarda o lugar quando o barco muda de encaixe; `encher` põe o que sobra nas vagas vazias
export function arrumarMontagem(s, m = {}, encher = false) {
  const saida = { modulos: {}, tripulacao: '', reliquia: '', furia: '' };
  const vagas = vagasDe(s);
  const usados = new Set();
  const pedidos = Object.entries(m?.modulos ?? {});
  // nome vindo de fora ('constructor') não pode achar o que é de todo objeto
  const tem = (guardados, id) => typeof id === 'string' && Object.hasOwn(guardados, id);
  const serve = (vaga, id) => !usados.has(id) && tem(s.modulos, id) && moduloPorId(id).encaixe === vaga.tipo;
  const por = (vaga, id) => { saida.modulos[vaga.id] = id; usados.add(id); };
  for (const v of vagas) if (serve(v, m?.modulos?.[v.id])) por(v, m.modulos[v.id]);
  // bordos virou bombordo e estibordo: a arma vai junto
  for (const v of vagas) if (!saida.modulos[v.id]) { const [, id] = pedidos.find(([, i]) => serve(v, i)) ?? []; if (id) por(v, id); }
  if (encher) for (const v of vagas) if (!saida.modulos[v.id]) { const id = cabeNaVaga(s, v).find((i) => serve(v, i)); if (id) por(v, id); }
  if (!usados.size) por(vagas.find((v) => v.tipo === 'lateral'), 'canhao');
  const { passivos } = barcoDoNivel(s.barco);
  if (passivos.tripulacao) saida.tripulacao = tem(s.tripulacao, m?.tripulacao) ? m.tripulacao : encher ? Object.keys(s.tripulacao)[0] ?? '' : '';
  if (passivos.reliquia) saida.reliquia = tem(s.reliquias, m?.reliquia) ? m.reliquia : encher ? Object.keys(s.reliquias)[0] ?? '' : '';
  if (passivos.furia) saida.furia = s.furias.includes(m?.furia) ? m.furia : s.furias[0] ?? '';
  return saida;
}
export const montar = (s, m) => ({ ...s, montagem: arrumarMontagem(s, m) });

// o que vai para criarMundo e para a rede: um navio da campanha pronto para zarpar
export function largada(s) {
  const m = s.montagem;
  const nivel = (guardados, id) => (id ? { id, nivel: guardados[id] } : null);
  return {
    navio: barcoDoNivel(s.barco).id,
    montagem: {
      modulos: Object.fromEntries(Object.entries(m.modulos).map(([vaga, id]) => [vaga, nivel(s.modulos, id)])),
      tripulacao: nivel(s.tripulacao, m.tripulacao), reliquia: nivel(s.reliquias, m.reliquia), furia: m.furia,
      // as armas que podem aparecer em carta para as vagas que ficaram vazias
      arsenal: Object.keys(s.modulos),
    },
  };
}
// o que chega pela rede não é de confiança: remonta como se fosse um save
export function lerLargada(cru) {
  const barco = BARCOS.find((b) => b.id === cru?.navio) ?? BARCOS[0];
  const m = cru?.montagem ?? {};
  const listar = (itens) => Object.fromEntries((Array.isArray(itens) ? itens : Object.values(itens ?? {})).filter((i) => i && typeof i.id === 'string').map((i) => [i.id, i.nivel]));
  const s = lerSave({
    ...novoSave('x'), barco: barco.nivel, modulos: { ...Object.fromEntries((Array.isArray(m.arsenal) ? m.arsenal.slice(0, 40) : []).map((id) => [id, 1])), ...listar(m.modulos) },
    tripulacao: listar([m.tripulacao]), reliquias: listar([m.reliquia]), furias: [m.furia],
    montagem: { modulos: Object.fromEntries(Object.entries(m.modulos ?? {}).slice(0, 12).map(([v, i]) => [v, i?.id])), tripulacao: m.tripulacao?.id, reliquia: m.reliquia?.id, furia: m.furia },
  });
  return largada(s);
}

// ---------- fim de fase ----------
// r = { fase, venceu, feito (0..1 do objetivo), missoes: [bool], achadas (moedas do mar), conquistas: {modulo: maior nível} }
export function premio(s, r) {
  const f = fasePorId(r.fase);
  const repetida = venceu(s, r.fase);
  // quem foi de carona numa fase mais adiante ganha o que ganharia na dele
  const cheio = liberada(s, r.fase) ? f.premio : Math.min(f.premio, proximaFase(s).premio);
  const base = Math.round(cheio * (r.venceu ? (repetida ? REPETIDA : 1) : CONSOLO * Math.min(1, r.feito ?? 0) * (repetida ? REPETIDA : 1)));
  const missoes = f.missoes.map(([, , parte], k) => (r.venceu && r.missoes[k] ? Math.round(base * parte) : 0));
  const contador = s.montagem.tripulacao === 'contador' ? [0, 0.1, 0.17, 0.25][s.tripulacao.contador] : 0;
  const antes = base + (r.achadas ?? 0) + missoes.reduce((a, b) => a + b, 0);
  const extra = Math.round(antes * contador);
  return { base, achadas: r.achadas ?? 0, missoes, extra, total: antes + extra, repetida };
}

// devolve { save, premio, novas: { fase: bool, furia: '', liberou: [{ tipo, id }] } }. Convidado numa fase que ainda não alcançou só leva o dinheiro
export function concluir(s, r) {
  const p = premio(s, r);
  const novo = { ...s, moedas: s.moedas + p.total, conquistas: { ...s.conquistas } };
  for (const [id, n] of Object.entries(r.conquistas ?? {})) if (Object.hasOwn(MODULOS_A_VENDA, id)) novo.conquistas[id] = Math.max(novo.conquistas[id] ?? 0, Math.min(8, n));
  const conta = r.venceu && liberada(s, r.fase);
  let furia = '';
  if (conta) {
    const antes = s.fases[r.fase];
    novo.fases = { ...s.fases, [r.fase]: { vezes: (antes?.vezes ?? 0) + 1, missoes: r.missoes.map((m, k) => m || !!antes?.missoes[k]) } };
    furia = FURIA_DO_CHEFE[r.fase] ?? '';
    if (furia && !s.furias.includes(furia)) novo.furias = [...s.furias, furia]; else furia = '';
  }
  novo.montagem = arrumarMontagem(novo, s.montagem);
  const saiu = (tipo, id, pede) => (pede && !cumpriu(s, pede) && cumpriu(novo, pede) ? [{ tipo, id }] : []);
  const liberou = [
    ...Object.entries(MODULOS_A_VENDA).flatMap(([id, m]) => saiu('modulo', id, m.pede)),
    ...TRIPULACAO.flatMap((i) => saiu('tripulacao', i.id, i.pede)), ...RELIQUIAS.flatMap((i) => saiu('reliquia', i.id, i.pede)),
  ];
  return { save: novo, premio: p, novas: { fase: conta && !p.repetida, furia, liberou } };
}
