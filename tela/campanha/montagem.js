// Antes da fase: o barco visto de cima com uma arma por vaga, as passivas ao lado e o "Zarpar".
import { fasePorId, mundoDaFase } from '../../nucleo/campanha/fases.js';
import { cabeNaVaga, vagasDe } from '../../nucleo/campanha/progresso.js';
import { barcoDoNivel } from '../../nucleo/dados/barcos.js';
import { FURIAS } from '../../nucleo/dados/furias.js';
import { moduloPorId } from '../../nucleo/dados/modulos.js';
import { navioPorId } from '../../nucleo/dados/navios.js';
import { casco } from '../interface/casco.js';
import { el } from '../interface/comum.js';
import { moeda } from './estaleiro.js';
import { VAGA, missoesDaFase, ondeAbre, passivaDe, temCompra, textoDoObjetivo, trocarArma } from './textos.js';

const PASSIVAS = [['tripulacao', 'Tripulação', '🧑‍✈️'], ['reliquia', 'Relíquia', '🏺'], ['furia', 'Fúria', '🌪️']];
const bolinhas = (n, maximo) => el('span', { class: 'bolinhas', role: 'img', 'aria-label': `nível ${n} de ${maximo}` }, Array.from({ length: maximo }, (_, k) => el('i', k < n ? { class: 'cheia' } : {})));

