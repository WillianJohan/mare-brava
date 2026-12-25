// A campanha na tela: tabuleiro → montagem → fase → fim → tabuleiro, o save a cada mudança e a dupla.
import { CASAS, ONDE_COMECA, casaAberta, casaDaVez, casaPerto, mundoEm } from '../../nucleo/campanha/tabuleiro.js';
import { TEXTO_DA_MISSAO, fasePorId, mundoDaFase } from '../../nucleo/campanha/fases.js';
import { comprar, concluir, estrelas, largada, montar, novoSave, proximaFase } from '../../nucleo/campanha/progresso.js';
import { BARCOS } from '../../nucleo/dados/barcos.js';
import { criarMundo, passo } from '../../nucleo/mundo.js';
import { escolherOpcao, trocarOpcoes } from '../../nucleo/progresso.js';
import { soltarFuria } from '../../nucleo/furias.js';
import { seguir } from '../cena/foco.js';
import { el } from '../interface/comum.js';
import { TEMAS } from '../som/musicas.js';
import { criarTransicoes } from '../transicoes/index.js';
import { criarEstaleiro } from './estaleiro.js';
import { criarFesta } from './festa.js';
import { criarFim } from './fim.js';
import { criarMontagem } from './montagem.js';
import { ICONE_DO_OBJETIVO, criarObjetivo, criarSeta, frase } from './objetivo.js';
import { abrirSave, gravar } from './save.js';

const PASSO = 1 / 60;
const PARADO = { x: 0, z: 0 };
const VOLTANDO = 40000; // a sala guarda a vaga de quem caiu por 30 s
const INSISTE = 180000; // o anfitrião pode estar no WhatsApp mandando o link
const PASSAGEIROS = ['sala-nao-existe', 'sem-caminho', 'em-partida', 'ocupado'];
const PERDAS = { sumiu: 'O colega sumiu', anfitriao: 'O colega fechou a sala', tirado: 'Você saiu da sala' };
const linkDe = (codigo) => `${location.origin}${location.pathname}?campanha=${codigo}`;

