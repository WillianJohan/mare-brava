// Junta tudo: a escolha de modo, o laço, os eventos e a sobrevivência. A campanha mora em campanha/fluxo.js.
import { criarMundo, passo } from '../nucleo/mundo.js';
import { soltarFuria } from '../nucleo/furias.js';
import { escolherOpcao, trocarOpcoes } from '../nucleo/progresso.js';
import { barcoDoNivel } from '../nucleo/dados/barcos.js';
import { criarCampanha } from './campanha/fluxo.js';
import { abrirSave } from './campanha/save.js';
import { criarPalco } from './cena/base.js';
import { criarBichos } from './cena/bichos.js';
import { criarCenario } from './cena/cenario.js';
import { criarClima } from './cena/clima.js';
import { criarEfeitos } from './cena/efeitos.js';
import { criarFurias } from './cena/furias/index.js';
import { PESSOAIS, alheio, ehCoop, foco, seguido, seguir } from './cena/foco.js';
import { criarMar } from './cena/mar.js';
import { criarNavio } from './cena/navio.js';
import { criarPoderes } from './cena/poderes.js';
import { criarTiros } from './cena/tiros.js';
import { criarControles } from './controles.js';
import { criarInterface } from './interface/interface.js';
import { criarMenu, criarProgresso } from './interface/menu.js';
import { guardar, ler } from './memoria.js';
import { criarSom } from './som.js';

const PASSO = 1 / 60;
const PARADO = { x: 0, z: 0 };
const canvas = document.getElementById('jogo');
const palco = criarPalco(canvas);
const controles = criarControles(canvas, soltarAFuria);
const som = criarSom();
const partes = [criarClima, criarMar, criarCenario, criarNavio, criarBichos, criarTiros, criarPoderes, criarFurias, criarEfeitos].map((criar) => criar(palco));

let nome = ler('nome', '');
// cada nome tem os seus recordes, mesmo dividindo o aparelho
const chaveRecorde = () => `mar:${nome}`;

let mundo;
let modo = 'porto'; // menu | campanha | porto | jogando | parado (com tela por cima) | sala | voltando | duelo (o mar nunca para)

// o multiplayer: a ligação só é carregada quando alguém abre ou entra numa sala
let sessao = null;
let vez = 0; // muda a cada sala aberta ou largada: resposta atrasada não vale
let convite = new URLSearchParams(location.search).get('sala')?.toUpperCase() ?? '';
let conviteCampanha = new URLSearchParams(location.search).get('campanha')?.toUpperCase() ?? '';
let modoSala = 'versus'; // o da sala que se abre
let passe = null; // { codigo, chave }: para voltar ao mesmo navio se a ligação cair
const cartas = []; // a leva que já está na tela (ou já escolhida)
let acabou = 0; // quando o duelo terminou
let fora = 0; // há quanto tempo estou eliminado

// cada navio lembra a arma com que a pessoa gosta de zarpar
const armaDe = (navio) => ler('armas', {})[navio];
function usarMundo(novo) {
  mundo = novo;
  globalThis.partida = mundo; // para testes e para espiar no console
  for (const p of partes) p.recomecar(mundo);
}
const trocarMundo = (navio) => usarMundo(criarMundo({ navio, arma: armaDe(navio) }));
// para fotos e testes no console: ensaiar({ fase: '2-1', navio: 'barco3', montagem }) entra direto nesse mar
globalThis.ensaiar = (opcoes) => {
  campanha.sair();
  usarMundo(criarMundo(opcoes));
  palco.modoPorto(false);
  continuar();
};
// ---------- menu e campanha ----------
function abrirMenu() {
  campanha.sair();
  modo = 'menu';
  const save = abrirSave();
  trocarMundo(save ? barcoDoNivel(save.barco).id : ler('navio', 'andorinha'));
  palco.modoPorto(true);
  som.musica('porto');
  tela.mostrar('inicio', criarMenu({
    nome, save, campanha: () => abrirCampanha(), sobrevivencia: () => abrirPorto(), progresso: abrirProgresso,
    trocarNome: () => tela.batismo(nome), botaoSom: tela.botaoSom('redondo som'),
  }));
}
function abrirProgresso() {
  tela.mostrar('progresso', criarProgresso({ save: abrirSave(), mudou: abrirMenu, voltar: abrirMenu }), (e) => { if (e.code === 'Escape') abrirMenu(); });
}
function abrirCampanha(codigo = '') {
  som.acordar();
  modo = 'campanha';
  campanha.entrar(codigo);
}
function sairDaCampanha() {
  conviteCampanha = '';
  if (location.search) history.replaceState(null, '', location.pathname);
  abrirMenu();
}

