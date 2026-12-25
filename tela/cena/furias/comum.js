// O que os desenhos da Fúria dividem: materiais, lotes e um punhado de faíscas com teto.
import { THREE, toon, peca, juntar, alturaMar } from '../base.js';
import { MARCA, criarLote, criarMarcas } from '../efeitos/lote.js';
import { bola } from '../efeitos/formas.js';

export const cor = (c) => new THREE.Color(c);
const TETO = 360;

export function criarKit(palco) {
  const { cena } = palco;
  const tempo = { value: 0 };
  const lotes = [];
  const lote = (geo, n, material, opcoes) => {
    const l = criarLote(cena, geo, material, n, opcoes);
    lotes.push(l);
    return l;
  };
  // luz sem sombra e que deixa ver o que está atrás
  const vidro = (geo, n, ordem = 5) => lote(geo, n, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }), { alfa: true, ordem });
  const fosco = (geo, n) => lote(geo, n, toon());
  const chao = criarMarcas(cena, tempo, 40, { levantar: 0.3, ordem: 3, gomos: 16 });
  lotes.push(chao);

  const grao = vidro(juntar([peca(bola(1, 0), '#ffffff')]), TETO, 7);
  const graos = Array.from({ length: TETO }, () => ({ idade: 1, vida: 0 }));
  let cursor = 0;
  function faisca(x, y, z, tinta, tamanho, vx, vy, vz, vida, peso = 14) {
    const p = graos[cursor];
    cursor = (cursor + 1) % TETO;
    p.x = x; p.y = y; p.z = z; p.cor = tinta; p.s = tamanho; p.vx = vx; p.vy = vy; p.vz = vz; p.vida = vida; p.idade = 0; p.g = peso;
  }
  function jorro(x, y, z, tinta, n, forca, tamanho, vida = 0.7) {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + Math.random() * 0.5;
      const v = forca * (0.4 + Math.random() * 0.6);
      faisca(x, y, z, tinta, tamanho * (0.6 + Math.random() * 0.8), Math.cos(a) * v, forca * Math.random(), Math.sin(a) * v, vida * (0.6 + Math.random() * 0.6));
    }
  }
  // anéis que crescem no mar
  const aneis = Array.from({ length: 24 }, () => ({ idade: 1, vida: 0 }));
  let anelDaVez = 0;
  function anel(x, z, de, ate, vida, tinta, grossura, atraso = 0) {
    const a = aneis[anelDaVez];
    anelDaVez = (anelDaVez + 1) % aneis.length;
    a.x = x; a.z = z; a.de = de; a.ate = ate; a.vida = vida; a.idade = -atraso; a.cor = tinta; a.grossura = grossura;
  }

  return {
    cena, lote, vidro, fosco, chao, faisca, jorro, anel, alturaMar,
    limpar(t) { tempo.value = t; for (const l of lotes) l.limpar(); },
    fechar(dt) {
      for (const p of graos) {
        if (p.idade >= p.vida) continue;
        p.idade += dt;
        p.vy -= p.g * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        const k = Math.max(0, 1 - p.idade / p.vida);
        grao.por(p.x, p.y, p.z, p.s * k, p.s * k, p.s * k, p.idade * 6, 0, 0, p.cor, 0.95);
      }
      for (const a of aneis) {
        if (a.idade >= a.vida) continue;
        a.idade += dt;
        const u = a.idade / a.vida;
        if (u < 0 || u >= 1) continue;
        const r = a.de + (a.ate - a.de) * (1 - (1 - u) ** 3);
        chao.marca(MARCA.ANEL, a.x, a.z, r, r, 0, a.grossura * (1 - u * 0.6), a.cor, Math.min(1, (1 - u) * 1.8));
      }
      for (const l of lotes) l.fechar();
    },
    apagar() {
      for (const p of graos) p.vida = 0;
      for (const a of aneis) a.vida = 0;
      for (const l of lotes) { l.limpar(); l.fechar(); }
    },
  };
}