export function criarCampanha({ palco, som, controles, tela, usar: mostrarMundo, tratar, nome, paraOMenu }) {
  const transicoes = criarTransicoes({ som });
  const festa = criarFesta({ som });
  const fim = criarFim({ som, festa });
  const objetivo = criarObjetivo({ naVista: palco.naVista });
  const pino = criarSeta('da-casa', palco.naVista);

  let ativa = false;
  let save = null;
  let mundo = null;
  let onde = 'mapa'; // mapa | fase
  let janela = ''; // '' | montagem | estaleiro | convite | pausa | escolha | fim | esperando
  let sobra = 0;
  let proposta = ''; // fase aberta na montagem
  let acabou = -1; // segundos desde o fim da fase
  let desfecho = null; // o que concluir devolveu
  let guardouEm = 0;
  let cartas = '';
  // dupla
  let sessao = null;
  let rede = ''; // '' | abrindo | procurando | sem-internet | nao-achou
  let vez = 0;
  let codigoAlvo = '';

  const botao = (classe, ao, ...filhos) => el('button', { type: 'button', class: classe, ao: (e) => { e.currentTarget.blur(); ao(); } }, ...filhos);
  const progresso = () => Object.fromEntries(Object.keys(save.fases).map((id) => [id, estrelas(save, id)]));
  const guardar = (novo) => { save = novo; gravar(save); };
  const colegaDaSala = () => sessao?.jogadores?.find((j) => j.id !== sessao.eu) ?? null;
  const colega = () => { const c = colegaDaSala(); return c && sessao.fase !== 'esperando' ? { nome: c.nome, navio: c.navio, pronto: !!(c.aposto ?? c.pronto) } : null; };
  const daSala = () => !!sessao?.mundo && sessao.mundo === mundo;
  let compartilhado = false; // este mundo veio da sala

  // ---------- o que fica no tabuleiro ----------
  const moedas = el('b', { class: 'moedas' });
  const chip = botao('chip-sala', () => (rede === 'sem-internet' || rede === 'nao-achou' ? conectar(codigoAlvo) : abrirConvite()));
  const lugar = el('p', { class: 'lugar' });
  const cartao = el('div', { class: 'cartao', hidden: true });
  const recado = el('p', { class: 'recado', role: 'status', hidden: true });
  const barra = el('div', { class: 'barra-mar' },
    botao('redondo menu', () => abrirPausa(), '☰'), moedas, botao('secundario abre-estaleiro', () => abrirEstaleiro(), '🔨 Estaleiro'),
    chip, lugar);
  const raiz = el('div', { id: 'campanha', hidden: true }, barra, pino.no, cartao, recado);
  document.body.append(raiz);
  let recadoAte = 0;
  function avisar(texto, ms = 3500) {
    recado.textContent = texto;
    recado.hidden = false;
    recadoAte = performance.now() + ms;
  }
  const escrever = (no, texto) => { if (no.textContent !== texto) no.textContent = texto; };

  // ---------- janelas ----------
  function abrir(qual, no, teclar) {
    janela = qual;
    controles.soltarTudo();
    tela.mostrar(`campanha-${qual}`, no, teclar);
  }
  function fechar() {
    if (janela) tela.fechar();
    janela = '';
    cartas = '';
    controles.soltarTudo();
  }
  const comEsc = (fazer) => (e) => { if (e.code === 'Escape') fazer(); };

  // ---------- mundos ----------
  function usar(novo, daRede = false) {
    mundo = novo;
    compartilhado = daRede;
    sobra = 0;
    acabou = -1;
    onde = mundo.fase.id === 'mapa' ? 'mapa' : 'fase';
    sessao?.ocupado(onde === 'fase' && !daRede); // quem chega espera o fim da fase
    seguir(0);
    mostrarMundo(mundo);
    palco.modoPorto(false);
    document.body.classList.toggle('tabuleiro', onde === 'mapa');
    document.body.classList.toggle('em-fase', onde === 'fase');
    raiz.hidden = onde !== 'mapa';
    if (onde === 'fase') document.querySelector('#painel .hud')?.append(objetivo.no);
    else objetivo.no.remove();
    musica();
  }
  function musica() {
    const [tema, reserva] = onde === 'fase' ? ['fase', 'partida'] : ['mapa', 'porto'];
    // tema que o som ainda não tem cai no parecido
    som.musica(TEMAS[tema] ? tema : reserva, { mundo: onde === 'fase' ? mundo.fase.dados.mundo : mundoEm(mundo.jogador.x).id });
  }
  function colocar(m, p) {
    m.jogadores.forEach((j, k) => Object.assign(j, { x: p.x, z: p.z + k * 5 }));
  }
  function tabuleiroLocal() {
    const onde0 = compartilhado && mundo?.fase.id === 'mapa' ? mundo.jogador : save.mapa ?? ONDE_COMECA;
    const m = criarMundo({ fase: 'mapa', ...largada(save), progresso: progresso() });
    colocar(m, { x: onde0.x, z: onde0.z });
    usar(m);
  }
  function guardarPosicao() {
    if (!ativa || onde !== 'mapa' || !mundo) return;
    const { x, z } = mundo.jogador;
    if (!save.mapa || Math.hypot(x - save.mapa.x, z - save.mapa.z) > 1) guardar({ ...save, mapa: { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10 } });
  }

  // ---------- entrar e sair ----------
  function entrar(codigo = '') {
    ativa = true;
    const salvo = abrirSave();
    save = salvo ?? novoSave(nome());
    if (nome() && save.nome !== nome()) save = { ...save, nome: nome() };
    guardar(save);
    compartilhado = false;
    mundo = null;
    proposta = '';
    fechar();
    tela.fechar();
    tabuleiroLocal();
    // recarregou no meio da dupla: volta para ela
    if (!codigo && passe) conectar(passe.codigo, true); else conectar(codigo);
  }
  function sair() {
    if (!ativa) return;
    guardarPosicao();
    ativa = false;
    guardarPasse(null);
    largarSala();
    fechar();
    raiz.hidden = true;
    recado.hidden = true;
    objetivo.no.remove();
    document.body.classList.remove('tabuleiro', 'em-fase');
  }

  // ---------- montagem, estaleiro, fase ----------
  // quem volta a arrumar o barco não está mais pronto
  const mexendo = () => { if (colega()) sessao.marcar(false); };
  const montagem = criarMontagem({
    ler: () => save,
    montar(m) { mexendo(); guardar(montar(save, m)); sessao?.equipar(largada(save)); montagem.atualizar(); },
    entrar() {
      if (colega()) { sessao.marcar(true); montagem.atualizar(); } else comecarSozinho(proposta);
    },
    voltar: fecharMontagem,
    abrirEstaleiro: () => { mexendo(); abrirEstaleiro(); },
    colega,
  });
  const estaleiro = criarEstaleiro({
    ler: () => save,
    comprar(tipo, id) {
      if (transicoes.ativa()) return false;
      const novo = comprar(save, tipo, id);
      if (!novo) return false;
      const de = BARCOS[save.barco - 1].id;
      guardar(novo);
      sessao?.equipar(largada(save));
      if (tipo === 'barco') transicoes.passar('barco', { de, para: BARCOS[save.barco - 1].id }, () => { atualizarNavio(); estaleiro.mostrar(); });
      return true;
    },
    fechar: fecharEstaleiro,
    ver(chaves) { if (chaves.some((c) => !save.visto.includes(c))) guardar({ ...save, visto: [...new Set([...save.visto, ...chaves])] }); },
    som,
    festa,
  });
  // o navio do tabuleiro é o que está no save; no mapa da dupla quem troca é a sala
  function atualizarNavio() {
    if (onde === 'mapa' && !compartilhado) { guardarPosicao(); tabuleiroLocal(); }
  }
  function abrirEstaleiro(aba) {
    estaleiro.mostrar(aba);
    abrir('estaleiro', estaleiro.no, comEsc(fecharEstaleiro));
  }
  function fecharEstaleiro() {
    atualizarNavio();
    fechar();
    if (proposta) abrirMontagem(proposta);
  }
  function abrirMontagem(id) {
    proposta = id;
    montagem.mostrar(id);
    abrir('montagem', montagem.no, comEsc(fecharMontagem));
  }
  function fecharMontagem() {
    if (colega()) sessao.cancelar();
    proposta = '';
    fechar();
    atualizarNavio();
  }
  function propor(id) {
    if (janela || onde !== 'mapa' || transicoes.ativa()) return;
    if (colega() && !casaAberta(sessao.progresso, id)) return avisar(`${colega().nome} ainda não chegou nessa casa.`);
    guardarPosicao();
    if (colega()) sessao.propor(id);
    abrirMontagem(id);
  }
  function comecarSozinho(id) {
    if (!id || transicoes.ativa()) return; // toque repetido
    proposta = '';
    transicoes.passar('fase', { faseId: id }, () => {
      fechar();
      usar(criarMundo({ fase: id, ...largada(save), progresso: progresso() }));
    });
  }

  // ---------- fim de fase ----------
  function encerrar() {
    acabou = 0;
    const venceu = mundo.resultado === 'vitoria';
    // grava já: fechar o jogo na festa não perde o prêmio
    desfecho = concluir(save, {
      fase: mundo.fase.id, venceu, feito: mundo.feito ?? (venceu ? 1 : 0), missoes: mundo.fase.dados.missoes.map((_, k) => mundo.missoes[k]?.situacao === 'cumprida'),
      achadas: mundo.moedas ?? 0, conquistas: mundo.conquistas ?? {},
    });
    desfecho.venceu = venceu;
    guardar(desfecho.save);
    sessao?.equipar(largada(save)); // a Fúria ganha do guardião já vai na próxima
    sessao?.progredir(progresso());
  }
  function mostrarFim() {
    const { venceu, premio, novas } = desfecho;
    const encerrada = mundo;
    const faseId = encerrada.fase.id;
    transicoes.passar(venceu ? 'vitoria' : 'derrota', { faseId }, () => {
      fechar();
      som.musica('fim');
      fim.mostrar({ faseId, venceu, premio, novas, missoes: encerrada.missoes, mundo: encerrada, colega: colega(), saldo: save.moedas }, {
        continuar: () => voltarAoMapa(),
        repetir: () => voltarAoMapa(() => propor(faseId)),
        estaleiro: () => voltarAoMapa(() => abrirEstaleiro()),
      });
      abrir('fim', fim.no, () => {});
    });
  }
  let depois = null; // o que fazer quando o mapa da dupla voltar
  function voltarAoMapa(entao = null) {
    if (transicoes.ativa()) return;
    depois = entao;
    if (compartilhado && sessao) {
      sessao.voltarAoMapa();
      abrir('esperando', el('div', { class: 'tela pergaminho' }, el('h2', {}, 'Esperando o colega…'), el('p', {}, 'O mapa volta já já.'), el('div', { class: 'acoes' }, botao('secundario', () => deixarSala(), 'Seguir sozinho'))), () => {});
      return;
    }
    chegarAoMapa(() => tabuleiroLocal());
  }
  function chegarAoMapa(montarMapa) {
    transicoes.passar('mapa', {}, () => {
      fechar();
      montarMapa();
    }).then(() => {
      const n = mundoDaFase(proximaFase(save)?.id ?? '5')?.id;
      if (n > 1 && !save.visto.includes(`mundo${n}`)) {
        guardar({ ...save, visto: [...save.visto, `mundo${n}`] });
        return transicoes.passar('mundo', { mundo: n });
      }
    }).then(() => { const f = depois; depois = null; f?.(); });
  }

  // ---------- a dupla ----------
  function largarSala() {
    vez++;
    sessao?.sair();
    sessao = null;
    rede = '';
  }
  // { codigo, chave }: quem recarrega ou cai no meio da fase volta ao mesmo navio
  let passe = null;
  try { passe = JSON.parse(sessionStorage.getItem('mare:passe')); } catch { /* sem armazenamento */ }
  function guardarPasse(novo) {
    passe = novo;
    try { sessionStorage.setItem('mare:passe', JSON.stringify(novo)); } catch { /* idem */ }
  }
  async function conectar(codigo = '', volta = false) {
    const chave = codigo && passe?.codigo === codigo ? passe.chave : undefined;
    largarSala();
    const minha = vez;
    codigoAlvo = codigo;
    rede = codigo ? 'procurando' : 'abrindo';
    const vale = (fazer) => (...x) => { if (minha === vez) fazer(...x); };
    const ao = {
      mudou: vale((s) => {
        if (s) sessao = s;
        if (sessao?.chave && passe?.chave !== sessao.chave) guardarPasse({ codigo: sessao.codigo, chave: sessao.chave });
        atualizarConvite();
        if (janela === 'montagem') montagem.atualizar();
      }),
      onde: () => (onde === 'mapa' && mundo ? { x: mundo.jogador.x, z: mundo.jogador.z, rumo: mundo.jogador.rumo } : null),
      comecou() {}, // o mundo da sala é lido a cada quadro (vigiarSala)
      sozinho: vale(() => { avisar('O colega saiu. O mar é todo seu.'); if (janela === 'montagem') montagem.atualizar(); }),
      proposta: vale((id) => {
        if (onde !== 'mapa' || janela === 'fim' || janela === 'esperando') return;
        if (janela === 'estaleiro') { proposta = id ?? ''; return; } // a montagem abre ao fechar o estaleiro
        if (id) { if (proposta !== id || janela !== 'montagem') abrirMontagem(id); else montagem.atualizar(); } else if (proposta) { proposta = ''; fechar(); }
      }),
      caiu: vale(caiu),
    };
    try {
      const { criarSala, entrarSala } = await import('../rede/sessao.js');
      const comeco = performance.now();
      let ate = comeco + (volta ? VOLTANDO : INSISTE);
      let nova = null;
      while (!nova && minha === vez) {
        try {
          nova = await (codigo ? entrarSala({ codigo, nome: nome(), largada: largada(save), chave, ao })
            : criarSala({ nome: nome(), modo: 'campanha', largada: largada(save), progresso: progresso(), ao }));
        } catch (erro) {
          // sala cheia pode ser a minha vaga, que a sala ainda não viu cair
          const minhaVaga = erro.motivo === 'cheia' && chave && performance.now() < comeco + VOLTANDO;
          if (!codigo || !(PASSAGEIROS.includes(erro.motivo) || minhaVaga) || performance.now() > ate) throw erro;
          if (erro.motivo === 'ocupado') {
            // enquanto o colega termina a fase dele, não desiste
            ate = performance.now() + INSISTE;
            avisar('O colega está numa fase. Você entra assim que ele voltar ao mapa.', 4000);
          }
          await new Promise((ok) => { setTimeout(ok, 2500); });
        }
      }
      if (!nova) return;
      if (minha !== vez) return nova.sair();
      sessao = nova;
      nova.ocupado(onde === 'fase');
      rede = '';
      atualizarConvite();
      if (!nova.anfitriao) nova.progredir(progresso());
      if (document.hidden) nova.ausente(true);
    } catch (erro) {
      if (minha !== vez) return;
      console.warn(erro);
      if (volta) { guardarPasse(null); avisar(PERDAS.sumiu, 5000); return conectar(); }
      rede = codigo && navigator.onLine && erro.motivo !== 'sem-internet' ? 'nao-achou' : 'sem-internet';
      if (codigo) avisar(erro.motivo === 'cheia' ? 'Essa sala já tem dois.' : 'Não achei a sala. Confira o código.', 6000);
    }
  }
  function caiu(motivo) {
    const voltarA = motivo === 'sumiu' && sessao?.chave ? sessao.codigo : '';
    largarSala();
    codigoAlvo = '';
    avisar(voltarA ? 'A ligação caiu. Voltando…' : PERDAS[motivo] ?? 'A dupla se desfez', 5000);
    // na festa do fim ninguém tira o prêmio da frente: o mapa vem no Continuar
    if (compartilhado && acabou >= 0 && janela !== 'esperando') compartilhado = false;
    // o mundo era da sala: não anda mais
    if (compartilhado) {
      proposta = '';
      fechar();
      compartilhado = false;
      tabuleiroLocal();
    }
    conectar(voltarA, !!voltarA);
  }
  function vigiarSala() {
    const alvo = sessao && sessao.fase !== 'esperando' ? sessao.mundo : null;
    if (alvo && alvo !== mundo) {
      // quem está no fim, ou numa fase só sua, termina antes
      if (janela === 'fim' || (onde === 'fase' && (!compartilhado || acabou >= 0) && janela !== 'esperando')) return;
      const faseId = alvo.fase.id;
      if (faseId !== 'mapa') {
        proposta = '';
        transicoes.passar('fase', { faseId }, () => { if (sessao?.mundo === alvo) { fechar(); usar(alvo, true); } });
      } else if (janela === 'esperando') {
        chegarAoMapa(() => { if (sessao?.mundo === alvo) { usar(alvo, true); verProposta(); } else tabuleiroLocal(); });
      } else {
        // o colega chegou: o anfitrião continua de onde estava
        if (sessao.anfitriao && onde === 'mapa') colocar(alvo, mundo.jogador);
        usar(alvo, true);
        // a montagem já estava aberta quando o colega chegou: vira proposta
        if (janela === 'montagem' && !sessao.proposta) {
          if (casaAberta(sessao.progresso, proposta)) { sessao.propor(proposta); montagem.atualizar(); } else { proposta = ''; fechar(); }
        }
        if (janela === 'convite') fechar();
        verProposta();
        const c = colegaDaSala();
        if (c) avisar(`${c.nome} está no mar!`);
      }
    } else if (compartilhado && (!sessao || sessao.fase === 'esperando')) {
      if (onde === 'mapa') tabuleiroLocal();
      else if (janela === 'esperando') chegarAoMapa(() => tabuleiroLocal());
    }
  }
  // proposta feita enquanto este ainda estava na festa ou chegando
  function verProposta() {
    const id = sessao?.proposta?.fase;
    if (id && janela !== 'estaleiro' && !(janela === 'montagem' && proposta === id)) abrirMontagem(id);
    else if (id) proposta = id;
  }
  // a sala ficou pronta, ou o colega saiu, com a janela aberta
  let convite = '';
  const estadoDoConvite = () => `${sessao?.codigo} ${colegaDaSala()?.nome} ${rede}`;
  function atualizarConvite() {
    if (janela !== 'convite' || convite === estadoDoConvite()) return;
    const escrito = document.querySelector('.convite input')?.value;
    abrirConvite();
    const campo = document.querySelector('.convite input');
    if (campo && escrito) campo.value = escrito;
  }
  function abrirConvite() {
    convite = estadoDoConvite();
    const codigo = sessao?.codigo ?? '';
    const link = codigo && linkDe(codigo);
    const endereco = el('p', { class: 'link', hidden: true }, link);
    const mandar = botao('principal mandar', async () => {
      try {
        if (navigator.share) await navigator.share({ title: 'Maré Brava', text: 'Vem navegar na minha campanha!', url: link });
        else { await navigator.clipboard.writeText(link); mandar.textContent = '✔ Link copiado'; }
      } catch (erro) {
        if (erro.name === 'AbortError') return;
        endereco.hidden = false;
        getSelection().selectAllChildren(endereco);
        mandar.textContent = 'Copie o link marcado';
      }
    }, '📤 Mandar o link');
    const campo = el('input', { name: 'codigo', maxlength: 12, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', enterkeyhint: 'go', 'aria-label': 'Código do colega', placeholder: 'Código do colega' });
    const form = el('form', { class: 'codigo-form' }, campo, el('button', { class: 'secundario' }, 'Entrar'));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const c = campo.value.replace(/[^0-9a-z-]/gi, '').toUpperCase();
      if (!c) return campo.focus();
      deixarSala(c);
    });
    const c = colegaDaSala();
    abrir('convite', el('div', { class: 'tela pergaminho convite' },
      el('h2', {}, c ? `Navegando com ${c.nome}` : 'Chamar um colega'),
      codigo ? el('p', { class: 'codigo' }, codigo) : el('p', {}, rede === 'procurando' ? `Procurando a sala ${codigoAlvo}…` : 'Abrindo a sua sala…'),
      el('p', { class: 'suave' }, 'Cada um com o seu barco e o seu dinheiro.'),
      el('div', { class: 'acoes' }, codigo && !c && mandar, endereco),
      c ? '' : form,
      el('div', { class: 'acoes' }, c && botao('secundario sair-dupla', () => deixarSala(), 'Sair da dupla'), botao('secundario voltar', fechar, '‹ Voltar'))), comEsc(fechar));
  }
  // vai para a sala de outro, ou volta a ficar na sua
  function deixarSala(codigo = '') {
    fechar();
    depois = null;
    guardarPasse(null);
    largarSala();
    if (compartilhado) { compartilhado = false; tabuleiroLocal(); }
    conectar(codigo);
  }

  // ---------- pausa ----------
  function abrirPausa() {
    if (janela || transicoes.ativa()) return;
    const naFase = onde === 'fase';
    const dupla = compartilhado && !!colegaDaSala();
    let certeza = false;
    const desistir = botao('secundario desistir', () => {
      if (transicoes.ativa()) return;
      if (!naFase) return paraOMenu();
      if (!certeza) {
        certeza = true;
        desistir.textContent = dupla ? 'Toque de novo: sai da dupla' : 'Toque de novo: sem prêmio';
        desistir.classList.add('perigo');
        return;
      }
      if (compartilhado) return deixarSala(); // com o colega ou não, o mundo é o da sala
      transicoes.passar('mapa', {}, () => { fechar(); compartilhado = false; tabuleiroLocal(); });
    }, naFase ? (dupla ? '🏳️ Desistir e sair da dupla' : '🏳️ Desistir e voltar ao mapa') : '‹ Voltar ao menu');
    const ligado = () => (som.ligado() ? '🔊 Som ligado' : '🔇 Som desligado');
    const botaoSom = botao('secundario', () => { som.alternar(); botaoSom.textContent = ligado(); }, ligado());
    abrir('pausa', el('div', { class: 'tela pergaminho' },
      el('h2', {}, naFase ? 'Âncora ao mar' : 'Tabuleiro'),
      naFase && el('p', { class: 'suave' }, `${mundo.fase.id} · ${mundo.fase.dados.nome}${dupla ? ' · o mar não para' : ''}`),
      el('div', { class: 'acoes' }, botao('principal continuar', fechar, '▶ Continuar'), desistir, botaoSom)),
    (e) => { if (e.code === 'Escape' || e.code === 'KeyP') fechar(); });
  }

  // ---------- o cartão da casa ----------
  let noCartao = '';
  function mostrarCartao() {
    const casa = janela || transicoes.ativa() ? null : casaPerto(mundo.jogador);
    const aberta = casa && casaAberta(mundo.fase.progresso ?? progresso(), casa.id);
    const chave = casa ? `${casa.id} ${aberta} ${!!save.fases[casa.id]}` : '';
    if (chave === noCartao) return casa;
    noCartao = chave;
    cartao.hidden = !casa;
    if (!casa) return null;
    const f = fasePorId(casa.id);
    const feitas = save.fases[f.id]?.missoes ?? [];
    const repetida = !!save.fases[f.id];
    const m = mundoDaFase(f.id);
    cartao.style.setProperty('--mundo', m.cor);
    cartao.classList.toggle('trancada', !aberta);
    cartao.replaceChildren(
      el('header', {}, el('small', {}, `${m.icone} ${f.id} · ${m.nome}`), el('h2', {}, f.nome)),
      el('p', { class: 'alvo' }, `${ICONE_DO_OBJETIVO[f.objetivo.tipo]} ${frase(f.objetivo)}`),
      el('ul', {}, f.missoes.map(([tipo, valor], k) => el('li', { class: feitas[k] ? 'feita' : '' }, el('i', {}, feitas[k] ? '⭐' : '☆'), TEXTO_DA_MISSAO[tipo](valor)))),
      el('footer', {},
        el('p', { class: 'premio' }, el('b', {}, `🪙 ${Math.round(f.premio * (repetida ? 0.5 : 1))}`), el('small', {}, repetida ? 'já vencida: metade' : '+ missões')),
        aberta ? botao('principal entrar', () => propor(f.id), 'Entrar') : el('button', { type: 'button', class: 'secundario', disabled: true }, '🔒 Trancada')));
    return casa;
  }

  function hud(agora) {
    if (onde !== 'mapa') return;
    escrever(moedas, `🪙 ${save.moedas}`);
    const c = colegaDaSala();
    const junto = c && sessao.fase !== 'esperando';
    escrever(chip, junto ? (sessao.parada || c.pronto === false ? `💤 ${c.nome} ausente` : `🤝 ${c.nome}`)
      : sessao ? (sessao.anfitriao ? `🤝 Chamar · ${sessao.codigo}` : '⏳ Esperando o colega')
        : { abrindo: '📡 Abrindo sala…', procurando: `🔎 Procurando ${codigoAlvo}`, 'sem-internet': '📡 Sem internet', 'nao-achou': '📡 Sala não achada' }[rede] ?? '🤝 Chamar');
    chip.classList.toggle('junto', !!junto);
    const aqui = mundoEm(mundo.jogador.x);
    escrever(lugar, `${aqui.icone} ${aqui.nome}`);
    lugar.style.setProperty('--mundo', aqui.cor);
    const perto = mostrarCartao();
    const daVez = casaDaVez(mundo.fase.progresso ?? progresso());
    // a próxima casa tem uma plaquinha, até o navio encostar
    if (janela || perto?.id === daVez.id || (perto && innerWidth > innerHeight)) pino.esconder();
    else pino.mirar(daVez, daVez.id, { margem: 140 });
    if (!recado.hidden && agora > recadoAte) recado.hidden = true;
  }

  // ---------- o laço ----------
  function vigiarCartas() {
    if (!mundo.duelo) return;
    const chave = mundo.opcoes.map((o) => `${o.tipo}:${o.id}:${o.nivel}:${o.encaixe}`).join();
    if (!chave) {
      if (janela === 'escolha') fechar();
    } else if (chave !== cartas && janela !== 'pausa') {
      controles.soltarTudo();
      janela = 'escolha';
      cartas = chave;
      tela.escolha(mundo);
    }
  }

  function quadro(dt, real) {
    if (!ativa) return;
    // a tela coberta não joga
    if (!transicoes.ativa()) {
      vigiarSala();
      // quem está numa fase só sua mantém o mapa da dupla vivo para o colega
      if (sessao?.mundo && sessao.fase !== 'esperando' && sessao.mundo !== mundo && sessao.mundo.fase.id === 'mapa') {
        sessao.passo(PARADO, dt);
        sessao.mundo.eventos.length = 0;
      }
    }
    if (!transicoes.ativa()) {
      // o colega saiu de vez: a pausa volta a pausar
      const naSala = daSala() && !(janela === 'pausa' && !colegaDaSala());
      // sozinho, janela aberta para o mar; com amigo, ele segue
      if (naSala || !janela) {
        sobra += naSala ? Math.min(0.2, real) : dt;
        const entrada = janela ? PARADO : controles.ler();
        while (sobra >= PASSO && !transicoes.ativa() && (naSala || !janela)) {
          sobra -= PASSO;
          if (naSala) sessao.passo(entrada, PASSO); else passo(mundo, entrada, PASSO);
          tratar();
        }
      }
      if (onde === 'fase') {
        if (mundo.estado === 'fim') {
          if (acabou < 0) { fechar(); encerrar(); }
          // um instante para ver o que aconteceu
          else if (acabou < 1.6 && (acabou += Math.min(0.5, real)) >= 1.6) mostrarFim();
        } else vigiarCartas();
        objetivo.atualizar(mundo, dt);
      }
    }
    const agora = performance.now();
    hud(agora);
    if (agora - guardouEm > 1000) { guardouEm = agora; guardarPosicao(); }
  }

  // Enter e espaço entram na casa; na fase o espaço é da Fúria
  function acao() {
    if (janela || transicoes.ativa()) return false;
    if (onde === 'fase') return daSala() ? sessao.furia() : soltarFuria(mundo);
    const b = cartao.hidden ? null : cartao.querySelector('.entrar');
    b?.click();
    return !!b;
  }
  addEventListener('keydown', (e) => { if (ativa && e.code === 'Enter' && !e.repeat && e.target === document.body && onde === 'mapa') acao(); });
  addEventListener('pagehide', guardarPosicao);
  // outra aba gravou: esta segue do que ela salvou, em vez de passar por cima
  addEventListener('storage', (e) => { if (ativa && e.key === 'mare:campanha' && e.newValue && e.newValue !== 'null') save = abrirSave() ?? save; });

  return {
    entrar,
    sair,
    ativa: () => ativa,
    quadro,
    furia: acao,
    pilotando: () => !janela && !transicoes.ativa(),
    reagir(e) {
      if (onde !== 'fase') return;
      objetivo.reagir(e, mundo);
      if (!mundo.duelo && (e.tipo === 'cartas' || e.tipo === 'bau')) {
        controles.soltarTudo();
        janela = 'escolha';
        tela.escolha(mundo);
      }
      if (e.tipo === 'chefe-chegou') { controles.soltarTudo(); transicoes.passar('chefe', { inimigo: e.inimigo }); }
    },
    escolher(indice) {
      if (daSala()) { sessao.escolher(indice); fechar(); } else if (escolherOpcao(mundo, indice)) { fechar(); tratar(); } // a carta do nível 5 abre a dos dois caminhos
    },
    trocarCartas() {
      if (daSala()) sessao.trocar(); else if (trocarOpcoes(mundo)) tela.escolha(mundo);
    },
    pausar() { if (mundo.estado === 'jogando') abrirPausa(); },
    continuar: fechar,
    // o app foi para o fundo ou perdeu o foco
    escondeu(sumiu) {
      sessao?.ausente(sumiu);
      if (!sumiu) return;
      guardarPosicao();
      if (onde === 'fase' && !daSala() && mundo.estado === 'jogando') abrirPausa();
    },
    voltou() { sessao?.ausente(false); },
    estado: () => ({ onde, janela, save, sessao }), // para os roteiros de foto
  };
}
