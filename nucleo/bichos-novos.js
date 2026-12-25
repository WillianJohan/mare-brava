// Os seis bichos da segunda leva. Cada um pede uma decisão diferente de quem pilota; todo golpe avisa antes.
import { INIMIGOS, raioDe } from './dados/inimigos.js';
import { angulo, distancia, girar } from './geometria.js';
import { livre } from './inimigos.js';
import { criarZona } from './projetil.js';

export const ESPADA = { mira: 1.3, trava: 0.4, dardo: 16, velocidade: 22, tonto: 1 };
export const BAIACU = { perto: 7.5, incha: 0.9, inchado: 2, espinhos: 8 };
const RASTRO = { cada: 0.3, teto: 24, dura: 1.5, arma: 0.35 };
const TINTA = { cospe: 0.6, raio: 3.2, dura: 4.7, teto: 6 };
export const ARRAIA = { salto: 1.2, perto: 13, boia: 1.6, dano: 13 };
export const FANTASMA = { sumido: 1.8, desiste: 1.5, mira: 0.9, volta: 8 };

export const zonasDe = (mundo, fonte) => mundo.zonas.reduce((n, z) => n + (z.fonte === fonte ? 1 : 0), 0);
export const adiante = (i, velocidade, dt) => {
  i.vel = velocidade;
  i.x += Math.cos(i.rumo) * velocidade * dt;
  i.z += Math.sin(i.rumo) * velocidade * dt;
};
// mira que o gelo interrompeu recomeça, para o aviso nunca chegar atrasado
export const interrompida = (mundo, i) => {
  const parou = i.aviso > 0 && mundo.tempo - (i.alvo?.visto ?? mundo.tempo) > 0.2;
  if (i.alvo) i.alvo.visto = mundo.tempo;
  return parou;
};

