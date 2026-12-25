// Empacota o mundo do anfitrião e remonta no convidado. Puro (roda no Node), sem ligação nenhuma.
// A ligação entrega tudo e em ordem, então o que não muda (tipo, raio, velocidade de um tiro) vai uma vez só.
import { raioDe } from '../../nucleo/dados/inimigos.js';
import { anotarConquistas } from '../../nucleo/campanha/cartas.js';
import { instalar, recalcular } from '../../nucleo/progresso.js';
import { VOLTA, limitar } from '../../nucleo/geometria.js';
import { aplicarCampanha, avancarCampanha, empacotarCampanha } from './retrato-campanha.js';

export const ALCANCE = 75; // o que o convidado recebe em volta do navio dele
const ALCANCE_DO_EVENTO = 90;

const r2 = (v) => Math.round(v * 100) / 100;
const cm = (v) => Math.round(v * 100);
const pct = (v) => Math.round(v * 100);
const aparar = (lista) => { while (lista.length && !lista.at(-1)) lista.pop(); return lista; };
const perto = (j, o, folga = 0) => Math.abs(o.x - j.x) <= ALCANCE + folga && Math.abs(o.z - j.z) <= ALCANCE + folga && Math.hypot(o.x - j.x, o.z - j.z) <= ALCANCE + folga;

// ---------- eventos ----------
const PESSOAIS = new Set(['dano-jogador', 'nivel', 'cartas', 'bau', 'estagio', 'evolucao', 'coleta', 'cura', 'onda-surfada', 'onda-bateu', 'furia-pronta']);
// só enfeite e barulho no lugar: longe da vista não precisa ir
const LOCAIS = new Set(['tiro', 'acerto', 'explosao', 'raio', 'chama', 'nova', 'relampago', 'instalou', 'tijolo', 'bolha-estourou', 'engoliu', 'pancada', 'implosao']);

// de onde o dono do navio olha: eliminado, ele assiste a quem sobrou
export const olhos = (mundo, j) => (j.vidas > 0 ? [j] : [j, ...mundo.jogadores.filter((o) => o !== j && o.vidas > 0)]);

// o que o dono do navio `j` fica sabendo
export function interessa(mundo, e, j) {
  if (PESSOAIS.has(e.tipo)) return e.quem === j.id;
  if (e.tipo === 'onda' && e.quem) return e.quem === j.id; // ataque que vem só para um navio
  if (e.tipo === 'acerto' && e.alvo === j.id) return false;
  if (LOCAIS.has(e.tipo)) {
    const p = e.pontos?.[0] ?? e;
    return e.quem === j.id || olhos(mundo, j).some((o) => Math.hypot(p.x - o.x, p.z - o.z) <= ALCANCE_DO_EVENTO);
  }
  return true;
}

const CAMPOS = {
  tiro: ['x', 'z', 'arma', 'encaixe', 'rumo', 'evoluido', 'quem'],
  acerto: ['x', 'z', 'dano', 'inimigo', 'critico', 'quem', 'alvo'],
  morte: ['x', 'z', 'inimigo', 'raio', 'elite', 'chefe', 'congelado', 'quem'],
  engoliu: ['x', 'z', 'inimigo', 'raio', 'quem'],
  explosao: ['x', 'z', 'raio', 'elemento', 'quem', 'leve'],
  chama: ['x', 'z', 'rumo', 'alcance', 'arco', 'evoluido', 'quem'],
  nova: ['x', 'z', 'raio', 'elemento', 'quem'],
  coleta: ['x', 'z', 'item', 'valor', 'quem'],
  'dano-jogador': ['x', 'z', 'dano', 'fonte', 'quem'],
};
const curto = (v) => (typeof v === 'number' ? r2(v) : typeof v === 'boolean' ? +v : Array.isArray(v) ? v.map(curto) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, o]) => [k, curto(o)])) : v);
const LOGICOS = new Set(['evoluido', 'critico', 'elite', 'chefe', 'congelado', 'leve']);

