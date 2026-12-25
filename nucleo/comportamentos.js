// Como cada tipo se mexe e ataca. Assinatura: (mundo, inimigo, dt, ritmo), com ritmo < 1 quando está lento.
import { bichosDaCampanha } from './bichos-campanha.js';
import { bichosNovos } from './bichos-novos.js';
import { holandes, kraken, leviata, megalodonte, tentaculo } from './chefes.js';
import { dragao } from './chefes/dragao.js';
import { reicaranguejo } from './chefes/reicaranguejo.js';
import { INIMIGOS } from './dados/inimigos.js';
import { angulo, diferenca, distancia, girar } from './geometria.js';
import { criarInimigo, livre } from './inimigos.js';
import { criarProjetil, criarZona } from './projetil.js';

const LIMITE_BALAS = 50;

export function empurrarParaFora(mundo, i) {
  for (const ilha of mundo.ilhas) {
    const dx = i.x - ilha.x;
    const dz = i.z - ilha.z;
    const minimo = ilha.raio + i.raio * 0.7;
    if (Math.abs(dx) > minimo || Math.abs(dz) > minimo) continue;
    const d = Math.hypot(dx, dz) || 0.01;
    if (d < minimo) { i.x = ilha.x + (dx / d) * minimo; i.z = ilha.z + (dz / d) * minimo; }
  }
}

// se há ilha no caminho, desvia o rumo pela tangente
function contornar(mundo, i, rumo) {
  const c = Math.cos(rumo);
  const s = Math.sin(rumo);
  for (const ilha of mundo.ilhas) {
    const dx = ilha.x - i.x;
    const dz = ilha.z - i.z;
    const folga = ilha.raio + i.raio;
    const frente = dx * c + dz * s;
    if (frente <= 0 || frente > folga + 5) continue;
    const lado = dz * c - dx * s;
    if (Math.abs(lado) < folga) return rumo - (lado > 0 ? 1 : -1) * 1.2;
  }
  return rumo;
}

// vira no limite do tipo e anda para onde a proa aponta
export function navegar(mundo, i, rumo, velocidade, dt, ritmo) {
  const d = INIMIGOS[i.tipo];
  const alvo = d.voa || d.atravessa ? rumo : contornar(mundo, i, rumo);
  i.rumo = girar(i.rumo, alvo, d.giro * ritmo * dt);
  i.vel = velocidade * ritmo;
  i.x += Math.cos(i.rumo) * i.vel * dt;
  i.z += Math.sin(i.rumo) * i.vel * dt;
}

export const balasVivas = (mundo) => mundo.projeteis.reduce((n, p) => n + (p.dono === 'inimigo' ? 1 : 0), 0);

export function disparar(mundo, i, rumo, { velocidade, dano, alcance = 30, tipo = 'bala-inimiga', duracao = 0 }) {
  if (balasVivas(mundo) >= LIMITE_BALAS) return;
  const sai = i.raio * 0.8;
  criarProjetil(mundo, {
    tipo, dono: 'inimigo', x: i.x + Math.cos(rumo) * sai, z: i.z + Math.sin(rumo) * sai, rumo,
    vx: Math.cos(rumo) * velocidade, vz: Math.sin(rumo) * velocidade, raio: tipo === 'nota' ? 0.7 : 0.45,
    dano: dano * i.fatorDano, vida: (alcance * 1.4) / velocidade, duracao, fonte: i.tipo,
  });
}

// mantém uma distância, rodando em volta do jogador
function rondar(mundo, i, dt, ritmo, perto, velocidade) {
  const j = mundo.jogador;
  const d = distancia(i, j);
  const para = angulo(i, j);
  const desvio = d > perto * 1.25 ? 0 : d < perto * 0.75 ? Math.PI * 0.8 : Math.PI / 2;
  navegar(mundo, i, para + desvio * i.lado, velocidade, dt, ritmo);
}

// recarga de um tiro, que só começa a valer dentro do alcance
function pronto(mundo, i, dt, ritmo) {
  const { alcance, recarga } = INIMIGOS[i.tipo].tiro;
  i.espera -= dt * ritmo;
  if (i.espera > 0 || distancia(i, mundo.jogador) > alcance * 1.15) return false;
  i.espera = recarga * mundo.sorte.entre(0.85, 1.15) * (i.elite ? 0.6 : 1);
  return true;
}

