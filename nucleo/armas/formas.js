// Uma função por `forma` de dados/modulos.js. Forma nova é um item em FORMAS.
// Cada uma recebe ({ mundo, encaixe, modulo, dados, n }, dt) e cuida da própria recarga.
import { ferirInimigo } from '../dano.js';
import { VOLTA, diferenca, limitar, noMundo } from '../geometria.js';
import { ritmo, tem } from '../poderes.js';
import { alvos, disparar, explodir, incendiar, maisPerto, semear } from './comum.js';

const ESPERA_SEM_ALVO = 0.06;
const INTERVALO_RAJADA = 0.09;
const SALTO_DO_RAIO = 9;
const ESPERA_DO_ECO = 0.2;

// conta a recarga e chama `atirar`; se ela não achar o que fazer, tenta de novo logo
function recarregar({ mundo, modulo, n }, dt, atirar) {
  const { estado } = modulo;
  if (estado.ecos > 0 && (estado.ecoEm -= dt) <= 0) { estado.ecos--; estado.ecoEm = ESPERA_DO_ECO; atirar(); }
  modulo.recarga -= dt * ritmo(mundo.jogador);
  if (modulo.recarga > 0) return;
  if (!atirar()) { modulo.recarga = ESPERA_SEM_ALVO; return; }
  modulo.recarga = n.recarga;
  // carta Eco: de tantos em tantos disparos, um se repete
  const eco = tem(mundo.jogador, 'eco');
  if (!eco) return;
  estado.tiros = (estado.tiros ?? 0) + 1;
  if (estado.tiros % [5, 4, 3, 3][eco - 1] === 0) { estado.ecos = eco === 4 ? 2 : 1; estado.ecoEm = ESPERA_DO_ECO; }
}

const avisarTiro = ({ mundo, encaixe, modulo }, o, rumo) =>
  mundo.eventos.push({ tipo: 'tiro', arma: modulo.id, encaixe: encaixe.id, x: o.x, z: o.z, rumo, evoluido: modulo.evoluido });

// para onde o encaixe aponta; o `ambos` tem os dois bordos
function direcoes({ mundo, encaixe }) {
  const { rumo } = mundo.jogador;
  return encaixe.ambos ? [rumo + Math.abs(encaixe.angulo), rumo - Math.abs(encaixe.angulo)] : [rumo + encaixe.angulo];
}

function noSetor(o, i, centro, arco) {
  if (arco >= VOLTA - 0.01) return true;
  const d = Math.hypot(i.x - o.x, i.z - o.z);
  if (d <= i.raio) return true;
  return Math.abs(diferenca(centro, Math.atan2(i.z - o.z, i.x - o.x))) <= arco / 2 + Math.asin(i.raio / d) * 0.5;
}

// quanto maior, melhor alvo
const PREFERENCIAS = {
  perto: (o, i) => i.raio - Math.hypot(i.x - o.x, i.z - o.z),
  forte: (o, i) => (i.chefe ? 2e7 : i.elite ? 1e7 : 0) + i.vida - Math.hypot(i.x - o.x, i.z - o.z) * 0.001,
  grupo: (o, i, ctx) => alvos(ctx.mundo, i.x, i.z, ctx.n.area).length - Math.hypot(i.x - o.x, i.z - o.z) * 0.001,
};
const AMOSTRAS_DE_GRUPO = 24;

// melhor alvo ao alcance e dentro do arco, somando os dois bordos quando for o caso
function mirar(ctx, o) {
  const { n, dados } = ctx;
  const preferencia = n.preferencia ?? dados.preferencia;
  const nota = PREFERENCIAS[preferencia ?? 'perto'];
  const perto = alvos(ctx.mundo, o.x, o.z, n.alcance);
  if (!perto.length) return null;
  const salto = preferencia === 'grupo' ? Math.max(1, Math.ceil(perto.length / AMOSTRAS_DE_GRUPO)) : 1;
  let melhor = null;
  for (const centro of direcoes(ctx)) {
    for (let k = 0; k < perto.length; k += salto) {
      const i = perto[k];
      if (!noSetor(o, i, centro, n.arco ?? VOLTA)) continue;
      const valor = nota(o, i, ctx);
      if (!melhor || valor > melhor.valor) melhor = { alvo: i, centro, valor };
    }
  }
  return melhor;
}

