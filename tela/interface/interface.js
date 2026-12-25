// Telas que param o jogo (porto, cartas, pausa e fim) e a ligação com o painel da partida.
import { TITULO } from '../../nucleo/config.js';
import { INIMIGOS } from '../../nucleo/dados/inimigos.js';
import { moduloPorId } from '../../nucleo/dados/modulos.js';
import { navioPorId } from '../../nucleo/dados/navios.js';
import { casco } from './casco.js';
import { descreverModulo, el, fichas, moduloEvolui, relogio } from './comum.js';
import { criarPainel } from './painel.js';
import { criarTelasDeSala } from './sala.js';
import { caveira, falaDoAlgoz, mapa } from './pirata.js';
import { arrastarTroca, criarVitrine, vizinho } from './vitrine.js';

const PRAZO = 7; // segundos para a carta no duelo (nucleo/progresso.js)
const TRAVA = 350; // ms sem aceitar toque depois de abrir: o dedo que pilotava não escolhe carta sem querer
const MODOS = [['solo', '🧭 Solo', 'Você contra o mar'], ['coop', '🤝 Coop', 'Com amigos, contra o mar'], ['versus', '⚔️ Versus', 'Um contra o outro']];

export function criarInterface(acoes) {
  const raiz = document.getElementById('telas');
  const painel = criarPainel(acoes);
  let atual = null; // porto | escolha | pausa | menu | sala | fim
  let barraPrazo = null;
  let escudo = null;
  let abertaEm = 0;
  let teclar = () => {};

  const livre = () => performance.now() - abertaEm >= TRAVA;
  function abrir(nome, ...filhos) {
    atual = nome;
    barraPrazo = escudo = null;
    abertaEm = performance.now();
    // na sala o navio também fica à mostra em cima, como no porto
    const vitrineDaSala = nome === 'sala' && filhos[0].classList.contains('tela-porto');
    document.body.classList.toggle('porto', nome === 'porto' || vitrineDaSala);
    document.body.classList.toggle('na-sala', vitrineDaSala);
    raiz.className = vitrineDaSala ? 'porto' : nome;
    raiz.replaceChildren(...filhos);
    raiz.scrollTop = 0;
  }
  const botao = (classe, texto, ao, extra = {}) => el('button', { type: 'button', class: classe, ao: () => { if (livre()) ao(); }, ...extra }, texto);

  function botaoSom(classe, escrever = (ligado) => (ligado ? '🔊' : '🔇')) {
    const b = el('button', { type: 'button', class: classe, 'aria-label': 'Ligar ou desligar o som' }, escrever(acoes.som.ligado()));
    b.addEventListener('click', () => { acoes.som.alternar(); b.textContent = escrever(acoes.som.ligado()); painel.somMudou(); });
    return b;
  }

  const corda = () => el('div', { class: 'corda', 'aria-hidden': 'true' });

  // ---------- nome ----------
  function batismo(atualNome) {
    painel.mostrar(false);
    const campo = el('input', { name: 'nome', maxlength: 20, required: true, autocomplete: 'nickname', autocapitalize: 'words', enterkeyhint: 'go', value: atualNome });
    const form = el('form', { class: 'tela', id: 'entrada' },
      el('img', { src: 'icone.svg', alt: '', width: 112, height: 112 }), el('h1', { class: 'titulo' }, TITULO), el('p', { class: 'suave' }, 'Como te chamam nos sete mares?'),
      el('label', {}, 'Seu nome', campo), el('button', { class: 'principal' }, 'Subir a bordo'));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const nome = campo.value.replace(/\p{C}/gu, '').trim().slice(0, 20);
      if (nome) acoes.batizar(nome); else campo.focus();
    });
    teclar = () => {}; // aqui o teclado é só para escrever
    abrir('batismo', form);
  }

  // ---------- porto ----------
  function porto({ nome, navio, armaDe, recordes, modo }) {
    painel.mostrar(false);
    navio = navioPorId(navio)?.id ?? vizinho('', 0);
    const ficha = criarVitrine({ mudar: (passo) => mudar(passo), armar: (arma) => { acoes.armar(navio, arma); desenhar(); } });
    const desenhar = () => {
      const r = recordes[navio];
      ficha.mostrar(navio, armaDe(navio), r && el('p', { class: 'recorde' }, r.venceu ? `🏆 Venceu em ${relogio(r.tempo)} · ${r.abates} abates` : `🗺️ Recorde: ${relogio(r.tempo)} · ${r.abates} abates`));
    };
    const mudar = (passo) => {
      navio = vizinho(navio, passo);
      desenhar();
      acoes.verNavio(navio);
    };
    const dicaModo = el('p', { class: 'dica-modo', role: 'status' });
    const modos = el('div', { class: 'modos' }, MODOS.map(([id, rotulo]) => el('button', { type: 'button', 'data-modo': id, ao: () => marcar(id) }, rotulo)));
    const marcar = (id) => {
      modo = MODOS.some(([m]) => m === id) ? id : 'solo';
      for (const b of modos.children) b.setAttribute('aria-pressed', b.dataset.modo === modo);
      dicaModo.textContent = MODOS.find(([m]) => m === modo)[2];
      acoes.escolherModo(modo);
    };
    marcar(modo);
    const zarpar = () => (modo === 'solo' ? acoes.jogar(navio) : acoes.duelar(modo));
    const vista = el('div', { class: 'vista' }, botaoSom('redondo som'), nome ? el('button', { type: 'button', class: 'ola', 'aria-label': 'Trocar o nome', ao: () => batismo(nome) }, `🏴‍☠️ Capitão ${nome} ✎`) : null);
    const tela = el('div', { class: 'tela-porto' }, vista,
      el('div', { class: 'quadro' }, el('div', { class: 'bandeira' }, caveira()), el('h1', { class: 'titulo' }, TITULO), corda(), ficha.no, el('div', { class: 'escolha-modo' }, modos, dicaModo), el('button', { type: 'button', class: 'principal', id: 'jogar', ao: zarpar }, '⚓ Zarpar')));
    arrastarTroca(tela, mudar);
    desenhar();
    abrir('porto', tela);
    teclar = (e) => {
      if (e.code === 'ArrowLeft') mudar(-1);
      else if (e.code === 'ArrowRight') mudar(1);
      else if (e.code === 'Enter' && e.target === document.body) zarpar();
    };
  }

  // ---------- cartas ----------
  // a carta aberta não para o mar: a barrinha do prazo e, enquanto dura, o escudo
  function linhaDoPrazo(mundo) {
    if (!mundo.duelo) return { no: null, cheio: null, guarda: null };
    const cheio = el('i');
    const guarda = el('span', { class: 'escudo', role: 'img', 'aria-label': 'Protegido' }, '🛡️');
    guarda.hidden = !(mundo.jogador.protegido > 0);
    return { no: el('div', { class: 'linha-prazo' }, guarda, el('div', { class: 'barra prazo', 'aria-label': 'Tempo para escolher' }, cheio)), cheio, guarda };
  }
  function dica(o, j) {
    if (o.tipo === 'modulo-novo' || o.tipo === 'modulo-nivel') {
      const p = moduloEvolui(o.id);
      return p && `${j.passivos[p.id] ? '✔ ' : ''}Evolui com ${p.icone} ${p.nome}`;
    }
    if (o.tipo !== 'passivo') return null;
    const armas = j.encaixes.filter((e) => e.modulo && !e.modulo.evoluido && moduloEvolui(e.modulo.id)?.id === o.id).map((e) => moduloPorId(e.modulo.id));
    return armas.length ? `Evolui ${armas.map((m) => `${m.icone} ${m.nome}`).join(' e ')}` : null;
  }

  function escolha(mundo) {
    const j = mundo.jogador;
    const bau = mundo.origemOpcoes === 'bau';
    const tocar = (i) => {
      const o = mundo.opcoes[i];
      if (!o) return;
      if (o.tipo === 'modulo-novo' && o.encaixes.length > 1) lugar(mundo, i);
      else acoes.escolher(i);
    };
    const cartas = mundo.opcoes.map((o, i) => {
      const tipo = o.tipo === 'evolucao' ? 'evolucao' : o.tipo === 'passivo' || o.tipo === 'reparo' ? 'navio' : moduloPorId(o.id).encaixe;
      const selo = o.tipo === 'evolucao' ? '★ MÁXIMO' : o.tipo === 'reparo' ? '' : o.nivel === 1 ? 'NOVO' : `nível ${o.nivel}`;
      const extra = dica(o, j);
      return botao(`carta tipo-${tipo}`, [
        el('span', { class: 'figura' }, o.icone),
        el('span', { class: 'corpo' },
          el('span', { class: 'etiquetas' }, el('em', {}, o.rotulo), selo && el('em', { class: o.nivel === 1 ? 'novo' : 'nivel' }, selo)),
          el('b', {}, o.nome),
          el('span', {}, o.texto),
          o.troca && el('small', { class: 'aviso-troca' }, '⇄ Sem vaga: troca uma arma'),
          extra && el('small', {}, extra)),
      ], () => tocar(i));
    });
    const trocar = botao('secundario', `🔄 Trocar cartas (${mundo.trocas})`, () => acoes.trocar(), { disabled: mundo.trocas <= 0 });
    const prazo = linhaDoPrazo(mundo);
    abrir('escolha', el('div', { class: `tela larga${bau ? ' do-bau' : ''}${mundo.duelo ? ' no-mar' : ''}` },
      el('header', {}, el('h2', {}, bau ? '🎁 Baú do tesouro!' : `🏴‍☠️ Nível ${mundo.nivel}!`), el('p', {}, bau ? 'Saque o que quiser levar, capitão' : 'Escolha seu saque, capitão')),
      prazo.no,
      el('div', { class: 'cartas' }, cartas), trocar));
    ({ cheio: barraPrazo, guarda: escudo } = prazo);
    teclar = (e) => {
      const n = ['1', '2', '3'].indexOf(e.key);
      if (n >= 0 && livre()) tocar(n);
    };
  }

  // segundo passo: em qual encaixe vai a arma nova
  function lugar(mundo, indice) {
    const o = mundo.opcoes[indice];
    const j = mundo.jogador;
    const n = navioPorId(j.navio);
    const posicoes = n.estagios.flat();
    const vagas = j.encaixes.map((e) => ({ ...posicoes.find((p) => p.id === e.id), modulo: e.modulo }));
    const altura = Math.round(Math.max(230, Math.min(360, innerHeight - (innerHeight < 500 ? 40 : 330))));
    const desenho = casco({ largura: Math.round(Math.min(230, altura * 0.66)), altura, bolinha: altura < 300 ? 46 : 54, cor: n.cor, vagas }, (v) => {
      const pode = o.encaixes.includes(v.id);
      const m = v.modulo && descreverModulo(v.modulo);
      const filhos = [m ? m.icone : pode ? '+' : '', v.modulo && el('small', {}, v.modulo.evoluido ? '★' : v.modulo.nivel)];
      return pode
        ? botao('alvo', filhos, () => acoes.escolher(indice, v.id), { 'aria-label': `${v.id}: ${m ? `trocar ${m.nome}` : 'vazio'}` })
        : el('span', { class: m ? 'ja' : 'depois' }, filhos);
    });
    const ocupados = o.troca ? j.encaixes.filter((e) => o.encaixes.includes(e.id) && e.modulo) : [];
    const voltar = () => escolha(mundo);
    const prazo = linhaDoPrazo(mundo);
    abrir('escolha', el('div', { class: 'tela lugar' },
      el('header', {}, el('h2', {}, `${o.icone} ${o.nome}`), el('p', {}, o.troca ? 'Toque no encaixe que vai ser trocado' : 'Toque onde instalar'), prazo.no),
      el('div', { class: 'conves' }, el('span', { class: 'rumo' }, '▲ proa'), desenho),
      el('div', { class: 'resto' },
        o.troca && el('p', { class: 'alerta' }, '⚠ A arma que sair perde todos os níveis: ', ocupados.map((e) => `${descreverModulo(e.modulo).icone} ${descreverModulo(e.modulo).nome} (nível ${e.modulo.nivel})`).join(', ')),
        botao('secundario', '‹ Voltar às cartas', voltar))));
    ({ cheio: barraPrazo, guarda: escudo } = prazo);
    teclar = (e) => { if (e.code === 'Escape') voltar(); };
  }

  // ---------- pausa e fim ----------
  function armas(j) {
    const lista = j.encaixes.filter((e) => e.modulo).map(({ tipo, modulo: m }) => {
      const d = descreverModulo(m);
      return el('li', { class: `tipo-${tipo}${m.evoluido ? ' evoluida' : ''}` }, el('span', { class: 'figura' }, d.icone), el('b', {}, d.nome), el('small', {}, m.evoluido ? '★' : `nível ${m.nivel}`));
    });
    return el('ul', { class: 'armas' }, lista);
  }
  const numeros = (lista) => el('div', { class: 'numeros' }, lista.map(([valor, rotulo]) => el('div', {}, el('b', {}, valor), rotulo)));

  function pausa(mundo) {
    const j = mundo.jogador;
    const n = navioPorId(j.navio);
    let certeza = false;
    const sair = botao('secundario', '⚓ Sair para o porto', () => {
      if (certeza) return acoes.sair();
      certeza = true;
      sair.textContent = 'Toque de novo para abandonar';
      sair.classList.add('perigo');
    });
    abrir('pausa', el('div', { class: 'tela pergaminho' },
      caveira('caveira brasao'),
      el('h2', {}, 'Âncora ao mar'),
      el('p', { class: 'suave' }, `${n.icone} ${n.nome} · nível ${mundo.nivel} · ${relogio(mundo.tempo)} · 💀 ${mundo.abates}`),
      corda(), armas(j), fichas(j),
      el('div', { class: 'acoes' }, botao('principal', '▶ Continuar', () => acoes.continuar()), sair,
        botaoSom('secundario', (ligado) => (ligado ? '🔊 Som ligado' : '🔇 Som desligado')))));
    teclar = (e) => { if (e.code === 'Escape' || e.code === 'KeyP') acoes.continuar(); };
  }

  function fim(mundo, novoRecorde) {
    const j = mundo.jogador;
    const algoz = mundo.algoz;
    const [icone, titulo, texto] = {
      vitoria: ['👑', 'Rei dos Sete Mares!', `O ${INIMIGOS[mundo.roteiro.viagem?.chefes.at(-1).tipo]?.nome} foi ao fundo. Rum para toda a tripulação!`],
      minas: ['💥', 'BUM! Minas!', 'Nem pirata teimoso atravessa o anel de minas. Quando a tela avisar, dê meia-volta.'],
      naufragio: [null, 'Naufrágio!', falaDoAlgoz(algoz, INIMIGOS[algoz]?.nome)],
    }[mundo.resultado] ?? [null, 'Fim de jogo', ''];
    painel.mostrar(false);
    abrir('fim', el('div', { class: `tela pergaminho ${mundo.resultado}` },
      icone ? el('div', { class: 'brasao' }, icone) : caveira('caveira brasao'),
      el('h2', {}, titulo),
      el('p', { class: 'fala' }, texto),
      mapa(),
      novoRecorde && el('p', { class: 'fita' }, '⭐ Novo recorde!'),
      numeros([[relogio(mundo.tempo), 'tempo'], [mundo.nivel, 'nível'], [mundo.abates, 'abates'], [Math.round(mundo.danoCausado).toLocaleString('pt-BR'), 'dano']]),
      armas(j), fichas(j),
      el('div', { class: 'acoes' }, botao('principal', '⚓ Zarpar de novo', () => acoes.jogar(j.navio)), botao('secundario', 'Voltar ao porto', () => acoes.sair()))));
    teclar = () => {};
  }

  addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (atual) teclar(e);
    else if (e.code === 'Escape' || e.code === 'KeyP') acoes.pausar();
  });

  const salas = criarTelasDeSala({ acoes, abrir: (nome, no) => { painel.mostrar(nome !== 'sala' && nome !== 'fim'); teclar = nome === 'menu' ? (e) => { if (e.code === 'Escape' || e.code === 'KeyP') acoes.continuar(); } : () => {}; abrir(nome, no); }, botao, botaoSom, atual: () => atual });

  return {
    batismo, porto, escolha, pausa, fim,
    esperandoSala: salas.esperando, voltando: salas.voltando, sala: salas.sala, erroSala: salas.erro, menu: salas.menu, fimDuelo: salas.fimDuelo,
    qual: () => atual,
    fechar() {
      atual = null;
      teclar = () => {};
      document.body.classList.remove('porto', 'na-sala');
      raiz.replaceChildren();
      painel.mostrar(true);
    },
    aberta: () => raiz.childElementCount > 0,
    atualizar(mundo, dt, direcional, parada) {
      if (barraPrazo) barraPrazo.style.transform = `scaleX(${Math.max(0, Math.min(1, mundo.jogador.prazo / PRAZO)).toFixed(3)})`;
      if (escudo) escudo.hidden = !(mundo.jogador.protegido > 0);
      // no duelo o mar não para debaixo das telas: o painel segue vivo
      painel.atualizar(mundo, dt, direcional, !!atual && !mundo.duelo, parada);
    },
    reagir(evento, mundo) { painel.reagir(evento, mundo); },
  };
}
