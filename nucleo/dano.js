// Todo dano, cura e morte passa por aqui.
import { INIMIGOS } from './dados/inimigos.js';
import { soltar } from './coleta.js';
import { afundar, emCoop, ferirNavio, vencerJuntos } from './duelo.js';

const PUXAO = 4.2;
const VIDA_DE_FORTE = 100;
const FOLGA_DO_GELO = 1.4; // segundos sem congelar de novo

// opcoes: { elemento: 'fogo'|'gelo', duracao, lentidao, empurrao, de: {x,z}, filhos }
export function ferirInimigo(mundo, i, dano, opcoes = {}) {
  if (i.navio) { ferirNavio(mundo, i.navio, dano, opcoes); return; }
  if (i.vida <= 0 || i.intangivel) return;
  const critico = mundo.sorte.proximo() < mundo.jogador.atributos.critico;
  const final = Math.max(1, dano * (critico ? 2 : 1) * (i.resistencia ?? 1));
  i.vida -= final;
  i.piscar = 0.12;
  mundo.danoCausado += final;
  if (opcoes.empurrao && opcoes.de && !i.chefe) {
    // empurrão negativo é puxão: traz quase até o casco, de longe ou de perto
    const puxa = opcoes.empurrao < 0;
    const de = puxa ? mundo.jogador : opcoes.de;
    const d = Math.hypot(i.x - de.x, i.z - de.z) || 1;
    const vao = Math.max(0, d - i.raio - mundo.jogador.raio);
    const forca = puxa ? -vao * PUXAO * (i.elite ? 0.5 : 1) : opcoes.empurrao / Math.max(1, i.raio);
    i.ex += ((i.x - de.x) / d) * forca;
    i.ez += ((i.z - de.z) / d) * forca;
  }
  if (opcoes.elemento === 'fogo') { i.fogo = Math.max(i.fogo, opcoes.duracao ?? 2.5); i.danoFogo = Math.max(i.danoFogo, dano * 0.6); }
  if (opcoes.elemento === 'gelo') congelar(mundo, i, opcoes);
  if (opcoes.lentidao) { i.lento = Math.max(i.lento, opcoes.elemento === 'gelo' ? opcoes.duracao ?? 1.5 : 0.3); i.fatorLento = 1 - opcoes.lentidao * (i.chefe ? 0.4 : 1); }
  if (!opcoes.silencioso) mundo.eventos.push({ tipo: 'acerto', x: i.x, z: i.z, dano: final, critico, inimigo: i.tipo });
  if (i.vida <= 0) morrer(mundo, i);
}

// só os fracos viram gelo, e com uma folga depois de derreter; os fortes ficam lentos (pela lentidão do golpe)
function congelar(mundo, i, { duracao = 1.5, filhos = 0 }) {
  i.estilhaca = filhos;
  if (i.chefe) { i.gelo = Math.max(i.gelo, 0.4); return; }
  if (i.elite || INIMIGOS[i.tipo].vida >= VIDA_DE_FORTE || mundo.tempo < i.livreDoGelo) return;
  i.gelo = duracao;
  i.livreDoGelo = mundo.tempo + duracao + FOLGA_DO_GELO;
}

function morrer(mundo, i) {
  const dados = INIMIGOS[i.tipo];
  mundo.abates++;
  mundo.eventos.push({ tipo: 'morte', x: i.x, z: i.z, inimigo: i.tipo, raio: i.raio, elite: i.elite, chefe: !!dados.chefe, congelado: i.gelo > 0 });
  if (dados.chefe) {
    mundo.chefesVencidos++;
    mundo.eventos.push({ tipo: 'chefe-morto', inimigo: i.tipo });
    if (i.final) { terminar(mundo, 'vitoria'); return; }
  }
  if (dados.xp) soltar(mundo, 'xp', i.x, i.z, dados.xp);
  if (dados.chefe || i.elite) soltar(mundo, 'bau', i.x, i.z);
  else {
    const s = mundo.sorte.proximo();
    if (s < 0.018) soltar(mundo, 'cura', i.x, i.z);
    else if (s < 0.022) soltar(mundo, 'ima', i.x, i.z);
    else if (s < 0.026) soltar(mundo, 'vento', i.x, i.z);
    else if (s < 0.029) soltar(mundo, 'bomba', i.x, i.z);
  }
}

export function ferirJogador(mundo, dano, fonte = '') {
  const j = mundo.jogador;
  if (j.invulneravel > 0 || j.protegido > 0 || j.afundado > 0 || mundo.estado !== 'jogando') return false;
  const final = Math.max(1, dano - j.armadura);
  j.vida -= final;
  j.invulneravel = mundo.config.jogador.invulneravel;
  mundo.eventos.push({ tipo: 'dano-jogador', dano: final, x: j.x, z: j.z, fonte, quem: j.id });
  if (j.vida <= 0) { mundo.algoz = fonte; terminar(mundo, 'naufragio'); }
  return true;
}

export function curar(mundo, valor) {
  const j = mundo.jogador;
  const antes = j.vida;
  j.vida = Math.min(j.vidaMax, j.vida + valor);
  if (j.vida - antes >= 1) mundo.eventos.push({ tipo: 'cura', valor: Math.round(j.vida - antes), x: j.x, z: j.z });
}

export function terminar(mundo, resultado) {
  if (mundo.estado === 'fim') return;
  if (emCoop(mundo) && resultado === 'vitoria') { vencerJuntos(mundo); return; }
  if (mundo.duelo) { afundar(mundo, resultado === 'minas' ? 'minas' : mundo.algoz); return; }
  mundo.estado = 'fim';
  mundo.resultado = resultado;
  if (resultado !== 'vitoria') mundo.jogador.vida = 0;
  mundo.eventos.push({ tipo: 'fim', resultado, x: mundo.jogador.x, z: mundo.jogador.z });
}