function abrirPorto(navio = ler('navio', 'andorinha')) {
  modo = 'porto';
  trocarMundo(navio);
  palco.modoPorto(true);
  som.musica('porto');
  tela.porto({ nome, navio, armaDe, recordes: ler(chaveRecorde(), {}), modo: ler('modo', 'solo') });
}
function continuar() {
  tela.fechar();
  controles.soltarTudo();
  modo = 'jogando';
}

// false quando não é hora: o espaço segue valendo para o resto
function soltarAFuria() {
  if (modo === 'campanha') return campanha.furia();
  if (tela.aberta()) return false;
  if (modo === 'duelo') return sessao.furia();
  return modo === 'jogando' && soltarFuria(mundo);
}

const tela = criarInterface({
  furia: soltarAFuria,
  // o porto mostra o navio escolhido na própria cena 3D
  verNavio(id) { guardar('navio', id); trocarMundo(id); },
  armar(id, arma) {
    guardar('armas', { ...ler('armas', {}), [id]: arma });
    trocarMundo(id);
    if (sessao) sessao.escolherNavio(id, arma);
  },
  jogar(id) {
    som.acordar();
    guardar('navio', id);
    trocarMundo(id);
    palco.modoPorto(false);
    som.musica('partida');
    continuar();
  },
  escolher(indice) {
    if (modo === 'campanha') return campanha.escolher(indice);
    if (modo === 'duelo') { sessao.escolher(indice); tela.fechar(); controles.soltarTudo(); } else if (escolherOpcao(mundo, indice)) { if (mundo.estado === 'escolha') tratarEventos(); else continuar(); }
  },
  trocar() { if (modo === 'campanha') campanha.trocarCartas(); else if (modo === 'duelo') sessao.trocar(); else if (trocarOpcoes(mundo)) tela.escolha(mundo); },
  pausar,
  continuar() {
    if (modo === 'campanha') return campanha.continuar();
    if (modo !== 'duelo') return continuar();
    tela.fechar();
    cartas.length = 0; // se há cartas esperando, voltam
  },
  // quem entra só diz como se chama; fica guardado no aparelho
  batizar(novo) {
    const primeiro = !nome;
    nome = novo;
    guardar('nome', nome);
    if (convite) { abrirPorto(); conectar(convite); } else if (conviteCampanha) abrirCampanha(conviteCampanha);
    else if (primeiro || modo === 'menu') abrirMenu();
    else abrirPorto();
  },
  menu: abrirMenu,
  escolherModo(m) { guardar('modo', m); },
  duelar(m) { modoSala = m; som.acordar(); if (nome) conectar(''); else tela.batismo(''); },
  entrarPorCodigo(codigo) { conectar(codigo); },
  navioNaSala(id) { guardar('navio', id); trocarMundo(id); sessao.escolherNavio(id, armaDe(id)); },
  marcar(sim) { som.acordar(); sessao.marcar(sim); },
  todosProntos() { som.tocar({ tipo: 'voltou' }, mundo); navigator.vibrate?.(120); },
  revanche() { sessao.novaPartida(); },
  sairDaSala,
  naTela: (x, y, z, saida) => palco.naTela(x, y, z, saida),
  naVista: (x, z, saida) => palco.naVista(x, z, saida),
  sair: () => abrirPorto(mundo.jogador.navio),
  som: { ligado: som.ligado, alternar: som.alternar },
});