export function criarMontagem({ ler, montar, entrar, voltar, abrirEstaleiro, colega }) {
  const no = el('div', { class: 'montagem', hidden: true, role: 'dialog', 'aria-label': 'Preparar o barco' });
  let fase = '';
  let escolhendo = null; // { vaga } ou { passiva }
  let esperando = false; // já toquei em Zarpar e o colega ainda arruma

  function aplicar(montagem) {
    montar(montagem);
    escolhendo = null;
    esperando = false;
    desenhar();
  }
  const escolher = (o) => { escolhendo = o; desenhar(); };

  function nomeDaPassiva(campo, id) {
    if (campo === 'furia') return { icone: FURIAS[id].icone, nome: FURIAS[id].nome, texto: FURIAS[id].texto };
    const d = passivaDe(campo, id);
    const nivel = ler()[campo === 'tripulacao' ? 'tripulacao' : 'reliquias'][id];
    return { icone: d.icone, nome: d.nome, texto: d.t[nivel - 1], nivel };
  }
  const disponiveis = (s, campo) => (campo === 'furia' ? s.furias : Object.keys(campo === 'tripulacao' ? s.tripulacao : s.reliquias));

  function barco(s, maxAltura, maxLargura) {
    const b = barcoDoNivel(s.barco);
    const razao = 0.42 + (b.largura / b.comprimento) * 0.45;
    // mais gordo que o barco de verdade quando preciso: com seis vagas de dedo, as dos lados não podem cobrir as do meio
    const altura = Math.round(Math.min(maxAltura, Math.max(226, maxLargura / razao)));
    const largura = Math.round(Math.min(maxLargura, Math.max(190, altura * razao)));
    return casco({ largura, altura, bolinha: 52, cor: b.cor, vagas: vagasDe(s) }, (v) => {
      const id = s.montagem.modulos[v.id];
      const m = id && moduloPorId(id);
      const tem = cabeNaVaga(s, v).some((i) => !Object.values(s.montagem.modulos).includes(i));
      return el('button', {
        type: 'button', class: m ? 'ja' : `depois${tem ? ' convite' : ''}`, 'data-vaga': v.id,
        'aria-label': `${VAGA[v.id]}: ${m ? m.nome : 'vazia'}`, ao: () => escolher({ vaga: v.id }),
      }, m ? m.icone : '+', m && el('small', {}, s.modulos[id]));
    });
  }

  function passivas(s) {
    const b = barcoDoNivel(s.barco);
    return el('div', { class: 'passivas' }, PASSIVAS.map(([campo, rotulo, icone]) => {
      if (!b.passivos[campo]) {
        return el('button', { type: 'button', class: 'passiva fechada', disabled: true }, el('span', {}, '🔒'), el('small', {}, rotulo), el('b', {}, ondeAbre(campo)));
      }
      const id = s.montagem[campo];
      const d = id && nomeDaPassiva(campo, id);
      return el('button', {
        type: 'button', class: `passiva${d ? '' : disponiveis(s, campo).length ? ' convite' : ' vazia'}`, 'data-passiva': campo,
        'aria-label': `${rotulo}: ${d ? d.nome : 'vazia'}`, ao: () => escolher({ passiva: campo }),
      }, el('span', {}, d ? d.icone : icone), el('small', {}, rotulo), el('b', {}, d ? d.nome : disponiveis(s, campo).length ? 'Escolha' : 'Nenhuma'));
    }));
  }

  // a folha que sobe com o que cabe na vaga tocada
  function folha(s) {
    let titulo;
    let opcoes;
    let vazio;
    if (escolhendo.vaga) {
      const vaga = vagasDe(s).find((v) => v.id === escolhendo.vaga);
      titulo = `Arma: ${VAGA[vaga.id]}`;
      vazio = 'Nenhuma arma sua cabe aqui ainda.';
      opcoes = cabeNaVaga(s, vaga).map((id) => {
        const m = moduloPorId(id);
        const em = Object.keys(s.montagem.modulos).find((v) => s.montagem.modulos[v] === id);
        return { id, icone: m.icone, nome: m.nome, texto: em && em !== vaga.id ? `Agora em: ${VAGA[em]}. Toque para trocar de lugar.` : m.texto, nivel: s.modulos[id], maximo: 4, atual: em === vaga.id, ao: () => aplicar(trocarArma(s.montagem, vaga.id, id)) };
      });
    } else {
      const campo = escolhendo.passiva;
      titulo = PASSIVAS.find((p) => p[0] === campo)[1];
      vazio = campo === 'furia' ? 'Vença um guardião de mundo para ganhar a Fúria dele.' : 'Você ainda não tem. Passe no estaleiro.';
      opcoes = disponiveis(s, campo).map((id) => ({ id, ...nomeDaPassiva(campo, id), maximo: 3, atual: s.montagem[campo] === id, ao: () => aplicar({ ...s.montagem, [campo]: id }) }));
    }
    const fechar = () => escolher(null);
    return el('div', { class: 'veu', ao: (e) => { if (e.target.classList.contains('veu')) fechar(); } },
      el('section', { class: 'folha' },
        el('header', {}, el('h2', {}, titulo), el('button', { type: 'button', class: 'redondo', 'aria-label': 'Voltar ao barco', ao: fechar }, '✕')),
        el('div', { class: 'lista' },
          opcoes.map((o) => el('button', { type: 'button', class: 'opcao', 'data-id': o.id, 'aria-pressed': String(o.atual), ao: o.ao },
            el('span', { class: 'figura' }, o.icone),
            el('span', { class: 'corpo' }, el('b', {}, o.nome), o.nivel && bolinhas(o.nivel, o.maximo), el('span', {}, o.texto)))),
          !opcoes.length && el('p', { class: 'nada' }, vazio),
          !opcoes.length && escolhendo.passiva !== 'furia' && el('button', { type: 'button', class: 'secundario', ao: () => { escolhendo = null; abrirEstaleiro(); } }, 'Ir ao estaleiro'))));
  }

  function desenhar() {
    const s = ler();
    const f = fasePorId(fase);
    const mundo = mundoDaFase(fase);
    const b = barcoDoNivel(s.barco);
    const outro = colega();
    if (!outro) esperando = false;
    const rolagem = no.querySelector('.folha .lista')?.scrollTop ?? 0;
    // o casco ocupa o que sobra de altura; deitado, a tela é dividida em duas colunas
    const deitado = innerWidth > innerHeight;
    const altura = Math.max(226, Math.min(400, deitado ? innerHeight - 40 : innerHeight - (outro ? 430 : 386)));
    const largura = (deitado ? innerWidth / 2 : innerWidth) - 154; // passivas, folga e margens
    const premios = f.missoes.map(([, , parte]) => Math.round(f.premio * parte));
    no.replaceChildren(
      el('header', {},
        el('button', { type: 'button', class: 'redondo voltar', 'aria-label': 'Voltar ao mapa', ao: () => { escolhendo = null; esperando = false; no.hidden = true; voltar(); } }, '‹'),
        el('div', {}, el('small', {}, `${mundo.icone} ${f.id} · ${mundo.nome}`), el('h2', {}, f.nome)),
        el('button', { type: 'button', class: 'redondo estaleiro-atalho', 'aria-label': 'Abrir o estaleiro', ao: () => { escolhendo = null; abrirEstaleiro(); } },
          '🔨', temCompra(s) && el('i', { class: 'marca' }))),
      el('div', { class: 'objetivo' },
        el('p', {}, el('b', {}, textoDoObjetivo(f.objetivo))),
        el('ul', {}, missoesDaFase(s, fase).map((m, k) => el('li', m.feita ? { class: 'feita' } : {},
          el('i', {}, m.feita ? '★' : '☆'), el('span', {}, m.texto), el('em', {}, moeda(), `+${premios[k]}`))))),
      el('div', { class: 'convés' },
        el('p', { class: 'nome-barco' }, b.nome),
        el('div', { class: 'arrumar' }, barco(s, altura, largura), passivas(s))),
      el('div', { class: 'pe' },
        outro && el('p', { class: `colega${outro.pronto ? ' pronto' : ''}` },
          el('span', {}, navioPorId(outro.navio)?.icone ?? '⛵'), el('b', {}, outro.nome), el('em', {}, outro.pronto ? '✓ pronto' : 'arrumando o barco…')),
        el('button', { type: 'button', class: `principal zarpar${esperando ? ' esperando' : ''}`, ao: () => { esperando = !!outro && !outro.pronto; desenhar(); entrar(); } },
          esperando ? `Esperando ${outro.nome}…` : 'Zarpar ⛵')),
      ...(escolhendo ? [folha(s)] : []));
    const lista = no.querySelector('.folha .lista');
    if (lista) lista.scrollTop = rolagem;
  }

  addEventListener('resize', () => { if (!no.hidden) desenhar(); });
  return {
    no,
    mostrar(id) {
      fase = id;
      escolhendo = null;
      esperando = false;
      no.hidden = false;
      desenhar();
    },
    atualizar() { if (!no.hidden) desenhar(); },
  };
}