// onde o alvo vai estar quando o tiro chegar
function prever(o, alvo, velocidade) {
  const t = Math.min(1.2, Math.hypot(alvo.x - o.x, alvo.z - o.z) / velocidade);
  const v = alvo.gelo > 0 ? 0 : (alvo.vel ?? 0) * (alvo.lento > 0 ? alvo.fatorLento : 1);
  return { x: alvo.x + Math.cos(alvo.rumo) * v * t, z: alvo.z + Math.sin(alvo.rumo) * v * t };
}

// --- bala ---

function salva(ctx, o, mira, quantos) {
  const { mundo, n, dados, modulo } = ctx;
  const ponto = prever(o, mira.alvo, n.velocidade);
  let rumo = Math.atan2(ponto.z - o.z, ponto.x - o.x);
  if ((n.arco ?? VOLTA) < VOLTA - 0.01) rumo = mira.centro + limitar(diferenca(mira.centro, rumo), -n.arco / 2, n.arco / 2);
  // carta Bala a mais: a comum dá um tiro extra em disparo sim, disparo não; rara e épica também atiram para trás
  const extra = tem(mundo.jogador, 'extra');
  if (extra === 1 && (modulo.estado.par = !modulo.estado.par)) quantos++;
  const atras = Math.max(0, extra - 2);
  for (let k = 0; k < quantos + atras; k++) {
    const lugar = quantos > 1 ? k / (quantos - 1) - 0.5 : 0;
    let direcao = rumo;
    let lado = 0;
    if (n.leque) direcao += n.leque * lugar + mundo.sorte.entre(-0.04, 0.04);
    else lado = (k - (quantos - 1) / 2) * 0.9;
    if (k >= quantos) { direcao = rumo + Math.PI + (k - quantos) * 0.2; lado = 0; }
    disparar(mundo, {
      tipo: dados.projetil, x: o.x - Math.sin(rumo) * lado, z: o.z + Math.cos(rumo) * lado, rumo: direcao,
      vx: Math.cos(direcao) * n.velocidade, vz: Math.sin(direcao) * n.velocidade, dano: n.dano, raio: 0.35 * mundo.jogador.atributos.tamanho,
      vida: (n.alcance * 1.15) / n.velocidade, perfura: n.perfura ?? 0, area: n.area ?? 0, empurrao: n.empurrao ?? 0,
      elemento: n.elemento, duracao: n.duracao ?? 0, evoluido: modulo.evoluido, t: n.t,
    });
  }
  avisarTiro(ctx, o, rumo);
}

// flechas saem uma atrás da outra; o resto sai junto, lado a lado ou em leque
const EM_RAJADA = new Set(['flecha']);

function bala(ctx, dt) {
  const { mundo, encaixe, modulo, n, dados } = ctx;
  const o = noMundo(mundo.jogador, encaixe.local);
  const rajada = modulo.estado.rajada;
  if (rajada?.restam > 0 && (rajada.espera -= dt) <= 0) {
    rajada.restam--;
    rajada.espera = rajada.intervalo;
    const mira = mirar(ctx, o);
    if (mira) salva(ctx, o, mira, 1);
  }
  recarregar(ctx, dt, () => {
    const mira = mirar(ctx, o);
    if (!mira) return false;
    const emRajada = EM_RAJADA.has(dados.projetil);
    salva(ctx, o, mira, emRajada ? 1 : n.quantidade ?? 1);
    if (emRajada) {
      // a rajada inteira sai antes do disparo seguinte; a que o Eco repete soma na que está saindo
      const quantas = (n.quantidade ?? 1) - 1 + (rajada?.restam ?? 0);
      const intervalo = Math.min(INTERVALO_RAJADA, (n.recarga * 0.9) / ritmo(mundo.jogador) / (quantas + 1));
      modulo.estado.rajada = { restam: quantas, espera: intervalo, intervalo };
    }
    return true;
  });
}

