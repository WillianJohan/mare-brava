// Os cinco objetivos. `mundo.objetivo` é o que a tela lê; o que é só das regras fica em `mundo.roteiro.objetivo`.
import { INIMIGOS } from '../dados/inimigos.js';
import { embaralhar } from '../viagem.js';
import { vivos } from '../frota.js';
import { VOLTA, limitar } from '../geometria.js';
import { criarInimigo, livre } from '../inimigos.js';

const CARGA = { raio: 3, ultima: 88 }; // pegou, é sua; a última só aparece perto de 1:30
const ALVOS_ATE = 84; // quando o último marcado aparece
const DOMINIO = 82; // segundos de cerco somando todas as ilhas
const PERDE = 120; // fora do círculo, o progresso escorre devagar
const APRESSA = 150; // daí em diante o cerco anda em dobro, para a fase não passar de uns 4 min
const ACORDA = 30; // o marcado espera no lugar até alguém chegar perto

// pontos em leque, um perto e outro longe, nunca em ilha nem na faixa das minas
function espalhar(mundo, n) {
  const { sorte, config: { mapa: { raio, avisoMinas } } } = mundo;
  const teto = raio - avisoMinas - 10;
  const inicio = sorte.entre(0, VOLTA);
  const pontos = Array.from({ length: n }, (_, k) => {
    for (let t = 0; ; t++) {
      const a = inicio + ((k + sorte.entre(-0.25, 0.25) * (1 + t * 0.1)) * VOLTA) / n;
      const d = limitar((k % 2 ? teto * 0.82 : teto * 0.48) + sorte.entre(-8, 8) - t, 26, teto);
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      if (livre(mundo, x, z, 5) || t > 60) return { x, z };
    }
  });
  return embaralhar(sorte, pontos);
}

// as ilhas mais separadas entre si
function ilhasEspalhadas(mundo, n) {
  const resto = [...mundo.ilhas];
  const saida = resto.splice(mundo.sorte.inteiro(resto.length), 1);
  const folga = (i) => Math.min(...saida.map((o) => Math.hypot(o.x - i.x, o.z - i.z)));
  while (saida.length < n && resto.length) saida.push(...resto.splice(resto.indexOf(resto.reduce((a, b) => (folga(b) > folga(a) ? b : a))), 1));
  return saida;
}

export function abrirObjetivo(mundo) {
  const { objetivo: o } = mundo.fase.dados;
  const total = o.tipo === 'sobreviver' ? o.tempo : o.tipo === 'chefe' ? 1 : o.n;
  mundo.objetivo = { tipo: o.tipo, feito: 0, total, resta: o.tipo === 'sobreviver' ? o.tempo : 0, pontos: [] };
  const memoria = (mundo.roteiro.objetivo = { fila: [], alvos: new Map(), marco: 1, chefe: null });
  if (o.tipo === 'dominar') {
    const ilhas = ilhasEspalhadas(mundo, o.n);
    mundo.objetivo.total = ilhas.length;
    mundo.objetivo.pontos = ilhas.map((i) => ({ id: mundo.novoId(), x: i.x, z: i.z, raio: i.raio + 11, progresso: 0, feito: false }));
  } else if (o.tipo === 'catar' || o.tipo === 'cacar') {
    const juntas = o.tipo === 'catar' ? 2 : 1;
    const ate = o.tipo === 'catar' ? CARGA.ultima : ALVOS_ATE;
    memoria.fila = espalhar(mundo, o.n).map((p, k) => ({ ...p, em: k < juntas ? 0 : ((k - juntas + 1) / (o.n - juntas)) * ate }));
    surgir(mundo);
  }
}

// o bicho mais parrudo da fase vira alvo (o navio-bomba não: ele some ao encostar)
function tipoDoAlvo(mundo) {
  const tipos = Object.keys(mundo.mar.janelas[0].tipos).filter((t) => t !== 'brulote' && t !== 'gaivota').sort((a, b) => INIMIGOS[b].vida - INIMIGOS[a].vida);
  if (!tipos.length) tipos.push('caranguejo');
  return tipos[mundo.sorte.inteiro(Math.min(3, tipos.length))];
}

function marcarAlvo(mundo, p) {
  const tipo = tipoDoAlvo(mundo);
  const i = criarInimigo(mundo, tipo, p.x, p.z, { fatorVida: mundo.mar.alvo / INIMIGOS[tipo].vida, fatorDano: mundo.mar.dano[0][1] * 1.2 });
  i.raio *= 1.4;
  i.premio = i.marcado = i.dormindo = true;
  mundo.roteiro.objetivo.alvos.set(i.id, i);
  mundo.objetivo.pontos.push({ id: i.id, x: i.x, z: i.z, raio: i.raio + 2, progresso: 0, feito: false });
}