function empacotarEvento(e) {
  const campos = CAMPOS[e.tipo];
  return campos ? [e.tipo, ...aparar(campos.map((c) => curto(e[c]) ?? 0))] : curto(e);
}
function abrirEvento(d) {
  if (!Array.isArray(d)) return { ...d };
  const [tipo, ...valores] = d;
  const e = { tipo };
  CAMPOS[tipo].forEach((c, k) => {
    const v = valores[k] ?? 0;
    if (LOGICOS.has(c)) e[c] = !!v;
    else if (v !== 0 || c === 'x' || c === 'z' || c === 'rumo' || c === 'dano' || c === 'valor') e[c] = v;
  });
  return e;
}

// ---------- anfitrião ----------
// manda o que é novo ou mudou de `assinatura` e os ids que sumiram
function diferencas(conhecidos, lista, assinatura, completo) {
  const vivos = new Set();
  const novos = [];
  for (const o of lista) {
    vivos.add(o.id);
    const a = assinatura(o);
    const c = conhecidos.get(o.id);
    if (c?.a === a) continue;
    conhecidos.set(o.id, { a, x: cm(o.x), z: cm(o.z) });
    novos.push(completo(o));
  }
  const sumiram = [];
  for (const id of conhecidos.keys()) if (!vivos.has(id)) { conhecidos.delete(id); sumiram.push(id); }
  return [novos, sumiram];
}

const ficha = (j) => [j.id, j.nome, j.navio, j.estagio, j.nivel, j.vidas, j.poderes,
  j.encaixes.filter((e) => e.modulo).map((e) => [e.id, e.modulo.id, e.modulo.nivel, +e.modulo.evoluido, ...(e.modulo.ramo ? [e.modulo.ramo] : [])])];

// dos poderes, só o que se vê: segundos até a bolha voltar, escudo, fúria e o ralo
const noAr = ({ bolha = 0, escudo = 0, furioso = 0, ralo }) => aparar([Math.ceil(bolha), Math.round(escudo), +(furioso > 0), ralo ? [r2(ralo.x), r2(ralo.z), r2(ralo.resta)] : 0]);
const lerNoAr = ([bolha = 0, escudo = 0, furioso = 0, ralo] = []) => ({ bolha, escudo, furioso, ralo: ralo ? { x: ralo[0], z: ralo[1], resta: ralo[2] } : null });

// carga e, com o golpe no ar, há quanto tempo, de onde e para onde
// nunca arredonda para cheia: o botão acenderia sem o golpe estar pronto
const cheia = (f) => Math.floor(f.carga * 100) / 100;
const furiaNoAr = (f) => (f.t < 0 ? [cheia(f)] : [cheia(f), r2(f.t), r2(f.x), r2(f.z), r2(f.rumo)]);
const lerFuria = ([carga = 0, t = -1, x = 0, z = 0, rumo = 0] = []) => ({ carga, t, x, z, rumo });

const navio = (j) => [j.id, r2(j.x), r2(j.z), r2(j.rumo), r2(j.vel), r2(j.vx), r2(j.vz), r2(j.curva), r2(j.vida), r2(j.invulneravel),
  r2(j.vento), r2(j.lento), r2(j.protegido), Number.isFinite(j.afundado) ? r2(j.afundado) : -1, j.vidas, j.afundou, +j.saiu, +(j.opcoes.length > 0), j.abates, Math.round(j.danoCausado), noAr(j.pod), furiaNoAr(j.furia)];

// inimigo é o grosso do retrato: id, posição e rumo vão como diferença do anterior (inteiros em cm e centirradianos)
function inimigo(i, antes, idAnterior) {
  const x = cm(i.x);
  const z = cm(i.z);
  const rumo = pct(i.rumo);
  const d = aparar([i.id - idAnterior, x - antes[0], z - antes[1], rumo - antes[2], Math.round((1 - i.vida / i.vidaMax) * 1000), pct(i.aviso), pct(i.submerso), pct(i.salto),
    (i.piscar > 0) | ((i.gelo > 0) << 1) | ((i.fogo > 0) << 2) | (i.intangivel << 3), i.acao || 0]);
  antes[0] = x; antes[1] = z; antes[2] = rumo;
  return d;
}