export const COMPORTAMENTOS = {
  piranha(mundo, i, dt, ritmo) {
    const d = INIMIGOS.piranha;
    const zigue = Math.sin(i.idade * 6 + i.id) * 0.7;
    const perto = distancia(i, mundo.jogador) < 6;
    navegar(mundo, i, angulo(i, mundo.jogador) + (perto ? 0 : zigue), d.velocidade, dt, ritmo);
  },

  caranguejo(mundo, i, dt, ritmo) {
    // anda de lado: o corpo fica atravessado em relação ao caminho
    const para = angulo(i, mundo.jogador) + Math.sin(i.idade * 1.7 + i.id) * 0.5;
    const rumo = contornar(mundo, i, para);
    i.rumo = girar(i.rumo, rumo - (Math.PI / 2) * i.lado, INIMIGOS.caranguejo.giro * ritmo * dt);
    i.vel = INIMIGOS.caranguejo.velocidade * ritmo * (0.8 + 0.3 * Math.abs(Math.sin(i.idade * 5 + i.id)));
    i.x += Math.cos(rumo) * i.vel * dt;
    i.z += Math.sin(rumo) * i.vel * dt;
  },

  gaivota(mundo, i, dt, ritmo) {
    const j = mundo.jogador;
    if (!i.alvo || distancia(i, i.alvo) < 4) {
      // rasante: mira além do jogador e passa direto
      const a = angulo(i, j) + mundo.sorte.entre(-0.25, 0.25);
      const d = distancia(i, j) + 16;
      i.alvo = { x: i.x + Math.cos(a) * d, z: i.z + Math.sin(a) * d };
    }
    i.acao = distancia(i, j) < 10 ? 'rasante' : '';
    navegar(mundo, i, angulo(i, i.alvo), INIMIGOS.gaivota.velocidade, dt, ritmo);
  },

  aguaviva(mundo, i, dt, ritmo) {
    navegar(mundo, i, angulo(i, mundo.jogador) + Math.sin(i.idade * 0.7 + i.id) * 1.1, INIMIGOS.aguaviva.velocidade * (0.6 + 0.6 * Math.max(0, Math.sin(i.idade * 2.4 + i.id))), dt, ritmo);
    i.relogio += dt * ritmo;
    i.aviso = i.relogio > 6 ? Math.min(1, (i.relogio - 6) / 1) : 0;
    if (i.relogio >= 7) {
      i.relogio = mundo.sorte.entre(0, 2);
      i.aviso = 0;
      if (distancia(i, mundo.jogador) < 30) criarZona(mundo, { tipo: 'choque', dono: 'inimigo', x: i.x, z: i.z, raio: i.elite ? 6 : 2.6, dano: 6 * i.fatorDano, duracao: 1.8, fonte: i.tipo });
    }
  },

  bote(mundo, i, dt, ritmo) {
    const { velocidade, tiro } = INIMIGOS.bote;
    rondar(mundo, i, dt, ritmo, tiro.alcance * 0.75, velocidade);
    if (pronto(mundo, i, dt, ritmo)) disparar(mundo, i, angulo(i, mundo.jogador), tiro);
    i.aviso = i.espera < 0.5 && distancia(i, mundo.jogador) < tiro.alcance ? 1 - Math.max(0, i.espera) / 0.5 : 0;
  },

  tartaruga(mundo, i, dt, ritmo) {
    navegar(mundo, i, angulo(i, mundo.jogador), INIMIGOS.tartaruga.velocidade, dt, ritmo);
    // o casco protege quem vem pela frente
    const deFrente = Math.abs(diferenca(i.rumo, angulo(i, mundo.jogador))) < Math.PI * 0.4;
    i.resistencia = deFrente ? 0.3 : 1;
    i.acao = deFrente ? 'blindada' : '';
  },

  brulote(mundo, i, dt, ritmo) {
    const j = mundo.jogador;
    const { velocidade } = INIMIGOS.brulote;
    if (i.acao === 'investida') {
      // reto, sem contornar nem corrigir
      i.vel = velocidade * 1.6 * ritmo;
      i.x += Math.cos(i.rumo) * i.vel * dt;
      i.z += Math.sin(i.rumo) * i.vel * dt;
      i.relogio -= dt;
      if (i.relogio <= 0) { i.acao = ''; i.aviso = 0; i.espera = 1.5; }
    } else if (i.acao === 'mirando') {
      i.vel = 0;
      i.aviso = Math.min(1, i.aviso + dt * ritmo);
      if (i.aviso < 0.7) i.rumo = girar(i.rumo, angulo(i, j), 2 * dt);
      if (i.aviso >= 1) { i.acao = 'investida'; i.relogio = 1.6; }
    } else {
      i.espera -= dt;
      navegar(mundo, i, angulo(i, j), velocidade * 0.7, dt, ritmo);
      if (i.espera <= 0 && distancia(i, j) < 17) i.acao = 'mirando';
    }
  },

  sereia(mundo, i, dt, ritmo) {
    const { velocidade, tiro } = INIMIGOS.sereia;
    rondar(mundo, i, dt, ritmo, tiro.alcance * 0.7, velocidade);
    if (pronto(mundo, i, dt, ritmo)) {
      const a = angulo(i, mundo.jogador);
      const leque = i.elite ? [-0.45, -0.15, 0.15, 0.45] : [0];
      for (const d of leque) disparar(mundo, i, a + d, { ...tiro, tipo: 'nota', duracao: tiro.lentidao });
    }
    i.aviso = i.espera < 0.6 && distancia(i, mundo.jogador) < tiro.alcance ? 1 - Math.max(0, i.espera) / 0.6 : 0;
  },

  canhoneira(mundo, i, dt, ritmo) {
    const { velocidade, tiro } = INIMIGOS.canhoneira;
    const mirando = i.acao === 'mirando';
    rondar(mundo, i, dt, ritmo * (mirando ? 0.35 : 1), tiro.alcance * 0.7, velocidade);
    if (mirando) {
      i.aviso = Math.min(1, i.aviso + (dt * ritmo) / 0.9);
      if (i.aviso >= 1) {
        const a = angulo(i, mundo.jogador);
        const n = tiro.quantidade + (i.elite ? 4 : 0);
        for (let k = 0; k < n; k++) disparar(mundo, i, a + (k - (n - 1) / 2) * 0.2, tiro);
        i.acao = ''; i.aviso = 0;
      }
    } else if (pronto(mundo, i, dt, ritmo)) i.acao = 'mirando';
  },

  // ronda só com a barbatana de fora, encara, e dá um bote curto e reto
  tubarao(mundo, i, dt, ritmo) {
    const j = mundo.jogador;
    const { velocidade } = INIMIGOS.tubarao;
    if (i.acao === 'bote') {
      i.vel = velocidade * 2.1 * ritmo;
      i.x += Math.cos(i.rumo) * i.vel * dt;
      i.z += Math.sin(i.rumo) * i.vel * dt;
      i.relogio -= dt * ritmo;
      if (i.relogio <= 0) { i.acao = 'rondando'; i.submerso = 0.4; i.espera = mundo.sorte.entre(3, 5.5); }
      return;
    }
    if (i.acao !== 'rondando') { i.acao = 'rondando'; i.espera += 1; }
    // quem foi trazido de longe perde o alvo
    i.alvo ??= { raio: mundo.sorte.entre(12, 16) };
    i.submerso = 0.4;
    if (i.aviso > 0) {
      i.vel = 0;
      i.aviso = Math.min(1, i.aviso + (dt * ritmo) / 0.5);
      // para de corrigir a mira no meio do aviso, para dar para sair da frente
      if (i.aviso < 0.6) i.rumo = girar(i.rumo, angulo(i, j), 5 * dt);
      if (i.aviso >= 1) { i.aviso = 0; i.acao = 'bote'; i.submerso = 0; i.relogio = 1; }
      return;
    }
    i.espera -= dt * ritmo;
    const d = distancia(i, j);
    if (i.espera <= 0 && d < i.alvo.raio + 3) { i.aviso = 0.01; return; }
    // mira um ponto do círculo um pouco adiante de onde está
    const a = angulo(j, i) + i.lado * 0.6;
    const ponto = { x: j.x + Math.cos(a) * i.alvo.raio, z: j.z + Math.sin(a) * i.alvo.raio };
    navegar(mundo, i, angulo(i, d > i.alvo.raio + 8 ? j : ponto), velocidade, dt, ritmo);
  },

  jangada(mundo, i, dt, ritmo) {
    const j = mundo.jogador;
    const { velocidade, tiro } = INIMIGOS.jangada;
    const d = distancia(i, j);
    navegar(mundo, i, angulo(i, j), velocidade * (d < 10 ? 0.25 : 1), dt, ritmo);
    i.espera -= dt * ritmo;
    const naMira = d < tiro.alcance && Math.abs(diferenca(i.rumo, angulo(i, j))) < 0.35;
    i.aviso = naMira && i.espera < 0.5 ? 1 - Math.max(0, i.espera) / 0.5 : 0;
    if (naMira && i.espera <= 0) {
      disparar(mundo, i, angulo(i, j), tiro);
      i.espera = tiro.recarga * mundo.sorte.entre(0.85, 1.15);
      i.aviso = 0;
    }
  },

  corsario(mundo, i, dt, ritmo) {
    const { velocidade, tiro } = INIMIGOS.corsario;
    rondar(mundo, i, dt, ritmo * (i.acao === 'mirando' ? 0.5 : 1), tiro.alcance * 0.65, velocidade);
    salvaDeBordo(mundo, i, dt, ritmo, tiro);
  },

  capitao(mundo, i, dt, ritmo) {
    const { velocidade, tiro } = INIMIGOS.capitao;
    rondar(mundo, i, dt, ritmo * (i.acao === 'mirando' ? 0.5 : 1), tiro.alcance * 0.65, velocidade);
    if (!salvaDeBordo(mundo, i, dt, ritmo, tiro)) return;
    // vira de bordo: a próxima salva sai pelo outro lado
    i.lado = -i.lado;
    if (i.golpe++ % 3 === 0 && mundo.inimigos.filter((o) => o.tipo === 'jangada').length < 5) {
      for (const lado of [-1, 1]) {
        const a = i.rumo + lado * Math.PI * 0.75;
        const x = i.x + Math.cos(a) * 9;
        const z = i.z + Math.sin(a) * 9;
        if (livre(mundo, x, z)) criarInimigo(mundo, 'jangada', x, z, { fatorVida: 4, fatorDano: i.fatorDano });
      }
    }
  },

  tentaculo, kraken, holandes, leviata, megalodonte, reicaranguejo,
};