// --- lob ---

function lob(ctx, dt) {
  const { mundo, encaixe, modulo, n, dados } = ctx;
  recarregar(ctx, dt, () => {
    const o = noMundo(mundo.jogador, encaixe.local);
    const mira = mirar(ctx, o);
    if (!mira) return false;
    const centro = prever(o, mira.alvo, n.velocidade);
    const quantos = n.quantidade ?? 1;
    const giro = mundo.sorte.entre(0, VOLTA);
    for (let k = 0; k < quantos; k++) {
      // os extras caem em volta do primeiro
      const a = giro + (k * VOLTA) / Math.max(1, quantos - 1);
      const fora = k ? n.area * (dados.triangulo ? 0.9 : 1.1) : 0;
      const para = { x: centro.x + Math.cos(a) * fora, z: centro.z + Math.sin(a) * fora };
      const distancia = Math.hypot(para.x - o.x, para.z - o.z);
      const tempo = Math.max(0.4, distancia / n.velocidade) + k * 0.08;
      disparar(mundo, {
        tipo: dados.projetil, x: o.x, z: o.z, rumo: Math.atan2(para.z - o.z, para.x - o.x), dano: n.dano, vida: tempo,
        area: n.area, empurrao: n.empurrao ?? 0, elemento: n.elemento, duracao: n.duracao ?? 0, zona: dados.zona, saltos: n.saltos, impacto: (dados.impacto ?? 0) * n.dano,
        // só o tridente que liga os irmãos leva a marca: os dois lados desenham os raios por ela
        t: n.t, evoluido: dados.zona === 'tridente' && modulo.ramo ? !!n.liga : modulo.evoluido, arco: { de: { x: o.x, z: o.z }, para, t: 0, altura: 3 + distancia * 0.22 },
      });
    }
    avisarTiro(ctx, o, Math.atan2(centro.z - o.z, centro.x - o.x));
    return true;
  });
}

// --- volta ---

const RAIO_DO_LEME = 5.5; // duas cartas aumentam o leme: sem teto ele tomaria a tela

// o leme sai, faz a curva e volta; quem o move é passoProjeteis
function volta(ctx, dt) {
  const { mundo, encaixe, modulo, n, dados } = ctx;
  recarregar(ctx, dt, () => {
    const o = noMundo(mundo.jogador, encaixe.local);
    const mira = mirar(ctx, o);
    if (!mira) return false;
    const rumo = Math.atan2(mira.alvo.z - o.z, mira.alvo.x - o.x);
    const quantos = n.quantidade ?? 1;
    const roda = modulo.ramo ? !!n.roda : modulo.evoluido;
    for (let k = 0; k < quantos; k++) {
      const giro = rumo + (roda ? (k * VOLTA) / quantos : (k - (quantos - 1) / 2) * 0.55);
      const caminho = roda ? n.alcance * (VOLTA * 0.6 + 2) : n.alcance * 2.4;
      disparar(mundo, {
        tipo: dados.projetil, x: o.x, z: o.z, rumo: giro, dano: n.dano, raio: Math.min(RAIO_DO_LEME, n.area * mundo.jogador.atributos.tamanho), vida: caminho / n.velocidade,
        empurrao: n.empurrao ?? 0, evoluido: modulo.evoluido, t: n.t, batidas: new Map(), meia: false,
        volta: { de: { x: o.x, z: o.z }, rumo: giro, alcance: roda ? n.alcance * 0.65 : n.alcance, lado: encaixe.angulo < 0 ? -1 : 1, roda },
      });
    }
    avisarTiro(ctx, o, rumo);
    return true;
  });
}