const campanha = criarCampanha({ palco, som, controles, tela, usar: usarMundo, tratar: tratarEventos, nome: () => nome, paraOMenu: sairDaCampanha });

// ---------- sala e duelo ----------
function largar() {
  vez++;
  sessao?.sair();
  sessao = null;
  seguir(0);
}
function sairDaSala() {
  largar();
  convite = '';
  passe = null;
  if (location.search) history.replaceState(null, '', location.pathname);
  abrirPorto();
}

// o navio do porto fica ao fundo da sala
function cenaDeSala() {
  modo = 'sala';
  trocarMundo(ler('navio', 'andorinha'));
  palco.modoPorto(true);
  som.musica('porto');
}

// quem mandou o link ainda pode estar no WhatsApp, com o jogo parado: vale esperar ele voltar
const INSISTE = 180000;
const VOLTANDO = 30000; // o quanto o navio de quem caiu no meio da partida espera
async function insistir(entrar, codigo, vale, volta) {
  let ate = performance.now() + (volta ? VOLTANDO : INSISTE);
  while (vale()) {
    try { return await entrar(); } catch (erro) {
      const { motivo } = erro;
      if (volta) {
        // no meio da partida tudo é passageiro, menos ser tirado
        if (motivo === 'tirado') throw erro;
        if (performance.now() > ate) throw Object.assign(erro, { motivo: motivo === 'em-partida' ? motivo : 'sumiu' });
      } else {
        if (!['sala-nao-existe', 'sem-caminho', 'em-partida'].includes(motivo)) throw erro;
        // enquanto a partida dos outros corre, não desiste
        if (motivo === 'em-partida') ate = performance.now() + INSISTE;
        else if (performance.now() > ate) throw erro;
        if (vale()) tela.esperandoSala(codigo, motivo);
      }
      await new Promise((ok) => { setTimeout(ok, 2500); });
    }
  }
  return null;
}

async function conectar(codigo, volta = false) {
  largar();
  const minha = vez;
  convite = codigo;
  if (volta) {
    modo = 'voltando';
    controles.soltarTudo();
    tela.voltando();
  } else {
    cenaDeSala();
    tela.esperandoSala(codigo);
  }
  const vale = (fazer) => (x) => { if (minha === vez) fazer(x); };
  const ao = { mudou: vale(mudouSala), comecou: vale(comecarDuelo), caiu: vale(caiu) };
  try {
    const { criarSala, entrarSala } = await import('./rede/sessao.js');
    if (minha !== vez) return;
    const navio = ler('navio', 'andorinha');
    const arma = armaDe(navio);
    const chave = passe?.codigo === codigo ? passe.chave : undefined;
    const nova = await (codigo ? insistir(() => entrarSala({ codigo, nome, navio, arma, chave, ao }), codigo, () => minha === vez, volta)
      : criarSala({ nome, navio, arma, ao, modo: modoSala }));
    if (!nova) return;
    if (minha !== vez) nova.sair();
    else mudouSala(nova);
  } catch (erro) {
    if (minha !== vez) return;
    console.warn(erro);
    if (volta) cenaDeSala();
    tela.erroSala(erro.motivo ?? (navigator.onLine ? '' : 'sem-internet'), () => conectar(codigo));
  }
}

function mudouSala(nova) {
  sessao = nova;
  modoSala = sessao.modo ?? modoSala;
  if (sessao.fase === 'sala') {
    if (modo !== 'sala') cenaDeSala(); // voltou para a revanche
    tela.sala(sessao);
  } else if (sessao.fase === 'jogando' && sessao.mundo) comecarDuelo(sessao.mundo);
}

function comecarDuelo(novo) {
  if (mundo === novo) return;
  mundo = novo;
  modo = 'duelo';
  globalThis.partida = mundo;
  acabou = fora = sobra = 0;
  cartas.length = 0;
  seguir(0);
  for (const p of partes) p.recomecar(mundo);
  palco.modoPorto(false);
  som.musica('partida');
  tela.fechar();
  controles.soltarTudo();
  sessao?.ausente(document.hidden);
}

