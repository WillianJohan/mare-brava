// As telas do multiplayer: a sala de espera, os erros de ligação, o menu que não para o mar e o fim do duelo.
import { moduloPorId } from '../../nucleo/dados/modulos.js';
import { NAVIOS, navioPorId } from '../../nucleo/dados/navios.js';
import { corDe, ehCoop } from '../cena/foco.js';
import { resumoDaCarga } from './carga.js';
import { el, relogio } from './comum.js';
import { caveira } from './pirata.js';
import { arrastarTroca, criarVitrine, vizinho } from './vitrine.js';

const ERROS = {
  'sala-nao-existe': ['Essa sala não existe', 'Confira o código ou peça um link novo.'],
  'sem-internet': ['Sem internet', 'Sem rede não há mar. Confira o Wi-Fi ou o sinal.'],
  'sem-caminho': ['Os aparelhos não se acharam', 'Tentem os dois no mesmo Wi-Fi, ou troquem de rede.'],
  cheia: ['Sala cheia', 'O convés já está lotado de capitães.'],
  sumiu: ['O capitão da sala sumiu', 'A ligação com ele caiu e não voltou.'],
  anfitriao: ['O capitão da sala sumiu', 'Quem abriu a sala fechou o jogo. Peça um link novo.'],
  'em-partida': ['Essa partida já zarpou', 'Você entra na próxima: o jogo fica tentando.'],
  tirado: ['Você saiu da sala', 'O capitão tirou você da tripulação.'],
};

const linkDe = (codigo) => `${location.origin}${location.pathname}?sala=${codigo}`;