function surgir(mundo) {
  const { fila } = mundo.roteiro.objetivo;
  const { tipo, pontos } = mundo.objetivo;
  while (fila.length && mundo.tempo >= fila[0].em) {
    const p = fila.shift();
    if (tipo === 'cacar') marcarAlvo(mundo, p);
    else pontos.push({ id: mundo.novoId(), x: p.x, z: p.z, raio: CARGA.raio, progresso: 0, feito: false });
  }
}

const dentro = (mundo, p) => vivos(mundo).some((j) => Math.hypot(j.x - p.x, j.z - p.z) <= p.raio + (mundo.objetivo.tipo === 'catar' ? j.raio : 0));

function avancou(mundo, p) {
  const o = mundo.objetivo;
  mundo.eventos.push({ tipo: 'objetivo', feito: o.feito, total: o.total, x: p.x, z: p.z });
}

const PASSOS = {
  sobreviver(mundo) {
    const o = mundo.objetivo;
    o.feito = Math.min(o.total, Math.floor(mundo.tempo));
    o.resta = Math.max(0, o.total - mundo.tempo);
    const marco = mundo.roteiro.objetivo;
    if (mundo.tempo >= (o.total * marco.marco) / 4) { marco.marco++; avancou(mundo, mundo.jogador); }
    return mundo.tempo / o.total;
  },
  catar(mundo, dt) {
    return tomar(mundo, dt, 1e-6, 1);
  },
  dominar(mundo, dt) {
    return tomar(mundo, mundo.tempo > APRESSA ? dt * 2 : dt, DOMINIO / mundo.objetivo.total, PERDE);
  },
  cacar(mundo) {
    const o = mundo.objetivo;
    const { alvos } = mundo.roteiro.objetivo;
    let soma = o.feito;
    for (const p of o.pontos) {
      if (p.feito) continue;
      const i = alvos.get(p.id);
      p.x = i.x;
      p.z = i.z;
      p.progresso = limitar(1 - i.vida / i.vidaMax, 0, 1);
      if (i.dormindo && (i.vida < i.vidaMax || vivos(mundo).some((j) => Math.hypot(j.x - i.x, j.z - i.z) < ACORDA))) i.dormindo = false;
      if (i.vida <= 0 || i.fora) {
        p.feito = true;
        p.progresso = 1;
        o.feito++;
        soma++;
        avancou(mundo, p);
      } else soma += p.progresso * 0.9;
    }
    return soma / o.total;
  },
  chefe(mundo) {
    const o = mundo.objetivo;
    const memoria = mundo.roteiro.objetivo;
    memoria.chefe ??= mundo.inimigos.find((i) => i.chefe) ?? null;
    const i = memoria.chefe;
    if (!i) return 0;
    const parte = limitar(1 - i.vida / i.vidaMax, 0, 1);
    if (!o.pontos.length) o.pontos.push({ id: i.id, x: i.x, z: i.z, raio: i.raio + 2, progresso: 0, feito: false });
    Object.assign(o.pontos[0], { x: i.x, z: i.z, progresso: parte, feito: i.vida <= 0 });
    if (i.vida <= 0) { o.feito = 1; avancou(mundo, i); return 1; }
    if (parte >= memoria.marco / 4) { memoria.marco++; avancou(mundo, i); }
    return parte;
  },
};

// catar e dominar: ficar no círculo enche, sair esvazia
function tomar(mundo, dt, encher, esvaziar) {
  const o = mundo.objetivo;
  let soma = 0;
  for (const p of o.pontos) {
    if (!p.feito) {
      p.progresso = limitar(p.progresso + (dentro(mundo, p) ? dt / encher : -dt / esvaziar), 0, 1);
      if (p.progresso >= 1 - 1e-9) {
        p.progresso = 1;
        p.feito = true;
        o.feito++;
        avancou(mundo, p);
      }
    }
    soma += p.progresso;
  }
  return soma / o.total;
}

// ao fim de cada passo; devolve true quando o objetivo foi cumprido
export function passoObjetivo(mundo, dt) {
  surgir(mundo);
  mundo.feito = limitar(PASSOS[mundo.objetivo.tipo](mundo, dt), 0, 1);
  const o = mundo.objetivo;
  return o.feito >= o.total;
}