function caiu(motivo) {
  // com o placar na tela, só a revanche deixa de existir
  if (modo === 'duelo' && acabou && tela.qual() === 'fim') {
    tela.fimDuelo(mundo, false, true);
    return largar();
  }
  const codigo = convite;
  if (motivo === 'sumiu' && modo === 'duelo' && !acabou && passe) return conectar(passe.codigo, true);
  // caiu ainda na sala: volta sozinho
  if (motivo === 'sumiu' && modo === 'sala' && codigo) return conectar(codigo);
  largar();
  cenaDeSala();
  tela.erroSala(motivo, () => conectar(motivo === 'anfitriao' ? '' : codigo));
}

const mesmaCarta = (a, b) => !!b && a.id === b.id && a.tipo === b.tipo && a.nivel === b.nivel && a.encaixe === b.encaixe;

// o que o duelo muda sem avisar por evento: cartas, quem a câmera segue e o fim
function vigiarDuelo(dt) { // dt do relógio de parede: aparelho lento não atrasa o placar
  if (sessao.fase === 'sala') return mudouSala(sessao);
  if (sessao.mundo !== mundo) return comecarDuelo(sessao.mundo);
  if (mundo.estado === 'fim' || sessao.fase === 'fim') {
    if (!acabou) {
      som.musica('fim');
      seguir(0);
      if (tela.aberta()) tela.fechar();
    }
    // um instante para ver o que aconteceu antes do placar
    if (acabou < 1.8 && (acabou += dt) >= 1.8) tela.fimDuelo(mundo, sessao.anfitriao, false);
    return;
  }
  if (sessao.chave && passe?.chave !== sessao.chave) passe = { codigo: sessao.codigo, chave: sessao.chave };
  const j = mundo.jogador;
  const opcoes = mundo.opcoes;
  if (!opcoes.length) {
    if (cartas.length && tela.qual() === 'escolha') tela.fechar();
    cartas.length = 0;
  } else if (opcoes.length !== cartas.length || !opcoes.every((o, i) => mesmaCarta(o, cartas[i]))) {
    cartas.length = 0;
    for (const o of opcoes) cartas.push(o);
    controles.soltarTudo();
    tela.escolha(mundo);
  }
  // eliminado: um rival vivo passa a ser o dono da câmera
  fora = j.vidas <= 0 && !ehCoop(mundo) ? fora + dt : 0;
  if (fora < 2) seguir(0);
  else if (!mundo.jogadores.some((o) => o.id === seguido() && o.afundado <= 0)) {
    const outro = mundo.jogadores.find((o) => o !== j && o.vidas > 0 && o.afundado <= 0);
    if (outro) seguir(outro.id);
  }
}

function pausar() {
  if (modo === 'campanha') return campanha.pausar();
  if (modo === 'duelo') { if (!tela.aberta() && !acabou) tela.menu(mundo); return; }
  if (modo !== 'jogando' || mundo.estado !== 'jogando') return;
  modo = 'parado';
  tela.pausa(mundo);
}
function terminar() {
  modo = 'parado';
  som.musica('fim');
  const recordes = ler(chaveRecorde(), {});
  const antes = recordes[mundo.jogador.navio];
  const agora = { tempo: Math.floor(mundo.tempo), abates: mundo.abates, venceu: mundo.resultado === 'vitoria' };
  const melhor = !antes || (agora.venceu && !antes.venceu) || (agora.venceu === antes.venceu && (agora.venceu ? agora.tempo < antes.tempo : agora.tempo > antes.tempo));
  if (melhor) guardar(chaveRecorde(), { ...recordes, [mundo.jogador.navio]: agora });
  const encerrada = mundo;
  // um instante para ver o que aconteceu antes da tela de fim
  setTimeout(() => { if (mundo === encerrada) tela.fim(mundo, melhor && !!antes); }, 1600);
}

