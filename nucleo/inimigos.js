// Quem nasce (roteiro) e o que vale para todo inimigo: estados, movimento físico, ilhas e contato.
import { COMPORTAMENTOS, empurrarParaFora } from './comportamentos.js';
import { INIMIGOS } from './dados/inimigos.js';
import { curva } from './dados/roteiro.js';
import { aparadoNaProa } from './armas/comum.js';
import { abocanhar } from './boca.js';
import { ferirInimigo, ferirJogador } from './dano.js';
import { DUELO, emCoop, engrossar } from './duelo.js';
import { cadaNavio, comNavio, mirar, navioDe, revezar, vivos } from './frota.js';
import { VOLTA, limitar } from './geometria.js';
import { inimigosEm } from './grade.js';
import { efeitoDaMare } from './mares.js';
import { criarZona } from './projetil.js';
import { sortearViagem } from './viagem.js';

const TIQUE_FOGO = 0.4;

export function criarInimigo(mundo, tipo, x, z, { elite = false, fatorVida = 1, fatorDano = 1 } = {}) {
  const d = INIMIGOS[tipo];
  const vida = d.vida * fatorVida * (elite ? 9 : 1);
  const i = {
    id: mundo.novoId(), tipo, x, z, rumo: Math.atan2(mundo.jogador.z - z, mundo.jogador.x - x), vel: 0, vida, vidaMax: vida,
    raio: d.raio * (elite ? 1.7 : 1), elite, chefe: !!d.chefe,
    ex: 0, ez: 0, // velocidade do empurrão, que se dissipa
    fogo: 0, danoFogo: 0, gelo: 0, livreDoGelo: 0, estilhaca: 0, lento: 0, fatorLento: 1, resistencia: 1, intangivel: false,
    piscar: 0, aviso: 0, submerso: 0, acao: '', idade: 0, contatoEm: 0, fora: false, premio: false, final: false,
    fatorDano, tiqueFogo: 0, espera: mundo.sorte.entre(1, 3), relogio: 0, lado: mundo.sorte.proximo() < 0.5 ? -1 : 1,
    alvo: null, golpe: 0, salto: 0,
  };
  mundo.inimigos.push(i);
  if (d.aoMorrer) (mundo.roteiro.pendentes ??= []).push(i);
  return i;
}

// dentro do mapa, longe das minas e fora de ilha
export function livre(mundo, x, z, folga = 1) {
  if (Math.hypot(x, z) > mundo.config.mapa.raio - 8) return false;
  return mundo.ilhas.every((i) => Math.hypot(i.x - x, i.z - z) > i.raio + folga);
}

// com mais navios, o que nasce longe de um pode cair em cima do outro
const longeDosNavios = (mundo, x, z) => !mundo.duelo || vivos(mundo).every((j) => Math.hypot(j.x - x, j.z - z) > Math.min(26, mundo.config.mapa.raio * 0.5));

// ponto no anel em volta do jogador; `rumo` e `abertura` restringem o setor
export function pontoNoAnel(mundo, rumo = 0, abertura = VOLTA, de = mundo.mar.anel[0], ate = mundo.mar.anel[1]) {
  const { jogador: j, sorte } = mundo;
  for (let k = 0; k < 24; k++) {
    // se o setor pedido cai todo fora do mapa, abre para qualquer lado
    const a = rumo + sorte.entre(-0.5, 0.5) * (k < 8 ? abertura : VOLTA);
    const d = sorte.entre(de, ate);
    const x = j.x + Math.cos(a) * d;
    const z = j.z + Math.sin(a) * d;
    if (livre(mundo, x, z, 2) && longeDosNavios(mundo, x, z)) return { x, z };
  }
  const d = Math.hypot(j.x, j.z) || 1;
  return { x: j.x - (j.x / d) * de, z: j.z - (j.z / d) * de };
}

export function nascer(mundo, tipo, p, extra = {}) {
  if (mundo.inimigos.length >= mundo.config.inimigos.limite && !extra.elite && !INIMIGOS[tipo].chefe) return null;
  const t = mundo.tempo;
  return criarInimigo(mundo, tipo, p.x, p.z, { fatorVida: curva(mundo.mar.vida, t) * engrossar(mundo, 'vidaDoComum'), fatorDano: curva(mundo.mar.dano, t) * engrossar(mundo, 'danoPorAmigo'), ...extra });
}

