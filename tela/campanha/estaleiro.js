// A gaveta lateral da evolução: barco, armas por área, tripulação e relíquias.
import { oferta } from '../../nucleo/campanha/progresso.js';
import { BARCOS, barcoDoNivel } from '../../nucleo/dados/barcos.js';
import { moduloPorId } from '../../nucleo/dados/modulos.js';
import { casco } from '../interface/casco.js';
import { el } from '../interface/comum.js';
import { formasFinais } from './formas.js';
import { ABAS, chaveDe, ehNovo, faltaPara, itensDaAba, passivaDe, podeComprar, resumoDoNivel, trazDoBarco } from './textos.js';

const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const animar = (no, quadros, ms) => { if (!calmo()) no.animate(quadros, { duration: ms, easing: 'ease-out' }); };
const esticar = (no) => animar(no, [{ scale: '1' }, { scale: '1.08 .88' }, { scale: '.94 1.08' }, { scale: '1.03 .98' }, { scale: '1' }], 420);
const tremer = (no) => animar(no, [0, -9, 8, -6, 4, 0].map((x) => ({ translate: `${x}px 0` })), 360);

export const moeda = () => el('i', { class: 'moeda', 'aria-hidden': 'true' });
const bolinhas = (n, maximo) => el('span', { class: 'bolinhas', role: 'img', 'aria-label': `nível ${n} de ${maximo}` }, Array.from({ length: maximo }, (_, k) => el('i', k < n ? { class: 'cheia' } : {})));

export function desenharBarco(b, altura, bolinha = 20) {
  const largura = Math.round(altura * (0.42 + (b.largura / b.comprimento) * 0.45));
  return casco({ largura, altura, bolinha, cor: b.cor, vagas: b.estagios[0] }, (v) => el('span', { class: 'ja' }));
}