// --- quique ---

function quique(ctx, dt) {
  const { mundo, encaixe, modulo, n, dados } = ctx;
  recarregar(ctx, dt, () => {
    const o = noMundo(mundo.jogador, encaixe.local);
    const perto = alvos(mundo, o.x, o.z, n.alcance);
    const marcados = new Set();
    for (let k = 0; k < (n.quantidade ?? 1); k++) {
      const alvo = maisPerto(o.x, o.z, perto, marcados) ?? maisPerto(o.x, o.z, perto);
      if (!alvo) return false;
      marcados.add(alvo.id);
      const ponto = prever(o, alvo, n.velocidade);
      const rumo = Math.atan2(ponto.z - o.z, ponto.x - o.x) + (k ? mundo.sorte.entre(-0.15, 0.15) : 0);
      disparar(mundo, {
        tipo: dados.projetil, x: o.x, z: o.z, rumo, vx: Math.cos(rumo) * n.velocidade, vz: Math.sin(rumo) * n.velocidade, dano: n.dano,
        raio: 0.55 * mundo.jogador.atributos.tamanho, vida: (n.alcance * 1.15) / n.velocidade, area: n.area ?? 0, empurrao: n.empurrao ?? 0,
        evoluido: modulo.evoluido, quiques: n.saltos, t: n.t,
      });
      if (!k) avisarTiro(ctx, o, rumo);
    }
    return true;
  });
}

// --- cone ---

function cone(ctx, dt) {
  const { mundo, encaixe, modulo, n } = ctx;
  recarregar(ctx, dt, () => {
    const o = noMundo(mundo.jogador, encaixe.local);
    const perto = alvos(mundo, o.x, o.z, n.alcance);
    const rumo = direcoes(ctx).find((r) => perto.some((i) => noSetor(o, i, r, n.arco)));
    if (rumo === undefined) return false;
    for (const i of perto) {
      if (noSetor(o, i, rumo, n.arco)) ferirInimigo(mundo, i, n.dano, { elemento: n.elemento, duracao: n.duracao, t: n.t });
    }
    incendiar(mundo, (z) => Math.hypot(z.x - o.x, z.z - o.z) <= n.alcance + z.raio && noSetor(o, { x: z.x, z: z.z, raio: z.raio }, rumo, n.arco));
    mundo.eventos.push({ tipo: 'chama', x: o.x, z: o.z, rumo, alcance: n.alcance, arco: n.arco, evoluido: modulo.evoluido });
    return true;
  });
}

// --- contato ---

function contato(ctx, dt) {
  const { mundo, encaixe, modulo, n } = ctx;
  recarregar(ctx, dt, () => {
    const j = mundo.jogador;
    const o = noMundo(j, encaixe.local);
    const rumo = j.rumo + encaixe.angulo;
    const batidos = alvos(mundo, o.x, o.z, n.alcance).filter((i) => noSetor(j, i, rumo, n.arco));
    if (!batidos.length) return false;
    const dano = n.dano * (0.7 + Math.min(1, j.vel / 12));
    for (const i of batidos) ferirInimigo(mundo, i, dano, { empurrao: n.empurrao, de: j, elemento: n.elemento, t: n.t });
    avisarTiro(ctx, o, rumo);
    if (n.area) explodir(mundo, o.x, o.z, n.area, dano * 0.6, { empurrao: n.empurrao, poupar: batidos.map((i) => i.id) });
    return true;
  });
}

// --- raio ---