const FORMACOES = {
  linha(mundo, onda) {
    const centro = pontoNoAnel(mundo, mundo.jogador.rumo, 2.4, 44, 48);
    const a = Math.atan2(mundo.jogador.z - centro.z, mundo.jogador.x - centro.x);
    return Array.from({ length: onda.n }, (_, k) => {
      const lado = (k - (onda.n - 1) / 2) * 2.2;
      return { x: centro.x - Math.sin(a) * lado, z: centro.z + Math.cos(a) * lado };
    });
  },
  circulo(mundo, onda) {
    const j = mundo.jogador;
    return Array.from({ length: onda.n }, (_, k) => ({ x: j.x + Math.cos((k / onda.n) * VOLTA) * 40, z: j.z + Math.sin((k / onda.n) * VOLTA) * 40 }));
  },
  revoada(mundo, onda) {
    const j = mundo.jogador;
    const a = mundo.sorte.entre(0, VOLTA);
    return Array.from({ length: onda.n }, (_, k) => {
      const lado = (k - (onda.n - 1) / 2) * 3;
      const atras = 42 + Math.abs(lado) * 0.35;
      return { x: j.x - Math.cos(a) * atras - Math.sin(a) * lado, z: j.z - Math.sin(a) * atras + Math.cos(a) * lado, alvo: { x: j.x + Math.cos(a) * 45 - Math.sin(a) * lado, z: j.z + Math.sin(a) * 45 + Math.cos(a) * lado } };
    });
  },
  // navios em linha, bem abertos, para chegarem de vários lados da proa
  armada(mundo, onda) {
    const j = mundo.jogador;
    const centro = pontoNoAnel(mundo, j.rumo, 2, 42, 46);
    const a = Math.atan2(j.z - centro.z, j.x - centro.x);
    return Array.from({ length: onda.n }, (_, k) => {
      const lado = (k - (onda.n - 1) / 2) * 7;
      const atras = onda.atras ?? 0;
      return { x: centro.x - Math.sin(a) * lado - Math.cos(a) * atras, z: centro.z + Math.cos(a) * lado - Math.sin(a) * atras };
    });
  },
  flotilha(mundo, onda) {
    const c = pontoNoAnel(mundo, mundo.jogador.rumo, 2.4);
    return Array.from({ length: onda.n }, (_, k) => ({ x: c.x + Math.cos((k / onda.n) * VOLTA) * 5, z: c.z + Math.sin((k / onda.n) * VOLTA) * 5 }));
  },
};

function lancarGrupo(mundo, onda) {
  for (const p of FORMACOES[onda.formacao](mundo, onda)) {
    // gaivota voa: não importa ilha
    if (!INIMIGOS[onda.tipo].voa && !livre(mundo, p.x, p.z)) continue;
    if (!longeDosNavios(mundo, p.x, p.z)) continue;
    const i = nascer(mundo, onda.tipo, p);
    if (i && p.alvo) { i.alvo = p.alvo; i.rumo = Math.atan2(p.alvo.z - p.z, p.alvo.x - p.x); }
  }
}

function lancarOnda(mundo, onda) {
  lancarGrupo(mundo, onda);
  if (onda.junto) lancarGrupo(mundo, { formacao: onda.formacao, ...onda.junto, atras: 8 });
  mundo.eventos.push({ tipo: 'onda', texto: onda.texto });
}

const comMetade = (onda) => ({ ...onda, n: Math.ceil(onda.n / 2), junto: onda.junto && { ...onda.junto, n: Math.ceil(onda.junto.n / 2) } });

function horariosDosTubaroes({ sorte, mar }) {
  const { de, ate, folga } = mar.tubaroes;
  const saida = [];
  for (let t = de + sorte.entre(0, 15); t < ate; t += sorte.entre(...folga)) saida.push(t);
  return saida;
}

function visitaDeTubaroes(mundo) {
  const [min, max] = mundo.mar.tubaroes.quantos;
  const vivos = mundo.inimigos.filter((i) => i.tipo === 'tubarao' && i.vida > 0).length;
  const n = Math.min(min + mundo.sorte.inteiro(max - min + 1), mundo.mar.teto.tubarao - vivos);
  if (n <= 0) return;
  const p = pontoNoAnel(mundo, mundo.jogador.rumo, 2.4);
  for (let k = 0; k < n; k++) nascer(mundo, 'tubarao', { x: p.x + mundo.sorte.entre(-5, 5), z: p.z + mundo.sorte.entre(-5, 5) });
  mundo.eventos.push({ tipo: 'onda', texto: 'Tubarões!', quem: mundo.duelo ? mundo.jogador.id : undefined });
}

