// Junta tudo: laço do jogo, eventos e troca de telas.
import { criarMundo, passo } from '../nucleo/mundo.js';
import { escolherOpcao, trocarOpcoes } from '../nucleo/progresso.js';
import { criarPalco } from './cena/base.js';
import { criarBichos } from './cena/bichos.js';
import { criarCenario } from './cena/cenario.js';
import { criarClima } from './cena/clima.js';
import { criarEfeitos } from './cena/efeitos.js';
import { criarMar } from './cena/mar.js';
import { criarNavio } from './cena/navio.js';
import { criarTiros } from './cena/tiros.js';
import { criarControles } from './controles.js';
import { criarInterface } from './interface/interface.js';
import { guardar, ler } from './memoria.js';
import { criarSom } from './som.js';

const PASSO = 1 / 60;
const canvas = document.getElementById('jogo');
const palco = criarPalco(canvas);
const controles = criarControles(canvas);
const som = criarSom();
const partes = [criarClima, criarMar, criarCenario, criarNavio, criarBichos, criarTiros, criarEfeitos].map((criar) => criar(palco));

let nome = ler('nome', '');
// cada nome tem os seus recordes, mesmo dividindo o aparelho
const chaveRecorde = () => `mar:${nome}`;

let mundo;
let modo = 'porto'; // porto | jogando | parado (com tela por cima)

function trocarMundo(navio) {
  mundo = criarMundo({ navio });
  globalThis.partida = mundo; // para testes e para espiar no console
  for (const p of partes) p.recomecar(mundo);
}
function abrirPorto(navio = ler('navio', 'andorinha')) {
  modo = 'porto';
  trocarMundo(navio);
  palco.modoPorto(true);
  som.musica('porto');
  tela.porto({ nome, navio, recordes: ler(chaveRecorde(), {}) });
}
function continuar() {
  tela.fechar();
  controles.soltarTudo();
  modo = 'jogando';
}

const tela = criarInterface({
  // o porto mostra o navio escolhido na própria cena 3D
  verNavio(id) { guardar('navio', id); trocarMundo(id); },
  jogar(id) {
    som.acordar();
    guardar('navio', id);
    trocarMundo(id);
    palco.modoPorto(false);
    som.musica('partida');
    continuar();
  },
  escolher(indice, encaixe) { if (escolherOpcao(mundo, indice, encaixe)) continuar(); },
  trocar() { if (trocarOpcoes(mundo)) tela.escolha(mundo); },
  pausar, continuar,
  // quem entra só diz como se chama; fica guardado no aparelho
  batizar(novo) { nome = novo; guardar('nome', nome); abrirPorto(); },
  sair: () => abrirPorto(mundo.jogador.navio),
  som: { ligado: som.ligado, alternar: som.alternar },
});

function pausar() {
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
    for (const p of partes) p.reagir(e, mundo);
    tela.reagir(e, mundo);
    if (e.tipo === 'cartas' || e.tipo === 'bau') { modo = 'parado'; tela.escolha(mundo); }
    if (e.tipo === 'fim') terminar();
  }
}

let anterior = performance.now();
let sobra = 0;
let t = 0; // relógio da imagem: o mar continua mexendo com o jogo parado
function quadro(agora) {
  requestAnimationFrame(quadro);
  const dt = Math.min(0.05, Math.max(0, agora - anterior) / 1000);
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
  }
  tela.atualizar(mundo, dt, modo === 'jogando' ? controles.direcional() : null);
  palco.enquadrar(mundo, dt, t);
  for (const p of partes) p.atualizar(mundo, dt, t);
  palco.desenhar();
}

document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(); });
addEventListener('blur', pausar);
// no iPhone só o fim do toque libera áudio
for (const gesto of ['pointerdown', 'pointerup', 'click']) addEventListener(gesto, () => som.acordar());
addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); pausar(); });

abrirPorto();
// compila também o que nasce invisível (onda, chuva, anel do tesouro), para não engasgar na primeira vez
palco.renderizador.compile(palco.cena, palco.camera);
if (!nome) tela.batismo('');
requestAnimationFrame(quadro);
