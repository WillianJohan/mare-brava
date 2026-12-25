// Ilha do Tesouro: de tempos em tempos uma ilha vale ouro para quem ficar em volta dela.
import { nascer, pontoNoAnel } from './inimigos.js';
import { soltar } from './coleta.js';
import { emCoop } from './duelo.js';
import { revezar, vivos } from './frota.js';
import { VOLTA } from './geometria.js';
import { xpParaSubir } from './progresso.js';

const HORARIOS = [90, 290, 430, 580];
const PRAZO = 50;
const ENCHE = 11; // segundos dentro do círculo
const ESVAZIA = 30;
const LEVA = 5;
const PEROLAS = 30;
const SOBRA = 4; // segundos que o resultado fica no mar

export function passoTesouro(mundo, dt) {
  const agenda = (mundo.roteiro.tesouro ??= { horarios: HORARIOS.map((t) => t + mundo.sorte.entre(-5, 15)), leva: 0, anunciou: false, fim: 0 });
  const t = mundo.tesouro;
  if (!t) {
    if (agenda.horarios.length && mundo.tempo >= agenda.horarios[0]) surgir(mundo, agenda);
    return;
  }
  t.idade += dt;
  if (t.estado !== 'ativa') {
    if ((agenda.fim -= dt) <= 0) mundo.tesouro = null;
    return;
  }
  const perto = vivos(mundo).filter((j) => (!mundo.duelo || j.protegido <= 0) && Math.hypot(j.x - t.x, j.z - t.z) <= t.raio);
  t.disputa = perto.length > 1 && !emCoop(mundo); // dois navios no círculo: ninguém avança
  const [j] = perto;
  t.dentro = !!j;
  if (!j) t.progresso = Math.max(0, t.progresso - dt / ESVAZIA);
  else if (!t.disputa) {
    // quem chega depois primeiro desmancha o que o outro juntou
    if (t.quem !== j.id && !emCoop(mundo) && t.progresso > 0) t.progresso = Math.max(0, t.progresso - (3 * dt) / ENCHE);
    else { t.quem = j.id; t.progresso = Math.min(1, t.progresso + dt / ENCHE); }
    mundo.jogador = j;
  }
  t.resta = Math.max(0, t.resta - dt);
  if (t.progresso >= 1 - 1e-9) return conquistar(mundo, agenda, t);
  if (t.resta <= 0) {
    t.estado = 'perdida';
    agenda.fim = SOBRA;
    mundo.eventos.push({ tipo: 'tesouro-perdido', x: t.x, z: t.z });
    return;
  }
  agenda.leva -= dt;
  if (t.dentro && agenda.leva <= 0) defender(mundo, agenda);
}

function surgir(mundo, agenda) {
  revezar(mundo);
  // chefe recém-chegado: deixa a briga começar antes
  if (mundo.inimigos.some((i) => i.chefe && i.idade < 15)) return;
  const j = mundo.jogador;
  const limite = mundo.config.mapa.raio - mundo.config.mapa.avisoMinas;
  const servem = mundo.ilhas.filter((i) => Math.hypot(i.x, i.z) + i.raio + 10 < limite);
  const perto = servem.filter((i) => { const d = Math.hypot(i.x - j.x, i.z - j.z); return d >= 30 && d <= 90; });
  const erro = (i) => Math.abs(Math.hypot(i.x - j.x, i.z - j.z) - 60);
  const ilha = perto.length ? perto[mundo.sorte.inteiro(perto.length)] : servem.sort((a, b) => erro(a) - erro(b))[0];
  agenda.horarios.shift();
  if (!ilha) return;
  mundo.tesouro = { ilha, x: ilha.x, z: ilha.z, raio: ilha.raio + 10, progresso: 0, dentro: false, disputa: false, quem: 0, resta: PRAZO, estado: 'ativa', idade: 0 };
  agenda.leva = 0;
  agenda.anunciou = false;
  mundo.eventos.push({ tipo: 'tesouro-surgiu', x: ilha.x, z: ilha.z });
}

// piratas que vêm defender, mais fortes com o passar da partida
function defender(mundo, agenda) {
  agenda.leva = LEVA;
  const t = mundo.tempo;
  const tipos = t < 180 ? ['jangada', 'jangada'] : t < 360 ? ['jangada', 'jangada', 'bote'] : ['corsario', 'jangada', 'jangada'];
  for (const tipo of tipos) nascer(mundo, tipo, pontoNoAnel(mundo, mundo.jogador.rumo, 2.4, 28, 36));
  if (!agenda.anunciou) mundo.eventos.push({ tipo: 'onda', texto: 'Piratas defendendo o tesouro!' });
  agenda.anunciou = true;
}

function conquistar(mundo, agenda, t) {
  t.estado = 'conquistada';
  t.progresso = 1;
  agenda.fim = SOBRA;
  const { config, nivel, sorte, jogador: j } = mundo;
  // uns dois níveis em pérolas
  const total = (xpParaSubir(config, nivel) + xpParaSubir(config, nivel + 1)) / j.atributos.experiencia;
  abrirEspaco(mundo, PEROLAS + 2);
  const de = t.ilha.raio + 1.5;
  for (let k = 0; k < PEROLAS; k++) {
    const a = ((k + sorte.entre(0, 0.8)) / PEROLAS) * VOLTA;
    const d = sorte.entre(de, t.raio);
    soltarNovo(mundo, t.x + Math.cos(a) * d, t.z + Math.sin(a) * d, total / PEROLAS);
  }
  const paraONavio = Math.atan2(j.z - t.z, j.x - t.x);
  for (const [tipo, desvio] of [['cura', -0.35], ['bau', 0.35]]) {
    soltar(mundo, tipo, t.x + Math.cos(paraONavio + desvio) * (de + 2), t.z + Math.sin(paraONavio + desvio) * (de + 2));
  }
  mundo.eventos.push({ tipo: 'tesouro-conquistado', x: t.x, z: t.z, raio: t.raio });
}

const soltarNovo = (mundo, x, z, valor) => mundo.coletaveis.push({ id: mundo.novoId(), tipo: 'xp', x, z, valor, puxado: false, idade: 0 });

// mar cheio: junta as pérolas mais antigas numa só para as do tesouro aparecerem
function abrirEspaco(mundo, quantas) {
  let sobra = mundo.coletaveis.length + quantas - mundo.config.coleta.limite;
  if (sobra <= 0) return;
  const guarda = mundo.coletaveis.find((c) => c.tipo === 'xp');
  if (!guarda) return;
  mundo.coletaveis = mundo.coletaveis.filter((c) => {
    if (sobra <= 0 || c === guarda || c.tipo !== 'xp') return true;
    sobra--;
    guarda.valor += c.valor;
    return false;
  });
}
