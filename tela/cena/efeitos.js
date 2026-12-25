// Partículas e efeitos dos eventos. Aqui só se junta: o motor está em efeitos/motor.js e as receitas, por assunto, ao lado.
import { C } from './efeitos/cores.js';
import { criarMotor } from './efeitos/motor.js';
import { criarExplosoes } from './efeitos/explosoes.js';
import { criarMortes } from './efeitos/mortes.js';
import { criarDisparos } from './efeitos/disparos.js';
import { criarEvoluidas } from './efeitos/evoluidas.js';
import { criarFestas } from './efeitos/festas.js';
import { criarMarEventos } from './efeitos/mar-eventos.js';
import { criarTijolos } from './efeitos/tijolos.js';
import { criarRaios } from './efeitos/raios.js';
import { criarEsteira } from './efeitos/esteira.js';
import { criarNumeros } from './efeitos/numeros.js';
import { PESSOAIS, alheio, foco } from './foco.js';

export function criarEfeitos(palco) {
  // o que acontece só com um rival não sacode a minha tela
  let calado = false;
  let eu = null;
  const tremer = (forca, dx, dz) => { if (!calado) palco.tremer(forca, dx, dz); };
  const motor = criarMotor(palco, palco.cena);
  const numeros = criarNumeros(palco);
  const explosoes = criarExplosoes(motor);
  const disparos = criarDisparos(motor, numeros);
  const evoluidas = criarEvoluidas(motor);
  const raios = criarRaios(motor);
  const esteira = criarEsteira(motor);
  const mortes = criarMortes(motor, explosoes, tremer);

  const REAGIR = {
    ...criarFestas(motor, explosoes, tremer),
    ...criarMarEventos(motor, explosoes, tremer, (forca) => palco.tremer(forca)),
    ...mortes,
    ...criarTijolos(motor),
    tiro: disparos.tiro,
    chama: disparos.chama,
    nova: disparos.nova,
    raio: raios.soltar,
    acerto(e, mundo) { disparos.acerto(e, mundo, tremer); evoluidas.acerto(e); },
    explosao(e) {
      if (e.leve) return explosoes.leve(e.x, e.z, e.raio ?? 2.5, e.elemento);
      explosoes.explosao(e.x, e.z, e.raio ?? 2.5, e.elemento);
      evoluidas.explosao(e);
      const dx = eu ? eu.x - e.x : 0;
      const dz = eu ? eu.z - e.z : 0;
      const d = Math.hypot(dx, dz) || 1;
      // bomba e afins: o anel mostra o alcance de verdade
      if (e.raio > 9) { motor.anel(e.x, e.z, 2, e.raio, 0.55, C.creme, 0.16, 0.95); motor.parar(0.1); tremer(1.2, dx / d, dz / d); }
      else if (e.raio >= 4 && d < 30) tremer(0.2, dx / d, dz / d);
    },
  };

  return {
    atualizar(mundo, dt, t) {
      motor.limpar();
      eu = foco(mundo);
      mundo.jogadores.forEach((j, n) => { if (j === eu || (j.afundado <= 0 && Math.abs(j.x - eu.x) < 60 && Math.abs(j.z - eu.z) < 60)) esteira(j, dt, n); });
      explosoes.passar(dt);
      motor.atualizar(mundo, dt, t);
      raios.atualizar(dt, t);
      motor.fechar();
      numeros.atualizar(dt);
      evoluidas.anotar(mundo);
      disparos.passar();
    },
    reagir(evento, mundo) {
      calado = PESSOAIS.has(evento.tipo) && alheio(evento, mundo);
      // pérolas e corações do rival não interessam a ninguém
      if (!calado || (evento.tipo !== 'coleta' && evento.tipo !== 'cura')) REAGIR[evento.tipo]?.(evento, mundo);
      calado = false;
    },
    recomecar() {
      motor.recomecar();
      explosoes.recomecar();
      evoluidas.recomecar();
      raios.recomecar();
      numeros.limpar();
      eu = null;
    },
  };
}
