// Que barco desenhar: aceita o id ('barco3'), o nível (3) ou o que estiver no save.
import { BARCOS } from '../../nucleo/dados/barcos.js';
import { ler } from '../memoria.js';

export const barcoDe = (qual) => BARCOS.find((b) => b.id === qual) ?? BARCOS[(Number(qual) || 1) - 1] ?? BARCOS[0];
export const barcoGuardado = () => (globalThis.localStorage ? ler('campanha', null)?.barco : 1) ?? 1;