export const bichosNovos = ({ navegar, rondar, disparar, pronto }) => ({
  // para, marca a linha no mar, atravessa reto e fica tonto
  espada(mundo, i, dt, ritmo) {
    const j = mundo.jogador;
    if (i.acao === 'tonto') {
      i.vel = 0;
      i.relogio -= dt;
      if (i.relogio <= 0) { i.acao = ''; i.espera = mundo.sorte.entre(2.5, 4); }
    } else if (i.acao === 'estocada') {
      adiante(i, ESPADA.velocidade * ritmo, dt);
      i.relogio -= dt * ritmo;
      if (i.relogio <= 0) { i.acao = 'tonto'; i.relogio = ESPADA.tonto; }
    } else if (i.acao === 'mirando') {
      i.vel = 0;
      if (interrompida(mundo, i)) { i.aviso = 0.01; i.alvo = null; }
      i.alvo ??= { visto: mundo.tempo, travado: false };
      if (i.alvo.travado) i.ex = i.ez = 0; // tiro não o tira da linha marcada
      i.aviso = Math.min(1, i.aviso + (dt * ritmo) / ESPADA.mira);
      if (i.aviso < ESPADA.trava) i.rumo = girar(i.rumo, angulo(i, j), 6 * dt);
      else if (!i.alvo.travado) {
        i.alvo.travado = true;
        const comprimento = ESPADA.dardo + i.raio;
        criarZona(mundo, {
          tipo: 'mira', dono: 'inimigo', forma: 'faixa', x: i.x + (Math.cos(i.rumo) * comprimento) / 2, z: i.z + (Math.sin(i.rumo) * comprimento) / 2,
          rumo: i.rumo, comprimento, largura: i.raio * 2 + 0.5, raio: i.raio, duracao: ((1 - i.aviso) * ESPADA.mira) / ritmo, fonte: i.tipo,
        });
      }
      if (i.aviso >= 1) { i.acao = 'estocada'; i.aviso = 0; i.alvo = null; i.relogio = ESPADA.dardo / ESPADA.velocidade; }
    } else {
      rondar(mundo, i, dt, ritmo, 10, INIMIGOS.espada.velocidade);
      i.espera -= dt * ritmo * (i.elite ? 1.5 : 1);
      if (i.espera <= 0 && distancia(i, j) < 14) { i.acao = 'mirando'; i.aviso = 0.01; i.alvo = null; }
    }
  },

  // incha perto do navio e solta um anel de espinhos; inchado não desce (nucleo/boca.js)
  baiacu(mundo, i, dt, ritmo) {
    const j = mundo.jogador;
    const { velocidade, tiro } = INIMIGOS.baiacu;
    if (i.acao === 'inchado') {
      navegar(mundo, i, angulo(i, j), velocidade * 0.4, dt, ritmo);
      i.relogio -= dt * ritmo;
      if (i.relogio <= 0) { i.acao = ''; i.espera = mundo.sorte.entre(3, 4.5); }
    } else if (i.acao === 'inchando') {
      navegar(mundo, i, angulo(i, j), velocidade * 0.3, dt, ritmo);
      i.aviso = Math.min(1, i.aviso + (dt * ritmo) / BAIACU.incha);
      if (i.aviso >= 1) {
        i.acao = 'inchado'; i.aviso = 0; i.relogio = BAIACU.inchado;
        const n = BAIACU.espinhos + (i.elite ? 4 : 0);
        for (let k = 0; k < n; k++) disparar(mundo, i, i.rumo + (k / n) * Math.PI * 2, { ...tiro, tipo: 'espinho' });
      }
    } else {
      navegar(mundo, i, angulo(i, j), velocidade, dt, ritmo);
      i.espera -= dt * ritmo;
      if (i.espera <= 0 && distancia(i, j) < BAIACU.perto) { i.acao = 'inchando'; i.aviso = 0.01; }
    }
    i.raio = raioDe(i);
  },

  // serpenteia e deixa choque para trás
  enguia(mundo, i, dt, ritmo) {
    const j = mundo.jogador;
    const d = distancia(i, j);
    navegar(mundo, i, angulo(i, j) + Math.sin(i.idade * 3.6 + i.id) * (d < 7 ? 0.4 : 1.2), INIMIGOS.enguia.velocidade, dt, ritmo);
    i.relogio += dt * ritmo;
    if (i.relogio < RASTRO.cada || d > 32) return;
    i.relogio = 0;
    if (zonasDe(mundo, i.tipo) >= RASTRO.teto) return;
    criarZona(mundo, {
      tipo: 'choque', dono: 'inimigo', x: i.x - Math.cos(i.rumo) * (i.raio + 0.8), z: i.z - Math.sin(i.rumo) * (i.raio + 0.8),
      raio: i.elite ? 1.9 : 1.1, dano: 5 * i.fatorDano, duracao: RASTRO.dura, pulso: RASTRO.arma, fonte: i.tipo,
    });
  },

  // fica de longe, cospe uma mancha que atrasa o navio e some num jato quando ele chega
  polvinho(mundo, i, dt, ritmo) {
    const j = mundo.jogador;
    const { velocidade, tiro } = INIMIGOS.polvinho;
    if (i.acao === 'jato') {
      adiante(i, 15 * ritmo, dt);
      i.relogio -= dt;
      if (i.relogio <= 0) i.acao = '';
      return;
    }
    if (distancia(i, j) < 6.5 && mundo.tempo >= i.golpe) {
      i.golpe = mundo.tempo + 4;
      i.acao = 'jato'; i.aviso = 0; i.relogio = 0.55; i.rumo = angulo(j, i);
      return;
    }
    rondar(mundo, i, dt, ritmo, tiro.alcance * 0.65, velocidade);
    if (i.acao === 'cuspindo') {
      i.aviso = Math.min(1, i.aviso + (dt * ritmo) / TINTA.cospe);
      if (i.aviso < 1) return;
      i.acao = ''; i.aviso = 0;
      if (zonasDe(mundo, i.tipo) >= TINTA.teto) return;
      const alvo = { x: j.x + j.vx * 0.9, z: j.z + j.vz * 0.9 };
      // rumo e comprimento guardam de onde veio a gosma, para a tela desenhar o voo
      criarZona(mundo, { tipo: 'tinta', dono: 'inimigo', ...alvo, raio: i.elite ? 4.8 : TINTA.raio, dano: 0, duracao: TINTA.dura, rumo: angulo(alvo, i), comprimento: distancia(alvo, i), fonte: i.tipo });
    } else if (pronto(mundo, i, dt, ritmo)) i.acao = 'cuspindo';
  },

  // plana por baixo, salta e cai num círculo marcado; no ar ninguém a alcança
  arraia(mundo, i, dt, ritmo) {
    const j = mundo.jogador;
    if (i.acao === 'salto' && i.alvo) {
      i.relogio += dt;
      i.salto = Math.min(1, i.relogio / ARRAIA.salto);
      const { de, para } = i.alvo;
      i.x = de.x + (para.x - de.x) * i.salto;
      i.z = de.z + (para.z - de.z) * i.salto;
      i.vel = 0;
      if (i.salto < 1) return;
      i.acao = 'boiando'; i.relogio = ARRAIA.boia; i.salto = 0; i.intangivel = false; i.alvo = null;
    } else if (i.acao === 'boiando') {
      i.vel = 0;
      i.relogio -= dt;
      if (i.relogio <= 0) { i.acao = ''; i.espera = mundo.sorte.entre(3, 4.5); }
    } else {
      i.acao = 'planando'; i.intangivel = false; i.submerso = 0.7;
      rondar(mundo, i, dt, ritmo, 8, INIMIGOS.arraia.velocidade);
      i.espera -= dt * ritmo * (i.elite ? 1.5 : 1);
      if (i.espera > 0 || distancia(i, j) > ARRAIA.perto) return;
      let para = { x: j.x + j.vx * 0.6, z: j.z + j.vz * 0.6 };
      if (!livre(mundo, para.x, para.z)) para = { x: j.x, z: j.z };
      i.acao = 'salto'; i.intangivel = true; i.submerso = 0; i.salto = 0.01; i.relogio = 0;
      i.alvo = { de: { x: i.x, z: i.z }, para };
      i.rumo = angulo(i, para);
      criarZona(mundo, { tipo: 'aviso', dono: 'inimigo', ...para, raio: i.raio * 2.1, dano: ARRAIA.dano * i.fatorDano, duracao: ARRAIA.salto + 0.03, fonte: i.tipo });
    }
  },

  // some, reaparece ao largo e só então aponta os canhões
  fantasma(mundo, i, dt, ritmo) {
    const j = mundo.jogador;
    const { velocidade, tiro } = INIMIGOS.fantasma;
    if (i.acao === 'sumido') {
      if (!i.alvo) {
        const a = angulo(j, i) + i.lado * mundo.sorte.entre(0.9, 1.8);
        i.alvo = { a, d: mundo.sorte.entre(11, 14) };
      }
      const ponto = { x: j.x + Math.cos(i.alvo.a) * i.alvo.d, z: j.z + Math.sin(i.alvo.a) * i.alvo.d };
      i.rumo = girar(i.rumo, angulo(i, ponto), 5 * dt);
      adiante(i, Math.min(14, distancia(i, ponto) * 3) * ritmo, dt);
      i.relogio -= dt * ritmo;
      // nunca reaparece em cima do navio
      const livreDeTodos = mundo.jogadores.every((o) => o.afundado > 0 || distancia(i, o) > FANTASMA.volta);
      // preso na borda, perto demais: tenta outro lado
      if (!livreDeTodos && i.relogio < -FANTASMA.desiste) { i.relogio = 0; i.alvo.a += Math.PI * 0.6 * i.lado; }
      if (i.relogio <= 0 && livreDeTodos) { i.acao = 'mirando'; i.intangivel = false; i.aviso = 0.01; i.alvo = null; }
    } else if (i.acao === 'mirando') {
      i.vel = 0;
      i.rumo = girar(i.rumo, angulo(i, j) + (Math.PI / 2) * i.lado, 2 * dt);
      i.aviso = Math.min(1, i.aviso + (dt * ritmo) / FANTASMA.mira);
      if (i.aviso < 1) return;
      const n = tiro.quantidade + (i.elite ? 2 : 0);
      for (let k = 0; k < n; k++) disparar(mundo, i, angulo(i, j) + (k - (n - 1) / 2) * 0.18, tiro);
      i.acao = ''; i.aviso = 0; i.espera = tiro.recarga * mundo.sorte.entre(0.85, 1.15) * (i.elite ? 0.6 : 1);
    } else {
      rondar(mundo, i, dt, ritmo, tiro.alcance * 0.65, velocidade);
      i.espera -= dt * ritmo;
      if (i.espera <= 0 && distancia(i, j) < tiro.alcance * 1.3) { i.acao = 'sumido'; i.intangivel = true; i.relogio = FANTASMA.sumido; i.alvo = null; }
    }
  },
});
