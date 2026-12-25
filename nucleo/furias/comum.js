// O que os golpes dividem.
import { alvos } from '../armas/comum.js';
import { ferirInimigo } from '../dano.js';
import { curva, ROTEIRO } from '../dados/roteiro.js';

// `parte`: fração do golpe inteiro que este toque vale
export function golpear(mundo, dados, i, parte, opcoes = {}) {
  const forca = mundo.jogador.atributos.dano;
  const grande = !i.navio && (i.chefe || i.elite);
  let dano = dados.dano * curva(ROTEIRO.vida, mundo.tempo) * parte * forca;
  if (i.navio) dano = dados.rival * parte * forca;
  else if (i.chefe) dano = i.vidaMax * dados.chefe * parte;
  else if (i.elite) dano = Math.max(dano, i.vidaMax * dados.elite * parte);
  if (grande) {
    // muitos toques no mesmo alvo não passam do que a ficha promete para o golpe inteiro
    const levou = (mundo.jogador.furia.mem.levou ??= new Map());
    const cheio = dano / parte;
    const cabe = Math.min(dano, cheio - (levou.get(i.id) ?? 0));
    if (cabe <= 0) return;
    levou.set(i.id, (levou.get(i.id) ?? 0) + cabe);
    dano = cabe;
  }
  // a queimadura sai do dano: em quem apanha por parte da vida, ela seria um segundo golpe
  ferirInimigo(mundo, i, dano, { eco: true, ...opcoes, elemento: grande ? undefined : opcoes.elemento });
}

export function golpearEm(mundo, dados, x, z, raio, parte, opcoes) {
  for (const i of alvos(mundo, x, z, raio)) golpear(mundo, dados, i, parte, opcoes);
}