function tratarEventos() {
  for (const e of mundo.eventos.splice(0)) {
    som.tocar(e, mundo);
    palco.evento(e, mundo); // antes das partes: o tremor delas pesa pela distância deste
    for (const p of partes) p.reagir(e, mundo);
    tela.reagir(e, mundo);
    if (modo === 'campanha') { campanha.reagir(e); continue; }
    // no duelo as cartas e o fim são lidos do mundo (vigiarDuelo), e o recorde solo não muda
    if (mundo.duelo) continue;
    if (PESSOAIS.has(e.tipo) && alheio(e, mundo)) continue;
    if (e.tipo === 'cartas' || e.tipo === 'bau') { modo = 'parado'; tela.escolha(mundo); }
    if (e.tipo === 'fim') terminar();
  }
}

let anterior = performance.now();
let sobra = 0;
let t = 0; // relógio da imagem: o mar continua mexendo com o jogo parado
function quadro(agora) {
  requestAnimationFrame(quadro);
  const real = Math.max(0, agora - anterior) / 1000;
  const dt = Math.min(0.05, real);
  palco.medir((agora - anterior) / 1000);
  anterior = agora;
  t += dt;
  if (modo === 'jogando') {
    sobra += dt;
    const entrada = controles.ler();
    while (sobra >= PASSO && modo === 'jogando') {
      sobra -= PASSO;
      passo(mundo, entrada, PASSO);
      tratarEventos();
    }
  } else if (modo === 'duelo') {
    // o mar é de todos: quadro lento não atrasa o relógio
    sobra += Math.min(0.2, real);
    const entrada = tela.aberta() ? PARADO : controles.ler();
    while (sobra >= PASSO) {
      sobra -= PASSO;
      sessao?.passo(entrada, PASSO);
      tratarEventos();
    }
    if (sessao) vigiarDuelo(Math.min(0.5, real));
  } else if (modo === 'campanha') campanha.quadro(dt, real);
  palco.erguer(modo === 'duelo' && tela.qual() === 'escolha' && innerHeight > innerWidth ? 0.22 : 0);
  const jogando = modo === 'jogando' || (modo === 'duelo' && !tela.aberta()) || (modo === 'campanha' && campanha.pilotando());
  const chefe = sessao?.parada ? sessao.jogadores.find((j) => j.id === 1)?.nome ?? '' : '';
  palco.enquadrar(mundo, dt);
  tela.atualizar(mundo, dt, jogando ? controles.direcional() : null, chefe);
  for (const p of partes) p.atualizar(mundo, dt, t);
  palco.desenhar();
}

// no duelo não há pausa: a sessão só fica sabendo que a tela se escondeu
document.addEventListener('visibilitychange', () => {
  if (modo === 'campanha') campanha.escondeu(document.hidden);
  else if (sessao) sessao.ausente(document.hidden);
  else if (document.hidden) pausar();
});
// com amigo do outro lado, perder o foco não para o mar: só esconder o jogo
addEventListener('blur', () => { if (!sessao && modo !== 'campanha') pausar(); });
// há aparelho que não devolve o 'focus' (depois da folha de compartilhar, por exemplo): um toque basta
addEventListener('pointerdown', () => {
  if (document.hidden) return;
  sessao?.ausente(false);
  if (modo === 'campanha') campanha.voltou();
});
// no iPhone só o fim do toque libera áudio
for (const gesto of ['pointerdown', 'pointerup', 'click']) addEventListener(gesto, () => som.acordar());
addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); pausar(); });

abrirMenu();
// compila também o que nasce invisível (onda, chuva, anel do tesouro), para não engasgar na primeira vez
palco.renderizador.compile(palco.cena, palco.camera);
// quem chega por link vai direto para a sala
if (!nome) tela.batismo('');
else if (convite) { abrirPorto(); conectar(convite); } else if (conviteCampanha) abrirCampanha(conviteCampanha);
requestAnimationFrame(quadro);