export function criarTelasDeSala({ acoes, abrir, botao, botaoSom, atual }) {
  const titulo = (texto) => el('h2', {}, texto);

  function campoCodigo() {
    const campo = el('input', { name: 'codigo', maxlength: 12, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', enterkeyhint: 'go', 'aria-label': 'Código da sala' });
    const form = el('form', { class: 'codigo-form', hidden: true }, campo, el('button', { class: 'secundario' }, 'Entrar'));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const codigo = campo.value.replace(/[^0-9a-z-]/gi, '').toUpperCase();
      if (codigo) acoes.entrarPorCodigo(codigo); else campo.focus();
    });
    const abre = botao('secundario', '⌨️ Tenho um código', () => { form.hidden = false; abre.hidden = true; campo.focus(); });
    return el('div', { class: 'tenho-codigo' }, abre, form);
  }

  // `demora` é o motivo pelo qual o jogo está insistindo
  function esperando(codigo, demora = '') {
    const zarpou = demora === 'em-partida';
    abrir('sala', el('div', { class: 'tela pergaminho sala' },
      caveira('caveira brasao'),
      titulo(zarpou ? ERROS[demora][0] : codigo ? 'Procurando a sala…' : 'Abrindo a sala…'),
      codigo ? el('p', { class: 'codigo' }, codigo) : null,
      demora && el('p', { class: 'fala' }, zarpou ? ERROS[demora][1] : 'Esperando o capitão da sala voltar para o jogo. Você entra sozinho assim que ele voltar.'),
      el('div', { class: 'acoes' }, botao('secundario', '‹ Voltar', () => acoes.sairDaSala()))));
  }

  function voltando() {
    abrir('sala', el('div', { class: 'tela pergaminho sala' },
      caveira('caveira brasao'), titulo('Voltando ao mar…'),
      el('p', { class: 'fala' }, 'A ligação caiu. Seu navio espera por você.'),
      el('div', { class: 'acoes' }, botao('secundario', '‹ Desistir', () => acoes.sairDaSala()))));
  }

  // montada uma vez por sala; depois só o que muda é trocado, para o campo não perder o foco
  let montada = null; // { no, sessao, lista, estado, ficha, vista, zarpar, marcar, prontos }
  function montar(s) {
    const link = linkDe(s.codigo);
    const coop = s.modo === 'coop';
    const lista = el('ul', { class: 'capitaes' });
    const estado = el('p', { class: 'espera', role: 'status' });
    const zarpar = s.anfitriao ? botao('principal', '⚓ Zarpar!', () => s.comecar()) : null;
    const mandar = botao(s.anfitriao ? 'principal mandar' : 'secundario mandar', '📤 Mandar o link', async () => {
      try {
        if (navigator.share) await navigator.share({ title: 'Maré Brava', text: coop ? 'Vem navegar comigo!' : 'Vem me enfrentar no mar!', url: link });
        else { await navigator.clipboard.writeText(link); mandar.textContent = '✔ Link copiado'; }
      } catch (erro) {
        if (erro.name === 'AbortError') return;
        // sem área de transferência: deixa o link marcado para copiar à mão
        endereco.hidden = false;
        getSelection().selectAllChildren(endereco);
        mandar.textContent = 'Copie o link marcado';
      }
    });
    const endereco = el('p', { class: 'link', hidden: true }, link);
    const meu = () => s.jogadores.find((j) => j.id === s.eu);
    const trocar = (passo) => acoes.navioNaSala(vizinho(meu()?.navio, passo));
    const ficha = criarVitrine({ mudar: trocar, armar: (arma) => acoes.armar(meu().navio, arma) });
    const marcar = s.anfitriao ? null : botao('principal marcar', '', () => acoes.marcar(!meu()?.aposto));
    const no = el('div', { class: 'tela-porto' },
      el('div', { class: 'vista' },
        el('div', { class: 'placa-sala' }, el('b', {}, coop ? '🤝 Coop' : '⚔️ Versus'), el('span', {}, 'Sala ', el('b', { class: 'codigo-curto' }, s.codigo))),
        botao('ola voltar', '‹ Voltar', () => acoes.sairDaSala()), botaoSom('redondo som')),
      el('div', { class: 'quadro' }, ficha.no, lista, estado, endereco,
        el('div', { class: 'acoes-sala' }, mandar, zarpar, marcar),
        el('p', { class: 'suave dica' }, s.anfitriao ? 'Mandou o link? Volte para cá: o mar roda no seu aparelho' : 'Deixe o jogo aberto até zarpar'),
        s.anfitriao && campoCodigo()));
    arrastarTroca(no, trocar);
    return { no, sessao: s, lista, estado, ficha, vista: '', zarpar, marcar, prontos: false };
  }

  let confirmar = 0; // convidado que o ✕ está esperando o segundo toque
  function sala(s) {
    const nova = montada?.sessao !== s || !montada.no.isConnected;
    if (nova) { montada = montar(s); confirmar = 0; }
    const { no, lista, estado, ficha, zarpar, marcar } = montada;
    lista.replaceChildren(...s.jogadores.map((j) => {
      const n = navioPorId(j.navio);
      const bola = el('i', { 'aria-hidden': 'true' });
      bola.style.background = corDe(j.id);
      const fora = j.pronto === false;
      let tirar = null;
      if (s.anfitriao && j.id !== s.eu) {
        const certeza = confirmar === j.id;
        tirar = el('button', { type: 'button', class: `tirar${certeza ? ' certeza' : ''}`, 'aria-label': `Tirar ${j.nome} da sala`, ao: () => {
          if (certeza) { confirmar = 0; s.tirar(j.id); return; }
          confirmar = j.id;
          sala(s);
        } }, certeza ? 'Tirar?' : '✕');
      }
      return el('li', fora ? { class: 'fora' } : {}, bola, el('b', {}, `${j.nome}${j.id === s.eu ? ' (você)' : ''}`), el('span', {}, fora ? 'saiu um instante' : `${n.icone} ${n.nome} ${moduloPorId(j.arma).icone}`), j.aposto && !fora && el('em', {}, '✔ Pronto'), tirar);
    }));
    const meu = s.jogadores.find((j) => j.id === s.eu) ?? { navio: NAVIOS[0].id };
    const vista = `${meu.navio} ${meu.arma}`;
    if (montada.vista !== vista) { montada.vista = vista; ficha.mostrar(meu.navio, meu.arma); }
    const sozinho = s.jogadores.length < 2;
    const chefe = s.jogadores.find((j) => j.id === 1)?.nome ?? '';
    const sumido = s.jogadores.find((j) => j.pronto === false);
    // o capitão da sala não marca: o Zarpar é dele, e ele pode ir antes de todos estarem prontos
    const outros = s.jogadores.filter((j) => j.id !== 1);
    const marcados = outros.filter((j) => j.aposto).length;
    const prontos = !sozinho && !sumido && marcados === outros.length;
    if (s.anfitriao) estado.textContent = sozinho ? 'Esperando seu amigo…' : sumido ? '' : prontos ? '✅ Todos prontos! Pode zarpar' : `Prontos: ${marcados} de ${outros.length}`;
    else estado.textContent = s.parada ? `O capitão ${chefe} saiu um instante…` : `Esperando o capitão ${chefe} zarpar`;
    if (s.anfitriao && prontos && !montada.prontos) acoes.todosProntos();
    montada.prontos = prontos;
    if (marcar) {
      marcar.textContent = meu.aposto ? '✔ Pronto!' : 'Estou pronto';
      marcar.setAttribute('aria-pressed', String(!!meu.aposto));
    }
    if (zarpar) {
      zarpar.classList.toggle('chama', prontos);
      zarpar.disabled = sozinho || !!sumido;
      zarpar.textContent = sumido ? `Esperando ${sumido.nome} voltar` : '⚓ Zarpar!';
    }
    if (nova) abrir('sala', no);
  }

  function erro(motivo, denovo) {
    const [nome, texto] = ERROS[motivo] ?? ['A ligação falhou', 'O mar embaralhou os sinais. Tente outra vez.'];
    abrir('sala', el('div', { class: 'tela pergaminho sala' },
      caveira('caveira brasao'), titulo(nome), el('p', { class: 'fala' }, texto),
      el('div', { class: 'acoes' }, motivo !== 'tirado' && botao('principal', '🔄 Tentar de novo', denovo), botao('secundario', 'Voltar ao porto', () => acoes.sairDaSala())),
      campoCodigo()));
  }

  function menu(mundo) {
    let certeza = false;
    const sair = botao('secundario', '🏳️ Abandonar', () => {
      if (certeza) return acoes.sairDaSala();
      certeza = true;
      sair.textContent = 'Toque de novo para abandonar';
      sair.classList.add('perigo');
    });
    abrir('menu', el('div', { class: 'tela pergaminho' },
      titulo('Mar aberto'), el('p', { class: 'suave' }, 'Aqui o mar não para, capitão!'), resumoDaCarga(mundo.jogador),
      el('div', { class: 'acoes' }, botao('principal', '▶ Voltar à briga', () => acoes.continuar()),
        botaoSom('secundario', (ligado) => (ligado ? '🔊 Som ligado' : '🔇 Som desligado')), sair)));
  }

  // o que fica embaixo do placar: recomeçar (só o anfitrião) e ir embora
  function depois(mundo, anfitriao, capitaoSaiu, denovo) {
    const chefe = mundo.jogadores.find((j) => j.id === 1)?.nome ?? '';
    const revanche = capitaoSaiu ? el('p', { class: 'fala' }, 'O capitão da sala foi embora.')
      : anfitriao ? botao('principal', denovo, () => acoes.revanche())
        : botao('principal', `Esperando o capitão ${chefe}…`, () => {}, { disabled: true });
    return el('div', { class: 'acoes' }, revanche, botao('secundario', 'Voltar ao porto', () => acoes.sairDaSala()));
  }

  function placar(mundo, colunas, lista, celulas, coroado = 0) {
    return el('table', { class: 'placar-final' },
      el('thead', {}, el('tr', {}, ['Capitão', ...colunas].map((t) => el('th', {}, t)))),
      el('tbody', {}, lista.map((j) => {
        const bola = el('i', { 'aria-hidden': 'true' });
        bola.style.background = corDe(j.id);
        return el('tr', j.id === mundo.jogador.id ? { class: 'eu' } : {},
          el('th', {}, bola, `${j.id === coroado ? '👑 ' : ''}${j.nome}`), celulas(j).map((v) => el('td', {}, v)));
      })));
  }

  function fimCoop(mundo, anfitriao, capitaoSaiu) {
    const venceu = mundo.resultado === 'vitoria';
    // no convidado, o dano dos outros pode não ter vindo no retrato
    const dano = (j) => (j.danoCausado || anfitriao || j.id === mundo.jogador.id ? Math.round(j.danoCausado).toLocaleString('pt-BR') : '—');
    abrir('fim', el('div', { class: `tela pergaminho fim-duelo ${venceu ? 'vitoria' : 'naufragio'}` },
      venceu ? el('div', { class: 'brasao' }, '👑') : caveira('caveira brasao'),
      titulo(venceu ? 'Reis dos Sete Mares!' : 'Todos ao fundo!'),
      el('p', { class: 'fala' }, `${venceu ? 'Vitória do time em' : 'O time aguentou'} ${relogio(mundo.tempo)}`),
      placar(mundo, ['Nível', 'Abates', 'Dano'], mundo.jogadores, (j) => [j.nivel, j.abates, dano(j)]),
      depois(mundo, anfitriao, capitaoSaiu, '⚓ Jogar de novo')));
  }

  function fimDuelo(mundo, anfitriao, capitaoSaiu) {
    if (ehCoop(mundo)) return fimCoop(mundo, anfitriao, capitaoSaiu);
    const vencedor = mundo.duelo.vencedor;
    const venci = vencedor === mundo.jogador.id;
    const ordem = [...mundo.jogadores].sort((a, b) => (b.id === vencedor) - (a.id === vencedor) || b.afundou - a.afundou || b.vidas - a.vidas);
    const tabela = placar(mundo, ['Afundou', 'Nível', 'Vidas', 'Abates'], ordem, (j) => [j.afundou, j.nivel, j.saiu ? '🏳️' : Math.max(0, j.vidas), j.abates], vencedor);
    abrir('fim', el('div', { class: `tela pergaminho fim-duelo ${venci ? 'vitoria' : 'naufragio'}` },
      venci ? el('div', { class: 'brasao' }, '👑') : caveira('caveira brasao'),
      titulo(venci ? 'Vitória!' : vencedor ? 'Derrota' : 'Empate'),
      el('p', { class: 'fala' }, venci ? 'O mar é seu, capitão!' : vencedor ? `${mundo.jogadores.find((j) => j.id === vencedor)?.nome} ficou com o mar.` : 'Ninguém sobrou para contar.'),
      tabela,
      depois(mundo, anfitriao, capitaoSaiu, '⚔️ Revanche')));
  }

  return { esperando, voltando, sala, erro, menu, fimDuelo, aberta: () => atual() === 'sala' };
}
