// Marés: por alguns segundos o mar muda de regra. `mundo.mare` é null ou { tipo, resta }.
import { INIMIGOS } from './dados/inimigos.js';
import { ROTEIRO, curva } from './dados/roteiro.js';
import { soltar } from './coleta.js';
import { cadaNavio, revezar } from './frota.js';
import { VOLTA } from './geometria.js';
import { livre, nascer, pontoNoAnel } from './inimigos.js';

const CARGA = ['cura', 'ima', 'vento', 'bomba', 'xp', 'xp', 'xp', 'xp', 'xp', 'xp'];

const COMECAR = {
  frenesi() {},
  fartura() {},
  // um elite marcado: afundou a tempo, deixa baú; senão, foge
  cacada(mundo) {
    const { tipos, vida } = ROTEIRO.cacada;
    const tipo = tipos[mundo.sorte.inteiro(tipos.length)];
    const p = pontoNoAnel(mundo, mundo.jogador.rumo, 1.6);
    const alvo = nascer(mundo, tipo, p, { elite: true, fatorVida: curva(vida, mundo.tempo) / (INIMIGOS[tipo].vida * 9) });
    alvo.premio = true;
  },
  carga(mundo) {
    const { jogador: j, sorte, tempo } = mundo;
    const inicio = sorte.entre(0, VOLTA);
    CARGA.forEach((tipo, k) => {
      const a = inicio + (k / CARGA.length) * VOLTA;
      const d = sorte.entre(12, 26);
      const [x, z] = [j.x + Math.cos(a) * d, j.z + Math.sin(a) * d];
      if (livre(mundo, x, z, 1.5)) soltar(mundo, tipo, x, z, tipo === 'xp' ? 3 + tempo * 0.03 : 0);
    });
  },
};

export function passoMares(mundo, dt) {
  const { mares } = mundo.roteiro.viagem;
  if (mundo.mare && (mundo.mare.resta -= dt) <= 0) {
    for (const i of mundo.inimigos) if (i.premio) { i.fora = true; mundo.eventos.push({ tipo: 'mare-fugiu', x: i.x, z: i.z }); }
    mundo.mare = null;
  }
  if (mundo.mare?.tipo === 'cacada' && !mundo.inimigos.some((i) => i.premio && i.vida > 0)) mundo.mare = null;
  // com chefe em campo a maré espera
  if (mundo.mare || !mares.length || mundo.tempo < mares[0].t || mundo.inimigos.some((i) => i.chefe && i.vida > 0)) return;
  const { tipo } = mares.shift();
  mundo.mare = { tipo, resta: ROTEIRO.mares[tipo].dura };
  mundo.eventos.push({ tipo: 'mare', mare: tipo });
  if (tipo === 'carga') cadaNavio(mundo, () => COMECAR.carga(mundo));
  else { revezar(mundo); COMECAR[tipo](mundo); }
  // as que venceram durante a espera não vêm em fila
  for (const m of mares) m.t = Math.max(m.t, mundo.tempo + 45);
}

// quanto a maré de agora multiplica: 'ritmo' dos bichos, 'xp' ganho, 'alcance' da coleta
export const efeitoDaMare = (mundo, qual) => (mundo.mare && ROTEIRO.mares[mundo.mare.tipo][qual]) || 1;