function sortearTipo(mundo, tipos, contagem) {
  const lista = Object.entries(tipos).filter(([t]) => (contagem[t] ?? 0) < (mundo.mar.teto[t] ?? Infinity));
  let alvo = mundo.sorte.proximo() * lista.reduce((s, [, p]) => s + p, 0);
  for (const [tipo, peso] of lista) if ((alvo -= peso) <= 0) return tipo;
  return lista[0]?.[0] ?? 'piranha';
}

export function passoRoteiro(mundo, dt) {
  const r = mundo.roteiro;
  const t = mundo.tempo;
  r.onda ??= 0; r.elite ??= 0; r.chefe ??= 0; r.proximo ??= 0.5;
  const { chefes, elites, ondas } = (r.viagem ??= sortearViagem(mundo.sorte, mundo.mar, mundo.duelo && !emCoop(mundo) ? DUELO.chefes : mundo.mar.chefes));
  // um chefe por passo; com outro vivo, o próximo espera um pouco
  const vez = chefes[r.chefe];
  if (vez && t >= vez.t && (t >= vez.t + mundo.mar.esperaDoChefe || !mundo.inimigos.some((i) => i.chefe && i.vida > 0))) {
    r.chefe++;
    const { tipo, final } = vez;
    revezar(mundo);
    const p = pontoNoAnel(mundo, mundo.jogador.rumo, 1.6, 30, 34);
    const i = criarInimigo(mundo, tipo, p.x, p.z, { ...vez, fatorVida: vez.fatorVida * engrossar(mundo, 'vidaPorAmigo'), fatorDano: vez.fatorDano * engrossar(mundo, 'danoPorAmigo') });
    i.final = final;
    mundo.eventos.push({ tipo: 'chefe-chegou', inimigo: tipo, final, x: i.x, z: i.z });
  }
  while (r.elite < elites.length && t >= elites[r.elite].t) {
    const e = elites[r.elite++];
    revezar(mundo);
    const p = pontoNoAnel(mundo, mundo.jogador.rumo, 1.6);
    nascer(mundo, e.tipo, p, { elite: true, fatorVida: (e.vida / (INIMIGOS[e.tipo].vida * 9)) * engrossar(mundo, 'vidaPorAmigo') });
    mundo.eventos.push({ tipo: 'elite-chegou', inimigo: e.tipo, x: p.x, z: p.z });
  }
  const comChefe = mundo.inimigos.some((i) => i.chefe);
  const respiro = mundo.mar.respiros.some(([a, b]) => t >= a && t < b);
  while (r.onda < ondas.length && t >= ondas[r.onda].t) {
    const onda = ondas[r.onda++];
    // no duelo cada navio recebe a sua, menor
    if (!respiro) cadaNavio(mundo, () => lancarOnda(mundo, comChefe || mundo.duelo ? comMetade(onda) : onda));
  }

  r.tubaroes ??= horariosDosTubaroes(mundo);
  // com chefe em campo ou em respiro, a visita espera
  if (t >= r.tubaroes[0] && !comChefe && !respiro) {
    // as que venceram na espera viram uma só
    while (t >= r.tubaroes[0]) r.tubaroes.shift();
    revezar(mundo);
    visitaDeTubaroes(mundo);
  }

  if (t < r.proximo) return;
  const janela = mundo.mar.janelas.find((j) => t < j.ate);
  r.proximo = t + janela.intervalo;
  if (respiro) return;
  const porNavio = 1 + (vivos(mundo).length - 1) * 0.7;
  const meta = Math.round(curva(mundo.mar.vivos, t) * (comChefe ? mundo.mar.fluxoComChefe : 1) * porNavio);
  const contagem = {};
  let comuns = 0;
  for (const i of mundo.inimigos) {
    if (i.chefe || i.tipo === 'tentaculo') continue;
    contagem[i.tipo] = (contagem[i.tipo] ?? 0) + 1;
    comuns++;
  }
  let faltam = Math.min(janela.leva * porNavio, meta - comuns);
  while (faltam > 0) {
    revezar(mundo);
    const tipo = sortearTipo(mundo, janela.tipos, contagem);
    // bichos pequenos vêm em bando
    const bando = Math.min(faltam, tipo === 'piranha' ? 4 : tipo === 'caranguejo' || tipo === 'gaivota' ? 2 : 1);
    // parte nasce à frente, para quem foge não esvaziar o mar
    const p = mundo.sorte.proximo() < 0.45 ? pontoNoAnel(mundo, mundo.jogador.rumo, 1.8) : pontoNoAnel(mundo);
    for (let k = 0; k < bando; k++) nascer(mundo, tipo, { x: p.x + mundo.sorte.entre(-2, 2), z: p.z + mundo.sorte.entre(-2, 2) });
    contagem[tipo] = (contagem[tipo] ?? 0) + bando;
    faltam -= bando;
  }
}

