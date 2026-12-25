// O painel da fase: o que fazer (grande e curto), as três missões em selos, as moedas e a seta para o ponto mais perto.
import { TEXTO_DA_MISSAO } from '../../nucleo/campanha/fases.js';
import { INIMIGOS } from '../../nucleo/dados/inimigos.js';
import { el, relogio } from '../interface/comum.js';

export const ICONE_DA_MISSAO = { abates: '💀', engolir: '😋', vida: '❤️', tempo: '⏱️', moedas: '🪙', elite: '⭐', ilesa: '🛡️', furia: '🔥' };
export const ICONE_DO_OBJETIVO = { sobreviver: '⏳', cacar: '🎯', catar: '📦', dominar: '🚩', chefe: '☠️' };

// por extenso, para o cartão do tabuleiro
export function frase({ tipo, tempo, n, chefe }) {
  return {
    sobreviver: `Aguente ${relogio(tempo ?? 0)} no mar`, cacar: `Cace ${n} alvos marcados`, catar: `Cate ${n} cargas boiando`,
    dominar: `Domine ${n} ilhas`, chefe: `Derrube o ${INIMIGOS[chefe]?.nome ?? 'chefe'}`,
  }[tipo] ?? '';
}
// curto, para o meio da briga. `o` é mundo.objetivo (pode faltar); `dados`, o objetivo da fase
export function chamada(o, dados) {
  const tipo = o?.tipo ?? dados.tipo;
  const contagem = `${o?.feito ?? 0}/${o?.total ?? dados.n ?? 1}`;
  if (tipo === 'sobreviver') return `Aguente ${relogio(Math.ceil(o?.resta ?? dados.tempo ?? 0))}`;
  if (tipo === 'cacar') return `Cace os marcados ${contagem}`;
  if (tipo === 'catar') return `Cate as cargas ${contagem}`;
  if (tipo === 'dominar') return `Domine as ilhas ${contagem}`;
  return `Derrube o ${INIMIGOS[dados.chefe]?.nome ?? 'chefe'}`;
}

// uma plaquinha que acompanha um ponto do mar e, fora da vista, fica na borda apontando
export function criarSeta(classe, naVista) {
  const rotulo = el('b');
  const ponta = el('i');
  const no = el('div', { class: `guia ${classe}`, hidden: true }, ponta, rotulo);
  const v = { x: 0, y: 0 };
  return {
    no,
    esconder() { no.hidden = true; },
    // `margem`: o quanto o alto da tela já está ocupado; `soFora`: some quando o ponto está à vista
    mirar(p, texto, { margem = 90, soFora = false, alto = 46 } = {}) {
      const n = p && naVista?.(p.x, p.z, v);
      const fora = !!n && (Math.abs(n.x) > 0.88 || Math.abs(n.y) > 0.8);
      no.hidden = !n || (soFora && !fora);
      if (no.hidden) return;
      const l = innerWidth;
      const a = innerHeight;
      const x = Math.max(36, Math.min(l - 36, ((n.x + 1) / 2) * l));
      const y = Math.max(margem, Math.min(a - 40, ((1 - n.y) / 2) * a - (fora ? 0 : alto)));
      no.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
      // na vista a ponta mira para baixo, em cima do lugar
      ponta.style.transform = `rotate(${(fora ? Math.atan2(-n.y * a, n.x * l) : Math.PI / 2).toFixed(2)}rad)`;
      if (rotulo.textContent !== texto) rotulo.textContent = texto;
    },
  };
}

export function criarObjetivo({ naVista } = {}) {
  const icone = el('em');
  const texto = el('b');
  const cheio = el('i');
  const moedas = el('b', { class: 'moedas-fase' });
  const selos = [0, 1, 2].map(() => {
    const figura = el('em');
    const numero = el('small');
    return { no: el('span', { class: 'selo-missao' }, figura, numero), figura, numero };
  });
  const recado = el('p', { class: 'recado-missao', role: 'status', hidden: true });
  const seta = criarSeta('do-objetivo', naVista);
  const no = el('div', { class: 'objetivo' },
    el('div', { class: 'meta' }, icone, texto, el('div', { class: 'medida' }, cheio)),
    el('div', { class: 'selos' }, selos.map((s) => s.no), moedas), recado, seta.no);
  const escrito = new Map();
  const escrever = (alvo, valor) => { if (escrito.get(alvo) !== valor) { escrito.set(alvo, valor); alvo.textContent = valor; } };
  let resta = 0;

  return {
    no,
    atualizar(mundo, dt) {
      const dados = mundo.fase?.dados;
      if (!dados) return;
      const o = mundo.objetivo;
      escrever(icone, ICONE_DO_OBJETIVO[dados.objetivo.tipo] ?? '🏁');
      escrever(texto, chamada(o, dados.objetivo));
      const parte = Math.max(0, Math.min(1, dados.objetivo.tipo === 'sobreviver' ? 1 - (o?.resta ?? dados.objetivo.tempo) / dados.objetivo.tempo : (o?.feito ?? 0) / (o?.total || 1)));
      cheio.style.transform = `scaleX(${parte.toFixed(3)})`;
      escrever(moedas, `🪙 ${mundo.moedas ?? 0}`);
      selos.forEach((s, k) => {
        const [tipo, valor] = dados.missoes[k];
        const m = mundo.missoes?.[k];
        const situacao = m?.situacao ?? 'aberta';
        escrever(s.figura, ICONE_DA_MISSAO[tipo] ?? '⭐');
        escrever(s.numero, situacao === 'cumprida' ? '✔' : situacao === 'perdida' ? '✖' : tipo === 'tempo' ? relogio(valor) : tipo === 'vida' ? `${valor}%` : String(valor));
        if (s.no.dataset.situacao !== situacao) s.no.dataset.situacao = situacao;
      });
      if (resta > 0 && (resta -= dt) <= 0) recado.hidden = true;
      // o alvo marcado que é bicho já tem a seta do painel
      const j = mundo.jogador;
      let perto = null;
      for (const p of o?.pontos ?? []) {
        if (p.feito || mundo.inimigos.some((i) => i.premio && i.id === p.id)) continue;
        if (!perto || Math.hypot(p.x - j.x, p.z - j.z) < Math.hypot(perto.x - j.x, perto.z - j.z)) perto = p;
      }
      seta.mirar(perto, ICONE_DO_OBJETIVO[dados.objetivo.tipo], { soFora: true, margem: 250 });
    },
    reagir(e, mundo) {
      if (e.tipo !== 'missao' || !mundo.fase?.dados) return;
      const [tipo, valor] = mundo.fase.dados.missoes[e.indice] ?? [];
      if (!tipo) return;
      const venceu = e.situacao === 'cumprida';
      recado.textContent = `${venceu ? '✔ Missão cumprida:' : '✖ Já era:'} ${TEXTO_DA_MISSAO[tipo](valor)}`;
      recado.dataset.situacao = e.situacao;
      recado.hidden = false;
      resta = 2.6;
    },
  };
}
