// O que a tela de fim de fase mostra e em que ordem. Sem navegador: fim.js desenha, isto aqui só decide.
import { RELIQUIAS, TRIPULACAO, itemPorId } from '../../nucleo/campanha/catalogo.js';
import { TEXTO_DA_MISSAO, fasePorId } from '../../nucleo/campanha/fases.js';
import { FURIAS } from '../../nucleo/dados/furias.js';
import { INIMIGOS } from '../../nucleo/dados/inimigos.js';
import { moduloPorId } from '../../nucleo/dados/modulos.js';

export const DURACAO = { resultado: 850, objetivo: 700, missao: 520, achadas: 500, extra: 450, total: 1500, liberou: 620, botoes: 0 };

const tempo = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const plural = (n, um, varios) => (n === 1 ? `Faltou 1 ${um}` : `Faltaram ${n} ${varios}`);

export function textoDoObjetivo(o) {
  if (o.tipo === 'sobreviver') return `Aguentar ${tempo(o.tempo)}`;
  if (o.tipo === 'catar') return `Catar ${o.n} cargas`;
  if (o.tipo === 'dominar') return `Tomar ${o.n} ilhas`;
  if (o.tipo === 'cacar') return `Caçar ${o.n} alvos`;
  return `Derrubar o ${INIMIGOS[o.chefe]?.nome ?? 'chefe'}`;
}

// quanto faltou, sem sermão
export function quantoFaltou(tipo, mundo) {
  const o = mundo?.objetivo;
  const feito = Math.max(0, Math.min(1, mundo?.feito ?? 0));
  if (o) {
    if (tipo === 'sobreviver' && o.resta > 0) return `Faltaram ${Math.ceil(o.resta)} s`;
    const falta = o.total - o.feito;
    if (tipo === 'catar' && falta > 0) return plural(falta, 'carga', 'cargas');
    if (tipo === 'dominar' && falta > 0) return plural(falta, 'ilha', 'ilhas');
    if (tipo === 'cacar' && falta > 0) return plural(falta, 'alvo', 'alvos');
  }
  const resto = Math.max(1, Math.round((1 - feito) * 100));
  return tipo === 'chefe' ? `O chefe ficou com ${resto}% de vida` : `Faltou ${resto}%`;
}

const CARGOS = { modulo: 'Arma nova', tripulacao: 'Gente nova', reliquia: 'Relíquia', furia: 'Fúria nova', fase: 'Mar aberto' };
function carta(tipo, id) {
  const item = tipo === 'modulo' ? moduloPorId(id) : tipo === 'furia' ? FURIAS[id] : itemPorId(tipo === 'tripulacao' ? TRIPULACAO : RELIQUIAS, id);
  return { tipo, id, cargo: CARGOS[tipo], icone: item?.icone ?? '🎁', nome: item?.nome ?? id };
}

export function cartasDe(novas, faseId) {
  const cartas = [];
  if (novas?.furia) cartas.push(carta('furia', novas.furia));
  for (const l of novas?.liberou ?? []) cartas.push(carta(l.tipo, l.id));
  if (novas?.fase) {
    const f = fasePorId(faseId);
    const depois = f && (f.numero < 5 ? fasePorId(`${f.mundo}-${f.numero + 1}`) : fasePorId(`${f.mundo + 1}-1`));
    if (depois) cartas.push({ tipo: 'fase', id: depois.id, cargo: CARGOS.fase, icone: '🗺️', nome: `${depois.id} ${depois.nome}` });
  }
  return cartas;
}

export function passosDoFim({ faseId, venceu, premio, novas, missoes, mundo }) {
  const fase = fasePorId(faseId);
  const feitas = missoes ?? mundo?.missoes ?? [];
  const p = { base: 0, achadas: 0, missoes: [], extra: 0, total: 0, ...premio };
  const passos = [
    { tipo: 'resultado', venceu, faseId, nome: fase?.nome ?? '', repetida: !!p.repetida },
    { tipo: 'objetivo', venceu, texto: fase ? textoDoObjetivo(fase.objetivo) : '', moedas: p.base, feito: venceu ? 1 : Math.max(0, Math.min(1, mundo?.feito ?? 0)), faltou: venceu ? '' : quantoFaltou(fase?.objetivo.tipo, mundo) },
    ...(fase?.missoes ?? []).map(([tipo, valor, parte], k) => {
      const m = feitas[k];
      const cumpriu = typeof m === 'object' && m ? m.situacao === 'cumprida' : !!m;
      // perdida a fase, missão nenhuma paga, mas o que foi feito aparece
      return { tipo: 'missao', indice: k, texto: TEXTO_DA_MISSAO[tipo](valor), parte: Math.round(parte * 100), cumpriu, paga: venceu && cumpriu, moedas: p.missoes[k] ?? 0 };
    }),
    { tipo: 'achadas', moedas: p.achadas },
  ];
  if (p.extra > 0) passos.push({ tipo: 'extra', moedas: p.extra });
  passos.push({ tipo: 'total', total: p.total, venceu });
  for (const c of cartasDe(novas, faseId)) passos.push({ tipo: 'liberou', carta: c });
  passos.push({ tipo: 'botoes', venceu });
  return passos;
}

// Um passo por vez; `pular` termina o que está no ar e bate o próximo na hora.
export function criarSequencia(passos, { fazer, apressar, depois = (fn, ms) => setTimeout(fn, ms), esquecer = clearTimeout }) {
  let k = 0;
  let relogio = null;
  let morta = false;
  function bater() {
    if (morta || k >= passos.length) return;
    const passo = passos[k++];
    try { fazer(passo); } catch (e) { console.error(e); }
    if (k < passos.length) relogio = depois(bater, DURACAO[passo.tipo] ?? 500);
  }
  return {
    comecar: bater,
    pular() {
      if (morta) return;
      apressar?.();
      if (k >= passos.length) return;
      esquecer(relogio);
      bater();
    },
    parar() { morta = true; esquecer(relogio); },
    acabou: () => k >= passos.length,
  };
}
