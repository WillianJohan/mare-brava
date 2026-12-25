// A tela de fim de fase: cada pedaço bate na sua vez (toque pula), e perder também paga e tem graça.
import { el } from '../interface/comum.js';
import { vibrar } from './festa.js';
import { criarSequencia, passosDoFim } from './fim-passos.js';

const CONSOLOS = ['O mar ganhou essa. Só essa.', 'Os peixes adoraram a visita.', 'Barco molhado é barco lavado.', 'Foi um belo mergulho.'];

export function criarFim({ som, festa }) {
  const no = el('div', { class: 'fim-fase', hidden: true, role: 'dialog', 'aria-label': 'Fim de fase' });
  document.body.append(no);
  const tocar = (nome) => som?.tocar({ tipo: 'ui', nome });
  let sequencia = null;
  no.addEventListener('pointerdown', (e) => { if (!e.target.closest('button') && !e.target.closest('.fim-rolo.pronto')) sequencia?.pular(); });

  const moedas = (n, classe = 'fim-moedas') => el('span', { class: classe }, el('i', { class: 'fim-moeda' }), el('b', {}, `+${n}`));
  const entrar = (bloco) => {
    bloco.classList.add('entrou');
    // deitado ou com muita carta, o que entra tem de aparecer
    bloco.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  };

  function montar(dados, acoes) {
    const passos = passosDoFim(dados);
    const { venceu } = dados;
    const blocos = new Map();
    const guardar = (passo, bloco) => { blocos.set(passo, bloco); return bloco; };
    const total = el('b', { class: 'fim-total-n' }, '0');
    const saldoFinal = Number.isFinite(dados.saldo) ? dados.saldo : null;
    const noCofre = el('b', {}, saldoFinal === null ? '0' : String(Math.max(0, saldoFinal - (dados.premio?.total ?? 0))));
    const cofre = el('div', { class: 'fim-cofre' }, el('span', { class: 'fim-bau' }, el('i')), el('small', {}, 'cofre'), noCofre);
    const esquerda = el('div', { class: 'fim-coluna' });
    const direita = el('div', { class: 'fim-coluna' });
    const lista = el('ul', { class: 'fim-missoes' });
    const cartas = el('div', { class: 'fim-cartas' });
    let topo = null;
    let botoes = null;

    for (const p of passos) {
      if (p.tipo === 'resultado') {
        topo = guardar(p, el('header', { class: 'fim-bloco fim-topo' },
          el('h2', {}, venceu ? 'VITÓRIA!' : 'QUASE!'),
          el('p', {}, `${p.faseId} · ${p.nome}${dados.colega?.nome ? ` · com ${dados.colega.nome}` : ''}`),
          !venceu && el('p', { class: 'fim-graca' }, CONSOLOS[Math.floor(Math.random() * CONSOLOS.length)])));
      } else if (p.tipo === 'objetivo') {
        const barra = !venceu && el('div', { class: 'fim-barra' }, el('i'));
        if (barra) barra.firstChild.style.setProperty('--feito', String(p.feito));
        esquerda.append(guardar(p, el('section', { class: 'fim-bloco fim-objetivo' },
          el('div', { class: 'fim-linha' },
            el('div', { class: 'fim-que' }, el('small', {}, venceu && dados.premio?.repetida ? 'Objetivo (de novo)' : 'Objetivo'), el('b', {}, p.texto)),
            venceu && el('span', { class: 'fim-selo' }, 'FEITO!'),
            venceu ? moedas(p.moedas) : el('span', { class: 'fim-consolo' }, el('small', {}, 'consolo'), moedas(p.moedas))),
          barra, !venceu && el('p', { class: 'fim-faltou' }, p.faltou))));
        esquerda.append(lista);
      } else if (p.tipo === 'missao') {
        lista.append(guardar(p, el('li', { class: `fim-bloco fim-missao${p.paga ? ' paga' : p.cumpriu ? ' feita' : ''}` },
          el('span', { class: 'fim-caixa' }, el('span', { class: 'fim-marca' }, p.cumpriu ? '✔' : '✖')),
          el('span', { class: 'fim-que' }, p.texto, !venceu && p.cumpriu && el('small', {}, 'Feito! Só vale vencendo.')),
          p.paga ? el('span', { class: 'fim-ganho' }, el('em', {}, `+${p.parte}%`), moedas(p.moedas)) : el('span', { class: 'fim-ganho' }, el('em', {}, `+${p.parte}%`)))));
      } else if (p.tipo === 'achadas' || p.tipo === 'extra') {
        esquerda.append(guardar(p, el('section', { class: 'fim-bloco fim-linha fim-solta' },
          el('span', { class: 'fim-que' }, p.tipo === 'achadas' ? 'Moedas achadas no mar' : 'A Tia Moedinha deu um jeito'), moedas(p.moedas))));
      } else if (p.tipo === 'total') {
        direita.append(guardar(p, el('section', { class: 'fim-bloco fim-total' },
          el('div', { class: 'fim-soma' }, el('small', {}, venceu ? 'Você ganhou' : 'Deu para levar'), el('span', {}, el('i', { class: 'fim-moeda' }), total)), cofre)));
        direita.append(cartas);
      } else if (p.tipo === 'liberou') {
        const virar = el('div', { class: `fim-bloco fim-carta de-${p.carta.tipo}` },
          el('div', { class: 'fim-verso' }, '?'),
          el('div', { class: 'fim-frente' }, el('small', {}, p.carta.cargo), el('span', {}, p.carta.icone), el('b', {}, p.carta.nome)));
        cartas.append(guardar(p, virar));
      } else {
        const botao = (texto, classe, fazer) => el('button', { type: 'button', class: classe, ao: () => { tocar('toque'); fazer?.(); } }, texto);
        botoes = guardar(p, el('footer', { class: 'fim-bloco fim-botoes' },
          botao(venceu ? 'Continuar' : 'Voltar ao mapa', 'principal', acoes.continuar),
          botao(venceu ? 'Repetir' : 'De novo!', 'secundario', acoes.repetir),
          botao('Estaleiro', 'secundario', acoes.estaleiro)));
      }
    }

    const rolo = el('div', { class: 'fim-rolo' }, topo, el('div', { class: 'fim-corpo' }, esquerda, direita));
    no.className = `fim-fase ${venceu ? 'venceu' : 'perdeu'}`;
    no.replaceChildren(el('div', { class: 'fim-raios' }), rolo, botoes);
    rolo.scrollTop = 0;

    function fazer(p) {
      const bloco = blocos.get(p);
      entrar(bloco);
      if (p.tipo === 'resultado') {
        tocar(venceu ? 'estrela' : 'toque');
        if (venceu) { vibrar([40, 60, 90]); festa.confete(innerWidth / 2, innerHeight * 0.14); festa.piscar('#fff3a6'); }
        else vibrar(60);
      } else if (p.tipo === 'objetivo') {
        if (venceu) festa.carimbar(bloco.querySelector('.fim-selo'));
        else tocar('toque');
      } else if (p.tipo === 'missao') {
        if (p.cumpriu) { festa.carimbar(bloco.querySelector('.fim-marca')); if (p.paga) tocar('estrela'); }
        else tocar('toque');
      } else if (p.tipo === 'achadas' || p.tipo === 'extra') {
        tocar(p.moedas ? 'moeda' : 'toque');
      } else if (p.tipo === 'total') {
        const de = Number(noCofre.textContent);
        festa.contar(total, 0, p.total, 700).then(() => {
          if (no.hidden || !total.isConnected) return null;
          cofre.scrollIntoView?.({ block: 'nearest' });
          return Promise.all([p.total ? festa.chover(total, cofre, Math.min(18, 4 + Math.round(p.total / 25))) : null, festa.contar(noCofre, de, de + p.total, 700)]);
        });
      } else if (p.tipo === 'liberou') {
        tocar('liberou');
        vibrar(30);
        const r = bloco.getBoundingClientRect();
        if (bloco.offsetParent) festa.confete(r.left + r.width / 2, r.top + r.height / 2);
      } else {
        rolo.classList.add('pronto');
      }
    }
    return criarSequencia(passos, { fazer, apressar: () => festa.encerrar() });
  }

  function fechar() {
    sequencia?.parar();
    sequencia = null;
    festa.limpar?.();
    no.hidden = true;
    no.replaceChildren();
  }

  return {
    no,
    mostrar(dados, acoes = {}) {
      fechar();
      no.hidden = false;
      // cada botão fecha a tela antes de levar adiante
      const com = (fn) => () => { fechar(); fn?.(); };
      sequencia = montar(dados, { continuar: com(acoes.continuar), repetir: com(acoes.repetir), estaleiro: com(acoes.estaleiro) });
      sequencia.comecar();
    },
    fechar,
  };
}