const projetil = (p) => aparar([p.id, p.tipo, +(p.dono === 'inimigo'), p.autor, r2(p.x), r2(p.z), r2(p.vx), r2(p.vz), r2(p.rumo), r2(p.raio), r2(p.idade), r2(p.vida),
  +!!p.evoluido, r2(p.area || 0),
  p.arco ? [r2(p.arco.de.x), r2(p.arco.de.z), r2(p.arco.para.x), r2(p.arco.para.z), r2(p.arco.altura)] : 0,
  p.orbita ? [p.orbita.encaixe, p.orbita.modulo, p.orbita.indice, p.orbita.quantidade, r2(p.giro), r2(p.distancia)] : 0]);

const zona = (z) => aparar([z.id, z.tipo, +(z.dono === 'inimigo'), z.autor, r2(z.x), r2(z.z), r2(z.raio), r2(z.duracao), r2(z.idade),
  +(z.forma === 'faixa'), r2(z.rumo), r2(z.comprimento), r2(z.largura), +!!z.evoluido, +!!z.poca]);

export function criarEmissor(id) {
  const inimigos = new Map(); // id -> [x, z, rumo] como o convidado os tem
  const tiros = new Map();
  const zonas = new Map();
  const coisas = new Map();
  const fichas = new Map();
  let lote = -1;
  const daCampanha = new Map();

  return function empacotar(mundo, eventos, loteAtual) {
    const j = mundo.jogadores.find((o) => o.id === id);
    const vista = olhos(mundo, j);
    const aVista = (o, folga) => vista.some((olho) => perto(olho, o, folga));
    const t = mundo.tesouro;
    const r = {
      t: r2(mundo.tempo),
      m: [mundo.estado, mundo.resultado, mundo.duelo.vencedor, r2(mundo.config.mapa.raio), r2(mundo.config.mapa.avisoMinas), mundo.clima.tipo, r2(mundo.clima.forca), mundo.chefesVencidos],
      j: mundo.jogadores.map(navio),
      d: [j.nivel, r2(j.xp), j.abates, Math.round(j.danoCausado), r2(j.perigoMinas), j.trocas, r2(j.prazo), j.origemOpcoes, j.algoz, j.bausPendentes],
      w: mundo.ondas.map((o) => [o.id, r2(o.x), r2(o.z), r2(o.rumo), o.comprimento, o.velocidade, o.altura, r2(o.idade), r2(o.aviso)]),
      k: t ? [mundo.ilhas.indexOf(t.ilha), r2(t.raio), r2(t.progresso), +t.dentro, +t.disputa, t.quem, r2(t.resta), t.estado, r2(t.idade)] : 0,
    };

    const mudaram = mundo.jogadores.flatMap((o) => {
      const f = ficha(o);
      const texto = JSON.stringify(f);
      if (fichas.get(o.id) === texto) return [];
      fichas.set(o.id, texto);
      return [f];
    });
    if (mudaram.length) r.f = mudaram;

    r.l = loteAtual;
    if (loteAtual !== lote) { lote = loteAtual; r.o = j.opcoes; }

    const vistos = mundo.inimigos.filter((i) => i.vida > 0 && !i.fora && (i.chefe || aVista(i)));
    const nascidos = vistos.filter((i) => !inimigos.has(i.id));
    if (nascidos.length) r.n = nascidos.map((i) => [i.id, i.tipo, r2(i.raio), Math.round(i.vidaMax), +i.elite | (i.chefe << 1) | (i.premio << 2), r2(i.idade)]);
    const agora = new Map(vistos.map((i) => [i.id, inimigos.get(i.id) ?? [0, 0, 0]]));
    inimigos.clear();
    let anterior = 0;
    r.i = vistos.map((i) => {
      const antes = agora.get(i.id);
      inimigos.set(i.id, antes);
      const d = inimigo(i, antes, anterior);
      anterior = i.id;
      return d;
    });

    const [p, px] = diferencas(tiros, mundo.projeteis.filter((o) => aVista(o) || (o.arco && aVista(o.arco.para))),
      (o) => (o.orbita ? `${o.orbita.quantidade},${o.giro},${o.distancia},${o.evoluido}` : o.arco ? '' : o.volta ? `${Math.round(o.vx / 3)},${Math.round(o.vz / 3)}` : `${Math.round(o.rumo * 8)},${o.quiques ?? ''}`), projetil) /* tiro que faz curva ou pula vai de novo */;
    const [z, zx] = diferencas(zonas, mundo.zonas.filter((o) => !o.acabou && aVista(o, Math.max(o.raio, o.comprimento / 2))),
      (o) => `${o.tipo},${o.duracao}`, zona);
    const perolas = mundo.coletaveis.filter((o) => o.tipo === 'bau' || aVista(o));
    const [c, cx] = diferencas(coisas, perolas, (o) => o.valor, (o) => aparar([o.id, o.tipo, r2(o.x), r2(o.z), r2(o.valor), r2(o.idade), +o.puxado]));
    const andou = [];
    for (const o of perolas) {
      const antes = coisas.get(o.id);
      const x = cm(o.x);
      const zz = cm(o.z);
      if (antes.x === x && antes.z === zz) continue;
      antes.x = x; antes.z = zz;
      andou.push([o.id, x, zz]);
    }
    for (const [chave, valor] of Object.entries({ p, px, z, zx, c, cx, cm: andou })) if (valor.length) r[chave] = valor;
    if (mundo.fase) empacotarCampanha(daCampanha, mundo, r);
    if (eventos.length) r.e = eventos.map(empacotarEvento);
    return r;
  };
}