Object.assign(COMPORTAMENTOS, bichosNovos({ navegar, rondar, disparar, pronto }), bichosDaCampanha({ navegar, rondar }), { dragao });

// quando está de lado para o navio, avisa e solta as balas em fila ao longo do casco; devolve true ao atirar
function salvaDeBordo(mundo, i, dt, ritmo, tiro) {
  const j = mundo.jogador;
  const para = angulo(i, j);
  if (i.acao === 'mirando') {
    i.aviso = Math.min(1, i.aviso + (dt * ritmo) / 0.8);
    if (i.aviso < 1) return false;
    const n = tiro.quantidade;
    for (let k = 0; k < n; k++) {
      const ao = (k - (n - 1) / 2) * i.raio * 0.45;
      disparar(mundo, { ...i, x: i.x + Math.cos(i.rumo) * ao, z: i.z + Math.sin(i.rumo) * ao }, para + (k - (n - 1) / 2) * 0.1, tiro);
    }
    i.acao = ''; i.aviso = 0;
    i.espera = tiro.recarga * mundo.sorte.entre(0.85, 1.15);
    return true;
  }
  i.espera -= dt * ritmo;
  const deLado = Math.abs(Math.abs(diferenca(i.rumo, para)) - Math.PI / 2) < 0.6;
  // se não conseguir se pôr de lado, atira assim mesmo
  if (i.espera <= 0 && distancia(i, j) < tiro.alcance && (deLado || i.espera < -2)) i.acao = 'mirando';
  return false;
}
