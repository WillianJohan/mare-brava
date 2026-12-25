// Navegação do navio, limite de minas e ilhas.
import { furiaDe } from './dados/furias.js';
import { navioPorId } from './dados/navios.js';
import { terminar } from './dano.js';
import { girar, limitar } from './geometria.js';
import { aderenciaDoMar, arrastar, freioDoMar } from './campanha/perigos.js';

// quanto a velocidade máxima muda com vento a favor e com lentidão
export const EMBALO = 1.45;
export const LENTO = 0.7;

export function passoJogador(mundo, entrada, dt) {
  const j = mundo.jogador;
  const cfg = mundo.config.jogador;
  const navio = navioPorId(j.navio);
  j.invulneravel = Math.max(0, j.invulneravel - dt);
  j.vento = Math.max(0, j.vento - dt);
  j.lento = Math.max(0, j.lento - dt);
  if (j.atributos.regeneracao) j.vida = Math.min(j.vidaMax, j.vida + j.atributos.regeneracao * dt);

  const forca = Math.min(1, Math.hypot(entrada.x, entrada.z));
  const antes = j.rumo;
  if (forca > 0.08) j.rumo = girar(j.rumo, Math.atan2(entrada.z, entrada.x), navio.giro * j.atributos.giro * dt);
  j.curva = limitar((j.rumo - antes) / dt / navio.giro, -1, 1); // para o casco inclinar na curva
  const maxima = navio.velocidade * j.atributos.velocidade * (j.vento > 0 ? EMBALO : 1) * (j.lento > 0 ? LENTO : 1) * freioDoMar(mundo.perigos, j)
    * (j.furia.t >= 0 ? furiaDe(j.furiaDe).embalo ?? 1 : 1);
  const alvo = forca > 0.08 ? maxima * forca : 0;
  j.vel += (alvo - j.vel) * Math.min(1, (alvo > j.vel ? cfg.aceleracao : cfg.freio) * dt);
  // a velocidade demora um tico para acompanhar a proa: é o que dá sensação de barco
  const k = Math.min(1, cfg.deriva * aderenciaDoMar(mundo.perigos, j) * dt);
  j.vx += (Math.cos(j.rumo) * j.vel - j.vx) * k;
  j.vz += (Math.sin(j.rumo) * j.vel - j.vz) * k;
  j.x += j.vx * dt;
  j.z += j.vz * dt;
  arrastar(mundo.perigos, j, dt); // correnteza, lodo e gelo: nucleo/campanha/perigos.js

  for (const i of mundo.ilhas) {
    const d = Math.hypot(j.x - i.x, j.z - i.z) || 1;
    const minimo = i.raio + j.largura * 0.6;
    if (d < minimo) { j.x = i.x + ((j.x - i.x) / d) * minimo; j.z = i.z + ((j.z - i.z) / d) * minimo; }
  }
  const { raio, avisoMinas } = mundo.config.mapa;
  const longe = Math.hypot(j.x, j.z) + j.largura / 2;
  mundo.perigoMinas = limitar((longe - (raio - avisoMinas)) / avisoMinas, 0, 1);
  if (longe >= raio && !mundo.vencida) {
    mundo.eventos.push({ tipo: 'explosao', x: j.x, z: j.z, raio: 12 });
    terminar(mundo, 'minas');
  }
}