// ---------- convidado ----------
const giro = (a, b, k) => a + (((((b - a + Math.PI) % VOLTA) + VOLTA) % VOLTA) - Math.PI) * k;
const mistura = (a, b, k) => a + (b - a) * k;
const SALTO = 15; // mais que isso é sumir e reaparecer, não andar

function aplicarFicha(mundo, [id, nome, navioId, estagio, nivel, vidas, poderes, modulos]) {
  const j = mundo.jogadores.find((o) => o.id === id);
  if (!j) return;
  if (navioId !== j.navio) j.encaixes = []; // trocou de barco no tabuleiro
  Object.assign(j, { nome, navio: navioId, estagio, nivel, vidas, poderes: { ...poderes } });
  recalcular(mundo, j);
  for (const e of j.encaixes) {
    const dado = modulos.find((m) => m[0] === e.id);
    if (!dado) { e.modulo = null; continue; }
    const [, mid, n, evoluido, ramo] = dado;
    if (e.modulo?.id !== mid) instalar(e, mid);
    e.modulo.nivel = n;
    e.modulo.evoluido = !!evoluido;
    e.modulo.ramo = ramo === 'a' || ramo === 'b' ? ramo : null;
  }
  anotarConquistas(mundo, j);
}

export const lerNavio = ([id, x, z, rumo, vel, vx, vz, curva, vida, invulneravel, vento, lento, protegido, afundado, vidas, afundou, saiu, escolhendo, abates, danoCausado, pod, furia]) =>
  ({ id, x, z, rumo, vel, vx, vz, curva, vida, invulneravel, vento, lento, protegido, afundado: afundado < 0 ? Infinity : afundado, vidas, afundou, saiu: !!saiu, escolhendo: !!escolhendo, abates, danoCausado, pod: lerNoAr(pod), furia: lerFuria(furia) });

