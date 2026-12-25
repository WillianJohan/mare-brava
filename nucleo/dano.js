// Todo dano, cura e morte passa por aqui.
import { INIMIGOS } from './dados/inimigos.js';
import { soltar } from './coleta.js';
import { antesDeSofrer, aoAcertar, aoMatar, aoSofrer, danoExtra, vezesDoCritico } from './poderes.js';
import { carregarPorBicho, carregarPorDano } from './furias.js';
import { aoFerirComTijolo, aoMatarComTijolo } from './campanha/tijolos.js';
import { segurarNaVida } from './campanha/passivos.js';
import { abrirBau } from './progresso.js';
import { afundar, emCoop, ferirNavio, repartirColheita, vencerJuntos } from './duelo.js';

const PUXAO = 4.2;
const VIDA_DE_FORTE = 100;
const FOLGA_DO_GELO = 1.4; // segundos sem congelar de novo

// opcoes: { elemento: 'fogo'|'gelo', raio: bool, duracao, lentidao, empurrao, de: {x,z}, filhos, eco, t: tijolos do ramo }
export function ferirInimigo(mundo, i, dano, opcoes = {}) {
  if (i.navio) { ferirNavio(mundo, i.navio, dano, opcoes); return; }
  if (i.vida <= 0 || i.intangivel) return;
  const { atributos } = mundo.jogador;
  const cru = dano; // os tijolos põem o elemento deles: recebem o golpe sem o desta arma
  if (opcoes.elemento === 'fogo') dano *= atributos.fogo;
  if (opcoes.raio) dano *= atributos.raio;
  const critico = mundo.sorte.proximo() < atributos.critico;
  const final = Math.max(1, dano * danoExtra(mundo.jogador) * (critico ? vezesDoCritico(mundo.jogador) : 1) * (i.resistencia ?? 1) * (i.marca > mundo.tempo ? i.marcaFator : 1));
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
  if (opcoes.elemento === 'fogo') { i.fogo = Math.max(i.fogo, opcoes.duracao ?? 2.5); i.danoFogo = Math.max(i.danoFogo, dano * 0.6); i.autorFogo = mundo.jogador.id; }
  if (opcoes.elemento === 'gelo') congelar(mundo, i, opcoes);
  if (opcoes.lentidao) { i.lento = Math.max(i.lento, opcoes.elemento === 'gelo' ? (opcoes.duracao ?? 1.5) * atributos.gelo : 0.3); i.fatorLento = 1 - opcoes.lentidao * (i.chefe ? 0.4 : 1); }
  if (!opcoes.silencioso) mundo.eventos.push({ tipo: 'acerto', x: i.x, z: i.z, dano: final, critico, inimigo: i.tipo });
  if (!opcoes.eco && !opcoes.silencioso && i.vida > 0) aoAcertar(mundo, i, final, critico);
  if (opcoes.t && !opcoes.eco) aoFerirComTijolo(mundo, i, cru, opcoes.t);
  if (i.vida <= 0 && !i.morto) {
    i.morto = true;
    morrer(mundo, i, opcoes.elo);
    if (opcoes.t && !opcoes.eco) aoMatarComTijolo(mundo, i, cru, opcoes.t);
  }
}

// só os fracos viram gelo, e com uma folga depois de derreter; os fortes ficam lentos (pela lentidão do golpe)
function congelar(mundo, i, { duracao = 1.5, filhos = 0, danoFilhos = 0 }) {
  // gelo sem lascas não apaga as de quem congelou antes
  if (filhos >= i.estilhaca || i.gelo <= 0) Object.assign(i, { estilhaca: filhos, danoLasca: danoFilhos, autorGelo: mundo.jogador.id });
  if (i.chefe) { i.gelo = Math.max(i.gelo, 0.4); return; }
  if (i.elite || INIMIGOS[i.tipo].vida >= VIDA_DE_FORTE || mundo.tempo < i.livreDoGelo) return;
  i.gelo = duracao * mundo.jogador.atributos.gelo;
  i.livreDoGelo = mundo.tempo + i.gelo + FOLGA_DO_GELO;
}

// a proa engoliu: some inteiro, sem gastar o que deixaria ao morrer (choque da água-viva)
export function engolir(mundo, i) {
  if (i.vida <= 0 || i.morto) return;
  i.vida = 0;
  i.morto = i.engolido = true;
  morrer(mundo, i);
}

// `elo`: quantas explosões em cadeia vieram antes (Bicho-bomba)
function morrer(mundo, i, elo) {
  const dados = INIMIGOS[i.tipo];
  mundo.abates++;
  if (i.engolido) mundo.eventos.push({ tipo: 'engoliu', x: i.x, z: i.z, inimigo: i.tipo, raio: i.raio });
  else mundo.eventos.push({ tipo: 'morte', x: i.x, z: i.z, inimigo: i.tipo, raio: i.raio, elite: i.elite, chefe: !!dados.chefe, congelado: i.gelo > 0 });
  if (dados.chefe) {
    mundo.chefesVencidos++;
    mundo.eventos.push({ tipo: 'chefe-morto', inimigo: i.tipo });
    if (i.final && !mundo.fase) { terminar(mundo, 'vitoria'); return; } // na fase quem encerra é o objetivo
  }
  carregarPorBicho(mundo, i);
  aoMatar(mundo, i, elo);
  if (dados.xp) soltar(mundo, 'xp', i.x, i.z, dados.xp * (mundo.mar.xp ?? 1));
  // em fase não há baú: a elite dá uma carta boa na hora, a cada um do time
  if (mundo.fase && (dados.chefe || i.elite)) repartirColheita(mundo, () => abrirBau(mundo));
  else if (dados.chefe || i.elite) soltar(mundo, 'bau', i.x, i.z);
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
  const final = antesDeSofrer(mundo, Math.max(1, dano - j.armadura));
  if (final <= 0) return true;
  j.vida -= final;
  j.invulneravel = mundo.config.jogador.invulneravel;
  mundo.eventos.push({ tipo: 'dano-jogador', dano: final, x: j.x, z: j.z, fonte, quem: j.id });
  aoSofrer(mundo, final);
  carregarPorDano(mundo, final);
  segurarNaVida(mundo, j);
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
  if (mundo.estado === 'fim' || (mundo.vencida && resultado !== 'vitoria')) return;
  if (emCoop(mundo) && resultado === 'vitoria') { vencerJuntos(mundo); return; }
  if (mundo.duelo) { afundar(mundo, resultado === 'minas' ? 'minas' : mundo.algoz); return; }
  mundo.estado = 'fim';
  mundo.resultado = resultado;
  if (resultado !== 'vitoria') mundo.jogador.vida = 0;
  mundo.eventos.push({ tipo: 'fim', resultado, x: mundo.jogador.x, z: mundo.jogador.z });
}
