// Os perigos do mundo (mundo.perigos): correnteza, lodo, erupção e placa de gelo.
import { THREE, toon, juntar, peca, alturaMar } from '../base.js';
import { DESENHO } from './marcas.js';
import { fechar, instancias, por } from './comum.js';

const VOLTA = Math.PI * 2;
const NENHUM = [];
const cor = (c) => new THREE.Color(c);
const CORRENTE = cor('#8ff0ff');
const ACIDO = cor('#c6ff2a');
const PERIGO = cor('#ff2e88');
const LAVA = [cor('#ffd23a'), cor('#ff7a1a'), cor('#e5341a'), cor('#3a2430')];
const BOLHA = [cor('#8fb81a'), cor('#d8ff6a')];
const sorte = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

const placa = () => juntar([
  peca(new THREE.CylinderGeometry(1, 0.86, 0.5, 7), '#7cc4f4'),
  peca(new THREE.CylinderGeometry(0.9, 1, 0.22, 7), '#eefaff', { y: 0.34 }),
  peca(new THREE.BoxGeometry(1.1, 0.05, 0.07), '#4f8fd0', { x: -0.2, y: 0.47, z: 0.1, ry: 0.5 }),
  peca(new THREE.BoxGeometry(0.7, 0.05, 0.06), '#4f8fd0', { x: 0.25, y: 0.47, z: -0.25, ry: -0.9 }),
  peca(new THREE.ConeGeometry(0.2, 0.55, 5), '#cfeaff', { x: 0.45, y: 0.65, z: 0.35 }),
  peca(new THREE.ConeGeometry(0.14, 0.36, 5), '#a8dcff', { x: -0.5, y: 0.6, z: -0.35 }),
]);

export function criarPerigos(cena, desenhos) {
  const bolhas = instancias(cena, juntar([peca(new THREE.IcosahedronGeometry(1, 0), '#ffffff')]), new THREE.MeshBasicMaterial({ vertexColors: true }), 160);
  const placas = instancias(cena, placa(), toon(), 24);
  // de cada erupção: o aviso cheio e quando estourou
  const vistas = new Map();

  return {
    recomecar() { vistas.clear(); bolhas.count = placas.count = 0; fechar(bolhas); fechar(placas); },
    atualizar(mundo, t) {
      bolhas.count = placas.count = 0;
      for (const q of mundo.perigos ?? NENHUM) {
        const { x, z, raio, id } = q;
        if (q.tipo === 'correnteza') {
          const meio = (q.comprimento || raio * 2) / 2;
          desenhos.marca(DESENHO.CORRENTE, x, z, raio, CORRENTE, meio, q.rumo, 0, 1, meio);
        }
        else if (q.tipo === 'lodo') {
          desenhos.marca(DESENHO.LODO, x, z, raio, ACIDO, 0, 0, id);
          for (let k = 0; k < 9; k++) {
            const f = (t * (0.55 + sorte(k + id) * 0.5) + sorte(k * 7 + id)) % 1;
            const a = k * 2.4 + id;
            const d = raio * 0.75 * Math.sqrt(sorte(k * 3 + id + 1));
            const bx = x + Math.cos(a) * d;
            const bz = z + Math.sin(a) * d;
            // incha e estoura
            const s = f < 0.85 ? 0.2 + f * 0.55 : (1 - f) * 2;
            por(bolhas, bx, alturaMar(bx, bz, t) + 0.2 + f * 0.25, bz, 0, s, s * 0.8, s, 0, BOLHA[f > 0.6 ? 1 : 0]);
          }
        } else if (q.tipo === 'erupcao') {
          let v = vistas.get(id);
          if (!v) vistas.set(id, v = { cheio: 0.1, estouro: -1 });
          if (q.aviso > 0) {
            v.cheio = Math.max(v.cheio, q.aviso);
            v.estouro = -1;
            const p = 1 - q.aviso / v.cheio;
            // o aviso no mar é a zona 'aviso' das regras, igual ao dos outros golpes; aqui só o cascalho quente pulando, cada vez mais
            for (let k = 0; k < 2 + p * 10; k++) {
              const f = (t * 1.6 + sorte(k + id)) % 1;
              const a = sorte(k * 5 + id) * VOLTA;
              const d = raio * 0.6 * sorte(k * 11);
              const s = 0.14 + p * 0.22;
              por(bolhas, x + Math.cos(a) * d, 0.2 + Math.sin(f * Math.PI) * (0.6 + p * 1.6), z + Math.sin(a) * d, 0, s, s, s, 0, LAVA[k % 2]);
            }
          } else {
            if (v.estouro < 0) v.estouro = t;
            const h = t - v.estouro;
            desenhos.marca(DESENHO.QUENTE, x, z, raio, PERIGO, 0, 0, id);
            if (h < 1.3) {
              const sobe = Math.sin(Math.min(1, h / 1.3) * Math.PI);
              for (let k = 0; k < 16; k++) {
                const u = k / 15;
                const s = raio * 0.3 * (1 - u * 0.55) * (0.4 + sobe * 0.6);
                por(bolhas, x + Math.sin(k * 5 + t * 14) * 0.35, 0.4 + u * sobe * raio * 2.6, z + Math.cos(k * 3 + t * 11) * 0.35, k + t * 5, s, s * 1.3, s, 0, LAVA[Math.min(2, Math.floor(u * 3))]);
              }
              for (let k = 0; k < 18; k++) {
                const a = sorte(k + id) * VOLTA;
                const d = raio * h * (0.5 + sorte(k * 3));
                const y = 1 + h * (9 + sorte(k * 7) * 6) - h * h * 11;
                if (y > 0) por(bolhas, x + Math.cos(a) * d, y, z + Math.sin(a) * d, k + t * 6, 0.32, 0.32, 0.32, k, LAVA[k % 4]);
              }
            } else {
              for (let k = 0; k < 6; k++) {
                const f = (t * 0.9 + sorte(k + id)) % 1;
                const a = k * 2.1 + id;
                const s = 0.12 + Math.sin(f * Math.PI) * 0.3;
                por(bolhas, x + Math.cos(a) * raio * 0.55, 0.3 + f * 1.4, z + Math.sin(a) * raio * 0.55, 0, s, s, s, 0, LAVA[k % 2]);
              }
            }
          }
        } else if (q.tipo === 'gelo') {
          // placa nova cresce enquanto há `aviso`; a que está rachando (forca caindo) treme
          const vem = q.aviso > 0 ? Math.max(0.05, 0.6 - q.aviso * 0.12) : 1;
          const treme = q.aviso > 0 ? 0 : (1 - (q.forca ?? 1)) * 0.12;
          if (vem === 1) desenhos.marca(DESENHO.GELO, x, z, raio * 1.15, CORRENTE);
          por(placas, x, alturaMar(x, z, t) + 0.05, z, id * 1.7 + Math.sin(t * 0.4 + id) * 0.15, raio * 0.95 * vem, Math.min(1.7, raio * 0.45) * vem, raio * 0.95 * vem, Math.sin(t * 1.2 + id) * 0.04 + Math.sin(t * 38) * treme);
        }
      }
      fechar(bolhas);
      fechar(placas);
    },
  };
}
