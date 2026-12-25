// Vira-Lata: três navios-fantasma atravessam o mar lado a lado.
import { alvos, disparar, maisPerto } from '../armas/comum.js';
import { golpear } from './comum.js';

// onde cada um está `t` segundos depois do preparo; a tela usa a mesma conta
export function fantasmas(dados, f, t) {
  const c = Math.cos(f.rumo);
  const s = Math.sin(f.rumo);
  return Array.from({ length: dados.navios }, (_, k) => {
    const lado = (k - (dados.navios - 1) / 2) * dados.lado;
    const frente = dados.velocidade * t - dados.atras - (lado ? 4 : 0);
    return { x: f.x + c * frente - s * lado, z: f.z + s * frente + c * lado };
  });
}

export const frotaFantasma = {
  passo(mundo, j, dados, f, t, dt) {
    const navios = fantasmas(dados, f, t);
    const tocados = (f.mem.tocados ??= new Set());
    navios.forEach((n, k) => {
      for (const i of alvos(mundo, n.x, n.z, dados.casco)) {
        const chave = `${k}:${i.id}`;
        if (tocados.has(chave)) continue;
        tocados.add(chave);
        golpear(mundo, dados, i, 0.35, { empurrao: 6, de: n });
      }
    });
    if ((f.mem.salva = (f.mem.salva ?? 0) - dt) > 0) return;
    f.mem.salva = dados.salva;
    for (const n of navios) {
      for (const bordo of [-1, 1]) {
        const lado = f.rumo + (bordo * Math.PI) / 2;
        const perto = alvos(mundo, n.x + Math.cos(lado) * 8, n.z + Math.sin(lado) * 8, 9);
        const alvo = maisPerto(n.x, n.z, perto);
        const rumo = alvo ? Math.atan2(alvo.z - n.z, alvo.x - n.x) : lado;
        disparar(mundo, {
          tipo: 'espectro', eco: true, x: n.x, z: n.z, rumo, vx: Math.cos(rumo) * dados.tiro, vz: Math.sin(rumo) * dados.tiro,
          dano: 0, golpe: 0.14, raio: 0.6, vida: 0.55, perfura: 2,
        });
      }
    }
  },
};