// distância do ponto ao eixo do casco, para o contato seguir o formato comprido do navio
function distanciaAoCasco(j, x, z) {
  const c = Math.cos(j.rumo);
  const s = Math.sin(j.rumo);
  const meio = Math.max(0, (j.comprimento - j.largura) / 2);
  const ao = limitar((x - j.x) * c + (z - j.z) * s, -meio, meio);
  return Math.hypot(x - j.x - c * ao, z - j.z - s * ao) - j.largura / 2;
}

function aoMorrer(mundo, i) {
  if (i.tipo === 'aguaviva') {
    criarZona(mundo, { tipo: 'choque', dono: 'inimigo', x: i.x, z: i.z, raio: i.elite ? 5 : 2.8, dano: 7 * i.fatorDano, duracao: 2.5, fonte: i.tipo });
  } else if (i.tipo === 'brulote') {
    const { dano, area } = INIMIGOS.brulote.explosao;
    criarZona(mundo, { tipo: 'aviso', dono: 'inimigo', x: i.x, z: i.z, raio: area, dano: dano * i.fatorDano, duracao: 0.7, fonte: i.tipo });
    mundo.roteiro.agenda ??= [];
    mundo.roteiro.agenda.push({ em: mundo.tempo + 0.7, fazer: () => {
      mundo.eventos.push({ tipo: 'explosao', x: i.x, z: i.z, raio: area });
      for (const o of inimigosEm(mundo, i.x, i.z, area)) ferirInimigo(mundo, o, 90, { empurrao: 8, de: i });
    } });
  }
}

function passoPendencias(mundo) {
  const r = mundo.roteiro;
  if (r.pendentes?.length) {
    // quem morreu depois do último passo já saiu de mundo.inimigos, mas continua anotado aqui
    const mortos = r.pendentes.filter((i) => i.vida <= 0 || i.fora);
    if (mortos.length) {
      r.pendentes = r.pendentes.filter((i) => i.vida > 0 && !i.fora);
      for (const i of mortos) if (!i.fora && !i.engolido) aoMorrer(mundo, i);
    }
  }
  if (r.agenda?.length) {
    const vencidos = r.agenda.filter((a) => a.em <= mundo.tempo);
    if (vencidos.length) {
      r.agenda = r.agenda.filter((a) => a.em > mundo.tempo);
      for (const a of vencidos) {
        if (a.presa) mundo.jogador = a.presa;
        a.fazer();
      }
    }
  }
}

