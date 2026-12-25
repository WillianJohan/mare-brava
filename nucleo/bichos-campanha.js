// Os bichos comuns que só a campanha tem. Cada um é uma ideia só, e a resposta se aprende olhando.
import { adiante, interrompida, zonasDe } from './bichos-novos.js';
import { INIMIGOS } from './dados/inimigos.js';
import { angulo, diferenca, distancia, girar } from './geometria.js';
import { livre } from './inimigos.js';
import { criarZona } from './projetil.js';

export const JACARE = { alcance: 10, cone: 0.7, mira: 0.65, bote: 0.45, velocidade: 20, boia: 1.8, afunda: 0.45 };
export const SAPO = { voo: 0.8, passo: 9, lingua: 10, mira: 0.55, estica: 0.45, dano: 5, presa: 1.8 };
export const DRAGONETE = { cospe: 0.6, cai: 1.3, raio: 2.8, mira: 0.7, velocidade: 17, rasante: 1.1, baixo: 1.5 };
export const PINGUIM = { mira: 0.8, velocidade: 24, ida: 20, volta: 14, tonto: 1.9 };

const TAU = Math.PI * 2;
const recomecarMira = (mundo, i) => {
  if (!interrompida(mundo, i)) { i.alvo ??= { visto: mundo.tempo }; return false; }
  i.aviso = 0; i.acao = ''; i.alvo = null; i.espera = 0.5;
  return true;
};
const linha = (mundo, i, x, z, rumo, comprimento, largura, duracao) => criarZona(mundo, {
  tipo: 'mira', dono: 'inimigo', forma: 'faixa', x: x + (Math.cos(rumo) * comprimento) / 2, z: z + (Math.sin(rumo) * comprimento) / 2,
  rumo, comprimento, largura, raio: largura / 2, duracao, fonte: i.tipo,
});

// bate na ilha ou na beira do mapa e sai pelo ângulo de volta; devolve true se bateu
function ricochetear(mundo, i) {
  let nx = 0, nz = 0;
  for (const ilha of mundo.ilhas) {
    const d = Math.hypot(i.x - ilha.x, i.z - ilha.z) || 1;
    const minimo = ilha.raio + i.raio * 0.8;
    if (d >= minimo) continue;
    nx = (i.x - ilha.x) / d; nz = (i.z - ilha.z) / d;
    i.x = ilha.x + nx * minimo; i.z = ilha.z + nz * minimo;
  }
  const longe = Math.hypot(i.x, i.z);
  if (longe > mundo.config.mapa.raio - 4) { nx = -i.x / longe; nz = -i.z / longe; }
  const contra = Math.cos(i.rumo) * nx + Math.sin(i.rumo) * nz;
  if (contra >= 0) return false;
  i.rumo = Math.atan2(Math.sin(i.rumo) - 2 * contra * nz, Math.cos(i.rumo) - 2 * contra * nx);
  return true;
}

