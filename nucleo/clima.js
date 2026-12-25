// Chuva, tempestade com raios e ondas gigantes, numa agenda sorteada por partida.
import { INIMIGOS } from './dados/inimigos.js';
import { navioPorId } from './dados/navios.js';
import { ferirInimigo, ferirJogador } from './dano.js';
import { cadaNavio, revezar } from './frota.js';
import { VOLTA, diferenca, limitar } from './geometria.js';
import { EMBALO } from './jogador.js';
import { criarZona } from './projetil.js';

const MUDA = 0.3; // quanto a força da chuva anda por segundo
const RAIO = { raio: 3.5, aviso: 1.5, dano: 18 };
const ONDA = {
  velocidade: 16, comprimento: 70, altura: 5, aviso: 3, nasce: 60, percurso: 140,
  dano: 18, empurrao: 16, proa: (40 * Math.PI) / 180,
  espera: 40, intervalo: 25, // prazo para o chefe morrer e respiro entre duas
};
export const FOLGA_DAS_MINAS = 25;

// os horários das ondas já ficam fora dos 20 s em volta de cada chefe (240, 360, 480, 720)
function sortearAgenda(sorte) {
  const periodo = (tipo, inicio, duracao) => ({ tipo, inicio, fim: inicio + duracao });
  const periodos = [periodo('chuva', sorte.entre(80, 150), sorte.entre(60, 90)), periodo('tempestade', sorte.entre(270, 450), 40)];
  if (sorte.proximo() < 0.6) periodos.push(periodo('chuva', sorte.entre(510, 610), sorte.entre(60, 90)));
  const ondas = [sorte.entre(150, 170), sorte.entre(390, 445)];
  if (sorte.proximo() < 0.6) ondas.push(sorte.entre(510, 680));
  return { periodos, ondas, raio: 0, raios: 0 };
}

export function passoClima(mundo, dt) {
  const agenda = (mundo.roteiro.clima ??= sortearAgenda(mundo.sorte));
  const clima = mundo.clima;
  const t = mundo.tempo;
  const atual = agenda.periodos.find((p) => t >= p.inicio && t < p.fim);
  if (atual && atual.tipo !== clima.tipo) clima.tipo = atual.tipo;
  clima.forca = limitar(clima.forca + (atual ? MUDA : -MUDA) * dt, 0, 1);
  if (!atual && clima.forca === 0) clima.tipo = '';
  const comChefe = mundo.inimigos.some((i) => i.chefe);
  if (atual?.tipo === 'tempestade' && clima.forca > 0.5) passoRaios(mundo, agenda, dt, comChefe);
  const marcada = agenda.ondas[0];
  if (t >= marcada && t >= (agenda.livre ?? 0) && (!comChefe || t >= marcada + ONDA.espera)) {
    agenda.ondas.shift();
    agenda.livre = t + ONDA.intervalo;
    criarOnda(mundo, mundo.sorte.entre(0, VOLTA));
  }
  passoOndas(mundo, dt);
}

// um em cada três cai onde o navio vai estar; os outros, em volta
function passoRaios(mundo, agenda, dt, comChefe) {
  if ((agenda.raio -= dt) > 0) return;
  revezar(mundo);
  agenda.raio = mundo.sorte.entre(0.55, 0.95) * (comChefe ? 2 : 1);
  const { jogador: j, sorte } = mundo;
  const nele = agenda.raios++ % 3 === 0;
  const a = sorte.entre(0, VOLTA);
  const d = nele ? sorte.entre(0, 3) : sorte.entre(8, 28);
  criarZona(mundo, {
    tipo: 'aviso', dono: 'inimigo', x: j.x + (nele ? j.vx * RAIO.aviso : 0) + Math.cos(a) * d, z: j.z + (nele ? j.vz * RAIO.aviso : 0) + Math.sin(a) * d,
    raio: RAIO.raio, duracao: RAIO.aviso, dano: RAIO.dano, fonte: 'relampago', relampago: 60 + mundo.tempo * 0.1,
  });
}