// chamado na ordem de chegada: desfaz as diferenças e deixa a interpolação com mapas à mão
function criarLeitor() {
  let tidos = new Map();
  return (r) => {
    const novos = new Map();
    let id = 0;
    const inimigos = r.i.map(([passoId, dx = 0, dz = 0, dr = 0, dano = 0, aviso = 0, submerso = 0, salto = 0, bits = 0, acao = 0]) => {
      id += passoId;
      const [x0, z0, r0] = tidos.get(id) ?? [0, 0, 0];
      const x = x0 + dx;
      const z = z0 + dz;
      const rumo = r0 + dr;
      novos.set(id, [x, z, rumo]);
      return { id, x: x / 100, z: z / 100, rumo: rumo / 100, dano: dano / 1000, aviso: aviso / 100, submerso: submerso / 100, salto: salto / 100, bits, acao: acao || '' };
    });
    tidos = novos;
    return {
      r, s: r.s,
      navios: new Map(r.j.map((d) => [d[0], lerNavio(d)])),
      inimigos, porId: null,
      ondas: new Map(r.w.map((d) => [d[0], d])),
      andou: new Map((r.cm ?? []).map((d) => [d[0], d])),
    };
  };
}

export function criarReceptor(mundo, eu) {
  const inimigos = new Map();
  const tiros = new Map();
  const zonas = new Map();
  const coisas = new Map();
  const ondas = new Map();
  let base = null; // último retrato aplicado

  const novoTiro = ([id, tipo, deInimigo, autor, x = 0, z = 0, vx = 0, vz = 0, rumo = 0, raio = 0, idade = 0, vida = 0, evoluido = 0, area = 0, arco = 0, orbita = 0]) => {
    const p = tiros.get(id) ?? {};
    Object.assign(p, { id, tipo, dono: deInimigo ? 'inimigo' : 'jogador', autor, x, z, vx, vz, rumo, raio, idade, vida, evoluido: !!evoluido, area, arco: null, orbita: null });
    if (arco) p.arco = { de: { x: arco[0], z: arco[1] }, para: { x: arco[2], z: arco[3] }, altura: arco[4], t: Math.min(1, idade / vida) };
    if (orbita) {
      const [encaixe, modulo, indice, quantidade, g, distancia] = orbita;
      Object.assign(p, { orbita: { encaixe, modulo, indice, quantidade }, giro: g, distancia });
    }
    tiros.set(id, p);
  };

  function estado(q) {
    const { r } = q;
    const [estadoAtual, resultado, vencedor, raio, avisoMinas, clima, forca, chefes] = r.m;
    Object.assign(mundo, { estado: estadoAtual, resultado, chefesVencidos: chefes, tempo: r.t });
    mundo.duelo.vencedor = vencedor;
    Object.assign(mundo.config.mapa, { raio, avisoMinas });
    Object.assign(mundo.clima, { tipo: clima, forca });
    for (const f of r.f ?? []) aplicarFicha(mundo, f);
    if (mundo.fase) aplicarCampanha(mundo, r);

    for (const j of mundo.jogadores) {
      const d = q.navios.get(j.id);
      if (!d) continue;
      const { escolhendo, ...campos } = d;
      if (j.id === eu) {
        // posição e leme são previstos aqui; o resto vale o do anfitrião
        const { x, z, rumo, vel, vx, vz, curva, vento, lento, ...resto } = campos;
        Object.assign(j, resto);
      } else {
        Object.assign(j, campos);
        if (escolhendo !== j.opcoes.length > 0) j.opcoes = escolhendo ? [{}] : [];
      }
    }

    const j = mundo.jogadores.find((o) => o.id === eu);
    const [nivel, xp, abates, danoCausado, perigoMinas, trocas, prazo, origemOpcoes, algoz, bausPendentes] = r.d;
    Object.assign(j, { nivel, xp, abates, danoCausado, perigoMinas, trocas, prazo, origemOpcoes, algoz, bausPendentes });

    for (const [id, tipo, raioDele, vidaMax, marcas, idade] of r.n ?? []) {
      inimigos.set(id, {
        id, tipo, x: 0, z: 0, rumo: 0, vel: 0, vida: vidaMax, vidaMax, raio: raioDele, elite: !!(marcas & 1), chefe: !!(marcas & 2), premio: !!(marcas & 4),
        aviso: 0, submerso: 0, salto: 0, piscar: 0, gelo: 0, fogo: 0, intangivel: false, fora: false, acao: '', idade,
      });
    }
    const presentes = new Set();
    mundo.inimigos = q.inimigos.flatMap((d) => {
      const i = inimigos.get(d.id);
      if (!i) return [];
      presentes.add(d.id);
      Object.assign(i, {
        x: d.x, z: d.z, rumo: d.rumo, aviso: d.aviso, submerso: d.submerso, salto: d.salto, acao: d.acao, vida: i.vidaMax * (1 - d.dano),
        piscar: d.bits & 1 ? 0.12 : 0, gelo: d.bits & 2 ? 1 : 0, fogo: d.bits & 4 ? 1 : 0, intangivel: !!(d.bits & 8),
      });
      if (i.tipo === 'baiacu') i.raio = raioDe(i);
      return [i];
    });
    for (const id of inimigos.keys()) if (!presentes.has(id)) inimigos.delete(id);

    for (const id of r.px ?? []) tiros.delete(id);
    for (const d of r.p ?? []) novoTiro(d);
    mundo.projeteis = [...tiros.values()];

    for (const id of r.zx ?? []) zonas.delete(id);
    for (const [id, tipo, deInimigo = 0, autor = 0, x = 0, z = 0, raioDela = 0, duracao = 0, idade = 0, faixa = 0, rumo = 0, comprimento = 0, largura = 0, evoluido = 0, poca = 0] of r.z ?? []) {
      const o = zonas.get(id) ?? {};
      Object.assign(o, { id, tipo, dono: deInimigo ? 'inimigo' : 'jogador', autor, x, z, raio: raioDela, duracao, idade, forma: faixa ? 'faixa' : 'circulo', rumo, comprimento, largura, evoluido: !!evoluido, poca: !!poca, acabou: false });
      zonas.set(id, o);
    }
    mundo.zonas = [...zonas.values()];

    for (const id of r.cx ?? []) coisas.delete(id);
    for (const [id, tipo, x, z = 0, valor = 0, idade = 0, puxado = 0] of r.c ?? []) {
      const o = coisas.get(id) ?? {};
      Object.assign(o, { id, tipo, x, z, valor, idade, puxado: !!puxado });
      coisas.set(id, o);
    }
    for (const [id, x, z] of r.cm ?? []) {
      const o = coisas.get(id);
      if (o) Object.assign(o, { x: x / 100, z: z / 100, puxado: o.tipo !== 'bau' });
    }
    mundo.coletaveis = [...coisas.values()];

    mundo.ondas = r.w.map(([id, x, z, rumo, comprimento, velocidade, altura, idade, aviso]) => {
      const o = ondas.get(id) ?? {};
      Object.assign(o, { id, x, z, rumo, comprimento, velocidade, altura, idade, aviso });
      ondas.set(id, o);
      return o;
    });
    for (const id of ondas.keys()) if (!q.ondas.has(id)) ondas.delete(id);

    if (!r.k) mundo.tesouro = null;
    else {
      const [indice, raioDele, progresso, dentro, disputa, quem, resta, situacao, idade] = r.k;
      const ilha = mundo.ilhas[indice];
      if (ilha) {
        if (mundo.tesouro?.ilha !== ilha) mundo.tesouro = { ilha };
        Object.assign(mundo.tesouro, { x: ilha.x, z: ilha.z, raio: raioDele, progresso, dentro: !!dentro, disputa: !!disputa, quem, resta, estado: situacao, idade });
      }
    }
  }

  return {
    preparar: criarLeitor(),
    get base() { return base; },
    // aplica um retrato (já preparado) e devolve os eventos dele
    aplicar(q) {
      estado(q);
      base = q;
      return (q.r.e ?? []).map(abrirEvento);
    },
    // entre o último aplicado e o próximo da fila; `k` de 0 a 1
    interpolar(prox, k) {
      if (!base || !prox) return;
      prox.porId ??= new Map(prox.inimigos.map((d) => [d.id, d]));
      mundo.tempo = mistura(base.r.t, prox.r.t, k);
      for (const d of base.inimigos) {
        const i = inimigos.get(d.id);
        const n = prox.porId.get(d.id);
        if (!i || !n || Math.abs(n.x - d.x) > SALTO || Math.abs(n.z - d.z) > SALTO) continue;
        i.x = mistura(d.x, n.x, k);
        i.z = mistura(d.z, n.z, k);
        i.rumo = giro(d.rumo, n.rumo, k);
        i.vel = Math.hypot(n.x - d.x, n.z - d.z) / Math.max(0.01, prox.s - base.s);
        i.aviso = mistura(d.aviso, n.aviso, k);
        i.submerso = mistura(d.submerso, n.submerso, k);
        i.salto = n.salto ? mistura(d.salto, n.salto, k) : d.salto;
      }
      for (const j of mundo.jogadores) {
        if (j.id === eu) continue;
        const a = base.navios.get(j.id);
        const b = prox.navios.get(j.id);
        if (!a || !b || Math.abs(b.x - a.x) > SALTO || Math.abs(b.z - a.z) > SALTO) continue;
        for (const c of ['x', 'z', 'vel', 'vx', 'vz', 'curva']) j[c] = mistura(a[c], b[c], k);
        j.rumo = giro(a.rumo, b.rumo, k);
      }
      for (const o of mundo.ondas) {
        const a = base.ondas.get(o.id);
        const b = prox.ondas.get(o.id);
        if (a && b) { o.x = mistura(a[1], b[1], k); o.z = mistura(a[2], b[2], k); }
      }
      for (const [id, [, x, z]] of prox.andou) {
        const o = coisas.get(id);
        if (!o) continue;
        const de = base.andou.get(id);
        // sem ponto de partida no retrato anterior, só chega junto do próximo
        if (de) { o.x = mistura(de[1] / 100, x / 100, k); o.z = mistura(de[2] / 100, z / 100, k); }
      }
    },
    // o que anda sozinho entre um retrato e outro
    avancar(dt) {
      avancarCampanha(mundo, dt);
      for (const i of mundo.inimigos) { i.idade += dt; i.piscar = Math.max(0, i.piscar - dt); }
      for (const j of mundo.jogadores) if (j.furia.t >= 0) j.furia.t += dt;
      for (const c of mundo.coletaveis) c.idade += dt;
      for (const z of mundo.zonas) z.idade = Math.min(z.duracao, z.idade + dt);
      let venceu = false;
      for (const p of mundo.projeteis) {
        p.idade += dt;
        if (p.orbita) {
          const j = mundo.jogadores.find((o) => o.id === p.autor);
          if (!j) continue;
          const fase = j.encaixes.findIndex((e) => e.id === p.orbita.encaixe) * 0.9;
          const a = mundo.tempo * p.giro + fase + (p.orbita.indice * VOLTA) / p.orbita.quantidade;
          const d = p.distancia + (j.comprimento - 4.6) / 2;
          p.x = j.x + Math.cos(a) * d;
          p.z = j.z + Math.sin(a) * d;
          p.rumo = a + Math.PI / 2;
          continue;
        }
        if (p.arco) {
          const a = p.arco;
          a.t = limitar(p.idade / p.vida, 0, 1);
          p.x = mistura(a.de.x, a.para.x, a.t);
          p.z = mistura(a.de.z, a.para.z, a.t);
        } else {
          p.x += p.vx * dt;
          p.z += p.vz * dt;
        }
        if (p.idade >= p.vida) { tiros.delete(p.id); venceu = true; }
      }
      if (venceu) mundo.projeteis = [...tiros.values()];
    },
  };
}