export const bichosDaCampanha = ({ navegar, rondar }) => ({
  // finge de tronco; só morde quem passa na frente, e depois do bote fica boiando
  jacare(mundo, i, dt, ritmo) {
    const j = mundo.jogador;
    const d = distancia(i, j);
    if (i.acao === 'mirando') {
      i.vel = 0;
      if (recomecarMira(mundo, i)) return;
      i.submerso = 0;
      i.aviso = Math.min(1, i.aviso + (dt * ritmo) / JACARE.mira);
      if (i.aviso >= 1) { i.acao = 'bote'; i.aviso = 0; i.alvo = null; i.relogio = JACARE.bote; i.contatoEm = 0; }
    } else if (i.acao === 'bote') {
      adiante(i, JACARE.velocidade * ritmo, dt);
      i.relogio -= dt * ritmo;
      if (i.relogio <= 0) { i.acao = 'boiando'; i.relogio = JACARE.boia; }
    } else if (i.acao === 'boiando') {
      i.vel = 0; i.submerso = 0;
      i.contatoEm = Math.max(i.contatoEm, 0.3);
      i.relogio -= dt;
      if (i.relogio <= 0) { i.acao = 'tronco'; i.espera = mundo.sorte.entre(1.2, 2.2); }
    } else {
      i.acao = 'tronco';
      i.submerso = JACARE.afunda;
      // tronco não machuca quem esbarra: dá para comer de lado
      i.contatoEm = Math.max(i.contatoEm, 0.3);
      i.espera -= dt * ritmo * (i.elite ? 1.5 : 1);
      if (d > 20) navegar(mundo, i, angulo(i, j), INIMIGOS.jacare.velocidade, dt, ritmo);
      else {
        i.vel = 0.5 * ritmo;
        i.rumo = girar(i.rumo, angulo(i, j), 0.4 * ritmo * dt);
        i.x += Math.cos(i.rumo) * i.vel * dt;
        i.z += Math.sin(i.rumo) * i.vel * dt;
      }
      if (i.espera > 0 || d > JACARE.alcance || Math.abs(diferenca(i.rumo, angulo(i, j))) > JACARE.cone) return;
      i.rumo = angulo(i, { x: j.x + j.vx * 0.4, z: j.z + j.vz * 0.4 });
      i.acao = 'mirando'; i.aviso = 0.01; i.alvo = null;
      linha(mundo, i, i.x, i.z, i.rumo, JACARE.velocidade * JACARE.bote + i.raio, i.raio * 2, JACARE.mira / ritmo);
    }
  },

  // pula de ponto em ponto (no ar ninguém o acerta) e, pousado, lambe quem está perto
  sapo(mundo, i, dt, ritmo) {
    const j = mundo.jogador;
    const d = distancia(i, j);
    i.vel = 0;
    // trazido de longe no meio do pulo: pousa e recomeça
    if (i.acao === 'salto' && !i.alvo) { i.acao = ''; i.salto = 0; i.intangivel = false; i.espera = 0.5; }
    if (i.acao === 'salto') {
      i.relogio += dt * ritmo;
      i.salto = Math.min(1, i.relogio / SAPO.voo);
      const { de, para } = i.alvo;
      i.x = de.x + (para.x - de.x) * i.salto;
      i.z = de.z + (para.z - de.z) * i.salto;
      if (i.salto < 1) return;
      i.acao = ''; i.salto = 0; i.intangivel = false; i.alvo = null; i.espera = i.golpe ? 0.5 : mundo.sorte.entre(1.2, 1.8);
    } else if (i.acao === 'mirando') {
      if (recomecarMira(mundo, i)) return;
      i.aviso = Math.min(1, i.aviso + (dt * ritmo) / SAPO.mira);
      if (i.aviso < 1) return;
      i.acao = 'lingua'; i.aviso = 0; i.alvo = null; i.relogio = SAPO.estica;
      const sai = i.raio * 0.6;
      const x = i.x + Math.cos(i.rumo) * sai;
      const z = i.z + Math.sin(i.rumo) * sai;
      criarZona(mundo, {
        tipo: 'lingua', dono: 'inimigo', forma: 'faixa', x: x + (Math.cos(i.rumo) * SAPO.lingua) / 2, z: z + (Math.sin(i.rumo) * SAPO.lingua) / 2,
        rumo: i.rumo, comprimento: SAPO.lingua, largura: 1.3, raio: 0.6, dano: SAPO.dano * i.fatorDano, duracao: SAPO.estica, fonte: i.tipo, pegos: [],
      });
    } else if (i.acao === 'lingua') {
      i.relogio -= dt;
      if (i.relogio <= 0) { i.acao = ''; i.espera = SAPO.presa; }
    } else {
      i.intangivel = false;
      if (i.espera > SAPO.presa * 0.5) i.rumo = girar(i.rumo, angulo(i, j), 4 * ritmo * dt);
      i.espera -= dt * ritmo * (i.elite ? 1.5 : 1);
      if (i.espera > 0) return;
      if (i.golpe && d < SAPO.lingua) {
        i.golpe = 0;
        i.rumo = angulo(i, { x: j.x + j.vx * 0.35, z: j.z + j.vz * 0.35 });
        i.acao = 'mirando'; i.aviso = 0.01; i.alvo = null;
        linha(mundo, i, i.x, i.z, i.rumo, SAPO.lingua + i.raio * 0.6, 1.3, SAPO.mira / ritmo);
        return;
      }
      let para = null;
      for (let k = 0; k < 8 && !para; k++) {
        // longe, vem aos pulos; perto, pousa em volta, ao alcance da língua
        const a = d > 13 ? angulo(i, j) + mundo.sorte.entre(-0.7, 0.7) : mundo.sorte.entre(0, TAU);
        const r = d > 13 ? Math.min(SAPO.passo, d - 6) : mundo.sorte.entre(5.5, 8.5);
        const de = d > 13 ? i : j;
        const p = { x: de.x + Math.cos(a) * r, z: de.z + Math.sin(a) * r };
        if (livre(mundo, p.x, p.z) && distancia(i, p) > 3 && distancia(i, p) < 17) para = p;
      }
      if (!para) { i.espera = 0.4; return; }
      i.golpe = 1;
      i.acao = 'salto'; i.intangivel = true; i.salto = 0.01; i.relogio = 0;
      i.alvo = { de: { x: i.x, z: i.z }, para };
      i.rumo = angulo(i, para);
      criarZona(mundo, { tipo: 'sombra', dono: 'inimigo', ...para, raio: i.raio, duracao: SAPO.voo / ritmo, fonte: i.tipo });
    }
  },

  // roda no alto cuspindo bolas lentas que caem no lugar marcado; de vez em quando mergulha e fica baixo
  dragonete(mundo, i, dt, ritmo) {
    const j = mundo.jogador;
    const { velocidade, tiro } = INIMIGOS.dragonete;
    if (i.acao === 'mirando') {
      i.vel = 0;
      if (recomecarMira(mundo, i)) return;
      i.aviso = Math.min(1, i.aviso + (dt * ritmo) / DRAGONETE.mira);
      if (i.aviso >= 1) { i.acao = 'rasante'; i.aviso = 0; i.alvo = null; i.relogio = DRAGONETE.rasante; i.contatoEm = 0; }
    } else if (i.acao === 'rasante') {
      adiante(i, DRAGONETE.velocidade * ritmo, dt);
      i.relogio -= dt * ritmo;
      if (i.relogio <= 0) { i.acao = 'baixo'; i.relogio = DRAGONETE.baixo; }
    } else if (i.acao === 'baixo') {
      navegar(mundo, i, i.rumo, 1.5, dt, ritmo);
      i.relogio -= dt;
      if (i.relogio <= 0) { i.acao = ''; i.espera = mundo.sorte.entre(2, 3.5); }
    } else {
      rondar(mundo, i, dt, ritmo * (i.acao === 'cuspindo' ? 0.4 : 1), 10, velocidade);
      if (i.acao === 'cuspindo') {
        i.aviso = Math.min(1, i.aviso + (dt * ritmo) / DRAGONETE.cospe);
        if (i.aviso < 1) return;
        i.acao = ''; i.aviso = 0; i.espera = tiro.recarga * mundo.sorte.entre(0.85, 1.15) * (i.elite ? 0.6 : 1);
        if (zonasDe(mundo, i.tipo) >= 12) return;
        const alvo = { x: j.x + j.vx * 0.8, z: j.z + j.vz * 0.8 };
        const raio = DRAGONETE.raio * (i.elite ? 1.5 : 1);
        criarZona(mundo, { tipo: 'aviso', dono: 'inimigo', ...alvo, raio, dano: tiro.dano * i.fatorDano, duracao: DRAGONETE.cai, elemento: 'fogo', fonte: i.tipo });
        // rumo e comprimento guardam de onde a bola saiu, para a tela desenhar o arco
        criarZona(mundo, { tipo: 'bola', dono: 'inimigo', ...alvo, raio: 0.1, duracao: DRAGONETE.cai, rumo: angulo(alvo, i), comprimento: distancia(alvo, i), fonte: i.tipo });
        return;
      }
      i.espera -= dt * ritmo;
      if (i.espera > 0 || distancia(i, j) > tiro.alcance) return;
      if (i.golpe++ % 3 < 2) { i.acao = 'cuspindo'; i.aviso = 0.01; return; }
      i.rumo = angulo(i, j);
      i.acao = 'mirando'; i.aviso = 0.01; i.alvo = null;
      linha(mundo, i, i.x, i.z, i.rumo, DRAGONETE.velocidade * DRAGONETE.rasante, i.raio * 2.2, DRAGONETE.mira / ritmo);
    }
  },

  // ginga devagar até marcar o caminho; desliza, quica, volta e fica tonto
  pinguim(mundo, i, dt, ritmo) {
    const j = mundo.jogador;
    if (i.acao === 'mirando') {
      i.vel = 0;
      const guardado = i.alvo;
      if (!guardado || interrompida(mundo, i)) { i.acao = ''; i.aviso = 0; i.alvo = null; i.espera = 0.5; return; }
      i.aviso = Math.min(1, i.aviso + (dt * ritmo) / PINGUIM.mira);
      if (i.aviso >= 1) { i.acao = 'deslizando'; i.aviso = 0; i.relogio = guardado.ida; i.contatoEm = 0; }
    } else if (i.acao === 'deslizando') {
      const passo = Math.min(PINGUIM.velocidade * ritmo * dt, i.relogio);
      adiante(i, passo / dt, dt);
      i.relogio -= passo;
      // bateu em ilha ou na beira: o caminho marcado já não vale, segue o do quique
      if (ricochetear(mundo, i)) { if (i.alvo) { i.alvo = null; i.relogio = Math.max(i.relogio, 8); } }
      if (i.relogio > 1e-6) return;
      if (i.alvo?.rumo != null) { i.rumo = i.alvo.rumo; i.relogio = PINGUIM.volta; i.alvo = null; i.contatoEm = Math.min(i.contatoEm, 0.2); return; }
      i.acao = 'tonto'; i.relogio = PINGUIM.tonto;
    } else if (i.acao === 'tonto') {
      i.vel = 0;
      i.contatoEm = Math.max(i.contatoEm, 0.3);
      i.relogio -= dt;
      if (i.relogio <= 0) { i.acao = ''; i.espera = mundo.sorte.entre(2.5, 4); }
    } else {
      rondar(mundo, i, dt, ritmo, 10, INIMIGOS.pinguim.velocidade);
      i.espera -= dt * ritmo * (i.elite ? 1.5 : 1);
      if (i.espera > 0 || distancia(i, j) > 15) return;
      i.rumo = angulo(i, { x: j.x + j.vx * 0.4, z: j.z + j.vz * 0.4 });
      const ida = Math.min(PINGUIM.ida, distancia(i, j) + 5);
      const volta = i.rumo + Math.PI - i.lado * 0.55;
      i.acao = 'mirando'; i.aviso = 0.01;
      i.alvo = { visto: mundo.tempo, ida, rumo: volta };
      const dobra = { x: i.x + Math.cos(i.rumo) * ida, z: i.z + Math.sin(i.rumo) * ida };
      const tempo = PINGUIM.mira / ritmo;
      linha(mundo, i, i.x, i.z, i.rumo, ida, i.raio * 2, tempo + ida / PINGUIM.velocidade);
      linha(mundo, i, dobra.x, dobra.z, volta, PINGUIM.volta, i.raio * 2, tempo + (ida + PINGUIM.volta) / PINGUIM.velocidade);
    }
  },
});
