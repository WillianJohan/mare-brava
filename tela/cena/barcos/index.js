// Os seis barcos da campanha (nucleo/dados/barcos.js), na mesma forma que construirCasco devolve.
import { capitaozinho, casco, medidas } from '../cascos.js';
import barcaca from './barcaca.js';
import bote from './bote.js';
import canoa from './canoa.js';
import { vazia } from './comum.js';
import escuna from './escuna.js';
import galeao from './galeao.js';
import terror from './terror.js';
import { enfeite, tripulante } from './tripulacao.js';

const BARCOS = { barco1: canoa, barco2: bote, barco3: barcaca, barco4: escuna, barco5: galeao, barco6: terror };
const CORES = { tabua: '#e6b06a', tabua2: '#d49a55', dentro: '#9c6238' };

// null para os navios da sobrevivência
export function construirBarco(navio, montagem) {
  const b = BARCOS[navio.id];
  if (!b) return null;
  const m = medidas(navio, b.forma);
  const o = { solido: [], luz: [], pano: [], pendentes: [], ouro: false };
  casco(o.solido, navio, { ...CORES, casco: navio.cor, ...b.paleta }, m);
  const d = b.desenho(o, navio, m);
  const altura = (p) => p.y ?? m.conves(p.x / m.meio);
  if (d.capitao) capitaozinho(o, d.capitao.x, altura(d.capitao), d.capitao.z);
  if (d.tripulante && montagem?.tripulacao) tripulante(o, montagem.tripulacao.id, d.tripulante.x, altura(d.tripulante), d.tripulante.z, d.tripulante.tam);
  if (d.reliquia && montagem?.reliquia) enfeite(o, montagem.reliquia.id, d.reliquia.x, altura(d.reliquia), d.reliquia.z);
  d.entortar?.(o);
  const alturaEm = (x, tipo) => (tipo === 'popa' && d.popaY ? d.popaY : m.conves(Math.max(-1, Math.min(1, x / m.meio))));
  return { ...o, mastros: d.mastros ?? {}, chamine: d.chamine, agua: d.agua, balanco: b.balanco, porte: b.porte ?? 1, vazia, alturaEm };
}
