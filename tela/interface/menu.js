// O menu do começo: Campanha ou Sobrevivência, e "Meu progresso" (guardar, trazer e apagar o save da campanha).
import { FASES, fasePorId, mundoDaFase } from '../../nucleo/campanha/fases.js';
import { estrelas, proximaFase } from '../../nucleo/campanha/progresso.js';
import { TITULO } from '../../nucleo/config.js';
import { barcoDoNivel } from '../../nucleo/dados/barcos.js';
import { apagar, exportar, gravar, importar } from '../campanha/save.js';
import { el } from './comum.js';

// o que o botão da campanha conta; null = campanha nova
export function resumo(save) {
  if (!save) return null;
  const barco = barcoDoNivel(save.barco);
  const fase = proximaFase(save);
  return {
    barco: barco.nome, icone: barco.icone, moedas: save.moedas,
    mundo: fase ? mundoDaFase(fase.id).nome : 'Todos os mares', fase: fase ? `${fase.id} ${fase.nome}` : 'Tudo vencido!',
    vencidas: FASES.filter((f) => save.fases[f.id]).length, estrelas: FASES.reduce((n, f) => n + estrelas(save, f.id), 0),
  };
}

const botao = (classe, ao, ...filhos) => el('button', { type: 'button', class: classe, ao }, ...filhos);

export function criarMenu({ nome, save, campanha, sobrevivencia, progresso, trocarNome, botaoSom }) {
  const r = resumo(save);
  return el('div', { class: 'menu-inicial' },
    el('header', {}, botao('ola', trocarNome, `🏴‍☠️ Capitão ${nome} ✎`), botaoSom),
    el('div', { class: 'escolhas' },
      el('h1', { class: 'titulo' }, TITULO),
      botao('escolha-grande da-campanha', campanha,
        el('em', {}, '🗺️'),
        el('span', {}, el('b', {}, 'Campanha'),
          r ? el('small', {}, `${r.icone} ${r.barco} · 🪙 ${r.moedas}`) : el('small', {}, 'De canoa furada a terror dos mares'),
          el('small', {}, r ? `${r.mundo} · ${r.fase}` : 'Começar'))),
      botao('escolha-grande da-sobrevivencia', sobrevivencia,
        el('em', {}, '⚔️'),
        el('span', {}, el('b', {}, 'Sobrevivência'), el('small', {}, 'Aguente o mar inteiro'), el('small', {}, 'Solo, coop ou versus'))),
      botao('secundario meu-progresso', progresso, '💾 Meu progresso')));
}

// `mudou(save | null)`: o que passou a valer
export function criarProgresso({ save, mudou, voltar }) {
  const no = el('div', { class: 'tela pergaminho progresso' });
  const aviso = el('p', { class: 'aviso-progresso', role: 'status' });
  const r = resumo(save);
  const caixa = el('textarea', { rows: 4, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-label': 'Código do progresso', hidden: true });

  const copiar = botao('secundario copiar', async () => {
    caixa.hidden = false;
    caixa.value = exportar(save);
    caixa.readOnly = true;
    usar.hidden = true;
    caixa.select();
    try { await navigator.clipboard.writeText(caixa.value); aviso.textContent = '✔ Copiado! Cole num lugar seguro (um WhatsApp para você mesmo).'; } catch { aviso.textContent = 'Copie o código marcado e guarde.'; }
  }, '📋 Copiar o código');
  let trazendo = null;
  const usar = botao('principal usar', () => {
    const novo = importar(caixa.value);
    if (!novo) { aviso.textContent = 'Esse código não está inteiro. Copie tudo, do MB1 até o fim.'; return; }
    if (save && trazendo !== caixa.value) {
      trazendo = caixa.value;
      const n = resumo(novo);
      aviso.textContent = `Vem: ${n.barco}, 🪙 ${n.moedas}, ${n.vencidas} fases. O de agora some. Toque de novo para trocar.`;
      return;
    }
    gravar(novo);
    mudou(novo);
  }, 'Usar este código');
  usar.hidden = true;
  const colar = botao('secundario colar', () => {
    caixa.hidden = usar.hidden = false;
    caixa.readOnly = false;
    caixa.value = '';
    aviso.textContent = 'Cole aqui o código que você guardou.';
    caixa.focus();
  }, '📥 Colar um código');
  let certeza = 0;
  const some = botao('secundario apagar', () => {
    certeza++;
    some.classList.add('perigo');
    if (certeza === 1) some.textContent = 'Apagar mesmo? Toque de novo';
    else if (certeza === 2) some.textContent = 'Some tudo, sem volta. Mais um toque';
    else { apagar(); mudou(null); }
  }, '🗑️ Apagar o progresso');

  no.append(...[
    el('h2', {}, 'Meu progresso'),
    r ? el('p', { class: 'ficha-save' }, el('b', {}, `${r.icone} ${r.barco}`), `🪙 ${r.moedas} · ${r.vencidas}/${FASES.length} fases · ⭐ ${r.estrelas}/${FASES.length * 3}`, el('br'), r.vencidas < FASES.length ? `Agora: ${fasePorId(r.fase.split(' ')[0]).nome}` : r.fase)
      : el('p', {}, 'Nenhuma campanha neste aparelho.'),
    el('p', { class: 'suave' }, 'O navegador pode apagar o jogo parado há dias. Com o código você traz tudo de volta, até em outro aparelho.'),
    el('div', { class: 'acoes' }, save && copiar, colar), caixa, aviso, usar,
    el('div', { class: 'acoes' }, save && some, botao('secundario voltar', voltar, '‹ Voltar')),
  ].filter(Boolean));
  return no;
}