// `rumo` é a direção em que ela anda; nasce do lado oposto, apontada para o navio
export function criarOnda(mundo, rumo) {
  revezar(mundo);
  const j = mundo.jogador;
  const onda = {
    id: mundo.novoId(), x: j.x - Math.cos(rumo) * ONDA.nasce, z: j.z - Math.sin(rumo) * ONDA.nasce, rumo,
    comprimento: ONDA.comprimento, velocidade: ONDA.velocidade, altura: ONDA.altura, idade: 0, aviso: ONDA.aviso,
    percorrido: 0, passou: new Set(), pegos: new Set(),
  };
  mundo.ondas.push(onda);
  mundo.eventos.push({ tipo: 'onda-gigante', x: onda.x, z: onda.z, rumo });
  return onda;
}

function passoOndas(mundo, dt) {
  if (!mundo.ondas.length) return;
  for (const o of mundo.ondas) {
    o.idade += dt;
    if (o.aviso > 0) { o.aviso = Math.max(0, o.aviso - dt); continue; }
    const andou = o.velocidade * dt;
    o.x += Math.cos(o.rumo) * andou;
    o.z += Math.sin(o.rumo) * andou;
    o.percorrido += andou;
    cadaNavio(mundo, (j) => { if (!o.passou.has(j.id) && alcancou(o, j)) { o.passou.add(j.id); baterNoNavio(mundo, o); } });
    for (const i of mundo.inimigos) {
      if (i.chefe || i.tipo === 'tentaculo' || i.vida <= 0 || i.intangivel || INIMIGOS[i.tipo].voa || o.pegos.has(i.id) || !alcancou(o, i)) continue;
      o.pegos.add(i.id);
      ferirInimigo(mundo, i, 25 + mundo.tempo * 0.08, { silencioso: true });
      i.ex += Math.cos(o.rumo) * 30;
      i.ez += Math.sin(o.rumo) * 30;
      if (mundo.estado !== 'jogando') return;
    }
  }
  mundo.ondas = mundo.ondas.filter((o) => o.percorrido < ONDA.percurso);
}

// a crista acabou de chegar no corpo
function alcancou(o, corpo) {
  const c = Math.cos(o.rumo);
  const s = Math.sin(o.rumo);
  const dx = corpo.x - o.x;
  const dz = corpo.z - o.z;
  const frente = dx * c + dz * s;
  return frente <= 1.5 && frente > -4 && Math.abs(dz * c - dx * s) <= o.comprimento / 2;
}

function baterNoNavio(mundo, o) {
  const j = mundo.jogador;
  const { raio } = mundo.config.mapa;
  const longe = Math.hypot(j.x, j.z);
  const torto = Math.abs(diferenca(j.rumo, o.rumo));
  if (torto <= ONDA.proa || torto >= Math.PI - ONDA.proa) {
    // embalo, só se ele não levar até a faixa das minas
    const alcance = navioPorId(j.navio).velocidade * j.atributos.velocidade * EMBALO * 2.5;
    const adiante = Math.hypot(j.x + Math.cos(j.rumo) * alcance, j.z + Math.sin(j.rumo) * alcance);
    if (adiante + j.largura / 2 < raio - mundo.config.mapa.avisoMinas) j.vento = Math.max(j.vento, 2.5);
    mundo.eventos.push({ tipo: 'onda-surfada', x: j.x, z: j.z });
    return;
  }
  mundo.eventos.push({ tipo: 'onda-bateu', x: j.x, z: j.z });
  ferirJogador(mundo, ONDA.dano, 'onda');
  const limite = raio - FOLGA_DAS_MINAS;
  if (longe + j.largura / 2 >= limite) return;
  let px = Math.cos(o.rumo) * ONDA.empurrao;
  let pz = Math.sin(o.rumo) * ONDA.empurrao;
  // o empurrão se gasta em uns v/deriva metros: se isso passaria do limite, tira a parte para fora
  if (longe + j.largura / 2 + ONDA.empurrao / mundo.config.jogador.deriva >= limite) {
    const fora = (px * j.x + pz * j.z) / longe;
    if (fora > 0) { px -= (j.x / longe) * fora; pz -= (j.z / longe) * fora; }
  }
  j.vx += px;
  j.vz += pz;
}