// `ver(chaves)`, opcional: o que a pessoa já olhou, para o save guardar em `visto`
export function criarEstaleiro({ ler, comprar, fechar, ver, som, festa }) {
  const saldo = el('b');
  const titulo = el('h2');
  const abas = el('nav', { role: 'tablist', 'aria-label': 'Áreas do estaleiro' });
  const lista = el('div', { class: 'lista', role: 'tabpanel' });
  const gaveta = el('section', { class: 'gaveta', 'aria-label': 'Estaleiro' },
    el('header', {}, titulo, el('p', { class: 'saldo', 'aria-live': 'polite' }, moeda(), saldo),
      el('button', { type: 'button', class: 'redondo', 'aria-label': 'Fechar o estaleiro', ao: sair }, '✕')),
    el('div', { class: 'miolo' }, abas, lista));
  const no = el('div', { class: 'estaleiro', hidden: true, ao: (e) => { if (e.target === no) sair(); } }, gaveta);
  const vistos = new Set(); // o que já foi olhado nesta visita ou nas outras
  let aba = 'barco';
  let olhando = []; // novidades na tela: viram "vistas" ao sair da aba

  const tocar = (nome) => som?.tocar({ tipo: 'ui', nome });

  function guardarVistos() {
    if (!olhando.length) return;
    for (const c of olhando) vistos.add(c);
    ver?.(olhando);
    olhando = [];
  }
  function sair() {
    guardarVistos();
    no.hidden = true;
    tocar('toque');
    fechar();
  }

  function botaoComprar(s, item, o, rotulo) {
    const falta = o.preco - s.moedas;
    const botao = el('button', {
      type: 'button', class: `comprar${falta > 0 ? ' caro' : ''}`, 'aria-label': `${rotulo} por ${o.preco} moedas${falta > 0 ? `, faltam ${falta}` : ''}`,
      ao: () => tentar(item, botao),
    }, el('span', {}, rotulo), el('b', {}, moeda(), o.preco), falta > 0 && el('small', {}, `faltam ${falta}`));
    return botao;
  }

  function tentar(item, botao) {
    const antes = ler().moedas;
    const o = oferta(ler(), item.tipo, item.id);
    if (!o.pode || !comprar(item.tipo, item.id)) {
      tocar('sem-dinheiro');
      tremer(botao);
      const aviso = botao.querySelector('small');
      if (aviso) { aviso.textContent = `faltam ${o.preco - antes}!`; tremer(aviso); }
      return;
    }
    tocar(item.tipo === 'barco' ? 'barco-novo' : 'compra');
    desenhar();
    const agora = ler().moedas;
    if (festa) { saldo.textContent = antes; festa.contar(saldo, antes, agora, 600); }
    const cartao = lista.querySelector(`[data-chave="${chaveDe(item)}"]`);
    if (!cartao) return;
    esticar(cartao);
    cartao.classList.add('comprado');
    festa?.chover(saldo, cartao, 8);
    festa?.carimbar(cartao);
    if (item.tipo === 'barco') {
      const r = cartao.getBoundingClientRect();
      festa?.confete(r.x + r.width / 2, r.y + 80);
    }
  }

  function cartaoDe(s, item) {
    const o = oferta(s, item.tipo, item.id);
    const arma = item.tipo === 'modulo';
    const d = arma ? moduloPorId(item.id) : passivaDe(item.tipo, item.id);
    const chave = chaveDe(item);
    const novo = ehNovo(s, item, [...s.visto, ...vistos]);
    if (novo) olhando.push(chave);
    const travado = !o.liberado;
    const cheio = o.preco === null;
    let muda;
    if (arma) muda = !o.nivel ? d.texto : cheio ? `Começa a fase no nível ${o.nivel}.` : `Começa no nível ${o.nivel + 1}: ${resumoDoNivel(item.id, o.nivel)}.`;
    else muda = !o.nivel ? d.t[0] : cheio ? d.t[o.nivel - 1] : `Sobe para: ${d.t[o.nivel]}`;
    const formas = arma && formasFinais(item.id);
    return el('article', { class: `item${travado ? ' travado' : ''}${cheio ? ' cheio' : ''}`, 'data-chave': chave },
      el('span', { class: `figura tipo-${arma ? d.encaixe : item.tipo}` }, d.icone),
      el('div', { class: 'corpo' },
        el('h3', {}, d.nome),
        el('div', { class: 'linha-nivel' }, bolinhas(o.nivel, o.maximo), d.cargo && el('small', {}, d.cargo)),
        novo && el('em', { class: 'novo' }, 'novo')),
      el('p', { class: 'muda' }, muda),
      formas && el('p', { class: 'vira' }, `No nível 8 da fase vira ${formas.join(' ou ')}`),
      travado ? el('p', { class: 'falta' }, el('span', { 'aria-hidden': 'true' }, '🔒'), faltaPara(o.pede, s))
        : cheio ? el('p', { class: 'talo' }, 'No talo!')
          : botaoComprar(s, item, o, o.nivel ? 'Melhorar' : arma || item.tipo === 'reliquia' ? 'Comprar' : 'Contratar'));
  }

  function barcos(s) {
    const atual = barcoDoNivel(s.barco);
    const proximo = BARCOS[s.barco];
    const o = oferta(s, 'barco');
    const meu = el('article', { class: 'item barco atual', 'data-chave': 'barco:' }, // o carimbo cai no barco que passou a ser seu
      el('div', { class: 'retrato' }, desenharBarco(atual, 104, 18)),
      el('div', { class: 'corpo' }, el('small', {}, 'Seu barco'), el('h3', {}, atual.nome), bolinhas(s.barco, BARCOS.length), el('p', {}, atual.texto)));
    if (!proximo) return [el('article', { class: 'item barco cheio' }, el('p', { class: 'talo' }, 'Não existe barco maior!')), meu];
    const sombra = el('div', { class: 'retrato sombra' }, desenharBarco(proximo, 128, 20), el('b', { 'aria-hidden': 'true' }, '?'));
    return [meu, el('article', { class: 'item barco proximo' },
      sombra,
      el('div', { class: 'corpo' }, el('small', {}, 'Próximo'), el('h3', {}, proximo.nome),
        el('ul', {}, trazDoBarco(proximo.nivel).map((t) => el('li', {}, t)))),
      botaoComprar(s, { tipo: 'barco', id: '' }, o, 'Comprar barco'))];
  }

  function desenhar() {
    const s = ler();
    const rolagem = lista.scrollTop;
    olhando = [];
    saldo.textContent = s.moedas;
    titulo.textContent = ABAS.find((a) => a.id === aba).nome;
    // o barco comprado continua na tela, agora como o atual
    const nos = aba === 'barco' ? barcos(s) : itensDaAba(aba).map((i) => cartaoDe(s, i));
    lista.replaceChildren(...nos);
    lista.scrollTop = rolagem;
    abas.replaceChildren(...ABAS.map((a) => {
      const pode = podeComprar(s, a.id);
      const novo = itensDaAba(a.id).some((i) => ehNovo(s, i, [...s.visto, ...vistos]));
      return el('button', {
        type: 'button', role: 'tab', 'data-aba': a.id, 'aria-selected': String(a.id === aba),
        'aria-label': `${a.nome}${novo ? ', tem novidade' : ''}${pode ? ', dá para comprar' : ''}`,
        ao: () => { if (a.id !== aba) { tocar('toque'); mostrar(a.id); } },
      }, el('span', {}, a.icone), el('small', {}, a.nome), novo ? el('em', { class: 'novo' }, 'novo') : pode && el('i', { class: 'marca' }));
    }));
  }

  function mostrar(qual = aba) {
    const outra = qual !== aba;
    if (outra) guardarVistos();
    aba = ABAS.some((a) => a.id === qual) ? qual : 'barco';
    const fechada = no.hidden;
    no.hidden = false;
    desenhar();
    if (outra || fechada) lista.scrollTop = 0;
    if (fechada) animar(gaveta, [{ translate: '100% 0' }, { translate: '-10px 0', offset: 0.8 }, { translate: '0 0' }], 320);
  }
  return { no, mostrar };
}