export function passoInimigos(mundo, dt) {
  const { raio: borda } = mundo.config.mapa;
  passoPendencias(mundo);
  const par = (mundo.roteiro.quadro = ((mundo.roteiro.quadro ?? 0) + 1) & 1);
  const ritmo = efeitoDaMare(mundo, 'ritmo');
  // o comportamento pode criar inimigos: eles só andam no passo seguinte
  const total = mundo.inimigos.length;
  for (let n = 0; n < total; n++) {
    const i = mundo.inimigos[n];
    if (i.vida <= 0 || i.fora) continue;
    mirar(mundo, i);
    const j = mundo.jogador;
    const dados = INIMIGOS[i.tipo];
    i.idade += dt;
    i.piscar = Math.max(0, i.piscar - dt);
    i.contatoEm = Math.max(0, i.contatoEm - dt);
    if (i.fogo > 0) {
      i.fogo = Math.max(0, i.fogo - dt);
      i.tiqueFogo += dt;
      if (i.tiqueFogo >= TIQUE_FOGO) {
        i.tiqueFogo -= TIQUE_FOGO;
        // o abate é de quem pôs fogo, não de quem o bicho persegue
        comNavio(mundo, navioDe(mundo, i.autorFogo), () => ferirInimigo(mundo, i, i.danoFogo * TIQUE_FOGO, { silencioso: true }));
        if (i.vida <= 0) continue;
      }
    } else i.danoFogo = 0;
    const lento = i.lento > 0 ? i.fatorLento : 1;
    i.lento = Math.max(0, i.lento - dt);
    const gelado = i.gelo > 0;
    i.gelo = Math.max(0, i.gelo - dt);

    // empurrão
    if (i.ex || i.ez) {
      i.x += i.ex * dt;
      i.z += i.ez * dt;
      const k = Math.max(0, 1 - 5 * dt);
      i.ex *= k; i.ez *= k;
      if (Math.abs(i.ex) + Math.abs(i.ez) < 0.05) i.ex = i.ez = 0;
    }

    // atordoado (ramos da campanha) para como o congelado, mas ainda morde
    const tonto = i.tonto > 0;
    if (tonto) i.tonto -= dt;
    // chefe congelado só fica lento; os outros param
    // alvo marcado de fase espera no lugar até alguém chegar (nucleo/campanha/objetivos.js)
    if (((!gelado && !tonto) || i.chefe) && !i.dormindo) COMPORTAMENTOS[i.tipo](mundo, i, dt, lento * (gelado ? 0.5 : i.chefe ? 1 : ritmo));
    else i.vel = 0;
    if (i.fora) continue;

    if (i.tipo !== 'tentaculo') {
      if (!i.chefe && !i.marcado && Math.hypot(i.x - j.x, i.z - j.z) > mundo.mar.longe) {
        const p = pontoNoAnel(mundo, j.rumo, 1.8);
        i.x = p.x; i.z = p.z; i.ex = i.ez = 0; i.alvo = null;
        i.rumo = Math.atan2(j.z - p.z, j.x - p.x);
      }
      // separação barata, meio bando por passo
      if (!dados.voa && !i.chefe && !i.intangivel && (i.id & 1) === par && i.submerso < 0.5) {
        for (const o of inimigosEm(mundo, i.x, i.z, i.raio)) {
          if (o === i || INIMIGOS[o.tipo].voa) continue;
          const dx = i.x - o.x;
          const dz = i.z - o.z;
          const d = Math.hypot(dx, dz) || 0.01;
          const sobra = Math.min(0.35, (i.raio + o.raio - d) * 0.3);
          if (sobra > 0) { i.x += (dx / d) * sobra; i.z += (dz / d) * sobra; }
        }
      }
      if (!dados.voa && !dados.atravessa && i.acao !== 'salto' && i.submerso < 0.5 && !(i.chefe && (i.acao === 'investida' || i.acao === 'mordida' || i.acao === 'rasante'))) empurrarParaFora(mundo, i);
      const longe = Math.hypot(i.x, i.z);
      if (longe > borda - 3) { i.x *= (borda - 3) / longe; i.z *= (borda - 3) / longe; }
    }

    if (i.intangivel || i.submerso > 0.5) continue;
    cadaNavio(mundo, () => encostar(mundo, i, dados, dt, gelado && !i.chefe));
  }
}

function encostar(mundo, i, dados, dt, gelado) {
  const j = mundo.jogador;
  const folga = distanciaAoCasco(j, i.x, i.z) - i.raio;
  if (folga >= 0 || i.fora || i.vida <= 0) return;
  const mordido = abocanhar(mundo, i);
  if (i.vida <= 0 || gelado) return; // congelado não fere, mas pode ser engolido
  if (i.tipo === 'brulote') {
    const { dano, area } = dados.explosao;
    ferirJogador(mundo, dano * i.fatorDano, i.tipo);
    mundo.eventos.push({ tipo: 'explosao', x: i.x, z: i.z, raio: area });
    i.fora = true;
    for (const o of inimigosEm(mundo, i.x, i.z, area)) if (o !== i) ferirInimigo(mundo, o, 90, { empurrao: 8, de: i });
    return;
  }
  if (!mordido && dados.contato && i.contatoEm <= 0 && !aparadoNaProa(j, i) && ferirJogador(mundo, dados.contato * i.fatorDano * (i.elite ? 1.3 : 1), i.tipo)) i.contatoEm = 0.9;
  if (i.chefe || i.tipo === 'tentaculo') return;
  // não deixa o bando entrar no casco
  const dx = i.x - j.x;
  const dz = i.z - j.z;
  const d = Math.hypot(dx, dz) || 1;
  const sobra = Math.min(-folga, 8 * dt);
  i.x += (dx / d) * sobra; i.z += (dz / d) * sobra;
}