function raio(ctx, dt) {
  const { mundo, encaixe, modulo, n } = ctx;
  recarregar(ctx, dt, () => {
    const o = noMundo(mundo.jogador, encaixe.local);
    const perto = alvos(mundo, o.x, o.z, n.alcance);
    if (!perto.length) return false;
    const feridos = new Set();
    for (let k = 0; k < (n.quantidade ?? 1); k++) {
      let alvo = maisPerto(o.x, o.z, perto, feridos);
      if (!alvo) break;
      const pontos = [{ x: o.x, z: o.z }];
      for (let salto = 0; alvo && salto <= n.saltos; salto++) {
        pontos.push({ x: alvo.x, z: alvo.z });
        feridos.add(alvo.id);
        ferirInimigo(mundo, alvo, n.dano, { elemento: n.elemento, raio: true, t: n.t });
        alvo = maisPerto(alvo.x, alvo.z, alvos(mundo, alvo.x, alvo.z, SALTO_DO_RAIO), feridos);
      }
      mundo.eventos.push({ tipo: 'raio', pontos, evoluido: modulo.evoluido });
    }
    return true;
  });
}

// --- nova ---

function nova(ctx, dt) {
  const { mundo, n } = ctx;
  recarregar(ctx, dt, () => {
    const { x, z } = mundo.jogador;
    const perto = alvos(mundo, x, z, n.alcance);
    if (!perto.length) return false;
    mundo.eventos.push({ tipo: 'nova', x, z, raio: n.alcance, elemento: n.elemento });
    for (const i of perto) ferirInimigo(mundo, i, n.dano, { elemento: n.elemento, duracao: n.duracao, lentidao: n.lentidao, filhos: n.filhos, t: n.t });
    return true;
  });
}

// --- orbita ---

// projéteis que vivem enquanto a arma existir; quem os move é passoProjeteis
function orbita({ mundo, encaixe, modulo, n, dados }) {
  const meus = mundo.projeteis.filter((p) => p.orbita?.encaixe === encaixe.id && p.orbita.modulo === modulo.id && p.autor === mundo.jogador.id);
  while (meus.length < n.quantidade) {
    const p = disparar(mundo, {
      tipo: dados.projetil, x: mundo.jogador.x, z: mundo.jogador.z, vida: Infinity,
      orbita: { encaixe: encaixe.id, modulo: modulo.id, indice: meus.length, quantidade: n.quantidade }, batidas: new Map(),
    });
    if (!p) break;
    meus.push(p);
  }
  for (const p of meus) {
    p.orbita.quantidade = n.quantidade;
    Object.assign(p, {
      dano: n.dano, raio: n.area, empurrao: n.empurrao ?? 0, elemento: n.elemento, evoluido: modulo.evoluido,
      giro: n.velocidade, distancia: n.alcance, espera: n.recarga, coleta: n.coleta ?? 0, t: n.t,
    });
  }
}

// --- largar ---

const PERIGO_PERTO = 16;

function largar(ctx, dt) {
  const { mundo, encaixe, modulo, n, dados } = ctx;
  recarregar(ctx, dt, () => {
    const j = mundo.jogador;
    if (j.vel < 1.5 && !alvos(mundo, j.x, j.z, PERIGO_PERTO).length) return false;
    const o = noMundo(j, { x: encaixe.local.x - 1.2, z: encaixe.local.z });
    const armadilha = dados.zona === 'barril' || dados.zona === 'mina';
    const quantos = n.quantidade ?? 1;
    for (let k = 0; k < quantos; k++) {
      const lado = (k - (quantos - 1) / 2) * (armadilha ? 2.6 : n.area * 1.3);
      // em barril e mina, `raio` é o corpo que se encosta e `area` é o estouro
      semear(mundo, {
        tipo: dados.zona, x: o.x - Math.sin(j.rumo) * lado, z: o.z + Math.cos(j.rumo) * lado,
        raio: armadilha ? 1.2 : n.area, area: n.area, dano: n.dano, duracao: n.duracao, lentidao: n.lentidao ?? 0,
        empurrao: n.empurrao ?? 0, filhos: n.filhos ?? 0, evoluido: modulo.evoluido, t: n.t,
      });
    }
    avisarTiro(ctx, o, j.rumo + encaixe.angulo);
    return true;
  });
}

export const FORMAS = { bala, lob, cone, contato, raio, nova, orbita, largar, volta, quique };
