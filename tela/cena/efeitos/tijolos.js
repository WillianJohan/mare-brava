// O que os tijolos dos ramos mostram (nucleo/campanha/tijolos.js): um gesto curto e translúcido, abaixo do perigo.
import { C } from './cores.js';

export function criarTijolos(motor) {
  const GESTOS = {
    onda: (e) => motor.anel(e.x, e.z, 0.6, e.raio, 0.28, C.agua, 0.16, 0.45),
    puxa: (e) => motor.anel(e.x, e.z, e.raio, 0.5, 0.3, C.roxo, 0.12, 0.45),
    marca: (e) => motor.anel(e.x, e.z, e.raio * 2.2, e.raio * 1.1, 0.25, C.amarelo, 0.2, 0.6),
    atordoa: (e) => motor.faiscas(e.x, 2, e.z, C.amarelo, 3, 4, 0.45),
  };
  return {
    tijolo: (e) => GESTOS[e.t]?.(e),
    coral(e) {
      motor.anel(e.x, e.z, 1, 7, 0.5, C.rosa, 0.2, 0.7);
      motor.faiscas(e.x, 2, e.z, C.rosa, 14, 12, 0.7);
    },
  };
}
